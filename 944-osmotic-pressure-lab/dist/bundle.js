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
  var LabAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    humOsc = null;
    humGain = null;
    humFilter = null;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.65,
        muteStorageKey: "osmotic_lab_muted",
        defaultSfxMinGapMs: 70
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load({
          bgm: "assets/audio/lab_ambient.mp3",
          optimal: "assets/audio/sfx_optimal.wav",
          valve: "assets/audio/sfx_valve.wav",
          toggle: "assets/audio/sfx_toggle.wav",
          backwash: "assets/audio/sfx_backwash.wav",
          alert: "assets/audio/sfx_alert.wav",
          ui: "assets/audio/sfx_ui.wav",
          complete: "assets/audio/sfx_complete.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
      this.ensurePumpHum();
    }
    ensurePumpHum() {
      if (this.humOsc || !this.audio.context || !this.audio.sfxGain) return;
      try {
        const ctx = this.audio.context;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = 65;
        filter.type = "lowpass";
        filter.frequency.value = 180;
        gain.gain.value = 0;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.audio.sfxGain);
        osc.start();
        this.humOsc = osc;
        this.humFilter = filter;
        this.humGain = gain;
      } catch {
      }
    }
    updatePumpHum(pressureBar, valvePct, active) {
      if (!this.humOsc || !this.humGain || !this.audio.context) return;
      const now = this.audio.context.currentTime;
      const intensity = active && valvePct > 2 ? Math.min(1, pressureBar / 70) : 0;
      const targetGain = intensity > 0.02 ? 0.015 + intensity * 0.045 : 0;
      const targetFreq = 58 + intensity * 72;
      this.humGain.gain.setTargetAtTime(targetGain, now, 0.12);
      this.humOsc.frequency.setTargetAtTime(targetFreq, now, 0.12);
      if (this.humFilter) {
        this.humFilter.frequency.setTargetAtTime(140 + intensity * 220, now, 0.12);
      }
    }
    playSfx(key, opts) {
      this.audio.unlock();
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      this.audio.unlock();
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      try {
        this.humOsc?.stop();
        this.humOsc?.disconnect();
      } catch {
      }
      this.humOsc = null;
      this.humGain = null;
      this.humFilter = null;
      this.audio.dispose();
    }
  };

  // src/content.ts
  var STAGES = [
    {
      id: 0,
      code: "SHIFT 01",
      name: "Coastal Brackish",
      subtitle: "Estuary water with moderate salt (14 g/L)",
      baseSalinity: 14,
      targetYield: 75,
      foulingRate: 1.5,
      eventIntervalSec: 26,
      allowedEvents: ["valve_drop", "salinity_spike"],
      targetEnergyKwh: 2.6,
      introPopupId: "stage_0_intro"
    },
    {
      id: 1,
      code: "SHIFT 02",
      name: "Open Ocean",
      subtitle: "Full seawater salinity (35 g/L)",
      baseSalinity: 35,
      targetYield: 105,
      foulingRate: 2.3,
      eventIntervalSec: 21,
      allowedEvents: ["valve_drop", "salinity_spike", "fouling_surge", "erx_trip"],
      targetEnergyKwh: 3.4,
      introPopupId: "stage_1_intro"
    },
    {
      id: 2,
      code: "SHIFT 03",
      name: "High-Salinity Brine",
      subtitle: "Dense hypersaline feed (46 g/L)",
      baseSalinity: 46,
      targetYield: 130,
      foulingRate: 3.1,
      eventIntervalSec: 17,
      allowedEvents: ["valve_drop", "salinity_spike", "fouling_surge", "erx_trip"],
      targetEnergyKwh: 4.3,
      introPopupId: "stage_2_intro"
    }
  ];
  var TUTORIAL_STEPS = [
    {
      id: "tut_osmosis",
      stepNumber: 1,
      title: "Watch Natural Osmosis",
      body: "Look at the Membrane Chamber! Fresh water naturally drifts toward salty water across a semi-permeable membrane. That natural pull is called Osmotic Pressure.",
      highlightTarget: "membrane",
      actionHint: 'Tap "Next Step" to begin reversing the flow'
    },
    {
      id: "tut_valve",
      stepNumber: 2,
      title: "Open the Feed Flow Valve",
      body: "First, let seawater into the system. Slide the Feed Valve up to at least 60% so the high-pressure pump has steady water to push.",
      highlightTarget: "valve",
      actionHint: "Raise Feed Valve to 60% or higher"
    },
    {
      id: "tut_pump",
      stepNumber: 3,
      title: "Beat the Osmotic Threshold!",
      body: "Now increase Pump Pressure above the Osmotic Threshold (marked in amber on the slider and balance scale). Pure water squeezes through while salt ions stay behind!",
      highlightTarget: "pump",
      actionHint: "Push Pump Pressure into the green Optimal Zone (~20\u201328 bar)"
    },
    {
      id: "tut_erx",
      stepNumber: 4,
      title: "Turn On Energy Recovery (ERX)",
      body: "Leftover salty brine still carries huge pressure! Engage the Pressure Exchanger (ERX) loop to recycle that pressure and cut electricity use (kWh/m\xB3) by ~42%.",
      highlightTarget: "erx",
      actionHint: "Click the Energy Recovery (ERX) button to turn it ON"
    },
    {
      id: "tut_backwash",
      stepNumber: 5,
      title: "Clear Membrane Fouling",
      body: "Minerals and tiny particles slowly clog the membrane (Fouling %). We simulated 45% fouling\u2014press Backwash to flush the membrane clean!",
      highlightTarget: "backwash",
      actionHint: "Press Backwash to clean the membrane"
    }
  ];
  var EXPLANATION_POPUPS = {
    stage_1_intro: {
      id: "stage_1_intro",
      badge: "SHIFT 02 BRIEFING",
      title: "Open Ocean Desalination",
      summary: "Ocean seawater holds about 35 grams of salt per liter\u2014more than double coastal brackish water!",
      scienceFact: "Higher salinity creates stronger Osmotic Pressure (~27 bar). Your pump must push harder to squeeze pure water through the membrane.",
      tip: "Keep Energy Recovery (ERX) ON and stay in the green pressure zone to avoid wasting electricity."
    },
    stage_2_intro: {
      id: "stage_2_intro",
      badge: "SHIFT 03 BRIEFING",
      title: "High-Salinity Brine Recovery",
      summary: "You are now processing concentrated 46 g/L brine! Osmotic pressure starts near 36 bar and minerals clog the membrane faster.",
      scienceFact: "Real desalination engineers balance high driving pressure with scheduled backwashes so membranes last years without rupturing.",
      tip: "Watch for sudden salinity spikes and backwash before fouling passes 55%."
    },
    first_fouling: {
      id: "first_fouling",
      badge: "MEMBRANE CARE",
      title: "Membrane Fouling Detected",
      summary: "Salt crystals and tiny organic particles are sticking to the salty side of the semi-permeable membrane.",
      scienceFact: "Fouling blocks microscopic pores, forcing your pump to push harder for less clean water\u2014which spikes energy use per cubic meter.",
      tip: "Tap BACKWASH whenever fouling climbs above 45\u201355% to flush the pores clear."
    },
    event_valve_drop: {
      id: "event_valve_drop",
      badge: "MAINTENANCE EVENT",
      title: "Pressure Drop \u2014 Faulty Valve!",
      summary: "A sticky intake valve just caused your pump pressure to drop suddenly!",
      scienceFact: "If pump pressure falls below the Osmotic Threshold, reverse osmosis stops and clean water can flow backward into the brine.",
      tip: "Quickly adjust Pump Pressure and Feed Valve back into the glowing green zone for an efficiency bonus!"
    },
    event_salinity_spike: {
      id: "event_salinity_spike",
      badge: "MAINTENANCE EVENT",
      title: "Tidal Salinity Spike!",
      summary: "A pocket of extra-salty water just entered the intake pipe, raising the Osmotic Threshold!",
      scienceFact: "Every extra 10 g/L of salt adds roughly 7.8 bar of osmotic pressure that the pump must overcome.",
      tip: "Raise Pump Pressure to stay above the new threshold\u2014then lower it once the spike passes so you save energy!"
    },
    event_fouling_surge: {
      id: "event_fouling_surge",
      badge: "MAINTENANCE EVENT",
      title: "Mineral & Algae Fouling Surge!",
      summary: "Cloudy seawater is rapidly coating the membrane surface.",
      scienceFact: "Coastal desalination plants run automatic backwash cycles during storms or algae blooms to protect their membranes.",
      tip: "Trigger a Backwash right away to clear the buildup and restore pure water flow."
    },
    event_erx_trip: {
      id: "event_erx_trip",
      badge: "MAINTENANCE EVENT",
      title: "Energy Exchanger Offline!",
      summary: "A safety sensor tripped the Pressure Exchanger (ERX) bypass, sending pressurized brine straight out without recycling its energy.",
      scienceFact: "Without energy recovery, reverse-osmosis plants use nearly twice as much electricity per cubic meter of drinking water.",
      tip: "Re-engage the ERX toggle to spin the pressure exchanger rotor back up!"
    }
  };
  var GLOSSARY_ENTRIES = [
    {
      term: "Osmosis (Natural Flow)",
      plainDefinition: "Water naturally moves through a filter from the fresher side toward the saltier side to even out the saltiness.",
      realWorldNote: "This is how plant roots absorb water from soil."
    },
    {
      term: "Osmotic Pressure (bar)",
      plainDefinition: "The strength of that natural water pull. Saltier water has a higher osmotic pressure threshold.",
      realWorldNote: "Ocean seawater (~35 g/L) has an osmotic pressure of about 27 bar\u2014like diving 270 meters underwater!"
    },
    {
      term: "Reverse Osmosis (RO)",
      plainDefinition: "Pushing salty water harder than its osmotic pressure so pure water squeezes through the membrane while salt stays behind.",
      realWorldNote: "Over 20,000 desalination plants worldwide supply drinking water using reverse osmosis."
    },
    {
      term: "Semi-Permeable Membrane",
      plainDefinition: "A super-fine barrier with microscopic pores tiny enough to let water molecules pass through while blocking salt ions.",
      realWorldNote: "Modern RO membranes are wound into tight spiral cartridges."
    },
    {
      term: "Energy Recovery (ERX)",
      plainDefinition: "A spinning pressure exchanger that captures leftover pressure from exiting brine and uses it to help push incoming seawater.",
      realWorldNote: "Pressure exchangers cut modern desalination plant energy use by 40% to 60%."
    },
    {
      term: "Membrane Fouling & Backwash",
      plainDefinition: "When minerals and tiny particles clog membrane pores. A backwash briefly pulses water backward to rinse the filter clean.",
      realWorldNote: "Keeping membranes clean lowers kWh/m\xB3 and extends filter life."
    },
    {
      term: "kWh / m\xB3 (Energy Use)",
      plainDefinition: "Kilowatt-hours of electricity spent to make 1 cubic meter (1,000 liters) of clean drinking water. Lower is greener and better!",
      realWorldNote: "Top real-world seawater RO plants achieve about 2.5\u20133.5 kWh/m\xB3."
    }
  ];

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    unlockedStage: 0,
    bestEnergyByStage: {},
    seenPopups: [],
    tutorialCompleted: false
  };
  var SCHEMATIC_W = 1e3;
  var SCHEMATIC_H = 540;
  var DesalinationSimulation = class {
    events = new eventemitter3_default();
    state;
    particles = [];
    pumpAngle = 0;
    erxAngle = 0;
    valveAngle = 0;
    time = 0;
    tutorialCompleted = false;
    rngState = 1337;
    wasOptimal = false;
    firstFoulingShown = false;
    constructor() {
      this.state = this.createInitialState(0, DEFAULT_SAVE);
      this.initParticles();
    }
    rand() {
      this.rngState = this.rngState * 1664525 + 1013904223 >>> 0;
      return this.rngState / 4294967295;
    }
    createInitialState(stageIndex, save) {
      const stage = STAGES[stageIndex] ?? STAGES[0];
      const baseOsmotic = this.calcBaseOsmotic(stage.baseSalinity);
      return {
        screen: "title",
        stageIndex: stage.id,
        paused: false,
        feedValve: 65,
        pumpPressure: 22,
        erxEnabled: true,
        backwashActive: false,
        backwashTimer: 0,
        feedSalinity: stage.baseSalinity,
        osmoticThreshold: baseOsmotic,
        effectiveThreshold: baseOsmotic,
        netDrivingPressure: 22 - baseOsmotic,
        membraneFouling: 4,
        pureWaterFlow: 0,
        totalYield: 0,
        targetYield: stage.targetYield,
        energyPerM3: 2.5,
        avgEnergyPerM3: 2.5,
        totalEnergyKwh: 0,
        operatingMode: "optimal",
        optimalStreakSec: 0,
        optimalTimeSec: 0,
        shiftTimeSec: 0,
        score: 0,
        eventsResolved: 0,
        activeEvent: null,
        nextEventTimer: stage.eventIntervalSec,
        tutorialActive: false,
        tutorialStepIndex: 0,
        tutorialStepTimer: 0,
        activePopup: null,
        seenPopups: [...save.seenPopups],
        glossaryOpen: false,
        optimalFlashTimer: 0,
        eventFlashTimer: 0,
        statusBanner: "",
        statusBannerTone: "neutral",
        statusBannerTimer: 0,
        bestScore: save.bestScore,
        unlockedStage: save.unlockedStage,
        bestEnergyByStage: { ...save.bestEnergyByStage }
      };
    }
    hydrateSave(raw) {
      if (!raw || typeof raw !== "object") return;
      this.state.bestScore = Number.isFinite(raw.bestScore) ? Math.max(0, raw.bestScore) : 0;
      this.state.unlockedStage = Number.isFinite(raw.unlockedStage) ? Math.max(0, Math.min(STAGES.length - 1, Math.floor(raw.unlockedStage))) : 0;
      if (raw.bestEnergyByStage && typeof raw.bestEnergyByStage === "object") {
        const cleaned = {};
        for (const [k, v] of Object.entries(raw.bestEnergyByStage)) {
          const idx = Number(k);
          if (Number.isInteger(idx) && Number.isFinite(v) && v > 0) {
            cleaned[idx] = v;
          }
        }
        this.state.bestEnergyByStage = cleaned;
      }
      if (Array.isArray(raw.seenPopups)) {
        this.state.seenPopups = raw.seenPopups.filter((x) => typeof x === "string");
      }
      this.tutorialCompleted = Boolean(raw.tutorialCompleted);
      this.events.emit("stateChanged");
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        bestScore: Math.round(Math.max(this.state.bestScore, this.state.score)),
        unlockedStage: this.state.unlockedStage,
        bestEnergyByStage: { ...this.state.bestEnergyByStage },
        seenPopups: [...this.state.seenPopups],
        tutorialCompleted: this.tutorialCompleted
      };
    }
    getStage() {
      return STAGES[this.state.stageIndex] ?? STAGES[0];
    }
    calcBaseOsmotic(salinityGPerL) {
      return Math.round(salinityGPerL * 0.78 * 10) / 10;
    }
    startStage(stageIndex, forceTutorial = false) {
      const idx = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
      const stage = STAGES[idx];
      const s = this.state;
      s.screen = "playing";
      s.stageIndex = idx;
      s.paused = false;
      s.glossaryOpen = false;
      s.activePopup = null;
      s.activeEvent = null;
      s.feedSalinity = stage.baseSalinity;
      s.osmoticThreshold = this.calcBaseOsmotic(stage.baseSalinity);
      s.membraneFouling = 0;
      s.totalYield = 0;
      s.targetYield = stage.targetYield;
      s.totalEnergyKwh = 0;
      s.avgEnergyPerM3 = stage.targetEnergyKwh;
      s.optimalStreakSec = 0;
      s.optimalTimeSec = 0;
      s.shiftTimeSec = 0;
      s.score = 0;
      s.eventsResolved = 0;
      s.backwashActive = false;
      s.backwashTimer = 0;
      s.nextEventTimer = stage.eventIntervalSec;
      s.optimalFlashTimer = 0;
      s.eventFlashTimer = 0;
      s.statusBanner = "";
      s.statusBannerTimer = 0;
      this.wasOptimal = false;
      this.firstFoulingShown = s.seenPopups.includes("first_fouling");
      const runTutorial = idx === 0 && (forceTutorial || !this.tutorialCompleted);
      s.tutorialActive = runTutorial;
      s.tutorialStepIndex = 0;
      s.tutorialStepTimer = 0;
      if (runTutorial) {
        s.feedValve = 25;
        s.pumpPressure = 4;
        s.erxEnabled = false;
      } else {
        s.feedValve = 55;
        s.pumpPressure = Math.max(6, Math.round(s.osmoticThreshold - 4));
        s.erxEnabled = idx > 0;
        if (stage.introPopupId && EXPLANATION_POPUPS[stage.introPopupId]) {
          this.showPopup(stage.introPopupId, true);
        }
      }
      this.recomputeMetrics(0);
      this.initParticles();
      this.events.emit("stateChanged");
    }
    startTitleDemo() {
      const s = this.state;
      s.screen = "title";
      s.stageIndex = 0;
      s.feedSalinity = 28;
      s.osmoticThreshold = this.calcBaseOsmotic(28);
      s.feedValve = 75;
      s.pumpPressure = 34;
      s.erxEnabled = true;
      s.membraneFouling = 8;
      s.backwashActive = false;
      s.activeEvent = null;
      s.activePopup = null;
      s.tutorialActive = false;
      this.recomputeMetrics(0);
      this.initParticles();
      this.events.emit("stateChanged");
    }
    setFeedValve(val) {
      const clamped = Math.max(0, Math.min(100, Math.round(val)));
      if (clamped !== this.state.feedValve) {
        this.state.feedValve = clamped;
        this.events.emit("sfx", "valve");
        this.recomputeMetrics(0);
        this.checkTutorialProgress();
        this.events.emit("stateChanged");
      }
    }
    setPumpPressure(val) {
      const clamped = Math.max(0, Math.min(80, Math.round(val)));
      if (clamped !== this.state.pumpPressure) {
        this.state.pumpPressure = clamped;
        this.recomputeMetrics(0);
        this.checkTutorialProgress();
        this.events.emit("stateChanged");
      }
    }
    toggleErx(forceValue) {
      const next = typeof forceValue === "boolean" ? forceValue : !this.state.erxEnabled;
      if (next !== this.state.erxEnabled) {
        this.state.erxEnabled = next;
        this.events.emit("sfx", "toggle");
        if (this.state.activeEvent?.type === "erx_trip" && next) {
          this.resolveActiveEvent("ERX Loop Restored! +120 pts");
        }
        this.recomputeMetrics(0);
        this.checkTutorialProgress();
        this.events.emit("stateChanged");
      }
    }
    triggerBackwash() {
      const s = this.state;
      if (s.backwashActive || s.screen !== "playing") return;
      s.backwashActive = true;
      s.backwashTimer = 3.2;
      this.events.emit("sfx", "backwash");
      this.setBanner("BACKWASH FLUSHING MEMBRANE PORES...", "neutral", 3.2);
      this.events.emit("floatingText", 525, 210, "BACKWASHING!", "#38bdf8");
      if (s.activeEvent?.type === "fouling_surge") {
        this.resolveActiveEvent("Fouling Surge Cleared! +120 pts");
      }
      this.checkTutorialProgress();
      this.events.emit("stateChanged");
    }
    advanceTutorialStep() {
      const s = this.state;
      if (!s.tutorialActive) return;
      this.events.emit("sfx", "ui");
      s.tutorialStepIndex += 1;
      s.tutorialStepTimer = 0;
      if (s.tutorialStepIndex === 4) {
        s.membraneFouling = 46;
        this.recomputeMetrics(0);
      }
      if (s.tutorialStepIndex >= TUTORIAL_STEPS.length) {
        s.tutorialActive = false;
        this.tutorialCompleted = true;
        s.score += 150;
        this.events.emit("sfx", "optimal");
        this.setBanner("DRY-RUN COMPLETE! LIVE SHIFT ACTIVE", "optimal", 4);
        this.events.emit("floatingText", 500, 140, "CERTIFIED OPERATOR! +150", "#4ade80");
        this.events.emit("saveNeeded");
      }
      this.events.emit("stateChanged");
    }
    skipTutorial() {
      const s = this.state;
      if (!s.tutorialActive) return;
      s.tutorialActive = false;
      this.tutorialCompleted = true;
      s.feedValve = 70;
      s.pumpPressure = Math.round(s.osmoticThreshold + 12);
      s.erxEnabled = true;
      s.membraneFouling = 5;
      this.events.emit("sfx", "ui");
      this.setBanner("TUTORIAL SKIPPED \u2014 LIVE SHIFT ACTIVE", "neutral", 3);
      this.recomputeMetrics(0);
      this.events.emit("saveNeeded");
      this.events.emit("stateChanged");
    }
    checkTutorialProgress() {
      const s = this.state;
      if (!s.tutorialActive) return;
      const step = TUTORIAL_STEPS[s.tutorialStepIndex];
      if (!step) return;
      if (step.id === "tut_valve" && s.feedValve >= 60) {
        this.advanceTutorialStep();
      } else if (step.id === "tut_pump" && s.operatingMode === "optimal") {
        this.advanceTutorialStep();
      } else if (step.id === "tut_erx" && s.erxEnabled) {
        this.advanceTutorialStep();
      } else if (step.id === "tut_backwash" && s.backwashActive) {
        this.advanceTutorialStep();
      }
    }
    showPopup(popupId, force = false) {
      const popup = EXPLANATION_POPUPS[popupId];
      if (!popup) return;
      if (!force && this.state.seenPopups.includes(popupId)) return;
      if (!this.state.seenPopups.includes(popupId)) {
        this.state.seenPopups.push(popupId);
      }
      this.state.activePopup = popup;
      this.events.emit("sfx", "ui");
      this.events.emit("stateChanged");
    }
    dismissPopup() {
      if (!this.state.activePopup) return;
      this.state.activePopup = null;
      this.events.emit("sfx", "ui");
      this.events.emit("stateChanged");
    }
    toggleGlossary(open) {
      const next = typeof open === "boolean" ? open : !this.state.glossaryOpen;
      this.state.glossaryOpen = next;
      this.events.emit("sfx", "ui");
      this.events.emit("stateChanged");
    }
    setBanner(text, tone, duration = 3.5) {
      this.state.statusBanner = text;
      this.state.statusBannerTone = tone;
      this.state.statusBannerTimer = duration;
    }
    triggerMaintenanceEvent(forcedType) {
      const s = this.state;
      if (s.screen !== "playing" || s.activeEvent) return;
      const stage = this.getStage();
      const pool = stage.allowedEvents;
      const chosen = forcedType ?? pool[Math.floor(this.rand() * pool.length)] ?? "valve_drop";
      let ev;
      if (chosen === "valve_drop") {
        s.pumpPressure = Math.max(4, Math.round(s.pumpPressure - 15));
        s.feedValve = Math.max(25, Math.round(s.feedValve - 22));
        ev = {
          type: "valve_drop",
          title: "FAULTY VALVE \u2014 PRESSURE DROP",
          shortHint: "Recalibrate Feed Valve & Pump Pressure into the green zone!",
          timeRemaining: 18,
          duration: 18,
          salinityDelta: 0,
          resolved: false
        };
        this.showPopup("event_valve_drop");
      } else if (chosen === "salinity_spike") {
        const spike = 10 + Math.round(this.rand() * 4);
        ev = {
          type: "salinity_spike",
          title: `TIDAL SALINITY SPIKE (+${spike} g/L)`,
          shortHint: "Osmotic threshold jumped! Raise Pump Pressure above the amber line.",
          timeRemaining: 18,
          duration: 18,
          salinityDelta: spike,
          resolved: false
        };
        this.showPopup("event_salinity_spike");
      } else if (chosen === "fouling_surge") {
        s.membraneFouling = Math.min(82, s.membraneFouling + 32);
        ev = {
          type: "fouling_surge",
          title: "MINERAL FOULING SURGE",
          shortHint: "Membrane clogging fast! Trigger BACKWASH to flush pores.",
          timeRemaining: 16,
          duration: 16,
          salinityDelta: 0,
          resolved: false
        };
        this.showPopup("event_fouling_surge");
      } else {
        s.erxEnabled = false;
        ev = {
          type: "erx_trip",
          title: "PRESSURE EXCHANGER OFFLINE",
          shortHint: "Re-engage Energy Recovery (ERX) to lower kWh/m\xB3!",
          timeRemaining: 16,
          duration: 16,
          salinityDelta: 0,
          resolved: false
        };
        this.showPopup("event_erx_trip");
      }
      s.activeEvent = ev;
      s.eventFlashTimer = 1.2;
      this.events.emit("sfx", "alert");
      this.setBanner(`ALERT: ${ev.title}`, "alert", 4.5);
      this.recomputeMetrics(0);
      this.events.emit("stateChanged");
    }
    resolveActiveEvent(message) {
      const s = this.state;
      if (!s.activeEvent || s.activeEvent.resolved) return;
      s.activeEvent.resolved = true;
      s.eventsResolved += 1;
      s.score += 120;
      s.optimalFlashTimer = 1.2;
      this.events.emit("sfx", "optimal");
      this.setBanner(message, "optimal", 3.5);
      this.events.emit("floatingText", 525, 130, "+120 RECALIBRATED!", "#4ade80");
      if (s.activeEvent.type !== "salinity_spike") {
        s.activeEvent = null;
        s.nextEventTimer = this.getStage().eventIntervalSec;
      }
    }
    step(dt) {
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      this.time += clampedDt;
      const s = this.state;
      if (s.screen === "title") {
        this.updateMechanicalVisuals(clampedDt);
        this.updateParticles(clampedDt);
        return;
      }
      if (s.screen !== "playing" || s.paused || s.activePopup || s.glossaryOpen) {
        return;
      }
      s.shiftTimeSec += clampedDt;
      if (s.optimalFlashTimer > 0) s.optimalFlashTimer = Math.max(0, s.optimalFlashTimer - clampedDt);
      if (s.eventFlashTimer > 0) s.eventFlashTimer = Math.max(0, s.eventFlashTimer - clampedDt);
      if (s.statusBannerTimer > 0) {
        s.statusBannerTimer = Math.max(0, s.statusBannerTimer - clampedDt);
        if (s.statusBannerTimer === 0) s.statusBanner = "";
      }
      if (s.backwashActive) {
        s.backwashTimer -= clampedDt;
        s.membraneFouling = Math.max(2, s.membraneFouling - 28 * clampedDt);
        if (s.backwashTimer <= 0) {
          s.backwashActive = false;
          s.backwashTimer = 0;
          s.membraneFouling = Math.min(s.membraneFouling, 4);
          this.setBanner("MEMBRANE CLEAN \u2014 READY FOR OPTIMAL FLOW", "optimal", 2.8);
          this.events.emit("sfx", "optimal");
        }
      }
      if (s.activeEvent) {
        s.activeEvent.timeRemaining -= clampedDt;
        if (!s.activeEvent.resolved && (s.activeEvent.type === "valve_drop" || s.activeEvent.type === "salinity_spike") && s.operatingMode === "optimal") {
          this.resolveActiveEvent("OPTIMAL PRESSURE RESTORED! +120 pts");
        }
        if (s.activeEvent && s.activeEvent.timeRemaining <= 0) {
          s.activeEvent = null;
          s.nextEventTimer = this.getStage().eventIntervalSec;
          this.setBanner("CONDITIONS STABILIZED \u2014 CHECK PRESSURE", "neutral", 3);
        }
      } else if (!s.tutorialActive && s.totalYield > s.targetYield * 0.14) {
        s.nextEventTimer -= clampedDt;
        if (s.nextEventTimer <= 0) {
          this.triggerMaintenanceEvent();
        }
      }
      this.recomputeMetrics(clampedDt);
      if (!s.tutorialActive && !this.firstFoulingShown && s.membraneFouling >= 48) {
        this.firstFoulingShown = true;
        this.showPopup("first_fouling");
      }
      const isOptimalNow = s.operatingMode === "optimal";
      if (isOptimalNow && !this.wasOptimal) {
        s.optimalFlashTimer = 0.9;
        this.events.emit("sfx", "optimal");
        if (!s.statusBanner) {
          this.setBanner("OPTIMAL REVERSE OSMOSIS ZONE!", "optimal", 2.4);
        }
      }
      this.wasOptimal = isOptimalNow;
      if (!s.backwashActive && s.pureWaterFlow > 0) {
        const producedM3 = s.pureWaterFlow / 20 * clampedDt;
        if (!s.tutorialActive || s.totalYield < s.targetYield * 0.15) {
          s.totalYield = Math.min(s.targetYield, s.totalYield + producedM3);
        }
        const energySpent = producedM3 * s.energyPerM3;
        s.totalEnergyKwh += energySpent;
        if (s.totalYield > 0.2) {
          s.avgEnergyPerM3 = s.totalEnergyKwh / s.totalYield;
        }
        if (isOptimalNow) {
          s.optimalTimeSec += clampedDt;
          s.optimalStreakSec += clampedDt;
          const efficiencyMult = s.erxEnabled ? 1.45 : 1;
          s.score += producedM3 * 12 * efficiencyMult;
        } else {
          s.optimalStreakSec = 0;
          s.score += producedM3 * 5;
        }
      } else {
        s.optimalStreakSec = 0;
      }
      if (!s.tutorialActive && s.totalYield >= s.targetYield) {
        this.completeStage();
      }
      this.updateMechanicalVisuals(clampedDt);
      this.updateParticles(clampedDt);
    }
    recomputeMetrics(dt) {
      const s = this.state;
      const stage = this.getStage();
      const naturalDrift = Math.sin(this.time * 0.35) * 0.6;
      const spike = s.activeEvent ? s.activeEvent.salinityDelta : 0;
      s.feedSalinity = Math.max(5, Math.round((stage.baseSalinity + spike + naturalDrift) * 10) / 10);
      s.osmoticThreshold = this.calcBaseOsmotic(s.feedSalinity);
      s.effectiveThreshold = Math.round((s.osmoticThreshold + s.membraneFouling * 0.16) * 10) / 10;
      s.netDrivingPressure = Math.round((s.pumpPressure - s.effectiveThreshold) * 10) / 10;
      if (dt > 0 && !s.backwashActive && (!s.tutorialActive || s.tutorialStepIndex >= 4)) {
        const flowFactor = s.feedValve / 100;
        const overPressPenalty = s.netDrivingPressure > 22 ? 1.85 : 1;
        const salinityFactor = 0.7 + s.feedSalinity / 40;
        if (s.pumpPressure > 4 && flowFactor > 0.05) {
          s.membraneFouling = Math.min(
            100,
            s.membraneFouling + stage.foulingRate * flowFactor * overPressPenalty * salinityFactor * dt
          );
        }
      }
      const valveFactor = s.feedValve / 100;
      const foulingTransmission = Math.max(0.18, 1 - s.membraneFouling / 100 * 0.72);
      if (s.backwashActive) {
        s.operatingMode = "backwash";
        s.pureWaterFlow = 0;
        s.energyPerM3 = 0;
        return;
      }
      if (s.feedValve < 5) {
        s.operatingMode = "idle";
        s.pureWaterFlow = 0;
        s.energyPerM3 = 0;
        return;
      }
      if (s.netDrivingPressure < -0.5) {
        s.operatingMode = "natural_osmosis";
        s.pureWaterFlow = 0;
        s.energyPerM3 = 0;
        return;
      }
      const driving = Math.max(0, s.netDrivingPressure);
      const rawFlow = driving * 2.4 * valveFactor * foulingTransmission;
      s.pureWaterFlow = Math.round(Math.min(72, rawFlow) * 10) / 10;
      const erxFactor = s.erxEnabled ? 0.58 : 1;
      const foulingPenalty = 1 + s.membraneFouling / 100 * 0.65;
      const overPressWaste = driving > 22 ? 1 + (driving - 22) * 0.032 : 1;
      const lowFlowOverhead = s.pureWaterFlow < 10 ? 1.35 : 1;
      const baseKwh = (0.95 + s.pumpPressure * 0.095) * erxFactor * foulingPenalty * overPressWaste * lowFlowOverhead;
      s.energyPerM3 = Math.round(Math.max(1.2, Math.min(14.5, baseKwh)) * 100) / 100;
      if (s.membraneFouling >= 75) {
        s.operatingMode = "fouled";
      } else if (driving >= 7 && driving <= 22 && s.feedValve >= 45 && s.membraneFouling < 60) {
        s.operatingMode = "optimal";
      } else if (driving > 22) {
        s.operatingMode = "over_pressure";
      } else {
        s.operatingMode = "sub_optimal";
      }
    }
    completeStage() {
      const s = this.state;
      const stage = this.getStage();
      s.screen = "stage_complete";
      s.activeEvent = null;
      const energyBonus = Math.max(0, Math.round((stage.targetEnergyKwh + 1.8 - s.avgEnergyPerM3) * 140));
      s.score = Math.round(s.score + energyBonus + 200);
      s.bestScore = Math.max(s.bestScore, s.score);
      const prevBestEnergy = s.bestEnergyByStage[s.stageIndex];
      if (!prevBestEnergy || s.avgEnergyPerM3 < prevBestEnergy) {
        s.bestEnergyByStage[s.stageIndex] = Math.round(s.avgEnergyPerM3 * 100) / 100;
      }
      if (s.stageIndex + 1 < STAGES.length && s.unlockedStage < s.stageIndex + 1) {
        s.unlockedStage = s.stageIndex + 1;
      }
      this.events.emit("sfx", "complete");
      this.events.emit("stageComplete", s.stageIndex);
      this.events.emit("saveNeeded");
      this.events.emit("stateChanged");
    }
    getGrade() {
      const stage = this.getStage();
      const avg = this.state.avgEnergyPerM3;
      if (avg <= stage.targetEnergyKwh + 0.35) {
        return { letter: "A+", label: "Eco-Master Engineer", color: "#4ade80" };
      }
      if (avg <= stage.targetEnergyKwh + 1.1) {
        return { letter: "A", label: "High-Efficiency Plant", color: "#38bdf8" };
      }
      if (avg <= stage.targetEnergyKwh + 2) {
        return { letter: "B", label: "Solid Operation", color: "#fbbf24" };
      }
      return { letter: "C", label: "Energy Heavy \u2014 Try ERX!", color: "#fb923c" };
    }
    updateMechanicalVisuals(dt) {
      const s = this.state;
      const pumpSpeed = s.feedValve > 2 ? s.pumpPressure / 25 * 6.5 : 0.2;
      this.pumpAngle = (this.pumpAngle + pumpSpeed * dt) % (Math.PI * 2);
      const erxSpeed = s.erxEnabled && s.feedValve > 5 && s.pumpPressure > 5 ? s.pumpPressure / 28 * 7.5 : 0;
      this.erxAngle = (this.erxAngle + erxSpeed * dt) % (Math.PI * 2);
      const targetValveAngle = s.feedValve / 100 * Math.PI * 1.5;
      this.valveAngle += (targetValveAngle - this.valveAngle) * Math.min(1, dt * 10);
    }
    initParticles() {
      this.particles = [];
      for (let i = 0; i < 34; i++) {
        const isSalt = i % 3 === 0;
        this.particles.push({
          x: 115 + this.rand() * 275,
          y: 252 + (this.rand() - 0.5) * 18,
          vx: 0,
          vy: 0,
          kind: isSalt ? "salt" : "water",
          region: "intake",
          phase: this.rand() * Math.PI * 2,
          radius: isSalt ? 3.8 : 3.2
        });
      }
      for (let i = 0; i < 64; i++) {
        const isSalt = i % 2 === 0;
        this.particles.push({
          x: 412 + this.rand() * 102,
          y: 190 + this.rand() * 140,
          vx: 0,
          vy: 0,
          kind: isSalt ? "salt" : "water",
          region: "feed_chamber",
          phase: this.rand() * Math.PI * 2,
          radius: isSalt ? 4.2 : 3.4
        });
      }
      for (let i = 0; i < 42; i++) {
        this.particles.push({
          x: 536 + this.rand() * 104,
          y: 190 + this.rand() * 140,
          vx: 0,
          vy: 0,
          kind: "water",
          region: "permeate_chamber",
          phase: this.rand() * Math.PI * 2,
          radius: 3.4
        });
      }
      for (let i = 0; i < 30; i++) {
        const isSalt = i % 2 === 0;
        this.particles.push({
          x: 310 + this.rand() * 320,
          y: 432 + (this.rand() - 0.5) * 12,
          vx: 0,
          vy: 0,
          kind: isSalt ? "salt" : "water",
          region: "brine_loop",
          phase: this.rand() * Math.PI * 2,
          radius: isSalt ? 4 : 3
        });
      }
      for (let i = 0; i < 20; i++) {
        this.particles.push({
          x: 655 + this.rand() * 125,
          y: 252 + (this.rand() - 0.5) * 14,
          vx: 0,
          vy: 0,
          kind: "water",
          region: "clean_pipe",
          phase: this.rand() * Math.PI * 2,
          radius: 3.3
        });
      }
    }
    updateParticles(dt) {
      const s = this.state;
      const flowSpeed = s.feedValve / 100 * (35 + s.pumpPressure * 2.2);
      const isOsmosis = s.operatingMode === "natural_osmosis";
      const isBackwash = s.backwashActive;
      const isProducing = s.pureWaterFlow > 0.5;
      for (const p of this.particles) {
        p.phase += dt * 4;
        if (p.region === "intake") {
          p.x += flowSpeed * dt;
          p.y = 256 + Math.sin(p.phase + p.x * 0.04) * 7;
          if (p.x > 395) p.x = 115;
        } else if (p.region === "feed_chamber") {
          const driftX = isBackwash ? -55 : isOsmosis ? -20 : isProducing ? 28 + s.netDrivingPressure * 1.9 : 8;
          p.x += (driftX + Math.cos(p.phase) * 14) * dt;
          p.y += Math.sin(p.phase * 1.35 + p.x * 0.03) * 38 * dt;
          if (p.y < 194) p.y = 194;
          if (p.y > 328) p.y = 328;
          if (p.x >= 515) {
            if (p.kind === "salt") {
              if (p.y > 312) {
                p.x = 414;
                p.y = 220 + this.rand() * 72;
              } else {
                p.x = 508 - this.rand() * 8;
                p.y += 14 * dt;
              }
            } else if (isProducing && !isBackwash) {
              p.x = 414 + this.rand() * 20;
              p.y = 198 + this.rand() * 124;
            } else {
              p.x = 514;
            }
          }
          if (p.x < 412) {
            p.x = isBackwash || isOsmosis ? 510 : 412;
          }
        } else if (p.region === "permeate_chamber") {
          if (isBackwash) {
            p.x -= 95 * dt;
            if (p.x < 530) p.x = 640;
          } else if (isOsmosis) {
            p.x -= 48 * dt;
            if (p.x < 528) p.x = 640;
          } else if (isProducing) {
            p.x += (35 + s.pureWaterFlow * 1.8) * dt;
            if (p.x > 642) p.x = 532;
          } else {
            p.x += Math.cos(p.phase) * 8 * dt;
          }
          p.y += Math.sin(p.phase * 1.1) * 16 * dt;
          if (p.y < 188) p.y = 188;
          if (p.y > 332) p.y = 332;
        } else if (p.region === "brine_loop") {
          const brineSpeed = s.feedValve > 5 ? 35 + s.pumpPressure * 1.6 : 0;
          p.x += brineSpeed * dt;
          p.y = 432 + Math.sin(p.phase + p.x * 0.05) * 5;
          if (p.x > 665) p.x = 345;
        } else if (p.region === "clean_pipe") {
          if (isBackwash) {
            p.x -= 85 * dt;
            if (p.x < 655) p.x = 782;
          } else if (isOsmosis) {
            p.x -= 28 * dt;
            if (p.x < 655) p.x = 782;
          } else if (isProducing) {
            p.x += (45 + s.pureWaterFlow * 2.1) * dt;
            if (p.x > 782) p.x = 655;
          }
          p.y = 256 + Math.sin(p.phase + p.x * 0.06) * 5;
        }
      }
    }
  };

  // src/renderer.ts
  var HOTSPOTS = [
    { id: "valve", x: 165, y: 205, w: 92, h: 105 },
    { id: "pump", x: 278, y: 192, w: 106, h: 128 },
    { id: "membrane", x: 400, y: 170, w: 252, h: 185 },
    { id: "erx", x: 455, y: 386, w: 140, h: 96 }
  ];
  var SchematicRenderer = class {
    canvas;
    ctx;
    sim;
    bgImg = null;
    bgLoaded = false;
    floatingLabels = [];
    // Transform cache for pointer hit-testing
    viewScale = 1;
    viewOffsetX = 0;
    viewOffsetY = 0;
    cssW = 1e3;
    cssH = 540;
    constructor(canvas, sim) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable");
      this.ctx = ctx;
      this.sim = sim;
      const img = new Image();
      img.onload = () => {
        this.bgImg = img;
        this.bgLoaded = true;
      };
      img.src = "assets/bg_lab.png";
      sim.events.on("floatingText", (x, y, text, color) => {
        this.floatingLabels.push({ x, y, text, color, life: 1.8, maxLife: 1.8 });
      });
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cssW = rect.width;
      this.cssH = rect.height;
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const padX = 12;
      const padY = 10;
      const availW = Math.max(100, this.cssW - padX * 2);
      const availH = Math.max(100, this.cssH - padY * 2);
      this.viewScale = Math.min(availW / SCHEMATIC_W, availH / SCHEMATIC_H);
      this.viewOffsetX = (this.cssW - SCHEMATIC_W * this.viewScale) * 0.5;
      this.viewOffsetY = (this.cssH - SCHEMATIC_H * this.viewScale) * 0.5;
    }
    hitTest(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const lx = (clientX - rect.left - this.viewOffsetX) / this.viewScale;
      const ly = (clientY - rect.top - this.viewOffsetY) / this.viewScale;
      for (const h of HOTSPOTS) {
        if (lx >= h.x && lx <= h.x + h.w && ly >= h.y && ly <= h.y + h.h) {
          return h.id;
        }
      }
      return null;
    }
    render(dt) {
      const ctx = this.ctx;
      const w = this.cssW;
      const h = this.cssH;
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, "#071321");
      bgGrad.addColorStop(0.55, "#0b1e34");
      bgGrad.addColorStop(1, "#07111e");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded && this.bgImg) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        const imgAspect = this.bgImg.width / this.bgImg.height;
        const canvasAspect = w / h;
        let drawW = w;
        let drawH = h;
        let drawX = 0;
        let drawY = 0;
        if (canvasAspect > imgAspect) {
          drawH = w / imgAspect;
          drawY = (h - drawH) * 0.5;
        } else {
          drawW = h * imgAspect;
          drawX = (w - drawW) * 0.5;
        }
        ctx.drawImage(this.bgImg, drawX, drawY, drawW, drawH);
        ctx.restore();
      }
      ctx.save();
      ctx.translate(this.viewOffsetX, this.viewOffsetY);
      ctx.scale(this.viewScale, this.viewScale);
      this.drawBlueprintFrame(ctx);
      this.drawPipes(ctx);
      this.drawParticles(ctx, "pipes");
      this.drawSeawaterIntake(ctx);
      this.drawFeedValve(ctx);
      this.drawHighPressurePump(ctx);
      this.drawMembraneChamber(ctx);
      this.drawParticles(ctx, "chambers");
      this.drawBalanceFulcrum(ctx);
      this.drawEnergyRecoveryUnit(ctx);
      this.drawCleanWaterTank(ctx);
      this.drawFlowIndicators(ctx);
      this.drawTutorialSpotlight(ctx);
      this.drawFloatingLabels(ctx, dt);
      ctx.restore();
    }
    drawBlueprintFrame(ctx) {
      ctx.save();
      ctx.strokeStyle = "rgba(148, 197, 255, 0.055)";
      ctx.lineWidth = 1;
      for (let x = 20; x < SCHEMATIC_W; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 12);
        ctx.lineTo(x, SCHEMATIC_H - 12);
        ctx.stroke();
      }
      for (let y = 20; y < SCHEMATIC_H; y += 40) {
        ctx.beginPath();
        ctx.moveTo(12, y);
        ctx.lineTo(SCHEMATIC_W - 12, y);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(148, 197, 255, 0.22)";
      ctx.lineWidth = 1.5;
      const corners = [
        [14, 14, 1, 1],
        [SCHEMATIC_W - 14, 14, -1, 1],
        [14, SCHEMATIC_H - 14, 1, -1],
        [SCHEMATIC_W - 14, SCHEMATIC_H - 14, -1, -1]
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * 18);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx * 18, cy);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawPipeSegment(ctx, x1, y1, x2, y2, thickness, fluidColor) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#94a8be";
      ctx.lineWidth = thickness + 8;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.strokeStyle = "#0d2238";
      ctx.lineWidth = thickness + 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.strokeStyle = fluidColor;
      ctx.lineWidth = thickness - 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(224, 242, 254, 0.24)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1 - thickness * 0.26);
      ctx.lineTo(x2, y2 - thickness * 0.26);
      ctx.stroke();
      ctx.restore();
    }
    drawPipes(ctx) {
      const s = this.sim.state;
      const saltyColor = s.feedSalinity > 40 ? "#0f6a8a" : "#1684a8";
      const cleanColor = s.operatingMode === "optimal" ? "#38bdf8" : "#269fd6";
      const brineColor = "#0c526e";
      this.drawPipeSegment(ctx, 108, 256, 408, 256, 22, saltyColor);
      this.drawPipeSegment(ctx, 642, 256, 788, 256, 22, cleanColor);
      this.drawPipeSegment(ctx, 460, 338, 460, 432, 18, brineColor);
      this.drawPipeSegment(ctx, 460, 432, 684, 432, 18, brineColor);
      const erxActive = s.erxEnabled && s.feedValve > 5 && s.pumpPressure > 5;
      const erxPipeColor = erxActive ? "#0ea5e9" : "#1e3248";
      this.drawPipeSegment(ctx, 460, 432, 330, 432, 14, erxPipeColor);
      this.drawPipeSegment(ctx, 330, 432, 330, 304, 14, erxPipeColor);
      if (erxActive) {
        ctx.save();
        const pulseOffset = this.sim.time * 110 % 44;
        ctx.strokeStyle = "#7dd3fc";
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 32]);
        ctx.lineDashOffset = pulseOffset;
        ctx.beginPath();
        ctx.moveTo(458, 432);
        ctx.lineTo(330, 432);
        ctx.lineTo(330, 308);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.fillStyle = "#94a3b8";
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("\u25B6 BRINE", 698, 428);
      ctx.fillStyle = s.erxEnabled ? "#7dd3fc" : "#fbbf24";
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillText(s.erxEnabled ? "Low-P Out" : "High-P Waste", 698, 443);
      ctx.restore();
    }
    drawSeawaterIntake(ctx) {
      const s = this.sim.state;
      const x = 22;
      const y = 175;
      const w = 96;
      const h = 165;
      ctx.save();
      this.roundRect(ctx, x, y, w, h, 10);
      ctx.fillStyle = "#0c233a";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#cbd5e1";
      ctx.stroke();
      ctx.save();
      this.roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 7);
      ctx.clip();
      const waterTop = y + 34;
      const waterGrad = ctx.createLinearGradient(0, waterTop, 0, y + h);
      waterGrad.addColorStop(0, "#1e88ad");
      waterGrad.addColorStop(1, "#0b4a66");
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      for (let px = x; px <= x + w; px += 8) {
        const wy = waterTop + Math.sin(this.sim.time * 2.8 + px * 0.08) * 3.5;
        ctx.lineTo(px, wy);
      }
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fbbf24";
      const dotCount = Math.min(26, Math.round(s.feedSalinity * 0.5));
      for (let i = 0; i < dotCount; i++) {
        const dx = x + 12 + (i * 31 + Math.floor(this.sim.time * 12)) % (w - 24);
        const dy = waterTop + 14 + i * 23 % (h - 56);
        ctx.beginPath();
        ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = "#e2e8f0";
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("SEAWATER", x + w / 2, y - 22);
      ctx.fillText("INTAKE", x + w / 2, y - 8);
      const spikeActive = s.activeEvent?.type === "salinity_spike";
      this.drawReadoutPill(
        ctx,
        x + w / 2,
        y + h + 22,
        `${s.feedSalinity.toFixed(1)} g/L`,
        spikeActive ? "#f59e0b" : "#38bdf8",
        spikeActive
      );
      ctx.fillStyle = "#94a3b8";
      ctx.font = '600 10px "Chakra Petch", sans-serif';
      ctx.fillText("SALINITY", x + w / 2, y + h + 44);
      ctx.restore();
    }
    drawFeedValve(ctx) {
      const s = this.sim.state;
      const cx = 212;
      const cy = 256;
      ctx.save();
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(cx - 24, cy - 19, 8, 38);
      ctx.fillRect(cx + 16, cy - 19, 8, 38);
      ctx.fillStyle = "#334e68";
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2.5;
      this.roundRect(ctx, cx - 18, cy - 16, 36, 32, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(cx - 4, cy - 42, 8, 26);
      ctx.save();
      ctx.translate(cx, cy - 44);
      ctx.rotate(this.sim.valveAngle);
      const wheelColor = s.activeEvent?.type === "valve_drop" ? "#f59e0b" : "#38bdf8";
      ctx.strokeStyle = wheelColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
        ctx.stroke();
      }
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#e2e8f0";
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("FEED VALVE", cx, cy - 72);
      this.drawReadoutPill(
        ctx,
        cx,
        cy + 36,
        `${s.feedValve}%`,
        s.feedValve >= 45 ? "#38bdf8" : "#f59e0b",
        s.activeEvent?.type === "valve_drop"
      );
      ctx.restore();
    }
    drawHighPressurePump(ctx) {
      const s = this.sim.state;
      const cx = 330;
      const cy = 256;
      const r = 34;
      ctx.save();
      if (s.operatingMode === "optimal") {
        ctx.shadowColor = "#22c55e";
        ctx.shadowBlur = 18;
      } else if (s.operatingMode === "over_pressure") {
        ctx.shadowColor = "#f59e0b";
        ctx.shadowBlur = 16;
      }
      const housingGrad = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, r + 4);
      housingGrad.addColorStop(0, "#e2e8f0");
      housingGrad.addColorStop(0.55, "#94a3b8");
      housingGrad.addColorStop(1, "#475569");
      ctx.fillStyle = housingGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#0c233a";
      ctx.beginPath();
      ctx.arc(cx, cy, r - 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.sim.pumpAngle);
      ctx.strokeStyle = s.operatingMode === "optimal" ? "#4ade80" : "#38bdf8";
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(
          Math.cos(a + 0.4) * 14,
          Math.sin(a + 0.4) * 14,
          Math.cos(a) * (r - 10),
          Math.sin(a) * (r - 10)
        );
        ctx.stroke();
      }
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      const gx = cx;
      const gy = cy - 66;
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = s.operatingMode === "optimal" ? "#4ade80" : "#cbd5e1";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(gx, gy, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const threshAngle = Math.PI * 0.75 + Math.min(80, s.effectiveThreshold) / 80 * Math.PI * 1.5;
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(gx, gy, 16, Math.PI * 0.75, threshAngle);
      ctx.stroke();
      const optEndAngle = Math.PI * 0.75 + Math.min(80, s.effectiveThreshold + 22) / 80 * Math.PI * 1.5;
      ctx.strokeStyle = "#22c55e";
      ctx.beginPath();
      ctx.arc(gx, gy, 16, threshAngle, optEndAngle);
      ctx.stroke();
      const needleAngle = Math.PI * 0.75 + Math.min(80, s.pumpPressure) / 80 * Math.PI * 1.5;
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + Math.cos(needleAngle) * 14, gy + Math.sin(needleAngle) * 14);
      ctx.stroke();
      ctx.fillStyle = "#e2e8f0";
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("HP PUMP", cx, gy - 30);
      const pillColor = s.operatingMode === "optimal" ? "#4ade80" : s.operatingMode === "over_pressure" ? "#f59e0b" : "#38bdf8";
      this.drawReadoutPill(ctx, cx, cy + 54, `${s.pumpPressure} bar`, pillColor, s.operatingMode === "optimal");
      ctx.restore();
    }
    drawMembraneChamber(ctx) {
      const s = this.sim.state;
      const x = 406;
      const y = 176;
      const w = 240;
      const h = 166;
      const midX = x + w / 2;
      ctx.save();
      if (s.operatingMode === "optimal") {
        ctx.shadowColor = "#22c55e";
        ctx.shadowBlur = 22;
      } else if (s.operatingMode === "natural_osmosis" || s.operatingMode === "fouled") {
        ctx.shadowColor = "#f59e0b";
        ctx.shadowBlur = 18;
      }
      this.roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 16);
      const frameGrad = ctx.createLinearGradient(x, y, x, y + h);
      frameGrad.addColorStop(0, "#e2e8f0");
      frameGrad.addColorStop(0.5, "#94a3b8");
      frameGrad.addColorStop(1, "#64748b");
      ctx.fillStyle = frameGrad;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.save();
      this.roundRect(ctx, x, y, w, h, 11);
      ctx.clip();
      const leftGrad = ctx.createLinearGradient(x, y, midX, y);
      leftGrad.addColorStop(0, "#0d4e6d");
      leftGrad.addColorStop(1, "#126b8f");
      ctx.fillStyle = leftGrad;
      ctx.fillRect(x, y, w / 2, h);
      const rightGrad = ctx.createLinearGradient(midX, y, x + w, y);
      rightGrad.addColorStop(0, "#1e90c9");
      rightGrad.addColorStop(1, "#38bdf8");
      ctx.fillStyle = rightGrad;
      ctx.fillRect(midX, y, w / 2, h);
      if (s.backwashActive) {
        const pulse = 0.25 + 0.2 * Math.sin(this.sim.time * 16);
        ctx.fillStyle = `rgba(186, 230, 253, ${pulse})`;
        ctx.fillRect(x, y, w, h);
      }
      const poreGap = 11;
      ctx.fillStyle = "#e2e8f0";
      for (let py = y + 4; py < y + h - 4; py += poreGap) {
        ctx.fillRect(midX - 4, py, 8, 5);
      }
      ctx.strokeStyle = "rgba(241, 245, 249, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(midX - 5, y);
      ctx.lineTo(midX - 5, y + h);
      ctx.moveTo(midX + 5, y);
      ctx.lineTo(midX + 5, y + h);
      ctx.stroke();
      if (s.membraneFouling > 3) {
        const foulWidth = Math.min(26, s.membraneFouling / 100 * 26);
        const foulGrad = ctx.createLinearGradient(midX - 5 - foulWidth, 0, midX - 5, 0);
        foulGrad.addColorStop(0, "rgba(180, 130, 40, 0.05)");
        foulGrad.addColorStop(1, `rgba(217, 155, 38, ${0.35 + s.membraneFouling / 100 * 0.55})`);
        ctx.fillStyle = foulGrad;
        ctx.fillRect(midX - 5 - foulWidth, y, foulWidth, h);
        ctx.fillStyle = "rgba(245, 190, 75, 0.72)";
        const lumps = Math.floor(s.membraneFouling / 8);
        for (let i = 0; i < lumps; i++) {
          const ly = y + 10 + i * 29 % (h - 20);
          const lr = 2.5 + i % 3;
          ctx.beginPath();
          ctx.arc(midX - 6 - i % 4 * 2, ly, lr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = "rgba(255, 255, 255, 0.09)";
      ctx.fillRect(x, y, w, 24);
      ctx.restore();
      ctx.fillStyle = "rgba(254, 243, 199, 0.92)";
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("SALTY FEED", x + w * 0.25, y + 16);
      ctx.fillStyle = "rgba(224, 242, 254, 0.95)";
      ctx.fillText("PURE WATER", x + w * 0.75, y + 16);
      const barW = 136;
      const barX = midX - barW / 2;
      const barY = y + h + 14;
      ctx.fillStyle = "#0f172a";
      this.roundRect(ctx, barX, barY, barW, 14, 7);
      ctx.fill();
      ctx.strokeStyle = s.membraneFouling >= 55 ? "#f59e0b" : "#475569";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const fillW = Math.max(0, s.membraneFouling / 100 * (barW - 4));
      ctx.fillStyle = s.membraneFouling >= 65 ? "#ef4444" : s.membraneFouling >= 45 ? "#f59e0b" : "#38bdf8";
      this.roundRect(ctx, barX + 2, barY + 2, fillW, 10, 5);
      ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText(`FOULING ${Math.round(s.membraneFouling)}%`, midX, barY + 28);
      ctx.restore();
    }
    drawBalanceFulcrum(ctx) {
      const s = this.sim.state;
      const cx = 526;
      const cy = 96;
      const diff = s.pumpPressure - s.effectiveThreshold;
      const tiltRad = Math.max(-0.28, Math.min(0.28, diff / 28 * 0.24));
      ctx.save();
      ctx.fillStyle = "#cbd5e1";
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("OSMOTIC BALANCE FULCRUM", cx, 32);
      ctx.fillStyle = "#94a3b8";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 14, cy + 26);
      ctx.lineTo(cx + 14, cy + 26);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const ledColor = s.operatingMode === "optimal" ? "#4ade80" : s.operatingMode === "natural_osmosis" ? "#f59e0b" : s.operatingMode === "over_pressure" ? "#fb923c" : "#38bdf8";
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tiltRad);
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-98, 0);
      ctx.lineTo(98, 0);
      ctx.stroke();
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
      this.roundRect(ctx, -138, -32, 82, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fbbf24";
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText(`${s.effectiveThreshold.toFixed(1)} bar`, -97, -15);
      ctx.fillStyle = "#94a3b8";
      ctx.font = '700 9px "Chakra Petch", sans-serif';
      ctx.fillText("OSMOTIC", -97, -38);
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = ledColor;
      ctx.lineWidth = 2;
      this.roundRect(ctx, 56, -32, 82, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ledColor;
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillText(`${s.pumpPressure} bar`, 97, -15);
      ctx.fillStyle = "#94a3b8";
      ctx.font = '700 9px "Chakra Petch", sans-serif';
      ctx.fillText("PUMP", 97, -38);
      ctx.restore();
      ctx.fillStyle = ledColor;
      ctx.shadowColor = ledColor;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      let modeLabel = "STANDBY";
      if (s.operatingMode === "natural_osmosis") modeLabel = "\u25C0 NATURAL OSMOSIS (PUSH HARDER!)";
      else if (s.operatingMode === "optimal") modeLabel = "\u25CF OPTIMAL REVERSE OSMOSIS \u25B6";
      else if (s.operatingMode === "over_pressure") modeLabel = "\u25B2 OVER-PRESSURIZED (WASTING kWh)";
      else if (s.operatingMode === "backwash") modeLabel = "\u21BA BACKWASH FLUSHING...";
      else if (s.operatingMode === "fouled") modeLabel = "\u26A0 MEMBRANE FOULED \u2014 BACKWASH!";
      else if (s.operatingMode === "sub_optimal") modeLabel = "LOW DRIVING PRESSURE";
      ctx.fillStyle = ledColor;
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(modeLabel, cx, cy + 46);
      ctx.restore();
    }
    drawEnergyRecoveryUnit(ctx) {
      const s = this.sim.state;
      const cx = 526;
      const cy = 432;
      const active = s.erxEnabled;
      ctx.save();
      if (active) {
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = 14;
      }
      this.roundRect(ctx, cx - 56, cy - 30, 112, 60, 12);
      ctx.fillStyle = active ? "#12314d" : "#1e293b";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = active ? "#38bdf8" : "#64748b";
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.save();
      ctx.translate(cx - 26, cy);
      ctx.rotate(this.sim.erxAngle);
      ctx.strokeStyle = active ? "#7dd3fc" : "#64748b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = "#e2e8f0";
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("ERX LOOP", cx - 2, cy - 5);
      ctx.fillStyle = active ? "#4ade80" : "#f59e0b";
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillText(active ? "ACTIVE" : "BYPASS", cx - 2, cy + 12);
      ctx.fillStyle = "#94a3b8";
      ctx.font = '600 10px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("ENERGY RECOVERY PRESSURE EXCHANGER", cx, cy + 48);
      ctx.restore();
    }
    drawCleanWaterTank(ctx) {
      const s = this.sim.state;
      const x = 786;
      const y = 132;
      const w = 186;
      const h = 248;
      const pct = Math.max(0, Math.min(1, s.totalYield / Math.max(1, s.targetYield)));
      ctx.save();
      if (s.operatingMode === "optimal") {
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = 16;
      }
      this.roundRect(ctx, x, y, w, h, 14);
      ctx.fillStyle = "#081b2e";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#cbd5e1";
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.save();
      this.roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 10);
      ctx.clip();
      const fillH = Math.max(14, pct * (h - 14));
      const surfaceY = y + h - 4 - fillH;
      const waterGrad = ctx.createLinearGradient(0, surfaceY, 0, y + h);
      waterGrad.addColorStop(0, "#7dd3fc");
      waterGrad.addColorStop(0.35, "#38bdf8");
      waterGrad.addColorStop(1, "#0284c7");
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      for (let px = x; px <= x + w; px += 10) {
        const amp = s.pureWaterFlow > 1 ? 3.5 : 1.2;
        const wy = surfaceY + Math.sin(this.sim.time * 3.5 + px * 0.07) * amp;
        ctx.lineTo(px, wy);
      }
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
      if (s.pureWaterFlow > 1) {
        ctx.fillStyle = "rgba(224, 242, 254, 0.55)";
        for (let i = 0; i < 8; i++) {
          const bx = x + 22 + i * 23 % (w - 44);
          const by = y + h - 10 - (this.sim.time * 32 + i * 27) % Math.max(20, fillH - 12);
          ctx.beginPath();
          ctx.arc(bx, by, 2.2 + i % 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      ctx.strokeStyle = "rgba(226, 232, 240, 0.45)";
      ctx.lineWidth = 1.5;
      for (let i = 1; i <= 4; i++) {
        const ty = y + h - i / 5 * h;
        ctx.beginPath();
        ctx.moveTo(x + w - 16, ty);
        ctx.lineTo(x + w - 4, ty);
        ctx.stroke();
      }
      ctx.fillStyle = "#e2e8f0";
      ctx.font = '700 13px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("CLEAN DRINKING WATER", x + w / 2, y - 14);
      ctx.fillStyle = "#ffffff";
      ctx.font = '700 22px "Space Mono", monospace';
      ctx.fillText(`${s.totalYield.toFixed(1)} m\xB3`, x + w / 2, y + 48);
      ctx.fillStyle = "#bae6fd";
      ctx.font = '600 11px "Space Mono", monospace';
      ctx.fillText(`TARGET: ${s.targetYield} m\xB3`, x + w / 2, y + 66);
      const rateColor = s.pureWaterFlow > 1 ? "#4ade80" : "#94a3b8";
      this.drawReadoutPill(
        ctx,
        x + w / 2,
        y + h + 24,
        `+${s.pureWaterFlow.toFixed(1)} m\xB3/h`,
        rateColor,
        s.operatingMode === "optimal"
      );
      ctx.fillStyle = "#94a3b8";
      ctx.font = '600 10px "Chakra Petch", sans-serif';
      ctx.fillText("PURE WATER YIELD", x + w / 2, y + h + 46);
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      this.roundRect(ctx, x, y + h + 62, w, 46, 8);
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(x + 20, y + h + 77, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.font = '600 10px "Chakra Petch", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("Salt Ion (Blocked)", x + 32, y + h + 81);
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.arc(x + 20, y + h + 95, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText("Pure H\u2082O Molecule", x + 32, y + h + 99);
      ctx.restore();
    }
    drawParticles(ctx, layer) {
      ctx.save();
      for (const p of this.sim.particles) {
        const isChamber = p.region === "feed_chamber" || p.region === "permeate_chamber";
        if (layer === "chambers" && !isChamber) continue;
        if (layer === "pipes" && isChamber) continue;
        if (p.kind === "salt") {
          ctx.fillStyle = "#fbbf24";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#92400e";
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          ctx.fillStyle = "#e0f2fe";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    drawFlowIndicators(ctx) {
      const s = this.sim.state;
      const midX = 526;
      const midY = 259;
      ctx.save();
      const pulse = 0.65 + 0.35 * Math.sin(this.sim.time * 6);
      if (s.backwashActive) {
        ctx.fillStyle = `rgba(125, 211, 252, ${pulse})`;
        ctx.font = '700 22px "Chakra Petch", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("\u25C0 \u25C0 \u25C0", midX, midY + 8);
      } else if (s.operatingMode === "natural_osmosis") {
        ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
        ctx.font = '700 20px "Chakra Petch", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("\u25C0 OSMOSIS", midX, midY + 7);
      } else if (s.pureWaterFlow > 1) {
        ctx.fillStyle = s.operatingMode === "optimal" ? `rgba(74, 222, 128, ${pulse})` : `rgba(186, 230, 253, ${pulse})`;
        ctx.font = '700 20px "Chakra Petch", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("\u25B6 \u25B6 \u25B6", midX, midY + 7);
      }
      ctx.restore();
    }
    drawTutorialSpotlight(ctx) {
      const s = this.sim.state;
      if (!s.tutorialActive || s.screen !== "playing") return;
      const step = TUTORIAL_STEPS[s.tutorialStepIndex];
      if (!step || step.highlightTarget === "none") return;
      let box = null;
      if (step.highlightTarget === "membrane" || step.highlightTarget === "backwash") {
        box = { x: 394, y: 164, w: 264, h: 204 };
      } else if (step.highlightTarget === "valve") {
        box = { x: 162, y: 170, w: 100, h: 142 };
      } else if (step.highlightTarget === "pump") {
        box = { x: 274, y: 145, w: 114, h: 176 };
      } else if (step.highlightTarget === "erx") {
        box = { x: 456, y: 392, w: 140, h: 86 };
      }
      if (!box) return;
      const pulse = 0.55 + 0.45 * Math.sin(this.sim.time * 6);
      ctx.save();
      ctx.strokeStyle = `rgba(74, 222, 128, ${pulse})`;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([10, 6]);
      this.roundRect(ctx, box.x, box.y, box.w, box.h, 14);
      ctx.stroke();
      ctx.restore();
    }
    drawFloatingLabels(ctx, dt) {
      for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
        const f = this.floatingLabels[i];
        f.life -= dt;
        f.y -= 26 * dt;
        if (f.life <= 0) {
          this.floatingLabels.splice(i, 1);
          continue;
        }
        const alpha = Math.min(1, f.life / 0.5);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 15px "Chakra Petch", sans-serif';
        ctx.textAlign = "center";
        ctx.fillStyle = "#020617";
        ctx.fillText(f.text, f.x + 1, f.y + 1);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }
    }
    drawReadoutPill(ctx, cx, cy, text, accent, glow) {
      ctx.save();
      const w = 90;
      const h = 24;
      if (glow) {
        ctx.shadowColor = accent;
        ctx.shadowBlur = 12;
      }
      this.roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 12);
      ctx.fillStyle = "#0f172a";
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = accent;
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, cx, cy + 0.5);
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  };

  // src/main.ts
  var SAVE_KEY = "osmotic_pressure_lab_save_v1";
  var OsmoticLabApp = class {
    sim;
    renderer;
    audio;
    rafId = 0;
    lastTime = 0;
    uiAccum = 0;
    gamepadCooldown = 0;
    // DOM references
    canvas;
    titleOverlay;
    stageButtonsWrap;
    startBtn;
    hudBar;
    controlDeck;
    tutorialBar;
    eventBanner;
    popupModal;
    glossaryModal;
    completeModal;
    // Controls
    valveSlider;
    valveValueEl;
    pumpSlider;
    pumpValueEl;
    pumpThreshMarker;
    erxBtn;
    backwashBtn;
    backwashFillEl;
    muteBtn;
    glossaryBtn;
    // HUD readouts
    hudStageName;
    hudStatusPill;
    hudEnergyVal;
    hudSalinityVal;
    hudScoreVal;
    hudYieldVal;
    constructor() {
      this.canvas = this.el("schematic-canvas");
      this.titleOverlay = this.el("title-overlay");
      this.stageButtonsWrap = this.el("title-stage-list");
      this.startBtn = this.el("start-btn");
      this.hudBar = this.el("hud-bar");
      this.controlDeck = this.el("control-deck");
      this.tutorialBar = this.el("tutorial-bar");
      this.eventBanner = this.el("event-banner");
      this.popupModal = this.el("popup-modal");
      this.glossaryModal = this.el("glossary-modal");
      this.completeModal = this.el("complete-modal");
      this.valveSlider = this.el("valve-slider");
      this.valveValueEl = this.el("valve-value");
      this.pumpSlider = this.el("pump-slider");
      this.pumpValueEl = this.el("pump-value");
      this.pumpThreshMarker = this.el("pump-threshold-marker");
      this.erxBtn = this.el("erx-btn");
      this.backwashBtn = this.el("backwash-btn");
      this.backwashFillEl = this.el("backwash-fill");
      this.muteBtn = this.el("mute-btn");
      this.glossaryBtn = this.el("glossary-btn");
      this.hudStageName = this.el("hud-stage-name");
      this.hudStatusPill = this.el("hud-status-pill");
      this.hudEnergyVal = this.el("hud-energy-val");
      this.hudSalinityVal = this.el("hud-salinity-val");
      this.hudScoreVal = this.el("hud-score-val");
      this.hudYieldVal = this.el("hud-yield-val");
      this.sim = new DesalinationSimulation();
      this.renderer = new SchematicRenderer(this.canvas, this.sim);
      this.audio = new LabAudio();
      this.populateGlossary();
      this.bindEvents();
      this.registerWindowHandle();
    }
    el(id) {
      const node = document.getElementById(id);
      if (!node) throw new Error(`Missing DOM element #${id}`);
      return node;
    }
    async init() {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      this.audio.preload();
      const saved = await loadState(SAVE_KEY, DEFAULT_SAVE);
      this.sim.hydrateSave(saved);
      registerAutoSave(() => ({ [SAVE_KEY]: this.sim.buildSaveSnapshot() }), {
        intervalMs: 12e3
      });
      this.sim.startTitleDemo();
      this.renderStageSelector();
      this.renderer.resize();
      this.syncUI();
      window.addEventListener("resize", () => this.renderer.resize());
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }
    bindEvents() {
      this.sim.events.on("sfx", (key) => {
        this.audio.playSfx(key);
      });
      this.sim.events.on("stateChanged", () => this.syncUI());
      this.sim.events.on("saveNeeded", () => {
        void saveState(SAVE_KEY, this.sim.buildSaveSnapshot());
      });
      this.startBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("ui");
        this.sim.startStage(0);
      });
      this.valveSlider.addEventListener("input", () => {
        this.audio.unlockAndStartBgm();
        this.sim.setFeedValve(Number(this.valveSlider.value));
      });
      this.pumpSlider.addEventListener("input", () => {
        this.audio.unlockAndStartBgm();
        this.sim.setPumpPressure(Number(this.pumpSlider.value));
      });
      this.erxBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.sim.toggleErx();
      });
      this.backwashBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.sim.triggerBackwash();
      });
      this.muteBtn.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.muteBtn.textContent = muted ? "SOUND: OFF" : "SOUND: ON";
        this.muteBtn.classList.toggle("is-muted", muted);
      });
      this.glossaryBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.sim.toggleGlossary();
      });
      this.el("tut-next-btn").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.sim.advanceTutorialStep();
      });
      this.el("tut-skip-btn").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.sim.skipTutorial();
      });
      this.el("popup-ok-btn").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.sim.dismissPopup();
      });
      this.el("glossary-close-btn").addEventListener("click", () => {
        this.sim.toggleGlossary(false);
      });
      this.el("complete-next-btn").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        const nextIdx = (this.sim.state.stageIndex + 1) % STAGES.length;
        this.sim.startStage(nextIdx);
      });
      this.el("complete-replay-btn").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.sim.startStage(this.sim.state.stageIndex);
      });
      this.el("complete-menu-btn").addEventListener("click", () => {
        this.sim.startTitleDemo();
        this.renderStageSelector();
      });
      this.canvas.addEventListener("pointerdown", (ev) => {
        if (this.sim.state.screen !== "playing") return;
        this.audio.unlockAndStartBgm();
        const hit = this.renderer.hitTest(ev.clientX, ev.clientY);
        if (hit === "erx") {
          this.sim.toggleErx();
        } else if (hit === "membrane") {
          if (this.sim.state.membraneFouling >= 20 || this.sim.state.tutorialStepIndex === 4) {
            this.sim.triggerBackwash();
          } else {
            this.sim.setBanner("MEMBRANE IS CLEAN \u2014 ADJUST PUMP PRESSURE TO TUNE FLOW", "neutral", 2.4);
            this.syncUI();
          }
        } else if (hit === "valve") {
          this.valveSlider.focus();
        } else if (hit === "pump") {
          this.pumpSlider.focus();
        }
      });
      window.addEventListener("keydown", (ev) => {
        const s = this.sim.state;
        if (s.screen === "title" && (ev.key === "Enter" || ev.key === " ")) {
          ev.preventDefault();
          this.audio.unlockAndStartBgm();
          this.sim.startStage(0);
          return;
        }
        if (s.screen !== "playing") return;
        if (s.activePopup && (ev.key === "Enter" || ev.key === " " || ev.key === "Escape")) {
          ev.preventDefault();
          this.sim.dismissPopup();
          return;
        }
        if (s.glossaryOpen && ev.key === "Escape") {
          this.sim.toggleGlossary(false);
          return;
        }
        if (ev.key === "ArrowUp" || ev.key === "w" || ev.key === "W") {
          ev.preventDefault();
          this.sim.setPumpPressure(s.pumpPressure + 2);
        } else if (ev.key === "ArrowDown" || ev.key === "s" || ev.key === "S") {
          ev.preventDefault();
          this.sim.setPumpPressure(s.pumpPressure - 2);
        } else if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") {
          ev.preventDefault();
          this.sim.setFeedValve(s.feedValve + 5);
        } else if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") {
          ev.preventDefault();
          this.sim.setFeedValve(s.feedValve - 5);
        } else if (ev.key === "e" || ev.key === "E") {
          this.sim.toggleErx();
        } else if (ev.key === "b" || ev.key === "B" || ev.key === " ") {
          ev.preventDefault();
          this.sim.triggerBackwash();
        } else if (ev.key === "g" || ev.key === "G") {
          this.sim.toggleGlossary();
        } else if (ev.key === "m" || ev.key === "M") {
          this.muteBtn.click();
        }
      });
    }
    pollGamepad(dt) {
      if (this.sim.state.screen !== "playing" || !navigator.getGamepads) return;
      this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (!pad) return;
      const s = this.sim.state;
      const lx = pad.axes[0] ?? 0;
      const ly = pad.axes[1] ?? 0;
      if (Math.abs(ly) > 0.35 && this.gamepadCooldown <= 0) {
        this.sim.setPumpPressure(s.pumpPressure + (ly < 0 ? 2 : -2));
        this.gamepadCooldown = 0.08;
      }
      if (Math.abs(lx) > 0.35 && this.gamepadCooldown <= 0) {
        this.sim.setFeedValve(s.feedValve + (lx > 0 ? 4 : -4));
        this.gamepadCooldown = 0.08;
      }
      if (pad.buttons[0]?.pressed && this.gamepadCooldown <= 0) {
        this.sim.triggerBackwash();
        this.gamepadCooldown = 0.35;
      }
      if (pad.buttons[1]?.pressed && this.gamepadCooldown <= 0) {
        this.sim.toggleErx();
        this.gamepadCooldown = 0.35;
      }
    }
    renderStageSelector() {
      this.stageButtonsWrap.innerHTML = "";
      const unlocked = this.sim.state.unlockedStage;
      for (const stage of STAGES) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "stage-card";
        const isLocked = stage.id > unlocked;
        const bestKwh = this.sim.state.bestEnergyByStage[stage.id];
        btn.innerHTML = `
        <span class="stage-code">${stage.code}${isLocked ? " \xB7 LOCKED" : ""}</span>
        <span class="stage-title">${stage.name}</span>
        <span class="stage-meta">${stage.baseSalinity} g/L \xB7 ${stage.targetYield} m\xB3${bestKwh ? ` \xB7 Best ${bestKwh.toFixed(2)} kWh/m\xB3` : ""}</span>
      `;
        btn.disabled = isLocked;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.playSfx("ui");
          this.sim.startStage(stage.id);
        });
        this.stageButtonsWrap.appendChild(btn);
      }
    }
    populateGlossary() {
      const list = this.el("glossary-list");
      list.innerHTML = "";
      for (const item of GLOSSARY_ENTRIES) {
        const card = document.createElement("div");
        card.className = "glossary-item";
        card.innerHTML = `
        <div class="glossary-term">${item.term}</div>
        <p class="glossary-def">${item.plainDefinition}</p>
        <div class="glossary-note">Real World: ${item.realWorldNote}</div>
      `;
        list.appendChild(card);
      }
    }
    syncUI() {
      const s = this.sim.state;
      const stage = this.sim.getStage();
      const wasHudHidden = this.hudBar.classList.contains("hidden");
      this.titleOverlay.classList.toggle("hidden", s.screen !== "title");
      this.hudBar.classList.toggle("hidden", s.screen === "title");
      this.controlDeck.classList.toggle("hidden", s.screen !== "playing");
      this.completeModal.classList.toggle("hidden", s.screen !== "stage_complete");
      if (wasHudHidden !== (s.screen === "title")) {
        requestAnimationFrame(() => this.renderer.resize());
      }
      this.hudStageName.textContent = `${stage.code}: ${stage.name}`;
      this.hudSalinityVal.textContent = `${s.feedSalinity.toFixed(1)} g/L`;
      this.hudEnergyVal.textContent = s.energyPerM3 > 0 ? `${s.energyPerM3.toFixed(2)}` : "\u2014";
      this.hudYieldVal.textContent = `${s.totalYield.toFixed(0)}/${s.targetYield} m\xB3`;
      this.hudScoreVal.textContent = `${Math.round(s.score)}`;
      let statusText = "STANDBY";
      let statusClass = "status-neutral";
      if (s.operatingMode === "optimal") {
        statusText = "OPTIMAL ZONE";
        statusClass = "status-optimal";
      } else if (s.operatingMode === "natural_osmosis") {
        statusText = "NATURAL OSMOSIS";
        statusClass = "status-warn";
      } else if (s.operatingMode === "over_pressure") {
        statusText = "OVER-PRESSURE";
        statusClass = "status-warn";
      } else if (s.operatingMode === "fouled") {
        statusText = "MEMBRANE FOULED";
        statusClass = "status-alert";
      } else if (s.operatingMode === "backwash") {
        statusText = "BACKWASHING";
        statusClass = "status-cyan";
      } else if (s.operatingMode === "sub_optimal") {
        statusText = "LOW PRESSURE";
        statusClass = "status-neutral";
      }
      this.hudStatusPill.textContent = statusText;
      this.hudStatusPill.className = `hud-status-pill ${statusClass}`;
      if (Number(this.valveSlider.value) !== s.feedValve) {
        this.valveSlider.value = String(s.feedValve);
      }
      this.valveValueEl.textContent = `${s.feedValve}%`;
      if (Number(this.pumpSlider.value) !== s.pumpPressure) {
        this.pumpSlider.value = String(s.pumpPressure);
      }
      this.pumpValueEl.textContent = `${s.pumpPressure} bar`;
      this.pumpValueEl.className = `ctrl-val ${s.operatingMode === "optimal" ? "val-optimal" : s.operatingMode === "natural_osmosis" ? "val-warn" : ""}`;
      const threshPct = Math.max(0, Math.min(100, s.effectiveThreshold / 80 * 100));
      this.pumpThreshMarker.style.left = `${threshPct}%`;
      this.erxBtn.textContent = s.erxEnabled ? "ERX LOOP: ON" : "ERX LOOP: OFF";
      this.erxBtn.classList.toggle("is-active", s.erxEnabled);
      this.backwashBtn.disabled = s.backwashActive;
      this.backwashBtn.classList.toggle("needs-action", !s.backwashActive && s.membraneFouling >= 45);
      this.backwashBtn.querySelector(".bw-label").textContent = s.backwashActive ? `FLUSHING (${s.backwashTimer.toFixed(1)}s)` : `BACKWASH (${Math.round(s.membraneFouling)}%)`;
      this.backwashFillEl.style.width = `${Math.min(100, s.membraneFouling)}%`;
      const tutStep = s.tutorialActive && s.screen === "playing" ? TUTORIAL_STEPS[s.tutorialStepIndex] : null;
      const wasTutHidden = this.tutorialBar.classList.contains("hidden");
      this.tutorialBar.classList.toggle("hidden", !tutStep);
      if (wasTutHidden !== !tutStep) {
        requestAnimationFrame(() => this.renderer.resize());
      }
      this.el("ctrl-valve-group").classList.toggle("tut-pulse", tutStep?.highlightTarget === "valve");
      this.el("ctrl-pump-group").classList.toggle("tut-pulse", tutStep?.highlightTarget === "pump");
      this.el("ctrl-erx-group").classList.toggle("tut-pulse", tutStep?.highlightTarget === "erx");
      this.el("ctrl-bw-group").classList.toggle("tut-pulse", tutStep?.highlightTarget === "backwash");
      if (tutStep) {
        this.el("tut-step-badge").textContent = `GUIDED DRY-RUN ${tutStep.stepNumber}/${TUTORIAL_STEPS.length}`;
        this.el("tut-title").textContent = tutStep.title;
        this.el("tut-body").textContent = tutStep.body;
        this.el("tut-hint").textContent = tutStep.actionHint;
        this.el("tut-next-btn").classList.toggle("hidden", tutStep.id !== "tut_osmosis");
      }
      if (s.screen === "playing" && s.activeEvent) {
        this.eventBanner.classList.remove("hidden");
        this.eventBanner.className = "event-banner tone-alert";
        this.eventBanner.textContent = `\u26A0 ${s.activeEvent.title} \u2014 ${s.activeEvent.shortHint} (${Math.ceil(s.activeEvent.timeRemaining)}s)`;
      } else if (s.screen === "playing" && s.statusBanner) {
        this.eventBanner.classList.remove("hidden");
        this.eventBanner.className = `event-banner tone-${s.statusBannerTone}`;
        this.eventBanner.textContent = s.statusBanner;
      } else {
        this.eventBanner.classList.add("hidden");
      }
      this.popupModal.classList.toggle("hidden", !s.activePopup);
      if (s.activePopup) {
        this.el("popup-badge").textContent = s.activePopup.badge;
        this.el("popup-title").textContent = s.activePopup.title;
        this.el("popup-summary").textContent = s.activePopup.summary;
        this.el("popup-science").textContent = s.activePopup.scienceFact;
        this.el("popup-tip").textContent = s.activePopup.tip;
      }
      this.glossaryModal.classList.toggle("hidden", !s.glossaryOpen);
      if (s.screen === "stage_complete") {
        const grade = this.sim.getGrade();
        this.el("complete-stage-title").textContent = `${stage.code}: ${stage.name} Complete!`;
        const gradeEl = this.el("complete-grade");
        gradeEl.textContent = grade.letter;
        gradeEl.style.color = grade.color;
        this.el("complete-grade-label").textContent = grade.label;
        this.el("complete-yield").textContent = `${s.totalYield.toFixed(0)} m\xB3`;
        this.el("complete-energy").textContent = `${s.avgEnergyPerM3.toFixed(2)} kWh/m\xB3`;
        this.el("complete-uptime").textContent = `${Math.round(s.optimalTimeSec / Math.max(1, s.shiftTimeSec) * 100)}%`;
        this.el("complete-score").textContent = `${Math.round(s.score)}`;
        const nextBtn = this.el("complete-next-btn");
        nextBtn.textContent = s.stageIndex + 1 < STAGES.length ? "NEXT SHIFT \u25B6" : "REPLAY LAB";
      }
    }
    loop(now) {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1e3));
      this.lastTime = now;
      this.pollGamepad(dt);
      this.sim.step(dt);
      this.renderer.render(dt);
      const s = this.sim.state;
      this.audio.updatePumpHum(
        s.pumpPressure,
        s.feedValve,
        s.screen === "playing" && !s.paused && !s.activePopup && !s.glossaryOpen
      );
      this.uiAccum += dt;
      if (this.uiAccum >= 0.1) {
        this.uiAccum = 0;
        this.syncUI();
      }
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          const s = self.sim.state;
          return {
            screen: s.screen,
            score: Math.round(s.score),
            lives: 3,
            stage: s.stageIndex,
            player: {
              feedValve: s.feedValve,
              pumpPressure: s.pumpPressure,
              erxEnabled: s.erxEnabled,
              backwashActive: s.backwashActive
            },
            metrics: {
              feedSalinity: s.feedSalinity,
              osmoticThreshold: s.osmoticThreshold,
              effectiveThreshold: s.effectiveThreshold,
              membraneFouling: Math.round(s.membraneFouling * 10) / 10,
              pureWaterFlow: s.pureWaterFlow,
              totalYield: Math.round(s.totalYield * 10) / 10,
              targetYield: s.targetYield,
              energyPerM3: s.energyPerM3,
              operatingMode: s.operatingMode
            },
            tutorialActive: s.tutorialActive,
            tutorialStep: s.tutorialStepIndex,
            activeEvent: s.activeEvent?.type ?? null,
            activePopup: s.activePopup?.id ?? null
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds / (1 / 60)));
          const stepDt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.sim.step(stepDt);
          }
          self.renderer.render(0.016);
          self.syncUI();
        },
        pause() {
          self.sim.state.paused = true;
        },
        resume() {
          self.sim.state.paused = false;
        },
        setControls(partial) {
          if (typeof partial.feedValve === "number") self.sim.setFeedValve(partial.feedValve);
          if (typeof partial.pumpPressure === "number") self.sim.setPumpPressure(partial.pumpPressure);
          if (typeof partial.erxEnabled === "boolean") self.sim.toggleErx(partial.erxEnabled);
        },
        triggerBackwash() {
          self.sim.triggerBackwash();
        },
        dismissPopup() {
          self.sim.dismissPopup();
        },
        skipTutorial() {
          self.sim.skipTutorial();
        },
        triggerEvent(type) {
          self.sim.triggerMaintenanceEvent(type);
        },
        startStage(index) {
          self.sim.startStage(index);
        }
      };
      window.game = handle;
    }
    destroy() {
      cancelAnimationFrame(this.rafId);
      this.audio.dispose();
    }
  };
  var app = new OsmoticLabApp();
  void app.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4LmpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2NvbnRlbnQudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ29wdGltYWwnXG4gIHwgJ3ZhbHZlJ1xuICB8ICd0b2dnbGUnXG4gIHwgJ2JhY2t3YXNoJ1xuICB8ICdhbGVydCdcbiAgfCAndWknXG4gIHwgJ2NvbXBsZXRlJztcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBodW1Pc2M6IE9zY2lsbGF0b3JOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaHVtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBodW1GaWx0ZXI6IEJpcXVhZEZpbHRlck5vZGUgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjMyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdvc21vdGljX2xhYl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDcwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vbGFiX2FtYmllbnQubXAzJyxcbiAgICAgICAgb3B0aW1hbDogJ2Fzc2V0cy9hdWRpby9zZnhfb3B0aW1hbC53YXYnLFxuICAgICAgICB2YWx2ZTogJ2Fzc2V0cy9hdWRpby9zZnhfdmFsdmUud2F2JyxcbiAgICAgICAgdG9nZ2xlOiAnYXNzZXRzL2F1ZGlvL3NmeF90b2dnbGUud2F2JyxcbiAgICAgICAgYmFja3dhc2g6ICdhc3NldHMvYXVkaW8vc2Z4X2JhY2t3YXNoLndhdicsXG4gICAgICAgIGFsZXJ0OiAnYXNzZXRzL2F1ZGlvL3NmeF9hbGVydC53YXYnLFxuICAgICAgICB1aTogJ2Fzc2V0cy9hdWRpby9zZnhfdWkud2F2JyxcbiAgICAgICAgY29tcGxldGU6ICdhc3NldHMvYXVkaW8vc2Z4X2NvbXBsZXRlLndhdicsXG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgICB0aGlzLmVuc3VyZVB1bXBIdW0oKTtcbiAgfVxuXG4gIHByaXZhdGUgZW5zdXJlUHVtcEh1bSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5odW1Pc2MgfHwgIXRoaXMuYXVkaW8uY29udGV4dCB8fCAhdGhpcy5hdWRpby5zZnhHYWluKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kudmFsdWUgPSA2NTtcbiAgICAgIGZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgICAgZmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDE4MDtcbiAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IDAuMDtcbiAgICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdCh0aGlzLmF1ZGlvLnNmeEdhaW4pO1xuICAgICAgb3NjLnN0YXJ0KCk7XG4gICAgICB0aGlzLmh1bU9zYyA9IG9zYztcbiAgICAgIHRoaXMuaHVtRmlsdGVyID0gZmlsdGVyO1xuICAgICAgdGhpcy5odW1HYWluID0gZ2FpbjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBpZiBhdWRpbyBjb250ZXh0IGlzIHVuYXZhaWxhYmxlXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZVB1bXBIdW0ocHJlc3N1cmVCYXI6IG51bWJlciwgdmFsdmVQY3Q6IG51bWJlciwgYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmh1bU9zYyB8fCAhdGhpcy5odW1HYWluIHx8ICF0aGlzLmF1ZGlvLmNvbnRleHQpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSB0aGlzLmF1ZGlvLmNvbnRleHQuY3VycmVudFRpbWU7XG4gICAgY29uc3QgaW50ZW5zaXR5ID0gYWN0aXZlICYmIHZhbHZlUGN0ID4gMiA/IE1hdGgubWluKDEsIHByZXNzdXJlQmFyIC8gNzApIDogMDtcbiAgICBjb25zdCB0YXJnZXRHYWluID0gaW50ZW5zaXR5ID4gMC4wMiA/IDAuMDE1ICsgaW50ZW5zaXR5ICogMC4wNDUgOiAwO1xuICAgIGNvbnN0IHRhcmdldEZyZXEgPSA1OCArIGludGVuc2l0eSAqIDcyO1xuICAgIHRoaXMuaHVtR2Fpbi5nYWluLnNldFRhcmdldEF0VGltZSh0YXJnZXRHYWluLCBub3csIDAuMTIpO1xuICAgIHRoaXMuaHVtT3NjLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUodGFyZ2V0RnJlcSwgbm93LCAwLjEyKTtcbiAgICBpZiAodGhpcy5odW1GaWx0ZXIpIHtcbiAgICAgIHRoaXMuaHVtRmlsdGVyLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUoMTQwICsgaW50ZW5zaXR5ICogMjIwLCBub3csIDAuMTIpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2Z4KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IG1pbkdhcE1zPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICByZXR1cm4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0cnkge1xuICAgICAgdGhpcy5odW1Pc2M/LnN0b3AoKTtcbiAgICAgIHRoaXMuaHVtT3NjPy5kaXNjb25uZWN0KCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmVcbiAgICB9XG4gICAgdGhpcy5odW1Pc2MgPSBudWxsO1xuICAgIHRoaXMuaHVtR2FpbiA9IG51bGw7XG4gICAgdGhpcy5odW1GaWx0ZXIgPSBudWxsO1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBFeHBsYW5hdGlvblBvcHVwLCBHbG9zc2FyeUVudHJ5LCBTdGFnZUNvbmZpZywgVHV0b3JpYWxTdGVwIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBTVEFHRVM6IFN0YWdlQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogMCxcbiAgICBjb2RlOiAnU0hJRlQgMDEnLFxuICAgIG5hbWU6ICdDb2FzdGFsIEJyYWNraXNoJyxcbiAgICBzdWJ0aXRsZTogJ0VzdHVhcnkgd2F0ZXIgd2l0aCBtb2RlcmF0ZSBzYWx0ICgxNCBnL0wpJyxcbiAgICBiYXNlU2FsaW5pdHk6IDE0LFxuICAgIHRhcmdldFlpZWxkOiA3NSxcbiAgICBmb3VsaW5nUmF0ZTogMS41LFxuICAgIGV2ZW50SW50ZXJ2YWxTZWM6IDI2LFxuICAgIGFsbG93ZWRFdmVudHM6IFsndmFsdmVfZHJvcCcsICdzYWxpbml0eV9zcGlrZSddLFxuICAgIHRhcmdldEVuZXJneUt3aDogMi42LFxuICAgIGludHJvUG9wdXBJZDogJ3N0YWdlXzBfaW50cm8nLFxuICB9LFxuICB7XG4gICAgaWQ6IDEsXG4gICAgY29kZTogJ1NISUZUIDAyJyxcbiAgICBuYW1lOiAnT3BlbiBPY2VhbicsXG4gICAgc3VidGl0bGU6ICdGdWxsIHNlYXdhdGVyIHNhbGluaXR5ICgzNSBnL0wpJyxcbiAgICBiYXNlU2FsaW5pdHk6IDM1LFxuICAgIHRhcmdldFlpZWxkOiAxMDUsXG4gICAgZm91bGluZ1JhdGU6IDIuMyxcbiAgICBldmVudEludGVydmFsU2VjOiAyMSxcbiAgICBhbGxvd2VkRXZlbnRzOiBbJ3ZhbHZlX2Ryb3AnLCAnc2FsaW5pdHlfc3Bpa2UnLCAnZm91bGluZ19zdXJnZScsICdlcnhfdHJpcCddLFxuICAgIHRhcmdldEVuZXJneUt3aDogMy40LFxuICAgIGludHJvUG9wdXBJZDogJ3N0YWdlXzFfaW50cm8nLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgY29kZTogJ1NISUZUIDAzJyxcbiAgICBuYW1lOiAnSGlnaC1TYWxpbml0eSBCcmluZScsXG4gICAgc3VidGl0bGU6ICdEZW5zZSBoeXBlcnNhbGluZSBmZWVkICg0NiBnL0wpJyxcbiAgICBiYXNlU2FsaW5pdHk6IDQ2LFxuICAgIHRhcmdldFlpZWxkOiAxMzAsXG4gICAgZm91bGluZ1JhdGU6IDMuMSxcbiAgICBldmVudEludGVydmFsU2VjOiAxNyxcbiAgICBhbGxvd2VkRXZlbnRzOiBbJ3ZhbHZlX2Ryb3AnLCAnc2FsaW5pdHlfc3Bpa2UnLCAnZm91bGluZ19zdXJnZScsICdlcnhfdHJpcCddLFxuICAgIHRhcmdldEVuZXJneUt3aDogNC4zLFxuICAgIGludHJvUG9wdXBJZDogJ3N0YWdlXzJfaW50cm8nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIGlkOiAndHV0X29zbW9zaXMnLFxuICAgIHN0ZXBOdW1iZXI6IDEsXG4gICAgdGl0bGU6ICdXYXRjaCBOYXR1cmFsIE9zbW9zaXMnLFxuICAgIGJvZHk6ICdMb29rIGF0IHRoZSBNZW1icmFuZSBDaGFtYmVyISBGcmVzaCB3YXRlciBuYXR1cmFsbHkgZHJpZnRzIHRvd2FyZCBzYWx0eSB3YXRlciBhY3Jvc3MgYSBzZW1pLXBlcm1lYWJsZSBtZW1icmFuZS4gVGhhdCBuYXR1cmFsIHB1bGwgaXMgY2FsbGVkIE9zbW90aWMgUHJlc3N1cmUuJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICdtZW1icmFuZScsXG4gICAgYWN0aW9uSGludDogJ1RhcCBcIk5leHQgU3RlcFwiIHRvIGJlZ2luIHJldmVyc2luZyB0aGUgZmxvdycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3R1dF92YWx2ZScsXG4gICAgc3RlcE51bWJlcjogMixcbiAgICB0aXRsZTogJ09wZW4gdGhlIEZlZWQgRmxvdyBWYWx2ZScsXG4gICAgYm9keTogJ0ZpcnN0LCBsZXQgc2Vhd2F0ZXIgaW50byB0aGUgc3lzdGVtLiBTbGlkZSB0aGUgRmVlZCBWYWx2ZSB1cCB0byBhdCBsZWFzdCA2MCUgc28gdGhlIGhpZ2gtcHJlc3N1cmUgcHVtcCBoYXMgc3RlYWR5IHdhdGVyIHRvIHB1c2guJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICd2YWx2ZScsXG4gICAgYWN0aW9uSGludDogJ1JhaXNlIEZlZWQgVmFsdmUgdG8gNjAlIG9yIGhpZ2hlcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3R1dF9wdW1wJyxcbiAgICBzdGVwTnVtYmVyOiAzLFxuICAgIHRpdGxlOiAnQmVhdCB0aGUgT3Ntb3RpYyBUaHJlc2hvbGQhJyxcbiAgICBib2R5OiAnTm93IGluY3JlYXNlIFB1bXAgUHJlc3N1cmUgYWJvdmUgdGhlIE9zbW90aWMgVGhyZXNob2xkIChtYXJrZWQgaW4gYW1iZXIgb24gdGhlIHNsaWRlciBhbmQgYmFsYW5jZSBzY2FsZSkuIFB1cmUgd2F0ZXIgc3F1ZWV6ZXMgdGhyb3VnaCB3aGlsZSBzYWx0IGlvbnMgc3RheSBiZWhpbmQhJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICdwdW1wJyxcbiAgICBhY3Rpb25IaW50OiAnUHVzaCBQdW1wIFByZXNzdXJlIGludG8gdGhlIGdyZWVuIE9wdGltYWwgWm9uZSAofjIwXHUyMDEzMjggYmFyKScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3R1dF9lcngnLFxuICAgIHN0ZXBOdW1iZXI6IDQsXG4gICAgdGl0bGU6ICdUdXJuIE9uIEVuZXJneSBSZWNvdmVyeSAoRVJYKScsXG4gICAgYm9keTogJ0xlZnRvdmVyIHNhbHR5IGJyaW5lIHN0aWxsIGNhcnJpZXMgaHVnZSBwcmVzc3VyZSEgRW5nYWdlIHRoZSBQcmVzc3VyZSBFeGNoYW5nZXIgKEVSWCkgbG9vcCB0byByZWN5Y2xlIHRoYXQgcHJlc3N1cmUgYW5kIGN1dCBlbGVjdHJpY2l0eSB1c2UgKGtXaC9tXHUwMEIzKSBieSB+NDIlLicsXG4gICAgaGlnaGxpZ2h0VGFyZ2V0OiAnZXJ4JyxcbiAgICBhY3Rpb25IaW50OiAnQ2xpY2sgdGhlIEVuZXJneSBSZWNvdmVyeSAoRVJYKSBidXR0b24gdG8gdHVybiBpdCBPTicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3R1dF9iYWNrd2FzaCcsXG4gICAgc3RlcE51bWJlcjogNSxcbiAgICB0aXRsZTogJ0NsZWFyIE1lbWJyYW5lIEZvdWxpbmcnLFxuICAgIGJvZHk6ICdNaW5lcmFscyBhbmQgdGlueSBwYXJ0aWNsZXMgc2xvd2x5IGNsb2cgdGhlIG1lbWJyYW5lIChGb3VsaW5nICUpLiBXZSBzaW11bGF0ZWQgNDUlIGZvdWxpbmdcdTIwMTRwcmVzcyBCYWNrd2FzaCB0byBmbHVzaCB0aGUgbWVtYnJhbmUgY2xlYW4hJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICdiYWNrd2FzaCcsXG4gICAgYWN0aW9uSGludDogJ1ByZXNzIEJhY2t3YXNoIHRvIGNsZWFuIHRoZSBtZW1icmFuZScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgRVhQTEFOQVRJT05fUE9QVVBTOiBSZWNvcmQ8c3RyaW5nLCBFeHBsYW5hdGlvblBvcHVwPiA9IHtcbiAgc3RhZ2VfMV9pbnRybzoge1xuICAgIGlkOiAnc3RhZ2VfMV9pbnRybycsXG4gICAgYmFkZ2U6ICdTSElGVCAwMiBCUklFRklORycsXG4gICAgdGl0bGU6ICdPcGVuIE9jZWFuIERlc2FsaW5hdGlvbicsXG4gICAgc3VtbWFyeTpcbiAgICAgICdPY2VhbiBzZWF3YXRlciBob2xkcyBhYm91dCAzNSBncmFtcyBvZiBzYWx0IHBlciBsaXRlclx1MjAxNG1vcmUgdGhhbiBkb3VibGUgY29hc3RhbCBicmFja2lzaCB3YXRlciEnLFxuICAgIHNjaWVuY2VGYWN0OlxuICAgICAgJ0hpZ2hlciBzYWxpbml0eSBjcmVhdGVzIHN0cm9uZ2VyIE9zbW90aWMgUHJlc3N1cmUgKH4yNyBiYXIpLiBZb3VyIHB1bXAgbXVzdCBwdXNoIGhhcmRlciB0byBzcXVlZXplIHB1cmUgd2F0ZXIgdGhyb3VnaCB0aGUgbWVtYnJhbmUuJyxcbiAgICB0aXA6ICdLZWVwIEVuZXJneSBSZWNvdmVyeSAoRVJYKSBPTiBhbmQgc3RheSBpbiB0aGUgZ3JlZW4gcHJlc3N1cmUgem9uZSB0byBhdm9pZCB3YXN0aW5nIGVsZWN0cmljaXR5LicsXG4gIH0sXG4gIHN0YWdlXzJfaW50cm86IHtcbiAgICBpZDogJ3N0YWdlXzJfaW50cm8nLFxuICAgIGJhZGdlOiAnU0hJRlQgMDMgQlJJRUZJTkcnLFxuICAgIHRpdGxlOiAnSGlnaC1TYWxpbml0eSBCcmluZSBSZWNvdmVyeScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdZb3UgYXJlIG5vdyBwcm9jZXNzaW5nIGNvbmNlbnRyYXRlZCA0NiBnL0wgYnJpbmUhIE9zbW90aWMgcHJlc3N1cmUgc3RhcnRzIG5lYXIgMzYgYmFyIGFuZCBtaW5lcmFscyBjbG9nIHRoZSBtZW1icmFuZSBmYXN0ZXIuJyxcbiAgICBzY2llbmNlRmFjdDpcbiAgICAgICdSZWFsIGRlc2FsaW5hdGlvbiBlbmdpbmVlcnMgYmFsYW5jZSBoaWdoIGRyaXZpbmcgcHJlc3N1cmUgd2l0aCBzY2hlZHVsZWQgYmFja3dhc2hlcyBzbyBtZW1icmFuZXMgbGFzdCB5ZWFycyB3aXRob3V0IHJ1cHR1cmluZy4nLFxuICAgIHRpcDogJ1dhdGNoIGZvciBzdWRkZW4gc2FsaW5pdHkgc3Bpa2VzIGFuZCBiYWNrd2FzaCBiZWZvcmUgZm91bGluZyBwYXNzZXMgNTUlLicsXG4gIH0sXG4gIGZpcnN0X2ZvdWxpbmc6IHtcbiAgICBpZDogJ2ZpcnN0X2ZvdWxpbmcnLFxuICAgIGJhZGdlOiAnTUVNQlJBTkUgQ0FSRScsXG4gICAgdGl0bGU6ICdNZW1icmFuZSBGb3VsaW5nIERldGVjdGVkJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1NhbHQgY3J5c3RhbHMgYW5kIHRpbnkgb3JnYW5pYyBwYXJ0aWNsZXMgYXJlIHN0aWNraW5nIHRvIHRoZSBzYWx0eSBzaWRlIG9mIHRoZSBzZW1pLXBlcm1lYWJsZSBtZW1icmFuZS4nLFxuICAgIHNjaWVuY2VGYWN0OlxuICAgICAgJ0ZvdWxpbmcgYmxvY2tzIG1pY3Jvc2NvcGljIHBvcmVzLCBmb3JjaW5nIHlvdXIgcHVtcCB0byBwdXNoIGhhcmRlciBmb3IgbGVzcyBjbGVhbiB3YXRlclx1MjAxNHdoaWNoIHNwaWtlcyBlbmVyZ3kgdXNlIHBlciBjdWJpYyBtZXRlci4nLFxuICAgIHRpcDogJ1RhcCBCQUNLV0FTSCB3aGVuZXZlciBmb3VsaW5nIGNsaW1icyBhYm92ZSA0NVx1MjAxMzU1JSB0byBmbHVzaCB0aGUgcG9yZXMgY2xlYXIuJyxcbiAgfSxcbiAgZXZlbnRfdmFsdmVfZHJvcDoge1xuICAgIGlkOiAnZXZlbnRfdmFsdmVfZHJvcCcsXG4gICAgYmFkZ2U6ICdNQUlOVEVOQU5DRSBFVkVOVCcsXG4gICAgdGl0bGU6ICdQcmVzc3VyZSBEcm9wIFx1MjAxNCBGYXVsdHkgVmFsdmUhJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0Egc3RpY2t5IGludGFrZSB2YWx2ZSBqdXN0IGNhdXNlZCB5b3VyIHB1bXAgcHJlc3N1cmUgdG8gZHJvcCBzdWRkZW5seSEnLFxuICAgIHNjaWVuY2VGYWN0OlxuICAgICAgJ0lmIHB1bXAgcHJlc3N1cmUgZmFsbHMgYmVsb3cgdGhlIE9zbW90aWMgVGhyZXNob2xkLCByZXZlcnNlIG9zbW9zaXMgc3RvcHMgYW5kIGNsZWFuIHdhdGVyIGNhbiBmbG93IGJhY2t3YXJkIGludG8gdGhlIGJyaW5lLicsXG4gICAgdGlwOiAnUXVpY2tseSBhZGp1c3QgUHVtcCBQcmVzc3VyZSBhbmQgRmVlZCBWYWx2ZSBiYWNrIGludG8gdGhlIGdsb3dpbmcgZ3JlZW4gem9uZSBmb3IgYW4gZWZmaWNpZW5jeSBib251cyEnLFxuICB9LFxuICBldmVudF9zYWxpbml0eV9zcGlrZToge1xuICAgIGlkOiAnZXZlbnRfc2FsaW5pdHlfc3Bpa2UnLFxuICAgIGJhZGdlOiAnTUFJTlRFTkFOQ0UgRVZFTlQnLFxuICAgIHRpdGxlOiAnVGlkYWwgU2FsaW5pdHkgU3Bpa2UhJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0EgcG9ja2V0IG9mIGV4dHJhLXNhbHR5IHdhdGVyIGp1c3QgZW50ZXJlZCB0aGUgaW50YWtlIHBpcGUsIHJhaXNpbmcgdGhlIE9zbW90aWMgVGhyZXNob2xkIScsXG4gICAgc2NpZW5jZUZhY3Q6XG4gICAgICAnRXZlcnkgZXh0cmEgMTAgZy9MIG9mIHNhbHQgYWRkcyByb3VnaGx5IDcuOCBiYXIgb2Ygb3Ntb3RpYyBwcmVzc3VyZSB0aGF0IHRoZSBwdW1wIG11c3Qgb3ZlcmNvbWUuJyxcbiAgICB0aXA6ICdSYWlzZSBQdW1wIFByZXNzdXJlIHRvIHN0YXkgYWJvdmUgdGhlIG5ldyB0aHJlc2hvbGRcdTIwMTR0aGVuIGxvd2VyIGl0IG9uY2UgdGhlIHNwaWtlIHBhc3NlcyBzbyB5b3Ugc2F2ZSBlbmVyZ3khJyxcbiAgfSxcbiAgZXZlbnRfZm91bGluZ19zdXJnZToge1xuICAgIGlkOiAnZXZlbnRfZm91bGluZ19zdXJnZScsXG4gICAgYmFkZ2U6ICdNQUlOVEVOQU5DRSBFVkVOVCcsXG4gICAgdGl0bGU6ICdNaW5lcmFsICYgQWxnYWUgRm91bGluZyBTdXJnZSEnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQ2xvdWR5IHNlYXdhdGVyIGlzIHJhcGlkbHkgY29hdGluZyB0aGUgbWVtYnJhbmUgc3VyZmFjZS4nLFxuICAgIHNjaWVuY2VGYWN0OlxuICAgICAgJ0NvYXN0YWwgZGVzYWxpbmF0aW9uIHBsYW50cyBydW4gYXV0b21hdGljIGJhY2t3YXNoIGN5Y2xlcyBkdXJpbmcgc3Rvcm1zIG9yIGFsZ2FlIGJsb29tcyB0byBwcm90ZWN0IHRoZWlyIG1lbWJyYW5lcy4nLFxuICAgIHRpcDogJ1RyaWdnZXIgYSBCYWNrd2FzaCByaWdodCBhd2F5IHRvIGNsZWFyIHRoZSBidWlsZHVwIGFuZCByZXN0b3JlIHB1cmUgd2F0ZXIgZmxvdy4nLFxuICB9LFxuICBldmVudF9lcnhfdHJpcDoge1xuICAgIGlkOiAnZXZlbnRfZXJ4X3RyaXAnLFxuICAgIGJhZGdlOiAnTUFJTlRFTkFOQ0UgRVZFTlQnLFxuICAgIHRpdGxlOiAnRW5lcmd5IEV4Y2hhbmdlciBPZmZsaW5lIScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdBIHNhZmV0eSBzZW5zb3IgdHJpcHBlZCB0aGUgUHJlc3N1cmUgRXhjaGFuZ2VyIChFUlgpIGJ5cGFzcywgc2VuZGluZyBwcmVzc3VyaXplZCBicmluZSBzdHJhaWdodCBvdXQgd2l0aG91dCByZWN5Y2xpbmcgaXRzIGVuZXJneS4nLFxuICAgIHNjaWVuY2VGYWN0OlxuICAgICAgJ1dpdGhvdXQgZW5lcmd5IHJlY292ZXJ5LCByZXZlcnNlLW9zbW9zaXMgcGxhbnRzIHVzZSBuZWFybHkgdHdpY2UgYXMgbXVjaCBlbGVjdHJpY2l0eSBwZXIgY3ViaWMgbWV0ZXIgb2YgZHJpbmtpbmcgd2F0ZXIuJyxcbiAgICB0aXA6ICdSZS1lbmdhZ2UgdGhlIEVSWCB0b2dnbGUgdG8gc3BpbiB0aGUgcHJlc3N1cmUgZXhjaGFuZ2VyIHJvdG9yIGJhY2sgdXAhJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9FTlRSSUVTOiBHbG9zc2FyeUVudHJ5W10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnT3Ntb3NpcyAoTmF0dXJhbCBGbG93KScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1dhdGVyIG5hdHVyYWxseSBtb3ZlcyB0aHJvdWdoIGEgZmlsdGVyIGZyb20gdGhlIGZyZXNoZXIgc2lkZSB0b3dhcmQgdGhlIHNhbHRpZXIgc2lkZSB0byBldmVuIG91dCB0aGUgc2FsdGluZXNzLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1RoaXMgaXMgaG93IHBsYW50IHJvb3RzIGFic29yYiB3YXRlciBmcm9tIHNvaWwuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdPc21vdGljIFByZXNzdXJlIChiYXIpJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnVGhlIHN0cmVuZ3RoIG9mIHRoYXQgbmF0dXJhbCB3YXRlciBwdWxsLiBTYWx0aWVyIHdhdGVyIGhhcyBhIGhpZ2hlciBvc21vdGljIHByZXNzdXJlIHRocmVzaG9sZC4nLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdPY2VhbiBzZWF3YXRlciAofjM1IGcvTCkgaGFzIGFuIG9zbW90aWMgcHJlc3N1cmUgb2YgYWJvdXQgMjcgYmFyXHUyMDE0bGlrZSBkaXZpbmcgMjcwIG1ldGVycyB1bmRlcndhdGVyIScsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnUmV2ZXJzZSBPc21vc2lzIChSTyknLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdQdXNoaW5nIHNhbHR5IHdhdGVyIGhhcmRlciB0aGFuIGl0cyBvc21vdGljIHByZXNzdXJlIHNvIHB1cmUgd2F0ZXIgc3F1ZWV6ZXMgdGhyb3VnaCB0aGUgbWVtYnJhbmUgd2hpbGUgc2FsdCBzdGF5cyBiZWhpbmQuJyxcbiAgICByZWFsV29ybGROb3RlOiAnT3ZlciAyMCwwMDAgZGVzYWxpbmF0aW9uIHBsYW50cyB3b3JsZHdpZGUgc3VwcGx5IGRyaW5raW5nIHdhdGVyIHVzaW5nIHJldmVyc2Ugb3Ntb3Npcy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1NlbWktUGVybWVhYmxlIE1lbWJyYW5lJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBzdXBlci1maW5lIGJhcnJpZXIgd2l0aCBtaWNyb3Njb3BpYyBwb3JlcyB0aW55IGVub3VnaCB0byBsZXQgd2F0ZXIgbW9sZWN1bGVzIHBhc3MgdGhyb3VnaCB3aGlsZSBibG9ja2luZyBzYWx0IGlvbnMuJyxcbiAgICByZWFsV29ybGROb3RlOiAnTW9kZXJuIFJPIG1lbWJyYW5lcyBhcmUgd291bmQgaW50byB0aWdodCBzcGlyYWwgY2FydHJpZGdlcy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0VuZXJneSBSZWNvdmVyeSAoRVJYKScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0Egc3Bpbm5pbmcgcHJlc3N1cmUgZXhjaGFuZ2VyIHRoYXQgY2FwdHVyZXMgbGVmdG92ZXIgcHJlc3N1cmUgZnJvbSBleGl0aW5nIGJyaW5lIGFuZCB1c2VzIGl0IHRvIGhlbHAgcHVzaCBpbmNvbWluZyBzZWF3YXRlci4nLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdQcmVzc3VyZSBleGNoYW5nZXJzIGN1dCBtb2Rlcm4gZGVzYWxpbmF0aW9uIHBsYW50IGVuZXJneSB1c2UgYnkgNDAlIHRvIDYwJS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ01lbWJyYW5lIEZvdWxpbmcgJiBCYWNrd2FzaCcsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1doZW4gbWluZXJhbHMgYW5kIHRpbnkgcGFydGljbGVzIGNsb2cgbWVtYnJhbmUgcG9yZXMuIEEgYmFja3dhc2ggYnJpZWZseSBwdWxzZXMgd2F0ZXIgYmFja3dhcmQgdG8gcmluc2UgdGhlIGZpbHRlciBjbGVhbi4nLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdLZWVwaW5nIG1lbWJyYW5lcyBjbGVhbiBsb3dlcnMga1doL21cdTAwQjMgYW5kIGV4dGVuZHMgZmlsdGVyIGxpZmUuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdrV2ggLyBtXHUwMEIzIChFbmVyZ3kgVXNlKScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0tpbG93YXR0LWhvdXJzIG9mIGVsZWN0cmljaXR5IHNwZW50IHRvIG1ha2UgMSBjdWJpYyBtZXRlciAoMSwwMDAgbGl0ZXJzKSBvZiBjbGVhbiBkcmlua2luZyB3YXRlci4gTG93ZXIgaXMgZ3JlZW5lciBhbmQgYmV0dGVyIScsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1RvcCByZWFsLXdvcmxkIHNlYXdhdGVyIFJPIHBsYW50cyBhY2hpZXZlIGFib3V0IDIuNVx1MjAxMzMuNSBrV2gvbVx1MDBCMy4nLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgU1RBR0VTLCBUVVRPUklBTF9TVEVQUywgRVhQTEFOQVRJT05fUE9QVVBTIH0gZnJvbSAnLi9jb250ZW50JztcbmltcG9ydCB0eXBlIHtcbiAgQWN0aXZlRXZlbnQsXG4gIEV2ZW50VHlwZSxcbiAgT3BlcmF0aW5nTW9kZSxcbiAgUGFydGljbGUsXG4gIFNhdmVEYXRhLFxuICBTaW11bGF0aW9uU3RhdGUsXG4gIFN0YWdlQ29uZmlnLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTaW1FdmVudHMge1xuICBzZng6IChrZXk6ICdvcHRpbWFsJyB8ICd2YWx2ZScgfCAndG9nZ2xlJyB8ICdiYWNrd2FzaCcgfCAnYWxlcnQnIHwgJ3VpJyB8ICdjb21wbGV0ZScpID0+IHZvaWQ7XG4gIHN0YWdlQ29tcGxldGU6IChzdGFnZUluZGV4OiBudW1iZXIpID0+IHZvaWQ7XG4gIHN0YXRlQ2hhbmdlZDogKCkgPT4gdm9pZDtcbiAgc2F2ZU5lZWRlZDogKCkgPT4gdm9pZDtcbiAgZmxvYXRpbmdUZXh0OiAoeDogbnVtYmVyLCB5OiBudW1iZXIsIHRleHQ6IHN0cmluZywgY29sb3I6IHN0cmluZykgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGJlc3RTY29yZTogMCxcbiAgdW5sb2NrZWRTdGFnZTogMCxcbiAgYmVzdEVuZXJneUJ5U3RhZ2U6IHt9LFxuICBzZWVuUG9wdXBzOiBbXSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxufTtcblxuLy8gU2NoZW1hdGljIGxvZ2ljYWwgY29vcmRpbmF0ZXMgKDEwMDAgeCA1NDApXG5leHBvcnQgY29uc3QgU0NIRU1BVElDX1cgPSAxMDAwO1xuZXhwb3J0IGNvbnN0IFNDSEVNQVRJQ19IID0gNTQwO1xuXG5leHBvcnQgY2xhc3MgRGVzYWxpbmF0aW9uU2ltdWxhdGlvbiB7XG4gIHB1YmxpYyByZWFkb25seSBldmVudHMgPSBuZXcgRXZlbnRFbWl0dGVyPFNpbUV2ZW50cz4oKTtcbiAgcHVibGljIHN0YXRlOiBTaW11bGF0aW9uU3RhdGU7XG4gIHB1YmxpYyBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHVibGljIHB1bXBBbmdsZSA9IDA7XG4gIHB1YmxpYyBlcnhBbmdsZSA9IDA7XG4gIHB1YmxpYyB2YWx2ZUFuZ2xlID0gMDtcbiAgcHVibGljIHRpbWUgPSAwO1xuICBwdWJsaWMgdHV0b3JpYWxDb21wbGV0ZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIHJuZ1N0YXRlID0gMTMzNztcbiAgcHJpdmF0ZSB3YXNPcHRpbWFsID0gZmFsc2U7XG4gIHByaXZhdGUgZmlyc3RGb3VsaW5nU2hvd24gPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLnN0YXRlID0gdGhpcy5jcmVhdGVJbml0aWFsU3RhdGUoMCwgREVGQVVMVF9TQVZFKTtcbiAgICB0aGlzLmluaXRQYXJ0aWNsZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmFuZCgpOiBudW1iZXIge1xuICAgIHRoaXMucm5nU3RhdGUgPSAodGhpcy5ybmdTdGF0ZSAqIDE2NjQ1MjUgKyAxMDEzOTA0MjIzKSA+Pj4gMDtcbiAgICByZXR1cm4gdGhpcy5ybmdTdGF0ZSAvIDB4ZmZmZmZmZmY7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUluaXRpYWxTdGF0ZShzdGFnZUluZGV4OiBudW1iZXIsIHNhdmU6IFNhdmVEYXRhKTogU2ltdWxhdGlvblN0YXRlIHtcbiAgICBjb25zdCBzdGFnZSA9IFNUQUdFU1tzdGFnZUluZGV4XSA/PyBTVEFHRVNbMF07XG4gICAgY29uc3QgYmFzZU9zbW90aWMgPSB0aGlzLmNhbGNCYXNlT3Ntb3RpYyhzdGFnZS5iYXNlU2FsaW5pdHkpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICBzdGFnZUluZGV4OiBzdGFnZS5pZCxcbiAgICAgIHBhdXNlZDogZmFsc2UsXG5cbiAgICAgIGZlZWRWYWx2ZTogNjUsXG4gICAgICBwdW1wUHJlc3N1cmU6IDIyLFxuICAgICAgZXJ4RW5hYmxlZDogdHJ1ZSxcbiAgICAgIGJhY2t3YXNoQWN0aXZlOiBmYWxzZSxcbiAgICAgIGJhY2t3YXNoVGltZXI6IDAsXG5cbiAgICAgIGZlZWRTYWxpbml0eTogc3RhZ2UuYmFzZVNhbGluaXR5LFxuICAgICAgb3Ntb3RpY1RocmVzaG9sZDogYmFzZU9zbW90aWMsXG4gICAgICBlZmZlY3RpdmVUaHJlc2hvbGQ6IGJhc2VPc21vdGljLFxuICAgICAgbmV0RHJpdmluZ1ByZXNzdXJlOiAyMiAtIGJhc2VPc21vdGljLFxuICAgICAgbWVtYnJhbmVGb3VsaW5nOiA0LFxuICAgICAgcHVyZVdhdGVyRmxvdzogMCxcbiAgICAgIHRvdGFsWWllbGQ6IDAsXG4gICAgICB0YXJnZXRZaWVsZDogc3RhZ2UudGFyZ2V0WWllbGQsXG4gICAgICBlbmVyZ3lQZXJNMzogMi41LFxuICAgICAgYXZnRW5lcmd5UGVyTTM6IDIuNSxcbiAgICAgIHRvdGFsRW5lcmd5S3doOiAwLFxuICAgICAgb3BlcmF0aW5nTW9kZTogJ29wdGltYWwnLFxuICAgICAgb3B0aW1hbFN0cmVha1NlYzogMCxcbiAgICAgIG9wdGltYWxUaW1lU2VjOiAwLFxuICAgICAgc2hpZnRUaW1lU2VjOiAwLFxuXG4gICAgICBzY29yZTogMCxcbiAgICAgIGV2ZW50c1Jlc29sdmVkOiAwLFxuICAgICAgYWN0aXZlRXZlbnQ6IG51bGwsXG4gICAgICBuZXh0RXZlbnRUaW1lcjogc3RhZ2UuZXZlbnRJbnRlcnZhbFNlYyxcblxuICAgICAgdHV0b3JpYWxBY3RpdmU6IGZhbHNlLFxuICAgICAgdHV0b3JpYWxTdGVwSW5kZXg6IDAsXG4gICAgICB0dXRvcmlhbFN0ZXBUaW1lcjogMCxcbiAgICAgIGFjdGl2ZVBvcHVwOiBudWxsLFxuICAgICAgc2VlblBvcHVwczogWy4uLnNhdmUuc2VlblBvcHVwc10sXG4gICAgICBnbG9zc2FyeU9wZW46IGZhbHNlLFxuXG4gICAgICBvcHRpbWFsRmxhc2hUaW1lcjogMCxcbiAgICAgIGV2ZW50Rmxhc2hUaW1lcjogMCxcbiAgICAgIHN0YXR1c0Jhbm5lcjogJycsXG4gICAgICBzdGF0dXNCYW5uZXJUb25lOiAnbmV1dHJhbCcsXG4gICAgICBzdGF0dXNCYW5uZXJUaW1lcjogMCxcblxuICAgICAgYmVzdFNjb3JlOiBzYXZlLmJlc3RTY29yZSxcbiAgICAgIHVubG9ja2VkU3RhZ2U6IHNhdmUudW5sb2NrZWRTdGFnZSxcbiAgICAgIGJlc3RFbmVyZ3lCeVN0YWdlOiB7IC4uLnNhdmUuYmVzdEVuZXJneUJ5U3RhZ2UgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGh5ZHJhdGVTYXZlKHJhdzogUGFydGlhbDxTYXZlRGF0YT4gfCBudWxsIHwgdW5kZWZpbmVkKTogdm9pZCB7XG4gICAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHJldHVybjtcbiAgICB0aGlzLnN0YXRlLmJlc3RTY29yZSA9IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFNjb3JlKSA/IE1hdGgubWF4KDAsIHJhdy5iZXN0U2NvcmUhKSA6IDA7XG4gICAgdGhpcy5zdGF0ZS51bmxvY2tlZFN0YWdlID0gTnVtYmVyLmlzRmluaXRlKHJhdy51bmxvY2tlZFN0YWdlKVxuICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbihTVEFHRVMubGVuZ3RoIC0gMSwgTWF0aC5mbG9vcihyYXcudW5sb2NrZWRTdGFnZSEpKSlcbiAgICAgIDogMDtcbiAgICBpZiAocmF3LmJlc3RFbmVyZ3lCeVN0YWdlICYmIHR5cGVvZiByYXcuYmVzdEVuZXJneUJ5U3RhZ2UgPT09ICdvYmplY3QnKSB7XG4gICAgICBjb25zdCBjbGVhbmVkOiBSZWNvcmQ8bnVtYmVyLCBudW1iZXI+ID0ge307XG4gICAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhyYXcuYmVzdEVuZXJneUJ5U3RhZ2UpKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihrKTtcbiAgICAgICAgaWYgKE51bWJlci5pc0ludGVnZXIoaWR4KSAmJiBOdW1iZXIuaXNGaW5pdGUodikgJiYgdiA+IDApIHtcbiAgICAgICAgICBjbGVhbmVkW2lkeF0gPSB2O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLnN0YXRlLmJlc3RFbmVyZ3lCeVN0YWdlID0gY2xlYW5lZDtcbiAgICB9XG4gICAgaWYgKEFycmF5LmlzQXJyYXkocmF3LnNlZW5Qb3B1cHMpKSB7XG4gICAgICB0aGlzLnN0YXRlLnNlZW5Qb3B1cHMgPSByYXcuc2VlblBvcHVwcy5maWx0ZXIoKHgpOiB4IGlzIHN0cmluZyA9PiB0eXBlb2YgeCA9PT0gJ3N0cmluZycpO1xuICAgIH1cbiAgICB0aGlzLnR1dG9yaWFsQ29tcGxldGVkID0gQm9vbGVhbihyYXcudHV0b3JpYWxDb21wbGV0ZWQpO1xuICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIGJ1aWxkU2F2ZVNuYXBzaG90KCk6IFNhdmVEYXRhIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGJlc3RTY29yZTogTWF0aC5yb3VuZChNYXRoLm1heCh0aGlzLnN0YXRlLmJlc3RTY29yZSwgdGhpcy5zdGF0ZS5zY29yZSkpLFxuICAgICAgdW5sb2NrZWRTdGFnZTogdGhpcy5zdGF0ZS51bmxvY2tlZFN0YWdlLFxuICAgICAgYmVzdEVuZXJneUJ5U3RhZ2U6IHsgLi4udGhpcy5zdGF0ZS5iZXN0RW5lcmd5QnlTdGFnZSB9LFxuICAgICAgc2VlblBvcHVwczogWy4uLnRoaXMuc3RhdGUuc2VlblBvcHVwc10sXG4gICAgICB0dXRvcmlhbENvbXBsZXRlZDogdGhpcy50dXRvcmlhbENvbXBsZXRlZCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGdldFN0YWdlKCk6IFN0YWdlQ29uZmlnIHtcbiAgICByZXR1cm4gU1RBR0VTW3RoaXMuc3RhdGUuc3RhZ2VJbmRleF0gPz8gU1RBR0VTWzBdO1xuICB9XG5cbiAgcHJpdmF0ZSBjYWxjQmFzZU9zbW90aWMoc2FsaW5pdHlHUGVyTDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICAvLyBSZWFsaXN0aWMgUk8gYXBwcm94aW1hdGlvbjogfjAuNzggYmFyIHBlciBnL0wgTmFDbCAofjI3LjMgYmFyIGF0IDM1IGcvTCBzZWF3YXRlcilcbiAgICByZXR1cm4gTWF0aC5yb3VuZChzYWxpbml0eUdQZXJMICogMC43OCAqIDEwKSAvIDEwO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0U3RhZ2Uoc3RhZ2VJbmRleDogbnVtYmVyLCBmb3JjZVR1dG9yaWFsID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBpZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihTVEFHRVMubGVuZ3RoIC0gMSwgc3RhZ2VJbmRleCkpO1xuICAgIGNvbnN0IHN0YWdlID0gU1RBR0VTW2lkeF07XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgcy5zdGFnZUluZGV4ID0gaWR4O1xuICAgIHMucGF1c2VkID0gZmFsc2U7XG4gICAgcy5nbG9zc2FyeU9wZW4gPSBmYWxzZTtcbiAgICBzLmFjdGl2ZVBvcHVwID0gbnVsbDtcbiAgICBzLmFjdGl2ZUV2ZW50ID0gbnVsbDtcblxuICAgIHMuZmVlZFNhbGluaXR5ID0gc3RhZ2UuYmFzZVNhbGluaXR5O1xuICAgIHMub3Ntb3RpY1RocmVzaG9sZCA9IHRoaXMuY2FsY0Jhc2VPc21vdGljKHN0YWdlLmJhc2VTYWxpbml0eSk7XG4gICAgcy5tZW1icmFuZUZvdWxpbmcgPSAwO1xuICAgIHMudG90YWxZaWVsZCA9IDA7XG4gICAgcy50YXJnZXRZaWVsZCA9IHN0YWdlLnRhcmdldFlpZWxkO1xuICAgIHMudG90YWxFbmVyZ3lLd2ggPSAwO1xuICAgIHMuYXZnRW5lcmd5UGVyTTMgPSBzdGFnZS50YXJnZXRFbmVyZ3lLd2g7XG4gICAgcy5vcHRpbWFsU3RyZWFrU2VjID0gMDtcbiAgICBzLm9wdGltYWxUaW1lU2VjID0gMDtcbiAgICBzLnNoaWZ0VGltZVNlYyA9IDA7XG4gICAgcy5zY29yZSA9IDA7XG4gICAgcy5ldmVudHNSZXNvbHZlZCA9IDA7XG4gICAgcy5iYWNrd2FzaEFjdGl2ZSA9IGZhbHNlO1xuICAgIHMuYmFja3dhc2hUaW1lciA9IDA7XG4gICAgcy5uZXh0RXZlbnRUaW1lciA9IHN0YWdlLmV2ZW50SW50ZXJ2YWxTZWM7XG4gICAgcy5vcHRpbWFsRmxhc2hUaW1lciA9IDA7XG4gICAgcy5ldmVudEZsYXNoVGltZXIgPSAwO1xuICAgIHMuc3RhdHVzQmFubmVyID0gJyc7XG4gICAgcy5zdGF0dXNCYW5uZXJUaW1lciA9IDA7XG4gICAgdGhpcy53YXNPcHRpbWFsID0gZmFsc2U7XG4gICAgdGhpcy5maXJzdEZvdWxpbmdTaG93biA9IHMuc2VlblBvcHVwcy5pbmNsdWRlcygnZmlyc3RfZm91bGluZycpO1xuXG4gICAgLy8gRHJ5LXJ1biB0dXRvcmlhbCBvbiBTdGFnZSAwIGlmIG5vdCB5ZXQgY29tcGxldGVkIG9yIGV4cGxpY2l0bHkgcmVxdWVzdGVkXG4gICAgY29uc3QgcnVuVHV0b3JpYWwgPSBpZHggPT09IDAgJiYgKGZvcmNlVHV0b3JpYWwgfHwgIXRoaXMudHV0b3JpYWxDb21wbGV0ZWQpO1xuICAgIHMudHV0b3JpYWxBY3RpdmUgPSBydW5UdXRvcmlhbDtcbiAgICBzLnR1dG9yaWFsU3RlcEluZGV4ID0gMDtcbiAgICBzLnR1dG9yaWFsU3RlcFRpbWVyID0gMDtcblxuICAgIGlmIChydW5UdXRvcmlhbCkge1xuICAgICAgLy8gU3RhcnQgaW4gbmF0dXJhbCBvc21vc2lzIGRlbW9uc3RyYXRpb24gc3RhdGUhXG4gICAgICBzLmZlZWRWYWx2ZSA9IDI1O1xuICAgICAgcy5wdW1wUHJlc3N1cmUgPSA0OyAvLyBCZWxvdyB+MTEgYmFyIHRocmVzaG9sZCAtPiBzaG93cyBuYXR1cmFsIG9zbW9zaXMhXG4gICAgICBzLmVyeEVuYWJsZWQgPSBmYWxzZTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU3RhcnQgcmVhZHkgdG8gdHVuZVxuICAgICAgcy5mZWVkVmFsdmUgPSA1NTtcbiAgICAgIHMucHVtcFByZXNzdXJlID0gTWF0aC5tYXgoNiwgTWF0aC5yb3VuZChzLm9zbW90aWNUaHJlc2hvbGQgLSA0KSk7XG4gICAgICBzLmVyeEVuYWJsZWQgPSBpZHggPiAwO1xuICAgICAgaWYgKHN0YWdlLmludHJvUG9wdXBJZCAmJiBFWFBMQU5BVElPTl9QT1BVUFNbc3RhZ2UuaW50cm9Qb3B1cElkXSkge1xuICAgICAgICB0aGlzLnNob3dQb3B1cChzdGFnZS5pbnRyb1BvcHVwSWQsIHRydWUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygwKTtcbiAgICB0aGlzLmluaXRQYXJ0aWNsZXMoKTtcbiAgICB0aGlzLmV2ZW50cy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFRpdGxlRGVtbygpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgcy5zdGFnZUluZGV4ID0gMDtcbiAgICBzLmZlZWRTYWxpbml0eSA9IDI4O1xuICAgIHMub3Ntb3RpY1RocmVzaG9sZCA9IHRoaXMuY2FsY0Jhc2VPc21vdGljKDI4KTtcbiAgICBzLmZlZWRWYWx2ZSA9IDc1O1xuICAgIHMucHVtcFByZXNzdXJlID0gMzQ7XG4gICAgcy5lcnhFbmFibGVkID0gdHJ1ZTtcbiAgICBzLm1lbWJyYW5lRm91bGluZyA9IDg7XG4gICAgcy5iYWNrd2FzaEFjdGl2ZSA9IGZhbHNlO1xuICAgIHMuYWN0aXZlRXZlbnQgPSBudWxsO1xuICAgIHMuYWN0aXZlUG9wdXAgPSBudWxsO1xuICAgIHMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoMCk7XG4gICAgdGhpcy5pbml0UGFydGljbGVzKCk7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgc2V0RmVlZFZhbHZlKHZhbDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCh2YWwpKSk7XG4gICAgaWYgKGNsYW1wZWQgIT09IHRoaXMuc3RhdGUuZmVlZFZhbHZlKSB7XG4gICAgICB0aGlzLnN0YXRlLmZlZWRWYWx2ZSA9IGNsYW1wZWQ7XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdzZngnLCAndmFsdmUnKTtcbiAgICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygwKTtcbiAgICAgIHRoaXMuY2hlY2tUdXRvcmlhbFByb2dyZXNzKCk7XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0UHVtcFByZXNzdXJlKHZhbDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDgwLCBNYXRoLnJvdW5kKHZhbCkpKTtcbiAgICBpZiAoY2xhbXBlZCAhPT0gdGhpcy5zdGF0ZS5wdW1wUHJlc3N1cmUpIHtcbiAgICAgIHRoaXMuc3RhdGUucHVtcFByZXNzdXJlID0gY2xhbXBlZDtcbiAgICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygwKTtcbiAgICAgIHRoaXMuY2hlY2tUdXRvcmlhbFByb2dyZXNzKCk7XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlRXJ4KGZvcmNlVmFsdWU/OiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgbmV4dCA9IHR5cGVvZiBmb3JjZVZhbHVlID09PSAnYm9vbGVhbicgPyBmb3JjZVZhbHVlIDogIXRoaXMuc3RhdGUuZXJ4RW5hYmxlZDtcbiAgICBpZiAobmV4dCAhPT0gdGhpcy5zdGF0ZS5lcnhFbmFibGVkKSB7XG4gICAgICB0aGlzLnN0YXRlLmVyeEVuYWJsZWQgPSBuZXh0O1xuICAgICAgdGhpcy5ldmVudHMuZW1pdCgnc2Z4JywgJ3RvZ2dsZScpO1xuICAgICAgaWYgKHRoaXMuc3RhdGUuYWN0aXZlRXZlbnQ/LnR5cGUgPT09ICdlcnhfdHJpcCcgJiYgbmV4dCkge1xuICAgICAgICB0aGlzLnJlc29sdmVBY3RpdmVFdmVudCgnRVJYIExvb3AgUmVzdG9yZWQhICsxMjAgcHRzJyk7XG4gICAgICB9XG4gICAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoMCk7XG4gICAgICB0aGlzLmNoZWNrVHV0b3JpYWxQcm9ncmVzcygpO1xuICAgICAgdGhpcy5ldmVudHMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJCYWNrd2FzaCgpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBpZiAocy5iYWNrd2FzaEFjdGl2ZSB8fCBzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgcy5iYWNrd2FzaEFjdGl2ZSA9IHRydWU7XG4gICAgcy5iYWNrd2FzaFRpbWVyID0gMy4yO1xuICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3NmeCcsICdiYWNrd2FzaCcpO1xuICAgIHRoaXMuc2V0QmFubmVyKCdCQUNLV0FTSCBGTFVTSElORyBNRU1CUkFORSBQT1JFUy4uLicsICduZXV0cmFsJywgMy4yKTtcbiAgICB0aGlzLmV2ZW50cy5lbWl0KCdmbG9hdGluZ1RleHQnLCA1MjUsIDIxMCwgJ0JBQ0tXQVNISU5HIScsICcjMzhiZGY4Jyk7XG4gICAgaWYgKHMuYWN0aXZlRXZlbnQ/LnR5cGUgPT09ICdmb3VsaW5nX3N1cmdlJykge1xuICAgICAgdGhpcy5yZXNvbHZlQWN0aXZlRXZlbnQoJ0ZvdWxpbmcgU3VyZ2UgQ2xlYXJlZCEgKzEyMCBwdHMnKTtcbiAgICB9XG4gICAgdGhpcy5jaGVja1R1dG9yaWFsUHJvZ3Jlc3MoKTtcbiAgICB0aGlzLmV2ZW50cy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlVHV0b3JpYWxTdGVwKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGlmICghcy50dXRvcmlhbEFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3NmeCcsICd1aScpO1xuICAgIHMudHV0b3JpYWxTdGVwSW5kZXggKz0gMTtcbiAgICBzLnR1dG9yaWFsU3RlcFRpbWVyID0gMDtcblxuICAgIGlmIChzLnR1dG9yaWFsU3RlcEluZGV4ID09PSA0KSB7XG4gICAgICAvLyBTdGVwIDUgKGluZGV4IDQpOiBTaW11bGF0ZSBmb3VsaW5nIHNvIHRoZSBwbGF5ZXIgY2FuIHRlc3QgQmFja3dhc2hcbiAgICAgIHMubWVtYnJhbmVGb3VsaW5nID0gNDY7XG4gICAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoMCk7XG4gICAgfVxuXG4gICAgaWYgKHMudHV0b3JpYWxTdGVwSW5kZXggPj0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSB7XG4gICAgICBzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgIHMuc2NvcmUgKz0gMTUwO1xuICAgICAgdGhpcy5ldmVudHMuZW1pdCgnc2Z4JywgJ29wdGltYWwnKTtcbiAgICAgIHRoaXMuc2V0QmFubmVyKCdEUlktUlVOIENPTVBMRVRFISBMSVZFIFNISUZUIEFDVElWRScsICdvcHRpbWFsJywgNC4wKTtcbiAgICAgIHRoaXMuZXZlbnRzLmVtaXQoJ2Zsb2F0aW5nVGV4dCcsIDUwMCwgMTQwLCAnQ0VSVElGSUVEIE9QRVJBVE9SISArMTUwJywgJyM0YWRlODAnKTtcbiAgICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3NhdmVOZWVkZWQnKTtcbiAgICB9XG4gICAgdGhpcy5ldmVudHMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgc2tpcFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGlmICghcy50dXRvcmlhbEFjdGl2ZSkgcmV0dXJuO1xuICAgIHMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICBzLmZlZWRWYWx2ZSA9IDcwO1xuICAgIHMucHVtcFByZXNzdXJlID0gTWF0aC5yb3VuZChzLm9zbW90aWNUaHJlc2hvbGQgKyAxMik7XG4gICAgcy5lcnhFbmFibGVkID0gdHJ1ZTtcbiAgICBzLm1lbWJyYW5lRm91bGluZyA9IDU7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgnc2Z4JywgJ3VpJyk7XG4gICAgdGhpcy5zZXRCYW5uZXIoJ1RVVE9SSUFMIFNLSVBQRUQgXHUyMDE0IExJVkUgU0hJRlQgQUNUSVZFJywgJ25ldXRyYWwnLCAzLjApO1xuICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygwKTtcbiAgICB0aGlzLmV2ZW50cy5lbWl0KCdzYXZlTmVlZGVkJyk7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwcml2YXRlIGNoZWNrVHV0b3JpYWxQcm9ncmVzcygpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBpZiAoIXMudHV0b3JpYWxBY3RpdmUpIHJldHVybjtcbiAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbcy50dXRvcmlhbFN0ZXBJbmRleF07XG4gICAgaWYgKCFzdGVwKSByZXR1cm47XG5cbiAgICBpZiAoc3RlcC5pZCA9PT0gJ3R1dF92YWx2ZScgJiYgcy5mZWVkVmFsdmUgPj0gNjApIHtcbiAgICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsU3RlcCgpO1xuICAgIH0gZWxzZSBpZiAoc3RlcC5pZCA9PT0gJ3R1dF9wdW1wJyAmJiBzLm9wZXJhdGluZ01vZGUgPT09ICdvcHRpbWFsJykge1xuICAgICAgdGhpcy5hZHZhbmNlVHV0b3JpYWxTdGVwKCk7XG4gICAgfSBlbHNlIGlmIChzdGVwLmlkID09PSAndHV0X2VyeCcgJiYgcy5lcnhFbmFibGVkKSB7XG4gICAgICB0aGlzLmFkdmFuY2VUdXRvcmlhbFN0ZXAoKTtcbiAgICB9IGVsc2UgaWYgKHN0ZXAuaWQgPT09ICd0dXRfYmFja3dhc2gnICYmIHMuYmFja3dhc2hBY3RpdmUpIHtcbiAgICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsU3RlcCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93UG9wdXAocG9wdXBJZDogc3RyaW5nLCBmb3JjZSA9IGZhbHNlKTogdm9pZCB7XG4gICAgY29uc3QgcG9wdXAgPSBFWFBMQU5BVElPTl9QT1BVUFNbcG9wdXBJZF07XG4gICAgaWYgKCFwb3B1cCkgcmV0dXJuO1xuICAgIGlmICghZm9yY2UgJiYgdGhpcy5zdGF0ZS5zZWVuUG9wdXBzLmluY2x1ZGVzKHBvcHVwSWQpKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLnN0YXRlLnNlZW5Qb3B1cHMuaW5jbHVkZXMocG9wdXBJZCkpIHtcbiAgICAgIHRoaXMuc3RhdGUuc2VlblBvcHVwcy5wdXNoKHBvcHVwSWQpO1xuICAgIH1cbiAgICB0aGlzLnN0YXRlLmFjdGl2ZVBvcHVwID0gcG9wdXA7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgnc2Z4JywgJ3VpJyk7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgZGlzbWlzc1BvcHVwKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zdGF0ZS5hY3RpdmVQb3B1cCkgcmV0dXJuO1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlUG9wdXAgPSBudWxsO1xuICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3NmeCcsICd1aScpO1xuICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZUdsb3NzYXJ5KG9wZW4/OiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgbmV4dCA9IHR5cGVvZiBvcGVuID09PSAnYm9vbGVhbicgPyBvcGVuIDogIXRoaXMuc3RhdGUuZ2xvc3NhcnlPcGVuO1xuICAgIHRoaXMuc3RhdGUuZ2xvc3NhcnlPcGVuID0gbmV4dDtcbiAgICB0aGlzLmV2ZW50cy5lbWl0KCdzZngnLCAndWknKTtcbiAgICB0aGlzLmV2ZW50cy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRCYW5uZXIoXG4gICAgdGV4dDogc3RyaW5nLFxuICAgIHRvbmU6ICduZXV0cmFsJyB8ICdvcHRpbWFsJyB8ICd3YXJuJyB8ICdhbGVydCcsXG4gICAgZHVyYXRpb24gPSAzLjUsXG4gICk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuc3RhdHVzQmFubmVyID0gdGV4dDtcbiAgICB0aGlzLnN0YXRlLnN0YXR1c0Jhbm5lclRvbmUgPSB0b25lO1xuICAgIHRoaXMuc3RhdGUuc3RhdHVzQmFubmVyVGltZXIgPSBkdXJhdGlvbjtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyTWFpbnRlbmFuY2VFdmVudChmb3JjZWRUeXBlPzogRXZlbnRUeXBlKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgaWYgKHMuc2NyZWVuICE9PSAncGxheWluZycgfHwgcy5hY3RpdmVFdmVudCkgcmV0dXJuO1xuICAgIGNvbnN0IHN0YWdlID0gdGhpcy5nZXRTdGFnZSgpO1xuICAgIGNvbnN0IHBvb2wgPSBzdGFnZS5hbGxvd2VkRXZlbnRzO1xuICAgIGNvbnN0IGNob3NlbjogRXZlbnRUeXBlID1cbiAgICAgIGZvcmNlZFR5cGUgPz8gcG9vbFtNYXRoLmZsb29yKHRoaXMucmFuZCgpICogcG9vbC5sZW5ndGgpXSA/PyAndmFsdmVfZHJvcCc7XG5cbiAgICBsZXQgZXY6IEFjdGl2ZUV2ZW50O1xuICAgIGlmIChjaG9zZW4gPT09ICd2YWx2ZV9kcm9wJykge1xuICAgICAgcy5wdW1wUHJlc3N1cmUgPSBNYXRoLm1heCg0LCBNYXRoLnJvdW5kKHMucHVtcFByZXNzdXJlIC0gMTUpKTtcbiAgICAgIHMuZmVlZFZhbHZlID0gTWF0aC5tYXgoMjUsIE1hdGgucm91bmQocy5mZWVkVmFsdmUgLSAyMikpO1xuICAgICAgZXYgPSB7XG4gICAgICAgIHR5cGU6ICd2YWx2ZV9kcm9wJyxcbiAgICAgICAgdGl0bGU6ICdGQVVMVFkgVkFMVkUgXHUyMDE0IFBSRVNTVVJFIERST1AnLFxuICAgICAgICBzaG9ydEhpbnQ6ICdSZWNhbGlicmF0ZSBGZWVkIFZhbHZlICYgUHVtcCBQcmVzc3VyZSBpbnRvIHRoZSBncmVlbiB6b25lIScsXG4gICAgICAgIHRpbWVSZW1haW5pbmc6IDE4LFxuICAgICAgICBkdXJhdGlvbjogMTgsXG4gICAgICAgIHNhbGluaXR5RGVsdGE6IDAsXG4gICAgICAgIHJlc29sdmVkOiBmYWxzZSxcbiAgICAgIH07XG4gICAgICB0aGlzLnNob3dQb3B1cCgnZXZlbnRfdmFsdmVfZHJvcCcpO1xuICAgIH0gZWxzZSBpZiAoY2hvc2VuID09PSAnc2FsaW5pdHlfc3Bpa2UnKSB7XG4gICAgICBjb25zdCBzcGlrZSA9IDEwICsgTWF0aC5yb3VuZCh0aGlzLnJhbmQoKSAqIDQpO1xuICAgICAgZXYgPSB7XG4gICAgICAgIHR5cGU6ICdzYWxpbml0eV9zcGlrZScsXG4gICAgICAgIHRpdGxlOiBgVElEQUwgU0FMSU5JVFkgU1BJS0UgKCske3NwaWtlfSBnL0wpYCxcbiAgICAgICAgc2hvcnRIaW50OiAnT3Ntb3RpYyB0aHJlc2hvbGQganVtcGVkISBSYWlzZSBQdW1wIFByZXNzdXJlIGFib3ZlIHRoZSBhbWJlciBsaW5lLicsXG4gICAgICAgIHRpbWVSZW1haW5pbmc6IDE4LFxuICAgICAgICBkdXJhdGlvbjogMTgsXG4gICAgICAgIHNhbGluaXR5RGVsdGE6IHNwaWtlLFxuICAgICAgICByZXNvbHZlZDogZmFsc2UsXG4gICAgICB9O1xuICAgICAgdGhpcy5zaG93UG9wdXAoJ2V2ZW50X3NhbGluaXR5X3NwaWtlJyk7XG4gICAgfSBlbHNlIGlmIChjaG9zZW4gPT09ICdmb3VsaW5nX3N1cmdlJykge1xuICAgICAgcy5tZW1icmFuZUZvdWxpbmcgPSBNYXRoLm1pbig4Miwgcy5tZW1icmFuZUZvdWxpbmcgKyAzMik7XG4gICAgICBldiA9IHtcbiAgICAgICAgdHlwZTogJ2ZvdWxpbmdfc3VyZ2UnLFxuICAgICAgICB0aXRsZTogJ01JTkVSQUwgRk9VTElORyBTVVJHRScsXG4gICAgICAgIHNob3J0SGludDogJ01lbWJyYW5lIGNsb2dnaW5nIGZhc3QhIFRyaWdnZXIgQkFDS1dBU0ggdG8gZmx1c2ggcG9yZXMuJyxcbiAgICAgICAgdGltZVJlbWFpbmluZzogMTYsXG4gICAgICAgIGR1cmF0aW9uOiAxNixcbiAgICAgICAgc2FsaW5pdHlEZWx0YTogMCxcbiAgICAgICAgcmVzb2x2ZWQ6IGZhbHNlLFxuICAgICAgfTtcbiAgICAgIHRoaXMuc2hvd1BvcHVwKCdldmVudF9mb3VsaW5nX3N1cmdlJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHMuZXJ4RW5hYmxlZCA9IGZhbHNlO1xuICAgICAgZXYgPSB7XG4gICAgICAgIHR5cGU6ICdlcnhfdHJpcCcsXG4gICAgICAgIHRpdGxlOiAnUFJFU1NVUkUgRVhDSEFOR0VSIE9GRkxJTkUnLFxuICAgICAgICBzaG9ydEhpbnQ6ICdSZS1lbmdhZ2UgRW5lcmd5IFJlY292ZXJ5IChFUlgpIHRvIGxvd2VyIGtXaC9tXHUwMEIzIScsXG4gICAgICAgIHRpbWVSZW1haW5pbmc6IDE2LFxuICAgICAgICBkdXJhdGlvbjogMTYsXG4gICAgICAgIHNhbGluaXR5RGVsdGE6IDAsXG4gICAgICAgIHJlc29sdmVkOiBmYWxzZSxcbiAgICAgIH07XG4gICAgICB0aGlzLnNob3dQb3B1cCgnZXZlbnRfZXJ4X3RyaXAnKTtcbiAgICB9XG5cbiAgICBzLmFjdGl2ZUV2ZW50ID0gZXY7XG4gICAgcy5ldmVudEZsYXNoVGltZXIgPSAxLjI7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgnc2Z4JywgJ2FsZXJ0Jyk7XG4gICAgdGhpcy5zZXRCYW5uZXIoYEFMRVJUOiAke2V2LnRpdGxlfWAsICdhbGVydCcsIDQuNSk7XG4gICAgdGhpcy5yZWNvbXB1dGVNZXRyaWNzKDApO1xuICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNvbHZlQWN0aXZlRXZlbnQobWVzc2FnZTogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgaWYgKCFzLmFjdGl2ZUV2ZW50IHx8IHMuYWN0aXZlRXZlbnQucmVzb2x2ZWQpIHJldHVybjtcbiAgICBzLmFjdGl2ZUV2ZW50LnJlc29sdmVkID0gdHJ1ZTtcbiAgICBzLmV2ZW50c1Jlc29sdmVkICs9IDE7XG4gICAgcy5zY29yZSArPSAxMjA7XG4gICAgcy5vcHRpbWFsRmxhc2hUaW1lciA9IDEuMjtcbiAgICB0aGlzLmV2ZW50cy5lbWl0KCdzZngnLCAnb3B0aW1hbCcpO1xuICAgIHRoaXMuc2V0QmFubmVyKG1lc3NhZ2UsICdvcHRpbWFsJywgMy41KTtcbiAgICB0aGlzLmV2ZW50cy5lbWl0KCdmbG9hdGluZ1RleHQnLCA1MjUsIDEzMCwgJysxMjAgUkVDQUxJQlJBVEVEIScsICcjNGFkZTgwJyk7XG4gICAgaWYgKHMuYWN0aXZlRXZlbnQudHlwZSAhPT0gJ3NhbGluaXR5X3NwaWtlJykge1xuICAgICAgcy5hY3RpdmVFdmVudCA9IG51bGw7XG4gICAgICBzLm5leHRFdmVudFRpbWVyID0gdGhpcy5nZXRTdGFnZSgpLmV2ZW50SW50ZXJ2YWxTZWM7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZER0O1xuXG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG5cbiAgICAvLyBUaXRsZSBzY3JlZW4gcnVucyBhIGxpdmUgYW1iaWVudCBkZW1vXG4gICAgaWYgKHMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnVwZGF0ZU1lY2hhbmljYWxWaXN1YWxzKGNsYW1wZWREdCk7XG4gICAgICB0aGlzLnVwZGF0ZVBhcnRpY2xlcyhjbGFtcGVkRHQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHMucGF1c2VkIHx8IHMuYWN0aXZlUG9wdXAgfHwgcy5nbG9zc2FyeU9wZW4pIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBzLnNoaWZ0VGltZVNlYyArPSBjbGFtcGVkRHQ7XG4gICAgaWYgKHMub3B0aW1hbEZsYXNoVGltZXIgPiAwKSBzLm9wdGltYWxGbGFzaFRpbWVyID0gTWF0aC5tYXgoMCwgcy5vcHRpbWFsRmxhc2hUaW1lciAtIGNsYW1wZWREdCk7XG4gICAgaWYgKHMuZXZlbnRGbGFzaFRpbWVyID4gMCkgcy5ldmVudEZsYXNoVGltZXIgPSBNYXRoLm1heCgwLCBzLmV2ZW50Rmxhc2hUaW1lciAtIGNsYW1wZWREdCk7XG4gICAgaWYgKHMuc3RhdHVzQmFubmVyVGltZXIgPiAwKSB7XG4gICAgICBzLnN0YXR1c0Jhbm5lclRpbWVyID0gTWF0aC5tYXgoMCwgcy5zdGF0dXNCYW5uZXJUaW1lciAtIGNsYW1wZWREdCk7XG4gICAgICBpZiAocy5zdGF0dXNCYW5uZXJUaW1lciA9PT0gMCkgcy5zdGF0dXNCYW5uZXIgPSAnJztcbiAgICB9XG5cbiAgICAvLyBCYWNrd2FzaCBjeWNsZVxuICAgIGlmIChzLmJhY2t3YXNoQWN0aXZlKSB7XG4gICAgICBzLmJhY2t3YXNoVGltZXIgLT0gY2xhbXBlZER0O1xuICAgICAgcy5tZW1icmFuZUZvdWxpbmcgPSBNYXRoLm1heCgyLCBzLm1lbWJyYW5lRm91bGluZyAtIDI4ICogY2xhbXBlZER0KTtcbiAgICAgIGlmIChzLmJhY2t3YXNoVGltZXIgPD0gMCkge1xuICAgICAgICBzLmJhY2t3YXNoQWN0aXZlID0gZmFsc2U7XG4gICAgICAgIHMuYmFja3dhc2hUaW1lciA9IDA7XG4gICAgICAgIHMubWVtYnJhbmVGb3VsaW5nID0gTWF0aC5taW4ocy5tZW1icmFuZUZvdWxpbmcsIDQpO1xuICAgICAgICB0aGlzLnNldEJhbm5lcignTUVNQlJBTkUgQ0xFQU4gXHUyMDE0IFJFQURZIEZPUiBPUFRJTUFMIEZMT1cnLCAnb3B0aW1hbCcsIDIuOCk7XG4gICAgICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3NmeCcsICdvcHRpbWFsJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQWN0aXZlIG1haW50ZW5hbmNlIGV2ZW50IGNvdW50ZG93biAmIHJlc29sdXRpb24gY2hlY2tcbiAgICBpZiAocy5hY3RpdmVFdmVudCkge1xuICAgICAgcy5hY3RpdmVFdmVudC50aW1lUmVtYWluaW5nIC09IGNsYW1wZWREdDtcbiAgICAgIGlmIChcbiAgICAgICAgIXMuYWN0aXZlRXZlbnQucmVzb2x2ZWQgJiZcbiAgICAgICAgKHMuYWN0aXZlRXZlbnQudHlwZSA9PT0gJ3ZhbHZlX2Ryb3AnIHx8IHMuYWN0aXZlRXZlbnQudHlwZSA9PT0gJ3NhbGluaXR5X3NwaWtlJykgJiZcbiAgICAgICAgcy5vcGVyYXRpbmdNb2RlID09PSAnb3B0aW1hbCdcbiAgICAgICkge1xuICAgICAgICB0aGlzLnJlc29sdmVBY3RpdmVFdmVudCgnT1BUSU1BTCBQUkVTU1VSRSBSRVNUT1JFRCEgKzEyMCBwdHMnKTtcbiAgICAgIH1cbiAgICAgIGlmIChzLmFjdGl2ZUV2ZW50ICYmIHMuYWN0aXZlRXZlbnQudGltZVJlbWFpbmluZyA8PSAwKSB7XG4gICAgICAgIHMuYWN0aXZlRXZlbnQgPSBudWxsO1xuICAgICAgICBzLm5leHRFdmVudFRpbWVyID0gdGhpcy5nZXRTdGFnZSgpLmV2ZW50SW50ZXJ2YWxTZWM7XG4gICAgICAgIHRoaXMuc2V0QmFubmVyKCdDT05ESVRJT05TIFNUQUJJTElaRUQgXHUyMDE0IENIRUNLIFBSRVNTVVJFJywgJ25ldXRyYWwnLCAzLjApO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoIXMudHV0b3JpYWxBY3RpdmUgJiYgcy50b3RhbFlpZWxkID4gcy50YXJnZXRZaWVsZCAqIDAuMTQpIHtcbiAgICAgIHMubmV4dEV2ZW50VGltZXIgLT0gY2xhbXBlZER0O1xuICAgICAgaWYgKHMubmV4dEV2ZW50VGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnRyaWdnZXJNYWludGVuYW5jZUV2ZW50KCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ29tcHV0ZSBzYWxpbml0eSwgdGhyZXNob2xkLCBmbG93LCBmb3VsaW5nLCBlbmVyZ3lcbiAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoY2xhbXBlZER0KTtcblxuICAgIC8vIFR1dG9yaWFsIGdlbnRsZSBwYWNpbmcgJiBmb3VsaW5nIG5vdGljZVxuICAgIGlmICghcy50dXRvcmlhbEFjdGl2ZSAmJiAhdGhpcy5maXJzdEZvdWxpbmdTaG93biAmJiBzLm1lbWJyYW5lRm91bGluZyA+PSA0OCkge1xuICAgICAgdGhpcy5maXJzdEZvdWxpbmdTaG93biA9IHRydWU7XG4gICAgICB0aGlzLnNob3dQb3B1cCgnZmlyc3RfZm91bGluZycpO1xuICAgIH1cblxuICAgIC8vIENoZWNrIG9wdGltYWwgZW50cnkgY2hpbWVcbiAgICBjb25zdCBpc09wdGltYWxOb3cgPSBzLm9wZXJhdGluZ01vZGUgPT09ICdvcHRpbWFsJztcbiAgICBpZiAoaXNPcHRpbWFsTm93ICYmICF0aGlzLndhc09wdGltYWwpIHtcbiAgICAgIHMub3B0aW1hbEZsYXNoVGltZXIgPSAwLjk7XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdzZngnLCAnb3B0aW1hbCcpO1xuICAgICAgaWYgKCFzLnN0YXR1c0Jhbm5lcikge1xuICAgICAgICB0aGlzLnNldEJhbm5lcignT1BUSU1BTCBSRVZFUlNFIE9TTU9TSVMgWk9ORSEnLCAnb3B0aW1hbCcsIDIuNCk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMud2FzT3B0aW1hbCA9IGlzT3B0aW1hbE5vdztcblxuICAgIC8vIEFjY3VtdWxhdGUgeWllbGQsIGVuZXJneSwgc2NvcmUgKHBhdXNlIHlpZWxkIGNvbXBsZXRpb24gZHVyaW5nIHR1dG9yaWFsKVxuICAgIGlmICghcy5iYWNrd2FzaEFjdGl2ZSAmJiBzLnB1cmVXYXRlckZsb3cgPiAwKSB7XG4gICAgICBjb25zdCBwcm9kdWNlZE0zID0gKHMucHVyZVdhdGVyRmxvdyAvIDIwKSAqIGNsYW1wZWREdDsgLy8gU2NhbGVkIGZvciBmdW4gNDUtNzVzIHNoaWZ0c1xuICAgICAgaWYgKCFzLnR1dG9yaWFsQWN0aXZlIHx8IHMudG90YWxZaWVsZCA8IHMudGFyZ2V0WWllbGQgKiAwLjE1KSB7XG4gICAgICAgIHMudG90YWxZaWVsZCA9IE1hdGgubWluKHMudGFyZ2V0WWllbGQsIHMudG90YWxZaWVsZCArIHByb2R1Y2VkTTMpO1xuICAgICAgfVxuICAgICAgY29uc3QgZW5lcmd5U3BlbnQgPSBwcm9kdWNlZE0zICogcy5lbmVyZ3lQZXJNMztcbiAgICAgIHMudG90YWxFbmVyZ3lLd2ggKz0gZW5lcmd5U3BlbnQ7XG4gICAgICBpZiAocy50b3RhbFlpZWxkID4gMC4yKSB7XG4gICAgICAgIHMuYXZnRW5lcmd5UGVyTTMgPSBzLnRvdGFsRW5lcmd5S3doIC8gcy50b3RhbFlpZWxkO1xuICAgICAgfVxuXG4gICAgICBpZiAoaXNPcHRpbWFsTm93KSB7XG4gICAgICAgIHMub3B0aW1hbFRpbWVTZWMgKz0gY2xhbXBlZER0O1xuICAgICAgICBzLm9wdGltYWxTdHJlYWtTZWMgKz0gY2xhbXBlZER0O1xuICAgICAgICBjb25zdCBlZmZpY2llbmN5TXVsdCA9IHMuZXJ4RW5hYmxlZCA/IDEuNDUgOiAxLjA7XG4gICAgICAgIHMuc2NvcmUgKz0gcHJvZHVjZWRNMyAqIDEyICogZWZmaWNpZW5jeU11bHQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzLm9wdGltYWxTdHJlYWtTZWMgPSAwO1xuICAgICAgICBzLnNjb3JlICs9IHByb2R1Y2VkTTMgKiA1O1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBzLm9wdGltYWxTdHJlYWtTZWMgPSAwO1xuICAgIH1cblxuICAgIC8vIENoZWNrIHN0YWdlIGNvbXBsZXRpb25cbiAgICBpZiAoIXMudHV0b3JpYWxBY3RpdmUgJiYgcy50b3RhbFlpZWxkID49IHMudGFyZ2V0WWllbGQpIHtcbiAgICAgIHRoaXMuY29tcGxldGVTdGFnZSgpO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlTWVjaGFuaWNhbFZpc3VhbHMoY2xhbXBlZER0KTtcbiAgICB0aGlzLnVwZGF0ZVBhcnRpY2xlcyhjbGFtcGVkRHQpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWNvbXB1dGVNZXRyaWNzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBjb25zdCBzdGFnZSA9IHRoaXMuZ2V0U3RhZ2UoKTtcblxuICAgIC8vIEZlZWQgc2FsaW5pdHkgd2l0aCBzbW9vdGggdGlkYWwgZHJpZnQgKyBhbnkgc2FsaW5pdHkgc3Bpa2VcbiAgICBjb25zdCBuYXR1cmFsRHJpZnQgPSBNYXRoLnNpbih0aGlzLnRpbWUgKiAwLjM1KSAqIDAuNjtcbiAgICBjb25zdCBzcGlrZSA9IHMuYWN0aXZlRXZlbnQgPyBzLmFjdGl2ZUV2ZW50LnNhbGluaXR5RGVsdGEgOiAwO1xuICAgIHMuZmVlZFNhbGluaXR5ID0gTWF0aC5tYXgoNSwgTWF0aC5yb3VuZCgoc3RhZ2UuYmFzZVNhbGluaXR5ICsgc3Bpa2UgKyBuYXR1cmFsRHJpZnQpICogMTApIC8gMTApO1xuXG4gICAgLy8gQmFzZSBvc21vdGljIHByZXNzdXJlICYgZm91bGluZyByZXNpc3RhbmNlXG4gICAgcy5vc21vdGljVGhyZXNob2xkID0gdGhpcy5jYWxjQmFzZU9zbW90aWMocy5mZWVkU2FsaW5pdHkpO1xuICAgIHMuZWZmZWN0aXZlVGhyZXNob2xkID0gTWF0aC5yb3VuZCgocy5vc21vdGljVGhyZXNob2xkICsgcy5tZW1icmFuZUZvdWxpbmcgKiAwLjE2KSAqIDEwKSAvIDEwO1xuICAgIHMubmV0RHJpdmluZ1ByZXNzdXJlID0gTWF0aC5yb3VuZCgocy5wdW1wUHJlc3N1cmUgLSBzLmVmZmVjdGl2ZVRocmVzaG9sZCkgKiAxMCkgLyAxMDtcblxuICAgIC8vIEZvdWxpbmcgYWNjdW11bGF0aW9uIChub3QgZHVyaW5nIHR1dG9yaWFsIHN0ZXBzIDAuLjMgb3IgYmFja3dhc2gpXG4gICAgaWYgKGR0ID4gMCAmJiAhcy5iYWNrd2FzaEFjdGl2ZSAmJiAoIXMudHV0b3JpYWxBY3RpdmUgfHwgcy50dXRvcmlhbFN0ZXBJbmRleCA+PSA0KSkge1xuICAgICAgY29uc3QgZmxvd0ZhY3RvciA9IHMuZmVlZFZhbHZlIC8gMTAwO1xuICAgICAgY29uc3Qgb3ZlclByZXNzUGVuYWx0eSA9IHMubmV0RHJpdmluZ1ByZXNzdXJlID4gMjIgPyAxLjg1IDogMS4wO1xuICAgICAgY29uc3Qgc2FsaW5pdHlGYWN0b3IgPSAwLjcgKyBzLmZlZWRTYWxpbml0eSAvIDQwO1xuICAgICAgaWYgKHMucHVtcFByZXNzdXJlID4gNCAmJiBmbG93RmFjdG9yID4gMC4wNSkge1xuICAgICAgICBzLm1lbWJyYW5lRm91bGluZyA9IE1hdGgubWluKFxuICAgICAgICAgIDEwMCxcbiAgICAgICAgICBzLm1lbWJyYW5lRm91bGluZyArIHN0YWdlLmZvdWxpbmdSYXRlICogZmxvd0ZhY3RvciAqIG92ZXJQcmVzc1BlbmFsdHkgKiBzYWxpbml0eUZhY3RvciAqIGR0LFxuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE9wZXJhdGluZyBtb2RlICYgcHVyZSB3YXRlciBmbG93XG4gICAgY29uc3QgdmFsdmVGYWN0b3IgPSBzLmZlZWRWYWx2ZSAvIDEwMDtcbiAgICBjb25zdCBmb3VsaW5nVHJhbnNtaXNzaW9uID0gTWF0aC5tYXgoMC4xOCwgMSAtIChzLm1lbWJyYW5lRm91bGluZyAvIDEwMCkgKiAwLjcyKTtcblxuICAgIGlmIChzLmJhY2t3YXNoQWN0aXZlKSB7XG4gICAgICBzLm9wZXJhdGluZ01vZGUgPSAnYmFja3dhc2gnO1xuICAgICAgcy5wdXJlV2F0ZXJGbG93ID0gMDtcbiAgICAgIHMuZW5lcmd5UGVyTTMgPSAwO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzLmZlZWRWYWx2ZSA8IDUpIHtcbiAgICAgIHMub3BlcmF0aW5nTW9kZSA9ICdpZGxlJztcbiAgICAgIHMucHVyZVdhdGVyRmxvdyA9IDA7XG4gICAgICBzLmVuZXJneVBlck0zID0gMDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAocy5uZXREcml2aW5nUHJlc3N1cmUgPCAtMC41KSB7XG4gICAgICBzLm9wZXJhdGluZ01vZGUgPSAnbmF0dXJhbF9vc21vc2lzJztcbiAgICAgIHMucHVyZVdhdGVyRmxvdyA9IDA7XG4gICAgICBzLmVuZXJneVBlck0zID0gMDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBSZXZlcnNlIG9zbW9zaXMgYWN0aXZlIVxuICAgIGNvbnN0IGRyaXZpbmcgPSBNYXRoLm1heCgwLCBzLm5ldERyaXZpbmdQcmVzc3VyZSk7XG4gICAgY29uc3QgcmF3RmxvdyA9IGRyaXZpbmcgKiAyLjQgKiB2YWx2ZUZhY3RvciAqIGZvdWxpbmdUcmFuc21pc3Npb247XG4gICAgcy5wdXJlV2F0ZXJGbG93ID0gTWF0aC5yb3VuZChNYXRoLm1pbig3MiwgcmF3RmxvdykgKiAxMCkgLyAxMDtcblxuICAgIC8vIFNwZWNpZmljIEVuZXJneSBDb25zdW1wdGlvbiAoa1doL21cdTAwQjMpXG4gICAgLy8gUmVhbGlzdGljIFJPOiBwcm9wb3J0aW9uYWwgdG8gUHVtcCBQcmVzc3VyZSwgaGVhdmlseSByZWR1Y2VkIGJ5IEVSWCAofjQyJSByZWNvdmVyeSksXG4gICAgLy8gd29yc2VuZWQgYnkgZm91bGluZywgbG93IHZhbHZlIG9wZW5pbmcsIG9yIG92ZXItcHJlc3N1cml6aW5nLlxuICAgIGNvbnN0IGVyeEZhY3RvciA9IHMuZXJ4RW5hYmxlZCA/IDAuNTggOiAxLjA7XG4gICAgY29uc3QgZm91bGluZ1BlbmFsdHkgPSAxICsgKHMubWVtYnJhbmVGb3VsaW5nIC8gMTAwKSAqIDAuNjU7XG4gICAgY29uc3Qgb3ZlclByZXNzV2FzdGUgPSBkcml2aW5nID4gMjIgPyAxICsgKGRyaXZpbmcgLSAyMikgKiAwLjAzMiA6IDEuMDtcbiAgICBjb25zdCBsb3dGbG93T3ZlcmhlYWQgPSBzLnB1cmVXYXRlckZsb3cgPCAxMCA/IDEuMzUgOiAxLjA7XG4gICAgY29uc3QgYmFzZUt3aCA9ICgwLjk1ICsgcy5wdW1wUHJlc3N1cmUgKiAwLjA5NSkgKiBlcnhGYWN0b3IgKiBmb3VsaW5nUGVuYWx0eSAqIG92ZXJQcmVzc1dhc3RlICogbG93Rmxvd092ZXJoZWFkO1xuICAgIHMuZW5lcmd5UGVyTTMgPSBNYXRoLnJvdW5kKE1hdGgubWF4KDEuMiwgTWF0aC5taW4oMTQuNSwgYmFzZUt3aCkpICogMTAwKSAvIDEwMDtcblxuICAgIGlmIChzLm1lbWJyYW5lRm91bGluZyA+PSA3NSkge1xuICAgICAgcy5vcGVyYXRpbmdNb2RlID0gJ2ZvdWxlZCc7XG4gICAgfSBlbHNlIGlmIChkcml2aW5nID49IDcgJiYgZHJpdmluZyA8PSAyMiAmJiBzLmZlZWRWYWx2ZSA+PSA0NSAmJiBzLm1lbWJyYW5lRm91bGluZyA8IDYwKSB7XG4gICAgICBzLm9wZXJhdGluZ01vZGUgPSAnb3B0aW1hbCc7XG4gICAgfSBlbHNlIGlmIChkcml2aW5nID4gMjIpIHtcbiAgICAgIHMub3BlcmF0aW5nTW9kZSA9ICdvdmVyX3ByZXNzdXJlJztcbiAgICB9IGVsc2Uge1xuICAgICAgcy5vcGVyYXRpbmdNb2RlID0gJ3N1Yl9vcHRpbWFsJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlU3RhZ2UoKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgY29uc3Qgc3RhZ2UgPSB0aGlzLmdldFN0YWdlKCk7XG4gICAgcy5zY3JlZW4gPSAnc3RhZ2VfY29tcGxldGUnO1xuICAgIHMuYWN0aXZlRXZlbnQgPSBudWxsO1xuXG4gICAgLy8gRWZmaWNpZW5jeSBib251c1xuICAgIGNvbnN0IGVuZXJneUJvbnVzID0gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZCgoc3RhZ2UudGFyZ2V0RW5lcmd5S3doICsgMS44IC0gcy5hdmdFbmVyZ3lQZXJNMykgKiAxNDApKTtcbiAgICBzLnNjb3JlID0gTWF0aC5yb3VuZChzLnNjb3JlICsgZW5lcmd5Qm9udXMgKyAyMDApO1xuICAgIHMuYmVzdFNjb3JlID0gTWF0aC5tYXgocy5iZXN0U2NvcmUsIHMuc2NvcmUpO1xuXG4gICAgY29uc3QgcHJldkJlc3RFbmVyZ3kgPSBzLmJlc3RFbmVyZ3lCeVN0YWdlW3Muc3RhZ2VJbmRleF07XG4gICAgaWYgKCFwcmV2QmVzdEVuZXJneSB8fCBzLmF2Z0VuZXJneVBlck0zIDwgcHJldkJlc3RFbmVyZ3kpIHtcbiAgICAgIHMuYmVzdEVuZXJneUJ5U3RhZ2Vbcy5zdGFnZUluZGV4XSA9IE1hdGgucm91bmQocy5hdmdFbmVyZ3lQZXJNMyAqIDEwMCkgLyAxMDA7XG4gICAgfVxuXG4gICAgaWYgKHMuc3RhZ2VJbmRleCArIDEgPCBTVEFHRVMubGVuZ3RoICYmIHMudW5sb2NrZWRTdGFnZSA8IHMuc3RhZ2VJbmRleCArIDEpIHtcbiAgICAgIHMudW5sb2NrZWRTdGFnZSA9IHMuc3RhZ2VJbmRleCArIDE7XG4gICAgfVxuXG4gICAgdGhpcy5ldmVudHMuZW1pdCgnc2Z4JywgJ2NvbXBsZXRlJyk7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgnc3RhZ2VDb21wbGV0ZScsIHMuc3RhZ2VJbmRleCk7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgnc2F2ZU5lZWRlZCcpO1xuICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIGdldEdyYWRlKCk6IHsgbGV0dGVyOiBzdHJpbmc7IGxhYmVsOiBzdHJpbmc7IGNvbG9yOiBzdHJpbmcgfSB7XG4gICAgY29uc3Qgc3RhZ2UgPSB0aGlzLmdldFN0YWdlKCk7XG4gICAgY29uc3QgYXZnID0gdGhpcy5zdGF0ZS5hdmdFbmVyZ3lQZXJNMztcbiAgICBpZiAoYXZnIDw9IHN0YWdlLnRhcmdldEVuZXJneUt3aCArIDAuMzUpIHtcbiAgICAgIHJldHVybiB7IGxldHRlcjogJ0ErJywgbGFiZWw6ICdFY28tTWFzdGVyIEVuZ2luZWVyJywgY29sb3I6ICcjNGFkZTgwJyB9O1xuICAgIH1cbiAgICBpZiAoYXZnIDw9IHN0YWdlLnRhcmdldEVuZXJneUt3aCArIDEuMSkge1xuICAgICAgcmV0dXJuIHsgbGV0dGVyOiAnQScsIGxhYmVsOiAnSGlnaC1FZmZpY2llbmN5IFBsYW50JywgY29sb3I6ICcjMzhiZGY4JyB9O1xuICAgIH1cbiAgICBpZiAoYXZnIDw9IHN0YWdlLnRhcmdldEVuZXJneUt3aCArIDIuMCkge1xuICAgICAgcmV0dXJuIHsgbGV0dGVyOiAnQicsIGxhYmVsOiAnU29saWQgT3BlcmF0aW9uJywgY29sb3I6ICcjZmJiZjI0JyB9O1xuICAgIH1cbiAgICByZXR1cm4geyBsZXR0ZXI6ICdDJywgbGFiZWw6ICdFbmVyZ3kgSGVhdnkgXHUyMDE0IFRyeSBFUlghJywgY29sb3I6ICcjZmI5MjNjJyB9O1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNZWNoYW5pY2FsVmlzdWFscyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgY29uc3QgcHVtcFNwZWVkID0gcy5mZWVkVmFsdmUgPiAyID8gKHMucHVtcFByZXNzdXJlIC8gMjUpICogNi41IDogMC4yO1xuICAgIHRoaXMucHVtcEFuZ2xlID0gKHRoaXMucHVtcEFuZ2xlICsgcHVtcFNwZWVkICogZHQpICUgKE1hdGguUEkgKiAyKTtcblxuICAgIGNvbnN0IGVyeFNwZWVkID0gcy5lcnhFbmFibGVkICYmIHMuZmVlZFZhbHZlID4gNSAmJiBzLnB1bXBQcmVzc3VyZSA+IDUgPyAocy5wdW1wUHJlc3N1cmUgLyAyOCkgKiA3LjUgOiAwO1xuICAgIHRoaXMuZXJ4QW5nbGUgPSAodGhpcy5lcnhBbmdsZSArIGVyeFNwZWVkICogZHQpICUgKE1hdGguUEkgKiAyKTtcblxuICAgIGNvbnN0IHRhcmdldFZhbHZlQW5nbGUgPSAocy5mZWVkVmFsdmUgLyAxMDApICogTWF0aC5QSSAqIDEuNTtcbiAgICB0aGlzLnZhbHZlQW5nbGUgKz0gKHRhcmdldFZhbHZlQW5nbGUgLSB0aGlzLnZhbHZlQW5nbGUpICogTWF0aC5taW4oMSwgZHQgKiAxMCk7XG4gIH1cblxuICBwcml2YXRlIGluaXRQYXJ0aWNsZXMoKTogdm9pZCB7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICAvLyBJbnRha2UgcGlwZSBwYXJ0aWNsZXMgKHg6IDExNS4uMzkwLCB5OiAyNDUuLjI3NSlcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM0OyBpKyspIHtcbiAgICAgIGNvbnN0IGlzU2FsdCA9IGkgJSAzID09PSAwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IDExNSArIHRoaXMucmFuZCgpICogMjc1LFxuICAgICAgICB5OiAyNTIgKyAodGhpcy5yYW5kKCkgLSAwLjUpICogMTgsXG4gICAgICAgIHZ4OiAwLFxuICAgICAgICB2eTogMCxcbiAgICAgICAga2luZDogaXNTYWx0ID8gJ3NhbHQnIDogJ3dhdGVyJyxcbiAgICAgICAgcmVnaW9uOiAnaW50YWtlJyxcbiAgICAgICAgcGhhc2U6IHRoaXMucmFuZCgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHJhZGl1czogaXNTYWx0ID8gMy44IDogMy4yLFxuICAgICAgfSk7XG4gICAgfVxuICAgIC8vIEZlZWQgY2hhbWJlciAoc2FsdHkgbGVmdCBzaWRlIG9mIG1lbWJyYW5lOiB4OiA0MDguLjUxNiwgeTogMTg1Li4zMzUpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2NDsgaSsrKSB7XG4gICAgICBjb25zdCBpc1NhbHQgPSBpICUgMiA9PT0gMDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiA0MTIgKyB0aGlzLnJhbmQoKSAqIDEwMixcbiAgICAgICAgeTogMTkwICsgdGhpcy5yYW5kKCkgKiAxNDAsXG4gICAgICAgIHZ4OiAwLFxuICAgICAgICB2eTogMCxcbiAgICAgICAga2luZDogaXNTYWx0ID8gJ3NhbHQnIDogJ3dhdGVyJyxcbiAgICAgICAgcmVnaW9uOiAnZmVlZF9jaGFtYmVyJyxcbiAgICAgICAgcGhhc2U6IHRoaXMucmFuZCgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHJhZGl1czogaXNTYWx0ID8gNC4yIDogMy40LFxuICAgICAgfSk7XG4gICAgfVxuICAgIC8vIFBlcm1lYXRlIGNoYW1iZXIgKGNsZWFuIHJpZ2h0IHNpZGUgb2YgbWVtYnJhbmU6IHg6IDUzNC4uNjQyLCB5OiAxODUuLjMzNSlcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQyOyBpKyspIHtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiA1MzYgKyB0aGlzLnJhbmQoKSAqIDEwNCxcbiAgICAgICAgeTogMTkwICsgdGhpcy5yYW5kKCkgKiAxNDAsXG4gICAgICAgIHZ4OiAwLFxuICAgICAgICB2eTogMCxcbiAgICAgICAga2luZDogJ3dhdGVyJyxcbiAgICAgICAgcmVnaW9uOiAncGVybWVhdGVfY2hhbWJlcicsXG4gICAgICAgIHBoYXNlOiB0aGlzLnJhbmQoKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICByYWRpdXM6IDMuNCxcbiAgICAgIH0pO1xuICAgIH1cbiAgICAvLyBCcmluZSBsb29wIHBhcnRpY2xlcyAoYm90dG9tIHBhdGggZnJvbSB4OiA0NjAsIHk6IDM0NSAtPiBkb3duIDQzNSAtPiBsZWZ0IHRvIDI5MCAtPiByaWdodCB0byA2NTApXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzMDsgaSsrKSB7XG4gICAgICBjb25zdCBpc1NhbHQgPSBpICUgMiA9PT0gMDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiAzMTAgKyB0aGlzLnJhbmQoKSAqIDMyMCxcbiAgICAgICAgeTogNDMyICsgKHRoaXMucmFuZCgpIC0gMC41KSAqIDEyLFxuICAgICAgICB2eDogMCxcbiAgICAgICAgdnk6IDAsXG4gICAgICAgIGtpbmQ6IGlzU2FsdCA/ICdzYWx0JyA6ICd3YXRlcicsXG4gICAgICAgIHJlZ2lvbjogJ2JyaW5lX2xvb3AnLFxuICAgICAgICBwaGFzZTogdGhpcy5yYW5kKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgcmFkaXVzOiBpc1NhbHQgPyA0LjAgOiAzLjAsXG4gICAgICB9KTtcbiAgICB9XG4gICAgLy8gQ2xlYW4gb3V0bGV0IHBpcGUgKHg6IDY1MC4uNzg1LCB5OiAyNTIpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyMDsgaSsrKSB7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogNjU1ICsgdGhpcy5yYW5kKCkgKiAxMjUsXG4gICAgICAgIHk6IDI1MiArICh0aGlzLnJhbmQoKSAtIDAuNSkgKiAxNCxcbiAgICAgICAgdng6IDAsXG4gICAgICAgIHZ5OiAwLFxuICAgICAgICBraW5kOiAnd2F0ZXInLFxuICAgICAgICByZWdpb246ICdjbGVhbl9waXBlJyxcbiAgICAgICAgcGhhc2U6IHRoaXMucmFuZCgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHJhZGl1czogMy4zLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQYXJ0aWNsZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGNvbnN0IGZsb3dTcGVlZCA9IChzLmZlZWRWYWx2ZSAvIDEwMCkgKiAoMzUgKyBzLnB1bXBQcmVzc3VyZSAqIDIuMik7XG4gICAgY29uc3QgaXNPc21vc2lzID0gcy5vcGVyYXRpbmdNb2RlID09PSAnbmF0dXJhbF9vc21vc2lzJztcbiAgICBjb25zdCBpc0JhY2t3YXNoID0gcy5iYWNrd2FzaEFjdGl2ZTtcbiAgICBjb25zdCBpc1Byb2R1Y2luZyA9IHMucHVyZVdhdGVyRmxvdyA+IDAuNTtcblxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgcC5waGFzZSArPSBkdCAqIDQ7XG5cbiAgICAgIGlmIChwLnJlZ2lvbiA9PT0gJ2ludGFrZScpIHtcbiAgICAgICAgcC54ICs9IGZsb3dTcGVlZCAqIGR0O1xuICAgICAgICBwLnkgPSAyNTYgKyBNYXRoLnNpbihwLnBoYXNlICsgcC54ICogMC4wNCkgKiA3O1xuICAgICAgICBpZiAocC54ID4gMzk1KSBwLnggPSAxMTU7XG4gICAgICB9IGVsc2UgaWYgKHAucmVnaW9uID09PSAnZmVlZF9jaGFtYmVyJykge1xuICAgICAgICAvLyBTYWx0eSBzaWRlOiB4IGluIFs0MTIsIDUxOF1cbiAgICAgICAgY29uc3QgZHJpZnRYID0gaXNCYWNrd2FzaFxuICAgICAgICAgID8gLTU1XG4gICAgICAgICAgOiBpc09zbW9zaXNcbiAgICAgICAgICAgID8gLTIwXG4gICAgICAgICAgICA6IGlzUHJvZHVjaW5nXG4gICAgICAgICAgICAgID8gMjggKyBzLm5ldERyaXZpbmdQcmVzc3VyZSAqIDEuOVxuICAgICAgICAgICAgICA6IDg7XG4gICAgICAgIHAueCArPSAoZHJpZnRYICsgTWF0aC5jb3MocC5waGFzZSkgKiAxNCkgKiBkdDtcbiAgICAgICAgcC55ICs9IE1hdGguc2luKHAucGhhc2UgKiAxLjM1ICsgcC54ICogMC4wMykgKiAzOCAqIGR0O1xuXG4gICAgICAgIGlmIChwLnkgPCAxOTQpIHAueSA9IDE5NDtcbiAgICAgICAgaWYgKHAueSA+IDMyOCkgcC55ID0gMzI4O1xuXG4gICAgICAgIC8vIE1lbWJyYW5lIGludGVyYWN0aW9uIGF0IHggPSA1MTVcbiAgICAgICAgaWYgKHAueCA+PSA1MTUpIHtcbiAgICAgICAgICBpZiAocC5raW5kID09PSAnc2FsdCcpIHtcbiAgICAgICAgICAgIC8vIFNhbHQgaW9ucyBhcmUgQkxPQ0tFRCBieSB0aGUgc2VtaS1wZXJtZWFibGUgbWVtYnJhbmUgYW5kIHJlY2lyY3VsYXRlIVxuICAgICAgICAgICAgaWYgKHAueSA+IDMxMikge1xuICAgICAgICAgICAgICAvLyBFeGl0ZWQgZG93biB0byBicmluZTsgcmVzcGF3biBmcmVzaCBzYWx0IGlvbiBhdCBmZWVkIHBpcGUgaW5sZXRcbiAgICAgICAgICAgICAgcC54ID0gNDE0O1xuICAgICAgICAgICAgICBwLnkgPSAyMjAgKyB0aGlzLnJhbmQoKSAqIDcyO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgcC54ID0gNTA4IC0gdGhpcy5yYW5kKCkgKiA4O1xuICAgICAgICAgICAgICBwLnkgKz0gMTQgKiBkdDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGVsc2UgaWYgKGlzUHJvZHVjaW5nICYmICFpc0JhY2t3YXNoKSB7XG4gICAgICAgICAgICAvLyBQdXJlIHdhdGVyIHNxdWVlemVzIHRocm91Z2ggdGhlIG1lbWJyYW5lIVxuICAgICAgICAgICAgcC54ID0gNDE0ICsgdGhpcy5yYW5kKCkgKiAyMDtcbiAgICAgICAgICAgIHAueSA9IDE5OCArIHRoaXMucmFuZCgpICogMTI0O1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBwLnggPSA1MTQ7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmIChwLnggPCA0MTIpIHtcbiAgICAgICAgICBwLnggPSBpc0JhY2t3YXNoIHx8IGlzT3Ntb3NpcyA/IDUxMCA6IDQxMjtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChwLnJlZ2lvbiA9PT0gJ3Blcm1lYXRlX2NoYW1iZXInKSB7XG4gICAgICAgIC8vIENsZWFuIHNpZGU6IHggaW4gWzUzMiwgNjQyXVxuICAgICAgICBpZiAoaXNCYWNrd2FzaCkge1xuICAgICAgICAgIC8vIFN0cm9uZyBsZWZ0d2FyZCBmbHVzaCBhY3Jvc3MgbWVtYnJhbmVcbiAgICAgICAgICBwLnggLT0gOTUgKiBkdDtcbiAgICAgICAgICBpZiAocC54IDwgNTMwKSBwLnggPSA2NDA7XG4gICAgICAgIH0gZWxzZSBpZiAoaXNPc21vc2lzKSB7XG4gICAgICAgICAgLy8gTmF0dXJhbCBvc21vc2lzOiBmcmVzaCB3YXRlciBkcmlmdHMgTEVGVCB0b3dhcmQgdGhlIHNhbHR5IHNpZGUhXG4gICAgICAgICAgcC54IC09IDQ4ICogZHQ7XG4gICAgICAgICAgaWYgKHAueCA8IDUyOCkgcC54ID0gNjQwO1xuICAgICAgICB9IGVsc2UgaWYgKGlzUHJvZHVjaW5nKSB7XG4gICAgICAgICAgLy8gUmV2ZXJzZSBvc21vc2lzOiBwdXJlIHdhdGVyIGVtZXJnZXMgZnJvbSBtZW1icmFuZSBhbmQgZmxvd3MgUklHSFQgdG8gdGFuayFcbiAgICAgICAgICBwLnggKz0gKDM1ICsgcy5wdXJlV2F0ZXJGbG93ICogMS44KSAqIGR0O1xuICAgICAgICAgIGlmIChwLnggPiA2NDIpIHAueCA9IDUzMjtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBwLnggKz0gTWF0aC5jb3MocC5waGFzZSkgKiA4ICogZHQ7XG4gICAgICAgIH1cbiAgICAgICAgcC55ICs9IE1hdGguc2luKHAucGhhc2UgKiAxLjEpICogMTYgKiBkdDtcbiAgICAgICAgaWYgKHAueSA8IDE4OCkgcC55ID0gMTg4O1xuICAgICAgICBpZiAocC55ID4gMzMyKSBwLnkgPSAzMzI7XG4gICAgICB9IGVsc2UgaWYgKHAucmVnaW9uID09PSAnYnJpbmVfbG9vcCcpIHtcbiAgICAgICAgLy8gQnJpbmUgZmxvd3Mgb3V0IGZyb20gYm90dG9tIG9mIGZlZWQgY2hhbWJlciB0aHJvdWdoIEVSWCByb3RvclxuICAgICAgICBjb25zdCBicmluZVNwZWVkID0gcy5mZWVkVmFsdmUgPiA1ID8gMzUgKyBzLnB1bXBQcmVzc3VyZSAqIDEuNiA6IDA7XG4gICAgICAgIHAueCArPSBicmluZVNwZWVkICogZHQ7XG4gICAgICAgIHAueSA9IDQzMiArIE1hdGguc2luKHAucGhhc2UgKyBwLnggKiAwLjA1KSAqIDU7XG4gICAgICAgIGlmIChwLnggPiA2NjUpIHAueCA9IDM0NTtcbiAgICAgIH0gZWxzZSBpZiAocC5yZWdpb24gPT09ICdjbGVhbl9waXBlJykge1xuICAgICAgICBpZiAoaXNCYWNrd2FzaCkge1xuICAgICAgICAgIHAueCAtPSA4NSAqIGR0O1xuICAgICAgICAgIGlmIChwLnggPCA2NTUpIHAueCA9IDc4MjtcbiAgICAgICAgfSBlbHNlIGlmIChpc09zbW9zaXMpIHtcbiAgICAgICAgICBwLnggLT0gMjggKiBkdDtcbiAgICAgICAgICBpZiAocC54IDwgNjU1KSBwLnggPSA3ODI7XG4gICAgICAgIH0gZWxzZSBpZiAoaXNQcm9kdWNpbmcpIHtcbiAgICAgICAgICBwLnggKz0gKDQ1ICsgcy5wdXJlV2F0ZXJGbG93ICogMi4xKSAqIGR0O1xuICAgICAgICAgIGlmIChwLnggPiA3ODIpIHAueCA9IDY1NTtcbiAgICAgICAgfVxuICAgICAgICBwLnkgPSAyNTYgKyBNYXRoLnNpbihwLnBoYXNlICsgcC54ICogMC4wNikgKiA1O1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi9jb250ZW50JztcbmltcG9ydCB7IFNDSEVNQVRJQ19ILCBTQ0hFTUFUSUNfVywgdHlwZSBEZXNhbGluYXRpb25TaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcblxuaW50ZXJmYWNlIEZsb2F0aW5nTGFiZWwge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdGV4dDogc3RyaW5nO1xuICBjb2xvcjogc3RyaW5nO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTY2hlbWF0aWNIb3RzcG90IHtcbiAgaWQ6ICd2YWx2ZScgfCAncHVtcCcgfCAnbWVtYnJhbmUnIHwgJ2VyeCc7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNvbnN0IEhPVFNQT1RTOiBTY2hlbWF0aWNIb3RzcG90W10gPSBbXG4gIHsgaWQ6ICd2YWx2ZScsIHg6IDE2NSwgeTogMjA1LCB3OiA5MiwgaDogMTA1IH0sXG4gIHsgaWQ6ICdwdW1wJywgeDogMjc4LCB5OiAxOTIsIHc6IDEwNiwgaDogMTI4IH0sXG4gIHsgaWQ6ICdtZW1icmFuZScsIHg6IDQwMCwgeTogMTcwLCB3OiAyNTIsIGg6IDE4NSB9LFxuICB7IGlkOiAnZXJ4JywgeDogNDU1LCB5OiAzODYsIHc6IDE0MCwgaDogOTYgfSxcbl07XG5cbmV4cG9ydCBjbGFzcyBTY2hlbWF0aWNSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBzaW06IERlc2FsaW5hdGlvblNpbXVsYXRpb247XG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ0xvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGZsb2F0aW5nTGFiZWxzOiBGbG9hdGluZ0xhYmVsW10gPSBbXTtcblxuICAvLyBUcmFuc2Zvcm0gY2FjaGUgZm9yIHBvaW50ZXIgaGl0LXRlc3RpbmdcbiAgcHJpdmF0ZSB2aWV3U2NhbGUgPSAxO1xuICBwcml2YXRlIHZpZXdPZmZzZXRYID0gMDtcbiAgcHJpdmF0ZSB2aWV3T2Zmc2V0WSA9IDA7XG4gIHByaXZhdGUgY3NzVyA9IDEwMDA7XG4gIHByaXZhdGUgY3NzSCA9IDU0MDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBzaW06IERlc2FsaW5hdGlvblNpbXVsYXRpb24pIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCcyRCBjb250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5zaW0gPSBzaW07XG5cbiAgICBjb25zdCBpbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICBpbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iZ0ltZyA9IGltZztcbiAgICAgIHRoaXMuYmdMb2FkZWQgPSB0cnVlO1xuICAgIH07XG4gICAgaW1nLnNyYyA9ICdhc3NldHMvYmdfbGFiLnBuZyc7XG5cbiAgICBzaW0uZXZlbnRzLm9uKCdmbG9hdGluZ1RleHQnLCAoeCwgeSwgdGV4dCwgY29sb3IpID0+IHtcbiAgICAgIHRoaXMuZmxvYXRpbmdMYWJlbHMucHVzaCh7IHgsIHksIHRleHQsIGNvbG9yLCBsaWZlOiAxLjgsIG1heExpZmU6IDEuOCB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGlmIChyZWN0LndpZHRoIDwgMTAgfHwgcmVjdC5oZWlnaHQgPCAxMCkgcmV0dXJuO1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMuY3NzVyA9IHJlY3Qud2lkdGg7XG4gICAgdGhpcy5jc3NIID0gcmVjdC5oZWlnaHQ7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHJlY3Qud2lkdGggKiBkcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQocmVjdC5oZWlnaHQgKiBkcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG5cbiAgICAvLyBGaXQgMTAwMHg1NDAgc2NoZW1hdGljIGNsZWFubHkgaW5zaWRlIGNhbnZhcyB3aXRoIGdlbmVyb3VzIHBhZGRpbmdcbiAgICBjb25zdCBwYWRYID0gMTI7XG4gICAgY29uc3QgcGFkWSA9IDEwO1xuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDEwMCwgdGhpcy5jc3NXIC0gcGFkWCAqIDIpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDEwMCwgdGhpcy5jc3NIIC0gcGFkWSAqIDIpO1xuICAgIHRoaXMudmlld1NjYWxlID0gTWF0aC5taW4oYXZhaWxXIC8gU0NIRU1BVElDX1csIGF2YWlsSCAvIFNDSEVNQVRJQ19IKTtcbiAgICB0aGlzLnZpZXdPZmZzZXRYID0gKHRoaXMuY3NzVyAtIFNDSEVNQVRJQ19XICogdGhpcy52aWV3U2NhbGUpICogMC41O1xuICAgIHRoaXMudmlld09mZnNldFkgPSAodGhpcy5jc3NIIC0gU0NIRU1BVElDX0ggKiB0aGlzLnZpZXdTY2FsZSkgKiAwLjU7XG4gIH1cblxuICBwdWJsaWMgaGl0VGVzdChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IFNjaGVtYXRpY0hvdHNwb3RbJ2lkJ10gfCBudWxsIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgbHggPSAoY2xpZW50WCAtIHJlY3QubGVmdCAtIHRoaXMudmlld09mZnNldFgpIC8gdGhpcy52aWV3U2NhbGU7XG4gICAgY29uc3QgbHkgPSAoY2xpZW50WSAtIHJlY3QudG9wIC0gdGhpcy52aWV3T2Zmc2V0WSkgLyB0aGlzLnZpZXdTY2FsZTtcbiAgICBmb3IgKGNvbnN0IGggb2YgSE9UU1BPVFMpIHtcbiAgICAgIGlmIChseCA+PSBoLnggJiYgbHggPD0gaC54ICsgaC53ICYmIGx5ID49IGgueSAmJiBseSA8PSBoLnkgKyBoLmgpIHtcbiAgICAgICAgcmV0dXJuIGguaWQ7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgdyA9IHRoaXMuY3NzVztcbiAgICBjb25zdCBoID0gdGhpcy5jc3NIO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBmaWxsICsgYmx1ZXByaW50IHJhc3RlciB0ZXh0dXJlXG4gICAgY29uc3QgYmdHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIGgpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwNzEzMjEnKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAuNTUsICcjMGIxZTM0Jyk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzA3MTExZScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiZ0dyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgaWYgKHRoaXMuYmdMb2FkZWQgJiYgdGhpcy5iZ0ltZykge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMjg7XG4gICAgICAvLyBDb3ZlciBjYW52YXMgd2hpbGUgcHJlc2VydmluZyBhc3BlY3QgcmF0aW9cbiAgICAgIGNvbnN0IGltZ0FzcGVjdCA9IHRoaXMuYmdJbWcud2lkdGggLyB0aGlzLmJnSW1nLmhlaWdodDtcbiAgICAgIGNvbnN0IGNhbnZhc0FzcGVjdCA9IHcgLyBoO1xuICAgICAgbGV0IGRyYXdXID0gdztcbiAgICAgIGxldCBkcmF3SCA9IGg7XG4gICAgICBsZXQgZHJhd1ggPSAwO1xuICAgICAgbGV0IGRyYXdZID0gMDtcbiAgICAgIGlmIChjYW52YXNBc3BlY3QgPiBpbWdBc3BlY3QpIHtcbiAgICAgICAgZHJhd0ggPSB3IC8gaW1nQXNwZWN0O1xuICAgICAgICBkcmF3WSA9IChoIC0gZHJhd0gpICogMC41O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZHJhd1cgPSBoICogaW1nQXNwZWN0O1xuICAgICAgICBkcmF3WCA9ICh3IC0gZHJhd1cpICogMC41O1xuICAgICAgfVxuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1nLCBkcmF3WCwgZHJhd1ksIGRyYXdXLCBkcmF3SCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFRyYW5zZm9ybSBpbnRvIGxvZ2ljYWwgMTAwMHg1NDAgc2NoZW1hdGljIHNwYWNlXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKHRoaXMudmlld09mZnNldFgsIHRoaXMudmlld09mZnNldFkpO1xuICAgIGN0eC5zY2FsZSh0aGlzLnZpZXdTY2FsZSwgdGhpcy52aWV3U2NhbGUpO1xuXG4gICAgdGhpcy5kcmF3Qmx1ZXByaW50RnJhbWUoY3R4KTtcbiAgICB0aGlzLmRyYXdQaXBlcyhjdHgpO1xuICAgIHRoaXMuZHJhd1BhcnRpY2xlcyhjdHgsICdwaXBlcycpO1xuICAgIHRoaXMuZHJhd1NlYXdhdGVySW50YWtlKGN0eCk7XG4gICAgdGhpcy5kcmF3RmVlZFZhbHZlKGN0eCk7XG4gICAgdGhpcy5kcmF3SGlnaFByZXNzdXJlUHVtcChjdHgpO1xuICAgIHRoaXMuZHJhd01lbWJyYW5lQ2hhbWJlcihjdHgpO1xuICAgIHRoaXMuZHJhd1BhcnRpY2xlcyhjdHgsICdjaGFtYmVycycpO1xuICAgIHRoaXMuZHJhd0JhbGFuY2VGdWxjcnVtKGN0eCk7XG4gICAgdGhpcy5kcmF3RW5lcmd5UmVjb3ZlcnlVbml0KGN0eCk7XG4gICAgdGhpcy5kcmF3Q2xlYW5XYXRlclRhbmsoY3R4KTtcbiAgICB0aGlzLmRyYXdGbG93SW5kaWNhdG9ycyhjdHgpO1xuICAgIHRoaXMuZHJhd1R1dG9yaWFsU3BvdGxpZ2h0KGN0eCk7XG4gICAgdGhpcy5kcmF3RmxvYXRpbmdMYWJlbHMoY3R4LCBkdCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Qmx1ZXByaW50RnJhbWUoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICAvLyBTdWJ0bGUgc2NoZW1hdGljIGdyaWQgaW5zaWRlIGxvZ2ljYWwgYXJlYVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxOTcsIDI1NSwgMC4wNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBmb3IgKGxldCB4ID0gMjA7IHggPCBTQ0hFTUFUSUNfVzsgeCArPSA0MCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4LCAxMik7XG4gICAgICBjdHgubGluZVRvKHgsIFNDSEVNQVRJQ19IIC0gMTIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gMjA7IHkgPCBTQ0hFTUFUSUNfSDsgeSArPSA0MCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygxMiwgeSk7XG4gICAgICBjdHgubGluZVRvKFNDSEVNQVRJQ19XIC0gMTIsIHkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBjb3JuZXIgYnJhY2tldHNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE5NywgMjU1LCAwLjIyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjb25zdCBjb3JuZXJzOiBbbnVtYmVyLCBudW1iZXIsIG51bWJlciwgbnVtYmVyXVtdID0gW1xuICAgICAgWzE0LCAxNCwgMSwgMV0sXG4gICAgICBbU0NIRU1BVElDX1cgLSAxNCwgMTQsIC0xLCAxXSxcbiAgICAgIFsxNCwgU0NIRU1BVElDX0ggLSAxNCwgMSwgLTFdLFxuICAgICAgW1NDSEVNQVRJQ19XIC0gMTQsIFNDSEVNQVRJQ19IIC0gMTQsIC0xLCAtMV0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IFtjeCwgY3ksIGR4LCBkeV0gb2YgY29ybmVycykge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjeCwgY3kgKyBkeSAqIDE4KTtcbiAgICAgIGN0eC5saW5lVG8oY3gsIGN5KTtcbiAgICAgIGN0eC5saW5lVG8oY3ggKyBkeCAqIDE4LCBjeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQaXBlU2VnbWVudChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgeDI6IG51bWJlcixcbiAgICB5MjogbnVtYmVyLFxuICAgIHRoaWNrbmVzczogbnVtYmVyLFxuICAgIGZsdWlkQ29sb3I6IHN0cmluZyxcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcblxuICAgIC8vIE91dGVyIG1ldGFsbGljIHNpbHZlciBjYXNpbmdcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzk0YThiZSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IHRoaWNrbmVzcyArIDg7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeDEsIHkxKTtcbiAgICBjdHgubGluZVRvKHgyLCB5Mik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gSW5uZXIgZGFyayBnbGFzcyB3YWxsXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMwZDIyMzgnO1xuICAgIGN0eC5saW5lV2lkdGggPSB0aGlja25lc3MgKyAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgxLCB5MSk7XG4gICAgY3R4LmxpbmVUbyh4MiwgeTIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEZsdWlkIGZpbGxcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBmbHVpZENvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSB0aGlja25lc3MgLSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgxLCB5MSk7XG4gICAgY3R4LmxpbmVUbyh4MiwgeTIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENyaXNwIHNwZWN1bGFyIGdsYXNzIGhpZ2hsaWdodFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIyNCwgMjQyLCAyNTQsIDAuMjQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgxLCB5MSAtIHRoaWNrbmVzcyAqIDAuMjYpO1xuICAgIGN0eC5saW5lVG8oeDIsIHkyIC0gdGhpY2tuZXNzICogMC4yNik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQaXBlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnNpbS5zdGF0ZTtcbiAgICBjb25zdCBzYWx0eUNvbG9yID0gcy5mZWVkU2FsaW5pdHkgPiA0MCA/ICcjMGY2YThhJyA6ICcjMTY4NGE4JztcbiAgICBjb25zdCBjbGVhbkNvbG9yID0gcy5vcGVyYXRpbmdNb2RlID09PSAnb3B0aW1hbCcgPyAnIzM4YmRmOCcgOiAnIzI2OWZkNic7XG4gICAgY29uc3QgYnJpbmVDb2xvciA9ICcjMGM1MjZlJztcblxuICAgIC8vIE1haW4gaG9yaXpvbnRhbCBmZWVkIHBpcGU6IEludGFrZSAoMTEwKSAtPiBWYWx2ZSAoMjEwKSAtPiBQdW1wICgzMzApIC0+IE1lbWJyYW5lICg0MTApXG4gICAgdGhpcy5kcmF3UGlwZVNlZ21lbnQoY3R4LCAxMDgsIDI1NiwgNDA4LCAyNTYsIDIyLCBzYWx0eUNvbG9yKTtcblxuICAgIC8vIENsZWFuIHBlcm1lYXRlIHBpcGU6IE1lbWJyYW5lICg2NDIpIC0+IENsZWFuIFdhdGVyIFRhbmsgKDc4OClcbiAgICB0aGlzLmRyYXdQaXBlU2VnbWVudChjdHgsIDY0MiwgMjU2LCA3ODgsIDI1NiwgMjIsIGNsZWFuQ29sb3IpO1xuXG4gICAgLy8gQnJpbmUgY29uY2VudHJhdGUgb3V0bGV0IGRvd24gZnJvbSBmZWVkIHNpZGUgb2YgbWVtYnJhbmUgKDQ2MCwgMzQyKSAtPiAoNDYwLCA0MzIpIC0+IEVSWCAoNTI1LCA0MzIpIC0+IEJyaW5lIERyYWluICg2ODQsIDQzMilcbiAgICB0aGlzLmRyYXdQaXBlU2VnbWVudChjdHgsIDQ2MCwgMzM4LCA0NjAsIDQzMiwgMTgsIGJyaW5lQ29sb3IpO1xuICAgIHRoaXMuZHJhd1BpcGVTZWdtZW50KGN0eCwgNDYwLCA0MzIsIDY4NCwgNDMyLCAxOCwgYnJpbmVDb2xvcik7XG5cbiAgICAvLyBFbmVyZ3kgUmVjb3ZlcnkgZmVlZGJhY2sgY29uZHVpdDogRVJYICg0ODUsIDQzMikgLT4gbGVmdCB0byAoMzMwLCA0MzIpIC0+IHVwIHRvIFB1bXAgKDMzMCwgMzA0KVxuICAgIGNvbnN0IGVyeEFjdGl2ZSA9IHMuZXJ4RW5hYmxlZCAmJiBzLmZlZWRWYWx2ZSA+IDUgJiYgcy5wdW1wUHJlc3N1cmUgPiA1O1xuICAgIGNvbnN0IGVyeFBpcGVDb2xvciA9IGVyeEFjdGl2ZSA/ICcjMGVhNWU5JyA6ICcjMWUzMjQ4JztcbiAgICB0aGlzLmRyYXdQaXBlU2VnbWVudChjdHgsIDQ2MCwgNDMyLCAzMzAsIDQzMiwgMTQsIGVyeFBpcGVDb2xvcik7XG4gICAgdGhpcy5kcmF3UGlwZVNlZ21lbnQoY3R4LCAzMzAsIDQzMiwgMzMwLCAzMDQsIDE0LCBlcnhQaXBlQ29sb3IpO1xuXG4gICAgLy8gQW5pbWF0ZWQgZW5lcmd5IHJlY292ZXJ5IHB1bHNlcyBhbG9uZyB0aGUgcmV0dXJuIGxvb3Agd2hlbiBFUlggaXMgT05cbiAgICBpZiAoZXJ4QWN0aXZlKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY29uc3QgcHVsc2VPZmZzZXQgPSAodGhpcy5zaW0udGltZSAqIDExMCkgJSA0NDtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjN2RkM2ZjJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFsxMiwgMzJdKTtcbiAgICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IHB1bHNlT2Zmc2V0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyg0NTgsIDQzMik7XG4gICAgICBjdHgubGluZVRvKDMzMCwgNDMyKTtcbiAgICAgIGN0eC5saW5lVG8oMzMwLCAzMDgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBCcmluZSBvdXRsZXQgYXJyb3cgbGFiZWxcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHguZmlsbFRleHQoJ1x1MjVCNiBCUklORScsIDY5OCwgNDI4KTtcbiAgICBjdHguZmlsbFN0eWxlID0gcy5lcnhFbmFibGVkID8gJyM3ZGQzZmMnIDogJyNmYmJmMjQnO1xuICAgIGN0eC5mb250ID0gJzQwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsVGV4dChzLmVyeEVuYWJsZWQgPyAnTG93LVAgT3V0JyA6ICdIaWdoLVAgV2FzdGUnLCA2OTgsIDQ0Myk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NlYXdhdGVySW50YWtlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnN0YXRlO1xuICAgIGNvbnN0IHggPSAyMjtcbiAgICBjb25zdCB5ID0gMTc1O1xuICAgIGNvbnN0IHcgPSA5NjtcbiAgICBjb25zdCBoID0gMTY1O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBUYW5rIG91dGVyIHNpbHZlciBmcmFtZVxuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeCwgeSwgdywgaCwgMTApO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBjMjMzYSc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2NiZDVlMSc7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQW5pbWF0ZWQgc2Vhd2F0ZXIgd2F2ZSBmaWxsXG4gICAgY3R4LnNhdmUoKTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHggKyAzLCB5ICsgMywgdyAtIDYsIGggLSA2LCA3KTtcbiAgICBjdHguY2xpcCgpO1xuICAgIGNvbnN0IHdhdGVyVG9wID0geSArIDM0O1xuICAgIGNvbnN0IHdhdGVyR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCB3YXRlclRvcCwgMCwgeSArIGgpO1xuICAgIHdhdGVyR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMxZTg4YWQnKTtcbiAgICB3YXRlckdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMGI0YTY2Jyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHdhdGVyR3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4LCB5ICsgaCk7XG4gICAgZm9yIChsZXQgcHggPSB4OyBweCA8PSB4ICsgdzsgcHggKz0gOCkge1xuICAgICAgY29uc3Qgd3kgPSB3YXRlclRvcCArIE1hdGguc2luKHRoaXMuc2ltLnRpbWUgKiAyLjggKyBweCAqIDAuMDgpICogMy41O1xuICAgICAgY3R4LmxpbmVUbyhweCwgd3kpO1xuICAgIH1cbiAgICBjdHgubGluZVRvKHggKyB3LCB5ICsgaCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBTYWx0IGRvdHMgaW5zaWRlIGludGFrZVxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZiYmYyNCc7XG4gICAgY29uc3QgZG90Q291bnQgPSBNYXRoLm1pbigyNiwgTWF0aC5yb3VuZChzLmZlZWRTYWxpbml0eSAqIDAuNSkpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZG90Q291bnQ7IGkrKykge1xuICAgICAgY29uc3QgZHggPSB4ICsgMTIgKyAoKGkgKiAzMSArIE1hdGguZmxvb3IodGhpcy5zaW0udGltZSAqIDEyKSkgJSAodyAtIDI0KSk7XG4gICAgICBjb25zdCBkeSA9IHdhdGVyVG9wICsgMTQgKyAoKGkgKiAyMykgJSAoaCAtIDU2KSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGR4LCBkeSwgMi41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gVGl0bGUgJiBTYWxpbml0eSBwaWxsXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlOGYwJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KCdTRUFXQVRFUicsIHggKyB3IC8gMiwgeSAtIDIyKTtcbiAgICBjdHguZmlsbFRleHQoJ0lOVEFLRScsIHggKyB3IC8gMiwgeSAtIDgpO1xuXG4gICAgY29uc3Qgc3Bpa2VBY3RpdmUgPSBzLmFjdGl2ZUV2ZW50Py50eXBlID09PSAnc2FsaW5pdHlfc3Bpa2UnO1xuICAgIHRoaXMuZHJhd1JlYWRvdXRQaWxsKFxuICAgICAgY3R4LFxuICAgICAgeCArIHcgLyAyLFxuICAgICAgeSArIGggKyAyMixcbiAgICAgIGAke3MuZmVlZFNhbGluaXR5LnRvRml4ZWQoMSl9IGcvTGAsXG4gICAgICBzcGlrZUFjdGl2ZSA/ICcjZjU5ZTBiJyA6ICcjMzhiZGY4JyxcbiAgICAgIHNwaWtlQWN0aXZlLFxuICAgICk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhM2I4JztcbiAgICBjdHguZm9udCA9ICc2MDAgMTBweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHguZmlsbFRleHQoJ1NBTElOSVRZJywgeCArIHcgLyAyLCB5ICsgaCArIDQ0KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RmVlZFZhbHZlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnN0YXRlO1xuICAgIGNvbnN0IGN4ID0gMjEyO1xuICAgIGNvbnN0IGN5ID0gMjU2O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBQaXBlIGZsYW5nZSBjb2xsYXJzXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjY2JkNWUxJztcbiAgICBjdHguZmlsbFJlY3QoY3ggLSAyNCwgY3kgLSAxOSwgOCwgMzgpO1xuICAgIGN0eC5maWxsUmVjdChjeCArIDE2LCBjeSAtIDE5LCA4LCAzOCk7XG5cbiAgICAvLyBWYWx2ZSBib2R5XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMzM0ZTY4JztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2UyZThmMCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGN4IC0gMTgsIGN5IC0gMTYsIDM2LCAzMiwgNik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBTdGVtIGdvaW5nIHVwIHRvIGhhbmR3aGVlbFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgY3R4LmZpbGxSZWN0KGN4IC0gNCwgY3kgLSA0MiwgOCwgMjYpO1xuXG4gICAgLy8gUm90YXRpbmcgaGFuZHdoZWVsXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSAtIDQ0KTtcbiAgICBjdHgucm90YXRlKHRoaXMuc2ltLnZhbHZlQW5nbGUpO1xuICAgIGNvbnN0IHdoZWVsQ29sb3IgPSBzLmFjdGl2ZUV2ZW50Py50eXBlID09PSAndmFsdmVfZHJvcCcgPyAnI2Y1OWUwYicgOiAnIzM4YmRmOCc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gd2hlZWxDb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCAxNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICAvLyBTcG9rZXNcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKGkgKiBNYXRoLlBJKSAvIDI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgICAgY3R4LmxpbmVUbyhNYXRoLmNvcyhhKSAqIDE1LCBNYXRoLnNpbihhKSAqIDE1KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlOGYwJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCA0LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gTGFiZWwgJiAlIGJhZGdlXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlOGYwJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KCdGRUVEIFZBTFZFJywgY3gsIGN5IC0gNzIpO1xuXG4gICAgdGhpcy5kcmF3UmVhZG91dFBpbGwoXG4gICAgICBjdHgsXG4gICAgICBjeCxcbiAgICAgIGN5ICsgMzYsXG4gICAgICBgJHtzLmZlZWRWYWx2ZX0lYCxcbiAgICAgIHMuZmVlZFZhbHZlID49IDQ1ID8gJyMzOGJkZjgnIDogJyNmNTllMGInLFxuICAgICAgcy5hY3RpdmVFdmVudD8udHlwZSA9PT0gJ3ZhbHZlX2Ryb3AnLFxuICAgICk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0hpZ2hQcmVzc3VyZVB1bXAoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zaW0uc3RhdGU7XG4gICAgY29uc3QgY3ggPSAzMzA7XG4gICAgY29uc3QgY3kgPSAyNTY7XG4gICAgY29uc3QgciA9IDM0O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBHbG93IHJpbmcgaWYgb3B0aW1hbFxuICAgIGlmIChzLm9wZXJhdGluZ01vZGUgPT09ICdvcHRpbWFsJykge1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyMyMmM1NWUnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxODtcbiAgICB9IGVsc2UgaWYgKHMub3BlcmF0aW5nTW9kZSA9PT0gJ292ZXJfcHJlc3N1cmUnKSB7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAnI2Y1OWUwYic7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDE2O1xuICAgIH1cblxuICAgIC8vIE1ldGFsbGljIGJydXNoZWQgc2lsdmVyIHB1bXAgaG91c2luZ1xuICAgIGNvbnN0IGhvdXNpbmdHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGN4IC0gMTAsIGN5IC0gMTAsIDQsIGN4LCBjeSwgciArIDQpO1xuICAgIGhvdXNpbmdHcmFkLmFkZENvbG9yU3RvcCgwLCAnI2UyZThmMCcpO1xuICAgIGhvdXNpbmdHcmFkLmFkZENvbG9yU3RvcCgwLjU1LCAnIzk0YTNiOCcpO1xuICAgIGhvdXNpbmdHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzQ3NTU2OScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBob3VzaW5nR3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIHIgKyAzLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG5cbiAgICAvLyBJbm5lciB0dXJiaW5lIGNoYW1iZXJcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwYzIzM2EnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgciAtIDYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gU3Bpbm5pbmcgaW1wZWxsZXIgYmxhZGVzXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG4gICAgY3R4LnJvdGF0ZSh0aGlzLnNpbS5wdW1wQW5nbGUpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHMub3BlcmF0aW5nTW9kZSA9PT0gJ29wdGltYWwnID8gJyM0YWRlODAnIDogJyMzOGJkZjgnO1xuICAgIGN0eC5saW5lV2lkdGggPSA0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKGkgKiBNYXRoLlBJKSAvIDM7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oXG4gICAgICAgIE1hdGguY29zKGEgKyAwLjQpICogMTQsXG4gICAgICAgIE1hdGguc2luKGEgKyAwLjQpICogMTQsXG4gICAgICAgIE1hdGguY29zKGEpICogKHIgLSAxMCksXG4gICAgICAgIE1hdGguc2luKGEpICogKHIgLSAxMCksXG4gICAgICApO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHguZmlsbFN0eWxlID0gJyNlMmU4ZjAnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIDYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBBbmFsb2cgTWluaSBQcmVzc3VyZSBHYXVnZSBtb3VudGVkIG9uIHRvcCBvZiBwdW1wXG4gICAgY29uc3QgZ3ggPSBjeDtcbiAgICBjb25zdCBneSA9IGN5IC0gNjY7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzLm9wZXJhdGluZ01vZGUgPT09ICdvcHRpbWFsJyA/ICcjNGFkZTgwJyA6ICcjY2JkNWUxJztcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGd4LCBneSwgMjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFRocmVzaG9sZCBhcmMgb24gbWluaSBnYXVnZVxuICAgIGNvbnN0IHRocmVzaEFuZ2xlID0gTWF0aC5QSSAqIDAuNzUgKyAoTWF0aC5taW4oODAsIHMuZWZmZWN0aXZlVGhyZXNob2xkKSAvIDgwKSAqIE1hdGguUEkgKiAxLjU7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmNTllMGInO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGd4LCBneSwgMTYsIE1hdGguUEkgKiAwLjc1LCB0aHJlc2hBbmdsZSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gT3B0aW1hbCBncmVlbiBhcmNcbiAgICBjb25zdCBvcHRFbmRBbmdsZSA9IE1hdGguUEkgKiAwLjc1ICsgKE1hdGgubWluKDgwLCBzLmVmZmVjdGl2ZVRocmVzaG9sZCArIDIyKSAvIDgwKSAqIE1hdGguUEkgKiAxLjU7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMyMmM1NWUnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGd4LCBneSwgMTYsIHRocmVzaEFuZ2xlLCBvcHRFbmRBbmdsZSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTmVlZGxlXG4gICAgY29uc3QgbmVlZGxlQW5nbGUgPSBNYXRoLlBJICogMC43NSArIChNYXRoLm1pbig4MCwgcy5wdW1wUHJlc3N1cmUpIC8gODApICogTWF0aC5QSSAqIDEuNTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oZ3gsIGd5KTtcbiAgICBjdHgubGluZVRvKGd4ICsgTWF0aC5jb3MobmVlZGxlQW5nbGUpICogMTQsIGd5ICsgTWF0aC5zaW4obmVlZGxlQW5nbGUpICogMTQpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2UyZThmMCc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dCgnSFAgUFVNUCcsIGN4LCBneSAtIDMwKTtcblxuICAgIGNvbnN0IHBpbGxDb2xvciA9XG4gICAgICBzLm9wZXJhdGluZ01vZGUgPT09ICdvcHRpbWFsJ1xuICAgICAgICA/ICcjNGFkZTgwJ1xuICAgICAgICA6IHMub3BlcmF0aW5nTW9kZSA9PT0gJ292ZXJfcHJlc3N1cmUnXG4gICAgICAgICAgPyAnI2Y1OWUwYidcbiAgICAgICAgICA6ICcjMzhiZGY4JztcbiAgICB0aGlzLmRyYXdSZWFkb3V0UGlsbChjdHgsIGN4LCBjeSArIDU0LCBgJHtzLnB1bXBQcmVzc3VyZX0gYmFyYCwgcGlsbENvbG9yLCBzLm9wZXJhdGluZ01vZGUgPT09ICdvcHRpbWFsJyk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd01lbWJyYW5lQ2hhbWJlcihjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnNpbS5zdGF0ZTtcbiAgICBjb25zdCB4ID0gNDA2O1xuICAgIGNvbnN0IHkgPSAxNzY7XG4gICAgY29uc3QgdyA9IDI0MDtcbiAgICBjb25zdCBoID0gMTY2O1xuICAgIGNvbnN0IG1pZFggPSB4ICsgdyAvIDI7IC8vIDUyNlxuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBPdXRlciBwcmVzc3VyZSB2ZXNzZWwgZ2xvdyB3aGVuIG9wdGltYWwgb3IgZm91bGVkXG4gICAgaWYgKHMub3BlcmF0aW5nTW9kZSA9PT0gJ29wdGltYWwnKSB7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAnIzIyYzU1ZSc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDIyO1xuICAgIH0gZWxzZSBpZiAocy5vcGVyYXRpbmdNb2RlID09PSAnbmF0dXJhbF9vc21vc2lzJyB8fCBzLm9wZXJhdGluZ01vZGUgPT09ICdmb3VsZWQnKSB7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAnI2Y1OWUwYic7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDE4O1xuICAgIH1cblxuICAgIC8vIE1ldGFsbGljIHByZXNzdXJlIHZlc3NlbCBvdXRlciBzaGVsbFxuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeCAtIDYsIHkgLSA2LCB3ICsgMTIsIGggKyAxMiwgMTYpO1xuICAgIGNvbnN0IGZyYW1lR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCh4LCB5LCB4LCB5ICsgaCk7XG4gICAgZnJhbWVHcmFkLmFkZENvbG9yU3RvcCgwLCAnI2UyZThmMCcpO1xuICAgIGZyYW1lR3JhZC5hZGRDb2xvclN0b3AoMC41LCAnIzk0YTNiOCcpO1xuICAgIGZyYW1lR3JhZC5hZGRDb2xvclN0b3AoMSwgJyM2NDc0OGInKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZnJhbWVHcmFkO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuXG4gICAgLy8gSW5uZXIgZ2xhc3MgY2hhbWJlclxuICAgIGN0eC5zYXZlKCk7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4LCB5LCB3LCBoLCAxMSk7XG4gICAgY3R4LmNsaXAoKTtcblxuICAgIC8vIExlZnQgaGFsZjogU2FsdHkgRmVlZCBXYXRlclxuICAgIGNvbnN0IGxlZnRHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KHgsIHksIG1pZFgsIHkpO1xuICAgIGxlZnRHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzBkNGU2ZCcpO1xuICAgIGxlZnRHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzEyNmI4ZicpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBsZWZ0R3JhZDtcbiAgICBjdHguZmlsbFJlY3QoeCwgeSwgdyAvIDIsIGgpO1xuXG4gICAgLy8gUmlnaHQgaGFsZjogUHVyZSBEcmlua2luZyBXYXRlciAoUGVybWVhdGUpXG4gICAgY29uc3QgcmlnaHRHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KG1pZFgsIHksIHggKyB3LCB5KTtcbiAgICByaWdodEdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMWU5MGM5Jyk7XG4gICAgcmlnaHRHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzM4YmRmOCcpO1xuICAgIGN0eC5maWxsU3R5bGUgPSByaWdodEdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KG1pZFgsIHksIHcgLyAyLCBoKTtcblxuICAgIC8vIEJhY2t3YXNoIGJyaWdodCBjeWFuIHB1bHNlIG92ZXJsYXlcbiAgICBpZiAocy5iYWNrd2FzaEFjdGl2ZSkge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjI1ICsgMC4yICogTWF0aC5zaW4odGhpcy5zaW0udGltZSAqIDE2KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxODYsIDIzMCwgMjUzLCAke3B1bHNlfSlgO1xuICAgICAgY3R4LmZpbGxSZWN0KHgsIHksIHcsIGgpO1xuICAgIH1cblxuICAgIC8vIFNlbWktUGVybWVhYmxlIE1lbWJyYW5lIGJhcnJpZXIgZG93biB0aGUgY2VudGVyICh4ID0gbWlkWClcbiAgICBjb25zdCBwb3JlR2FwID0gMTE7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlOGYwJztcbiAgICBmb3IgKGxldCBweSA9IHkgKyA0OyBweSA8IHkgKyBoIC0gNDsgcHkgKz0gcG9yZUdhcCkge1xuICAgICAgY3R4LmZpbGxSZWN0KG1pZFggLSA0LCBweSwgOCwgNSk7XG4gICAgfVxuICAgIC8vIEZpbmUgbWV0YWxsaWMgbWVtYnJhbmUgcmFpbHNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDEsIDI0NSwgMjQ5LCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhtaWRYIC0gNSwgeSk7XG4gICAgY3R4LmxpbmVUbyhtaWRYIC0gNSwgeSArIGgpO1xuICAgIGN0eC5tb3ZlVG8obWlkWCArIDUsIHkpO1xuICAgIGN0eC5saW5lVG8obWlkWCArIDUsIHkgKyBoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBGb3VsaW5nIG1pbmVyYWwvYmlvZmlsbSBidWlsZHVwIGFsb25nIHRoZSBsZWZ0IChzYWx0eSkgZmFjZSBvZiB0aGUgbWVtYnJhbmUhXG4gICAgaWYgKHMubWVtYnJhbmVGb3VsaW5nID4gMykge1xuICAgICAgY29uc3QgZm91bFdpZHRoID0gTWF0aC5taW4oMjYsIChzLm1lbWJyYW5lRm91bGluZyAvIDEwMCkgKiAyNik7XG4gICAgICBjb25zdCBmb3VsR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChtaWRYIC0gNSAtIGZvdWxXaWR0aCwgMCwgbWlkWCAtIDUsIDApO1xuICAgICAgZm91bEdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDE4MCwgMTMwLCA0MCwgMC4wNSknKTtcbiAgICAgIGZvdWxHcmFkLmFkZENvbG9yU3RvcCgxLCBgcmdiYSgyMTcsIDE1NSwgMzgsICR7MC4zNSArIChzLm1lbWJyYW5lRm91bGluZyAvIDEwMCkgKiAwLjU1fSlgKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBmb3VsR3JhZDtcbiAgICAgIGN0eC5maWxsUmVjdChtaWRYIC0gNSAtIGZvdWxXaWR0aCwgeSwgZm91bFdpZHRoLCBoKTtcblxuICAgICAgLy8gTGl0dGxlIG1pbmVyYWwgY3J1c3QgYnVtcHNcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNDUsIDE5MCwgNzUsIDAuNzIpJztcbiAgICAgIGNvbnN0IGx1bXBzID0gTWF0aC5mbG9vcihzLm1lbWJyYW5lRm91bGluZyAvIDgpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBsdW1wczsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGx5ID0geSArIDEwICsgKChpICogMjkpICUgKGggLSAyMCkpO1xuICAgICAgICBjb25zdCBsciA9IDIuNSArIChpICUgMyk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhtaWRYIC0gNiAtIChpICUgNCkgKiAyLCBseSwgbHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGFtYmVyIGdsYXNzIHNoZWVuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMDkpJztcbiAgICBjdHguZmlsbFJlY3QoeCwgeSwgdywgMjQpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBTaWRlIGxhYmVscyBpbnNpZGUgdG9wIG9mIGNoYW1iZXJcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU0LCAyNDMsIDE5OSwgMC45MiknO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoJ1NBTFRZIEZFRUQnLCB4ICsgdyAqIDAuMjUsIHkgKyAxNik7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjI0LCAyNDIsIDI1NCwgMC45NSknO1xuICAgIGN0eC5maWxsVGV4dCgnUFVSRSBXQVRFUicsIHggKyB3ICogMC43NSwgeSArIDE2KTtcblxuICAgIC8vIEJvdHRvbSBmb3VsaW5nIGdhdWdlIHN0cmlwIGF0dGFjaGVkIHRvIGNoYW1iZXJcbiAgICBjb25zdCBiYXJXID0gMTM2O1xuICAgIGNvbnN0IGJhclggPSBtaWRYIC0gYmFyVyAvIDI7XG4gICAgY29uc3QgYmFyWSA9IHkgKyBoICsgMTQ7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGJhclgsIGJhclksIGJhclcsIDE0LCA3KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHMubWVtYnJhbmVGb3VsaW5nID49IDU1ID8gJyNmNTllMGInIDogJyM0NzU1NjknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY29uc3QgZmlsbFcgPSBNYXRoLm1heCgwLCAocy5tZW1icmFuZUZvdWxpbmcgLyAxMDApICogKGJhclcgLSA0KSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICBzLm1lbWJyYW5lRm91bGluZyA+PSA2NSA/ICcjZWY0NDQ0JyA6IHMubWVtYnJhbmVGb3VsaW5nID49IDQ1ID8gJyNmNTllMGInIDogJyMzOGJkZjgnO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgYmFyWCArIDIsIGJhclkgKyAyLCBmaWxsVywgMTAsIDUpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyNlMmU4ZjAnO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoYEZPVUxJTkcgJHtNYXRoLnJvdW5kKHMubWVtYnJhbmVGb3VsaW5nKX0lYCwgbWlkWCwgYmFyWSArIDI4KTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYWxhbmNlRnVsY3J1bShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIC8vIE9zbW90aWMgUHJlc3N1cmUgdnMgUHVtcCBQcmVzc3VyZSBCYWxhbmNlIFNjYWxlIEZ1bGNydW0gcmlnaHQgYWJvdmUgdGhlIE1lbWJyYW5lIENoYW1iZXIhXG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnN0YXRlO1xuICAgIGNvbnN0IGN4ID0gNTI2O1xuICAgIGNvbnN0IGN5ID0gOTY7XG5cbiAgICAvLyBUaWx0IGFuZ2xlOiBuZWdhdGl2ZSAobGVmdCBkb3duKSA9IE9zbW90aWMgUHJlc3N1cmUgd2lucyAoTmF0dXJhbCBPc21vc2lzKTtcbiAgICAvLyBwb3NpdGl2ZSAocmlnaHQgZG93bikgPSBQdW1wIFByZXNzdXJlIHdpbnMgKFJldmVyc2UgT3Ntb3NpcykhXG4gICAgY29uc3QgZGlmZiA9IHMucHVtcFByZXNzdXJlIC0gcy5lZmZlY3RpdmVUaHJlc2hvbGQ7XG4gICAgY29uc3QgdGlsdFJhZCA9IE1hdGgubWF4KC0wLjI4LCBNYXRoLm1pbigwLjI4LCAoZGlmZiAvIDI4KSAqIDAuMjQpKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gVGl0bGVcbiAgICBjdHguZmlsbFN0eWxlID0gJyNjYmQ1ZTEnO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoJ09TTU9USUMgQkFMQU5DRSBGVUxDUlVNJywgY3gsIDMyKTtcblxuICAgIC8vIEZ1bGNydW0gYmFzZSB0cmlhbmdsZVxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3gsIGN5KTtcbiAgICBjdHgubGluZVRvKGN4IC0gMTQsIGN5ICsgMjYpO1xuICAgIGN0eC5saW5lVG8oY3ggKyAxNCwgY3kgKyAyNik7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNlMmU4ZjAnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3RhdHVzIExFRCBkb3Qgb24gZnVsY3J1bSBwaXZvdFxuICAgIGNvbnN0IGxlZENvbG9yID1cbiAgICAgIHMub3BlcmF0aW5nTW9kZSA9PT0gJ29wdGltYWwnXG4gICAgICAgID8gJyM0YWRlODAnXG4gICAgICAgIDogcy5vcGVyYXRpbmdNb2RlID09PSAnbmF0dXJhbF9vc21vc2lzJ1xuICAgICAgICAgID8gJyNmNTllMGInXG4gICAgICAgICAgOiBzLm9wZXJhdGluZ01vZGUgPT09ICdvdmVyX3ByZXNzdXJlJ1xuICAgICAgICAgICAgPyAnI2ZiOTIzYydcbiAgICAgICAgICAgIDogJyMzOGJkZjgnO1xuXG4gICAgLy8gVGlsdGluZyBiZWFtXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG4gICAgY3R4LnJvdGF0ZSh0aWx0UmFkKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZTJlOGYwJztcbiAgICBjdHgubGluZVdpZHRoID0gNTtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oLTk4LCAwKTtcbiAgICBjdHgubGluZVRvKDk4LCAwKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBMZWZ0IFBhbjogT3Ntb3RpYyBUaHJlc2hvbGQgKGFtYmVyKVxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFlMjkzYic7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmNTllMGInO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgLTEzOCwgLTMyLCA4MiwgMjYsIDYpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZiYmYyNCc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dChgJHtzLmVmZmVjdGl2ZVRocmVzaG9sZC50b0ZpeGVkKDEpfSBiYXJgLCAtOTcsIC0xNSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhM2I4JztcbiAgICBjdHguZm9udCA9ICc3MDAgOXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsVGV4dCgnT1NNT1RJQycsIC05NywgLTM4KTtcblxuICAgIC8vIFJpZ2h0IFBhbjogUHVtcCBQcmVzc3VyZSAoY3lhbi9ncmVlbilcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxZTI5M2InO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGxlZENvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgNTYsIC0zMiwgODIsIDI2LCA2KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gbGVkQ29sb3I7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxUZXh0KGAke3MucHVtcFByZXNzdXJlfSBiYXJgLCA5NywgLTE1KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICAgIGN0eC5mb250ID0gJzcwMCA5cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxUZXh0KCdQVU1QJywgOTcsIC0zOCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gUGl2b3QgTEVEXG4gICAgY3R4LmZpbGxTdHlsZSA9IGxlZENvbG9yO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IGxlZENvbG9yO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCA1LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIC8vIE1vZGUgcGlsbCBiZWxvdyBmdWxjcnVtXG4gICAgbGV0IG1vZGVMYWJlbCA9ICdTVEFOREJZJztcbiAgICBpZiAocy5vcGVyYXRpbmdNb2RlID09PSAnbmF0dXJhbF9vc21vc2lzJykgbW9kZUxhYmVsID0gJ1x1MjVDMCBOQVRVUkFMIE9TTU9TSVMgKFBVU0ggSEFSREVSISknO1xuICAgIGVsc2UgaWYgKHMub3BlcmF0aW5nTW9kZSA9PT0gJ29wdGltYWwnKSBtb2RlTGFiZWwgPSAnXHUyNUNGIE9QVElNQUwgUkVWRVJTRSBPU01PU0lTIFx1MjVCNic7XG4gICAgZWxzZSBpZiAocy5vcGVyYXRpbmdNb2RlID09PSAnb3Zlcl9wcmVzc3VyZScpIG1vZGVMYWJlbCA9ICdcdTI1QjIgT1ZFUi1QUkVTU1VSSVpFRCAoV0FTVElORyBrV2gpJztcbiAgICBlbHNlIGlmIChzLm9wZXJhdGluZ01vZGUgPT09ICdiYWNrd2FzaCcpIG1vZGVMYWJlbCA9ICdcdTIxQkEgQkFDS1dBU0ggRkxVU0hJTkcuLi4nO1xuICAgIGVsc2UgaWYgKHMub3BlcmF0aW5nTW9kZSA9PT0gJ2ZvdWxlZCcpIG1vZGVMYWJlbCA9ICdcdTI2QTAgTUVNQlJBTkUgRk9VTEVEIFx1MjAxNCBCQUNLV0FTSCEnO1xuICAgIGVsc2UgaWYgKHMub3BlcmF0aW5nTW9kZSA9PT0gJ3N1Yl9vcHRpbWFsJykgbW9kZUxhYmVsID0gJ0xPVyBEUklWSU5HIFBSRVNTVVJFJztcblxuICAgIGN0eC5maWxsU3R5bGUgPSBsZWRDb2xvcjtcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KG1vZGVMYWJlbCwgY3gsIGN5ICsgNDYpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdFbmVyZ3lSZWNvdmVyeVVuaXQoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zaW0uc3RhdGU7XG4gICAgY29uc3QgY3ggPSA1MjY7XG4gICAgY29uc3QgY3kgPSA0MzI7XG4gICAgY29uc3QgYWN0aXZlID0gcy5lcnhFbmFibGVkO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBpZiAoYWN0aXZlKSB7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAnIzM4YmRmOCc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDE0O1xuICAgIH1cblxuICAgIC8vIE1ldGFsbGljIGJveCBob3VzaW5nXG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBjeCAtIDU2LCBjeSAtIDMwLCAxMTIsIDYwLCAxMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGFjdGl2ZSA/ICcjMTIzMTRkJyA6ICcjMWUyOTNiJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYWN0aXZlID8gJyMzOGJkZjgnIDogJyM2NDc0OGInO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG5cbiAgICAvLyBTcGlubmluZyByb3RvciB3aGVlbCBpbnNpZGUgRVJYXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4IC0gMjYsIGN5KTtcbiAgICBjdHgucm90YXRlKHRoaXMuc2ltLmVyeEFuZ2xlKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBhY3RpdmUgPyAnIzdkZDNmYycgOiAnIzY0NzQ4Yic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgMTYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoaSAqIE1hdGguUEkpIC8gMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgICBjdHgubGluZVRvKE1hdGguY29zKGEpICogMTUsIE1hdGguc2luKGEpICogMTUpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gVGV4dCByZWFkb3V0IGluc2lkZSBFUlhcbiAgICBjdHguZmlsbFN0eWxlID0gJyNlMmU4ZjAnO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LmZpbGxUZXh0KCdFUlggTE9PUCcsIGN4IC0gMiwgY3kgLSA1KTtcbiAgICBjdHguZmlsbFN0eWxlID0gYWN0aXZlID8gJyM0YWRlODAnIDogJyNmNTllMGInO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsVGV4dChhY3RpdmUgPyAnQUNUSVZFJyA6ICdCWVBBU1MnLCBjeCAtIDIsIGN5ICsgMTIpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhM2I4JztcbiAgICBjdHguZm9udCA9ICc2MDAgMTBweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KCdFTkVSR1kgUkVDT1ZFUlkgUFJFU1NVUkUgRVhDSEFOR0VSJywgY3gsIGN5ICsgNDgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDbGVhbldhdGVyVGFuayhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnNpbS5zdGF0ZTtcbiAgICBjb25zdCB4ID0gNzg2O1xuICAgIGNvbnN0IHkgPSAxMzI7XG4gICAgY29uc3QgdyA9IDE4NjtcbiAgICBjb25zdCBoID0gMjQ4O1xuICAgIGNvbnN0IHBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHMudG90YWxZaWVsZCAvIE1hdGgubWF4KDEsIHMudGFyZ2V0WWllbGQpKSk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGlmIChzLm9wZXJhdGluZ01vZGUgPT09ICdvcHRpbWFsJykge1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyMzOGJkZjgnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxNjtcbiAgICB9XG5cbiAgICAvLyBUYW5rIG1ldGFsbGljIGZyYW1lXG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4LCB5LCB3LCBoLCAxNCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDgxYjJlJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjY2JkNWUxJztcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuXG4gICAgLy8gV2F0ZXIgZmlsbCBjbGlwcGVkIGluc2lkZSB0YW5rXG4gICAgY3R4LnNhdmUoKTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHggKyA0LCB5ICsgNCwgdyAtIDgsIGggLSA4LCAxMCk7XG4gICAgY3R4LmNsaXAoKTtcblxuICAgIGNvbnN0IGZpbGxIID0gTWF0aC5tYXgoMTQsIHBjdCAqIChoIC0gMTQpKTtcbiAgICBjb25zdCBzdXJmYWNlWSA9IHkgKyBoIC0gNCAtIGZpbGxIO1xuICAgIGNvbnN0IHdhdGVyR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCBzdXJmYWNlWSwgMCwgeSArIGgpO1xuICAgIHdhdGVyR3JhZC5hZGRDb2xvclN0b3AoMCwgJyM3ZGQzZmMnKTtcbiAgICB3YXRlckdyYWQuYWRkQ29sb3JTdG9wKDAuMzUsICcjMzhiZGY4Jyk7XG4gICAgd2F0ZXJHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzAyODRjNycpO1xuICAgIGN0eC5maWxsU3R5bGUgPSB3YXRlckdyYWQ7XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4LCB5ICsgaCk7XG4gICAgZm9yIChsZXQgcHggPSB4OyBweCA8PSB4ICsgdzsgcHggKz0gMTApIHtcbiAgICAgIGNvbnN0IGFtcCA9IHMucHVyZVdhdGVyRmxvdyA+IDEgPyAzLjUgOiAxLjI7XG4gICAgICBjb25zdCB3eSA9IHN1cmZhY2VZICsgTWF0aC5zaW4odGhpcy5zaW0udGltZSAqIDMuNSArIHB4ICogMC4wNykgKiBhbXA7XG4gICAgICBjdHgubGluZVRvKHB4LCB3eSk7XG4gICAgfVxuICAgIGN0eC5saW5lVG8oeCArIHcsIHkgKyBoKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFN1YnRsZSByaXNpbmcgcHVyZSBidWJibGVzIHdoZW4gcHJvZHVjaW5nXG4gICAgaWYgKHMucHVyZVdhdGVyRmxvdyA+IDEpIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMjQsIDI0MiwgMjU0LCAwLjU1KSc7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDg7IGkrKykge1xuICAgICAgICBjb25zdCBieCA9IHggKyAyMiArICgoaSAqIDIzKSAlICh3IC0gNDQpKTtcbiAgICAgICAgY29uc3QgYnkgPSB5ICsgaCAtIDEwIC0gKCgodGhpcy5zaW0udGltZSAqIDMyICsgaSAqIDI3KSAlIE1hdGgubWF4KDIwLCBmaWxsSCAtIDEyKSkpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoYngsIGJ5LCAyLjIgKyAoaSAlIDIpLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBHcmFkdWF0aW9uIHRpY2sgbWFya3Mgb24gcmlnaHQgZWRnZSBvZiB0YW5rXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjI2LCAyMzIsIDI0MCwgMC40NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPD0gNDsgaSsrKSB7XG4gICAgICBjb25zdCB0eSA9IHkgKyBoIC0gKGkgLyA1KSAqIGg7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHggKyB3IC0gMTYsIHR5KTtcbiAgICAgIGN0eC5saW5lVG8oeCArIHcgLSA0LCB0eSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gSGVhZGVyXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlOGYwJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTNweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KCdDTEVBTiBEUklOS0lORyBXQVRFUicsIHggKyB3IC8gMiwgeSAtIDE0KTtcblxuICAgIC8vIEJpZyBjcmlzcCBudW1lcmljIHJlYWRvdXQgaW5zaWRlIHVwcGVyIHRhbmtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5mb250ID0gJzcwMCAyMnB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsVGV4dChgJHtzLnRvdGFsWWllbGQudG9GaXhlZCgxKX0gbVx1MDBCM2AsIHggKyB3IC8gMiwgeSArIDQ4KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNiYWU2ZmQnO1xuICAgIGN0eC5mb250ID0gJzYwMCAxMXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsVGV4dChgVEFSR0VUOiAke3MudGFyZ2V0WWllbGR9IG1cdTAwQjNgLCB4ICsgdyAvIDIsIHkgKyA2Nik7XG5cbiAgICAvLyBZaWVsZCByYXRlIHBpbGwgYmVsb3cgdGFua1xuICAgIGNvbnN0IHJhdGVDb2xvciA9IHMucHVyZVdhdGVyRmxvdyA+IDEgPyAnIzRhZGU4MCcgOiAnIzk0YTNiOCc7XG4gICAgdGhpcy5kcmF3UmVhZG91dFBpbGwoXG4gICAgICBjdHgsXG4gICAgICB4ICsgdyAvIDIsXG4gICAgICB5ICsgaCArIDI0LFxuICAgICAgYCske3MucHVyZVdhdGVyRmxvdy50b0ZpeGVkKDEpfSBtXHUwMEIzL2hgLFxuICAgICAgcmF0ZUNvbG9yLFxuICAgICAgcy5vcGVyYXRpbmdNb2RlID09PSAnb3B0aW1hbCcsXG4gICAgKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICAgIGN0eC5mb250ID0gJzYwMCAxMHB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsVGV4dCgnUFVSRSBXQVRFUiBZSUVMRCcsIHggKyB3IC8gMiwgeSArIGggKyA0Nik7XG5cbiAgICAvLyBMZWdlbmQgYm94IGF0IGJvdHRvbSByaWdodFxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNSwgMjMsIDQyLCAwLjc4KSc7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4LCB5ICsgaCArIDYyLCB3LCA0NiwgOCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjI1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmJiZjI0JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh4ICsgMjAsIHkgKyBoICsgNzcsIDQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2UyZThmMCc7XG4gICAgY3R4LmZvbnQgPSAnNjAwIDEwcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHguZmlsbFRleHQoJ1NhbHQgSW9uIChCbG9ja2VkKScsIHggKyAzMiwgeSArIGggKyA4MSk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyNlMGYyZmUnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHggKyAyMCwgeSArIGggKyA5NSwgMy42LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNlMmU4ZjAnO1xuICAgIGN0eC5maWxsVGV4dCgnUHVyZSBIXHUyMDgyTyBNb2xlY3VsZScsIHggKyAzMiwgeSArIGggKyA5OSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFydGljbGVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBsYXllcjogJ3BpcGVzJyB8ICdjaGFtYmVycycpOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnNpbS5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGlzQ2hhbWJlciA9IHAucmVnaW9uID09PSAnZmVlZF9jaGFtYmVyJyB8fCBwLnJlZ2lvbiA9PT0gJ3Blcm1lYXRlX2NoYW1iZXInO1xuICAgICAgaWYgKGxheWVyID09PSAnY2hhbWJlcnMnICYmICFpc0NoYW1iZXIpIGNvbnRpbnVlO1xuICAgICAgaWYgKGxheWVyID09PSAncGlwZXMnICYmIGlzQ2hhbWJlcikgY29udGludWU7XG5cbiAgICAgIGlmIChwLmtpbmQgPT09ICdzYWx0Jykge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmYmJmMjQnO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocC54LCBwLnksIHAucmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjOTI0MDBlJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2UwZjJmZSc7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwLngsIHAueSwgcC5yYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Zsb3dJbmRpY2F0b3JzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnN0YXRlO1xuICAgIGNvbnN0IG1pZFggPSA1MjY7XG4gICAgY29uc3QgbWlkWSA9IDI1OTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgcHVsc2UgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuc2ltLnRpbWUgKiA2KTtcbiAgICBpZiAocy5iYWNrd2FzaEFjdGl2ZSkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDEyNSwgMjExLCAyNTIsICR7cHVsc2V9KWA7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMjJweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC5maWxsVGV4dCgnXHUyNUMwIFx1MjVDMCBcdTI1QzAnLCBtaWRYLCBtaWRZICsgOCk7XG4gICAgfSBlbHNlIGlmIChzLm9wZXJhdGluZ01vZGUgPT09ICduYXR1cmFsX29zbW9zaXMnKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjUxLCAxOTEsIDM2LCAke3B1bHNlfSlgO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDIwcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQoJ1x1MjVDMCBPU01PU0lTJywgbWlkWCwgbWlkWSArIDcpO1xuICAgIH0gZWxzZSBpZiAocy5wdXJlV2F0ZXJGbG93ID4gMSkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICAgIHMub3BlcmF0aW5nTW9kZSA9PT0gJ29wdGltYWwnXG4gICAgICAgICAgPyBgcmdiYSg3NCwgMjIyLCAxMjgsICR7cHVsc2V9KWBcbiAgICAgICAgICA6IGByZ2JhKDE4NiwgMjMwLCAyNTMsICR7cHVsc2V9KWA7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMjBweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC5maWxsVGV4dCgnXHUyNUI2IFx1MjVCNiBcdTI1QjYnLCBtaWRYLCBtaWRZICsgNyk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUdXRvcmlhbFNwb3RsaWdodChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnNpbS5zdGF0ZTtcbiAgICBpZiAoIXMudHV0b3JpYWxBY3RpdmUgfHwgcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1tzLnR1dG9yaWFsU3RlcEluZGV4XTtcbiAgICBpZiAoIXN0ZXAgfHwgc3RlcC5oaWdobGlnaHRUYXJnZXQgPT09ICdub25lJykgcmV0dXJuO1xuXG4gICAgbGV0IGJveDogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgdzogbnVtYmVyOyBoOiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuICAgIGlmIChzdGVwLmhpZ2hsaWdodFRhcmdldCA9PT0gJ21lbWJyYW5lJyB8fCBzdGVwLmhpZ2hsaWdodFRhcmdldCA9PT0gJ2JhY2t3YXNoJykge1xuICAgICAgYm94ID0geyB4OiAzOTQsIHk6IDE2NCwgdzogMjY0LCBoOiAyMDQgfTtcbiAgICB9IGVsc2UgaWYgKHN0ZXAuaGlnaGxpZ2h0VGFyZ2V0ID09PSAndmFsdmUnKSB7XG4gICAgICBib3ggPSB7IHg6IDE2MiwgeTogMTcwLCB3OiAxMDAsIGg6IDE0MiB9O1xuICAgIH0gZWxzZSBpZiAoc3RlcC5oaWdobGlnaHRUYXJnZXQgPT09ICdwdW1wJykge1xuICAgICAgYm94ID0geyB4OiAyNzQsIHk6IDE0NSwgdzogMTE0LCBoOiAxNzYgfTtcbiAgICB9IGVsc2UgaWYgKHN0ZXAuaGlnaGxpZ2h0VGFyZ2V0ID09PSAnZXJ4Jykge1xuICAgICAgYm94ID0geyB4OiA0NTYsIHk6IDM5MiwgdzogMTQwLCBoOiA4NiB9O1xuICAgIH1cblxuICAgIGlmICghYm94KSByZXR1cm47XG4gICAgY29uc3QgcHVsc2UgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMuc2ltLnRpbWUgKiA2KTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDc0LCAyMjIsIDEyOCwgJHtwdWxzZX0pYDtcbiAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgIGN0eC5zZXRMaW5lRGFzaChbMTAsIDZdKTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGJveC54LCBib3gueSwgYm94LncsIGJveC5oLCAxNCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdGbG9hdGluZ0xhYmVscyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmZsb2F0aW5nTGFiZWxzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBmID0gdGhpcy5mbG9hdGluZ0xhYmVsc1tpXTtcbiAgICAgIGYubGlmZSAtPSBkdDtcbiAgICAgIGYueSAtPSAyNiAqIGR0O1xuICAgICAgaWYgKGYubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMuZmxvYXRpbmdMYWJlbHMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5taW4oMSwgZi5saWZlIC8gMC41KTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxNXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMDIwNjE3JztcbiAgICAgIGN0eC5maWxsVGV4dChmLnRleHQsIGYueCArIDEsIGYueSArIDEpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGYuY29sb3I7XG4gICAgICBjdHguZmlsbFRleHQoZi50ZXh0LCBmLngsIGYueSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1JlYWRvdXRQaWxsKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICB0ZXh0OiBzdHJpbmcsXG4gICAgYWNjZW50OiBzdHJpbmcsXG4gICAgZ2xvdzogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCB3ID0gOTA7XG4gICAgY29uc3QgaCA9IDI0O1xuICAgIGlmIChnbG93KSB7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBhY2NlbnQ7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgIH1cbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGN4IC0gdyAvIDIsIGN5IC0gaCAvIDIsIHcsIGgsIDEyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwZjE3MmEnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYWNjZW50O1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBhY2NlbnQ7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQodGV4dCwgY3gsIGN5ICsgMC41KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3QoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHI6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHIsIHkpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSwgeCArIHcsIHkgKyBoLCByKTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHkgKyBoLCB4LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHkgKyBoLCB4LCB5LCByKTtcbiAgICBjdHguYXJjVG8oeCwgeSwgeCArIHcsIHksIHIpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgR0xPU1NBUllfRU5UUklFUywgU1RBR0VTLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vY29udGVudCc7XG5pbXBvcnQgeyBTY2hlbWF0aWNSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHsgREVGQVVMVF9TQVZFLCBEZXNhbGluYXRpb25TaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgRXZlbnRUeXBlLCBHYW1lSGFuZGxlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ29zbW90aWNfcHJlc3N1cmVfbGFiX3NhdmVfdjEnO1xuXG5jbGFzcyBPc21vdGljTGFiQXBwIHtcbiAgcHJpdmF0ZSBzaW06IERlc2FsaW5hdGlvblNpbXVsYXRpb247XG4gIHByaXZhdGUgcmVuZGVyZXI6IFNjaGVtYXRpY1JlbmRlcmVyO1xuICBwcml2YXRlIGF1ZGlvOiBMYWJBdWRpbztcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdFRpbWUgPSAwO1xuICBwcml2YXRlIHVpQWNjdW0gPSAwO1xuICBwcml2YXRlIGdhbWVwYWRDb29sZG93biA9IDA7XG5cbiAgLy8gRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhZ2VCdXR0b25zV3JhcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhcnRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGh1ZEJhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29udHJvbERlY2s6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsQmFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBldmVudEJhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcG9wdXBNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ2xvc3NhcnlNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29tcGxldGVNb2RhbDogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gQ29udHJvbHNcbiAgcHJpdmF0ZSB2YWx2ZVNsaWRlcjogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSB2YWx2ZVZhbHVlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHB1bXBTbGlkZXI6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgcHVtcFZhbHVlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHB1bXBUaHJlc2hNYXJrZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVyeEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYmFja3dhc2hCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJhY2t3YXNoRmlsbEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBnbG9zc2FyeUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgLy8gSFVEIHJlYWRvdXRzXG4gIHByaXZhdGUgaHVkU3RhZ2VOYW1lOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTdGF0dXNQaWxsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRFbmVyZ3lWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNhbGluaXR5VmFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZVZhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkWWllbGRWYWw6IEhUTUxFbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuY2FudmFzID0gdGhpcy5lbCgnc2NoZW1hdGljLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gdGhpcy5lbCgndGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMuc3RhZ2VCdXR0b25zV3JhcCA9IHRoaXMuZWwoJ3RpdGxlLXN0YWdlLWxpc3QnKTtcbiAgICB0aGlzLnN0YXJ0QnRuID0gdGhpcy5lbCgnc3RhcnQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5odWRCYXIgPSB0aGlzLmVsKCdodWQtYmFyJyk7XG4gICAgdGhpcy5jb250cm9sRGVjayA9IHRoaXMuZWwoJ2NvbnRyb2wtZGVjaycpO1xuICAgIHRoaXMudHV0b3JpYWxCYXIgPSB0aGlzLmVsKCd0dXRvcmlhbC1iYXInKTtcbiAgICB0aGlzLmV2ZW50QmFubmVyID0gdGhpcy5lbCgnZXZlbnQtYmFubmVyJyk7XG4gICAgdGhpcy5wb3B1cE1vZGFsID0gdGhpcy5lbCgncG9wdXAtbW9kYWwnKTtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwgPSB0aGlzLmVsKCdnbG9zc2FyeS1tb2RhbCcpO1xuICAgIHRoaXMuY29tcGxldGVNb2RhbCA9IHRoaXMuZWwoJ2NvbXBsZXRlLW1vZGFsJyk7XG5cbiAgICB0aGlzLnZhbHZlU2xpZGVyID0gdGhpcy5lbCgndmFsdmUtc2xpZGVyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnZhbHZlVmFsdWVFbCA9IHRoaXMuZWwoJ3ZhbHZlLXZhbHVlJyk7XG4gICAgdGhpcy5wdW1wU2xpZGVyID0gdGhpcy5lbCgncHVtcC1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMucHVtcFZhbHVlRWwgPSB0aGlzLmVsKCdwdW1wLXZhbHVlJyk7XG4gICAgdGhpcy5wdW1wVGhyZXNoTWFya2VyID0gdGhpcy5lbCgncHVtcC10aHJlc2hvbGQtbWFya2VyJyk7XG4gICAgdGhpcy5lcnhCdG4gPSB0aGlzLmVsKCdlcngtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5iYWNrd2FzaEJ0biA9IHRoaXMuZWwoJ2JhY2t3YXNoLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYmFja3dhc2hGaWxsRWwgPSB0aGlzLmVsKCdiYWNrd2FzaC1maWxsJyk7XG4gICAgdGhpcy5tdXRlQnRuID0gdGhpcy5lbCgnbXV0ZS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmdsb3NzYXJ5QnRuID0gdGhpcy5lbCgnZ2xvc3NhcnktYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLmh1ZFN0YWdlTmFtZSA9IHRoaXMuZWwoJ2h1ZC1zdGFnZS1uYW1lJyk7XG4gICAgdGhpcy5odWRTdGF0dXNQaWxsID0gdGhpcy5lbCgnaHVkLXN0YXR1cy1waWxsJyk7XG4gICAgdGhpcy5odWRFbmVyZ3lWYWwgPSB0aGlzLmVsKCdodWQtZW5lcmd5LXZhbCcpO1xuICAgIHRoaXMuaHVkU2FsaW5pdHlWYWwgPSB0aGlzLmVsKCdodWQtc2FsaW5pdHktdmFsJyk7XG4gICAgdGhpcy5odWRTY29yZVZhbCA9IHRoaXMuZWwoJ2h1ZC1zY29yZS12YWwnKTtcbiAgICB0aGlzLmh1ZFlpZWxkVmFsID0gdGhpcy5lbCgnaHVkLXlpZWxkLXZhbCcpO1xuXG4gICAgdGhpcy5zaW0gPSBuZXcgRGVzYWxpbmF0aW9uU2ltdWxhdGlvbigpO1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgU2NoZW1hdGljUmVuZGVyZXIodGhpcy5jYW52YXMsIHRoaXMuc2ltKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG5cbiAgICB0aGlzLnBvcHVsYXRlR2xvc3NhcnkoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gIH1cblxuICBwcml2YXRlIGVsKGlkOiBzdHJpbmcpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3Qgbm9kZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICBpZiAoIW5vZGUpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBET00gZWxlbWVudCAjJHtpZH1gKTtcbiAgICByZXR1cm4gbm9kZTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfVxuXG4gICAgdGhpcy5hdWRpby5wcmVsb2FkKCk7XG5cbiAgICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZShTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgICB0aGlzLnNpbS5oeWRyYXRlU2F2ZShzYXZlZCk7XG5cbiAgICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHRoaXMuc2ltLmJ1aWxkU2F2ZVNuYXBzaG90KCkgfSksIHtcbiAgICAgIGludGVydmFsTXM6IDEyMDAwLFxuICAgIH0pO1xuXG4gICAgdGhpcy5zaW0uc3RhcnRUaXRsZURlbW8oKTtcbiAgICB0aGlzLnJlbmRlclN0YWdlU2VsZWN0b3IoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgIHRoaXMuc3luY1VJKCk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5yZW5kZXJlci5yZXNpemUoKSk7XG4gICAgdGhpcy5sYXN0VGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHQpID0+IHRoaXMubG9vcCh0KSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zaW0uZXZlbnRzLm9uKCdzZngnLCAoa2V5KSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5KTtcbiAgICB9KTtcbiAgICB0aGlzLnNpbS5ldmVudHMub24oJ3N0YXRlQ2hhbmdlZCcsICgpID0+IHRoaXMuc3luY1VJKCkpO1xuICAgIHRoaXMuc2ltLmV2ZW50cy5vbignc2F2ZU5lZWRlZCcsICgpID0+IHtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnNpbS5idWlsZFNhdmVTbmFwc2hvdCgpKTtcbiAgICB9KTtcblxuICAgIC8vIFN0YXJ0IGJ1dHRvbiBvbiBUaXRsZSBPdmVybGF5XG4gICAgdGhpcy5zdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndWknKTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0U3RhZ2UoMCk7XG4gICAgfSk7XG5cbiAgICAvLyBTbGlkZXJzICYgQ29udHJvbHNcbiAgICB0aGlzLnZhbHZlU2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zaW0uc2V0RmVlZFZhbHZlKE51bWJlcih0aGlzLnZhbHZlU2xpZGVyLnZhbHVlKSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnB1bXBTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNpbS5zZXRQdW1wUHJlc3N1cmUoTnVtYmVyKHRoaXMucHVtcFNsaWRlci52YWx1ZSkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lcnhCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNpbS50b2dnbGVFcngoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYmFja3dhc2hCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNpbS50cmlnZ2VyQmFja3dhc2goKTtcbiAgICB9KTtcblxuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTT1VORDogT0ZGJyA6ICdTT1VORDogT04nO1xuICAgICAgdGhpcy5tdXRlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2lzLW11dGVkJywgbXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5nbG9zc2FyeUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2ltLnRvZ2dsZUdsb3NzYXJ5KCk7XG4gICAgfSk7XG5cbiAgICAvLyBUdXRvcmlhbCBidXR0b25zXG4gICAgdGhpcy5lbCgndHV0LW5leHQtYnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNpbS5hZHZhbmNlVHV0b3JpYWxTdGVwKCk7XG4gICAgfSk7XG4gICAgdGhpcy5lbCgndHV0LXNraXAtYnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNpbS5za2lwVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIC8vIFBvcHVwIGRpc21pc3NcbiAgICB0aGlzLmVsKCdwb3B1cC1vay1idG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2ltLmRpc21pc3NQb3B1cCgpO1xuICAgIH0pO1xuXG4gICAgLy8gR2xvc3NhcnkgY2xvc2VcbiAgICB0aGlzLmVsKCdnbG9zc2FyeS1jbG9zZS1idG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2ltLnRvZ2dsZUdsb3NzYXJ5KGZhbHNlKTtcbiAgICB9KTtcblxuICAgIC8vIFN0YWdlIENvbXBsZXRlIGFjdGlvbnNcbiAgICB0aGlzLmVsKCdjb21wbGV0ZS1uZXh0LWJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgY29uc3QgbmV4dElkeCA9ICh0aGlzLnNpbS5zdGF0ZS5zdGFnZUluZGV4ICsgMSkgJSBTVEFHRVMubGVuZ3RoO1xuICAgICAgdGhpcy5zaW0uc3RhcnRTdGFnZShuZXh0SWR4KTtcbiAgICB9KTtcbiAgICB0aGlzLmVsKCdjb21wbGV0ZS1yZXBsYXktYnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNpbS5zdGFydFN0YWdlKHRoaXMuc2ltLnN0YXRlLnN0YWdlSW5kZXgpO1xuICAgIH0pO1xuICAgIHRoaXMuZWwoJ2NvbXBsZXRlLW1lbnUtYnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNpbS5zdGFydFRpdGxlRGVtbygpO1xuICAgICAgdGhpcy5yZW5kZXJTdGFnZVNlbGVjdG9yKCk7XG4gICAgfSk7XG5cbiAgICAvLyBEaXJlY3Qgc2NoZW1hdGljIGNhbnZhcyBjbGljay90YXAgaW50ZXJhY3Rpb25cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChldikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBjb25zdCBoaXQgPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3QoZXYuY2xpZW50WCwgZXYuY2xpZW50WSk7XG4gICAgICBpZiAoaGl0ID09PSAnZXJ4Jykge1xuICAgICAgICB0aGlzLnNpbS50b2dnbGVFcngoKTtcbiAgICAgIH0gZWxzZSBpZiAoaGl0ID09PSAnbWVtYnJhbmUnKSB7XG4gICAgICAgIGlmICh0aGlzLnNpbS5zdGF0ZS5tZW1icmFuZUZvdWxpbmcgPj0gMjAgfHwgdGhpcy5zaW0uc3RhdGUudHV0b3JpYWxTdGVwSW5kZXggPT09IDQpIHtcbiAgICAgICAgICB0aGlzLnNpbS50cmlnZ2VyQmFja3dhc2goKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNpbS5zZXRCYW5uZXIoJ01FTUJSQU5FIElTIENMRUFOIFx1MjAxNCBBREpVU1QgUFVNUCBQUkVTU1VSRSBUTyBUVU5FIEZMT1cnLCAnbmV1dHJhbCcsIDIuNCk7XG4gICAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChoaXQgPT09ICd2YWx2ZScpIHtcbiAgICAgICAgdGhpcy52YWx2ZVNsaWRlci5mb2N1cygpO1xuICAgICAgfSBlbHNlIGlmIChoaXQgPT09ICdwdW1wJykge1xuICAgICAgICB0aGlzLnB1bXBTbGlkZXIuZm9jdXMoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIGNvbnRyb2xzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZXYpID0+IHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNpbS5zdGF0ZTtcbiAgICAgIGlmIChzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZXYua2V5ID09PSAnRW50ZXInIHx8IGV2LmtleSA9PT0gJyAnKSkge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc2ltLnN0YXJ0U3RhZ2UoMCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmIChzLmFjdGl2ZVBvcHVwICYmIChldi5rZXkgPT09ICdFbnRlcicgfHwgZXYua2V5ID09PSAnICcgfHwgZXYua2V5ID09PSAnRXNjYXBlJykpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zaW0uZGlzbWlzc1BvcHVwKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChzLmdsb3NzYXJ5T3BlbiAmJiBldi5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIHRoaXMuc2ltLnRvZ2dsZUdsb3NzYXJ5KGZhbHNlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoZXYua2V5ID09PSAnQXJyb3dVcCcgfHwgZXYua2V5ID09PSAndycgfHwgZXYua2V5ID09PSAnVycpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zaW0uc2V0UHVtcFByZXNzdXJlKHMucHVtcFByZXNzdXJlICsgMik7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ0Fycm93RG93bicgfHwgZXYua2V5ID09PSAncycgfHwgZXYua2V5ID09PSAnUycpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zaW0uc2V0UHVtcFByZXNzdXJlKHMucHVtcFByZXNzdXJlIC0gMik7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGV2LmtleSA9PT0gJ2QnIHx8IGV2LmtleSA9PT0gJ0QnKSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2ltLnNldEZlZWRWYWx2ZShzLmZlZWRWYWx2ZSArIDUpO1xuICAgICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGV2LmtleSA9PT0gJ2EnIHx8IGV2LmtleSA9PT0gJ0EnKSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2ltLnNldEZlZWRWYWx2ZShzLmZlZWRWYWx2ZSAtIDUpO1xuICAgICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICdlJyB8fCBldi5rZXkgPT09ICdFJykge1xuICAgICAgICB0aGlzLnNpbS50b2dnbGVFcngoKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAnYicgfHwgZXYua2V5ID09PSAnQicgfHwgZXYua2V5ID09PSAnICcpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zaW0udHJpZ2dlckJhY2t3YXNoKCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ2cnIHx8IGV2LmtleSA9PT0gJ0cnKSB7XG4gICAgICAgIHRoaXMuc2ltLnRvZ2dsZUdsb3NzYXJ5KCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ20nIHx8IGV2LmtleSA9PT0gJ00nKSB7XG4gICAgICAgIHRoaXMubXV0ZUJ0bi5jbGljaygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICFuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMpIHJldHVybjtcbiAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuZ2FtZXBhZENvb2xkb3duIC0gZHQpO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICBjb25zdCBwYWQgPSBwYWRzPy5bMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IHMgPSB0aGlzLnNpbS5zdGF0ZTtcbiAgICBjb25zdCBseCA9IHBhZC5heGVzWzBdID8/IDA7XG4gICAgY29uc3QgbHkgPSBwYWQuYXhlc1sxXSA/PyAwO1xuICAgIGlmIChNYXRoLmFicyhseSkgPiAwLjM1ICYmIHRoaXMuZ2FtZXBhZENvb2xkb3duIDw9IDApIHtcbiAgICAgIHRoaXMuc2ltLnNldFB1bXBQcmVzc3VyZShzLnB1bXBQcmVzc3VyZSArIChseSA8IDAgPyAyIDogLTIpKTtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4wODtcbiAgICB9XG4gICAgaWYgKE1hdGguYWJzKGx4KSA+IDAuMzUgJiYgdGhpcy5nYW1lcGFkQ29vbGRvd24gPD0gMCkge1xuICAgICAgdGhpcy5zaW0uc2V0RmVlZFZhbHZlKHMuZmVlZFZhbHZlICsgKGx4ID4gMCA/IDQgOiAtNCkpO1xuICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjA4O1xuICAgIH1cbiAgICBpZiAocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQgJiYgdGhpcy5nYW1lcGFkQ29vbGRvd24gPD0gMCkge1xuICAgICAgdGhpcy5zaW0udHJpZ2dlckJhY2t3YXNoKCk7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMzU7XG4gICAgfVxuICAgIGlmIChwYWQuYnV0dG9uc1sxXT8ucHJlc3NlZCAmJiB0aGlzLmdhbWVwYWRDb29sZG93biA8PSAwKSB7XG4gICAgICB0aGlzLnNpbS50b2dnbGVFcngoKTtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4zNTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclN0YWdlU2VsZWN0b3IoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFnZUJ1dHRvbnNXcmFwLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IHVubG9ja2VkID0gdGhpcy5zaW0uc3RhdGUudW5sb2NrZWRTdGFnZTtcbiAgICBmb3IgKGNvbnN0IHN0YWdlIG9mIFNUQUdFUykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdzdGFnZS1jYXJkJztcbiAgICAgIGNvbnN0IGlzTG9ja2VkID0gc3RhZ2UuaWQgPiB1bmxvY2tlZDtcbiAgICAgIGNvbnN0IGJlc3RLd2ggPSB0aGlzLnNpbS5zdGF0ZS5iZXN0RW5lcmd5QnlTdGFnZVtzdGFnZS5pZF07XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3BhbiBjbGFzcz1cInN0YWdlLWNvZGVcIj4ke3N0YWdlLmNvZGV9JHtpc0xvY2tlZCA/ICcgXHUwMEI3IExPQ0tFRCcgOiAnJ308L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwic3RhZ2UtdGl0bGVcIj4ke3N0YWdlLm5hbWV9PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInN0YWdlLW1ldGFcIj4ke3N0YWdlLmJhc2VTYWxpbml0eX0gZy9MIFx1MDBCNyAke3N0YWdlLnRhcmdldFlpZWxkfSBtXHUwMEIzJHtiZXN0S3doID8gYCBcdTAwQjcgQmVzdCAke2Jlc3RLd2gudG9GaXhlZCgyKX0ga1doL21cdTAwQjNgIDogJyd9PC9zcGFuPlxuICAgICAgYDtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9IGlzTG9ja2VkO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndWknKTtcbiAgICAgICAgdGhpcy5zaW0uc3RhcnRTdGFnZShzdGFnZS5pZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuc3RhZ2VCdXR0b25zV3JhcC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcG9wdWxhdGVHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICBjb25zdCBsaXN0ID0gdGhpcy5lbCgnZ2xvc3NhcnktbGlzdCcpO1xuICAgIGxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBpdGVtIG9mIEdMT1NTQVJZX0VOVFJJRVMpIHtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWl0ZW0nO1xuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS10ZXJtXCI+JHtpdGVtLnRlcm19PC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwiZ2xvc3NhcnktZGVmXCI+JHtpdGVtLnBsYWluRGVmaW5pdGlvbn08L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1ub3RlXCI+UmVhbCBXb3JsZDogJHtpdGVtLnJlYWxXb3JsZE5vdGV9PC9kaXY+XG4gICAgICBgO1xuICAgICAgbGlzdC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNVSSgpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zaW0uc3RhdGU7XG4gICAgY29uc3Qgc3RhZ2UgPSB0aGlzLnNpbS5nZXRTdGFnZSgpO1xuXG4gICAgLy8gU2NyZWVuIG92ZXJsYXlzIHZpc2liaWxpdHlcbiAgICBjb25zdCB3YXNIdWRIaWRkZW4gPSB0aGlzLmh1ZEJhci5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHMuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5jb250cm9sRGVjay5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKTtcbiAgICB0aGlzLmNvbXBsZXRlTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5zY3JlZW4gIT09ICdzdGFnZV9jb21wbGV0ZScpO1xuICAgIGlmICh3YXNIdWRIaWRkZW4gIT09IChzLnNjcmVlbiA9PT0gJ3RpdGxlJykpIHtcbiAgICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpKTtcbiAgICB9XG5cbiAgICAvLyBIVUQgdGVsZW1ldHJ5XG4gICAgdGhpcy5odWRTdGFnZU5hbWUudGV4dENvbnRlbnQgPSBgJHtzdGFnZS5jb2RlfTogJHtzdGFnZS5uYW1lfWA7XG4gICAgdGhpcy5odWRTYWxpbml0eVZhbC50ZXh0Q29udGVudCA9IGAke3MuZmVlZFNhbGluaXR5LnRvRml4ZWQoMSl9IGcvTGA7XG4gICAgdGhpcy5odWRFbmVyZ3lWYWwudGV4dENvbnRlbnQgPSBzLmVuZXJneVBlck0zID4gMCA/IGAke3MuZW5lcmd5UGVyTTMudG9GaXhlZCgyKX1gIDogJ1x1MjAxNCc7XG4gICAgdGhpcy5odWRZaWVsZFZhbC50ZXh0Q29udGVudCA9IGAke3MudG90YWxZaWVsZC50b0ZpeGVkKDApfS8ke3MudGFyZ2V0WWllbGR9IG1cdTAwQjNgO1xuICAgIHRoaXMuaHVkU2NvcmVWYWwudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHMuc2NvcmUpfWA7XG5cbiAgICAvLyBTdGF0dXMgcGlsbFxuICAgIGxldCBzdGF0dXNUZXh0ID0gJ1NUQU5EQlknO1xuICAgIGxldCBzdGF0dXNDbGFzcyA9ICdzdGF0dXMtbmV1dHJhbCc7XG4gICAgaWYgKHMub3BlcmF0aW5nTW9kZSA9PT0gJ29wdGltYWwnKSB7XG4gICAgICBzdGF0dXNUZXh0ID0gJ09QVElNQUwgWk9ORSc7XG4gICAgICBzdGF0dXNDbGFzcyA9ICdzdGF0dXMtb3B0aW1hbCc7XG4gICAgfSBlbHNlIGlmIChzLm9wZXJhdGluZ01vZGUgPT09ICduYXR1cmFsX29zbW9zaXMnKSB7XG4gICAgICBzdGF0dXNUZXh0ID0gJ05BVFVSQUwgT1NNT1NJUyc7XG4gICAgICBzdGF0dXNDbGFzcyA9ICdzdGF0dXMtd2Fybic7XG4gICAgfSBlbHNlIGlmIChzLm9wZXJhdGluZ01vZGUgPT09ICdvdmVyX3ByZXNzdXJlJykge1xuICAgICAgc3RhdHVzVGV4dCA9ICdPVkVSLVBSRVNTVVJFJztcbiAgICAgIHN0YXR1c0NsYXNzID0gJ3N0YXR1cy13YXJuJztcbiAgICB9IGVsc2UgaWYgKHMub3BlcmF0aW5nTW9kZSA9PT0gJ2ZvdWxlZCcpIHtcbiAgICAgIHN0YXR1c1RleHQgPSAnTUVNQlJBTkUgRk9VTEVEJztcbiAgICAgIHN0YXR1c0NsYXNzID0gJ3N0YXR1cy1hbGVydCc7XG4gICAgfSBlbHNlIGlmIChzLm9wZXJhdGluZ01vZGUgPT09ICdiYWNrd2FzaCcpIHtcbiAgICAgIHN0YXR1c1RleHQgPSAnQkFDS1dBU0hJTkcnO1xuICAgICAgc3RhdHVzQ2xhc3MgPSAnc3RhdHVzLWN5YW4nO1xuICAgIH0gZWxzZSBpZiAocy5vcGVyYXRpbmdNb2RlID09PSAnc3ViX29wdGltYWwnKSB7XG4gICAgICBzdGF0dXNUZXh0ID0gJ0xPVyBQUkVTU1VSRSc7XG4gICAgICBzdGF0dXNDbGFzcyA9ICdzdGF0dXMtbmV1dHJhbCc7XG4gICAgfVxuICAgIHRoaXMuaHVkU3RhdHVzUGlsbC50ZXh0Q29udGVudCA9IHN0YXR1c1RleHQ7XG4gICAgdGhpcy5odWRTdGF0dXNQaWxsLmNsYXNzTmFtZSA9IGBodWQtc3RhdHVzLXBpbGwgJHtzdGF0dXNDbGFzc31gO1xuXG4gICAgLy8gQ29udHJvbHMgc3luY1xuICAgIGlmIChOdW1iZXIodGhpcy52YWx2ZVNsaWRlci52YWx1ZSkgIT09IHMuZmVlZFZhbHZlKSB7XG4gICAgICB0aGlzLnZhbHZlU2xpZGVyLnZhbHVlID0gU3RyaW5nKHMuZmVlZFZhbHZlKTtcbiAgICB9XG4gICAgdGhpcy52YWx2ZVZhbHVlRWwudGV4dENvbnRlbnQgPSBgJHtzLmZlZWRWYWx2ZX0lYDtcblxuICAgIGlmIChOdW1iZXIodGhpcy5wdW1wU2xpZGVyLnZhbHVlKSAhPT0gcy5wdW1wUHJlc3N1cmUpIHtcbiAgICAgIHRoaXMucHVtcFNsaWRlci52YWx1ZSA9IFN0cmluZyhzLnB1bXBQcmVzc3VyZSk7XG4gICAgfVxuICAgIHRoaXMucHVtcFZhbHVlRWwudGV4dENvbnRlbnQgPSBgJHtzLnB1bXBQcmVzc3VyZX0gYmFyYDtcbiAgICB0aGlzLnB1bXBWYWx1ZUVsLmNsYXNzTmFtZSA9IGBjdHJsLXZhbCAke3Mub3BlcmF0aW5nTW9kZSA9PT0gJ29wdGltYWwnID8gJ3ZhbC1vcHRpbWFsJyA6IHMub3BlcmF0aW5nTW9kZSA9PT0gJ25hdHVyYWxfb3Ntb3NpcycgPyAndmFsLXdhcm4nIDogJyd9YDtcblxuICAgIC8vIFBvc2l0aW9uIHRoZSBvc21vdGljIHRocmVzaG9sZCB0aWNrIG1hcmtlciBvbiB0aGUgMC4uODAgYmFyIHB1bXAgc2xpZGVyXG4gICAgY29uc3QgdGhyZXNoUGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCAocy5lZmZlY3RpdmVUaHJlc2hvbGQgLyA4MCkgKiAxMDApKTtcbiAgICB0aGlzLnB1bXBUaHJlc2hNYXJrZXIuc3R5bGUubGVmdCA9IGAke3RocmVzaFBjdH0lYDtcblxuICAgIC8vIEVSWCBCdXR0b25cbiAgICB0aGlzLmVyeEJ0bi50ZXh0Q29udGVudCA9IHMuZXJ4RW5hYmxlZCA/ICdFUlggTE9PUDogT04nIDogJ0VSWCBMT09QOiBPRkYnO1xuICAgIHRoaXMuZXJ4QnRuLmNsYXNzTGlzdC50b2dnbGUoJ2lzLWFjdGl2ZScsIHMuZXJ4RW5hYmxlZCk7XG5cbiAgICAvLyBCYWNrd2FzaCBidXR0b24gJiBmb3VsaW5nIHByb2dyZXNzXG4gICAgdGhpcy5iYWNrd2FzaEJ0bi5kaXNhYmxlZCA9IHMuYmFja3dhc2hBY3RpdmU7XG4gICAgdGhpcy5iYWNrd2FzaEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCduZWVkcy1hY3Rpb24nLCAhcy5iYWNrd2FzaEFjdGl2ZSAmJiBzLm1lbWJyYW5lRm91bGluZyA+PSA0NSk7XG4gICAgdGhpcy5iYWNrd2FzaEJ0bi5xdWVyeVNlbGVjdG9yKCcuYnctbGFiZWwnKSEudGV4dENvbnRlbnQgPSBzLmJhY2t3YXNoQWN0aXZlXG4gICAgICA/IGBGTFVTSElORyAoJHtzLmJhY2t3YXNoVGltZXIudG9GaXhlZCgxKX1zKWBcbiAgICAgIDogYEJBQ0tXQVNIICgke01hdGgucm91bmQocy5tZW1icmFuZUZvdWxpbmcpfSUpYDtcbiAgICB0aGlzLmJhY2t3YXNoRmlsbEVsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5taW4oMTAwLCBzLm1lbWJyYW5lRm91bGluZyl9JWA7XG5cbiAgICAvLyBUdXRvcmlhbCBiYXIgJiBjb250cm9sIGhpZ2hsaWdodHNcbiAgICBjb25zdCB0dXRTdGVwID0gcy50dXRvcmlhbEFjdGl2ZSAmJiBzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnID8gVFVUT1JJQUxfU1RFUFNbcy50dXRvcmlhbFN0ZXBJbmRleF0gOiBudWxsO1xuICAgIGNvbnN0IHdhc1R1dEhpZGRlbiA9IHRoaXMudHV0b3JpYWxCYXIuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKTtcbiAgICB0aGlzLnR1dG9yaWFsQmFyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICF0dXRTdGVwKTtcbiAgICBpZiAod2FzVHV0SGlkZGVuICE9PSAhdHV0U3RlcCkge1xuICAgICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMucmVuZGVyZXIucmVzaXplKCkpO1xuICAgIH1cbiAgICB0aGlzLmVsKCdjdHJsLXZhbHZlLWdyb3VwJykuY2xhc3NMaXN0LnRvZ2dsZSgndHV0LXB1bHNlJywgdHV0U3RlcD8uaGlnaGxpZ2h0VGFyZ2V0ID09PSAndmFsdmUnKTtcbiAgICB0aGlzLmVsKCdjdHJsLXB1bXAtZ3JvdXAnKS5jbGFzc0xpc3QudG9nZ2xlKCd0dXQtcHVsc2UnLCB0dXRTdGVwPy5oaWdobGlnaHRUYXJnZXQgPT09ICdwdW1wJyk7XG4gICAgdGhpcy5lbCgnY3RybC1lcngtZ3JvdXAnKS5jbGFzc0xpc3QudG9nZ2xlKCd0dXQtcHVsc2UnLCB0dXRTdGVwPy5oaWdobGlnaHRUYXJnZXQgPT09ICdlcngnKTtcbiAgICB0aGlzLmVsKCdjdHJsLWJ3LWdyb3VwJykuY2xhc3NMaXN0LnRvZ2dsZSgndHV0LXB1bHNlJywgdHV0U3RlcD8uaGlnaGxpZ2h0VGFyZ2V0ID09PSAnYmFja3dhc2gnKTtcblxuICAgIGlmICh0dXRTdGVwKSB7XG4gICAgICB0aGlzLmVsKCd0dXQtc3RlcC1iYWRnZScpLnRleHRDb250ZW50ID0gYEdVSURFRCBEUlktUlVOICR7dHV0U3RlcC5zdGVwTnVtYmVyfS8ke1RVVE9SSUFMX1NURVBTLmxlbmd0aH1gO1xuICAgICAgdGhpcy5lbCgndHV0LXRpdGxlJykudGV4dENvbnRlbnQgPSB0dXRTdGVwLnRpdGxlO1xuICAgICAgdGhpcy5lbCgndHV0LWJvZHknKS50ZXh0Q29udGVudCA9IHR1dFN0ZXAuYm9keTtcbiAgICAgIHRoaXMuZWwoJ3R1dC1oaW50JykudGV4dENvbnRlbnQgPSB0dXRTdGVwLmFjdGlvbkhpbnQ7XG4gICAgICB0aGlzLmVsKCd0dXQtbmV4dC1idG4nKS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB0dXRTdGVwLmlkICE9PSAndHV0X29zbW9zaXMnKTtcbiAgICB9XG5cbiAgICAvLyBNYWludGVuYW5jZSBFdmVudCBvciBTdGF0dXMgQmFubmVyXG4gICAgaWYgKHMuc2NyZWVuID09PSAncGxheWluZycgJiYgcy5hY3RpdmVFdmVudCkge1xuICAgICAgdGhpcy5ldmVudEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZXZlbnRCYW5uZXIuY2xhc3NOYW1lID0gJ2V2ZW50LWJhbm5lciB0b25lLWFsZXJ0JztcbiAgICAgIHRoaXMuZXZlbnRCYW5uZXIudGV4dENvbnRlbnQgPSBgXHUyNkEwICR7cy5hY3RpdmVFdmVudC50aXRsZX0gXHUyMDE0ICR7cy5hY3RpdmVFdmVudC5zaG9ydEhpbnR9ICgke01hdGguY2VpbChzLmFjdGl2ZUV2ZW50LnRpbWVSZW1haW5pbmcpfXMpYDtcbiAgICB9IGVsc2UgaWYgKHMuc2NyZWVuID09PSAncGxheWluZycgJiYgcy5zdGF0dXNCYW5uZXIpIHtcbiAgICAgIHRoaXMuZXZlbnRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmV2ZW50QmFubmVyLmNsYXNzTmFtZSA9IGBldmVudC1iYW5uZXIgdG9uZS0ke3Muc3RhdHVzQmFubmVyVG9uZX1gO1xuICAgICAgdGhpcy5ldmVudEJhbm5lci50ZXh0Q29udGVudCA9IHMuc3RhdHVzQmFubmVyO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmV2ZW50QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIENvbnRleHR1YWwgRXhwbGFuYXRpb24gUG9wdXBcbiAgICB0aGlzLnBvcHVwTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXMuYWN0aXZlUG9wdXApO1xuICAgIGlmIChzLmFjdGl2ZVBvcHVwKSB7XG4gICAgICB0aGlzLmVsKCdwb3B1cC1iYWRnZScpLnRleHRDb250ZW50ID0gcy5hY3RpdmVQb3B1cC5iYWRnZTtcbiAgICAgIHRoaXMuZWwoJ3BvcHVwLXRpdGxlJykudGV4dENvbnRlbnQgPSBzLmFjdGl2ZVBvcHVwLnRpdGxlO1xuICAgICAgdGhpcy5lbCgncG9wdXAtc3VtbWFyeScpLnRleHRDb250ZW50ID0gcy5hY3RpdmVQb3B1cC5zdW1tYXJ5O1xuICAgICAgdGhpcy5lbCgncG9wdXAtc2NpZW5jZScpLnRleHRDb250ZW50ID0gcy5hY3RpdmVQb3B1cC5zY2llbmNlRmFjdDtcbiAgICAgIHRoaXMuZWwoJ3BvcHVwLXRpcCcpLnRleHRDb250ZW50ID0gcy5hY3RpdmVQb3B1cC50aXA7XG4gICAgfVxuXG4gICAgLy8gR2xvc3NhcnkgTW9kYWxcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXMuZ2xvc3NhcnlPcGVuKTtcblxuICAgIC8vIFN0YWdlIENvbXBsZXRlIE1vZGFsXG4gICAgaWYgKHMuc2NyZWVuID09PSAnc3RhZ2VfY29tcGxldGUnKSB7XG4gICAgICBjb25zdCBncmFkZSA9IHRoaXMuc2ltLmdldEdyYWRlKCk7XG4gICAgICB0aGlzLmVsKCdjb21wbGV0ZS1zdGFnZS10aXRsZScpLnRleHRDb250ZW50ID0gYCR7c3RhZ2UuY29kZX06ICR7c3RhZ2UubmFtZX0gQ29tcGxldGUhYDtcbiAgICAgIGNvbnN0IGdyYWRlRWwgPSB0aGlzLmVsKCdjb21wbGV0ZS1ncmFkZScpO1xuICAgICAgZ3JhZGVFbC50ZXh0Q29udGVudCA9IGdyYWRlLmxldHRlcjtcbiAgICAgIGdyYWRlRWwuc3R5bGUuY29sb3IgPSBncmFkZS5jb2xvcjtcbiAgICAgIHRoaXMuZWwoJ2NvbXBsZXRlLWdyYWRlLWxhYmVsJykudGV4dENvbnRlbnQgPSBncmFkZS5sYWJlbDtcbiAgICAgIHRoaXMuZWwoJ2NvbXBsZXRlLXlpZWxkJykudGV4dENvbnRlbnQgPSBgJHtzLnRvdGFsWWllbGQudG9GaXhlZCgwKX0gbVx1MDBCM2A7XG4gICAgICB0aGlzLmVsKCdjb21wbGV0ZS1lbmVyZ3knKS50ZXh0Q29udGVudCA9IGAke3MuYXZnRW5lcmd5UGVyTTMudG9GaXhlZCgyKX0ga1doL21cdTAwQjNgO1xuICAgICAgdGhpcy5lbCgnY29tcGxldGUtdXB0aW1lJykudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKChzLm9wdGltYWxUaW1lU2VjIC8gTWF0aC5tYXgoMSwgcy5zaGlmdFRpbWVTZWMpKSAqIDEwMCl9JWA7XG4gICAgICB0aGlzLmVsKCdjb21wbGV0ZS1zY29yZScpLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzLnNjb3JlKX1gO1xuICAgICAgY29uc3QgbmV4dEJ0biA9IHRoaXMuZWwoJ2NvbXBsZXRlLW5leHQtYnRuJyk7XG4gICAgICBuZXh0QnRuLnRleHRDb250ZW50ID0gcy5zdGFnZUluZGV4ICsgMSA8IFNUQUdFUy5sZW5ndGggPyAnTkVYVCBTSElGVCBcdTI1QjYnIDogJ1JFUExBWSBMQUInO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbG9vcChub3c6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgKG5vdyAtIHRoaXMubGFzdFRpbWUpIC8gMTAwMCkpO1xuICAgIHRoaXMubGFzdFRpbWUgPSBub3c7XG5cbiAgICB0aGlzLnBvbGxHYW1lcGFkKGR0KTtcbiAgICB0aGlzLnNpbS5zdGVwKGR0KTtcbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcihkdCk7XG5cbiAgICAvLyBEeW5hbWljIHB1bXAgaHVtXG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnN0YXRlO1xuICAgIHRoaXMuYXVkaW8udXBkYXRlUHVtcEh1bShcbiAgICAgIHMucHVtcFByZXNzdXJlLFxuICAgICAgcy5mZWVkVmFsdmUsXG4gICAgICBzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFzLnBhdXNlZCAmJiAhcy5hY3RpdmVQb3B1cCAmJiAhcy5nbG9zc2FyeU9wZW4sXG4gICAgKTtcblxuICAgIC8vIFJlZnJlc2ggRE9NIG51bWJlcnMgYXQgfjEwIEh6IHRvIHN0YXkgY3Jpc3AgYW5kIGxpZ2h0d2VpZ2h0XG4gICAgdGhpcy51aUFjY3VtICs9IGR0O1xuICAgIGlmICh0aGlzLnVpQWNjdW0gPj0gMC4xKSB7XG4gICAgICB0aGlzLnVpQWNjdW0gPSAwO1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICB9XG5cbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIGNvbnN0IHMgPSBzZWxmLnNpbS5zdGF0ZTtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBzY3JlZW46IHMuc2NyZWVuLFxuICAgICAgICAgIHNjb3JlOiBNYXRoLnJvdW5kKHMuc2NvcmUpLFxuICAgICAgICAgIGxpdmVzOiAzLFxuICAgICAgICAgIHN0YWdlOiBzLnN0YWdlSW5kZXgsXG4gICAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgICBmZWVkVmFsdmU6IHMuZmVlZFZhbHZlLFxuICAgICAgICAgICAgcHVtcFByZXNzdXJlOiBzLnB1bXBQcmVzc3VyZSxcbiAgICAgICAgICAgIGVyeEVuYWJsZWQ6IHMuZXJ4RW5hYmxlZCxcbiAgICAgICAgICAgIGJhY2t3YXNoQWN0aXZlOiBzLmJhY2t3YXNoQWN0aXZlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgbWV0cmljczoge1xuICAgICAgICAgICAgZmVlZFNhbGluaXR5OiBzLmZlZWRTYWxpbml0eSxcbiAgICAgICAgICAgIG9zbW90aWNUaHJlc2hvbGQ6IHMub3Ntb3RpY1RocmVzaG9sZCxcbiAgICAgICAgICAgIGVmZmVjdGl2ZVRocmVzaG9sZDogcy5lZmZlY3RpdmVUaHJlc2hvbGQsXG4gICAgICAgICAgICBtZW1icmFuZUZvdWxpbmc6IE1hdGgucm91bmQocy5tZW1icmFuZUZvdWxpbmcgKiAxMCkgLyAxMCxcbiAgICAgICAgICAgIHB1cmVXYXRlckZsb3c6IHMucHVyZVdhdGVyRmxvdyxcbiAgICAgICAgICAgIHRvdGFsWWllbGQ6IE1hdGgucm91bmQocy50b3RhbFlpZWxkICogMTApIC8gMTAsXG4gICAgICAgICAgICB0YXJnZXRZaWVsZDogcy50YXJnZXRZaWVsZCxcbiAgICAgICAgICAgIGVuZXJneVBlck0zOiBzLmVuZXJneVBlck0zLFxuICAgICAgICAgICAgb3BlcmF0aW5nTW9kZTogcy5vcGVyYXRpbmdNb2RlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgdHV0b3JpYWxBY3RpdmU6IHMudHV0b3JpYWxBY3RpdmUsXG4gICAgICAgICAgdHV0b3JpYWxTdGVwOiBzLnR1dG9yaWFsU3RlcEluZGV4LFxuICAgICAgICAgIGFjdGl2ZUV2ZW50OiBzLmFjdGl2ZUV2ZW50Py50eXBlID8/IG51bGwsXG4gICAgICAgICAgYWN0aXZlUG9wdXA6IHMuYWN0aXZlUG9wdXA/LmlkID8/IG51bGwsXG4gICAgICAgIH07XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IHN0ZXBEdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zaW0uc3RlcChzdGVwRHQpO1xuICAgICAgICB9XG4gICAgICAgIHNlbGYucmVuZGVyZXIucmVuZGVyKDAuMDE2KTtcbiAgICAgICAgc2VsZi5zeW5jVUkoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5zaW0uc3RhdGUucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIHNlbGYuc2ltLnN0YXRlLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHNldENvbnRyb2xzKHBhcnRpYWwpIHtcbiAgICAgICAgaWYgKHR5cGVvZiBwYXJ0aWFsLmZlZWRWYWx2ZSA9PT0gJ251bWJlcicpIHNlbGYuc2ltLnNldEZlZWRWYWx2ZShwYXJ0aWFsLmZlZWRWYWx2ZSk7XG4gICAgICAgIGlmICh0eXBlb2YgcGFydGlhbC5wdW1wUHJlc3N1cmUgPT09ICdudW1iZXInKSBzZWxmLnNpbS5zZXRQdW1wUHJlc3N1cmUocGFydGlhbC5wdW1wUHJlc3N1cmUpO1xuICAgICAgICBpZiAodHlwZW9mIHBhcnRpYWwuZXJ4RW5hYmxlZCA9PT0gJ2Jvb2xlYW4nKSBzZWxmLnNpbS50b2dnbGVFcngocGFydGlhbC5lcnhFbmFibGVkKTtcbiAgICAgIH0sXG4gICAgICB0cmlnZ2VyQmFja3dhc2goKSB7XG4gICAgICAgIHNlbGYuc2ltLnRyaWdnZXJCYWNrd2FzaCgpO1xuICAgICAgfSxcbiAgICAgIGRpc21pc3NQb3B1cCgpIHtcbiAgICAgICAgc2VsZi5zaW0uZGlzbWlzc1BvcHVwKCk7XG4gICAgICB9LFxuICAgICAgc2tpcFR1dG9yaWFsKCkge1xuICAgICAgICBzZWxmLnNpbS5za2lwVHV0b3JpYWwoKTtcbiAgICAgIH0sXG4gICAgICB0cmlnZ2VyRXZlbnQodHlwZTogRXZlbnRUeXBlKSB7XG4gICAgICAgIHNlbGYuc2ltLnRyaWdnZXJNYWludGVuYW5jZUV2ZW50KHR5cGUpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0U3RhZ2UoaW5kZXg6IG51bWJlcikge1xuICAgICAgICBzZWxmLnNpbS5zdGFydFN0YWdlKGluZGV4KTtcbiAgICAgIH0sXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxuXG4gIHB1YmxpYyBkZXN0cm95KCk6IHZvaWQge1xuICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG5cbmNvbnN0IGFwcCA9IG5ldyBPc21vdGljTGFiQXBwKCk7XG52b2lkIGFwcC5pbml0KCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVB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RTtBQUFBLGNBQ3RCLGlCQUFpQixLQUFLLE1BQU0sRUFBRSxrQkFBa0IsRUFBRSxJQUFJO0FBQUEsY0FDdEQsZUFBZSxFQUFFO0FBQUEsY0FDakIsWUFBWSxLQUFLLE1BQU0sRUFBRSxhQUFhLEVBQUUsSUFBSTtBQUFBLGNBQzVDLGFBQWEsRUFBRTtBQUFBLGNBQ2YsYUFBYSxFQUFFO0FBQUEsY0FDZixlQUFlLEVBQUU7QUFBQSxZQUNuQjtBQUFBLFlBQ0EsZ0JBQWdCLEVBQUU7QUFBQSxZQUNsQixjQUFjLEVBQUU7QUFBQSxZQUNoQixhQUFhLEVBQUUsYUFBYSxRQUFRO0FBQUEsWUFDcEMsYUFBYSxFQUFFLGFBQWEsTUFBTTtBQUFBLFVBQ3BDO0FBQUEsUUFDRjtBQUFBLFFBQ0EsSUFBSSxTQUFpQjtBQUNuQixnQkFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxXQUFXLElBQUksR0FBRyxDQUFDO0FBQ3hELGdCQUFNLFNBQVMsVUFBVTtBQUN6QixtQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsaUJBQUssSUFBSSxLQUFLLE1BQU07QUFBQSxVQUN0QjtBQUNBLGVBQUssU0FBUyxPQUFPLEtBQUs7QUFDMUIsZUFBSyxPQUFPO0FBQUEsUUFDZDtBQUFBLFFBQ0EsUUFBUTtBQUNOLGVBQUssSUFBSSxNQUFNLFNBQVM7QUFBQSxRQUMxQjtBQUFBLFFBQ0EsU0FBUztBQUNQLGVBQUssSUFBSSxNQUFNLFNBQVM7QUFBQSxRQUMxQjtBQUFBLFFBQ0EsWUFBWSxTQUFTO0FBQ25CLGNBQUksT0FBTyxRQUFRLGNBQWMsU0FBVSxNQUFLLElBQUksYUFBYSxRQUFRLFNBQVM7QUFDbEYsY0FBSSxPQUFPLFFBQVEsaUJBQWlCLFNBQVUsTUFBSyxJQUFJLGdCQUFnQixRQUFRLFlBQVk7QUFDM0YsY0FBSSxPQUFPLFFBQVEsZUFBZSxVQUFXLE1BQUssSUFBSSxVQUFVLFFBQVEsVUFBVTtBQUFBLFFBQ3BGO0FBQUEsUUFDQSxrQkFBa0I7QUFDaEIsZUFBSyxJQUFJLGdCQUFnQjtBQUFBLFFBQzNCO0FBQUEsUUFDQSxlQUFlO0FBQ2IsZUFBSyxJQUFJLGFBQWE7QUFBQSxRQUN4QjtBQUFBLFFBQ0EsZUFBZTtBQUNiLGVBQUssSUFBSSxhQUFhO0FBQUEsUUFDeEI7QUFBQSxRQUNBLGFBQWEsTUFBaUI7QUFDNUIsZUFBSyxJQUFJLHdCQUF3QixJQUFJO0FBQUEsUUFDdkM7QUFBQSxRQUNBLFdBQVcsT0FBZTtBQUN4QixlQUFLLElBQUksV0FBVyxLQUFLO0FBQUEsUUFDM0I7QUFBQSxNQUNGO0FBQ0EsYUFBTyxPQUFPO0FBQUEsSUFDaEI7QUFBQSxJQUVPLFVBQWdCO0FBQ3JCLDJCQUFxQixLQUFLLEtBQUs7QUFDL0IsV0FBSyxNQUFNLFFBQVE7QUFBQSxJQUNyQjtBQUFBLEVBQ0Y7QUFFQSxNQUFNLE1BQU0sSUFBSSxjQUFjO0FBQzlCLE9BQUssSUFBSSxLQUFLOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiRXZlbnRFbWl0dGVyIl0KfQo=
