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

  // src/audioManager.ts
  var OpsAudio = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "cipher_shield_fortress_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async initAndUnlock() {
      await this.audio.unlock();
      if (!this.bgmLoaded) {
        this.bgmLoaded = true;
        await this.audio.load({
          bgm: "assets/audio/bgm_cyber_ops.mp3"
        });
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    toggleMute() {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    synth(fn) {
      if (this.audio.isMuted()) return;
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || ctx.state !== "running") return;
      try {
        fn(ctx, dest, ctx.currentTime);
      } catch {
      }
    }
    playClick() {
      this.synth((ctx, dest, now) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(680, now);
        osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.065);
        osc.connect(gain).connect(dest);
        osc.start(now);
        osc.stop(now + 0.07);
      });
    }
    playAlert() {
      this.synth((ctx, dest, now) => {
        for (let i = 0; i < 2; i++) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const t = now + i * 0.13;
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(520, t);
          osc.frequency.linearRampToValueAtTime(760, t + 0.09);
          gain.gain.setValueAtTime(0.08, t);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.11);
          osc.connect(gain).connect(dest);
          osc.start(t);
          osc.stop(t + 0.12);
        }
      });
    }
    playShieldSuccess() {
      this.synth((ctx, dest, now) => {
        const notes = [523.25, 659.25, 783.99];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const t = now + idx * 0.055;
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.16, t);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.22);
          osc.connect(gain).connect(dest);
          osc.start(t);
          osc.stop(t + 0.24);
        });
      });
    }
    playBanhammer() {
      this.synth((ctx, dest, now) => {
        const bass = ctx.createOscillator();
        const bassGain = ctx.createGain();
        bass.type = "sine";
        bass.frequency.setValueAtTime(175, now);
        bass.frequency.exponentialRampToValueAtTime(42, now + 0.24);
        bassGain.gain.setValueAtTime(0.42, now);
        bassGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.28);
        bass.connect(bassGain).connect(dest);
        bass.start(now);
        bass.stop(now + 0.3);
        const clang = ctx.createOscillator();
        const clangGain = ctx.createGain();
        clang.type = "square";
        clang.frequency.setValueAtTime(420, now);
        clang.frequency.exponentialRampToValueAtTime(210, now + 0.14);
        clangGain.gain.setValueAtTime(0.14, now);
        clangGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.16);
        clang.connect(clangGain).connect(dest);
        clang.start(now);
        clang.stop(now + 0.17);
      });
    }
    playTlsWarning() {
      this.synth((ctx, dest, now) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(330, now + 0.11);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.26);
        osc.connect(gain).connect(dest);
        osc.start(now);
        osc.stop(now + 0.28);
      });
    }
    playBadgeUnlock() {
      this.synth((ctx, dest, now) => {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const t = now + idx * 0.085;
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.2, t);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.32);
          osc.connect(gain).connect(dest);
          osc.start(t);
          osc.stop(t + 0.34);
        });
      });
    }
    playBreach() {
      this.synth((ctx, dest, now) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.linearRampToValueAtTime(110, now + 0.32);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.35);
        osc.connect(gain).connect(dest);
        osc.start(now);
        osc.stop(now + 0.36);
      });
    }
  };

  // src/canvasVisualizer.ts
  var CanvasVisualizer = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    images = {};
    loaded = {};
    particles = [];
    ripples = [];
    slams = [];
    breachFlash = 0;
    ambientDots = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize 2D canvas context");
      this.ctx = ctx;
      this.loadImage("bg", "assets/backgrounds/ops_bg.png");
      this.loadImage("shield", "assets/sprites/shield_fortress.png");
      this.loadImage("padlock", "assets/sprites/cracked_padlock.png");
      this.loadImage("beacon", "assets/sprites/warning_beacon.png");
      this.loadImage("banhammer", "assets/sprites/ip_banhammer.png");
      this.loadImage("gold_badge", "assets/sprites/gold_badge.png");
      for (let i = 0; i < 36; i++) {
        this.ambientDots.push({
          x: Math.random(),
          y: Math.random(),
          speed: 0.015 + Math.random() * 0.035,
          size: 1.5 + Math.random() * 2.5,
          alpha: 0.15 + Math.random() * 0.35
        });
      }
      this.resize();
    }
    loadImage(key, src) {
      const img = new Image();
      img.onload = () => {
        this.loaded[key] = true;
      };
      img.src = src;
      this.images[key] = img;
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(320, window.innerHeight);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    triggerShieldSuccess() {
      const cx = this.width * 0.52;
      const cy = this.height * 0.5;
      this.ripples.push({
        x: cx,
        y: cy,
        radius: 26,
        maxRadius: Math.min(this.width, this.height) * 0.34,
        life: 0.65,
        maxLife: 0.65,
        color: "#22d3ee"
      });
      this.spawnBurst(cx, cy, "#34d399", 18, false);
    }
    triggerBanhammer() {
      const cx = this.width * 0.52;
      const cy = this.height * 0.48;
      this.slams.push({
        x: cx,
        y: cy,
        elapsed: 0,
        duration: 0.85,
        spriteKey: "banhammer"
      });
      this.ripples.push({
        x: cx,
        y: cy,
        radius: 20,
        maxRadius: Math.min(this.width, this.height) * 0.36,
        life: 0.7,
        maxLife: 0.7,
        color: "#f43f5e"
      });
      this.spawnBurst(cx, cy, "#fb7185", 28, false);
      this.spawnBurst(cx, cy, "#38bdf8", 12, false);
    }
    triggerBadgeSparkle() {
      const cx = this.width * 0.5;
      const cy = this.height * 0.42;
      this.slams.push({
        x: cx,
        y: cy,
        elapsed: 0,
        duration: 1.25,
        spriteKey: "gold_badge"
      });
      this.ripples.push({
        x: cx,
        y: cy,
        radius: 28,
        maxRadius: Math.min(this.width, this.height) * 0.4,
        life: 0.9,
        maxLife: 0.9,
        color: "#fbbf24"
      });
      this.spawnBurst(cx, cy, "#fcd34d", 36, true);
    }
    triggerBreach() {
      this.breachFlash = 0.65;
      const cx = this.width * 0.52;
      const cy = this.height * 0.5;
      this.ripples.push({
        x: cx,
        y: cy,
        radius: 18,
        maxRadius: Math.min(this.width, this.height) * 0.42,
        life: 0.75,
        maxLife: 0.75,
        color: "#ef4444"
      });
      this.spawnBurst(cx, cy, "#ef4444", 24, false);
    }
    spawnBurst(x, y, color, count, sparkle) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.45;
        const speed = 70 + Math.random() * 190;
        const maxLife = 0.45 + Math.random() * 0.55;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: maxLife,
          maxLife,
          size: sparkle ? 3 + Math.random() * 4.5 : 2 + Math.random() * 3.5,
          color,
          sparkle
        });
      }
    }
    update(dt) {
      this.time += dt;
      if (this.breachFlash > 0) {
        this.breachFlash = Math.max(0, this.breachFlash - dt * 1.4);
      }
      for (const d of this.ambientDots) {
        d.x += d.speed * dt;
        if (d.x > 1.05) {
          d.x = -0.05;
          d.y = Math.random();
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.life -= dt;
        const t = 1 - Math.max(0, r.life / r.maxLife);
        r.radius = 20 + (r.maxRadius - 20) * (1 - Math.pow(1 - t, 3));
        if (r.life <= 0) this.ripples.splice(i, 1);
      }
      for (let i = this.slams.length - 1; i >= 0; i--) {
        const s = this.slams[i];
        s.elapsed += dt;
        if (s.elapsed >= s.duration) this.slams.splice(i, 1);
      }
    }
    render(screen, packets, integrity, activePacketId) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      ctx.fillStyle = "#0b1026";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.loaded.bg) {
        const img = this.images.bg;
        const scale = Math.max(this.width / img.width, this.height / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.save();
        ctx.globalAlpha = screen === "title" ? 0.82 : 0.45;
        ctx.drawImage(img, (this.width - dw) * 0.5, (this.height - dh) * 0.5, dw, dh);
        ctx.restore();
      }
      ctx.save();
      for (const d of this.ambientDots) {
        const px = d.x * this.width;
        const py = d.y * this.height;
        ctx.fillStyle = `rgba(56, 189, 248, ${d.alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, d.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      if (screen === "title") {
        this.renderTitleBackdrop();
      } else {
        this.renderLiveNetworkBackground(packets, integrity, activePacketId);
      }
      for (const r of this.ripples) {
        const alpha = Math.max(0, r.life / r.maxLife) * 0.65;
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        if (p.sparkle) {
          ctx.translate(p.x, p.y);
          ctx.rotate(this.time * 4 + p.size);
          ctx.fillRect(-p.size, -p.size * 0.25, p.size * 2, p.size * 0.5);
          ctx.fillRect(-p.size * 0.25, -p.size, p.size * 0.5, p.size * 2);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      for (const s of this.slams) {
        const img = this.images[s.spriteKey];
        if (!this.loaded[s.spriteKey] || !img) continue;
        const t = s.elapsed / s.duration;
        const alpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(s.x, s.y);
        if (s.spriteKey === "banhammer") {
          const swing = t < 0.25 ? -0.9 + t / 0.25 * 1.15 : 0.25 * Math.exp(-(t - 0.25) * 6);
          const scale = t < 0.25 ? 0.75 + t / 0.25 * 0.35 : 1.05;
          ctx.rotate(swing);
          ctx.scale(scale, scale);
          ctx.drawImage(img, -64, -64, 128, 128);
        } else {
          const pop = t < 0.2 ? 0.4 + t / 0.2 * 0.75 : 1 + Math.sin(t * 10) * 0.04;
          ctx.scale(pop, pop);
          ctx.drawImage(img, -68, -68, 136, 136);
        }
        ctx.restore();
      }
      if (this.breachFlash > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(239, 68, 68, ${this.breachFlash * 0.28})`;
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.restore();
      }
    }
    renderTitleBackdrop() {
      const ctx = this.ctx;
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      const baseR = Math.min(this.width, this.height) * 0.34;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = "rgba(34, 211, 238, 0.22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, baseR + Math.sin(this.time * 1.8) * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.save();
      ctx.rotate(this.time * 0.25);
      ctx.strokeStyle = "rgba(99, 102, 241, 0.32)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      const orbitCount = 6;
      for (let i = 0; i < orbitCount; i++) {
        const ang = this.time * 0.45 + i * Math.PI * 2 / orbitCount;
        const ox = Math.cos(ang) * baseR * 0.92;
        const oy = Math.sin(ang) * baseR * 0.92;
        ctx.fillStyle = i % 2 === 0 ? "rgba(34, 211, 238, 0.7)" : "rgba(251, 191, 36, 0.7)";
        ctx.beginPath();
        ctx.arc(ox, oy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    renderLiveNetworkBackground(packets, integrity, activePacketId) {
      const ctx = this.ctx;
      const cx = this.width * 0.5;
      const cy = this.height * 0.52;
      const shieldSize = Math.min(this.width, this.height) * 0.24;
      ctx.save();
      ctx.globalAlpha = 0.16;
      const ringColor = integrity > 50 ? "#22d3ee" : integrity > 25 ? "#fbbf24" : "#ef4444";
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, shieldSize * 0.9 + Math.sin(this.time * 2.5) * 5, 0, Math.PI * 2);
      ctx.stroke();
      if (this.loaded.shield) {
        ctx.drawImage(
          this.images.shield,
          cx - shieldSize * 0.5,
          cy - shieldSize * 0.5,
          shieldSize,
          shieldSize
        );
      }
      ctx.restore();
      const hasBruteForce = packets.some((p) => p.threatType === "bruteforce");
      if (hasBruteForce) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 10);
        ctx.save();
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.14 + pulse * 0.22})`;
        ctx.lineWidth = 8;
        ctx.strokeRect(4, 4, this.width - 8, this.height - 8);
        ctx.restore();
      }
      for (const pkt of packets) {
        const progress = 1 - Math.max(0, Math.min(1, pkt.timeRemaining / pkt.maxTime));
        const yRatio = 0.24 + pkt.lane % 4 * 0.18;
        const px = this.width * (0.06 + progress * 0.88);
        const py = this.height * yRatio;
        const isSelected = pkt.id === activePacketId;
        ctx.save();
        ctx.globalAlpha = isSelected ? 0.55 : 0.24;
        const color = pkt.threatType === "safe" ? "#34d399" : pkt.threatType === "mitm" ? "#f59e0b" : pkt.threatType === "bruteforce" ? "#f43f5e" : "#38bdf8";
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, py, isSelected ? 9 : 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/content.ts
  var CONCEPT_WIZARDS = {
    welcome: {
      id: "welcome",
      threatKey: "welcome",
      badgeLabel: "BLUE-TEAM BRIEFING",
      title: "Welcome to Cipher Shield Fortress!",
      plainSummary: "You are the cybersecurity architect protecting Oakridge Academy\u2019s School Portal. Students, teachers, and parents rely on you to let safe traffic in while stopping cyber attackers.",
      howToSpot: [
        "Watch the Incoming Traffic Queue on the left \u2014 every request travels toward the Portal Core.",
        "Click or tap any request to open it in the Evidence Inspector.",
        "Check its Query, TLS Padlock, Login Rate, and Permissions before choosing a defense tool!"
      ],
      howToDefend: "Let\u2019s start with a quick hands-on drill: inspect Maya Chen\u2019s safe student login and click APPROVE SAFE.",
      realWorldNote: "Real Security Operations Centers (SOCs) monitor live dashboards just like this to keep schools, hospitals, and websites safe.",
      actionLabel: "START GUIDED DRILL"
    },
    sqli: {
      id: "sqli",
      threatKey: "sqli",
      badgeLabel: "NEW THREAT \u2022 SQL INJECTION",
      title: "Sneaky Code in a Login Box (SQL Injection)",
      plainSummary: "An attacker typed database commands like ' OR '1'='1' -- into a login box, trying to trick the school database into letting them in without a password!",
      howToSpot: [
        "Look at the Query / Payload box for weird symbols like single quotes ('), OR 1=1, UNION SELECT, or double dashes (--).",
        "Normal usernames only have letters, numbers, or dots \u2014 never database commands."
      ],
      howToDefend: "Use the INPUT SANITIZER tool to replace the raw text with a Parameterized Query, which treats user input strictly as plain data.",
      realWorldNote: "In real apps, developers use parameterized queries (prepared statements) so form inputs can never rewrite database instructions.",
      actionLabel: "GOT IT \u2014 SANITIZE IT!"
    },
    mitm: {
      id: "mitm",
      threatKey: "mitm",
      badgeLabel: "NEW THREAT \u2022 MAN-IN-THE-MIDDLE (MITM)",
      title: "Cracked Padlock: Untrusted Connection!",
      plainSummary: "Someone is trying to eavesdrop between a student\u2019s laptop and the school portal! Because they don\u2019t have the school\u2019s secret private key, their TLS certificate is fake or broken.",
      howToSpot: [
        "Spot the CRACKED GLOWING PADLOCK icon on the packet and in the Certificate Chain panel.",
        "Check the Certificate Issuer and Domain: look for Self-Signed, Expired, or mismatched domains like oakridge-free-wifi.xyz."
      ],
      howToDefend: "Use the TLS VERIFIER tool. It will pause the untrusted stream with a Secure Warning Block so you can verify why the chain failed and block the eavesdropper.",
      realWorldNote: "Always check for the unbroken padlock and exact web address (https://) in your browser before entering passwords on public Wi-Fi!",
      actionLabel: "GOT IT \u2014 VERIFY TLS!"
    },
    bruteforce: {
      id: "bruteforce",
      threatKey: "bruteforce",
      badgeLabel: "NEW THREAT \u2022 BRUTE-FORCE CRACKING",
      title: "Flashing Red Beacon: Password Flood!",
      plainSummary: "An automated bot is guessing hundreds of passwords per minute to break into an account! Weak or unsalted passwords get cracked fast when attackers try millions of combinations.",
      howToSpot: [
        "Watch for FLASHING RED WARNING LIGHTS and abnormal login speeds (like 320\u2013950 req/min).",
        "Check the Password Security field for Unsalted Hash or Repeated Failed Logins from one IP."
      ],
      howToDefend: "Use SALT + BANHAMMER to enforce Salted Password Hashing (adding unique random data to every password) and slam the IP Banhammer to instantly block the attacker\u2019s IP address!",
      realWorldNote: "Use long, unique passphrases (12+ characters) and two-factor authentication (2FA) so bots can\u2019t guess your real-world accounts.",
      actionLabel: "GOT IT \u2014 READY BANHAMMER!"
    },
    privilege: {
      id: "privilege",
      threatKey: "privilege",
      badgeLabel: "NEW SYSTEM \u2022 LEAST-PRIVILEGE ACCESS",
      title: "Too Many Keys! (Over-Privileged Access)",
      plainSummary: "A guest, student, or club account is requesting powerful admin permissions like ADMIN_ROOT or DELETE_DATABASE that they don\u2019t need for their job.",
      howToSpot: [
        "Compare the Sender Role (e.g., Student or Guest) with the Requested Permissions tags.",
        "Red/amber tags like ADMIN_ROOT, EDIT_ALL_GRADES, or EXPORT_ALL_USERS are major red flags!"
      ],
      howToDefend: "Use the LEAST PRIVILEGE tool to lock down permissions so each person only gets the exact access they need \u2014 nothing extra.",
      realWorldNote: "Even at home, use standard (non-admin) accounts for everyday browsing and only grant apps the permissions they truly need.",
      actionLabel: "GOT IT \u2014 LOCK PERMISSIONS!"
    }
  };
  var GOLD_BADGES = [
    {
      id: "query_guardian",
      name: "Query Guardian",
      subtitle: "Neutralized your first SQL Injection",
      tipTitle: "Real-World Security Tip: Never Trust Raw Input",
      realWorldTip: "Websites stay safe when they separate user text from code using parameterized queries \u2014 just like putting a letter inside a sealed envelope instead of writing commands on the outside."
    },
    {
      id: "trust_chain_keeper",
      name: "Trust Chain Keeper",
      subtitle: "Blocked an untrusted MITM certificate",
      tipTitle: "Real-World Security Tip: Check the Padlock & URL",
      realWorldTip: 'If your browser ever shows a "Connection Not Private" warning on public Wi-Fi, stop and close the tab! Someone may be impersonating the real website.'
    },
    {
      id: "hash_and_hammer",
      name: "Hash & Hammer",
      subtitle: "Stopped a Brute-Force flood with Salted Hashes",
      tipTitle: "Real-World Security Tip: Salt & Long Passphrases",
      realWorldTip: 'Adding random "salt" before hashing passwords stops hackers from using pre-made lookup tables. Pair that with 3\u20134 random words (like "purple-comet-bicycle-9") for rock-solid passwords!'
    },
    {
      id: "minimal_access",
      name: "Least-Privilege Pro",
      subtitle: "Locked down over-privileged permissions",
      tipTitle: "Real-World Security Tip: Give Only Needed Permissions",
      realWorldTip: 'When installing a game or app on a phone, ask: "Does a calculator really need my contacts or location?" Saying No protects your privacy!'
    },
    {
      id: "streak_sentinel",
      name: "Unbreakable Sentinel",
      subtitle: "Defended 5 requests in a row with zero mistakes",
      tipTitle: "Real-World Security Tip: Defense in Depth",
      realWorldTip: "Great security never relies on just one lock. Combining encryption, strong hashes, firewalls, and careful permissions creates layers of protection."
    },
    {
      id: "fortress_architect",
      name: "Cipher Shield Architect",
      subtitle: "Completed all 5 Oakridge Academy Shifts",
      tipTitle: "Real-World Security Tip: Stay Curious & Update Often",
      realWorldTip: "Keeping devices and apps updated patches newly discovered security holes before attackers can use them. You\u2019re ready to help keep your family and school safer online!"
    }
  ];
  var SHIFTS = [
    {
      shift: 1,
      title: "Shift 1: Morning Homeroom",
      subtitle: "Learn SQL Injection Defense & Safe Traffic Approval",
      targetDefenses: 5,
      spawnIntervalSec: 6,
      packetDurationSec: 28,
      allowedThreats: ["safe", "sqli", "mitm"]
    },
    {
      shift: 2,
      title: "Shift 2: Midday Portal Rush",
      subtitle: "Watch for Cracked TLS Padlocks & Brute-Force Floods",
      targetDefenses: 7,
      spawnIntervalSec: 5.4,
      packetDurationSec: 25,
      allowedThreats: ["safe", "sqli", "mitm", "bruteforce"]
    },
    {
      shift: 3,
      title: "Shift 3: Club & Admin Audit",
      subtitle: "Enforce Least-Privilege Permissions Across Campus",
      targetDefenses: 8,
      spawnIntervalSec: 4.9,
      packetDurationSec: 23,
      allowedThreats: ["safe", "sqli", "mitm", "bruteforce", "privilege"]
    },
    {
      shift: 4,
      title: "Shift 4: Finals Week Siege",
      subtitle: "Multi-Vector Attacks Targeting Gradebooks",
      targetDefenses: 10,
      spawnIntervalSec: 4.3,
      packetDurationSec: 21,
      allowedThreats: ["safe", "sqli", "mitm", "bruteforce", "privilege"]
    },
    {
      shift: 5,
      title: "Shift 5: Zero-Day Finale",
      subtitle: "Full-Scale Defense of Oakridge Academy Portal",
      targetDefenses: 12,
      spawnIntervalSec: 3.8,
      packetDurationSec: 19,
      allowedThreats: ["safe", "sqli", "mitm", "bruteforce", "privilege"]
    }
  ];
  var TUTORIAL_SAFE_TEMPLATE = {
    label: "Student Portal Login",
    endpoint: "POST /api/login",
    method: "POST",
    senderName: "Maya Chen",
    senderRole: "8th Grade Student",
    originIp: "10.24.8.14",
    requestRate: "2 req/min (Normal)",
    threatType: "safe",
    payload: 'username="maya.chen" \u2022 action="view_homework"',
    cert: {
      subject: "portal.oakridge.edu",
      issuer: "EduTrust Root CA",
      validUntil: "2027-09-01",
      trusted: true
    },
    permissions: ["READ_OWN_GRADES", "SUBMIT_HOMEWORK"],
    passwordStatus: "Salted SHA-256 Verified",
    clueHint: "Everything checks out: clean input, trusted TLS padlock, normal rate, and student-only permissions. Click APPROVE SAFE!",
    explanationOnSuccess: "Maya Chen signed in safely to check her science homework!",
    explanationOnFail: "Oops! Maya was a legitimate student with a clean login and valid certificate."
  };
  var TUTORIAL_SQLI_TEMPLATE = {
    label: "Suspicious Login Query",
    endpoint: "POST /api/login",
    method: "POST",
    senderName: "Unknown Client",
    senderRole: "External Visitor",
    originIp: "203.0.113.77",
    requestRate: "4 req/min (Normal)",
    threatType: "sqli",
    payload: "SELECT * FROM users WHERE user = 'admin' OR '1'='1' --'",
    sanitizedPreview: 'SELECT * FROM users WHERE user = ?  [param: "admin"]',
    cert: {
      subject: "portal.oakridge.edu",
      issuer: "EduTrust Root CA",
      validUntil: "2027-09-01",
      trusted: true
    },
    permissions: ["LOGIN_CHECK"],
    passwordStatus: "Bypass Attempt Detected",
    clueHint: "Notice ' OR '1'='1' -- in the SQL query! That's a SQL Injection attack. Click INPUT SANITIZER to patch it!",
    explanationOnSuccess: "SQL Injection neutralized! Parameterized queries stripped the sneaky OR 1=1 command.",
    explanationOnFail: "That query had an unsanitized SQL Injection payload trying to bypass login!"
  };
  var PACKET_TEMPLATES = {
    safe: [
      {
        label: "Teacher Attendance Sync",
        endpoint: "POST /api/attendance",
        method: "POST",
        senderName: "Mr. Alvarez",
        senderRole: "Math Teacher",
        originIp: "10.24.3.22",
        requestRate: "3 req/min (Normal)",
        threatType: "safe",
        payload: 'class_id="MATH-204" \u2022 present_count=26',
        cert: {
          subject: "portal.oakridge.edu",
          issuer: "EduTrust Root CA",
          validUntil: "2027-09-01",
          trusted: true
        },
        permissions: ["MARK_CLASS_ATTENDANCE", "VIEW_ROSTER"],
        passwordStatus: "Salted SHA-256 + 2FA",
        clueHint: "Trusted certificate, clean query, normal speed, and appropriate teacher permissions. Safe to approve!",
        explanationOnSuccess: "Mr. Alvarez uploaded homeroom attendance securely.",
        explanationOnFail: "Mr. Alvarez is a verified teacher with normal permissions \u2014 that request was safe!"
      },
      {
        label: "Parent Report Card View",
        endpoint: "GET /api/parent/grades",
        method: "GET",
        senderName: "Priya Patel (Parent)",
        senderRole: "Verified Parent",
        originIp: "172.16.40.91",
        requestRate: "1 req/min (Normal)",
        threatType: "safe",
        payload: 'student_id=4821 \u2022 term="Fall-2026"',
        cert: {
          subject: "portal.oakridge.edu",
          issuer: "EduTrust Root CA",
          validUntil: "2027-09-01",
          trusted: true
        },
        permissions: ["READ_CHILD_GRADES"],
        passwordStatus: "Salted SHA-256 Verified",
        clueHint: "Valid HTTPS certificate, clean parameters, and read-only parent permission. Safe to approve!",
        explanationOnSuccess: "Parent portal access approved cleanly.",
        explanationOnFail: "That was a verified parent viewing their own student\u2019s report card!"
      },
      {
        label: "Library Book Checkout",
        endpoint: "POST /api/library/borrow",
        method: "POST",
        senderName: "Liam O\u2019Connor",
        senderRole: "6th Grade Student",
        originIp: "10.24.9.55",
        requestRate: "2 req/min (Normal)",
        threatType: "safe",
        payload: 'book_isbn="978-0142410318" \u2022 days=14',
        cert: {
          subject: "portal.oakridge.edu",
          issuer: "EduTrust Root CA",
          validUntil: "2027-09-01",
          trusted: true
        },
        permissions: ["BORROW_LIBRARY_BOOK"],
        passwordStatus: "Salted SHA-256 Verified",
        clueHint: "All security checks pass cleanly. Approve this library checkout!",
        explanationOnSuccess: "Library book checkout approved!",
        explanationOnFail: "Liam\u2019s library checkout was completely safe."
      },
      {
        label: "Lunch Menu Fetch",
        endpoint: "GET /api/cafeteria/menu",
        method: "GET",
        senderName: "Cafeteria Kiosk",
        senderRole: "Campus Display",
        originIp: "10.24.1.12",
        requestRate: "1 req/min (Normal)",
        threatType: "safe",
        payload: 'week="current" \u2022 format="json"',
        cert: {
          subject: "portal.oakridge.edu",
          issuer: "EduTrust Root CA",
          validUntil: "2027-09-01",
          trusted: true
        },
        permissions: ["READ_PUBLIC_MENU"],
        passwordStatus: "Device Token Valid",
        clueHint: "Read-only menu fetch with valid TLS and clean query. Safe to approve!",
        explanationOnSuccess: "Cafeteria menu updated safely.",
        explanationOnFail: "The cafeteria display only requested the public lunch menu \u2014 it was safe!"
      }
    ],
    sqli: [
      {
        label: "Grade Search SQLi",
        endpoint: "GET /api/grades/search",
        method: "GET",
        senderName: "Anon-Proxy-7",
        senderRole: "External Client",
        originIp: "198.51.100.24",
        requestRate: "6 req/min (Normal)",
        threatType: "sqli",
        payload: "SELECT * FROM grades WHERE name = '' UNION SELECT user, pass FROM staff --'",
        sanitizedPreview: "SELECT * FROM grades WHERE name = ?  [param escaped]",
        cert: {
          subject: "portal.oakridge.edu",
          issuer: "EduTrust Root CA",
          validUntil: "2027-09-01",
          trusted: true
        },
        permissions: ["READ_OWN_GRADES"],
        passwordStatus: "Session Token",
        clueHint: "Look at the query: UNION SELECT tries to dump staff passwords! Use INPUT SANITIZER.",
        explanationOnSuccess: "Blocked UNION SELECT data theft with a parameterized query!",
        explanationOnFail: "Unsanitized UNION SELECT leaked staff records from the database!"
      },
      {
        label: "Drop Table Injection",
        endpoint: "POST /api/homework/submit",
        method: "POST",
        senderName: "ScriptKiddie-99",
        senderRole: "External Client",
        originIp: "203.0.113.109",
        requestRate: "5 req/min (Normal)",
        threatType: "sqli",
        payload: "INSERT INTO essays VALUES ('Hi'); DROP TABLE attendance; --')",
        sanitizedPreview: "INSERT INTO essays VALUES (?)  [literal string bound]",
        cert: {
          subject: "portal.oakridge.edu",
          issuer: "EduTrust Root CA",
          validUntil: "2027-09-01",
          trusted: true
        },
        permissions: ["SUBMIT_HOMEWORK"],
        passwordStatus: "Session Token",
        clueHint: "A semicolon followed by DROP TABLE attendance! Patch it with INPUT SANITIZER.",
        explanationOnSuccess: "Attendance table saved! Parameterized inputs prevented DROP TABLE execution.",
        explanationOnFail: "The injected DROP TABLE command damaged the attendance database!"
      },
      {
        label: "Admin Login Bypass",
        endpoint: "POST /api/login",
        method: "POST",
        senderName: "Unknown Client",
        senderRole: "External Visitor",
        originIp: "198.51.100.88",
        requestRate: "4 req/min (Normal)",
        threatType: "sqli",
        payload: "SELECT * FROM users WHERE email = 'principal@oakridge.edu' AND 1=1 --'",
        sanitizedPreview: "SELECT * FROM users WHERE email = ? AND hash = ?",
        cert: {
          subject: "portal.oakridge.edu",
          issuer: "EduTrust Root CA",
          validUntil: "2027-09-01",
          trusted: true
        },
        permissions: ["LOGIN_CHECK"],
        passwordStatus: "Password Check Commented Out",
        clueHint: "The -- comment cuts off the password check! Use INPUT SANITIZER.",
        explanationOnSuccess: "Login bypass stopped! The SQL comment trick can\u2019t break a parameterized query.",
        explanationOnFail: "The SQL comment bypassed the principal\u2019s password check!"
      }
    ],
    mitm: [
      {
        label: "Untrusted Wi-Fi Stream",
        endpoint: "POST /api/login",
        method: "POST",
        senderName: "CoffeeShop-Proxy",
        senderRole: "Intercepted Stream",
        originIp: "192.0.2.154",
        requestRate: "3 req/min (Normal)",
        threatType: "mitm",
        payload: 'username="s.kim" \u2022 encrypted_stream=BROKEN',
        cert: {
          subject: "oakridge-login.free-wifi.xyz",
          issuer: "Self-Signed (UNTRUSTED)",
          validUntil: "2025-01-01 (EXPIRED)",
          trusted: false,
          issueDetail: "Certificate is self-signed by an unknown issuer and the domain does not match portal.oakridge.edu!"
        },
        permissions: ["READ_OWN_GRADES"],
        passwordStatus: "At Risk of Eavesdropping!",
        clueHint: "Cracked glowing padlock! This certificate is Self-Signed & mismatched. Click TLS VERIFIER!",
        explanationOnSuccess: "MITM eavesdropper blocked! The forged certificate failed chain verification.",
        explanationOnFail: "An attacker on fake Wi-Fi eavesdropped on a student\u2019s login credentials!"
      },
      {
        label: "Forged Certificate Chain",
        endpoint: "GET /api/transcripts",
        method: "GET",
        senderName: "Rogue-Hotspot-4",
        senderRole: "Intercepted Stream",
        originIp: "192.0.2.211",
        requestRate: "2 req/min (Normal)",
        threatType: "mitm",
        payload: 'request="student_transcript_pdf" \u2022 tls_verify=FAIL',
        cert: {
          subject: "portal.oakridge.edu",
          issuer: "ShadowRoot Fake CA (INVALID)",
          validUntil: "2028-04-10",
          trusted: false,
          issueDetail: "Public-key signature does not trace back to a trusted Certificate Authority (EduTrust Root CA)."
        },
        permissions: ["READ_OWN_GRADES"],
        passwordStatus: "Unverified Public Key",
        clueHint: "Untrusted Certificate Authority (ShadowRoot Fake CA) + cracked padlock! Use TLS VERIFIER.",
        explanationOnSuccess: "Fake CA certificate rejected! Student transcripts stayed private.",
        explanationOnFail: "The forged certificate allowed a Man-in-the-Middle attacker to read transcripts!"
      },
      {
        label: "Downgraded HTTP Stream",
        endpoint: "POST /api/parent/pay",
        method: "POST",
        senderName: "Packet-Sniffer-X",
        senderRole: "Unencrypted Relay",
        originIp: "192.0.2.63",
        requestRate: "2 req/min (Normal)",
        threatType: "mitm",
        payload: 'protocol="HTTP/1.1 (PLAINTEXT)" \u2022 lunch_balance="$25"',
        cert: {
          subject: "NONE (Plaintext HTTP)",
          issuer: "No TLS Encryption",
          validUntil: "N/A",
          trusted: false,
          issueDetail: "Connection was stripped of HTTPS encryption so anyone on the network can read it in plain text!"
        },
        permissions: ["PAY_LUNCH_BALANCE"],
        passwordStatus: "Plaintext \u2014 No Encryption!",
        clueHint: "No HTTPS encryption & cracked padlock! Use TLS VERIFIER to block the insecure connection.",
        explanationOnSuccess: "Plaintext downgrade blocked! HTTPS-only protection kept parent data encrypted.",
        explanationOnFail: "Unencrypted traffic exposed sensitive parent payment info to eavesdroppers!"
      }
    ],
    bruteforce: [
      {
        label: "Rapid Password Flood",
        endpoint: "AUTH /api/login",
        method: "AUTH",
        senderName: "BotNet-Node-42",
        senderRole: "Automated Bot",
        originIp: "198.51.100.42",
        requestRate: "640 req/min (ABNORMAL!)",
        threatType: "bruteforce",
        payload: 'Trying dictionary list: "password123", "oakridge1", "letmein"... (412 fails)',
        cert: {
          subject: "portal.oakridge.edu",
          issuer: "EduTrust Root CA",
          validUntil: "2027-09-01",
          trusted: true
        },
        permissions: ["LOGIN_CHECK"],
        passwordStatus: "WARNING: Legacy Unsalted Hash Target!",
        clueHint: "Flashing red warning beacon + 640 req/min login flood! Slam SALT + BANHAMMER!",
        explanationOnSuccess: "Salted SHA-256 enabled and IP 198.51.100.42 banned by the IP Banhammer!",
        explanationOnFail: "The brute-force bot guessed a weak unsalted password and broke into an account!"
      },
      {
        label: "Credential Stuffing Bot",
        endpoint: "AUTH /api/staff/login",
        method: "AUTH",
        senderName: "Credential-Crawler",
        senderRole: "Automated Bot",
        originIp: "203.0.113.198",
        requestRate: "890 req/min (CRITICAL!)",
        threatType: "bruteforce",
        payload: "Testing 890 leaked password pairs against teacher accounts...",
        cert: {
          subject: "portal.oakridge.edu",
          issuer: "EduTrust Root CA",
          validUntil: "2027-09-01",
          trusted: true
        },
        permissions: ["LOGIN_CHECK"],
        passwordStatus: "High-Speed Brute-Force Alert!",
        clueHint: "890 login attempts/min with flashing red siren! Use SALT + BANHAMMER to block this IP!",
        explanationOnSuccess: "Staff hashes salted and attacker IP 203.0.113.198 instantly banned!",
        explanationOnFail: "The credential stuffing bot cracked a staff login!"
      },
      {
        label: "Rainbow Table Probe",
        endpoint: "AUTH /api/reset-check",
        method: "AUTH",
        senderName: "HashCracker-V3",
        senderRole: "Automated Bot",
        originIp: "198.51.100.209",
        requestRate: "510 req/min (ABNORMAL!)",
        threatType: "bruteforce",
        payload: "Probing unsalted MD5 hashes with precomputed rainbow table...",
        cert: {
          subject: "portal.oakridge.edu",
          issuer: "EduTrust Root CA",
          validUntil: "2027-09-01",
          trusted: true
        },
        permissions: ["LOGIN_CHECK"],
        passwordStatus: "Unsalted Hash Exposed!",
        clueHint: "Flashing red warning light + rainbow table brute-force! Click SALT + BANHAMMER!",
        explanationOnSuccess: "Unique random salts defeated the rainbow table and IP 198.51.100.209 was banned!",
        explanationOnFail: "Unsalted password hashes were cracked by the rainbow table attack!"
      }
    ],
    privilege: [
      {
        label: "Over-Privileged Club App",
        endpoint: "IAM /api/roles/grant",
        method: "IAM",
        senderName: "Chess Club Bot",
        senderRole: "Student Club Widget",
        originIp: "10.24.12.71",
        requestRate: "2 req/min (Normal)",
        threatType: "privilege",
        payload: 'app="chess_signup" \u2022 requesting full campus admin scope',
        cert: {
          subject: "portal.oakridge.edu",
          issuer: "EduTrust Root CA",
          validUntil: "2027-09-01",
          trusted: true
        },
        permissions: ["POST_CLUB_NEWS", "ADMIN_ROOT", "EDIT_ALL_GRADES"],
        safePermissions: ["POST_CLUB_NEWS"],
        passwordStatus: "Valid OAuth Token",
        clueHint: "Why does a Chess Club widget need ADMIN_ROOT and EDIT_ALL_GRADES?! Use LEAST PRIVILEGE!",
        explanationOnSuccess: "Permissions locked down! Chess Club Bot now only has POST_CLUB_NEWS.",
        explanationOnFail: "The Chess Club widget got ADMIN_ROOT access and exposed student gradebooks!"
      },
      {
        label: "Guest Admin Escalation",
        endpoint: "IAM /api/roles/update",
        method: "IAM",
        senderName: "Visitor-Pass-19",
        senderRole: "Temporary Guest",
        originIp: "10.24.50.19",
        requestRate: "1 req/min (Normal)",
        threatType: "privilege",
        payload: 'role="guest_speaker" \u2022 requesting database export rights',
        cert: {
          subject: "portal.oakridge.edu",
          issuer: "EduTrust Root CA",
          validUntil: "2027-09-01",
          trusted: true
        },
        permissions: ["VIEW_CAMPUS_MAP", "EXPORT_ALL_USERS", "DELETE_LOGS"],
        safePermissions: ["VIEW_CAMPUS_MAP"],
        passwordStatus: "Temporary Pass",
        clueHint: "A temporary guest is requesting EXPORT_ALL_USERS and DELETE_LOGS! Click LEAST PRIVILEGE.",
        explanationOnSuccess: "Guest access restricted strictly to VIEW_CAMPUS_MAP!",
        explanationOnFail: "Over-privileged guest pass exported private student directory data!"
      },
      {
        label: "Intern Server Key Request",
        endpoint: "IAM /api/service/token",
        method: "IAM",
        senderName: "Photo-Yearbook-Tool",
        senderRole: "Media Uploader",
        originIp: "10.24.18.44",
        requestRate: "3 req/min (Normal)",
        threatType: "privilege",
        payload: 'service="yearbook_photos" \u2022 requesting root firewall override',
        cert: {
          subject: "portal.oakridge.edu",
          issuer: "EduTrust Root CA",
          validUntil: "2027-09-01",
          trusted: true
        },
        permissions: ["UPLOAD_PHOTOS", "DISABLE_FIREWALL", "DB_DROP_ALL"],
        safePermissions: ["UPLOAD_PHOTOS"],
        passwordStatus: "Service Account",
        clueHint: "A yearbook photo uploader should never have DISABLE_FIREWALL or DB_DROP_ALL! Use LEAST PRIVILEGE.",
        explanationOnSuccess: "Yearbook tool locked down to UPLOAD_PHOTOS only!",
        explanationOnFail: "The over-privileged service account weakened the school firewall!"
      }
    ]
  };

  // src/gameEngine.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    unlockedBadges: [],
    highestShift: 1,
    tutorialCompleted: false
  };
  var CipherShieldEngine = class extends eventemitter3_default {
    screen = "title";
    score = 0;
    highScore = 0;
    integrity = 100;
    shiftIndex = 0;
    shiftProgress = 0;
    streak = 0;
    defendedCount = 0;
    breachedCount = 0;
    packets = [];
    activePacketId = null;
    incidents = [];
    bannedIps = [];
    unlockedBadges = /* @__PURE__ */ new Set();
    seenConcepts = /* @__PURE__ */ new Set();
    activeWizard = null;
    tlsWarningPacket = null;
    shiftCompleteBanner = null;
    tutorialStep = "none";
    tutorialCompleted = false;
    highestShift = 1;
    manualPause = false;
    spawnTimer = 0;
    elapsedSimSec = 0;
    nextPacketSeq = 1;
    unsubAutoSave = null;
    async initPersistence() {
      const raw = await loadState("cipher_shield_save", DEFAULT_SAVE);
      if (raw && typeof raw === "object") {
        this.highScore = Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0;
        this.highestShift = Number.isFinite(raw.highestShift) ? Math.max(1, Number(raw.highestShift)) : 1;
        this.tutorialCompleted = Boolean(raw.tutorialCompleted);
        if (Array.isArray(raw.unlockedBadges)) {
          raw.unlockedBadges.forEach((id) => {
            if (typeof id === "string") this.unlockedBadges.add(id);
          });
        }
      }
      this.unsubAutoSave = registerAutoSave(
        () => ({
          cipher_shield_save: this.buildSaveData()
        }),
        { intervalMs: 12e3 }
      );
      this.emit("state");
    }
    buildSaveData() {
      return {
        schemaVersion: 1,
        highScore: Math.max(this.highScore, this.score),
        unlockedBadges: Array.from(this.unlockedBadges),
        highestShift: Math.max(this.highestShift, this.shiftIndex + 1),
        tutorialCompleted: this.tutorialCompleted
      };
    }
    persistNow() {
      this.highScore = Math.max(this.highScore, this.score);
      this.highestShift = Math.max(this.highestShift, this.shiftIndex + 1);
      void saveState("cipher_shield_save", this.buildSaveData());
    }
    dispose() {
      if (this.unsubAutoSave) {
        this.unsubAutoSave();
        this.unsubAutoSave = null;
      }
    }
    startNewGame(skipTutorial = false) {
      this.screen = "playing";
      this.score = 0;
      this.integrity = 100;
      this.shiftIndex = 0;
      this.shiftProgress = 0;
      this.streak = 0;
      this.defendedCount = 0;
      this.breachedCount = 0;
      this.packets = [];
      this.activePacketId = null;
      this.incidents = [];
      this.bannedIps = [];
      this.seenConcepts.clear();
      this.activeWizard = null;
      this.tlsWarningPacket = null;
      this.shiftCompleteBanner = null;
      this.manualPause = false;
      this.spawnTimer = 1.2;
      this.elapsedSimSec = 0;
      this.addIncident(
        "Ops Shift Initialized",
        "Oakridge Academy Portal shields online. Monitoring live network traffic.",
        "10.24.0.1",
        "approved"
      );
      if (!skipTutorial) {
        this.tutorialStep = "inspect_safe";
        this.seenConcepts.add("welcome");
        this.activeWizard = CONCEPT_WIZARDS.welcome;
        const safePkt = this.createPacketFromTemplate(TUTORIAL_SAFE_TEMPLATE, 999, 0, true);
        this.packets.push(safePkt);
      } else {
        this.tutorialStep = "complete";
        this.spawnNextShiftPacket();
      }
      this.emit("state");
    }
    skipTutorialNow() {
      if (this.tutorialStep === "complete" || this.tutorialStep === "none") return;
      this.tutorialStep = "complete";
      this.tutorialCompleted = true;
      this.activeWizard = null;
      this.packets = this.packets.filter((p) => !p.isTutorial);
      if (this.packets.length === 0) {
        this.spawnNextShiftPacket();
      }
      this.activePacketId = this.packets[0]?.id ?? null;
      this.persistNow();
      this.emit("state");
    }
    pause() {
      this.manualPause = true;
      this.emit("state");
    }
    resume() {
      this.manualPause = false;
      this.emit("state");
    }
    isPaused() {
      return this.screen !== "playing" || this.manualPause || this.activeWizard !== null || this.tlsWarningPacket !== null || this.shiftCompleteBanner !== null;
    }
    dismissWizard() {
      if (!this.activeWizard) return;
      this.activeWizard = null;
      this.emit("sfx", "click");
      this.emit("state");
    }
    continueNextShift() {
      if (!this.shiftCompleteBanner) return;
      this.shiftCompleteBanner = null;
      this.shiftIndex++;
      this.shiftProgress = 0;
      this.integrity = Math.min(100, this.integrity + 15);
      this.packets = [];
      this.activePacketId = null;
      this.spawnTimer = 0.6;
      this.spawnNextShiftPacket();
      this.persistNow();
      this.emit("sfx", "shield");
      this.emit("state");
    }
    selectPacket(id) {
      const pkt = this.packets.find((p) => p.id === id);
      if (!pkt) return;
      this.activePacketId = id;
      this.emit("sfx", "click");
      if (this.tutorialStep === "inspect_safe" && pkt.threatType === "safe") {
        this.tutorialStep = "approve_safe";
      } else if (this.tutorialStep === "inspect_sqli" && pkt.threatType === "sqli") {
        this.tutorialStep = "sanitize_sqli";
      }
      this.emit("state");
    }
    applyTool(action) {
      if (this.screen !== "playing" || this.activeWizard || this.tlsWarningPacket || this.shiftCompleteBanner) {
        return;
      }
      const pkt = this.getActivePacket();
      if (!pkt) return;
      if (action === "verify_tls") {
        if (pkt.threatType === "mitm") {
          this.tlsWarningPacket = pkt;
          this.emit("sfx", "tls_warning");
          this.emit("state");
          return;
        }
        this.handleWrongTool(
          pkt,
          pkt.cert.trusted ? "This packet already has a valid EduTrust Root CA certificate! Check the query, login rate, or permissions instead." : "Check another defense tool for this threat!"
        );
        return;
      }
      const expected = this.expectedActionFor(pkt.threatType);
      if (action === expected) {
        this.resolveSuccess(pkt, action);
      } else {
        const hint = this.buildWrongToolHint(pkt, action);
        this.handleWrongTool(pkt, hint);
      }
    }
    confirmTlsBlock() {
      if (!this.tlsWarningPacket) return;
      const pkt = this.tlsWarningPacket;
      this.tlsWarningPacket = null;
      this.resolveSuccess(pkt, "verify_tls");
    }
    cancelTlsWarning() {
      if (!this.tlsWarningPacket) return;
      this.tlsWarningPacket = null;
      this.emit("sfx", "click");
      this.emit("state");
    }
    expectedActionFor(type) {
      switch (type) {
        case "safe":
          return "approve";
        case "sqli":
          return "sanitize";
        case "mitm":
          return "verify_tls";
        case "bruteforce":
          return "banhammer";
        case "privilege":
          return "least_priv";
      }
    }
    buildWrongToolHint(pkt, chosen) {
      if (pkt.threatType === "safe") {
        return `Hold on! ${pkt.senderName} is a legitimate user with valid TLS and clean inputs. Use APPROVE SAFE!`;
      }
      if (chosen === "approve") {
        return `Alert! ${pkt.explanationOnFail}`;
      }
      return `Not quite the right tool for ${pkt.label}. Clue: ${pkt.clueHint}`;
    }
    handleWrongTool(pkt, message) {
      this.streak = 0;
      if (pkt.isTutorial) {
        this.emit("sfx", "tls_warning");
        this.emit("toast", {
          title: "Try Again \u2014 Check the Clue!",
          body: message,
          kind: "info"
        });
        this.emit("state");
        return;
      }
      if (pkt.threatType !== "safe" && message.startsWith("Alert!")) {
        this.triggerBreach(pkt, message);
        return;
      }
      this.integrity = Math.max(0, this.integrity - 8);
      this.emit("sfx", "breach");
      this.emit("vfx", "breach");
      this.emit("toast", {
        title: "Wrong Defense Tool (-8% Integrity)",
        body: message,
        kind: "error"
      });
      if (this.integrity <= 0) {
        this.triggerGameOver();
      }
      this.emit("state");
    }
    resolveSuccess(pkt, action) {
      this.packets = this.packets.filter((p) => p.id !== pkt.id);
      this.activePacketId = this.packets[0]?.id ?? null;
      this.defendedCount++;
      this.streak++;
      const bonus = Math.min(100, (this.streak - 1) * 15);
      const points = (pkt.threatType === "safe" ? 100 : 175) + bonus;
      this.score += points;
      if (this.score > this.highScore) this.highScore = this.score;
      if (action === "banhammer") {
        if (!this.bannedIps.includes(pkt.originIp)) {
          this.bannedIps.unshift(pkt.originIp);
        }
        this.emit("sfx", "banhammer");
        this.emit("vfx", "banhammer");
        this.addIncident(
          `IP BANNED \u2022 ${pkt.originIp}`,
          `Salted SHA-256 enforced & brute-force bot blocked (${pkt.requestRate}).`,
          pkt.originIp,
          "banned"
        );
      } else if (action === "approve") {
        this.emit("sfx", "shield");
        this.emit("vfx", "shield");
        this.addIncident(
          `Approved Safe Traffic`,
          `${pkt.senderName} (${pkt.senderRole}) verified cleanly.`,
          pkt.originIp,
          "approved"
        );
      } else {
        this.emit("sfx", "shield");
        this.emit("vfx", "shield");
        const titleMap = {
          approve: "Approved",
          sanitize: "SQL Injection Sanitized",
          verify_tls: "Untrusted TLS Stream Blocked",
          banhammer: "IP Banned",
          least_priv: "Least-Privilege Locked Down"
        };
        this.addIncident(titleMap[action], pkt.explanationOnSuccess, pkt.originIp, "blocked");
      }
      this.emit("toast", {
        title: `+${points} pts \u2022 ${pkt.threatType === "safe" ? "Safe Traffic Verified!" : "Threat Neutralized!"}`,
        body: pkt.explanationOnSuccess,
        kind: "success"
      });
      if (pkt.threatType === "sqli") this.unlockBadge("query_guardian");
      if (pkt.threatType === "mitm") this.unlockBadge("trust_chain_keeper");
      if (pkt.threatType === "bruteforce") this.unlockBadge("hash_and_hammer");
      if (pkt.threatType === "privilege") this.unlockBadge("minimal_access");
      if (this.streak >= 5) this.unlockBadge("streak_sentinel");
      if (this.tutorialStep === "approve_safe" && pkt.isTutorial) {
        this.tutorialStep = "sanitize_sqli";
        const sqliPkt = this.createPacketFromTemplate(TUTORIAL_SQLI_TEMPLATE, 999, 1, true);
        this.packets.push(sqliPkt);
        this.activePacketId = sqliPkt.id;
        this.triggerConceptWizard("sqli");
        this.emit("state");
        return;
      }
      if (this.tutorialStep === "sanitize_sqli" && pkt.isTutorial) {
        this.tutorialStep = "complete";
        this.tutorialCompleted = true;
        this.shiftProgress = 2;
        this.spawnTimer = 1;
        this.persistNow();
        this.emit("state");
        return;
      }
      this.shiftProgress++;
      const currentShift = this.getCurrentShift();
      if (this.shiftProgress >= currentShift.targetDefenses) {
        if (this.shiftIndex + 1 >= SHIFTS.length) {
          this.unlockBadge("fortress_architect");
          this.screen = "victory";
          this.persistNow();
          this.emit("sfx", "badge");
          this.emit("vfx", "badge");
        } else {
          const nextShift = SHIFTS[this.shiftIndex + 1];
          this.shiftCompleteBanner = {
            shift: currentShift.shift,
            title: `${currentShift.title} Cleared!`,
            nextTitle: `${nextShift.title} \u2014 ${nextShift.subtitle}`
          };
          this.persistNow();
          this.emit("sfx", "badge");
        }
      } else if (this.packets.length === 0) {
        this.spawnTimer = Math.min(this.spawnTimer, 0.9);
      }
      this.emit("state");
    }
    triggerBreach(pkt, customDetail) {
      this.packets = this.packets.filter((p) => p.id !== pkt.id);
      this.activePacketId = this.packets[0]?.id ?? null;
      if (pkt.threatType === "safe") {
        this.integrity = Math.max(0, this.integrity - 6);
        this.streak = 0;
        this.addIncident(
          "Student Request Timed Out",
          `${pkt.senderName} had to wait too long for portal login (-6% Integrity).`,
          pkt.originIp,
          "breach"
        );
        this.emit("sfx", "breach");
        this.emit("toast", {
          title: "Request Timed Out (-6% Integrity)",
          body: `${pkt.senderName}\u2019s safe request waited too long!`,
          kind: "error"
        });
      } else {
        this.breachedCount++;
        this.streak = 0;
        this.integrity = Math.max(0, this.integrity - 20);
        this.addIncident(
          `BREACH: ${pkt.label}`,
          customDetail ?? pkt.explanationOnFail,
          pkt.originIp,
          "breach"
        );
        this.emit("sfx", "breach");
        this.emit("vfx", "breach");
        this.emit("toast", {
          title: "Portal Breached! (-20% Integrity)",
          body: customDetail ?? pkt.explanationOnFail,
          kind: "error"
        });
      }
      if (this.integrity <= 0) {
        this.triggerGameOver();
      }
      this.emit("state");
    }
    triggerGameOver() {
      this.screen = "gameover";
      this.activeWizard = null;
      this.tlsWarningPacket = null;
      this.persistNow();
      this.emit("state");
    }
    unlockBadge(id) {
      if (this.unlockedBadges.has(id)) return;
      const badge = GOLD_BADGES.find((b) => b.id === id);
      if (!badge) return;
      this.unlockedBadges.add(id);
      this.persistNow();
      this.emit("sfx", "badge");
      this.emit("vfx", "badge");
      this.emit("toast", {
        title: `Gold Shield Badge: ${badge.name}`,
        body: badge.realWorldTip,
        kind: "badge",
        badge
      });
    }
    triggerConceptWizard(key) {
      if (this.seenConcepts.has(key)) return;
      const wizard = CONCEPT_WIZARDS[key];
      if (!wizard) return;
      this.seenConcepts.add(key);
      this.activeWizard = wizard;
      this.emit("sfx", "alert");
    }
    addIncident(title, detail, originIp, kind) {
      const mins = Math.floor(this.elapsedSimSec / 60);
      const secs = Math.floor(this.elapsedSimSec % 60);
      const ts = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
      this.incidents.unshift({
        id: `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: ts,
        title,
        detail,
        originIp,
        kind
      });
      if (this.incidents.length > 40) this.incidents.pop();
    }
    createPacketFromTemplate(tpl, durationSec, lane, isTutorial = false) {
      const id = `pkt_${this.nextPacketSeq++}`;
      return {
        id,
        label: tpl.label,
        endpoint: tpl.endpoint,
        method: tpl.method,
        senderName: tpl.senderName,
        senderRole: tpl.senderRole,
        originIp: tpl.originIp,
        requestRate: tpl.requestRate,
        threatType: tpl.threatType,
        payload: tpl.payload,
        sanitizedPreview: tpl.sanitizedPreview,
        cert: { ...tpl.cert },
        permissions: [...tpl.permissions],
        safePermissions: tpl.safePermissions ? [...tpl.safePermissions] : void 0,
        passwordStatus: tpl.passwordStatus,
        clueHint: tpl.clueHint,
        explanationOnSuccess: tpl.explanationOnSuccess,
        explanationOnFail: tpl.explanationOnFail,
        timeRemaining: durationSec,
        maxTime: durationSec,
        lane,
        isTutorial
      };
    }
    spawnNextShiftPacket() {
      if (this.packets.length >= 4) return;
      const shift = this.getCurrentShift();
      let chosenType;
      if (shift.shift === 1 && !this.seenConcepts.has("mitm") && this.shiftProgress >= 3) {
        chosenType = "mitm";
      } else if (shift.shift === 2 && !this.seenConcepts.has("bruteforce")) {
        chosenType = "bruteforce";
      } else if (shift.shift === 3 && !this.seenConcepts.has("privilege")) {
        chosenType = "privilege";
      } else {
        const pool = shift.allowedThreats;
        if (Math.random() < 0.32) {
          chosenType = "safe";
        } else {
          const threatsOnly = pool.filter((t) => t !== "safe");
          chosenType = threatsOnly[Math.floor(Math.random() * threatsOnly.length)] ?? "sqli";
        }
      }
      const templates = PACKET_TEMPLATES[chosenType];
      const tpl = templates[Math.floor(Math.random() * templates.length)];
      const usedLanes = new Set(this.packets.map((p) => p.lane));
      let lane = 0;
      for (let i = 0; i < 4; i++) {
        if (!usedLanes.has(i)) {
          lane = i;
          break;
        }
      }
      const pkt = this.createPacketFromTemplate(tpl, shift.packetDurationSec, lane, false);
      this.packets.push(pkt);
      if (!this.activePacketId) {
        this.activePacketId = pkt.id;
      }
      if (chosenType !== "safe" && !this.seenConcepts.has(chosenType)) {
        this.activePacketId = pkt.id;
        this.triggerConceptWizard(chosenType);
      } else if (chosenType === "bruteforce" || chosenType === "mitm") {
        this.emit("sfx", "alert");
      }
      this.emit("state");
    }
    step(dt) {
      if (this.isPaused()) return;
      if (this.tutorialStep !== "complete" && this.tutorialStep !== "none") {
        return;
      }
      this.elapsedSimSec += dt;
      const expired = [];
      for (const pkt of this.packets) {
        pkt.timeRemaining -= dt;
        if (pkt.timeRemaining <= 0) {
          expired.push(pkt);
        }
      }
      for (const pkt of expired) {
        this.triggerBreach(pkt);
        if (this.screen !== "playing") return;
      }
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const shift = this.getCurrentShift();
        this.spawnNextShiftPacket();
        this.spawnTimer = shift.spawnIntervalSec;
      }
      this.emit("tick");
    }
    sim(seconds) {
      const fixed = 1 / 30;
      let remaining = Math.max(0, seconds);
      while (remaining > 1e-4) {
        const dt = Math.min(fixed, remaining);
        this.step(dt);
        remaining -= dt;
      }
      this.emit("state");
    }
    // Getters for UI & Visualizer
    getCurrentShift() {
      return SHIFTS[Math.min(this.shiftIndex, SHIFTS.length - 1)];
    }
    getPackets() {
      return this.packets;
    }
    getActivePacket() {
      return this.packets.find((p) => p.id === this.activePacketId) ?? null;
    }
    getIncidents() {
      return this.incidents;
    }
    getActiveWizard() {
      return this.activeWizard;
    }
    getTlsWarningPacket() {
      return this.tlsWarningPacket;
    }
    getShiftCompleteBanner() {
      return this.shiftCompleteBanner;
    }
    getTutorialStep() {
      return this.tutorialStep;
    }
    getSnapshot() {
      const shift = this.getCurrentShift();
      const badgeCount = this.unlockedBadges.size;
      const rank = badgeCount >= 6 ? "Fortress Grandmaster" : badgeCount >= 4 ? "Senior Cyber Architect" : badgeCount >= 2 ? "Blue-Team Analyst" : "Junior Defender";
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        integrity: this.integrity,
        lives: Math.ceil(this.integrity / 20),
        shift: shift.shift,
        shiftProgress: this.shiftProgress,
        shiftTarget: shift.targetDefenses,
        streak: this.streak,
        defendedCount: this.defendedCount,
        breachedCount: this.breachedCount,
        bannedIps: [...this.bannedIps],
        paused: this.isPaused(),
        tutorialStep: this.tutorialStep,
        activePacketId: this.activePacketId,
        queueCount: this.packets.length,
        unlockedBadges: Array.from(this.unlockedBadges),
        activeWizardId: this.activeWizard?.id ?? null,
        tlsWarningOpen: this.tlsWarningPacket !== null,
        player: {
          role: "Blue-Team Architect",
          rank
        }
      };
    }
  };

  // src/uiController.ts
  var DANGEROUS_PERMS = /* @__PURE__ */ new Set([
    "ADMIN_ROOT",
    "EDIT_ALL_GRADES",
    "EXPORT_ALL_USERS",
    "DELETE_LOGS",
    "DISABLE_FIREWALL",
    "DB_DROP_ALL"
  ]);
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function highlightPayload(payload) {
    const escaped = escapeHtml(payload);
    return escaped.replace(
      /('?\s*OR\s+'?1'?='?1'?|UNION\s+SELECT|DROP\s+TABLE|--|AND\s+1=1|PLAINTEXT|BROKEN)/gi,
      '<span class="sql-danger">$1</span>'
    );
  }
  var UiController = class {
    engine;
    audio;
    isTouchDevice;
    mobileTab = "traffic";
    showHint = false;
    showBadgesModal = false;
    toastTimeout = null;
    lastPacketId = null;
    // Cached DOM refs
    elTitle;
    elOps;
    elHudShift;
    elHudProgressBar;
    elHudProgressText;
    elHudIntegrityBar;
    elHudIntegrityText;
    elHudScore;
    elHudStreak;
    elHudBadgeCount;
    elBtnMute;
    elTutorialBar;
    elTrafficList;
    elTrafficCount;
    elInspectorBody;
    elActionBar;
    elLogList;
    elBannedList;
    elModalOverlay;
    elToastContainer;
    elColTraffic;
    elColInspector;
    elColLog;
    elMobileTabs;
    constructor(engine, audio) {
      this.engine = engine;
      this.audio = audio;
      this.isTouchDevice = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.elTitle = this.mustGet("screen-title");
      this.elOps = this.mustGet("screen-ops");
      this.elHudShift = this.mustGet("hud-shift");
      this.elHudProgressBar = this.mustGet("hud-progress-bar");
      this.elHudProgressText = this.mustGet("hud-progress-text");
      this.elHudIntegrityBar = this.mustGet("hud-integrity-bar");
      this.elHudIntegrityText = this.mustGet("hud-integrity-text");
      this.elHudScore = this.mustGet("hud-score");
      this.elHudStreak = this.mustGet("hud-streak");
      this.elHudBadgeCount = this.mustGet("hud-badge-count");
      this.elBtnMute = this.mustGet("btn-mute");
      this.elTutorialBar = this.mustGet("tutorial-bar");
      this.elTrafficList = this.mustGet("traffic-list");
      this.elTrafficCount = this.mustGet("traffic-count");
      this.elInspectorBody = this.mustGet("inspector-body");
      this.elActionBar = this.mustGet("action-bar");
      this.elLogList = this.mustGet("log-list");
      this.elBannedList = this.mustGet("banned-list");
      this.elModalOverlay = this.mustGet("modal-overlay");
      this.elToastContainer = this.mustGet("toast-container");
      this.elColTraffic = this.mustGet("col-traffic");
      this.elColInspector = this.mustGet("col-inspector");
      this.elColLog = this.mustGet("col-log");
      this.elMobileTabs = this.mustGet("mobile-tabs");
      this.bindStaticEvents();
      this.engine.on("state", () => this.renderAll());
      this.engine.on("tick", () => this.renderTimersOnly());
      this.engine.on("toast", (toast) => this.showToast(toast));
      this.renderAll();
    }
    mustGet(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing required UI element #${id}`);
      return el;
    }
    bindStaticEvents() {
      const startWithTutorial = async (skipTutorial) => {
        await this.audio.initAndUnlock();
        this.audio.playClick();
        this.mobileTab = "traffic";
        this.engine.startNewGame(skipTutorial);
      };
      this.mustGet("btn-start").addEventListener("click", () => void startWithTutorial(false));
      this.mustGet("btn-quick-start").addEventListener("click", () => void startWithTutorial(true));
      this.elBtnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.elBtnMute.textContent = muted ? "SOUND: OFF" : "SOUND: ON";
        this.elBtnMute.classList.toggle("muted", muted);
      });
      this.mustGet("btn-badges").addEventListener("click", () => {
        this.audio.playClick();
        this.showBadgesModal = true;
        this.renderModals();
      });
      this.elMobileTabs.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-tab]");
        if (!btn) return;
        const tab = btn.dataset.tab;
        if (tab) {
          this.mobileTab = tab;
          this.audio.playClick();
          this.applyMobileTabs();
        }
      });
      this.elTrafficList.addEventListener("click", (e) => {
        const card = e.target.closest("[data-packet-id]");
        if (!card) return;
        const id = card.dataset.packetId;
        if (id) {
          this.showHint = false;
          this.engine.selectPacket(id);
          if (window.innerWidth <= 860) {
            this.mobileTab = "inspector";
            this.applyMobileTabs();
          }
        }
      });
      this.elActionBar.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-action]");
        if (!btn || btn.disabled) return;
        const action = btn.dataset.action;
        if (action) {
          this.engine.applyTool(action);
        }
      });
      this.elInspectorBody.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-toggle-hint]");
        if (!btn) return;
        this.showHint = !this.showHint;
        this.audio.playClick();
        this.renderInspector();
      });
      this.elTutorialBar.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-skip-tutorial]");
        if (!btn) return;
        this.audio.playClick();
        this.engine.skipTutorialNow();
      });
      this.elModalOverlay.addEventListener("click", (e) => {
        const target = e.target;
        if (target.closest("[data-modal-dismiss-wizard]")) {
          this.engine.dismissWizard();
        } else if (target.closest("[data-modal-confirm-tls]")) {
          this.engine.confirmTlsBlock();
        } else if (target.closest("[data-modal-cancel-tls]")) {
          this.engine.cancelTlsWarning();
        } else if (target.closest("[data-modal-next-shift]")) {
          this.engine.continueNextShift();
        } else if (target.closest("[data-modal-close-badges]")) {
          this.audio.playClick();
          this.showBadgesModal = false;
          this.renderModals();
        } else if (target.closest("[data-modal-restart]")) {
          this.audio.playClick();
          this.engine.startNewGame(true);
        } else if (target.closest("[data-modal-restart-tutorial]")) {
          this.audio.playClick();
          this.engine.startNewGame(false);
        }
      });
      window.addEventListener("keydown", (e) => {
        const snap = this.engine.getSnapshot();
        if (snap.screen !== "playing") return;
        if (e.key === "Enter" || e.key === " ") {
          if (this.engine.getActiveWizard()) {
            e.preventDefault();
            this.engine.dismissWizard();
            return;
          }
          if (this.engine.getTlsWarningPacket()) {
            e.preventDefault();
            this.engine.confirmTlsBlock();
            return;
          }
          if (this.engine.getShiftCompleteBanner()) {
            e.preventDefault();
            this.engine.continueNextShift();
            return;
          }
        }
        if (this.engine.isPaused()) return;
        const keyMap = {
          "1": "approve",
          "2": "sanitize",
          "3": "verify_tls",
          "4": "banhammer",
          "5": "least_priv"
        };
        const act = keyMap[e.key];
        if (act) {
          e.preventDefault();
          this.engine.applyTool(act);
        }
      });
    }
    applyMobileTabs() {
      this.elColTraffic.classList.toggle("mob-active", this.mobileTab === "traffic");
      this.elColInspector.classList.toggle("mob-active", this.mobileTab === "inspector");
      this.elColLog.classList.toggle("mob-active", this.mobileTab === "log");
      const tabs = this.elMobileTabs.querySelectorAll("[data-tab]");
      tabs.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tab === this.mobileTab);
      });
    }
    renderAll() {
      const snap = this.engine.getSnapshot();
      const isTitle = snap.screen === "title";
      this.elTitle.classList.toggle("hidden", !isTitle);
      this.elOps.classList.toggle("hidden", isTitle);
      const highEl = document.getElementById("title-highscore");
      if (highEl) {
        highEl.textContent = snap.highScore > 0 ? `Best Score: ${snap.highScore} \u2022 Badges: ${snap.unlockedBadges.length}/${GOLD_BADGES.length}` : "K-12 Interactive Cybersecurity Ops Simulation";
      }
      if (isTitle) {
        this.elModalOverlay.classList.add("hidden");
        this.elModalOverlay.innerHTML = "";
        return;
      }
      if (snap.activePacketId !== this.lastPacketId) {
        this.lastPacketId = snap.activePacketId;
        this.showHint = false;
      }
      this.renderHud();
      this.renderTutorialBar();
      this.renderTrafficQueue();
      this.renderInspector();
      this.renderActionBar();
      this.renderIncidentLog();
      this.renderModals();
      this.applyMobileTabs();
    }
    renderHud() {
      const snap = this.engine.getSnapshot();
      const shift = this.engine.getCurrentShift();
      this.elHudShift.textContent = `SHIFT ${shift.shift}/5`;
      const progPct = Math.min(100, Math.round(snap.shiftProgress / Math.max(1, snap.shiftTarget) * 100));
      this.elHudProgressBar.style.width = `${progPct}%`;
      this.elHudProgressText.textContent = `${snap.shiftProgress}/${snap.shiftTarget}`;
      this.elHudIntegrityBar.style.width = `${snap.integrity}%`;
      this.elHudIntegrityBar.className = "meter-fill " + (snap.integrity > 55 ? "meter-good" : snap.integrity > 25 ? "meter-warn" : "meter-crit");
      this.elHudIntegrityText.textContent = `${snap.integrity}%`;
      this.elHudScore.textContent = String(snap.score);
      this.elHudStreak.textContent = snap.streak > 1 ? `x${snap.streak}` : "0";
      this.elHudBadgeCount.textContent = `${snap.unlockedBadges.length}/${GOLD_BADGES.length}`;
      const muted = this.audio.isMuted();
      this.elBtnMute.textContent = muted ? "SOUND: OFF" : "SOUND: ON";
      this.elBtnMute.classList.toggle("muted", muted);
    }
    renderTutorialBar() {
      const step = this.engine.getTutorialStep();
      if (step === "none" || step === "complete") {
        this.elTutorialBar.classList.add("hidden");
        return;
      }
      this.elTutorialBar.classList.remove("hidden");
      const messages = {
        inspect_safe: {
          badge: "TUTORIAL 1/4",
          text: this.isTouchDevice ? "Tap Maya Chen\u2019s Student Portal Login in the Traffic Queue to inspect it." : "Click Maya Chen\u2019s Student Portal Login in the Traffic Queue on the left to inspect it."
        },
        approve_safe: {
          badge: "TUTORIAL 2/4",
          text: "Her query is clean and her TLS certificate is trusted! Click APPROVE SAFE below to let her sign in."
        },
        inspect_sqli: {
          badge: "TUTORIAL 3/4",
          text: "A suspicious login query arrived! Click it in the Traffic Queue to inspect its SQL payload."
        },
        sanitize_sqli: {
          badge: "TUTORIAL 4/4",
          text: "Look at ' OR '1'='1' -- in the query box! Click INPUT SANITIZER to patch the SQL Injection!"
        }
      };
      const info = messages[step] ?? { badge: "TUTORIAL", text: "Inspect traffic and defend the portal!" };
      this.elTutorialBar.innerHTML = `
      <div class="tut-left">
        <span class="tut-pill">${info.badge}</span>
        <span class="tut-text">${info.text}</span>
      </div>
      <button class="btn-ghost btn-xs" data-skip-tutorial="1">Skip Tutorial</button>
    `;
    }
    renderTrafficQueue() {
      const packets = this.engine.getPackets();
      const activeId = this.engine.getSnapshot().activePacketId;
      const tutStep = this.engine.getTutorialStep();
      this.elTrafficCount.textContent = String(packets.length);
      if (packets.length === 0) {
        this.elTrafficList.innerHTML = `
        <div class="empty-state">
          <img src="assets/sprites/shield_fortress.png" alt="Shield" class="empty-icon" />
          <p>Scanning Oakridge Academy network lanes\u2026</p>
        </div>
      `;
        return;
      }
      this.elTrafficList.innerHTML = packets.map((pkt) => {
        const isSelected = pkt.id === activeId;
        const pct = pkt.isTutorial ? 100 : Math.max(0, Math.min(100, Math.round(pkt.timeRemaining / pkt.maxTime * 100)));
        const isUrgent = !pkt.isTutorial && pkt.timeRemaining < 7;
        const isTutPulse = tutStep === "inspect_safe" && pkt.threatType === "safe" || tutStep === "inspect_sqli" && pkt.threatType === "sqli";
        let iconHtml = `<img src="assets/sprites/shield_fortress.png" alt="Request" class="pkt-icon" />`;
        let alertClass = "";
        if (pkt.threatType === "mitm") {
          iconHtml = `<img src="assets/sprites/cracked_padlock.png" alt="Cracked Padlock" class="pkt-icon pulse-amber" />`;
          alertClass = "pkt-mitm";
        } else if (pkt.threatType === "bruteforce") {
          iconHtml = `<img src="assets/sprites/warning_beacon.png" alt="Warning Beacon" class="pkt-icon flash-red" />`;
          alertClass = "pkt-brute";
        }
        return `
          <button class="packet-card ${isSelected ? "selected" : ""} ${alertClass} ${isTutPulse ? "tut-highlight" : ""}" data-packet-id="${pkt.id}" type="button">
            <div class="pkt-top">
              ${iconHtml}
              <div class="pkt-meta">
                <div class="pkt-title">${escapeHtml(pkt.label)}</div>
                <div class="pkt-sub">${escapeHtml(pkt.endpoint)} \u2022 <span class="mono">${escapeHtml(pkt.originIp)}</span></div>
              </div>
              <span class="pkt-method method-${pkt.method.toLowerCase()}">${pkt.method}</span>
            </div>
            <div class="pkt-tags">
              <span class="mini-tag">${escapeHtml(pkt.senderName)}</span>
              ${!pkt.cert.trusted ? '<span class="mini-tag tag-danger">CRACKED TLS</span>' : ""}
              ${pkt.threatType === "bruteforce" ? '<span class="mini-tag tag-flash">ABNORMAL RATE</span>' : ""}
            </div>
            <div class="pkt-timer-track">
              <div class="pkt-timer-fill ${isUrgent ? "urgent" : ""}" data-timer-for="${pkt.id}" style="width:${pct}%"></div>
            </div>
          </button>
        `;
      }).join("");
    }
    renderTimersOnly() {
      const packets = this.engine.getPackets();
      for (const pkt of packets) {
        if (pkt.isTutorial) continue;
        const bar = this.elTrafficList.querySelector(`[data-timer-for="${pkt.id}"]`);
        if (bar) {
          const pct = Math.max(0, Math.min(100, pkt.timeRemaining / pkt.maxTime * 100));
          bar.style.width = `${pct.toFixed(1)}%`;
          bar.classList.toggle("urgent", pkt.timeRemaining < 7);
        }
      }
    }
    renderInspector() {
      const pkt = this.engine.getActivePacket();
      if (!pkt) {
        this.elInspectorBody.innerHTML = `
        <div class="inspector-empty">
          <img src="assets/sprites/shield_fortress.png" alt="Fortress" class="inspector-empty-img" />
          <h3>Evidence Desk Ready</h3>
          <p>${this.isTouchDevice ? "Tap" : "Click"} any incoming network request in the Traffic Queue to inspect its SQL query, TLS certificate chain, login rate, and permissions.</p>
        </div>
      `;
        return;
      }
      const isBrute = pkt.threatType === "bruteforce";
      const isMitm = !pkt.cert.trusted;
      const permsHtml = pkt.permissions.map((perm) => {
        const bad = DANGEROUS_PERMS.has(perm);
        return `<span class="perm-chip ${bad ? "perm-danger" : "perm-safe"}">${escapeHtml(perm)}</span>`;
      }).join("");
      this.elInspectorBody.innerHTML = `
      <div class="insp-header">
        <div>
          <div class="insp-title-row">
            <h3>${escapeHtml(pkt.label)}</h3>
            <span class="pkt-method method-${pkt.method.toLowerCase()}">${pkt.method}</span>
          </div>
          <div class="insp-sub">
            Sender: <strong>${escapeHtml(pkt.senderName)}</strong> (${escapeHtml(pkt.senderRole)})
            \u2022 Origin IP: <span class="mono cyan">${escapeHtml(pkt.originIp)}</span>
          </div>
        </div>
        <button class="btn-clue" data-toggle-hint="1" type="button">
          ${this.showHint ? "Hide Clue" : "Step-by-Step Clue"}
        </button>
      </div>

      ${this.showHint ? `<div class="clue-box"><strong>Analyst Tip:</strong> ${escapeHtml(pkt.clueHint)}</div>` : ""}

      ${isBrute ? `
        <div class="alert-strip alert-brute">
          <img src="assets/sprites/warning_beacon.png" alt="Flashing Warning Light" class="strip-icon flash-red" />
          <div>
            <strong>ABNORMAL LOGIN SPIKE DETECTED!</strong>
            <div>Rate: <span class="mono">${escapeHtml(pkt.requestRate)}</span> \u2022 ${escapeHtml(pkt.passwordStatus ?? "")}</div>
          </div>
        </div>
      ` : ""}

      <div class="evidence-grid">
        <div class="ev-card">
          <div class="ev-label">QUERY / PAYLOAD INSPECTION</div>
          <pre class="code-box">${highlightPayload(pkt.payload)}</pre>
          ${pkt.sanitizedPreview ? `<div class="ev-foot">Parameterized Patch Preview: <span class="mono good-text">${escapeHtml(pkt.sanitizedPreview)}</span></div>` : `<div class="ev-foot">Endpoint: <span class="mono">${escapeHtml(pkt.endpoint)}</span> \u2022 Rate: <span class="mono">${escapeHtml(pkt.requestRate)}</span></div>`}
        </div>

        <div class="ev-card ${isMitm ? "ev-card-danger" : ""}">
          <div class="ev-label">TLS / HTTPS CERTIFICATE CHAIN</div>
          <div class="cert-row">
            <img src="assets/sprites/${isMitm ? "cracked_padlock.png" : "shield_fortress.png"}" alt="TLS Status" class="cert-icon ${isMitm ? "pulse-amber" : ""}" />
            <div class="cert-meta">
              <div class="cert-status ${isMitm ? "bad-text" : "good-text"}">
                ${isMitm ? "UNTRUSTED / CRACKED PADLOCK" : "TRUSTED PUBLIC-KEY CHAIN"}
              </div>
              <div class="cert-line">Domain: <span class="mono">${escapeHtml(pkt.cert.subject)}</span></div>
              <div class="cert-line">Issuer: <span class="mono">${escapeHtml(pkt.cert.issuer)}</span></div>
              <div class="cert-line">Expires: <span class="mono">${escapeHtml(pkt.cert.validUntil)}</span></div>
            </div>
          </div>
        </div>

        <div class="ev-card ev-card-wide">
          <div class="ev-label">PERMISSIONS &amp; PASSWORD HASH STATUS</div>
          <div class="perm-list">${permsHtml}</div>
          <div class="ev-foot">Auth Security: <span class="mono">${escapeHtml(pkt.passwordStatus ?? "Standard Session")}</span></div>
        </div>
      </div>
    `;
    }
    renderActionBar() {
      const pkt = this.engine.getActivePacket();
      const disabled = !pkt || this.engine.isPaused();
      const tutStep = this.engine.getTutorialStep();
      const actions = [
        { id: "approve", label: "APPROVE SAFE", sub: "Allow clean user", key: "1", cls: "act-safe" },
        { id: "sanitize", label: "INPUT SANITIZER", sub: "Patch SQLi query", key: "2", cls: "act-cyan" },
        {
          id: "verify_tls",
          label: "TLS VERIFIER",
          sub: "Block cracked padlock",
          key: "3",
          cls: "act-amber",
          icon: "assets/sprites/cracked_padlock.png"
        },
        {
          id: "banhammer",
          label: "SALT + BANHAMMER",
          sub: "Hash & ban IP flood",
          key: "4",
          cls: "act-red",
          icon: "assets/sprites/ip_banhammer.png"
        },
        { id: "least_priv", label: "LEAST PRIVILEGE", sub: "Lock excess roles", key: "5", cls: "act-indigo" }
      ];
      this.elActionBar.innerHTML = actions.map((a) => {
        const highlight = tutStep === "approve_safe" && a.id === "approve" || tutStep === "sanitize_sqli" && a.id === "sanitize";
        return `
          <button
            class="action-btn ${a.cls} ${highlight ? "tut-highlight" : ""}"
            data-action="${a.id}"
            type="button"
            ${disabled ? "disabled" : ""}
          >
            <div class="act-top">
              ${a.icon ? `<img src="${a.icon}" alt="" class="act-icon" />` : ""}
              <span class="act-title">${a.label}</span>
              ${!this.isTouchDevice ? `<span class="kbd">${a.key}</span>` : ""}
            </div>
            <div class="act-sub">${a.sub}</div>
          </button>
        `;
      }).join("");
    }
    renderIncidentLog() {
      const incidents = this.engine.getIncidents();
      const banned = this.engine.getSnapshot().bannedIps;
      if (banned.length > 0) {
        this.elBannedList.innerHTML = `
        <div class="banned-title">BANNED IPs (${banned.length})</div>
        <div class="banned-chips">
          ${banned.slice(0, 6).map((ip) => `<span class="banned-chip mono">${escapeHtml(ip)}</span>`).join("")}
        </div>
      `;
      } else {
        this.elBannedList.innerHTML = `<div class="banned-empty">No IPs banned yet \u2014 IP Banhammer standing by.</div>`;
      }
      this.elLogList.innerHTML = incidents.map(
        (inc) => `
      <div class="log-entry log-${inc.kind}">
        <div class="log-head">
          <span class="log-badge badge-${inc.kind}">${inc.kind.toUpperCase()}</span>
          <span class="log-time mono">${inc.timestamp}</span>
        </div>
        <div class="log-title">${escapeHtml(inc.title)}</div>
        <div class="log-detail">${escapeHtml(inc.detail)}</div>
      </div>
    `
      ).join("");
    }
    renderModals() {
      const snap = this.engine.getSnapshot();
      const wizard = this.engine.getActiveWizard();
      const tlsPkt = this.engine.getTlsWarningPacket();
      const shiftBanner = this.engine.getShiftCompleteBanner();
      if (snap.screen === "gameover" || snap.screen === "victory") {
        const won = snap.screen === "victory";
        this.elModalOverlay.classList.remove("hidden");
        this.elModalOverlay.innerHTML = `
        <div class="modal-card ${won ? "modal-gold" : "modal-red"}">
          <img src="assets/sprites/${won ? "gold_badge.png" : "warning_beacon.png"}" alt="" class="modal-hero-img" />
          <div class="modal-kicker">${won ? "ALL 5 SHIFTS COMPLETED" : "PORTAL INTEGRITY DEPLETED"}</div>
          <h2>${won ? "Cipher Shield Fortress Secured!" : "Oakridge Portal Breached!"}</h2>
          <p class="modal-lead">
            ${won ? "Outstanding work, Blue-Team Architect! You defended Oakridge Academy against SQL Injection, MITM eavesdroppers, brute-force bots, and privilege escalation." : "Too many cyber threats slipped past the defenses \u2014 but every blue-team analyst learns from each incident! Review the clues and try again."}
          </p>
          <div class="summary-stats">
            <div class="stat-box"><span>Final Score</span><strong>${snap.score}</strong></div>
            <div class="stat-box"><span>Threats Handled</span><strong>${snap.defendedCount}</strong></div>
            <div class="stat-box"><span>Gold Badges</span><strong>${snap.unlockedBadges.length}/${GOLD_BADGES.length}</strong></div>
            <div class="stat-box"><span>IPs Banned</span><strong>${snap.bannedIps.length}</strong></div>
          </div>
          <div class="modal-actions">
            <button class="btn-primary" data-modal-restart="1" type="button">PLAY AGAIN</button>
            <button class="btn-ghost" data-modal-restart-tutorial="1" type="button">REPLAY TUTORIAL</button>
          </div>
        </div>
      `;
        return;
      }
      if (this.showBadgesModal) {
        this.elModalOverlay.classList.remove("hidden");
        const cards = GOLD_BADGES.map((b) => {
          const unlocked = snap.unlockedBadges.includes(b.id);
          return `
          <div class="badge-card ${unlocked ? "unlocked" : "locked"}">
            <img src="assets/sprites/gold_badge.png" alt="" class="badge-img" />
            <div class="badge-info">
              <div class="badge-name">${escapeHtml(b.name)} ${unlocked ? "\u2605" : "(Locked)"}</div>
              <div class="badge-sub">${escapeHtml(b.subtitle)}</div>
              ${unlocked ? `<div class="badge-tip"><strong>${escapeHtml(b.tipTitle)}:</strong> ${escapeHtml(b.realWorldTip)}</div>` : `<div class="badge-tip muted-text">Defend against this threat in-game to unlock its real-world security tip!</div>`}
            </div>
          </div>
        `;
        }).join("");
        this.elModalOverlay.innerHTML = `
        <div class="modal-card modal-wide modal-gold">
          <div class="modal-kicker">GOLD SHIELD ACHIEVEMENTS &amp; REAL-WORLD TIPS</div>
          <h2>Cybersecurity Badge Vault (${snap.unlockedBadges.length}/${GOLD_BADGES.length})</h2>
          <div class="badge-grid">${cards}</div>
          <div class="modal-actions">
            <button class="btn-primary" data-modal-close-badges="1" type="button">BACK TO OPS</button>
          </div>
        </div>
      `;
        return;
      }
      if (tlsPkt) {
        this.elModalOverlay.classList.remove("hidden");
        this.elModalOverlay.innerHTML = `
        <div class="modal-card modal-amber">
          <img src="assets/sprites/cracked_padlock.png" alt="Cracked Padlock" class="modal-hero-img pulse-amber" />
          <div class="modal-kicker">SECURE WARNING BLOCK \u2022 CONNECTION PAUSED</div>
          <h2>Untrusted TLS Certificate Detected!</h2>
          <p class="modal-lead">
            The TLS Verifier paused this connection before any student password could leak!
          </p>
          <div class="tls-report">
            <div><strong>Claimed Domain:</strong> <span class="mono">${escapeHtml(tlsPkt.cert.subject)}</span></div>
            <div><strong>Certificate Issuer:</strong> <span class="mono bad-text">${escapeHtml(tlsPkt.cert.issuer)}</span></div>
            <div><strong>Expiration:</strong> <span class="mono">${escapeHtml(tlsPkt.cert.validUntil)}</span></div>
            <div class="tls-reason"><strong>Why Trust Failed:</strong> ${escapeHtml(tlsPkt.cert.issueDetail ?? "Invalid public-key signature.")}</div>
          </div>
          <div class="real-world-box">
            <strong>How Public-Key Trust Works:</strong> Real browsers verify a digital signature chain back to a trusted Certificate Authority (CA). If the chain is broken, an eavesdropper could be in the middle!
          </div>
          <div class="modal-actions">
            <button class="btn-danger" data-modal-confirm-tls="1" type="button">BLOCK UNTRUSTED STREAM</button>
            <button class="btn-ghost" data-modal-cancel-tls="1" type="button">Back to Inspector</button>
          </div>
        </div>
      `;
        return;
      }
      if (wizard) {
        const iconMap = {
          welcome: "shield_fortress.png",
          sqli: "shield_fortress.png",
          mitm: "cracked_padlock.png",
          bruteforce: "warning_beacon.png",
          privilege: "shield_fortress.png"
        };
        const icon = iconMap[wizard.threatKey] ?? "shield_fortress.png";
        this.elModalOverlay.classList.remove("hidden");
        this.elModalOverlay.innerHTML = `
        <div class="modal-card modal-cyan">
          <img src="assets/sprites/${icon}" alt="" class="modal-hero-img" />
          <div class="modal-kicker">${escapeHtml(wizard.badgeLabel)}</div>
          <h2>${escapeHtml(wizard.title)}</h2>
          <p class="modal-lead">${escapeHtml(wizard.plainSummary)}</p>
          <div class="wizard-section">
            <div class="wizard-label">HOW TO SPOT IT</div>
            <ul>
              ${wizard.howToSpot.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
            </ul>
          </div>
          <div class="wizard-section">
            <div class="wizard-label">YOUR DEFENSE MOVE</div>
            <p>${escapeHtml(wizard.howToDefend)}</p>
          </div>
          <div class="real-world-box">
            <strong>Real-World Connection:</strong> ${escapeHtml(wizard.realWorldNote)}
          </div>
          <div class="modal-actions">
            <button class="btn-primary" data-modal-dismiss-wizard="1" type="button">${escapeHtml(wizard.actionLabel)}</button>
          </div>
        </div>
      `;
        return;
      }
      if (shiftBanner) {
        this.elModalOverlay.classList.remove("hidden");
        this.elModalOverlay.innerHTML = `
        <div class="modal-card modal-gold">
          <img src="assets/sprites/gold_badge.png" alt="Gold Shield" class="modal-hero-img" />
          <div class="modal-kicker">SHIFT ${shiftBanner.shift} COMPLETE \u2022 +15% INTEGRITY RESTORED</div>
          <h2>${escapeHtml(shiftBanner.title)}</h2>
          <p class="modal-lead">Great job keeping Oakridge Academy safe! Next up: <strong>${escapeHtml(shiftBanner.nextTitle)}</strong></p>
          <div class="modal-actions">
            <button class="btn-primary" data-modal-next-shift="1" type="button">START NEXT SHIFT</button>
          </div>
        </div>
      `;
        return;
      }
      this.elModalOverlay.classList.add("hidden");
      this.elModalOverlay.innerHTML = "";
    }
    showToast(toast) {
      if (this.toastTimeout !== null) {
        window.clearTimeout(this.toastTimeout);
      }
      const iconHtml = toast.kind === "badge" ? `<img src="assets/sprites/gold_badge.png" alt="Gold Shield Badge" class="toast-icon" />` : "";
      this.elToastContainer.innerHTML = `
      <div class="toast toast-${toast.kind}">
        ${iconHtml}
        <div class="toast-copy">
          <div class="toast-title">${escapeHtml(toast.title)}</div>
          <div class="toast-body">${escapeHtml(toast.body)}</div>
        </div>
      </div>
    `;
      this.elToastContainer.classList.remove("hidden");
      const duration = toast.kind === "badge" ? 5200 : 3400;
      this.toastTimeout = window.setTimeout(() => {
        this.elToastContainer.classList.add("hidden");
      }, duration);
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
    const canvas = document.getElementById("bg-canvas");
    if (!canvas) throw new Error("Missing #bg-canvas element");
    const audio = new OpsAudio();
    const visualizer = new CanvasVisualizer(canvas);
    const engine = new CipherShieldEngine();
    new UiController(engine, audio);
    engine.on("sfx", (name) => {
      switch (name) {
        case "click":
          audio.playClick();
          break;
        case "alert":
          audio.playAlert();
          break;
        case "shield":
          audio.playShieldSuccess();
          break;
        case "banhammer":
          audio.playBanhammer();
          break;
        case "tls_warning":
          audio.playTlsWarning();
          break;
        case "badge":
          audio.playBadgeUnlock();
          break;
        case "breach":
          audio.playBreach();
          break;
      }
    });
    engine.on("vfx", (name) => {
      switch (name) {
        case "shield":
          visualizer.triggerShieldSuccess();
          break;
        case "banhammer":
          visualizer.triggerBanhammer();
          break;
        case "badge":
          visualizer.triggerBadgeSparkle();
          break;
        case "breach":
          visualizer.triggerBreach();
          break;
      }
    });
    await engine.initPersistence();
    const onResize = () => visualizer.resize();
    window.addEventListener("resize", onResize);
    window.game = {
      get state() {
        return engine.getSnapshot();
      },
      sim(seconds) {
        engine.sim(seconds);
        visualizer.update(Math.min(0.1, seconds));
      },
      pause() {
        engine.pause();
      },
      resume() {
        engine.resume();
      },
      startNewGame(skipTutorial = false) {
        engine.startNewGame(skipTutorial);
      },
      selectPacket(id) {
        engine.selectPacket(id);
      },
      applyTool(action) {
        engine.applyTool(action);
      },
      confirmTlsBlock() {
        engine.confirmTlsBlock();
      },
      dismissWizard() {
        engine.dismissWizard();
      }
    };
    let lastTime = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1e3));
      lastTime = now;
      engine.step(dt);
      visualizer.update(dt);
      const snap = engine.getSnapshot();
      visualizer.render(snap.screen, engine.getPackets(), snap.integrity, snap.activePacketId);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4LmpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW9NYW5hZ2VyLnRzIiwgIi4uL3NyYy9jYW52YXNWaXN1YWxpemVyLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2RhdGEvY29udGVudC50cyIsICIuLi9zcmMvZ2FtZUVuZ2luZS50cyIsICIuLi9zcmMvdWlDb250cm9sbGVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgT3BzQXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgYmdtTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2NpcGhlcl9zaGllbGRfZm9ydHJlc3NfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXRBbmRVbmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtTG9hZGVkKSB7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHRydWU7XG4gICAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2N5YmVyX29wcy5tcDMnLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBuZXh0ID0gIXRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMuYXVkaW8uc2V0TXV0ZWQobmV4dCk7XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3ludGgoZm46IChjdHg6IEF1ZGlvQ29udGV4dCwgZGVzdDogR2Fpbk5vZGUsIG5vdzogbnVtYmVyKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IGRlc3QgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWRlc3QgfHwgY3R4LnN0YXRlICE9PSAncnVubmluZycpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgZm4oY3R4LCBkZXN0LCBjdHguY3VycmVudFRpbWUpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIFdlYkF1ZGlvIHNjaGVkdWxpbmcgZWRnZSBlcnJvcnNcbiAgICB9XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5zeW50aCgoY3R4LCBkZXN0LCBub3cpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNjgwLCBub3cpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDk4MCwgbm93ICsgMC4wNTUpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTQsIG5vdyk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNjUpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2FpbikuY29ubmVjdChkZXN0KTtcbiAgICAgIG9zYy5zdGFydChub3cpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgMC4wNyk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5QWxlcnQoKTogdm9pZCB7XG4gICAgdGhpcy5zeW50aCgoY3R4LCBkZXN0LCBub3cpID0+IHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjsgaSsrKSB7XG4gICAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBjb25zdCB0ID0gbm93ICsgaSAqIDAuMTM7XG4gICAgICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg1MjAsIHQpO1xuICAgICAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDc2MCwgdCArIDAuMDkpO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wOCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4xMSk7XG4gICAgICAgIG9zYy5jb25uZWN0KGdhaW4pLmNvbm5lY3QoZGVzdCk7XG4gICAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgICAgb3NjLnN0b3AodCArIDAuMTIpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcGxheVNoaWVsZFN1Y2Nlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5zeW50aCgoY3R4LCBkZXN0LCBub3cpID0+IHtcbiAgICAgIGNvbnN0IG5vdGVzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTldO1xuICAgICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBjb25zdCB0ID0gbm93ICsgaWR4ICogMC4wNTU7XG4gICAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNiwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4yMik7XG4gICAgICAgIG9zYy5jb25uZWN0KGdhaW4pLmNvbm5lY3QoZGVzdCk7XG4gICAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgICAgb3NjLnN0b3AodCArIDAuMjQpO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5QmFuaGFtbWVyKCk6IHZvaWQge1xuICAgIHRoaXMuc3ludGgoKGN0eCwgZGVzdCwgbm93KSA9PiB7XG4gICAgICAvLyBIZWF2eSBsb3cgaW1wYWN0IHRodWRcbiAgICAgIGNvbnN0IGJhc3MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgYmFzc0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmFzcy50eXBlID0gJ3NpbmUnO1xuICAgICAgYmFzcy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTc1LCBub3cpO1xuICAgICAgYmFzcy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0Miwgbm93ICsgMC4yNCk7XG4gICAgICBiYXNzR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuNDIsIG5vdyk7XG4gICAgICBiYXNzR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMjgpO1xuICAgICAgYmFzcy5jb25uZWN0KGJhc3NHYWluKS5jb25uZWN0KGRlc3QpO1xuICAgICAgYmFzcy5zdGFydChub3cpO1xuICAgICAgYmFzcy5zdG9wKG5vdyArIDAuMyk7XG5cbiAgICAgIC8vIE1ldGFsbGljIGNsYW5nIG92ZXJ0b25lXG4gICAgICBjb25zdCBjbGFuZyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBjbGFuZ0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY2xhbmcudHlwZSA9ICdzcXVhcmUnO1xuICAgICAgY2xhbmcuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDQyMCwgbm93KTtcbiAgICAgIGNsYW5nLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDIxMCwgbm93ICsgMC4xNCk7XG4gICAgICBjbGFuZ0dhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE0LCBub3cpO1xuICAgICAgY2xhbmdHYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xNik7XG4gICAgICBjbGFuZy5jb25uZWN0KGNsYW5nR2FpbikuY29ubmVjdChkZXN0KTtcbiAgICAgIGNsYW5nLnN0YXJ0KG5vdyk7XG4gICAgICBjbGFuZy5zdG9wKG5vdyArIDAuMTcpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheVRsc1dhcm5pbmcoKTogdm9pZCB7XG4gICAgdGhpcy5zeW50aCgoY3R4LCBkZXN0LCBub3cpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNDQwLCBub3cpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgzMzAsIG5vdyArIDAuMTEpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTgsIG5vdyk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4yNik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKS5jb25uZWN0KGRlc3QpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyAwLjI4KTtcbiAgICB9KTtcbiAgfVxuXG4gIHBsYXlCYWRnZVVubG9jaygpOiB2b2lkIHtcbiAgICB0aGlzLnN5bnRoKChjdHgsIGRlc3QsIG5vdykgPT4ge1xuICAgICAgY29uc3Qgbm90ZXMgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XTtcbiAgICAgIG5vdGVzLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgY29uc3QgdCA9IG5vdyArIGlkeCAqIDAuMDg1O1xuICAgICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjIsIHQpO1xuICAgICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMzIpO1xuICAgICAgICBvc2MuY29ubmVjdChnYWluKS5jb25uZWN0KGRlc3QpO1xuICAgICAgICBvc2Muc3RhcnQodCk7XG4gICAgICAgIG9zYy5zdG9wKHQgKyAwLjM0KTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheUJyZWFjaCgpOiB2b2lkIHtcbiAgICB0aGlzLnN5bnRoKChjdHgsIGRlc3QsIG5vdykgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgyMjAsIG5vdyk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDExMCwgbm93ICsgMC4zMik7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yMiwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjM1KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pLmNvbm5lY3QoZGVzdCk7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuMzYpO1xuICAgIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgVHJhZmZpY1BhY2tldCwgU2NyZWVuU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHNwYXJrbGU/OiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgUmlwcGxlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG59XG5cbmludGVyZmFjZSBTbGFtQW5pbSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBlbGFwc2VkOiBudW1iZXI7XG4gIGR1cmF0aW9uOiBudW1iZXI7XG4gIHNwcml0ZUtleTogJ2JhbmhhbW1lcicgfCAnZ29sZF9iYWRnZSc7XG59XG5cbmV4cG9ydCBjbGFzcyBDYW52YXNWaXN1YWxpemVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcblxuICBwcml2YXRlIGltYWdlczogUmVjb3JkPHN0cmluZywgSFRNTEltYWdlRWxlbWVudD4gPSB7fTtcbiAgcHJpdmF0ZSBsb2FkZWQ6IFJlY29yZDxzdHJpbmcsIGJvb2xlYW4+ID0ge307XG5cbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSByaXBwbGVzOiBSaXBwbGVbXSA9IFtdO1xuICBwcml2YXRlIHNsYW1zOiBTbGFtQW5pbVtdID0gW107XG4gIHByaXZhdGUgYnJlYWNoRmxhc2ggPSAwO1xuXG4gIHByaXZhdGUgYW1iaWVudERvdHM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHNwZWVkOiBudW1iZXI7IHNpemU6IG51bWJlcjsgYWxwaGE6IG51bWJlciB9PiA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuXG4gICAgdGhpcy5sb2FkSW1hZ2UoJ2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9vcHNfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkSW1hZ2UoJ3NoaWVsZCcsICdhc3NldHMvc3ByaXRlcy9zaGllbGRfZm9ydHJlc3MucG5nJyk7XG4gICAgdGhpcy5sb2FkSW1hZ2UoJ3BhZGxvY2snLCAnYXNzZXRzL3Nwcml0ZXMvY3JhY2tlZF9wYWRsb2NrLnBuZycpO1xuICAgIHRoaXMubG9hZEltYWdlKCdiZWFjb24nLCAnYXNzZXRzL3Nwcml0ZXMvd2FybmluZ19iZWFjb24ucG5nJyk7XG4gICAgdGhpcy5sb2FkSW1hZ2UoJ2JhbmhhbW1lcicsICdhc3NldHMvc3ByaXRlcy9pcF9iYW5oYW1tZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkSW1hZ2UoJ2dvbGRfYmFkZ2UnLCAnYXNzZXRzL3Nwcml0ZXMvZ29sZF9iYWRnZS5wbmcnKTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzY7IGkrKykge1xuICAgICAgdGhpcy5hbWJpZW50RG90cy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgc3BlZWQ6IDAuMDE1ICsgTWF0aC5yYW5kb20oKSAqIDAuMDM1LFxuICAgICAgICBzaXplOiAxLjUgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgICBhbHBoYTogMC4xNSArIE1hdGgucmFuZG9tKCkgKiAwLjM1LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZEltYWdlKGtleTogc3RyaW5nLCBzcmM6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGltZyA9IG5ldyBJbWFnZSgpO1xuICAgIGltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmxvYWRlZFtrZXldID0gdHJ1ZTtcbiAgICB9O1xuICAgIGltZy5zcmMgPSBzcmM7XG4gICAgdGhpcy5pbWFnZXNba2V5XSA9IGltZztcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgzMjAsIHdpbmRvdy5pbm5lcldpZHRoKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDMyMCwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLndpZHRoID0gYCR7dGhpcy53aWR0aH1weGA7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUuaGVpZ2h0ID0gYCR7dGhpcy5oZWlnaHR9cHhgO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybSh0aGlzLmRwciwgMCwgMCwgdGhpcy5kcHIsIDAsIDApO1xuICB9XG5cbiAgdHJpZ2dlclNoaWVsZFN1Y2Nlc3MoKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogMC41MjtcbiAgICBjb25zdCBjeSA9IHRoaXMuaGVpZ2h0ICogMC41O1xuICAgIHRoaXMucmlwcGxlcy5wdXNoKHtcbiAgICAgIHg6IGN4LFxuICAgICAgeTogY3ksXG4gICAgICByYWRpdXM6IDI2LFxuICAgICAgbWF4UmFkaXVzOiBNYXRoLm1pbih0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjM0LFxuICAgICAgbGlmZTogMC42NSxcbiAgICAgIG1heExpZmU6IDAuNjUsXG4gICAgICBjb2xvcjogJyMyMmQzZWUnLFxuICAgIH0pO1xuICAgIHRoaXMuc3Bhd25CdXJzdChjeCwgY3ksICcjMzRkMzk5JywgMTgsIGZhbHNlKTtcbiAgfVxuXG4gIHRyaWdnZXJCYW5oYW1tZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogMC41MjtcbiAgICBjb25zdCBjeSA9IHRoaXMuaGVpZ2h0ICogMC40ODtcbiAgICB0aGlzLnNsYW1zLnB1c2goe1xuICAgICAgeDogY3gsXG4gICAgICB5OiBjeSxcbiAgICAgIGVsYXBzZWQ6IDAsXG4gICAgICBkdXJhdGlvbjogMC44NSxcbiAgICAgIHNwcml0ZUtleTogJ2JhbmhhbW1lcicsXG4gICAgfSk7XG4gICAgdGhpcy5yaXBwbGVzLnB1c2goe1xuICAgICAgeDogY3gsXG4gICAgICB5OiBjeSxcbiAgICAgIHJhZGl1czogMjAsXG4gICAgICBtYXhSYWRpdXM6IE1hdGgubWluKHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuMzYsXG4gICAgICBsaWZlOiAwLjcsXG4gICAgICBtYXhMaWZlOiAwLjcsXG4gICAgICBjb2xvcjogJyNmNDNmNWUnLFxuICAgIH0pO1xuICAgIHRoaXMuc3Bhd25CdXJzdChjeCwgY3ksICcjZmI3MTg1JywgMjgsIGZhbHNlKTtcbiAgICB0aGlzLnNwYXduQnVyc3QoY3gsIGN5LCAnIzM4YmRmOCcsIDEyLCBmYWxzZSk7XG4gIH1cblxuICB0cmlnZ2VyQmFkZ2VTcGFya2xlKCk6IHZvaWQge1xuICAgIGNvbnN0IGN4ID0gdGhpcy53aWR0aCAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHRoaXMuaGVpZ2h0ICogMC40MjtcbiAgICB0aGlzLnNsYW1zLnB1c2goe1xuICAgICAgeDogY3gsXG4gICAgICB5OiBjeSxcbiAgICAgIGVsYXBzZWQ6IDAsXG4gICAgICBkdXJhdGlvbjogMS4yNSxcbiAgICAgIHNwcml0ZUtleTogJ2dvbGRfYmFkZ2UnLFxuICAgIH0pO1xuICAgIHRoaXMucmlwcGxlcy5wdXNoKHtcbiAgICAgIHg6IGN4LFxuICAgICAgeTogY3ksXG4gICAgICByYWRpdXM6IDI4LFxuICAgICAgbWF4UmFkaXVzOiBNYXRoLm1pbih0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjQsXG4gICAgICBsaWZlOiAwLjksXG4gICAgICBtYXhMaWZlOiAwLjksXG4gICAgICBjb2xvcjogJyNmYmJmMjQnLFxuICAgIH0pO1xuICAgIHRoaXMuc3Bhd25CdXJzdChjeCwgY3ksICcjZmNkMzRkJywgMzYsIHRydWUpO1xuICB9XG5cbiAgdHJpZ2dlckJyZWFjaCgpOiB2b2lkIHtcbiAgICB0aGlzLmJyZWFjaEZsYXNoID0gMC42NTtcbiAgICBjb25zdCBjeCA9IHRoaXMud2lkdGggKiAwLjUyO1xuICAgIGNvbnN0IGN5ID0gdGhpcy5oZWlnaHQgKiAwLjU7XG4gICAgdGhpcy5yaXBwbGVzLnB1c2goe1xuICAgICAgeDogY3gsXG4gICAgICB5OiBjeSxcbiAgICAgIHJhZGl1czogMTgsXG4gICAgICBtYXhSYWRpdXM6IE1hdGgubWluKHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNDIsXG4gICAgICBsaWZlOiAwLjc1LFxuICAgICAgbWF4TGlmZTogMC43NSxcbiAgICAgIGNvbG9yOiAnI2VmNDQ0NCcsXG4gICAgfSk7XG4gICAgdGhpcy5zcGF3bkJ1cnN0KGN4LCBjeSwgJyNlZjQ0NDQnLCAyNCwgZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogc3RyaW5nLCBjb3VudDogbnVtYmVyLCBzcGFya2xlOiBib29sZWFuKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjQ1O1xuICAgICAgY29uc3Qgc3BlZWQgPSA3MCArIE1hdGgucmFuZG9tKCkgKiAxOTA7XG4gICAgICBjb25zdCBtYXhMaWZlID0gMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjU1O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICBsaWZlOiBtYXhMaWZlLFxuICAgICAgICBtYXhMaWZlLFxuICAgICAgICBzaXplOiBzcGFya2xlID8gMyArIE1hdGgucmFuZG9tKCkgKiA0LjUgOiAyICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNwYXJrbGUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGltZSArPSBkdDtcbiAgICBpZiAodGhpcy5icmVhY2hGbGFzaCA+IDApIHtcbiAgICAgIHRoaXMuYnJlYWNoRmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLmJyZWFjaEZsYXNoIC0gZHQgKiAxLjQpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmFtYmllbnREb3RzKSB7XG4gICAgICBkLnggKz0gZC5zcGVlZCAqIGR0O1xuICAgICAgaWYgKGQueCA+IDEuMDUpIHtcbiAgICAgICAgZC54ID0gLTAuMDU7XG4gICAgICAgIGQueSA9IE1hdGgucmFuZG9tKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAudnggKj0gMC45NDtcbiAgICAgIHAudnkgKj0gMC45NDtcbiAgICAgIHAubGlmZSAtPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnJpcHBsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLnJpcHBsZXNbaV07XG4gICAgICByLmxpZmUgLT0gZHQ7XG4gICAgICBjb25zdCB0ID0gMSAtIE1hdGgubWF4KDAsIHIubGlmZSAvIHIubWF4TGlmZSk7XG4gICAgICByLnJhZGl1cyA9IDIwICsgKHIubWF4UmFkaXVzIC0gMjApICogKDEgLSBNYXRoLnBvdygxIC0gdCwgMykpO1xuICAgICAgaWYgKHIubGlmZSA8PSAwKSB0aGlzLnJpcHBsZXMuc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnNsYW1zLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zbGFtc1tpXTtcbiAgICAgIHMuZWxhcHNlZCArPSBkdDtcbiAgICAgIGlmIChzLmVsYXBzZWQgPj0gcy5kdXJhdGlvbikgdGhpcy5zbGFtcy5zcGxpY2UoaSwgMSk7XG4gICAgfVxuICB9XG5cbiAgcmVuZGVyKHNjcmVlbjogU2NyZWVuU3RhdGUsIHBhY2tldHM6IFRyYWZmaWNQYWNrZXRbXSwgaW50ZWdyaXR5OiBudW1iZXIsIGFjdGl2ZVBhY2tldElkOiBzdHJpbmcgfCBudWxsKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAvLyAxLiBEYXJrLWluZGlnbyBiYXNlIGZpbGwgKyBnZW5lcmF0ZWQgb3BzIGJhY2tncm91bmQgaW1hZ2VcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwYjEwMjYnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICBpZiAodGhpcy5sb2FkZWQuYmcpIHtcbiAgICAgIGNvbnN0IGltZyA9IHRoaXMuaW1hZ2VzLmJnO1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh0aGlzLndpZHRoIC8gaW1nLndpZHRoLCB0aGlzLmhlaWdodCAvIGltZy5oZWlnaHQpO1xuICAgICAgY29uc3QgZHcgPSBpbWcud2lkdGggKiBzY2FsZTtcbiAgICAgIGNvbnN0IGRoID0gaW1nLmhlaWdodCAqIHNjYWxlO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHNjcmVlbiA9PT0gJ3RpdGxlJyA/IDAuODIgOiAwLjQ1O1xuICAgICAgY3R4LmRyYXdJbWFnZShpbWcsICh0aGlzLndpZHRoIC0gZHcpICogMC41LCAodGhpcy5oZWlnaHQgLSBkaCkgKiAwLjUsIGR3LCBkaCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDIuIFN1YnRsZSBhbmltYXRlZCBkYXRhIGZsb3cgbGluZXMgJiBhbWJpZW50IGN5YmVyIG5vZGVzXG4gICAgY3R4LnNhdmUoKTtcbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5hbWJpZW50RG90cykge1xuICAgICAgY29uc3QgcHggPSBkLnggKiB0aGlzLndpZHRoO1xuICAgICAgY29uc3QgcHkgPSBkLnkgKiB0aGlzLmhlaWdodDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSg1NiwgMTg5LCAyNDgsICR7ZC5hbHBoYX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocHgsIHB5LCBkLnNpemUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICBpZiAoc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnJlbmRlclRpdGxlQmFja2Ryb3AoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZW5kZXJMaXZlTmV0d29ya0JhY2tncm91bmQocGFja2V0cywgaW50ZWdyaXR5LCBhY3RpdmVQYWNrZXRJZCk7XG4gICAgfVxuXG4gICAgLy8gMy4gUmlwcGxlc1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnJpcHBsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgci5saWZlIC8gci5tYXhMaWZlKSAqIDAuNjU7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gci5jb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHIueCwgci55LCByLnJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyA0LiBQYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgaWYgKHAuc3BhcmtsZSkge1xuICAgICAgICBjdHgudHJhbnNsYXRlKHAueCwgcC55KTtcbiAgICAgICAgY3R4LnJvdGF0ZSh0aGlzLnRpbWUgKiA0ICsgcC5zaXplKTtcbiAgICAgICAgY3R4LmZpbGxSZWN0KC1wLnNpemUsIC1wLnNpemUgKiAwLjI1LCBwLnNpemUgKiAyLCBwLnNpemUgKiAwLjUpO1xuICAgICAgICBjdHguZmlsbFJlY3QoLXAuc2l6ZSAqIDAuMjUsIC1wLnNpemUsIHAuc2l6ZSAqIDAuNSwgcC5zaXplICogMik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocC54LCBwLnksIHAuc2l6ZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyA1LiBBbmltYXRlZCBTbGFtIFNwcml0ZXMgKEJhbmhhbW1lciAvIEdvbGQgU2hpZWxkIEJhZGdlKVxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNsYW1zKSB7XG4gICAgICBjb25zdCBpbWcgPSB0aGlzLmltYWdlc1tzLnNwcml0ZUtleV07XG4gICAgICBpZiAoIXRoaXMubG9hZGVkW3Muc3ByaXRlS2V5XSB8fCAhaW1nKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHQgPSBzLmVsYXBzZWQgLyBzLmR1cmF0aW9uO1xuICAgICAgY29uc3QgYWxwaGEgPSB0IDwgMC43ID8gMSA6IE1hdGgubWF4KDAsIDEgLSAodCAtIDAuNykgLyAwLjMpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LnRyYW5zbGF0ZShzLngsIHMueSk7XG4gICAgICBpZiAocy5zcHJpdGVLZXkgPT09ICdiYW5oYW1tZXInKSB7XG4gICAgICAgIGNvbnN0IHN3aW5nID0gdCA8IDAuMjUgPyAtMC45ICsgKHQgLyAwLjI1KSAqIDEuMTUgOiAwLjI1ICogTWF0aC5leHAoLSh0IC0gMC4yNSkgKiA2KTtcbiAgICAgICAgY29uc3Qgc2NhbGUgPSB0IDwgMC4yNSA/IDAuNzUgKyAodCAvIDAuMjUpICogMC4zNSA6IDEuMDU7XG4gICAgICAgIGN0eC5yb3RhdGUoc3dpbmcpO1xuICAgICAgICBjdHguc2NhbGUoc2NhbGUsIHNjYWxlKTtcbiAgICAgICAgY3R4LmRyYXdJbWFnZShpbWcsIC02NCwgLTY0LCAxMjgsIDEyOCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBwb3AgPSB0IDwgMC4yID8gMC40ICsgKHQgLyAwLjIpICogMC43NSA6IDEuMCArIE1hdGguc2luKHQgKiAxMCkgKiAwLjA0O1xuICAgICAgICBjdHguc2NhbGUocG9wLCBwb3ApO1xuICAgICAgICBjdHguZHJhd0ltYWdlKGltZywgLTY4LCAtNjgsIDEzNiwgMTM2KTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gNi4gUmVkIGJyZWFjaCBmbGFzaCB2aWduZXR0ZVxuICAgIGlmICh0aGlzLmJyZWFjaEZsYXNoID4gMCkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyMzksIDY4LCA2OCwgJHt0aGlzLmJyZWFjaEZsYXNoICogMC4yOH0pYDtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGl0bGVCYWNrZHJvcCgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBjeCA9IHRoaXMud2lkdGggKiAwLjU7XG4gICAgY29uc3QgY3kgPSB0aGlzLmhlaWdodCAqIDAuNTtcbiAgICBjb25zdCBiYXNlUiA9IE1hdGgubWluKHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuMzQ7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoY3gsIGN5KTtcblxuICAgIC8vIE91dGVyIHB1bHNpbmcgY3lhbiByaW5nXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjIyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgYmFzZVIgKyBNYXRoLnNpbih0aGlzLnRpbWUgKiAxLjgpICogNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFJvdGF0aW5nIGRhc2hlZCBzZWN1cml0eSByYWRhciByaW5nXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgucm90YXRlKHRoaXMudGltZSAqIDAuMjUpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDk5LCAxMDIsIDI0MSwgMC4zMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgY3R4LnNldExpbmVEYXNoKFsxNCwgMTBdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCBiYXNlUiAqIDAuODIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIE9yYml0aW5nIG1pbmkgdGhyZWF0L3NoaWVsZCBpY29uc1xuICAgIGNvbnN0IG9yYml0Q291bnQgPSA2O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgb3JiaXRDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSB0aGlzLnRpbWUgKiAwLjQ1ICsgKGkgKiBNYXRoLlBJICogMikgLyBvcmJpdENvdW50O1xuICAgICAgY29uc3Qgb3ggPSBNYXRoLmNvcyhhbmcpICogYmFzZVIgKiAwLjkyO1xuICAgICAgY29uc3Qgb3kgPSBNYXRoLnNpbihhbmcpICogYmFzZVIgKiAwLjkyO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGkgJSAyID09PSAwID8gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjcpJyA6ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC43KSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKG94LCBveSwgNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJMaXZlTmV0d29ya0JhY2tncm91bmQoXG4gICAgcGFja2V0czogVHJhZmZpY1BhY2tldFtdLFxuICAgIGludGVncml0eTogbnVtYmVyLFxuICAgIGFjdGl2ZVBhY2tldElkOiBzdHJpbmcgfCBudWxsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IGN4ID0gdGhpcy53aWR0aCAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHRoaXMuaGVpZ2h0ICogMC41MjtcbiAgICBjb25zdCBzaGllbGRTaXplID0gTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC4yNDtcblxuICAgIC8vIEZhaW50IGFtYmllbnQgZm9ydHJlc3MgY29yZSB3YXRlcm1hcmsgaW4gY2VudGVyLWJhY2tcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMTY7XG4gICAgY29uc3QgcmluZ0NvbG9yID0gaW50ZWdyaXR5ID4gNTAgPyAnIzIyZDNlZScgOiBpbnRlZ3JpdHkgPiAyNSA/ICcjZmJiZjI0JyA6ICcjZWY0NDQ0JztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSByaW5nQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCBzaGllbGRTaXplICogMC45ICsgTWF0aC5zaW4odGhpcy50aW1lICogMi41KSAqIDUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBpZiAodGhpcy5sb2FkZWQuc2hpZWxkKSB7XG4gICAgICBjdHguZHJhd0ltYWdlKFxuICAgICAgICB0aGlzLmltYWdlcy5zaGllbGQsXG4gICAgICAgIGN4IC0gc2hpZWxkU2l6ZSAqIDAuNSxcbiAgICAgICAgY3kgLSBzaGllbGRTaXplICogMC41LFxuICAgICAgICBzaGllbGRTaXplLFxuICAgICAgICBzaGllbGRTaXplXG4gICAgICApO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gRmxhc2hpbmcgcmVkIHBlcmltZXRlciBnbG93IGlmIGEgYnJ1dGUtZm9yY2UgYXR0YWNrIGlzIGFjdGl2ZSBpbiBxdWV1ZVxuICAgIGNvbnN0IGhhc0JydXRlRm9yY2UgPSBwYWNrZXRzLnNvbWUoKHApID0+IHAudGhyZWF0VHlwZSA9PT0gJ2JydXRlZm9yY2UnKTtcbiAgICBpZiAoaGFzQnJ1dGVGb3JjZSkge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLnRpbWUgKiAxMCk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjQ0LCA2MywgOTQsICR7MC4xNCArIHB1bHNlICogMC4yMn0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSA4O1xuICAgICAgY3R4LnN0cm9rZVJlY3QoNCwgNCwgdGhpcy53aWR0aCAtIDgsIHRoaXMuaGVpZ2h0IC0gOCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBuZXR3b3JrIHB1bHNlIGFyY3MgZm9yIGFjdGl2ZSBwYWNrZXRzXG4gICAgZm9yIChjb25zdCBwa3Qgb2YgcGFja2V0cykge1xuICAgICAgY29uc3QgcHJvZ3Jlc3MgPSAxIC0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgcGt0LnRpbWVSZW1haW5pbmcgLyBwa3QubWF4VGltZSkpO1xuICAgICAgY29uc3QgeVJhdGlvID0gMC4yNCArIChwa3QubGFuZSAlIDQpICogMC4xODtcbiAgICAgIGNvbnN0IHB4ID0gdGhpcy53aWR0aCAqICgwLjA2ICsgcHJvZ3Jlc3MgKiAwLjg4KTtcbiAgICAgIGNvbnN0IHB5ID0gdGhpcy5oZWlnaHQgKiB5UmF0aW87XG4gICAgICBjb25zdCBpc1NlbGVjdGVkID0gcGt0LmlkID09PSBhY3RpdmVQYWNrZXRJZDtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGlzU2VsZWN0ZWQgPyAwLjU1IDogMC4yNDtcbiAgICAgIGNvbnN0IGNvbG9yID1cbiAgICAgICAgcGt0LnRocmVhdFR5cGUgPT09ICdzYWZlJ1xuICAgICAgICAgID8gJyMzNGQzOTknXG4gICAgICAgICAgOiBwa3QudGhyZWF0VHlwZSA9PT0gJ21pdG0nXG4gICAgICAgICAgPyAnI2Y1OWUwYidcbiAgICAgICAgICA6IHBrdC50aHJlYXRUeXBlID09PSAnYnJ1dGVmb3JjZSdcbiAgICAgICAgICA/ICcjZjQzZjVlJ1xuICAgICAgICAgIDogJyMzOGJkZjgnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhweCwgcHksIGlzU2VsZWN0ZWQgPyA5IDogNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IHsgQ29uY2VwdFdpemFyZCwgR29sZEJhZGdlLCBTaGlmdENvbmZpZywgVGhyZWF0VHlwZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfV0laQVJEUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdFdpemFyZD4gPSB7XG4gIHdlbGNvbWU6IHtcbiAgICBpZDogJ3dlbGNvbWUnLFxuICAgIHRocmVhdEtleTogJ3dlbGNvbWUnLFxuICAgIGJhZGdlTGFiZWw6ICdCTFVFLVRFQU0gQlJJRUZJTkcnLFxuICAgIHRpdGxlOiAnV2VsY29tZSB0byBDaXBoZXIgU2hpZWxkIEZvcnRyZXNzIScsXG4gICAgcGxhaW5TdW1tYXJ5OlxuICAgICAgJ1lvdSBhcmUgdGhlIGN5YmVyc2VjdXJpdHkgYXJjaGl0ZWN0IHByb3RlY3RpbmcgT2FrcmlkZ2UgQWNhZGVteVx1MjAxOXMgU2Nob29sIFBvcnRhbC4gU3R1ZGVudHMsIHRlYWNoZXJzLCBhbmQgcGFyZW50cyByZWx5IG9uIHlvdSB0byBsZXQgc2FmZSB0cmFmZmljIGluIHdoaWxlIHN0b3BwaW5nIGN5YmVyIGF0dGFja2Vycy4nLFxuICAgIGhvd1RvU3BvdDogW1xuICAgICAgJ1dhdGNoIHRoZSBJbmNvbWluZyBUcmFmZmljIFF1ZXVlIG9uIHRoZSBsZWZ0IFx1MjAxNCBldmVyeSByZXF1ZXN0IHRyYXZlbHMgdG93YXJkIHRoZSBQb3J0YWwgQ29yZS4nLFxuICAgICAgJ0NsaWNrIG9yIHRhcCBhbnkgcmVxdWVzdCB0byBvcGVuIGl0IGluIHRoZSBFdmlkZW5jZSBJbnNwZWN0b3IuJyxcbiAgICAgICdDaGVjayBpdHMgUXVlcnksIFRMUyBQYWRsb2NrLCBMb2dpbiBSYXRlLCBhbmQgUGVybWlzc2lvbnMgYmVmb3JlIGNob29zaW5nIGEgZGVmZW5zZSB0b29sIScsXG4gICAgXSxcbiAgICBob3dUb0RlZmVuZDpcbiAgICAgICdMZXRcdTIwMTlzIHN0YXJ0IHdpdGggYSBxdWljayBoYW5kcy1vbiBkcmlsbDogaW5zcGVjdCBNYXlhIENoZW5cdTIwMTlzIHNhZmUgc3R1ZGVudCBsb2dpbiBhbmQgY2xpY2sgQVBQUk9WRSBTQUZFLicsXG4gICAgcmVhbFdvcmxkTm90ZTpcbiAgICAgICdSZWFsIFNlY3VyaXR5IE9wZXJhdGlvbnMgQ2VudGVycyAoU09DcykgbW9uaXRvciBsaXZlIGRhc2hib2FyZHMganVzdCBsaWtlIHRoaXMgdG8ga2VlcCBzY2hvb2xzLCBob3NwaXRhbHMsIGFuZCB3ZWJzaXRlcyBzYWZlLicsXG4gICAgYWN0aW9uTGFiZWw6ICdTVEFSVCBHVUlERUQgRFJJTEwnLFxuICB9LFxuICBzcWxpOiB7XG4gICAgaWQ6ICdzcWxpJyxcbiAgICB0aHJlYXRLZXk6ICdzcWxpJyxcbiAgICBiYWRnZUxhYmVsOiAnTkVXIFRIUkVBVCBcdTIwMjIgU1FMIElOSkVDVElPTicsXG4gICAgdGl0bGU6ICdTbmVha3kgQ29kZSBpbiBhIExvZ2luIEJveCAoU1FMIEluamVjdGlvbiknLFxuICAgIHBsYWluU3VtbWFyeTpcbiAgICAgICdBbiBhdHRhY2tlciB0eXBlZCBkYXRhYmFzZSBjb21tYW5kcyBsaWtlIFxcJyBPUiBcXCcxXFwnPVxcJzFcXCcgLS0gaW50byBhIGxvZ2luIGJveCwgdHJ5aW5nIHRvIHRyaWNrIHRoZSBzY2hvb2wgZGF0YWJhc2UgaW50byBsZXR0aW5nIHRoZW0gaW4gd2l0aG91dCBhIHBhc3N3b3JkIScsXG4gICAgaG93VG9TcG90OiBbXG4gICAgICAnTG9vayBhdCB0aGUgUXVlcnkgLyBQYXlsb2FkIGJveCBmb3Igd2VpcmQgc3ltYm9scyBsaWtlIHNpbmdsZSBxdW90ZXMgKFxcJyksIE9SIDE9MSwgVU5JT04gU0VMRUNULCBvciBkb3VibGUgZGFzaGVzICgtLSkuJyxcbiAgICAgICdOb3JtYWwgdXNlcm5hbWVzIG9ubHkgaGF2ZSBsZXR0ZXJzLCBudW1iZXJzLCBvciBkb3RzIFx1MjAxNCBuZXZlciBkYXRhYmFzZSBjb21tYW5kcy4nLFxuICAgIF0sXG4gICAgaG93VG9EZWZlbmQ6XG4gICAgICAnVXNlIHRoZSBJTlBVVCBTQU5JVElaRVIgdG9vbCB0byByZXBsYWNlIHRoZSByYXcgdGV4dCB3aXRoIGEgUGFyYW1ldGVyaXplZCBRdWVyeSwgd2hpY2ggdHJlYXRzIHVzZXIgaW5wdXQgc3RyaWN0bHkgYXMgcGxhaW4gZGF0YS4nLFxuICAgIHJlYWxXb3JsZE5vdGU6XG4gICAgICAnSW4gcmVhbCBhcHBzLCBkZXZlbG9wZXJzIHVzZSBwYXJhbWV0ZXJpemVkIHF1ZXJpZXMgKHByZXBhcmVkIHN0YXRlbWVudHMpIHNvIGZvcm0gaW5wdXRzIGNhbiBuZXZlciByZXdyaXRlIGRhdGFiYXNlIGluc3RydWN0aW9ucy4nLFxuICAgIGFjdGlvbkxhYmVsOiAnR09UIElUIFx1MjAxNCBTQU5JVElaRSBJVCEnLFxuICB9LFxuICBtaXRtOiB7XG4gICAgaWQ6ICdtaXRtJyxcbiAgICB0aHJlYXRLZXk6ICdtaXRtJyxcbiAgICBiYWRnZUxhYmVsOiAnTkVXIFRIUkVBVCBcdTIwMjIgTUFOLUlOLVRIRS1NSURETEUgKE1JVE0pJyxcbiAgICB0aXRsZTogJ0NyYWNrZWQgUGFkbG9jazogVW50cnVzdGVkIENvbm5lY3Rpb24hJyxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnU29tZW9uZSBpcyB0cnlpbmcgdG8gZWF2ZXNkcm9wIGJldHdlZW4gYSBzdHVkZW50XHUyMDE5cyBsYXB0b3AgYW5kIHRoZSBzY2hvb2wgcG9ydGFsISBCZWNhdXNlIHRoZXkgZG9uXHUyMDE5dCBoYXZlIHRoZSBzY2hvb2xcdTIwMTlzIHNlY3JldCBwcml2YXRlIGtleSwgdGhlaXIgVExTIGNlcnRpZmljYXRlIGlzIGZha2Ugb3IgYnJva2VuLicsXG4gICAgaG93VG9TcG90OiBbXG4gICAgICAnU3BvdCB0aGUgQ1JBQ0tFRCBHTE9XSU5HIFBBRExPQ0sgaWNvbiBvbiB0aGUgcGFja2V0IGFuZCBpbiB0aGUgQ2VydGlmaWNhdGUgQ2hhaW4gcGFuZWwuJyxcbiAgICAgICdDaGVjayB0aGUgQ2VydGlmaWNhdGUgSXNzdWVyIGFuZCBEb21haW46IGxvb2sgZm9yIFNlbGYtU2lnbmVkLCBFeHBpcmVkLCBvciBtaXNtYXRjaGVkIGRvbWFpbnMgbGlrZSBvYWtyaWRnZS1mcmVlLXdpZmkueHl6LicsXG4gICAgXSxcbiAgICBob3dUb0RlZmVuZDpcbiAgICAgICdVc2UgdGhlIFRMUyBWRVJJRklFUiB0b29sLiBJdCB3aWxsIHBhdXNlIHRoZSB1bnRydXN0ZWQgc3RyZWFtIHdpdGggYSBTZWN1cmUgV2FybmluZyBCbG9jayBzbyB5b3UgY2FuIHZlcmlmeSB3aHkgdGhlIGNoYWluIGZhaWxlZCBhbmQgYmxvY2sgdGhlIGVhdmVzZHJvcHBlci4nLFxuICAgIHJlYWxXb3JsZE5vdGU6XG4gICAgICAnQWx3YXlzIGNoZWNrIGZvciB0aGUgdW5icm9rZW4gcGFkbG9jayBhbmQgZXhhY3Qgd2ViIGFkZHJlc3MgKGh0dHBzOi8vKSBpbiB5b3VyIGJyb3dzZXIgYmVmb3JlIGVudGVyaW5nIHBhc3N3b3JkcyBvbiBwdWJsaWMgV2ktRmkhJyxcbiAgICBhY3Rpb25MYWJlbDogJ0dPVCBJVCBcdTIwMTQgVkVSSUZZIFRMUyEnLFxuICB9LFxuICBicnV0ZWZvcmNlOiB7XG4gICAgaWQ6ICdicnV0ZWZvcmNlJyxcbiAgICB0aHJlYXRLZXk6ICdicnV0ZWZvcmNlJyxcbiAgICBiYWRnZUxhYmVsOiAnTkVXIFRIUkVBVCBcdTIwMjIgQlJVVEUtRk9SQ0UgQ1JBQ0tJTkcnLFxuICAgIHRpdGxlOiAnRmxhc2hpbmcgUmVkIEJlYWNvbjogUGFzc3dvcmQgRmxvb2QhJyxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnQW4gYXV0b21hdGVkIGJvdCBpcyBndWVzc2luZyBodW5kcmVkcyBvZiBwYXNzd29yZHMgcGVyIG1pbnV0ZSB0byBicmVhayBpbnRvIGFuIGFjY291bnQhIFdlYWsgb3IgdW5zYWx0ZWQgcGFzc3dvcmRzIGdldCBjcmFja2VkIGZhc3Qgd2hlbiBhdHRhY2tlcnMgdHJ5IG1pbGxpb25zIG9mIGNvbWJpbmF0aW9ucy4nLFxuICAgIGhvd1RvU3BvdDogW1xuICAgICAgJ1dhdGNoIGZvciBGTEFTSElORyBSRUQgV0FSTklORyBMSUdIVFMgYW5kIGFibm9ybWFsIGxvZ2luIHNwZWVkcyAobGlrZSAzMjBcdTIwMTM5NTAgcmVxL21pbikuJyxcbiAgICAgICdDaGVjayB0aGUgUGFzc3dvcmQgU2VjdXJpdHkgZmllbGQgZm9yIFVuc2FsdGVkIEhhc2ggb3IgUmVwZWF0ZWQgRmFpbGVkIExvZ2lucyBmcm9tIG9uZSBJUC4nLFxuICAgIF0sXG4gICAgaG93VG9EZWZlbmQ6XG4gICAgICAnVXNlIFNBTFQgKyBCQU5IQU1NRVIgdG8gZW5mb3JjZSBTYWx0ZWQgUGFzc3dvcmQgSGFzaGluZyAoYWRkaW5nIHVuaXF1ZSByYW5kb20gZGF0YSB0byBldmVyeSBwYXNzd29yZCkgYW5kIHNsYW0gdGhlIElQIEJhbmhhbW1lciB0byBpbnN0YW50bHkgYmxvY2sgdGhlIGF0dGFja2VyXHUyMDE5cyBJUCBhZGRyZXNzIScsXG4gICAgcmVhbFdvcmxkTm90ZTpcbiAgICAgICdVc2UgbG9uZywgdW5pcXVlIHBhc3NwaHJhc2VzICgxMisgY2hhcmFjdGVycykgYW5kIHR3by1mYWN0b3IgYXV0aGVudGljYXRpb24gKDJGQSkgc28gYm90cyBjYW5cdTIwMTl0IGd1ZXNzIHlvdXIgcmVhbC13b3JsZCBhY2NvdW50cy4nLFxuICAgIGFjdGlvbkxhYmVsOiAnR09UIElUIFx1MjAxNCBSRUFEWSBCQU5IQU1NRVIhJyxcbiAgfSxcbiAgcHJpdmlsZWdlOiB7XG4gICAgaWQ6ICdwcml2aWxlZ2UnLFxuICAgIHRocmVhdEtleTogJ3ByaXZpbGVnZScsXG4gICAgYmFkZ2VMYWJlbDogJ05FVyBTWVNURU0gXHUyMDIyIExFQVNULVBSSVZJTEVHRSBBQ0NFU1MnLFxuICAgIHRpdGxlOiAnVG9vIE1hbnkgS2V5cyEgKE92ZXItUHJpdmlsZWdlZCBBY2Nlc3MpJyxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnQSBndWVzdCwgc3R1ZGVudCwgb3IgY2x1YiBhY2NvdW50IGlzIHJlcXVlc3RpbmcgcG93ZXJmdWwgYWRtaW4gcGVybWlzc2lvbnMgbGlrZSBBRE1JTl9ST09UIG9yIERFTEVURV9EQVRBQkFTRSB0aGF0IHRoZXkgZG9uXHUyMDE5dCBuZWVkIGZvciB0aGVpciBqb2IuJyxcbiAgICBob3dUb1Nwb3Q6IFtcbiAgICAgICdDb21wYXJlIHRoZSBTZW5kZXIgUm9sZSAoZS5nLiwgU3R1ZGVudCBvciBHdWVzdCkgd2l0aCB0aGUgUmVxdWVzdGVkIFBlcm1pc3Npb25zIHRhZ3MuJyxcbiAgICAgICdSZWQvYW1iZXIgdGFncyBsaWtlIEFETUlOX1JPT1QsIEVESVRfQUxMX0dSQURFUywgb3IgRVhQT1JUX0FMTF9VU0VSUyBhcmUgbWFqb3IgcmVkIGZsYWdzIScsXG4gICAgXSxcbiAgICBob3dUb0RlZmVuZDpcbiAgICAgICdVc2UgdGhlIExFQVNUIFBSSVZJTEVHRSB0b29sIHRvIGxvY2sgZG93biBwZXJtaXNzaW9ucyBzbyBlYWNoIHBlcnNvbiBvbmx5IGdldHMgdGhlIGV4YWN0IGFjY2VzcyB0aGV5IG5lZWQgXHUyMDE0IG5vdGhpbmcgZXh0cmEuJyxcbiAgICByZWFsV29ybGROb3RlOlxuICAgICAgJ0V2ZW4gYXQgaG9tZSwgdXNlIHN0YW5kYXJkIChub24tYWRtaW4pIGFjY291bnRzIGZvciBldmVyeWRheSBicm93c2luZyBhbmQgb25seSBncmFudCBhcHBzIHRoZSBwZXJtaXNzaW9ucyB0aGV5IHRydWx5IG5lZWQuJyxcbiAgICBhY3Rpb25MYWJlbDogJ0dPVCBJVCBcdTIwMTQgTE9DSyBQRVJNSVNTSU9OUyEnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEdPTERfQkFER0VTOiBHb2xkQmFkZ2VbXSA9IFtcbiAge1xuICAgIGlkOiAncXVlcnlfZ3VhcmRpYW4nLFxuICAgIG5hbWU6ICdRdWVyeSBHdWFyZGlhbicsXG4gICAgc3VidGl0bGU6ICdOZXV0cmFsaXplZCB5b3VyIGZpcnN0IFNRTCBJbmplY3Rpb24nLFxuICAgIHRpcFRpdGxlOiAnUmVhbC1Xb3JsZCBTZWN1cml0eSBUaXA6IE5ldmVyIFRydXN0IFJhdyBJbnB1dCcsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ1dlYnNpdGVzIHN0YXkgc2FmZSB3aGVuIHRoZXkgc2VwYXJhdGUgdXNlciB0ZXh0IGZyb20gY29kZSB1c2luZyBwYXJhbWV0ZXJpemVkIHF1ZXJpZXMgXHUyMDE0IGp1c3QgbGlrZSBwdXR0aW5nIGEgbGV0dGVyIGluc2lkZSBhIHNlYWxlZCBlbnZlbG9wZSBpbnN0ZWFkIG9mIHdyaXRpbmcgY29tbWFuZHMgb24gdGhlIG91dHNpZGUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndHJ1c3RfY2hhaW5fa2VlcGVyJyxcbiAgICBuYW1lOiAnVHJ1c3QgQ2hhaW4gS2VlcGVyJyxcbiAgICBzdWJ0aXRsZTogJ0Jsb2NrZWQgYW4gdW50cnVzdGVkIE1JVE0gY2VydGlmaWNhdGUnLFxuICAgIHRpcFRpdGxlOiAnUmVhbC1Xb3JsZCBTZWN1cml0eSBUaXA6IENoZWNrIHRoZSBQYWRsb2NrICYgVVJMJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnSWYgeW91ciBicm93c2VyIGV2ZXIgc2hvd3MgYSBcIkNvbm5lY3Rpb24gTm90IFByaXZhdGVcIiB3YXJuaW5nIG9uIHB1YmxpYyBXaS1GaSwgc3RvcCBhbmQgY2xvc2UgdGhlIHRhYiEgU29tZW9uZSBtYXkgYmUgaW1wZXJzb25hdGluZyB0aGUgcmVhbCB3ZWJzaXRlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2hhc2hfYW5kX2hhbW1lcicsXG4gICAgbmFtZTogJ0hhc2ggJiBIYW1tZXInLFxuICAgIHN1YnRpdGxlOiAnU3RvcHBlZCBhIEJydXRlLUZvcmNlIGZsb29kIHdpdGggU2FsdGVkIEhhc2hlcycsXG4gICAgdGlwVGl0bGU6ICdSZWFsLVdvcmxkIFNlY3VyaXR5IFRpcDogU2FsdCAmIExvbmcgUGFzc3BocmFzZXMnLFxuICAgIHJlYWxXb3JsZFRpcDpcbiAgICAgICdBZGRpbmcgcmFuZG9tIFwic2FsdFwiIGJlZm9yZSBoYXNoaW5nIHBhc3N3b3JkcyBzdG9wcyBoYWNrZXJzIGZyb20gdXNpbmcgcHJlLW1hZGUgbG9va3VwIHRhYmxlcy4gUGFpciB0aGF0IHdpdGggM1x1MjAxMzQgcmFuZG9tIHdvcmRzIChsaWtlIFwicHVycGxlLWNvbWV0LWJpY3ljbGUtOVwiKSBmb3Igcm9jay1zb2xpZCBwYXNzd29yZHMhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWluaW1hbF9hY2Nlc3MnLFxuICAgIG5hbWU6ICdMZWFzdC1Qcml2aWxlZ2UgUHJvJyxcbiAgICBzdWJ0aXRsZTogJ0xvY2tlZCBkb3duIG92ZXItcHJpdmlsZWdlZCBwZXJtaXNzaW9ucycsXG4gICAgdGlwVGl0bGU6ICdSZWFsLVdvcmxkIFNlY3VyaXR5IFRpcDogR2l2ZSBPbmx5IE5lZWRlZCBQZXJtaXNzaW9ucycsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ1doZW4gaW5zdGFsbGluZyBhIGdhbWUgb3IgYXBwIG9uIGEgcGhvbmUsIGFzazogXCJEb2VzIGEgY2FsY3VsYXRvciByZWFsbHkgbmVlZCBteSBjb250YWN0cyBvciBsb2NhdGlvbj9cIiBTYXlpbmcgTm8gcHJvdGVjdHMgeW91ciBwcml2YWN5IScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0cmVha19zZW50aW5lbCcsXG4gICAgbmFtZTogJ1VuYnJlYWthYmxlIFNlbnRpbmVsJyxcbiAgICBzdWJ0aXRsZTogJ0RlZmVuZGVkIDUgcmVxdWVzdHMgaW4gYSByb3cgd2l0aCB6ZXJvIG1pc3Rha2VzJyxcbiAgICB0aXBUaXRsZTogJ1JlYWwtV29ybGQgU2VjdXJpdHkgVGlwOiBEZWZlbnNlIGluIERlcHRoJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnR3JlYXQgc2VjdXJpdHkgbmV2ZXIgcmVsaWVzIG9uIGp1c3Qgb25lIGxvY2suIENvbWJpbmluZyBlbmNyeXB0aW9uLCBzdHJvbmcgaGFzaGVzLCBmaXJld2FsbHMsIGFuZCBjYXJlZnVsIHBlcm1pc3Npb25zIGNyZWF0ZXMgbGF5ZXJzIG9mIHByb3RlY3Rpb24uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZm9ydHJlc3NfYXJjaGl0ZWN0JyxcbiAgICBuYW1lOiAnQ2lwaGVyIFNoaWVsZCBBcmNoaXRlY3QnLFxuICAgIHN1YnRpdGxlOiAnQ29tcGxldGVkIGFsbCA1IE9ha3JpZGdlIEFjYWRlbXkgU2hpZnRzJyxcbiAgICB0aXBUaXRsZTogJ1JlYWwtV29ybGQgU2VjdXJpdHkgVGlwOiBTdGF5IEN1cmlvdXMgJiBVcGRhdGUgT2Z0ZW4nLFxuICAgIHJlYWxXb3JsZFRpcDpcbiAgICAgICdLZWVwaW5nIGRldmljZXMgYW5kIGFwcHMgdXBkYXRlZCBwYXRjaGVzIG5ld2x5IGRpc2NvdmVyZWQgc2VjdXJpdHkgaG9sZXMgYmVmb3JlIGF0dGFja2VycyBjYW4gdXNlIHRoZW0uIFlvdVx1MjAxOXJlIHJlYWR5IHRvIGhlbHAga2VlcCB5b3VyIGZhbWlseSBhbmQgc2Nob29sIHNhZmVyIG9ubGluZSEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFNISUZUUzogU2hpZnRDb25maWdbXSA9IFtcbiAge1xuICAgIHNoaWZ0OiAxLFxuICAgIHRpdGxlOiAnU2hpZnQgMTogTW9ybmluZyBIb21lcm9vbScsXG4gICAgc3VidGl0bGU6ICdMZWFybiBTUUwgSW5qZWN0aW9uIERlZmVuc2UgJiBTYWZlIFRyYWZmaWMgQXBwcm92YWwnLFxuICAgIHRhcmdldERlZmVuc2VzOiA1LFxuICAgIHNwYXduSW50ZXJ2YWxTZWM6IDYuMCxcbiAgICBwYWNrZXREdXJhdGlvblNlYzogMjgsXG4gICAgYWxsb3dlZFRocmVhdHM6IFsnc2FmZScsICdzcWxpJywgJ21pdG0nXSxcbiAgfSxcbiAge1xuICAgIHNoaWZ0OiAyLFxuICAgIHRpdGxlOiAnU2hpZnQgMjogTWlkZGF5IFBvcnRhbCBSdXNoJyxcbiAgICBzdWJ0aXRsZTogJ1dhdGNoIGZvciBDcmFja2VkIFRMUyBQYWRsb2NrcyAmIEJydXRlLUZvcmNlIEZsb29kcycsXG4gICAgdGFyZ2V0RGVmZW5zZXM6IDcsXG4gICAgc3Bhd25JbnRlcnZhbFNlYzogNS40LFxuICAgIHBhY2tldER1cmF0aW9uU2VjOiAyNSxcbiAgICBhbGxvd2VkVGhyZWF0czogWydzYWZlJywgJ3NxbGknLCAnbWl0bScsICdicnV0ZWZvcmNlJ10sXG4gIH0sXG4gIHtcbiAgICBzaGlmdDogMyxcbiAgICB0aXRsZTogJ1NoaWZ0IDM6IENsdWIgJiBBZG1pbiBBdWRpdCcsXG4gICAgc3VidGl0bGU6ICdFbmZvcmNlIExlYXN0LVByaXZpbGVnZSBQZXJtaXNzaW9ucyBBY3Jvc3MgQ2FtcHVzJyxcbiAgICB0YXJnZXREZWZlbnNlczogOCxcbiAgICBzcGF3bkludGVydmFsU2VjOiA0LjksXG4gICAgcGFja2V0RHVyYXRpb25TZWM6IDIzLFxuICAgIGFsbG93ZWRUaHJlYXRzOiBbJ3NhZmUnLCAnc3FsaScsICdtaXRtJywgJ2JydXRlZm9yY2UnLCAncHJpdmlsZWdlJ10sXG4gIH0sXG4gIHtcbiAgICBzaGlmdDogNCxcbiAgICB0aXRsZTogJ1NoaWZ0IDQ6IEZpbmFscyBXZWVrIFNpZWdlJyxcbiAgICBzdWJ0aXRsZTogJ011bHRpLVZlY3RvciBBdHRhY2tzIFRhcmdldGluZyBHcmFkZWJvb2tzJyxcbiAgICB0YXJnZXREZWZlbnNlczogMTAsXG4gICAgc3Bhd25JbnRlcnZhbFNlYzogNC4zLFxuICAgIHBhY2tldER1cmF0aW9uU2VjOiAyMSxcbiAgICBhbGxvd2VkVGhyZWF0czogWydzYWZlJywgJ3NxbGknLCAnbWl0bScsICdicnV0ZWZvcmNlJywgJ3ByaXZpbGVnZSddLFxuICB9LFxuICB7XG4gICAgc2hpZnQ6IDUsXG4gICAgdGl0bGU6ICdTaGlmdCA1OiBaZXJvLURheSBGaW5hbGUnLFxuICAgIHN1YnRpdGxlOiAnRnVsbC1TY2FsZSBEZWZlbnNlIG9mIE9ha3JpZGdlIEFjYWRlbXkgUG9ydGFsJyxcbiAgICB0YXJnZXREZWZlbnNlczogMTIsXG4gICAgc3Bhd25JbnRlcnZhbFNlYzogMy44LFxuICAgIHBhY2tldER1cmF0aW9uU2VjOiAxOSxcbiAgICBhbGxvd2VkVGhyZWF0czogWydzYWZlJywgJ3NxbGknLCAnbWl0bScsICdicnV0ZWZvcmNlJywgJ3ByaXZpbGVnZSddLFxuICB9LFxuXTtcblxuZXhwb3J0IGludGVyZmFjZSBQYWNrZXRUZW1wbGF0ZSB7XG4gIGxhYmVsOiBzdHJpbmc7XG4gIGVuZHBvaW50OiBzdHJpbmc7XG4gIG1ldGhvZDogJ0dFVCcgfCAnUE9TVCcgfCAnQVVUSCcgfCAnSUFNJztcbiAgc2VuZGVyTmFtZTogc3RyaW5nO1xuICBzZW5kZXJSb2xlOiBzdHJpbmc7XG4gIG9yaWdpbklwOiBzdHJpbmc7XG4gIHJlcXVlc3RSYXRlOiBzdHJpbmc7XG4gIHRocmVhdFR5cGU6IFRocmVhdFR5cGU7XG4gIHBheWxvYWQ6IHN0cmluZztcbiAgc2FuaXRpemVkUHJldmlldz86IHN0cmluZztcbiAgY2VydDoge1xuICAgIHN1YmplY3Q6IHN0cmluZztcbiAgICBpc3N1ZXI6IHN0cmluZztcbiAgICB2YWxpZFVudGlsOiBzdHJpbmc7XG4gICAgdHJ1c3RlZDogYm9vbGVhbjtcbiAgICBpc3N1ZURldGFpbD86IHN0cmluZztcbiAgfTtcbiAgcGVybWlzc2lvbnM6IHN0cmluZ1tdO1xuICBzYWZlUGVybWlzc2lvbnM/OiBzdHJpbmdbXTtcbiAgcGFzc3dvcmRTdGF0dXM/OiBzdHJpbmc7XG4gIGNsdWVIaW50OiBzdHJpbmc7XG4gIGV4cGxhbmF0aW9uT25TdWNjZXNzOiBzdHJpbmc7XG4gIGV4cGxhbmF0aW9uT25GYWlsOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TQUZFX1RFTVBMQVRFOiBQYWNrZXRUZW1wbGF0ZSA9IHtcbiAgbGFiZWw6ICdTdHVkZW50IFBvcnRhbCBMb2dpbicsXG4gIGVuZHBvaW50OiAnUE9TVCAvYXBpL2xvZ2luJyxcbiAgbWV0aG9kOiAnUE9TVCcsXG4gIHNlbmRlck5hbWU6ICdNYXlhIENoZW4nLFxuICBzZW5kZXJSb2xlOiAnOHRoIEdyYWRlIFN0dWRlbnQnLFxuICBvcmlnaW5JcDogJzEwLjI0LjguMTQnLFxuICByZXF1ZXN0UmF0ZTogJzIgcmVxL21pbiAoTm9ybWFsKScsXG4gIHRocmVhdFR5cGU6ICdzYWZlJyxcbiAgcGF5bG9hZDogJ3VzZXJuYW1lPVwibWF5YS5jaGVuXCIgXHUyMDIyIGFjdGlvbj1cInZpZXdfaG9tZXdvcmtcIicsXG4gIGNlcnQ6IHtcbiAgICBzdWJqZWN0OiAncG9ydGFsLm9ha3JpZGdlLmVkdScsXG4gICAgaXNzdWVyOiAnRWR1VHJ1c3QgUm9vdCBDQScsXG4gICAgdmFsaWRVbnRpbDogJzIwMjctMDktMDEnLFxuICAgIHRydXN0ZWQ6IHRydWUsXG4gIH0sXG4gIHBlcm1pc3Npb25zOiBbJ1JFQURfT1dOX0dSQURFUycsICdTVUJNSVRfSE9NRVdPUksnXSxcbiAgcGFzc3dvcmRTdGF0dXM6ICdTYWx0ZWQgU0hBLTI1NiBWZXJpZmllZCcsXG4gIGNsdWVIaW50OiAnRXZlcnl0aGluZyBjaGVja3Mgb3V0OiBjbGVhbiBpbnB1dCwgdHJ1c3RlZCBUTFMgcGFkbG9jaywgbm9ybWFsIHJhdGUsIGFuZCBzdHVkZW50LW9ubHkgcGVybWlzc2lvbnMuIENsaWNrIEFQUFJPVkUgU0FGRSEnLFxuICBleHBsYW5hdGlvbk9uU3VjY2VzczogJ01heWEgQ2hlbiBzaWduZWQgaW4gc2FmZWx5IHRvIGNoZWNrIGhlciBzY2llbmNlIGhvbWV3b3JrIScsXG4gIGV4cGxhbmF0aW9uT25GYWlsOiAnT29wcyEgTWF5YSB3YXMgYSBsZWdpdGltYXRlIHN0dWRlbnQgd2l0aCBhIGNsZWFuIGxvZ2luIGFuZCB2YWxpZCBjZXJ0aWZpY2F0ZS4nLFxufTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NRTElfVEVNUExBVEU6IFBhY2tldFRlbXBsYXRlID0ge1xuICBsYWJlbDogJ1N1c3BpY2lvdXMgTG9naW4gUXVlcnknLFxuICBlbmRwb2ludDogJ1BPU1QgL2FwaS9sb2dpbicsXG4gIG1ldGhvZDogJ1BPU1QnLFxuICBzZW5kZXJOYW1lOiAnVW5rbm93biBDbGllbnQnLFxuICBzZW5kZXJSb2xlOiAnRXh0ZXJuYWwgVmlzaXRvcicsXG4gIG9yaWdpbklwOiAnMjAzLjAuMTEzLjc3JyxcbiAgcmVxdWVzdFJhdGU6ICc0IHJlcS9taW4gKE5vcm1hbCknLFxuICB0aHJlYXRUeXBlOiAnc3FsaScsXG4gIHBheWxvYWQ6IFwiU0VMRUNUICogRlJPTSB1c2VycyBXSEVSRSB1c2VyID0gJ2FkbWluJyBPUiAnMSc9JzEnIC0tJ1wiLFxuICBzYW5pdGl6ZWRQcmV2aWV3OiAnU0VMRUNUICogRlJPTSB1c2VycyBXSEVSRSB1c2VyID0gPyAgW3BhcmFtOiBcImFkbWluXCJdJyxcbiAgY2VydDoge1xuICAgIHN1YmplY3Q6ICdwb3J0YWwub2FrcmlkZ2UuZWR1JyxcbiAgICBpc3N1ZXI6ICdFZHVUcnVzdCBSb290IENBJyxcbiAgICB2YWxpZFVudGlsOiAnMjAyNy0wOS0wMScsXG4gICAgdHJ1c3RlZDogdHJ1ZSxcbiAgfSxcbiAgcGVybWlzc2lvbnM6IFsnTE9HSU5fQ0hFQ0snXSxcbiAgcGFzc3dvcmRTdGF0dXM6ICdCeXBhc3MgQXR0ZW1wdCBEZXRlY3RlZCcsXG4gIGNsdWVIaW50OiBcIk5vdGljZSAnIE9SICcxJz0nMScgLS0gaW4gdGhlIFNRTCBxdWVyeSEgVGhhdCdzIGEgU1FMIEluamVjdGlvbiBhdHRhY2suIENsaWNrIElOUFVUIFNBTklUSVpFUiB0byBwYXRjaCBpdCFcIixcbiAgZXhwbGFuYXRpb25PblN1Y2Nlc3M6ICdTUUwgSW5qZWN0aW9uIG5ldXRyYWxpemVkISBQYXJhbWV0ZXJpemVkIHF1ZXJpZXMgc3RyaXBwZWQgdGhlIHNuZWFreSBPUiAxPTEgY29tbWFuZC4nLFxuICBleHBsYW5hdGlvbk9uRmFpbDogJ1RoYXQgcXVlcnkgaGFkIGFuIHVuc2FuaXRpemVkIFNRTCBJbmplY3Rpb24gcGF5bG9hZCB0cnlpbmcgdG8gYnlwYXNzIGxvZ2luIScsXG59O1xuXG5leHBvcnQgY29uc3QgUEFDS0VUX1RFTVBMQVRFUzogUmVjb3JkPFRocmVhdFR5cGUsIFBhY2tldFRlbXBsYXRlW10+ID0ge1xuICBzYWZlOiBbXG4gICAge1xuICAgICAgbGFiZWw6ICdUZWFjaGVyIEF0dGVuZGFuY2UgU3luYycsXG4gICAgICBlbmRwb2ludDogJ1BPU1QgL2FwaS9hdHRlbmRhbmNlJyxcbiAgICAgIG1ldGhvZDogJ1BPU1QnLFxuICAgICAgc2VuZGVyTmFtZTogJ01yLiBBbHZhcmV6JyxcbiAgICAgIHNlbmRlclJvbGU6ICdNYXRoIFRlYWNoZXInLFxuICAgICAgb3JpZ2luSXA6ICcxMC4yNC4zLjIyJyxcbiAgICAgIHJlcXVlc3RSYXRlOiAnMyByZXEvbWluIChOb3JtYWwpJyxcbiAgICAgIHRocmVhdFR5cGU6ICdzYWZlJyxcbiAgICAgIHBheWxvYWQ6ICdjbGFzc19pZD1cIk1BVEgtMjA0XCIgXHUyMDIyIHByZXNlbnRfY291bnQ9MjYnLFxuICAgICAgY2VydDoge1xuICAgICAgICBzdWJqZWN0OiAncG9ydGFsLm9ha3JpZGdlLmVkdScsXG4gICAgICAgIGlzc3VlcjogJ0VkdVRydXN0IFJvb3QgQ0EnLFxuICAgICAgICB2YWxpZFVudGlsOiAnMjAyNy0wOS0wMScsXG4gICAgICAgIHRydXN0ZWQ6IHRydWUsXG4gICAgICB9LFxuICAgICAgcGVybWlzc2lvbnM6IFsnTUFSS19DTEFTU19BVFRFTkRBTkNFJywgJ1ZJRVdfUk9TVEVSJ10sXG4gICAgICBwYXNzd29yZFN0YXR1czogJ1NhbHRlZCBTSEEtMjU2ICsgMkZBJyxcbiAgICAgIGNsdWVIaW50OiAnVHJ1c3RlZCBjZXJ0aWZpY2F0ZSwgY2xlYW4gcXVlcnksIG5vcm1hbCBzcGVlZCwgYW5kIGFwcHJvcHJpYXRlIHRlYWNoZXIgcGVybWlzc2lvbnMuIFNhZmUgdG8gYXBwcm92ZSEnLFxuICAgICAgZXhwbGFuYXRpb25PblN1Y2Nlc3M6ICdNci4gQWx2YXJleiB1cGxvYWRlZCBob21lcm9vbSBhdHRlbmRhbmNlIHNlY3VyZWx5LicsXG4gICAgICBleHBsYW5hdGlvbk9uRmFpbDogJ01yLiBBbHZhcmV6IGlzIGEgdmVyaWZpZWQgdGVhY2hlciB3aXRoIG5vcm1hbCBwZXJtaXNzaW9ucyBcdTIwMTQgdGhhdCByZXF1ZXN0IHdhcyBzYWZlIScsXG4gICAgfSxcbiAgICB7XG4gICAgICBsYWJlbDogJ1BhcmVudCBSZXBvcnQgQ2FyZCBWaWV3JyxcbiAgICAgIGVuZHBvaW50OiAnR0VUIC9hcGkvcGFyZW50L2dyYWRlcycsXG4gICAgICBtZXRob2Q6ICdHRVQnLFxuICAgICAgc2VuZGVyTmFtZTogJ1ByaXlhIFBhdGVsIChQYXJlbnQpJyxcbiAgICAgIHNlbmRlclJvbGU6ICdWZXJpZmllZCBQYXJlbnQnLFxuICAgICAgb3JpZ2luSXA6ICcxNzIuMTYuNDAuOTEnLFxuICAgICAgcmVxdWVzdFJhdGU6ICcxIHJlcS9taW4gKE5vcm1hbCknLFxuICAgICAgdGhyZWF0VHlwZTogJ3NhZmUnLFxuICAgICAgcGF5bG9hZDogJ3N0dWRlbnRfaWQ9NDgyMSBcdTIwMjIgdGVybT1cIkZhbGwtMjAyNlwiJyxcbiAgICAgIGNlcnQ6IHtcbiAgICAgICAgc3ViamVjdDogJ3BvcnRhbC5vYWtyaWRnZS5lZHUnLFxuICAgICAgICBpc3N1ZXI6ICdFZHVUcnVzdCBSb290IENBJyxcbiAgICAgICAgdmFsaWRVbnRpbDogJzIwMjctMDktMDEnLFxuICAgICAgICB0cnVzdGVkOiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHBlcm1pc3Npb25zOiBbJ1JFQURfQ0hJTERfR1JBREVTJ10sXG4gICAgICBwYXNzd29yZFN0YXR1czogJ1NhbHRlZCBTSEEtMjU2IFZlcmlmaWVkJyxcbiAgICAgIGNsdWVIaW50OiAnVmFsaWQgSFRUUFMgY2VydGlmaWNhdGUsIGNsZWFuIHBhcmFtZXRlcnMsIGFuZCByZWFkLW9ubHkgcGFyZW50IHBlcm1pc3Npb24uIFNhZmUgdG8gYXBwcm92ZSEnLFxuICAgICAgZXhwbGFuYXRpb25PblN1Y2Nlc3M6ICdQYXJlbnQgcG9ydGFsIGFjY2VzcyBhcHByb3ZlZCBjbGVhbmx5LicsXG4gICAgICBleHBsYW5hdGlvbk9uRmFpbDogJ1RoYXQgd2FzIGEgdmVyaWZpZWQgcGFyZW50IHZpZXdpbmcgdGhlaXIgb3duIHN0dWRlbnRcdTIwMTlzIHJlcG9ydCBjYXJkIScsXG4gICAgfSxcbiAgICB7XG4gICAgICBsYWJlbDogJ0xpYnJhcnkgQm9vayBDaGVja291dCcsXG4gICAgICBlbmRwb2ludDogJ1BPU1QgL2FwaS9saWJyYXJ5L2JvcnJvdycsXG4gICAgICBtZXRob2Q6ICdQT1NUJyxcbiAgICAgIHNlbmRlck5hbWU6ICdMaWFtIE9cdTIwMTlDb25ub3InLFxuICAgICAgc2VuZGVyUm9sZTogJzZ0aCBHcmFkZSBTdHVkZW50JyxcbiAgICAgIG9yaWdpbklwOiAnMTAuMjQuOS41NScsXG4gICAgICByZXF1ZXN0UmF0ZTogJzIgcmVxL21pbiAoTm9ybWFsKScsXG4gICAgICB0aHJlYXRUeXBlOiAnc2FmZScsXG4gICAgICBwYXlsb2FkOiAnYm9va19pc2JuPVwiOTc4LTAxNDI0MTAzMThcIiBcdTIwMjIgZGF5cz0xNCcsXG4gICAgICBjZXJ0OiB7XG4gICAgICAgIHN1YmplY3Q6ICdwb3J0YWwub2FrcmlkZ2UuZWR1JyxcbiAgICAgICAgaXNzdWVyOiAnRWR1VHJ1c3QgUm9vdCBDQScsXG4gICAgICAgIHZhbGlkVW50aWw6ICcyMDI3LTA5LTAxJyxcbiAgICAgICAgdHJ1c3RlZDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICBwZXJtaXNzaW9uczogWydCT1JST1dfTElCUkFSWV9CT09LJ10sXG4gICAgICBwYXNzd29yZFN0YXR1czogJ1NhbHRlZCBTSEEtMjU2IFZlcmlmaWVkJyxcbiAgICAgIGNsdWVIaW50OiAnQWxsIHNlY3VyaXR5IGNoZWNrcyBwYXNzIGNsZWFubHkuIEFwcHJvdmUgdGhpcyBsaWJyYXJ5IGNoZWNrb3V0IScsXG4gICAgICBleHBsYW5hdGlvbk9uU3VjY2VzczogJ0xpYnJhcnkgYm9vayBjaGVja291dCBhcHByb3ZlZCEnLFxuICAgICAgZXhwbGFuYXRpb25PbkZhaWw6ICdMaWFtXHUyMDE5cyBsaWJyYXJ5IGNoZWNrb3V0IHdhcyBjb21wbGV0ZWx5IHNhZmUuJyxcbiAgICB9LFxuICAgIHtcbiAgICAgIGxhYmVsOiAnTHVuY2ggTWVudSBGZXRjaCcsXG4gICAgICBlbmRwb2ludDogJ0dFVCAvYXBpL2NhZmV0ZXJpYS9tZW51JyxcbiAgICAgIG1ldGhvZDogJ0dFVCcsXG4gICAgICBzZW5kZXJOYW1lOiAnQ2FmZXRlcmlhIEtpb3NrJyxcbiAgICAgIHNlbmRlclJvbGU6ICdDYW1wdXMgRGlzcGxheScsXG4gICAgICBvcmlnaW5JcDogJzEwLjI0LjEuMTInLFxuICAgICAgcmVxdWVzdFJhdGU6ICcxIHJlcS9taW4gKE5vcm1hbCknLFxuICAgICAgdGhyZWF0VHlwZTogJ3NhZmUnLFxuICAgICAgcGF5bG9hZDogJ3dlZWs9XCJjdXJyZW50XCIgXHUyMDIyIGZvcm1hdD1cImpzb25cIicsXG4gICAgICBjZXJ0OiB7XG4gICAgICAgIHN1YmplY3Q6ICdwb3J0YWwub2FrcmlkZ2UuZWR1JyxcbiAgICAgICAgaXNzdWVyOiAnRWR1VHJ1c3QgUm9vdCBDQScsXG4gICAgICAgIHZhbGlkVW50aWw6ICcyMDI3LTA5LTAxJyxcbiAgICAgICAgdHJ1c3RlZDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICBwZXJtaXNzaW9uczogWydSRUFEX1BVQkxJQ19NRU5VJ10sXG4gICAgICBwYXNzd29yZFN0YXR1czogJ0RldmljZSBUb2tlbiBWYWxpZCcsXG4gICAgICBjbHVlSGludDogJ1JlYWQtb25seSBtZW51IGZldGNoIHdpdGggdmFsaWQgVExTIGFuZCBjbGVhbiBxdWVyeS4gU2FmZSB0byBhcHByb3ZlIScsXG4gICAgICBleHBsYW5hdGlvbk9uU3VjY2VzczogJ0NhZmV0ZXJpYSBtZW51IHVwZGF0ZWQgc2FmZWx5LicsXG4gICAgICBleHBsYW5hdGlvbk9uRmFpbDogJ1RoZSBjYWZldGVyaWEgZGlzcGxheSBvbmx5IHJlcXVlc3RlZCB0aGUgcHVibGljIGx1bmNoIG1lbnUgXHUyMDE0IGl0IHdhcyBzYWZlIScsXG4gICAgfSxcbiAgXSxcbiAgc3FsaTogW1xuICAgIHtcbiAgICAgIGxhYmVsOiAnR3JhZGUgU2VhcmNoIFNRTGknLFxuICAgICAgZW5kcG9pbnQ6ICdHRVQgL2FwaS9ncmFkZXMvc2VhcmNoJyxcbiAgICAgIG1ldGhvZDogJ0dFVCcsXG4gICAgICBzZW5kZXJOYW1lOiAnQW5vbi1Qcm94eS03JyxcbiAgICAgIHNlbmRlclJvbGU6ICdFeHRlcm5hbCBDbGllbnQnLFxuICAgICAgb3JpZ2luSXA6ICcxOTguNTEuMTAwLjI0JyxcbiAgICAgIHJlcXVlc3RSYXRlOiAnNiByZXEvbWluIChOb3JtYWwpJyxcbiAgICAgIHRocmVhdFR5cGU6ICdzcWxpJyxcbiAgICAgIHBheWxvYWQ6IFwiU0VMRUNUICogRlJPTSBncmFkZXMgV0hFUkUgbmFtZSA9ICcnIFVOSU9OIFNFTEVDVCB1c2VyLCBwYXNzIEZST00gc3RhZmYgLS0nXCIsXG4gICAgICBzYW5pdGl6ZWRQcmV2aWV3OiAnU0VMRUNUICogRlJPTSBncmFkZXMgV0hFUkUgbmFtZSA9ID8gIFtwYXJhbSBlc2NhcGVkXScsXG4gICAgICBjZXJ0OiB7XG4gICAgICAgIHN1YmplY3Q6ICdwb3J0YWwub2FrcmlkZ2UuZWR1JyxcbiAgICAgICAgaXNzdWVyOiAnRWR1VHJ1c3QgUm9vdCBDQScsXG4gICAgICAgIHZhbGlkVW50aWw6ICcyMDI3LTA5LTAxJyxcbiAgICAgICAgdHJ1c3RlZDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICBwZXJtaXNzaW9uczogWydSRUFEX09XTl9HUkFERVMnXSxcbiAgICAgIHBhc3N3b3JkU3RhdHVzOiAnU2Vzc2lvbiBUb2tlbicsXG4gICAgICBjbHVlSGludDogJ0xvb2sgYXQgdGhlIHF1ZXJ5OiBVTklPTiBTRUxFQ1QgdHJpZXMgdG8gZHVtcCBzdGFmZiBwYXNzd29yZHMhIFVzZSBJTlBVVCBTQU5JVElaRVIuJyxcbiAgICAgIGV4cGxhbmF0aW9uT25TdWNjZXNzOiAnQmxvY2tlZCBVTklPTiBTRUxFQ1QgZGF0YSB0aGVmdCB3aXRoIGEgcGFyYW1ldGVyaXplZCBxdWVyeSEnLFxuICAgICAgZXhwbGFuYXRpb25PbkZhaWw6ICdVbnNhbml0aXplZCBVTklPTiBTRUxFQ1QgbGVha2VkIHN0YWZmIHJlY29yZHMgZnJvbSB0aGUgZGF0YWJhc2UhJyxcbiAgICB9LFxuICAgIHtcbiAgICAgIGxhYmVsOiAnRHJvcCBUYWJsZSBJbmplY3Rpb24nLFxuICAgICAgZW5kcG9pbnQ6ICdQT1NUIC9hcGkvaG9tZXdvcmsvc3VibWl0JyxcbiAgICAgIG1ldGhvZDogJ1BPU1QnLFxuICAgICAgc2VuZGVyTmFtZTogJ1NjcmlwdEtpZGRpZS05OScsXG4gICAgICBzZW5kZXJSb2xlOiAnRXh0ZXJuYWwgQ2xpZW50JyxcbiAgICAgIG9yaWdpbklwOiAnMjAzLjAuMTEzLjEwOScsXG4gICAgICByZXF1ZXN0UmF0ZTogJzUgcmVxL21pbiAoTm9ybWFsKScsXG4gICAgICB0aHJlYXRUeXBlOiAnc3FsaScsXG4gICAgICBwYXlsb2FkOiBcIklOU0VSVCBJTlRPIGVzc2F5cyBWQUxVRVMgKCdIaScpOyBEUk9QIFRBQkxFIGF0dGVuZGFuY2U7IC0tJylcIixcbiAgICAgIHNhbml0aXplZFByZXZpZXc6ICdJTlNFUlQgSU5UTyBlc3NheXMgVkFMVUVTICg/KSAgW2xpdGVyYWwgc3RyaW5nIGJvdW5kXScsXG4gICAgICBjZXJ0OiB7XG4gICAgICAgIHN1YmplY3Q6ICdwb3J0YWwub2FrcmlkZ2UuZWR1JyxcbiAgICAgICAgaXNzdWVyOiAnRWR1VHJ1c3QgUm9vdCBDQScsXG4gICAgICAgIHZhbGlkVW50aWw6ICcyMDI3LTA5LTAxJyxcbiAgICAgICAgdHJ1c3RlZDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICBwZXJtaXNzaW9uczogWydTVUJNSVRfSE9NRVdPUksnXSxcbiAgICAgIHBhc3N3b3JkU3RhdHVzOiAnU2Vzc2lvbiBUb2tlbicsXG4gICAgICBjbHVlSGludDogJ0Egc2VtaWNvbG9uIGZvbGxvd2VkIGJ5IERST1AgVEFCTEUgYXR0ZW5kYW5jZSEgUGF0Y2ggaXQgd2l0aCBJTlBVVCBTQU5JVElaRVIuJyxcbiAgICAgIGV4cGxhbmF0aW9uT25TdWNjZXNzOiAnQXR0ZW5kYW5jZSB0YWJsZSBzYXZlZCEgUGFyYW1ldGVyaXplZCBpbnB1dHMgcHJldmVudGVkIERST1AgVEFCTEUgZXhlY3V0aW9uLicsXG4gICAgICBleHBsYW5hdGlvbk9uRmFpbDogJ1RoZSBpbmplY3RlZCBEUk9QIFRBQkxFIGNvbW1hbmQgZGFtYWdlZCB0aGUgYXR0ZW5kYW5jZSBkYXRhYmFzZSEnLFxuICAgIH0sXG4gICAge1xuICAgICAgbGFiZWw6ICdBZG1pbiBMb2dpbiBCeXBhc3MnLFxuICAgICAgZW5kcG9pbnQ6ICdQT1NUIC9hcGkvbG9naW4nLFxuICAgICAgbWV0aG9kOiAnUE9TVCcsXG4gICAgICBzZW5kZXJOYW1lOiAnVW5rbm93biBDbGllbnQnLFxuICAgICAgc2VuZGVyUm9sZTogJ0V4dGVybmFsIFZpc2l0b3InLFxuICAgICAgb3JpZ2luSXA6ICcxOTguNTEuMTAwLjg4JyxcbiAgICAgIHJlcXVlc3RSYXRlOiAnNCByZXEvbWluIChOb3JtYWwpJyxcbiAgICAgIHRocmVhdFR5cGU6ICdzcWxpJyxcbiAgICAgIHBheWxvYWQ6IFwiU0VMRUNUICogRlJPTSB1c2VycyBXSEVSRSBlbWFpbCA9ICdwcmluY2lwYWxAb2FrcmlkZ2UuZWR1JyBBTkQgMT0xIC0tJ1wiLFxuICAgICAgc2FuaXRpemVkUHJldmlldzogJ1NFTEVDVCAqIEZST00gdXNlcnMgV0hFUkUgZW1haWwgPSA/IEFORCBoYXNoID0gPycsXG4gICAgICBjZXJ0OiB7XG4gICAgICAgIHN1YmplY3Q6ICdwb3J0YWwub2FrcmlkZ2UuZWR1JyxcbiAgICAgICAgaXNzdWVyOiAnRWR1VHJ1c3QgUm9vdCBDQScsXG4gICAgICAgIHZhbGlkVW50aWw6ICcyMDI3LTA5LTAxJyxcbiAgICAgICAgdHJ1c3RlZDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICBwZXJtaXNzaW9uczogWydMT0dJTl9DSEVDSyddLFxuICAgICAgcGFzc3dvcmRTdGF0dXM6ICdQYXNzd29yZCBDaGVjayBDb21tZW50ZWQgT3V0JyxcbiAgICAgIGNsdWVIaW50OiAnVGhlIC0tIGNvbW1lbnQgY3V0cyBvZmYgdGhlIHBhc3N3b3JkIGNoZWNrISBVc2UgSU5QVVQgU0FOSVRJWkVSLicsXG4gICAgICBleHBsYW5hdGlvbk9uU3VjY2VzczogJ0xvZ2luIGJ5cGFzcyBzdG9wcGVkISBUaGUgU1FMIGNvbW1lbnQgdHJpY2sgY2FuXHUyMDE5dCBicmVhayBhIHBhcmFtZXRlcml6ZWQgcXVlcnkuJyxcbiAgICAgIGV4cGxhbmF0aW9uT25GYWlsOiAnVGhlIFNRTCBjb21tZW50IGJ5cGFzc2VkIHRoZSBwcmluY2lwYWxcdTIwMTlzIHBhc3N3b3JkIGNoZWNrIScsXG4gICAgfSxcbiAgXSxcbiAgbWl0bTogW1xuICAgIHtcbiAgICAgIGxhYmVsOiAnVW50cnVzdGVkIFdpLUZpIFN0cmVhbScsXG4gICAgICBlbmRwb2ludDogJ1BPU1QgL2FwaS9sb2dpbicsXG4gICAgICBtZXRob2Q6ICdQT1NUJyxcbiAgICAgIHNlbmRlck5hbWU6ICdDb2ZmZWVTaG9wLVByb3h5JyxcbiAgICAgIHNlbmRlclJvbGU6ICdJbnRlcmNlcHRlZCBTdHJlYW0nLFxuICAgICAgb3JpZ2luSXA6ICcxOTIuMC4yLjE1NCcsXG4gICAgICByZXF1ZXN0UmF0ZTogJzMgcmVxL21pbiAoTm9ybWFsKScsXG4gICAgICB0aHJlYXRUeXBlOiAnbWl0bScsXG4gICAgICBwYXlsb2FkOiAndXNlcm5hbWU9XCJzLmtpbVwiIFx1MjAyMiBlbmNyeXB0ZWRfc3RyZWFtPUJST0tFTicsXG4gICAgICBjZXJ0OiB7XG4gICAgICAgIHN1YmplY3Q6ICdvYWtyaWRnZS1sb2dpbi5mcmVlLXdpZmkueHl6JyxcbiAgICAgICAgaXNzdWVyOiAnU2VsZi1TaWduZWQgKFVOVFJVU1RFRCknLFxuICAgICAgICB2YWxpZFVudGlsOiAnMjAyNS0wMS0wMSAoRVhQSVJFRCknLFxuICAgICAgICB0cnVzdGVkOiBmYWxzZSxcbiAgICAgICAgaXNzdWVEZXRhaWw6XG4gICAgICAgICAgJ0NlcnRpZmljYXRlIGlzIHNlbGYtc2lnbmVkIGJ5IGFuIHVua25vd24gaXNzdWVyIGFuZCB0aGUgZG9tYWluIGRvZXMgbm90IG1hdGNoIHBvcnRhbC5vYWtyaWRnZS5lZHUhJyxcbiAgICAgIH0sXG4gICAgICBwZXJtaXNzaW9uczogWydSRUFEX09XTl9HUkFERVMnXSxcbiAgICAgIHBhc3N3b3JkU3RhdHVzOiAnQXQgUmlzayBvZiBFYXZlc2Ryb3BwaW5nIScsXG4gICAgICBjbHVlSGludDogJ0NyYWNrZWQgZ2xvd2luZyBwYWRsb2NrISBUaGlzIGNlcnRpZmljYXRlIGlzIFNlbGYtU2lnbmVkICYgbWlzbWF0Y2hlZC4gQ2xpY2sgVExTIFZFUklGSUVSIScsXG4gICAgICBleHBsYW5hdGlvbk9uU3VjY2VzczogJ01JVE0gZWF2ZXNkcm9wcGVyIGJsb2NrZWQhIFRoZSBmb3JnZWQgY2VydGlmaWNhdGUgZmFpbGVkIGNoYWluIHZlcmlmaWNhdGlvbi4nLFxuICAgICAgZXhwbGFuYXRpb25PbkZhaWw6ICdBbiBhdHRhY2tlciBvbiBmYWtlIFdpLUZpIGVhdmVzZHJvcHBlZCBvbiBhIHN0dWRlbnRcdTIwMTlzIGxvZ2luIGNyZWRlbnRpYWxzIScsXG4gICAgfSxcbiAgICB7XG4gICAgICBsYWJlbDogJ0ZvcmdlZCBDZXJ0aWZpY2F0ZSBDaGFpbicsXG4gICAgICBlbmRwb2ludDogJ0dFVCAvYXBpL3RyYW5zY3JpcHRzJyxcbiAgICAgIG1ldGhvZDogJ0dFVCcsXG4gICAgICBzZW5kZXJOYW1lOiAnUm9ndWUtSG90c3BvdC00JyxcbiAgICAgIHNlbmRlclJvbGU6ICdJbnRlcmNlcHRlZCBTdHJlYW0nLFxuICAgICAgb3JpZ2luSXA6ICcxOTIuMC4yLjIxMScsXG4gICAgICByZXF1ZXN0UmF0ZTogJzIgcmVxL21pbiAoTm9ybWFsKScsXG4gICAgICB0aHJlYXRUeXBlOiAnbWl0bScsXG4gICAgICBwYXlsb2FkOiAncmVxdWVzdD1cInN0dWRlbnRfdHJhbnNjcmlwdF9wZGZcIiBcdTIwMjIgdGxzX3ZlcmlmeT1GQUlMJyxcbiAgICAgIGNlcnQ6IHtcbiAgICAgICAgc3ViamVjdDogJ3BvcnRhbC5vYWtyaWRnZS5lZHUnLFxuICAgICAgICBpc3N1ZXI6ICdTaGFkb3dSb290IEZha2UgQ0EgKElOVkFMSUQpJyxcbiAgICAgICAgdmFsaWRVbnRpbDogJzIwMjgtMDQtMTAnLFxuICAgICAgICB0cnVzdGVkOiBmYWxzZSxcbiAgICAgICAgaXNzdWVEZXRhaWw6XG4gICAgICAgICAgJ1B1YmxpYy1rZXkgc2lnbmF0dXJlIGRvZXMgbm90IHRyYWNlIGJhY2sgdG8gYSB0cnVzdGVkIENlcnRpZmljYXRlIEF1dGhvcml0eSAoRWR1VHJ1c3QgUm9vdCBDQSkuJyxcbiAgICAgIH0sXG4gICAgICBwZXJtaXNzaW9uczogWydSRUFEX09XTl9HUkFERVMnXSxcbiAgICAgIHBhc3N3b3JkU3RhdHVzOiAnVW52ZXJpZmllZCBQdWJsaWMgS2V5JyxcbiAgICAgIGNsdWVIaW50OiAnVW50cnVzdGVkIENlcnRpZmljYXRlIEF1dGhvcml0eSAoU2hhZG93Um9vdCBGYWtlIENBKSArIGNyYWNrZWQgcGFkbG9jayEgVXNlIFRMUyBWRVJJRklFUi4nLFxuICAgICAgZXhwbGFuYXRpb25PblN1Y2Nlc3M6ICdGYWtlIENBIGNlcnRpZmljYXRlIHJlamVjdGVkISBTdHVkZW50IHRyYW5zY3JpcHRzIHN0YXllZCBwcml2YXRlLicsXG4gICAgICBleHBsYW5hdGlvbk9uRmFpbDogJ1RoZSBmb3JnZWQgY2VydGlmaWNhdGUgYWxsb3dlZCBhIE1hbi1pbi10aGUtTWlkZGxlIGF0dGFja2VyIHRvIHJlYWQgdHJhbnNjcmlwdHMhJyxcbiAgICB9LFxuICAgIHtcbiAgICAgIGxhYmVsOiAnRG93bmdyYWRlZCBIVFRQIFN0cmVhbScsXG4gICAgICBlbmRwb2ludDogJ1BPU1QgL2FwaS9wYXJlbnQvcGF5JyxcbiAgICAgIG1ldGhvZDogJ1BPU1QnLFxuICAgICAgc2VuZGVyTmFtZTogJ1BhY2tldC1TbmlmZmVyLVgnLFxuICAgICAgc2VuZGVyUm9sZTogJ1VuZW5jcnlwdGVkIFJlbGF5JyxcbiAgICAgIG9yaWdpbklwOiAnMTkyLjAuMi42MycsXG4gICAgICByZXF1ZXN0UmF0ZTogJzIgcmVxL21pbiAoTm9ybWFsKScsXG4gICAgICB0aHJlYXRUeXBlOiAnbWl0bScsXG4gICAgICBwYXlsb2FkOiAncHJvdG9jb2w9XCJIVFRQLzEuMSAoUExBSU5URVhUKVwiIFx1MjAyMiBsdW5jaF9iYWxhbmNlPVwiJDI1XCInLFxuICAgICAgY2VydDoge1xuICAgICAgICBzdWJqZWN0OiAnTk9ORSAoUGxhaW50ZXh0IEhUVFApJyxcbiAgICAgICAgaXNzdWVyOiAnTm8gVExTIEVuY3J5cHRpb24nLFxuICAgICAgICB2YWxpZFVudGlsOiAnTi9BJyxcbiAgICAgICAgdHJ1c3RlZDogZmFsc2UsXG4gICAgICAgIGlzc3VlRGV0YWlsOlxuICAgICAgICAgICdDb25uZWN0aW9uIHdhcyBzdHJpcHBlZCBvZiBIVFRQUyBlbmNyeXB0aW9uIHNvIGFueW9uZSBvbiB0aGUgbmV0d29yayBjYW4gcmVhZCBpdCBpbiBwbGFpbiB0ZXh0IScsXG4gICAgICB9LFxuICAgICAgcGVybWlzc2lvbnM6IFsnUEFZX0xVTkNIX0JBTEFOQ0UnXSxcbiAgICAgIHBhc3N3b3JkU3RhdHVzOiAnUGxhaW50ZXh0IFx1MjAxNCBObyBFbmNyeXB0aW9uIScsXG4gICAgICBjbHVlSGludDogJ05vIEhUVFBTIGVuY3J5cHRpb24gJiBjcmFja2VkIHBhZGxvY2shIFVzZSBUTFMgVkVSSUZJRVIgdG8gYmxvY2sgdGhlIGluc2VjdXJlIGNvbm5lY3Rpb24uJyxcbiAgICAgIGV4cGxhbmF0aW9uT25TdWNjZXNzOiAnUGxhaW50ZXh0IGRvd25ncmFkZSBibG9ja2VkISBIVFRQUy1vbmx5IHByb3RlY3Rpb24ga2VwdCBwYXJlbnQgZGF0YSBlbmNyeXB0ZWQuJyxcbiAgICAgIGV4cGxhbmF0aW9uT25GYWlsOiAnVW5lbmNyeXB0ZWQgdHJhZmZpYyBleHBvc2VkIHNlbnNpdGl2ZSBwYXJlbnQgcGF5bWVudCBpbmZvIHRvIGVhdmVzZHJvcHBlcnMhJyxcbiAgICB9LFxuICBdLFxuICBicnV0ZWZvcmNlOiBbXG4gICAge1xuICAgICAgbGFiZWw6ICdSYXBpZCBQYXNzd29yZCBGbG9vZCcsXG4gICAgICBlbmRwb2ludDogJ0FVVEggL2FwaS9sb2dpbicsXG4gICAgICBtZXRob2Q6ICdBVVRIJyxcbiAgICAgIHNlbmRlck5hbWU6ICdCb3ROZXQtTm9kZS00MicsXG4gICAgICBzZW5kZXJSb2xlOiAnQXV0b21hdGVkIEJvdCcsXG4gICAgICBvcmlnaW5JcDogJzE5OC41MS4xMDAuNDInLFxuICAgICAgcmVxdWVzdFJhdGU6ICc2NDAgcmVxL21pbiAoQUJOT1JNQUwhKScsXG4gICAgICB0aHJlYXRUeXBlOiAnYnJ1dGVmb3JjZScsXG4gICAgICBwYXlsb2FkOiAnVHJ5aW5nIGRpY3Rpb25hcnkgbGlzdDogXCJwYXNzd29yZDEyM1wiLCBcIm9ha3JpZGdlMVwiLCBcImxldG1laW5cIi4uLiAoNDEyIGZhaWxzKScsXG4gICAgICBjZXJ0OiB7XG4gICAgICAgIHN1YmplY3Q6ICdwb3J0YWwub2FrcmlkZ2UuZWR1JyxcbiAgICAgICAgaXNzdWVyOiAnRWR1VHJ1c3QgUm9vdCBDQScsXG4gICAgICAgIHZhbGlkVW50aWw6ICcyMDI3LTA5LTAxJyxcbiAgICAgICAgdHJ1c3RlZDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICBwZXJtaXNzaW9uczogWydMT0dJTl9DSEVDSyddLFxuICAgICAgcGFzc3dvcmRTdGF0dXM6ICdXQVJOSU5HOiBMZWdhY3kgVW5zYWx0ZWQgSGFzaCBUYXJnZXQhJyxcbiAgICAgIGNsdWVIaW50OiAnRmxhc2hpbmcgcmVkIHdhcm5pbmcgYmVhY29uICsgNjQwIHJlcS9taW4gbG9naW4gZmxvb2QhIFNsYW0gU0FMVCArIEJBTkhBTU1FUiEnLFxuICAgICAgZXhwbGFuYXRpb25PblN1Y2Nlc3M6ICdTYWx0ZWQgU0hBLTI1NiBlbmFibGVkIGFuZCBJUCAxOTguNTEuMTAwLjQyIGJhbm5lZCBieSB0aGUgSVAgQmFuaGFtbWVyIScsXG4gICAgICBleHBsYW5hdGlvbk9uRmFpbDogJ1RoZSBicnV0ZS1mb3JjZSBib3QgZ3Vlc3NlZCBhIHdlYWsgdW5zYWx0ZWQgcGFzc3dvcmQgYW5kIGJyb2tlIGludG8gYW4gYWNjb3VudCEnLFxuICAgIH0sXG4gICAge1xuICAgICAgbGFiZWw6ICdDcmVkZW50aWFsIFN0dWZmaW5nIEJvdCcsXG4gICAgICBlbmRwb2ludDogJ0FVVEggL2FwaS9zdGFmZi9sb2dpbicsXG4gICAgICBtZXRob2Q6ICdBVVRIJyxcbiAgICAgIHNlbmRlck5hbWU6ICdDcmVkZW50aWFsLUNyYXdsZXInLFxuICAgICAgc2VuZGVyUm9sZTogJ0F1dG9tYXRlZCBCb3QnLFxuICAgICAgb3JpZ2luSXA6ICcyMDMuMC4xMTMuMTk4JyxcbiAgICAgIHJlcXVlc3RSYXRlOiAnODkwIHJlcS9taW4gKENSSVRJQ0FMISknLFxuICAgICAgdGhyZWF0VHlwZTogJ2JydXRlZm9yY2UnLFxuICAgICAgcGF5bG9hZDogJ1Rlc3RpbmcgODkwIGxlYWtlZCBwYXNzd29yZCBwYWlycyBhZ2FpbnN0IHRlYWNoZXIgYWNjb3VudHMuLi4nLFxuICAgICAgY2VydDoge1xuICAgICAgICBzdWJqZWN0OiAncG9ydGFsLm9ha3JpZGdlLmVkdScsXG4gICAgICAgIGlzc3VlcjogJ0VkdVRydXN0IFJvb3QgQ0EnLFxuICAgICAgICB2YWxpZFVudGlsOiAnMjAyNy0wOS0wMScsXG4gICAgICAgIHRydXN0ZWQ6IHRydWUsXG4gICAgICB9LFxuICAgICAgcGVybWlzc2lvbnM6IFsnTE9HSU5fQ0hFQ0snXSxcbiAgICAgIHBhc3N3b3JkU3RhdHVzOiAnSGlnaC1TcGVlZCBCcnV0ZS1Gb3JjZSBBbGVydCEnLFxuICAgICAgY2x1ZUhpbnQ6ICc4OTAgbG9naW4gYXR0ZW1wdHMvbWluIHdpdGggZmxhc2hpbmcgcmVkIHNpcmVuISBVc2UgU0FMVCArIEJBTkhBTU1FUiB0byBibG9jayB0aGlzIElQIScsXG4gICAgICBleHBsYW5hdGlvbk9uU3VjY2VzczogJ1N0YWZmIGhhc2hlcyBzYWx0ZWQgYW5kIGF0dGFja2VyIElQIDIwMy4wLjExMy4xOTggaW5zdGFudGx5IGJhbm5lZCEnLFxuICAgICAgZXhwbGFuYXRpb25PbkZhaWw6ICdUaGUgY3JlZGVudGlhbCBzdHVmZmluZyBib3QgY3JhY2tlZCBhIHN0YWZmIGxvZ2luIScsXG4gICAgfSxcbiAgICB7XG4gICAgICBsYWJlbDogJ1JhaW5ib3cgVGFibGUgUHJvYmUnLFxuICAgICAgZW5kcG9pbnQ6ICdBVVRIIC9hcGkvcmVzZXQtY2hlY2snLFxuICAgICAgbWV0aG9kOiAnQVVUSCcsXG4gICAgICBzZW5kZXJOYW1lOiAnSGFzaENyYWNrZXItVjMnLFxuICAgICAgc2VuZGVyUm9sZTogJ0F1dG9tYXRlZCBCb3QnLFxuICAgICAgb3JpZ2luSXA6ICcxOTguNTEuMTAwLjIwOScsXG4gICAgICByZXF1ZXN0UmF0ZTogJzUxMCByZXEvbWluIChBQk5PUk1BTCEpJyxcbiAgICAgIHRocmVhdFR5cGU6ICdicnV0ZWZvcmNlJyxcbiAgICAgIHBheWxvYWQ6ICdQcm9iaW5nIHVuc2FsdGVkIE1ENSBoYXNoZXMgd2l0aCBwcmVjb21wdXRlZCByYWluYm93IHRhYmxlLi4uJyxcbiAgICAgIGNlcnQ6IHtcbiAgICAgICAgc3ViamVjdDogJ3BvcnRhbC5vYWtyaWRnZS5lZHUnLFxuICAgICAgICBpc3N1ZXI6ICdFZHVUcnVzdCBSb290IENBJyxcbiAgICAgICAgdmFsaWRVbnRpbDogJzIwMjctMDktMDEnLFxuICAgICAgICB0cnVzdGVkOiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHBlcm1pc3Npb25zOiBbJ0xPR0lOX0NIRUNLJ10sXG4gICAgICBwYXNzd29yZFN0YXR1czogJ1Vuc2FsdGVkIEhhc2ggRXhwb3NlZCEnLFxuICAgICAgY2x1ZUhpbnQ6ICdGbGFzaGluZyByZWQgd2FybmluZyBsaWdodCArIHJhaW5ib3cgdGFibGUgYnJ1dGUtZm9yY2UhIENsaWNrIFNBTFQgKyBCQU5IQU1NRVIhJyxcbiAgICAgIGV4cGxhbmF0aW9uT25TdWNjZXNzOiAnVW5pcXVlIHJhbmRvbSBzYWx0cyBkZWZlYXRlZCB0aGUgcmFpbmJvdyB0YWJsZSBhbmQgSVAgMTk4LjUxLjEwMC4yMDkgd2FzIGJhbm5lZCEnLFxuICAgICAgZXhwbGFuYXRpb25PbkZhaWw6ICdVbnNhbHRlZCBwYXNzd29yZCBoYXNoZXMgd2VyZSBjcmFja2VkIGJ5IHRoZSByYWluYm93IHRhYmxlIGF0dGFjayEnLFxuICAgIH0sXG4gIF0sXG4gIHByaXZpbGVnZTogW1xuICAgIHtcbiAgICAgIGxhYmVsOiAnT3Zlci1Qcml2aWxlZ2VkIENsdWIgQXBwJyxcbiAgICAgIGVuZHBvaW50OiAnSUFNIC9hcGkvcm9sZXMvZ3JhbnQnLFxuICAgICAgbWV0aG9kOiAnSUFNJyxcbiAgICAgIHNlbmRlck5hbWU6ICdDaGVzcyBDbHViIEJvdCcsXG4gICAgICBzZW5kZXJSb2xlOiAnU3R1ZGVudCBDbHViIFdpZGdldCcsXG4gICAgICBvcmlnaW5JcDogJzEwLjI0LjEyLjcxJyxcbiAgICAgIHJlcXVlc3RSYXRlOiAnMiByZXEvbWluIChOb3JtYWwpJyxcbiAgICAgIHRocmVhdFR5cGU6ICdwcml2aWxlZ2UnLFxuICAgICAgcGF5bG9hZDogJ2FwcD1cImNoZXNzX3NpZ251cFwiIFx1MjAyMiByZXF1ZXN0aW5nIGZ1bGwgY2FtcHVzIGFkbWluIHNjb3BlJyxcbiAgICAgIGNlcnQ6IHtcbiAgICAgICAgc3ViamVjdDogJ3BvcnRhbC5vYWtyaWRnZS5lZHUnLFxuICAgICAgICBpc3N1ZXI6ICdFZHVUcnVzdCBSb290IENBJyxcbiAgICAgICAgdmFsaWRVbnRpbDogJzIwMjctMDktMDEnLFxuICAgICAgICB0cnVzdGVkOiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHBlcm1pc3Npb25zOiBbJ1BPU1RfQ0xVQl9ORVdTJywgJ0FETUlOX1JPT1QnLCAnRURJVF9BTExfR1JBREVTJ10sXG4gICAgICBzYWZlUGVybWlzc2lvbnM6IFsnUE9TVF9DTFVCX05FV1MnXSxcbiAgICAgIHBhc3N3b3JkU3RhdHVzOiAnVmFsaWQgT0F1dGggVG9rZW4nLFxuICAgICAgY2x1ZUhpbnQ6ICdXaHkgZG9lcyBhIENoZXNzIENsdWIgd2lkZ2V0IG5lZWQgQURNSU5fUk9PVCBhbmQgRURJVF9BTExfR1JBREVTPyEgVXNlIExFQVNUIFBSSVZJTEVHRSEnLFxuICAgICAgZXhwbGFuYXRpb25PblN1Y2Nlc3M6ICdQZXJtaXNzaW9ucyBsb2NrZWQgZG93biEgQ2hlc3MgQ2x1YiBCb3Qgbm93IG9ubHkgaGFzIFBPU1RfQ0xVQl9ORVdTLicsXG4gICAgICBleHBsYW5hdGlvbk9uRmFpbDogJ1RoZSBDaGVzcyBDbHViIHdpZGdldCBnb3QgQURNSU5fUk9PVCBhY2Nlc3MgYW5kIGV4cG9zZWQgc3R1ZGVudCBncmFkZWJvb2tzIScsXG4gICAgfSxcbiAgICB7XG4gICAgICBsYWJlbDogJ0d1ZXN0IEFkbWluIEVzY2FsYXRpb24nLFxuICAgICAgZW5kcG9pbnQ6ICdJQU0gL2FwaS9yb2xlcy91cGRhdGUnLFxuICAgICAgbWV0aG9kOiAnSUFNJyxcbiAgICAgIHNlbmRlck5hbWU6ICdWaXNpdG9yLVBhc3MtMTknLFxuICAgICAgc2VuZGVyUm9sZTogJ1RlbXBvcmFyeSBHdWVzdCcsXG4gICAgICBvcmlnaW5JcDogJzEwLjI0LjUwLjE5JyxcbiAgICAgIHJlcXVlc3RSYXRlOiAnMSByZXEvbWluIChOb3JtYWwpJyxcbiAgICAgIHRocmVhdFR5cGU6ICdwcml2aWxlZ2UnLFxuICAgICAgcGF5bG9hZDogJ3JvbGU9XCJndWVzdF9zcGVha2VyXCIgXHUyMDIyIHJlcXVlc3RpbmcgZGF0YWJhc2UgZXhwb3J0IHJpZ2h0cycsXG4gICAgICBjZXJ0OiB7XG4gICAgICAgIHN1YmplY3Q6ICdwb3J0YWwub2FrcmlkZ2UuZWR1JyxcbiAgICAgICAgaXNzdWVyOiAnRWR1VHJ1c3QgUm9vdCBDQScsXG4gICAgICAgIHZhbGlkVW50aWw6ICcyMDI3LTA5LTAxJyxcbiAgICAgICAgdHJ1c3RlZDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICBwZXJtaXNzaW9uczogWydWSUVXX0NBTVBVU19NQVAnLCAnRVhQT1JUX0FMTF9VU0VSUycsICdERUxFVEVfTE9HUyddLFxuICAgICAgc2FmZVBlcm1pc3Npb25zOiBbJ1ZJRVdfQ0FNUFVTX01BUCddLFxuICAgICAgcGFzc3dvcmRTdGF0dXM6ICdUZW1wb3JhcnkgUGFzcycsXG4gICAgICBjbHVlSGludDogJ0EgdGVtcG9yYXJ5IGd1ZXN0IGlzIHJlcXVlc3RpbmcgRVhQT1JUX0FMTF9VU0VSUyBhbmQgREVMRVRFX0xPR1MhIENsaWNrIExFQVNUIFBSSVZJTEVHRS4nLFxuICAgICAgZXhwbGFuYXRpb25PblN1Y2Nlc3M6ICdHdWVzdCBhY2Nlc3MgcmVzdHJpY3RlZCBzdHJpY3RseSB0byBWSUVXX0NBTVBVU19NQVAhJyxcbiAgICAgIGV4cGxhbmF0aW9uT25GYWlsOiAnT3Zlci1wcml2aWxlZ2VkIGd1ZXN0IHBhc3MgZXhwb3J0ZWQgcHJpdmF0ZSBzdHVkZW50IGRpcmVjdG9yeSBkYXRhIScsXG4gICAgfSxcbiAgICB7XG4gICAgICBsYWJlbDogJ0ludGVybiBTZXJ2ZXIgS2V5IFJlcXVlc3QnLFxuICAgICAgZW5kcG9pbnQ6ICdJQU0gL2FwaS9zZXJ2aWNlL3Rva2VuJyxcbiAgICAgIG1ldGhvZDogJ0lBTScsXG4gICAgICBzZW5kZXJOYW1lOiAnUGhvdG8tWWVhcmJvb2stVG9vbCcsXG4gICAgICBzZW5kZXJSb2xlOiAnTWVkaWEgVXBsb2FkZXInLFxuICAgICAgb3JpZ2luSXA6ICcxMC4yNC4xOC40NCcsXG4gICAgICByZXF1ZXN0UmF0ZTogJzMgcmVxL21pbiAoTm9ybWFsKScsXG4gICAgICB0aHJlYXRUeXBlOiAncHJpdmlsZWdlJyxcbiAgICAgIHBheWxvYWQ6ICdzZXJ2aWNlPVwieWVhcmJvb2tfcGhvdG9zXCIgXHUyMDIyIHJlcXVlc3Rpbmcgcm9vdCBmaXJld2FsbCBvdmVycmlkZScsXG4gICAgICBjZXJ0OiB7XG4gICAgICAgIHN1YmplY3Q6ICdwb3J0YWwub2FrcmlkZ2UuZWR1JyxcbiAgICAgICAgaXNzdWVyOiAnRWR1VHJ1c3QgUm9vdCBDQScsXG4gICAgICAgIHZhbGlkVW50aWw6ICcyMDI3LTA5LTAxJyxcbiAgICAgICAgdHJ1c3RlZDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICBwZXJtaXNzaW9uczogWydVUExPQURfUEhPVE9TJywgJ0RJU0FCTEVfRklSRVdBTEwnLCAnREJfRFJPUF9BTEwnXSxcbiAgICAgIHNhZmVQZXJtaXNzaW9uczogWydVUExPQURfUEhPVE9TJ10sXG4gICAgICBwYXNzd29yZFN0YXR1czogJ1NlcnZpY2UgQWNjb3VudCcsXG4gICAgICBjbHVlSGludDogJ0EgeWVhcmJvb2sgcGhvdG8gdXBsb2FkZXIgc2hvdWxkIG5ldmVyIGhhdmUgRElTQUJMRV9GSVJFV0FMTCBvciBEQl9EUk9QX0FMTCEgVXNlIExFQVNUIFBSSVZJTEVHRS4nLFxuICAgICAgZXhwbGFuYXRpb25PblN1Y2Nlc3M6ICdZZWFyYm9vayB0b29sIGxvY2tlZCBkb3duIHRvIFVQTE9BRF9QSE9UT1Mgb25seSEnLFxuICAgICAgZXhwbGFuYXRpb25PbkZhaWw6ICdUaGUgb3Zlci1wcml2aWxlZ2VkIHNlcnZpY2UgYWNjb3VudCB3ZWFrZW5lZCB0aGUgc2Nob29sIGZpcmV3YWxsIScsXG4gICAgfSxcbiAgXSxcbn07XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQge1xuICBDb25jZXB0V2l6YXJkLFxuICBEZWZlbnNlQWN0aW9uLFxuICBHYW1lU25hcHNob3QsXG4gIEdvbGRCYWRnZSxcbiAgSW5jaWRlbnRFbnRyeSxcbiAgU2F2ZWRQcm9ncmVzcyxcbiAgU2NyZWVuU3RhdGUsXG4gIFRocmVhdFR5cGUsXG4gIFRyYWZmaWNQYWNrZXQsXG4gIFR1dG9yaWFsU3RlcCxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQge1xuICBDT05DRVBUX1dJWkFSRFMsXG4gIEdPTERfQkFER0VTLFxuICBQQUNLRVRfVEVNUExBVEVTLFxuICBQYWNrZXRUZW1wbGF0ZSxcbiAgU0hJRlRTLFxuICBUVVRPUklBTF9TQUZFX1RFTVBMQVRFLFxuICBUVVRPUklBTF9TUUxJX1RFTVBMQVRFLFxufSBmcm9tICcuL2RhdGEvY29udGVudCc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZWRQcm9ncmVzcyA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICB1bmxvY2tlZEJhZGdlczogW10sXG4gIGhpZ2hlc3RTaGlmdDogMSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxufTtcblxuZXhwb3J0IGludGVyZmFjZSBGZWVkYmFja1RvYXN0IHtcbiAgdGl0bGU6IHN0cmluZztcbiAgYm9keTogc3RyaW5nO1xuICBraW5kOiAnc3VjY2VzcycgfCAnZXJyb3InIHwgJ2luZm8nIHwgJ2JhZGdlJztcbiAgYmFkZ2U/OiBHb2xkQmFkZ2U7XG59XG5cbmV4cG9ydCBjbGFzcyBDaXBoZXJTaGllbGRFbmdpbmUgZXh0ZW5kcyBFdmVudEVtaXR0ZXIge1xuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBoaWdoU2NvcmUgPSAwO1xuICBwcml2YXRlIGludGVncml0eSA9IDEwMDtcbiAgcHJpdmF0ZSBzaGlmdEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzaGlmdFByb2dyZXNzID0gMDtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIGRlZmVuZGVkQ291bnQgPSAwO1xuICBwcml2YXRlIGJyZWFjaGVkQ291bnQgPSAwO1xuXG4gIHByaXZhdGUgcGFja2V0czogVHJhZmZpY1BhY2tldFtdID0gW107XG4gIHByaXZhdGUgYWN0aXZlUGFja2V0SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGluY2lkZW50czogSW5jaWRlbnRFbnRyeVtdID0gW107XG4gIHByaXZhdGUgYmFubmVkSXBzOiBzdHJpbmdbXSA9IFtdO1xuICBwcml2YXRlIHVubG9ja2VkQmFkZ2VzOiBTZXQ8c3RyaW5nPiA9IG5ldyBTZXQoKTtcbiAgcHJpdmF0ZSBzZWVuQ29uY2VwdHM6IFNldDxzdHJpbmc+ID0gbmV3IFNldCgpO1xuXG4gIHByaXZhdGUgYWN0aXZlV2l6YXJkOiBDb25jZXB0V2l6YXJkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdGxzV2FybmluZ1BhY2tldDogVHJhZmZpY1BhY2tldCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNoaWZ0Q29tcGxldGVCYW5uZXI6IHsgc2hpZnQ6IG51bWJlcjsgdGl0bGU6IHN0cmluZzsgbmV4dFRpdGxlOiBzdHJpbmcgfSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwOiBUdXRvcmlhbFN0ZXAgPSAnbm9uZSc7XG4gIHByaXZhdGUgdHV0b3JpYWxDb21wbGV0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBoaWdoZXN0U2hpZnQgPSAxO1xuICBwcml2YXRlIG1hbnVhbFBhdXNlID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBzcGF3blRpbWVyID0gMDtcbiAgcHJpdmF0ZSBlbGFwc2VkU2ltU2VjID0gMDtcbiAgcHJpdmF0ZSBuZXh0UGFja2V0U2VxID0gMTtcbiAgcHJpdmF0ZSB1bnN1YkF1dG9TYXZlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICBhc3luYyBpbml0UGVyc2lzdGVuY2UoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZWRQcm9ncmVzcz4+KCdjaXBoZXJfc2hpZWxkX3NhdmUnLCBERUZBVUxUX1NBVkUpO1xuICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcpIHtcbiAgICAgIHRoaXMuaGlnaFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gTnVtYmVyKHJhdy5oaWdoU2NvcmUpIDogMDtcbiAgICAgIHRoaXMuaGlnaGVzdFNoaWZ0ID0gTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoZXN0U2hpZnQpID8gTWF0aC5tYXgoMSwgTnVtYmVyKHJhdy5oaWdoZXN0U2hpZnQpKSA6IDE7XG4gICAgICB0aGlzLnR1dG9yaWFsQ29tcGxldGVkID0gQm9vbGVhbihyYXcudHV0b3JpYWxDb21wbGV0ZWQpO1xuICAgICAgaWYgKEFycmF5LmlzQXJyYXkocmF3LnVubG9ja2VkQmFkZ2VzKSkge1xuICAgICAgICByYXcudW5sb2NrZWRCYWRnZXMuZm9yRWFjaCgoaWQpID0+IHtcbiAgICAgICAgICBpZiAodHlwZW9mIGlkID09PSAnc3RyaW5nJykgdGhpcy51bmxvY2tlZEJhZGdlcy5hZGQoaWQpO1xuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy51bnN1YkF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7XG4gICAgICAgIGNpcGhlcl9zaGllbGRfc2F2ZTogdGhpcy5idWlsZFNhdmVEYXRhKCksXG4gICAgICB9KSxcbiAgICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfVxuICAgICk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZScpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNhdmVEYXRhKCk6IFNhdmVkUHJvZ3Jlc3Mge1xuICAgIHJldHVybiB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICB1bmxvY2tlZEJhZGdlczogQXJyYXkuZnJvbSh0aGlzLnVubG9ja2VkQmFkZ2VzKSxcbiAgICAgIGhpZ2hlc3RTaGlmdDogTWF0aC5tYXgodGhpcy5oaWdoZXN0U2hpZnQsIHRoaXMuc2hpZnRJbmRleCArIDEpLFxuICAgICAgdHV0b3JpYWxDb21wbGV0ZWQ6IHRoaXMudHV0b3JpYWxDb21wbGV0ZWQsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdE5vdygpOiB2b2lkIHtcbiAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICB0aGlzLmhpZ2hlc3RTaGlmdCA9IE1hdGgubWF4KHRoaXMuaGlnaGVzdFNoaWZ0LCB0aGlzLnNoaWZ0SW5kZXggKyAxKTtcbiAgICB2b2lkIHNhdmVTdGF0ZSgnY2lwaGVyX3NoaWVsZF9zYXZlJywgdGhpcy5idWlsZFNhdmVEYXRhKCkpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy51bnN1YkF1dG9TYXZlKSB7XG4gICAgICB0aGlzLnVuc3ViQXV0b1NhdmUoKTtcbiAgICAgIHRoaXMudW5zdWJBdXRvU2F2ZSA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgc3RhcnROZXdHYW1lKHNraXBUdXRvcmlhbCA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5pbnRlZ3JpdHkgPSAxMDA7XG4gICAgdGhpcy5zaGlmdEluZGV4ID0gMDtcbiAgICB0aGlzLnNoaWZ0UHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmRlZmVuZGVkQ291bnQgPSAwO1xuICAgIHRoaXMuYnJlYWNoZWRDb3VudCA9IDA7XG4gICAgdGhpcy5wYWNrZXRzID0gW107XG4gICAgdGhpcy5hY3RpdmVQYWNrZXRJZCA9IG51bGw7XG4gICAgdGhpcy5pbmNpZGVudHMgPSBbXTtcbiAgICB0aGlzLmJhbm5lZElwcyA9IFtdO1xuICAgIHRoaXMuc2VlbkNvbmNlcHRzLmNsZWFyKCk7XG4gICAgdGhpcy5hY3RpdmVXaXphcmQgPSBudWxsO1xuICAgIHRoaXMudGxzV2FybmluZ1BhY2tldCA9IG51bGw7XG4gICAgdGhpcy5zaGlmdENvbXBsZXRlQmFubmVyID0gbnVsbDtcbiAgICB0aGlzLm1hbnVhbFBhdXNlID0gZmFsc2U7XG4gICAgdGhpcy5zcGF3blRpbWVyID0gMS4yO1xuICAgIHRoaXMuZWxhcHNlZFNpbVNlYyA9IDA7XG5cbiAgICB0aGlzLmFkZEluY2lkZW50KFxuICAgICAgJ09wcyBTaGlmdCBJbml0aWFsaXplZCcsXG4gICAgICAnT2FrcmlkZ2UgQWNhZGVteSBQb3J0YWwgc2hpZWxkcyBvbmxpbmUuIE1vbml0b3JpbmcgbGl2ZSBuZXR3b3JrIHRyYWZmaWMuJyxcbiAgICAgICcxMC4yNC4wLjEnLFxuICAgICAgJ2FwcHJvdmVkJ1xuICAgICk7XG5cbiAgICBpZiAoIXNraXBUdXRvcmlhbCkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAnaW5zcGVjdF9zYWZlJztcbiAgICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZCgnd2VsY29tZScpO1xuICAgICAgdGhpcy5hY3RpdmVXaXphcmQgPSBDT05DRVBUX1dJWkFSRFMud2VsY29tZTtcbiAgICAgIGNvbnN0IHNhZmVQa3QgPSB0aGlzLmNyZWF0ZVBhY2tldEZyb21UZW1wbGF0ZShUVVRPUklBTF9TQUZFX1RFTVBMQVRFLCA5OTksIDAsIHRydWUpO1xuICAgICAgdGhpcy5wYWNrZXRzLnB1c2goc2FmZVBrdCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gJ2NvbXBsZXRlJztcbiAgICAgIHRoaXMuc3Bhd25OZXh0U2hpZnRQYWNrZXQoKTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ3N0YXRlJyk7XG4gIH1cblxuICBza2lwVHV0b3JpYWxOb3coKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAnY29tcGxldGUnIHx8IHRoaXMudHV0b3JpYWxTdGVwID09PSAnbm9uZScpIHJldHVybjtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9ICdjb21wbGV0ZSc7XG4gICAgdGhpcy50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgdGhpcy5hY3RpdmVXaXphcmQgPSBudWxsO1xuICAgIHRoaXMucGFja2V0cyA9IHRoaXMucGFja2V0cy5maWx0ZXIoKHApID0+ICFwLmlzVHV0b3JpYWwpO1xuICAgIGlmICh0aGlzLnBhY2tldHMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLnNwYXduTmV4dFNoaWZ0UGFja2V0KCk7XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlUGFja2V0SWQgPSB0aGlzLnBhY2tldHNbMF0/LmlkID8/IG51bGw7XG4gICAgdGhpcy5wZXJzaXN0Tm93KCk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZScpO1xuICB9XG5cbiAgcGF1c2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW51YWxQYXVzZSA9IHRydWU7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZScpO1xuICB9XG5cbiAgcmVzdW1lKCk6IHZvaWQge1xuICAgIHRoaXMubWFudWFsUGF1c2UgPSBmYWxzZTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlJyk7XG4gIH1cblxuICBpc1BhdXNlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gKFxuICAgICAgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fFxuICAgICAgdGhpcy5tYW51YWxQYXVzZSB8fFxuICAgICAgdGhpcy5hY3RpdmVXaXphcmQgIT09IG51bGwgfHxcbiAgICAgIHRoaXMudGxzV2FybmluZ1BhY2tldCAhPT0gbnVsbCB8fFxuICAgICAgdGhpcy5zaGlmdENvbXBsZXRlQmFubmVyICE9PSBudWxsXG4gICAgKTtcbiAgfVxuXG4gIGRpc21pc3NXaXphcmQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZVdpemFyZCkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlV2l6YXJkID0gbnVsbDtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGljaycpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGUnKTtcbiAgfVxuXG4gIGNvbnRpbnVlTmV4dFNoaWZ0KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zaGlmdENvbXBsZXRlQmFubmVyKSByZXR1cm47XG4gICAgdGhpcy5zaGlmdENvbXBsZXRlQmFubmVyID0gbnVsbDtcbiAgICB0aGlzLnNoaWZ0SW5kZXgrKztcbiAgICB0aGlzLnNoaWZ0UHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuaW50ZWdyaXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmludGVncml0eSArIDE1KTtcbiAgICB0aGlzLnBhY2tldHMgPSBbXTtcbiAgICB0aGlzLmFjdGl2ZVBhY2tldElkID0gbnVsbDtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAwLjY7XG4gICAgdGhpcy5zcGF3bk5leHRTaGlmdFBhY2tldCgpO1xuICAgIHRoaXMucGVyc2lzdE5vdygpO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3NoaWVsZCcpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGUnKTtcbiAgfVxuXG4gIHNlbGVjdFBhY2tldChpZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgcGt0ID0gdGhpcy5wYWNrZXRzLmZpbmQoKHApID0+IHAuaWQgPT09IGlkKTtcbiAgICBpZiAoIXBrdCkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlUGFja2V0SWQgPSBpZDtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGljaycpO1xuXG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAnaW5zcGVjdF9zYWZlJyAmJiBwa3QudGhyZWF0VHlwZSA9PT0gJ3NhZmUnKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9ICdhcHByb3ZlX3NhZmUnO1xuICAgIH0gZWxzZSBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09ICdpbnNwZWN0X3NxbGknICYmIHBrdC50aHJlYXRUeXBlID09PSAnc3FsaScpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gJ3Nhbml0aXplX3NxbGknO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdCgnc3RhdGUnKTtcbiAgfVxuXG4gIGFwcGx5VG9vbChhY3Rpb246IERlZmVuc2VBY3Rpb24pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZVdpemFyZCB8fCB0aGlzLnRsc1dhcm5pbmdQYWNrZXQgfHwgdGhpcy5zaGlmdENvbXBsZXRlQmFubmVyKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHBrdCA9IHRoaXMuZ2V0QWN0aXZlUGFja2V0KCk7XG4gICAgaWYgKCFwa3QpIHJldHVybjtcblxuICAgIC8vIFRMUyBWZXJpZmllciBvcGVucyB0aGUgaW50ZXJhY3RpdmUgU2VjdXJlIFdhcm5pbmcgQmxvY2sgd2hlbiBpbnNwZWN0aW5nIGEgTUlUTSB0aHJlYXQhXG4gICAgaWYgKGFjdGlvbiA9PT0gJ3ZlcmlmeV90bHMnKSB7XG4gICAgICBpZiAocGt0LnRocmVhdFR5cGUgPT09ICdtaXRtJykge1xuICAgICAgICB0aGlzLnRsc1dhcm5pbmdQYWNrZXQgPSBwa3Q7XG4gICAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3Rsc193YXJuaW5nJyk7XG4gICAgICAgIHRoaXMuZW1pdCgnc3RhdGUnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgLy8gVXNlZCBUTFMgVmVyaWZpZXIgb24gYSBub24tTUlUTSBwYWNrZXRcbiAgICAgIHRoaXMuaGFuZGxlV3JvbmdUb29sKFxuICAgICAgICBwa3QsXG4gICAgICAgIHBrdC5jZXJ0LnRydXN0ZWRcbiAgICAgICAgICA/ICdUaGlzIHBhY2tldCBhbHJlYWR5IGhhcyBhIHZhbGlkIEVkdVRydXN0IFJvb3QgQ0EgY2VydGlmaWNhdGUhIENoZWNrIHRoZSBxdWVyeSwgbG9naW4gcmF0ZSwgb3IgcGVybWlzc2lvbnMgaW5zdGVhZC4nXG4gICAgICAgICAgOiAnQ2hlY2sgYW5vdGhlciBkZWZlbnNlIHRvb2wgZm9yIHRoaXMgdGhyZWF0ISdcbiAgICAgICk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgZXhwZWN0ZWQgPSB0aGlzLmV4cGVjdGVkQWN0aW9uRm9yKHBrdC50aHJlYXRUeXBlKTtcbiAgICBpZiAoYWN0aW9uID09PSBleHBlY3RlZCkge1xuICAgICAgdGhpcy5yZXNvbHZlU3VjY2Vzcyhwa3QsIGFjdGlvbik7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGhpbnQgPSB0aGlzLmJ1aWxkV3JvbmdUb29sSGludChwa3QsIGFjdGlvbik7XG4gICAgICB0aGlzLmhhbmRsZVdyb25nVG9vbChwa3QsIGhpbnQpO1xuICAgIH1cbiAgfVxuXG4gIGNvbmZpcm1UbHNCbG9jaygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudGxzV2FybmluZ1BhY2tldCkgcmV0dXJuO1xuICAgIGNvbnN0IHBrdCA9IHRoaXMudGxzV2FybmluZ1BhY2tldDtcbiAgICB0aGlzLnRsc1dhcm5pbmdQYWNrZXQgPSBudWxsO1xuICAgIHRoaXMucmVzb2x2ZVN1Y2Nlc3MocGt0LCAndmVyaWZ5X3RscycpO1xuICB9XG5cbiAgY2FuY2VsVGxzV2FybmluZygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudGxzV2FybmluZ1BhY2tldCkgcmV0dXJuO1xuICAgIHRoaXMudGxzV2FybmluZ1BhY2tldCA9IG51bGw7XG4gICAgdGhpcy5lbWl0KCdzZngnLCAnY2xpY2snKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlJyk7XG4gIH1cblxuICBwcml2YXRlIGV4cGVjdGVkQWN0aW9uRm9yKHR5cGU6IFRocmVhdFR5cGUpOiBEZWZlbnNlQWN0aW9uIHtcbiAgICBzd2l0Y2ggKHR5cGUpIHtcbiAgICAgIGNhc2UgJ3NhZmUnOlxuICAgICAgICByZXR1cm4gJ2FwcHJvdmUnO1xuICAgICAgY2FzZSAnc3FsaSc6XG4gICAgICAgIHJldHVybiAnc2FuaXRpemUnO1xuICAgICAgY2FzZSAnbWl0bSc6XG4gICAgICAgIHJldHVybiAndmVyaWZ5X3Rscyc7XG4gICAgICBjYXNlICdicnV0ZWZvcmNlJzpcbiAgICAgICAgcmV0dXJuICdiYW5oYW1tZXInO1xuICAgICAgY2FzZSAncHJpdmlsZWdlJzpcbiAgICAgICAgcmV0dXJuICdsZWFzdF9wcml2JztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkV3JvbmdUb29sSGludChwa3Q6IFRyYWZmaWNQYWNrZXQsIGNob3NlbjogRGVmZW5zZUFjdGlvbik6IHN0cmluZyB7XG4gICAgaWYgKHBrdC50aHJlYXRUeXBlID09PSAnc2FmZScpIHtcbiAgICAgIHJldHVybiBgSG9sZCBvbiEgJHtwa3Quc2VuZGVyTmFtZX0gaXMgYSBsZWdpdGltYXRlIHVzZXIgd2l0aCB2YWxpZCBUTFMgYW5kIGNsZWFuIGlucHV0cy4gVXNlIEFQUFJPVkUgU0FGRSFgO1xuICAgIH1cbiAgICBpZiAoY2hvc2VuID09PSAnYXBwcm92ZScpIHtcbiAgICAgIHJldHVybiBgQWxlcnQhICR7cGt0LmV4cGxhbmF0aW9uT25GYWlsfWA7XG4gICAgfVxuICAgIHJldHVybiBgTm90IHF1aXRlIHRoZSByaWdodCB0b29sIGZvciAke3BrdC5sYWJlbH0uIENsdWU6ICR7cGt0LmNsdWVIaW50fWA7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVdyb25nVG9vbChwa3Q6IFRyYWZmaWNQYWNrZXQsIG1lc3NhZ2U6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc3RyZWFrID0gMDtcblxuICAgIC8vIER1cmluZyB0dXRvcmlhbCwgZ3VpZGUgZ2VudGx5IHdpdGhvdXQgcHVuaXNoaW5nIGludGVncml0eSBvciByZW1vdmluZyBwYWNrZXRcbiAgICBpZiAocGt0LmlzVHV0b3JpYWwpIHtcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3Rsc193YXJuaW5nJyk7XG4gICAgICB0aGlzLmVtaXQoJ3RvYXN0Jywge1xuICAgICAgICB0aXRsZTogJ1RyeSBBZ2FpbiBcdTIwMTQgQ2hlY2sgdGhlIENsdWUhJyxcbiAgICAgICAgYm9keTogbWVzc2FnZSxcbiAgICAgICAga2luZDogJ2luZm8nLFxuICAgICAgfSBhcyBGZWVkYmFja1RvYXN0KTtcbiAgICAgIHRoaXMuZW1pdCgnc3RhdGUnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGV5IG1pc3Rha2VubHkgYXBwcm92ZWQgYSB0aHJlYXQsIGl0IGJyZWFjaGVzIGltbWVkaWF0ZWx5IVxuICAgIGlmIChwa3QudGhyZWF0VHlwZSAhPT0gJ3NhZmUnICYmIG1lc3NhZ2Uuc3RhcnRzV2l0aCgnQWxlcnQhJykpIHtcbiAgICAgIHRoaXMudHJpZ2dlckJyZWFjaChwa3QsIG1lc3NhZ2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIE1pbGQgcGVuYWx0eSBmb3IgdXNpbmcgd3JvbmcgdG9vbCBvbiBhIHNhZmUgcmVxdWVzdCBvciBtaXNtYXRjaGVkIGRlZmVuc2UgdG9vbFxuICAgIHRoaXMuaW50ZWdyaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5pbnRlZ3JpdHkgLSA4KTtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdicmVhY2gnKTtcbiAgICB0aGlzLmVtaXQoJ3ZmeCcsICdicmVhY2gnKTtcbiAgICB0aGlzLmVtaXQoJ3RvYXN0Jywge1xuICAgICAgdGl0bGU6ICdXcm9uZyBEZWZlbnNlIFRvb2wgKC04JSBJbnRlZ3JpdHkpJyxcbiAgICAgIGJvZHk6IG1lc3NhZ2UsXG4gICAgICBraW5kOiAnZXJyb3InLFxuICAgIH0gYXMgRmVlZGJhY2tUb2FzdCk7XG5cbiAgICBpZiAodGhpcy5pbnRlZ3JpdHkgPD0gMCkge1xuICAgICAgdGhpcy50cmlnZ2VyR2FtZU92ZXIoKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0KCdzdGF0ZScpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNvbHZlU3VjY2Vzcyhwa3Q6IFRyYWZmaWNQYWNrZXQsIGFjdGlvbjogRGVmZW5zZUFjdGlvbik6IHZvaWQge1xuICAgIC8vIFJlbW92ZSByZXNvbHZlZCBwYWNrZXRcbiAgICB0aGlzLnBhY2tldHMgPSB0aGlzLnBhY2tldHMuZmlsdGVyKChwKSA9PiBwLmlkICE9PSBwa3QuaWQpO1xuICAgIHRoaXMuYWN0aXZlUGFja2V0SWQgPSB0aGlzLnBhY2tldHNbMF0/LmlkID8/IG51bGw7XG5cbiAgICB0aGlzLmRlZmVuZGVkQ291bnQrKztcbiAgICB0aGlzLnN0cmVhaysrO1xuICAgIGNvbnN0IGJvbnVzID0gTWF0aC5taW4oMTAwLCAodGhpcy5zdHJlYWsgLSAxKSAqIDE1KTtcbiAgICBjb25zdCBwb2ludHMgPSAocGt0LnRocmVhdFR5cGUgPT09ICdzYWZlJyA/IDEwMCA6IDE3NSkgKyBib251cztcbiAgICB0aGlzLnNjb3JlICs9IHBvaW50cztcbiAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuaGlnaFNjb3JlKSB0aGlzLmhpZ2hTY29yZSA9IHRoaXMuc2NvcmU7XG5cbiAgICAvLyBWRlggJiBTRlhcbiAgICBpZiAoYWN0aW9uID09PSAnYmFuaGFtbWVyJykge1xuICAgICAgaWYgKCF0aGlzLmJhbm5lZElwcy5pbmNsdWRlcyhwa3Qub3JpZ2luSXApKSB7XG4gICAgICAgIHRoaXMuYmFubmVkSXBzLnVuc2hpZnQocGt0Lm9yaWdpbklwKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2JhbmhhbW1lcicpO1xuICAgICAgdGhpcy5lbWl0KCd2ZngnLCAnYmFuaGFtbWVyJyk7XG4gICAgICB0aGlzLmFkZEluY2lkZW50KFxuICAgICAgICBgSVAgQkFOTkVEIFx1MjAyMiAke3BrdC5vcmlnaW5JcH1gLFxuICAgICAgICBgU2FsdGVkIFNIQS0yNTYgZW5mb3JjZWQgJiBicnV0ZS1mb3JjZSBib3QgYmxvY2tlZCAoJHtwa3QucmVxdWVzdFJhdGV9KS5gLFxuICAgICAgICBwa3Qub3JpZ2luSXAsXG4gICAgICAgICdiYW5uZWQnXG4gICAgICApO1xuICAgIH0gZWxzZSBpZiAoYWN0aW9uID09PSAnYXBwcm92ZScpIHtcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3NoaWVsZCcpO1xuICAgICAgdGhpcy5lbWl0KCd2ZngnLCAnc2hpZWxkJyk7XG4gICAgICB0aGlzLmFkZEluY2lkZW50KFxuICAgICAgICBgQXBwcm92ZWQgU2FmZSBUcmFmZmljYCxcbiAgICAgICAgYCR7cGt0LnNlbmRlck5hbWV9ICgke3BrdC5zZW5kZXJSb2xlfSkgdmVyaWZpZWQgY2xlYW5seS5gLFxuICAgICAgICBwa3Qub3JpZ2luSXAsXG4gICAgICAgICdhcHByb3ZlZCdcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3NoaWVsZCcpO1xuICAgICAgdGhpcy5lbWl0KCd2ZngnLCAnc2hpZWxkJyk7XG4gICAgICBjb25zdCB0aXRsZU1hcDogUmVjb3JkPERlZmVuc2VBY3Rpb24sIHN0cmluZz4gPSB7XG4gICAgICAgIGFwcHJvdmU6ICdBcHByb3ZlZCcsXG4gICAgICAgIHNhbml0aXplOiAnU1FMIEluamVjdGlvbiBTYW5pdGl6ZWQnLFxuICAgICAgICB2ZXJpZnlfdGxzOiAnVW50cnVzdGVkIFRMUyBTdHJlYW0gQmxvY2tlZCcsXG4gICAgICAgIGJhbmhhbW1lcjogJ0lQIEJhbm5lZCcsXG4gICAgICAgIGxlYXN0X3ByaXY6ICdMZWFzdC1Qcml2aWxlZ2UgTG9ja2VkIERvd24nLFxuICAgICAgfTtcbiAgICAgIHRoaXMuYWRkSW5jaWRlbnQodGl0bGVNYXBbYWN0aW9uXSwgcGt0LmV4cGxhbmF0aW9uT25TdWNjZXNzLCBwa3Qub3JpZ2luSXAsICdibG9ja2VkJyk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCd0b2FzdCcsIHtcbiAgICAgIHRpdGxlOiBgKyR7cG9pbnRzfSBwdHMgXHUyMDIyICR7cGt0LnRocmVhdFR5cGUgPT09ICdzYWZlJyA/ICdTYWZlIFRyYWZmaWMgVmVyaWZpZWQhJyA6ICdUaHJlYXQgTmV1dHJhbGl6ZWQhJ31gLFxuICAgICAgYm9keTogcGt0LmV4cGxhbmF0aW9uT25TdWNjZXNzLFxuICAgICAga2luZDogJ3N1Y2Nlc3MnLFxuICAgIH0gYXMgRmVlZGJhY2tUb2FzdCk7XG5cbiAgICAvLyBDaGVjayBHb2xkIFNoaWVsZCBCYWRnZSBVbmxvY2tzXG4gICAgaWYgKHBrdC50aHJlYXRUeXBlID09PSAnc3FsaScpIHRoaXMudW5sb2NrQmFkZ2UoJ3F1ZXJ5X2d1YXJkaWFuJyk7XG4gICAgaWYgKHBrdC50aHJlYXRUeXBlID09PSAnbWl0bScpIHRoaXMudW5sb2NrQmFkZ2UoJ3RydXN0X2NoYWluX2tlZXBlcicpO1xuICAgIGlmIChwa3QudGhyZWF0VHlwZSA9PT0gJ2JydXRlZm9yY2UnKSB0aGlzLnVubG9ja0JhZGdlKCdoYXNoX2FuZF9oYW1tZXInKTtcbiAgICBpZiAocGt0LnRocmVhdFR5cGUgPT09ICdwcml2aWxlZ2UnKSB0aGlzLnVubG9ja0JhZGdlKCdtaW5pbWFsX2FjY2VzcycpO1xuICAgIGlmICh0aGlzLnN0cmVhayA+PSA1KSB0aGlzLnVubG9ja0JhZGdlKCdzdHJlYWtfc2VudGluZWwnKTtcblxuICAgIC8vIEhhbmRsZSBUdXRvcmlhbCBQcm9ncmVzc2lvblxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gJ2FwcHJvdmVfc2FmZScgJiYgcGt0LmlzVHV0b3JpYWwpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gJ3Nhbml0aXplX3NxbGknO1xuICAgICAgY29uc3Qgc3FsaVBrdCA9IHRoaXMuY3JlYXRlUGFja2V0RnJvbVRlbXBsYXRlKFRVVE9SSUFMX1NRTElfVEVNUExBVEUsIDk5OSwgMSwgdHJ1ZSk7XG4gICAgICB0aGlzLnBhY2tldHMucHVzaChzcWxpUGt0KTtcbiAgICAgIHRoaXMuYWN0aXZlUGFja2V0SWQgPSBzcWxpUGt0LmlkO1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdFdpemFyZCgnc3FsaScpO1xuICAgICAgdGhpcy5lbWl0KCdzdGF0ZScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gJ3Nhbml0aXplX3NxbGknICYmIHBrdC5pc1R1dG9yaWFsKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9ICdjb21wbGV0ZSc7XG4gICAgICB0aGlzLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2hpZnRQcm9ncmVzcyA9IDI7IC8vIENyZWRpdCB0aGUgdHdvIHR1dG9yaWFsIGFjdGlvbnMgdG93YXJkIFNoaWZ0IDFcbiAgICAgIHRoaXMuc3Bhd25UaW1lciA9IDEuMDtcbiAgICAgIHRoaXMucGVyc2lzdE5vdygpO1xuICAgICAgdGhpcy5lbWl0KCdzdGF0ZScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIE5vcm1hbCBTaGlmdCBQcm9ncmVzc1xuICAgIHRoaXMuc2hpZnRQcm9ncmVzcysrO1xuICAgIGNvbnN0IGN1cnJlbnRTaGlmdCA9IHRoaXMuZ2V0Q3VycmVudFNoaWZ0KCk7XG4gICAgaWYgKHRoaXMuc2hpZnRQcm9ncmVzcyA+PSBjdXJyZW50U2hpZnQudGFyZ2V0RGVmZW5zZXMpIHtcbiAgICAgIGlmICh0aGlzLnNoaWZ0SW5kZXggKyAxID49IFNISUZUUy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy51bmxvY2tCYWRnZSgnZm9ydHJlc3NfYXJjaGl0ZWN0Jyk7XG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ3ZpY3RvcnknO1xuICAgICAgICB0aGlzLnBlcnNpc3ROb3coKTtcbiAgICAgICAgdGhpcy5lbWl0KCdzZngnLCAnYmFkZ2UnKTtcbiAgICAgICAgdGhpcy5lbWl0KCd2ZngnLCAnYmFkZ2UnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IG5leHRTaGlmdCA9IFNISUZUU1t0aGlzLnNoaWZ0SW5kZXggKyAxXTtcbiAgICAgICAgdGhpcy5zaGlmdENvbXBsZXRlQmFubmVyID0ge1xuICAgICAgICAgIHNoaWZ0OiBjdXJyZW50U2hpZnQuc2hpZnQsXG4gICAgICAgICAgdGl0bGU6IGAke2N1cnJlbnRTaGlmdC50aXRsZX0gQ2xlYXJlZCFgLFxuICAgICAgICAgIG5leHRUaXRsZTogYCR7bmV4dFNoaWZ0LnRpdGxlfSBcdTIwMTQgJHtuZXh0U2hpZnQuc3VidGl0bGV9YCxcbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy5wZXJzaXN0Tm93KCk7XG4gICAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2JhZGdlJyk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnBhY2tldHMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLnNwYXduVGltZXIgPSBNYXRoLm1pbih0aGlzLnNwYXduVGltZXIsIDAuOSk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCdzdGF0ZScpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyQnJlYWNoKHBrdDogVHJhZmZpY1BhY2tldCwgY3VzdG9tRGV0YWlsPzogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5wYWNrZXRzID0gdGhpcy5wYWNrZXRzLmZpbHRlcigocCkgPT4gcC5pZCAhPT0gcGt0LmlkKTtcbiAgICB0aGlzLmFjdGl2ZVBhY2tldElkID0gdGhpcy5wYWNrZXRzWzBdPy5pZCA/PyBudWxsO1xuXG4gICAgaWYgKHBrdC50aHJlYXRUeXBlID09PSAnc2FmZScpIHtcbiAgICAgIC8vIFNhZmUgdHJhZmZpYyB0aW1lZCBvdXQgXHUyMDE0IG1pbm9yIGRlbGF5IHBlbmFsdHlcbiAgICAgIHRoaXMuaW50ZWdyaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5pbnRlZ3JpdHkgLSA2KTtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuYWRkSW5jaWRlbnQoXG4gICAgICAgICdTdHVkZW50IFJlcXVlc3QgVGltZWQgT3V0JyxcbiAgICAgICAgYCR7cGt0LnNlbmRlck5hbWV9IGhhZCB0byB3YWl0IHRvbyBsb25nIGZvciBwb3J0YWwgbG9naW4gKC02JSBJbnRlZ3JpdHkpLmAsXG4gICAgICAgIHBrdC5vcmlnaW5JcCxcbiAgICAgICAgJ2JyZWFjaCdcbiAgICAgICk7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdicmVhY2gnKTtcbiAgICAgIHRoaXMuZW1pdCgndG9hc3QnLCB7XG4gICAgICAgIHRpdGxlOiAnUmVxdWVzdCBUaW1lZCBPdXQgKC02JSBJbnRlZ3JpdHkpJyxcbiAgICAgICAgYm9keTogYCR7cGt0LnNlbmRlck5hbWV9XHUyMDE5cyBzYWZlIHJlcXVlc3Qgd2FpdGVkIHRvbyBsb25nIWAsXG4gICAgICAgIGtpbmQ6ICdlcnJvcicsXG4gICAgICB9IGFzIEZlZWRiYWNrVG9hc3QpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJyZWFjaGVkQ291bnQrKztcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuaW50ZWdyaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5pbnRlZ3JpdHkgLSAyMCk7XG4gICAgICB0aGlzLmFkZEluY2lkZW50KFxuICAgICAgICBgQlJFQUNIOiAke3BrdC5sYWJlbH1gLFxuICAgICAgICBjdXN0b21EZXRhaWwgPz8gcGt0LmV4cGxhbmF0aW9uT25GYWlsLFxuICAgICAgICBwa3Qub3JpZ2luSXAsXG4gICAgICAgICdicmVhY2gnXG4gICAgICApO1xuICAgICAgdGhpcy5lbWl0KCdzZngnLCAnYnJlYWNoJyk7XG4gICAgICB0aGlzLmVtaXQoJ3ZmeCcsICdicmVhY2gnKTtcbiAgICAgIHRoaXMuZW1pdCgndG9hc3QnLCB7XG4gICAgICAgIHRpdGxlOiAnUG9ydGFsIEJyZWFjaGVkISAoLTIwJSBJbnRlZ3JpdHkpJyxcbiAgICAgICAgYm9keTogY3VzdG9tRGV0YWlsID8/IHBrdC5leHBsYW5hdGlvbk9uRmFpbCxcbiAgICAgICAga2luZDogJ2Vycm9yJyxcbiAgICAgIH0gYXMgRmVlZGJhY2tUb2FzdCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuaW50ZWdyaXR5IDw9IDApIHtcbiAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCk7XG4gICAgfVxuICAgIHRoaXMuZW1pdCgnc3RhdGUnKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckdhbWVPdmVyKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmFjdGl2ZVdpemFyZCA9IG51bGw7XG4gICAgdGhpcy50bHNXYXJuaW5nUGFja2V0ID0gbnVsbDtcbiAgICB0aGlzLnBlcnNpc3ROb3coKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlJyk7XG4gIH1cblxuICBwcml2YXRlIHVubG9ja0JhZGdlKGlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy51bmxvY2tlZEJhZGdlcy5oYXMoaWQpKSByZXR1cm47XG4gICAgY29uc3QgYmFkZ2UgPSBHT0xEX0JBREdFUy5maW5kKChiKSA9PiBiLmlkID09PSBpZCk7XG4gICAgaWYgKCFiYWRnZSkgcmV0dXJuO1xuICAgIHRoaXMudW5sb2NrZWRCYWRnZXMuYWRkKGlkKTtcbiAgICB0aGlzLnBlcnNpc3ROb3coKTtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdiYWRnZScpO1xuICAgIHRoaXMuZW1pdCgndmZ4JywgJ2JhZGdlJyk7XG4gICAgdGhpcy5lbWl0KCd0b2FzdCcsIHtcbiAgICAgIHRpdGxlOiBgR29sZCBTaGllbGQgQmFkZ2U6ICR7YmFkZ2UubmFtZX1gLFxuICAgICAgYm9keTogYmFkZ2UucmVhbFdvcmxkVGlwLFxuICAgICAga2luZDogJ2JhZGdlJyxcbiAgICAgIGJhZGdlLFxuICAgIH0gYXMgRmVlZGJhY2tUb2FzdCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJDb25jZXB0V2l6YXJkKGtleTogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2VlbkNvbmNlcHRzLmhhcyhrZXkpKSByZXR1cm47XG4gICAgY29uc3Qgd2l6YXJkID0gQ09OQ0VQVF9XSVpBUkRTW2tleV07XG4gICAgaWYgKCF3aXphcmQpIHJldHVybjtcbiAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQoa2V5KTtcbiAgICB0aGlzLmFjdGl2ZVdpemFyZCA9IHdpemFyZDtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdhbGVydCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGRJbmNpZGVudChcbiAgICB0aXRsZTogc3RyaW5nLFxuICAgIGRldGFpbDogc3RyaW5nLFxuICAgIG9yaWdpbklwOiBzdHJpbmcsXG4gICAga2luZDogSW5jaWRlbnRFbnRyeVsna2luZCddXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG1pbnMgPSBNYXRoLmZsb29yKHRoaXMuZWxhcHNlZFNpbVNlYyAvIDYwKTtcbiAgICBjb25zdCBzZWNzID0gTWF0aC5mbG9vcih0aGlzLmVsYXBzZWRTaW1TZWMgJSA2MCk7XG4gICAgY29uc3QgdHMgPSBgJHtTdHJpbmcobWlucykucGFkU3RhcnQoMiwgJzAnKX06JHtTdHJpbmcoc2VjcykucGFkU3RhcnQoMiwgJzAnKX1gO1xuICAgIHRoaXMuaW5jaWRlbnRzLnVuc2hpZnQoe1xuICAgICAgaWQ6IGBpbmNfJHtEYXRlLm5vdygpfV8ke01hdGgucmFuZG9tKCkudG9TdHJpbmcoMzYpLnNsaWNlKDIsIDYpfWAsXG4gICAgICB0aW1lc3RhbXA6IHRzLFxuICAgICAgdGl0bGUsXG4gICAgICBkZXRhaWwsXG4gICAgICBvcmlnaW5JcCxcbiAgICAgIGtpbmQsXG4gICAgfSk7XG4gICAgaWYgKHRoaXMuaW5jaWRlbnRzLmxlbmd0aCA+IDQwKSB0aGlzLmluY2lkZW50cy5wb3AoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlUGFja2V0RnJvbVRlbXBsYXRlKFxuICAgIHRwbDogUGFja2V0VGVtcGxhdGUsXG4gICAgZHVyYXRpb25TZWM6IG51bWJlcixcbiAgICBsYW5lOiBudW1iZXIsXG4gICAgaXNUdXRvcmlhbCA9IGZhbHNlXG4gICk6IFRyYWZmaWNQYWNrZXQge1xuICAgIGNvbnN0IGlkID0gYHBrdF8ke3RoaXMubmV4dFBhY2tldFNlcSsrfWA7XG4gICAgcmV0dXJuIHtcbiAgICAgIGlkLFxuICAgICAgbGFiZWw6IHRwbC5sYWJlbCxcbiAgICAgIGVuZHBvaW50OiB0cGwuZW5kcG9pbnQsXG4gICAgICBtZXRob2Q6IHRwbC5tZXRob2QsXG4gICAgICBzZW5kZXJOYW1lOiB0cGwuc2VuZGVyTmFtZSxcbiAgICAgIHNlbmRlclJvbGU6IHRwbC5zZW5kZXJSb2xlLFxuICAgICAgb3JpZ2luSXA6IHRwbC5vcmlnaW5JcCxcbiAgICAgIHJlcXVlc3RSYXRlOiB0cGwucmVxdWVzdFJhdGUsXG4gICAgICB0aHJlYXRUeXBlOiB0cGwudGhyZWF0VHlwZSxcbiAgICAgIHBheWxvYWQ6IHRwbC5wYXlsb2FkLFxuICAgICAgc2FuaXRpemVkUHJldmlldzogdHBsLnNhbml0aXplZFByZXZpZXcsXG4gICAgICBjZXJ0OiB7IC4uLnRwbC5jZXJ0IH0sXG4gICAgICBwZXJtaXNzaW9uczogWy4uLnRwbC5wZXJtaXNzaW9uc10sXG4gICAgICBzYWZlUGVybWlzc2lvbnM6IHRwbC5zYWZlUGVybWlzc2lvbnMgPyBbLi4udHBsLnNhZmVQZXJtaXNzaW9uc10gOiB1bmRlZmluZWQsXG4gICAgICBwYXNzd29yZFN0YXR1czogdHBsLnBhc3N3b3JkU3RhdHVzLFxuICAgICAgY2x1ZUhpbnQ6IHRwbC5jbHVlSGludCxcbiAgICAgIGV4cGxhbmF0aW9uT25TdWNjZXNzOiB0cGwuZXhwbGFuYXRpb25PblN1Y2Nlc3MsXG4gICAgICBleHBsYW5hdGlvbk9uRmFpbDogdHBsLmV4cGxhbmF0aW9uT25GYWlsLFxuICAgICAgdGltZVJlbWFpbmluZzogZHVyYXRpb25TZWMsXG4gICAgICBtYXhUaW1lOiBkdXJhdGlvblNlYyxcbiAgICAgIGxhbmUsXG4gICAgICBpc1R1dG9yaWFsLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHNwYXduTmV4dFNoaWZ0UGFja2V0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhY2tldHMubGVuZ3RoID49IDQpIHJldHVybjtcbiAgICBjb25zdCBzaGlmdCA9IHRoaXMuZ2V0Q3VycmVudFNoaWZ0KCk7XG5cbiAgICAvLyBFbnN1cmUgcGxheWVycyBlbmNvdW50ZXIgdGhlIHNoaWZ0J3MgbmV3bHkgaW50cm9kdWNlZCB0aHJlYXQgZWFybHkhXG4gICAgbGV0IGNob3NlblR5cGU6IFRocmVhdFR5cGU7XG4gICAgaWYgKHNoaWZ0LnNoaWZ0ID09PSAxICYmICF0aGlzLnNlZW5Db25jZXB0cy5oYXMoJ21pdG0nKSAmJiB0aGlzLnNoaWZ0UHJvZ3Jlc3MgPj0gMykge1xuICAgICAgY2hvc2VuVHlwZSA9ICdtaXRtJztcbiAgICB9IGVsc2UgaWYgKHNoaWZ0LnNoaWZ0ID09PSAyICYmICF0aGlzLnNlZW5Db25jZXB0cy5oYXMoJ2JydXRlZm9yY2UnKSkge1xuICAgICAgY2hvc2VuVHlwZSA9ICdicnV0ZWZvcmNlJztcbiAgICB9IGVsc2UgaWYgKHNoaWZ0LnNoaWZ0ID09PSAzICYmICF0aGlzLnNlZW5Db25jZXB0cy5oYXMoJ3ByaXZpbGVnZScpKSB7XG4gICAgICBjaG9zZW5UeXBlID0gJ3ByaXZpbGVnZSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHBvb2wgPSBzaGlmdC5hbGxvd2VkVGhyZWF0cztcbiAgICAgIC8vIH4zMiUgc2FmZSwgfjY4JSB0aHJlYXRzIGZvciBsaXZlbHkgZWR1Y2F0aW9uYWwgcGFjaW5nXG4gICAgICBpZiAoTWF0aC5yYW5kb20oKSA8IDAuMzIpIHtcbiAgICAgICAgY2hvc2VuVHlwZSA9ICdzYWZlJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHRocmVhdHNPbmx5ID0gcG9vbC5maWx0ZXIoKHQpID0+IHQgIT09ICdzYWZlJyk7XG4gICAgICAgIGNob3NlblR5cGUgPSB0aHJlYXRzT25seVtNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiB0aHJlYXRzT25seS5sZW5ndGgpXSA/PyAnc3FsaSc7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgdGVtcGxhdGVzID0gUEFDS0VUX1RFTVBMQVRFU1tjaG9zZW5UeXBlXTtcbiAgICBjb25zdCB0cGwgPSB0ZW1wbGF0ZXNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogdGVtcGxhdGVzLmxlbmd0aCldO1xuICAgIGNvbnN0IHVzZWRMYW5lcyA9IG5ldyBTZXQodGhpcy5wYWNrZXRzLm1hcCgocCkgPT4gcC5sYW5lKSk7XG4gICAgbGV0IGxhbmUgPSAwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBpZiAoIXVzZWRMYW5lcy5oYXMoaSkpIHtcbiAgICAgICAgbGFuZSA9IGk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHBrdCA9IHRoaXMuY3JlYXRlUGFja2V0RnJvbVRlbXBsYXRlKHRwbCwgc2hpZnQucGFja2V0RHVyYXRpb25TZWMsIGxhbmUsIGZhbHNlKTtcbiAgICB0aGlzLnBhY2tldHMucHVzaChwa3QpO1xuXG4gICAgaWYgKCF0aGlzLmFjdGl2ZVBhY2tldElkKSB7XG4gICAgICB0aGlzLmFjdGl2ZVBhY2tldElkID0gcGt0LmlkO1xuICAgIH1cblxuICAgIGlmIChjaG9zZW5UeXBlICE9PSAnc2FmZScgJiYgIXRoaXMuc2VlbkNvbmNlcHRzLmhhcyhjaG9zZW5UeXBlKSkge1xuICAgICAgdGhpcy5hY3RpdmVQYWNrZXRJZCA9IHBrdC5pZDtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRXaXphcmQoY2hvc2VuVHlwZSk7XG4gICAgfSBlbHNlIGlmIChjaG9zZW5UeXBlID09PSAnYnJ1dGVmb3JjZScgfHwgY2hvc2VuVHlwZSA9PT0gJ21pdG0nKSB7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdhbGVydCcpO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdCgnc3RhdGUnKTtcbiAgfVxuXG4gIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmlzUGF1c2VkKCkpIHJldHVybjtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgIT09ICdjb21wbGV0ZScgJiYgdGhpcy50dXRvcmlhbFN0ZXAgIT09ICdub25lJykge1xuICAgICAgLy8gVHV0b3JpYWwgcGFja2V0cyBkb24ndCBleHBpcmUgd2hpbGUgcGxheWVyIHJlYWRzIGluc3RydWN0aW9uc1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuZWxhcHNlZFNpbVNlYyArPSBkdDtcblxuICAgIC8vIFRpY2sgYWN0aXZlIHBhY2tldHNcbiAgICBjb25zdCBleHBpcmVkOiBUcmFmZmljUGFja2V0W10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IHBrdCBvZiB0aGlzLnBhY2tldHMpIHtcbiAgICAgIHBrdC50aW1lUmVtYWluaW5nIC09IGR0O1xuICAgICAgaWYgKHBrdC50aW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgICAgZXhwaXJlZC5wdXNoKHBrdCk7XG4gICAgICB9XG4gICAgfVxuICAgIGZvciAoY29uc3QgcGt0IG9mIGV4cGlyZWQpIHtcbiAgICAgIHRoaXMudHJpZ2dlckJyZWFjaChwa3QpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTcGF3biB0aW1lclxuICAgIHRoaXMuc3Bhd25UaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5zcGF3blRpbWVyIDw9IDApIHtcbiAgICAgIGNvbnN0IHNoaWZ0ID0gdGhpcy5nZXRDdXJyZW50U2hpZnQoKTtcbiAgICAgIHRoaXMuc3Bhd25OZXh0U2hpZnRQYWNrZXQoKTtcbiAgICAgIHRoaXMuc3Bhd25UaW1lciA9IHNoaWZ0LnNwYXduSW50ZXJ2YWxTZWM7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCd0aWNrJyk7XG4gIH1cblxuICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZml4ZWQgPSAxIC8gMzA7XG4gICAgbGV0IHJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHNlY29uZHMpO1xuICAgIHdoaWxlIChyZW1haW5pbmcgPiAwLjAwMDEpIHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZml4ZWQsIHJlbWFpbmluZyk7XG4gICAgICB0aGlzLnN0ZXAoZHQpO1xuICAgICAgcmVtYWluaW5nIC09IGR0O1xuICAgIH1cbiAgICB0aGlzLmVtaXQoJ3N0YXRlJyk7XG4gIH1cblxuICAvLyBHZXR0ZXJzIGZvciBVSSAmIFZpc3VhbGl6ZXJcbiAgZ2V0Q3VycmVudFNoaWZ0KCkge1xuICAgIHJldHVybiBTSElGVFNbTWF0aC5taW4odGhpcy5zaGlmdEluZGV4LCBTSElGVFMubGVuZ3RoIC0gMSldO1xuICB9XG5cbiAgZ2V0UGFja2V0cygpOiBUcmFmZmljUGFja2V0W10ge1xuICAgIHJldHVybiB0aGlzLnBhY2tldHM7XG4gIH1cblxuICBnZXRBY3RpdmVQYWNrZXQoKTogVHJhZmZpY1BhY2tldCB8IG51bGwge1xuICAgIHJldHVybiB0aGlzLnBhY2tldHMuZmluZCgocCkgPT4gcC5pZCA9PT0gdGhpcy5hY3RpdmVQYWNrZXRJZCkgPz8gbnVsbDtcbiAgfVxuXG4gIGdldEluY2lkZW50cygpOiBJbmNpZGVudEVudHJ5W10ge1xuICAgIHJldHVybiB0aGlzLmluY2lkZW50cztcbiAgfVxuXG4gIGdldEFjdGl2ZVdpemFyZCgpOiBDb25jZXB0V2l6YXJkIHwgbnVsbCB7XG4gICAgcmV0dXJuIHRoaXMuYWN0aXZlV2l6YXJkO1xuICB9XG5cbiAgZ2V0VGxzV2FybmluZ1BhY2tldCgpOiBUcmFmZmljUGFja2V0IHwgbnVsbCB7XG4gICAgcmV0dXJuIHRoaXMudGxzV2FybmluZ1BhY2tldDtcbiAgfVxuXG4gIGdldFNoaWZ0Q29tcGxldGVCYW5uZXIoKSB7XG4gICAgcmV0dXJuIHRoaXMuc2hpZnRDb21wbGV0ZUJhbm5lcjtcbiAgfVxuXG4gIGdldFR1dG9yaWFsU3RlcCgpOiBUdXRvcmlhbFN0ZXAge1xuICAgIHJldHVybiB0aGlzLnR1dG9yaWFsU3RlcDtcbiAgfVxuXG4gIGdldFNuYXBzaG90KCk6IEdhbWVTbmFwc2hvdCB7XG4gICAgY29uc3Qgc2hpZnQgPSB0aGlzLmdldEN1cnJlbnRTaGlmdCgpO1xuICAgIGNvbnN0IGJhZGdlQ291bnQgPSB0aGlzLnVubG9ja2VkQmFkZ2VzLnNpemU7XG4gICAgY29uc3QgcmFuayA9XG4gICAgICBiYWRnZUNvdW50ID49IDZcbiAgICAgICAgPyAnRm9ydHJlc3MgR3JhbmRtYXN0ZXInXG4gICAgICAgIDogYmFkZ2VDb3VudCA+PSA0XG4gICAgICAgID8gJ1NlbmlvciBDeWJlciBBcmNoaXRlY3QnXG4gICAgICAgIDogYmFkZ2VDb3VudCA+PSAyXG4gICAgICAgID8gJ0JsdWUtVGVhbSBBbmFseXN0J1xuICAgICAgICA6ICdKdW5pb3IgRGVmZW5kZXInO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBpbnRlZ3JpdHk6IHRoaXMuaW50ZWdyaXR5LFxuICAgICAgbGl2ZXM6IE1hdGguY2VpbCh0aGlzLmludGVncml0eSAvIDIwKSxcbiAgICAgIHNoaWZ0OiBzaGlmdC5zaGlmdCxcbiAgICAgIHNoaWZ0UHJvZ3Jlc3M6IHRoaXMuc2hpZnRQcm9ncmVzcyxcbiAgICAgIHNoaWZ0VGFyZ2V0OiBzaGlmdC50YXJnZXREZWZlbnNlcyxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBkZWZlbmRlZENvdW50OiB0aGlzLmRlZmVuZGVkQ291bnQsXG4gICAgICBicmVhY2hlZENvdW50OiB0aGlzLmJyZWFjaGVkQ291bnQsXG4gICAgICBiYW5uZWRJcHM6IFsuLi50aGlzLmJhbm5lZElwc10sXG4gICAgICBwYXVzZWQ6IHRoaXMuaXNQYXVzZWQoKSxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICBhY3RpdmVQYWNrZXRJZDogdGhpcy5hY3RpdmVQYWNrZXRJZCxcbiAgICAgIHF1ZXVlQ291bnQ6IHRoaXMucGFja2V0cy5sZW5ndGgsXG4gICAgICB1bmxvY2tlZEJhZGdlczogQXJyYXkuZnJvbSh0aGlzLnVubG9ja2VkQmFkZ2VzKSxcbiAgICAgIGFjdGl2ZVdpemFyZElkOiB0aGlzLmFjdGl2ZVdpemFyZD8uaWQgPz8gbnVsbCxcbiAgICAgIHRsc1dhcm5pbmdPcGVuOiB0aGlzLnRsc1dhcm5pbmdQYWNrZXQgIT09IG51bGwsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgcm9sZTogJ0JsdWUtVGVhbSBBcmNoaXRlY3QnLFxuICAgICAgICByYW5rLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ2lwaGVyU2hpZWxkRW5naW5lLCBGZWVkYmFja1RvYXN0IH0gZnJvbSAnLi9nYW1lRW5naW5lJztcbmltcG9ydCB7IE9wc0F1ZGlvIH0gZnJvbSAnLi9hdWRpb01hbmFnZXInO1xuaW1wb3J0IHsgR09MRF9CQURHRVMgfSBmcm9tICcuL2RhdGEvY29udGVudCc7XG5pbXBvcnQgeyBEZWZlbnNlQWN0aW9uLCBUcmFmZmljUGFja2V0IH0gZnJvbSAnLi90eXBlcyc7XG5cbnR5cGUgTW9iaWxlVGFiID0gJ3RyYWZmaWMnIHwgJ2luc3BlY3RvcicgfCAnbG9nJztcblxuY29uc3QgREFOR0VST1VTX1BFUk1TID0gbmV3IFNldChbXG4gICdBRE1JTl9ST09UJyxcbiAgJ0VESVRfQUxMX0dSQURFUycsXG4gICdFWFBPUlRfQUxMX1VTRVJTJyxcbiAgJ0RFTEVURV9MT0dTJyxcbiAgJ0RJU0FCTEVfRklSRVdBTEwnLFxuICAnREJfRFJPUF9BTEwnLFxuXSk7XG5cbmZ1bmN0aW9uIGVzY2FwZUh0bWwoc3RyOiBzdHJpbmcpOiBzdHJpbmcge1xuICByZXR1cm4gc3RyXG4gICAgLnJlcGxhY2UoLyYvZywgJyZhbXA7JylcbiAgICAucmVwbGFjZSgvPC9nLCAnJmx0OycpXG4gICAgLnJlcGxhY2UoLz4vZywgJyZndDsnKVxuICAgIC5yZXBsYWNlKC9cIi9nLCAnJnF1b3Q7Jyk7XG59XG5cbmZ1bmN0aW9uIGhpZ2hsaWdodFBheWxvYWQocGF5bG9hZDogc3RyaW5nKTogc3RyaW5nIHtcbiAgY29uc3QgZXNjYXBlZCA9IGVzY2FwZUh0bWwocGF5bG9hZCk7XG4gIHJldHVybiBlc2NhcGVkLnJlcGxhY2UoXG4gICAgLygnP1xccypPUlxccysnPzEnPz0nPzEnP3xVTklPTlxccytTRUxFQ1R8RFJPUFxccytUQUJMRXwtLXxBTkRcXHMrMT0xfFBMQUlOVEVYVHxCUk9LRU4pL2dpLFxuICAgICc8c3BhbiBjbGFzcz1cInNxbC1kYW5nZXJcIj4kMTwvc3Bhbj4nXG4gICk7XG59XG5cbmV4cG9ydCBjbGFzcyBVaUNvbnRyb2xsZXIge1xuICBwcml2YXRlIGVuZ2luZTogQ2lwaGVyU2hpZWxkRW5naW5lO1xuICBwcml2YXRlIGF1ZGlvOiBPcHNBdWRpbztcbiAgcHJpdmF0ZSBpc1RvdWNoRGV2aWNlOiBib29sZWFuO1xuICBwcml2YXRlIG1vYmlsZVRhYjogTW9iaWxlVGFiID0gJ3RyYWZmaWMnO1xuICBwcml2YXRlIHNob3dIaW50ID0gZmFsc2U7XG4gIHByaXZhdGUgc2hvd0JhZGdlc01vZGFsID0gZmFsc2U7XG4gIHByaXZhdGUgdG9hc3RUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0UGFja2V0SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIC8vIENhY2hlZCBET00gcmVmc1xuICBwcml2YXRlIGVsVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsT3BzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZFNoaWZ0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZFByb2dyZXNzQmFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZFByb2dyZXNzVGV4dDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRJbnRlZ3JpdHlCYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSHVkSW50ZWdyaXR5VGV4dDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRTdHJlYWs6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSHVkQmFkZ2VDb3VudDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFR1dG9yaWFsQmFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRyYWZmaWNMaXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRyYWZmaWNDb3VudDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxJbnNwZWN0b3JCb2R5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEFjdGlvbkJhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxMb2dMaXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJhbm5lZExpc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTW9kYWxPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRvYXN0Q29udGFpbmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbFRyYWZmaWM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29sSW5zcGVjdG9yOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbExvZzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxNb2JpbGVUYWJzOiBIVE1MRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcihlbmdpbmU6IENpcGhlclNoaWVsZEVuZ2luZSwgYXVkaW86IE9wc0F1ZGlvKSB7XG4gICAgdGhpcy5lbmdpbmUgPSBlbmdpbmU7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuaXNUb3VjaERldmljZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcblxuICAgIHRoaXMuZWxUaXRsZSA9IHRoaXMubXVzdEdldCgnc2NyZWVuLXRpdGxlJyk7XG4gICAgdGhpcy5lbE9wcyA9IHRoaXMubXVzdEdldCgnc2NyZWVuLW9wcycpO1xuICAgIHRoaXMuZWxIdWRTaGlmdCA9IHRoaXMubXVzdEdldCgnaHVkLXNoaWZ0Jyk7XG4gICAgdGhpcy5lbEh1ZFByb2dyZXNzQmFyID0gdGhpcy5tdXN0R2V0KCdodWQtcHJvZ3Jlc3MtYmFyJyk7XG4gICAgdGhpcy5lbEh1ZFByb2dyZXNzVGV4dCA9IHRoaXMubXVzdEdldCgnaHVkLXByb2dyZXNzLXRleHQnKTtcbiAgICB0aGlzLmVsSHVkSW50ZWdyaXR5QmFyID0gdGhpcy5tdXN0R2V0KCdodWQtaW50ZWdyaXR5LWJhcicpO1xuICAgIHRoaXMuZWxIdWRJbnRlZ3JpdHlUZXh0ID0gdGhpcy5tdXN0R2V0KCdodWQtaW50ZWdyaXR5LXRleHQnKTtcbiAgICB0aGlzLmVsSHVkU2NvcmUgPSB0aGlzLm11c3RHZXQoJ2h1ZC1zY29yZScpO1xuICAgIHRoaXMuZWxIdWRTdHJlYWsgPSB0aGlzLm11c3RHZXQoJ2h1ZC1zdHJlYWsnKTtcbiAgICB0aGlzLmVsSHVkQmFkZ2VDb3VudCA9IHRoaXMubXVzdEdldCgnaHVkLWJhZGdlLWNvdW50Jyk7XG4gICAgdGhpcy5lbEJ0bk11dGUgPSB0aGlzLm11c3RHZXQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5lbFR1dG9yaWFsQmFyID0gdGhpcy5tdXN0R2V0KCd0dXRvcmlhbC1iYXInKTtcbiAgICB0aGlzLmVsVHJhZmZpY0xpc3QgPSB0aGlzLm11c3RHZXQoJ3RyYWZmaWMtbGlzdCcpO1xuICAgIHRoaXMuZWxUcmFmZmljQ291bnQgPSB0aGlzLm11c3RHZXQoJ3RyYWZmaWMtY291bnQnKTtcbiAgICB0aGlzLmVsSW5zcGVjdG9yQm9keSA9IHRoaXMubXVzdEdldCgnaW5zcGVjdG9yLWJvZHknKTtcbiAgICB0aGlzLmVsQWN0aW9uQmFyID0gdGhpcy5tdXN0R2V0KCdhY3Rpb24tYmFyJyk7XG4gICAgdGhpcy5lbExvZ0xpc3QgPSB0aGlzLm11c3RHZXQoJ2xvZy1saXN0Jyk7XG4gICAgdGhpcy5lbEJhbm5lZExpc3QgPSB0aGlzLm11c3RHZXQoJ2Jhbm5lZC1saXN0Jyk7XG4gICAgdGhpcy5lbE1vZGFsT3ZlcmxheSA9IHRoaXMubXVzdEdldCgnbW9kYWwtb3ZlcmxheScpO1xuICAgIHRoaXMuZWxUb2FzdENvbnRhaW5lciA9IHRoaXMubXVzdEdldCgndG9hc3QtY29udGFpbmVyJyk7XG4gICAgdGhpcy5lbENvbFRyYWZmaWMgPSB0aGlzLm11c3RHZXQoJ2NvbC10cmFmZmljJyk7XG4gICAgdGhpcy5lbENvbEluc3BlY3RvciA9IHRoaXMubXVzdEdldCgnY29sLWluc3BlY3RvcicpO1xuICAgIHRoaXMuZWxDb2xMb2cgPSB0aGlzLm11c3RHZXQoJ2NvbC1sb2cnKTtcbiAgICB0aGlzLmVsTW9iaWxlVGFicyA9IHRoaXMubXVzdEdldCgnbW9iaWxlLXRhYnMnKTtcblxuICAgIHRoaXMuYmluZFN0YXRpY0V2ZW50cygpO1xuICAgIHRoaXMuZW5naW5lLm9uKCdzdGF0ZScsICgpID0+IHRoaXMucmVuZGVyQWxsKCkpO1xuICAgIHRoaXMuZW5naW5lLm9uKCd0aWNrJywgKCkgPT4gdGhpcy5yZW5kZXJUaW1lcnNPbmx5KCkpO1xuICAgIHRoaXMuZW5naW5lLm9uKCd0b2FzdCcsICh0b2FzdDogRmVlZGJhY2tUb2FzdCkgPT4gdGhpcy5zaG93VG9hc3QodG9hc3QpKTtcblxuICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gIH1cblxuICBwcml2YXRlIG11c3RHZXQoaWQ6IHN0cmluZyk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICBpZiAoIWVsKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgcmVxdWlyZWQgVUkgZWxlbWVudCAjJHtpZH1gKTtcbiAgICByZXR1cm4gZWw7XG4gIH1cblxuICBwcml2YXRlIGJpbmRTdGF0aWNFdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnRXaXRoVHV0b3JpYWwgPSBhc3luYyAoc2tpcFR1dG9yaWFsOiBib29sZWFuKSA9PiB7XG4gICAgICBhd2FpdCB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLm1vYmlsZVRhYiA9ICd0cmFmZmljJztcbiAgICAgIHRoaXMuZW5naW5lLnN0YXJ0TmV3R2FtZShza2lwVHV0b3JpYWwpO1xuICAgIH07XG5cbiAgICB0aGlzLm11c3RHZXQoJ2J0bi1zdGFydCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdm9pZCBzdGFydFdpdGhUdXRvcmlhbChmYWxzZSkpO1xuICAgIHRoaXMubXVzdEdldCgnYnRuLXF1aWNrLXN0YXJ0JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB2b2lkIHN0YXJ0V2l0aFR1dG9yaWFsKHRydWUpKTtcblxuICAgIHRoaXMuZWxCdG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuZWxCdG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU09VTkQ6IE9GRicgOiAnU09VTkQ6IE9OJztcbiAgICAgIHRoaXMuZWxCdG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ211dGVkJywgbXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXN0R2V0KCdidG4tYmFkZ2VzJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zaG93QmFkZ2VzTW9kYWwgPSB0cnVlO1xuICAgICAgdGhpcy5yZW5kZXJNb2RhbHMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxNb2JpbGVUYWJzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IChlLnRhcmdldCBhcyBIVE1MRWxlbWVudCkuY2xvc2VzdDxIVE1MRWxlbWVudD4oJ1tkYXRhLXRhYl0nKTtcbiAgICAgIGlmICghYnRuKSByZXR1cm47XG4gICAgICBjb25zdCB0YWIgPSBidG4uZGF0YXNldC50YWIgYXMgTW9iaWxlVGFiO1xuICAgICAgaWYgKHRhYikge1xuICAgICAgICB0aGlzLm1vYmlsZVRhYiA9IHRhYjtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5hcHBseU1vYmlsZVRhYnMoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFRyYWZmaWMgcXVldWUgY2xpY2sgZGVsZWdhdGlvblxuICAgIHRoaXMuZWxUcmFmZmljTGlzdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBjb25zdCBjYXJkID0gKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50KS5jbG9zZXN0PEhUTUxFbGVtZW50PignW2RhdGEtcGFja2V0LWlkXScpO1xuICAgICAgaWYgKCFjYXJkKSByZXR1cm47XG4gICAgICBjb25zdCBpZCA9IGNhcmQuZGF0YXNldC5wYWNrZXRJZDtcbiAgICAgIGlmIChpZCkge1xuICAgICAgICB0aGlzLnNob3dIaW50ID0gZmFsc2U7XG4gICAgICAgIHRoaXMuZW5naW5lLnNlbGVjdFBhY2tldChpZCk7XG4gICAgICAgIGlmICh3aW5kb3cuaW5uZXJXaWR0aCA8PSA4NjApIHtcbiAgICAgICAgICB0aGlzLm1vYmlsZVRhYiA9ICdpbnNwZWN0b3InO1xuICAgICAgICAgIHRoaXMuYXBwbHlNb2JpbGVUYWJzKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIERlZmVuc2UgYWN0aW9uIHRvb2xiYXIgZGVsZWdhdGlvblxuICAgIHRoaXMuZWxBY3Rpb25CYXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50KS5jbG9zZXN0PEhUTUxFbGVtZW50PignW2RhdGEtYWN0aW9uXScpO1xuICAgICAgaWYgKCFidG4gfHwgKGJ0biBhcyBIVE1MQnV0dG9uRWxlbWVudCkuZGlzYWJsZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGFjdGlvbiA9IGJ0bi5kYXRhc2V0LmFjdGlvbiBhcyBEZWZlbnNlQWN0aW9uO1xuICAgICAgaWYgKGFjdGlvbikge1xuICAgICAgICB0aGlzLmVuZ2luZS5hcHBseVRvb2woYWN0aW9uKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEluc3BlY3RvciBkeW5hbWljIGJ1dHRvbnMgKGNsdWUgdG9nZ2xlKVxuICAgIHRoaXMuZWxJbnNwZWN0b3JCb2R5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IChlLnRhcmdldCBhcyBIVE1MRWxlbWVudCkuY2xvc2VzdDxIVE1MRWxlbWVudD4oJ1tkYXRhLXRvZ2dsZS1oaW50XScpO1xuICAgICAgaWYgKCFidG4pIHJldHVybjtcbiAgICAgIHRoaXMuc2hvd0hpbnQgPSAhdGhpcy5zaG93SGludDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnJlbmRlckluc3BlY3RvcigpO1xuICAgIH0pO1xuXG4gICAgLy8gVHV0b3JpYWwgc2tpcCBidXR0b25cbiAgICB0aGlzLmVsVHV0b3JpYWxCYXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50KS5jbG9zZXN0PEhUTUxFbGVtZW50PignW2RhdGEtc2tpcC10dXRvcmlhbF0nKTtcbiAgICAgIGlmICghYnRuKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5lbmdpbmUuc2tpcFR1dG9yaWFsTm93KCk7XG4gICAgfSk7XG5cbiAgICAvLyBNb2RhbCBhY3Rpb24gZGVsZWdhdGlvblxuICAgIHRoaXMuZWxNb2RhbE92ZXJsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gZS50YXJnZXQgYXMgSFRNTEVsZW1lbnQ7XG4gICAgICBpZiAodGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLW1vZGFsLWRpc21pc3Mtd2l6YXJkXScpKSB7XG4gICAgICAgIHRoaXMuZW5naW5lLmRpc21pc3NXaXphcmQoKTtcbiAgICAgIH0gZWxzZSBpZiAodGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLW1vZGFsLWNvbmZpcm0tdGxzXScpKSB7XG4gICAgICAgIHRoaXMuZW5naW5lLmNvbmZpcm1UbHNCbG9jaygpO1xuICAgICAgfSBlbHNlIGlmICh0YXJnZXQuY2xvc2VzdCgnW2RhdGEtbW9kYWwtY2FuY2VsLXRsc10nKSkge1xuICAgICAgICB0aGlzLmVuZ2luZS5jYW5jZWxUbHNXYXJuaW5nKCk7XG4gICAgICB9IGVsc2UgaWYgKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1tb2RhbC1uZXh0LXNoaWZ0XScpKSB7XG4gICAgICAgIHRoaXMuZW5naW5lLmNvbnRpbnVlTmV4dFNoaWZ0KCk7XG4gICAgICB9IGVsc2UgaWYgKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1tb2RhbC1jbG9zZS1iYWRnZXNdJykpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5zaG93QmFkZ2VzTW9kYWwgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5yZW5kZXJNb2RhbHMoKTtcbiAgICAgIH0gZWxzZSBpZiAodGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLW1vZGFsLXJlc3RhcnRdJykpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5lbmdpbmUuc3RhcnROZXdHYW1lKHRydWUpO1xuICAgICAgfSBlbHNlIGlmICh0YXJnZXQuY2xvc2VzdCgnW2RhdGEtbW9kYWwtcmVzdGFydC10dXRvcmlhbF0nKSkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmVuZ2luZS5zdGFydE5ld0dhbWUoZmFsc2UpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzICgxLTUgZm9yIGRlZmVuc2UgdG9vbHMsIEVudGVyL1NwYWNlIGZvciBtb2RhbHMpXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgY29uc3Qgc25hcCA9IHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCk7XG4gICAgICBpZiAoc25hcC5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBpZiAodGhpcy5lbmdpbmUuZ2V0QWN0aXZlV2l6YXJkKCkpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5lbmdpbmUuZGlzbWlzc1dpemFyZCgpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5lbmdpbmUuZ2V0VGxzV2FybmluZ1BhY2tldCgpKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuZW5naW5lLmNvbmZpcm1UbHNCbG9jaygpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5lbmdpbmUuZ2V0U2hpZnRDb21wbGV0ZUJhbm5lcigpKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuZW5naW5lLmNvbnRpbnVlTmV4dFNoaWZ0KCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmVuZ2luZS5pc1BhdXNlZCgpKSByZXR1cm47XG4gICAgICBjb25zdCBrZXlNYXA6IFJlY29yZDxzdHJpbmcsIERlZmVuc2VBY3Rpb24+ID0ge1xuICAgICAgICAnMSc6ICdhcHByb3ZlJyxcbiAgICAgICAgJzInOiAnc2FuaXRpemUnLFxuICAgICAgICAnMyc6ICd2ZXJpZnlfdGxzJyxcbiAgICAgICAgJzQnOiAnYmFuaGFtbWVyJyxcbiAgICAgICAgJzUnOiAnbGVhc3RfcHJpdicsXG4gICAgICB9O1xuICAgICAgY29uc3QgYWN0ID0ga2V5TWFwW2Uua2V5XTtcbiAgICAgIGlmIChhY3QpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmVuZ2luZS5hcHBseVRvb2woYWN0KTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlNb2JpbGVUYWJzKCk6IHZvaWQge1xuICAgIHRoaXMuZWxDb2xUcmFmZmljLmNsYXNzTGlzdC50b2dnbGUoJ21vYi1hY3RpdmUnLCB0aGlzLm1vYmlsZVRhYiA9PT0gJ3RyYWZmaWMnKTtcbiAgICB0aGlzLmVsQ29sSW5zcGVjdG9yLmNsYXNzTGlzdC50b2dnbGUoJ21vYi1hY3RpdmUnLCB0aGlzLm1vYmlsZVRhYiA9PT0gJ2luc3BlY3RvcicpO1xuICAgIHRoaXMuZWxDb2xMb2cuY2xhc3NMaXN0LnRvZ2dsZSgnbW9iLWFjdGl2ZScsIHRoaXMubW9iaWxlVGFiID09PSAnbG9nJyk7XG5cbiAgICBjb25zdCB0YWJzID0gdGhpcy5lbE1vYmlsZVRhYnMucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJ1tkYXRhLXRhYl0nKTtcbiAgICB0YWJzLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGJ0bi5kYXRhc2V0LnRhYiA9PT0gdGhpcy5tb2JpbGVUYWIpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJBbGwoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCk7XG4gICAgY29uc3QgaXNUaXRsZSA9IHNuYXAuc2NyZWVuID09PSAndGl0bGUnO1xuXG4gICAgdGhpcy5lbFRpdGxlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1RpdGxlKTtcbiAgICB0aGlzLmVsT3BzLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzVGl0bGUpO1xuXG4gICAgY29uc3QgaGlnaEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWhpZ2hzY29yZScpO1xuICAgIGlmIChoaWdoRWwpIHtcbiAgICAgIGhpZ2hFbC50ZXh0Q29udGVudCA9XG4gICAgICAgIHNuYXAuaGlnaFNjb3JlID4gMFxuICAgICAgICAgID8gYEJlc3QgU2NvcmU6ICR7c25hcC5oaWdoU2NvcmV9IFx1MjAyMiBCYWRnZXM6ICR7c25hcC51bmxvY2tlZEJhZGdlcy5sZW5ndGh9LyR7R09MRF9CQURHRVMubGVuZ3RofWBcbiAgICAgICAgICA6ICdLLTEyIEludGVyYWN0aXZlIEN5YmVyc2VjdXJpdHkgT3BzIFNpbXVsYXRpb24nO1xuICAgIH1cblxuICAgIGlmIChpc1RpdGxlKSB7XG4gICAgICB0aGlzLmVsTW9kYWxPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbE1vZGFsT3ZlcmxheS5pbm5lckhUTUwgPSAnJztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBSZXNldCBoaW50IHdoZW4gc2VsZWN0ZWQgcGFja2V0IGNoYW5nZXNcbiAgICBpZiAoc25hcC5hY3RpdmVQYWNrZXRJZCAhPT0gdGhpcy5sYXN0UGFja2V0SWQpIHtcbiAgICAgIHRoaXMubGFzdFBhY2tldElkID0gc25hcC5hY3RpdmVQYWNrZXRJZDtcbiAgICAgIHRoaXMuc2hvd0hpbnQgPSBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICAgIHRoaXMucmVuZGVyVHV0b3JpYWxCYXIoKTtcbiAgICB0aGlzLnJlbmRlclRyYWZmaWNRdWV1ZSgpO1xuICAgIHRoaXMucmVuZGVySW5zcGVjdG9yKCk7XG4gICAgdGhpcy5yZW5kZXJBY3Rpb25CYXIoKTtcbiAgICB0aGlzLnJlbmRlckluY2lkZW50TG9nKCk7XG4gICAgdGhpcy5yZW5kZXJNb2RhbHMoKTtcbiAgICB0aGlzLmFwcGx5TW9iaWxlVGFicygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJIdWQoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCk7XG4gICAgY29uc3Qgc2hpZnQgPSB0aGlzLmVuZ2luZS5nZXRDdXJyZW50U2hpZnQoKTtcblxuICAgIHRoaXMuZWxIdWRTaGlmdC50ZXh0Q29udGVudCA9IGBTSElGVCAke3NoaWZ0LnNoaWZ0fS81YDtcbiAgICBjb25zdCBwcm9nUGN0ID0gTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKChzbmFwLnNoaWZ0UHJvZ3Jlc3MgLyBNYXRoLm1heCgxLCBzbmFwLnNoaWZ0VGFyZ2V0KSkgKiAxMDApKTtcbiAgICB0aGlzLmVsSHVkUHJvZ3Jlc3NCYXIuc3R5bGUud2lkdGggPSBgJHtwcm9nUGN0fSVgO1xuICAgIHRoaXMuZWxIdWRQcm9ncmVzc1RleHQudGV4dENvbnRlbnQgPSBgJHtzbmFwLnNoaWZ0UHJvZ3Jlc3N9LyR7c25hcC5zaGlmdFRhcmdldH1gO1xuXG4gICAgdGhpcy5lbEh1ZEludGVncml0eUJhci5zdHlsZS53aWR0aCA9IGAke3NuYXAuaW50ZWdyaXR5fSVgO1xuICAgIHRoaXMuZWxIdWRJbnRlZ3JpdHlCYXIuY2xhc3NOYW1lID1cbiAgICAgICdtZXRlci1maWxsICcgK1xuICAgICAgKHNuYXAuaW50ZWdyaXR5ID4gNTUgPyAnbWV0ZXItZ29vZCcgOiBzbmFwLmludGVncml0eSA+IDI1ID8gJ21ldGVyLXdhcm4nIDogJ21ldGVyLWNyaXQnKTtcbiAgICB0aGlzLmVsSHVkSW50ZWdyaXR5VGV4dC50ZXh0Q29udGVudCA9IGAke3NuYXAuaW50ZWdyaXR5fSVgO1xuXG4gICAgdGhpcy5lbEh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuc2NvcmUpO1xuICAgIHRoaXMuZWxIdWRTdHJlYWsudGV4dENvbnRlbnQgPSBzbmFwLnN0cmVhayA+IDEgPyBgeCR7c25hcC5zdHJlYWt9YCA6ICcwJztcbiAgICB0aGlzLmVsSHVkQmFkZ2VDb3VudC50ZXh0Q29udGVudCA9IGAke3NuYXAudW5sb2NrZWRCYWRnZXMubGVuZ3RofS8ke0dPTERfQkFER0VTLmxlbmd0aH1gO1xuXG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmVsQnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NPVU5EOiBPRkYnIDogJ1NPVU5EOiBPTic7XG4gICAgdGhpcy5lbEJ0bk11dGUuY2xhc3NMaXN0LnRvZ2dsZSgnbXV0ZWQnLCBtdXRlZCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclR1dG9yaWFsQmFyKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXAgPSB0aGlzLmVuZ2luZS5nZXRUdXRvcmlhbFN0ZXAoKTtcbiAgICBpZiAoc3RlcCA9PT0gJ25vbmUnIHx8IHN0ZXAgPT09ICdjb21wbGV0ZScpIHtcbiAgICAgIHRoaXMuZWxUdXRvcmlhbEJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5lbFR1dG9yaWFsQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgY29uc3QgbWVzc2FnZXM6IFJlY29yZDxzdHJpbmcsIHsgYmFkZ2U6IHN0cmluZzsgdGV4dDogc3RyaW5nIH0+ID0ge1xuICAgICAgaW5zcGVjdF9zYWZlOiB7XG4gICAgICAgIGJhZGdlOiAnVFVUT1JJQUwgMS80JyxcbiAgICAgICAgdGV4dDogdGhpcy5pc1RvdWNoRGV2aWNlXG4gICAgICAgICAgPyAnVGFwIE1heWEgQ2hlblx1MjAxOXMgU3R1ZGVudCBQb3J0YWwgTG9naW4gaW4gdGhlIFRyYWZmaWMgUXVldWUgdG8gaW5zcGVjdCBpdC4nXG4gICAgICAgICAgOiAnQ2xpY2sgTWF5YSBDaGVuXHUyMDE5cyBTdHVkZW50IFBvcnRhbCBMb2dpbiBpbiB0aGUgVHJhZmZpYyBRdWV1ZSBvbiB0aGUgbGVmdCB0byBpbnNwZWN0IGl0LicsXG4gICAgICB9LFxuICAgICAgYXBwcm92ZV9zYWZlOiB7XG4gICAgICAgIGJhZGdlOiAnVFVUT1JJQUwgMi80JyxcbiAgICAgICAgdGV4dDogJ0hlciBxdWVyeSBpcyBjbGVhbiBhbmQgaGVyIFRMUyBjZXJ0aWZpY2F0ZSBpcyB0cnVzdGVkISBDbGljayBBUFBST1ZFIFNBRkUgYmVsb3cgdG8gbGV0IGhlciBzaWduIGluLicsXG4gICAgICB9LFxuICAgICAgaW5zcGVjdF9zcWxpOiB7XG4gICAgICAgIGJhZGdlOiAnVFVUT1JJQUwgMy80JyxcbiAgICAgICAgdGV4dDogJ0Egc3VzcGljaW91cyBsb2dpbiBxdWVyeSBhcnJpdmVkISBDbGljayBpdCBpbiB0aGUgVHJhZmZpYyBRdWV1ZSB0byBpbnNwZWN0IGl0cyBTUUwgcGF5bG9hZC4nLFxuICAgICAgfSxcbiAgICAgIHNhbml0aXplX3NxbGk6IHtcbiAgICAgICAgYmFkZ2U6ICdUVVRPUklBTCA0LzQnLFxuICAgICAgICB0ZXh0OiBcIkxvb2sgYXQgJyBPUiAnMSc9JzEnIC0tIGluIHRoZSBxdWVyeSBib3ghIENsaWNrIElOUFVUIFNBTklUSVpFUiB0byBwYXRjaCB0aGUgU1FMIEluamVjdGlvbiFcIixcbiAgICAgIH0sXG4gICAgfTtcblxuICAgIGNvbnN0IGluZm8gPSBtZXNzYWdlc1tzdGVwXSA/PyB7IGJhZGdlOiAnVFVUT1JJQUwnLCB0ZXh0OiAnSW5zcGVjdCB0cmFmZmljIGFuZCBkZWZlbmQgdGhlIHBvcnRhbCEnIH07XG4gICAgdGhpcy5lbFR1dG9yaWFsQmFyLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ0dXQtbGVmdFwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInR1dC1waWxsXCI+JHtpbmZvLmJhZGdlfTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJ0dXQtdGV4dFwiPiR7aW5mby50ZXh0fTwvc3Bhbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1naG9zdCBidG4teHNcIiBkYXRhLXNraXAtdHV0b3JpYWw9XCIxXCI+U2tpcCBUdXRvcmlhbDwvYnV0dG9uPlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRyYWZmaWNRdWV1ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBwYWNrZXRzID0gdGhpcy5lbmdpbmUuZ2V0UGFja2V0cygpO1xuICAgIGNvbnN0IGFjdGl2ZUlkID0gdGhpcy5lbmdpbmUuZ2V0U25hcHNob3QoKS5hY3RpdmVQYWNrZXRJZDtcbiAgICBjb25zdCB0dXRTdGVwID0gdGhpcy5lbmdpbmUuZ2V0VHV0b3JpYWxTdGVwKCk7XG5cbiAgICB0aGlzLmVsVHJhZmZpY0NvdW50LnRleHRDb250ZW50ID0gU3RyaW5nKHBhY2tldHMubGVuZ3RoKTtcblxuICAgIGlmIChwYWNrZXRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy5lbFRyYWZmaWNMaXN0LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImVtcHR5LXN0YXRlXCI+XG4gICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9zaGllbGRfZm9ydHJlc3MucG5nXCIgYWx0PVwiU2hpZWxkXCIgY2xhc3M9XCJlbXB0eS1pY29uXCIgLz5cbiAgICAgICAgICA8cD5TY2FubmluZyBPYWtyaWRnZSBBY2FkZW15IG5ldHdvcmsgbGFuZXNcdTIwMjY8L3A+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmVsVHJhZmZpY0xpc3QuaW5uZXJIVE1MID0gcGFja2V0c1xuICAgICAgLm1hcCgocGt0KSA9PiB7XG4gICAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBwa3QuaWQgPT09IGFjdGl2ZUlkO1xuICAgICAgICBjb25zdCBwY3QgPSBwa3QuaXNUdXRvcmlhbFxuICAgICAgICAgID8gMTAwXG4gICAgICAgICAgOiBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoKHBrdC50aW1lUmVtYWluaW5nIC8gcGt0Lm1heFRpbWUpICogMTAwKSkpO1xuICAgICAgICBjb25zdCBpc1VyZ2VudCA9ICFwa3QuaXNUdXRvcmlhbCAmJiBwa3QudGltZVJlbWFpbmluZyA8IDc7XG4gICAgICAgIGNvbnN0IGlzVHV0UHVsc2UgPVxuICAgICAgICAgICh0dXRTdGVwID09PSAnaW5zcGVjdF9zYWZlJyAmJiBwa3QudGhyZWF0VHlwZSA9PT0gJ3NhZmUnKSB8fFxuICAgICAgICAgICh0dXRTdGVwID09PSAnaW5zcGVjdF9zcWxpJyAmJiBwa3QudGhyZWF0VHlwZSA9PT0gJ3NxbGknKTtcblxuICAgICAgICBsZXQgaWNvbkh0bWwgPSBgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9zaGllbGRfZm9ydHJlc3MucG5nXCIgYWx0PVwiUmVxdWVzdFwiIGNsYXNzPVwicGt0LWljb25cIiAvPmA7XG4gICAgICAgIGxldCBhbGVydENsYXNzID0gJyc7XG4gICAgICAgIGlmIChwa3QudGhyZWF0VHlwZSA9PT0gJ21pdG0nKSB7XG4gICAgICAgICAgaWNvbkh0bWwgPSBgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9jcmFja2VkX3BhZGxvY2sucG5nXCIgYWx0PVwiQ3JhY2tlZCBQYWRsb2NrXCIgY2xhc3M9XCJwa3QtaWNvbiBwdWxzZS1hbWJlclwiIC8+YDtcbiAgICAgICAgICBhbGVydENsYXNzID0gJ3BrdC1taXRtJztcbiAgICAgICAgfSBlbHNlIGlmIChwa3QudGhyZWF0VHlwZSA9PT0gJ2JydXRlZm9yY2UnKSB7XG4gICAgICAgICAgaWNvbkh0bWwgPSBgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy93YXJuaW5nX2JlYWNvbi5wbmdcIiBhbHQ9XCJXYXJuaW5nIEJlYWNvblwiIGNsYXNzPVwicGt0LWljb24gZmxhc2gtcmVkXCIgLz5gO1xuICAgICAgICAgIGFsZXJ0Q2xhc3MgPSAncGt0LWJydXRlJztcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBhY2tldC1jYXJkICR7aXNTZWxlY3RlZCA/ICdzZWxlY3RlZCcgOiAnJ30gJHthbGVydENsYXNzfSAke2lzVHV0UHVsc2UgPyAndHV0LWhpZ2hsaWdodCcgOiAnJ31cIiBkYXRhLXBhY2tldC1pZD1cIiR7cGt0LmlkfVwiIHR5cGU9XCJidXR0b25cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwa3QtdG9wXCI+XG4gICAgICAgICAgICAgICR7aWNvbkh0bWx9XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwa3QtbWV0YVwiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwa3QtdGl0bGVcIj4ke2VzY2FwZUh0bWwocGt0LmxhYmVsKX08L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGt0LXN1YlwiPiR7ZXNjYXBlSHRtbChwa3QuZW5kcG9pbnQpfSBcdTIwMjIgPHNwYW4gY2xhc3M9XCJtb25vXCI+JHtlc2NhcGVIdG1sKHBrdC5vcmlnaW5JcCl9PC9zcGFuPjwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwa3QtbWV0aG9kIG1ldGhvZC0ke3BrdC5tZXRob2QudG9Mb3dlckNhc2UoKX1cIj4ke3BrdC5tZXRob2R9PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGt0LXRhZ3NcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtaW5pLXRhZ1wiPiR7ZXNjYXBlSHRtbChwa3Quc2VuZGVyTmFtZSl9PC9zcGFuPlxuICAgICAgICAgICAgICAkeyFwa3QuY2VydC50cnVzdGVkID8gJzxzcGFuIGNsYXNzPVwibWluaS10YWcgdGFnLWRhbmdlclwiPkNSQUNLRUQgVExTPC9zcGFuPicgOiAnJ31cbiAgICAgICAgICAgICAgJHtwa3QudGhyZWF0VHlwZSA9PT0gJ2JydXRlZm9yY2UnID8gJzxzcGFuIGNsYXNzPVwibWluaS10YWcgdGFnLWZsYXNoXCI+QUJOT1JNQUwgUkFURTwvc3Bhbj4nIDogJyd9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwa3QtdGltZXItdHJhY2tcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBrdC10aW1lci1maWxsICR7aXNVcmdlbnQgPyAndXJnZW50JyA6ICcnfVwiIGRhdGEtdGltZXItZm9yPVwiJHtwa3QuaWR9XCIgc3R5bGU9XCJ3aWR0aDoke3BjdH0lXCI+PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgYDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpbWVyc09ubHkoKTogdm9pZCB7XG4gICAgY29uc3QgcGFja2V0cyA9IHRoaXMuZW5naW5lLmdldFBhY2tldHMoKTtcbiAgICBmb3IgKGNvbnN0IHBrdCBvZiBwYWNrZXRzKSB7XG4gICAgICBpZiAocGt0LmlzVHV0b3JpYWwpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYmFyID0gdGhpcy5lbFRyYWZmaWNMaXN0LnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGBbZGF0YS10aW1lci1mb3I9XCIke3BrdC5pZH1cIl1gKTtcbiAgICAgIGlmIChiYXIpIHtcbiAgICAgICAgY29uc3QgcGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCAocGt0LnRpbWVSZW1haW5pbmcgLyBwa3QubWF4VGltZSkgKiAxMDApKTtcbiAgICAgICAgYmFyLnN0eWxlLndpZHRoID0gYCR7cGN0LnRvRml4ZWQoMSl9JWA7XG4gICAgICAgIGJhci5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCBwa3QudGltZVJlbWFpbmluZyA8IDcpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySW5zcGVjdG9yKCk6IHZvaWQge1xuICAgIGNvbnN0IHBrdCA9IHRoaXMuZW5naW5lLmdldEFjdGl2ZVBhY2tldCgpO1xuICAgIGlmICghcGt0KSB7XG4gICAgICB0aGlzLmVsSW5zcGVjdG9yQm9keS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJpbnNwZWN0b3ItZW1wdHlcIj5cbiAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL3NoaWVsZF9mb3J0cmVzcy5wbmdcIiBhbHQ9XCJGb3J0cmVzc1wiIGNsYXNzPVwiaW5zcGVjdG9yLWVtcHR5LWltZ1wiIC8+XG4gICAgICAgICAgPGgzPkV2aWRlbmNlIERlc2sgUmVhZHk8L2gzPlxuICAgICAgICAgIDxwPiR7dGhpcy5pc1RvdWNoRGV2aWNlID8gJ1RhcCcgOiAnQ2xpY2snfSBhbnkgaW5jb21pbmcgbmV0d29yayByZXF1ZXN0IGluIHRoZSBUcmFmZmljIFF1ZXVlIHRvIGluc3BlY3QgaXRzIFNRTCBxdWVyeSwgVExTIGNlcnRpZmljYXRlIGNoYWluLCBsb2dpbiByYXRlLCBhbmQgcGVybWlzc2lvbnMuPC9wPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgaXNCcnV0ZSA9IHBrdC50aHJlYXRUeXBlID09PSAnYnJ1dGVmb3JjZSc7XG4gICAgY29uc3QgaXNNaXRtID0gIXBrdC5jZXJ0LnRydXN0ZWQ7XG5cbiAgICBjb25zdCBwZXJtc0h0bWwgPSBwa3QucGVybWlzc2lvbnNcbiAgICAgIC5tYXAoKHBlcm0pID0+IHtcbiAgICAgICAgY29uc3QgYmFkID0gREFOR0VST1VTX1BFUk1TLmhhcyhwZXJtKTtcbiAgICAgICAgcmV0dXJuIGA8c3BhbiBjbGFzcz1cInBlcm0tY2hpcCAke2JhZCA/ICdwZXJtLWRhbmdlcicgOiAncGVybS1zYWZlJ31cIj4ke2VzY2FwZUh0bWwocGVybSl9PC9zcGFuPmA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgdGhpcy5lbEluc3BlY3RvckJvZHkuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImluc3AtaGVhZGVyXCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImluc3AtdGl0bGUtcm93XCI+XG4gICAgICAgICAgICA8aDM+JHtlc2NhcGVIdG1sKHBrdC5sYWJlbCl9PC9oMz5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGt0LW1ldGhvZCBtZXRob2QtJHtwa3QubWV0aG9kLnRvTG93ZXJDYXNlKCl9XCI+JHtwa3QubWV0aG9kfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaW5zcC1zdWJcIj5cbiAgICAgICAgICAgIFNlbmRlcjogPHN0cm9uZz4ke2VzY2FwZUh0bWwocGt0LnNlbmRlck5hbWUpfTwvc3Ryb25nPiAoJHtlc2NhcGVIdG1sKHBrdC5zZW5kZXJSb2xlKX0pXG4gICAgICAgICAgICBcdTIwMjIgT3JpZ2luIElQOiA8c3BhbiBjbGFzcz1cIm1vbm8gY3lhblwiPiR7ZXNjYXBlSHRtbChwa3Qub3JpZ2luSXApfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tY2x1ZVwiIGRhdGEtdG9nZ2xlLWhpbnQ9XCIxXCIgdHlwZT1cImJ1dHRvblwiPlxuICAgICAgICAgICR7dGhpcy5zaG93SGludCA/ICdIaWRlIENsdWUnIDogJ1N0ZXAtYnktU3RlcCBDbHVlJ31cbiAgICAgICAgPC9idXR0b24+XG4gICAgICA8L2Rpdj5cblxuICAgICAgJHtcbiAgICAgICAgdGhpcy5zaG93SGludFxuICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJjbHVlLWJveFwiPjxzdHJvbmc+QW5hbHlzdCBUaXA6PC9zdHJvbmc+ICR7ZXNjYXBlSHRtbChwa3QuY2x1ZUhpbnQpfTwvZGl2PmBcbiAgICAgICAgICA6ICcnXG4gICAgICB9XG5cbiAgICAgICR7XG4gICAgICAgIGlzQnJ1dGVcbiAgICAgICAgICA/IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImFsZXJ0LXN0cmlwIGFsZXJ0LWJydXRlXCI+XG4gICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy93YXJuaW5nX2JlYWNvbi5wbmdcIiBhbHQ9XCJGbGFzaGluZyBXYXJuaW5nIExpZ2h0XCIgY2xhc3M9XCJzdHJpcC1pY29uIGZsYXNoLXJlZFwiIC8+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxzdHJvbmc+QUJOT1JNQUwgTE9HSU4gU1BJS0UgREVURUNURUQhPC9zdHJvbmc+XG4gICAgICAgICAgICA8ZGl2PlJhdGU6IDxzcGFuIGNsYXNzPVwibW9ub1wiPiR7ZXNjYXBlSHRtbChwa3QucmVxdWVzdFJhdGUpfTwvc3Bhbj4gXHUyMDIyICR7ZXNjYXBlSHRtbChwa3QucGFzc3dvcmRTdGF0dXMgPz8gJycpfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGBcbiAgICAgICAgICA6ICcnXG4gICAgICB9XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJldmlkZW5jZS1ncmlkXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJldi1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImV2LWxhYmVsXCI+UVVFUlkgLyBQQVlMT0FEIElOU1BFQ1RJT048L2Rpdj5cbiAgICAgICAgICA8cHJlIGNsYXNzPVwiY29kZS1ib3hcIj4ke2hpZ2hsaWdodFBheWxvYWQocGt0LnBheWxvYWQpfTwvcHJlPlxuICAgICAgICAgICR7XG4gICAgICAgICAgICBwa3Quc2FuaXRpemVkUHJldmlld1xuICAgICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiZXYtZm9vdFwiPlBhcmFtZXRlcml6ZWQgUGF0Y2ggUHJldmlldzogPHNwYW4gY2xhc3M9XCJtb25vIGdvb2QtdGV4dFwiPiR7ZXNjYXBlSHRtbChwa3Quc2FuaXRpemVkUHJldmlldyl9PC9zcGFuPjwvZGl2PmBcbiAgICAgICAgICAgICAgOiBgPGRpdiBjbGFzcz1cImV2LWZvb3RcIj5FbmRwb2ludDogPHNwYW4gY2xhc3M9XCJtb25vXCI+JHtlc2NhcGVIdG1sKHBrdC5lbmRwb2ludCl9PC9zcGFuPiBcdTIwMjIgUmF0ZTogPHNwYW4gY2xhc3M9XCJtb25vXCI+JHtlc2NhcGVIdG1sKHBrdC5yZXF1ZXN0UmF0ZSl9PC9zcGFuPjwvZGl2PmBcbiAgICAgICAgICB9XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJldi1jYXJkICR7aXNNaXRtID8gJ2V2LWNhcmQtZGFuZ2VyJyA6ICcnfVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJldi1sYWJlbFwiPlRMUyAvIEhUVFBTIENFUlRJRklDQVRFIENIQUlOPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNlcnQtcm93XCI+XG4gICAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzLyR7aXNNaXRtID8gJ2NyYWNrZWRfcGFkbG9jay5wbmcnIDogJ3NoaWVsZF9mb3J0cmVzcy5wbmcnfVwiIGFsdD1cIlRMUyBTdGF0dXNcIiBjbGFzcz1cImNlcnQtaWNvbiAke2lzTWl0bSA/ICdwdWxzZS1hbWJlcicgOiAnJ31cIiAvPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNlcnQtbWV0YVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2VydC1zdGF0dXMgJHtpc01pdG0gPyAnYmFkLXRleHQnIDogJ2dvb2QtdGV4dCd9XCI+XG4gICAgICAgICAgICAgICAgJHtpc01pdG0gPyAnVU5UUlVTVEVEIC8gQ1JBQ0tFRCBQQURMT0NLJyA6ICdUUlVTVEVEIFBVQkxJQy1LRVkgQ0hBSU4nfVxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNlcnQtbGluZVwiPkRvbWFpbjogPHNwYW4gY2xhc3M9XCJtb25vXCI+JHtlc2NhcGVIdG1sKHBrdC5jZXJ0LnN1YmplY3QpfTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNlcnQtbGluZVwiPklzc3VlcjogPHNwYW4gY2xhc3M9XCJtb25vXCI+JHtlc2NhcGVIdG1sKHBrdC5jZXJ0Lmlzc3Vlcil9PC9zcGFuPjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2VydC1saW5lXCI+RXhwaXJlczogPHNwYW4gY2xhc3M9XCJtb25vXCI+JHtlc2NhcGVIdG1sKHBrdC5jZXJ0LnZhbGlkVW50aWwpfTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiZXYtY2FyZCBldi1jYXJkLXdpZGVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZXYtbGFiZWxcIj5QRVJNSVNTSU9OUyAmYW1wOyBQQVNTV09SRCBIQVNIIFNUQVRVUzwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwZXJtLWxpc3RcIj4ke3Blcm1zSHRtbH08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZXYtZm9vdFwiPkF1dGggU2VjdXJpdHk6IDxzcGFuIGNsYXNzPVwibW9ub1wiPiR7ZXNjYXBlSHRtbChwa3QucGFzc3dvcmRTdGF0dXMgPz8gJ1N0YW5kYXJkIFNlc3Npb24nKX08L3NwYW4+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQWN0aW9uQmFyKCk6IHZvaWQge1xuICAgIGNvbnN0IHBrdCA9IHRoaXMuZW5naW5lLmdldEFjdGl2ZVBhY2tldCgpO1xuICAgIGNvbnN0IGRpc2FibGVkID0gIXBrdCB8fCB0aGlzLmVuZ2luZS5pc1BhdXNlZCgpO1xuICAgIGNvbnN0IHR1dFN0ZXAgPSB0aGlzLmVuZ2luZS5nZXRUdXRvcmlhbFN0ZXAoKTtcblxuICAgIGNvbnN0IGFjdGlvbnM6IEFycmF5PHtcbiAgICAgIGlkOiBEZWZlbnNlQWN0aW9uO1xuICAgICAgbGFiZWw6IHN0cmluZztcbiAgICAgIHN1Yjogc3RyaW5nO1xuICAgICAga2V5OiBzdHJpbmc7XG4gICAgICBjbHM6IHN0cmluZztcbiAgICAgIGljb24/OiBzdHJpbmc7XG4gICAgfT4gPSBbXG4gICAgICB7IGlkOiAnYXBwcm92ZScsIGxhYmVsOiAnQVBQUk9WRSBTQUZFJywgc3ViOiAnQWxsb3cgY2xlYW4gdXNlcicsIGtleTogJzEnLCBjbHM6ICdhY3Qtc2FmZScgfSxcbiAgICAgIHsgaWQ6ICdzYW5pdGl6ZScsIGxhYmVsOiAnSU5QVVQgU0FOSVRJWkVSJywgc3ViOiAnUGF0Y2ggU1FMaSBxdWVyeScsIGtleTogJzInLCBjbHM6ICdhY3QtY3lhbicgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd2ZXJpZnlfdGxzJyxcbiAgICAgICAgbGFiZWw6ICdUTFMgVkVSSUZJRVInLFxuICAgICAgICBzdWI6ICdCbG9jayBjcmFja2VkIHBhZGxvY2snLFxuICAgICAgICBrZXk6ICczJyxcbiAgICAgICAgY2xzOiAnYWN0LWFtYmVyJyxcbiAgICAgICAgaWNvbjogJ2Fzc2V0cy9zcHJpdGVzL2NyYWNrZWRfcGFkbG9jay5wbmcnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiYW5oYW1tZXInLFxuICAgICAgICBsYWJlbDogJ1NBTFQgKyBCQU5IQU1NRVInLFxuICAgICAgICBzdWI6ICdIYXNoICYgYmFuIElQIGZsb29kJyxcbiAgICAgICAga2V5OiAnNCcsXG4gICAgICAgIGNsczogJ2FjdC1yZWQnLFxuICAgICAgICBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvaXBfYmFuaGFtbWVyLnBuZycsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ2xlYXN0X3ByaXYnLCBsYWJlbDogJ0xFQVNUIFBSSVZJTEVHRScsIHN1YjogJ0xvY2sgZXhjZXNzIHJvbGVzJywga2V5OiAnNScsIGNsczogJ2FjdC1pbmRpZ28nIH0sXG4gICAgXTtcblxuICAgIHRoaXMuZWxBY3Rpb25CYXIuaW5uZXJIVE1MID0gYWN0aW9uc1xuICAgICAgLm1hcCgoYSkgPT4ge1xuICAgICAgICBjb25zdCBoaWdobGlnaHQgPVxuICAgICAgICAgICh0dXRTdGVwID09PSAnYXBwcm92ZV9zYWZlJyAmJiBhLmlkID09PSAnYXBwcm92ZScpIHx8XG4gICAgICAgICAgKHR1dFN0ZXAgPT09ICdzYW5pdGl6ZV9zcWxpJyAmJiBhLmlkID09PSAnc2FuaXRpemUnKTtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8YnV0dG9uXG4gICAgICAgICAgICBjbGFzcz1cImFjdGlvbi1idG4gJHthLmNsc30gJHtoaWdobGlnaHQgPyAndHV0LWhpZ2hsaWdodCcgOiAnJ31cIlxuICAgICAgICAgICAgZGF0YS1hY3Rpb249XCIke2EuaWR9XCJcbiAgICAgICAgICAgIHR5cGU9XCJidXR0b25cIlxuICAgICAgICAgICAgJHtkaXNhYmxlZCA/ICdkaXNhYmxlZCcgOiAnJ31cbiAgICAgICAgICA+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYWN0LXRvcFwiPlxuICAgICAgICAgICAgICAke2EuaWNvbiA/IGA8aW1nIHNyYz1cIiR7YS5pY29ufVwiIGFsdD1cIlwiIGNsYXNzPVwiYWN0LWljb25cIiAvPmAgOiAnJ31cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJhY3QtdGl0bGVcIj4ke2EubGFiZWx9PC9zcGFuPlxuICAgICAgICAgICAgICAkeyF0aGlzLmlzVG91Y2hEZXZpY2UgPyBgPHNwYW4gY2xhc3M9XCJrYmRcIj4ke2Eua2V5fTwvc3Bhbj5gIDogJyd9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhY3Qtc3ViXCI+JHthLnN1Yn08L2Rpdj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgYDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckluY2lkZW50TG9nKCk6IHZvaWQge1xuICAgIGNvbnN0IGluY2lkZW50cyA9IHRoaXMuZW5naW5lLmdldEluY2lkZW50cygpO1xuICAgIGNvbnN0IGJhbm5lZCA9IHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCkuYmFubmVkSXBzO1xuXG4gICAgaWYgKGJhbm5lZC5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLmVsQmFubmVkTGlzdC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJiYW5uZWQtdGl0bGVcIj5CQU5ORUQgSVBzICgke2Jhbm5lZC5sZW5ndGh9KTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYmFubmVkLWNoaXBzXCI+XG4gICAgICAgICAgJHtiYW5uZWQuc2xpY2UoMCwgNikubWFwKChpcCkgPT4gYDxzcGFuIGNsYXNzPVwiYmFubmVkLWNoaXAgbW9ub1wiPiR7ZXNjYXBlSHRtbChpcCl9PC9zcGFuPmApLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxCYW5uZWRMaXN0LmlubmVySFRNTCA9IGA8ZGl2IGNsYXNzPVwiYmFubmVkLWVtcHR5XCI+Tm8gSVBzIGJhbm5lZCB5ZXQgXHUyMDE0IElQIEJhbmhhbW1lciBzdGFuZGluZyBieS48L2Rpdj5gO1xuICAgIH1cblxuICAgIHRoaXMuZWxMb2dMaXN0LmlubmVySFRNTCA9IGluY2lkZW50c1xuICAgICAgLm1hcChcbiAgICAgICAgKGluYykgPT4gYFxuICAgICAgPGRpdiBjbGFzcz1cImxvZy1lbnRyeSBsb2ctJHtpbmMua2luZH1cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImxvZy1oZWFkXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJsb2ctYmFkZ2UgYmFkZ2UtJHtpbmMua2luZH1cIj4ke2luYy5raW5kLnRvVXBwZXJDYXNlKCl9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwibG9nLXRpbWUgbW9ub1wiPiR7aW5jLnRpbWVzdGFtcH08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibG9nLXRpdGxlXCI+JHtlc2NhcGVIdG1sKGluYy50aXRsZSl9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJsb2ctZGV0YWlsXCI+JHtlc2NhcGVIdG1sKGluYy5kZXRhaWwpfTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJNb2RhbHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCk7XG4gICAgY29uc3Qgd2l6YXJkID0gdGhpcy5lbmdpbmUuZ2V0QWN0aXZlV2l6YXJkKCk7XG4gICAgY29uc3QgdGxzUGt0ID0gdGhpcy5lbmdpbmUuZ2V0VGxzV2FybmluZ1BhY2tldCgpO1xuICAgIGNvbnN0IHNoaWZ0QmFubmVyID0gdGhpcy5lbmdpbmUuZ2V0U2hpZnRDb21wbGV0ZUJhbm5lcigpO1xuXG4gICAgaWYgKHNuYXAuc2NyZWVuID09PSAnZ2FtZW92ZXInIHx8IHNuYXAuc2NyZWVuID09PSAndmljdG9yeScpIHtcbiAgICAgIGNvbnN0IHdvbiA9IHNuYXAuc2NyZWVuID09PSAndmljdG9yeSc7XG4gICAgICB0aGlzLmVsTW9kYWxPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbE1vZGFsT3ZlcmxheS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkICR7d29uID8gJ21vZGFsLWdvbGQnIDogJ21vZGFsLXJlZCd9XCI+XG4gICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy8ke3dvbiA/ICdnb2xkX2JhZGdlLnBuZycgOiAnd2FybmluZ19iZWFjb24ucG5nJ31cIiBhbHQ9XCJcIiBjbGFzcz1cIm1vZGFsLWhlcm8taW1nXCIgLz5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+JHt3b24gPyAnQUxMIDUgU0hJRlRTIENPTVBMRVRFRCcgOiAnUE9SVEFMIElOVEVHUklUWSBERVBMRVRFRCd9PC9kaXY+XG4gICAgICAgICAgPGgyPiR7d29uID8gJ0NpcGhlciBTaGllbGQgRm9ydHJlc3MgU2VjdXJlZCEnIDogJ09ha3JpZGdlIFBvcnRhbCBCcmVhY2hlZCEnfTwvaDI+XG4gICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1sZWFkXCI+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICB3b25cbiAgICAgICAgICAgICAgICA/ICdPdXRzdGFuZGluZyB3b3JrLCBCbHVlLVRlYW0gQXJjaGl0ZWN0ISBZb3UgZGVmZW5kZWQgT2FrcmlkZ2UgQWNhZGVteSBhZ2FpbnN0IFNRTCBJbmplY3Rpb24sIE1JVE0gZWF2ZXNkcm9wcGVycywgYnJ1dGUtZm9yY2UgYm90cywgYW5kIHByaXZpbGVnZSBlc2NhbGF0aW9uLidcbiAgICAgICAgICAgICAgICA6ICdUb28gbWFueSBjeWJlciB0aHJlYXRzIHNsaXBwZWQgcGFzdCB0aGUgZGVmZW5zZXMgXHUyMDE0IGJ1dCBldmVyeSBibHVlLXRlYW0gYW5hbHlzdCBsZWFybnMgZnJvbSBlYWNoIGluY2lkZW50ISBSZXZpZXcgdGhlIGNsdWVzIGFuZCB0cnkgYWdhaW4uJ1xuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0c1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PHNwYW4+RmluYWwgU2NvcmU8L3NwYW4+PHN0cm9uZz4ke3NuYXAuc2NvcmV9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3Bhbj5UaHJlYXRzIEhhbmRsZWQ8L3NwYW4+PHN0cm9uZz4ke3NuYXAuZGVmZW5kZWRDb3VudH08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuPkdvbGQgQmFkZ2VzPC9zcGFuPjxzdHJvbmc+JHtzbmFwLnVubG9ja2VkQmFkZ2VzLmxlbmd0aH0vJHtHT0xEX0JBREdFUy5sZW5ndGh9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3Bhbj5JUHMgQmFubmVkPC9zcGFuPjxzdHJvbmc+JHtzbmFwLmJhbm5lZElwcy5sZW5ndGh9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtbW9kYWwtcmVzdGFydD1cIjFcIiB0eXBlPVwiYnV0dG9uXCI+UExBWSBBR0FJTjwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1naG9zdFwiIGRhdGEtbW9kYWwtcmVzdGFydC10dXRvcmlhbD1cIjFcIiB0eXBlPVwiYnV0dG9uXCI+UkVQTEFZIFRVVE9SSUFMPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zaG93QmFkZ2VzTW9kYWwpIHtcbiAgICAgIHRoaXMuZWxNb2RhbE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICBjb25zdCBjYXJkcyA9IEdPTERfQkFER0VTLm1hcCgoYikgPT4ge1xuICAgICAgICBjb25zdCB1bmxvY2tlZCA9IHNuYXAudW5sb2NrZWRCYWRnZXMuaW5jbHVkZXMoYi5pZCk7XG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJhZGdlLWNhcmQgJHt1bmxvY2tlZCA/ICd1bmxvY2tlZCcgOiAnbG9ja2VkJ31cIj5cbiAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvZ29sZF9iYWRnZS5wbmdcIiBhbHQ9XCJcIiBjbGFzcz1cImJhZGdlLWltZ1wiIC8+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFkZ2UtaW5mb1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFkZ2UtbmFtZVwiPiR7ZXNjYXBlSHRtbChiLm5hbWUpfSAke3VubG9ja2VkID8gJ1x1MjYwNScgOiAnKExvY2tlZCknfTwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFkZ2Utc3ViXCI+JHtlc2NhcGVIdG1sKGIuc3VidGl0bGUpfTwvZGl2PlxuICAgICAgICAgICAgICAke1xuICAgICAgICAgICAgICAgIHVubG9ja2VkXG4gICAgICAgICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiYmFkZ2UtdGlwXCI+PHN0cm9uZz4ke2VzY2FwZUh0bWwoYi50aXBUaXRsZSl9Ojwvc3Ryb25nPiAke2VzY2FwZUh0bWwoYi5yZWFsV29ybGRUaXApfTwvZGl2PmBcbiAgICAgICAgICAgICAgICAgIDogYDxkaXYgY2xhc3M9XCJiYWRnZS10aXAgbXV0ZWQtdGV4dFwiPkRlZmVuZCBhZ2FpbnN0IHRoaXMgdGhyZWF0IGluLWdhbWUgdG8gdW5sb2NrIGl0cyByZWFsLXdvcmxkIHNlY3VyaXR5IHRpcCE8L2Rpdj5gXG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgfSkuam9pbignJyk7XG5cbiAgICAgIHRoaXMuZWxNb2RhbE92ZXJsYXkuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBtb2RhbC13aWRlIG1vZGFsLWdvbGRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+R09MRCBTSElFTEQgQUNISUVWRU1FTlRTICZhbXA7IFJFQUwtV09STEQgVElQUzwvZGl2PlxuICAgICAgICAgIDxoMj5DeWJlcnNlY3VyaXR5IEJhZGdlIFZhdWx0ICgke3NuYXAudW5sb2NrZWRCYWRnZXMubGVuZ3RofS8ke0dPTERfQkFER0VTLmxlbmd0aH0pPC9oMj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFkZ2UtZ3JpZFwiPiR7Y2FyZHN9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtbW9kYWwtY2xvc2UtYmFkZ2VzPVwiMVwiIHR5cGU9XCJidXR0b25cIj5CQUNLIFRPIE9QUzwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRsc1BrdCkge1xuICAgICAgdGhpcy5lbE1vZGFsT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZWxNb2RhbE92ZXJsYXkuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBtb2RhbC1hbWJlclwiPlxuICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvY3JhY2tlZF9wYWRsb2NrLnBuZ1wiIGFsdD1cIkNyYWNrZWQgUGFkbG9ja1wiIGNsYXNzPVwibW9kYWwtaGVyby1pbWcgcHVsc2UtYW1iZXJcIiAvPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5TRUNVUkUgV0FSTklORyBCTE9DSyBcdTIwMjIgQ09OTkVDVElPTiBQQVVTRUQ8L2Rpdj5cbiAgICAgICAgICA8aDI+VW50cnVzdGVkIFRMUyBDZXJ0aWZpY2F0ZSBEZXRlY3RlZCE8L2gyPlxuICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtbGVhZFwiPlxuICAgICAgICAgICAgVGhlIFRMUyBWZXJpZmllciBwYXVzZWQgdGhpcyBjb25uZWN0aW9uIGJlZm9yZSBhbnkgc3R1ZGVudCBwYXNzd29yZCBjb3VsZCBsZWFrIVxuICAgICAgICAgIDwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGxzLXJlcG9ydFwiPlxuICAgICAgICAgICAgPGRpdj48c3Ryb25nPkNsYWltZWQgRG9tYWluOjwvc3Ryb25nPiA8c3BhbiBjbGFzcz1cIm1vbm9cIj4ke2VzY2FwZUh0bWwodGxzUGt0LmNlcnQuc3ViamVjdCl9PC9zcGFuPjwvZGl2PlxuICAgICAgICAgICAgPGRpdj48c3Ryb25nPkNlcnRpZmljYXRlIElzc3Vlcjo8L3N0cm9uZz4gPHNwYW4gY2xhc3M9XCJtb25vIGJhZC10ZXh0XCI+JHtlc2NhcGVIdG1sKHRsc1BrdC5jZXJ0Lmlzc3Vlcil9PC9zcGFuPjwvZGl2PlxuICAgICAgICAgICAgPGRpdj48c3Ryb25nPkV4cGlyYXRpb246PC9zdHJvbmc+IDxzcGFuIGNsYXNzPVwibW9ub1wiPiR7ZXNjYXBlSHRtbCh0bHNQa3QuY2VydC52YWxpZFVudGlsKX08L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGxzLXJlYXNvblwiPjxzdHJvbmc+V2h5IFRydXN0IEZhaWxlZDo8L3N0cm9uZz4gJHtlc2NhcGVIdG1sKHRsc1BrdC5jZXJ0Lmlzc3VlRGV0YWlsID8/ICdJbnZhbGlkIHB1YmxpYy1rZXkgc2lnbmF0dXJlLicpfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWFsLXdvcmxkLWJveFwiPlxuICAgICAgICAgICAgPHN0cm9uZz5Ib3cgUHVibGljLUtleSBUcnVzdCBXb3Jrczo8L3N0cm9uZz4gUmVhbCBicm93c2VycyB2ZXJpZnkgYSBkaWdpdGFsIHNpZ25hdHVyZSBjaGFpbiBiYWNrIHRvIGEgdHJ1c3RlZCBDZXJ0aWZpY2F0ZSBBdXRob3JpdHkgKENBKS4gSWYgdGhlIGNoYWluIGlzIGJyb2tlbiwgYW4gZWF2ZXNkcm9wcGVyIGNvdWxkIGJlIGluIHRoZSBtaWRkbGUhXG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tZGFuZ2VyXCIgZGF0YS1tb2RhbC1jb25maXJtLXRscz1cIjFcIiB0eXBlPVwiYnV0dG9uXCI+QkxPQ0sgVU5UUlVTVEVEIFNUUkVBTTwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1naG9zdFwiIGRhdGEtbW9kYWwtY2FuY2VsLXRscz1cIjFcIiB0eXBlPVwiYnV0dG9uXCI+QmFjayB0byBJbnNwZWN0b3I8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh3aXphcmQpIHtcbiAgICAgIGNvbnN0IGljb25NYXA6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gICAgICAgIHdlbGNvbWU6ICdzaGllbGRfZm9ydHJlc3MucG5nJyxcbiAgICAgICAgc3FsaTogJ3NoaWVsZF9mb3J0cmVzcy5wbmcnLFxuICAgICAgICBtaXRtOiAnY3JhY2tlZF9wYWRsb2NrLnBuZycsXG4gICAgICAgIGJydXRlZm9yY2U6ICd3YXJuaW5nX2JlYWNvbi5wbmcnLFxuICAgICAgICBwcml2aWxlZ2U6ICdzaGllbGRfZm9ydHJlc3MucG5nJyxcbiAgICAgIH07XG4gICAgICBjb25zdCBpY29uID0gaWNvbk1hcFt3aXphcmQudGhyZWF0S2V5XSA/PyAnc2hpZWxkX2ZvcnRyZXNzLnBuZyc7XG4gICAgICB0aGlzLmVsTW9kYWxPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbE1vZGFsT3ZlcmxheS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIG1vZGFsLWN5YW5cIj5cbiAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzLyR7aWNvbn1cIiBhbHQ9XCJcIiBjbGFzcz1cIm1vZGFsLWhlcm8taW1nXCIgLz5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+JHtlc2NhcGVIdG1sKHdpemFyZC5iYWRnZUxhYmVsKX08L2Rpdj5cbiAgICAgICAgICA8aDI+JHtlc2NhcGVIdG1sKHdpemFyZC50aXRsZSl9PC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWxlYWRcIj4ke2VzY2FwZUh0bWwod2l6YXJkLnBsYWluU3VtbWFyeSl9PC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3aXphcmQtc2VjdGlvblwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIndpemFyZC1sYWJlbFwiPkhPVyBUTyBTUE9UIElUPC9kaXY+XG4gICAgICAgICAgICA8dWw+XG4gICAgICAgICAgICAgICR7d2l6YXJkLmhvd1RvU3BvdC5tYXAoKHMpID0+IGA8bGk+JHtlc2NhcGVIdG1sKHMpfTwvbGk+YCkuam9pbignJyl9XG4gICAgICAgICAgICA8L3VsPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3aXphcmQtc2VjdGlvblwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIndpemFyZC1sYWJlbFwiPllPVVIgREVGRU5TRSBNT1ZFPC9kaXY+XG4gICAgICAgICAgICA8cD4ke2VzY2FwZUh0bWwod2l6YXJkLmhvd1RvRGVmZW5kKX08L3A+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlYWwtd29ybGQtYm94XCI+XG4gICAgICAgICAgICA8c3Ryb25nPlJlYWwtV29ybGQgQ29ubmVjdGlvbjo8L3N0cm9uZz4gJHtlc2NhcGVIdG1sKHdpemFyZC5yZWFsV29ybGROb3RlKX1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgZGF0YS1tb2RhbC1kaXNtaXNzLXdpemFyZD1cIjFcIiB0eXBlPVwiYnV0dG9uXCI+JHtlc2NhcGVIdG1sKHdpemFyZC5hY3Rpb25MYWJlbCl9PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoc2hpZnRCYW5uZXIpIHtcbiAgICAgIHRoaXMuZWxNb2RhbE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmVsTW9kYWxPdmVybGF5LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgbW9kYWwtZ29sZFwiPlxuICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvZ29sZF9iYWRnZS5wbmdcIiBhbHQ9XCJHb2xkIFNoaWVsZFwiIGNsYXNzPVwibW9kYWwtaGVyby1pbWdcIiAvPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5TSElGVCAke3NoaWZ0QmFubmVyLnNoaWZ0fSBDT01QTEVURSBcdTIwMjIgKzE1JSBJTlRFR1JJVFkgUkVTVE9SRUQ8L2Rpdj5cbiAgICAgICAgICA8aDI+JHtlc2NhcGVIdG1sKHNoaWZ0QmFubmVyLnRpdGxlKX08L2gyPlxuICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtbGVhZFwiPkdyZWF0IGpvYiBrZWVwaW5nIE9ha3JpZGdlIEFjYWRlbXkgc2FmZSEgTmV4dCB1cDogPHN0cm9uZz4ke2VzY2FwZUh0bWwoc2hpZnRCYW5uZXIubmV4dFRpdGxlKX08L3N0cm9uZz48L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtbW9kYWwtbmV4dC1zaGlmdD1cIjFcIiB0eXBlPVwiYnV0dG9uXCI+U1RBUlQgTkVYVCBTSElGVDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5lbE1vZGFsT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsTW9kYWxPdmVybGF5LmlubmVySFRNTCA9ICcnO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QodG9hc3Q6IEZlZWRiYWNrVG9hc3QpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVvdXQgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVvdXQpO1xuICAgIH1cblxuICAgIGNvbnN0IGljb25IdG1sID1cbiAgICAgIHRvYXN0LmtpbmQgPT09ICdiYWRnZSdcbiAgICAgICAgPyBgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9nb2xkX2JhZGdlLnBuZ1wiIGFsdD1cIkdvbGQgU2hpZWxkIEJhZGdlXCIgY2xhc3M9XCJ0b2FzdC1pY29uXCIgLz5gXG4gICAgICAgIDogJyc7XG5cbiAgICB0aGlzLmVsVG9hc3RDb250YWluZXIuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInRvYXN0IHRvYXN0LSR7dG9hc3Qua2luZH1cIj5cbiAgICAgICAgJHtpY29uSHRtbH1cbiAgICAgICAgPGRpdiBjbGFzcz1cInRvYXN0LWNvcHlcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidG9hc3QtdGl0bGVcIj4ke2VzY2FwZUh0bWwodG9hc3QudGl0bGUpfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0b2FzdC1ib2R5XCI+JHtlc2NhcGVIdG1sKHRvYXN0LmJvZHkpfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5lbFRvYXN0Q29udGFpbmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgY29uc3QgZHVyYXRpb24gPSB0b2FzdC5raW5kID09PSAnYmFkZ2UnID8gNTIwMCA6IDM0MDA7XG4gICAgdGhpcy50b2FzdFRpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmVsVG9hc3RDb250YWluZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSwgZHVyYXRpb24pO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgT3BzQXVkaW8gfSBmcm9tICcuL2F1ZGlvTWFuYWdlcic7XG5pbXBvcnQgeyBDYW52YXNWaXN1YWxpemVyIH0gZnJvbSAnLi9jYW52YXNWaXN1YWxpemVyJztcbmltcG9ydCB7IENpcGhlclNoaWVsZEVuZ2luZSB9IGZyb20gJy4vZ2FtZUVuZ2luZSc7XG5pbXBvcnQgeyBVaUNvbnRyb2xsZXIgfSBmcm9tICcuL3VpQ29udHJvbGxlcic7XG5pbXBvcnQgeyBEZWZlbnNlQWN0aW9uIH0gZnJvbSAnLi90eXBlcyc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIENvbnRpbnVlIGV2ZW4gaWYgZm9udCBBUEkgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiZy1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGw7XG4gIGlmICghY2FudmFzKSB0aHJvdyBuZXcgRXJyb3IoJ01pc3NpbmcgI2JnLWNhbnZhcyBlbGVtZW50Jyk7XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgT3BzQXVkaW8oKTtcbiAgY29uc3QgdmlzdWFsaXplciA9IG5ldyBDYW52YXNWaXN1YWxpemVyKGNhbnZhcyk7XG4gIGNvbnN0IGVuZ2luZSA9IG5ldyBDaXBoZXJTaGllbGRFbmdpbmUoKTtcbiAgbmV3IFVpQ29udHJvbGxlcihlbmdpbmUsIGF1ZGlvKTtcblxuICAvLyBXaXJlIGVuZ2luZSBTRlggJiBWRlggZXZlbnRzXG4gIGVuZ2luZS5vbignc2Z4JywgKG5hbWU6IHN0cmluZykgPT4ge1xuICAgIHN3aXRjaCAobmFtZSkge1xuICAgICAgY2FzZSAnY2xpY2snOlxuICAgICAgICBhdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdhbGVydCc6XG4gICAgICAgIGF1ZGlvLnBsYXlBbGVydCgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3NoaWVsZCc6XG4gICAgICAgIGF1ZGlvLnBsYXlTaGllbGRTdWNjZXNzKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnYmFuaGFtbWVyJzpcbiAgICAgICAgYXVkaW8ucGxheUJhbmhhbW1lcigpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3Rsc193YXJuaW5nJzpcbiAgICAgICAgYXVkaW8ucGxheVRsc1dhcm5pbmcoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdiYWRnZSc6XG4gICAgICAgIGF1ZGlvLnBsYXlCYWRnZVVubG9jaygpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2JyZWFjaCc6XG4gICAgICAgIGF1ZGlvLnBsYXlCcmVhY2goKTtcbiAgICAgICAgYnJlYWs7XG4gICAgfVxuICB9KTtcblxuICBlbmdpbmUub24oJ3ZmeCcsIChuYW1lOiBzdHJpbmcpID0+IHtcbiAgICBzd2l0Y2ggKG5hbWUpIHtcbiAgICAgIGNhc2UgJ3NoaWVsZCc6XG4gICAgICAgIHZpc3VhbGl6ZXIudHJpZ2dlclNoaWVsZFN1Y2Nlc3MoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdiYW5oYW1tZXInOlxuICAgICAgICB2aXN1YWxpemVyLnRyaWdnZXJCYW5oYW1tZXIoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdiYWRnZSc6XG4gICAgICAgIHZpc3VhbGl6ZXIudHJpZ2dlckJhZGdlU3BhcmtsZSgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2JyZWFjaCc6XG4gICAgICAgIHZpc3VhbGl6ZXIudHJpZ2dlckJyZWFjaCgpO1xuICAgICAgICBicmVhaztcbiAgICB9XG4gIH0pO1xuXG4gIC8vIExvYWQgcGVyc2lzdGVkIGhpZ2ggc2NvcmUgJiBiYWRnZXNcbiAgYXdhaXQgZW5naW5lLmluaXRQZXJzaXN0ZW5jZSgpO1xuXG4gIC8vIFJlc2l6ZSBoYW5kbGVyXG4gIGNvbnN0IG9uUmVzaXplID0gKCkgPT4gdmlzdWFsaXplci5yZXNpemUoKTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIG9uUmVzaXplKTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBkZWJ1Zy9wbGF5dGVzdCBoYW5kbGVcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGVuZ2luZS5nZXRTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgZW5naW5lLnNpbShzZWNvbmRzKTtcbiAgICAgIHZpc3VhbGl6ZXIudXBkYXRlKE1hdGgubWluKDAuMSwgc2Vjb25kcykpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBlbmdpbmUucGF1c2UoKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGVuZ2luZS5yZXN1bWUoKTtcbiAgICB9LFxuICAgIHN0YXJ0TmV3R2FtZShza2lwVHV0b3JpYWwgPSBmYWxzZSkge1xuICAgICAgZW5naW5lLnN0YXJ0TmV3R2FtZShza2lwVHV0b3JpYWwpO1xuICAgIH0sXG4gICAgc2VsZWN0UGFja2V0KGlkOiBzdHJpbmcpIHtcbiAgICAgIGVuZ2luZS5zZWxlY3RQYWNrZXQoaWQpO1xuICAgIH0sXG4gICAgYXBwbHlUb29sKGFjdGlvbjogRGVmZW5zZUFjdGlvbikge1xuICAgICAgZW5naW5lLmFwcGx5VG9vbChhY3Rpb24pO1xuICAgIH0sXG4gICAgY29uZmlybVRsc0Jsb2NrKCkge1xuICAgICAgZW5naW5lLmNvbmZpcm1UbHNCbG9jaygpO1xuICAgIH0sXG4gICAgZGlzbWlzc1dpemFyZCgpIHtcbiAgICAgIGVuZ2luZS5kaXNtaXNzV2l6YXJkKCk7XG4gICAgfSxcbiAgfTtcblxuICAvLyBNYWluIDYwZnBzIGxvb3BcbiAgbGV0IGxhc3RUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gIGNvbnN0IGZyYW1lID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCAobm93IC0gbGFzdFRpbWUpIC8gMTAwMCkpO1xuICAgIGxhc3RUaW1lID0gbm93O1xuXG4gICAgZW5naW5lLnN0ZXAoZHQpO1xuICAgIHZpc3VhbGl6ZXIudXBkYXRlKGR0KTtcbiAgICBjb25zdCBzbmFwID0gZW5naW5lLmdldFNuYXBzaG90KCk7XG4gICAgdmlzdWFsaXplci5yZW5kZXIoc25hcC5zY3JlZW4sIGVuZ2luZS5nZXRQYWNrZXRzKCksIHNuYXAuaW50ZWdyaXR5LCBzbmFwLmFjdGl2ZVBhY2tldElkKTtcblxuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShmcmFtZSk7XG4gIH07XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShmcmFtZSk7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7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
