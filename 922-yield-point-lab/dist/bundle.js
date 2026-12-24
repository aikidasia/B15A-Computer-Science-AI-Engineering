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

  // ../tmp/pf-build-phaser-shim-3v10wB/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-3v10wB/phaser-global-shim.cjs"(exports, module) {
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

  // src/data/materials.ts
  var MATERIALS = {
    steel: {
      id: "steel",
      name: "Structural Steel (A36)",
      shortName: "Steel",
      subtitle: "High Strength \u2022 Ductile",
      youngsModulusGPa: 200,
      yieldStrengthMPa: 250,
      utsMPa: 450,
      yieldStrainPct: 1.5,
      // Scaled slightly on chart for clear elastic-slope visibility
      utsStrainPct: 16,
      fractureStrainPct: 24,
      densityGCm3: 7.85,
      maxTempC: 600,
      ductilityClass: "Ductile",
      graphMaxMPa: 520,
      graphMaxStrainPct: 28,
      visualMaxTravel: 0.72,
      maxNecking: 0.44,
      baseColor: 8097443,
      highlightColor: 13688813,
      edgeColor: 3885142,
      accentCss: "#60a5fa",
      summary: "Super stiff and very strong. Stretches and visibly narrows (necks) long before snapping\u2014giving engineers a clear warning!"
    },
    aluminum: {
      id: "aluminum",
      name: "Aerospace Aluminum (6061)",
      shortName: "Aluminum",
      subtitle: "Lightweight \u2022 Ductile",
      youngsModulusGPa: 70,
      yieldStrengthMPa: 275,
      utsMPa: 310,
      yieldStrainPct: 2.2,
      utsStrainPct: 10.5,
      fractureStrainPct: 15,
      densityGCm3: 2.7,
      maxTempC: 300,
      ductilityClass: "Ductile",
      graphMaxMPa: 380,
      graphMaxStrainPct: 18,
      visualMaxTravel: 0.56,
      maxNecking: 0.34,
      baseColor: 12109780,
      highlightColor: 15857402,
      edgeColor: 6452098,
      accentCss: "#38bdf8",
      summary: "Almost 3\xD7 lighter than steel with high yield strength and reliable ductile bend\u2014ideal for aircraft wings!"
    },
    glass: {
      id: "glass",
      name: "Borosilicate Glass (Ceramic)",
      shortName: "Glass",
      subtitle: "Heatproof \u2022 Brittle",
      youngsModulusGPa: 65,
      yieldStrengthMPa: null,
      utsMPa: 180,
      yieldStrainPct: 0.85,
      utsStrainPct: 0.85,
      fractureStrainPct: 0.85,
      densityGCm3: 2.23,
      maxTempC: 1200,
      ductilityClass: "Brittle",
      graphMaxMPa: 240,
      graphMaxStrainPct: 4,
      visualMaxTravel: 0.14,
      maxNecking: 0,
      baseColor: 6804712,
      highlightColor: 14481663,
      edgeColor: 1993853,
      accentCss: "#22d3ee",
      summary: "Rigid and withstands extreme heat up to 1200\xB0C, but has zero plastic bend\u2014it snaps suddenly with no warning!"
    },
    rubber: {
      id: "rubber",
      name: "Vulcanized Rubber",
      shortName: "Rubber",
      subtitle: "Hyper-Elastic \u2022 Stretchy",
      youngsModulusGPa: 0.05,
      yieldStrengthMPa: 18.5,
      utsMPa: 22,
      yieldStrainPct: 125,
      utsStrainPct: 146,
      fractureStrainPct: 150,
      densityGCm3: 1.2,
      maxTempC: 120,
      ductilityClass: "Elastomer",
      graphMaxMPa: 28,
      graphMaxStrainPct: 165,
      visualMaxTravel: 0.96,
      maxNecking: 0.24,
      baseColor: 3883084,
      highlightColor: 6910597,
      edgeColor: 1777190,
      accentCss: "#f59e0b",
      summary: "Ultra-low stiffness lets it stretch over 120% and still snap right back to its original shape until sudden failure."
    }
  };
  var MATERIAL_ORDER = ["steel", "aluminum", "glass", "rubber"];
  function evaluateEnvelopeStress(mat, strainPct, fatigueDamage) {
    const s = Math.max(0, strainPct);
    const dmgFactor = Math.max(0.55, 1 - fatigueDamage * 0.42);
    const effUts = mat.utsMPa * dmgFactor;
    if (mat.id === "glass") {
      const slope = mat.utsMPa / mat.fractureStrainPct;
      return Math.min(effUts, s * slope);
    }
    if (mat.id === "rubber") {
      const u = Math.min(1.05, s / mat.fractureStrainPct);
      const base = mat.utsMPa * (0.45 * u + 0.15 * Math.sin(u * Math.PI) + 0.55 * Math.pow(u, 3.2));
      return Math.min(effUts, base * dmgFactor);
    }
    const yieldS = mat.yieldStrengthMPa ?? mat.utsMPa;
    const effYield = yieldS * Math.max(0.75, 1 - fatigueDamage * 0.22);
    if (s <= mat.yieldStrainPct) {
      return effYield / mat.yieldStrainPct * s;
    }
    const effUtsStrain = mat.utsStrainPct * Math.max(0.65, 1 - fatigueDamage * 0.3);
    if (s <= effUtsStrain) {
      const t2 = (s - mat.yieldStrainPct) / Math.max(0.01, effUtsStrain - mat.yieldStrainPct);
      const curve = 1 - Math.pow(1 - t2, 2.2);
      return effYield + (effUts - effYield) * curve;
    }
    const effFracStrain = getEffectiveFractureStrain(mat, fatigueDamage);
    const t = Math.min(1, (s - effUtsStrain) / Math.max(0.01, effFracStrain - effUtsStrain));
    const dropRatio = mat.id === "steel" ? 0.18 : 0.14;
    return effUts * (1 - dropRatio * t * t);
  }
  function getEffectiveFractureStrain(mat, fatigueDamage) {
    const sensitivity = mat.id === "glass" ? 0.55 : mat.id === "rubber" ? 0.28 : 0.35;
    return Math.max(mat.yieldStrainPct * 0.55, mat.fractureStrainPct * (1 - fatigueDamage * sensitivity));
  }
  function getElasticSlopeMPaPerPct(mat) {
    if (mat.id === "rubber") {
      return (mat.yieldStrengthMPa ?? 18) / mat.yieldStrainPct;
    }
    const refStress = mat.yieldStrengthMPa ?? mat.utsMPa;
    return refStress / mat.yieldStrainPct;
  }
  function classifyPhase(mat, strainPct, peakStrainPct, fractured, fatigueDamage) {
    if (fractured) return "fractured";
    const effFrac = getEffectiveFractureStrain(mat, fatigueDamage);
    const ratio = strainPct / Math.max(0.01, effFrac);
    if (ratio >= 0.84) return "critical";
    if (mat.id === "glass") {
      return ratio >= 0.72 ? "critical" : "elastic";
    }
    if (mat.id === "rubber") {
      if (strainPct >= mat.yieldStrainPct) return "critical";
      return "elastic";
    }
    if (strainPct >= mat.utsStrainPct * Math.max(0.65, 1 - fatigueDamage * 0.3)) {
      return "necking";
    }
    if (peakStrainPct > mat.yieldStrainPct || strainPct > mat.yieldStrainPct) {
      return "yielding";
    }
    return "elastic";
  }

  // src/data/education.ts
  var VOCAB_ENTRIES = {
    elastic_limit: {
      id: "elastic_limit",
      term: "Elastic Limit (Bounce-Back Zone)",
      tagline: "Stretch it, let go, and it snaps right back!",
      plainDefinition: "The Elastic Region is the straight starting slope of the graph. As long as you stay below the Elastic Limit, the material acts like a spring\u2014when you release the pull, it returns to its exact original length with zero permanent damage.",
      realWorldExample: "A trampoline spring or a bridge beam flexing slightly when a truck drives over it, then bouncing straight back.",
      color: "#38bdf8"
    },
    youngs_modulus: {
      id: "youngs_modulus",
      term: "Young's Modulus (Stiffness)",
      tagline: "How steep the elastic hill is!",
      plainDefinition: "Young's Modulus measures how stiff a material is\u2014it is literally the slope of the straight Elastic line (Stress divided by Strain). A steep line like Steel (200 GPa) means it takes huge force to stretch it even a tiny bit. A flat line like Rubber (0.05 GPa) means it stretches easily.",
      realWorldExample: "Comparing a steel crowbar (high stiffness) to a rubber resistance band (low stiffness).",
      color: "#818cf8"
    },
    yield_strength: {
      id: "yield_strength",
      term: "Yield Point & Plastic Deformation",
      tagline: "The point of no return!",
      plainDefinition: 'The Yield Point is the exact stress where a material stops bouncing back and starts permanently bending or stretching. Engineers call this permanent stretch "plastic deformation." If you release the load after yielding, the sample stays longer forever!',
      realWorldExample: "Bending a metal paperclip too far\u2014it stays bent instead of springing back straight.",
      color: "#f59e0b"
    },
    ductile_vs_brittle: {
      id: "ductile_vs_brittle",
      term: "Ductile vs. Brittle Materials",
      tagline: "Warning bend vs. sudden snap!",
      plainDefinition: 'Ductile materials (like Steel and Aluminum) stretch and thin out ("neck") visibly before snapping, giving people time to spot danger. Brittle materials (like Glass and Ceramics) do not bend permanently at all\u2014they hold rigid and then shatter suddenly.',
      realWorldExample: "Car bumpers and airplane wings use ductile metals so they bend and absorb energy instead of shattering like a glass mug.",
      color: "#f43f5e"
    },
    safety_factor: {
      id: "safety_factor",
      term: "Safety Factor & Overload Spikes",
      tagline: "Building in an extra strength cushion.",
      plainDefinition: "A Safety Factor compares a material\u2019s breaking or yield strength to the normal everyday load (Strength \xF7 Normal Load). A Safety Factor of 2.0 means the part can handle double its normal weight\u2014protecting structures from unexpected Overload Spikes!",
      realWorldExample: "Elevator cables are built with a Safety Factor of 8 to 12 so they stay safe even during sudden jolts.",
      color: "#34d399"
    },
    fatigue_cycling: {
      id: "fatigue_cycling",
      term: "Fatigue Cycling (Repeated Stress)",
      tagline: "Tiny waves can add up to big cracks.",
      plainDefinition: "Even if a single pull is too weak to break a part, pulling and releasing it over and over (Fatigue Cycling) creates microscopic cracks. Over time, fatigue lowers how much load the material can safely survive.",
      realWorldExample: "Flexing a metal tab on a soda can back and forth until it snaps\u2014even though one bend wasn\u2019t enough to break it.",
      color: "#fb923c"
    }
  };
  var VOCAB_ORDER = [
    "elastic_limit",
    "youngs_modulus",
    "yield_strength",
    "ductile_vs_brittle",
    "safety_factor",
    "fatigue_cycling"
  ];
  var CHALLENGES = [
    {
      id: "airplane_wing",
      title: "Mission 1: Airplane Wing Spar",
      shortTitle: "Airplane Wing",
      application: "Commercial Jet Wing Structure",
      brief: "Certify a lightweight, ductile spar that carries 140 MPa in flight (Safety Factor \u2265 1.8), survives repeated turbulence fatigue waves, and bends visibly before breaking.",
      operatingLoadMPa: 140,
      requiredSafetyFactor: 1.8,
      peakHazardLoadMPa: 215,
      maxDensityGCm3: 4,
      minTempC: null,
      requiresDuctileWarning: true,
      maxOperatingStrainPct: 5,
      hazard: "fatigue",
      hazardLabel: "Fatigue Cycling (Turbulence)",
      hazardDescription: "5 rapid aerodynamic stress waves test for micro-fractures.",
      idealMaterial: "aluminum",
      successNote: "Aerospace Aluminum passes! It is nearly 3\xD7 lighter than Steel, clears the 1.8\xD7 Safety Factor, shrugs off turbulence fatigue, and bends ductily as a safety warning."
    },
    {
      id: "suspension_cable",
      title: "Mission 2: Suspension Bridge Cable",
      shortTitle: "Bridge Cable",
      application: "Harbor Suspension Bridge",
      brief: "Certify a high-strength cable rated for 200 MPa normal traffic that survives a sudden 350 MPa Peak Stress Overload spike without snapping\u2014with ductile warning!",
      operatingLoadMPa: 200,
      requiredSafetyFactor: 1.75,
      peakHazardLoadMPa: 350,
      maxDensityGCm3: null,
      minTempC: null,
      requiresDuctileWarning: true,
      maxOperatingStrainPct: 12,
      hazard: "overload",
      hazardLabel: "Peak Stress Overload Spike",
      hazardDescription: "A sudden freight + storm wind surge spikes tension to 350 MPa!",
      idealMaterial: "steel",
      successNote: "Structural Steel passes! Its 450 MPa ultimate strength and ductile toughness absorb the 350 MPa overload spike where Aluminum snaps and Glass shatters."
    },
    {
      id: "heat_shield",
      title: "Mission 3: Thermal Heat Shield Panel",
      shortTitle: "Heat Shield",
      application: "Spacecraft Re-Entry Tile",
      brief: "Certify an ultra-rigid tile that survives 1000\xB0C re-entry heat and holds 110 MPa aerodynamic pressure with under 1% flex. Remember: brittle materials need strict safety margins!",
      operatingLoadMPa: 110,
      requiredSafetyFactor: 1.5,
      peakHazardLoadMPa: 125,
      maxDensityGCm3: 4.5,
      minTempC: 1e3,
      requiresDuctileWarning: false,
      maxOperatingStrainPct: 1,
      hazard: "thermal_pulse",
      hazardLabel: "1000\xB0C Thermal + Pressure Pulse",
      hazardDescription: "Extreme re-entry heat tests thermal rating and brittle safety limits.",
      idealMaterial: "glass",
      successNote: "Borosilicate Glass / Ceramic passes! Metals soften and melt below 1000\xB0C. Because Glass is brittle with zero yield warning, engineers must keep stress strictly below 180 MPa!"
    }
  ];
  var TUTORIAL_STEPS = [
    {
      id: "pull_elastic",
      title: "Step 1 of 4: Apply Tensile Load",
      instruction: "Hold the PULL LOAD button (or press SPACE / UP arrow) to stretch the Steel sample into the cyan Elastic Zone (around 100\u2013180 MPa).",
      targetHint: "Hold PULL LOAD"
    },
    {
      id: "release_bounce",
      title: "Step 2 of 4: Test Elastic Bounce-Back",
      instruction: "Now press RELEASE LOAD! Because you stayed below the Yield Point, watch the sample spring all the way back to 0% strain.",
      targetHint: "Press RELEASE LOAD"
    },
    {
      id: "cross_yield",
      title: "Step 3 of 4: Cross the Yield Point",
      instruction: "Hold PULL LOAD again\u2014this time past 250 MPa! Watch the graph bend at the Yield Point and see the steel begin to thin (neck) in the middle.",
      targetHint: "Pull past 250 MPa"
    },
    {
      id: "complete_lab",
      title: "Step 4 of 4: Break It or Start Missions!",
      instruction: "Keep pulling until it turns glowing red and snaps\u2014or tap CHALLENGES above to certify materials for real-world wings, bridges, and heat shields!",
      targetHint: "Snap sample or try Challenges"
    }
  ];

  // src/simulation/TensileSim.ts
  var TensileSim = class extends eventemitter3_default {
    screen = "title";
    mode = "free";
    materialId = "steel";
    strainPct = 0;
    stressMPa = 0;
    peakStrainPct = 0;
    peakStressMPa = 0;
    plasticStrainPct = 0;
    phase = "elastic";
    yieldCrossed = false;
    fractured = false;
    dangerRatio = 0;
    neckingRatio = 0;
    fatigueCycles = 0;
    fatigueDamage = 0;
    activeHazard = "none";
    hazardTimer = 0;
    isPulling = false;
    isReleasing = false;
    isAutoTesting = false;
    paused = false;
    activeChallengeId = CHALLENGES[0].id;
    completedChallenges = /* @__PURE__ */ new Set();
    lastChallengeResult = null;
    unlockedVocab = /* @__PURE__ */ new Set();
    score = 0;
    tutorialActive = true;
    tutorialStepIndex = 0;
    muted = false;
    tracePoints = [{ strainPct: 0, stressMPa: 0, phase: "elastic" }];
    materialsTested = /* @__PURE__ */ new Set(["steel"]);
    hydraulicSfxCooldown = 0;
    autoTestElapsed = 0;
    autoTestDuration = 3.2;
    fatigueBaseStrain = 0;
    fatigueWavePhase = 0;
    fatigueCyclesRemaining = 0;
    overloadTargetStrain = 0;
    startLab(skipTutorial = false) {
      this.screen = "playing";
      this.tutorialActive = !skipTutorial;
      this.tutorialStepIndex = 0;
      this.mode = "free";
      this.selectMaterial("steel", true);
      this.emit("sfx", "clamp");
      this.emitState();
    }
    setMode(mode) {
      if (this.mode === mode) return;
      this.mode = mode;
      this.isAutoTesting = false;
      this.activeHazard = "none";
      this.lastChallengeResult = null;
      if (mode === "challenge") {
        this.tutorialActive = false;
        this.triggerVocab("safety_factor");
      }
      this.resetSample(true);
      this.emit("sfx", "click");
      this.emitState();
    }
    selectChallenge(challengeId) {
      const exists = CHALLENGES.find((c) => c.id === challengeId);
      if (!exists) return;
      this.activeChallengeId = challengeId;
      this.mode = "challenge";
      this.tutorialActive = false;
      this.lastChallengeResult = null;
      this.resetSample(true);
      this.emit("sfx", "click");
      this.emitState();
    }
    getActiveChallenge() {
      return CHALLENGES.find((c) => c.id === this.activeChallengeId) ?? CHALLENGES[0];
    }
    selectMaterial(id, silent = false) {
      this.materialId = id;
      this.materialsTested.add(id);
      if (this.materialsTested.size >= 2) {
        this.triggerVocab("youngs_modulus");
      }
      this.resetSample(true);
      if (!silent) {
        this.emit("sfx", "clamp");
      }
      this.emitState();
    }
    resetSample(silent = false) {
      this.strainPct = 0;
      this.stressMPa = 0;
      this.peakStrainPct = 0;
      this.peakStressMPa = 0;
      this.plasticStrainPct = 0;
      this.phase = "elastic";
      this.yieldCrossed = false;
      this.fractured = false;
      this.dangerRatio = 0;
      this.neckingRatio = 0;
      this.fatigueCycles = 0;
      this.fatigueDamage = 0;
      this.activeHazard = "none";
      this.hazardTimer = 0;
      this.isPulling = false;
      this.isReleasing = false;
      this.isAutoTesting = false;
      this.autoTestElapsed = 0;
      this.fatigueCyclesRemaining = 0;
      this.tracePoints = [{ strainPct: 0, stressMPa: 0, phase: "elastic" }];
      if (!silent) {
        this.emit("sfx", "clamp");
      }
      this.emitState();
    }
    setPulling(pulling) {
      if (this.screen !== "playing" || this.fractured || this.isAutoTesting) {
        this.isPulling = false;
        return;
      }
      if (pulling) {
        this.isReleasing = false;
        this.activeHazard = "none";
      }
      this.isPulling = pulling;
      this.emitState();
    }
    nudgeStrain(deltaNormalized) {
      if (this.screen !== "playing" || this.fractured || this.isAutoTesting) return;
      this.isReleasing = false;
      this.activeHazard = "none";
      const mat = MATERIALS[this.materialId];
      const effFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);
      const deltaStrain = deltaNormalized * effFrac;
      if (deltaStrain > 0) {
        this.applyStrain(this.strainPct + deltaStrain, false);
        this.emit("sfx", "hydraulic", { rate: 0.95 + this.dangerRatio * 0.4, minGapMs: 90 });
      } else if (deltaStrain < 0) {
        const next = Math.max(this.plasticStrainPct, this.strainPct + deltaStrain);
        this.applyStrain(next, true);
        this.emit("sfx", "release", { minGapMs: 120 });
      }
      this.emitState();
    }
    setTargetSlider(norm01) {
      if (this.screen !== "playing" || this.fractured || this.isAutoTesting) return;
      const mat = MATERIALS[this.materialId];
      const effFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);
      const targetStrain = Math.max(this.plasticStrainPct, Math.min(effFrac * 1.01, norm01 * effFrac));
      const unloading = targetStrain < this.strainPct;
      this.isReleasing = false;
      this.applyStrain(targetStrain, unloading);
      this.emitState();
    }
    releaseLoad() {
      if (this.screen !== "playing" || this.fractured || this.isAutoTesting) return;
      if (this.strainPct <= this.plasticStrainPct + 1e-3) return;
      this.isPulling = false;
      this.activeHazard = "none";
      this.isReleasing = true;
      this.emit("sfx", "release");
      if (!this.yieldCrossed && this.strainPct > 0.05) {
        this.triggerVocab("elastic_limit");
        if (this.tutorialActive && this.tutorialStepIndex === 1) {
          this.tutorialStepIndex = 2;
        }
      }
      this.emitState();
    }
    triggerOverloadSpike() {
      if (this.screen !== "playing" || this.fractured || this.isAutoTesting) return;
      const mat = MATERIALS[this.materialId];
      const effFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);
      this.activeHazard = "overload";
      this.hazardTimer = 1.4;
      this.isPulling = false;
      this.isReleasing = false;
      this.overloadTargetStrain = Math.min(effFrac * 1.04, this.strainPct + effFrac * 0.42);
      this.emit("sfx", "warning");
      this.triggerVocab("safety_factor");
      this.emitState();
    }
    triggerFatigueCycling() {
      if (this.screen !== "playing" || this.fractured || this.isAutoTesting) return;
      const mat = MATERIALS[this.materialId];
      const effFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);
      this.activeHazard = "fatigue";
      this.isPulling = false;
      this.isReleasing = false;
      this.fatigueBaseStrain = Math.max(this.strainPct, effFrac * 0.32);
      this.fatigueWavePhase = 0;
      this.fatigueCyclesRemaining = 5;
      this.hazardTimer = 2.6;
      this.emit("sfx", "warning");
      this.triggerVocab("fatigue_cycling");
      this.emitState();
    }
    runChallengeCertification() {
      if (this.screen !== "playing" || this.mode !== "challenge" || this.isAutoTesting) return;
      this.resetSample(true);
      this.lastChallengeResult = null;
      this.isAutoTesting = true;
      this.autoTestElapsed = 0;
      this.autoTestDuration = 3.2;
      const ch = this.getActiveChallenge();
      this.activeHazard = ch.hazard;
      this.emit("sfx", "clamp");
      if (ch.hazard === "fatigue") this.triggerVocab("fatigue_cycling");
      if (ch.hazard === "overload") this.triggerVocab("safety_factor");
      this.emitState();
    }
    skipTutorial() {
      this.tutorialActive = false;
      this.emit("sfx", "click");
      this.emitState();
    }
    replayTutorial() {
      this.mode = "free";
      this.tutorialActive = true;
      this.tutorialStepIndex = 0;
      this.selectMaterial("steel", true);
      this.emit("sfx", "click");
      this.emitState();
    }
    triggerVocab(vocabId) {
      if (this.unlockedVocab.has(vocabId)) return;
      this.unlockedVocab.add(vocabId);
      this.emit("vocab", vocabId);
    }
    step(dt) {
      if (this.paused || this.screen !== "playing") return;
      const clampedDt = Math.min(dt, 0.05);
      this.hydraulicSfxCooldown = Math.max(0, this.hydraulicSfxCooldown - clampedDt);
      if (this.isAutoTesting) {
        this.stepChallengeAutoTest(clampedDt);
        return;
      }
      if (this.fractured) return;
      const mat = MATERIALS[this.materialId];
      const effFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);
      if (this.activeHazard === "overload") {
        this.hazardTimer -= clampedDt;
        const spikeRate = effFrac * 1.15;
        const next = Math.min(this.overloadTargetStrain, this.strainPct + spikeRate * clampedDt);
        this.applyStrain(next, false);
        if (this.strainPct >= this.overloadTargetStrain - 1e-3 || this.hazardTimer <= 0 || this.fractured) {
          this.activeHazard = "none";
        }
        this.emitState();
        return;
      }
      if (this.activeHazard === "fatigue") {
        this.fatigueWavePhase += clampedDt * Math.PI * 4.2;
        const completedWaves = Math.floor(this.fatigueWavePhase / (Math.PI * 2));
        const amp = effFrac * 0.24;
        const target = Math.max(
          this.plasticStrainPct,
          this.fatigueBaseStrain + Math.sin(this.fatigueWavePhase) * amp
        );
        const unloading = target < this.strainPct;
        this.applyStrain(target, unloading);
        if (completedWaves > 0) {
          this.fatigueWavePhase -= completedWaves * Math.PI * 2;
          this.fatigueCycles += completedWaves;
          this.fatigueCyclesRemaining -= completedWaves;
          const dmgPerCycle = mat.id === "glass" ? 0.24 : mat.id === "rubber" ? 0.09 : 0.11;
          this.fatigueDamage = Math.min(0.95, this.fatigueDamage + dmgPerCycle * completedWaves);
          this.emit("sfx", "hydraulic", { rate: 1.15, minGapMs: 120 });
          const newFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);
          if (this.strainPct >= newFrac) {
            this.fractureNow();
            return;
          }
        }
        if (this.fatigueCyclesRemaining <= 0) {
          this.activeHazard = "none";
        }
        this.emitState();
        return;
      }
      if (this.isPulling) {
        const inElastic = this.strainPct < mat.yieldStrainPct;
        const rate = inElastic ? Math.max(effFrac * 0.16, mat.yieldStrainPct * 0.65) : effFrac * 0.24;
        this.applyStrain(this.strainPct + rate * clampedDt, false);
        if (this.hydraulicSfxCooldown <= 0) {
          this.hydraulicSfxCooldown = 0.16;
          this.emit("sfx", "hydraulic", {
            rate: 0.85 + this.dangerRatio * 0.55,
            volume: 0.42,
            minGapMs: 110
          });
        }
        if (this.tutorialActive && this.tutorialStepIndex === 0 && this.stressMPa >= 110 && !this.yieldCrossed) {
          this.tutorialStepIndex = 1;
        }
        this.emitState();
        return;
      }
      if (this.isReleasing) {
        const recoilRate = Math.max(effFrac * 0.9, 1.5);
        const next = Math.max(this.plasticStrainPct, this.strainPct - recoilRate * clampedDt);
        this.applyStrain(next, true);
        if (next <= this.plasticStrainPct + 5e-4) {
          this.strainPct = this.plasticStrainPct;
          this.stressMPa = 0;
          this.isReleasing = false;
        }
        this.emitState();
      }
    }
    stepChallengeAutoTest(dt) {
      const ch = this.getActiveChallenge();
      const mat = MATERIALS[this.materialId];
      this.autoTestElapsed += dt;
      const progress = Math.min(1, this.autoTestElapsed / this.autoTestDuration);
      let targetStress = 0;
      if (ch.hazard === "fatigue") {
        if (progress < 0.25) {
          targetStress = ch.operatingLoadMPa * (progress / 0.25);
        } else {
          const waveT = (progress - 0.25) / 0.75;
          const wave = Math.sin(waveT * Math.PI * 10);
          targetStress = ch.operatingLoadMPa + (ch.peakHazardLoadMPa - ch.operatingLoadMPa) * Math.max(0, wave);
          const targetCycles = Math.floor(waveT * 5);
          if (targetCycles > this.fatigueCycles) {
            this.fatigueCycles = targetCycles;
            const dmgStep = mat.id === "glass" ? 0.22 : mat.id === "rubber" ? 0.1 : 0.06;
            this.fatigueDamage = Math.min(0.95, this.fatigueDamage + dmgStep);
            this.emit("sfx", "hydraulic", { rate: 1.15, minGapMs: 120 });
          }
        }
      } else if (ch.hazard === "overload") {
        if (progress < 0.45) {
          targetStress = ch.operatingLoadMPa * (progress / 0.45);
        } else if (progress < 0.55) {
          targetStress = ch.operatingLoadMPa;
        } else {
          const spikeT = Math.min(1, (progress - 0.55) / 0.3);
          if (spikeT < 0.1 && this.hazardTimer <= 0) {
            this.hazardTimer = 1;
            this.emit("sfx", "warning");
          }
          targetStress = ch.operatingLoadMPa + (ch.peakHazardLoadMPa - ch.operatingLoadMPa) * spikeT;
        }
      } else {
        targetStress = ch.peakHazardLoadMPa * Math.min(1, progress / 0.75);
      }
      const effFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);
      const targetStrain = this.findStrainForTargetStress(mat, targetStress, effFrac);
      const unloading = targetStrain < this.strainPct;
      this.applyStrain(targetStrain, unloading);
      if (ch.minTempC !== null && mat.maxTempC < ch.minTempC && progress > 0.65 && !this.fractured) {
        this.dangerRatio = Math.min(1, (progress - 0.45) / 0.25);
        if (progress >= 0.72) {
          this.fractureNow();
        }
      }
      if (this.fractured || progress >= 1) {
        this.isAutoTesting = false;
        this.activeHazard = "none";
        const result = this.evaluateChallenge(ch, mat);
        this.lastChallengeResult = result;
        if (result.passed) {
          if (!this.completedChallenges.has(ch.id)) {
            this.completedChallenges.add(ch.id);
            this.score += result.scoreAwarded;
          }
          this.emit("sfx", "success");
        } else {
          this.emit("sfx", "warning");
        }
        this.emit("challenge_result", result);
      }
      this.emitState();
    }
    findStrainForTargetStress(mat, targetStressMPa, effFrac) {
      const effUts = mat.utsMPa * Math.max(0.55, 1 - this.fatigueDamage * 0.42);
      if (targetStressMPa >= effUts * 0.995) {
        return effFrac * 1.02;
      }
      const maxAsc = Math.min(effFrac, mat.utsStrainPct * Math.max(0.65, 1 - this.fatigueDamage * 0.3));
      let lo = 0;
      let hi = maxAsc;
      for (let i = 0; i < 16; i++) {
        const mid = (lo + hi) * 0.5;
        const s = evaluateEnvelopeStress(mat, mid, this.fatigueDamage);
        if (s < targetStressMPa) lo = mid;
        else hi = mid;
      }
      return Math.max(this.plasticStrainPct, (lo + hi) * 0.5);
    }
    evaluateChallenge(ch, mat) {
      const reasons = [];
      let passed = true;
      const refStrength = mat.yieldStrengthMPa ?? mat.utsMPa;
      const sf = refStrength / ch.operatingLoadMPa;
      if (this.fractured) {
        passed = false;
        if (ch.minTempC !== null && mat.maxTempC < ch.minTempC) {
          reasons.push(
            `Thermal failure: ${mat.shortName} only handles ${mat.maxTempC}\xB0C, well below the ${ch.minTempC}\xB0C re-entry heat.`
          );
        } else {
          reasons.push(
            `Sample fractured during the ${ch.hazardLabel}! Peak load (${ch.peakHazardLoadMPa} MPa) exceeded safe capacity.`
          );
        }
      }
      if (sf < ch.requiredSafetyFactor - 0.05) {
        passed = false;
        reasons.push(
          `Safety Factor too low: achieved ${sf.toFixed(2)}\xD7 (needs \u2265 ${ch.requiredSafetyFactor.toFixed(1)}\xD7).`
        );
      }
      if (ch.maxDensityGCm3 !== null && mat.densityGCm3 > ch.maxDensityGCm3) {
        passed = false;
        reasons.push(
          `Too heavy: ${mat.shortName} density is ${mat.densityGCm3.toFixed(2)} g/cm\xB3 (limit \u2264 ${ch.maxDensityGCm3.toFixed(1)} g/cm\xB3).`
        );
      }
      if (ch.minTempC !== null && mat.maxTempC < ch.minTempC && !this.fractured) {
        passed = false;
        reasons.push(
          `Heat limit exceeded: ${mat.shortName} softens above ${mat.maxTempC}\xB0C (needs \u2265 ${ch.minTempC}\xB0C).`
        );
      }
      if (ch.requiresDuctileWarning && mat.ductilityClass === "Brittle") {
        passed = false;
        reasons.push(
          `Brittle hazard: ${mat.shortName} shatters with zero warning bend\u2014unsafe for this structure.`
        );
      }
      if (ch.maxOperatingStrainPct !== null && this.peakStrainPct > ch.maxOperatingStrainPct) {
        passed = false;
        reasons.push(
          `Too much flex: stretched ${this.peakStrainPct.toFixed(1)}% (max allowed ${ch.maxOperatingStrainPct.toFixed(1)}%).`
        );
      }
      if (passed) {
        reasons.push(ch.successNote);
      }
      return {
        challengeId: ch.id,
        materialId: mat.id,
        passed,
        headline: passed ? "CERTIFICATION PASSED!" : "CERTIFICATION FAILED",
        reasons,
        safetyFactorAchieved: sf,
        scoreAwarded: passed ? 250 : 0
      };
    }
    applyStrain(nextStrainPct, unloading) {
      const mat = MATERIALS[this.materialId];
      const effFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);
      if (nextStrainPct >= effFrac) {
        this.strainPct = effFrac;
        this.stressMPa = evaluateEnvelopeStress(mat, effFrac, this.fatigueDamage);
        this.peakStrainPct = Math.max(this.peakStrainPct, effFrac);
        this.peakStressMPa = Math.max(this.peakStressMPa, this.stressMPa);
        this.fractureNow();
        return;
      }
      this.strainPct = Math.max(0, nextStrainPct);
      if (this.strainPct > this.peakStrainPct) {
        this.peakStrainPct = this.strainPct;
        this.stressMPa = evaluateEnvelopeStress(mat, this.strainPct, this.fatigueDamage);
        this.peakStressMPa = Math.max(this.peakStressMPa, this.stressMPa);
        if (mat.id !== "glass" && mat.id !== "rubber" && this.strainPct > mat.yieldStrainPct) {
          const slope = getElasticSlopeMPaPerPct(mat);
          const elasticPart = this.stressMPa / Math.max(0.1, slope);
          this.plasticStrainPct = Math.max(0, this.strainPct - elasticPart);
          if (!this.yieldCrossed) {
            this.yieldCrossed = true;
            this.emit("sfx", "yield");
            this.triggerVocab("yield_strength");
            if (this.tutorialActive && this.tutorialStepIndex === 2) {
              this.tutorialStepIndex = 3;
            }
          }
        }
      } else {
        if (mat.id === "rubber") {
          this.stressMPa = evaluateEnvelopeStress(mat, this.strainPct, this.fatigueDamage);
        } else {
          const slope = getElasticSlopeMPaPerPct(mat);
          this.stressMPa = Math.max(0, slope * (this.strainPct - this.plasticStrainPct));
        }
      }
      this.phase = classifyPhase(mat, this.strainPct, this.peakStrainPct, false, this.fatigueDamage);
      const progressToBreak = this.strainPct / Math.max(0.01, effFrac);
      this.dangerRatio = Math.max(0, Math.min(1, (progressToBreak - 0.55) / 0.45));
      if (mat.maxNecking > 0 && this.strainPct > mat.yieldStrainPct) {
        const neckT = (this.strainPct - mat.yieldStrainPct) / Math.max(0.01, effFrac - mat.yieldStrainPct);
        this.neckingRatio = Math.min(1, Math.pow(neckT, 1.35));
      } else {
        this.neckingRatio = 0;
      }
      this.recordTracePoint(unloading);
    }
    fractureNow() {
      if (this.fractured) return;
      const mat = MATERIALS[this.materialId];
      this.fractured = true;
      this.isPulling = false;
      this.isReleasing = false;
      this.phase = "fractured";
      this.dangerRatio = 1;
      this.recordTracePoint(false);
      this.tracePoints.push({
        strainPct: this.strainPct,
        stressMPa: 0,
        phase: "fractured"
      });
      const snapSfx = mat.id === "glass" ? "snap_brittle" : mat.id === "rubber" ? "snap_rubber" : "snap_ductile";
      this.emit("sfx", snapSfx);
      this.emit("snap", mat.id, this.peakStressMPa, this.strainPct);
      this.triggerVocab("ductile_vs_brittle");
      if (this.mode === "free") {
        this.score += 50;
      }
      if (this.tutorialActive && this.tutorialStepIndex >= 2) {
        this.tutorialActive = false;
        this.tutorialStepIndex = TUTORIAL_STEPS.length;
      }
      this.stressMPa = 0;
      this.emitState();
    }
    recordTracePoint(unloading) {
      const last = this.tracePoints[this.tracePoints.length - 1];
      const mat = MATERIALS[this.materialId];
      const minDs = mat.graphMaxStrainPct * 6e-3;
      const minDStress = mat.graphMaxMPa * 8e-3;
      if (!last || Math.abs(this.strainPct - last.strainPct) >= minDs || Math.abs(this.stressMPa - last.stressMPa) >= minDStress || last.phase !== this.phase) {
        this.tracePoints.push({
          strainPct: this.strainPct,
          stressMPa: this.stressMPa,
          phase: this.phase,
          unloading
        });
        if (this.tracePoints.length > 600) {
          this.tracePoints.splice(1, 1);
        }
      }
    }
    getSnapshot() {
      return {
        screen: this.screen,
        mode: this.mode,
        materialId: this.materialId,
        strainPct: this.strainPct,
        stressMPa: this.stressMPa,
        peakStrainPct: this.peakStrainPct,
        peakStressMPa: this.peakStressMPa,
        plasticStrainPct: this.plasticStrainPct,
        phase: this.phase,
        yieldCrossed: this.yieldCrossed,
        fractured: this.fractured,
        dangerRatio: this.dangerRatio,
        neckingRatio: this.neckingRatio,
        fatigueCycles: this.fatigueCycles,
        fatigueDamage: this.fatigueDamage,
        activeHazard: this.activeHazard,
        hazardTimer: this.hazardTimer,
        isPulling: this.isPulling,
        isReleasing: this.isReleasing,
        isAutoTesting: this.isAutoTesting,
        activeChallengeId: this.activeChallengeId,
        completedChallenges: Array.from(this.completedChallenges),
        lastChallengeResult: this.lastChallengeResult,
        unlockedVocab: Array.from(this.unlockedVocab),
        score: this.score,
        tutorialActive: this.tutorialActive,
        tutorialStepIndex: this.tutorialStepIndex,
        muted: this.muted
      };
    }
    emitState() {
      this.emit("state", this.getSnapshot());
    }
  };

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

  // src/audio/LabAudio.ts
  var AUDIO_TRACKS = {
    bgm: "assets/audio/lab_ambient.mp3",
    click: "assets/audio/sfx_click.wav",
    clamp: "assets/audio/sfx_clamp.wav",
    hydraulic: "assets/audio/sfx_hydraulic.wav",
    yield: "assets/audio/sfx_yield.wav",
    snap_brittle: "assets/audio/sfx_snap_brittle.wav",
    snap_ductile: "assets/audio/sfx_snap_ductile.wav",
    snap_rubber: "assets/audio/sfx_snap_rubber.wav",
    release: "assets/audio/sfx_release.wav",
    success: "assets/audio/sfx_success.wav",
    warning: "assets/audio/sfx_warning.wav"
  };
  var LabAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    loadingPromise = null;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.65,
        muteStorageKey: "yield_point_lab_muted",
        defaultSfxMinGapMs: 55
      });
    }
    unlockAndStart() {
      this.audio.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.audio.load(AUDIO_TRACKS).then(() => {
          this.loaded = true;
          this.ensureBgm();
        }).catch(() => {
        });
      } else if (this.loaded) {
        this.ensureBgm();
      }
    }
    ensureBgm() {
      if (this.bgmStarted || !this.loaded) return;
      this.bgmStarted = true;
      this.audio.playBgm("bgm", { loop: true, volume: 0.24, fadeMs: 600 });
    }
    play(key, opts) {
      if (!this.loaded) return;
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
      this.audio.dispose();
    }
  };

  // src/scenes/RigScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var RigScene = class extends import_phaser.default.Scene {
    sim;
    backdrop;
    rigFrame;
    clampUpper;
    clampLower;
    pistonGfx;
    sampleGfx;
    fxGfx;
    beaconGfx;
    readoutText;
    statusText;
    rigCenterX = 320;
    rigCenterY = 360;
    rigScale = 1;
    upperClampRestY = 260;
    lowerClampY = 440;
    maxTravelPx = 110;
    recoilOffset = 0;
    animTime = 0;
    particles = [];
    onSnapHandler;
    onResizeHandler;
    constructor() {
      super({ key: "RigScene" });
    }
    bindSim(sim) {
      this.sim = sim;
    }
    preload() {
      this.load.image("lab_backdrop", "assets/backgrounds/lab_backdrop.png");
      this.load.image("rig_frame", "assets/sprites/rig_frame.png");
      this.load.image("clamp_upper", "assets/sprites/clamp_upper.png");
      this.load.image("clamp_lower", "assets/sprites/clamp_lower.png");
    }
    create() {
      this.particles = [];
      this.recoilOffset = 0;
      this.animTime = 0;
      this.backdrop = this.add.image(0, 0, "lab_backdrop").setOrigin(0.5, 0.5).setDepth(0);
      this.rigFrame = this.add.image(0, 0, "rig_frame").setOrigin(0.5, 0.5).setDepth(2);
      this.pistonGfx = this.add.graphics().setDepth(3);
      this.sampleGfx = this.add.graphics().setDepth(4);
      this.clampUpper = this.add.image(0, 0, "clamp_upper").setOrigin(0.5, 0.5).setDepth(5);
      this.clampLower = this.add.image(0, 0, "clamp_lower").setOrigin(0.5, 0.5).setDepth(5);
      this.beaconGfx = this.add.graphics().setDepth(6);
      this.fxGfx = this.add.graphics().setDepth(8);
      this.readoutText = this.add.text(0, 0, "0.0 MPa  |  0.00%", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "15px",
        fontStyle: "bold",
        color: "#38bdf8"
      }).setOrigin(0.5, 0.5).setDepth(7);
      this.statusText = this.add.text(0, 0, "READY", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "11px",
        fontStyle: "bold",
        color: "#94a3b8"
      }).setOrigin(0.5, 0.5).setDepth(7);
      this.layout(this.scale.width, this.scale.height);
      this.onResizeHandler = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeHandler);
      this.onSnapHandler = (matId) => {
        this.spawnFractureBurst(matId);
        this.recoilOffset = 22 * this.rigScale;
        this.cameras.main.shake(220, matId === "glass" ? 9e-3 : 0.014);
      };
      if (this.sim) {
        this.sim.on("snap", this.onSnapHandler);
      }
      this.events.once("shutdown", () => {
        if (this.onResizeHandler) {
          this.scale.off("resize", this.onResizeHandler);
        }
        if (this.sim && this.onSnapHandler) {
          this.sim.off("snap", this.onSnapHandler);
        }
      });
    }
    layout(w, h) {
      if (!this.backdrop || !this.rigFrame) return;
      const bgScale = Math.max(w / this.backdrop.width, h / this.backdrop.height);
      this.backdrop.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      const isPortrait = h > w && w < 760;
      if (isPortrait) {
        const topZoneH = h * 0.42;
        const topOffset = 48;
        const availH = Math.max(180, topZoneH - topOffset);
        this.rigScale = Math.min(w * 0.65 / 512, availH * 0.96 / 512);
        this.rigCenterX = w * 0.5;
        this.rigCenterY = topOffset + availH * 0.52;
      } else {
        const leftZoneW = w * 0.45;
        const topMargin = 54;
        const availH = Math.max(240, h - topMargin - 16);
        this.rigScale = Math.min(leftZoneW * 0.92 / 512, availH * 0.92 / 512);
        this.rigCenterX = leftZoneW * 0.51;
        this.rigCenterY = topMargin + availH * 0.51;
      }
      this.rigFrame.setPosition(this.rigCenterX, this.rigCenterY).setScale(this.rigScale);
      const clampScale = this.rigScale * 0.34;
      this.clampUpper.setScale(clampScale);
      this.clampLower.setScale(clampScale);
      this.lowerClampY = this.rigCenterY + 102 * this.rigScale;
      this.upperClampRestY = this.rigCenterY - 50 * this.rigScale;
      this.maxTravelPx = 62 * this.rigScale;
      this.clampLower.setPosition(this.rigCenterX, this.lowerClampY);
      this.clampUpper.setPosition(this.rigCenterX, this.upperClampRestY);
      const baseReadoutY = this.rigCenterY + 188 * this.rigScale;
      const fontSize = Math.max(10, Math.round(15 * this.rigScale));
      const subSize = Math.max(9, Math.round(10.5 * this.rigScale));
      this.readoutText.setPosition(this.rigCenterX, baseReadoutY - 7 * this.rigScale).setFontSize(fontSize);
      this.statusText.setPosition(this.rigCenterX, baseReadoutY + 11 * this.rigScale).setFontSize(subSize);
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.animTime += dt;
      if (!this.sim) return;
      const mat = MATERIALS[this.sim.materialId];
      const effFrac = getEffectiveFractureStrain(mat, this.sim.fatigueDamage);
      const strainNorm = Math.min(1, this.sim.strainPct / Math.max(0.01, effFrac));
      this.recoilOffset = import_phaser.default.Math.Linear(this.recoilOffset, 0, Math.min(1, dt * 8));
      const travel = strainNorm * this.maxTravelPx * mat.visualMaxTravel;
      const jitterX = !this.sim.fractured && this.sim.dangerRatio > 0.25 ? Math.sin(this.animTime * 68) * this.sim.dangerRatio * 2.2 * this.rigScale : 0;
      const upperY = this.upperClampRestY - travel - (this.sim.fractured ? this.recoilOffset : 0);
      this.clampUpper.setPosition(this.rigCenterX + jitterX * 0.4, upperY);
      this.clampLower.setPosition(this.rigCenterX, this.lowerClampY);
      this.drawActuator(upperY);
      const upperJawTipY = upperY + 30 * this.rigScale;
      const lowerJawTipY = this.lowerClampY - 30 * this.rigScale;
      this.drawSample(upperJawTipY, lowerJawTipY, jitterX);
      this.drawBeacons();
      const stressStr = `${this.sim.stressMPa.toFixed(0)} MPa`;
      const strainStr = `${this.sim.strainPct.toFixed(this.sim.strainPct < 10 ? 2 : 1)}%`;
      this.readoutText.setText(`${stressStr}  |  ${strainStr}`);
      const phaseColor = this.sim.phase === "fractured" ? "#ef4444" : this.sim.phase === "critical" ? "#fb7185" : this.sim.phase === "necking" || this.sim.phase === "yielding" ? "#f59e0b" : "#38bdf8";
      this.readoutText.setColor(phaseColor);
      const statusLabel = this.sim.activeHazard === "overload" ? "OVERLOAD SPIKE!" : this.sim.activeHazard === "fatigue" ? `FATIGUE CYCLE ${this.sim.fatigueCycles}` : this.sim.phase === "fractured" ? "SAMPLE FRACTURED" : this.sim.phase === "critical" ? "CRITICAL LOAD!" : this.sim.phase === "necking" ? "NECKING / SOFTENING" : this.sim.phase === "yielding" ? "PLASTIC YIELDING" : this.sim.strainPct > 0.01 ? "ELASTIC STRETCH" : "CLAMPED \u2022 READY";
      this.statusText.setText(statusLabel).setColor(phaseColor);
      this.updateParticles(dt);
    }
    drawActuator(upperClampY) {
      const g = this.pistonGfx;
      g.clear();
      const crossheadBottomY = this.rigCenterY - 156 * this.rigScale;
      const rodW = 18 * this.rigScale;
      const rodH = Math.max(8, upperClampY - crossheadBottomY);
      g.fillStyle(6583435, 1);
      g.fillRect(this.rigCenterX - rodW * 0.5, crossheadBottomY, rodW, rodH);
      g.fillStyle(13358561, 0.7);
      g.fillRect(this.rigCenterX - rodW * 0.25, crossheadBottomY, rodW * 0.35, rodH);
      g.lineStyle(1.5, 1976635, 0.9);
      g.strokeRect(this.rigCenterX - rodW * 0.5, crossheadBottomY, rodW, rodH);
      const beamY = upperClampY - 38 * this.rigScale;
      const beamW = 248 * this.rigScale;
      const beamH = 18 * this.rigScale;
      g.fillStyle(3359061, 1);
      g.fillRoundedRect(this.rigCenterX - beamW * 0.5, beamY, beamW, beamH, 4 * this.rigScale);
      g.fillStyle(4674921, 1);
      g.fillRect(this.rigCenterX - beamW * 0.48, beamY + 2 * this.rigScale, beamW * 0.96, 4 * this.rigScale);
      g.lineStyle(1.5, 988970, 0.9);
      g.strokeRoundedRect(this.rigCenterX - beamW * 0.5, beamY, beamW, beamH, 4 * this.rigScale);
    }
    drawSample(topY, bottomY, jitterX) {
      const g = this.sampleGfx;
      g.clear();
      const mat = MATERIALS[this.sim.materialId];
      const cx = this.rigCenterX + jitterX;
      const totalH = Math.max(24, bottomY - topY);
      const halfBaseW = 14 * this.rigScale;
      const gripW = 20 * this.rigScale;
      const danger = this.sim.dangerRatio;
      const fillColor = this.lerpColor(mat.baseColor, 16720952, Math.pow(danger, 1.35) * 0.88);
      const hiColor = this.lerpColor(mat.highlightColor, 16751268, Math.pow(danger, 1.35) * 0.78);
      const edgeColor = this.lerpColor(mat.edgeColor, 10031394, danger * 0.8);
      if (danger > 0.15 && !this.sim.fractured) {
        const glowPulse = 0.25 + 0.15 * Math.sin(this.animTime * 18);
        g.fillStyle(16720952, danger * glowPulse);
        g.fillEllipse(cx, (topY + bottomY) * 0.5, halfBaseW * 3.8, totalH * 0.85);
      }
      if (this.sim.fractured) {
        const gap = (18 + this.recoilOffset * 0.6) * this.rigScale;
        const midY = (topY + bottomY) * 0.5;
        this.drawSampleHalf(g, cx, topY, midY - gap * 0.5, halfBaseW, gripW, mat.maxNecking * this.sim.neckingRatio, fillColor, hiColor, edgeColor, true);
        this.drawSampleHalf(g, cx, midY + gap * 0.5, bottomY, halfBaseW, gripW, mat.maxNecking * this.sim.neckingRatio, fillColor, hiColor, edgeColor, false);
        return;
      }
      const segs = 24;
      const leftPts = [];
      const rightPts = [];
      const neckStrength = mat.maxNecking * this.sim.neckingRatio;
      const warpAmp = danger > 0.35 ? (danger - 0.35) * 4.5 * this.rigScale : 0;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const y = topY + t * totalH;
        let w = halfBaseW;
        if (t < 0.14) {
          const k = 1 - t / 0.14;
          w = halfBaseW + (gripW - halfBaseW) * k * k;
        } else if (t > 0.86) {
          const k = (t - 0.86) / 0.14;
          w = halfBaseW + (gripW - halfBaseW) * k * k;
        } else {
          const poissonThin = Math.min(0.18, this.sim.strainPct / Math.max(1, mat.fractureStrainPct) * 0.16);
          const distFromMid = Math.abs(t - 0.5) / 0.36;
          const neckBell = Math.max(0, Math.cos(Math.min(1, distFromMid) * Math.PI * 0.5));
          const localNeck = neckStrength * neckBell * neckBell;
          w = halfBaseW * Math.max(0.28, 1 - poissonThin - localNeck);
        }
        const warpX = warpAmp > 0 ? Math.sin(t * Math.PI * 3 + this.animTime * 28) * warpAmp * Math.sin(t * Math.PI) : 0;
        leftPts.push(new import_phaser.default.Math.Vector2(cx - w + warpX, y));
        rightPts.push(new import_phaser.default.Math.Vector2(cx + w + warpX, y));
      }
      const poly = [...leftPts, ...rightPts.reverse()];
      g.fillStyle(fillColor, mat.id === "glass" ? 0.78 : 1);
      g.fillPoints(poly, true);
      const hiLeft = [];
      const hiRight = [];
      for (let i = 0; i <= segs; i++) {
        const lp = leftPts[i];
        const rp = rightPts[segs - i];
        const span = rp.x - lp.x;
        hiLeft.push(new import_phaser.default.Math.Vector2(lp.x + span * 0.18, lp.y));
        hiRight.push(new import_phaser.default.Math.Vector2(lp.x + span * 0.42, lp.y));
      }
      g.fillStyle(hiColor, mat.id === "glass" ? 0.65 : 0.45);
      g.fillPoints([...hiLeft, ...hiRight.reverse()], true);
      g.lineStyle(2, edgeColor, 0.95);
      g.strokePoints(poly, true);
      if (this.sim.fatigueDamage > 0.08) {
        const cracks = Math.min(6, Math.ceil(this.sim.fatigueDamage * 7));
        const midY = (topY + bottomY) * 0.5;
        g.lineStyle(1.6, 988970, 0.85);
        for (let c = 0; c < cracks; c++) {
          const cy = midY + (c - cracks / 2) * 7 * this.rigScale;
          const dir = c % 2 === 0 ? -1 : 1;
          g.beginPath();
          g.moveTo(cx + dir * halfBaseW * 0.65, cy);
          g.lineTo(cx + dir * halfBaseW * 0.12, cy + 3 * this.rigScale);
          g.strokePath();
        }
      }
    }
    drawSampleHalf(g, cx, yStart, yEnd, halfBaseW, gripW, neckStrength, fillColor, hiColor, edgeColor, isTop) {
      const tipW = halfBaseW * Math.max(0.32, 1 - neckStrength);
      const pts = [];
      if (isTop) {
        pts.push(new import_phaser.default.Math.Vector2(cx - gripW, yStart));
        pts.push(new import_phaser.default.Math.Vector2(cx + gripW, yStart));
        pts.push(new import_phaser.default.Math.Vector2(cx + tipW, yEnd - 4 * this.rigScale));
        pts.push(new import_phaser.default.Math.Vector2(cx + tipW * 0.3, yEnd + 3 * this.rigScale));
        pts.push(new import_phaser.default.Math.Vector2(cx - tipW * 0.25, yEnd - 3 * this.rigScale));
        pts.push(new import_phaser.default.Math.Vector2(cx - tipW, yEnd + 2 * this.rigScale));
      } else {
        pts.push(new import_phaser.default.Math.Vector2(cx - tipW, yStart + 2 * this.rigScale));
        pts.push(new import_phaser.default.Math.Vector2(cx - tipW * 0.25, yStart - 3 * this.rigScale));
        pts.push(new import_phaser.default.Math.Vector2(cx + tipW * 0.3, yStart + 3 * this.rigScale));
        pts.push(new import_phaser.default.Math.Vector2(cx + tipW, yStart - 2 * this.rigScale));
        pts.push(new import_phaser.default.Math.Vector2(cx + gripW, yEnd));
        pts.push(new import_phaser.default.Math.Vector2(cx - gripW, yEnd));
      }
      g.fillStyle(fillColor, 0.95);
      g.fillPoints(pts, true);
      g.lineStyle(2, edgeColor, 1);
      g.strokePoints(pts, true);
      g.fillStyle(hiColor, 0.4);
      g.fillRect(cx - tipW * 0.35, yStart + 4, tipW * 0.45, Math.max(4, yEnd - yStart - 8));
    }
    drawBeacons() {
      const g = this.beaconGfx;
      g.clear();
      const color = this.sim.phase === "fractured" || this.sim.phase === "critical" ? 15680580 : this.sim.phase === "yielding" || this.sim.phase === "necking" ? 16096779 : 3718648;
      const pulse = 0.55 + 0.45 * Math.sin(this.animTime * (this.sim.dangerRatio > 0.4 ? 14 : 4));
      const ledY = this.rigCenterY - 220 * this.rigScale;
      g.fillStyle(color, pulse);
      g.fillRoundedRect(this.rigCenterX - 42 * this.rigScale, ledY, 84 * this.rigScale, 6 * this.rigScale, 3);
    }
    spawnFractureBurst(matId) {
      const mat = MATERIALS[matId];
      const midY = (this.clampUpper.y + this.clampLower.y) * 0.5;
      const count = matId === "glass" ? 36 : 24;
      for (let i = 0; i < count; i++) {
        const angle = import_phaser.default.Math.FloatBetween(0, Math.PI * 2);
        const speed = import_phaser.default.Math.FloatBetween(90, matId === "glass" ? 380 : 280) * this.rigScale;
        const color = matId === "glass" ? i % 2 === 0 ? 10875900 : 16777215 : matId === "rubber" ? 4674921 : i % 3 === 0 ? 16707722 : i % 2 === 0 ? 16347926 : mat.highlightColor;
        this.particles.push({
          x: this.rigCenterX + import_phaser.default.Math.FloatBetween(-10, 10) * this.rigScale,
          y: midY + import_phaser.default.Math.FloatBetween(-12, 12) * this.rigScale,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40 * this.rigScale,
          size: import_phaser.default.Math.FloatBetween(2.5, matId === "glass" ? 6.5 : 5) * this.rigScale,
          color,
          alpha: 1,
          life: 0,
          maxLife: import_phaser.default.Math.FloatBetween(0.4, 0.85),
          rot: import_phaser.default.Math.FloatBetween(0, Math.PI * 2),
          vrot: import_phaser.default.Math.FloatBetween(-8, 8)
        });
      }
    }
    updateParticles(dt) {
      const g = this.fxGfx;
      g.clear();
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += 420 * this.rigScale * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        const alpha = 1 - p.life / p.maxLife;
        g.fillStyle(p.color, alpha);
        g.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size * 0.7);
      }
    }
    lerpColor(c1, c2, t) {
      const k = Math.max(0, Math.min(1, t));
      const r1 = c1 >> 16 & 255;
      const g1 = c1 >> 8 & 255;
      const b1 = c1 & 255;
      const r2 = c2 >> 16 & 255;
      const g2 = c2 >> 8 & 255;
      const b2 = c2 & 255;
      const r = Math.round(r1 + (r2 - r1) * k);
      const g = Math.round(g1 + (g2 - g1) * k);
      const b = Math.round(b1 + (b2 - b1) * k);
      return r << 16 | g << 8 | b;
    }
  };

  // src/render/StressStrainPlotter.ts
  var StressStrainPlotter = class {
    canvas;
    ctx;
    sim;
    pulseTime = 0;
    constructor(canvas, sim) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable for StressStrainPlotter");
      this.ctx = ctx;
      this.sim = sim;
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }
    }
    render(dt) {
      this.pulseTime += dt;
      this.resize();
      const ctx = this.ctx;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = this.canvas.width / dpr;
      const h = this.canvas.height / dpr;
      if (w < 40 || h < 40) return;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = "#09111d";
      ctx.fillRect(0, 0, w, h);
      const padL = 48;
      const padR = 16;
      const padT = 26;
      const padB = 34;
      const plotW = Math.max(40, w - padL - padR);
      const plotH = Math.max(40, h - padT - padB);
      const mat = MATERIALS[this.sim.materialId];
      const maxS = mat.graphMaxStrainPct;
      const maxStress = mat.graphMaxMPa;
      const toX = (strain) => padL + Math.min(maxS, Math.max(0, strain)) / maxS * plotW;
      const toY = (stress) => padT + plotH - Math.min(maxStress, Math.max(0, stress)) / maxStress * plotH;
      const elasticEndX = toX(mat.yieldStrainPct);
      const elasticGrad = ctx.createLinearGradient(padL, 0, elasticEndX, 0);
      elasticGrad.addColorStop(0, "rgba(56, 189, 248, 0.12)");
      elasticGrad.addColorStop(1, "rgba(56, 189, 248, 0.04)");
      ctx.fillStyle = elasticGrad;
      ctx.fillRect(padL, padT, Math.max(2, elasticEndX - padL), plotH);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1;
      const ySteps = 4;
      const xSteps = 5;
      for (let i = 0; i <= ySteps; i++) {
        const y = padT + plotH * i / ySteps;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();
        const val = Math.round(maxStress * (1 - i / ySteps));
        ctx.fillStyle = "#94a3b8";
        ctx.font = '11px "Chakra Petch", sans-serif';
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(`${val}`, padL - 7, y);
      }
      for (let i = 0; i <= xSteps; i++) {
        const x = padL + plotW * i / xSteps;
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + plotH);
        ctx.stroke();
        const val = maxS * i / xSteps;
        const label = maxS <= 5 ? val.toFixed(1) : `${Math.round(val)}`;
        ctx.fillStyle = "#94a3b8";
        ctx.font = '11px "Chakra Petch", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(`${label}%`, x, padT + plotH + 6);
      }
      if (this.sim.mode === "challenge") {
        const ch = this.sim.getActiveChallenge();
        const opY = toY(ch.operatingLoadMPa);
        const peakY = toY(ch.peakHazardLoadMPa);
        if (ch.operatingLoadMPa <= maxStress) {
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = "rgba(52, 211, 153, 0.75)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(padL, opY);
          ctx.lineTo(padL + plotW, opY);
          ctx.stroke();
          ctx.fillStyle = "#34d399";
          ctx.font = 'bold 10px "Chakra Petch", sans-serif';
          ctx.textAlign = "right";
          ctx.textBaseline = "bottom";
          ctx.fillText(`OP LOAD ${ch.operatingLoadMPa} MPa`, padL + plotW - 4, opY - 3);
          ctx.restore();
        }
        if (ch.peakHazardLoadMPa <= maxStress) {
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = "rgba(251, 146, 60, 0.8)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(padL, peakY);
          ctx.lineTo(padL + plotW, peakY);
          ctx.stroke();
          ctx.fillStyle = "#fb923c";
          ctx.font = 'bold 10px "Chakra Petch", sans-serif';
          ctx.textAlign = "right";
          ctx.textBaseline = "bottom";
          ctx.fillText(`PEAK ${ch.peakHazardLoadMPa} MPa`, padL + plotW - 4, peakY - 3);
          ctx.restore();
        }
      }
      ctx.save();
      ctx.setLineDash([2, 4]);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const effFrac = getEffectiveFractureStrain(mat, this.sim.fatigueDamage);
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const s = effFrac * i / steps;
        const st = evaluateEnvelopeStress(mat, s, this.sim.fatigueDamage);
        const px = toX(s);
        const py = toY(st);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
      if (mat.yieldStrengthMPa !== null && mat.id !== "rubber") {
        const yx = toX(mat.yieldStrainPct);
        const yy = toY(evaluateEnvelopeStress(mat, mat.yieldStrainPct, this.sim.fatigueDamage));
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(yx, padT);
        ctx.lineTo(yx, padT + plotH);
        ctx.stroke();
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.arc(yx, yy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 10px "Chakra Petch", sans-serif';
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillText("YIELD", Math.min(padL + plotW - 36, yx + 6), Math.max(padT + 14, yy - 4));
        ctx.restore();
      }
      const pts = this.sim.tracePoints;
      if (pts.length > 1) {
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1];
          const b = pts[i];
          ctx.beginPath();
          ctx.moveTo(toX(a.strainPct), toY(a.stressMPa));
          ctx.lineTo(toX(b.strainPct), toY(b.stressMPa));
          if (b.unloading) {
            ctx.strokeStyle = "rgba(226, 232, 240, 0.72)";
            ctx.setLineDash([4, 3]);
            ctx.lineWidth = 2;
          } else {
            ctx.setLineDash([]);
            ctx.lineWidth = 3;
            ctx.strokeStyle = b.phase === "elastic" ? "#38bdf8" : b.phase === "yielding" ? "#f59e0b" : b.phase === "necking" ? "#fb7185" : "#ef4444";
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
      if (this.sim.plasticStrainPct > 0.05 && !this.sim.fractured) {
        const px = toX(this.sim.plasticStrainPct);
        const baseY = padT + plotH;
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.moveTo(px, baseY);
        ctx.lineTo(px - 5, baseY - 7);
        ctx.lineTo(px + 5, baseY - 7);
        ctx.closePath();
        ctx.fill();
      }
      const curX = toX(this.sim.strainPct);
      const curY = toY(this.sim.stressMPa);
      if (this.sim.fractured) {
        const fx = toX(this.sim.strainPct);
        const fy = toY(this.sim.peakStressMPa);
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(fx - 6, fy - 6);
        ctx.lineTo(fx + 6, fy + 6);
        ctx.moveTo(fx + 6, fy - 6);
        ctx.lineTo(fx - 6, fy + 6);
        ctx.stroke();
        ctx.fillStyle = "#fca5a5";
        ctx.font = 'bold 11px "Chakra Petch", sans-serif';
        ctx.textAlign = fx > padL + plotW * 0.65 ? "right" : "left";
        ctx.textBaseline = "bottom";
        ctx.fillText("SNAP!", fx + (fx > padL + plotW * 0.65 ? -9 : 9), Math.max(padT + 14, fy - 6));
      } else {
        const pulse = 5 + Math.sin(this.pulseTime * 7) * 1.5;
        const dotColor = this.sim.phase === "elastic" ? "#38bdf8" : this.sim.phase === "yielding" ? "#f59e0b" : "#ef4444";
        ctx.fillStyle = dotColor;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(curX, curY, pulse + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(curX, curY, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.stroke();
      ctx.fillStyle = "#cbd5e1";
      ctx.font = 'bold 11px "Chakra Petch", sans-serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("STRESS (MPa)", padL + 4, 6);
      ctx.fillStyle = "#93c5fd";
      ctx.font = 'bold 11px "Chakra Petch", sans-serif';
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.fillText(`E = ${mat.youngsModulusGPa} GPa`, padL + plotW, 6);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = 'bold 11px "Chakra Petch", sans-serif';
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText("STRAIN (%)", padL + plotW, h - 3);
      if (elasticEndX - padL > 38) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.75)";
        ctx.font = 'bold 9px "Chakra Petch", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText("ELASTIC", (padL + elasticEndX) * 0.5, padT + 4);
      }
      ctx.restore();
    }
  };

  // src/ui/LabUI.ts
  var LabUI = class {
    sim;
    audio;
    onUnlockAudio;
    // Cached DOM references
    titleOverlay;
    hudRoot;
    modeFreeBtn;
    modeChallengeBtn;
    scoreBadge;
    muteBtn;
    vocabBtn;
    tutorialBtn;
    matButtons = /* @__PURE__ */ new Map();
    matSummaryEl;
    metricStressEl;
    metricStrainEl;
    metricPlasticEl;
    metricPhaseEl;
    loadSlider;
    pullBtn;
    minusBtn;
    plusBtn;
    releaseBtn;
    resetBtn;
    overloadBtn;
    fatigueBtn;
    freeControlsRow;
    challengePanel;
    challengeTabsEl;
    challengeBriefEl;
    challengeSpecsEl;
    certifyBtn;
    challengeResultBox;
    tutorialBanner;
    tutorialTitleEl;
    tutorialTextEl;
    vocabModal;
    vocabTitleEl;
    vocabTaglineEl;
    vocabBodyEl;
    vocabExampleEl;
    glossaryModal;
    glossaryListEl;
    vocabQueue = [];
    activeVocabId = null;
    isDraggingSlider = false;
    constructor(sim, audio, onUnlockAudio) {
      this.sim = sim;
      this.audio = audio;
      this.onUnlockAudio = onUnlockAudio;
      this.bindDOM();
      this.bindEvents();
      this.renderSnapshot(this.sim.getSnapshot());
    }
    $(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing DOM element #${id}`);
      return el;
    }
    bindDOM() {
      this.titleOverlay = this.$("title-overlay");
      this.hudRoot = this.$("hud-root");
      this.modeFreeBtn = this.$("btn-mode-free");
      this.modeChallengeBtn = this.$("btn-mode-challenge");
      this.scoreBadge = this.$("score-badge");
      this.muteBtn = this.$("btn-mute");
      this.vocabBtn = this.$("btn-glossary");
      this.tutorialBtn = this.$("btn-tutorial");
      const matGrid = this.$("material-grid");
      matGrid.innerHTML = "";
      for (const id of MATERIAL_ORDER) {
        const m = MATERIALS[id];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mat-btn";
        btn.dataset.material = id;
        btn.innerHTML = `
        <span class="mat-dot" style="background:${m.accentCss}"></span>
        <span class="mat-info">
          <span class="mat-name">${m.shortName}</span>
          <span class="mat-sub">${m.ductilityClass}</span>
        </span>
      `;
        btn.addEventListener("click", () => {
          this.onUnlockAudio();
          this.sim.selectMaterial(id);
        });
        matGrid.appendChild(btn);
        this.matButtons.set(id, btn);
      }
      this.matSummaryEl = this.$("material-summary");
      this.metricStressEl = this.$("metric-stress");
      this.metricStrainEl = this.$("metric-strain");
      this.metricPlasticEl = this.$("metric-plastic");
      this.metricPhaseEl = this.$("metric-phase");
      this.loadSlider = this.$("load-slider");
      this.pullBtn = this.$("btn-pull");
      this.minusBtn = this.$("btn-minus");
      this.plusBtn = this.$("btn-plus");
      this.releaseBtn = this.$("btn-release");
      this.resetBtn = this.$("btn-reset");
      this.overloadBtn = this.$("btn-overload");
      this.fatigueBtn = this.$("btn-fatigue");
      this.freeControlsRow = this.$("free-controls");
      this.challengePanel = this.$("challenge-panel");
      this.challengeTabsEl = this.$("challenge-tabs");
      this.challengeBriefEl = this.$("challenge-brief");
      this.challengeSpecsEl = this.$("challenge-specs");
      this.certifyBtn = this.$("btn-certify");
      this.challengeResultBox = this.$("challenge-result");
      this.tutorialBanner = this.$("tutorial-banner");
      this.tutorialTitleEl = this.$("tutorial-title");
      this.tutorialTextEl = this.$("tutorial-text");
      this.vocabModal = this.$("vocab-modal");
      this.vocabTitleEl = this.$("vocab-title");
      this.vocabTaglineEl = this.$("vocab-tagline");
      this.vocabBodyEl = this.$("vocab-body");
      this.vocabExampleEl = this.$("vocab-example");
      this.glossaryModal = this.$("glossary-modal");
      this.glossaryListEl = this.$("glossary-list");
      this.challengeTabsEl.innerHTML = "";
      for (const ch of CHALLENGES) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ch-tab";
        btn.dataset.challenge = ch.id;
        btn.textContent = ch.shortTitle;
        btn.addEventListener("click", () => {
          this.onUnlockAudio();
          this.sim.selectChallenge(ch.id);
        });
        this.challengeTabsEl.appendChild(btn);
      }
    }
    bindEvents() {
      this.$("btn-start-lab").addEventListener("click", () => {
        this.onUnlockAudio();
        this.sim.startLab(false);
      });
      this.$("btn-start-skip").addEventListener("click", () => {
        this.onUnlockAudio();
        this.sim.startLab(true);
      });
      this.modeFreeBtn.addEventListener("click", () => {
        this.onUnlockAudio();
        this.sim.setMode("free");
      });
      this.modeChallengeBtn.addEventListener("click", () => {
        this.onUnlockAudio();
        this.sim.setMode("challenge");
      });
      this.muteBtn.addEventListener("click", () => {
        this.onUnlockAudio();
        const muted = this.audio.toggleMute();
        this.sim.muted = muted;
        this.muteBtn.textContent = muted ? "SOUND: OFF" : "SOUND: ON";
      });
      this.vocabBtn.addEventListener("click", () => {
        this.onUnlockAudio();
        this.openGlossary();
      });
      this.tutorialBtn.addEventListener("click", () => {
        this.onUnlockAudio();
        this.sim.replayTutorial();
      });
      const startPull = (e) => {
        e.preventDefault();
        this.onUnlockAudio();
        this.sim.setPulling(true);
      };
      const stopPull = () => {
        this.sim.setPulling(false);
      };
      this.pullBtn.addEventListener("pointerdown", startPull);
      window.addEventListener("pointerup", stopPull);
      window.addEventListener("pointercancel", stopPull);
      this.plusBtn.addEventListener("click", () => {
        this.onUnlockAudio();
        this.sim.nudgeStrain(0.06);
      });
      this.minusBtn.addEventListener("click", () => {
        this.onUnlockAudio();
        this.sim.nudgeStrain(-0.06);
      });
      this.loadSlider.addEventListener("pointerdown", () => {
        this.onUnlockAudio();
        this.isDraggingSlider = true;
      });
      this.loadSlider.addEventListener("input", () => {
        this.onUnlockAudio();
        const v = parseFloat(this.loadSlider.value) / 100;
        this.sim.setTargetSlider(v);
      });
      window.addEventListener("pointerup", () => {
        this.isDraggingSlider = false;
      });
      this.releaseBtn.addEventListener("click", () => {
        this.onUnlockAudio();
        this.sim.releaseLoad();
      });
      this.resetBtn.addEventListener("click", () => {
        this.onUnlockAudio();
        this.sim.resetSample();
      });
      this.overloadBtn.addEventListener("click", () => {
        this.onUnlockAudio();
        this.sim.triggerOverloadSpike();
      });
      this.fatigueBtn.addEventListener("click", () => {
        this.onUnlockAudio();
        this.sim.triggerFatigueCycling();
      });
      this.certifyBtn.addEventListener("click", () => {
        this.onUnlockAudio();
        this.sim.runChallengeCertification();
      });
      this.$("btn-skip-tutorial").addEventListener("click", () => {
        this.onUnlockAudio();
        this.sim.skipTutorial();
      });
      this.$("btn-vocab-close").addEventListener("click", () => {
        this.onUnlockAudio();
        this.audio.play("click");
        this.closeVocabModal();
      });
      this.$("btn-glossary-close").addEventListener("click", () => {
        this.onUnlockAudio();
        this.audio.play("click");
        this.glossaryModal.classList.add("hidden");
      });
      window.addEventListener("keydown", (e) => {
        if (this.sim.screen !== "playing") return;
        if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
          if (!this.activeVocabId && this.glossaryModal.classList.contains("hidden")) {
            e.preventDefault();
            this.onUnlockAudio();
            this.sim.setPulling(true);
          }
        } else if (e.code === "ArrowDown" || e.code === "KeyS") {
          e.preventDefault();
          this.onUnlockAudio();
          this.sim.releaseLoad();
        } else if (e.code === "KeyR") {
          this.onUnlockAudio();
          this.sim.resetSample();
        } else if (e.code === "Escape") {
          if (this.activeVocabId) this.closeVocabModal();
          this.glossaryModal.classList.add("hidden");
        }
      });
      window.addEventListener("keyup", (e) => {
        if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
          this.sim.setPulling(false);
        }
      });
      this.sim.on("state", (snap) => this.renderSnapshot(snap));
      this.sim.on("vocab", (vocabId) => this.enqueueVocab(vocabId));
      this.sim.on("challenge_result", (res) => this.renderChallengeResult(res));
    }
    renderSnapshot(snap) {
      if (snap.screen === "title") {
        this.titleOverlay.classList.remove("hidden");
        this.hudRoot.classList.add("hidden");
        return;
      }
      this.titleOverlay.classList.add("hidden");
      this.hudRoot.classList.remove("hidden");
      this.modeFreeBtn.classList.toggle("active", snap.mode === "free");
      this.modeChallengeBtn.classList.toggle("active", snap.mode === "challenge");
      this.freeControlsRow.classList.toggle("hidden", snap.mode !== "free");
      this.challengePanel.classList.toggle("hidden", snap.mode !== "challenge");
      this.scoreBadge.textContent = `SCORE ${snap.score} \u2022 ${snap.completedChallenges.length}/${CHALLENGES.length} CERTIFIED`;
      for (const [id, btn] of this.matButtons) {
        btn.classList.toggle("active", id === snap.materialId);
      }
      const mat = MATERIALS[snap.materialId];
      this.matSummaryEl.textContent = `${mat.name} \u2014 ${mat.summary}`;
      this.metricStressEl.textContent = `${snap.stressMPa.toFixed(0)} MPa`;
      this.metricStrainEl.textContent = `${snap.strainPct.toFixed(snap.strainPct < 10 ? 2 : 1)}%`;
      this.metricPlasticEl.textContent = `${snap.plasticStrainPct.toFixed(2)}%`;
      const phaseText = snap.phase === "fractured" ? "FRACTURED" : snap.phase === "critical" ? "CRITICAL!" : snap.phase === "necking" ? "NECKING" : snap.phase === "yielding" ? "YIELDING" : "ELASTIC";
      this.metricPhaseEl.textContent = phaseText;
      this.metricPhaseEl.dataset.phase = snap.phase;
      if (!this.isDraggingSlider) {
        const effFrac = getEffectiveFractureStrain(mat, snap.fatigueDamage);
        const pct = Math.min(100, Math.max(0, snap.strainPct / Math.max(0.01, effFrac) * 100));
        this.loadSlider.value = pct.toFixed(1);
      }
      const controlsLocked = snap.fractured || snap.isAutoTesting;
      this.pullBtn.disabled = controlsLocked;
      this.plusBtn.disabled = controlsLocked;
      this.minusBtn.disabled = controlsLocked;
      this.loadSlider.disabled = controlsLocked;
      this.releaseBtn.disabled = controlsLocked || snap.strainPct <= snap.plasticStrainPct + 0.01;
      this.overloadBtn.disabled = controlsLocked;
      this.fatigueBtn.disabled = controlsLocked;
      this.pullBtn.classList.toggle("pulling", snap.isPulling);
      this.resetBtn.classList.toggle("highlight-reset", snap.fractured);
      if (snap.tutorialActive && snap.mode === "free" && snap.tutorialStepIndex < TUTORIAL_STEPS.length) {
        const step = TUTORIAL_STEPS[snap.tutorialStepIndex];
        this.tutorialBanner.classList.remove("hidden");
        this.tutorialTitleEl.textContent = step.title;
        this.tutorialTextEl.textContent = step.instruction;
      } else {
        this.tutorialBanner.classList.add("hidden");
      }
      if (snap.mode === "challenge") {
        const ch = this.sim.getActiveChallenge();
        const tabs = this.challengeTabsEl.querySelectorAll(".ch-tab");
        tabs.forEach((t) => {
          const cid = t.dataset.challenge ?? "";
          t.classList.toggle("active", cid === ch.id);
          t.classList.toggle("done", snap.completedChallenges.includes(cid));
        });
        this.challengeBriefEl.textContent = ch.brief;
        const specPills = [
          `Load: ${ch.operatingLoadMPa} MPa`,
          `Safety Factor: \u2265 ${ch.requiredSafetyFactor}\xD7`,
          `Hazard: ${ch.hazardLabel}`
        ];
        if (ch.maxDensityGCm3) specPills.push(`Weight: \u2264 ${ch.maxDensityGCm3} g/cm\xB3`);
        if (ch.minTempC) specPills.push(`Heat: \u2265 ${ch.minTempC}\xB0C`);
        if (ch.requiresDuctileWarning) specPills.push("Must Bend (Ductile)");
        this.challengeSpecsEl.innerHTML = specPills.map((s) => `<span class="spec-pill">${s}</span>`).join("");
        this.certifyBtn.disabled = snap.isAutoTesting;
        this.certifyBtn.textContent = snap.isAutoTesting ? "RUNNING TEST..." : `TEST ${mat.shortName.toUpperCase()} FOR MISSION`;
        if (!snap.lastChallengeResult) {
          this.challengeResultBox.classList.add("hidden");
        }
      }
    }
    renderChallengeResult(res) {
      this.challengeResultBox.classList.remove("hidden");
      this.challengeResultBox.classList.toggle("pass", res.passed);
      this.challengeResultBox.classList.toggle("fail", !res.passed);
      const listHtml = res.reasons.map((r) => `<li>${r}</li>`).join("");
      this.challengeResultBox.innerHTML = `
      <div class="res-head">${res.headline} (Safety Factor: ${res.safetyFactorAchieved.toFixed(2)}\xD7)</div>
      <ul class="res-list">${listHtml}</ul>
    `;
    }
    enqueueVocab(vocabId) {
      if (!VOCAB_ENTRIES[vocabId]) return;
      if (this.activeVocabId === vocabId || this.vocabQueue.includes(vocabId)) return;
      this.vocabQueue.push(vocabId);
      if (!this.activeVocabId) {
        this.showNextVocab();
      }
    }
    showNextVocab() {
      const nextId = this.vocabQueue.shift();
      if (!nextId) {
        this.activeVocabId = null;
        this.vocabModal.classList.add("hidden");
        this.sim.paused = false;
        return;
      }
      const entry = VOCAB_ENTRIES[nextId];
      this.activeVocabId = nextId;
      this.sim.isPulling = false;
      this.sim.paused = true;
      this.vocabTitleEl.textContent = entry.term;
      this.vocabTitleEl.style.color = entry.color;
      this.vocabTaglineEl.textContent = entry.tagline;
      this.vocabBodyEl.textContent = entry.plainDefinition;
      this.vocabExampleEl.textContent = entry.realWorldExample;
      this.vocabModal.classList.remove("hidden");
    }
    closeVocabModal() {
      this.activeVocabId = null;
      this.showNextVocab();
    }
    openGlossary() {
      const unlocked = this.sim.unlockedVocab;
      this.glossaryListEl.innerHTML = VOCAB_ORDER.map((id) => {
        const e = VOCAB_ENTRIES[id];
        const badge = unlocked.has(id) ? '<span class="g-badge">DISCOVERED</span>' : "";
        return `
        <div class="glossary-item">
          <div class="g-head">
            <span class="g-term" style="color:${e.color}">${e.term}</span>
            ${badge}
          </div>
          <div class="g-def">${e.plainDefinition}</div>
          <div class="g-ex"><strong>Real-World Example:</strong> ${e.realWorldExample}</div>
        </div>
      `;
      }).join("");
      this.glossaryModal.classList.remove("hidden");
    }
  };

  // src/main.ts
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const sim = new TensileSim();
    const audio = new LabAudio();
    const rigScene = new RigScene();
    rigScene.bindSim(sim);
    const unlockAudio = () => {
      audio.unlockAndStart();
    };
    sim.on("sfx", (key, opts) => {
      audio.play(key, opts);
    });
    const graphCanvas = document.getElementById("stress-strain-canvas");
    const plotter = new StressStrainPlotter(graphCanvas, sim);
    new LabUI(sim, audio, unlockAudio);
    const container = document.getElementById("phaser-root");
    if (!container) throw new Error("Missing #phaser-root");
    const phaserGame = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: container,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0b1220",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [rigScene]
    });
    phaserGame.events.once("ready", () => {
      const canvas = phaserGame.canvas;
      if (canvas) {
        canvas.style.touchAction = "none";
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          sim.paused = true;
        });
        canvas.addEventListener("webglcontextrestored", () => {
          sim.paused = false;
        });
      }
    });
    let prevGpA = false;
    let prevGpB = false;
    let prevGpX = false;
    const pollGamepad = () => {
      if (sim.screen !== "playing" || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const gp = pads?.[0];
      if (!gp) return;
      const aPressed = gp.buttons[0]?.pressed || (gp.buttons[7]?.value ?? 0) > 0.35;
      const bPressed = gp.buttons[1]?.pressed ?? false;
      const xPressed = gp.buttons[2]?.pressed ?? false;
      if (aPressed && !prevGpA) {
        unlockAudio();
        sim.setPulling(true);
      } else if (!aPressed && prevGpA) {
        sim.setPulling(false);
      }
      if (bPressed && !prevGpB) {
        unlockAudio();
        sim.releaseLoad();
      }
      if (xPressed && !prevGpX) {
        unlockAudio();
        sim.resetSample();
      }
      prevGpA = aPressed;
      prevGpB = bPressed;
      prevGpX = xPressed;
    };
    let lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1e3, 0.05);
      lastTime = now;
      pollGamepad();
      sim.step(dt);
      plotter.render(dt);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const handle = {
      get state() {
        return {
          screen: sim.screen,
          score: sim.score,
          lives: sim.fractured ? 0 : 1,
          player: {
            material: sim.materialId,
            stressMPa: Number(sim.stressMPa.toFixed(2)),
            strainPct: Number(sim.strainPct.toFixed(3)),
            phase: sim.phase,
            fractured: sim.fractured,
            mode: sim.mode
          },
          completedChallenges: sim.completedChallenges.size,
          tutorialActive: sim.tutorialActive,
          tutorialStep: sim.tutorialStepIndex
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        plotter.render(dt);
      },
      pause() {
        sim.paused = true;
      },
      resume() {
        sim.paused = false;
      },
      startLab() {
        sim.startLab(false);
      },
      selectMaterial(id) {
        sim.selectMaterial(id);
      },
      setPulling(pulling) {
        sim.setPulling(pulling);
      },
      releaseLoad() {
        sim.releaseLoad();
      },
      resetSample() {
        sim.resetSample();
      },
      startChallenge(id) {
        sim.selectChallenge(id);
      },
      runCertification() {
        sim.runChallengeCertification();
      }
    };
    window.game = handle;
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTN2MTB3Qi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9kYXRhL21hdGVyaWFscy50cyIsICIuLi9zcmMvZGF0YS9lZHVjYXRpb24udHMiLCAiLi4vc3JjL3NpbXVsYXRpb24vVGVuc2lsZVNpbS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvL0xhYkF1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvUmlnU2NlbmUudHMiLCAiLi4vc3JjL3JlbmRlci9TdHJlc3NTdHJhaW5QbG90dGVyLnRzIiwgIi4uL3NyYy91aS9MYWJVSS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgVGVuc2lsZVNpbSB9IGZyb20gJy4vc2ltdWxhdGlvbi9UZW5zaWxlU2ltJztcbmltcG9ydCB7IExhYkF1ZGlvIH0gZnJvbSAnLi9hdWRpby9MYWJBdWRpbyc7XG5pbXBvcnQgeyBSaWdTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1JpZ1NjZW5lJztcbmltcG9ydCB7IFN0cmVzc1N0cmFpblBsb3R0ZXIgfSBmcm9tICcuL3JlbmRlci9TdHJlc3NTdHJhaW5QbG90dGVyJztcbmltcG9ydCB7IExhYlVJIH0gZnJvbSAnLi91aS9MYWJVSSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVIYW5kbGUsIE1hdGVyaWFsSWQgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHNcbiAgfVxuXG4gIGNvbnN0IHNpbSA9IG5ldyBUZW5zaWxlU2ltKCk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG4gIGNvbnN0IHJpZ1NjZW5lID0gbmV3IFJpZ1NjZW5lKCk7XG4gIHJpZ1NjZW5lLmJpbmRTaW0oc2ltKTtcblxuICBjb25zdCB1bmxvY2tBdWRpbyA9ICgpID0+IHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICB9O1xuXG4gIHNpbS5vbignc2Z4JywgKGtleSwgb3B0cykgPT4ge1xuICAgIGF1ZGlvLnBsYXkoa2V5LCBvcHRzKTtcbiAgfSk7XG5cbiAgY29uc3QgZ3JhcGhDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RyZXNzLXN0cmFpbi1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgY29uc3QgcGxvdHRlciA9IG5ldyBTdHJlc3NTdHJhaW5QbG90dGVyKGdyYXBoQ2FudmFzLCBzaW0pO1xuICBuZXcgTGFiVUkoc2ltLCBhdWRpbywgdW5sb2NrQXVkaW8pO1xuXG4gIGNvbnN0IGNvbnRhaW5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaGFzZXItcm9vdCcpO1xuICBpZiAoIWNvbnRhaW5lcikgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICNwaGFzZXItcm9vdCcpO1xuXG4gIGNvbnN0IHBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogY29udGFpbmVyLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGIxMjIwJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbcmlnU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIHNhZmVseVxuICBwaGFzZXJHYW1lLmV2ZW50cy5vbmNlKCdyZWFkeScsICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBwaGFzZXJHYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuc3R5bGUudG91Y2hBY3Rpb24gPSAnbm9uZSc7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc2ltLnBhdXNlZCA9IHRydWU7XG4gICAgICB9KTtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRyZXN0b3JlZCcsICgpID0+IHtcbiAgICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBIYXJkd2FyZSBnYW1lcGFkIHBvbGxpbmcgc3RhdGVcbiAgbGV0IHByZXZHcEEgPSBmYWxzZTtcbiAgbGV0IHByZXZHcEIgPSBmYWxzZTtcbiAgbGV0IHByZXZHcFggPSBmYWxzZTtcblxuICBjb25zdCBwb2xsR2FtZXBhZCA9ICgpID0+IHtcbiAgICBpZiAoc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICFuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCk7XG4gICAgY29uc3QgZ3AgPSBwYWRzPy5bMF07XG4gICAgaWYgKCFncCkgcmV0dXJuO1xuICAgIGNvbnN0IGFQcmVzc2VkID0gZ3AuYnV0dG9uc1swXT8ucHJlc3NlZCB8fCAoZ3AuYnV0dG9uc1s3XT8udmFsdWUgPz8gMCkgPiAwLjM1O1xuICAgIGNvbnN0IGJQcmVzc2VkID0gZ3AuYnV0dG9uc1sxXT8ucHJlc3NlZCA/PyBmYWxzZTtcbiAgICBjb25zdCB4UHJlc3NlZCA9IGdwLmJ1dHRvbnNbMl0/LnByZXNzZWQgPz8gZmFsc2U7XG5cbiAgICBpZiAoYVByZXNzZWQgJiYgIXByZXZHcEEpIHtcbiAgICAgIHVubG9ja0F1ZGlvKCk7XG4gICAgICBzaW0uc2V0UHVsbGluZyh0cnVlKTtcbiAgICB9IGVsc2UgaWYgKCFhUHJlc3NlZCAmJiBwcmV2R3BBKSB7XG4gICAgICBzaW0uc2V0UHVsbGluZyhmYWxzZSk7XG4gICAgfVxuICAgIGlmIChiUHJlc3NlZCAmJiAhcHJldkdwQikge1xuICAgICAgdW5sb2NrQXVkaW8oKTtcbiAgICAgIHNpbS5yZWxlYXNlTG9hZCgpO1xuICAgIH1cbiAgICBpZiAoeFByZXNzZWQgJiYgIXByZXZHcFgpIHtcbiAgICAgIHVubG9ja0F1ZGlvKCk7XG4gICAgICBzaW0ucmVzZXRTYW1wbGUoKTtcbiAgICB9XG4gICAgcHJldkdwQSA9IGFQcmVzc2VkO1xuICAgIHByZXZHcEIgPSBiUHJlc3NlZDtcbiAgICBwcmV2R3BYID0geFByZXNzZWQ7XG4gIH07XG5cbiAgLy8gTWFpbiBmaXhlZC1zdGVwIHNpbXVsYXRpb24gJiBwbG90dGVyIGxvb3BcbiAgbGV0IGxhc3RUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gIGNvbnN0IHRpY2sgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKChub3cgLSBsYXN0VGltZSkgLyAxMDAwLCAwLjA1KTtcbiAgICBsYXN0VGltZSA9IG5vdztcbiAgICBwb2xsR2FtZXBhZCgpO1xuICAgIHNpbS5zdGVwKGR0KTtcbiAgICBwbG90dGVyLnJlbmRlcihkdCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9O1xuICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG5cbiAgLy8gVHlwZWQgd2luZG93LmdhbWUgZGVidWcgJiBwbGF5dGVzdCBoYW5kbGVcbiAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNjcmVlbjogc2ltLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IHNpbS5zY29yZSxcbiAgICAgICAgbGl2ZXM6IHNpbS5mcmFjdHVyZWQgPyAwIDogMSxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgbWF0ZXJpYWw6IHNpbS5tYXRlcmlhbElkLFxuICAgICAgICAgIHN0cmVzc01QYTogTnVtYmVyKHNpbS5zdHJlc3NNUGEudG9GaXhlZCgyKSksXG4gICAgICAgICAgc3RyYWluUGN0OiBOdW1iZXIoc2ltLnN0cmFpblBjdC50b0ZpeGVkKDMpKSxcbiAgICAgICAgICBwaGFzZTogc2ltLnBoYXNlLFxuICAgICAgICAgIGZyYWN0dXJlZDogc2ltLmZyYWN0dXJlZCxcbiAgICAgICAgICBtb2RlOiBzaW0ubW9kZSxcbiAgICAgICAgfSxcbiAgICAgICAgY29tcGxldGVkQ2hhbGxlbmdlczogc2ltLmNvbXBsZXRlZENoYWxsZW5nZXMuc2l6ZSxcbiAgICAgICAgdHV0b3JpYWxBY3RpdmU6IHNpbS50dXRvcmlhbEFjdGl2ZSxcbiAgICAgICAgdHV0b3JpYWxTdGVwOiBzaW0udHV0b3JpYWxTdGVwSW5kZXgsXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2ltLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgICAgcGxvdHRlci5yZW5kZXIoZHQpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzaW0ucGF1c2VkID0gdHJ1ZTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICB9LFxuICAgIHN0YXJ0TGFiKCkge1xuICAgICAgc2ltLnN0YXJ0TGFiKGZhbHNlKTtcbiAgICB9LFxuICAgIHNlbGVjdE1hdGVyaWFsKGlkOiBNYXRlcmlhbElkKSB7XG4gICAgICBzaW0uc2VsZWN0TWF0ZXJpYWwoaWQpO1xuICAgIH0sXG4gICAgc2V0UHVsbGluZyhwdWxsaW5nOiBib29sZWFuKSB7XG4gICAgICBzaW0uc2V0UHVsbGluZyhwdWxsaW5nKTtcbiAgICB9LFxuICAgIHJlbGVhc2VMb2FkKCkge1xuICAgICAgc2ltLnJlbGVhc2VMb2FkKCk7XG4gICAgfSxcbiAgICByZXNldFNhbXBsZSgpIHtcbiAgICAgIHNpbS5yZXNldFNhbXBsZSgpO1xuICAgIH0sXG4gICAgc3RhcnRDaGFsbGVuZ2UoaWQ6IHN0cmluZykge1xuICAgICAgc2ltLnNlbGVjdENoYWxsZW5nZShpZCk7XG4gICAgfSxcbiAgICBydW5DZXJ0aWZpY2F0aW9uKCkge1xuICAgICAgc2ltLnJ1bkNoYWxsZW5nZUNlcnRpZmljYXRpb24oKTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xufVxuXG5ib290KCk7XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IHR5cGUgeyBNYXRlcmlhbElkLCBNYXRlcmlhbFNwZWMsIFNhbXBsZVBoYXNlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTUFURVJJQUxTOiBSZWNvcmQ8TWF0ZXJpYWxJZCwgTWF0ZXJpYWxTcGVjPiA9IHtcbiAgc3RlZWw6IHtcbiAgICBpZDogJ3N0ZWVsJyxcbiAgICBuYW1lOiAnU3RydWN0dXJhbCBTdGVlbCAoQTM2KScsXG4gICAgc2hvcnROYW1lOiAnU3RlZWwnLFxuICAgIHN1YnRpdGxlOiAnSGlnaCBTdHJlbmd0aCBcdTIwMjIgRHVjdGlsZScsXG4gICAgeW91bmdzTW9kdWx1c0dQYTogMjAwLFxuICAgIHlpZWxkU3RyZW5ndGhNUGE6IDI1MCxcbiAgICB1dHNNUGE6IDQ1MCxcbiAgICB5aWVsZFN0cmFpblBjdDogMS41LCAvLyBTY2FsZWQgc2xpZ2h0bHkgb24gY2hhcnQgZm9yIGNsZWFyIGVsYXN0aWMtc2xvcGUgdmlzaWJpbGl0eVxuICAgIHV0c1N0cmFpblBjdDogMTYuMCxcbiAgICBmcmFjdHVyZVN0cmFpblBjdDogMjQuMCxcbiAgICBkZW5zaXR5R0NtMzogNy44NSxcbiAgICBtYXhUZW1wQzogNjAwLFxuICAgIGR1Y3RpbGl0eUNsYXNzOiAnRHVjdGlsZScsXG4gICAgZ3JhcGhNYXhNUGE6IDUyMCxcbiAgICBncmFwaE1heFN0cmFpblBjdDogMjgsXG4gICAgdmlzdWFsTWF4VHJhdmVsOiAwLjcyLFxuICAgIG1heE5lY2tpbmc6IDAuNDQsXG4gICAgYmFzZUNvbG9yOiAweDdiOGVhMyxcbiAgICBoaWdobGlnaHRDb2xvcjogMHhkMGRmZWQsXG4gICAgZWRnZUNvbG9yOiAweDNiNDg1NixcbiAgICBhY2NlbnRDc3M6ICcjNjBhNWZhJyxcbiAgICBzdW1tYXJ5OiAnU3VwZXIgc3RpZmYgYW5kIHZlcnkgc3Ryb25nLiBTdHJldGNoZXMgYW5kIHZpc2libHkgbmFycm93cyAobmVja3MpIGxvbmcgYmVmb3JlIHNuYXBwaW5nXHUyMDE0Z2l2aW5nIGVuZ2luZWVycyBhIGNsZWFyIHdhcm5pbmchJyxcbiAgfSxcbiAgYWx1bWludW06IHtcbiAgICBpZDogJ2FsdW1pbnVtJyxcbiAgICBuYW1lOiAnQWVyb3NwYWNlIEFsdW1pbnVtICg2MDYxKScsXG4gICAgc2hvcnROYW1lOiAnQWx1bWludW0nLFxuICAgIHN1YnRpdGxlOiAnTGlnaHR3ZWlnaHQgXHUyMDIyIER1Y3RpbGUnLFxuICAgIHlvdW5nc01vZHVsdXNHUGE6IDcwLFxuICAgIHlpZWxkU3RyZW5ndGhNUGE6IDI3NSxcbiAgICB1dHNNUGE6IDMxMCxcbiAgICB5aWVsZFN0cmFpblBjdDogMi4yLFxuICAgIHV0c1N0cmFpblBjdDogMTAuNSxcbiAgICBmcmFjdHVyZVN0cmFpblBjdDogMTUuMCxcbiAgICBkZW5zaXR5R0NtMzogMi43MCxcbiAgICBtYXhUZW1wQzogMzAwLFxuICAgIGR1Y3RpbGl0eUNsYXNzOiAnRHVjdGlsZScsXG4gICAgZ3JhcGhNYXhNUGE6IDM4MCxcbiAgICBncmFwaE1heFN0cmFpblBjdDogMTgsXG4gICAgdmlzdWFsTWF4VHJhdmVsOiAwLjU2LFxuICAgIG1heE5lY2tpbmc6IDAuMzQsXG4gICAgYmFzZUNvbG9yOiAweGI4YzdkNCxcbiAgICBoaWdobGlnaHRDb2xvcjogMHhmMWY2ZmEsXG4gICAgZWRnZUNvbG9yOiAweDYyNzM4MixcbiAgICBhY2NlbnRDc3M6ICcjMzhiZGY4JyxcbiAgICBzdW1tYXJ5OiAnQWxtb3N0IDNcdTAwRDcgbGlnaHRlciB0aGFuIHN0ZWVsIHdpdGggaGlnaCB5aWVsZCBzdHJlbmd0aCBhbmQgcmVsaWFibGUgZHVjdGlsZSBiZW5kXHUyMDE0aWRlYWwgZm9yIGFpcmNyYWZ0IHdpbmdzIScsXG4gIH0sXG4gIGdsYXNzOiB7XG4gICAgaWQ6ICdnbGFzcycsXG4gICAgbmFtZTogJ0Jvcm9zaWxpY2F0ZSBHbGFzcyAoQ2VyYW1pYyknLFxuICAgIHNob3J0TmFtZTogJ0dsYXNzJyxcbiAgICBzdWJ0aXRsZTogJ0hlYXRwcm9vZiBcdTIwMjIgQnJpdHRsZScsXG4gICAgeW91bmdzTW9kdWx1c0dQYTogNjUsXG4gICAgeWllbGRTdHJlbmd0aE1QYTogbnVsbCxcbiAgICB1dHNNUGE6IDE4MCxcbiAgICB5aWVsZFN0cmFpblBjdDogMC44NSxcbiAgICB1dHNTdHJhaW5QY3Q6IDAuODUsXG4gICAgZnJhY3R1cmVTdHJhaW5QY3Q6IDAuODUsXG4gICAgZGVuc2l0eUdDbTM6IDIuMjMsXG4gICAgbWF4VGVtcEM6IDEyMDAsXG4gICAgZHVjdGlsaXR5Q2xhc3M6ICdCcml0dGxlJyxcbiAgICBncmFwaE1heE1QYTogMjQwLFxuICAgIGdyYXBoTWF4U3RyYWluUGN0OiA0LjAsXG4gICAgdmlzdWFsTWF4VHJhdmVsOiAwLjE0LFxuICAgIG1heE5lY2tpbmc6IDAuMCxcbiAgICBiYXNlQ29sb3I6IDB4NjdkNGU4LFxuICAgIGhpZ2hsaWdodENvbG9yOiAweGRjZjhmZixcbiAgICBlZGdlQ29sb3I6IDB4MWU2YzdkLFxuICAgIGFjY2VudENzczogJyMyMmQzZWUnLFxuICAgIHN1bW1hcnk6ICdSaWdpZCBhbmQgd2l0aHN0YW5kcyBleHRyZW1lIGhlYXQgdXAgdG8gMTIwMFx1MDBCMEMsIGJ1dCBoYXMgemVybyBwbGFzdGljIGJlbmRcdTIwMTRpdCBzbmFwcyBzdWRkZW5seSB3aXRoIG5vIHdhcm5pbmchJyxcbiAgfSxcbiAgcnViYmVyOiB7XG4gICAgaWQ6ICdydWJiZXInLFxuICAgIG5hbWU6ICdWdWxjYW5pemVkIFJ1YmJlcicsXG4gICAgc2hvcnROYW1lOiAnUnViYmVyJyxcbiAgICBzdWJ0aXRsZTogJ0h5cGVyLUVsYXN0aWMgXHUyMDIyIFN0cmV0Y2h5JyxcbiAgICB5b3VuZ3NNb2R1bHVzR1BhOiAwLjA1LFxuICAgIHlpZWxkU3RyZW5ndGhNUGE6IDE4LjUsXG4gICAgdXRzTVBhOiAyMi4wLFxuICAgIHlpZWxkU3RyYWluUGN0OiAxMjUuMCxcbiAgICB1dHNTdHJhaW5QY3Q6IDE0Ni4wLFxuICAgIGZyYWN0dXJlU3RyYWluUGN0OiAxNTAuMCxcbiAgICBkZW5zaXR5R0NtMzogMS4yMCxcbiAgICBtYXhUZW1wQzogMTIwLFxuICAgIGR1Y3RpbGl0eUNsYXNzOiAnRWxhc3RvbWVyJyxcbiAgICBncmFwaE1heE1QYTogMjgsXG4gICAgZ3JhcGhNYXhTdHJhaW5QY3Q6IDE2NSxcbiAgICB2aXN1YWxNYXhUcmF2ZWw6IDAuOTYsXG4gICAgbWF4TmVja2luZzogMC4yNCxcbiAgICBiYXNlQ29sb3I6IDB4M2I0MDRjLFxuICAgIGhpZ2hsaWdodENvbG9yOiAweDY5NzI4NSxcbiAgICBlZGdlQ29sb3I6IDB4MWIxZTI2LFxuICAgIGFjY2VudENzczogJyNmNTllMGInLFxuICAgIHN1bW1hcnk6ICdVbHRyYS1sb3cgc3RpZmZuZXNzIGxldHMgaXQgc3RyZXRjaCBvdmVyIDEyMCUgYW5kIHN0aWxsIHNuYXAgcmlnaHQgYmFjayB0byBpdHMgb3JpZ2luYWwgc2hhcGUgdW50aWwgc3VkZGVuIGZhaWx1cmUuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBNQVRFUklBTF9PUkRFUjogTWF0ZXJpYWxJZFtdID0gWydzdGVlbCcsICdhbHVtaW51bScsICdnbGFzcycsICdydWJiZXInXTtcblxuLyoqXG4gKiBFdmFsdWF0ZXMgdGhlIHZpcmdpbiBsb2FkaW5nIGVudmVsb3BlIHN0cmVzcyAoTVBhKSBhdCBhIGdpdmVuIHN0cmFpbiAoJSkuXG4gKiBBY2NvdW50cyBmb3IgZmF0aWd1ZURhbWFnZSAoMC4uMSkgd2hpY2ggbG93ZXJzIGZyYWN0dXJlIGR1Y3RpbGl0eSBhbmQgVVRTIHNsaWdodGx5LlxuICovXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVFbnZlbG9wZVN0cmVzcyhcbiAgbWF0OiBNYXRlcmlhbFNwZWMsXG4gIHN0cmFpblBjdDogbnVtYmVyLFxuICBmYXRpZ3VlRGFtYWdlOiBudW1iZXJcbik6IG51bWJlciB7XG4gIGNvbnN0IHMgPSBNYXRoLm1heCgwLCBzdHJhaW5QY3QpO1xuICBjb25zdCBkbWdGYWN0b3IgPSBNYXRoLm1heCgwLjU1LCAxIC0gZmF0aWd1ZURhbWFnZSAqIDAuNDIpO1xuICBjb25zdCBlZmZVdHMgPSBtYXQudXRzTVBhICogZG1nRmFjdG9yO1xuXG4gIGlmIChtYXQuaWQgPT09ICdnbGFzcycpIHtcbiAgICBjb25zdCBzbG9wZSA9IG1hdC51dHNNUGEgLyBtYXQuZnJhY3R1cmVTdHJhaW5QY3Q7XG4gICAgcmV0dXJuIE1hdGgubWluKGVmZlV0cywgcyAqIHNsb3BlKTtcbiAgfVxuXG4gIGlmIChtYXQuaWQgPT09ICdydWJiZXInKSB7XG4gICAgLy8gQ2xhc3NpYyBlbGFzdG9tZXIgSi1jdXJ2ZTogZ2VudGxlIGluaXRpYWwgc2xvcGUsIHN0aWZmZW5pbmcgbmVhciB1bHRpbWF0ZSBzdHJldGNoXG4gICAgY29uc3QgdSA9IE1hdGgubWluKDEuMDUsIHMgLyBtYXQuZnJhY3R1cmVTdHJhaW5QY3QpO1xuICAgIGNvbnN0IGJhc2UgPSBtYXQudXRzTVBhICogKDAuNDUgKiB1ICsgMC4xNSAqIE1hdGguc2luKHUgKiBNYXRoLlBJKSArIDAuNTUgKiBNYXRoLnBvdyh1LCAzLjIpKTtcbiAgICByZXR1cm4gTWF0aC5taW4oZWZmVXRzLCBiYXNlICogZG1nRmFjdG9yKTtcbiAgfVxuXG4gIC8vIER1Y3RpbGUgbWV0YWxzIChTdGVlbCAmIEFsdW1pbnVtKVxuICBjb25zdCB5aWVsZFMgPSBtYXQueWllbGRTdHJlbmd0aE1QYSA/PyBtYXQudXRzTVBhO1xuICBjb25zdCBlZmZZaWVsZCA9IHlpZWxkUyAqIE1hdGgubWF4KDAuNzUsIDEgLSBmYXRpZ3VlRGFtYWdlICogMC4yMik7XG5cbiAgaWYgKHMgPD0gbWF0LnlpZWxkU3RyYWluUGN0KSB7XG4gICAgcmV0dXJuIChlZmZZaWVsZCAvIG1hdC55aWVsZFN0cmFpblBjdCkgKiBzO1xuICB9XG5cbiAgY29uc3QgZWZmVXRzU3RyYWluID0gbWF0LnV0c1N0cmFpblBjdCAqIE1hdGgubWF4KDAuNjUsIDEgLSBmYXRpZ3VlRGFtYWdlICogMC4zKTtcbiAgaWYgKHMgPD0gZWZmVXRzU3RyYWluKSB7XG4gICAgLy8gU21vb3RoIHN0cmFpbiBoYXJkZW5pbmcgY3VydmUgZnJvbSB5aWVsZCB0byBVVFNcbiAgICBjb25zdCB0ID0gKHMgLSBtYXQueWllbGRTdHJhaW5QY3QpIC8gTWF0aC5tYXgoMC4wMSwgZWZmVXRzU3RyYWluIC0gbWF0LnlpZWxkU3RyYWluUGN0KTtcbiAgICBjb25zdCBjdXJ2ZSA9IDEgLSBNYXRoLnBvdygxIC0gdCwgMi4yKTtcbiAgICByZXR1cm4gZWZmWWllbGQgKyAoZWZmVXRzIC0gZWZmWWllbGQpICogY3VydmU7XG4gIH1cblxuICAvLyBOZWNraW5nIC8gZW5naW5lZXJpbmcgc3RyZXNzIGRyb3AgZnJvbSBVVFMgdG8gZnJhY3R1cmVcbiAgY29uc3QgZWZmRnJhY1N0cmFpbiA9IGdldEVmZmVjdGl2ZUZyYWN0dXJlU3RyYWluKG1hdCwgZmF0aWd1ZURhbWFnZSk7XG4gIGNvbnN0IHQgPSBNYXRoLm1pbigxLCAocyAtIGVmZlV0c1N0cmFpbikgLyBNYXRoLm1heCgwLjAxLCBlZmZGcmFjU3RyYWluIC0gZWZmVXRzU3RyYWluKSk7XG4gIGNvbnN0IGRyb3BSYXRpbyA9IG1hdC5pZCA9PT0gJ3N0ZWVsJyA/IDAuMTggOiAwLjE0O1xuICByZXR1cm4gZWZmVXRzICogKDEgLSBkcm9wUmF0aW8gKiB0ICogdCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRFZmZlY3RpdmVGcmFjdHVyZVN0cmFpbihtYXQ6IE1hdGVyaWFsU3BlYywgZmF0aWd1ZURhbWFnZTogbnVtYmVyKTogbnVtYmVyIHtcbiAgLy8gQnJpdHRsZSBnbGFzcyBpcyBleHRyYSBzZW5zaXRpdmUgdG8gZmF0aWd1ZSBtaWNyby1jcmFja3NcbiAgY29uc3Qgc2Vuc2l0aXZpdHkgPSBtYXQuaWQgPT09ICdnbGFzcycgPyAwLjU1IDogbWF0LmlkID09PSAncnViYmVyJyA/IDAuMjggOiAwLjM1O1xuICByZXR1cm4gTWF0aC5tYXgobWF0LnlpZWxkU3RyYWluUGN0ICogMC41NSwgbWF0LmZyYWN0dXJlU3RyYWluUGN0ICogKDEgLSBmYXRpZ3VlRGFtYWdlICogc2Vuc2l0aXZpdHkpKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldEVsYXN0aWNTbG9wZU1QYVBlclBjdChtYXQ6IE1hdGVyaWFsU3BlYyk6IG51bWJlciB7XG4gIGlmIChtYXQuaWQgPT09ICdydWJiZXInKSB7XG4gICAgcmV0dXJuIChtYXQueWllbGRTdHJlbmd0aE1QYSA/PyAxOCkgLyBtYXQueWllbGRTdHJhaW5QY3Q7XG4gIH1cbiAgY29uc3QgcmVmU3RyZXNzID0gbWF0LnlpZWxkU3RyZW5ndGhNUGEgPz8gbWF0LnV0c01QYTtcbiAgcmV0dXJuIHJlZlN0cmVzcyAvIG1hdC55aWVsZFN0cmFpblBjdDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNsYXNzaWZ5UGhhc2UoXG4gIG1hdDogTWF0ZXJpYWxTcGVjLFxuICBzdHJhaW5QY3Q6IG51bWJlcixcbiAgcGVha1N0cmFpblBjdDogbnVtYmVyLFxuICBmcmFjdHVyZWQ6IGJvb2xlYW4sXG4gIGZhdGlndWVEYW1hZ2U6IG51bWJlclxuKTogU2FtcGxlUGhhc2Uge1xuICBpZiAoZnJhY3R1cmVkKSByZXR1cm4gJ2ZyYWN0dXJlZCc7XG4gIGNvbnN0IGVmZkZyYWMgPSBnZXRFZmZlY3RpdmVGcmFjdHVyZVN0cmFpbihtYXQsIGZhdGlndWVEYW1hZ2UpO1xuICBjb25zdCByYXRpbyA9IHN0cmFpblBjdCAvIE1hdGgubWF4KDAuMDEsIGVmZkZyYWMpO1xuXG4gIGlmIChyYXRpbyA+PSAwLjg0KSByZXR1cm4gJ2NyaXRpY2FsJztcbiAgaWYgKG1hdC5pZCA9PT0gJ2dsYXNzJykge1xuICAgIHJldHVybiByYXRpbyA+PSAwLjcyID8gJ2NyaXRpY2FsJyA6ICdlbGFzdGljJztcbiAgfVxuICBpZiAobWF0LmlkID09PSAncnViYmVyJykge1xuICAgIGlmIChzdHJhaW5QY3QgPj0gbWF0LnlpZWxkU3RyYWluUGN0KSByZXR1cm4gJ2NyaXRpY2FsJztcbiAgICByZXR1cm4gJ2VsYXN0aWMnO1xuICB9XG4gIGlmIChzdHJhaW5QY3QgPj0gbWF0LnV0c1N0cmFpblBjdCAqIE1hdGgubWF4KDAuNjUsIDEgLSBmYXRpZ3VlRGFtYWdlICogMC4zKSkge1xuICAgIHJldHVybiAnbmVja2luZyc7XG4gIH1cbiAgaWYgKHBlYWtTdHJhaW5QY3QgPiBtYXQueWllbGRTdHJhaW5QY3QgfHwgc3RyYWluUGN0ID4gbWF0LnlpZWxkU3RyYWluUGN0KSB7XG4gICAgcmV0dXJuICd5aWVsZGluZyc7XG4gIH1cbiAgcmV0dXJuICdlbGFzdGljJztcbn1cbiIsICJpbXBvcnQgdHlwZSB7IENoYWxsZW5nZVNwZWMsIFR1dG9yaWFsU3RlcCwgVm9jYWJFbnRyeSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFZPQ0FCX0VOVFJJRVM6IFJlY29yZDxzdHJpbmcsIFZvY2FiRW50cnk+ID0ge1xuICBlbGFzdGljX2xpbWl0OiB7XG4gICAgaWQ6ICdlbGFzdGljX2xpbWl0JyxcbiAgICB0ZXJtOiAnRWxhc3RpYyBMaW1pdCAoQm91bmNlLUJhY2sgWm9uZSknLFxuICAgIHRhZ2xpbmU6ICdTdHJldGNoIGl0LCBsZXQgZ28sIGFuZCBpdCBzbmFwcyByaWdodCBiYWNrIScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1RoZSBFbGFzdGljIFJlZ2lvbiBpcyB0aGUgc3RyYWlnaHQgc3RhcnRpbmcgc2xvcGUgb2YgdGhlIGdyYXBoLiBBcyBsb25nIGFzIHlvdSBzdGF5IGJlbG93IHRoZSBFbGFzdGljIExpbWl0LCB0aGUgbWF0ZXJpYWwgYWN0cyBsaWtlIGEgc3ByaW5nXHUyMDE0d2hlbiB5b3UgcmVsZWFzZSB0aGUgcHVsbCwgaXQgcmV0dXJucyB0byBpdHMgZXhhY3Qgb3JpZ2luYWwgbGVuZ3RoIHdpdGggemVybyBwZXJtYW5lbnQgZGFtYWdlLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdBIHRyYW1wb2xpbmUgc3ByaW5nIG9yIGEgYnJpZGdlIGJlYW0gZmxleGluZyBzbGlnaHRseSB3aGVuIGEgdHJ1Y2sgZHJpdmVzIG92ZXIgaXQsIHRoZW4gYm91bmNpbmcgc3RyYWlnaHQgYmFjay4nLFxuICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gIH0sXG4gIHlvdW5nc19tb2R1bHVzOiB7XG4gICAgaWQ6ICd5b3VuZ3NfbW9kdWx1cycsXG4gICAgdGVybTogXCJZb3VuZydzIE1vZHVsdXMgKFN0aWZmbmVzcylcIixcbiAgICB0YWdsaW5lOiAnSG93IHN0ZWVwIHRoZSBlbGFzdGljIGhpbGwgaXMhJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICBcIllvdW5nJ3MgTW9kdWx1cyBtZWFzdXJlcyBob3cgc3RpZmYgYSBtYXRlcmlhbCBpc1x1MjAxNGl0IGlzIGxpdGVyYWxseSB0aGUgc2xvcGUgb2YgdGhlIHN0cmFpZ2h0IEVsYXN0aWMgbGluZSAoU3RyZXNzIGRpdmlkZWQgYnkgU3RyYWluKS4gQSBzdGVlcCBsaW5lIGxpa2UgU3RlZWwgKDIwMCBHUGEpIG1lYW5zIGl0IHRha2VzIGh1Z2UgZm9yY2UgdG8gc3RyZXRjaCBpdCBldmVuIGEgdGlueSBiaXQuIEEgZmxhdCBsaW5lIGxpa2UgUnViYmVyICgwLjA1IEdQYSkgbWVhbnMgaXQgc3RyZXRjaGVzIGVhc2lseS5cIixcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0NvbXBhcmluZyBhIHN0ZWVsIGNyb3diYXIgKGhpZ2ggc3RpZmZuZXNzKSB0byBhIHJ1YmJlciByZXNpc3RhbmNlIGJhbmQgKGxvdyBzdGlmZm5lc3MpLicsXG4gICAgY29sb3I6ICcjODE4Y2Y4JyxcbiAgfSxcbiAgeWllbGRfc3RyZW5ndGg6IHtcbiAgICBpZDogJ3lpZWxkX3N0cmVuZ3RoJyxcbiAgICB0ZXJtOiAnWWllbGQgUG9pbnQgJiBQbGFzdGljIERlZm9ybWF0aW9uJyxcbiAgICB0YWdsaW5lOiAnVGhlIHBvaW50IG9mIG5vIHJldHVybiEnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdUaGUgWWllbGQgUG9pbnQgaXMgdGhlIGV4YWN0IHN0cmVzcyB3aGVyZSBhIG1hdGVyaWFsIHN0b3BzIGJvdW5jaW5nIGJhY2sgYW5kIHN0YXJ0cyBwZXJtYW5lbnRseSBiZW5kaW5nIG9yIHN0cmV0Y2hpbmcuIEVuZ2luZWVycyBjYWxsIHRoaXMgcGVybWFuZW50IHN0cmV0Y2ggXCJwbGFzdGljIGRlZm9ybWF0aW9uLlwiIElmIHlvdSByZWxlYXNlIHRoZSBsb2FkIGFmdGVyIHlpZWxkaW5nLCB0aGUgc2FtcGxlIHN0YXlzIGxvbmdlciBmb3JldmVyIScsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdCZW5kaW5nIGEgbWV0YWwgcGFwZXJjbGlwIHRvbyBmYXJcdTIwMTRpdCBzdGF5cyBiZW50IGluc3RlYWQgb2Ygc3ByaW5naW5nIGJhY2sgc3RyYWlnaHQuJyxcbiAgICBjb2xvcjogJyNmNTllMGInLFxuICB9LFxuICBkdWN0aWxlX3ZzX2JyaXR0bGU6IHtcbiAgICBpZDogJ2R1Y3RpbGVfdnNfYnJpdHRsZScsXG4gICAgdGVybTogJ0R1Y3RpbGUgdnMuIEJyaXR0bGUgTWF0ZXJpYWxzJyxcbiAgICB0YWdsaW5lOiAnV2FybmluZyBiZW5kIHZzLiBzdWRkZW4gc25hcCEnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdEdWN0aWxlIG1hdGVyaWFscyAobGlrZSBTdGVlbCBhbmQgQWx1bWludW0pIHN0cmV0Y2ggYW5kIHRoaW4gb3V0IChcIm5lY2tcIikgdmlzaWJseSBiZWZvcmUgc25hcHBpbmcsIGdpdmluZyBwZW9wbGUgdGltZSB0byBzcG90IGRhbmdlci4gQnJpdHRsZSBtYXRlcmlhbHMgKGxpa2UgR2xhc3MgYW5kIENlcmFtaWNzKSBkbyBub3QgYmVuZCBwZXJtYW5lbnRseSBhdCBhbGxcdTIwMTR0aGV5IGhvbGQgcmlnaWQgYW5kIHRoZW4gc2hhdHRlciBzdWRkZW5seS4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnQ2FyIGJ1bXBlcnMgYW5kIGFpcnBsYW5lIHdpbmdzIHVzZSBkdWN0aWxlIG1ldGFscyBzbyB0aGV5IGJlbmQgYW5kIGFic29yYiBlbmVyZ3kgaW5zdGVhZCBvZiBzaGF0dGVyaW5nIGxpa2UgYSBnbGFzcyBtdWcuJyxcbiAgICBjb2xvcjogJyNmNDNmNWUnLFxuICB9LFxuICBzYWZldHlfZmFjdG9yOiB7XG4gICAgaWQ6ICdzYWZldHlfZmFjdG9yJyxcbiAgICB0ZXJtOiAnU2FmZXR5IEZhY3RvciAmIE92ZXJsb2FkIFNwaWtlcycsXG4gICAgdGFnbGluZTogJ0J1aWxkaW5nIGluIGFuIGV4dHJhIHN0cmVuZ3RoIGN1c2hpb24uJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBTYWZldHkgRmFjdG9yIGNvbXBhcmVzIGEgbWF0ZXJpYWxcdTIwMTlzIGJyZWFraW5nIG9yIHlpZWxkIHN0cmVuZ3RoIHRvIHRoZSBub3JtYWwgZXZlcnlkYXkgbG9hZCAoU3RyZW5ndGggXHUwMEY3IE5vcm1hbCBMb2FkKS4gQSBTYWZldHkgRmFjdG9yIG9mIDIuMCBtZWFucyB0aGUgcGFydCBjYW4gaGFuZGxlIGRvdWJsZSBpdHMgbm9ybWFsIHdlaWdodFx1MjAxNHByb3RlY3Rpbmcgc3RydWN0dXJlcyBmcm9tIHVuZXhwZWN0ZWQgT3ZlcmxvYWQgU3Bpa2VzIScsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdFbGV2YXRvciBjYWJsZXMgYXJlIGJ1aWx0IHdpdGggYSBTYWZldHkgRmFjdG9yIG9mIDggdG8gMTIgc28gdGhleSBzdGF5IHNhZmUgZXZlbiBkdXJpbmcgc3VkZGVuIGpvbHRzLicsXG4gICAgY29sb3I6ICcjMzRkMzk5JyxcbiAgfSxcbiAgZmF0aWd1ZV9jeWNsaW5nOiB7XG4gICAgaWQ6ICdmYXRpZ3VlX2N5Y2xpbmcnLFxuICAgIHRlcm06ICdGYXRpZ3VlIEN5Y2xpbmcgKFJlcGVhdGVkIFN0cmVzcyknLFxuICAgIHRhZ2xpbmU6ICdUaW55IHdhdmVzIGNhbiBhZGQgdXAgdG8gYmlnIGNyYWNrcy4nLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdFdmVuIGlmIGEgc2luZ2xlIHB1bGwgaXMgdG9vIHdlYWsgdG8gYnJlYWsgYSBwYXJ0LCBwdWxsaW5nIGFuZCByZWxlYXNpbmcgaXQgb3ZlciBhbmQgb3ZlciAoRmF0aWd1ZSBDeWNsaW5nKSBjcmVhdGVzIG1pY3Jvc2NvcGljIGNyYWNrcy4gT3ZlciB0aW1lLCBmYXRpZ3VlIGxvd2VycyBob3cgbXVjaCBsb2FkIHRoZSBtYXRlcmlhbCBjYW4gc2FmZWx5IHN1cnZpdmUuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0ZsZXhpbmcgYSBtZXRhbCB0YWIgb24gYSBzb2RhIGNhbiBiYWNrIGFuZCBmb3J0aCB1bnRpbCBpdCBzbmFwc1x1MjAxNGV2ZW4gdGhvdWdoIG9uZSBiZW5kIHdhc25cdTIwMTl0IGVub3VnaCB0byBicmVhayBpdC4nLFxuICAgIGNvbG9yOiAnI2ZiOTIzYycsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgVk9DQUJfT1JERVIgPSBbXG4gICdlbGFzdGljX2xpbWl0JyxcbiAgJ3lvdW5nc19tb2R1bHVzJyxcbiAgJ3lpZWxkX3N0cmVuZ3RoJyxcbiAgJ2R1Y3RpbGVfdnNfYnJpdHRsZScsXG4gICdzYWZldHlfZmFjdG9yJyxcbiAgJ2ZhdGlndWVfY3ljbGluZycsXG5dO1xuXG5leHBvcnQgY29uc3QgQ0hBTExFTkdFUzogQ2hhbGxlbmdlU3BlY1tdID0gW1xuICB7XG4gICAgaWQ6ICdhaXJwbGFuZV93aW5nJyxcbiAgICB0aXRsZTogJ01pc3Npb24gMTogQWlycGxhbmUgV2luZyBTcGFyJyxcbiAgICBzaG9ydFRpdGxlOiAnQWlycGxhbmUgV2luZycsXG4gICAgYXBwbGljYXRpb246ICdDb21tZXJjaWFsIEpldCBXaW5nIFN0cnVjdHVyZScsXG4gICAgYnJpZWY6XG4gICAgICAnQ2VydGlmeSBhIGxpZ2h0d2VpZ2h0LCBkdWN0aWxlIHNwYXIgdGhhdCBjYXJyaWVzIDE0MCBNUGEgaW4gZmxpZ2h0IChTYWZldHkgRmFjdG9yIFx1MjI2NSAxLjgpLCBzdXJ2aXZlcyByZXBlYXRlZCB0dXJidWxlbmNlIGZhdGlndWUgd2F2ZXMsIGFuZCBiZW5kcyB2aXNpYmx5IGJlZm9yZSBicmVha2luZy4nLFxuICAgIG9wZXJhdGluZ0xvYWRNUGE6IDE0MCxcbiAgICByZXF1aXJlZFNhZmV0eUZhY3RvcjogMS44LFxuICAgIHBlYWtIYXphcmRMb2FkTVBhOiAyMTUsXG4gICAgbWF4RGVuc2l0eUdDbTM6IDQuMCxcbiAgICBtaW5UZW1wQzogbnVsbCxcbiAgICByZXF1aXJlc0R1Y3RpbGVXYXJuaW5nOiB0cnVlLFxuICAgIG1heE9wZXJhdGluZ1N0cmFpblBjdDogNS4wLFxuICAgIGhhemFyZDogJ2ZhdGlndWUnLFxuICAgIGhhemFyZExhYmVsOiAnRmF0aWd1ZSBDeWNsaW5nIChUdXJidWxlbmNlKScsXG4gICAgaGF6YXJkRGVzY3JpcHRpb246ICc1IHJhcGlkIGFlcm9keW5hbWljIHN0cmVzcyB3YXZlcyB0ZXN0IGZvciBtaWNyby1mcmFjdHVyZXMuJyxcbiAgICBpZGVhbE1hdGVyaWFsOiAnYWx1bWludW0nLFxuICAgIHN1Y2Nlc3NOb3RlOlxuICAgICAgJ0Flcm9zcGFjZSBBbHVtaW51bSBwYXNzZXMhIEl0IGlzIG5lYXJseSAzXHUwMEQ3IGxpZ2h0ZXIgdGhhbiBTdGVlbCwgY2xlYXJzIHRoZSAxLjhcdTAwRDcgU2FmZXR5IEZhY3Rvciwgc2hydWdzIG9mZiB0dXJidWxlbmNlIGZhdGlndWUsIGFuZCBiZW5kcyBkdWN0aWx5IGFzIGEgc2FmZXR5IHdhcm5pbmcuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3VzcGVuc2lvbl9jYWJsZScsXG4gICAgdGl0bGU6ICdNaXNzaW9uIDI6IFN1c3BlbnNpb24gQnJpZGdlIENhYmxlJyxcbiAgICBzaG9ydFRpdGxlOiAnQnJpZGdlIENhYmxlJyxcbiAgICBhcHBsaWNhdGlvbjogJ0hhcmJvciBTdXNwZW5zaW9uIEJyaWRnZScsXG4gICAgYnJpZWY6XG4gICAgICAnQ2VydGlmeSBhIGhpZ2gtc3RyZW5ndGggY2FibGUgcmF0ZWQgZm9yIDIwMCBNUGEgbm9ybWFsIHRyYWZmaWMgdGhhdCBzdXJ2aXZlcyBhIHN1ZGRlbiAzNTAgTVBhIFBlYWsgU3RyZXNzIE92ZXJsb2FkIHNwaWtlIHdpdGhvdXQgc25hcHBpbmdcdTIwMTR3aXRoIGR1Y3RpbGUgd2FybmluZyEnLFxuICAgIG9wZXJhdGluZ0xvYWRNUGE6IDIwMCxcbiAgICByZXF1aXJlZFNhZmV0eUZhY3RvcjogMS43NSxcbiAgICBwZWFrSGF6YXJkTG9hZE1QYTogMzUwLFxuICAgIG1heERlbnNpdHlHQ20zOiBudWxsLFxuICAgIG1pblRlbXBDOiBudWxsLFxuICAgIHJlcXVpcmVzRHVjdGlsZVdhcm5pbmc6IHRydWUsXG4gICAgbWF4T3BlcmF0aW5nU3RyYWluUGN0OiAxMi4wLFxuICAgIGhhemFyZDogJ292ZXJsb2FkJyxcbiAgICBoYXphcmRMYWJlbDogJ1BlYWsgU3RyZXNzIE92ZXJsb2FkIFNwaWtlJyxcbiAgICBoYXphcmREZXNjcmlwdGlvbjogJ0Egc3VkZGVuIGZyZWlnaHQgKyBzdG9ybSB3aW5kIHN1cmdlIHNwaWtlcyB0ZW5zaW9uIHRvIDM1MCBNUGEhJyxcbiAgICBpZGVhbE1hdGVyaWFsOiAnc3RlZWwnLFxuICAgIHN1Y2Nlc3NOb3RlOlxuICAgICAgJ1N0cnVjdHVyYWwgU3RlZWwgcGFzc2VzISBJdHMgNDUwIE1QYSB1bHRpbWF0ZSBzdHJlbmd0aCBhbmQgZHVjdGlsZSB0b3VnaG5lc3MgYWJzb3JiIHRoZSAzNTAgTVBhIG92ZXJsb2FkIHNwaWtlIHdoZXJlIEFsdW1pbnVtIHNuYXBzIGFuZCBHbGFzcyBzaGF0dGVycy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdoZWF0X3NoaWVsZCcsXG4gICAgdGl0bGU6ICdNaXNzaW9uIDM6IFRoZXJtYWwgSGVhdCBTaGllbGQgUGFuZWwnLFxuICAgIHNob3J0VGl0bGU6ICdIZWF0IFNoaWVsZCcsXG4gICAgYXBwbGljYXRpb246ICdTcGFjZWNyYWZ0IFJlLUVudHJ5IFRpbGUnLFxuICAgIGJyaWVmOlxuICAgICAgJ0NlcnRpZnkgYW4gdWx0cmEtcmlnaWQgdGlsZSB0aGF0IHN1cnZpdmVzIDEwMDBcdTAwQjBDIHJlLWVudHJ5IGhlYXQgYW5kIGhvbGRzIDExMCBNUGEgYWVyb2R5bmFtaWMgcHJlc3N1cmUgd2l0aCB1bmRlciAxJSBmbGV4LiBSZW1lbWJlcjogYnJpdHRsZSBtYXRlcmlhbHMgbmVlZCBzdHJpY3Qgc2FmZXR5IG1hcmdpbnMhJyxcbiAgICBvcGVyYXRpbmdMb2FkTVBhOiAxMTAsXG4gICAgcmVxdWlyZWRTYWZldHlGYWN0b3I6IDEuNSxcbiAgICBwZWFrSGF6YXJkTG9hZE1QYTogMTI1LFxuICAgIG1heERlbnNpdHlHQ20zOiA0LjUsXG4gICAgbWluVGVtcEM6IDEwMDAsXG4gICAgcmVxdWlyZXNEdWN0aWxlV2FybmluZzogZmFsc2UsXG4gICAgbWF4T3BlcmF0aW5nU3RyYWluUGN0OiAxLjAsXG4gICAgaGF6YXJkOiAndGhlcm1hbF9wdWxzZScsXG4gICAgaGF6YXJkTGFiZWw6ICcxMDAwXHUwMEIwQyBUaGVybWFsICsgUHJlc3N1cmUgUHVsc2UnLFxuICAgIGhhemFyZERlc2NyaXB0aW9uOiAnRXh0cmVtZSByZS1lbnRyeSBoZWF0IHRlc3RzIHRoZXJtYWwgcmF0aW5nIGFuZCBicml0dGxlIHNhZmV0eSBsaW1pdHMuJyxcbiAgICBpZGVhbE1hdGVyaWFsOiAnZ2xhc3MnLFxuICAgIHN1Y2Nlc3NOb3RlOlxuICAgICAgJ0Jvcm9zaWxpY2F0ZSBHbGFzcyAvIENlcmFtaWMgcGFzc2VzISBNZXRhbHMgc29mdGVuIGFuZCBtZWx0IGJlbG93IDEwMDBcdTAwQjBDLiBCZWNhdXNlIEdsYXNzIGlzIGJyaXR0bGUgd2l0aCB6ZXJvIHlpZWxkIHdhcm5pbmcsIGVuZ2luZWVycyBtdXN0IGtlZXAgc3RyZXNzIHN0cmljdGx5IGJlbG93IDE4MCBNUGEhJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwW10gPSBbXG4gIHtcbiAgICBpZDogJ3B1bGxfZWxhc3RpYycsXG4gICAgdGl0bGU6ICdTdGVwIDEgb2YgNDogQXBwbHkgVGVuc2lsZSBMb2FkJyxcbiAgICBpbnN0cnVjdGlvbjpcbiAgICAgICdIb2xkIHRoZSBQVUxMIExPQUQgYnV0dG9uIChvciBwcmVzcyBTUEFDRSAvIFVQIGFycm93KSB0byBzdHJldGNoIHRoZSBTdGVlbCBzYW1wbGUgaW50byB0aGUgY3lhbiBFbGFzdGljIFpvbmUgKGFyb3VuZCAxMDBcdTIwMTMxODAgTVBhKS4nLFxuICAgIHRhcmdldEhpbnQ6ICdIb2xkIFBVTEwgTE9BRCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JlbGVhc2VfYm91bmNlJyxcbiAgICB0aXRsZTogJ1N0ZXAgMiBvZiA0OiBUZXN0IEVsYXN0aWMgQm91bmNlLUJhY2snLFxuICAgIGluc3RydWN0aW9uOlxuICAgICAgJ05vdyBwcmVzcyBSRUxFQVNFIExPQUQhIEJlY2F1c2UgeW91IHN0YXllZCBiZWxvdyB0aGUgWWllbGQgUG9pbnQsIHdhdGNoIHRoZSBzYW1wbGUgc3ByaW5nIGFsbCB0aGUgd2F5IGJhY2sgdG8gMCUgc3RyYWluLicsXG4gICAgdGFyZ2V0SGludDogJ1ByZXNzIFJFTEVBU0UgTE9BRCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nyb3NzX3lpZWxkJyxcbiAgICB0aXRsZTogJ1N0ZXAgMyBvZiA0OiBDcm9zcyB0aGUgWWllbGQgUG9pbnQnLFxuICAgIGluc3RydWN0aW9uOlxuICAgICAgJ0hvbGQgUFVMTCBMT0FEIGFnYWluXHUyMDE0dGhpcyB0aW1lIHBhc3QgMjUwIE1QYSEgV2F0Y2ggdGhlIGdyYXBoIGJlbmQgYXQgdGhlIFlpZWxkIFBvaW50IGFuZCBzZWUgdGhlIHN0ZWVsIGJlZ2luIHRvIHRoaW4gKG5lY2spIGluIHRoZSBtaWRkbGUuJyxcbiAgICB0YXJnZXRIaW50OiAnUHVsbCBwYXN0IDI1MCBNUGEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb21wbGV0ZV9sYWInLFxuICAgIHRpdGxlOiAnU3RlcCA0IG9mIDQ6IEJyZWFrIEl0IG9yIFN0YXJ0IE1pc3Npb25zIScsXG4gICAgaW5zdHJ1Y3Rpb246XG4gICAgICAnS2VlcCBwdWxsaW5nIHVudGlsIGl0IHR1cm5zIGdsb3dpbmcgcmVkIGFuZCBzbmFwc1x1MjAxNG9yIHRhcCBDSEFMTEVOR0VTIGFib3ZlIHRvIGNlcnRpZnkgbWF0ZXJpYWxzIGZvciByZWFsLXdvcmxkIHdpbmdzLCBicmlkZ2VzLCBhbmQgaGVhdCBzaGllbGRzIScsXG4gICAgdGFyZ2V0SGludDogJ1NuYXAgc2FtcGxlIG9yIHRyeSBDaGFsbGVuZ2VzJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7XG4gIGNsYXNzaWZ5UGhhc2UsXG4gIGV2YWx1YXRlRW52ZWxvcGVTdHJlc3MsXG4gIGdldEVmZmVjdGl2ZUZyYWN0dXJlU3RyYWluLFxuICBnZXRFbGFzdGljU2xvcGVNUGFQZXJQY3QsXG4gIE1BVEVSSUFMUyxcbn0gZnJvbSAnLi4vZGF0YS9tYXRlcmlhbHMnO1xuaW1wb3J0IHsgQ0hBTExFTkdFUywgVFVUT1JJQUxfU1RFUFMgfSBmcm9tICcuLi9kYXRhL2VkdWNhdGlvbic7XG5pbXBvcnQgdHlwZSB7XG4gIENoYWxsZW5nZUV2YWxSZXN1bHQsXG4gIENoYWxsZW5nZVNwZWMsXG4gIEdhbWVNb2RlLFxuICBIYXphcmRUeXBlLFxuICBNYXRlcmlhbElkLFxuICBTYW1wbGVQaGFzZSxcbiAgU2NyZWVuU3RhdGUsXG4gIFNpbVNuYXBzaG90LFxuICBTdHJlc3NTdHJhaW5Qb2ludCxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHR5cGUgeyBTZnhLZXkgfSBmcm9tICcuLi9hdWRpby9MYWJBdWRpbyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltRXZlbnRzIHtcbiAgc3RhdGU6IChzbmFwOiBTaW1TbmFwc2hvdCkgPT4gdm9pZDtcbiAgc2Z4OiAoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHJhdGU/OiBudW1iZXI7IHZvbHVtZT86IG51bWJlcjsgbWluR2FwTXM/OiBudW1iZXIgfSkgPT4gdm9pZDtcbiAgc25hcDogKG1hdGVyaWFsSWQ6IE1hdGVyaWFsSWQsIHN0cmVzc01QYTogbnVtYmVyLCBzdHJhaW5QY3Q6IG51bWJlcikgPT4gdm9pZDtcbiAgdm9jYWI6ICh2b2NhYklkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIGNoYWxsZW5nZV9yZXN1bHQ6IChyZXM6IENoYWxsZW5nZUV2YWxSZXN1bHQpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBUZW5zaWxlU2ltIGV4dGVuZHMgRXZlbnRFbWl0dGVyPFNpbUV2ZW50cz4ge1xuICBwdWJsaWMgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHB1YmxpYyBtb2RlOiBHYW1lTW9kZSA9ICdmcmVlJztcbiAgcHVibGljIG1hdGVyaWFsSWQ6IE1hdGVyaWFsSWQgPSAnc3RlZWwnO1xuXG4gIHB1YmxpYyBzdHJhaW5QY3QgPSAwO1xuICBwdWJsaWMgc3RyZXNzTVBhID0gMDtcbiAgcHVibGljIHBlYWtTdHJhaW5QY3QgPSAwO1xuICBwdWJsaWMgcGVha1N0cmVzc01QYSA9IDA7XG4gIHB1YmxpYyBwbGFzdGljU3RyYWluUGN0ID0gMDtcbiAgcHVibGljIHBoYXNlOiBTYW1wbGVQaGFzZSA9ICdlbGFzdGljJztcbiAgcHVibGljIHlpZWxkQ3Jvc3NlZCA9IGZhbHNlO1xuICBwdWJsaWMgZnJhY3R1cmVkID0gZmFsc2U7XG4gIHB1YmxpYyBkYW5nZXJSYXRpbyA9IDA7XG4gIHB1YmxpYyBuZWNraW5nUmF0aW8gPSAwO1xuXG4gIHB1YmxpYyBmYXRpZ3VlQ3ljbGVzID0gMDtcbiAgcHVibGljIGZhdGlndWVEYW1hZ2UgPSAwO1xuICBwdWJsaWMgYWN0aXZlSGF6YXJkOiBIYXphcmRUeXBlID0gJ25vbmUnO1xuICBwdWJsaWMgaGF6YXJkVGltZXIgPSAwO1xuXG4gIHB1YmxpYyBpc1B1bGxpbmcgPSBmYWxzZTtcbiAgcHVibGljIGlzUmVsZWFzaW5nID0gZmFsc2U7XG4gIHB1YmxpYyBpc0F1dG9UZXN0aW5nID0gZmFsc2U7XG4gIHB1YmxpYyBwYXVzZWQgPSBmYWxzZTtcblxuICBwdWJsaWMgYWN0aXZlQ2hhbGxlbmdlSWQ6IHN0cmluZyA9IENIQUxMRU5HRVNbMF0uaWQ7XG4gIHB1YmxpYyBjb21wbGV0ZWRDaGFsbGVuZ2VzOiBTZXQ8c3RyaW5nPiA9IG5ldyBTZXQoKTtcbiAgcHVibGljIGxhc3RDaGFsbGVuZ2VSZXN1bHQ6IENoYWxsZW5nZUV2YWxSZXN1bHQgfCBudWxsID0gbnVsbDtcbiAgcHVibGljIHVubG9ja2VkVm9jYWI6IFNldDxzdHJpbmc+ID0gbmV3IFNldCgpO1xuICBwdWJsaWMgc2NvcmUgPSAwO1xuXG4gIHB1YmxpYyB0dXRvcmlhbEFjdGl2ZSA9IHRydWU7XG4gIHB1YmxpYyB0dXRvcmlhbFN0ZXBJbmRleCA9IDA7XG4gIHB1YmxpYyBtdXRlZCA9IGZhbHNlO1xuXG4gIHB1YmxpYyB0cmFjZVBvaW50czogU3RyZXNzU3RyYWluUG9pbnRbXSA9IFt7IHN0cmFpblBjdDogMCwgc3RyZXNzTVBhOiAwLCBwaGFzZTogJ2VsYXN0aWMnIH1dO1xuICBwdWJsaWMgbWF0ZXJpYWxzVGVzdGVkOiBTZXQ8TWF0ZXJpYWxJZD4gPSBuZXcgU2V0KFsnc3RlZWwnXSk7XG5cbiAgcHJpdmF0ZSBoeWRyYXVsaWNTZnhDb29sZG93biA9IDA7XG4gIHByaXZhdGUgYXV0b1Rlc3RFbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBhdXRvVGVzdER1cmF0aW9uID0gMy4yO1xuICBwcml2YXRlIGZhdGlndWVCYXNlU3RyYWluID0gMDtcbiAgcHJpdmF0ZSBmYXRpZ3VlV2F2ZVBoYXNlID0gMDtcbiAgcHJpdmF0ZSBmYXRpZ3VlQ3ljbGVzUmVtYWluaW5nID0gMDtcbiAgcHJpdmF0ZSBvdmVybG9hZFRhcmdldFN0cmFpbiA9IDA7XG5cbiAgcHVibGljIHN0YXJ0TGFiKHNraXBUdXRvcmlhbCA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9ICFza2lwVHV0b3JpYWw7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDA7XG4gICAgdGhpcy5tb2RlID0gJ2ZyZWUnO1xuICAgIHRoaXMuc2VsZWN0TWF0ZXJpYWwoJ3N0ZWVsJywgdHJ1ZSk7XG4gICAgdGhpcy5lbWl0KCdzZngnLCAnY2xhbXAnKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNldE1vZGUobW9kZTogR2FtZU1vZGUpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tb2RlID09PSBtb2RlKSByZXR1cm47XG4gICAgdGhpcy5tb2RlID0gbW9kZTtcbiAgICB0aGlzLmlzQXV0b1Rlc3RpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmFjdGl2ZUhhemFyZCA9ICdub25lJztcbiAgICB0aGlzLmxhc3RDaGFsbGVuZ2VSZXN1bHQgPSBudWxsO1xuICAgIGlmIChtb2RlID09PSAnY2hhbGxlbmdlJykge1xuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy50cmlnZ2VyVm9jYWIoJ3NhZmV0eV9mYWN0b3InKTtcbiAgICB9XG4gICAgdGhpcy5yZXNldFNhbXBsZSh0cnVlKTtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGljaycpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0Q2hhbGxlbmdlKGNoYWxsZW5nZUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBleGlzdHMgPSBDSEFMTEVOR0VTLmZpbmQoKGMpID0+IGMuaWQgPT09IGNoYWxsZW5nZUlkKTtcbiAgICBpZiAoIWV4aXN0cykgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlQ2hhbGxlbmdlSWQgPSBjaGFsbGVuZ2VJZDtcbiAgICB0aGlzLm1vZGUgPSAnY2hhbGxlbmdlJztcbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5sYXN0Q2hhbGxlbmdlUmVzdWx0ID0gbnVsbDtcbiAgICB0aGlzLnJlc2V0U2FtcGxlKHRydWUpO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NsaWNrJyk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRBY3RpdmVDaGFsbGVuZ2UoKTogQ2hhbGxlbmdlU3BlYyB7XG4gICAgcmV0dXJuIENIQUxMRU5HRVMuZmluZCgoYykgPT4gYy5pZCA9PT0gdGhpcy5hY3RpdmVDaGFsbGVuZ2VJZCkgPz8gQ0hBTExFTkdFU1swXTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RNYXRlcmlhbChpZDogTWF0ZXJpYWxJZCwgc2lsZW50ID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLm1hdGVyaWFsSWQgPSBpZDtcbiAgICB0aGlzLm1hdGVyaWFsc1Rlc3RlZC5hZGQoaWQpO1xuICAgIGlmICh0aGlzLm1hdGVyaWFsc1Rlc3RlZC5zaXplID49IDIpIHtcbiAgICAgIHRoaXMudHJpZ2dlclZvY2FiKCd5b3VuZ3NfbW9kdWx1cycpO1xuICAgIH1cbiAgICB0aGlzLnJlc2V0U2FtcGxlKHRydWUpO1xuICAgIGlmICghc2lsZW50KSB7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGFtcCcpO1xuICAgIH1cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc2V0U2FtcGxlKHNpbGVudCA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5zdHJhaW5QY3QgPSAwO1xuICAgIHRoaXMuc3RyZXNzTVBhID0gMDtcbiAgICB0aGlzLnBlYWtTdHJhaW5QY3QgPSAwO1xuICAgIHRoaXMucGVha1N0cmVzc01QYSA9IDA7XG4gICAgdGhpcy5wbGFzdGljU3RyYWluUGN0ID0gMDtcbiAgICB0aGlzLnBoYXNlID0gJ2VsYXN0aWMnO1xuICAgIHRoaXMueWllbGRDcm9zc2VkID0gZmFsc2U7XG4gICAgdGhpcy5mcmFjdHVyZWQgPSBmYWxzZTtcbiAgICB0aGlzLmRhbmdlclJhdGlvID0gMDtcbiAgICB0aGlzLm5lY2tpbmdSYXRpbyA9IDA7XG4gICAgdGhpcy5mYXRpZ3VlQ3ljbGVzID0gMDtcbiAgICB0aGlzLmZhdGlndWVEYW1hZ2UgPSAwO1xuICAgIHRoaXMuYWN0aXZlSGF6YXJkID0gJ25vbmUnO1xuICAgIHRoaXMuaGF6YXJkVGltZXIgPSAwO1xuICAgIHRoaXMuaXNQdWxsaW5nID0gZmFsc2U7XG4gICAgdGhpcy5pc1JlbGVhc2luZyA9IGZhbHNlO1xuICAgIHRoaXMuaXNBdXRvVGVzdGluZyA9IGZhbHNlO1xuICAgIHRoaXMuYXV0b1Rlc3RFbGFwc2VkID0gMDtcbiAgICB0aGlzLmZhdGlndWVDeWNsZXNSZW1haW5pbmcgPSAwO1xuICAgIHRoaXMudHJhY2VQb2ludHMgPSBbeyBzdHJhaW5QY3Q6IDAsIHN0cmVzc01QYTogMCwgcGhhc2U6ICdlbGFzdGljJyB9XTtcbiAgICBpZiAoIXNpbGVudCkge1xuICAgICAgdGhpcy5lbWl0KCdzZngnLCAnY2xhbXAnKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQdWxsaW5nKHB1bGxpbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmZyYWN0dXJlZCB8fCB0aGlzLmlzQXV0b1Rlc3RpbmcpIHtcbiAgICAgIHRoaXMuaXNQdWxsaW5nID0gZmFsc2U7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChwdWxsaW5nKSB7XG4gICAgICB0aGlzLmlzUmVsZWFzaW5nID0gZmFsc2U7XG4gICAgICB0aGlzLmFjdGl2ZUhhemFyZCA9ICdub25lJztcbiAgICB9XG4gICAgdGhpcy5pc1B1bGxpbmcgPSBwdWxsaW5nO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgbnVkZ2VTdHJhaW4oZGVsdGFOb3JtYWxpemVkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmZyYWN0dXJlZCB8fCB0aGlzLmlzQXV0b1Rlc3RpbmcpIHJldHVybjtcbiAgICB0aGlzLmlzUmVsZWFzaW5nID0gZmFsc2U7XG4gICAgdGhpcy5hY3RpdmVIYXphcmQgPSAnbm9uZSc7XG4gICAgY29uc3QgbWF0ID0gTUFURVJJQUxTW3RoaXMubWF0ZXJpYWxJZF07XG4gICAgY29uc3QgZWZmRnJhYyA9IGdldEVmZmVjdGl2ZUZyYWN0dXJlU3RyYWluKG1hdCwgdGhpcy5mYXRpZ3VlRGFtYWdlKTtcbiAgICBjb25zdCBkZWx0YVN0cmFpbiA9IGRlbHRhTm9ybWFsaXplZCAqIGVmZkZyYWM7XG4gICAgaWYgKGRlbHRhU3RyYWluID4gMCkge1xuICAgICAgdGhpcy5hcHBseVN0cmFpbih0aGlzLnN0cmFpblBjdCArIGRlbHRhU3RyYWluLCBmYWxzZSk7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdoeWRyYXVsaWMnLCB7IHJhdGU6IDAuOTUgKyB0aGlzLmRhbmdlclJhdGlvICogMC40LCBtaW5HYXBNczogOTAgfSk7XG4gICAgfSBlbHNlIGlmIChkZWx0YVN0cmFpbiA8IDApIHtcbiAgICAgIGNvbnN0IG5leHQgPSBNYXRoLm1heCh0aGlzLnBsYXN0aWNTdHJhaW5QY3QsIHRoaXMuc3RyYWluUGN0ICsgZGVsdGFTdHJhaW4pO1xuICAgICAgdGhpcy5hcHBseVN0cmFpbihuZXh0LCB0cnVlKTtcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3JlbGVhc2UnLCB7IG1pbkdhcE1zOiAxMjAgfSk7XG4gICAgfVxuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0VGFyZ2V0U2xpZGVyKG5vcm0wMTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5mcmFjdHVyZWQgfHwgdGhpcy5pc0F1dG9UZXN0aW5nKSByZXR1cm47XG4gICAgY29uc3QgbWF0ID0gTUFURVJJQUxTW3RoaXMubWF0ZXJpYWxJZF07XG4gICAgY29uc3QgZWZmRnJhYyA9IGdldEVmZmVjdGl2ZUZyYWN0dXJlU3RyYWluKG1hdCwgdGhpcy5mYXRpZ3VlRGFtYWdlKTtcbiAgICBjb25zdCB0YXJnZXRTdHJhaW4gPSBNYXRoLm1heCh0aGlzLnBsYXN0aWNTdHJhaW5QY3QsIE1hdGgubWluKGVmZkZyYWMgKiAxLjAxLCBub3JtMDEgKiBlZmZGcmFjKSk7XG4gICAgY29uc3QgdW5sb2FkaW5nID0gdGFyZ2V0U3RyYWluIDwgdGhpcy5zdHJhaW5QY3Q7XG4gICAgdGhpcy5pc1JlbGVhc2luZyA9IGZhbHNlO1xuICAgIHRoaXMuYXBwbHlTdHJhaW4odGFyZ2V0U3RyYWluLCB1bmxvYWRpbmcpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgcmVsZWFzZUxvYWQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5mcmFjdHVyZWQgfHwgdGhpcy5pc0F1dG9UZXN0aW5nKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc3RyYWluUGN0IDw9IHRoaXMucGxhc3RpY1N0cmFpblBjdCArIDAuMDAxKSByZXR1cm47XG4gICAgdGhpcy5pc1B1bGxpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmFjdGl2ZUhhemFyZCA9ICdub25lJztcbiAgICB0aGlzLmlzUmVsZWFzaW5nID0gdHJ1ZTtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdyZWxlYXNlJyk7XG5cbiAgICBpZiAoIXRoaXMueWllbGRDcm9zc2VkICYmIHRoaXMuc3RyYWluUGN0ID4gMC4wNSkge1xuICAgICAgdGhpcy50cmlnZ2VyVm9jYWIoJ2VsYXN0aWNfbGltaXQnKTtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPT09IDEpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDI7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlck92ZXJsb2FkU3Bpa2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5mcmFjdHVyZWQgfHwgdGhpcy5pc0F1dG9UZXN0aW5nKSByZXR1cm47XG4gICAgY29uc3QgbWF0ID0gTUFURVJJQUxTW3RoaXMubWF0ZXJpYWxJZF07XG4gICAgY29uc3QgZWZmRnJhYyA9IGdldEVmZmVjdGl2ZUZyYWN0dXJlU3RyYWluKG1hdCwgdGhpcy5mYXRpZ3VlRGFtYWdlKTtcbiAgICB0aGlzLmFjdGl2ZUhhemFyZCA9ICdvdmVybG9hZCc7XG4gICAgdGhpcy5oYXphcmRUaW1lciA9IDEuNDtcbiAgICB0aGlzLmlzUHVsbGluZyA9IGZhbHNlO1xuICAgIHRoaXMuaXNSZWxlYXNpbmcgPSBmYWxzZTtcbiAgICB0aGlzLm92ZXJsb2FkVGFyZ2V0U3RyYWluID0gTWF0aC5taW4oZWZmRnJhYyAqIDEuMDQsIHRoaXMuc3RyYWluUGN0ICsgZWZmRnJhYyAqIDAuNDIpO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3dhcm5pbmcnKTtcbiAgICB0aGlzLnRyaWdnZXJWb2NhYignc2FmZXR5X2ZhY3RvcicpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckZhdGlndWVDeWNsaW5nKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuZnJhY3R1cmVkIHx8IHRoaXMuaXNBdXRvVGVzdGluZykgcmV0dXJuO1xuICAgIGNvbnN0IG1hdCA9IE1BVEVSSUFMU1t0aGlzLm1hdGVyaWFsSWRdO1xuICAgIGNvbnN0IGVmZkZyYWMgPSBnZXRFZmZlY3RpdmVGcmFjdHVyZVN0cmFpbihtYXQsIHRoaXMuZmF0aWd1ZURhbWFnZSk7XG4gICAgdGhpcy5hY3RpdmVIYXphcmQgPSAnZmF0aWd1ZSc7XG4gICAgdGhpcy5pc1B1bGxpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmlzUmVsZWFzaW5nID0gZmFsc2U7XG4gICAgdGhpcy5mYXRpZ3VlQmFzZVN0cmFpbiA9IE1hdGgubWF4KHRoaXMuc3RyYWluUGN0LCBlZmZGcmFjICogMC4zMik7XG4gICAgdGhpcy5mYXRpZ3VlV2F2ZVBoYXNlID0gMDtcbiAgICB0aGlzLmZhdGlndWVDeWNsZXNSZW1haW5pbmcgPSA1O1xuICAgIHRoaXMuaGF6YXJkVGltZXIgPSAyLjY7XG4gICAgdGhpcy5lbWl0KCdzZngnLCAnd2FybmluZycpO1xuICAgIHRoaXMudHJpZ2dlclZvY2FiKCdmYXRpZ3VlX2N5Y2xpbmcnKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHJ1bkNoYWxsZW5nZUNlcnRpZmljYXRpb24oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5tb2RlICE9PSAnY2hhbGxlbmdlJyB8fCB0aGlzLmlzQXV0b1Rlc3RpbmcpIHJldHVybjtcbiAgICB0aGlzLnJlc2V0U2FtcGxlKHRydWUpO1xuICAgIHRoaXMubGFzdENoYWxsZW5nZVJlc3VsdCA9IG51bGw7XG4gICAgdGhpcy5pc0F1dG9UZXN0aW5nID0gdHJ1ZTtcbiAgICB0aGlzLmF1dG9UZXN0RWxhcHNlZCA9IDA7XG4gICAgdGhpcy5hdXRvVGVzdER1cmF0aW9uID0gMy4yO1xuICAgIGNvbnN0IGNoID0gdGhpcy5nZXRBY3RpdmVDaGFsbGVuZ2UoKTtcbiAgICB0aGlzLmFjdGl2ZUhhemFyZCA9IGNoLmhhemFyZDtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGFtcCcpO1xuICAgIGlmIChjaC5oYXphcmQgPT09ICdmYXRpZ3VlJykgdGhpcy50cmlnZ2VyVm9jYWIoJ2ZhdGlndWVfY3ljbGluZycpO1xuICAgIGlmIChjaC5oYXphcmQgPT09ICdvdmVybG9hZCcpIHRoaXMudHJpZ2dlclZvY2FiKCdzYWZldHlfZmFjdG9yJyk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBza2lwVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NsaWNrJyk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXBsYXlUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGUgPSAnZnJlZSc7XG4gICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDA7XG4gICAgdGhpcy5zZWxlY3RNYXRlcmlhbCgnc3RlZWwnLCB0cnVlKTtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGljaycpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJWb2NhYih2b2NhYklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy51bmxvY2tlZFZvY2FiLmhhcyh2b2NhYklkKSkgcmV0dXJuO1xuICAgIHRoaXMudW5sb2NrZWRWb2NhYi5hZGQodm9jYWJJZCk7XG4gICAgdGhpcy5lbWl0KCd2b2NhYicsIHZvY2FiSWQpO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMDUpO1xuICAgIHRoaXMuaHlkcmF1bGljU2Z4Q29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLmh5ZHJhdWxpY1NmeENvb2xkb3duIC0gY2xhbXBlZER0KTtcblxuICAgIGlmICh0aGlzLmlzQXV0b1Rlc3RpbmcpIHtcbiAgICAgIHRoaXMuc3RlcENoYWxsZW5nZUF1dG9UZXN0KGNsYW1wZWREdCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZnJhY3R1cmVkKSByZXR1cm47XG5cbiAgICBjb25zdCBtYXQgPSBNQVRFUklBTFNbdGhpcy5tYXRlcmlhbElkXTtcbiAgICBjb25zdCBlZmZGcmFjID0gZ2V0RWZmZWN0aXZlRnJhY3R1cmVTdHJhaW4obWF0LCB0aGlzLmZhdGlndWVEYW1hZ2UpO1xuXG4gICAgLy8gRnJlZSBMYWIgT3ZlcmxvYWQgU3Bpa2UgaGF6YXJkXG4gICAgaWYgKHRoaXMuYWN0aXZlSGF6YXJkID09PSAnb3ZlcmxvYWQnKSB7XG4gICAgICB0aGlzLmhhemFyZFRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGNvbnN0IHNwaWtlUmF0ZSA9IGVmZkZyYWMgKiAxLjE1O1xuICAgICAgY29uc3QgbmV4dCA9IE1hdGgubWluKHRoaXMub3ZlcmxvYWRUYXJnZXRTdHJhaW4sIHRoaXMuc3RyYWluUGN0ICsgc3Bpa2VSYXRlICogY2xhbXBlZER0KTtcbiAgICAgIHRoaXMuYXBwbHlTdHJhaW4obmV4dCwgZmFsc2UpO1xuICAgICAgaWYgKHRoaXMuc3RyYWluUGN0ID49IHRoaXMub3ZlcmxvYWRUYXJnZXRTdHJhaW4gLSAwLjAwMSB8fCB0aGlzLmhhemFyZFRpbWVyIDw9IDAgfHwgdGhpcy5mcmFjdHVyZWQpIHtcbiAgICAgICAgdGhpcy5hY3RpdmVIYXphcmQgPSAnbm9uZSc7XG4gICAgICB9XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEZyZWUgTGFiIEZhdGlndWUgQ3ljbGluZyBoYXphcmRcbiAgICBpZiAodGhpcy5hY3RpdmVIYXphcmQgPT09ICdmYXRpZ3VlJykge1xuICAgICAgdGhpcy5mYXRpZ3VlV2F2ZVBoYXNlICs9IGNsYW1wZWREdCAqIE1hdGguUEkgKiA0LjI7XG4gICAgICBjb25zdCBjb21wbGV0ZWRXYXZlcyA9IE1hdGguZmxvb3IodGhpcy5mYXRpZ3VlV2F2ZVBoYXNlIC8gKE1hdGguUEkgKiAyKSk7XG4gICAgICBjb25zdCBhbXAgPSBlZmZGcmFjICogMC4yNDtcbiAgICAgIGNvbnN0IHRhcmdldCA9IE1hdGgubWF4KFxuICAgICAgICB0aGlzLnBsYXN0aWNTdHJhaW5QY3QsXG4gICAgICAgIHRoaXMuZmF0aWd1ZUJhc2VTdHJhaW4gKyBNYXRoLnNpbih0aGlzLmZhdGlndWVXYXZlUGhhc2UpICogYW1wXG4gICAgICApO1xuICAgICAgY29uc3QgdW5sb2FkaW5nID0gdGFyZ2V0IDwgdGhpcy5zdHJhaW5QY3Q7XG4gICAgICB0aGlzLmFwcGx5U3RyYWluKHRhcmdldCwgdW5sb2FkaW5nKTtcblxuICAgICAgaWYgKGNvbXBsZXRlZFdhdmVzID4gMCkge1xuICAgICAgICB0aGlzLmZhdGlndWVXYXZlUGhhc2UgLT0gY29tcGxldGVkV2F2ZXMgKiBNYXRoLlBJICogMjtcbiAgICAgICAgdGhpcy5mYXRpZ3VlQ3ljbGVzICs9IGNvbXBsZXRlZFdhdmVzO1xuICAgICAgICB0aGlzLmZhdGlndWVDeWNsZXNSZW1haW5pbmcgLT0gY29tcGxldGVkV2F2ZXM7XG4gICAgICAgIC8vIEFjY3VtdWxhdGUgbWljcm8tZnJhY3R1cmUgZmF0aWd1ZSBkYW1hZ2VcbiAgICAgICAgY29uc3QgZG1nUGVyQ3ljbGUgPSBtYXQuaWQgPT09ICdnbGFzcycgPyAwLjI0IDogbWF0LmlkID09PSAncnViYmVyJyA/IDAuMDkgOiAwLjExO1xuICAgICAgICB0aGlzLmZhdGlndWVEYW1hZ2UgPSBNYXRoLm1pbigwLjk1LCB0aGlzLmZhdGlndWVEYW1hZ2UgKyBkbWdQZXJDeWNsZSAqIGNvbXBsZXRlZFdhdmVzKTtcbiAgICAgICAgdGhpcy5lbWl0KCdzZngnLCAnaHlkcmF1bGljJywgeyByYXRlOiAxLjE1LCBtaW5HYXBNczogMTIwIH0pO1xuXG4gICAgICAgIC8vIENoZWNrIGlmIGZhdGlndWUgbG93ZXJlZCBmcmFjdHVyZSB0aHJlc2hvbGQgYmVsb3cgY3VycmVudCBwZWFrIVxuICAgICAgICBjb25zdCBuZXdGcmFjID0gZ2V0RWZmZWN0aXZlRnJhY3R1cmVTdHJhaW4obWF0LCB0aGlzLmZhdGlndWVEYW1hZ2UpO1xuICAgICAgICBpZiAodGhpcy5zdHJhaW5QY3QgPj0gbmV3RnJhYykge1xuICAgICAgICAgIHRoaXMuZnJhY3R1cmVOb3coKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmZhdGlndWVDeWNsZXNSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICB0aGlzLmFjdGl2ZUhhemFyZCA9ICdub25lJztcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gTWFudWFsIHB1bGxpbmdcbiAgICBpZiAodGhpcy5pc1B1bGxpbmcpIHtcbiAgICAgIC8vIFNtb290aCBlbGFzdGljIGNyYXdsIHRoZW4gc3RlYWR5IHBsYXN0aWMgZWxvbmdhdGlvblxuICAgICAgY29uc3QgaW5FbGFzdGljID0gdGhpcy5zdHJhaW5QY3QgPCBtYXQueWllbGRTdHJhaW5QY3Q7XG4gICAgICBjb25zdCByYXRlID0gaW5FbGFzdGljID8gTWF0aC5tYXgoZWZmRnJhYyAqIDAuMTYsIG1hdC55aWVsZFN0cmFpblBjdCAqIDAuNjUpIDogZWZmRnJhYyAqIDAuMjQ7XG4gICAgICB0aGlzLmFwcGx5U3RyYWluKHRoaXMuc3RyYWluUGN0ICsgcmF0ZSAqIGNsYW1wZWREdCwgZmFsc2UpO1xuXG4gICAgICBpZiAodGhpcy5oeWRyYXVsaWNTZnhDb29sZG93biA8PSAwKSB7XG4gICAgICAgIHRoaXMuaHlkcmF1bGljU2Z4Q29vbGRvd24gPSAwLjE2O1xuICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICdoeWRyYXVsaWMnLCB7XG4gICAgICAgICAgcmF0ZTogMC44NSArIHRoaXMuZGFuZ2VyUmF0aW8gKiAwLjU1LFxuICAgICAgICAgIHZvbHVtZTogMC40MixcbiAgICAgICAgICBtaW5HYXBNczogMTEwLFxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgLy8gQWR2YW5jZSB0dXRvcmlhbCBzdGVwIDAgLT4gMSBvbmNlIHBsYXllciBzdHJldGNoZXMgaW50byBlbGFzdGljIHpvbmVcbiAgICAgIGlmIChcbiAgICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSAmJlxuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID09PSAwICYmXG4gICAgICAgIHRoaXMuc3RyZXNzTVBhID49IDExMCAmJlxuICAgICAgICAhdGhpcy55aWVsZENyb3NzZWRcbiAgICAgICkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID0gMTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBFbGFzdGljIHJlY29pbCByZWxlYXNlXG4gICAgaWYgKHRoaXMuaXNSZWxlYXNpbmcpIHtcbiAgICAgIGNvbnN0IHJlY29pbFJhdGUgPSBNYXRoLm1heChlZmZGcmFjICogMC45LCAxLjUpO1xuICAgICAgY29uc3QgbmV4dCA9IE1hdGgubWF4KHRoaXMucGxhc3RpY1N0cmFpblBjdCwgdGhpcy5zdHJhaW5QY3QgLSByZWNvaWxSYXRlICogY2xhbXBlZER0KTtcbiAgICAgIHRoaXMuYXBwbHlTdHJhaW4obmV4dCwgdHJ1ZSk7XG4gICAgICBpZiAobmV4dCA8PSB0aGlzLnBsYXN0aWNTdHJhaW5QY3QgKyAwLjAwMDUpIHtcbiAgICAgICAgdGhpcy5zdHJhaW5QY3QgPSB0aGlzLnBsYXN0aWNTdHJhaW5QY3Q7XG4gICAgICAgIHRoaXMuc3RyZXNzTVBhID0gMDtcbiAgICAgICAgdGhpcy5pc1JlbGVhc2luZyA9IGZhbHNlO1xuICAgICAgfVxuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0ZXBDaGFsbGVuZ2VBdXRvVGVzdChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2ggPSB0aGlzLmdldEFjdGl2ZUNoYWxsZW5nZSgpO1xuICAgIGNvbnN0IG1hdCA9IE1BVEVSSUFMU1t0aGlzLm1hdGVyaWFsSWRdO1xuICAgIHRoaXMuYXV0b1Rlc3RFbGFwc2VkICs9IGR0O1xuICAgIGNvbnN0IHByb2dyZXNzID0gTWF0aC5taW4oMSwgdGhpcy5hdXRvVGVzdEVsYXBzZWQgLyB0aGlzLmF1dG9UZXN0RHVyYXRpb24pO1xuXG4gICAgLy8gQ29tcHV0ZSB0YXJnZXQgc3RyZXNzIGFsb25nIGNoYWxsZW5nZSBsb2FkaW5nIHByb2ZpbGVcbiAgICBsZXQgdGFyZ2V0U3RyZXNzID0gMDtcbiAgICBpZiAoY2guaGF6YXJkID09PSAnZmF0aWd1ZScpIHtcbiAgICAgIC8vIFJhbXAgdG8gb3BlcmF0aW5nIGxvYWQsIHRoZW4gNSByYXBpZCB0dXJidWxlbmNlIHN0cmVzcyB3YXZlcyB1cCB0byBwZWFrSGF6YXJkTG9hZE1QYVxuICAgICAgaWYgKHByb2dyZXNzIDwgMC4yNSkge1xuICAgICAgICB0YXJnZXRTdHJlc3MgPSBjaC5vcGVyYXRpbmdMb2FkTVBhICogKHByb2dyZXNzIC8gMC4yNSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCB3YXZlVCA9IChwcm9ncmVzcyAtIDAuMjUpIC8gMC43NTtcbiAgICAgICAgY29uc3Qgd2F2ZSA9IE1hdGguc2luKHdhdmVUICogTWF0aC5QSSAqIDEwKTtcbiAgICAgICAgdGFyZ2V0U3RyZXNzID0gY2gub3BlcmF0aW5nTG9hZE1QYSArIChjaC5wZWFrSGF6YXJkTG9hZE1QYSAtIGNoLm9wZXJhdGluZ0xvYWRNUGEpICogTWF0aC5tYXgoMCwgd2F2ZSk7XG4gICAgICAgIGNvbnN0IHRhcmdldEN5Y2xlcyA9IE1hdGguZmxvb3Iod2F2ZVQgKiA1KTtcbiAgICAgICAgaWYgKHRhcmdldEN5Y2xlcyA+IHRoaXMuZmF0aWd1ZUN5Y2xlcykge1xuICAgICAgICAgIHRoaXMuZmF0aWd1ZUN5Y2xlcyA9IHRhcmdldEN5Y2xlcztcbiAgICAgICAgICBjb25zdCBkbWdTdGVwID0gbWF0LmlkID09PSAnZ2xhc3MnID8gMC4yMiA6IG1hdC5pZCA9PT0gJ3J1YmJlcicgPyAwLjEgOiAwLjA2O1xuICAgICAgICAgIHRoaXMuZmF0aWd1ZURhbWFnZSA9IE1hdGgubWluKDAuOTUsIHRoaXMuZmF0aWd1ZURhbWFnZSArIGRtZ1N0ZXApO1xuICAgICAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2h5ZHJhdWxpYycsIHsgcmF0ZTogMS4xNSwgbWluR2FwTXM6IDEyMCB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoY2guaGF6YXJkID09PSAnb3ZlcmxvYWQnKSB7XG4gICAgICAvLyBSYW1wIHRvIG9wZXJhdGluZyBsb2FkICgwLi4wLjQ1KSwgaG9sZCBicmllZmx5LCB0aGVuIHN1ZGRlbiBzcGlrZSB0byBwZWFrSGF6YXJkTG9hZE1QYSAoMC41NS4uMC45KVxuICAgICAgaWYgKHByb2dyZXNzIDwgMC40NSkge1xuICAgICAgICB0YXJnZXRTdHJlc3MgPSBjaC5vcGVyYXRpbmdMb2FkTVBhICogKHByb2dyZXNzIC8gMC40NSk7XG4gICAgICB9IGVsc2UgaWYgKHByb2dyZXNzIDwgMC41NSkge1xuICAgICAgICB0YXJnZXRTdHJlc3MgPSBjaC5vcGVyYXRpbmdMb2FkTVBhO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3Qgc3Bpa2VUID0gTWF0aC5taW4oMSwgKHByb2dyZXNzIC0gMC41NSkgLyAwLjMpO1xuICAgICAgICBpZiAoc3Bpa2VUIDwgMC4xICYmIHRoaXMuaGF6YXJkVGltZXIgPD0gMCkge1xuICAgICAgICAgIHRoaXMuaGF6YXJkVGltZXIgPSAxO1xuICAgICAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3dhcm5pbmcnKTtcbiAgICAgICAgfVxuICAgICAgICB0YXJnZXRTdHJlc3MgPSBjaC5vcGVyYXRpbmdMb2FkTVBhICsgKGNoLnBlYWtIYXphcmRMb2FkTVBhIC0gY2gub3BlcmF0aW5nTG9hZE1QYSkgKiBzcGlrZVQ7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFRoZXJtYWwgKyBhZXJvZHluYW1pYyBwcmVzc3VyZSBwdWxzZVxuICAgICAgdGFyZ2V0U3RyZXNzID0gY2gucGVha0hhemFyZExvYWRNUGEgKiBNYXRoLm1pbigxLCBwcm9ncmVzcyAvIDAuNzUpO1xuICAgIH1cblxuICAgIC8vIEludmVydCBlbnZlbG9wZSBzdHJlc3MgLT4gc3RyYWluIGZvciB0aGUgYWN0aXZlIG1hdGVyaWFsXG4gICAgY29uc3QgZWZmRnJhYyA9IGdldEVmZmVjdGl2ZUZyYWN0dXJlU3RyYWluKG1hdCwgdGhpcy5mYXRpZ3VlRGFtYWdlKTtcbiAgICBjb25zdCB0YXJnZXRTdHJhaW4gPSB0aGlzLmZpbmRTdHJhaW5Gb3JUYXJnZXRTdHJlc3MobWF0LCB0YXJnZXRTdHJlc3MsIGVmZkZyYWMpO1xuICAgIGNvbnN0IHVubG9hZGluZyA9IHRhcmdldFN0cmFpbiA8IHRoaXMuc3RyYWluUGN0O1xuICAgIHRoaXMuYXBwbHlTdHJhaW4odGFyZ2V0U3RyYWluLCB1bmxvYWRpbmcpO1xuXG4gICAgLy8gVGhlcm1hbCBmYWlsdXJlIGNoZWNrIGR1cmluZyBoZWF0IHNoaWVsZCB0ZXN0IChtZXRhbHMvcnViYmVyIHNvZnRlbiAmIGZhaWwgYXQgMTAwMFx1MDBCMEMpXG4gICAgaWYgKGNoLm1pblRlbXBDICE9PSBudWxsICYmIG1hdC5tYXhUZW1wQyA8IGNoLm1pblRlbXBDICYmIHByb2dyZXNzID4gMC42NSAmJiAhdGhpcy5mcmFjdHVyZWQpIHtcbiAgICAgIHRoaXMuZGFuZ2VyUmF0aW8gPSBNYXRoLm1pbigxLCAocHJvZ3Jlc3MgLSAwLjQ1KSAvIDAuMjUpO1xuICAgICAgaWYgKHByb2dyZXNzID49IDAuNzIpIHtcbiAgICAgICAgdGhpcy5mcmFjdHVyZU5vdygpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLmZyYWN0dXJlZCB8fCBwcm9ncmVzcyA+PSAxKSB7XG4gICAgICB0aGlzLmlzQXV0b1Rlc3RpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuYWN0aXZlSGF6YXJkID0gJ25vbmUnO1xuICAgICAgY29uc3QgcmVzdWx0ID0gdGhpcy5ldmFsdWF0ZUNoYWxsZW5nZShjaCwgbWF0KTtcbiAgICAgIHRoaXMubGFzdENoYWxsZW5nZVJlc3VsdCA9IHJlc3VsdDtcbiAgICAgIGlmIChyZXN1bHQucGFzc2VkKSB7XG4gICAgICAgIGlmICghdGhpcy5jb21wbGV0ZWRDaGFsbGVuZ2VzLmhhcyhjaC5pZCkpIHtcbiAgICAgICAgICB0aGlzLmNvbXBsZXRlZENoYWxsZW5nZXMuYWRkKGNoLmlkKTtcbiAgICAgICAgICB0aGlzLnNjb3JlICs9IHJlc3VsdC5zY29yZUF3YXJkZWQ7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5lbWl0KCdzZngnLCAnc3VjY2VzcycpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5lbWl0KCdzZngnLCAnd2FybmluZycpO1xuICAgICAgfVxuICAgICAgdGhpcy5lbWl0KCdjaGFsbGVuZ2VfcmVzdWx0JywgcmVzdWx0KTtcbiAgICB9XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluZFN0cmFpbkZvclRhcmdldFN0cmVzcyhcbiAgICBtYXQ6IHR5cGVvZiBNQVRFUklBTFMuc3RlZWwsXG4gICAgdGFyZ2V0U3RyZXNzTVBhOiBudW1iZXIsXG4gICAgZWZmRnJhYzogbnVtYmVyXG4gICk6IG51bWJlciB7XG4gICAgLy8gSWYgdGFyZ2V0U3RyZXNzIGV4Y2VlZHMgbWF0ZXJpYWwncyBlZmZlY3RpdmUgVVRTLCBkcml2ZSBzdHJhaWdodCB0byBmcmFjdHVyZSFcbiAgICBjb25zdCBlZmZVdHMgPSBtYXQudXRzTVBhICogTWF0aC5tYXgoMC41NSwgMSAtIHRoaXMuZmF0aWd1ZURhbWFnZSAqIDAuNDIpO1xuICAgIGlmICh0YXJnZXRTdHJlc3NNUGEgPj0gZWZmVXRzICogMC45OTUpIHtcbiAgICAgIHJldHVybiBlZmZGcmFjICogMS4wMjtcbiAgICB9XG4gICAgLy8gQmluYXJ5IHNlYXJjaCBvbiBhc2NlbmRpbmcgcG9ydGlvbiBbMCwgdXRzU3RyYWluXVxuICAgIGNvbnN0IG1heEFzYyA9IE1hdGgubWluKGVmZkZyYWMsIG1hdC51dHNTdHJhaW5QY3QgKiBNYXRoLm1heCgwLjY1LCAxIC0gdGhpcy5mYXRpZ3VlRGFtYWdlICogMC4zKSk7XG4gICAgbGV0IGxvID0gMDtcbiAgICBsZXQgaGkgPSBtYXhBc2M7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICBjb25zdCBtaWQgPSAobG8gKyBoaSkgKiAwLjU7XG4gICAgICBjb25zdCBzID0gZXZhbHVhdGVFbnZlbG9wZVN0cmVzcyhtYXQsIG1pZCwgdGhpcy5mYXRpZ3VlRGFtYWdlKTtcbiAgICAgIGlmIChzIDwgdGFyZ2V0U3RyZXNzTVBhKSBsbyA9IG1pZDtcbiAgICAgIGVsc2UgaGkgPSBtaWQ7XG4gICAgfVxuICAgIHJldHVybiBNYXRoLm1heCh0aGlzLnBsYXN0aWNTdHJhaW5QY3QsIChsbyArIGhpKSAqIDAuNSk7XG4gIH1cblxuICBwcml2YXRlIGV2YWx1YXRlQ2hhbGxlbmdlKGNoOiBDaGFsbGVuZ2VTcGVjLCBtYXQ6IHR5cGVvZiBNQVRFUklBTFMuc3RlZWwpOiBDaGFsbGVuZ2VFdmFsUmVzdWx0IHtcbiAgICBjb25zdCByZWFzb25zOiBzdHJpbmdbXSA9IFtdO1xuICAgIGxldCBwYXNzZWQgPSB0cnVlO1xuXG4gICAgY29uc3QgcmVmU3RyZW5ndGggPSBtYXQueWllbGRTdHJlbmd0aE1QYSA/PyBtYXQudXRzTVBhO1xuICAgIGNvbnN0IHNmID0gcmVmU3RyZW5ndGggLyBjaC5vcGVyYXRpbmdMb2FkTVBhO1xuXG4gICAgaWYgKHRoaXMuZnJhY3R1cmVkKSB7XG4gICAgICBwYXNzZWQgPSBmYWxzZTtcbiAgICAgIGlmIChjaC5taW5UZW1wQyAhPT0gbnVsbCAmJiBtYXQubWF4VGVtcEMgPCBjaC5taW5UZW1wQykge1xuICAgICAgICByZWFzb25zLnB1c2goXG4gICAgICAgICAgYFRoZXJtYWwgZmFpbHVyZTogJHttYXQuc2hvcnROYW1lfSBvbmx5IGhhbmRsZXMgJHttYXQubWF4VGVtcEN9XHUwMEIwQywgd2VsbCBiZWxvdyB0aGUgJHtjaC5taW5UZW1wQ31cdTAwQjBDIHJlLWVudHJ5IGhlYXQuYFxuICAgICAgICApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmVhc29ucy5wdXNoKFxuICAgICAgICAgIGBTYW1wbGUgZnJhY3R1cmVkIGR1cmluZyB0aGUgJHtjaC5oYXphcmRMYWJlbH0hIFBlYWsgbG9hZCAoJHtjaC5wZWFrSGF6YXJkTG9hZE1QYX0gTVBhKSBleGNlZWRlZCBzYWZlIGNhcGFjaXR5LmBcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoc2YgPCBjaC5yZXF1aXJlZFNhZmV0eUZhY3RvciAtIDAuMDUpIHtcbiAgICAgIHBhc3NlZCA9IGZhbHNlO1xuICAgICAgcmVhc29ucy5wdXNoKFxuICAgICAgICBgU2FmZXR5IEZhY3RvciB0b28gbG93OiBhY2hpZXZlZCAke3NmLnRvRml4ZWQoMil9XHUwMEQ3IChuZWVkcyBcdTIyNjUgJHtjaC5yZXF1aXJlZFNhZmV0eUZhY3Rvci50b0ZpeGVkKDEpfVx1MDBENykuYFxuICAgICAgKTtcbiAgICB9XG5cbiAgICBpZiAoY2gubWF4RGVuc2l0eUdDbTMgIT09IG51bGwgJiYgbWF0LmRlbnNpdHlHQ20zID4gY2gubWF4RGVuc2l0eUdDbTMpIHtcbiAgICAgIHBhc3NlZCA9IGZhbHNlO1xuICAgICAgcmVhc29ucy5wdXNoKFxuICAgICAgICBgVG9vIGhlYXZ5OiAke21hdC5zaG9ydE5hbWV9IGRlbnNpdHkgaXMgJHttYXQuZGVuc2l0eUdDbTMudG9GaXhlZCgyKX0gZy9jbVx1MDBCMyAobGltaXQgXHUyMjY0ICR7Y2gubWF4RGVuc2l0eUdDbTMudG9GaXhlZCgxKX0gZy9jbVx1MDBCMykuYFxuICAgICAgKTtcbiAgICB9XG5cbiAgICBpZiAoY2gubWluVGVtcEMgIT09IG51bGwgJiYgbWF0Lm1heFRlbXBDIDwgY2gubWluVGVtcEMgJiYgIXRoaXMuZnJhY3R1cmVkKSB7XG4gICAgICBwYXNzZWQgPSBmYWxzZTtcbiAgICAgIHJlYXNvbnMucHVzaChcbiAgICAgICAgYEhlYXQgbGltaXQgZXhjZWVkZWQ6ICR7bWF0LnNob3J0TmFtZX0gc29mdGVucyBhYm92ZSAke21hdC5tYXhUZW1wQ31cdTAwQjBDIChuZWVkcyBcdTIyNjUgJHtjaC5taW5UZW1wQ31cdTAwQjBDKS5gXG4gICAgICApO1xuICAgIH1cblxuICAgIGlmIChjaC5yZXF1aXJlc0R1Y3RpbGVXYXJuaW5nICYmIG1hdC5kdWN0aWxpdHlDbGFzcyA9PT0gJ0JyaXR0bGUnKSB7XG4gICAgICBwYXNzZWQgPSBmYWxzZTtcbiAgICAgIHJlYXNvbnMucHVzaChcbiAgICAgICAgYEJyaXR0bGUgaGF6YXJkOiAke21hdC5zaG9ydE5hbWV9IHNoYXR0ZXJzIHdpdGggemVybyB3YXJuaW5nIGJlbmRcdTIwMTR1bnNhZmUgZm9yIHRoaXMgc3RydWN0dXJlLmBcbiAgICAgICk7XG4gICAgfVxuXG4gICAgaWYgKGNoLm1heE9wZXJhdGluZ1N0cmFpblBjdCAhPT0gbnVsbCAmJiB0aGlzLnBlYWtTdHJhaW5QY3QgPiBjaC5tYXhPcGVyYXRpbmdTdHJhaW5QY3QpIHtcbiAgICAgIHBhc3NlZCA9IGZhbHNlO1xuICAgICAgcmVhc29ucy5wdXNoKFxuICAgICAgICBgVG9vIG11Y2ggZmxleDogc3RyZXRjaGVkICR7dGhpcy5wZWFrU3RyYWluUGN0LnRvRml4ZWQoMSl9JSAobWF4IGFsbG93ZWQgJHtjaC5tYXhPcGVyYXRpbmdTdHJhaW5QY3QudG9GaXhlZCgxKX0lKS5gXG4gICAgICApO1xuICAgIH1cblxuICAgIGlmIChwYXNzZWQpIHtcbiAgICAgIHJlYXNvbnMucHVzaChjaC5zdWNjZXNzTm90ZSk7XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIGNoYWxsZW5nZUlkOiBjaC5pZCxcbiAgICAgIG1hdGVyaWFsSWQ6IG1hdC5pZCxcbiAgICAgIHBhc3NlZCxcbiAgICAgIGhlYWRsaW5lOiBwYXNzZWQgPyAnQ0VSVElGSUNBVElPTiBQQVNTRUQhJyA6ICdDRVJUSUZJQ0FUSU9OIEZBSUxFRCcsXG4gICAgICByZWFzb25zLFxuICAgICAgc2FmZXR5RmFjdG9yQWNoaWV2ZWQ6IHNmLFxuICAgICAgc2NvcmVBd2FyZGVkOiBwYXNzZWQgPyAyNTAgOiAwLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGFwcGx5U3RyYWluKG5leHRTdHJhaW5QY3Q6IG51bWJlciwgdW5sb2FkaW5nOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgbWF0ID0gTUFURVJJQUxTW3RoaXMubWF0ZXJpYWxJZF07XG4gICAgY29uc3QgZWZmRnJhYyA9IGdldEVmZmVjdGl2ZUZyYWN0dXJlU3RyYWluKG1hdCwgdGhpcy5mYXRpZ3VlRGFtYWdlKTtcblxuICAgIGlmIChuZXh0U3RyYWluUGN0ID49IGVmZkZyYWMpIHtcbiAgICAgIHRoaXMuc3RyYWluUGN0ID0gZWZmRnJhYztcbiAgICAgIHRoaXMuc3RyZXNzTVBhID0gZXZhbHVhdGVFbnZlbG9wZVN0cmVzcyhtYXQsIGVmZkZyYWMsIHRoaXMuZmF0aWd1ZURhbWFnZSk7XG4gICAgICB0aGlzLnBlYWtTdHJhaW5QY3QgPSBNYXRoLm1heCh0aGlzLnBlYWtTdHJhaW5QY3QsIGVmZkZyYWMpO1xuICAgICAgdGhpcy5wZWFrU3RyZXNzTVBhID0gTWF0aC5tYXgodGhpcy5wZWFrU3RyZXNzTVBhLCB0aGlzLnN0cmVzc01QYSk7XG4gICAgICB0aGlzLmZyYWN0dXJlTm93KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5zdHJhaW5QY3QgPSBNYXRoLm1heCgwLCBuZXh0U3RyYWluUGN0KTtcblxuICAgIGlmICh0aGlzLnN0cmFpblBjdCA+IHRoaXMucGVha1N0cmFpblBjdCkge1xuICAgICAgLy8gTG9hZGluZyBhbG9uZyB0aGUgdmlyZ2luIHN0cmVzcy1zdHJhaW4gZW52ZWxvcGVcbiAgICAgIHRoaXMucGVha1N0cmFpblBjdCA9IHRoaXMuc3RyYWluUGN0O1xuICAgICAgdGhpcy5zdHJlc3NNUGEgPSBldmFsdWF0ZUVudmVsb3BlU3RyZXNzKG1hdCwgdGhpcy5zdHJhaW5QY3QsIHRoaXMuZmF0aWd1ZURhbWFnZSk7XG4gICAgICB0aGlzLnBlYWtTdHJlc3NNUGEgPSBNYXRoLm1heCh0aGlzLnBlYWtTdHJlc3NNUGEsIHRoaXMuc3RyZXNzTVBhKTtcblxuICAgICAgLy8gVXBkYXRlIHBlcm1hbmVudCBwbGFzdGljIHN0cmFpbiBpZiBwYXN0IFlpZWxkIFBvaW50XG4gICAgICBpZiAobWF0LmlkICE9PSAnZ2xhc3MnICYmIG1hdC5pZCAhPT0gJ3J1YmJlcicgJiYgdGhpcy5zdHJhaW5QY3QgPiBtYXQueWllbGRTdHJhaW5QY3QpIHtcbiAgICAgICAgY29uc3Qgc2xvcGUgPSBnZXRFbGFzdGljU2xvcGVNUGFQZXJQY3QobWF0KTtcbiAgICAgICAgY29uc3QgZWxhc3RpY1BhcnQgPSB0aGlzLnN0cmVzc01QYSAvIE1hdGgubWF4KDAuMSwgc2xvcGUpO1xuICAgICAgICB0aGlzLnBsYXN0aWNTdHJhaW5QY3QgPSBNYXRoLm1heCgwLCB0aGlzLnN0cmFpblBjdCAtIGVsYXN0aWNQYXJ0KTtcbiAgICAgICAgaWYgKCF0aGlzLnlpZWxkQ3Jvc3NlZCkge1xuICAgICAgICAgIHRoaXMueWllbGRDcm9zc2VkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICd5aWVsZCcpO1xuICAgICAgICAgIHRoaXMudHJpZ2dlclZvY2FiKCd5aWVsZF9zdHJlbmd0aCcpO1xuICAgICAgICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPT09IDIpIHtcbiAgICAgICAgICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPSAzO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBVbmxvYWRpbmcgb3IgcmVsb2FkaW5nIGluc2lkZSB0aGUgZWxhc3RpYyBzcHJpbmctYmFjayBsaW5lXG4gICAgICBpZiAobWF0LmlkID09PSAncnViYmVyJykge1xuICAgICAgICB0aGlzLnN0cmVzc01QYSA9IGV2YWx1YXRlRW52ZWxvcGVTdHJlc3MobWF0LCB0aGlzLnN0cmFpblBjdCwgdGhpcy5mYXRpZ3VlRGFtYWdlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHNsb3BlID0gZ2V0RWxhc3RpY1Nsb3BlTVBhUGVyUGN0KG1hdCk7XG4gICAgICAgIHRoaXMuc3RyZXNzTVBhID0gTWF0aC5tYXgoMCwgc2xvcGUgKiAodGhpcy5zdHJhaW5QY3QgLSB0aGlzLnBsYXN0aWNTdHJhaW5QY3QpKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnBoYXNlID0gY2xhc3NpZnlQaGFzZShtYXQsIHRoaXMuc3RyYWluUGN0LCB0aGlzLnBlYWtTdHJhaW5QY3QsIGZhbHNlLCB0aGlzLmZhdGlndWVEYW1hZ2UpO1xuXG4gICAgLy8gRGFuZ2VyIHJhdGlvICgwLi4xKSByYW1wcyBzaGFycGx5IGFzIHdlIGFwcHJvYWNoIHVsdGltYXRlIGJyZWFraW5nIHBvaW50XG4gICAgY29uc3QgcHJvZ3Jlc3NUb0JyZWFrID0gdGhpcy5zdHJhaW5QY3QgLyBNYXRoLm1heCgwLjAxLCBlZmZGcmFjKTtcbiAgICB0aGlzLmRhbmdlclJhdGlvID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKHByb2dyZXNzVG9CcmVhayAtIDAuNTUpIC8gMC40NSkpO1xuXG4gICAgLy8gTmVja2luZyByYXRpbyAoMC4uMSkgc3RhcnRzIGFmdGVyIHlpZWxkIGFuZCBwZWFrcyBhdCBmcmFjdHVyZSBmb3IgZHVjdGlsZSBtZXRhbHNcbiAgICBpZiAobWF0Lm1heE5lY2tpbmcgPiAwICYmIHRoaXMuc3RyYWluUGN0ID4gbWF0LnlpZWxkU3RyYWluUGN0KSB7XG4gICAgICBjb25zdCBuZWNrVCA9ICh0aGlzLnN0cmFpblBjdCAtIG1hdC55aWVsZFN0cmFpblBjdCkgLyBNYXRoLm1heCgwLjAxLCBlZmZGcmFjIC0gbWF0LnlpZWxkU3RyYWluUGN0KTtcbiAgICAgIHRoaXMubmVja2luZ1JhdGlvID0gTWF0aC5taW4oMSwgTWF0aC5wb3cobmVja1QsIDEuMzUpKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5uZWNraW5nUmF0aW8gPSAwO1xuICAgIH1cblxuICAgIHRoaXMucmVjb3JkVHJhY2VQb2ludCh1bmxvYWRpbmcpO1xuICB9XG5cbiAgcHJpdmF0ZSBmcmFjdHVyZU5vdygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5mcmFjdHVyZWQpIHJldHVybjtcbiAgICBjb25zdCBtYXQgPSBNQVRFUklBTFNbdGhpcy5tYXRlcmlhbElkXTtcbiAgICB0aGlzLmZyYWN0dXJlZCA9IHRydWU7XG4gICAgdGhpcy5pc1B1bGxpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmlzUmVsZWFzaW5nID0gZmFsc2U7XG4gICAgdGhpcy5waGFzZSA9ICdmcmFjdHVyZWQnO1xuICAgIHRoaXMuZGFuZ2VyUmF0aW8gPSAxO1xuICAgIHRoaXMucmVjb3JkVHJhY2VQb2ludChmYWxzZSk7XG4gICAgLy8gRHJvcCBzdHJlc3MgdG8gMCBhdCBmcmFjdHVyZSBzdHJhaW4gb24gdGhlIGdyYXBoXG4gICAgdGhpcy50cmFjZVBvaW50cy5wdXNoKHtcbiAgICAgIHN0cmFpblBjdDogdGhpcy5zdHJhaW5QY3QsXG4gICAgICBzdHJlc3NNUGE6IDAsXG4gICAgICBwaGFzZTogJ2ZyYWN0dXJlZCcsXG4gICAgfSk7XG5cbiAgICBjb25zdCBzbmFwU2Z4OiBTZnhLZXkgPVxuICAgICAgbWF0LmlkID09PSAnZ2xhc3MnID8gJ3NuYXBfYnJpdHRsZScgOiBtYXQuaWQgPT09ICdydWJiZXInID8gJ3NuYXBfcnViYmVyJyA6ICdzbmFwX2R1Y3RpbGUnO1xuICAgIHRoaXMuZW1pdCgnc2Z4Jywgc25hcFNmeCk7XG4gICAgdGhpcy5lbWl0KCdzbmFwJywgbWF0LmlkLCB0aGlzLnBlYWtTdHJlc3NNUGEsIHRoaXMuc3RyYWluUGN0KTtcbiAgICB0aGlzLnRyaWdnZXJWb2NhYignZHVjdGlsZV92c19icml0dGxlJyk7XG5cbiAgICBpZiAodGhpcy5tb2RlID09PSAnZnJlZScpIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gNTA7XG4gICAgfVxuICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPj0gMikge1xuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IFRVVE9SSUFMX1NURVBTLmxlbmd0aDtcbiAgICB9XG4gICAgdGhpcy5zdHJlc3NNUGEgPSAwO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlY29yZFRyYWNlUG9pbnQodW5sb2FkaW5nOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgbGFzdCA9IHRoaXMudHJhY2VQb2ludHNbdGhpcy50cmFjZVBvaW50cy5sZW5ndGggLSAxXTtcbiAgICBjb25zdCBtYXQgPSBNQVRFUklBTFNbdGhpcy5tYXRlcmlhbElkXTtcbiAgICBjb25zdCBtaW5EcyA9IG1hdC5ncmFwaE1heFN0cmFpblBjdCAqIDAuMDA2O1xuICAgIGNvbnN0IG1pbkRTdHJlc3MgPSBtYXQuZ3JhcGhNYXhNUGEgKiAwLjAwODtcbiAgICBpZiAoXG4gICAgICAhbGFzdCB8fFxuICAgICAgTWF0aC5hYnModGhpcy5zdHJhaW5QY3QgLSBsYXN0LnN0cmFpblBjdCkgPj0gbWluRHMgfHxcbiAgICAgIE1hdGguYWJzKHRoaXMuc3RyZXNzTVBhIC0gbGFzdC5zdHJlc3NNUGEpID49IG1pbkRTdHJlc3MgfHxcbiAgICAgIGxhc3QucGhhc2UgIT09IHRoaXMucGhhc2VcbiAgICApIHtcbiAgICAgIHRoaXMudHJhY2VQb2ludHMucHVzaCh7XG4gICAgICAgIHN0cmFpblBjdDogdGhpcy5zdHJhaW5QY3QsXG4gICAgICAgIHN0cmVzc01QYTogdGhpcy5zdHJlc3NNUGEsXG4gICAgICAgIHBoYXNlOiB0aGlzLnBoYXNlLFxuICAgICAgICB1bmxvYWRpbmcsXG4gICAgICB9KTtcbiAgICAgIGlmICh0aGlzLnRyYWNlUG9pbnRzLmxlbmd0aCA+IDYwMCkge1xuICAgICAgICB0aGlzLnRyYWNlUG9pbnRzLnNwbGljZSgxLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogU2ltU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgbW9kZTogdGhpcy5tb2RlLFxuICAgICAgbWF0ZXJpYWxJZDogdGhpcy5tYXRlcmlhbElkLFxuICAgICAgc3RyYWluUGN0OiB0aGlzLnN0cmFpblBjdCxcbiAgICAgIHN0cmVzc01QYTogdGhpcy5zdHJlc3NNUGEsXG4gICAgICBwZWFrU3RyYWluUGN0OiB0aGlzLnBlYWtTdHJhaW5QY3QsXG4gICAgICBwZWFrU3RyZXNzTVBhOiB0aGlzLnBlYWtTdHJlc3NNUGEsXG4gICAgICBwbGFzdGljU3RyYWluUGN0OiB0aGlzLnBsYXN0aWNTdHJhaW5QY3QsXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIHlpZWxkQ3Jvc3NlZDogdGhpcy55aWVsZENyb3NzZWQsXG4gICAgICBmcmFjdHVyZWQ6IHRoaXMuZnJhY3R1cmVkLFxuICAgICAgZGFuZ2VyUmF0aW86IHRoaXMuZGFuZ2VyUmF0aW8sXG4gICAgICBuZWNraW5nUmF0aW86IHRoaXMubmVja2luZ1JhdGlvLFxuICAgICAgZmF0aWd1ZUN5Y2xlczogdGhpcy5mYXRpZ3VlQ3ljbGVzLFxuICAgICAgZmF0aWd1ZURhbWFnZTogdGhpcy5mYXRpZ3VlRGFtYWdlLFxuICAgICAgYWN0aXZlSGF6YXJkOiB0aGlzLmFjdGl2ZUhhemFyZCxcbiAgICAgIGhhemFyZFRpbWVyOiB0aGlzLmhhemFyZFRpbWVyLFxuICAgICAgaXNQdWxsaW5nOiB0aGlzLmlzUHVsbGluZyxcbiAgICAgIGlzUmVsZWFzaW5nOiB0aGlzLmlzUmVsZWFzaW5nLFxuICAgICAgaXNBdXRvVGVzdGluZzogdGhpcy5pc0F1dG9UZXN0aW5nLFxuICAgICAgYWN0aXZlQ2hhbGxlbmdlSWQ6IHRoaXMuYWN0aXZlQ2hhbGxlbmdlSWQsXG4gICAgICBjb21wbGV0ZWRDaGFsbGVuZ2VzOiBBcnJheS5mcm9tKHRoaXMuY29tcGxldGVkQ2hhbGxlbmdlcyksXG4gICAgICBsYXN0Q2hhbGxlbmdlUmVzdWx0OiB0aGlzLmxhc3RDaGFsbGVuZ2VSZXN1bHQsXG4gICAgICB1bmxvY2tlZFZvY2FiOiBBcnJheS5mcm9tKHRoaXMudW5sb2NrZWRWb2NhYiksXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIHR1dG9yaWFsQWN0aXZlOiB0aGlzLnR1dG9yaWFsQWN0aXZlLFxuICAgICAgdHV0b3JpYWxTdGVwSW5kZXg6IHRoaXMudHV0b3JpYWxTdGVwSW5kZXgsXG4gICAgICBtdXRlZDogdGhpcy5tdXRlZCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGVtaXRTdGF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnY2xpY2snXG4gIHwgJ2NsYW1wJ1xuICB8ICdoeWRyYXVsaWMnXG4gIHwgJ3lpZWxkJ1xuICB8ICdzbmFwX2JyaXR0bGUnXG4gIHwgJ3NuYXBfZHVjdGlsZSdcbiAgfCAnc25hcF9ydWJiZXInXG4gIHwgJ3JlbGVhc2UnXG4gIHwgJ3N1Y2Nlc3MnXG4gIHwgJ3dhcm5pbmcnO1xuXG5jb25zdCBBVURJT19UUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9sYWJfYW1iaWVudC5tcDMnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgY2xhbXA6ICdhc3NldHMvYXVkaW8vc2Z4X2NsYW1wLndhdicsXG4gIGh5ZHJhdWxpYzogJ2Fzc2V0cy9hdWRpby9zZnhfaHlkcmF1bGljLndhdicsXG4gIHlpZWxkOiAnYXNzZXRzL2F1ZGlvL3NmeF95aWVsZC53YXYnLFxuICBzbmFwX2JyaXR0bGU6ICdhc3NldHMvYXVkaW8vc2Z4X3NuYXBfYnJpdHRsZS53YXYnLFxuICBzbmFwX2R1Y3RpbGU6ICdhc3NldHMvYXVkaW8vc2Z4X3NuYXBfZHVjdGlsZS53YXYnLFxuICBzbmFwX3J1YmJlcjogJ2Fzc2V0cy9hdWRpby9zZnhfc25hcF9ydWJiZXIud2F2JyxcbiAgcmVsZWFzZTogJ2Fzc2V0cy9hdWRpby9zZnhfcmVsZWFzZS53YXYnLFxuICBzdWNjZXNzOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdWNjZXNzLndhdicsXG4gIHdhcm5pbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3dhcm5pbmcud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBMYWJBdWRpbyB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbG9hZGluZ1Byb21pc2U6IFByb21pc2U8dm9pZD4gfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICd5aWVsZF9wb2ludF9sYWJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkaW5nUHJvbWlzZSkge1xuICAgICAgdGhpcy5sb2FkaW5nUHJvbWlzZSA9IHRoaXMuYXVkaW9cbiAgICAgICAgLmxvYWQoQVVESU9fVFJBQ0tTKVxuICAgICAgICAudGhlbigoKSA9PiB7XG4gICAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuZW5zdXJlQmdtKCk7XG4gICAgICAgIH0pXG4gICAgICAgIC5jYXRjaCgoKSA9PiB7XG4gICAgICAgICAgLy8gSWdub3JlIGF1ZGlvIGxvYWQgZmFpbHVyZXMgaW4gaGVhZGxlc3Mvb2ZmbGluZSBlbnZpcm9ubWVudHNcbiAgICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5lbnN1cmVCZ20oKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVuc3VyZUJnbSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5iZ21TdGFydGVkIHx8ICF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yNCwgZmFkZU1zOiA2MDAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheShrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXI7IG1pbkdhcE1zPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KGtleSwgb3B0cyk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IE1BVEVSSUFMUywgZ2V0RWZmZWN0aXZlRnJhY3R1cmVTdHJhaW4gfSBmcm9tICcuLi9kYXRhL21hdGVyaWFscyc7XG5pbXBvcnQgdHlwZSB7IFRlbnNpbGVTaW0gfSBmcm9tICcuLi9zaW11bGF0aW9uL1RlbnNpbGVTaW0nO1xuaW1wb3J0IHR5cGUgeyBNYXRlcmlhbElkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgRnJhY3R1cmVQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICByb3Q6IG51bWJlcjtcbiAgdnJvdDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgUmlnU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHNpbSE6IFRlbnNpbGVTaW07XG4gIHByaXZhdGUgYmFja2Ryb3AhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcmlnRnJhbWUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgY2xhbXBVcHBlciE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjbGFtcExvd2VyITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHBpc3RvbkdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzYW1wbGVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYmVhY29uR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHJlYWRvdXRUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc3RhdHVzVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgcmlnQ2VudGVyWCA9IDMyMDtcbiAgcHJpdmF0ZSByaWdDZW50ZXJZID0gMzYwO1xuICBwcml2YXRlIHJpZ1NjYWxlID0gMTtcbiAgcHJpdmF0ZSB1cHBlckNsYW1wUmVzdFkgPSAyNjA7XG4gIHByaXZhdGUgbG93ZXJDbGFtcFkgPSA0NDA7XG4gIHByaXZhdGUgbWF4VHJhdmVsUHggPSAxMTA7XG4gIHByaXZhdGUgcmVjb2lsT2Zmc2V0ID0gMDtcbiAgcHJpdmF0ZSBhbmltVGltZSA9IDA7XG4gIHByaXZhdGUgcGFydGljbGVzOiBGcmFjdHVyZVBhcnRpY2xlW10gPSBbXTtcblxuICBwcml2YXRlIG9uU25hcEhhbmRsZXI/OiAobWF0SWQ6IE1hdGVyaWFsSWQpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25SZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnUmlnU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGJpbmRTaW0oc2ltOiBUZW5zaWxlU2ltKTogdm9pZCB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2xhYl9iYWNrZHJvcCcsICdhc3NldHMvYmFja2dyb3VuZHMvbGFiX2JhY2tkcm9wLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmlnX2ZyYW1lJywgJ2Fzc2V0cy9zcHJpdGVzL3JpZ19mcmFtZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NsYW1wX3VwcGVyJywgJ2Fzc2V0cy9zcHJpdGVzL2NsYW1wX3VwcGVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2xhbXBfbG93ZXInLCAnYXNzZXRzL3Nwcml0ZXMvY2xhbXBfbG93ZXIucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgdGhpcy5yZWNvaWxPZmZzZXQgPSAwO1xuICAgIHRoaXMuYW5pbVRpbWUgPSAwO1xuXG4gICAgLy8gMS4gQmFja2Ryb3BcbiAgICB0aGlzLmJhY2tkcm9wID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2xhYl9iYWNrZHJvcCcpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyAyLiBSaWcgRnJhbWVcbiAgICB0aGlzLnJpZ0ZyYW1lID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3JpZ19mcmFtZScpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyAzLiBIeWRyYXVsaWMgYWN0dWF0b3IgcGlzdG9uICYgY3Jvc3NoZWFkIGJhciAoYmVoaW5kIGNsYW1wcylcbiAgICB0aGlzLnBpc3RvbkdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMyk7XG5cbiAgICAvLyA0LiBUZW5zaWxlIFNhbXBsZSAoYmV0d2VlbiBjbGFtcHMsIGRyYXduIGJlZm9yZSBjbGFtcCBqYXdzIG92ZXJsYXAgZ3JpcHMpXG4gICAgdGhpcy5zYW1wbGVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuXG4gICAgLy8gNS4gVXBwZXIgJiBMb3dlciBDbGFtcHNcbiAgICB0aGlzLmNsYW1wVXBwZXIgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY2xhbXBfdXBwZXInKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDUpO1xuICAgIHRoaXMuY2xhbXBMb3dlciA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjbGFtcF9sb3dlcicpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNSk7XG5cbiAgICAvLyA2LiBTdGF0dXMgYmVhY29uICYgRlggcGFydGljbGVzXG4gICAgdGhpcy5iZWFjb25HZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDYpO1xuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDgpO1xuXG4gICAgLy8gNy4gRGllZ2V0aWMgUmlnIEJhc2UgTEVEIFJlYWRvdXRzXG4gICAgdGhpcy5yZWFkb3V0VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnMC4wIE1QYSAgfCAgMC4wMCUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg3KTtcblxuICAgIHRoaXMuc3RhdHVzVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnUkVBRFknLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzk0YTNiOCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg3KTtcblxuICAgIC8vIExheW91dCBmb3IgaW5pdGlhbCBkaW1lbnNpb25zXG4gICAgdGhpcy5sYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgLy8gU3Vic2NyaWJlIHRvIHJlc2l6ZSBhbmQgc2ltIHNuYXAgZXZlbnRzXG4gICAgdGhpcy5vblJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5vblJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5vblNuYXBIYW5kbGVyID0gKG1hdElkOiBNYXRlcmlhbElkKSA9PiB7XG4gICAgICB0aGlzLnNwYXduRnJhY3R1cmVCdXJzdChtYXRJZCk7XG4gICAgICB0aGlzLnJlY29pbE9mZnNldCA9IDIyICogdGhpcy5yaWdTY2FsZTtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDIyMCwgbWF0SWQgPT09ICdnbGFzcycgPyAwLjAwOSA6IDAuMDE0KTtcbiAgICB9O1xuICAgIGlmICh0aGlzLnNpbSkge1xuICAgICAgdGhpcy5zaW0ub24oJ3NuYXAnLCB0aGlzLm9uU25hcEhhbmRsZXIpO1xuICAgIH1cblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMub25SZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zaW0gJiYgdGhpcy5vblNuYXBIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2ltLm9mZignc25hcCcsIHRoaXMub25TbmFwSGFuZGxlcik7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iYWNrZHJvcCB8fCAhdGhpcy5yaWdGcmFtZSkgcmV0dXJuO1xuXG4gICAgLy8gQ292ZXItc2NhbGUgYmFja2Ryb3AgdG8gZnVsbCB2aWV3cG9ydFxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3IC8gdGhpcy5iYWNrZHJvcC53aWR0aCwgaCAvIHRoaXMuYmFja2Ryb3AuaGVpZ2h0KTtcbiAgICB0aGlzLmJhY2tkcm9wLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IGggPiB3ICYmIHcgPCA3NjA7XG5cbiAgICBpZiAoaXNQb3J0cmFpdCkge1xuICAgICAgLy8gVG9wIDQyJSBkZWRpY2F0ZWQgdG8gdGhlIHRlbnNpbGUgcmlnLCBib3R0b20gNTglIHRvIEhUTUwgY29uc29sZVxuICAgICAgY29uc3QgdG9wWm9uZUggPSBoICogMC40MjtcbiAgICAgIGNvbnN0IHRvcE9mZnNldCA9IDQ4OyAvLyBjbGVhciB0b3AgYmFyXG4gICAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxODAsIHRvcFpvbmVIIC0gdG9wT2Zmc2V0KTtcbiAgICAgIHRoaXMucmlnU2NhbGUgPSBNYXRoLm1pbigodyAqIDAuNjUpIC8gNTEyLCAoYXZhaWxIICogMC45NikgLyA1MTIpO1xuICAgICAgdGhpcy5yaWdDZW50ZXJYID0gdyAqIDAuNTtcbiAgICAgIHRoaXMucmlnQ2VudGVyWSA9IHRvcE9mZnNldCArIGF2YWlsSCAqIDAuNTI7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIExhbmRzY2FwZSAvIERlc2t0b3AgLyBFZGl0b3IgcGFuZTogTGVmdCA0NSUgZm9yIHJpZywgUmlnaHQgNTUlIGZvciBjb25zb2xlXG4gICAgICBjb25zdCBsZWZ0Wm9uZVcgPSB3ICogMC40NTtcbiAgICAgIGNvbnN0IHRvcE1hcmdpbiA9IDU0O1xuICAgICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMjQwLCBoIC0gdG9wTWFyZ2luIC0gMTYpO1xuICAgICAgdGhpcy5yaWdTY2FsZSA9IE1hdGgubWluKChsZWZ0Wm9uZVcgKiAwLjkyKSAvIDUxMiwgKGF2YWlsSCAqIDAuOTIpIC8gNTEyKTtcbiAgICAgIHRoaXMucmlnQ2VudGVyWCA9IGxlZnRab25lVyAqIDAuNTE7XG4gICAgICB0aGlzLnJpZ0NlbnRlclkgPSB0b3BNYXJnaW4gKyBhdmFpbEggKiAwLjUxO1xuICAgIH1cblxuICAgIHRoaXMucmlnRnJhbWUuc2V0UG9zaXRpb24odGhpcy5yaWdDZW50ZXJYLCB0aGlzLnJpZ0NlbnRlclkpLnNldFNjYWxlKHRoaXMucmlnU2NhbGUpO1xuXG4gICAgLy8gQ2xhbXAgc2l6aW5nIHJlbGF0aXZlIHRvIHJpZyBmcmFtZSAoNTEyeDUxMiBmcmFtZTsgY2xhbXBzIGFyZSAxMjh4MjU2KVxuICAgIGNvbnN0IGNsYW1wU2NhbGUgPSB0aGlzLnJpZ1NjYWxlICogMC4zNDtcbiAgICB0aGlzLmNsYW1wVXBwZXIuc2V0U2NhbGUoY2xhbXBTY2FsZSk7XG4gICAgdGhpcy5jbGFtcExvd2VyLnNldFNjYWxlKGNsYW1wU2NhbGUpO1xuXG4gICAgLy8gQmF5IGludGVyaW9yIGNvb3JkaW5hdGVzIGluIHJpZ0ZyYW1lIHNwYWNlOlxuICAgIC8vIEdpdmUgYSBnZW5lcm91cyBvcGVuIGdhdWdlIGxlbmd0aCBzbyB0aGUgc3BlY2ltZW4gaXMgY2xlYXJseSB2aXNpYmxlIGF0IHJlc3QgYW5kIHN0cmV0Y2hlcyBkcmFtYXRpY2FsbHlcbiAgICB0aGlzLmxvd2VyQ2xhbXBZID0gdGhpcy5yaWdDZW50ZXJZICsgMTAyICogdGhpcy5yaWdTY2FsZTtcbiAgICB0aGlzLnVwcGVyQ2xhbXBSZXN0WSA9IHRoaXMucmlnQ2VudGVyWSAtIDUwICogdGhpcy5yaWdTY2FsZTtcbiAgICB0aGlzLm1heFRyYXZlbFB4ID0gNjIgKiB0aGlzLnJpZ1NjYWxlO1xuXG4gICAgdGhpcy5jbGFtcExvd2VyLnNldFBvc2l0aW9uKHRoaXMucmlnQ2VudGVyWCwgdGhpcy5sb3dlckNsYW1wWSk7XG4gICAgdGhpcy5jbGFtcFVwcGVyLnNldFBvc2l0aW9uKHRoaXMucmlnQ2VudGVyWCwgdGhpcy51cHBlckNsYW1wUmVzdFkpO1xuXG4gICAgLy8gRGllZ2V0aWMgTEVEIHJlYWRvdXQgb24gcmlnIGJhc2UgcGxpbnRoXG4gICAgY29uc3QgYmFzZVJlYWRvdXRZID0gdGhpcy5yaWdDZW50ZXJZICsgMTg4ICogdGhpcy5yaWdTY2FsZTtcbiAgICBjb25zdCBmb250U2l6ZSA9IE1hdGgubWF4KDEwLCBNYXRoLnJvdW5kKDE1ICogdGhpcy5yaWdTY2FsZSkpO1xuICAgIGNvbnN0IHN1YlNpemUgPSBNYXRoLm1heCg5LCBNYXRoLnJvdW5kKDEwLjUgKiB0aGlzLnJpZ1NjYWxlKSk7XG4gICAgdGhpcy5yZWFkb3V0VGV4dC5zZXRQb3NpdGlvbih0aGlzLnJpZ0NlbnRlclgsIGJhc2VSZWFkb3V0WSAtIDcgKiB0aGlzLnJpZ1NjYWxlKS5zZXRGb250U2l6ZShmb250U2l6ZSk7XG4gICAgdGhpcy5zdGF0dXNUZXh0LnNldFBvc2l0aW9uKHRoaXMucmlnQ2VudGVyWCwgYmFzZVJlYWRvdXRZICsgMTEgKiB0aGlzLnJpZ1NjYWxlKS5zZXRGb250U2l6ZShzdWJTaXplKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLmFuaW1UaW1lICs9IGR0O1xuXG4gICAgaWYgKCF0aGlzLnNpbSkgcmV0dXJuO1xuXG4gICAgY29uc3QgbWF0ID0gTUFURVJJQUxTW3RoaXMuc2ltLm1hdGVyaWFsSWRdO1xuICAgIGNvbnN0IGVmZkZyYWMgPSBnZXRFZmZlY3RpdmVGcmFjdHVyZVN0cmFpbihtYXQsIHRoaXMuc2ltLmZhdGlndWVEYW1hZ2UpO1xuICAgIGNvbnN0IHN0cmFpbk5vcm0gPSBNYXRoLm1pbigxLCB0aGlzLnNpbS5zdHJhaW5QY3QgLyBNYXRoLm1heCgwLjAxLCBlZmZGcmFjKSk7XG5cbiAgICAvLyBEZWNheSBmcmFjdHVyZSByZWNvaWwgc21vb3RobHlcbiAgICB0aGlzLnJlY29pbE9mZnNldCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLnJlY29pbE9mZnNldCwgMCwgTWF0aC5taW4oMSwgZHQgKiA4KSk7XG5cbiAgICAvLyBDb21wdXRlIHVwcGVyIGNsYW1wIFkgcG9zaXRpb25cbiAgICBjb25zdCB0cmF2ZWwgPSBzdHJhaW5Ob3JtICogdGhpcy5tYXhUcmF2ZWxQeCAqIG1hdC52aXN1YWxNYXhUcmF2ZWw7XG4gICAgY29uc3Qgaml0dGVyWCA9XG4gICAgICAhdGhpcy5zaW0uZnJhY3R1cmVkICYmIHRoaXMuc2ltLmRhbmdlclJhdGlvID4gMC4yNVxuICAgICAgICA/IE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA2OCkgKiB0aGlzLnNpbS5kYW5nZXJSYXRpbyAqIDIuMiAqIHRoaXMucmlnU2NhbGVcbiAgICAgICAgOiAwO1xuICAgIGNvbnN0IHVwcGVyWSA9IHRoaXMudXBwZXJDbGFtcFJlc3RZIC0gdHJhdmVsIC0gKHRoaXMuc2ltLmZyYWN0dXJlZCA/IHRoaXMucmVjb2lsT2Zmc2V0IDogMCk7XG5cbiAgICB0aGlzLmNsYW1wVXBwZXIuc2V0UG9zaXRpb24odGhpcy5yaWdDZW50ZXJYICsgaml0dGVyWCAqIDAuNCwgdXBwZXJZKTtcbiAgICB0aGlzLmNsYW1wTG93ZXIuc2V0UG9zaXRpb24odGhpcy5yaWdDZW50ZXJYLCB0aGlzLmxvd2VyQ2xhbXBZKTtcblxuICAgIC8vIERyYXcgaHlkcmF1bGljIGFjdHVhdG9yIHNoYWZ0IGZyb20gdG9wIGNyb3NzaGVhZCB0byB1cHBlciBjbGFtcFxuICAgIHRoaXMuZHJhd0FjdHVhdG9yKHVwcGVyWSk7XG5cbiAgICAvLyBEcmF3IHRlbnNpbGUgZG9nLWJvbmUgc2FtcGxlIGJldHdlZW4gdGhlIGphd3NcbiAgICBjb25zdCB1cHBlckphd1RpcFkgPSB1cHBlclkgKyAzMCAqIHRoaXMucmlnU2NhbGU7XG4gICAgY29uc3QgbG93ZXJKYXdUaXBZID0gdGhpcy5sb3dlckNsYW1wWSAtIDMwICogdGhpcy5yaWdTY2FsZTtcbiAgICB0aGlzLmRyYXdTYW1wbGUodXBwZXJKYXdUaXBZLCBsb3dlckphd1RpcFksIGppdHRlclgpO1xuXG4gICAgLy8gRHJhdyBzdGF0dXMgYmVhY29uIExFRHMgb24gY3Jvc3NoZWFkXG4gICAgdGhpcy5kcmF3QmVhY29ucygpO1xuXG4gICAgLy8gVXBkYXRlIGRpZWdldGljIGJhc2UgdGV4dFxuICAgIGNvbnN0IHN0cmVzc1N0ciA9IGAke3RoaXMuc2ltLnN0cmVzc01QYS50b0ZpeGVkKDApfSBNUGFgO1xuICAgIGNvbnN0IHN0cmFpblN0ciA9IGAke3RoaXMuc2ltLnN0cmFpblBjdC50b0ZpeGVkKHRoaXMuc2ltLnN0cmFpblBjdCA8IDEwID8gMiA6IDEpfSVgO1xuICAgIHRoaXMucmVhZG91dFRleHQuc2V0VGV4dChgJHtzdHJlc3NTdHJ9ICB8ICAke3N0cmFpblN0cn1gKTtcblxuICAgIGNvbnN0IHBoYXNlQ29sb3IgPVxuICAgICAgdGhpcy5zaW0ucGhhc2UgPT09ICdmcmFjdHVyZWQnXG4gICAgICAgID8gJyNlZjQ0NDQnXG4gICAgICAgIDogdGhpcy5zaW0ucGhhc2UgPT09ICdjcml0aWNhbCdcbiAgICAgICAgICA/ICcjZmI3MTg1J1xuICAgICAgICAgIDogdGhpcy5zaW0ucGhhc2UgPT09ICduZWNraW5nJyB8fCB0aGlzLnNpbS5waGFzZSA9PT0gJ3lpZWxkaW5nJ1xuICAgICAgICAgICAgPyAnI2Y1OWUwYidcbiAgICAgICAgICAgIDogJyMzOGJkZjgnO1xuICAgIHRoaXMucmVhZG91dFRleHQuc2V0Q29sb3IocGhhc2VDb2xvcik7XG5cbiAgICBjb25zdCBzdGF0dXNMYWJlbCA9XG4gICAgICB0aGlzLnNpbS5hY3RpdmVIYXphcmQgPT09ICdvdmVybG9hZCdcbiAgICAgICAgPyAnT1ZFUkxPQUQgU1BJS0UhJ1xuICAgICAgICA6IHRoaXMuc2ltLmFjdGl2ZUhhemFyZCA9PT0gJ2ZhdGlndWUnXG4gICAgICAgICAgPyBgRkFUSUdVRSBDWUNMRSAke3RoaXMuc2ltLmZhdGlndWVDeWNsZXN9YFxuICAgICAgICAgIDogdGhpcy5zaW0ucGhhc2UgPT09ICdmcmFjdHVyZWQnXG4gICAgICAgICAgICA/ICdTQU1QTEUgRlJBQ1RVUkVEJ1xuICAgICAgICAgICAgOiB0aGlzLnNpbS5waGFzZSA9PT0gJ2NyaXRpY2FsJ1xuICAgICAgICAgICAgICA/ICdDUklUSUNBTCBMT0FEISdcbiAgICAgICAgICAgICAgOiB0aGlzLnNpbS5waGFzZSA9PT0gJ25lY2tpbmcnXG4gICAgICAgICAgICAgICAgPyAnTkVDS0lORyAvIFNPRlRFTklORydcbiAgICAgICAgICAgICAgICA6IHRoaXMuc2ltLnBoYXNlID09PSAneWllbGRpbmcnXG4gICAgICAgICAgICAgICAgICA/ICdQTEFTVElDIFlJRUxESU5HJ1xuICAgICAgICAgICAgICAgICAgOiB0aGlzLnNpbS5zdHJhaW5QY3QgPiAwLjAxXG4gICAgICAgICAgICAgICAgICAgID8gJ0VMQVNUSUMgU1RSRVRDSCdcbiAgICAgICAgICAgICAgICAgICAgOiAnQ0xBTVBFRCBcdTIwMjIgUkVBRFknO1xuICAgIHRoaXMuc3RhdHVzVGV4dC5zZXRUZXh0KHN0YXR1c0xhYmVsKS5zZXRDb2xvcihwaGFzZUNvbG9yKTtcblxuICAgIC8vIFVwZGF0ZSBmcmFjdHVyZSBwYXJ0aWNsZXNcbiAgICB0aGlzLnVwZGF0ZVBhcnRpY2xlcyhkdCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdBY3R1YXRvcih1cHBlckNsYW1wWTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMucGlzdG9uR2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBjb25zdCBjcm9zc2hlYWRCb3R0b21ZID0gdGhpcy5yaWdDZW50ZXJZIC0gMTU2ICogdGhpcy5yaWdTY2FsZTtcbiAgICBjb25zdCByb2RXID0gMTggKiB0aGlzLnJpZ1NjYWxlO1xuICAgIGNvbnN0IHJvZEggPSBNYXRoLm1heCg4LCB1cHBlckNsYW1wWSAtIGNyb3NzaGVhZEJvdHRvbVkpO1xuXG4gICAgLy8gQ2hyb21lIHBpc3RvbiBzaGFmdFxuICAgIGcuZmlsbFN0eWxlKDB4NjQ3NDhiLCAxKTtcbiAgICBnLmZpbGxSZWN0KHRoaXMucmlnQ2VudGVyWCAtIHJvZFcgKiAwLjUsIGNyb3NzaGVhZEJvdHRvbVksIHJvZFcsIHJvZEgpO1xuICAgIGcuZmlsbFN0eWxlKDB4Y2JkNWUxLCAwLjcpO1xuICAgIGcuZmlsbFJlY3QodGhpcy5yaWdDZW50ZXJYIC0gcm9kVyAqIDAuMjUsIGNyb3NzaGVhZEJvdHRvbVksIHJvZFcgKiAwLjM1LCByb2RIKTtcbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4MWUyOTNiLCAwLjkpO1xuICAgIGcuc3Ryb2tlUmVjdCh0aGlzLnJpZ0NlbnRlclggLSByb2RXICogMC41LCBjcm9zc2hlYWRCb3R0b21ZLCByb2RXLCByb2RIKTtcblxuICAgIC8vIEhvcml6b250YWwgbW92aW5nIGNyb3NzaGVhZCBiZWFtIGNvbm5lY3RpbmcgdG8gZ3VpZGUgc2NyZXdzXG4gICAgY29uc3QgYmVhbVkgPSB1cHBlckNsYW1wWSAtIDM4ICogdGhpcy5yaWdTY2FsZTtcbiAgICBjb25zdCBiZWFtVyA9IDI0OCAqIHRoaXMucmlnU2NhbGU7XG4gICAgY29uc3QgYmVhbUggPSAxOCAqIHRoaXMucmlnU2NhbGU7XG4gICAgZy5maWxsU3R5bGUoMHgzMzQxNTUsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHRoaXMucmlnQ2VudGVyWCAtIGJlYW1XICogMC41LCBiZWFtWSwgYmVhbVcsIGJlYW1ILCA0ICogdGhpcy5yaWdTY2FsZSk7XG4gICAgZy5maWxsU3R5bGUoMHg0NzU1NjksIDEpO1xuICAgIGcuZmlsbFJlY3QodGhpcy5yaWdDZW50ZXJYIC0gYmVhbVcgKiAwLjQ4LCBiZWFtWSArIDIgKiB0aGlzLnJpZ1NjYWxlLCBiZWFtVyAqIDAuOTYsIDQgKiB0aGlzLnJpZ1NjYWxlKTtcbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4MGYxNzJhLCAwLjkpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QodGhpcy5yaWdDZW50ZXJYIC0gYmVhbVcgKiAwLjUsIGJlYW1ZLCBiZWFtVywgYmVhbUgsIDQgKiB0aGlzLnJpZ1NjYWxlKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NhbXBsZSh0b3BZOiBudW1iZXIsIGJvdHRvbVk6IG51bWJlciwgaml0dGVyWDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuc2FtcGxlR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IG1hdCA9IE1BVEVSSUFMU1t0aGlzLnNpbS5tYXRlcmlhbElkXTtcbiAgICBjb25zdCBjeCA9IHRoaXMucmlnQ2VudGVyWCArIGppdHRlclg7XG4gICAgY29uc3QgdG90YWxIID0gTWF0aC5tYXgoMjQsIGJvdHRvbVkgLSB0b3BZKTtcbiAgICBjb25zdCBoYWxmQmFzZVcgPSAxNCAqIHRoaXMucmlnU2NhbGU7XG4gICAgY29uc3QgZ3JpcFcgPSAyMCAqIHRoaXMucmlnU2NhbGU7XG5cbiAgICAvLyBCbGVuZCBiYXNlIGNvbG9yIC0+IGJyaWdodCB3YXJuaW5nIHJlZCBhcyBkYW5nZXJSYXRpbyAtPiAxXG4gICAgY29uc3QgZGFuZ2VyID0gdGhpcy5zaW0uZGFuZ2VyUmF0aW87XG4gICAgY29uc3QgZmlsbENvbG9yID0gdGhpcy5sZXJwQ29sb3IobWF0LmJhc2VDb2xvciwgMHhmZjI0MzgsIE1hdGgucG93KGRhbmdlciwgMS4zNSkgKiAwLjg4KTtcbiAgICBjb25zdCBoaUNvbG9yID0gdGhpcy5sZXJwQ29sb3IobWF0LmhpZ2hsaWdodENvbG9yLCAweGZmOWFhNCwgTWF0aC5wb3coZGFuZ2VyLCAxLjM1KSAqIDAuNzgpO1xuICAgIGNvbnN0IGVkZ2VDb2xvciA9IHRoaXMubGVycENvbG9yKG1hdC5lZGdlQ29sb3IsIDB4OTkxMTIyLCBkYW5nZXIgKiAwLjgpO1xuXG4gICAgLy8gRGFuZ2VyIHJlZCB0aGVybWFsL3N0cmVzcyBnbG93IGJlaGluZCBzYW1wbGUgd2hlbiBuZWFyIGJyZWFraW5nIHBvaW50XG4gICAgaWYgKGRhbmdlciA+IDAuMTUgJiYgIXRoaXMuc2ltLmZyYWN0dXJlZCkge1xuICAgICAgY29uc3QgZ2xvd1B1bHNlID0gMC4yNSArIDAuMTUgKiBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogMTgpO1xuICAgICAgZy5maWxsU3R5bGUoMHhmZjI0MzgsIGRhbmdlciAqIGdsb3dQdWxzZSk7XG4gICAgICBnLmZpbGxFbGxpcHNlKGN4LCAodG9wWSArIGJvdHRvbVkpICogMC41LCBoYWxmQmFzZVcgKiAzLjgsIHRvdGFsSCAqIDAuODUpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNpbS5mcmFjdHVyZWQpIHtcbiAgICAgIC8vIERyYXcgdHdvIHNuYXBwZWQgaGFsdmVzIHJlY29pbGluZyB0b3dhcmQgdG9wICYgYm90dG9tIGNsYW1wc1xuICAgICAgY29uc3QgZ2FwID0gKDE4ICsgdGhpcy5yZWNvaWxPZmZzZXQgKiAwLjYpICogdGhpcy5yaWdTY2FsZTtcbiAgICAgIGNvbnN0IG1pZFkgPSAodG9wWSArIGJvdHRvbVkpICogMC41O1xuICAgICAgdGhpcy5kcmF3U2FtcGxlSGFsZihnLCBjeCwgdG9wWSwgbWlkWSAtIGdhcCAqIDAuNSwgaGFsZkJhc2VXLCBncmlwVywgbWF0Lm1heE5lY2tpbmcgKiB0aGlzLnNpbS5uZWNraW5nUmF0aW8sIGZpbGxDb2xvciwgaGlDb2xvciwgZWRnZUNvbG9yLCB0cnVlKTtcbiAgICAgIHRoaXMuZHJhd1NhbXBsZUhhbGYoZywgY3gsIG1pZFkgKyBnYXAgKiAwLjUsIGJvdHRvbVksIGhhbGZCYXNlVywgZ3JpcFcsIG1hdC5tYXhOZWNraW5nICogdGhpcy5zaW0ubmVja2luZ1JhdGlvLCBmaWxsQ29sb3IsIGhpQ29sb3IsIGVkZ2VDb2xvciwgZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEJ1aWxkIHNtb290aCBkb2ctYm9uZSBwb2x5Z29uIHdpdGggbmVja2luZyB3YWlzdCAmIHN1YnRsZSB3YXJwIG5lYXIgYnJlYWtpbmdcbiAgICBjb25zdCBzZWdzID0gMjQ7XG4gICAgY29uc3QgbGVmdFB0czogUGhhc2VyLk1hdGguVmVjdG9yMltdID0gW107XG4gICAgY29uc3QgcmlnaHRQdHM6IFBoYXNlci5NYXRoLlZlY3RvcjJbXSA9IFtdO1xuICAgIGNvbnN0IG5lY2tTdHJlbmd0aCA9IG1hdC5tYXhOZWNraW5nICogdGhpcy5zaW0ubmVja2luZ1JhdGlvO1xuICAgIGNvbnN0IHdhcnBBbXAgPSBkYW5nZXIgPiAwLjM1ID8gKGRhbmdlciAtIDAuMzUpICogNC41ICogdGhpcy5yaWdTY2FsZSA6IDA7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzZWdzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gc2VnczsgLy8gMCA9IHRvcCwgMSA9IGJvdHRvbVxuICAgICAgY29uc3QgeSA9IHRvcFkgKyB0ICogdG90YWxIO1xuXG4gICAgICAvLyBXaWRlciBzaG91bGRlcnMgaW5zaWRlIHRvcC9ib3R0b20gY2xhbXAgamF3c1xuICAgICAgbGV0IHcgPSBoYWxmQmFzZVc7XG4gICAgICBpZiAodCA8IDAuMTQpIHtcbiAgICAgICAgY29uc3QgayA9IDEgLSB0IC8gMC4xNDtcbiAgICAgICAgdyA9IGhhbGZCYXNlVyArIChncmlwVyAtIGhhbGZCYXNlVykgKiBrICogaztcbiAgICAgIH0gZWxzZSBpZiAodCA+IDAuODYpIHtcbiAgICAgICAgY29uc3QgayA9ICh0IC0gMC44NikgLyAwLjE0O1xuICAgICAgICB3ID0gaGFsZkJhc2VXICsgKGdyaXBXIC0gaGFsZkJhc2VXKSAqIGsgKiBrO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gVW5pZm9ybSBlbGFzdGljIHRoaW5uaW5nIChQb2lzc29uIGVmZmVjdCkgKyBsb2NhbGl6ZWQgZHVjdGlsZSBuZWNraW5nIGluIHRoZSBtaWRkbGVcbiAgICAgICAgY29uc3QgcG9pc3NvblRoaW4gPSBNYXRoLm1pbigwLjE4LCAodGhpcy5zaW0uc3RyYWluUGN0IC8gTWF0aC5tYXgoMSwgbWF0LmZyYWN0dXJlU3RyYWluUGN0KSkgKiAwLjE2KTtcbiAgICAgICAgY29uc3QgZGlzdEZyb21NaWQgPSBNYXRoLmFicyh0IC0gMC41KSAvIDAuMzY7XG4gICAgICAgIGNvbnN0IG5lY2tCZWxsID0gTWF0aC5tYXgoMCwgTWF0aC5jb3MoTWF0aC5taW4oMSwgZGlzdEZyb21NaWQpICogTWF0aC5QSSAqIDAuNSkpO1xuICAgICAgICBjb25zdCBsb2NhbE5lY2sgPSBuZWNrU3RyZW5ndGggKiBuZWNrQmVsbCAqIG5lY2tCZWxsO1xuICAgICAgICB3ID0gaGFsZkJhc2VXICogTWF0aC5tYXgoMC4yOCwgMSAtIHBvaXNzb25UaGluIC0gbG9jYWxOZWNrKTtcbiAgICAgIH1cblxuICAgICAgLy8gVmlzaWJsZSB3YXJwIHdhdmUgd2hlbiBhcHByb2FjaGluZyBicmVha2luZyBwb2ludFxuICAgICAgY29uc3Qgd2FycFggPVxuICAgICAgICB3YXJwQW1wID4gMFxuICAgICAgICAgID8gTWF0aC5zaW4odCAqIE1hdGguUEkgKiAzICsgdGhpcy5hbmltVGltZSAqIDI4KSAqIHdhcnBBbXAgKiBNYXRoLnNpbih0ICogTWF0aC5QSSlcbiAgICAgICAgICA6IDA7XG5cbiAgICAgIGxlZnRQdHMucHVzaChuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihjeCAtIHcgKyB3YXJwWCwgeSkpO1xuICAgICAgcmlnaHRQdHMucHVzaChuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihjeCArIHcgKyB3YXJwWCwgeSkpO1xuICAgIH1cblxuICAgIC8vIEZpbGwgYm9keVxuICAgIGNvbnN0IHBvbHkgPSBbLi4ubGVmdFB0cywgLi4ucmlnaHRQdHMucmV2ZXJzZSgpXTtcbiAgICBnLmZpbGxTdHlsZShmaWxsQ29sb3IsIG1hdC5pZCA9PT0gJ2dsYXNzJyA/IDAuNzggOiAxKTtcbiAgICBnLmZpbGxQb2ludHMocG9seSwgdHJ1ZSk7XG5cbiAgICAvLyBTcGVjdWxhciBtZXRhbGxpYyAvIGdsYXNzIGhpZ2hsaWdodCBiYW5kXG4gICAgY29uc3QgaGlMZWZ0OiBQaGFzZXIuTWF0aC5WZWN0b3IyW10gPSBbXTtcbiAgICBjb25zdCBoaVJpZ2h0OiBQaGFzZXIuTWF0aC5WZWN0b3IyW10gPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzZWdzOyBpKyspIHtcbiAgICAgIGNvbnN0IGxwID0gbGVmdFB0c1tpXTtcbiAgICAgIGNvbnN0IHJwID0gcmlnaHRQdHNbc2VncyAtIGldOyAvLyByZXZlcnNlZCBiYWNrXG4gICAgICBjb25zdCBzcGFuID0gcnAueCAtIGxwLng7XG4gICAgICBoaUxlZnQucHVzaChuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihscC54ICsgc3BhbiAqIDAuMTgsIGxwLnkpKTtcbiAgICAgIGhpUmlnaHQucHVzaChuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihscC54ICsgc3BhbiAqIDAuNDIsIGxwLnkpKTtcbiAgICB9XG4gICAgZy5maWxsU3R5bGUoaGlDb2xvciwgbWF0LmlkID09PSAnZ2xhc3MnID8gMC42NSA6IDAuNDUpO1xuICAgIGcuZmlsbFBvaW50cyhbLi4uaGlMZWZ0LCAuLi5oaVJpZ2h0LnJldmVyc2UoKV0sIHRydWUpO1xuXG4gICAgLy8gQ3Jpc3Agb3V0bGluZVxuICAgIGcubGluZVN0eWxlKDIsIGVkZ2VDb2xvciwgMC45NSk7XG4gICAgZy5zdHJva2VQb2ludHMocG9seSwgdHJ1ZSk7XG5cbiAgICAvLyBGYXRpZ3VlIG1pY3JvLWZyYWN0dXJlIHN0cmVzcyBsaW5lcyBhdCB3YWlzdFxuICAgIGlmICh0aGlzLnNpbS5mYXRpZ3VlRGFtYWdlID4gMC4wOCkge1xuICAgICAgY29uc3QgY3JhY2tzID0gTWF0aC5taW4oNiwgTWF0aC5jZWlsKHRoaXMuc2ltLmZhdGlndWVEYW1hZ2UgKiA3KSk7XG4gICAgICBjb25zdCBtaWRZID0gKHRvcFkgKyBib3R0b21ZKSAqIDAuNTtcbiAgICAgIGcubGluZVN0eWxlKDEuNiwgMHgwZjE3MmEsIDAuODUpO1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBjcmFja3M7IGMrKykge1xuICAgICAgICBjb25zdCBjeSA9IG1pZFkgKyAoYyAtIGNyYWNrcyAvIDIpICogNyAqIHRoaXMucmlnU2NhbGU7XG4gICAgICAgIGNvbnN0IGRpciA9IGMgJSAyID09PSAwID8gLTEgOiAxO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLm1vdmVUbyhjeCArIGRpciAqIGhhbGZCYXNlVyAqIDAuNjUsIGN5KTtcbiAgICAgICAgZy5saW5lVG8oY3ggKyBkaXIgKiBoYWxmQmFzZVcgKiAwLjEyLCBjeSArIDMgKiB0aGlzLnJpZ1NjYWxlKTtcbiAgICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2FtcGxlSGFsZihcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgY3g6IG51bWJlcixcbiAgICB5U3RhcnQ6IG51bWJlcixcbiAgICB5RW5kOiBudW1iZXIsXG4gICAgaGFsZkJhc2VXOiBudW1iZXIsXG4gICAgZ3JpcFc6IG51bWJlcixcbiAgICBuZWNrU3RyZW5ndGg6IG51bWJlcixcbiAgICBmaWxsQ29sb3I6IG51bWJlcixcbiAgICBoaUNvbG9yOiBudW1iZXIsXG4gICAgZWRnZUNvbG9yOiBudW1iZXIsXG4gICAgaXNUb3A6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgdGlwVyA9IGhhbGZCYXNlVyAqIE1hdGgubWF4KDAuMzIsIDEgLSBuZWNrU3RyZW5ndGgpO1xuICAgIGNvbnN0IHB0czogUGhhc2VyLk1hdGguVmVjdG9yMltdID0gW107XG4gICAgaWYgKGlzVG9wKSB7XG4gICAgICBwdHMucHVzaChuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihjeCAtIGdyaXBXLCB5U3RhcnQpKTtcbiAgICAgIHB0cy5wdXNoKG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKGN4ICsgZ3JpcFcsIHlTdGFydCkpO1xuICAgICAgcHRzLnB1c2gobmV3IFBoYXNlci5NYXRoLlZlY3RvcjIoY3ggKyB0aXBXLCB5RW5kIC0gNCAqIHRoaXMucmlnU2NhbGUpKTtcbiAgICAgIC8vIEphZ2dlZCBzbmFwIGVkZ2VcbiAgICAgIHB0cy5wdXNoKG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKGN4ICsgdGlwVyAqIDAuMywgeUVuZCArIDMgKiB0aGlzLnJpZ1NjYWxlKSk7XG4gICAgICBwdHMucHVzaChuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihjeCAtIHRpcFcgKiAwLjI1LCB5RW5kIC0gMyAqIHRoaXMucmlnU2NhbGUpKTtcbiAgICAgIHB0cy5wdXNoKG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKGN4IC0gdGlwVywgeUVuZCArIDIgKiB0aGlzLnJpZ1NjYWxlKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHB0cy5wdXNoKG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKGN4IC0gdGlwVywgeVN0YXJ0ICsgMiAqIHRoaXMucmlnU2NhbGUpKTtcbiAgICAgIHB0cy5wdXNoKG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKGN4IC0gdGlwVyAqIDAuMjUsIHlTdGFydCAtIDMgKiB0aGlzLnJpZ1NjYWxlKSk7XG4gICAgICBwdHMucHVzaChuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihjeCArIHRpcFcgKiAwLjMsIHlTdGFydCArIDMgKiB0aGlzLnJpZ1NjYWxlKSk7XG4gICAgICBwdHMucHVzaChuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihjeCArIHRpcFcsIHlTdGFydCAtIDIgKiB0aGlzLnJpZ1NjYWxlKSk7XG4gICAgICBwdHMucHVzaChuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihjeCArIGdyaXBXLCB5RW5kKSk7XG4gICAgICBwdHMucHVzaChuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihjeCAtIGdyaXBXLCB5RW5kKSk7XG4gICAgfVxuXG4gICAgZy5maWxsU3R5bGUoZmlsbENvbG9yLCAwLjk1KTtcbiAgICBnLmZpbGxQb2ludHMocHRzLCB0cnVlKTtcbiAgICBnLmxpbmVTdHlsZSgyLCBlZGdlQ29sb3IsIDEpO1xuICAgIGcuc3Ryb2tlUG9pbnRzKHB0cywgdHJ1ZSk7XG5cbiAgICAvLyBJbm5lciBicmlnaHQgc25hcHBlZC1lZGdlIGhpZ2hsaWdodFxuICAgIGcuZmlsbFN0eWxlKGhpQ29sb3IsIDAuNCk7XG4gICAgZy5maWxsUmVjdChjeCAtIHRpcFcgKiAwLjM1LCB5U3RhcnQgKyA0LCB0aXBXICogMC40NSwgTWF0aC5tYXgoNCwgeUVuZCAtIHlTdGFydCAtIDgpKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JlYWNvbnMoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuYmVhY29uR2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBjb25zdCBjb2xvciA9XG4gICAgICB0aGlzLnNpbS5waGFzZSA9PT0gJ2ZyYWN0dXJlZCcgfHwgdGhpcy5zaW0ucGhhc2UgPT09ICdjcml0aWNhbCdcbiAgICAgICAgPyAweGVmNDQ0NFxuICAgICAgICA6IHRoaXMuc2ltLnBoYXNlID09PSAneWllbGRpbmcnIHx8IHRoaXMuc2ltLnBoYXNlID09PSAnbmVja2luZydcbiAgICAgICAgICA/IDB4ZjU5ZTBiXG4gICAgICAgICAgOiAweDM4YmRmODtcbiAgICBjb25zdCBwdWxzZSA9IDAuNTUgKyAwLjQ1ICogTWF0aC5zaW4odGhpcy5hbmltVGltZSAqICh0aGlzLnNpbS5kYW5nZXJSYXRpbyA+IDAuNCA/IDE0IDogNCkpO1xuICAgIGNvbnN0IGxlZFkgPSB0aGlzLnJpZ0NlbnRlclkgLSAyMjAgKiB0aGlzLnJpZ1NjYWxlO1xuICAgIGcuZmlsbFN0eWxlKGNvbG9yLCBwdWxzZSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QodGhpcy5yaWdDZW50ZXJYIC0gNDIgKiB0aGlzLnJpZ1NjYWxlLCBsZWRZLCA4NCAqIHRoaXMucmlnU2NhbGUsIDYgKiB0aGlzLnJpZ1NjYWxlLCAzKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GcmFjdHVyZUJ1cnN0KG1hdElkOiBNYXRlcmlhbElkKTogdm9pZCB7XG4gICAgY29uc3QgbWF0ID0gTUFURVJJQUxTW21hdElkXTtcbiAgICBjb25zdCBtaWRZID0gKHRoaXMuY2xhbXBVcHBlci55ICsgdGhpcy5jbGFtcExvd2VyLnkpICogMC41O1xuICAgIGNvbnN0IGNvdW50ID0gbWF0SWQgPT09ICdnbGFzcycgPyAzNiA6IDI0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY29uc3Qgc3BlZWQgPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oOTAsIG1hdElkID09PSAnZ2xhc3MnID8gMzgwIDogMjgwKSAqIHRoaXMucmlnU2NhbGU7XG4gICAgICBjb25zdCBjb2xvciA9XG4gICAgICAgIG1hdElkID09PSAnZ2xhc3MnXG4gICAgICAgICAgPyBpICUgMiA9PT0gMFxuICAgICAgICAgICAgPyAweGE1ZjNmY1xuICAgICAgICAgICAgOiAweGZmZmZmZlxuICAgICAgICAgIDogbWF0SWQgPT09ICdydWJiZXInXG4gICAgICAgICAgICA/IDB4NDc1NTY5XG4gICAgICAgICAgICA6IGkgJSAzID09PSAwXG4gICAgICAgICAgICAgID8gMHhmZWYwOGFcbiAgICAgICAgICAgICAgOiBpICUgMiA9PT0gMFxuICAgICAgICAgICAgICAgID8gMHhmOTczMTZcbiAgICAgICAgICAgICAgICA6IG1hdC5oaWdobGlnaHRDb2xvcjtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiB0aGlzLnJpZ0NlbnRlclggKyBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTEwLCAxMCkgKiB0aGlzLnJpZ1NjYWxlLFxuICAgICAgICB5OiBtaWRZICsgUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0xMiwgMTIpICogdGhpcy5yaWdTY2FsZSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSA0MCAqIHRoaXMucmlnU2NhbGUsXG4gICAgICAgIHNpemU6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigyLjUsIG1hdElkID09PSAnZ2xhc3MnID8gNi41IDogNSkgKiB0aGlzLnJpZ1NjYWxlLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgYWxwaGE6IDEsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjQsIDAuODUpLFxuICAgICAgICByb3Q6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLCBNYXRoLlBJICogMiksXG4gICAgICAgIHZyb3Q6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtOCwgOCksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBhcnRpY2xlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZnhHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAudnkgKz0gNDIwICogdGhpcy5yaWdTY2FsZSAqIGR0O1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnJvdCArPSBwLnZyb3QgKiBkdDtcbiAgICAgIGNvbnN0IGFscGhhID0gMSAtIHAubGlmZSAvIHAubWF4TGlmZTtcbiAgICAgIGcuZmlsbFN0eWxlKHAuY29sb3IsIGFscGhhKTtcbiAgICAgIGcuZmlsbFJlY3QocC54IC0gcC5zaXplICogMC41LCBwLnkgLSBwLnNpemUgKiAwLjUsIHAuc2l6ZSwgcC5zaXplICogMC43KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxlcnBDb2xvcihjMTogbnVtYmVyLCBjMjogbnVtYmVyLCB0OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IGsgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0KSk7XG4gICAgY29uc3QgcjEgPSAoYzEgPj4gMTYpICYgMHhmZjtcbiAgICBjb25zdCBnMSA9IChjMSA+PiA4KSAmIDB4ZmY7XG4gICAgY29uc3QgYjEgPSBjMSAmIDB4ZmY7XG4gICAgY29uc3QgcjIgPSAoYzIgPj4gMTYpICYgMHhmZjtcbiAgICBjb25zdCBnMiA9IChjMiA+PiA4KSAmIDB4ZmY7XG4gICAgY29uc3QgYjIgPSBjMiAmIDB4ZmY7XG4gICAgY29uc3QgciA9IE1hdGgucm91bmQocjEgKyAocjIgLSByMSkgKiBrKTtcbiAgICBjb25zdCBnID0gTWF0aC5yb3VuZChnMSArIChnMiAtIGcxKSAqIGspO1xuICAgIGNvbnN0IGIgPSBNYXRoLnJvdW5kKGIxICsgKGIyIC0gYjEpICogayk7XG4gICAgcmV0dXJuIChyIDw8IDE2KSB8IChnIDw8IDgpIHwgYjtcbiAgfVxufVxuIiwgImltcG9ydCB7IE1BVEVSSUFMUywgZXZhbHVhdGVFbnZlbG9wZVN0cmVzcywgZ2V0RWZmZWN0aXZlRnJhY3R1cmVTdHJhaW4gfSBmcm9tICcuLi9kYXRhL21hdGVyaWFscyc7XG5pbXBvcnQgdHlwZSB7IFRlbnNpbGVTaW0gfSBmcm9tICcuLi9zaW11bGF0aW9uL1RlbnNpbGVTaW0nO1xuXG5leHBvcnQgY2xhc3MgU3RyZXNzU3RyYWluUGxvdHRlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBzaW06IFRlbnNpbGVTaW07XG4gIHByaXZhdGUgcHVsc2VUaW1lID0gMDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBzaW06IFRlbnNpbGVTaW0pIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCcyRCBjb250ZXh0IHVuYXZhaWxhYmxlIGZvciBTdHJlc3NTdHJhaW5QbG90dGVyJyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBpZiAocmVjdC53aWR0aCA8PSAwIHx8IHJlY3QuaGVpZ2h0IDw9IDApIHJldHVybjtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjb25zdCB0YXJnZXRXID0gTWF0aC5yb3VuZChyZWN0LndpZHRoICogZHByKTtcbiAgICBjb25zdCB0YXJnZXRIID0gTWF0aC5yb3VuZChyZWN0LmhlaWdodCAqIGRwcik7XG4gICAgaWYgKHRoaXMuY2FudmFzLndpZHRoICE9PSB0YXJnZXRXIHx8IHRoaXMuY2FudmFzLmhlaWdodCAhPT0gdGFyZ2V0SCkge1xuICAgICAgdGhpcy5jYW52YXMud2lkdGggPSB0YXJnZXRXO1xuICAgICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gdGFyZ2V0SDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnB1bHNlVGltZSArPSBkdDtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIGNvbnN0IHcgPSB0aGlzLmNhbnZhcy53aWR0aCAvIGRwcjtcbiAgICBjb25zdCBoID0gdGhpcy5jYW52YXMuaGVpZ2h0IC8gZHByO1xuICAgIGlmICh3IDwgNDAgfHwgaCA8IDQwKSByZXR1cm47XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZShkcHIsIGRwcik7XG5cbiAgICAvLyBCYWNrZ3JvdW5kIHBsYXRlXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDkxMTFkJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICBjb25zdCBwYWRMID0gNDg7XG4gICAgY29uc3QgcGFkUiA9IDE2O1xuICAgIGNvbnN0IHBhZFQgPSAyNjtcbiAgICBjb25zdCBwYWRCID0gMzQ7XG4gICAgY29uc3QgcGxvdFcgPSBNYXRoLm1heCg0MCwgdyAtIHBhZEwgLSBwYWRSKTtcbiAgICBjb25zdCBwbG90SCA9IE1hdGgubWF4KDQwLCBoIC0gcGFkVCAtIHBhZEIpO1xuXG4gICAgY29uc3QgbWF0ID0gTUFURVJJQUxTW3RoaXMuc2ltLm1hdGVyaWFsSWRdO1xuICAgIGNvbnN0IG1heFMgPSBtYXQuZ3JhcGhNYXhTdHJhaW5QY3Q7XG4gICAgY29uc3QgbWF4U3RyZXNzID0gbWF0LmdyYXBoTWF4TVBhO1xuXG4gICAgY29uc3QgdG9YID0gKHN0cmFpbjogbnVtYmVyKSA9PiBwYWRMICsgKE1hdGgubWluKG1heFMsIE1hdGgubWF4KDAsIHN0cmFpbikpIC8gbWF4UykgKiBwbG90VztcbiAgICBjb25zdCB0b1kgPSAoc3RyZXNzOiBudW1iZXIpID0+IHBhZFQgKyBwbG90SCAtIChNYXRoLm1pbihtYXhTdHJlc3MsIE1hdGgubWF4KDAsIHN0cmVzcykpIC8gbWF4U3RyZXNzKSAqIHBsb3RIO1xuXG4gICAgLy8gMS4gRWxhc3RpYyByZWdpb24gc3VidGxlIHRpbnQgYmFuZFxuICAgIGNvbnN0IGVsYXN0aWNFbmRYID0gdG9YKG1hdC55aWVsZFN0cmFpblBjdCk7XG4gICAgY29uc3QgZWxhc3RpY0dyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQocGFkTCwgMCwgZWxhc3RpY0VuZFgsIDApO1xuICAgIGVsYXN0aWNHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMTIpJyk7XG4gICAgZWxhc3RpY0dyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDU2LCAxODksIDI0OCwgMC4wNCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZWxhc3RpY0dyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KHBhZEwsIHBhZFQsIE1hdGgubWF4KDIsIGVsYXN0aWNFbmRYIC0gcGFkTCksIHBsb3RIKTtcblxuICAgIC8vIDIuIEdyaWQgbGluZXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjE0KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3QgeVN0ZXBzID0gNDtcbiAgICBjb25zdCB4U3RlcHMgPSA1O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHlTdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCB5ID0gcGFkVCArIChwbG90SCAqIGkpIC8geVN0ZXBzO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwYWRMLCB5KTtcbiAgICAgIGN0eC5saW5lVG8ocGFkTCArIHBsb3RXLCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY29uc3QgdmFsID0gTWF0aC5yb3VuZChtYXhTdHJlc3MgKiAoMSAtIGkgLyB5U3RlcHMpKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgICBjdHguZm9udCA9ICcxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoYCR7dmFsfWAsIHBhZEwgLSA3LCB5KTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSB4U3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgeCA9IHBhZEwgKyAocGxvdFcgKiBpKSAvIHhTdGVwcztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgcGFkVCk7XG4gICAgICBjdHgubGluZVRvKHgsIHBhZFQgKyBwbG90SCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGNvbnN0IHZhbCA9IChtYXhTICogaSkgLyB4U3RlcHM7XG4gICAgICBjb25zdCBsYWJlbCA9IG1heFMgPD0gNSA/IHZhbC50b0ZpeGVkKDEpIDogYCR7TWF0aC5yb3VuZCh2YWwpfWA7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICAgICAgY3R4LmZvbnQgPSAnMTFweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICAgIGN0eC5maWxsVGV4dChgJHtsYWJlbH0lYCwgeCwgcGFkVCArIHBsb3RIICsgNik7XG4gICAgfVxuXG4gICAgLy8gMy4gQ2hhbGxlbmdlIE1vZGUgVGFyZ2V0IC8gT3ZlcmxvYWQgUmVmZXJlbmNlIEJhbmRzXG4gICAgaWYgKHRoaXMuc2ltLm1vZGUgPT09ICdjaGFsbGVuZ2UnKSB7XG4gICAgICBjb25zdCBjaCA9IHRoaXMuc2ltLmdldEFjdGl2ZUNoYWxsZW5nZSgpO1xuICAgICAgY29uc3Qgb3BZID0gdG9ZKGNoLm9wZXJhdGluZ0xvYWRNUGEpO1xuICAgICAgY29uc3QgcGVha1kgPSB0b1koY2gucGVha0hhemFyZExvYWRNUGEpO1xuXG4gICAgICAvLyBPcGVyYXRpbmcgbG9hZCBkYXNoZWQgZ3JlZW4gbGluZVxuICAgICAgaWYgKGNoLm9wZXJhdGluZ0xvYWRNUGEgPD0gbWF4U3RyZXNzKSB7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgNF0pO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1MiwgMjExLCAxNTMsIDAuNzUpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHBhZEwsIG9wWSk7XG4gICAgICAgIGN0eC5saW5lVG8ocGFkTCArIHBsb3RXLCBvcFkpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzM0ZDM5OSc7XG4gICAgICAgIGN0eC5mb250ID0gJ2JvbGQgMTBweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KGBPUCBMT0FEICR7Y2gub3BlcmF0aW5nTG9hZE1QYX0gTVBhYCwgcGFkTCArIHBsb3RXIC0gNCwgb3BZIC0gMyk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFBlYWsgaGF6YXJkIGxvYWQgZGFzaGVkIG9yYW5nZS9yZWQgbGluZVxuICAgICAgaWYgKGNoLnBlYWtIYXphcmRMb2FkTVBhIDw9IG1heFN0cmVzcykge1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzQsIDNdKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjUxLCAxNDYsIDYwLCAwLjgpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHBhZEwsIHBlYWtZKTtcbiAgICAgICAgY3R4LmxpbmVUbyhwYWRMICsgcGxvdFcsIHBlYWtZKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmYjkyM2MnO1xuICAgICAgICBjdHguZm9udCA9ICdib2xkIDEwcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChgUEVBSyAke2NoLnBlYWtIYXphcmRMb2FkTVBhfSBNUGFgLCBwYWRMICsgcGxvdFcgLSA0LCBwZWFrWSAtIDMpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIEdob3N0IHRoZW9yZXRpY2FsIGVudmVsb3BlIHByZXZpZXcgKGZhaW50IGRvdHRlZCBndWlkZSBzbyBzdHVkZW50cyBzZWUgc2xvcGUgJiB5aWVsZClcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbMiwgNF0pO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMjgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBlZmZGcmFjID0gZ2V0RWZmZWN0aXZlRnJhY3R1cmVTdHJhaW4obWF0LCB0aGlzLnNpbS5mYXRpZ3VlRGFtYWdlKTtcbiAgICBjb25zdCBzdGVwcyA9IDY0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHMgPSAoZWZmRnJhYyAqIGkpIC8gc3RlcHM7XG4gICAgICBjb25zdCBzdCA9IGV2YWx1YXRlRW52ZWxvcGVTdHJlc3MobWF0LCBzLCB0aGlzLnNpbS5mYXRpZ3VlRGFtYWdlKTtcbiAgICAgIGNvbnN0IHB4ID0gdG9YKHMpO1xuICAgICAgY29uc3QgcHkgPSB0b1koc3QpO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIDUuIFlpZWxkIHBvaW50IHJlZmVyZW5jZSBkb3Qgb24gZW52ZWxvcGUgKGZvciBkdWN0aWxlIG1ldGFscylcbiAgICBpZiAobWF0LnlpZWxkU3RyZW5ndGhNUGEgIT09IG51bGwgJiYgbWF0LmlkICE9PSAncnViYmVyJykge1xuICAgICAgY29uc3QgeXggPSB0b1gobWF0LnlpZWxkU3RyYWluUGN0KTtcbiAgICAgIGNvbnN0IHl5ID0gdG9ZKGV2YWx1YXRlRW52ZWxvcGVTdHJlc3MobWF0LCBtYXQueWllbGRTdHJhaW5QY3QsIHRoaXMuc2ltLmZhdGlndWVEYW1hZ2UpKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goWzMsIDNdKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC40NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHl4LCBwYWRUKTtcbiAgICAgIGN0eC5saW5lVG8oeXgsIHBhZFQgKyBwbG90SCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y1OWUwYic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHl4LCB5eSwgNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LmZvbnQgPSAnYm9sZCAxMHB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICAgIGN0eC5maWxsVGV4dCgnWUlFTEQnLCBNYXRoLm1pbihwYWRMICsgcGxvdFcgLSAzNiwgeXggKyA2KSwgTWF0aC5tYXgocGFkVCArIDE0LCB5eSAtIDQpKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gNi4gTGl2ZSB0cmFjZWQgU3RyZXNzLVN0cmFpbiBjdXJ2ZVxuICAgIGNvbnN0IHB0cyA9IHRoaXMuc2ltLnRyYWNlUG9pbnRzO1xuICAgIGlmIChwdHMubGVuZ3RoID4gMSkge1xuICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgYSA9IHB0c1tpIC0gMV07XG4gICAgICAgIGNvbnN0IGIgPSBwdHNbaV07XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyh0b1goYS5zdHJhaW5QY3QpLCB0b1koYS5zdHJlc3NNUGEpKTtcbiAgICAgICAgY3R4LmxpbmVUbyh0b1goYi5zdHJhaW5QY3QpLCB0b1koYi5zdHJlc3NNUGEpKTtcbiAgICAgICAgaWYgKGIudW5sb2FkaW5nKSB7XG4gICAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjI2LCAyMzIsIDI0MCwgMC43MiknO1xuICAgICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgM10pO1xuICAgICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgICAgICAgY3R4LnN0cm9rZVN0eWxlID1cbiAgICAgICAgICAgIGIucGhhc2UgPT09ICdlbGFzdGljJ1xuICAgICAgICAgICAgICA/ICcjMzhiZGY4J1xuICAgICAgICAgICAgICA6IGIucGhhc2UgPT09ICd5aWVsZGluZydcbiAgICAgICAgICAgICAgICA/ICcjZjU5ZTBiJ1xuICAgICAgICAgICAgICAgIDogYi5waGFzZSA9PT0gJ25lY2tpbmcnXG4gICAgICAgICAgICAgICAgICA/ICcjZmI3MTg1J1xuICAgICAgICAgICAgICAgICAgOiAnI2VmNDQ0NCc7XG4gICAgICAgIH1cbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICB9XG5cbiAgICAvLyA3LiBQZXJtYW5lbnQgcGxhc3RpYyBzZXQgaW5kaWNhdG9yIG9uIFgtYXhpcyBpZiBzYW1wbGUgeWllbGRlZCAmIHVubG9hZGVkXG4gICAgaWYgKHRoaXMuc2ltLnBsYXN0aWNTdHJhaW5QY3QgPiAwLjA1ICYmICF0aGlzLnNpbS5mcmFjdHVyZWQpIHtcbiAgICAgIGNvbnN0IHB4ID0gdG9YKHRoaXMuc2ltLnBsYXN0aWNTdHJhaW5QY3QpO1xuICAgICAgY29uc3QgYmFzZVkgPSBwYWRUICsgcGxvdEg7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmNTllMGInO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhweCwgYmFzZVkpO1xuICAgICAgY3R4LmxpbmVUbyhweCAtIDUsIGJhc2VZIC0gNyk7XG4gICAgICBjdHgubGluZVRvKHB4ICsgNSwgYmFzZVkgLSA3KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gOC4gTGl2ZSBnbG93aW5nIHRyYWNlciBkb3QgKG9yIEZyYWN0dXJlIFgpXG4gICAgY29uc3QgY3VyWCA9IHRvWCh0aGlzLnNpbS5zdHJhaW5QY3QpO1xuICAgIGNvbnN0IGN1clkgPSB0b1kodGhpcy5zaW0uc3RyZXNzTVBhKTtcbiAgICBpZiAodGhpcy5zaW0uZnJhY3R1cmVkKSB7XG4gICAgICBjb25zdCBmeCA9IHRvWCh0aGlzLnNpbS5zdHJhaW5QY3QpO1xuICAgICAgY29uc3QgZnkgPSB0b1kodGhpcy5zaW0ucGVha1N0cmVzc01QYSk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2VmNDQ0NCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhmeCAtIDYsIGZ5IC0gNik7XG4gICAgICBjdHgubGluZVRvKGZ4ICsgNiwgZnkgKyA2KTtcbiAgICAgIGN0eC5tb3ZlVG8oZnggKyA2LCBmeSAtIDYpO1xuICAgICAgY3R4LmxpbmVUbyhmeCAtIDYsIGZ5ICsgNik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZjYTVhNSc7XG4gICAgICBjdHguZm9udCA9ICdib2xkIDExcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gZnggPiBwYWRMICsgcGxvdFcgKiAwLjY1ID8gJ3JpZ2h0JyA6ICdsZWZ0JztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICAgIGN0eC5maWxsVGV4dCgnU05BUCEnLCBmeCArIChmeCA+IHBhZEwgKyBwbG90VyAqIDAuNjUgPyAtOSA6IDkpLCBNYXRoLm1heChwYWRUICsgMTQsIGZ5IC0gNikpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDUgKyBNYXRoLnNpbih0aGlzLnB1bHNlVGltZSAqIDcpICogMS41O1xuICAgICAgY29uc3QgZG90Q29sb3IgPVxuICAgICAgICB0aGlzLnNpbS5waGFzZSA9PT0gJ2VsYXN0aWMnXG4gICAgICAgICAgPyAnIzM4YmRmOCdcbiAgICAgICAgICA6IHRoaXMuc2ltLnBoYXNlID09PSAneWllbGRpbmcnXG4gICAgICAgICAgICA/ICcjZjU5ZTBiJ1xuICAgICAgICAgICAgOiAnI2VmNDQ0NCc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZG90Q29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjI4O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjdXJYLCBjdXJZLCBwdWxzZSArIDQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjdXJYLCBjdXJZLCA0LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIDkuIEF4ZXMgZnJhbWUgJiBsYWJlbHNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzQ3NTU2OSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwYWRMLCBwYWRUKTtcbiAgICBjdHgubGluZVRvKHBhZEwsIHBhZFQgKyBwbG90SCk7XG4gICAgY3R4LmxpbmVUbyhwYWRMICsgcGxvdFcsIHBhZFQgKyBwbG90SCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQXhpcyB0aXRsZXNcbiAgICBjdHguZmlsbFN0eWxlID0gJyNjYmQ1ZTEnO1xuICAgIGN0eC5mb250ID0gJ2JvbGQgMTFweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjdHguZmlsbFRleHQoJ1NUUkVTUyAoTVBhKScsIHBhZEwgKyA0LCA2KTtcblxuICAgIC8vIFlvdW5nJ3MgTW9kdWx1cyBiYWRnZSB0b3AtcmlnaHRcbiAgICBjdHguZmlsbFN0eWxlID0gJyM5M2M1ZmQnO1xuICAgIGN0eC5mb250ID0gJ2JvbGQgMTFweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgY3R4LmZpbGxUZXh0KGBFID0gJHttYXQueW91bmdzTW9kdWx1c0dQYX0gR1BhYCwgcGFkTCArIHBsb3RXLCA2KTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2NiZDVlMSc7XG4gICAgY3R4LmZvbnQgPSAnYm9sZCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICBjdHguZmlsbFRleHQoJ1NUUkFJTiAoJSknLCBwYWRMICsgcGxvdFcsIGggLSAzKTtcblxuICAgIC8vIEVsYXN0aWMgbGFiZWxcbiAgICBpZiAoZWxhc3RpY0VuZFggLSBwYWRMID4gMzgpIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNzUpJztcbiAgICAgIGN0eC5mb250ID0gJ2JvbGQgOXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgICAgY3R4LmZpbGxUZXh0KCdFTEFTVElDJywgKHBhZEwgKyBlbGFzdGljRW5kWCkgKiAwLjUsIHBhZFQgKyA0KTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ0hBTExFTkdFUywgVFVUT1JJQUxfU1RFUFMsIFZPQ0FCX0VOVFJJRVMsIFZPQ0FCX09SREVSIH0gZnJvbSAnLi4vZGF0YS9lZHVjYXRpb24nO1xuaW1wb3J0IHsgTUFURVJJQUxfT1JERVIsIE1BVEVSSUFMUywgZ2V0RWZmZWN0aXZlRnJhY3R1cmVTdHJhaW4gfSBmcm9tICcuLi9kYXRhL21hdGVyaWFscyc7XG5pbXBvcnQgdHlwZSB7IFRlbnNpbGVTaW0gfSBmcm9tICcuLi9zaW11bGF0aW9uL1RlbnNpbGVTaW0nO1xuaW1wb3J0IHR5cGUgeyBMYWJBdWRpbyB9IGZyb20gJy4uL2F1ZGlvL0xhYkF1ZGlvJztcbmltcG9ydCB0eXBlIHsgQ2hhbGxlbmdlRXZhbFJlc3VsdCwgTWF0ZXJpYWxJZCwgU2ltU25hcHNob3QgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBMYWJVSSB7XG4gIHByaXZhdGUgc2ltOiBUZW5zaWxlU2ltO1xuICBwcml2YXRlIGF1ZGlvOiBMYWJBdWRpbztcbiAgcHJpdmF0ZSBvblVubG9ja0F1ZGlvOiAoKSA9PiB2b2lkO1xuXG4gIC8vIENhY2hlZCBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFJvb3QhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RlRnJlZUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG1vZGVDaGFsbGVuZ2VCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzY29yZUJhZGdlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHZvY2FiQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG1hdEJ1dHRvbnM6IE1hcDxNYXRlcmlhbElkLCBIVE1MQnV0dG9uRWxlbWVudD4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgbWF0U3VtbWFyeUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0cmljU3RyZXNzRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtZXRyaWNTdHJhaW5FbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1ldHJpY1BsYXN0aWNFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1ldHJpY1BoYXNlRWwhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGxvYWRTbGlkZXIhOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHB1bGxCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtaW51c0J0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHBsdXNCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWxlYXNlQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVzZXRCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBvdmVybG9hZEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGZhdGlndWVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGZyZWVDb250cm9sc1JvdyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNoYWxsZW5nZVBhbmVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2hhbGxlbmdlVGFic0VsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2hhbGxlbmdlQnJpZWZFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNoYWxsZW5nZVNwZWNzRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjZXJ0aWZ5QnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgY2hhbGxlbmdlUmVzdWx0Qm94ITogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbEJhbm5lciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsVGl0bGVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsVGV4dEVsITogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB2b2NhYk1vZGFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdm9jYWJUaXRsZUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdm9jYWJUYWdsaW5lRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2b2NhYkJvZHlFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZvY2FiRXhhbXBsZUVsITogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBnbG9zc2FyeU1vZGFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ2xvc3NhcnlMaXN0RWwhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHZvY2FiUXVldWU6IHN0cmluZ1tdID0gW107XG4gIHByaXZhdGUgYWN0aXZlVm9jYWJJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaXNEcmFnZ2luZ1NsaWRlciA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKHNpbTogVGVuc2lsZVNpbSwgYXVkaW86IExhYkF1ZGlvLCBvblVubG9ja0F1ZGlvOiAoKSA9PiB2b2lkKSB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMub25VbmxvY2tBdWRpbyA9IG9uVW5sb2NrQXVkaW87XG4gICAgdGhpcy5iaW5kRE9NKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZW5kZXJTbmFwc2hvdCh0aGlzLnNpbS5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgJChpZDogc3RyaW5nKTogSFRNTEVsZW1lbnQge1xuICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICAgIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBET00gZWxlbWVudCAjJHtpZH1gKTtcbiAgICByZXR1cm4gZWw7XG4gIH1cblxuICBwcml2YXRlIGJpbmRET00oKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLiQoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLmh1ZFJvb3QgPSB0aGlzLiQoJ2h1ZC1yb290Jyk7XG4gICAgdGhpcy5tb2RlRnJlZUJ0biA9IHRoaXMuJCgnYnRuLW1vZGUtZnJlZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMubW9kZUNoYWxsZW5nZUJ0biA9IHRoaXMuJCgnYnRuLW1vZGUtY2hhbGxlbmdlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5zY29yZUJhZGdlID0gdGhpcy4kKCdzY29yZS1iYWRnZScpO1xuICAgIHRoaXMubXV0ZUJ0biA9IHRoaXMuJCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnZvY2FiQnRuID0gdGhpcy4kKCdidG4tZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnR1dG9yaWFsQnRuID0gdGhpcy4kKCdidG4tdHV0b3JpYWwnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIGNvbnN0IG1hdEdyaWQgPSB0aGlzLiQoJ21hdGVyaWFsLWdyaWQnKTtcbiAgICBtYXRHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaWQgb2YgTUFURVJJQUxfT1JERVIpIHtcbiAgICAgIGNvbnN0IG0gPSBNQVRFUklBTFNbaWRdO1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdtYXQtYnRuJztcbiAgICAgIGJ0bi5kYXRhc2V0Lm1hdGVyaWFsID0gaWQ7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3BhbiBjbGFzcz1cIm1hdC1kb3RcIiBzdHlsZT1cImJhY2tncm91bmQ6JHttLmFjY2VudENzc31cIj48L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwibWF0LWluZm9cIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1hdC1uYW1lXCI+JHttLnNob3J0TmFtZX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJtYXQtc3ViXCI+JHttLmR1Y3RpbGl0eUNsYXNzfTwvc3Bhbj5cbiAgICAgICAgPC9zcGFuPlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5vblVubG9ja0F1ZGlvKCk7XG4gICAgICAgIHRoaXMuc2ltLnNlbGVjdE1hdGVyaWFsKGlkKTtcbiAgICAgIH0pO1xuICAgICAgbWF0R3JpZC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgdGhpcy5tYXRCdXR0b25zLnNldChpZCwgYnRuKTtcbiAgICB9XG5cbiAgICB0aGlzLm1hdFN1bW1hcnlFbCA9IHRoaXMuJCgnbWF0ZXJpYWwtc3VtbWFyeScpO1xuICAgIHRoaXMubWV0cmljU3RyZXNzRWwgPSB0aGlzLiQoJ21ldHJpYy1zdHJlc3MnKTtcbiAgICB0aGlzLm1ldHJpY1N0cmFpbkVsID0gdGhpcy4kKCdtZXRyaWMtc3RyYWluJyk7XG4gICAgdGhpcy5tZXRyaWNQbGFzdGljRWwgPSB0aGlzLiQoJ21ldHJpYy1wbGFzdGljJyk7XG4gICAgdGhpcy5tZXRyaWNQaGFzZUVsID0gdGhpcy4kKCdtZXRyaWMtcGhhc2UnKTtcblxuICAgIHRoaXMubG9hZFNsaWRlciA9IHRoaXMuJCgnbG9hZC1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMucHVsbEJ0biA9IHRoaXMuJCgnYnRuLXB1bGwnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLm1pbnVzQnRuID0gdGhpcy4kKCdidG4tbWludXMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnBsdXNCdG4gPSB0aGlzLiQoJ2J0bi1wbHVzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5yZWxlYXNlQnRuID0gdGhpcy4kKCdidG4tcmVsZWFzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMucmVzZXRCdG4gPSB0aGlzLiQoJ2J0bi1yZXNldCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMub3ZlcmxvYWRCdG4gPSB0aGlzLiQoJ2J0bi1vdmVybG9hZCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZmF0aWd1ZUJ0biA9IHRoaXMuJCgnYnRuLWZhdGlndWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuZnJlZUNvbnRyb2xzUm93ID0gdGhpcy4kKCdmcmVlLWNvbnRyb2xzJyk7XG4gICAgdGhpcy5jaGFsbGVuZ2VQYW5lbCA9IHRoaXMuJCgnY2hhbGxlbmdlLXBhbmVsJyk7XG4gICAgdGhpcy5jaGFsbGVuZ2VUYWJzRWwgPSB0aGlzLiQoJ2NoYWxsZW5nZS10YWJzJyk7XG4gICAgdGhpcy5jaGFsbGVuZ2VCcmllZkVsID0gdGhpcy4kKCdjaGFsbGVuZ2UtYnJpZWYnKTtcbiAgICB0aGlzLmNoYWxsZW5nZVNwZWNzRWwgPSB0aGlzLiQoJ2NoYWxsZW5nZS1zcGVjcycpO1xuICAgIHRoaXMuY2VydGlmeUJ0biA9IHRoaXMuJCgnYnRuLWNlcnRpZnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmNoYWxsZW5nZVJlc3VsdEJveCA9IHRoaXMuJCgnY2hhbGxlbmdlLXJlc3VsdCcpO1xuXG4gICAgdGhpcy50dXRvcmlhbEJhbm5lciA9IHRoaXMuJCgndHV0b3JpYWwtYmFubmVyJyk7XG4gICAgdGhpcy50dXRvcmlhbFRpdGxlRWwgPSB0aGlzLiQoJ3R1dG9yaWFsLXRpdGxlJyk7XG4gICAgdGhpcy50dXRvcmlhbFRleHRFbCA9IHRoaXMuJCgndHV0b3JpYWwtdGV4dCcpO1xuXG4gICAgdGhpcy52b2NhYk1vZGFsID0gdGhpcy4kKCd2b2NhYi1tb2RhbCcpO1xuICAgIHRoaXMudm9jYWJUaXRsZUVsID0gdGhpcy4kKCd2b2NhYi10aXRsZScpO1xuICAgIHRoaXMudm9jYWJUYWdsaW5lRWwgPSB0aGlzLiQoJ3ZvY2FiLXRhZ2xpbmUnKTtcbiAgICB0aGlzLnZvY2FiQm9keUVsID0gdGhpcy4kKCd2b2NhYi1ib2R5Jyk7XG4gICAgdGhpcy52b2NhYkV4YW1wbGVFbCA9IHRoaXMuJCgndm9jYWItZXhhbXBsZScpO1xuXG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsID0gdGhpcy4kKCdnbG9zc2FyeS1tb2RhbCcpO1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0RWwgPSB0aGlzLiQoJ2dsb3NzYXJ5LWxpc3QnKTtcblxuICAgIC8vIEJ1aWxkIGNoYWxsZW5nZSBzZWxlY3RvciB0YWJzXG4gICAgdGhpcy5jaGFsbGVuZ2VUYWJzRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBjaCBvZiBDSEFMTEVOR0VTKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2NoLXRhYic7XG4gICAgICBidG4uZGF0YXNldC5jaGFsbGVuZ2UgPSBjaC5pZDtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IGNoLnNob3J0VGl0bGU7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMub25VbmxvY2tBdWRpbygpO1xuICAgICAgICB0aGlzLnNpbS5zZWxlY3RDaGFsbGVuZ2UoY2guaWQpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmNoYWxsZW5nZVRhYnNFbC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICAvLyBTdGFydCBMYWIgYnV0dG9ucyBvbiB0aXRsZSBvdmVybGF5XG4gICAgdGhpcy4kKCdidG4tc3RhcnQtbGFiJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm9uVW5sb2NrQXVkaW8oKTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0TGFiKGZhbHNlKTtcbiAgICB9KTtcbiAgICB0aGlzLiQoJ2J0bi1zdGFydC1za2lwJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm9uVW5sb2NrQXVkaW8oKTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0TGFiKHRydWUpO1xuICAgIH0pO1xuXG4gICAgLy8gTW9kZSB0YWJzXG4gICAgdGhpcy5tb2RlRnJlZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub25VbmxvY2tBdWRpbygpO1xuICAgICAgdGhpcy5zaW0uc2V0TW9kZSgnZnJlZScpO1xuICAgIH0pO1xuICAgIHRoaXMubW9kZUNoYWxsZW5nZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub25VbmxvY2tBdWRpbygpO1xuICAgICAgdGhpcy5zaW0uc2V0TW9kZSgnY2hhbGxlbmdlJyk7XG4gICAgfSk7XG5cbiAgICAvLyBUb3AgYmFyIHV0aWxpdGllc1xuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub25VbmxvY2tBdWRpbygpO1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc2ltLm11dGVkID0gbXV0ZWQ7XG4gICAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTT1VORDogT0ZGJyA6ICdTT1VORDogT04nO1xuICAgIH0pO1xuICAgIHRoaXMudm9jYWJCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm9uVW5sb2NrQXVkaW8oKTtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgfSk7XG4gICAgdGhpcy50dXRvcmlhbEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub25VbmxvY2tBdWRpbygpO1xuICAgICAgdGhpcy5zaW0ucmVwbGF5VHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIC8vIFB1bGwgaG9sZCBidXR0b24gKHBvaW50ZXIgZXZlbnRzIGZvciBtb3VzZSArIHRvdWNoKVxuICAgIGNvbnN0IHN0YXJ0UHVsbCA9IChlOiBFdmVudCkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5vblVubG9ja0F1ZGlvKCk7XG4gICAgICB0aGlzLnNpbS5zZXRQdWxsaW5nKHRydWUpO1xuICAgIH07XG4gICAgY29uc3Qgc3RvcFB1bGwgPSAoKSA9PiB7XG4gICAgICB0aGlzLnNpbS5zZXRQdWxsaW5nKGZhbHNlKTtcbiAgICB9O1xuICAgIHRoaXMucHVsbEJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHN0YXJ0UHVsbCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIHN0b3BQdWxsKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIHN0b3BQdWxsKTtcblxuICAgIC8vIEZpbmUgKy8tIG51ZGdlIGJ1dHRvbnNcbiAgICB0aGlzLnBsdXNCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm9uVW5sb2NrQXVkaW8oKTtcbiAgICAgIHRoaXMuc2ltLm51ZGdlU3RyYWluKDAuMDYpO1xuICAgIH0pO1xuICAgIHRoaXMubWludXNCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm9uVW5sb2NrQXVkaW8oKTtcbiAgICAgIHRoaXMuc2ltLm51ZGdlU3RyYWluKC0wLjA2KTtcbiAgICB9KTtcblxuICAgIC8vIFRhY3RpbGUgbG9hZCBzbGlkZXJcbiAgICB0aGlzLmxvYWRTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLm9uVW5sb2NrQXVkaW8oKTtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ1NsaWRlciA9IHRydWU7XG4gICAgfSk7XG4gICAgdGhpcy5sb2FkU2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5vblVubG9ja0F1ZGlvKCk7XG4gICAgICBjb25zdCB2ID0gcGFyc2VGbG9hdCh0aGlzLmxvYWRTbGlkZXIudmFsdWUpIC8gMTAwO1xuICAgICAgdGhpcy5zaW0uc2V0VGFyZ2V0U2xpZGVyKHYpO1xuICAgIH0pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmdTbGlkZXIgPSBmYWxzZTtcbiAgICB9KTtcblxuICAgIC8vIFJlbGVhc2UgJiBSZXNldFxuICAgIHRoaXMucmVsZWFzZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub25VbmxvY2tBdWRpbygpO1xuICAgICAgdGhpcy5zaW0ucmVsZWFzZUxvYWQoKTtcbiAgICB9KTtcbiAgICB0aGlzLnJlc2V0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5vblVubG9ja0F1ZGlvKCk7XG4gICAgICB0aGlzLnNpbS5yZXNldFNhbXBsZSgpO1xuICAgIH0pO1xuXG4gICAgLy8gRnJlZSBMYWIgSGF6YXJkc1xuICAgIHRoaXMub3ZlcmxvYWRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm9uVW5sb2NrQXVkaW8oKTtcbiAgICAgIHRoaXMuc2ltLnRyaWdnZXJPdmVybG9hZFNwaWtlKCk7XG4gICAgfSk7XG4gICAgdGhpcy5mYXRpZ3VlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5vblVubG9ja0F1ZGlvKCk7XG4gICAgICB0aGlzLnNpbS50cmlnZ2VyRmF0aWd1ZUN5Y2xpbmcoKTtcbiAgICB9KTtcblxuICAgIC8vIENoYWxsZW5nZSBDZXJ0aWZpY2F0aW9uIFJ1blxuICAgIHRoaXMuY2VydGlmeUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub25VbmxvY2tBdWRpbygpO1xuICAgICAgdGhpcy5zaW0ucnVuQ2hhbGxlbmdlQ2VydGlmaWNhdGlvbigpO1xuICAgIH0pO1xuXG4gICAgLy8gVHV0b3JpYWwgc2tpcFxuICAgIHRoaXMuJCgnYnRuLXNraXAtdHV0b3JpYWwnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub25VbmxvY2tBdWRpbygpO1xuICAgICAgdGhpcy5zaW0uc2tpcFR1dG9yaWFsKCk7XG4gICAgfSk7XG5cbiAgICAvLyBWb2NhYiBtb2RhbCBjbG9zZVxuICAgIHRoaXMuJCgnYnRuLXZvY2FiLWNsb3NlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm9uVW5sb2NrQXVkaW8oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VWb2NhYk1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICAvLyBHbG9zc2FyeSBtb2RhbCBjbG9zZVxuICAgIHRoaXMuJCgnYnRuLWdsb3NzYXJ5LWNsb3NlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm9uVW5sb2NrQXVkaW8oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdBcnJvd1VwJyB8fCBlLmNvZGUgPT09ICdLZXlXJykge1xuICAgICAgICBpZiAoIXRoaXMuYWN0aXZlVm9jYWJJZCAmJiB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLm9uVW5sb2NrQXVkaW8oKTtcbiAgICAgICAgICB0aGlzLnNpbS5zZXRQdWxsaW5nKHRydWUpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93RG93bicgfHwgZS5jb2RlID09PSAnS2V5UycpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLm9uVW5sb2NrQXVkaW8oKTtcbiAgICAgICAgdGhpcy5zaW0ucmVsZWFzZUxvYWQoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5UicpIHtcbiAgICAgICAgdGhpcy5vblVubG9ja0F1ZGlvKCk7XG4gICAgICAgIHRoaXMuc2ltLnJlc2V0U2FtcGxlKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgaWYgKHRoaXMuYWN0aXZlVm9jYWJJZCkgdGhpcy5jbG9zZVZvY2FiTW9kYWwoKTtcbiAgICAgICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIChlKSA9PiB7XG4gICAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ0Fycm93VXAnIHx8IGUuY29kZSA9PT0gJ0tleVcnKSB7XG4gICAgICAgIHRoaXMuc2ltLnNldFB1bGxpbmcoZmFsc2UpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gU2ltIGxpc3RlbmVyc1xuICAgIHRoaXMuc2ltLm9uKCdzdGF0ZScsIChzbmFwKSA9PiB0aGlzLnJlbmRlclNuYXBzaG90KHNuYXApKTtcbiAgICB0aGlzLnNpbS5vbigndm9jYWInLCAodm9jYWJJZCkgPT4gdGhpcy5lbnF1ZXVlVm9jYWIodm9jYWJJZCkpO1xuICAgIHRoaXMuc2ltLm9uKCdjaGFsbGVuZ2VfcmVzdWx0JywgKHJlcykgPT4gdGhpcy5yZW5kZXJDaGFsbGVuZ2VSZXN1bHQocmVzKSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNuYXBzaG90KHNuYXA6IFNpbVNuYXBzaG90KTogdm9pZCB7XG4gICAgLy8gVGl0bGUgdnMgUGxheWluZ1xuICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmh1ZFJvb3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIC8vIE1vZGUgdGFic1xuICAgIHRoaXMubW9kZUZyZWVCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc25hcC5tb2RlID09PSAnZnJlZScpO1xuICAgIHRoaXMubW9kZUNoYWxsZW5nZUJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLm1vZGUgPT09ICdjaGFsbGVuZ2UnKTtcbiAgICB0aGlzLmZyZWVDb250cm9sc1Jvdy5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzbmFwLm1vZGUgIT09ICdmcmVlJyk7XG4gICAgdGhpcy5jaGFsbGVuZ2VQYW5lbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzbmFwLm1vZGUgIT09ICdjaGFsbGVuZ2UnKTtcblxuICAgIC8vIFNjb3JlICYgTWlzc2lvbnMgYmFkZ2VcbiAgICB0aGlzLnNjb3JlQmFkZ2UudGV4dENvbnRlbnQgPSBgU0NPUkUgJHtzbmFwLnNjb3JlfSBcdTIwMjIgJHtzbmFwLmNvbXBsZXRlZENoYWxsZW5nZXMubGVuZ3RofS8ke0NIQUxMRU5HRVMubGVuZ3RofSBDRVJUSUZJRURgO1xuXG4gICAgLy8gTWF0ZXJpYWwgYnV0dG9uc1xuICAgIGZvciAoY29uc3QgW2lkLCBidG5dIG9mIHRoaXMubWF0QnV0dG9ucykge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGlkID09PSBzbmFwLm1hdGVyaWFsSWQpO1xuICAgIH1cblxuICAgIGNvbnN0IG1hdCA9IE1BVEVSSUFMU1tzbmFwLm1hdGVyaWFsSWRdO1xuICAgIHRoaXMubWF0U3VtbWFyeUVsLnRleHRDb250ZW50ID0gYCR7bWF0Lm5hbWV9IFx1MjAxNCAke21hdC5zdW1tYXJ5fWA7XG5cbiAgICAvLyBMaXZlIERpZ2l0YWwgVGVsZW1ldHJ5XG4gICAgdGhpcy5tZXRyaWNTdHJlc3NFbC50ZXh0Q29udGVudCA9IGAke3NuYXAuc3RyZXNzTVBhLnRvRml4ZWQoMCl9IE1QYWA7XG4gICAgdGhpcy5tZXRyaWNTdHJhaW5FbC50ZXh0Q29udGVudCA9IGAke3NuYXAuc3RyYWluUGN0LnRvRml4ZWQoc25hcC5zdHJhaW5QY3QgPCAxMCA/IDIgOiAxKX0lYDtcbiAgICB0aGlzLm1ldHJpY1BsYXN0aWNFbC50ZXh0Q29udGVudCA9IGAke3NuYXAucGxhc3RpY1N0cmFpblBjdC50b0ZpeGVkKDIpfSVgO1xuXG4gICAgY29uc3QgcGhhc2VUZXh0ID1cbiAgICAgIHNuYXAucGhhc2UgPT09ICdmcmFjdHVyZWQnXG4gICAgICAgID8gJ0ZSQUNUVVJFRCdcbiAgICAgICAgOiBzbmFwLnBoYXNlID09PSAnY3JpdGljYWwnXG4gICAgICAgICAgPyAnQ1JJVElDQUwhJ1xuICAgICAgICAgIDogc25hcC5waGFzZSA9PT0gJ25lY2tpbmcnXG4gICAgICAgICAgICA/ICdORUNLSU5HJ1xuICAgICAgICAgICAgOiBzbmFwLnBoYXNlID09PSAneWllbGRpbmcnXG4gICAgICAgICAgICAgID8gJ1lJRUxESU5HJ1xuICAgICAgICAgICAgICA6ICdFTEFTVElDJztcbiAgICB0aGlzLm1ldHJpY1BoYXNlRWwudGV4dENvbnRlbnQgPSBwaGFzZVRleHQ7XG4gICAgdGhpcy5tZXRyaWNQaGFzZUVsLmRhdGFzZXQucGhhc2UgPSBzbmFwLnBoYXNlO1xuXG4gICAgLy8gU2xpZGVyIHN5bmNcbiAgICBpZiAoIXRoaXMuaXNEcmFnZ2luZ1NsaWRlcikge1xuICAgICAgY29uc3QgZWZmRnJhYyA9IGdldEVmZmVjdGl2ZUZyYWN0dXJlU3RyYWluKG1hdCwgc25hcC5mYXRpZ3VlRGFtYWdlKTtcbiAgICAgIGNvbnN0IHBjdCA9IE1hdGgubWluKDEwMCwgTWF0aC5tYXgoMCwgKHNuYXAuc3RyYWluUGN0IC8gTWF0aC5tYXgoMC4wMSwgZWZmRnJhYykpICogMTAwKSk7XG4gICAgICB0aGlzLmxvYWRTbGlkZXIudmFsdWUgPSBwY3QudG9GaXhlZCgxKTtcbiAgICB9XG5cbiAgICAvLyBCdXR0b24gZGlzYWJsZWQgc3RhdGVzXG4gICAgY29uc3QgY29udHJvbHNMb2NrZWQgPSBzbmFwLmZyYWN0dXJlZCB8fCBzbmFwLmlzQXV0b1Rlc3Rpbmc7XG4gICAgdGhpcy5wdWxsQnRuLmRpc2FibGVkID0gY29udHJvbHNMb2NrZWQ7XG4gICAgdGhpcy5wbHVzQnRuLmRpc2FibGVkID0gY29udHJvbHNMb2NrZWQ7XG4gICAgdGhpcy5taW51c0J0bi5kaXNhYmxlZCA9IGNvbnRyb2xzTG9ja2VkO1xuICAgIHRoaXMubG9hZFNsaWRlci5kaXNhYmxlZCA9IGNvbnRyb2xzTG9ja2VkO1xuICAgIHRoaXMucmVsZWFzZUJ0bi5kaXNhYmxlZCA9IGNvbnRyb2xzTG9ja2VkIHx8IHNuYXAuc3RyYWluUGN0IDw9IHNuYXAucGxhc3RpY1N0cmFpblBjdCArIDAuMDE7XG4gICAgdGhpcy5vdmVybG9hZEJ0bi5kaXNhYmxlZCA9IGNvbnRyb2xzTG9ja2VkO1xuICAgIHRoaXMuZmF0aWd1ZUJ0bi5kaXNhYmxlZCA9IGNvbnRyb2xzTG9ja2VkO1xuICAgIHRoaXMucHVsbEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdwdWxsaW5nJywgc25hcC5pc1B1bGxpbmcpO1xuICAgIHRoaXMucmVzZXRCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlnaGxpZ2h0LXJlc2V0Jywgc25hcC5mcmFjdHVyZWQpO1xuXG4gICAgLy8gVHV0b3JpYWwgYmFubmVyXG4gICAgaWYgKHNuYXAudHV0b3JpYWxBY3RpdmUgJiYgc25hcC5tb2RlID09PSAnZnJlZScgJiYgc25hcC50dXRvcmlhbFN0ZXBJbmRleCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3NuYXAudHV0b3JpYWxTdGVwSW5kZXhdO1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudHV0b3JpYWxUaXRsZUVsLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICAgIHRoaXMudHV0b3JpYWxUZXh0RWwudGV4dENvbnRlbnQgPSBzdGVwLmluc3RydWN0aW9uO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIENoYWxsZW5nZSBwYW5lbCB1cGRhdGVcbiAgICBpZiAoc25hcC5tb2RlID09PSAnY2hhbGxlbmdlJykge1xuICAgICAgY29uc3QgY2ggPSB0aGlzLnNpbS5nZXRBY3RpdmVDaGFsbGVuZ2UoKTtcbiAgICAgIGNvbnN0IHRhYnMgPSB0aGlzLmNoYWxsZW5nZVRhYnNFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmNoLXRhYicpO1xuICAgICAgdGFicy5mb3JFYWNoKCh0KSA9PiB7XG4gICAgICAgIGNvbnN0IGNpZCA9IHQuZGF0YXNldC5jaGFsbGVuZ2UgPz8gJyc7XG4gICAgICAgIHQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgY2lkID09PSBjaC5pZCk7XG4gICAgICAgIHQuY2xhc3NMaXN0LnRvZ2dsZSgnZG9uZScsIHNuYXAuY29tcGxldGVkQ2hhbGxlbmdlcy5pbmNsdWRlcyhjaWQpKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jaGFsbGVuZ2VCcmllZkVsLnRleHRDb250ZW50ID0gY2guYnJpZWY7XG4gICAgICBjb25zdCBzcGVjUGlsbHMgPSBbXG4gICAgICAgIGBMb2FkOiAke2NoLm9wZXJhdGluZ0xvYWRNUGF9IE1QYWAsXG4gICAgICAgIGBTYWZldHkgRmFjdG9yOiBcdTIyNjUgJHtjaC5yZXF1aXJlZFNhZmV0eUZhY3Rvcn1cdTAwRDdgLFxuICAgICAgICBgSGF6YXJkOiAke2NoLmhhemFyZExhYmVsfWAsXG4gICAgICBdO1xuICAgICAgaWYgKGNoLm1heERlbnNpdHlHQ20zKSBzcGVjUGlsbHMucHVzaChgV2VpZ2h0OiBcdTIyNjQgJHtjaC5tYXhEZW5zaXR5R0NtM30gZy9jbVx1MDBCM2ApO1xuICAgICAgaWYgKGNoLm1pblRlbXBDKSBzcGVjUGlsbHMucHVzaChgSGVhdDogXHUyMjY1ICR7Y2gubWluVGVtcEN9XHUwMEIwQ2ApO1xuICAgICAgaWYgKGNoLnJlcXVpcmVzRHVjdGlsZVdhcm5pbmcpIHNwZWNQaWxscy5wdXNoKCdNdXN0IEJlbmQgKER1Y3RpbGUpJyk7XG4gICAgICB0aGlzLmNoYWxsZW5nZVNwZWNzRWwuaW5uZXJIVE1MID0gc3BlY1BpbGxzLm1hcCgocykgPT4gYDxzcGFuIGNsYXNzPVwic3BlYy1waWxsXCI+JHtzfTwvc3Bhbj5gKS5qb2luKCcnKTtcbiAgICAgIHRoaXMuY2VydGlmeUJ0bi5kaXNhYmxlZCA9IHNuYXAuaXNBdXRvVGVzdGluZztcbiAgICAgIHRoaXMuY2VydGlmeUJ0bi50ZXh0Q29udGVudCA9IHNuYXAuaXNBdXRvVGVzdGluZ1xuICAgICAgICA/ICdSVU5OSU5HIFRFU1QuLi4nXG4gICAgICAgIDogYFRFU1QgJHttYXQuc2hvcnROYW1lLnRvVXBwZXJDYXNlKCl9IEZPUiBNSVNTSU9OYDtcblxuICAgICAgaWYgKCFzbmFwLmxhc3RDaGFsbGVuZ2VSZXN1bHQpIHtcbiAgICAgICAgdGhpcy5jaGFsbGVuZ2VSZXN1bHRCb3guY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDaGFsbGVuZ2VSZXN1bHQocmVzOiBDaGFsbGVuZ2VFdmFsUmVzdWx0KTogdm9pZCB7XG4gICAgdGhpcy5jaGFsbGVuZ2VSZXN1bHRCb3guY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5jaGFsbGVuZ2VSZXN1bHRCb3guY2xhc3NMaXN0LnRvZ2dsZSgncGFzcycsIHJlcy5wYXNzZWQpO1xuICAgIHRoaXMuY2hhbGxlbmdlUmVzdWx0Qm94LmNsYXNzTGlzdC50b2dnbGUoJ2ZhaWwnLCAhcmVzLnBhc3NlZCk7XG4gICAgY29uc3QgbGlzdEh0bWwgPSByZXMucmVhc29ucy5tYXAoKHIpID0+IGA8bGk+JHtyfTwvbGk+YCkuam9pbignJyk7XG4gICAgdGhpcy5jaGFsbGVuZ2VSZXN1bHRCb3guaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInJlcy1oZWFkXCI+JHtyZXMuaGVhZGxpbmV9IChTYWZldHkgRmFjdG9yOiAke3Jlcy5zYWZldHlGYWN0b3JBY2hpZXZlZC50b0ZpeGVkKDIpfVx1MDBENyk8L2Rpdj5cbiAgICAgIDx1bCBjbGFzcz1cInJlcy1saXN0XCI+JHtsaXN0SHRtbH08L3VsPlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIGVucXVldWVWb2NhYih2b2NhYklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoIVZPQ0FCX0VOVFJJRVNbdm9jYWJJZF0pIHJldHVybjtcbiAgICBpZiAodGhpcy5hY3RpdmVWb2NhYklkID09PSB2b2NhYklkIHx8IHRoaXMudm9jYWJRdWV1ZS5pbmNsdWRlcyh2b2NhYklkKSkgcmV0dXJuO1xuICAgIHRoaXMudm9jYWJRdWV1ZS5wdXNoKHZvY2FiSWQpO1xuICAgIGlmICghdGhpcy5hY3RpdmVWb2NhYklkKSB7XG4gICAgICB0aGlzLnNob3dOZXh0Vm9jYWIoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dOZXh0Vm9jYWIoKTogdm9pZCB7XG4gICAgY29uc3QgbmV4dElkID0gdGhpcy52b2NhYlF1ZXVlLnNoaWZ0KCk7XG4gICAgaWYgKCFuZXh0SWQpIHtcbiAgICAgIHRoaXMuYWN0aXZlVm9jYWJJZCA9IG51bGw7XG4gICAgICB0aGlzLnZvY2FiTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgZW50cnkgPSBWT0NBQl9FTlRSSUVTW25leHRJZF07XG4gICAgdGhpcy5hY3RpdmVWb2NhYklkID0gbmV4dElkO1xuICAgIHRoaXMuc2ltLmlzUHVsbGluZyA9IGZhbHNlO1xuICAgIHRoaXMuc2ltLnBhdXNlZCA9IHRydWU7XG4gICAgdGhpcy52b2NhYlRpdGxlRWwudGV4dENvbnRlbnQgPSBlbnRyeS50ZXJtO1xuICAgIHRoaXMudm9jYWJUaXRsZUVsLnN0eWxlLmNvbG9yID0gZW50cnkuY29sb3I7XG4gICAgdGhpcy52b2NhYlRhZ2xpbmVFbC50ZXh0Q29udGVudCA9IGVudHJ5LnRhZ2xpbmU7XG4gICAgdGhpcy52b2NhYkJvZHlFbC50ZXh0Q29udGVudCA9IGVudHJ5LnBsYWluRGVmaW5pdGlvbjtcbiAgICB0aGlzLnZvY2FiRXhhbXBsZUVsLnRleHRDb250ZW50ID0gZW50cnkucmVhbFdvcmxkRXhhbXBsZTtcbiAgICB0aGlzLnZvY2FiTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlVm9jYWJNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZVZvY2FiSWQgPSBudWxsO1xuICAgIHRoaXMuc2hvd05leHRWb2NhYigpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgY29uc3QgdW5sb2NrZWQgPSB0aGlzLnNpbS51bmxvY2tlZFZvY2FiO1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0RWwuaW5uZXJIVE1MID0gVk9DQUJfT1JERVIubWFwKChpZCkgPT4ge1xuICAgICAgY29uc3QgZSA9IFZPQ0FCX0VOVFJJRVNbaWRdO1xuICAgICAgY29uc3QgYmFkZ2UgPSB1bmxvY2tlZC5oYXMoaWQpID8gJzxzcGFuIGNsYXNzPVwiZy1iYWRnZVwiPkRJU0NPVkVSRUQ8L3NwYW4+JyA6ICcnO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW1cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZy1oZWFkXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImctdGVybVwiIHN0eWxlPVwiY29sb3I6JHtlLmNvbG9yfVwiPiR7ZS50ZXJtfTwvc3Bhbj5cbiAgICAgICAgICAgICR7YmFkZ2V9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImctZGVmXCI+JHtlLnBsYWluRGVmaW5pdGlvbn08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZy1leFwiPjxzdHJvbmc+UmVhbC1Xb3JsZCBFeGFtcGxlOjwvc3Ryb25nPiAke2UucmVhbFdvcmxkRXhhbXBsZX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFBRSxLQUFLLFFBQVE7QUFBQSxZQUNoRSxTQUFRLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsR0FBRyxRQUFRO0FBRTNELGVBQU87QUFBQSxNQUNUO0FBU0EsZUFBUyxXQUFXLFNBQVMsS0FBSztBQUNoQyxZQUFJLEVBQUUsUUFBUSxpQkFBaUIsRUFBRyxTQUFRLFVBQVUsSUFBSSxPQUFPO0FBQUEsWUFDMUQsUUFBTyxRQUFRLFFBQVEsR0FBRztBQUFBLE1BQ2pDO0FBU0EsZUFBU0EsZ0JBQWU7QUFDdEIsYUFBSyxVQUFVLElBQUksT0FBTztBQUMxQixhQUFLLGVBQWU7QUFBQSxNQUN0QjtBQVNBLE1BQUFBLGNBQWEsVUFBVSxhQUFhLFNBQVMsYUFBYTtBQUN4RCxZQUFJLFFBQVEsQ0FBQyxHQUNULFFBQ0E7QUFFSixZQUFJLEtBQUssaUJBQWlCLEVBQUcsUUFBTztBQUVwQyxhQUFLLFFBQVMsU0FBUyxLQUFLLFNBQVU7QUFDcEMsY0FBSSxJQUFJLEtBQUssUUFBUSxJQUFJLEVBQUcsT0FBTSxLQUFLLFNBQVMsS0FBSyxNQUFNLENBQUMsSUFBSSxJQUFJO0FBQUEsUUFDdEU7QUFFQSxZQUFJLE9BQU8sdUJBQXVCO0FBQ2hDLGlCQUFPLE1BQU0sT0FBTyxPQUFPLHNCQUFzQixNQUFNLENBQUM7QUFBQSxRQUMxRDtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLFlBQVksU0FBUyxVQUFVLE9BQU87QUFDM0QsWUFBSSxNQUFNLFNBQVMsU0FBUyxRQUFRLE9BQ2hDLFdBQVcsS0FBSyxRQUFRLEdBQUc7QUFFL0IsWUFBSSxDQUFDLFNBQVUsUUFBTyxDQUFDO0FBQ3ZCLFlBQUksU0FBUyxHQUFJLFFBQU8sQ0FBQyxTQUFTLEVBQUU7QUFFcEMsaUJBQVMsSUFBSSxHQUFHLElBQUksU0FBUyxRQUFRLEtBQUssSUFBSSxNQUFNLENBQUMsR0FBRyxJQUFJLEdBQUcsS0FBSztBQUNsRSxhQUFHLENBQUMsSUFBSSxTQUFTLENBQUMsRUFBRTtBQUFBLFFBQ3RCO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFTQSxNQUFBQSxjQUFhLFVBQVUsZ0JBQWdCLFNBQVMsY0FBYyxPQUFPO0FBQ25FLFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUSxPQUNoQyxZQUFZLEtBQUssUUFBUSxHQUFHO0FBRWhDLFlBQUksQ0FBQyxVQUFXLFFBQU87QUFDdkIsWUFBSSxVQUFVLEdBQUksUUFBTztBQUN6QixlQUFPLFVBQVU7QUFBQSxNQUNuQjtBQVNBLE1BQUFBLGNBQWEsVUFBVSxPQUFPLFNBQVMsS0FBSyxPQUFPLElBQUksSUFBSSxJQUFJLElBQUksSUFBSTtBQUNyRSxZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLEtBQUssUUFBUSxHQUFHLEVBQUcsUUFBTztBQUUvQixZQUFJLFlBQVksS0FBSyxRQUFRLEdBQUcsR0FDNUIsTUFBTSxVQUFVLFFBQ2hCLE1BQ0E7QUFFSixZQUFJLFVBQVUsSUFBSTtBQUNoQixjQUFJLFVBQVUsS0FBTSxNQUFLLGVBQWUsT0FBTyxVQUFVLElBQUksUUFBVyxJQUFJO0FBRTVFLGtCQUFRLEtBQUs7QUFBQSxZQUNYLEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLE9BQU8sR0FBRztBQUFBLFlBQ3JELEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsRUFBRSxHQUFHO0FBQUEsWUFDekQsS0FBSztBQUFHLHFCQUFPLFVBQVUsR0FBRyxLQUFLLFVBQVUsU0FBUyxJQUFJLEVBQUUsR0FBRztBQUFBLFlBQzdELEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxJQUFJLEVBQUUsR0FBRztBQUFBLFlBQ2pFLEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxJQUFJLElBQUksRUFBRSxHQUFHO0FBQUEsWUFDckUsS0FBSztBQUFHLHFCQUFPLFVBQVUsR0FBRyxLQUFLLFVBQVUsU0FBUyxJQUFJLElBQUksSUFBSSxJQUFJLEVBQUUsR0FBRztBQUFBLFVBQzNFO0FBRUEsZUFBSyxJQUFJLEdBQUcsT0FBTyxJQUFJLE1BQU0sTUFBSyxDQUFDLEdBQUcsSUFBSSxLQUFLLEtBQUs7QUFDbEQsaUJBQUssSUFBSSxDQUFDLElBQUksVUFBVSxDQUFDO0FBQUEsVUFDM0I7QUFFQSxvQkFBVSxHQUFHLE1BQU0sVUFBVSxTQUFTLElBQUk7QUFBQSxRQUM1QyxPQUFPO0FBQ0wsY0FBSSxTQUFTLFVBQVUsUUFDbkI7QUFFSixlQUFLLElBQUksR0FBRyxJQUFJLFFBQVEsS0FBSztBQUMzQixnQkFBSSxVQUFVLENBQUMsRUFBRSxLQUFNLE1BQUssZUFBZSxPQUFPLFVBQVUsQ0FBQyxFQUFFLElBQUksUUFBVyxJQUFJO0FBRWxGLG9CQUFRLEtBQUs7QUFBQSxjQUNYLEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLE9BQU87QUFBRztBQUFBLGNBQ3BELEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLFNBQVMsRUFBRTtBQUFHO0FBQUEsY0FDeEQsS0FBSztBQUFHLDBCQUFVLENBQUMsRUFBRSxHQUFHLEtBQUssVUFBVSxDQUFDLEVBQUUsU0FBUyxJQUFJLEVBQUU7QUFBRztBQUFBLGNBQzVELEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSSxJQUFJLEVBQUU7QUFBRztBQUFBLGNBQ2hFO0FBQ0Usb0JBQUksQ0FBQyxLQUFNLE1BQUssSUFBSSxHQUFHLE9BQU8sSUFBSSxNQUFNLE1BQUssQ0FBQyxHQUFHLElBQUksS0FBSyxLQUFLO0FBQzdELHVCQUFLLElBQUksQ0FBQyxJQUFJLFVBQVUsQ0FBQztBQUFBLGdCQUMzQjtBQUVBLDBCQUFVLENBQUMsRUFBRSxHQUFHLE1BQU0sVUFBVSxDQUFDLEVBQUUsU0FBUyxJQUFJO0FBQUEsWUFDcEQ7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBV0EsTUFBQUEsY0FBYSxVQUFVLEtBQUssU0FBUyxHQUFHLE9BQU8sSUFBSSxTQUFTO0FBQzFELGVBQU8sWUFBWSxNQUFNLE9BQU8sSUFBSSxTQUFTLEtBQUs7QUFBQSxNQUNwRDtBQVdBLE1BQUFBLGNBQWEsVUFBVSxPQUFPLFNBQVMsS0FBSyxPQUFPLElBQUksU0FBUztBQUM5RCxlQUFPLFlBQVksTUFBTSxPQUFPLElBQUksU0FBUyxJQUFJO0FBQUEsTUFDbkQ7QUFZQSxNQUFBQSxjQUFhLFVBQVUsaUJBQWlCLFNBQVMsZUFBZSxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3hGLFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUTtBQUVwQyxZQUFJLENBQUMsS0FBSyxRQUFRLEdBQUcsRUFBRyxRQUFPO0FBQy9CLFlBQUksQ0FBQyxJQUFJO0FBQ1AscUJBQVcsTUFBTSxHQUFHO0FBQ3BCLGlCQUFPO0FBQUEsUUFDVDtBQUVBLFlBQUksWUFBWSxLQUFLLFFBQVEsR0FBRztBQUVoQyxZQUFJLFVBQVUsSUFBSTtBQUNoQixjQUNFLFVBQVUsT0FBTyxPQUNoQixDQUFDLFFBQVEsVUFBVSxVQUNuQixDQUFDLFdBQVcsVUFBVSxZQUFZLFVBQ25DO0FBQ0EsdUJBQVcsTUFBTSxHQUFHO0FBQUEsVUFDdEI7QUFBQSxRQUNGLE9BQU87QUFDTCxtQkFBUyxJQUFJLEdBQUcsU0FBUyxDQUFDLEdBQUcsU0FBUyxVQUFVLFFBQVEsSUFBSSxRQUFRLEtBQUs7QUFDdkUsZ0JBQ0UsVUFBVSxDQUFDLEVBQUUsT0FBTyxNQUNuQixRQUFRLENBQUMsVUFBVSxDQUFDLEVBQUUsUUFDdEIsV0FBVyxVQUFVLENBQUMsRUFBRSxZQUFZLFNBQ3JDO0FBQ0EscUJBQU8sS0FBSyxVQUFVLENBQUMsQ0FBQztBQUFBLFlBQzFCO0FBQUEsVUFDRjtBQUtBLGNBQUksT0FBTyxPQUFRLE1BQUssUUFBUSxHQUFHLElBQUksT0FBTyxXQUFXLElBQUksT0FBTyxDQUFDLElBQUk7QUFBQSxjQUNwRSxZQUFXLE1BQU0sR0FBRztBQUFBLFFBQzNCO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFTQSxNQUFBQSxjQUFhLFVBQVUscUJBQXFCLFNBQVMsbUJBQW1CLE9BQU87QUFDN0UsWUFBSTtBQUVKLFlBQUksT0FBTztBQUNULGdCQUFNLFNBQVMsU0FBUyxRQUFRO0FBQ2hDLGNBQUksS0FBSyxRQUFRLEdBQUcsRUFBRyxZQUFXLE1BQU0sR0FBRztBQUFBLFFBQzdDLE9BQU87QUFDTCxlQUFLLFVBQVUsSUFBSSxPQUFPO0FBQzFCLGVBQUssZUFBZTtBQUFBLFFBQ3RCO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFLQSxNQUFBQSxjQUFhLFVBQVUsTUFBTUEsY0FBYSxVQUFVO0FBQ3BELE1BQUFBLGNBQWEsVUFBVSxjQUFjQSxjQUFhLFVBQVU7QUFLNUQsTUFBQUEsY0FBYSxXQUFXO0FBS3hCLE1BQUFBLGNBQWEsZUFBZUE7QUFLNUIsVUFBSSxnQkFBZ0IsT0FBTyxRQUFRO0FBQ2pDLGVBQU8sVUFBVUE7QUFBQSxNQUNuQjtBQUFBO0FBQUE7OztBQy9VQSxNQUFBQyxpQkFBbUI7OztBQ0FuQixxQkFBeUI7QUFHekIsTUFBTyx3QkFBUSxhQUFBQzs7O0FDRFIsTUFBTSxZQUE4QztBQUFBLElBQ3pELE9BQU87QUFBQSxNQUNMLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLFVBQVU7QUFBQSxNQUNWLGtCQUFrQjtBQUFBLE1BQ2xCLGtCQUFrQjtBQUFBLE1BQ2xCLFFBQVE7QUFBQSxNQUNSLGdCQUFnQjtBQUFBO0FBQUEsTUFDaEIsY0FBYztBQUFBLE1BQ2QsbUJBQW1CO0FBQUEsTUFDbkIsYUFBYTtBQUFBLE1BQ2IsVUFBVTtBQUFBLE1BQ1YsZ0JBQWdCO0FBQUEsTUFDaEIsYUFBYTtBQUFBLE1BQ2IsbUJBQW1CO0FBQUEsTUFDbkIsaUJBQWlCO0FBQUEsTUFDakIsWUFBWTtBQUFBLE1BQ1osV0FBVztBQUFBLE1BQ1gsZ0JBQWdCO0FBQUEsTUFDaEIsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsU0FBUztBQUFBLElBQ1g7QUFBQSxJQUNBLFVBQVU7QUFBQSxNQUNSLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLFVBQVU7QUFBQSxNQUNWLGtCQUFrQjtBQUFBLE1BQ2xCLGtCQUFrQjtBQUFBLE1BQ2xCLFFBQVE7QUFBQSxNQUNSLGdCQUFnQjtBQUFBLE1BQ2hCLGNBQWM7QUFBQSxNQUNkLG1CQUFtQjtBQUFBLE1BQ25CLGFBQWE7QUFBQSxNQUNiLFVBQVU7QUFBQSxNQUNWLGdCQUFnQjtBQUFBLE1BQ2hCLGFBQWE7QUFBQSxNQUNiLG1CQUFtQjtBQUFBLE1BQ25CLGlCQUFpQjtBQUFBLE1BQ2pCLFlBQVk7QUFBQSxNQUNaLFdBQVc7QUFBQSxNQUNYLGdCQUFnQjtBQUFBLE1BQ2hCLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLFNBQVM7QUFBQSxJQUNYO0FBQUEsSUFDQSxPQUFPO0FBQUEsTUFDTCxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixrQkFBa0I7QUFBQSxNQUNsQixrQkFBa0I7QUFBQSxNQUNsQixRQUFRO0FBQUEsTUFDUixnQkFBZ0I7QUFBQSxNQUNoQixjQUFjO0FBQUEsTUFDZCxtQkFBbUI7QUFBQSxNQUNuQixhQUFhO0FBQUEsTUFDYixVQUFVO0FBQUEsTUFDVixnQkFBZ0I7QUFBQSxNQUNoQixhQUFhO0FBQUEsTUFDYixtQkFBbUI7QUFBQSxNQUNuQixpQkFBaUI7QUFBQSxNQUNqQixZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUEsTUFDWCxnQkFBZ0I7QUFBQSxNQUNoQixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxTQUFTO0FBQUEsSUFDWDtBQUFBLElBQ0EsUUFBUTtBQUFBLE1BQ04sSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsVUFBVTtBQUFBLE1BQ1Ysa0JBQWtCO0FBQUEsTUFDbEIsa0JBQWtCO0FBQUEsTUFDbEIsUUFBUTtBQUFBLE1BQ1IsZ0JBQWdCO0FBQUEsTUFDaEIsY0FBYztBQUFBLE1BQ2QsbUJBQW1CO0FBQUEsTUFDbkIsYUFBYTtBQUFBLE1BQ2IsVUFBVTtBQUFBLE1BQ1YsZ0JBQWdCO0FBQUEsTUFDaEIsYUFBYTtBQUFBLE1BQ2IsbUJBQW1CO0FBQUEsTUFDbkIsaUJBQWlCO0FBQUEsTUFDakIsWUFBWTtBQUFBLE1BQ1osV0FBVztBQUFBLE1BQ1gsZ0JBQWdCO0FBQUEsTUFDaEIsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsU0FBUztBQUFBLElBQ1g7QUFBQSxFQUNGO0FBRU8sTUFBTSxpQkFBK0IsQ0FBQyxTQUFTLFlBQVksU0FBUyxRQUFRO0FBTTVFLFdBQVMsdUJBQ2QsS0FDQSxXQUNBLGVBQ1E7QUFDUixVQUFNLElBQUksS0FBSyxJQUFJLEdBQUcsU0FBUztBQUMvQixVQUFNLFlBQVksS0FBSyxJQUFJLE1BQU0sSUFBSSxnQkFBZ0IsSUFBSTtBQUN6RCxVQUFNLFNBQVMsSUFBSSxTQUFTO0FBRTVCLFFBQUksSUFBSSxPQUFPLFNBQVM7QUFDdEIsWUFBTSxRQUFRLElBQUksU0FBUyxJQUFJO0FBQy9CLGFBQU8sS0FBSyxJQUFJLFFBQVEsSUFBSSxLQUFLO0FBQUEsSUFDbkM7QUFFQSxRQUFJLElBQUksT0FBTyxVQUFVO0FBRXZCLFlBQU0sSUFBSSxLQUFLLElBQUksTUFBTSxJQUFJLElBQUksaUJBQWlCO0FBQ2xELFlBQU0sT0FBTyxJQUFJLFVBQVUsT0FBTyxJQUFJLE9BQU8sS0FBSyxJQUFJLElBQUksS0FBSyxFQUFFLElBQUksT0FBTyxLQUFLLElBQUksR0FBRyxHQUFHO0FBQzNGLGFBQU8sS0FBSyxJQUFJLFFBQVEsT0FBTyxTQUFTO0FBQUEsSUFDMUM7QUFHQSxVQUFNLFNBQVMsSUFBSSxvQkFBb0IsSUFBSTtBQUMzQyxVQUFNLFdBQVcsU0FBUyxLQUFLLElBQUksTUFBTSxJQUFJLGdCQUFnQixJQUFJO0FBRWpFLFFBQUksS0FBSyxJQUFJLGdCQUFnQjtBQUMzQixhQUFRLFdBQVcsSUFBSSxpQkFBa0I7QUFBQSxJQUMzQztBQUVBLFVBQU0sZUFBZSxJQUFJLGVBQWUsS0FBSyxJQUFJLE1BQU0sSUFBSSxnQkFBZ0IsR0FBRztBQUM5RSxRQUFJLEtBQUssY0FBYztBQUVyQixZQUFNQyxNQUFLLElBQUksSUFBSSxrQkFBa0IsS0FBSyxJQUFJLE1BQU0sZUFBZSxJQUFJLGNBQWM7QUFDckYsWUFBTSxRQUFRLElBQUksS0FBSyxJQUFJLElBQUlBLElBQUcsR0FBRztBQUNyQyxhQUFPLFlBQVksU0FBUyxZQUFZO0FBQUEsSUFDMUM7QUFHQSxVQUFNLGdCQUFnQiwyQkFBMkIsS0FBSyxhQUFhO0FBQ25FLFVBQU0sSUFBSSxLQUFLLElBQUksSUFBSSxJQUFJLGdCQUFnQixLQUFLLElBQUksTUFBTSxnQkFBZ0IsWUFBWSxDQUFDO0FBQ3ZGLFVBQU0sWUFBWSxJQUFJLE9BQU8sVUFBVSxPQUFPO0FBQzlDLFdBQU8sVUFBVSxJQUFJLFlBQVksSUFBSTtBQUFBLEVBQ3ZDO0FBRU8sV0FBUywyQkFBMkIsS0FBbUIsZUFBK0I7QUFFM0YsVUFBTSxjQUFjLElBQUksT0FBTyxVQUFVLE9BQU8sSUFBSSxPQUFPLFdBQVcsT0FBTztBQUM3RSxXQUFPLEtBQUssSUFBSSxJQUFJLGlCQUFpQixNQUFNLElBQUkscUJBQXFCLElBQUksZ0JBQWdCLFlBQVk7QUFBQSxFQUN0RztBQUVPLFdBQVMseUJBQXlCLEtBQTJCO0FBQ2xFLFFBQUksSUFBSSxPQUFPLFVBQVU7QUFDdkIsY0FBUSxJQUFJLG9CQUFvQixNQUFNLElBQUk7QUFBQSxJQUM1QztBQUNBLFVBQU0sWUFBWSxJQUFJLG9CQUFvQixJQUFJO0FBQzlDLFdBQU8sWUFBWSxJQUFJO0FBQUEsRUFDekI7QUFFTyxXQUFTLGNBQ2QsS0FDQSxXQUNBLGVBQ0EsV0FDQSxlQUNhO0FBQ2IsUUFBSSxVQUFXLFFBQU87QUFDdEIsVUFBTSxVQUFVLDJCQUEyQixLQUFLLGFBQWE7QUFDN0QsVUFBTSxRQUFRLFlBQVksS0FBSyxJQUFJLE1BQU0sT0FBTztBQUVoRCxRQUFJLFNBQVMsS0FBTSxRQUFPO0FBQzFCLFFBQUksSUFBSSxPQUFPLFNBQVM7QUFDdEIsYUFBTyxTQUFTLE9BQU8sYUFBYTtBQUFBLElBQ3RDO0FBQ0EsUUFBSSxJQUFJLE9BQU8sVUFBVTtBQUN2QixVQUFJLGFBQWEsSUFBSSxlQUFnQixRQUFPO0FBQzVDLGFBQU87QUFBQSxJQUNUO0FBQ0EsUUFBSSxhQUFhLElBQUksZUFBZSxLQUFLLElBQUksTUFBTSxJQUFJLGdCQUFnQixHQUFHLEdBQUc7QUFDM0UsYUFBTztBQUFBLElBQ1Q7QUFDQSxRQUFJLGdCQUFnQixJQUFJLGtCQUFrQixZQUFZLElBQUksZ0JBQWdCO0FBQ3hFLGFBQU87QUFBQSxJQUNUO0FBQ0EsV0FBTztBQUFBLEVBQ1Q7OztBQzdMTyxNQUFNLGdCQUE0QztBQUFBLElBQ3ZELGVBQWU7QUFBQSxNQUNiLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFNBQVM7QUFBQSxNQUNULGlCQUNFO0FBQUEsTUFDRixrQkFDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLElBQ1Q7QUFBQSxJQUNBLGdCQUFnQjtBQUFBLE1BQ2QsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sU0FBUztBQUFBLE1BQ1QsaUJBQ0U7QUFBQSxNQUNGLGtCQUNFO0FBQUEsTUFDRixPQUFPO0FBQUEsSUFDVDtBQUFBLElBQ0EsZ0JBQWdCO0FBQUEsTUFDZCxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxpQkFDRTtBQUFBLE1BQ0Ysa0JBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxJQUNUO0FBQUEsSUFDQSxvQkFBb0I7QUFBQSxNQUNsQixJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxpQkFDRTtBQUFBLE1BQ0Ysa0JBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxJQUNUO0FBQUEsSUFDQSxlQUFlO0FBQUEsTUFDYixJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxpQkFDRTtBQUFBLE1BQ0Ysa0JBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxJQUNUO0FBQUEsSUFDQSxpQkFBaUI7QUFBQSxNQUNmLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFNBQVM7QUFBQSxNQUNULGlCQUNFO0FBQUEsTUFDRixrQkFDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRU8sTUFBTSxjQUFjO0FBQUEsSUFDekI7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLEVBQ0Y7QUFFTyxNQUFNLGFBQThCO0FBQUEsSUFDekM7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLGFBQWE7QUFBQSxNQUNiLE9BQ0U7QUFBQSxNQUNGLGtCQUFrQjtBQUFBLE1BQ2xCLHNCQUFzQjtBQUFBLE1BQ3RCLG1CQUFtQjtBQUFBLE1BQ25CLGdCQUFnQjtBQUFBLE1BQ2hCLFVBQVU7QUFBQSxNQUNWLHdCQUF3QjtBQUFBLE1BQ3hCLHVCQUF1QjtBQUFBLE1BQ3ZCLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLG1CQUFtQjtBQUFBLE1BQ25CLGVBQWU7QUFBQSxNQUNmLGFBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsWUFBWTtBQUFBLE1BQ1osYUFBYTtBQUFBLE1BQ2IsT0FDRTtBQUFBLE1BQ0Ysa0JBQWtCO0FBQUEsTUFDbEIsc0JBQXNCO0FBQUEsTUFDdEIsbUJBQW1CO0FBQUEsTUFDbkIsZ0JBQWdCO0FBQUEsTUFDaEIsVUFBVTtBQUFBLE1BQ1Ysd0JBQXdCO0FBQUEsTUFDeEIsdUJBQXVCO0FBQUEsTUFDdkIsUUFBUTtBQUFBLE1BQ1IsYUFBYTtBQUFBLE1BQ2IsbUJBQW1CO0FBQUEsTUFDbkIsZUFBZTtBQUFBLE1BQ2YsYUFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixhQUFhO0FBQUEsTUFDYixPQUNFO0FBQUEsTUFDRixrQkFBa0I7QUFBQSxNQUNsQixzQkFBc0I7QUFBQSxNQUN0QixtQkFBbUI7QUFBQSxNQUNuQixnQkFBZ0I7QUFBQSxNQUNoQixVQUFVO0FBQUEsTUFDVix3QkFBd0I7QUFBQSxNQUN4Qix1QkFBdUI7QUFBQSxNQUN2QixRQUFRO0FBQUEsTUFDUixhQUFhO0FBQUEsTUFDYixtQkFBbUI7QUFBQSxNQUNuQixlQUFlO0FBQUEsTUFDZixhQUNFO0FBQUEsSUFDSjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLGlCQUFpQztBQUFBLElBQzVDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxhQUNFO0FBQUEsTUFDRixZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLGFBQ0U7QUFBQSxNQUNGLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsYUFDRTtBQUFBLE1BQ0YsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxhQUNFO0FBQUEsTUFDRixZQUFZO0FBQUEsSUFDZDtBQUFBLEVBQ0Y7OztBQzNJTyxNQUFNLGFBQU4sY0FBeUIsc0JBQXdCO0FBQUEsSUFDL0MsU0FBc0I7QUFBQSxJQUN0QixPQUFpQjtBQUFBLElBQ2pCLGFBQXlCO0FBQUEsSUFFekIsWUFBWTtBQUFBLElBQ1osWUFBWTtBQUFBLElBQ1osZ0JBQWdCO0FBQUEsSUFDaEIsZ0JBQWdCO0FBQUEsSUFDaEIsbUJBQW1CO0FBQUEsSUFDbkIsUUFBcUI7QUFBQSxJQUNyQixlQUFlO0FBQUEsSUFDZixZQUFZO0FBQUEsSUFDWixjQUFjO0FBQUEsSUFDZCxlQUFlO0FBQUEsSUFFZixnQkFBZ0I7QUFBQSxJQUNoQixnQkFBZ0I7QUFBQSxJQUNoQixlQUEyQjtBQUFBLElBQzNCLGNBQWM7QUFBQSxJQUVkLFlBQVk7QUFBQSxJQUNaLGNBQWM7QUFBQSxJQUNkLGdCQUFnQjtBQUFBLElBQ2hCLFNBQVM7QUFBQSxJQUVULG9CQUE0QixXQUFXLENBQUMsRUFBRTtBQUFBLElBQzFDLHNCQUFtQyxvQkFBSSxJQUFJO0FBQUEsSUFDM0Msc0JBQWtEO0FBQUEsSUFDbEQsZ0JBQTZCLG9CQUFJLElBQUk7QUFBQSxJQUNyQyxRQUFRO0FBQUEsSUFFUixpQkFBaUI7QUFBQSxJQUNqQixvQkFBb0I7QUFBQSxJQUNwQixRQUFRO0FBQUEsSUFFUixjQUFtQyxDQUFDLEVBQUUsV0FBVyxHQUFHLFdBQVcsR0FBRyxPQUFPLFVBQVUsQ0FBQztBQUFBLElBQ3BGLGtCQUFtQyxvQkFBSSxJQUFJLENBQUMsT0FBTyxDQUFDO0FBQUEsSUFFbkQsdUJBQXVCO0FBQUEsSUFDdkIsa0JBQWtCO0FBQUEsSUFDbEIsbUJBQW1CO0FBQUEsSUFDbkIsb0JBQW9CO0FBQUEsSUFDcEIsbUJBQW1CO0FBQUEsSUFDbkIseUJBQXlCO0FBQUEsSUFDekIsdUJBQXVCO0FBQUEsSUFFeEIsU0FBUyxlQUFlLE9BQWE7QUFDMUMsV0FBSyxTQUFTO0FBQ2QsV0FBSyxpQkFBaUIsQ0FBQztBQUN2QixXQUFLLG9CQUFvQjtBQUN6QixXQUFLLE9BQU87QUFDWixXQUFLLGVBQWUsU0FBUyxJQUFJO0FBQ2pDLFdBQUssS0FBSyxPQUFPLE9BQU87QUFDeEIsV0FBSyxVQUFVO0FBQUEsSUFDakI7QUFBQSxJQUVPLFFBQVEsTUFBc0I7QUFDbkMsVUFBSSxLQUFLLFNBQVMsS0FBTTtBQUN4QixXQUFLLE9BQU87QUFDWixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGVBQWU7QUFDcEIsV0FBSyxzQkFBc0I7QUFDM0IsVUFBSSxTQUFTLGFBQWE7QUFDeEIsYUFBSyxpQkFBaUI7QUFDdEIsYUFBSyxhQUFhLGVBQWU7QUFBQSxNQUNuQztBQUNBLFdBQUssWUFBWSxJQUFJO0FBQ3JCLFdBQUssS0FBSyxPQUFPLE9BQU87QUFDeEIsV0FBSyxVQUFVO0FBQUEsSUFDakI7QUFBQSxJQUVPLGdCQUFnQixhQUEyQjtBQUNoRCxZQUFNLFNBQVMsV0FBVyxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sV0FBVztBQUMxRCxVQUFJLENBQUMsT0FBUTtBQUNiLFdBQUssb0JBQW9CO0FBQ3pCLFdBQUssT0FBTztBQUNaLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssc0JBQXNCO0FBQzNCLFdBQUssWUFBWSxJQUFJO0FBQ3JCLFdBQUssS0FBSyxPQUFPLE9BQU87QUFDeEIsV0FBSyxVQUFVO0FBQUEsSUFDakI7QUFBQSxJQUVPLHFCQUFvQztBQUN6QyxhQUFPLFdBQVcsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLEtBQUssaUJBQWlCLEtBQUssV0FBVyxDQUFDO0FBQUEsSUFDaEY7QUFBQSxJQUVPLGVBQWUsSUFBZ0IsU0FBUyxPQUFhO0FBQzFELFdBQUssYUFBYTtBQUNsQixXQUFLLGdCQUFnQixJQUFJLEVBQUU7QUFDM0IsVUFBSSxLQUFLLGdCQUFnQixRQUFRLEdBQUc7QUFDbEMsYUFBSyxhQUFhLGdCQUFnQjtBQUFBLE1BQ3BDO0FBQ0EsV0FBSyxZQUFZLElBQUk7QUFDckIsVUFBSSxDQUFDLFFBQVE7QUFDWCxhQUFLLEtBQUssT0FBTyxPQUFPO0FBQUEsTUFDMUI7QUFDQSxXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRU8sWUFBWSxTQUFTLE9BQWE7QUFDdkMsV0FBSyxZQUFZO0FBQ2pCLFdBQUssWUFBWTtBQUNqQixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLFFBQVE7QUFDYixXQUFLLGVBQWU7QUFDcEIsV0FBSyxZQUFZO0FBQ2pCLFdBQUssY0FBYztBQUNuQixXQUFLLGVBQWU7QUFDcEIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxlQUFlO0FBQ3BCLFdBQUssY0FBYztBQUNuQixXQUFLLFlBQVk7QUFDakIsV0FBSyxjQUFjO0FBQ25CLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUsseUJBQXlCO0FBQzlCLFdBQUssY0FBYyxDQUFDLEVBQUUsV0FBVyxHQUFHLFdBQVcsR0FBRyxPQUFPLFVBQVUsQ0FBQztBQUNwRSxVQUFJLENBQUMsUUFBUTtBQUNYLGFBQUssS0FBSyxPQUFPLE9BQU87QUFBQSxNQUMxQjtBQUNBLFdBQUssVUFBVTtBQUFBLElBQ2pCO0FBQUEsSUFFTyxXQUFXLFNBQXdCO0FBQ3hDLFVBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxhQUFhLEtBQUssZUFBZTtBQUNyRSxhQUFLLFlBQVk7QUFDakI7QUFBQSxNQUNGO0FBQ0EsVUFBSSxTQUFTO0FBQ1gsYUFBSyxjQUFjO0FBQ25CLGFBQUssZUFBZTtBQUFBLE1BQ3RCO0FBQ0EsV0FBSyxZQUFZO0FBQ2pCLFdBQUssVUFBVTtBQUFBLElBQ2pCO0FBQUEsSUFFTyxZQUFZLGlCQUErQjtBQUNoRCxVQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssYUFBYSxLQUFLLGNBQWU7QUFDdkUsV0FBSyxjQUFjO0FBQ25CLFdBQUssZUFBZTtBQUNwQixZQUFNLE1BQU0sVUFBVSxLQUFLLFVBQVU7QUFDckMsWUFBTSxVQUFVLDJCQUEyQixLQUFLLEtBQUssYUFBYTtBQUNsRSxZQUFNLGNBQWMsa0JBQWtCO0FBQ3RDLFVBQUksY0FBYyxHQUFHO0FBQ25CLGFBQUssWUFBWSxLQUFLLFlBQVksYUFBYSxLQUFLO0FBQ3BELGFBQUssS0FBSyxPQUFPLGFBQWEsRUFBRSxNQUFNLE9BQU8sS0FBSyxjQUFjLEtBQUssVUFBVSxHQUFHLENBQUM7QUFBQSxNQUNyRixXQUFXLGNBQWMsR0FBRztBQUMxQixjQUFNLE9BQU8sS0FBSyxJQUFJLEtBQUssa0JBQWtCLEtBQUssWUFBWSxXQUFXO0FBQ3pFLGFBQUssWUFBWSxNQUFNLElBQUk7QUFDM0IsYUFBSyxLQUFLLE9BQU8sV0FBVyxFQUFFLFVBQVUsSUFBSSxDQUFDO0FBQUEsTUFDL0M7QUFDQSxXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRU8sZ0JBQWdCLFFBQXNCO0FBQzNDLFVBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxhQUFhLEtBQUssY0FBZTtBQUN2RSxZQUFNLE1BQU0sVUFBVSxLQUFLLFVBQVU7QUFDckMsWUFBTSxVQUFVLDJCQUEyQixLQUFLLEtBQUssYUFBYTtBQUNsRSxZQUFNLGVBQWUsS0FBSyxJQUFJLEtBQUssa0JBQWtCLEtBQUssSUFBSSxVQUFVLE1BQU0sU0FBUyxPQUFPLENBQUM7QUFDL0YsWUFBTSxZQUFZLGVBQWUsS0FBSztBQUN0QyxXQUFLLGNBQWM7QUFDbkIsV0FBSyxZQUFZLGNBQWMsU0FBUztBQUN4QyxXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRU8sY0FBb0I7QUFDekIsVUFBSSxLQUFLLFdBQVcsYUFBYSxLQUFLLGFBQWEsS0FBSyxjQUFlO0FBQ3ZFLFVBQUksS0FBSyxhQUFhLEtBQUssbUJBQW1CLEtBQU87QUFDckQsV0FBSyxZQUFZO0FBQ2pCLFdBQUssZUFBZTtBQUNwQixXQUFLLGNBQWM7QUFDbkIsV0FBSyxLQUFLLE9BQU8sU0FBUztBQUUxQixVQUFJLENBQUMsS0FBSyxnQkFBZ0IsS0FBSyxZQUFZLE1BQU07QUFDL0MsYUFBSyxhQUFhLGVBQWU7QUFDakMsWUFBSSxLQUFLLGtCQUFrQixLQUFLLHNCQUFzQixHQUFHO0FBQ3ZELGVBQUssb0JBQW9CO0FBQUEsUUFDM0I7QUFBQSxNQUNGO0FBQ0EsV0FBSyxVQUFVO0FBQUEsSUFDakI7QUFBQSxJQUVPLHVCQUE2QjtBQUNsQyxVQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssYUFBYSxLQUFLLGNBQWU7QUFDdkUsWUFBTSxNQUFNLFVBQVUsS0FBSyxVQUFVO0FBQ3JDLFlBQU0sVUFBVSwyQkFBMkIsS0FBSyxLQUFLLGFBQWE7QUFDbEUsV0FBSyxlQUFlO0FBQ3BCLFdBQUssY0FBYztBQUNuQixXQUFLLFlBQVk7QUFDakIsV0FBSyxjQUFjO0FBQ25CLFdBQUssdUJBQXVCLEtBQUssSUFBSSxVQUFVLE1BQU0sS0FBSyxZQUFZLFVBQVUsSUFBSTtBQUNwRixXQUFLLEtBQUssT0FBTyxTQUFTO0FBQzFCLFdBQUssYUFBYSxlQUFlO0FBQ2pDLFdBQUssVUFBVTtBQUFBLElBQ2pCO0FBQUEsSUFFTyx3QkFBOEI7QUFDbkMsVUFBSSxLQUFLLFdBQVcsYUFBYSxLQUFLLGFBQWEsS0FBSyxjQUFlO0FBQ3ZFLFlBQU0sTUFBTSxVQUFVLEtBQUssVUFBVTtBQUNyQyxZQUFNLFVBQVUsMkJBQTJCLEtBQUssS0FBSyxhQUFhO0FBQ2xFLFdBQUssZUFBZTtBQUNwQixXQUFLLFlBQVk7QUFDakIsV0FBSyxjQUFjO0FBQ25CLFdBQUssb0JBQW9CLEtBQUssSUFBSSxLQUFLLFdBQVcsVUFBVSxJQUFJO0FBQ2hFLFdBQUssbUJBQW1CO0FBQ3hCLFdBQUsseUJBQXlCO0FBQzlCLFdBQUssY0FBYztBQUNuQixXQUFLLEtBQUssT0FBTyxTQUFTO0FBQzFCLFdBQUssYUFBYSxpQkFBaUI7QUFDbkMsV0FBSyxVQUFVO0FBQUEsSUFDakI7QUFBQSxJQUVPLDRCQUFrQztBQUN2QyxVQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssU0FBUyxlQUFlLEtBQUssY0FBZTtBQUNsRixXQUFLLFlBQVksSUFBSTtBQUNyQixXQUFLLHNCQUFzQjtBQUMzQixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGtCQUFrQjtBQUN2QixXQUFLLG1CQUFtQjtBQUN4QixZQUFNLEtBQUssS0FBSyxtQkFBbUI7QUFDbkMsV0FBSyxlQUFlLEdBQUc7QUFDdkIsV0FBSyxLQUFLLE9BQU8sT0FBTztBQUN4QixVQUFJLEdBQUcsV0FBVyxVQUFXLE1BQUssYUFBYSxpQkFBaUI7QUFDaEUsVUFBSSxHQUFHLFdBQVcsV0FBWSxNQUFLLGFBQWEsZUFBZTtBQUMvRCxXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRU8sZUFBcUI7QUFDMUIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxLQUFLLE9BQU8sT0FBTztBQUN4QixXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRU8saUJBQXVCO0FBQzVCLFdBQUssT0FBTztBQUNaLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssb0JBQW9CO0FBQ3pCLFdBQUssZUFBZSxTQUFTLElBQUk7QUFDakMsV0FBSyxLQUFLLE9BQU8sT0FBTztBQUN4QixXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRVEsYUFBYSxTQUF1QjtBQUMxQyxVQUFJLEtBQUssY0FBYyxJQUFJLE9BQU8sRUFBRztBQUNyQyxXQUFLLGNBQWMsSUFBSSxPQUFPO0FBQzlCLFdBQUssS0FBSyxTQUFTLE9BQU87QUFBQSxJQUM1QjtBQUFBLElBRU8sS0FBSyxJQUFrQjtBQUM1QixVQUFJLEtBQUssVUFBVSxLQUFLLFdBQVcsVUFBVztBQUM5QyxZQUFNLFlBQVksS0FBSyxJQUFJLElBQUksSUFBSTtBQUNuQyxXQUFLLHVCQUF1QixLQUFLLElBQUksR0FBRyxLQUFLLHVCQUF1QixTQUFTO0FBRTdFLFVBQUksS0FBSyxlQUFlO0FBQ3RCLGFBQUssc0JBQXNCLFNBQVM7QUFDcEM7QUFBQSxNQUNGO0FBRUEsVUFBSSxLQUFLLFVBQVc7QUFFcEIsWUFBTSxNQUFNLFVBQVUsS0FBSyxVQUFVO0FBQ3JDLFlBQU0sVUFBVSwyQkFBMkIsS0FBSyxLQUFLLGFBQWE7QUFHbEUsVUFBSSxLQUFLLGlCQUFpQixZQUFZO0FBQ3BDLGFBQUssZUFBZTtBQUNwQixjQUFNLFlBQVksVUFBVTtBQUM1QixjQUFNLE9BQU8sS0FBSyxJQUFJLEtBQUssc0JBQXNCLEtBQUssWUFBWSxZQUFZLFNBQVM7QUFDdkYsYUFBSyxZQUFZLE1BQU0sS0FBSztBQUM1QixZQUFJLEtBQUssYUFBYSxLQUFLLHVCQUF1QixRQUFTLEtBQUssZUFBZSxLQUFLLEtBQUssV0FBVztBQUNsRyxlQUFLLGVBQWU7QUFBQSxRQUN0QjtBQUNBLGFBQUssVUFBVTtBQUNmO0FBQUEsTUFDRjtBQUdBLFVBQUksS0FBSyxpQkFBaUIsV0FBVztBQUNuQyxhQUFLLG9CQUFvQixZQUFZLEtBQUssS0FBSztBQUMvQyxjQUFNLGlCQUFpQixLQUFLLE1BQU0sS0FBSyxvQkFBb0IsS0FBSyxLQUFLLEVBQUU7QUFDdkUsY0FBTSxNQUFNLFVBQVU7QUFDdEIsY0FBTSxTQUFTLEtBQUs7QUFBQSxVQUNsQixLQUFLO0FBQUEsVUFDTCxLQUFLLG9CQUFvQixLQUFLLElBQUksS0FBSyxnQkFBZ0IsSUFBSTtBQUFBLFFBQzdEO0FBQ0EsY0FBTSxZQUFZLFNBQVMsS0FBSztBQUNoQyxhQUFLLFlBQVksUUFBUSxTQUFTO0FBRWxDLFlBQUksaUJBQWlCLEdBQUc7QUFDdEIsZUFBSyxvQkFBb0IsaUJBQWlCLEtBQUssS0FBSztBQUNwRCxlQUFLLGlCQUFpQjtBQUN0QixlQUFLLDBCQUEwQjtBQUUvQixnQkFBTSxjQUFjLElBQUksT0FBTyxVQUFVLE9BQU8sSUFBSSxPQUFPLFdBQVcsT0FBTztBQUM3RSxlQUFLLGdCQUFnQixLQUFLLElBQUksTUFBTSxLQUFLLGdCQUFnQixjQUFjLGNBQWM7QUFDckYsZUFBSyxLQUFLLE9BQU8sYUFBYSxFQUFFLE1BQU0sTUFBTSxVQUFVLElBQUksQ0FBQztBQUczRCxnQkFBTSxVQUFVLDJCQUEyQixLQUFLLEtBQUssYUFBYTtBQUNsRSxjQUFJLEtBQUssYUFBYSxTQUFTO0FBQzdCLGlCQUFLLFlBQVk7QUFDakI7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUNBLFlBQUksS0FBSywwQkFBMEIsR0FBRztBQUNwQyxlQUFLLGVBQWU7QUFBQSxRQUN0QjtBQUNBLGFBQUssVUFBVTtBQUNmO0FBQUEsTUFDRjtBQUdBLFVBQUksS0FBSyxXQUFXO0FBRWxCLGNBQU0sWUFBWSxLQUFLLFlBQVksSUFBSTtBQUN2QyxjQUFNLE9BQU8sWUFBWSxLQUFLLElBQUksVUFBVSxNQUFNLElBQUksaUJBQWlCLElBQUksSUFBSSxVQUFVO0FBQ3pGLGFBQUssWUFBWSxLQUFLLFlBQVksT0FBTyxXQUFXLEtBQUs7QUFFekQsWUFBSSxLQUFLLHdCQUF3QixHQUFHO0FBQ2xDLGVBQUssdUJBQXVCO0FBQzVCLGVBQUssS0FBSyxPQUFPLGFBQWE7QUFBQSxZQUM1QixNQUFNLE9BQU8sS0FBSyxjQUFjO0FBQUEsWUFDaEMsUUFBUTtBQUFBLFlBQ1IsVUFBVTtBQUFBLFVBQ1osQ0FBQztBQUFBLFFBQ0g7QUFHQSxZQUNFLEtBQUssa0JBQ0wsS0FBSyxzQkFBc0IsS0FDM0IsS0FBSyxhQUFhLE9BQ2xCLENBQUMsS0FBSyxjQUNOO0FBQ0EsZUFBSyxvQkFBb0I7QUFBQSxRQUMzQjtBQUVBLGFBQUssVUFBVTtBQUNmO0FBQUEsTUFDRjtBQUdBLFVBQUksS0FBSyxhQUFhO0FBQ3BCLGNBQU0sYUFBYSxLQUFLLElBQUksVUFBVSxLQUFLLEdBQUc7QUFDOUMsY0FBTSxPQUFPLEtBQUssSUFBSSxLQUFLLGtCQUFrQixLQUFLLFlBQVksYUFBYSxTQUFTO0FBQ3BGLGFBQUssWUFBWSxNQUFNLElBQUk7QUFDM0IsWUFBSSxRQUFRLEtBQUssbUJBQW1CLE1BQVE7QUFDMUMsZUFBSyxZQUFZLEtBQUs7QUFDdEIsZUFBSyxZQUFZO0FBQ2pCLGVBQUssY0FBYztBQUFBLFFBQ3JCO0FBQ0EsYUFBSyxVQUFVO0FBQUEsTUFDakI7QUFBQSxJQUNGO0FBQUEsSUFFUSxzQkFBc0IsSUFBa0I7QUFDOUMsWUFBTSxLQUFLLEtBQUssbUJBQW1CO0FBQ25DLFlBQU0sTUFBTSxVQUFVLEtBQUssVUFBVTtBQUNyQyxXQUFLLG1CQUFtQjtBQUN4QixZQUFNLFdBQVcsS0FBSyxJQUFJLEdBQUcsS0FBSyxrQkFBa0IsS0FBSyxnQkFBZ0I7QUFHekUsVUFBSSxlQUFlO0FBQ25CLFVBQUksR0FBRyxXQUFXLFdBQVc7QUFFM0IsWUFBSSxXQUFXLE1BQU07QUFDbkIseUJBQWUsR0FBRyxvQkFBb0IsV0FBVztBQUFBLFFBQ25ELE9BQU87QUFDTCxnQkFBTSxTQUFTLFdBQVcsUUFBUTtBQUNsQyxnQkFBTSxPQUFPLEtBQUssSUFBSSxRQUFRLEtBQUssS0FBSyxFQUFFO0FBQzFDLHlCQUFlLEdBQUcsb0JBQW9CLEdBQUcsb0JBQW9CLEdBQUcsb0JBQW9CLEtBQUssSUFBSSxHQUFHLElBQUk7QUFDcEcsZ0JBQU0sZUFBZSxLQUFLLE1BQU0sUUFBUSxDQUFDO0FBQ3pDLGNBQUksZUFBZSxLQUFLLGVBQWU7QUFDckMsaUJBQUssZ0JBQWdCO0FBQ3JCLGtCQUFNLFVBQVUsSUFBSSxPQUFPLFVBQVUsT0FBTyxJQUFJLE9BQU8sV0FBVyxNQUFNO0FBQ3hFLGlCQUFLLGdCQUFnQixLQUFLLElBQUksTUFBTSxLQUFLLGdCQUFnQixPQUFPO0FBQ2hFLGlCQUFLLEtBQUssT0FBTyxhQUFhLEVBQUUsTUFBTSxNQUFNLFVBQVUsSUFBSSxDQUFDO0FBQUEsVUFDN0Q7QUFBQSxRQUNGO0FBQUEsTUFDRixXQUFXLEdBQUcsV0FBVyxZQUFZO0FBRW5DLFlBQUksV0FBVyxNQUFNO0FBQ25CLHlCQUFlLEdBQUcsb0JBQW9CLFdBQVc7QUFBQSxRQUNuRCxXQUFXLFdBQVcsTUFBTTtBQUMxQix5QkFBZSxHQUFHO0FBQUEsUUFDcEIsT0FBTztBQUNMLGdCQUFNLFNBQVMsS0FBSyxJQUFJLElBQUksV0FBVyxRQUFRLEdBQUc7QUFDbEQsY0FBSSxTQUFTLE9BQU8sS0FBSyxlQUFlLEdBQUc7QUFDekMsaUJBQUssY0FBYztBQUNuQixpQkFBSyxLQUFLLE9BQU8sU0FBUztBQUFBLFVBQzVCO0FBQ0EseUJBQWUsR0FBRyxvQkFBb0IsR0FBRyxvQkFBb0IsR0FBRyxvQkFBb0I7QUFBQSxRQUN0RjtBQUFBLE1BQ0YsT0FBTztBQUVMLHVCQUFlLEdBQUcsb0JBQW9CLEtBQUssSUFBSSxHQUFHLFdBQVcsSUFBSTtBQUFBLE1BQ25FO0FBR0EsWUFBTSxVQUFVLDJCQUEyQixLQUFLLEtBQUssYUFBYTtBQUNsRSxZQUFNLGVBQWUsS0FBSywwQkFBMEIsS0FBSyxjQUFjLE9BQU87QUFDOUUsWUFBTSxZQUFZLGVBQWUsS0FBSztBQUN0QyxXQUFLLFlBQVksY0FBYyxTQUFTO0FBR3hDLFVBQUksR0FBRyxhQUFhLFFBQVEsSUFBSSxXQUFXLEdBQUcsWUFBWSxXQUFXLFFBQVEsQ0FBQyxLQUFLLFdBQVc7QUFDNUYsYUFBSyxjQUFjLEtBQUssSUFBSSxJQUFJLFdBQVcsUUFBUSxJQUFJO0FBQ3ZELFlBQUksWUFBWSxNQUFNO0FBQ3BCLGVBQUssWUFBWTtBQUFBLFFBQ25CO0FBQUEsTUFDRjtBQUVBLFVBQUksS0FBSyxhQUFhLFlBQVksR0FBRztBQUNuQyxhQUFLLGdCQUFnQjtBQUNyQixhQUFLLGVBQWU7QUFDcEIsY0FBTSxTQUFTLEtBQUssa0JBQWtCLElBQUksR0FBRztBQUM3QyxhQUFLLHNCQUFzQjtBQUMzQixZQUFJLE9BQU8sUUFBUTtBQUNqQixjQUFJLENBQUMsS0FBSyxvQkFBb0IsSUFBSSxHQUFHLEVBQUUsR0FBRztBQUN4QyxpQkFBSyxvQkFBb0IsSUFBSSxHQUFHLEVBQUU7QUFDbEMsaUJBQUssU0FBUyxPQUFPO0FBQUEsVUFDdkI7QUFDQSxlQUFLLEtBQUssT0FBTyxTQUFTO0FBQUEsUUFDNUIsT0FBTztBQUNMLGVBQUssS0FBSyxPQUFPLFNBQVM7QUFBQSxRQUM1QjtBQUNBLGFBQUssS0FBSyxvQkFBb0IsTUFBTTtBQUFBLE1BQ3RDO0FBQ0EsV0FBSyxVQUFVO0FBQUEsSUFDakI7QUFBQSxJQUVRLDBCQUNOLEtBQ0EsaUJBQ0EsU0FDUTtBQUVSLFlBQU0sU0FBUyxJQUFJLFNBQVMsS0FBSyxJQUFJLE1BQU0sSUFBSSxLQUFLLGdCQUFnQixJQUFJO0FBQ3hFLFVBQUksbUJBQW1CLFNBQVMsT0FBTztBQUNyQyxlQUFPLFVBQVU7QUFBQSxNQUNuQjtBQUVBLFlBQU0sU0FBUyxLQUFLLElBQUksU0FBUyxJQUFJLGVBQWUsS0FBSyxJQUFJLE1BQU0sSUFBSSxLQUFLLGdCQUFnQixHQUFHLENBQUM7QUFDaEcsVUFBSSxLQUFLO0FBQ1QsVUFBSSxLQUFLO0FBQ1QsZUFBUyxJQUFJLEdBQUcsSUFBSSxJQUFJLEtBQUs7QUFDM0IsY0FBTSxPQUFPLEtBQUssTUFBTTtBQUN4QixjQUFNLElBQUksdUJBQXVCLEtBQUssS0FBSyxLQUFLLGFBQWE7QUFDN0QsWUFBSSxJQUFJLGdCQUFpQixNQUFLO0FBQUEsWUFDekIsTUFBSztBQUFBLE1BQ1o7QUFDQSxhQUFPLEtBQUssSUFBSSxLQUFLLG1CQUFtQixLQUFLLE1BQU0sR0FBRztBQUFBLElBQ3hEO0FBQUEsSUFFUSxrQkFBa0IsSUFBbUIsS0FBa0Q7QUFDN0YsWUFBTSxVQUFvQixDQUFDO0FBQzNCLFVBQUksU0FBUztBQUViLFlBQU0sY0FBYyxJQUFJLG9CQUFvQixJQUFJO0FBQ2hELFlBQU0sS0FBSyxjQUFjLEdBQUc7QUFFNUIsVUFBSSxLQUFLLFdBQVc7QUFDbEIsaUJBQVM7QUFDVCxZQUFJLEdBQUcsYUFBYSxRQUFRLElBQUksV0FBVyxHQUFHLFVBQVU7QUFDdEQsa0JBQVE7QUFBQSxZQUNOLG9CQUFvQixJQUFJLFNBQVMsaUJBQWlCLElBQUksUUFBUSx5QkFBc0IsR0FBRyxRQUFRO0FBQUEsVUFDakc7QUFBQSxRQUNGLE9BQU87QUFDTCxrQkFBUTtBQUFBLFlBQ04sK0JBQStCLEdBQUcsV0FBVyxnQkFBZ0IsR0FBRyxpQkFBaUI7QUFBQSxVQUNuRjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBRUEsVUFBSSxLQUFLLEdBQUcsdUJBQXVCLE1BQU07QUFDdkMsaUJBQVM7QUFDVCxnQkFBUTtBQUFBLFVBQ04sbUNBQW1DLEdBQUcsUUFBUSxDQUFDLENBQUMsc0JBQWMsR0FBRyxxQkFBcUIsUUFBUSxDQUFDLENBQUM7QUFBQSxRQUNsRztBQUFBLE1BQ0Y7QUFFQSxVQUFJLEdBQUcsbUJBQW1CLFFBQVEsSUFBSSxjQUFjLEdBQUcsZ0JBQWdCO0FBQ3JFLGlCQUFTO0FBQ1QsZ0JBQVE7QUFBQSxVQUNOLGNBQWMsSUFBSSxTQUFTLGVBQWUsSUFBSSxZQUFZLFFBQVEsQ0FBQyxDQUFDLDJCQUFtQixHQUFHLGVBQWUsUUFBUSxDQUFDLENBQUM7QUFBQSxRQUNySDtBQUFBLE1BQ0Y7QUFFQSxVQUFJLEdBQUcsYUFBYSxRQUFRLElBQUksV0FBVyxHQUFHLFlBQVksQ0FBQyxLQUFLLFdBQVc7QUFDekUsaUJBQVM7QUFDVCxnQkFBUTtBQUFBLFVBQ04sd0JBQXdCLElBQUksU0FBUyxrQkFBa0IsSUFBSSxRQUFRLHVCQUFlLEdBQUcsUUFBUTtBQUFBLFFBQy9GO0FBQUEsTUFDRjtBQUVBLFVBQUksR0FBRywwQkFBMEIsSUFBSSxtQkFBbUIsV0FBVztBQUNqRSxpQkFBUztBQUNULGdCQUFRO0FBQUEsVUFDTixtQkFBbUIsSUFBSSxTQUFTO0FBQUEsUUFDbEM7QUFBQSxNQUNGO0FBRUEsVUFBSSxHQUFHLDBCQUEwQixRQUFRLEtBQUssZ0JBQWdCLEdBQUcsdUJBQXVCO0FBQ3RGLGlCQUFTO0FBQ1QsZ0JBQVE7QUFBQSxVQUNOLDRCQUE0QixLQUFLLGNBQWMsUUFBUSxDQUFDLENBQUMsa0JBQWtCLEdBQUcsc0JBQXNCLFFBQVEsQ0FBQyxDQUFDO0FBQUEsUUFDaEg7QUFBQSxNQUNGO0FBRUEsVUFBSSxRQUFRO0FBQ1YsZ0JBQVEsS0FBSyxHQUFHLFdBQVc7QUFBQSxNQUM3QjtBQUVBLGFBQU87QUFBQSxRQUNMLGFBQWEsR0FBRztBQUFBLFFBQ2hCLFlBQVksSUFBSTtBQUFBLFFBQ2hCO0FBQUEsUUFDQSxVQUFVLFNBQVMsMEJBQTBCO0FBQUEsUUFDN0M7QUFBQSxRQUNBLHNCQUFzQjtBQUFBLFFBQ3RCLGNBQWMsU0FBUyxNQUFNO0FBQUEsTUFDL0I7QUFBQSxJQUNGO0FBQUEsSUFFUSxZQUFZLGVBQXVCLFdBQTBCO0FBQ25FLFlBQU0sTUFBTSxVQUFVLEtBQUssVUFBVTtBQUNyQyxZQUFNLFVBQVUsMkJBQTJCLEtBQUssS0FBSyxhQUFhO0FBRWxFLFVBQUksaUJBQWlCLFNBQVM7QUFDNUIsYUFBSyxZQUFZO0FBQ2pCLGFBQUssWUFBWSx1QkFBdUIsS0FBSyxTQUFTLEtBQUssYUFBYTtBQUN4RSxhQUFLLGdCQUFnQixLQUFLLElBQUksS0FBSyxlQUFlLE9BQU87QUFDekQsYUFBSyxnQkFBZ0IsS0FBSyxJQUFJLEtBQUssZUFBZSxLQUFLLFNBQVM7QUFDaEUsYUFBSyxZQUFZO0FBQ2pCO0FBQUEsTUFDRjtBQUVBLFdBQUssWUFBWSxLQUFLLElBQUksR0FBRyxhQUFhO0FBRTFDLFVBQUksS0FBSyxZQUFZLEtBQUssZUFBZTtBQUV2QyxhQUFLLGdCQUFnQixLQUFLO0FBQzFCLGFBQUssWUFBWSx1QkFBdUIsS0FBSyxLQUFLLFdBQVcsS0FBSyxhQUFhO0FBQy9FLGFBQUssZ0JBQWdCLEtBQUssSUFBSSxLQUFLLGVBQWUsS0FBSyxTQUFTO0FBR2hFLFlBQUksSUFBSSxPQUFPLFdBQVcsSUFBSSxPQUFPLFlBQVksS0FBSyxZQUFZLElBQUksZ0JBQWdCO0FBQ3BGLGdCQUFNLFFBQVEseUJBQXlCLEdBQUc7QUFDMUMsZ0JBQU0sY0FBYyxLQUFLLFlBQVksS0FBSyxJQUFJLEtBQUssS0FBSztBQUN4RCxlQUFLLG1CQUFtQixLQUFLLElBQUksR0FBRyxLQUFLLFlBQVksV0FBVztBQUNoRSxjQUFJLENBQUMsS0FBSyxjQUFjO0FBQ3RCLGlCQUFLLGVBQWU7QUFDcEIsaUJBQUssS0FBSyxPQUFPLE9BQU87QUFDeEIsaUJBQUssYUFBYSxnQkFBZ0I7QUFDbEMsZ0JBQUksS0FBSyxrQkFBa0IsS0FBSyxzQkFBc0IsR0FBRztBQUN2RCxtQkFBSyxvQkFBb0I7QUFBQSxZQUMzQjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRixPQUFPO0FBRUwsWUFBSSxJQUFJLE9BQU8sVUFBVTtBQUN2QixlQUFLLFlBQVksdUJBQXVCLEtBQUssS0FBSyxXQUFXLEtBQUssYUFBYTtBQUFBLFFBQ2pGLE9BQU87QUFDTCxnQkFBTSxRQUFRLHlCQUF5QixHQUFHO0FBQzFDLGVBQUssWUFBWSxLQUFLLElBQUksR0FBRyxTQUFTLEtBQUssWUFBWSxLQUFLLGlCQUFpQjtBQUFBLFFBQy9FO0FBQUEsTUFDRjtBQUVBLFdBQUssUUFBUSxjQUFjLEtBQUssS0FBSyxXQUFXLEtBQUssZUFBZSxPQUFPLEtBQUssYUFBYTtBQUc3RixZQUFNLGtCQUFrQixLQUFLLFlBQVksS0FBSyxJQUFJLE1BQU0sT0FBTztBQUMvRCxXQUFLLGNBQWMsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLElBQUksa0JBQWtCLFFBQVEsSUFBSSxDQUFDO0FBRzNFLFVBQUksSUFBSSxhQUFhLEtBQUssS0FBSyxZQUFZLElBQUksZ0JBQWdCO0FBQzdELGNBQU0sU0FBUyxLQUFLLFlBQVksSUFBSSxrQkFBa0IsS0FBSyxJQUFJLE1BQU0sVUFBVSxJQUFJLGNBQWM7QUFDakcsYUFBSyxlQUFlLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxPQUFPLElBQUksQ0FBQztBQUFBLE1BQ3ZELE9BQU87QUFDTCxhQUFLLGVBQWU7QUFBQSxNQUN0QjtBQUVBLFdBQUssaUJBQWlCLFNBQVM7QUFBQSxJQUNqQztBQUFBLElBRVEsY0FBb0I7QUFDMUIsVUFBSSxLQUFLLFVBQVc7QUFDcEIsWUFBTSxNQUFNLFVBQVUsS0FBSyxVQUFVO0FBQ3JDLFdBQUssWUFBWTtBQUNqQixXQUFLLFlBQVk7QUFDakIsV0FBSyxjQUFjO0FBQ25CLFdBQUssUUFBUTtBQUNiLFdBQUssY0FBYztBQUNuQixXQUFLLGlCQUFpQixLQUFLO0FBRTNCLFdBQUssWUFBWSxLQUFLO0FBQUEsUUFDcEIsV0FBVyxLQUFLO0FBQUEsUUFDaEIsV0FBVztBQUFBLFFBQ1gsT0FBTztBQUFBLE1BQ1QsQ0FBQztBQUVELFlBQU0sVUFDSixJQUFJLE9BQU8sVUFBVSxpQkFBaUIsSUFBSSxPQUFPLFdBQVcsZ0JBQWdCO0FBQzlFLFdBQUssS0FBSyxPQUFPLE9BQU87QUFDeEIsV0FBSyxLQUFLLFFBQVEsSUFBSSxJQUFJLEtBQUssZUFBZSxLQUFLLFNBQVM7QUFDNUQsV0FBSyxhQUFhLG9CQUFvQjtBQUV0QyxVQUFJLEtBQUssU0FBUyxRQUFRO0FBQ3hCLGFBQUssU0FBUztBQUFBLE1BQ2hCO0FBQ0EsVUFBSSxLQUFLLGtCQUFrQixLQUFLLHFCQUFxQixHQUFHO0FBQ3RELGFBQUssaUJBQWlCO0FBQ3RCLGFBQUssb0JBQW9CLGVBQWU7QUFBQSxNQUMxQztBQUNBLFdBQUssWUFBWTtBQUNqQixXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRVEsaUJBQWlCLFdBQTBCO0FBQ2pELFlBQU0sT0FBTyxLQUFLLFlBQVksS0FBSyxZQUFZLFNBQVMsQ0FBQztBQUN6RCxZQUFNLE1BQU0sVUFBVSxLQUFLLFVBQVU7QUFDckMsWUFBTSxRQUFRLElBQUksb0JBQW9CO0FBQ3RDLFlBQU0sYUFBYSxJQUFJLGNBQWM7QUFDckMsVUFDRSxDQUFDLFFBQ0QsS0FBSyxJQUFJLEtBQUssWUFBWSxLQUFLLFNBQVMsS0FBSyxTQUM3QyxLQUFLLElBQUksS0FBSyxZQUFZLEtBQUssU0FBUyxLQUFLLGNBQzdDLEtBQUssVUFBVSxLQUFLLE9BQ3BCO0FBQ0EsYUFBSyxZQUFZLEtBQUs7QUFBQSxVQUNwQixXQUFXLEtBQUs7QUFBQSxVQUNoQixXQUFXLEtBQUs7QUFBQSxVQUNoQixPQUFPLEtBQUs7QUFBQSxVQUNaO0FBQUEsUUFDRixDQUFDO0FBQ0QsWUFBSSxLQUFLLFlBQVksU0FBUyxLQUFLO0FBQ2pDLGVBQUssWUFBWSxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQzlCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVPLGNBQTJCO0FBQ2hDLGFBQU87QUFBQSxRQUNMLFFBQVEsS0FBSztBQUFBLFFBQ2IsTUFBTSxLQUFLO0FBQUEsUUFDWCxZQUFZLEtBQUs7QUFBQSxRQUNqQixXQUFXLEtBQUs7QUFBQSxRQUNoQixXQUFXLEtBQUs7QUFBQSxRQUNoQixlQUFlLEtBQUs7QUFBQSxRQUNwQixlQUFlLEtBQUs7QUFBQSxRQUNwQixrQkFBa0IsS0FBSztBQUFBLFFBQ3ZCLE9BQU8sS0FBSztBQUFBLFFBQ1osY0FBYyxLQUFLO0FBQUEsUUFDbkIsV0FBVyxLQUFLO0FBQUEsUUFDaEIsYUFBYSxLQUFLO0FBQUEsUUFDbEIsY0FBYyxLQUFLO0FBQUEsUUFDbkIsZUFBZSxLQUFLO0FBQUEsUUFDcEIsZUFBZSxLQUFLO0FBQUEsUUFDcEIsY0FBYyxLQUFLO0FBQUEsUUFDbkIsYUFBYSxLQUFLO0FBQUEsUUFDbEIsV0FBVyxLQUFLO0FBQUEsUUFDaEIsYUFBYSxLQUFLO0FBQUEsUUFDbEIsZUFBZSxLQUFLO0FBQUEsUUFDcEIsbUJBQW1CLEtBQUs7QUFBQSxRQUN4QixxQkFBcUIsTUFBTSxLQUFLLEtBQUssbUJBQW1CO0FBQUEsUUFDeEQscUJBQXFCLEtBQUs7QUFBQSxRQUMxQixlQUFlLE1BQU0sS0FBSyxLQUFLLGFBQWE7QUFBQSxRQUM1QyxPQUFPLEtBQUs7QUFBQSxRQUNaLGdCQUFnQixLQUFLO0FBQUEsUUFDckIsbUJBQW1CLEtBQUs7QUFBQSxRQUN4QixPQUFPLEtBQUs7QUFBQSxNQUNkO0FBQUEsSUFDRjtBQUFBLElBRU8sWUFBa0I7QUFDdkIsV0FBSyxLQUFLLFNBQVMsS0FBSyxZQUFZLENBQUM7QUFBQSxJQUN2QztBQUFBLEVBQ0Y7OztBQzdvQkEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxpQkFBb0IsS0FBYSxjQUFvQjtBQUM1RCxRQUFJO0FBQ0YsWUFBTSxNQUFNLFdBQVcsY0FBYyxRQUFRLEdBQUc7QUFDaEQsVUFBSSxRQUFRLFFBQVEsUUFBUSxPQUFXLFFBQU87QUFDOUMsYUFBTyxLQUFLLE1BQU0sR0FBRztBQUFBLElBQ3ZCLFFBQVE7QUFDTixhQUFPO0FBQUEsSUFDVDtBQUFBLEVBQ0Y7QUFFQSxXQUFTLGtCQUFrQixLQUFhLE9BQXNCO0FBQzVELFFBQUk7QUFDRixVQUFJLFVBQVUsUUFBVztBQUN2QixtQkFBVyxjQUFjLFdBQVcsR0FBRztBQUN2QztBQUFBLE1BQ0Y7QUFDQSxZQUFNLGFBQWEsS0FBSyxVQUFVLEtBQUs7QUFDdkMsVUFBSSxlQUFlLFFBQVc7QUFDNUIsbUJBQVcsY0FBYyxRQUFRLEtBQUssVUFBVTtBQUFBLE1BQ2xEO0FBQUEsSUFDRixRQUFRO0FBQUEsSUFFUjtBQUFBLEVBQ0Y7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLGNBQTZCO0FBQzNFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGNBQU0sUUFBUSxNQUFNO0FBQUEsVUFBZ0I7QUFBQSxVQUFTLE1BQzNDLFFBQVEsSUFBTyxLQUFLLFlBQVk7QUFBQSxRQUNsQztBQUNBLGVBQU8sVUFBVSxRQUFRLFVBQVUsU0FBWSxlQUFlO0FBQUEsTUFDaEUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0EsV0FBTyxpQkFBaUIsS0FBSyxZQUFZO0FBQUEsRUFDM0M7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLE9BQXNCO0FBQ3BFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGVBQU8sTUFBTSxnQkFBZ0IsU0FBUyxNQUFNLFFBQVEsSUFBSSxLQUFLLEtBQUssQ0FBQztBQUFBLE1BQ3JFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLHNCQUFrQixLQUFLLEtBQUs7QUFDNUIsV0FBTztBQUFBLEVBQ1Q7OztBQ3hGQSxXQUFTLFFBQVEsR0FBbUI7QUFDbEMsV0FBTyxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQyxJQUFJO0FBQUEsRUFDNUQ7QUFFQSxpQkFBZSxjQUFjLEtBQXNDO0FBQ2pFLFVBQU0sTUFBTSxNQUFNLFVBQTBCLEtBQUssSUFBSTtBQUNyRCxXQUFPLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFBQSxFQUMxQztBQUVBLFdBQVMsZUFBZSxLQUFhLE9BQXNCO0FBQ3pELFNBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUdPLFdBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFVBQU0saUJBQWlCLFFBQVE7QUFDL0IsVUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxVQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELFFBQUksTUFBMkI7QUFDL0IsUUFBSSxhQUE4QjtBQUNsQyxRQUFJLFVBQTJCO0FBQy9CLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxXQUFXO0FBQ2YsUUFBSSxvQkFBb0I7QUFFeEIsVUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFVBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxVQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsVUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxVQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxVQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsUUFBSSxhQUlPO0FBQ1gsUUFBSSxhQUF5RDtBQUM3RCxRQUFJLGdCQUErQjtBQUNuQyxRQUFJLGdCQUFnQjtBQUVwQixRQUFJLGdCQUFnQjtBQUNsQixXQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFlBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxrQkFBUTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFlBQWtCO0FBQ3pCLFVBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLElBQ3BDO0FBRUEsYUFBUyxnQkFBcUM7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFDckIsVUFBSSxJQUFLLFFBQU87QUFDaEIsWUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLGNBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxZQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsZUFBTyxJQUFJLFNBQVM7QUFBQSxNQUN0QjtBQUNGLFVBQUk7QUFDRixjQUFNLEtBQUs7QUFDWCxxQkFBYSxJQUFJLFdBQVc7QUFDNUIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGtCQUFVLElBQUksV0FBVztBQUN6QixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLG1CQUFXLFFBQVEsSUFBSSxXQUFXO0FBQ2xDLGtCQUFVO0FBQ1YsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGNBQU07QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxXQUFXLEtBQWdEO0FBQ3hFLFVBQUk7QUFFRixjQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sR0FBRyxDQUFDO0FBQ25DLFlBQUksQ0FBQyxJQUFJLEdBQUksUUFBTztBQUNwQixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0IsUUFBUTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLGNBQWMsVUFBK0M7QUFDMUUsVUFBSSxTQUFVLFFBQU87QUFDckIsWUFBTSxTQUFTLFFBQVEsSUFBSSxRQUFRO0FBQ25DLFVBQUksT0FBUSxRQUFPO0FBQ25CLFlBQU0sV0FBVyxlQUFlLElBQUksUUFBUTtBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUVyQixZQUFNLFFBQVEsWUFBWTtBQUN4QixZQUFJO0FBQ0YsZ0JBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxjQUFJLGFBQWE7QUFDZixrQkFBTTtBQUNOLGdCQUFJLFNBQVUsUUFBTztBQUNyQixrQkFBTSxZQUFZLFFBQVEsSUFBSSxRQUFRO0FBQ3RDLGdCQUFJLFVBQVcsUUFBTztBQUFBLFVBQ3hCO0FBQ0EsZ0JBQU0sV0FBVyxjQUFjO0FBQy9CLGNBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsY0FBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLGNBQUksQ0FBQyxPQUFPO0FBQ1YsZ0JBQUksZUFBZSxJQUFJLFFBQVEsRUFBRyxRQUFPO0FBQ3pDLGtCQUFNLFVBQVUsTUFBTSxXQUFXLFFBQVE7QUFDekMsZ0JBQUksQ0FBQyxXQUFXLFNBQVUsUUFBTztBQUNqQyxvQkFBUTtBQUFBLFVBQ1Y7QUFFQSxnQkFBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxjQUFJLFNBQVUsUUFBTztBQUNyQixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsa0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsaUJBQU87QUFBQSxRQUNULFFBQVE7QUFDTixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsaUJBQU87QUFBQSxRQUNULFVBQUU7QUFDQSx5QkFBZSxPQUFPLFFBQVE7QUFBQSxRQUNoQztBQUFBLE1BQ0YsR0FBRztBQUNILHFCQUFlLElBQUksVUFBVSxJQUFJO0FBQ2pDLGFBQU87QUFBQSxJQUNUO0FBRUEsYUFBUyxRQUFRLFNBQVMsR0FBUztBQUNqQztBQUNBLG1CQUFhO0FBQ2Isc0JBQWdCO0FBQ2hCLFVBQUksQ0FBQyxXQUFZO0FBQ2pCLFlBQU0sU0FBUztBQUNmLG1CQUFhO0FBQ2IsVUFBSTtBQUNGLFlBQUksU0FBUyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUsseUJBQXlCO0FBQ2pFLGdCQUFNLElBQUksSUFBSTtBQUNkLGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsQ0FBQztBQUMxQyxpQkFBTyxLQUFLLEtBQUssaUJBQWlCLE9BQU8sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUMzRCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsaUJBQU8sT0FBTyxLQUFLLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDdEMsT0FBTztBQUNMLGlCQUFPLE9BQU8sS0FBSztBQUFBLFFBQ3JCO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxhQUFTLFlBQVksS0FBYSxNQUFzQixLQUFtQjtBQUN6RSxzQkFBZ0I7QUFDaEIsV0FBSyxjQUFjLEdBQUcsRUFBRSxLQUFLLENBQUMsV0FBVztBQUN2QyxZQUFJLFFBQVEsaUJBQWlCLGtCQUFrQixLQUFLO0FBQ2xELDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxZQUFZLFFBQVEsaUJBQWlCLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxTQUFTO0FBQ3BFO0FBQUEsUUFDRjtBQUNBLFlBQUksSUFBSSxVQUFVLGFBQWE7QUFDN0IsdUJBQWEsRUFBQyxLQUFLLEtBQUk7QUFDdkI7QUFBQSxRQUNGO0FBQ0EsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBTSxZQUFZLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sT0FBTyxLQUFLLFFBQVE7QUFDM0IsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQzNDLFlBQUksU0FBUyxLQUFLLEtBQUssS0FBSyx5QkFBeUI7QUFDbkQsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsZUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDaEUsT0FBTztBQUNMLGVBQUssS0FBSyxRQUFRO0FBQUEsUUFDcEI7QUFDQSxlQUFPLFVBQVUsTUFBTTtBQUNyQixjQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHlCQUFhO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLE1BQU07QUFDYixxQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFVBQUksU0FBVTtBQUNkLFVBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsY0FBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixZQUFNLE1BQU0sRUFBRTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLHFCQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxNQUNGO0FBQ0Esa0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxJQUNqQztBQUVBLG1CQUFlLFNBQXdCO0FBQ3JDLFVBQUksU0FBVTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxTQUFVO0FBQ2YsVUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxZQUFJO0FBQ0YsZ0JBQU0sU0FBUyxPQUFPO0FBQUEsUUFDeEIsUUFBUTtBQUNOO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsVUFBVSxXQUFXO0FBQ2hDLGNBQU0sTUFBTTtBQUNaLFlBQUksY0FBYyxDQUFDLFVBQVU7QUFDM0IsZ0JBQU0sRUFBQyxLQUFLLEtBQUksSUFBSTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZLEtBQUssTUFBTSxhQUFhO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsUUFBSSxLQUFLLGtCQUFrQjtBQUN6QixZQUFNLFlBQVksTUFBTTtBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsVUFBSSxpQkFBaUIsZUFBZSxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUNyRSxVQUFJLGlCQUFpQixXQUFXLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxXQUFPO0FBQUEsTUFDTCxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQTtBQUFBLE1BQ0EsTUFBTSxLQUFLLFFBQVE7QUFDakIsWUFBSSxTQUFVLFFBQU8sRUFBQyxRQUFRLENBQUMsR0FBRyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUM7QUFDN0QsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFFBQVE7QUFBQSxVQUNaLE9BQU8sUUFBUSxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsS0FBSyxHQUFHLE1BQU07QUFDekMsMkJBQWUsSUFBSSxHQUFHO0FBQ3RCLGtCQUFNLFFBQVEsWUFBWTtBQUN4QixvQkFBTSxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2xDLGtCQUFJLENBQUMsU0FBUyxVQUFVO0FBQ3RCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRjtBQUNBLGtCQUFJLEtBQUs7QUFDUCxvQkFBSTtBQUNGLHdCQUFNLE1BQU0sTUFBTSxJQUFJLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3BELHNCQUFJLFVBQVU7QUFDWiwyQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGtCQUNGO0FBQ0EsMEJBQVEsSUFBSSxLQUFLLEdBQUc7QUFDcEIseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRixRQUFRO0FBQ04seUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFDQSx1QkFBUyxJQUFJLEtBQUssS0FBSztBQUN2QixxQkFBTyxLQUFLLEdBQUc7QUFBQSxZQUNqQixHQUFHO0FBQ0gsa0JBQU0sVUFBVSxLQUFLLFFBQVEsTUFBTTtBQUNqQyxrQkFBSSxhQUFhLElBQUksR0FBRyxNQUFNLFNBQVM7QUFDckMsNkJBQWEsT0FBTyxHQUFHO0FBQUEsY0FDekI7QUFBQSxZQUNGLENBQUM7QUFDRCx5QkFBYSxJQUFJLEtBQUssT0FBTztBQUM3QixtQkFBTztBQUFBLFVBQ1QsQ0FBQztBQUFBLFFBQ0g7QUFDQSxlQUFPLEVBQUMsUUFBUSxPQUFNO0FBQUEsTUFDeEI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsUUFBUSxVQUFVLE9BQU8sQ0FBQyxHQUFHO0FBQzNCLFlBQUksWUFBWSxNQUFPO0FBQ3ZCLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxlQUFlLENBQUMsUUFBUztBQUM3RCxjQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFlBQUksU0FBUyxLQUFLLFNBQVMsVUFBYSxJQUFJLE9BQU8sT0FBUTtBQUMzRCxrQkFBVSxJQUFJLFVBQVUsQ0FBQztBQUV6QixhQUFLLGNBQWMsUUFBUSxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQzVDLGNBQUksWUFBWSxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxRQUFTO0FBQ3RELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsaUJBQU8sU0FBUztBQUNoQixnQkFBTSxXQUFXLEtBQUssUUFBUTtBQUM5QixnQkFBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixjQUFJLE9BQU8sY0FBYztBQUN2QixtQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsVUFDUjtBQUNBLGVBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFPLE1BQU07QUFBQSxRQUNmLENBQUM7QUFBQSxNQUNIO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFDYiw0QkFBb0I7QUFDcEIsZ0JBQVEsUUFBUSxJQUFJO0FBQ3BCLGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLE1BQzFEO0FBQUEsTUFDQSxhQUFhO0FBQ1gsNEJBQW9CO0FBQ3BCLGdCQUFRLENBQUM7QUFDVCxrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFDeEQsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUFBLE1BQ2YsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsbUJBQVc7QUFDWCxnQkFBUTtBQUNSLGNBQU0sTUFBTTtBQUNaLGNBQU0sVUFBVTtBQUNoQixjQUFNO0FBQ04scUJBQWE7QUFDYixrQkFBVTtBQUNWLGtCQUFVO0FBQ1YsYUFBSyxTQUFTLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxRQUFDLENBQUM7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUM5YUEsTUFBTSxlQUF1QztBQUFBLElBQzNDLEtBQUs7QUFBQSxJQUNMLE9BQU87QUFBQSxJQUNQLE9BQU87QUFBQSxJQUNQLFdBQVc7QUFBQSxJQUNYLE9BQU87QUFBQSxJQUNQLGNBQWM7QUFBQSxJQUNkLGNBQWM7QUFBQSxJQUNkLGFBQWE7QUFBQSxJQUNiLFNBQVM7QUFBQSxJQUNULFNBQVM7QUFBQSxJQUNULFNBQVM7QUFBQSxFQUNYO0FBRU8sTUFBTSxXQUFOLE1BQWU7QUFBQSxJQUNaO0FBQUEsSUFDQSxTQUFTO0FBQUEsSUFDVCxhQUFhO0FBQUEsSUFDYixpQkFBdUM7QUFBQSxJQUUvQyxjQUFjO0FBQ1osV0FBSyxRQUFRLFlBQVk7QUFBQSxRQUN2QixXQUFXO0FBQUEsUUFDWCxXQUFXO0FBQUEsUUFDWCxnQkFBZ0I7QUFBQSxRQUNoQixvQkFBb0I7QUFBQSxNQUN0QixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8saUJBQXVCO0FBQzVCLFdBQUssTUFBTSxPQUFPO0FBQ2xCLFVBQUksQ0FBQyxLQUFLLGdCQUFnQjtBQUN4QixhQUFLLGlCQUFpQixLQUFLLE1BQ3hCLEtBQUssWUFBWSxFQUNqQixLQUFLLE1BQU07QUFDVixlQUFLLFNBQVM7QUFDZCxlQUFLLFVBQVU7QUFBQSxRQUNqQixDQUFDLEVBQ0EsTUFBTSxNQUFNO0FBQUEsUUFFYixDQUFDO0FBQUEsTUFDTCxXQUFXLEtBQUssUUFBUTtBQUN0QixhQUFLLFVBQVU7QUFBQSxNQUNqQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLFlBQWtCO0FBQ3hCLFVBQUksS0FBSyxjQUFjLENBQUMsS0FBSyxPQUFRO0FBQ3JDLFdBQUssYUFBYTtBQUNsQixXQUFLLE1BQU0sUUFBUSxPQUFPLEVBQUUsTUFBTSxNQUFNLFFBQVEsTUFBTSxRQUFRLElBQUksQ0FBQztBQUFBLElBQ3JFO0FBQUEsSUFFTyxLQUFLLEtBQWEsTUFBcUY7QUFDNUcsVUFBSSxDQUFDLEtBQUssT0FBUTtBQUNsQixXQUFLLE1BQU0sUUFBUSxLQUFLLElBQUk7QUFBQSxJQUM5QjtBQUFBLElBRU8sYUFBc0I7QUFDM0IsV0FBSyxNQUFNLFdBQVc7QUFDdEIsYUFBTyxLQUFLLE1BQU0sUUFBUTtBQUFBLElBQzVCO0FBQUEsSUFFTyxVQUFtQjtBQUN4QixhQUFPLEtBQUssTUFBTSxRQUFRO0FBQUEsSUFDNUI7QUFBQSxJQUVPLFVBQWdCO0FBQ3JCLFdBQUssTUFBTSxRQUFRO0FBQUEsSUFDckI7QUFBQSxFQUNGOzs7QUNuRkEsc0JBQW1CO0FBbUJaLE1BQU0sV0FBTixjQUF1QixjQUFBQyxRQUFPLE1BQU07QUFBQSxJQUNqQztBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBLGFBQWE7QUFBQSxJQUNiLGFBQWE7QUFBQSxJQUNiLFdBQVc7QUFBQSxJQUNYLGtCQUFrQjtBQUFBLElBQ2xCLGNBQWM7QUFBQSxJQUNkLGNBQWM7QUFBQSxJQUNkLGVBQWU7QUFBQSxJQUNmLFdBQVc7QUFBQSxJQUNYLFlBQWdDLENBQUM7QUFBQSxJQUVqQztBQUFBLElBQ0E7QUFBQSxJQUVSLGNBQWM7QUFDWixZQUFNLEVBQUUsS0FBSyxXQUFXLENBQUM7QUFBQSxJQUMzQjtBQUFBLElBRU8sUUFBUSxLQUF1QjtBQUNwQyxXQUFLLE1BQU07QUFBQSxJQUNiO0FBQUEsSUFFTyxVQUFnQjtBQUNyQixXQUFLLEtBQUssTUFBTSxnQkFBZ0IscUNBQXFDO0FBQ3JFLFdBQUssS0FBSyxNQUFNLGFBQWEsOEJBQThCO0FBQzNELFdBQUssS0FBSyxNQUFNLGVBQWUsZ0NBQWdDO0FBQy9ELFdBQUssS0FBSyxNQUFNLGVBQWUsZ0NBQWdDO0FBQUEsSUFDakU7QUFBQSxJQUVPLFNBQWU7QUFDcEIsV0FBSyxZQUFZLENBQUM7QUFDbEIsV0FBSyxlQUFlO0FBQ3BCLFdBQUssV0FBVztBQUdoQixXQUFLLFdBQVcsS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLGNBQWMsRUFBRSxVQUFVLEtBQUssR0FBRyxFQUFFLFNBQVMsQ0FBQztBQUduRixXQUFLLFdBQVcsS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLFdBQVcsRUFBRSxVQUFVLEtBQUssR0FBRyxFQUFFLFNBQVMsQ0FBQztBQUdoRixXQUFLLFlBQVksS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLENBQUM7QUFHL0MsV0FBSyxZQUFZLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxDQUFDO0FBRy9DLFdBQUssYUFBYSxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsYUFBYSxFQUFFLFVBQVUsS0FBSyxHQUFHLEVBQUUsU0FBUyxDQUFDO0FBQ3BGLFdBQUssYUFBYSxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsYUFBYSxFQUFFLFVBQVUsS0FBSyxHQUFHLEVBQUUsU0FBUyxDQUFDO0FBR3BGLFdBQUssWUFBWSxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUMvQyxXQUFLLFFBQVEsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLENBQUM7QUFHM0MsV0FBSyxjQUFjLEtBQUssSUFDckIsS0FBSyxHQUFHLEdBQUcscUJBQXFCO0FBQUEsUUFDL0IsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsV0FBVztBQUFBLFFBQ1gsT0FBTztBQUFBLE1BQ1QsQ0FBQyxFQUNBLFVBQVUsS0FBSyxHQUFHLEVBQ2xCLFNBQVMsQ0FBQztBQUViLFdBQUssYUFBYSxLQUFLLElBQ3BCLEtBQUssR0FBRyxHQUFHLFNBQVM7QUFBQSxRQUNuQixZQUFZO0FBQUEsUUFDWixVQUFVO0FBQUEsUUFDVixXQUFXO0FBQUEsUUFDWCxPQUFPO0FBQUEsTUFDVCxDQUFDLEVBQ0EsVUFBVSxLQUFLLEdBQUcsRUFDbEIsU0FBUyxDQUFDO0FBR2IsV0FBSyxPQUFPLEtBQUssTUFBTSxPQUFPLEtBQUssTUFBTSxNQUFNO0FBRy9DLFdBQUssa0JBQWtCLENBQUMsYUFBa0M7QUFDeEQsYUFBSyxPQUFPLFNBQVMsT0FBTyxTQUFTLE1BQU07QUFBQSxNQUM3QztBQUNBLFdBQUssTUFBTSxHQUFHLFVBQVUsS0FBSyxlQUFlO0FBRTVDLFdBQUssZ0JBQWdCLENBQUMsVUFBc0I7QUFDMUMsYUFBSyxtQkFBbUIsS0FBSztBQUM3QixhQUFLLGVBQWUsS0FBSyxLQUFLO0FBQzlCLGFBQUssUUFBUSxLQUFLLE1BQU0sS0FBSyxVQUFVLFVBQVUsT0FBUSxLQUFLO0FBQUEsTUFDaEU7QUFDQSxVQUFJLEtBQUssS0FBSztBQUNaLGFBQUssSUFBSSxHQUFHLFFBQVEsS0FBSyxhQUFhO0FBQUEsTUFDeEM7QUFFQSxXQUFLLE9BQU8sS0FBSyxZQUFZLE1BQU07QUFDakMsWUFBSSxLQUFLLGlCQUFpQjtBQUN4QixlQUFLLE1BQU0sSUFBSSxVQUFVLEtBQUssZUFBZTtBQUFBLFFBQy9DO0FBQ0EsWUFBSSxLQUFLLE9BQU8sS0FBSyxlQUFlO0FBQ2xDLGVBQUssSUFBSSxJQUFJLFFBQVEsS0FBSyxhQUFhO0FBQUEsUUFDekM7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSxPQUFPLEdBQVcsR0FBaUI7QUFDekMsVUFBSSxDQUFDLEtBQUssWUFBWSxDQUFDLEtBQUssU0FBVTtBQUd0QyxZQUFNLFVBQVUsS0FBSyxJQUFJLElBQUksS0FBSyxTQUFTLE9BQU8sSUFBSSxLQUFLLFNBQVMsTUFBTTtBQUMxRSxXQUFLLFNBQVMsWUFBWSxJQUFJLEtBQUssSUFBSSxHQUFHLEVBQUUsU0FBUyxPQUFPO0FBRTVELFlBQU0sYUFBYSxJQUFJLEtBQUssSUFBSTtBQUVoQyxVQUFJLFlBQVk7QUFFZCxjQUFNLFdBQVcsSUFBSTtBQUNyQixjQUFNLFlBQVk7QUFDbEIsY0FBTSxTQUFTLEtBQUssSUFBSSxLQUFLLFdBQVcsU0FBUztBQUNqRCxhQUFLLFdBQVcsS0FBSyxJQUFLLElBQUksT0FBUSxLQUFNLFNBQVMsT0FBUSxHQUFHO0FBQ2hFLGFBQUssYUFBYSxJQUFJO0FBQ3RCLGFBQUssYUFBYSxZQUFZLFNBQVM7QUFBQSxNQUN6QyxPQUFPO0FBRUwsY0FBTSxZQUFZLElBQUk7QUFDdEIsY0FBTSxZQUFZO0FBQ2xCLGNBQU0sU0FBUyxLQUFLLElBQUksS0FBSyxJQUFJLFlBQVksRUFBRTtBQUMvQyxhQUFLLFdBQVcsS0FBSyxJQUFLLFlBQVksT0FBUSxLQUFNLFNBQVMsT0FBUSxHQUFHO0FBQ3hFLGFBQUssYUFBYSxZQUFZO0FBQzlCLGFBQUssYUFBYSxZQUFZLFNBQVM7QUFBQSxNQUN6QztBQUVBLFdBQUssU0FBUyxZQUFZLEtBQUssWUFBWSxLQUFLLFVBQVUsRUFBRSxTQUFTLEtBQUssUUFBUTtBQUdsRixZQUFNLGFBQWEsS0FBSyxXQUFXO0FBQ25DLFdBQUssV0FBVyxTQUFTLFVBQVU7QUFDbkMsV0FBSyxXQUFXLFNBQVMsVUFBVTtBQUluQyxXQUFLLGNBQWMsS0FBSyxhQUFhLE1BQU0sS0FBSztBQUNoRCxXQUFLLGtCQUFrQixLQUFLLGFBQWEsS0FBSyxLQUFLO0FBQ25ELFdBQUssY0FBYyxLQUFLLEtBQUs7QUFFN0IsV0FBSyxXQUFXLFlBQVksS0FBSyxZQUFZLEtBQUssV0FBVztBQUM3RCxXQUFLLFdBQVcsWUFBWSxLQUFLLFlBQVksS0FBSyxlQUFlO0FBR2pFLFlBQU0sZUFBZSxLQUFLLGFBQWEsTUFBTSxLQUFLO0FBQ2xELFlBQU0sV0FBVyxLQUFLLElBQUksSUFBSSxLQUFLLE1BQU0sS0FBSyxLQUFLLFFBQVEsQ0FBQztBQUM1RCxZQUFNLFVBQVUsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLE9BQU8sS0FBSyxRQUFRLENBQUM7QUFDNUQsV0FBSyxZQUFZLFlBQVksS0FBSyxZQUFZLGVBQWUsSUFBSSxLQUFLLFFBQVEsRUFBRSxZQUFZLFFBQVE7QUFDcEcsV0FBSyxXQUFXLFlBQVksS0FBSyxZQUFZLGVBQWUsS0FBSyxLQUFLLFFBQVEsRUFBRSxZQUFZLE9BQU87QUFBQSxJQUNyRztBQUFBLElBRU8sT0FBTyxPQUFlLE9BQXFCO0FBQ2hELFlBQU0sS0FBSyxLQUFLLElBQUksUUFBUSxLQUFNLElBQUk7QUFDdEMsV0FBSyxZQUFZO0FBRWpCLFVBQUksQ0FBQyxLQUFLLElBQUs7QUFFZixZQUFNLE1BQU0sVUFBVSxLQUFLLElBQUksVUFBVTtBQUN6QyxZQUFNLFVBQVUsMkJBQTJCLEtBQUssS0FBSyxJQUFJLGFBQWE7QUFDdEUsWUFBTSxhQUFhLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxZQUFZLEtBQUssSUFBSSxNQUFNLE9BQU8sQ0FBQztBQUczRSxXQUFLLGVBQWUsY0FBQUEsUUFBTyxLQUFLLE9BQU8sS0FBSyxjQUFjLEdBQUcsS0FBSyxJQUFJLEdBQUcsS0FBSyxDQUFDLENBQUM7QUFHaEYsWUFBTSxTQUFTLGFBQWEsS0FBSyxjQUFjLElBQUk7QUFDbkQsWUFBTSxVQUNKLENBQUMsS0FBSyxJQUFJLGFBQWEsS0FBSyxJQUFJLGNBQWMsT0FDMUMsS0FBSyxJQUFJLEtBQUssV0FBVyxFQUFFLElBQUksS0FBSyxJQUFJLGNBQWMsTUFBTSxLQUFLLFdBQ2pFO0FBQ04sWUFBTSxTQUFTLEtBQUssa0JBQWtCLFVBQVUsS0FBSyxJQUFJLFlBQVksS0FBSyxlQUFlO0FBRXpGLFdBQUssV0FBVyxZQUFZLEtBQUssYUFBYSxVQUFVLEtBQUssTUFBTTtBQUNuRSxXQUFLLFdBQVcsWUFBWSxLQUFLLFlBQVksS0FBSyxXQUFXO0FBRzdELFdBQUssYUFBYSxNQUFNO0FBR3hCLFlBQU0sZUFBZSxTQUFTLEtBQUssS0FBSztBQUN4QyxZQUFNLGVBQWUsS0FBSyxjQUFjLEtBQUssS0FBSztBQUNsRCxXQUFLLFdBQVcsY0FBYyxjQUFjLE9BQU87QUFHbkQsV0FBSyxZQUFZO0FBR2pCLFlBQU0sWUFBWSxHQUFHLEtBQUssSUFBSSxVQUFVLFFBQVEsQ0FBQyxDQUFDO0FBQ2xELFlBQU0sWUFBWSxHQUFHLEtBQUssSUFBSSxVQUFVLFFBQVEsS0FBSyxJQUFJLFlBQVksS0FBSyxJQUFJLENBQUMsQ0FBQztBQUNoRixXQUFLLFlBQVksUUFBUSxHQUFHLFNBQVMsUUFBUSxTQUFTLEVBQUU7QUFFeEQsWUFBTSxhQUNKLEtBQUssSUFBSSxVQUFVLGNBQ2YsWUFDQSxLQUFLLElBQUksVUFBVSxhQUNqQixZQUNBLEtBQUssSUFBSSxVQUFVLGFBQWEsS0FBSyxJQUFJLFVBQVUsYUFDakQsWUFDQTtBQUNWLFdBQUssWUFBWSxTQUFTLFVBQVU7QUFFcEMsWUFBTSxjQUNKLEtBQUssSUFBSSxpQkFBaUIsYUFDdEIsb0JBQ0EsS0FBSyxJQUFJLGlCQUFpQixZQUN4QixpQkFBaUIsS0FBSyxJQUFJLGFBQWEsS0FDdkMsS0FBSyxJQUFJLFVBQVUsY0FDakIscUJBQ0EsS0FBSyxJQUFJLFVBQVUsYUFDakIsbUJBQ0EsS0FBSyxJQUFJLFVBQVUsWUFDakIsd0JBQ0EsS0FBSyxJQUFJLFVBQVUsYUFDakIscUJBQ0EsS0FBSyxJQUFJLFlBQVksT0FDbkIsb0JBQ0E7QUFDbEIsV0FBSyxXQUFXLFFBQVEsV0FBVyxFQUFFLFNBQVMsVUFBVTtBQUd4RCxXQUFLLGdCQUFnQixFQUFFO0FBQUEsSUFDekI7QUFBQSxJQUVRLGFBQWEsYUFBMkI7QUFDOUMsWUFBTSxJQUFJLEtBQUs7QUFDZixRQUFFLE1BQU07QUFDUixZQUFNLG1CQUFtQixLQUFLLGFBQWEsTUFBTSxLQUFLO0FBQ3RELFlBQU0sT0FBTyxLQUFLLEtBQUs7QUFDdkIsWUFBTSxPQUFPLEtBQUssSUFBSSxHQUFHLGNBQWMsZ0JBQWdCO0FBR3ZELFFBQUUsVUFBVSxTQUFVLENBQUM7QUFDdkIsUUFBRSxTQUFTLEtBQUssYUFBYSxPQUFPLEtBQUssa0JBQWtCLE1BQU0sSUFBSTtBQUNyRSxRQUFFLFVBQVUsVUFBVSxHQUFHO0FBQ3pCLFFBQUUsU0FBUyxLQUFLLGFBQWEsT0FBTyxNQUFNLGtCQUFrQixPQUFPLE1BQU0sSUFBSTtBQUM3RSxRQUFFLFVBQVUsS0FBSyxTQUFVLEdBQUc7QUFDOUIsUUFBRSxXQUFXLEtBQUssYUFBYSxPQUFPLEtBQUssa0JBQWtCLE1BQU0sSUFBSTtBQUd2RSxZQUFNLFFBQVEsY0FBYyxLQUFLLEtBQUs7QUFDdEMsWUFBTSxRQUFRLE1BQU0sS0FBSztBQUN6QixZQUFNLFFBQVEsS0FBSyxLQUFLO0FBQ3hCLFFBQUUsVUFBVSxTQUFVLENBQUM7QUFDdkIsUUFBRSxnQkFBZ0IsS0FBSyxhQUFhLFFBQVEsS0FBSyxPQUFPLE9BQU8sT0FBTyxJQUFJLEtBQUssUUFBUTtBQUN2RixRQUFFLFVBQVUsU0FBVSxDQUFDO0FBQ3ZCLFFBQUUsU0FBUyxLQUFLLGFBQWEsUUFBUSxNQUFNLFFBQVEsSUFBSSxLQUFLLFVBQVUsUUFBUSxNQUFNLElBQUksS0FBSyxRQUFRO0FBQ3JHLFFBQUUsVUFBVSxLQUFLLFFBQVUsR0FBRztBQUM5QixRQUFFLGtCQUFrQixLQUFLLGFBQWEsUUFBUSxLQUFLLE9BQU8sT0FBTyxPQUFPLElBQUksS0FBSyxRQUFRO0FBQUEsSUFDM0Y7QUFBQSxJQUVRLFdBQVcsTUFBYyxTQUFpQixTQUF1QjtBQUN2RSxZQUFNLElBQUksS0FBSztBQUNmLFFBQUUsTUFBTTtBQUVSLFlBQU0sTUFBTSxVQUFVLEtBQUssSUFBSSxVQUFVO0FBQ3pDLFlBQU0sS0FBSyxLQUFLLGFBQWE7QUFDN0IsWUFBTSxTQUFTLEtBQUssSUFBSSxJQUFJLFVBQVUsSUFBSTtBQUMxQyxZQUFNLFlBQVksS0FBSyxLQUFLO0FBQzVCLFlBQU0sUUFBUSxLQUFLLEtBQUs7QUFHeEIsWUFBTSxTQUFTLEtBQUssSUFBSTtBQUN4QixZQUFNLFlBQVksS0FBSyxVQUFVLElBQUksV0FBVyxVQUFVLEtBQUssSUFBSSxRQUFRLElBQUksSUFBSSxJQUFJO0FBQ3ZGLFlBQU0sVUFBVSxLQUFLLFVBQVUsSUFBSSxnQkFBZ0IsVUFBVSxLQUFLLElBQUksUUFBUSxJQUFJLElBQUksSUFBSTtBQUMxRixZQUFNLFlBQVksS0FBSyxVQUFVLElBQUksV0FBVyxVQUFVLFNBQVMsR0FBRztBQUd0RSxVQUFJLFNBQVMsUUFBUSxDQUFDLEtBQUssSUFBSSxXQUFXO0FBQ3hDLGNBQU0sWUFBWSxPQUFPLE9BQU8sS0FBSyxJQUFJLEtBQUssV0FBVyxFQUFFO0FBQzNELFVBQUUsVUFBVSxVQUFVLFNBQVMsU0FBUztBQUN4QyxVQUFFLFlBQVksS0FBSyxPQUFPLFdBQVcsS0FBSyxZQUFZLEtBQUssU0FBUyxJQUFJO0FBQUEsTUFDMUU7QUFFQSxVQUFJLEtBQUssSUFBSSxXQUFXO0FBRXRCLGNBQU0sT0FBTyxLQUFLLEtBQUssZUFBZSxPQUFPLEtBQUs7QUFDbEQsY0FBTSxRQUFRLE9BQU8sV0FBVztBQUNoQyxhQUFLLGVBQWUsR0FBRyxJQUFJLE1BQU0sT0FBTyxNQUFNLEtBQUssV0FBVyxPQUFPLElBQUksYUFBYSxLQUFLLElBQUksY0FBYyxXQUFXLFNBQVMsV0FBVyxJQUFJO0FBQ2hKLGFBQUssZUFBZSxHQUFHLElBQUksT0FBTyxNQUFNLEtBQUssU0FBUyxXQUFXLE9BQU8sSUFBSSxhQUFhLEtBQUssSUFBSSxjQUFjLFdBQVcsU0FBUyxXQUFXLEtBQUs7QUFDcEo7QUFBQSxNQUNGO0FBR0EsWUFBTSxPQUFPO0FBQ2IsWUFBTSxVQUFpQyxDQUFDO0FBQ3hDLFlBQU0sV0FBa0MsQ0FBQztBQUN6QyxZQUFNLGVBQWUsSUFBSSxhQUFhLEtBQUssSUFBSTtBQUMvQyxZQUFNLFVBQVUsU0FBUyxRQUFRLFNBQVMsUUFBUSxNQUFNLEtBQUssV0FBVztBQUV4RSxlQUFTLElBQUksR0FBRyxLQUFLLE1BQU0sS0FBSztBQUM5QixjQUFNLElBQUksSUFBSTtBQUNkLGNBQU0sSUFBSSxPQUFPLElBQUk7QUFHckIsWUFBSSxJQUFJO0FBQ1IsWUFBSSxJQUFJLE1BQU07QUFDWixnQkFBTSxJQUFJLElBQUksSUFBSTtBQUNsQixjQUFJLGFBQWEsUUFBUSxhQUFhLElBQUk7QUFBQSxRQUM1QyxXQUFXLElBQUksTUFBTTtBQUNuQixnQkFBTSxLQUFLLElBQUksUUFBUTtBQUN2QixjQUFJLGFBQWEsUUFBUSxhQUFhLElBQUk7QUFBQSxRQUM1QyxPQUFPO0FBRUwsZ0JBQU0sY0FBYyxLQUFLLElBQUksTUFBTyxLQUFLLElBQUksWUFBWSxLQUFLLElBQUksR0FBRyxJQUFJLGlCQUFpQixJQUFLLElBQUk7QUFDbkcsZ0JBQU0sY0FBYyxLQUFLLElBQUksSUFBSSxHQUFHLElBQUk7QUFDeEMsZ0JBQU0sV0FBVyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksS0FBSyxJQUFJLEdBQUcsV0FBVyxJQUFJLEtBQUssS0FBSyxHQUFHLENBQUM7QUFDL0UsZ0JBQU0sWUFBWSxlQUFlLFdBQVc7QUFDNUMsY0FBSSxZQUFZLEtBQUssSUFBSSxNQUFNLElBQUksY0FBYyxTQUFTO0FBQUEsUUFDNUQ7QUFHQSxjQUFNLFFBQ0osVUFBVSxJQUNOLEtBQUssSUFBSSxJQUFJLEtBQUssS0FBSyxJQUFJLEtBQUssV0FBVyxFQUFFLElBQUksVUFBVSxLQUFLLElBQUksSUFBSSxLQUFLLEVBQUUsSUFDL0U7QUFFTixnQkFBUSxLQUFLLElBQUksY0FBQUEsUUFBTyxLQUFLLFFBQVEsS0FBSyxJQUFJLE9BQU8sQ0FBQyxDQUFDO0FBQ3ZELGlCQUFTLEtBQUssSUFBSSxjQUFBQSxRQUFPLEtBQUssUUFBUSxLQUFLLElBQUksT0FBTyxDQUFDLENBQUM7QUFBQSxNQUMxRDtBQUdBLFlBQU0sT0FBTyxDQUFDLEdBQUcsU0FBUyxHQUFHLFNBQVMsUUFBUSxDQUFDO0FBQy9DLFFBQUUsVUFBVSxXQUFXLElBQUksT0FBTyxVQUFVLE9BQU8sQ0FBQztBQUNwRCxRQUFFLFdBQVcsTUFBTSxJQUFJO0FBR3ZCLFlBQU0sU0FBZ0MsQ0FBQztBQUN2QyxZQUFNLFVBQWlDLENBQUM7QUFDeEMsZUFBUyxJQUFJLEdBQUcsS0FBSyxNQUFNLEtBQUs7QUFDOUIsY0FBTSxLQUFLLFFBQVEsQ0FBQztBQUNwQixjQUFNLEtBQUssU0FBUyxPQUFPLENBQUM7QUFDNUIsY0FBTSxPQUFPLEdBQUcsSUFBSSxHQUFHO0FBQ3ZCLGVBQU8sS0FBSyxJQUFJLGNBQUFBLFFBQU8sS0FBSyxRQUFRLEdBQUcsSUFBSSxPQUFPLE1BQU0sR0FBRyxDQUFDLENBQUM7QUFDN0QsZ0JBQVEsS0FBSyxJQUFJLGNBQUFBLFFBQU8sS0FBSyxRQUFRLEdBQUcsSUFBSSxPQUFPLE1BQU0sR0FBRyxDQUFDLENBQUM7QUFBQSxNQUNoRTtBQUNBLFFBQUUsVUFBVSxTQUFTLElBQUksT0FBTyxVQUFVLE9BQU8sSUFBSTtBQUNyRCxRQUFFLFdBQVcsQ0FBQyxHQUFHLFFBQVEsR0FBRyxRQUFRLFFBQVEsQ0FBQyxHQUFHLElBQUk7QUFHcEQsUUFBRSxVQUFVLEdBQUcsV0FBVyxJQUFJO0FBQzlCLFFBQUUsYUFBYSxNQUFNLElBQUk7QUFHekIsVUFBSSxLQUFLLElBQUksZ0JBQWdCLE1BQU07QUFDakMsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxLQUFLLElBQUksZ0JBQWdCLENBQUMsQ0FBQztBQUNoRSxjQUFNLFFBQVEsT0FBTyxXQUFXO0FBQ2hDLFVBQUUsVUFBVSxLQUFLLFFBQVUsSUFBSTtBQUMvQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxRQUFRLEtBQUs7QUFDL0IsZ0JBQU0sS0FBSyxRQUFRLElBQUksU0FBUyxLQUFLLElBQUksS0FBSztBQUM5QyxnQkFBTSxNQUFNLElBQUksTUFBTSxJQUFJLEtBQUs7QUFDL0IsWUFBRSxVQUFVO0FBQ1osWUFBRSxPQUFPLEtBQUssTUFBTSxZQUFZLE1BQU0sRUFBRTtBQUN4QyxZQUFFLE9BQU8sS0FBSyxNQUFNLFlBQVksTUFBTSxLQUFLLElBQUksS0FBSyxRQUFRO0FBQzVELFlBQUUsV0FBVztBQUFBLFFBQ2Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsZUFDTixHQUNBLElBQ0EsUUFDQSxNQUNBLFdBQ0EsT0FDQSxjQUNBLFdBQ0EsU0FDQSxXQUNBLE9BQ007QUFDTixZQUFNLE9BQU8sWUFBWSxLQUFLLElBQUksTUFBTSxJQUFJLFlBQVk7QUFDeEQsWUFBTSxNQUE2QixDQUFDO0FBQ3BDLFVBQUksT0FBTztBQUNULFlBQUksS0FBSyxJQUFJLGNBQUFBLFFBQU8sS0FBSyxRQUFRLEtBQUssT0FBTyxNQUFNLENBQUM7QUFDcEQsWUFBSSxLQUFLLElBQUksY0FBQUEsUUFBTyxLQUFLLFFBQVEsS0FBSyxPQUFPLE1BQU0sQ0FBQztBQUNwRCxZQUFJLEtBQUssSUFBSSxjQUFBQSxRQUFPLEtBQUssUUFBUSxLQUFLLE1BQU0sT0FBTyxJQUFJLEtBQUssUUFBUSxDQUFDO0FBRXJFLFlBQUksS0FBSyxJQUFJLGNBQUFBLFFBQU8sS0FBSyxRQUFRLEtBQUssT0FBTyxLQUFLLE9BQU8sSUFBSSxLQUFLLFFBQVEsQ0FBQztBQUMzRSxZQUFJLEtBQUssSUFBSSxjQUFBQSxRQUFPLEtBQUssUUFBUSxLQUFLLE9BQU8sTUFBTSxPQUFPLElBQUksS0FBSyxRQUFRLENBQUM7QUFDNUUsWUFBSSxLQUFLLElBQUksY0FBQUEsUUFBTyxLQUFLLFFBQVEsS0FBSyxNQUFNLE9BQU8sSUFBSSxLQUFLLFFBQVEsQ0FBQztBQUFBLE1BQ3ZFLE9BQU87QUFDTCxZQUFJLEtBQUssSUFBSSxjQUFBQSxRQUFPLEtBQUssUUFBUSxLQUFLLE1BQU0sU0FBUyxJQUFJLEtBQUssUUFBUSxDQUFDO0FBQ3ZFLFlBQUksS0FBSyxJQUFJLGNBQUFBLFFBQU8sS0FBSyxRQUFRLEtBQUssT0FBTyxNQUFNLFNBQVMsSUFBSSxLQUFLLFFBQVEsQ0FBQztBQUM5RSxZQUFJLEtBQUssSUFBSSxjQUFBQSxRQUFPLEtBQUssUUFBUSxLQUFLLE9BQU8sS0FBSyxTQUFTLElBQUksS0FBSyxRQUFRLENBQUM7QUFDN0UsWUFBSSxLQUFLLElBQUksY0FBQUEsUUFBTyxLQUFLLFFBQVEsS0FBSyxNQUFNLFNBQVMsSUFBSSxLQUFLLFFBQVEsQ0FBQztBQUN2RSxZQUFJLEtBQUssSUFBSSxjQUFBQSxRQUFPLEtBQUssUUFBUSxLQUFLLE9BQU8sSUFBSSxDQUFDO0FBQ2xELFlBQUksS0FBSyxJQUFJLGNBQUFBLFFBQU8sS0FBSyxRQUFRLEtBQUssT0FBTyxJQUFJLENBQUM7QUFBQSxNQUNwRDtBQUVBLFFBQUUsVUFBVSxXQUFXLElBQUk7QUFDM0IsUUFBRSxXQUFXLEtBQUssSUFBSTtBQUN0QixRQUFFLFVBQVUsR0FBRyxXQUFXLENBQUM7QUFDM0IsUUFBRSxhQUFhLEtBQUssSUFBSTtBQUd4QixRQUFFLFVBQVUsU0FBUyxHQUFHO0FBQ3hCLFFBQUUsU0FBUyxLQUFLLE9BQU8sTUFBTSxTQUFTLEdBQUcsT0FBTyxNQUFNLEtBQUssSUFBSSxHQUFHLE9BQU8sU0FBUyxDQUFDLENBQUM7QUFBQSxJQUN0RjtBQUFBLElBRVEsY0FBb0I7QUFDMUIsWUFBTSxJQUFJLEtBQUs7QUFDZixRQUFFLE1BQU07QUFDUixZQUFNLFFBQ0osS0FBSyxJQUFJLFVBQVUsZUFBZSxLQUFLLElBQUksVUFBVSxhQUNqRCxXQUNBLEtBQUssSUFBSSxVQUFVLGNBQWMsS0FBSyxJQUFJLFVBQVUsWUFDbEQsV0FDQTtBQUNSLFlBQU0sUUFBUSxPQUFPLE9BQU8sS0FBSyxJQUFJLEtBQUssWUFBWSxLQUFLLElBQUksY0FBYyxNQUFNLEtBQUssRUFBRTtBQUMxRixZQUFNLE9BQU8sS0FBSyxhQUFhLE1BQU0sS0FBSztBQUMxQyxRQUFFLFVBQVUsT0FBTyxLQUFLO0FBQ3hCLFFBQUUsZ0JBQWdCLEtBQUssYUFBYSxLQUFLLEtBQUssVUFBVSxNQUFNLEtBQUssS0FBSyxVQUFVLElBQUksS0FBSyxVQUFVLENBQUM7QUFBQSxJQUN4RztBQUFBLElBRVEsbUJBQW1CLE9BQXlCO0FBQ2xELFlBQU0sTUFBTSxVQUFVLEtBQUs7QUFDM0IsWUFBTSxRQUFRLEtBQUssV0FBVyxJQUFJLEtBQUssV0FBVyxLQUFLO0FBQ3ZELFlBQU0sUUFBUSxVQUFVLFVBQVUsS0FBSztBQUN2QyxlQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixjQUFNLFFBQVEsY0FBQUEsUUFBTyxLQUFLLGFBQWEsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNyRCxjQUFNLFFBQVEsY0FBQUEsUUFBTyxLQUFLLGFBQWEsSUFBSSxVQUFVLFVBQVUsTUFBTSxHQUFHLElBQUksS0FBSztBQUNqRixjQUFNLFFBQ0osVUFBVSxVQUNOLElBQUksTUFBTSxJQUNSLFdBQ0EsV0FDRixVQUFVLFdBQ1IsVUFDQSxJQUFJLE1BQU0sSUFDUixXQUNBLElBQUksTUFBTSxJQUNSLFdBQ0EsSUFBSTtBQUNoQixhQUFLLFVBQVUsS0FBSztBQUFBLFVBQ2xCLEdBQUcsS0FBSyxhQUFhLGNBQUFBLFFBQU8sS0FBSyxhQUFhLEtBQUssRUFBRSxJQUFJLEtBQUs7QUFBQSxVQUM5RCxHQUFHLE9BQU8sY0FBQUEsUUFBTyxLQUFLLGFBQWEsS0FBSyxFQUFFLElBQUksS0FBSztBQUFBLFVBQ25ELElBQUksS0FBSyxJQUFJLEtBQUssSUFBSTtBQUFBLFVBQ3RCLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxRQUFRLEtBQUssS0FBSztBQUFBLFVBQ3hDLE1BQU0sY0FBQUEsUUFBTyxLQUFLLGFBQWEsS0FBSyxVQUFVLFVBQVUsTUFBTSxDQUFDLElBQUksS0FBSztBQUFBLFVBQ3hFO0FBQUEsVUFDQSxPQUFPO0FBQUEsVUFDUCxNQUFNO0FBQUEsVUFDTixTQUFTLGNBQUFBLFFBQU8sS0FBSyxhQUFhLEtBQUssSUFBSTtBQUFBLFVBQzNDLEtBQUssY0FBQUEsUUFBTyxLQUFLLGFBQWEsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUFBLFVBQzVDLE1BQU0sY0FBQUEsUUFBTyxLQUFLLGFBQWEsSUFBSSxDQUFDO0FBQUEsUUFDdEMsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGO0FBQUEsSUFFUSxnQkFBZ0IsSUFBa0I7QUFDeEMsWUFBTSxJQUFJLEtBQUs7QUFDZixRQUFFLE1BQU07QUFDUixlQUFTLElBQUksS0FBSyxVQUFVLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUNuRCxjQUFNLElBQUksS0FBSyxVQUFVLENBQUM7QUFDMUIsVUFBRSxRQUFRO0FBQ1YsWUFBSSxFQUFFLFFBQVEsRUFBRSxTQUFTO0FBQ3ZCLGVBQUssVUFBVSxPQUFPLEdBQUcsQ0FBQztBQUMxQjtBQUFBLFFBQ0Y7QUFDQSxVQUFFLE1BQU0sTUFBTSxLQUFLLFdBQVc7QUFDOUIsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFDZCxVQUFFLE9BQU8sRUFBRSxPQUFPO0FBQ2xCLGNBQU0sUUFBUSxJQUFJLEVBQUUsT0FBTyxFQUFFO0FBQzdCLFVBQUUsVUFBVSxFQUFFLE9BQU8sS0FBSztBQUMxQixVQUFFLFNBQVMsRUFBRSxJQUFJLEVBQUUsT0FBTyxLQUFLLEVBQUUsSUFBSSxFQUFFLE9BQU8sS0FBSyxFQUFFLE1BQU0sRUFBRSxPQUFPLEdBQUc7QUFBQSxNQUN6RTtBQUFBLElBQ0Y7QUFBQSxJQUVRLFVBQVUsSUFBWSxJQUFZLEdBQW1CO0FBQzNELFlBQU0sSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLENBQUM7QUFDcEMsWUFBTSxLQUFNLE1BQU0sS0FBTTtBQUN4QixZQUFNLEtBQU0sTUFBTSxJQUFLO0FBQ3ZCLFlBQU0sS0FBSyxLQUFLO0FBQ2hCLFlBQU0sS0FBTSxNQUFNLEtBQU07QUFDeEIsWUFBTSxLQUFNLE1BQU0sSUFBSztBQUN2QixZQUFNLEtBQUssS0FBSztBQUNoQixZQUFNLElBQUksS0FBSyxNQUFNLE1BQU0sS0FBSyxNQUFNLENBQUM7QUFDdkMsWUFBTSxJQUFJLEtBQUssTUFBTSxNQUFNLEtBQUssTUFBTSxDQUFDO0FBQ3ZDLFlBQU0sSUFBSSxLQUFLLE1BQU0sTUFBTSxLQUFLLE1BQU0sQ0FBQztBQUN2QyxhQUFRLEtBQUssS0FBTyxLQUFLLElBQUs7QUFBQSxJQUNoQztBQUFBLEVBQ0Y7OztBQ2xnQk8sTUFBTSxzQkFBTixNQUEwQjtBQUFBLElBQ3ZCO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBLFlBQVk7QUFBQSxJQUVwQixZQUFZLFFBQTJCLEtBQWlCO0FBQ3RELFdBQUssU0FBUztBQUNkLFlBQU0sTUFBTSxPQUFPLFdBQVcsSUFBSTtBQUNsQyxVQUFJLENBQUMsSUFBSyxPQUFNLElBQUksTUFBTSxnREFBZ0Q7QUFDMUUsV0FBSyxNQUFNO0FBQ1gsV0FBSyxNQUFNO0FBQUEsSUFDYjtBQUFBLElBRU8sU0FBZTtBQUNwQixZQUFNLE9BQU8sS0FBSyxPQUFPLHNCQUFzQjtBQUMvQyxVQUFJLEtBQUssU0FBUyxLQUFLLEtBQUssVUFBVSxFQUFHO0FBQ3pDLFlBQU0sTUFBTSxLQUFLLElBQUksT0FBTyxvQkFBb0IsR0FBRyxDQUFDO0FBQ3BELFlBQU0sVUFBVSxLQUFLLE1BQU0sS0FBSyxRQUFRLEdBQUc7QUFDM0MsWUFBTSxVQUFVLEtBQUssTUFBTSxLQUFLLFNBQVMsR0FBRztBQUM1QyxVQUFJLEtBQUssT0FBTyxVQUFVLFdBQVcsS0FBSyxPQUFPLFdBQVcsU0FBUztBQUNuRSxhQUFLLE9BQU8sUUFBUTtBQUNwQixhQUFLLE9BQU8sU0FBUztBQUFBLE1BQ3ZCO0FBQUEsSUFDRjtBQUFBLElBRU8sT0FBTyxJQUFrQjtBQUM5QixXQUFLLGFBQWE7QUFDbEIsV0FBSyxPQUFPO0FBQ1osWUFBTSxNQUFNLEtBQUs7QUFDakIsWUFBTSxNQUFNLEtBQUssSUFBSSxPQUFPLG9CQUFvQixHQUFHLENBQUM7QUFDcEQsWUFBTSxJQUFJLEtBQUssT0FBTyxRQUFRO0FBQzlCLFlBQU0sSUFBSSxLQUFLLE9BQU8sU0FBUztBQUMvQixVQUFJLElBQUksTUFBTSxJQUFJLEdBQUk7QUFFdEIsVUFBSSxLQUFLO0FBQ1QsVUFBSSxNQUFNLEtBQUssR0FBRztBQUdsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxTQUFTLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFFdkIsWUFBTSxPQUFPO0FBQ2IsWUFBTSxPQUFPO0FBQ2IsWUFBTSxPQUFPO0FBQ2IsWUFBTSxPQUFPO0FBQ2IsWUFBTSxRQUFRLEtBQUssSUFBSSxJQUFJLElBQUksT0FBTyxJQUFJO0FBQzFDLFlBQU0sUUFBUSxLQUFLLElBQUksSUFBSSxJQUFJLE9BQU8sSUFBSTtBQUUxQyxZQUFNLE1BQU0sVUFBVSxLQUFLLElBQUksVUFBVTtBQUN6QyxZQUFNLE9BQU8sSUFBSTtBQUNqQixZQUFNLFlBQVksSUFBSTtBQUV0QixZQUFNLE1BQU0sQ0FBQyxXQUFtQixPQUFRLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxHQUFHLE1BQU0sQ0FBQyxJQUFJLE9BQVE7QUFDdEYsWUFBTSxNQUFNLENBQUMsV0FBbUIsT0FBTyxRQUFTLEtBQUssSUFBSSxXQUFXLEtBQUssSUFBSSxHQUFHLE1BQU0sQ0FBQyxJQUFJLFlBQWE7QUFHeEcsWUFBTSxjQUFjLElBQUksSUFBSSxjQUFjO0FBQzFDLFlBQU0sY0FBYyxJQUFJLHFCQUFxQixNQUFNLEdBQUcsYUFBYSxDQUFDO0FBQ3BFLGtCQUFZLGFBQWEsR0FBRywwQkFBMEI7QUFDdEQsa0JBQVksYUFBYSxHQUFHLDBCQUEwQjtBQUN0RCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxTQUFTLE1BQU0sTUFBTSxLQUFLLElBQUksR0FBRyxjQUFjLElBQUksR0FBRyxLQUFLO0FBRy9ELFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsWUFBTSxTQUFTO0FBQ2YsWUFBTSxTQUFTO0FBQ2YsZUFBUyxJQUFJLEdBQUcsS0FBSyxRQUFRLEtBQUs7QUFDaEMsY0FBTSxJQUFJLE9BQVEsUUFBUSxJQUFLO0FBQy9CLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxNQUFNLENBQUM7QUFDbEIsWUFBSSxPQUFPLE9BQU8sT0FBTyxDQUFDO0FBQzFCLFlBQUksT0FBTztBQUVYLGNBQU0sTUFBTSxLQUFLLE1BQU0sYUFBYSxJQUFJLElBQUksT0FBTztBQUNuRCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxPQUFPO0FBQ1gsWUFBSSxZQUFZO0FBQ2hCLFlBQUksZUFBZTtBQUNuQixZQUFJLFNBQVMsR0FBRyxHQUFHLElBQUksT0FBTyxHQUFHLENBQUM7QUFBQSxNQUNwQztBQUVBLGVBQVMsSUFBSSxHQUFHLEtBQUssUUFBUSxLQUFLO0FBQ2hDLGNBQU0sSUFBSSxPQUFRLFFBQVEsSUFBSztBQUMvQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sR0FBRyxJQUFJO0FBQ2xCLFlBQUksT0FBTyxHQUFHLE9BQU8sS0FBSztBQUMxQixZQUFJLE9BQU87QUFFWCxjQUFNLE1BQU8sT0FBTyxJQUFLO0FBQ3pCLGNBQU0sUUFBUSxRQUFRLElBQUksSUFBSSxRQUFRLENBQUMsSUFBSSxHQUFHLEtBQUssTUFBTSxHQUFHLENBQUM7QUFDN0QsWUFBSSxZQUFZO0FBQ2hCLFlBQUksT0FBTztBQUNYLFlBQUksWUFBWTtBQUNoQixZQUFJLGVBQWU7QUFDbkIsWUFBSSxTQUFTLEdBQUcsS0FBSyxLQUFLLEdBQUcsT0FBTyxRQUFRLENBQUM7QUFBQSxNQUMvQztBQUdBLFVBQUksS0FBSyxJQUFJLFNBQVMsYUFBYTtBQUNqQyxjQUFNLEtBQUssS0FBSyxJQUFJLG1CQUFtQjtBQUN2QyxjQUFNLE1BQU0sSUFBSSxHQUFHLGdCQUFnQjtBQUNuQyxjQUFNLFFBQVEsSUFBSSxHQUFHLGlCQUFpQjtBQUd0QyxZQUFJLEdBQUcsb0JBQW9CLFdBQVc7QUFDcEMsY0FBSSxLQUFLO0FBQ1QsY0FBSSxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDdEIsY0FBSSxjQUFjO0FBQ2xCLGNBQUksWUFBWTtBQUNoQixjQUFJLFVBQVU7QUFDZCxjQUFJLE9BQU8sTUFBTSxHQUFHO0FBQ3BCLGNBQUksT0FBTyxPQUFPLE9BQU8sR0FBRztBQUM1QixjQUFJLE9BQU87QUFDWCxjQUFJLFlBQVk7QUFDaEIsY0FBSSxPQUFPO0FBQ1gsY0FBSSxZQUFZO0FBQ2hCLGNBQUksZUFBZTtBQUNuQixjQUFJLFNBQVMsV0FBVyxHQUFHLGdCQUFnQixRQUFRLE9BQU8sUUFBUSxHQUFHLE1BQU0sQ0FBQztBQUM1RSxjQUFJLFFBQVE7QUFBQSxRQUNkO0FBR0EsWUFBSSxHQUFHLHFCQUFxQixXQUFXO0FBQ3JDLGNBQUksS0FBSztBQUNULGNBQUksWUFBWSxDQUFDLEdBQUcsQ0FBQyxDQUFDO0FBQ3RCLGNBQUksY0FBYztBQUNsQixjQUFJLFlBQVk7QUFDaEIsY0FBSSxVQUFVO0FBQ2QsY0FBSSxPQUFPLE1BQU0sS0FBSztBQUN0QixjQUFJLE9BQU8sT0FBTyxPQUFPLEtBQUs7QUFDOUIsY0FBSSxPQUFPO0FBQ1gsY0FBSSxZQUFZO0FBQ2hCLGNBQUksT0FBTztBQUNYLGNBQUksWUFBWTtBQUNoQixjQUFJLGVBQWU7QUFDbkIsY0FBSSxTQUFTLFFBQVEsR0FBRyxpQkFBaUIsUUFBUSxPQUFPLFFBQVEsR0FBRyxRQUFRLENBQUM7QUFDNUUsY0FBSSxRQUFRO0FBQUEsUUFDZDtBQUFBLE1BQ0Y7QUFHQSxVQUFJLEtBQUs7QUFDVCxVQUFJLFlBQVksQ0FBQyxHQUFHLENBQUMsQ0FBQztBQUN0QixVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFlBQU0sVUFBVSwyQkFBMkIsS0FBSyxLQUFLLElBQUksYUFBYTtBQUN0RSxZQUFNLFFBQVE7QUFDZCxlQUFTLElBQUksR0FBRyxLQUFLLE9BQU8sS0FBSztBQUMvQixjQUFNLElBQUssVUFBVSxJQUFLO0FBQzFCLGNBQU0sS0FBSyx1QkFBdUIsS0FBSyxHQUFHLEtBQUssSUFBSSxhQUFhO0FBQ2hFLGNBQU0sS0FBSyxJQUFJLENBQUM7QUFDaEIsY0FBTSxLQUFLLElBQUksRUFBRTtBQUNqQixZQUFJLE1BQU0sRUFBRyxLQUFJLE9BQU8sSUFBSSxFQUFFO0FBQUEsWUFDekIsS0FBSSxPQUFPLElBQUksRUFBRTtBQUFBLE1BQ3hCO0FBQ0EsVUFBSSxPQUFPO0FBQ1gsVUFBSSxRQUFRO0FBR1osVUFBSSxJQUFJLHFCQUFxQixRQUFRLElBQUksT0FBTyxVQUFVO0FBQ3hELGNBQU0sS0FBSyxJQUFJLElBQUksY0FBYztBQUNqQyxjQUFNLEtBQUssSUFBSSx1QkFBdUIsS0FBSyxJQUFJLGdCQUFnQixLQUFLLElBQUksYUFBYSxDQUFDO0FBQ3RGLFlBQUksS0FBSztBQUNULFlBQUksWUFBWSxDQUFDLEdBQUcsQ0FBQyxDQUFDO0FBQ3RCLFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLElBQUksSUFBSTtBQUNuQixZQUFJLE9BQU8sSUFBSSxPQUFPLEtBQUs7QUFDM0IsWUFBSSxPQUFPO0FBRVgsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksSUFBSSxJQUFJLElBQUksR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2pDLFlBQUksS0FBSztBQUVULFlBQUksT0FBTztBQUNYLFlBQUksWUFBWTtBQUNoQixZQUFJLGVBQWU7QUFDbkIsWUFBSSxTQUFTLFNBQVMsS0FBSyxJQUFJLE9BQU8sUUFBUSxJQUFJLEtBQUssQ0FBQyxHQUFHLEtBQUssSUFBSSxPQUFPLElBQUksS0FBSyxDQUFDLENBQUM7QUFDdEYsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUdBLFlBQU0sTUFBTSxLQUFLLElBQUk7QUFDckIsVUFBSSxJQUFJLFNBQVMsR0FBRztBQUNsQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxJQUFJLFFBQVEsS0FBSztBQUNuQyxnQkFBTSxJQUFJLElBQUksSUFBSSxDQUFDO0FBQ25CLGdCQUFNLElBQUksSUFBSSxDQUFDO0FBQ2YsY0FBSSxVQUFVO0FBQ2QsY0FBSSxPQUFPLElBQUksRUFBRSxTQUFTLEdBQUcsSUFBSSxFQUFFLFNBQVMsQ0FBQztBQUM3QyxjQUFJLE9BQU8sSUFBSSxFQUFFLFNBQVMsR0FBRyxJQUFJLEVBQUUsU0FBUyxDQUFDO0FBQzdDLGNBQUksRUFBRSxXQUFXO0FBQ2YsZ0JBQUksY0FBYztBQUNsQixnQkFBSSxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDdEIsZ0JBQUksWUFBWTtBQUFBLFVBQ2xCLE9BQU87QUFDTCxnQkFBSSxZQUFZLENBQUMsQ0FBQztBQUNsQixnQkFBSSxZQUFZO0FBQ2hCLGdCQUFJLGNBQ0YsRUFBRSxVQUFVLFlBQ1IsWUFDQSxFQUFFLFVBQVUsYUFDVixZQUNBLEVBQUUsVUFBVSxZQUNWLFlBQ0E7QUFBQSxVQUNaO0FBQ0EsY0FBSSxPQUFPO0FBQUEsUUFDYjtBQUNBLFlBQUksWUFBWSxDQUFDLENBQUM7QUFBQSxNQUNwQjtBQUdBLFVBQUksS0FBSyxJQUFJLG1CQUFtQixRQUFRLENBQUMsS0FBSyxJQUFJLFdBQVc7QUFDM0QsY0FBTSxLQUFLLElBQUksS0FBSyxJQUFJLGdCQUFnQjtBQUN4QyxjQUFNLFFBQVEsT0FBTztBQUNyQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLElBQUksS0FBSztBQUNwQixZQUFJLE9BQU8sS0FBSyxHQUFHLFFBQVEsQ0FBQztBQUM1QixZQUFJLE9BQU8sS0FBSyxHQUFHLFFBQVEsQ0FBQztBQUM1QixZQUFJLFVBQVU7QUFDZCxZQUFJLEtBQUs7QUFBQSxNQUNYO0FBR0EsWUFBTSxPQUFPLElBQUksS0FBSyxJQUFJLFNBQVM7QUFDbkMsWUFBTSxPQUFPLElBQUksS0FBSyxJQUFJLFNBQVM7QUFDbkMsVUFBSSxLQUFLLElBQUksV0FBVztBQUN0QixjQUFNLEtBQUssSUFBSSxLQUFLLElBQUksU0FBUztBQUNqQyxjQUFNLEtBQUssSUFBSSxLQUFLLElBQUksYUFBYTtBQUNyQyxZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxLQUFLLEdBQUcsS0FBSyxDQUFDO0FBQ3pCLFlBQUksT0FBTyxLQUFLLEdBQUcsS0FBSyxDQUFDO0FBQ3pCLFlBQUksT0FBTyxLQUFLLEdBQUcsS0FBSyxDQUFDO0FBQ3pCLFlBQUksT0FBTyxLQUFLLEdBQUcsS0FBSyxDQUFDO0FBQ3pCLFlBQUksT0FBTztBQUVYLFlBQUksWUFBWTtBQUNoQixZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVksS0FBSyxPQUFPLFFBQVEsT0FBTyxVQUFVO0FBQ3JELFlBQUksZUFBZTtBQUNuQixZQUFJLFNBQVMsU0FBUyxNQUFNLEtBQUssT0FBTyxRQUFRLE9BQU8sS0FBSyxJQUFJLEtBQUssSUFBSSxPQUFPLElBQUksS0FBSyxDQUFDLENBQUM7QUFBQSxNQUM3RixPQUFPO0FBQ0wsY0FBTSxRQUFRLElBQUksS0FBSyxJQUFJLEtBQUssWUFBWSxDQUFDLElBQUk7QUFDakQsY0FBTSxXQUNKLEtBQUssSUFBSSxVQUFVLFlBQ2YsWUFDQSxLQUFLLElBQUksVUFBVSxhQUNqQixZQUNBO0FBQ1IsWUFBSSxZQUFZO0FBQ2hCLFlBQUksY0FBYztBQUNsQixZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksTUFBTSxNQUFNLFFBQVEsR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzdDLFlBQUksS0FBSztBQUNULFlBQUksY0FBYztBQUNsQixZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksTUFBTSxNQUFNLEtBQUssR0FBRyxLQUFLLEtBQUssQ0FBQztBQUN2QyxZQUFJLEtBQUs7QUFDVCxZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksT0FBTztBQUFBLE1BQ2I7QUFHQSxVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksT0FBTyxNQUFNLElBQUk7QUFDckIsVUFBSSxPQUFPLE1BQU0sT0FBTyxLQUFLO0FBQzdCLFVBQUksT0FBTyxPQUFPLE9BQU8sT0FBTyxLQUFLO0FBQ3JDLFVBQUksT0FBTztBQUdYLFVBQUksWUFBWTtBQUNoQixVQUFJLE9BQU87QUFDWCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxlQUFlO0FBQ25CLFVBQUksU0FBUyxnQkFBZ0IsT0FBTyxHQUFHLENBQUM7QUFHeEMsVUFBSSxZQUFZO0FBQ2hCLFVBQUksT0FBTztBQUNYLFVBQUksWUFBWTtBQUNoQixVQUFJLGVBQWU7QUFDbkIsVUFBSSxTQUFTLE9BQU8sSUFBSSxnQkFBZ0IsUUFBUSxPQUFPLE9BQU8sQ0FBQztBQUUvRCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxPQUFPO0FBQ1gsVUFBSSxZQUFZO0FBQ2hCLFVBQUksZUFBZTtBQUNuQixVQUFJLFNBQVMsY0FBYyxPQUFPLE9BQU8sSUFBSSxDQUFDO0FBRzlDLFVBQUksY0FBYyxPQUFPLElBQUk7QUFDM0IsWUFBSSxZQUFZO0FBQ2hCLFlBQUksT0FBTztBQUNYLFlBQUksWUFBWTtBQUNoQixZQUFJLGVBQWU7QUFDbkIsWUFBSSxTQUFTLFlBQVksT0FBTyxlQUFlLEtBQUssT0FBTyxDQUFDO0FBQUEsTUFDOUQ7QUFFQSxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsRUFDRjs7O0FDclRPLE1BQU0sUUFBTixNQUFZO0FBQUEsSUFDVDtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUE7QUFBQSxJQUdBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUEsYUFBaUQsb0JBQUksSUFBSTtBQUFBLElBQ3pEO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUVBLGFBQXVCLENBQUM7QUFBQSxJQUN4QixnQkFBK0I7QUFBQSxJQUMvQixtQkFBbUI7QUFBQSxJQUUzQixZQUFZLEtBQWlCLE9BQWlCLGVBQTJCO0FBQ3ZFLFdBQUssTUFBTTtBQUNYLFdBQUssUUFBUTtBQUNiLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssUUFBUTtBQUNiLFdBQUssV0FBVztBQUNoQixXQUFLLGVBQWUsS0FBSyxJQUFJLFlBQVksQ0FBQztBQUFBLElBQzVDO0FBQUEsSUFFUSxFQUFFLElBQXlCO0FBQ2pDLFlBQU0sS0FBSyxTQUFTLGVBQWUsRUFBRTtBQUNyQyxVQUFJLENBQUMsR0FBSSxPQUFNLElBQUksTUFBTSx3QkFBd0IsRUFBRSxFQUFFO0FBQ3JELGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxVQUFnQjtBQUN0QixXQUFLLGVBQWUsS0FBSyxFQUFFLGVBQWU7QUFDMUMsV0FBSyxVQUFVLEtBQUssRUFBRSxVQUFVO0FBQ2hDLFdBQUssY0FBYyxLQUFLLEVBQUUsZUFBZTtBQUN6QyxXQUFLLG1CQUFtQixLQUFLLEVBQUUsb0JBQW9CO0FBQ25ELFdBQUssYUFBYSxLQUFLLEVBQUUsYUFBYTtBQUN0QyxXQUFLLFVBQVUsS0FBSyxFQUFFLFVBQVU7QUFDaEMsV0FBSyxXQUFXLEtBQUssRUFBRSxjQUFjO0FBQ3JDLFdBQUssY0FBYyxLQUFLLEVBQUUsY0FBYztBQUV4QyxZQUFNLFVBQVUsS0FBSyxFQUFFLGVBQWU7QUFDdEMsY0FBUSxZQUFZO0FBQ3BCLGlCQUFXLE1BQU0sZ0JBQWdCO0FBQy9CLGNBQU0sSUFBSSxVQUFVLEVBQUU7QUFDdEIsY0FBTSxNQUFNLFNBQVMsY0FBYyxRQUFRO0FBQzNDLFlBQUksT0FBTztBQUNYLFlBQUksWUFBWTtBQUNoQixZQUFJLFFBQVEsV0FBVztBQUN2QixZQUFJLFlBQVk7QUFBQSxrREFDNEIsRUFBRSxTQUFTO0FBQUE7QUFBQSxtQ0FFMUIsRUFBRSxTQUFTO0FBQUEsa0NBQ1osRUFBRSxjQUFjO0FBQUE7QUFBQTtBQUc1QyxZQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsZUFBSyxjQUFjO0FBQ25CLGVBQUssSUFBSSxlQUFlLEVBQUU7QUFBQSxRQUM1QixDQUFDO0FBQ0QsZ0JBQVEsWUFBWSxHQUFHO0FBQ3ZCLGFBQUssV0FBVyxJQUFJLElBQUksR0FBRztBQUFBLE1BQzdCO0FBRUEsV0FBSyxlQUFlLEtBQUssRUFBRSxrQkFBa0I7QUFDN0MsV0FBSyxpQkFBaUIsS0FBSyxFQUFFLGVBQWU7QUFDNUMsV0FBSyxpQkFBaUIsS0FBSyxFQUFFLGVBQWU7QUFDNUMsV0FBSyxrQkFBa0IsS0FBSyxFQUFFLGdCQUFnQjtBQUM5QyxXQUFLLGdCQUFnQixLQUFLLEVBQUUsY0FBYztBQUUxQyxXQUFLLGFBQWEsS0FBSyxFQUFFLGFBQWE7QUFDdEMsV0FBSyxVQUFVLEtBQUssRUFBRSxVQUFVO0FBQ2hDLFdBQUssV0FBVyxLQUFLLEVBQUUsV0FBVztBQUNsQyxXQUFLLFVBQVUsS0FBSyxFQUFFLFVBQVU7QUFDaEMsV0FBSyxhQUFhLEtBQUssRUFBRSxhQUFhO0FBQ3RDLFdBQUssV0FBVyxLQUFLLEVBQUUsV0FBVztBQUNsQyxXQUFLLGNBQWMsS0FBSyxFQUFFLGNBQWM7QUFDeEMsV0FBSyxhQUFhLEtBQUssRUFBRSxhQUFhO0FBRXRDLFdBQUssa0JBQWtCLEtBQUssRUFBRSxlQUFlO0FBQzdDLFdBQUssaUJBQWlCLEtBQUssRUFBRSxpQkFBaUI7QUFDOUMsV0FBSyxrQkFBa0IsS0FBSyxFQUFFLGdCQUFnQjtBQUM5QyxXQUFLLG1CQUFtQixLQUFLLEVBQUUsaUJBQWlCO0FBQ2hELFdBQUssbUJBQW1CLEtBQUssRUFBRSxpQkFBaUI7QUFDaEQsV0FBSyxhQUFhLEtBQUssRUFBRSxhQUFhO0FBQ3RDLFdBQUsscUJBQXFCLEtBQUssRUFBRSxrQkFBa0I7QUFFbkQsV0FBSyxpQkFBaUIsS0FBSyxFQUFFLGlCQUFpQjtBQUM5QyxXQUFLLGtCQUFrQixLQUFLLEVBQUUsZ0JBQWdCO0FBQzlDLFdBQUssaUJBQWlCLEtBQUssRUFBRSxlQUFlO0FBRTVDLFdBQUssYUFBYSxLQUFLLEVBQUUsYUFBYTtBQUN0QyxXQUFLLGVBQWUsS0FBSyxFQUFFLGFBQWE7QUFDeEMsV0FBSyxpQkFBaUIsS0FBSyxFQUFFLGVBQWU7QUFDNUMsV0FBSyxjQUFjLEtBQUssRUFBRSxZQUFZO0FBQ3RDLFdBQUssaUJBQWlCLEtBQUssRUFBRSxlQUFlO0FBRTVDLFdBQUssZ0JBQWdCLEtBQUssRUFBRSxnQkFBZ0I7QUFDNUMsV0FBSyxpQkFBaUIsS0FBSyxFQUFFLGVBQWU7QUFHNUMsV0FBSyxnQkFBZ0IsWUFBWTtBQUNqQyxpQkFBVyxNQUFNLFlBQVk7QUFDM0IsY0FBTSxNQUFNLFNBQVMsY0FBYyxRQUFRO0FBQzNDLFlBQUksT0FBTztBQUNYLFlBQUksWUFBWTtBQUNoQixZQUFJLFFBQVEsWUFBWSxHQUFHO0FBQzNCLFlBQUksY0FBYyxHQUFHO0FBQ3JCLFlBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxlQUFLLGNBQWM7QUFDbkIsZUFBSyxJQUFJLGdCQUFnQixHQUFHLEVBQUU7QUFBQSxRQUNoQyxDQUFDO0FBQ0QsYUFBSyxnQkFBZ0IsWUFBWSxHQUFHO0FBQUEsTUFDdEM7QUFBQSxJQUNGO0FBQUEsSUFFUSxhQUFtQjtBQUV6QixXQUFLLEVBQUUsZUFBZSxFQUFFLGlCQUFpQixTQUFTLE1BQU07QUFDdEQsYUFBSyxjQUFjO0FBQ25CLGFBQUssSUFBSSxTQUFTLEtBQUs7QUFBQSxNQUN6QixDQUFDO0FBQ0QsV0FBSyxFQUFFLGdCQUFnQixFQUFFLGlCQUFpQixTQUFTLE1BQU07QUFDdkQsYUFBSyxjQUFjO0FBQ25CLGFBQUssSUFBSSxTQUFTLElBQUk7QUFBQSxNQUN4QixDQUFDO0FBR0QsV0FBSyxZQUFZLGlCQUFpQixTQUFTLE1BQU07QUFDL0MsYUFBSyxjQUFjO0FBQ25CLGFBQUssSUFBSSxRQUFRLE1BQU07QUFBQSxNQUN6QixDQUFDO0FBQ0QsV0FBSyxpQkFBaUIsaUJBQWlCLFNBQVMsTUFBTTtBQUNwRCxhQUFLLGNBQWM7QUFDbkIsYUFBSyxJQUFJLFFBQVEsV0FBVztBQUFBLE1BQzlCLENBQUM7QUFHRCxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTTtBQUMzQyxhQUFLLGNBQWM7QUFDbkIsY0FBTSxRQUFRLEtBQUssTUFBTSxXQUFXO0FBQ3BDLGFBQUssSUFBSSxRQUFRO0FBQ2pCLGFBQUssUUFBUSxjQUFjLFFBQVEsZUFBZTtBQUFBLE1BQ3BELENBQUM7QUFDRCxXQUFLLFNBQVMsaUJBQWlCLFNBQVMsTUFBTTtBQUM1QyxhQUFLLGNBQWM7QUFDbkIsYUFBSyxhQUFhO0FBQUEsTUFDcEIsQ0FBQztBQUNELFdBQUssWUFBWSxpQkFBaUIsU0FBUyxNQUFNO0FBQy9DLGFBQUssY0FBYztBQUNuQixhQUFLLElBQUksZUFBZTtBQUFBLE1BQzFCLENBQUM7QUFHRCxZQUFNLFlBQVksQ0FBQyxNQUFhO0FBQzlCLFVBQUUsZUFBZTtBQUNqQixhQUFLLGNBQWM7QUFDbkIsYUFBSyxJQUFJLFdBQVcsSUFBSTtBQUFBLE1BQzFCO0FBQ0EsWUFBTSxXQUFXLE1BQU07QUFDckIsYUFBSyxJQUFJLFdBQVcsS0FBSztBQUFBLE1BQzNCO0FBQ0EsV0FBSyxRQUFRLGlCQUFpQixlQUFlLFNBQVM7QUFDdEQsYUFBTyxpQkFBaUIsYUFBYSxRQUFRO0FBQzdDLGFBQU8saUJBQWlCLGlCQUFpQixRQUFRO0FBR2pELFdBQUssUUFBUSxpQkFBaUIsU0FBUyxNQUFNO0FBQzNDLGFBQUssY0FBYztBQUNuQixhQUFLLElBQUksWUFBWSxJQUFJO0FBQUEsTUFDM0IsQ0FBQztBQUNELFdBQUssU0FBUyxpQkFBaUIsU0FBUyxNQUFNO0FBQzVDLGFBQUssY0FBYztBQUNuQixhQUFLLElBQUksWUFBWSxLQUFLO0FBQUEsTUFDNUIsQ0FBQztBQUdELFdBQUssV0FBVyxpQkFBaUIsZUFBZSxNQUFNO0FBQ3BELGFBQUssY0FBYztBQUNuQixhQUFLLG1CQUFtQjtBQUFBLE1BQzFCLENBQUM7QUFDRCxXQUFLLFdBQVcsaUJBQWlCLFNBQVMsTUFBTTtBQUM5QyxhQUFLLGNBQWM7QUFDbkIsY0FBTSxJQUFJLFdBQVcsS0FBSyxXQUFXLEtBQUssSUFBSTtBQUM5QyxhQUFLLElBQUksZ0JBQWdCLENBQUM7QUFBQSxNQUM1QixDQUFDO0FBQ0QsYUFBTyxpQkFBaUIsYUFBYSxNQUFNO0FBQ3pDLGFBQUssbUJBQW1CO0FBQUEsTUFDMUIsQ0FBQztBQUdELFdBQUssV0FBVyxpQkFBaUIsU0FBUyxNQUFNO0FBQzlDLGFBQUssY0FBYztBQUNuQixhQUFLLElBQUksWUFBWTtBQUFBLE1BQ3ZCLENBQUM7QUFDRCxXQUFLLFNBQVMsaUJBQWlCLFNBQVMsTUFBTTtBQUM1QyxhQUFLLGNBQWM7QUFDbkIsYUFBSyxJQUFJLFlBQVk7QUFBQSxNQUN2QixDQUFDO0FBR0QsV0FBSyxZQUFZLGlCQUFpQixTQUFTLE1BQU07QUFDL0MsYUFBSyxjQUFjO0FBQ25CLGFBQUssSUFBSSxxQkFBcUI7QUFBQSxNQUNoQyxDQUFDO0FBQ0QsV0FBSyxXQUFXLGlCQUFpQixTQUFTLE1BQU07QUFDOUMsYUFBSyxjQUFjO0FBQ25CLGFBQUssSUFBSSxzQkFBc0I7QUFBQSxNQUNqQyxDQUFDO0FBR0QsV0FBSyxXQUFXLGlCQUFpQixTQUFTLE1BQU07QUFDOUMsYUFBSyxjQUFjO0FBQ25CLGFBQUssSUFBSSwwQkFBMEI7QUFBQSxNQUNyQyxDQUFDO0FBR0QsV0FBSyxFQUFFLG1CQUFtQixFQUFFLGlCQUFpQixTQUFTLE1BQU07QUFDMUQsYUFBSyxjQUFjO0FBQ25CLGFBQUssSUFBSSxhQUFhO0FBQUEsTUFDeEIsQ0FBQztBQUdELFdBQUssRUFBRSxpQkFBaUIsRUFBRSxpQkFBaUIsU0FBUyxNQUFNO0FBQ3hELGFBQUssY0FBYztBQUNuQixhQUFLLE1BQU0sS0FBSyxPQUFPO0FBQ3ZCLGFBQUssZ0JBQWdCO0FBQUEsTUFDdkIsQ0FBQztBQUdELFdBQUssRUFBRSxvQkFBb0IsRUFBRSxpQkFBaUIsU0FBUyxNQUFNO0FBQzNELGFBQUssY0FBYztBQUNuQixhQUFLLE1BQU0sS0FBSyxPQUFPO0FBQ3ZCLGFBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUFBLE1BQzNDLENBQUM7QUFHRCxhQUFPLGlCQUFpQixXQUFXLENBQUMsTUFBTTtBQUN4QyxZQUFJLEtBQUssSUFBSSxXQUFXLFVBQVc7QUFDbkMsWUFBSSxFQUFFLFNBQVMsV0FBVyxFQUFFLFNBQVMsYUFBYSxFQUFFLFNBQVMsUUFBUTtBQUNuRSxjQUFJLENBQUMsS0FBSyxpQkFBaUIsS0FBSyxjQUFjLFVBQVUsU0FBUyxRQUFRLEdBQUc7QUFDMUUsY0FBRSxlQUFlO0FBQ2pCLGlCQUFLLGNBQWM7QUFDbkIsaUJBQUssSUFBSSxXQUFXLElBQUk7QUFBQSxVQUMxQjtBQUFBLFFBQ0YsV0FBVyxFQUFFLFNBQVMsZUFBZSxFQUFFLFNBQVMsUUFBUTtBQUN0RCxZQUFFLGVBQWU7QUFDakIsZUFBSyxjQUFjO0FBQ25CLGVBQUssSUFBSSxZQUFZO0FBQUEsUUFDdkIsV0FBVyxFQUFFLFNBQVMsUUFBUTtBQUM1QixlQUFLLGNBQWM7QUFDbkIsZUFBSyxJQUFJLFlBQVk7QUFBQSxRQUN2QixXQUFXLEVBQUUsU0FBUyxVQUFVO0FBQzlCLGNBQUksS0FBSyxjQUFlLE1BQUssZ0JBQWdCO0FBQzdDLGVBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUFBLFFBQzNDO0FBQUEsTUFDRixDQUFDO0FBQ0QsYUFBTyxpQkFBaUIsU0FBUyxDQUFDLE1BQU07QUFDdEMsWUFBSSxFQUFFLFNBQVMsV0FBVyxFQUFFLFNBQVMsYUFBYSxFQUFFLFNBQVMsUUFBUTtBQUNuRSxlQUFLLElBQUksV0FBVyxLQUFLO0FBQUEsUUFDM0I7QUFBQSxNQUNGLENBQUM7QUFHRCxXQUFLLElBQUksR0FBRyxTQUFTLENBQUMsU0FBUyxLQUFLLGVBQWUsSUFBSSxDQUFDO0FBQ3hELFdBQUssSUFBSSxHQUFHLFNBQVMsQ0FBQyxZQUFZLEtBQUssYUFBYSxPQUFPLENBQUM7QUFDNUQsV0FBSyxJQUFJLEdBQUcsb0JBQW9CLENBQUMsUUFBUSxLQUFLLHNCQUFzQixHQUFHLENBQUM7QUFBQSxJQUMxRTtBQUFBLElBRVEsZUFBZSxNQUF5QjtBQUU5QyxVQUFJLEtBQUssV0FBVyxTQUFTO0FBQzNCLGFBQUssYUFBYSxVQUFVLE9BQU8sUUFBUTtBQUMzQyxhQUFLLFFBQVEsVUFBVSxJQUFJLFFBQVE7QUFDbkM7QUFBQSxNQUNGO0FBQ0EsV0FBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQ3hDLFdBQUssUUFBUSxVQUFVLE9BQU8sUUFBUTtBQUd0QyxXQUFLLFlBQVksVUFBVSxPQUFPLFVBQVUsS0FBSyxTQUFTLE1BQU07QUFDaEUsV0FBSyxpQkFBaUIsVUFBVSxPQUFPLFVBQVUsS0FBSyxTQUFTLFdBQVc7QUFDMUUsV0FBSyxnQkFBZ0IsVUFBVSxPQUFPLFVBQVUsS0FBSyxTQUFTLE1BQU07QUFDcEUsV0FBSyxlQUFlLFVBQVUsT0FBTyxVQUFVLEtBQUssU0FBUyxXQUFXO0FBR3hFLFdBQUssV0FBVyxjQUFjLFNBQVMsS0FBSyxLQUFLLFdBQU0sS0FBSyxvQkFBb0IsTUFBTSxJQUFJLFdBQVcsTUFBTTtBQUczRyxpQkFBVyxDQUFDLElBQUksR0FBRyxLQUFLLEtBQUssWUFBWTtBQUN2QyxZQUFJLFVBQVUsT0FBTyxVQUFVLE9BQU8sS0FBSyxVQUFVO0FBQUEsTUFDdkQ7QUFFQSxZQUFNLE1BQU0sVUFBVSxLQUFLLFVBQVU7QUFDckMsV0FBSyxhQUFhLGNBQWMsR0FBRyxJQUFJLElBQUksV0FBTSxJQUFJLE9BQU87QUFHNUQsV0FBSyxlQUFlLGNBQWMsR0FBRyxLQUFLLFVBQVUsUUFBUSxDQUFDLENBQUM7QUFDOUQsV0FBSyxlQUFlLGNBQWMsR0FBRyxLQUFLLFVBQVUsUUFBUSxLQUFLLFlBQVksS0FBSyxJQUFJLENBQUMsQ0FBQztBQUN4RixXQUFLLGdCQUFnQixjQUFjLEdBQUcsS0FBSyxpQkFBaUIsUUFBUSxDQUFDLENBQUM7QUFFdEUsWUFBTSxZQUNKLEtBQUssVUFBVSxjQUNYLGNBQ0EsS0FBSyxVQUFVLGFBQ2IsY0FDQSxLQUFLLFVBQVUsWUFDYixZQUNBLEtBQUssVUFBVSxhQUNiLGFBQ0E7QUFDWixXQUFLLGNBQWMsY0FBYztBQUNqQyxXQUFLLGNBQWMsUUFBUSxRQUFRLEtBQUs7QUFHeEMsVUFBSSxDQUFDLEtBQUssa0JBQWtCO0FBQzFCLGNBQU0sVUFBVSwyQkFBMkIsS0FBSyxLQUFLLGFBQWE7QUFDbEUsY0FBTSxNQUFNLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxHQUFJLEtBQUssWUFBWSxLQUFLLElBQUksTUFBTSxPQUFPLElBQUssR0FBRyxDQUFDO0FBQ3ZGLGFBQUssV0FBVyxRQUFRLElBQUksUUFBUSxDQUFDO0FBQUEsTUFDdkM7QUFHQSxZQUFNLGlCQUFpQixLQUFLLGFBQWEsS0FBSztBQUM5QyxXQUFLLFFBQVEsV0FBVztBQUN4QixXQUFLLFFBQVEsV0FBVztBQUN4QixXQUFLLFNBQVMsV0FBVztBQUN6QixXQUFLLFdBQVcsV0FBVztBQUMzQixXQUFLLFdBQVcsV0FBVyxrQkFBa0IsS0FBSyxhQUFhLEtBQUssbUJBQW1CO0FBQ3ZGLFdBQUssWUFBWSxXQUFXO0FBQzVCLFdBQUssV0FBVyxXQUFXO0FBQzNCLFdBQUssUUFBUSxVQUFVLE9BQU8sV0FBVyxLQUFLLFNBQVM7QUFDdkQsV0FBSyxTQUFTLFVBQVUsT0FBTyxtQkFBbUIsS0FBSyxTQUFTO0FBR2hFLFVBQUksS0FBSyxrQkFBa0IsS0FBSyxTQUFTLFVBQVUsS0FBSyxvQkFBb0IsZUFBZSxRQUFRO0FBQ2pHLGNBQU0sT0FBTyxlQUFlLEtBQUssaUJBQWlCO0FBQ2xELGFBQUssZUFBZSxVQUFVLE9BQU8sUUFBUTtBQUM3QyxhQUFLLGdCQUFnQixjQUFjLEtBQUs7QUFDeEMsYUFBSyxlQUFlLGNBQWMsS0FBSztBQUFBLE1BQ3pDLE9BQU87QUFDTCxhQUFLLGVBQWUsVUFBVSxJQUFJLFFBQVE7QUFBQSxNQUM1QztBQUdBLFVBQUksS0FBSyxTQUFTLGFBQWE7QUFDN0IsY0FBTSxLQUFLLEtBQUssSUFBSSxtQkFBbUI7QUFDdkMsY0FBTSxPQUFPLEtBQUssZ0JBQWdCLGlCQUFvQyxTQUFTO0FBQy9FLGFBQUssUUFBUSxDQUFDLE1BQU07QUFDbEIsZ0JBQU0sTUFBTSxFQUFFLFFBQVEsYUFBYTtBQUNuQyxZQUFFLFVBQVUsT0FBTyxVQUFVLFFBQVEsR0FBRyxFQUFFO0FBQzFDLFlBQUUsVUFBVSxPQUFPLFFBQVEsS0FBSyxvQkFBb0IsU0FBUyxHQUFHLENBQUM7QUFBQSxRQUNuRSxDQUFDO0FBQ0QsYUFBSyxpQkFBaUIsY0FBYyxHQUFHO0FBQ3ZDLGNBQU0sWUFBWTtBQUFBLFVBQ2hCLFNBQVMsR0FBRyxnQkFBZ0I7QUFBQSxVQUM1Qix5QkFBb0IsR0FBRyxvQkFBb0I7QUFBQSxVQUMzQyxXQUFXLEdBQUcsV0FBVztBQUFBLFFBQzNCO0FBQ0EsWUFBSSxHQUFHLGVBQWdCLFdBQVUsS0FBSyxrQkFBYSxHQUFHLGNBQWMsV0FBUTtBQUM1RSxZQUFJLEdBQUcsU0FBVSxXQUFVLEtBQUssZ0JBQVcsR0FBRyxRQUFRLE9BQUk7QUFDMUQsWUFBSSxHQUFHLHVCQUF3QixXQUFVLEtBQUsscUJBQXFCO0FBQ25FLGFBQUssaUJBQWlCLFlBQVksVUFBVSxJQUFJLENBQUMsTUFBTSwyQkFBMkIsQ0FBQyxTQUFTLEVBQUUsS0FBSyxFQUFFO0FBQ3JHLGFBQUssV0FBVyxXQUFXLEtBQUs7QUFDaEMsYUFBSyxXQUFXLGNBQWMsS0FBSyxnQkFDL0Isb0JBQ0EsUUFBUSxJQUFJLFVBQVUsWUFBWSxDQUFDO0FBRXZDLFlBQUksQ0FBQyxLQUFLLHFCQUFxQjtBQUM3QixlQUFLLG1CQUFtQixVQUFVLElBQUksUUFBUTtBQUFBLFFBQ2hEO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLHNCQUFzQixLQUFnQztBQUM1RCxXQUFLLG1CQUFtQixVQUFVLE9BQU8sUUFBUTtBQUNqRCxXQUFLLG1CQUFtQixVQUFVLE9BQU8sUUFBUSxJQUFJLE1BQU07QUFDM0QsV0FBSyxtQkFBbUIsVUFBVSxPQUFPLFFBQVEsQ0FBQyxJQUFJLE1BQU07QUFDNUQsWUFBTSxXQUFXLElBQUksUUFBUSxJQUFJLENBQUMsTUFBTSxPQUFPLENBQUMsT0FBTyxFQUFFLEtBQUssRUFBRTtBQUNoRSxXQUFLLG1CQUFtQixZQUFZO0FBQUEsOEJBQ1YsSUFBSSxRQUFRLG9CQUFvQixJQUFJLHFCQUFxQixRQUFRLENBQUMsQ0FBQztBQUFBLDZCQUNwRSxRQUFRO0FBQUE7QUFBQSxJQUVuQztBQUFBLElBRVEsYUFBYSxTQUF1QjtBQUMxQyxVQUFJLENBQUMsY0FBYyxPQUFPLEVBQUc7QUFDN0IsVUFBSSxLQUFLLGtCQUFrQixXQUFXLEtBQUssV0FBVyxTQUFTLE9BQU8sRUFBRztBQUN6RSxXQUFLLFdBQVcsS0FBSyxPQUFPO0FBQzVCLFVBQUksQ0FBQyxLQUFLLGVBQWU7QUFDdkIsYUFBSyxjQUFjO0FBQUEsTUFDckI7QUFBQSxJQUNGO0FBQUEsSUFFUSxnQkFBc0I7QUFDNUIsWUFBTSxTQUFTLEtBQUssV0FBVyxNQUFNO0FBQ3JDLFVBQUksQ0FBQyxRQUFRO0FBQ1gsYUFBSyxnQkFBZ0I7QUFDckIsYUFBSyxXQUFXLFVBQVUsSUFBSSxRQUFRO0FBQ3RDLGFBQUssSUFBSSxTQUFTO0FBQ2xCO0FBQUEsTUFDRjtBQUNBLFlBQU0sUUFBUSxjQUFjLE1BQU07QUFDbEMsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxJQUFJLFlBQVk7QUFDckIsV0FBSyxJQUFJLFNBQVM7QUFDbEIsV0FBSyxhQUFhLGNBQWMsTUFBTTtBQUN0QyxXQUFLLGFBQWEsTUFBTSxRQUFRLE1BQU07QUFDdEMsV0FBSyxlQUFlLGNBQWMsTUFBTTtBQUN4QyxXQUFLLFlBQVksY0FBYyxNQUFNO0FBQ3JDLFdBQUssZUFBZSxjQUFjLE1BQU07QUFDeEMsV0FBSyxXQUFXLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDM0M7QUFBQSxJQUVRLGtCQUF3QjtBQUM5QixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGNBQWM7QUFBQSxJQUNyQjtBQUFBLElBRVEsZUFBcUI7QUFDM0IsWUFBTSxXQUFXLEtBQUssSUFBSTtBQUMxQixXQUFLLGVBQWUsWUFBWSxZQUFZLElBQUksQ0FBQyxPQUFPO0FBQ3RELGNBQU0sSUFBSSxjQUFjLEVBQUU7QUFDMUIsY0FBTSxRQUFRLFNBQVMsSUFBSSxFQUFFLElBQUksNENBQTRDO0FBQzdFLGVBQU87QUFBQTtBQUFBO0FBQUEsZ0RBR21DLEVBQUUsS0FBSyxLQUFLLEVBQUUsSUFBSTtBQUFBLGNBQ3BELEtBQUs7QUFBQTtBQUFBLCtCQUVZLEVBQUUsZUFBZTtBQUFBLG1FQUNtQixFQUFFLGdCQUFnQjtBQUFBO0FBQUE7QUFBQSxNQUdqRixDQUFDLEVBQUUsS0FBSyxFQUFFO0FBQ1YsV0FBSyxjQUFjLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDOUM7QUFBQSxFQUNGOzs7QVYxZEEsaUJBQWUsT0FBc0I7QUFDbkMsUUFBSTtBQUNGLFlBQU0sU0FBUyxNQUFNO0FBQUEsSUFDdkIsUUFBUTtBQUFBLElBRVI7QUFFQSxVQUFNLE1BQU0sSUFBSSxXQUFXO0FBQzNCLFVBQU0sUUFBUSxJQUFJLFNBQVM7QUFDM0IsVUFBTSxXQUFXLElBQUksU0FBUztBQUM5QixhQUFTLFFBQVEsR0FBRztBQUVwQixVQUFNLGNBQWMsTUFBTTtBQUN4QixZQUFNLGVBQWU7QUFBQSxJQUN2QjtBQUVBLFFBQUksR0FBRyxPQUFPLENBQUMsS0FBSyxTQUFTO0FBQzNCLFlBQU0sS0FBSyxLQUFLLElBQUk7QUFBQSxJQUN0QixDQUFDO0FBRUQsVUFBTSxjQUFjLFNBQVMsZUFBZSxzQkFBc0I7QUFDbEUsVUFBTSxVQUFVLElBQUksb0JBQW9CLGFBQWEsR0FBRztBQUN4RCxRQUFJLE1BQU0sS0FBSyxPQUFPLFdBQVc7QUFFakMsVUFBTSxZQUFZLFNBQVMsZUFBZSxhQUFhO0FBQ3ZELFFBQUksQ0FBQyxVQUFXLE9BQU0sSUFBSSxNQUFNLHNCQUFzQjtBQUV0RCxVQUFNLGFBQWEsSUFBSSxlQUFBQyxRQUFPLEtBQUs7QUFBQSxNQUNqQyxNQUFNLGVBQUFBLFFBQU87QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLE9BQU8sT0FBTztBQUFBLE1BQ2QsUUFBUSxPQUFPO0FBQUEsTUFDZixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLFlBQVksZUFBQUEsUUFBTyxNQUFNO0FBQUEsTUFDM0I7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLFdBQVc7QUFBQSxRQUNYLGNBQWM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsT0FBTyxDQUFDLFFBQVE7QUFBQSxJQUNsQixDQUFDO0FBR0QsZUFBVyxPQUFPLEtBQUssU0FBUyxNQUFNO0FBQ3BDLFlBQU0sU0FBUyxXQUFXO0FBQzFCLFVBQUksUUFBUTtBQUNWLGVBQU8sTUFBTSxjQUFjO0FBQzNCLGVBQU8saUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDakQsWUFBRSxlQUFlO0FBQ2pCLGNBQUksU0FBUztBQUFBLFFBQ2YsQ0FBQztBQUNELGVBQU8saUJBQWlCLHdCQUF3QixNQUFNO0FBQ3BELGNBQUksU0FBUztBQUFBLFFBQ2YsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGLENBQUM7QUFHRCxRQUFJLFVBQVU7QUFDZCxRQUFJLFVBQVU7QUFDZCxRQUFJLFVBQVU7QUFFZCxVQUFNLGNBQWMsTUFBTTtBQUN4QixVQUFJLElBQUksV0FBVyxhQUFhLENBQUMsVUFBVSxZQUFhO0FBQ3hELFlBQU0sT0FBTyxVQUFVLFlBQVk7QUFDbkMsWUFBTSxLQUFLLE9BQU8sQ0FBQztBQUNuQixVQUFJLENBQUMsR0FBSTtBQUNULFlBQU0sV0FBVyxHQUFHLFFBQVEsQ0FBQyxHQUFHLFlBQVksR0FBRyxRQUFRLENBQUMsR0FBRyxTQUFTLEtBQUs7QUFDekUsWUFBTSxXQUFXLEdBQUcsUUFBUSxDQUFDLEdBQUcsV0FBVztBQUMzQyxZQUFNLFdBQVcsR0FBRyxRQUFRLENBQUMsR0FBRyxXQUFXO0FBRTNDLFVBQUksWUFBWSxDQUFDLFNBQVM7QUFDeEIsb0JBQVk7QUFDWixZQUFJLFdBQVcsSUFBSTtBQUFBLE1BQ3JCLFdBQVcsQ0FBQyxZQUFZLFNBQVM7QUFDL0IsWUFBSSxXQUFXLEtBQUs7QUFBQSxNQUN0QjtBQUNBLFVBQUksWUFBWSxDQUFDLFNBQVM7QUFDeEIsb0JBQVk7QUFDWixZQUFJLFlBQVk7QUFBQSxNQUNsQjtBQUNBLFVBQUksWUFBWSxDQUFDLFNBQVM7QUFDeEIsb0JBQVk7QUFDWixZQUFJLFlBQVk7QUFBQSxNQUNsQjtBQUNBLGdCQUFVO0FBQ1YsZ0JBQVU7QUFDVixnQkFBVTtBQUFBLElBQ1o7QUFHQSxRQUFJLFdBQVcsWUFBWSxJQUFJO0FBQy9CLFVBQU0sT0FBTyxDQUFDLFFBQWdCO0FBQzVCLFlBQU0sS0FBSyxLQUFLLEtBQUssTUFBTSxZQUFZLEtBQU0sSUFBSTtBQUNqRCxpQkFBVztBQUNYLGtCQUFZO0FBQ1osVUFBSSxLQUFLLEVBQUU7QUFDWCxjQUFRLE9BQU8sRUFBRTtBQUNqQiw0QkFBc0IsSUFBSTtBQUFBLElBQzVCO0FBQ0EsMEJBQXNCLElBQUk7QUFHMUIsVUFBTSxTQUFxQjtBQUFBLE1BQ3pCLElBQUksUUFBUTtBQUNWLGVBQU87QUFBQSxVQUNMLFFBQVEsSUFBSTtBQUFBLFVBQ1osT0FBTyxJQUFJO0FBQUEsVUFDWCxPQUFPLElBQUksWUFBWSxJQUFJO0FBQUEsVUFDM0IsUUFBUTtBQUFBLFlBQ04sVUFBVSxJQUFJO0FBQUEsWUFDZCxXQUFXLE9BQU8sSUFBSSxVQUFVLFFBQVEsQ0FBQyxDQUFDO0FBQUEsWUFDMUMsV0FBVyxPQUFPLElBQUksVUFBVSxRQUFRLENBQUMsQ0FBQztBQUFBLFlBQzFDLE9BQU8sSUFBSTtBQUFBLFlBQ1gsV0FBVyxJQUFJO0FBQUEsWUFDZixNQUFNLElBQUk7QUFBQSxVQUNaO0FBQUEsVUFDQSxxQkFBcUIsSUFBSSxvQkFBb0I7QUFBQSxVQUM3QyxnQkFBZ0IsSUFBSTtBQUFBLFVBQ3BCLGNBQWMsSUFBSTtBQUFBLFFBQ3BCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixjQUFJLEtBQUssRUFBRTtBQUFBLFFBQ2I7QUFDQSxnQkFBUSxPQUFPLEVBQUU7QUFBQSxNQUNuQjtBQUFBLE1BQ0EsUUFBUTtBQUNOLFlBQUksU0FBUztBQUFBLE1BQ2Y7QUFBQSxNQUNBLFNBQVM7QUFDUCxZQUFJLFNBQVM7QUFBQSxNQUNmO0FBQUEsTUFDQSxXQUFXO0FBQ1QsWUFBSSxTQUFTLEtBQUs7QUFBQSxNQUNwQjtBQUFBLE1BQ0EsZUFBZSxJQUFnQjtBQUM3QixZQUFJLGVBQWUsRUFBRTtBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxXQUFXLFNBQWtCO0FBQzNCLFlBQUksV0FBVyxPQUFPO0FBQUEsTUFDeEI7QUFBQSxNQUNBLGNBQWM7QUFDWixZQUFJLFlBQVk7QUFBQSxNQUNsQjtBQUFBLE1BQ0EsY0FBYztBQUNaLFlBQUksWUFBWTtBQUFBLE1BQ2xCO0FBQUEsTUFDQSxlQUFlLElBQVk7QUFDekIsWUFBSSxnQkFBZ0IsRUFBRTtBQUFBLE1BQ3hCO0FBQUEsTUFDQSxtQkFBbUI7QUFDakIsWUFBSSwwQkFBMEI7QUFBQSxNQUNoQztBQUFBLElBQ0Y7QUFFQSxXQUFPLE9BQU87QUFBQSxFQUNoQjtBQUVBLE9BQUs7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJ0IiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
