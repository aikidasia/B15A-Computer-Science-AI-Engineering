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
        const loaded2 = [];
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
                  loaded2.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded2.push(key);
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
        return { loaded: loaded2, failed };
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
  var audio = createAudio({
    bgmVolume: 0.28,
    sfxVolume: 0.65,
    muteStorageKey: "cga_muted",
    defaultSfxMinGapMs: 45
  });
  var loaded = false;
  var bgmStarted = false;
  async function initAudio() {
    if (loaded) return;
    loaded = true;
    await audio.load({
      bgm: "assets/audio/bgm_workspace.mp3",
      select: "assets/audio/sfx_select.wav",
      commit: "assets/audio/sfx_commit.wav",
      test_run: "assets/audio/sfx_test_run.wav",
      test_pass: "assets/audio/sfx_test_pass.wav",
      test_fail: "assets/audio/sfx_test_fail.wav",
      cherry_pick: "assets/audio/sfx_cherry_pick.wav",
      conflict: "assets/audio/sfx_conflict.wav",
      merge: "assets/audio/sfx_merge.wav",
      release: "assets/audio/sfx_release.wav"
    });
  }
  function unlockAndStartBgm() {
    audio.unlock();
    if (!bgmStarted) {
      bgmStarted = true;
      audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }
  function playSfx(key, opts) {
    audio.playSfx(key, opts);
  }
  function toggleMute() {
    return audio.toggleMute();
  }
  function isMuted() {
    return audio.isMuted();
  }

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data.ts
  var DEVELOPERS = [
    { id: "maya", name: "Maya Lin", handle: "@maya", initials: "ML", role: "UI & Theme", color: "#38bdf8" },
    { id: "devon", name: "Devon Brooks", handle: "@devon", initials: "DB", role: "Audio & Haptics", color: "#34d399" },
    { id: "priya", name: "Priya Patel", handle: "@priya", initials: "PP", role: "Save & Sync", color: "#a78bfa" },
    { id: "leo", name: "Leo Morales", handle: "@leo", initials: "LM", role: "Touch & Controls", color: "#fbbf24" },
    { id: "hana", name: "Hana Sato", handle: "@hana", initials: "HS", role: "Chat & Emoji", color: "#f472b6" },
    { id: "samir", name: "Samir Haddad", handle: "@samir", initials: "SH", role: "Search & Filter", color: "#2dd4bf" },
    { id: "chloe", name: "Chloe Novak", handle: "@chloe", initials: "CN", role: "Notifications", color: "#fb7185" },
    { id: "toby", name: "Toby Okafor", handle: "@toby", initials: "TO", role: "Performance", color: "#a3e635" },
    { id: "nora", name: "Nora Lind", handle: "@nora", initials: "NL", role: "Languages", color: "#fb923c" },
    { id: "eli", name: "Eli Chen", handle: "@eli", initials: "EC", role: "Security & CI", color: "#818cf8" }
  ];
  var DEV_MAP = Object.fromEntries(
    DEVELOPERS.map((d) => [d.id, d])
  );
  var CONCEPT_CARDS = {
    branch: {
      id: "branch",
      title: "What is a Branch?",
      tag: "VERSION CONTROL",
      plainEnglish: 'A Branch is like a safe side-notebook copied from the official "main" app. Developers build new features on their own branch so 10 teammates can code at once without overwriting each other.',
      realWorld: "Real-World Link: Almost every app and video game you use is built on separate branches before changes join the main release."
    },
    commit: {
      id: "commit",
      title: "Commits & Diffs",
      tag: "CODE SNAPSHOTS",
      plainEnglish: "A Commit is a saved checkpoint with a short note explaining what changed. The Diff shows the exact green (+) lines added and red (-) lines removed.",
      realWorld: "Real-World Link: If a bug sneaks in, engineers inspect the commit history and diff to see exactly when and why a line changed."
    },
    unit_test: {
      id: "unit_test",
      title: "Automated Unit Tests (CI)",
      tag: "QUALITY GATE",
      plainEnglish: "Unit Tests are tiny automated robot checks that verify each piece of code works as promised. Continuous Integration (CI) runs them before code is allowed onto main.",
      realWorld: "Real-World Link: Running CI tests catches typos and crashes in seconds\u2014long before players or students ever see the update."
    },
    branch_lock: {
      id: "branch_lock",
      title: "Branch Locking on Failed Tests",
      tag: "BUILD PROTECTION",
      plainEnglish: "When a branch fails its unit tests, you lock it! Locking blocks broken code from merging into main until the developer pushes a new fix commit and passes tests.",
      realWorld: 'Real-World Link: Open-source maintainers use "branch protection rules" to keep the main app healthy and crash-free.'
    },
    cherry_pick: {
      id: "cherry_pick",
      title: "Cherry-Pick a Bugfix",
      tag: "SURGICAL FIX",
      plainEnglish: "Sometimes an urgent bugfix sits inside an unfinished branch. Cherry-Picking copies just that single bugfix commit onto main\u2014leaving the unfinished work behind!",
      realWorld: "Real-World Link: Teams use cherry-pick to rush critical crash fixes to users without shipping half-built features."
    },
    merge_conflict: {
      id: "merge_conflict",
      title: "Resolving a Merge Conflict",
      tag: "TEAM COORDINATION",
      plainEnglish: "A Merge Conflict happens when two teammates edit the exact same lines of a file. Instead of guessing, Git asks a human to compare both sides and combine their logic intentionally.",
      realWorld: "Real-World Link: Careful conflict resolution ensures nobody's hard work gets accidentally erased during a team merge."
    },
    green_release: {
      id: "green_release",
      title: "Shipping a Green-Build Release",
      tag: "CI/CD RELEASE",
      plainEnglish: "When all planned features and bugfixes are merged onto main and every automated test is green, you tag and ship the release! Clean releases boost team morale.",
      realWorld: "Real-World Link: Version tags like v1.0 and v1.1 let teams track every published update cleanly."
    }
  };
  var TUTORIAL_STEPS = [
    {
      id: "select_maya",
      title: "Step 1 of 6 \u2014 Inspect a Branch",
      instruction: "Click Maya's glowing blue commit node on <strong>feat/dark-mode</strong> to inspect her code diff.",
      highlightBranchName: "feat/dark-mode",
      highlightAction: "select"
    },
    {
      id: "test_and_merge_maya",
      title: "Step 2 of 6 \u2014 Run Unit Tests & Merge",
      instruction: "Click <strong>Run Unit Tests</strong> in the Inspector. Once it turns emerald green, click <strong>Merge to Main</strong>!",
      highlightBranchName: "feat/dark-mode",
      highlightAction: "test"
    },
    {
      id: "lock_devon",
      title: "Step 3 of 6 \u2014 Catch a Failing Build",
      instruction: "Select Devon's <strong>feat/sound-fx</strong> branch and run tests. It has a bug and will <strong>Lock</strong> until Devon pushes a fix\u2014then re-test & merge his fix!",
      highlightBranchName: "feat/sound-fx",
      highlightAction: "test"
    },
    {
      id: "cherry_pick_priya",
      title: "Step 4 of 6 \u2014 Cherry-Pick an Urgent Hotfix",
      instruction: "Priya's <strong>feat/auto-save</strong> is still WIP, but her amber-starred commit fixes a crash! Click that star commit and press <strong>Cherry-Pick to Main</strong>.",
      highlightBranchName: "feat/auto-save",
      highlightAction: "cherry_pick"
    },
    {
      id: "resolve_leo",
      title: "Step 5 of 6 \u2014 Resolve a Merge Conflict",
      instruction: "Test Leo's <strong>feat/touch-gestures</strong> branch, then click <strong>Merge to Main</strong> to open the Side-by-Side Conflict Resolver and combine both teammates' code!",
      highlightBranchName: "feat/touch-gestures",
      highlightAction: "resolve_conflict"
    },
    {
      id: "ship_release",
      title: "Step 6 of 6 \u2014 Ship Green-Build v1.0!",
      instruction: "All Sprint 1 goals are green on <strong>main</strong>! Click the glowing <strong>Ship Release v1.0</strong> button in the top bar to celebrate!",
      highlightAction: "ship"
    }
  ];
  var SPRINT_CONFIGS = [
    {
      sprintNumber: 1,
      title: "First Release (Guided Onboarding)",
      releaseVersion: "v1.0",
      subtitle: "Learn branches, CI unit tests, branch locks, cherry-picking, and conflict resolution.",
      activeDevCount: 4,
      targetMerges: 3,
      targetHotfixes: 1,
      isTutorial: true,
      events: [
        {
          id: "s1_maya",
          triggerTime: 0,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/dark-mode",
          developerId: "maya",
          commitMessage: "Add high-contrast dark theme tokens",
          filePath: "src/themeConfig.ts",
          diff: [
            { type: "ctx", text: "export const theme = {" },
            { type: "add", text: "  darkMode: true," },
            { type: "add", text: '  accentColor: "#22d3ee",' },
            { type: "ctx", text: "};" }
          ]
        },
        {
          id: "s1_devon",
          triggerTime: 1.5,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/sound-fx",
          developerId: "devon",
          commitMessage: "Add chime on flashcard match",
          filePath: "src/soundPlayer.ts",
          isBuggy: true,
          diff: [
            { type: "ctx", text: "export function playChime(vol) {" },
            { type: "add", text: "  audio.volume = vol * 20; // BUG: exceeds 1.0!" },
            { type: "add", text: "  audio.play();" },
            { type: "ctx", text: "}" }
          ],
          fixMessage: "Fix: clamp chime volume safely to 0..1",
          fixDiff: [
            { type: "ctx", text: "export function playChime(vol) {" },
            { type: "del", text: "  audio.volume = vol * 20;" },
            { type: "add", text: "  audio.volume = Math.min(1, Math.max(0, vol));" },
            { type: "add", text: "  audio.play();" },
            { type: "ctx", text: "}" }
          ]
        },
        {
          id: "s1_priya_wip",
          triggerTime: 3,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/auto-save",
          developerId: "priya",
          commitMessage: "WIP: draft cloud backup sync",
          filePath: "src/cloudSync.ts",
          isWip: true,
          diff: [
            { type: "add", text: "// TODO: finish retry queue before merging" },
            { type: "add", text: "export const syncDraft = true;" }
          ]
        },
        {
          id: "s1_priya_hotfix",
          triggerTime: 4.5,
          triggered: false,
          type: "push_commit",
          branchName: "feat/auto-save",
          developerId: "priya",
          commitMessage: "HOTFIX: prevent crash on empty note",
          filePath: "src/noteSaver.ts",
          isHotfix: true,
          diff: [
            { type: "ctx", text: "export function saveNote(text) {" },
            { type: "add", text: "  if (!text) return false; // Prevents null crash" },
            { type: "ctx", text: "  return storage.write(text);" },
            { type: "ctx", text: "}" }
          ]
        },
        {
          id: "s1_leo",
          triggerTime: 6,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/touch-gestures",
          developerId: "leo",
          commitMessage: "Add large tap buttons for tablet mode",
          filePath: "src/themeConfig.ts",
          diff: [
            { type: "ctx", text: "export const theme = {" },
            { type: "add", text: "  touchButtonPx: 48," },
            { type: "add", text: "  swipeEnabled: true," },
            { type: "ctx", text: "};" }
          ],
          conflict: {
            filePath: "src/themeConfig.ts",
            goalSummary: "Maya added Dark Mode colors on main, while Leo added Large Touch Buttons. Combine BOTH so every student gets dark mode AND easy touch controls!",
            hunks: [
              {
                id: "h1",
                title: "Hunk 1 \u2014 App Theme & Touch Settings",
                leftAuthor: "Maya Lin",
                leftLabel: "Current (main)",
                leftLines: ["  darkMode: true,", '  accentColor: "#22d3ee",'],
                rightAuthor: "Leo Morales",
                rightLabel: "Incoming (feat/touch-gestures)",
                rightLines: ["  touchButtonPx: 48,", "  swipeEnabled: true,"],
                combinedLines: [
                  "  darkMode: true,",
                  '  accentColor: "#22d3ee",',
                  "  touchButtonPx: 48,",
                  "  swipeEnabled: true,"
                ],
                correctChoice: "both",
                wrongHintLeft: "Wait! Keeping only Current (main) would erase Leo's touch button settings.",
                wrongHintRight: "Wait! Keeping only Incoming would erase Maya's dark mode colors.",
                wrongHintBoth: ""
              }
            ]
          }
        }
      ]
    },
    {
      sprintNumber: 2,
      title: "Midterm Rush",
      releaseVersion: "v1.1",
      subtitle: "Six developers push features, urgent fixes, and overlapping study-timer edits.",
      activeDevCount: 6,
      targetMerges: 4,
      targetHotfixes: 1,
      isTutorial: false,
      events: [
        {
          id: "s2_hana",
          triggerTime: 0.4,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/emoji-picker",
          developerId: "hana",
          commitMessage: "Add study-group reaction emojis",
          filePath: "src/chatBar.ts",
          diff: [
            { type: "add", text: 'export const reactions = ["\u{1F680}", "\u2705", "\u{1F4A1}", "\u{1F389}"];' }
          ]
        },
        {
          id: "s2_samir",
          triggerTime: 2,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/quick-search",
          developerId: "samir",
          commitMessage: "Add instant flashcard keyword filter",
          filePath: "src/search.ts",
          isBuggy: true,
          diff: [
            { type: "add", text: "return cards.filter(c => c.title.includes(q)); // Case-sensitive bug" }
          ],
          fixMessage: "Fix: normalize search query to lowercase",
          fixDiff: [
            { type: "del", text: "return cards.filter(c => c.title.includes(q));" },
            { type: "add", text: "return cards.filter(c => c.title.toLowerCase().includes(q.toLowerCase()));" }
          ]
        },
        {
          id: "s2_chloe_wip",
          triggerTime: 4.5,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/study-reminders",
          developerId: "chloe",
          commitMessage: "WIP: draft weekly study planner UI",
          filePath: "src/planner.ts",
          isWip: true,
          diff: [
            { type: "add", text: "// WIP: calendar drag-and-drop still in progress" }
          ]
        },
        {
          id: "s2_chloe_hotfix",
          triggerTime: 6.5,
          triggered: false,
          type: "push_commit",
          branchName: "feat/study-reminders",
          developerId: "chloe",
          commitMessage: "HOTFIX: clear stuck notification badge",
          filePath: "src/badge.ts",
          isHotfix: true,
          diff: [
            { type: "del", text: "unreadCount = unreadCount - 1;" },
            { type: "add", text: "unreadCount = Math.max(0, unreadCount - 1);" }
          ]
        },
        {
          id: "s2_maya",
          triggerTime: 8,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/focus-timer",
          developerId: "maya",
          commitMessage: "Add 25-minute focus timer ring",
          filePath: "src/studyTimer.ts",
          diff: [
            { type: "add", text: "export const FOCUS_MINUTES = 25;" },
            { type: "add", text: "export const showProgressRing = true;" }
          ]
        },
        {
          id: "s2_devon",
          triggerTime: 11.5,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/timer-chime",
          developerId: "devon",
          commitMessage: "Add gentle chime when timer finishes",
          filePath: "src/studyTimer.ts",
          diff: [
            { type: "add", text: "export const playEndChime = true;" },
            { type: "add", text: "export const breakMinutes = 5;" }
          ],
          conflict: {
            filePath: "src/studyTimer.ts",
            goalSummary: "Maya added the Focus Timer Ring and Devon added the Break Timer & Chime in the same file. Combine BOTH features!",
            hunks: [
              {
                id: "s2_h1",
                title: "Hunk 1 \u2014 Study Timer Config",
                leftAuthor: "Maya Lin",
                leftLabel: "Current (main)",
                leftLines: ["export const FOCUS_MINUTES = 25;", "export const showProgressRing = true;"],
                rightAuthor: "Devon Brooks",
                rightLabel: "Incoming (feat/timer-chime)",
                rightLines: ["export const playEndChime = true;", "export const breakMinutes = 5;"],
                combinedLines: [
                  "export const FOCUS_MINUTES = 25;",
                  "export const showProgressRing = true;",
                  "export const playEndChime = true;",
                  "export const breakMinutes = 5;"
                ],
                correctChoice: "both",
                wrongHintLeft: "Keeping only Current drops Devon's break timer and finish chime.",
                wrongHintRight: "Keeping only Incoming drops Maya's 25-minute focus ring.",
                wrongHintBoth: ""
              }
            ]
          }
        }
      ]
    },
    {
      sprintNumber: 3,
      title: "Open-Source Launch",
      releaseVersion: "v1.5",
      subtitle: "Eight developers coordinate performance caching, localization, and a 2-hunk conflict.",
      activeDevCount: 8,
      targetMerges: 5,
      targetHotfixes: 1,
      isTutorial: false,
      events: [
        {
          id: "s3_toby",
          triggerTime: 0.4,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/image-cache",
          developerId: "toby",
          commitMessage: "Cache diagram thumbnails in memory",
          filePath: "src/cache.ts",
          isBuggy: true,
          diff: [
            { type: "add", text: "cache.set(id, blob); // BUG: never evicts old entries" }
          ],
          fixMessage: "Fix: cap cache at 64 entries (LRU)",
          fixDiff: [
            { type: "add", text: "if (cache.size >= 64) cache.delete(oldestKey);" },
            { type: "add", text: "cache.set(id, blob);" }
          ]
        },
        {
          id: "s3_nora",
          triggerTime: 2.2,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/spanish-pack",
          developerId: "nora",
          commitMessage: "Add Spanish UI translation strings",
          filePath: "src/i18n.ts",
          diff: [
            { type: "add", text: 'locales.es = { start: "Comenzar", ship: "Publicar" };' }
          ]
        },
        {
          id: "s3_priya_wip",
          triggerTime: 4.5,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/offline-mode",
          developerId: "priya",
          commitMessage: "WIP: draft service worker sync",
          filePath: "src/offline.ts",
          isWip: true,
          diff: [{ type: "add", text: "// WIP: testing background sync queue" }]
        },
        {
          id: "s3_priya_hotfix",
          triggerTime: 6.5,
          triggered: false,
          type: "push_commit",
          branchName: "feat/offline-mode",
          developerId: "priya",
          commitMessage: "HOTFIX: prevent duplicate deck export",
          filePath: "src/exporter.ts",
          isHotfix: true,
          diff: [
            { type: "add", text: "if (isExporting) return; // Guard double-click" }
          ]
        },
        {
          id: "s3_leo",
          triggerTime: 8.5,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/keyboard-nav",
          developerId: "leo",
          commitMessage: "Add arrow-key deck navigation",
          filePath: "src/inputMap.ts",
          diff: [
            { type: "add", text: 'keys.nextCard = "ArrowRight";' },
            { type: "add", text: 'keys.flipCard = "Space";' }
          ]
        },
        {
          id: "s3_hana",
          triggerTime: 11.5,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/accessibility",
          developerId: "hana",
          commitMessage: "Add screen-reader labels & high-contrast focus",
          filePath: "src/inputMap.ts",
          diff: [
            { type: "add", text: "a11y.announceCardFlip = true;" },
            { type: "add", text: 'keys.flipCard = "Enter"; // supports both Enter & Space' }
          ],
          conflict: {
            filePath: "src/inputMap.ts",
            goalSummary: "Two hunks! Keep BOTH keyboard navigation and screen-reader announcements in Hunk 1, and in Hunk 2 keep the fixed security timeout from Incoming!",
            hunks: [
              {
                id: "s3_h1",
                title: "Hunk 1 \u2014 Controls & Accessibility",
                leftAuthor: "Leo Morales",
                leftLabel: "Current (main)",
                leftLines: ['keys.nextCard = "ArrowRight";', 'keys.flipCard = "Space";'],
                rightAuthor: "Hana Sato",
                rightLabel: "Incoming (feat/accessibility)",
                rightLines: ["a11y.announceCardFlip = true;", "a11y.focusRingWidth = 3;"],
                combinedLines: [
                  'keys.nextCard = "ArrowRight";',
                  'keys.flipCard = "Space";',
                  "a11y.announceCardFlip = true;",
                  "a11y.focusRingWidth = 3;"
                ],
                correctChoice: "both",
                wrongHintLeft: "Don't drop Hana's accessibility announcements!",
                wrongHintRight: "Don't drop Leo's arrow-key deck navigation!",
                wrongHintBoth: ""
              },
              {
                id: "s3_h2",
                title: "Hunk 2 \u2014 Focus Delay Bugfix (Replace Old Bug)",
                leftAuthor: "Legacy Code",
                leftLabel: "Current (main \u2014 slow 900ms lag)",
                leftLines: ["const focusDelayMs = 900; // Too sluggish"],
                rightAuthor: "Hana Sato",
                rightLabel: "Incoming (snappy 50ms fix)",
                rightLines: ["const focusDelayMs = 50; // Crisp response"],
                combinedLines: ["const focusDelayMs = 900;", "const focusDelayMs = 50; // Duplicate const!"],
                correctChoice: "right",
                wrongHintLeft: "900ms is the old sluggish bug\u2014pick Incoming (50ms) to fix it!",
                wrongHintRight: "",
                wrongHintBoth: "Combining both creates a duplicate `const focusDelayMs` error! Pick Incoming (50ms)."
              }
            ]
          }
        },
        {
          id: "s3_samir",
          triggerTime: 14,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/tag-filters",
          developerId: "samir",
          commitMessage: "Filter decks by subject tag",
          filePath: "src/tags.ts",
          diff: [{ type: "add", text: "export const filterByTag = (d, t) => d.filter(x => x.tags.includes(t));" }]
        }
      ]
    },
    {
      sprintNumber: 4,
      title: "All-Hands v2.0 Launch",
      releaseVersion: "v2.0",
      subtitle: "All 10 developers edit the app simultaneously! Keep main green and ship v2.0.",
      activeDevCount: 10,
      targetMerges: 6,
      targetHotfixes: 2,
      isTutorial: false,
      events: [
        {
          id: "s4_eli",
          triggerTime: 0.4,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/rate-limiter",
          developerId: "eli",
          commitMessage: "Protect quiz API from spam clicks",
          filePath: "src/security.ts",
          diff: [{ type: "add", text: "export const maxRequestsPerMin = 60;" }]
        },
        {
          id: "s4_toby",
          triggerTime: 2,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/fast-boot",
          developerId: "toby",
          commitMessage: "Preload core fonts and study icons",
          filePath: "src/boot.ts",
          isBuggy: true,
          diff: [{ type: "add", text: "loadFont(null); // BUG: missing font path" }],
          fixMessage: "Fix: pass valid ChakraPetch font URL",
          fixDiff: [{ type: "add", text: 'loadFont("assets/fonts/ChakraPetch-Bold.ttf");' }]
        },
        {
          id: "s4_chloe_wip",
          triggerTime: 3.8,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/daily-streak",
          developerId: "chloe",
          commitMessage: "WIP: animated streak trophy drawer",
          filePath: "src/streak.ts",
          isWip: true,
          diff: [{ type: "add", text: "// WIP: trophy particle animation pending" }]
        },
        {
          id: "s4_chloe_hotfix",
          triggerTime: 5.5,
          triggered: false,
          type: "push_commit",
          branchName: "feat/daily-streak",
          developerId: "chloe",
          commitMessage: "HOTFIX: timezone midnight streak reset",
          filePath: "src/streakDate.ts",
          isHotfix: true,
          diff: [{ type: "add", text: "const today = new Date().toLocaleDateString();" }]
        },
        {
          id: "s4_nora",
          triggerTime: 7,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/rtl-layout",
          developerId: "nora",
          commitMessage: "Support right-to-left language layouts",
          filePath: "src/layout.ts",
          diff: [{ type: "add", text: 'document.dir = locale.isRtl ? "rtl" : "ltr";' }]
        },
        {
          id: "s4_maya",
          triggerTime: 9.2,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/dashboard-v2",
          developerId: "maya",
          commitMessage: "Add neon progress ring to home screen",
          filePath: "src/dashboard.ts",
          diff: [{ type: "add", text: "export const showNeonRing = true;" }]
        },
        {
          id: "s4_devon",
          triggerTime: 11.5,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/celebration-sfx",
          developerId: "devon",
          commitMessage: "Add synth fanfare on 100% quiz score",
          filePath: "src/dashboard.ts",
          diff: [{ type: "add", text: "export const playQuizFanfare = true;" }],
          conflict: {
            filePath: "src/dashboard.ts",
            goalSummary: "Maya added the Neon Progress Ring and Devon added the Quiz Fanfare in dashboard.ts. Combine BOTH!",
            hunks: [
              {
                id: "s4_h1",
                title: "Hunk 1 \u2014 Dashboard Rewards",
                leftAuthor: "Maya Lin",
                leftLabel: "Current (main)",
                leftLines: ["export const showNeonRing = true;"],
                rightAuthor: "Devon Brooks",
                rightLabel: "Incoming (feat/celebration-sfx)",
                rightLines: ["export const playQuizFanfare = true;"],
                combinedLines: [
                  "export const showNeonRing = true;",
                  "export const playQuizFanfare = true;"
                ],
                correctChoice: "both",
                wrongHintLeft: "Keeping only Current drops Devon's celebration fanfare!",
                wrongHintRight: "Keeping only Incoming drops Maya's neon progress ring!",
                wrongHintBoth: ""
              }
            ]
          }
        },
        {
          id: "s4_eli_wip",
          triggerTime: 13.5,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/oauth-v2",
          developerId: "eli",
          commitMessage: "WIP: classroom SSO prototype",
          filePath: "src/sso.ts",
          isWip: true,
          diff: [{ type: "add", text: "// WIP: awaiting school sandbox credentials" }]
        },
        {
          id: "s4_eli_hotfix",
          triggerTime: 15.2,
          triggered: false,
          type: "push_commit",
          branchName: "feat/oauth-v2",
          developerId: "eli",
          commitMessage: "HOTFIX: expire stale session token",
          filePath: "src/session.ts",
          isHotfix: true,
          diff: [{ type: "add", text: "if (Date.now() > token.expiresAt) return logout();" }]
        },
        {
          id: "s4_hana",
          triggerTime: 17,
          triggered: false,
          type: "spawn_branch",
          branchName: "feat/study-badges",
          developerId: "hana",
          commitMessage: "Add Team Helper & Bug Hunter badges",
          filePath: "src/badges.ts",
          isBuggy: true,
          diff: [{ type: "add", text: 'badge.points = "100"; // BUG: string instead of number' }],
          fixMessage: "Fix: store badge points as numeric value",
          fixDiff: [{ type: "add", text: "badge.points = 100;" }]
        }
      ]
    }
  ];
  function getSprintConfig(sprintNumber) {
    const preset = SPRINT_CONFIGS.find((s) => s.sprintNumber === sprintNumber);
    if (preset) {
      return structuredClone(preset);
    }
    const versionMajor = 2;
    const versionMinor = sprintNumber - 4;
    const targetMerges = Math.min(7, 4 + sprintNumber % 3);
    const targetHotfixes = 2;
    const events = [];
    const featureTemplates = [
      { slug: "feat/quiz-timer", msg: "Add countdown bar to practice quiz", file: "src/quizUi.ts", line: "export const quizCountdown = true;" },
      { slug: "feat/dark-cards", msg: "Add midnight card borders", file: "src/cardStyle.ts", line: 'export const borderGlow = "#22d3ee";' },
      { slug: "feat/voice-read", msg: "Add read-aloud toggle for notes", file: "src/speech.ts", line: "export const readAloud = true;" },
      { slug: "feat/offline-sync", msg: "Queue offline flashcard edits", file: "src/syncQueue.ts", line: "export const retryDelayMs = 1500;" },
      { slug: "feat/streak-fire", msg: "Show 7-day study streak badge", file: "src/streakUi.ts", line: "export const streakGoal = 7;" },
      { slug: "feat/pdf-export", msg: "Export study guide to printable sheet", file: "src/print.ts", line: "export const printMargins = 16;" },
      { slug: "feat/group-poll", msg: "Add quick poll to study rooms", file: "src/poll.ts", line: "export const maxPollOptions = 4;" }
    ];
    for (let i = 0; i < targetMerges; i++) {
      const dev = DEVELOPERS[(sprintNumber * 3 + i) % DEVELOPERS.length];
      const tpl = featureTemplates[(sprintNumber + i) % featureTemplates.length];
      const isBuggy = i === 1 || i === 4;
      const hasConflict = i === 2;
      const otherDev = DEVELOPERS[(sprintNumber * 3 + i + 1) % DEVELOPERS.length];
      events.push({
        id: `s${sprintNumber}_f${i}`,
        triggerTime: 0.5 + i * 2.8,
        triggered: false,
        type: "spawn_branch",
        branchName: `${tpl.slug}-${sprintNumber}`,
        developerId: dev.id,
        commitMessage: tpl.msg,
        filePath: tpl.file,
        isBuggy,
        diff: [{ type: "add", text: isBuggy ? `${tpl.line} // BUG: typo in config` : tpl.line }],
        fixMessage: isBuggy ? `Fix: repair ${tpl.slug} unit test` : void 0,
        fixDiff: isBuggy ? [{ type: "add", text: tpl.line }] : void 0,
        conflict: hasConflict ? {
          filePath: tpl.file,
          goalSummary: `${otherDev.name} and ${dev.name} both updated ${tpl.file}. Combine BOTH settings cleanly!`,
          hunks: [
            {
              id: `s${sprintNumber}_h1`,
              title: "Hunk 1 \u2014 Shared Feature Config",
              leftAuthor: otherDev.name,
              leftLabel: "Current (main)",
              leftLines: ['export const sharedMode = "active";'],
              rightAuthor: dev.name,
              rightLabel: `Incoming (${tpl.slug}-${sprintNumber})`,
              rightLines: [tpl.line],
              combinedLines: ['export const sharedMode = "active";', tpl.line],
              correctChoice: "both",
              wrongHintLeft: `Keeping only Current drops ${dev.name}'s feature!`,
              wrongHintRight: `Keeping only Incoming drops ${otherDev.name}'s update!`,
              wrongHintBoth: ""
            }
          ]
        } : void 0
      });
    }
    for (let h = 0; h < targetHotfixes; h++) {
      const dev = DEVELOPERS[(sprintNumber * 5 + h + 2) % DEVELOPERS.length];
      const bName = `feat/wip-lab-${sprintNumber}-${h + 1}`;
      events.push({
        id: `s${sprintNumber}_wip_${h}`,
        triggerTime: 3 + h * 6,
        triggered: false,
        type: "spawn_branch",
        branchName: bName,
        developerId: dev.id,
        commitMessage: "WIP: experimental lab prototype",
        filePath: "src/lab.ts",
        isWip: true,
        diff: [{ type: "add", text: "// WIP: do not merge full branch yet" }]
      });
      events.push({
        id: `s${sprintNumber}_hf_${h}`,
        triggerTime: 4.5 + h * 6,
        triggered: false,
        type: "push_commit",
        branchName: bName,
        developerId: dev.id,
        commitMessage: h === 0 ? "HOTFIX: patch login redirect loop" : "HOTFIX: guard empty quiz list",
        filePath: h === 0 ? "src/auth.ts" : "src/quizList.ts",
        isHotfix: true,
        diff: [{ type: "add", text: h === 0 ? "if (redirectCount > 2) return home();" : "if (!list.length) return emptyState();" }]
      });
    }
    return {
      sprintNumber,
      title: `Continuous Delivery #${sprintNumber}`,
      releaseVersion: `v${versionMajor}.${versionMinor}`,
      subtitle: "All 10 developers push ongoing updates. Keep main green and ship on schedule!",
      activeDevCount: 10,
      targetMerges,
      targetHotfixes,
      isTutorial: false,
      events
    };
  }

  // src/simulation.ts
  var LANE_ORDER = [-1, 1, -2, 2, -3, 3, -4, 4];
  var CommitGraphSim = class extends eventemitter3_default {
    screen = "title";
    paused = false;
    elapsed = 0;
    sprintNumber = 1;
    sprintConfig = getSprintConfig(1);
    score = 0;
    morale = 75;
    cleanConflictStreak = 0;
    mergesDone = 0;
    hotfixesDone = 0;
    releaseShipped = false;
    branches = [];
    commits = [];
    pulses = [];
    selectedCommitId = null;
    activeConflictBranchId = null;
    seenConcepts = /* @__PURE__ */ new Set();
    tutorialStep = 0;
    tutorialActive = false;
    nextCol = 1;
    commitCounter = 1;
    fixMetadata = /* @__PURE__ */ new Map();
    demoTimer = 0;
    constructor() {
      super();
      this.setupDemoGraph();
    }
    makeHash() {
      const seed = this.commitCounter * 2654435761 + this.sprintNumber * 9973 >>> 0;
      return seed.toString(16).padStart(6, "0").slice(0, 6);
    }
    allocLane() {
      const used = new Set(this.branches.filter((b) => b.id !== "main" && !b.merged).map((b) => b.lane));
      for (const lane of LANE_ORDER) {
        if (!used.has(lane)) return lane;
      }
      return LANE_ORDER[this.branches.length % LANE_ORDER.length];
    }
    /** Populates an animated background commit graph for the Title screen */
    setupDemoGraph() {
      this.screen = "title";
      this.branches = [];
      this.commits = [];
      this.pulses = [];
      this.nextCol = 1;
      this.commitCounter = 1;
      this.demoTimer = 0;
      const rootId = this.createCommit({
        branchId: "main",
        parentIds: [],
        developerId: "maya",
        message: "Initial StudySpark repository",
        filePath: "src/app.ts",
        diff: [{ type: "add", text: 'export const appName = "StudySpark";' }],
        col: 0,
        lane: 0,
        testStatus: "passed",
        isBuggy: false,
        isHotfix: false,
        isMergeCommit: false,
        releaseTag: "v0.9"
      });
      this.branches.push({
        id: "main",
        name: "main",
        developerId: "maya",
        color: "#22d3ee",
        lane: 0,
        baseCommitId: rootId,
        headCommitId: rootId,
        merged: false,
        locked: false,
        fixTimer: 0,
        fixDuration: 0,
        isWip: false
      });
      const b1 = this.spawnBranchInternal("feat/neon-ui", "maya", "Add neon branch graph theme", "src/theme.ts", [{ type: "add", text: "neonGlow: true" }], false, false, false);
      const b2 = this.spawnBranchInternal("feat/ci-runner", "devon", "Run automated unit test suite", "src/ci.ts", [{ type: "add", text: "runTests();" }], false, false, false);
      this.spawnBranchInternal("feat/hotfix-lab", "priya", "HOTFIX: guard empty note crash", "src/notes.ts", [{ type: "add", text: "if (!note) return;" }], false, true, true);
      this.spawnBranchInternal("feat/touch-pad", "leo", "Add tablet swipe controls", "src/input.ts", [{ type: "add", text: "swipe: true" }], false, false, false);
      this.spawnBranchInternal("feat/emoji-bar", "hana", "Add study reaction emojis", "src/chat.ts", [{ type: "add", text: "emojis: true" }], false, false, false);
      const b1Head = this.getCommit(b1.headCommitId);
      const b2Head = this.getCommit(b2.headCommitId);
      if (b1Head) b1Head.testStatus = "passed";
      if (b2Head) b2Head.testStatus = "passed";
      this.emit("change");
    }
    startSprint(sprintNum, initialSeenConcepts) {
      if (initialSeenConcepts) {
        for (const c of initialSeenConcepts) this.seenConcepts.add(c);
      }
      this.screen = "playing";
      this.paused = false;
      this.elapsed = 0;
      this.sprintNumber = sprintNum;
      this.sprintConfig = getSprintConfig(sprintNum);
      this.mergesDone = 0;
      this.hotfixesDone = 0;
      this.releaseShipped = false;
      this.branches = [];
      this.commits = [];
      this.pulses = [];
      this.selectedCommitId = null;
      this.activeConflictBranchId = null;
      this.fixMetadata.clear();
      this.nextCol = 1;
      this.commitCounter = 1;
      this.tutorialActive = this.sprintConfig.isTutorial;
      this.tutorialStep = 0;
      const prevVersion = sprintNum === 1 ? "v0.9" : `v1.${sprintNum - 2}`;
      const rootId = this.createCommit({
        branchId: "main",
        parentIds: [],
        developerId: "eli",
        message: `Baseline ${prevVersion} green build`,
        filePath: "src/app.ts",
        diff: [{ type: "ctx", text: `export const version = "${prevVersion}";` }],
        col: 0,
        lane: 0,
        testStatus: "passed",
        isBuggy: false,
        isHotfix: false,
        isMergeCommit: false,
        releaseTag: prevVersion
      });
      this.branches.push({
        id: "main",
        name: "main",
        developerId: "eli",
        color: "#22d3ee",
        lane: 0,
        baseCommitId: rootId,
        headCommitId: rootId,
        merged: false,
        locked: false,
        fixTimer: 0,
        fixDuration: 0,
        isWip: false
      });
      this.processScheduledEvents();
      this.emit("change");
    }
    triggerConceptIfNew(id) {
      if (!this.seenConcepts.has(id)) {
        this.seenConcepts.add(id);
        this.emit("concept", id);
      }
    }
    createCommit(params) {
      const id = `c_${this.commitCounter++}`;
      const node = {
        id,
        hash: this.makeHash(),
        branchId: params.branchId,
        parentIds: params.parentIds,
        developerId: params.developerId,
        message: params.message,
        filePath: params.filePath,
        diff: params.diff,
        col: params.col,
        lane: params.lane,
        testStatus: params.testStatus,
        testProgress: 0,
        isBuggy: params.isBuggy,
        isHotfix: params.isHotfix,
        cherryPickedToMain: false,
        isMergeCommit: params.isMergeCommit,
        releaseTag: params.releaseTag,
        conflict: params.conflict,
        createdAt: this.elapsed
      };
      this.commits.push(node);
      const branch = this.getBranch(params.branchId);
      const color = branch?.color ?? "#22d3ee";
      for (const pid of params.parentIds) {
        this.pulses.push({ fromCommitId: pid, toCommitId: id, color, progress: 0 });
      }
      return id;
    }
    getBranch(id) {
      return this.branches.find((b) => b.id === id);
    }
    getBranchByName(name) {
      return this.branches.find((b) => b.name === name);
    }
    getCommit(id) {
      if (!id) return void 0;
      return this.commits.find((c) => c.id === id);
    }
    spawnBranchInternal(branchName, developerId, commitMessage, filePath, diff, isBuggy, isHotfix, isWip, conflict, fixMessage, fixDiff) {
      const mainBranch = this.getBranch("main");
      const dev = DEV_MAP[developerId] ?? DEV_MAP.maya;
      const lane = this.allocLane();
      const branchId = `b_${branchName}_${this.commitCounter}`;
      const col = this.nextCol++;
      const branch = {
        id: branchId,
        name: branchName,
        developerId,
        color: dev.color,
        lane,
        baseCommitId: mainBranch.headCommitId,
        headCommitId: "",
        merged: false,
        locked: false,
        fixTimer: 0,
        fixDuration: 5.5,
        isWip,
        pendingConflict: conflict
      };
      this.branches.push(branch);
      const headId = this.createCommit({
        branchId,
        parentIds: [mainBranch.headCommitId],
        developerId,
        message: commitMessage,
        filePath,
        diff,
        col,
        lane,
        testStatus: "untested",
        isBuggy,
        isHotfix,
        isMergeCommit: false,
        conflict
      });
      branch.headCommitId = headId;
      if (fixMessage && fixDiff) {
        this.fixMetadata.set(branchId, { message: fixMessage, diff: fixDiff });
      }
      return branch;
    }
    processScheduledEvents() {
      let changed = false;
      for (const ev of this.sprintConfig.events) {
        if (ev.triggered || ev.triggerTime > this.elapsed) continue;
        ev.triggered = true;
        changed = true;
        this.executeEvent(ev);
      }
      if (changed) {
        this.emit("change");
      }
    }
    executeEvent(ev) {
      if (ev.type === "spawn_branch") {
        const branch = this.spawnBranchInternal(
          ev.branchName,
          ev.developerId,
          ev.commitMessage,
          ev.filePath,
          ev.diff,
          Boolean(ev.isBuggy),
          Boolean(ev.isHotfix),
          Boolean(ev.isWip),
          ev.conflict,
          ev.fixMessage,
          ev.fixDiff
        );
        if (this.elapsed > 0.1) {
          this.emit("sfx", "commit");
          this.emit("toast", {
            commitId: branch.headCommitId,
            text: `${DEV_MAP[ev.developerId]?.handle ?? "dev"} branched ${ev.branchName}`,
            color: branch.color
          });
        }
      } else if (ev.type === "push_commit") {
        const branch = this.getBranchByName(ev.branchName);
        if (!branch || branch.merged) return;
        const col = this.nextCol++;
        const newId = this.createCommit({
          branchId: branch.id,
          parentIds: [branch.headCommitId],
          developerId: ev.developerId,
          message: ev.commitMessage,
          filePath: ev.filePath,
          diff: ev.diff,
          col,
          lane: branch.lane,
          testStatus: ev.isHotfix ? "passed" : "untested",
          isBuggy: Boolean(ev.isBuggy),
          isHotfix: Boolean(ev.isHotfix),
          isMergeCommit: false,
          conflict: ev.conflict
        });
        branch.headCommitId = newId;
        this.emit("sfx", "commit");
        this.emit("toast", {
          commitId: newId,
          text: ev.isHotfix ? "URGENT HOTFIX PUSHED!" : `New commit on ${branch.name}`,
          color: ev.isHotfix ? "#fbbf24" : branch.color
        });
        if (ev.isHotfix) {
          this.triggerConceptIfNew("cherry_pick");
        }
      }
    }
    step(dt) {
      const clampedDt = Math.min(Math.max(dt, 0), 0.1);
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        this.pulses[i].progress += clampedDt * 1.4;
        if (this.pulses[i].progress >= 1) {
          this.pulses.splice(i, 1);
        }
      }
      if (this.screen === "title") {
        this.demoTimer += clampedDt;
        if (this.demoTimer > 2.2) {
          this.demoTimer = 0;
          for (const c of this.commits) {
            if (c.parentIds.length > 0 && Math.random() < 0.45) {
              const b = this.getBranch(c.branchId);
              this.pulses.push({
                fromCommitId: c.parentIds[0],
                toCommitId: c.id,
                color: b?.color ?? "#22d3ee",
                progress: 0
              });
            }
          }
        }
        return;
      }
      if (this.paused || this.screen !== "playing") return;
      this.elapsed += clampedDt;
      this.processScheduledEvents();
      let stateChanged = false;
      for (const c of this.commits) {
        if (c.testStatus === "running") {
          c.testProgress += clampedDt * 1.25;
          if (c.testProgress >= 1) {
            c.testProgress = 1;
            stateChanged = true;
            const branch = this.getBranch(c.branchId);
            if (c.isBuggy) {
              c.testStatus = "failed";
              if (branch) {
                branch.locked = true;
                branch.fixTimer = branch.fixDuration;
              }
              this.emit("sfx", "test_fail");
              this.emit("toast", {
                commitId: c.id,
                text: "TESTS FAILED \u2014 BRANCH LOCKED!",
                color: "#fb7185"
              });
              this.triggerConceptIfNew("branch_lock");
            } else {
              c.testStatus = "passed";
              this.score += 50;
              this.emit("sfx", "test_pass");
              this.emit("toast", {
                commitId: c.id,
                text: "UNIT TESTS PASSED \u2713",
                color: "#34d399"
              });
            }
          }
        }
      }
      for (const b of this.branches) {
        if (b.locked && !b.merged && b.fixTimer > 0) {
          b.fixTimer -= clampedDt;
          if (b.fixTimer <= 0) {
            b.fixTimer = 0;
            this.pushAuthorFix(b);
            stateChanged = true;
          }
        }
      }
      if (stateChanged) {
        this.advanceTutorialCheck();
        this.emit("change");
      }
    }
    pushAuthorFix(branch) {
      const fixMeta = this.fixMetadata.get(branch.id) ?? {
        message: `Fix failing unit test on ${branch.name}`,
        diff: [{ type: "add", text: "// Patched failing assertion" }]
      };
      const col = this.nextCol++;
      const fixId = this.createCommit({
        branchId: branch.id,
        parentIds: [branch.headCommitId],
        developerId: branch.developerId,
        message: fixMeta.message,
        filePath: this.getCommit(branch.headCommitId)?.filePath ?? "src/fix.ts",
        diff: fixMeta.diff,
        col,
        lane: branch.lane,
        testStatus: "untested",
        isBuggy: false,
        isHotfix: false,
        isMergeCommit: false
      });
      branch.headCommitId = fixId;
      branch.locked = false;
      if (this.selectedCommitId && this.getCommit(this.selectedCommitId)?.branchId === branch.id) {
        this.selectedCommitId = fixId;
      }
      this.emit("sfx", "commit");
      this.emit("toast", {
        commitId: fixId,
        text: `${DEV_MAP[branch.developerId]?.name ?? "Author"} pushed fix! Re-test now`,
        color: "#34d399"
      });
    }
    nudgeAuthor(branchId) {
      const b = this.getBranch(branchId);
      if (!b || !b.locked || b.merged) return;
      b.fixTimer = Math.max(0.1, b.fixTimer - 2.5);
      this.emit("sfx", "select");
      this.emit("toast", {
        commitId: b.headCommitId,
        text: "Pinged author \u2014 fix coming faster!",
        color: "#fbbf24"
      });
      this.emit("change");
    }
    selectCommit(commitId) {
      this.selectedCommitId = commitId;
      if (commitId) {
        this.emit("sfx", "select");
        const commit = this.getCommit(commitId);
        if (commit && commit.branchId !== "main") {
          if (!this.seenConcepts.has("branch")) {
            this.triggerConceptIfNew("branch");
          } else {
            this.triggerConceptIfNew("commit");
          }
        }
      }
      this.advanceTutorialCheck();
      this.emit("change");
    }
    runUnitTests(commitId) {
      const commit = this.getCommit(commitId);
      if (!commit || commit.branchId === "main") return;
      const branch = this.getBranch(commit.branchId);
      if (!branch || branch.merged || branch.locked) return;
      if (commit.testStatus === "running" || commit.testStatus === "passed") return;
      commit.testStatus = "running";
      commit.testProgress = 0;
      this.emit("sfx", "test_run");
      this.triggerConceptIfNew("unit_test");
      this.emit("change");
    }
    cherryPickCommit(commitId) {
      const commit = this.getCommit(commitId);
      if (!commit || !commit.isHotfix || commit.cherryPickedToMain) return;
      const mainBranch = this.getBranch("main");
      commit.cherryPickedToMain = true;
      const col = this.nextCol++;
      const newMainId = this.createCommit({
        branchId: "main",
        parentIds: [mainBranch.headCommitId, commit.id],
        developerId: commit.developerId,
        message: `Cherry-pick: ${commit.message}`,
        filePath: commit.filePath,
        diff: commit.diff,
        col,
        lane: 0,
        testStatus: "passed",
        isBuggy: false,
        isHotfix: true,
        isMergeCommit: false
      });
      mainBranch.headCommitId = newMainId;
      this.hotfixesDone += 1;
      this.score += 180;
      this.morale = Math.min(100, this.morale + 5);
      this.selectedCommitId = newMainId;
      this.emit("sfx", "cherry_pick");
      this.emit("toast", {
        commitId: newMainId,
        text: "HOTFIX CHERRY-PICKED TO MAIN! +180",
        color: "#fbbf24"
      });
      this.advanceTutorialCheck();
      this.checkReadyForReleaseConcept();
      this.emit("change");
    }
    attemptMergeBranch(branchId) {
      const branch = this.getBranch(branchId);
      if (!branch || branch.id === "main" || branch.merged || branch.locked || branch.isWip) return;
      const head = this.getCommit(branch.headCommitId);
      if (!head || head.testStatus !== "passed") return;
      if (branch.pendingConflict) {
        this.activeConflictBranchId = branch.id;
        this.emit("sfx", "conflict");
        this.triggerConceptIfNew("merge_conflict");
        this.emit("conflictOpen", branch.id, branch.pendingConflict);
        this.emit("change");
        return;
      }
      this.completeMergeBranch(branch.id, false);
    }
    resolveConflict(branchId, choices) {
      const branch = this.getBranch(branchId);
      if (!branch || !branch.pendingConflict) return { ok: false, error: "No active conflict." };
      for (const hunk of branch.pendingConflict.hunks) {
        const picked = choices[hunk.id];
        if (!picked) {
          return { ok: false, error: `Choose a resolution for ${hunk.title}.` };
        }
        if (picked !== hunk.correctChoice) {
          this.cleanConflictStreak = 0;
          const hint = picked === "left" ? hunk.wrongHintLeft : picked === "right" ? hunk.wrongHintRight : hunk.wrongHintBoth;
          this.emit("sfx", "test_fail");
          return { ok: false, error: hint || "That drops a teammate's required code\u2014try another choice!" };
        }
      }
      branch.pendingConflict = void 0;
      this.activeConflictBranchId = null;
      this.cleanConflictStreak += 1;
      this.completeMergeBranch(branch.id, true);
      return { ok: true };
    }
    cancelConflict() {
      this.activeConflictBranchId = null;
      this.emit("change");
    }
    completeMergeBranch(branchId, wasConflict) {
      const branch = this.getBranch(branchId);
      const mainBranch = this.getBranch("main");
      if (!branch || branch.merged) return;
      const head = this.getCommit(branch.headCommitId);
      const col = this.nextCol++;
      const mergeId = this.createCommit({
        branchId: "main",
        parentIds: [mainBranch.headCommitId, head.id],
        developerId: branch.developerId,
        message: `Merge ${branch.name} into main`,
        filePath: head.filePath,
        diff: head.diff,
        col,
        lane: 0,
        testStatus: "passed",
        isBuggy: false,
        isHotfix: false,
        isMergeCommit: true
      });
      mainBranch.headCommitId = mergeId;
      branch.merged = true;
      this.mergesDone += 1;
      const pts = wasConflict ? 250 : 150;
      this.score += pts;
      this.morale = Math.min(100, this.morale + (wasConflict ? 8 : 5));
      this.selectedCommitId = mergeId;
      this.emit("sfx", "merge");
      this.emit("toast", {
        commitId: mergeId,
        text: wasConflict ? `CONFLICT RESOLVED & MERGED! +${pts}` : `MERGED TO MAIN! +${pts}`,
        color: "#34d399"
      });
      this.advanceTutorialCheck();
      this.checkReadyForReleaseConcept();
      this.emit("change");
    }
    canShipRelease() {
      if (this.screen !== "playing" || this.releaseShipped) return false;
      return this.mergesDone >= this.sprintConfig.targetMerges && this.hotfixesDone >= this.sprintConfig.targetHotfixes;
    }
    checkReadyForReleaseConcept() {
      if (this.canShipRelease()) {
        this.triggerConceptIfNew("green_release");
      }
    }
    shipRelease() {
      if (!this.canShipRelease()) return;
      const mainBranch = this.getBranch("main");
      const mainHead = this.getCommit(mainBranch.headCommitId);
      if (mainHead) {
        mainHead.releaseTag = this.sprintConfig.releaseVersion;
      }
      this.releaseShipped = true;
      const bonus = 400 + this.sprintNumber * 100 + this.cleanConflictStreak * 50;
      this.score += bonus;
      this.morale = Math.min(100, this.morale + 15);
      this.emit("sfx", "release");
      this.emit("confetti");
      if (mainHead) {
        this.emit("toast", {
          commitId: mainHead.id,
          text: `SHIPPED ${this.sprintConfig.releaseVersion} GREEN BUILD! +${bonus}`,
          color: "#34d399"
        });
      }
      this.emit("releaseShipped", {
        version: this.sprintConfig.releaseVersion,
        sprint: this.sprintNumber,
        scoreDelta: bonus,
        morale: this.morale,
        cleanStreak: this.cleanConflictStreak
      });
      this.emit("change");
    }
    advanceTutorialCheck() {
      if (!this.tutorialActive) return;
      const maya = this.getBranchByName("feat/dark-mode");
      const devon = this.getBranchByName("feat/sound-fx");
      const leo = this.getBranchByName("feat/touch-gestures");
      const selected = this.getCommit(this.selectedCommitId);
      if (this.tutorialStep === 0 && selected && maya && selected.branchId === maya.id) {
        this.tutorialStep = 1;
      }
      if (this.tutorialStep <= 1 && maya?.merged) {
        this.tutorialStep = 2;
      }
      if (this.tutorialStep <= 2 && devon?.merged) {
        this.tutorialStep = 3;
      }
      if (this.tutorialStep <= 3 && this.hotfixesDone >= 1) {
        this.tutorialStep = 4;
      }
      if (this.tutorialStep <= 4 && leo?.merged) {
        this.tutorialStep = 5;
      }
      if (this.tutorialStep < TUTORIAL_STEPS.length && this.canShipRelease()) {
        this.tutorialStep = 5;
      }
    }
    getActiveTutorialStep() {
      if (!this.tutorialActive || this.releaseShipped) return null;
      return TUTORIAL_STEPS[this.tutorialStep] ?? null;
    }
  };

  // src/graphRenderer.ts
  var COL_SPACING = 128;
  var LANE_SPACING = 76;
  var NODE_RADIUS = 17;
  var GraphRenderer = class {
    canvas;
    ctx;
    sim;
    width = 1280;
    height = 720;
    dpr = 1;
    camX = 180;
    camY = 0;
    targetCamX = 180;
    targetCamY = 0;
    zoom = 1;
    targetZoom = 1;
    isDragging = false;
    dragMoved = false;
    lastPointerX = 0;
    lastPointerY = 0;
    hoveredCommitId = null;
    animTime = 0;
    confetti = [];
    toasts = [];
    resizeHandler;
    constructor(canvas, sim) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable");
      this.ctx = ctx;
      this.sim = sim;
      this.resizeHandler = () => this.resize();
      window.addEventListener("resize", this.resizeHandler);
      this.resize();
      this.bindInputs();
      this.sim.on("toast", ({ commitId, text, color }) => {
        const c = this.sim.getCommit(commitId);
        if (!c) return;
        const pos = this.commitWorldPos(c);
        this.toasts.push({
          x: pos.x,
          y: pos.y - 28,
          text,
          color,
          life: 0,
          maxLife: 2.3
        });
      });
      this.sim.on("confetti", () => this.spawnConfetti());
    }
    destroy() {
      window.removeEventListener("resize", this.resizeHandler);
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      if (this.width < 520 && this.targetZoom > 0.85) {
        this.targetZoom = 0.78;
        this.zoom = 0.78;
      }
    }
    commitWorldPos(c) {
      return {
        x: c.col * COL_SPACING,
        y: c.lane * LANE_SPACING
      };
    }
    worldToScreen(wx, wy) {
      const cx = this.width * 0.48;
      const cy = this.height * 0.53;
      return {
        x: (wx - this.camX) * this.zoom + cx,
        y: (wy - this.camY) * this.zoom + cy
      };
    }
    screenToWorld(sx, sy) {
      const cx = this.width * 0.48;
      const cy = this.height * 0.53;
      return {
        x: (sx - cx) / this.zoom + this.camX,
        y: (sy - cy) / this.zoom + this.camY
      };
    }
    focusCommit(commitId) {
      const c = this.sim.getCommit(commitId);
      if (!c) return;
      const pos = this.commitWorldPos(c);
      this.targetCamX = pos.x + 40;
      this.targetCamY = pos.y;
    }
    centerOnLatest() {
      if (this.sim.commits.length === 0) return;
      let maxCol = 0;
      for (const c of this.sim.commits) {
        if (c.col > maxCol) maxCol = c.col;
      }
      this.targetCamX = Math.max(120, (maxCol - 1.4) * COL_SPACING);
      this.targetCamY = 0;
    }
    adjustZoom(delta) {
      this.targetZoom = Math.min(1.55, Math.max(0.52, this.targetZoom + delta));
    }
    panBy(dx, dy) {
      this.targetCamX += dx / this.zoom;
      this.targetCamY += dy / this.zoom;
    }
    spawnConfetti() {
      const colors = ["#22d3ee", "#34d399", "#fbbf24", "#f472b6", "#a78bfa", "#38bdf8"];
      for (let i = 0; i < 95; i++) {
        const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.5;
        const speed = 220 + Math.random() * 440;
        this.confetti.push({
          x: this.width * (0.25 + Math.random() * 0.5),
          y: this.height * 0.55,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 120,
          size: 6 + Math.random() * 7,
          color: colors[i % colors.length],
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 10,
          life: 0,
          maxLife: 2.4 + Math.random() * 1.2
        });
      }
    }
    hitTestCommit(sx, sy) {
      const hitRadius = (NODE_RADIUS + 14) * Math.max(0.85, this.zoom);
      let closest = null;
      let bestDist = hitRadius;
      for (const c of this.sim.commits) {
        const wp = this.commitWorldPos(c);
        const sp = this.worldToScreen(wp.x, wp.y);
        const dist = Math.hypot(sp.x - sx, sp.y - sy);
        if (dist < bestDist) {
          bestDist = dist;
          closest = c;
        }
      }
      return closest;
    }
    bindInputs() {
      this.canvas.addEventListener("pointerdown", (e) => {
        this.isDragging = true;
        this.dragMoved = false;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.canvas.setPointerCapture(e.pointerId);
        this.canvas.classList.add("dragging");
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (this.isDragging) {
          const dx = e.clientX - this.lastPointerX;
          const dy = e.clientY - this.lastPointerY;
          if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
          this.targetCamX -= dx / this.zoom;
          this.targetCamY -= dy / this.zoom;
          this.camX = this.targetCamX;
          this.camY = this.targetCamY;
          this.lastPointerX = e.clientX;
          this.lastPointerY = e.clientY;
        } else {
          const hit = this.hitTestCommit(e.clientX, e.clientY);
          this.hoveredCommitId = hit ? hit.id : null;
          this.canvas.style.cursor = hit ? "pointer" : "grab";
        }
      });
      const endDrag = (e) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        this.canvas.classList.remove("dragging");
        if (!this.dragMoved && this.sim.screen === "playing") {
          const hit = this.hitTestCommit(e.clientX, e.clientY);
          if (hit) {
            this.sim.selectCommit(hit.id);
          } else {
            this.sim.selectCommit(null);
          }
        }
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
      this.canvas.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          const delta = e.deltaY > 0 ? -0.1 : 0.1;
          this.adjustZoom(delta);
        },
        { passive: false }
      );
    }
    render(dt) {
      this.animTime += dt;
      const lerp = Math.min(1, dt * 8);
      this.camX += (this.targetCamX - this.camX) * lerp;
      this.camY += (this.targetCamY - this.camY) * lerp;
      this.zoom += (this.targetZoom - this.zoom) * lerp;
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawBackgroundGrid(ctx);
      this.drawMainRailGuide(ctx);
      this.drawBranchPipes(ctx);
      this.drawEnergyPulses(ctx);
      this.drawCommitNodes(ctx);
      this.drawBranchLabels(ctx);
      this.drawToasts(ctx, dt);
      this.drawConfetti(ctx, dt);
      ctx.restore();
    }
    drawBackgroundGrid(ctx) {
      const bgGrad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.45,
        40,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.8
      );
      bgGrad.addColorStop(0, "#101a35");
      bgGrad.addColorStop(1, "#070b16");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.width, this.height);
      const step = 44 * this.zoom;
      if (step > 12) {
        const origin = this.worldToScreen(0, 0);
        const offsetX = (origin.x % step + step) % step;
        const offsetY = (origin.y % step + step) % step;
        ctx.strokeStyle = "rgba(56, 189, 248, 0.065)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = offsetX; x < this.width; x += step) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, this.height);
        }
        for (let y = offsetY; y < this.height; y += step) {
          ctx.moveTo(0, y);
          ctx.lineTo(this.width, y);
        }
        ctx.stroke();
      }
    }
    drawMainRailGuide(ctx) {
      const y0 = this.worldToScreen(0, 0).y;
      ctx.save();
      ctx.strokeStyle = "rgba(34, 211, 238, 0.16)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.lineTo(this.width, y0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillStyle = "rgba(34, 211, 238, 0.65)";
      ctx.fillText("MAIN RELEASE RAIL", 16, y0 - 8);
      ctx.restore();
    }
    drawPipeCurve(ctx, x1, y1, x2, y2, color, dashed, thick) {
      const midX = (x1 + x2) * 0.5;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = (thick ? 4.5 : 3) * this.zoom;
      ctx.shadowColor = color;
      ctx.shadowBlur = thick ? 14 : 9;
      if (dashed) ctx.setLineDash([7 * this.zoom, 6 * this.zoom]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(midX, y1, midX, y2, x2, y2);
      ctx.stroke();
      ctx.restore();
    }
    drawBranchPipes(ctx) {
      for (const c of this.sim.commits) {
        const to = this.worldToScreen(c.col * COL_SPACING, c.lane * LANE_SPACING);
        const branch = this.sim.getBranch(c.branchId);
        const color = branch?.color ?? "#22d3ee";
        for (let i = 0; i < c.parentIds.length; i++) {
          const parent = this.sim.getCommit(c.parentIds[i]);
          if (!parent) continue;
          const from = this.worldToScreen(parent.col * COL_SPACING, parent.lane * LANE_SPACING);
          const isCherryCurve = c.branchId === "main" && i === 1 && c.isHotfix;
          const isMergeCurve = c.branchId === "main" && i === 1 && c.isMergeCommit;
          const parentBranch = this.sim.getBranch(parent.branchId);
          const pipeColor = isCherryCurve ? "#fbbf24" : isMergeCurve ? parentBranch?.color ?? "#34d399" : color;
          this.drawPipeCurve(
            ctx,
            from.x,
            from.y,
            to.x,
            to.y,
            pipeColor,
            isCherryCurve,
            c.branchId === "main" && i === 0
          );
        }
      }
    }
    drawEnergyPulses(ctx) {
      for (const p of this.sim.pulses) {
        const fromC = this.sim.getCommit(p.fromCommitId);
        const toC = this.sim.getCommit(p.toCommitId);
        if (!fromC || !toC) continue;
        const a = this.worldToScreen(fromC.col * COL_SPACING, fromC.lane * LANE_SPACING);
        const b = this.worldToScreen(toC.col * COL_SPACING, toC.lane * LANE_SPACING);
        const t = p.progress;
        const mt = 1 - t;
        const midX = (a.x + b.x) * 0.5;
        const x = mt * mt * mt * a.x + 3 * mt * mt * t * midX + 3 * mt * t * t * midX + t * t * t * b.x;
        const y = mt * mt * mt * a.y + 3 * mt * mt * t * a.y + 3 * mt * t * t * b.y + t * t * t * b.y;
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(x, y, 5 * this.zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    drawCommitNodes(ctx) {
      const activeTut = this.sim.getActiveTutorialStep();
      for (const c of this.sim.commits) {
        const sp = this.worldToScreen(c.col * COL_SPACING, c.lane * LANE_SPACING);
        const branch = this.sim.getBranch(c.branchId);
        const color = branch?.color ?? "#22d3ee";
        const r = NODE_RADIUS * this.zoom;
        const isSelected = this.sim.selectedCommitId === c.id;
        const isHovered = this.hoveredCommitId === c.id;
        const isTutorialTarget = activeTut && activeTut.highlightBranchName && branch?.name === activeTut.highlightBranchName && (activeTut.highlightAction === "cherry_pick" && c.isHotfix && !c.cherryPickedToMain || activeTut.highlightAction !== "cherry_pick" && branch.headCommitId === c.id);
        if (isTutorialTarget) {
          const pulse = 1 + 0.25 * Math.sin(this.animTime * 5.5);
          ctx.save();
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 2.5 * this.zoom;
          ctx.shadowColor = "#fbbf24";
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, r * 1.45 * pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        if (isSelected || isHovered) {
          ctx.save();
          ctx.strokeStyle = isSelected ? "#ffffff" : "rgba(255,255,255,0.55)";
          ctx.lineWidth = (isSelected ? 3 : 2) * this.zoom;
          ctx.shadowColor = color;
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, r + 5 * this.zoom, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.fillStyle = "#0c152a";
        ctx.strokeStyle = c.testStatus === "failed" ? "#fb7185" : c.isHotfix ? "#fbbf24" : color;
        ctx.lineWidth = 3.2 * this.zoom;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        if (c.testStatus === "running") {
          ctx.save();
          ctx.strokeStyle = "#34d399";
          ctx.lineWidth = 4 * this.zoom;
          ctx.beginPath();
          ctx.arc(
            sp.x,
            sp.y,
            r + 4 * this.zoom,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * c.testProgress
          );
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (c.testStatus === "failed") {
          ctx.font = `700 ${Math.round(13 * this.zoom)}px "Chakra Petch", sans-serif`;
          ctx.fillStyle = "#fb7185";
          ctx.fillText("LOCK", sp.x, sp.y);
        } else if (c.isHotfix && !c.cherryPickedToMain && c.branchId !== "main") {
          ctx.font = `700 ${Math.round(15 * this.zoom)}px "Chakra Petch", sans-serif`;
          ctx.fillStyle = "#fbbf24";
          ctx.fillText("\u2605", sp.x, sp.y + 1);
        } else if (c.testStatus === "passed" && c.branchId !== "main" && branch?.pendingConflict) {
          ctx.font = `700 ${Math.round(13 * this.zoom)}px "Space Mono", monospace`;
          ctx.fillStyle = "#f472b6";
          ctx.fillText("\u26A1", sp.x, sp.y + 1);
        } else {
          const dev = DEV_MAP[c.developerId];
          ctx.font = `700 ${Math.round(11 * this.zoom)}px "Space Mono", monospace`;
          ctx.fillStyle = "#e2e8f0";
          ctx.fillText(dev?.initials ?? "DV", sp.x, sp.y + 0.5);
        }
        ctx.restore();
        if (c.branchId !== "main") {
          const px = sp.x + r * 0.78;
          const py = sp.y - r * 0.78;
          ctx.save();
          ctx.beginPath();
          ctx.arc(px, py, 6.2 * this.zoom, 0, Math.PI * 2);
          if (c.testStatus === "passed") {
            ctx.fillStyle = "#10b981";
            ctx.fill();
            ctx.fillStyle = "#042117";
            ctx.font = `700 ${Math.round(9 * this.zoom)}px sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("\u2713", px, py + 0.5);
          } else if (c.testStatus === "failed") {
            ctx.fillStyle = "#f43f5e";
            ctx.fill();
            ctx.fillStyle = "#fff";
            ctx.font = `700 ${Math.round(9 * this.zoom)}px sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("!", px, py + 0.5);
          }
          ctx.restore();
        }
        if (c.releaseTag) {
          ctx.save();
          const tagY = sp.y + r + 15 * this.zoom;
          const label = `RELEASE ${c.releaseTag}`;
          ctx.font = `700 ${Math.round(11 * this.zoom)}px "Space Mono", monospace`;
          const tw = ctx.measureText(label).width + 14 * this.zoom;
          const th = 20 * this.zoom;
          ctx.fillStyle = "rgba(16, 185, 129, 0.22)";
          ctx.strokeStyle = "#34d399";
          ctx.lineWidth = 1.5;
          this.roundRect(ctx, sp.x - tw / 2, tagY - th / 2, tw, th, 6 * this.zoom);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#a7f3d0";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(label, sp.x, tagY + 0.5);
          ctx.restore();
        }
      }
    }
    drawBranchLabels(ctx) {
      for (const b of this.sim.branches) {
        if (b.id === "main" || b.merged) continue;
        const head = this.sim.getCommit(b.headCommitId);
        if (!head) continue;
        const sp = this.worldToScreen(head.col * COL_SPACING, head.lane * LANE_SPACING);
        const labelY = b.lane < 0 ? sp.y - 30 * this.zoom : sp.y + 30 * this.zoom;
        const badge = b.locked ? `\u{1F512} ${b.name}` : b.isWip ? `WIP \u2022 ${b.name}` : b.pendingConflict && head.testStatus === "passed" ? `\u26A1 ${b.name}` : b.name;
        ctx.save();
        ctx.font = `700 ${Math.max(10, Math.round(11.5 * this.zoom))}px "Space Mono", monospace`;
        const tw = ctx.measureText(badge).width + 14;
        const th = 22;
        ctx.fillStyle = "rgba(10, 17, 34, 0.9)";
        ctx.strokeStyle = b.locked ? "#fb7185" : b.color;
        ctx.lineWidth = 1.4;
        this.roundRect(ctx, sp.x - tw / 2, labelY - th / 2, tw, th, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = b.locked ? "#fda4af" : "#edf4ff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badge, sp.x, labelY + 0.5);
        ctx.restore();
      }
    }
    drawToasts(ctx, dt) {
      for (let i = this.toasts.length - 1; i >= 0; i--) {
        const t = this.toasts[i];
        t.life += dt;
        if (t.life >= t.maxLife) {
          this.toasts.splice(i, 1);
          continue;
        }
        const alpha = Math.min(1, (t.maxLife - t.life) * 1.4);
        const sp = this.worldToScreen(t.x, t.y - t.life * 22);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 13px "Chakra Petch", sans-serif';
        const tw = ctx.measureText(t.text).width + 16;
        ctx.fillStyle = "rgba(9, 14, 28, 0.92)";
        ctx.strokeStyle = t.color;
        ctx.lineWidth = 1.5;
        this.roundRect(ctx, sp.x - tw / 2, sp.y - 12, tw, 24, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = t.color;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(t.text, sp.x, sp.y + 0.5);
        ctx.restore();
      }
    }
    drawConfetti(ctx, dt) {
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const p = this.confetti[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.confetti.splice(i, 1);
          continue;
        }
        p.vy += 460 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        const alpha = Math.min(1, (p.maxLife - p.life) * 1.5);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  };

  // src/ui.ts
  var WorkspaceUI = class {
    root;
    sim;
    renderer;
    save;
    onSaveNeeded;
    activeModal = null;
    conceptQueue = [];
    activeConcept = null;
    activeConflict = null;
    conflictChoices = {};
    conflictError = "";
    releaseInfo = null;
    constructor(root, sim, renderer, save, onSaveNeeded) {
      this.root = root;
      this.sim = sim;
      this.renderer = renderer;
      this.save = save;
      this.onSaveNeeded = onSaveNeeded;
      this.sim.on("change", () => this.render());
      this.sim.on("concept", (id) => {
        if (!this.save.seenConcepts.includes(id)) {
          this.save.seenConcepts.push(id);
          this.onSaveNeeded();
        }
        if (this.activeModal === null) {
          this.activeConcept = id;
          this.activeModal = "concept";
          this.render();
        } else if (!this.conceptQueue.includes(id) && this.activeConcept !== id) {
          this.conceptQueue.push(id);
        }
      });
      this.sim.on("conflictOpen", (branchId, spec) => {
        this.activeConflict = { branchId, spec };
        this.conflictChoices = {};
        this.conflictError = "";
        this.activeModal = "conflict";
        this.render();
      });
      this.sim.on("releaseShipped", (payload) => {
        this.releaseInfo = payload;
        this.activeModal = "release";
        if (payload.sprint >= this.save.highestSprint) {
          this.save.highestSprint = payload.sprint + 1;
        }
        if (payload.sprint === 1) {
          this.save.completedTutorial = true;
        }
        if (this.sim.score > this.save.highScore) {
          this.save.highScore = this.sim.score;
        }
        this.onSaveNeeded();
        this.render();
      });
      this.render();
    }
    dismissModal() {
      if (this.activeModal === "conflict") {
        this.sim.cancelConflict();
        this.activeConflict = null;
      }
      this.activeModal = null;
      this.activeConcept = null;
      if (this.conceptQueue.length > 0 && this.sim.screen === "playing") {
        this.activeConcept = this.conceptQueue.shift();
        this.activeModal = "concept";
      }
      this.render();
    }
    escapeHtml(str) {
      return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    render() {
      if (this.sim.screen === "title") {
        this.renderTitle();
        return;
      }
      const canShip = this.sim.canShipRelease();
      const tut = this.sim.getActiveTutorialStep();
      const selected = this.sim.getCommit(this.sim.selectedCommitId);
      const activeDevs = DEVELOPERS.slice(0, this.sim.sprintConfig.activeDevCount);
      this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-group">
          <div class="hud-plate interactive">
            <span class="sprint-badge">SPRINT ${this.sim.sprintNumber} \u2022 ${this.sim.sprintConfig.releaseVersion}</span>
            <div class="goal-pills">
              <span class="goal-pill ${this.sim.mergesDone >= this.sim.sprintConfig.targetMerges ? "done" : ""}">
                Merges ${this.sim.mergesDone}/${this.sim.sprintConfig.targetMerges}
              </span>
              <span class="goal-pill ${this.sim.hotfixesDone >= this.sim.sprintConfig.targetHotfixes ? "done" : ""}">
                Hotfixes ${this.sim.hotfixesDone}/${this.sim.sprintConfig.targetHotfixes}
              </span>
            </div>
          </div>
          <div class="hud-plate interactive">
            <div class="morale-wrap" title="Team Morale rises on clean merges and green releases">
              <span>Morale</span>
              <div class="morale-bar"><div class="morale-fill" style="width:${this.sim.morale}%"></div></div>
              <span>${this.sim.morale}%</span>
            </div>
            <span class="score-readout">${this.sim.score} pts</span>
          </div>
        </div>

        <div class="hud-group">
          <button id="btn-ship" class="btn interactive ${canShip ? "btn-emerald pulse" : ""}" ${canShip ? "" : "disabled"}>
            ${canShip ? `\u{1F680} Ship Release ${this.sim.sprintConfig.releaseVersion}` : `Ship ${this.sim.sprintConfig.releaseVersion}`}
          </button>
          <button id="btn-glossary" class="btn btn-icon interactive" title="Git Concepts Glossary">? Guide</button>
          <button id="btn-mute" class="btn btn-icon interactive" title="Toggle Sound">${isMuted() ? "Audio Off" : "Audio On"}</button>
        </div>
      </div>

      ${tut ? `
        <div class="tutorial-banner interactive">
          <div>
            <div class="tutorial-step-tag">${tut.title}</div>
            <div class="tutorial-text">${tut.instruction}</div>
          </div>
        </div>
      ` : ""}

      <div class="workspace-bottom">
        <div class="left-stack">
          <div class="camera-controls interactive">
            <button id="btn-center" class="btn btn-icon" title="Center Graph">\u2316 Center</button>
            <button id="btn-zoom-in" class="btn btn-icon" title="Zoom In">+</button>
            <button id="btn-zoom-out" class="btn btn-icon" title="Zoom Out">\u2212</button>
          </div>
          <div class="roster-panel interactive">
            <div class="roster-header">
              <span>Active Developers (${activeDevs.length}/10)</span>
              <span>Click to locate</span>
            </div>
            <div class="roster-grid">
              ${activeDevs.map((dev) => {
        const devBranch = this.sim.branches.find((b) => b.developerId === dev.id && b.id !== "main" && !b.merged);
        const isLocked = devBranch?.locked ?? false;
        return `
                    <button class="dev-chip ${isLocked ? "locked" : ""}" data-dev-id="${dev.id}" title="${dev.name} \u2014 ${dev.role}">
                      <span class="dev-dot" style="background:${dev.color}"></span>
                      <span>${dev.handle}</span>
                      ${isLocked ? "<span>\u{1F512}</span>" : ""}
                    </button>
                  `;
      }).join("")}
            </div>
          </div>
        </div>

        ${this.renderInspectorHtml(selected)}
      </div>

      ${this.renderModalHtml()}
    `;
      this.bindGameplayEvents();
    }
    renderTitle() {
      const canContinue = this.save.highestSprint > 1;
      this.root.innerHTML = `
      <div class="title-backdrop">
        <div class="title-card">
          <span class="sprint-badge">OPEN-SOURCE RELEASE SIMULATOR</span>
          <h1 class="title-logo">COMMIT GRAPH ARCHITECT</h1>
          <p class="title-sub">
            Guide 10 teammates editing the same app at once. Run automated unit tests, lock broken builds, cherry-pick urgent bugfixes, resolve side-by-side merge conflicts, and ship green releases!
          </p>
          <div class="title-pill-row">
            <span class="feature-pill">10-Dev Commit Graph</span>
            <span class="feature-pill">CI Unit Tests & Locks</span>
            <span class="feature-pill">Cherry-Pick Hotfixes</span>
            <span class="feature-pill">Side-by-Side Diffs</span>
          </div>
          <div class="title-actions">
            <button id="btn-start-tutorial" class="btn btn-primary">
              ${canContinue ? "Start Sprint 1" : "Start Game"}
            </button>
            ${canContinue ? `<button id="btn-continue" class="btn btn-emerald">Continue Sprint ${this.save.highestSprint}</button>` : ""}
          </div>
          ${this.save.highScore > 0 ? `<div style="font-family:var(--font-mono);font-size:12px;color:var(--amber);">Best Score: ${this.save.highScore} pts</div>` : ""}
        </div>
      </div>
    `;
      const startBtn = this.root.querySelector("#btn-start-tutorial");
      startBtn?.addEventListener("click", () => {
        unlockAndStartBgm();
        this.sim.startSprint(1, this.save.seenConcepts);
        this.renderer.centerOnLatest();
      });
      const contBtn = this.root.querySelector("#btn-continue");
      contBtn?.addEventListener("click", () => {
        unlockAndStartBgm();
        this.sim.startSprint(this.save.highestSprint, this.save.seenConcepts);
        this.renderer.centerOnLatest();
      });
    }
    renderInspectorHtml(selected) {
      if (!selected) {
        return `
        <div class="inspector-panel interactive">
          <div class="inspector-msg">Tap any commit node on the graph</div>
          <div class="inspector-meta">
            <span>Inspect diffs, run automated unit tests, cherry-pick \u2605 hotfixes, or merge green branches to <strong>main</strong>.</span>
          </div>
        </div>
      `;
      }
      const branch = this.sim.getBranch(selected.branchId);
      const dev = DEV_MAP[selected.developerId];
      const isMain = selected.branchId === "main";
      const isHead = branch?.headCommitId === selected.id;
      let statusBadge = `<span class="status-badge status-untested">Untested</span>`;
      if (isMain) statusBadge = `<span class="status-badge status-merged">On Main</span>`;
      else if (selected.testStatus === "running") statusBadge = `<span class="status-badge status-running">Testing...</span>`;
      else if (selected.testStatus === "passed") statusBadge = `<span class="status-badge status-passed">CI Passed \u2713</span>`;
      else if (selected.testStatus === "failed") statusBadge = `<span class="status-badge status-failed">Locked \u2022 Failed</span>`;
      const actions = [];
      if (!isMain && branch && !branch.merged) {
        if (selected.isHotfix && !selected.cherryPickedToMain) {
          actions.push(`<button id="act-cherry" class="btn btn-amber">\u2605 Cherry-Pick to Main</button>`);
        }
        if (branch.locked) {
          const secs = Math.ceil(branch.fixTimer);
          actions.push(
            `<button id="act-nudge" class="btn btn-amber">\u{1F512} Locked \u2014 Nudge ${dev?.handle ?? "Author"} (${secs}s)</button>`
          );
        } else if (isHead && !branch.isWip) {
          if (selected.testStatus === "untested") {
            actions.push(`<button id="act-test" class="btn btn-primary">\u25B6 Run Unit Tests</button>`);
          } else if (selected.testStatus === "running") {
            actions.push(`<button class="btn" disabled>Running CI Suite...</button>`);
          } else if (selected.testStatus === "passed") {
            const hasConflict = Boolean(branch.pendingConflict);
            actions.push(
              `<button id="act-merge" class="btn ${hasConflict ? "btn-magenta" : "btn-emerald"}">${hasConflict ? "\u26A1 Resolve Conflict & Merge" : "\u2713 Merge to Main"}</button>`
            );
          }
        } else if (branch.isWip && !selected.isHotfix) {
          actions.push(`<button class="btn" disabled>WIP Branch (Don't Merge Yet)</button>`);
        }
      }
      const diffLinesHtml = selected.diff.map((line) => {
        const prefix = line.type === "add" ? "+" : line.type === "del" ? "-" : " ";
        const cls = line.type === "add" ? "diff-add" : line.type === "del" ? "diff-del" : "diff-ctx";
        return `<div class="diff-line ${cls}">${prefix} ${this.escapeHtml(line.text)}</div>`;
      }).join("");
      return `
      <div class="inspector-panel interactive">
        <div class="inspector-head">
          <div class="inspector-branch" style="color:${branch?.color ?? "#22d3ee"}">
            <span>${this.escapeHtml(branch?.name ?? "main")}</span>
            <span class="hash-tag">#${selected.hash}</span>
          </div>
          ${statusBadge}
        </div>
        <div class="inspector-msg">${this.escapeHtml(selected.message)}</div>
        <div class="inspector-meta">
          <span>Author: <strong>${this.escapeHtml(dev?.name ?? "Team")}</strong> (${dev?.handle ?? "@dev"})</span>
          ${selected.isHotfix ? `<span class="status-badge status-hotfix">\u2605 Urgent Hotfix</span>` : ""}
        </div>
        <div class="diff-box">
          <div class="diff-file">${this.escapeHtml(selected.filePath)}</div>
          ${diffLinesHtml}
        </div>
        ${actions.length > 0 ? `<div class="inspector-actions">${actions.join("")}</div>` : ""}
      </div>
    `;
    }
    renderModalHtml() {
      if (this.activeModal === "concept" && this.activeConcept) {
        const card = CONCEPT_CARDS[this.activeConcept];
        return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-eyebrow">NEW CONCEPT \u2022 ${card.tag}</div>
            <h2 class="modal-title">${card.title}</h2>
            <p class="modal-body">${card.plainEnglish}</p>
            <div class="real-world-box">${card.realWorld}</div>
            <div style="display:flex;justify-content:flex-end;">
              <button id="btn-modal-close" class="btn btn-primary">Got It!</button>
            </div>
          </div>
        </div>
      `;
      }
      if (this.activeModal === "conflict" && this.activeConflict) {
        const { spec } = this.activeConflict;
        return `
        <div class="modal-backdrop">
          <div class="modal-card wide">
            <div class="modal-eyebrow">SIDE-BY-SIDE MERGE CONFLICT RESOLVER</div>
            <h2 class="modal-title">Resolve Conflict in ${this.escapeHtml(spec.filePath)}</h2>
            <div class="conflict-goal">${this.escapeHtml(spec.goalSummary)}</div>

            ${spec.hunks.map((h) => {
          const picked = this.conflictChoices[h.id];
          const previewLines = picked === "left" ? h.leftLines : picked === "right" ? h.rightLines : picked === "both" ? h.combinedLines : ["// Choose an option above to preview merged code..."];
          return `
                  <div class="hunk-card">
                    <div style="font-weight:700;font-size:14px;color:var(--amber);">${this.escapeHtml(h.title)}</div>
                    <div class="hunk-sides">
                      <div class="code-pane left">
                        <div class="code-pane-head" style="color:var(--cyan);">
                          <span>${this.escapeHtml(h.leftLabel)}</span>
                          <span>${this.escapeHtml(h.leftAuthor)}</span>
                        </div>
                        ${h.leftLines.map((l) => `<div>${this.escapeHtml(l)}</div>`).join("")}
                      </div>
                      <div class="code-pane right">
                        <div class="code-pane-head" style="color:var(--magenta);">
                          <span>${this.escapeHtml(h.rightLabel)}</span>
                          <span>${this.escapeHtml(h.rightAuthor)}</span>
                        </div>
                        ${h.rightLines.map((l) => `<div>${this.escapeHtml(l)}</div>`).join("")}
                      </div>
                    </div>
                    <div class="choice-row">
                      <button class="choice-btn ${picked === "left" ? "selected" : ""}" data-hunk="${h.id}" data-choice="left">Keep Current (main)</button>
                      <button class="choice-btn ${picked === "right" ? "selected" : ""}" data-hunk="${h.id}" data-choice="right">Keep Incoming</button>
                      <button class="choice-btn ${picked === "both" ? "selected" : ""}" data-hunk="${h.id}" data-choice="both">Combine Both</button>
                    </div>
                    <div class="merged-preview">${previewLines.map((l) => this.escapeHtml(l)).join("\n")}</div>
                  </div>
                `;
        }).join("")}

            ${this.conflictError ? `<div class="conflict-feedback">\u26A0\uFE0F ${this.escapeHtml(this.conflictError)}</div>` : ""}

            <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;">
              <button id="btn-conflict-cancel" class="btn">Cancel</button>
              <button id="btn-conflict-apply" class="btn btn-emerald">Apply Resolution & Merge</button>
            </div>
          </div>
        </div>
      `;
      }
      if (this.activeModal === "glossary") {
        const cards = Object.values(CONCEPT_CARDS);
        return `
        <div class="modal-backdrop">
          <div class="modal-card wide">
            <div class="modal-eyebrow">DEVELOPER FIELD GUIDE</div>
            <h2 class="modal-title">Git & Release Engineering Glossary</h2>
            <div class="glossary-list">
              ${cards.map(
          (c) => `
                  <div class="glossary-item">
                    <h4>${c.title}</h4>
                    <p>${c.plainEnglish}</p>
                  </div>
                `
        ).join("")}
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <button id="btn-modal-close" class="btn btn-primary">Back to Graph</button>
            </div>
          </div>
        </div>
      `;
      }
      if (this.activeModal === "release" && this.releaseInfo) {
        const nextSprint = this.releaseInfo.sprint + 1;
        return `
        <div class="modal-backdrop">
          <div class="modal-card" style="text-align:center;align-items:center;">
            <div class="modal-eyebrow" style="color:var(--emerald);">GREEN-BUILD RELEASE SHIPPED!</div>
            <h2 class="modal-title">\u{1F389} Release ${this.releaseInfo.version} Live!</h2>
            <p class="modal-body">
              All automated unit tests passed, every merge conflict was resolved cleanly, and your team is cheering!
            </p>
            <div class="title-pill-row">
              <span class="feature-pill" style="color:var(--emerald);">Team Morale: ${this.releaseInfo.morale}%</span>
              <span class="feature-pill" style="color:var(--amber);">Release Bonus: +${this.releaseInfo.scoreDelta} pts</span>
              <span class="feature-pill" style="color:var(--cyan);">Total Score: ${this.sim.score} pts</span>
            </div>
            <div class="title-actions">
              <button id="btn-next-sprint" class="btn btn-emerald">Start Sprint ${nextSprint} \u2192</button>
            </div>
          </div>
        </div>
      `;
      }
      return "";
    }
    bindGameplayEvents() {
      this.root.querySelector("#btn-ship")?.addEventListener("click", () => {
        unlockAndStartBgm();
        this.sim.shipRelease();
      });
      this.root.querySelector("#btn-glossary")?.addEventListener("click", () => {
        unlockAndStartBgm();
        this.activeModal = "glossary";
        this.render();
      });
      this.root.querySelector("#btn-mute")?.addEventListener("click", () => {
        unlockAndStartBgm();
        toggleMute();
        this.render();
      });
      this.root.querySelector("#btn-center")?.addEventListener("click", () => {
        this.renderer.centerOnLatest();
      });
      this.root.querySelector("#btn-zoom-in")?.addEventListener("click", () => {
        this.renderer.adjustZoom(0.16);
      });
      this.root.querySelector("#btn-zoom-out")?.addEventListener("click", () => {
        this.renderer.adjustZoom(-0.16);
      });
      this.root.querySelectorAll("[data-dev-id]").forEach((el) => {
        el.addEventListener("click", () => {
          const devId = el.dataset.devId;
          if (!devId) return;
          const b = this.sim.branches.find((br) => br.developerId === devId && br.id !== "main" && !br.merged);
          if (b) {
            this.sim.selectCommit(b.headCommitId);
            this.renderer.focusCommit(b.headCommitId);
          }
        });
      });
      const selected = this.sim.getCommit(this.sim.selectedCommitId);
      if (selected) {
        this.root.querySelector("#act-test")?.addEventListener("click", () => {
          unlockAndStartBgm();
          this.sim.runUnitTests(selected.id);
        });
        this.root.querySelector("#act-cherry")?.addEventListener("click", () => {
          unlockAndStartBgm();
          this.sim.cherryPickCommit(selected.id);
        });
        this.root.querySelector("#act-merge")?.addEventListener("click", () => {
          unlockAndStartBgm();
          this.sim.attemptMergeBranch(selected.branchId);
        });
        this.root.querySelector("#act-nudge")?.addEventListener("click", () => {
          unlockAndStartBgm();
          this.sim.nudgeAuthor(selected.branchId);
        });
      }
      this.root.querySelector("#btn-modal-close")?.addEventListener("click", () => {
        this.dismissModal();
      });
      this.root.querySelector("#btn-conflict-cancel")?.addEventListener("click", () => {
        this.dismissModal();
      });
      this.root.querySelectorAll("[data-hunk]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const hunkId = btn.dataset.hunk;
          const choice = btn.dataset.choice;
          if (hunkId && choice) {
            this.conflictChoices[hunkId] = choice;
            this.conflictError = "";
            this.render();
          }
        });
      });
      this.root.querySelector("#btn-conflict-apply")?.addEventListener("click", () => {
        if (!this.activeConflict) return;
        const res = this.sim.resolveConflict(this.activeConflict.branchId, this.conflictChoices);
        if (res.ok) {
          this.activeConflict = null;
          this.activeModal = null;
          this.render();
        } else {
          this.conflictError = res.error ?? "Try another combination.";
          this.render();
        }
      });
      this.root.querySelector("#btn-next-sprint")?.addEventListener("click", () => {
        const next = (this.releaseInfo?.sprint ?? this.sim.sprintNumber) + 1;
        this.releaseInfo = null;
        this.activeModal = null;
        this.sim.startSprint(next, this.save.seenConcepts);
        this.renderer.centerOnLatest();
      });
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highestSprint: 1,
    highScore: 0,
    seenConcepts: [],
    completedTutorial: false
  };
  function hydrateSave(raw) {
    if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_SAVE);
    const obj = raw;
    return {
      schemaVersion: 1,
      highestSprint: Number.isFinite(obj.highestSprint) && (obj.highestSprint ?? 1) >= 1 ? Math.floor(obj.highestSprint) : 1,
      highScore: Number.isFinite(obj.highScore) && (obj.highScore ?? 0) >= 0 ? Math.floor(obj.highScore) : 0,
      seenConcepts: Array.isArray(obj.seenConcepts) ? obj.seenConcepts : [],
      completedTutorial: Boolean(obj.completedTutorial)
    };
  }
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const rawSave = await loadState("commit_graph_save_v1", DEFAULT_SAVE);
    const save = hydrateSave(rawSave);
    const canvas = document.getElementById("game-canvas");
    const uiRoot = document.getElementById("ui-root");
    const sim = new CommitGraphSim();
    const renderer = new GraphRenderer(canvas, sim);
    sim.on("sfx", (key) => playSfx(key));
    const persist = () => {
      void saveState("commit_graph_save_v1", save);
    };
    const ui = new WorkspaceUI(uiRoot, sim, renderer, save, persist);
    registerAutoSave(
      () => ({
        commit_graph_save_v1: {
          ...save,
          highScore: Math.max(save.highScore, sim.score)
        }
      }),
      { intervalMs: 12e3 }
    );
    void initAudio();
    const onFirstGesture = () => {
      unlockAndStartBgm();
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    };
    window.addEventListener("pointerdown", onFirstGesture);
    window.addEventListener("keydown", onFirstGesture);
    window.addEventListener("keydown", (e) => {
      if (sim.screen === "title") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          unlockAndStartBgm();
          sim.startSprint(1, save.seenConcepts);
          renderer.centerOnLatest();
        }
        return;
      }
      if (sim.screen !== "playing") return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") renderer.panBy(-80, 0);
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") renderer.panBy(80, 0);
      else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") renderer.panBy(0, -80);
      else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") renderer.panBy(0, 80);
      else if (e.key === "r" || e.key === "R") renderer.centerOnLatest();
    });
    const syncHandle = () => {
      window.game = {
        state: {
          screen: sim.screen,
          score: sim.score,
          morale: sim.morale,
          sprint: sim.sprintNumber,
          mergesDone: sim.mergesDone,
          targetMerges: sim.sprintConfig.targetMerges,
          hotfixesDone: sim.hotfixesDone,
          targetHotfixes: sim.sprintConfig.targetHotfixes,
          canShip: sim.canShipRelease(),
          tutorialStep: sim.tutorialStep,
          activeModal: ui.activeModal,
          player: { selectedCommitId: sim.selectedCommitId }
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            sim.step(dt);
          }
          renderer.render(0.016);
          syncHandle();
        },
        pause() {
          sim.paused = true;
        },
        resume() {
          sim.paused = false;
        },
        startSprint(sprintNumber) {
          sim.startSprint(sprintNumber, save.seenConcepts);
          renderer.centerOnLatest();
          syncHandle();
        }
      };
    };
    sim.on("change", syncHandle);
    syncHandle();
    let lastTime = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1e3));
      lastTime = now;
      sim.step(dt);
      renderer.render(dt);
      syncHandle();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4LmpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvZ3JhcGhSZW5kZXJlci50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnc2VsZWN0J1xuICB8ICdjb21taXQnXG4gIHwgJ3Rlc3RfcnVuJ1xuICB8ICd0ZXN0X3Bhc3MnXG4gIHwgJ3Rlc3RfZmFpbCdcbiAgfCAnY2hlcnJ5X3BpY2snXG4gIHwgJ2NvbmZsaWN0J1xuICB8ICdtZXJnZSdcbiAgfCAncmVsZWFzZSc7XG5cbmNvbnN0IGF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICBiZ21Wb2x1bWU6IDAuMjgsXG4gIHNmeFZvbHVtZTogMC42NSxcbiAgbXV0ZVN0b3JhZ2VLZXk6ICdjZ2FfbXV0ZWQnLFxuICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxufSk7XG5cbmxldCBsb2FkZWQgPSBmYWxzZTtcbmxldCBiZ21TdGFydGVkID0gZmFsc2U7XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBpbml0QXVkaW8oKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChsb2FkZWQpIHJldHVybjtcbiAgbG9hZGVkID0gdHJ1ZTtcbiAgYXdhaXQgYXVkaW8ubG9hZCh7XG4gICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV93b3Jrc3BhY2UubXAzJyxcbiAgICBzZWxlY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X3NlbGVjdC53YXYnLFxuICAgIGNvbW1pdDogJ2Fzc2V0cy9hdWRpby9zZnhfY29tbWl0LndhdicsXG4gICAgdGVzdF9ydW46ICdhc3NldHMvYXVkaW8vc2Z4X3Rlc3RfcnVuLndhdicsXG4gICAgdGVzdF9wYXNzOiAnYXNzZXRzL2F1ZGlvL3NmeF90ZXN0X3Bhc3Mud2F2JyxcbiAgICB0ZXN0X2ZhaWw6ICdhc3NldHMvYXVkaW8vc2Z4X3Rlc3RfZmFpbC53YXYnLFxuICAgIGNoZXJyeV9waWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jaGVycnlfcGljay53YXYnLFxuICAgIGNvbmZsaWN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9jb25mbGljdC53YXYnLFxuICAgIG1lcmdlOiAnYXNzZXRzL2F1ZGlvL3NmeF9tZXJnZS53YXYnLFxuICAgIHJlbGVhc2U6ICdhc3NldHMvYXVkaW8vc2Z4X3JlbGVhc2Uud2F2JyxcbiAgfSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgYXVkaW8udW5sb2NrKCk7XG4gIGlmICghYmdtU3RhcnRlZCkge1xuICAgIGJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgIGF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDYwMCB9KTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gcGxheVNmeChrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICBhdWRpby5wbGF5U2Z4KGtleSwgb3B0cyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICByZXR1cm4gYXVkaW8udG9nZ2xlTXV0ZSgpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgcmV0dXJuIGF1ZGlvLmlzTXV0ZWQoKTtcbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgeyBDb25jZXB0Q2FyZCwgQ29uY2VwdElkLCBEZXZlbG9wZXIsIFNjaGVkdWxlZEV2ZW50LCBTcHJpbnRDb25maWcsIFR1dG9yaWFsU3RlcCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgREVWRUxPUEVSUzogRGV2ZWxvcGVyW10gPSBbXG4gIHsgaWQ6ICdtYXlhJywgbmFtZTogJ01heWEgTGluJywgaGFuZGxlOiAnQG1heWEnLCBpbml0aWFsczogJ01MJywgcm9sZTogJ1VJICYgVGhlbWUnLCBjb2xvcjogJyMzOGJkZjgnIH0sXG4gIHsgaWQ6ICdkZXZvbicsIG5hbWU6ICdEZXZvbiBCcm9va3MnLCBoYW5kbGU6ICdAZGV2b24nLCBpbml0aWFsczogJ0RCJywgcm9sZTogJ0F1ZGlvICYgSGFwdGljcycsIGNvbG9yOiAnIzM0ZDM5OScgfSxcbiAgeyBpZDogJ3ByaXlhJywgbmFtZTogJ1ByaXlhIFBhdGVsJywgaGFuZGxlOiAnQHByaXlhJywgaW5pdGlhbHM6ICdQUCcsIHJvbGU6ICdTYXZlICYgU3luYycsIGNvbG9yOiAnI2E3OGJmYScgfSxcbiAgeyBpZDogJ2xlbycsIG5hbWU6ICdMZW8gTW9yYWxlcycsIGhhbmRsZTogJ0BsZW8nLCBpbml0aWFsczogJ0xNJywgcm9sZTogJ1RvdWNoICYgQ29udHJvbHMnLCBjb2xvcjogJyNmYmJmMjQnIH0sXG4gIHsgaWQ6ICdoYW5hJywgbmFtZTogJ0hhbmEgU2F0bycsIGhhbmRsZTogJ0BoYW5hJywgaW5pdGlhbHM6ICdIUycsIHJvbGU6ICdDaGF0ICYgRW1vamknLCBjb2xvcjogJyNmNDcyYjYnIH0sXG4gIHsgaWQ6ICdzYW1pcicsIG5hbWU6ICdTYW1pciBIYWRkYWQnLCBoYW5kbGU6ICdAc2FtaXInLCBpbml0aWFsczogJ1NIJywgcm9sZTogJ1NlYXJjaCAmIEZpbHRlcicsIGNvbG9yOiAnIzJkZDRiZicgfSxcbiAgeyBpZDogJ2NobG9lJywgbmFtZTogJ0NobG9lIE5vdmFrJywgaGFuZGxlOiAnQGNobG9lJywgaW5pdGlhbHM6ICdDTicsIHJvbGU6ICdOb3RpZmljYXRpb25zJywgY29sb3I6ICcjZmI3MTg1JyB9LFxuICB7IGlkOiAndG9ieScsIG5hbWU6ICdUb2J5IE9rYWZvcicsIGhhbmRsZTogJ0B0b2J5JywgaW5pdGlhbHM6ICdUTycsIHJvbGU6ICdQZXJmb3JtYW5jZScsIGNvbG9yOiAnI2EzZTYzNScgfSxcbiAgeyBpZDogJ25vcmEnLCBuYW1lOiAnTm9yYSBMaW5kJywgaGFuZGxlOiAnQG5vcmEnLCBpbml0aWFsczogJ05MJywgcm9sZTogJ0xhbmd1YWdlcycsIGNvbG9yOiAnI2ZiOTIzYycgfSxcbiAgeyBpZDogJ2VsaScsIG5hbWU6ICdFbGkgQ2hlbicsIGhhbmRsZTogJ0BlbGknLCBpbml0aWFsczogJ0VDJywgcm9sZTogJ1NlY3VyaXR5ICYgQ0knLCBjb2xvcjogJyM4MThjZjgnIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgREVWX01BUDogUmVjb3JkPHN0cmluZywgRGV2ZWxvcGVyPiA9IE9iamVjdC5mcm9tRW50cmllcyhcbiAgREVWRUxPUEVSUy5tYXAoKGQpID0+IFtkLmlkLCBkXSksXG4pO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVF9DQVJEUzogUmVjb3JkPENvbmNlcHRJZCwgQ29uY2VwdENhcmQ+ID0ge1xuICBicmFuY2g6IHtcbiAgICBpZDogJ2JyYW5jaCcsXG4gICAgdGl0bGU6ICdXaGF0IGlzIGEgQnJhbmNoPycsXG4gICAgdGFnOiAnVkVSU0lPTiBDT05UUk9MJyxcbiAgICBwbGFpbkVuZ2xpc2g6XG4gICAgICAnQSBCcmFuY2ggaXMgbGlrZSBhIHNhZmUgc2lkZS1ub3RlYm9vayBjb3BpZWQgZnJvbSB0aGUgb2ZmaWNpYWwgXCJtYWluXCIgYXBwLiBEZXZlbG9wZXJzIGJ1aWxkIG5ldyBmZWF0dXJlcyBvbiB0aGVpciBvd24gYnJhbmNoIHNvIDEwIHRlYW1tYXRlcyBjYW4gY29kZSBhdCBvbmNlIHdpdGhvdXQgb3ZlcndyaXRpbmcgZWFjaCBvdGhlci4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdSZWFsLVdvcmxkIExpbms6IEFsbW9zdCBldmVyeSBhcHAgYW5kIHZpZGVvIGdhbWUgeW91IHVzZSBpcyBidWlsdCBvbiBzZXBhcmF0ZSBicmFuY2hlcyBiZWZvcmUgY2hhbmdlcyBqb2luIHRoZSBtYWluIHJlbGVhc2UuJyxcbiAgfSxcbiAgY29tbWl0OiB7XG4gICAgaWQ6ICdjb21taXQnLFxuICAgIHRpdGxlOiAnQ29tbWl0cyAmIERpZmZzJyxcbiAgICB0YWc6ICdDT0RFIFNOQVBTSE9UUycsXG4gICAgcGxhaW5FbmdsaXNoOlxuICAgICAgJ0EgQ29tbWl0IGlzIGEgc2F2ZWQgY2hlY2twb2ludCB3aXRoIGEgc2hvcnQgbm90ZSBleHBsYWluaW5nIHdoYXQgY2hhbmdlZC4gVGhlIERpZmYgc2hvd3MgdGhlIGV4YWN0IGdyZWVuICgrKSBsaW5lcyBhZGRlZCBhbmQgcmVkICgtKSBsaW5lcyByZW1vdmVkLicsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1JlYWwtV29ybGQgTGluazogSWYgYSBidWcgc25lYWtzIGluLCBlbmdpbmVlcnMgaW5zcGVjdCB0aGUgY29tbWl0IGhpc3RvcnkgYW5kIGRpZmYgdG8gc2VlIGV4YWN0bHkgd2hlbiBhbmQgd2h5IGEgbGluZSBjaGFuZ2VkLicsXG4gIH0sXG4gIHVuaXRfdGVzdDoge1xuICAgIGlkOiAndW5pdF90ZXN0JyxcbiAgICB0aXRsZTogJ0F1dG9tYXRlZCBVbml0IFRlc3RzIChDSSknLFxuICAgIHRhZzogJ1FVQUxJVFkgR0FURScsXG4gICAgcGxhaW5FbmdsaXNoOlxuICAgICAgJ1VuaXQgVGVzdHMgYXJlIHRpbnkgYXV0b21hdGVkIHJvYm90IGNoZWNrcyB0aGF0IHZlcmlmeSBlYWNoIHBpZWNlIG9mIGNvZGUgd29ya3MgYXMgcHJvbWlzZWQuIENvbnRpbnVvdXMgSW50ZWdyYXRpb24gKENJKSBydW5zIHRoZW0gYmVmb3JlIGNvZGUgaXMgYWxsb3dlZCBvbnRvIG1haW4uJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbC1Xb3JsZCBMaW5rOiBSdW5uaW5nIENJIHRlc3RzIGNhdGNoZXMgdHlwb3MgYW5kIGNyYXNoZXMgaW4gc2Vjb25kc1x1MjAxNGxvbmcgYmVmb3JlIHBsYXllcnMgb3Igc3R1ZGVudHMgZXZlciBzZWUgdGhlIHVwZGF0ZS4nLFxuICB9LFxuICBicmFuY2hfbG9jazoge1xuICAgIGlkOiAnYnJhbmNoX2xvY2snLFxuICAgIHRpdGxlOiAnQnJhbmNoIExvY2tpbmcgb24gRmFpbGVkIFRlc3RzJyxcbiAgICB0YWc6ICdCVUlMRCBQUk9URUNUSU9OJyxcbiAgICBwbGFpbkVuZ2xpc2g6XG4gICAgICAnV2hlbiBhIGJyYW5jaCBmYWlscyBpdHMgdW5pdCB0ZXN0cywgeW91IGxvY2sgaXQhIExvY2tpbmcgYmxvY2tzIGJyb2tlbiBjb2RlIGZyb20gbWVyZ2luZyBpbnRvIG1haW4gdW50aWwgdGhlIGRldmVsb3BlciBwdXNoZXMgYSBuZXcgZml4IGNvbW1pdCBhbmQgcGFzc2VzIHRlc3RzLicsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1JlYWwtV29ybGQgTGluazogT3Blbi1zb3VyY2UgbWFpbnRhaW5lcnMgdXNlIFwiYnJhbmNoIHByb3RlY3Rpb24gcnVsZXNcIiB0byBrZWVwIHRoZSBtYWluIGFwcCBoZWFsdGh5IGFuZCBjcmFzaC1mcmVlLicsXG4gIH0sXG4gIGNoZXJyeV9waWNrOiB7XG4gICAgaWQ6ICdjaGVycnlfcGljaycsXG4gICAgdGl0bGU6ICdDaGVycnktUGljayBhIEJ1Z2ZpeCcsXG4gICAgdGFnOiAnU1VSR0lDQUwgRklYJyxcbiAgICBwbGFpbkVuZ2xpc2g6XG4gICAgICAnU29tZXRpbWVzIGFuIHVyZ2VudCBidWdmaXggc2l0cyBpbnNpZGUgYW4gdW5maW5pc2hlZCBicmFuY2guIENoZXJyeS1QaWNraW5nIGNvcGllcyBqdXN0IHRoYXQgc2luZ2xlIGJ1Z2ZpeCBjb21taXQgb250byBtYWluXHUyMDE0bGVhdmluZyB0aGUgdW5maW5pc2hlZCB3b3JrIGJlaGluZCEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdSZWFsLVdvcmxkIExpbms6IFRlYW1zIHVzZSBjaGVycnktcGljayB0byBydXNoIGNyaXRpY2FsIGNyYXNoIGZpeGVzIHRvIHVzZXJzIHdpdGhvdXQgc2hpcHBpbmcgaGFsZi1idWlsdCBmZWF0dXJlcy4nLFxuICB9LFxuICBtZXJnZV9jb25mbGljdDoge1xuICAgIGlkOiAnbWVyZ2VfY29uZmxpY3QnLFxuICAgIHRpdGxlOiAnUmVzb2x2aW5nIGEgTWVyZ2UgQ29uZmxpY3QnLFxuICAgIHRhZzogJ1RFQU0gQ09PUkRJTkFUSU9OJyxcbiAgICBwbGFpbkVuZ2xpc2g6XG4gICAgICAnQSBNZXJnZSBDb25mbGljdCBoYXBwZW5zIHdoZW4gdHdvIHRlYW1tYXRlcyBlZGl0IHRoZSBleGFjdCBzYW1lIGxpbmVzIG9mIGEgZmlsZS4gSW5zdGVhZCBvZiBndWVzc2luZywgR2l0IGFza3MgYSBodW1hbiB0byBjb21wYXJlIGJvdGggc2lkZXMgYW5kIGNvbWJpbmUgdGhlaXIgbG9naWMgaW50ZW50aW9uYWxseS4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdSZWFsLVdvcmxkIExpbms6IENhcmVmdWwgY29uZmxpY3QgcmVzb2x1dGlvbiBlbnN1cmVzIG5vYm9keVxcJ3MgaGFyZCB3b3JrIGdldHMgYWNjaWRlbnRhbGx5IGVyYXNlZCBkdXJpbmcgYSB0ZWFtIG1lcmdlLicsXG4gIH0sXG4gIGdyZWVuX3JlbGVhc2U6IHtcbiAgICBpZDogJ2dyZWVuX3JlbGVhc2UnLFxuICAgIHRpdGxlOiAnU2hpcHBpbmcgYSBHcmVlbi1CdWlsZCBSZWxlYXNlJyxcbiAgICB0YWc6ICdDSS9DRCBSRUxFQVNFJyxcbiAgICBwbGFpbkVuZ2xpc2g6XG4gICAgICAnV2hlbiBhbGwgcGxhbm5lZCBmZWF0dXJlcyBhbmQgYnVnZml4ZXMgYXJlIG1lcmdlZCBvbnRvIG1haW4gYW5kIGV2ZXJ5IGF1dG9tYXRlZCB0ZXN0IGlzIGdyZWVuLCB5b3UgdGFnIGFuZCBzaGlwIHRoZSByZWxlYXNlISBDbGVhbiByZWxlYXNlcyBib29zdCB0ZWFtIG1vcmFsZS4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdSZWFsLVdvcmxkIExpbms6IFZlcnNpb24gdGFncyBsaWtlIHYxLjAgYW5kIHYxLjEgbGV0IHRlYW1zIHRyYWNrIGV2ZXJ5IHB1Ymxpc2hlZCB1cGRhdGUgY2xlYW5seS4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIGlkOiAnc2VsZWN0X21heWEnLFxuICAgIHRpdGxlOiAnU3RlcCAxIG9mIDYgXHUyMDE0IEluc3BlY3QgYSBCcmFuY2gnLFxuICAgIGluc3RydWN0aW9uOlxuICAgICAgJ0NsaWNrIE1heWFcXCdzIGdsb3dpbmcgYmx1ZSBjb21taXQgbm9kZSBvbiA8c3Ryb25nPmZlYXQvZGFyay1tb2RlPC9zdHJvbmc+IHRvIGluc3BlY3QgaGVyIGNvZGUgZGlmZi4nLFxuICAgIGhpZ2hsaWdodEJyYW5jaE5hbWU6ICdmZWF0L2RhcmstbW9kZScsXG4gICAgaGlnaGxpZ2h0QWN0aW9uOiAnc2VsZWN0JyxcbiAgfSxcbiAge1xuICAgIGlkOiAndGVzdF9hbmRfbWVyZ2VfbWF5YScsXG4gICAgdGl0bGU6ICdTdGVwIDIgb2YgNiBcdTIwMTQgUnVuIFVuaXQgVGVzdHMgJiBNZXJnZScsXG4gICAgaW5zdHJ1Y3Rpb246XG4gICAgICAnQ2xpY2sgPHN0cm9uZz5SdW4gVW5pdCBUZXN0czwvc3Ryb25nPiBpbiB0aGUgSW5zcGVjdG9yLiBPbmNlIGl0IHR1cm5zIGVtZXJhbGQgZ3JlZW4sIGNsaWNrIDxzdHJvbmc+TWVyZ2UgdG8gTWFpbjwvc3Ryb25nPiEnLFxuICAgIGhpZ2hsaWdodEJyYW5jaE5hbWU6ICdmZWF0L2RhcmstbW9kZScsXG4gICAgaGlnaGxpZ2h0QWN0aW9uOiAndGVzdCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xvY2tfZGV2b24nLFxuICAgIHRpdGxlOiAnU3RlcCAzIG9mIDYgXHUyMDE0IENhdGNoIGEgRmFpbGluZyBCdWlsZCcsXG4gICAgaW5zdHJ1Y3Rpb246XG4gICAgICAnU2VsZWN0IERldm9uXFwncyA8c3Ryb25nPmZlYXQvc291bmQtZng8L3N0cm9uZz4gYnJhbmNoIGFuZCBydW4gdGVzdHMuIEl0IGhhcyBhIGJ1ZyBhbmQgd2lsbCA8c3Ryb25nPkxvY2s8L3N0cm9uZz4gdW50aWwgRGV2b24gcHVzaGVzIGEgZml4XHUyMDE0dGhlbiByZS10ZXN0ICYgbWVyZ2UgaGlzIGZpeCEnLFxuICAgIGhpZ2hsaWdodEJyYW5jaE5hbWU6ICdmZWF0L3NvdW5kLWZ4JyxcbiAgICBoaWdobGlnaHRBY3Rpb246ICd0ZXN0JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2hlcnJ5X3BpY2tfcHJpeWEnLFxuICAgIHRpdGxlOiAnU3RlcCA0IG9mIDYgXHUyMDE0IENoZXJyeS1QaWNrIGFuIFVyZ2VudCBIb3RmaXgnLFxuICAgIGluc3RydWN0aW9uOlxuICAgICAgJ1ByaXlhXFwncyA8c3Ryb25nPmZlYXQvYXV0by1zYXZlPC9zdHJvbmc+IGlzIHN0aWxsIFdJUCwgYnV0IGhlciBhbWJlci1zdGFycmVkIGNvbW1pdCBmaXhlcyBhIGNyYXNoISBDbGljayB0aGF0IHN0YXIgY29tbWl0IGFuZCBwcmVzcyA8c3Ryb25nPkNoZXJyeS1QaWNrIHRvIE1haW48L3N0cm9uZz4uJyxcbiAgICBoaWdobGlnaHRCcmFuY2hOYW1lOiAnZmVhdC9hdXRvLXNhdmUnLFxuICAgIGhpZ2hsaWdodEFjdGlvbjogJ2NoZXJyeV9waWNrJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncmVzb2x2ZV9sZW8nLFxuICAgIHRpdGxlOiAnU3RlcCA1IG9mIDYgXHUyMDE0IFJlc29sdmUgYSBNZXJnZSBDb25mbGljdCcsXG4gICAgaW5zdHJ1Y3Rpb246XG4gICAgICAnVGVzdCBMZW9cXCdzIDxzdHJvbmc+ZmVhdC90b3VjaC1nZXN0dXJlczwvc3Ryb25nPiBicmFuY2gsIHRoZW4gY2xpY2sgPHN0cm9uZz5NZXJnZSB0byBNYWluPC9zdHJvbmc+IHRvIG9wZW4gdGhlIFNpZGUtYnktU2lkZSBDb25mbGljdCBSZXNvbHZlciBhbmQgY29tYmluZSBib3RoIHRlYW1tYXRlc1xcJyBjb2RlIScsXG4gICAgaGlnaGxpZ2h0QnJhbmNoTmFtZTogJ2ZlYXQvdG91Y2gtZ2VzdHVyZXMnLFxuICAgIGhpZ2hsaWdodEFjdGlvbjogJ3Jlc29sdmVfY29uZmxpY3QnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzaGlwX3JlbGVhc2UnLFxuICAgIHRpdGxlOiAnU3RlcCA2IG9mIDYgXHUyMDE0IFNoaXAgR3JlZW4tQnVpbGQgdjEuMCEnLFxuICAgIGluc3RydWN0aW9uOlxuICAgICAgJ0FsbCBTcHJpbnQgMSBnb2FscyBhcmUgZ3JlZW4gb24gPHN0cm9uZz5tYWluPC9zdHJvbmc+ISBDbGljayB0aGUgZ2xvd2luZyA8c3Ryb25nPlNoaXAgUmVsZWFzZSB2MS4wPC9zdHJvbmc+IGJ1dHRvbiBpbiB0aGUgdG9wIGJhciB0byBjZWxlYnJhdGUhJyxcbiAgICBoaWdobGlnaHRBY3Rpb246ICdzaGlwJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBTUFJJTlRfQ09ORklHUzogU3ByaW50Q29uZmlnW10gPSBbXG4gIHtcbiAgICBzcHJpbnROdW1iZXI6IDEsXG4gICAgdGl0bGU6ICdGaXJzdCBSZWxlYXNlIChHdWlkZWQgT25ib2FyZGluZyknLFxuICAgIHJlbGVhc2VWZXJzaW9uOiAndjEuMCcsXG4gICAgc3VidGl0bGU6ICdMZWFybiBicmFuY2hlcywgQ0kgdW5pdCB0ZXN0cywgYnJhbmNoIGxvY2tzLCBjaGVycnktcGlja2luZywgYW5kIGNvbmZsaWN0IHJlc29sdXRpb24uJyxcbiAgICBhY3RpdmVEZXZDb3VudDogNCxcbiAgICB0YXJnZXRNZXJnZXM6IDMsXG4gICAgdGFyZ2V0SG90Zml4ZXM6IDEsXG4gICAgaXNUdXRvcmlhbDogdHJ1ZSxcbiAgICBldmVudHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMV9tYXlhJyxcbiAgICAgICAgdHJpZ2dlclRpbWU6IDAsXG4gICAgICAgIHRyaWdnZXJlZDogZmFsc2UsXG4gICAgICAgIHR5cGU6ICdzcGF3bl9icmFuY2gnLFxuICAgICAgICBicmFuY2hOYW1lOiAnZmVhdC9kYXJrLW1vZGUnLFxuICAgICAgICBkZXZlbG9wZXJJZDogJ21heWEnLFxuICAgICAgICBjb21taXRNZXNzYWdlOiAnQWRkIGhpZ2gtY29udHJhc3QgZGFyayB0aGVtZSB0b2tlbnMnLFxuICAgICAgICBmaWxlUGF0aDogJ3NyYy90aGVtZUNvbmZpZy50cycsXG4gICAgICAgIGRpZmY6IFtcbiAgICAgICAgICB7IHR5cGU6ICdjdHgnLCB0ZXh0OiAnZXhwb3J0IGNvbnN0IHRoZW1lID0geycgfSxcbiAgICAgICAgICB7IHR5cGU6ICdhZGQnLCB0ZXh0OiAnICBkYXJrTW9kZTogdHJ1ZSwnIH0sXG4gICAgICAgICAgeyB0eXBlOiAnYWRkJywgdGV4dDogJyAgYWNjZW50Q29sb3I6IFwiIzIyZDNlZVwiLCcgfSxcbiAgICAgICAgICB7IHR5cGU6ICdjdHgnLCB0ZXh0OiAnfTsnIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MxX2Rldm9uJyxcbiAgICAgICAgdHJpZ2dlclRpbWU6IDEuNSxcbiAgICAgICAgdHJpZ2dlcmVkOiBmYWxzZSxcbiAgICAgICAgdHlwZTogJ3NwYXduX2JyYW5jaCcsXG4gICAgICAgIGJyYW5jaE5hbWU6ICdmZWF0L3NvdW5kLWZ4JyxcbiAgICAgICAgZGV2ZWxvcGVySWQ6ICdkZXZvbicsXG4gICAgICAgIGNvbW1pdE1lc3NhZ2U6ICdBZGQgY2hpbWUgb24gZmxhc2hjYXJkIG1hdGNoJyxcbiAgICAgICAgZmlsZVBhdGg6ICdzcmMvc291bmRQbGF5ZXIudHMnLFxuICAgICAgICBpc0J1Z2d5OiB0cnVlLFxuICAgICAgICBkaWZmOiBbXG4gICAgICAgICAgeyB0eXBlOiAnY3R4JywgdGV4dDogJ2V4cG9ydCBmdW5jdGlvbiBwbGF5Q2hpbWUodm9sKSB7JyB9LFxuICAgICAgICAgIHsgdHlwZTogJ2FkZCcsIHRleHQ6ICcgIGF1ZGlvLnZvbHVtZSA9IHZvbCAqIDIwOyAvLyBCVUc6IGV4Y2VlZHMgMS4wIScgfSxcbiAgICAgICAgICB7IHR5cGU6ICdhZGQnLCB0ZXh0OiAnICBhdWRpby5wbGF5KCk7JyB9LFxuICAgICAgICAgIHsgdHlwZTogJ2N0eCcsIHRleHQ6ICd9JyB9LFxuICAgICAgICBdLFxuICAgICAgICBmaXhNZXNzYWdlOiAnRml4OiBjbGFtcCBjaGltZSB2b2x1bWUgc2FmZWx5IHRvIDAuLjEnLFxuICAgICAgICBmaXhEaWZmOiBbXG4gICAgICAgICAgeyB0eXBlOiAnY3R4JywgdGV4dDogJ2V4cG9ydCBmdW5jdGlvbiBwbGF5Q2hpbWUodm9sKSB7JyB9LFxuICAgICAgICAgIHsgdHlwZTogJ2RlbCcsIHRleHQ6ICcgIGF1ZGlvLnZvbHVtZSA9IHZvbCAqIDIwOycgfSxcbiAgICAgICAgICB7IHR5cGU6ICdhZGQnLCB0ZXh0OiAnICBhdWRpby52b2x1bWUgPSBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2b2wpKTsnIH0sXG4gICAgICAgICAgeyB0eXBlOiAnYWRkJywgdGV4dDogJyAgYXVkaW8ucGxheSgpOycgfSxcbiAgICAgICAgICB7IHR5cGU6ICdjdHgnLCB0ZXh0OiAnfScgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczFfcHJpeWFfd2lwJyxcbiAgICAgICAgdHJpZ2dlclRpbWU6IDMuMCxcbiAgICAgICAgdHJpZ2dlcmVkOiBmYWxzZSxcbiAgICAgICAgdHlwZTogJ3NwYXduX2JyYW5jaCcsXG4gICAgICAgIGJyYW5jaE5hbWU6ICdmZWF0L2F1dG8tc2F2ZScsXG4gICAgICAgIGRldmVsb3BlcklkOiAncHJpeWEnLFxuICAgICAgICBjb21taXRNZXNzYWdlOiAnV0lQOiBkcmFmdCBjbG91ZCBiYWNrdXAgc3luYycsXG4gICAgICAgIGZpbGVQYXRoOiAnc3JjL2Nsb3VkU3luYy50cycsXG4gICAgICAgIGlzV2lwOiB0cnVlLFxuICAgICAgICBkaWZmOiBbXG4gICAgICAgICAgeyB0eXBlOiAnYWRkJywgdGV4dDogJy8vIFRPRE86IGZpbmlzaCByZXRyeSBxdWV1ZSBiZWZvcmUgbWVyZ2luZycgfSxcbiAgICAgICAgICB7IHR5cGU6ICdhZGQnLCB0ZXh0OiAnZXhwb3J0IGNvbnN0IHN5bmNEcmFmdCA9IHRydWU7JyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMV9wcml5YV9ob3RmaXgnLFxuICAgICAgICB0cmlnZ2VyVGltZTogNC41LFxuICAgICAgICB0cmlnZ2VyZWQ6IGZhbHNlLFxuICAgICAgICB0eXBlOiAncHVzaF9jb21taXQnLFxuICAgICAgICBicmFuY2hOYW1lOiAnZmVhdC9hdXRvLXNhdmUnLFxuICAgICAgICBkZXZlbG9wZXJJZDogJ3ByaXlhJyxcbiAgICAgICAgY29tbWl0TWVzc2FnZTogJ0hPVEZJWDogcHJldmVudCBjcmFzaCBvbiBlbXB0eSBub3RlJyxcbiAgICAgICAgZmlsZVBhdGg6ICdzcmMvbm90ZVNhdmVyLnRzJyxcbiAgICAgICAgaXNIb3RmaXg6IHRydWUsXG4gICAgICAgIGRpZmY6IFtcbiAgICAgICAgICB7IHR5cGU6ICdjdHgnLCB0ZXh0OiAnZXhwb3J0IGZ1bmN0aW9uIHNhdmVOb3RlKHRleHQpIHsnIH0sXG4gICAgICAgICAgeyB0eXBlOiAnYWRkJywgdGV4dDogJyAgaWYgKCF0ZXh0KSByZXR1cm4gZmFsc2U7IC8vIFByZXZlbnRzIG51bGwgY3Jhc2gnIH0sXG4gICAgICAgICAgeyB0eXBlOiAnY3R4JywgdGV4dDogJyAgcmV0dXJuIHN0b3JhZ2Uud3JpdGUodGV4dCk7JyB9LFxuICAgICAgICAgIHsgdHlwZTogJ2N0eCcsIHRleHQ6ICd9JyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMV9sZW8nLFxuICAgICAgICB0cmlnZ2VyVGltZTogNi4wLFxuICAgICAgICB0cmlnZ2VyZWQ6IGZhbHNlLFxuICAgICAgICB0eXBlOiAnc3Bhd25fYnJhbmNoJyxcbiAgICAgICAgYnJhbmNoTmFtZTogJ2ZlYXQvdG91Y2gtZ2VzdHVyZXMnLFxuICAgICAgICBkZXZlbG9wZXJJZDogJ2xlbycsXG4gICAgICAgIGNvbW1pdE1lc3NhZ2U6ICdBZGQgbGFyZ2UgdGFwIGJ1dHRvbnMgZm9yIHRhYmxldCBtb2RlJyxcbiAgICAgICAgZmlsZVBhdGg6ICdzcmMvdGhlbWVDb25maWcudHMnLFxuICAgICAgICBkaWZmOiBbXG4gICAgICAgICAgeyB0eXBlOiAnY3R4JywgdGV4dDogJ2V4cG9ydCBjb25zdCB0aGVtZSA9IHsnIH0sXG4gICAgICAgICAgeyB0eXBlOiAnYWRkJywgdGV4dDogJyAgdG91Y2hCdXR0b25QeDogNDgsJyB9LFxuICAgICAgICAgIHsgdHlwZTogJ2FkZCcsIHRleHQ6ICcgIHN3aXBlRW5hYmxlZDogdHJ1ZSwnIH0sXG4gICAgICAgICAgeyB0eXBlOiAnY3R4JywgdGV4dDogJ307JyB9LFxuICAgICAgICBdLFxuICAgICAgICBjb25mbGljdDoge1xuICAgICAgICAgIGZpbGVQYXRoOiAnc3JjL3RoZW1lQ29uZmlnLnRzJyxcbiAgICAgICAgICBnb2FsU3VtbWFyeTpcbiAgICAgICAgICAgICdNYXlhIGFkZGVkIERhcmsgTW9kZSBjb2xvcnMgb24gbWFpbiwgd2hpbGUgTGVvIGFkZGVkIExhcmdlIFRvdWNoIEJ1dHRvbnMuIENvbWJpbmUgQk9USCBzbyBldmVyeSBzdHVkZW50IGdldHMgZGFyayBtb2RlIEFORCBlYXN5IHRvdWNoIGNvbnRyb2xzIScsXG4gICAgICAgICAgaHVua3M6IFtcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdoMScsXG4gICAgICAgICAgICAgIHRpdGxlOiAnSHVuayAxIFx1MjAxNCBBcHAgVGhlbWUgJiBUb3VjaCBTZXR0aW5ncycsXG4gICAgICAgICAgICAgIGxlZnRBdXRob3I6ICdNYXlhIExpbicsXG4gICAgICAgICAgICAgIGxlZnRMYWJlbDogJ0N1cnJlbnQgKG1haW4pJyxcbiAgICAgICAgICAgICAgbGVmdExpbmVzOiBbJyAgZGFya01vZGU6IHRydWUsJywgJyAgYWNjZW50Q29sb3I6IFwiIzIyZDNlZVwiLCddLFxuICAgICAgICAgICAgICByaWdodEF1dGhvcjogJ0xlbyBNb3JhbGVzJyxcbiAgICAgICAgICAgICAgcmlnaHRMYWJlbDogJ0luY29taW5nIChmZWF0L3RvdWNoLWdlc3R1cmVzKScsXG4gICAgICAgICAgICAgIHJpZ2h0TGluZXM6IFsnICB0b3VjaEJ1dHRvblB4OiA0OCwnLCAnICBzd2lwZUVuYWJsZWQ6IHRydWUsJ10sXG4gICAgICAgICAgICAgIGNvbWJpbmVkTGluZXM6IFtcbiAgICAgICAgICAgICAgICAnICBkYXJrTW9kZTogdHJ1ZSwnLFxuICAgICAgICAgICAgICAgICcgIGFjY2VudENvbG9yOiBcIiMyMmQzZWVcIiwnLFxuICAgICAgICAgICAgICAgICcgIHRvdWNoQnV0dG9uUHg6IDQ4LCcsXG4gICAgICAgICAgICAgICAgJyAgc3dpcGVFbmFibGVkOiB0cnVlLCcsXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICAgIGNvcnJlY3RDaG9pY2U6ICdib3RoJyxcbiAgICAgICAgICAgICAgd3JvbmdIaW50TGVmdDogJ1dhaXQhIEtlZXBpbmcgb25seSBDdXJyZW50IChtYWluKSB3b3VsZCBlcmFzZSBMZW9cXCdzIHRvdWNoIGJ1dHRvbiBzZXR0aW5ncy4nLFxuICAgICAgICAgICAgICB3cm9uZ0hpbnRSaWdodDogJ1dhaXQhIEtlZXBpbmcgb25seSBJbmNvbWluZyB3b3VsZCBlcmFzZSBNYXlhXFwncyBkYXJrIG1vZGUgY29sb3JzLicsXG4gICAgICAgICAgICAgIHdyb25nSGludEJvdGg6ICcnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgc3ByaW50TnVtYmVyOiAyLFxuICAgIHRpdGxlOiAnTWlkdGVybSBSdXNoJyxcbiAgICByZWxlYXNlVmVyc2lvbjogJ3YxLjEnLFxuICAgIHN1YnRpdGxlOiAnU2l4IGRldmVsb3BlcnMgcHVzaCBmZWF0dXJlcywgdXJnZW50IGZpeGVzLCBhbmQgb3ZlcmxhcHBpbmcgc3R1ZHktdGltZXIgZWRpdHMuJyxcbiAgICBhY3RpdmVEZXZDb3VudDogNixcbiAgICB0YXJnZXRNZXJnZXM6IDQsXG4gICAgdGFyZ2V0SG90Zml4ZXM6IDEsXG4gICAgaXNUdXRvcmlhbDogZmFsc2UsXG4gICAgZXZlbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnczJfaGFuYScsXG4gICAgICAgIHRyaWdnZXJUaW1lOiAwLjQsXG4gICAgICAgIHRyaWdnZXJlZDogZmFsc2UsXG4gICAgICAgIHR5cGU6ICdzcGF3bl9icmFuY2gnLFxuICAgICAgICBicmFuY2hOYW1lOiAnZmVhdC9lbW9qaS1waWNrZXInLFxuICAgICAgICBkZXZlbG9wZXJJZDogJ2hhbmEnLFxuICAgICAgICBjb21taXRNZXNzYWdlOiAnQWRkIHN0dWR5LWdyb3VwIHJlYWN0aW9uIGVtb2ppcycsXG4gICAgICAgIGZpbGVQYXRoOiAnc3JjL2NoYXRCYXIudHMnLFxuICAgICAgICBkaWZmOiBbXG4gICAgICAgICAgeyB0eXBlOiAnYWRkJywgdGV4dDogJ2V4cG9ydCBjb25zdCByZWFjdGlvbnMgPSBbXCJcdUQ4M0RcdURFODBcIiwgXCJcdTI3MDVcIiwgXCJcdUQ4M0RcdURDQTFcIiwgXCJcdUQ4M0NcdURGODlcIl07JyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMl9zYW1pcicsXG4gICAgICAgIHRyaWdnZXJUaW1lOiAyLjAsXG4gICAgICAgIHRyaWdnZXJlZDogZmFsc2UsXG4gICAgICAgIHR5cGU6ICdzcGF3bl9icmFuY2gnLFxuICAgICAgICBicmFuY2hOYW1lOiAnZmVhdC9xdWljay1zZWFyY2gnLFxuICAgICAgICBkZXZlbG9wZXJJZDogJ3NhbWlyJyxcbiAgICAgICAgY29tbWl0TWVzc2FnZTogJ0FkZCBpbnN0YW50IGZsYXNoY2FyZCBrZXl3b3JkIGZpbHRlcicsXG4gICAgICAgIGZpbGVQYXRoOiAnc3JjL3NlYXJjaC50cycsXG4gICAgICAgIGlzQnVnZ3k6IHRydWUsXG4gICAgICAgIGRpZmY6IFtcbiAgICAgICAgICB7IHR5cGU6ICdhZGQnLCB0ZXh0OiAncmV0dXJuIGNhcmRzLmZpbHRlcihjID0+IGMudGl0bGUuaW5jbHVkZXMocSkpOyAvLyBDYXNlLXNlbnNpdGl2ZSBidWcnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGZpeE1lc3NhZ2U6ICdGaXg6IG5vcm1hbGl6ZSBzZWFyY2ggcXVlcnkgdG8gbG93ZXJjYXNlJyxcbiAgICAgICAgZml4RGlmZjogW1xuICAgICAgICAgIHsgdHlwZTogJ2RlbCcsIHRleHQ6ICdyZXR1cm4gY2FyZHMuZmlsdGVyKGMgPT4gYy50aXRsZS5pbmNsdWRlcyhxKSk7JyB9LFxuICAgICAgICAgIHsgdHlwZTogJ2FkZCcsIHRleHQ6ICdyZXR1cm4gY2FyZHMuZmlsdGVyKGMgPT4gYy50aXRsZS50b0xvd2VyQ2FzZSgpLmluY2x1ZGVzKHEudG9Mb3dlckNhc2UoKSkpOycgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczJfY2hsb2Vfd2lwJyxcbiAgICAgICAgdHJpZ2dlclRpbWU6IDQuNSxcbiAgICAgICAgdHJpZ2dlcmVkOiBmYWxzZSxcbiAgICAgICAgdHlwZTogJ3NwYXduX2JyYW5jaCcsXG4gICAgICAgIGJyYW5jaE5hbWU6ICdmZWF0L3N0dWR5LXJlbWluZGVycycsXG4gICAgICAgIGRldmVsb3BlcklkOiAnY2hsb2UnLFxuICAgICAgICBjb21taXRNZXNzYWdlOiAnV0lQOiBkcmFmdCB3ZWVrbHkgc3R1ZHkgcGxhbm5lciBVSScsXG4gICAgICAgIGZpbGVQYXRoOiAnc3JjL3BsYW5uZXIudHMnLFxuICAgICAgICBpc1dpcDogdHJ1ZSxcbiAgICAgICAgZGlmZjogW1xuICAgICAgICAgIHsgdHlwZTogJ2FkZCcsIHRleHQ6ICcvLyBXSVA6IGNhbGVuZGFyIGRyYWctYW5kLWRyb3Agc3RpbGwgaW4gcHJvZ3Jlc3MnIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MyX2NobG9lX2hvdGZpeCcsXG4gICAgICAgIHRyaWdnZXJUaW1lOiA2LjUsXG4gICAgICAgIHRyaWdnZXJlZDogZmFsc2UsXG4gICAgICAgIHR5cGU6ICdwdXNoX2NvbW1pdCcsXG4gICAgICAgIGJyYW5jaE5hbWU6ICdmZWF0L3N0dWR5LXJlbWluZGVycycsXG4gICAgICAgIGRldmVsb3BlcklkOiAnY2hsb2UnLFxuICAgICAgICBjb21taXRNZXNzYWdlOiAnSE9URklYOiBjbGVhciBzdHVjayBub3RpZmljYXRpb24gYmFkZ2UnLFxuICAgICAgICBmaWxlUGF0aDogJ3NyYy9iYWRnZS50cycsXG4gICAgICAgIGlzSG90Zml4OiB0cnVlLFxuICAgICAgICBkaWZmOiBbXG4gICAgICAgICAgeyB0eXBlOiAnZGVsJywgdGV4dDogJ3VucmVhZENvdW50ID0gdW5yZWFkQ291bnQgLSAxOycgfSxcbiAgICAgICAgICB7IHR5cGU6ICdhZGQnLCB0ZXh0OiAndW5yZWFkQ291bnQgPSBNYXRoLm1heCgwLCB1bnJlYWRDb3VudCAtIDEpOycgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczJfbWF5YScsXG4gICAgICAgIHRyaWdnZXJUaW1lOiA4LjAsXG4gICAgICAgIHRyaWdnZXJlZDogZmFsc2UsXG4gICAgICAgIHR5cGU6ICdzcGF3bl9icmFuY2gnLFxuICAgICAgICBicmFuY2hOYW1lOiAnZmVhdC9mb2N1cy10aW1lcicsXG4gICAgICAgIGRldmVsb3BlcklkOiAnbWF5YScsXG4gICAgICAgIGNvbW1pdE1lc3NhZ2U6ICdBZGQgMjUtbWludXRlIGZvY3VzIHRpbWVyIHJpbmcnLFxuICAgICAgICBmaWxlUGF0aDogJ3NyYy9zdHVkeVRpbWVyLnRzJyxcbiAgICAgICAgZGlmZjogW1xuICAgICAgICAgIHsgdHlwZTogJ2FkZCcsIHRleHQ6ICdleHBvcnQgY29uc3QgRk9DVVNfTUlOVVRFUyA9IDI1OycgfSxcbiAgICAgICAgICB7IHR5cGU6ICdhZGQnLCB0ZXh0OiAnZXhwb3J0IGNvbnN0IHNob3dQcm9ncmVzc1JpbmcgPSB0cnVlOycgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczJfZGV2b24nLFxuICAgICAgICB0cmlnZ2VyVGltZTogMTEuNSxcbiAgICAgICAgdHJpZ2dlcmVkOiBmYWxzZSxcbiAgICAgICAgdHlwZTogJ3NwYXduX2JyYW5jaCcsXG4gICAgICAgIGJyYW5jaE5hbWU6ICdmZWF0L3RpbWVyLWNoaW1lJyxcbiAgICAgICAgZGV2ZWxvcGVySWQ6ICdkZXZvbicsXG4gICAgICAgIGNvbW1pdE1lc3NhZ2U6ICdBZGQgZ2VudGxlIGNoaW1lIHdoZW4gdGltZXIgZmluaXNoZXMnLFxuICAgICAgICBmaWxlUGF0aDogJ3NyYy9zdHVkeVRpbWVyLnRzJyxcbiAgICAgICAgZGlmZjogW1xuICAgICAgICAgIHsgdHlwZTogJ2FkZCcsIHRleHQ6ICdleHBvcnQgY29uc3QgcGxheUVuZENoaW1lID0gdHJ1ZTsnIH0sXG4gICAgICAgICAgeyB0eXBlOiAnYWRkJywgdGV4dDogJ2V4cG9ydCBjb25zdCBicmVha01pbnV0ZXMgPSA1OycgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29uZmxpY3Q6IHtcbiAgICAgICAgICBmaWxlUGF0aDogJ3NyYy9zdHVkeVRpbWVyLnRzJyxcbiAgICAgICAgICBnb2FsU3VtbWFyeTpcbiAgICAgICAgICAgICdNYXlhIGFkZGVkIHRoZSBGb2N1cyBUaW1lciBSaW5nIGFuZCBEZXZvbiBhZGRlZCB0aGUgQnJlYWsgVGltZXIgJiBDaGltZSBpbiB0aGUgc2FtZSBmaWxlLiBDb21iaW5lIEJPVEggZmVhdHVyZXMhJyxcbiAgICAgICAgICBodW5rczogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ3MyX2gxJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdIdW5rIDEgXHUyMDE0IFN0dWR5IFRpbWVyIENvbmZpZycsXG4gICAgICAgICAgICAgIGxlZnRBdXRob3I6ICdNYXlhIExpbicsXG4gICAgICAgICAgICAgIGxlZnRMYWJlbDogJ0N1cnJlbnQgKG1haW4pJyxcbiAgICAgICAgICAgICAgbGVmdExpbmVzOiBbJ2V4cG9ydCBjb25zdCBGT0NVU19NSU5VVEVTID0gMjU7JywgJ2V4cG9ydCBjb25zdCBzaG93UHJvZ3Jlc3NSaW5nID0gdHJ1ZTsnXSxcbiAgICAgICAgICAgICAgcmlnaHRBdXRob3I6ICdEZXZvbiBCcm9va3MnLFxuICAgICAgICAgICAgICByaWdodExhYmVsOiAnSW5jb21pbmcgKGZlYXQvdGltZXItY2hpbWUpJyxcbiAgICAgICAgICAgICAgcmlnaHRMaW5lczogWydleHBvcnQgY29uc3QgcGxheUVuZENoaW1lID0gdHJ1ZTsnLCAnZXhwb3J0IGNvbnN0IGJyZWFrTWludXRlcyA9IDU7J10sXG4gICAgICAgICAgICAgIGNvbWJpbmVkTGluZXM6IFtcbiAgICAgICAgICAgICAgICAnZXhwb3J0IGNvbnN0IEZPQ1VTX01JTlVURVMgPSAyNTsnLFxuICAgICAgICAgICAgICAgICdleHBvcnQgY29uc3Qgc2hvd1Byb2dyZXNzUmluZyA9IHRydWU7JyxcbiAgICAgICAgICAgICAgICAnZXhwb3J0IGNvbnN0IHBsYXlFbmRDaGltZSA9IHRydWU7JyxcbiAgICAgICAgICAgICAgICAnZXhwb3J0IGNvbnN0IGJyZWFrTWludXRlcyA9IDU7JyxcbiAgICAgICAgICAgICAgXSxcbiAgICAgICAgICAgICAgY29ycmVjdENob2ljZTogJ2JvdGgnLFxuICAgICAgICAgICAgICB3cm9uZ0hpbnRMZWZ0OiAnS2VlcGluZyBvbmx5IEN1cnJlbnQgZHJvcHMgRGV2b25cXCdzIGJyZWFrIHRpbWVyIGFuZCBmaW5pc2ggY2hpbWUuJyxcbiAgICAgICAgICAgICAgd3JvbmdIaW50UmlnaHQ6ICdLZWVwaW5nIG9ubHkgSW5jb21pbmcgZHJvcHMgTWF5YVxcJ3MgMjUtbWludXRlIGZvY3VzIHJpbmcuJyxcbiAgICAgICAgICAgICAgd3JvbmdIaW50Qm90aDogJycsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBzcHJpbnROdW1iZXI6IDMsXG4gICAgdGl0bGU6ICdPcGVuLVNvdXJjZSBMYXVuY2gnLFxuICAgIHJlbGVhc2VWZXJzaW9uOiAndjEuNScsXG4gICAgc3VidGl0bGU6ICdFaWdodCBkZXZlbG9wZXJzIGNvb3JkaW5hdGUgcGVyZm9ybWFuY2UgY2FjaGluZywgbG9jYWxpemF0aW9uLCBhbmQgYSAyLWh1bmsgY29uZmxpY3QuJyxcbiAgICBhY3RpdmVEZXZDb3VudDogOCxcbiAgICB0YXJnZXRNZXJnZXM6IDUsXG4gICAgdGFyZ2V0SG90Zml4ZXM6IDEsXG4gICAgaXNUdXRvcmlhbDogZmFsc2UsXG4gICAgZXZlbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnczNfdG9ieScsXG4gICAgICAgIHRyaWdnZXJUaW1lOiAwLjQsXG4gICAgICAgIHRyaWdnZXJlZDogZmFsc2UsXG4gICAgICAgIHR5cGU6ICdzcGF3bl9icmFuY2gnLFxuICAgICAgICBicmFuY2hOYW1lOiAnZmVhdC9pbWFnZS1jYWNoZScsXG4gICAgICAgIGRldmVsb3BlcklkOiAndG9ieScsXG4gICAgICAgIGNvbW1pdE1lc3NhZ2U6ICdDYWNoZSBkaWFncmFtIHRodW1ibmFpbHMgaW4gbWVtb3J5JyxcbiAgICAgICAgZmlsZVBhdGg6ICdzcmMvY2FjaGUudHMnLFxuICAgICAgICBpc0J1Z2d5OiB0cnVlLFxuICAgICAgICBkaWZmOiBbXG4gICAgICAgICAgeyB0eXBlOiAnYWRkJywgdGV4dDogJ2NhY2hlLnNldChpZCwgYmxvYik7IC8vIEJVRzogbmV2ZXIgZXZpY3RzIG9sZCBlbnRyaWVzJyB9LFxuICAgICAgICBdLFxuICAgICAgICBmaXhNZXNzYWdlOiAnRml4OiBjYXAgY2FjaGUgYXQgNjQgZW50cmllcyAoTFJVKScsXG4gICAgICAgIGZpeERpZmY6IFtcbiAgICAgICAgICB7IHR5cGU6ICdhZGQnLCB0ZXh0OiAnaWYgKGNhY2hlLnNpemUgPj0gNjQpIGNhY2hlLmRlbGV0ZShvbGRlc3RLZXkpOycgfSxcbiAgICAgICAgICB7IHR5cGU6ICdhZGQnLCB0ZXh0OiAnY2FjaGUuc2V0KGlkLCBibG9iKTsnIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MzX25vcmEnLFxuICAgICAgICB0cmlnZ2VyVGltZTogMi4yLFxuICAgICAgICB0cmlnZ2VyZWQ6IGZhbHNlLFxuICAgICAgICB0eXBlOiAnc3Bhd25fYnJhbmNoJyxcbiAgICAgICAgYnJhbmNoTmFtZTogJ2ZlYXQvc3BhbmlzaC1wYWNrJyxcbiAgICAgICAgZGV2ZWxvcGVySWQ6ICdub3JhJyxcbiAgICAgICAgY29tbWl0TWVzc2FnZTogJ0FkZCBTcGFuaXNoIFVJIHRyYW5zbGF0aW9uIHN0cmluZ3MnLFxuICAgICAgICBmaWxlUGF0aDogJ3NyYy9pMThuLnRzJyxcbiAgICAgICAgZGlmZjogW1xuICAgICAgICAgIHsgdHlwZTogJ2FkZCcsIHRleHQ6ICdsb2NhbGVzLmVzID0geyBzdGFydDogXCJDb21lbnphclwiLCBzaGlwOiBcIlB1YmxpY2FyXCIgfTsnIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MzX3ByaXlhX3dpcCcsXG4gICAgICAgIHRyaWdnZXJUaW1lOiA0LjUsXG4gICAgICAgIHRyaWdnZXJlZDogZmFsc2UsXG4gICAgICAgIHR5cGU6ICdzcGF3bl9icmFuY2gnLFxuICAgICAgICBicmFuY2hOYW1lOiAnZmVhdC9vZmZsaW5lLW1vZGUnLFxuICAgICAgICBkZXZlbG9wZXJJZDogJ3ByaXlhJyxcbiAgICAgICAgY29tbWl0TWVzc2FnZTogJ1dJUDogZHJhZnQgc2VydmljZSB3b3JrZXIgc3luYycsXG4gICAgICAgIGZpbGVQYXRoOiAnc3JjL29mZmxpbmUudHMnLFxuICAgICAgICBpc1dpcDogdHJ1ZSxcbiAgICAgICAgZGlmZjogW3sgdHlwZTogJ2FkZCcsIHRleHQ6ICcvLyBXSVA6IHRlc3RpbmcgYmFja2dyb3VuZCBzeW5jIHF1ZXVlJyB9XSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczNfcHJpeWFfaG90Zml4JyxcbiAgICAgICAgdHJpZ2dlclRpbWU6IDYuNSxcbiAgICAgICAgdHJpZ2dlcmVkOiBmYWxzZSxcbiAgICAgICAgdHlwZTogJ3B1c2hfY29tbWl0JyxcbiAgICAgICAgYnJhbmNoTmFtZTogJ2ZlYXQvb2ZmbGluZS1tb2RlJyxcbiAgICAgICAgZGV2ZWxvcGVySWQ6ICdwcml5YScsXG4gICAgICAgIGNvbW1pdE1lc3NhZ2U6ICdIT1RGSVg6IHByZXZlbnQgZHVwbGljYXRlIGRlY2sgZXhwb3J0JyxcbiAgICAgICAgZmlsZVBhdGg6ICdzcmMvZXhwb3J0ZXIudHMnLFxuICAgICAgICBpc0hvdGZpeDogdHJ1ZSxcbiAgICAgICAgZGlmZjogW1xuICAgICAgICAgIHsgdHlwZTogJ2FkZCcsIHRleHQ6ICdpZiAoaXNFeHBvcnRpbmcpIHJldHVybjsgLy8gR3VhcmQgZG91YmxlLWNsaWNrJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzM19sZW8nLFxuICAgICAgICB0cmlnZ2VyVGltZTogOC41LFxuICAgICAgICB0cmlnZ2VyZWQ6IGZhbHNlLFxuICAgICAgICB0eXBlOiAnc3Bhd25fYnJhbmNoJyxcbiAgICAgICAgYnJhbmNoTmFtZTogJ2ZlYXQva2V5Ym9hcmQtbmF2JyxcbiAgICAgICAgZGV2ZWxvcGVySWQ6ICdsZW8nLFxuICAgICAgICBjb21taXRNZXNzYWdlOiAnQWRkIGFycm93LWtleSBkZWNrIG5hdmlnYXRpb24nLFxuICAgICAgICBmaWxlUGF0aDogJ3NyYy9pbnB1dE1hcC50cycsXG4gICAgICAgIGRpZmY6IFtcbiAgICAgICAgICB7IHR5cGU6ICdhZGQnLCB0ZXh0OiAna2V5cy5uZXh0Q2FyZCA9IFwiQXJyb3dSaWdodFwiOycgfSxcbiAgICAgICAgICB7IHR5cGU6ICdhZGQnLCB0ZXh0OiAna2V5cy5mbGlwQ2FyZCA9IFwiU3BhY2VcIjsnIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MzX2hhbmEnLFxuICAgICAgICB0cmlnZ2VyVGltZTogMTEuNSxcbiAgICAgICAgdHJpZ2dlcmVkOiBmYWxzZSxcbiAgICAgICAgdHlwZTogJ3NwYXduX2JyYW5jaCcsXG4gICAgICAgIGJyYW5jaE5hbWU6ICdmZWF0L2FjY2Vzc2liaWxpdHknLFxuICAgICAgICBkZXZlbG9wZXJJZDogJ2hhbmEnLFxuICAgICAgICBjb21taXRNZXNzYWdlOiAnQWRkIHNjcmVlbi1yZWFkZXIgbGFiZWxzICYgaGlnaC1jb250cmFzdCBmb2N1cycsXG4gICAgICAgIGZpbGVQYXRoOiAnc3JjL2lucHV0TWFwLnRzJyxcbiAgICAgICAgZGlmZjogW1xuICAgICAgICAgIHsgdHlwZTogJ2FkZCcsIHRleHQ6ICdhMTF5LmFubm91bmNlQ2FyZEZsaXAgPSB0cnVlOycgfSxcbiAgICAgICAgICB7IHR5cGU6ICdhZGQnLCB0ZXh0OiAna2V5cy5mbGlwQ2FyZCA9IFwiRW50ZXJcIjsgLy8gc3VwcG9ydHMgYm90aCBFbnRlciAmIFNwYWNlJyB9LFxuICAgICAgICBdLFxuICAgICAgICBjb25mbGljdDoge1xuICAgICAgICAgIGZpbGVQYXRoOiAnc3JjL2lucHV0TWFwLnRzJyxcbiAgICAgICAgICBnb2FsU3VtbWFyeTpcbiAgICAgICAgICAgICdUd28gaHVua3MhIEtlZXAgQk9USCBrZXlib2FyZCBuYXZpZ2F0aW9uIGFuZCBzY3JlZW4tcmVhZGVyIGFubm91bmNlbWVudHMgaW4gSHVuayAxLCBhbmQgaW4gSHVuayAyIGtlZXAgdGhlIGZpeGVkIHNlY3VyaXR5IHRpbWVvdXQgZnJvbSBJbmNvbWluZyEnLFxuICAgICAgICAgIGh1bmtzOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnczNfaDEnLFxuICAgICAgICAgICAgICB0aXRsZTogJ0h1bmsgMSBcdTIwMTQgQ29udHJvbHMgJiBBY2Nlc3NpYmlsaXR5JyxcbiAgICAgICAgICAgICAgbGVmdEF1dGhvcjogJ0xlbyBNb3JhbGVzJyxcbiAgICAgICAgICAgICAgbGVmdExhYmVsOiAnQ3VycmVudCAobWFpbiknLFxuICAgICAgICAgICAgICBsZWZ0TGluZXM6IFsna2V5cy5uZXh0Q2FyZCA9IFwiQXJyb3dSaWdodFwiOycsICdrZXlzLmZsaXBDYXJkID0gXCJTcGFjZVwiOyddLFxuICAgICAgICAgICAgICByaWdodEF1dGhvcjogJ0hhbmEgU2F0bycsXG4gICAgICAgICAgICAgIHJpZ2h0TGFiZWw6ICdJbmNvbWluZyAoZmVhdC9hY2Nlc3NpYmlsaXR5KScsXG4gICAgICAgICAgICAgIHJpZ2h0TGluZXM6IFsnYTExeS5hbm5vdW5jZUNhcmRGbGlwID0gdHJ1ZTsnLCAnYTExeS5mb2N1c1JpbmdXaWR0aCA9IDM7J10sXG4gICAgICAgICAgICAgIGNvbWJpbmVkTGluZXM6IFtcbiAgICAgICAgICAgICAgICAna2V5cy5uZXh0Q2FyZCA9IFwiQXJyb3dSaWdodFwiOycsXG4gICAgICAgICAgICAgICAgJ2tleXMuZmxpcENhcmQgPSBcIlNwYWNlXCI7JyxcbiAgICAgICAgICAgICAgICAnYTExeS5hbm5vdW5jZUNhcmRGbGlwID0gdHJ1ZTsnLFxuICAgICAgICAgICAgICAgICdhMTF5LmZvY3VzUmluZ1dpZHRoID0gMzsnLFxuICAgICAgICAgICAgICBdLFxuICAgICAgICAgICAgICBjb3JyZWN0Q2hvaWNlOiAnYm90aCcsXG4gICAgICAgICAgICAgIHdyb25nSGludExlZnQ6ICdEb25cXCd0IGRyb3AgSGFuYVxcJ3MgYWNjZXNzaWJpbGl0eSBhbm5vdW5jZW1lbnRzIScsXG4gICAgICAgICAgICAgIHdyb25nSGludFJpZ2h0OiAnRG9uXFwndCBkcm9wIExlb1xcJ3MgYXJyb3cta2V5IGRlY2sgbmF2aWdhdGlvbiEnLFxuICAgICAgICAgICAgICB3cm9uZ0hpbnRCb3RoOiAnJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnczNfaDInLFxuICAgICAgICAgICAgICB0aXRsZTogJ0h1bmsgMiBcdTIwMTQgRm9jdXMgRGVsYXkgQnVnZml4IChSZXBsYWNlIE9sZCBCdWcpJyxcbiAgICAgICAgICAgICAgbGVmdEF1dGhvcjogJ0xlZ2FjeSBDb2RlJyxcbiAgICAgICAgICAgICAgbGVmdExhYmVsOiAnQ3VycmVudCAobWFpbiBcdTIwMTQgc2xvdyA5MDBtcyBsYWcpJyxcbiAgICAgICAgICAgICAgbGVmdExpbmVzOiBbJ2NvbnN0IGZvY3VzRGVsYXlNcyA9IDkwMDsgLy8gVG9vIHNsdWdnaXNoJ10sXG4gICAgICAgICAgICAgIHJpZ2h0QXV0aG9yOiAnSGFuYSBTYXRvJyxcbiAgICAgICAgICAgICAgcmlnaHRMYWJlbDogJ0luY29taW5nIChzbmFwcHkgNTBtcyBmaXgpJyxcbiAgICAgICAgICAgICAgcmlnaHRMaW5lczogWydjb25zdCBmb2N1c0RlbGF5TXMgPSA1MDsgLy8gQ3Jpc3AgcmVzcG9uc2UnXSxcbiAgICAgICAgICAgICAgY29tYmluZWRMaW5lczogWydjb25zdCBmb2N1c0RlbGF5TXMgPSA5MDA7JywgJ2NvbnN0IGZvY3VzRGVsYXlNcyA9IDUwOyAvLyBEdXBsaWNhdGUgY29uc3QhJ10sXG4gICAgICAgICAgICAgIGNvcnJlY3RDaG9pY2U6ICdyaWdodCcsXG4gICAgICAgICAgICAgIHdyb25nSGludExlZnQ6ICc5MDBtcyBpcyB0aGUgb2xkIHNsdWdnaXNoIGJ1Z1x1MjAxNHBpY2sgSW5jb21pbmcgKDUwbXMpIHRvIGZpeCBpdCEnLFxuICAgICAgICAgICAgICB3cm9uZ0hpbnRSaWdodDogJycsXG4gICAgICAgICAgICAgIHdyb25nSGludEJvdGg6ICdDb21iaW5pbmcgYm90aCBjcmVhdGVzIGEgZHVwbGljYXRlIGBjb25zdCBmb2N1c0RlbGF5TXNgIGVycm9yISBQaWNrIEluY29taW5nICg1MG1zKS4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzM19zYW1pcicsXG4gICAgICAgIHRyaWdnZXJUaW1lOiAxNC4wLFxuICAgICAgICB0cmlnZ2VyZWQ6IGZhbHNlLFxuICAgICAgICB0eXBlOiAnc3Bhd25fYnJhbmNoJyxcbiAgICAgICAgYnJhbmNoTmFtZTogJ2ZlYXQvdGFnLWZpbHRlcnMnLFxuICAgICAgICBkZXZlbG9wZXJJZDogJ3NhbWlyJyxcbiAgICAgICAgY29tbWl0TWVzc2FnZTogJ0ZpbHRlciBkZWNrcyBieSBzdWJqZWN0IHRhZycsXG4gICAgICAgIGZpbGVQYXRoOiAnc3JjL3RhZ3MudHMnLFxuICAgICAgICBkaWZmOiBbeyB0eXBlOiAnYWRkJywgdGV4dDogJ2V4cG9ydCBjb25zdCBmaWx0ZXJCeVRhZyA9IChkLCB0KSA9PiBkLmZpbHRlcih4ID0+IHgudGFncy5pbmNsdWRlcyh0KSk7JyB9XSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIHNwcmludE51bWJlcjogNCxcbiAgICB0aXRsZTogJ0FsbC1IYW5kcyB2Mi4wIExhdW5jaCcsXG4gICAgcmVsZWFzZVZlcnNpb246ICd2Mi4wJyxcbiAgICBzdWJ0aXRsZTogJ0FsbCAxMCBkZXZlbG9wZXJzIGVkaXQgdGhlIGFwcCBzaW11bHRhbmVvdXNseSEgS2VlcCBtYWluIGdyZWVuIGFuZCBzaGlwIHYyLjAuJyxcbiAgICBhY3RpdmVEZXZDb3VudDogMTAsXG4gICAgdGFyZ2V0TWVyZ2VzOiA2LFxuICAgIHRhcmdldEhvdGZpeGVzOiAyLFxuICAgIGlzVHV0b3JpYWw6IGZhbHNlLFxuICAgIGV2ZW50czogW1xuICAgICAge1xuICAgICAgICBpZDogJ3M0X2VsaScsXG4gICAgICAgIHRyaWdnZXJUaW1lOiAwLjQsXG4gICAgICAgIHRyaWdnZXJlZDogZmFsc2UsXG4gICAgICAgIHR5cGU6ICdzcGF3bl9icmFuY2gnLFxuICAgICAgICBicmFuY2hOYW1lOiAnZmVhdC9yYXRlLWxpbWl0ZXInLFxuICAgICAgICBkZXZlbG9wZXJJZDogJ2VsaScsXG4gICAgICAgIGNvbW1pdE1lc3NhZ2U6ICdQcm90ZWN0IHF1aXogQVBJIGZyb20gc3BhbSBjbGlja3MnLFxuICAgICAgICBmaWxlUGF0aDogJ3NyYy9zZWN1cml0eS50cycsXG4gICAgICAgIGRpZmY6IFt7IHR5cGU6ICdhZGQnLCB0ZXh0OiAnZXhwb3J0IGNvbnN0IG1heFJlcXVlc3RzUGVyTWluID0gNjA7JyB9XSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczRfdG9ieScsXG4gICAgICAgIHRyaWdnZXJUaW1lOiAyLjAsXG4gICAgICAgIHRyaWdnZXJlZDogZmFsc2UsXG4gICAgICAgIHR5cGU6ICdzcGF3bl9icmFuY2gnLFxuICAgICAgICBicmFuY2hOYW1lOiAnZmVhdC9mYXN0LWJvb3QnLFxuICAgICAgICBkZXZlbG9wZXJJZDogJ3RvYnknLFxuICAgICAgICBjb21taXRNZXNzYWdlOiAnUHJlbG9hZCBjb3JlIGZvbnRzIGFuZCBzdHVkeSBpY29ucycsXG4gICAgICAgIGZpbGVQYXRoOiAnc3JjL2Jvb3QudHMnLFxuICAgICAgICBpc0J1Z2d5OiB0cnVlLFxuICAgICAgICBkaWZmOiBbeyB0eXBlOiAnYWRkJywgdGV4dDogJ2xvYWRGb250KG51bGwpOyAvLyBCVUc6IG1pc3NpbmcgZm9udCBwYXRoJyB9XSxcbiAgICAgICAgZml4TWVzc2FnZTogJ0ZpeDogcGFzcyB2YWxpZCBDaGFrcmFQZXRjaCBmb250IFVSTCcsXG4gICAgICAgIGZpeERpZmY6IFt7IHR5cGU6ICdhZGQnLCB0ZXh0OiAnbG9hZEZvbnQoXCJhc3NldHMvZm9udHMvQ2hha3JhUGV0Y2gtQm9sZC50dGZcIik7JyB9XSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczRfY2hsb2Vfd2lwJyxcbiAgICAgICAgdHJpZ2dlclRpbWU6IDMuOCxcbiAgICAgICAgdHJpZ2dlcmVkOiBmYWxzZSxcbiAgICAgICAgdHlwZTogJ3NwYXduX2JyYW5jaCcsXG4gICAgICAgIGJyYW5jaE5hbWU6ICdmZWF0L2RhaWx5LXN0cmVhaycsXG4gICAgICAgIGRldmVsb3BlcklkOiAnY2hsb2UnLFxuICAgICAgICBjb21taXRNZXNzYWdlOiAnV0lQOiBhbmltYXRlZCBzdHJlYWsgdHJvcGh5IGRyYXdlcicsXG4gICAgICAgIGZpbGVQYXRoOiAnc3JjL3N0cmVhay50cycsXG4gICAgICAgIGlzV2lwOiB0cnVlLFxuICAgICAgICBkaWZmOiBbeyB0eXBlOiAnYWRkJywgdGV4dDogJy8vIFdJUDogdHJvcGh5IHBhcnRpY2xlIGFuaW1hdGlvbiBwZW5kaW5nJyB9XSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczRfY2hsb2VfaG90Zml4JyxcbiAgICAgICAgdHJpZ2dlclRpbWU6IDUuNSxcbiAgICAgICAgdHJpZ2dlcmVkOiBmYWxzZSxcbiAgICAgICAgdHlwZTogJ3B1c2hfY29tbWl0JyxcbiAgICAgICAgYnJhbmNoTmFtZTogJ2ZlYXQvZGFpbHktc3RyZWFrJyxcbiAgICAgICAgZGV2ZWxvcGVySWQ6ICdjaGxvZScsXG4gICAgICAgIGNvbW1pdE1lc3NhZ2U6ICdIT1RGSVg6IHRpbWV6b25lIG1pZG5pZ2h0IHN0cmVhayByZXNldCcsXG4gICAgICAgIGZpbGVQYXRoOiAnc3JjL3N0cmVha0RhdGUudHMnLFxuICAgICAgICBpc0hvdGZpeDogdHJ1ZSxcbiAgICAgICAgZGlmZjogW3sgdHlwZTogJ2FkZCcsIHRleHQ6ICdjb25zdCB0b2RheSA9IG5ldyBEYXRlKCkudG9Mb2NhbGVEYXRlU3RyaW5nKCk7JyB9XSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczRfbm9yYScsXG4gICAgICAgIHRyaWdnZXJUaW1lOiA3LjAsXG4gICAgICAgIHRyaWdnZXJlZDogZmFsc2UsXG4gICAgICAgIHR5cGU6ICdzcGF3bl9icmFuY2gnLFxuICAgICAgICBicmFuY2hOYW1lOiAnZmVhdC9ydGwtbGF5b3V0JyxcbiAgICAgICAgZGV2ZWxvcGVySWQ6ICdub3JhJyxcbiAgICAgICAgY29tbWl0TWVzc2FnZTogJ1N1cHBvcnQgcmlnaHQtdG8tbGVmdCBsYW5ndWFnZSBsYXlvdXRzJyxcbiAgICAgICAgZmlsZVBhdGg6ICdzcmMvbGF5b3V0LnRzJyxcbiAgICAgICAgZGlmZjogW3sgdHlwZTogJ2FkZCcsIHRleHQ6ICdkb2N1bWVudC5kaXIgPSBsb2NhbGUuaXNSdGwgPyBcInJ0bFwiIDogXCJsdHJcIjsnIH1dLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzNF9tYXlhJyxcbiAgICAgICAgdHJpZ2dlclRpbWU6IDkuMixcbiAgICAgICAgdHJpZ2dlcmVkOiBmYWxzZSxcbiAgICAgICAgdHlwZTogJ3NwYXduX2JyYW5jaCcsXG4gICAgICAgIGJyYW5jaE5hbWU6ICdmZWF0L2Rhc2hib2FyZC12MicsXG4gICAgICAgIGRldmVsb3BlcklkOiAnbWF5YScsXG4gICAgICAgIGNvbW1pdE1lc3NhZ2U6ICdBZGQgbmVvbiBwcm9ncmVzcyByaW5nIHRvIGhvbWUgc2NyZWVuJyxcbiAgICAgICAgZmlsZVBhdGg6ICdzcmMvZGFzaGJvYXJkLnRzJyxcbiAgICAgICAgZGlmZjogW3sgdHlwZTogJ2FkZCcsIHRleHQ6ICdleHBvcnQgY29uc3Qgc2hvd05lb25SaW5nID0gdHJ1ZTsnIH1dLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzNF9kZXZvbicsXG4gICAgICAgIHRyaWdnZXJUaW1lOiAxMS41LFxuICAgICAgICB0cmlnZ2VyZWQ6IGZhbHNlLFxuICAgICAgICB0eXBlOiAnc3Bhd25fYnJhbmNoJyxcbiAgICAgICAgYnJhbmNoTmFtZTogJ2ZlYXQvY2VsZWJyYXRpb24tc2Z4JyxcbiAgICAgICAgZGV2ZWxvcGVySWQ6ICdkZXZvbicsXG4gICAgICAgIGNvbW1pdE1lc3NhZ2U6ICdBZGQgc3ludGggZmFuZmFyZSBvbiAxMDAlIHF1aXogc2NvcmUnLFxuICAgICAgICBmaWxlUGF0aDogJ3NyYy9kYXNoYm9hcmQudHMnLFxuICAgICAgICBkaWZmOiBbeyB0eXBlOiAnYWRkJywgdGV4dDogJ2V4cG9ydCBjb25zdCBwbGF5UXVpekZhbmZhcmUgPSB0cnVlOycgfV0sXG4gICAgICAgIGNvbmZsaWN0OiB7XG4gICAgICAgICAgZmlsZVBhdGg6ICdzcmMvZGFzaGJvYXJkLnRzJyxcbiAgICAgICAgICBnb2FsU3VtbWFyeTpcbiAgICAgICAgICAgICdNYXlhIGFkZGVkIHRoZSBOZW9uIFByb2dyZXNzIFJpbmcgYW5kIERldm9uIGFkZGVkIHRoZSBRdWl6IEZhbmZhcmUgaW4gZGFzaGJvYXJkLnRzLiBDb21iaW5lIEJPVEghJyxcbiAgICAgICAgICBodW5rczogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ3M0X2gxJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdIdW5rIDEgXHUyMDE0IERhc2hib2FyZCBSZXdhcmRzJyxcbiAgICAgICAgICAgICAgbGVmdEF1dGhvcjogJ01heWEgTGluJyxcbiAgICAgICAgICAgICAgbGVmdExhYmVsOiAnQ3VycmVudCAobWFpbiknLFxuICAgICAgICAgICAgICBsZWZ0TGluZXM6IFsnZXhwb3J0IGNvbnN0IHNob3dOZW9uUmluZyA9IHRydWU7J10sXG4gICAgICAgICAgICAgIHJpZ2h0QXV0aG9yOiAnRGV2b24gQnJvb2tzJyxcbiAgICAgICAgICAgICAgcmlnaHRMYWJlbDogJ0luY29taW5nIChmZWF0L2NlbGVicmF0aW9uLXNmeCknLFxuICAgICAgICAgICAgICByaWdodExpbmVzOiBbJ2V4cG9ydCBjb25zdCBwbGF5UXVpekZhbmZhcmUgPSB0cnVlOyddLFxuICAgICAgICAgICAgICBjb21iaW5lZExpbmVzOiBbXG4gICAgICAgICAgICAgICAgJ2V4cG9ydCBjb25zdCBzaG93TmVvblJpbmcgPSB0cnVlOycsXG4gICAgICAgICAgICAgICAgJ2V4cG9ydCBjb25zdCBwbGF5UXVpekZhbmZhcmUgPSB0cnVlOycsXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICAgIGNvcnJlY3RDaG9pY2U6ICdib3RoJyxcbiAgICAgICAgICAgICAgd3JvbmdIaW50TGVmdDogJ0tlZXBpbmcgb25seSBDdXJyZW50IGRyb3BzIERldm9uXFwncyBjZWxlYnJhdGlvbiBmYW5mYXJlIScsXG4gICAgICAgICAgICAgIHdyb25nSGludFJpZ2h0OiAnS2VlcGluZyBvbmx5IEluY29taW5nIGRyb3BzIE1heWFcXCdzIG5lb24gcHJvZ3Jlc3MgcmluZyEnLFxuICAgICAgICAgICAgICB3cm9uZ0hpbnRCb3RoOiAnJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczRfZWxpX3dpcCcsXG4gICAgICAgIHRyaWdnZXJUaW1lOiAxMy41LFxuICAgICAgICB0cmlnZ2VyZWQ6IGZhbHNlLFxuICAgICAgICB0eXBlOiAnc3Bhd25fYnJhbmNoJyxcbiAgICAgICAgYnJhbmNoTmFtZTogJ2ZlYXQvb2F1dGgtdjInLFxuICAgICAgICBkZXZlbG9wZXJJZDogJ2VsaScsXG4gICAgICAgIGNvbW1pdE1lc3NhZ2U6ICdXSVA6IGNsYXNzcm9vbSBTU08gcHJvdG90eXBlJyxcbiAgICAgICAgZmlsZVBhdGg6ICdzcmMvc3NvLnRzJyxcbiAgICAgICAgaXNXaXA6IHRydWUsXG4gICAgICAgIGRpZmY6IFt7IHR5cGU6ICdhZGQnLCB0ZXh0OiAnLy8gV0lQOiBhd2FpdGluZyBzY2hvb2wgc2FuZGJveCBjcmVkZW50aWFscycgfV0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3M0X2VsaV9ob3RmaXgnLFxuICAgICAgICB0cmlnZ2VyVGltZTogMTUuMixcbiAgICAgICAgdHJpZ2dlcmVkOiBmYWxzZSxcbiAgICAgICAgdHlwZTogJ3B1c2hfY29tbWl0JyxcbiAgICAgICAgYnJhbmNoTmFtZTogJ2ZlYXQvb2F1dGgtdjInLFxuICAgICAgICBkZXZlbG9wZXJJZDogJ2VsaScsXG4gICAgICAgIGNvbW1pdE1lc3NhZ2U6ICdIT1RGSVg6IGV4cGlyZSBzdGFsZSBzZXNzaW9uIHRva2VuJyxcbiAgICAgICAgZmlsZVBhdGg6ICdzcmMvc2Vzc2lvbi50cycsXG4gICAgICAgIGlzSG90Zml4OiB0cnVlLFxuICAgICAgICBkaWZmOiBbeyB0eXBlOiAnYWRkJywgdGV4dDogJ2lmIChEYXRlLm5vdygpID4gdG9rZW4uZXhwaXJlc0F0KSByZXR1cm4gbG9nb3V0KCk7JyB9XSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczRfaGFuYScsXG4gICAgICAgIHRyaWdnZXJUaW1lOiAxNy4wLFxuICAgICAgICB0cmlnZ2VyZWQ6IGZhbHNlLFxuICAgICAgICB0eXBlOiAnc3Bhd25fYnJhbmNoJyxcbiAgICAgICAgYnJhbmNoTmFtZTogJ2ZlYXQvc3R1ZHktYmFkZ2VzJyxcbiAgICAgICAgZGV2ZWxvcGVySWQ6ICdoYW5hJyxcbiAgICAgICAgY29tbWl0TWVzc2FnZTogJ0FkZCBUZWFtIEhlbHBlciAmIEJ1ZyBIdW50ZXIgYmFkZ2VzJyxcbiAgICAgICAgZmlsZVBhdGg6ICdzcmMvYmFkZ2VzLnRzJyxcbiAgICAgICAgaXNCdWdneTogdHJ1ZSxcbiAgICAgICAgZGlmZjogW3sgdHlwZTogJ2FkZCcsIHRleHQ6ICdiYWRnZS5wb2ludHMgPSBcIjEwMFwiOyAvLyBCVUc6IHN0cmluZyBpbnN0ZWFkIG9mIG51bWJlcicgfV0sXG4gICAgICAgIGZpeE1lc3NhZ2U6ICdGaXg6IHN0b3JlIGJhZGdlIHBvaW50cyBhcyBudW1lcmljIHZhbHVlJyxcbiAgICAgICAgZml4RGlmZjogW3sgdHlwZTogJ2FkZCcsIHRleHQ6ICdiYWRnZS5wb2ludHMgPSAxMDA7JyB9XSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRTcHJpbnRDb25maWcoc3ByaW50TnVtYmVyOiBudW1iZXIpOiBTcHJpbnRDb25maWcge1xuICBjb25zdCBwcmVzZXQgPSBTUFJJTlRfQ09ORklHUy5maW5kKChzKSA9PiBzLnNwcmludE51bWJlciA9PT0gc3ByaW50TnVtYmVyKTtcbiAgaWYgKHByZXNldCkge1xuICAgIHJldHVybiBzdHJ1Y3R1cmVkQ2xvbmUocHJlc2V0KTtcbiAgfVxuXG4gIC8vIFByb2NlZHVyYWwgZW5kbGVzcyBzcHJpbnQgZm9yIFNwcmludCA1KyB1c2luZyBhbGwgMTAgZGV2ZWxvcGVyc1xuICBjb25zdCB2ZXJzaW9uTWFqb3IgPSAyO1xuICBjb25zdCB2ZXJzaW9uTWlub3IgPSBzcHJpbnROdW1iZXIgLSA0O1xuICBjb25zdCB0YXJnZXRNZXJnZXMgPSBNYXRoLm1pbig3LCA0ICsgKHNwcmludE51bWJlciAlIDMpKTtcbiAgY29uc3QgdGFyZ2V0SG90Zml4ZXMgPSAyO1xuICBjb25zdCBldmVudHM6IFNjaGVkdWxlZEV2ZW50W10gPSBbXTtcblxuICBjb25zdCBmZWF0dXJlVGVtcGxhdGVzID0gW1xuICAgIHsgc2x1ZzogJ2ZlYXQvcXVpei10aW1lcicsIG1zZzogJ0FkZCBjb3VudGRvd24gYmFyIHRvIHByYWN0aWNlIHF1aXonLCBmaWxlOiAnc3JjL3F1aXpVaS50cycsIGxpbmU6ICdleHBvcnQgY29uc3QgcXVpekNvdW50ZG93biA9IHRydWU7JyB9LFxuICAgIHsgc2x1ZzogJ2ZlYXQvZGFyay1jYXJkcycsIG1zZzogJ0FkZCBtaWRuaWdodCBjYXJkIGJvcmRlcnMnLCBmaWxlOiAnc3JjL2NhcmRTdHlsZS50cycsIGxpbmU6ICdleHBvcnQgY29uc3QgYm9yZGVyR2xvdyA9IFwiIzIyZDNlZVwiOycgfSxcbiAgICB7IHNsdWc6ICdmZWF0L3ZvaWNlLXJlYWQnLCBtc2c6ICdBZGQgcmVhZC1hbG91ZCB0b2dnbGUgZm9yIG5vdGVzJywgZmlsZTogJ3NyYy9zcGVlY2gudHMnLCBsaW5lOiAnZXhwb3J0IGNvbnN0IHJlYWRBbG91ZCA9IHRydWU7JyB9LFxuICAgIHsgc2x1ZzogJ2ZlYXQvb2ZmbGluZS1zeW5jJywgbXNnOiAnUXVldWUgb2ZmbGluZSBmbGFzaGNhcmQgZWRpdHMnLCBmaWxlOiAnc3JjL3N5bmNRdWV1ZS50cycsIGxpbmU6ICdleHBvcnQgY29uc3QgcmV0cnlEZWxheU1zID0gMTUwMDsnIH0sXG4gICAgeyBzbHVnOiAnZmVhdC9zdHJlYWstZmlyZScsIG1zZzogJ1Nob3cgNy1kYXkgc3R1ZHkgc3RyZWFrIGJhZGdlJywgZmlsZTogJ3NyYy9zdHJlYWtVaS50cycsIGxpbmU6ICdleHBvcnQgY29uc3Qgc3RyZWFrR29hbCA9IDc7JyB9LFxuICAgIHsgc2x1ZzogJ2ZlYXQvcGRmLWV4cG9ydCcsIG1zZzogJ0V4cG9ydCBzdHVkeSBndWlkZSB0byBwcmludGFibGUgc2hlZXQnLCBmaWxlOiAnc3JjL3ByaW50LnRzJywgbGluZTogJ2V4cG9ydCBjb25zdCBwcmludE1hcmdpbnMgPSAxNjsnIH0sXG4gICAgeyBzbHVnOiAnZmVhdC9ncm91cC1wb2xsJywgbXNnOiAnQWRkIHF1aWNrIHBvbGwgdG8gc3R1ZHkgcm9vbXMnLCBmaWxlOiAnc3JjL3BvbGwudHMnLCBsaW5lOiAnZXhwb3J0IGNvbnN0IG1heFBvbGxPcHRpb25zID0gNDsnIH0sXG4gIF07XG5cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCB0YXJnZXRNZXJnZXM7IGkrKykge1xuICAgIGNvbnN0IGRldiA9IERFVkVMT1BFUlNbKHNwcmludE51bWJlciAqIDMgKyBpKSAlIERFVkVMT1BFUlMubGVuZ3RoXTtcbiAgICBjb25zdCB0cGwgPSBmZWF0dXJlVGVtcGxhdGVzWyhzcHJpbnROdW1iZXIgKyBpKSAlIGZlYXR1cmVUZW1wbGF0ZXMubGVuZ3RoXTtcbiAgICBjb25zdCBpc0J1Z2d5ID0gaSA9PT0gMSB8fCBpID09PSA0O1xuICAgIGNvbnN0IGhhc0NvbmZsaWN0ID0gaSA9PT0gMjtcbiAgICBjb25zdCBvdGhlckRldiA9IERFVkVMT1BFUlNbKHNwcmludE51bWJlciAqIDMgKyBpICsgMSkgJSBERVZFTE9QRVJTLmxlbmd0aF07XG5cbiAgICBldmVudHMucHVzaCh7XG4gICAgICBpZDogYHMke3NwcmludE51bWJlcn1fZiR7aX1gLFxuICAgICAgdHJpZ2dlclRpbWU6IDAuNSArIGkgKiAyLjgsXG4gICAgICB0cmlnZ2VyZWQ6IGZhbHNlLFxuICAgICAgdHlwZTogJ3NwYXduX2JyYW5jaCcsXG4gICAgICBicmFuY2hOYW1lOiBgJHt0cGwuc2x1Z30tJHtzcHJpbnROdW1iZXJ9YCxcbiAgICAgIGRldmVsb3BlcklkOiBkZXYuaWQsXG4gICAgICBjb21taXRNZXNzYWdlOiB0cGwubXNnLFxuICAgICAgZmlsZVBhdGg6IHRwbC5maWxlLFxuICAgICAgaXNCdWdneSxcbiAgICAgIGRpZmY6IFt7IHR5cGU6ICdhZGQnLCB0ZXh0OiBpc0J1Z2d5ID8gYCR7dHBsLmxpbmV9IC8vIEJVRzogdHlwbyBpbiBjb25maWdgIDogdHBsLmxpbmUgfV0sXG4gICAgICBmaXhNZXNzYWdlOiBpc0J1Z2d5ID8gYEZpeDogcmVwYWlyICR7dHBsLnNsdWd9IHVuaXQgdGVzdGAgOiB1bmRlZmluZWQsXG4gICAgICBmaXhEaWZmOiBpc0J1Z2d5ID8gW3sgdHlwZTogJ2FkZCcsIHRleHQ6IHRwbC5saW5lIH1dIDogdW5kZWZpbmVkLFxuICAgICAgY29uZmxpY3Q6IGhhc0NvbmZsaWN0XG4gICAgICAgID8ge1xuICAgICAgICAgICAgZmlsZVBhdGg6IHRwbC5maWxlLFxuICAgICAgICAgICAgZ29hbFN1bW1hcnk6IGAke290aGVyRGV2Lm5hbWV9IGFuZCAke2Rldi5uYW1lfSBib3RoIHVwZGF0ZWQgJHt0cGwuZmlsZX0uIENvbWJpbmUgQk9USCBzZXR0aW5ncyBjbGVhbmx5IWAsXG4gICAgICAgICAgICBodW5rczogW1xuICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgaWQ6IGBzJHtzcHJpbnROdW1iZXJ9X2gxYCxcbiAgICAgICAgICAgICAgICB0aXRsZTogJ0h1bmsgMSBcdTIwMTQgU2hhcmVkIEZlYXR1cmUgQ29uZmlnJyxcbiAgICAgICAgICAgICAgICBsZWZ0QXV0aG9yOiBvdGhlckRldi5uYW1lLFxuICAgICAgICAgICAgICAgIGxlZnRMYWJlbDogJ0N1cnJlbnQgKG1haW4pJyxcbiAgICAgICAgICAgICAgICBsZWZ0TGluZXM6IFsnZXhwb3J0IGNvbnN0IHNoYXJlZE1vZGUgPSBcImFjdGl2ZVwiOyddLFxuICAgICAgICAgICAgICAgIHJpZ2h0QXV0aG9yOiBkZXYubmFtZSxcbiAgICAgICAgICAgICAgICByaWdodExhYmVsOiBgSW5jb21pbmcgKCR7dHBsLnNsdWd9LSR7c3ByaW50TnVtYmVyfSlgLFxuICAgICAgICAgICAgICAgIHJpZ2h0TGluZXM6IFt0cGwubGluZV0sXG4gICAgICAgICAgICAgICAgY29tYmluZWRMaW5lczogWydleHBvcnQgY29uc3Qgc2hhcmVkTW9kZSA9IFwiYWN0aXZlXCI7JywgdHBsLmxpbmVdLFxuICAgICAgICAgICAgICAgIGNvcnJlY3RDaG9pY2U6ICdib3RoJyxcbiAgICAgICAgICAgICAgICB3cm9uZ0hpbnRMZWZ0OiBgS2VlcGluZyBvbmx5IEN1cnJlbnQgZHJvcHMgJHtkZXYubmFtZX0ncyBmZWF0dXJlIWAsXG4gICAgICAgICAgICAgICAgd3JvbmdIaW50UmlnaHQ6IGBLZWVwaW5nIG9ubHkgSW5jb21pbmcgZHJvcHMgJHtvdGhlckRldi5uYW1lfSdzIHVwZGF0ZSFgLFxuICAgICAgICAgICAgICAgIHdyb25nSGludEJvdGg6ICcnLFxuICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICB9XG4gICAgICAgIDogdW5kZWZpbmVkLFxuICAgIH0pO1xuICB9XG5cbiAgZm9yIChsZXQgaCA9IDA7IGggPCB0YXJnZXRIb3RmaXhlczsgaCsrKSB7XG4gICAgY29uc3QgZGV2ID0gREVWRUxPUEVSU1soc3ByaW50TnVtYmVyICogNSArIGggKyAyKSAlIERFVkVMT1BFUlMubGVuZ3RoXTtcbiAgICBjb25zdCBiTmFtZSA9IGBmZWF0L3dpcC1sYWItJHtzcHJpbnROdW1iZXJ9LSR7aCArIDF9YDtcbiAgICBldmVudHMucHVzaCh7XG4gICAgICBpZDogYHMke3NwcmludE51bWJlcn1fd2lwXyR7aH1gLFxuICAgICAgdHJpZ2dlclRpbWU6IDMuMCArIGggKiA2LjAsXG4gICAgICB0cmlnZ2VyZWQ6IGZhbHNlLFxuICAgICAgdHlwZTogJ3NwYXduX2JyYW5jaCcsXG4gICAgICBicmFuY2hOYW1lOiBiTmFtZSxcbiAgICAgIGRldmVsb3BlcklkOiBkZXYuaWQsXG4gICAgICBjb21taXRNZXNzYWdlOiAnV0lQOiBleHBlcmltZW50YWwgbGFiIHByb3RvdHlwZScsXG4gICAgICBmaWxlUGF0aDogJ3NyYy9sYWIudHMnLFxuICAgICAgaXNXaXA6IHRydWUsXG4gICAgICBkaWZmOiBbeyB0eXBlOiAnYWRkJywgdGV4dDogJy8vIFdJUDogZG8gbm90IG1lcmdlIGZ1bGwgYnJhbmNoIHlldCcgfV0sXG4gICAgfSk7XG4gICAgZXZlbnRzLnB1c2goe1xuICAgICAgaWQ6IGBzJHtzcHJpbnROdW1iZXJ9X2hmXyR7aH1gLFxuICAgICAgdHJpZ2dlclRpbWU6IDQuNSArIGggKiA2LjAsXG4gICAgICB0cmlnZ2VyZWQ6IGZhbHNlLFxuICAgICAgdHlwZTogJ3B1c2hfY29tbWl0JyxcbiAgICAgIGJyYW5jaE5hbWU6IGJOYW1lLFxuICAgICAgZGV2ZWxvcGVySWQ6IGRldi5pZCxcbiAgICAgIGNvbW1pdE1lc3NhZ2U6IGggPT09IDAgPyAnSE9URklYOiBwYXRjaCBsb2dpbiByZWRpcmVjdCBsb29wJyA6ICdIT1RGSVg6IGd1YXJkIGVtcHR5IHF1aXogbGlzdCcsXG4gICAgICBmaWxlUGF0aDogaCA9PT0gMCA/ICdzcmMvYXV0aC50cycgOiAnc3JjL3F1aXpMaXN0LnRzJyxcbiAgICAgIGlzSG90Zml4OiB0cnVlLFxuICAgICAgZGlmZjogW3sgdHlwZTogJ2FkZCcsIHRleHQ6IGggPT09IDAgPyAnaWYgKHJlZGlyZWN0Q291bnQgPiAyKSByZXR1cm4gaG9tZSgpOycgOiAnaWYgKCFsaXN0Lmxlbmd0aCkgcmV0dXJuIGVtcHR5U3RhdGUoKTsnIH1dLFxuICAgIH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBzcHJpbnROdW1iZXIsXG4gICAgdGl0bGU6IGBDb250aW51b3VzIERlbGl2ZXJ5ICMke3NwcmludE51bWJlcn1gLFxuICAgIHJlbGVhc2VWZXJzaW9uOiBgdiR7dmVyc2lvbk1ham9yfS4ke3ZlcnNpb25NaW5vcn1gLFxuICAgIHN1YnRpdGxlOiAnQWxsIDEwIGRldmVsb3BlcnMgcHVzaCBvbmdvaW5nIHVwZGF0ZXMuIEtlZXAgbWFpbiBncmVlbiBhbmQgc2hpcCBvbiBzY2hlZHVsZSEnLFxuICAgIGFjdGl2ZURldkNvdW50OiAxMCxcbiAgICB0YXJnZXRNZXJnZXMsXG4gICAgdGFyZ2V0SG90Zml4ZXMsXG4gICAgaXNUdXRvcmlhbDogZmFsc2UsXG4gICAgZXZlbnRzLFxuICB9O1xufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQge1xuICBCcmFuY2gsXG4gIENvbW1pdE5vZGUsXG4gIENvbmNlcHRJZCxcbiAgQ29uZmxpY3RTcGVjLFxuICBEaWZmTGluZSxcbiAgRW5lcmd5UHVsc2UsXG4gIEdhbWVTY3JlZW4sXG4gIFNjaGVkdWxlZEV2ZW50LFxuICBTcHJpbnRDb25maWcsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgREVWX01BUCwgZ2V0U3ByaW50Q29uZmlnLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vZGF0YSc7XG5cbmNvbnN0IExBTkVfT1JERVIgPSBbLTEsIDEsIC0yLCAyLCAtMywgMywgLTQsIDRdO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNpbUV2ZW50cyB7XG4gIGNoYW5nZTogKCkgPT4gdm9pZDtcbiAgY29uY2VwdDogKGlkOiBDb25jZXB0SWQpID0+IHZvaWQ7XG4gIHNmeDogKGtleTogJ3NlbGVjdCcgfCAnY29tbWl0JyB8ICd0ZXN0X3J1bicgfCAndGVzdF9wYXNzJyB8ICd0ZXN0X2ZhaWwnIHwgJ2NoZXJyeV9waWNrJyB8ICdjb25mbGljdCcgfCAnbWVyZ2UnIHwgJ3JlbGVhc2UnKSA9PiB2b2lkO1xuICB0b2FzdDogKHBheWxvYWQ6IHsgY29tbWl0SWQ6IHN0cmluZzsgdGV4dDogc3RyaW5nOyBjb2xvcjogc3RyaW5nIH0pID0+IHZvaWQ7XG4gIGNvbmZldHRpOiAoKSA9PiB2b2lkO1xuICBjb25mbGljdE9wZW46IChicmFuY2hJZDogc3RyaW5nLCBjb25mbGljdDogQ29uZmxpY3RTcGVjKSA9PiB2b2lkO1xuICByZWxlYXNlU2hpcHBlZDogKHBheWxvYWQ6IHsgdmVyc2lvbjogc3RyaW5nOyBzcHJpbnQ6IG51bWJlcjsgc2NvcmVEZWx0YTogbnVtYmVyOyBtb3JhbGU6IG51bWJlcjsgY2xlYW5TdHJlYWs6IG51bWJlciB9KSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgQ29tbWl0R3JhcGhTaW0gZXh0ZW5kcyBFdmVudEVtaXR0ZXI8U2ltRXZlbnRzPiB7XG4gIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHBhdXNlZCA9IGZhbHNlO1xuICBlbGFwc2VkID0gMDtcblxuICBzcHJpbnROdW1iZXIgPSAxO1xuICBzcHJpbnRDb25maWc6IFNwcmludENvbmZpZyA9IGdldFNwcmludENvbmZpZygxKTtcbiAgc2NvcmUgPSAwO1xuICBtb3JhbGUgPSA3NTtcbiAgY2xlYW5Db25mbGljdFN0cmVhayA9IDA7XG5cbiAgbWVyZ2VzRG9uZSA9IDA7XG4gIGhvdGZpeGVzRG9uZSA9IDA7XG4gIHJlbGVhc2VTaGlwcGVkID0gZmFsc2U7XG5cbiAgYnJhbmNoZXM6IEJyYW5jaFtdID0gW107XG4gIGNvbW1pdHM6IENvbW1pdE5vZGVbXSA9IFtdO1xuICBwdWxzZXM6IEVuZXJneVB1bHNlW10gPSBbXTtcblxuICBzZWxlY3RlZENvbW1pdElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgYWN0aXZlQ29uZmxpY3RCcmFuY2hJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG5cbiAgc2VlbkNvbmNlcHRzID0gbmV3IFNldDxDb25jZXB0SWQ+KCk7XG4gIHR1dG9yaWFsU3RlcCA9IDA7XG4gIHR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBuZXh0Q29sID0gMTtcbiAgcHJpdmF0ZSBjb21taXRDb3VudGVyID0gMTtcbiAgcHJpdmF0ZSBmaXhNZXRhZGF0YSA9IG5ldyBNYXA8c3RyaW5nLCB7IG1lc3NhZ2U6IHN0cmluZzsgZGlmZjogRGlmZkxpbmVbXSB9PigpO1xuICBwcml2YXRlIGRlbW9UaW1lciA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLnNldHVwRGVtb0dyYXBoKCk7XG4gIH1cblxuICBwcml2YXRlIG1ha2VIYXNoKCk6IHN0cmluZyB7XG4gICAgY29uc3Qgc2VlZCA9ICh0aGlzLmNvbW1pdENvdW50ZXIgKiAyNjU0NDM1NzYxICsgdGhpcy5zcHJpbnROdW1iZXIgKiA5OTczKSA+Pj4gMDtcbiAgICByZXR1cm4gc2VlZC50b1N0cmluZygxNikucGFkU3RhcnQoNiwgJzAnKS5zbGljZSgwLCA2KTtcbiAgfVxuXG4gIHByaXZhdGUgYWxsb2NMYW5lKCk6IG51bWJlciB7XG4gICAgY29uc3QgdXNlZCA9IG5ldyBTZXQodGhpcy5icmFuY2hlcy5maWx0ZXIoKGIpID0+IGIuaWQgIT09ICdtYWluJyAmJiAhYi5tZXJnZWQpLm1hcCgoYikgPT4gYi5sYW5lKSk7XG4gICAgZm9yIChjb25zdCBsYW5lIG9mIExBTkVfT1JERVIpIHtcbiAgICAgIGlmICghdXNlZC5oYXMobGFuZSkpIHJldHVybiBsYW5lO1xuICAgIH1cbiAgICByZXR1cm4gTEFORV9PUkRFUlt0aGlzLmJyYW5jaGVzLmxlbmd0aCAlIExBTkVfT1JERVIubGVuZ3RoXTtcbiAgfVxuXG4gIC8qKiBQb3B1bGF0ZXMgYW4gYW5pbWF0ZWQgYmFja2dyb3VuZCBjb21taXQgZ3JhcGggZm9yIHRoZSBUaXRsZSBzY3JlZW4gKi9cbiAgc2V0dXBEZW1vR3JhcGgoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMuYnJhbmNoZXMgPSBbXTtcbiAgICB0aGlzLmNvbW1pdHMgPSBbXTtcbiAgICB0aGlzLnB1bHNlcyA9IFtdO1xuICAgIHRoaXMubmV4dENvbCA9IDE7XG4gICAgdGhpcy5jb21taXRDb3VudGVyID0gMTtcbiAgICB0aGlzLmRlbW9UaW1lciA9IDA7XG5cbiAgICBjb25zdCByb290SWQgPSB0aGlzLmNyZWF0ZUNvbW1pdCh7XG4gICAgICBicmFuY2hJZDogJ21haW4nLFxuICAgICAgcGFyZW50SWRzOiBbXSxcbiAgICAgIGRldmVsb3BlcklkOiAnbWF5YScsXG4gICAgICBtZXNzYWdlOiAnSW5pdGlhbCBTdHVkeVNwYXJrIHJlcG9zaXRvcnknLFxuICAgICAgZmlsZVBhdGg6ICdzcmMvYXBwLnRzJyxcbiAgICAgIGRpZmY6IFt7IHR5cGU6ICdhZGQnLCB0ZXh0OiAnZXhwb3J0IGNvbnN0IGFwcE5hbWUgPSBcIlN0dWR5U3BhcmtcIjsnIH1dLFxuICAgICAgY29sOiAwLFxuICAgICAgbGFuZTogMCxcbiAgICAgIHRlc3RTdGF0dXM6ICdwYXNzZWQnLFxuICAgICAgaXNCdWdneTogZmFsc2UsXG4gICAgICBpc0hvdGZpeDogZmFsc2UsXG4gICAgICBpc01lcmdlQ29tbWl0OiBmYWxzZSxcbiAgICAgIHJlbGVhc2VUYWc6ICd2MC45JyxcbiAgICB9KTtcblxuICAgIHRoaXMuYnJhbmNoZXMucHVzaCh7XG4gICAgICBpZDogJ21haW4nLFxuICAgICAgbmFtZTogJ21haW4nLFxuICAgICAgZGV2ZWxvcGVySWQ6ICdtYXlhJyxcbiAgICAgIGNvbG9yOiAnIzIyZDNlZScsXG4gICAgICBsYW5lOiAwLFxuICAgICAgYmFzZUNvbW1pdElkOiByb290SWQsXG4gICAgICBoZWFkQ29tbWl0SWQ6IHJvb3RJZCxcbiAgICAgIG1lcmdlZDogZmFsc2UsXG4gICAgICBsb2NrZWQ6IGZhbHNlLFxuICAgICAgZml4VGltZXI6IDAsXG4gICAgICBmaXhEdXJhdGlvbjogMCxcbiAgICAgIGlzV2lwOiBmYWxzZSxcbiAgICB9KTtcblxuICAgIC8vIFNwYXduIGxpdmVseSBkZW1vIGJyYW5jaGVzIHNwYW5uaW5nIGFjcm9zcyB0aGUgdGl0bGUgY2FudmFzXG4gICAgY29uc3QgYjEgPSB0aGlzLnNwYXduQnJhbmNoSW50ZXJuYWwoJ2ZlYXQvbmVvbi11aScsICdtYXlhJywgJ0FkZCBuZW9uIGJyYW5jaCBncmFwaCB0aGVtZScsICdzcmMvdGhlbWUudHMnLCBbeyB0eXBlOiAnYWRkJywgdGV4dDogJ25lb25HbG93OiB0cnVlJyB9XSwgZmFsc2UsIGZhbHNlLCBmYWxzZSk7XG4gICAgY29uc3QgYjIgPSB0aGlzLnNwYXduQnJhbmNoSW50ZXJuYWwoJ2ZlYXQvY2ktcnVubmVyJywgJ2Rldm9uJywgJ1J1biBhdXRvbWF0ZWQgdW5pdCB0ZXN0IHN1aXRlJywgJ3NyYy9jaS50cycsIFt7IHR5cGU6ICdhZGQnLCB0ZXh0OiAncnVuVGVzdHMoKTsnIH1dLCBmYWxzZSwgZmFsc2UsIGZhbHNlKTtcbiAgICB0aGlzLnNwYXduQnJhbmNoSW50ZXJuYWwoJ2ZlYXQvaG90Zml4LWxhYicsICdwcml5YScsICdIT1RGSVg6IGd1YXJkIGVtcHR5IG5vdGUgY3Jhc2gnLCAnc3JjL25vdGVzLnRzJywgW3sgdHlwZTogJ2FkZCcsIHRleHQ6ICdpZiAoIW5vdGUpIHJldHVybjsnIH1dLCBmYWxzZSwgdHJ1ZSwgdHJ1ZSk7XG4gICAgdGhpcy5zcGF3bkJyYW5jaEludGVybmFsKCdmZWF0L3RvdWNoLXBhZCcsICdsZW8nLCAnQWRkIHRhYmxldCBzd2lwZSBjb250cm9scycsICdzcmMvaW5wdXQudHMnLCBbeyB0eXBlOiAnYWRkJywgdGV4dDogJ3N3aXBlOiB0cnVlJyB9XSwgZmFsc2UsIGZhbHNlLCBmYWxzZSk7XG4gICAgdGhpcy5zcGF3bkJyYW5jaEludGVybmFsKCdmZWF0L2Vtb2ppLWJhcicsICdoYW5hJywgJ0FkZCBzdHVkeSByZWFjdGlvbiBlbW9qaXMnLCAnc3JjL2NoYXQudHMnLCBbeyB0eXBlOiAnYWRkJywgdGV4dDogJ2Vtb2ppczogdHJ1ZScgfV0sIGZhbHNlLCBmYWxzZSwgZmFsc2UpO1xuICAgIGNvbnN0IGIxSGVhZCA9IHRoaXMuZ2V0Q29tbWl0KGIxLmhlYWRDb21taXRJZCk7XG4gICAgY29uc3QgYjJIZWFkID0gdGhpcy5nZXRDb21taXQoYjIuaGVhZENvbW1pdElkKTtcbiAgICBpZiAoYjFIZWFkKSBiMUhlYWQudGVzdFN0YXR1cyA9ICdwYXNzZWQnO1xuICAgIGlmIChiMkhlYWQpIGIySGVhZC50ZXN0U3RhdHVzID0gJ3Bhc3NlZCc7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnKTtcbiAgfVxuXG4gIHN0YXJ0U3ByaW50KHNwcmludE51bTogbnVtYmVyLCBpbml0aWFsU2VlbkNvbmNlcHRzPzogQ29uY2VwdElkW10pOiB2b2lkIHtcbiAgICBpZiAoaW5pdGlhbFNlZW5Db25jZXB0cykge1xuICAgICAgZm9yIChjb25zdCBjIG9mIGluaXRpYWxTZWVuQ29uY2VwdHMpIHRoaXMuc2VlbkNvbmNlcHRzLmFkZChjKTtcbiAgICB9XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuICAgIHRoaXMuc3ByaW50TnVtYmVyID0gc3ByaW50TnVtO1xuICAgIHRoaXMuc3ByaW50Q29uZmlnID0gZ2V0U3ByaW50Q29uZmlnKHNwcmludE51bSk7XG4gICAgdGhpcy5tZXJnZXNEb25lID0gMDtcbiAgICB0aGlzLmhvdGZpeGVzRG9uZSA9IDA7XG4gICAgdGhpcy5yZWxlYXNlU2hpcHBlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnJhbmNoZXMgPSBbXTtcbiAgICB0aGlzLmNvbW1pdHMgPSBbXTtcbiAgICB0aGlzLnB1bHNlcyA9IFtdO1xuICAgIHRoaXMuc2VsZWN0ZWRDb21taXRJZCA9IG51bGw7XG4gICAgdGhpcy5hY3RpdmVDb25mbGljdEJyYW5jaElkID0gbnVsbDtcbiAgICB0aGlzLmZpeE1ldGFkYXRhLmNsZWFyKCk7XG4gICAgdGhpcy5uZXh0Q29sID0gMTtcbiAgICB0aGlzLmNvbW1pdENvdW50ZXIgPSAxO1xuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSB0aGlzLnNwcmludENvbmZpZy5pc1R1dG9yaWFsO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcblxuICAgIGNvbnN0IHByZXZWZXJzaW9uID0gc3ByaW50TnVtID09PSAxID8gJ3YwLjknIDogYHYxLiR7c3ByaW50TnVtIC0gMn1gO1xuICAgIGNvbnN0IHJvb3RJZCA9IHRoaXMuY3JlYXRlQ29tbWl0KHtcbiAgICAgIGJyYW5jaElkOiAnbWFpbicsXG4gICAgICBwYXJlbnRJZHM6IFtdLFxuICAgICAgZGV2ZWxvcGVySWQ6ICdlbGknLFxuICAgICAgbWVzc2FnZTogYEJhc2VsaW5lICR7cHJldlZlcnNpb259IGdyZWVuIGJ1aWxkYCxcbiAgICAgIGZpbGVQYXRoOiAnc3JjL2FwcC50cycsXG4gICAgICBkaWZmOiBbeyB0eXBlOiAnY3R4JywgdGV4dDogYGV4cG9ydCBjb25zdCB2ZXJzaW9uID0gXCIke3ByZXZWZXJzaW9ufVwiO2AgfV0sXG4gICAgICBjb2w6IDAsXG4gICAgICBsYW5lOiAwLFxuICAgICAgdGVzdFN0YXR1czogJ3Bhc3NlZCcsXG4gICAgICBpc0J1Z2d5OiBmYWxzZSxcbiAgICAgIGlzSG90Zml4OiBmYWxzZSxcbiAgICAgIGlzTWVyZ2VDb21taXQ6IGZhbHNlLFxuICAgICAgcmVsZWFzZVRhZzogcHJldlZlcnNpb24sXG4gICAgfSk7XG5cbiAgICB0aGlzLmJyYW5jaGVzLnB1c2goe1xuICAgICAgaWQ6ICdtYWluJyxcbiAgICAgIG5hbWU6ICdtYWluJyxcbiAgICAgIGRldmVsb3BlcklkOiAnZWxpJyxcbiAgICAgIGNvbG9yOiAnIzIyZDNlZScsXG4gICAgICBsYW5lOiAwLFxuICAgICAgYmFzZUNvbW1pdElkOiByb290SWQsXG4gICAgICBoZWFkQ29tbWl0SWQ6IHJvb3RJZCxcbiAgICAgIG1lcmdlZDogZmFsc2UsXG4gICAgICBsb2NrZWQ6IGZhbHNlLFxuICAgICAgZml4VGltZXI6IDAsXG4gICAgICBmaXhEdXJhdGlvbjogMCxcbiAgICAgIGlzV2lwOiBmYWxzZSxcbiAgICB9KTtcblxuICAgIC8vIFRyaWdnZXIgdD0wIGV2ZW50cyBpbW1lZGlhdGVseSBzbyB0aGUgZ3JhcGggaXMgcG9wdWxhdGVkIG9uIGZyYW1lIDFcbiAgICB0aGlzLnByb2Nlc3NTY2hlZHVsZWRFdmVudHMoKTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICB9XG5cbiAgdHJpZ2dlckNvbmNlcHRJZk5ldyhpZDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNlZW5Db25jZXB0cy5oYXMoaWQpKSB7XG4gICAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQoaWQpO1xuICAgICAgdGhpcy5lbWl0KCdjb25jZXB0JywgaWQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlQ29tbWl0KHBhcmFtczoge1xuICAgIGJyYW5jaElkOiBzdHJpbmc7XG4gICAgcGFyZW50SWRzOiBzdHJpbmdbXTtcbiAgICBkZXZlbG9wZXJJZDogc3RyaW5nO1xuICAgIG1lc3NhZ2U6IHN0cmluZztcbiAgICBmaWxlUGF0aDogc3RyaW5nO1xuICAgIGRpZmY6IERpZmZMaW5lW107XG4gICAgY29sOiBudW1iZXI7XG4gICAgbGFuZTogbnVtYmVyO1xuICAgIHRlc3RTdGF0dXM6ICd1bnRlc3RlZCcgfCAncnVubmluZycgfCAncGFzc2VkJyB8ICdmYWlsZWQnO1xuICAgIGlzQnVnZ3k6IGJvb2xlYW47XG4gICAgaXNIb3RmaXg6IGJvb2xlYW47XG4gICAgaXNNZXJnZUNvbW1pdDogYm9vbGVhbjtcbiAgICByZWxlYXNlVGFnPzogc3RyaW5nO1xuICAgIGNvbmZsaWN0PzogQ29uZmxpY3RTcGVjO1xuICB9KTogc3RyaW5nIHtcbiAgICBjb25zdCBpZCA9IGBjXyR7dGhpcy5jb21taXRDb3VudGVyKyt9YDtcbiAgICBjb25zdCBub2RlOiBDb21taXROb2RlID0ge1xuICAgICAgaWQsXG4gICAgICBoYXNoOiB0aGlzLm1ha2VIYXNoKCksXG4gICAgICBicmFuY2hJZDogcGFyYW1zLmJyYW5jaElkLFxuICAgICAgcGFyZW50SWRzOiBwYXJhbXMucGFyZW50SWRzLFxuICAgICAgZGV2ZWxvcGVySWQ6IHBhcmFtcy5kZXZlbG9wZXJJZCxcbiAgICAgIG1lc3NhZ2U6IHBhcmFtcy5tZXNzYWdlLFxuICAgICAgZmlsZVBhdGg6IHBhcmFtcy5maWxlUGF0aCxcbiAgICAgIGRpZmY6IHBhcmFtcy5kaWZmLFxuICAgICAgY29sOiBwYXJhbXMuY29sLFxuICAgICAgbGFuZTogcGFyYW1zLmxhbmUsXG4gICAgICB0ZXN0U3RhdHVzOiBwYXJhbXMudGVzdFN0YXR1cyxcbiAgICAgIHRlc3RQcm9ncmVzczogMCxcbiAgICAgIGlzQnVnZ3k6IHBhcmFtcy5pc0J1Z2d5LFxuICAgICAgaXNIb3RmaXg6IHBhcmFtcy5pc0hvdGZpeCxcbiAgICAgIGNoZXJyeVBpY2tlZFRvTWFpbjogZmFsc2UsXG4gICAgICBpc01lcmdlQ29tbWl0OiBwYXJhbXMuaXNNZXJnZUNvbW1pdCxcbiAgICAgIHJlbGVhc2VUYWc6IHBhcmFtcy5yZWxlYXNlVGFnLFxuICAgICAgY29uZmxpY3Q6IHBhcmFtcy5jb25mbGljdCxcbiAgICAgIGNyZWF0ZWRBdDogdGhpcy5lbGFwc2VkLFxuICAgIH07XG4gICAgdGhpcy5jb21taXRzLnB1c2gobm9kZSk7XG5cbiAgICAvLyBFbWl0IGVuZXJneSBwdWxzZSBmcm9tIHBhcmVudChzKVxuICAgIGNvbnN0IGJyYW5jaCA9IHRoaXMuZ2V0QnJhbmNoKHBhcmFtcy5icmFuY2hJZCk7XG4gICAgY29uc3QgY29sb3IgPSBicmFuY2g/LmNvbG9yID8/ICcjMjJkM2VlJztcbiAgICBmb3IgKGNvbnN0IHBpZCBvZiBwYXJhbXMucGFyZW50SWRzKSB7XG4gICAgICB0aGlzLnB1bHNlcy5wdXNoKHsgZnJvbUNvbW1pdElkOiBwaWQsIHRvQ29tbWl0SWQ6IGlkLCBjb2xvciwgcHJvZ3Jlc3M6IDAgfSk7XG4gICAgfVxuICAgIHJldHVybiBpZDtcbiAgfVxuXG4gIGdldEJyYW5jaChpZDogc3RyaW5nKTogQnJhbmNoIHwgdW5kZWZpbmVkIHtcbiAgICByZXR1cm4gdGhpcy5icmFuY2hlcy5maW5kKChiKSA9PiBiLmlkID09PSBpZCk7XG4gIH1cblxuICBnZXRCcmFuY2hCeU5hbWUobmFtZTogc3RyaW5nKTogQnJhbmNoIHwgdW5kZWZpbmVkIHtcbiAgICByZXR1cm4gdGhpcy5icmFuY2hlcy5maW5kKChiKSA9PiBiLm5hbWUgPT09IG5hbWUpO1xuICB9XG5cbiAgZ2V0Q29tbWl0KGlkOiBzdHJpbmcgfCBudWxsKTogQ29tbWl0Tm9kZSB8IHVuZGVmaW5lZCB7XG4gICAgaWYgKCFpZCkgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICByZXR1cm4gdGhpcy5jb21taXRzLmZpbmQoKGMpID0+IGMuaWQgPT09IGlkKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CcmFuY2hJbnRlcm5hbChcbiAgICBicmFuY2hOYW1lOiBzdHJpbmcsXG4gICAgZGV2ZWxvcGVySWQ6IHN0cmluZyxcbiAgICBjb21taXRNZXNzYWdlOiBzdHJpbmcsXG4gICAgZmlsZVBhdGg6IHN0cmluZyxcbiAgICBkaWZmOiBEaWZmTGluZVtdLFxuICAgIGlzQnVnZ3k6IGJvb2xlYW4sXG4gICAgaXNIb3RmaXg6IGJvb2xlYW4sXG4gICAgaXNXaXA6IGJvb2xlYW4sXG4gICAgY29uZmxpY3Q/OiBDb25mbGljdFNwZWMsXG4gICAgZml4TWVzc2FnZT86IHN0cmluZyxcbiAgICBmaXhEaWZmPzogRGlmZkxpbmVbXSxcbiAgKTogQnJhbmNoIHtcbiAgICBjb25zdCBtYWluQnJhbmNoID0gdGhpcy5nZXRCcmFuY2goJ21haW4nKSE7XG4gICAgY29uc3QgZGV2ID0gREVWX01BUFtkZXZlbG9wZXJJZF0gPz8gREVWX01BUC5tYXlhO1xuICAgIGNvbnN0IGxhbmUgPSB0aGlzLmFsbG9jTGFuZSgpO1xuICAgIGNvbnN0IGJyYW5jaElkID0gYGJfJHticmFuY2hOYW1lfV8ke3RoaXMuY29tbWl0Q291bnRlcn1gO1xuXG4gICAgY29uc3QgY29sID0gdGhpcy5uZXh0Q29sKys7XG4gICAgY29uc3QgYnJhbmNoOiBCcmFuY2ggPSB7XG4gICAgICBpZDogYnJhbmNoSWQsXG4gICAgICBuYW1lOiBicmFuY2hOYW1lLFxuICAgICAgZGV2ZWxvcGVySWQsXG4gICAgICBjb2xvcjogZGV2LmNvbG9yLFxuICAgICAgbGFuZSxcbiAgICAgIGJhc2VDb21taXRJZDogbWFpbkJyYW5jaC5oZWFkQ29tbWl0SWQsXG4gICAgICBoZWFkQ29tbWl0SWQ6ICcnLFxuICAgICAgbWVyZ2VkOiBmYWxzZSxcbiAgICAgIGxvY2tlZDogZmFsc2UsXG4gICAgICBmaXhUaW1lcjogMCxcbiAgICAgIGZpeER1cmF0aW9uOiA1LjUsXG4gICAgICBpc1dpcCxcbiAgICAgIHBlbmRpbmdDb25mbGljdDogY29uZmxpY3QsXG4gICAgfTtcbiAgICB0aGlzLmJyYW5jaGVzLnB1c2goYnJhbmNoKTtcblxuICAgIGNvbnN0IGhlYWRJZCA9IHRoaXMuY3JlYXRlQ29tbWl0KHtcbiAgICAgIGJyYW5jaElkLFxuICAgICAgcGFyZW50SWRzOiBbbWFpbkJyYW5jaC5oZWFkQ29tbWl0SWRdLFxuICAgICAgZGV2ZWxvcGVySWQsXG4gICAgICBtZXNzYWdlOiBjb21taXRNZXNzYWdlLFxuICAgICAgZmlsZVBhdGgsXG4gICAgICBkaWZmLFxuICAgICAgY29sLFxuICAgICAgbGFuZSxcbiAgICAgIHRlc3RTdGF0dXM6ICd1bnRlc3RlZCcsXG4gICAgICBpc0J1Z2d5LFxuICAgICAgaXNIb3RmaXgsXG4gICAgICBpc01lcmdlQ29tbWl0OiBmYWxzZSxcbiAgICAgIGNvbmZsaWN0LFxuICAgIH0pO1xuICAgIGJyYW5jaC5oZWFkQ29tbWl0SWQgPSBoZWFkSWQ7XG5cbiAgICBpZiAoZml4TWVzc2FnZSAmJiBmaXhEaWZmKSB7XG4gICAgICB0aGlzLmZpeE1ldGFkYXRhLnNldChicmFuY2hJZCwgeyBtZXNzYWdlOiBmaXhNZXNzYWdlLCBkaWZmOiBmaXhEaWZmIH0pO1xuICAgIH1cbiAgICByZXR1cm4gYnJhbmNoO1xuICB9XG5cbiAgcHJpdmF0ZSBwcm9jZXNzU2NoZWR1bGVkRXZlbnRzKCk6IHZvaWQge1xuICAgIGxldCBjaGFuZ2VkID0gZmFsc2U7XG4gICAgZm9yIChjb25zdCBldiBvZiB0aGlzLnNwcmludENvbmZpZy5ldmVudHMpIHtcbiAgICAgIGlmIChldi50cmlnZ2VyZWQgfHwgZXYudHJpZ2dlclRpbWUgPiB0aGlzLmVsYXBzZWQpIGNvbnRpbnVlO1xuICAgICAgZXYudHJpZ2dlcmVkID0gdHJ1ZTtcbiAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgdGhpcy5leGVjdXRlRXZlbnQoZXYpO1xuICAgIH1cbiAgICBpZiAoY2hhbmdlZCkge1xuICAgICAgdGhpcy5lbWl0KCdjaGFuZ2UnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGV4ZWN1dGVFdmVudChldjogU2NoZWR1bGVkRXZlbnQpOiB2b2lkIHtcbiAgICBpZiAoZXYudHlwZSA9PT0gJ3NwYXduX2JyYW5jaCcpIHtcbiAgICAgIGNvbnN0IGJyYW5jaCA9IHRoaXMuc3Bhd25CcmFuY2hJbnRlcm5hbChcbiAgICAgICAgZXYuYnJhbmNoTmFtZSxcbiAgICAgICAgZXYuZGV2ZWxvcGVySWQsXG4gICAgICAgIGV2LmNvbW1pdE1lc3NhZ2UsXG4gICAgICAgIGV2LmZpbGVQYXRoLFxuICAgICAgICBldi5kaWZmLFxuICAgICAgICBCb29sZWFuKGV2LmlzQnVnZ3kpLFxuICAgICAgICBCb29sZWFuKGV2LmlzSG90Zml4KSxcbiAgICAgICAgQm9vbGVhbihldi5pc1dpcCksXG4gICAgICAgIGV2LmNvbmZsaWN0LFxuICAgICAgICBldi5maXhNZXNzYWdlLFxuICAgICAgICBldi5maXhEaWZmLFxuICAgICAgKTtcbiAgICAgIGlmICh0aGlzLmVsYXBzZWQgPiAwLjEpIHtcbiAgICAgICAgdGhpcy5lbWl0KCdzZngnLCAnY29tbWl0Jyk7XG4gICAgICAgIHRoaXMuZW1pdCgndG9hc3QnLCB7XG4gICAgICAgICAgY29tbWl0SWQ6IGJyYW5jaC5oZWFkQ29tbWl0SWQsXG4gICAgICAgICAgdGV4dDogYCR7REVWX01BUFtldi5kZXZlbG9wZXJJZF0/LmhhbmRsZSA/PyAnZGV2J30gYnJhbmNoZWQgJHtldi5icmFuY2hOYW1lfWAsXG4gICAgICAgICAgY29sb3I6IGJyYW5jaC5jb2xvcixcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChldi50eXBlID09PSAncHVzaF9jb21taXQnKSB7XG4gICAgICBjb25zdCBicmFuY2ggPSB0aGlzLmdldEJyYW5jaEJ5TmFtZShldi5icmFuY2hOYW1lKTtcbiAgICAgIGlmICghYnJhbmNoIHx8IGJyYW5jaC5tZXJnZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGNvbCA9IHRoaXMubmV4dENvbCsrO1xuICAgICAgY29uc3QgbmV3SWQgPSB0aGlzLmNyZWF0ZUNvbW1pdCh7XG4gICAgICAgIGJyYW5jaElkOiBicmFuY2guaWQsXG4gICAgICAgIHBhcmVudElkczogW2JyYW5jaC5oZWFkQ29tbWl0SWRdLFxuICAgICAgICBkZXZlbG9wZXJJZDogZXYuZGV2ZWxvcGVySWQsXG4gICAgICAgIG1lc3NhZ2U6IGV2LmNvbW1pdE1lc3NhZ2UsXG4gICAgICAgIGZpbGVQYXRoOiBldi5maWxlUGF0aCxcbiAgICAgICAgZGlmZjogZXYuZGlmZixcbiAgICAgICAgY29sLFxuICAgICAgICBsYW5lOiBicmFuY2gubGFuZSxcbiAgICAgICAgdGVzdFN0YXR1czogZXYuaXNIb3RmaXggPyAncGFzc2VkJyA6ICd1bnRlc3RlZCcsXG4gICAgICAgIGlzQnVnZ3k6IEJvb2xlYW4oZXYuaXNCdWdneSksXG4gICAgICAgIGlzSG90Zml4OiBCb29sZWFuKGV2LmlzSG90Zml4KSxcbiAgICAgICAgaXNNZXJnZUNvbW1pdDogZmFsc2UsXG4gICAgICAgIGNvbmZsaWN0OiBldi5jb25mbGljdCxcbiAgICAgIH0pO1xuICAgICAgYnJhbmNoLmhlYWRDb21taXRJZCA9IG5ld0lkO1xuICAgICAgdGhpcy5lbWl0KCdzZngnLCAnY29tbWl0Jyk7XG4gICAgICB0aGlzLmVtaXQoJ3RvYXN0Jywge1xuICAgICAgICBjb21taXRJZDogbmV3SWQsXG4gICAgICAgIHRleHQ6IGV2LmlzSG90Zml4ID8gJ1VSR0VOVCBIT1RGSVggUFVTSEVEIScgOiBgTmV3IGNvbW1pdCBvbiAke2JyYW5jaC5uYW1lfWAsXG4gICAgICAgIGNvbG9yOiBldi5pc0hvdGZpeCA/ICcjZmJiZjI0JyA6IGJyYW5jaC5jb2xvcixcbiAgICAgIH0pO1xuICAgICAgaWYgKGV2LmlzSG90Zml4KSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRJZk5ldygnY2hlcnJ5X3BpY2snKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbihNYXRoLm1heChkdCwgMCksIDAuMSk7XG5cbiAgICAvLyBVcGRhdGUgZW5lcmd5IHB1bHNlcyBldmVuIG9uIHRpdGxlIHNjcmVlblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnB1bHNlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgdGhpcy5wdWxzZXNbaV0ucHJvZ3Jlc3MgKz0gY2xhbXBlZER0ICogMS40O1xuICAgICAgaWYgKHRoaXMucHVsc2VzW2ldLnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5wdWxzZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5kZW1vVGltZXIgKz0gY2xhbXBlZER0O1xuICAgICAgaWYgKHRoaXMuZGVtb1RpbWVyID4gMi4yKSB7XG4gICAgICAgIHRoaXMuZGVtb1RpbWVyID0gMDtcbiAgICAgICAgLy8gU2VuZCBhbWJpZW50IG5lb24gcHVsc2VzIGFsb25nIGRlbW8gZWRnZXNcbiAgICAgICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY29tbWl0cykge1xuICAgICAgICAgIGlmIChjLnBhcmVudElkcy5sZW5ndGggPiAwICYmIE1hdGgucmFuZG9tKCkgPCAwLjQ1KSB7XG4gICAgICAgICAgICBjb25zdCBiID0gdGhpcy5nZXRCcmFuY2goYy5icmFuY2hJZCk7XG4gICAgICAgICAgICB0aGlzLnB1bHNlcy5wdXNoKHtcbiAgICAgICAgICAgICAgZnJvbUNvbW1pdElkOiBjLnBhcmVudElkc1swXSxcbiAgICAgICAgICAgICAgdG9Db21taXRJZDogYy5pZCxcbiAgICAgICAgICAgICAgY29sb3I6IGI/LmNvbG9yID8/ICcjMjJkM2VlJyxcbiAgICAgICAgICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5wYXVzZWQgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgdGhpcy5lbGFwc2VkICs9IGNsYW1wZWREdDtcbiAgICB0aGlzLnByb2Nlc3NTY2hlZHVsZWRFdmVudHMoKTtcblxuICAgIGxldCBzdGF0ZUNoYW5nZWQgPSBmYWxzZTtcblxuICAgIC8vIFVwZGF0ZSBydW5uaW5nIHVuaXQgdGVzdHNcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jb21taXRzKSB7XG4gICAgICBpZiAoYy50ZXN0U3RhdHVzID09PSAncnVubmluZycpIHtcbiAgICAgICAgYy50ZXN0UHJvZ3Jlc3MgKz0gY2xhbXBlZER0ICogMS4yNTsgLy8gfjAuOHMgdGVzdCBydW5cbiAgICAgICAgaWYgKGMudGVzdFByb2dyZXNzID49IDEpIHtcbiAgICAgICAgICBjLnRlc3RQcm9ncmVzcyA9IDE7XG4gICAgICAgICAgc3RhdGVDaGFuZ2VkID0gdHJ1ZTtcbiAgICAgICAgICBjb25zdCBicmFuY2ggPSB0aGlzLmdldEJyYW5jaChjLmJyYW5jaElkKTtcbiAgICAgICAgICBpZiAoYy5pc0J1Z2d5KSB7XG4gICAgICAgICAgICBjLnRlc3RTdGF0dXMgPSAnZmFpbGVkJztcbiAgICAgICAgICAgIGlmIChicmFuY2gpIHtcbiAgICAgICAgICAgICAgYnJhbmNoLmxvY2tlZCA9IHRydWU7XG4gICAgICAgICAgICAgIGJyYW5jaC5maXhUaW1lciA9IGJyYW5jaC5maXhEdXJhdGlvbjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3Rlc3RfZmFpbCcpO1xuICAgICAgICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsIHtcbiAgICAgICAgICAgICAgY29tbWl0SWQ6IGMuaWQsXG4gICAgICAgICAgICAgIHRleHQ6ICdURVNUUyBGQUlMRUQgXHUyMDE0IEJSQU5DSCBMT0NLRUQhJyxcbiAgICAgICAgICAgICAgY29sb3I6ICcjZmI3MTg1JyxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdElmTmV3KCdicmFuY2hfbG9jaycpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBjLnRlc3RTdGF0dXMgPSAncGFzc2VkJztcbiAgICAgICAgICAgIHRoaXMuc2NvcmUgKz0gNTA7XG4gICAgICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICd0ZXN0X3Bhc3MnKTtcbiAgICAgICAgICAgIHRoaXMuZW1pdCgndG9hc3QnLCB7XG4gICAgICAgICAgICAgIGNvbW1pdElkOiBjLmlkLFxuICAgICAgICAgICAgICB0ZXh0OiAnVU5JVCBURVNUUyBQQVNTRUQgXHUyNzEzJyxcbiAgICAgICAgICAgICAgY29sb3I6ICcjMzRkMzk5JyxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBsb2NrZWQgYnJhbmNoZXMgd2FpdGluZyBmb3IgZGV2ZWxvcGVyIGF1dG8tZml4XG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYnJhbmNoZXMpIHtcbiAgICAgIGlmIChiLmxvY2tlZCAmJiAhYi5tZXJnZWQgJiYgYi5maXhUaW1lciA+IDApIHtcbiAgICAgICAgYi5maXhUaW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgICAgIGlmIChiLmZpeFRpbWVyIDw9IDApIHtcbiAgICAgICAgICBiLmZpeFRpbWVyID0gMDtcbiAgICAgICAgICB0aGlzLnB1c2hBdXRob3JGaXgoYik7XG4gICAgICAgICAgc3RhdGVDaGFuZ2VkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChzdGF0ZUNoYW5nZWQpIHtcbiAgICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsQ2hlY2soKTtcbiAgICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwdXNoQXV0aG9yRml4KGJyYW5jaDogQnJhbmNoKTogdm9pZCB7XG4gICAgY29uc3QgZml4TWV0YSA9IHRoaXMuZml4TWV0YWRhdGEuZ2V0KGJyYW5jaC5pZCkgPz8ge1xuICAgICAgbWVzc2FnZTogYEZpeCBmYWlsaW5nIHVuaXQgdGVzdCBvbiAke2JyYW5jaC5uYW1lfWAsXG4gICAgICBkaWZmOiBbeyB0eXBlOiAnYWRkJywgdGV4dDogJy8vIFBhdGNoZWQgZmFpbGluZyBhc3NlcnRpb24nIH1dLFxuICAgIH07XG4gICAgY29uc3QgY29sID0gdGhpcy5uZXh0Q29sKys7XG4gICAgY29uc3QgZml4SWQgPSB0aGlzLmNyZWF0ZUNvbW1pdCh7XG4gICAgICBicmFuY2hJZDogYnJhbmNoLmlkLFxuICAgICAgcGFyZW50SWRzOiBbYnJhbmNoLmhlYWRDb21taXRJZF0sXG4gICAgICBkZXZlbG9wZXJJZDogYnJhbmNoLmRldmVsb3BlcklkLFxuICAgICAgbWVzc2FnZTogZml4TWV0YS5tZXNzYWdlLFxuICAgICAgZmlsZVBhdGg6IHRoaXMuZ2V0Q29tbWl0KGJyYW5jaC5oZWFkQ29tbWl0SWQpPy5maWxlUGF0aCA/PyAnc3JjL2ZpeC50cycsXG4gICAgICBkaWZmOiBmaXhNZXRhLmRpZmYsXG4gICAgICBjb2wsXG4gICAgICBsYW5lOiBicmFuY2gubGFuZSxcbiAgICAgIHRlc3RTdGF0dXM6ICd1bnRlc3RlZCcsXG4gICAgICBpc0J1Z2d5OiBmYWxzZSxcbiAgICAgIGlzSG90Zml4OiBmYWxzZSxcbiAgICAgIGlzTWVyZ2VDb21taXQ6IGZhbHNlLFxuICAgIH0pO1xuICAgIGJyYW5jaC5oZWFkQ29tbWl0SWQgPSBmaXhJZDtcbiAgICBicmFuY2gubG9ja2VkID0gZmFsc2U7XG5cbiAgICBpZiAodGhpcy5zZWxlY3RlZENvbW1pdElkICYmIHRoaXMuZ2V0Q29tbWl0KHRoaXMuc2VsZWN0ZWRDb21taXRJZCk/LmJyYW5jaElkID09PSBicmFuY2guaWQpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRDb21taXRJZCA9IGZpeElkO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NvbW1pdCcpO1xuICAgIHRoaXMuZW1pdCgndG9hc3QnLCB7XG4gICAgICBjb21taXRJZDogZml4SWQsXG4gICAgICB0ZXh0OiBgJHtERVZfTUFQW2JyYW5jaC5kZXZlbG9wZXJJZF0/Lm5hbWUgPz8gJ0F1dGhvcid9IHB1c2hlZCBmaXghIFJlLXRlc3Qgbm93YCxcbiAgICAgIGNvbG9yOiAnIzM0ZDM5OScsXG4gICAgfSk7XG4gIH1cblxuICBudWRnZUF1dGhvcihicmFuY2hJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgYiA9IHRoaXMuZ2V0QnJhbmNoKGJyYW5jaElkKTtcbiAgICBpZiAoIWIgfHwgIWIubG9ja2VkIHx8IGIubWVyZ2VkKSByZXR1cm47XG4gICAgYi5maXhUaW1lciA9IE1hdGgubWF4KDAuMSwgYi5maXhUaW1lciAtIDIuNSk7XG4gICAgdGhpcy5lbWl0KCdzZngnLCAnc2VsZWN0Jyk7XG4gICAgdGhpcy5lbWl0KCd0b2FzdCcsIHtcbiAgICAgIGNvbW1pdElkOiBiLmhlYWRDb21taXRJZCxcbiAgICAgIHRleHQ6ICdQaW5nZWQgYXV0aG9yIFx1MjAxNCBmaXggY29taW5nIGZhc3RlciEnLFxuICAgICAgY29sb3I6ICcjZmJiZjI0JyxcbiAgICB9KTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICB9XG5cbiAgc2VsZWN0Q29tbWl0KGNvbW1pdElkOiBzdHJpbmcgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RlZENvbW1pdElkID0gY29tbWl0SWQ7XG4gICAgaWYgKGNvbW1pdElkKSB7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdzZWxlY3QnKTtcbiAgICAgIGNvbnN0IGNvbW1pdCA9IHRoaXMuZ2V0Q29tbWl0KGNvbW1pdElkKTtcbiAgICAgIGlmIChjb21taXQgJiYgY29tbWl0LmJyYW5jaElkICE9PSAnbWFpbicpIHtcbiAgICAgICAgaWYgKCF0aGlzLnNlZW5Db25jZXB0cy5oYXMoJ2JyYW5jaCcpKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdElmTmV3KCdicmFuY2gnKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0SWZOZXcoJ2NvbW1pdCcpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsQ2hlY2soKTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICB9XG5cbiAgcnVuVW5pdFRlc3RzKGNvbW1pdElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBjb21taXQgPSB0aGlzLmdldENvbW1pdChjb21taXRJZCk7XG4gICAgaWYgKCFjb21taXQgfHwgY29tbWl0LmJyYW5jaElkID09PSAnbWFpbicpIHJldHVybjtcbiAgICBjb25zdCBicmFuY2ggPSB0aGlzLmdldEJyYW5jaChjb21taXQuYnJhbmNoSWQpO1xuICAgIGlmICghYnJhbmNoIHx8IGJyYW5jaC5tZXJnZWQgfHwgYnJhbmNoLmxvY2tlZCkgcmV0dXJuO1xuICAgIGlmIChjb21taXQudGVzdFN0YXR1cyA9PT0gJ3J1bm5pbmcnIHx8IGNvbW1pdC50ZXN0U3RhdHVzID09PSAncGFzc2VkJykgcmV0dXJuO1xuXG4gICAgY29tbWl0LnRlc3RTdGF0dXMgPSAncnVubmluZyc7XG4gICAgY29tbWl0LnRlc3RQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5lbWl0KCdzZngnLCAndGVzdF9ydW4nKTtcbiAgICB0aGlzLnRyaWdnZXJDb25jZXB0SWZOZXcoJ3VuaXRfdGVzdCcpO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gIH1cblxuICBjaGVycnlQaWNrQ29tbWl0KGNvbW1pdElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBjb21taXQgPSB0aGlzLmdldENvbW1pdChjb21taXRJZCk7XG4gICAgaWYgKCFjb21taXQgfHwgIWNvbW1pdC5pc0hvdGZpeCB8fCBjb21taXQuY2hlcnJ5UGlja2VkVG9NYWluKSByZXR1cm47XG4gICAgY29uc3QgbWFpbkJyYW5jaCA9IHRoaXMuZ2V0QnJhbmNoKCdtYWluJykhO1xuXG4gICAgY29tbWl0LmNoZXJyeVBpY2tlZFRvTWFpbiA9IHRydWU7XG4gICAgY29uc3QgY29sID0gdGhpcy5uZXh0Q29sKys7XG4gICAgY29uc3QgbmV3TWFpbklkID0gdGhpcy5jcmVhdGVDb21taXQoe1xuICAgICAgYnJhbmNoSWQ6ICdtYWluJyxcbiAgICAgIHBhcmVudElkczogW21haW5CcmFuY2guaGVhZENvbW1pdElkLCBjb21taXQuaWRdLFxuICAgICAgZGV2ZWxvcGVySWQ6IGNvbW1pdC5kZXZlbG9wZXJJZCxcbiAgICAgIG1lc3NhZ2U6IGBDaGVycnktcGljazogJHtjb21taXQubWVzc2FnZX1gLFxuICAgICAgZmlsZVBhdGg6IGNvbW1pdC5maWxlUGF0aCxcbiAgICAgIGRpZmY6IGNvbW1pdC5kaWZmLFxuICAgICAgY29sLFxuICAgICAgbGFuZTogMCxcbiAgICAgIHRlc3RTdGF0dXM6ICdwYXNzZWQnLFxuICAgICAgaXNCdWdneTogZmFsc2UsXG4gICAgICBpc0hvdGZpeDogdHJ1ZSxcbiAgICAgIGlzTWVyZ2VDb21taXQ6IGZhbHNlLFxuICAgIH0pO1xuICAgIG1haW5CcmFuY2guaGVhZENvbW1pdElkID0gbmV3TWFpbklkO1xuXG4gICAgdGhpcy5ob3RmaXhlc0RvbmUgKz0gMTtcbiAgICB0aGlzLnNjb3JlICs9IDE4MDtcbiAgICB0aGlzLm1vcmFsZSA9IE1hdGgubWluKDEwMCwgdGhpcy5tb3JhbGUgKyA1KTtcbiAgICB0aGlzLnNlbGVjdGVkQ29tbWl0SWQgPSBuZXdNYWluSWQ7XG5cbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdjaGVycnlfcGljaycpO1xuICAgIHRoaXMuZW1pdCgndG9hc3QnLCB7XG4gICAgICBjb21taXRJZDogbmV3TWFpbklkLFxuICAgICAgdGV4dDogJ0hPVEZJWCBDSEVSUlktUElDS0VEIFRPIE1BSU4hICsxODAnLFxuICAgICAgY29sb3I6ICcjZmJiZjI0JyxcbiAgICB9KTtcblxuICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsQ2hlY2soKTtcbiAgICB0aGlzLmNoZWNrUmVhZHlGb3JSZWxlYXNlQ29uY2VwdCgpO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gIH1cblxuICBhdHRlbXB0TWVyZ2VCcmFuY2goYnJhbmNoSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGJyYW5jaCA9IHRoaXMuZ2V0QnJhbmNoKGJyYW5jaElkKTtcbiAgICBpZiAoIWJyYW5jaCB8fCBicmFuY2guaWQgPT09ICdtYWluJyB8fCBicmFuY2gubWVyZ2VkIHx8IGJyYW5jaC5sb2NrZWQgfHwgYnJhbmNoLmlzV2lwKSByZXR1cm47XG4gICAgY29uc3QgaGVhZCA9IHRoaXMuZ2V0Q29tbWl0KGJyYW5jaC5oZWFkQ29tbWl0SWQpO1xuICAgIGlmICghaGVhZCB8fCBoZWFkLnRlc3RTdGF0dXMgIT09ICdwYXNzZWQnKSByZXR1cm47XG5cbiAgICBpZiAoYnJhbmNoLnBlbmRpbmdDb25mbGljdCkge1xuICAgICAgdGhpcy5hY3RpdmVDb25mbGljdEJyYW5jaElkID0gYnJhbmNoLmlkO1xuICAgICAgdGhpcy5lbWl0KCdzZngnLCAnY29uZmxpY3QnKTtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRJZk5ldygnbWVyZ2VfY29uZmxpY3QnKTtcbiAgICAgIHRoaXMuZW1pdCgnY29uZmxpY3RPcGVuJywgYnJhbmNoLmlkLCBicmFuY2gucGVuZGluZ0NvbmZsaWN0KTtcbiAgICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5jb21wbGV0ZU1lcmdlQnJhbmNoKGJyYW5jaC5pZCwgZmFsc2UpO1xuICB9XG5cbiAgcmVzb2x2ZUNvbmZsaWN0KGJyYW5jaElkOiBzdHJpbmcsIGNob2ljZXM6IFJlY29yZDxzdHJpbmcsICdsZWZ0JyB8ICdyaWdodCcgfCAnYm90aCc+KTogeyBvazogYm9vbGVhbjsgZXJyb3I/OiBzdHJpbmcgfSB7XG4gICAgY29uc3QgYnJhbmNoID0gdGhpcy5nZXRCcmFuY2goYnJhbmNoSWQpO1xuICAgIGlmICghYnJhbmNoIHx8ICFicmFuY2gucGVuZGluZ0NvbmZsaWN0KSByZXR1cm4geyBvazogZmFsc2UsIGVycm9yOiAnTm8gYWN0aXZlIGNvbmZsaWN0LicgfTtcblxuICAgIGZvciAoY29uc3QgaHVuayBvZiBicmFuY2gucGVuZGluZ0NvbmZsaWN0Lmh1bmtzKSB7XG4gICAgICBjb25zdCBwaWNrZWQgPSBjaG9pY2VzW2h1bmsuaWRdO1xuICAgICAgaWYgKCFwaWNrZWQpIHtcbiAgICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCBlcnJvcjogYENob29zZSBhIHJlc29sdXRpb24gZm9yICR7aHVuay50aXRsZX0uYCB9O1xuICAgICAgfVxuICAgICAgaWYgKHBpY2tlZCAhPT0gaHVuay5jb3JyZWN0Q2hvaWNlKSB7XG4gICAgICAgIHRoaXMuY2xlYW5Db25mbGljdFN0cmVhayA9IDA7XG4gICAgICAgIGNvbnN0IGhpbnQgPVxuICAgICAgICAgIHBpY2tlZCA9PT0gJ2xlZnQnXG4gICAgICAgICAgICA/IGh1bmsud3JvbmdIaW50TGVmdFxuICAgICAgICAgICAgOiBwaWNrZWQgPT09ICdyaWdodCdcbiAgICAgICAgICAgICAgPyBodW5rLndyb25nSGludFJpZ2h0XG4gICAgICAgICAgICAgIDogaHVuay53cm9uZ0hpbnRCb3RoO1xuICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICd0ZXN0X2ZhaWwnKTtcbiAgICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCBlcnJvcjogaGludCB8fCAnVGhhdCBkcm9wcyBhIHRlYW1tYXRlXFwncyByZXF1aXJlZCBjb2RlXHUyMDE0dHJ5IGFub3RoZXIgY2hvaWNlIScgfTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBicmFuY2gucGVuZGluZ0NvbmZsaWN0ID0gdW5kZWZpbmVkO1xuICAgIHRoaXMuYWN0aXZlQ29uZmxpY3RCcmFuY2hJZCA9IG51bGw7XG4gICAgdGhpcy5jbGVhbkNvbmZsaWN0U3RyZWFrICs9IDE7XG4gICAgdGhpcy5jb21wbGV0ZU1lcmdlQnJhbmNoKGJyYW5jaC5pZCwgdHJ1ZSk7XG4gICAgcmV0dXJuIHsgb2s6IHRydWUgfTtcbiAgfVxuXG4gIGNhbmNlbENvbmZsaWN0KCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlQ29uZmxpY3RCcmFuY2hJZCA9IG51bGw7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVNZXJnZUJyYW5jaChicmFuY2hJZDogc3RyaW5nLCB3YXNDb25mbGljdDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGJyYW5jaCA9IHRoaXMuZ2V0QnJhbmNoKGJyYW5jaElkKTtcbiAgICBjb25zdCBtYWluQnJhbmNoID0gdGhpcy5nZXRCcmFuY2goJ21haW4nKSE7XG4gICAgaWYgKCFicmFuY2ggfHwgYnJhbmNoLm1lcmdlZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgaGVhZCA9IHRoaXMuZ2V0Q29tbWl0KGJyYW5jaC5oZWFkQ29tbWl0SWQpITtcbiAgICBjb25zdCBjb2wgPSB0aGlzLm5leHRDb2wrKztcbiAgICBjb25zdCBtZXJnZUlkID0gdGhpcy5jcmVhdGVDb21taXQoe1xuICAgICAgYnJhbmNoSWQ6ICdtYWluJyxcbiAgICAgIHBhcmVudElkczogW21haW5CcmFuY2guaGVhZENvbW1pdElkLCBoZWFkLmlkXSxcbiAgICAgIGRldmVsb3BlcklkOiBicmFuY2guZGV2ZWxvcGVySWQsXG4gICAgICBtZXNzYWdlOiBgTWVyZ2UgJHticmFuY2gubmFtZX0gaW50byBtYWluYCxcbiAgICAgIGZpbGVQYXRoOiBoZWFkLmZpbGVQYXRoLFxuICAgICAgZGlmZjogaGVhZC5kaWZmLFxuICAgICAgY29sLFxuICAgICAgbGFuZTogMCxcbiAgICAgIHRlc3RTdGF0dXM6ICdwYXNzZWQnLFxuICAgICAgaXNCdWdneTogZmFsc2UsXG4gICAgICBpc0hvdGZpeDogZmFsc2UsXG4gICAgICBpc01lcmdlQ29tbWl0OiB0cnVlLFxuICAgIH0pO1xuXG4gICAgbWFpbkJyYW5jaC5oZWFkQ29tbWl0SWQgPSBtZXJnZUlkO1xuICAgIGJyYW5jaC5tZXJnZWQgPSB0cnVlO1xuICAgIHRoaXMubWVyZ2VzRG9uZSArPSAxO1xuXG4gICAgY29uc3QgcHRzID0gd2FzQ29uZmxpY3QgPyAyNTAgOiAxNTA7XG4gICAgdGhpcy5zY29yZSArPSBwdHM7XG4gICAgdGhpcy5tb3JhbGUgPSBNYXRoLm1pbigxMDAsIHRoaXMubW9yYWxlICsgKHdhc0NvbmZsaWN0ID8gOCA6IDUpKTtcbiAgICB0aGlzLnNlbGVjdGVkQ29tbWl0SWQgPSBtZXJnZUlkO1xuXG4gICAgdGhpcy5lbWl0KCdzZngnLCAnbWVyZ2UnKTtcbiAgICB0aGlzLmVtaXQoJ3RvYXN0Jywge1xuICAgICAgY29tbWl0SWQ6IG1lcmdlSWQsXG4gICAgICB0ZXh0OiB3YXNDb25mbGljdCA/IGBDT05GTElDVCBSRVNPTFZFRCAmIE1FUkdFRCEgKyR7cHRzfWAgOiBgTUVSR0VEIFRPIE1BSU4hICske3B0c31gLFxuICAgICAgY29sb3I6ICcjMzRkMzk5JyxcbiAgICB9KTtcblxuICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsQ2hlY2soKTtcbiAgICB0aGlzLmNoZWNrUmVhZHlGb3JSZWxlYXNlQ29uY2VwdCgpO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gIH1cblxuICBjYW5TaGlwUmVsZWFzZSgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnJlbGVhc2VTaGlwcGVkKSByZXR1cm4gZmFsc2U7XG4gICAgcmV0dXJuIChcbiAgICAgIHRoaXMubWVyZ2VzRG9uZSA+PSB0aGlzLnNwcmludENvbmZpZy50YXJnZXRNZXJnZXMgJiZcbiAgICAgIHRoaXMuaG90Zml4ZXNEb25lID49IHRoaXMuc3ByaW50Q29uZmlnLnRhcmdldEhvdGZpeGVzXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tSZWFkeUZvclJlbGVhc2VDb25jZXB0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmNhblNoaXBSZWxlYXNlKCkpIHtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRJZk5ldygnZ3JlZW5fcmVsZWFzZScpO1xuICAgIH1cbiAgfVxuXG4gIHNoaXBSZWxlYXNlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5jYW5TaGlwUmVsZWFzZSgpKSByZXR1cm47XG4gICAgY29uc3QgbWFpbkJyYW5jaCA9IHRoaXMuZ2V0QnJhbmNoKCdtYWluJykhO1xuICAgIGNvbnN0IG1haW5IZWFkID0gdGhpcy5nZXRDb21taXQobWFpbkJyYW5jaC5oZWFkQ29tbWl0SWQpO1xuICAgIGlmIChtYWluSGVhZCkge1xuICAgICAgbWFpbkhlYWQucmVsZWFzZVRhZyA9IHRoaXMuc3ByaW50Q29uZmlnLnJlbGVhc2VWZXJzaW9uO1xuICAgIH1cblxuICAgIHRoaXMucmVsZWFzZVNoaXBwZWQgPSB0cnVlO1xuICAgIGNvbnN0IGJvbnVzID0gNDAwICsgdGhpcy5zcHJpbnROdW1iZXIgKiAxMDAgKyB0aGlzLmNsZWFuQ29uZmxpY3RTdHJlYWsgKiA1MDtcbiAgICB0aGlzLnNjb3JlICs9IGJvbnVzO1xuICAgIHRoaXMubW9yYWxlID0gTWF0aC5taW4oMTAwLCB0aGlzLm1vcmFsZSArIDE1KTtcblxuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3JlbGVhc2UnKTtcbiAgICB0aGlzLmVtaXQoJ2NvbmZldHRpJyk7XG4gICAgaWYgKG1haW5IZWFkKSB7XG4gICAgICB0aGlzLmVtaXQoJ3RvYXN0Jywge1xuICAgICAgICBjb21taXRJZDogbWFpbkhlYWQuaWQsXG4gICAgICAgIHRleHQ6IGBTSElQUEVEICR7dGhpcy5zcHJpbnRDb25maWcucmVsZWFzZVZlcnNpb259IEdSRUVOIEJVSUxEISArJHtib251c31gLFxuICAgICAgICBjb2xvcjogJyMzNGQzOTknLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCdyZWxlYXNlU2hpcHBlZCcsIHtcbiAgICAgIHZlcnNpb246IHRoaXMuc3ByaW50Q29uZmlnLnJlbGVhc2VWZXJzaW9uLFxuICAgICAgc3ByaW50OiB0aGlzLnNwcmludE51bWJlcixcbiAgICAgIHNjb3JlRGVsdGE6IGJvbnVzLFxuICAgICAgbW9yYWxlOiB0aGlzLm1vcmFsZSxcbiAgICAgIGNsZWFuU3RyZWFrOiB0aGlzLmNsZWFuQ29uZmxpY3RTdHJlYWssXG4gICAgfSk7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVR1dG9yaWFsQ2hlY2soKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnR1dG9yaWFsQWN0aXZlKSByZXR1cm47XG5cbiAgICBjb25zdCBtYXlhID0gdGhpcy5nZXRCcmFuY2hCeU5hbWUoJ2ZlYXQvZGFyay1tb2RlJyk7XG4gICAgY29uc3QgZGV2b24gPSB0aGlzLmdldEJyYW5jaEJ5TmFtZSgnZmVhdC9zb3VuZC1meCcpO1xuICAgIGNvbnN0IGxlbyA9IHRoaXMuZ2V0QnJhbmNoQnlOYW1lKCdmZWF0L3RvdWNoLWdlc3R1cmVzJyk7XG4gICAgY29uc3Qgc2VsZWN0ZWQgPSB0aGlzLmdldENvbW1pdCh0aGlzLnNlbGVjdGVkQ29tbWl0SWQpO1xuXG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwICYmIHNlbGVjdGVkICYmIG1heWEgJiYgc2VsZWN0ZWQuYnJhbmNoSWQgPT09IG1heWEuaWQpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMTtcbiAgICB9XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwIDw9IDEgJiYgbWF5YT8ubWVyZ2VkKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgfVxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA8PSAyICYmIGRldm9uPy5tZXJnZWQpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMztcbiAgICB9XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwIDw9IDMgJiYgdGhpcy5ob3RmaXhlc0RvbmUgPj0gMSkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSA0O1xuICAgIH1cbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPD0gNCAmJiBsZW8/Lm1lcmdlZCkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSA1O1xuICAgIH1cbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPCBUVVRPUklBTF9TVEVQUy5sZW5ndGggJiYgdGhpcy5jYW5TaGlwUmVsZWFzZSgpKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDU7XG4gICAgfVxuICB9XG5cbiAgZ2V0QWN0aXZlVHV0b3JpYWxTdGVwKCkge1xuICAgIGlmICghdGhpcy50dXRvcmlhbEFjdGl2ZSB8fCB0aGlzLnJlbGVhc2VTaGlwcGVkKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBdID8/IG51bGw7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDb21taXRHcmFwaFNpbSB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBDb21taXROb2RlLCBDb25mZXR0aVBhcnRpY2xlLCBGbG9hdGluZ1RvYXN0IH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBERVZfTUFQIH0gZnJvbSAnLi9kYXRhJztcblxuY29uc3QgQ09MX1NQQUNJTkcgPSAxMjg7XG5jb25zdCBMQU5FX1NQQUNJTkcgPSA3NjtcbmNvbnN0IE5PREVfUkFESVVTID0gMTc7XG5cbmV4cG9ydCBjbGFzcyBHcmFwaFJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHNpbTogQ29tbWl0R3JhcGhTaW07XG5cbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG5cbiAgY2FtWCA9IDE4MDtcbiAgY2FtWSA9IDA7XG4gIHRhcmdldENhbVggPSAxODA7XG4gIHRhcmdldENhbVkgPSAwO1xuICB6b29tID0gMTtcbiAgdGFyZ2V0Wm9vbSA9IDE7XG5cbiAgcHJpdmF0ZSBpc0RyYWdnaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ01vdmVkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFBvaW50ZXJYID0gMDtcbiAgcHJpdmF0ZSBsYXN0UG9pbnRlclkgPSAwO1xuICBwcml2YXRlIGhvdmVyZWRDb21taXRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYW5pbVRpbWUgPSAwO1xuXG4gIHByaXZhdGUgY29uZmV0dGk6IENvbmZldHRpUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHRvYXN0czogRmxvYXRpbmdUb2FzdFtdID0gW107XG5cbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyOiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsIHNpbTogQ29tbWl0R3JhcGhTaW0pIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCcyRCBjb250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5zaW0gPSBzaW07XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoKSA9PiB0aGlzLnJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gICAgdGhpcy5iaW5kSW5wdXRzKCk7XG5cbiAgICB0aGlzLnNpbS5vbigndG9hc3QnLCAoeyBjb21taXRJZCwgdGV4dCwgY29sb3IgfSkgPT4ge1xuICAgICAgY29uc3QgYyA9IHRoaXMuc2ltLmdldENvbW1pdChjb21taXRJZCk7XG4gICAgICBpZiAoIWMpIHJldHVybjtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuY29tbWl0V29ybGRQb3MoYyk7XG4gICAgICB0aGlzLnRvYXN0cy5wdXNoKHtcbiAgICAgICAgeDogcG9zLngsXG4gICAgICAgIHk6IHBvcy55IC0gMjgsXG4gICAgICAgIHRleHQsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAyLjMsXG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2ltLm9uKCdjb25mZXR0aScsICgpID0+IHRoaXMuc3Bhd25Db25mZXR0aSgpKTtcbiAgfVxuXG4gIGRlc3Ryb3koKTogdm9pZCB7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gIH1cblxuICByZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgdGhpcy5oZWlnaHQgPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS53aWR0aCA9IGAke3RoaXMud2lkdGh9cHhgO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmhlaWdodCA9IGAke3RoaXMuaGVpZ2h0fXB4YDtcblxuICAgIC8vIEZpdCBuaWNlbHkgb24gbmFycm93IHBvcnRyYWl0IHBob25lc1xuICAgIGlmICh0aGlzLndpZHRoIDwgNTIwICYmIHRoaXMudGFyZ2V0Wm9vbSA+IDAuODUpIHtcbiAgICAgIHRoaXMudGFyZ2V0Wm9vbSA9IDAuNzg7XG4gICAgICB0aGlzLnpvb20gPSAwLjc4O1xuICAgIH1cbiAgfVxuXG4gIGNvbW1pdFdvcmxkUG9zKGM6IENvbW1pdE5vZGUpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7XG4gICAgICB4OiBjLmNvbCAqIENPTF9TUEFDSU5HLFxuICAgICAgeTogYy5sYW5lICogTEFORV9TUEFDSU5HLFxuICAgIH07XG4gIH1cblxuICB3b3JsZFRvU2NyZWVuKHd4OiBudW1iZXIsIHd5OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IGN4ID0gdGhpcy53aWR0aCAqIDAuNDg7XG4gICAgY29uc3QgY3kgPSB0aGlzLmhlaWdodCAqIDAuNTM7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6ICh3eCAtIHRoaXMuY2FtWCkgKiB0aGlzLnpvb20gKyBjeCxcbiAgICAgIHk6ICh3eSAtIHRoaXMuY2FtWSkgKiB0aGlzLnpvb20gKyBjeSxcbiAgICB9O1xuICB9XG5cbiAgc2NyZWVuVG9Xb3JsZChzeDogbnVtYmVyLCBzeTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCBjeCA9IHRoaXMud2lkdGggKiAwLjQ4O1xuICAgIGNvbnN0IGN5ID0gdGhpcy5oZWlnaHQgKiAwLjUzO1xuICAgIHJldHVybiB7XG4gICAgICB4OiAoc3ggLSBjeCkgLyB0aGlzLnpvb20gKyB0aGlzLmNhbVgsXG4gICAgICB5OiAoc3kgLSBjeSkgLyB0aGlzLnpvb20gKyB0aGlzLmNhbVksXG4gICAgfTtcbiAgfVxuXG4gIGZvY3VzQ29tbWl0KGNvbW1pdElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5zaW0uZ2V0Q29tbWl0KGNvbW1pdElkKTtcbiAgICBpZiAoIWMpIHJldHVybjtcbiAgICBjb25zdCBwb3MgPSB0aGlzLmNvbW1pdFdvcmxkUG9zKGMpO1xuICAgIHRoaXMudGFyZ2V0Q2FtWCA9IHBvcy54ICsgNDA7XG4gICAgdGhpcy50YXJnZXRDYW1ZID0gcG9zLnk7XG4gIH1cblxuICBjZW50ZXJPbkxhdGVzdCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaW0uY29tbWl0cy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBsZXQgbWF4Q29sID0gMDtcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5zaW0uY29tbWl0cykge1xuICAgICAgaWYgKGMuY29sID4gbWF4Q29sKSBtYXhDb2wgPSBjLmNvbDtcbiAgICB9XG4gICAgdGhpcy50YXJnZXRDYW1YID0gTWF0aC5tYXgoMTIwLCAobWF4Q29sIC0gMS40KSAqIENPTF9TUEFDSU5HKTtcbiAgICB0aGlzLnRhcmdldENhbVkgPSAwO1xuICB9XG5cbiAgYWRqdXN0Wm9vbShkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50YXJnZXRab29tID0gTWF0aC5taW4oMS41NSwgTWF0aC5tYXgoMC41MiwgdGhpcy50YXJnZXRab29tICsgZGVsdGEpKTtcbiAgfVxuXG4gIHBhbkJ5KGR4OiBudW1iZXIsIGR5OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnRhcmdldENhbVggKz0gZHggLyB0aGlzLnpvb207XG4gICAgdGhpcy50YXJnZXRDYW1ZICs9IGR5IC8gdGhpcy56b29tO1xuICB9XG5cbiAgc3Bhd25Db25mZXR0aSgpOiB2b2lkIHtcbiAgICBjb25zdCBjb2xvcnMgPSBbJyMyMmQzZWUnLCAnIzM0ZDM5OScsICcjZmJiZjI0JywgJyNmNDcyYjYnLCAnI2E3OGJmYScsICcjMzhiZGY4J107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA5NTsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IC1NYXRoLlBJICogMC41ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMS41O1xuICAgICAgY29uc3Qgc3BlZWQgPSAyMjAgKyBNYXRoLnJhbmRvbSgpICogNDQwO1xuICAgICAgdGhpcy5jb25mZXR0aS5wdXNoKHtcbiAgICAgICAgeDogdGhpcy53aWR0aCAqICgwLjI1ICsgTWF0aC5yYW5kb20oKSAqIDAuNSksXG4gICAgICAgIHk6IHRoaXMuaGVpZ2h0ICogMC41NSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSAxMjAsXG4gICAgICAgIHNpemU6IDYgKyBNYXRoLnJhbmRvbSgpICogNyxcbiAgICAgICAgY29sb3I6IGNvbG9yc1tpICUgY29sb3JzLmxlbmd0aF0sXG4gICAgICAgIHJvdDogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICB2cm90OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMi40ICsgTWF0aC5yYW5kb20oKSAqIDEuMixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGl0VGVzdENvbW1pdChzeDogbnVtYmVyLCBzeTogbnVtYmVyKTogQ29tbWl0Tm9kZSB8IG51bGwge1xuICAgIGNvbnN0IGhpdFJhZGl1cyA9IChOT0RFX1JBRElVUyArIDE0KSAqIE1hdGgubWF4KDAuODUsIHRoaXMuem9vbSk7XG4gICAgbGV0IGNsb3Nlc3Q6IENvbW1pdE5vZGUgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdERpc3QgPSBoaXRSYWRpdXM7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuc2ltLmNvbW1pdHMpIHtcbiAgICAgIGNvbnN0IHdwID0gdGhpcy5jb21taXRXb3JsZFBvcyhjKTtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy53b3JsZFRvU2NyZWVuKHdwLngsIHdwLnkpO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3Qoc3AueCAtIHN4LCBzcC55IC0gc3kpO1xuICAgICAgaWYgKGRpc3QgPCBiZXN0RGlzdCkge1xuICAgICAgICBiZXN0RGlzdCA9IGRpc3Q7XG4gICAgICAgIGNsb3Nlc3QgPSBjO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gY2xvc2VzdDtcbiAgfVxuXG4gIHByaXZhdGUgYmluZElucHV0cygpOiB2b2lkIHtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgdGhpcy5kcmFnTW92ZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMubGFzdFBvaW50ZXJYID0gZS5jbGllbnRYO1xuICAgICAgdGhpcy5sYXN0UG9pbnRlclkgPSBlLmNsaWVudFk7XG4gICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICB0aGlzLmNhbnZhcy5jbGFzc0xpc3QuYWRkKCdkcmFnZ2luZycpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuaXNEcmFnZ2luZykge1xuICAgICAgICBjb25zdCBkeCA9IGUuY2xpZW50WCAtIHRoaXMubGFzdFBvaW50ZXJYO1xuICAgICAgICBjb25zdCBkeSA9IGUuY2xpZW50WSAtIHRoaXMubGFzdFBvaW50ZXJZO1xuICAgICAgICBpZiAoTWF0aC5oeXBvdChkeCwgZHkpID4gNCkgdGhpcy5kcmFnTW92ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnRhcmdldENhbVggLT0gZHggLyB0aGlzLnpvb207XG4gICAgICAgIHRoaXMudGFyZ2V0Q2FtWSAtPSBkeSAvIHRoaXMuem9vbTtcbiAgICAgICAgdGhpcy5jYW1YID0gdGhpcy50YXJnZXRDYW1YO1xuICAgICAgICB0aGlzLmNhbVkgPSB0aGlzLnRhcmdldENhbVk7XG4gICAgICAgIHRoaXMubGFzdFBvaW50ZXJYID0gZS5jbGllbnRYO1xuICAgICAgICB0aGlzLmxhc3RQb2ludGVyWSA9IGUuY2xpZW50WTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGhpdCA9IHRoaXMuaGl0VGVzdENvbW1pdChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICAgIHRoaXMuaG92ZXJlZENvbW1pdElkID0gaGl0ID8gaGl0LmlkIDogbnVsbDtcbiAgICAgICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID0gaGl0ID8gJ3BvaW50ZXInIDogJ2dyYWInO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgY29uc3QgZW5kRHJhZyA9IChlOiBQb2ludGVyRXZlbnQpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc0RyYWdnaW5nKSByZXR1cm47XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuY2FudmFzLmNsYXNzTGlzdC5yZW1vdmUoJ2RyYWdnaW5nJyk7XG4gICAgICBpZiAoIXRoaXMuZHJhZ01vdmVkICYmIHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGNvbnN0IGhpdCA9IHRoaXMuaGl0VGVzdENvbW1pdChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICAgIGlmIChoaXQpIHtcbiAgICAgICAgICB0aGlzLnNpbS5zZWxlY3RDb21taXQoaGl0LmlkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNpbS5zZWxlY3RDb21taXQobnVsbCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kRHJhZyk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZERyYWcpO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAgICd3aGVlbCcsXG4gICAgICAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNvbnN0IGRlbHRhID0gZS5kZWx0YVkgPiAwID8gLTAuMSA6IDAuMTtcbiAgICAgICAgdGhpcy5hZGp1c3Rab29tKGRlbHRhKTtcbiAgICAgIH0sXG4gICAgICB7IHBhc3NpdmU6IGZhbHNlIH0sXG4gICAgKTtcbiAgfVxuXG4gIHJlbmRlcihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hbmltVGltZSArPSBkdDtcblxuICAgIC8vIFNtb290aCBjYW1lcmEgbGVycFxuICAgIGNvbnN0IGxlcnAgPSBNYXRoLm1pbigxLCBkdCAqIDgpO1xuICAgIHRoaXMuY2FtWCArPSAodGhpcy50YXJnZXRDYW1YIC0gdGhpcy5jYW1YKSAqIGxlcnA7XG4gICAgdGhpcy5jYW1ZICs9ICh0aGlzLnRhcmdldENhbVkgLSB0aGlzLmNhbVkpICogbGVycDtcbiAgICB0aGlzLnpvb20gKz0gKHRoaXMudGFyZ2V0Wm9vbSAtIHRoaXMuem9vbSkgKiBsZXJwO1xuXG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcblxuICAgIHRoaXMuZHJhd0JhY2tncm91bmRHcmlkKGN0eCk7XG4gICAgdGhpcy5kcmF3TWFpblJhaWxHdWlkZShjdHgpO1xuICAgIHRoaXMuZHJhd0JyYW5jaFBpcGVzKGN0eCk7XG4gICAgdGhpcy5kcmF3RW5lcmd5UHVsc2VzKGN0eCk7XG4gICAgdGhpcy5kcmF3Q29tbWl0Tm9kZXMoY3R4KTtcbiAgICB0aGlzLmRyYXdCcmFuY2hMYWJlbHMoY3R4KTtcbiAgICB0aGlzLmRyYXdUb2FzdHMoY3R4LCBkdCk7XG4gICAgdGhpcy5kcmF3Q29uZmV0dGkoY3R4LCBkdCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFja2dyb3VuZEdyaWQoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICAvLyBEZWVwIG1pZG5pZ2h0IHNsYXRlIGdyYWRpZW50XG4gICAgY29uc3QgYmdHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC40NSxcbiAgICAgIDQwLFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC41LFxuICAgICAgTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC44LFxuICAgICk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzEwMWEzNScpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwNzBiMTYnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmdHcmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAvLyBTdWJ0bGUgYmx1ZXByaW50IGdyaWQgaW4gd29ybGQgc3BhY2VcbiAgICBjb25zdCBzdGVwID0gNDQgKiB0aGlzLnpvb207XG4gICAgaWYgKHN0ZXAgPiAxMikge1xuICAgICAgY29uc3Qgb3JpZ2luID0gdGhpcy53b3JsZFRvU2NyZWVuKDAsIDApO1xuICAgICAgY29uc3Qgb2Zmc2V0WCA9ICgob3JpZ2luLnggJSBzdGVwKSArIHN0ZXApICUgc3RlcDtcbiAgICAgIGNvbnN0IG9mZnNldFkgPSAoKG9yaWdpbi55ICUgc3RlcCkgKyBzdGVwKSAlIHN0ZXA7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4wNjUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgeCA9IG9mZnNldFg7IHggPCB0aGlzLndpZHRoOyB4ICs9IHN0ZXApIHtcbiAgICAgICAgY3R4Lm1vdmVUbyh4LCAwKTtcbiAgICAgICAgY3R4LmxpbmVUbyh4LCB0aGlzLmhlaWdodCk7XG4gICAgICB9XG4gICAgICBmb3IgKGxldCB5ID0gb2Zmc2V0WTsgeSA8IHRoaXMuaGVpZ2h0OyB5ICs9IHN0ZXApIHtcbiAgICAgICAgY3R4Lm1vdmVUbygwLCB5KTtcbiAgICAgICAgY3R4LmxpbmVUbyh0aGlzLndpZHRoLCB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdNYWluUmFpbEd1aWRlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgY29uc3QgeTAgPSB0aGlzLndvcmxkVG9TY3JlZW4oMCwgMCkueTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC4xNiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbOCwgMTBdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCB5MCk7XG4gICAgY3R4LmxpbmVUbyh0aGlzLndpZHRoLCB5MCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBMYWJlbCBcIk1BSU5cIiBvbiBmYXIgbGVmdFxuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgzNCwgMjExLCAyMzgsIDAuNjUpJztcbiAgICBjdHguZmlsbFRleHQoJ01BSU4gUkVMRUFTRSBSQUlMJywgMTYsIHkwIC0gOCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BpcGVDdXJ2ZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgeDI6IG51bWJlcixcbiAgICB5MjogbnVtYmVyLFxuICAgIGNvbG9yOiBzdHJpbmcsXG4gICAgZGFzaGVkOiBib29sZWFuLFxuICAgIHRoaWNrOiBib29sZWFuLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBtaWRYID0gKHgxICsgeDIpICogMC41O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gY29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9ICh0aGljayA/IDQuNSA6IDMpICogdGhpcy56b29tO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IGNvbG9yO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gdGhpY2sgPyAxNCA6IDk7XG4gICAgaWYgKGRhc2hlZCkgY3R4LnNldExpbmVEYXNoKFs3ICogdGhpcy56b29tLCA2ICogdGhpcy56b29tXSk7XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4MSwgeTEpO1xuICAgIGN0eC5iZXppZXJDdXJ2ZVRvKG1pZFgsIHkxLCBtaWRYLCB5MiwgeDIsIHkyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JyYW5jaFBpcGVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuc2ltLmNvbW1pdHMpIHtcbiAgICAgIGNvbnN0IHRvID0gdGhpcy53b3JsZFRvU2NyZWVuKGMuY29sICogQ09MX1NQQUNJTkcsIGMubGFuZSAqIExBTkVfU1BBQ0lORyk7XG4gICAgICBjb25zdCBicmFuY2ggPSB0aGlzLnNpbS5nZXRCcmFuY2goYy5icmFuY2hJZCk7XG4gICAgICBjb25zdCBjb2xvciA9IGJyYW5jaD8uY29sb3IgPz8gJyMyMmQzZWUnO1xuXG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGMucGFyZW50SWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHBhcmVudCA9IHRoaXMuc2ltLmdldENvbW1pdChjLnBhcmVudElkc1tpXSk7XG4gICAgICAgIGlmICghcGFyZW50KSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgZnJvbSA9IHRoaXMud29ybGRUb1NjcmVlbihwYXJlbnQuY29sICogQ09MX1NQQUNJTkcsIHBhcmVudC5sYW5lICogTEFORV9TUEFDSU5HKTtcblxuICAgICAgICAvLyBTZWNvbmQgcGFyZW50IG9uIGEgbWFpbiBjb21taXQgPSBtZXJnZSBvciBjaGVycnktcGljayBjdXJ2ZVxuICAgICAgICBjb25zdCBpc0NoZXJyeUN1cnZlID0gYy5icmFuY2hJZCA9PT0gJ21haW4nICYmIGkgPT09IDEgJiYgYy5pc0hvdGZpeDtcbiAgICAgICAgY29uc3QgaXNNZXJnZUN1cnZlID0gYy5icmFuY2hJZCA9PT0gJ21haW4nICYmIGkgPT09IDEgJiYgYy5pc01lcmdlQ29tbWl0O1xuICAgICAgICBjb25zdCBwYXJlbnRCcmFuY2ggPSB0aGlzLnNpbS5nZXRCcmFuY2gocGFyZW50LmJyYW5jaElkKTtcblxuICAgICAgICBjb25zdCBwaXBlQ29sb3IgPSBpc0NoZXJyeUN1cnZlXG4gICAgICAgICAgPyAnI2ZiYmYyNCdcbiAgICAgICAgICA6IGlzTWVyZ2VDdXJ2ZVxuICAgICAgICAgICAgPyBwYXJlbnRCcmFuY2g/LmNvbG9yID8/ICcjMzRkMzk5J1xuICAgICAgICAgICAgOiBjb2xvcjtcblxuICAgICAgICB0aGlzLmRyYXdQaXBlQ3VydmUoXG4gICAgICAgICAgY3R4LFxuICAgICAgICAgIGZyb20ueCxcbiAgICAgICAgICBmcm9tLnksXG4gICAgICAgICAgdG8ueCxcbiAgICAgICAgICB0by55LFxuICAgICAgICAgIHBpcGVDb2xvcixcbiAgICAgICAgICBpc0NoZXJyeUN1cnZlLFxuICAgICAgICAgIGMuYnJhbmNoSWQgPT09ICdtYWluJyAmJiBpID09PSAwLFxuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0VuZXJneVB1bHNlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnNpbS5wdWxzZXMpIHtcbiAgICAgIGNvbnN0IGZyb21DID0gdGhpcy5zaW0uZ2V0Q29tbWl0KHAuZnJvbUNvbW1pdElkKTtcbiAgICAgIGNvbnN0IHRvQyA9IHRoaXMuc2ltLmdldENvbW1pdChwLnRvQ29tbWl0SWQpO1xuICAgICAgaWYgKCFmcm9tQyB8fCAhdG9DKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLndvcmxkVG9TY3JlZW4oZnJvbUMuY29sICogQ09MX1NQQUNJTkcsIGZyb21DLmxhbmUgKiBMQU5FX1NQQUNJTkcpO1xuICAgICAgY29uc3QgYiA9IHRoaXMud29ybGRUb1NjcmVlbih0b0MuY29sICogQ09MX1NQQUNJTkcsIHRvQy5sYW5lICogTEFORV9TUEFDSU5HKTtcblxuICAgICAgY29uc3QgdCA9IHAucHJvZ3Jlc3M7XG4gICAgICBjb25zdCBtdCA9IDEgLSB0O1xuICAgICAgY29uc3QgbWlkWCA9IChhLnggKyBiLngpICogMC41O1xuICAgICAgLy8gQ3ViaWMgYmV6aWVyIHBvaW50XG4gICAgICBjb25zdCB4ID0gbXQgKiBtdCAqIG10ICogYS54ICsgMyAqIG10ICogbXQgKiB0ICogbWlkWCArIDMgKiBtdCAqIHQgKiB0ICogbWlkWCArIHQgKiB0ICogdCAqIGIueDtcbiAgICAgIGNvbnN0IHkgPSBtdCAqIG10ICogbXQgKiBhLnkgKyAzICogbXQgKiBtdCAqIHQgKiBhLnkgKyAzICogbXQgKiB0ICogdCAqIGIueSArIHQgKiB0ICogdCAqIGIueTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBwLmNvbG9yO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxNjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgNSAqIHRoaXMuem9vbSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q29tbWl0Tm9kZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICBjb25zdCBhY3RpdmVUdXQgPSB0aGlzLnNpbS5nZXRBY3RpdmVUdXRvcmlhbFN0ZXAoKTtcblxuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLnNpbS5jb21taXRzKSB7XG4gICAgICBjb25zdCBzcCA9IHRoaXMud29ybGRUb1NjcmVlbihjLmNvbCAqIENPTF9TUEFDSU5HLCBjLmxhbmUgKiBMQU5FX1NQQUNJTkcpO1xuICAgICAgY29uc3QgYnJhbmNoID0gdGhpcy5zaW0uZ2V0QnJhbmNoKGMuYnJhbmNoSWQpO1xuICAgICAgY29uc3QgY29sb3IgPSBicmFuY2g/LmNvbG9yID8/ICcjMjJkM2VlJztcbiAgICAgIGNvbnN0IHIgPSBOT0RFX1JBRElVUyAqIHRoaXMuem9vbTtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSB0aGlzLnNpbS5zZWxlY3RlZENvbW1pdElkID09PSBjLmlkO1xuICAgICAgY29uc3QgaXNIb3ZlcmVkID0gdGhpcy5ob3ZlcmVkQ29tbWl0SWQgPT09IGMuaWQ7XG5cbiAgICAgIC8vIFR1dG9yaWFsIGhpZ2hsaWdodCBiZWFjb25cbiAgICAgIGNvbnN0IGlzVHV0b3JpYWxUYXJnZXQgPVxuICAgICAgICBhY3RpdmVUdXQgJiZcbiAgICAgICAgYWN0aXZlVHV0LmhpZ2hsaWdodEJyYW5jaE5hbWUgJiZcbiAgICAgICAgYnJhbmNoPy5uYW1lID09PSBhY3RpdmVUdXQuaGlnaGxpZ2h0QnJhbmNoTmFtZSAmJlxuICAgICAgICAoKGFjdGl2ZVR1dC5oaWdobGlnaHRBY3Rpb24gPT09ICdjaGVycnlfcGljaycgJiYgYy5pc0hvdGZpeCAmJiAhYy5jaGVycnlQaWNrZWRUb01haW4pIHx8XG4gICAgICAgICAgKGFjdGl2ZVR1dC5oaWdobGlnaHRBY3Rpb24gIT09ICdjaGVycnlfcGljaycgJiYgYnJhbmNoLmhlYWRDb21taXRJZCA9PT0gYy5pZCkpO1xuXG4gICAgICBpZiAoaXNUdXRvcmlhbFRhcmdldCkge1xuICAgICAgICBjb25zdCBwdWxzZSA9IDEgKyAwLjI1ICogTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDUuNSk7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmJiZjI0JztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNSAqIHRoaXMuem9vbTtcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyNmYmJmMjQnO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDE2O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoc3AueCwgc3AueSwgciAqIDEuNDUgKiBwdWxzZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNlbGVjdGlvbiBvciBob3ZlciBoYWxvXG4gICAgICBpZiAoaXNTZWxlY3RlZCB8fCBpc0hvdmVyZWQpIHtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNTZWxlY3RlZCA/ICcjZmZmZmZmJyA6ICdyZ2JhKDI1NSwyNTUsMjU1LDAuNTUpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IChpc1NlbGVjdGVkID8gMyA6IDIpICogdGhpcy56b29tO1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSBjb2xvcjtcbiAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxODtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHNwLngsIHNwLnksIHIgKyA1ICogdGhpcy56b29tLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cblxuICAgICAgLy8gTm9kZSBjb3JlIGNpcmNsZVxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzBjMTUyYSc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjLnRlc3RTdGF0dXMgPT09ICdmYWlsZWQnID8gJyNmYjcxODUnIDogYy5pc0hvdGZpeCA/ICcjZmJiZjI0JyA6IGNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDMuMiAqIHRoaXMuem9vbTtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IGN0eC5zdHJva2VTdHlsZTtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHNwLngsIHNwLnksIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICAvLyBUZXN0IHByb2dyZXNzIHNwaW5uZXIgYXJjXG4gICAgICBpZiAoYy50ZXN0U3RhdHVzID09PSAncnVubmluZycpIHtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzNGQzOTknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gNCAqIHRoaXMuem9vbTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKFxuICAgICAgICAgIHNwLngsXG4gICAgICAgICAgc3AueSxcbiAgICAgICAgICByICsgNCAqIHRoaXMuem9vbSxcbiAgICAgICAgICAtTWF0aC5QSSAvIDIsXG4gICAgICAgICAgLU1hdGguUEkgLyAyICsgTWF0aC5QSSAqIDIgKiBjLnRlc3RQcm9ncmVzcyxcbiAgICAgICAgKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDZW50ZXIgc3ltYm9sIG9yIGRldmVsb3BlciBpbml0aWFsc1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGlmIChjLnRlc3RTdGF0dXMgPT09ICdmYWlsZWQnKSB7XG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgucm91bmQoMTMgKiB0aGlzLnpvb20pfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmYjcxODUnO1xuICAgICAgICBjdHguZmlsbFRleHQoJ0xPQ0snLCBzcC54LCBzcC55KTtcbiAgICAgIH0gZWxzZSBpZiAoYy5pc0hvdGZpeCAmJiAhYy5jaGVycnlQaWNrZWRUb01haW4gJiYgYy5icmFuY2hJZCAhPT0gJ21haW4nKSB7XG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgucm91bmQoMTUgKiB0aGlzLnpvb20pfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmYmJmMjQnO1xuICAgICAgICBjdHguZmlsbFRleHQoJ1x1MjYwNScsIHNwLngsIHNwLnkgKyAxKTtcbiAgICAgIH0gZWxzZSBpZiAoYy50ZXN0U3RhdHVzID09PSAncGFzc2VkJyAmJiBjLmJyYW5jaElkICE9PSAnbWFpbicgJiYgYnJhbmNoPy5wZW5kaW5nQ29uZmxpY3QpIHtcbiAgICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5yb3VuZCgxMyAqIHRoaXMuem9vbSl9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y0NzJiNic7XG4gICAgICAgIGN0eC5maWxsVGV4dCgnXHUyNkExJywgc3AueCwgc3AueSArIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgZGV2ID0gREVWX01BUFtjLmRldmVsb3BlcklkXTtcbiAgICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5yb3VuZCgxMSAqIHRoaXMuem9vbSl9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2UyZThmMCc7XG4gICAgICAgIGN0eC5maWxsVGV4dChkZXY/LmluaXRpYWxzID8/ICdEVicsIHNwLngsIHNwLnkgKyAwLjUpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcblxuICAgICAgLy8gU3RhdHVzIHBpcCBhdCB0b3AtcmlnaHQgb2Ygbm9kZVxuICAgICAgaWYgKGMuYnJhbmNoSWQgIT09ICdtYWluJykge1xuICAgICAgICBjb25zdCBweCA9IHNwLnggKyByICogMC43ODtcbiAgICAgICAgY29uc3QgcHkgPSBzcC55IC0gciAqIDAuNzg7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhweCwgcHksIDYuMiAqIHRoaXMuem9vbSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBpZiAoYy50ZXN0U3RhdHVzID09PSAncGFzc2VkJykge1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzEwYjk4MSc7XG4gICAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gJyMwNDIxMTcnO1xuICAgICAgICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgucm91bmQoOSAqIHRoaXMuem9vbSl9cHggc2Fucy1zZXJpZmA7XG4gICAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgICBjdHguZmlsbFRleHQoJ1x1MjcxMycsIHB4LCBweSArIDAuNSk7XG4gICAgICAgIH0gZWxzZSBpZiAoYy50ZXN0U3RhdHVzID09PSAnZmFpbGVkJykge1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y0M2Y1ZSc7XG4gICAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmYnO1xuICAgICAgICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgucm91bmQoOSAqIHRoaXMuem9vbSl9cHggc2Fucy1zZXJpZmA7XG4gICAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgICBjdHguZmlsbFRleHQoJyEnLCBweCwgcHkgKyAwLjUpO1xuICAgICAgICB9XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFJlbGVhc2UgdmVyc2lvbiBwaWxsIG9uIG1haW5cbiAgICAgIGlmIChjLnJlbGVhc2VUYWcpIHtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY29uc3QgdGFnWSA9IHNwLnkgKyByICsgMTUgKiB0aGlzLnpvb207XG4gICAgICAgIGNvbnN0IGxhYmVsID0gYFJFTEVBU0UgJHtjLnJlbGVhc2VUYWd9YDtcbiAgICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5yb3VuZCgxMSAqIHRoaXMuem9vbSl9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KGxhYmVsKS53aWR0aCArIDE0ICogdGhpcy56b29tO1xuICAgICAgICBjb25zdCB0aCA9IDIwICogdGhpcy56b29tO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTYsIDE4NSwgMTI5LCAwLjIyKSc7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMzRkMzk5JztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBzcC54IC0gdHcgLyAyLCB0YWdZIC0gdGggLyAyLCB0dywgdGgsIDYgKiB0aGlzLnpvb20pO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2E3ZjNkMCc7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICBjdHguZmlsbFRleHQobGFiZWwsIHNwLngsIHRhZ1kgKyAwLjUpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JyYW5jaExhYmVscyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLnNpbS5icmFuY2hlcykge1xuICAgICAgaWYgKGIuaWQgPT09ICdtYWluJyB8fCBiLm1lcmdlZCkgY29udGludWU7XG4gICAgICBjb25zdCBoZWFkID0gdGhpcy5zaW0uZ2V0Q29tbWl0KGIuaGVhZENvbW1pdElkKTtcbiAgICAgIGlmICghaGVhZCkgY29udGludWU7XG4gICAgICBjb25zdCBzcCA9IHRoaXMud29ybGRUb1NjcmVlbihoZWFkLmNvbCAqIENPTF9TUEFDSU5HLCBoZWFkLmxhbmUgKiBMQU5FX1NQQUNJTkcpO1xuXG4gICAgICBjb25zdCBsYWJlbFkgPSBiLmxhbmUgPCAwID8gc3AueSAtIDMwICogdGhpcy56b29tIDogc3AueSArIDMwICogdGhpcy56b29tO1xuICAgICAgY29uc3QgYmFkZ2UgPSBiLmxvY2tlZFxuICAgICAgICA/IGBcdUQ4M0RcdUREMTIgJHtiLm5hbWV9YFxuICAgICAgICA6IGIuaXNXaXBcbiAgICAgICAgICA/IGBXSVAgXHUyMDIyICR7Yi5uYW1lfWBcbiAgICAgICAgICA6IGIucGVuZGluZ0NvbmZsaWN0ICYmIGhlYWQudGVzdFN0YXR1cyA9PT0gJ3Bhc3NlZCdcbiAgICAgICAgICAgID8gYFx1MjZBMSAke2IubmFtZX1gXG4gICAgICAgICAgICA6IGIubmFtZTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDEwLCBNYXRoLnJvdW5kKDExLjUgKiB0aGlzLnpvb20pKX1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KGJhZGdlKS53aWR0aCArIDE0O1xuICAgICAgY29uc3QgdGggPSAyMjtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDEwLCAxNywgMzQsIDAuOSknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYi5sb2NrZWQgPyAnI2ZiNzE4NScgOiBiLmNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgc3AueCAtIHR3IC8gMiwgbGFiZWxZIC0gdGggLyAyLCB0dywgdGgsIDcpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGIubG9ja2VkID8gJyNmZGE0YWYnIDogJyNlZGY0ZmYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KGJhZGdlLCBzcC54LCBsYWJlbFkgKyAwLjUpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdUb2FzdHMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy50b2FzdHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHQgPSB0aGlzLnRvYXN0c1tpXTtcbiAgICAgIHQubGlmZSArPSBkdDtcbiAgICAgIGlmICh0LmxpZmUgPj0gdC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMudG9hc3RzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWluKDEsICh0Lm1heExpZmUgLSB0LmxpZmUpICogMS40KTtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy53b3JsZFRvU2NyZWVuKHQueCwgdC55IC0gdC5saWZlICogMjIpO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTNweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KHQudGV4dCkud2lkdGggKyAxNjtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg5LCAxNCwgMjgsIDAuOTIpJztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHQuY29sb3I7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBzcC54IC0gdHcgLyAyLCBzcC55IC0gMTIsIHR3LCAyNCwgNik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHQuY29sb3I7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQodC50ZXh0LCBzcC54LCBzcC55ICsgMC41KTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q29uZmV0dGkoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5jb25mZXR0aS5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuY29uZmV0dGlbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLmNvbmZldHRpLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnZ5ICs9IDQ2MCAqIGR0O1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnJvdCArPSBwLnZyb3QgKiBkdDtcblxuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1pbigxLCAocC5tYXhMaWZlIC0gcC5saWZlKSAqIDEuNSk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHgudHJhbnNsYXRlKHAueCwgcC55KTtcbiAgICAgIGN0eC5yb3RhdGUocC5yb3QpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguZmlsbFJlY3QoLXAuc2l6ZSAvIDIsIC1wLnNpemUgLyA0LCBwLnNpemUsIHAuc2l6ZSAvIDIpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgciwgeSk7XG4gICAgY3R4LmxpbmVUbyh4ICsgdyAtIHIsIHkpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5LCB4ICsgdywgeSArIHIpO1xuICAgIGN0eC5saW5lVG8oeCArIHcsIHkgKyBoIC0gcik7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCArIHcsIHkgKyBoLCB4ICsgdyAtIHIsIHkgKyBoKTtcbiAgICBjdHgubGluZVRvKHggKyByLCB5ICsgaCk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSArIGgsIHgsIHkgKyBoIC0gcik7XG4gICAgY3R4LmxpbmVUbyh4LCB5ICsgcik7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSwgeCArIHIsIHkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IENvbW1pdEdyYXBoU2ltIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEdyYXBoUmVuZGVyZXIgfSBmcm9tICcuL2dyYXBoUmVuZGVyZXInO1xuaW1wb3J0IHsgQ09OQ0VQVF9DQVJEUywgREVWRUxPUEVSUywgREVWX01BUCB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgeyBDb25jZXB0SWQsIENvbmZsaWN0U3BlYywgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IGlzTXV0ZWQsIHRvZ2dsZU11dGUsIHVubG9ja0FuZFN0YXJ0QmdtIH0gZnJvbSAnLi9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBXb3Jrc3BhY2VVSSB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2ltOiBDb21taXRHcmFwaFNpbTtcbiAgcHJpdmF0ZSByZW5kZXJlcjogR3JhcGhSZW5kZXJlcjtcbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YTtcbiAgcHJpdmF0ZSBvblNhdmVOZWVkZWQ6ICgpID0+IHZvaWQ7XG5cbiAgYWN0aXZlTW9kYWw6ICdjb25jZXB0JyB8ICdjb25mbGljdCcgfCAnZ2xvc3NhcnknIHwgJ3JlbGVhc2UnIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY29uY2VwdFF1ZXVlOiBDb25jZXB0SWRbXSA9IFtdO1xuICBwcml2YXRlIGFjdGl2ZUNvbmNlcHQ6IENvbmNlcHRJZCB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgYWN0aXZlQ29uZmxpY3Q6IHsgYnJhbmNoSWQ6IHN0cmluZzsgc3BlYzogQ29uZmxpY3RTcGVjIH0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjb25mbGljdENob2ljZXM6IFJlY29yZDxzdHJpbmcsICdsZWZ0JyB8ICdyaWdodCcgfCAnYm90aCc+ID0ge307XG4gIHByaXZhdGUgY29uZmxpY3RFcnJvciA9ICcnO1xuXG4gIHByaXZhdGUgcmVsZWFzZUluZm86IHsgdmVyc2lvbjogc3RyaW5nOyBzcHJpbnQ6IG51bWJlcjsgc2NvcmVEZWx0YTogbnVtYmVyOyBtb3JhbGU6IG51bWJlcjsgY2xlYW5TdHJlYWs6IG51bWJlciB9IHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgcm9vdDogSFRNTEVsZW1lbnQsXG4gICAgc2ltOiBDb21taXRHcmFwaFNpbSxcbiAgICByZW5kZXJlcjogR3JhcGhSZW5kZXJlcixcbiAgICBzYXZlOiBTYXZlRGF0YSxcbiAgICBvblNhdmVOZWVkZWQ6ICgpID0+IHZvaWQsXG4gICkge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5yZW5kZXJlciA9IHJlbmRlcmVyO1xuICAgIHRoaXMuc2F2ZSA9IHNhdmU7XG4gICAgdGhpcy5vblNhdmVOZWVkZWQgPSBvblNhdmVOZWVkZWQ7XG5cbiAgICB0aGlzLnNpbS5vbignY2hhbmdlJywgKCkgPT4gdGhpcy5yZW5kZXIoKSk7XG5cbiAgICB0aGlzLnNpbS5vbignY29uY2VwdCcsIChpZCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGlkKSkge1xuICAgICAgICB0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLnB1c2goaWQpO1xuICAgICAgICB0aGlzLm9uU2F2ZU5lZWRlZCgpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuYWN0aXZlTW9kYWwgPT09IG51bGwpIHtcbiAgICAgICAgdGhpcy5hY3RpdmVDb25jZXB0ID0gaWQ7XG4gICAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAnY29uY2VwdCc7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB9IGVsc2UgaWYgKCF0aGlzLmNvbmNlcHRRdWV1ZS5pbmNsdWRlcyhpZCkgJiYgdGhpcy5hY3RpdmVDb25jZXB0ICE9PSBpZCkge1xuICAgICAgICB0aGlzLmNvbmNlcHRRdWV1ZS5wdXNoKGlkKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuc2ltLm9uKCdjb25mbGljdE9wZW4nLCAoYnJhbmNoSWQsIHNwZWMpID0+IHtcbiAgICAgIHRoaXMuYWN0aXZlQ29uZmxpY3QgPSB7IGJyYW5jaElkLCBzcGVjIH07XG4gICAgICB0aGlzLmNvbmZsaWN0Q2hvaWNlcyA9IHt9O1xuICAgICAgdGhpcy5jb25mbGljdEVycm9yID0gJyc7XG4gICAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ2NvbmZsaWN0JztcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNpbS5vbigncmVsZWFzZVNoaXBwZWQnLCAocGF5bG9hZCkgPT4ge1xuICAgICAgdGhpcy5yZWxlYXNlSW5mbyA9IHBheWxvYWQ7XG4gICAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ3JlbGVhc2UnO1xuICAgICAgaWYgKHBheWxvYWQuc3ByaW50ID49IHRoaXMuc2F2ZS5oaWdoZXN0U3ByaW50KSB7XG4gICAgICAgIHRoaXMuc2F2ZS5oaWdoZXN0U3ByaW50ID0gcGF5bG9hZC5zcHJpbnQgKyAxO1xuICAgICAgfVxuICAgICAgaWYgKHBheWxvYWQuc3ByaW50ID09PSAxKSB7XG4gICAgICAgIHRoaXMuc2F2ZS5jb21wbGV0ZWRUdXRvcmlhbCA9IHRydWU7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zaW0uc2NvcmUgPiB0aGlzLnNhdmUuaGlnaFNjb3JlKSB7XG4gICAgICAgIHRoaXMuc2F2ZS5oaWdoU2NvcmUgPSB0aGlzLnNpbS5zY29yZTtcbiAgICAgIH1cbiAgICAgIHRoaXMub25TYXZlTmVlZGVkKCk7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgZGlzbWlzc01vZGFsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmFjdGl2ZU1vZGFsID09PSAnY29uZmxpY3QnKSB7XG4gICAgICB0aGlzLnNpbS5jYW5jZWxDb25mbGljdCgpO1xuICAgICAgdGhpcy5hY3RpdmVDb25mbGljdCA9IG51bGw7XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlTW9kYWwgPSBudWxsO1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdCA9IG51bGw7XG5cbiAgICAvLyBQb3AgbmV4dCBxdWV1ZWQgY29uY2VwdCBpZiBhbnlcbiAgICBpZiAodGhpcy5jb25jZXB0UXVldWUubGVuZ3RoID4gMCAmJiB0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5hY3RpdmVDb25jZXB0ID0gdGhpcy5jb25jZXB0UXVldWUuc2hpZnQoKSE7XG4gICAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ2NvbmNlcHQnO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBlc2NhcGVIdG1sKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgICByZXR1cm4gc3RyXG4gICAgICAucmVwbGFjZSgvJi9nLCAnJmFtcDsnKVxuICAgICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgICAgLnJlcGxhY2UoLz4vZywgJyZndDsnKVxuICAgICAgLnJlcGxhY2UoL1wiL2csICcmcXVvdDsnKTtcbiAgfVxuXG4gIHJlbmRlcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnJlbmRlclRpdGxlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgY2FuU2hpcCA9IHRoaXMuc2ltLmNhblNoaXBSZWxlYXNlKCk7XG4gICAgY29uc3QgdHV0ID0gdGhpcy5zaW0uZ2V0QWN0aXZlVHV0b3JpYWxTdGVwKCk7XG4gICAgY29uc3Qgc2VsZWN0ZWQgPSB0aGlzLnNpbS5nZXRDb21taXQodGhpcy5zaW0uc2VsZWN0ZWRDb21taXRJZCk7XG4gICAgY29uc3QgYWN0aXZlRGV2cyA9IERFVkVMT1BFUlMuc2xpY2UoMCwgdGhpcy5zaW0uc3ByaW50Q29uZmlnLmFjdGl2ZURldkNvdW50KTtcblxuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLXRvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWdyb3VwXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1wbGF0ZSBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzcHJpbnQtYmFkZ2VcIj5TUFJJTlQgJHt0aGlzLnNpbS5zcHJpbnROdW1iZXJ9IFx1MjAyMiAke3RoaXMuc2ltLnNwcmludENvbmZpZy5yZWxlYXNlVmVyc2lvbn08L3NwYW4+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ29hbC1waWxsc1wiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImdvYWwtcGlsbCAke3RoaXMuc2ltLm1lcmdlc0RvbmUgPj0gdGhpcy5zaW0uc3ByaW50Q29uZmlnLnRhcmdldE1lcmdlcyA/ICdkb25lJyA6ICcnfVwiPlxuICAgICAgICAgICAgICAgIE1lcmdlcyAke3RoaXMuc2ltLm1lcmdlc0RvbmV9LyR7dGhpcy5zaW0uc3ByaW50Q29uZmlnLnRhcmdldE1lcmdlc31cbiAgICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImdvYWwtcGlsbCAke3RoaXMuc2ltLmhvdGZpeGVzRG9uZSA+PSB0aGlzLnNpbS5zcHJpbnRDb25maWcudGFyZ2V0SG90Zml4ZXMgPyAnZG9uZScgOiAnJ31cIj5cbiAgICAgICAgICAgICAgICBIb3RmaXhlcyAke3RoaXMuc2ltLmhvdGZpeGVzRG9uZX0vJHt0aGlzLnNpbS5zcHJpbnRDb25maWcudGFyZ2V0SG90Zml4ZXN9XG4gICAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGxhdGUgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb3JhbGUtd3JhcFwiIHRpdGxlPVwiVGVhbSBNb3JhbGUgcmlzZXMgb24gY2xlYW4gbWVyZ2VzIGFuZCBncmVlbiByZWxlYXNlc1wiPlxuICAgICAgICAgICAgICA8c3Bhbj5Nb3JhbGU8L3NwYW4+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb3JhbGUtYmFyXCI+PGRpdiBjbGFzcz1cIm1vcmFsZS1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke3RoaXMuc2ltLm1vcmFsZX0lXCI+PC9kaXY+PC9kaXY+XG4gICAgICAgICAgICAgIDxzcGFuPiR7dGhpcy5zaW0ubW9yYWxlfSU8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic2NvcmUtcmVhZG91dFwiPiR7dGhpcy5zaW0uc2NvcmV9IHB0czwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ncm91cFwiPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tc2hpcFwiIGNsYXNzPVwiYnRuIGludGVyYWN0aXZlICR7Y2FuU2hpcCA/ICdidG4tZW1lcmFsZCBwdWxzZScgOiAnJ31cIiAke2NhblNoaXAgPyAnJyA6ICdkaXNhYmxlZCd9PlxuICAgICAgICAgICAgJHtjYW5TaGlwID8gYFx1RDgzRFx1REU4MCBTaGlwIFJlbGVhc2UgJHt0aGlzLnNpbS5zcHJpbnRDb25maWcucmVsZWFzZVZlcnNpb259YCA6IGBTaGlwICR7dGhpcy5zaW0uc3ByaW50Q29uZmlnLnJlbGVhc2VWZXJzaW9ufWB9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1nbG9zc2FyeVwiIGNsYXNzPVwiYnRuIGJ0bi1pY29uIGludGVyYWN0aXZlXCIgdGl0bGU9XCJHaXQgQ29uY2VwdHMgR2xvc3NhcnlcIj4/IEd1aWRlPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1tdXRlXCIgY2xhc3M9XCJidG4gYnRuLWljb24gaW50ZXJhY3RpdmVcIiB0aXRsZT1cIlRvZ2dsZSBTb3VuZFwiPiR7aXNNdXRlZCgpID8gJ0F1ZGlvIE9mZicgOiAnQXVkaW8gT24nfTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICAke1xuICAgICAgICB0dXRcbiAgICAgICAgICA/IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInR1dG9yaWFsLWJhbm5lciBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidHV0b3JpYWwtc3RlcC10YWdcIj4ke3R1dC50aXRsZX08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0dXRvcmlhbC10ZXh0XCI+JHt0dXQuaW5zdHJ1Y3Rpb259PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYFxuICAgICAgICAgIDogJydcbiAgICAgIH1cblxuICAgICAgPGRpdiBjbGFzcz1cIndvcmtzcGFjZS1ib3R0b21cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImxlZnQtc3RhY2tcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FtZXJhLWNvbnRyb2xzIGludGVyYWN0aXZlXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWNlbnRlclwiIGNsYXNzPVwiYnRuIGJ0bi1pY29uXCIgdGl0bGU9XCJDZW50ZXIgR3JhcGhcIj5cdTIzMTYgQ2VudGVyPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXpvb20taW5cIiBjbGFzcz1cImJ0biBidG4taWNvblwiIHRpdGxlPVwiWm9vbSBJblwiPis8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tem9vbS1vdXRcIiBjbGFzcz1cImJ0biBidG4taWNvblwiIHRpdGxlPVwiWm9vbSBPdXRcIj5cdTIyMTI8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicm9zdGVyLXBhbmVsIGludGVyYWN0aXZlXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicm9zdGVyLWhlYWRlclwiPlxuICAgICAgICAgICAgICA8c3Bhbj5BY3RpdmUgRGV2ZWxvcGVycyAoJHthY3RpdmVEZXZzLmxlbmd0aH0vMTApPC9zcGFuPlxuICAgICAgICAgICAgICA8c3Bhbj5DbGljayB0byBsb2NhdGU8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyb3N0ZXItZ3JpZFwiPlxuICAgICAgICAgICAgICAke2FjdGl2ZURldnNcbiAgICAgICAgICAgICAgICAubWFwKChkZXYpID0+IHtcbiAgICAgICAgICAgICAgICAgIGNvbnN0IGRldkJyYW5jaCA9IHRoaXMuc2ltLmJyYW5jaGVzLmZpbmQoKGIpID0+IGIuZGV2ZWxvcGVySWQgPT09IGRldi5pZCAmJiBiLmlkICE9PSAnbWFpbicgJiYgIWIubWVyZ2VkKTtcbiAgICAgICAgICAgICAgICAgIGNvbnN0IGlzTG9ja2VkID0gZGV2QnJhbmNoPy5sb2NrZWQgPz8gZmFsc2U7XG4gICAgICAgICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiZGV2LWNoaXAgJHtpc0xvY2tlZCA/ICdsb2NrZWQnIDogJyd9XCIgZGF0YS1kZXYtaWQ9XCIke2Rldi5pZH1cIiB0aXRsZT1cIiR7ZGV2Lm5hbWV9IFx1MjAxNCAke2Rldi5yb2xlfVwiPlxuICAgICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZGV2LWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke2Rldi5jb2xvcn1cIj48L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgICAgPHNwYW4+JHtkZXYuaGFuZGxlfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgICAke2lzTG9ja2VkID8gJzxzcGFuPlx1RDgzRFx1REQxMjwvc3Bhbj4nIDogJyd9XG4gICAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgYDtcbiAgICAgICAgICAgICAgICB9KVxuICAgICAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICAke3RoaXMucmVuZGVySW5zcGVjdG9ySHRtbChzZWxlY3RlZCl9XG4gICAgICA8L2Rpdj5cblxuICAgICAgJHt0aGlzLnJlbmRlck1vZGFsSHRtbCgpfVxuICAgIGA7XG5cbiAgICB0aGlzLmJpbmRHYW1lcGxheUV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaXRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBjYW5Db250aW51ZSA9IHRoaXMuc2F2ZS5oaWdoZXN0U3ByaW50ID4gMTtcbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jYXJkXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJzcHJpbnQtYmFkZ2VcIj5PUEVOLVNPVVJDRSBSRUxFQVNFIFNJTVVMQVRPUjwvc3Bhbj5cbiAgICAgICAgICA8aDEgY2xhc3M9XCJ0aXRsZS1sb2dvXCI+Q09NTUlUIEdSQVBIIEFSQ0hJVEVDVDwvaDE+XG4gICAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1zdWJcIj5cbiAgICAgICAgICAgIEd1aWRlIDEwIHRlYW1tYXRlcyBlZGl0aW5nIHRoZSBzYW1lIGFwcCBhdCBvbmNlLiBSdW4gYXV0b21hdGVkIHVuaXQgdGVzdHMsIGxvY2sgYnJva2VuIGJ1aWxkcywgY2hlcnJ5LXBpY2sgdXJnZW50IGJ1Z2ZpeGVzLCByZXNvbHZlIHNpZGUtYnktc2lkZSBtZXJnZSBjb25mbGljdHMsIGFuZCBzaGlwIGdyZWVuIHJlbGVhc2VzIVxuICAgICAgICAgIDwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtcGlsbC1yb3dcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZmVhdHVyZS1waWxsXCI+MTAtRGV2IENvbW1pdCBHcmFwaDwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZmVhdHVyZS1waWxsXCI+Q0kgVW5pdCBUZXN0cyAmIExvY2tzPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJmZWF0dXJlLXBpbGxcIj5DaGVycnktUGljayBIb3RmaXhlczwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZmVhdHVyZS1waWxsXCI+U2lkZS1ieS1TaWRlIERpZmZzPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXN0YXJ0LXR1dG9yaWFsXCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIj5cbiAgICAgICAgICAgICAgJHtjYW5Db250aW51ZSA/ICdTdGFydCBTcHJpbnQgMScgOiAnU3RhcnQgR2FtZSd9XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgIGNhbkNvbnRpbnVlXG4gICAgICAgICAgICAgICAgPyBgPGJ1dHRvbiBpZD1cImJ0bi1jb250aW51ZVwiIGNsYXNzPVwiYnRuIGJ0bi1lbWVyYWxkXCI+Q29udGludWUgU3ByaW50ICR7dGhpcy5zYXZlLmhpZ2hlc3RTcHJpbnR9PC9idXR0b24+YFxuICAgICAgICAgICAgICAgIDogJydcbiAgICAgICAgICAgIH1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgdGhpcy5zYXZlLmhpZ2hTY29yZSA+IDBcbiAgICAgICAgICAgICAgPyBgPGRpdiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtbW9ubyk7Zm9udC1zaXplOjEycHg7Y29sb3I6dmFyKC0tYW1iZXIpO1wiPkJlc3QgU2NvcmU6ICR7dGhpcy5zYXZlLmhpZ2hTY29yZX0gcHRzPC9kaXY+YFxuICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBjb25zdCBzdGFydEJ0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXN0YXJ0LXR1dG9yaWFsJyk7XG4gICAgc3RhcnRCdG4/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0U3ByaW50KDEsIHRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMpO1xuICAgICAgdGhpcy5yZW5kZXJlci5jZW50ZXJPbkxhdGVzdCgpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgY29udEJ0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWNvbnRpbnVlJyk7XG4gICAgY29udEJ0bj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zaW0uc3RhcnRTcHJpbnQodGhpcy5zYXZlLmhpZ2hlc3RTcHJpbnQsIHRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMpO1xuICAgICAgdGhpcy5yZW5kZXJlci5jZW50ZXJPbkxhdGVzdCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJJbnNwZWN0b3JIdG1sKHNlbGVjdGVkOiBSZXR1cm5UeXBlPENvbW1pdEdyYXBoU2ltWydnZXRDb21taXQnXT4pOiBzdHJpbmcge1xuICAgIGlmICghc2VsZWN0ZWQpIHtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJpbnNwZWN0b3ItcGFuZWwgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaW5zcGVjdG9yLW1zZ1wiPlRhcCBhbnkgY29tbWl0IG5vZGUgb24gdGhlIGdyYXBoPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImluc3BlY3Rvci1tZXRhXCI+XG4gICAgICAgICAgICA8c3Bhbj5JbnNwZWN0IGRpZmZzLCBydW4gYXV0b21hdGVkIHVuaXQgdGVzdHMsIGNoZXJyeS1waWNrIFx1MjYwNSBob3RmaXhlcywgb3IgbWVyZ2UgZ3JlZW4gYnJhbmNoZXMgdG8gPHN0cm9uZz5tYWluPC9zdHJvbmc+Ljwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIGNvbnN0IGJyYW5jaCA9IHRoaXMuc2ltLmdldEJyYW5jaChzZWxlY3RlZC5icmFuY2hJZCk7XG4gICAgY29uc3QgZGV2ID0gREVWX01BUFtzZWxlY3RlZC5kZXZlbG9wZXJJZF07XG4gICAgY29uc3QgaXNNYWluID0gc2VsZWN0ZWQuYnJhbmNoSWQgPT09ICdtYWluJztcbiAgICBjb25zdCBpc0hlYWQgPSBicmFuY2g/LmhlYWRDb21taXRJZCA9PT0gc2VsZWN0ZWQuaWQ7XG5cbiAgICBsZXQgc3RhdHVzQmFkZ2UgPSBgPHNwYW4gY2xhc3M9XCJzdGF0dXMtYmFkZ2Ugc3RhdHVzLXVudGVzdGVkXCI+VW50ZXN0ZWQ8L3NwYW4+YDtcbiAgICBpZiAoaXNNYWluKSBzdGF0dXNCYWRnZSA9IGA8c3BhbiBjbGFzcz1cInN0YXR1cy1iYWRnZSBzdGF0dXMtbWVyZ2VkXCI+T24gTWFpbjwvc3Bhbj5gO1xuICAgIGVsc2UgaWYgKHNlbGVjdGVkLnRlc3RTdGF0dXMgPT09ICdydW5uaW5nJykgc3RhdHVzQmFkZ2UgPSBgPHNwYW4gY2xhc3M9XCJzdGF0dXMtYmFkZ2Ugc3RhdHVzLXJ1bm5pbmdcIj5UZXN0aW5nLi4uPC9zcGFuPmA7XG4gICAgZWxzZSBpZiAoc2VsZWN0ZWQudGVzdFN0YXR1cyA9PT0gJ3Bhc3NlZCcpIHN0YXR1c0JhZGdlID0gYDxzcGFuIGNsYXNzPVwic3RhdHVzLWJhZGdlIHN0YXR1cy1wYXNzZWRcIj5DSSBQYXNzZWQgXHUyNzEzPC9zcGFuPmA7XG4gICAgZWxzZSBpZiAoc2VsZWN0ZWQudGVzdFN0YXR1cyA9PT0gJ2ZhaWxlZCcpIHN0YXR1c0JhZGdlID0gYDxzcGFuIGNsYXNzPVwic3RhdHVzLWJhZGdlIHN0YXR1cy1mYWlsZWRcIj5Mb2NrZWQgXHUyMDIyIEZhaWxlZDwvc3Bhbj5gO1xuXG4gICAgY29uc3QgYWN0aW9uczogc3RyaW5nW10gPSBbXTtcbiAgICBpZiAoIWlzTWFpbiAmJiBicmFuY2ggJiYgIWJyYW5jaC5tZXJnZWQpIHtcbiAgICAgIGlmIChzZWxlY3RlZC5pc0hvdGZpeCAmJiAhc2VsZWN0ZWQuY2hlcnJ5UGlja2VkVG9NYWluKSB7XG4gICAgICAgIGFjdGlvbnMucHVzaChgPGJ1dHRvbiBpZD1cImFjdC1jaGVycnlcIiBjbGFzcz1cImJ0biBidG4tYW1iZXJcIj5cdTI2MDUgQ2hlcnJ5LVBpY2sgdG8gTWFpbjwvYnV0dG9uPmApO1xuICAgICAgfVxuICAgICAgaWYgKGJyYW5jaC5sb2NrZWQpIHtcbiAgICAgICAgY29uc3Qgc2VjcyA9IE1hdGguY2VpbChicmFuY2guZml4VGltZXIpO1xuICAgICAgICBhY3Rpb25zLnB1c2goXG4gICAgICAgICAgYDxidXR0b24gaWQ9XCJhY3QtbnVkZ2VcIiBjbGFzcz1cImJ0biBidG4tYW1iZXJcIj5cdUQ4M0RcdUREMTIgTG9ja2VkIFx1MjAxNCBOdWRnZSAke2Rldj8uaGFuZGxlID8/ICdBdXRob3InfSAoJHtzZWNzfXMpPC9idXR0b24+YCxcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSBpZiAoaXNIZWFkICYmICFicmFuY2guaXNXaXApIHtcbiAgICAgICAgaWYgKHNlbGVjdGVkLnRlc3RTdGF0dXMgPT09ICd1bnRlc3RlZCcpIHtcbiAgICAgICAgICBhY3Rpb25zLnB1c2goYDxidXR0b24gaWQ9XCJhY3QtdGVzdFwiIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCI+XHUyNUI2IFJ1biBVbml0IFRlc3RzPC9idXR0b24+YCk7XG4gICAgICAgIH0gZWxzZSBpZiAoc2VsZWN0ZWQudGVzdFN0YXR1cyA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICAgICAgYWN0aW9ucy5wdXNoKGA8YnV0dG9uIGNsYXNzPVwiYnRuXCIgZGlzYWJsZWQ+UnVubmluZyBDSSBTdWl0ZS4uLjwvYnV0dG9uPmApO1xuICAgICAgICB9IGVsc2UgaWYgKHNlbGVjdGVkLnRlc3RTdGF0dXMgPT09ICdwYXNzZWQnKSB7XG4gICAgICAgICAgY29uc3QgaGFzQ29uZmxpY3QgPSBCb29sZWFuKGJyYW5jaC5wZW5kaW5nQ29uZmxpY3QpO1xuICAgICAgICAgIGFjdGlvbnMucHVzaChcbiAgICAgICAgICAgIGA8YnV0dG9uIGlkPVwiYWN0LW1lcmdlXCIgY2xhc3M9XCJidG4gJHtoYXNDb25mbGljdCA/ICdidG4tbWFnZW50YScgOiAnYnRuLWVtZXJhbGQnfVwiPiR7XG4gICAgICAgICAgICAgIGhhc0NvbmZsaWN0ID8gJ1x1MjZBMSBSZXNvbHZlIENvbmZsaWN0ICYgTWVyZ2UnIDogJ1x1MjcxMyBNZXJnZSB0byBNYWluJ1xuICAgICAgICAgICAgfTwvYnV0dG9uPmAsXG4gICAgICAgICAgKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChicmFuY2guaXNXaXAgJiYgIXNlbGVjdGVkLmlzSG90Zml4KSB7XG4gICAgICAgIGFjdGlvbnMucHVzaChgPGJ1dHRvbiBjbGFzcz1cImJ0blwiIGRpc2FibGVkPldJUCBCcmFuY2ggKERvbid0IE1lcmdlIFlldCk8L2J1dHRvbj5gKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBkaWZmTGluZXNIdG1sID0gc2VsZWN0ZWQuZGlmZlxuICAgICAgLm1hcCgobGluZSkgPT4ge1xuICAgICAgICBjb25zdCBwcmVmaXggPSBsaW5lLnR5cGUgPT09ICdhZGQnID8gJysnIDogbGluZS50eXBlID09PSAnZGVsJyA/ICctJyA6ICcgJztcbiAgICAgICAgY29uc3QgY2xzID0gbGluZS50eXBlID09PSAnYWRkJyA/ICdkaWZmLWFkZCcgOiBsaW5lLnR5cGUgPT09ICdkZWwnID8gJ2RpZmYtZGVsJyA6ICdkaWZmLWN0eCc7XG4gICAgICAgIHJldHVybiBgPGRpdiBjbGFzcz1cImRpZmYtbGluZSAke2Nsc31cIj4ke3ByZWZpeH0gJHt0aGlzLmVzY2FwZUh0bWwobGluZS50ZXh0KX08L2Rpdj5gO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwiaW5zcGVjdG9yLXBhbmVsIGludGVyYWN0aXZlXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJpbnNwZWN0b3ItaGVhZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJpbnNwZWN0b3ItYnJhbmNoXCIgc3R5bGU9XCJjb2xvcjoke2JyYW5jaD8uY29sb3IgPz8gJyMyMmQzZWUnfVwiPlxuICAgICAgICAgICAgPHNwYW4+JHt0aGlzLmVzY2FwZUh0bWwoYnJhbmNoPy5uYW1lID8/ICdtYWluJyl9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJoYXNoLXRhZ1wiPiMke3NlbGVjdGVkLmhhc2h9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICR7c3RhdHVzQmFkZ2V9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaW5zcGVjdG9yLW1zZ1wiPiR7dGhpcy5lc2NhcGVIdG1sKHNlbGVjdGVkLm1lc3NhZ2UpfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaW5zcGVjdG9yLW1ldGFcIj5cbiAgICAgICAgICA8c3Bhbj5BdXRob3I6IDxzdHJvbmc+JHt0aGlzLmVzY2FwZUh0bWwoZGV2Py5uYW1lID8/ICdUZWFtJyl9PC9zdHJvbmc+ICgke2Rldj8uaGFuZGxlID8/ICdAZGV2J30pPC9zcGFuPlxuICAgICAgICAgICR7c2VsZWN0ZWQuaXNIb3RmaXggPyBgPHNwYW4gY2xhc3M9XCJzdGF0dXMtYmFkZ2Ugc3RhdHVzLWhvdGZpeFwiPlx1MjYwNSBVcmdlbnQgSG90Zml4PC9zcGFuPmAgOiAnJ31cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJkaWZmLWJveFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkaWZmLWZpbGVcIj4ke3RoaXMuZXNjYXBlSHRtbChzZWxlY3RlZC5maWxlUGF0aCl9PC9kaXY+XG4gICAgICAgICAgJHtkaWZmTGluZXNIdG1sfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgJHthY3Rpb25zLmxlbmd0aCA+IDAgPyBgPGRpdiBjbGFzcz1cImluc3BlY3Rvci1hY3Rpb25zXCI+JHthY3Rpb25zLmpvaW4oJycpfTwvZGl2PmAgOiAnJ31cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck1vZGFsSHRtbCgpOiBzdHJpbmcge1xuICAgIGlmICh0aGlzLmFjdGl2ZU1vZGFsID09PSAnY29uY2VwdCcgJiYgdGhpcy5hY3RpdmVDb25jZXB0KSB7XG4gICAgICBjb25zdCBjYXJkID0gQ09OQ0VQVF9DQVJEU1t0aGlzLmFjdGl2ZUNvbmNlcHRdO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1leWVicm93XCI+TkVXIENPTkNFUFQgXHUyMDIyICR7Y2FyZC50YWd9PC9kaXY+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7Y2FyZC50aXRsZX08L2gyPlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtjYXJkLnBsYWluRW5nbGlzaH08L3A+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVhbC13b3JsZC1ib3hcIj4ke2NhcmQucmVhbFdvcmxkfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6ZmxleC1lbmQ7XCI+XG4gICAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tbW9kYWwtY2xvc2VcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiPkdvdCBJdCE8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuYWN0aXZlTW9kYWwgPT09ICdjb25mbGljdCcgJiYgdGhpcy5hY3RpdmVDb25mbGljdCkge1xuICAgICAgY29uc3QgeyBzcGVjIH0gPSB0aGlzLmFjdGl2ZUNvbmZsaWN0O1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgd2lkZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5TSURFLUJZLVNJREUgTUVSR0UgQ09ORkxJQ1QgUkVTT0xWRVI8L2Rpdj5cbiAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+UmVzb2x2ZSBDb25mbGljdCBpbiAke3RoaXMuZXNjYXBlSHRtbChzcGVjLmZpbGVQYXRoKX08L2gyPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmZsaWN0LWdvYWxcIj4ke3RoaXMuZXNjYXBlSHRtbChzcGVjLmdvYWxTdW1tYXJ5KX08L2Rpdj5cblxuICAgICAgICAgICAgJHtzcGVjLmh1bmtzXG4gICAgICAgICAgICAgIC5tYXAoKGgpID0+IHtcbiAgICAgICAgICAgICAgICBjb25zdCBwaWNrZWQgPSB0aGlzLmNvbmZsaWN0Q2hvaWNlc1toLmlkXTtcbiAgICAgICAgICAgICAgICBjb25zdCBwcmV2aWV3TGluZXMgPVxuICAgICAgICAgICAgICAgICAgcGlja2VkID09PSAnbGVmdCdcbiAgICAgICAgICAgICAgICAgICAgPyBoLmxlZnRMaW5lc1xuICAgICAgICAgICAgICAgICAgICA6IHBpY2tlZCA9PT0gJ3JpZ2h0J1xuICAgICAgICAgICAgICAgICAgICAgID8gaC5yaWdodExpbmVzXG4gICAgICAgICAgICAgICAgICAgICAgOiBwaWNrZWQgPT09ICdib3RoJ1xuICAgICAgICAgICAgICAgICAgICAgICAgPyBoLmNvbWJpbmVkTGluZXNcbiAgICAgICAgICAgICAgICAgICAgICAgIDogWycvLyBDaG9vc2UgYW4gb3B0aW9uIGFib3ZlIHRvIHByZXZpZXcgbWVyZ2VkIGNvZGUuLi4nXTtcbiAgICAgICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1bmstY2FyZFwiPlxuICAgICAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC13ZWlnaHQ6NzAwO2ZvbnQtc2l6ZToxNHB4O2NvbG9yOnZhcigtLWFtYmVyKTtcIj4ke3RoaXMuZXNjYXBlSHRtbChoLnRpdGxlKX08L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1bmstc2lkZXNcIj5cbiAgICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29kZS1wYW5lIGxlZnRcIj5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb2RlLXBhbmUtaGVhZFwiIHN0eWxlPVwiY29sb3I6dmFyKC0tY3lhbik7XCI+XG4gICAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuPiR7dGhpcy5lc2NhcGVIdG1sKGgubGVmdExhYmVsKX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuPiR7dGhpcy5lc2NhcGVIdG1sKGgubGVmdEF1dGhvcil9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgICAgICAke2gubGVmdExpbmVzLm1hcCgobCkgPT4gYDxkaXY+JHt0aGlzLmVzY2FwZUh0bWwobCl9PC9kaXY+YCkuam9pbignJyl9XG4gICAgICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvZGUtcGFuZSByaWdodFwiPlxuICAgICAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvZGUtcGFuZS1oZWFkXCIgc3R5bGU9XCJjb2xvcjp2YXIoLS1tYWdlbnRhKTtcIj5cbiAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4+JHt0aGlzLmVzY2FwZUh0bWwoaC5yaWdodExhYmVsKX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuPiR7dGhpcy5lc2NhcGVIdG1sKGgucmlnaHRBdXRob3IpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgICAgICAgJHtoLnJpZ2h0TGluZXMubWFwKChsKSA9PiBgPGRpdj4ke3RoaXMuZXNjYXBlSHRtbChsKX08L2Rpdj5gKS5qb2luKCcnKX1cbiAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2Utcm93XCI+XG4gICAgICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNob2ljZS1idG4gJHtwaWNrZWQgPT09ICdsZWZ0JyA/ICdzZWxlY3RlZCcgOiAnJ31cIiBkYXRhLWh1bms9XCIke2guaWR9XCIgZGF0YS1jaG9pY2U9XCJsZWZ0XCI+S2VlcCBDdXJyZW50IChtYWluKTwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjaG9pY2UtYnRuICR7cGlja2VkID09PSAncmlnaHQnID8gJ3NlbGVjdGVkJyA6ICcnfVwiIGRhdGEtaHVuaz1cIiR7aC5pZH1cIiBkYXRhLWNob2ljZT1cInJpZ2h0XCI+S2VlcCBJbmNvbWluZzwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjaG9pY2UtYnRuICR7cGlja2VkID09PSAnYm90aCcgPyAnc2VsZWN0ZWQnIDogJyd9XCIgZGF0YS1odW5rPVwiJHtoLmlkfVwiIGRhdGEtY2hvaWNlPVwiYm90aFwiPkNvbWJpbmUgQm90aDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1lcmdlZC1wcmV2aWV3XCI+JHtwcmV2aWV3TGluZXMubWFwKChsKSA9PiB0aGlzLmVzY2FwZUh0bWwobCkpLmpvaW4oJ1xcbicpfTwvZGl2PlxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgYDtcbiAgICAgICAgICAgICAgfSlcbiAgICAgICAgICAgICAgLmpvaW4oJycpfVxuXG4gICAgICAgICAgICAke3RoaXMuY29uZmxpY3RFcnJvciA/IGA8ZGl2IGNsYXNzPVwiY29uZmxpY3QtZmVlZGJhY2tcIj5cdTI2QTBcdUZFMEYgJHt0aGlzLmVzY2FwZUh0bWwodGhpcy5jb25mbGljdEVycm9yKX08L2Rpdj5gIDogJyd9XG5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OmZsZXgtZW5kO2dhcDoxMHB4O2ZsZXgtd3JhcDp3cmFwO1wiPlxuICAgICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWNvbmZsaWN0LWNhbmNlbFwiIGNsYXNzPVwiYnRuXCI+Q2FuY2VsPC9idXR0b24+XG4gICAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tY29uZmxpY3QtYXBwbHlcIiBjbGFzcz1cImJ0biBidG4tZW1lcmFsZFwiPkFwcGx5IFJlc29sdXRpb24gJiBNZXJnZTwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ2dsb3NzYXJ5Jykge1xuICAgICAgY29uc3QgY2FyZHMgPSBPYmplY3QudmFsdWVzKENPTkNFUFRfQ0FSRFMpO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgd2lkZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5ERVZFTE9QRVIgRklFTEQgR1VJREU8L2Rpdj5cbiAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+R2l0ICYgUmVsZWFzZSBFbmdpbmVlcmluZyBHbG9zc2FyeTwvaDI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktbGlzdFwiPlxuICAgICAgICAgICAgICAke2NhcmRzXG4gICAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAgIChjKSA9PiBgXG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPlxuICAgICAgICAgICAgICAgICAgICA8aDQ+JHtjLnRpdGxlfTwvaDQ+XG4gICAgICAgICAgICAgICAgICAgIDxwPiR7Yy5wbGFpbkVuZ2xpc2h9PC9wPlxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgYCxcbiAgICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpmbGV4LWVuZDtcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1tb2RhbC1jbG9zZVwiIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCI+QmFjayB0byBHcmFwaDwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ3JlbGVhc2UnICYmIHRoaXMucmVsZWFzZUluZm8pIHtcbiAgICAgIGNvbnN0IG5leHRTcHJpbnQgPSB0aGlzLnJlbGVhc2VJbmZvLnNwcmludCArIDE7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiIHN0eWxlPVwidGV4dC1hbGlnbjpjZW50ZXI7YWxpZ24taXRlbXM6Y2VudGVyO1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIiBzdHlsZT1cImNvbG9yOnZhcigtLWVtZXJhbGQpO1wiPkdSRUVOLUJVSUxEIFJFTEVBU0UgU0hJUFBFRCE8L2Rpdj5cbiAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+XHVEODNDXHVERjg5IFJlbGVhc2UgJHt0aGlzLnJlbGVhc2VJbmZvLnZlcnNpb259IExpdmUhPC9oMj5cbiAgICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAgICAgICBBbGwgYXV0b21hdGVkIHVuaXQgdGVzdHMgcGFzc2VkLCBldmVyeSBtZXJnZSBjb25mbGljdCB3YXMgcmVzb2x2ZWQgY2xlYW5seSwgYW5kIHlvdXIgdGVhbSBpcyBjaGVlcmluZyFcbiAgICAgICAgICAgIDwvcD5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1waWxsLXJvd1wiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImZlYXR1cmUtcGlsbFwiIHN0eWxlPVwiY29sb3I6dmFyKC0tZW1lcmFsZCk7XCI+VGVhbSBNb3JhbGU6ICR7dGhpcy5yZWxlYXNlSW5mby5tb3JhbGV9JTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJmZWF0dXJlLXBpbGxcIiBzdHlsZT1cImNvbG9yOnZhcigtLWFtYmVyKTtcIj5SZWxlYXNlIEJvbnVzOiArJHt0aGlzLnJlbGVhc2VJbmZvLnNjb3JlRGVsdGF9IHB0czwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJmZWF0dXJlLXBpbGxcIiBzdHlsZT1cImNvbG9yOnZhcigtLWN5YW4pO1wiPlRvdGFsIFNjb3JlOiAke3RoaXMuc2ltLnNjb3JlfSBwdHM8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1hY3Rpb25zXCI+XG4gICAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tbmV4dC1zcHJpbnRcIiBjbGFzcz1cImJ0biBidG4tZW1lcmFsZFwiPlN0YXJ0IFNwcmludCAke25leHRTcHJpbnR9IFx1MjE5MjwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICByZXR1cm4gJyc7XG4gIH1cblxuICBwcml2YXRlIGJpbmRHYW1lcGxheUV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1zaGlwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2ltLnNoaXBSZWxlYXNlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1nbG9zc2FyeScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ2dsb3NzYXJ5JztcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1tdXRlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1jZW50ZXInKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnJlbmRlcmVyLmNlbnRlck9uTGF0ZXN0KCk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tem9vbS1pbicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMucmVuZGVyZXIuYWRqdXN0Wm9vbSgwLjE2KTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi16b29tLW91dCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMucmVuZGVyZXIuYWRqdXN0Wm9vbSgtMC4xNik7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJ1tkYXRhLWRldi1pZF0nKS5mb3JFYWNoKChlbCkgPT4ge1xuICAgICAgZWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGRldklkID0gZWwuZGF0YXNldC5kZXZJZDtcbiAgICAgICAgaWYgKCFkZXZJZCkgcmV0dXJuO1xuICAgICAgICBjb25zdCBiID0gdGhpcy5zaW0uYnJhbmNoZXMuZmluZCgoYnIpID0+IGJyLmRldmVsb3BlcklkID09PSBkZXZJZCAmJiBici5pZCAhPT0gJ21haW4nICYmICFici5tZXJnZWQpO1xuICAgICAgICBpZiAoYikge1xuICAgICAgICAgIHRoaXMuc2ltLnNlbGVjdENvbW1pdChiLmhlYWRDb21taXRJZCk7XG4gICAgICAgICAgdGhpcy5yZW5kZXJlci5mb2N1c0NvbW1pdChiLmhlYWRDb21taXRJZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgc2VsZWN0ZWQgPSB0aGlzLnNpbS5nZXRDb21taXQodGhpcy5zaW0uc2VsZWN0ZWRDb21taXRJZCk7XG4gICAgaWYgKHNlbGVjdGVkKSB7XG4gICAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2FjdC10ZXN0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnNpbS5ydW5Vbml0VGVzdHMoc2VsZWN0ZWQuaWQpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2FjdC1jaGVycnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc2ltLmNoZXJyeVBpY2tDb21taXQoc2VsZWN0ZWQuaWQpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2FjdC1tZXJnZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zaW0uYXR0ZW1wdE1lcmdlQnJhbmNoKHNlbGVjdGVkLmJyYW5jaElkKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNhY3QtbnVkZ2UnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc2ltLm51ZGdlQXV0aG9yKHNlbGVjdGVkLmJyYW5jaElkKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLW1vZGFsLWNsb3NlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5kaXNtaXNzTW9kYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWNvbmZsaWN0LWNhbmNlbCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZGlzbWlzc01vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJ1tkYXRhLWh1bmtdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGh1bmtJZCA9IGJ0bi5kYXRhc2V0Lmh1bms7XG4gICAgICAgIGNvbnN0IGNob2ljZSA9IGJ0bi5kYXRhc2V0LmNob2ljZSBhcyAnbGVmdCcgfCAncmlnaHQnIHwgJ2JvdGgnIHwgdW5kZWZpbmVkO1xuICAgICAgICBpZiAoaHVua0lkICYmIGNob2ljZSkge1xuICAgICAgICAgIHRoaXMuY29uZmxpY3RDaG9pY2VzW2h1bmtJZF0gPSBjaG9pY2U7XG4gICAgICAgICAgdGhpcy5jb25mbGljdEVycm9yID0gJyc7XG4gICAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1jb25mbGljdC1hcHBseScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5hY3RpdmVDb25mbGljdCkgcmV0dXJuO1xuICAgICAgY29uc3QgcmVzID0gdGhpcy5zaW0ucmVzb2x2ZUNvbmZsaWN0KHRoaXMuYWN0aXZlQ29uZmxpY3QuYnJhbmNoSWQsIHRoaXMuY29uZmxpY3RDaG9pY2VzKTtcbiAgICAgIGlmIChyZXMub2spIHtcbiAgICAgICAgdGhpcy5hY3RpdmVDb25mbGljdCA9IG51bGw7XG4gICAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSBudWxsO1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jb25mbGljdEVycm9yID0gcmVzLmVycm9yID8/ICdUcnkgYW5vdGhlciBjb21iaW5hdGlvbi4nO1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tbmV4dC1zcHJpbnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBuZXh0ID0gKHRoaXMucmVsZWFzZUluZm8/LnNwcmludCA/PyB0aGlzLnNpbS5zcHJpbnROdW1iZXIpICsgMTtcbiAgICAgIHRoaXMucmVsZWFzZUluZm8gPSBudWxsO1xuICAgICAgdGhpcy5hY3RpdmVNb2RhbCA9IG51bGw7XG4gICAgICB0aGlzLnNpbS5zdGFydFNwcmludChuZXh0LCB0aGlzLnNhdmUuc2VlbkNvbmNlcHRzKTtcbiAgICAgIHRoaXMucmVuZGVyZXIuY2VudGVyT25MYXRlc3QoKTtcbiAgICB9KTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBpbml0QXVkaW8sIHBsYXlTZngsIHVubG9ja0FuZFN0YXJ0QmdtIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBDb21taXRHcmFwaFNpbSB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBHcmFwaFJlbmRlcmVyIH0gZnJvbSAnLi9ncmFwaFJlbmRlcmVyJztcbmltcG9ydCB7IFdvcmtzcGFjZVVJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgeyBDb25jZXB0SWQsIFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hlc3RTcHJpbnQ6IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgY29tcGxldGVkVHV0b3JpYWw6IGZhbHNlLFxufTtcblxuZnVuY3Rpb24gaHlkcmF0ZVNhdmUocmF3OiB1bmtub3duKTogU2F2ZURhdGEge1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0JykgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBjb25zdCBvYmogPSByYXcgYXMgUGFydGlhbDxTYXZlRGF0YT47XG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBoaWdoZXN0U3ByaW50OiBOdW1iZXIuaXNGaW5pdGUob2JqLmhpZ2hlc3RTcHJpbnQpICYmIChvYmouaGlnaGVzdFNwcmludCA/PyAxKSA+PSAxID8gTWF0aC5mbG9vcihvYmouaGlnaGVzdFNwcmludCEpIDogMSxcbiAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShvYmouaGlnaFNjb3JlKSAmJiAob2JqLmhpZ2hTY29yZSA/PyAwKSA+PSAwID8gTWF0aC5mbG9vcihvYmouaGlnaFNjb3JlISkgOiAwLFxuICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShvYmouc2VlbkNvbmNlcHRzKSA/IChvYmouc2VlbkNvbmNlcHRzIGFzIENvbmNlcHRJZFtdKSA6IFtdLFxuICAgIGNvbXBsZXRlZFR1dG9yaWFsOiBCb29sZWFuKG9iai5jb21wbGV0ZWRUdXRvcmlhbCksXG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGxvY2FsIE9GTCBmb250cyBzbyBDYW52YXMgdGV4dCB1c2VzIENoYWtyYSBQZXRjaCAmIFNwYWNlIE1vbm8gY2xlYW5seVxuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCB3aXRoIGZhbGxiYWNrIGZvbnRzIGlmIG5lZWRlZFxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHJhd1NhdmUgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZURhdGE+KCdjb21taXRfZ3JhcGhfc2F2ZV92MScsIERFRkFVTFRfU0FWRSk7XG4gIGNvbnN0IHNhdmUgPSBoeWRyYXRlU2F2ZShyYXdTYXZlKTtcblxuICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKSBhcyBIVE1MRWxlbWVudDtcblxuICBjb25zdCBzaW0gPSBuZXcgQ29tbWl0R3JhcGhTaW0oKTtcbiAgY29uc3QgcmVuZGVyZXIgPSBuZXcgR3JhcGhSZW5kZXJlcihjYW52YXMsIHNpbSk7XG5cbiAgc2ltLm9uKCdzZngnLCAoa2V5KSA9PiBwbGF5U2Z4KGtleSkpO1xuXG4gIGNvbnN0IHBlcnNpc3QgPSAoKSA9PiB7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ2NvbW1pdF9ncmFwaF9zYXZlX3YxJywgc2F2ZSk7XG4gIH07XG5cbiAgY29uc3QgdWkgPSBuZXcgV29ya3NwYWNlVUkodWlSb290LCBzaW0sIHJlbmRlcmVyLCBzYXZlLCBwZXJzaXN0KTtcblxuICByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+ICh7XG4gICAgICBjb21taXRfZ3JhcGhfc2F2ZV92MToge1xuICAgICAgICAuLi5zYXZlLFxuICAgICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHNhdmUuaGlnaFNjb3JlLCBzaW0uc2NvcmUpLFxuICAgICAgfSxcbiAgICB9KSxcbiAgICB7IGludGVydmFsTXM6IDEyMDAwIH0sXG4gICk7XG5cbiAgLy8gTG9hZCBhdWRpbyBhc3NldHMgaW4gYmFja2dyb3VuZFxuICB2b2lkIGluaXRBdWRpbygpO1xuXG4gIC8vIEZpcnN0IGdlc3R1cmUgdW5sb2NrcyBhdWRpbyBjbGVhbmx5IG9uIGlPUy9DaHJvbWVcbiAgY29uc3Qgb25GaXJzdEdlc3R1cmUgPSAoKSA9PiB7XG4gICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkZpcnN0R2VzdHVyZSk7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkZpcnN0R2VzdHVyZSk7XG4gIH07XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uRmlyc3RHZXN0dXJlKTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkZpcnN0R2VzdHVyZSk7XG5cbiAgLy8gT3B0aW9uYWwgZGVza3RvcCBrZXlib2FyZCBzaG9ydGN1dHNcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChzaW0uc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHNpbS5zdGFydFNwcmludCgxLCBzYXZlLnNlZW5Db25jZXB0cyk7XG4gICAgICAgIHJlbmRlcmVyLmNlbnRlck9uTGF0ZXN0KCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChzaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGUua2V5ID09PSAnYScgfHwgZS5rZXkgPT09ICdBJykgcmVuZGVyZXIucGFuQnkoLTgwLCAwKTtcbiAgICBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykgcmVuZGVyZXIucGFuQnkoODAsIDApO1xuICAgIGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dVcCcgfHwgZS5rZXkgPT09ICd3JyB8fCBlLmtleSA9PT0gJ1cnKSByZW5kZXJlci5wYW5CeSgwLCAtODApO1xuICAgIGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dEb3duJyB8fCBlLmtleSA9PT0gJ3MnIHx8IGUua2V5ID09PSAnUycpIHJlbmRlcmVyLnBhbkJ5KDAsIDgwKTtcbiAgICBlbHNlIGlmIChlLmtleSA9PT0gJ3InIHx8IGUua2V5ID09PSAnUicpIHJlbmRlcmVyLmNlbnRlck9uTGF0ZXN0KCk7XG4gIH0pO1xuXG4gIC8vIFJlZ2lzdGVyIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZ1xuICBjb25zdCBzeW5jSGFuZGxlID0gKCkgPT4ge1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgc3RhdGU6IHtcbiAgICAgICAgc2NyZWVuOiBzaW0uc2NyZWVuLFxuICAgICAgICBzY29yZTogc2ltLnNjb3JlLFxuICAgICAgICBtb3JhbGU6IHNpbS5tb3JhbGUsXG4gICAgICAgIHNwcmludDogc2ltLnNwcmludE51bWJlcixcbiAgICAgICAgbWVyZ2VzRG9uZTogc2ltLm1lcmdlc0RvbmUsXG4gICAgICAgIHRhcmdldE1lcmdlczogc2ltLnNwcmludENvbmZpZy50YXJnZXRNZXJnZXMsXG4gICAgICAgIGhvdGZpeGVzRG9uZTogc2ltLmhvdGZpeGVzRG9uZSxcbiAgICAgICAgdGFyZ2V0SG90Zml4ZXM6IHNpbS5zcHJpbnRDb25maWcudGFyZ2V0SG90Zml4ZXMsXG4gICAgICAgIGNhblNoaXA6IHNpbS5jYW5TaGlwUmVsZWFzZSgpLFxuICAgICAgICB0dXRvcmlhbFN0ZXA6IHNpbS50dXRvcmlhbFN0ZXAsXG4gICAgICAgIGFjdGl2ZU1vZGFsOiB1aS5hY3RpdmVNb2RhbCxcbiAgICAgICAgcGxheWVyOiB7IHNlbGVjdGVkQ29tbWl0SWQ6IHNpbS5zZWxlY3RlZENvbW1pdElkIH0sXG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgICAgfVxuICAgICAgICByZW5kZXJlci5yZW5kZXIoMC4wMTYpO1xuICAgICAgICBzeW5jSGFuZGxlKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNpbS5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0U3ByaW50KHNwcmludE51bWJlcjogbnVtYmVyKSB7XG4gICAgICAgIHNpbS5zdGFydFNwcmludChzcHJpbnROdW1iZXIsIHNhdmUuc2VlbkNvbmNlcHRzKTtcbiAgICAgICAgcmVuZGVyZXIuY2VudGVyT25MYXRlc3QoKTtcbiAgICAgICAgc3luY0hhbmRsZSgpO1xuICAgICAgfSxcbiAgICB9O1xuICB9O1xuXG4gIHNpbS5vbignY2hhbmdlJywgc3luY0hhbmRsZSk7XG4gIHN5bmNIYW5kbGUoKTtcblxuICBsZXQgbGFzdFRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgY29uc3QgbG9vcCA9IChub3c6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgKG5vdyAtIGxhc3RUaW1lKSAvIDEwMDApKTtcbiAgICBsYXN0VGltZSA9IG5vdztcbiAgICBzaW0uc3RlcChkdCk7XG4gICAgcmVuZGVyZXIucmVuZGVyKGR0KTtcbiAgICBzeW5jSGFuZGxlKCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xuICB9O1xuICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUobG9vcCk7XG59XG5cbnZvaWQgYm9vdCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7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
