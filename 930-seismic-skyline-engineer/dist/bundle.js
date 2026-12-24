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

  // ../tmp/pf-build-phaser-shim-JtHuQj/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-JtHuQj/phaser-global-shim.cjs"(exports, module) {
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

  // src/data/levels.ts
  var TOOL_COSTS = {
    rebar: 60,
    isolator: 90,
    tmd: 140
  };
  var LEVELS = [
    {
      id: 1,
      name: "Oakwood Annex",
      subtitle: "2-Story Classroom Wing \xB7 Magnitude 5.5",
      magnitude: 5.5,
      stories: 2,
      budget: 360,
      codeDriftLimitPct: 2,
      quakeDurationSec: 9,
      peakGroundAccel: 0.42,
      dominantFreqHz: 2.1,
      resonantPulseFreqHz: 2.2,
      resonantPulseTimeSec: 4.5,
      buildingNaturalFreqHz: 2.2,
      unlockedTools: ["rebar", "remove"],
      introConcepts: ["compression_tension"],
      objectiveText: "Place Steel Rebar Grids in glowing orange tension zones so the concrete columns do not snap!"
    },
    {
      id: 2,
      name: "Harbor Middle School",
      subtitle: "3-Story Concrete Frame \xB7 Magnitude 6.8",
      magnitude: 6.8,
      stories: 3,
      budget: 600,
      codeDriftLimitPct: 1.9,
      quakeDurationSec: 10,
      peakGroundAccel: 0.68,
      dominantFreqHz: 1.85,
      resonantPulseFreqHz: 1.8,
      resonantPulseTimeSec: 5,
      buildingNaturalFreqHz: 1.8,
      unlockedTools: ["rebar", "isolator", "remove"],
      introConcepts: ["base_isolator"],
      objectiveText: "Install Rubber-Lead Base Isolators under the foundation and reinforce lower tension zones!"
    },
    {
      id: 3,
      name: "Skyline Science Wing",
      subtitle: "4-Story Tower \xB7 Magnitude 7.4 + Resonant Pulse",
      magnitude: 7.4,
      stories: 4,
      budget: 820,
      codeDriftLimitPct: 1.8,
      quakeDurationSec: 10.5,
      peakGroundAccel: 0.86,
      dominantFreqHz: 1.55,
      resonantPulseFreqHz: 1.5,
      resonantPulseTimeSec: 4.8,
      buildingNaturalFreqHz: 1.5,
      unlockedTools: ["rebar", "isolator", "tmd", "remove"],
      introConcepts: ["resonance_tmd"],
      objectiveText: "Add a Roof Tuned Mass Damper (TMD) matched to 1.5 Hz to cancel the resonant tremor pulse!"
    },
    {
      id: 4,
      name: "Grand Academy Megathrust",
      subtitle: "5-Story Flagship School \xB7 Magnitude 8.0 Quake",
      magnitude: 8,
      stories: 5,
      budget: 1050,
      codeDriftLimitPct: 1.7,
      quakeDurationSec: 11.5,
      peakGroundAccel: 1.08,
      dominantFreqHz: 1.35,
      resonantPulseFreqHz: 1.3,
      resonantPulseTimeSec: 5.2,
      buildingNaturalFreqHz: 1.3,
      unlockedTools: ["rebar", "isolator", "tmd", "remove"],
      introConcepts: ["mag8_megathrust"],
      objectiveText: "Survive a Magnitude 8.0 Megathrust! Combine Rebar Grids, Balanced/Soft Isolators, and a 1.3 Hz Roof Damper."
    }
  ];
  var CONCEPTS = {
    compression_tension: {
      id: "compression_tension",
      shortName: "Compression & Tension",
      tag: "CORE PHYSICS \xB7 CONCRETE VS. STEEL",
      title: "Concrete Loves Compression, Steel Loves Tension",
      body: "When a heavy building stands still or leans to one side, one edge of a concrete beam is squeezed together (Compression \u2014 shown in cool blue) and the opposite edge is stretched apart (Tension \u2014 shown in glowing orange-red). Plain concrete is super strong when squeezed, like a stack of rocks, but it snaps easily when stretched!",
      tip: "Engineering Rule: Embed Steel Rebar Grids in glowing orange tension zones! Steel stretches safely like a strong cable, turning brittle concrete into tough Reinforced Concrete.",
      svg: `<svg viewBox="0 0 440 120" width="440" height="120" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="440" height="120" rx="8" fill="#0f172a"/>
      <text x="110" y="20" fill="#38bdf8" font-family="Chakra Petch, sans-serif" font-size="13" font-weight="700" text-anchor="middle">COMPRESSION (Squeeze)</text>
      <rect x="45" y="34" width="130" height="44" rx="5" fill="#475569" stroke="#3b82f6" stroke-width="3"/>
      <path d="M18 56 H38 M38 56 L30 49 M38 56 L30 63" stroke="#60a5fa" stroke-width="3" fill="none"/>
      <path d="M202 56 H182 M182 56 L190 49 M182 56 L190 63" stroke="#60a5fa" stroke-width="3" fill="none"/>
      <text x="110" y="61" fill="#e0f2fe" font-family="Space Mono, monospace" font-size="12" font-weight="700" text-anchor="middle">STRONG!</text>
      <text x="110" y="102" fill="#94a3b8" font-family="Chakra Petch, sans-serif" font-size="12" text-anchor="middle">Concrete handles heavy weight</text>

      <line x1="220" y1="12" x2="220" y2="108" stroke="#334155" stroke-width="1.5" stroke-dasharray="4 4"/>

      <text x="330" y="20" fill="#f97316" font-family="Chakra Petch, sans-serif" font-size="13" font-weight="700" text-anchor="middle">TENSION (Stretch)</text>
      <rect x="265" y="34" width="130" height="44" rx="5" fill="#475569" stroke="#f97316" stroke-width="3"/>
      <path d="M324 34 L334 54 L322 66 L332 78" stroke="#ef4444" stroke-width="3" fill="none"/>
      <line x1="274" y1="67" x2="386" y2="67" stroke="#94a3b8" stroke-width="4" stroke-dasharray="6 3"/>
      <path d="M258 56 H238 M238 56 L246 49 M238 56 L246 63" stroke="#fb923c" stroke-width="3" fill="none"/>
      <path d="M402 56 H422 M422 56 L414 49 M422 56 L414 63" stroke="#fb923c" stroke-width="3" fill="none"/>
      <text x="330" y="102" fill="#fed7aa" font-family="Chakra Petch, sans-serif" font-size="12" text-anchor="middle">Add Steel Rebar to stop cracks!</text>
    </svg>`
    },
    steel_rebar: {
      id: "steel_rebar",
      shortName: "Steel Rebar Grids",
      tag: "REINFORCEMENT \xB7 TENSION PROTECTION",
      title: "How Steel Rebar Saves Concrete Frames",
      body: 'Rebar ("reinforcing bar") has textured steel ribs that grip tightly inside poured concrete. During an earthquake, the school columns bend left and right. The steel rebar absorbs the pulling tension forces so the concrete stays intact instead of cracking open.',
      tip: "Where to place it: Bottom stories carry the largest earthquake shear forces! Reinforce lower columns and central beams first.",
      svg: `<svg viewBox="0 0 440 110" width="440" height="110" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="440" height="110" rx="8" fill="#0f172a"/>
      <rect x="60" y="22" width="320" height="58" rx="6" fill="#64748b" fill-opacity="0.35" stroke="#94a3b8" stroke-width="2"/>
      <g stroke="#cbd5e1" stroke-width="3">
        <line x1="78" y1="36" x2="362" y2="36"/>
        <line x1="78" y1="51" x2="362" y2="51"/>
        <line x1="78" y1="66" x2="362" y2="66"/>
        <line x1="100" y1="28" x2="100" y2="74"/>
        <line x1="155" y1="28" x2="155" y2="74"/>
        <line x1="210" y1="28" x2="210" y2="74"/>
        <line x1="265" y1="28" x2="265" y2="74"/>
        <line x1="320" y1="28" x2="320" y2="74"/>
      </g>
      <circle cx="155" cy="51" r="4" fill="#f59e0b"/>
      <circle cx="210" cy="51" r="4" fill="#f59e0b"/>
      <circle cx="265" cy="51" r="4" fill="#f59e0b"/>
      <text x="220" y="98" fill="#cbd5e1" font-family="Chakra Petch, sans-serif" font-size="12" text-anchor="middle">Ribbed steel mesh locks into concrete &amp; carries 3\xD7 more tension</text>
    </svg>`
    },
    story_drift: {
      id: "story_drift",
      shortName: "Inter-Story Drift",
      tag: "BUILDING CODE \xB7 SAFETY LIMIT",
      title: "Inter-Story Drift & Building Codes",
      body: "Inter-story drift measures how far the ceiling of a floor shifts sideways compared to its own floor, divided by the floor height. If a classroom leans too far (above the red Building Code Limit, like 2.0%), windows shatter, walls buckle, and students are in danger.",
      tip: "Watch the Story Drift meters on the right during every Shake-Table test! Green = Safe, Amber = Close to Limit, Red = Code Violation!",
      svg: `<svg viewBox="0 0 440 115" width="440" height="115" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="440" height="115" rx="8" fill="#0f172a"/>
      <rect x="90" y="28" width="110" height="66" fill="none" stroke="#475569" stroke-width="2" stroke-dasharray="5 4"/>
      <polygon points="122,28 232,28 200,94 90,94" fill="#38bdf8" fill-opacity="0.18" stroke="#38bdf8" stroke-width="3"/>
      <line x1="90" y1="20" x2="122" y2="20" stroke="#f59e0b" stroke-width="3"/>
      <text x="106" y="14" fill="#f59e0b" font-family="Space Mono, monospace" font-size="11" text-anchor="middle">\u0394 Drift</text>
      <text x="330" y="45" fill="#22c55e" font-family="Space Mono, monospace" font-size="13" font-weight="700" text-anchor="middle">\u2264 2.0% = SAFE</text>
      <text x="330" y="70" fill="#ef4444" font-family="Space Mono, monospace" font-size="13" font-weight="700" text-anchor="middle">&gt; 2.0% = UNSAFE</text>
      <text x="330" y="92" fill="#94a3b8" font-family="Chakra Petch, sans-serif" font-size="11" text-anchor="middle">Keep every floor inside code!</text>
    </svg>`
    },
    base_isolator: {
      id: "base_isolator",
      shortName: "Base Isolators",
      tag: "NEW SYSTEM \xB7 SEISMIC DECOUPLING",
      title: "Rubber-Lead Base Isolators",
      body: "Instead of bolting a school rigidly to solid bedrock, engineers mount the whole building on layered rubber-and-steel pads with a soft lead core. When the bedrock shakes violently, the rubber pads flex sideways like shock absorbers while the lead core turns shaking energy into harmless heat!",
      tip: "Install Base Isolators on all 3 foundation pads beneath the ground floor, and tune their flexibility (Balanced or Soft) to let the building glide smoothly.",
      svg: `<svg viewBox="0 0 440 120" width="440" height="120" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="440" height="120" rx="8" fill="#0f172a"/>
      <rect x="85" y="16" width="270" height="22" rx="4" fill="#94a3b8"/>
      <text x="220" y="31" fill="#0f172a" font-family="Chakra Petch, sans-serif" font-size="12" font-weight="700" text-anchor="middle">SCHOOL FOUNDATION (Stays Calm)</text>
      <polygon points="120,38 175,38 195,78 140,78" fill="#334155" stroke="#38bdf8" stroke-width="2"/>
      <polygon points="142,38 154,38 174,78 162,78" fill="#cbd5e1"/>
      <polygon points="245,38 300,38 320,78 265,78" fill="#334155" stroke="#38bdf8" stroke-width="2"/>
      <polygon points="267,38 279,38 299,78 287,78" fill="#cbd5e1"/>
      <rect x="55" y="78" width="330" height="24" rx="4" fill="#1e293b" stroke="#f59e0b" stroke-width="2"/>
      <text x="220" y="94" fill="#fbbf24" font-family="Chakra Petch, sans-serif" font-size="12" font-weight="700" text-anchor="middle">\u2190 SHAKING BEDROCK &amp; SHAKE TABLE \u2192</text>
    </svg>`
    },
    resonance_tmd: {
      id: "resonance_tmd",
      shortName: "Resonance & Roof Damper",
      tag: "NEW SYSTEM \xB7 COUNTER-SWAY PHYSICS",
      title: "Resonant Frequency & Tuned Mass Dampers",
      body: "Every building has a natural rhythm (Natural Frequency, measured in Hz). If earthquake waves push at that exact rhythm \u2014 called Resonance \u2014 the building swings wildly higher and higher, just like pushing someone on a playground swing at the exact right moment! A Roof Tuned Mass Damper (TMD) is a giant counterweight on springs that swings in the OPPOSITE direction to cancel the sway.",
      tip: "Place the Roof Damper on top of the school, then slide its Tuning Hz to match the Building Natural Frequency shown in the top-right meter!",
      svg: `<svg viewBox="0 0 440 120" width="440" height="120" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="440" height="120" rx="8" fill="#0f172a"/>
      <rect x="120" y="18" width="200" height="58" rx="6" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
      <path d="M132 47 L146 39 L156 55 L166 39 L176 47" stroke="#38bdf8" stroke-width="2.5" fill="none"/>
      <rect x="176" y="30" width="68" height="34" rx="5" fill="#f59e0b" stroke="#fef08a" stroke-width="2"/>
      <text x="210" y="51" fill="#0f172a" font-family="Space Mono, monospace" font-size="11" font-weight="700" text-anchor="middle">MASS</text>
      <path d="M244 47 L258 39 L268 55 L278 39 L292 47" stroke="#38bdf8" stroke-width="2.5" fill="none"/>
      <text x="112" y="96" fill="#f97316" font-family="Chakra Petch, sans-serif" font-size="12" font-weight="700" text-anchor="middle">Building sways \u2192</text>
      <text x="328" y="96" fill="#22c55e" font-family="Chakra Petch, sans-serif" font-size="12" font-weight="700" text-anchor="middle">\u2190 Damper pulls back!</text>
    </svg>`
    },
    mag8_megathrust: {
      id: "mag8_megathrust",
      shortName: "Magnitude 8.0 Strategy",
      tag: "FINAL CHALLENGE \xB7 MEGATHRUST",
      title: "Surviving a Magnitude 8.0 Earthquake",
      body: "A Magnitude 8.0 quake releases over 30\xD7 more energy than a Magnitude 7.0 quake! No single tool is enough on its own. Real seismic engineers layer three defenses together: (1) Base Isolators to block ground shock, (2) Steel Rebar Grids in high-tension columns, and (3) a Roof Tuned Mass Damper matched to the tower\u2019s resonant rhythm.",
      tip: "Final Checklist: All 3 Base Isolators (Balanced or Soft), Rebar in the lower 3 stories\u2019 columns & beams, and Roof Damper tuned to 1.3 Hz!",
      svg: `<svg viewBox="0 0 440 115" width="440" height="115" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="440" height="115" rx="8" fill="#0f172a"/>
      <rect x="30" y="20" width="115" height="72" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
      <text x="87" y="48" fill="#38bdf8" font-family="Chakra Petch, sans-serif" font-size="13" font-weight="700" text-anchor="middle">1. ISOLATE</text>
      <text x="87" y="68" fill="#cbd5e1" font-family="Chakra Petch, sans-serif" font-size="11" text-anchor="middle">Rubber-Lead Pads</text>

      <rect x="162" y="20" width="115" height="72" rx="8" fill="#1e293b" stroke="#f97316" stroke-width="2"/>
      <text x="220" y="48" fill="#f97316" font-family="Chakra Petch, sans-serif" font-size="13" font-weight="700" text-anchor="middle">2. REINFORCE</text>
      <text x="220" y="68" fill="#cbd5e1" font-family="Chakra Petch, sans-serif" font-size="11" text-anchor="middle">Steel Rebar Grids</text>

      <rect x="295" y="20" width="115" height="72" rx="8" fill="#1e293b" stroke="#f59e0b" stroke-width="2"/>
      <text x="352" y="48" fill="#f59e0b" font-family="Chakra Petch, sans-serif" font-size="13" font-weight="700" text-anchor="middle">3. DAMPEN</text>
      <text x="352" y="68" fill="#cbd5e1" font-family="Chakra Petch, sans-serif" font-size="11" text-anchor="middle">1.3 Hz Roof TMD</text>
    </svg>`
    }
  };
  var TUTORIAL_STEPS = [
    {
      step: "STEP 1/4",
      text: "Look at the glowing orange-red zones on the school\u2019s lower concrete columns. That is TENSION stress \u2014 plain concrete snaps when pulled!",
      action: "Next"
    },
    {
      step: "STEP 2/4",
      text: 'Select "Steel Rebar" below and tap/click the glowing orange slots on Floor 1 & Floor 2 to embed steel rebar grids.',
      action: "Got It"
    },
    {
      step: "STEP 3/4",
      text: 'Watch the "STORY DRIFT" meters on the right. Every story must stay below the red 2.0% Building Code line to keep students safe!',
      action: "Next"
    },
    {
      step: "STEP 4/4",
      text: 'Ready to test? Press "RUN QUAKE TEST" to fire up the hydraulic shake table and watch your reinforced school handle the tremor!',
      action: "Start Building"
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
  var SoundController = class {
    audio;
    loaded = false;
    unlocked = false;
    rumbleNode = null;
    rumbleGain = null;
    rumbleBuffer = null;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.68,
        muteStorageKey: "seismic_skyline_mute",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_blueprint.mp3",
        place_rebar: "assets/audio/place_rebar.wav",
        place_isolator: "assets/audio/place_isolator.wav",
        place_tmd: "assets/audio/place_tmd.wav",
        remove: "assets/audio/remove.wav",
        ui_click: "assets/audio/ui_click.wav",
        quake_rumble: "assets/audio/quake_rumble.wav",
        warning_chime: "assets/audio/warning_chime.wav",
        crack_snap: "assets/audio/crack_snap.wav",
        success_chime: "assets/audio/success_chime.wav"
      });
    }
    unlockAndPlayBgm() {
      this.audio.unlock();
      if (!this.unlocked) {
        this.unlocked = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playSfx(key, opts) {
      this.audio.unlock();
      this.audio.playSfx(key, opts);
    }
    async startQuakeRumble() {
      this.audio.unlock();
      this.stopQuakeRumble();
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain) return;
      try {
        if (!this.rumbleBuffer) {
          const res = await fetch("assets/audio/quake_rumble.wav");
          const arr = await res.arrayBuffer();
          this.rumbleBuffer = await ctx.decodeAudioData(arr);
        }
        const src = ctx.createBufferSource();
        src.buffer = this.rumbleBuffer;
        src.loop = true;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.01, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 0.4);
        src.connect(gain);
        gain.connect(sfxGain);
        src.start();
        this.rumbleNode = src;
        this.rumbleGain = gain;
      } catch {
        this.audio.playSfx("quake_rumble", { volume: 0.5 });
      }
    }
    setRumbleIntensity(level01) {
      const ctx = this.audio.context;
      if (!ctx || !this.rumbleGain) return;
      const target = 0.08 + Math.max(0, Math.min(1, level01)) * 0.65;
      this.rumbleGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
    }
    stopQuakeRumble() {
      if (this.rumbleNode) {
        try {
          this.rumbleNode.stop();
          this.rumbleNode.disconnect();
        } catch {
        }
        this.rumbleNode = null;
      }
      if (this.rumbleGain) {
        try {
          this.rumbleGain.disconnect();
        } catch {
        }
        this.rumbleGain = null;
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
  };

  // src/scenes/CutawayScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/simulation.ts
  var StructuralSimulation = class {
    level;
    rebarSlots = [];
    isolatorSlots = [];
    tmd = {
      installed: false,
      tunedFreqHz: 1.8,
      displacement: 0,
      velocity: 0
    };
    isolatorStiffness = "balanced";
    // State arrays (story 0..stories-1)
    storyDisp = [];
    storyVel = [];
    storyDriftPct = [];
    storyPeakDriftPct = [];
    // Base isolation shear displacement (relative to shake table)
    baseDisp = 0;
    baseVel = 0;
    // Shake table ground state
    groundDisp = 0;
    groundAccel = 0;
    seismicWavePhase = 0;
    isResonantPulseActive = false;
    seismoHistory = [];
    // Run status
    running = false;
    elapsedSec = 0;
    peakDriftPct = 0;
    integrityPct = 100;
    warningCooldown = 0;
    previewTime = 0;
    callbacks;
    constructor(level, callbacks = {}) {
      this.level = level;
      this.callbacks = callbacks;
      this.loadLevel(level);
    }
    loadLevel(level) {
      this.level = level;
      this.running = false;
      this.elapsedSec = 0;
      this.peakDriftPct = 0;
      this.integrityPct = 100;
      this.warningCooldown = 0;
      this.groundDisp = 0;
      this.groundAccel = 0;
      this.baseDisp = 0;
      this.baseVel = 0;
      this.isResonantPulseActive = false;
      this.seismoHistory = new Array(70).fill(0);
      this.storyDisp = new Array(level.stories).fill(0);
      this.storyVel = new Array(level.stories).fill(0);
      this.storyDriftPct = new Array(level.stories).fill(0);
      this.storyPeakDriftPct = new Array(level.stories).fill(0);
      this.rebarSlots = [];
      for (let s = 0; s < level.stories; s++) {
        this.rebarSlots.push(
          {
            id: `s${s}_col_left`,
            story: s,
            kind: "col_left",
            hasRebar: false,
            tensionStress: 0,
            compressionStress: 0,
            cracked: false
          },
          {
            id: `s${s}_beam_center`,
            story: s,
            kind: "beam_center",
            hasRebar: false,
            tensionStress: 0,
            compressionStress: 0,
            cracked: false
          },
          {
            id: `s${s}_col_right`,
            story: s,
            kind: "col_right",
            hasRebar: false,
            tensionStress: 0,
            compressionStress: 0,
            cracked: false
          }
        );
      }
      this.isolatorSlots = [
        { id: "iso_0", index: 0, installed: false },
        { id: "iso_1", index: 1, installed: false },
        { id: "iso_2", index: 2, installed: false }
      ];
      this.tmd = {
        installed: false,
        tunedFreqHz: Math.round((level.buildingNaturalFreqHz + 0.4) * 10) / 10,
        displacement: 0,
        velocity: 0
      };
      this.isolatorStiffness = "balanced";
      this.updatePreviewStress(0);
    }
    get isolatorCount() {
      return this.isolatorSlots.filter((s) => s.installed).length;
    }
    get rebarCount() {
      return this.rebarSlots.filter((s) => s.hasRebar).length;
    }
    get effectiveNaturalFreqHz() {
      const isoFactor = this.isolatorCount === 3 ? this.isolatorStiffness === "soft" ? 0.86 : this.isolatorStiffness === "balanced" ? 0.92 : 0.96 : 1;
      const rebarRatio = this.rebarCount / Math.max(1, this.rebarSlots.length);
      const f = this.level.buildingNaturalFreqHz * isoFactor * (0.97 + rebarRatio * 0.06);
      return Math.round(f * 10) / 10;
    }
    startTest() {
      this.running = true;
      this.elapsedSec = 0;
      this.peakDriftPct = 0;
      this.integrityPct = 100;
      this.warningCooldown = 0;
      this.groundDisp = 0;
      this.groundAccel = 0;
      this.baseDisp = 0;
      this.baseVel = 0;
      this.tmd.displacement = 0;
      this.tmd.velocity = 0;
      this.isResonantPulseActive = false;
      this.seismoHistory = new Array(70).fill(0);
      for (let i = 0; i < this.level.stories; i++) {
        this.storyDisp[i] = 0;
        this.storyVel[i] = 0;
        this.storyDriftPct[i] = 0;
        this.storyPeakDriftPct[i] = 0;
      }
      for (const slot of this.rebarSlots) {
        slot.cracked = false;
        slot.tensionStress = 0;
        slot.compressionStress = 0;
      }
    }
    stopTest() {
      this.running = false;
      this.groundDisp = 0;
      this.groundAccel = 0;
      this.baseDisp = 0;
      this.baseVel = 0;
      this.tmd.displacement = 0;
      this.tmd.velocity = 0;
      this.isResonantPulseActive = false;
      for (let i = 0; i < this.level.stories; i++) {
        this.storyDisp[i] = 0;
        this.storyVel[i] = 0;
        this.storyDriftPct[i] = 0;
      }
      for (const slot of this.rebarSlots) {
        slot.cracked = false;
      }
      this.updatePreviewStress(0);
    }
    updatePreviewStress(dt) {
      this.previewTime += dt;
      this.seismicWavePhase += dt * 1.4;
      const pulse = 0.55 + 0.45 * Math.sin(this.previewTime * 2.4);
      const n = this.level.stories;
      for (const slot of this.rebarSlots) {
        const heightFactor = (n - slot.story) / n;
        const baseTension = (0.35 + heightFactor * 0.62) * pulse;
        const baseComp = (0.32 + heightFactor * 0.5) * (1.1 - pulse * 0.3);
        if (slot.kind === "beam_center") {
          slot.tensionStress = slot.hasRebar ? baseTension * 0.32 : baseTension * 0.85;
          slot.compressionStress = baseComp * 0.7;
        } else {
          slot.tensionStress = slot.hasRebar ? baseTension * 0.3 : baseTension;
          slot.compressionStress = baseComp;
        }
      }
    }
    step(dtSec, budgetLeft) {
      if (!this.running) {
        this.updatePreviewStress(dtSec);
        return;
      }
      const subSteps = Math.max(1, Math.ceil(dtSec / (1 / 120)));
      const h = dtSec / subSteps;
      for (let step = 0; step < subSteps; step++) {
        this.integrateStep(h);
      }
      this.seismoHistory.push(this.groundAccel);
      if (this.seismoHistory.length > 70) {
        this.seismoHistory.shift();
      }
      if (this.warningCooldown > 0) {
        this.warningCooldown -= dtSec;
      }
      if (this.elapsedSec >= this.level.quakeDurationSec) {
        this.running = false;
        const result = this.evaluateResult(budgetLeft);
        this.callbacks.onTestFinished?.(result);
      }
    }
    integrateStep(dt) {
      this.elapsedSec += dt;
      const t = this.elapsedSec;
      const dur = this.level.quakeDurationSec;
      const lvl = this.level;
      const envUp = Math.min(1, t / 1.1);
      const envDown = Math.min(1, Math.max(0, (dur - t) / 1.4));
      const envelope = envUp * envDown;
      const pulseDelta = t - lvl.resonantPulseTimeSec;
      const pulseEnv = Math.exp(-(pulseDelta * pulseDelta) / 2.6);
      this.isResonantPulseActive = pulseEnv > 0.38;
      const wMain = 2 * Math.PI * lvl.dominantFreqHz;
      const wRes = 2 * Math.PI * lvl.resonantPulseFreqHz;
      const wHigh = 2 * Math.PI * (lvl.dominantFreqHz * 1.95);
      const wave = Math.sin(wMain * t) * 0.56 + Math.sin(wRes * t + 0.4) * (0.45 + 0.72 * pulseEnv) + Math.sin(wHigh * t + 1.1) * 0.24;
      this.groundAccel = wave * lvl.peakGroundAccel * envelope;
      this.groundDisp = this.groundAccel * 38;
      this.seismicWavePhase += dt * (4.2 + pulseEnv * 3.8);
      const isoInstalled = this.isolatorCount;
      const isoCoverage = isoInstalled / 3;
      let isoReduction = 1;
      let isoStiffK = 260;
      let isoDampC = 18;
      if (isoCoverage > 0) {
        const stiffnessMod = this.isolatorStiffness === "soft" ? 0.48 : this.isolatorStiffness === "balanced" ? 0.54 : 0.72;
        isoReduction = 1 - isoCoverage * (1 - stiffnessMod);
        isoStiffK = this.isolatorStiffness === "soft" ? 34 : this.isolatorStiffness === "balanced" ? 52 : 90;
        isoDampC = this.isolatorStiffness === "soft" ? 11 : this.isolatorStiffness === "balanced" ? 14 : 17;
      }
      const baseForce = -this.groundAccel * 260 * isoCoverage - isoStiffK * this.baseDisp - isoDampC * this.baseVel;
      this.baseVel += baseForce * dt;
      this.baseDisp += this.baseVel * dt;
      this.baseDisp = Math.max(-36, Math.min(36, this.baseDisp));
      const effectiveGroundAccel = this.groundAccel * isoReduction;
      const n = lvl.stories;
      const baseOmega = 2 * Math.PI * lvl.buildingNaturalFreqHz;
      const storyStiffnessBase = baseOmega * baseOmega * (0.65 + n * 0.14);
      let tmdReactionOnRoof = 0;
      let tmdGlobalDampingBoost = 1;
      if (this.tmd.installed) {
        const topIdx = n - 1;
        const targetFreq = this.effectiveNaturalFreqHz;
        const freqError = Math.abs(this.tmd.tunedFreqHz - targetFreq);
        const tuneQuality = Math.max(0.15, Math.exp(-(freqError * freqError) / 0.14));
        tmdGlobalDampingBoost = 1 + 0.95 * tuneQuality;
        const wTmd = 2 * Math.PI * this.tmd.tunedFreqHz;
        const kTmd = wTmd * wTmd;
        const cTmd = 2 * 0.14 * wTmd;
        const relDisp = this.tmd.displacement;
        const relVel = this.tmd.velocity;
        const roofDrive = -this.storyVel[topIdx] * 3.2 - effectiveGroundAccel * 90;
        const tmdAcc = roofDrive - kTmd * relDisp - cTmd * relVel;
        this.tmd.velocity += tmdAcc * dt;
        this.tmd.displacement += this.tmd.velocity * dt;
        this.tmd.displacement = Math.max(-52, Math.min(52, this.tmd.displacement));
        tmdReactionOnRoof = (kTmd * this.tmd.displacement + cTmd * this.tmd.velocity) * 0.32 * tuneQuality - this.storyVel[topIdx] * (12 * tuneQuality);
      }
      const newAcc = new Array(n).fill(0);
      for (let i = 0; i < n; i++) {
        const slots = this.rebarSlots.filter((s) => s.story === i);
        const rebarHere = slots.filter((s) => s.hasRebar).length;
        const crackedHere = slots.filter((s) => s.cracked).length;
        const stiffMult = (1 + rebarHere * 0.16) * Math.max(0.36, 1 - crackedHere * 0.26);
        const kBelow = storyStiffnessBase * stiffMult * (1 + (n - i) * 0.14);
        const cBelow = 2 * (0.055 + rebarHere * 0.018) * tmdGlobalDampingBoost * Math.sqrt(kBelow);
        const uBelow = i === 0 ? 0 : this.storyDisp[i - 1];
        const vBelow = i === 0 ? 0 : this.storyVel[i - 1];
        let force = -kBelow * (this.storyDisp[i] - uBelow) - cBelow * (this.storyVel[i] - vBelow);
        if (i < n - 1) {
          const slotsAbove = this.rebarSlots.filter((s) => s.story === i + 1);
          const rebarAbove = slotsAbove.filter((s) => s.hasRebar).length;
          const crackedAbove = slotsAbove.filter((s) => s.cracked).length;
          const stiffAbove = (1 + rebarAbove * 0.16) * Math.max(0.36, 1 - crackedAbove * 0.26);
          const kAbove = storyStiffnessBase * stiffAbove * (1 + (n - (i + 1)) * 0.14);
          const cAbove = 2 * (0.055 + rebarAbove * 0.018) * tmdGlobalDampingBoost * Math.sqrt(kAbove);
          force += kAbove * (this.storyDisp[i + 1] - this.storyDisp[i]) + cAbove * (this.storyVel[i + 1] - this.storyVel[i]);
        }
        const resAmp = this.isResonantPulseActive && !this.tmd.installed && lvl.id >= 3 ? 1.42 : 1;
        const heightBoost = 1 + i / Math.max(1, n) * 0.18;
        force += -effectiveGroundAccel * 3800 * heightBoost * resAmp;
        if (i === n - 1 && this.tmd.installed) {
          force += tmdReactionOnRoof;
        }
        newAcc[i] = force;
      }
      for (let i = 0; i < n; i++) {
        this.storyVel[i] += newAcc[i] * dt;
        this.storyDisp[i] += this.storyVel[i] * dt;
        this.storyDisp[i] = Math.max(-76, Math.min(76, this.storyDisp[i]));
      }
      const storyHeightPx = 92;
      let crackedCount = 0;
      for (let i = 0; i < n; i++) {
        const prevDisp = i === 0 ? 0 : this.storyDisp[i - 1];
        const relShear = this.storyDisp[i] - prevDisp;
        const driftPct = Math.abs(relShear / storyHeightPx) * 10.5;
        this.storyDriftPct[i] = driftPct;
        if (driftPct > this.storyPeakDriftPct[i]) {
          this.storyPeakDriftPct[i] = driftPct;
        }
        if (driftPct > this.peakDriftPct) {
          this.peakDriftPct = driftPct;
        }
        if (driftPct > lvl.codeDriftLimitPct && this.warningCooldown <= 0) {
          this.warningCooldown = 1.1;
          this.callbacks.onDriftWarning?.(i, driftPct);
        }
        const slots = this.rebarSlots.filter((s) => s.story === i);
        const shearNorm = driftPct / lvl.codeDriftLimitPct;
        for (const slot of slots) {
          const bendingFactor = slot.kind === "beam_center" ? 0.85 : 1.08;
          let tension = 0;
          let comp = 0;
          if (slot.kind === "col_left") {
            tension = relShear >= 0 ? shearNorm * bendingFactor : shearNorm * 0.45;
            comp = relShear < 0 ? shearNorm * bendingFactor : shearNorm * 0.55;
          } else if (slot.kind === "col_right") {
            tension = relShear <= 0 ? shearNorm * bendingFactor : shearNorm * 0.45;
            comp = relShear > 0 ? shearNorm * bendingFactor : shearNorm * 0.55;
          } else {
            tension = shearNorm * bendingFactor;
            comp = shearNorm * 0.65;
          }
          const capacity = slot.hasRebar ? 2.6 : 0.68;
          slot.tensionStress = tension / (slot.hasRebar ? 1.85 : 1);
          slot.compressionStress = comp;
          if (!slot.cracked && tension > capacity) {
            slot.cracked = true;
            this.callbacks.onConcreteCrack?.(slot);
          }
          if (slot.cracked) crackedCount++;
        }
      }
      this.integrityPct = Math.max(
        10,
        Math.round(100 - crackedCount / Math.max(1, this.rebarSlots.length) * 85)
      );
    }
    evaluateResult(budgetLeft) {
      const crackedCount = this.rebarSlots.filter((s) => s.cracked).length;
      const withinCode = this.peakDriftPct <= this.level.codeDriftLimitPct;
      const structurallySound = crackedCount === 0 && this.integrityPct >= 80;
      const passed = withinCode && structurallySound;
      let stars = 0;
      if (passed) {
        stars = 1;
        if (this.peakDriftPct <= this.level.codeDriftLimitPct * 0.82) stars = 2;
        if (this.peakDriftPct <= this.level.codeDriftLimitPct * 0.7 || budgetLeft >= 60) {
          stars = Math.min(3, stars + 1);
        }
      }
      let reason = "";
      let lesson = "";
      if (passed) {
        reason = `All ${this.level.stories} school stories stayed safely inside the ${this.level.codeDriftLimitPct.toFixed(1)}% building code drift limit with zero concrete fractures!`;
        if (this.level.id === 1) {
          lesson = "Real-World Win: Steel rebar grids carried the pulling tension forces so the concrete columns flexed safely without snapping!";
        } else if (this.level.id === 2) {
          lesson = "Real-World Win: Your Rubber-Lead Base Isolators decoupled the school from the shaking bedrock, slashing sideways force on every classroom!";
        } else if (this.level.id === 3) {
          lesson = "Real-World Win: Matching your Roof Tuned Mass Damper to the tower\u2019s natural frequency cancelled the dangerous resonant pulse!";
        } else {
          lesson = "Master Seismic Engineer! Combining Rebar, Base Isolation, and a Tuned Mass Damper kept a 5-story school safe through a Magnitude 8.0 Megathrust!";
        }
      } else if (crackedCount > 0) {
        reason = `${crackedCount} unreinforced concrete section${crackedCount > 1 ? "s" : ""} snapped under tension! Peak drift reached ${this.peakDriftPct.toFixed(2)}% (limit ${this.level.codeDriftLimitPct.toFixed(1)}%).`;
        lesson = "Engineering Tip: Embed Steel Rebar Grids in the glowing orange tension zones (especially on the lower stories) so concrete cannot snap when bent.";
      } else {
        reason = `Building swayed past the safety code! Peak drift reached ${this.peakDriftPct.toFixed(2)}% vs. the ${this.level.codeDriftLimitPct.toFixed(1)}% code limit.`;
        if (this.level.id >= 2 && this.isolatorCount < 3) {
          lesson = "Engineering Tip: Install Rubber-Lead Base Isolators on all 3 foundation pads to absorb ground shock before it enters the classrooms!";
        } else if (this.level.id >= 3 && !this.tmd.installed) {
          lesson = "Engineering Tip: Add a Roof Tuned Mass Damper (TMD) and tune its Hz slider to match the Building Natural Frequency!";
        } else if (this.level.id >= 3 && Math.abs(this.tmd.tunedFreqHz - this.effectiveNaturalFreqHz) > 0.3) {
          lesson = `Engineering Tip: Your Roof Damper is tuned to ${this.tmd.tunedFreqHz.toFixed(1)} Hz, but the building sways at ${this.effectiveNaturalFreqHz.toFixed(1)} Hz. Match them closely to cancel resonance!`;
        } else {
          lesson = "Engineering Tip: Try Soft or Balanced Base Isolators and reinforce the lower columns with Steel Rebar Grids to cut inter-story drift.";
        }
      }
      return {
        passed,
        stars,
        peakDriftPct: Math.round(this.peakDriftPct * 100) / 100,
        codeLimitPct: this.level.codeDriftLimitPct,
        integrityPct: this.integrityPct,
        budgetLeft,
        crackedCount,
        reason,
        lesson
      };
    }
  };

  // src/scenes/CutawayScene.ts
  var CutawayScene = class extends import_phaser.default.Scene {
    bus;
    soundCtrl;
    sim;
    activeTool = "rebar";
    budget = 360;
    levelIndex = 0;
    isTitleMode = true;
    lastResult = null;
    totalScore = 0;
    // Visual objects
    bgImage;
    waveGfx;
    shakeTableImg;
    buildingGfx;
    stressGfx;
    slotGfx;
    classroomSprites = [];
    rebarSprites = /* @__PURE__ */ new Map();
    isolatorSprites = [];
    tmdSprite;
    dustParticles = [];
    particleGfx;
    titleSwayTime = 0;
    // Layout coordinates (recomputed on resize)
    worldCx = 640;
    bedrockY = 620;
    buildingW = 360;
    storyH = 88;
    baseGapH = 44;
    hitboxes = [];
    hoveredSlotId = null;
    resizeHandler;
    constructor() {
      super("CutawayScene");
    }
    init(data) {
      this.bus = data.bus;
      this.soundCtrl = data.soundCtrl;
    }
    preload() {
      this.load.image("bg_skyline", "assets/backgrounds/lab_skyline.png");
      this.load.image("shake_table", "assets/sprites/shake_table_platform.png");
      this.load.image("base_isolator", "assets/sprites/base_isolator.png");
      this.load.image("rebar_grid", "assets/sprites/rebar_grid.png");
      this.load.image("tmd_unit", "assets/sprites/tmd_unit.png");
      this.load.image("classroom", "assets/sprites/classroom_cutaway.png");
    }
    create() {
      this.rebarSprites.clear();
      this.classroomSprites = [];
      this.isolatorSprites = [];
      this.dustParticles = [];
      this.sim = new StructuralSimulation(LEVELS[this.levelIndex], {
        onConcreteCrack: (slot) => this.handleConcreteCrack(slot),
        onDriftWarning: () => {
          this.soundCtrl.playSfx("warning_chime", { volume: 0.65 });
        },
        onTestFinished: (res) => this.handleTestFinished(res)
      });
      this.budget = LEVELS[this.levelIndex].budget;
      this.bgImage = this.add.image(0, 0, "bg_skyline").setOrigin(0.5, 0.5).setDepth(0);
      this.shakeTableImg = this.add.image(0, 0, "shake_table").setOrigin(0.5, 0.5).setDepth(2);
      this.waveGfx = this.add.graphics().setDepth(3);
      this.buildingGfx = this.add.graphics().setDepth(4);
      this.stressGfx = this.add.graphics().setDepth(6);
      this.tmdSprite = this.add.image(0, 0, "tmd_unit").setOrigin(0.5, 1).setDepth(7).setVisible(false);
      this.slotGfx = this.add.graphics().setDepth(9);
      this.particleGfx = this.add.graphics().setDepth(10);
      this.rebuildLevelSprites();
      this.recomputeLayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.recomputeLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.input.on("pointermove", (pointer) => {
        if (this.isTitleMode || this.sim.running) {
          this.hoveredSlotId = null;
          return;
        }
        const hit = this.findHitbox(pointer.x, pointer.y);
        this.hoveredSlotId = hit ? hit.id : null;
      });
      this.input.on("pointerdown", (pointer) => {
        this.soundCtrl.unlockAndPlayBgm();
        if (this.isTitleMode || this.sim.running) return;
        const hit = this.findHitbox(pointer.x, pointer.y);
        if (hit) {
          this.handleSlotInteract(hit);
        }
      });
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        this.soundCtrl.stopQuakeRumble();
      });
      this.bus.emit("scene:ready");
    }
    rebuildLevelSprites() {
      for (const spr of this.classroomSprites) spr.destroy();
      this.classroomSprites = [];
      for (const spr of this.rebarSprites.values()) spr.destroy();
      this.rebarSprites.clear();
      for (const spr of this.isolatorSprites) spr.destroy();
      this.isolatorSprites = [];
      const stories = this.sim.level.stories;
      for (let s = 0; s < stories; s++) {
        const cls = this.add.image(0, 0, "classroom").setOrigin(0.5, 1).setDepth(5).setAlpha(0.92);
        this.classroomSprites.push(cls);
      }
      for (const slot of this.sim.rebarSlots) {
        const spr = this.add.image(0, 0, "rebar_grid").setOrigin(0.5, 0.5).setDepth(7).setVisible(false);
        this.rebarSprites.set(slot.id, spr);
      }
      for (let i = 0; i < 3; i++) {
        const iso = this.add.image(0, 0, "base_isolator").setOrigin(0.5, 0.5).setDepth(5).setVisible(false);
        this.isolatorSprites.push(iso);
      }
      this.tmdSprite.setVisible(this.sim.tmd.installed);
    }
    loadLevel(index) {
      const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
      this.levelIndex = clamped;
      this.lastResult = null;
      this.soundCtrl.stopQuakeRumble();
      this.sim.loadLevel(LEVELS[clamped]);
      this.budget = LEVELS[clamped].budget;
      this.activeTool = "rebar";
      this.rebuildLevelSprites();
      this.recomputeLayout(this.scale.width, this.scale.height);
      this.emitHudSync();
    }
    setTool(tool) {
      if (!this.sim.level.unlockedTools.includes(tool)) return;
      this.activeTool = tool;
      this.soundCtrl.playSfx("ui_click", { volume: 0.45 });
      this.emitHudSync();
    }
    setIsolatorStiffness(stiffness) {
      this.sim.isolatorStiffness = stiffness;
      this.soundCtrl.playSfx("ui_click", { volume: 0.45 });
      this.emitHudSync();
    }
    setTmdFreq(hz) {
      this.sim.tmd.tunedFreqHz = Math.round(Math.max(1, Math.min(2.8, hz)) * 10) / 10;
      this.emitHudSync();
    }
    toggleQuakeTest() {
      this.soundCtrl.unlockAndPlayBgm();
      if (this.sim.running) {
        this.sim.stopTest();
        this.soundCtrl.stopQuakeRumble();
        this.soundCtrl.playSfx("ui_click", { volume: 0.5 });
        this.emitHudSync();
      } else {
        this.lastResult = null;
        this.sim.startTest();
        this.soundCtrl.startQuakeRumble();
        this.emitHudSync();
      }
    }
    handleConcreteCrack(slot) {
      this.soundCtrl.playSfx("crack_snap", { volume: 0.78, jitter: 0.12 });
      const hb = this.hitboxes.find((b) => b.id === slot.id);
      if (hb) {
        for (let k = 0; k < 14; k++) {
          this.dustParticles.push({
            x: hb.x + (Math.random() - 0.5) * 24,
            y: hb.y + (Math.random() - 0.5) * 24,
            vx: (Math.random() - 0.5) * 140,
            vy: -40 - Math.random() * 110,
            life: 0.55 + Math.random() * 0.45,
            size: 3 + Math.random() * 4,
            color: k % 3 === 0 ? 16347926 : 13358561
          });
        }
      }
    }
    handleTestFinished(result) {
      this.soundCtrl.stopQuakeRumble();
      this.lastResult = result;
      if (result.passed) {
        this.soundCtrl.playSfx("success_chime", { volume: 0.8 });
        this.totalScore += result.stars * 250 + result.budgetLeft;
      } else {
        this.soundCtrl.playSfx("warning_chime", { volume: 0.8 });
      }
      this.bus.emit("test:finished", result);
      this.emitHudSync();
    }
    findHitbox(px, py) {
      for (const hb of this.hitboxes) {
        if (px >= hb.x - hb.w / 2 && px <= hb.x + hb.w / 2 && py >= hb.y - hb.h / 2 && py <= hb.y + hb.h / 2) {
          return hb;
        }
      }
      return null;
    }
    handleSlotInteract(hb) {
      if (hb.type === "rebar") {
        const slot = this.sim.rebarSlots.find((s) => s.id === hb.id);
        if (!slot) return;
        if (this.activeTool === "remove" || this.activeTool === "rebar" && slot.hasRebar) {
          if (slot.hasRebar) {
            slot.hasRebar = false;
            this.budget += TOOL_COSTS.rebar;
            this.soundCtrl.playSfx("remove", { volume: 0.6 });
            this.emitHudSync();
          }
        } else if (this.activeTool === "rebar") {
          if (this.budget >= TOOL_COSTS.rebar) {
            slot.hasRebar = true;
            this.budget -= TOOL_COSTS.rebar;
            this.soundCtrl.playSfx("place_rebar", { volume: 0.72, jitter: 0.08 });
            this.spawnPlacementSparks(hb.x, hb.y, 3718648);
            this.bus.emit("action:placed", { tool: "rebar", slotId: slot.id });
            this.emitHudSync();
          } else {
            this.soundCtrl.playSfx("warning_chime", { volume: 0.45 });
          }
        }
      } else if (hb.type === "isolator") {
        const iso = this.sim.isolatorSlots.find((s) => s.id === hb.id);
        if (!iso) return;
        if (this.activeTool === "remove" || this.activeTool === "isolator" && iso.installed) {
          if (iso.installed) {
            iso.installed = false;
            this.budget += TOOL_COSTS.isolator;
            this.soundCtrl.playSfx("remove", { volume: 0.6 });
            this.emitHudSync();
          }
        } else if (this.activeTool === "isolator") {
          if (this.budget >= TOOL_COSTS.isolator) {
            iso.installed = true;
            this.budget -= TOOL_COSTS.isolator;
            this.soundCtrl.playSfx("place_isolator", { volume: 0.75, jitter: 0.06 });
            this.spawnPlacementSparks(hb.x, hb.y, 2278750);
            this.bus.emit("action:placed", { tool: "isolator", slotId: iso.id });
            this.emitHudSync();
          } else {
            this.soundCtrl.playSfx("warning_chime", { volume: 0.45 });
          }
        }
      } else if (hb.type === "tmd") {
        if (this.activeTool === "remove" || this.activeTool === "tmd" && this.sim.tmd.installed) {
          if (this.sim.tmd.installed) {
            this.sim.tmd.installed = false;
            this.budget += TOOL_COSTS.tmd;
            this.soundCtrl.playSfx("remove", { volume: 0.6 });
            this.emitHudSync();
          }
        } else if (this.activeTool === "tmd") {
          if (this.budget >= TOOL_COSTS.tmd) {
            this.sim.tmd.installed = true;
            this.budget -= TOOL_COSTS.tmd;
            this.soundCtrl.playSfx("place_tmd", { volume: 0.75 });
            this.spawnPlacementSparks(hb.x, hb.y, 16096779);
            this.bus.emit("action:placed", { tool: "tmd", slotId: "tmd_roof" });
            this.emitHudSync();
          } else {
            this.soundCtrl.playSfx("warning_chime", { volume: 0.45 });
          }
        }
      }
    }
    spawnPlacementSparks(x, y, color) {
      for (let i = 0; i < 10; i++) {
        const ang = Math.PI * 2 * i / 10 + Math.random() * 0.3;
        const spd = 50 + Math.random() * 75;
        this.dustParticles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.32 + Math.random() * 0.2,
          size: 3 + Math.random() * 2.5,
          color
        });
      }
    }
    recomputeLayout(w, h) {
      if (!this.bgImage) return;
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      const isPortrait = h > w * 1.1;
      const isShort = h < 460;
      const topSafe = isShort ? 62 : isPortrait ? 130 : 76;
      const bottomSafe = isShort ? 78 : isPortrait ? 148 : 112;
      const availH = Math.max(220, h - topSafe - bottomSafe);
      this.worldCx = w > 820 ? w * 0.47 : w * 0.44;
      if (isPortrait) this.worldCx = w * 0.5;
      const stories = this.sim.level.stories;
      const maxStackH = availH * 0.9;
      const rawStoryH = Math.floor((maxStackH - 130) / Math.max(2, stories));
      this.storyH = Math.max(46, Math.min(86, rawStoryH));
      this.baseGapH = Math.max(28, Math.min(44, Math.round(this.storyH * 0.52)));
      this.buildingW = Math.max(
        200,
        Math.min(370, Math.round(Math.min(w * (isPortrait ? 0.72 : 0.42), this.storyH * 4.5)))
      );
      const tableH = Math.max(58, Math.min(92, Math.round(this.buildingW * 0.24)));
      this.bedrockY = h - bottomSafe - Math.round(tableH * 0.48);
      const tableScale = this.buildingW * 1.72 / 767;
      this.shakeTableImg.setScale(tableScale);
    }
    stepDeterministic(dtSec) {
      this.sim.step(dtSec, this.budget);
      this.updateParticles(dtSec);
      this.renderWorld();
      this.emitHudSync();
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      if (this.isTitleMode) {
        this.titleSwayTime += dt;
        this.sim.updatePreviewStress(dt);
      } else {
        this.sim.step(dt, this.budget);
        if (this.sim.running) {
          const intensity = Math.min(1, Math.abs(this.sim.groundAccel) / Math.max(0.3, this.sim.level.peakGroundAccel));
          this.soundCtrl.setRumbleIntensity(intensity);
        }
      }
      this.updateParticles(dt);
      this.renderWorld();
      this.emitHudSync();
    }
    updateParticles(dt) {
      for (let i = this.dustParticles.length - 1; i >= 0; i--) {
        const p = this.dustParticles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.dustParticles.splice(i, 1);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 260 * dt;
        }
      }
    }
    renderWorld() {
      const cx = this.worldCx;
      const by = this.bedrockY;
      const bw = this.buildingW;
      const sh = this.storyH;
      const stories = this.sim.level.stories;
      const groundX = this.isTitleMode ? Math.sin(this.titleSwayTime * 2.1) * 10 : this.sim.groundDisp;
      const tableCenterY = by;
      this.shakeTableImg.setPosition(cx + groundX * 0.55, tableCenterY);
      const deckY = tableCenterY - this.shakeTableImg.displayHeight * 0.11;
      this.waveGfx.clear();
      const waveAmp = this.sim.running ? 9 + Math.min(18, Math.abs(this.sim.groundAccel) * 20) : this.isTitleMode ? 7 : 4;
      const waveColor = this.sim.isResonantPulseActive ? 16096779 : 3718648;
      const waveW = bw * 1.46;
      const waveY = tableCenterY + this.shakeTableImg.displayHeight * 0.22;
      this.waveGfx.lineStyle(10, waveColor, this.sim.running ? 0.34 : 0.18);
      this.waveGfx.beginPath();
      for (let x = -waveW / 2; x <= waveW / 2; x += 10) {
        const phase = x / 32 - this.sim.seismicWavePhase * 2.4;
        const wy = waveY + Math.sin(phase) * waveAmp * Math.cos(x / (waveW / 2) * (Math.PI / 2));
        if (x === -waveW / 2) this.waveGfx.moveTo(cx + x, wy);
        else this.waveGfx.lineTo(cx + x, wy);
      }
      this.waveGfx.strokePath();
      this.waveGfx.lineStyle(3, 14742270, this.sim.running ? 0.95 : 0.7);
      this.waveGfx.beginPath();
      for (let x = -waveW / 2; x <= waveW / 2; x += 8) {
        const phase = x / 32 - this.sim.seismicWavePhase * 2.4;
        const wy = waveY + Math.sin(phase) * waveAmp * Math.cos(x / (waveW / 2) * (Math.PI / 2));
        if (x === -waveW / 2) this.waveGfx.moveTo(cx + x, wy);
        else this.waveGfx.lineTo(cx + x, wy);
      }
      this.waveGfx.strokePath();
      this.waveGfx.lineStyle(4, waveColor, this.sim.running ? 0.85 : 0.45);
      this.waveGfx.lineBetween(
        cx + groundX * 0.55 - bw * 0.54,
        deckY + 2,
        cx + groundX * 0.55 + bw * 0.54,
        deckY + 2
      );
      const baseShearX = this.isTitleMode ? -groundX * 0.25 : this.sim.baseDisp;
      const foundationX = cx + groundX + baseShearX;
      const foundationY = deckY - this.baseGapH;
      this.buildingGfx.clear();
      this.stressGfx.clear();
      this.slotGfx.clear();
      this.hitboxes = [];
      const isoOffsets = [-bw * 0.36, 0, bw * 0.36];
      const isoScale = Math.min(0.24, this.baseGapH * 1.15 / 180);
      for (let i = 0; i < 3; i++) {
        const padBottomX = cx + groundX + isoOffsets[i];
        const padTopX = foundationX + isoOffsets[i];
        const isoSlot = this.sim.isolatorSlots[i];
        const spr = this.isolatorSprites[i];
        if (isoSlot.installed) {
          spr.setVisible(true);
          spr.setPosition((padBottomX + padTopX) * 0.5, (deckY + foundationY) * 0.5);
          spr.setScale(isoScale);
          spr.setRotation(import_phaser.default.Math.Clamp((padTopX - padBottomX) * 0.012, -0.25, 0.25));
        } else {
          spr.setVisible(false);
          this.buildingGfx.fillStyle(6583435, 1);
          this.buildingGfx.lineStyle(2, 1976635, 1);
          this.buildingGfx.beginPath();
          this.buildingGfx.moveTo(padBottomX - 18, deckY);
          this.buildingGfx.lineTo(padBottomX + 18, deckY);
          this.buildingGfx.lineTo(padTopX + 16, foundationY);
          this.buildingGfx.lineTo(padTopX - 16, foundationY);
          this.buildingGfx.closePath();
          this.buildingGfx.fillPath();
          this.buildingGfx.strokePath();
        }
        if (this.sim.level.unlockedTools.includes("isolator")) {
          this.hitboxes.push({
            type: "isolator",
            id: isoSlot.id,
            x: (padBottomX + padTopX) * 0.5,
            y: (deckY + foundationY) * 0.5,
            w: 58,
            h: Math.max(44, this.baseGapH + 10)
          });
        }
      }
      this.buildingGfx.fillStyle(9741240, 1);
      this.buildingGfx.lineStyle(2.5, 1976635, 1);
      this.buildingGfx.fillRoundedRect(foundationX - bw / 2 - 12, foundationY - 12, bw + 24, 14, 3);
      this.buildingGfx.strokeRoundedRect(foundationX - bw / 2 - 12, foundationY - 12, bw + 24, 14, 3);
      const colW = Math.max(18, Math.round(bw * 0.08));
      const slabH = 12;
      let prevFloorX = foundationX;
      let prevFloorY = foundationY - 12;
      for (let s = 0; s < stories; s++) {
        const demoDisp = this.isTitleMode ? Math.sin(this.titleSwayTime * 2.1 - s * 0.35) * (6 + s * 4) : this.sim.storyDisp[s];
        const topFloorX = foundationX + demoDisp;
        const topFloorY = prevFloorY - sh;
        this.buildingGfx.fillStyle(16315624, 0.94);
        this.buildingGfx.beginPath();
        this.buildingGfx.moveTo(prevFloorX - bw / 2 + colW, prevFloorY);
        this.buildingGfx.lineTo(prevFloorX + bw / 2 - colW, prevFloorY);
        this.buildingGfx.lineTo(topFloorX + bw / 2 - colW, topFloorY + slabH);
        this.buildingGfx.lineTo(topFloorX - bw / 2 + colW, topFloorY + slabH);
        this.buildingGfx.closePath();
        this.buildingGfx.fillPath();
        this.buildingGfx.lineStyle(1, 13358561, 0.7);
        const midX = (prevFloorX + topFloorX) * 0.5;
        this.buildingGfx.strokeRect(midX - bw * 0.34, topFloorY + slabH + 6, bw * 0.68, sh - slabH - 14);
        const clsSpr = this.classroomSprites[s];
        if (clsSpr) {
          const clsScale = Math.min((bw - colW * 2.4) / 504, (sh - slabH - 6) / 195);
          clsSpr.setPosition((prevFloorX + topFloorX) * 0.5, prevFloorY - 2);
          clsSpr.setScale(clsScale);
          clsSpr.setRotation(import_phaser.default.Math.Clamp((topFloorX - prevFloorX) * 4e-3, -0.09, 0.09));
        }
        this.drawConcreteColumn(
          prevFloorX - bw / 2 + colW / 2,
          prevFloorY,
          topFloorX - bw / 2 + colW / 2,
          topFloorY + slabH,
          colW
        );
        this.drawConcreteColumn(
          prevFloorX + bw / 2 - colW / 2,
          prevFloorY,
          topFloorX + bw / 2 - colW / 2,
          topFloorY + slabH,
          colW
        );
        this.buildingGfx.fillStyle(11977423, 1);
        this.buildingGfx.lineStyle(2, 1976635, 1);
        this.buildingGfx.fillRect(topFloorX - bw / 2 - 4, topFloorY, bw + 8, slabH);
        this.buildingGfx.strokeRect(topFloorX - bw / 2 - 4, topFloorY, bw + 8, slabH);
        const storySlots = this.sim.rebarSlots.filter((sl) => sl.story === s);
        for (const slot of storySlots) {
          let sx = 0;
          let sy = 0;
          let sw = 0;
          let shBox = 0;
          if (slot.kind === "col_left") {
            sx = (prevFloorX + topFloorX) * 0.5 - bw / 2 + colW / 2;
            sy = (prevFloorY + topFloorY + slabH) * 0.5;
            sw = Math.max(44, colW + 22);
            shBox = Math.max(44, sh - slabH - 4);
          } else if (slot.kind === "col_right") {
            sx = (prevFloorX + topFloorX) * 0.5 + bw / 2 - colW / 2;
            sy = (prevFloorY + topFloorY + slabH) * 0.5;
            sw = Math.max(44, colW + 22);
            shBox = Math.max(44, sh - slabH - 4);
          } else {
            sx = topFloorX;
            sy = topFloorY + slabH * 0.5;
            sw = Math.max(72, bw * 0.48);
            shBox = Math.max(38, slabH + 22);
          }
          this.hitboxes.push({
            type: "rebar",
            id: slot.id,
            x: sx,
            y: sy,
            w: sw,
            h: shBox
          });
          this.drawStressOverlay(slot, sx, sy, colW, sh - slabH, bw * 0.56, slabH);
          const rebarSpr = this.rebarSprites.get(slot.id);
          if (rebarSpr) {
            if (slot.hasRebar) {
              rebarSpr.setVisible(true);
              rebarSpr.setPosition(sx, sy);
              if (slot.kind === "beam_center") {
                rebarSpr.setDisplaySize(bw * 0.52, Math.max(18, slabH + 8));
                rebarSpr.setRotation(0);
              } else {
                rebarSpr.setDisplaySize(Math.max(24, colW + 6), sh - slabH - 6);
                rebarSpr.setRotation(import_phaser.default.Math.Clamp((topFloorX - prevFloorX) * 8e-3, -0.18, 0.18));
              }
            } else {
              rebarSpr.setVisible(false);
            }
          }
        }
        prevFloorX = topFloorX;
        prevFloorY = topFloorY;
      }
      const roofX = prevFloorX;
      const roofY = prevFloorY;
      this.buildingGfx.fillStyle(3359061, 1);
      this.buildingGfx.fillRect(roofX - bw / 2 - 6, roofY - 8, bw + 12, 8);
      const tmdW = Math.min(132, bw * 0.44);
      const tmdH = Math.round(tmdW * 0.65);
      if (this.sim.tmd.installed) {
        this.tmdSprite.setVisible(true);
        const tmdScale = tmdW / 340;
        this.tmdSprite.setScale(tmdScale);
        const counterShift = this.sim.tmd.displacement * 0.42;
        this.tmdSprite.setPosition(roofX + counterShift, roofY - 6);
        if (this.sim.running && Math.abs(counterShift) > 2) {
          this.stressGfx.lineStyle(3, 16096779, 0.9);
          this.stressGfx.lineBetween(
            roofX,
            roofY - tmdH - 12,
            roofX + counterShift * 1.4,
            roofY - tmdH - 12
          );
        }
      } else {
        this.tmdSprite.setVisible(false);
      }
      if (this.sim.level.unlockedTools.includes("tmd")) {
        this.hitboxes.push({
          type: "tmd",
          id: "tmd_roof",
          x: roofX,
          y: roofY - tmdH * 0.5 - 6,
          w: Math.max(96, tmdW + 16),
          h: Math.max(58, tmdH + 10)
        });
      }
      if (!this.isTitleMode && !this.sim.running) {
        this.drawInteractiveSlots();
      }
      this.particleGfx.clear();
      for (const p of this.dustParticles) {
        this.particleGfx.fillStyle(p.color, Math.min(1, p.life * 2));
        this.particleGfx.fillCircle(p.x, p.y, p.size);
      }
    }
    drawConcreteColumn(x1, y1, x2, y2, w) {
      const hw = w / 2;
      this.buildingGfx.fillStyle(13358561, 1);
      this.buildingGfx.lineStyle(2, 1976635, 1);
      this.buildingGfx.beginPath();
      this.buildingGfx.moveTo(x1 - hw, y1);
      this.buildingGfx.lineTo(x1 + hw, y1);
      this.buildingGfx.lineTo(x2 + hw, y2);
      this.buildingGfx.lineTo(x2 - hw, y2);
      this.buildingGfx.closePath();
      this.buildingGfx.fillPath();
      this.buildingGfx.strokePath();
    }
    drawStressOverlay(slot, sx, sy, colW, colH, beamW, slabH) {
      const tAlpha = import_phaser.default.Math.Clamp(slot.tensionStress * 0.72, 0, 0.85);
      const cAlpha = import_phaser.default.Math.Clamp(slot.compressionStress * 0.52, 0, 0.65);
      if (slot.kind === "beam_center") {
        if (cAlpha > 0.08) {
          this.stressGfx.fillStyle(3900150, cAlpha);
          this.stressGfx.fillRect(sx - beamW / 2, sy - slabH / 2, beamW, slabH * 0.48);
        }
        if (tAlpha > 0.08) {
          const tCol = slot.hasRebar ? 2278750 : slot.tensionStress > 0.65 ? 15680580 : 16347926;
          this.stressGfx.fillStyle(tCol, tAlpha);
          this.stressGfx.fillRect(sx - beamW / 2, sy, beamW, slabH * 0.56);
        }
      } else {
        const isLeft = slot.kind === "col_left";
        if (cAlpha > 0.08) {
          this.stressGfx.fillStyle(3900150, cAlpha);
          this.stressGfx.fillRect(isLeft ? sx : sx - colW * 0.45, sy - colH / 2 + 4, colW * 0.45, colH - 8);
        }
        if (tAlpha > 0.08) {
          const tCol = slot.hasRebar ? 2278750 : slot.tensionStress > 0.65 ? 15680580 : 16347926;
          this.stressGfx.fillStyle(tCol, tAlpha);
          this.stressGfx.fillRect(isLeft ? sx - colW * 0.5 : sx, sy - colH / 2 + 4, colW * 0.5, colH - 8);
        }
      }
      if (slot.cracked) {
        this.stressGfx.lineStyle(3, 15680580, 1);
        this.stressGfx.beginPath();
        this.stressGfx.moveTo(sx - 10, sy - 10);
        this.stressGfx.lineTo(sx + 4, sy - 2);
        this.stressGfx.lineTo(sx - 5, sy + 6);
        this.stressGfx.lineTo(sx + 10, sy + 12);
        this.stressGfx.strokePath();
      }
    }
    drawInteractiveSlots() {
      const pulse = 0.55 + 0.45 * Math.sin(this.time.now * 5e-3);
      for (const hb of this.hitboxes) {
        const isHovered = this.hoveredSlotId === hb.id;
        const matchesTool = this.activeTool === "rebar" && hb.type === "rebar" || this.activeTool === "isolator" && hb.type === "isolator" || this.activeTool === "tmd" && hb.type === "tmd" || this.activeTool === "remove";
        if (!matchesTool && !isHovered) continue;
        let installed = false;
        if (hb.type === "rebar") {
          installed = Boolean(this.sim.rebarSlots.find((s) => s.id === hb.id)?.hasRebar);
        } else if (hb.type === "isolator") {
          installed = Boolean(this.sim.isolatorSlots.find((s) => s.id === hb.id)?.installed);
        } else if (hb.type === "tmd") {
          installed = this.sim.tmd.installed;
        }
        if (this.activeTool === "remove" && !installed) continue;
        const color = this.activeTool === "remove" ? 15680580 : installed ? 2278750 : hb.type === "tmd" ? 16096779 : 3718648;
        const alpha = isHovered ? 0.95 : installed ? 0.45 : 0.4 + pulse * 0.35;
        const drawW = Math.min(hb.w, hb.type === "rebar" ? 42 : hb.w - 4);
        const drawH = Math.min(hb.h, hb.type === "rebar" ? 42 : hb.h - 4);
        this.slotGfx.lineStyle(isHovered ? 3 : 2, color, alpha);
        this.slotGfx.strokeRoundedRect(hb.x - drawW / 2, hb.y - drawH / 2, drawW, drawH, 6);
        if (isHovered) {
          this.slotGfx.fillStyle(color, 0.22);
          this.slotGfx.fillRoundedRect(hb.x - drawW / 2, hb.y - drawH / 2, drawW, drawH, 6);
        }
      }
    }
    emitHudSync() {
      this.bus.emit("hud:sync", {
        levelIndex: this.levelIndex,
        level: this.sim.level,
        budget: this.budget,
        activeTool: this.activeTool,
        running: this.sim.running,
        elapsedSec: this.sim.elapsedSec,
        storyDriftPct: [...this.sim.storyDriftPct],
        storyPeakDriftPct: [...this.sim.storyPeakDriftPct],
        peakDriftPct: this.sim.peakDriftPct,
        integrityPct: this.sim.integrityPct,
        effectiveNaturalFreqHz: this.sim.effectiveNaturalFreqHz,
        isResonantPulseActive: this.sim.isResonantPulseActive,
        seismoHistory: this.sim.seismoHistory,
        rebarCount: this.sim.rebarCount,
        isolatorCount: this.sim.isolatorCount,
        isolatorStiffness: this.sim.isolatorStiffness,
        tmdInstalled: this.sim.tmd.installed,
        tmdFreqHz: this.sim.tmd.tunedFreqHz,
        isTitleMode: this.isTitleMode
      });
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    bus;
    soundCtrl;
    progress;
    lastPayload = null;
    tutorialStep = 0;
    tutorialActive = false;
    conceptQueue = [];
    isGlossaryMode = false;
    // DOM refs
    titleOverlay = document.getElementById("title-overlay");
    topHud = document.getElementById("top-hud");
    midHud = document.getElementById("mid-hud");
    bottomDock = document.getElementById("bottom-dock");
    hudLevelLabel = document.getElementById("hud-level-label");
    hudLevelName = document.getElementById("hud-level-name");
    hudBudget = document.getElementById("hud-budget");
    hudCodeLimit = document.getElementById("hud-code-limit");
    hudTimer = document.getElementById("hud-timer");
    hudBldgFreq = document.getElementById("hud-bldg-freq");
    hudPulseFreq = document.getElementById("hud-pulse-freq");
    driftRows = document.getElementById("drift-rows");
    seismoCanvas = document.getElementById("seismo-canvas");
    seismoCtx = this.seismoCanvas.getContext("2d");
    tuningStrip = document.getElementById("tuning-strip");
    btnQuake = document.getElementById("btn-quake");
    btnMute = document.getElementById("btn-mute");
    btnGlossary = document.getElementById("btn-glossary");
    btnStart = document.getElementById("btn-start");
    tutBanner = document.getElementById("tutorial-banner");
    tutStepLabel = document.getElementById("tut-step-label");
    tutText = document.getElementById("tut-text");
    tutNext = document.getElementById("tut-next");
    tutSkip = document.getElementById("tut-skip");
    conceptModal = document.getElementById("concept-modal");
    conceptTag = document.getElementById("concept-tag");
    conceptTitle = document.getElementById("concept-title");
    conceptDiagram = document.getElementById("concept-diagram");
    conceptBody = document.getElementById("concept-body");
    conceptTip = document.getElementById("concept-tip");
    conceptClose = document.getElementById("concept-close");
    glossaryTabs = document.getElementById("glossary-tabs");
    resultModal = document.getElementById("result-modal");
    resultTag = document.getElementById("result-tag");
    resultTitle = document.getElementById("result-title");
    resultStars = document.getElementById("result-stars");
    resultBody = document.getElementById("result-body");
    resDrift = document.getElementById("res-drift");
    resIntegrity = document.getElementById("res-integrity");
    resBudget = document.getElementById("res-budget");
    resultLesson = document.getElementById("result-lesson");
    resultRetry = document.getElementById("result-retry");
    resultNext = document.getElementById("result-next");
    toolButtons = {
      rebar: document.getElementById("tool-rebar"),
      isolator: document.getElementById("tool-isolator"),
      tmd: document.getElementById("tool-tmd"),
      remove: document.getElementById("tool-remove")
    };
    renderedStoryCount = -1;
    lastTuningKey = "";
    constructor(bus, soundCtrl, progress) {
      this.bus = bus;
      this.soundCtrl = soundCtrl;
      this.progress = progress;
      this.bindDomEvents();
      this.bindBusEvents();
      this.updateMuteIcon();
    }
    bindDomEvents() {
      this.btnStart.addEventListener("click", () => {
        this.soundCtrl.unlockAndPlayBgm();
        this.soundCtrl.playSfx("ui_click", { volume: 0.55 });
        this.startFromTitle();
      });
      this.btnMute.addEventListener("click", () => {
        this.soundCtrl.toggleMute();
        this.updateMuteIcon();
      });
      this.btnGlossary.addEventListener("click", () => {
        this.soundCtrl.playSfx("ui_click", { volume: 0.45 });
        this.openGlossary("compression_tension");
      });
      Object.keys(this.toolButtons).forEach((tool) => {
        this.toolButtons[tool].addEventListener("click", () => {
          this.bus.emit("ui:selectTool", tool);
        });
      });
      this.btnQuake.addEventListener("click", () => {
        if (this.tutorialActive && this.tutorialStep === 3) {
          this.finishTutorial();
        }
        this.bus.emit("ui:toggleQuake");
      });
      this.tutNext.addEventListener("click", () => {
        this.soundCtrl.playSfx("ui_click", { volume: 0.45 });
        if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
          this.tutorialStep++;
          this.renderTutorial();
        } else {
          this.finishTutorial();
        }
      });
      this.tutSkip.addEventListener("click", () => {
        this.soundCtrl.playSfx("ui_click", { volume: 0.4 });
        this.finishTutorial();
      });
      this.conceptClose.addEventListener("click", () => {
        this.soundCtrl.playSfx("ui_click", { volume: 0.45 });
        this.closeConceptModal();
      });
      this.resultRetry.addEventListener("click", () => {
        this.soundCtrl.playSfx("ui_click", { volume: 0.5 });
        this.resultModal.classList.add("hidden");
        this.setModalOpen(false);
        this.bus.emit("ui:retryLevel");
      });
      this.resultNext.addEventListener("click", () => {
        this.soundCtrl.playSfx("ui_click", { volume: 0.55 });
        this.resultModal.classList.add("hidden");
        this.setModalOpen(false);
        this.bus.emit("ui:nextLevel");
      });
    }
    bindBusEvents() {
      this.bus.on("hud:sync", (payload) => {
        this.lastPayload = payload;
        this.renderHud(payload);
      });
      this.bus.on("level:entered", (levelIndex) => {
        const lvl = LEVELS[levelIndex];
        if (!lvl) return;
        if (levelIndex === 0) {
          if (!this.progress.tutorialDone) {
            this.startTutorial();
          }
          return;
        }
        const unseen = lvl.introConcepts.filter((id) => !this.progress.seenConcepts.includes(id));
        if (unseen.length > 0) {
          this.conceptQueue.push(...unseen);
          this.showNextConcept();
        }
      });
      this.bus.on("action:placed", (info) => {
        if (this.tutorialActive && this.tutorialStep === 1 && info.tool === "rebar") {
          this.tutorialStep = 2;
          this.renderTutorial();
        }
      });
      this.bus.on("test:finished", (result) => {
        this.showResultModal(result);
      });
    }
    setModalOpen(open) {
      const uiRoot = document.getElementById("ui-root");
      if (uiRoot) {
        uiRoot.style.visibility = open ? "hidden" : "visible";
      }
    }
    startFromTitle() {
      this.titleOverlay.classList.add("hidden");
      this.topHud.classList.remove("hidden");
      this.midHud.classList.remove("hidden");
      this.bottomDock.classList.remove("hidden");
      this.setModalOpen(false);
      this.bus.emit("ui:startGame");
    }
    updateMuteIcon() {
      this.btnMute.textContent = this.soundCtrl.isMuted() ? "SFX OFF" : "SFX ON";
    }
    startTutorial() {
      this.tutorialActive = true;
      this.tutorialStep = 0;
      this.tutBanner.classList.remove("hidden");
      this.renderTutorial();
    }
    renderTutorial() {
      const item = TUTORIAL_STEPS[this.tutorialStep];
      if (!item) {
        this.finishTutorial();
        return;
      }
      this.tutStepLabel.textContent = item.step;
      this.tutText.textContent = item.text;
      this.tutNext.textContent = item.action;
    }
    finishTutorial() {
      this.tutorialActive = false;
      this.progress.tutorialDone = true;
      this.tutBanner.classList.add("hidden");
      this.bus.emit("progress:save");
    }
    showNextConcept() {
      if (this.conceptQueue.length === 0) {
        this.setModalOpen(false);
        if (this.lastPayload?.levelIndex === 0 && !this.progress.tutorialDone) {
          this.startTutorial();
        }
        return;
      }
      const id = this.conceptQueue.shift();
      if (!this.progress.seenConcepts.includes(id)) {
        this.progress.seenConcepts.push(id);
        this.bus.emit("progress:save");
      }
      this.isGlossaryMode = false;
      this.glossaryTabs.classList.add("hidden");
      this.renderConcept(id);
      this.setModalOpen(true);
      this.conceptModal.classList.remove("hidden");
    }
    openGlossary(initialId) {
      this.isGlossaryMode = true;
      this.glossaryTabs.classList.remove("hidden");
      this.glossaryTabs.innerHTML = "";
      const allIds = Object.keys(CONCEPTS);
      for (const id of allIds) {
        const btn = document.createElement("button");
        btn.className = "tune-chip" + (id === initialId ? " active" : "");
        btn.textContent = CONCEPTS[id].shortName;
        btn.addEventListener("click", () => {
          this.soundCtrl.playSfx("ui_click", { volume: 0.4 });
          this.glossaryTabs.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          this.renderConcept(id);
        });
        this.glossaryTabs.appendChild(btn);
      }
      this.renderConcept(initialId);
      this.setModalOpen(true);
      this.conceptModal.classList.remove("hidden");
    }
    renderConcept(id) {
      const c = CONCEPTS[id];
      this.conceptTag.textContent = c.tag;
      this.conceptTitle.textContent = c.title;
      this.conceptDiagram.innerHTML = c.svg;
      this.conceptBody.textContent = c.body;
      this.conceptTip.textContent = c.tip;
    }
    closeConceptModal() {
      this.conceptModal.classList.add("hidden");
      if (!this.isGlossaryMode) {
        this.showNextConcept();
      } else {
        this.setModalOpen(false);
      }
    }
    showResultModal(result) {
      this.resultTag.textContent = result.passed ? "SHAKE-TABLE CODE PASSED" : "STRUCTURAL CODE FAILURE";
      this.resultTitle.textContent = result.passed ? "SCHOOL SURVIVED SAFELY!" : "REINFORCEMENT NEEDED";
      this.resultTitle.style.color = result.passed ? "#22c55e" : "#f97316";
      const filled = "\u2605".repeat(result.stars);
      const empty = "\u2606".repeat(3 - result.stars);
      this.resultStars.textContent = filled + empty;
      this.resultStars.style.color = result.passed ? "#f59e0b" : "#475569";
      this.resultBody.textContent = result.reason;
      this.resDrift.textContent = `${result.peakDriftPct.toFixed(2)}%`;
      this.resDrift.style.color = result.peakDriftPct <= result.codeLimitPct ? "#22c55e" : "#ef4444";
      this.resIntegrity.textContent = `${result.integrityPct}%`;
      this.resIntegrity.style.color = result.integrityPct >= 80 ? "#22c55e" : "#ef4444";
      this.resBudget.textContent = `$${result.budgetLeft}`;
      this.resultLesson.textContent = result.lesson;
      const isLastLevel = (this.lastPayload?.levelIndex ?? 0) >= LEVELS.length - 1;
      if (result.passed) {
        this.resultNext.classList.remove("hidden");
        this.resultNext.textContent = isLastLevel ? "PLAY AGAIN FROM LVL 1" : "NEXT CHALLENGE";
      } else {
        this.resultNext.classList.add("hidden");
      }
      this.setModalOpen(true);
      this.resultModal.classList.remove("hidden");
    }
    renderHud(p) {
      if (p.isTitleMode) return;
      this.hudLevelLabel.textContent = `LEVEL ${p.level.id}/${LEVELS.length}`;
      this.hudLevelName.textContent = `${p.level.name} \xB7 M ${p.level.magnitude.toFixed(1)}`;
      this.hudBudget.textContent = `$${p.budget}`;
      this.hudCodeLimit.textContent = `\u2264 ${p.level.codeDriftLimitPct.toFixed(1)}%`;
      if (p.running) {
        const rem = Math.max(0, p.level.quakeDurationSec - p.elapsedSec);
        this.hudTimer.textContent = p.isResonantPulseActive ? `RESONANCE! ${rem.toFixed(1)}s` : `QUAKE ${rem.toFixed(1)}s`;
        this.hudTimer.style.color = p.isResonantPulseActive ? "#ef4444" : "#f59e0b";
        this.btnQuake.textContent = "STOP / EDIT";
        this.btnQuake.classList.remove("btn-amber");
      } else {
        this.hudTimer.textContent = "READY";
        this.hudTimer.style.color = "#38bdf8";
        this.btnQuake.textContent = "RUN QUAKE TEST";
        this.btnQuake.classList.add("btn-amber");
      }
      this.hudBldgFreq.textContent = `Bldg: ${p.effectiveNaturalFreqHz.toFixed(1)} Hz`;
      this.hudPulseFreq.textContent = `Pulse: ${p.level.resonantPulseFreqHz.toFixed(1)} Hz`;
      Object.keys(this.toolButtons).forEach((tool) => {
        const btn = this.toolButtons[tool];
        const unlocked = p.level.unlockedTools.includes(tool);
        btn.disabled = !unlocked || p.running;
        btn.classList.toggle("active", p.activeTool === tool && unlocked);
        btn.classList.toggle("locked", !unlocked);
        const costEl = btn.querySelector(".tool-cost");
        if (costEl) {
          if (!unlocked) {
            costEl.textContent = tool === "isolator" ? "Lvl 2" : "Lvl 3";
          } else if (tool === "remove") {
            costEl.textContent = "Refund";
          } else {
            costEl.textContent = `$${TOOL_COSTS[tool]}`;
          }
        }
      });
      const showIsoTune = !p.running && p.level.unlockedTools.includes("isolator") && (p.activeTool === "isolator" || p.isolatorCount > 0);
      const showTmdTune = !p.running && p.level.unlockedTools.includes("tmd") && (p.activeTool === "tmd" || p.tmdInstalled);
      const tuningKey = `${showIsoTune}:${p.isolatorStiffness}:${showTmdTune}:${p.tmdFreqHz.toFixed(1)}:${p.effectiveNaturalFreqHz.toFixed(1)}`;
      if (tuningKey !== this.lastTuningKey) {
        this.lastTuningKey = tuningKey;
        if (!showIsoTune && !showTmdTune) {
          this.tuningStrip.classList.add("hidden");
        } else {
          this.tuningStrip.classList.remove("hidden");
          this.renderTuningStrip(showIsoTune, showTmdTune, p);
        }
      }
      if (this.renderedStoryCount !== p.level.stories) {
        this.renderedStoryCount = p.level.stories;
        this.driftRows.innerHTML = "";
        for (let s = p.level.stories - 1; s >= 0; s--) {
          const row = document.createElement("div");
          row.className = "drift-row";
          row.innerHTML = `
          <div class="drift-row-top">
            <span>Floor ${s + 1}</span>
            <span id="drift-val-${s}" style="font-family: var(--font-mono);">0.00%</span>
          </div>
          <div class="drift-bar-bg">
            <div class="drift-bar-fill" id="drift-fill-${s}"></div>
            <div class="drift-limit-line"></div>
          </div>
        `;
          this.driftRows.appendChild(row);
        }
      }
      const maxScalePct = p.level.codeDriftLimitPct / 0.72;
      for (let s = 0; s < p.level.stories; s++) {
        const val = p.running ? p.storyDriftPct[s] : p.storyPeakDriftPct[s];
        const valEl = document.getElementById(`drift-val-${s}`);
        const fillEl = document.getElementById(`drift-fill-${s}`);
        if (valEl && fillEl) {
          valEl.textContent = `${val.toFixed(2)}%`;
          const wPct = Math.min(100, val / maxScalePct * 100);
          fillEl.style.width = `${wPct}%`;
          if (val > p.level.codeDriftLimitPct) {
            fillEl.style.backgroundColor = "#ef4444";
            valEl.style.color = "#ef4444";
          } else if (val > p.level.codeDriftLimitPct * 0.78) {
            fillEl.style.backgroundColor = "#f59e0b";
            valEl.style.color = "#f59e0b";
          } else {
            fillEl.style.backgroundColor = "#22c55e";
            valEl.style.color = "#cbd5e1";
          }
        }
      }
      this.drawSeismograph(p.seismoHistory, p.isResonantPulseActive);
    }
    renderTuningStrip(showIso, showTmd, p) {
      this.tuningStrip.innerHTML = "";
      if (showIso) {
        const grp = document.createElement("div");
        grp.className = "tune-group";
        const lbl = document.createElement("span");
        lbl.textContent = "Isolator Flex:";
        lbl.style.color = "#94a3b8";
        grp.appendChild(lbl);
        ["stiff", "balanced", "soft"].forEach((mode) => {
          const btn = document.createElement("button");
          btn.className = "tune-chip" + (p.isolatorStiffness === mode ? " active" : "");
          btn.textContent = mode[0].toUpperCase() + mode.slice(1);
          btn.addEventListener("click", () => {
            this.bus.emit("ui:setIsolatorStiffness", mode);
          });
          grp.appendChild(btn);
        });
        this.tuningStrip.appendChild(grp);
      }
      if (showTmd) {
        const grp = document.createElement("div");
        grp.className = "tune-group";
        const matched = Math.abs(p.tmdFreqHz - p.effectiveNaturalFreqHz) <= 0.25;
        const lbl = document.createElement("span");
        lbl.innerHTML = `Damper Tune: <b style="font-family: var(--font-mono); color:${matched ? "#22c55e" : "#f59e0b"}">${p.tmdFreqHz.toFixed(1)} Hz</b>`;
        grp.appendChild(lbl);
        const slider = document.createElement("input");
        slider.type = "range";
        slider.min = "1.0";
        slider.max = "2.8";
        slider.step = "0.1";
        slider.value = p.tmdFreqHz.toFixed(1);
        slider.className = "tune-slider";
        slider.addEventListener("input", () => {
          this.bus.emit("ui:setTmdFreq", parseFloat(slider.value));
        });
        grp.appendChild(slider);
        const matchBadge = document.createElement("span");
        matchBadge.style.fontSize = "11px";
        matchBadge.style.color = matched ? "#22c55e" : "#94a3b8";
        matchBadge.textContent = matched ? "TUNED!" : `Match ${p.effectiveNaturalFreqHz.toFixed(1)} Hz`;
        grp.appendChild(matchBadge);
        this.tuningStrip.appendChild(grp);
      }
    }
    drawSeismograph(history, resonant) {
      const ctx = this.seismoCtx;
      if (!ctx) return;
      const w = this.seismoCanvas.width;
      const h = this.seismoCanvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
      ctx.strokeStyle = resonant ? "#f59e0b" : "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      const len = history.length;
      for (let i = 0; i < len; i++) {
        const x = i / Math.max(1, len - 1) * w;
        const y = h / 2 - Math.max(-1, Math.min(1, history[i])) * (h * 0.42);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  };

  // src/main.ts
  var DEFAULT_PROGRESS = {
    schemaVersion: 1,
    highestUnlockedLevel: 0,
    starsByLevel: {},
    seenConcepts: [],
    tutorialDone: false,
    bestScore: 0
  };
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((r) => setTimeout(r, 400))
        ]);
      } catch {
      }
    }
    const loaded = await loadState("seismic_skyline_save", DEFAULT_PROGRESS);
    const progress = {
      ...structuredClone(DEFAULT_PROGRESS),
      ...loaded && typeof loaded === "object" ? loaded : {},
      starsByLevel: loaded && loaded.starsByLevel && typeof loaded.starsByLevel === "object" ? { ...loaded.starsByLevel } : {},
      seenConcepts: Array.isArray(loaded?.seenConcepts) ? [...loaded.seenConcepts] : [],
      highestUnlockedLevel: Number.isFinite(loaded?.highestUnlockedLevel) ? Math.max(0, Math.min(LEVELS.length - 1, loaded.highestUnlockedLevel)) : 0,
      bestScore: Number.isFinite(loaded?.bestScore) ? loaded.bestScore : 0
    };
    const bus = new eventemitter3_default();
    const soundCtrl = new SoundController();
    void soundCtrl.init();
    const hud = new HudController(bus, soundCtrl, progress);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#dcebf7",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [CutawayScene]
    });
    game.scene.start("CutawayScene", { bus, soundCtrl });
    const getScene = () => {
      const s = game.scene.getScene("CutawayScene");
      return s && s.sys?.isActive() ? s : null;
    };
    bus.on("ui:startGame", () => {
      const scene = getScene();
      if (!scene) return;
      scene.isTitleMode = false;
      scene.loadLevel(0);
      bus.emit("level:entered", 0);
    });
    bus.on("ui:selectTool", (tool) => {
      getScene()?.setTool(tool);
    });
    bus.on("ui:setIsolatorStiffness", (stiffness) => {
      getScene()?.setIsolatorStiffness(stiffness);
    });
    bus.on("ui:setTmdFreq", (hz) => {
      getScene()?.setTmdFreq(hz);
    });
    bus.on("ui:toggleQuake", () => {
      getScene()?.toggleQuakeTest();
    });
    bus.on("ui:retryLevel", () => {
      const scene = getScene();
      if (!scene) return;
      scene.sim.stopTest();
      scene.emitHudSync();
    });
    bus.on("ui:nextLevel", () => {
      const scene = getScene();
      if (!scene) return;
      const nextIdx = scene.levelIndex + 1 >= LEVELS.length ? 0 : scene.levelIndex + 1;
      scene.loadLevel(nextIdx);
      bus.emit("level:entered", nextIdx);
    });
    bus.on("test:finished", (result) => {
      const scene = getScene();
      if (!scene) return;
      if (result.passed) {
        const prevStars = progress.starsByLevel[scene.levelIndex] ?? 0;
        progress.starsByLevel[scene.levelIndex] = Math.max(prevStars, result.stars);
        progress.highestUnlockedLevel = Math.min(
          LEVELS.length - 1,
          Math.max(progress.highestUnlockedLevel, scene.levelIndex + 1)
        );
        progress.bestScore = Math.max(progress.bestScore, scene.totalScore);
        void saveState("seismic_skyline_save", progress);
      }
    });
    bus.on("progress:save", () => {
      void saveState("seismic_skyline_save", progress);
    });
    registerAutoSave(() => ({ seismic_skyline_save: progress }), { intervalMs: 15e3 });
    window.addEventListener("keydown", (ev) => {
      const scene = getScene();
      if (!scene || scene.isTitleMode) return;
      if (ev.code === "Space" || ev.code === "Enter") {
        ev.preventDefault();
        scene.toggleQuakeTest();
      } else if (ev.key === "1") {
        scene.setTool("rebar");
      } else if (ev.key === "2") {
        scene.setTool("isolator");
      } else if (ev.key === "3") {
        scene.setTool("tmd");
      } else if (ev.key === "4") {
        scene.setTool("remove");
      }
    });
    game.canvas?.addEventListener("webglcontextlost", (ev) => {
      ev.preventDefault();
    });
    window.game = {
      get state() {
        const scene = getScene();
        if (!scene || !scene.sim) {
          return {
            screen: "title",
            score: 0,
            levelIndex: 0,
            magnitude: 5.5,
            budget: 360,
            peakDriftPct: 0,
            integrityPct: 100,
            rebarCount: 0,
            isolatorCount: 0,
            tmdInstalled: false,
            tmdFreqHz: 2.2,
            isolatorStiffness: "balanced",
            testElapsedSec: 0,
            lastResult: null,
            player: { x: 0, y: 0 },
            lives: 3
          };
        }
        const screen = scene.isTitleMode ? "title" : scene.sim.running ? "testing" : scene.lastResult ? "result" : "playing";
        return {
          screen,
          score: scene.totalScore,
          levelIndex: scene.levelIndex,
          magnitude: scene.sim.level.magnitude,
          budget: scene.budget,
          peakDriftPct: Math.round(scene.sim.peakDriftPct * 100) / 100,
          integrityPct: scene.sim.integrityPct,
          rebarCount: scene.sim.rebarCount,
          isolatorCount: scene.sim.isolatorCount,
          tmdInstalled: scene.sim.tmd.installed,
          tmdFreqHz: scene.sim.tmd.tunedFreqHz,
          isolatorStiffness: scene.sim.isolatorStiffness,
          testElapsedSec: Math.round(scene.sim.elapsedSec * 100) / 100,
          lastResult: scene.lastResult,
          player: { x: 0, y: 0 },
          lives: scene.sim.integrityPct >= 70 ? 3 : 1
        };
      },
      sim(seconds) {
        const scene = getScene();
        if (!scene) return;
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepDeterministic(dt);
        }
      },
      pause() {
        game.loop.sleep();
      },
      resume() {
        game.loop.wake();
      },
      startGame() {
        hud.startFromTitle();
      },
      runTest() {
        getScene()?.toggleQuakeTest();
      },
      selectLevel(idx) {
        const scene = getScene();
        if (!scene) return;
        scene.isTitleMode = false;
        hud.startFromTitle();
        scene.loadLevel(idx);
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUp0SHVRai9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2RhdGEvbGV2ZWxzLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvQ3V0YXdheVNjZW5lLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IExFVkVMUyB9IGZyb20gJy4vZGF0YS9sZXZlbHMnO1xuaW1wb3J0IHsgU291bmRDb250cm9sbGVyIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBDdXRhd2F5U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9DdXRhd2F5U2NlbmUnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvSHVkQ29udHJvbGxlcic7XG5pbXBvcnQgeyBHYW1lU2NyZWVuLCBJc29sYXRvclN0aWZmbmVzcywgU2F2ZVByb2dyZXNzLCBUZXN0UmVzdWx0LCBUb29sVHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1BST0dSRVNTOiBTYXZlUHJvZ3Jlc3MgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hlc3RVbmxvY2tlZExldmVsOiAwLFxuICBzdGFyc0J5TGV2ZWw6IHt9LFxuICBzZWVuQ29uY2VwdHM6IFtdLFxuICB0dXRvcmlhbERvbmU6IGZhbHNlLFxuICBiZXN0U2NvcmU6IDAsXG59O1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgYnJpZWZseSBmb3Igb2ZmbGluZSBPRkwgZm9udHMgYmVmb3JlIHJlbmRlcmluZ1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICAgIG5ldyBQcm9taXNlKChyKSA9PiBzZXRUaW1lb3V0KHIsIDQwMCkpLFxuICAgICAgXSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmVcbiAgICB9XG4gIH1cblxuICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlUHJvZ3Jlc3M+Pignc2Vpc21pY19za3lsaW5lX3NhdmUnLCBERUZBVUxUX1BST0dSRVNTKTtcbiAgY29uc3QgcHJvZ3Jlc3M6IFNhdmVQcm9ncmVzcyA9IHtcbiAgICAuLi5zdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9QUk9HUkVTUyksXG4gICAgLi4uKGxvYWRlZCAmJiB0eXBlb2YgbG9hZGVkID09PSAnb2JqZWN0JyA/IGxvYWRlZCA6IHt9KSxcbiAgICBzdGFyc0J5TGV2ZWw6XG4gICAgICBsb2FkZWQgJiYgbG9hZGVkLnN0YXJzQnlMZXZlbCAmJiB0eXBlb2YgbG9hZGVkLnN0YXJzQnlMZXZlbCA9PT0gJ29iamVjdCdcbiAgICAgICAgPyB7IC4uLmxvYWRlZC5zdGFyc0J5TGV2ZWwgfVxuICAgICAgICA6IHt9LFxuICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShsb2FkZWQ/LnNlZW5Db25jZXB0cykgPyBbLi4ubG9hZGVkLnNlZW5Db25jZXB0c10gOiBbXSxcbiAgICBoaWdoZXN0VW5sb2NrZWRMZXZlbDogTnVtYmVyLmlzRmluaXRlKGxvYWRlZD8uaGlnaGVzdFVubG9ja2VkTGV2ZWwpXG4gICAgICA/IE1hdGgubWF4KDAsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBsb2FkZWQhLmhpZ2hlc3RVbmxvY2tlZExldmVsISkpXG4gICAgICA6IDAsXG4gICAgYmVzdFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkPy5iZXN0U2NvcmUpID8gbG9hZGVkIS5iZXN0U2NvcmUhIDogMCxcbiAgfTtcblxuICBjb25zdCBidXMgPSBuZXcgRXZlbnRFbWl0dGVyKCk7XG4gIGNvbnN0IHNvdW5kQ3RybCA9IG5ldyBTb3VuZENvbnRyb2xsZXIoKTtcbiAgdm9pZCBzb3VuZEN0cmwuaW5pdCgpO1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKGJ1cywgc291bmRDdHJsLCBwcm9ncmVzcyk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjZGNlYmY3JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbQ3V0YXdheVNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gUGFzcyBidXMgJiBzb3VuZEN0cmwgdG8gQ3V0YXdheVNjZW5lIG9uY2UgYm9vdGVkXG4gIGdhbWUuc2NlbmUuc3RhcnQoJ0N1dGF3YXlTY2VuZScsIHsgYnVzLCBzb3VuZEN0cmwgfSk7XG5cbiAgY29uc3QgZ2V0U2NlbmUgPSAoKTogQ3V0YXdheVNjZW5lIHwgbnVsbCA9PiB7XG4gICAgY29uc3QgcyA9IGdhbWUuc2NlbmUuZ2V0U2NlbmUoJ0N1dGF3YXlTY2VuZScpIGFzIEN1dGF3YXlTY2VuZSB8IHVuZGVmaW5lZDtcbiAgICByZXR1cm4gcyAmJiBzLnN5cz8uaXNBY3RpdmUoKSA/IHMgOiBudWxsO1xuICB9O1xuXG4gIC8vIFdpcmUgVUkgLT4gU2NlbmUgZXZlbnRzXG4gIGJ1cy5vbigndWk6c3RhcnRHYW1lJywgKCkgPT4ge1xuICAgIGNvbnN0IHNjZW5lID0gZ2V0U2NlbmUoKTtcbiAgICBpZiAoIXNjZW5lKSByZXR1cm47XG4gICAgc2NlbmUuaXNUaXRsZU1vZGUgPSBmYWxzZTtcbiAgICBzY2VuZS5sb2FkTGV2ZWwoMCk7XG4gICAgYnVzLmVtaXQoJ2xldmVsOmVudGVyZWQnLCAwKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTpzZWxlY3RUb29sJywgKHRvb2w6IFRvb2xUeXBlKSA9PiB7XG4gICAgZ2V0U2NlbmUoKT8uc2V0VG9vbCh0b29sKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTpzZXRJc29sYXRvclN0aWZmbmVzcycsIChzdGlmZm5lc3M6IElzb2xhdG9yU3RpZmZuZXNzKSA9PiB7XG4gICAgZ2V0U2NlbmUoKT8uc2V0SXNvbGF0b3JTdGlmZm5lc3Moc3RpZmZuZXNzKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTpzZXRUbWRGcmVxJywgKGh6OiBudW1iZXIpID0+IHtcbiAgICBnZXRTY2VuZSgpPy5zZXRUbWRGcmVxKGh6KTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTp0b2dnbGVRdWFrZScsICgpID0+IHtcbiAgICBnZXRTY2VuZSgpPy50b2dnbGVRdWFrZVRlc3QoKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTpyZXRyeUxldmVsJywgKCkgPT4ge1xuICAgIGNvbnN0IHNjZW5lID0gZ2V0U2NlbmUoKTtcbiAgICBpZiAoIXNjZW5lKSByZXR1cm47XG4gICAgc2NlbmUuc2ltLnN0b3BUZXN0KCk7XG4gICAgc2NlbmUuZW1pdEh1ZFN5bmMoKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTpuZXh0TGV2ZWwnLCAoKSA9PiB7XG4gICAgY29uc3Qgc2NlbmUgPSBnZXRTY2VuZSgpO1xuICAgIGlmICghc2NlbmUpIHJldHVybjtcbiAgICBjb25zdCBuZXh0SWR4ID0gc2NlbmUubGV2ZWxJbmRleCArIDEgPj0gTEVWRUxTLmxlbmd0aCA/IDAgOiBzY2VuZS5sZXZlbEluZGV4ICsgMTtcbiAgICBzY2VuZS5sb2FkTGV2ZWwobmV4dElkeCk7XG4gICAgYnVzLmVtaXQoJ2xldmVsOmVudGVyZWQnLCBuZXh0SWR4KTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd0ZXN0OmZpbmlzaGVkJywgKHJlc3VsdDogVGVzdFJlc3VsdCkgPT4ge1xuICAgIGNvbnN0IHNjZW5lID0gZ2V0U2NlbmUoKTtcbiAgICBpZiAoIXNjZW5lKSByZXR1cm47XG4gICAgaWYgKHJlc3VsdC5wYXNzZWQpIHtcbiAgICAgIGNvbnN0IHByZXZTdGFycyA9IHByb2dyZXNzLnN0YXJzQnlMZXZlbFtzY2VuZS5sZXZlbEluZGV4XSA/PyAwO1xuICAgICAgcHJvZ3Jlc3Muc3RhcnNCeUxldmVsW3NjZW5lLmxldmVsSW5kZXhdID0gTWF0aC5tYXgocHJldlN0YXJzLCByZXN1bHQuc3RhcnMpO1xuICAgICAgcHJvZ3Jlc3MuaGlnaGVzdFVubG9ja2VkTGV2ZWwgPSBNYXRoLm1pbihcbiAgICAgICAgTEVWRUxTLmxlbmd0aCAtIDEsXG4gICAgICAgIE1hdGgubWF4KHByb2dyZXNzLmhpZ2hlc3RVbmxvY2tlZExldmVsLCBzY2VuZS5sZXZlbEluZGV4ICsgMSlcbiAgICAgICk7XG4gICAgICBwcm9ncmVzcy5iZXN0U2NvcmUgPSBNYXRoLm1heChwcm9ncmVzcy5iZXN0U2NvcmUsIHNjZW5lLnRvdGFsU2NvcmUpO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoJ3NlaXNtaWNfc2t5bGluZV9zYXZlJywgcHJvZ3Jlc3MpO1xuICAgIH1cbiAgfSk7XG5cbiAgYnVzLm9uKCdwcm9ncmVzczpzYXZlJywgKCkgPT4ge1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdzZWlzbWljX3NreWxpbmVfc2F2ZScsIHByb2dyZXNzKTtcbiAgfSk7XG5cbiAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBzZWlzbWljX3NreWxpbmVfc2F2ZTogcHJvZ3Jlc3MgfSksIHsgaW50ZXJ2YWxNczogMTUwMDAgfSk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciBkZXNrdG9wIGFjY2Vzc2liaWxpdHkgKFNwYWNlL0VudGVyID0gUnVuIFF1YWtlIFRlc3QsIDEtNCA9IHRvb2xzKVxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChldikgPT4ge1xuICAgIGNvbnN0IHNjZW5lID0gZ2V0U2NlbmUoKTtcbiAgICBpZiAoIXNjZW5lIHx8IHNjZW5lLmlzVGl0bGVNb2RlKSByZXR1cm47XG4gICAgaWYgKGV2LmNvZGUgPT09ICdTcGFjZScgfHwgZXYuY29kZSA9PT0gJ0VudGVyJykge1xuICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHNjZW5lLnRvZ2dsZVF1YWtlVGVzdCgpO1xuICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAnMScpIHtcbiAgICAgIHNjZW5lLnNldFRvb2woJ3JlYmFyJyk7XG4gICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICcyJykge1xuICAgICAgc2NlbmUuc2V0VG9vbCgnaXNvbGF0b3InKTtcbiAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJzMnKSB7XG4gICAgICBzY2VuZS5zZXRUb29sKCd0bWQnKTtcbiAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJzQnKSB7XG4gICAgICBzY2VuZS5zZXRUb29sKCdyZW1vdmUnKTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChldikgPT4ge1xuICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgYXV0b21hdGVkIHRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIGNvbnN0IHNjZW5lID0gZ2V0U2NlbmUoKTtcbiAgICAgIGlmICghc2NlbmUgfHwgIXNjZW5lLnNpbSkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHNjcmVlbjogJ3RpdGxlJyBhcyBHYW1lU2NyZWVuLFxuICAgICAgICAgIHNjb3JlOiAwLFxuICAgICAgICAgIGxldmVsSW5kZXg6IDAsXG4gICAgICAgICAgbWFnbml0dWRlOiA1LjUsXG4gICAgICAgICAgYnVkZ2V0OiAzNjAsXG4gICAgICAgICAgcGVha0RyaWZ0UGN0OiAwLFxuICAgICAgICAgIGludGVncml0eVBjdDogMTAwLFxuICAgICAgICAgIHJlYmFyQ291bnQ6IDAsXG4gICAgICAgICAgaXNvbGF0b3JDb3VudDogMCxcbiAgICAgICAgICB0bWRJbnN0YWxsZWQ6IGZhbHNlLFxuICAgICAgICAgIHRtZEZyZXFIejogMi4yLFxuICAgICAgICAgIGlzb2xhdG9yU3RpZmZuZXNzOiAnYmFsYW5jZWQnIGFzIElzb2xhdG9yU3RpZmZuZXNzLFxuICAgICAgICAgIHRlc3RFbGFwc2VkU2VjOiAwLFxuICAgICAgICAgIGxhc3RSZXN1bHQ6IG51bGwsXG4gICAgICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAgfSxcbiAgICAgICAgICBsaXZlczogMyxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNjcmVlbjogR2FtZVNjcmVlbiA9IHNjZW5lLmlzVGl0bGVNb2RlXG4gICAgICAgID8gJ3RpdGxlJ1xuICAgICAgICA6IHNjZW5lLnNpbS5ydW5uaW5nXG4gICAgICAgID8gJ3Rlc3RpbmcnXG4gICAgICAgIDogc2NlbmUubGFzdFJlc3VsdFxuICAgICAgICA/ICdyZXN1bHQnXG4gICAgICAgIDogJ3BsYXlpbmcnO1xuXG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW4sXG4gICAgICAgIHNjb3JlOiBzY2VuZS50b3RhbFNjb3JlLFxuICAgICAgICBsZXZlbEluZGV4OiBzY2VuZS5sZXZlbEluZGV4LFxuICAgICAgICBtYWduaXR1ZGU6IHNjZW5lLnNpbS5sZXZlbC5tYWduaXR1ZGUsXG4gICAgICAgIGJ1ZGdldDogc2NlbmUuYnVkZ2V0LFxuICAgICAgICBwZWFrRHJpZnRQY3Q6IE1hdGgucm91bmQoc2NlbmUuc2ltLnBlYWtEcmlmdFBjdCAqIDEwMCkgLyAxMDAsXG4gICAgICAgIGludGVncml0eVBjdDogc2NlbmUuc2ltLmludGVncml0eVBjdCxcbiAgICAgICAgcmViYXJDb3VudDogc2NlbmUuc2ltLnJlYmFyQ291bnQsXG4gICAgICAgIGlzb2xhdG9yQ291bnQ6IHNjZW5lLnNpbS5pc29sYXRvckNvdW50LFxuICAgICAgICB0bWRJbnN0YWxsZWQ6IHNjZW5lLnNpbS50bWQuaW5zdGFsbGVkLFxuICAgICAgICB0bWRGcmVxSHo6IHNjZW5lLnNpbS50bWQudHVuZWRGcmVxSHosXG4gICAgICAgIGlzb2xhdG9yU3RpZmZuZXNzOiBzY2VuZS5zaW0uaXNvbGF0b3JTdGlmZm5lc3MsXG4gICAgICAgIHRlc3RFbGFwc2VkU2VjOiBNYXRoLnJvdW5kKHNjZW5lLnNpbS5lbGFwc2VkU2VjICogMTAwKSAvIDEwMCxcbiAgICAgICAgbGFzdFJlc3VsdDogc2NlbmUubGFzdFJlc3VsdCxcbiAgICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAgfSxcbiAgICAgICAgbGl2ZXM6IHNjZW5lLnNpbS5pbnRlZ3JpdHlQY3QgPj0gNzAgPyAzIDogMSxcbiAgICAgIH07XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzY2VuZSA9IGdldFNjZW5lKCk7XG4gICAgICBpZiAoIXNjZW5lKSByZXR1cm47XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNjZW5lLnN0ZXBEZXRlcm1pbmlzdGljKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5sb29wLnNsZWVwKCk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLmxvb3Aud2FrZSgpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgaHVkLnN0YXJ0RnJvbVRpdGxlKCk7XG4gICAgfSxcbiAgICBydW5UZXN0KCkge1xuICAgICAgZ2V0U2NlbmUoKT8udG9nZ2xlUXVha2VUZXN0KCk7XG4gICAgfSxcbiAgICBzZWxlY3RMZXZlbChpZHg6IG51bWJlcikge1xuICAgICAgY29uc3Qgc2NlbmUgPSBnZXRTY2VuZSgpO1xuICAgICAgaWYgKCFzY2VuZSkgcmV0dXJuO1xuICAgICAgc2NlbmUuaXNUaXRsZU1vZGUgPSBmYWxzZTtcbiAgICAgIGh1ZC5zdGFydEZyb21UaXRsZSgpO1xuICAgICAgc2NlbmUubG9hZExldmVsKGlkeCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDb25jZXB0RW50cnksIENvbmNlcHRJZCwgTGV2ZWxDb25maWcgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBUT09MX0NPU1RTID0ge1xuICByZWJhcjogNjAsXG4gIGlzb2xhdG9yOiA5MCxcbiAgdG1kOiAxNDAsXG59IGFzIGNvbnN0O1xuXG5leHBvcnQgY29uc3QgTEVWRUxTOiBMZXZlbENvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgbmFtZTogJ09ha3dvb2QgQW5uZXgnLFxuICAgIHN1YnRpdGxlOiAnMi1TdG9yeSBDbGFzc3Jvb20gV2luZyBcdTAwQjcgTWFnbml0dWRlIDUuNScsXG4gICAgbWFnbml0dWRlOiA1LjUsXG4gICAgc3RvcmllczogMixcbiAgICBidWRnZXQ6IDM2MCxcbiAgICBjb2RlRHJpZnRMaW1pdFBjdDogMi4wLFxuICAgIHF1YWtlRHVyYXRpb25TZWM6IDkuMCxcbiAgICBwZWFrR3JvdW5kQWNjZWw6IDAuNDIsXG4gICAgZG9taW5hbnRGcmVxSHo6IDIuMSxcbiAgICByZXNvbmFudFB1bHNlRnJlcUh6OiAyLjIsXG4gICAgcmVzb25hbnRQdWxzZVRpbWVTZWM6IDQuNSxcbiAgICBidWlsZGluZ05hdHVyYWxGcmVxSHo6IDIuMixcbiAgICB1bmxvY2tlZFRvb2xzOiBbJ3JlYmFyJywgJ3JlbW92ZSddLFxuICAgIGludHJvQ29uY2VwdHM6IFsnY29tcHJlc3Npb25fdGVuc2lvbiddLFxuICAgIG9iamVjdGl2ZVRleHQ6XG4gICAgICAnUGxhY2UgU3RlZWwgUmViYXIgR3JpZHMgaW4gZ2xvd2luZyBvcmFuZ2UgdGVuc2lvbiB6b25lcyBzbyB0aGUgY29uY3JldGUgY29sdW1ucyBkbyBub3Qgc25hcCEnLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgbmFtZTogJ0hhcmJvciBNaWRkbGUgU2Nob29sJyxcbiAgICBzdWJ0aXRsZTogJzMtU3RvcnkgQ29uY3JldGUgRnJhbWUgXHUwMEI3IE1hZ25pdHVkZSA2LjgnLFxuICAgIG1hZ25pdHVkZTogNi44LFxuICAgIHN0b3JpZXM6IDMsXG4gICAgYnVkZ2V0OiA2MDAsXG4gICAgY29kZURyaWZ0TGltaXRQY3Q6IDEuOSxcbiAgICBxdWFrZUR1cmF0aW9uU2VjOiAxMC4wLFxuICAgIHBlYWtHcm91bmRBY2NlbDogMC42OCxcbiAgICBkb21pbmFudEZyZXFIejogMS44NSxcbiAgICByZXNvbmFudFB1bHNlRnJlcUh6OiAxLjgsXG4gICAgcmVzb25hbnRQdWxzZVRpbWVTZWM6IDUuMCxcbiAgICBidWlsZGluZ05hdHVyYWxGcmVxSHo6IDEuOCxcbiAgICB1bmxvY2tlZFRvb2xzOiBbJ3JlYmFyJywgJ2lzb2xhdG9yJywgJ3JlbW92ZSddLFxuICAgIGludHJvQ29uY2VwdHM6IFsnYmFzZV9pc29sYXRvciddLFxuICAgIG9iamVjdGl2ZVRleHQ6XG4gICAgICAnSW5zdGFsbCBSdWJiZXItTGVhZCBCYXNlIElzb2xhdG9ycyB1bmRlciB0aGUgZm91bmRhdGlvbiBhbmQgcmVpbmZvcmNlIGxvd2VyIHRlbnNpb24gem9uZXMhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIG5hbWU6ICdTa3lsaW5lIFNjaWVuY2UgV2luZycsXG4gICAgc3VidGl0bGU6ICc0LVN0b3J5IFRvd2VyIFx1MDBCNyBNYWduaXR1ZGUgNy40ICsgUmVzb25hbnQgUHVsc2UnLFxuICAgIG1hZ25pdHVkZTogNy40LFxuICAgIHN0b3JpZXM6IDQsXG4gICAgYnVkZ2V0OiA4MjAsXG4gICAgY29kZURyaWZ0TGltaXRQY3Q6IDEuOCxcbiAgICBxdWFrZUR1cmF0aW9uU2VjOiAxMC41LFxuICAgIHBlYWtHcm91bmRBY2NlbDogMC44NixcbiAgICBkb21pbmFudEZyZXFIejogMS41NSxcbiAgICByZXNvbmFudFB1bHNlRnJlcUh6OiAxLjUsXG4gICAgcmVzb25hbnRQdWxzZVRpbWVTZWM6IDQuOCxcbiAgICBidWlsZGluZ05hdHVyYWxGcmVxSHo6IDEuNSxcbiAgICB1bmxvY2tlZFRvb2xzOiBbJ3JlYmFyJywgJ2lzb2xhdG9yJywgJ3RtZCcsICdyZW1vdmUnXSxcbiAgICBpbnRyb0NvbmNlcHRzOiBbJ3Jlc29uYW5jZV90bWQnXSxcbiAgICBvYmplY3RpdmVUZXh0OlxuICAgICAgJ0FkZCBhIFJvb2YgVHVuZWQgTWFzcyBEYW1wZXIgKFRNRCkgbWF0Y2hlZCB0byAxLjUgSHogdG8gY2FuY2VsIHRoZSByZXNvbmFudCB0cmVtb3IgcHVsc2UhJyxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIG5hbWU6ICdHcmFuZCBBY2FkZW15IE1lZ2F0aHJ1c3QnLFxuICAgIHN1YnRpdGxlOiAnNS1TdG9yeSBGbGFnc2hpcCBTY2hvb2wgXHUwMEI3IE1hZ25pdHVkZSA4LjAgUXVha2UnLFxuICAgIG1hZ25pdHVkZTogOC4wLFxuICAgIHN0b3JpZXM6IDUsXG4gICAgYnVkZ2V0OiAxMDUwLFxuICAgIGNvZGVEcmlmdExpbWl0UGN0OiAxLjcsXG4gICAgcXVha2VEdXJhdGlvblNlYzogMTEuNSxcbiAgICBwZWFrR3JvdW5kQWNjZWw6IDEuMDgsXG4gICAgZG9taW5hbnRGcmVxSHo6IDEuMzUsXG4gICAgcmVzb25hbnRQdWxzZUZyZXFIejogMS4zLFxuICAgIHJlc29uYW50UHVsc2VUaW1lU2VjOiA1LjIsXG4gICAgYnVpbGRpbmdOYXR1cmFsRnJlcUh6OiAxLjMsXG4gICAgdW5sb2NrZWRUb29sczogWydyZWJhcicsICdpc29sYXRvcicsICd0bWQnLCAncmVtb3ZlJ10sXG4gICAgaW50cm9Db25jZXB0czogWydtYWc4X21lZ2F0aHJ1c3QnXSxcbiAgICBvYmplY3RpdmVUZXh0OlxuICAgICAgJ1N1cnZpdmUgYSBNYWduaXR1ZGUgOC4wIE1lZ2F0aHJ1c3QhIENvbWJpbmUgUmViYXIgR3JpZHMsIEJhbGFuY2VkL1NvZnQgSXNvbGF0b3JzLCBhbmQgYSAxLjMgSHogUm9vZiBEYW1wZXIuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPENvbmNlcHRJZCwgQ29uY2VwdEVudHJ5PiA9IHtcbiAgY29tcHJlc3Npb25fdGVuc2lvbjoge1xuICAgIGlkOiAnY29tcHJlc3Npb25fdGVuc2lvbicsXG4gICAgc2hvcnROYW1lOiAnQ29tcHJlc3Npb24gJiBUZW5zaW9uJyxcbiAgICB0YWc6ICdDT1JFIFBIWVNJQ1MgXHUwMEI3IENPTkNSRVRFIFZTLiBTVEVFTCcsXG4gICAgdGl0bGU6ICdDb25jcmV0ZSBMb3ZlcyBDb21wcmVzc2lvbiwgU3RlZWwgTG92ZXMgVGVuc2lvbicsXG4gICAgYm9keTogJ1doZW4gYSBoZWF2eSBidWlsZGluZyBzdGFuZHMgc3RpbGwgb3IgbGVhbnMgdG8gb25lIHNpZGUsIG9uZSBlZGdlIG9mIGEgY29uY3JldGUgYmVhbSBpcyBzcXVlZXplZCB0b2dldGhlciAoQ29tcHJlc3Npb24gXHUyMDE0IHNob3duIGluIGNvb2wgYmx1ZSkgYW5kIHRoZSBvcHBvc2l0ZSBlZGdlIGlzIHN0cmV0Y2hlZCBhcGFydCAoVGVuc2lvbiBcdTIwMTQgc2hvd24gaW4gZ2xvd2luZyBvcmFuZ2UtcmVkKS4gUGxhaW4gY29uY3JldGUgaXMgc3VwZXIgc3Ryb25nIHdoZW4gc3F1ZWV6ZWQsIGxpa2UgYSBzdGFjayBvZiByb2NrcywgYnV0IGl0IHNuYXBzIGVhc2lseSB3aGVuIHN0cmV0Y2hlZCEnLFxuICAgIHRpcDogJ0VuZ2luZWVyaW5nIFJ1bGU6IEVtYmVkIFN0ZWVsIFJlYmFyIEdyaWRzIGluIGdsb3dpbmcgb3JhbmdlIHRlbnNpb24gem9uZXMhIFN0ZWVsIHN0cmV0Y2hlcyBzYWZlbHkgbGlrZSBhIHN0cm9uZyBjYWJsZSwgdHVybmluZyBicml0dGxlIGNvbmNyZXRlIGludG8gdG91Z2ggUmVpbmZvcmNlZCBDb25jcmV0ZS4nLFxuICAgIHN2ZzogYDxzdmcgdmlld0JveD1cIjAgMCA0NDAgMTIwXCIgd2lkdGg9XCI0NDBcIiBoZWlnaHQ9XCIxMjBcIiB4bWxucz1cImh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnXCI+XG4gICAgICA8cmVjdCB4PVwiMFwiIHk9XCIwXCIgd2lkdGg9XCI0NDBcIiBoZWlnaHQ9XCIxMjBcIiByeD1cIjhcIiBmaWxsPVwiIzBmMTcyYVwiLz5cbiAgICAgIDx0ZXh0IHg9XCIxMTBcIiB5PVwiMjBcIiBmaWxsPVwiIzM4YmRmOFwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmXCIgZm9udC1zaXplPVwiMTNcIiBmb250LXdlaWdodD1cIjcwMFwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCI+Q09NUFJFU1NJT04gKFNxdWVlemUpPC90ZXh0PlxuICAgICAgPHJlY3QgeD1cIjQ1XCIgeT1cIjM0XCIgd2lkdGg9XCIxMzBcIiBoZWlnaHQ9XCI0NFwiIHJ4PVwiNVwiIGZpbGw9XCIjNDc1NTY5XCIgc3Ryb2tlPVwiIzNiODJmNlwiIHN0cm9rZS13aWR0aD1cIjNcIi8+XG4gICAgICA8cGF0aCBkPVwiTTE4IDU2IEgzOCBNMzggNTYgTDMwIDQ5IE0zOCA1NiBMMzAgNjNcIiBzdHJva2U9XCIjNjBhNWZhXCIgc3Ryb2tlLXdpZHRoPVwiM1wiIGZpbGw9XCJub25lXCIvPlxuICAgICAgPHBhdGggZD1cIk0yMDIgNTYgSDE4MiBNMTgyIDU2IEwxOTAgNDkgTTE4MiA1NiBMMTkwIDYzXCIgc3Ryb2tlPVwiIzYwYTVmYVwiIHN0cm9rZS13aWR0aD1cIjNcIiBmaWxsPVwibm9uZVwiLz5cbiAgICAgIDx0ZXh0IHg9XCIxMTBcIiB5PVwiNjFcIiBmaWxsPVwiI2UwZjJmZVwiIGZvbnQtZmFtaWx5PVwiU3BhY2UgTW9ubywgbW9ub3NwYWNlXCIgZm9udC1zaXplPVwiMTJcIiBmb250LXdlaWdodD1cIjcwMFwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCI+U1RST05HITwvdGV4dD5cbiAgICAgIDx0ZXh0IHg9XCIxMTBcIiB5PVwiMTAyXCIgZmlsbD1cIiM5NGEzYjhcIiBmb250LWZhbWlseT1cIkNoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtc2l6ZT1cIjEyXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIj5Db25jcmV0ZSBoYW5kbGVzIGhlYXZ5IHdlaWdodDwvdGV4dD5cblxuICAgICAgPGxpbmUgeDE9XCIyMjBcIiB5MT1cIjEyXCIgeDI9XCIyMjBcIiB5Mj1cIjEwOFwiIHN0cm9rZT1cIiMzMzQxNTVcIiBzdHJva2Utd2lkdGg9XCIxLjVcIiBzdHJva2UtZGFzaGFycmF5PVwiNCA0XCIvPlxuXG4gICAgICA8dGV4dCB4PVwiMzMwXCIgeT1cIjIwXCIgZmlsbD1cIiNmOTczMTZcIiBmb250LWZhbWlseT1cIkNoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtc2l6ZT1cIjEzXCIgZm9udC13ZWlnaHQ9XCI3MDBcIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiPlRFTlNJT04gKFN0cmV0Y2gpPC90ZXh0PlxuICAgICAgPHJlY3QgeD1cIjI2NVwiIHk9XCIzNFwiIHdpZHRoPVwiMTMwXCIgaGVpZ2h0PVwiNDRcIiByeD1cIjVcIiBmaWxsPVwiIzQ3NTU2OVwiIHN0cm9rZT1cIiNmOTczMTZcIiBzdHJva2Utd2lkdGg9XCIzXCIvPlxuICAgICAgPHBhdGggZD1cIk0zMjQgMzQgTDMzNCA1NCBMMzIyIDY2IEwzMzIgNzhcIiBzdHJva2U9XCIjZWY0NDQ0XCIgc3Ryb2tlLXdpZHRoPVwiM1wiIGZpbGw9XCJub25lXCIvPlxuICAgICAgPGxpbmUgeDE9XCIyNzRcIiB5MT1cIjY3XCIgeDI9XCIzODZcIiB5Mj1cIjY3XCIgc3Ryb2tlPVwiIzk0YTNiOFwiIHN0cm9rZS13aWR0aD1cIjRcIiBzdHJva2UtZGFzaGFycmF5PVwiNiAzXCIvPlxuICAgICAgPHBhdGggZD1cIk0yNTggNTYgSDIzOCBNMjM4IDU2IEwyNDYgNDkgTTIzOCA1NiBMMjQ2IDYzXCIgc3Ryb2tlPVwiI2ZiOTIzY1wiIHN0cm9rZS13aWR0aD1cIjNcIiBmaWxsPVwibm9uZVwiLz5cbiAgICAgIDxwYXRoIGQ9XCJNNDAyIDU2IEg0MjIgTTQyMiA1NiBMNDE0IDQ5IE00MjIgNTYgTDQxNCA2M1wiIHN0cm9rZT1cIiNmYjkyM2NcIiBzdHJva2Utd2lkdGg9XCIzXCIgZmlsbD1cIm5vbmVcIi8+XG4gICAgICA8dGV4dCB4PVwiMzMwXCIgeT1cIjEwMlwiIGZpbGw9XCIjZmVkN2FhXCIgZm9udC1mYW1pbHk9XCJDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWZcIiBmb250LXNpemU9XCIxMlwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCI+QWRkIFN0ZWVsIFJlYmFyIHRvIHN0b3AgY3JhY2tzITwvdGV4dD5cbiAgICA8L3N2Zz5gLFxuICB9LFxuICBzdGVlbF9yZWJhcjoge1xuICAgIGlkOiAnc3RlZWxfcmViYXInLFxuICAgIHNob3J0TmFtZTogJ1N0ZWVsIFJlYmFyIEdyaWRzJyxcbiAgICB0YWc6ICdSRUlORk9SQ0VNRU5UIFx1MDBCNyBURU5TSU9OIFBST1RFQ1RJT04nLFxuICAgIHRpdGxlOiAnSG93IFN0ZWVsIFJlYmFyIFNhdmVzIENvbmNyZXRlIEZyYW1lcycsXG4gICAgYm9keTogJ1JlYmFyIChcInJlaW5mb3JjaW5nIGJhclwiKSBoYXMgdGV4dHVyZWQgc3RlZWwgcmlicyB0aGF0IGdyaXAgdGlnaHRseSBpbnNpZGUgcG91cmVkIGNvbmNyZXRlLiBEdXJpbmcgYW4gZWFydGhxdWFrZSwgdGhlIHNjaG9vbCBjb2x1bW5zIGJlbmQgbGVmdCBhbmQgcmlnaHQuIFRoZSBzdGVlbCByZWJhciBhYnNvcmJzIHRoZSBwdWxsaW5nIHRlbnNpb24gZm9yY2VzIHNvIHRoZSBjb25jcmV0ZSBzdGF5cyBpbnRhY3QgaW5zdGVhZCBvZiBjcmFja2luZyBvcGVuLicsXG4gICAgdGlwOiAnV2hlcmUgdG8gcGxhY2UgaXQ6IEJvdHRvbSBzdG9yaWVzIGNhcnJ5IHRoZSBsYXJnZXN0IGVhcnRocXVha2Ugc2hlYXIgZm9yY2VzISBSZWluZm9yY2UgbG93ZXIgY29sdW1ucyBhbmQgY2VudHJhbCBiZWFtcyBmaXJzdC4nLFxuICAgIHN2ZzogYDxzdmcgdmlld0JveD1cIjAgMCA0NDAgMTEwXCIgd2lkdGg9XCI0NDBcIiBoZWlnaHQ9XCIxMTBcIiB4bWxucz1cImh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnXCI+XG4gICAgICA8cmVjdCB4PVwiMFwiIHk9XCIwXCIgd2lkdGg9XCI0NDBcIiBoZWlnaHQ9XCIxMTBcIiByeD1cIjhcIiBmaWxsPVwiIzBmMTcyYVwiLz5cbiAgICAgIDxyZWN0IHg9XCI2MFwiIHk9XCIyMlwiIHdpZHRoPVwiMzIwXCIgaGVpZ2h0PVwiNThcIiByeD1cIjZcIiBmaWxsPVwiIzY0NzQ4YlwiIGZpbGwtb3BhY2l0eT1cIjAuMzVcIiBzdHJva2U9XCIjOTRhM2I4XCIgc3Ryb2tlLXdpZHRoPVwiMlwiLz5cbiAgICAgIDxnIHN0cm9rZT1cIiNjYmQ1ZTFcIiBzdHJva2Utd2lkdGg9XCIzXCI+XG4gICAgICAgIDxsaW5lIHgxPVwiNzhcIiB5MT1cIjM2XCIgeDI9XCIzNjJcIiB5Mj1cIjM2XCIvPlxuICAgICAgICA8bGluZSB4MT1cIjc4XCIgeTE9XCI1MVwiIHgyPVwiMzYyXCIgeTI9XCI1MVwiLz5cbiAgICAgICAgPGxpbmUgeDE9XCI3OFwiIHkxPVwiNjZcIiB4Mj1cIjM2MlwiIHkyPVwiNjZcIi8+XG4gICAgICAgIDxsaW5lIHgxPVwiMTAwXCIgeTE9XCIyOFwiIHgyPVwiMTAwXCIgeTI9XCI3NFwiLz5cbiAgICAgICAgPGxpbmUgeDE9XCIxNTVcIiB5MT1cIjI4XCIgeDI9XCIxNTVcIiB5Mj1cIjc0XCIvPlxuICAgICAgICA8bGluZSB4MT1cIjIxMFwiIHkxPVwiMjhcIiB4Mj1cIjIxMFwiIHkyPVwiNzRcIi8+XG4gICAgICAgIDxsaW5lIHgxPVwiMjY1XCIgeTE9XCIyOFwiIHgyPVwiMjY1XCIgeTI9XCI3NFwiLz5cbiAgICAgICAgPGxpbmUgeDE9XCIzMjBcIiB5MT1cIjI4XCIgeDI9XCIzMjBcIiB5Mj1cIjc0XCIvPlxuICAgICAgPC9nPlxuICAgICAgPGNpcmNsZSBjeD1cIjE1NVwiIGN5PVwiNTFcIiByPVwiNFwiIGZpbGw9XCIjZjU5ZTBiXCIvPlxuICAgICAgPGNpcmNsZSBjeD1cIjIxMFwiIGN5PVwiNTFcIiByPVwiNFwiIGZpbGw9XCIjZjU5ZTBiXCIvPlxuICAgICAgPGNpcmNsZSBjeD1cIjI2NVwiIGN5PVwiNTFcIiByPVwiNFwiIGZpbGw9XCIjZjU5ZTBiXCIvPlxuICAgICAgPHRleHQgeD1cIjIyMFwiIHk9XCI5OFwiIGZpbGw9XCIjY2JkNWUxXCIgZm9udC1mYW1pbHk9XCJDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWZcIiBmb250LXNpemU9XCIxMlwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCI+UmliYmVkIHN0ZWVsIG1lc2ggbG9ja3MgaW50byBjb25jcmV0ZSAmYW1wOyBjYXJyaWVzIDNcdTAwRDcgbW9yZSB0ZW5zaW9uPC90ZXh0PlxuICAgIDwvc3ZnPmAsXG4gIH0sXG4gIHN0b3J5X2RyaWZ0OiB7XG4gICAgaWQ6ICdzdG9yeV9kcmlmdCcsXG4gICAgc2hvcnROYW1lOiAnSW50ZXItU3RvcnkgRHJpZnQnLFxuICAgIHRhZzogJ0JVSUxESU5HIENPREUgXHUwMEI3IFNBRkVUWSBMSU1JVCcsXG4gICAgdGl0bGU6ICdJbnRlci1TdG9yeSBEcmlmdCAmIEJ1aWxkaW5nIENvZGVzJyxcbiAgICBib2R5OiAnSW50ZXItc3RvcnkgZHJpZnQgbWVhc3VyZXMgaG93IGZhciB0aGUgY2VpbGluZyBvZiBhIGZsb29yIHNoaWZ0cyBzaWRld2F5cyBjb21wYXJlZCB0byBpdHMgb3duIGZsb29yLCBkaXZpZGVkIGJ5IHRoZSBmbG9vciBoZWlnaHQuIElmIGEgY2xhc3Nyb29tIGxlYW5zIHRvbyBmYXIgKGFib3ZlIHRoZSByZWQgQnVpbGRpbmcgQ29kZSBMaW1pdCwgbGlrZSAyLjAlKSwgd2luZG93cyBzaGF0dGVyLCB3YWxscyBidWNrbGUsIGFuZCBzdHVkZW50cyBhcmUgaW4gZGFuZ2VyLicsXG4gICAgdGlwOiAnV2F0Y2ggdGhlIFN0b3J5IERyaWZ0IG1ldGVycyBvbiB0aGUgcmlnaHQgZHVyaW5nIGV2ZXJ5IFNoYWtlLVRhYmxlIHRlc3QhIEdyZWVuID0gU2FmZSwgQW1iZXIgPSBDbG9zZSB0byBMaW1pdCwgUmVkID0gQ29kZSBWaW9sYXRpb24hJyxcbiAgICBzdmc6IGA8c3ZnIHZpZXdCb3g9XCIwIDAgNDQwIDExNVwiIHdpZHRoPVwiNDQwXCIgaGVpZ2h0PVwiMTE1XCIgeG1sbnM9XCJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2Z1wiPlxuICAgICAgPHJlY3QgeD1cIjBcIiB5PVwiMFwiIHdpZHRoPVwiNDQwXCIgaGVpZ2h0PVwiMTE1XCIgcng9XCI4XCIgZmlsbD1cIiMwZjE3MmFcIi8+XG4gICAgICA8cmVjdCB4PVwiOTBcIiB5PVwiMjhcIiB3aWR0aD1cIjExMFwiIGhlaWdodD1cIjY2XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIjNDc1NTY5XCIgc3Ryb2tlLXdpZHRoPVwiMlwiIHN0cm9rZS1kYXNoYXJyYXk9XCI1IDRcIi8+XG4gICAgICA8cG9seWdvbiBwb2ludHM9XCIxMjIsMjggMjMyLDI4IDIwMCw5NCA5MCw5NFwiIGZpbGw9XCIjMzhiZGY4XCIgZmlsbC1vcGFjaXR5PVwiMC4xOFwiIHN0cm9rZT1cIiMzOGJkZjhcIiBzdHJva2Utd2lkdGg9XCIzXCIvPlxuICAgICAgPGxpbmUgeDE9XCI5MFwiIHkxPVwiMjBcIiB4Mj1cIjEyMlwiIHkyPVwiMjBcIiBzdHJva2U9XCIjZjU5ZTBiXCIgc3Ryb2tlLXdpZHRoPVwiM1wiLz5cbiAgICAgIDx0ZXh0IHg9XCIxMDZcIiB5PVwiMTRcIiBmaWxsPVwiI2Y1OWUwYlwiIGZvbnQtZmFtaWx5PVwiU3BhY2UgTW9ubywgbW9ub3NwYWNlXCIgZm9udC1zaXplPVwiMTFcIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiPlx1MDM5NCBEcmlmdDwvdGV4dD5cbiAgICAgIDx0ZXh0IHg9XCIzMzBcIiB5PVwiNDVcIiBmaWxsPVwiIzIyYzU1ZVwiIGZvbnQtZmFtaWx5PVwiU3BhY2UgTW9ubywgbW9ub3NwYWNlXCIgZm9udC1zaXplPVwiMTNcIiBmb250LXdlaWdodD1cIjcwMFwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCI+XHUyMjY0IDIuMCUgPSBTQUZFPC90ZXh0PlxuICAgICAgPHRleHQgeD1cIjMzMFwiIHk9XCI3MFwiIGZpbGw9XCIjZWY0NDQ0XCIgZm9udC1mYW1pbHk9XCJTcGFjZSBNb25vLCBtb25vc3BhY2VcIiBmb250LXNpemU9XCIxM1wiIGZvbnQtd2VpZ2h0PVwiNzAwXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIj4mZ3Q7IDIuMCUgPSBVTlNBRkU8L3RleHQ+XG4gICAgICA8dGV4dCB4PVwiMzMwXCIgeT1cIjkyXCIgZmlsbD1cIiM5NGEzYjhcIiBmb250LWZhbWlseT1cIkNoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtc2l6ZT1cIjExXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIj5LZWVwIGV2ZXJ5IGZsb29yIGluc2lkZSBjb2RlITwvdGV4dD5cbiAgICA8L3N2Zz5gLFxuICB9LFxuICBiYXNlX2lzb2xhdG9yOiB7XG4gICAgaWQ6ICdiYXNlX2lzb2xhdG9yJyxcbiAgICBzaG9ydE5hbWU6ICdCYXNlIElzb2xhdG9ycycsXG4gICAgdGFnOiAnTkVXIFNZU1RFTSBcdTAwQjcgU0VJU01JQyBERUNPVVBMSU5HJyxcbiAgICB0aXRsZTogJ1J1YmJlci1MZWFkIEJhc2UgSXNvbGF0b3JzJyxcbiAgICBib2R5OiAnSW5zdGVhZCBvZiBib2x0aW5nIGEgc2Nob29sIHJpZ2lkbHkgdG8gc29saWQgYmVkcm9jaywgZW5naW5lZXJzIG1vdW50IHRoZSB3aG9sZSBidWlsZGluZyBvbiBsYXllcmVkIHJ1YmJlci1hbmQtc3RlZWwgcGFkcyB3aXRoIGEgc29mdCBsZWFkIGNvcmUuIFdoZW4gdGhlIGJlZHJvY2sgc2hha2VzIHZpb2xlbnRseSwgdGhlIHJ1YmJlciBwYWRzIGZsZXggc2lkZXdheXMgbGlrZSBzaG9jayBhYnNvcmJlcnMgd2hpbGUgdGhlIGxlYWQgY29yZSB0dXJucyBzaGFraW5nIGVuZXJneSBpbnRvIGhhcm1sZXNzIGhlYXQhJyxcbiAgICB0aXA6ICdJbnN0YWxsIEJhc2UgSXNvbGF0b3JzIG9uIGFsbCAzIGZvdW5kYXRpb24gcGFkcyBiZW5lYXRoIHRoZSBncm91bmQgZmxvb3IsIGFuZCB0dW5lIHRoZWlyIGZsZXhpYmlsaXR5IChCYWxhbmNlZCBvciBTb2Z0KSB0byBsZXQgdGhlIGJ1aWxkaW5nIGdsaWRlIHNtb290aGx5LicsXG4gICAgc3ZnOiBgPHN2ZyB2aWV3Qm94PVwiMCAwIDQ0MCAxMjBcIiB3aWR0aD1cIjQ0MFwiIGhlaWdodD1cIjEyMFwiIHhtbG5zPVwiaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmdcIj5cbiAgICAgIDxyZWN0IHg9XCIwXCIgeT1cIjBcIiB3aWR0aD1cIjQ0MFwiIGhlaWdodD1cIjEyMFwiIHJ4PVwiOFwiIGZpbGw9XCIjMGYxNzJhXCIvPlxuICAgICAgPHJlY3QgeD1cIjg1XCIgeT1cIjE2XCIgd2lkdGg9XCIyNzBcIiBoZWlnaHQ9XCIyMlwiIHJ4PVwiNFwiIGZpbGw9XCIjOTRhM2I4XCIvPlxuICAgICAgPHRleHQgeD1cIjIyMFwiIHk9XCIzMVwiIGZpbGw9XCIjMGYxNzJhXCIgZm9udC1mYW1pbHk9XCJDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWZcIiBmb250LXNpemU9XCIxMlwiIGZvbnQtd2VpZ2h0PVwiNzAwXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIj5TQ0hPT0wgRk9VTkRBVElPTiAoU3RheXMgQ2FsbSk8L3RleHQ+XG4gICAgICA8cG9seWdvbiBwb2ludHM9XCIxMjAsMzggMTc1LDM4IDE5NSw3OCAxNDAsNzhcIiBmaWxsPVwiIzMzNDE1NVwiIHN0cm9rZT1cIiMzOGJkZjhcIiBzdHJva2Utd2lkdGg9XCIyXCIvPlxuICAgICAgPHBvbHlnb24gcG9pbnRzPVwiMTQyLDM4IDE1NCwzOCAxNzQsNzggMTYyLDc4XCIgZmlsbD1cIiNjYmQ1ZTFcIi8+XG4gICAgICA8cG9seWdvbiBwb2ludHM9XCIyNDUsMzggMzAwLDM4IDMyMCw3OCAyNjUsNzhcIiBmaWxsPVwiIzMzNDE1NVwiIHN0cm9rZT1cIiMzOGJkZjhcIiBzdHJva2Utd2lkdGg9XCIyXCIvPlxuICAgICAgPHBvbHlnb24gcG9pbnRzPVwiMjY3LDM4IDI3OSwzOCAyOTksNzggMjg3LDc4XCIgZmlsbD1cIiNjYmQ1ZTFcIi8+XG4gICAgICA8cmVjdCB4PVwiNTVcIiB5PVwiNzhcIiB3aWR0aD1cIjMzMFwiIGhlaWdodD1cIjI0XCIgcng9XCI0XCIgZmlsbD1cIiMxZTI5M2JcIiBzdHJva2U9XCIjZjU5ZTBiXCIgc3Ryb2tlLXdpZHRoPVwiMlwiLz5cbiAgICAgIDx0ZXh0IHg9XCIyMjBcIiB5PVwiOTRcIiBmaWxsPVwiI2ZiYmYyNFwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmXCIgZm9udC1zaXplPVwiMTJcIiBmb250LXdlaWdodD1cIjcwMFwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCI+XHUyMTkwIFNIQUtJTkcgQkVEUk9DSyAmYW1wOyBTSEFLRSBUQUJMRSBcdTIxOTI8L3RleHQ+XG4gICAgPC9zdmc+YCxcbiAgfSxcbiAgcmVzb25hbmNlX3RtZDoge1xuICAgIGlkOiAncmVzb25hbmNlX3RtZCcsXG4gICAgc2hvcnROYW1lOiAnUmVzb25hbmNlICYgUm9vZiBEYW1wZXInLFxuICAgIHRhZzogJ05FVyBTWVNURU0gXHUwMEI3IENPVU5URVItU1dBWSBQSFlTSUNTJyxcbiAgICB0aXRsZTogJ1Jlc29uYW50IEZyZXF1ZW5jeSAmIFR1bmVkIE1hc3MgRGFtcGVycycsXG4gICAgYm9keTogJ0V2ZXJ5IGJ1aWxkaW5nIGhhcyBhIG5hdHVyYWwgcmh5dGhtIChOYXR1cmFsIEZyZXF1ZW5jeSwgbWVhc3VyZWQgaW4gSHopLiBJZiBlYXJ0aHF1YWtlIHdhdmVzIHB1c2ggYXQgdGhhdCBleGFjdCByaHl0aG0gXHUyMDE0IGNhbGxlZCBSZXNvbmFuY2UgXHUyMDE0IHRoZSBidWlsZGluZyBzd2luZ3Mgd2lsZGx5IGhpZ2hlciBhbmQgaGlnaGVyLCBqdXN0IGxpa2UgcHVzaGluZyBzb21lb25lIG9uIGEgcGxheWdyb3VuZCBzd2luZyBhdCB0aGUgZXhhY3QgcmlnaHQgbW9tZW50ISBBIFJvb2YgVHVuZWQgTWFzcyBEYW1wZXIgKFRNRCkgaXMgYSBnaWFudCBjb3VudGVyd2VpZ2h0IG9uIHNwcmluZ3MgdGhhdCBzd2luZ3MgaW4gdGhlIE9QUE9TSVRFIGRpcmVjdGlvbiB0byBjYW5jZWwgdGhlIHN3YXkuJyxcbiAgICB0aXA6ICdQbGFjZSB0aGUgUm9vZiBEYW1wZXIgb24gdG9wIG9mIHRoZSBzY2hvb2wsIHRoZW4gc2xpZGUgaXRzIFR1bmluZyBIeiB0byBtYXRjaCB0aGUgQnVpbGRpbmcgTmF0dXJhbCBGcmVxdWVuY3kgc2hvd24gaW4gdGhlIHRvcC1yaWdodCBtZXRlciEnLFxuICAgIHN2ZzogYDxzdmcgdmlld0JveD1cIjAgMCA0NDAgMTIwXCIgd2lkdGg9XCI0NDBcIiBoZWlnaHQ9XCIxMjBcIiB4bWxucz1cImh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnXCI+XG4gICAgICA8cmVjdCB4PVwiMFwiIHk9XCIwXCIgd2lkdGg9XCI0NDBcIiBoZWlnaHQ9XCIxMjBcIiByeD1cIjhcIiBmaWxsPVwiIzBmMTcyYVwiLz5cbiAgICAgIDxyZWN0IHg9XCIxMjBcIiB5PVwiMThcIiB3aWR0aD1cIjIwMFwiIGhlaWdodD1cIjU4XCIgcng9XCI2XCIgZmlsbD1cIiMxZTI5M2JcIiBzdHJva2U9XCIjOTRhM2I4XCIgc3Ryb2tlLXdpZHRoPVwiMlwiLz5cbiAgICAgIDxwYXRoIGQ9XCJNMTMyIDQ3IEwxNDYgMzkgTDE1NiA1NSBMMTY2IDM5IEwxNzYgNDdcIiBzdHJva2U9XCIjMzhiZGY4XCIgc3Ryb2tlLXdpZHRoPVwiMi41XCIgZmlsbD1cIm5vbmVcIi8+XG4gICAgICA8cmVjdCB4PVwiMTc2XCIgeT1cIjMwXCIgd2lkdGg9XCI2OFwiIGhlaWdodD1cIjM0XCIgcng9XCI1XCIgZmlsbD1cIiNmNTllMGJcIiBzdHJva2U9XCIjZmVmMDhhXCIgc3Ryb2tlLXdpZHRoPVwiMlwiLz5cbiAgICAgIDx0ZXh0IHg9XCIyMTBcIiB5PVwiNTFcIiBmaWxsPVwiIzBmMTcyYVwiIGZvbnQtZmFtaWx5PVwiU3BhY2UgTW9ubywgbW9ub3NwYWNlXCIgZm9udC1zaXplPVwiMTFcIiBmb250LXdlaWdodD1cIjcwMFwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCI+TUFTUzwvdGV4dD5cbiAgICAgIDxwYXRoIGQ9XCJNMjQ0IDQ3IEwyNTggMzkgTDI2OCA1NSBMMjc4IDM5IEwyOTIgNDdcIiBzdHJva2U9XCIjMzhiZGY4XCIgc3Ryb2tlLXdpZHRoPVwiMi41XCIgZmlsbD1cIm5vbmVcIi8+XG4gICAgICA8dGV4dCB4PVwiMTEyXCIgeT1cIjk2XCIgZmlsbD1cIiNmOTczMTZcIiBmb250LWZhbWlseT1cIkNoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtc2l6ZT1cIjEyXCIgZm9udC13ZWlnaHQ9XCI3MDBcIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiPkJ1aWxkaW5nIHN3YXlzIFx1MjE5MjwvdGV4dD5cbiAgICAgIDx0ZXh0IHg9XCIzMjhcIiB5PVwiOTZcIiBmaWxsPVwiIzIyYzU1ZVwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmXCIgZm9udC1zaXplPVwiMTJcIiBmb250LXdlaWdodD1cIjcwMFwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCI+XHUyMTkwIERhbXBlciBwdWxscyBiYWNrITwvdGV4dD5cbiAgICA8L3N2Zz5gLFxuICB9LFxuICBtYWc4X21lZ2F0aHJ1c3Q6IHtcbiAgICBpZDogJ21hZzhfbWVnYXRocnVzdCcsXG4gICAgc2hvcnROYW1lOiAnTWFnbml0dWRlIDguMCBTdHJhdGVneScsXG4gICAgdGFnOiAnRklOQUwgQ0hBTExFTkdFIFx1MDBCNyBNRUdBVEhSVVNUJyxcbiAgICB0aXRsZTogJ1N1cnZpdmluZyBhIE1hZ25pdHVkZSA4LjAgRWFydGhxdWFrZScsXG4gICAgYm9keTogJ0EgTWFnbml0dWRlIDguMCBxdWFrZSByZWxlYXNlcyBvdmVyIDMwXHUwMEQ3IG1vcmUgZW5lcmd5IHRoYW4gYSBNYWduaXR1ZGUgNy4wIHF1YWtlISBObyBzaW5nbGUgdG9vbCBpcyBlbm91Z2ggb24gaXRzIG93bi4gUmVhbCBzZWlzbWljIGVuZ2luZWVycyBsYXllciB0aHJlZSBkZWZlbnNlcyB0b2dldGhlcjogKDEpIEJhc2UgSXNvbGF0b3JzIHRvIGJsb2NrIGdyb3VuZCBzaG9jaywgKDIpIFN0ZWVsIFJlYmFyIEdyaWRzIGluIGhpZ2gtdGVuc2lvbiBjb2x1bW5zLCBhbmQgKDMpIGEgUm9vZiBUdW5lZCBNYXNzIERhbXBlciBtYXRjaGVkIHRvIHRoZSB0b3dlclx1MjAxOXMgcmVzb25hbnQgcmh5dGhtLicsXG4gICAgdGlwOiAnRmluYWwgQ2hlY2tsaXN0OiBBbGwgMyBCYXNlIElzb2xhdG9ycyAoQmFsYW5jZWQgb3IgU29mdCksIFJlYmFyIGluIHRoZSBsb3dlciAzIHN0b3JpZXNcdTIwMTkgY29sdW1ucyAmIGJlYW1zLCBhbmQgUm9vZiBEYW1wZXIgdHVuZWQgdG8gMS4zIEh6IScsXG4gICAgc3ZnOiBgPHN2ZyB2aWV3Qm94PVwiMCAwIDQ0MCAxMTVcIiB3aWR0aD1cIjQ0MFwiIGhlaWdodD1cIjExNVwiIHhtbG5zPVwiaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmdcIj5cbiAgICAgIDxyZWN0IHg9XCIwXCIgeT1cIjBcIiB3aWR0aD1cIjQ0MFwiIGhlaWdodD1cIjExNVwiIHJ4PVwiOFwiIGZpbGw9XCIjMGYxNzJhXCIvPlxuICAgICAgPHJlY3QgeD1cIjMwXCIgeT1cIjIwXCIgd2lkdGg9XCIxMTVcIiBoZWlnaHQ9XCI3MlwiIHJ4PVwiOFwiIGZpbGw9XCIjMWUyOTNiXCIgc3Ryb2tlPVwiIzM4YmRmOFwiIHN0cm9rZS13aWR0aD1cIjJcIi8+XG4gICAgICA8dGV4dCB4PVwiODdcIiB5PVwiNDhcIiBmaWxsPVwiIzM4YmRmOFwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmXCIgZm9udC1zaXplPVwiMTNcIiBmb250LXdlaWdodD1cIjcwMFwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCI+MS4gSVNPTEFURTwvdGV4dD5cbiAgICAgIDx0ZXh0IHg9XCI4N1wiIHk9XCI2OFwiIGZpbGw9XCIjY2JkNWUxXCIgZm9udC1mYW1pbHk9XCJDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWZcIiBmb250LXNpemU9XCIxMVwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCI+UnViYmVyLUxlYWQgUGFkczwvdGV4dD5cblxuICAgICAgPHJlY3QgeD1cIjE2MlwiIHk9XCIyMFwiIHdpZHRoPVwiMTE1XCIgaGVpZ2h0PVwiNzJcIiByeD1cIjhcIiBmaWxsPVwiIzFlMjkzYlwiIHN0cm9rZT1cIiNmOTczMTZcIiBzdHJva2Utd2lkdGg9XCIyXCIvPlxuICAgICAgPHRleHQgeD1cIjIyMFwiIHk9XCI0OFwiIGZpbGw9XCIjZjk3MzE2XCIgZm9udC1mYW1pbHk9XCJDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWZcIiBmb250LXNpemU9XCIxM1wiIGZvbnQtd2VpZ2h0PVwiNzAwXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIj4yLiBSRUlORk9SQ0U8L3RleHQ+XG4gICAgICA8dGV4dCB4PVwiMjIwXCIgeT1cIjY4XCIgZmlsbD1cIiNjYmQ1ZTFcIiBmb250LWZhbWlseT1cIkNoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtc2l6ZT1cIjExXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIj5TdGVlbCBSZWJhciBHcmlkczwvdGV4dD5cblxuICAgICAgPHJlY3QgeD1cIjI5NVwiIHk9XCIyMFwiIHdpZHRoPVwiMTE1XCIgaGVpZ2h0PVwiNzJcIiByeD1cIjhcIiBmaWxsPVwiIzFlMjkzYlwiIHN0cm9rZT1cIiNmNTllMGJcIiBzdHJva2Utd2lkdGg9XCIyXCIvPlxuICAgICAgPHRleHQgeD1cIjM1MlwiIHk9XCI0OFwiIGZpbGw9XCIjZjU5ZTBiXCIgZm9udC1mYW1pbHk9XCJDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWZcIiBmb250LXNpemU9XCIxM1wiIGZvbnQtd2VpZ2h0PVwiNzAwXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIj4zLiBEQU1QRU48L3RleHQ+XG4gICAgICA8dGV4dCB4PVwiMzUyXCIgeT1cIjY4XCIgZmlsbD1cIiNjYmQ1ZTFcIiBmb250LWZhbWlseT1cIkNoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtc2l6ZT1cIjExXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIj4xLjMgSHogUm9vZiBUTUQ8L3RleHQ+XG4gICAgPC9zdmc+YCxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUyA9IFtcbiAge1xuICAgIHN0ZXA6ICdTVEVQIDEvNCcsXG4gICAgdGV4dDogJ0xvb2sgYXQgdGhlIGdsb3dpbmcgb3JhbmdlLXJlZCB6b25lcyBvbiB0aGUgc2Nob29sXHUyMDE5cyBsb3dlciBjb25jcmV0ZSBjb2x1bW5zLiBUaGF0IGlzIFRFTlNJT04gc3RyZXNzIFx1MjAxNCBwbGFpbiBjb25jcmV0ZSBzbmFwcyB3aGVuIHB1bGxlZCEnLFxuICAgIGFjdGlvbjogJ05leHQnLFxuICB9LFxuICB7XG4gICAgc3RlcDogJ1NURVAgMi80JyxcbiAgICB0ZXh0OiAnU2VsZWN0IFwiU3RlZWwgUmViYXJcIiBiZWxvdyBhbmQgdGFwL2NsaWNrIHRoZSBnbG93aW5nIG9yYW5nZSBzbG90cyBvbiBGbG9vciAxICYgRmxvb3IgMiB0byBlbWJlZCBzdGVlbCByZWJhciBncmlkcy4nLFxuICAgIGFjdGlvbjogJ0dvdCBJdCcsXG4gIH0sXG4gIHtcbiAgICBzdGVwOiAnU1RFUCAzLzQnLFxuICAgIHRleHQ6ICdXYXRjaCB0aGUgXCJTVE9SWSBEUklGVFwiIG1ldGVycyBvbiB0aGUgcmlnaHQuIEV2ZXJ5IHN0b3J5IG11c3Qgc3RheSBiZWxvdyB0aGUgcmVkIDIuMCUgQnVpbGRpbmcgQ29kZSBsaW5lIHRvIGtlZXAgc3R1ZGVudHMgc2FmZSEnLFxuICAgIGFjdGlvbjogJ05leHQnLFxuICB9LFxuICB7XG4gICAgc3RlcDogJ1NURVAgNC80JyxcbiAgICB0ZXh0OiAnUmVhZHkgdG8gdGVzdD8gUHJlc3MgXCJSVU4gUVVBS0UgVEVTVFwiIHRvIGZpcmUgdXAgdGhlIGh5ZHJhdWxpYyBzaGFrZSB0YWJsZSBhbmQgd2F0Y2ggeW91ciByZWluZm9yY2VkIHNjaG9vbCBoYW5kbGUgdGhlIHRyZW1vciEnLFxuICAgIGFjdGlvbjogJ1N0YXJ0IEJ1aWxkaW5nJyxcbiAgfSxcbl07XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgU291bmRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHVubG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcnVtYmxlTm9kZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcnVtYmxlR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBydW1ibGVCdWZmZXI6IEF1ZGlvQnVmZmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42OCxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnc2Vpc21pY19za3lsaW5lX211dGUnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2JsdWVwcmludC5tcDMnLFxuICAgICAgcGxhY2VfcmViYXI6ICdhc3NldHMvYXVkaW8vcGxhY2VfcmViYXIud2F2JyxcbiAgICAgIHBsYWNlX2lzb2xhdG9yOiAnYXNzZXRzL2F1ZGlvL3BsYWNlX2lzb2xhdG9yLndhdicsXG4gICAgICBwbGFjZV90bWQ6ICdhc3NldHMvYXVkaW8vcGxhY2VfdG1kLndhdicsXG4gICAgICByZW1vdmU6ICdhc3NldHMvYXVkaW8vcmVtb3ZlLndhdicsXG4gICAgICB1aV9jbGljazogJ2Fzc2V0cy9hdWRpby91aV9jbGljay53YXYnLFxuICAgICAgcXVha2VfcnVtYmxlOiAnYXNzZXRzL2F1ZGlvL3F1YWtlX3J1bWJsZS53YXYnLFxuICAgICAgd2FybmluZ19jaGltZTogJ2Fzc2V0cy9hdWRpby93YXJuaW5nX2NoaW1lLndhdicsXG4gICAgICBjcmFja19zbmFwOiAnYXNzZXRzL2F1ZGlvL2NyYWNrX3NuYXAud2F2JyxcbiAgICAgIHN1Y2Nlc3NfY2hpbWU6ICdhc3NldHMvYXVkaW8vc3VjY2Vzc19jaGltZS53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kUGxheUJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkge1xuICAgICAgdGhpcy51bmxvY2tlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5U2Z4KFxuICAgIGtleTpcbiAgICAgIHwgJ3BsYWNlX3JlYmFyJ1xuICAgICAgfCAncGxhY2VfaXNvbGF0b3InXG4gICAgICB8ICdwbGFjZV90bWQnXG4gICAgICB8ICdyZW1vdmUnXG4gICAgICB8ICd1aV9jbGljaydcbiAgICAgIHwgJ3dhcm5pbmdfY2hpbWUnXG4gICAgICB8ICdjcmFja19zbmFwJ1xuICAgICAgfCAnc3VjY2Vzc19jaGltZScsXG4gICAgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfVxuICApOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgYXN5bmMgc3RhcnRRdWFrZVJ1bWJsZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuc3RvcFF1YWtlUnVtYmxlKCk7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IHNmeEdhaW4gPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcblxuICAgIHRyeSB7XG4gICAgICBpZiAoIXRoaXMucnVtYmxlQnVmZmVyKSB7XG4gICAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKCdhc3NldHMvYXVkaW8vcXVha2VfcnVtYmxlLndhdicpO1xuICAgICAgICBjb25zdCBhcnIgPSBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICAgICAgdGhpcy5ydW1ibGVCdWZmZXIgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGFycik7XG4gICAgICB9XG4gICAgICBjb25zdCBzcmMgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBzcmMuYnVmZmVyID0gdGhpcy5ydW1ibGVCdWZmZXI7XG4gICAgICBzcmMubG9vcCA9IHRydWU7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAxLCBjdHguY3VycmVudFRpbWUpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuNTUsIGN0eC5jdXJyZW50VGltZSArIDAuNCk7XG4gICAgICBzcmMuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgIHNyYy5zdGFydCgpO1xuICAgICAgdGhpcy5ydW1ibGVOb2RlID0gc3JjO1xuICAgICAgdGhpcy5ydW1ibGVHYWluID0gZ2FpbjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGxiYWNrIHRvIG9uZS1zaG90IHNmeCBpZiBkZWNvZGUgZmFpbHNcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncXVha2VfcnVtYmxlJywgeyB2b2x1bWU6IDAuNSB9KTtcbiAgICB9XG4gIH1cblxuICBzZXRSdW1ibGVJbnRlbnNpdHkobGV2ZWwwMTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGlmICghY3R4IHx8ICF0aGlzLnJ1bWJsZUdhaW4pIHJldHVybjtcbiAgICBjb25zdCB0YXJnZXQgPSAwLjA4ICsgTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgbGV2ZWwwMSkpICogMC42NTtcbiAgICB0aGlzLnJ1bWJsZUdhaW4uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUodGFyZ2V0LCBjdHguY3VycmVudFRpbWUsIDAuMDgpO1xuICB9XG5cbiAgc3RvcFF1YWtlUnVtYmxlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnJ1bWJsZU5vZGUpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIHRoaXMucnVtYmxlTm9kZS5zdG9wKCk7XG4gICAgICAgIHRoaXMucnVtYmxlTm9kZS5kaXNjb25uZWN0KCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gaWdub3JlXG4gICAgICB9XG4gICAgICB0aGlzLnJ1bWJsZU5vZGUgPSBudWxsO1xuICAgIH1cbiAgICBpZiAodGhpcy5ydW1ibGVHYWluKSB7XG4gICAgICB0cnkge1xuICAgICAgICB0aGlzLnJ1bWJsZUdhaW4uZGlzY29ubmVjdCgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIGlnbm9yZVxuICAgICAgfVxuICAgICAgdGhpcy5ydW1ibGVHYWluID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgTEVWRUxTLCBUT09MX0NPU1RTIH0gZnJvbSAnLi4vZGF0YS9sZXZlbHMnO1xuaW1wb3J0IHsgU3RydWN0dXJhbFNpbXVsYXRpb24gfSBmcm9tICcuLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IElzb2xhdG9yU3RpZmZuZXNzLCBSZWJhclNsb3QsIFRlc3RSZXN1bHQsIFRvb2xUeXBlIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgU291bmRDb250cm9sbGVyIH0gZnJvbSAnLi4vYXVkaW8nO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNjZW5lU2xvdEhpdGJveCB7XG4gIHR5cGU6ICdyZWJhcicgfCAnaXNvbGF0b3InIHwgJ3RtZCc7XG4gIGlkOiBzdHJpbmc7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEN1dGF3YXlTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIGJ1cyE6IEV2ZW50RW1pdHRlcjtcbiAgc291bmRDdHJsITogU291bmRDb250cm9sbGVyO1xuICBzaW0hOiBTdHJ1Y3R1cmFsU2ltdWxhdGlvbjtcblxuICBhY3RpdmVUb29sOiBUb29sVHlwZSA9ICdyZWJhcic7XG4gIGJ1ZGdldCA9IDM2MDtcbiAgbGV2ZWxJbmRleCA9IDA7XG4gIGlzVGl0bGVNb2RlID0gdHJ1ZTtcbiAgbGFzdFJlc3VsdDogVGVzdFJlc3VsdCB8IG51bGwgPSBudWxsO1xuICB0b3RhbFNjb3JlID0gMDtcblxuICAvLyBWaXN1YWwgb2JqZWN0c1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgd2F2ZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzaGFrZVRhYmxlSW1nITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGJ1aWxkaW5nR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHN0cmVzc0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzbG90R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNsYXNzcm9vbVNwcml0ZXM6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdID0gW107XG4gIHByaXZhdGUgcmViYXJTcHJpdGVzOiBNYXA8c3RyaW5nLCBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIGlzb2xhdG9yU3ByaXRlczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgcHJpdmF0ZSB0bWRTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZHVzdFBhcnRpY2xlczogQXJyYXk8e1xuICAgIHg6IG51bWJlcjtcbiAgICB5OiBudW1iZXI7XG4gICAgdng6IG51bWJlcjtcbiAgICB2eTogbnVtYmVyO1xuICAgIGxpZmU6IG51bWJlcjtcbiAgICBzaXplOiBudW1iZXI7XG4gICAgY29sb3I6IG51bWJlcjtcbiAgfT4gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB0aXRsZVN3YXlUaW1lID0gMDtcblxuICAvLyBMYXlvdXQgY29vcmRpbmF0ZXMgKHJlY29tcHV0ZWQgb24gcmVzaXplKVxuICBwcml2YXRlIHdvcmxkQ3ggPSA2NDA7XG4gIHByaXZhdGUgYmVkcm9ja1kgPSA2MjA7XG4gIHByaXZhdGUgYnVpbGRpbmdXID0gMzYwO1xuICBwcml2YXRlIHN0b3J5SCA9IDg4O1xuICBwcml2YXRlIGJhc2VHYXBIID0gNDQ7XG4gIHByaXZhdGUgaGl0Ym94ZXM6IFNjZW5lU2xvdEhpdGJveFtdID0gW107XG4gIHByaXZhdGUgaG92ZXJlZFNsb3RJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcignQ3V0YXdheVNjZW5lJyk7XG4gIH1cblxuICBpbml0KGRhdGE6IHsgYnVzOiBFdmVudEVtaXR0ZXI7IHNvdW5kQ3RybDogU291bmRDb250cm9sbGVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLmJ1cyA9IGRhdGEuYnVzO1xuICAgIHRoaXMuc291bmRDdHJsID0gZGF0YS5zb3VuZEN0cmw7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmdfc2t5bGluZScsICdhc3NldHMvYmFja2dyb3VuZHMvbGFiX3NreWxpbmUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzaGFrZV90YWJsZScsICdhc3NldHMvc3ByaXRlcy9zaGFrZV90YWJsZV9wbGF0Zm9ybS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Jhc2VfaXNvbGF0b3InLCAnYXNzZXRzL3Nwcml0ZXMvYmFzZV9pc29sYXRvci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JlYmFyX2dyaWQnLCAnYXNzZXRzL3Nwcml0ZXMvcmViYXJfZ3JpZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3RtZF91bml0JywgJ2Fzc2V0cy9zcHJpdGVzL3RtZF91bml0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2xhc3Nyb29tJywgJ2Fzc2V0cy9zcHJpdGVzL2NsYXNzcm9vbV9jdXRhd2F5LnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMucmViYXJTcHJpdGVzLmNsZWFyKCk7XG4gICAgdGhpcy5jbGFzc3Jvb21TcHJpdGVzID0gW107XG4gICAgdGhpcy5pc29sYXRvclNwcml0ZXMgPSBbXTtcbiAgICB0aGlzLmR1c3RQYXJ0aWNsZXMgPSBbXTtcblxuICAgIHRoaXMuc2ltID0gbmV3IFN0cnVjdHVyYWxTaW11bGF0aW9uKExFVkVMU1t0aGlzLmxldmVsSW5kZXhdLCB7XG4gICAgICBvbkNvbmNyZXRlQ3JhY2s6IChzbG90KSA9PiB0aGlzLmhhbmRsZUNvbmNyZXRlQ3JhY2soc2xvdCksXG4gICAgICBvbkRyaWZ0V2FybmluZzogKCkgPT4ge1xuICAgICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5U2Z4KCd3YXJuaW5nX2NoaW1lJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgICB9LFxuICAgICAgb25UZXN0RmluaXNoZWQ6IChyZXMpID0+IHRoaXMuaGFuZGxlVGVzdEZpbmlzaGVkKHJlcyksXG4gICAgfSk7XG4gICAgdGhpcy5idWRnZXQgPSBMRVZFTFNbdGhpcy5sZXZlbEluZGV4XS5idWRnZXQ7XG5cbiAgICAvLyAxLiBCYWNrZ3JvdW5kIGltYWdlXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JnX3NreWxpbmUnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gMi4gU2hha2UgdGFibGUgKyBiZWRyb2NrIHBsYXRmb3JtIHNwcml0ZVxuICAgIHRoaXMuc2hha2VUYWJsZUltZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzaGFrZV90YWJsZScpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyAzLiBTZWlzbWljIHdhdmUgZ2xvdyBsYXllciBhY3Jvc3MgdGhlIHNoYWtlIHRhYmxlICYgYmVkcm9jayBzZWFtXG4gICAgdGhpcy53YXZlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzKTtcblxuICAgIC8vIDQuIEN1dGF3YXkgYnVpbGRpbmcgc3RydWN0dXJlICYgY29uY3JldGUgZnJhbWUgZ3JhcGhpY3NcbiAgICB0aGlzLmJ1aWxkaW5nR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0KTtcblxuICAgIC8vIDUuIENsYXNzcm9vbSBpbnRlcmlvcnMgKGNyZWF0ZWQgZHluYW1pY2FsbHkgcGVyIGxldmVsKVxuICAgIC8vIDYuIExpdmUgVGVuc2lvbi9Db21wcmVzc2lvbiBzdHJlc3Mgb3ZlcmxheSBncmFwaGljc1xuICAgIHRoaXMuc3RyZXNzR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcblxuICAgIC8vIDcuIFRNRCBzcHJpdGUgKGRlcHRoIDcpXG4gICAgdGhpcy50bWRTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAndG1kX3VuaXQnKS5zZXRPcmlnaW4oMC41LCAxKS5zZXREZXB0aCg3KS5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIDguIEludGVyYWN0aXZlIHNsb3QgaGlnaGxpZ2h0IGdyYXBoaWNzXG4gICAgdGhpcy5zbG90R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg5KTtcblxuICAgIC8vIDkuIENvbmNyZXRlIGR1c3QgLyBzcGFyayBwYXJ0aWNsZXNcbiAgICB0aGlzLnBhcnRpY2xlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMCk7XG5cbiAgICB0aGlzLnJlYnVpbGRMZXZlbFNwcml0ZXMoKTtcbiAgICB0aGlzLnJlY29tcHV0ZUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICAvLyBSZXNwb25zaXZlIHJlc2l6ZSBoYW5kbGVyXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLnJlY29tcHV0ZUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG5cbiAgICAvLyBQb2ludGVyIGludGVyYWN0aW9ucyBmb3IgZGlyZWN0IGNsaWNrL3RhcCBwbGFjZW1lbnRcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuaXNUaXRsZU1vZGUgfHwgdGhpcy5zaW0ucnVubmluZykge1xuICAgICAgICB0aGlzLmhvdmVyZWRTbG90SWQgPSBudWxsO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBoaXQgPSB0aGlzLmZpbmRIaXRib3gocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgdGhpcy5ob3ZlcmVkU2xvdElkID0gaGl0ID8gaGl0LmlkIDogbnVsbDtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kQ3RybC51bmxvY2tBbmRQbGF5QmdtKCk7XG4gICAgICBpZiAodGhpcy5pc1RpdGxlTW9kZSB8fCB0aGlzLnNpbS5ydW5uaW5nKSByZXR1cm47XG4gICAgICBjb25zdCBoaXQgPSB0aGlzLmZpbmRIaXRib3gocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgaWYgKGhpdCkge1xuICAgICAgICB0aGlzLmhhbmRsZVNsb3RJbnRlcmFjdChoaXQpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gQ2xlYW4gdXAgcmVzaXplIGxpc3RlbmVyIG9uIHNodXRkb3duXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgICAgdGhpcy5zb3VuZEN0cmwuc3RvcFF1YWtlUnVtYmxlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ1cy5lbWl0KCdzY2VuZTpyZWFkeScpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkTGV2ZWxTcHJpdGVzKCk6IHZvaWQge1xuICAgIC8vIERlc3Ryb3kgb2xkIGR5bmFtaWMgc3ByaXRlc1xuICAgIGZvciAoY29uc3Qgc3ByIG9mIHRoaXMuY2xhc3Nyb29tU3ByaXRlcykgc3ByLmRlc3Ryb3koKTtcbiAgICB0aGlzLmNsYXNzcm9vbVNwcml0ZXMgPSBbXTtcblxuICAgIGZvciAoY29uc3Qgc3ByIG9mIHRoaXMucmViYXJTcHJpdGVzLnZhbHVlcygpKSBzcHIuZGVzdHJveSgpO1xuICAgIHRoaXMucmViYXJTcHJpdGVzLmNsZWFyKCk7XG5cbiAgICBmb3IgKGNvbnN0IHNwciBvZiB0aGlzLmlzb2xhdG9yU3ByaXRlcykgc3ByLmRlc3Ryb3koKTtcbiAgICB0aGlzLmlzb2xhdG9yU3ByaXRlcyA9IFtdO1xuXG4gICAgY29uc3Qgc3RvcmllcyA9IHRoaXMuc2ltLmxldmVsLnN0b3JpZXM7XG4gICAgZm9yIChsZXQgcyA9IDA7IHMgPCBzdG9yaWVzOyBzKyspIHtcbiAgICAgIGNvbnN0IGNscyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjbGFzc3Jvb20nKS5zZXRPcmlnaW4oMC41LCAxKS5zZXREZXB0aCg1KS5zZXRBbHBoYSgwLjkyKTtcbiAgICAgIHRoaXMuY2xhc3Nyb29tU3ByaXRlcy5wdXNoKGNscyk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBzbG90IG9mIHRoaXMuc2ltLnJlYmFyU2xvdHMpIHtcbiAgICAgIGNvbnN0IHNwciA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdyZWJhcl9ncmlkJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg3KS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMucmViYXJTcHJpdGVzLnNldChzbG90LmlkLCBzcHIpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICBjb25zdCBpc28gPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYmFzZV9pc29sYXRvcicpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNSkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB0aGlzLmlzb2xhdG9yU3ByaXRlcy5wdXNoKGlzbyk7XG4gICAgfVxuXG4gICAgdGhpcy50bWRTcHJpdGUuc2V0VmlzaWJsZSh0aGlzLnNpbS50bWQuaW5zdGFsbGVkKTtcbiAgfVxuXG4gIGxvYWRMZXZlbChpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBpbmRleCkpO1xuICAgIHRoaXMubGV2ZWxJbmRleCA9IGNsYW1wZWQ7XG4gICAgdGhpcy5sYXN0UmVzdWx0ID0gbnVsbDtcbiAgICB0aGlzLnNvdW5kQ3RybC5zdG9wUXVha2VSdW1ibGUoKTtcbiAgICB0aGlzLnNpbS5sb2FkTGV2ZWwoTEVWRUxTW2NsYW1wZWRdKTtcbiAgICB0aGlzLmJ1ZGdldCA9IExFVkVMU1tjbGFtcGVkXS5idWRnZXQ7XG4gICAgdGhpcy5hY3RpdmVUb29sID0gJ3JlYmFyJztcbiAgICB0aGlzLnJlYnVpbGRMZXZlbFNwcml0ZXMoKTtcbiAgICB0aGlzLnJlY29tcHV0ZUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5lbWl0SHVkU3luYygpO1xuICB9XG5cbiAgc2V0VG9vbCh0b29sOiBUb29sVHlwZSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zaW0ubGV2ZWwudW5sb2NrZWRUb29scy5pbmNsdWRlcyh0b29sKSkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlVG9vbCA9IHRvb2w7XG4gICAgdGhpcy5zb3VuZEN0cmwucGxheVNmeCgndWlfY2xpY2snLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICB0aGlzLmVtaXRIdWRTeW5jKCk7XG4gIH1cblxuICBzZXRJc29sYXRvclN0aWZmbmVzcyhzdGlmZm5lc3M6IElzb2xhdG9yU3RpZmZuZXNzKTogdm9pZCB7XG4gICAgdGhpcy5zaW0uaXNvbGF0b3JTdGlmZm5lc3MgPSBzdGlmZm5lc3M7XG4gICAgdGhpcy5zb3VuZEN0cmwucGxheVNmeCgndWlfY2xpY2snLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICB0aGlzLmVtaXRIdWRTeW5jKCk7XG4gIH1cblxuICBzZXRUbWRGcmVxKGh6OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNpbS50bWQudHVuZWRGcmVxSHogPSBNYXRoLnJvdW5kKE1hdGgubWF4KDEuMCwgTWF0aC5taW4oMi44LCBoeikpICogMTApIC8gMTA7XG4gICAgdGhpcy5lbWl0SHVkU3luYygpO1xuICB9XG5cbiAgdG9nZ2xlUXVha2VUZXN0KCk6IHZvaWQge1xuICAgIHRoaXMuc291bmRDdHJsLnVubG9ja0FuZFBsYXlCZ20oKTtcbiAgICBpZiAodGhpcy5zaW0ucnVubmluZykge1xuICAgICAgdGhpcy5zaW0uc3RvcFRlc3QoKTtcbiAgICAgIHRoaXMuc291bmRDdHJsLnN0b3BRdWFrZVJ1bWJsZSgpO1xuICAgICAgdGhpcy5zb3VuZEN0cmwucGxheVNmeCgndWlfY2xpY2snLCB7IHZvbHVtZTogMC41IH0pO1xuICAgICAgdGhpcy5lbWl0SHVkU3luYygpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxhc3RSZXN1bHQgPSBudWxsO1xuICAgICAgdGhpcy5zaW0uc3RhcnRUZXN0KCk7XG4gICAgICB0aGlzLnNvdW5kQ3RybC5zdGFydFF1YWtlUnVtYmxlKCk7XG4gICAgICB0aGlzLmVtaXRIdWRTeW5jKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVDb25jcmV0ZUNyYWNrKHNsb3Q6IFJlYmFyU2xvdCk6IHZvaWQge1xuICAgIHRoaXMuc291bmRDdHJsLnBsYXlTZngoJ2NyYWNrX3NuYXAnLCB7IHZvbHVtZTogMC43OCwgaml0dGVyOiAwLjEyIH0pO1xuICAgIGNvbnN0IGhiID0gdGhpcy5oaXRib3hlcy5maW5kKChiKSA9PiBiLmlkID09PSBzbG90LmlkKTtcbiAgICBpZiAoaGIpIHtcbiAgICAgIGZvciAobGV0IGsgPSAwOyBrIDwgMTQ7IGsrKykge1xuICAgICAgICB0aGlzLmR1c3RQYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAgeDogaGIueCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDI0LFxuICAgICAgICAgIHk6IGhiLnkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyNCxcbiAgICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQwLFxuICAgICAgICAgIHZ5OiAtNDAgLSBNYXRoLnJhbmRvbSgpICogMTEwLFxuICAgICAgICAgIGxpZmU6IDAuNTUgKyBNYXRoLnJhbmRvbSgpICogMC40NSxcbiAgICAgICAgICBzaXplOiAzICsgTWF0aC5yYW5kb20oKSAqIDQsXG4gICAgICAgICAgY29sb3I6IGsgJSAzID09PSAwID8gMHhmOTczMTYgOiAweGNiZDVlMSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVUZXN0RmluaXNoZWQocmVzdWx0OiBUZXN0UmVzdWx0KTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZEN0cmwuc3RvcFF1YWtlUnVtYmxlKCk7XG4gICAgdGhpcy5sYXN0UmVzdWx0ID0gcmVzdWx0O1xuICAgIGlmIChyZXN1bHQucGFzc2VkKSB7XG4gICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5U2Z4KCdzdWNjZXNzX2NoaW1lJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgICAgIHRoaXMudG90YWxTY29yZSArPSByZXN1bHQuc3RhcnMgKiAyNTAgKyByZXN1bHQuYnVkZ2V0TGVmdDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zb3VuZEN0cmwucGxheVNmeCgnd2FybmluZ19jaGltZScsIHsgdm9sdW1lOiAwLjggfSk7XG4gICAgfVxuICAgIHRoaXMuYnVzLmVtaXQoJ3Rlc3Q6ZmluaXNoZWQnLCByZXN1bHQpO1xuICAgIHRoaXMuZW1pdEh1ZFN5bmMoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluZEhpdGJveChweDogbnVtYmVyLCBweTogbnVtYmVyKTogU2NlbmVTbG90SGl0Ym94IHwgbnVsbCB7XG4gICAgZm9yIChjb25zdCBoYiBvZiB0aGlzLmhpdGJveGVzKSB7XG4gICAgICBpZiAoXG4gICAgICAgIHB4ID49IGhiLnggLSBoYi53IC8gMiAmJlxuICAgICAgICBweCA8PSBoYi54ICsgaGIudyAvIDIgJiZcbiAgICAgICAgcHkgPj0gaGIueSAtIGhiLmggLyAyICYmXG4gICAgICAgIHB5IDw9IGhiLnkgKyBoYi5oIC8gMlxuICAgICAgKSB7XG4gICAgICAgIHJldHVybiBoYjtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVNsb3RJbnRlcmFjdChoYjogU2NlbmVTbG90SGl0Ym94KTogdm9pZCB7XG4gICAgaWYgKGhiLnR5cGUgPT09ICdyZWJhcicpIHtcbiAgICAgIGNvbnN0IHNsb3QgPSB0aGlzLnNpbS5yZWJhclNsb3RzLmZpbmQoKHMpID0+IHMuaWQgPT09IGhiLmlkKTtcbiAgICAgIGlmICghc2xvdCkgcmV0dXJuO1xuXG4gICAgICBpZiAodGhpcy5hY3RpdmVUb29sID09PSAncmVtb3ZlJyB8fCAodGhpcy5hY3RpdmVUb29sID09PSAncmViYXInICYmIHNsb3QuaGFzUmViYXIpKSB7XG4gICAgICAgIGlmIChzbG90Lmhhc1JlYmFyKSB7XG4gICAgICAgICAgc2xvdC5oYXNSZWJhciA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMuYnVkZ2V0ICs9IFRPT0xfQ09TVFMucmViYXI7XG4gICAgICAgICAgdGhpcy5zb3VuZEN0cmwucGxheVNmeCgncmVtb3ZlJywgeyB2b2x1bWU6IDAuNiB9KTtcbiAgICAgICAgICB0aGlzLmVtaXRIdWRTeW5jKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy5hY3RpdmVUb29sID09PSAncmViYXInKSB7XG4gICAgICAgIGlmICh0aGlzLmJ1ZGdldCA+PSBUT09MX0NPU1RTLnJlYmFyKSB7XG4gICAgICAgICAgc2xvdC5oYXNSZWJhciA9IHRydWU7XG4gICAgICAgICAgdGhpcy5idWRnZXQgLT0gVE9PTF9DT1NUUy5yZWJhcjtcbiAgICAgICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5U2Z4KCdwbGFjZV9yZWJhcicsIHsgdm9sdW1lOiAwLjcyLCBqaXR0ZXI6IDAuMDggfSk7XG4gICAgICAgICAgdGhpcy5zcGF3blBsYWNlbWVudFNwYXJrcyhoYi54LCBoYi55LCAweDM4YmRmOCk7XG4gICAgICAgICAgdGhpcy5idXMuZW1pdCgnYWN0aW9uOnBsYWNlZCcsIHsgdG9vbDogJ3JlYmFyJywgc2xvdElkOiBzbG90LmlkIH0pO1xuICAgICAgICAgIHRoaXMuZW1pdEh1ZFN5bmMoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5U2Z4KCd3YXJuaW5nX2NoaW1lJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGhiLnR5cGUgPT09ICdpc29sYXRvcicpIHtcbiAgICAgIGNvbnN0IGlzbyA9IHRoaXMuc2ltLmlzb2xhdG9yU2xvdHMuZmluZCgocykgPT4gcy5pZCA9PT0gaGIuaWQpO1xuICAgICAgaWYgKCFpc28pIHJldHVybjtcblxuICAgICAgaWYgKHRoaXMuYWN0aXZlVG9vbCA9PT0gJ3JlbW92ZScgfHwgKHRoaXMuYWN0aXZlVG9vbCA9PT0gJ2lzb2xhdG9yJyAmJiBpc28uaW5zdGFsbGVkKSkge1xuICAgICAgICBpZiAoaXNvLmluc3RhbGxlZCkge1xuICAgICAgICAgIGlzby5pbnN0YWxsZWQgPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLmJ1ZGdldCArPSBUT09MX0NPU1RTLmlzb2xhdG9yO1xuICAgICAgICAgIHRoaXMuc291bmRDdHJsLnBsYXlTZngoJ3JlbW92ZScsIHsgdm9sdW1lOiAwLjYgfSk7XG4gICAgICAgICAgdGhpcy5lbWl0SHVkU3luYygpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlVG9vbCA9PT0gJ2lzb2xhdG9yJykge1xuICAgICAgICBpZiAodGhpcy5idWRnZXQgPj0gVE9PTF9DT1NUUy5pc29sYXRvcikge1xuICAgICAgICAgIGlzby5pbnN0YWxsZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuYnVkZ2V0IC09IFRPT0xfQ09TVFMuaXNvbGF0b3I7XG4gICAgICAgICAgdGhpcy5zb3VuZEN0cmwucGxheVNmeCgncGxhY2VfaXNvbGF0b3InLCB7IHZvbHVtZTogMC43NSwgaml0dGVyOiAwLjA2IH0pO1xuICAgICAgICAgIHRoaXMuc3Bhd25QbGFjZW1lbnRTcGFya3MoaGIueCwgaGIueSwgMHgyMmM1NWUpO1xuICAgICAgICAgIHRoaXMuYnVzLmVtaXQoJ2FjdGlvbjpwbGFjZWQnLCB7IHRvb2w6ICdpc29sYXRvcicsIHNsb3RJZDogaXNvLmlkIH0pO1xuICAgICAgICAgIHRoaXMuZW1pdEh1ZFN5bmMoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5U2Z4KCd3YXJuaW5nX2NoaW1lJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGhiLnR5cGUgPT09ICd0bWQnKSB7XG4gICAgICBpZiAodGhpcy5hY3RpdmVUb29sID09PSAncmVtb3ZlJyB8fCAodGhpcy5hY3RpdmVUb29sID09PSAndG1kJyAmJiB0aGlzLnNpbS50bWQuaW5zdGFsbGVkKSkge1xuICAgICAgICBpZiAodGhpcy5zaW0udG1kLmluc3RhbGxlZCkge1xuICAgICAgICAgIHRoaXMuc2ltLnRtZC5pbnN0YWxsZWQgPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLmJ1ZGdldCArPSBUT09MX0NPU1RTLnRtZDtcbiAgICAgICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5U2Z4KCdyZW1vdmUnLCB7IHZvbHVtZTogMC42IH0pO1xuICAgICAgICAgIHRoaXMuZW1pdEh1ZFN5bmMoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZVRvb2wgPT09ICd0bWQnKSB7XG4gICAgICAgIGlmICh0aGlzLmJ1ZGdldCA+PSBUT09MX0NPU1RTLnRtZCkge1xuICAgICAgICAgIHRoaXMuc2ltLnRtZC5pbnN0YWxsZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuYnVkZ2V0IC09IFRPT0xfQ09TVFMudG1kO1xuICAgICAgICAgIHRoaXMuc291bmRDdHJsLnBsYXlTZngoJ3BsYWNlX3RtZCcsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICAgICAgICAgIHRoaXMuc3Bhd25QbGFjZW1lbnRTcGFya3MoaGIueCwgaGIueSwgMHhmNTllMGIpO1xuICAgICAgICAgIHRoaXMuYnVzLmVtaXQoJ2FjdGlvbjpwbGFjZWQnLCB7IHRvb2w6ICd0bWQnLCBzbG90SWQ6ICd0bWRfcm9vZicgfSk7XG4gICAgICAgICAgdGhpcy5lbWl0SHVkU3luYygpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc291bmRDdHJsLnBsYXlTZngoJ3dhcm5pbmdfY2hpbWUnLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25QbGFjZW1lbnRTcGFya3MoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEwOyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gMTAgKyBNYXRoLnJhbmRvbSgpICogMC4zO1xuICAgICAgY29uc3Qgc3BkID0gNTAgKyBNYXRoLnJhbmRvbSgpICogNzU7XG4gICAgICB0aGlzLmR1c3RQYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgbGlmZTogMC4zMiArIE1hdGgucmFuZG9tKCkgKiAwLjIsXG4gICAgICAgIHNpemU6IDMgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgICBjb2xvcixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlTGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJnSW1hZ2UpIHJldHVybjtcblxuICAgIC8vIENvdmVyIGJhY2tncm91bmQgcHJvcG9ydGlvbmFsbHlcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgodyAvIDIwNDgsIGggLyAxMDI0KTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0U2NhbGUoYmdTY2FsZSk7XG5cbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gaCA+IHcgKiAxLjE7XG4gICAgY29uc3QgaXNTaG9ydCA9IGggPCA0NjA7XG5cbiAgICAvLyBSZXNlcnZlIHRvcCBIVUQgJiBib3R0b20gdG9vbGJhciBzcGFjZVxuICAgIGNvbnN0IHRvcFNhZmUgPSBpc1Nob3J0ID8gNjIgOiBpc1BvcnRyYWl0ID8gMTMwIDogNzY7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IGlzU2hvcnQgPyA3OCA6IGlzUG9ydHJhaXQgPyAxNDggOiAxMTI7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMjIwLCBoIC0gdG9wU2FmZSAtIGJvdHRvbVNhZmUpO1xuXG4gICAgLy8gQ2VudGVyIHNsaWdodGx5IGxlZnQgb24gd2lkZSBzY3JlZW5zIHRvIGdpdmUgYnJlYXRoaW5nIHJvb20gdG8gdGhlIHJpZ2h0IGRyaWZ0IHBhbmVsXG4gICAgdGhpcy53b3JsZEN4ID0gdyA+IDgyMCA/IHcgKiAwLjQ3IDogdyAqIDAuNDQ7XG4gICAgaWYgKGlzUG9ydHJhaXQpIHRoaXMud29ybGRDeCA9IHcgKiAwLjU7XG5cbiAgICBjb25zdCBzdG9yaWVzID0gdGhpcy5zaW0ubGV2ZWwuc3RvcmllcztcbiAgICAvLyBUb3RhbCBzdGFjazogc2hha2VUYWJsZSAofjc2cHgpICsgYmFzZUdhcCArIHN0b3JpZXMqc3RvcnlIICsgcm9vZlRtZCAofjcwcHgpXG4gICAgY29uc3QgbWF4U3RhY2tIID0gYXZhaWxIICogMC45MDtcbiAgICBjb25zdCByYXdTdG9yeUggPSBNYXRoLmZsb29yKChtYXhTdGFja0ggLSAxMzApIC8gTWF0aC5tYXgoMiwgc3RvcmllcykpO1xuICAgIHRoaXMuc3RvcnlIID0gTWF0aC5tYXgoNDYsIE1hdGgubWluKDg2LCByYXdTdG9yeUgpKTtcbiAgICB0aGlzLmJhc2VHYXBIID0gTWF0aC5tYXgoMjgsIE1hdGgubWluKDQ0LCBNYXRoLnJvdW5kKHRoaXMuc3RvcnlIICogMC41MikpKTtcbiAgICB0aGlzLmJ1aWxkaW5nVyA9IE1hdGgubWF4KFxuICAgICAgMjAwLFxuICAgICAgTWF0aC5taW4oMzcwLCBNYXRoLnJvdW5kKE1hdGgubWluKHcgKiAoaXNQb3J0cmFpdCA/IDAuNzIgOiAwLjQyKSwgdGhpcy5zdG9yeUggKiA0LjUpKSlcbiAgICApO1xuXG4gICAgY29uc3QgdGFibGVIID0gTWF0aC5tYXgoNTgsIE1hdGgubWluKDkyLCBNYXRoLnJvdW5kKHRoaXMuYnVpbGRpbmdXICogMC4yNCkpKTtcbiAgICB0aGlzLmJlZHJvY2tZID0gaCAtIGJvdHRvbVNhZmUgLSBNYXRoLnJvdW5kKHRhYmxlSCAqIDAuNDgpO1xuXG4gICAgY29uc3QgdGFibGVTY2FsZSA9ICh0aGlzLmJ1aWxkaW5nVyAqIDEuNzIpIC8gNzY3O1xuICAgIHRoaXMuc2hha2VUYWJsZUltZy5zZXRTY2FsZSh0YWJsZVNjYWxlKTtcbiAgfVxuXG4gIHN0ZXBEZXRlcm1pbmlzdGljKGR0U2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNpbS5zdGVwKGR0U2VjLCB0aGlzLmJ1ZGdldCk7XG4gICAgdGhpcy51cGRhdGVQYXJ0aWNsZXMoZHRTZWMpO1xuICAgIHRoaXMucmVuZGVyV29ybGQoKTtcbiAgICB0aGlzLmVtaXRIdWRTeW5jKCk7XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgZGVsdGEgLyAxMDAwKTtcbiAgICBpZiAodGhpcy5pc1RpdGxlTW9kZSkge1xuICAgICAgdGhpcy50aXRsZVN3YXlUaW1lICs9IGR0O1xuICAgICAgdGhpcy5zaW0udXBkYXRlUHJldmlld1N0cmVzcyhkdCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2ltLnN0ZXAoZHQsIHRoaXMuYnVkZ2V0KTtcbiAgICAgIGlmICh0aGlzLnNpbS5ydW5uaW5nKSB7XG4gICAgICAgIGNvbnN0IGludGVuc2l0eSA9IE1hdGgubWluKDEsIE1hdGguYWJzKHRoaXMuc2ltLmdyb3VuZEFjY2VsKSAvIE1hdGgubWF4KDAuMywgdGhpcy5zaW0ubGV2ZWwucGVha0dyb3VuZEFjY2VsKSk7XG4gICAgICAgIHRoaXMuc291bmRDdHJsLnNldFJ1bWJsZUludGVuc2l0eShpbnRlbnNpdHkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMudXBkYXRlUGFydGljbGVzKGR0KTtcbiAgICB0aGlzLnJlbmRlcldvcmxkKCk7XG4gICAgdGhpcy5lbWl0SHVkU3luYygpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQYXJ0aWNsZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmR1c3RQYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmR1c3RQYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5kdXN0UGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICAgIHAudnkgKz0gMjYwICogZHQ7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJXb3JsZCgpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMud29ybGRDeDtcbiAgICBjb25zdCBieSA9IHRoaXMuYmVkcm9ja1k7XG4gICAgY29uc3QgYncgPSB0aGlzLmJ1aWxkaW5nVztcbiAgICBjb25zdCBzaCA9IHRoaXMuc3RvcnlIO1xuICAgIGNvbnN0IHN0b3JpZXMgPSB0aGlzLnNpbS5sZXZlbC5zdG9yaWVzO1xuXG4gICAgLy8gR3JvdW5kIG1vdGlvbiAoZ2VudGxlIGRlbW8gd2F2ZSBvbiBUaXRsZSBTY3JlZW4sIHJlYWwgcXVha2UgaW4gc2ltKVxuICAgIGNvbnN0IGdyb3VuZFggPSB0aGlzLmlzVGl0bGVNb2RlXG4gICAgICA/IE1hdGguc2luKHRoaXMudGl0bGVTd2F5VGltZSAqIDIuMSkgKiAxMFxuICAgICAgOiB0aGlzLnNpbS5ncm91bmREaXNwO1xuXG4gICAgLy8gUG9zaXRpb24gc2hha2UgdGFibGVcbiAgICBjb25zdCB0YWJsZUNlbnRlclkgPSBieTtcbiAgICB0aGlzLnNoYWtlVGFibGVJbWcuc2V0UG9zaXRpb24oY3ggKyBncm91bmRYICogMC41NSwgdGFibGVDZW50ZXJZKTtcblxuICAgIC8vIFRvcCBvZiBzdGVlbCBzaGFrZS10YWJsZSBkZWNrIChmbHVzaCB3aXRoIHVwcGVyIHN0ZWVsIGRlY2sgc3VyZmFjZSlcbiAgICBjb25zdCBkZWNrWSA9IHRhYmxlQ2VudGVyWSAtIHRoaXMuc2hha2VUYWJsZUltZy5kaXNwbGF5SGVpZ2h0ICogMC4xMTtcblxuICAgIC8vIDEuIEdsb3dpbmcgU2Vpc21pYyBXYXZlIFNoYWtlLVRhYmxlIEVuZXJneSBSaWJib25zICYgQmVkcm9jayBQdWxzZVxuICAgIHRoaXMud2F2ZUdmeC5jbGVhcigpO1xuICAgIGNvbnN0IHdhdmVBbXAgPSB0aGlzLnNpbS5ydW5uaW5nXG4gICAgICA/IDkgKyBNYXRoLm1pbigxOCwgTWF0aC5hYnModGhpcy5zaW0uZ3JvdW5kQWNjZWwpICogMjApXG4gICAgICA6IHRoaXMuaXNUaXRsZU1vZGVcbiAgICAgID8gN1xuICAgICAgOiA0O1xuICAgIGNvbnN0IHdhdmVDb2xvciA9IHRoaXMuc2ltLmlzUmVzb25hbnRQdWxzZUFjdGl2ZSA/IDB4ZjU5ZTBiIDogMHgzOGJkZjg7XG4gICAgY29uc3Qgd2F2ZVcgPSBidyAqIDEuNDY7XG4gICAgY29uc3Qgd2F2ZVkgPSB0YWJsZUNlbnRlclkgKyB0aGlzLnNoYWtlVGFibGVJbWcuZGlzcGxheUhlaWdodCAqIDAuMjI7XG5cbiAgICAvLyBPdXRlciBnbG93aW5nIGF1cmEgd2F2ZSBhY3Jvc3MgYmVkcm9ja1xuICAgIHRoaXMud2F2ZUdmeC5saW5lU3R5bGUoMTAsIHdhdmVDb2xvciwgdGhpcy5zaW0ucnVubmluZyA/IDAuMzQgOiAwLjE4KTtcbiAgICB0aGlzLndhdmVHZnguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9IC13YXZlVyAvIDI7IHggPD0gd2F2ZVcgLyAyOyB4ICs9IDEwKSB7XG4gICAgICBjb25zdCBwaGFzZSA9ICh4IC8gMzIpIC0gdGhpcy5zaW0uc2Vpc21pY1dhdmVQaGFzZSAqIDIuNDtcbiAgICAgIGNvbnN0IHd5ID0gd2F2ZVkgKyBNYXRoLnNpbihwaGFzZSkgKiB3YXZlQW1wICogTWF0aC5jb3MoKHggLyAod2F2ZVcgLyAyKSkgKiAoTWF0aC5QSSAvIDIpKTtcbiAgICAgIGlmICh4ID09PSAtd2F2ZVcgLyAyKSB0aGlzLndhdmVHZngubW92ZVRvKGN4ICsgeCwgd3kpO1xuICAgICAgZWxzZSB0aGlzLndhdmVHZngubGluZVRvKGN4ICsgeCwgd3kpO1xuICAgIH1cbiAgICB0aGlzLndhdmVHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gQ3Jpc3AgYnJpZ2h0IGlubmVyIHNlaXNtaWMgd2F2ZSByaWJib25cbiAgICB0aGlzLndhdmVHZngubGluZVN0eWxlKDMsIDB4ZTBmMmZlLCB0aGlzLnNpbS5ydW5uaW5nID8gMC45NSA6IDAuNyk7XG4gICAgdGhpcy53YXZlR2Z4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSAtd2F2ZVcgLyAyOyB4IDw9IHdhdmVXIC8gMjsgeCArPSA4KSB7XG4gICAgICBjb25zdCBwaGFzZSA9ICh4IC8gMzIpIC0gdGhpcy5zaW0uc2Vpc21pY1dhdmVQaGFzZSAqIDIuNDtcbiAgICAgIGNvbnN0IHd5ID0gd2F2ZVkgKyBNYXRoLnNpbihwaGFzZSkgKiB3YXZlQW1wICogTWF0aC5jb3MoKHggLyAod2F2ZVcgLyAyKSkgKiAoTWF0aC5QSSAvIDIpKTtcbiAgICAgIGlmICh4ID09PSAtd2F2ZVcgLyAyKSB0aGlzLndhdmVHZngubW92ZVRvKGN4ICsgeCwgd3kpO1xuICAgICAgZWxzZSB0aGlzLndhdmVHZngubGluZVRvKGN4ICsgeCwgd3kpO1xuICAgIH1cbiAgICB0aGlzLndhdmVHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gR2xvd2luZyBoeWRyYXVsaWMgZGVjayBlZGdlIHN0cmlwXG4gICAgdGhpcy53YXZlR2Z4LmxpbmVTdHlsZSg0LCB3YXZlQ29sb3IsIHRoaXMuc2ltLnJ1bm5pbmcgPyAwLjg1IDogMC40NSk7XG4gICAgdGhpcy53YXZlR2Z4LmxpbmVCZXR3ZWVuKFxuICAgICAgY3ggKyBncm91bmRYICogMC41NSAtIGJ3ICogMC41NCxcbiAgICAgIGRlY2tZICsgMixcbiAgICAgIGN4ICsgZ3JvdW5kWCAqIDAuNTUgKyBidyAqIDAuNTQsXG4gICAgICBkZWNrWSArIDJcbiAgICApO1xuXG4gICAgLy8gQmFzZSBpc29sYXRvciBob3Jpem9udGFsIGRlY291cGxpbmcgb2Zmc2V0XG4gICAgY29uc3QgYmFzZVNoZWFyWCA9IHRoaXMuaXNUaXRsZU1vZGUgPyAtZ3JvdW5kWCAqIDAuMjUgOiB0aGlzLnNpbS5iYXNlRGlzcDtcbiAgICBjb25zdCBmb3VuZGF0aW9uWCA9IGN4ICsgZ3JvdW5kWCArIGJhc2VTaGVhclg7XG4gICAgY29uc3QgZm91bmRhdGlvblkgPSBkZWNrWSAtIHRoaXMuYmFzZUdhcEg7XG5cbiAgICAvLyAyLiBEcmF3IGJ1aWxkaW5nIGNvbmNyZXRlIGZyYW1lICsgYmFzZSBpc29sYXRvcnNcbiAgICB0aGlzLmJ1aWxkaW5nR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5zdHJlc3NHZnguY2xlYXIoKTtcbiAgICB0aGlzLnNsb3RHZnguY2xlYXIoKTtcbiAgICB0aGlzLmhpdGJveGVzID0gW107XG5cbiAgICAvLyBEcmF3IDMgZm91bmRhdGlvbiBwZWRlc3RhbCBwYWRzIChlaXRoZXIgY29uY3JldGUgcGVkZXN0YWxzIG9yIGluc3RhbGxlZCBSdWJiZXItTGVhZCBJc29sYXRvcnMpXG4gICAgY29uc3QgaXNvT2Zmc2V0cyA9IFstYncgKiAwLjM2LCAwLCBidyAqIDAuMzZdO1xuICAgIGNvbnN0IGlzb1NjYWxlID0gTWF0aC5taW4oMC4yNCwgKHRoaXMuYmFzZUdhcEggKiAxLjE1KSAvIDE4MCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3QgcGFkQm90dG9tWCA9IGN4ICsgZ3JvdW5kWCArIGlzb09mZnNldHNbaV07XG4gICAgICBjb25zdCBwYWRUb3BYID0gZm91bmRhdGlvblggKyBpc29PZmZzZXRzW2ldO1xuICAgICAgY29uc3QgaXNvU2xvdCA9IHRoaXMuc2ltLmlzb2xhdG9yU2xvdHNbaV07XG4gICAgICBjb25zdCBzcHIgPSB0aGlzLmlzb2xhdG9yU3ByaXRlc1tpXTtcblxuICAgICAgaWYgKGlzb1Nsb3QuaW5zdGFsbGVkKSB7XG4gICAgICAgIHNwci5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgICBzcHIuc2V0UG9zaXRpb24oKHBhZEJvdHRvbVggKyBwYWRUb3BYKSAqIDAuNSwgKGRlY2tZICsgZm91bmRhdGlvblkpICogMC41KTtcbiAgICAgICAgc3ByLnNldFNjYWxlKGlzb1NjYWxlKTtcbiAgICAgICAgLy8gU3VidGxlIHNoZWFyIHRpbHQgd2hlbiBmbGV4aW5nIHVuZGVyIHNlaXNtaWMgbW90aW9uXG4gICAgICAgIHNwci5zZXRSb3RhdGlvbihQaGFzZXIuTWF0aC5DbGFtcCgocGFkVG9wWCAtIHBhZEJvdHRvbVgpICogMC4wMTIsIC0wLjI1LCAwLjI1KSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzcHIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgIC8vIFJpZ2lkIGNvbmNyZXRlIHBpZXIgYm9sdGVkIGRpcmVjdGx5IHRvIHNoYWtlIHRhYmxlXG4gICAgICAgIHRoaXMuYnVpbGRpbmdHZnguZmlsbFN0eWxlKDB4NjQ3NDhiLCAxKTtcbiAgICAgICAgdGhpcy5idWlsZGluZ0dmeC5saW5lU3R5bGUoMiwgMHgxZTI5M2IsIDEpO1xuICAgICAgICB0aGlzLmJ1aWxkaW5nR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICB0aGlzLmJ1aWxkaW5nR2Z4Lm1vdmVUbyhwYWRCb3R0b21YIC0gMTgsIGRlY2tZKTtcbiAgICAgICAgdGhpcy5idWlsZGluZ0dmeC5saW5lVG8ocGFkQm90dG9tWCArIDE4LCBkZWNrWSk7XG4gICAgICAgIHRoaXMuYnVpbGRpbmdHZngubGluZVRvKHBhZFRvcFggKyAxNiwgZm91bmRhdGlvblkpO1xuICAgICAgICB0aGlzLmJ1aWxkaW5nR2Z4LmxpbmVUbyhwYWRUb3BYIC0gMTYsIGZvdW5kYXRpb25ZKTtcbiAgICAgICAgdGhpcy5idWlsZGluZ0dmeC5jbG9zZVBhdGgoKTtcbiAgICAgICAgdGhpcy5idWlsZGluZ0dmeC5maWxsUGF0aCgpO1xuICAgICAgICB0aGlzLmJ1aWxkaW5nR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cblxuICAgICAgLy8gUmVnaXN0ZXIgaXNvbGF0b3IgaGl0Ym94IGlmIHVubG9ja2VkXG4gICAgICBpZiAodGhpcy5zaW0ubGV2ZWwudW5sb2NrZWRUb29scy5pbmNsdWRlcygnaXNvbGF0b3InKSkge1xuICAgICAgICB0aGlzLmhpdGJveGVzLnB1c2goe1xuICAgICAgICAgIHR5cGU6ICdpc29sYXRvcicsXG4gICAgICAgICAgaWQ6IGlzb1Nsb3QuaWQsXG4gICAgICAgICAgeDogKHBhZEJvdHRvbVggKyBwYWRUb3BYKSAqIDAuNSxcbiAgICAgICAgICB5OiAoZGVja1kgKyBmb3VuZGF0aW9uWSkgKiAwLjUsXG4gICAgICAgICAgdzogNTgsXG4gICAgICAgICAgaDogTWF0aC5tYXgoNDQsIHRoaXMuYmFzZUdhcEggKyAxMCksXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEZvdW5kYXRpb24gc2xhYiBiZWFtXG4gICAgdGhpcy5idWlsZGluZ0dmeC5maWxsU3R5bGUoMHg5NGEzYjgsIDEpO1xuICAgIHRoaXMuYnVpbGRpbmdHZngubGluZVN0eWxlKDIuNSwgMHgxZTI5M2IsIDEpO1xuICAgIHRoaXMuYnVpbGRpbmdHZnguZmlsbFJvdW5kZWRSZWN0KGZvdW5kYXRpb25YIC0gYncgLyAyIC0gMTIsIGZvdW5kYXRpb25ZIC0gMTIsIGJ3ICsgMjQsIDE0LCAzKTtcbiAgICB0aGlzLmJ1aWxkaW5nR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KGZvdW5kYXRpb25YIC0gYncgLyAyIC0gMTIsIGZvdW5kYXRpb25ZIC0gMTIsIGJ3ICsgMjQsIDE0LCAzKTtcblxuICAgIC8vIDMuIERyYXcgZWFjaCBzY2hvb2wgc3RvcnkgKGJvdHRvbSB0byB0b3ApXG4gICAgY29uc3QgY29sVyA9IE1hdGgubWF4KDE4LCBNYXRoLnJvdW5kKGJ3ICogMC4wOCkpO1xuICAgIGNvbnN0IHNsYWJIID0gMTI7XG5cbiAgICBsZXQgcHJldkZsb29yWCA9IGZvdW5kYXRpb25YO1xuICAgIGxldCBwcmV2Rmxvb3JZID0gZm91bmRhdGlvblkgLSAxMjtcblxuICAgIGZvciAobGV0IHMgPSAwOyBzIDwgc3RvcmllczsgcysrKSB7XG4gICAgICBjb25zdCBkZW1vRGlzcCA9IHRoaXMuaXNUaXRsZU1vZGVcbiAgICAgICAgPyBNYXRoLnNpbih0aGlzLnRpdGxlU3dheVRpbWUgKiAyLjEgLSBzICogMC4zNSkgKiAoNiArIHMgKiA0KVxuICAgICAgICA6IHRoaXMuc2ltLnN0b3J5RGlzcFtzXTtcblxuICAgICAgY29uc3QgdG9wRmxvb3JYID0gZm91bmRhdGlvblggKyBkZW1vRGlzcDtcbiAgICAgIGNvbnN0IHRvcEZsb29yWSA9IHByZXZGbG9vclkgLSBzaDtcblxuICAgICAgLy8gQ2xhc3Nyb29tIGJhY2sgd2FsbCAod2FybSBjcmVhbSBhcmNoaXRlY3R1cmFsIGN1dGF3YXkgaW50ZXJpb3IpXG4gICAgICB0aGlzLmJ1aWxkaW5nR2Z4LmZpbGxTdHlsZSgweGY4ZjRlOCwgMC45NCk7XG4gICAgICB0aGlzLmJ1aWxkaW5nR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5idWlsZGluZ0dmeC5tb3ZlVG8ocHJldkZsb29yWCAtIGJ3IC8gMiArIGNvbFcsIHByZXZGbG9vclkpO1xuICAgICAgdGhpcy5idWlsZGluZ0dmeC5saW5lVG8ocHJldkZsb29yWCArIGJ3IC8gMiAtIGNvbFcsIHByZXZGbG9vclkpO1xuICAgICAgdGhpcy5idWlsZGluZ0dmeC5saW5lVG8odG9wRmxvb3JYICsgYncgLyAyIC0gY29sVywgdG9wRmxvb3JZICsgc2xhYkgpO1xuICAgICAgdGhpcy5idWlsZGluZ0dmeC5saW5lVG8odG9wRmxvb3JYIC0gYncgLyAyICsgY29sVywgdG9wRmxvb3JZICsgc2xhYkgpO1xuICAgICAgdGhpcy5idWlsZGluZ0dmeC5jbG9zZVBhdGgoKTtcbiAgICAgIHRoaXMuYnVpbGRpbmdHZnguZmlsbFBhdGgoKTtcblxuICAgICAgLy8gU3VidGxlIGFyY2hpdGVjdHVyYWwgaW50ZXJpb3Igd2luZG93IGdyaWQgb24gYmFjayB3YWxsXG4gICAgICB0aGlzLmJ1aWxkaW5nR2Z4LmxpbmVTdHlsZSgxLCAweGNiZDVlMSwgMC43KTtcbiAgICAgIGNvbnN0IG1pZFggPSAocHJldkZsb29yWCArIHRvcEZsb29yWCkgKiAwLjU7XG4gICAgICB0aGlzLmJ1aWxkaW5nR2Z4LnN0cm9rZVJlY3QobWlkWCAtIGJ3ICogMC4zNCwgdG9wRmxvb3JZICsgc2xhYkggKyA2LCBidyAqIDAuNjgsIHNoIC0gc2xhYkggLSAxNCk7XG5cbiAgICAgIC8vIFBvc2l0aW9uIGNsYXNzcm9vbSBpbnRlcmlvciBmdXJuaXR1cmUgc3ByaXRlXG4gICAgICBjb25zdCBjbHNTcHIgPSB0aGlzLmNsYXNzcm9vbVNwcml0ZXNbc107XG4gICAgICBpZiAoY2xzU3ByKSB7XG4gICAgICAgIGNvbnN0IGNsc1NjYWxlID0gTWF0aC5taW4oKGJ3IC0gY29sVyAqIDIuNCkgLyA1MDQsIChzaCAtIHNsYWJIIC0gNikgLyAxOTUpO1xuICAgICAgICBjbHNTcHIuc2V0UG9zaXRpb24oKHByZXZGbG9vclggKyB0b3BGbG9vclgpICogMC41LCBwcmV2Rmxvb3JZIC0gMik7XG4gICAgICAgIGNsc1Nwci5zZXRTY2FsZShjbHNTY2FsZSk7XG4gICAgICAgIGNsc1Nwci5zZXRSb3RhdGlvbihQaGFzZXIuTWF0aC5DbGFtcCgodG9wRmxvb3JYIC0gcHJldkZsb29yWCkgKiAwLjAwNCwgLTAuMDksIDAuMDkpKTtcbiAgICAgIH1cblxuICAgICAgLy8gTGVmdCAmIFJpZ2h0IENvbmNyZXRlIENvbHVtbnMgKHNoZWFyaW5nIHBhcmFsbGVsb2dyYW0pXG4gICAgICB0aGlzLmRyYXdDb25jcmV0ZUNvbHVtbihcbiAgICAgICAgcHJldkZsb29yWCAtIGJ3IC8gMiArIGNvbFcgLyAyLFxuICAgICAgICBwcmV2Rmxvb3JZLFxuICAgICAgICB0b3BGbG9vclggLSBidyAvIDIgKyBjb2xXIC8gMixcbiAgICAgICAgdG9wRmxvb3JZICsgc2xhYkgsXG4gICAgICAgIGNvbFdcbiAgICAgICk7XG4gICAgICB0aGlzLmRyYXdDb25jcmV0ZUNvbHVtbihcbiAgICAgICAgcHJldkZsb29yWCArIGJ3IC8gMiAtIGNvbFcgLyAyLFxuICAgICAgICBwcmV2Rmxvb3JZLFxuICAgICAgICB0b3BGbG9vclggKyBidyAvIDIgLSBjb2xXIC8gMixcbiAgICAgICAgdG9wRmxvb3JZICsgc2xhYkgsXG4gICAgICAgIGNvbFdcbiAgICAgICk7XG5cbiAgICAgIC8vIENlaWxpbmcgLyBGbG9vciBDb25jcmV0ZSBCZWFtIFNsYWJcbiAgICAgIHRoaXMuYnVpbGRpbmdHZnguZmlsbFN0eWxlKDB4YjZjMmNmLCAxKTtcbiAgICAgIHRoaXMuYnVpbGRpbmdHZngubGluZVN0eWxlKDIsIDB4MWUyOTNiLCAxKTtcbiAgICAgIHRoaXMuYnVpbGRpbmdHZnguZmlsbFJlY3QodG9wRmxvb3JYIC0gYncgLyAyIC0gNCwgdG9wRmxvb3JZLCBidyArIDgsIHNsYWJIKTtcbiAgICAgIHRoaXMuYnVpbGRpbmdHZnguc3Ryb2tlUmVjdCh0b3BGbG9vclggLSBidyAvIDIgLSA0LCB0b3BGbG9vclksIGJ3ICsgOCwgc2xhYkgpO1xuXG4gICAgICAvLyBTdG9yeSBTbG90czogY29sX2xlZnQsIGJlYW1fY2VudGVyLCBjb2xfcmlnaHRcbiAgICAgIGNvbnN0IHN0b3J5U2xvdHMgPSB0aGlzLnNpbS5yZWJhclNsb3RzLmZpbHRlcigoc2wpID0+IHNsLnN0b3J5ID09PSBzKTtcbiAgICAgIGZvciAoY29uc3Qgc2xvdCBvZiBzdG9yeVNsb3RzKSB7XG4gICAgICAgIGxldCBzeCA9IDA7XG4gICAgICAgIGxldCBzeSA9IDA7XG4gICAgICAgIGxldCBzdyA9IDA7XG4gICAgICAgIGxldCBzaEJveCA9IDA7XG5cbiAgICAgICAgaWYgKHNsb3Qua2luZCA9PT0gJ2NvbF9sZWZ0Jykge1xuICAgICAgICAgIHN4ID0gKHByZXZGbG9vclggKyB0b3BGbG9vclgpICogMC41IC0gYncgLyAyICsgY29sVyAvIDI7XG4gICAgICAgICAgc3kgPSAocHJldkZsb29yWSArIHRvcEZsb29yWSArIHNsYWJIKSAqIDAuNTtcbiAgICAgICAgICBzdyA9IE1hdGgubWF4KDQ0LCBjb2xXICsgMjIpO1xuICAgICAgICAgIHNoQm94ID0gTWF0aC5tYXgoNDQsIHNoIC0gc2xhYkggLSA0KTtcbiAgICAgICAgfSBlbHNlIGlmIChzbG90LmtpbmQgPT09ICdjb2xfcmlnaHQnKSB7XG4gICAgICAgICAgc3ggPSAocHJldkZsb29yWCArIHRvcEZsb29yWCkgKiAwLjUgKyBidyAvIDIgLSBjb2xXIC8gMjtcbiAgICAgICAgICBzeSA9IChwcmV2Rmxvb3JZICsgdG9wRmxvb3JZICsgc2xhYkgpICogMC41O1xuICAgICAgICAgIHN3ID0gTWF0aC5tYXgoNDQsIGNvbFcgKyAyMik7XG4gICAgICAgICAgc2hCb3ggPSBNYXRoLm1heCg0NCwgc2ggLSBzbGFiSCAtIDQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHN4ID0gdG9wRmxvb3JYO1xuICAgICAgICAgIHN5ID0gdG9wRmxvb3JZICsgc2xhYkggKiAwLjU7XG4gICAgICAgICAgc3cgPSBNYXRoLm1heCg3MiwgYncgKiAwLjQ4KTtcbiAgICAgICAgICBzaEJveCA9IE1hdGgubWF4KDM4LCBzbGFiSCArIDIyKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHRoaXMuaGl0Ym94ZXMucHVzaCh7XG4gICAgICAgICAgdHlwZTogJ3JlYmFyJyxcbiAgICAgICAgICBpZDogc2xvdC5pZCxcbiAgICAgICAgICB4OiBzeCxcbiAgICAgICAgICB5OiBzeSxcbiAgICAgICAgICB3OiBzdyxcbiAgICAgICAgICBoOiBzaEJveCxcbiAgICAgICAgfSk7XG5cbiAgICAgICAgLy8gRHJhdyBMaXZlIENvbXByZXNzaW9uIChCbHVlKSAmIFRlbnNpb24gKE9yYW5nZS9SZWQpIFN0cmVzcyBHbG93XG4gICAgICAgIHRoaXMuZHJhd1N0cmVzc092ZXJsYXkoc2xvdCwgc3gsIHN5LCBjb2xXLCBzaCAtIHNsYWJILCBidyAqIDAuNTYsIHNsYWJIKTtcblxuICAgICAgICAvLyBQb3NpdGlvbiBTdGVlbCBSZWJhciBHcmlkIFNwcml0ZSBpZiBwbGFjZWRcbiAgICAgICAgY29uc3QgcmViYXJTcHIgPSB0aGlzLnJlYmFyU3ByaXRlcy5nZXQoc2xvdC5pZCk7XG4gICAgICAgIGlmIChyZWJhclNwcikge1xuICAgICAgICAgIGlmIChzbG90Lmhhc1JlYmFyKSB7XG4gICAgICAgICAgICByZWJhclNwci5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgICAgICAgcmViYXJTcHIuc2V0UG9zaXRpb24oc3gsIHN5KTtcbiAgICAgICAgICAgIGlmIChzbG90LmtpbmQgPT09ICdiZWFtX2NlbnRlcicpIHtcbiAgICAgICAgICAgICAgcmViYXJTcHIuc2V0RGlzcGxheVNpemUoYncgKiAwLjUyLCBNYXRoLm1heCgxOCwgc2xhYkggKyA4KSk7XG4gICAgICAgICAgICAgIHJlYmFyU3ByLnNldFJvdGF0aW9uKDApO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgcmViYXJTcHIuc2V0RGlzcGxheVNpemUoTWF0aC5tYXgoMjQsIGNvbFcgKyA2KSwgc2ggLSBzbGFiSCAtIDYpO1xuICAgICAgICAgICAgICByZWJhclNwci5zZXRSb3RhdGlvbihQaGFzZXIuTWF0aC5DbGFtcCgodG9wRmxvb3JYIC0gcHJldkZsb29yWCkgKiAwLjAwOCwgLTAuMTgsIDAuMTgpKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgcmViYXJTcHIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHByZXZGbG9vclggPSB0b3BGbG9vclg7XG4gICAgICBwcmV2Rmxvb3JZID0gdG9wRmxvb3JZO1xuICAgIH1cblxuICAgIC8vIDQuIFJvb2Z0b3AgcGFyYXBldCAmIFR1bmVkIE1hc3MgRGFtcGVyIChUTUQpIHNsb3RcbiAgICBjb25zdCByb29mWCA9IHByZXZGbG9vclg7XG4gICAgY29uc3Qgcm9vZlkgPSBwcmV2Rmxvb3JZO1xuXG4gICAgLy8gU2Nob29sIHJvb2YgcGFyYXBldCB0cmltXG4gICAgdGhpcy5idWlsZGluZ0dmeC5maWxsU3R5bGUoMHgzMzQxNTUsIDEpO1xuICAgIHRoaXMuYnVpbGRpbmdHZnguZmlsbFJlY3Qocm9vZlggLSBidyAvIDIgLSA2LCByb29mWSAtIDgsIGJ3ICsgMTIsIDgpO1xuXG4gICAgLy8gVE1EIEhvdXNpbmcgJiBhbmltYXRlZCBjb3VudGVyLXN3YXlpbmcgbWFzc1xuICAgIGNvbnN0IHRtZFcgPSBNYXRoLm1pbigxMzIsIGJ3ICogMC40NCk7XG4gICAgY29uc3QgdG1kSCA9IE1hdGgucm91bmQodG1kVyAqIDAuNjUpO1xuICAgIGlmICh0aGlzLnNpbS50bWQuaW5zdGFsbGVkKSB7XG4gICAgICB0aGlzLnRtZFNwcml0ZS5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgY29uc3QgdG1kU2NhbGUgPSB0bWRXIC8gMzQwO1xuICAgICAgdGhpcy50bWRTcHJpdGUuc2V0U2NhbGUodG1kU2NhbGUpO1xuICAgICAgY29uc3QgY291bnRlclNoaWZ0ID0gdGhpcy5zaW0udG1kLmRpc3BsYWNlbWVudCAqIDAuNDI7XG4gICAgICB0aGlzLnRtZFNwcml0ZS5zZXRQb3NpdGlvbihyb29mWCArIGNvdW50ZXJTaGlmdCwgcm9vZlkgLSA2KTtcblxuICAgICAgLy8gU3VidGxlIGdsb3dpbmcgY291bnRlci1zd2F5IGFycm93IHdoZW4gYWN0aXZlXG4gICAgICBpZiAodGhpcy5zaW0ucnVubmluZyAmJiBNYXRoLmFicyhjb3VudGVyU2hpZnQpID4gMikge1xuICAgICAgICB0aGlzLnN0cmVzc0dmeC5saW5lU3R5bGUoMywgMHhmNTllMGIsIDAuOSk7XG4gICAgICAgIHRoaXMuc3RyZXNzR2Z4LmxpbmVCZXR3ZWVuKFxuICAgICAgICAgIHJvb2ZYLFxuICAgICAgICAgIHJvb2ZZIC0gdG1kSCAtIDEyLFxuICAgICAgICAgIHJvb2ZYICsgY291bnRlclNoaWZ0ICogMS40LFxuICAgICAgICAgIHJvb2ZZIC0gdG1kSCAtIDEyXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudG1kU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNpbS5sZXZlbC51bmxvY2tlZFRvb2xzLmluY2x1ZGVzKCd0bWQnKSkge1xuICAgICAgdGhpcy5oaXRib3hlcy5wdXNoKHtcbiAgICAgICAgdHlwZTogJ3RtZCcsXG4gICAgICAgIGlkOiAndG1kX3Jvb2YnLFxuICAgICAgICB4OiByb29mWCxcbiAgICAgICAgeTogcm9vZlkgLSB0bWRIICogMC41IC0gNixcbiAgICAgICAgdzogTWF0aC5tYXgoOTYsIHRtZFcgKyAxNiksXG4gICAgICAgIGg6IE1hdGgubWF4KDU4LCB0bWRIICsgMTApLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gNS4gSW50ZXJhY3RpdmUgc2xvdCBvdXRsaW5lcyBpbiBidWlsZCBtb2RlXG4gICAgaWYgKCF0aGlzLmlzVGl0bGVNb2RlICYmICF0aGlzLnNpbS5ydW5uaW5nKSB7XG4gICAgICB0aGlzLmRyYXdJbnRlcmFjdGl2ZVNsb3RzKCk7XG4gICAgfVxuXG4gICAgLy8gNi4gUGFydGljbGVzXG4gICAgdGhpcy5wYXJ0aWNsZUdmeC5jbGVhcigpO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLmR1c3RQYXJ0aWNsZXMpIHtcbiAgICAgIHRoaXMucGFydGljbGVHZnguZmlsbFN0eWxlKHAuY29sb3IsIE1hdGgubWluKDEsIHAubGlmZSAqIDIpKTtcbiAgICAgIHRoaXMucGFydGljbGVHZnguZmlsbENpcmNsZShwLngsIHAueSwgcC5zaXplKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb25jcmV0ZUNvbHVtbih4MTogbnVtYmVyLCB5MTogbnVtYmVyLCB4MjogbnVtYmVyLCB5MjogbnVtYmVyLCB3OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBodyA9IHcgLyAyO1xuICAgIHRoaXMuYnVpbGRpbmdHZnguZmlsbFN0eWxlKDB4Y2JkNWUxLCAxKTtcbiAgICB0aGlzLmJ1aWxkaW5nR2Z4LmxpbmVTdHlsZSgyLCAweDFlMjkzYiwgMSk7XG4gICAgdGhpcy5idWlsZGluZ0dmeC5iZWdpblBhdGgoKTtcbiAgICB0aGlzLmJ1aWxkaW5nR2Z4Lm1vdmVUbyh4MSAtIGh3LCB5MSk7XG4gICAgdGhpcy5idWlsZGluZ0dmeC5saW5lVG8oeDEgKyBodywgeTEpO1xuICAgIHRoaXMuYnVpbGRpbmdHZngubGluZVRvKHgyICsgaHcsIHkyKTtcbiAgICB0aGlzLmJ1aWxkaW5nR2Z4LmxpbmVUbyh4MiAtIGh3LCB5Mik7XG4gICAgdGhpcy5idWlsZGluZ0dmeC5jbG9zZVBhdGgoKTtcbiAgICB0aGlzLmJ1aWxkaW5nR2Z4LmZpbGxQYXRoKCk7XG4gICAgdGhpcy5idWlsZGluZ0dmeC5zdHJva2VQYXRoKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdHJlc3NPdmVybGF5KFxuICAgIHNsb3Q6IFJlYmFyU2xvdCxcbiAgICBzeDogbnVtYmVyLFxuICAgIHN5OiBudW1iZXIsXG4gICAgY29sVzogbnVtYmVyLFxuICAgIGNvbEg6IG51bWJlcixcbiAgICBiZWFtVzogbnVtYmVyLFxuICAgIHNsYWJIOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgdEFscGhhID0gUGhhc2VyLk1hdGguQ2xhbXAoc2xvdC50ZW5zaW9uU3RyZXNzICogMC43MiwgMCwgMC44NSk7XG4gICAgY29uc3QgY0FscGhhID0gUGhhc2VyLk1hdGguQ2xhbXAoc2xvdC5jb21wcmVzc2lvblN0cmVzcyAqIDAuNTIsIDAsIDAuNjUpO1xuXG4gICAgaWYgKHNsb3Qua2luZCA9PT0gJ2JlYW1fY2VudGVyJykge1xuICAgICAgLy8gVG9wIGVkZ2UgPSBDb21wcmVzc2lvbiAoY29vbCBibHVlKSwgQm90dG9tIGVkZ2UgPSBUZW5zaW9uICh3YXJtIG9yYW5nZS9yZWQpXG4gICAgICBpZiAoY0FscGhhID4gMC4wOCkge1xuICAgICAgICB0aGlzLnN0cmVzc0dmeC5maWxsU3R5bGUoMHgzYjgyZjYsIGNBbHBoYSk7XG4gICAgICAgIHRoaXMuc3RyZXNzR2Z4LmZpbGxSZWN0KHN4IC0gYmVhbVcgLyAyLCBzeSAtIHNsYWJIIC8gMiwgYmVhbVcsIHNsYWJIICogMC40OCk7XG4gICAgICB9XG4gICAgICBpZiAodEFscGhhID4gMC4wOCkge1xuICAgICAgICBjb25zdCB0Q29sID0gc2xvdC5oYXNSZWJhciA/IDB4MjJjNTVlIDogc2xvdC50ZW5zaW9uU3RyZXNzID4gMC42NSA/IDB4ZWY0NDQ0IDogMHhmOTczMTY7XG4gICAgICAgIHRoaXMuc3RyZXNzR2Z4LmZpbGxTdHlsZSh0Q29sLCB0QWxwaGEpO1xuICAgICAgICB0aGlzLnN0cmVzc0dmeC5maWxsUmVjdChzeCAtIGJlYW1XIC8gMiwgc3ksIGJlYW1XLCBzbGFiSCAqIDAuNTYpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTaWRlIGNvbHVtbjogaW5uZXIgZWRnZSBjb21wcmVzc2lvbiAoYmx1ZSksIG91dGVyIGVkZ2UgdGVuc2lvbiAob3JhbmdlL3JlZCBvciBncmVlbiBpZiByZWluZm9yY2VkKVxuICAgICAgY29uc3QgaXNMZWZ0ID0gc2xvdC5raW5kID09PSAnY29sX2xlZnQnO1xuICAgICAgaWYgKGNBbHBoYSA+IDAuMDgpIHtcbiAgICAgICAgdGhpcy5zdHJlc3NHZnguZmlsbFN0eWxlKDB4M2I4MmY2LCBjQWxwaGEpO1xuICAgICAgICB0aGlzLnN0cmVzc0dmeC5maWxsUmVjdChpc0xlZnQgPyBzeCA6IHN4IC0gY29sVyAqIDAuNDUsIHN5IC0gY29sSCAvIDIgKyA0LCBjb2xXICogMC40NSwgY29sSCAtIDgpO1xuICAgICAgfVxuICAgICAgaWYgKHRBbHBoYSA+IDAuMDgpIHtcbiAgICAgICAgY29uc3QgdENvbCA9IHNsb3QuaGFzUmViYXIgPyAweDIyYzU1ZSA6IHNsb3QudGVuc2lvblN0cmVzcyA+IDAuNjUgPyAweGVmNDQ0NCA6IDB4Zjk3MzE2O1xuICAgICAgICB0aGlzLnN0cmVzc0dmeC5maWxsU3R5bGUodENvbCwgdEFscGhhKTtcbiAgICAgICAgdGhpcy5zdHJlc3NHZnguZmlsbFJlY3QoaXNMZWZ0ID8gc3ggLSBjb2xXICogMC41IDogc3gsIHN5IC0gY29sSCAvIDIgKyA0LCBjb2xXICogMC41LCBjb2xIIC0gOCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSmFnZ2VkIGZyYWN0dXJlIGNyYWNrIGlmIHNuYXBwZWQhXG4gICAgaWYgKHNsb3QuY3JhY2tlZCkge1xuICAgICAgdGhpcy5zdHJlc3NHZngubGluZVN0eWxlKDMsIDB4ZWY0NDQ0LCAxKTtcbiAgICAgIHRoaXMuc3RyZXNzR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5zdHJlc3NHZngubW92ZVRvKHN4IC0gMTAsIHN5IC0gMTApO1xuICAgICAgdGhpcy5zdHJlc3NHZngubGluZVRvKHN4ICsgNCwgc3kgLSAyKTtcbiAgICAgIHRoaXMuc3RyZXNzR2Z4LmxpbmVUbyhzeCAtIDUsIHN5ICsgNik7XG4gICAgICB0aGlzLnN0cmVzc0dmeC5saW5lVG8oc3ggKyAxMCwgc3kgKyAxMik7XG4gICAgICB0aGlzLnN0cmVzc0dmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SW50ZXJhY3RpdmVTbG90cygpOiB2b2lkIHtcbiAgICBjb25zdCBwdWxzZSA9IDAuNTUgKyAwLjQ1ICogTWF0aC5zaW4odGhpcy50aW1lLm5vdyAqIDAuMDA1KTtcblxuICAgIGZvciAoY29uc3QgaGIgb2YgdGhpcy5oaXRib3hlcykge1xuICAgICAgY29uc3QgaXNIb3ZlcmVkID0gdGhpcy5ob3ZlcmVkU2xvdElkID09PSBoYi5pZDtcbiAgICAgIGNvbnN0IG1hdGNoZXNUb29sID1cbiAgICAgICAgKHRoaXMuYWN0aXZlVG9vbCA9PT0gJ3JlYmFyJyAmJiBoYi50eXBlID09PSAncmViYXInKSB8fFxuICAgICAgICAodGhpcy5hY3RpdmVUb29sID09PSAnaXNvbGF0b3InICYmIGhiLnR5cGUgPT09ICdpc29sYXRvcicpIHx8XG4gICAgICAgICh0aGlzLmFjdGl2ZVRvb2wgPT09ICd0bWQnICYmIGhiLnR5cGUgPT09ICd0bWQnKSB8fFxuICAgICAgICB0aGlzLmFjdGl2ZVRvb2wgPT09ICdyZW1vdmUnO1xuXG4gICAgICBpZiAoIW1hdGNoZXNUb29sICYmICFpc0hvdmVyZWQpIGNvbnRpbnVlO1xuXG4gICAgICBsZXQgaW5zdGFsbGVkID0gZmFsc2U7XG4gICAgICBpZiAoaGIudHlwZSA9PT0gJ3JlYmFyJykge1xuICAgICAgICBpbnN0YWxsZWQgPSBCb29sZWFuKHRoaXMuc2ltLnJlYmFyU2xvdHMuZmluZCgocykgPT4gcy5pZCA9PT0gaGIuaWQpPy5oYXNSZWJhcik7XG4gICAgICB9IGVsc2UgaWYgKGhiLnR5cGUgPT09ICdpc29sYXRvcicpIHtcbiAgICAgICAgaW5zdGFsbGVkID0gQm9vbGVhbih0aGlzLnNpbS5pc29sYXRvclNsb3RzLmZpbmQoKHMpID0+IHMuaWQgPT09IGhiLmlkKT8uaW5zdGFsbGVkKTtcbiAgICAgIH0gZWxzZSBpZiAoaGIudHlwZSA9PT0gJ3RtZCcpIHtcbiAgICAgICAgaW5zdGFsbGVkID0gdGhpcy5zaW0udG1kLmluc3RhbGxlZDtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuYWN0aXZlVG9vbCA9PT0gJ3JlbW92ZScgJiYgIWluc3RhbGxlZCkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGNvbG9yID1cbiAgICAgICAgdGhpcy5hY3RpdmVUb29sID09PSAncmVtb3ZlJ1xuICAgICAgICAgID8gMHhlZjQ0NDRcbiAgICAgICAgICA6IGluc3RhbGxlZFxuICAgICAgICAgID8gMHgyMmM1NWVcbiAgICAgICAgICA6IGhiLnR5cGUgPT09ICd0bWQnXG4gICAgICAgICAgPyAweGY1OWUwYlxuICAgICAgICAgIDogMHgzOGJkZjg7XG5cbiAgICAgIGNvbnN0IGFscGhhID0gaXNIb3ZlcmVkID8gMC45NSA6IGluc3RhbGxlZCA/IDAuNDUgOiAwLjQgKyBwdWxzZSAqIDAuMzU7XG4gICAgICBjb25zdCBkcmF3VyA9IE1hdGgubWluKGhiLncsIGhiLnR5cGUgPT09ICdyZWJhcicgPyA0MiA6IGhiLncgLSA0KTtcbiAgICAgIGNvbnN0IGRyYXdIID0gTWF0aC5taW4oaGIuaCwgaGIudHlwZSA9PT0gJ3JlYmFyJyA/IDQyIDogaGIuaCAtIDQpO1xuXG4gICAgICB0aGlzLnNsb3RHZngubGluZVN0eWxlKGlzSG92ZXJlZCA/IDMgOiAyLCBjb2xvciwgYWxwaGEpO1xuICAgICAgdGhpcy5zbG90R2Z4LnN0cm9rZVJvdW5kZWRSZWN0KGhiLnggLSBkcmF3VyAvIDIsIGhiLnkgLSBkcmF3SCAvIDIsIGRyYXdXLCBkcmF3SCwgNik7XG5cbiAgICAgIGlmIChpc0hvdmVyZWQpIHtcbiAgICAgICAgdGhpcy5zbG90R2Z4LmZpbGxTdHlsZShjb2xvciwgMC4yMik7XG4gICAgICAgIHRoaXMuc2xvdEdmeC5maWxsUm91bmRlZFJlY3QoaGIueCAtIGRyYXdXIC8gMiwgaGIueSAtIGRyYXdIIC8gMiwgZHJhd1csIGRyYXdILCA2KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBlbWl0SHVkU3luYygpOiB2b2lkIHtcbiAgICB0aGlzLmJ1cy5lbWl0KCdodWQ6c3luYycsIHtcbiAgICAgIGxldmVsSW5kZXg6IHRoaXMubGV2ZWxJbmRleCxcbiAgICAgIGxldmVsOiB0aGlzLnNpbS5sZXZlbCxcbiAgICAgIGJ1ZGdldDogdGhpcy5idWRnZXQsXG4gICAgICBhY3RpdmVUb29sOiB0aGlzLmFjdGl2ZVRvb2wsXG4gICAgICBydW5uaW5nOiB0aGlzLnNpbS5ydW5uaW5nLFxuICAgICAgZWxhcHNlZFNlYzogdGhpcy5zaW0uZWxhcHNlZFNlYyxcbiAgICAgIHN0b3J5RHJpZnRQY3Q6IFsuLi50aGlzLnNpbS5zdG9yeURyaWZ0UGN0XSxcbiAgICAgIHN0b3J5UGVha0RyaWZ0UGN0OiBbLi4udGhpcy5zaW0uc3RvcnlQZWFrRHJpZnRQY3RdLFxuICAgICAgcGVha0RyaWZ0UGN0OiB0aGlzLnNpbS5wZWFrRHJpZnRQY3QsXG4gICAgICBpbnRlZ3JpdHlQY3Q6IHRoaXMuc2ltLmludGVncml0eVBjdCxcbiAgICAgIGVmZmVjdGl2ZU5hdHVyYWxGcmVxSHo6IHRoaXMuc2ltLmVmZmVjdGl2ZU5hdHVyYWxGcmVxSHosXG4gICAgICBpc1Jlc29uYW50UHVsc2VBY3RpdmU6IHRoaXMuc2ltLmlzUmVzb25hbnRQdWxzZUFjdGl2ZSxcbiAgICAgIHNlaXNtb0hpc3Rvcnk6IHRoaXMuc2ltLnNlaXNtb0hpc3RvcnksXG4gICAgICByZWJhckNvdW50OiB0aGlzLnNpbS5yZWJhckNvdW50LFxuICAgICAgaXNvbGF0b3JDb3VudDogdGhpcy5zaW0uaXNvbGF0b3JDb3VudCxcbiAgICAgIGlzb2xhdG9yU3RpZmZuZXNzOiB0aGlzLnNpbS5pc29sYXRvclN0aWZmbmVzcyxcbiAgICAgIHRtZEluc3RhbGxlZDogdGhpcy5zaW0udG1kLmluc3RhbGxlZCxcbiAgICAgIHRtZEZyZXFIejogdGhpcy5zaW0udG1kLnR1bmVkRnJlcUh6LFxuICAgICAgaXNUaXRsZU1vZGU6IHRoaXMuaXNUaXRsZU1vZGUsXG4gICAgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBJc29sYXRvclNsb3QsXG4gIElzb2xhdG9yU3RpZmZuZXNzLFxuICBMZXZlbENvbmZpZyxcbiAgUmViYXJTbG90LFxuICBUZXN0UmVzdWx0LFxuICBUbWRTdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltQ2FsbGJhY2tzIHtcbiAgb25Db25jcmV0ZUNyYWNrPzogKHNsb3Q6IFJlYmFyU2xvdCkgPT4gdm9pZDtcbiAgb25EcmlmdFdhcm5pbmc/OiAoc3Rvcnk6IG51bWJlciwgZHJpZnRQY3Q6IG51bWJlcikgPT4gdm9pZDtcbiAgb25UZXN0RmluaXNoZWQ/OiAocmVzdWx0OiBUZXN0UmVzdWx0KSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgU3RydWN0dXJhbFNpbXVsYXRpb24ge1xuICBsZXZlbDogTGV2ZWxDb25maWc7XG4gIHJlYmFyU2xvdHM6IFJlYmFyU2xvdFtdID0gW107XG4gIGlzb2xhdG9yU2xvdHM6IElzb2xhdG9yU2xvdFtdID0gW107XG4gIHRtZDogVG1kU3RhdGUgPSB7XG4gICAgaW5zdGFsbGVkOiBmYWxzZSxcbiAgICB0dW5lZEZyZXFIejogMS44LFxuICAgIGRpc3BsYWNlbWVudDogMCxcbiAgICB2ZWxvY2l0eTogMCxcbiAgfTtcbiAgaXNvbGF0b3JTdGlmZm5lc3M6IElzb2xhdG9yU3RpZmZuZXNzID0gJ2JhbGFuY2VkJztcblxuICAvLyBTdGF0ZSBhcnJheXMgKHN0b3J5IDAuLnN0b3JpZXMtMSlcbiAgc3RvcnlEaXNwOiBudW1iZXJbXSA9IFtdO1xuICBzdG9yeVZlbDogbnVtYmVyW10gPSBbXTtcbiAgc3RvcnlEcmlmdFBjdDogbnVtYmVyW10gPSBbXTtcbiAgc3RvcnlQZWFrRHJpZnRQY3Q6IG51bWJlcltdID0gW107XG5cbiAgLy8gQmFzZSBpc29sYXRpb24gc2hlYXIgZGlzcGxhY2VtZW50IChyZWxhdGl2ZSB0byBzaGFrZSB0YWJsZSlcbiAgYmFzZURpc3AgPSAwO1xuICBiYXNlVmVsID0gMDtcblxuICAvLyBTaGFrZSB0YWJsZSBncm91bmQgc3RhdGVcbiAgZ3JvdW5kRGlzcCA9IDA7XG4gIGdyb3VuZEFjY2VsID0gMDtcbiAgc2Vpc21pY1dhdmVQaGFzZSA9IDA7XG4gIGlzUmVzb25hbnRQdWxzZUFjdGl2ZSA9IGZhbHNlO1xuICBzZWlzbW9IaXN0b3J5OiBudW1iZXJbXSA9IFtdO1xuXG4gIC8vIFJ1biBzdGF0dXNcbiAgcnVubmluZyA9IGZhbHNlO1xuICBlbGFwc2VkU2VjID0gMDtcbiAgcGVha0RyaWZ0UGN0ID0gMDtcbiAgaW50ZWdyaXR5UGN0ID0gMTAwO1xuICBwcml2YXRlIHdhcm5pbmdDb29sZG93biA9IDA7XG4gIHByaXZhdGUgcHJldmlld1RpbWUgPSAwO1xuICBwcml2YXRlIGNhbGxiYWNrczogU2ltQ2FsbGJhY2tzO1xuXG4gIGNvbnN0cnVjdG9yKGxldmVsOiBMZXZlbENvbmZpZywgY2FsbGJhY2tzOiBTaW1DYWxsYmFja3MgPSB7fSkge1xuICAgIHRoaXMubGV2ZWwgPSBsZXZlbDtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLmxvYWRMZXZlbChsZXZlbCk7XG4gIH1cblxuICBsb2FkTGV2ZWwobGV2ZWw6IExldmVsQ29uZmlnKTogdm9pZCB7XG4gICAgdGhpcy5sZXZlbCA9IGxldmVsO1xuICAgIHRoaXMucnVubmluZyA9IGZhbHNlO1xuICAgIHRoaXMuZWxhcHNlZFNlYyA9IDA7XG4gICAgdGhpcy5wZWFrRHJpZnRQY3QgPSAwO1xuICAgIHRoaXMuaW50ZWdyaXR5UGN0ID0gMTAwO1xuICAgIHRoaXMud2FybmluZ0Nvb2xkb3duID0gMDtcbiAgICB0aGlzLmdyb3VuZERpc3AgPSAwO1xuICAgIHRoaXMuZ3JvdW5kQWNjZWwgPSAwO1xuICAgIHRoaXMuYmFzZURpc3AgPSAwO1xuICAgIHRoaXMuYmFzZVZlbCA9IDA7XG4gICAgdGhpcy5pc1Jlc29uYW50UHVsc2VBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnNlaXNtb0hpc3RvcnkgPSBuZXcgQXJyYXkoNzApLmZpbGwoMCk7XG5cbiAgICB0aGlzLnN0b3J5RGlzcCA9IG5ldyBBcnJheShsZXZlbC5zdG9yaWVzKS5maWxsKDApO1xuICAgIHRoaXMuc3RvcnlWZWwgPSBuZXcgQXJyYXkobGV2ZWwuc3RvcmllcykuZmlsbCgwKTtcbiAgICB0aGlzLnN0b3J5RHJpZnRQY3QgPSBuZXcgQXJyYXkobGV2ZWwuc3RvcmllcykuZmlsbCgwKTtcbiAgICB0aGlzLnN0b3J5UGVha0RyaWZ0UGN0ID0gbmV3IEFycmF5KGxldmVsLnN0b3JpZXMpLmZpbGwoMCk7XG5cbiAgICB0aGlzLnJlYmFyU2xvdHMgPSBbXTtcbiAgICBmb3IgKGxldCBzID0gMDsgcyA8IGxldmVsLnN0b3JpZXM7IHMrKykge1xuICAgICAgdGhpcy5yZWJhclNsb3RzLnB1c2goXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogYHMke3N9X2NvbF9sZWZ0YCxcbiAgICAgICAgICBzdG9yeTogcyxcbiAgICAgICAgICBraW5kOiAnY29sX2xlZnQnLFxuICAgICAgICAgIGhhc1JlYmFyOiBmYWxzZSxcbiAgICAgICAgICB0ZW5zaW9uU3RyZXNzOiAwLFxuICAgICAgICAgIGNvbXByZXNzaW9uU3RyZXNzOiAwLFxuICAgICAgICAgIGNyYWNrZWQ6IGZhbHNlLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6IGBzJHtzfV9iZWFtX2NlbnRlcmAsXG4gICAgICAgICAgc3Rvcnk6IHMsXG4gICAgICAgICAga2luZDogJ2JlYW1fY2VudGVyJyxcbiAgICAgICAgICBoYXNSZWJhcjogZmFsc2UsXG4gICAgICAgICAgdGVuc2lvblN0cmVzczogMCxcbiAgICAgICAgICBjb21wcmVzc2lvblN0cmVzczogMCxcbiAgICAgICAgICBjcmFja2VkOiBmYWxzZSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiBgcyR7c31fY29sX3JpZ2h0YCxcbiAgICAgICAgICBzdG9yeTogcyxcbiAgICAgICAgICBraW5kOiAnY29sX3JpZ2h0JyxcbiAgICAgICAgICBoYXNSZWJhcjogZmFsc2UsXG4gICAgICAgICAgdGVuc2lvblN0cmVzczogMCxcbiAgICAgICAgICBjb21wcmVzc2lvblN0cmVzczogMCxcbiAgICAgICAgICBjcmFja2VkOiBmYWxzZSxcbiAgICAgICAgfVxuICAgICAgKTtcbiAgICB9XG5cbiAgICB0aGlzLmlzb2xhdG9yU2xvdHMgPSBbXG4gICAgICB7IGlkOiAnaXNvXzAnLCBpbmRleDogMCwgaW5zdGFsbGVkOiBmYWxzZSB9LFxuICAgICAgeyBpZDogJ2lzb18xJywgaW5kZXg6IDEsIGluc3RhbGxlZDogZmFsc2UgfSxcbiAgICAgIHsgaWQ6ICdpc29fMicsIGluZGV4OiAyLCBpbnN0YWxsZWQ6IGZhbHNlIH0sXG4gICAgXTtcblxuICAgIHRoaXMudG1kID0ge1xuICAgICAgaW5zdGFsbGVkOiBmYWxzZSxcbiAgICAgIHR1bmVkRnJlcUh6OiBNYXRoLnJvdW5kKChsZXZlbC5idWlsZGluZ05hdHVyYWxGcmVxSHogKyAwLjQpICogMTApIC8gMTAsXG4gICAgICBkaXNwbGFjZW1lbnQ6IDAsXG4gICAgICB2ZWxvY2l0eTogMCxcbiAgICB9O1xuICAgIHRoaXMuaXNvbGF0b3JTdGlmZm5lc3MgPSAnYmFsYW5jZWQnO1xuICAgIHRoaXMudXBkYXRlUHJldmlld1N0cmVzcygwKTtcbiAgfVxuXG4gIGdldCBpc29sYXRvckNvdW50KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuaXNvbGF0b3JTbG90cy5maWx0ZXIoKHMpID0+IHMuaW5zdGFsbGVkKS5sZW5ndGg7XG4gIH1cblxuICBnZXQgcmViYXJDb3VudCgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnJlYmFyU2xvdHMuZmlsdGVyKChzKSA9PiBzLmhhc1JlYmFyKS5sZW5ndGg7XG4gIH1cblxuICBnZXQgZWZmZWN0aXZlTmF0dXJhbEZyZXFIeigpOiBudW1iZXIge1xuICAgIC8vIEJhc2UgaXNvbGF0b3JzIGxlbmd0aGVuIHBlcmlvZCAobG93ZXIgbmF0dXJhbCBmcmVxdWVuY3kgc2xpZ2h0bHkpLCByZWJhciBzdGlmZmVucyBzbGlnaHRseVxuICAgIGNvbnN0IGlzb0ZhY3RvciA9IHRoaXMuaXNvbGF0b3JDb3VudCA9PT0gM1xuICAgICAgPyB0aGlzLmlzb2xhdG9yU3RpZmZuZXNzID09PSAnc29mdCdcbiAgICAgICAgPyAwLjg2XG4gICAgICAgIDogdGhpcy5pc29sYXRvclN0aWZmbmVzcyA9PT0gJ2JhbGFuY2VkJ1xuICAgICAgICA/IDAuOTJcbiAgICAgICAgOiAwLjk2XG4gICAgICA6IDEuMDtcbiAgICBjb25zdCByZWJhclJhdGlvID0gdGhpcy5yZWJhckNvdW50IC8gTWF0aC5tYXgoMSwgdGhpcy5yZWJhclNsb3RzLmxlbmd0aCk7XG4gICAgY29uc3QgZiA9IHRoaXMubGV2ZWwuYnVpbGRpbmdOYXR1cmFsRnJlcUh6ICogaXNvRmFjdG9yICogKDAuOTcgKyByZWJhclJhdGlvICogMC4wNik7XG4gICAgcmV0dXJuIE1hdGgucm91bmQoZiAqIDEwKSAvIDEwO1xuICB9XG5cbiAgc3RhcnRUZXN0KCk6IHZvaWQge1xuICAgIHRoaXMucnVubmluZyA9IHRydWU7XG4gICAgdGhpcy5lbGFwc2VkU2VjID0gMDtcbiAgICB0aGlzLnBlYWtEcmlmdFBjdCA9IDA7XG4gICAgdGhpcy5pbnRlZ3JpdHlQY3QgPSAxMDA7XG4gICAgdGhpcy53YXJuaW5nQ29vbGRvd24gPSAwO1xuICAgIHRoaXMuZ3JvdW5kRGlzcCA9IDA7XG4gICAgdGhpcy5ncm91bmRBY2NlbCA9IDA7XG4gICAgdGhpcy5iYXNlRGlzcCA9IDA7XG4gICAgdGhpcy5iYXNlVmVsID0gMDtcbiAgICB0aGlzLnRtZC5kaXNwbGFjZW1lbnQgPSAwO1xuICAgIHRoaXMudG1kLnZlbG9jaXR5ID0gMDtcbiAgICB0aGlzLmlzUmVzb25hbnRQdWxzZUFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuc2Vpc21vSGlzdG9yeSA9IG5ldyBBcnJheSg3MCkuZmlsbCgwKTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5sZXZlbC5zdG9yaWVzOyBpKyspIHtcbiAgICAgIHRoaXMuc3RvcnlEaXNwW2ldID0gMDtcbiAgICAgIHRoaXMuc3RvcnlWZWxbaV0gPSAwO1xuICAgICAgdGhpcy5zdG9yeURyaWZ0UGN0W2ldID0gMDtcbiAgICAgIHRoaXMuc3RvcnlQZWFrRHJpZnRQY3RbaV0gPSAwO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IHNsb3Qgb2YgdGhpcy5yZWJhclNsb3RzKSB7XG4gICAgICBzbG90LmNyYWNrZWQgPSBmYWxzZTtcbiAgICAgIHNsb3QudGVuc2lvblN0cmVzcyA9IDA7XG4gICAgICBzbG90LmNvbXByZXNzaW9uU3RyZXNzID0gMDtcbiAgICB9XG4gIH1cblxuICBzdG9wVGVzdCgpOiB2b2lkIHtcbiAgICB0aGlzLnJ1bm5pbmcgPSBmYWxzZTtcbiAgICB0aGlzLmdyb3VuZERpc3AgPSAwO1xuICAgIHRoaXMuZ3JvdW5kQWNjZWwgPSAwO1xuICAgIHRoaXMuYmFzZURpc3AgPSAwO1xuICAgIHRoaXMuYmFzZVZlbCA9IDA7XG4gICAgdGhpcy50bWQuZGlzcGxhY2VtZW50ID0gMDtcbiAgICB0aGlzLnRtZC52ZWxvY2l0eSA9IDA7XG4gICAgdGhpcy5pc1Jlc29uYW50UHVsc2VBY3RpdmUgPSBmYWxzZTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMubGV2ZWwuc3RvcmllczsgaSsrKSB7XG4gICAgICB0aGlzLnN0b3J5RGlzcFtpXSA9IDA7XG4gICAgICB0aGlzLnN0b3J5VmVsW2ldID0gMDtcbiAgICAgIHRoaXMuc3RvcnlEcmlmdFBjdFtpXSA9IDA7XG4gICAgfVxuICAgIGZvciAoY29uc3Qgc2xvdCBvZiB0aGlzLnJlYmFyU2xvdHMpIHtcbiAgICAgIHNsb3QuY3JhY2tlZCA9IGZhbHNlO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZVByZXZpZXdTdHJlc3MoMCk7XG4gIH1cblxuICB1cGRhdGVQcmV2aWV3U3RyZXNzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnByZXZpZXdUaW1lICs9IGR0O1xuICAgIHRoaXMuc2Vpc21pY1dhdmVQaGFzZSArPSBkdCAqIDEuNDtcbiAgICBjb25zdCBwdWxzZSA9IDAuNTUgKyAwLjQ1ICogTWF0aC5zaW4odGhpcy5wcmV2aWV3VGltZSAqIDIuNCk7XG4gICAgY29uc3QgbiA9IHRoaXMubGV2ZWwuc3RvcmllcztcbiAgICBmb3IgKGNvbnN0IHNsb3Qgb2YgdGhpcy5yZWJhclNsb3RzKSB7XG4gICAgICBjb25zdCBoZWlnaHRGYWN0b3IgPSAobiAtIHNsb3Quc3RvcnkpIC8gbjsgLy8gYm90dG9tIHN0b3JpZXMgY2FycnkgaGlnaGVyIHNoZWFyL3RlbnNpb25cbiAgICAgIGNvbnN0IGJhc2VUZW5zaW9uID0gKDAuMzUgKyBoZWlnaHRGYWN0b3IgKiAwLjYyKSAqIHB1bHNlO1xuICAgICAgY29uc3QgYmFzZUNvbXAgPSAoMC4zMiArIGhlaWdodEZhY3RvciAqIDAuNSkgKiAoMS4xIC0gcHVsc2UgKiAwLjMpO1xuICAgICAgaWYgKHNsb3Qua2luZCA9PT0gJ2JlYW1fY2VudGVyJykge1xuICAgICAgICBzbG90LnRlbnNpb25TdHJlc3MgPSBzbG90Lmhhc1JlYmFyID8gYmFzZVRlbnNpb24gKiAwLjMyIDogYmFzZVRlbnNpb24gKiAwLjg1O1xuICAgICAgICBzbG90LmNvbXByZXNzaW9uU3RyZXNzID0gYmFzZUNvbXAgKiAwLjc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzbG90LnRlbnNpb25TdHJlc3MgPSBzbG90Lmhhc1JlYmFyID8gYmFzZVRlbnNpb24gKiAwLjMgOiBiYXNlVGVuc2lvbjtcbiAgICAgICAgc2xvdC5jb21wcmVzc2lvblN0cmVzcyA9IGJhc2VDb21wO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHN0ZXAoZHRTZWM6IG51bWJlciwgYnVkZ2V0TGVmdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnJ1bm5pbmcpIHtcbiAgICAgIHRoaXMudXBkYXRlUHJldmlld1N0cmVzcyhkdFNlYyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gU3ViLXN0ZXAgcGh5c2ljcyBhdCA8PSAxLzEyMHMgZm9yIHJvY2stc29saWQgbnVtZXJpY2FsIHN0YWJpbGl0eVxuICAgIGNvbnN0IHN1YlN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKGR0U2VjIC8gKDEgLyAxMjApKSk7XG4gICAgY29uc3QgaCA9IGR0U2VjIC8gc3ViU3RlcHM7XG5cbiAgICBmb3IgKGxldCBzdGVwID0gMDsgc3RlcCA8IHN1YlN0ZXBzOyBzdGVwKyspIHtcbiAgICAgIHRoaXMuaW50ZWdyYXRlU3RlcChoKTtcbiAgICB9XG5cbiAgICAvLyBQdXNoIHNlaXNtb2dyYXBoIHNhbXBsZVxuICAgIHRoaXMuc2Vpc21vSGlzdG9yeS5wdXNoKHRoaXMuZ3JvdW5kQWNjZWwpO1xuICAgIGlmICh0aGlzLnNlaXNtb0hpc3RvcnkubGVuZ3RoID4gNzApIHtcbiAgICAgIHRoaXMuc2Vpc21vSGlzdG9yeS5zaGlmdCgpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLndhcm5pbmdDb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMud2FybmluZ0Nvb2xkb3duIC09IGR0U2VjO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmVsYXBzZWRTZWMgPj0gdGhpcy5sZXZlbC5xdWFrZUR1cmF0aW9uU2VjKSB7XG4gICAgICB0aGlzLnJ1bm5pbmcgPSBmYWxzZTtcbiAgICAgIGNvbnN0IHJlc3VsdCA9IHRoaXMuZXZhbHVhdGVSZXN1bHQoYnVkZ2V0TGVmdCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblRlc3RGaW5pc2hlZD8uKHJlc3VsdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBpbnRlZ3JhdGVTdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWRTZWMgKz0gZHQ7XG4gICAgY29uc3QgdCA9IHRoaXMuZWxhcHNlZFNlYztcbiAgICBjb25zdCBkdXIgPSB0aGlzLmxldmVsLnF1YWtlRHVyYXRpb25TZWM7XG4gICAgY29uc3QgbHZsID0gdGhpcy5sZXZlbDtcblxuICAgIC8vIFNtb290aCBlbnZlbG9wZTogcmFtcCB1cCwgc3VzdGFpbiwgdGFwZXIgZG93blxuICAgIGNvbnN0IGVudlVwID0gTWF0aC5taW4oMSwgdCAvIDEuMSk7XG4gICAgY29uc3QgZW52RG93biA9IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIChkdXIgLSB0KSAvIDEuNCkpO1xuICAgIGNvbnN0IGVudmVsb3BlID0gZW52VXAgKiBlbnZEb3duO1xuXG4gICAgLy8gUmVzb25hbnQgdHJlbW9yIHB1bHNlIGNlbnRlcmVkIGFyb3VuZCByZXNvbmFudFB1bHNlVGltZVNlY1xuICAgIGNvbnN0IHB1bHNlRGVsdGEgPSB0IC0gbHZsLnJlc29uYW50UHVsc2VUaW1lU2VjO1xuICAgIGNvbnN0IHB1bHNlRW52ID0gTWF0aC5leHAoLShwdWxzZURlbHRhICogcHVsc2VEZWx0YSkgLyAyLjYpO1xuICAgIHRoaXMuaXNSZXNvbmFudFB1bHNlQWN0aXZlID0gcHVsc2VFbnYgPiAwLjM4O1xuXG4gICAgY29uc3Qgd01haW4gPSAyICogTWF0aC5QSSAqIGx2bC5kb21pbmFudEZyZXFIejtcbiAgICBjb25zdCB3UmVzID0gMiAqIE1hdGguUEkgKiBsdmwucmVzb25hbnRQdWxzZUZyZXFIejtcbiAgICBjb25zdCB3SGlnaCA9IDIgKiBNYXRoLlBJICogKGx2bC5kb21pbmFudEZyZXFIeiAqIDEuOTUpO1xuXG4gICAgY29uc3Qgd2F2ZSA9XG4gICAgICBNYXRoLnNpbih3TWFpbiAqIHQpICogMC41NiArXG4gICAgICBNYXRoLnNpbih3UmVzICogdCArIDAuNCkgKiAoMC40NSArIDAuNzIgKiBwdWxzZUVudikgK1xuICAgICAgTWF0aC5zaW4od0hpZ2ggKiB0ICsgMS4xKSAqIDAuMjQ7XG5cbiAgICB0aGlzLmdyb3VuZEFjY2VsID0gd2F2ZSAqIGx2bC5wZWFrR3JvdW5kQWNjZWwgKiBlbnZlbG9wZTtcbiAgICB0aGlzLmdyb3VuZERpc3AgPSB0aGlzLmdyb3VuZEFjY2VsICogMzg7IC8vIHZpc3VhbCBzaGFrZS10YWJsZSBkaXNwbGFjZW1lbnQgaW4gcHhcbiAgICB0aGlzLnNlaXNtaWNXYXZlUGhhc2UgKz0gZHQgKiAoNC4yICsgcHVsc2VFbnYgKiAzLjgpO1xuXG4gICAgLy8gQmFzZSBJc29sYXRvciBEZWNvdXBsaW5nIEZhY3RvclxuICAgIGNvbnN0IGlzb0luc3RhbGxlZCA9IHRoaXMuaXNvbGF0b3JDb3VudDtcbiAgICBjb25zdCBpc29Db3ZlcmFnZSA9IGlzb0luc3RhbGxlZCAvIDM7XG4gICAgbGV0IGlzb1JlZHVjdGlvbiA9IDEuMDtcbiAgICBsZXQgaXNvU3RpZmZLID0gMjYwO1xuICAgIGxldCBpc29EYW1wQyA9IDE4O1xuICAgIGlmIChpc29Db3ZlcmFnZSA+IDApIHtcbiAgICAgIGNvbnN0IHN0aWZmbmVzc01vZCA9XG4gICAgICAgIHRoaXMuaXNvbGF0b3JTdGlmZm5lc3MgPT09ICdzb2Z0J1xuICAgICAgICAgID8gMC40OFxuICAgICAgICAgIDogdGhpcy5pc29sYXRvclN0aWZmbmVzcyA9PT0gJ2JhbGFuY2VkJ1xuICAgICAgICAgID8gMC41NFxuICAgICAgICAgIDogMC43MjtcbiAgICAgIGlzb1JlZHVjdGlvbiA9IDEgLSBpc29Db3ZlcmFnZSAqICgxIC0gc3RpZmZuZXNzTW9kKTtcbiAgICAgIGlzb1N0aWZmSyA9XG4gICAgICAgIHRoaXMuaXNvbGF0b3JTdGlmZm5lc3MgPT09ICdzb2Z0J1xuICAgICAgICAgID8gMzRcbiAgICAgICAgICA6IHRoaXMuaXNvbGF0b3JTdGlmZm5lc3MgPT09ICdiYWxhbmNlZCdcbiAgICAgICAgICA/IDUyXG4gICAgICAgICAgOiA5MDtcbiAgICAgIGlzb0RhbXBDID1cbiAgICAgICAgdGhpcy5pc29sYXRvclN0aWZmbmVzcyA9PT0gJ3NvZnQnXG4gICAgICAgICAgPyAxMVxuICAgICAgICAgIDogdGhpcy5pc29sYXRvclN0aWZmbmVzcyA9PT0gJ2JhbGFuY2VkJ1xuICAgICAgICAgID8gMTRcbiAgICAgICAgICA6IDE3O1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSB2aXN1YWwgYmFzZSBpc29sYXRvciBzaGVhciBkaXNwbGFjZW1lbnRcbiAgICBjb25zdCBiYXNlRm9yY2UgPVxuICAgICAgLXRoaXMuZ3JvdW5kQWNjZWwgKiAyNjAgKiBpc29Db3ZlcmFnZSAtIGlzb1N0aWZmSyAqIHRoaXMuYmFzZURpc3AgLSBpc29EYW1wQyAqIHRoaXMuYmFzZVZlbDtcbiAgICB0aGlzLmJhc2VWZWwgKz0gYmFzZUZvcmNlICogZHQ7XG4gICAgdGhpcy5iYXNlRGlzcCArPSB0aGlzLmJhc2VWZWwgKiBkdDtcbiAgICB0aGlzLmJhc2VEaXNwID0gTWF0aC5tYXgoLTM2LCBNYXRoLm1pbigzNiwgdGhpcy5iYXNlRGlzcCkpO1xuXG4gICAgY29uc3QgZWZmZWN0aXZlR3JvdW5kQWNjZWwgPSB0aGlzLmdyb3VuZEFjY2VsICogaXNvUmVkdWN0aW9uO1xuXG4gICAgLy8gTXVsdGktc3RvcnkgY291cGxlZCBzaGVhciBidWlsZGluZ1xuICAgIGNvbnN0IG4gPSBsdmwuc3RvcmllcztcbiAgICBjb25zdCBiYXNlT21lZ2EgPSAyICogTWF0aC5QSSAqIGx2bC5idWlsZGluZ05hdHVyYWxGcmVxSHo7XG4gICAgY29uc3Qgc3RvcnlTdGlmZm5lc3NCYXNlID0gYmFzZU9tZWdhICogYmFzZU9tZWdhICogKDAuNjUgKyBuICogMC4xNCk7XG5cbiAgICAvLyBDb21wdXRlIFRNRCBjb3VudGVyLWZvcmNlIG9uIHRvcCBzdG9yeSBpZiBpbnN0YWxsZWRcbiAgICBsZXQgdG1kUmVhY3Rpb25PblJvb2YgPSAwO1xuICAgIGxldCB0bWRHbG9iYWxEYW1waW5nQm9vc3QgPSAxLjA7XG4gICAgaWYgKHRoaXMudG1kLmluc3RhbGxlZCkge1xuICAgICAgY29uc3QgdG9wSWR4ID0gbiAtIDE7XG4gICAgICBjb25zdCB0YXJnZXRGcmVxID0gdGhpcy5lZmZlY3RpdmVOYXR1cmFsRnJlcUh6O1xuICAgICAgY29uc3QgZnJlcUVycm9yID0gTWF0aC5hYnModGhpcy50bWQudHVuZWRGcmVxSHogLSB0YXJnZXRGcmVxKTtcbiAgICAgIC8vIFR1bmluZyBlZmZlY3RpdmVuZXNzIHBlYWtzIHNoYXJwbHkgd2hlbiBtYXRjaGVkIHdpdGhpbiAwLjI1IEh6XG4gICAgICBjb25zdCB0dW5lUXVhbGl0eSA9IE1hdGgubWF4KDAuMTUsIE1hdGguZXhwKC0oZnJlcUVycm9yICogZnJlcUVycm9yKSAvIDAuMTQpKTtcbiAgICAgIHRtZEdsb2JhbERhbXBpbmdCb29zdCA9IDEuMCArIDAuOTUgKiB0dW5lUXVhbGl0eTtcblxuICAgICAgY29uc3Qgd1RtZCA9IDIgKiBNYXRoLlBJICogdGhpcy50bWQudHVuZWRGcmVxSHo7XG4gICAgICBjb25zdCBrVG1kID0gd1RtZCAqIHdUbWQ7XG4gICAgICBjb25zdCBjVG1kID0gMiAqIDAuMTQgKiB3VG1kO1xuXG4gICAgICBjb25zdCByZWxEaXNwID0gdGhpcy50bWQuZGlzcGxhY2VtZW50O1xuICAgICAgY29uc3QgcmVsVmVsID0gdGhpcy50bWQudmVsb2NpdHk7XG4gICAgICBjb25zdCByb29mRHJpdmUgPSAtdGhpcy5zdG9yeVZlbFt0b3BJZHhdICogMy4yIC0gZWZmZWN0aXZlR3JvdW5kQWNjZWwgKiA5MDtcbiAgICAgIGNvbnN0IHRtZEFjYyA9IHJvb2ZEcml2ZSAtIGtUbWQgKiByZWxEaXNwIC0gY1RtZCAqIHJlbFZlbDtcbiAgICAgIHRoaXMudG1kLnZlbG9jaXR5ICs9IHRtZEFjYyAqIGR0O1xuICAgICAgdGhpcy50bWQuZGlzcGxhY2VtZW50ICs9IHRoaXMudG1kLnZlbG9jaXR5ICogZHQ7XG4gICAgICB0aGlzLnRtZC5kaXNwbGFjZW1lbnQgPSBNYXRoLm1heCgtNTIsIE1hdGgubWluKDUyLCB0aGlzLnRtZC5kaXNwbGFjZW1lbnQpKTtcblxuICAgICAgdG1kUmVhY3Rpb25PblJvb2YgPVxuICAgICAgICAoa1RtZCAqIHRoaXMudG1kLmRpc3BsYWNlbWVudCArIGNUbWQgKiB0aGlzLnRtZC52ZWxvY2l0eSkgKiAwLjMyICogdHVuZVF1YWxpdHkgLVxuICAgICAgICB0aGlzLnN0b3J5VmVsW3RvcElkeF0gKiAoMTIuMCAqIHR1bmVRdWFsaXR5KTtcbiAgICB9XG5cbiAgICBjb25zdCBuZXdBY2MgPSBuZXcgQXJyYXk8bnVtYmVyPihuKS5maWxsKDApO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBuOyBpKyspIHtcbiAgICAgIGNvbnN0IHNsb3RzID0gdGhpcy5yZWJhclNsb3RzLmZpbHRlcigocykgPT4gcy5zdG9yeSA9PT0gaSk7XG4gICAgICBjb25zdCByZWJhckhlcmUgPSBzbG90cy5maWx0ZXIoKHMpID0+IHMuaGFzUmViYXIpLmxlbmd0aDtcbiAgICAgIGNvbnN0IGNyYWNrZWRIZXJlID0gc2xvdHMuZmlsdGVyKChzKSA9PiBzLmNyYWNrZWQpLmxlbmd0aDtcblxuICAgICAgLy8gU3RpZmZuZXNzICYgZGFtcGluZyBwZXIgc3RvcnlcbiAgICAgIGNvbnN0IHN0aWZmTXVsdCA9ICgxLjAgKyByZWJhckhlcmUgKiAwLjE2KSAqIE1hdGgubWF4KDAuMzYsIDEuMCAtIGNyYWNrZWRIZXJlICogMC4yNik7XG4gICAgICBjb25zdCBrQmVsb3cgPSBzdG9yeVN0aWZmbmVzc0Jhc2UgKiBzdGlmZk11bHQgKiAoMSArIChuIC0gaSkgKiAwLjE0KTtcbiAgICAgIGNvbnN0IGNCZWxvdyA9IDIgKiAoMC4wNTUgKyByZWJhckhlcmUgKiAwLjAxOCkgKiB0bWRHbG9iYWxEYW1waW5nQm9vc3QgKiBNYXRoLnNxcnQoa0JlbG93KTtcblxuICAgICAgY29uc3QgdUJlbG93ID0gaSA9PT0gMCA/IDAgOiB0aGlzLnN0b3J5RGlzcFtpIC0gMV07XG4gICAgICBjb25zdCB2QmVsb3cgPSBpID09PSAwID8gMCA6IHRoaXMuc3RvcnlWZWxbaSAtIDFdO1xuXG4gICAgICBsZXQgZm9yY2UgPSAta0JlbG93ICogKHRoaXMuc3RvcnlEaXNwW2ldIC0gdUJlbG93KSAtIGNCZWxvdyAqICh0aGlzLnN0b3J5VmVsW2ldIC0gdkJlbG93KTtcblxuICAgICAgaWYgKGkgPCBuIC0gMSkge1xuICAgICAgICBjb25zdCBzbG90c0Fib3ZlID0gdGhpcy5yZWJhclNsb3RzLmZpbHRlcigocykgPT4gcy5zdG9yeSA9PT0gaSArIDEpO1xuICAgICAgICBjb25zdCByZWJhckFib3ZlID0gc2xvdHNBYm92ZS5maWx0ZXIoKHMpID0+IHMuaGFzUmViYXIpLmxlbmd0aDtcbiAgICAgICAgY29uc3QgY3JhY2tlZEFib3ZlID0gc2xvdHNBYm92ZS5maWx0ZXIoKHMpID0+IHMuY3JhY2tlZCkubGVuZ3RoO1xuICAgICAgICBjb25zdCBzdGlmZkFib3ZlID0gKDEuMCArIHJlYmFyQWJvdmUgKiAwLjE2KSAqIE1hdGgubWF4KDAuMzYsIDEuMCAtIGNyYWNrZWRBYm92ZSAqIDAuMjYpO1xuICAgICAgICBjb25zdCBrQWJvdmUgPSBzdG9yeVN0aWZmbmVzc0Jhc2UgKiBzdGlmZkFib3ZlICogKDEgKyAobiAtIChpICsgMSkpICogMC4xNCk7XG4gICAgICAgIGNvbnN0IGNBYm92ZSA9IDIgKiAoMC4wNTUgKyByZWJhckFib3ZlICogMC4wMTgpICogdG1kR2xvYmFsRGFtcGluZ0Jvb3N0ICogTWF0aC5zcXJ0KGtBYm92ZSk7XG5cbiAgICAgICAgZm9yY2UgKz1cbiAgICAgICAgICBrQWJvdmUgKiAodGhpcy5zdG9yeURpc3BbaSArIDFdIC0gdGhpcy5zdG9yeURpc3BbaV0pICtcbiAgICAgICAgICBjQWJvdmUgKiAodGhpcy5zdG9yeVZlbFtpICsgMV0gLSB0aGlzLnN0b3J5VmVsW2ldKTtcbiAgICAgIH1cblxuICAgICAgLy8gR3JvdW5kIGluZXJ0aWFsIGZvcmNpbmcgKC1tICogYWcpLCBhbXBsaWZpZWQgZHVyaW5nIHJlc29uYW50IHB1bHNlIHdoZW4gVE1EIGlzIGFic2VudFxuICAgICAgY29uc3QgcmVzQW1wID0gdGhpcy5pc1Jlc29uYW50UHVsc2VBY3RpdmUgJiYgIXRoaXMudG1kLmluc3RhbGxlZCAmJiBsdmwuaWQgPj0gMyA/IDEuNDIgOiAxLjA7XG4gICAgICBjb25zdCBoZWlnaHRCb29zdCA9IDEgKyAoaSAvIE1hdGgubWF4KDEsIG4pKSAqIDAuMTg7XG4gICAgICBmb3JjZSArPSAtZWZmZWN0aXZlR3JvdW5kQWNjZWwgKiAzODAwICogaGVpZ2h0Qm9vc3QgKiByZXNBbXA7XG5cbiAgICAgIGlmIChpID09PSBuIC0gMSAmJiB0aGlzLnRtZC5pbnN0YWxsZWQpIHtcbiAgICAgICAgZm9yY2UgKz0gdG1kUmVhY3Rpb25PblJvb2Y7XG4gICAgICB9XG5cbiAgICAgIG5ld0FjY1tpXSA9IGZvcmNlO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbjsgaSsrKSB7XG4gICAgICB0aGlzLnN0b3J5VmVsW2ldICs9IG5ld0FjY1tpXSAqIGR0O1xuICAgICAgdGhpcy5zdG9yeURpc3BbaV0gKz0gdGhpcy5zdG9yeVZlbFtpXSAqIGR0O1xuICAgICAgdGhpcy5zdG9yeURpc3BbaV0gPSBNYXRoLm1heCgtNzYsIE1hdGgubWluKDc2LCB0aGlzLnN0b3J5RGlzcFtpXSkpO1xuICAgIH1cblxuICAgIC8vIENvbXB1dGUgaW50ZXItc3RvcnkgZHJpZnQgJSBhbmQgbGl2ZSB0ZW5zaW9uL2NvbXByZXNzaW9uIHN0cmVzcyBwZXIgc2xvdFxuICAgIGNvbnN0IHN0b3J5SGVpZ2h0UHggPSA5MjtcbiAgICBsZXQgY3JhY2tlZENvdW50ID0gMDtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbjsgaSsrKSB7XG4gICAgICBjb25zdCBwcmV2RGlzcCA9IGkgPT09IDAgPyAwIDogdGhpcy5zdG9yeURpc3BbaSAtIDFdO1xuICAgICAgY29uc3QgcmVsU2hlYXIgPSB0aGlzLnN0b3J5RGlzcFtpXSAtIHByZXZEaXNwO1xuICAgICAgLy8gU2NhbGUgdG8gcmVhbGlzdGljIGVuZ2luZWVyaW5nIGRyaWZ0ICUgKDAlIC0gNC4wJSlcbiAgICAgIGNvbnN0IGRyaWZ0UGN0ID0gTWF0aC5hYnMocmVsU2hlYXIgLyBzdG9yeUhlaWdodFB4KSAqIDEwLjU7XG4gICAgICB0aGlzLnN0b3J5RHJpZnRQY3RbaV0gPSBkcmlmdFBjdDtcbiAgICAgIGlmIChkcmlmdFBjdCA+IHRoaXMuc3RvcnlQZWFrRHJpZnRQY3RbaV0pIHtcbiAgICAgICAgdGhpcy5zdG9yeVBlYWtEcmlmdFBjdFtpXSA9IGRyaWZ0UGN0O1xuICAgICAgfVxuICAgICAgaWYgKGRyaWZ0UGN0ID4gdGhpcy5wZWFrRHJpZnRQY3QpIHtcbiAgICAgICAgdGhpcy5wZWFrRHJpZnRQY3QgPSBkcmlmdFBjdDtcbiAgICAgIH1cblxuICAgICAgaWYgKGRyaWZ0UGN0ID4gbHZsLmNvZGVEcmlmdExpbWl0UGN0ICYmIHRoaXMud2FybmluZ0Nvb2xkb3duIDw9IDApIHtcbiAgICAgICAgdGhpcy53YXJuaW5nQ29vbGRvd24gPSAxLjE7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uRHJpZnRXYXJuaW5nPy4oaSwgZHJpZnRQY3QpO1xuICAgICAgfVxuXG4gICAgICAvLyBEaXN0cmlidXRlIHRlbnNpb24gJiBjb21wcmVzc2lvbiBiYXNlZCBvbiBzd2F5IGRpcmVjdGlvblxuICAgICAgY29uc3Qgc2xvdHMgPSB0aGlzLnJlYmFyU2xvdHMuZmlsdGVyKChzKSA9PiBzLnN0b3J5ID09PSBpKTtcbiAgICAgIGNvbnN0IHNoZWFyTm9ybSA9IGRyaWZ0UGN0IC8gbHZsLmNvZGVEcmlmdExpbWl0UGN0OyAvLyAxLjAgYXQgY29kZSBsaW1pdFxuXG4gICAgICBmb3IgKGNvbnN0IHNsb3Qgb2Ygc2xvdHMpIHtcbiAgICAgICAgY29uc3QgYmVuZGluZ0ZhY3RvciA9IHNsb3Qua2luZCA9PT0gJ2JlYW1fY2VudGVyJyA/IDAuODUgOiAxLjA4O1xuICAgICAgICBsZXQgdGVuc2lvbiA9IDA7XG4gICAgICAgIGxldCBjb21wID0gMDtcbiAgICAgICAgaWYgKHNsb3Qua2luZCA9PT0gJ2NvbF9sZWZ0Jykge1xuICAgICAgICAgIHRlbnNpb24gPSByZWxTaGVhciA+PSAwID8gc2hlYXJOb3JtICogYmVuZGluZ0ZhY3RvciA6IHNoZWFyTm9ybSAqIDAuNDU7XG4gICAgICAgICAgY29tcCA9IHJlbFNoZWFyIDwgMCA/IHNoZWFyTm9ybSAqIGJlbmRpbmdGYWN0b3IgOiBzaGVhck5vcm0gKiAwLjU1O1xuICAgICAgICB9IGVsc2UgaWYgKHNsb3Qua2luZCA9PT0gJ2NvbF9yaWdodCcpIHtcbiAgICAgICAgICB0ZW5zaW9uID0gcmVsU2hlYXIgPD0gMCA/IHNoZWFyTm9ybSAqIGJlbmRpbmdGYWN0b3IgOiBzaGVhck5vcm0gKiAwLjQ1O1xuICAgICAgICAgIGNvbXAgPSByZWxTaGVhciA+IDAgPyBzaGVhck5vcm0gKiBiZW5kaW5nRmFjdG9yIDogc2hlYXJOb3JtICogMC41NTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0ZW5zaW9uID0gc2hlYXJOb3JtICogYmVuZGluZ0ZhY3RvcjtcbiAgICAgICAgICBjb21wID0gc2hlYXJOb3JtICogMC42NTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGNhcGFjaXR5ID0gc2xvdC5oYXNSZWJhciA/IDIuNiA6IDAuNjg7XG4gICAgICAgIHNsb3QudGVuc2lvblN0cmVzcyA9IHRlbnNpb24gLyAoc2xvdC5oYXNSZWJhciA/IDEuODUgOiAxLjApO1xuICAgICAgICBzbG90LmNvbXByZXNzaW9uU3RyZXNzID0gY29tcDtcblxuICAgICAgICBpZiAoIXNsb3QuY3JhY2tlZCAmJiB0ZW5zaW9uID4gY2FwYWNpdHkpIHtcbiAgICAgICAgICBzbG90LmNyYWNrZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29uY3JldGVDcmFjaz8uKHNsb3QpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChzbG90LmNyYWNrZWQpIGNyYWNrZWRDb3VudCsrO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuaW50ZWdyaXR5UGN0ID0gTWF0aC5tYXgoXG4gICAgICAxMCxcbiAgICAgIE1hdGgucm91bmQoMTAwIC0gKGNyYWNrZWRDb3VudCAvIE1hdGgubWF4KDEsIHRoaXMucmViYXJTbG90cy5sZW5ndGgpKSAqIDg1KVxuICAgICk7XG4gIH1cblxuICBldmFsdWF0ZVJlc3VsdChidWRnZXRMZWZ0OiBudW1iZXIpOiBUZXN0UmVzdWx0IHtcbiAgICBjb25zdCBjcmFja2VkQ291bnQgPSB0aGlzLnJlYmFyU2xvdHMuZmlsdGVyKChzKSA9PiBzLmNyYWNrZWQpLmxlbmd0aDtcbiAgICBjb25zdCB3aXRoaW5Db2RlID0gdGhpcy5wZWFrRHJpZnRQY3QgPD0gdGhpcy5sZXZlbC5jb2RlRHJpZnRMaW1pdFBjdDtcbiAgICBjb25zdCBzdHJ1Y3R1cmFsbHlTb3VuZCA9IGNyYWNrZWRDb3VudCA9PT0gMCAmJiB0aGlzLmludGVncml0eVBjdCA+PSA4MDtcbiAgICBjb25zdCBwYXNzZWQgPSB3aXRoaW5Db2RlICYmIHN0cnVjdHVyYWxseVNvdW5kO1xuXG4gICAgbGV0IHN0YXJzID0gMDtcbiAgICBpZiAocGFzc2VkKSB7XG4gICAgICBzdGFycyA9IDE7XG4gICAgICBpZiAodGhpcy5wZWFrRHJpZnRQY3QgPD0gdGhpcy5sZXZlbC5jb2RlRHJpZnRMaW1pdFBjdCAqIDAuODIpIHN0YXJzID0gMjtcbiAgICAgIGlmICh0aGlzLnBlYWtEcmlmdFBjdCA8PSB0aGlzLmxldmVsLmNvZGVEcmlmdExpbWl0UGN0ICogMC43MCB8fCBidWRnZXRMZWZ0ID49IDYwKSB7XG4gICAgICAgIHN0YXJzID0gTWF0aC5taW4oMywgc3RhcnMgKyAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBsZXQgcmVhc29uID0gJyc7XG4gICAgbGV0IGxlc3NvbiA9ICcnO1xuICAgIGlmIChwYXNzZWQpIHtcbiAgICAgIHJlYXNvbiA9IGBBbGwgJHt0aGlzLmxldmVsLnN0b3JpZXN9IHNjaG9vbCBzdG9yaWVzIHN0YXllZCBzYWZlbHkgaW5zaWRlIHRoZSAke3RoaXMubGV2ZWwuY29kZURyaWZ0TGltaXRQY3QudG9GaXhlZCgxKX0lIGJ1aWxkaW5nIGNvZGUgZHJpZnQgbGltaXQgd2l0aCB6ZXJvIGNvbmNyZXRlIGZyYWN0dXJlcyFgO1xuICAgICAgaWYgKHRoaXMubGV2ZWwuaWQgPT09IDEpIHtcbiAgICAgICAgbGVzc29uID1cbiAgICAgICAgICAnUmVhbC1Xb3JsZCBXaW46IFN0ZWVsIHJlYmFyIGdyaWRzIGNhcnJpZWQgdGhlIHB1bGxpbmcgdGVuc2lvbiBmb3JjZXMgc28gdGhlIGNvbmNyZXRlIGNvbHVtbnMgZmxleGVkIHNhZmVseSB3aXRob3V0IHNuYXBwaW5nISc7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMubGV2ZWwuaWQgPT09IDIpIHtcbiAgICAgICAgbGVzc29uID1cbiAgICAgICAgICAnUmVhbC1Xb3JsZCBXaW46IFlvdXIgUnViYmVyLUxlYWQgQmFzZSBJc29sYXRvcnMgZGVjb3VwbGVkIHRoZSBzY2hvb2wgZnJvbSB0aGUgc2hha2luZyBiZWRyb2NrLCBzbGFzaGluZyBzaWRld2F5cyBmb3JjZSBvbiBldmVyeSBjbGFzc3Jvb20hJztcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5sZXZlbC5pZCA9PT0gMykge1xuICAgICAgICBsZXNzb24gPVxuICAgICAgICAgICdSZWFsLVdvcmxkIFdpbjogTWF0Y2hpbmcgeW91ciBSb29mIFR1bmVkIE1hc3MgRGFtcGVyIHRvIHRoZSB0b3dlclx1MjAxOXMgbmF0dXJhbCBmcmVxdWVuY3kgY2FuY2VsbGVkIHRoZSBkYW5nZXJvdXMgcmVzb25hbnQgcHVsc2UhJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGxlc3NvbiA9XG4gICAgICAgICAgJ01hc3RlciBTZWlzbWljIEVuZ2luZWVyISBDb21iaW5pbmcgUmViYXIsIEJhc2UgSXNvbGF0aW9uLCBhbmQgYSBUdW5lZCBNYXNzIERhbXBlciBrZXB0IGEgNS1zdG9yeSBzY2hvb2wgc2FmZSB0aHJvdWdoIGEgTWFnbml0dWRlIDguMCBNZWdhdGhydXN0ISc7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChjcmFja2VkQ291bnQgPiAwKSB7XG4gICAgICByZWFzb24gPSBgJHtjcmFja2VkQ291bnR9IHVucmVpbmZvcmNlZCBjb25jcmV0ZSBzZWN0aW9uJHtjcmFja2VkQ291bnQgPiAxID8gJ3MnIDogJyd9IHNuYXBwZWQgdW5kZXIgdGVuc2lvbiEgUGVhayBkcmlmdCByZWFjaGVkICR7dGhpcy5wZWFrRHJpZnRQY3QudG9GaXhlZCgyKX0lIChsaW1pdCAke3RoaXMubGV2ZWwuY29kZURyaWZ0TGltaXRQY3QudG9GaXhlZCgxKX0lKS5gO1xuICAgICAgbGVzc29uID1cbiAgICAgICAgJ0VuZ2luZWVyaW5nIFRpcDogRW1iZWQgU3RlZWwgUmViYXIgR3JpZHMgaW4gdGhlIGdsb3dpbmcgb3JhbmdlIHRlbnNpb24gem9uZXMgKGVzcGVjaWFsbHkgb24gdGhlIGxvd2VyIHN0b3JpZXMpIHNvIGNvbmNyZXRlIGNhbm5vdCBzbmFwIHdoZW4gYmVudC4nO1xuICAgIH0gZWxzZSB7XG4gICAgICByZWFzb24gPSBgQnVpbGRpbmcgc3dheWVkIHBhc3QgdGhlIHNhZmV0eSBjb2RlISBQZWFrIGRyaWZ0IHJlYWNoZWQgJHt0aGlzLnBlYWtEcmlmdFBjdC50b0ZpeGVkKDIpfSUgdnMuIHRoZSAke3RoaXMubGV2ZWwuY29kZURyaWZ0TGltaXRQY3QudG9GaXhlZCgxKX0lIGNvZGUgbGltaXQuYDtcbiAgICAgIGlmICh0aGlzLmxldmVsLmlkID49IDIgJiYgdGhpcy5pc29sYXRvckNvdW50IDwgMykge1xuICAgICAgICBsZXNzb24gPVxuICAgICAgICAgICdFbmdpbmVlcmluZyBUaXA6IEluc3RhbGwgUnViYmVyLUxlYWQgQmFzZSBJc29sYXRvcnMgb24gYWxsIDMgZm91bmRhdGlvbiBwYWRzIHRvIGFic29yYiBncm91bmQgc2hvY2sgYmVmb3JlIGl0IGVudGVycyB0aGUgY2xhc3Nyb29tcyEnO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmxldmVsLmlkID49IDMgJiYgIXRoaXMudG1kLmluc3RhbGxlZCkge1xuICAgICAgICBsZXNzb24gPVxuICAgICAgICAgICdFbmdpbmVlcmluZyBUaXA6IEFkZCBhIFJvb2YgVHVuZWQgTWFzcyBEYW1wZXIgKFRNRCkgYW5kIHR1bmUgaXRzIEh6IHNsaWRlciB0byBtYXRjaCB0aGUgQnVpbGRpbmcgTmF0dXJhbCBGcmVxdWVuY3khJztcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5sZXZlbC5pZCA+PSAzICYmIE1hdGguYWJzKHRoaXMudG1kLnR1bmVkRnJlcUh6IC0gdGhpcy5lZmZlY3RpdmVOYXR1cmFsRnJlcUh6KSA+IDAuMykge1xuICAgICAgICBsZXNzb24gPSBgRW5naW5lZXJpbmcgVGlwOiBZb3VyIFJvb2YgRGFtcGVyIGlzIHR1bmVkIHRvICR7dGhpcy50bWQudHVuZWRGcmVxSHoudG9GaXhlZCgxKX0gSHosIGJ1dCB0aGUgYnVpbGRpbmcgc3dheXMgYXQgJHt0aGlzLmVmZmVjdGl2ZU5hdHVyYWxGcmVxSHoudG9GaXhlZCgxKX0gSHouIE1hdGNoIHRoZW0gY2xvc2VseSB0byBjYW5jZWwgcmVzb25hbmNlIWA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBsZXNzb24gPVxuICAgICAgICAgICdFbmdpbmVlcmluZyBUaXA6IFRyeSBTb2Z0IG9yIEJhbGFuY2VkIEJhc2UgSXNvbGF0b3JzIGFuZCByZWluZm9yY2UgdGhlIGxvd2VyIGNvbHVtbnMgd2l0aCBTdGVlbCBSZWJhciBHcmlkcyB0byBjdXQgaW50ZXItc3RvcnkgZHJpZnQuJztcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4ge1xuICAgICAgcGFzc2VkLFxuICAgICAgc3RhcnMsXG4gICAgICBwZWFrRHJpZnRQY3Q6IE1hdGgucm91bmQodGhpcy5wZWFrRHJpZnRQY3QgKiAxMDApIC8gMTAwLFxuICAgICAgY29kZUxpbWl0UGN0OiB0aGlzLmxldmVsLmNvZGVEcmlmdExpbWl0UGN0LFxuICAgICAgaW50ZWdyaXR5UGN0OiB0aGlzLmludGVncml0eVBjdCxcbiAgICAgIGJ1ZGdldExlZnQsXG4gICAgICBjcmFja2VkQ291bnQsXG4gICAgICByZWFzb24sXG4gICAgICBsZXNzb24sXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBDT05DRVBUUywgTEVWRUxTLCBUT09MX0NPU1RTLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4uL2RhdGEvbGV2ZWxzJztcbmltcG9ydCB7XG4gIENvbmNlcHRJZCxcbiAgSXNvbGF0b3JTdGlmZm5lc3MsXG4gIExldmVsQ29uZmlnLFxuICBTYXZlUHJvZ3Jlc3MsXG4gIFRlc3RSZXN1bHQsXG4gIFRvb2xUeXBlLFxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuLi9hdWRpbyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgSHVkU3luY1BheWxvYWQge1xuICBsZXZlbEluZGV4OiBudW1iZXI7XG4gIGxldmVsOiBMZXZlbENvbmZpZztcbiAgYnVkZ2V0OiBudW1iZXI7XG4gIGFjdGl2ZVRvb2w6IFRvb2xUeXBlO1xuICBydW5uaW5nOiBib29sZWFuO1xuICBlbGFwc2VkU2VjOiBudW1iZXI7XG4gIHN0b3J5RHJpZnRQY3Q6IG51bWJlcltdO1xuICBzdG9yeVBlYWtEcmlmdFBjdDogbnVtYmVyW107XG4gIHBlYWtEcmlmdFBjdDogbnVtYmVyO1xuICBpbnRlZ3JpdHlQY3Q6IG51bWJlcjtcbiAgZWZmZWN0aXZlTmF0dXJhbEZyZXFIejogbnVtYmVyO1xuICBpc1Jlc29uYW50UHVsc2VBY3RpdmU6IGJvb2xlYW47XG4gIHNlaXNtb0hpc3Rvcnk6IG51bWJlcltdO1xuICByZWJhckNvdW50OiBudW1iZXI7XG4gIGlzb2xhdG9yQ291bnQ6IG51bWJlcjtcbiAgaXNvbGF0b3JTdGlmZm5lc3M6IElzb2xhdG9yU3RpZmZuZXNzO1xuICB0bWRJbnN0YWxsZWQ6IGJvb2xlYW47XG4gIHRtZEZyZXFIejogbnVtYmVyO1xuICBpc1RpdGxlTW9kZTogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGJ1czogRXZlbnRFbWl0dGVyO1xuICBwcml2YXRlIHNvdW5kQ3RybDogU291bmRDb250cm9sbGVyO1xuICBwcml2YXRlIHByb2dyZXNzOiBTYXZlUHJvZ3Jlc3M7XG4gIHByaXZhdGUgbGFzdFBheWxvYWQ6IEh1ZFN5bmNQYXlsb2FkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMDtcbiAgcHJpdmF0ZSB0dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGNvbmNlcHRRdWV1ZTogQ29uY2VwdElkW10gPSBbXTtcbiAgcHJpdmF0ZSBpc0dsb3NzYXJ5TW9kZSA9IGZhbHNlO1xuXG4gIC8vIERPTSByZWZzXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgdG9wSHVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcC1odWQnKSE7XG4gIHByaXZhdGUgbWlkSHVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21pZC1odWQnKSE7XG4gIHByaXZhdGUgYm90dG9tRG9jayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib3R0b20tZG9jaycpITtcblxuICBwcml2YXRlIGh1ZExldmVsTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxldmVsLWxhYmVsJykhO1xuICBwcml2YXRlIGh1ZExldmVsTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwtbmFtZScpITtcbiAgcHJpdmF0ZSBodWRCdWRnZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJ1ZGdldCcpITtcbiAgcHJpdmF0ZSBodWRDb2RlTGltaXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvZGUtbGltaXQnKSE7XG4gIHByaXZhdGUgaHVkVGltZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWVyJykhO1xuICBwcml2YXRlIGh1ZEJsZGdGcmVxID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1ibGRnLWZyZXEnKSE7XG4gIHByaXZhdGUgaHVkUHVsc2VGcmVxID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1wdWxzZS1mcmVxJykhO1xuICBwcml2YXRlIGRyaWZ0Um93cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkcmlmdC1yb3dzJykhO1xuICBwcml2YXRlIHNlaXNtb0NhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZWlzbW8tY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgc2Vpc21vQ3R4ID0gdGhpcy5zZWlzbW9DYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcblxuICBwcml2YXRlIHR1bmluZ1N0cmlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1bmluZy1zdHJpcCcpITtcbiAgcHJpdmF0ZSBidG5RdWFrZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcXVha2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR2xvc3NhcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0dXRCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFubmVyJykhO1xuICBwcml2YXRlIHR1dFN0ZXBMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtc3RlcC1sYWJlbCcpITtcbiAgcHJpdmF0ZSB0dXRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC10ZXh0JykhO1xuICBwcml2YXRlIHR1dE5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRTa2lwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1za2lwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjb25jZXB0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBjb25jZXB0VGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGFnJykhO1xuICBwcml2YXRlIGNvbmNlcHRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRpdGxlJykhO1xuICBwcml2YXRlIGNvbmNlcHREaWFncmFtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtZGlhZ3JhbScpITtcbiAgcHJpdmF0ZSBjb25jZXB0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJvZHknKSE7XG4gIHByaXZhdGUgY29uY2VwdFRpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRpcCcpITtcbiAgcHJpdmF0ZSBjb25jZXB0Q2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGdsb3NzYXJ5VGFicyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS10YWJzJykhO1xuXG4gIHByaXZhdGUgcmVzdWx0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LW1vZGFsJykhO1xuICBwcml2YXRlIHJlc3VsdFRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtdGFnJykhO1xuICBwcml2YXRlIHJlc3VsdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC10aXRsZScpITtcbiAgcHJpdmF0ZSByZXN1bHRTdGFycyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtc3RhcnMnKSE7XG4gIHByaXZhdGUgcmVzdWx0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtYm9keScpITtcbiAgcHJpdmF0ZSByZXNEcmlmdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtZHJpZnQnKSE7XG4gIHByaXZhdGUgcmVzSW50ZWdyaXR5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1pbnRlZ3JpdHknKSE7XG4gIHByaXZhdGUgcmVzQnVkZ2V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1idWRnZXQnKSE7XG4gIHByaXZhdGUgcmVzdWx0TGVzc29uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1sZXNzb24nKSE7XG4gIHByaXZhdGUgcmVzdWx0UmV0cnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXJldHJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVzdWx0TmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdG9vbEJ1dHRvbnM6IFJlY29yZDxUb29sVHlwZSwgSFRNTEJ1dHRvbkVsZW1lbnQ+ID0ge1xuICAgIHJlYmFyOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbC1yZWJhcicpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIGlzb2xhdG9yOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbC1pc29sYXRvcicpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIHRtZDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2wtdG1kJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgcmVtb3ZlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbC1yZW1vdmUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgfTtcblxuICBwcml2YXRlIHJlbmRlcmVkU3RvcnlDb3VudCA9IC0xO1xuICBwcml2YXRlIGxhc3RUdW5pbmdLZXkgPSAnJztcblxuICBjb25zdHJ1Y3RvcihidXM6IEV2ZW50RW1pdHRlciwgc291bmRDdHJsOiBTb3VuZENvbnRyb2xsZXIsIHByb2dyZXNzOiBTYXZlUHJvZ3Jlc3MpIHtcbiAgICB0aGlzLmJ1cyA9IGJ1cztcbiAgICB0aGlzLnNvdW5kQ3RybCA9IHNvdW5kQ3RybDtcbiAgICB0aGlzLnByb2dyZXNzID0gcHJvZ3Jlc3M7XG5cbiAgICB0aGlzLmJpbmREb21FdmVudHMoKTtcbiAgICB0aGlzLmJpbmRCdXNFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmREb21FdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmRDdHJsLnVubG9ja0FuZFBsYXlCZ20oKTtcbiAgICAgIHRoaXMuc291bmRDdHJsLnBsYXlTZngoJ3VpX2NsaWNrJywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gICAgICB0aGlzLnN0YXJ0RnJvbVRpdGxlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kQ3RybC50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkdsb3NzYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZEN0cmwucGxheVNmeCgndWlfY2xpY2snLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCdjb21wcmVzc2lvbl90ZW5zaW9uJyk7XG4gICAgfSk7XG5cbiAgICAoT2JqZWN0LmtleXModGhpcy50b29sQnV0dG9ucykgYXMgVG9vbFR5cGVbXSkuZm9yRWFjaCgodG9vbCkgPT4ge1xuICAgICAgdGhpcy50b29sQnV0dG9uc1t0b29sXS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgndWk6c2VsZWN0VG9vbCcsIHRvb2wpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blF1YWtlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxBY3RpdmUgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDMpIHtcbiAgICAgICAgdGhpcy5maW5pc2hUdXRvcmlhbCgpO1xuICAgICAgfVxuICAgICAgdGhpcy5idXMuZW1pdCgndWk6dG9nZ2xlUXVha2UnKTtcbiAgICB9KTtcblxuICAgIHRoaXMudHV0TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmRDdHJsLnBsYXlTZngoJ3VpX2NsaWNrJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPCBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwKys7XG4gICAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZmluaXNoVHV0b3JpYWwoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMudHV0U2tpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmRDdHJsLnBsYXlTZngoJ3VpX2NsaWNrJywgeyB2b2x1bWU6IDAuNCB9KTtcbiAgICAgIHRoaXMuZmluaXNoVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuY29uY2VwdENsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZEN0cmwucGxheVNmeCgndWlfY2xpY2snLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICAgIHRoaXMuY2xvc2VDb25jZXB0TW9kYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVzdWx0UmV0cnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5U2Z4KCd1aV9jbGljaycsIHsgdm9sdW1lOiAwLjUgfSk7XG4gICAgICB0aGlzLnJlc3VsdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zZXRNb2RhbE9wZW4oZmFsc2UpO1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6cmV0cnlMZXZlbCcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZXN1bHROZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZEN0cmwucGxheVNmeCgndWlfY2xpY2snLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICAgIHRoaXMucmVzdWx0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNldE1vZGFsT3BlbihmYWxzZSk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCd1aTpuZXh0TGV2ZWwnKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEJ1c0V2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmJ1cy5vbignaHVkOnN5bmMnLCAocGF5bG9hZDogSHVkU3luY1BheWxvYWQpID0+IHtcbiAgICAgIHRoaXMubGFzdFBheWxvYWQgPSBwYXlsb2FkO1xuICAgICAgdGhpcy5yZW5kZXJIdWQocGF5bG9hZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ1cy5vbignbGV2ZWw6ZW50ZXJlZCcsIChsZXZlbEluZGV4OiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGx2bCA9IExFVkVMU1tsZXZlbEluZGV4XTtcbiAgICAgIGlmICghbHZsKSByZXR1cm47XG4gICAgICBpZiAobGV2ZWxJbmRleCA9PT0gMCkge1xuICAgICAgICAvLyBTdGFydCBMZXZlbCAxIGltbWVkaWF0ZWx5IGludG8gbGl2ZSBjdXRhd2F5IGdhbWVwbGF5IHdpdGggdGhlIG5vbi1ibG9ja2luZyBpbnRlcmFjdGl2ZSB0dXRvcmlhbCFcbiAgICAgICAgaWYgKCF0aGlzLnByb2dyZXNzLnR1dG9yaWFsRG9uZSkge1xuICAgICAgICAgIHRoaXMuc3RhcnRUdXRvcmlhbCgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHVuc2VlbiA9IGx2bC5pbnRyb0NvbmNlcHRzLmZpbHRlcigoaWQpID0+ICF0aGlzLnByb2dyZXNzLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhpZCkpO1xuICAgICAgaWYgKHVuc2Vlbi5sZW5ndGggPiAwKSB7XG4gICAgICAgIHRoaXMuY29uY2VwdFF1ZXVlLnB1c2goLi4udW5zZWVuKTtcbiAgICAgICAgdGhpcy5zaG93TmV4dENvbmNlcHQoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYnVzLm9uKCdhY3Rpb246cGxhY2VkJywgKGluZm86IHsgdG9vbDogVG9vbFR5cGUgfSkgPT4ge1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxBY3RpdmUgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDEgJiYgaW5mby50b29sID09PSAncmViYXInKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMjtcbiAgICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idXMub24oJ3Rlc3Q6ZmluaXNoZWQnLCAocmVzdWx0OiBUZXN0UmVzdWx0KSA9PiB7XG4gICAgICB0aGlzLnNob3dSZXN1bHRNb2RhbChyZXN1bHQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRNb2RhbE9wZW4ob3BlbjogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1yb290Jyk7XG4gICAgaWYgKHVpUm9vdCkge1xuICAgICAgdWlSb290LnN0eWxlLnZpc2liaWxpdHkgPSBvcGVuID8gJ2hpZGRlbicgOiAndmlzaWJsZSc7XG4gICAgfVxuICB9XG5cbiAgc3RhcnRGcm9tVGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy50b3BIdWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5taWRIdWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5ib3R0b21Eb2NrLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2V0TW9kYWxPcGVuKGZhbHNlKTtcbiAgICB0aGlzLmJ1cy5lbWl0KCd1aTpzdGFydEdhbWUnKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUljb24oKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gdGhpcy5zb3VuZEN0cmwuaXNNdXRlZCgpID8gJ1NGWCBPRkYnIDogJ1NGWCBPTic7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0VHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgIHRoaXMudHV0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgY29uc3QgaXRlbSA9IFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwXTtcbiAgICBpZiAoIWl0ZW0pIHtcbiAgICAgIHRoaXMuZmluaXNoVHV0b3JpYWwoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy50dXRTdGVwTGFiZWwudGV4dENvbnRlbnQgPSBpdGVtLnN0ZXA7XG4gICAgdGhpcy50dXRUZXh0LnRleHRDb250ZW50ID0gaXRlbS50ZXh0O1xuICAgIHRoaXMudHV0TmV4dC50ZXh0Q29udGVudCA9IGl0ZW0uYWN0aW9uO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5wcm9ncmVzcy50dXRvcmlhbERvbmUgPSB0cnVlO1xuICAgIHRoaXMudHV0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuYnVzLmVtaXQoJ3Byb2dyZXNzOnNhdmUnKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd05leHRDb25jZXB0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmNvbmNlcHRRdWV1ZS5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuc2V0TW9kYWxPcGVuKGZhbHNlKTtcbiAgICAgIGlmICh0aGlzLmxhc3RQYXlsb2FkPy5sZXZlbEluZGV4ID09PSAwICYmICF0aGlzLnByb2dyZXNzLnR1dG9yaWFsRG9uZSkge1xuICAgICAgICB0aGlzLnN0YXJ0VHV0b3JpYWwoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgaWQgPSB0aGlzLmNvbmNlcHRRdWV1ZS5zaGlmdCgpITtcbiAgICBpZiAoIXRoaXMucHJvZ3Jlc3Muc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGlkKSkge1xuICAgICAgdGhpcy5wcm9ncmVzcy5zZWVuQ29uY2VwdHMucHVzaChpZCk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdwcm9ncmVzczpzYXZlJyk7XG4gICAgfVxuICAgIHRoaXMuaXNHbG9zc2FyeU1vZGUgPSBmYWxzZTtcbiAgICB0aGlzLmdsb3NzYXJ5VGFicy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlbmRlckNvbmNlcHQoaWQpO1xuICAgIHRoaXMuc2V0TW9kYWxPcGVuKHRydWUpO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuR2xvc3NhcnkoaW5pdGlhbElkOiBDb25jZXB0SWQpOiB2b2lkIHtcbiAgICB0aGlzLmlzR2xvc3NhcnlNb2RlID0gdHJ1ZTtcbiAgICB0aGlzLmdsb3NzYXJ5VGFicy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmdsb3NzYXJ5VGFicy5pbm5lckhUTUwgPSAnJztcblxuICAgIGNvbnN0IGFsbElkcyA9IE9iamVjdC5rZXlzKENPTkNFUFRTKSBhcyBDb25jZXB0SWRbXTtcbiAgICBmb3IgKGNvbnN0IGlkIG9mIGFsbElkcykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ3R1bmUtY2hpcCcgKyAoaWQgPT09IGluaXRpYWxJZCA/ICcgYWN0aXZlJyA6ICcnKTtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IENPTkNFUFRTW2lkXS5zaG9ydE5hbWU7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc291bmRDdHJsLnBsYXlTZngoJ3VpX2NsaWNrJywgeyB2b2x1bWU6IDAuNCB9KTtcbiAgICAgICAgdGhpcy5nbG9zc2FyeVRhYnMucXVlcnlTZWxlY3RvckFsbCgnYnV0dG9uJykuZm9yRWFjaCgoYikgPT4gYi5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKSk7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICAgICAgdGhpcy5yZW5kZXJDb25jZXB0KGlkKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5nbG9zc2FyeVRhYnMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckNvbmNlcHQoaW5pdGlhbElkKTtcbiAgICB0aGlzLnNldE1vZGFsT3Blbih0cnVlKTtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ29uY2VwdChpZDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IENPTkNFUFRTW2lkXTtcbiAgICB0aGlzLmNvbmNlcHRUYWcudGV4dENvbnRlbnQgPSBjLnRhZztcbiAgICB0aGlzLmNvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IGMudGl0bGU7XG4gICAgdGhpcy5jb25jZXB0RGlhZ3JhbS5pbm5lckhUTUwgPSBjLnN2ZztcbiAgICB0aGlzLmNvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gYy5ib2R5O1xuICAgIHRoaXMuY29uY2VwdFRpcC50ZXh0Q29udGVudCA9IGMudGlwO1xuICB9XG5cbiAgcHJpdmF0ZSBjbG9zZUNvbmNlcHRNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBpZiAoIXRoaXMuaXNHbG9zc2FyeU1vZGUpIHtcbiAgICAgIHRoaXMuc2hvd05leHRDb25jZXB0KCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2V0TW9kYWxPcGVuKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dSZXN1bHRNb2RhbChyZXN1bHQ6IFRlc3RSZXN1bHQpOiB2b2lkIHtcbiAgICB0aGlzLnJlc3VsdFRhZy50ZXh0Q29udGVudCA9IHJlc3VsdC5wYXNzZWRcbiAgICAgID8gJ1NIQUtFLVRBQkxFIENPREUgUEFTU0VEJ1xuICAgICAgOiAnU1RSVUNUVVJBTCBDT0RFIEZBSUxVUkUnO1xuICAgIHRoaXMucmVzdWx0VGl0bGUudGV4dENvbnRlbnQgPSByZXN1bHQucGFzc2VkXG4gICAgICA/ICdTQ0hPT0wgU1VSVklWRUQgU0FGRUxZISdcbiAgICAgIDogJ1JFSU5GT1JDRU1FTlQgTkVFREVEJztcbiAgICB0aGlzLnJlc3VsdFRpdGxlLnN0eWxlLmNvbG9yID0gcmVzdWx0LnBhc3NlZCA/ICcjMjJjNTVlJyA6ICcjZjk3MzE2JztcblxuICAgIGNvbnN0IGZpbGxlZCA9ICdcdTI2MDUnLnJlcGVhdChyZXN1bHQuc3RhcnMpO1xuICAgIGNvbnN0IGVtcHR5ID0gJ1x1MjYwNicucmVwZWF0KDMgLSByZXN1bHQuc3RhcnMpO1xuICAgIHRoaXMucmVzdWx0U3RhcnMudGV4dENvbnRlbnQgPSBmaWxsZWQgKyBlbXB0eTtcbiAgICB0aGlzLnJlc3VsdFN0YXJzLnN0eWxlLmNvbG9yID0gcmVzdWx0LnBhc3NlZCA/ICcjZjU5ZTBiJyA6ICcjNDc1NTY5JztcblxuICAgIHRoaXMucmVzdWx0Qm9keS50ZXh0Q29udGVudCA9IHJlc3VsdC5yZWFzb247XG4gICAgdGhpcy5yZXNEcmlmdC50ZXh0Q29udGVudCA9IGAke3Jlc3VsdC5wZWFrRHJpZnRQY3QudG9GaXhlZCgyKX0lYDtcbiAgICB0aGlzLnJlc0RyaWZ0LnN0eWxlLmNvbG9yID1cbiAgICAgIHJlc3VsdC5wZWFrRHJpZnRQY3QgPD0gcmVzdWx0LmNvZGVMaW1pdFBjdCA/ICcjMjJjNTVlJyA6ICcjZWY0NDQ0JztcblxuICAgIHRoaXMucmVzSW50ZWdyaXR5LnRleHRDb250ZW50ID0gYCR7cmVzdWx0LmludGVncml0eVBjdH0lYDtcbiAgICB0aGlzLnJlc0ludGVncml0eS5zdHlsZS5jb2xvciA9IHJlc3VsdC5pbnRlZ3JpdHlQY3QgPj0gODAgPyAnIzIyYzU1ZScgOiAnI2VmNDQ0NCc7XG5cbiAgICB0aGlzLnJlc0J1ZGdldC50ZXh0Q29udGVudCA9IGAkJHtyZXN1bHQuYnVkZ2V0TGVmdH1gO1xuICAgIHRoaXMucmVzdWx0TGVzc29uLnRleHRDb250ZW50ID0gcmVzdWx0Lmxlc3NvbjtcblxuICAgIGNvbnN0IGlzTGFzdExldmVsID0gKHRoaXMubGFzdFBheWxvYWQ/LmxldmVsSW5kZXggPz8gMCkgPj0gTEVWRUxTLmxlbmd0aCAtIDE7XG4gICAgaWYgKHJlc3VsdC5wYXNzZWQpIHtcbiAgICAgIHRoaXMucmVzdWx0TmV4dC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMucmVzdWx0TmV4dC50ZXh0Q29udGVudCA9IGlzTGFzdExldmVsID8gJ1BMQVkgQUdBSU4gRlJPTSBMVkwgMScgOiAnTkVYVCBDSEFMTEVOR0UnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJlc3VsdE5leHQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5zZXRNb2RhbE9wZW4odHJ1ZSk7XG4gICAgdGhpcy5yZXN1bHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySHVkKHA6IEh1ZFN5bmNQYXlsb2FkKTogdm9pZCB7XG4gICAgaWYgKHAuaXNUaXRsZU1vZGUpIHJldHVybjtcblxuICAgIHRoaXMuaHVkTGV2ZWxMYWJlbC50ZXh0Q29udGVudCA9IGBMRVZFTCAke3AubGV2ZWwuaWR9LyR7TEVWRUxTLmxlbmd0aH1gO1xuICAgIHRoaXMuaHVkTGV2ZWxOYW1lLnRleHRDb250ZW50ID0gYCR7cC5sZXZlbC5uYW1lfSBcdTAwQjcgTSAke3AubGV2ZWwubWFnbml0dWRlLnRvRml4ZWQoMSl9YDtcbiAgICB0aGlzLmh1ZEJ1ZGdldC50ZXh0Q29udGVudCA9IGAkJHtwLmJ1ZGdldH1gO1xuICAgIHRoaXMuaHVkQ29kZUxpbWl0LnRleHRDb250ZW50ID0gYFx1MjI2NCAke3AubGV2ZWwuY29kZURyaWZ0TGltaXRQY3QudG9GaXhlZCgxKX0lYDtcblxuICAgIGlmIChwLnJ1bm5pbmcpIHtcbiAgICAgIGNvbnN0IHJlbSA9IE1hdGgubWF4KDAsIHAubGV2ZWwucXVha2VEdXJhdGlvblNlYyAtIHAuZWxhcHNlZFNlYyk7XG4gICAgICB0aGlzLmh1ZFRpbWVyLnRleHRDb250ZW50ID0gcC5pc1Jlc29uYW50UHVsc2VBY3RpdmVcbiAgICAgICAgPyBgUkVTT05BTkNFISAke3JlbS50b0ZpeGVkKDEpfXNgXG4gICAgICAgIDogYFFVQUtFICR7cmVtLnRvRml4ZWQoMSl9c2A7XG4gICAgICB0aGlzLmh1ZFRpbWVyLnN0eWxlLmNvbG9yID0gcC5pc1Jlc29uYW50UHVsc2VBY3RpdmUgPyAnI2VmNDQ0NCcgOiAnI2Y1OWUwYic7XG4gICAgICB0aGlzLmJ0blF1YWtlLnRleHRDb250ZW50ID0gJ1NUT1AgLyBFRElUJztcbiAgICAgIHRoaXMuYnRuUXVha2UuY2xhc3NMaXN0LnJlbW92ZSgnYnRuLWFtYmVyJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaHVkVGltZXIudGV4dENvbnRlbnQgPSAnUkVBRFknO1xuICAgICAgdGhpcy5odWRUaW1lci5zdHlsZS5jb2xvciA9ICcjMzhiZGY4JztcbiAgICAgIHRoaXMuYnRuUXVha2UudGV4dENvbnRlbnQgPSAnUlVOIFFVQUtFIFRFU1QnO1xuICAgICAgdGhpcy5idG5RdWFrZS5jbGFzc0xpc3QuYWRkKCdidG4tYW1iZXInKTtcbiAgICB9XG5cbiAgICB0aGlzLmh1ZEJsZGdGcmVxLnRleHRDb250ZW50ID0gYEJsZGc6ICR7cC5lZmZlY3RpdmVOYXR1cmFsRnJlcUh6LnRvRml4ZWQoMSl9IEh6YDtcbiAgICB0aGlzLmh1ZFB1bHNlRnJlcS50ZXh0Q29udGVudCA9IGBQdWxzZTogJHtwLmxldmVsLnJlc29uYW50UHVsc2VGcmVxSHoudG9GaXhlZCgxKX0gSHpgO1xuXG4gICAgLy8gVG9vbCBidXR0b25zXG4gICAgKE9iamVjdC5rZXlzKHRoaXMudG9vbEJ1dHRvbnMpIGFzIFRvb2xUeXBlW10pLmZvckVhY2goKHRvb2wpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IHRoaXMudG9vbEJ1dHRvbnNbdG9vbF07XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IHAubGV2ZWwudW5sb2NrZWRUb29scy5pbmNsdWRlcyh0b29sKTtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9ICF1bmxvY2tlZCB8fCBwLnJ1bm5pbmc7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgcC5hY3RpdmVUb29sID09PSB0b29sICYmIHVubG9ja2VkKTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdsb2NrZWQnLCAhdW5sb2NrZWQpO1xuXG4gICAgICBjb25zdCBjb3N0RWwgPSBidG4ucXVlcnlTZWxlY3RvcignLnRvb2wtY29zdCcpO1xuICAgICAgaWYgKGNvc3RFbCkge1xuICAgICAgICBpZiAoIXVubG9ja2VkKSB7XG4gICAgICAgICAgY29zdEVsLnRleHRDb250ZW50ID0gdG9vbCA9PT0gJ2lzb2xhdG9yJyA/ICdMdmwgMicgOiAnTHZsIDMnO1xuICAgICAgICB9IGVsc2UgaWYgKHRvb2wgPT09ICdyZW1vdmUnKSB7XG4gICAgICAgICAgY29zdEVsLnRleHRDb250ZW50ID0gJ1JlZnVuZCc7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29zdEVsLnRleHRDb250ZW50ID0gYCQke1RPT0xfQ09TVFNbdG9vbF19YDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gVHVuaW5nIFN0cmlwIChmb3IgQmFzZSBJc29sYXRvciBzdGlmZm5lc3Mgb3IgUm9vZiBUTUQgZnJlcXVlbmN5KVxuICAgIGNvbnN0IHNob3dJc29UdW5lID1cbiAgICAgICFwLnJ1bm5pbmcgJiZcbiAgICAgIHAubGV2ZWwudW5sb2NrZWRUb29scy5pbmNsdWRlcygnaXNvbGF0b3InKSAmJlxuICAgICAgKHAuYWN0aXZlVG9vbCA9PT0gJ2lzb2xhdG9yJyB8fCBwLmlzb2xhdG9yQ291bnQgPiAwKTtcbiAgICBjb25zdCBzaG93VG1kVHVuZSA9XG4gICAgICAhcC5ydW5uaW5nICYmXG4gICAgICBwLmxldmVsLnVubG9ja2VkVG9vbHMuaW5jbHVkZXMoJ3RtZCcpICYmXG4gICAgICAocC5hY3RpdmVUb29sID09PSAndG1kJyB8fCBwLnRtZEluc3RhbGxlZCk7XG5cbiAgICBjb25zdCB0dW5pbmdLZXkgPSBgJHtzaG93SXNvVHVuZX06JHtwLmlzb2xhdG9yU3RpZmZuZXNzfToke3Nob3dUbWRUdW5lfToke3AudG1kRnJlcUh6LnRvRml4ZWQoMSl9OiR7cC5lZmZlY3RpdmVOYXR1cmFsRnJlcUh6LnRvRml4ZWQoMSl9YDtcbiAgICBpZiAodHVuaW5nS2V5ICE9PSB0aGlzLmxhc3RUdW5pbmdLZXkpIHtcbiAgICAgIHRoaXMubGFzdFR1bmluZ0tleSA9IHR1bmluZ0tleTtcbiAgICAgIGlmICghc2hvd0lzb1R1bmUgJiYgIXNob3dUbWRUdW5lKSB7XG4gICAgICAgIHRoaXMudHVuaW5nU3RyaXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnR1bmluZ1N0cmlwLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLnJlbmRlclR1bmluZ1N0cmlwKHNob3dJc29UdW5lLCBzaG93VG1kVHVuZSwgcCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3RvcnkgRHJpZnQgQmFycyAodG9wIHN0b3J5IG9uIHRvcClcbiAgICBpZiAodGhpcy5yZW5kZXJlZFN0b3J5Q291bnQgIT09IHAubGV2ZWwuc3Rvcmllcykge1xuICAgICAgdGhpcy5yZW5kZXJlZFN0b3J5Q291bnQgPSBwLmxldmVsLnN0b3JpZXM7XG4gICAgICB0aGlzLmRyaWZ0Um93cy5pbm5lckhUTUwgPSAnJztcbiAgICAgIGZvciAobGV0IHMgPSBwLmxldmVsLnN0b3JpZXMgLSAxOyBzID49IDA7IHMtLSkge1xuICAgICAgICBjb25zdCByb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgcm93LmNsYXNzTmFtZSA9ICdkcmlmdC1yb3cnO1xuICAgICAgICByb3cuaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkcmlmdC1yb3ctdG9wXCI+XG4gICAgICAgICAgICA8c3Bhbj5GbG9vciAke3MgKyAxfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGlkPVwiZHJpZnQtdmFsLSR7c31cIiBzdHlsZT1cImZvbnQtZmFtaWx5OiB2YXIoLS1mb250LW1vbm8pO1wiPjAuMDAlPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkcmlmdC1iYXItYmdcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkcmlmdC1iYXItZmlsbFwiIGlkPVwiZHJpZnQtZmlsbC0ke3N9XCI+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZHJpZnQtbGltaXQtbGluZVwiPjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgICB0aGlzLmRyaWZ0Um93cy5hcHBlbmRDaGlsZChyb3cpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IG1heFNjYWxlUGN0ID0gcC5sZXZlbC5jb2RlRHJpZnRMaW1pdFBjdCAvIDAuNzI7IC8vIHB1dHMgcmVkIGxpbWl0IGxpbmUgYXQgNzIlXG4gICAgZm9yIChsZXQgcyA9IDA7IHMgPCBwLmxldmVsLnN0b3JpZXM7IHMrKykge1xuICAgICAgY29uc3QgdmFsID0gcC5ydW5uaW5nID8gcC5zdG9yeURyaWZ0UGN0W3NdIDogcC5zdG9yeVBlYWtEcmlmdFBjdFtzXTtcbiAgICAgIGNvbnN0IHZhbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoYGRyaWZ0LXZhbC0ke3N9YCk7XG4gICAgICBjb25zdCBmaWxsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgZHJpZnQtZmlsbC0ke3N9YCk7XG4gICAgICBpZiAodmFsRWwgJiYgZmlsbEVsKSB7XG4gICAgICAgIHZhbEVsLnRleHRDb250ZW50ID0gYCR7dmFsLnRvRml4ZWQoMil9JWA7XG4gICAgICAgIGNvbnN0IHdQY3QgPSBNYXRoLm1pbigxMDAsICh2YWwgLyBtYXhTY2FsZVBjdCkgKiAxMDApO1xuICAgICAgICBmaWxsRWwuc3R5bGUud2lkdGggPSBgJHt3UGN0fSVgO1xuICAgICAgICBpZiAodmFsID4gcC5sZXZlbC5jb2RlRHJpZnRMaW1pdFBjdCkge1xuICAgICAgICAgIGZpbGxFbC5zdHlsZS5iYWNrZ3JvdW5kQ29sb3IgPSAnI2VmNDQ0NCc7XG4gICAgICAgICAgdmFsRWwuc3R5bGUuY29sb3IgPSAnI2VmNDQ0NCc7XG4gICAgICAgIH0gZWxzZSBpZiAodmFsID4gcC5sZXZlbC5jb2RlRHJpZnRMaW1pdFBjdCAqIDAuNzgpIHtcbiAgICAgICAgICBmaWxsRWwuc3R5bGUuYmFja2dyb3VuZENvbG9yID0gJyNmNTllMGInO1xuICAgICAgICAgIHZhbEVsLnN0eWxlLmNvbG9yID0gJyNmNTllMGInO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGZpbGxFbC5zdHlsZS5iYWNrZ3JvdW5kQ29sb3IgPSAnIzIyYzU1ZSc7XG4gICAgICAgICAgdmFsRWwuc3R5bGUuY29sb3IgPSAnI2NiZDVlMSc7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTZWlzbW9ncmFwaCB3YXZlIGNhbnZhc1xuICAgIHRoaXMuZHJhd1NlaXNtb2dyYXBoKHAuc2Vpc21vSGlzdG9yeSwgcC5pc1Jlc29uYW50UHVsc2VBY3RpdmUpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUdW5pbmdTdHJpcChcbiAgICBzaG93SXNvOiBib29sZWFuLFxuICAgIHNob3dUbWQ6IGJvb2xlYW4sXG4gICAgcDogSHVkU3luY1BheWxvYWRcbiAgKTogdm9pZCB7XG4gICAgdGhpcy50dW5pbmdTdHJpcC5pbm5lckhUTUwgPSAnJztcblxuICAgIGlmIChzaG93SXNvKSB7XG4gICAgICBjb25zdCBncnAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGdycC5jbGFzc05hbWUgPSAndHVuZS1ncm91cCc7XG4gICAgICBjb25zdCBsYmwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBsYmwudGV4dENvbnRlbnQgPSAnSXNvbGF0b3IgRmxleDonO1xuICAgICAgbGJsLnN0eWxlLmNvbG9yID0gJyM5NGEzYjgnO1xuICAgICAgZ3JwLmFwcGVuZENoaWxkKGxibCk7XG5cbiAgICAgIChbJ3N0aWZmJywgJ2JhbGFuY2VkJywgJ3NvZnQnXSBhcyBJc29sYXRvclN0aWZmbmVzc1tdKS5mb3JFYWNoKChtb2RlKSA9PiB7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gJ3R1bmUtY2hpcCcgKyAocC5pc29sYXRvclN0aWZmbmVzcyA9PT0gbW9kZSA/ICcgYWN0aXZlJyA6ICcnKTtcbiAgICAgICAgYnRuLnRleHRDb250ZW50ID0gbW9kZVswXS50b1VwcGVyQ2FzZSgpICsgbW9kZS5zbGljZSgxKTtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOnNldElzb2xhdG9yU3RpZmZuZXNzJywgbW9kZSk7XG4gICAgICAgIH0pO1xuICAgICAgICBncnAuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy50dW5pbmdTdHJpcC5hcHBlbmRDaGlsZChncnApO1xuICAgIH1cblxuICAgIGlmIChzaG93VG1kKSB7XG4gICAgICBjb25zdCBncnAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGdycC5jbGFzc05hbWUgPSAndHVuZS1ncm91cCc7XG4gICAgICBjb25zdCBtYXRjaGVkID0gTWF0aC5hYnMocC50bWRGcmVxSHogLSBwLmVmZmVjdGl2ZU5hdHVyYWxGcmVxSHopIDw9IDAuMjU7XG4gICAgICBjb25zdCBsYmwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBsYmwuaW5uZXJIVE1MID0gYERhbXBlciBUdW5lOiA8YiBzdHlsZT1cImZvbnQtZmFtaWx5OiB2YXIoLS1mb250LW1vbm8pOyBjb2xvcjoke21hdGNoZWQgPyAnIzIyYzU1ZScgOiAnI2Y1OWUwYid9XCI+JHtwLnRtZEZyZXFIei50b0ZpeGVkKDEpfSBIejwvYj5gO1xuICAgICAgZ3JwLmFwcGVuZENoaWxkKGxibCk7XG5cbiAgICAgIGNvbnN0IHNsaWRlciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2lucHV0Jyk7XG4gICAgICBzbGlkZXIudHlwZSA9ICdyYW5nZSc7XG4gICAgICBzbGlkZXIubWluID0gJzEuMCc7XG4gICAgICBzbGlkZXIubWF4ID0gJzIuOCc7XG4gICAgICBzbGlkZXIuc3RlcCA9ICcwLjEnO1xuICAgICAgc2xpZGVyLnZhbHVlID0gcC50bWRGcmVxSHoudG9GaXhlZCgxKTtcbiAgICAgIHNsaWRlci5jbGFzc05hbWUgPSAndHVuZS1zbGlkZXInO1xuICAgICAgc2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgICB0aGlzLmJ1cy5lbWl0KCd1aTpzZXRUbWRGcmVxJywgcGFyc2VGbG9hdChzbGlkZXIudmFsdWUpKTtcbiAgICAgIH0pO1xuICAgICAgZ3JwLmFwcGVuZENoaWxkKHNsaWRlcik7XG5cbiAgICAgIGNvbnN0IG1hdGNoQmFkZ2UgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBtYXRjaEJhZGdlLnN0eWxlLmZvbnRTaXplID0gJzExcHgnO1xuICAgICAgbWF0Y2hCYWRnZS5zdHlsZS5jb2xvciA9IG1hdGNoZWQgPyAnIzIyYzU1ZScgOiAnIzk0YTNiOCc7XG4gICAgICBtYXRjaEJhZGdlLnRleHRDb250ZW50ID0gbWF0Y2hlZCA/ICdUVU5FRCEnIDogYE1hdGNoICR7cC5lZmZlY3RpdmVOYXR1cmFsRnJlcUh6LnRvRml4ZWQoMSl9IEh6YDtcbiAgICAgIGdycC5hcHBlbmRDaGlsZChtYXRjaEJhZGdlKTtcblxuICAgICAgdGhpcy50dW5pbmdTdHJpcC5hcHBlbmRDaGlsZChncnApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NlaXNtb2dyYXBoKGhpc3Rvcnk6IG51bWJlcltdLCByZXNvbmFudDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuc2Vpc21vQ3R4O1xuICAgIGlmICghY3R4KSByZXR1cm47XG4gICAgY29uc3QgdyA9IHRoaXMuc2Vpc21vQ2FudmFzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNlaXNtb0NhbnZhcy5oZWlnaHQ7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIENlbnRlcmxpbmVcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjIyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgaCAvIDIpO1xuICAgIGN0eC5saW5lVG8odywgaCAvIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFdhdmVmb3JtXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gcmVzb25hbnQgPyAnI2Y1OWUwYicgOiAnIzM4YmRmOCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGNvbnN0IGxlbiA9IGhpc3RvcnkubGVuZ3RoO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGNvbnN0IHggPSAoaSAvIE1hdGgubWF4KDEsIGxlbiAtIDEpKSAqIHc7XG4gICAgICBjb25zdCB5ID0gaCAvIDIgLSBNYXRoLm1heCgtMSwgTWF0aC5taW4oMSwgaGlzdG9yeVtpXSkpICogKGggKiAwLjQyKTtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJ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LE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLEtBQUs7QUFBQSxNQUNMLEtBQUs7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQW1CUDtBQUFBLElBQ0EsYUFBYTtBQUFBLE1BQ1gsSUFBSTtBQUFBLE1BQ0osV0FBVztBQUFBLE1BQ1gsS0FBSztBQUFBLE1BQ0wsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sS0FBSztBQUFBLE1BQ0wsS0FBSztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQWtCUDtBQUFBLElBQ0EsYUFBYTtBQUFBLE1BQ1gsSUFBSTtBQUFBLE1BQ0osV0FBVztBQUFBLE1BQ1gsS0FBSztBQUFBLE1BQ0wsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sS0FBSztBQUFBLE1BQ0wsS0FBSztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBVVA7QUFBQSxJQUNBLGVBQWU7QUFBQSxNQUNiLElBQUk7QUFBQSxNQUNKLFdBQVc7QUFBQSxNQUNYLEtBQUs7QUFBQSxNQUNMLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLEtBQUs7QUFBQSxNQUNMLEtBQUs7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBV1A7QUFBQSxJQUNBLGVBQWU7QUFBQSxNQUNiLElBQUk7QUFBQSxNQUNKLFdBQVc7QUFBQSxNQUNYLEtBQUs7QUFBQSxNQUNMLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLEtBQUs7QUFBQSxNQUNMLEtBQUs7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQVVQO0FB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QUMzQixRQUFRLE1BQU07QUFBQSxVQUNkLGNBQWMsS0FBSyxNQUFNLE1BQU0sSUFBSSxlQUFlLEdBQUcsSUFBSTtBQUFBLFVBQ3pELGNBQWMsTUFBTSxJQUFJO0FBQUEsVUFDeEIsWUFBWSxNQUFNLElBQUk7QUFBQSxVQUN0QixlQUFlLE1BQU0sSUFBSTtBQUFBLFVBQ3pCLGNBQWMsTUFBTSxJQUFJLElBQUk7QUFBQSxVQUM1QixXQUFXLE1BQU0sSUFBSSxJQUFJO0FBQUEsVUFDekIsbUJBQW1CLE1BQU0sSUFBSTtBQUFBLFVBQzdCLGdCQUFnQixLQUFLLE1BQU0sTUFBTSxJQUFJLGFBQWEsR0FBRyxJQUFJO0FBQUEsVUFDekQsWUFBWSxNQUFNO0FBQUEsVUFDbEIsUUFBUSxFQUFFLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxVQUNyQixPQUFPLE1BQU0sSUFBSSxnQkFBZ0IsS0FBSyxJQUFJO0FBQUEsUUFDNUM7QUFBQSxNQUNGO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxTQUFTO0FBQ3ZCLFlBQUksQ0FBQyxNQUFPO0FBQ1osY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxXQUFXLElBQUksR0FBRyxDQUFDO0FBQ3ZELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixnQkFBTSxrQkFBa0IsRUFBRTtBQUFBLFFBQzVCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGFBQUssS0FBSyxNQUFNO0FBQUEsTUFDbEI7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLEtBQUssS0FBSztBQUFBLE1BQ2pCO0FBQUEsTUFDQSxZQUFZO0FBQ1YsWUFBSSxlQUFlO0FBQUEsTUFDckI7QUFBQSxNQUNBLFVBQVU7QUFDUixpQkFBUyxHQUFHLGdCQUFnQjtBQUFBLE1BQzlCO0FBQUEsTUFDQSxZQUFZLEtBQWE7QUFDdkIsY0FBTSxRQUFRLFNBQVM7QUFDdkIsWUFBSSxDQUFDLE1BQU87QUFDWixjQUFNLGNBQWM7QUFDcEIsWUFBSSxlQUFlO0FBQ25CLGNBQU0sVUFBVSxHQUFHO0FBQUEsTUFDckI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
