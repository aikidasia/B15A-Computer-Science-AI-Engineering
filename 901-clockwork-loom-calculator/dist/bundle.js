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

  // ../tmp/pf-build-phaser-shim-zVjBJF/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-zVjBJF/phaser-global-shim.cjs"(exports, module) {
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

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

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

  // src/data/stages.ts
  var CONCEPTS = {
    binary_holes: {
      id: "binary_holes",
      kicker: "Lesson 1 \u2022 Programmable Memory",
      title: "Binary Punch Cards (1 = Hole, 0 = Solid)",
      body: "Long before silicon chips existed, 19th-century weaving looms and mechanical calculators stored instructions on stiff paper cards. A punched hole lets a metal sensing pin drop through (1 = ON), while solid paper blocks the pin (0 = OFF).",
      takeaway: "Real-world connection: Every 1 and 0 in modern computer memory works on this exact same ON/OFF idea!"
    },
    stepped_gears: {
      id: "stepped_gears",
      kicker: "Lesson 2 \u2022 Mechanical Arithmetic",
      title: "Stepped Drum Gears & Hand Cranks",
      body: "A stepped brass drum has nine parallel gear ridges of different lengths. Your punch card slides a small pinion gear to match your chosen number, so one full turn of the hand crank adds that exact amount to the digit wheels!",
      takeaway: "Try it: Drag the brass hand crank in a circle\u2014or tap the Crank button\u2014to run one mechanical cycle."
    },
    carry_pin: {
      id: "carry_pin",
      kicker: "Lesson 3 \u2022 Automatic Carrying",
      title: "The Copper Carry-Pin (Rolling Past 9)",
      body: "Did you see that copper pin kick and ring? Whenever the Units wheel rolls past 9 back to 0, a protruding carry-pin catches a tooth on the Tens wheel and nudges it forward by +1 automatically.",
      takeaway: 'Just like "carrying the 1" when adding on paper, gears do it physically with metal pins!'
    },
    loops_multiplication: {
      id: "loops_multiplication",
      kicker: "Lesson 4 \u2022 Loops & Multiplication",
      title: "Programmable Loops",
      body: 'Punching the LOOP pin feeds the same card back under the brass pins on every crank turn. By repeating "+7" over and over, a simple adding machine becomes a multiplication engine!',
      takeaway: "Real-world connection: Loops in modern coding languages repeat instructions the exact same way."
    },
    paper_mending: {
      id: "paper_mending",
      kicker: "Workshop Alert \u2022 Card Maintenance",
      title: "Mending a Torn Paper Loop",
      body: "Paper punch-card strips could tear under the tension of heavy brass rollers! If a torn card slips, the pins read the wrong holes and ruin the table.",
      takeaway: "Quick! Drag your mouse or finger across the glowing red tear line on the paper strip to stitch it closed before the timer runs out."
    },
    finite_differences: {
      id: "finite_differences",
      kicker: "Lesson 5 \u2022 Difference Engine",
      title: "Computing Squares with Only Addition",
      body: "How do you compute n\xB2 + 1 (1, 2, 5, 10, 17, 26) using only addition gears? Notice the gaps between answers: +1, +3, +5, +7, +9. Each gap grows by +2! One register adds the current gap (D1) to the total, while a second step adds +2 to D1 every crank.",
      takeaway: "19th-century Difference Engines computed entire navigation and astronomy books using this clever trick!"
    }
  };
  var STAGES = [
    {
      id: 1,
      name: "Stage 1: +3 Stepper Table",
      shortName: "Stage 1: +3 Stepper",
      formula: "f(n) = 3n",
      description: "Program the punch card to add 3 on every crank and watch the copper carry-pin trip past 9!",
      useDiffRegister: false,
      initialY: 0,
      initialD1: 0,
      expectedOperand: 3,
      operandLabel: "Add Value (Binary Holes)",
      addPinLabel: "ADD",
      targets: [3, 6, 9, 12],
      ripOnCycle: null,
      introConcept: "binary_holes",
      certSummary: "Flawless +3 addition table! You encoded binary 0011 (3), cranked the stepped drum, and triggered a real mechanical carry-pin.",
      punchHint: "Punch holes 2 and 1 (to make 3), plus ADD and LOOP, then press Load Card."
    },
    {
      id: 2,
      name: "Stage 2: \xD77 Multiplication Loop",
      shortName: "Stage 2: \xD77 Loop",
      formula: "f(n) = 7n",
      description: "Use repeated addition to build the 7 times table. Watch out for paper tension mid-run!",
      useDiffRegister: false,
      initialY: 0,
      initialD1: 0,
      expectedOperand: 7,
      operandLabel: "Add Value (Binary Holes)",
      addPinLabel: "ADD",
      targets: [7, 14, 21, 28, 35],
      ripOnCycle: 3,
      introConcept: "loops_multiplication",
      certSummary: "Masterful multiplication loop! You turned repeated +7 additions into a 7\xD7 table and kept the paper loom running cleanly.",
      punchHint: "Punch holes 4, 2, and 1 (4+2+1 = 7), plus ADD and LOOP, then press Load Card."
    },
    {
      id: 3,
      name: "Stage 3: Difference Engine",
      shortName: "Stage 3: n\xB2 + 1",
      formula: "f(n) = n\xB2 + 1",
      description: "Compute a quadratic polynomial table! Starting at Y=1 and gap D1=1, increase D1 by +2 each crank.",
      useDiffRegister: true,
      initialY: 1,
      initialD1: 1,
      expectedOperand: 2,
      operandLabel: "2nd Difference D2 (Adds to D1)",
      addPinLabel: "ADD D1",
      targets: [2, 5, 10, 17, 26],
      ripOnCycle: 3,
      introConcept: "finite_differences",
      certSummary: "Extraordinary! Your Difference Engine computed the quadratic table n\xB2 + 1 using pure brass addition gears.",
      punchHint: "Punch hole 2 (for D2 = 2), plus ADD D1 and LOOP, then press Load Card."
    },
    {
      id: 4,
      name: "Stage 4: Master Polynomial",
      shortName: "Stage 4: 2n\xB2 + 3",
      formula: "f(n) = 2n\xB2 + 3",
      description: "Final apprentice exam! Starting at Y=3 and gap D1=2, punch D2 = 4 to compute 2n\xB2 + 3.",
      useDiffRegister: true,
      initialY: 3,
      initialD1: 2,
      expectedOperand: 4,
      operandLabel: "2nd Difference D2 (Adds to D1)",
      addPinLabel: "ADD D1",
      targets: [5, 11, 21, 35, 53],
      ripOnCycle: 2,
      introConcept: "finite_differences",
      certSummary: "Grand Master Apprentice! You certified every arithmetic and polynomial table in the 19th-century workshop.",
      punchHint: "Punch hole 4 (for D2 = 4), plus ADD D1 and LOOP, then press Load Card."
    }
  ];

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
    bgm: "assets/audio/workshop_bgm.mp3",
    punch: "assets/audio/sfx_punch.wav",
    ratchet: "assets/audio/sfx_ratchet.wav",
    clank: "assets/audio/sfx_gear_clank.wav",
    carry: "assets/audio/sfx_carry_pin.wav",
    load: "assets/audio/sfx_card_load.wav",
    rip: "assets/audio/sfx_rip.wav",
    stitch: "assets/audio/sfx_stitch.wav",
    seal: "assets/audio/sfx_seal_stamp.wav",
    error: "assets/audio/sfx_error.wav"
  };
  var WorkshopAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.72,
        muteStorageKey: "clockwork_loom_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.mgr.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    toggleMute() {
      this.mgr.unlock();
      const muted = this.mgr.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 400 });
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    playPunch() {
      this.mgr.playSfx("punch", { volume: 0.7, jitter: 0.08 });
    }
    playRatchet() {
      this.mgr.playSfx("ratchet", { volume: 0.6, jitter: 0.1 });
    }
    playGearClank() {
      this.mgr.playSfx("clank", { volume: 0.75, jitter: 0.06 });
    }
    playCarryPin() {
      this.mgr.playSfx("carry", { volume: 0.8, jitter: 0.03 });
    }
    playCardLoad() {
      this.mgr.playSfx("load", { volume: 0.75 });
    }
    playRip() {
      this.mgr.playSfx("rip", { volume: 0.85 });
    }
    playStitch() {
      this.mgr.playSfx("stitch", { volume: 0.72, jitter: 0.08 });
    }
    playSealStamp() {
      this.mgr.playSfx("seal", { volume: 0.88 });
    }
    playError() {
      this.mgr.playSfx("error", { volume: 0.65 });
    }
  };

  // src/scenes/WorkshopScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var WorkshopScene = class extends import_phaser.default.Scene {
    eventsBus;
    audio;
    bgImage;
    machineContainer;
    chassisGraphics;
    wheels = [];
    // [hundreds, tens, units]
    carryPins = [];
    // [tens->hundreds, units->tens]
    diffContainer;
    diffGear;
    diffDigitText;
    steppedDrum;
    drumSlider;
    leftPinion;
    rightPinion;
    crankContainer;
    crankArm;
    crankHintText;
    isDraggingCrank = false;
    lastDragAngle = 0;
    dragAccumulatedRad = 0;
    lastRatchetBucket = 0;
    loomGraphics;
    loomLabels = [];
    ripGraphics;
    ripAlertText;
    ripZone;
    isStitching = false;
    lastStitchY = 0;
    sealSprite;
    sparkGraphics;
    sparks = [];
    idleAngle = 0;
    crankAnimProgress = 0;
    crankAnimActive = false;
    drumOffsetX = 0;
    cardSlideOffset = 0;
    ripPulse = 0;
    currentMachine = null;
    currentStage = null;
    playingActive = false;
    constructor() {
      super({ key: "WorkshopScene" });
    }
    init(data) {
      if (data?.bus) this.eventsBus = data.bus;
      if (data?.audio) this.audio = data.audio;
      this.wheels = [];
      this.carryPins = [];
      this.loomLabels = [];
      this.sparks = [];
      this.isDraggingCrank = false;
      this.isStitching = false;
      this.crankAnimActive = false;
      this.crankAnimProgress = 0;
      this.idleAngle = 0;
      this.ripPulse = 0;
    }
    preload() {
      this.load.image("workshop_parchment", "assets/backgrounds/workshop_parchment.png");
      this.load.image("brass_gear_large", "assets/sprites/brass_gear_large.png");
      this.load.image("brass_gear_small", "assets/sprites/brass_gear_small.png");
      this.load.image("stepped_drum", "assets/sprites/stepped_drum.png");
      this.load.image("hand_crank", "assets/sprites/hand_crank.png");
      this.load.image("gold_wax_seal", "assets/sprites/gold_wax_seal.png");
    }
    create() {
      this.bgImage = this.add.image(0, 0, "workshop_parchment").setOrigin(0.5, 0.5);
      this.machineContainer = this.add.container(0, 0);
      this.chassisGraphics = this.add.graphics();
      this.machineContainer.add(this.chassisGraphics);
      this.drawChassisPlate();
      const wheelConfigs = [
        { x: -175, y: -98, label: "HUNDREDS" },
        { x: -25, y: -98, label: "TENS" },
        { x: 125, y: -98, label: "UNITS" }
      ];
      for (const cfg of wheelConfigs) {
        const gear = this.add.image(cfg.x, cfg.y, "brass_gear_large").setDisplaySize(132, 132);
        this.machineContainer.add(gear);
        const frame = this.add.graphics();
        frame.fillStyle(2760470, 0.96);
        frame.lineStyle(3, 14725972, 1);
        frame.fillRoundedRect(cfg.x - 28, cfg.y - 34, 56, 68, 8);
        frame.strokeRoundedRect(cfg.x - 28, cfg.y - 34, 56, 68, 8);
        frame.lineStyle(1.5, 7293977, 1);
        frame.strokeRoundedRect(cfg.x - 23, cfg.y - 29, 46, 58, 5);
        this.machineContainer.add(frame);
        const digitText = this.add.text(cfg.x, cfg.y, "0", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "40px",
          color: "#f8e3a8",
          fontStyle: "bold"
        }).setOrigin(0.5, 0.5);
        this.machineContainer.add(digitText);
        const lbl = this.add.text(cfg.x, cfg.y + 76, cfg.label, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "12px",
          color: "#4a3520",
          fontStyle: "bold"
        }).setOrigin(0.5, 0.5);
        this.machineContainer.add(lbl);
        this.wheels.push({ gear, digitText, currentValue: 0, targetAngle: 0 });
      }
      const carryPositions = [
        { x: -100, y: -98 },
        // Tens -> Hundreds
        { x: 50, y: -98 }
        // Units -> Tens
      ];
      for (const pos of carryPositions) {
        const cCont = this.add.container(pos.x, pos.y);
        const pinion = this.add.image(0, 0, "brass_gear_small").setDisplaySize(46, 46);
        const pawl = this.add.graphics();
        this.drawCarryPawl(pawl, false);
        const badgeBg = this.add.circle(0, -34, 14, 12871733, 0.95).setStrokeStyle(2, 16243074);
        const badgeText = this.add.text(0, -34, "+1", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          color: "#fff8e7",
          fontStyle: "bold"
        }).setOrigin(0.5, 0.5);
        badgeBg.setAlpha(0.28);
        badgeText.setAlpha(0.35);
        cCont.add([pinion, pawl, badgeBg, badgeText]);
        this.machineContainer.add(cCont);
        this.carryPins.push({ container: cCont, pinion, pawl, badgeBg, badgeText, kickTimer: 0 });
      }
      this.diffContainer = this.add.container(244, -98);
      this.diffGear = this.add.image(0, 0, "brass_gear_small").setDisplaySize(86, 86);
      const diffBg = this.add.graphics();
      diffBg.fillStyle(2760470, 0.95);
      diffBg.lineStyle(2.5, 12871733, 1);
      diffBg.fillCircle(0, 0, 26);
      diffBg.strokeCircle(0, 0, 26);
      this.diffDigitText = this.add.text(0, 0, "1", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "24px",
        color: "#ffcf87",
        fontStyle: "bold"
      }).setOrigin(0.5, 0.5);
      const diffLbl = this.add.text(0, 56, "GAP D1", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#8c421a",
        fontStyle: "bold"
      }).setOrigin(0.5, 0.5);
      this.diffContainer.add([this.diffGear, diffBg, this.diffDigitText, diffLbl]);
      this.diffContainer.setVisible(false);
      this.machineContainer.add(this.diffContainer);
      this.leftPinion = this.add.image(-208, 24, "brass_gear_small").setDisplaySize(66, 66);
      this.rightPinion = this.add.image(118, 24, "brass_gear_small").setDisplaySize(66, 66);
      this.steppedDrum = this.add.image(-45, 24, "stepped_drum").setDisplaySize(256, 122);
      this.drumSlider = this.add.graphics();
      const drumCaption = this.add.text(-45, 92, "STEPPED DRUM GEAR (1\u20139 TEETH)", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#5e4934",
        fontStyle: "bold"
      }).setOrigin(0.5, 0.5);
      this.machineContainer.add([this.leftPinion, this.rightPinion, this.steppedDrum, this.drumSlider, drumCaption]);
      this.drawDrumSlider(0);
      this.crankContainer = this.add.container(234, 34);
      const crankDial = this.add.graphics();
      crankDial.fillStyle(15259573, 0.9);
      crankDial.lineStyle(3, 7293977, 1);
      crankDial.fillCircle(0, 0, 54);
      crankDial.strokeCircle(0, 0, 54);
      crankDial.lineStyle(2, 12871733, 0.65);
      crankDial.beginPath();
      crankDial.arc(0, 0, 42, -Math.PI * 0.75, Math.PI * 0.45, false);
      crankDial.strokePath();
      this.crankArm = this.add.image(0, 0, "hand_crank").setOrigin(0.5, 0.84).setDisplaySize(54, 108);
      this.crankHintText = this.add.text(0, 68, "DRAG / TAP", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#6f4c19",
        fontStyle: "bold"
      }).setOrigin(0.5, 0.5);
      const crankHit = this.add.zone(0, 0, 132, 146).setInteractive({ useHandCursor: true });
      crankHit.on("pointerdown", (pointer) => {
        if (!this.playingActive) return;
        this.audio.unlockAndStartBgm();
        if (this.currentMachine?.rip.active) {
          this.audio.playError();
          return;
        }
        if (!this.currentMachine?.card.loaded || this.currentMachine.isCranking || this.currentMachine.stageComplete) {
          this.audio.playError();
          return;
        }
        this.isDraggingCrank = true;
        const worldPt = this.getCrankWorldPos();
        this.lastDragAngle = Math.atan2(pointer.y - worldPt.y, pointer.x - worldPt.x);
        this.dragAccumulatedRad = 0;
        this.lastRatchetBucket = 0;
      });
      this.crankContainer.add([crankDial, this.crankArm, this.crankHintText, crankHit]);
      this.machineContainer.add(this.crankContainer);
      this.loomGraphics = this.add.graphics();
      this.machineContainer.add(this.loomGraphics);
      const cellNames = ["8", "4", "2", "1", "ADD", "LOOP"];
      for (let i = 0; i < cellNames.length; i++) {
        const cx = -215 + i * 62;
        const lbl = this.add.text(cx, 174, cellNames[i], {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          color: "#4a3520",
          fontStyle: "bold"
        }).setOrigin(0.5, 0.5);
        this.loomLabels.push(lbl);
        this.machineContainer.add(lbl);
      }
      this.ripGraphics = this.add.graphics();
      this.ripAlertText = this.add.text(-60, 108, "TEAR! DRAG ACROSS TO STITCH", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#ffffff",
        backgroundColor: "#a82c2c",
        padding: { x: 8, y: 3 },
        fontStyle: "bold"
      }).setOrigin(0.5, 0.5).setVisible(false);
      this.ripZone = this.add.zone(-60, 148, 220, 96).setInteractive({ useHandCursor: true });
      this.ripZone.on("pointerdown", (pointer) => {
        if (!this.currentMachine?.rip.active) return;
        this.audio.unlockAndStartBgm();
        this.isStitching = true;
        this.lastStitchY = pointer.y;
        this.eventsBus.emit("rip:stitch", 0.28);
        this.spawnSparks(-60, 148, 16243074, 6);
      });
      this.machineContainer.add([this.ripGraphics, this.ripAlertText, this.ripZone]);
      this.sparkGraphics = this.add.graphics();
      this.machineContainer.add(this.sparkGraphics);
      this.sealSprite = this.add.image(0, 0, "gold_wax_seal").setDisplaySize(190, 190).setVisible(false);
      this.machineContainer.add(this.sealSprite);
      this.input.on("pointermove", (pointer) => {
        if (this.isDraggingCrank && pointer.isDown) {
          const worldPt = this.getCrankWorldPos();
          const angle = Math.atan2(pointer.y - worldPt.y, pointer.x - worldPt.x);
          let delta = angle - this.lastDragAngle;
          if (delta > Math.PI) delta -= Math.PI * 2;
          if (delta < -Math.PI) delta += Math.PI * 2;
          this.lastDragAngle = angle;
          const step = Math.abs(delta);
          this.dragAccumulatedRad += step;
          this.crankArm.rotation += delta;
          this.steppedDrum.y = 28 + Math.sin(this.dragAccumulatedRad * 4) * 2;
          this.leftPinion.rotation += delta * 1.3;
          this.rightPinion.rotation -= delta * 1.3;
          const bucket = Math.floor(this.dragAccumulatedRad / 0.55);
          if (bucket > this.lastRatchetBucket) {
            this.lastRatchetBucket = bucket;
            this.audio.playRatchet();
          }
          if (this.dragAccumulatedRad >= Math.PI * 1.15) {
            this.isDraggingCrank = false;
            this.dragAccumulatedRad = 0;
            this.eventsBus.emit("machine:request-crank");
          }
        }
        if (this.isStitching && pointer.isDown && this.currentMachine?.rip.active) {
          const dy = Math.abs(pointer.y - this.lastStitchY);
          if (dy > 6) {
            this.lastStitchY = pointer.y;
            this.eventsBus.emit("rip:stitch", Math.min(0.24, dy / 110));
            this.spawnSparks(-60 + (Math.random() - 0.5) * 28, 125 + Math.random() * 44, 16765286, 4);
          }
        }
      });
      this.input.on("pointerup", () => {
        if (this.isDraggingCrank) {
          this.isDraggingCrank = false;
          if (this.dragAccumulatedRad < 0.35) {
            this.eventsBus.emit("machine:request-crank");
          }
          this.dragAccumulatedRad = 0;
        }
        this.isStitching = false;
      });
      this.game.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
      this.layoutScene(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
      });
      this.drawLoomStrip();
      this.eventsBus.emit("scene:ready");
    }
    setPlayingActive(active) {
      this.playingActive = active;
    }
    syncState(machine, stage) {
      this.currentMachine = machine;
      this.currentStage = stage;
      const clampedY = Math.max(0, Math.min(999, Math.floor(machine.valueY)));
      const h = Math.floor(clampedY / 100) % 10;
      const t = Math.floor(clampedY / 10) % 10;
      const u = clampedY % 10;
      const digits = [h, t, u];
      for (let i = 0; i < 3; i++) {
        if (this.wheels[i]) {
          this.wheels[i].currentValue = digits[i];
          this.wheels[i].digitText.setText(String(digits[i]));
        }
      }
      if (this.diffContainer) {
        this.diffContainer.setVisible(stage.useDiffRegister);
        this.diffDigitText.setText(String(machine.valueD1));
      }
      if (this.loomLabels.length >= 6) {
        this.loomLabels[4].setText(stage.addPinLabel);
      }
      const opVal = this.getCardOperandValue();
      this.drawDrumSlider(machine.card.loaded ? opVal : 0);
      this.drawLoomStrip();
      this.drawRipOverlay();
    }
    playCrankAnimation(unitsCarried, tensCarried) {
      this.crankAnimActive = true;
      this.crankAnimProgress = 0;
      this.audio.playGearClank();
      if (unitsCarried && this.carryPins[1]) {
        this.triggerCarryPinVisual(this.carryPins[1], 50, -98);
      }
      if (tensCarried && this.carryPins[0]) {
        this.triggerCarryPinVisual(this.carryPins[0], -100, -98);
      }
    }
    playSealAnimation() {
      if (!this.sealSprite) return;
      this.sealSprite.setVisible(true);
      this.sealSprite.setScale(1.8);
      this.sealSprite.setAlpha(0);
      this.sealSprite.setRotation(-0.28);
      this.tweens.add({
        targets: this.sealSprite,
        scaleX: 0.38,
        scaleY: 0.38,
        alpha: 1,
        rotation: 0,
        duration: 380,
        ease: "Back.easeOut",
        onComplete: () => {
          this.cameras.main.shake(140, 4e-3);
          this.spawnSparks(0, 0, 16243074, 26);
          this.spawnSparks(0, 0, 12871733, 14);
        }
      });
    }
    hideSeal() {
      if (this.sealSprite) {
        this.sealSprite.setVisible(false);
      }
    }
    stepSimulation(dt) {
      const safeDt = Math.min(0.05, Math.max(0, dt));
      if (!this.playingActive) {
        this.idleAngle += safeDt * 0.45;
        for (let i = 0; i < this.wheels.length; i++) {
          this.wheels[i].gear.rotation = this.idleAngle * (i % 2 === 0 ? 1 : -1);
        }
        this.leftPinion.rotation = -this.idleAngle * 1.4;
        this.rightPinion.rotation = this.idleAngle * 1.4;
        this.crankArm.rotation = Math.sin(this.idleAngle * 1.5) * 0.35;
        return;
      }
      if (this.crankAnimActive) {
        this.crankAnimProgress += safeDt / 0.52;
        const p = Math.min(1, this.crankAnimProgress);
        const speed = Math.sin(p * Math.PI) * safeDt * 12;
        this.crankArm.rotation += safeDt * Math.PI * 3.85;
        this.leftPinion.rotation += speed * 1.2;
        this.rightPinion.rotation -= speed * 1.2;
        this.wheels[2].gear.rotation += speed;
        this.wheels[1].gear.rotation -= speed * 0.35;
        this.wheels[0].gear.rotation += speed * 0.15;
        if (this.diffContainer.visible) {
          this.diffGear.rotation -= speed * 0.85;
        }
        this.drumOffsetX = Math.sin(p * Math.PI * 6) * 2.5;
        this.steppedDrum.x = -45 + this.drumOffsetX;
        this.cardSlideOffset = Math.sin(p * Math.PI) * 14;
        this.drawLoomStrip();
        if (p >= 1) {
          this.crankAnimActive = false;
          this.steppedDrum.x = -45;
          this.cardSlideOffset = 0;
          this.drawLoomStrip();
        }
      }
      for (const cp of this.carryPins) {
        if (cp.kickTimer > 0) {
          cp.kickTimer = Math.max(0, cp.kickTimer - safeDt);
          const t = cp.kickTimer / 0.85;
          cp.pinion.rotation += safeDt * 9 * t;
          cp.pawl.rotation = -Math.sin(t * Math.PI) * 0.55;
          cp.badgeBg.setAlpha(0.3 + 0.7 * t);
          cp.badgeText.setAlpha(0.35 + 0.65 * t);
          cp.badgeBg.setScale(1 + 0.25 * Math.sin(t * Math.PI));
          if (cp.kickTimer === 0) {
            this.drawCarryPawl(cp.pawl, false);
            cp.badgeBg.setScale(1);
          }
        }
      }
      if (this.currentMachine?.rip.active) {
        this.ripPulse += safeDt * 6;
        this.drawRipOverlay();
      }
      this.updateSparks(safeDt);
    }
    update(_time, delta) {
      this.stepSimulation(delta / 1e3);
    }
    triggerCarryPinVisual(cp, x, y) {
      cp.kickTimer = 0.85;
      this.drawCarryPawl(cp.pawl, true);
      this.audio.playCarryPin();
      this.spawnSparks(x, y, 16765286, 12);
      this.spawnSparks(x, y, 12871733, 6);
    }
    drawCarryPawl(g, lit) {
      g.clear();
      g.fillStyle(lit ? 16765286 : 12871733, 1);
      g.lineStyle(2, 3876372, 1);
      g.fillRoundedRect(-6, -24, 12, 30, 5);
      g.strokeRoundedRect(-6, -24, 12, 30, 5);
      g.fillStyle(2760470, 1);
      g.fillCircle(0, 0, 3.5);
    }
    drawChassisPlate() {
      const g = this.chassisGraphics;
      g.clear();
      g.fillStyle(16314332, 0.84);
      g.lineStyle(3, 7293977, 0.9);
      g.fillRoundedRect(-306, -196, 612, 404, 16);
      g.strokeRoundedRect(-306, -196, 612, 404, 16);
      g.lineStyle(1.5, 13212229, 0.75);
      g.strokeRoundedRect(-298, -188, 596, 388, 12);
      g.lineStyle(1.5, 9202232, 0.45);
      g.strokeLineShape(new import_phaser.default.Geom.Line(-45, 96, -45, 114));
      g.strokeLineShape(new import_phaser.default.Geom.Line(-45, -24, 125, -24));
      g.strokeLineShape(new import_phaser.default.Geom.Line(125, -24, 125, -34));
      const rivets = [
        [-290, -180],
        [290, -180],
        [-290, 192],
        [290, 192]
      ];
      for (const [rx, ry] of rivets) {
        g.fillStyle(12093243, 1);
        g.lineStyle(1.5, 4862482, 1);
        g.fillCircle(rx, ry, 5);
        g.strokeCircle(rx, ry, 5);
      }
    }
    drawDrumSlider(operandValue) {
      const g = this.drumSlider;
      g.clear();
      if (operandValue <= 0) return;
      const clamped = Math.min(9, Math.max(1, operandValue));
      const frac = (clamped - 1) / 8;
      const xPos = -126 + frac * 162;
      g.fillStyle(12871733, 0.95);
      g.lineStyle(2, 2760470, 1);
      g.fillTriangle(xPos, -18, xPos - 7, -30, xPos + 7, -30);
      g.strokeTriangle(xPos, -18, xPos - 7, -30, xPos + 7, -30);
    }
    drawLoomStrip() {
      const g = this.loomGraphics;
      if (!g) return;
      g.clear();
      const loaded = this.currentMachine?.card.loaded ?? false;
      const bits = this.currentMachine?.card.bits ?? [false, false, false, false];
      const addOp = this.currentMachine?.card.addOp ?? false;
      const loopOp = this.currentMachine?.card.loopOp ?? false;
      g.fillStyle(7293977, 1);
      g.lineStyle(2, 2760470, 1);
      g.fillRoundedRect(-276, 114, 16, 74, 6);
      g.strokeRoundedRect(-276, 114, 16, 74, 6);
      g.fillRoundedRect(142, 114, 16, 74, 6);
      g.strokeRoundedRect(142, 114, 16, 74, 6);
      const stripX = -260 + this.cardSlideOffset * 0.25;
      g.fillStyle(loaded ? 15983292 : 15062970, loaded ? 1 : 0.65);
      g.lineStyle(2, loaded ? 9202232 : 11047533, 1);
      g.fillRoundedRect(stripX, 118, 402, 66, 4);
      g.strokeRoundedRect(stripX, 118, 402, 66, 4);
      const states = [bits[3], bits[2], bits[1], bits[0], addOp, loopOp];
      for (let i = 0; i < 6; i++) {
        const cx = -215 + i * 62;
        const cy = 148;
        const isHole = states[i];
        if (isHole) {
          g.fillStyle(2299919, 1);
          g.lineStyle(2, loaded ? 14725972 : 9202232, 1);
          g.fillCircle(cx, cy, 12);
          g.strokeCircle(cx, cy, 12);
        } else {
          g.lineStyle(1.5, 10585173, 0.7);
          g.strokeCircle(cx, cy, 11);
        }
        const pinDrop = loaded && isHole ? 16 : 0;
        g.fillStyle(loaded && isHole ? 16243074 : 10189384, 1);
        g.lineStyle(1.5, 2760470, 1);
        g.fillRoundedRect(cx - 4, 102 + pinDrop, 8, 22, 3);
        g.strokeRoundedRect(cx - 4, 102 + pinDrop, 8, 22, 3);
      }
    }
    drawRipOverlay() {
      const g = this.ripGraphics;
      if (!g) return;
      g.clear();
      const rip = this.currentMachine?.rip;
      if (!rip || !rip.active) {
        this.ripAlertText.setVisible(false);
        return;
      }
      this.ripAlertText.setVisible(true);
      const pulseAlpha = 0.65 + 0.35 * Math.sin(this.ripPulse);
      g.fillStyle(11021356, 0.18 * pulseAlpha);
      g.lineStyle(2.5, 14038582, pulseAlpha);
      g.fillRoundedRect(-105, 116, 90, 70, 8);
      g.strokeRoundedRect(-105, 116, 90, 70, 8);
      const tearPts = [
        [-60, 118],
        [-66, 130],
        [-54, 142],
        [-65, 156],
        [-55, 168],
        [-60, 184]
      ];
      g.lineStyle(4, 2760470, 0.95);
      g.beginPath();
      g.moveTo(tearPts[0][0], tearPts[0][1]);
      for (let i = 1; i < tearPts.length; i++) {
        g.lineTo(tearPts[i][0], tearPts[i][1]);
      }
      g.strokePath();
      g.lineStyle(2, 16739179, pulseAlpha);
      g.strokePath();
      const totalStitches = 5;
      const completed = Math.floor(rip.progress * totalStitches);
      for (let i = 0; i < totalStitches; i++) {
        const sy = 126 + i * 12;
        if (i < completed) {
          g.lineStyle(3, 16243074, 1);
          g.strokeLineShape(new import_phaser.default.Geom.Line(-72, sy - 4, -48, sy + 4));
          g.strokeLineShape(new import_phaser.default.Geom.Line(-72, sy + 4, -48, sy - 4));
        } else {
          g.fillStyle(16765286, pulseAlpha);
          g.fillCircle(-60, sy, 3.5);
        }
      }
      const ratio = Math.max(0, Math.min(1, rip.timeRemaining / rip.maxTime));
      g.fillStyle(2760470, 0.85);
      g.fillRoundedRect(-130, 188, 140, 10, 5);
      g.fillStyle(ratio > 0.35 ? 16243074 : 15087942, 1);
      g.fillRoundedRect(-128, 190, Math.max(4, 136 * ratio), 6, 3);
    }
    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 45 + Math.random() * 115;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          life: 0.45 + Math.random() * 0.3,
          maxLife: 0.75,
          color,
          size: 2.5 + Math.random() * 2.5
        });
      }
    }
    updateSparks(dt) {
      const g = this.sparkGraphics;
      if (!g) return;
      g.clear();
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 190 * dt;
        const alpha = Math.max(0, s.life / s.maxLife);
        g.fillStyle(s.color, alpha);
        g.fillCircle(s.x, s.y, s.size * alpha);
      }
    }
    getCardOperandValue() {
      if (!this.currentMachine) return 0;
      const b = this.currentMachine.card.bits;
      return (b[0] ? 1 : 0) + (b[1] ? 2 : 0) + (b[2] ? 4 : 0) + (b[3] ? 8 : 0);
    }
    getCrankWorldPos() {
      return {
        x: this.machineContainer.x + this.crankContainer.x * this.machineContainer.scaleX,
        y: this.machineContainer.y + this.crankContainer.y * this.machineContainer.scaleY
      };
    }
    layoutScene(width, height) {
      if (!this.bgImage || !this.machineContainer) return;
      const bgScale = Math.max(width / 2048, height / 1024);
      this.bgImage.setPosition(width / 2, height / 2).setScale(bgScale);
      const isPortrait = width < height || width <= 720;
      const isShortLandscape = !isPortrait && height <= 460;
      let availLeft;
      let availTop;
      let availRight;
      let availBottom;
      if (isPortrait) {
        availLeft = 10;
        availTop = 104;
        availRight = width - 10;
        availBottom = height * 0.52;
      } else if (isShortLandscape) {
        const panelW = Math.min(340, width * 0.43);
        availLeft = 10;
        availTop = 74;
        availRight = width - panelW - 14;
        availBottom = height - 8;
      } else {
        const panelW = Math.min(384, width * 0.39);
        availLeft = 16;
        availTop = 106;
        availRight = width - panelW - 18;
        availBottom = height - 16;
      }
      const availW = Math.max(220, availRight - availLeft);
      const availH = Math.max(160, availBottom - availTop);
      const scale = Math.min(availW / 630, availH / 420);
      const centerX = availLeft + availW / 2;
      const centerY = availTop + availH / 2;
      this.machineContainer.setPosition(centerX, centerY).setScale(scale);
    }
  };

  // src/ui/WorkshopUI.ts
  var WorkshopUI = class {
    bus;
    isTouchDevice;
    titleScreen = document.getElementById("title-screen");
    btnStart = document.getElementById("btn-start");
    topHud = document.getElementById("top-hud");
    hudStageTitle = document.getElementById("hud-stage-title");
    hudFormula = document.getElementById("hud-formula");
    hudScore = document.getElementById("hud-score");
    btnGlossary = document.getElementById("btn-glossary");
    btnMute = document.getElementById("btn-mute");
    stepBanner = document.getElementById("step-banner");
    stepTag = document.getElementById("step-tag");
    stepText = document.getElementById("step-text");
    workDock = document.getElementById("work-dock");
    operandRowTitle = document.getElementById("operand-row-title");
    operandValuePill = document.getElementById("operand-value-pill");
    opsStatusPill = document.getElementById("ops-status-pill");
    opAddLbl = document.getElementById("op-add-lbl");
    btnLoadCard = document.getElementById("btn-load-card");
    btnCrank = document.getElementById("btn-crank");
    btnReset = document.getElementById("btn-reset");
    tableProgressLbl = document.getElementById("table-progress-lbl");
    targetTableBody = document.getElementById("target-table-body");
    conceptModal = document.getElementById("concept-modal");
    conceptKicker = document.getElementById("concept-kicker");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptTakeaway = document.getElementById("concept-takeaway");
    btnConceptOk = document.getElementById("btn-concept-ok");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    btnGlossaryClose = document.getElementById("btn-glossary-close");
    certModal = document.getElementById("cert-modal");
    certTitle = document.getElementById("cert-title");
    certBody = document.getElementById("cert-body");
    certStatRows = document.getElementById("cert-stat-rows");
    certStatCarries = document.getElementById("cert-stat-carries");
    certStatMends = document.getElementById("cert-stat-mends");
    btnCertReplay = document.getElementById("btn-cert-replay");
    btnCertNext = document.getElementById("btn-cert-next");
    bitButtons = [];
    opButtons;
    constructor(bus) {
      this.bus = bus;
      this.isTouchDevice = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.bitButtons = Array.from(document.querySelectorAll("#operand-bits .punch-cell"));
      this.opButtons = {
        add: document.querySelector('#op-bits [data-op="add"]'),
        loop: document.querySelector('#op-bits [data-op="loop"]')
      };
      this.bindEvents();
      this.populateGlossary();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.bus.emit("ui:start");
      });
      for (const btn of this.bitButtons) {
        btn.addEventListener("click", () => {
          const bit = Number(btn.dataset.bit);
          this.bus.emit("ui:toggle-bit", bit);
        });
      }
      this.opButtons.add.addEventListener("click", () => this.bus.emit("ui:toggle-op", "add"));
      this.opButtons.loop.addEventListener("click", () => this.bus.emit("ui:toggle-op", "loop"));
      this.btnLoadCard.addEventListener("click", () => this.bus.emit("ui:load-card"));
      this.btnCrank.addEventListener("click", () => this.bus.emit("ui:crank"));
      this.btnReset.addEventListener("click", () => this.bus.emit("ui:reset"));
      this.btnMute.addEventListener("click", () => this.bus.emit("ui:toggle-mute"));
      this.btnGlossary.addEventListener("click", () => this.openGlossary());
      this.btnGlossaryClose.addEventListener("click", () => this.closeGlossary());
      this.btnConceptOk.addEventListener("click", () => this.closeConcept());
      this.btnCertReplay.addEventListener("click", () => {
        this.hideCertificate();
        this.bus.emit("ui:reset");
      });
      this.btnCertNext.addEventListener("click", () => {
        this.hideCertificate();
        this.bus.emit("ui:next-stage");
      });
    }
    showGameplay() {
      this.titleScreen.classList.add("hidden");
      this.topHud.classList.remove("hidden");
      this.stepBanner.classList.remove("hidden");
      this.workDock.classList.remove("hidden");
    }
    updateMuteButton(muted) {
      this.btnMute.textContent = muted ? "MUTE" : "SFX";
    }
    render(machine, stage, score) {
      this.hudStageTitle.textContent = stage.shortName;
      this.hudFormula.textContent = stage.formula;
      this.hudScore.textContent = `Score: ${score}`;
      this.operandRowTitle.textContent = stage.operandLabel;
      this.opAddLbl.textContent = stage.addPinLabel;
      let opSum = 0;
      let binStr = "";
      for (let bit = 3; bit >= 0; bit--) {
        const punched = machine.card.bits[bit];
        if (punched) opSum += 1 << bit;
        binStr += punched ? "1" : "0";
      }
      this.operandValuePill.textContent = `${binStr} = ${opSum}`;
      for (const btn of this.bitButtons) {
        const bit = Number(btn.dataset.bit);
        const punched = machine.card.bits[bit];
        btn.classList.toggle("punched", punched);
        const bitEl = btn.querySelector(".cell-bit");
        if (bitEl) bitEl.textContent = punched ? "1 (HOLE)" : "0";
      }
      this.opButtons.add.classList.toggle("punched", machine.card.addOp);
      this.opButtons.add.querySelector(".cell-bit").textContent = machine.card.addOp ? "1 (ON)" : "0 (OFF)";
      this.opButtons.loop.classList.toggle("punched", machine.card.loopOp);
      this.opButtons.loop.querySelector(".cell-bit").textContent = machine.card.loopOp ? "1 (ON)" : "0 (OFF)";
      const opsText = machine.card.addOp && machine.card.loopOp ? `${stage.addPinLabel} + LOOP` : machine.card.addOp ? `${stage.addPinLabel} ONCE` : "IDLE";
      this.opsStatusPill.textContent = opsText;
      this.btnLoadCard.textContent = machine.card.loaded ? "Loaded \u2713" : "Load Card";
      this.btnCrank.textContent = this.isTouchDevice ? "Tap to Crank" : "Crank [Space]";
      this.btnCrank.disabled = !machine.card.loaded || machine.isCranking || machine.rip.active || machine.stageComplete;
      this.stepBanner.classList.remove("urgent");
      if (machine.rip.active) {
        this.stepBanner.classList.add("urgent");
        this.stepTag.textContent = "RIP ALERT!";
        this.stepText.textContent = this.isTouchDevice ? "Paper loop tore! Swipe across the red tear line on the paper strip to stitch it." : "Paper loop tore! Drag across the red tear line on the paper strip to stitch it.";
      } else if (machine.stageComplete) {
        this.stepTag.textContent = "CERTIFIED";
        this.stepText.textContent = "Flawless calculation! Gold wax seal applied.";
      } else if (!machine.card.loaded) {
        this.stepTag.textContent = "STEP 1";
        this.stepText.textContent = stage.punchHint;
      } else {
        const remaining = stage.targets.length - machine.cycle;
        this.stepTag.textContent = "STEP 2";
        this.stepText.textContent = this.isTouchDevice ? `Drag the brass crank or tap "Tap to Crank" (${remaining} cycle${remaining === 1 ? "" : "s"} left).` : `Drag the brass crank or press Space / Crank (${remaining} cycle${remaining === 1 ? "" : "s"} left).`;
      }
      this.tableProgressLbl.textContent = `${machine.outputs.length} / ${stage.targets.length}`;
      this.targetTableBody.innerHTML = "";
      for (let i = 0; i < stage.targets.length; i++) {
        const tr = document.createElement("tr");
        const targetVal = stage.targets[i];
        const hasOut = i < machine.outputs.length;
        const outVal = hasOut ? machine.outputs[i] : null;
        const matched = hasOut && outVal === targetVal;
        if (hasOut) {
          tr.className = matched ? "row-done" : "row-error";
        } else if (i === machine.outputs.length) {
          tr.className = "row-active";
        }
        tr.innerHTML = `
        <td>n=${i + 1}</td>
        <td>${targetVal}</td>
        <td>${hasOut ? outVal : "\u2014"}</td>
        <td>${hasOut ? matched ? "\u2713" : "\u2717" : "\u2022"}</td>
      `;
        this.targetTableBody.appendChild(tr);
      }
    }
    showConcept(entry) {
      this.conceptKicker.textContent = entry.kicker;
      this.conceptTitle.textContent = entry.title;
      this.conceptBody.textContent = entry.body;
      this.conceptTakeaway.textContent = entry.takeaway;
      this.conceptModal.classList.remove("hidden");
    }
    closeConcept() {
      this.conceptModal.classList.add("hidden");
      this.bus.emit("ui:concept-closed");
    }
    isConceptOpen() {
      return !this.conceptModal.classList.contains("hidden");
    }
    openGlossary() {
      this.glossaryModal.classList.remove("hidden");
    }
    closeGlossary() {
      this.glossaryModal.classList.add("hidden");
    }
    showCertificate(stage, machine, hasNextStage) {
      this.certTitle.textContent = `${stage.shortName} Certified!`;
      this.certBody.textContent = stage.certSummary;
      this.certStatRows.textContent = `${stage.targets.length}/${stage.targets.length}`;
      this.certStatCarries.textContent = String(machine.carriesTriggered);
      this.certStatMends.textContent = String(machine.tearsMended);
      this.btnCertNext.textContent = hasNextStage ? "Next Stage" : "Play Again (Stage 1)";
      this.certModal.classList.remove("hidden");
    }
    hideCertificate() {
      this.certModal.classList.add("hidden");
    }
    isCertificateOpen() {
      return !this.certModal.classList.contains("hidden");
    }
    populateGlossary() {
      this.glossaryList.innerHTML = "";
      for (const entry of Object.values(CONCEPTS)) {
        const div = document.createElement("div");
        div.className = "glossary-item";
        div.innerHTML = `<h4>${entry.title}</h4><p>${entry.body}</p>`;
        this.glossaryList.appendChild(div);
      }
    }
  };

  // src/main.ts
  var SAVE_KEY = "clockwork_loom_save_v1";
  var ClockworkLoomApp = class {
    bus = new eventemitter3_default();
    audio = new WorkshopAudio();
    ui = new WorkshopUI(this.bus);
    scene;
    phaserGame;
    screen = "title";
    score = 0;
    lives = 3;
    paused = false;
    seenConcepts = /* @__PURE__ */ new Set();
    highestStage = 0;
    bestScore = 0;
    machine = this.createInitialMachineState(0);
    async boot() {
      await document.fonts?.ready?.catch(() => void 0);
      void this.audio.preload();
      const saved = await loadState(SAVE_KEY, {
        highestStage: 0,
        bestScore: 0,
        seenConcepts: []
      });
      this.highestStage = saved.highestStage ?? 0;
      this.bestScore = saved.bestScore ?? 0;
      for (const id of saved.seenConcepts ?? []) {
        this.seenConcepts.add(id);
      }
      this.scene = new WorkshopScene();
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#e6d6b8",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          mipmapFilter: "LINEAR_MIPMAP_LINEAR",
          antialias: true
        },
        scene: [this.scene]
      });
      this.phaserGame.scene.start("WorkshopScene", {
        bus: this.bus,
        audio: this.audio
      });
      this.bindEvents();
      this.registerWindowHandle();
    }
    createInitialMachineState(stageIndex) {
      const stage = STAGES[stageIndex];
      return {
        stageIndex,
        valueY: stage.initialY,
        valueD1: stage.initialD1,
        cycle: 0,
        outputs: [],
        carriesTriggered: 0,
        tearsMended: 0,
        missteps: 0,
        isCranking: false,
        stageComplete: false,
        card: {
          bits: [false, false, false, false],
          addOp: false,
          loopOp: false,
          loaded: false
        },
        rip: {
          active: false,
          progress: 0,
          timeRemaining: 0,
          maxTime: 10,
          mendedCount: 0
        }
      };
    }
    bindEvents() {
      this.bus.on("scene:ready", () => {
        this.syncAll();
      });
      this.bus.on("ui:start", () => {
        if (this.screen !== "title") return;
        this.audio.unlockAndStartBgm();
        this.screen = "playing";
        this.ui.showGameplay();
        this.ui.updateMuteButton(this.audio.isMuted());
        this.scene.setPlayingActive(true);
        this.startStage(0, true);
      });
      this.bus.on("ui:toggle-bit", (bit) => {
        if (this.screen !== "playing" || this.machine.stageComplete) return;
        this.audio.unlockAndStartBgm();
        this.machine.card.bits[bit] = !this.machine.card.bits[bit];
        this.machine.card.loaded = false;
        this.audio.playPunch();
        this.syncAll();
      });
      this.bus.on("ui:toggle-op", (op) => {
        if (this.screen !== "playing" || this.machine.stageComplete) return;
        this.audio.unlockAndStartBgm();
        if (op === "add") this.machine.card.addOp = !this.machine.card.addOp;
        if (op === "loop") this.machine.card.loopOp = !this.machine.card.loopOp;
        this.machine.card.loaded = false;
        this.audio.playPunch();
        this.syncAll();
      });
      this.bus.on("ui:load-card", () => this.handleLoadCard());
      this.bus.on("ui:crank", () => this.handleCrank());
      this.bus.on("machine:request-crank", () => this.handleCrank());
      this.bus.on("ui:reset", () => this.startStage(this.machine.stageIndex, false));
      this.bus.on("ui:next-stage", () => {
        const next = (this.machine.stageIndex + 1) % STAGES.length;
        this.startStage(next, true);
      });
      this.bus.on("ui:toggle-mute", () => {
        const muted = this.audio.toggleMute();
        this.ui.updateMuteButton(muted);
      });
      this.bus.on("rip:stitch", (amount) => {
        if (!this.machine.rip.active) return;
        this.machine.rip.progress = Math.min(1, this.machine.rip.progress + amount);
        this.audio.playStitch();
        if (this.machine.rip.progress >= 1) {
          this.machine.rip.active = false;
          this.machine.rip.mendedCount++;
          this.machine.tearsMended++;
          this.score += 50;
          this.audio.playCarryPin();
        }
        this.syncAll();
      });
      window.addEventListener("keydown", (e) => {
        if (e.code === "Space" || e.code === "Enter") {
          if (this.ui.isConceptOpen()) {
            e.preventDefault();
            this.ui.closeConcept();
            return;
          }
          if (this.screen === "playing" && e.code === "Space") {
            e.preventDefault();
            this.handleCrank();
          }
        }
      });
      this.phaserGame.events.on("step", (_time, delta) => {
        this.tickRipTimer(delta / 1e3);
      });
    }
    startStage(stageIndex, showIntroLesson) {
      this.machine = this.createInitialMachineState(stageIndex);
      this.scene.hideSeal();
      this.ui.hideCertificate();
      this.syncAll();
      const stage = STAGES[stageIndex];
      if (showIntroLesson) {
        this.maybeShowConcept(stage.introConcept);
      }
    }
    getCardOperand() {
      const b = this.machine.card.bits;
      return (b[0] ? 1 : 0) + (b[1] ? 2 : 0) + (b[2] ? 4 : 0) + (b[3] ? 8 : 0);
    }
    handleLoadCard() {
      if (this.screen !== "playing" || this.machine.stageComplete) return;
      this.audio.unlockAndStartBgm();
      const opVal = this.getCardOperand();
      if (!this.machine.card.addOp || opVal === 0) {
        this.audio.playError();
        return;
      }
      this.machine.card.loaded = true;
      this.audio.playCardLoad();
      this.syncAll();
      if (this.machine.stageIndex === 0) {
        this.maybeShowConcept("stepped_gears");
      }
    }
    handleCrank() {
      if (this.screen !== "playing" || this.paused) return;
      if (!this.machine.card.loaded || this.machine.isCranking || this.machine.rip.active || this.machine.stageComplete) {
        this.audio.playError();
        return;
      }
      this.audio.unlockAndStartBgm();
      const stage = STAGES[this.machine.stageIndex];
      const operand = this.getCardOperand();
      const prevY = this.machine.valueY;
      let deltaY = operand;
      if (stage.useDiffRegister) {
        deltaY = this.machine.valueD1;
        this.machine.valueD1 += operand;
      }
      const nextY = (prevY + deltaY) % 1e3;
      const prevUnits = prevY % 10;
      const prevTens = Math.floor(prevY / 10) % 10;
      const unitsCarried = prevUnits + deltaY % 10 >= 10 || Math.floor(nextY / 10) !== Math.floor(prevY / 10);
      const tensCarried = Math.floor(nextY / 100) !== Math.floor(prevY / 100) || prevTens + Math.floor(deltaY / 10) >= 10;
      if (unitsCarried) this.machine.carriesTriggered++;
      if (tensCarried) this.machine.carriesTriggered++;
      this.machine.valueY = nextY;
      this.machine.cycle++;
      this.machine.outputs.push(nextY);
      this.machine.isCranking = true;
      const targetIndex = this.machine.outputs.length - 1;
      const expected = stage.targets[targetIndex];
      if (nextY === expected) {
        this.score += 25 + (unitsCarried ? 15 : 0);
      } else {
        this.machine.missteps++;
        this.audio.playError();
      }
      if (!this.machine.card.loopOp) {
        this.machine.card.loaded = false;
      }
      this.scene.playCrankAnimation(unitsCarried, tensCarried);
      this.syncAll();
      window.setTimeout(() => {
        this.finishCrankCycle(unitsCarried, stage);
      }, 540);
    }
    finishCrankCycle(unitsCarried, stage) {
      this.machine.isCranking = false;
      if (unitsCarried) {
        this.maybeShowConcept("carry_pin");
      }
      if (this.machine.outputs.length >= stage.targets.length) {
        const allMatch = stage.targets.every((val, idx) => this.machine.outputs[idx] === val);
        if (allMatch) {
          this.machine.stageComplete = true;
          this.score += 100;
          this.highestStage = Math.max(this.highestStage, this.machine.stageIndex + 1);
          this.bestScore = Math.max(this.bestScore, this.score);
          this.persistSave();
          this.audio.playSealStamp();
          this.scene.playSealAnimation();
          this.syncAll();
          window.setTimeout(() => {
            this.ui.showCertificate(stage, this.machine, this.machine.stageIndex + 1 < STAGES.length);
          }, 680);
          return;
        } else {
          this.audio.playError();
          this.syncAll();
          return;
        }
      }
      if (stage.ripOnCycle !== null && this.machine.cycle === stage.ripOnCycle && this.machine.rip.mendedCount === 0) {
        this.machine.rip.active = true;
        this.machine.rip.progress = 0;
        this.machine.rip.timeRemaining = this.machine.rip.maxTime;
        this.audio.playRip();
        this.maybeShowConcept("paper_mending");
      }
      this.syncAll();
    }
    tickRipTimer(dt) {
      if (this.screen !== "playing" || this.paused || !this.machine.rip.active || this.ui.isConceptOpen()) {
        return;
      }
      this.machine.rip.timeRemaining = Math.max(0, this.machine.rip.timeRemaining - dt);
      if (this.machine.rip.timeRemaining <= 0) {
        this.machine.rip.active = false;
        this.machine.rip.mendedCount++;
        this.machine.missteps++;
        this.score = Math.max(0, this.score - 15);
        this.audio.playError();
        this.syncAll();
      }
    }
    maybeShowConcept(id) {
      if (this.seenConcepts.has(id)) return;
      this.seenConcepts.add(id);
      this.persistSave();
      this.ui.showConcept(CONCEPTS[id]);
    }
    persistSave() {
      void saveState(SAVE_KEY, {
        highestStage: this.highestStage,
        bestScore: this.bestScore,
        seenConcepts: Array.from(this.seenConcepts)
      });
    }
    syncAll() {
      const stage = STAGES[this.machine.stageIndex];
      this.ui.render(this.machine, stage, this.score);
      this.scene?.syncState(this.machine, stage);
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return {
            screen: self.screen,
            score: self.score,
            lives: self.lives,
            stageIndex: self.machine.stageIndex,
            valueY: self.machine.valueY,
            valueD1: self.machine.valueD1,
            cycle: self.machine.cycle,
            cardLoaded: self.machine.card.loaded,
            ripActive: self.machine.rip.active,
            stageComplete: self.machine.stageComplete,
            player: { x: 0, y: 0 }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.tickRipTimer(dt);
            self.scene?.stepSimulation(dt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        loadRecommendedCard() {
          const stage = STAGES[self.machine.stageIndex];
          const v = stage.expectedOperand;
          self.machine.card.bits = [
            Boolean(v & 1),
            Boolean(v & 2),
            Boolean(v & 4),
            Boolean(v & 8)
          ];
          self.machine.card.addOp = true;
          self.machine.card.loopOp = true;
          self.handleLoadCard();
        },
        crankOnce() {
          self.handleCrank();
        },
        mendRip() {
          if (self.machine.rip.active) {
            self.bus.emit("rip:stitch", 1);
          }
        }
      };
    }
  };
  var app = new ClockworkLoomApp();
  void app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXpWakJKRi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2RhdGEvc3RhZ2VzLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvV29ya3Nob3BTY2VuZS50cyIsICIuLi9zcmMvdWkvV29ya3Nob3BVSS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDb25jZXB0SWQsIEdhbWVTY3JlZW4sIE1hY2hpbmVTdGF0ZSwgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IENPTkNFUFRTLCBTVEFHRVMgfSBmcm9tICcuL2RhdGEvc3RhZ2VzJztcbmltcG9ydCB7IFdvcmtzaG9wQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFdvcmtzaG9wU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9Xb3Jrc2hvcFNjZW5lJztcbmltcG9ydCB7IFdvcmtzaG9wVUkgfSBmcm9tICcuL3VpL1dvcmtzaG9wVUknO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdjbG9ja3dvcmtfbG9vbV9zYXZlX3YxJztcblxuY2xhc3MgQ2xvY2t3b3JrTG9vbUFwcCB7XG4gIHByaXZhdGUgYnVzID0gbmV3IEV2ZW50RW1pdHRlcigpO1xuICBwcml2YXRlIGF1ZGlvID0gbmV3IFdvcmtzaG9wQXVkaW8oKTtcbiAgcHJpdmF0ZSB1aSA9IG5ldyBXb3Jrc2hvcFVJKHRoaXMuYnVzKTtcbiAgcHJpdmF0ZSBzY2VuZSE6IFdvcmtzaG9wU2NlbmU7XG4gIHByaXZhdGUgcGhhc2VyR2FtZSE6IFBoYXNlci5HYW1lO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSAzO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNlZW5Db25jZXB0cyA9IG5ldyBTZXQ8Q29uY2VwdElkPigpO1xuICBwcml2YXRlIGhpZ2hlc3RTdGFnZSA9IDA7XG4gIHByaXZhdGUgYmVzdFNjb3JlID0gMDtcblxuICBwcml2YXRlIG1hY2hpbmU6IE1hY2hpbmVTdGF0ZSA9IHRoaXMuY3JlYXRlSW5pdGlhbE1hY2hpbmVTdGF0ZSgwKTtcblxuICBwdWJsaWMgYXN5bmMgYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cz8ucmVhZHk/LmNhdGNoKCgpID0+IHVuZGVmaW5lZCk7XG4gICAgdm9pZCB0aGlzLmF1ZGlvLnByZWxvYWQoKTtcblxuICAgIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVEYXRhPihTQVZFX0tFWSwge1xuICAgICAgaGlnaGVzdFN0YWdlOiAwLFxuICAgICAgYmVzdFNjb3JlOiAwLFxuICAgICAgc2VlbkNvbmNlcHRzOiBbXVxuICAgIH0pO1xuICAgIHRoaXMuaGlnaGVzdFN0YWdlID0gc2F2ZWQuaGlnaGVzdFN0YWdlID8/IDA7XG4gICAgdGhpcy5iZXN0U2NvcmUgPSBzYXZlZC5iZXN0U2NvcmUgPz8gMDtcbiAgICBmb3IgKGNvbnN0IGlkIG9mIHNhdmVkLnNlZW5Db25jZXB0cyA/PyBbXSkge1xuICAgICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKGlkKTtcbiAgICB9XG5cbiAgICB0aGlzLnNjZW5lID0gbmV3IFdvcmtzaG9wU2NlbmUoKTtcbiAgICB0aGlzLnBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyNlNmQ2YjgnLFxuICAgICAgc2NhbGU6IHtcbiAgICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUlxuICAgICAgfSxcbiAgICAgIHJlbmRlcjoge1xuICAgICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICAgIGFudGlhbGlhczogdHJ1ZVxuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbdGhpcy5zY2VuZV1cbiAgICB9KTtcblxuICAgIHRoaXMucGhhc2VyR2FtZS5zY2VuZS5zdGFydCgnV29ya3Nob3BTY2VuZScsIHtcbiAgICAgIGJ1czogdGhpcy5idXMsXG4gICAgICBhdWRpbzogdGhpcy5hdWRpb1xuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVJbml0aWFsTWFjaGluZVN0YXRlKHN0YWdlSW5kZXg6IG51bWJlcik6IE1hY2hpbmVTdGF0ZSB7XG4gICAgY29uc3Qgc3RhZ2UgPSBTVEFHRVNbc3RhZ2VJbmRleF07XG4gICAgcmV0dXJuIHtcbiAgICAgIHN0YWdlSW5kZXgsXG4gICAgICB2YWx1ZVk6IHN0YWdlLmluaXRpYWxZLFxuICAgICAgdmFsdWVEMTogc3RhZ2UuaW5pdGlhbEQxLFxuICAgICAgY3ljbGU6IDAsXG4gICAgICBvdXRwdXRzOiBbXSxcbiAgICAgIGNhcnJpZXNUcmlnZ2VyZWQ6IDAsXG4gICAgICB0ZWFyc01lbmRlZDogMCxcbiAgICAgIG1pc3N0ZXBzOiAwLFxuICAgICAgaXNDcmFua2luZzogZmFsc2UsXG4gICAgICBzdGFnZUNvbXBsZXRlOiBmYWxzZSxcbiAgICAgIGNhcmQ6IHtcbiAgICAgICAgYml0czogW2ZhbHNlLCBmYWxzZSwgZmFsc2UsIGZhbHNlXSxcbiAgICAgICAgYWRkT3A6IGZhbHNlLFxuICAgICAgICBsb29wT3A6IGZhbHNlLFxuICAgICAgICBsb2FkZWQ6IGZhbHNlXG4gICAgICB9LFxuICAgICAgcmlwOiB7XG4gICAgICAgIGFjdGl2ZTogZmFsc2UsXG4gICAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgICB0aW1lUmVtYWluaW5nOiAwLFxuICAgICAgICBtYXhUaW1lOiAxMCxcbiAgICAgICAgbWVuZGVkQ291bnQ6IDBcbiAgICAgIH1cbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnVzLm9uKCdzY2VuZTpyZWFkeScsICgpID0+IHtcbiAgICAgIHRoaXMuc3luY0FsbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idXMub24oJ3VpOnN0YXJ0JywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAndGl0bGUnKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIHRoaXMudWkuc2hvd0dhbWVwbGF5KCk7XG4gICAgICB0aGlzLnVpLnVwZGF0ZU11dGVCdXR0b24odGhpcy5hdWRpby5pc011dGVkKCkpO1xuICAgICAgdGhpcy5zY2VuZS5zZXRQbGF5aW5nQWN0aXZlKHRydWUpO1xuICAgICAgdGhpcy5zdGFydFN0YWdlKDAsIHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idXMub24oJ3VpOnRvZ2dsZS1iaXQnLCAoYml0OiBudW1iZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubWFjaGluZS5zdGFnZUNvbXBsZXRlKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLm1hY2hpbmUuY2FyZC5iaXRzW2JpdF0gPSAhdGhpcy5tYWNoaW5lLmNhcmQuYml0c1tiaXRdO1xuICAgICAgdGhpcy5tYWNoaW5lLmNhcmQubG9hZGVkID0gZmFsc2U7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlQdW5jaCgpO1xuICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ1cy5vbigndWk6dG9nZ2xlLW9wJywgKG9wOiAnYWRkJyB8ICdsb29wJykgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5tYWNoaW5lLnN0YWdlQ29tcGxldGUpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGlmIChvcCA9PT0gJ2FkZCcpIHRoaXMubWFjaGluZS5jYXJkLmFkZE9wID0gIXRoaXMubWFjaGluZS5jYXJkLmFkZE9wO1xuICAgICAgaWYgKG9wID09PSAnbG9vcCcpIHRoaXMubWFjaGluZS5jYXJkLmxvb3BPcCA9ICF0aGlzLm1hY2hpbmUuY2FyZC5sb29wT3A7XG4gICAgICB0aGlzLm1hY2hpbmUuY2FyZC5sb2FkZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVB1bmNoKCk7XG4gICAgICB0aGlzLnN5bmNBbGwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnVzLm9uKCd1aTpsb2FkLWNhcmQnLCAoKSA9PiB0aGlzLmhhbmRsZUxvYWRDYXJkKCkpO1xuICAgIHRoaXMuYnVzLm9uKCd1aTpjcmFuaycsICgpID0+IHRoaXMuaGFuZGxlQ3JhbmsoKSk7XG4gICAgdGhpcy5idXMub24oJ21hY2hpbmU6cmVxdWVzdC1jcmFuaycsICgpID0+IHRoaXMuaGFuZGxlQ3JhbmsoKSk7XG4gICAgdGhpcy5idXMub24oJ3VpOnJlc2V0JywgKCkgPT4gdGhpcy5zdGFydFN0YWdlKHRoaXMubWFjaGluZS5zdGFnZUluZGV4LCBmYWxzZSkpO1xuICAgIHRoaXMuYnVzLm9uKCd1aTpuZXh0LXN0YWdlJywgKCkgPT4ge1xuICAgICAgY29uc3QgbmV4dCA9ICh0aGlzLm1hY2hpbmUuc3RhZ2VJbmRleCArIDEpICUgU1RBR0VTLmxlbmd0aDtcbiAgICAgIHRoaXMuc3RhcnRTdGFnZShuZXh0LCB0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnVzLm9uKCd1aTp0b2dnbGUtbXV0ZScsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVpLnVwZGF0ZU11dGVCdXR0b24obXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idXMub24oJ3JpcDpzdGl0Y2gnLCAoYW1vdW50OiBudW1iZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5tYWNoaW5lLnJpcC5hY3RpdmUpIHJldHVybjtcbiAgICAgIHRoaXMubWFjaGluZS5yaXAucHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCB0aGlzLm1hY2hpbmUucmlwLnByb2dyZXNzICsgYW1vdW50KTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVN0aXRjaCgpO1xuICAgICAgaWYgKHRoaXMubWFjaGluZS5yaXAucHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICB0aGlzLm1hY2hpbmUucmlwLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICB0aGlzLm1hY2hpbmUucmlwLm1lbmRlZENvdW50Kys7XG4gICAgICAgIHRoaXMubWFjaGluZS50ZWFyc01lbmRlZCsrO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDUwO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDYXJyeVBpbigpO1xuICAgICAgfVxuICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ0VudGVyJykge1xuICAgICAgICBpZiAodGhpcy51aS5pc0NvbmNlcHRPcGVuKCkpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy51aS5jbG9zZUNvbmNlcHQoKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuaGFuZGxlQ3JhbmsoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gUmlwIGNvdW50ZG93biB0aWNrIGRyaXZlbiBieSBQaGFzZXIgdXBkYXRlIGxvb3BcbiAgICB0aGlzLnBoYXNlckdhbWUuZXZlbnRzLm9uKCdzdGVwJywgKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpID0+IHtcbiAgICAgIHRoaXMudGlja1JpcFRpbWVyKGRlbHRhIC8gMTAwMCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0U3RhZ2Uoc3RhZ2VJbmRleDogbnVtYmVyLCBzaG93SW50cm9MZXNzb246IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm1hY2hpbmUgPSB0aGlzLmNyZWF0ZUluaXRpYWxNYWNoaW5lU3RhdGUoc3RhZ2VJbmRleCk7XG4gICAgdGhpcy5zY2VuZS5oaWRlU2VhbCgpO1xuICAgIHRoaXMudWkuaGlkZUNlcnRpZmljYXRlKCk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG5cbiAgICBjb25zdCBzdGFnZSA9IFNUQUdFU1tzdGFnZUluZGV4XTtcbiAgICBpZiAoc2hvd0ludHJvTGVzc29uKSB7XG4gICAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoc3RhZ2UuaW50cm9Db25jZXB0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldENhcmRPcGVyYW5kKCk6IG51bWJlciB7XG4gICAgY29uc3QgYiA9IHRoaXMubWFjaGluZS5jYXJkLmJpdHM7XG4gICAgcmV0dXJuIChiWzBdID8gMSA6IDApICsgKGJbMV0gPyAyIDogMCkgKyAoYlsyXSA/IDQgOiAwKSArIChiWzNdID8gOCA6IDApO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVMb2FkQ2FyZCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLm1hY2hpbmUuc3RhZ2VDb21wbGV0ZSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGNvbnN0IG9wVmFsID0gdGhpcy5nZXRDYXJkT3BlcmFuZCgpO1xuICAgIGlmICghdGhpcy5tYWNoaW5lLmNhcmQuYWRkT3AgfHwgb3BWYWwgPT09IDApIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUVycm9yKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5tYWNoaW5lLmNhcmQubG9hZGVkID0gdHJ1ZTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDYXJkTG9hZCgpO1xuICAgIHRoaXMuc3luY0FsbCgpO1xuXG4gICAgaWYgKHRoaXMubWFjaGluZS5zdGFnZUluZGV4ID09PSAwKSB7XG4gICAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ3N0ZXBwZWRfZ2VhcnMnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNyYW5rKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLm1hY2hpbmUuY2FyZC5sb2FkZWQgfHwgdGhpcy5tYWNoaW5lLmlzQ3JhbmtpbmcgfHwgdGhpcy5tYWNoaW5lLnJpcC5hY3RpdmUgfHwgdGhpcy5tYWNoaW5lLnN0YWdlQ29tcGxldGUpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUVycm9yKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGNvbnN0IHN0YWdlID0gU1RBR0VTW3RoaXMubWFjaGluZS5zdGFnZUluZGV4XTtcbiAgICBjb25zdCBvcGVyYW5kID0gdGhpcy5nZXRDYXJkT3BlcmFuZCgpO1xuXG4gICAgY29uc3QgcHJldlkgPSB0aGlzLm1hY2hpbmUudmFsdWVZO1xuICAgIGxldCBkZWx0YVkgPSBvcGVyYW5kO1xuICAgIGlmIChzdGFnZS51c2VEaWZmUmVnaXN0ZXIpIHtcbiAgICAgIGRlbHRhWSA9IHRoaXMubWFjaGluZS52YWx1ZUQxO1xuICAgICAgdGhpcy5tYWNoaW5lLnZhbHVlRDEgKz0gb3BlcmFuZDtcbiAgICB9XG5cbiAgICBjb25zdCBuZXh0WSA9IChwcmV2WSArIGRlbHRhWSkgJSAxMDAwO1xuICAgIGNvbnN0IHByZXZVbml0cyA9IHByZXZZICUgMTA7XG4gICAgY29uc3QgcHJldlRlbnMgPSBNYXRoLmZsb29yKHByZXZZIC8gMTApICUgMTA7XG4gICAgY29uc3QgdW5pdHNDYXJyaWVkID0gcHJldlVuaXRzICsgKGRlbHRhWSAlIDEwKSA+PSAxMCB8fCBNYXRoLmZsb29yKG5leHRZIC8gMTApICE9PSBNYXRoLmZsb29yKHByZXZZIC8gMTApO1xuICAgIGNvbnN0IHRlbnNDYXJyaWVkID0gTWF0aC5mbG9vcihuZXh0WSAvIDEwMCkgIT09IE1hdGguZmxvb3IocHJldlkgLyAxMDApIHx8IChwcmV2VGVucyArIE1hdGguZmxvb3IoZGVsdGFZIC8gMTApID49IDEwKTtcblxuICAgIGlmICh1bml0c0NhcnJpZWQpIHRoaXMubWFjaGluZS5jYXJyaWVzVHJpZ2dlcmVkKys7XG4gICAgaWYgKHRlbnNDYXJyaWVkKSB0aGlzLm1hY2hpbmUuY2Fycmllc1RyaWdnZXJlZCsrO1xuXG4gICAgdGhpcy5tYWNoaW5lLnZhbHVlWSA9IG5leHRZO1xuICAgIHRoaXMubWFjaGluZS5jeWNsZSsrO1xuICAgIHRoaXMubWFjaGluZS5vdXRwdXRzLnB1c2gobmV4dFkpO1xuICAgIHRoaXMubWFjaGluZS5pc0NyYW5raW5nID0gdHJ1ZTtcblxuICAgIGNvbnN0IHRhcmdldEluZGV4ID0gdGhpcy5tYWNoaW5lLm91dHB1dHMubGVuZ3RoIC0gMTtcbiAgICBjb25zdCBleHBlY3RlZCA9IHN0YWdlLnRhcmdldHNbdGFyZ2V0SW5kZXhdO1xuICAgIGlmIChuZXh0WSA9PT0gZXhwZWN0ZWQpIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMjUgKyAodW5pdHNDYXJyaWVkID8gMTUgOiAwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5tYWNoaW5lLm1pc3N0ZXBzKys7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlFcnJvcigpO1xuICAgIH1cblxuICAgIC8vIElmIExPT1AgcGluIGlzIG5vdCBwdW5jaGVkLCB1bmxvYWQgY2FyZCBhZnRlciBzaW5nbGUgY3ljbGVcbiAgICBpZiAoIXRoaXMubWFjaGluZS5jYXJkLmxvb3BPcCkge1xuICAgICAgdGhpcy5tYWNoaW5lLmNhcmQubG9hZGVkID0gZmFsc2U7XG4gICAgfVxuXG4gICAgdGhpcy5zY2VuZS5wbGF5Q3JhbmtBbmltYXRpb24odW5pdHNDYXJyaWVkLCB0ZW5zQ2FycmllZCk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG5cbiAgICAvLyBSZWxlYXNlIGNyYW5rIGxvY2sgYWZ0ZXIgYW5pbWF0aW9uXG4gICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5maW5pc2hDcmFua0N5Y2xlKHVuaXRzQ2FycmllZCwgc3RhZ2UpO1xuICAgIH0sIDU0MCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaENyYW5rQ3ljbGUodW5pdHNDYXJyaWVkOiBib29sZWFuLCBzdGFnZTogKHR5cGVvZiBTVEFHRVMpW251bWJlcl0pOiB2b2lkIHtcbiAgICB0aGlzLm1hY2hpbmUuaXNDcmFua2luZyA9IGZhbHNlO1xuXG4gICAgLy8gVHJpZ2dlciBjYXJyeS1waW4gZWR1Y2F0aW9uYWwgcG9wdXAgb24gdmVyeSBmaXJzdCBjYXJyeVxuICAgIGlmICh1bml0c0NhcnJpZWQpIHtcbiAgICAgIHRoaXMubWF5YmVTaG93Q29uY2VwdCgnY2FycnlfcGluJyk7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgaWYgc3RhZ2UgdGFibGUgaXMgY29tcGxldGVcbiAgICBpZiAodGhpcy5tYWNoaW5lLm91dHB1dHMubGVuZ3RoID49IHN0YWdlLnRhcmdldHMubGVuZ3RoKSB7XG4gICAgICBjb25zdCBhbGxNYXRjaCA9IHN0YWdlLnRhcmdldHMuZXZlcnkoKHZhbCwgaWR4KSA9PiB0aGlzLm1hY2hpbmUub3V0cHV0c1tpZHhdID09PSB2YWwpO1xuICAgICAgaWYgKGFsbE1hdGNoKSB7XG4gICAgICAgIHRoaXMubWFjaGluZS5zdGFnZUNvbXBsZXRlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5zY29yZSArPSAxMDA7XG4gICAgICAgIHRoaXMuaGlnaGVzdFN0YWdlID0gTWF0aC5tYXgodGhpcy5oaWdoZXN0U3RhZ2UsIHRoaXMubWFjaGluZS5zdGFnZUluZGV4ICsgMSk7XG4gICAgICAgIHRoaXMuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG5cbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2VhbFN0YW1wKCk7XG4gICAgICAgIHRoaXMuc2NlbmUucGxheVNlYWxBbmltYXRpb24oKTtcbiAgICAgICAgdGhpcy5zeW5jQWxsKCk7XG5cbiAgICAgICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgIHRoaXMudWkuc2hvd0NlcnRpZmljYXRlKHN0YWdlLCB0aGlzLm1hY2hpbmUsIHRoaXMubWFjaGluZS5zdGFnZUluZGV4ICsgMSA8IFNUQUdFUy5sZW5ndGgpO1xuICAgICAgICB9LCA2ODApO1xuICAgICAgICByZXR1cm47XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBNaXNtYXRjaDogYWxsb3cgYXBwcmVudGljZSB0byByZXNldCBhbmQgcmUtcHVuY2hcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5RXJyb3IoKTtcbiAgICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBUcmlnZ2VyIG1pZC1ydW4gcGFwZXIgcmlwIG9uIHNjaGVkdWxlZCBjeWNsZVxuICAgIGlmIChzdGFnZS5yaXBPbkN5Y2xlICE9PSBudWxsICYmIHRoaXMubWFjaGluZS5jeWNsZSA9PT0gc3RhZ2UucmlwT25DeWNsZSAmJiB0aGlzLm1hY2hpbmUucmlwLm1lbmRlZENvdW50ID09PSAwKSB7XG4gICAgICB0aGlzLm1hY2hpbmUucmlwLmFjdGl2ZSA9IHRydWU7XG4gICAgICB0aGlzLm1hY2hpbmUucmlwLnByb2dyZXNzID0gMDtcbiAgICAgIHRoaXMubWFjaGluZS5yaXAudGltZVJlbWFpbmluZyA9IHRoaXMubWFjaGluZS5yaXAubWF4VGltZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVJpcCgpO1xuICAgICAgdGhpcy5tYXliZVNob3dDb25jZXB0KCdwYXBlcl9tZW5kaW5nJyk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gIH1cblxuICBwcml2YXRlIHRpY2tSaXBUaW1lcihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQgfHwgIXRoaXMubWFjaGluZS5yaXAuYWN0aXZlIHx8IHRoaXMudWkuaXNDb25jZXB0T3BlbigpKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMubWFjaGluZS5yaXAudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMubWFjaGluZS5yaXAudGltZVJlbWFpbmluZyAtIGR0KTtcbiAgICBpZiAodGhpcy5tYWNoaW5lLnJpcC50aW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgIC8vIEF1dG8tcGF0Y2ggd2l0aCBzbWFsbCBzY29yZSBwZW5hbHR5IHNvIHN0dWRlbnRzIG5ldmVyIHNvZnQtbG9ja1xuICAgICAgdGhpcy5tYWNoaW5lLnJpcC5hY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMubWFjaGluZS5yaXAubWVuZGVkQ291bnQrKztcbiAgICAgIHRoaXMubWFjaGluZS5taXNzdGVwcysrO1xuICAgICAgdGhpcy5zY29yZSA9IE1hdGgubWF4KDAsIHRoaXMuc2NvcmUgLSAxNSk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlFcnJvcigpO1xuICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBtYXliZVNob3dDb25jZXB0KGlkOiBDb25jZXB0SWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zZWVuQ29uY2VwdHMuaGFzKGlkKSkgcmV0dXJuO1xuICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZChpZCk7XG4gICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgIHRoaXMudWkuc2hvd0NvbmNlcHQoQ09OQ0VQVFNbaWRdKTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFNhdmUoKTogdm9pZCB7XG4gICAgdm9pZCBzYXZlU3RhdGU8U2F2ZURhdGE+KFNBVkVfS0VZLCB7XG4gICAgICBoaWdoZXN0U3RhZ2U6IHRoaXMuaGlnaGVzdFN0YWdlLFxuICAgICAgYmVzdFNjb3JlOiB0aGlzLmJlc3RTY29yZSxcbiAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuZnJvbSh0aGlzLnNlZW5Db25jZXB0cylcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0FsbCgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFnZSA9IFNUQUdFU1t0aGlzLm1hY2hpbmUuc3RhZ2VJbmRleF07XG4gICAgdGhpcy51aS5yZW5kZXIodGhpcy5tYWNoaW5lLCBzdGFnZSwgdGhpcy5zY29yZSk7XG4gICAgdGhpcy5zY2VuZT8uc3luY1N0YXRlKHRoaXMubWFjaGluZSwgc3RhZ2UpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBzY3JlZW46IHNlbGYuc2NyZWVuLFxuICAgICAgICAgIHNjb3JlOiBzZWxmLnNjb3JlLFxuICAgICAgICAgIGxpdmVzOiBzZWxmLmxpdmVzLFxuICAgICAgICAgIHN0YWdlSW5kZXg6IHNlbGYubWFjaGluZS5zdGFnZUluZGV4LFxuICAgICAgICAgIHZhbHVlWTogc2VsZi5tYWNoaW5lLnZhbHVlWSxcbiAgICAgICAgICB2YWx1ZUQxOiBzZWxmLm1hY2hpbmUudmFsdWVEMSxcbiAgICAgICAgICBjeWNsZTogc2VsZi5tYWNoaW5lLmN5Y2xlLFxuICAgICAgICAgIGNhcmRMb2FkZWQ6IHNlbGYubWFjaGluZS5jYXJkLmxvYWRlZCxcbiAgICAgICAgICByaXBBY3RpdmU6IHNlbGYubWFjaGluZS5yaXAuYWN0aXZlLFxuICAgICAgICAgIHN0YWdlQ29tcGxldGU6IHNlbGYubWFjaGluZS5zdGFnZUNvbXBsZXRlLFxuICAgICAgICAgIHBsYXllcjogeyB4OiAwLCB5OiAwIH1cbiAgICAgICAgfTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYudGlja1JpcFRpbWVyKGR0KTtcbiAgICAgICAgICBzZWxmLnNjZW5lPy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBsb2FkUmVjb21tZW5kZWRDYXJkKCkge1xuICAgICAgICBjb25zdCBzdGFnZSA9IFNUQUdFU1tzZWxmLm1hY2hpbmUuc3RhZ2VJbmRleF07XG4gICAgICAgIGNvbnN0IHYgPSBzdGFnZS5leHBlY3RlZE9wZXJhbmQ7XG4gICAgICAgIHNlbGYubWFjaGluZS5jYXJkLmJpdHMgPSBbXG4gICAgICAgICAgQm9vbGVhbih2ICYgMSksXG4gICAgICAgICAgQm9vbGVhbih2ICYgMiksXG4gICAgICAgICAgQm9vbGVhbih2ICYgNCksXG4gICAgICAgICAgQm9vbGVhbih2ICYgOClcbiAgICAgICAgXTtcbiAgICAgICAgc2VsZi5tYWNoaW5lLmNhcmQuYWRkT3AgPSB0cnVlO1xuICAgICAgICBzZWxmLm1hY2hpbmUuY2FyZC5sb29wT3AgPSB0cnVlO1xuICAgICAgICBzZWxmLmhhbmRsZUxvYWRDYXJkKCk7XG4gICAgICB9LFxuICAgICAgY3JhbmtPbmNlKCkge1xuICAgICAgICBzZWxmLmhhbmRsZUNyYW5rKCk7XG4gICAgICB9LFxuICAgICAgbWVuZFJpcCgpIHtcbiAgICAgICAgaWYgKHNlbGYubWFjaGluZS5yaXAuYWN0aXZlKSB7XG4gICAgICAgICAgc2VsZi5idXMuZW1pdCgncmlwOnN0aXRjaCcsIDEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfTtcbiAgfVxufVxuXG5jb25zdCBhcHAgPSBuZXcgQ2xvY2t3b3JrTG9vbUFwcCgpO1xudm9pZCBhcHAuYm9vdCgpO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCB7IENvbmNlcHRFbnRyeSwgQ29uY2VwdElkLCBTdGFnZUNvbmZpZyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8Q29uY2VwdElkLCBDb25jZXB0RW50cnk+ID0ge1xuICBiaW5hcnlfaG9sZXM6IHtcbiAgICBpZDogJ2JpbmFyeV9ob2xlcycsXG4gICAga2lja2VyOiAnTGVzc29uIDEgXHUyMDIyIFByb2dyYW1tYWJsZSBNZW1vcnknLFxuICAgIHRpdGxlOiAnQmluYXJ5IFB1bmNoIENhcmRzICgxID0gSG9sZSwgMCA9IFNvbGlkKScsXG4gICAgYm9keTpcbiAgICAgICdMb25nIGJlZm9yZSBzaWxpY29uIGNoaXBzIGV4aXN0ZWQsIDE5dGgtY2VudHVyeSB3ZWF2aW5nIGxvb21zIGFuZCBtZWNoYW5pY2FsIGNhbGN1bGF0b3JzIHN0b3JlZCBpbnN0cnVjdGlvbnMgb24gc3RpZmYgcGFwZXIgY2FyZHMuIEEgcHVuY2hlZCBob2xlIGxldHMgYSBtZXRhbCBzZW5zaW5nIHBpbiBkcm9wIHRocm91Z2ggKDEgPSBPTiksIHdoaWxlIHNvbGlkIHBhcGVyIGJsb2NrcyB0aGUgcGluICgwID0gT0ZGKS4nLFxuICAgIHRha2Vhd2F5OlxuICAgICAgJ1JlYWwtd29ybGQgY29ubmVjdGlvbjogRXZlcnkgMSBhbmQgMCBpbiBtb2Rlcm4gY29tcHV0ZXIgbWVtb3J5IHdvcmtzIG9uIHRoaXMgZXhhY3Qgc2FtZSBPTi9PRkYgaWRlYSEnXG4gIH0sXG4gIHN0ZXBwZWRfZ2VhcnM6IHtcbiAgICBpZDogJ3N0ZXBwZWRfZ2VhcnMnLFxuICAgIGtpY2tlcjogJ0xlc3NvbiAyIFx1MjAyMiBNZWNoYW5pY2FsIEFyaXRobWV0aWMnLFxuICAgIHRpdGxlOiAnU3RlcHBlZCBEcnVtIEdlYXJzICYgSGFuZCBDcmFua3MnLFxuICAgIGJvZHk6XG4gICAgICAnQSBzdGVwcGVkIGJyYXNzIGRydW0gaGFzIG5pbmUgcGFyYWxsZWwgZ2VhciByaWRnZXMgb2YgZGlmZmVyZW50IGxlbmd0aHMuIFlvdXIgcHVuY2ggY2FyZCBzbGlkZXMgYSBzbWFsbCBwaW5pb24gZ2VhciB0byBtYXRjaCB5b3VyIGNob3NlbiBudW1iZXIsIHNvIG9uZSBmdWxsIHR1cm4gb2YgdGhlIGhhbmQgY3JhbmsgYWRkcyB0aGF0IGV4YWN0IGFtb3VudCB0byB0aGUgZGlnaXQgd2hlZWxzIScsXG4gICAgdGFrZWF3YXk6XG4gICAgICAnVHJ5IGl0OiBEcmFnIHRoZSBicmFzcyBoYW5kIGNyYW5rIGluIGEgY2lyY2xlXHUyMDE0b3IgdGFwIHRoZSBDcmFuayBidXR0b25cdTIwMTR0byBydW4gb25lIG1lY2hhbmljYWwgY3ljbGUuJ1xuICB9LFxuICBjYXJyeV9waW46IHtcbiAgICBpZDogJ2NhcnJ5X3BpbicsXG4gICAga2lja2VyOiAnTGVzc29uIDMgXHUyMDIyIEF1dG9tYXRpYyBDYXJyeWluZycsXG4gICAgdGl0bGU6ICdUaGUgQ29wcGVyIENhcnJ5LVBpbiAoUm9sbGluZyBQYXN0IDkpJyxcbiAgICBib2R5OlxuICAgICAgJ0RpZCB5b3Ugc2VlIHRoYXQgY29wcGVyIHBpbiBraWNrIGFuZCByaW5nPyBXaGVuZXZlciB0aGUgVW5pdHMgd2hlZWwgcm9sbHMgcGFzdCA5IGJhY2sgdG8gMCwgYSBwcm90cnVkaW5nIGNhcnJ5LXBpbiBjYXRjaGVzIGEgdG9vdGggb24gdGhlIFRlbnMgd2hlZWwgYW5kIG51ZGdlcyBpdCBmb3J3YXJkIGJ5ICsxIGF1dG9tYXRpY2FsbHkuJyxcbiAgICB0YWtlYXdheTpcbiAgICAgICdKdXN0IGxpa2UgXCJjYXJyeWluZyB0aGUgMVwiIHdoZW4gYWRkaW5nIG9uIHBhcGVyLCBnZWFycyBkbyBpdCBwaHlzaWNhbGx5IHdpdGggbWV0YWwgcGlucyEnXG4gIH0sXG4gIGxvb3BzX211bHRpcGxpY2F0aW9uOiB7XG4gICAgaWQ6ICdsb29wc19tdWx0aXBsaWNhdGlvbicsXG4gICAga2lja2VyOiAnTGVzc29uIDQgXHUyMDIyIExvb3BzICYgTXVsdGlwbGljYXRpb24nLFxuICAgIHRpdGxlOiAnUHJvZ3JhbW1hYmxlIExvb3BzJyxcbiAgICBib2R5OlxuICAgICAgJ1B1bmNoaW5nIHRoZSBMT09QIHBpbiBmZWVkcyB0aGUgc2FtZSBjYXJkIGJhY2sgdW5kZXIgdGhlIGJyYXNzIHBpbnMgb24gZXZlcnkgY3JhbmsgdHVybi4gQnkgcmVwZWF0aW5nIFwiKzdcIiBvdmVyIGFuZCBvdmVyLCBhIHNpbXBsZSBhZGRpbmcgbWFjaGluZSBiZWNvbWVzIGEgbXVsdGlwbGljYXRpb24gZW5naW5lIScsXG4gICAgdGFrZWF3YXk6XG4gICAgICAnUmVhbC13b3JsZCBjb25uZWN0aW9uOiBMb29wcyBpbiBtb2Rlcm4gY29kaW5nIGxhbmd1YWdlcyByZXBlYXQgaW5zdHJ1Y3Rpb25zIHRoZSBleGFjdCBzYW1lIHdheS4nXG4gIH0sXG4gIHBhcGVyX21lbmRpbmc6IHtcbiAgICBpZDogJ3BhcGVyX21lbmRpbmcnLFxuICAgIGtpY2tlcjogJ1dvcmtzaG9wIEFsZXJ0IFx1MjAyMiBDYXJkIE1haW50ZW5hbmNlJyxcbiAgICB0aXRsZTogJ01lbmRpbmcgYSBUb3JuIFBhcGVyIExvb3AnLFxuICAgIGJvZHk6XG4gICAgICAnUGFwZXIgcHVuY2gtY2FyZCBzdHJpcHMgY291bGQgdGVhciB1bmRlciB0aGUgdGVuc2lvbiBvZiBoZWF2eSBicmFzcyByb2xsZXJzISBJZiBhIHRvcm4gY2FyZCBzbGlwcywgdGhlIHBpbnMgcmVhZCB0aGUgd3JvbmcgaG9sZXMgYW5kIHJ1aW4gdGhlIHRhYmxlLicsXG4gICAgdGFrZWF3YXk6XG4gICAgICAnUXVpY2shIERyYWcgeW91ciBtb3VzZSBvciBmaW5nZXIgYWNyb3NzIHRoZSBnbG93aW5nIHJlZCB0ZWFyIGxpbmUgb24gdGhlIHBhcGVyIHN0cmlwIHRvIHN0aXRjaCBpdCBjbG9zZWQgYmVmb3JlIHRoZSB0aW1lciBydW5zIG91dC4nXG4gIH0sXG4gIGZpbml0ZV9kaWZmZXJlbmNlczoge1xuICAgIGlkOiAnZmluaXRlX2RpZmZlcmVuY2VzJyxcbiAgICBraWNrZXI6ICdMZXNzb24gNSBcdTIwMjIgRGlmZmVyZW5jZSBFbmdpbmUnLFxuICAgIHRpdGxlOiAnQ29tcHV0aW5nIFNxdWFyZXMgd2l0aCBPbmx5IEFkZGl0aW9uJyxcbiAgICBib2R5OlxuICAgICAgJ0hvdyBkbyB5b3UgY29tcHV0ZSBuXHUwMEIyICsgMSAoMSwgMiwgNSwgMTAsIDE3LCAyNikgdXNpbmcgb25seSBhZGRpdGlvbiBnZWFycz8gTm90aWNlIHRoZSBnYXBzIGJldHdlZW4gYW5zd2VyczogKzEsICszLCArNSwgKzcsICs5LiBFYWNoIGdhcCBncm93cyBieSArMiEgT25lIHJlZ2lzdGVyIGFkZHMgdGhlIGN1cnJlbnQgZ2FwIChEMSkgdG8gdGhlIHRvdGFsLCB3aGlsZSBhIHNlY29uZCBzdGVwIGFkZHMgKzIgdG8gRDEgZXZlcnkgY3JhbmsuJyxcbiAgICB0YWtlYXdheTpcbiAgICAgICcxOXRoLWNlbnR1cnkgRGlmZmVyZW5jZSBFbmdpbmVzIGNvbXB1dGVkIGVudGlyZSBuYXZpZ2F0aW9uIGFuZCBhc3Ryb25vbXkgYm9va3MgdXNpbmcgdGhpcyBjbGV2ZXIgdHJpY2shJ1xuICB9XG59O1xuXG5leHBvcnQgY29uc3QgU1RBR0VTOiBTdGFnZUNvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgbmFtZTogJ1N0YWdlIDE6ICszIFN0ZXBwZXIgVGFibGUnLFxuICAgIHNob3J0TmFtZTogJ1N0YWdlIDE6ICszIFN0ZXBwZXInLFxuICAgIGZvcm11bGE6ICdmKG4pID0gM24nLFxuICAgIGRlc2NyaXB0aW9uOiAnUHJvZ3JhbSB0aGUgcHVuY2ggY2FyZCB0byBhZGQgMyBvbiBldmVyeSBjcmFuayBhbmQgd2F0Y2ggdGhlIGNvcHBlciBjYXJyeS1waW4gdHJpcCBwYXN0IDkhJyxcbiAgICB1c2VEaWZmUmVnaXN0ZXI6IGZhbHNlLFxuICAgIGluaXRpYWxZOiAwLFxuICAgIGluaXRpYWxEMTogMCxcbiAgICBleHBlY3RlZE9wZXJhbmQ6IDMsXG4gICAgb3BlcmFuZExhYmVsOiAnQWRkIFZhbHVlIChCaW5hcnkgSG9sZXMpJyxcbiAgICBhZGRQaW5MYWJlbDogJ0FERCcsXG4gICAgdGFyZ2V0czogWzMsIDYsIDksIDEyXSxcbiAgICByaXBPbkN5Y2xlOiBudWxsLFxuICAgIGludHJvQ29uY2VwdDogJ2JpbmFyeV9ob2xlcycsXG4gICAgY2VydFN1bW1hcnk6ICdGbGF3bGVzcyArMyBhZGRpdGlvbiB0YWJsZSEgWW91IGVuY29kZWQgYmluYXJ5IDAwMTEgKDMpLCBjcmFua2VkIHRoZSBzdGVwcGVkIGRydW0sIGFuZCB0cmlnZ2VyZWQgYSByZWFsIG1lY2hhbmljYWwgY2FycnktcGluLicsXG4gICAgcHVuY2hIaW50OiAnUHVuY2ggaG9sZXMgMiBhbmQgMSAodG8gbWFrZSAzKSwgcGx1cyBBREQgYW5kIExPT1AsIHRoZW4gcHJlc3MgTG9hZCBDYXJkLidcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIG5hbWU6ICdTdGFnZSAyOiBcdTAwRDc3IE11bHRpcGxpY2F0aW9uIExvb3AnLFxuICAgIHNob3J0TmFtZTogJ1N0YWdlIDI6IFx1MDBENzcgTG9vcCcsXG4gICAgZm9ybXVsYTogJ2YobikgPSA3bicsXG4gICAgZGVzY3JpcHRpb246ICdVc2UgcmVwZWF0ZWQgYWRkaXRpb24gdG8gYnVpbGQgdGhlIDcgdGltZXMgdGFibGUuIFdhdGNoIG91dCBmb3IgcGFwZXIgdGVuc2lvbiBtaWQtcnVuIScsXG4gICAgdXNlRGlmZlJlZ2lzdGVyOiBmYWxzZSxcbiAgICBpbml0aWFsWTogMCxcbiAgICBpbml0aWFsRDE6IDAsXG4gICAgZXhwZWN0ZWRPcGVyYW5kOiA3LFxuICAgIG9wZXJhbmRMYWJlbDogJ0FkZCBWYWx1ZSAoQmluYXJ5IEhvbGVzKScsXG4gICAgYWRkUGluTGFiZWw6ICdBREQnLFxuICAgIHRhcmdldHM6IFs3LCAxNCwgMjEsIDI4LCAzNV0sXG4gICAgcmlwT25DeWNsZTogMyxcbiAgICBpbnRyb0NvbmNlcHQ6ICdsb29wc19tdWx0aXBsaWNhdGlvbicsXG4gICAgY2VydFN1bW1hcnk6ICdNYXN0ZXJmdWwgbXVsdGlwbGljYXRpb24gbG9vcCEgWW91IHR1cm5lZCByZXBlYXRlZCArNyBhZGRpdGlvbnMgaW50byBhIDdcdTAwRDcgdGFibGUgYW5kIGtlcHQgdGhlIHBhcGVyIGxvb20gcnVubmluZyBjbGVhbmx5LicsXG4gICAgcHVuY2hIaW50OiAnUHVuY2ggaG9sZXMgNCwgMiwgYW5kIDEgKDQrMisxID0gNyksIHBsdXMgQUREIGFuZCBMT09QLCB0aGVuIHByZXNzIExvYWQgQ2FyZC4nXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBuYW1lOiAnU3RhZ2UgMzogRGlmZmVyZW5jZSBFbmdpbmUnLFxuICAgIHNob3J0TmFtZTogJ1N0YWdlIDM6IG5cdTAwQjIgKyAxJyxcbiAgICBmb3JtdWxhOiAnZihuKSA9IG5cdTAwQjIgKyAxJyxcbiAgICBkZXNjcmlwdGlvbjogJ0NvbXB1dGUgYSBxdWFkcmF0aWMgcG9seW5vbWlhbCB0YWJsZSEgU3RhcnRpbmcgYXQgWT0xIGFuZCBnYXAgRDE9MSwgaW5jcmVhc2UgRDEgYnkgKzIgZWFjaCBjcmFuay4nLFxuICAgIHVzZURpZmZSZWdpc3RlcjogdHJ1ZSxcbiAgICBpbml0aWFsWTogMSxcbiAgICBpbml0aWFsRDE6IDEsXG4gICAgZXhwZWN0ZWRPcGVyYW5kOiAyLFxuICAgIG9wZXJhbmRMYWJlbDogJzJuZCBEaWZmZXJlbmNlIEQyIChBZGRzIHRvIEQxKScsXG4gICAgYWRkUGluTGFiZWw6ICdBREQgRDEnLFxuICAgIHRhcmdldHM6IFsyLCA1LCAxMCwgMTcsIDI2XSxcbiAgICByaXBPbkN5Y2xlOiAzLFxuICAgIGludHJvQ29uY2VwdDogJ2Zpbml0ZV9kaWZmZXJlbmNlcycsXG4gICAgY2VydFN1bW1hcnk6ICdFeHRyYW9yZGluYXJ5ISBZb3VyIERpZmZlcmVuY2UgRW5naW5lIGNvbXB1dGVkIHRoZSBxdWFkcmF0aWMgdGFibGUgblx1MDBCMiArIDEgdXNpbmcgcHVyZSBicmFzcyBhZGRpdGlvbiBnZWFycy4nLFxuICAgIHB1bmNoSGludDogJ1B1bmNoIGhvbGUgMiAoZm9yIEQyID0gMiksIHBsdXMgQUREIEQxIGFuZCBMT09QLCB0aGVuIHByZXNzIExvYWQgQ2FyZC4nXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICBuYW1lOiAnU3RhZ2UgNDogTWFzdGVyIFBvbHlub21pYWwnLFxuICAgIHNob3J0TmFtZTogJ1N0YWdlIDQ6IDJuXHUwMEIyICsgMycsXG4gICAgZm9ybXVsYTogJ2YobikgPSAyblx1MDBCMiArIDMnLFxuICAgIGRlc2NyaXB0aW9uOiAnRmluYWwgYXBwcmVudGljZSBleGFtISBTdGFydGluZyBhdCBZPTMgYW5kIGdhcCBEMT0yLCBwdW5jaCBEMiA9IDQgdG8gY29tcHV0ZSAyblx1MDBCMiArIDMuJyxcbiAgICB1c2VEaWZmUmVnaXN0ZXI6IHRydWUsXG4gICAgaW5pdGlhbFk6IDMsXG4gICAgaW5pdGlhbEQxOiAyLFxuICAgIGV4cGVjdGVkT3BlcmFuZDogNCxcbiAgICBvcGVyYW5kTGFiZWw6ICcybmQgRGlmZmVyZW5jZSBEMiAoQWRkcyB0byBEMSknLFxuICAgIGFkZFBpbkxhYmVsOiAnQUREIEQxJyxcbiAgICB0YXJnZXRzOiBbNSwgMTEsIDIxLCAzNSwgNTNdLFxuICAgIHJpcE9uQ3ljbGU6IDIsXG4gICAgaW50cm9Db25jZXB0OiAnZmluaXRlX2RpZmZlcmVuY2VzJyxcbiAgICBjZXJ0U3VtbWFyeTogJ0dyYW5kIE1hc3RlciBBcHByZW50aWNlISBZb3UgY2VydGlmaWVkIGV2ZXJ5IGFyaXRobWV0aWMgYW5kIHBvbHlub21pYWwgdGFibGUgaW4gdGhlIDE5dGgtY2VudHVyeSB3b3Jrc2hvcC4nLFxuICAgIHB1bmNoSGludDogJ1B1bmNoIGhvbGUgNCAoZm9yIEQyID0gNCksIHBsdXMgQUREIEQxIGFuZCBMT09QLCB0aGVuIHByZXNzIExvYWQgQ2FyZC4nXG4gIH1cbl07XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vd29ya3Nob3BfYmdtLm1wMycsXG4gIHB1bmNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9wdW5jaC53YXYnLFxuICByYXRjaGV0OiAnYXNzZXRzL2F1ZGlvL3NmeF9yYXRjaGV0LndhdicsXG4gIGNsYW5rOiAnYXNzZXRzL2F1ZGlvL3NmeF9nZWFyX2NsYW5rLndhdicsXG4gIGNhcnJ5OiAnYXNzZXRzL2F1ZGlvL3NmeF9jYXJyeV9waW4ud2F2JyxcbiAgbG9hZDogJ2Fzc2V0cy9hdWRpby9zZnhfY2FyZF9sb2FkLndhdicsXG4gIHJpcDogJ2Fzc2V0cy9hdWRpby9zZnhfcmlwLndhdicsXG4gIHN0aXRjaDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RpdGNoLndhdicsXG4gIHNlYWw6ICdhc3NldHMvYXVkaW8vc2Z4X3NlYWxfc3RhbXAud2F2JyxcbiAgZXJyb3I6ICdhc3NldHMvYXVkaW8vc2Z4X2Vycm9yLndhdidcbn07XG5cbmV4cG9ydCBjbGFzcyBXb3Jrc2hvcEF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2Nsb2Nrd29ya19sb29tX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogMzVcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tZ3IubG9hZChUUkFDS1MpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsIGluIGhlYWRsZXNzIG9yIG11dGVkIGVudmlyb25tZW50c1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA0MDAgfSk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgcGxheVB1bmNoKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3B1bmNoJywgeyB2b2x1bWU6IDAuNywgaml0dGVyOiAwLjA4IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlSYXRjaGV0KCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3JhdGNoZXQnLCB7IHZvbHVtZTogMC42LCBqaXR0ZXI6IDAuMSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5R2VhckNsYW5rKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2NsYW5rJywgeyB2b2x1bWU6IDAuNzUsIGppdHRlcjogMC4wNiB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2FycnlQaW4oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnY2FycnknLCB7IHZvbHVtZTogMC44LCBqaXR0ZXI6IDAuMDMgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNhcmRMb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2xvYWQnLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UmlwKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3JpcCcsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlTdGl0Y2goKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnc3RpdGNoJywgeyB2b2x1bWU6IDAuNzIsIGppdHRlcjogMC4wOCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2VhbFN0YW1wKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3NlYWwnLCB7IHZvbHVtZTogMC44OCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RXJyb3IoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnZXJyb3InLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBNYWNoaW5lU3RhdGUsIFN0YWdlQ29uZmlnIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgV29ya3Nob3BBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcblxuaW50ZXJmYWNlIENhcnJ5UGluVmlzdWFsIHtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwaW5pb246IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcGF3bDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBiYWRnZUJnOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBiYWRnZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBraWNrVGltZXI6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIERpZ2l0V2hlZWxWaXN1YWwge1xuICBnZWFyOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGRpZ2l0VGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGN1cnJlbnRWYWx1ZTogbnVtYmVyO1xuICB0YXJnZXRBbmdsZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgV29ya3Nob3BTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHB1YmxpYyBldmVudHNCdXMhOiBFdmVudEVtaXR0ZXI7XG4gIHB1YmxpYyBhdWRpbyE6IFdvcmtzaG9wQXVkaW87XG5cbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIG1hY2hpbmVDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGNoYXNzaXNHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIHdoZWVsczogRGlnaXRXaGVlbFZpc3VhbFtdID0gW107IC8vIFtodW5kcmVkcywgdGVucywgdW5pdHNdXG4gIHByaXZhdGUgY2FycnlQaW5zOiBDYXJyeVBpblZpc3VhbFtdID0gW107IC8vIFt0ZW5zLT5odW5kcmVkcywgdW5pdHMtPnRlbnNdXG4gIHByaXZhdGUgZGlmZkNvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgZGlmZkdlYXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZGlmZkRpZ2l0VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgc3RlcHBlZERydW0hOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZHJ1bVNsaWRlciE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBsZWZ0UGluaW9uITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHJpZ2h0UGluaW9uITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuXG4gIHByaXZhdGUgY3JhbmtDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGNyYW5rQXJtITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNyYW5rSGludFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nQ3JhbmsgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0RHJhZ0FuZ2xlID0gMDtcbiAgcHJpdmF0ZSBkcmFnQWNjdW11bGF0ZWRSYWQgPSAwO1xuICBwcml2YXRlIGxhc3RSYXRjaGV0QnVja2V0ID0gMDtcblxuICBwcml2YXRlIGxvb21HcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBsb29tTGFiZWxzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgcmlwR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcmlwQWxlcnRUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcmlwWm9uZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuICBwcml2YXRlIGlzU3RpdGNoaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFN0aXRjaFkgPSAwO1xuXG4gIHByaXZhdGUgc2VhbFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzcGFya0dyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHNwYXJrczogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlcjsgdng6IG51bWJlcjsgdnk6IG51bWJlcjsgbGlmZTogbnVtYmVyOyBtYXhMaWZlOiBudW1iZXI7IGNvbG9yOiBudW1iZXI7IHNpemU6IG51bWJlciB9PiA9IFtdO1xuXG4gIHByaXZhdGUgaWRsZUFuZ2xlID0gMDtcbiAgcHJpdmF0ZSBjcmFua0FuaW1Qcm9ncmVzcyA9IDA7XG4gIHByaXZhdGUgY3JhbmtBbmltQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgZHJ1bU9mZnNldFggPSAwO1xuICBwcml2YXRlIGNhcmRTbGlkZU9mZnNldCA9IDA7XG4gIHByaXZhdGUgcmlwUHVsc2UgPSAwO1xuXG4gIHByaXZhdGUgY3VycmVudE1hY2hpbmU6IE1hY2hpbmVTdGF0ZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGN1cnJlbnRTdGFnZTogU3RhZ2VDb25maWcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwbGF5aW5nQWN0aXZlID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdXb3Jrc2hvcFNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBpbml0KGRhdGE/OiB7IGJ1cz86IEV2ZW50RW1pdHRlcjsgYXVkaW8/OiBXb3Jrc2hvcEF1ZGlvIH0pOiB2b2lkIHtcbiAgICBpZiAoZGF0YT8uYnVzKSB0aGlzLmV2ZW50c0J1cyA9IGRhdGEuYnVzO1xuICAgIGlmIChkYXRhPy5hdWRpbykgdGhpcy5hdWRpbyA9IGRhdGEuYXVkaW87XG4gICAgdGhpcy53aGVlbHMgPSBbXTtcbiAgICB0aGlzLmNhcnJ5UGlucyA9IFtdO1xuICAgIHRoaXMubG9vbUxhYmVscyA9IFtdO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG4gICAgdGhpcy5pc0RyYWdnaW5nQ3JhbmsgPSBmYWxzZTtcbiAgICB0aGlzLmlzU3RpdGNoaW5nID0gZmFsc2U7XG4gICAgdGhpcy5jcmFua0FuaW1BY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmNyYW5rQW5pbVByb2dyZXNzID0gMDtcbiAgICB0aGlzLmlkbGVBbmdsZSA9IDA7XG4gICAgdGhpcy5yaXBQdWxzZSA9IDA7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3dvcmtzaG9wX3BhcmNobWVudCcsICdhc3NldHMvYmFja2dyb3VuZHMvd29ya3Nob3BfcGFyY2htZW50LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYnJhc3NfZ2Vhcl9sYXJnZScsICdhc3NldHMvc3ByaXRlcy9icmFzc19nZWFyX2xhcmdlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYnJhc3NfZ2Vhcl9zbWFsbCcsICdhc3NldHMvc3ByaXRlcy9icmFzc19nZWFyX3NtYWxsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc3RlcHBlZF9kcnVtJywgJ2Fzc2V0cy9zcHJpdGVzL3N0ZXBwZWRfZHJ1bS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2hhbmRfY3JhbmsnLCAnYXNzZXRzL3Nwcml0ZXMvaGFuZF9jcmFuay5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2dvbGRfd2F4X3NlYWwnLCAnYXNzZXRzL3Nwcml0ZXMvZ29sZF93YXhfc2VhbC5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3dvcmtzaG9wX3BhcmNobWVudCcpLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICB0aGlzLm1hY2hpbmVDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCk7XG5cbiAgICAvLyAxLiBDaGFzc2lzICYgc2NoZW1hdGljIGRyYWZ0aW5nIHBsYXRlXG4gICAgdGhpcy5jaGFzc2lzR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMubWFjaGluZUNvbnRhaW5lci5hZGQodGhpcy5jaGFzc2lzR3JhcGhpY3MpO1xuICAgIHRoaXMuZHJhd0NoYXNzaXNQbGF0ZSgpO1xuXG4gICAgLy8gMi4gVGhyZWUgRGlnaXQgV2hlZWxzIChIdW5kcmVkcywgVGVucywgVW5pdHMpXG4gICAgY29uc3Qgd2hlZWxDb25maWdzID0gW1xuICAgICAgeyB4OiAtMTc1LCB5OiAtOTgsIGxhYmVsOiAnSFVORFJFRFMnIH0sXG4gICAgICB7IHg6IC0yNSwgeTogLTk4LCBsYWJlbDogJ1RFTlMnIH0sXG4gICAgICB7IHg6IDEyNSwgeTogLTk4LCBsYWJlbDogJ1VOSVRTJyB9XG4gICAgXTtcblxuICAgIGZvciAoY29uc3QgY2ZnIG9mIHdoZWVsQ29uZmlncykge1xuICAgICAgY29uc3QgZ2VhciA9IHRoaXMuYWRkLmltYWdlKGNmZy54LCBjZmcueSwgJ2JyYXNzX2dlYXJfbGFyZ2UnKS5zZXREaXNwbGF5U2l6ZSgxMzIsIDEzMik7XG4gICAgICB0aGlzLm1hY2hpbmVDb250YWluZXIuYWRkKGdlYXIpO1xuXG4gICAgICBjb25zdCBmcmFtZSA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBmcmFtZS5maWxsU3R5bGUoMHgyYTFmMTYsIDAuOTYpO1xuICAgICAgZnJhbWUubGluZVN0eWxlKDMsIDB4ZTBiMzU0LCAxKTtcbiAgICAgIGZyYW1lLmZpbGxSb3VuZGVkUmVjdChjZmcueCAtIDI4LCBjZmcueSAtIDM0LCA1NiwgNjgsIDgpO1xuICAgICAgZnJhbWUuc3Ryb2tlUm91bmRlZFJlY3QoY2ZnLnggLSAyOCwgY2ZnLnkgLSAzNCwgNTYsIDY4LCA4KTtcbiAgICAgIC8vIElubmVyIGJyYXNzIHdpbmRvdyBncm9vdmVcbiAgICAgIGZyYW1lLmxpbmVTdHlsZSgxLjUsIDB4NmY0YzE5LCAxKTtcbiAgICAgIGZyYW1lLnN0cm9rZVJvdW5kZWRSZWN0KGNmZy54IC0gMjMsIGNmZy55IC0gMjksIDQ2LCA1OCwgNSk7XG4gICAgICB0aGlzLm1hY2hpbmVDb250YWluZXIuYWRkKGZyYW1lKTtcblxuICAgICAgY29uc3QgZGlnaXRUZXh0ID0gdGhpcy5hZGQudGV4dChjZmcueCwgY2ZnLnksICcwJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzQwcHgnLFxuICAgICAgICBjb2xvcjogJyNmOGUzYTgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJ1xuICAgICAgfSkuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICAgIHRoaXMubWFjaGluZUNvbnRhaW5lci5hZGQoZGlnaXRUZXh0KTtcblxuICAgICAgY29uc3QgbGJsID0gdGhpcy5hZGQudGV4dChjZmcueCwgY2ZnLnkgKyA3NiwgY2ZnLmxhYmVsLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnIzRhMzUyMCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnXG4gICAgICB9KS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgICAgdGhpcy5tYWNoaW5lQ29udGFpbmVyLmFkZChsYmwpO1xuXG4gICAgICB0aGlzLndoZWVscy5wdXNoKHsgZ2VhciwgZGlnaXRUZXh0LCBjdXJyZW50VmFsdWU6IDAsIHRhcmdldEFuZ2xlOiAwIH0pO1xuICAgIH1cblxuICAgIC8vIDMuIENvcHBlciBDYXJyeS1QaW5zIGJldHdlZW4gd2hlZWxzXG4gICAgY29uc3QgY2FycnlQb3NpdGlvbnMgPSBbXG4gICAgICB7IHg6IC0xMDAsIHk6IC05OCB9LCAvLyBUZW5zIC0+IEh1bmRyZWRzXG4gICAgICB7IHg6IDUwLCB5OiAtOTggfSAgICAvLyBVbml0cyAtPiBUZW5zXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IHBvcyBvZiBjYXJyeVBvc2l0aW9ucykge1xuICAgICAgY29uc3QgY0NvbnQgPSB0aGlzLmFkZC5jb250YWluZXIocG9zLngsIHBvcy55KTtcbiAgICAgIGNvbnN0IHBpbmlvbiA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdicmFzc19nZWFyX3NtYWxsJykuc2V0RGlzcGxheVNpemUoNDYsIDQ2KTtcbiAgICAgIGNvbnN0IHBhd2wgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgICAgdGhpcy5kcmF3Q2FycnlQYXdsKHBhd2wsIGZhbHNlKTtcbiAgICAgIGNvbnN0IGJhZGdlQmcgPSB0aGlzLmFkZC5jaXJjbGUoMCwgLTM0LCAxNCwgMHhjNDY4MzUsIDAuOTUpLnNldFN0cm9rZVN0eWxlKDIsIDB4ZjdkOTgyKTtcbiAgICAgIGNvbnN0IGJhZGdlVGV4dCA9IHRoaXMuYWRkLnRleHQoMCwgLTM0LCAnKzEnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZjhlNycsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnXG4gICAgICB9KS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgICAgYmFkZ2VCZy5zZXRBbHBoYSgwLjI4KTtcbiAgICAgIGJhZGdlVGV4dC5zZXRBbHBoYSgwLjM1KTtcblxuICAgICAgY0NvbnQuYWRkKFtwaW5pb24sIHBhd2wsIGJhZGdlQmcsIGJhZGdlVGV4dF0pO1xuICAgICAgdGhpcy5tYWNoaW5lQ29udGFpbmVyLmFkZChjQ29udCk7XG4gICAgICB0aGlzLmNhcnJ5UGlucy5wdXNoKHsgY29udGFpbmVyOiBjQ29udCwgcGluaW9uLCBwYXdsLCBiYWRnZUJnLCBiYWRnZVRleHQsIGtpY2tUaW1lcjogMCB9KTtcbiAgICB9XG5cbiAgICAvLyA0LiBEaWZmZXJlbmNlIFJlZ2lzdGVyIChEMSkgZGlhbCAoc2hvd24gZm9yIFN0YWdlcyAzLTQpXG4gICAgdGhpcy5kaWZmQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDI0NCwgLTk4KTtcbiAgICB0aGlzLmRpZmZHZWFyID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JyYXNzX2dlYXJfc21hbGwnKS5zZXREaXNwbGF5U2l6ZSg4NiwgODYpO1xuICAgIGNvbnN0IGRpZmZCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgZGlmZkJnLmZpbGxTdHlsZSgweDJhMWYxNiwgMC45NSk7XG4gICAgZGlmZkJnLmxpbmVTdHlsZSgyLjUsIDB4YzQ2ODM1LCAxKTtcbiAgICBkaWZmQmcuZmlsbENpcmNsZSgwLCAwLCAyNik7XG4gICAgZGlmZkJnLnN0cm9rZUNpcmNsZSgwLCAwLCAyNik7XG4gICAgdGhpcy5kaWZmRGlnaXRUZXh0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnMScsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzI0cHgnLFxuICAgICAgY29sb3I6ICcjZmZjZjg3JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnXG4gICAgfSkuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICBjb25zdCBkaWZmTGJsID0gdGhpcy5hZGQudGV4dCgwLCA1NiwgJ0dBUCBEMScsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgY29sb3I6ICcjOGM0MjFhJyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnXG4gICAgfSkuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLmRpZmZDb250YWluZXIuYWRkKFt0aGlzLmRpZmZHZWFyLCBkaWZmQmcsIHRoaXMuZGlmZkRpZ2l0VGV4dCwgZGlmZkxibF0pO1xuICAgIHRoaXMuZGlmZkNvbnRhaW5lci5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLm1hY2hpbmVDb250YWluZXIuYWRkKHRoaXMuZGlmZkNvbnRhaW5lcik7XG5cbiAgICAvLyA1LiBTdGVwcGVkIERydW0gR2VhciAmIFRyYW5zZmVyIFBpbmlvbnNcbiAgICB0aGlzLmxlZnRQaW5pb24gPSB0aGlzLmFkZC5pbWFnZSgtMjA4LCAyNCwgJ2JyYXNzX2dlYXJfc21hbGwnKS5zZXREaXNwbGF5U2l6ZSg2NiwgNjYpO1xuICAgIHRoaXMucmlnaHRQaW5pb24gPSB0aGlzLmFkZC5pbWFnZSgxMTgsIDI0LCAnYnJhc3NfZ2Vhcl9zbWFsbCcpLnNldERpc3BsYXlTaXplKDY2LCA2Nik7XG4gICAgdGhpcy5zdGVwcGVkRHJ1bSA9IHRoaXMuYWRkLmltYWdlKC00NSwgMjQsICdzdGVwcGVkX2RydW0nKS5zZXREaXNwbGF5U2l6ZSgyNTYsIDEyMik7XG4gICAgdGhpcy5kcnVtU2xpZGVyID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgIGNvbnN0IGRydW1DYXB0aW9uID0gdGhpcy5hZGQudGV4dCgtNDUsIDkyLCAnU1RFUFBFRCBEUlVNIEdFQVIgKDFcdTIwMTM5IFRFRVRIKScsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgY29sb3I6ICcjNWU0OTM0JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnXG4gICAgfSkuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIHRoaXMubWFjaGluZUNvbnRhaW5lci5hZGQoW3RoaXMubGVmdFBpbmlvbiwgdGhpcy5yaWdodFBpbmlvbiwgdGhpcy5zdGVwcGVkRHJ1bSwgdGhpcy5kcnVtU2xpZGVyLCBkcnVtQ2FwdGlvbl0pO1xuICAgIHRoaXMuZHJhd0RydW1TbGlkZXIoMCk7XG5cbiAgICAvLyA2LiBJbnRlcmFjdGl2ZSBCcmFzcyBIYW5kLUNyYW5rXG4gICAgdGhpcy5jcmFua0NvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigyMzQsIDM0KTtcbiAgICBjb25zdCBjcmFua0RpYWwgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNyYW5rRGlhbC5maWxsU3R5bGUoMHhlOGQ3YjUsIDAuOSk7XG4gICAgY3JhbmtEaWFsLmxpbmVTdHlsZSgzLCAweDZmNGMxOSwgMSk7XG4gICAgY3JhbmtEaWFsLmZpbGxDaXJjbGUoMCwgMCwgNTQpO1xuICAgIGNyYW5rRGlhbC5zdHJva2VDaXJjbGUoMCwgMCwgNTQpO1xuICAgIGNyYW5rRGlhbC5saW5lU3R5bGUoMiwgMHhjNDY4MzUsIDAuNjUpO1xuICAgIGNyYW5rRGlhbC5iZWdpblBhdGgoKTtcbiAgICBjcmFua0RpYWwuYXJjKDAsIDAsIDQyLCAtTWF0aC5QSSAqIDAuNzUsIE1hdGguUEkgKiAwLjQ1LCBmYWxzZSk7XG4gICAgY3JhbmtEaWFsLnN0cm9rZVBhdGgoKTtcblxuICAgIHRoaXMuY3JhbmtBcm0gPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnaGFuZF9jcmFuaycpLnNldE9yaWdpbigwLjUsIDAuODQpLnNldERpc3BsYXlTaXplKDU0LCAxMDgpO1xuICAgIHRoaXMuY3JhbmtIaW50VGV4dCA9IHRoaXMuYWRkLnRleHQoMCwgNjgsICdEUkFHIC8gVEFQJywge1xuICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICBjb2xvcjogJyM2ZjRjMTknLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCdcbiAgICB9KS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgY29uc3QgY3JhbmtIaXQgPSB0aGlzLmFkZC56b25lKDAsIDAsIDEzMiwgMTQ2KS5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgY3JhbmtIaXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAoIXRoaXMucGxheWluZ0FjdGl2ZSkgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHRoaXMuY3VycmVudE1hY2hpbmU/LnJpcC5hY3RpdmUpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5RXJyb3IoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKCF0aGlzLmN1cnJlbnRNYWNoaW5lPy5jYXJkLmxvYWRlZCB8fCB0aGlzLmN1cnJlbnRNYWNoaW5lLmlzQ3JhbmtpbmcgfHwgdGhpcy5jdXJyZW50TWFjaGluZS5zdGFnZUNvbXBsZXRlKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUVycm9yKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuaXNEcmFnZ2luZ0NyYW5rID0gdHJ1ZTtcbiAgICAgIGNvbnN0IHdvcmxkUHQgPSB0aGlzLmdldENyYW5rV29ybGRQb3MoKTtcbiAgICAgIHRoaXMubGFzdERyYWdBbmdsZSA9IE1hdGguYXRhbjIocG9pbnRlci55IC0gd29ybGRQdC55LCBwb2ludGVyLnggLSB3b3JsZFB0LngpO1xuICAgICAgdGhpcy5kcmFnQWNjdW11bGF0ZWRSYWQgPSAwO1xuICAgICAgdGhpcy5sYXN0UmF0Y2hldEJ1Y2tldCA9IDA7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNyYW5rQ29udGFpbmVyLmFkZChbY3JhbmtEaWFsLCB0aGlzLmNyYW5rQXJtLCB0aGlzLmNyYW5rSGludFRleHQsIGNyYW5rSGl0XSk7XG4gICAgdGhpcy5tYWNoaW5lQ29udGFpbmVyLmFkZCh0aGlzLmNyYW5rQ29udGFpbmVyKTtcblxuICAgIC8vIDcuIFB1bmNoLUNhcmQgTG9vbSBSZWFkZXIgU3RyaXBcbiAgICB0aGlzLmxvb21HcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5tYWNoaW5lQ29udGFpbmVyLmFkZCh0aGlzLmxvb21HcmFwaGljcyk7XG5cbiAgICBjb25zdCBjZWxsTmFtZXMgPSBbJzgnLCAnNCcsICcyJywgJzEnLCAnQUREJywgJ0xPT1AnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNlbGxOYW1lcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgY3ggPSAtMjE1ICsgaSAqIDYyO1xuICAgICAgY29uc3QgbGJsID0gdGhpcy5hZGQudGV4dChjeCwgMTc0LCBjZWxsTmFtZXNbaV0sIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjNGEzNTIwJyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCdcbiAgICAgIH0pLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgICB0aGlzLmxvb21MYWJlbHMucHVzaChsYmwpO1xuICAgICAgdGhpcy5tYWNoaW5lQ29udGFpbmVyLmFkZChsYmwpO1xuICAgIH1cblxuICAgIC8vIDguIFBhcGVyIFJpcCAmIFN0aXRjaC1NZW5kaW5nIE92ZXJsYXlcbiAgICB0aGlzLnJpcEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnJpcEFsZXJ0VGV4dCA9IHRoaXMuYWRkLnRleHQoLTYwLCAxMDgsICdURUFSISBEUkFHIEFDUk9TUyBUTyBTVElUQ0gnLCB7XG4gICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjYTgyYzJjJyxcbiAgICAgIHBhZGRpbmc6IHsgeDogOCwgeTogMyB9LFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCdcbiAgICB9KS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy5yaXBab25lID0gdGhpcy5hZGQuem9uZSgtNjAsIDE0OCwgMjIwLCA5Nikuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMucmlwWm9uZS5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5jdXJyZW50TWFjaGluZT8ucmlwLmFjdGl2ZSkgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5pc1N0aXRjaGluZyA9IHRydWU7XG4gICAgICB0aGlzLmxhc3RTdGl0Y2hZID0gcG9pbnRlci55O1xuICAgICAgLy8gQWNjZXNzaWJsZSB0YXAgcHJvZ3Jlc3MgYXMgd2VsbCBhcyBzbW9vdGggZHJhZyBzdGl0Y2hpbmdcbiAgICAgIHRoaXMuZXZlbnRzQnVzLmVtaXQoJ3JpcDpzdGl0Y2gnLCAwLjI4KTtcbiAgICAgIHRoaXMuc3Bhd25TcGFya3MoLTYwLCAxNDgsIDB4ZjdkOTgyLCA2KTtcbiAgICB9KTtcblxuICAgIHRoaXMubWFjaGluZUNvbnRhaW5lci5hZGQoW3RoaXMucmlwR3JhcGhpY3MsIHRoaXMucmlwQWxlcnRUZXh0LCB0aGlzLnJpcFpvbmVdKTtcblxuICAgIC8vIDkuIFNwYXJrIHBhcnRpY2xlcyAmIEdvbGQgV2F4IFNlYWxcbiAgICB0aGlzLnNwYXJrR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMubWFjaGluZUNvbnRhaW5lci5hZGQodGhpcy5zcGFya0dyYXBoaWNzKTtcblxuICAgIHRoaXMuc2VhbFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdnb2xkX3dheF9zZWFsJykuc2V0RGlzcGxheVNpemUoMTkwLCAxOTApLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMubWFjaGluZUNvbnRhaW5lci5hZGQodGhpcy5zZWFsU3ByaXRlKTtcblxuICAgIC8vIEdsb2JhbCBwb2ludGVyIG1vdmUgLyB1cCBmb3IgY3JhbmsgZHJhZ2dpbmcgJiByaXAgc3RpdGNoaW5nXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLmlzRHJhZ2dpbmdDcmFuayAmJiBwb2ludGVyLmlzRG93bikge1xuICAgICAgICBjb25zdCB3b3JsZFB0ID0gdGhpcy5nZXRDcmFua1dvcmxkUG9zKCk7XG4gICAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5hdGFuMihwb2ludGVyLnkgLSB3b3JsZFB0LnksIHBvaW50ZXIueCAtIHdvcmxkUHQueCk7XG4gICAgICAgIGxldCBkZWx0YSA9IGFuZ2xlIC0gdGhpcy5sYXN0RHJhZ0FuZ2xlO1xuICAgICAgICBpZiAoZGVsdGEgPiBNYXRoLlBJKSBkZWx0YSAtPSBNYXRoLlBJICogMjtcbiAgICAgICAgaWYgKGRlbHRhIDwgLU1hdGguUEkpIGRlbHRhICs9IE1hdGguUEkgKiAyO1xuICAgICAgICB0aGlzLmxhc3REcmFnQW5nbGUgPSBhbmdsZTtcblxuICAgICAgICAvLyBGb3J3YXJkIGNsb2Nrd2lzZSByb3RhdGlvbiAocG9zaXRpdmUgZGVsdGEpXG4gICAgICAgIGNvbnN0IHN0ZXAgPSBNYXRoLmFicyhkZWx0YSk7XG4gICAgICAgIHRoaXMuZHJhZ0FjY3VtdWxhdGVkUmFkICs9IHN0ZXA7XG4gICAgICAgIHRoaXMuY3JhbmtBcm0ucm90YXRpb24gKz0gZGVsdGE7XG4gICAgICAgIHRoaXMuc3RlcHBlZERydW0ueSA9IDI4ICsgTWF0aC5zaW4odGhpcy5kcmFnQWNjdW11bGF0ZWRSYWQgKiA0KSAqIDI7XG4gICAgICAgIHRoaXMubGVmdFBpbmlvbi5yb3RhdGlvbiArPSBkZWx0YSAqIDEuMztcbiAgICAgICAgdGhpcy5yaWdodFBpbmlvbi5yb3RhdGlvbiAtPSBkZWx0YSAqIDEuMztcblxuICAgICAgICBjb25zdCBidWNrZXQgPSBNYXRoLmZsb29yKHRoaXMuZHJhZ0FjY3VtdWxhdGVkUmFkIC8gMC41NSk7XG4gICAgICAgIGlmIChidWNrZXQgPiB0aGlzLmxhc3RSYXRjaGV0QnVja2V0KSB7XG4gICAgICAgICAgdGhpcy5sYXN0UmF0Y2hldEJ1Y2tldCA9IGJ1Y2tldDtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlSYXRjaGV0KCk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAodGhpcy5kcmFnQWNjdW11bGF0ZWRSYWQgPj0gTWF0aC5QSSAqIDEuMTUpIHtcbiAgICAgICAgICB0aGlzLmlzRHJhZ2dpbmdDcmFuayA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMuZHJhZ0FjY3VtdWxhdGVkUmFkID0gMDtcbiAgICAgICAgICB0aGlzLmV2ZW50c0J1cy5lbWl0KCdtYWNoaW5lOnJlcXVlc3QtY3JhbmsnKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5pc1N0aXRjaGluZyAmJiBwb2ludGVyLmlzRG93biAmJiB0aGlzLmN1cnJlbnRNYWNoaW5lPy5yaXAuYWN0aXZlKSB7XG4gICAgICAgIGNvbnN0IGR5ID0gTWF0aC5hYnMocG9pbnRlci55IC0gdGhpcy5sYXN0U3RpdGNoWSk7XG4gICAgICAgIGlmIChkeSA+IDYpIHtcbiAgICAgICAgICB0aGlzLmxhc3RTdGl0Y2hZID0gcG9pbnRlci55O1xuICAgICAgICAgIHRoaXMuZXZlbnRzQnVzLmVtaXQoJ3JpcDpzdGl0Y2gnLCBNYXRoLm1pbigwLjI0LCBkeSAvIDExMCkpO1xuICAgICAgICAgIHRoaXMuc3Bhd25TcGFya3MoLTYwICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjgsIDEyNSArIE1hdGgucmFuZG9tKCkgKiA0NCwgMHhmZmQxNjYsIDQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5pc0RyYWdnaW5nQ3JhbmspIHtcbiAgICAgICAgdGhpcy5pc0RyYWdnaW5nQ3JhbmsgPSBmYWxzZTtcbiAgICAgICAgLy8gSWYgcGxheWVyIHRhcHBlZCB0aGUgY3JhbmsgKHNtYWxsIG1vdmVtZW50KSwgdHJpZ2dlciBhIGZ1bGwgYW5pbWF0ZWQgY3JhbmshXG4gICAgICAgIGlmICh0aGlzLmRyYWdBY2N1bXVsYXRlZFJhZCA8IDAuMzUpIHtcbiAgICAgICAgICB0aGlzLmV2ZW50c0J1cy5lbWl0KCdtYWNoaW5lOnJlcXVlc3QtY3JhbmsnKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmRyYWdBY2N1bXVsYXRlZFJhZCA9IDA7XG4gICAgICB9XG4gICAgICB0aGlzLmlzU3RpdGNoaW5nID0gZmFsc2U7XG4gICAgfSk7XG5cbiAgICAvLyBXZWJHTCBjb250ZXh0IGxvc3Mgc2FmZXR5XG4gICAgdGhpcy5nYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmxheW91dFNjZW5lKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICBjb25zdCBvblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRTY2VuZShnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmRyYXdMb29tU3RyaXAoKTtcbiAgICB0aGlzLmV2ZW50c0J1cy5lbWl0KCdzY2VuZTpyZWFkeScpO1xuICB9XG5cbiAgcHVibGljIHNldFBsYXlpbmdBY3RpdmUoYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5aW5nQWN0aXZlID0gYWN0aXZlO1xuICB9XG5cbiAgcHVibGljIHN5bmNTdGF0ZShtYWNoaW5lOiBNYWNoaW5lU3RhdGUsIHN0YWdlOiBTdGFnZUNvbmZpZyk6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudE1hY2hpbmUgPSBtYWNoaW5lO1xuICAgIHRoaXMuY3VycmVudFN0YWdlID0gc3RhZ2U7XG5cbiAgICAvLyBVcGRhdGUgZGlnaXRzXG4gICAgY29uc3QgY2xhbXBlZFkgPSBNYXRoLm1heCgwLCBNYXRoLm1pbig5OTksIE1hdGguZmxvb3IobWFjaGluZS52YWx1ZVkpKSk7XG4gICAgY29uc3QgaCA9IE1hdGguZmxvb3IoY2xhbXBlZFkgLyAxMDApICUgMTA7XG4gICAgY29uc3QgdCA9IE1hdGguZmxvb3IoY2xhbXBlZFkgLyAxMCkgJSAxMDtcbiAgICBjb25zdCB1ID0gY2xhbXBlZFkgJSAxMDtcbiAgICBjb25zdCBkaWdpdHMgPSBbaCwgdCwgdV07XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgaWYgKHRoaXMud2hlZWxzW2ldKSB7XG4gICAgICAgIHRoaXMud2hlZWxzW2ldLmN1cnJlbnRWYWx1ZSA9IGRpZ2l0c1tpXTtcbiAgICAgICAgdGhpcy53aGVlbHNbaV0uZGlnaXRUZXh0LnNldFRleHQoU3RyaW5nKGRpZ2l0c1tpXSkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLmRpZmZDb250YWluZXIpIHtcbiAgICAgIHRoaXMuZGlmZkNvbnRhaW5lci5zZXRWaXNpYmxlKHN0YWdlLnVzZURpZmZSZWdpc3Rlcik7XG4gICAgICB0aGlzLmRpZmZEaWdpdFRleHQuc2V0VGV4dChTdHJpbmcobWFjaGluZS52YWx1ZUQxKSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMubG9vbUxhYmVscy5sZW5ndGggPj0gNikge1xuICAgICAgdGhpcy5sb29tTGFiZWxzWzRdLnNldFRleHQoc3RhZ2UuYWRkUGluTGFiZWwpO1xuICAgIH1cblxuICAgIGNvbnN0IG9wVmFsID0gdGhpcy5nZXRDYXJkT3BlcmFuZFZhbHVlKCk7XG4gICAgdGhpcy5kcmF3RHJ1bVNsaWRlcihtYWNoaW5lLmNhcmQubG9hZGVkID8gb3BWYWwgOiAwKTtcbiAgICB0aGlzLmRyYXdMb29tU3RyaXAoKTtcbiAgICB0aGlzLmRyYXdSaXBPdmVybGF5KCk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNyYW5rQW5pbWF0aW9uKHVuaXRzQ2FycmllZDogYm9vbGVhbiwgdGVuc0NhcnJpZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmNyYW5rQW5pbUFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5jcmFua0FuaW1Qcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5hdWRpby5wbGF5R2VhckNsYW5rKCk7XG5cbiAgICBpZiAodW5pdHNDYXJyaWVkICYmIHRoaXMuY2FycnlQaW5zWzFdKSB7XG4gICAgICB0aGlzLnRyaWdnZXJDYXJyeVBpblZpc3VhbCh0aGlzLmNhcnJ5UGluc1sxXSwgNTAsIC05OCk7XG4gICAgfVxuICAgIGlmICh0ZW5zQ2FycmllZCAmJiB0aGlzLmNhcnJ5UGluc1swXSkge1xuICAgICAgdGhpcy50cmlnZ2VyQ2FycnlQaW5WaXN1YWwodGhpcy5jYXJyeVBpbnNbMF0sIC0xMDAsIC05OCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlTZWFsQW5pbWF0aW9uKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zZWFsU3ByaXRlKSByZXR1cm47XG4gICAgdGhpcy5zZWFsU3ByaXRlLnNldFZpc2libGUodHJ1ZSk7XG4gICAgdGhpcy5zZWFsU3ByaXRlLnNldFNjYWxlKDEuOCk7XG4gICAgdGhpcy5zZWFsU3ByaXRlLnNldEFscGhhKDApO1xuICAgIHRoaXMuc2VhbFNwcml0ZS5zZXRSb3RhdGlvbigtMC4yOCk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5zZWFsU3ByaXRlLFxuICAgICAgc2NhbGVYOiAwLjM4LFxuICAgICAgc2NhbGVZOiAwLjM4LFxuICAgICAgYWxwaGE6IDEsXG4gICAgICByb3RhdGlvbjogMCxcbiAgICAgIGR1cmF0aW9uOiAzODAsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTQwLCAwLjAwNCk7XG4gICAgICAgIHRoaXMuc3Bhd25TcGFya3MoMCwgMCwgMHhmN2Q5ODIsIDI2KTtcbiAgICAgICAgdGhpcy5zcGF3blNwYXJrcygwLCAwLCAweGM0NjgzNSwgMTQpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGhpZGVTZWFsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNlYWxTcHJpdGUpIHtcbiAgICAgIHRoaXMuc2VhbFNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVEdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsIGR0KSk7XG5cbiAgICAvLyBHZW50bGUgaWRsZSBhbmltYXRpb24gb24gdGl0bGUgc2NyZWVuIG9yIHdhaXRpbmdcbiAgICBpZiAoIXRoaXMucGxheWluZ0FjdGl2ZSkge1xuICAgICAgdGhpcy5pZGxlQW5nbGUgKz0gc2FmZUR0ICogMC40NTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy53aGVlbHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgdGhpcy53aGVlbHNbaV0uZ2Vhci5yb3RhdGlvbiA9IHRoaXMuaWRsZUFuZ2xlICogKGkgJSAyID09PSAwID8gMSA6IC0xKTtcbiAgICAgIH1cbiAgICAgIHRoaXMubGVmdFBpbmlvbi5yb3RhdGlvbiA9IC10aGlzLmlkbGVBbmdsZSAqIDEuNDtcbiAgICAgIHRoaXMucmlnaHRQaW5pb24ucm90YXRpb24gPSB0aGlzLmlkbGVBbmdsZSAqIDEuNDtcbiAgICAgIHRoaXMuY3JhbmtBcm0ucm90YXRpb24gPSBNYXRoLnNpbih0aGlzLmlkbGVBbmdsZSAqIDEuNSkgKiAwLjM1O1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEFjdGl2ZSBjcmFuayBjeWNsZSBhbmltYXRpb25cbiAgICBpZiAodGhpcy5jcmFua0FuaW1BY3RpdmUpIHtcbiAgICAgIHRoaXMuY3JhbmtBbmltUHJvZ3Jlc3MgKz0gc2FmZUR0IC8gMC41MjtcbiAgICAgIGNvbnN0IHAgPSBNYXRoLm1pbigxLCB0aGlzLmNyYW5rQW5pbVByb2dyZXNzKTtcbiAgICAgIGNvbnN0IHNwZWVkID0gTWF0aC5zaW4ocCAqIE1hdGguUEkpICogc2FmZUR0ICogMTI7XG5cbiAgICAgIHRoaXMuY3JhbmtBcm0ucm90YXRpb24gKz0gc2FmZUR0ICogTWF0aC5QSSAqIDMuODU7XG4gICAgICB0aGlzLmxlZnRQaW5pb24ucm90YXRpb24gKz0gc3BlZWQgKiAxLjI7XG4gICAgICB0aGlzLnJpZ2h0UGluaW9uLnJvdGF0aW9uIC09IHNwZWVkICogMS4yO1xuICAgICAgdGhpcy53aGVlbHNbMl0uZ2Vhci5yb3RhdGlvbiArPSBzcGVlZDtcbiAgICAgIHRoaXMud2hlZWxzWzFdLmdlYXIucm90YXRpb24gLT0gc3BlZWQgKiAwLjM1O1xuICAgICAgdGhpcy53aGVlbHNbMF0uZ2Vhci5yb3RhdGlvbiArPSBzcGVlZCAqIDAuMTU7XG4gICAgICBpZiAodGhpcy5kaWZmQ29udGFpbmVyLnZpc2libGUpIHtcbiAgICAgICAgdGhpcy5kaWZmR2Vhci5yb3RhdGlvbiAtPSBzcGVlZCAqIDAuODU7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuZHJ1bU9mZnNldFggPSBNYXRoLnNpbihwICogTWF0aC5QSSAqIDYpICogMi41O1xuICAgICAgdGhpcy5zdGVwcGVkRHJ1bS54ID0gLTQ1ICsgdGhpcy5kcnVtT2Zmc2V0WDtcbiAgICAgIHRoaXMuY2FyZFNsaWRlT2Zmc2V0ID0gTWF0aC5zaW4ocCAqIE1hdGguUEkpICogMTQ7XG4gICAgICB0aGlzLmRyYXdMb29tU3RyaXAoKTtcblxuICAgICAgaWYgKHAgPj0gMSkge1xuICAgICAgICB0aGlzLmNyYW5rQW5pbUFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICB0aGlzLnN0ZXBwZWREcnVtLnggPSAtNDU7XG4gICAgICAgIHRoaXMuY2FyZFNsaWRlT2Zmc2V0ID0gMDtcbiAgICAgICAgdGhpcy5kcmF3TG9vbVN0cmlwKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGNhcnJ5IHBpbiBraWNrIGFuaW1hdGlvbnNcbiAgICBmb3IgKGNvbnN0IGNwIG9mIHRoaXMuY2FycnlQaW5zKSB7XG4gICAgICBpZiAoY3Aua2lja1RpbWVyID4gMCkge1xuICAgICAgICBjcC5raWNrVGltZXIgPSBNYXRoLm1heCgwLCBjcC5raWNrVGltZXIgLSBzYWZlRHQpO1xuICAgICAgICBjb25zdCB0ID0gY3Aua2lja1RpbWVyIC8gMC44NTtcbiAgICAgICAgY3AucGluaW9uLnJvdGF0aW9uICs9IHNhZmVEdCAqIDkgKiB0O1xuICAgICAgICBjcC5wYXdsLnJvdGF0aW9uID0gLU1hdGguc2luKHQgKiBNYXRoLlBJKSAqIDAuNTU7XG4gICAgICAgIGNwLmJhZGdlQmcuc2V0QWxwaGEoMC4zICsgMC43ICogdCk7XG4gICAgICAgIGNwLmJhZGdlVGV4dC5zZXRBbHBoYSgwLjM1ICsgMC42NSAqIHQpO1xuICAgICAgICBjcC5iYWRnZUJnLnNldFNjYWxlKDEgKyAwLjI1ICogTWF0aC5zaW4odCAqIE1hdGguUEkpKTtcbiAgICAgICAgaWYgKGNwLmtpY2tUaW1lciA9PT0gMCkge1xuICAgICAgICAgIHRoaXMuZHJhd0NhcnJ5UGF3bChjcC5wYXdsLCBmYWxzZSk7XG4gICAgICAgICAgY3AuYmFkZ2VCZy5zZXRTY2FsZSgxKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSByaXAgcHVsc2UgJiB0aW1lciB2aXN1YWxcbiAgICBpZiAodGhpcy5jdXJyZW50TWFjaGluZT8ucmlwLmFjdGl2ZSkge1xuICAgICAgdGhpcy5yaXBQdWxzZSArPSBzYWZlRHQgKiA2O1xuICAgICAgdGhpcy5kcmF3UmlwT3ZlcmxheSgpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBicmFzcyBzcGFya3NcbiAgICB0aGlzLnVwZGF0ZVNwYXJrcyhzYWZlRHQpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkZWx0YSAvIDEwMDApO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyQ2FycnlQaW5WaXN1YWwoY3A6IENhcnJ5UGluVmlzdWFsLCB4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNwLmtpY2tUaW1lciA9IDAuODU7XG4gICAgdGhpcy5kcmF3Q2FycnlQYXdsKGNwLnBhd2wsIHRydWUpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNhcnJ5UGluKCk7XG4gICAgdGhpcy5zcGF3blNwYXJrcyh4LCB5LCAweGZmZDE2NiwgMTIpO1xuICAgIHRoaXMuc3Bhd25TcGFya3MoeCwgeSwgMHhjNDY4MzUsIDYpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2FycnlQYXdsKGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcywgbGl0OiBib29sZWFuKTogdm9pZCB7XG4gICAgZy5jbGVhcigpO1xuICAgIGcuZmlsbFN0eWxlKGxpdCA/IDB4ZmZkMTY2IDogMHhjNDY4MzUsIDEpO1xuICAgIGcubGluZVN0eWxlKDIsIDB4M2IyNjE0LCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgtNiwgLTI0LCAxMiwgMzAsIDUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoLTYsIC0yNCwgMTIsIDMwLCA1KTtcbiAgICBnLmZpbGxTdHlsZSgweDJhMWYxNiwgMSk7XG4gICAgZy5maWxsQ2lyY2xlKDAsIDAsIDMuNSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDaGFzc2lzUGxhdGUoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuY2hhc3Npc0dyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIC8vIE1haW4gc2NoZW1hdGljIGJhY2tkcm9wIGNhcmQgaW5zaWRlIHRoZSBkZXNrXG4gICAgZy5maWxsU3R5bGUoMHhmOGVmZGMsIDAuODQpO1xuICAgIGcubGluZVN0eWxlKDMsIDB4NmY0YzE5LCAwLjkpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KC0zMDYsIC0xOTYsIDYxMiwgNDA0LCAxNik7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCgtMzA2LCAtMTk2LCA2MTIsIDQwNCwgMTYpO1xuXG4gICAgLy8gSW5uZXIgYnJhc3MgaGFpcmxpbmUgYm9yZGVyXG4gICAgZy5saW5lU3R5bGUoMS41LCAweGM5OWE0NSwgMC43NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCgtMjk4LCAtMTg4LCA1OTYsIDM4OCwgMTIpO1xuXG4gICAgLy8gU3VidGxlIHNjaGVtYXRpYyBndWlkZSBsaW5lcyBjb25uZWN0aW5nIERydW0gLT4gV2hlZWxzIGFuZCBMb29tIC0+IERydW1cbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4OGM2YTM4LCAwLjQ1KTtcbiAgICBnLnN0cm9rZUxpbmVTaGFwZShuZXcgUGhhc2VyLkdlb20uTGluZSgtNDUsIDk2LCAtNDUsIDExNCkpO1xuICAgIGcuc3Ryb2tlTGluZVNoYXBlKG5ldyBQaGFzZXIuR2VvbS5MaW5lKC00NSwgLTI0LCAxMjUsIC0yNCkpO1xuICAgIGcuc3Ryb2tlTGluZVNoYXBlKG5ldyBQaGFzZXIuR2VvbS5MaW5lKDEyNSwgLTI0LCAxMjUsIC0zNCkpO1xuXG4gICAgLy8gQ29ybmVyIGJyYXNzIHJpdmV0c1xuICAgIGNvbnN0IHJpdmV0cyA9IFtcbiAgICAgIFstMjkwLCAtMTgwXSwgWzI5MCwgLTE4MF0sIFstMjkwLCAxOTJdLCBbMjkwLCAxOTJdXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IFtyeCwgcnldIG9mIHJpdmV0cykge1xuICAgICAgZy5maWxsU3R5bGUoMHhiODg3M2IsIDEpO1xuICAgICAgZy5saW5lU3R5bGUoMS41LCAweDRhMzIxMiwgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUocngsIHJ5LCA1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHJ4LCByeSwgNSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RHJ1bVNsaWRlcihvcGVyYW5kVmFsdWU6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmRydW1TbGlkZXI7XG4gICAgZy5jbGVhcigpO1xuICAgIGlmIChvcGVyYW5kVmFsdWUgPD0gMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWluKDksIE1hdGgubWF4KDEsIG9wZXJhbmRWYWx1ZSkpO1xuICAgIGNvbnN0IGZyYWMgPSAoY2xhbXBlZCAtIDEpIC8gODtcbiAgICBjb25zdCB4UG9zID0gLTEyNiArIGZyYWMgKiAxNjI7XG5cbiAgICBnLmZpbGxTdHlsZSgweGM0NjgzNSwgMC45NSk7XG4gICAgZy5saW5lU3R5bGUoMiwgMHgyYTFmMTYsIDEpO1xuICAgIGcuZmlsbFRyaWFuZ2xlKHhQb3MsIC0xOCwgeFBvcyAtIDcsIC0zMCwgeFBvcyArIDcsIC0zMCk7XG4gICAgZy5zdHJva2VUcmlhbmdsZSh4UG9zLCAtMTgsIHhQb3MgLSA3LCAtMzAsIHhQb3MgKyA3LCAtMzApO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TG9vbVN0cmlwKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmxvb21HcmFwaGljcztcbiAgICBpZiAoIWcpIHJldHVybjtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCBsb2FkZWQgPSB0aGlzLmN1cnJlbnRNYWNoaW5lPy5jYXJkLmxvYWRlZCA/PyBmYWxzZTtcbiAgICBjb25zdCBiaXRzID0gdGhpcy5jdXJyZW50TWFjaGluZT8uY2FyZC5iaXRzID8/IFtmYWxzZSwgZmFsc2UsIGZhbHNlLCBmYWxzZV07XG4gICAgY29uc3QgYWRkT3AgPSB0aGlzLmN1cnJlbnRNYWNoaW5lPy5jYXJkLmFkZE9wID8/IGZhbHNlO1xuICAgIGNvbnN0IGxvb3BPcCA9IHRoaXMuY3VycmVudE1hY2hpbmU/LmNhcmQubG9vcE9wID8/IGZhbHNlO1xuXG4gICAgLy8gQnJhc3Mgcm9sbGVyIGZyYW1lXG4gICAgZy5maWxsU3R5bGUoMHg2ZjRjMTksIDEpO1xuICAgIGcubGluZVN0eWxlKDIsIDB4MmExZjE2LCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgtMjc2LCAxMTQsIDE2LCA3NCwgNik7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCgtMjc2LCAxMTQsIDE2LCA3NCwgNik7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoMTQyLCAxMTQsIDE2LCA3NCwgNik7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCgxNDIsIDExNCwgMTYsIDc0LCA2KTtcblxuICAgIC8vIFBhcGVyIHB1bmNoIGNhcmQgc3RyaXBcbiAgICBjb25zdCBzdHJpcFggPSAtMjYwICsgdGhpcy5jYXJkU2xpZGVPZmZzZXQgKiAwLjI1O1xuICAgIGcuZmlsbFN0eWxlKGxvYWRlZCA/IDB4ZjNlMmJjIDogMHhlNWQ3YmEsIGxvYWRlZCA/IDEgOiAwLjY1KTtcbiAgICBnLmxpbmVTdHlsZSgyLCBsb2FkZWQgPyAweDhjNmEzOCA6IDB4YTg5MjZkLCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChzdHJpcFgsIDExOCwgNDAyLCA2NiwgNCk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChzdHJpcFgsIDExOCwgNDAyLCA2NiwgNCk7XG5cbiAgICAvLyA2IGJpbmFyeSBob2xlczogWzgsIDQsIDIsIDEsIEFERCwgTE9PUF1cbiAgICBjb25zdCBzdGF0ZXMgPSBbYml0c1szXSwgYml0c1syXSwgYml0c1sxXSwgYml0c1swXSwgYWRkT3AsIGxvb3BPcF07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIGNvbnN0IGN4ID0gLTIxNSArIGkgKiA2MjtcbiAgICAgIGNvbnN0IGN5ID0gMTQ4O1xuICAgICAgY29uc3QgaXNIb2xlID0gc3RhdGVzW2ldO1xuXG4gICAgICAvLyBIb2xlIG9yIHNvbGlkIHBhcGVyXG4gICAgICBpZiAoaXNIb2xlKSB7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4MjMxODBmLCAxKTtcbiAgICAgICAgZy5saW5lU3R5bGUoMiwgbG9hZGVkID8gMHhlMGIzNTQgOiAweDhjNmEzOCwgMSk7XG4gICAgICAgIGcuZmlsbENpcmNsZShjeCwgY3ksIDEyKTtcbiAgICAgICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCAxMik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnLmxpbmVTdHlsZSgxLjUsIDB4YTE4NDU1LCAwLjcpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShjeCwgY3ksIDExKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2Vuc2luZyBwaW4gYWJvdmUgZWFjaCBjZWxsXG4gICAgICBjb25zdCBwaW5Ecm9wID0gbG9hZGVkICYmIGlzSG9sZSA/IDE2IDogMDtcbiAgICAgIGcuZmlsbFN0eWxlKGxvYWRlZCAmJiBpc0hvbGUgPyAweGY3ZDk4MiA6IDB4OWI3YTQ4LCAxKTtcbiAgICAgIGcubGluZVN0eWxlKDEuNSwgMHgyYTFmMTYsIDEpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QoY3ggLSA0LCAxMDIgKyBwaW5Ecm9wLCA4LCAyMiwgMyk7XG4gICAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGN4IC0gNCwgMTAyICsgcGluRHJvcCwgOCwgMjIsIDMpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1JpcE92ZXJsYXkoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMucmlwR3JhcGhpY3M7XG4gICAgaWYgKCFnKSByZXR1cm47XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgcmlwID0gdGhpcy5jdXJyZW50TWFjaGluZT8ucmlwO1xuICAgIGlmICghcmlwIHx8ICFyaXAuYWN0aXZlKSB7XG4gICAgICB0aGlzLnJpcEFsZXJ0VGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnJpcEFsZXJ0VGV4dC5zZXRWaXNpYmxlKHRydWUpO1xuICAgIGNvbnN0IHB1bHNlQWxwaGEgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMucmlwUHVsc2UpO1xuXG4gICAgLy8gR2xvd2luZyByZWQgd2FybmluZyBib3ggYXJvdW5kIHRlYXJcbiAgICBnLmZpbGxTdHlsZSgweGE4MmMyYywgMC4xOCAqIHB1bHNlQWxwaGEpO1xuICAgIGcubGluZVN0eWxlKDIuNSwgMHhkNjM2MzYsIHB1bHNlQWxwaGEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KC0xMDUsIDExNiwgOTAsIDcwLCA4KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KC0xMDUsIDExNiwgOTAsIDcwLCA4KTtcblxuICAgIC8vIEphZ2dlZCBwYXBlciB0ZWFyIGxpbmUgYXQgeCA9IC02MFxuICAgIGNvbnN0IHRlYXJQdHMgPSBbXG4gICAgICBbLTYwLCAxMThdLCBbLTY2LCAxMzBdLCBbLTU0LCAxNDJdLCBbLTY1LCAxNTZdLCBbLTU1LCAxNjhdLCBbLTYwLCAxODRdXG4gICAgXTtcbiAgICBnLmxpbmVTdHlsZSg0LCAweDJhMWYxNiwgMC45NSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyh0ZWFyUHRzWzBdWzBdLCB0ZWFyUHRzWzBdWzFdKTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHRlYXJQdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGcubGluZVRvKHRlYXJQdHNbaV1bMF0sIHRlYXJQdHNbaV1bMV0pO1xuICAgIH1cbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIGcubGluZVN0eWxlKDIsIDB4ZmY2YjZiLCBwdWxzZUFscGhhKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIERyYXcgZ29sZGVuIGNyb3NzLXN0aXRjaGVzIHByb3BvcnRpb25hbCB0byByaXAucHJvZ3Jlc3NcbiAgICBjb25zdCB0b3RhbFN0aXRjaGVzID0gNTtcbiAgICBjb25zdCBjb21wbGV0ZWQgPSBNYXRoLmZsb29yKHJpcC5wcm9ncmVzcyAqIHRvdGFsU3RpdGNoZXMpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdG90YWxTdGl0Y2hlczsgaSsrKSB7XG4gICAgICBjb25zdCBzeSA9IDEyNiArIGkgKiAxMjtcbiAgICAgIGlmIChpIDwgY29tcGxldGVkKSB7XG4gICAgICAgIGcubGluZVN0eWxlKDMsIDB4ZjdkOTgyLCAxKTtcbiAgICAgICAgZy5zdHJva2VMaW5lU2hhcGUobmV3IFBoYXNlci5HZW9tLkxpbmUoLTcyLCBzeSAtIDQsIC00OCwgc3kgKyA0KSk7XG4gICAgICAgIGcuc3Ryb2tlTGluZVNoYXBlKG5ldyBQaGFzZXIuR2VvbS5MaW5lKC03Miwgc3kgKyA0LCAtNDgsIHN5IC0gNCkpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZy5maWxsU3R5bGUoMHhmZmQxNjYsIHB1bHNlQWxwaGEpO1xuICAgICAgICBnLmZpbGxDaXJjbGUoLTYwLCBzeSwgMy41KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDb3VudGRvd24gYmFyIHVuZGVyIHRoZSBzdHJpcFxuICAgIGNvbnN0IHJhdGlvID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgcmlwLnRpbWVSZW1haW5pbmcgLyByaXAubWF4VGltZSkpO1xuICAgIGcuZmlsbFN0eWxlKDB4MmExZjE2LCAwLjg1KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgtMTMwLCAxODgsIDE0MCwgMTAsIDUpO1xuICAgIGcuZmlsbFN0eWxlKHJhdGlvID4gMC4zNSA/IDB4ZjdkOTgyIDogMHhlNjM5NDYsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KC0xMjgsIDE5MCwgTWF0aC5tYXgoNCwgMTM2ICogcmF0aW8pLCA2LCAzKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TcGFya3MoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BlZWQgPSA0NSArIE1hdGgucmFuZG9tKCkgKiAxMTU7XG4gICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSAyMCxcbiAgICAgICAgbGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjMsXG4gICAgICAgIG1heExpZmU6IDAuNzUsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzaXplOiAyLjUgKyBNYXRoLnJhbmRvbSgpICogMi41XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNwYXJrcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuc3BhcmtHcmFwaGljcztcbiAgICBpZiAoIWcpIHJldHVybjtcbiAgICBnLmNsZWFyKCk7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBzLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocy5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHMueCArPSBzLnZ4ICogZHQ7XG4gICAgICBzLnkgKz0gcy52eSAqIGR0O1xuICAgICAgcy52eSArPSAxOTAgKiBkdDtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgcy5saWZlIC8gcy5tYXhMaWZlKTtcbiAgICAgIGcuZmlsbFN0eWxlKHMuY29sb3IsIGFscGhhKTtcbiAgICAgIGcuZmlsbENpcmNsZShzLngsIHMueSwgcy5zaXplICogYWxwaGEpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q2FyZE9wZXJhbmRWYWx1ZSgpOiBudW1iZXIge1xuICAgIGlmICghdGhpcy5jdXJyZW50TWFjaGluZSkgcmV0dXJuIDA7XG4gICAgY29uc3QgYiA9IHRoaXMuY3VycmVudE1hY2hpbmUuY2FyZC5iaXRzO1xuICAgIHJldHVybiAoYlswXSA/IDEgOiAwKSArIChiWzFdID8gMiA6IDApICsgKGJbMl0gPyA0IDogMCkgKyAoYlszXSA/IDggOiAwKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3JhbmtXb3JsZFBvcygpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7XG4gICAgICB4OiB0aGlzLm1hY2hpbmVDb250YWluZXIueCArIHRoaXMuY3JhbmtDb250YWluZXIueCAqIHRoaXMubWFjaGluZUNvbnRhaW5lci5zY2FsZVgsXG4gICAgICB5OiB0aGlzLm1hY2hpbmVDb250YWluZXIueSArIHRoaXMuY3JhbmtDb250YWluZXIueSAqIHRoaXMubWFjaGluZUNvbnRhaW5lci5zY2FsZVlcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZ0ltYWdlIHx8ICF0aGlzLm1hY2hpbmVDb250YWluZXIpIHJldHVybjtcblxuICAgIC8vIENvdmVyIGJhY2tncm91bmQgY2xlYW5seVxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3aWR0aCAvIDIwNDgsIGhlaWdodCAvIDEwMjQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3aWR0aCAvIDIsIGhlaWdodCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IHdpZHRoIDwgaGVpZ2h0IHx8IHdpZHRoIDw9IDcyMDtcbiAgICBjb25zdCBpc1Nob3J0TGFuZHNjYXBlID0gIWlzUG9ydHJhaXQgJiYgaGVpZ2h0IDw9IDQ2MDtcblxuICAgIGxldCBhdmFpbExlZnQ6IG51bWJlcjtcbiAgICBsZXQgYXZhaWxUb3A6IG51bWJlcjtcbiAgICBsZXQgYXZhaWxSaWdodDogbnVtYmVyO1xuICAgIGxldCBhdmFpbEJvdHRvbTogbnVtYmVyO1xuXG4gICAgaWYgKGlzUG9ydHJhaXQpIHtcbiAgICAgIGF2YWlsTGVmdCA9IDEwO1xuICAgICAgYXZhaWxUb3AgPSAxMDQ7XG4gICAgICBhdmFpbFJpZ2h0ID0gd2lkdGggLSAxMDtcbiAgICAgIGF2YWlsQm90dG9tID0gaGVpZ2h0ICogMC41MjtcbiAgICB9IGVsc2UgaWYgKGlzU2hvcnRMYW5kc2NhcGUpIHtcbiAgICAgIGNvbnN0IHBhbmVsVyA9IE1hdGgubWluKDM0MCwgd2lkdGggKiAwLjQzKTtcbiAgICAgIGF2YWlsTGVmdCA9IDEwO1xuICAgICAgYXZhaWxUb3AgPSA3NDtcbiAgICAgIGF2YWlsUmlnaHQgPSB3aWR0aCAtIHBhbmVsVyAtIDE0O1xuICAgICAgYXZhaWxCb3R0b20gPSBoZWlnaHQgLSA4O1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBwYW5lbFcgPSBNYXRoLm1pbigzODQsIHdpZHRoICogMC4zOSk7XG4gICAgICBhdmFpbExlZnQgPSAxNjtcbiAgICAgIGF2YWlsVG9wID0gMTA2O1xuICAgICAgYXZhaWxSaWdodCA9IHdpZHRoIC0gcGFuZWxXIC0gMTg7XG4gICAgICBhdmFpbEJvdHRvbSA9IGhlaWdodCAtIDE2O1xuICAgIH1cblxuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDIyMCwgYXZhaWxSaWdodCAtIGF2YWlsTGVmdCk7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTYwLCBhdmFpbEJvdHRvbSAtIGF2YWlsVG9wKTtcblxuICAgIGNvbnN0IHNjYWxlID0gTWF0aC5taW4oYXZhaWxXIC8gNjMwLCBhdmFpbEggLyA0MjApO1xuICAgIGNvbnN0IGNlbnRlclggPSBhdmFpbExlZnQgKyBhdmFpbFcgLyAyO1xuICAgIGNvbnN0IGNlbnRlclkgPSBhdmFpbFRvcCArIGF2YWlsSCAvIDI7XG5cbiAgICB0aGlzLm1hY2hpbmVDb250YWluZXIuc2V0UG9zaXRpb24oY2VudGVyWCwgY2VudGVyWSkuc2V0U2NhbGUoc2NhbGUpO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IENvbmNlcHRFbnRyeSwgTWFjaGluZVN0YXRlLCBTdGFnZUNvbmZpZyB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IENPTkNFUFRTIH0gZnJvbSAnLi4vZGF0YS9zdGFnZXMnO1xuXG5leHBvcnQgY2xhc3MgV29ya3Nob3BVSSB7XG4gIHByaXZhdGUgYnVzOiBFdmVudEVtaXR0ZXI7XG4gIHByaXZhdGUgaXNUb3VjaERldmljZTogYm9vbGVhbjtcblxuICBwcml2YXRlIHRpdGxlU2NyZWVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLXNjcmVlbicpITtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRvcEh1ZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3AtaHVkJykhO1xuICBwcml2YXRlIGh1ZFN0YWdlVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0YWdlLXRpdGxlJykhO1xuICBwcml2YXRlIGh1ZEZvcm11bGEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWZvcm11bGEnKSE7XG4gIHByaXZhdGUgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIGJ0bkdsb3NzYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHN0ZXBCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RlcC1iYW5uZXInKSE7XG4gIHByaXZhdGUgc3RlcFRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGVwLXRhZycpITtcbiAgcHJpdmF0ZSBzdGVwVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGVwLXRleHQnKSE7XG5cbiAgcHJpdmF0ZSB3b3JrRG9jayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3b3JrLWRvY2snKSE7XG4gIHByaXZhdGUgb3BlcmFuZFJvd1RpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29wZXJhbmQtcm93LXRpdGxlJykhO1xuICBwcml2YXRlIG9wZXJhbmRWYWx1ZVBpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3BlcmFuZC12YWx1ZS1waWxsJykhO1xuICBwcml2YXRlIG9wc1N0YXR1c1BpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3BzLXN0YXR1cy1waWxsJykhO1xuICBwcml2YXRlIG9wQWRkTGJsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29wLWFkZC1sYmwnKSE7XG4gIHByaXZhdGUgYnRuTG9hZENhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxvYWQtY2FyZCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkNyYW5rID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jcmFuaycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc2V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdGFibGVQcm9ncmVzc0xibCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWJsZS1wcm9ncmVzcy1sYmwnKSE7XG4gIHByaXZhdGUgdGFyZ2V0VGFibGVCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhcmdldC10YWJsZS1ib2R5JykhO1xuXG4gIHByaXZhdGUgY29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSE7XG4gIHByaXZhdGUgY29uY2VwdEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWtpY2tlcicpITtcbiAgcHJpdmF0ZSBjb25jZXB0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpITtcbiAgcHJpdmF0ZSBjb25jZXB0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJvZHknKSE7XG4gIHByaXZhdGUgY29uY2VwdFRha2Vhd2F5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGFrZWF3YXknKSE7XG4gIHByaXZhdGUgYnRuQ29uY2VwdE9rID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0LW9rJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBnbG9zc2FyeU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LW1vZGFsJykhO1xuICBwcml2YXRlIGdsb3NzYXJ5TGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1saXN0JykhO1xuICBwcml2YXRlIGJ0bkdsb3NzYXJ5Q2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5LWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjZXJ0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2VydC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBjZXJ0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2VydC10aXRsZScpITtcbiAgcHJpdmF0ZSBjZXJ0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjZXJ0LWJvZHknKSE7XG4gIHByaXZhdGUgY2VydFN0YXRSb3dzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NlcnQtc3RhdC1yb3dzJykhO1xuICBwcml2YXRlIGNlcnRTdGF0Q2FycmllcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjZXJ0LXN0YXQtY2FycmllcycpITtcbiAgcHJpdmF0ZSBjZXJ0U3RhdE1lbmRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NlcnQtc3RhdC1tZW5kcycpITtcbiAgcHJpdmF0ZSBidG5DZXJ0UmVwbGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jZXJ0LXJlcGxheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkNlcnROZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jZXJ0LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGJpdEJ1dHRvbnM6IEhUTUxCdXR0b25FbGVtZW50W10gPSBbXTtcbiAgcHJpdmF0ZSBvcEJ1dHRvbnM6IFJlY29yZDwnYWRkJyB8ICdsb29wJywgSFRNTEJ1dHRvbkVsZW1lbnQ+O1xuXG4gIGNvbnN0cnVjdG9yKGJ1czogRXZlbnRFbWl0dGVyKSB7XG4gICAgdGhpcy5idXMgPSBidXM7XG4gICAgdGhpcy5pc1RvdWNoRGV2aWNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuXG4gICAgdGhpcy5iaXRCdXR0b25zID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignI29wZXJhbmQtYml0cyAucHVuY2gtY2VsbCcpKTtcbiAgICB0aGlzLm9wQnV0dG9ucyA9IHtcbiAgICAgIGFkZDogZG9jdW1lbnQucXVlcnlTZWxlY3RvcjxIVE1MQnV0dG9uRWxlbWVudD4oJyNvcC1iaXRzIFtkYXRhLW9wPVwiYWRkXCJdJykhLFxuICAgICAgbG9vcDogZG9jdW1lbnQucXVlcnlTZWxlY3RvcjxIVE1MQnV0dG9uRWxlbWVudD4oJyNvcC1iaXRzIFtkYXRhLW9wPVwibG9vcFwiXScpIVxuICAgIH07XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnBvcHVsYXRlR2xvc3NhcnkoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6c3RhcnQnKTtcbiAgICB9KTtcblxuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMuYml0QnV0dG9ucykge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBiaXQgPSBOdW1iZXIoYnRuLmRhdGFzZXQuYml0KTtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgndWk6dG9nZ2xlLWJpdCcsIGJpdCk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLm9wQnV0dG9ucy5hZGQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmJ1cy5lbWl0KCd1aTp0b2dnbGUtb3AnLCAnYWRkJykpO1xuICAgIHRoaXMub3BCdXR0b25zLmxvb3AuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmJ1cy5lbWl0KCd1aTp0b2dnbGUtb3AnLCAnbG9vcCcpKTtcblxuICAgIHRoaXMuYnRuTG9hZENhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmJ1cy5lbWl0KCd1aTpsb2FkLWNhcmQnKSk7XG4gICAgdGhpcy5idG5DcmFuay5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYnVzLmVtaXQoJ3VpOmNyYW5rJykpO1xuICAgIHRoaXMuYnRuUmVzZXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmJ1cy5lbWl0KCd1aTpyZXNldCcpKTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYnVzLmVtaXQoJ3VpOnRvZ2dsZS1tdXRlJykpO1xuICAgIHRoaXMuYnRuR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLm9wZW5HbG9zc2FyeSgpKTtcbiAgICB0aGlzLmJ0bkdsb3NzYXJ5Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNsb3NlR2xvc3NhcnkoKSk7XG4gICAgdGhpcy5idG5Db25jZXB0T2suYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNsb3NlQ29uY2VwdCgpKTtcblxuICAgIHRoaXMuYnRuQ2VydFJlcGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGlkZUNlcnRpZmljYXRlKCk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCd1aTpyZXNldCcpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuQ2VydE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhpZGVDZXJ0aWZpY2F0ZSgpO1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6bmV4dC1zdGFnZScpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dHYW1lcGxheSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlU2NyZWVuLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudG9wSHVkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3RlcEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLndvcmtEb2NrLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZU11dGVCdXR0b24obXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFJyA6ICdTRlgnO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihtYWNoaW5lOiBNYWNoaW5lU3RhdGUsIHN0YWdlOiBTdGFnZUNvbmZpZywgc2NvcmU6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaHVkU3RhZ2VUaXRsZS50ZXh0Q29udGVudCA9IHN0YWdlLnNob3J0TmFtZTtcbiAgICB0aGlzLmh1ZEZvcm11bGEudGV4dENvbnRlbnQgPSBzdGFnZS5mb3JtdWxhO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBgU2NvcmU6ICR7c2NvcmV9YDtcblxuICAgIHRoaXMub3BlcmFuZFJvd1RpdGxlLnRleHRDb250ZW50ID0gc3RhZ2Uub3BlcmFuZExhYmVsO1xuICAgIHRoaXMub3BBZGRMYmwudGV4dENvbnRlbnQgPSBzdGFnZS5hZGRQaW5MYWJlbDtcblxuICAgIC8vIFJlbmRlciBiaW5hcnkgYml0c1xuICAgIGxldCBvcFN1bSA9IDA7XG4gICAgbGV0IGJpblN0ciA9ICcnO1xuICAgIGZvciAobGV0IGJpdCA9IDM7IGJpdCA+PSAwOyBiaXQtLSkge1xuICAgICAgY29uc3QgcHVuY2hlZCA9IG1hY2hpbmUuY2FyZC5iaXRzW2JpdF07XG4gICAgICBpZiAocHVuY2hlZCkgb3BTdW0gKz0gMSA8PCBiaXQ7XG4gICAgICBiaW5TdHIgKz0gcHVuY2hlZCA/ICcxJyA6ICcwJztcbiAgICB9XG4gICAgdGhpcy5vcGVyYW5kVmFsdWVQaWxsLnRleHRDb250ZW50ID0gYCR7YmluU3RyfSA9ICR7b3BTdW19YDtcblxuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMuYml0QnV0dG9ucykge1xuICAgICAgY29uc3QgYml0ID0gTnVtYmVyKGJ0bi5kYXRhc2V0LmJpdCk7XG4gICAgICBjb25zdCBwdW5jaGVkID0gbWFjaGluZS5jYXJkLmJpdHNbYml0XTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdwdW5jaGVkJywgcHVuY2hlZCk7XG4gICAgICBjb25zdCBiaXRFbCA9IGJ0bi5xdWVyeVNlbGVjdG9yKCcuY2VsbC1iaXQnKTtcbiAgICAgIGlmIChiaXRFbCkgYml0RWwudGV4dENvbnRlbnQgPSBwdW5jaGVkID8gJzEgKEhPTEUpJyA6ICcwJztcbiAgICB9XG5cbiAgICAvLyBJbnN0cnVjdGlvbiBwaW5zXG4gICAgdGhpcy5vcEJ1dHRvbnMuYWRkLmNsYXNzTGlzdC50b2dnbGUoJ3B1bmNoZWQnLCBtYWNoaW5lLmNhcmQuYWRkT3ApO1xuICAgIHRoaXMub3BCdXR0b25zLmFkZC5xdWVyeVNlbGVjdG9yKCcuY2VsbC1iaXQnKSEudGV4dENvbnRlbnQgPSBtYWNoaW5lLmNhcmQuYWRkT3AgPyAnMSAoT04pJyA6ICcwIChPRkYpJztcblxuICAgIHRoaXMub3BCdXR0b25zLmxvb3AuY2xhc3NMaXN0LnRvZ2dsZSgncHVuY2hlZCcsIG1hY2hpbmUuY2FyZC5sb29wT3ApO1xuICAgIHRoaXMub3BCdXR0b25zLmxvb3AucXVlcnlTZWxlY3RvcignLmNlbGwtYml0JykhLnRleHRDb250ZW50ID0gbWFjaGluZS5jYXJkLmxvb3BPcCA/ICcxIChPTiknIDogJzAgKE9GRiknO1xuXG4gICAgY29uc3Qgb3BzVGV4dCA9XG4gICAgICBtYWNoaW5lLmNhcmQuYWRkT3AgJiYgbWFjaGluZS5jYXJkLmxvb3BPcFxuICAgICAgICA/IGAke3N0YWdlLmFkZFBpbkxhYmVsfSArIExPT1BgXG4gICAgICAgIDogbWFjaGluZS5jYXJkLmFkZE9wXG4gICAgICAgICAgPyBgJHtzdGFnZS5hZGRQaW5MYWJlbH0gT05DRWBcbiAgICAgICAgICA6ICdJRExFJztcbiAgICB0aGlzLm9wc1N0YXR1c1BpbGwudGV4dENvbnRlbnQgPSBvcHNUZXh0O1xuXG4gICAgLy8gQnV0dG9ucyBzdGF0ZVxuICAgIHRoaXMuYnRuTG9hZENhcmQudGV4dENvbnRlbnQgPSBtYWNoaW5lLmNhcmQubG9hZGVkID8gJ0xvYWRlZCBcdTI3MTMnIDogJ0xvYWQgQ2FyZCc7XG4gICAgdGhpcy5idG5DcmFuay50ZXh0Q29udGVudCA9IHRoaXMuaXNUb3VjaERldmljZSA/ICdUYXAgdG8gQ3JhbmsnIDogJ0NyYW5rIFtTcGFjZV0nO1xuICAgIHRoaXMuYnRuQ3JhbmsuZGlzYWJsZWQgPSAhbWFjaGluZS5jYXJkLmxvYWRlZCB8fCBtYWNoaW5lLmlzQ3JhbmtpbmcgfHwgbWFjaGluZS5yaXAuYWN0aXZlIHx8IG1hY2hpbmUuc3RhZ2VDb21wbGV0ZTtcblxuICAgIC8vIEd1aWRlZCBTdGVwIEJhbm5lclxuICAgIHRoaXMuc3RlcEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd1cmdlbnQnKTtcbiAgICBpZiAobWFjaGluZS5yaXAuYWN0aXZlKSB7XG4gICAgICB0aGlzLnN0ZXBCYW5uZXIuY2xhc3NMaXN0LmFkZCgndXJnZW50Jyk7XG4gICAgICB0aGlzLnN0ZXBUYWcudGV4dENvbnRlbnQgPSAnUklQIEFMRVJUISc7XG4gICAgICB0aGlzLnN0ZXBUZXh0LnRleHRDb250ZW50ID0gdGhpcy5pc1RvdWNoRGV2aWNlXG4gICAgICAgID8gJ1BhcGVyIGxvb3AgdG9yZSEgU3dpcGUgYWNyb3NzIHRoZSByZWQgdGVhciBsaW5lIG9uIHRoZSBwYXBlciBzdHJpcCB0byBzdGl0Y2ggaXQuJ1xuICAgICAgICA6ICdQYXBlciBsb29wIHRvcmUhIERyYWcgYWNyb3NzIHRoZSByZWQgdGVhciBsaW5lIG9uIHRoZSBwYXBlciBzdHJpcCB0byBzdGl0Y2ggaXQuJztcbiAgICB9IGVsc2UgaWYgKG1hY2hpbmUuc3RhZ2VDb21wbGV0ZSkge1xuICAgICAgdGhpcy5zdGVwVGFnLnRleHRDb250ZW50ID0gJ0NFUlRJRklFRCc7XG4gICAgICB0aGlzLnN0ZXBUZXh0LnRleHRDb250ZW50ID0gJ0ZsYXdsZXNzIGNhbGN1bGF0aW9uISBHb2xkIHdheCBzZWFsIGFwcGxpZWQuJztcbiAgICB9IGVsc2UgaWYgKCFtYWNoaW5lLmNhcmQubG9hZGVkKSB7XG4gICAgICB0aGlzLnN0ZXBUYWcudGV4dENvbnRlbnQgPSAnU1RFUCAxJztcbiAgICAgIHRoaXMuc3RlcFRleHQudGV4dENvbnRlbnQgPSBzdGFnZS5wdW5jaEhpbnQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHJlbWFpbmluZyA9IHN0YWdlLnRhcmdldHMubGVuZ3RoIC0gbWFjaGluZS5jeWNsZTtcbiAgICAgIHRoaXMuc3RlcFRhZy50ZXh0Q29udGVudCA9ICdTVEVQIDInO1xuICAgICAgdGhpcy5zdGVwVGV4dC50ZXh0Q29udGVudCA9IHRoaXMuaXNUb3VjaERldmljZVxuICAgICAgICA/IGBEcmFnIHRoZSBicmFzcyBjcmFuayBvciB0YXAgXCJUYXAgdG8gQ3JhbmtcIiAoJHtyZW1haW5pbmd9IGN5Y2xlJHtyZW1haW5pbmcgPT09IDEgPyAnJyA6ICdzJ30gbGVmdCkuYFxuICAgICAgICA6IGBEcmFnIHRoZSBicmFzcyBjcmFuayBvciBwcmVzcyBTcGFjZSAvIENyYW5rICgke3JlbWFpbmluZ30gY3ljbGUke3JlbWFpbmluZyA9PT0gMSA/ICcnIDogJ3MnfSBsZWZ0KS5gO1xuICAgIH1cblxuICAgIC8vIFRhcmdldCBUYWJsZVxuICAgIHRoaXMudGFibGVQcm9ncmVzc0xibC50ZXh0Q29udGVudCA9IGAke21hY2hpbmUub3V0cHV0cy5sZW5ndGh9IC8gJHtzdGFnZS50YXJnZXRzLmxlbmd0aH1gO1xuICAgIHRoaXMudGFyZ2V0VGFibGVCb2R5LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RhZ2UudGFyZ2V0cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgdHIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCd0cicpO1xuICAgICAgY29uc3QgdGFyZ2V0VmFsID0gc3RhZ2UudGFyZ2V0c1tpXTtcbiAgICAgIGNvbnN0IGhhc091dCA9IGkgPCBtYWNoaW5lLm91dHB1dHMubGVuZ3RoO1xuICAgICAgY29uc3Qgb3V0VmFsID0gaGFzT3V0ID8gbWFjaGluZS5vdXRwdXRzW2ldIDogbnVsbDtcbiAgICAgIGNvbnN0IG1hdGNoZWQgPSBoYXNPdXQgJiYgb3V0VmFsID09PSB0YXJnZXRWYWw7XG5cbiAgICAgIGlmIChoYXNPdXQpIHtcbiAgICAgICAgdHIuY2xhc3NOYW1lID0gbWF0Y2hlZCA/ICdyb3ctZG9uZScgOiAncm93LWVycm9yJztcbiAgICAgIH0gZWxzZSBpZiAoaSA9PT0gbWFjaGluZS5vdXRwdXRzLmxlbmd0aCkge1xuICAgICAgICB0ci5jbGFzc05hbWUgPSAncm93LWFjdGl2ZSc7XG4gICAgICB9XG5cbiAgICAgIHRyLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHRkPm49JHtpICsgMX08L3RkPlxuICAgICAgICA8dGQ+JHt0YXJnZXRWYWx9PC90ZD5cbiAgICAgICAgPHRkPiR7aGFzT3V0ID8gb3V0VmFsIDogJ1x1MjAxNCd9PC90ZD5cbiAgICAgICAgPHRkPiR7aGFzT3V0ID8gKG1hdGNoZWQgPyAnXHUyNzEzJyA6ICdcdTI3MTcnKSA6ICdcdTIwMjInfTwvdGQ+XG4gICAgICBgO1xuICAgICAgdGhpcy50YXJnZXRUYWJsZUJvZHkuYXBwZW5kQ2hpbGQodHIpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93Q29uY2VwdChlbnRyeTogQ29uY2VwdEVudHJ5KTogdm9pZCB7XG4gICAgdGhpcy5jb25jZXB0S2lja2VyLnRleHRDb250ZW50ID0gZW50cnkua2lja2VyO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gZW50cnkudGl0bGU7XG4gICAgdGhpcy5jb25jZXB0Qm9keS50ZXh0Q29udGVudCA9IGVudHJ5LmJvZHk7XG4gICAgdGhpcy5jb25jZXB0VGFrZWF3YXkudGV4dENvbnRlbnQgPSBlbnRyeS50YWtlYXdheTtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZUNvbmNlcHQoKTogdm9pZCB7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5idXMuZW1pdCgndWk6Y29uY2VwdC1jbG9zZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBpc0NvbmNlcHRPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAhdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIGNsb3NlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dDZXJ0aWZpY2F0ZShzdGFnZTogU3RhZ2VDb25maWcsIG1hY2hpbmU6IE1hY2hpbmVTdGF0ZSwgaGFzTmV4dFN0YWdlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5jZXJ0VGl0bGUudGV4dENvbnRlbnQgPSBgJHtzdGFnZS5zaG9ydE5hbWV9IENlcnRpZmllZCFgO1xuICAgIHRoaXMuY2VydEJvZHkudGV4dENvbnRlbnQgPSBzdGFnZS5jZXJ0U3VtbWFyeTtcbiAgICB0aGlzLmNlcnRTdGF0Um93cy50ZXh0Q29udGVudCA9IGAke3N0YWdlLnRhcmdldHMubGVuZ3RofS8ke3N0YWdlLnRhcmdldHMubGVuZ3RofWA7XG4gICAgdGhpcy5jZXJ0U3RhdENhcnJpZXMudGV4dENvbnRlbnQgPSBTdHJpbmcobWFjaGluZS5jYXJyaWVzVHJpZ2dlcmVkKTtcbiAgICB0aGlzLmNlcnRTdGF0TWVuZHMudGV4dENvbnRlbnQgPSBTdHJpbmcobWFjaGluZS50ZWFyc01lbmRlZCk7XG4gICAgdGhpcy5idG5DZXJ0TmV4dC50ZXh0Q29udGVudCA9IGhhc05leHRTdGFnZSA/ICdOZXh0IFN0YWdlJyA6ICdQbGF5IEFnYWluIChTdGFnZSAxKSc7XG4gICAgdGhpcy5jZXJ0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgaGlkZUNlcnRpZmljYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuY2VydE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIGlzQ2VydGlmaWNhdGVPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAhdGhpcy5jZXJ0TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9wdWxhdGVHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5TGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGVudHJ5IG9mIE9iamVjdC52YWx1ZXMoQ09OQ0VQVFMpKSB7XG4gICAgICBjb25zdCBkaXYgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGRpdi5jbGFzc05hbWUgPSAnZ2xvc3NhcnktaXRlbSc7XG4gICAgICBkaXYuaW5uZXJIVE1MID0gYDxoND4ke2VudHJ5LnRpdGxlfTwvaDQ+PHA+JHtlbnRyeS5ib2R5fTwvcD5gO1xuICAgICAgdGhpcy5nbG9zc2FyeUxpc3QuYXBwZW5kQ2hpbGQoZGl2KTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixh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UUFDQSxzQkFBc0I7QUFDcEIsZ0JBQU0sUUFBUSxPQUFPLEtBQUssUUFBUSxVQUFVO0FBQzVDLGdCQUFNLElBQUksTUFBTTtBQUNoQixlQUFLLFFBQVEsS0FBSyxPQUFPO0FBQUEsWUFDdkIsUUFBUSxJQUFJLENBQUM7QUFBQSxZQUNiLFFBQVEsSUFBSSxDQUFDO0FBQUEsWUFDYixRQUFRLElBQUksQ0FBQztBQUFBLFlBQ2IsUUFBUSxJQUFJLENBQUM7QUFBQSxVQUNmO0FBQ0EsZUFBSyxRQUFRLEtBQUssUUFBUTtBQUMxQixlQUFLLFFBQVEsS0FBSyxTQUFTO0FBQzNCLGVBQUssZUFBZTtBQUFBLFFBQ3RCO0FBQUEsUUFDQSxZQUFZO0FBQ1YsZUFBSyxZQUFZO0FBQUEsUUFDbkI7QUFBQSxRQUNBLFVBQVU7QUFDUixjQUFJLEtBQUssUUFBUSxJQUFJLFFBQVE7QUFDM0IsaUJBQUssSUFBSSxLQUFLLGNBQWMsQ0FBQztBQUFBLFVBQy9CO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE1BQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxPQUFLLElBQUksS0FBSzsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
