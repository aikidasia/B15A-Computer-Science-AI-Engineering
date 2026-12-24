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

  // ../tmp/pf-build-phaser-shim-dJeHNK/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-dJeHNK/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/SwitchyardScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/catalog.ts
  var ERAS = {
    relay: {
      id: "relay",
      name: "Era I: Electromagnetic Relays",
      shortName: "Relays (1940s)",
      years: "1937\u20131946",
      speedLabel: "~15 Hz",
      accentHex: "#f59e0b",
      tagline: "Room-sized computers built from clicking brass & copper switches."
    },
    tube: {
      id: "tube",
      name: "Era II: Vacuum Tubes",
      shortName: "Vacuum Tubes (1950s)",
      years: "1946\u20131958",
      speedLabel: "~25 kHz",
      accentHex: "#fb7185",
      tagline: "Glowing glass triodes switch 1,600\xD7 faster\u2014but run scorching hot!"
    },
    transistor: {
      id: "transistor",
      name: "Era III: Solid-State Transistors",
      shortName: "Transistors (1960s+)",
      years: "1958\u2013Modern",
      speedLabel: "150+ MHz",
      accentHex: "#38bdf8",
      tagline: "Microscopic silicon switches leap millions of times faster on tiny chips."
    }
  };
  var COMPONENT_CATALOG = {
    input: {
      kind: "input",
      name: "Signal Input",
      shortName: "INPUT",
      era: "all",
      width: 1,
      height: 1,
      powerW: 0,
      heatC: 0,
      speedHz: 0,
      spriteKey: "logic_ic",
      accentColor: 3718648,
      accentHex: "#38bdf8",
      summary: "Sends a 1 (ON) or 0 (OFF) electrical signal into your circuit. Click to toggle manually!",
      vocabKey: "binary",
      pins: [
        { id: "out", label: "OUT", dir: "out", rx: 0.96, ry: 0.5, tooltip: "Signal output pin (1 = ON, 0 = OFF)." }
      ]
    },
    vcc: {
      kind: "vcc",
      name: "Power Rail (+5V)",
      shortName: "VCC +5V",
      era: "all",
      width: 1,
      height: 1,
      powerW: 0,
      heatC: 0,
      speedHz: 0,
      spriteKey: "logic_ic",
      accentColor: 16436245,
      accentHex: "#facc15",
      summary: "Constant ON (+5V) electrical power supply for switches and inverters.",
      vocabKey: "power_budget",
      pins: [
        { id: "out", label: "+5V", dir: "out", rx: 0.96, ry: 0.5, tooltip: "Always-ON electrical power source." }
      ]
    },
    output: {
      kind: "output",
      name: "Output Lamp",
      shortName: "OUTPUT",
      era: "all",
      width: 1,
      height: 1,
      powerW: 0,
      heatC: 0,
      speedHz: 0,
      spriteKey: "logic_ic",
      accentColor: 3462041,
      accentHex: "#34d399",
      summary: "Target lamp that checks if your circuit matches the level Truth Table.",
      vocabKey: "truth_table",
      pins: [
        { id: "in", label: "IN", dir: "in", rx: 0.04, ry: 0.5, tooltip: "Connect your final circuit signal here." }
      ]
    },
    relay: {
      kind: "relay",
      name: "Electromagnetic Relay",
      shortName: "Relay",
      era: "relay",
      width: 2,
      height: 2,
      powerW: 18,
      heatC: 12,
      speedHz: 15,
      spriteKey: "relay",
      accentColor: 16096779,
      accentHex: "#f59e0b",
      summary: "Mechanical switch! When COIL is ON, a magnet pulls the lever shut so IN flows to OUT (IN AND COIL).",
      vocabKey: "relay",
      pins: [
        { id: "coil", label: "COIL", dir: "in", rx: 0.05, ry: 0.28, tooltip: "Control wire: powers the electromagnet to close the switch." },
        { id: "in", label: "IN", dir: "in", rx: 0.05, ry: 0.72, tooltip: "Supply wire: signal or power waiting to pass through." },
        { id: "out", label: "OUT", dir: "out", rx: 0.95, ry: 0.5, tooltip: "Output: ON when BOTH COIL and IN are ON." }
      ]
    },
    relay_nc: {
      kind: "relay_nc",
      name: "Inverter Relay (NC)",
      shortName: "Relay NOT",
      era: "relay",
      width: 2,
      height: 2,
      powerW: 18,
      heatC: 12,
      speedHz: 15,
      spriteKey: "relay",
      accentColor: 16347926,
      accentHex: "#f97316",
      summary: "Normally-Closed relay! Passes IN to OUT when COIL is OFF, and breaks the circuit when COIL is ON (NOT logic).",
      vocabKey: "logic_gate",
      pins: [
        { id: "coil", label: "COIL", dir: "in", rx: 0.05, ry: 0.28, tooltip: "Control wire: turning COIL ON opens (turns OFF) the switch." },
        { id: "in", label: "IN", dir: "in", rx: 0.05, ry: 0.72, tooltip: "Supply wire (often +5V) waiting to flow through." },
        { id: "out", label: "OUT", dir: "out", rx: 0.95, ry: 0.5, tooltip: "Output: ON when IN is ON and COIL is OFF." }
      ]
    },
    tube: {
      kind: "tube",
      name: "Vacuum Tube Triode",
      shortName: "Triode",
      era: "tube",
      width: 2,
      height: 1,
      powerW: 12,
      heatC: 32,
      speedHz: 25e3,
      spriteKey: "vacuum_tube",
      accentColor: 16478597,
      accentHex: "#fb7185",
      summary: "No moving parts! Electrons jump through glass at 25 kHz when GRID is ON, sending PLATE to OUT. Runs very hot!",
      vocabKey: "vacuum_tube",
      pins: [
        { id: "grid", label: "GRID", dir: "in", rx: 0.05, ry: 0.26, tooltip: "Control grid: lets electrons pass when ON." },
        { id: "plate", label: "PLATE", dir: "in", rx: 0.05, ry: 0.74, tooltip: "Signal/power supply entering the tube." },
        { id: "out", label: "OUT", dir: "out", rx: 0.95, ry: 0.5, tooltip: "Output: ON when BOTH GRID and PLATE are ON." }
      ]
    },
    tube_nc: {
      kind: "tube_nc",
      name: "Inverter Triode",
      shortName: "Triode NOT",
      era: "tube",
      width: 2,
      height: 1,
      powerW: 12,
      heatC: 32,
      speedHz: 25e3,
      spriteKey: "vacuum_tube",
      accentColor: 16007006,
      accentHex: "#f43f5e",
      summary: "Inverting vacuum tube! Passes PLATE to OUT when GRID is OFF. Blocks flow when GRID is ON.",
      vocabKey: "vacuum_tube",
      pins: [
        { id: "grid", label: "GRID", dir: "in", rx: 0.05, ry: 0.26, tooltip: "Control grid: turning GRID ON blocks the output." },
        { id: "plate", label: "PLATE", dir: "in", rx: 0.05, ry: 0.74, tooltip: "Signal or +5V supply." },
        { id: "out", label: "OUT", dir: "out", rx: 0.95, ry: 0.5, tooltip: "Output: ON when PLATE is ON and GRID is OFF." }
      ]
    },
    transistor: {
      kind: "transistor",
      name: "Silicon Transistor",
      shortName: "Transistor",
      era: "transistor",
      width: 1,
      height: 1,
      powerW: 1,
      heatC: 3,
      speedHz: 15e7,
      spriteKey: "transistor",
      accentColor: 3718648,
      accentHex: "#38bdf8",
      summary: "Solid-state silicon switch! Tiny 1\xD71 footprint, 150 MHz speed. When Base (B) is ON, Collector (C) flows to Emitter (E).",
      vocabKey: "transistor",
      pins: [
        { id: "b", label: "B", dir: "in", rx: 0.06, ry: 0.26, tooltip: "Base (Control): turns the transistor switch ON or OFF." },
        { id: "c", label: "C", dir: "in", rx: 0.06, ry: 0.74, tooltip: "Collector (Supply): incoming power or data signal." },
        { id: "e", label: "E", dir: "out", rx: 0.94, ry: 0.5, tooltip: "Emitter (Out): ON when both Base (B) and Collector (C) are ON." }
      ]
    },
    transistor_nc: {
      kind: "transistor_nc",
      name: "Inverter Transistor",
      shortName: "NOT Gate",
      era: "transistor",
      width: 1,
      height: 1,
      powerW: 1,
      heatC: 3,
      speedHz: 15e7,
      spriteKey: "transistor",
      accentColor: 10980346,
      accentHex: "#a78bfa",
      summary: "Solid-state NOT switch! Outputs Collector (C) to Emitter (E) only when Base (B) is OFF.",
      vocabKey: "bce",
      pins: [
        { id: "b", label: "B", dir: "in", rx: 0.06, ry: 0.26, tooltip: "Base (Control): turning B ON switches Emitter OFF." },
        { id: "c", label: "C", dir: "in", rx: 0.06, ry: 0.74, tooltip: "Collector (Supply): wire +5V or a signal here." },
        { id: "e", label: "E", dir: "out", rx: 0.94, ry: 0.5, tooltip: "Emitter (Out): ON when C is ON and B is OFF." }
      ]
    },
    logic_and: {
      kind: "logic_and",
      name: "AND Microchip",
      shortName: "AND IC",
      era: "transistor",
      width: 1,
      height: 1,
      powerW: 2,
      heatC: 4,
      speedHz: 18e7,
      spriteKey: "logic_ic",
      accentColor: 2282478,
      accentHex: "#22d3ee",
      summary: "Integrated circuit built from tiny transistors. Outputs ON only when BOTH A and B are ON.",
      vocabKey: "logic_gate",
      pins: [
        { id: "a", label: "A", dir: "in", rx: 0.06, ry: 0.26, tooltip: "Logic input A." },
        { id: "b", label: "B", dir: "in", rx: 0.06, ry: 0.74, tooltip: "Logic input B." },
        { id: "out", label: "OUT", dir: "out", rx: 0.94, ry: 0.5, tooltip: "ON only if A AND B are ON." }
      ]
    },
    logic_or: {
      kind: "logic_or",
      name: "OR Microchip",
      shortName: "OR IC",
      era: "transistor",
      width: 1,
      height: 1,
      powerW: 2,
      heatC: 4,
      speedHz: 18e7,
      spriteKey: "logic_ic",
      accentColor: 3003583,
      accentHex: "#2dd4bf",
      summary: "Integrated circuit OR gate. Outputs ON whenever A OR B (or both) are ON.",
      vocabKey: "logic_gate",
      pins: [
        { id: "a", label: "A", dir: "in", rx: 0.06, ry: 0.26, tooltip: "Logic input A." },
        { id: "b", label: "B", dir: "in", rx: 0.06, ry: 0.74, tooltip: "Logic input B." },
        { id: "out", label: "OUT", dir: "out", rx: 0.94, ry: 0.5, tooltip: "ON if A OR B is ON." }
      ]
    },
    logic_mux: {
      kind: "logic_mux",
      name: "2:1 Multiplexer",
      shortName: "MUX 2:1",
      era: "transistor",
      width: 1,
      height: 2,
      powerW: 3,
      heatC: 8,
      speedHz: 2e8,
      spriteKey: "logic_ic",
      accentColor: 8490232,
      accentHex: "#818cf8",
      summary: "Digital railroad switch! When SEL=0 it forwards D0; when SEL=1 it forwards D1.",
      vocabKey: "multiplexer",
      pins: [
        { id: "d0", label: "D0", dir: "in", rx: 0.06, ry: 0.22, tooltip: "Data channel 0 (chosen when SEL is 0)." },
        { id: "d1", label: "D1", dir: "in", rx: 0.06, ry: 0.5, tooltip: "Data channel 1 (chosen when SEL is 1)." },
        { id: "sel", label: "SEL", dir: "in", rx: 0.06, ry: 0.78, tooltip: "Selector pin: 0 picks D0, 1 picks D1." },
        { id: "out", label: "OUT", dir: "out", rx: 0.94, ry: 0.5, tooltip: "Selected data output." }
      ]
    },
    logic_dff: {
      kind: "logic_dff",
      name: "D Flip-Flop Memory",
      shortName: "Flip-Flop",
      era: "transistor",
      width: 1,
      height: 2,
      powerW: 4,
      heatC: 14,
      speedHz: 22e7,
      spriteKey: "logic_ic",
      accentColor: 12616956,
      accentHex: "#c084fc",
      summary: "1-bit memory cell! When CLK is ON, it saves DATA (D) into memory and holds it on Q even after CLK turns OFF.",
      vocabKey: "flip_flop",
      pins: [
        { id: "d", label: "D", dir: "in", rx: 0.06, ry: 0.3, tooltip: "Data input to store in memory." },
        { id: "clk", label: "CLK", dir: "in", rx: 0.06, ry: 0.7, tooltip: "Clock enable: when ON, latches D into Q." },
        { id: "q", label: "Q", dir: "out", rx: 0.94, ry: 0.5, tooltip: "Stored memory bit output." }
      ]
    },
    radiator: {
      kind: "radiator",
      name: "Thermal Radiator",
      shortName: "Radiator",
      era: "all",
      width: 1,
      height: 1,
      powerW: 0,
      heatC: 0,
      coolingC: 22,
      coolingRadius: 2.6,
      speedHz: 0,
      spriteKey: "radiator",
      accentColor: 440020,
      accentHex: "#06b6d4",
      summary: "Aluminum cooling fins! Absorbs up to 22\xB0C of heat from nearby hot components within 2 tiles. Uses 0 W power.",
      vocabKey: "thermal_radiator",
      pins: []
    },
    noise_filter: {
      kind: "noise_filter",
      name: "Noise Filter",
      shortName: "Filter",
      era: "all",
      width: 1,
      height: 1,
      powerW: 2,
      heatC: 2,
      speedHz: 0,
      spriteKey: "noise_filter",
      accentColor: 1096065,
      accentHex: "#10b981",
      summary: "Capacitor & choke module! Scrubs jagged electrical static/noise off a signal line so outputs stay clean.",
      vocabKey: "electrical_noise",
      pins: [
        { id: "in", label: "IN", dir: "in", rx: 0.06, ry: 0.5, tooltip: "Connect a noisy signal wire here." },
        { id: "out", label: "CLEAN", dir: "out", rx: 0.94, ry: 0.5, tooltip: "Clean, static-free signal output." }
      ]
    }
  };
  var VOCABULARY = [
    {
      key: "binary",
      term: "Binary Signal (0 and 1)",
      era: "All Eras",
      simpleDef: "Computers think using electricity that is either OFF (0) or ON (1). Every photo, video, and game is built from millions of 0s and 1s.",
      example: "Just like a bedroom light switch: OFF = 0, ON = 1."
    },
    {
      key: "relay",
      term: "Electromagnetic Relay",
      era: "Era I (1940s)",
      simpleDef: "An electrically controlled mechanical switch. Sending electricity into a copper coil creates a magnet that physically pulls a metal lever shut.",
      example: "Early room-sized computers like the Harvard Mark I clicked loudly like thousands of knitting needles\u2014at only ~15 switches per second!"
    },
    {
      key: "vacuum_tube",
      term: "Vacuum Tube (Triode)",
      era: "Era II (1950s)",
      simpleDef: "A sealed glass bulb with no air inside. A glowing hot filament shoots electrons to a metal plate, controlled by a middle mesh called a Grid\u2014no moving mechanical parts!",
      example: "Vacuum tubes switched thousands of times per second (kHz), but glowed like light bulbs and burned out from heat."
    },
    {
      key: "transistor",
      term: "Solid-State Transistor",
      era: "Era III (1960s\u2013Today)",
      simpleDef: "A microscopic electronic switch carved out of solid silicon\u2014no moving parts and no hot glass bulb. Billions fit on a single smartphone chip!",
      example: "Transistors shrank computers from giant rooms down to the pocket in your jeans while leaping to millions and billions of switches per second."
    },
    {
      key: "bce",
      term: "Base, Collector & Emitter (B / C / E)",
      era: "Era III",
      simpleDef: "The three pins of a classic transistor. Base (B) is the tiny control signal, Collector (C) is the incoming power/signal, and Emitter (E) is where the switched signal exits.",
      example: "Think of a garden hose valve: Collector is the water pipe, Base is the handle you turn, and Emitter is the nozzle."
    },
    {
      key: "logic_gate",
      term: "Logic Gates (AND, OR, NOT)",
      era: "All Eras",
      simpleDef: "Simple decision-making circuits built from switches. AND needs both inputs ON; OR needs either input ON; NOT flips ON to OFF and OFF to ON.",
      example: "A microwave uses an AND gate: start button pressed AND door closed = turn on heat."
    },
    {
      key: "truth_table",
      term: "Truth Table",
      era: "All Eras",
      simpleDef: "A checklist showing every possible combination of 0 and 1 inputs and what output the circuit must produce for each row.",
      example: "Engineers run every row of a truth table to prove a chip has zero bugs before manufacturing it."
    },
    {
      key: "thermal_radiator",
      term: "Thermal Radiator (Heatsink)",
      era: "Era II & III",
      simpleDef: "Finned metal plates that pull dangerous heat away from hot electronics and release it into the air so components do not melt or slow down.",
      example: "Gaming PCs and consoles use aluminum heatsinks and fans to stay cool under heavy loads."
    },
    {
      key: "electrical_noise",
      term: "Electrical Noise & Filters",
      era: "Era II & III",
      simpleDef: "Unwanted static interference on a wire that can accidentally flip a 0 into a 1. A Noise Filter uses capacitors to smooth the signal back to clean.",
      example: "Like static on a car radio when driving under power lines\u2014filters keep Wi-Fi and computer cables crystal clear."
    },
    {
      key: "multiplexer",
      term: "Multiplexer (MUX)",
      era: "Era III",
      simpleDef: "A digital selector switch that chooses which of several input wires gets sent to the output based on a Select (SEL) control pin.",
      example: "Like the HDMI input selector on a TV choosing between a game console and a streaming box."
    },
    {
      key: "flip_flop",
      term: "Flip-Flop (Memory Cell)",
      era: "Era III",
      simpleDef: "A circuit that remembers a single 0 or 1 bit! When its Clock (CLK) ticks ON, it saves the Data input and holds that value even after inputs change.",
      example: "Your computer RAM and CPU registers are built from millions of tiny flip-flops storing data."
    },
    {
      key: "power_budget",
      term: "Power, Heat & Speed (Hz / kHz / MHz)",
      era: "All Eras",
      simpleDef: "Hertz (Hz) counts switches per second: 1 kHz = 1,000/sec; 1 MHz = 1,000,000/sec. Overclocking pushes speed higher at the cost of extra heat and power!",
      example: "Real chip designers balance battery life (Watts), temperature (\xB0C), chip size (Area), and clock speed (MHz/GHz)."
    }
  ];
  var CONCEPT_POPUPS = {
    intro_relay: {
      id: "intro_relay",
      era: "relay",
      badge: "ERA I \u2022 1940s",
      title: "Welcome to the Electromagnetic Switchyard!",
      body: "Before microchips existed, early computers filled entire rooms with clicking Electromagnetic Relays. When you send power to a relay's COIL, an electromagnet snaps a brass lever shut so electricity flows from IN to OUT.",
      realWorld: "Real-World Connection: The 1944 Harvard Mark I used over 3,500 mechanical relays and weighed 5 tons\u2014switching at just 15 times per second (15 Hz)!",
      keyTerms: ["relay", "binary"]
    },
    intro_truth_table: {
      id: "intro_truth_table",
      era: "relay",
      badge: "LOGIC & BUDGETS",
      title: "Truth Tables & Engineering Budgets",
      body: "Every circuit must pass all rows of its Truth Table\u2014the exact output required for every 0/1 input combo. Watch your top meters: keep Board Area, Power (Watts), and Heat (\xB0C) within budget!",
      realWorld: "Real-World Connection: A single switch with Signal A on IN and Signal B on COIL naturally creates an AND gate\u2014output turns ON only when BOTH A and B are ON.",
      keyTerms: ["truth_table", "logic_gate"]
    },
    intro_inverter: {
      id: "intro_inverter",
      era: "relay",
      badge: "NEW COMPONENT",
      title: "Flipping Signals with NOT Logic",
      body: "Sometimes a computer needs to turn an output ON when a sensor is OFF! The Normally-Closed Inverter Relay (Relay NOT) stays closed when COIL is 0, and opens when COIL is 1. Wire +5V into IN and your signal into COIL!",
      realWorld: "Real-World Connection: Safety alarms use NOT logic\u2014if a security wire is cut (0), the alarm immediately turns ON (1).",
      keyTerms: ["logic_gate", "binary"]
    },
    intro_tubes: {
      id: "intro_tubes",
      era: "tube",
      badge: "ERA II \u2022 1950s",
      title: "Vacuum Tubes & Thermal Management!",
      body: "Goodbye clunky mechanical levers! Vacuum Tube Triodes shoot electrons through glass with ZERO moving parts, boosting speed over 1,600\xD7 to 25 kHz! The catch? They glow scorching hot. Place Thermal Radiators nearby to pull heat away before your board overheats!",
      realWorld: "Real-World Connection: The 1946 ENIAC used 18,000 vacuum tubes and needed massive air-conditioning fans to keep from burning out!",
      keyTerms: ["vacuum_tube", "thermal_radiator"]
    },
    intro_noise: {
      id: "intro_noise",
      era: "tube",
      badge: "HAZARD DETECTED",
      title: "Electrical Noise & Signal Filters",
      body: "Notice the jagged amber static icon on Input A? That line carries Electrical Noise! If noisy current reaches an Output Lamp, the reading glitches. Route noisy lines through a Noise Filter capacitor module first to scrub them clean!",
      realWorld: "Real-World Connection: Every motherboard and smartphone uses tiny decoupling capacitors to filter out radio and power-line interference.",
      keyTerms: ["electrical_noise", "thermal_radiator"]
    },
    intro_transistors: {
      id: "intro_transistors",
      era: "transistor",
      badge: "ERA III \u2022 SOLID-STATE SILICON",
      title: "The Transistor Revolution (Base, Collector, Emitter)!",
      body: "Welcome to solid-state silicon! Transistors shrink switches down to a tiny 1\xD71 tile, cut heat and power by 90%, and leap to 150 MHz\u2014ten million times faster than relays! Wire Base (B) to control whether Collector (C) flows to Emitter (E).",
      realWorld: "Real-World Connection: Invented at Bell Labs and shrunk onto silicon chips, transistors made laptops, smartphones, and spacecraft computers possible.",
      keyTerms: ["transistor", "bce"]
    },
    intro_mux: {
      id: "intro_mux",
      era: "transistor",
      badge: "NEW SILICON IC",
      title: "Data Routing with Multiplexers (MUX)",
      body: "With transistors so tiny, engineers pack entire logic circuits into single silicon microchips! A 2:1 Multiplexer (MUX) acts like a digital railroad switch: when SEL=0 it outputs D0; when SEL=1 it outputs D1.",
      realWorld: "Real-World Connection: Modern CPUs use thousands of multiplexers to steer data between memory, math units, and graphics displays.",
      keyTerms: ["multiplexer", "electrical_noise"]
    },
    intro_flipflop_overclock: {
      id: "intro_flipflop_overclock",
      era: "transistor",
      badge: "FINAL CHALLENGE \u2022 MEMORY & OVERCLOCK",
      title: "Flip-Flop Memory & Overclocking!",
      body: "A D Flip-Flop remembers 1 bit of data: when CLK is ON, it latches D onto Q and holds it! You also unlocked the OVERCLOCK (2\xD7) switch\u2014toggle it ON to double speed to 300+ MHz, but add Thermal Radiators to tame the +60% heat spike!",
      realWorld: "Real-World Connection: Overclocking pushes a CPU past its factory clock speed for extra performance\u2014just like competitive PC builders do with liquid cooling.",
      keyTerms: ["flip_flop", "power_budget"]
    }
  };
  function formatSpeedHz(hz) {
    if (hz <= 0) return "0 Hz";
    if (hz >= 1e9) return `${(hz / 1e9).toFixed(2)} GHz`;
    if (hz >= 1e6) return `${Math.round(hz / 1e6)} MHz`;
    if (hz >= 1e3) return `${Math.round(hz / 1e3)} kHz`;
    return `${Math.round(hz)} Hz`;
  }

  // src/data/levels.ts
  var LEVELS = [
    {
      id: 1,
      title: "First Click",
      era: "relay",
      yearLabel: "1941 \u2022 Relay Bay",
      subtitle: "Interactive Tutorial \u2014 Wire Your First Electromagnetic Switch",
      objective: "Build a controlled switch: Lamp Y turns ON when Switch A is ON (Y = A).",
      realWorldNote: "Early relay computers used an electromagnet coil to physically click a metal switch closed.",
      gridCols: 7,
      gridRows: 5,
      maxArea: 6,
      maxPowerW: 30,
      maxHeatC: 30,
      allowedComponents: ["relay"],
      fixedTerminals: [
        { id: "in_a", kind: "input", label: "SW A", gx: 0, gy: 1 },
        { id: "vcc_1", kind: "vcc", label: "+5V", gx: 0, gy: 3 },
        { id: "out_y", kind: "output", label: "LAMP Y", gx: 6, gy: 2 }
      ],
      truthTable: [
        { inputs: { in_a: false }, expected: { out_y: false } },
        { inputs: { in_a: true }, expected: { out_y: true } }
      ],
      conceptIds: [],
      parArea: 4,
      tutorialSteps: [
        {
          id: "select_relay",
          title: "Step 1 of 6: Pick a Relay",
          instruction: "Click the Electromagnetic Relay in the bottom component tray.",
          highlightTool: "relay"
        },
        {
          id: "place_relay",
          title: "Step 2 of 6: Place on the Board",
          instruction: "Click the glowing cyan blueprint box in the center of the board to mount the Relay.",
          highlightTile: { gx: 2, gy: 1, w: 2, h: 2 }
        },
        {
          id: "wire_coil",
          title: "Step 3 of 6: Wire Control (COIL)",
          instruction: "Click SW A's OUT pin, then click the Relay's COIL pin to control the electromagnet.",
          highlightWire: { fromId: "in_a", fromPin: "out", toId: "__first_relay__", toPin: "coil" }
        },
        {
          id: "wire_in",
          title: "Step 4 of 6: Wire Power (+5V)",
          instruction: "Click +5V's pin, then click the Relay's IN pin to supply electrical power.",
          highlightWire: { fromId: "vcc_1", fromPin: "out", toId: "__first_relay__", toPin: "in" }
        },
        {
          id: "wire_out",
          title: "Step 5 of 6: Wire Output (LAMP Y)",
          instruction: "Click the Relay's OUT pin, then click LAMP Y's IN pin to complete the circuit.",
          highlightWire: { fromId: "__first_relay__", fromPin: "out", toId: "out_y", toPin: "in" }
        },
        {
          id: "run_test",
          title: "Step 6 of 6: Run the Simulation!",
          instruction: "Click RUN TEST to verify every row of the Truth Table and hear your relay click!",
          highlightTool: "run"
        }
      ]
    },
    {
      id: 2,
      title: "Dual Safety Interlock",
      era: "relay",
      yearLabel: "1943 \u2022 Relay Bay",
      subtitle: "Build an AND Logic Gate with an Electromagnetic Relay",
      objective: "Output Y must turn ON only when BOTH Input A AND Input B are ON (Y = A AND B).",
      realWorldNote: "Wiring one signal to COIL and the other to IN turns a single switch into a real AND logic gate!",
      gridCols: 7,
      gridRows: 5,
      maxArea: 6,
      maxPowerW: 25,
      maxHeatC: 25,
      allowedComponents: ["relay"],
      fixedTerminals: [
        { id: "in_a", kind: "input", label: "IN A", gx: 0, gy: 1 },
        { id: "in_b", kind: "input", label: "IN B", gx: 0, gy: 3 },
        { id: "out_y", kind: "output", label: "OUT Y", gx: 6, gy: 2 }
      ],
      truthTable: [
        { inputs: { in_a: false, in_b: false }, expected: { out_y: false } },
        { inputs: { in_a: false, in_b: true }, expected: { out_y: false } },
        { inputs: { in_a: true, in_b: false }, expected: { out_y: false } },
        { inputs: { in_a: true, in_b: true }, expected: { out_y: true } }
      ],
      conceptIds: ["intro_truth_table"],
      parArea: 4
    },
    {
      id: 3,
      title: "Inverter Alarm",
      era: "relay",
      yearLabel: "1945 \u2022 Relay Bay",
      subtitle: "Flip a Binary Signal Using a Normally-Closed Relay",
      objective: "Alarm Y must turn ON when Sensor A is OFF, and turn OFF when Sensor A is ON (Y = NOT A).",
      realWorldNote: "Inverter (NOT) gates are the foundation of fail-safe alarms and binary subtraction.",
      gridCols: 7,
      gridRows: 5,
      maxArea: 6,
      maxPowerW: 25,
      maxHeatC: 25,
      allowedComponents: ["relay", "relay_nc"],
      fixedTerminals: [
        { id: "in_a", kind: "input", label: "SENS A", gx: 0, gy: 1 },
        { id: "vcc_1", kind: "vcc", label: "+5V", gx: 0, gy: 3 },
        { id: "out_y", kind: "output", label: "ALARM Y", gx: 6, gy: 2 }
      ],
      truthTable: [
        { inputs: { in_a: false }, expected: { out_y: true } },
        { inputs: { in_a: true }, expected: { out_y: false } }
      ],
      conceptIds: ["intro_inverter"],
      parArea: 4
    },
    {
      id: 4,
      title: "Glass Triode Upgrade",
      era: "tube",
      yearLabel: "1949 \u2022 Mainframe Rack",
      subtitle: "Build an OR Gate at 25 kHz & Cool Your Vacuum Tubes",
      objective: "Output Y turns ON if Input A OR Input B (or both) are ON (Y = A OR B). Keep Heat <= 45\xB0C!",
      realWorldNote: "Tip: You can connect two output wires into LAMP Y (Wired-OR), and place a Thermal Radiator next to hot tubes!",
      gridCols: 8,
      gridRows: 5,
      maxArea: 7,
      maxPowerW: 30,
      maxHeatC: 45,
      allowedComponents: ["tube", "tube_nc", "radiator"],
      fixedTerminals: [
        { id: "in_a", kind: "input", label: "IN A", gx: 0, gy: 1 },
        { id: "in_b", kind: "input", label: "IN B", gx: 0, gy: 3 },
        { id: "vcc_1", kind: "vcc", label: "+5V", gx: 0, gy: 2 },
        { id: "out_y", kind: "output", label: "OUT Y", gx: 7, gy: 2 }
      ],
      truthTable: [
        { inputs: { in_a: false, in_b: false }, expected: { out_y: false } },
        { inputs: { in_a: false, in_b: true }, expected: { out_y: true } },
        { inputs: { in_a: true, in_b: false }, expected: { out_y: true } },
        { inputs: { in_a: true, in_b: true }, expected: { out_y: true } }
      ],
      conceptIds: ["intro_tubes"],
      parArea: 5
    },
    {
      id: 5,
      title: "Static Storm",
      era: "tube",
      yearLabel: "1954 \u2022 Mainframe Rack",
      subtitle: "Filter Electrical Noise & Build a Clean AND Gate",
      objective: "Input A has electrical noise! Scrub it with a Noise Filter, compute Y = A AND B, and stay <= 24\xB0C.",
      realWorldNote: "Without a capacitor Noise Filter, jagged static glitches corrupt digital logic outputs.",
      gridCols: 8,
      gridRows: 5,
      maxArea: 6,
      maxPowerW: 20,
      maxHeatC: 24,
      allowedComponents: ["tube", "noise_filter", "radiator"],
      fixedTerminals: [
        { id: "in_a", kind: "input", label: "IN A \u26A1", gx: 0, gy: 1, noisy: true },
        { id: "in_b", kind: "input", label: "IN B", gx: 0, gy: 3 },
        { id: "out_y", kind: "output", label: "OUT Y", gx: 7, gy: 2 }
      ],
      truthTable: [
        { inputs: { in_a: false, in_b: false }, expected: { out_y: false } },
        { inputs: { in_a: false, in_b: true }, expected: { out_y: false } },
        { inputs: { in_a: true, in_b: false }, expected: { out_y: false } },
        { inputs: { in_a: true, in_b: true }, expected: { out_y: true } }
      ],
      conceptIds: ["intro_noise"],
      parArea: 4
    },
    {
      id: 6,
      title: "Silicon Shrink",
      era: "transistor",
      yearLabel: "1962 \u2022 Silicon Die",
      subtitle: "Wire Base, Collector & Emitter Transistors at 150 MHz",
      objective: "Build a compact circuit: Y = (A OR B) AND C using tiny 1\xD71 Silicon Transistors!",
      realWorldNote: "Notice the massive leap: 150 MHz speed, tiny 1\xD71 tiles, and just a few Watts of power!",
      gridCols: 7,
      gridRows: 5,
      maxArea: 5,
      maxPowerW: 8,
      maxHeatC: 15,
      allowedComponents: ["transistor", "transistor_nc", "logic_or", "logic_and"],
      fixedTerminals: [
        { id: "in_a", kind: "input", label: "IN A", gx: 0, gy: 0 },
        { id: "in_b", kind: "input", label: "IN B", gx: 0, gy: 2 },
        { id: "in_c", kind: "input", label: "EN C", gx: 0, gy: 4 },
        { id: "out_y", kind: "output", label: "OUT Y", gx: 6, gy: 2 }
      ],
      truthTable: [
        { inputs: { in_a: false, in_b: false, in_c: true }, expected: { out_y: false } },
        { inputs: { in_a: true, in_b: false, in_c: false }, expected: { out_y: false } },
        { inputs: { in_a: true, in_b: false, in_c: true }, expected: { out_y: true } },
        { inputs: { in_a: false, in_b: true, in_c: true }, expected: { out_y: true } },
        { inputs: { in_a: true, in_b: true, in_c: true }, expected: { out_y: true } }
      ],
      conceptIds: ["intro_transistors"],
      parArea: 2
    },
    {
      id: 7,
      title: "Signal Selector",
      era: "transistor",
      yearLabel: "1971 \u2022 Microprocessor Bus",
      subtitle: "Route Noisy Data Channels with a 2:1 Multiplexer",
      objective: "Clean noisy DATA 0 with a Noise Filter, then use MUX 2:1 so SEL=0 outputs D0 and SEL=1 outputs D1.",
      realWorldNote: "Microprocessors use multiplexers on every clock tick to pick which data bus feeds the ALU.",
      gridCols: 8,
      gridRows: 5,
      maxArea: 5,
      maxPowerW: 10,
      maxHeatC: 18,
      allowedComponents: ["logic_mux", "noise_filter", "transistor", "radiator"],
      fixedTerminals: [
        { id: "in_d0", kind: "input", label: "D0 \u26A1", gx: 0, gy: 0, noisy: true },
        { id: "in_d1", kind: "input", label: "D1", gx: 0, gy: 2 },
        { id: "in_sel", kind: "input", label: "SEL", gx: 0, gy: 4 },
        { id: "out_y", kind: "output", label: "BUS Y", gx: 7, gy: 2 }
      ],
      truthTable: [
        { inputs: { in_d0: true, in_d1: false, in_sel: false }, expected: { out_y: true } },
        { inputs: { in_d0: false, in_d1: true, in_sel: false }, expected: { out_y: false } },
        { inputs: { in_d0: false, in_d1: true, in_sel: true }, expected: { out_y: true } },
        { inputs: { in_d0: true, in_d1: false, in_sel: true }, expected: { out_y: false } }
      ],
      conceptIds: ["intro_mux"],
      parArea: 3
    },
    {
      id: 8,
      title: "Overclocked Memory Core",
      era: "transistor",
      yearLabel: "1985 \u2022 High-Speed Silicon",
      subtitle: "Build a Cooled, Overclocked D Flip-Flop Memory Register",
      objective: "Filter noisy DATA, latch it into a Flip-Flop with CLK, cool it with a Radiator, and toggle OVERCLOCK 2\xD7 ON!",
      realWorldNote: "You have evolved from 15 Hz room-sized relays to a 440 MHz overclocked silicon memory cell\u2014nearly 30 million times faster!",
      gridCols: 8,
      gridRows: 5,
      maxArea: 6,
      maxPowerW: 14,
      maxHeatC: 18,
      allowOverclock: true,
      requireOverclock: true,
      allowedComponents: ["logic_dff", "noise_filter", "radiator", "transistor"],
      fixedTerminals: [
        { id: "in_d", kind: "input", label: "DATA \u26A1", gx: 0, gy: 1, noisy: true },
        { id: "in_clk", kind: "input", label: "CLK", gx: 0, gy: 3 },
        { id: "out_q", kind: "output", label: "MEM Q", gx: 7, gy: 2 }
      ],
      truthTable: [
        { inputs: { in_d: true, in_clk: true }, expected: { out_q: true }, note: "Latch 1" },
        { inputs: { in_d: false, in_clk: false }, expected: { out_q: true }, note: "Hold 1" },
        { inputs: { in_d: false, in_clk: true }, expected: { out_q: false }, note: "Latch 0" },
        { inputs: { in_d: true, in_clk: false }, expected: { out_q: false }, note: "Hold 0" }
      ],
      conceptIds: ["intro_flipflop_overclock"],
      parArea: 4
    }
  ];
  function getLevelById(id) {
    return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
  }

  // src/systems/simulator.ts
  function evaluateBudgets(level, components, overclocked) {
    let areaUsed = 0;
    let powerW = 0;
    let maxSpeedHz = 0;
    let minActiveSwitchHz = Infinity;
    const radiators = components.filter((c) => c.kind === "radiator");
    const heatMultiplier = overclocked ? 1.6 : 1;
    const powerMultiplier = overclocked ? 1.25 : 1;
    let peakHeatC = 0;
    let totalHeatC = 0;
    for (const comp of components) {
      const spec = COMPONENT_CATALOG[comp.kind];
      if (!comp.locked) {
        areaUsed += spec.width * spec.height;
        powerW += Math.round(spec.powerW * powerMultiplier);
      }
      if (spec.speedHz > 0) {
        maxSpeedHz = Math.max(maxSpeedHz, spec.speedHz);
        minActiveSwitchHz = Math.min(minActiveSwitchHz, spec.speedHz);
      }
      let heat = spec.heatC * heatMultiplier;
      if (heat > 0) {
        const cx = comp.gx + spec.width / 2;
        const cy = comp.gy + spec.height / 2;
        for (const rad of radiators) {
          const radSpec = COMPONENT_CATALOG.radiator;
          const rx = rad.gx + radSpec.width / 2;
          const ry = rad.gy + radSpec.height / 2;
          const dist = Math.hypot(cx - rx, cy - ry);
          if (dist <= (radSpec.coolingRadius ?? 2.6)) {
            heat = Math.max(2, heat - (radSpec.coolingC ?? 22));
          }
        }
      }
      comp.localHeatC = Math.round(heat);
      comp.overheated = comp.localHeatC > level.maxHeatC;
      if (comp.localHeatC > peakHeatC) peakHeatC = comp.localHeatC;
      totalHeatC += comp.localHeatC;
    }
    let baseSpeed = minActiveSwitchHz < Infinity ? minActiveSwitchHz : maxSpeedHz;
    if (baseSpeed === 0) {
      baseSpeed = level.era === "relay" ? 15 : level.era === "tube" ? 25e3 : 15e7;
    }
    const speedHz = Math.round(baseSpeed * (overclocked ? 2 : 1));
    const areaOk = areaUsed <= level.maxArea;
    const powerOk = powerW <= level.maxPowerW;
    const heatOk = totalHeatC <= level.maxHeatC;
    return {
      areaUsed,
      powerW,
      peakHeatC,
      totalHeatC,
      speedHz,
      areaOk,
      powerOk,
      heatOk
    };
  }
  function evaluateSingleStep(components, wires, inputOverrides, preserveLatches) {
    const compMap = /* @__PURE__ */ new Map();
    for (const c of components) {
      compMap.set(c.id, c);
      if (!preserveLatches) {
        c.latchState = false;
        c.lastClk = false;
      }
      c.inputValues = {};
      c.outputValues = {};
      c.outputNoisy = {};
      c.active = false;
    }
    for (const c of components) {
      if (c.kind === "vcc") {
        c.outputValues = { out: true };
        c.outputNoisy = { out: false };
        c.active = true;
      } else if (c.kind === "input") {
        const val = Boolean(inputOverrides[c.id]);
        c.outputValues = { out: val };
        c.outputNoisy = { out: Boolean(c.noisy) };
        c.active = val;
      } else if (c.kind === "logic_dff") {
        c.outputValues = { q: Boolean(c.latchState) };
        c.outputNoisy = { q: false };
      }
    }
    for (let iter = 0; iter < 16; iter++) {
      let changed = false;
      const pinHigh = /* @__PURE__ */ new Map();
      const pinNoisy = /* @__PURE__ */ new Map();
      for (const w of wires) {
        const src = compMap.get(w.fromCompId);
        const val = Boolean(src?.outputValues?.[w.fromPinId]);
        const noisy = Boolean(src?.outputNoisy?.[w.fromPinId]);
        w.energized = val;
        w.noisy = noisy;
        const key = `${w.toCompId}:${w.toPinId}`;
        if (val) pinHigh.set(key, true);
        if (noisy) pinNoisy.set(key, true);
      }
      for (const c of components) {
        if (c.kind === "vcc" || c.kind === "input" || c.kind === "radiator") continue;
        const getIn = (pinId) => Boolean(pinHigh.get(`${c.id}:${pinId}`));
        const getNoisy = (pinId) => Boolean(pinNoisy.get(`${c.id}:${pinId}`));
        const prevOut = JSON.stringify(c.outputValues);
        const prevNoisy = JSON.stringify(c.outputNoisy);
        switch (c.kind) {
          case "output": {
            const val = getIn("in");
            const noisy = getNoisy("in");
            c.inputValues = { in: val };
            c.outputValues = { in: val };
            c.outputNoisy = { in: noisy };
            c.active = val;
            break;
          }
          case "noise_filter": {
            const val = getIn("in");
            c.inputValues = { in: val };
            c.outputValues = { out: val };
            c.outputNoisy = { out: false };
            c.active = val;
            break;
          }
          case "relay": {
            const coil = getIn("coil");
            const sig = getIn("in");
            const out = coil && sig;
            const noisy = getNoisy("coil") || getNoisy("in");
            c.inputValues = { coil, in: sig };
            c.outputValues = { out };
            c.outputNoisy = { out: noisy };
            c.active = out;
            break;
          }
          case "relay_nc": {
            const coil = getIn("coil");
            const sig = getIn("in");
            const out = !coil && sig;
            const noisy = getNoisy("coil") || getNoisy("in");
            c.inputValues = { coil, in: sig };
            c.outputValues = { out };
            c.outputNoisy = { out: noisy };
            c.active = out;
            break;
          }
          case "tube": {
            const grid = getIn("grid");
            const plate = getIn("plate");
            const out = grid && plate;
            const noisy = getNoisy("grid") || getNoisy("plate");
            c.inputValues = { grid, plate };
            c.outputValues = { out };
            c.outputNoisy = { out: noisy };
            c.active = out;
            break;
          }
          case "tube_nc": {
            const grid = getIn("grid");
            const plate = getIn("plate");
            const out = !grid && plate;
            const noisy = getNoisy("grid") || getNoisy("plate");
            c.inputValues = { grid, plate };
            c.outputValues = { out };
            c.outputNoisy = { out: noisy };
            c.active = out;
            break;
          }
          case "transistor": {
            const b = getIn("b");
            const col = getIn("c");
            const e = b && col;
            const noisy = getNoisy("b") || getNoisy("c");
            c.inputValues = { b, c: col };
            c.outputValues = { e };
            c.outputNoisy = { e: noisy };
            c.active = e;
            break;
          }
          case "transistor_nc": {
            const b = getIn("b");
            const col = getIn("c");
            const e = !b && col;
            const noisy = getNoisy("b") || getNoisy("c");
            c.inputValues = { b, c: col };
            c.outputValues = { e };
            c.outputNoisy = { e: noisy };
            c.active = e;
            break;
          }
          case "logic_and": {
            const a = getIn("a");
            const b = getIn("b");
            const out = a && b;
            const noisy = getNoisy("a") || getNoisy("b");
            c.inputValues = { a, b };
            c.outputValues = { out };
            c.outputNoisy = { out: noisy };
            c.active = out;
            break;
          }
          case "logic_or": {
            const a = getIn("a");
            const b = getIn("b");
            const out = a || b;
            const noisy = getNoisy("a") || getNoisy("b");
            c.inputValues = { a, b };
            c.outputValues = { out };
            c.outputNoisy = { out: noisy };
            c.active = out;
            break;
          }
          case "logic_mux": {
            const d0 = getIn("d0");
            const d1 = getIn("d1");
            const sel = getIn("sel");
            const out = sel ? d1 : d0;
            const noisy = getNoisy("sel") || (sel ? getNoisy("d1") : getNoisy("d0"));
            c.inputValues = { d0, d1, sel };
            c.outputValues = { out };
            c.outputNoisy = { out: noisy };
            c.active = out;
            break;
          }
          case "logic_dff": {
            const d = getIn("d");
            const clk = getIn("clk");
            const noisy = getNoisy("d") || getNoisy("clk");
            if (clk) {
              c.latchState = d;
            }
            const q = Boolean(c.latchState);
            c.inputValues = { d, clk };
            c.outputValues = { q };
            c.outputNoisy = { q: noisy };
            c.active = q;
            break;
          }
        }
        if (JSON.stringify(c.outputValues) !== prevOut || JSON.stringify(c.outputNoisy) !== prevNoisy) {
          changed = true;
        }
      }
      if (!changed) break;
    }
    const actualOutputs = {};
    let noiseGlitch = false;
    for (const c of components) {
      if (c.kind === "output") {
        actualOutputs[c.id] = Boolean(c.inputValues?.in);
        if (c.outputNoisy?.in) {
          noiseGlitch = true;
        }
      }
    }
    return { actualOutputs, noiseGlitch };
  }
  function evaluateFullTruthTable(level, components, wires, overclocked) {
    const budgets = evaluateBudgets(level, components, overclocked);
    const rowResults = [];
    let passedRows = 0;
    let anyNoiseGlitch = false;
    for (const c of components) {
      c.latchState = false;
      c.lastClk = false;
    }
    level.truthTable.forEach((row, idx) => {
      const res = evaluateSingleStep(components, wires, row.inputs, true);
      let matches = true;
      for (const [outId, expVal] of Object.entries(row.expected)) {
        if (Boolean(res.actualOutputs[outId]) !== Boolean(expVal)) {
          matches = false;
        }
      }
      if (res.noiseGlitch) {
        anyNoiseGlitch = true;
        matches = false;
      }
      if (matches) passedRows++;
      rowResults.push({
        rowIndex: idx,
        passed: matches,
        actualOutputs: res.actualOutputs,
        noiseGlitch: res.noiseGlitch
      });
    });
    const overclockOk = !level.requireOverclock || overclocked;
    const logicOk = passedRows === level.truthTable.length;
    const allPassed = logicOk && budgets.areaOk && budgets.powerOk && budgets.heatOk && !anyNoiseGlitch && overclockOk;
    let failReason = null;
    if (!allPassed) {
      if (anyNoiseGlitch) {
        failReason = "Electrical noise reached an Output! Place a Noise Filter on the noisy line.";
      } else if (!budgets.heatOk) {
        failReason = `Thermal Overload (${budgets.totalHeatC}\xB0C > ${level.maxHeatC}\xB0C)! Add a Thermal Radiator nearby.`;
      } else if (!budgets.powerOk) {
        failReason = `Power Budget Exceeded (${budgets.powerW}W > ${level.maxPowerW}W)! Remove extra components.`;
      } else if (!budgets.areaOk) {
        failReason = `Board Area Exceeded (${budgets.areaUsed} > ${level.maxArea} tiles)! Shrink your layout.`;
      } else if (!overclockOk) {
        failReason = "Toggle OVERCLOCK (2\xD7) ON to hit the target memory clock speed!";
      } else if (!logicOk) {
        failReason = `Truth Table mismatch (${passedRows}/${level.truthTable.length} rows passed). Check your wiring!`;
      }
    }
    let stars = 0;
    if (allPassed) {
      stars = 1;
      if (budgets.areaUsed <= level.parArea) stars++;
      if (budgets.totalHeatC <= Math.round(level.maxHeatC * 0.85) || overclocked) stars++;
      stars = Math.min(3, stars);
    }
    return {
      metrics: {
        ...budgets,
        speedFormatted: formatSpeedHz(budgets.speedHz),
        hasNoiseGlitch: anyNoiseGlitch,
        overclocked,
        passedRows,
        totalRows: level.truthTable.length,
        allPassed,
        stars,
        failReason
      },
      rowResults
    };
  }

  // src/scenes/SwitchyardScene.ts
  var SwitchyardScene = class extends import_phaser.default.Scene {
    bus = new eventemitter3_default();
    audio;
    currentLevel = getLevelById(1);
    components = [];
    wires = [];
    toolMode = "wire";
    overclocked = false;
    manualInputs = {};
    // Simulation playback state
    simRunning = false;
    simRowIndex = -1;
    simTimer = 0;
    lastRowResults = [];
    lastMetrics;
    // Tutorial state (Level 1)
    tutorialStepIndex = 0;
    tutorialActive = false;
    // Board geometry
    boardX = 0;
    boardY = 0;
    tileSize = 72;
    boardW = 504;
    boardH = 360;
    // Phaser display layers
    bgTile;
    boardGfx;
    wireGfx;
    pulseGfx;
    overlayGfx;
    compContainer;
    labelContainer;
    // Wiring drag / click state
    pendingWireStart = null;
    pointerWorld = { x: 0, y: 0 };
    hoverTile = null;
    pulsePhase = 0;
    compIdSeq = 1;
    wireIdSeq = 1;
    resizeHandler;
    // Cached sprites for cleanup
    compObjects = [];
    pinHitZones = [];
    isTitleDemo = true;
    constructor() {
      super({ key: "SwitchyardScene" });
    }
    preload() {
      this.load.image("pcb_board", "assets/backgrounds/pcb_board.png");
      this.load.image("relay", "assets/sprites/relay.png");
      this.load.image("vacuum_tube", "assets/sprites/vacuum_tube.png");
      this.load.image("transistor", "assets/sprites/transistor.png");
      this.load.image("radiator", "assets/sprites/radiator.png");
      this.load.image("noise_filter", "assets/sprites/noise_filter.png");
      this.load.image("logic_ic", "assets/sprites/logic_ic.png");
    }
    create() {
      this.pendingWireStart = null;
      this.simRunning = false;
      this.simRowIndex = -1;
      this.simTimer = 0;
      this.pulsePhase = 0;
      this.bgTile = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "pcb_board").setOrigin(0, 0);
      this.bgTile.setAlpha(0.72);
      this.boardGfx = this.add.graphics();
      this.wireGfx = this.add.graphics();
      this.pulseGfx = this.add.graphics();
      this.compContainer = this.add.container(0, 0);
      this.labelContainer = this.add.container(0, 0);
      this.overlayGfx = this.add.graphics();
      this.input.on("pointermove", (p) => {
        this.pointerWorld.x = p.worldX;
        this.pointerWorld.y = p.worldY;
        this.updateHoverTile(p.worldX, p.worldY);
      });
      this.input.on("pointerdown", (p) => {
        if (this.isTitleDemo) return;
        this.audio?.unlockAndStartBgm();
        if (p.rightButtonDown()) {
          this.handleRightClick(p.worldX, p.worldY);
          return;
        }
        this.handleBoardClick(p.worldX, p.worldY);
      });
      this.input.mouse?.disableContextMenu();
      this.resizeHandler = () => {
        this.computeLayout();
        this.rebuildComponentVisuals();
        this.drawStaticBoard();
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.loadLevel(1, false);
    }
    setTitleDemoMode(demo) {
      this.isTitleDemo = demo;
      if (!demo) {
        this.loadLevel(this.currentLevel.id, this.currentLevel.id === 1);
      }
    }
    loadLevel(levelId, enableTutorial = false) {
      this.currentLevel = getLevelById(levelId);
      this.components = [];
      this.wires = [];
      this.manualInputs = {};
      this.overclocked = false;
      this.simRunning = false;
      this.simRowIndex = -1;
      this.simTimer = 0;
      this.pendingWireStart = null;
      this.lastRowResults = [];
      this.toolMode = "wire";
      for (const term of this.currentLevel.fixedTerminals) {
        this.components.push({
          id: term.id,
          kind: term.kind,
          gx: term.gx,
          gy: term.gy,
          locked: true,
          label: term.label,
          noisy: term.noisy
        });
        if (term.kind === "input") {
          this.manualInputs[term.id] = false;
        }
      }
      this.tutorialActive = Boolean(enableTutorial && this.currentLevel.tutorialSteps?.length);
      this.tutorialStepIndex = 0;
      this.computeLayout();
      this.recomputeLiveState();
      this.rebuildComponentVisuals();
      this.drawStaticBoard();
      this.bus.emit("levelLoaded", this.currentLevel);
      this.bus.emit("stateChanged");
      if (this.tutorialActive) {
        this.bus.emit("tutorialProgress", 0);
      }
    }
    setTool(mode) {
      this.toolMode = mode;
      this.pendingWireStart = null;
      this.checkTutorialAdvance();
      this.bus.emit("stateChanged");
    }
    setOverclock(enabled) {
      if (!this.currentLevel.allowOverclock) return;
      this.overclocked = enabled;
      this.audio?.playSwitchTick("transistor", enabled);
      this.recomputeLiveState();
      this.rebuildComponentVisuals();
      this.bus.emit("stateChanged");
    }
    resetBoard() {
      this.components = this.components.filter((c) => c.locked);
      this.wires = [];
      this.pendingWireStart = null;
      this.simRunning = false;
      this.simRowIndex = -1;
      this.lastRowResults = [];
      this.overclocked = false;
      for (const k of Object.keys(this.manualInputs)) {
        this.manualInputs[k] = false;
      }
      this.audio?.playErase();
      this.recomputeLiveState();
      this.rebuildComponentVisuals();
      this.drawStaticBoard();
      this.bus.emit("stateChanged");
      this.bus.emit("statusMessage", "Board cleared.", "info");
    }
    startTruthTableRun() {
      this.pendingWireStart = null;
      this.simRunning = true;
      this.simRowIndex = 0;
      this.simTimer = 0;
      this.lastRowResults = [];
      for (const c of this.components) {
        c.latchState = false;
        c.lastClk = false;
      }
      this.applySimRow(0);
      this.bus.emit("stateChanged");
    }
    stopSimulation() {
      this.simRunning = false;
      this.simRowIndex = -1;
      this.recomputeLiveState();
      this.rebuildComponentVisuals();
      this.bus.emit("stateChanged");
    }
    stepTruthTable() {
      this.pendingWireStart = null;
      this.simRunning = false;
      const nextRow = (this.simRowIndex + 1) % this.currentLevel.truthTable.length;
      if (nextRow === 0) {
        for (const c of this.components) {
          c.latchState = false;
        }
        this.lastRowResults = [];
      }
      this.simRowIndex = nextRow;
      this.applySimRow(nextRow);
      this.bus.emit("stateChanged");
    }
    applySimRow(rowIdx) {
      const row = this.currentLevel.truthTable[rowIdx];
      if (!row) return;
      for (const [k, v] of Object.entries(row.inputs)) {
        this.manualInputs[k] = v;
      }
      const res = evaluateSingleStep(this.components, this.wires, this.manualInputs, true);
      let passed = !res.noiseGlitch;
      for (const [outId, exp] of Object.entries(row.expected)) {
        if (Boolean(res.actualOutputs[outId]) !== Boolean(exp)) passed = false;
      }
      this.lastRowResults[rowIdx] = {
        rowIndex: rowIdx,
        passed,
        actualOutputs: res.actualOutputs,
        noiseGlitch: res.noiseGlitch
      };
      evaluateBudgets(this.currentLevel, this.components, this.overclocked);
      this.audio?.playSwitchTick(this.currentLevel.era, passed);
      if (passed) {
        this.audio?.playRowPass();
      } else {
        this.audio?.playError();
      }
      this.rebuildComponentVisuals();
    }
    finishTruthTableRun() {
      this.simRunning = false;
      const full = evaluateFullTruthTable(this.currentLevel, this.components, this.wires, this.overclocked);
      this.lastMetrics = full.metrics;
      this.lastRowResults = full.rowResults;
      if (full.metrics.allPassed) {
        this.audio?.playVictory();
        if (this.tutorialActive) {
          this.tutorialActive = false;
        }
        this.bus.emit("statusMessage", `Circuit verified at ${full.metrics.speedFormatted}!`, "ok");
      } else {
        this.audio?.playError();
        this.bus.emit("statusMessage", full.metrics.failReason ?? "Check circuit wiring!", "warn");
      }
      this.bus.emit("testFinished", full.metrics, full.rowResults);
      this.bus.emit("stateChanged");
    }
    advanceSimBySeconds(seconds) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds * 1e3 / steps;
      for (let i = 0; i < steps; i++) {
        this.update(0, dt);
      }
    }
    update(_time, delta) {
      const dtSec = Math.min(0.05, delta / 1e3);
      const speedFactor = this.currentLevel.era === "relay" ? 0.9 : this.currentLevel.era === "tube" ? 2.2 : this.overclocked ? 5.2 : 3.6;
      this.pulsePhase = (this.pulsePhase + dtSec * speedFactor) % 1;
      if (this.bgTile) {
        this.bgTile.tilePositionX += dtSec * 8;
        this.bgTile.tilePositionY += dtSec * 4;
      }
      if (this.simRunning) {
        const rowDuration = this.currentLevel.era === "relay" ? 0.65 : this.currentLevel.era === "tube" ? 0.45 : 0.34;
        this.simTimer += dtSec;
        if (this.simTimer >= rowDuration) {
          this.simTimer = 0;
          if (this.simRowIndex + 1 < this.currentLevel.truthTable.length) {
            this.simRowIndex++;
            this.applySimRow(this.simRowIndex);
            this.bus.emit("stateChanged");
          } else {
            this.finishTruthTableRun();
          }
        }
      }
      this.drawDynamicWiresAndOverlay();
    }
    computeLayout() {
      const w = this.scale.width || 1280;
      const h = this.scale.height || 720;
      if (this.bgTile) {
        this.bgTile.setSize(w, h);
      }
      const isNarrow = w < 760;
      const isShort = h < 500;
      const tutExtra = this.tutorialActive ? isShort ? 38 : 48 : 0;
      const topPad = (isShort ? 48 : isNarrow ? 98 : 70) + tutExtra;
      const bottomPad = isShort ? 68 : isNarrow ? 104 : 94;
      const leftPad = isNarrow ? 14 : 24;
      const rightPad = isNarrow ? 14 : isShort ? 228 : 272;
      const availW = Math.max(220, w - leftPad - rightPad);
      const availH = Math.max(180, h - topPad - bottomPad);
      const cols = this.currentLevel.gridCols;
      const rows = this.currentLevel.gridRows;
      this.tileSize = Math.floor(Math.min(availW / cols, availH / rows, 88));
      this.tileSize = Math.max(38, this.tileSize);
      this.boardW = this.tileSize * cols;
      this.boardH = this.tileSize * rows;
      this.boardX = Math.floor(leftPad + (availW - this.boardW) / 2);
      this.boardY = Math.floor(topPad + (availH - this.boardH) / 2);
    }
    drawStaticBoard() {
      if (!this.boardGfx) return;
      const g = this.boardGfx;
      g.clear();
      const eraColor = this.currentLevel.era === "relay" ? 16096779 : this.currentLevel.era === "tube" ? 16478597 : 3718648;
      const pad = 12;
      g.fillStyle(462105, 0.92);
      g.fillRoundedRect(this.boardX - pad, this.boardY - pad, this.boardW + pad * 2, this.boardH + pad * 2, 12);
      g.lineStyle(2, eraColor, 0.55);
      g.strokeRoundedRect(this.boardX - pad, this.boardY - pad, this.boardW + pad * 2, this.boardH + pad * 2, 12);
      const cols = this.currentLevel.gridCols;
      const rows = this.currentLevel.gridRows;
      for (let gx = 0; gx < cols; gx++) {
        for (let gy = 0; gy < rows; gy++) {
          const tx = this.boardX + gx * this.tileSize;
          const ty = this.boardY + gy * this.tileSize;
          const isTerminalCol = gx === 0 || gx === cols - 1;
          g.fillStyle(isTerminalCol ? 858411 : 792103, isTerminalCol ? 0.85 : 0.72);
          g.fillRoundedRect(tx + 2, ty + 2, this.tileSize - 4, this.tileSize - 4, 6);
          g.lineStyle(1, isTerminalCol ? eraColor : 1981023, isTerminalCol ? 0.28 : 0.45);
          g.strokeRoundedRect(tx + 2, ty + 2, this.tileSize - 4, this.tileSize - 4, 6);
          g.fillStyle(1981023, 0.55);
          g.fillCircle(tx + this.tileSize / 2, ty + this.tileSize / 2, 2);
        }
      }
    }
    rebuildComponentVisuals() {
      for (const obj of this.compObjects) {
        obj.destroy();
      }
      this.compObjects = [];
      this.pinHitZones = [];
      this.compContainer.removeAll(false);
      this.labelContainer.removeAll(false);
      const ts = this.tileSize;
      for (const comp of this.components) {
        const spec = COMPONENT_CATALOG[comp.kind];
        const rx = this.boardX + comp.gx * ts;
        const ry = this.boardY + comp.gy * ts;
        const rw = spec.width * ts;
        const rh = spec.height * ts;
        const cx = rx + rw / 2;
        const cy = ry + rh / 2;
        const bg = this.add.graphics();
        if (comp.kind === "radiator") {
          const radiusPx = (spec.coolingRadius ?? 2.6) * ts;
          bg.fillStyle(440020, 0.08);
          bg.fillCircle(cx, cy, radiusPx);
          bg.lineStyle(1.5, 2282478, 0.25);
          bg.strokeCircle(cx, cy, radiusPx);
        }
        if (comp.overheated) {
          bg.fillStyle(15680580, 0.28);
          bg.fillRoundedRect(rx + 2, ry + 2, rw - 4, rh - 4, 8);
        } else if (comp.active) {
          bg.fillStyle(spec.accentColor, 0.2);
          bg.fillRoundedRect(rx + 3, ry + 3, rw - 6, rh - 6, 8);
        }
        if (comp.kind === "input" || comp.kind === "vcc" || comp.kind === "output") {
          const isOn = comp.kind === "vcc" ? true : Boolean(comp.active);
          const fillCol = comp.kind === "vcc" ? 4333574 : comp.kind === "output" ? isOn ? 413243 : 988970 : isOn ? 805486 : 988970;
          const borderCol = comp.noisy ? 16096779 : isOn ? spec.accentColor : 3359061;
          bg.fillStyle(fillCol, 0.96);
          bg.fillRoundedRect(rx + 4, ry + 4, rw - 8, rh - 8, 8);
          bg.lineStyle(2.5, borderCol, 1);
          bg.strokeRoundedRect(rx + 4, ry + 4, rw - 8, rh - 8, 8);
          const ledColor = comp.kind === "vcc" ? 16436245 : isOn ? 3462041 : 3359061;
          bg.fillStyle(ledColor, 1);
          bg.fillCircle(cx, cy - ts * 0.16, Math.max(5, ts * 0.1));
          this.compContainer.add(bg);
          this.compObjects.push(bg);
          const lbl = this.add.text(cx, cy + ts * 0.16, comp.label ?? spec.shortName, {
            fontFamily: '"Chakra Petch", sans-serif',
            fontSize: `${Math.max(10, Math.floor(ts * 0.18))}px`,
            fontStyle: "bold",
            color: comp.noisy ? "#fbbf24" : "#e2e8f0"
          }).setOrigin(0.5);
          this.labelContainer.add(lbl);
          this.compObjects.push(lbl);
          const stateStr = comp.kind === "vcc" ? "ON" : isOn ? "1" : "0";
          const stateTxt = this.add.text(cx, cy - ts * 0.16, stateStr, {
            fontFamily: '"Space Mono", monospace',
            fontSize: `${Math.max(9, Math.floor(ts * 0.14))}px`,
            fontStyle: "bold",
            color: isOn ? "#02120b" : "#94a3b8"
          }).setOrigin(0.5);
          this.labelContainer.add(stateTxt);
          this.compObjects.push(stateTxt);
        } else {
          bg.lineStyle(1.5, comp.overheated ? 15680580 : spec.accentColor, comp.active ? 0.9 : 0.45);
          bg.strokeRoundedRect(rx + 3, ry + 3, rw - 6, rh - 6, 8);
          this.compContainer.add(bg);
          this.compObjects.push(bg);
          const spr = this.add.image(cx, cy, spec.spriteKey);
          const targetDim = Math.min(rw, rh) * 0.82;
          spr.setDisplaySize(targetDim, targetDim);
          if (comp.kind.endsWith("_nc")) {
            spr.setTint(16762784);
          }
          this.compContainer.add(spr);
          this.compObjects.push(spr);
          const tag = this.add.text(cx, ry + rh - 9, spec.shortName.toUpperCase(), {
            fontFamily: '"Space Mono", monospace',
            fontSize: `${Math.max(8, Math.floor(ts * 0.14))}px`,
            fontStyle: "bold",
            color: "#f8fafc",
            backgroundColor: "#070d19cc",
            padding: { left: 3, right: 3, top: 1, bottom: 1 }
          }).setOrigin(0.5, 0.5);
          this.labelContainer.add(tag);
          this.compObjects.push(tag);
          if ((comp.localHeatC ?? 0) >= 12) {
            const heatTxt = this.add.text(rx + rw - 6, ry + 8, `${comp.localHeatC}\xB0C`, {
              fontFamily: '"Space Mono", monospace',
              fontSize: `${Math.max(8, Math.floor(ts * 0.13))}px`,
              fontStyle: "bold",
              color: comp.overheated ? "#fecaca" : "#fdba74",
              backgroundColor: comp.overheated ? "#991b1bdd" : "#431407cc",
              padding: { left: 2, right: 2, top: 0, bottom: 0 }
            }).setOrigin(1, 0.5);
            this.labelContainer.add(heatTxt);
            this.compObjects.push(heatTxt);
          }
        }
        for (const pin of spec.pins) {
          const px = rx + pin.rx * rw;
          const py = ry + pin.ry * rh;
          this.pinHitZones.push({
            compId: comp.id,
            pinId: pin.id,
            dir: pin.dir,
            x: px,
            y: py,
            label: pin.label
          });
          const pinEnergized = pin.dir === "out" ? Boolean(comp.outputValues?.[pin.id]) : Boolean(comp.inputValues?.[pin.id]);
          const pinG = this.add.graphics();
          pinG.fillStyle(pinEnergized ? 3462041 : pin.dir === "out" ? 3718648 : 16096779, 1);
          pinG.fillCircle(px, py, Math.max(5.5, ts * 0.085));
          pinG.lineStyle(2, 462105, 1);
          pinG.strokeCircle(px, py, Math.max(5.5, ts * 0.085));
          this.compContainer.add(pinG);
          this.compObjects.push(pinG);
          if (comp.kind !== "input" && comp.kind !== "vcc" && comp.kind !== "output") {
            const offsetX = pin.dir === "in" ? 10 : -10;
            const alignX = pin.dir === "in" ? 0 : 1;
            const pTxt = this.add.text(px + offsetX, py, pin.label, {
              fontFamily: '"Space Mono", monospace',
              fontSize: `${Math.max(8, Math.floor(ts * 0.13))}px`,
              fontStyle: "bold",
              color: "#f8fafc",
              backgroundColor: "#020617cc",
              padding: { left: 2, right: 2, top: 0, bottom: 0 }
            }).setOrigin(alignX, 0.5);
            this.labelContainer.add(pTxt);
            this.compObjects.push(pTxt);
          }
        }
      }
    }
    getPinPos(compId, pinId) {
      return this.pinHitZones.find((p) => p.compId === compId && p.pinId === pinId);
    }
    computeManhattanPoints(x1, y1, x2, y2, offsetIdx) {
      const laneOffset = (offsetIdx % 5 - 2) * 7;
      const midX = Math.round((x1 + x2) / 2) + laneOffset;
      if (x2 >= x1 + 12) {
        return [
          { x: x1, y: y1 },
          { x: midX, y: y1 },
          { x: midX, y: y2 },
          { x: x2, y: y2 }
        ];
      }
      const stub = 18;
      const midY = (y1 + y2) / 2 + (y1 <= y2 ? -this.tileSize * 0.55 : this.tileSize * 0.55);
      return [
        { x: x1, y: y1 },
        { x: x1 + stub, y: y1 },
        { x: x1 + stub, y: midY },
        { x: x2 - stub, y: midY },
        { x: x2 - stub, y: y2 },
        { x: x2, y: y2 }
      ];
    }
    drawDynamicWiresAndOverlay() {
      if (!this.wireGfx || !this.pulseGfx || !this.overlayGfx) return;
      const wg = this.wireGfx;
      const pg = this.pulseGfx;
      const og = this.overlayGfx;
      wg.clear();
      pg.clear();
      og.clear();
      this.wires.forEach((w, idx) => {
        const from = this.getPinPos(w.fromCompId, w.fromPinId);
        const to = this.getPinPos(w.toCompId, w.toPinId);
        if (!from || !to) return;
        const pts = this.computeManhattanPoints(from.x, from.y, to.x, to.y, idx);
        const baseColor = w.noisy ? 16096779 : w.energized ? this.overclocked ? 12616956 : 3462041 : 3359061;
        if (w.energized || w.noisy) {
          wg.lineStyle(7, baseColor, 0.24);
          wg.beginPath();
          wg.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) wg.lineTo(pts[i].x, pts[i].y);
          wg.strokePath();
        }
        wg.lineStyle(3, baseColor, 0.95);
        wg.beginPath();
        wg.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) wg.lineTo(pts[i].x, pts[i].y);
        wg.strokePath();
        if (w.energized || w.noisy) {
          this.drawPulseAlongPath(pg, pts, this.pulsePhase, w.noisy ? 16707722 : 16777215);
          this.drawPulseAlongPath(pg, pts, (this.pulsePhase + 0.5) % 1, w.noisy ? 16096779 : baseColor);
        }
      });
      if (this.pendingWireStart) {
        const s = this.pendingWireStart;
        og.lineStyle(3, 3718648, 0.85);
        og.beginPath();
        og.moveTo(s.x, s.y);
        og.lineTo(this.pointerWorld.x, this.pointerWorld.y);
        og.strokePath();
        og.fillStyle(3718648, 0.35);
        og.fillCircle(s.x, s.y, 12);
      }
      if (!this.isTitleDemo && this.hoverTile && this.toolMode !== "wire" && this.toolMode !== "erase") {
        const spec = COMPONENT_CATALOG[this.toolMode];
        const canPlace = this.canPlaceAt(this.toolMode, this.hoverTile.gx, this.hoverTile.gy);
        const gx = this.boardX + this.hoverTile.gx * this.tileSize;
        const gy = this.boardY + this.hoverTile.gy * this.tileSize;
        const gw = spec.width * this.tileSize;
        const gh = spec.height * this.tileSize;
        og.fillStyle(canPlace ? 3718648 : 15680580, 0.18);
        og.fillRoundedRect(gx + 2, gy + 2, gw - 4, gh - 4, 8);
        og.lineStyle(2, canPlace ? 3718648 : 15680580, 0.9);
        og.strokeRoundedRect(gx + 2, gy + 2, gw - 4, gh - 4, 8);
      }
      if (!this.isTitleDemo && this.tutorialActive && this.currentLevel.tutorialSteps) {
        const step = this.currentLevel.tutorialSteps[this.tutorialStepIndex];
        const pulseAlpha = 0.55 + 0.45 * Math.sin(this.pulsePhase * Math.PI * 2);
        if (step?.highlightTile) {
          const ht = step.highlightTile;
          const hx = this.boardX + ht.gx * this.tileSize;
          const hy = this.boardY + ht.gy * this.tileSize;
          const hw = (ht.w ?? 1) * this.tileSize;
          const hh = (ht.h ?? 1) * this.tileSize;
          og.fillStyle(3718648, 0.14 * pulseAlpha);
          og.fillRoundedRect(hx + 2, hy + 2, hw - 4, hh - 4, 10);
          og.lineStyle(3, 3718648, pulseAlpha);
          og.strokeRoundedRect(hx + 2, hy + 2, hw - 4, hh - 4, 10);
        }
        if (step?.highlightWire) {
          const hw = step.highlightWire;
          const firstRelay = this.components.find((c) => c.kind === "relay");
          const fromId = hw.fromId === "__first_relay__" ? firstRelay?.id ?? "" : hw.fromId;
          const toId = hw.toId === "__first_relay__" ? firstRelay?.id ?? "" : hw.toId;
          const from = this.getPinPos(fromId, hw.fromPin);
          const to = this.getPinPos(toId, hw.toPin);
          if (from && to) {
            og.lineStyle(3, 3718648, 0.45 * pulseAlpha);
            og.beginPath();
            og.moveTo(from.x, from.y);
            og.lineTo(to.x, to.y);
            og.strokePath();
            og.lineStyle(3, 16436245, pulseAlpha);
            og.strokeCircle(from.x, from.y, 13 + 3 * pulseAlpha);
            og.strokeCircle(to.x, to.y, 13 + 3 * pulseAlpha);
          }
        }
      }
    }
    drawPulseAlongPath(g, pts, tNorm, color) {
      let totalLen = 0;
      const segLens = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
        segLens.push(d);
        totalLen += d;
      }
      if (totalLen <= 1) return;
      let target = tNorm * totalLen;
      for (let i = 0; i < segLens.length; i++) {
        if (target <= segLens[i] || i === segLens.length - 1) {
          const ratio = segLens[i] > 0 ? target / segLens[i] : 0;
          const px = pts[i].x + (pts[i + 1].x - pts[i].x) * ratio;
          const py = pts[i].y + (pts[i + 1].y - pts[i].y) * ratio;
          g.fillStyle(color, 0.95);
          g.fillCircle(px, py, 3.8);
          return;
        }
        target -= segLens[i];
      }
    }
    updateHoverTile(wx, wy) {
      const gx = Math.floor((wx - this.boardX) / this.tileSize);
      const gy = Math.floor((wy - this.boardY) / this.tileSize);
      if (gx >= 0 && gx < this.currentLevel.gridCols && gy >= 0 && gy < this.currentLevel.gridRows) {
        this.hoverTile = { gx, gy };
      } else {
        this.hoverTile = null;
      }
    }
    findPinAt(wx, wy) {
      const hitRadius = Math.max(18, this.tileSize * 0.28);
      let best = null;
      let bestDist = hitRadius;
      for (const p of this.pinHitZones) {
        const d = Math.hypot(wx - p.x, wy - p.y);
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
      return best;
    }
    findComponentAt(gx, gy) {
      for (const c of this.components) {
        const spec = COMPONENT_CATALOG[c.kind];
        if (gx >= c.gx && gx < c.gx + spec.width && gy >= c.gy && gy < c.gy + spec.height) {
          return c;
        }
      }
      return null;
    }
    findWireAt(wx, wy) {
      for (let idx = 0; idx < this.wires.length; idx++) {
        const w = this.wires[idx];
        const from = this.getPinPos(w.fromCompId, w.fromPinId);
        const to = this.getPinPos(w.toCompId, w.toPinId);
        if (!from || !to) continue;
        const pts = this.computeManhattanPoints(from.x, from.y, to.x, to.y, idx);
        for (let i = 0; i < pts.length - 1; i++) {
          if (this.pointToSegmentDist(wx, wy, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) < 10) {
            return w;
          }
        }
      }
      return null;
    }
    pointToSegmentDist(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return Math.hypot(px - x1, py - y1);
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }
    canPlaceAt(kind, gx, gy) {
      const spec = COMPONENT_CATALOG[kind];
      if (gx < 1 || gy < 0 || gx + spec.width > this.currentLevel.gridCols - 1 || gy + spec.height > this.currentLevel.gridRows) {
        return false;
      }
      for (let x = gx; x < gx + spec.width; x++) {
        for (let y = gy; y < gy + spec.height; y++) {
          if (this.findComponentAt(x, y)) return false;
        }
      }
      return true;
    }
    handleRightClick(wx, wy) {
      if (this.pendingWireStart) {
        this.pendingWireStart = null;
        return;
      }
      this.eraseAt(wx, wy);
    }
    eraseAt(wx, wy) {
      const gx = Math.floor((wx - this.boardX) / this.tileSize);
      const gy = Math.floor((wy - this.boardY) / this.tileSize);
      const comp = this.findComponentAt(gx, gy);
      if (comp && !comp.locked) {
        this.components = this.components.filter((c) => c.id !== comp.id);
        this.wires = this.wires.filter((w) => w.fromCompId !== comp.id && w.toCompId !== comp.id);
        this.audio?.playErase();
        this.recomputeLiveState();
        this.rebuildComponentVisuals();
        this.bus.emit("stateChanged");
        return;
      }
      const wire = this.findWireAt(wx, wy);
      if (wire) {
        this.wires = this.wires.filter((w) => w.id !== wire.id);
        this.audio?.playErase();
        this.recomputeLiveState();
        this.rebuildComponentVisuals();
        this.bus.emit("stateChanged");
      }
    }
    handleBoardClick(wx, wy) {
      if (this.simRunning) {
        this.stopSimulation();
      }
      if (this.toolMode === "erase") {
        this.eraseAt(wx, wy);
        return;
      }
      const pin = this.findPinAt(wx, wy);
      if (pin && (this.toolMode === "wire" || this.pendingWireStart !== null)) {
        this.handlePinClick(pin);
        return;
      }
      const gx = Math.floor((wx - this.boardX) / this.tileSize);
      const gy = Math.floor((wy - this.boardY) / this.tileSize);
      const hitComp = this.findComponentAt(gx, gy);
      if (hitComp && hitComp.kind === "input" && this.toolMode === "wire" && !this.pendingWireStart) {
        this.manualInputs[hitComp.id] = !this.manualInputs[hitComp.id];
        this.audio?.playSwitchTick(this.currentLevel.era, this.manualInputs[hitComp.id]);
        this.recomputeLiveState();
        this.rebuildComponentVisuals();
        this.bus.emit("stateChanged");
        return;
      }
      if (this.toolMode === "wire") {
        if (this.pendingWireStart) {
          this.pendingWireStart = null;
          return;
        }
        const wire = this.findWireAt(wx, wy);
        if (wire) {
          this.wires = this.wires.filter((w) => w.id !== wire.id);
          this.audio?.playErase();
          this.recomputeLiveState();
          this.rebuildComponentVisuals();
          this.bus.emit("stateChanged");
        }
        return;
      }
      const kind = this.toolMode;
      if (this.canPlaceAt(kind, gx, gy)) {
        const newComp = {
          id: `c_${this.compIdSeq++}`,
          kind,
          gx,
          gy
        };
        this.components.push(newComp);
        this.audio?.playPlace(this.currentLevel.era);
        if (this.tutorialActive && this.tutorialStepIndex === 1) {
          this.toolMode = "wire";
        }
        this.recomputeLiveState();
        this.rebuildComponentVisuals();
        this.checkTutorialAdvance();
        this.bus.emit("stateChanged");
      } else {
        this.audio?.playError();
        this.bus.emit("statusMessage", "Place components on open inner board tiles.", "warn");
      }
    }
    handlePinClick(pin) {
      if (!this.pendingWireStart) {
        this.pendingWireStart = pin;
        this.audio?.playWireSnap();
        return;
      }
      const start = this.pendingWireStart;
      this.pendingWireStart = null;
      if (start.compId === pin.compId) {
        return;
      }
      if (start.dir === pin.dir) {
        this.audio?.playError();
        this.bus.emit("statusMessage", "Connect an Output pin (blue) to an Input pin (amber)!", "warn");
        return;
      }
      const from = start.dir === "out" ? start : pin;
      const to = start.dir === "in" ? start : pin;
      const exists = this.wires.some(
        (w) => w.fromCompId === from.compId && w.fromPinId === from.pinId && w.toCompId === to.compId && w.toPinId === to.pinId
      );
      if (exists) {
        this.bus.emit("statusMessage", "Wire already connected there.", "info");
        return;
      }
      this.wires.push({
        id: `w_${this.wireIdSeq++}`,
        fromCompId: from.compId,
        fromPinId: from.pinId,
        toCompId: to.compId,
        toPinId: to.pinId
      });
      this.audio?.playWireSnap();
      this.recomputeLiveState();
      this.rebuildComponentVisuals();
      this.checkTutorialAdvance();
      this.bus.emit("stateChanged");
    }
    recomputeLiveState() {
      evaluateSingleStep(this.components, this.wires, this.manualInputs, false);
      const full = evaluateFullTruthTable(this.currentLevel, this.components, this.wires, this.overclocked);
      this.lastMetrics = full.metrics;
      evaluateSingleStep(this.components, this.wires, this.manualInputs, false);
    }
    checkTutorialAdvance() {
      if (!this.tutorialActive || !this.currentLevel.tutorialSteps) return;
      const steps = this.currentLevel.tutorialSteps;
      let idx = this.tutorialStepIndex;
      const firstRelay = this.components.find((c) => c.kind === "relay");
      const hasWire = (fromId, fromPin, toId, toPin) => this.wires.some(
        (w) => w.fromCompId === fromId && w.fromPinId === fromPin && w.toCompId === toId && w.toPinId === toPin
      );
      if (idx === 0 && (this.toolMode === "relay" || firstRelay)) idx = 1;
      if (idx === 1 && firstRelay) idx = 2;
      if (idx === 2 && firstRelay && hasWire("in_a", "out", firstRelay.id, "coil")) idx = 3;
      if (idx === 3 && firstRelay && hasWire("vcc_1", "out", firstRelay.id, "in")) idx = 4;
      if (idx === 4 && firstRelay && hasWire(firstRelay.id, "out", "out_y", "in")) idx = 5;
      if (idx !== this.tutorialStepIndex && idx < steps.length) {
        this.tutorialStepIndex = idx;
        this.bus.emit("tutorialProgress", idx);
      }
    }
    getEraAccentHex() {
      return ERAS[this.currentLevel.era].accentHex;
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

  // src/systems/audio.ts
  var SwitchyardAudio = class {
    mgr;
    bgmLoaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.55,
        muteStorageKey: "silicon_switchyard_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async initAssets() {
      if (this.bgmLoaded) return;
      try {
        const res = await this.mgr.load({ bgm: "assets/audio/bgm_switchyard.mp3" });
        this.bgmLoaded = res.loaded.includes("bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 900 });
      }
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      if (!muted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    /** Synthesize era-authentic SFX directly on AudioManager's context -> sfxGain */
    getOut() {
      if (this.mgr.isMuted()) return null;
      const ctx = this.mgr.context;
      const gain = this.mgr.sfxGain;
      if (!ctx || !gain || ctx.state !== "running") return null;
      return { ctx, gain };
    }
    playPlace(era) {
      const out = this.getOut();
      if (!out) return;
      const { ctx, gain } = out;
      const now = ctx.currentTime;
      if (era === "relay") {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.08);
        env.gain.setValueAtTime(0.32, now);
        env.gain.exponentialRampToValueAtTime(1e-3, now + 0.09);
        osc.connect(env).connect(gain);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (era === "tube") {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(280, now + 0.09);
        env.gain.setValueAtTime(0.24, now);
        env.gain.exponentialRampToValueAtTime(1e-3, now + 0.11);
        osc.connect(env).connect(gain);
        osc.start(now);
        osc.stop(now + 0.12);
      } else {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(1320, now + 0.045);
        env.gain.setValueAtTime(0.2, now);
        env.gain.exponentialRampToValueAtTime(1e-3, now + 0.055);
        osc.connect(env).connect(gain);
        osc.start(now);
        osc.stop(now + 0.06);
      }
    }
    playWireSnap() {
      const out = this.getOut();
      if (!out) return;
      const { ctx, gain } = out;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.05);
      env.gain.setValueAtTime(0.22, now);
      env.gain.exponentialRampToValueAtTime(1e-3, now + 0.065);
      osc.connect(env).connect(gain);
      osc.start(now);
      osc.stop(now + 0.07);
    }
    playErase() {
      const out = this.getOut();
      if (!out) return;
      const { ctx, gain } = out;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.07);
      env.gain.setValueAtTime(0.14, now);
      env.gain.exponentialRampToValueAtTime(1e-3, now + 0.08);
      osc.connect(env).connect(gain);
      osc.start(now);
      osc.stop(now + 0.09);
    }
    playSwitchTick(era, on) {
      const out = this.getOut();
      if (!out) return;
      const { ctx, gain } = out;
      const now = ctx.currentTime;
      if (era === "relay") {
        const bufLen = Math.floor(ctx.sampleRate * 0.035);
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) {
          const decay = Math.exp(-i / (bufLen * 0.25));
          data[i] = (Math.random() * 2 - 1) * decay;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = on ? 1600 : 1100;
        filter.Q.value = 3.2;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.42, now);
        env.gain.exponentialRampToValueAtTime(1e-3, now + 0.04);
        noise.connect(filter).connect(env).connect(gain);
        noise.start(now);
      } else if (era === "tube") {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(on ? 330 : 247, now);
        env.gain.setValueAtTime(0.16, now);
        env.gain.exponentialRampToValueAtTime(1e-3, now + 0.085);
        osc.connect(env).connect(gain);
        osc.start(now);
        osc.stop(now + 0.09);
      } else {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(on ? 1240 : 920, now);
        env.gain.setValueAtTime(0.13, now);
        env.gain.exponentialRampToValueAtTime(1e-3, now + 0.035);
        osc.connect(env).connect(gain);
        osc.start(now);
        osc.stop(now + 0.04);
      }
    }
    playRowPass() {
      const out = this.getOut();
      if (!out) return;
      const { ctx, gain } = out;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.055);
      env.gain.setValueAtTime(0.18, now);
      env.gain.exponentialRampToValueAtTime(1e-3, now + 0.16);
      osc.connect(env).connect(gain);
      osc.start(now);
      osc.stop(now + 0.18);
    }
    playError() {
      const out = this.getOut();
      if (!out) return;
      const { ctx, gain } = out;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.linearRampToValueAtTime(145, now + 0.18);
      env.gain.setValueAtTime(0.18, now);
      env.gain.exponentialRampToValueAtTime(1e-3, now + 0.22);
      osc.connect(env).connect(gain);
      osc.start(now);
      osc.stop(now + 0.24);
    }
    playVictory() {
      const out = this.getOut();
      if (!out) return;
      const { ctx, gain } = out;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.085;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        env.gain.setValueAtTime(0.22, t);
        env.gain.exponentialRampToValueAtTime(1e-3, t + 0.34);
        osc.connect(env).connect(gain);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }
  };

  // src/systems/storage.ts
  var SAVE_KEY = "silicon_switchyard_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedLevel: 1,
    levelStars: {},
    levelBestScore: {},
    seenConcepts: [],
    tutorialCompleted: false,
    totalScore: 0
  };
  async function hydrateSave() {
    try {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      if (!raw || typeof raw !== "object") {
        return structuredClone(DEFAULT_SAVE);
      }
      return {
        schemaVersion: 1,
        unlockedLevel: typeof raw.unlockedLevel === "number" && Number.isFinite(raw.unlockedLevel) && raw.unlockedLevel >= 1 ? Math.min(8, Math.floor(raw.unlockedLevel)) : 1,
        levelStars: raw.levelStars && typeof raw.levelStars === "object" ? { ...raw.levelStars } : {},
        levelBestScore: raw.levelBestScore && typeof raw.levelBestScore === "object" ? { ...raw.levelBestScore } : {},
        seenConcepts: Array.isArray(raw.seenConcepts) ? [...raw.seenConcepts] : [],
        tutorialCompleted: Boolean(raw.tutorialCompleted),
        totalScore: typeof raw.totalScore === "number" && Number.isFinite(raw.totalScore) ? raw.totalScore : 0
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }
  async function persistSave(data) {
    try {
      await saveState(SAVE_KEY, data);
    } catch {
    }
  }
  function attachAutoSave(getSnapshot) {
    return registerAutoSave(() => getSnapshot(), { key: SAVE_KEY, intervalMs: 15e3 });
  }

  // src/ui/HudController.ts
  var HudController = class {
    scene;
    audio;
    save;
    titleOverlay;
    hudRoot;
    levelBadgeEl;
    eraBadgeEl;
    speedValEl;
    areaMeterEl;
    powerMeterEl;
    heatMeterEl;
    objectiveTextEl;
    truthTableBodyEl;
    paletteBarEl;
    statusToastEl;
    tutorialBannerEl;
    tutorialTitleEl;
    tutorialDescEl;
    runBtn;
    stepBtn;
    resetBtn;
    overclockBtn;
    muteBtn;
    truthToggleBtn;
    rightPanelEl;
    // Modals
    modalBackdrop;
    modalTitle;
    modalBadge;
    modalBody;
    modalActions;
    statusTimeout = null;
    screen = "title";
    conceptQueue = [];
    constructor(scene, audio, save) {
      this.scene = scene;
      this.audio = audio;
      this.save = save;
      this.titleOverlay = document.getElementById("title-overlay");
      this.hudRoot = document.getElementById("hud-root");
      this.levelBadgeEl = document.getElementById("hud-level-badge");
      this.eraBadgeEl = document.getElementById("hud-era-badge");
      this.speedValEl = document.getElementById("hud-speed-val");
      this.areaMeterEl = document.getElementById("meter-area");
      this.powerMeterEl = document.getElementById("meter-power");
      this.heatMeterEl = document.getElementById("meter-heat");
      this.objectiveTextEl = document.getElementById("objective-text");
      this.truthTableBodyEl = document.getElementById("truth-table-body");
      this.paletteBarEl = document.getElementById("palette-bar");
      this.statusToastEl = document.getElementById("status-toast");
      this.tutorialBannerEl = document.getElementById("tutorial-banner");
      this.tutorialTitleEl = document.getElementById("tutorial-title");
      this.tutorialDescEl = document.getElementById("tutorial-desc");
      this.runBtn = document.getElementById("btn-run");
      this.stepBtn = document.getElementById("btn-step");
      this.resetBtn = document.getElementById("btn-reset");
      this.overclockBtn = document.getElementById("btn-overclock");
      this.muteBtn = document.getElementById("btn-mute");
      this.truthToggleBtn = document.getElementById("btn-truth-toggle");
      this.rightPanelEl = document.getElementById("right-panel");
      this.modalBackdrop = document.getElementById("modal-backdrop");
      this.modalTitle = document.getElementById("modal-title");
      this.modalBadge = document.getElementById("modal-badge");
      this.modalBody = document.getElementById("modal-body");
      this.modalActions = document.getElementById("modal-actions");
      this.bindControls();
      this.bindSceneEvents();
      this.updateMuteLabel();
    }
    bindControls() {
      const startBtn = document.getElementById("btn-start-game");
      startBtn?.addEventListener("click", () => this.startGame());
      this.runBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        if (this.scene.simRunning) {
          this.scene.stopSimulation();
        } else {
          this.scene.startTruthTableRun();
        }
      });
      this.stepBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.scene.stepTruthTable();
      });
      this.resetBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.scene.resetBoard();
      });
      this.overclockBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.scene.setOverclock(!this.scene.overclocked);
      });
      this.muteBtn.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteLabel();
      });
      document.getElementById("btn-levels")?.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.openLevelSelector();
      });
      document.getElementById("btn-glossary")?.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.openGlossary();
      });
      document.getElementById("btn-tutorial-skip")?.addEventListener("click", () => {
        this.scene.tutorialActive = false;
        this.save.tutorialCompleted = true;
        void persistSave(this.save);
        this.renderTutorial();
      });
      this.truthToggleBtn.addEventListener("click", () => {
        this.rightPanelEl.classList.toggle("drawer-open");
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen !== "playing") return;
        if (e.key === "Escape") {
          if (!this.modalBackdrop.classList.contains("hidden")) {
            this.closeModal();
          } else {
            this.scene.setTool("wire");
          }
        } else if (e.key === "w" || e.key === "W") {
          this.scene.setTool("wire");
        } else if (e.key === "e" || e.key === "E" || e.key === "Backspace") {
          this.scene.setTool("erase");
        } else if (e.key === " " && this.modalBackdrop.classList.contains("hidden")) {
          e.preventDefault();
          if (this.scene.simRunning) this.scene.stopSimulation();
          else this.scene.startTruthTableRun();
        }
      });
    }
    bindSceneEvents() {
      this.scene.bus.on("levelLoaded", (level) => {
        this.renderPalette(level);
        this.renderHud();
        this.renderTutorial();
        if (this.screen === "playing") {
          this.queueUnseenConcepts(level);
        }
      });
      this.scene.bus.on("stateChanged", () => {
        this.renderHud();
        this.renderTutorial();
      });
      this.scene.bus.on("tutorialProgress", () => {
        this.renderTutorial();
      });
      this.scene.bus.on("statusMessage", (msg, tone) => {
        this.showToast(msg, tone);
      });
      this.scene.bus.on("testFinished", (metrics, _rows) => {
        this.renderHud();
        if (metrics.allPassed) {
          this.recordLevelVictory(metrics);
          this.openVictoryModal(metrics);
        }
      });
    }
    startGame() {
      this.audio.unlockAndStartBgm();
      this.screen = "playing";
      this.titleOverlay.classList.add("hidden");
      this.hudRoot.classList.remove("hidden");
      this.scene.setTitleDemoMode(false);
      const startLvl = Math.min(this.save.unlockedLevel, 1);
      this.scene.loadLevel(startLvl, !this.save.tutorialCompleted && startLvl === 1);
    }
    dismissModal() {
      this.closeModal();
    }
    updateMuteLabel() {
      const muted = this.audio.isMuted();
      this.muteBtn.textContent = muted ? "\u{1F507} OFF" : "\u{1F50A} SFX";
      this.muteBtn.setAttribute("aria-pressed", String(muted));
    }
    showToast(msg, tone) {
      this.statusToastEl.textContent = msg;
      this.statusToastEl.className = `status-toast visible tone-${tone}`;
      if (this.statusTimeout !== null) {
        window.clearTimeout(this.statusTimeout);
      }
      this.statusTimeout = window.setTimeout(() => {
        this.statusToastEl.classList.remove("visible");
      }, 3200);
    }
    renderPalette(level) {
      this.paletteBarEl.innerHTML = "";
      const makeToolBtn = (mode, label, sub, iconHtml, vocabKey) => {
        const wrap = document.createElement("div");
        wrap.className = "palette-item";
        wrap.dataset.tool = mode;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "palette-btn";
        btn.innerHTML = `
        <span class="pal-icon">${iconHtml}</span>
        <span class="pal-text">
          <span class="pal-name">${label}</span>
          <span class="pal-sub">${sub}</span>
        </span>
      `;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.scene.setTool(mode);
        });
        wrap.appendChild(btn);
        if (vocabKey) {
          const infoBtn = document.createElement("button");
          infoBtn.type = "button";
          infoBtn.className = "pal-info-btn";
          infoBtn.title = `Learn about ${label}`;
          infoBtn.textContent = "?";
          infoBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            this.openVocabCard(vocabKey);
          });
          wrap.appendChild(infoBtn);
        }
        this.paletteBarEl.appendChild(wrap);
      };
      makeToolBtn("wire", "Wire", "Click pins", '<span class="glyph-wire">\u26A1</span>');
      makeToolBtn("erase", "Remove", "Right-click", '<span class="glyph-erase">\u2715</span>');
      for (const kind of level.allowedComponents) {
        const spec = COMPONENT_CATALOG[kind];
        const sizeStr = `${spec.width}\xD7${spec.height}`;
        const statStr = spec.coolingC ? `-${spec.coolingC}\xB0C` : `${sizeStr} \u2022 ${spec.powerW}W \u2022 ${spec.heatC}\xB0C`;
        const imgHtml = `<img src="assets/sprites/${spec.spriteKey}.png" alt="${spec.shortName}" />`;
        makeToolBtn(kind, spec.shortName, statStr, imgHtml, spec.vocabKey);
      }
    }
    renderHud() {
      const level = this.scene.currentLevel;
      const era = ERAS[level.era];
      const m = this.scene.lastMetrics;
      if (!m) return;
      this.levelBadgeEl.textContent = `L${level.id}: ${level.title}`;
      this.eraBadgeEl.textContent = era.shortName;
      this.eraBadgeEl.style.borderColor = era.accentHex;
      this.eraBadgeEl.style.color = era.accentHex;
      this.speedValEl.textContent = m.speedFormatted;
      this.areaMeterEl.innerHTML = `<span class="m-lbl">AREA</span><span class="m-val">${m.areaUsed}/${level.maxArea}</span>`;
      this.areaMeterEl.classList.toggle("over", !m.areaOk);
      this.powerMeterEl.innerHTML = `<span class="m-lbl">POWER</span><span class="m-val">${m.powerW}/${level.maxPowerW}W</span>`;
      this.powerMeterEl.classList.toggle("over", !m.powerOk);
      this.heatMeterEl.innerHTML = `<span class="m-lbl">HEAT</span><span class="m-val">${m.totalHeatC}/${level.maxHeatC}\xB0C</span>`;
      this.heatMeterEl.classList.toggle("over", !m.heatOk);
      this.objectiveTextEl.textContent = level.objective;
      if (level.allowOverclock) {
        this.overclockBtn.classList.remove("hidden");
        this.overclockBtn.classList.toggle("active", this.scene.overclocked);
        this.overclockBtn.textContent = this.scene.overclocked ? "\u26A1 OC 2\xD7 ON" : "\u26A1 OC 1\xD7";
      } else {
        this.overclockBtn.classList.add("hidden");
      }
      this.runBtn.textContent = this.scene.simRunning ? "\u25A0 STOP" : "\u25B6 RUN TEST";
      this.runBtn.classList.toggle("running", this.scene.simRunning);
      const items = this.paletteBarEl.querySelectorAll(".palette-item");
      items.forEach((el) => {
        const tool = el.dataset.tool;
        el.classList.toggle("selected", tool === this.scene.toolMode);
      });
      this.renderTruthTable(level);
    }
    renderTruthTable(level) {
      const inputTerms = level.fixedTerminals.filter((t) => t.kind === "input");
      const outputTerms = level.fixedTerminals.filter((t) => t.kind === "output");
      let html = "<thead><tr>";
      for (const inp of inputTerms) {
        html += `<th>${inp.label.replace(" \u26A1", "")}</th>`;
      }
      for (const out of outputTerms) {
        html += `<th>${out.label}</th>`;
      }
      html += "<th>OK</th></tr></thead><tbody>";
      level.truthTable.forEach((row, idx) => {
        const res = this.scene.lastRowResults[idx];
        const activeClass = this.scene.simRowIndex === idx ? "row-active" : "";
        const passClass = res ? res.passed ? "row-pass" : "row-fail" : "";
        html += `<tr class="${activeClass} ${passClass}">`;
        for (const inp of inputTerms) {
          const v = row.inputs[inp.id] ? "1" : "0";
          html += `<td class="bit-${v}">${v}</td>`;
        }
        for (const out of outputTerms) {
          const exp = row.expected[out.id] ? "1" : "0";
          html += `<td class="bit-${exp}">${exp}</td>`;
        }
        const statusGlyph = res ? res.noiseGlitch ? "\u26A1" : res.passed ? "\u2713" : "\u2717" : "\u2022";
        html += `<td class="status-cell">${statusGlyph}</td></tr>`;
      });
      html += "</tbody>";
      this.truthTableBodyEl.innerHTML = html;
    }
    renderTutorial() {
      const steps = this.scene.currentLevel.tutorialSteps;
      if (!this.scene.tutorialActive || !steps || this.screen !== "playing") {
        this.tutorialBannerEl.classList.add("hidden");
        this.clearToolHighlights();
        return;
      }
      const step = steps[this.scene.tutorialStepIndex];
      if (!step) {
        this.tutorialBannerEl.classList.add("hidden");
        this.clearToolHighlights();
        return;
      }
      this.tutorialBannerEl.classList.remove("hidden");
      this.tutorialTitleEl.textContent = step.title;
      this.tutorialDescEl.textContent = step.instruction;
      this.clearToolHighlights();
      if (step.highlightTool === "run") {
        this.runBtn.classList.add("tutorial-pulse");
      } else if (step.highlightTool) {
        const el = this.paletteBarEl.querySelector(`.palette-item[data-tool="${step.highlightTool}"]`);
        el?.classList.add("tutorial-pulse");
      }
    }
    clearToolHighlights() {
      this.runBtn.classList.remove("tutorial-pulse");
      this.paletteBarEl.querySelectorAll(".tutorial-pulse").forEach((el) => el.classList.remove("tutorial-pulse"));
    }
    queueUnseenConcepts(level) {
      const unseen = level.conceptIds.filter((id) => !this.save.seenConcepts.includes(id));
      if (unseen.length === 0) return;
      this.conceptQueue.push(...unseen);
      if (this.modalBackdrop.classList.contains("hidden")) {
        this.showNextQueuedConcept();
      }
    }
    showNextQueuedConcept() {
      const nextId = this.conceptQueue.shift();
      if (!nextId) return;
      const popup = CONCEPT_POPUPS[nextId];
      if (!popup) return;
      if (!this.save.seenConcepts.includes(nextId)) {
        this.save.seenConcepts.push(nextId);
        void persistSave(this.save);
      }
      this.modalBadge.textContent = popup.badge;
      this.modalTitle.textContent = popup.title;
      const termsHtml = popup.keyTerms.map((k) => {
        const v = VOCABULARY.find((e) => e.key === k);
        return v ? `<div class="concept-term"><strong>${v.term}:</strong> ${v.simpleDef}</div>` : "";
      }).join("");
      this.modalBody.innerHTML = `
      <p class="modal-lead">${popup.body}</p>
      <div class="real-world-box">${popup.realWorld}</div>
      ${termsHtml ? `<div class="concept-terms-wrap">${termsHtml}</div>` : ""}
    `;
      this.modalActions.innerHTML = "";
      const okBtn = document.createElement("button");
      okBtn.type = "button";
      okBtn.className = "btn-primary";
      okBtn.textContent = "Got It \u2014 Let's Build!";
      okBtn.addEventListener("click", () => {
        this.closeModal();
        this.showNextQueuedConcept();
      });
      this.modalActions.appendChild(okBtn);
      this.modalBackdrop.classList.remove("hidden");
    }
    openVocabCard(vocabKey) {
      const entry = VOCABULARY.find((v) => v.key === vocabKey);
      if (!entry) return;
      this.modalBadge.textContent = `GLOSSARY \u2022 ${entry.era}`;
      this.modalTitle.textContent = entry.term;
      this.modalBody.innerHTML = `
      <p class="modal-lead">${entry.simpleDef}</p>
      <div class="real-world-box"><strong>Everyday Example:</strong> ${entry.example}</div>
    `;
      this.modalActions.innerHTML = "";
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "btn-primary";
      closeBtn.textContent = "Close";
      closeBtn.addEventListener("click", () => this.closeModal());
      this.modalActions.appendChild(closeBtn);
      this.modalBackdrop.classList.remove("hidden");
    }
    openGlossary() {
      this.modalBadge.textContent = "K\u201312 HARDWARE GLOSSARY";
      this.modalTitle.textContent = "Circuit & Computer Vocabulary";
      const cards = VOCABULARY.map(
        (v) => `
      <div class="glossary-card">
        <div class="glossary-head">
          <span class="glossary-term">${v.term}</span>
          <span class="glossary-era">${v.era}</span>
        </div>
        <p class="glossary-def">${v.simpleDef}</p>
        <p class="glossary-ex"><em>Example:</em> ${v.example}</p>
      </div>
    `
      ).join("");
      this.modalBody.innerHTML = `<div class="glossary-grid">${cards}</div>`;
      this.modalActions.innerHTML = "";
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "btn-primary";
      closeBtn.textContent = "Back to Board";
      closeBtn.addEventListener("click", () => this.closeModal());
      this.modalActions.appendChild(closeBtn);
      this.modalBackdrop.classList.remove("hidden");
    }
    openLevelSelector() {
      this.modalBadge.textContent = "HARDWARE EVOLUTION CAMPAIGN";
      this.modalTitle.textContent = "Select Switchyard Level";
      const list = document.createElement("div");
      list.className = "level-grid";
      for (const lvl of LEVELS) {
        const unlocked = lvl.id <= this.save.unlockedLevel;
        const stars = this.save.levelStars[lvl.id] ?? 0;
        const era = ERAS[lvl.era];
        const card = document.createElement("button");
        card.type = "button";
        card.className = `level-card ${lvl.id === this.scene.currentLevel.id ? "current" : ""} ${unlocked ? "" : "locked"}`;
        card.disabled = !unlocked;
        card.innerHTML = `
        <div class="lc-top">
          <span class="lc-num">L${lvl.id}</span>
          <span class="lc-era" style="color:${era.accentHex}">${era.shortName}</span>
        </div>
        <div class="lc-title">${lvl.title}</div>
        <div class="lc-stars">${unlocked ? "\u2605".repeat(stars) + "\u2606".repeat(3 - stars) : "\u{1F512} Locked"}</div>
      `;
        card.addEventListener("click", () => {
          this.closeModal();
          this.scene.loadLevel(lvl.id, lvl.id === 1 && !this.save.tutorialCompleted);
        });
        list.appendChild(card);
      }
      this.modalBody.innerHTML = "";
      this.modalBody.appendChild(list);
      this.modalActions.innerHTML = "";
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "btn-secondary";
      closeBtn.textContent = "Close";
      closeBtn.addEventListener("click", () => this.closeModal());
      this.modalActions.appendChild(closeBtn);
      this.modalBackdrop.classList.remove("hidden");
    }
    recordLevelVictory(metrics) {
      const lvlId = this.scene.currentLevel.id;
      const prevStars = this.save.levelStars[lvlId] ?? 0;
      this.save.levelStars[lvlId] = Math.max(prevStars, metrics.stars);
      const score = metrics.stars * 500 + (metrics.overclocked ? 300 : 0) + Math.max(0, (this.scene.currentLevel.maxArea - metrics.areaUsed) * 50);
      const prevBest = this.save.levelBestScore[lvlId] ?? 0;
      if (score > prevBest) {
        this.save.levelBestScore[lvlId] = score;
      }
      this.save.totalScore = Object.values(this.save.levelBestScore).reduce((a, b) => a + b, 0);
      if (lvlId === 1) this.save.tutorialCompleted = true;
      if (lvlId >= this.save.unlockedLevel && lvlId < LEVELS.length) {
        this.save.unlockedLevel = lvlId + 1;
      }
      void persistSave(this.save);
    }
    openVictoryModal(metrics) {
      const level = this.scene.currentLevel;
      const nextLevel = LEVELS.find((l) => l.id === level.id + 1);
      const speedRatio = Math.max(1, Math.round(metrics.speedHz / 15));
      this.modalBadge.textContent = `LEVEL ${level.id} VERIFIED!`;
      this.modalTitle.textContent = `${level.title} \u2014 ${"\u2605".repeat(metrics.stars)}${"\u2606".repeat(3 - metrics.stars)}`;
      this.modalBody.innerHTML = `
      <div class="victory-stats">
        <div class="v-stat"><span class="v-lbl">Switching Speed</span><span class="v-val">${metrics.speedFormatted}</span></div>
        <div class="v-stat"><span class="v-lbl">Board Area</span><span class="v-val">${metrics.areaUsed} / ${level.maxArea}</span></div>
        <div class="v-stat"><span class="v-lbl">Power Draw</span><span class="v-val">${metrics.powerW}W</span></div>
        <div class="v-stat"><span class="v-lbl">Thermal Load</span><span class="v-val">${metrics.totalHeatC}\xB0C</span></div>
      </div>
      <div class="real-world-box">
        ${speedRatio > 1 ? `<strong>Speed Leap:</strong> Your circuit switches <strong>${speedRatio.toLocaleString()}\xD7 faster</strong> than a 1940s electromagnetic relay!<br/>` : ""}
        ${level.realWorldNote}
      </div>
    `;
      this.modalActions.innerHTML = "";
      const replayBtn = document.createElement("button");
      replayBtn.type = "button";
      replayBtn.className = "btn-secondary";
      replayBtn.textContent = "Optimize Layout";
      replayBtn.addEventListener("click", () => this.closeModal());
      this.modalActions.appendChild(replayBtn);
      if (nextLevel) {
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "btn-primary";
        nextBtn.textContent = `Next: L${nextLevel.id} ${nextLevel.title} \u2192`;
        nextBtn.addEventListener("click", () => {
          this.closeModal();
          this.scene.loadLevel(nextLevel.id, false);
        });
        this.modalActions.appendChild(nextBtn);
      } else {
        const doneBtn = document.createElement("button");
        doneBtn.type = "button";
        doneBtn.className = "btn-primary";
        doneBtn.textContent = "Campaign Complete! Levels";
        doneBtn.addEventListener("click", () => {
          this.closeModal();
          this.openLevelSelector();
        });
        this.modalActions.appendChild(doneBtn);
      }
      this.modalBackdrop.classList.remove("hidden");
    }
    closeModal() {
      this.modalBackdrop.classList.add("hidden");
    }
  };

  // src/main.ts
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
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new SwitchyardAudio();
    void audio.initAssets();
    const save = await hydrateSave();
    attachAutoSave(() => save);
    const scene = new SwitchyardScene();
    scene.audio = audio;
    const parent = document.getElementById("game-container");
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#070d19",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: "100%",
        height: "100%"
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      },
      scene: [scene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    const hud = new HudController(scene, audio, save);
    const startBtn = document.getElementById("btn-start-game");
    if (startBtn) {
      startBtn.disabled = false;
    }
    window.game = {
      get state() {
        return {
          screen: hud.screen,
          score: save.totalScore,
          lives: 3,
          levelId: scene.currentLevel.id,
          era: scene.currentLevel.era,
          simRunning: scene.simRunning,
          overclocked: scene.overclocked,
          placedCount: scene.components.filter((c) => !c.locked).length,
          wireCount: scene.wires.length,
          metrics: scene.lastMetrics,
          player: { x: 0, y: 0 }
        };
      },
      sim(seconds) {
        scene.advanceSimBySeconds(seconds);
      },
      pause() {
        game.scene.pause("SwitchyardScene");
      },
      resume() {
        game.scene.resume("SwitchyardScene");
      },
      startGame() {
        hud.startGame();
      },
      loadLevel(levelId) {
        if (hud.screen === "title") hud.startGame();
        scene.loadLevel(levelId, false);
      },
      runTest() {
        scene.startTruthTableRun();
      },
      stepTest() {
        scene.stepTruthTable();
      },
      resetBoard() {
        scene.resetBoard();
      },
      dismissModal() {
        hud.dismissModal();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWRKZUhOSy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL1N3aXRjaHlhcmRTY2VuZS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9kYXRhL2NhdGFsb2cudHMiLCAiLi4vc3JjL2RhdGEvbGV2ZWxzLnRzIiwgIi4uL3NyYy9zeXN0ZW1zL3NpbXVsYXRvci50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL3N5c3RlbXMvYXVkaW8udHMiLCAiLi4vc3JjL3N5c3RlbXMvc3RvcmFnZS50cyIsICIuLi9zcmMvdWkvSHVkQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgU3dpdGNoeWFyZFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvU3dpdGNoeWFyZFNjZW5lJztcbmltcG9ydCB7IFN3aXRjaHlhcmRBdWRpbyB9IGZyb20gJy4vc3lzdGVtcy9hdWRpbyc7XG5pbXBvcnQgeyBhdHRhY2hBdXRvU2F2ZSwgaHlkcmF0ZVNhdmUgfSBmcm9tICcuL3N5c3RlbXMvc3RvcmFnZSc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcbmltcG9ydCB0eXBlIHsgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgdW5rbm93biBhcyB7IHJlbmRlck5vZGVzPzogeyBnZXROb2RlPzogKGs6IHN0cmluZykgPT4gYW55IH0gfSk/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJyk7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJyk7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAodGhpczogYW55LCBjdHg6IGFueSwgZ286IGFueSwgZWw6IGFueSkge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJlxuICAgICAgZi52MCA9PT0gMSAmJlxuICAgICAgZi51MSA9PT0gMSAmJlxuICAgICAgZi52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGJ1bmRsZWQgb2ZmbGluZSBmb250cyBiZWZvcmUgcmVuZGVyaW5nIENhbnZhcy9QaGFzZXIgdGV4dFxuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCBBUEkgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IFN3aXRjaHlhcmRBdWRpbygpO1xuICB2b2lkIGF1ZGlvLmluaXRBc3NldHMoKTtcblxuICBjb25zdCBzYXZlOiBTYXZlRGF0YSA9IGF3YWl0IGh5ZHJhdGVTYXZlKCk7XG4gIGF0dGFjaEF1dG9TYXZlKCgpID0+IHNhdmUpO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IFN3aXRjaHlhcmRTY2VuZSgpO1xuICBzY2VuZS5hdWRpbyA9IGF1ZGlvO1xuXG4gIGNvbnN0IHBhcmVudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNvbnRhaW5lcicpITtcbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50LFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDcwZDE5JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiAnMTAwJScsXG4gICAgICBoZWlnaHQ6ICcxMDAlJyxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0LFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICBjb25zdCBodWQgPSBuZXcgSHVkQ29udHJvbGxlcihzY2VuZSwgYXVkaW8sIHNhdmUpO1xuXG4gIC8vIEVuYWJsZSBTdGFydCBidXR0b24gb25jZSBQaGFzZXIgc2NlbmUgaXMgcmVhZHlcbiAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LWdhbWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCB8IG51bGw7XG4gIGlmIChzdGFydEJ0bikge1xuICAgIHN0YXJ0QnRuLmRpc2FibGVkID0gZmFsc2U7XG4gIH1cblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBkZWJ1ZyAmIHBsYXl0ZXN0IGhhbmRsZVxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IGh1ZC5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiBzYXZlLnRvdGFsU2NvcmUsXG4gICAgICAgIGxpdmVzOiAzLFxuICAgICAgICBsZXZlbElkOiBzY2VuZS5jdXJyZW50TGV2ZWwuaWQsXG4gICAgICAgIGVyYTogc2NlbmUuY3VycmVudExldmVsLmVyYSxcbiAgICAgICAgc2ltUnVubmluZzogc2NlbmUuc2ltUnVubmluZyxcbiAgICAgICAgb3ZlcmNsb2NrZWQ6IHNjZW5lLm92ZXJjbG9ja2VkLFxuICAgICAgICBwbGFjZWRDb3VudDogc2NlbmUuY29tcG9uZW50cy5maWx0ZXIoKGMpID0+ICFjLmxvY2tlZCkubGVuZ3RoLFxuICAgICAgICB3aXJlQ291bnQ6IHNjZW5lLndpcmVzLmxlbmd0aCxcbiAgICAgICAgbWV0cmljczogc2NlbmUubGFzdE1ldHJpY3MsXG4gICAgICAgIHBsYXllcjogeyB4OiAwLCB5OiAwIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgc2NlbmUuYWR2YW5jZVNpbUJ5U2Vjb25kcyhzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnU3dpdGNoeWFyZFNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnU3dpdGNoeWFyZFNjZW5lJyk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICBodWQuc3RhcnRHYW1lKCk7XG4gICAgfSxcbiAgICBsb2FkTGV2ZWwobGV2ZWxJZDogbnVtYmVyKSB7XG4gICAgICBpZiAoaHVkLnNjcmVlbiA9PT0gJ3RpdGxlJykgaHVkLnN0YXJ0R2FtZSgpO1xuICAgICAgc2NlbmUubG9hZExldmVsKGxldmVsSWQsIGZhbHNlKTtcbiAgICB9LFxuICAgIHJ1blRlc3QoKSB7XG4gICAgICBzY2VuZS5zdGFydFRydXRoVGFibGVSdW4oKTtcbiAgICB9LFxuICAgIHN0ZXBUZXN0KCkge1xuICAgICAgc2NlbmUuc3RlcFRydXRoVGFibGUoKTtcbiAgICB9LFxuICAgIHJlc2V0Qm9hcmQoKSB7XG4gICAgICBzY2VuZS5yZXNldEJvYXJkKCk7XG4gICAgfSxcbiAgICBkaXNtaXNzTW9kYWwoKSB7XG4gICAgICBodWQuZGlzbWlzc01vZGFsKCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IENPTVBPTkVOVF9DQVRBTE9HLCBFUkFTIH0gZnJvbSAnLi4vZGF0YS9jYXRhbG9nJztcbmltcG9ydCB7IGdldExldmVsQnlJZCB9IGZyb20gJy4uL2RhdGEvbGV2ZWxzJztcbmltcG9ydCB7IGV2YWx1YXRlQnVkZ2V0cywgZXZhbHVhdGVGdWxsVHJ1dGhUYWJsZSwgZXZhbHVhdGVTaW5nbGVTdGVwLCB0eXBlIFJvd0V2YWxSZXN1bHQgfSBmcm9tICcuLi9zeXN0ZW1zL3NpbXVsYXRvcic7XG5pbXBvcnQgdHlwZSB7IFN3aXRjaHlhcmRBdWRpbyB9IGZyb20gJy4uL3N5c3RlbXMvYXVkaW8nO1xuaW1wb3J0IHR5cGUge1xuICBDb21wb25lbnRLaW5kLFxuICBMZXZlbFNwZWMsXG4gIFBsYWNlZENvbXBvbmVudCxcbiAgU2ltdWxhdGlvbk1ldHJpY3MsXG4gIFRvb2xNb2RlLFxuICBXaXJlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVFdmVudHMge1xuICBzdGF0ZUNoYW5nZWQ6ICgpID0+IHZvaWQ7XG4gIGxldmVsTG9hZGVkOiAobGV2ZWw6IExldmVsU3BlYykgPT4gdm9pZDtcbiAgdGVzdEZpbmlzaGVkOiAobWV0cmljczogU2ltdWxhdGlvbk1ldHJpY3MsIHJvd3M6IFJvd0V2YWxSZXN1bHRbXSkgPT4gdm9pZDtcbiAgdHV0b3JpYWxQcm9ncmVzczogKHN0ZXBJbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICBzdGF0dXNNZXNzYWdlOiAobXNnOiBzdHJpbmcsIHRvbmU6ICdpbmZvJyB8ICd3YXJuJyB8ICdvaycpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaW5Xb3JsZFBvcyB7XG4gIGNvbXBJZDogc3RyaW5nO1xuICBwaW5JZDogc3RyaW5nO1xuICBkaXI6ICdpbicgfCAnb3V0JztcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIGxhYmVsOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjbGFzcyBTd2l0Y2h5YXJkU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwdWJsaWMgYnVzID0gbmV3IEV2ZW50RW1pdHRlcjxTY2VuZUV2ZW50cz4oKTtcbiAgcHVibGljIGF1ZGlvITogU3dpdGNoeWFyZEF1ZGlvO1xuXG4gIHB1YmxpYyBjdXJyZW50TGV2ZWw6IExldmVsU3BlYyA9IGdldExldmVsQnlJZCgxKTtcbiAgcHVibGljIGNvbXBvbmVudHM6IFBsYWNlZENvbXBvbmVudFtdID0gW107XG4gIHB1YmxpYyB3aXJlczogV2lyZVtdID0gW107XG4gIHB1YmxpYyB0b29sTW9kZTogVG9vbE1vZGUgPSAnd2lyZSc7XG4gIHB1YmxpYyBvdmVyY2xvY2tlZCA9IGZhbHNlO1xuICBwdWJsaWMgbWFudWFsSW5wdXRzOiBSZWNvcmQ8c3RyaW5nLCBib29sZWFuPiA9IHt9O1xuXG4gIC8vIFNpbXVsYXRpb24gcGxheWJhY2sgc3RhdGVcbiAgcHVibGljIHNpbVJ1bm5pbmcgPSBmYWxzZTtcbiAgcHVibGljIHNpbVJvd0luZGV4ID0gLTE7XG4gIHByaXZhdGUgc2ltVGltZXIgPSAwO1xuICBwdWJsaWMgbGFzdFJvd1Jlc3VsdHM6IFJvd0V2YWxSZXN1bHRbXSA9IFtdO1xuICBwdWJsaWMgbGFzdE1ldHJpY3MhOiBTaW11bGF0aW9uTWV0cmljcztcblxuICAvLyBUdXRvcmlhbCBzdGF0ZSAoTGV2ZWwgMSlcbiAgcHVibGljIHR1dG9yaWFsU3RlcEluZGV4ID0gMDtcbiAgcHVibGljIHR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG5cbiAgLy8gQm9hcmQgZ2VvbWV0cnlcbiAgcHJpdmF0ZSBib2FyZFggPSAwO1xuICBwcml2YXRlIGJvYXJkWSA9IDA7XG4gIHByaXZhdGUgdGlsZVNpemUgPSA3MjtcbiAgcHJpdmF0ZSBib2FyZFcgPSA1MDQ7XG4gIHByaXZhdGUgYm9hcmRIID0gMzYwO1xuXG4gIC8vIFBoYXNlciBkaXNwbGF5IGxheWVyc1xuICBwcml2YXRlIGJnVGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIGJvYXJkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHdpcmVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcHVsc2VHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgb3ZlcmxheUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjb21wQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBsYWJlbENvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG5cbiAgLy8gV2lyaW5nIGRyYWcgLyBjbGljayBzdGF0ZVxuICBwcml2YXRlIHBlbmRpbmdXaXJlU3RhcnQ6IFBpbldvcmxkUG9zIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcG9pbnRlcldvcmxkID0geyB4OiAwLCB5OiAwIH07XG4gIHByaXZhdGUgaG92ZXJUaWxlOiB7IGd4OiBudW1iZXI7IGd5OiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHB1bHNlUGhhc2UgPSAwO1xuICBwcml2YXRlIGNvbXBJZFNlcSA9IDE7XG4gIHByaXZhdGUgd2lyZUlkU2VxID0gMTtcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKCkgPT4gdm9pZDtcblxuICAvLyBDYWNoZWQgc3ByaXRlcyBmb3IgY2xlYW51cFxuICBwcml2YXRlIGNvbXBPYmplY3RzOiBQaGFzZXIuR2FtZU9iamVjdHMuR2FtZU9iamVjdFtdID0gW107XG4gIHByaXZhdGUgcGluSGl0Wm9uZXM6IFBpbldvcmxkUG9zW10gPSBbXTtcbiAgcHJpdmF0ZSBpc1RpdGxlRGVtbyA9IHRydWU7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdTd2l0Y2h5YXJkU2NlbmUnIH0pO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BjYl9ib2FyZCcsICdhc3NldHMvYmFja2dyb3VuZHMvcGNiX2JvYXJkLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmVsYXknLCAnYXNzZXRzL3Nwcml0ZXMvcmVsYXkucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd2YWN1dW1fdHViZScsICdhc3NldHMvc3ByaXRlcy92YWN1dW1fdHViZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3RyYW5zaXN0b3InLCAnYXNzZXRzL3Nwcml0ZXMvdHJhbnNpc3Rvci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JhZGlhdG9yJywgJ2Fzc2V0cy9zcHJpdGVzL3JhZGlhdG9yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbm9pc2VfZmlsdGVyJywgJ2Fzc2V0cy9zcHJpdGVzL25vaXNlX2ZpbHRlci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2xvZ2ljX2ljJywgJ2Fzc2V0cy9zcHJpdGVzL2xvZ2ljX2ljLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gZmxhZ3MgY2xlYW5seVxuICAgIHRoaXMucGVuZGluZ1dpcmVTdGFydCA9IG51bGw7XG4gICAgdGhpcy5zaW1SdW5uaW5nID0gZmFsc2U7XG4gICAgdGhpcy5zaW1Sb3dJbmRleCA9IC0xO1xuICAgIHRoaXMuc2ltVGltZXIgPSAwO1xuICAgIHRoaXMucHVsc2VQaGFzZSA9IDA7XG5cbiAgICAvLyBTZWFtbGVzcyBQQ0IgYmFja2dyb3VuZCB0aWxlXG4gICAgdGhpcy5iZ1RpbGUgPSB0aGlzLmFkZC50aWxlU3ByaXRlKDAsIDAsIHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0LCAncGNiX2JvYXJkJykuc2V0T3JpZ2luKDAsIDApO1xuICAgIHRoaXMuYmdUaWxlLnNldEFscGhhKDAuNzIpO1xuXG4gICAgdGhpcy5ib2FyZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy53aXJlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnB1bHNlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmNvbXBDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCk7XG4gICAgdGhpcy5sYWJlbENvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKTtcbiAgICB0aGlzLm92ZXJsYXlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuXG4gICAgLy8gUG9pbnRlciBpbnRlcmFjdGlvblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHA6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJXb3JsZC54ID0gcC53b3JsZFg7XG4gICAgICB0aGlzLnBvaW50ZXJXb3JsZC55ID0gcC53b3JsZFk7XG4gICAgICB0aGlzLnVwZGF0ZUhvdmVyVGlsZShwLndvcmxkWCwgcC53b3JsZFkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocDogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLmlzVGl0bGVEZW1vKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHAucmlnaHRCdXR0b25Eb3duKCkpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVSaWdodENsaWNrKHAud29ybGRYLCBwLndvcmxkWSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuaGFuZGxlQm9hcmRDbGljayhwLndvcmxkWCwgcC53b3JsZFkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5tb3VzZT8uZGlzYWJsZUNvbnRleHRNZW51KCk7XG5cbiAgICAvLyBSZXNwb25zaXZlIHJlc2l6ZSBoYW5kbGluZyB3aXRoIHNodXRkb3duIGNsZWFudXBcbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoKSA9PiB7XG4gICAgICB0aGlzLmNvbXB1dGVMYXlvdXQoKTtcbiAgICAgIHRoaXMucmVidWlsZENvbXBvbmVudFZpc3VhbHMoKTtcbiAgICAgIHRoaXMuZHJhd1N0YXRpY0JvYXJkKCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIExvYWQgTGV2ZWwgMSBhcyBsaXZlIGJhY2tncm91bmRcbiAgICB0aGlzLmxvYWRMZXZlbCgxLCBmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgc2V0VGl0bGVEZW1vTW9kZShkZW1vOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5pc1RpdGxlRGVtbyA9IGRlbW87XG4gICAgaWYgKCFkZW1vKSB7XG4gICAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLmN1cnJlbnRMZXZlbC5pZCwgdGhpcy5jdXJyZW50TGV2ZWwuaWQgPT09IDEpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBsb2FkTGV2ZWwobGV2ZWxJZDogbnVtYmVyLCBlbmFibGVUdXRvcmlhbCA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50TGV2ZWwgPSBnZXRMZXZlbEJ5SWQobGV2ZWxJZCk7XG4gICAgdGhpcy5jb21wb25lbnRzID0gW107XG4gICAgdGhpcy53aXJlcyA9IFtdO1xuICAgIHRoaXMubWFudWFsSW5wdXRzID0ge307XG4gICAgdGhpcy5vdmVyY2xvY2tlZCA9IGZhbHNlO1xuICAgIHRoaXMuc2ltUnVubmluZyA9IGZhbHNlO1xuICAgIHRoaXMuc2ltUm93SW5kZXggPSAtMTtcbiAgICB0aGlzLnNpbVRpbWVyID0gMDtcbiAgICB0aGlzLnBlbmRpbmdXaXJlU3RhcnQgPSBudWxsO1xuICAgIHRoaXMubGFzdFJvd1Jlc3VsdHMgPSBbXTtcbiAgICB0aGlzLnRvb2xNb2RlID0gJ3dpcmUnO1xuXG4gICAgLy8gU3Bhd24gZml4ZWQgdGVybWluYWxzXG4gICAgZm9yIChjb25zdCB0ZXJtIG9mIHRoaXMuY3VycmVudExldmVsLmZpeGVkVGVybWluYWxzKSB7XG4gICAgICB0aGlzLmNvbXBvbmVudHMucHVzaCh7XG4gICAgICAgIGlkOiB0ZXJtLmlkLFxuICAgICAgICBraW5kOiB0ZXJtLmtpbmQsXG4gICAgICAgIGd4OiB0ZXJtLmd4LFxuICAgICAgICBneTogdGVybS5neSxcbiAgICAgICAgbG9ja2VkOiB0cnVlLFxuICAgICAgICBsYWJlbDogdGVybS5sYWJlbCxcbiAgICAgICAgbm9pc3k6IHRlcm0ubm9pc3ksXG4gICAgICB9KTtcbiAgICAgIGlmICh0ZXJtLmtpbmQgPT09ICdpbnB1dCcpIHtcbiAgICAgICAgdGhpcy5tYW51YWxJbnB1dHNbdGVybS5pZF0gPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gQm9vbGVhbihlbmFibGVUdXRvcmlhbCAmJiB0aGlzLmN1cnJlbnRMZXZlbC50dXRvcmlhbFN0ZXBzPy5sZW5ndGgpO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPSAwO1xuXG4gICAgdGhpcy5jb21wdXRlTGF5b3V0KCk7XG4gICAgdGhpcy5yZWNvbXB1dGVMaXZlU3RhdGUoKTtcbiAgICB0aGlzLnJlYnVpbGRDb21wb25lbnRWaXN1YWxzKCk7XG4gICAgdGhpcy5kcmF3U3RhdGljQm9hcmQoKTtcblxuICAgIHRoaXMuYnVzLmVtaXQoJ2xldmVsTG9hZGVkJywgdGhpcy5jdXJyZW50TGV2ZWwpO1xuICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlKSB7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCd0dXRvcmlhbFByb2dyZXNzJywgMCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldFRvb2wobW9kZTogVG9vbE1vZGUpOiB2b2lkIHtcbiAgICB0aGlzLnRvb2xNb2RlID0gbW9kZTtcbiAgICB0aGlzLnBlbmRpbmdXaXJlU3RhcnQgPSBudWxsO1xuICAgIHRoaXMuY2hlY2tUdXRvcmlhbEFkdmFuY2UoKTtcbiAgICB0aGlzLmJ1cy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRPdmVyY2xvY2soZW5hYmxlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghdGhpcy5jdXJyZW50TGV2ZWwuYWxsb3dPdmVyY2xvY2spIHJldHVybjtcbiAgICB0aGlzLm92ZXJjbG9ja2VkID0gZW5hYmxlZDtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5U3dpdGNoVGljaygndHJhbnNpc3RvcicsIGVuYWJsZWQpO1xuICAgIHRoaXMucmVjb21wdXRlTGl2ZVN0YXRlKCk7XG4gICAgdGhpcy5yZWJ1aWxkQ29tcG9uZW50VmlzdWFscygpO1xuICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIHJlc2V0Qm9hcmQoKTogdm9pZCB7XG4gICAgdGhpcy5jb21wb25lbnRzID0gdGhpcy5jb21wb25lbnRzLmZpbHRlcigoYykgPT4gYy5sb2NrZWQpO1xuICAgIHRoaXMud2lyZXMgPSBbXTtcbiAgICB0aGlzLnBlbmRpbmdXaXJlU3RhcnQgPSBudWxsO1xuICAgIHRoaXMuc2ltUnVubmluZyA9IGZhbHNlO1xuICAgIHRoaXMuc2ltUm93SW5kZXggPSAtMTtcbiAgICB0aGlzLmxhc3RSb3dSZXN1bHRzID0gW107XG4gICAgdGhpcy5vdmVyY2xvY2tlZCA9IGZhbHNlO1xuICAgIGZvciAoY29uc3QgayBvZiBPYmplY3Qua2V5cyh0aGlzLm1hbnVhbElucHV0cykpIHtcbiAgICAgIHRoaXMubWFudWFsSW5wdXRzW2tdID0gZmFsc2U7XG4gICAgfVxuICAgIHRoaXMuYXVkaW8/LnBsYXlFcmFzZSgpO1xuICAgIHRoaXMucmVjb21wdXRlTGl2ZVN0YXRlKCk7XG4gICAgdGhpcy5yZWJ1aWxkQ29tcG9uZW50VmlzdWFscygpO1xuICAgIHRoaXMuZHJhd1N0YXRpY0JvYXJkKCk7XG4gICAgdGhpcy5idXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gICAgdGhpcy5idXMuZW1pdCgnc3RhdHVzTWVzc2FnZScsICdCb2FyZCBjbGVhcmVkLicsICdpbmZvJyk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRUcnV0aFRhYmxlUnVuKCk6IHZvaWQge1xuICAgIHRoaXMucGVuZGluZ1dpcmVTdGFydCA9IG51bGw7XG4gICAgdGhpcy5zaW1SdW5uaW5nID0gdHJ1ZTtcbiAgICB0aGlzLnNpbVJvd0luZGV4ID0gMDtcbiAgICB0aGlzLnNpbVRpbWVyID0gMDtcbiAgICB0aGlzLmxhc3RSb3dSZXN1bHRzID0gW107XG4gICAgLy8gUmVzZXQgbGF0Y2hlcyBiZWZvcmUgc2VxdWVuY2VcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jb21wb25lbnRzKSB7XG4gICAgICBjLmxhdGNoU3RhdGUgPSBmYWxzZTtcbiAgICAgIGMubGFzdENsayA9IGZhbHNlO1xuICAgIH1cbiAgICB0aGlzLmFwcGx5U2ltUm93KDApO1xuICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIHN0b3BTaW11bGF0aW9uKCk6IHZvaWQge1xuICAgIHRoaXMuc2ltUnVubmluZyA9IGZhbHNlO1xuICAgIHRoaXMuc2ltUm93SW5kZXggPSAtMTtcbiAgICB0aGlzLnJlY29tcHV0ZUxpdmVTdGF0ZSgpO1xuICAgIHRoaXMucmVidWlsZENvbXBvbmVudFZpc3VhbHMoKTtcbiAgICB0aGlzLmJ1cy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwVHJ1dGhUYWJsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBlbmRpbmdXaXJlU3RhcnQgPSBudWxsO1xuICAgIHRoaXMuc2ltUnVubmluZyA9IGZhbHNlO1xuICAgIGNvbnN0IG5leHRSb3cgPSAodGhpcy5zaW1Sb3dJbmRleCArIDEpICUgdGhpcy5jdXJyZW50TGV2ZWwudHJ1dGhUYWJsZS5sZW5ndGg7XG4gICAgaWYgKG5leHRSb3cgPT09IDApIHtcbiAgICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNvbXBvbmVudHMpIHtcbiAgICAgICAgYy5sYXRjaFN0YXRlID0gZmFsc2U7XG4gICAgICB9XG4gICAgICB0aGlzLmxhc3RSb3dSZXN1bHRzID0gW107XG4gICAgfVxuICAgIHRoaXMuc2ltUm93SW5kZXggPSBuZXh0Um93O1xuICAgIHRoaXMuYXBwbHlTaW1Sb3cobmV4dFJvdyk7XG4gICAgdGhpcy5idXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5U2ltUm93KHJvd0lkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgcm93ID0gdGhpcy5jdXJyZW50TGV2ZWwudHJ1dGhUYWJsZVtyb3dJZHhdO1xuICAgIGlmICghcm93KSByZXR1cm47XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMocm93LmlucHV0cykpIHtcbiAgICAgIHRoaXMubWFudWFsSW5wdXRzW2tdID0gdjtcbiAgICB9XG4gICAgY29uc3QgcmVzID0gZXZhbHVhdGVTaW5nbGVTdGVwKHRoaXMuY29tcG9uZW50cywgdGhpcy53aXJlcywgdGhpcy5tYW51YWxJbnB1dHMsIHRydWUpO1xuICAgIGxldCBwYXNzZWQgPSAhcmVzLm5vaXNlR2xpdGNoO1xuICAgIGZvciAoY29uc3QgW291dElkLCBleHBdIG9mIE9iamVjdC5lbnRyaWVzKHJvdy5leHBlY3RlZCkpIHtcbiAgICAgIGlmIChCb29sZWFuKHJlcy5hY3R1YWxPdXRwdXRzW291dElkXSkgIT09IEJvb2xlYW4oZXhwKSkgcGFzc2VkID0gZmFsc2U7XG4gICAgfVxuICAgIHRoaXMubGFzdFJvd1Jlc3VsdHNbcm93SWR4XSA9IHtcbiAgICAgIHJvd0luZGV4OiByb3dJZHgsXG4gICAgICBwYXNzZWQsXG4gICAgICBhY3R1YWxPdXRwdXRzOiByZXMuYWN0dWFsT3V0cHV0cyxcbiAgICAgIG5vaXNlR2xpdGNoOiByZXMubm9pc2VHbGl0Y2gsXG4gICAgfTtcblxuICAgIGV2YWx1YXRlQnVkZ2V0cyh0aGlzLmN1cnJlbnRMZXZlbCwgdGhpcy5jb21wb25lbnRzLCB0aGlzLm92ZXJjbG9ja2VkKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5U3dpdGNoVGljayh0aGlzLmN1cnJlbnRMZXZlbC5lcmEsIHBhc3NlZCk7XG4gICAgaWYgKHBhc3NlZCkge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheVJvd1Bhc3MoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheUVycm9yKCk7XG4gICAgfVxuICAgIHRoaXMucmVidWlsZENvbXBvbmVudFZpc3VhbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoVHJ1dGhUYWJsZVJ1bigpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVJ1bm5pbmcgPSBmYWxzZTtcbiAgICBjb25zdCBmdWxsID0gZXZhbHVhdGVGdWxsVHJ1dGhUYWJsZSh0aGlzLmN1cnJlbnRMZXZlbCwgdGhpcy5jb21wb25lbnRzLCB0aGlzLndpcmVzLCB0aGlzLm92ZXJjbG9ja2VkKTtcbiAgICB0aGlzLmxhc3RNZXRyaWNzID0gZnVsbC5tZXRyaWNzO1xuICAgIHRoaXMubGFzdFJvd1Jlc3VsdHMgPSBmdWxsLnJvd1Jlc3VsdHM7XG5cbiAgICBpZiAoZnVsbC5tZXRyaWNzLmFsbFBhc3NlZCkge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheVZpY3RvcnkoKTtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgIH1cbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXR1c01lc3NhZ2UnLCBgQ2lyY3VpdCB2ZXJpZmllZCBhdCAke2Z1bGwubWV0cmljcy5zcGVlZEZvcm1hdHRlZH0hYCwgJ29rJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlFcnJvcigpO1xuICAgICAgdGhpcy5idXMuZW1pdCgnc3RhdHVzTWVzc2FnZScsIGZ1bGwubWV0cmljcy5mYWlsUmVhc29uID8/ICdDaGVjayBjaXJjdWl0IHdpcmluZyEnLCAnd2FybicpO1xuICAgIH1cbiAgICB0aGlzLmJ1cy5lbWl0KCd0ZXN0RmluaXNoZWQnLCBmdWxsLm1ldHJpY3MsIGZ1bGwucm93UmVzdWx0cyk7XG4gICAgdGhpcy5idXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgYWR2YW5jZVNpbUJ5U2Vjb25kcyhzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgY29uc3QgZHQgPSAoc2Vjb25kcyAqIDEwMDApIC8gc3RlcHM7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICB0aGlzLnVwZGF0ZSgwLCBkdCk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdFNlYyA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgY29uc3Qgc3BlZWRGYWN0b3IgPVxuICAgICAgdGhpcy5jdXJyZW50TGV2ZWwuZXJhID09PSAncmVsYXknXG4gICAgICAgID8gMC45XG4gICAgICAgIDogdGhpcy5jdXJyZW50TGV2ZWwuZXJhID09PSAndHViZSdcbiAgICAgICAgICA/IDIuMlxuICAgICAgICAgIDogdGhpcy5vdmVyY2xvY2tlZFxuICAgICAgICAgICAgPyA1LjJcbiAgICAgICAgICAgIDogMy42O1xuXG4gICAgdGhpcy5wdWxzZVBoYXNlID0gKHRoaXMucHVsc2VQaGFzZSArIGR0U2VjICogc3BlZWRGYWN0b3IpICUgMTtcblxuICAgIC8vIEdlbnRsZSB0aXRsZSBiYWNrZ3JvdW5kIGFuaW1hdGlvblxuICAgIGlmICh0aGlzLmJnVGlsZSkge1xuICAgICAgdGhpcy5iZ1RpbGUudGlsZVBvc2l0aW9uWCArPSBkdFNlYyAqIDg7XG4gICAgICB0aGlzLmJnVGlsZS50aWxlUG9zaXRpb25ZICs9IGR0U2VjICogNDtcbiAgICB9XG5cbiAgICAvLyBTdGVwIHRocm91Z2ggdHJ1dGggdGFibGUgYXV0b21hdGljYWxseSB3aGVuIHJ1bm5pbmdcbiAgICBpZiAodGhpcy5zaW1SdW5uaW5nKSB7XG4gICAgICBjb25zdCByb3dEdXJhdGlvbiA9XG4gICAgICAgIHRoaXMuY3VycmVudExldmVsLmVyYSA9PT0gJ3JlbGF5JyA/IDAuNjUgOiB0aGlzLmN1cnJlbnRMZXZlbC5lcmEgPT09ICd0dWJlJyA/IDAuNDUgOiAwLjM0O1xuICAgICAgdGhpcy5zaW1UaW1lciArPSBkdFNlYztcbiAgICAgIGlmICh0aGlzLnNpbVRpbWVyID49IHJvd0R1cmF0aW9uKSB7XG4gICAgICAgIHRoaXMuc2ltVGltZXIgPSAwO1xuICAgICAgICBpZiAodGhpcy5zaW1Sb3dJbmRleCArIDEgPCB0aGlzLmN1cnJlbnRMZXZlbC50cnV0aFRhYmxlLmxlbmd0aCkge1xuICAgICAgICAgIHRoaXMuc2ltUm93SW5kZXgrKztcbiAgICAgICAgICB0aGlzLmFwcGx5U2ltUm93KHRoaXMuc2ltUm93SW5kZXgpO1xuICAgICAgICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuZmluaXNoVHJ1dGhUYWJsZVJ1bigpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3RHluYW1pY1dpcmVzQW5kT3ZlcmxheSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlTGF5b3V0KCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoIHx8IDEyODA7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0IHx8IDcyMDtcblxuICAgIGlmICh0aGlzLmJnVGlsZSkge1xuICAgICAgdGhpcy5iZ1RpbGUuc2V0U2l6ZSh3LCBoKTtcbiAgICB9XG5cbiAgICBjb25zdCBpc05hcnJvdyA9IHcgPCA3NjA7XG4gICAgY29uc3QgaXNTaG9ydCA9IGggPCA1MDA7XG5cbiAgICAvLyBSZXNlcnZlIHNhZmUgbWFyZ2lucyBmb3IgSFRNTCBIVUQgYmFycyBhbmQgb3B0aW9uYWwgdHV0b3JpYWwgYmFubmVyXG4gICAgY29uc3QgdHV0RXh0cmEgPSB0aGlzLnR1dG9yaWFsQWN0aXZlID8gKGlzU2hvcnQgPyAzOCA6IDQ4KSA6IDA7XG4gICAgY29uc3QgdG9wUGFkID0gKGlzU2hvcnQgPyA0OCA6IGlzTmFycm93ID8gOTggOiA3MCkgKyB0dXRFeHRyYTtcbiAgICBjb25zdCBib3R0b21QYWQgPSBpc1Nob3J0ID8gNjggOiBpc05hcnJvdyA/IDEwNCA6IDk0O1xuICAgIGNvbnN0IGxlZnRQYWQgPSBpc05hcnJvdyA/IDE0IDogMjQ7XG4gICAgY29uc3QgcmlnaHRQYWQgPSBpc05hcnJvdyA/IDE0IDogaXNTaG9ydCA/IDIyOCA6IDI3MjsgLy8gcm9vbSBmb3IgcmlnaHQgVHJ1dGggVGFibGUgcGFuZWwgb24gZGVza3RvcC9sYW5kc2NhcGVcblxuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDIyMCwgdyAtIGxlZnRQYWQgLSByaWdodFBhZCk7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTgwLCBoIC0gdG9wUGFkIC0gYm90dG9tUGFkKTtcblxuICAgIGNvbnN0IGNvbHMgPSB0aGlzLmN1cnJlbnRMZXZlbC5ncmlkQ29scztcbiAgICBjb25zdCByb3dzID0gdGhpcy5jdXJyZW50TGV2ZWwuZ3JpZFJvd3M7XG5cbiAgICB0aGlzLnRpbGVTaXplID0gTWF0aC5mbG9vcihNYXRoLm1pbihhdmFpbFcgLyBjb2xzLCBhdmFpbEggLyByb3dzLCA4OCkpO1xuICAgIHRoaXMudGlsZVNpemUgPSBNYXRoLm1heCgzOCwgdGhpcy50aWxlU2l6ZSk7XG5cbiAgICB0aGlzLmJvYXJkVyA9IHRoaXMudGlsZVNpemUgKiBjb2xzO1xuICAgIHRoaXMuYm9hcmRIID0gdGhpcy50aWxlU2l6ZSAqIHJvd3M7XG5cbiAgICB0aGlzLmJvYXJkWCA9IE1hdGguZmxvb3IobGVmdFBhZCArIChhdmFpbFcgLSB0aGlzLmJvYXJkVykgLyAyKTtcbiAgICB0aGlzLmJvYXJkWSA9IE1hdGguZmxvb3IodG9wUGFkICsgKGF2YWlsSCAtIHRoaXMuYm9hcmRIKSAvIDIpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3RhdGljQm9hcmQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJvYXJkR2Z4KSByZXR1cm47XG4gICAgY29uc3QgZyA9IHRoaXMuYm9hcmRHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgZXJhQ29sb3IgPVxuICAgICAgdGhpcy5jdXJyZW50TGV2ZWwuZXJhID09PSAncmVsYXknXG4gICAgICAgID8gMHhmNTllMGJcbiAgICAgICAgOiB0aGlzLmN1cnJlbnRMZXZlbC5lcmEgPT09ICd0dWJlJ1xuICAgICAgICAgID8gMHhmYjcxODVcbiAgICAgICAgICA6IDB4MzhiZGY4O1xuXG4gICAgLy8gT3V0ZXIgcmVjZXNzZWQgY2hhc3NpcyBwbGF0ZVxuICAgIGNvbnN0IHBhZCA9IDEyO1xuICAgIGcuZmlsbFN0eWxlKDB4MDcwZDE5LCAwLjkyKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCh0aGlzLmJvYXJkWCAtIHBhZCwgdGhpcy5ib2FyZFkgLSBwYWQsIHRoaXMuYm9hcmRXICsgcGFkICogMiwgdGhpcy5ib2FyZEggKyBwYWQgKiAyLCAxMik7XG4gICAgZy5saW5lU3R5bGUoMiwgZXJhQ29sb3IsIDAuNTUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QodGhpcy5ib2FyZFggLSBwYWQsIHRoaXMuYm9hcmRZIC0gcGFkLCB0aGlzLmJvYXJkVyArIHBhZCAqIDIsIHRoaXMuYm9hcmRIICsgcGFkICogMiwgMTIpO1xuXG4gICAgLy8gU3VidGxlIGdyaWQgdGlsZXNcbiAgICBjb25zdCBjb2xzID0gdGhpcy5jdXJyZW50TGV2ZWwuZ3JpZENvbHM7XG4gICAgY29uc3Qgcm93cyA9IHRoaXMuY3VycmVudExldmVsLmdyaWRSb3dzO1xuICAgIGZvciAobGV0IGd4ID0gMDsgZ3ggPCBjb2xzOyBneCsrKSB7XG4gICAgICBmb3IgKGxldCBneSA9IDA7IGd5IDwgcm93czsgZ3krKykge1xuICAgICAgICBjb25zdCB0eCA9IHRoaXMuYm9hcmRYICsgZ3ggKiB0aGlzLnRpbGVTaXplO1xuICAgICAgICBjb25zdCB0eSA9IHRoaXMuYm9hcmRZICsgZ3kgKiB0aGlzLnRpbGVTaXplO1xuICAgICAgICBjb25zdCBpc1Rlcm1pbmFsQ29sID0gZ3ggPT09IDAgfHwgZ3ggPT09IGNvbHMgLSAxO1xuXG4gICAgICAgIGcuZmlsbFN0eWxlKGlzVGVybWluYWxDb2wgPyAweDBkMTkyYiA6IDB4MGMxNjI3LCBpc1Rlcm1pbmFsQ29sID8gMC44NSA6IDAuNzIpO1xuICAgICAgICBnLmZpbGxSb3VuZGVkUmVjdCh0eCArIDIsIHR5ICsgMiwgdGhpcy50aWxlU2l6ZSAtIDQsIHRoaXMudGlsZVNpemUgLSA0LCA2KTtcblxuICAgICAgICBnLmxpbmVTdHlsZSgxLCBpc1Rlcm1pbmFsQ29sID8gZXJhQ29sb3IgOiAweDFlM2E1ZiwgaXNUZXJtaW5hbENvbCA/IDAuMjggOiAwLjQ1KTtcbiAgICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdCh0eCArIDIsIHR5ICsgMiwgdGhpcy50aWxlU2l6ZSAtIDQsIHRoaXMudGlsZVNpemUgLSA0LCA2KTtcblxuICAgICAgICAvLyBQQ0IgdmlhIHNvbGRlciBkb3QgYXQgdGlsZSBjZW50ZXJcbiAgICAgICAgZy5maWxsU3R5bGUoMHgxZTNhNWYsIDAuNTUpO1xuICAgICAgICBnLmZpbGxDaXJjbGUodHggKyB0aGlzLnRpbGVTaXplIC8gMiwgdHkgKyB0aGlzLnRpbGVTaXplIC8gMiwgMik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkQ29tcG9uZW50VmlzdWFscygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IG9iaiBvZiB0aGlzLmNvbXBPYmplY3RzKSB7XG4gICAgICBvYmouZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmNvbXBPYmplY3RzID0gW107XG4gICAgdGhpcy5waW5IaXRab25lcyA9IFtdO1xuICAgIHRoaXMuY29tcENvbnRhaW5lci5yZW1vdmVBbGwoZmFsc2UpO1xuICAgIHRoaXMubGFiZWxDb250YWluZXIucmVtb3ZlQWxsKGZhbHNlKTtcblxuICAgIGNvbnN0IHRzID0gdGhpcy50aWxlU2l6ZTtcblxuICAgIGZvciAoY29uc3QgY29tcCBvZiB0aGlzLmNvbXBvbmVudHMpIHtcbiAgICAgIGNvbnN0IHNwZWMgPSBDT01QT05FTlRfQ0FUQUxPR1tjb21wLmtpbmRdO1xuICAgICAgY29uc3QgcnggPSB0aGlzLmJvYXJkWCArIGNvbXAuZ3ggKiB0cztcbiAgICAgIGNvbnN0IHJ5ID0gdGhpcy5ib2FyZFkgKyBjb21wLmd5ICogdHM7XG4gICAgICBjb25zdCBydyA9IHNwZWMud2lkdGggKiB0cztcbiAgICAgIGNvbnN0IHJoID0gc3BlYy5oZWlnaHQgKiB0cztcbiAgICAgIGNvbnN0IGN4ID0gcnggKyBydyAvIDI7XG4gICAgICBjb25zdCBjeSA9IHJ5ICsgcmggLyAyO1xuXG4gICAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICAgIC8vIFJhZGlhdG9yIGNvb2xpbmcgYXVyYVxuICAgICAgaWYgKGNvbXAua2luZCA9PT0gJ3JhZGlhdG9yJykge1xuICAgICAgICBjb25zdCByYWRpdXNQeCA9IChzcGVjLmNvb2xpbmdSYWRpdXMgPz8gMi42KSAqIHRzO1xuICAgICAgICBiZy5maWxsU3R5bGUoMHgwNmI2ZDQsIDAuMDgpO1xuICAgICAgICBiZy5maWxsQ2lyY2xlKGN4LCBjeSwgcmFkaXVzUHgpO1xuICAgICAgICBiZy5saW5lU3R5bGUoMS41LCAweDIyZDNlZSwgMC4yNSk7XG4gICAgICAgIGJnLnN0cm9rZUNpcmNsZShjeCwgY3ksIHJhZGl1c1B4KTtcbiAgICAgIH1cblxuICAgICAgLy8gQWN0aXZlIC8gb3ZlcmhlYXQgaGFsb1xuICAgICAgaWYgKGNvbXAub3ZlcmhlYXRlZCkge1xuICAgICAgICBiZy5maWxsU3R5bGUoMHhlZjQ0NDQsIDAuMjgpO1xuICAgICAgICBiZy5maWxsUm91bmRlZFJlY3QocnggKyAyLCByeSArIDIsIHJ3IC0gNCwgcmggLSA0LCA4KTtcbiAgICAgIH0gZWxzZSBpZiAoY29tcC5hY3RpdmUpIHtcbiAgICAgICAgYmcuZmlsbFN0eWxlKHNwZWMuYWNjZW50Q29sb3IsIDAuMik7XG4gICAgICAgIGJnLmZpbGxSb3VuZGVkUmVjdChyeCArIDMsIHJ5ICsgMywgcncgLSA2LCByaCAtIDYsIDgpO1xuICAgICAgfVxuXG4gICAgICBpZiAoY29tcC5raW5kID09PSAnaW5wdXQnIHx8IGNvbXAua2luZCA9PT0gJ3ZjYycgfHwgY29tcC5raW5kID09PSAnb3V0cHV0Jykge1xuICAgICAgICAvLyBEaWVnZXRpYyB0ZXJtaW5hbCBibG9ja1xuICAgICAgICBjb25zdCBpc09uID0gY29tcC5raW5kID09PSAndmNjJyA/IHRydWUgOiBCb29sZWFuKGNvbXAuYWN0aXZlKTtcbiAgICAgICAgY29uc3QgZmlsbENvbCA9XG4gICAgICAgICAgY29tcC5raW5kID09PSAndmNjJ1xuICAgICAgICAgICAgPyAweDQyMjAwNlxuICAgICAgICAgICAgOiBjb21wLmtpbmQgPT09ICdvdXRwdXQnXG4gICAgICAgICAgICAgID8gaXNPblxuICAgICAgICAgICAgICAgID8gMHgwNjRlM2JcbiAgICAgICAgICAgICAgICA6IDB4MGYxNzJhXG4gICAgICAgICAgICAgIDogaXNPblxuICAgICAgICAgICAgICAgID8gMHgwYzRhNmVcbiAgICAgICAgICAgICAgICA6IDB4MGYxNzJhO1xuICAgICAgICBjb25zdCBib3JkZXJDb2wgPVxuICAgICAgICAgIGNvbXAubm9pc3lcbiAgICAgICAgICAgID8gMHhmNTllMGJcbiAgICAgICAgICAgIDogaXNPblxuICAgICAgICAgICAgICA/IHNwZWMuYWNjZW50Q29sb3JcbiAgICAgICAgICAgICAgOiAweDMzNDE1NTtcblxuICAgICAgICBiZy5maWxsU3R5bGUoZmlsbENvbCwgMC45Nik7XG4gICAgICAgIGJnLmZpbGxSb3VuZGVkUmVjdChyeCArIDQsIHJ5ICsgNCwgcncgLSA4LCByaCAtIDgsIDgpO1xuICAgICAgICBiZy5saW5lU3R5bGUoMi41LCBib3JkZXJDb2wsIDEpO1xuICAgICAgICBiZy5zdHJva2VSb3VuZGVkUmVjdChyeCArIDQsIHJ5ICsgNCwgcncgLSA4LCByaCAtIDgsIDgpO1xuXG4gICAgICAgIC8vIExFRCBpbmRpY2F0b3IgZG90XG4gICAgICAgIGNvbnN0IGxlZENvbG9yID0gY29tcC5raW5kID09PSAndmNjJyA/IDB4ZmFjYzE1IDogaXNPbiA/IDB4MzRkMzk5IDogMHgzMzQxNTU7XG4gICAgICAgIGJnLmZpbGxTdHlsZShsZWRDb2xvciwgMSk7XG4gICAgICAgIGJnLmZpbGxDaXJjbGUoY3gsIGN5IC0gdHMgKiAwLjE2LCBNYXRoLm1heCg1LCB0cyAqIDAuMSkpO1xuXG4gICAgICAgIHRoaXMuY29tcENvbnRhaW5lci5hZGQoYmcpO1xuICAgICAgICB0aGlzLmNvbXBPYmplY3RzLnB1c2goYmcpO1xuXG4gICAgICAgIGNvbnN0IGxibCA9IHRoaXMuYWRkXG4gICAgICAgICAgLnRleHQoY3gsIGN5ICsgdHMgKiAwLjE2LCBjb21wLmxhYmVsID8/IHNwZWMuc2hvcnROYW1lLCB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgICBmb250U2l6ZTogYCR7TWF0aC5tYXgoMTAsIE1hdGguZmxvb3IodHMgKiAwLjE4KSl9cHhgLFxuICAgICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgICBjb2xvcjogY29tcC5ub2lzeSA/ICcjZmJiZjI0JyA6ICcjZTJlOGYwJyxcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICAgICAgdGhpcy5sYWJlbENvbnRhaW5lci5hZGQobGJsKTtcbiAgICAgICAgdGhpcy5jb21wT2JqZWN0cy5wdXNoKGxibCk7XG5cbiAgICAgICAgY29uc3Qgc3RhdGVTdHIgPSBjb21wLmtpbmQgPT09ICd2Y2MnID8gJ09OJyA6IGlzT24gPyAnMScgOiAnMCc7XG4gICAgICAgIGNvbnN0IHN0YXRlVHh0ID0gdGhpcy5hZGRcbiAgICAgICAgICAudGV4dChjeCwgY3kgLSB0cyAqIDAuMTYsIHN0YXRlU3RyLCB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgICAgICBmb250U2l6ZTogYCR7TWF0aC5tYXgoOSwgTWF0aC5mbG9vcih0cyAqIDAuMTQpKX1weGAsXG4gICAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICAgIGNvbG9yOiBpc09uID8gJyMwMjEyMGInIDogJyM5NGEzYjgnLFxuICAgICAgICAgIH0pXG4gICAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgICAgICB0aGlzLmxhYmVsQ29udGFpbmVyLmFkZChzdGF0ZVR4dCk7XG4gICAgICAgIHRoaXMuY29tcE9iamVjdHMucHVzaChzdGF0ZVR4dCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBQbGFjZWQgaGFyZHdhcmUgc3ByaXRlXG4gICAgICAgIGJnLmxpbmVTdHlsZSgxLjUsIGNvbXAub3ZlcmhlYXRlZCA/IDB4ZWY0NDQ0IDogc3BlYy5hY2NlbnRDb2xvciwgY29tcC5hY3RpdmUgPyAwLjkgOiAwLjQ1KTtcbiAgICAgICAgYmcuc3Ryb2tlUm91bmRlZFJlY3QocnggKyAzLCByeSArIDMsIHJ3IC0gNiwgcmggLSA2LCA4KTtcbiAgICAgICAgdGhpcy5jb21wQ29udGFpbmVyLmFkZChiZyk7XG4gICAgICAgIHRoaXMuY29tcE9iamVjdHMucHVzaChiZyk7XG5cbiAgICAgICAgY29uc3Qgc3ByID0gdGhpcy5hZGQuaW1hZ2UoY3gsIGN5LCBzcGVjLnNwcml0ZUtleSk7XG4gICAgICAgIGNvbnN0IHRhcmdldERpbSA9IE1hdGgubWluKHJ3LCByaCkgKiAwLjgyO1xuICAgICAgICBzcHIuc2V0RGlzcGxheVNpemUodGFyZ2V0RGltLCB0YXJnZXREaW0pO1xuICAgICAgICBpZiAoY29tcC5raW5kLmVuZHNXaXRoKCdfbmMnKSkge1xuICAgICAgICAgIHNwci5zZXRUaW50KDB4ZmZjN2EwKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmNvbXBDb250YWluZXIuYWRkKHNwcik7XG4gICAgICAgIHRoaXMuY29tcE9iamVjdHMucHVzaChzcHIpO1xuXG4gICAgICAgIC8vIENvbXBhY3QgYmFkZ2UgdGFnIG9uIGJvdHRvbSBvZiBjb21wb25lbnRcbiAgICAgICAgY29uc3QgdGFnID0gdGhpcy5hZGRcbiAgICAgICAgICAudGV4dChjeCwgcnkgKyByaCAtIDksIHNwZWMuc2hvcnROYW1lLnRvVXBwZXJDYXNlKCksIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiBgJHtNYXRoLm1heCg4LCBNYXRoLmZsb29yKHRzICogMC4xNCkpfXB4YCxcbiAgICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgICAgY29sb3I6ICcjZjhmYWZjJyxcbiAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzBkMTljYycsXG4gICAgICAgICAgICBwYWRkaW5nOiB7IGxlZnQ6IDMsIHJpZ2h0OiAzLCB0b3A6IDEsIGJvdHRvbTogMSB9LFxuICAgICAgICAgIH0pXG4gICAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgICAgIHRoaXMubGFiZWxDb250YWluZXIuYWRkKHRhZyk7XG4gICAgICAgIHRoaXMuY29tcE9iamVjdHMucHVzaCh0YWcpO1xuXG4gICAgICAgIC8vIEhlYXQgYmFkZ2UgaWYgaG90XG4gICAgICAgIGlmICgoY29tcC5sb2NhbEhlYXRDID8/IDApID49IDEyKSB7XG4gICAgICAgICAgY29uc3QgaGVhdFR4dCA9IHRoaXMuYWRkXG4gICAgICAgICAgICAudGV4dChyeCArIHJ3IC0gNiwgcnkgKyA4LCBgJHtjb21wLmxvY2FsSGVhdEN9XHUwMEIwQ2AsIHtcbiAgICAgICAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICAgICAgICBmb250U2l6ZTogYCR7TWF0aC5tYXgoOCwgTWF0aC5mbG9vcih0cyAqIDAuMTMpKX1weGAsXG4gICAgICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgICAgICBjb2xvcjogY29tcC5vdmVyaGVhdGVkID8gJyNmZWNhY2EnIDogJyNmZGJhNzQnLFxuICAgICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6IGNvbXAub3ZlcmhlYXRlZCA/ICcjOTkxYjFiZGQnIDogJyM0MzE0MDdjYycsXG4gICAgICAgICAgICAgIHBhZGRpbmc6IHsgbGVmdDogMiwgcmlnaHQ6IDIsIHRvcDogMCwgYm90dG9tOiAwIH0sXG4gICAgICAgICAgICB9KVxuICAgICAgICAgICAgLnNldE9yaWdpbigxLCAwLjUpO1xuICAgICAgICAgIHRoaXMubGFiZWxDb250YWluZXIuYWRkKGhlYXRUeHQpO1xuICAgICAgICAgIHRoaXMuY29tcE9iamVjdHMucHVzaChoZWF0VHh0KTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBEcmF3IGludGVyYWN0aXZlIHBpbnNcbiAgICAgIGZvciAoY29uc3QgcGluIG9mIHNwZWMucGlucykge1xuICAgICAgICBjb25zdCBweCA9IHJ4ICsgcGluLnJ4ICogcnc7XG4gICAgICAgIGNvbnN0IHB5ID0gcnkgKyBwaW4ucnkgKiByaDtcbiAgICAgICAgdGhpcy5waW5IaXRab25lcy5wdXNoKHtcbiAgICAgICAgICBjb21wSWQ6IGNvbXAuaWQsXG4gICAgICAgICAgcGluSWQ6IHBpbi5pZCxcbiAgICAgICAgICBkaXI6IHBpbi5kaXIsXG4gICAgICAgICAgeDogcHgsXG4gICAgICAgICAgeTogcHksXG4gICAgICAgICAgbGFiZWw6IHBpbi5sYWJlbCxcbiAgICAgICAgfSk7XG5cbiAgICAgICAgY29uc3QgcGluRW5lcmdpemVkID1cbiAgICAgICAgICBwaW4uZGlyID09PSAnb3V0J1xuICAgICAgICAgICAgPyBCb29sZWFuKGNvbXAub3V0cHV0VmFsdWVzPy5bcGluLmlkXSlcbiAgICAgICAgICAgIDogQm9vbGVhbihjb21wLmlucHV0VmFsdWVzPy5bcGluLmlkXSk7XG5cbiAgICAgICAgY29uc3QgcGluRyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICAgIHBpbkcuZmlsbFN0eWxlKHBpbkVuZXJnaXplZCA/IDB4MzRkMzk5IDogcGluLmRpciA9PT0gJ291dCcgPyAweDM4YmRmOCA6IDB4ZjU5ZTBiLCAxKTtcbiAgICAgICAgcGluRy5maWxsQ2lyY2xlKHB4LCBweSwgTWF0aC5tYXgoNS41LCB0cyAqIDAuMDg1KSk7XG4gICAgICAgIHBpbkcubGluZVN0eWxlKDIsIDB4MDcwZDE5LCAxKTtcbiAgICAgICAgcGluRy5zdHJva2VDaXJjbGUocHgsIHB5LCBNYXRoLm1heCg1LjUsIHRzICogMC4wODUpKTtcbiAgICAgICAgdGhpcy5jb21wQ29udGFpbmVyLmFkZChwaW5HKTtcbiAgICAgICAgdGhpcy5jb21wT2JqZWN0cy5wdXNoKHBpbkcpO1xuXG4gICAgICAgIGlmIChjb21wLmtpbmQgIT09ICdpbnB1dCcgJiYgY29tcC5raW5kICE9PSAndmNjJyAmJiBjb21wLmtpbmQgIT09ICdvdXRwdXQnKSB7XG4gICAgICAgICAgY29uc3Qgb2Zmc2V0WCA9IHBpbi5kaXIgPT09ICdpbicgPyAxMCA6IC0xMDtcbiAgICAgICAgICBjb25zdCBhbGlnblggPSBwaW4uZGlyID09PSAnaW4nID8gMCA6IDE7XG4gICAgICAgICAgY29uc3QgcFR4dCA9IHRoaXMuYWRkXG4gICAgICAgICAgICAudGV4dChweCArIG9mZnNldFgsIHB5LCBwaW4ubGFiZWwsIHtcbiAgICAgICAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICAgICAgICBmb250U2l6ZTogYCR7TWF0aC5tYXgoOCwgTWF0aC5mbG9vcih0cyAqIDAuMTMpKX1weGAsXG4gICAgICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgICAgICBjb2xvcjogJyNmOGZhZmMnLFxuICAgICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDIwNjE3Y2MnLFxuICAgICAgICAgICAgICBwYWRkaW5nOiB7IGxlZnQ6IDIsIHJpZ2h0OiAyLCB0b3A6IDAsIGJvdHRvbTogMCB9LFxuICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIC5zZXRPcmlnaW4oYWxpZ25YLCAwLjUpO1xuICAgICAgICAgIHRoaXMubGFiZWxDb250YWluZXIuYWRkKHBUeHQpO1xuICAgICAgICAgIHRoaXMuY29tcE9iamVjdHMucHVzaChwVHh0KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0UGluUG9zKGNvbXBJZDogc3RyaW5nLCBwaW5JZDogc3RyaW5nKTogUGluV29ybGRQb3MgfCB1bmRlZmluZWQge1xuICAgIHJldHVybiB0aGlzLnBpbkhpdFpvbmVzLmZpbmQoKHApID0+IHAuY29tcElkID09PSBjb21wSWQgJiYgcC5waW5JZCA9PT0gcGluSWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlTWFuaGF0dGFuUG9pbnRzKHgxOiBudW1iZXIsIHkxOiBudW1iZXIsIHgyOiBudW1iZXIsIHkyOiBudW1iZXIsIG9mZnNldElkeDogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9W10ge1xuICAgIGNvbnN0IGxhbmVPZmZzZXQgPSAoKG9mZnNldElkeCAlIDUpIC0gMikgKiA3O1xuICAgIGNvbnN0IG1pZFggPSBNYXRoLnJvdW5kKCh4MSArIHgyKSAvIDIpICsgbGFuZU9mZnNldDtcbiAgICBpZiAoeDIgPj0geDEgKyAxMikge1xuICAgICAgcmV0dXJuIFtcbiAgICAgICAgeyB4OiB4MSwgeTogeTEgfSxcbiAgICAgICAgeyB4OiBtaWRYLCB5OiB5MSB9LFxuICAgICAgICB7IHg6IG1pZFgsIHk6IHkyIH0sXG4gICAgICAgIHsgeDogeDIsIHk6IHkyIH0sXG4gICAgICBdO1xuICAgIH1cbiAgICAvLyBMb29wIGFyb3VuZCB2ZXJ0aWNhbGx5IGlmIHRhcmdldCBpcyB0byB0aGUgbGVmdCBvZiBzb3VyY2VcbiAgICBjb25zdCBzdHViID0gMTg7XG4gICAgY29uc3QgbWlkWSA9ICh5MSArIHkyKSAvIDIgKyAoeTEgPD0geTIgPyAtdGhpcy50aWxlU2l6ZSAqIDAuNTUgOiB0aGlzLnRpbGVTaXplICogMC41NSk7XG4gICAgcmV0dXJuIFtcbiAgICAgIHsgeDogeDEsIHk6IHkxIH0sXG4gICAgICB7IHg6IHgxICsgc3R1YiwgeTogeTEgfSxcbiAgICAgIHsgeDogeDEgKyBzdHViLCB5OiBtaWRZIH0sXG4gICAgICB7IHg6IHgyIC0gc3R1YiwgeTogbWlkWSB9LFxuICAgICAgeyB4OiB4MiAtIHN0dWIsIHk6IHkyIH0sXG4gICAgICB7IHg6IHgyLCB5OiB5MiB9LFxuICAgIF07XG4gIH1cblxuICBwcml2YXRlIGRyYXdEeW5hbWljV2lyZXNBbmRPdmVybGF5KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy53aXJlR2Z4IHx8ICF0aGlzLnB1bHNlR2Z4IHx8ICF0aGlzLm92ZXJsYXlHZngpIHJldHVybjtcbiAgICBjb25zdCB3ZyA9IHRoaXMud2lyZUdmeDtcbiAgICBjb25zdCBwZyA9IHRoaXMucHVsc2VHZng7XG4gICAgY29uc3Qgb2cgPSB0aGlzLm92ZXJsYXlHZng7XG4gICAgd2cuY2xlYXIoKTtcbiAgICBwZy5jbGVhcigpO1xuICAgIG9nLmNsZWFyKCk7XG5cbiAgICAvLyBEcmF3IGFsbCB3aXJlcyB3aXRoIGdsb3dpbmcgdHJhY2VzICsgYW5pbWF0ZWQgc2lnbmFsIHBhY2tldHNcbiAgICB0aGlzLndpcmVzLmZvckVhY2goKHcsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgZnJvbSA9IHRoaXMuZ2V0UGluUG9zKHcuZnJvbUNvbXBJZCwgdy5mcm9tUGluSWQpO1xuICAgICAgY29uc3QgdG8gPSB0aGlzLmdldFBpblBvcyh3LnRvQ29tcElkLCB3LnRvUGluSWQpO1xuICAgICAgaWYgKCFmcm9tIHx8ICF0bykgcmV0dXJuO1xuXG4gICAgICBjb25zdCBwdHMgPSB0aGlzLmNvbXB1dGVNYW5oYXR0YW5Qb2ludHMoZnJvbS54LCBmcm9tLnksIHRvLngsIHRvLnksIGlkeCk7XG4gICAgICBjb25zdCBiYXNlQ29sb3IgPSB3Lm5vaXN5XG4gICAgICAgID8gMHhmNTllMGJcbiAgICAgICAgOiB3LmVuZXJnaXplZFxuICAgICAgICAgID8gdGhpcy5vdmVyY2xvY2tlZFxuICAgICAgICAgICAgPyAweGMwODRmY1xuICAgICAgICAgICAgOiAweDM0ZDM5OVxuICAgICAgICAgIDogMHgzMzQxNTU7XG5cbiAgICAgIC8vIE91dGVyIGdsb3cgZm9yIGVuZXJnaXplZCBvciBub2lzeSB3aXJlc1xuICAgICAgaWYgKHcuZW5lcmdpemVkIHx8IHcubm9pc3kpIHtcbiAgICAgICAgd2cubGluZVN0eWxlKDcsIGJhc2VDb2xvciwgMC4yNCk7XG4gICAgICAgIHdnLmJlZ2luUGF0aCgpO1xuICAgICAgICB3Zy5tb3ZlVG8ocHRzWzBdLngsIHB0c1swXS55KTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwdHMubGVuZ3RoOyBpKyspIHdnLmxpbmVUbyhwdHNbaV0ueCwgcHRzW2ldLnkpO1xuICAgICAgICB3Zy5zdHJva2VQYXRoKCk7XG4gICAgICB9XG5cbiAgICAgIHdnLmxpbmVTdHlsZSgzLCBiYXNlQ29sb3IsIDAuOTUpO1xuICAgICAgd2cuYmVnaW5QYXRoKCk7XG4gICAgICB3Zy5tb3ZlVG8ocHRzWzBdLngsIHB0c1swXS55KTtcbiAgICAgIGZvciAobGV0IGkgPSAxOyBpIDwgcHRzLmxlbmd0aDsgaSsrKSB3Zy5saW5lVG8ocHRzW2ldLngsIHB0c1tpXS55KTtcbiAgICAgIHdnLnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gQW5pbWF0ZWQgcHVsc2UgcGFja2V0cyBhbG9uZyBlbmVyZ2l6ZWQgb3Igbm9pc3kgd2lyZXNcbiAgICAgIGlmICh3LmVuZXJnaXplZCB8fCB3Lm5vaXN5KSB7XG4gICAgICAgIHRoaXMuZHJhd1B1bHNlQWxvbmdQYXRoKHBnLCBwdHMsIHRoaXMucHVsc2VQaGFzZSwgdy5ub2lzeSA/IDB4ZmVmMDhhIDogMHhmZmZmZmYpO1xuICAgICAgICB0aGlzLmRyYXdQdWxzZUFsb25nUGF0aChwZywgcHRzLCAodGhpcy5wdWxzZVBoYXNlICsgMC41KSAlIDEsIHcubm9pc3kgPyAweGY1OWUwYiA6IGJhc2VDb2xvcik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBQZW5kaW5nIHdpcmUgcHJldmlld1xuICAgIGlmICh0aGlzLnBlbmRpbmdXaXJlU3RhcnQpIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnBlbmRpbmdXaXJlU3RhcnQ7XG4gICAgICBvZy5saW5lU3R5bGUoMywgMHgzOGJkZjgsIDAuODUpO1xuICAgICAgb2cuYmVnaW5QYXRoKCk7XG4gICAgICBvZy5tb3ZlVG8ocy54LCBzLnkpO1xuICAgICAgb2cubGluZVRvKHRoaXMucG9pbnRlcldvcmxkLngsIHRoaXMucG9pbnRlcldvcmxkLnkpO1xuICAgICAgb2cuc3Ryb2tlUGF0aCgpO1xuICAgICAgb2cuZmlsbFN0eWxlKDB4MzhiZGY4LCAwLjM1KTtcbiAgICAgIG9nLmZpbGxDaXJjbGUocy54LCBzLnksIDEyKTtcbiAgICB9XG5cbiAgICAvLyBQbGFjZW1lbnQgZ2hvc3QgcHJldmlld1xuICAgIGlmICghdGhpcy5pc1RpdGxlRGVtbyAmJiB0aGlzLmhvdmVyVGlsZSAmJiB0aGlzLnRvb2xNb2RlICE9PSAnd2lyZScgJiYgdGhpcy50b29sTW9kZSAhPT0gJ2VyYXNlJykge1xuICAgICAgY29uc3Qgc3BlYyA9IENPTVBPTkVOVF9DQVRBTE9HW3RoaXMudG9vbE1vZGVdO1xuICAgICAgY29uc3QgY2FuUGxhY2UgPSB0aGlzLmNhblBsYWNlQXQodGhpcy50b29sTW9kZSwgdGhpcy5ob3ZlclRpbGUuZ3gsIHRoaXMuaG92ZXJUaWxlLmd5KTtcbiAgICAgIGNvbnN0IGd4ID0gdGhpcy5ib2FyZFggKyB0aGlzLmhvdmVyVGlsZS5neCAqIHRoaXMudGlsZVNpemU7XG4gICAgICBjb25zdCBneSA9IHRoaXMuYm9hcmRZICsgdGhpcy5ob3ZlclRpbGUuZ3kgKiB0aGlzLnRpbGVTaXplO1xuICAgICAgY29uc3QgZ3cgPSBzcGVjLndpZHRoICogdGhpcy50aWxlU2l6ZTtcbiAgICAgIGNvbnN0IGdoID0gc3BlYy5oZWlnaHQgKiB0aGlzLnRpbGVTaXplO1xuXG4gICAgICBvZy5maWxsU3R5bGUoY2FuUGxhY2UgPyAweDM4YmRmOCA6IDB4ZWY0NDQ0LCAwLjE4KTtcbiAgICAgIG9nLmZpbGxSb3VuZGVkUmVjdChneCArIDIsIGd5ICsgMiwgZ3cgLSA0LCBnaCAtIDQsIDgpO1xuICAgICAgb2cubGluZVN0eWxlKDIsIGNhblBsYWNlID8gMHgzOGJkZjggOiAweGVmNDQ0NCwgMC45KTtcbiAgICAgIG9nLnN0cm9rZVJvdW5kZWRSZWN0KGd4ICsgMiwgZ3kgKyAyLCBndyAtIDQsIGdoIC0gNCwgOCk7XG4gICAgfVxuXG4gICAgLy8gSW50ZXJhY3RpdmUgTGV2ZWwgMSBUdXRvcmlhbCBTcG90bGlnaHQgSGlnaGxpZ2h0c1xuICAgIGlmICghdGhpcy5pc1RpdGxlRGVtbyAmJiB0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMuY3VycmVudExldmVsLnR1dG9yaWFsU3RlcHMpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSB0aGlzLmN1cnJlbnRMZXZlbC50dXRvcmlhbFN0ZXBzW3RoaXMudHV0b3JpYWxTdGVwSW5kZXhdO1xuICAgICAgY29uc3QgcHVsc2VBbHBoYSA9IDAuNTUgKyAwLjQ1ICogTWF0aC5zaW4odGhpcy5wdWxzZVBoYXNlICogTWF0aC5QSSAqIDIpO1xuICAgICAgaWYgKHN0ZXA/LmhpZ2hsaWdodFRpbGUpIHtcbiAgICAgICAgY29uc3QgaHQgPSBzdGVwLmhpZ2hsaWdodFRpbGU7XG4gICAgICAgIGNvbnN0IGh4ID0gdGhpcy5ib2FyZFggKyBodC5neCAqIHRoaXMudGlsZVNpemU7XG4gICAgICAgIGNvbnN0IGh5ID0gdGhpcy5ib2FyZFkgKyBodC5neSAqIHRoaXMudGlsZVNpemU7XG4gICAgICAgIGNvbnN0IGh3ID0gKGh0LncgPz8gMSkgKiB0aGlzLnRpbGVTaXplO1xuICAgICAgICBjb25zdCBoaCA9IChodC5oID8/IDEpICogdGhpcy50aWxlU2l6ZTtcbiAgICAgICAgb2cuZmlsbFN0eWxlKDB4MzhiZGY4LCAwLjE0ICogcHVsc2VBbHBoYSk7XG4gICAgICAgIG9nLmZpbGxSb3VuZGVkUmVjdChoeCArIDIsIGh5ICsgMiwgaHcgLSA0LCBoaCAtIDQsIDEwKTtcbiAgICAgICAgb2cubGluZVN0eWxlKDMsIDB4MzhiZGY4LCBwdWxzZUFscGhhKTtcbiAgICAgICAgb2cuc3Ryb2tlUm91bmRlZFJlY3QoaHggKyAyLCBoeSArIDIsIGh3IC0gNCwgaGggLSA0LCAxMCk7XG4gICAgICB9XG4gICAgICBpZiAoc3RlcD8uaGlnaGxpZ2h0V2lyZSkge1xuICAgICAgICBjb25zdCBodyA9IHN0ZXAuaGlnaGxpZ2h0V2lyZTtcbiAgICAgICAgY29uc3QgZmlyc3RSZWxheSA9IHRoaXMuY29tcG9uZW50cy5maW5kKChjKSA9PiBjLmtpbmQgPT09ICdyZWxheScpO1xuICAgICAgICBjb25zdCBmcm9tSWQgPSBody5mcm9tSWQgPT09ICdfX2ZpcnN0X3JlbGF5X18nID8gZmlyc3RSZWxheT8uaWQgPz8gJycgOiBody5mcm9tSWQ7XG4gICAgICAgIGNvbnN0IHRvSWQgPSBody50b0lkID09PSAnX19maXJzdF9yZWxheV9fJyA/IGZpcnN0UmVsYXk/LmlkID8/ICcnIDogaHcudG9JZDtcbiAgICAgICAgY29uc3QgZnJvbSA9IHRoaXMuZ2V0UGluUG9zKGZyb21JZCwgaHcuZnJvbVBpbik7XG4gICAgICAgIGNvbnN0IHRvID0gdGhpcy5nZXRQaW5Qb3ModG9JZCwgaHcudG9QaW4pO1xuICAgICAgICBpZiAoZnJvbSAmJiB0bykge1xuICAgICAgICAgIG9nLmxpbmVTdHlsZSgzLCAweDM4YmRmOCwgMC40NSAqIHB1bHNlQWxwaGEpO1xuICAgICAgICAgIG9nLmJlZ2luUGF0aCgpO1xuICAgICAgICAgIG9nLm1vdmVUbyhmcm9tLngsIGZyb20ueSk7XG4gICAgICAgICAgb2cubGluZVRvKHRvLngsIHRvLnkpO1xuICAgICAgICAgIG9nLnN0cm9rZVBhdGgoKTtcblxuICAgICAgICAgIG9nLmxpbmVTdHlsZSgzLCAweGZhY2MxNSwgcHVsc2VBbHBoYSk7XG4gICAgICAgICAgb2cuc3Ryb2tlQ2lyY2xlKGZyb20ueCwgZnJvbS55LCAxMyArIDMgKiBwdWxzZUFscGhhKTtcbiAgICAgICAgICBvZy5zdHJva2VDaXJjbGUodG8ueCwgdG8ueSwgMTMgKyAzICogcHVsc2VBbHBoYSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdQdWxzZUFsb25nUGF0aChcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgcHRzOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH1bXSxcbiAgICB0Tm9ybTogbnVtYmVyLFxuICAgIGNvbG9yOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGxldCB0b3RhbExlbiA9IDA7XG4gICAgY29uc3Qgc2VnTGVuczogbnVtYmVyW10gPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHB0cy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KHB0c1tpICsgMV0ueCAtIHB0c1tpXS54LCBwdHNbaSArIDFdLnkgLSBwdHNbaV0ueSk7XG4gICAgICBzZWdMZW5zLnB1c2goZCk7XG4gICAgICB0b3RhbExlbiArPSBkO1xuICAgIH1cbiAgICBpZiAodG90YWxMZW4gPD0gMSkgcmV0dXJuO1xuICAgIGxldCB0YXJnZXQgPSB0Tm9ybSAqIHRvdGFsTGVuO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2VnTGVucy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKHRhcmdldCA8PSBzZWdMZW5zW2ldIHx8IGkgPT09IHNlZ0xlbnMubGVuZ3RoIC0gMSkge1xuICAgICAgICBjb25zdCByYXRpbyA9IHNlZ0xlbnNbaV0gPiAwID8gdGFyZ2V0IC8gc2VnTGVuc1tpXSA6IDA7XG4gICAgICAgIGNvbnN0IHB4ID0gcHRzW2ldLnggKyAocHRzW2kgKyAxXS54IC0gcHRzW2ldLngpICogcmF0aW87XG4gICAgICAgIGNvbnN0IHB5ID0gcHRzW2ldLnkgKyAocHRzW2kgKyAxXS55IC0gcHRzW2ldLnkpICogcmF0aW87XG4gICAgICAgIGcuZmlsbFN0eWxlKGNvbG9yLCAwLjk1KTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHB4LCBweSwgMy44KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgdGFyZ2V0IC09IHNlZ0xlbnNbaV07XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIb3ZlclRpbGUod3g6IG51bWJlciwgd3k6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGd4ID0gTWF0aC5mbG9vcigod3ggLSB0aGlzLmJvYXJkWCkgLyB0aGlzLnRpbGVTaXplKTtcbiAgICBjb25zdCBneSA9IE1hdGguZmxvb3IoKHd5IC0gdGhpcy5ib2FyZFkpIC8gdGhpcy50aWxlU2l6ZSk7XG4gICAgaWYgKGd4ID49IDAgJiYgZ3ggPCB0aGlzLmN1cnJlbnRMZXZlbC5ncmlkQ29scyAmJiBneSA+PSAwICYmIGd5IDwgdGhpcy5jdXJyZW50TGV2ZWwuZ3JpZFJvd3MpIHtcbiAgICAgIHRoaXMuaG92ZXJUaWxlID0geyBneCwgZ3kgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5ob3ZlclRpbGUgPSBudWxsO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluZFBpbkF0KHd4OiBudW1iZXIsIHd5OiBudW1iZXIpOiBQaW5Xb3JsZFBvcyB8IG51bGwge1xuICAgIGNvbnN0IGhpdFJhZGl1cyA9IE1hdGgubWF4KDE4LCB0aGlzLnRpbGVTaXplICogMC4yOCk7XG4gICAgbGV0IGJlc3Q6IFBpbldvcmxkUG9zIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REaXN0ID0gaGl0UmFkaXVzO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBpbkhpdFpvbmVzKSB7XG4gICAgICBjb25zdCBkID0gTWF0aC5oeXBvdCh3eCAtIHAueCwgd3kgLSBwLnkpO1xuICAgICAgaWYgKGQgPCBiZXN0RGlzdCkge1xuICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgIGJlc3QgPSBwO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYmVzdDtcbiAgfVxuXG4gIHByaXZhdGUgZmluZENvbXBvbmVudEF0KGd4OiBudW1iZXIsIGd5OiBudW1iZXIpOiBQbGFjZWRDb21wb25lbnQgfCBudWxsIHtcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jb21wb25lbnRzKSB7XG4gICAgICBjb25zdCBzcGVjID0gQ09NUE9ORU5UX0NBVEFMT0dbYy5raW5kXTtcbiAgICAgIGlmIChneCA+PSBjLmd4ICYmIGd4IDwgYy5neCArIHNwZWMud2lkdGggJiYgZ3kgPj0gYy5neSAmJiBneSA8IGMuZ3kgKyBzcGVjLmhlaWdodCkge1xuICAgICAgICByZXR1cm4gYztcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIGZpbmRXaXJlQXQod3g6IG51bWJlciwgd3k6IG51bWJlcik6IFdpcmUgfCBudWxsIHtcbiAgICBmb3IgKGxldCBpZHggPSAwOyBpZHggPCB0aGlzLndpcmVzLmxlbmd0aDsgaWR4KyspIHtcbiAgICAgIGNvbnN0IHcgPSB0aGlzLndpcmVzW2lkeF07XG4gICAgICBjb25zdCBmcm9tID0gdGhpcy5nZXRQaW5Qb3Mody5mcm9tQ29tcElkLCB3LmZyb21QaW5JZCk7XG4gICAgICBjb25zdCB0byA9IHRoaXMuZ2V0UGluUG9zKHcudG9Db21wSWQsIHcudG9QaW5JZCk7XG4gICAgICBpZiAoIWZyb20gfHwgIXRvKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHB0cyA9IHRoaXMuY29tcHV0ZU1hbmhhdHRhblBvaW50cyhmcm9tLngsIGZyb20ueSwgdG8ueCwgdG8ueSwgaWR4KTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHRzLmxlbmd0aCAtIDE7IGkrKykge1xuICAgICAgICBpZiAodGhpcy5wb2ludFRvU2VnbWVudERpc3Qod3gsIHd5LCBwdHNbaV0ueCwgcHRzW2ldLnksIHB0c1tpICsgMV0ueCwgcHRzW2kgKyAxXS55KSA8IDEwKSB7XG4gICAgICAgICAgcmV0dXJuIHc7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIHBvaW50VG9TZWdtZW50RGlzdChweDogbnVtYmVyLCBweTogbnVtYmVyLCB4MTogbnVtYmVyLCB5MTogbnVtYmVyLCB4MjogbnVtYmVyLCB5MjogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBkeCA9IHgyIC0geDE7XG4gICAgY29uc3QgZHkgPSB5MiAtIHkxO1xuICAgIGNvbnN0IGxlblNxID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgaWYgKGxlblNxID09PSAwKSByZXR1cm4gTWF0aC5oeXBvdChweCAtIHgxLCBweSAtIHkxKTtcbiAgICBjb25zdCB0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKChweCAtIHgxKSAqIGR4ICsgKHB5IC0geTEpICogZHkpIC8gbGVuU3EpKTtcbiAgICByZXR1cm4gTWF0aC5oeXBvdChweCAtICh4MSArIHQgKiBkeCksIHB5IC0gKHkxICsgdCAqIGR5KSk7XG4gIH1cblxuICBwcml2YXRlIGNhblBsYWNlQXQoa2luZDogQ29tcG9uZW50S2luZCwgZ3g6IG51bWJlciwgZ3k6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHNwZWMgPSBDT01QT05FTlRfQ0FUQUxPR1traW5kXTtcbiAgICAvLyBLZWVwIGNvbHVtbnMgMCBhbmQgY29scy0xIHJlc2VydmVkIGZvciBmaXhlZCB0ZXJtaW5hbHNcbiAgICBpZiAoZ3ggPCAxIHx8IGd5IDwgMCB8fCBneCArIHNwZWMud2lkdGggPiB0aGlzLmN1cnJlbnRMZXZlbC5ncmlkQ29scyAtIDEgfHwgZ3kgKyBzcGVjLmhlaWdodCA+IHRoaXMuY3VycmVudExldmVsLmdyaWRSb3dzKSB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIGZvciAobGV0IHggPSBneDsgeCA8IGd4ICsgc3BlYy53aWR0aDsgeCsrKSB7XG4gICAgICBmb3IgKGxldCB5ID0gZ3k7IHkgPCBneSArIHNwZWMuaGVpZ2h0OyB5KyspIHtcbiAgICAgICAgaWYgKHRoaXMuZmluZENvbXBvbmVudEF0KHgsIHkpKSByZXR1cm4gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSaWdodENsaWNrKHd4OiBudW1iZXIsIHd5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wZW5kaW5nV2lyZVN0YXJ0KSB7XG4gICAgICB0aGlzLnBlbmRpbmdXaXJlU3RhcnQgPSBudWxsO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmVyYXNlQXQod3gsIHd5KTtcbiAgfVxuXG4gIHByaXZhdGUgZXJhc2VBdCh3eDogbnVtYmVyLCB3eTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZ3ggPSBNYXRoLmZsb29yKCh3eCAtIHRoaXMuYm9hcmRYKSAvIHRoaXMudGlsZVNpemUpO1xuICAgIGNvbnN0IGd5ID0gTWF0aC5mbG9vcigod3kgLSB0aGlzLmJvYXJkWSkgLyB0aGlzLnRpbGVTaXplKTtcbiAgICBjb25zdCBjb21wID0gdGhpcy5maW5kQ29tcG9uZW50QXQoZ3gsIGd5KTtcbiAgICBpZiAoY29tcCAmJiAhY29tcC5sb2NrZWQpIHtcbiAgICAgIHRoaXMuY29tcG9uZW50cyA9IHRoaXMuY29tcG9uZW50cy5maWx0ZXIoKGMpID0+IGMuaWQgIT09IGNvbXAuaWQpO1xuICAgICAgdGhpcy53aXJlcyA9IHRoaXMud2lyZXMuZmlsdGVyKCh3KSA9PiB3LmZyb21Db21wSWQgIT09IGNvbXAuaWQgJiYgdy50b0NvbXBJZCAhPT0gY29tcC5pZCk7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5RXJhc2UoKTtcbiAgICAgIHRoaXMucmVjb21wdXRlTGl2ZVN0YXRlKCk7XG4gICAgICB0aGlzLnJlYnVpbGRDb21wb25lbnRWaXN1YWxzKCk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgd2lyZSA9IHRoaXMuZmluZFdpcmVBdCh3eCwgd3kpO1xuICAgIGlmICh3aXJlKSB7XG4gICAgICB0aGlzLndpcmVzID0gdGhpcy53aXJlcy5maWx0ZXIoKHcpID0+IHcuaWQgIT09IHdpcmUuaWQpO1xuICAgICAgdGhpcy5hdWRpbz8ucGxheUVyYXNlKCk7XG4gICAgICB0aGlzLnJlY29tcHV0ZUxpdmVTdGF0ZSgpO1xuICAgICAgdGhpcy5yZWJ1aWxkQ29tcG9uZW50VmlzdWFscygpO1xuICAgICAgdGhpcy5idXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVCb2FyZENsaWNrKHd4OiBudW1iZXIsIHd5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaW1SdW5uaW5nKSB7XG4gICAgICB0aGlzLnN0b3BTaW11bGF0aW9uKCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudG9vbE1vZGUgPT09ICdlcmFzZScpIHtcbiAgICAgIHRoaXMuZXJhc2VBdCh3eCwgd3kpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDEuIENoZWNrIGlmIGNsaWNraW5nIGEgcGluICh3b3JrcyBpbiBXaXJlIG1vZGUgT1IgYW55dGltZSBhIHdpcmUgaXMgYWxyZWFkeSBwZW5kaW5nISlcbiAgICBjb25zdCBwaW4gPSB0aGlzLmZpbmRQaW5BdCh3eCwgd3kpO1xuICAgIGlmIChwaW4gJiYgKHRoaXMudG9vbE1vZGUgPT09ICd3aXJlJyB8fCB0aGlzLnBlbmRpbmdXaXJlU3RhcnQgIT09IG51bGwpKSB7XG4gICAgICB0aGlzLmhhbmRsZVBpbkNsaWNrKHBpbik7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMi4gQ2hlY2sgaWYgY2xpY2tpbmcgYW4gSW5wdXQgdGVybWluYWwgYm9keSB0byB0b2dnbGUgbWFudWFsIDAvMSB0ZXN0IHNpZ25hbFxuICAgIGNvbnN0IGd4ID0gTWF0aC5mbG9vcigod3ggLSB0aGlzLmJvYXJkWCkgLyB0aGlzLnRpbGVTaXplKTtcbiAgICBjb25zdCBneSA9IE1hdGguZmxvb3IoKHd5IC0gdGhpcy5ib2FyZFkpIC8gdGhpcy50aWxlU2l6ZSk7XG4gICAgY29uc3QgaGl0Q29tcCA9IHRoaXMuZmluZENvbXBvbmVudEF0KGd4LCBneSk7XG4gICAgaWYgKGhpdENvbXAgJiYgaGl0Q29tcC5raW5kID09PSAnaW5wdXQnICYmIHRoaXMudG9vbE1vZGUgPT09ICd3aXJlJyAmJiAhdGhpcy5wZW5kaW5nV2lyZVN0YXJ0KSB7XG4gICAgICB0aGlzLm1hbnVhbElucHV0c1toaXRDb21wLmlkXSA9ICF0aGlzLm1hbnVhbElucHV0c1toaXRDb21wLmlkXTtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlTd2l0Y2hUaWNrKHRoaXMuY3VycmVudExldmVsLmVyYSwgdGhpcy5tYW51YWxJbnB1dHNbaGl0Q29tcC5pZF0pO1xuICAgICAgdGhpcy5yZWNvbXB1dGVMaXZlU3RhdGUoKTtcbiAgICAgIHRoaXMucmVidWlsZENvbXBvbmVudFZpc3VhbHMoKTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDMuIElmIGluIHdpcmUgbW9kZSBhbmQgY2xpY2tpbmcgYW4gZXhpc3Rpbmcgd2lyZSAobm90IG5lYXIgYSBwaW4pLCByZW1vdmUgaXRcbiAgICBpZiAodGhpcy50b29sTW9kZSA9PT0gJ3dpcmUnKSB7XG4gICAgICBpZiAodGhpcy5wZW5kaW5nV2lyZVN0YXJ0KSB7XG4gICAgICAgIHRoaXMucGVuZGluZ1dpcmVTdGFydCA9IG51bGw7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHdpcmUgPSB0aGlzLmZpbmRXaXJlQXQod3gsIHd5KTtcbiAgICAgIGlmICh3aXJlKSB7XG4gICAgICAgIHRoaXMud2lyZXMgPSB0aGlzLndpcmVzLmZpbHRlcigodykgPT4gdy5pZCAhPT0gd2lyZS5pZCk7XG4gICAgICAgIHRoaXMuYXVkaW8/LnBsYXlFcmFzZSgpO1xuICAgICAgICB0aGlzLnJlY29tcHV0ZUxpdmVTdGF0ZSgpO1xuICAgICAgICB0aGlzLnJlYnVpbGRDb21wb25lbnRWaXN1YWxzKCk7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDQuIENvbXBvbmVudCBwbGFjZW1lbnQgbW9kZVxuICAgIGNvbnN0IGtpbmQgPSB0aGlzLnRvb2xNb2RlIGFzIENvbXBvbmVudEtpbmQ7XG4gICAgaWYgKHRoaXMuY2FuUGxhY2VBdChraW5kLCBneCwgZ3kpKSB7XG4gICAgICBjb25zdCBuZXdDb21wOiBQbGFjZWRDb21wb25lbnQgPSB7XG4gICAgICAgIGlkOiBgY18ke3RoaXMuY29tcElkU2VxKyt9YCxcbiAgICAgICAga2luZCxcbiAgICAgICAgZ3gsXG4gICAgICAgIGd5LFxuICAgICAgfTtcbiAgICAgIHRoaXMuY29tcG9uZW50cy5wdXNoKG5ld0NvbXApO1xuICAgICAgdGhpcy5hdWRpbz8ucGxheVBsYWNlKHRoaXMuY3VycmVudExldmVsLmVyYSk7XG4gICAgICAvLyBBdXRvLXN3aXRjaCB0byB3aXJlIHRvb2wgYWZ0ZXIgcGxhY2luZyBpbiB0dXRvcmlhbCBzbyBwbGF5ZXIgY2FuIHdpcmUgc21vb3RobHlcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPT09IDEpIHtcbiAgICAgICAgdGhpcy50b29sTW9kZSA9ICd3aXJlJztcbiAgICAgIH1cbiAgICAgIHRoaXMucmVjb21wdXRlTGl2ZVN0YXRlKCk7XG4gICAgICB0aGlzLnJlYnVpbGRDb21wb25lbnRWaXN1YWxzKCk7XG4gICAgICB0aGlzLmNoZWNrVHV0b3JpYWxBZHZhbmNlKCk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheUVycm9yKCk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdzdGF0dXNNZXNzYWdlJywgJ1BsYWNlIGNvbXBvbmVudHMgb24gb3BlbiBpbm5lciBib2FyZCB0aWxlcy4nLCAnd2FybicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUGluQ2xpY2socGluOiBQaW5Xb3JsZFBvcyk6IHZvaWQge1xuICAgIGlmICghdGhpcy5wZW5kaW5nV2lyZVN0YXJ0KSB7XG4gICAgICB0aGlzLnBlbmRpbmdXaXJlU3RhcnQgPSBwaW47XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5V2lyZVNuYXAoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBzdGFydCA9IHRoaXMucGVuZGluZ1dpcmVTdGFydDtcbiAgICB0aGlzLnBlbmRpbmdXaXJlU3RhcnQgPSBudWxsO1xuXG4gICAgaWYgKHN0YXJ0LmNvbXBJZCA9PT0gcGluLmNvbXBJZCkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoc3RhcnQuZGlyID09PSBwaW4uZGlyKSB7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5RXJyb3IoKTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXR1c01lc3NhZ2UnLCAnQ29ubmVjdCBhbiBPdXRwdXQgcGluIChibHVlKSB0byBhbiBJbnB1dCBwaW4gKGFtYmVyKSEnLCAnd2FybicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGZyb20gPSBzdGFydC5kaXIgPT09ICdvdXQnID8gc3RhcnQgOiBwaW47XG4gICAgY29uc3QgdG8gPSBzdGFydC5kaXIgPT09ICdpbicgPyBzdGFydCA6IHBpbjtcblxuICAgIC8vIEF2b2lkIGR1cGxpY2F0ZSB3aXJlXG4gICAgY29uc3QgZXhpc3RzID0gdGhpcy53aXJlcy5zb21lKFxuICAgICAgKHcpID0+XG4gICAgICAgIHcuZnJvbUNvbXBJZCA9PT0gZnJvbS5jb21wSWQgJiZcbiAgICAgICAgdy5mcm9tUGluSWQgPT09IGZyb20ucGluSWQgJiZcbiAgICAgICAgdy50b0NvbXBJZCA9PT0gdG8uY29tcElkICYmXG4gICAgICAgIHcudG9QaW5JZCA9PT0gdG8ucGluSWQsXG4gICAgKTtcbiAgICBpZiAoZXhpc3RzKSB7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdzdGF0dXNNZXNzYWdlJywgJ1dpcmUgYWxyZWFkeSBjb25uZWN0ZWQgdGhlcmUuJywgJ2luZm8nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLndpcmVzLnB1c2goe1xuICAgICAgaWQ6IGB3XyR7dGhpcy53aXJlSWRTZXErK31gLFxuICAgICAgZnJvbUNvbXBJZDogZnJvbS5jb21wSWQsXG4gICAgICBmcm9tUGluSWQ6IGZyb20ucGluSWQsXG4gICAgICB0b0NvbXBJZDogdG8uY29tcElkLFxuICAgICAgdG9QaW5JZDogdG8ucGluSWQsXG4gICAgfSk7XG4gICAgdGhpcy5hdWRpbz8ucGxheVdpcmVTbmFwKCk7XG4gICAgdGhpcy5yZWNvbXB1dGVMaXZlU3RhdGUoKTtcbiAgICB0aGlzLnJlYnVpbGRDb21wb25lbnRWaXN1YWxzKCk7XG4gICAgdGhpcy5jaGVja1R1dG9yaWFsQWR2YW5jZSgpO1xuICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWNvbXB1dGVMaXZlU3RhdGUoKTogdm9pZCB7XG4gICAgZXZhbHVhdGVTaW5nbGVTdGVwKHRoaXMuY29tcG9uZW50cywgdGhpcy53aXJlcywgdGhpcy5tYW51YWxJbnB1dHMsIGZhbHNlKTtcbiAgICBjb25zdCBmdWxsID0gZXZhbHVhdGVGdWxsVHJ1dGhUYWJsZSh0aGlzLmN1cnJlbnRMZXZlbCwgdGhpcy5jb21wb25lbnRzLCB0aGlzLndpcmVzLCB0aGlzLm92ZXJjbG9ja2VkKTtcbiAgICB0aGlzLmxhc3RNZXRyaWNzID0gZnVsbC5tZXRyaWNzO1xuICAgIC8vIFJlc3RvcmUgbGl2ZSBtYW51YWwgaW5wdXQgdmlzdWFsIHN0YXRlIGFmdGVyIGZ1bGwgdHJ1dGggdGFibGUgY2hlY2tcbiAgICBldmFsdWF0ZVNpbmdsZVN0ZXAodGhpcy5jb21wb25lbnRzLCB0aGlzLndpcmVzLCB0aGlzLm1hbnVhbElucHV0cywgZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1R1dG9yaWFsQWR2YW5jZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudHV0b3JpYWxBY3RpdmUgfHwgIXRoaXMuY3VycmVudExldmVsLnR1dG9yaWFsU3RlcHMpIHJldHVybjtcbiAgICBjb25zdCBzdGVwcyA9IHRoaXMuY3VycmVudExldmVsLnR1dG9yaWFsU3RlcHM7XG4gICAgbGV0IGlkeCA9IHRoaXMudHV0b3JpYWxTdGVwSW5kZXg7XG5cbiAgICBjb25zdCBmaXJzdFJlbGF5ID0gdGhpcy5jb21wb25lbnRzLmZpbmQoKGMpID0+IGMua2luZCA9PT0gJ3JlbGF5Jyk7XG4gICAgY29uc3QgaGFzV2lyZSA9IChmcm9tSWQ6IHN0cmluZywgZnJvbVBpbjogc3RyaW5nLCB0b0lkOiBzdHJpbmcsIHRvUGluOiBzdHJpbmcpID0+XG4gICAgICB0aGlzLndpcmVzLnNvbWUoXG4gICAgICAgICh3KSA9PiB3LmZyb21Db21wSWQgPT09IGZyb21JZCAmJiB3LmZyb21QaW5JZCA9PT0gZnJvbVBpbiAmJiB3LnRvQ29tcElkID09PSB0b0lkICYmIHcudG9QaW5JZCA9PT0gdG9QaW4sXG4gICAgICApO1xuXG4gICAgaWYgKGlkeCA9PT0gMCAmJiAodGhpcy50b29sTW9kZSA9PT0gJ3JlbGF5JyB8fCBmaXJzdFJlbGF5KSkgaWR4ID0gMTtcbiAgICBpZiAoaWR4ID09PSAxICYmIGZpcnN0UmVsYXkpIGlkeCA9IDI7XG4gICAgaWYgKGlkeCA9PT0gMiAmJiBmaXJzdFJlbGF5ICYmIGhhc1dpcmUoJ2luX2EnLCAnb3V0JywgZmlyc3RSZWxheS5pZCwgJ2NvaWwnKSkgaWR4ID0gMztcbiAgICBpZiAoaWR4ID09PSAzICYmIGZpcnN0UmVsYXkgJiYgaGFzV2lyZSgndmNjXzEnLCAnb3V0JywgZmlyc3RSZWxheS5pZCwgJ2luJykpIGlkeCA9IDQ7XG4gICAgaWYgKGlkeCA9PT0gNCAmJiBmaXJzdFJlbGF5ICYmIGhhc1dpcmUoZmlyc3RSZWxheS5pZCwgJ291dCcsICdvdXRfeScsICdpbicpKSBpZHggPSA1O1xuXG4gICAgaWYgKGlkeCAhPT0gdGhpcy50dXRvcmlhbFN0ZXBJbmRleCAmJiBpZHggPCBzdGVwcy5sZW5ndGgpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPSBpZHg7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCd0dXRvcmlhbFByb2dyZXNzJywgaWR4KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0RXJhQWNjZW50SGV4KCk6IHN0cmluZyB7XG4gICAgcmV0dXJuIEVSQVNbdGhpcy5jdXJyZW50TGV2ZWwuZXJhXS5hY2NlbnRIZXg7XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgdHlwZSB7IENvbXBvbmVudEtpbmQsIENvbXBvbmVudFNwZWMsIENvbmNlcHRQb3B1cCwgRXJhSWQsIFZvY2FiRW50cnkgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgRXJhSW5mbyB7XG4gIGlkOiBFcmFJZDtcbiAgbmFtZTogc3RyaW5nO1xuICBzaG9ydE5hbWU6IHN0cmluZztcbiAgeWVhcnM6IHN0cmluZztcbiAgc3BlZWRMYWJlbDogc3RyaW5nO1xuICBhY2NlbnRIZXg6IHN0cmluZztcbiAgdGFnbGluZTogc3RyaW5nO1xufVxuXG5leHBvcnQgY29uc3QgRVJBUzogUmVjb3JkPEVyYUlkLCBFcmFJbmZvPiA9IHtcbiAgcmVsYXk6IHtcbiAgICBpZDogJ3JlbGF5JyxcbiAgICBuYW1lOiAnRXJhIEk6IEVsZWN0cm9tYWduZXRpYyBSZWxheXMnLFxuICAgIHNob3J0TmFtZTogJ1JlbGF5cyAoMTk0MHMpJyxcbiAgICB5ZWFyczogJzE5MzdcdTIwMTMxOTQ2JyxcbiAgICBzcGVlZExhYmVsOiAnfjE1IEh6JyxcbiAgICBhY2NlbnRIZXg6ICcjZjU5ZTBiJyxcbiAgICB0YWdsaW5lOiAnUm9vbS1zaXplZCBjb21wdXRlcnMgYnVpbHQgZnJvbSBjbGlja2luZyBicmFzcyAmIGNvcHBlciBzd2l0Y2hlcy4nLFxuICB9LFxuICB0dWJlOiB7XG4gICAgaWQ6ICd0dWJlJyxcbiAgICBuYW1lOiAnRXJhIElJOiBWYWN1dW0gVHViZXMnLFxuICAgIHNob3J0TmFtZTogJ1ZhY3V1bSBUdWJlcyAoMTk1MHMpJyxcbiAgICB5ZWFyczogJzE5NDZcdTIwMTMxOTU4JyxcbiAgICBzcGVlZExhYmVsOiAnfjI1IGtIeicsXG4gICAgYWNjZW50SGV4OiAnI2ZiNzE4NScsXG4gICAgdGFnbGluZTogJ0dsb3dpbmcgZ2xhc3MgdHJpb2RlcyBzd2l0Y2ggMSw2MDBcdTAwRDcgZmFzdGVyXHUyMDE0YnV0IHJ1biBzY29yY2hpbmcgaG90IScsXG4gIH0sXG4gIHRyYW5zaXN0b3I6IHtcbiAgICBpZDogJ3RyYW5zaXN0b3InLFxuICAgIG5hbWU6ICdFcmEgSUlJOiBTb2xpZC1TdGF0ZSBUcmFuc2lzdG9ycycsXG4gICAgc2hvcnROYW1lOiAnVHJhbnNpc3RvcnMgKDE5NjBzKyknLFxuICAgIHllYXJzOiAnMTk1OFx1MjAxM01vZGVybicsXG4gICAgc3BlZWRMYWJlbDogJzE1MCsgTUh6JyxcbiAgICBhY2NlbnRIZXg6ICcjMzhiZGY4JyxcbiAgICB0YWdsaW5lOiAnTWljcm9zY29waWMgc2lsaWNvbiBzd2l0Y2hlcyBsZWFwIG1pbGxpb25zIG9mIHRpbWVzIGZhc3RlciBvbiB0aW55IGNoaXBzLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQ09NUE9ORU5UX0NBVEFMT0c6IFJlY29yZDxDb21wb25lbnRLaW5kLCBDb21wb25lbnRTcGVjPiA9IHtcbiAgaW5wdXQ6IHtcbiAgICBraW5kOiAnaW5wdXQnLFxuICAgIG5hbWU6ICdTaWduYWwgSW5wdXQnLFxuICAgIHNob3J0TmFtZTogJ0lOUFVUJyxcbiAgICBlcmE6ICdhbGwnLFxuICAgIHdpZHRoOiAxLFxuICAgIGhlaWdodDogMSxcbiAgICBwb3dlclc6IDAsXG4gICAgaGVhdEM6IDAsXG4gICAgc3BlZWRIejogMCxcbiAgICBzcHJpdGVLZXk6ICdsb2dpY19pYycsXG4gICAgYWNjZW50Q29sb3I6IDB4MzhiZGY4LFxuICAgIGFjY2VudEhleDogJyMzOGJkZjgnLFxuICAgIHN1bW1hcnk6ICdTZW5kcyBhIDEgKE9OKSBvciAwIChPRkYpIGVsZWN0cmljYWwgc2lnbmFsIGludG8geW91ciBjaXJjdWl0LiBDbGljayB0byB0b2dnbGUgbWFudWFsbHkhJyxcbiAgICB2b2NhYktleTogJ2JpbmFyeScsXG4gICAgcGluczogW1xuICAgICAgeyBpZDogJ291dCcsIGxhYmVsOiAnT1VUJywgZGlyOiAnb3V0Jywgcng6IDAuOTYsIHJ5OiAwLjUsIHRvb2x0aXA6ICdTaWduYWwgb3V0cHV0IHBpbiAoMSA9IE9OLCAwID0gT0ZGKS4nIH0sXG4gICAgXSxcbiAgfSxcbiAgdmNjOiB7XG4gICAga2luZDogJ3ZjYycsXG4gICAgbmFtZTogJ1Bvd2VyIFJhaWwgKCs1ViknLFxuICAgIHNob3J0TmFtZTogJ1ZDQyArNVYnLFxuICAgIGVyYTogJ2FsbCcsXG4gICAgd2lkdGg6IDEsXG4gICAgaGVpZ2h0OiAxLFxuICAgIHBvd2VyVzogMCxcbiAgICBoZWF0QzogMCxcbiAgICBzcGVlZEh6OiAwLFxuICAgIHNwcml0ZUtleTogJ2xvZ2ljX2ljJyxcbiAgICBhY2NlbnRDb2xvcjogMHhmYWNjMTUsXG4gICAgYWNjZW50SGV4OiAnI2ZhY2MxNScsXG4gICAgc3VtbWFyeTogJ0NvbnN0YW50IE9OICgrNVYpIGVsZWN0cmljYWwgcG93ZXIgc3VwcGx5IGZvciBzd2l0Y2hlcyBhbmQgaW52ZXJ0ZXJzLicsXG4gICAgdm9jYWJLZXk6ICdwb3dlcl9idWRnZXQnLFxuICAgIHBpbnM6IFtcbiAgICAgIHsgaWQ6ICdvdXQnLCBsYWJlbDogJys1VicsIGRpcjogJ291dCcsIHJ4OiAwLjk2LCByeTogMC41LCB0b29sdGlwOiAnQWx3YXlzLU9OIGVsZWN0cmljYWwgcG93ZXIgc291cmNlLicgfSxcbiAgICBdLFxuICB9LFxuICBvdXRwdXQ6IHtcbiAgICBraW5kOiAnb3V0cHV0JyxcbiAgICBuYW1lOiAnT3V0cHV0IExhbXAnLFxuICAgIHNob3J0TmFtZTogJ09VVFBVVCcsXG4gICAgZXJhOiAnYWxsJyxcbiAgICB3aWR0aDogMSxcbiAgICBoZWlnaHQ6IDEsXG4gICAgcG93ZXJXOiAwLFxuICAgIGhlYXRDOiAwLFxuICAgIHNwZWVkSHo6IDAsXG4gICAgc3ByaXRlS2V5OiAnbG9naWNfaWMnLFxuICAgIGFjY2VudENvbG9yOiAweDM0ZDM5OSxcbiAgICBhY2NlbnRIZXg6ICcjMzRkMzk5JyxcbiAgICBzdW1tYXJ5OiAnVGFyZ2V0IGxhbXAgdGhhdCBjaGVja3MgaWYgeW91ciBjaXJjdWl0IG1hdGNoZXMgdGhlIGxldmVsIFRydXRoIFRhYmxlLicsXG4gICAgdm9jYWJLZXk6ICd0cnV0aF90YWJsZScsXG4gICAgcGluczogW1xuICAgICAgeyBpZDogJ2luJywgbGFiZWw6ICdJTicsIGRpcjogJ2luJywgcng6IDAuMDQsIHJ5OiAwLjUsIHRvb2x0aXA6ICdDb25uZWN0IHlvdXIgZmluYWwgY2lyY3VpdCBzaWduYWwgaGVyZS4nIH0sXG4gICAgXSxcbiAgfSxcbiAgcmVsYXk6IHtcbiAgICBraW5kOiAncmVsYXknLFxuICAgIG5hbWU6ICdFbGVjdHJvbWFnbmV0aWMgUmVsYXknLFxuICAgIHNob3J0TmFtZTogJ1JlbGF5JyxcbiAgICBlcmE6ICdyZWxheScsXG4gICAgd2lkdGg6IDIsXG4gICAgaGVpZ2h0OiAyLFxuICAgIHBvd2VyVzogMTgsXG4gICAgaGVhdEM6IDEyLFxuICAgIHNwZWVkSHo6IDE1LFxuICAgIHNwcml0ZUtleTogJ3JlbGF5JyxcbiAgICBhY2NlbnRDb2xvcjogMHhmNTllMGIsXG4gICAgYWNjZW50SGV4OiAnI2Y1OWUwYicsXG4gICAgc3VtbWFyeTogJ01lY2hhbmljYWwgc3dpdGNoISBXaGVuIENPSUwgaXMgT04sIGEgbWFnbmV0IHB1bGxzIHRoZSBsZXZlciBzaHV0IHNvIElOIGZsb3dzIHRvIE9VVCAoSU4gQU5EIENPSUwpLicsXG4gICAgdm9jYWJLZXk6ICdyZWxheScsXG4gICAgcGluczogW1xuICAgICAgeyBpZDogJ2NvaWwnLCBsYWJlbDogJ0NPSUwnLCBkaXI6ICdpbicsIHJ4OiAwLjA1LCByeTogMC4yOCwgdG9vbHRpcDogJ0NvbnRyb2wgd2lyZTogcG93ZXJzIHRoZSBlbGVjdHJvbWFnbmV0IHRvIGNsb3NlIHRoZSBzd2l0Y2guJyB9LFxuICAgICAgeyBpZDogJ2luJywgbGFiZWw6ICdJTicsIGRpcjogJ2luJywgcng6IDAuMDUsIHJ5OiAwLjcyLCB0b29sdGlwOiAnU3VwcGx5IHdpcmU6IHNpZ25hbCBvciBwb3dlciB3YWl0aW5nIHRvIHBhc3MgdGhyb3VnaC4nIH0sXG4gICAgICB7IGlkOiAnb3V0JywgbGFiZWw6ICdPVVQnLCBkaXI6ICdvdXQnLCByeDogMC45NSwgcnk6IDAuNSwgdG9vbHRpcDogJ091dHB1dDogT04gd2hlbiBCT1RIIENPSUwgYW5kIElOIGFyZSBPTi4nIH0sXG4gICAgXSxcbiAgfSxcbiAgcmVsYXlfbmM6IHtcbiAgICBraW5kOiAncmVsYXlfbmMnLFxuICAgIG5hbWU6ICdJbnZlcnRlciBSZWxheSAoTkMpJyxcbiAgICBzaG9ydE5hbWU6ICdSZWxheSBOT1QnLFxuICAgIGVyYTogJ3JlbGF5JyxcbiAgICB3aWR0aDogMixcbiAgICBoZWlnaHQ6IDIsXG4gICAgcG93ZXJXOiAxOCxcbiAgICBoZWF0QzogMTIsXG4gICAgc3BlZWRIejogMTUsXG4gICAgc3ByaXRlS2V5OiAncmVsYXknLFxuICAgIGFjY2VudENvbG9yOiAweGY5NzMxNixcbiAgICBhY2NlbnRIZXg6ICcjZjk3MzE2JyxcbiAgICBzdW1tYXJ5OiAnTm9ybWFsbHktQ2xvc2VkIHJlbGF5ISBQYXNzZXMgSU4gdG8gT1VUIHdoZW4gQ09JTCBpcyBPRkYsIGFuZCBicmVha3MgdGhlIGNpcmN1aXQgd2hlbiBDT0lMIGlzIE9OIChOT1QgbG9naWMpLicsXG4gICAgdm9jYWJLZXk6ICdsb2dpY19nYXRlJyxcbiAgICBwaW5zOiBbXG4gICAgICB7IGlkOiAnY29pbCcsIGxhYmVsOiAnQ09JTCcsIGRpcjogJ2luJywgcng6IDAuMDUsIHJ5OiAwLjI4LCB0b29sdGlwOiAnQ29udHJvbCB3aXJlOiB0dXJuaW5nIENPSUwgT04gb3BlbnMgKHR1cm5zIE9GRikgdGhlIHN3aXRjaC4nIH0sXG4gICAgICB7IGlkOiAnaW4nLCBsYWJlbDogJ0lOJywgZGlyOiAnaW4nLCByeDogMC4wNSwgcnk6IDAuNzIsIHRvb2x0aXA6ICdTdXBwbHkgd2lyZSAob2Z0ZW4gKzVWKSB3YWl0aW5nIHRvIGZsb3cgdGhyb3VnaC4nIH0sXG4gICAgICB7IGlkOiAnb3V0JywgbGFiZWw6ICdPVVQnLCBkaXI6ICdvdXQnLCByeDogMC45NSwgcnk6IDAuNSwgdG9vbHRpcDogJ091dHB1dDogT04gd2hlbiBJTiBpcyBPTiBhbmQgQ09JTCBpcyBPRkYuJyB9LFxuICAgIF0sXG4gIH0sXG4gIHR1YmU6IHtcbiAgICBraW5kOiAndHViZScsXG4gICAgbmFtZTogJ1ZhY3V1bSBUdWJlIFRyaW9kZScsXG4gICAgc2hvcnROYW1lOiAnVHJpb2RlJyxcbiAgICBlcmE6ICd0dWJlJyxcbiAgICB3aWR0aDogMixcbiAgICBoZWlnaHQ6IDEsXG4gICAgcG93ZXJXOiAxMixcbiAgICBoZWF0QzogMzIsXG4gICAgc3BlZWRIejogMjVfMDAwLFxuICAgIHNwcml0ZUtleTogJ3ZhY3V1bV90dWJlJyxcbiAgICBhY2NlbnRDb2xvcjogMHhmYjcxODUsXG4gICAgYWNjZW50SGV4OiAnI2ZiNzE4NScsXG4gICAgc3VtbWFyeTogJ05vIG1vdmluZyBwYXJ0cyEgRWxlY3Ryb25zIGp1bXAgdGhyb3VnaCBnbGFzcyBhdCAyNSBrSHogd2hlbiBHUklEIGlzIE9OLCBzZW5kaW5nIFBMQVRFIHRvIE9VVC4gUnVucyB2ZXJ5IGhvdCEnLFxuICAgIHZvY2FiS2V5OiAndmFjdXVtX3R1YmUnLFxuICAgIHBpbnM6IFtcbiAgICAgIHsgaWQ6ICdncmlkJywgbGFiZWw6ICdHUklEJywgZGlyOiAnaW4nLCByeDogMC4wNSwgcnk6IDAuMjYsIHRvb2x0aXA6ICdDb250cm9sIGdyaWQ6IGxldHMgZWxlY3Ryb25zIHBhc3Mgd2hlbiBPTi4nIH0sXG4gICAgICB7IGlkOiAncGxhdGUnLCBsYWJlbDogJ1BMQVRFJywgZGlyOiAnaW4nLCByeDogMC4wNSwgcnk6IDAuNzQsIHRvb2x0aXA6ICdTaWduYWwvcG93ZXIgc3VwcGx5IGVudGVyaW5nIHRoZSB0dWJlLicgfSxcbiAgICAgIHsgaWQ6ICdvdXQnLCBsYWJlbDogJ09VVCcsIGRpcjogJ291dCcsIHJ4OiAwLjk1LCByeTogMC41LCB0b29sdGlwOiAnT3V0cHV0OiBPTiB3aGVuIEJPVEggR1JJRCBhbmQgUExBVEUgYXJlIE9OLicgfSxcbiAgICBdLFxuICB9LFxuICB0dWJlX25jOiB7XG4gICAga2luZDogJ3R1YmVfbmMnLFxuICAgIG5hbWU6ICdJbnZlcnRlciBUcmlvZGUnLFxuICAgIHNob3J0TmFtZTogJ1RyaW9kZSBOT1QnLFxuICAgIGVyYTogJ3R1YmUnLFxuICAgIHdpZHRoOiAyLFxuICAgIGhlaWdodDogMSxcbiAgICBwb3dlclc6IDEyLFxuICAgIGhlYXRDOiAzMixcbiAgICBzcGVlZEh6OiAyNV8wMDAsXG4gICAgc3ByaXRlS2V5OiAndmFjdXVtX3R1YmUnLFxuICAgIGFjY2VudENvbG9yOiAweGY0M2Y1ZSxcbiAgICBhY2NlbnRIZXg6ICcjZjQzZjVlJyxcbiAgICBzdW1tYXJ5OiAnSW52ZXJ0aW5nIHZhY3V1bSB0dWJlISBQYXNzZXMgUExBVEUgdG8gT1VUIHdoZW4gR1JJRCBpcyBPRkYuIEJsb2NrcyBmbG93IHdoZW4gR1JJRCBpcyBPTi4nLFxuICAgIHZvY2FiS2V5OiAndmFjdXVtX3R1YmUnLFxuICAgIHBpbnM6IFtcbiAgICAgIHsgaWQ6ICdncmlkJywgbGFiZWw6ICdHUklEJywgZGlyOiAnaW4nLCByeDogMC4wNSwgcnk6IDAuMjYsIHRvb2x0aXA6ICdDb250cm9sIGdyaWQ6IHR1cm5pbmcgR1JJRCBPTiBibG9ja3MgdGhlIG91dHB1dC4nIH0sXG4gICAgICB7IGlkOiAncGxhdGUnLCBsYWJlbDogJ1BMQVRFJywgZGlyOiAnaW4nLCByeDogMC4wNSwgcnk6IDAuNzQsIHRvb2x0aXA6ICdTaWduYWwgb3IgKzVWIHN1cHBseS4nIH0sXG4gICAgICB7IGlkOiAnb3V0JywgbGFiZWw6ICdPVVQnLCBkaXI6ICdvdXQnLCByeDogMC45NSwgcnk6IDAuNSwgdG9vbHRpcDogJ091dHB1dDogT04gd2hlbiBQTEFURSBpcyBPTiBhbmQgR1JJRCBpcyBPRkYuJyB9LFxuICAgIF0sXG4gIH0sXG4gIHRyYW5zaXN0b3I6IHtcbiAgICBraW5kOiAndHJhbnNpc3RvcicsXG4gICAgbmFtZTogJ1NpbGljb24gVHJhbnNpc3RvcicsXG4gICAgc2hvcnROYW1lOiAnVHJhbnNpc3RvcicsXG4gICAgZXJhOiAndHJhbnNpc3RvcicsXG4gICAgd2lkdGg6IDEsXG4gICAgaGVpZ2h0OiAxLFxuICAgIHBvd2VyVzogMSxcbiAgICBoZWF0QzogMyxcbiAgICBzcGVlZEh6OiAxNTBfMDAwXzAwMCxcbiAgICBzcHJpdGVLZXk6ICd0cmFuc2lzdG9yJyxcbiAgICBhY2NlbnRDb2xvcjogMHgzOGJkZjgsXG4gICAgYWNjZW50SGV4OiAnIzM4YmRmOCcsXG4gICAgc3VtbWFyeTogJ1NvbGlkLXN0YXRlIHNpbGljb24gc3dpdGNoISBUaW55IDFcdTAwRDcxIGZvb3RwcmludCwgMTUwIE1IeiBzcGVlZC4gV2hlbiBCYXNlIChCKSBpcyBPTiwgQ29sbGVjdG9yIChDKSBmbG93cyB0byBFbWl0dGVyIChFKS4nLFxuICAgIHZvY2FiS2V5OiAndHJhbnNpc3RvcicsXG4gICAgcGluczogW1xuICAgICAgeyBpZDogJ2InLCBsYWJlbDogJ0InLCBkaXI6ICdpbicsIHJ4OiAwLjA2LCByeTogMC4yNiwgdG9vbHRpcDogJ0Jhc2UgKENvbnRyb2wpOiB0dXJucyB0aGUgdHJhbnNpc3RvciBzd2l0Y2ggT04gb3IgT0ZGLicgfSxcbiAgICAgIHsgaWQ6ICdjJywgbGFiZWw6ICdDJywgZGlyOiAnaW4nLCByeDogMC4wNiwgcnk6IDAuNzQsIHRvb2x0aXA6ICdDb2xsZWN0b3IgKFN1cHBseSk6IGluY29taW5nIHBvd2VyIG9yIGRhdGEgc2lnbmFsLicgfSxcbiAgICAgIHsgaWQ6ICdlJywgbGFiZWw6ICdFJywgZGlyOiAnb3V0Jywgcng6IDAuOTQsIHJ5OiAwLjUsIHRvb2x0aXA6ICdFbWl0dGVyIChPdXQpOiBPTiB3aGVuIGJvdGggQmFzZSAoQikgYW5kIENvbGxlY3RvciAoQykgYXJlIE9OLicgfSxcbiAgICBdLFxuICB9LFxuICB0cmFuc2lzdG9yX25jOiB7XG4gICAga2luZDogJ3RyYW5zaXN0b3JfbmMnLFxuICAgIG5hbWU6ICdJbnZlcnRlciBUcmFuc2lzdG9yJyxcbiAgICBzaG9ydE5hbWU6ICdOT1QgR2F0ZScsXG4gICAgZXJhOiAndHJhbnNpc3RvcicsXG4gICAgd2lkdGg6IDEsXG4gICAgaGVpZ2h0OiAxLFxuICAgIHBvd2VyVzogMSxcbiAgICBoZWF0QzogMyxcbiAgICBzcGVlZEh6OiAxNTBfMDAwXzAwMCxcbiAgICBzcHJpdGVLZXk6ICd0cmFuc2lzdG9yJyxcbiAgICBhY2NlbnRDb2xvcjogMHhhNzhiZmEsXG4gICAgYWNjZW50SGV4OiAnI2E3OGJmYScsXG4gICAgc3VtbWFyeTogJ1NvbGlkLXN0YXRlIE5PVCBzd2l0Y2ghIE91dHB1dHMgQ29sbGVjdG9yIChDKSB0byBFbWl0dGVyIChFKSBvbmx5IHdoZW4gQmFzZSAoQikgaXMgT0ZGLicsXG4gICAgdm9jYWJLZXk6ICdiY2UnLFxuICAgIHBpbnM6IFtcbiAgICAgIHsgaWQ6ICdiJywgbGFiZWw6ICdCJywgZGlyOiAnaW4nLCByeDogMC4wNiwgcnk6IDAuMjYsIHRvb2x0aXA6ICdCYXNlIChDb250cm9sKTogdHVybmluZyBCIE9OIHN3aXRjaGVzIEVtaXR0ZXIgT0ZGLicgfSxcbiAgICAgIHsgaWQ6ICdjJywgbGFiZWw6ICdDJywgZGlyOiAnaW4nLCByeDogMC4wNiwgcnk6IDAuNzQsIHRvb2x0aXA6ICdDb2xsZWN0b3IgKFN1cHBseSk6IHdpcmUgKzVWIG9yIGEgc2lnbmFsIGhlcmUuJyB9LFxuICAgICAgeyBpZDogJ2UnLCBsYWJlbDogJ0UnLCBkaXI6ICdvdXQnLCByeDogMC45NCwgcnk6IDAuNSwgdG9vbHRpcDogJ0VtaXR0ZXIgKE91dCk6IE9OIHdoZW4gQyBpcyBPTiBhbmQgQiBpcyBPRkYuJyB9LFxuICAgIF0sXG4gIH0sXG4gIGxvZ2ljX2FuZDoge1xuICAgIGtpbmQ6ICdsb2dpY19hbmQnLFxuICAgIG5hbWU6ICdBTkQgTWljcm9jaGlwJyxcbiAgICBzaG9ydE5hbWU6ICdBTkQgSUMnLFxuICAgIGVyYTogJ3RyYW5zaXN0b3InLFxuICAgIHdpZHRoOiAxLFxuICAgIGhlaWdodDogMSxcbiAgICBwb3dlclc6IDIsXG4gICAgaGVhdEM6IDQsXG4gICAgc3BlZWRIejogMTgwXzAwMF8wMDAsXG4gICAgc3ByaXRlS2V5OiAnbG9naWNfaWMnLFxuICAgIGFjY2VudENvbG9yOiAweDIyZDNlZSxcbiAgICBhY2NlbnRIZXg6ICcjMjJkM2VlJyxcbiAgICBzdW1tYXJ5OiAnSW50ZWdyYXRlZCBjaXJjdWl0IGJ1aWx0IGZyb20gdGlueSB0cmFuc2lzdG9ycy4gT3V0cHV0cyBPTiBvbmx5IHdoZW4gQk9USCBBIGFuZCBCIGFyZSBPTi4nLFxuICAgIHZvY2FiS2V5OiAnbG9naWNfZ2F0ZScsXG4gICAgcGluczogW1xuICAgICAgeyBpZDogJ2EnLCBsYWJlbDogJ0EnLCBkaXI6ICdpbicsIHJ4OiAwLjA2LCByeTogMC4yNiwgdG9vbHRpcDogJ0xvZ2ljIGlucHV0IEEuJyB9LFxuICAgICAgeyBpZDogJ2InLCBsYWJlbDogJ0InLCBkaXI6ICdpbicsIHJ4OiAwLjA2LCByeTogMC43NCwgdG9vbHRpcDogJ0xvZ2ljIGlucHV0IEIuJyB9LFxuICAgICAgeyBpZDogJ291dCcsIGxhYmVsOiAnT1VUJywgZGlyOiAnb3V0Jywgcng6IDAuOTQsIHJ5OiAwLjUsIHRvb2x0aXA6ICdPTiBvbmx5IGlmIEEgQU5EIEIgYXJlIE9OLicgfSxcbiAgICBdLFxuICB9LFxuICBsb2dpY19vcjoge1xuICAgIGtpbmQ6ICdsb2dpY19vcicsXG4gICAgbmFtZTogJ09SIE1pY3JvY2hpcCcsXG4gICAgc2hvcnROYW1lOiAnT1IgSUMnLFxuICAgIGVyYTogJ3RyYW5zaXN0b3InLFxuICAgIHdpZHRoOiAxLFxuICAgIGhlaWdodDogMSxcbiAgICBwb3dlclc6IDIsXG4gICAgaGVhdEM6IDQsXG4gICAgc3BlZWRIejogMTgwXzAwMF8wMDAsXG4gICAgc3ByaXRlS2V5OiAnbG9naWNfaWMnLFxuICAgIGFjY2VudENvbG9yOiAweDJkZDRiZixcbiAgICBhY2NlbnRIZXg6ICcjMmRkNGJmJyxcbiAgICBzdW1tYXJ5OiAnSW50ZWdyYXRlZCBjaXJjdWl0IE9SIGdhdGUuIE91dHB1dHMgT04gd2hlbmV2ZXIgQSBPUiBCIChvciBib3RoKSBhcmUgT04uJyxcbiAgICB2b2NhYktleTogJ2xvZ2ljX2dhdGUnLFxuICAgIHBpbnM6IFtcbiAgICAgIHsgaWQ6ICdhJywgbGFiZWw6ICdBJywgZGlyOiAnaW4nLCByeDogMC4wNiwgcnk6IDAuMjYsIHRvb2x0aXA6ICdMb2dpYyBpbnB1dCBBLicgfSxcbiAgICAgIHsgaWQ6ICdiJywgbGFiZWw6ICdCJywgZGlyOiAnaW4nLCByeDogMC4wNiwgcnk6IDAuNzQsIHRvb2x0aXA6ICdMb2dpYyBpbnB1dCBCLicgfSxcbiAgICAgIHsgaWQ6ICdvdXQnLCBsYWJlbDogJ09VVCcsIGRpcjogJ291dCcsIHJ4OiAwLjk0LCByeTogMC41LCB0b29sdGlwOiAnT04gaWYgQSBPUiBCIGlzIE9OLicgfSxcbiAgICBdLFxuICB9LFxuICBsb2dpY19tdXg6IHtcbiAgICBraW5kOiAnbG9naWNfbXV4JyxcbiAgICBuYW1lOiAnMjoxIE11bHRpcGxleGVyJyxcbiAgICBzaG9ydE5hbWU6ICdNVVggMjoxJyxcbiAgICBlcmE6ICd0cmFuc2lzdG9yJyxcbiAgICB3aWR0aDogMSxcbiAgICBoZWlnaHQ6IDIsXG4gICAgcG93ZXJXOiAzLFxuICAgIGhlYXRDOiA4LFxuICAgIHNwZWVkSHo6IDIwMF8wMDBfMDAwLFxuICAgIHNwcml0ZUtleTogJ2xvZ2ljX2ljJyxcbiAgICBhY2NlbnRDb2xvcjogMHg4MThjZjgsXG4gICAgYWNjZW50SGV4OiAnIzgxOGNmOCcsXG4gICAgc3VtbWFyeTogJ0RpZ2l0YWwgcmFpbHJvYWQgc3dpdGNoISBXaGVuIFNFTD0wIGl0IGZvcndhcmRzIEQwOyB3aGVuIFNFTD0xIGl0IGZvcndhcmRzIEQxLicsXG4gICAgdm9jYWJLZXk6ICdtdWx0aXBsZXhlcicsXG4gICAgcGluczogW1xuICAgICAgeyBpZDogJ2QwJywgbGFiZWw6ICdEMCcsIGRpcjogJ2luJywgcng6IDAuMDYsIHJ5OiAwLjIyLCB0b29sdGlwOiAnRGF0YSBjaGFubmVsIDAgKGNob3NlbiB3aGVuIFNFTCBpcyAwKS4nIH0sXG4gICAgICB7IGlkOiAnZDEnLCBsYWJlbDogJ0QxJywgZGlyOiAnaW4nLCByeDogMC4wNiwgcnk6IDAuNSwgdG9vbHRpcDogJ0RhdGEgY2hhbm5lbCAxIChjaG9zZW4gd2hlbiBTRUwgaXMgMSkuJyB9LFxuICAgICAgeyBpZDogJ3NlbCcsIGxhYmVsOiAnU0VMJywgZGlyOiAnaW4nLCByeDogMC4wNiwgcnk6IDAuNzgsIHRvb2x0aXA6ICdTZWxlY3RvciBwaW46IDAgcGlja3MgRDAsIDEgcGlja3MgRDEuJyB9LFxuICAgICAgeyBpZDogJ291dCcsIGxhYmVsOiAnT1VUJywgZGlyOiAnb3V0Jywgcng6IDAuOTQsIHJ5OiAwLjUsIHRvb2x0aXA6ICdTZWxlY3RlZCBkYXRhIG91dHB1dC4nIH0sXG4gICAgXSxcbiAgfSxcbiAgbG9naWNfZGZmOiB7XG4gICAga2luZDogJ2xvZ2ljX2RmZicsXG4gICAgbmFtZTogJ0QgRmxpcC1GbG9wIE1lbW9yeScsXG4gICAgc2hvcnROYW1lOiAnRmxpcC1GbG9wJyxcbiAgICBlcmE6ICd0cmFuc2lzdG9yJyxcbiAgICB3aWR0aDogMSxcbiAgICBoZWlnaHQ6IDIsXG4gICAgcG93ZXJXOiA0LFxuICAgIGhlYXRDOiAxNCxcbiAgICBzcGVlZEh6OiAyMjBfMDAwXzAwMCxcbiAgICBzcHJpdGVLZXk6ICdsb2dpY19pYycsXG4gICAgYWNjZW50Q29sb3I6IDB4YzA4NGZjLFxuICAgIGFjY2VudEhleDogJyNjMDg0ZmMnLFxuICAgIHN1bW1hcnk6ICcxLWJpdCBtZW1vcnkgY2VsbCEgV2hlbiBDTEsgaXMgT04sIGl0IHNhdmVzIERBVEEgKEQpIGludG8gbWVtb3J5IGFuZCBob2xkcyBpdCBvbiBRIGV2ZW4gYWZ0ZXIgQ0xLIHR1cm5zIE9GRi4nLFxuICAgIHZvY2FiS2V5OiAnZmxpcF9mbG9wJyxcbiAgICBwaW5zOiBbXG4gICAgICB7IGlkOiAnZCcsIGxhYmVsOiAnRCcsIGRpcjogJ2luJywgcng6IDAuMDYsIHJ5OiAwLjMsIHRvb2x0aXA6ICdEYXRhIGlucHV0IHRvIHN0b3JlIGluIG1lbW9yeS4nIH0sXG4gICAgICB7IGlkOiAnY2xrJywgbGFiZWw6ICdDTEsnLCBkaXI6ICdpbicsIHJ4OiAwLjA2LCByeTogMC43LCB0b29sdGlwOiAnQ2xvY2sgZW5hYmxlOiB3aGVuIE9OLCBsYXRjaGVzIEQgaW50byBRLicgfSxcbiAgICAgIHsgaWQ6ICdxJywgbGFiZWw6ICdRJywgZGlyOiAnb3V0Jywgcng6IDAuOTQsIHJ5OiAwLjUsIHRvb2x0aXA6ICdTdG9yZWQgbWVtb3J5IGJpdCBvdXRwdXQuJyB9LFxuICAgIF0sXG4gIH0sXG4gIHJhZGlhdG9yOiB7XG4gICAga2luZDogJ3JhZGlhdG9yJyxcbiAgICBuYW1lOiAnVGhlcm1hbCBSYWRpYXRvcicsXG4gICAgc2hvcnROYW1lOiAnUmFkaWF0b3InLFxuICAgIGVyYTogJ2FsbCcsXG4gICAgd2lkdGg6IDEsXG4gICAgaGVpZ2h0OiAxLFxuICAgIHBvd2VyVzogMCxcbiAgICBoZWF0QzogMCxcbiAgICBjb29saW5nQzogMjIsXG4gICAgY29vbGluZ1JhZGl1czogMi42LFxuICAgIHNwZWVkSHo6IDAsXG4gICAgc3ByaXRlS2V5OiAncmFkaWF0b3InLFxuICAgIGFjY2VudENvbG9yOiAweDA2YjZkNCxcbiAgICBhY2NlbnRIZXg6ICcjMDZiNmQ0JyxcbiAgICBzdW1tYXJ5OiAnQWx1bWludW0gY29vbGluZyBmaW5zISBBYnNvcmJzIHVwIHRvIDIyXHUwMEIwQyBvZiBoZWF0IGZyb20gbmVhcmJ5IGhvdCBjb21wb25lbnRzIHdpdGhpbiAyIHRpbGVzLiBVc2VzIDAgVyBwb3dlci4nLFxuICAgIHZvY2FiS2V5OiAndGhlcm1hbF9yYWRpYXRvcicsXG4gICAgcGluczogW10sXG4gIH0sXG4gIG5vaXNlX2ZpbHRlcjoge1xuICAgIGtpbmQ6ICdub2lzZV9maWx0ZXInLFxuICAgIG5hbWU6ICdOb2lzZSBGaWx0ZXInLFxuICAgIHNob3J0TmFtZTogJ0ZpbHRlcicsXG4gICAgZXJhOiAnYWxsJyxcbiAgICB3aWR0aDogMSxcbiAgICBoZWlnaHQ6IDEsXG4gICAgcG93ZXJXOiAyLFxuICAgIGhlYXRDOiAyLFxuICAgIHNwZWVkSHo6IDAsXG4gICAgc3ByaXRlS2V5OiAnbm9pc2VfZmlsdGVyJyxcbiAgICBhY2NlbnRDb2xvcjogMHgxMGI5ODEsXG4gICAgYWNjZW50SGV4OiAnIzEwYjk4MScsXG4gICAgc3VtbWFyeTogJ0NhcGFjaXRvciAmIGNob2tlIG1vZHVsZSEgU2NydWJzIGphZ2dlZCBlbGVjdHJpY2FsIHN0YXRpYy9ub2lzZSBvZmYgYSBzaWduYWwgbGluZSBzbyBvdXRwdXRzIHN0YXkgY2xlYW4uJyxcbiAgICB2b2NhYktleTogJ2VsZWN0cmljYWxfbm9pc2UnLFxuICAgIHBpbnM6IFtcbiAgICAgIHsgaWQ6ICdpbicsIGxhYmVsOiAnSU4nLCBkaXI6ICdpbicsIHJ4OiAwLjA2LCByeTogMC41LCB0b29sdGlwOiAnQ29ubmVjdCBhIG5vaXN5IHNpZ25hbCB3aXJlIGhlcmUuJyB9LFxuICAgICAgeyBpZDogJ291dCcsIGxhYmVsOiAnQ0xFQU4nLCBkaXI6ICdvdXQnLCByeDogMC45NCwgcnk6IDAuNSwgdG9vbHRpcDogJ0NsZWFuLCBzdGF0aWMtZnJlZSBzaWduYWwgb3V0cHV0LicgfSxcbiAgICBdLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFZPQ0FCVUxBUlk6IFZvY2FiRW50cnlbXSA9IFtcbiAge1xuICAgIGtleTogJ2JpbmFyeScsXG4gICAgdGVybTogJ0JpbmFyeSBTaWduYWwgKDAgYW5kIDEpJyxcbiAgICBlcmE6ICdBbGwgRXJhcycsXG4gICAgc2ltcGxlRGVmOiAnQ29tcHV0ZXJzIHRoaW5rIHVzaW5nIGVsZWN0cmljaXR5IHRoYXQgaXMgZWl0aGVyIE9GRiAoMCkgb3IgT04gKDEpLiBFdmVyeSBwaG90bywgdmlkZW8sIGFuZCBnYW1lIGlzIGJ1aWx0IGZyb20gbWlsbGlvbnMgb2YgMHMgYW5kIDFzLicsXG4gICAgZXhhbXBsZTogJ0p1c3QgbGlrZSBhIGJlZHJvb20gbGlnaHQgc3dpdGNoOiBPRkYgPSAwLCBPTiA9IDEuJyxcbiAgfSxcbiAge1xuICAgIGtleTogJ3JlbGF5JyxcbiAgICB0ZXJtOiAnRWxlY3Ryb21hZ25ldGljIFJlbGF5JyxcbiAgICBlcmE6ICdFcmEgSSAoMTk0MHMpJyxcbiAgICBzaW1wbGVEZWY6ICdBbiBlbGVjdHJpY2FsbHkgY29udHJvbGxlZCBtZWNoYW5pY2FsIHN3aXRjaC4gU2VuZGluZyBlbGVjdHJpY2l0eSBpbnRvIGEgY29wcGVyIGNvaWwgY3JlYXRlcyBhIG1hZ25ldCB0aGF0IHBoeXNpY2FsbHkgcHVsbHMgYSBtZXRhbCBsZXZlciBzaHV0LicsXG4gICAgZXhhbXBsZTogJ0Vhcmx5IHJvb20tc2l6ZWQgY29tcHV0ZXJzIGxpa2UgdGhlIEhhcnZhcmQgTWFyayBJIGNsaWNrZWQgbG91ZGx5IGxpa2UgdGhvdXNhbmRzIG9mIGtuaXR0aW5nIG5lZWRsZXNcdTIwMTRhdCBvbmx5IH4xNSBzd2l0Y2hlcyBwZXIgc2Vjb25kIScsXG4gIH0sXG4gIHtcbiAgICBrZXk6ICd2YWN1dW1fdHViZScsXG4gICAgdGVybTogJ1ZhY3V1bSBUdWJlIChUcmlvZGUpJyxcbiAgICBlcmE6ICdFcmEgSUkgKDE5NTBzKScsXG4gICAgc2ltcGxlRGVmOiAnQSBzZWFsZWQgZ2xhc3MgYnVsYiB3aXRoIG5vIGFpciBpbnNpZGUuIEEgZ2xvd2luZyBob3QgZmlsYW1lbnQgc2hvb3RzIGVsZWN0cm9ucyB0byBhIG1ldGFsIHBsYXRlLCBjb250cm9sbGVkIGJ5IGEgbWlkZGxlIG1lc2ggY2FsbGVkIGEgR3JpZFx1MjAxNG5vIG1vdmluZyBtZWNoYW5pY2FsIHBhcnRzIScsXG4gICAgZXhhbXBsZTogJ1ZhY3V1bSB0dWJlcyBzd2l0Y2hlZCB0aG91c2FuZHMgb2YgdGltZXMgcGVyIHNlY29uZCAoa0h6KSwgYnV0IGdsb3dlZCBsaWtlIGxpZ2h0IGJ1bGJzIGFuZCBidXJuZWQgb3V0IGZyb20gaGVhdC4nLFxuICB9LFxuICB7XG4gICAga2V5OiAndHJhbnNpc3RvcicsXG4gICAgdGVybTogJ1NvbGlkLVN0YXRlIFRyYW5zaXN0b3InLFxuICAgIGVyYTogJ0VyYSBJSUkgKDE5NjBzXHUyMDEzVG9kYXkpJyxcbiAgICBzaW1wbGVEZWY6ICdBIG1pY3Jvc2NvcGljIGVsZWN0cm9uaWMgc3dpdGNoIGNhcnZlZCBvdXQgb2Ygc29saWQgc2lsaWNvblx1MjAxNG5vIG1vdmluZyBwYXJ0cyBhbmQgbm8gaG90IGdsYXNzIGJ1bGIuIEJpbGxpb25zIGZpdCBvbiBhIHNpbmdsZSBzbWFydHBob25lIGNoaXAhJyxcbiAgICBleGFtcGxlOiAnVHJhbnNpc3RvcnMgc2hyYW5rIGNvbXB1dGVycyBmcm9tIGdpYW50IHJvb21zIGRvd24gdG8gdGhlIHBvY2tldCBpbiB5b3VyIGplYW5zIHdoaWxlIGxlYXBpbmcgdG8gbWlsbGlvbnMgYW5kIGJpbGxpb25zIG9mIHN3aXRjaGVzIHBlciBzZWNvbmQuJyxcbiAgfSxcbiAge1xuICAgIGtleTogJ2JjZScsXG4gICAgdGVybTogJ0Jhc2UsIENvbGxlY3RvciAmIEVtaXR0ZXIgKEIgLyBDIC8gRSknLFxuICAgIGVyYTogJ0VyYSBJSUknLFxuICAgIHNpbXBsZURlZjogJ1RoZSB0aHJlZSBwaW5zIG9mIGEgY2xhc3NpYyB0cmFuc2lzdG9yLiBCYXNlIChCKSBpcyB0aGUgdGlueSBjb250cm9sIHNpZ25hbCwgQ29sbGVjdG9yIChDKSBpcyB0aGUgaW5jb21pbmcgcG93ZXIvc2lnbmFsLCBhbmQgRW1pdHRlciAoRSkgaXMgd2hlcmUgdGhlIHN3aXRjaGVkIHNpZ25hbCBleGl0cy4nLFxuICAgIGV4YW1wbGU6ICdUaGluayBvZiBhIGdhcmRlbiBob3NlIHZhbHZlOiBDb2xsZWN0b3IgaXMgdGhlIHdhdGVyIHBpcGUsIEJhc2UgaXMgdGhlIGhhbmRsZSB5b3UgdHVybiwgYW5kIEVtaXR0ZXIgaXMgdGhlIG5venpsZS4nLFxuICB9LFxuICB7XG4gICAga2V5OiAnbG9naWNfZ2F0ZScsXG4gICAgdGVybTogJ0xvZ2ljIEdhdGVzIChBTkQsIE9SLCBOT1QpJyxcbiAgICBlcmE6ICdBbGwgRXJhcycsXG4gICAgc2ltcGxlRGVmOiAnU2ltcGxlIGRlY2lzaW9uLW1ha2luZyBjaXJjdWl0cyBidWlsdCBmcm9tIHN3aXRjaGVzLiBBTkQgbmVlZHMgYm90aCBpbnB1dHMgT047IE9SIG5lZWRzIGVpdGhlciBpbnB1dCBPTjsgTk9UIGZsaXBzIE9OIHRvIE9GRiBhbmQgT0ZGIHRvIE9OLicsXG4gICAgZXhhbXBsZTogJ0EgbWljcm93YXZlIHVzZXMgYW4gQU5EIGdhdGU6IHN0YXJ0IGJ1dHRvbiBwcmVzc2VkIEFORCBkb29yIGNsb3NlZCA9IHR1cm4gb24gaGVhdC4nLFxuICB9LFxuICB7XG4gICAga2V5OiAndHJ1dGhfdGFibGUnLFxuICAgIHRlcm06ICdUcnV0aCBUYWJsZScsXG4gICAgZXJhOiAnQWxsIEVyYXMnLFxuICAgIHNpbXBsZURlZjogJ0EgY2hlY2tsaXN0IHNob3dpbmcgZXZlcnkgcG9zc2libGUgY29tYmluYXRpb24gb2YgMCBhbmQgMSBpbnB1dHMgYW5kIHdoYXQgb3V0cHV0IHRoZSBjaXJjdWl0IG11c3QgcHJvZHVjZSBmb3IgZWFjaCByb3cuJyxcbiAgICBleGFtcGxlOiAnRW5naW5lZXJzIHJ1biBldmVyeSByb3cgb2YgYSB0cnV0aCB0YWJsZSB0byBwcm92ZSBhIGNoaXAgaGFzIHplcm8gYnVncyBiZWZvcmUgbWFudWZhY3R1cmluZyBpdC4nLFxuICB9LFxuICB7XG4gICAga2V5OiAndGhlcm1hbF9yYWRpYXRvcicsXG4gICAgdGVybTogJ1RoZXJtYWwgUmFkaWF0b3IgKEhlYXRzaW5rKScsXG4gICAgZXJhOiAnRXJhIElJICYgSUlJJyxcbiAgICBzaW1wbGVEZWY6ICdGaW5uZWQgbWV0YWwgcGxhdGVzIHRoYXQgcHVsbCBkYW5nZXJvdXMgaGVhdCBhd2F5IGZyb20gaG90IGVsZWN0cm9uaWNzIGFuZCByZWxlYXNlIGl0IGludG8gdGhlIGFpciBzbyBjb21wb25lbnRzIGRvIG5vdCBtZWx0IG9yIHNsb3cgZG93bi4nLFxuICAgIGV4YW1wbGU6ICdHYW1pbmcgUENzIGFuZCBjb25zb2xlcyB1c2UgYWx1bWludW0gaGVhdHNpbmtzIGFuZCBmYW5zIHRvIHN0YXkgY29vbCB1bmRlciBoZWF2eSBsb2Fkcy4nLFxuICB9LFxuICB7XG4gICAga2V5OiAnZWxlY3RyaWNhbF9ub2lzZScsXG4gICAgdGVybTogJ0VsZWN0cmljYWwgTm9pc2UgJiBGaWx0ZXJzJyxcbiAgICBlcmE6ICdFcmEgSUkgJiBJSUknLFxuICAgIHNpbXBsZURlZjogJ1Vud2FudGVkIHN0YXRpYyBpbnRlcmZlcmVuY2Ugb24gYSB3aXJlIHRoYXQgY2FuIGFjY2lkZW50YWxseSBmbGlwIGEgMCBpbnRvIGEgMS4gQSBOb2lzZSBGaWx0ZXIgdXNlcyBjYXBhY2l0b3JzIHRvIHNtb290aCB0aGUgc2lnbmFsIGJhY2sgdG8gY2xlYW4uJyxcbiAgICBleGFtcGxlOiAnTGlrZSBzdGF0aWMgb24gYSBjYXIgcmFkaW8gd2hlbiBkcml2aW5nIHVuZGVyIHBvd2VyIGxpbmVzXHUyMDE0ZmlsdGVycyBrZWVwIFdpLUZpIGFuZCBjb21wdXRlciBjYWJsZXMgY3J5c3RhbCBjbGVhci4nLFxuICB9LFxuICB7XG4gICAga2V5OiAnbXVsdGlwbGV4ZXInLFxuICAgIHRlcm06ICdNdWx0aXBsZXhlciAoTVVYKScsXG4gICAgZXJhOiAnRXJhIElJSScsXG4gICAgc2ltcGxlRGVmOiAnQSBkaWdpdGFsIHNlbGVjdG9yIHN3aXRjaCB0aGF0IGNob29zZXMgd2hpY2ggb2Ygc2V2ZXJhbCBpbnB1dCB3aXJlcyBnZXRzIHNlbnQgdG8gdGhlIG91dHB1dCBiYXNlZCBvbiBhIFNlbGVjdCAoU0VMKSBjb250cm9sIHBpbi4nLFxuICAgIGV4YW1wbGU6ICdMaWtlIHRoZSBIRE1JIGlucHV0IHNlbGVjdG9yIG9uIGEgVFYgY2hvb3NpbmcgYmV0d2VlbiBhIGdhbWUgY29uc29sZSBhbmQgYSBzdHJlYW1pbmcgYm94LicsXG4gIH0sXG4gIHtcbiAgICBrZXk6ICdmbGlwX2Zsb3AnLFxuICAgIHRlcm06ICdGbGlwLUZsb3AgKE1lbW9yeSBDZWxsKScsXG4gICAgZXJhOiAnRXJhIElJSScsXG4gICAgc2ltcGxlRGVmOiAnQSBjaXJjdWl0IHRoYXQgcmVtZW1iZXJzIGEgc2luZ2xlIDAgb3IgMSBiaXQhIFdoZW4gaXRzIENsb2NrIChDTEspIHRpY2tzIE9OLCBpdCBzYXZlcyB0aGUgRGF0YSBpbnB1dCBhbmQgaG9sZHMgdGhhdCB2YWx1ZSBldmVuIGFmdGVyIGlucHV0cyBjaGFuZ2UuJyxcbiAgICBleGFtcGxlOiAnWW91ciBjb21wdXRlciBSQU0gYW5kIENQVSByZWdpc3RlcnMgYXJlIGJ1aWx0IGZyb20gbWlsbGlvbnMgb2YgdGlueSBmbGlwLWZsb3BzIHN0b3JpbmcgZGF0YS4nLFxuICB9LFxuICB7XG4gICAga2V5OiAncG93ZXJfYnVkZ2V0JyxcbiAgICB0ZXJtOiAnUG93ZXIsIEhlYXQgJiBTcGVlZCAoSHogLyBrSHogLyBNSHopJyxcbiAgICBlcmE6ICdBbGwgRXJhcycsXG4gICAgc2ltcGxlRGVmOiAnSGVydHogKEh6KSBjb3VudHMgc3dpdGNoZXMgcGVyIHNlY29uZDogMSBrSHogPSAxLDAwMC9zZWM7IDEgTUh6ID0gMSwwMDAsMDAwL3NlYy4gT3ZlcmNsb2NraW5nIHB1c2hlcyBzcGVlZCBoaWdoZXIgYXQgdGhlIGNvc3Qgb2YgZXh0cmEgaGVhdCBhbmQgcG93ZXIhJyxcbiAgICBleGFtcGxlOiAnUmVhbCBjaGlwIGRlc2lnbmVycyBiYWxhbmNlIGJhdHRlcnkgbGlmZSAoV2F0dHMpLCB0ZW1wZXJhdHVyZSAoXHUwMEIwQyksIGNoaXAgc2l6ZSAoQXJlYSksIGFuZCBjbG9jayBzcGVlZCAoTUh6L0dIeikuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX1BPUFVQUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdFBvcHVwPiA9IHtcbiAgaW50cm9fcmVsYXk6IHtcbiAgICBpZDogJ2ludHJvX3JlbGF5JyxcbiAgICBlcmE6ICdyZWxheScsXG4gICAgYmFkZ2U6ICdFUkEgSSBcdTIwMjIgMTk0MHMnLFxuICAgIHRpdGxlOiAnV2VsY29tZSB0byB0aGUgRWxlY3Ryb21hZ25ldGljIFN3aXRjaHlhcmQhJyxcbiAgICBib2R5OiAnQmVmb3JlIG1pY3JvY2hpcHMgZXhpc3RlZCwgZWFybHkgY29tcHV0ZXJzIGZpbGxlZCBlbnRpcmUgcm9vbXMgd2l0aCBjbGlja2luZyBFbGVjdHJvbWFnbmV0aWMgUmVsYXlzLiBXaGVuIHlvdSBzZW5kIHBvd2VyIHRvIGEgcmVsYXlcXCdzIENPSUwsIGFuIGVsZWN0cm9tYWduZXQgc25hcHMgYSBicmFzcyBsZXZlciBzaHV0IHNvIGVsZWN0cmljaXR5IGZsb3dzIGZyb20gSU4gdG8gT1VULicsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBDb25uZWN0aW9uOiBUaGUgMTk0NCBIYXJ2YXJkIE1hcmsgSSB1c2VkIG92ZXIgMyw1MDAgbWVjaGFuaWNhbCByZWxheXMgYW5kIHdlaWdoZWQgNSB0b25zXHUyMDE0c3dpdGNoaW5nIGF0IGp1c3QgMTUgdGltZXMgcGVyIHNlY29uZCAoMTUgSHopIScsXG4gICAga2V5VGVybXM6IFsncmVsYXknLCAnYmluYXJ5J10sXG4gIH0sXG4gIGludHJvX3RydXRoX3RhYmxlOiB7XG4gICAgaWQ6ICdpbnRyb190cnV0aF90YWJsZScsXG4gICAgZXJhOiAncmVsYXknLFxuICAgIGJhZGdlOiAnTE9HSUMgJiBCVURHRVRTJyxcbiAgICB0aXRsZTogJ1RydXRoIFRhYmxlcyAmIEVuZ2luZWVyaW5nIEJ1ZGdldHMnLFxuICAgIGJvZHk6ICdFdmVyeSBjaXJjdWl0IG11c3QgcGFzcyBhbGwgcm93cyBvZiBpdHMgVHJ1dGggVGFibGVcdTIwMTR0aGUgZXhhY3Qgb3V0cHV0IHJlcXVpcmVkIGZvciBldmVyeSAwLzEgaW5wdXQgY29tYm8uIFdhdGNoIHlvdXIgdG9wIG1ldGVyczoga2VlcCBCb2FyZCBBcmVhLCBQb3dlciAoV2F0dHMpLCBhbmQgSGVhdCAoXHUwMEIwQykgd2l0aGluIGJ1ZGdldCEnLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgQ29ubmVjdGlvbjogQSBzaW5nbGUgc3dpdGNoIHdpdGggU2lnbmFsIEEgb24gSU4gYW5kIFNpZ25hbCBCIG9uIENPSUwgbmF0dXJhbGx5IGNyZWF0ZXMgYW4gQU5EIGdhdGVcdTIwMTRvdXRwdXQgdHVybnMgT04gb25seSB3aGVuIEJPVEggQSBhbmQgQiBhcmUgT04uJyxcbiAgICBrZXlUZXJtczogWyd0cnV0aF90YWJsZScsICdsb2dpY19nYXRlJ10sXG4gIH0sXG4gIGludHJvX2ludmVydGVyOiB7XG4gICAgaWQ6ICdpbnRyb19pbnZlcnRlcicsXG4gICAgZXJhOiAncmVsYXknLFxuICAgIGJhZGdlOiAnTkVXIENPTVBPTkVOVCcsXG4gICAgdGl0bGU6ICdGbGlwcGluZyBTaWduYWxzIHdpdGggTk9UIExvZ2ljJyxcbiAgICBib2R5OiAnU29tZXRpbWVzIGEgY29tcHV0ZXIgbmVlZHMgdG8gdHVybiBhbiBvdXRwdXQgT04gd2hlbiBhIHNlbnNvciBpcyBPRkYhIFRoZSBOb3JtYWxseS1DbG9zZWQgSW52ZXJ0ZXIgUmVsYXkgKFJlbGF5IE5PVCkgc3RheXMgY2xvc2VkIHdoZW4gQ09JTCBpcyAwLCBhbmQgb3BlbnMgd2hlbiBDT0lMIGlzIDEuIFdpcmUgKzVWIGludG8gSU4gYW5kIHlvdXIgc2lnbmFsIGludG8gQ09JTCEnLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgQ29ubmVjdGlvbjogU2FmZXR5IGFsYXJtcyB1c2UgTk9UIGxvZ2ljXHUyMDE0aWYgYSBzZWN1cml0eSB3aXJlIGlzIGN1dCAoMCksIHRoZSBhbGFybSBpbW1lZGlhdGVseSB0dXJucyBPTiAoMSkuJyxcbiAgICBrZXlUZXJtczogWydsb2dpY19nYXRlJywgJ2JpbmFyeSddLFxuICB9LFxuICBpbnRyb190dWJlczoge1xuICAgIGlkOiAnaW50cm9fdHViZXMnLFxuICAgIGVyYTogJ3R1YmUnLFxuICAgIGJhZGdlOiAnRVJBIElJIFx1MjAyMiAxOTUwcycsXG4gICAgdGl0bGU6ICdWYWN1dW0gVHViZXMgJiBUaGVybWFsIE1hbmFnZW1lbnQhJyxcbiAgICBib2R5OiAnR29vZGJ5ZSBjbHVua3kgbWVjaGFuaWNhbCBsZXZlcnMhIFZhY3V1bSBUdWJlIFRyaW9kZXMgc2hvb3QgZWxlY3Ryb25zIHRocm91Z2ggZ2xhc3Mgd2l0aCBaRVJPIG1vdmluZyBwYXJ0cywgYm9vc3Rpbmcgc3BlZWQgb3ZlciAxLDYwMFx1MDBENyB0byAyNSBrSHohIFRoZSBjYXRjaD8gVGhleSBnbG93IHNjb3JjaGluZyBob3QuIFBsYWNlIFRoZXJtYWwgUmFkaWF0b3JzIG5lYXJieSB0byBwdWxsIGhlYXQgYXdheSBiZWZvcmUgeW91ciBib2FyZCBvdmVyaGVhdHMhJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLVdvcmxkIENvbm5lY3Rpb246IFRoZSAxOTQ2IEVOSUFDIHVzZWQgMTgsMDAwIHZhY3V1bSB0dWJlcyBhbmQgbmVlZGVkIG1hc3NpdmUgYWlyLWNvbmRpdGlvbmluZyBmYW5zIHRvIGtlZXAgZnJvbSBidXJuaW5nIG91dCEnLFxuICAgIGtleVRlcm1zOiBbJ3ZhY3V1bV90dWJlJywgJ3RoZXJtYWxfcmFkaWF0b3InXSxcbiAgfSxcbiAgaW50cm9fbm9pc2U6IHtcbiAgICBpZDogJ2ludHJvX25vaXNlJyxcbiAgICBlcmE6ICd0dWJlJyxcbiAgICBiYWRnZTogJ0hBWkFSRCBERVRFQ1RFRCcsXG4gICAgdGl0bGU6ICdFbGVjdHJpY2FsIE5vaXNlICYgU2lnbmFsIEZpbHRlcnMnLFxuICAgIGJvZHk6ICdOb3RpY2UgdGhlIGphZ2dlZCBhbWJlciBzdGF0aWMgaWNvbiBvbiBJbnB1dCBBPyBUaGF0IGxpbmUgY2FycmllcyBFbGVjdHJpY2FsIE5vaXNlISBJZiBub2lzeSBjdXJyZW50IHJlYWNoZXMgYW4gT3V0cHV0IExhbXAsIHRoZSByZWFkaW5nIGdsaXRjaGVzLiBSb3V0ZSBub2lzeSBsaW5lcyB0aHJvdWdoIGEgTm9pc2UgRmlsdGVyIGNhcGFjaXRvciBtb2R1bGUgZmlyc3QgdG8gc2NydWIgdGhlbSBjbGVhbiEnLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgQ29ubmVjdGlvbjogRXZlcnkgbW90aGVyYm9hcmQgYW5kIHNtYXJ0cGhvbmUgdXNlcyB0aW55IGRlY291cGxpbmcgY2FwYWNpdG9ycyB0byBmaWx0ZXIgb3V0IHJhZGlvIGFuZCBwb3dlci1saW5lIGludGVyZmVyZW5jZS4nLFxuICAgIGtleVRlcm1zOiBbJ2VsZWN0cmljYWxfbm9pc2UnLCAndGhlcm1hbF9yYWRpYXRvciddLFxuICB9LFxuICBpbnRyb190cmFuc2lzdG9yczoge1xuICAgIGlkOiAnaW50cm9fdHJhbnNpc3RvcnMnLFxuICAgIGVyYTogJ3RyYW5zaXN0b3InLFxuICAgIGJhZGdlOiAnRVJBIElJSSBcdTIwMjIgU09MSUQtU1RBVEUgU0lMSUNPTicsXG4gICAgdGl0bGU6ICdUaGUgVHJhbnNpc3RvciBSZXZvbHV0aW9uIChCYXNlLCBDb2xsZWN0b3IsIEVtaXR0ZXIpIScsXG4gICAgYm9keTogJ1dlbGNvbWUgdG8gc29saWQtc3RhdGUgc2lsaWNvbiEgVHJhbnNpc3RvcnMgc2hyaW5rIHN3aXRjaGVzIGRvd24gdG8gYSB0aW55IDFcdTAwRDcxIHRpbGUsIGN1dCBoZWF0IGFuZCBwb3dlciBieSA5MCUsIGFuZCBsZWFwIHRvIDE1MCBNSHpcdTIwMTR0ZW4gbWlsbGlvbiB0aW1lcyBmYXN0ZXIgdGhhbiByZWxheXMhIFdpcmUgQmFzZSAoQikgdG8gY29udHJvbCB3aGV0aGVyIENvbGxlY3RvciAoQykgZmxvd3MgdG8gRW1pdHRlciAoRSkuJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLVdvcmxkIENvbm5lY3Rpb246IEludmVudGVkIGF0IEJlbGwgTGFicyBhbmQgc2hydW5rIG9udG8gc2lsaWNvbiBjaGlwcywgdHJhbnNpc3RvcnMgbWFkZSBsYXB0b3BzLCBzbWFydHBob25lcywgYW5kIHNwYWNlY3JhZnQgY29tcHV0ZXJzIHBvc3NpYmxlLicsXG4gICAga2V5VGVybXM6IFsndHJhbnNpc3RvcicsICdiY2UnXSxcbiAgfSxcbiAgaW50cm9fbXV4OiB7XG4gICAgaWQ6ICdpbnRyb19tdXgnLFxuICAgIGVyYTogJ3RyYW5zaXN0b3InLFxuICAgIGJhZGdlOiAnTkVXIFNJTElDT04gSUMnLFxuICAgIHRpdGxlOiAnRGF0YSBSb3V0aW5nIHdpdGggTXVsdGlwbGV4ZXJzIChNVVgpJyxcbiAgICBib2R5OiAnV2l0aCB0cmFuc2lzdG9ycyBzbyB0aW55LCBlbmdpbmVlcnMgcGFjayBlbnRpcmUgbG9naWMgY2lyY3VpdHMgaW50byBzaW5nbGUgc2lsaWNvbiBtaWNyb2NoaXBzISBBIDI6MSBNdWx0aXBsZXhlciAoTVVYKSBhY3RzIGxpa2UgYSBkaWdpdGFsIHJhaWxyb2FkIHN3aXRjaDogd2hlbiBTRUw9MCBpdCBvdXRwdXRzIEQwOyB3aGVuIFNFTD0xIGl0IG91dHB1dHMgRDEuJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLVdvcmxkIENvbm5lY3Rpb246IE1vZGVybiBDUFVzIHVzZSB0aG91c2FuZHMgb2YgbXVsdGlwbGV4ZXJzIHRvIHN0ZWVyIGRhdGEgYmV0d2VlbiBtZW1vcnksIG1hdGggdW5pdHMsIGFuZCBncmFwaGljcyBkaXNwbGF5cy4nLFxuICAgIGtleVRlcm1zOiBbJ211bHRpcGxleGVyJywgJ2VsZWN0cmljYWxfbm9pc2UnXSxcbiAgfSxcbiAgaW50cm9fZmxpcGZsb3Bfb3ZlcmNsb2NrOiB7XG4gICAgaWQ6ICdpbnRyb19mbGlwZmxvcF9vdmVyY2xvY2snLFxuICAgIGVyYTogJ3RyYW5zaXN0b3InLFxuICAgIGJhZGdlOiAnRklOQUwgQ0hBTExFTkdFIFx1MjAyMiBNRU1PUlkgJiBPVkVSQ0xPQ0snLFxuICAgIHRpdGxlOiAnRmxpcC1GbG9wIE1lbW9yeSAmIE92ZXJjbG9ja2luZyEnLFxuICAgIGJvZHk6ICdBIEQgRmxpcC1GbG9wIHJlbWVtYmVycyAxIGJpdCBvZiBkYXRhOiB3aGVuIENMSyBpcyBPTiwgaXQgbGF0Y2hlcyBEIG9udG8gUSBhbmQgaG9sZHMgaXQhIFlvdSBhbHNvIHVubG9ja2VkIHRoZSBPVkVSQ0xPQ0sgKDJcdTAwRDcpIHN3aXRjaFx1MjAxNHRvZ2dsZSBpdCBPTiB0byBkb3VibGUgc3BlZWQgdG8gMzAwKyBNSHosIGJ1dCBhZGQgVGhlcm1hbCBSYWRpYXRvcnMgdG8gdGFtZSB0aGUgKzYwJSBoZWF0IHNwaWtlIScsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBDb25uZWN0aW9uOiBPdmVyY2xvY2tpbmcgcHVzaGVzIGEgQ1BVIHBhc3QgaXRzIGZhY3RvcnkgY2xvY2sgc3BlZWQgZm9yIGV4dHJhIHBlcmZvcm1hbmNlXHUyMDE0anVzdCBsaWtlIGNvbXBldGl0aXZlIFBDIGJ1aWxkZXJzIGRvIHdpdGggbGlxdWlkIGNvb2xpbmcuJyxcbiAgICBrZXlUZXJtczogWydmbGlwX2Zsb3AnLCAncG93ZXJfYnVkZ2V0J10sXG4gIH0sXG59O1xuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0U3BlZWRIeihoejogbnVtYmVyKTogc3RyaW5nIHtcbiAgaWYgKGh6IDw9IDApIHJldHVybiAnMCBIeic7XG4gIGlmIChoeiA+PSAxXzAwMF8wMDBfMDAwKSByZXR1cm4gYCR7KGh6IC8gMV8wMDBfMDAwXzAwMCkudG9GaXhlZCgyKX0gR0h6YDtcbiAgaWYgKGh6ID49IDFfMDAwXzAwMCkgcmV0dXJuIGAke01hdGgucm91bmQoaHogLyAxXzAwMF8wMDApfSBNSHpgO1xuICBpZiAoaHogPj0gMV8wMDApIHJldHVybiBgJHtNYXRoLnJvdW5kKGh6IC8gMV8wMDApfSBrSHpgO1xuICByZXR1cm4gYCR7TWF0aC5yb3VuZChoeil9IEh6YDtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IExldmVsU3BlYyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IExFVkVMUzogTGV2ZWxTcGVjW10gPSBbXG4gIHtcbiAgICBpZDogMSxcbiAgICB0aXRsZTogJ0ZpcnN0IENsaWNrJyxcbiAgICBlcmE6ICdyZWxheScsXG4gICAgeWVhckxhYmVsOiAnMTk0MSBcdTIwMjIgUmVsYXkgQmF5JyxcbiAgICBzdWJ0aXRsZTogJ0ludGVyYWN0aXZlIFR1dG9yaWFsIFx1MjAxNCBXaXJlIFlvdXIgRmlyc3QgRWxlY3Ryb21hZ25ldGljIFN3aXRjaCcsXG4gICAgb2JqZWN0aXZlOiAnQnVpbGQgYSBjb250cm9sbGVkIHN3aXRjaDogTGFtcCBZIHR1cm5zIE9OIHdoZW4gU3dpdGNoIEEgaXMgT04gKFkgPSBBKS4nLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdFYXJseSByZWxheSBjb21wdXRlcnMgdXNlZCBhbiBlbGVjdHJvbWFnbmV0IGNvaWwgdG8gcGh5c2ljYWxseSBjbGljayBhIG1ldGFsIHN3aXRjaCBjbG9zZWQuJyxcbiAgICBncmlkQ29sczogNyxcbiAgICBncmlkUm93czogNSxcbiAgICBtYXhBcmVhOiA2LFxuICAgIG1heFBvd2VyVzogMzAsXG4gICAgbWF4SGVhdEM6IDMwLFxuICAgIGFsbG93ZWRDb21wb25lbnRzOiBbJ3JlbGF5J10sXG4gICAgZml4ZWRUZXJtaW5hbHM6IFtcbiAgICAgIHsgaWQ6ICdpbl9hJywga2luZDogJ2lucHV0JywgbGFiZWw6ICdTVyBBJywgZ3g6IDAsIGd5OiAxIH0sXG4gICAgICB7IGlkOiAndmNjXzEnLCBraW5kOiAndmNjJywgbGFiZWw6ICcrNVYnLCBneDogMCwgZ3k6IDMgfSxcbiAgICAgIHsgaWQ6ICdvdXRfeScsIGtpbmQ6ICdvdXRwdXQnLCBsYWJlbDogJ0xBTVAgWScsIGd4OiA2LCBneTogMiB9LFxuICAgIF0sXG4gICAgdHJ1dGhUYWJsZTogW1xuICAgICAgeyBpbnB1dHM6IHsgaW5fYTogZmFsc2UgfSwgZXhwZWN0ZWQ6IHsgb3V0X3k6IGZhbHNlIH0gfSxcbiAgICAgIHsgaW5wdXRzOiB7IGluX2E6IHRydWUgfSwgZXhwZWN0ZWQ6IHsgb3V0X3k6IHRydWUgfSB9LFxuICAgIF0sXG4gICAgY29uY2VwdElkczogW10sXG4gICAgcGFyQXJlYTogNCxcbiAgICB0dXRvcmlhbFN0ZXBzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2VsZWN0X3JlbGF5JyxcbiAgICAgICAgdGl0bGU6ICdTdGVwIDEgb2YgNjogUGljayBhIFJlbGF5JyxcbiAgICAgICAgaW5zdHJ1Y3Rpb246ICdDbGljayB0aGUgRWxlY3Ryb21hZ25ldGljIFJlbGF5IGluIHRoZSBib3R0b20gY29tcG9uZW50IHRyYXkuJyxcbiAgICAgICAgaGlnaGxpZ2h0VG9vbDogJ3JlbGF5JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncGxhY2VfcmVsYXknLFxuICAgICAgICB0aXRsZTogJ1N0ZXAgMiBvZiA2OiBQbGFjZSBvbiB0aGUgQm9hcmQnLFxuICAgICAgICBpbnN0cnVjdGlvbjogJ0NsaWNrIHRoZSBnbG93aW5nIGN5YW4gYmx1ZXByaW50IGJveCBpbiB0aGUgY2VudGVyIG9mIHRoZSBib2FyZCB0byBtb3VudCB0aGUgUmVsYXkuJyxcbiAgICAgICAgaGlnaGxpZ2h0VGlsZTogeyBneDogMiwgZ3k6IDEsIHc6IDIsIGg6IDIgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnd2lyZV9jb2lsJyxcbiAgICAgICAgdGl0bGU6ICdTdGVwIDMgb2YgNjogV2lyZSBDb250cm9sIChDT0lMKScsXG4gICAgICAgIGluc3RydWN0aW9uOiAnQ2xpY2sgU1cgQVxcJ3MgT1VUIHBpbiwgdGhlbiBjbGljayB0aGUgUmVsYXlcXCdzIENPSUwgcGluIHRvIGNvbnRyb2wgdGhlIGVsZWN0cm9tYWduZXQuJyxcbiAgICAgICAgaGlnaGxpZ2h0V2lyZTogeyBmcm9tSWQ6ICdpbl9hJywgZnJvbVBpbjogJ291dCcsIHRvSWQ6ICdfX2ZpcnN0X3JlbGF5X18nLCB0b1BpbjogJ2NvaWwnIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3dpcmVfaW4nLFxuICAgICAgICB0aXRsZTogJ1N0ZXAgNCBvZiA2OiBXaXJlIFBvd2VyICgrNVYpJyxcbiAgICAgICAgaW5zdHJ1Y3Rpb246ICdDbGljayArNVZcXCdzIHBpbiwgdGhlbiBjbGljayB0aGUgUmVsYXlcXCdzIElOIHBpbiB0byBzdXBwbHkgZWxlY3RyaWNhbCBwb3dlci4nLFxuICAgICAgICBoaWdobGlnaHRXaXJlOiB7IGZyb21JZDogJ3ZjY18xJywgZnJvbVBpbjogJ291dCcsIHRvSWQ6ICdfX2ZpcnN0X3JlbGF5X18nLCB0b1BpbjogJ2luJyB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3aXJlX291dCcsXG4gICAgICAgIHRpdGxlOiAnU3RlcCA1IG9mIDY6IFdpcmUgT3V0cHV0IChMQU1QIFkpJyxcbiAgICAgICAgaW5zdHJ1Y3Rpb246ICdDbGljayB0aGUgUmVsYXlcXCdzIE9VVCBwaW4sIHRoZW4gY2xpY2sgTEFNUCBZXFwncyBJTiBwaW4gdG8gY29tcGxldGUgdGhlIGNpcmN1aXQuJyxcbiAgICAgICAgaGlnaGxpZ2h0V2lyZTogeyBmcm9tSWQ6ICdfX2ZpcnN0X3JlbGF5X18nLCBmcm9tUGluOiAnb3V0JywgdG9JZDogJ291dF95JywgdG9QaW46ICdpbicgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncnVuX3Rlc3QnLFxuICAgICAgICB0aXRsZTogJ1N0ZXAgNiBvZiA2OiBSdW4gdGhlIFNpbXVsYXRpb24hJyxcbiAgICAgICAgaW5zdHJ1Y3Rpb246ICdDbGljayBSVU4gVEVTVCB0byB2ZXJpZnkgZXZlcnkgcm93IG9mIHRoZSBUcnV0aCBUYWJsZSBhbmQgaGVhciB5b3VyIHJlbGF5IGNsaWNrIScsXG4gICAgICAgIGhpZ2hsaWdodFRvb2w6ICdydW4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgdGl0bGU6ICdEdWFsIFNhZmV0eSBJbnRlcmxvY2snLFxuICAgIGVyYTogJ3JlbGF5JyxcbiAgICB5ZWFyTGFiZWw6ICcxOTQzIFx1MjAyMiBSZWxheSBCYXknLFxuICAgIHN1YnRpdGxlOiAnQnVpbGQgYW4gQU5EIExvZ2ljIEdhdGUgd2l0aCBhbiBFbGVjdHJvbWFnbmV0aWMgUmVsYXknLFxuICAgIG9iamVjdGl2ZTogJ091dHB1dCBZIG11c3QgdHVybiBPTiBvbmx5IHdoZW4gQk9USCBJbnB1dCBBIEFORCBJbnB1dCBCIGFyZSBPTiAoWSA9IEEgQU5EIEIpLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1dpcmluZyBvbmUgc2lnbmFsIHRvIENPSUwgYW5kIHRoZSBvdGhlciB0byBJTiB0dXJucyBhIHNpbmdsZSBzd2l0Y2ggaW50byBhIHJlYWwgQU5EIGxvZ2ljIGdhdGUhJyxcbiAgICBncmlkQ29sczogNyxcbiAgICBncmlkUm93czogNSxcbiAgICBtYXhBcmVhOiA2LFxuICAgIG1heFBvd2VyVzogMjUsXG4gICAgbWF4SGVhdEM6IDI1LFxuICAgIGFsbG93ZWRDb21wb25lbnRzOiBbJ3JlbGF5J10sXG4gICAgZml4ZWRUZXJtaW5hbHM6IFtcbiAgICAgIHsgaWQ6ICdpbl9hJywga2luZDogJ2lucHV0JywgbGFiZWw6ICdJTiBBJywgZ3g6IDAsIGd5OiAxIH0sXG4gICAgICB7IGlkOiAnaW5fYicsIGtpbmQ6ICdpbnB1dCcsIGxhYmVsOiAnSU4gQicsIGd4OiAwLCBneTogMyB9LFxuICAgICAgeyBpZDogJ291dF95Jywga2luZDogJ291dHB1dCcsIGxhYmVsOiAnT1VUIFknLCBneDogNiwgZ3k6IDIgfSxcbiAgICBdLFxuICAgIHRydXRoVGFibGU6IFtcbiAgICAgIHsgaW5wdXRzOiB7IGluX2E6IGZhbHNlLCBpbl9iOiBmYWxzZSB9LCBleHBlY3RlZDogeyBvdXRfeTogZmFsc2UgfSB9LFxuICAgICAgeyBpbnB1dHM6IHsgaW5fYTogZmFsc2UsIGluX2I6IHRydWUgfSwgZXhwZWN0ZWQ6IHsgb3V0X3k6IGZhbHNlIH0gfSxcbiAgICAgIHsgaW5wdXRzOiB7IGluX2E6IHRydWUsIGluX2I6IGZhbHNlIH0sIGV4cGVjdGVkOiB7IG91dF95OiBmYWxzZSB9IH0sXG4gICAgICB7IGlucHV0czogeyBpbl9hOiB0cnVlLCBpbl9iOiB0cnVlIH0sIGV4cGVjdGVkOiB7IG91dF95OiB0cnVlIH0gfSxcbiAgICBdLFxuICAgIGNvbmNlcHRJZHM6IFsnaW50cm9fdHJ1dGhfdGFibGUnXSxcbiAgICBwYXJBcmVhOiA0LFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgdGl0bGU6ICdJbnZlcnRlciBBbGFybScsXG4gICAgZXJhOiAncmVsYXknLFxuICAgIHllYXJMYWJlbDogJzE5NDUgXHUyMDIyIFJlbGF5IEJheScsXG4gICAgc3VidGl0bGU6ICdGbGlwIGEgQmluYXJ5IFNpZ25hbCBVc2luZyBhIE5vcm1hbGx5LUNsb3NlZCBSZWxheScsXG4gICAgb2JqZWN0aXZlOiAnQWxhcm0gWSBtdXN0IHR1cm4gT04gd2hlbiBTZW5zb3IgQSBpcyBPRkYsIGFuZCB0dXJuIE9GRiB3aGVuIFNlbnNvciBBIGlzIE9OIChZID0gTk9UIEEpLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ0ludmVydGVyIChOT1QpIGdhdGVzIGFyZSB0aGUgZm91bmRhdGlvbiBvZiBmYWlsLXNhZmUgYWxhcm1zIGFuZCBiaW5hcnkgc3VidHJhY3Rpb24uJyxcbiAgICBncmlkQ29sczogNyxcbiAgICBncmlkUm93czogNSxcbiAgICBtYXhBcmVhOiA2LFxuICAgIG1heFBvd2VyVzogMjUsXG4gICAgbWF4SGVhdEM6IDI1LFxuICAgIGFsbG93ZWRDb21wb25lbnRzOiBbJ3JlbGF5JywgJ3JlbGF5X25jJ10sXG4gICAgZml4ZWRUZXJtaW5hbHM6IFtcbiAgICAgIHsgaWQ6ICdpbl9hJywga2luZDogJ2lucHV0JywgbGFiZWw6ICdTRU5TIEEnLCBneDogMCwgZ3k6IDEgfSxcbiAgICAgIHsgaWQ6ICd2Y2NfMScsIGtpbmQ6ICd2Y2MnLCBsYWJlbDogJys1VicsIGd4OiAwLCBneTogMyB9LFxuICAgICAgeyBpZDogJ291dF95Jywga2luZDogJ291dHB1dCcsIGxhYmVsOiAnQUxBUk0gWScsIGd4OiA2LCBneTogMiB9LFxuICAgIF0sXG4gICAgdHJ1dGhUYWJsZTogW1xuICAgICAgeyBpbnB1dHM6IHsgaW5fYTogZmFsc2UgfSwgZXhwZWN0ZWQ6IHsgb3V0X3k6IHRydWUgfSB9LFxuICAgICAgeyBpbnB1dHM6IHsgaW5fYTogdHJ1ZSB9LCBleHBlY3RlZDogeyBvdXRfeTogZmFsc2UgfSB9LFxuICAgIF0sXG4gICAgY29uY2VwdElkczogWydpbnRyb19pbnZlcnRlciddLFxuICAgIHBhckFyZWE6IDQsXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICB0aXRsZTogJ0dsYXNzIFRyaW9kZSBVcGdyYWRlJyxcbiAgICBlcmE6ICd0dWJlJyxcbiAgICB5ZWFyTGFiZWw6ICcxOTQ5IFx1MjAyMiBNYWluZnJhbWUgUmFjaycsXG4gICAgc3VidGl0bGU6ICdCdWlsZCBhbiBPUiBHYXRlIGF0IDI1IGtIeiAmIENvb2wgWW91ciBWYWN1dW0gVHViZXMnLFxuICAgIG9iamVjdGl2ZTogJ091dHB1dCBZIHR1cm5zIE9OIGlmIElucHV0IEEgT1IgSW5wdXQgQiAob3IgYm90aCkgYXJlIE9OIChZID0gQSBPUiBCKS4gS2VlcCBIZWF0IDw9IDQ1XHUwMEIwQyEnLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdUaXA6IFlvdSBjYW4gY29ubmVjdCB0d28gb3V0cHV0IHdpcmVzIGludG8gTEFNUCBZIChXaXJlZC1PUiksIGFuZCBwbGFjZSBhIFRoZXJtYWwgUmFkaWF0b3IgbmV4dCB0byBob3QgdHViZXMhJyxcbiAgICBncmlkQ29sczogOCxcbiAgICBncmlkUm93czogNSxcbiAgICBtYXhBcmVhOiA3LFxuICAgIG1heFBvd2VyVzogMzAsXG4gICAgbWF4SGVhdEM6IDQ1LFxuICAgIGFsbG93ZWRDb21wb25lbnRzOiBbJ3R1YmUnLCAndHViZV9uYycsICdyYWRpYXRvciddLFxuICAgIGZpeGVkVGVybWluYWxzOiBbXG4gICAgICB7IGlkOiAnaW5fYScsIGtpbmQ6ICdpbnB1dCcsIGxhYmVsOiAnSU4gQScsIGd4OiAwLCBneTogMSB9LFxuICAgICAgeyBpZDogJ2luX2InLCBraW5kOiAnaW5wdXQnLCBsYWJlbDogJ0lOIEInLCBneDogMCwgZ3k6IDMgfSxcbiAgICAgIHsgaWQ6ICd2Y2NfMScsIGtpbmQ6ICd2Y2MnLCBsYWJlbDogJys1VicsIGd4OiAwLCBneTogMiB9LFxuICAgICAgeyBpZDogJ291dF95Jywga2luZDogJ291dHB1dCcsIGxhYmVsOiAnT1VUIFknLCBneDogNywgZ3k6IDIgfSxcbiAgICBdLFxuICAgIHRydXRoVGFibGU6IFtcbiAgICAgIHsgaW5wdXRzOiB7IGluX2E6IGZhbHNlLCBpbl9iOiBmYWxzZSB9LCBleHBlY3RlZDogeyBvdXRfeTogZmFsc2UgfSB9LFxuICAgICAgeyBpbnB1dHM6IHsgaW5fYTogZmFsc2UsIGluX2I6IHRydWUgfSwgZXhwZWN0ZWQ6IHsgb3V0X3k6IHRydWUgfSB9LFxuICAgICAgeyBpbnB1dHM6IHsgaW5fYTogdHJ1ZSwgaW5fYjogZmFsc2UgfSwgZXhwZWN0ZWQ6IHsgb3V0X3k6IHRydWUgfSB9LFxuICAgICAgeyBpbnB1dHM6IHsgaW5fYTogdHJ1ZSwgaW5fYjogdHJ1ZSB9LCBleHBlY3RlZDogeyBvdXRfeTogdHJ1ZSB9IH0sXG4gICAgXSxcbiAgICBjb25jZXB0SWRzOiBbJ2ludHJvX3R1YmVzJ10sXG4gICAgcGFyQXJlYTogNSxcbiAgfSxcbiAge1xuICAgIGlkOiA1LFxuICAgIHRpdGxlOiAnU3RhdGljIFN0b3JtJyxcbiAgICBlcmE6ICd0dWJlJyxcbiAgICB5ZWFyTGFiZWw6ICcxOTU0IFx1MjAyMiBNYWluZnJhbWUgUmFjaycsXG4gICAgc3VidGl0bGU6ICdGaWx0ZXIgRWxlY3RyaWNhbCBOb2lzZSAmIEJ1aWxkIGEgQ2xlYW4gQU5EIEdhdGUnLFxuICAgIG9iamVjdGl2ZTogJ0lucHV0IEEgaGFzIGVsZWN0cmljYWwgbm9pc2UhIFNjcnViIGl0IHdpdGggYSBOb2lzZSBGaWx0ZXIsIGNvbXB1dGUgWSA9IEEgQU5EIEIsIGFuZCBzdGF5IDw9IDI0XHUwMEIwQy4nLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdXaXRob3V0IGEgY2FwYWNpdG9yIE5vaXNlIEZpbHRlciwgamFnZ2VkIHN0YXRpYyBnbGl0Y2hlcyBjb3JydXB0IGRpZ2l0YWwgbG9naWMgb3V0cHV0cy4nLFxuICAgIGdyaWRDb2xzOiA4LFxuICAgIGdyaWRSb3dzOiA1LFxuICAgIG1heEFyZWE6IDYsXG4gICAgbWF4UG93ZXJXOiAyMCxcbiAgICBtYXhIZWF0QzogMjQsXG4gICAgYWxsb3dlZENvbXBvbmVudHM6IFsndHViZScsICdub2lzZV9maWx0ZXInLCAncmFkaWF0b3InXSxcbiAgICBmaXhlZFRlcm1pbmFsczogW1xuICAgICAgeyBpZDogJ2luX2EnLCBraW5kOiAnaW5wdXQnLCBsYWJlbDogJ0lOIEEgXHUyNkExJywgZ3g6IDAsIGd5OiAxLCBub2lzeTogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2luX2InLCBraW5kOiAnaW5wdXQnLCBsYWJlbDogJ0lOIEInLCBneDogMCwgZ3k6IDMgfSxcbiAgICAgIHsgaWQ6ICdvdXRfeScsIGtpbmQ6ICdvdXRwdXQnLCBsYWJlbDogJ09VVCBZJywgZ3g6IDcsIGd5OiAyIH0sXG4gICAgXSxcbiAgICB0cnV0aFRhYmxlOiBbXG4gICAgICB7IGlucHV0czogeyBpbl9hOiBmYWxzZSwgaW5fYjogZmFsc2UgfSwgZXhwZWN0ZWQ6IHsgb3V0X3k6IGZhbHNlIH0gfSxcbiAgICAgIHsgaW5wdXRzOiB7IGluX2E6IGZhbHNlLCBpbl9iOiB0cnVlIH0sIGV4cGVjdGVkOiB7IG91dF95OiBmYWxzZSB9IH0sXG4gICAgICB7IGlucHV0czogeyBpbl9hOiB0cnVlLCBpbl9iOiBmYWxzZSB9LCBleHBlY3RlZDogeyBvdXRfeTogZmFsc2UgfSB9LFxuICAgICAgeyBpbnB1dHM6IHsgaW5fYTogdHJ1ZSwgaW5fYjogdHJ1ZSB9LCBleHBlY3RlZDogeyBvdXRfeTogdHJ1ZSB9IH0sXG4gICAgXSxcbiAgICBjb25jZXB0SWRzOiBbJ2ludHJvX25vaXNlJ10sXG4gICAgcGFyQXJlYTogNCxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIHRpdGxlOiAnU2lsaWNvbiBTaHJpbmsnLFxuICAgIGVyYTogJ3RyYW5zaXN0b3InLFxuICAgIHllYXJMYWJlbDogJzE5NjIgXHUyMDIyIFNpbGljb24gRGllJyxcbiAgICBzdWJ0aXRsZTogJ1dpcmUgQmFzZSwgQ29sbGVjdG9yICYgRW1pdHRlciBUcmFuc2lzdG9ycyBhdCAxNTAgTUh6JyxcbiAgICBvYmplY3RpdmU6ICdCdWlsZCBhIGNvbXBhY3QgY2lyY3VpdDogWSA9IChBIE9SIEIpIEFORCBDIHVzaW5nIHRpbnkgMVx1MDBENzEgU2lsaWNvbiBUcmFuc2lzdG9ycyEnLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdOb3RpY2UgdGhlIG1hc3NpdmUgbGVhcDogMTUwIE1IeiBzcGVlZCwgdGlueSAxXHUwMEQ3MSB0aWxlcywgYW5kIGp1c3QgYSBmZXcgV2F0dHMgb2YgcG93ZXIhJyxcbiAgICBncmlkQ29sczogNyxcbiAgICBncmlkUm93czogNSxcbiAgICBtYXhBcmVhOiA1LFxuICAgIG1heFBvd2VyVzogOCxcbiAgICBtYXhIZWF0QzogMTUsXG4gICAgYWxsb3dlZENvbXBvbmVudHM6IFsndHJhbnNpc3RvcicsICd0cmFuc2lzdG9yX25jJywgJ2xvZ2ljX29yJywgJ2xvZ2ljX2FuZCddLFxuICAgIGZpeGVkVGVybWluYWxzOiBbXG4gICAgICB7IGlkOiAnaW5fYScsIGtpbmQ6ICdpbnB1dCcsIGxhYmVsOiAnSU4gQScsIGd4OiAwLCBneTogMCB9LFxuICAgICAgeyBpZDogJ2luX2InLCBraW5kOiAnaW5wdXQnLCBsYWJlbDogJ0lOIEInLCBneDogMCwgZ3k6IDIgfSxcbiAgICAgIHsgaWQ6ICdpbl9jJywga2luZDogJ2lucHV0JywgbGFiZWw6ICdFTiBDJywgZ3g6IDAsIGd5OiA0IH0sXG4gICAgICB7IGlkOiAnb3V0X3knLCBraW5kOiAnb3V0cHV0JywgbGFiZWw6ICdPVVQgWScsIGd4OiA2LCBneTogMiB9LFxuICAgIF0sXG4gICAgdHJ1dGhUYWJsZTogW1xuICAgICAgeyBpbnB1dHM6IHsgaW5fYTogZmFsc2UsIGluX2I6IGZhbHNlLCBpbl9jOiB0cnVlIH0sIGV4cGVjdGVkOiB7IG91dF95OiBmYWxzZSB9IH0sXG4gICAgICB7IGlucHV0czogeyBpbl9hOiB0cnVlLCBpbl9iOiBmYWxzZSwgaW5fYzogZmFsc2UgfSwgZXhwZWN0ZWQ6IHsgb3V0X3k6IGZhbHNlIH0gfSxcbiAgICAgIHsgaW5wdXRzOiB7IGluX2E6IHRydWUsIGluX2I6IGZhbHNlLCBpbl9jOiB0cnVlIH0sIGV4cGVjdGVkOiB7IG91dF95OiB0cnVlIH0gfSxcbiAgICAgIHsgaW5wdXRzOiB7IGluX2E6IGZhbHNlLCBpbl9iOiB0cnVlLCBpbl9jOiB0cnVlIH0sIGV4cGVjdGVkOiB7IG91dF95OiB0cnVlIH0gfSxcbiAgICAgIHsgaW5wdXRzOiB7IGluX2E6IHRydWUsIGluX2I6IHRydWUsIGluX2M6IHRydWUgfSwgZXhwZWN0ZWQ6IHsgb3V0X3k6IHRydWUgfSB9LFxuICAgIF0sXG4gICAgY29uY2VwdElkczogWydpbnRyb190cmFuc2lzdG9ycyddLFxuICAgIHBhckFyZWE6IDIsXG4gIH0sXG4gIHtcbiAgICBpZDogNyxcbiAgICB0aXRsZTogJ1NpZ25hbCBTZWxlY3RvcicsXG4gICAgZXJhOiAndHJhbnNpc3RvcicsXG4gICAgeWVhckxhYmVsOiAnMTk3MSBcdTIwMjIgTWljcm9wcm9jZXNzb3IgQnVzJyxcbiAgICBzdWJ0aXRsZTogJ1JvdXRlIE5vaXN5IERhdGEgQ2hhbm5lbHMgd2l0aCBhIDI6MSBNdWx0aXBsZXhlcicsXG4gICAgb2JqZWN0aXZlOiAnQ2xlYW4gbm9pc3kgREFUQSAwIHdpdGggYSBOb2lzZSBGaWx0ZXIsIHRoZW4gdXNlIE1VWCAyOjEgc28gU0VMPTAgb3V0cHV0cyBEMCBhbmQgU0VMPTEgb3V0cHV0cyBEMS4nLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdNaWNyb3Byb2Nlc3NvcnMgdXNlIG11bHRpcGxleGVycyBvbiBldmVyeSBjbG9jayB0aWNrIHRvIHBpY2sgd2hpY2ggZGF0YSBidXMgZmVlZHMgdGhlIEFMVS4nLFxuICAgIGdyaWRDb2xzOiA4LFxuICAgIGdyaWRSb3dzOiA1LFxuICAgIG1heEFyZWE6IDUsXG4gICAgbWF4UG93ZXJXOiAxMCxcbiAgICBtYXhIZWF0QzogMTgsXG4gICAgYWxsb3dlZENvbXBvbmVudHM6IFsnbG9naWNfbXV4JywgJ25vaXNlX2ZpbHRlcicsICd0cmFuc2lzdG9yJywgJ3JhZGlhdG9yJ10sXG4gICAgZml4ZWRUZXJtaW5hbHM6IFtcbiAgICAgIHsgaWQ6ICdpbl9kMCcsIGtpbmQ6ICdpbnB1dCcsIGxhYmVsOiAnRDAgXHUyNkExJywgZ3g6IDAsIGd5OiAwLCBub2lzeTogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2luX2QxJywga2luZDogJ2lucHV0JywgbGFiZWw6ICdEMScsIGd4OiAwLCBneTogMiB9LFxuICAgICAgeyBpZDogJ2luX3NlbCcsIGtpbmQ6ICdpbnB1dCcsIGxhYmVsOiAnU0VMJywgZ3g6IDAsIGd5OiA0IH0sXG4gICAgICB7IGlkOiAnb3V0X3knLCBraW5kOiAnb3V0cHV0JywgbGFiZWw6ICdCVVMgWScsIGd4OiA3LCBneTogMiB9LFxuICAgIF0sXG4gICAgdHJ1dGhUYWJsZTogW1xuICAgICAgeyBpbnB1dHM6IHsgaW5fZDA6IHRydWUsIGluX2QxOiBmYWxzZSwgaW5fc2VsOiBmYWxzZSB9LCBleHBlY3RlZDogeyBvdXRfeTogdHJ1ZSB9IH0sXG4gICAgICB7IGlucHV0czogeyBpbl9kMDogZmFsc2UsIGluX2QxOiB0cnVlLCBpbl9zZWw6IGZhbHNlIH0sIGV4cGVjdGVkOiB7IG91dF95OiBmYWxzZSB9IH0sXG4gICAgICB7IGlucHV0czogeyBpbl9kMDogZmFsc2UsIGluX2QxOiB0cnVlLCBpbl9zZWw6IHRydWUgfSwgZXhwZWN0ZWQ6IHsgb3V0X3k6IHRydWUgfSB9LFxuICAgICAgeyBpbnB1dHM6IHsgaW5fZDA6IHRydWUsIGluX2QxOiBmYWxzZSwgaW5fc2VsOiB0cnVlIH0sIGV4cGVjdGVkOiB7IG91dF95OiBmYWxzZSB9IH0sXG4gICAgXSxcbiAgICBjb25jZXB0SWRzOiBbJ2ludHJvX211eCddLFxuICAgIHBhckFyZWE6IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogOCxcbiAgICB0aXRsZTogJ092ZXJjbG9ja2VkIE1lbW9yeSBDb3JlJyxcbiAgICBlcmE6ICd0cmFuc2lzdG9yJyxcbiAgICB5ZWFyTGFiZWw6ICcxOTg1IFx1MjAyMiBIaWdoLVNwZWVkIFNpbGljb24nLFxuICAgIHN1YnRpdGxlOiAnQnVpbGQgYSBDb29sZWQsIE92ZXJjbG9ja2VkIEQgRmxpcC1GbG9wIE1lbW9yeSBSZWdpc3RlcicsXG4gICAgb2JqZWN0aXZlOiAnRmlsdGVyIG5vaXN5IERBVEEsIGxhdGNoIGl0IGludG8gYSBGbGlwLUZsb3Agd2l0aCBDTEssIGNvb2wgaXQgd2l0aCBhIFJhZGlhdG9yLCBhbmQgdG9nZ2xlIE9WRVJDTE9DSyAyXHUwMEQ3IE9OIScsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1lvdSBoYXZlIGV2b2x2ZWQgZnJvbSAxNSBIeiByb29tLXNpemVkIHJlbGF5cyB0byBhIDQ0MCBNSHogb3ZlcmNsb2NrZWQgc2lsaWNvbiBtZW1vcnkgY2VsbFx1MjAxNG5lYXJseSAzMCBtaWxsaW9uIHRpbWVzIGZhc3RlciEnLFxuICAgIGdyaWRDb2xzOiA4LFxuICAgIGdyaWRSb3dzOiA1LFxuICAgIG1heEFyZWE6IDYsXG4gICAgbWF4UG93ZXJXOiAxNCxcbiAgICBtYXhIZWF0QzogMTgsXG4gICAgYWxsb3dPdmVyY2xvY2s6IHRydWUsXG4gICAgcmVxdWlyZU92ZXJjbG9jazogdHJ1ZSxcbiAgICBhbGxvd2VkQ29tcG9uZW50czogWydsb2dpY19kZmYnLCAnbm9pc2VfZmlsdGVyJywgJ3JhZGlhdG9yJywgJ3RyYW5zaXN0b3InXSxcbiAgICBmaXhlZFRlcm1pbmFsczogW1xuICAgICAgeyBpZDogJ2luX2QnLCBraW5kOiAnaW5wdXQnLCBsYWJlbDogJ0RBVEEgXHUyNkExJywgZ3g6IDAsIGd5OiAxLCBub2lzeTogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2luX2NsaycsIGtpbmQ6ICdpbnB1dCcsIGxhYmVsOiAnQ0xLJywgZ3g6IDAsIGd5OiAzIH0sXG4gICAgICB7IGlkOiAnb3V0X3EnLCBraW5kOiAnb3V0cHV0JywgbGFiZWw6ICdNRU0gUScsIGd4OiA3LCBneTogMiB9LFxuICAgIF0sXG4gICAgdHJ1dGhUYWJsZTogW1xuICAgICAgeyBpbnB1dHM6IHsgaW5fZDogdHJ1ZSwgaW5fY2xrOiB0cnVlIH0sIGV4cGVjdGVkOiB7IG91dF9xOiB0cnVlIH0sIG5vdGU6ICdMYXRjaCAxJyB9LFxuICAgICAgeyBpbnB1dHM6IHsgaW5fZDogZmFsc2UsIGluX2NsazogZmFsc2UgfSwgZXhwZWN0ZWQ6IHsgb3V0X3E6IHRydWUgfSwgbm90ZTogJ0hvbGQgMScgfSxcbiAgICAgIHsgaW5wdXRzOiB7IGluX2Q6IGZhbHNlLCBpbl9jbGs6IHRydWUgfSwgZXhwZWN0ZWQ6IHsgb3V0X3E6IGZhbHNlIH0sIG5vdGU6ICdMYXRjaCAwJyB9LFxuICAgICAgeyBpbnB1dHM6IHsgaW5fZDogdHJ1ZSwgaW5fY2xrOiBmYWxzZSB9LCBleHBlY3RlZDogeyBvdXRfcTogZmFsc2UgfSwgbm90ZTogJ0hvbGQgMCcgfSxcbiAgICBdLFxuICAgIGNvbmNlcHRJZHM6IFsnaW50cm9fZmxpcGZsb3Bfb3ZlcmNsb2NrJ10sXG4gICAgcGFyQXJlYTogNCxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRMZXZlbEJ5SWQoaWQ6IG51bWJlcik6IExldmVsU3BlYyB7XG4gIHJldHVybiBMRVZFTFMuZmluZCgobCkgPT4gbC5pZCA9PT0gaWQpID8/IExFVkVMU1swXTtcbn1cbiIsICJpbXBvcnQgeyBDT01QT05FTlRfQ0FUQUxPRywgZm9ybWF0U3BlZWRIeiB9IGZyb20gJy4uL2RhdGEvY2F0YWxvZyc7XG5pbXBvcnQgdHlwZSB7IExldmVsU3BlYywgUGxhY2VkQ29tcG9uZW50LCBTaW11bGF0aW9uTWV0cmljcywgV2lyZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBSb3dFdmFsUmVzdWx0IHtcbiAgcm93SW5kZXg6IG51bWJlcjtcbiAgcGFzc2VkOiBib29sZWFuO1xuICBhY3R1YWxPdXRwdXRzOiBSZWNvcmQ8c3RyaW5nLCBib29sZWFuPjtcbiAgbm9pc2VHbGl0Y2g6IGJvb2xlYW47XG59XG5cbi8qKlxuICogRXZhbHVhdGVzIHRoZXJtYWwsIHBvd2VyLCBhcmVhLCBhbmQgc3BlZWQgYnVkZ2V0cyBmb3IgdGhlIGN1cnJlbnQgYm9hcmQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZUJ1ZGdldHMoXG4gIGxldmVsOiBMZXZlbFNwZWMsXG4gIGNvbXBvbmVudHM6IFBsYWNlZENvbXBvbmVudFtdLFxuICBvdmVyY2xvY2tlZDogYm9vbGVhbixcbik6IHtcbiAgYXJlYVVzZWQ6IG51bWJlcjtcbiAgcG93ZXJXOiBudW1iZXI7XG4gIHBlYWtIZWF0QzogbnVtYmVyO1xuICB0b3RhbEhlYXRDOiBudW1iZXI7XG4gIHNwZWVkSHo6IG51bWJlcjtcbiAgYXJlYU9rOiBib29sZWFuO1xuICBwb3dlck9rOiBib29sZWFuO1xuICBoZWF0T2s6IGJvb2xlYW47XG59IHtcbiAgbGV0IGFyZWFVc2VkID0gMDtcbiAgbGV0IHBvd2VyVyA9IDA7XG4gIGxldCBtYXhTcGVlZEh6ID0gMDtcbiAgbGV0IG1pbkFjdGl2ZVN3aXRjaEh6ID0gSW5maW5pdHk7XG5cbiAgY29uc3QgcmFkaWF0b3JzID0gY29tcG9uZW50cy5maWx0ZXIoKGMpID0+IGMua2luZCA9PT0gJ3JhZGlhdG9yJyk7XG4gIGNvbnN0IGhlYXRNdWx0aXBsaWVyID0gb3ZlcmNsb2NrZWQgPyAxLjYgOiAxLjA7XG4gIGNvbnN0IHBvd2VyTXVsdGlwbGllciA9IG92ZXJjbG9ja2VkID8gMS4yNSA6IDEuMDtcblxuICBsZXQgcGVha0hlYXRDID0gMDtcbiAgbGV0IHRvdGFsSGVhdEMgPSAwO1xuXG4gIGZvciAoY29uc3QgY29tcCBvZiBjb21wb25lbnRzKSB7XG4gICAgY29uc3Qgc3BlYyA9IENPTVBPTkVOVF9DQVRBTE9HW2NvbXAua2luZF07XG4gICAgaWYgKCFjb21wLmxvY2tlZCkge1xuICAgICAgYXJlYVVzZWQgKz0gc3BlYy53aWR0aCAqIHNwZWMuaGVpZ2h0O1xuICAgICAgcG93ZXJXICs9IE1hdGgucm91bmQoc3BlYy5wb3dlclcgKiBwb3dlck11bHRpcGxpZXIpO1xuICAgIH1cblxuICAgIGlmIChzcGVjLnNwZWVkSHogPiAwKSB7XG4gICAgICBtYXhTcGVlZEh6ID0gTWF0aC5tYXgobWF4U3BlZWRIeiwgc3BlYy5zcGVlZEh6KTtcbiAgICAgIG1pbkFjdGl2ZVN3aXRjaEh6ID0gTWF0aC5taW4obWluQWN0aXZlU3dpdGNoSHosIHNwZWMuc3BlZWRIeik7XG4gICAgfVxuXG4gICAgbGV0IGhlYXQgPSBzcGVjLmhlYXRDICogaGVhdE11bHRpcGxpZXI7XG4gICAgaWYgKGhlYXQgPiAwKSB7XG4gICAgICBjb25zdCBjeCA9IGNvbXAuZ3ggKyBzcGVjLndpZHRoIC8gMjtcbiAgICAgIGNvbnN0IGN5ID0gY29tcC5neSArIHNwZWMuaGVpZ2h0IC8gMjtcbiAgICAgIGZvciAoY29uc3QgcmFkIG9mIHJhZGlhdG9ycykge1xuICAgICAgICBjb25zdCByYWRTcGVjID0gQ09NUE9ORU5UX0NBVEFMT0cucmFkaWF0b3I7XG4gICAgICAgIGNvbnN0IHJ4ID0gcmFkLmd4ICsgcmFkU3BlYy53aWR0aCAvIDI7XG4gICAgICAgIGNvbnN0IHJ5ID0gcmFkLmd5ICsgcmFkU3BlYy5oZWlnaHQgLyAyO1xuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChjeCAtIHJ4LCBjeSAtIHJ5KTtcbiAgICAgICAgaWYgKGRpc3QgPD0gKHJhZFNwZWMuY29vbGluZ1JhZGl1cyA/PyAyLjYpKSB7XG4gICAgICAgICAgaGVhdCA9IE1hdGgubWF4KDIsIGhlYXQgLSAocmFkU3BlYy5jb29saW5nQyA/PyAyMikpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIGNvbXAubG9jYWxIZWF0QyA9IE1hdGgucm91bmQoaGVhdCk7XG4gICAgY29tcC5vdmVyaGVhdGVkID0gY29tcC5sb2NhbEhlYXRDID4gbGV2ZWwubWF4SGVhdEM7XG4gICAgaWYgKGNvbXAubG9jYWxIZWF0QyA+IHBlYWtIZWF0QykgcGVha0hlYXRDID0gY29tcC5sb2NhbEhlYXRDO1xuICAgIHRvdGFsSGVhdEMgKz0gY29tcC5sb2NhbEhlYXRDO1xuICB9XG5cbiAgLy8gQm9hcmQgc3BlZWQgaXMgbGltaXRlZCBieSB0aGUgc2xvd2VzdCBzd2l0Y2hpbmcgY29tcG9uZW50IHBsYWNlZCAob3IgZGVmYXVsdCBlcmEgc3BlZWQgaWYgbm9uZSlcbiAgbGV0IGJhc2VTcGVlZCA9IG1pbkFjdGl2ZVN3aXRjaEh6IDwgSW5maW5pdHkgPyBtaW5BY3RpdmVTd2l0Y2hIeiA6IG1heFNwZWVkSHo7XG4gIGlmIChiYXNlU3BlZWQgPT09IDApIHtcbiAgICBiYXNlU3BlZWQgPSBsZXZlbC5lcmEgPT09ICdyZWxheScgPyAxNSA6IGxldmVsLmVyYSA9PT0gJ3R1YmUnID8gMjVfMDAwIDogMTUwXzAwMF8wMDA7XG4gIH1cbiAgY29uc3Qgc3BlZWRIeiA9IE1hdGgucm91bmQoYmFzZVNwZWVkICogKG92ZXJjbG9ja2VkID8gMi4wIDogMS4wKSk7XG5cbiAgY29uc3QgYXJlYU9rID0gYXJlYVVzZWQgPD0gbGV2ZWwubWF4QXJlYTtcbiAgY29uc3QgcG93ZXJPayA9IHBvd2VyVyA8PSBsZXZlbC5tYXhQb3dlclc7XG4gIGNvbnN0IGhlYXRPayA9IHRvdGFsSGVhdEMgPD0gbGV2ZWwubWF4SGVhdEM7XG5cbiAgcmV0dXJuIHtcbiAgICBhcmVhVXNlZCxcbiAgICBwb3dlclcsXG4gICAgcGVha0hlYXRDLFxuICAgIHRvdGFsSGVhdEMsXG4gICAgc3BlZWRIeixcbiAgICBhcmVhT2ssXG4gICAgcG93ZXJPayxcbiAgICBoZWF0T2ssXG4gIH07XG59XG5cbi8qKlxuICogUHJvcGFnYXRlcyBzaWduYWxzICYgZWxlY3RyaWNhbCBub2lzZSB0aHJvdWdoIHRoZSBjaXJjdWl0IGZvciBvbmUgZ2l2ZW4gaW5wdXQgYXNzaWdubWVudC5cbiAqIFByZXNlcnZlcyBmbGlwLWZsb3AgbGF0Y2ggc3RhdGUgYWNyb3NzIHNlcXVlbnRpYWwgcm93cyB3aGVuIHByZXNlcnZlTGF0Y2hlcz10cnVlLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVTaW5nbGVTdGVwKFxuICBjb21wb25lbnRzOiBQbGFjZWRDb21wb25lbnRbXSxcbiAgd2lyZXM6IFdpcmVbXSxcbiAgaW5wdXRPdmVycmlkZXM6IFJlY29yZDxzdHJpbmcsIGJvb2xlYW4+LFxuICBwcmVzZXJ2ZUxhdGNoZXM6IGJvb2xlYW4sXG4pOiB7XG4gIGFjdHVhbE91dHB1dHM6IFJlY29yZDxzdHJpbmcsIGJvb2xlYW4+O1xuICBub2lzZUdsaXRjaDogYm9vbGVhbjtcbn0ge1xuICBjb25zdCBjb21wTWFwID0gbmV3IE1hcDxzdHJpbmcsIFBsYWNlZENvbXBvbmVudD4oKTtcbiAgZm9yIChjb25zdCBjIG9mIGNvbXBvbmVudHMpIHtcbiAgICBjb21wTWFwLnNldChjLmlkLCBjKTtcbiAgICBpZiAoIXByZXNlcnZlTGF0Y2hlcykge1xuICAgICAgYy5sYXRjaFN0YXRlID0gZmFsc2U7XG4gICAgICBjLmxhc3RDbGsgPSBmYWxzZTtcbiAgICB9XG4gICAgYy5pbnB1dFZhbHVlcyA9IHt9O1xuICAgIGMub3V0cHV0VmFsdWVzID0ge307XG4gICAgYy5vdXRwdXROb2lzeSA9IHt9O1xuICAgIGMuYWN0aXZlID0gZmFsc2U7XG4gIH1cblxuICAvLyBTZWVkIGZpeGVkIHNvdXJjZXNcbiAgZm9yIChjb25zdCBjIG9mIGNvbXBvbmVudHMpIHtcbiAgICBpZiAoYy5raW5kID09PSAndmNjJykge1xuICAgICAgYy5vdXRwdXRWYWx1ZXMgPSB7IG91dDogdHJ1ZSB9O1xuICAgICAgYy5vdXRwdXROb2lzeSA9IHsgb3V0OiBmYWxzZSB9O1xuICAgICAgYy5hY3RpdmUgPSB0cnVlO1xuICAgIH0gZWxzZSBpZiAoYy5raW5kID09PSAnaW5wdXQnKSB7XG4gICAgICBjb25zdCB2YWwgPSBCb29sZWFuKGlucHV0T3ZlcnJpZGVzW2MuaWRdKTtcbiAgICAgIGMub3V0cHV0VmFsdWVzID0geyBvdXQ6IHZhbCB9O1xuICAgICAgYy5vdXRwdXROb2lzeSA9IHsgb3V0OiBCb29sZWFuKGMubm9pc3kpIH07XG4gICAgICBjLmFjdGl2ZSA9IHZhbDtcbiAgICB9IGVsc2UgaWYgKGMua2luZCA9PT0gJ2xvZ2ljX2RmZicpIHtcbiAgICAgIGMub3V0cHV0VmFsdWVzID0geyBxOiBCb29sZWFuKGMubGF0Y2hTdGF0ZSkgfTtcbiAgICAgIGMub3V0cHV0Tm9pc3kgPSB7IHE6IGZhbHNlIH07XG4gICAgfVxuICB9XG5cbiAgLy8gSXRlcmF0aXZlIHJlbGF4YXRpb24gKGhhbmRsZXMgYXJiaXRyYXJ5IERBRyBkZXB0aCB1cCB0byAxNiBob3BzIGNsZWFubHkpXG4gIGZvciAobGV0IGl0ZXIgPSAwOyBpdGVyIDwgMTY7IGl0ZXIrKykge1xuICAgIGxldCBjaGFuZ2VkID0gZmFsc2U7XG5cbiAgICAvLyBSZXNldCBhY2N1bXVsYXRlZCBpbnB1dHMgKHdpcmVkLU9SIHNlbWFudGljczogYW55IGVuZXJnaXplZCB3aXJlIGRyaXZlcyBwaW4gSElHSClcbiAgICBjb25zdCBwaW5IaWdoID0gbmV3IE1hcDxzdHJpbmcsIGJvb2xlYW4+KCk7XG4gICAgY29uc3QgcGluTm9pc3kgPSBuZXcgTWFwPHN0cmluZywgYm9vbGVhbj4oKTtcblxuICAgIGZvciAoY29uc3QgdyBvZiB3aXJlcykge1xuICAgICAgY29uc3Qgc3JjID0gY29tcE1hcC5nZXQody5mcm9tQ29tcElkKTtcbiAgICAgIGNvbnN0IHZhbCA9IEJvb2xlYW4oc3JjPy5vdXRwdXRWYWx1ZXM/Llt3LmZyb21QaW5JZF0pO1xuICAgICAgY29uc3Qgbm9pc3kgPSBCb29sZWFuKHNyYz8ub3V0cHV0Tm9pc3k/Llt3LmZyb21QaW5JZF0pO1xuICAgICAgdy5lbmVyZ2l6ZWQgPSB2YWw7XG4gICAgICB3Lm5vaXN5ID0gbm9pc3k7XG5cbiAgICAgIGNvbnN0IGtleSA9IGAke3cudG9Db21wSWR9OiR7dy50b1BpbklkfWA7XG4gICAgICBpZiAodmFsKSBwaW5IaWdoLnNldChrZXksIHRydWUpO1xuICAgICAgaWYgKG5vaXN5KSBwaW5Ob2lzeS5zZXQoa2V5LCB0cnVlKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGMgb2YgY29tcG9uZW50cykge1xuICAgICAgaWYgKGMua2luZCA9PT0gJ3ZjYycgfHwgYy5raW5kID09PSAnaW5wdXQnIHx8IGMua2luZCA9PT0gJ3JhZGlhdG9yJykgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGdldEluID0gKHBpbklkOiBzdHJpbmcpID0+IEJvb2xlYW4ocGluSGlnaC5nZXQoYCR7Yy5pZH06JHtwaW5JZH1gKSk7XG4gICAgICBjb25zdCBnZXROb2lzeSA9IChwaW5JZDogc3RyaW5nKSA9PiBCb29sZWFuKHBpbk5vaXN5LmdldChgJHtjLmlkfToke3BpbklkfWApKTtcblxuICAgICAgY29uc3QgcHJldk91dCA9IEpTT04uc3RyaW5naWZ5KGMub3V0cHV0VmFsdWVzKTtcbiAgICAgIGNvbnN0IHByZXZOb2lzeSA9IEpTT04uc3RyaW5naWZ5KGMub3V0cHV0Tm9pc3kpO1xuXG4gICAgICBzd2l0Y2ggKGMua2luZCkge1xuICAgICAgICBjYXNlICdvdXRwdXQnOiB7XG4gICAgICAgICAgY29uc3QgdmFsID0gZ2V0SW4oJ2luJyk7XG4gICAgICAgICAgY29uc3Qgbm9pc3kgPSBnZXROb2lzeSgnaW4nKTtcbiAgICAgICAgICBjLmlucHV0VmFsdWVzID0geyBpbjogdmFsIH07XG4gICAgICAgICAgYy5vdXRwdXRWYWx1ZXMgPSB7IGluOiB2YWwgfTtcbiAgICAgICAgICBjLm91dHB1dE5vaXN5ID0geyBpbjogbm9pc3kgfTtcbiAgICAgICAgICBjLmFjdGl2ZSA9IHZhbDtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlICdub2lzZV9maWx0ZXInOiB7XG4gICAgICAgICAgY29uc3QgdmFsID0gZ2V0SW4oJ2luJyk7XG4gICAgICAgICAgYy5pbnB1dFZhbHVlcyA9IHsgaW46IHZhbCB9O1xuICAgICAgICAgIGMub3V0cHV0VmFsdWVzID0geyBvdXQ6IHZhbCB9O1xuICAgICAgICAgIGMub3V0cHV0Tm9pc3kgPSB7IG91dDogZmFsc2UgfTsgLy8gU2NydWJzIG5vaXNlIGNvbXBsZXRlbHkhXG4gICAgICAgICAgYy5hY3RpdmUgPSB2YWw7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgY2FzZSAncmVsYXknOiB7XG4gICAgICAgICAgY29uc3QgY29pbCA9IGdldEluKCdjb2lsJyk7XG4gICAgICAgICAgY29uc3Qgc2lnID0gZ2V0SW4oJ2luJyk7XG4gICAgICAgICAgY29uc3Qgb3V0ID0gY29pbCAmJiBzaWc7XG4gICAgICAgICAgY29uc3Qgbm9pc3kgPSBnZXROb2lzeSgnY29pbCcpIHx8IGdldE5vaXN5KCdpbicpO1xuICAgICAgICAgIGMuaW5wdXRWYWx1ZXMgPSB7IGNvaWwsIGluOiBzaWcgfTtcbiAgICAgICAgICBjLm91dHB1dFZhbHVlcyA9IHsgb3V0IH07XG4gICAgICAgICAgYy5vdXRwdXROb2lzeSA9IHsgb3V0OiBub2lzeSB9O1xuICAgICAgICAgIGMuYWN0aXZlID0gb3V0O1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIGNhc2UgJ3JlbGF5X25jJzoge1xuICAgICAgICAgIGNvbnN0IGNvaWwgPSBnZXRJbignY29pbCcpO1xuICAgICAgICAgIGNvbnN0IHNpZyA9IGdldEluKCdpbicpO1xuICAgICAgICAgIGNvbnN0IG91dCA9ICFjb2lsICYmIHNpZztcbiAgICAgICAgICBjb25zdCBub2lzeSA9IGdldE5vaXN5KCdjb2lsJykgfHwgZ2V0Tm9pc3koJ2luJyk7XG4gICAgICAgICAgYy5pbnB1dFZhbHVlcyA9IHsgY29pbCwgaW46IHNpZyB9O1xuICAgICAgICAgIGMub3V0cHV0VmFsdWVzID0geyBvdXQgfTtcbiAgICAgICAgICBjLm91dHB1dE5vaXN5ID0geyBvdXQ6IG5vaXN5IH07XG4gICAgICAgICAgYy5hY3RpdmUgPSBvdXQ7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgY2FzZSAndHViZSc6IHtcbiAgICAgICAgICBjb25zdCBncmlkID0gZ2V0SW4oJ2dyaWQnKTtcbiAgICAgICAgICBjb25zdCBwbGF0ZSA9IGdldEluKCdwbGF0ZScpO1xuICAgICAgICAgIGNvbnN0IG91dCA9IGdyaWQgJiYgcGxhdGU7XG4gICAgICAgICAgY29uc3Qgbm9pc3kgPSBnZXROb2lzeSgnZ3JpZCcpIHx8IGdldE5vaXN5KCdwbGF0ZScpO1xuICAgICAgICAgIGMuaW5wdXRWYWx1ZXMgPSB7IGdyaWQsIHBsYXRlIH07XG4gICAgICAgICAgYy5vdXRwdXRWYWx1ZXMgPSB7IG91dCB9O1xuICAgICAgICAgIGMub3V0cHV0Tm9pc3kgPSB7IG91dDogbm9pc3kgfTtcbiAgICAgICAgICBjLmFjdGl2ZSA9IG91dDtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlICd0dWJlX25jJzoge1xuICAgICAgICAgIGNvbnN0IGdyaWQgPSBnZXRJbignZ3JpZCcpO1xuICAgICAgICAgIGNvbnN0IHBsYXRlID0gZ2V0SW4oJ3BsYXRlJyk7XG4gICAgICAgICAgY29uc3Qgb3V0ID0gIWdyaWQgJiYgcGxhdGU7XG4gICAgICAgICAgY29uc3Qgbm9pc3kgPSBnZXROb2lzeSgnZ3JpZCcpIHx8IGdldE5vaXN5KCdwbGF0ZScpO1xuICAgICAgICAgIGMuaW5wdXRWYWx1ZXMgPSB7IGdyaWQsIHBsYXRlIH07XG4gICAgICAgICAgYy5vdXRwdXRWYWx1ZXMgPSB7IG91dCB9O1xuICAgICAgICAgIGMub3V0cHV0Tm9pc3kgPSB7IG91dDogbm9pc3kgfTtcbiAgICAgICAgICBjLmFjdGl2ZSA9IG91dDtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlICd0cmFuc2lzdG9yJzoge1xuICAgICAgICAgIGNvbnN0IGIgPSBnZXRJbignYicpO1xuICAgICAgICAgIGNvbnN0IGNvbCA9IGdldEluKCdjJyk7XG4gICAgICAgICAgY29uc3QgZSA9IGIgJiYgY29sO1xuICAgICAgICAgIGNvbnN0IG5vaXN5ID0gZ2V0Tm9pc3koJ2InKSB8fCBnZXROb2lzeSgnYycpO1xuICAgICAgICAgIGMuaW5wdXRWYWx1ZXMgPSB7IGIsIGM6IGNvbCB9O1xuICAgICAgICAgIGMub3V0cHV0VmFsdWVzID0geyBlIH07XG4gICAgICAgICAgYy5vdXRwdXROb2lzeSA9IHsgZTogbm9pc3kgfTtcbiAgICAgICAgICBjLmFjdGl2ZSA9IGU7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgY2FzZSAndHJhbnNpc3Rvcl9uYyc6IHtcbiAgICAgICAgICBjb25zdCBiID0gZ2V0SW4oJ2InKTtcbiAgICAgICAgICBjb25zdCBjb2wgPSBnZXRJbignYycpO1xuICAgICAgICAgIGNvbnN0IGUgPSAhYiAmJiBjb2w7XG4gICAgICAgICAgY29uc3Qgbm9pc3kgPSBnZXROb2lzeSgnYicpIHx8IGdldE5vaXN5KCdjJyk7XG4gICAgICAgICAgYy5pbnB1dFZhbHVlcyA9IHsgYiwgYzogY29sIH07XG4gICAgICAgICAgYy5vdXRwdXRWYWx1ZXMgPSB7IGUgfTtcbiAgICAgICAgICBjLm91dHB1dE5vaXN5ID0geyBlOiBub2lzeSB9O1xuICAgICAgICAgIGMuYWN0aXZlID0gZTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlICdsb2dpY19hbmQnOiB7XG4gICAgICAgICAgY29uc3QgYSA9IGdldEluKCdhJyk7XG4gICAgICAgICAgY29uc3QgYiA9IGdldEluKCdiJyk7XG4gICAgICAgICAgY29uc3Qgb3V0ID0gYSAmJiBiO1xuICAgICAgICAgIGNvbnN0IG5vaXN5ID0gZ2V0Tm9pc3koJ2EnKSB8fCBnZXROb2lzeSgnYicpO1xuICAgICAgICAgIGMuaW5wdXRWYWx1ZXMgPSB7IGEsIGIgfTtcbiAgICAgICAgICBjLm91dHB1dFZhbHVlcyA9IHsgb3V0IH07XG4gICAgICAgICAgYy5vdXRwdXROb2lzeSA9IHsgb3V0OiBub2lzeSB9O1xuICAgICAgICAgIGMuYWN0aXZlID0gb3V0O1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIGNhc2UgJ2xvZ2ljX29yJzoge1xuICAgICAgICAgIGNvbnN0IGEgPSBnZXRJbignYScpO1xuICAgICAgICAgIGNvbnN0IGIgPSBnZXRJbignYicpO1xuICAgICAgICAgIGNvbnN0IG91dCA9IGEgfHwgYjtcbiAgICAgICAgICBjb25zdCBub2lzeSA9IGdldE5vaXN5KCdhJykgfHwgZ2V0Tm9pc3koJ2InKTtcbiAgICAgICAgICBjLmlucHV0VmFsdWVzID0geyBhLCBiIH07XG4gICAgICAgICAgYy5vdXRwdXRWYWx1ZXMgPSB7IG91dCB9O1xuICAgICAgICAgIGMub3V0cHV0Tm9pc3kgPSB7IG91dDogbm9pc3kgfTtcbiAgICAgICAgICBjLmFjdGl2ZSA9IG91dDtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlICdsb2dpY19tdXgnOiB7XG4gICAgICAgICAgY29uc3QgZDAgPSBnZXRJbignZDAnKTtcbiAgICAgICAgICBjb25zdCBkMSA9IGdldEluKCdkMScpO1xuICAgICAgICAgIGNvbnN0IHNlbCA9IGdldEluKCdzZWwnKTtcbiAgICAgICAgICBjb25zdCBvdXQgPSBzZWwgPyBkMSA6IGQwO1xuICAgICAgICAgIGNvbnN0IG5vaXN5ID0gZ2V0Tm9pc3koJ3NlbCcpIHx8IChzZWwgPyBnZXROb2lzeSgnZDEnKSA6IGdldE5vaXN5KCdkMCcpKTtcbiAgICAgICAgICBjLmlucHV0VmFsdWVzID0geyBkMCwgZDEsIHNlbCB9O1xuICAgICAgICAgIGMub3V0cHV0VmFsdWVzID0geyBvdXQgfTtcbiAgICAgICAgICBjLm91dHB1dE5vaXN5ID0geyBvdXQ6IG5vaXN5IH07XG4gICAgICAgICAgYy5hY3RpdmUgPSBvdXQ7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgY2FzZSAnbG9naWNfZGZmJzoge1xuICAgICAgICAgIGNvbnN0IGQgPSBnZXRJbignZCcpO1xuICAgICAgICAgIGNvbnN0IGNsayA9IGdldEluKCdjbGsnKTtcbiAgICAgICAgICBjb25zdCBub2lzeSA9IGdldE5vaXN5KCdkJykgfHwgZ2V0Tm9pc3koJ2NsaycpO1xuICAgICAgICAgIGlmIChjbGspIHtcbiAgICAgICAgICAgIGMubGF0Y2hTdGF0ZSA9IGQ7XG4gICAgICAgICAgfVxuICAgICAgICAgIGNvbnN0IHEgPSBCb29sZWFuKGMubGF0Y2hTdGF0ZSk7XG4gICAgICAgICAgYy5pbnB1dFZhbHVlcyA9IHsgZCwgY2xrIH07XG4gICAgICAgICAgYy5vdXRwdXRWYWx1ZXMgPSB7IHEgfTtcbiAgICAgICAgICBjLm91dHB1dE5vaXN5ID0geyBxOiBub2lzeSB9O1xuICAgICAgICAgIGMuYWN0aXZlID0gcTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoSlNPTi5zdHJpbmdpZnkoYy5vdXRwdXRWYWx1ZXMpICE9PSBwcmV2T3V0IHx8IEpTT04uc3RyaW5naWZ5KGMub3V0cHV0Tm9pc3kpICE9PSBwcmV2Tm9pc3kpIHtcbiAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKCFjaGFuZ2VkKSBicmVhaztcbiAgfVxuXG4gIGNvbnN0IGFjdHVhbE91dHB1dHM6IFJlY29yZDxzdHJpbmcsIGJvb2xlYW4+ID0ge307XG4gIGxldCBub2lzZUdsaXRjaCA9IGZhbHNlO1xuICBmb3IgKGNvbnN0IGMgb2YgY29tcG9uZW50cykge1xuICAgIGlmIChjLmtpbmQgPT09ICdvdXRwdXQnKSB7XG4gICAgICBhY3R1YWxPdXRwdXRzW2MuaWRdID0gQm9vbGVhbihjLmlucHV0VmFsdWVzPy5pbik7XG4gICAgICBpZiAoYy5vdXRwdXROb2lzeT8uaW4pIHtcbiAgICAgICAgbm9pc2VHbGl0Y2ggPSB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB7IGFjdHVhbE91dHB1dHMsIG5vaXNlR2xpdGNoIH07XG59XG5cbi8qKlxuICogRXZhbHVhdGVzIHRoZSBlbnRpcmUgVHJ1dGggVGFibGUgZm9yIGEgbGV2ZWwgYW5kIGNvbXB1dGVzIGZ1bGwgU2ltdWxhdGlvbk1ldHJpY3MuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZUZ1bGxUcnV0aFRhYmxlKFxuICBsZXZlbDogTGV2ZWxTcGVjLFxuICBjb21wb25lbnRzOiBQbGFjZWRDb21wb25lbnRbXSxcbiAgd2lyZXM6IFdpcmVbXSxcbiAgb3ZlcmNsb2NrZWQ6IGJvb2xlYW4sXG4pOiB7XG4gIG1ldHJpY3M6IFNpbXVsYXRpb25NZXRyaWNzO1xuICByb3dSZXN1bHRzOiBSb3dFdmFsUmVzdWx0W107XG59IHtcbiAgY29uc3QgYnVkZ2V0cyA9IGV2YWx1YXRlQnVkZ2V0cyhsZXZlbCwgY29tcG9uZW50cywgb3ZlcmNsb2NrZWQpO1xuICBjb25zdCByb3dSZXN1bHRzOiBSb3dFdmFsUmVzdWx0W10gPSBbXTtcbiAgbGV0IHBhc3NlZFJvd3MgPSAwO1xuICBsZXQgYW55Tm9pc2VHbGl0Y2ggPSBmYWxzZTtcblxuICAvLyBSZXNldCBsYXRjaGVzIGF0IHRoZSBzdGFydCBvZiBhIHRydXRoLXRhYmxlIHN3ZWVwXG4gIGZvciAoY29uc3QgYyBvZiBjb21wb25lbnRzKSB7XG4gICAgYy5sYXRjaFN0YXRlID0gZmFsc2U7XG4gICAgYy5sYXN0Q2xrID0gZmFsc2U7XG4gIH1cblxuICBsZXZlbC50cnV0aFRhYmxlLmZvckVhY2goKHJvdywgaWR4KSA9PiB7XG4gICAgY29uc3QgcmVzID0gZXZhbHVhdGVTaW5nbGVTdGVwKGNvbXBvbmVudHMsIHdpcmVzLCByb3cuaW5wdXRzLCB0cnVlKTtcbiAgICBsZXQgbWF0Y2hlcyA9IHRydWU7XG4gICAgZm9yIChjb25zdCBbb3V0SWQsIGV4cFZhbF0gb2YgT2JqZWN0LmVudHJpZXMocm93LmV4cGVjdGVkKSkge1xuICAgICAgaWYgKEJvb2xlYW4ocmVzLmFjdHVhbE91dHB1dHNbb3V0SWRdKSAhPT0gQm9vbGVhbihleHBWYWwpKSB7XG4gICAgICAgIG1hdGNoZXMgPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHJlcy5ub2lzZUdsaXRjaCkge1xuICAgICAgYW55Tm9pc2VHbGl0Y2ggPSB0cnVlO1xuICAgICAgbWF0Y2hlcyA9IGZhbHNlO1xuICAgIH1cbiAgICBpZiAobWF0Y2hlcykgcGFzc2VkUm93cysrO1xuICAgIHJvd1Jlc3VsdHMucHVzaCh7XG4gICAgICByb3dJbmRleDogaWR4LFxuICAgICAgcGFzc2VkOiBtYXRjaGVzLFxuICAgICAgYWN0dWFsT3V0cHV0czogcmVzLmFjdHVhbE91dHB1dHMsXG4gICAgICBub2lzZUdsaXRjaDogcmVzLm5vaXNlR2xpdGNoLFxuICAgIH0pO1xuICB9KTtcblxuICBjb25zdCBvdmVyY2xvY2tPayA9ICFsZXZlbC5yZXF1aXJlT3ZlcmNsb2NrIHx8IG92ZXJjbG9ja2VkO1xuICBjb25zdCBsb2dpY09rID0gcGFzc2VkUm93cyA9PT0gbGV2ZWwudHJ1dGhUYWJsZS5sZW5ndGg7XG4gIGNvbnN0IGFsbFBhc3NlZCA9XG4gICAgbG9naWNPayAmJlxuICAgIGJ1ZGdldHMuYXJlYU9rICYmXG4gICAgYnVkZ2V0cy5wb3dlck9rICYmXG4gICAgYnVkZ2V0cy5oZWF0T2sgJiZcbiAgICAhYW55Tm9pc2VHbGl0Y2ggJiZcbiAgICBvdmVyY2xvY2tPaztcblxuICBsZXQgZmFpbFJlYXNvbjogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGlmICghYWxsUGFzc2VkKSB7XG4gICAgaWYgKGFueU5vaXNlR2xpdGNoKSB7XG4gICAgICBmYWlsUmVhc29uID0gJ0VsZWN0cmljYWwgbm9pc2UgcmVhY2hlZCBhbiBPdXRwdXQhIFBsYWNlIGEgTm9pc2UgRmlsdGVyIG9uIHRoZSBub2lzeSBsaW5lLic7XG4gICAgfSBlbHNlIGlmICghYnVkZ2V0cy5oZWF0T2spIHtcbiAgICAgIGZhaWxSZWFzb24gPSBgVGhlcm1hbCBPdmVybG9hZCAoJHtidWRnZXRzLnRvdGFsSGVhdEN9XHUwMEIwQyA+ICR7bGV2ZWwubWF4SGVhdEN9XHUwMEIwQykhIEFkZCBhIFRoZXJtYWwgUmFkaWF0b3IgbmVhcmJ5LmA7XG4gICAgfSBlbHNlIGlmICghYnVkZ2V0cy5wb3dlck9rKSB7XG4gICAgICBmYWlsUmVhc29uID0gYFBvd2VyIEJ1ZGdldCBFeGNlZWRlZCAoJHtidWRnZXRzLnBvd2VyV31XID4gJHtsZXZlbC5tYXhQb3dlcld9VykhIFJlbW92ZSBleHRyYSBjb21wb25lbnRzLmA7XG4gICAgfSBlbHNlIGlmICghYnVkZ2V0cy5hcmVhT2spIHtcbiAgICAgIGZhaWxSZWFzb24gPSBgQm9hcmQgQXJlYSBFeGNlZWRlZCAoJHtidWRnZXRzLmFyZWFVc2VkfSA+ICR7bGV2ZWwubWF4QXJlYX0gdGlsZXMpISBTaHJpbmsgeW91ciBsYXlvdXQuYDtcbiAgICB9IGVsc2UgaWYgKCFvdmVyY2xvY2tPaykge1xuICAgICAgZmFpbFJlYXNvbiA9ICdUb2dnbGUgT1ZFUkNMT0NLICgyXHUwMEQ3KSBPTiB0byBoaXQgdGhlIHRhcmdldCBtZW1vcnkgY2xvY2sgc3BlZWQhJztcbiAgICB9IGVsc2UgaWYgKCFsb2dpY09rKSB7XG4gICAgICBmYWlsUmVhc29uID0gYFRydXRoIFRhYmxlIG1pc21hdGNoICgke3Bhc3NlZFJvd3N9LyR7bGV2ZWwudHJ1dGhUYWJsZS5sZW5ndGh9IHJvd3MgcGFzc2VkKS4gQ2hlY2sgeW91ciB3aXJpbmchYDtcbiAgICB9XG4gIH1cblxuICBsZXQgc3RhcnMgPSAwO1xuICBpZiAoYWxsUGFzc2VkKSB7XG4gICAgc3RhcnMgPSAxO1xuICAgIGlmIChidWRnZXRzLmFyZWFVc2VkIDw9IGxldmVsLnBhckFyZWEpIHN0YXJzKys7XG4gICAgaWYgKGJ1ZGdldHMudG90YWxIZWF0QyA8PSBNYXRoLnJvdW5kKGxldmVsLm1heEhlYXRDICogMC44NSkgfHwgb3ZlcmNsb2NrZWQpIHN0YXJzKys7XG4gICAgc3RhcnMgPSBNYXRoLm1pbigzLCBzdGFycyk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIG1ldHJpY3M6IHtcbiAgICAgIC4uLmJ1ZGdldHMsXG4gICAgICBzcGVlZEZvcm1hdHRlZDogZm9ybWF0U3BlZWRIeihidWRnZXRzLnNwZWVkSHopLFxuICAgICAgaGFzTm9pc2VHbGl0Y2g6IGFueU5vaXNlR2xpdGNoLFxuICAgICAgb3ZlcmNsb2NrZWQsXG4gICAgICBwYXNzZWRSb3dzLFxuICAgICAgdG90YWxSb3dzOiBsZXZlbC50cnV0aFRhYmxlLmxlbmd0aCxcbiAgICAgIGFsbFBhc3NlZCxcbiAgICAgIHN0YXJzLFxuICAgICAgZmFpbFJlYXNvbixcbiAgICB9LFxuICAgIHJvd1Jlc3VsdHMsXG4gIH07XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBFcmFJZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIFN3aXRjaHlhcmRBdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgYmdtTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdzaWxpY29uX3N3aXRjaHlhcmRfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiAzNSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXRBc3NldHMoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMuYmdtTG9hZGVkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IHRoaXMubWdyLmxvYWQoeyBiZ206ICdhc3NldHMvYXVkaW8vYmdtX3N3aXRjaHlhcmQubXAzJyB9KTtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gcmVzLmxvYWRlZC5pbmNsdWRlcygnYmdtJyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICh0aGlzLmJnbUxvYWRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogOTAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCkge1xuICAgICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICAvKiogU3ludGhlc2l6ZSBlcmEtYXV0aGVudGljIFNGWCBkaXJlY3RseSBvbiBBdWRpb01hbmFnZXIncyBjb250ZXh0IC0+IHNmeEdhaW4gKi9cbiAgcHJpdmF0ZSBnZXRPdXQoKTogeyBjdHg6IEF1ZGlvQ29udGV4dDsgZ2FpbjogR2Fpbk5vZGUgfSB8IG51bGwge1xuICAgIGlmICh0aGlzLm1nci5pc011dGVkKCkpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWdyLmNvbnRleHQ7XG4gICAgY29uc3QgZ2FpbiA9IHRoaXMubWdyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWdhaW4gfHwgY3R4LnN0YXRlICE9PSAncnVubmluZycpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB7IGN0eCwgZ2FpbiB9O1xuICB9XG5cbiAgcGxheVBsYWNlKGVyYTogRXJhSWQpOiB2b2lkIHtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmdldE91dCgpO1xuICAgIGlmICghb3V0KSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGdhaW4gfSA9IG91dDtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBpZiAoZXJhID09PSAncmVsYXknKSB7XG4gICAgICAvLyBIZWF2eSBtZWNoYW5pY2FsIHRodW1wICsgYnJhc3Mgc25hcFxuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGVudiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE2MCwgbm93KTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg1NSwgbm93ICsgMC4wOCk7XG4gICAgICBlbnYuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjMyLCBub3cpO1xuICAgICAgZW52LmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wOSk7XG4gICAgICBvc2MuY29ubmVjdChlbnYpLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuMSk7XG4gICAgfSBlbHNlIGlmIChlcmEgPT09ICd0dWJlJykge1xuICAgICAgLy8gV2FybSBnbGFzcyBzb2NrZXQgY2xpbmtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBlbnYgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDUyMCwgbm93KTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgyODAsIG5vdyArIDAuMDkpO1xuICAgICAgZW52LmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yNCwgbm93KTtcbiAgICAgIGVudi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMTEpO1xuICAgICAgb3NjLmNvbm5lY3QoZW52KS5jb25uZWN0KGdhaW4pO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyAwLjEyKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gQ3Jpc3Agc2lsaWNvbiBtaWNyb2NoaXAgc25hcFxuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGVudiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoODgwLCBub3cpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDEzMjAsIG5vdyArIDAuMDQ1KTtcbiAgICAgIGVudi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMiwgbm93KTtcbiAgICAgIGVudi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDU1KTtcbiAgICAgIG9zYy5jb25uZWN0KGVudikuY29ubmVjdChnYWluKTtcbiAgICAgIG9zYy5zdGFydChub3cpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgMC4wNik7XG4gICAgfVxuICB9XG5cbiAgcGxheVdpcmVTbmFwKCk6IHZvaWQge1xuICAgIGNvbnN0IG91dCA9IHRoaXMuZ2V0T3V0KCk7XG4gICAgaWYgKCFvdXQpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgZ2FpbiB9ID0gb3V0O1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGVudiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNjQwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg5ODAsIG5vdyArIDAuMDUpO1xuICAgIGVudi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMjIsIG5vdyk7XG4gICAgZW52LmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNjUpO1xuICAgIG9zYy5jb25uZWN0KGVudikuY29ubmVjdChnYWluKTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA3KTtcbiAgfVxuXG4gIHBsYXlFcmFzZSgpOiB2b2lkIHtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmdldE91dCgpO1xuICAgIGlmICghb3V0KSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGdhaW4gfSA9IG91dDtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBlbnYgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDI4MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTEwLCBub3cgKyAwLjA3KTtcbiAgICBlbnYuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE0LCBub3cpO1xuICAgIGVudi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDgpO1xuICAgIG9zYy5jb25uZWN0KGVudikuY29ubmVjdChnYWluKTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA5KTtcbiAgfVxuXG4gIHBsYXlTd2l0Y2hUaWNrKGVyYTogRXJhSWQsIG9uOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5nZXRPdXQoKTtcbiAgICBpZiAoIW91dCkgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBnYWluIH0gPSBvdXQ7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgaWYgKGVyYSA9PT0gJ3JlbGF5Jykge1xuICAgICAgLy8gSWNvbmljIG1lY2hhbmljYWwgcmVsYXkgY2xhY2tcbiAgICAgIGNvbnN0IGJ1ZkxlbiA9IE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiAwLjAzNSk7XG4gICAgICBjb25zdCBidWYgPSBjdHguY3JlYXRlQnVmZmVyKDEsIGJ1ZkxlbiwgY3R4LnNhbXBsZVJhdGUpO1xuICAgICAgY29uc3QgZGF0YSA9IGJ1Zi5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYnVmTGVuOyBpKyspIHtcbiAgICAgICAgY29uc3QgZGVjYXkgPSBNYXRoLmV4cCgtaSAvIChidWZMZW4gKiAwLjI1KSk7XG4gICAgICAgIGRhdGFbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGRlY2F5O1xuICAgICAgfVxuICAgICAgY29uc3Qgbm9pc2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBub2lzZS5idWZmZXIgPSBidWY7XG4gICAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBmaWx0ZXIudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gb24gPyAxNjAwIDogMTEwMDtcbiAgICAgIGZpbHRlci5RLnZhbHVlID0gMy4yO1xuICAgICAgY29uc3QgZW52ID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGVudi5nYWluLnNldFZhbHVlQXRUaW1lKDAuNDIsIG5vdyk7XG4gICAgICBlbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA0KTtcbiAgICAgIG5vaXNlLmNvbm5lY3QoZmlsdGVyKS5jb25uZWN0KGVudikuY29ubmVjdChnYWluKTtcbiAgICAgIG5vaXNlLnN0YXJ0KG5vdyk7XG4gICAgfSBlbHNlIGlmIChlcmEgPT09ICd0dWJlJykge1xuICAgICAgLy8gV2FybSBnbGFzcyB0dWJlIGhhcm1vbmljIGh1bSBwdWxzZVxuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGVudiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUob24gPyAzMzAgOiAyNDcsIG5vdyk7XG4gICAgICBlbnYuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE2LCBub3cpO1xuICAgICAgZW52LmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wODUpO1xuICAgICAgb3NjLmNvbm5lY3QoZW52KS5jb25uZWN0KGdhaW4pO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyAwLjA5KTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gVWx0cmEtY3Jpc3Agc2lsaWNvbiBsb2dpYyBjaGlycFxuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGVudiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUob24gPyAxMjQwIDogOTIwLCBub3cpO1xuICAgICAgZW52LmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMywgbm93KTtcbiAgICAgIGVudi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDM1KTtcbiAgICAgIG9zYy5jb25uZWN0KGVudikuY29ubmVjdChnYWluKTtcbiAgICAgIG9zYy5zdGFydChub3cpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgMC4wNCk7XG4gICAgfVxuICB9XG5cbiAgcGxheVJvd1Bhc3MoKTogdm9pZCB7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5nZXRPdXQoKTtcbiAgICBpZiAoIW91dCkgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBnYWluIH0gPSBvdXQ7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZW52ID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDU4Ny4zMywgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDg4MCwgbm93ICsgMC4wNTUpO1xuICAgIGVudi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTgsIG5vdyk7XG4gICAgZW52LmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xNik7XG4gICAgb3NjLmNvbm5lY3QoZW52KS5jb25uZWN0KGdhaW4pO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMTgpO1xuICB9XG5cbiAgcGxheUVycm9yKCk6IHZvaWQge1xuICAgIGNvbnN0IG91dCA9IHRoaXMuZ2V0T3V0KCk7XG4gICAgaWYgKCFvdXQpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgZ2FpbiB9ID0gb3V0O1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGVudiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjEwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMTQ1LCBub3cgKyAwLjE4KTtcbiAgICBlbnYuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE4LCBub3cpO1xuICAgIGVudi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMjIpO1xuICAgIG9zYy5jb25uZWN0KGVudikuY29ubmVjdChnYWluKTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjI0KTtcbiAgfVxuXG4gIHBsYXlWaWN0b3J5KCk6IHZvaWQge1xuICAgIGNvbnN0IG91dCA9IHRoaXMuZ2V0T3V0KCk7XG4gICAgaWYgKCFvdXQpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgZ2FpbiB9ID0gb3V0O1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBub3RlcyA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjVdO1xuICAgIG5vdGVzLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgdCA9IG5vdyArIGlkeCAqIDAuMDg1O1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGVudiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgZW52LmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yMiwgdCk7XG4gICAgICBlbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4zNCk7XG4gICAgICBvc2MuY29ubmVjdChlbnYpLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC4zNik7XG4gICAgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHR5cGUgeyBTYXZlRGF0YSB9IGZyb20gJy4uL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnc2lsaWNvbl9zd2l0Y2h5YXJkX3NhdmVfdjEnO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgdW5sb2NrZWRMZXZlbDogMSxcbiAgbGV2ZWxTdGFyczoge30sXG4gIGxldmVsQmVzdFNjb3JlOiB7fSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxuICB0b3RhbFNjb3JlOiAwLFxufTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8U2F2ZURhdGE+IHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgICByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gICAgfVxuICAgIHJldHVybiB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgdW5sb2NrZWRMZXZlbDpcbiAgICAgICAgdHlwZW9mIHJhdy51bmxvY2tlZExldmVsID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUocmF3LnVubG9ja2VkTGV2ZWwpICYmIHJhdy51bmxvY2tlZExldmVsID49IDFcbiAgICAgICAgICA/IE1hdGgubWluKDgsIE1hdGguZmxvb3IocmF3LnVubG9ja2VkTGV2ZWwpKVxuICAgICAgICAgIDogMSxcbiAgICAgIGxldmVsU3RhcnM6IHJhdy5sZXZlbFN0YXJzICYmIHR5cGVvZiByYXcubGV2ZWxTdGFycyA9PT0gJ29iamVjdCcgPyB7IC4uLnJhdy5sZXZlbFN0YXJzIH0gOiB7fSxcbiAgICAgIGxldmVsQmVzdFNjb3JlOiByYXcubGV2ZWxCZXN0U2NvcmUgJiYgdHlwZW9mIHJhdy5sZXZlbEJlc3RTY29yZSA9PT0gJ29iamVjdCcgPyB7IC4uLnJhdy5sZXZlbEJlc3RTY29yZSB9IDoge30sXG4gICAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkocmF3LnNlZW5Db25jZXB0cykgPyBbLi4ucmF3LnNlZW5Db25jZXB0c10gOiBbXSxcbiAgICAgIHR1dG9yaWFsQ29tcGxldGVkOiBCb29sZWFuKHJhdy50dXRvcmlhbENvbXBsZXRlZCksXG4gICAgICB0b3RhbFNjb3JlOiB0eXBlb2YgcmF3LnRvdGFsU2NvcmUgPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShyYXcudG90YWxTY29yZSkgPyByYXcudG90YWxTY29yZSA6IDAsXG4gICAgfTtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICB9XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBwZXJzaXN0U2F2ZShkYXRhOiBTYXZlRGF0YSk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgZGF0YSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIE5vbi1mYXRhbCBmYWxsYmFja1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhdHRhY2hBdXRvU2F2ZShnZXRTbmFwc2hvdDogKCkgPT4gU2F2ZURhdGEpOiAoKSA9PiB2b2lkIHtcbiAgcmV0dXJuIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gZ2V0U25hcHNob3QoKSwgeyBrZXk6IFNBVkVfS0VZLCBpbnRlcnZhbE1zOiAxNTAwMCB9KTtcbn1cbiIsICJpbXBvcnQgeyBDT01QT05FTlRfQ0FUQUxPRywgQ09OQ0VQVF9QT1BVUFMsIEVSQVMsIFZPQ0FCVUxBUlkgfSBmcm9tICcuLi9kYXRhL2NhdGFsb2cnO1xuaW1wb3J0IHsgTEVWRUxTIH0gZnJvbSAnLi4vZGF0YS9sZXZlbHMnO1xuaW1wb3J0IHR5cGUgeyBTd2l0Y2h5YXJkU2NlbmUgfSBmcm9tICcuLi9zY2VuZXMvU3dpdGNoeWFyZFNjZW5lJztcbmltcG9ydCB0eXBlIHsgU3dpdGNoeWFyZEF1ZGlvIH0gZnJvbSAnLi4vc3lzdGVtcy9hdWRpbyc7XG5pbXBvcnQgeyBwZXJzaXN0U2F2ZSB9IGZyb20gJy4uL3N5c3RlbXMvc3RvcmFnZSc7XG5pbXBvcnQgdHlwZSB7IFJvd0V2YWxSZXN1bHQgfSBmcm9tICcuLi9zeXN0ZW1zL3NpbXVsYXRvcic7XG5pbXBvcnQgdHlwZSB7IENvbXBvbmVudEtpbmQsIExldmVsU3BlYywgU2F2ZURhdGEsIFNpbXVsYXRpb25NZXRyaWNzLCBUb29sTW9kZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHNjZW5lOiBTd2l0Y2h5YXJkU2NlbmU7XG4gIHByaXZhdGUgYXVkaW86IFN3aXRjaHlhcmRBdWRpbztcbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YTtcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGV2ZWxCYWRnZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlcmFCYWRnZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzcGVlZFZhbEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhcmVhTWV0ZXJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcG93ZXJNZXRlckVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBoZWF0TWV0ZXJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb2JqZWN0aXZlVGV4dEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0cnV0aFRhYmxlQm9keUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwYWxldHRlQmFyRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXR1c1RvYXN0RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsQmFubmVyRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsVGl0bGVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxEZXNjRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJ1bkJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc3RlcEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVzZXRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG92ZXJjbG9ja0J0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdHJ1dGhUb2dnbGVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJpZ2h0UGFuZWxFbDogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gTW9kYWxzXG4gIHByaXZhdGUgbW9kYWxCYWNrZHJvcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxCb2R5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEFjdGlvbnM6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgc3RhdHVzVGltZW91dDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBjb25jZXB0UXVldWU6IHN0cmluZ1tdID0gW107XG5cbiAgY29uc3RydWN0b3Ioc2NlbmU6IFN3aXRjaHlhcmRTY2VuZSwgYXVkaW86IFN3aXRjaHlhcmRBdWRpbywgc2F2ZTogU2F2ZURhdGEpIHtcbiAgICB0aGlzLnNjZW5lID0gc2NlbmU7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuc2F2ZSA9IHNhdmU7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMuaHVkUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcm9vdCcpITtcbiAgICB0aGlzLmxldmVsQmFkZ2VFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwtYmFkZ2UnKSE7XG4gICAgdGhpcy5lcmFCYWRnZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1lcmEtYmFkZ2UnKSE7XG4gICAgdGhpcy5zcGVlZFZhbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zcGVlZC12YWwnKSE7XG4gICAgdGhpcy5hcmVhTWV0ZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRlci1hcmVhJykhO1xuICAgIHRoaXMucG93ZXJNZXRlckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldGVyLXBvd2VyJykhO1xuICAgIHRoaXMuaGVhdE1ldGVyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0ZXItaGVhdCcpITtcbiAgICB0aGlzLm9iamVjdGl2ZVRleHRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvYmplY3RpdmUtdGV4dCcpITtcbiAgICB0aGlzLnRydXRoVGFibGVCb2R5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHJ1dGgtdGFibGUtYm9keScpITtcbiAgICB0aGlzLnBhbGV0dGVCYXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYWxldHRlLWJhcicpITtcbiAgICB0aGlzLnN0YXR1c1RvYXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdHVzLXRvYXN0JykhO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1iYW5uZXInKSE7XG4gICAgdGhpcy50dXRvcmlhbFRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtdGl0bGUnKSE7XG4gICAgdGhpcy50dXRvcmlhbERlc2NFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1kZXNjJykhO1xuICAgIHRoaXMucnVuQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ydW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnN0ZXBCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0ZXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnJlc2V0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMub3ZlcmNsb2NrQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1vdmVyY2xvY2snKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLm11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnRydXRoVG9nZ2xlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10cnV0aC10b2dnbGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnJpZ2h0UGFuZWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyaWdodC1wYW5lbCcpITtcblxuICAgIHRoaXMubW9kYWxCYWNrZHJvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1iYWNrZHJvcCcpITtcbiAgICB0aGlzLm1vZGFsVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtdGl0bGUnKSE7XG4gICAgdGhpcy5tb2RhbEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJhZGdlJykhO1xuICAgIHRoaXMubW9kYWxCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJvZHknKSE7XG4gICAgdGhpcy5tb2RhbEFjdGlvbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtYWN0aW9ucycpITtcblxuICAgIHRoaXMuYmluZENvbnRyb2xzKCk7XG4gICAgdGhpcy5iaW5kU2NlbmVFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQ29udHJvbHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LWdhbWUnKTtcbiAgICBzdGFydEJ0bj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpKTtcblxuICAgIHRoaXMucnVuQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2NlbmUuc2ltUnVubmluZykge1xuICAgICAgICB0aGlzLnNjZW5lLnN0b3BTaW11bGF0aW9uKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNjZW5lLnN0YXJ0VHJ1dGhUYWJsZVJ1bigpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5zdGVwQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zY2VuZS5zdGVwVHJ1dGhUYWJsZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZXNldEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2NlbmUucmVzZXRCb2FyZCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5vdmVyY2xvY2tCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNjZW5lLnNldE92ZXJjbG9jayghdGhpcy5zY2VuZS5vdmVyY2xvY2tlZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxldmVscycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMub3BlbkxldmVsU2VsZWN0b3IoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeSgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXRvcmlhbC1za2lwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5zYXZlLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgIHZvaWQgcGVyc2lzdFNhdmUodGhpcy5zYXZlKTtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMudHJ1dGhUb2dnbGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnJpZ2h0UGFuZWxFbC5jbGFzc0xpc3QudG9nZ2xlKCdkcmF3ZXItb3BlbicpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgaWYgKCF0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc2NlbmUuc2V0VG9vbCgnd2lyZScpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAndycgfHwgZS5rZXkgPT09ICdXJykge1xuICAgICAgICB0aGlzLnNjZW5lLnNldFRvb2woJ3dpcmUnKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdlJyB8fCBlLmtleSA9PT0gJ0UnIHx8IGUua2V5ID09PSAnQmFja3NwYWNlJykge1xuICAgICAgICB0aGlzLnNjZW5lLnNldFRvb2woJ2VyYXNlJyk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnICcgJiYgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBpZiAodGhpcy5zY2VuZS5zaW1SdW5uaW5nKSB0aGlzLnNjZW5lLnN0b3BTaW11bGF0aW9uKCk7XG4gICAgICAgIGVsc2UgdGhpcy5zY2VuZS5zdGFydFRydXRoVGFibGVSdW4oKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFNjZW5lRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmUuYnVzLm9uKCdsZXZlbExvYWRlZCcsIChsZXZlbDogTGV2ZWxTcGVjKSA9PiB7XG4gICAgICB0aGlzLnJlbmRlclBhbGV0dGUobGV2ZWwpO1xuICAgICAgdGhpcy5yZW5kZXJIdWQoKTtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMucXVldWVVbnNlZW5Db25jZXB0cyhsZXZlbCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLnNjZW5lLmJ1cy5vbignc3RhdGVDaGFuZ2VkJywgKCkgPT4ge1xuICAgICAgdGhpcy5yZW5kZXJIdWQoKTtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2NlbmUuYnVzLm9uKCd0dXRvcmlhbFByb2dyZXNzJywgKCkgPT4ge1xuICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zY2VuZS5idXMub24oJ3N0YXR1c01lc3NhZ2UnLCAobXNnOiBzdHJpbmcsIHRvbmU6ICdpbmZvJyB8ICd3YXJuJyB8ICdvaycpID0+IHtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KG1zZywgdG9uZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNjZW5lLmJ1cy5vbigndGVzdEZpbmlzaGVkJywgKG1ldHJpY3M6IFNpbXVsYXRpb25NZXRyaWNzLCBfcm93czogUm93RXZhbFJlc3VsdFtdKSA9PiB7XG4gICAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICAgICAgaWYgKG1ldHJpY3MuYWxsUGFzc2VkKSB7XG4gICAgICAgIHRoaXMucmVjb3JkTGV2ZWxWaWN0b3J5KG1ldHJpY3MpO1xuICAgICAgICB0aGlzLm9wZW5WaWN0b3J5TW9kYWwobWV0cmljcyk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFJvb3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zY2VuZS5zZXRUaXRsZURlbW9Nb2RlKGZhbHNlKTtcbiAgICBjb25zdCBzdGFydEx2bCA9IE1hdGgubWluKHRoaXMuc2F2ZS51bmxvY2tlZExldmVsLCAxKTtcbiAgICB0aGlzLnNjZW5lLmxvYWRMZXZlbChzdGFydEx2bCwgIXRoaXMuc2F2ZS50dXRvcmlhbENvbXBsZXRlZCAmJiBzdGFydEx2bCA9PT0gMSk7XG4gIH1cblxuICBwdWJsaWMgZGlzbWlzc01vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlTGFiZWwoKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcgT0ZGJyA6ICdcdUQ4M0RcdUREMEEgU0ZYJztcbiAgICB0aGlzLm11dGVCdG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcobXV0ZWQpKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1RvYXN0KG1zZzogc3RyaW5nLCB0b25lOiAnaW5mbycgfCAnd2FybicgfCAnb2snKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0dXNUb2FzdEVsLnRleHRDb250ZW50ID0gbXNnO1xuICAgIHRoaXMuc3RhdHVzVG9hc3RFbC5jbGFzc05hbWUgPSBgc3RhdHVzLXRvYXN0IHZpc2libGUgdG9uZS0ke3RvbmV9YDtcbiAgICBpZiAodGhpcy5zdGF0dXNUaW1lb3V0ICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuc3RhdHVzVGltZW91dCk7XG4gICAgfVxuICAgIHRoaXMuc3RhdHVzVGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuc3RhdHVzVG9hc3RFbC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgfSwgMzIwMCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBhbGV0dGUobGV2ZWw6IExldmVsU3BlYyk6IHZvaWQge1xuICAgIHRoaXMucGFsZXR0ZUJhckVsLmlubmVySFRNTCA9ICcnO1xuXG4gICAgY29uc3QgbWFrZVRvb2xCdG4gPSAobW9kZTogVG9vbE1vZGUsIGxhYmVsOiBzdHJpbmcsIHN1Yjogc3RyaW5nLCBpY29uSHRtbDogc3RyaW5nLCB2b2NhYktleT86IHN0cmluZykgPT4ge1xuICAgICAgY29uc3Qgd3JhcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgd3JhcC5jbGFzc05hbWUgPSAncGFsZXR0ZS1pdGVtJztcbiAgICAgIHdyYXAuZGF0YXNldC50b29sID0gbW9kZTtcblxuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdwYWxldHRlLWJ0bic7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3BhbiBjbGFzcz1cInBhbC1pY29uXCI+JHtpY29uSHRtbH08L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwicGFsLXRleHRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInBhbC1uYW1lXCI+JHtsYWJlbH08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYWwtc3ViXCI+JHtzdWJ9PC9zcGFuPlxuICAgICAgICA8L3NwYW4+XG4gICAgICBgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc2NlbmUuc2V0VG9vbChtb2RlKTtcbiAgICAgIH0pO1xuICAgICAgd3JhcC5hcHBlbmRDaGlsZChidG4pO1xuXG4gICAgICBpZiAodm9jYWJLZXkpIHtcbiAgICAgICAgY29uc3QgaW5mb0J0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBpbmZvQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgaW5mb0J0bi5jbGFzc05hbWUgPSAncGFsLWluZm8tYnRuJztcbiAgICAgICAgaW5mb0J0bi50aXRsZSA9IGBMZWFybiBhYm91dCAke2xhYmVsfWA7XG4gICAgICAgIGluZm9CdG4udGV4dENvbnRlbnQgPSAnPyc7XG4gICAgICAgIGluZm9CdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZXYpID0+IHtcbiAgICAgICAgICBldi5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgICB0aGlzLm9wZW5Wb2NhYkNhcmQodm9jYWJLZXkpO1xuICAgICAgICB9KTtcbiAgICAgICAgd3JhcC5hcHBlbmRDaGlsZChpbmZvQnRuKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5wYWxldHRlQmFyRWwuYXBwZW5kQ2hpbGQod3JhcCk7XG4gICAgfTtcblxuICAgIG1ha2VUb29sQnRuKCd3aXJlJywgJ1dpcmUnLCAnQ2xpY2sgcGlucycsICc8c3BhbiBjbGFzcz1cImdseXBoLXdpcmVcIj5cdTI2QTE8L3NwYW4+Jyk7XG4gICAgbWFrZVRvb2xCdG4oJ2VyYXNlJywgJ1JlbW92ZScsICdSaWdodC1jbGljaycsICc8c3BhbiBjbGFzcz1cImdseXBoLWVyYXNlXCI+XHUyNzE1PC9zcGFuPicpO1xuXG4gICAgZm9yIChjb25zdCBraW5kIG9mIGxldmVsLmFsbG93ZWRDb21wb25lbnRzKSB7XG4gICAgICBjb25zdCBzcGVjID0gQ09NUE9ORU5UX0NBVEFMT0dba2luZF07XG4gICAgICBjb25zdCBzaXplU3RyID0gYCR7c3BlYy53aWR0aH1cdTAwRDcke3NwZWMuaGVpZ2h0fWA7XG4gICAgICBjb25zdCBzdGF0U3RyID1cbiAgICAgICAgc3BlYy5jb29saW5nQ1xuICAgICAgICAgID8gYC0ke3NwZWMuY29vbGluZ0N9XHUwMEIwQ2BcbiAgICAgICAgICA6IGAke3NpemVTdHJ9IFx1MjAyMiAke3NwZWMucG93ZXJXfVcgXHUyMDIyICR7c3BlYy5oZWF0Q31cdTAwQjBDYDtcbiAgICAgIGNvbnN0IGltZ0h0bWwgPSBgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy8ke3NwZWMuc3ByaXRlS2V5fS5wbmdcIiBhbHQ9XCIke3NwZWMuc2hvcnROYW1lfVwiIC8+YDtcbiAgICAgIG1ha2VUb29sQnRuKGtpbmQsIHNwZWMuc2hvcnROYW1lLCBzdGF0U3RyLCBpbWdIdG1sLCBzcGVjLnZvY2FiS2V5KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBsZXZlbCA9IHRoaXMuc2NlbmUuY3VycmVudExldmVsO1xuICAgIGNvbnN0IGVyYSA9IEVSQVNbbGV2ZWwuZXJhXTtcbiAgICBjb25zdCBtID0gdGhpcy5zY2VuZS5sYXN0TWV0cmljcztcbiAgICBpZiAoIW0pIHJldHVybjtcblxuICAgIHRoaXMubGV2ZWxCYWRnZUVsLnRleHRDb250ZW50ID0gYEwke2xldmVsLmlkfTogJHtsZXZlbC50aXRsZX1gO1xuICAgIHRoaXMuZXJhQmFkZ2VFbC50ZXh0Q29udGVudCA9IGVyYS5zaG9ydE5hbWU7XG4gICAgdGhpcy5lcmFCYWRnZUVsLnN0eWxlLmJvcmRlckNvbG9yID0gZXJhLmFjY2VudEhleDtcbiAgICB0aGlzLmVyYUJhZGdlRWwuc3R5bGUuY29sb3IgPSBlcmEuYWNjZW50SGV4O1xuXG4gICAgdGhpcy5zcGVlZFZhbEVsLnRleHRDb250ZW50ID0gbS5zcGVlZEZvcm1hdHRlZDtcblxuICAgIHRoaXMuYXJlYU1ldGVyRWwuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwibS1sYmxcIj5BUkVBPC9zcGFuPjxzcGFuIGNsYXNzPVwibS12YWxcIj4ke20uYXJlYVVzZWR9LyR7bGV2ZWwubWF4QXJlYX08L3NwYW4+YDtcbiAgICB0aGlzLmFyZWFNZXRlckVsLmNsYXNzTGlzdC50b2dnbGUoJ292ZXInLCAhbS5hcmVhT2spO1xuXG4gICAgdGhpcy5wb3dlck1ldGVyRWwuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwibS1sYmxcIj5QT1dFUjwvc3Bhbj48c3BhbiBjbGFzcz1cIm0tdmFsXCI+JHttLnBvd2VyV30vJHtsZXZlbC5tYXhQb3dlcld9Vzwvc3Bhbj5gO1xuICAgIHRoaXMucG93ZXJNZXRlckVsLmNsYXNzTGlzdC50b2dnbGUoJ292ZXInLCAhbS5wb3dlck9rKTtcblxuICAgIHRoaXMuaGVhdE1ldGVyRWwuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwibS1sYmxcIj5IRUFUPC9zcGFuPjxzcGFuIGNsYXNzPVwibS12YWxcIj4ke20udG90YWxIZWF0Q30vJHtsZXZlbC5tYXhIZWF0Q31cdTAwQjBDPC9zcGFuPmA7XG4gICAgdGhpcy5oZWF0TWV0ZXJFbC5jbGFzc0xpc3QudG9nZ2xlKCdvdmVyJywgIW0uaGVhdE9rKTtcblxuICAgIHRoaXMub2JqZWN0aXZlVGV4dEVsLnRleHRDb250ZW50ID0gbGV2ZWwub2JqZWN0aXZlO1xuXG4gICAgLy8gT3ZlcmNsb2NrIGJ1dHRvbiB2aXNpYmlsaXR5XG4gICAgaWYgKGxldmVsLmFsbG93T3ZlcmNsb2NrKSB7XG4gICAgICB0aGlzLm92ZXJjbG9ja0J0bi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMub3ZlcmNsb2NrQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMuc2NlbmUub3ZlcmNsb2NrZWQpO1xuICAgICAgdGhpcy5vdmVyY2xvY2tCdG4udGV4dENvbnRlbnQgPSB0aGlzLnNjZW5lLm92ZXJjbG9ja2VkID8gJ1x1MjZBMSBPQyAyXHUwMEQ3IE9OJyA6ICdcdTI2QTEgT0MgMVx1MDBENyc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMub3ZlcmNsb2NrQnRuLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIFJ1biBidXR0b24gc3RhdGVcbiAgICB0aGlzLnJ1bkJ0bi50ZXh0Q29udGVudCA9IHRoaXMuc2NlbmUuc2ltUnVubmluZyA/ICdcdTI1QTAgU1RPUCcgOiAnXHUyNUI2IFJVTiBURVNUJztcbiAgICB0aGlzLnJ1bkJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdydW5uaW5nJywgdGhpcy5zY2VuZS5zaW1SdW5uaW5nKTtcblxuICAgIC8vIEhpZ2hsaWdodCBhY3RpdmUgdG9vbCBpbiBwYWxldHRlXG4gICAgY29uc3QgaXRlbXMgPSB0aGlzLnBhbGV0dGVCYXJFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLnBhbGV0dGUtaXRlbScpO1xuICAgIGl0ZW1zLmZvckVhY2goKGVsKSA9PiB7XG4gICAgICBjb25zdCB0b29sID0gZWwuZGF0YXNldC50b29sIGFzIFRvb2xNb2RlO1xuICAgICAgZWwuY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCB0b29sID09PSB0aGlzLnNjZW5lLnRvb2xNb2RlKTtcbiAgICB9KTtcblxuICAgIC8vIFJlbmRlciBUcnV0aCBUYWJsZSByb3dzXG4gICAgdGhpcy5yZW5kZXJUcnV0aFRhYmxlKGxldmVsKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHJ1dGhUYWJsZShsZXZlbDogTGV2ZWxTcGVjKTogdm9pZCB7XG4gICAgY29uc3QgaW5wdXRUZXJtcyA9IGxldmVsLmZpeGVkVGVybWluYWxzLmZpbHRlcigodCkgPT4gdC5raW5kID09PSAnaW5wdXQnKTtcbiAgICBjb25zdCBvdXRwdXRUZXJtcyA9IGxldmVsLmZpeGVkVGVybWluYWxzLmZpbHRlcigodCkgPT4gdC5raW5kID09PSAnb3V0cHV0Jyk7XG5cbiAgICBsZXQgaHRtbCA9ICc8dGhlYWQ+PHRyPic7XG4gICAgZm9yIChjb25zdCBpbnAgb2YgaW5wdXRUZXJtcykge1xuICAgICAgaHRtbCArPSBgPHRoPiR7aW5wLmxhYmVsLnJlcGxhY2UoJyBcdTI2QTEnLCAnJyl9PC90aD5gO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IG91dCBvZiBvdXRwdXRUZXJtcykge1xuICAgICAgaHRtbCArPSBgPHRoPiR7b3V0LmxhYmVsfTwvdGg+YDtcbiAgICB9XG4gICAgaHRtbCArPSAnPHRoPk9LPC90aD48L3RyPjwvdGhlYWQ+PHRib2R5Pic7XG5cbiAgICBsZXZlbC50cnV0aFRhYmxlLmZvckVhY2goKHJvdywgaWR4KSA9PiB7XG4gICAgICBjb25zdCByZXMgPSB0aGlzLnNjZW5lLmxhc3RSb3dSZXN1bHRzW2lkeF07XG4gICAgICBjb25zdCBhY3RpdmVDbGFzcyA9IHRoaXMuc2NlbmUuc2ltUm93SW5kZXggPT09IGlkeCA/ICdyb3ctYWN0aXZlJyA6ICcnO1xuICAgICAgY29uc3QgcGFzc0NsYXNzID0gcmVzID8gKHJlcy5wYXNzZWQgPyAncm93LXBhc3MnIDogJ3Jvdy1mYWlsJykgOiAnJztcbiAgICAgIGh0bWwgKz0gYDx0ciBjbGFzcz1cIiR7YWN0aXZlQ2xhc3N9ICR7cGFzc0NsYXNzfVwiPmA7XG4gICAgICBmb3IgKGNvbnN0IGlucCBvZiBpbnB1dFRlcm1zKSB7XG4gICAgICAgIGNvbnN0IHYgPSByb3cuaW5wdXRzW2lucC5pZF0gPyAnMScgOiAnMCc7XG4gICAgICAgIGh0bWwgKz0gYDx0ZCBjbGFzcz1cImJpdC0ke3Z9XCI+JHt2fTwvdGQ+YDtcbiAgICAgIH1cbiAgICAgIGZvciAoY29uc3Qgb3V0IG9mIG91dHB1dFRlcm1zKSB7XG4gICAgICAgIGNvbnN0IGV4cCA9IHJvdy5leHBlY3RlZFtvdXQuaWRdID8gJzEnIDogJzAnO1xuICAgICAgICBodG1sICs9IGA8dGQgY2xhc3M9XCJiaXQtJHtleHB9XCI+JHtleHB9PC90ZD5gO1xuICAgICAgfVxuICAgICAgY29uc3Qgc3RhdHVzR2x5cGggPSByZXMgPyAocmVzLm5vaXNlR2xpdGNoID8gJ1x1MjZBMScgOiByZXMucGFzc2VkID8gJ1x1MjcxMycgOiAnXHUyNzE3JykgOiAnXHUyMDIyJztcbiAgICAgIGh0bWwgKz0gYDx0ZCBjbGFzcz1cInN0YXR1cy1jZWxsXCI+JHtzdGF0dXNHbHlwaH08L3RkPjwvdHI+YDtcbiAgICB9KTtcblxuICAgIGh0bWwgKz0gJzwvdGJvZHk+JztcbiAgICB0aGlzLnRydXRoVGFibGVCb2R5RWwuaW5uZXJIVE1MID0gaHRtbDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcHMgPSB0aGlzLnNjZW5lLmN1cnJlbnRMZXZlbC50dXRvcmlhbFN0ZXBzO1xuICAgIGlmICghdGhpcy5zY2VuZS50dXRvcmlhbEFjdGl2ZSB8fCAhc3RlcHMgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lckVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jbGVhclRvb2xIaWdobGlnaHRzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc3RlcCA9IHN0ZXBzW3RoaXMuc2NlbmUudHV0b3JpYWxTdGVwSW5kZXhdO1xuICAgIGlmICghc3RlcCkge1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lckVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jbGVhclRvb2xIaWdobGlnaHRzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy50dXRvcmlhbEJhbm5lckVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMudHV0b3JpYWxUaXRsZUVsLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICB0aGlzLnR1dG9yaWFsRGVzY0VsLnRleHRDb250ZW50ID0gc3RlcC5pbnN0cnVjdGlvbjtcblxuICAgIHRoaXMuY2xlYXJUb29sSGlnaGxpZ2h0cygpO1xuICAgIGlmIChzdGVwLmhpZ2hsaWdodFRvb2wgPT09ICdydW4nKSB7XG4gICAgICB0aGlzLnJ1bkJ0bi5jbGFzc0xpc3QuYWRkKCd0dXRvcmlhbC1wdWxzZScpO1xuICAgIH0gZWxzZSBpZiAoc3RlcC5oaWdobGlnaHRUb29sKSB7XG4gICAgICBjb25zdCBlbCA9IHRoaXMucGFsZXR0ZUJhckVsLnF1ZXJ5U2VsZWN0b3IoYC5wYWxldHRlLWl0ZW1bZGF0YS10b29sPVwiJHtzdGVwLmhpZ2hsaWdodFRvb2x9XCJdYCk7XG4gICAgICBlbD8uY2xhc3NMaXN0LmFkZCgndHV0b3JpYWwtcHVsc2UnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNsZWFyVG9vbEhpZ2hsaWdodHMoKTogdm9pZCB7XG4gICAgdGhpcy5ydW5CdG4uY2xhc3NMaXN0LnJlbW92ZSgndHV0b3JpYWwtcHVsc2UnKTtcbiAgICB0aGlzLnBhbGV0dGVCYXJFbC5xdWVyeVNlbGVjdG9yQWxsKCcudHV0b3JpYWwtcHVsc2UnKS5mb3JFYWNoKChlbCkgPT4gZWwuY2xhc3NMaXN0LnJlbW92ZSgndHV0b3JpYWwtcHVsc2UnKSk7XG4gIH1cblxuICBwcml2YXRlIHF1ZXVlVW5zZWVuQ29uY2VwdHMobGV2ZWw6IExldmVsU3BlYyk6IHZvaWQge1xuICAgIGNvbnN0IHVuc2VlbiA9IGxldmVsLmNvbmNlcHRJZHMuZmlsdGVyKChpZCkgPT4gIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoaWQpKTtcbiAgICBpZiAodW5zZWVuLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIHRoaXMuY29uY2VwdFF1ZXVlLnB1c2goLi4udW5zZWVuKTtcbiAgICBpZiAodGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgIHRoaXMuc2hvd05leHRRdWV1ZWRDb25jZXB0KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzaG93TmV4dFF1ZXVlZENvbmNlcHQoKTogdm9pZCB7XG4gICAgY29uc3QgbmV4dElkID0gdGhpcy5jb25jZXB0UXVldWUuc2hpZnQoKTtcbiAgICBpZiAoIW5leHRJZCkgcmV0dXJuO1xuICAgIGNvbnN0IHBvcHVwID0gQ09OQ0VQVF9QT1BVUFNbbmV4dElkXTtcbiAgICBpZiAoIXBvcHVwKSByZXR1cm47XG5cbiAgICBpZiAoIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMobmV4dElkKSkge1xuICAgICAgdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5wdXNoKG5leHRJZCk7XG4gICAgICB2b2lkIHBlcnNpc3RTYXZlKHRoaXMuc2F2ZSk7XG4gICAgfVxuXG4gICAgdGhpcy5tb2RhbEJhZGdlLnRleHRDb250ZW50ID0gcG9wdXAuYmFkZ2U7XG4gICAgdGhpcy5tb2RhbFRpdGxlLnRleHRDb250ZW50ID0gcG9wdXAudGl0bGU7XG5cbiAgICBjb25zdCB0ZXJtc0h0bWwgPSBwb3B1cC5rZXlUZXJtc1xuICAgICAgLm1hcCgoaykgPT4ge1xuICAgICAgICBjb25zdCB2ID0gVk9DQUJVTEFSWS5maW5kKChlKSA9PiBlLmtleSA9PT0gayk7XG4gICAgICAgIHJldHVybiB2XG4gICAgICAgICAgPyBgPGRpdiBjbGFzcz1cImNvbmNlcHQtdGVybVwiPjxzdHJvbmc+JHt2LnRlcm19Ojwvc3Ryb25nPiAke3Yuc2ltcGxlRGVmfTwvZGl2PmBcbiAgICAgICAgICA6ICcnO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMubW9kYWxCb2R5LmlubmVySFRNTCA9IGBcbiAgICAgIDxwIGNsYXNzPVwibW9kYWwtbGVhZFwiPiR7cG9wdXAuYm9keX08L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwicmVhbC13b3JsZC1ib3hcIj4ke3BvcHVwLnJlYWxXb3JsZH08L2Rpdj5cbiAgICAgICR7dGVybXNIdG1sID8gYDxkaXYgY2xhc3M9XCJjb25jZXB0LXRlcm1zLXdyYXBcIj4ke3Rlcm1zSHRtbH08L2Rpdj5gIDogJyd9XG4gICAgYDtcblxuICAgIHRoaXMubW9kYWxBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IG9rQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgb2tCdG4udHlwZSA9ICdidXR0b24nO1xuICAgIG9rQnRuLmNsYXNzTmFtZSA9ICdidG4tcHJpbWFyeSc7XG4gICAgb2tCdG4udGV4dENvbnRlbnQgPSAnR290IEl0IFx1MjAxNCBMZXRcXCdzIEJ1aWxkISc7XG4gICAgb2tCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuc2hvd05leHRRdWV1ZWRDb25jZXB0KCk7XG4gICAgfSk7XG4gICAgdGhpcy5tb2RhbEFjdGlvbnMuYXBwZW5kQ2hpbGQob2tCdG4pO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlblZvY2FiQ2FyZCh2b2NhYktleTogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgZW50cnkgPSBWT0NBQlVMQVJZLmZpbmQoKHYpID0+IHYua2V5ID09PSB2b2NhYktleSk7XG4gICAgaWYgKCFlbnRyeSkgcmV0dXJuO1xuXG4gICAgdGhpcy5tb2RhbEJhZGdlLnRleHRDb250ZW50ID0gYEdMT1NTQVJZIFx1MjAyMiAke2VudHJ5LmVyYX1gO1xuICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9IGVudHJ5LnRlcm07XG4gICAgdGhpcy5tb2RhbEJvZHkuaW5uZXJIVE1MID0gYFxuICAgICAgPHAgY2xhc3M9XCJtb2RhbC1sZWFkXCI+JHtlbnRyeS5zaW1wbGVEZWZ9PC9wPlxuICAgICAgPGRpdiBjbGFzcz1cInJlYWwtd29ybGQtYm94XCI+PHN0cm9uZz5FdmVyeWRheSBFeGFtcGxlOjwvc3Ryb25nPiAke2VudHJ5LmV4YW1wbGV9PC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLm1vZGFsQWN0aW9ucy5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCBjbG9zZUJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIGNsb3NlQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICBjbG9zZUJ0bi5jbGFzc05hbWUgPSAnYnRuLXByaW1hcnknO1xuICAgIGNsb3NlQnRuLnRleHRDb250ZW50ID0gJ0Nsb3NlJztcbiAgICBjbG9zZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2xvc2VNb2RhbCgpKTtcbiAgICB0aGlzLm1vZGFsQWN0aW9ucy5hcHBlbmRDaGlsZChjbG9zZUJ0bik7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbEJhZGdlLnRleHRDb250ZW50ID0gJ0tcdTIwMTMxMiBIQVJEV0FSRSBHTE9TU0FSWSc7XG4gICAgdGhpcy5tb2RhbFRpdGxlLnRleHRDb250ZW50ID0gJ0NpcmN1aXQgJiBDb21wdXRlciBWb2NhYnVsYXJ5JztcblxuICAgIGNvbnN0IGNhcmRzID0gVk9DQUJVTEFSWS5tYXAoXG4gICAgICAodikgPT4gYFxuICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWNhcmRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWhlYWRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke3YudGVybX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJnbG9zc2FyeS1lcmFcIj4ke3YuZXJhfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwiZ2xvc3NhcnktZGVmXCI+JHt2LnNpbXBsZURlZn08L3A+XG4gICAgICAgIDxwIGNsYXNzPVwiZ2xvc3NhcnktZXhcIj48ZW0+RXhhbXBsZTo8L2VtPiAke3YuZXhhbXBsZX08L3A+XG4gICAgICA8L2Rpdj5cbiAgICBgLFxuICAgICkuam9pbignJyk7XG5cbiAgICB0aGlzLm1vZGFsQm9keS5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWdyaWRcIj4ke2NhcmRzfTwvZGl2PmA7XG4gICAgdGhpcy5tb2RhbEFjdGlvbnMuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3QgY2xvc2VCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBjbG9zZUJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgY2xvc2VCdG4uY2xhc3NOYW1lID0gJ2J0bi1wcmltYXJ5JztcbiAgICBjbG9zZUJ0bi50ZXh0Q29udGVudCA9ICdCYWNrIHRvIEJvYXJkJztcbiAgICBjbG9zZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2xvc2VNb2RhbCgpKTtcbiAgICB0aGlzLm1vZGFsQWN0aW9ucy5hcHBlbmRDaGlsZChjbG9zZUJ0bik7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuTGV2ZWxTZWxlY3RvcigpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsQmFkZ2UudGV4dENvbnRlbnQgPSAnSEFSRFdBUkUgRVZPTFVUSU9OIENBTVBBSUdOJztcbiAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSAnU2VsZWN0IFN3aXRjaHlhcmQgTGV2ZWwnO1xuXG4gICAgY29uc3QgbGlzdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGxpc3QuY2xhc3NOYW1lID0gJ2xldmVsLWdyaWQnO1xuXG4gICAgZm9yIChjb25zdCBsdmwgb2YgTEVWRUxTKSB7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IGx2bC5pZCA8PSB0aGlzLnNhdmUudW5sb2NrZWRMZXZlbDtcbiAgICAgIGNvbnN0IHN0YXJzID0gdGhpcy5zYXZlLmxldmVsU3RhcnNbbHZsLmlkXSA/PyAwO1xuICAgICAgY29uc3QgZXJhID0gRVJBU1tsdmwuZXJhXTtcblxuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgY2FyZC50eXBlID0gJ2J1dHRvbic7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9IGBsZXZlbC1jYXJkICR7bHZsLmlkID09PSB0aGlzLnNjZW5lLmN1cnJlbnRMZXZlbC5pZCA/ICdjdXJyZW50JyA6ICcnfSAke3VubG9ja2VkID8gJycgOiAnbG9ja2VkJ31gO1xuICAgICAgY2FyZC5kaXNhYmxlZCA9ICF1bmxvY2tlZDtcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibGMtdG9wXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJsYy1udW1cIj5MJHtsdmwuaWR9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwibGMtZXJhXCIgc3R5bGU9XCJjb2xvcjoke2VyYS5hY2NlbnRIZXh9XCI+JHtlcmEuc2hvcnROYW1lfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJsYy10aXRsZVwiPiR7bHZsLnRpdGxlfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibGMtc3RhcnNcIj4ke3VubG9ja2VkID8gJ1x1MjYwNScucmVwZWF0KHN0YXJzKSArICdcdTI2MDYnLnJlcGVhdCgzIC0gc3RhcnMpIDogJ1x1RDgzRFx1REQxMiBMb2NrZWQnfTwvZGl2PlxuICAgICAgYDtcbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICB0aGlzLnNjZW5lLmxvYWRMZXZlbChsdmwuaWQsIGx2bC5pZCA9PT0gMSAmJiAhdGhpcy5zYXZlLnR1dG9yaWFsQ29tcGxldGVkKTtcbiAgICAgIH0pO1xuICAgICAgbGlzdC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG5cbiAgICB0aGlzLm1vZGFsQm9keS5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLm1vZGFsQm9keS5hcHBlbmRDaGlsZChsaXN0KTtcblxuICAgIHRoaXMubW9kYWxBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IGNsb3NlQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgY2xvc2VCdG4udHlwZSA9ICdidXR0b24nO1xuICAgIGNsb3NlQnRuLmNsYXNzTmFtZSA9ICdidG4tc2Vjb25kYXJ5JztcbiAgICBjbG9zZUJ0bi50ZXh0Q29udGVudCA9ICdDbG9zZSc7XG4gICAgY2xvc2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNsb3NlTW9kYWwoKSk7XG4gICAgdGhpcy5tb2RhbEFjdGlvbnMuYXBwZW5kQ2hpbGQoY2xvc2VCdG4pO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb3JkTGV2ZWxWaWN0b3J5KG1ldHJpY3M6IFNpbXVsYXRpb25NZXRyaWNzKTogdm9pZCB7XG4gICAgY29uc3QgbHZsSWQgPSB0aGlzLnNjZW5lLmN1cnJlbnRMZXZlbC5pZDtcbiAgICBjb25zdCBwcmV2U3RhcnMgPSB0aGlzLnNhdmUubGV2ZWxTdGFyc1tsdmxJZF0gPz8gMDtcbiAgICB0aGlzLnNhdmUubGV2ZWxTdGFyc1tsdmxJZF0gPSBNYXRoLm1heChwcmV2U3RhcnMsIG1ldHJpY3Muc3RhcnMpO1xuXG4gICAgY29uc3Qgc2NvcmUgPSBtZXRyaWNzLnN0YXJzICogNTAwICsgKG1ldHJpY3Mub3ZlcmNsb2NrZWQgPyAzMDAgOiAwKSArIE1hdGgubWF4KDAsICh0aGlzLnNjZW5lLmN1cnJlbnRMZXZlbC5tYXhBcmVhIC0gbWV0cmljcy5hcmVhVXNlZCkgKiA1MCk7XG4gICAgY29uc3QgcHJldkJlc3QgPSB0aGlzLnNhdmUubGV2ZWxCZXN0U2NvcmVbbHZsSWRdID8/IDA7XG4gICAgaWYgKHNjb3JlID4gcHJldkJlc3QpIHtcbiAgICAgIHRoaXMuc2F2ZS5sZXZlbEJlc3RTY29yZVtsdmxJZF0gPSBzY29yZTtcbiAgICB9XG4gICAgdGhpcy5zYXZlLnRvdGFsU2NvcmUgPSBPYmplY3QudmFsdWVzKHRoaXMuc2F2ZS5sZXZlbEJlc3RTY29yZSkucmVkdWNlKChhLCBiKSA9PiBhICsgYiwgMCk7XG5cbiAgICBpZiAobHZsSWQgPT09IDEpIHRoaXMuc2F2ZS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgaWYgKGx2bElkID49IHRoaXMuc2F2ZS51bmxvY2tlZExldmVsICYmIGx2bElkIDwgTEVWRUxTLmxlbmd0aCkge1xuICAgICAgdGhpcy5zYXZlLnVubG9ja2VkTGV2ZWwgPSBsdmxJZCArIDE7XG4gICAgfVxuICAgIHZvaWQgcGVyc2lzdFNhdmUodGhpcy5zYXZlKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlblZpY3RvcnlNb2RhbChtZXRyaWNzOiBTaW11bGF0aW9uTWV0cmljcyk6IHZvaWQge1xuICAgIGNvbnN0IGxldmVsID0gdGhpcy5zY2VuZS5jdXJyZW50TGV2ZWw7XG4gICAgY29uc3QgbmV4dExldmVsID0gTEVWRUxTLmZpbmQoKGwpID0+IGwuaWQgPT09IGxldmVsLmlkICsgMSk7XG4gICAgY29uc3Qgc3BlZWRSYXRpbyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQobWV0cmljcy5zcGVlZEh6IC8gMTUpKTtcblxuICAgIHRoaXMubW9kYWxCYWRnZS50ZXh0Q29udGVudCA9IGBMRVZFTCAke2xldmVsLmlkfSBWRVJJRklFRCFgO1xuICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9IGAke2xldmVsLnRpdGxlfSBcdTIwMTQgJHsnXHUyNjA1Jy5yZXBlYXQobWV0cmljcy5zdGFycyl9JHsnXHUyNjA2Jy5yZXBlYXQoMyAtIG1ldHJpY3Muc3RhcnMpfWA7XG4gICAgdGhpcy5tb2RhbEJvZHkuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInZpY3Rvcnktc3RhdHNcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInYtc3RhdFwiPjxzcGFuIGNsYXNzPVwidi1sYmxcIj5Td2l0Y2hpbmcgU3BlZWQ8L3NwYW4+PHNwYW4gY2xhc3M9XCJ2LXZhbFwiPiR7bWV0cmljcy5zcGVlZEZvcm1hdHRlZH08L3NwYW4+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ2LXN0YXRcIj48c3BhbiBjbGFzcz1cInYtbGJsXCI+Qm9hcmQgQXJlYTwvc3Bhbj48c3BhbiBjbGFzcz1cInYtdmFsXCI+JHttZXRyaWNzLmFyZWFVc2VkfSAvICR7bGV2ZWwubWF4QXJlYX08L3NwYW4+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ2LXN0YXRcIj48c3BhbiBjbGFzcz1cInYtbGJsXCI+UG93ZXIgRHJhdzwvc3Bhbj48c3BhbiBjbGFzcz1cInYtdmFsXCI+JHttZXRyaWNzLnBvd2VyV31XPC9zcGFuPjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidi1zdGF0XCI+PHNwYW4gY2xhc3M9XCJ2LWxibFwiPlRoZXJtYWwgTG9hZDwvc3Bhbj48c3BhbiBjbGFzcz1cInYtdmFsXCI+JHttZXRyaWNzLnRvdGFsSGVhdEN9XHUwMEIwQzwvc3Bhbj48L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInJlYWwtd29ybGQtYm94XCI+XG4gICAgICAgICR7c3BlZWRSYXRpbyA+IDEgPyBgPHN0cm9uZz5TcGVlZCBMZWFwOjwvc3Ryb25nPiBZb3VyIGNpcmN1aXQgc3dpdGNoZXMgPHN0cm9uZz4ke3NwZWVkUmF0aW8udG9Mb2NhbGVTdHJpbmcoKX1cdTAwRDcgZmFzdGVyPC9zdHJvbmc+IHRoYW4gYSAxOTQwcyBlbGVjdHJvbWFnbmV0aWMgcmVsYXkhPGJyLz5gIDogJyd9XG4gICAgICAgICR7bGV2ZWwucmVhbFdvcmxkTm90ZX1cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLm1vZGFsQWN0aW9ucy5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCByZXBsYXlCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICByZXBsYXlCdG4udHlwZSA9ICdidXR0b24nO1xuICAgIHJlcGxheUJ0bi5jbGFzc05hbWUgPSAnYnRuLXNlY29uZGFyeSc7XG4gICAgcmVwbGF5QnRuLnRleHRDb250ZW50ID0gJ09wdGltaXplIExheW91dCc7XG4gICAgcmVwbGF5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jbG9zZU1vZGFsKCkpO1xuICAgIHRoaXMubW9kYWxBY3Rpb25zLmFwcGVuZENoaWxkKHJlcGxheUJ0bik7XG5cbiAgICBpZiAobmV4dExldmVsKSB7XG4gICAgICBjb25zdCBuZXh0QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBuZXh0QnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIG5leHRCdG4uY2xhc3NOYW1lID0gJ2J0bi1wcmltYXJ5JztcbiAgICAgIG5leHRCdG4udGV4dENvbnRlbnQgPSBgTmV4dDogTCR7bmV4dExldmVsLmlkfSAke25leHRMZXZlbC50aXRsZX0gXHUyMTkyYDtcbiAgICAgIG5leHRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICB0aGlzLnNjZW5lLmxvYWRMZXZlbChuZXh0TGV2ZWwuaWQsIGZhbHNlKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5tb2RhbEFjdGlvbnMuYXBwZW5kQ2hpbGQobmV4dEJ0bik7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGRvbmVCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGRvbmVCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgZG9uZUJ0bi5jbGFzc05hbWUgPSAnYnRuLXByaW1hcnknO1xuICAgICAgZG9uZUJ0bi50ZXh0Q29udGVudCA9ICdDYW1wYWlnbiBDb21wbGV0ZSEgTGV2ZWxzJztcbiAgICAgIGRvbmVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICB0aGlzLm9wZW5MZXZlbFNlbGVjdG9yKCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMubW9kYWxBY3Rpb25zLmFwcGVuZENoaWxkKGRvbmVCdG4pO1xuICAgIH1cblxuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFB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QUFNLG9CQUFvQixPQUFPO0FBQUEsTUFDbkM7QUFBQSxNQUNBLFFBQVE7QUFDTixhQUFLLE1BQU0sTUFBTSxpQkFBaUI7QUFBQSxNQUNwQztBQUFBLE1BQ0EsU0FBUztBQUNQLGFBQUssTUFBTSxPQUFPLGlCQUFpQjtBQUFBLE1BQ3JDO0FBQUEsTUFDQSxZQUFZO0FBQ1YsWUFBSSxVQUFVO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFVBQVUsU0FBaUI7QUFDekIsWUFBSSxJQUFJLFdBQVcsUUFBUyxLQUFJLFVBQVU7QUFDMUMsY0FBTSxVQUFVLFNBQVMsS0FBSztBQUFBLE1BQ2hDO0FBQUEsTUFDQSxVQUFVO0FBQ1IsY0FBTSxtQkFBbUI7QUFBQSxNQUMzQjtBQUFBLE1BQ0EsV0FBVztBQUNULGNBQU0sZUFBZTtBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxhQUFhO0FBQ1gsY0FBTSxXQUFXO0FBQUEsTUFDbkI7QUFBQSxNQUNBLGVBQWU7QUFDYixZQUFJLGFBQWE7QUFBQSxNQUNuQjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
