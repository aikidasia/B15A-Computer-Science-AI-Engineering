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

  // ../tmp/pf-build-phaser-shim-5wqKpX/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-5wqKpX/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/FlightScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/missions.ts
  var MISSIONS = [
    {
      id: 1,
      code: "M-01",
      title: "Torque & Hover Basics",
      subtitle: "Balance the 4-rotor spin directions, hover cleanly, and land on Pad B.",
      worldWidth: 1600,
      worldHeight: 760,
      startX: 250,
      startY: 590,
      // Intentionally miswired (3 CW, 1 CCW) so player learns to flip M2 to CCW!
      initialMotorDirs: [1, 1, -1, 1],
      startPad: { x: 250, y: 635, width: 220, label: "LAUNCH PAD A" },
      deliveryPad: { x: 1260, y: 635, width: 240, label: "DELIVERY PAD B" },
      obstacles: [
        { x: 740, y: 470, w: 180, h: 42, label: "CLEARANCE BEAM" }
      ],
      windZones: [],
      introLessonId: "torque_basics",
      batteryDrainScale: 0.72,
      star2Battery: 45,
      star3Battery: 65,
      parTimeSec: 32,
      isTutorial: true
    },
    {
      id: 2,
      code: "M-02",
      title: "Cargo Pickup & Pitch",
      subtitle: "Latch the supply pod, weave around the steel girders, and land on the upper deck.",
      worldWidth: 2050,
      worldHeight: 780,
      startX: 210,
      startY: 605,
      initialMotorDirs: [1, -1, -1, 1],
      startPad: { x: 210, y: 650, width: 210, label: "LAUNCH PAD" },
      cargo: { x: 640, y: 615 },
      deliveryPad: { x: 1750, y: 390, width: 230, label: "UPPER DELIVERY DECK" },
      obstacles: [
        { x: 980, y: 500, w: 190, h: 40, label: "LOWER GIRDER" },
        { x: 1320, y: 240, w: 190, h: 40, label: "UPPER GIRDER" },
        { x: 1750, y: 425, w: 240, h: 28 }
      ],
      windZones: [],
      introLessonId: "differential_thrust",
      batteryDrainScale: 0.85,
      star2Battery: 38,
      star3Battery: 58,
      parTimeSec: 40
    },
    {
      id: 3,
      code: "M-03",
      title: "Crosswind Canyon",
      subtitle: "Compensate for strong headwinds and updrafts to deliver the cargo pod safely.",
      worldWidth: 2300,
      worldHeight: 800,
      startX: 210,
      startY: 625,
      initialMotorDirs: [1, -1, -1, 1],
      startPad: { x: 210, y: 670, width: 210, label: "LAUNCH PAD" },
      cargo: { x: 560, y: 635 },
      deliveryPad: { x: 2010, y: 530, width: 230, label: "CANYON PAD" },
      obstacles: [
        { x: 1020, y: 270, w: 200, h: 42 },
        { x: 1460, y: 510, w: 200, h: 42 },
        { x: 2010, y: 565, w: 240, h: 28 }
      ],
      windZones: [
        {
          x: 780,
          y: 120,
          w: 440,
          h: 560,
          forceX: -125,
          forceY: 0,
          label: "HEADWIND 12 m/s"
        },
        {
          x: 1360,
          y: 100,
          w: 410,
          h: 390,
          forceX: -75,
          forceY: -85,
          label: "UPDRAFT GUST"
        }
      ],
      introLessonId: "crosswinds",
      batteryDrainScale: 0.95,
      star2Battery: 32,
      star3Battery: 52,
      parTimeSec: 48
    },
    {
      id: 4,
      code: "M-04",
      title: "Precision Efficiency Run",
      subtitle: "Master smooth throttle mixing through dual gusts under a strict battery budget.",
      worldWidth: 2550,
      worldHeight: 820,
      startX: 200,
      startY: 645,
      // Starts miswired again as a real pre-flight checklist test!
      initialMotorDirs: [-1, -1, -1, 1],
      startPad: { x: 200, y: 690, width: 210, label: "LAUNCH PAD" },
      cargo: { x: 640, y: 425 },
      deliveryPad: { x: 2260, y: 360, width: 220, label: "ROOFTOP HELIPAD" },
      obstacles: [
        { x: 640, y: 465, w: 210, h: 32 },
        { x: 1120, y: 310, w: 210, h: 42 },
        { x: 1520, y: 540, w: 210, h: 42 },
        { x: 1890, y: 260, w: 190, h: 40 },
        { x: 2260, y: 395, w: 230, h: 28 }
      ],
      windZones: [
        {
          x: 920,
          y: 110,
          w: 460,
          h: 590,
          forceX: -145,
          forceY: 35,
          label: "DOWNDRAFT + WIND"
        },
        {
          x: 1680,
          y: 100,
          w: 420,
          h: 540,
          forceX: 110,
          forceY: -70,
          label: "TAILWIND SHEAR"
        }
      ],
      introLessonId: "battery_efficiency",
      batteryDrainScale: 1.12,
      star2Battery: 30,
      star3Battery: 48,
      parTimeSec: 55
    }
  ];

  // src/data/gear.ts
  var GEAR_LIST = [
    {
      id: "pid_stabilizer",
      name: "PID Auto-Stabilizer",
      starsRequired: 2,
      tagline: "Auto-levels tilt & damps wobble",
      description: "A smart feedback loop that automatically levels the drone when you release pitch controls and reduces bouncy overshoot.",
      realWorldNote: "Real flight controllers run a PID (Proportional-Integral-Derivative) loop hundreds of times per second using a gyroscope chip."
    },
    {
      id: "eco_props",
      name: "High-Efficiency Carbon Props",
      starsRequired: 4,
      tagline: "25% lower battery draw",
      description: "Stiff, lightweight carbon-fiber blades slice the air with less drag, stretching your battery further on long deliveries.",
      realWorldNote: "Aerospace engineers shape propellers like miniature airplane wings to maximize lift per watt of electrical power."
    },
    {
      id: "wind_comp",
      name: "Precision Wind-Compensator",
      starsRequired: 6,
      tagline: "Counters 55% of crosswind push",
      description: "Uses onboard airspeed and acceleration sensors to automatically lean into crosswind gusts before the drone drifts off course.",
      realWorldNote: "Commercial delivery drones combine GPS and IMU sensors to hold a steady hover even in gusty city canyons."
    }
  ];

  // src/physics/QuadcopterSim.ts
  var GRAVITY = 305;
  var MAX_TOTAL_THRUST = 630;
  var DRONE_HALF_W = 46;
  var DRONE_HALF_H = 22;
  var FLOOR_MARGIN = 54;
  var CEILING_MARGIN = 44;
  var HISTORY_HZ = 30;
  var MAX_HISTORY_FRAMES = HISTORY_HZ * 5;
  var QuadcopterSim = class {
    mission;
    state;
    history = [];
    equippedGear;
    events;
    historyAccum = 0;
    rewindAccum = 0;
    wasInWind = false;
    constructor(mission, equippedGear, events = {}) {
      this.mission = mission;
      this.equippedGear = new Set(equippedGear);
      this.events = events;
      this.state = this.createInitialState(mission);
    }
    setEquippedGear(gear) {
      this.equippedGear = new Set(gear);
    }
    createInitialState(m) {
      const dirs = [...m.initialMotorDirs];
      const balanced = dirs[0] + dirs[1] + dirs[2] + dirs[3] === 0;
      return {
        x: m.startX,
        y: m.startY,
        vx: 0,
        vy: 0,
        pitch: 0,
        pitchRate: 0,
        yawAngle: 0,
        yawRate: 0,
        netTorque: 0,
        torqueBalanced: balanced,
        motorDirs: dirs,
        motorThrottles: [0.12, 0.12, 0.12, 0.12],
        collective: 0.12,
        battery: 100,
        powerDrawKw: 0.2,
        windX: 0,
        windY: 0,
        hasCargo: !m.cargo,
        cargoDelivered: false,
        cargoX: m.cargo ? m.cargo.x : m.startX,
        cargoY: m.cargo ? m.cargo.y : m.startY,
        landedTimer: 0,
        crashed: false,
        crashReason: "",
        crashCount: 0,
        elapsedSec: 0,
        altitudeM: 0,
        speedMs: 0,
        rewinding: false,
        rewindAvailableSec: 0
      };
    }
    reset(mission) {
      if (mission) this.mission = mission;
      this.state = this.createInitialState(this.mission);
      this.history = [];
      this.historyAccum = 0;
      this.rewindAccum = 0;
      this.wasInWind = false;
    }
    toggleMotorDir(index) {
      if (index < 0 || index > 3) return false;
      const wasBalanced = this.state.torqueBalanced;
      this.state.motorDirs[index] = this.state.motorDirs[index] === 1 ? -1 : 1;
      const sum = this.state.motorDirs[0] + this.state.motorDirs[1] + this.state.motorDirs[2] + this.state.motorDirs[3];
      this.state.torqueBalanced = sum === 0;
      if (!wasBalanced && this.state.torqueBalanced) {
        this.events.onTorqueBalanced?.();
      }
      return this.state.torqueBalanced;
    }
    step(dt, input) {
      const clampedDt = Math.min(Math.max(dt, 0), 0.05);
      if (clampedDt <= 0) return;
      if (input.rewind && this.history.length > 0) {
        this.state.rewinding = true;
        this.rewindAccum += clampedDt * 2.2;
        const frameStep = 1 / HISTORY_HZ;
        while (this.rewindAccum >= frameStep && this.history.length > 0) {
          this.rewindAccum -= frameStep;
          const snap = this.history.pop();
          this.applySnapshot(snap);
        }
        this.state.crashed = false;
        this.state.crashReason = "";
        this.state.landedTimer = 0;
        this.state.rewindAvailableSec = this.history.length / HISTORY_HZ;
        return;
      }
      this.state.rewinding = false;
      this.rewindAccum = 0;
      if (this.state.crashed || this.state.cargoDelivered) {
        for (let i = 0; i < 4; i++) {
          this.state.motorThrottles[i] = Math.max(0, this.state.motorThrottles[i] - clampedDt * 1.8);
        }
        return;
      }
      this.state.elapsedSec += clampedDt;
      const s = this.state;
      const m = this.mission;
      const hasPid = this.equippedGear.has("pid_stabilizer");
      const hasEco = this.equippedGear.has("eco_props");
      const hasWindComp = this.equippedGear.has("wind_comp");
      let wx = 0;
      let wy = 0;
      for (const wz of m.windZones) {
        if (s.x >= wz.x && s.x <= wz.x + wz.w && s.y >= wz.y && s.y <= wz.y + wz.h) {
          wx += wz.forceX;
          wy += wz.forceY;
        }
      }
      s.windX = wx;
      s.windY = wy;
      if ((Math.abs(wx) > 5 || Math.abs(wy) > 5) && !this.wasInWind) {
        this.wasInWind = true;
        this.events.onEnterWind?.();
      }
      const hoverTarget = s.hasCargo && m.cargo ? 0.53 : 0.485;
      let throttleCmd = 0;
      if (input.throttleUp) throttleCmd += 1;
      if (input.throttleDown) throttleCmd -= 1;
      if (input.analogThrottle && Math.abs(input.analogThrottle) > 0.08) {
        throttleCmd = input.analogThrottle;
      }
      if (s.battery <= 0.01) {
        s.collective = Math.max(0, s.collective - clampedDt * 1.4);
      } else if (throttleCmd > 0.05) {
        s.collective = Math.min(1, s.collective + clampedDt * 1.35 * throttleCmd);
      } else if (throttleCmd < -0.05) {
        s.collective = Math.max(0.05, s.collective + clampedDt * 1.25 * throttleCmd);
      } else {
        const airborne = s.y < m.startPad.y - DRONE_HALF_H - 12;
        const idleTarget = airborne ? hasPid ? hoverTarget : hoverTarget - 0.03 : 0.14;
        s.collective += (idleTarget - s.collective) * Math.min(1, clampedDt * (hasPid ? 4.5 : 2.2));
      }
      if (input.hoverAssist && s.battery > 0.01) {
        s.collective += (hoverTarget - s.collective) * Math.min(1, clampedDt * 8);
        s.vx *= Math.pow(0.18, clampedDt);
        s.vy *= Math.pow(0.25, clampedDt);
      }
      let pitchCmd = 0;
      if (input.pitchRight) pitchCmd += 1;
      if (input.pitchLeft) pitchCmd -= 1;
      if (input.analogPitch && Math.abs(input.analogPitch) > 0.08) {
        pitchCmd = input.analogPitch;
      }
      const diff = pitchCmd * 0.16;
      const clampT = (v) => Math.max(0, Math.min(1, v));
      const frontT = clampT(s.collective - diff);
      const rearT = clampT(s.collective + diff);
      s.motorThrottles = [frontT, frontT, rearT, rearT];
      let torqueSum = 0;
      for (let i = 0; i < 4; i++) {
        torqueSum += s.motorDirs[i] * Math.pow(s.motorThrottles[i], 1.4);
      }
      s.netTorque = torqueSum * 1.1;
      const dirSum = s.motorDirs[0] + s.motorDirs[1] + s.motorDirs[2] + s.motorDirs[3];
      s.torqueBalanced = dirSum === 0;
      if (!s.torqueBalanced && s.collective > 0.18) {
        s.yawRate += s.netTorque * 4.8 * clampedDt;
        s.yawRate = Math.max(-7.5, Math.min(7.5, s.yawRate));
      } else {
        s.yawRate *= Math.pow(0.08, clampedDt);
      }
      s.yawAngle = (s.yawAngle + s.yawRate * clampedDt) % (Math.PI * 2);
      const pitchTorque = (s.motorThrottles[2] + s.motorThrottles[3] - (s.motorThrottles[0] + s.motorThrottles[1])) * 7.8;
      const wobble = !s.torqueBalanced && s.collective > 0.2 ? Math.sin(s.elapsedSec * 9.5) * Math.abs(s.netTorque) * 1.6 : 0;
      const autoLevelK = hasPid ? 7.2 : 2.8;
      const dampingK = hasPid ? 6.4 : 3.2;
      if (Math.abs(pitchCmd) > 0.05) {
        s.pitchRate += (pitchTorque + wobble - s.pitchRate * dampingK) * clampedDt;
      } else {
        s.pitchRate += (-s.pitch * autoLevelK + wobble - s.pitchRate * dampingK) * clampedDt;
      }
      s.pitch += s.pitchRate * clampedDt;
      s.pitch = Math.max(-0.62, Math.min(0.62, s.pitch));
      const avgThrottle = (s.motorThrottles[0] + s.motorThrottles[1] + s.motorThrottles[2] + s.motorThrottles[3]) * 0.25;
      const liftEfficiency = s.torqueBalanced ? 1 : 0.86;
      const cargoMassFactor = s.hasCargo && m.cargo ? 1.09 : 1;
      const thrustAccel = avgThrottle * MAX_TOTAL_THRUST * liftEfficiency / cargoMassFactor;
      const axThrust = Math.sin(s.pitch) * thrustAccel;
      const ayThrust = -Math.cos(s.pitch) * thrustAccel;
      const windScale = hasWindComp ? 0.45 : 1;
      const torqueDrift = !s.torqueBalanced && s.collective > 0.22 ? Math.cos(s.yawAngle) * Math.abs(s.netTorque) * 55 : 0;
      const ax = axThrust + wx * windScale + torqueDrift - s.vx * 0.95;
      const ay = ayThrust + GRAVITY + wy * windScale - s.vy * 0.85;
      s.vx += ax * clampedDt;
      s.vy += ay * clampedDt;
      s.x += s.vx * clampedDt;
      s.y += s.vy * clampedDt;
      let powerSq = 0;
      for (let i = 0; i < 4; i++) {
        powerSq += s.motorThrottles[i] * s.motorThrottles[i];
      }
      const torquePenalty = s.torqueBalanced ? 1 : 1.45;
      const ecoFactor = hasEco ? 0.75 : 1;
      const drainRate = (0.35 + powerSq * 1.45) * m.batteryDrainScale * torquePenalty * ecoFactor;
      s.powerDrawKw = Number((0.15 + powerSq * 0.85 * torquePenalty * ecoFactor).toFixed(2));
      s.battery = Math.max(0, s.battery - drainRate * clampedDt);
      this.resolveCollisions(clampedDt);
      if (m.cargo && !s.hasCargo) {
        const dx = s.x - s.cargoX;
        const dy = s.y - s.cargoY;
        if (Math.hypot(dx, dy) < 64) {
          s.hasCargo = true;
          this.events.onCargoPickup?.();
        }
      }
      if (m.cargo && s.hasCargo) {
        s.cargoX = s.x - Math.sin(s.pitch) * 26;
        s.cargoY = s.y + Math.cos(s.pitch) * 28;
      }
      this.checkDeliveryLanding(clampedDt);
      const floorY = m.worldHeight - FLOOR_MARGIN;
      s.altitudeM = Math.max(0, Number(((floorY - (s.y + DRONE_HALF_H)) / 28).toFixed(1)));
      s.speedMs = Number((Math.hypot(s.vx, s.vy) / 28).toFixed(1));
      this.historyAccum += clampedDt;
      const stepInt = 1 / HISTORY_HZ;
      if (this.historyAccum >= stepInt) {
        this.historyAccum -= stepInt;
        this.history.push({
          x: s.x,
          y: s.y,
          vx: s.vx,
          vy: s.vy,
          pitch: s.pitch,
          pitchRate: s.pitchRate,
          yawAngle: s.yawAngle,
          yawRate: s.yawRate,
          collective: s.collective,
          battery: s.battery,
          hasCargo: s.hasCargo,
          cargoX: s.cargoX,
          cargoY: s.cargoY,
          elapsedSec: s.elapsedSec,
          motorThrottles: [...s.motorThrottles]
        });
        if (this.history.length > MAX_HISTORY_FRAMES) {
          this.history.shift();
        }
        s.rewindAvailableSec = this.history.length / HISTORY_HZ;
      }
    }
    resolveCollisions(_dt) {
      const s = this.state;
      const m = this.mission;
      const floorY = m.worldHeight - FLOOR_MARGIN;
      if (s.x < DRONE_HALF_W + 16) {
        s.x = DRONE_HALF_W + 16;
        s.vx = Math.abs(s.vx) * 0.3;
      } else if (s.x > m.worldWidth - DRONE_HALF_W - 16) {
        s.x = m.worldWidth - DRONE_HALF_W - 16;
        s.vx = -Math.abs(s.vx) * 0.3;
      }
      if (s.y < CEILING_MARGIN + DRONE_HALF_H) {
        s.y = CEILING_MARGIN + DRONE_HALF_H;
        if (s.vy < -150) {
          this.handleImpact(Math.abs(s.vy), "Ceiling strike!");
        }
        s.vy = Math.abs(s.vy) * 0.25;
      }
      const pads = [m.startPad, m.deliveryPad];
      for (const pad of pads) {
        const halfW = pad.width * 0.5;
        if (s.x + DRONE_HALF_W * 0.6 > pad.x - halfW && s.x - DRONE_HALF_W * 0.6 < pad.x + halfW) {
          const padTop = pad.y - 12;
          if (s.y + DRONE_HALF_H > padTop && s.y - DRONE_HALF_H < pad.y + 18 && s.vy >= 0) {
            const impact = Math.hypot(s.vx * 0.4, s.vy);
            if (impact > 215 || Math.abs(s.pitch) > 0.48) {
              this.handleImpact(impact, "Hard touchdown on pad!");
            } else if (impact > 75) {
              this.events.onCollision?.(false, impact);
            }
            s.y = padTop - DRONE_HALF_H;
            s.vy = 0;
            s.vx *= 0.82;
            s.pitch *= 0.8;
          }
        }
      }
      if (s.y + DRONE_HALF_H > floorY) {
        const impact = Math.hypot(s.vx * 0.4, s.vy);
        if (impact > 215) {
          this.handleImpact(impact, "Hard ground impact!");
        } else if (impact > 80) {
          this.events.onCollision?.(false, impact);
        }
        s.y = floorY - DRONE_HALF_H;
        s.vy = 0;
        s.vx *= 0.8;
        s.pitch *= 0.85;
      }
      for (const obs of m.obstacles) {
        const left = obs.x - obs.w * 0.5;
        const right = obs.x + obs.w * 0.5;
        const top = obs.y - obs.h * 0.5;
        const bottom = obs.y + obs.h * 0.5;
        const dLeft = s.x - DRONE_HALF_W * 0.82;
        const dRight = s.x + DRONE_HALF_W * 0.82;
        const dTop = s.y - DRONE_HALF_H * 0.85;
        const dBottom = s.y + DRONE_HALF_H * 0.85;
        if (dRight > left && dLeft < right && dBottom > top && dTop < bottom) {
          const overlapLeft = dRight - left;
          const overlapRight = right - dLeft;
          const overlapTop = dBottom - top;
          const overlapBottom = bottom - dTop;
          const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
          const impact = Math.hypot(s.vx, s.vy);
          if (minOverlap === overlapTop) {
            s.y -= overlapTop;
            if (impact > 185) this.handleImpact(impact, "Struck steel girder!");
            else this.events.onCollision?.(false, impact);
            s.vy = -Math.abs(s.vy) * 0.25;
          } else if (minOverlap === overlapBottom) {
            s.y += overlapBottom;
            if (impact > 155) this.handleImpact(impact, "Propellers clipped overhead beam!");
            else this.events.onCollision?.(false, impact);
            s.vy = Math.abs(s.vy) * 0.35;
          } else if (minOverlap === overlapLeft) {
            s.x -= overlapLeft;
            if (impact > 165) this.handleImpact(impact, "Collided with girder!");
            else this.events.onCollision?.(false, impact);
            s.vx = -Math.abs(s.vx) * 0.35;
          } else {
            s.x += overlapRight;
            if (impact > 165) this.handleImpact(impact, "Collided with girder!");
            else this.events.onCollision?.(false, impact);
            s.vx = Math.abs(s.vx) * 0.35;
          }
        }
      }
      if (s.battery <= 0.01 && Math.abs(s.vy) < 5 && s.y + DRONE_HALF_H >= floorY - 4) {
        if (!s.crashed && !s.cargoDelivered) {
          s.crashed = true;
          s.crashReason = "Battery depleted before reaching the Delivery Pad!";
          s.crashCount += 1;
        }
      }
    }
    handleImpact(impactSpeed, reason) {
      const s = this.state;
      if (s.crashed) return;
      s.crashed = true;
      s.crashReason = reason;
      s.crashCount += 1;
      this.events.onCollision?.(true, impactSpeed);
    }
    checkDeliveryLanding(dt) {
      const s = this.state;
      const pad = this.mission.deliveryPad;
      const halfW = pad.width * 0.48;
      const padTop = pad.y - 12;
      const overPad = Math.abs(s.x - pad.x) <= halfW;
      const touchingPad = Math.abs(s.y + DRONE_HALF_H - padTop) <= 10;
      const stable = Math.hypot(s.vx, s.vy) < 55 && Math.abs(s.pitch) < 0.28 && s.torqueBalanced;
      if (s.hasCargo && overPad && touchingPad && stable) {
        s.landedTimer += dt;
        if (s.landedTimer >= 0.4) {
          s.cargoDelivered = true;
          this.events.onMissionComplete?.();
        }
      } else {
        s.landedTimer = Math.max(0, s.landedTimer - dt * 2);
      }
    }
    applySnapshot(snap) {
      const s = this.state;
      s.x = snap.x;
      s.y = snap.y;
      s.vx = snap.vx;
      s.vy = snap.vy;
      s.pitch = snap.pitch;
      s.pitchRate = snap.pitchRate;
      s.yawAngle = snap.yawAngle;
      s.yawRate = snap.yawRate;
      s.collective = snap.collective;
      s.battery = snap.battery;
      s.hasCargo = snap.hasCargo;
      s.cargoX = snap.cargoX;
      s.cargoY = snap.cargoY;
      s.elapsedSec = snap.elapsedSec;
      s.motorThrottles = [...snap.motorThrottles];
    }
  };

  // src/scenes/FlightScene.ts
  var FlightScene = class extends import_phaser.default.Scene {
    bus = new eventemitter3_default();
    sim;
    audio;
    store;
    screenMode = "title";
    currentMission = MISSIONS[0];
    paused = false;
    // Input states
    keys;
    touchInput = {
      throttleUp: false,
      throttleDown: false,
      pitchLeft: false,
      pitchRight: false,
      hoverAssist: false,
      rewind: false
    };
    // Visual objects
    bgTile;
    gridGfx;
    windGfx;
    trailGfx;
    droneOverlayGfx;
    droneSprite;
    cargoSprite;
    worldGroup;
    worldLabels = [];
    windParticles = [];
    rotorPhase = 0;
    hudEmitAccum = 0;
    shownRewindLesson = false;
    constructor() {
      super("FlightScene");
    }
    initServices(audio, store) {
      this.audio = audio;
      this.store = store;
    }
    preload() {
      this.load.image("hangar_bg", "assets/backgrounds/hangar_bg.png");
      this.load.image("drone_chassis", "assets/sprites/drone_chassis.png");
      this.load.image("cargo_pod", "assets/sprites/cargo_pod.png");
      this.load.image("landing_pad", "assets/sprites/landing_pad.png");
      this.load.image("obstacle_beam", "assets/sprites/obstacle_beam.png");
    }
    create() {
      this.screenMode = "title";
      this.paused = false;
      this.sim = new QuadcopterSim(
        this.currentMission,
        this.store ? this.store.data.equippedGear : [],
        {
          onCargoPickup: () => {
            this.audio?.playPickup();
            this.bus.emit("cargo_pickup");
          },
          onCollision: (hard) => {
            this.audio?.playCollision(hard);
            if (hard) {
              this.cameras.main.shake(180, 7e-3);
              this.screenMode = "gameover";
              this.bus.emit("crashed", this.sim.state.crashReason);
              if (!this.shownRewindLesson && !this.store?.hasSeenLesson("instant_rewind")) {
                this.shownRewindLesson = true;
                this.store?.markLessonSeen("instant_rewind");
                this.bus.emit("show_briefing", "instant_rewind");
              }
            }
          },
          onTorqueBalanced: () => {
            this.audio?.playBalanced();
            this.bus.emit("torque_balanced");
          },
          onEnterWind: () => {
            if (!this.store?.hasSeenLesson("crosswinds")) {
              this.store?.markLessonSeen("crosswinds");
              this.bus.emit("show_briefing", "crosswinds");
            }
          },
          onMissionComplete: () => {
            this.handleMissionComplete();
          }
        }
      );
      this.bgTile = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "hangar_bg").setOrigin(0, 0).setScrollFactor(0).setDepth(0).setTint(13163760);
      this.gridGfx = this.add.graphics().setDepth(1);
      this.windGfx = this.add.graphics().setDepth(3);
      this.trailGfx = this.add.graphics().setDepth(5);
      this.worldGroup = this.add.group();
      this.cargoSprite = this.add.image(0, 0, "cargo_pod").setScale(0.22).setDepth(6);
      this.droneSprite = this.add.image(this.currentMission.startX, this.currentMission.startY, "drone_chassis").setScale(0.24).setDepth(7);
      this.droneOverlayGfx = this.add.graphics().setDepth(8);
      if (this.input.keyboard) {
        this.keys = {
          w: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W),
          a: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A),
          s: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S),
          d: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D),
          up: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.UP),
          down: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.DOWN),
          left: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.LEFT),
          right: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.RIGHT),
          space: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE),
          r: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.R),
          backspace: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.BACKSPACE),
          one: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ONE),
          two: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.TWO),
          three: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.THREE),
          four: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.FOUR)
        };
        this.keys.one.on("down", () => this.toggleMotor(0));
        this.keys.two.on("down", () => this.toggleMotor(1));
        this.keys.three.on("down", () => this.toggleMotor(2));
        this.keys.four.on("down", () => this.toggleMotor(3));
      }
      this.buildMissionWorld(this.currentMission);
      this.applyResponsiveLayout(this.scale.width, this.scale.height);
      this.scale.on("resize", this.onResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.onResize, this);
      });
      this.bus.emit("scene_ready");
    }
    onResize(gameSize) {
      this.applyResponsiveLayout(gameSize.width, gameSize.height);
    }
    applyResponsiveLayout(w, h) {
      if (!this.bgTile) return;
      this.bgTile.setSize(w, h);
      const scaleY = h / 1024;
      this.bgTile.setTileScale(scaleY, scaleY);
      const cam = this.cameras.main;
      if (cam) {
        const targetZoom = import_phaser.default.Math.Clamp(h / this.currentMission.worldHeight, 0.58, 1.15);
        cam.setZoom(targetZoom);
        cam.setBounds(0, 0, this.currentMission.worldWidth, this.currentMission.worldHeight);
      }
    }
    loadMission(missionId, showLesson = true) {
      const found = MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0];
      this.currentMission = found;
      this.sim.setEquippedGear(this.store ? this.store.data.equippedGear : []);
      this.sim.reset(found);
      this.screenMode = "playing";
      this.paused = false;
      this.buildMissionWorld(found);
      this.applyResponsiveLayout(this.scale.width, this.scale.height);
      this.cameras.main.centerOn(found.startX + 120, found.startY - 60);
      this.bus.emit("mission_loaded", found, this.sim.state);
      if (showLesson && found.introLessonId) {
        this.bus.emit("show_briefing", found.introLessonId);
      }
    }
    restartMission() {
      this.loadMission(this.currentMission.id, false);
    }
    toggleMotor(index) {
      if (this.screenMode !== "playing" && this.screenMode !== "gameover") return;
      this.audio?.playWireToggle();
      this.sim.toggleMotorDir(index);
      this.bus.emit("telemetry", this.sim.state, this.currentMission);
    }
    triggerRewindPulse(seconds = 2) {
      if (this.sim.history.length === 0) return;
      this.audio?.playRewind();
      const steps = Math.max(1, Math.round(seconds * 30));
      for (let i = 0; i < steps && this.sim.history.length > 0; i++) {
        this.sim.step(1 / 60, {
          throttleUp: false,
          throttleDown: false,
          pitchLeft: false,
          pitchRight: false,
          hoverAssist: false,
          rewind: true
        });
      }
      this.sim.state.rewinding = false;
      if (this.screenMode === "gameover") {
        this.screenMode = "playing";
      }
      this.bus.emit("telemetry", this.sim.state, this.currentMission);
    }
    buildMissionWorld(m) {
      this.worldGroup.clear(true, true);
      for (const lbl of this.worldLabels) lbl.destroy();
      this.worldLabels = [];
      this.gridGfx.clear();
      const floorY = m.worldHeight - 54;
      this.gridGfx.lineStyle(1, 3718648, 0.12);
      for (let gx = 0; gx <= m.worldWidth; gx += 80) {
        this.gridGfx.lineBetween(gx, 40, gx, floorY);
      }
      for (let gy = 40; gy <= floorY; gy += 80) {
        this.gridGfx.lineBetween(0, gy, m.worldWidth, gy);
      }
      this.gridGfx.fillStyle(726308, 0.92);
      this.gridGfx.fillRect(0, floorY, m.worldWidth, m.worldHeight - floorY + 20);
      this.gridGfx.lineStyle(2, 3718648, 0.55);
      this.gridGfx.lineBetween(0, floorY, m.worldWidth, floorY);
      const addPad = (pad, isGoal) => {
        const sprite = this.add.image(pad.x, pad.y, "landing_pad").setDisplaySize(pad.width, 54).setDepth(4);
        if (isGoal) {
          sprite.setTint(11006928);
        } else {
          sprite.setTint(12248829);
        }
        this.worldGroup.add(sprite);
        const label = this.add.text(pad.x, pad.y + 32, pad.label, {
          fontFamily: "Chakra Petch, sans-serif",
          fontSize: "14px",
          fontStyle: "bold",
          color: isGoal ? "#34d399" : "#38bdf8",
          backgroundColor: "rgba(7,13,22,0.78)",
          padding: { x: 6, y: 2 }
        }).setOrigin(0.5).setDepth(5);
        this.worldLabels.push(label);
      };
      addPad(m.startPad, false);
      addPad(m.deliveryPad, true);
      for (const obs of m.obstacles) {
        const beam = this.add.image(obs.x, obs.y, "obstacle_beam").setDisplaySize(obs.w, obs.h).setDepth(4);
        this.worldGroup.add(beam);
        if (obs.label) {
          const lbl = this.add.text(obs.x, obs.y - obs.h * 0.5 - 14, obs.label, {
            fontFamily: "Space Mono, monospace",
            fontSize: "11px",
            color: "#fbbf24",
            backgroundColor: "rgba(7,13,22,0.75)",
            padding: { x: 4, y: 2 }
          }).setOrigin(0.5).setDepth(5);
          this.worldLabels.push(lbl);
        }
      }
      this.windParticles = [];
      m.windZones.forEach((wz, idx) => {
        const lbl = this.add.text(wz.x + wz.w * 0.5, wz.y + 22, `\u2248 ${wz.label}`, {
          fontFamily: "Space Mono, monospace",
          fontSize: "13px",
          color: "#7dd3fc",
          backgroundColor: "rgba(8,24,42,0.82)",
          padding: { x: 8, y: 3 }
        }).setOrigin(0.5).setDepth(4);
        this.worldLabels.push(lbl);
        for (let i = 0; i < 20; i++) {
          this.windParticles.push({
            x: wz.x + Math.random() * wz.w,
            y: wz.y + Math.random() * wz.h,
            len: 22 + Math.random() * 28,
            speed: 0.75 + Math.random() * 0.55,
            zoneIdx: idx
          });
        }
      });
      this.cargoSprite.setVisible(Boolean(m.cargo));
      if (m.cargo) {
        this.cargoSprite.setPosition(m.cargo.x, m.cargo.y);
      }
    }
    handleMissionComplete() {
      if (this.screenMode === "complete") return;
      this.screenMode = "complete";
      this.audio?.playSuccess();
      const s = this.sim.state;
      const m = this.currentMission;
      let stars = 1;
      if (s.battery >= m.star2Battery && s.elapsedSec <= m.parTimeSec * 1.45) {
        stars = 2;
      }
      if (s.battery >= m.star3Battery && s.crashCount === 0) {
        stars = 3;
      }
      const prevTotal = this.store ? this.store.getTotalStars() : 0;
      this.store?.recordMissionStars(m.id, stars);
      const newTotal = this.store ? this.store.getTotalStars() : stars;
      const newlyUnlockedGear = GEAR_LIST.filter(
        (g) => g.starsRequired > prevTotal && g.starsRequired <= newTotal
      );
      const result = {
        missionId: m.id,
        stars,
        batteryLeft: Math.round(s.battery),
        elapsedSec: Number(s.elapsedSec.toFixed(1)),
        crashCount: s.crashCount,
        newlyUnlockedGear
      };
      this.bus.emit("mission_complete", result);
    }
    pollInput() {
      const k = this.keys;
      let analogThrottle = 0;
      let analogPitch = 0;
      let gpRewind = false;
      let gpHover = false;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = pads[0];
      if (gp) {
        if (Math.abs(gp.axes[1]) > 0.14) analogThrottle = -gp.axes[1];
        const stickX = Math.abs(gp.axes[2] ?? 0) > 0.14 ? gp.axes[2] : gp.axes[0];
        if (Math.abs(stickX) > 0.14) analogPitch = stickX;
        gpRewind = Boolean(gp.buttons[2]?.pressed || gp.buttons[4]?.pressed);
        gpHover = Boolean(gp.buttons[0]?.pressed);
      }
      return {
        throttleUp: Boolean(k?.w.isDown || k?.up.isDown || this.touchInput.throttleUp),
        throttleDown: Boolean(k?.s.isDown || k?.down.isDown || this.touchInput.throttleDown),
        pitchLeft: Boolean(k?.a.isDown || k?.left.isDown || this.touchInput.pitchLeft),
        pitchRight: Boolean(k?.d.isDown || k?.right.isDown || this.touchInput.pitchRight),
        hoverAssist: Boolean(k?.space.isDown || this.touchInput.hoverAssist || gpHover),
        rewind: Boolean(k?.r.isDown || k?.backspace.isDown || this.touchInput.rewind || gpRewind),
        analogThrottle,
        analogPitch
      };
    }
    stepSimulation(dt) {
      if (this.screenMode === "title") {
        const t = this.time.now * 2e-3;
        this.sim.state.x = this.currentMission.startX + 160 + Math.sin(t * 0.6) * 85;
        this.sim.state.y = this.currentMission.startY - 120 + Math.sin(t * 1.4) * 18;
        this.sim.state.pitch = Math.cos(t * 0.6) * 0.14;
        this.sim.state.motorThrottles = [0.55, 0.55, 0.58, 0.58];
        this.cameras.main.centerOn(this.sim.state.x, this.sim.state.y + 20);
        this.renderWorldVisuals(dt);
        return;
      }
      if (this.paused) {
        this.audio?.updateTelemetrySound(0, 0, false);
        this.renderWorldVisuals(dt);
        return;
      }
      const input = this.pollInput();
      if (input.rewind && this.sim.history.length > 0) {
        this.audio?.playRewind();
        if (this.screenMode === "gameover") {
          this.screenMode = "playing";
          this.bus.emit("recovered_rewind");
        }
      }
      this.sim.step(dt, input);
      const s = this.sim.state;
      const avgT = (s.motorThrottles[0] + s.motorThrottles[1] + s.motorThrottles[2] + s.motorThrottles[3]) * 0.25;
      const windMag = Math.hypot(s.windX, s.windY);
      this.audio?.updateTelemetrySound(avgT, windMag, this.screenMode === "playing" && !s.crashed);
      const cam = this.cameras.main;
      const targetX = s.x + s.vx * 0.22;
      const targetY = s.y - 24;
      cam.scrollX += (targetX - cam.width * 0.5 - cam.scrollX) * Math.min(1, dt * 5.5);
      cam.scrollY += (targetY - cam.height * 0.5 - cam.scrollY) * Math.min(1, dt * 4.5);
      this.renderWorldVisuals(dt);
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.05) {
        this.hudEmitAccum = 0;
        this.bus.emit("telemetry", s, this.currentMission);
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    renderWorldVisuals(dt) {
      const s = this.sim.state;
      const m = this.currentMission;
      this.bgTile.tilePositionX = this.cameras.main.scrollX * 0.28;
      const yawSquash = s.torqueBalanced ? 1 : 0.72 + 0.28 * Math.cos(s.yawAngle);
      this.droneSprite.setPosition(s.x, s.y);
      this.droneSprite.setRotation(s.pitch);
      this.droneSprite.setScale(0.24 * yawSquash, 0.24);
      if (m.cargo) {
        this.cargoSprite.setVisible(true);
        this.cargoSprite.setPosition(s.cargoX, s.cargoY);
        this.cargoSprite.setRotation(s.hasCargo ? s.pitch * 0.65 : 0);
      } else {
        this.cargoSprite.setVisible(false);
      }
      this.windGfx.clear();
      m.windZones.forEach((wz, idx) => {
        this.windGfx.fillStyle(959977, 0.09);
        this.windGfx.fillRect(wz.x, wz.y, wz.w, wz.h);
        this.windGfx.lineStyle(1.5, 3718648, 0.35);
        this.windGfx.strokeRect(wz.x, wz.y, wz.w, wz.h);
        const dirLen = Math.hypot(wz.forceX, wz.forceY) || 1;
        const nx = wz.forceX / dirLen;
        const ny = wz.forceY / dirLen;
        this.windGfx.lineStyle(2, 8246268, 0.55);
        for (const p of this.windParticles) {
          if (p.zoneIdx !== idx) continue;
          p.x += wz.forceX * 1.45 * p.speed * dt;
          p.y += wz.forceY * 1.45 * p.speed * dt;
          if (p.x < wz.x) p.x += wz.w;
          if (p.x > wz.x + wz.w) p.x -= wz.w;
          if (p.y < wz.y) p.y += wz.h;
          if (p.y > wz.y + wz.h) p.y -= wz.h;
          this.windGfx.lineBetween(p.x, p.y, p.x - nx * p.len, p.y - ny * p.len);
        }
      });
      this.trailGfx.clear();
      if (this.sim.history.length > 2) {
        const color = s.rewinding ? 16498468 : 3718648;
        this.trailGfx.lineStyle(s.rewinding ? 3 : 2, color, s.rewinding ? 0.8 : 0.32);
        this.trailGfx.beginPath();
        const stride = 2;
        for (let i = 0; i < this.sim.history.length; i += stride) {
          const pt = this.sim.history[i];
          if (i === 0) this.trailGfx.moveTo(pt.x, pt.y);
          else this.trailGfx.lineTo(pt.x, pt.y);
        }
        this.trailGfx.strokePath();
      }
      this.droneOverlayGfx.clear();
      this.rotorPhase += dt * (18 + s.collective * 32);
      const cosP = Math.cos(s.pitch);
      const sinP = Math.sin(s.pitch);
      const armX = 41 * yawSquash;
      const armY = -7;
      const toWorld = (lx, ly) => ({
        x: s.x + lx * cosP - ly * sinP,
        y: s.y + lx * sinP + ly * cosP
      });
      const rearPos = toWorld(-armX, armY);
      const frontPos = toWorld(armX, armY);
      const rearT = (s.motorThrottles[2] + s.motorThrottles[3]) * 0.5;
      const frontT = (s.motorThrottles[0] + s.motorThrottles[1]) * 0.5;
      const drawRotor = (pos, throttle, isCwDominant) => {
        const ringColor = isCwDominant ? 3718648 : 16498468;
        const rx = 20 + throttle * 11;
        const ry = 5 + throttle * 3.5;
        this.droneOverlayGfx.fillStyle(ringColor, 0.14 + throttle * 0.25);
        this.droneOverlayGfx.fillEllipse(pos.x, pos.y, rx * 2, ry * 2);
        this.droneOverlayGfx.lineStyle(2, ringColor, 0.55 + throttle * 0.45);
        this.droneOverlayGfx.strokeEllipse(pos.x, pos.y, rx * 2, ry * 2);
        const bladeSpan = Math.sin(this.rotorPhase) * rx;
        this.droneOverlayGfx.lineStyle(2, 14742270, 0.85);
        this.droneOverlayGfx.lineBetween(
          pos.x - bladeSpan * cosP,
          pos.y - bladeSpan * sinP,
          pos.x + bladeSpan * cosP,
          pos.y + bladeSpan * sinP
        );
        const arrowLen = 12 + throttle * 42;
        const tipX = pos.x + sinP * arrowLen;
        const tipY = pos.y - cosP * arrowLen;
        this.droneOverlayGfx.lineStyle(2.5, 3462041, 0.75);
        this.droneOverlayGfx.lineBetween(pos.x, pos.y, tipX, tipY);
        this.droneOverlayGfx.fillStyle(3462041, 0.9);
        this.droneOverlayGfx.fillCircle(tipX, tipY, 3);
      };
      drawRotor(rearPos, rearT, s.motorDirs[2] + s.motorDirs[3] >= 0);
      drawRotor(frontPos, frontT, s.motorDirs[0] + s.motorDirs[1] >= 0);
      if (!s.torqueBalanced && s.collective > 0.15) {
        this.droneOverlayGfx.lineStyle(2.5, 16478597, 0.85);
        this.droneOverlayGfx.strokeCircle(s.x, s.y, 56 + Math.sin(this.time.now * 0.012) * 5);
      }
      if (s.hasCargo && !s.cargoDelivered && this.screenMode === "playing") {
        const pad = m.deliveryPad;
        const pulse = 0.4 + 0.4 * Math.sin(this.time.now * 6e-3);
        this.droneOverlayGfx.lineStyle(2, 3462041, pulse);
        this.droneOverlayGfx.strokeRect(pad.x - pad.width * 0.45, pad.y - 68, pad.width * 0.9, 54);
      }
      if (s.landedTimer > 0.02 && !s.cargoDelivered) {
        const pct = Math.min(1, s.landedTimer / 0.4);
        this.droneOverlayGfx.lineStyle(4, 3462041, 0.95);
        this.droneOverlayGfx.beginPath();
        this.droneOverlayGfx.arc(
          s.x,
          s.y,
          52,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * pct,
          false
        );
        this.droneOverlayGfx.strokePath();
      }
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

  // src/audio/FlightAudio.ts
  var FlightAudio = class {
    audio;
    loaded = false;
    synthStarted = false;
    rotorOsc1 = null;
    rotorOsc2 = null;
    rotorGain = null;
    windGain = null;
    windFilter = null;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "quadrotor_flight_lab_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_flight_lab.mp3",
        click: "assets/audio/sfx_click.wav",
        wire: "assets/audio/sfx_wire.wav",
        balanced: "assets/audio/sfx_balanced.wav",
        collision: "assets/audio/sfx_collision.wav",
        rewind: "assets/audio/sfx_rewind.wav",
        pickup: "assets/audio/sfx_pickup.wav",
        success: "assets/audio/sfx_success.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      this.ensureContinuousSynths();
    }
    ensureContinuousSynths() {
      if (this.synthStarted) return;
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain) return;
      this.synthStarted = true;
      try {
        const rFilter = ctx.createBiquadFilter();
        rFilter.type = "lowpass";
        rFilter.frequency.value = 360;
        const rGain = ctx.createGain();
        rGain.gain.value = 1e-4;
        const osc1 = ctx.createOscillator();
        osc1.type = "sawtooth";
        osc1.frequency.value = 88;
        const osc2 = ctx.createOscillator();
        osc2.type = "triangle";
        osc2.frequency.value = 176;
        osc1.connect(rFilter);
        osc2.connect(rFilter);
        rFilter.connect(rGain);
        rGain.connect(sfxGain);
        osc1.start();
        osc2.start();
        this.rotorOsc1 = osc1;
        this.rotorOsc2 = osc2;
        this.rotorGain = rGain;
        const bufferSize = ctx.sampleRate * 2;
        const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuf;
        noise.loop = true;
        const wFilter = ctx.createBiquadFilter();
        wFilter.type = "bandpass";
        wFilter.frequency.value = 320;
        wFilter.Q.value = 1.6;
        const wGain = ctx.createGain();
        wGain.gain.value = 1e-4;
        noise.connect(wFilter);
        wFilter.connect(wGain);
        wGain.connect(sfxGain);
        noise.start();
        this.windFilter = wFilter;
        this.windGain = wGain;
      } catch {
      }
    }
    updateTelemetrySound(avgThrottle, windMag, active) {
      const ctx = this.audio.context;
      if (!ctx || !this.rotorGain || !this.rotorOsc1 || !this.rotorOsc2) return;
      const now = ctx.currentTime;
      const targetRotorGain = active ? Math.min(0.11, 0.012 + avgThrottle * 0.095) : 1e-4;
      const baseFreq = 68 + avgThrottle * 145;
      this.rotorGain.gain.setTargetAtTime(targetRotorGain, now, 0.06);
      this.rotorOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
      this.rotorOsc2.frequency.setTargetAtTime(baseFreq * 2.02, now, 0.05);
      if (this.windGain && this.windFilter) {
        const windNorm = Math.min(1, windMag / 160);
        const targetWindGain = active && windNorm > 0.05 ? windNorm * 0.14 : 1e-4;
        this.windGain.gain.setTargetAtTime(targetWindGain, now, 0.08);
        this.windFilter.frequency.setTargetAtTime(240 + windNorm * 480, now, 0.08);
      }
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.55 });
    }
    playWireToggle() {
      this.audio.playSfx("wire", { volume: 0.7, jitter: 0.05 });
    }
    playBalanced() {
      this.audio.playSfx("balanced", { volume: 0.75 });
    }
    playCollision(hard) {
      this.audio.playSfx("collision", { volume: hard ? 0.85 : 0.4, rate: hard ? 0.92 : 1.15 });
    }
    playRewind() {
      this.audio.playSfx("rewind", { volume: 0.65, minGapMs: 260 });
    }
    playPickup() {
      this.audio.playSfx("pickup", { volume: 0.75 });
    }
    playSuccess() {
      this.audio.playSfx("success", { volume: 0.85 });
    }
    toggleMute() {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/storage/ProgressStore.ts
  var SAVE_KEY = "quadrotor_flight_lab_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    missionStars: {},
    equippedGear: [],
    seenLessons: [],
    muted: false
  };
  var ProgressStore = class {
    data = structuredClone(DEFAULT_SAVE);
    unsubscribeAutoSave = null;
    async hydrate() {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      if (raw && typeof raw === "object") {
        this.data = {
          schemaVersion: 1,
          missionStars: raw.missionStars && typeof raw.missionStars === "object" ? { ...raw.missionStars } : {},
          equippedGear: Array.isArray(raw.equippedGear) ? raw.equippedGear : [],
          seenLessons: Array.isArray(raw.seenLessons) ? [...raw.seenLessons] : [],
          muted: Boolean(raw.muted)
        };
      }
      this.unsubscribeAutoSave = registerAutoSave(() => this.data, {
        intervalMs: 12e3,
        key: SAVE_KEY
      });
      return this.data;
    }
    getTotalStars() {
      return Object.values(this.data.missionStars).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
    }
    getMissionStars(missionId) {
      return this.data.missionStars[missionId] ?? 0;
    }
    recordMissionStars(missionId, stars) {
      const prev = this.data.missionStars[missionId] ?? 0;
      if (stars > prev) {
        this.data.missionStars[missionId] = stars;
        void saveState(SAVE_KEY, this.data);
      }
    }
    toggleGear(gearId) {
      const idx = this.data.equippedGear.indexOf(gearId);
      if (idx >= 0) {
        this.data.equippedGear.splice(idx, 1);
        void saveState(SAVE_KEY, this.data);
        return false;
      }
      this.data.equippedGear.push(gearId);
      void saveState(SAVE_KEY, this.data);
      return true;
    }
    markLessonSeen(lessonId) {
      if (!this.data.seenLessons.includes(lessonId)) {
        this.data.seenLessons.push(lessonId);
        void saveState(SAVE_KEY, this.data);
      }
    }
    hasSeenLesson(lessonId) {
      return this.data.seenLessons.includes(lessonId);
    }
    dispose() {
      this.unsubscribeAutoSave?.();
      this.unsubscribeAutoSave = null;
    }
  };

  // src/data/lessons.ts
  var LESSONS = {
    torque_basics: {
      id: "torque_basics",
      kicker: "FLIGHT ACADEMY // CONCEPT 01",
      title: "Counter-Rotating Props & Torque",
      summary: "Every spinning propeller pushes air one way\u2014and pushes the drone frame the opposite way! That twisting force is called torque. Right now, your quadcopter has 3 Clockwise (CW) motors and only 1 Counter-Clockwise (CCW) motor, so it will spin out of control!",
      whyItWorks: "Fix the wiring in the Motor Deck (bottom-left): tap motor M2 (or press key 2) to switch it to CCW. With 2 CW and 2 CCW motors on opposite corners, their twists cancel out to 0.0 N\xB7m\u2014giving you rock-steady hover!",
      realWorld: "Real-World Engineering: Helicopters need a tail rotor to fight main-rotor torque, but quadcopters cancel torque using two CW and two CCW propellers with zero extra moving parts.",
      ctaLabel: "Open Flight Controls"
    },
    differential_thrust: {
      id: "differential_thrust",
      kicker: "FLIGHT ACADEMY // CONCEPT 02",
      title: "Differential Thrust & Pitch Control",
      summary: "Quadcopters have no rudders or elevators like airplanes. Instead, the flight controller changes the speed of individual motors by tiny amounts\u2014this is called differential thrust.",
      whyItWorks: "To fly forward (right), the rear motors spin slightly faster than the front motors, tilting the nose down so part of your lift pushes you forward. Hold W / \u2191 for lift, A / D (or \u2190 / \u2192) to tilt, and Space to gently brake.",
      realWorld: "Real-World Engineering: Tiny 5%\u201315% motor RPM tweaks happen in milliseconds, letting search-and-rescue drones weave smoothly around obstacles.",
      ctaLabel: "Start Delivery Run"
    },
    instant_rewind: {
      id: "instant_rewind",
      kicker: "FLIGHT LAB TOOL // SAFETY REWIND",
      title: "Instant Time-Rewind Telemetry",
      summary: "Made a rough landing or bumped a girder? Hold or tap REWIND (key R or Backspace) to smoothly reverse the last few seconds of flight\u2014restoring your position, speed, and battery!",
      whyItWorks: "Your flight logger records 30 telemetry snapshots every second. Rewinding lets you test daring approaches and fine-tune your throttle without starting the entire mission over.",
      realWorld: "Real-World Engineering: Drone engineers use flight-log replay and hardware-in-the-loop simulators to study crashes safely before flying expensive prototypes.",
      ctaLabel: "Got It \u2014 Keep Flying"
    },
    crosswinds: {
      id: "crosswinds",
      kicker: "FLIGHT ACADEMY // CONCEPT 03",
      title: "Crosswind Zones & Vector Balance",
      summary: "Glowing wind-stream tunnels push your drone sideways or vertically. Watch the WIND telemetry readout in the top bar and the animated air streams ahead.",
      whyItWorks: "To hover steadily in a headwind, tilt slightly INTO the wind so your horizontal thrust cancels the wind push. Increase collective throttle a bit too, because tilting shares some of your upward lift!",
      realWorld: "Real-World Engineering: Medical-delivery drones automatically calculate wind vectors so they can drop supplies accurately on rooftop pads even on breezy days.",
      ctaLabel: "Enter Wind Tunnel"
    },
    battery_efficiency: {
      id: "battery_efficiency",
      kicker: "FLIGHT ACADEMY // CONCEPT 04",
      title: "Battery Power Curve & Efficiency",
      summary: "Electrical power grows much faster than thrust! Slamming full throttle uses dramatically more battery than gliding smoothly at steady hover power.",
      whyItWorks: "Keep your motors balanced (2 CW + 2 CCW), avoid steep jerky climbs, and equip any Tuning Gear you unlocked with stars in the Flight Academy to finish with high battery reserves for a 3-Star rating!",
      realWorld: "Real-World Engineering: Because power scales roughly with thrust squared, battery-efficient flight paths can double a drone\u2019s real-world delivery range.",
      ctaLabel: "Begin Efficiency Run"
    }
  };

  // src/ui/FlightHUD.ts
  var FlightHUD = class {
    root;
    scene;
    audio;
    store;
    titleEl;
    hudTopEl;
    stepBannerEl;
    hudBottomEl;
    modalHostEl;
    // Dynamic Telemetry Refs
    missionTitleEl;
    missionObjEl;
    battValEl;
    battFillEl;
    altValEl;
    tiltValEl;
    windValEl;
    muteBtnEl;
    // Wiring Deck Refs
    wiringDeckEl;
    torquePillEl;
    motorBtns = [];
    motorDirEls = [];
    motorRpmEls = [];
    isCoarsePointer = false;
    sceneReady = false;
    activeLessonId = null;
    constructor(root, scene, audio, store) {
      this.root = root;
      this.scene = scene;
      this.audio = audio;
      this.store = store;
      this.isCoarsePointer = typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: coarse)").matches);
      this.buildDOM();
      this.bindSceneEvents();
    }
    buildDOM() {
      this.root.innerHTML = "";
      this.titleEl = document.createElement("div");
      this.titleEl.className = "title-screen";
      this.titleEl.innerHTML = `
      <div class="title-card">
        <div class="title-badge">AEROSPACE ENGINEERING SIM // FLIGHT LAB</div>
        <h1 class="title-heading">QUADROTOR FLIGHT LAB</h1>
        <p class="title-sub">
          Wire counter-rotating motors to cancel torque, mix four-rotor thrust vectors,
          brave crosswind canyons, and master battery-efficient drone delivery.
        </p>
        <div class="title-actions">
          <button id="btn-start-play" class="btn btn-primary" disabled>START FLIGHT ACADEMY</button>
          <button id="btn-open-academy" class="btn" disabled>MISSIONS &amp; GEAR</button>
        </div>
        <div id="title-star-summary" class="title-stats"></div>
      </div>
    `;
      this.root.appendChild(this.titleEl);
      this.hudTopEl = document.createElement("div");
      this.hudTopEl.className = "hud-top hidden";
      this.hudTopEl.innerHTML = `
      <div class="hud-strip interactive">
        <div class="mission-tag">
          <div id="hud-mission-title" class="mission-title">M-01 // Torque &amp; Hover</div>
          <div id="hud-mission-obj" class="mission-obj">Balance motors &amp; land on Pad B</div>
        </div>
        <div class="gauge-group">
          <div class="gauge">
            <span class="gauge-label">BATTERY</span>
            <span id="g-batt" class="gauge-val">100%</span>
            <div class="battery-bar-wrap"><div id="g-batt-fill" class="battery-bar-fill"></div></div>
          </div>
          <div class="gauge">
            <span class="gauge-label">ALT</span>
            <span id="g-alt" class="gauge-val">0.0m</span>
          </div>
          <div class="gauge">
            <span class="gauge-label">TILT</span>
            <span id="g-tilt" class="gauge-val">0\xB0</span>
          </div>
          <div class="gauge">
            <span class="gauge-label">WIND</span>
            <span id="g-wind" class="gauge-val">0 m/s</span>
          </div>
        </div>
      </div>
      <div class="hud-actions interactive">
        <button id="btn-hud-academy" class="btn btn-sm" title="Missions &amp; Tuning Gear">ACADEMY</button>
        <button id="btn-hud-help" class="btn btn-sm" title="Flight Concept Guide">?</button>
        <button id="btn-hud-restart" class="btn btn-sm" title="Restart Mission">RETRY</button>
        <button id="btn-hud-mute" class="btn btn-sm" title="Toggle Audio">SFX ON</button>
      </div>
    `;
      this.root.appendChild(this.hudTopEl);
      this.stepBannerEl = document.createElement("div");
      this.stepBannerEl.className = "step-banner hidden";
      this.root.appendChild(this.stepBannerEl);
      this.hudBottomEl = document.createElement("div");
      this.hudBottomEl.className = "hud-bottom hidden";
      const labels = [
        { id: 0, name: "M1 FL", key: "1" },
        { id: 1, name: "M2 FR", key: "2" },
        { id: 2, name: "M3 RL", key: "3" },
        { id: 3, name: "M4 RR", key: "4" }
      ];
      this.hudBottomEl.innerHTML = `
      <div id="wiring-deck" class="wiring-deck interactive">
        <div class="wiring-header">
          <span class="wiring-title">MOTOR WIRING</span>
          <span id="torque-pill" class="torque-pill ok">0.0 N\xB7m OK</span>
        </div>
        <div class="motor-grid">
          ${labels.map(
        (m) => `
            <button class="motor-btn cw" data-motor="${m.id}">
              <div class="motor-row">
                <span>${m.name}</span>
                <span class="motor-dir motor-dir-cw" data-dir="${m.id}">CW \u21BB</span>
              </div>
              <div class="rpm-track"><div class="rpm-fill" data-rpm="${m.id}"></div></div>
            </button>
          `
      ).join("")}
        </div>
        <div class="wiring-hint">
          <span>Tap motor to flip CW/CCW</span>
          <span>${this.isCoarsePointer ? "2 CW + 2 CCW" : "Keys 1-4"}</span>
        </div>
      </div>

      <div class="flight-controls interactive">
        <div class="ctrl-cluster">
          <button class="ctrl-pad" data-hold="throttleUp">
            <span>LIFT</span>
            <span class="key-hint">${this.isCoarsePointer ? "\u25B2" : "W / \u2191"}</span>
          </button>
          <button class="ctrl-pad" data-hold="throttleDown">
            <span>DROP</span>
            <span class="key-hint">${this.isCoarsePointer ? "\u25BC" : "S / \u2193"}</span>
          </button>
          <button class="ctrl-pad" data-hold="hoverAssist">
            <span>HOLD</span>
            <span class="key-hint">${this.isCoarsePointer ? "HVR" : "SPC"}</span>
          </button>
        </div>
        <div class="ctrl-cluster">
          <button class="ctrl-pad" data-hold="pitchLeft">
            <span>\u25C0 LEFT</span>
            <span class="key-hint">${this.isCoarsePointer ? "TILT" : "A / \u2190"}</span>
          </button>
          <button class="ctrl-pad" data-hold="pitchRight">
            <span>RIGHT \u25B6</span>
            <span class="key-hint">${this.isCoarsePointer ? "TILT" : "D / \u2192"}</span>
          </button>
          <button class="ctrl-pad ctrl-pad-rewind" data-hold="rewind">
            <span>REWIND</span>
            <span class="key-hint">${this.isCoarsePointer ? "\u21BA" : "R"}</span>
          </button>
        </div>
      </div>
    `;
      this.root.appendChild(this.hudBottomEl);
      this.modalHostEl = document.createElement("div");
      this.root.appendChild(this.modalHostEl);
      this.missionTitleEl = this.hudTopEl.querySelector("#hud-mission-title");
      this.missionObjEl = this.hudTopEl.querySelector("#hud-mission-obj");
      this.battValEl = this.hudTopEl.querySelector("#g-batt");
      this.battFillEl = this.hudTopEl.querySelector("#g-batt-fill");
      this.altValEl = this.hudTopEl.querySelector("#g-alt");
      this.tiltValEl = this.hudTopEl.querySelector("#g-tilt");
      this.windValEl = this.hudTopEl.querySelector("#g-wind");
      this.muteBtnEl = this.hudTopEl.querySelector("#btn-hud-mute");
      this.wiringDeckEl = this.hudBottomEl.querySelector("#wiring-deck");
      this.torquePillEl = this.hudBottomEl.querySelector("#torque-pill");
      this.motorBtns = Array.from(this.hudBottomEl.querySelectorAll(".motor-btn"));
      this.motorDirEls = Array.from(this.hudBottomEl.querySelectorAll("[data-dir]"));
      this.motorRpmEls = Array.from(this.hudBottomEl.querySelectorAll("[data-rpm]"));
      const startBtn = this.titleEl.querySelector("#btn-start-play");
      const academyBtn = this.titleEl.querySelector("#btn-open-academy");
      startBtn.addEventListener("click", () => {
        if (!this.sceneReady) return;
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.hideTitle();
        this.scene.loadMission(1, true);
      });
      academyBtn.addEventListener("click", () => {
        if (!this.sceneReady) return;
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.hideTitle();
        this.openAcademyModal();
      });
      this.hudTopEl.querySelector("#btn-hud-academy").addEventListener("click", () => {
        this.audio.playClick();
        this.openAcademyModal();
      });
      this.hudTopEl.querySelector("#btn-hud-help").addEventListener("click", () => {
        this.audio.playClick();
        this.showLessonModal(this.scene.currentMission.introLessonId);
      });
      this.hudTopEl.querySelector("#btn-hud-restart").addEventListener("click", () => {
        this.audio.playClick();
        this.closeModal();
        this.scene.restartMission();
      });
      this.muteBtnEl.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.muteBtnEl.textContent = muted ? "MUTED" : "SFX ON";
      });
      this.motorBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.motor);
          this.scene.toggleMotor(idx);
        });
      });
      const holdPads = Array.from(
        this.hudBottomEl.querySelectorAll("[data-hold]")
      );
      holdPads.forEach((pad) => {
        const key = pad.dataset.hold;
        const setHeld = (val) => {
          if (key in this.scene.touchInput) {
            this.scene.touchInput[key] = val;
          }
          pad.classList.toggle("active", val);
        };
        pad.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          pad.setPointerCapture?.(e.pointerId);
          setHeld(true);
        });
        pad.addEventListener("pointerup", () => setHeld(false));
        pad.addEventListener("pointercancel", () => setHeld(false));
        pad.addEventListener("lostpointercapture", () => setHeld(false));
      });
      this.updateTitleStars();
    }
    bindSceneEvents() {
      this.scene.bus.on("scene_ready", () => {
        this.sceneReady = true;
        const startBtn = this.titleEl.querySelector("#btn-start-play");
        const academyBtn = this.titleEl.querySelector("#btn-open-academy");
        if (startBtn) startBtn.disabled = false;
        if (academyBtn) academyBtn.disabled = false;
        this.updateTitleStars();
      });
      this.scene.bus.on("mission_loaded", (mission, state) => {
        this.hudTopEl.classList.remove("hidden");
        this.hudBottomEl.classList.remove("hidden");
        this.missionTitleEl.textContent = `${mission.code} // ${mission.title}`;
        this.updateTelemetry(state, mission);
      });
      this.scene.bus.on("telemetry", (state, mission) => {
        this.updateTelemetry(state, mission);
      });
      this.scene.bus.on("show_briefing", (lessonId) => {
        this.showBriefingBanner(lessonId);
      });
      this.scene.bus.on("show_lesson", (lessonId) => {
        this.showLessonModal(lessonId);
      });
      this.scene.bus.on("crashed", (reason) => {
        this.activeBriefingId = null;
        this.stepBannerEl.className = "step-banner warn interactive";
        this.stepBannerEl.innerHTML = `
        <strong>${reason}</strong> \u2014 Hold <strong>REWIND (R)</strong> to reverse 3s or tap <strong>RETRY</strong>.
      `;
      });
      this.scene.bus.on("recovered_rewind", () => {
        this.stepBannerEl.className = "step-banner hidden";
      });
      this.scene.bus.on("mission_complete", (result) => {
        this.showCompleteModal(result);
      });
    }
    activeBriefingId = null;
    showBriefingBanner(lessonId) {
      const lesson = LESSONS[lessonId];
      if (!lesson) return;
      this.activeBriefingId = lessonId;
      this.store.markLessonSeen(lessonId);
      this.stepBannerEl.className = "step-banner briefing interactive";
      this.stepBannerEl.innerHTML = `
      <div class="briefing-row">
        <div class="briefing-text">
          <span class="briefing-tag">${lesson.title}:</span> ${lesson.whyItWorks}
        </div>
        <div class="briefing-btns">
          <button id="btn-brief-more" class="btn btn-sm">WHY?</button>
          <button id="btn-brief-ok" class="btn btn-primary btn-sm">GOT IT</button>
        </div>
      </div>
    `;
      this.stepBannerEl.querySelector("#btn-brief-more")?.addEventListener("click", () => {
        this.audio.playClick();
        this.activeBriefingId = null;
        this.showLessonModal(lessonId);
      });
      this.stepBannerEl.querySelector("#btn-brief-ok")?.addEventListener("click", () => {
        this.audio.playClick();
        this.activeBriefingId = null;
        this.stepBannerEl.className = "step-banner hidden";
      });
    }
    setHudVisible(visible) {
      this.hudTopEl.classList.toggle("hidden", !visible);
      this.hudBottomEl.classList.toggle("hidden", !visible);
      if (!visible) {
        this.stepBannerEl.classList.add("hidden");
      }
    }
    hideTitle() {
      this.titleEl.classList.add("hidden");
      this.hudTopEl.classList.remove("hidden");
      this.hudBottomEl.classList.remove("hidden");
    }
    updateTitleStars() {
      const el = this.titleEl.querySelector("#title-star-summary");
      if (!el) return;
      const total = this.store.getTotalStars();
      const maxStars = MISSIONS.length * 3;
      el.textContent = total > 0 ? `\u2605 ${total} / ${maxStars} Academy Stars Earned` : `4 Interactive Missions \u2022 K-12 Engineering Simulation`;
    }
    updateTelemetry(s, m) {
      if (!s.torqueBalanced) {
        this.missionObjEl.textContent = "Fix motor wiring (need 2 CW + 2 CCW)";
      } else if (m.cargo && !s.hasCargo) {
        this.missionObjEl.textContent = "Hover over Cargo Pod to latch";
      } else {
        this.missionObjEl.textContent = `Land gently on ${m.deliveryPad.label}`;
      }
      const batt = Math.round(s.battery);
      this.battValEl.textContent = `${batt}%`;
      this.battFillEl.style.width = `${batt}%`;
      this.battFillEl.style.backgroundColor = batt > 45 ? "#34d399" : batt > 20 ? "#fbbf24" : "#fb7185";
      this.altValEl.textContent = `${s.altitudeM.toFixed(1)}m`;
      const deg = Math.round(s.pitch * 180 / Math.PI);
      this.tiltValEl.textContent = `${deg >= 0 ? "+" : ""}${deg}\xB0`;
      const windMs = Math.round(Math.hypot(s.windX, s.windY) / 10);
      this.windValEl.textContent = windMs > 0 ? `${windMs} m/s` : "CALM";
      this.windValEl.style.color = windMs > 0 ? "#7dd3fc" : "#f1f5f9";
      this.wiringDeckEl.classList.toggle("unbalanced", !s.torqueBalanced);
      if (s.torqueBalanced) {
        this.torquePillEl.className = "torque-pill ok";
        this.torquePillEl.textContent = "0.0 N\xB7m OK";
      } else {
        const tVal = Math.abs(s.netTorque).toFixed(1);
        this.torquePillEl.className = "torque-pill bad";
        this.torquePillEl.textContent = `${tVal} N\xB7m SPIN!`;
      }
      for (let i = 0; i < 4; i++) {
        const isCw = s.motorDirs[i] === 1;
        this.motorBtns[i].classList.toggle("cw", isCw);
        this.motorBtns[i].classList.toggle("ccw", !isCw);
        this.motorDirEls[i].textContent = isCw ? "CW \u21BB" : "CCW \u21BA";
        this.motorDirEls[i].className = `motor-dir ${isCw ? "motor-dir-cw" : "motor-dir-ccw"}`;
        this.motorRpmEls[i].style.width = `${Math.round(s.motorThrottles[i] * 100)}%`;
      }
      if (s.crashed || this.activeBriefingId) {
        return;
      }
      if (s.rewinding) {
        this.stepBannerEl.className = "step-banner warn";
        this.stepBannerEl.textContent = `\u21BA REWINDING TELEMETRY (${s.rewindAvailableSec.toFixed(1)}s buffer left)`;
        return;
      }
      if (!s.torqueBalanced) {
        this.stepBannerEl.className = "step-banner warn";
        this.stepBannerEl.innerHTML = "<strong>TORQUE UNBALANCED!</strong> Tap a motor in the bottom-left deck (or press 1\u20134) until you have <strong>2 CW + 2 CCW</strong>.";
        return;
      }
      if (m.isTutorial) {
        this.stepBannerEl.className = "step-banner good";
        if (s.altitudeM < 0.8 && Math.abs(s.x - m.startX) < 120) {
          this.stepBannerEl.innerHTML = this.isCoarsePointer ? "<strong>TORQUE BALANCED!</strong> Hold <strong>LIFT</strong> to rise, then tap <strong>RIGHT \u25B6</strong> to glide to Pad B." : "<strong>TORQUE BALANCED!</strong> Hold <strong>W / \u2191</strong> to lift off, then <strong>D / \u2192</strong> to pitch forward to Pad B.";
        } else {
          this.stepBannerEl.innerHTML = "Guide the drone smoothly over the beam and touch down gently on <strong>DELIVERY PAD B</strong>.";
        }
        return;
      }
      if (m.cargo && !s.hasCargo) {
        this.stepBannerEl.className = "step-banner";
        this.stepBannerEl.textContent = "Objective: Hover close to the amber Cargo Pod to latch it magnetically.";
        return;
      }
      this.stepBannerEl.className = "step-banner hidden";
    }
    showLessonModal(lessonId) {
      const lesson = LESSONS[lessonId];
      if (!lesson) return;
      this.activeLessonId = lessonId;
      this.scene.paused = true;
      this.setHudVisible(false);
      this.store.markLessonSeen(lessonId);
      this.modalHostEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-kicker">${lesson.kicker}</div>
          <h2 class="modal-title">${lesson.title}</h2>
          <p class="modal-body">${lesson.summary}</p>
          <div class="concept-box">
            <strong>How to Fly It:</strong> ${lesson.whyItWorks}
          </div>
          <div class="concept-box realworld">
            ${lesson.realWorld}
          </div>
          <div class="modal-footer">
            <button id="btn-lesson-ok" class="btn btn-primary">${lesson.ctaLabel}</button>
          </div>
        </div>
      </div>
    `;
      this.modalHostEl.querySelector("#btn-lesson-ok").addEventListener("click", () => {
        this.audio.playClick();
        this.activeLessonId = null;
        this.closeModal();
        this.scene.paused = false;
      });
    }
    openAcademyModal() {
      this.scene.paused = true;
      this.setHudVisible(false);
      const totalStars = this.store.getTotalStars();
      const equipped = new Set(this.store.data.equippedGear);
      const missionsHtml = MISSIONS.map((m) => {
        const stars = this.store.getMissionStars(m.id);
        const starStr = "\u2605".repeat(stars) + "\u2606".repeat(3 - stars);
        return `
        <div class="academy-card">
          <div>
            <div class="academy-card-title">${m.code}: ${m.title}</div>
            <div class="academy-card-desc">${m.subtitle}</div>
            <div class="star-row">${starStr}</div>
          </div>
          <button class="btn btn-primary btn-sm" data-launch-mission="${m.id}">FLY</button>
        </div>
      `;
      }).join("");
      const gearHtml = GEAR_LIST.map((g) => {
        const unlocked = totalStars >= g.starsRequired;
        const isEq = equipped.has(g.id);
        return `
        <div class="academy-card ${unlocked ? isEq ? "equipped" : "" : "locked"}">
          <div>
            <div class="academy-card-title">${g.name} ${unlocked ? "" : `(Need \u2605${g.starsRequired})`}</div>
            <div class="academy-card-desc"><strong>${g.tagline}</strong> \u2014 ${g.description}</div>
          </div>
          ${unlocked ? `<button class="btn btn-sm ${isEq ? "btn-emerald" : ""}" data-toggle-gear="${g.id}">${isEq ? "EQUIPPED" : "EQUIP"}</button>` : `<span class="torque-pill bad">LOCKED</span>`}
        </div>
      `;
      }).join("");
      this.modalHostEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-kicker">FLIGHT ACADEMY // \u2605 ${totalStars} / ${MISSIONS.length * 3} STARS</div>
          <h2 class="modal-title">Missions &amp; Tuning Gear</h2>
          <div class="card-grid">${missionsHtml}</div>
          <div class="modal-kicker" style="margin-top:14px;">ENGINEERING UPGRADES</div>
          <div class="card-grid">${gearHtml}</div>
          <div class="modal-footer">
            <button id="btn-academy-close" class="btn">RESUME FLIGHT</button>
          </div>
        </div>
      </div>
    `;
      this.modalHostEl.querySelectorAll("[data-launch-mission]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.playClick();
          const id = Number(btn.dataset.launchMission);
          this.closeModal();
          this.scene.loadMission(id, true);
        });
      });
      this.modalHostEl.querySelectorAll("[data-toggle-gear]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.playWireToggle();
          const id = btn.dataset.toggleGear;
          this.store.toggleGear(id);
          this.scene.sim.setEquippedGear(this.store.data.equippedGear);
          this.openAcademyModal();
        });
      });
      this.modalHostEl.querySelector("#btn-academy-close").addEventListener("click", () => {
        this.audio.playClick();
        this.closeModal();
        if (this.scene.screenMode === "title") {
          this.scene.loadMission(1, true);
        } else {
          this.scene.paused = false;
        }
      });
    }
    showCompleteModal(result) {
      this.setHudVisible(false);
      const starStr = "\u2605".repeat(result.stars) + "\u2606".repeat(3 - result.stars);
      const nextMission = MISSIONS.find((m) => m.id === result.missionId + 1);
      const unlockHtml = result.newlyUnlockedGear.length > 0 ? `<div class="concept-box realworld"><strong>NEW TUNING GEAR UNLOCKED:</strong> ${result.newlyUnlockedGear.map((g) => g.name).join(", ")}! Equip it in the Flight Academy.</div>` : "";
      this.modalHostEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-kicker">DELIVERY VERIFIED // MISSION COMPLETE</div>
          <h2 class="modal-title">${this.scene.currentMission.title}</h2>
          <div class="star-row" style="font-size:32px; margin-bottom:8px;">${starStr}</div>
          <div class="summary-stats">
            <div class="stat-tile">
              <div class="stat-tile-val">${result.batteryLeft}%</div>
              <div class="stat-tile-lbl">BATTERY LEFT</div>
            </div>
            <div class="stat-tile">
              <div class="stat-tile-val">${result.elapsedSec}s</div>
              <div class="stat-tile-lbl">FLIGHT TIME</div>
            </div>
            <div class="stat-tile">
              <div class="stat-tile-val">${result.crashCount}</div>
              <div class="stat-tile-lbl">IMPACTS</div>
            </div>
          </div>
          ${unlockHtml}
          <div class="modal-footer">
            <button id="btn-comp-retry" class="btn">REPLAY</button>
            <button id="btn-comp-academy" class="btn">ACADEMY &amp; GEAR</button>
            ${nextMission ? `<button id="btn-comp-next" class="btn btn-emerald">NEXT: ${nextMission.code} \u25B6</button>` : ""}
          </div>
        </div>
      </div>
    `;
      this.modalHostEl.querySelector("#btn-comp-retry").addEventListener("click", () => {
        this.audio.playClick();
        this.closeModal();
        this.scene.restartMission();
      });
      this.modalHostEl.querySelector("#btn-comp-academy").addEventListener("click", () => {
        this.audio.playClick();
        this.openAcademyModal();
      });
      const nextBtn = this.modalHostEl.querySelector("#btn-comp-next");
      if (nextBtn && nextMission) {
        nextBtn.addEventListener("click", () => {
          this.audio.playClick();
          this.closeModal();
          this.scene.loadMission(nextMission.id, true);
        });
      }
    }
    closeModal() {
      this.modalHostEl.innerHTML = "";
      this.activeLessonId = null;
      if (this.scene.screenMode !== "title") {
        this.setHudVisible(true);
      }
    }
    isModalOpen() {
      return this.modalHostEl.childElementCount > 0 || this.activeLessonId !== null;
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
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f?.u0 === 0 && f?.v0 === 1 && f?.u1 === 1 && f?.v1 === 0;
      submitter._renderOptions.wrapFrame = !hwRepeat;
      if (hwRepeat && this.uvMatrix?.quad) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const store = new ProgressStore();
    await store.hydrate();
    const audio = new FlightAudio();
    void audio.preload();
    const flightScene = new FlightScene();
    flightScene.initServices(audio, store);
    const container = document.getElementById("game-root");
    const uiRoot = document.getElementById("ui-overlay");
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: container,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#070d16",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: (g) => {
          enableTileSpriteHardwareRepeat(g);
          const canvas = g.canvas;
          if (canvas) {
            canvas.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
            });
          }
        }
      },
      scene: [flightScene]
    });
    const hud = new FlightHUD(uiRoot, flightScene, audio, store);
    window.game = {
      get state() {
        const s = flightScene.sim?.state;
        return {
          screen: flightScene.screenMode,
          score: store.getTotalStars() * 100 + Math.round(s?.battery ?? 0),
          lives: s?.crashed ? 0 : 1,
          missionId: flightScene.currentMission.id,
          battery: Math.round(s?.battery ?? 100),
          torqueBalanced: Boolean(s?.torqueBalanced),
          netTorque: Number((s?.netTorque ?? 0).toFixed(2)),
          hasCargo: Boolean(s?.hasCargo),
          player: {
            x: Math.round(s?.x ?? 0),
            y: Math.round(s?.y ?? 0),
            vx: Math.round(s?.vx ?? 0),
            vy: Math.round(s?.vy ?? 0),
            pitch: Number((s?.pitch ?? 0).toFixed(3))
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          flightScene.stepSimulation(1 / 60);
        }
      },
      pause() {
        flightScene.paused = true;
      },
      resume() {
        flightScene.paused = false;
      },
      startMission(missionId) {
        hud.closeModal();
        flightScene.loadMission(missionId, false);
      },
      toggleMotor(index) {
        flightScene.toggleMotor(index);
      },
      rewindStep(seconds = 2) {
        flightScene.triggerRewindPulse(seconds);
      }
    };
    void game;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTV3cUtwWC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL0ZsaWdodFNjZW5lLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2RhdGEvbWlzc2lvbnMudHMiLCAiLi4vc3JjL2RhdGEvZ2Vhci50cyIsICIuLi9zcmMvcGh5c2ljcy9RdWFkY29wdGVyU2ltLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vRmxpZ2h0QXVkaW8udHMiLCAiLi4vc3JjL3N0b3JhZ2UvUHJvZ3Jlc3NTdG9yZS50cyIsICIuLi9zcmMvZGF0YS9sZXNzb25zLnRzIiwgIi4uL3NyYy91aS9GbGlnaHRIVUQudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEZsaWdodFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvRmxpZ2h0U2NlbmUnO1xuaW1wb3J0IHsgRmxpZ2h0QXVkaW8gfSBmcm9tICcuL2F1ZGlvL0ZsaWdodEF1ZGlvJztcbmltcG9ydCB7IFByb2dyZXNzU3RvcmUgfSBmcm9tICcuL3N0b3JhZ2UvUHJvZ3Jlc3NTdG9yZSc7XG5pbXBvcnQgeyBGbGlnaHRIVUQgfSBmcm9tICcuL3VpL0ZsaWdodEhVRCc7XG5cbi8vIFBoYXNlciA0IFdlYkdMMSBUaWxlU3ByaXRlIGhhcmR3YXJlIHJlcGVhdCBwYXRjaCB0byBhdm9pZCBtaXBtYXAgc2VhbXNcbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIHVua25vd24gYXMgeyByZW5kZXJOb2Rlcz86IHsgZ2V0Tm9kZT86IChrOiBzdHJpbmcpID0+IFJlY29yZDxzdHJpbmcsIHVua25vd24+IH0gfSlcbiAgICA/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJykgYXNcbiAgICB8IHsgX3JlbmRlck9wdGlvbnM6IHsgd3JhcEZyYW1lOiBib29sZWFuIH0gfVxuICAgIHwgdW5kZWZpbmVkO1xuICBjb25zdCB0ZXh0dXJlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1RleHR1cmVyVGlsZVNwcml0ZScpIGFzXG4gICAgfCB7XG4gICAgICAgIF9od1JlcGVhdFBhdGNoZWQ/OiBib29sZWFuO1xuICAgICAgICBydW46IChjdHg6IHVua25vd24sIGdvOiB7IGlzQ3JvcHBlZD86IGJvb2xlYW4gfSwgZWw6IHVua25vd24pID0+IHZvaWQ7XG4gICAgICAgIGZyYW1lPzoge1xuICAgICAgICAgIHUwOiBudW1iZXI7XG4gICAgICAgICAgdjA6IG51bWJlcjtcbiAgICAgICAgICB1MTogbnVtYmVyO1xuICAgICAgICAgIHYxOiBudW1iZXI7XG4gICAgICAgICAgc291cmNlPzogeyBnbFRleHR1cmU/OiB7IHdyYXBTOiBudW1iZXI7IHdyYXBUOiBudW1iZXIgfSB9O1xuICAgICAgICB9O1xuICAgICAgICB1dk1hdHJpeD86IHsgcXVhZDogbnVtYmVyW10gfTtcbiAgICAgIH1cbiAgICB8IHVuZGVmaW5lZDtcblxuICBpZiAoIXN1Ym1pdHRlciB8fCAhdGV4dHVyZXIgfHwgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCkgcmV0dXJuO1xuICB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkID0gdHJ1ZTtcbiAgY29uc3Qgb3JpZ1J1biA9IHRleHR1cmVyLnJ1bjtcbiAgdGV4dHVyZXIucnVuID0gZnVuY3Rpb24gKGN0eCwgZ28sIGVsKSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmPy51MCA9PT0gMCAmJlxuICAgICAgZj8udjAgPT09IDEgJiZcbiAgICAgIGY/LnUxID09PSAxICYmXG4gICAgICBmPy52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCAmJiB0aGlzLnV2TWF0cml4Py5xdWFkKSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBpZiBmb250cyBBUEkgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHN0b3JlID0gbmV3IFByb2dyZXNzU3RvcmUoKTtcbiAgYXdhaXQgc3RvcmUuaHlkcmF0ZSgpO1xuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IEZsaWdodEF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IGZsaWdodFNjZW5lID0gbmV3IEZsaWdodFNjZW5lKCk7XG4gIGZsaWdodFNjZW5lLmluaXRTZXJ2aWNlcyhhdWRpbywgc3RvcmUpO1xuXG4gIGNvbnN0IGNvbnRhaW5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLXJvb3QnKSE7XG4gIGNvbnN0IHVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1vdmVybGF5JykhO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogY29udGFpbmVyLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDcwZDE2JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IChnKSA9PiB7XG4gICAgICAgIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnKTtcbiAgICAgICAgY29uc3QgY2FudmFzID0gZy5jYW52YXM7XG4gICAgICAgIGlmIChjYW52YXMpIHtcbiAgICAgICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfSxcbiAgICBzY2VuZTogW2ZsaWdodFNjZW5lXSxcbiAgfSk7XG5cbiAgY29uc3QgaHVkID0gbmV3IEZsaWdodEhVRCh1aVJvb3QsIGZsaWdodFNjZW5lLCBhdWRpbywgc3RvcmUpO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIGNvbnN0IHMgPSBmbGlnaHRTY2VuZS5zaW0/LnN0YXRlO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc2NyZWVuOiBmbGlnaHRTY2VuZS5zY3JlZW5Nb2RlLFxuICAgICAgICBzY29yZTogc3RvcmUuZ2V0VG90YWxTdGFycygpICogMTAwICsgTWF0aC5yb3VuZChzPy5iYXR0ZXJ5ID8/IDApLFxuICAgICAgICBsaXZlczogcz8uY3Jhc2hlZCA/IDAgOiAxLFxuICAgICAgICBtaXNzaW9uSWQ6IGZsaWdodFNjZW5lLmN1cnJlbnRNaXNzaW9uLmlkLFxuICAgICAgICBiYXR0ZXJ5OiBNYXRoLnJvdW5kKHM/LmJhdHRlcnkgPz8gMTAwKSxcbiAgICAgICAgdG9ycXVlQmFsYW5jZWQ6IEJvb2xlYW4ocz8udG9ycXVlQmFsYW5jZWQpLFxuICAgICAgICBuZXRUb3JxdWU6IE51bWJlcigocz8ubmV0VG9ycXVlID8/IDApLnRvRml4ZWQoMikpLFxuICAgICAgICBoYXNDYXJnbzogQm9vbGVhbihzPy5oYXNDYXJnbyksXG4gICAgICAgIHBsYXllcjoge1xuICAgICAgICAgIHg6IE1hdGgucm91bmQocz8ueCA/PyAwKSxcbiAgICAgICAgICB5OiBNYXRoLnJvdW5kKHM/LnkgPz8gMCksXG4gICAgICAgICAgdng6IE1hdGgucm91bmQocz8udnggPz8gMCksXG4gICAgICAgICAgdnk6IE1hdGgucm91bmQocz8udnkgPz8gMCksXG4gICAgICAgICAgcGl0Y2g6IE51bWJlcigocz8ucGl0Y2ggPz8gMCkudG9GaXhlZCgzKSksXG4gICAgICAgIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGZsaWdodFNjZW5lLnN0ZXBTaW11bGF0aW9uKDEgLyA2MCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGZsaWdodFNjZW5lLnBhdXNlZCA9IHRydWU7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBmbGlnaHRTY2VuZS5wYXVzZWQgPSBmYWxzZTtcbiAgICB9LFxuICAgIHN0YXJ0TWlzc2lvbihtaXNzaW9uSWQ6IG51bWJlcikge1xuICAgICAgaHVkLmNsb3NlTW9kYWwoKTtcbiAgICAgIGZsaWdodFNjZW5lLmxvYWRNaXNzaW9uKG1pc3Npb25JZCwgZmFsc2UpO1xuICAgIH0sXG4gICAgdG9nZ2xlTW90b3IoaW5kZXg6IG51bWJlcikge1xuICAgICAgZmxpZ2h0U2NlbmUudG9nZ2xlTW90b3IoaW5kZXgpO1xuICAgIH0sXG4gICAgcmV3aW5kU3RlcChzZWNvbmRzID0gMi4wKSB7XG4gICAgICBmbGlnaHRTY2VuZS50cmlnZ2VyUmV3aW5kUHVsc2Uoc2Vjb25kcyk7XG4gICAgfSxcbiAgfTtcblxuICB2b2lkIGdhbWU7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IE1JU1NJT05TIH0gZnJvbSAnLi4vZGF0YS9taXNzaW9ucyc7XG5pbXBvcnQgeyBHRUFSX0xJU1QgfSBmcm9tICcuLi9kYXRhL2dlYXInO1xuaW1wb3J0IHsgUXVhZGNvcHRlclNpbSB9IGZyb20gJy4uL3BoeXNpY3MvUXVhZGNvcHRlclNpbSc7XG5pbXBvcnQgeyBGbGlnaHRBdWRpbyB9IGZyb20gJy4uL2F1ZGlvL0ZsaWdodEF1ZGlvJztcbmltcG9ydCB7IFByb2dyZXNzU3RvcmUgfSBmcm9tICcuLi9zdG9yYWdlL1Byb2dyZXNzU3RvcmUnO1xuaW1wb3J0IHsgRmxpZ2h0SW5wdXQsIE1pc3Npb25EZWYsIE1pc3Npb25SZXN1bHQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBXaW5kUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgbGVuOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIHpvbmVJZHg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEZsaWdodFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHVibGljIGJ1cyA9IG5ldyBFdmVudEVtaXR0ZXIoKTtcbiAgcHVibGljIHNpbSE6IFF1YWRjb3B0ZXJTaW07XG4gIHB1YmxpYyBhdWRpbyE6IEZsaWdodEF1ZGlvO1xuICBwdWJsaWMgc3RvcmUhOiBQcm9ncmVzc1N0b3JlO1xuXG4gIHB1YmxpYyBzY3JlZW5Nb2RlOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyB8ICdjb21wbGV0ZScgPSAndGl0bGUnO1xuICBwdWJsaWMgY3VycmVudE1pc3Npb246IE1pc3Npb25EZWYgPSBNSVNTSU9OU1swXTtcbiAgcHVibGljIHBhdXNlZCA9IGZhbHNlO1xuXG4gIC8vIElucHV0IHN0YXRlc1xuICBwcml2YXRlIGtleXMhOiB7XG4gICAgdzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHM6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgZDogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICB1cDogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBkb3duOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIGxlZnQ6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgcmlnaHQ6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgc3BhY2U6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgcjogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBiYWNrc3BhY2U6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgb25lOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHR3bzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICB0aHJlZTogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBmb3VyOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICB9O1xuXG4gIHB1YmxpYyB0b3VjaElucHV0OiBGbGlnaHRJbnB1dCA9IHtcbiAgICB0aHJvdHRsZVVwOiBmYWxzZSxcbiAgICB0aHJvdHRsZURvd246IGZhbHNlLFxuICAgIHBpdGNoTGVmdDogZmFsc2UsXG4gICAgcGl0Y2hSaWdodDogZmFsc2UsXG4gICAgaG92ZXJBc3Npc3Q6IGZhbHNlLFxuICAgIHJld2luZDogZmFsc2UsXG4gIH07XG5cbiAgLy8gVmlzdWFsIG9iamVjdHNcbiAgcHJpdmF0ZSBiZ1RpbGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSBncmlkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHdpbmRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdHJhaWxHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZHJvbmVPdmVybGF5R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGRyb25lU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNhcmdvU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHdvcmxkR3JvdXAhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JvdXA7XG4gIHByaXZhdGUgd29ybGRMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSB3aW5kUGFydGljbGVzOiBXaW5kUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHJvdG9yUGhhc2UgPSAwO1xuICBwcml2YXRlIGh1ZEVtaXRBY2N1bSA9IDA7XG4gIHByaXZhdGUgc2hvd25SZXdpbmRMZXNzb24gPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcignRmxpZ2h0U2NlbmUnKTtcbiAgfVxuXG4gIHB1YmxpYyBpbml0U2VydmljZXMoYXVkaW86IEZsaWdodEF1ZGlvLCBzdG9yZTogUHJvZ3Jlc3NTdG9yZSk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLnN0b3JlID0gc3RvcmU7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2hhbmdhcl9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvaGFuZ2FyX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZHJvbmVfY2hhc3NpcycsICdhc3NldHMvc3ByaXRlcy9kcm9uZV9jaGFzc2lzLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2FyZ29fcG9kJywgJ2Fzc2V0cy9zcHJpdGVzL2NhcmdvX3BvZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2xhbmRpbmdfcGFkJywgJ2Fzc2V0cy9zcHJpdGVzL2xhbmRpbmdfcGFkLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnb2JzdGFjbGVfYmVhbScsICdhc3NldHMvc3ByaXRlcy9vYnN0YWNsZV9iZWFtLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbk1vZGUgPSAndGl0bGUnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG5cbiAgICB0aGlzLnNpbSA9IG5ldyBRdWFkY29wdGVyU2ltKFxuICAgICAgdGhpcy5jdXJyZW50TWlzc2lvbixcbiAgICAgIHRoaXMuc3RvcmUgPyB0aGlzLnN0b3JlLmRhdGEuZXF1aXBwZWRHZWFyIDogW10sXG4gICAgICB7XG4gICAgICAgIG9uQ2FyZ29QaWNrdXA6ICgpID0+IHtcbiAgICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5UGlja3VwKCk7XG4gICAgICAgICAgdGhpcy5idXMuZW1pdCgnY2FyZ29fcGlja3VwJyk7XG4gICAgICAgIH0sXG4gICAgICAgIG9uQ29sbGlzaW9uOiAoaGFyZCkgPT4ge1xuICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXlDb2xsaXNpb24oaGFyZCk7XG4gICAgICAgICAgaWYgKGhhcmQpIHtcbiAgICAgICAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE4MCwgMC4wMDcpO1xuICAgICAgICAgICAgdGhpcy5zY3JlZW5Nb2RlID0gJ2dhbWVvdmVyJztcbiAgICAgICAgICAgIHRoaXMuYnVzLmVtaXQoJ2NyYXNoZWQnLCB0aGlzLnNpbS5zdGF0ZS5jcmFzaFJlYXNvbik7XG4gICAgICAgICAgICBpZiAoIXRoaXMuc2hvd25SZXdpbmRMZXNzb24gJiYgIXRoaXMuc3RvcmU/Lmhhc1NlZW5MZXNzb24oJ2luc3RhbnRfcmV3aW5kJykpIHtcbiAgICAgICAgICAgICAgdGhpcy5zaG93blJld2luZExlc3NvbiA9IHRydWU7XG4gICAgICAgICAgICAgIHRoaXMuc3RvcmU/Lm1hcmtMZXNzb25TZWVuKCdpbnN0YW50X3Jld2luZCcpO1xuICAgICAgICAgICAgICB0aGlzLmJ1cy5lbWl0KCdzaG93X2JyaWVmaW5nJywgJ2luc3RhbnRfcmV3aW5kJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICBvblRvcnF1ZUJhbGFuY2VkOiAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5hdWRpbz8ucGxheUJhbGFuY2VkKCk7XG4gICAgICAgICAgdGhpcy5idXMuZW1pdCgndG9ycXVlX2JhbGFuY2VkJyk7XG4gICAgICAgIH0sXG4gICAgICAgIG9uRW50ZXJXaW5kOiAoKSA9PiB7XG4gICAgICAgICAgaWYgKCF0aGlzLnN0b3JlPy5oYXNTZWVuTGVzc29uKCdjcm9zc3dpbmRzJykpIHtcbiAgICAgICAgICAgIHRoaXMuc3RvcmU/Lm1hcmtMZXNzb25TZWVuKCdjcm9zc3dpbmRzJyk7XG4gICAgICAgICAgICB0aGlzLmJ1cy5lbWl0KCdzaG93X2JyaWVmaW5nJywgJ2Nyb3Nzd2luZHMnKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIG9uTWlzc2lvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVNaXNzaW9uQ29tcGxldGUoKTtcbiAgICAgICAgfSxcbiAgICAgIH1cbiAgICApO1xuXG4gICAgLy8gUGFyYWxsYXggSGFuZ2FyIEJhY2tkcm9wIChUaWxlU3ByaXRlIHdpdGggaGFyZHdhcmUgcmVwZWF0IHBhdGNoKVxuICAgIHRoaXMuYmdUaWxlID0gdGhpcy5hZGRcbiAgICAgIC50aWxlU3ByaXRlKDAsIDAsIHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0LCAnaGFuZ2FyX2JnJylcbiAgICAgIC5zZXRPcmlnaW4oMCwgMClcbiAgICAgIC5zZXRTY3JvbGxGYWN0b3IoMClcbiAgICAgIC5zZXREZXB0aCgwKVxuICAgICAgLnNldFRpbnQoMHhjOGRjZjApO1xuXG4gICAgLy8gRW5naW5lZXJpbmcgVGVsZW1ldHJ5IEdyaWQgT3ZlcmxheVxuICAgIHRoaXMuZ3JpZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMSk7XG4gICAgdGhpcy53aW5kR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzKTtcbiAgICB0aGlzLnRyYWlsR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLndvcmxkR3JvdXAgPSB0aGlzLmFkZC5ncm91cCgpO1xuXG4gICAgLy8gQ2FyZ28gUG9kIFNwcml0ZVxuICAgIHRoaXMuY2FyZ29TcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdjYXJnb19wb2QnKVxuICAgICAgLnNldFNjYWxlKDAuMjIpXG4gICAgICAuc2V0RGVwdGgoNik7XG5cbiAgICAvLyBEcm9uZSBDaGFzc2lzIFNwcml0ZSAoNTEyeDI1NiAtPiBzY2FsZSAwLjI0ID0gfjEyM3g2MXB4KVxuICAgIHRoaXMuZHJvbmVTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHRoaXMuY3VycmVudE1pc3Npb24uc3RhcnRYLCB0aGlzLmN1cnJlbnRNaXNzaW9uLnN0YXJ0WSwgJ2Ryb25lX2NoYXNzaXMnKVxuICAgICAgLnNldFNjYWxlKDAuMjQpXG4gICAgICAuc2V0RGVwdGgoNyk7XG5cbiAgICAvLyBHbG93aW5nIFJvdG9yIFRocnVzdCBSaW5ncywgUHJvcCBCbHVyICYgVG9ycXVlIFZlY3RvciBBcnJvd3NcbiAgICB0aGlzLmRyb25lT3ZlcmxheUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOCk7XG5cbiAgICAvLyBTZXR1cCBLZXlib2FyZFxuICAgIGlmICh0aGlzLmlucHV0LmtleWJvYXJkKSB7XG4gICAgICB0aGlzLmtleXMgPSB7XG4gICAgICAgIHc6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5XKSxcbiAgICAgICAgYTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkEpLFxuICAgICAgICBzOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuUyksXG4gICAgICAgIGQ6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5EKSxcbiAgICAgICAgdXA6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5VUCksXG4gICAgICAgIGRvd246IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5ET1dOKSxcbiAgICAgICAgbGVmdDogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkxFRlQpLFxuICAgICAgICByaWdodDogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlJJR0hUKSxcbiAgICAgICAgc3BhY2U6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5TUEFDRSksXG4gICAgICAgIHI6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5SKSxcbiAgICAgICAgYmFja3NwYWNlOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuQkFDS1NQQUNFKSxcbiAgICAgICAgb25lOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuT05FKSxcbiAgICAgICAgdHdvOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVFdPKSxcbiAgICAgICAgdGhyZWU6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5USFJFRSksXG4gICAgICAgIGZvdXI6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5GT1VSKSxcbiAgICAgIH07XG5cbiAgICAgIHRoaXMua2V5cy5vbmUub24oJ2Rvd24nLCAoKSA9PiB0aGlzLnRvZ2dsZU1vdG9yKDApKTtcbiAgICAgIHRoaXMua2V5cy50d28ub24oJ2Rvd24nLCAoKSA9PiB0aGlzLnRvZ2dsZU1vdG9yKDEpKTtcbiAgICAgIHRoaXMua2V5cy50aHJlZS5vbignZG93bicsICgpID0+IHRoaXMudG9nZ2xlTW90b3IoMikpO1xuICAgICAgdGhpcy5rZXlzLmZvdXIub24oJ2Rvd24nLCAoKSA9PiB0aGlzLnRvZ2dsZU1vdG9yKDMpKTtcbiAgICB9XG5cbiAgICB0aGlzLmJ1aWxkTWlzc2lvbldvcmxkKHRoaXMuY3VycmVudE1pc3Npb24pO1xuICAgIHRoaXMuYXBwbHlSZXNwb25zaXZlTGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMub25SZXNpemUsIHRoaXMpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMub25SZXNpemUsIHRoaXMpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idXMuZW1pdCgnc2NlbmVfcmVhZHknKTtcbiAgfVxuXG4gIHByaXZhdGUgb25SZXNpemUoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpOiB2b2lkIHtcbiAgICB0aGlzLmFwcGx5UmVzcG9uc2l2ZUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlSZXNwb25zaXZlTGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJnVGlsZSkgcmV0dXJuO1xuICAgIHRoaXMuYmdUaWxlLnNldFNpemUodywgaCk7XG4gICAgY29uc3Qgc2NhbGVZID0gaCAvIDEwMjQ7XG4gICAgdGhpcy5iZ1RpbGUuc2V0VGlsZVNjYWxlKHNjYWxlWSwgc2NhbGVZKTtcblxuICAgIGNvbnN0IGNhbSA9IHRoaXMuY2FtZXJhcy5tYWluO1xuICAgIGlmIChjYW0pIHtcbiAgICAgIC8vIEZpdCB2ZXJ0aWNhbCB3b3JsZCBoZWlnaHQgY29tZm9ydGFibHkgYWNyb3NzIGRlc2t0b3AgJiBwb3J0cmFpdC9sYW5kc2NhcGUgcGhvbmVzXG4gICAgICBjb25zdCB0YXJnZXRab29tID0gUGhhc2VyLk1hdGguQ2xhbXAoaCAvIHRoaXMuY3VycmVudE1pc3Npb24ud29ybGRIZWlnaHQsIDAuNTgsIDEuMTUpO1xuICAgICAgY2FtLnNldFpvb20odGFyZ2V0Wm9vbSk7XG4gICAgICBjYW0uc2V0Qm91bmRzKDAsIDAsIHRoaXMuY3VycmVudE1pc3Npb24ud29ybGRXaWR0aCwgdGhpcy5jdXJyZW50TWlzc2lvbi53b3JsZEhlaWdodCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGxvYWRNaXNzaW9uKG1pc3Npb25JZDogbnVtYmVyLCBzaG93TGVzc29uID0gdHJ1ZSk6IHZvaWQge1xuICAgIGNvbnN0IGZvdW5kID0gTUlTU0lPTlMuZmluZCgobSkgPT4gbS5pZCA9PT0gbWlzc2lvbklkKSA/PyBNSVNTSU9OU1swXTtcbiAgICB0aGlzLmN1cnJlbnRNaXNzaW9uID0gZm91bmQ7XG4gICAgdGhpcy5zaW0uc2V0RXF1aXBwZWRHZWFyKHRoaXMuc3RvcmUgPyB0aGlzLnN0b3JlLmRhdGEuZXF1aXBwZWRHZWFyIDogW10pO1xuICAgIHRoaXMuc2ltLnJlc2V0KGZvdW5kKTtcbiAgICB0aGlzLnNjcmVlbk1vZGUgPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcblxuICAgIHRoaXMuYnVpbGRNaXNzaW9uV29ybGQoZm91bmQpO1xuICAgIHRoaXMuYXBwbHlSZXNwb25zaXZlTGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5jZW50ZXJPbihmb3VuZC5zdGFydFggKyAxMjAsIGZvdW5kLnN0YXJ0WSAtIDYwKTtcblxuICAgIHRoaXMuYnVzLmVtaXQoJ21pc3Npb25fbG9hZGVkJywgZm91bmQsIHRoaXMuc2ltLnN0YXRlKTtcblxuICAgIGlmIChzaG93TGVzc29uICYmIGZvdW5kLmludHJvTGVzc29uSWQpIHtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3Nob3dfYnJpZWZpbmcnLCBmb3VuZC5pbnRyb0xlc3NvbklkKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzdGFydE1pc3Npb24oKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkTWlzc2lvbih0aGlzLmN1cnJlbnRNaXNzaW9uLmlkLCBmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTW90b3IoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgIT09ICdwbGF5aW5nJyAmJiB0aGlzLnNjcmVlbk1vZGUgIT09ICdnYW1lb3ZlcicpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5V2lyZVRvZ2dsZSgpO1xuICAgIHRoaXMuc2ltLnRvZ2dsZU1vdG9yRGlyKGluZGV4KTtcbiAgICB0aGlzLmJ1cy5lbWl0KCd0ZWxlbWV0cnknLCB0aGlzLnNpbS5zdGF0ZSwgdGhpcy5jdXJyZW50TWlzc2lvbik7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclJld2luZFB1bHNlKHNlY29uZHMgPSAyLjApOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaW0uaGlzdG9yeS5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5UmV3aW5kKCk7XG4gICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiAzMCkpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHMgJiYgdGhpcy5zaW0uaGlzdG9yeS5sZW5ndGggPiAwOyBpKyspIHtcbiAgICAgIHRoaXMuc2ltLnN0ZXAoMSAvIDYwLCB7XG4gICAgICAgIHRocm90dGxlVXA6IGZhbHNlLFxuICAgICAgICB0aHJvdHRsZURvd246IGZhbHNlLFxuICAgICAgICBwaXRjaExlZnQ6IGZhbHNlLFxuICAgICAgICBwaXRjaFJpZ2h0OiBmYWxzZSxcbiAgICAgICAgaG92ZXJBc3Npc3Q6IGZhbHNlLFxuICAgICAgICByZXdpbmQ6IHRydWUsXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5zaW0uc3RhdGUucmV3aW5kaW5nID0gZmFsc2U7XG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5zY3JlZW5Nb2RlID0gJ3BsYXlpbmcnO1xuICAgIH1cbiAgICB0aGlzLmJ1cy5lbWl0KCd0ZWxlbWV0cnknLCB0aGlzLnNpbS5zdGF0ZSwgdGhpcy5jdXJyZW50TWlzc2lvbik7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkTWlzc2lvbldvcmxkKG06IE1pc3Npb25EZWYpOiB2b2lkIHtcbiAgICB0aGlzLndvcmxkR3JvdXAuY2xlYXIodHJ1ZSwgdHJ1ZSk7XG4gICAgZm9yIChjb25zdCBsYmwgb2YgdGhpcy53b3JsZExhYmVscykgbGJsLmRlc3Ryb3koKTtcbiAgICB0aGlzLndvcmxkTGFiZWxzID0gW107XG5cbiAgICAvLyBEcmF3IEJsdWVwcmludCBUZWxlbWV0cnkgRmxvb3IgJiBHcmlkXG4gICAgdGhpcy5ncmlkR2Z4LmNsZWFyKCk7XG4gICAgY29uc3QgZmxvb3JZID0gbS53b3JsZEhlaWdodCAtIDU0O1xuICAgIHRoaXMuZ3JpZEdmeC5saW5lU3R5bGUoMSwgMHgzOGJkZjgsIDAuMTIpO1xuICAgIGZvciAobGV0IGd4ID0gMDsgZ3ggPD0gbS53b3JsZFdpZHRoOyBneCArPSA4MCkge1xuICAgICAgdGhpcy5ncmlkR2Z4LmxpbmVCZXR3ZWVuKGd4LCA0MCwgZ3gsIGZsb29yWSk7XG4gICAgfVxuICAgIGZvciAobGV0IGd5ID0gNDA7IGd5IDw9IGZsb29yWTsgZ3kgKz0gODApIHtcbiAgICAgIHRoaXMuZ3JpZEdmeC5saW5lQmV0d2VlbigwLCBneSwgbS53b3JsZFdpZHRoLCBneSk7XG4gICAgfVxuICAgIC8vIEhhbmdhciBEZWNrIEZsb29yIFBsYXRlXG4gICAgdGhpcy5ncmlkR2Z4LmZpbGxTdHlsZSgweDBiMTUyNCwgMC45Mik7XG4gICAgdGhpcy5ncmlkR2Z4LmZpbGxSZWN0KDAsIGZsb29yWSwgbS53b3JsZFdpZHRoLCBtLndvcmxkSGVpZ2h0IC0gZmxvb3JZICsgMjApO1xuICAgIHRoaXMuZ3JpZEdmeC5saW5lU3R5bGUoMiwgMHgzOGJkZjgsIDAuNTUpO1xuICAgIHRoaXMuZ3JpZEdmeC5saW5lQmV0d2VlbigwLCBmbG9vclksIG0ud29ybGRXaWR0aCwgZmxvb3JZKTtcblxuICAgIC8vIFN0YXJ0ICYgRGVsaXZlcnkgTGFuZGluZyBQYWRzXG4gICAgY29uc3QgYWRkUGFkID0gKHBhZDogTWlzc2lvbkRlZlsnc3RhcnRQYWQnXSwgaXNHb2FsOiBib29sZWFuKSA9PiB7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UocGFkLngsIHBhZC55LCAnbGFuZGluZ19wYWQnKVxuICAgICAgICAuc2V0RGlzcGxheVNpemUocGFkLndpZHRoLCA1NClcbiAgICAgICAgLnNldERlcHRoKDQpO1xuICAgICAgaWYgKGlzR29hbCkge1xuICAgICAgICBzcHJpdGUuc2V0VGludCgweGE3ZjNkMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzcHJpdGUuc2V0VGludCgweGJhZTZmZCk7XG4gICAgICB9XG4gICAgICB0aGlzLndvcmxkR3JvdXAuYWRkKHNwcml0ZSk7XG5cbiAgICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQocGFkLngsIHBhZC55ICsgMzIsIHBhZC5sYWJlbCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6IGlzR29hbCA/ICcjMzRkMzk5JyA6ICcjMzhiZGY4JyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDcsMTMsMjIsMC43OCknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDUpO1xuICAgICAgdGhpcy53b3JsZExhYmVscy5wdXNoKGxhYmVsKTtcbiAgICB9O1xuXG4gICAgYWRkUGFkKG0uc3RhcnRQYWQsIGZhbHNlKTtcbiAgICBhZGRQYWQobS5kZWxpdmVyeVBhZCwgdHJ1ZSk7XG5cbiAgICAvLyBPYnN0YWNsZSBTdGVlbCBCZWFtc1xuICAgIGZvciAoY29uc3Qgb2JzIG9mIG0ub2JzdGFjbGVzKSB7XG4gICAgICBjb25zdCBiZWFtID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKG9icy54LCBvYnMueSwgJ29ic3RhY2xlX2JlYW0nKVxuICAgICAgICAuc2V0RGlzcGxheVNpemUob2JzLncsIG9icy5oKVxuICAgICAgICAuc2V0RGVwdGgoNCk7XG4gICAgICB0aGlzLndvcmxkR3JvdXAuYWRkKGJlYW0pO1xuXG4gICAgICBpZiAob2JzLmxhYmVsKSB7XG4gICAgICAgIGNvbnN0IGxibCA9IHRoaXMuYWRkXG4gICAgICAgICAgLnRleHQob2JzLngsIG9icy55IC0gb2JzLmggKiAwLjUgLSAxNCwgb2JzLmxhYmVsLCB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2UgTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgICBjb2xvcjogJyNmYmJmMjQnLFxuICAgICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSg3LDEzLDIyLDAuNzUpJyxcbiAgICAgICAgICAgIHBhZGRpbmc6IHsgeDogNCwgeTogMiB9LFxuICAgICAgICAgIH0pXG4gICAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgICAgLnNldERlcHRoKDUpO1xuICAgICAgICB0aGlzLndvcmxkTGFiZWxzLnB1c2gobGJsKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBXaW5kIFpvbmUgTGFiZWxzICYgU3RyZWFtIFBhcnRpY2xlc1xuICAgIHRoaXMud2luZFBhcnRpY2xlcyA9IFtdO1xuICAgIG0ud2luZFpvbmVzLmZvckVhY2goKHd6LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGxibCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KHd6LnggKyB3ei53ICogMC41LCB3ei55ICsgMjIsIGBcdTIyNDggJHt3ei5sYWJlbH1gLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlIE1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBjb2xvcjogJyM3ZGQzZmMnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoOCwyNCw0MiwwLjgyKScsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA4LCB5OiAzIH0sXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0RGVwdGgoNCk7XG4gICAgICB0aGlzLndvcmxkTGFiZWxzLnB1c2gobGJsKTtcblxuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyMDsgaSsrKSB7XG4gICAgICAgIHRoaXMud2luZFBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgICB4OiB3ei54ICsgTWF0aC5yYW5kb20oKSAqIHd6LncsXG4gICAgICAgICAgeTogd3oueSArIE1hdGgucmFuZG9tKCkgKiB3ei5oLFxuICAgICAgICAgIGxlbjogMjIgKyBNYXRoLnJhbmRvbSgpICogMjgsXG4gICAgICAgICAgc3BlZWQ6IDAuNzUgKyBNYXRoLnJhbmRvbSgpICogMC41NSxcbiAgICAgICAgICB6b25lSWR4OiBpZHgsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gQ2FyZ28gVmlzaWJpbGl0eVxuICAgIHRoaXMuY2FyZ29TcHJpdGUuc2V0VmlzaWJsZShCb29sZWFuKG0uY2FyZ28pKTtcbiAgICBpZiAobS5jYXJnbykge1xuICAgICAgdGhpcy5jYXJnb1Nwcml0ZS5zZXRQb3NpdGlvbihtLmNhcmdvLngsIG0uY2FyZ28ueSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVNaXNzaW9uQ29tcGxldGUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ2NvbXBsZXRlJykgcmV0dXJuO1xuICAgIHRoaXMuc2NyZWVuTW9kZSA9ICdjb21wbGV0ZSc7XG4gICAgdGhpcy5hdWRpbz8ucGxheVN1Y2Nlc3MoKTtcblxuICAgIGNvbnN0IHMgPSB0aGlzLnNpbS5zdGF0ZTtcbiAgICBjb25zdCBtID0gdGhpcy5jdXJyZW50TWlzc2lvbjtcbiAgICBsZXQgc3RhcnMgPSAxO1xuICAgIGlmIChzLmJhdHRlcnkgPj0gbS5zdGFyMkJhdHRlcnkgJiYgcy5lbGFwc2VkU2VjIDw9IG0ucGFyVGltZVNlYyAqIDEuNDUpIHtcbiAgICAgIHN0YXJzID0gMjtcbiAgICB9XG4gICAgaWYgKHMuYmF0dGVyeSA+PSBtLnN0YXIzQmF0dGVyeSAmJiBzLmNyYXNoQ291bnQgPT09IDApIHtcbiAgICAgIHN0YXJzID0gMztcbiAgICB9XG5cbiAgICBjb25zdCBwcmV2VG90YWwgPSB0aGlzLnN0b3JlID8gdGhpcy5zdG9yZS5nZXRUb3RhbFN0YXJzKCkgOiAwO1xuICAgIHRoaXMuc3RvcmU/LnJlY29yZE1pc3Npb25TdGFycyhtLmlkLCBzdGFycyk7XG4gICAgY29uc3QgbmV3VG90YWwgPSB0aGlzLnN0b3JlID8gdGhpcy5zdG9yZS5nZXRUb3RhbFN0YXJzKCkgOiBzdGFycztcblxuICAgIGNvbnN0IG5ld2x5VW5sb2NrZWRHZWFyID0gR0VBUl9MSVNULmZpbHRlcihcbiAgICAgIChnKSA9PiBnLnN0YXJzUmVxdWlyZWQgPiBwcmV2VG90YWwgJiYgZy5zdGFyc1JlcXVpcmVkIDw9IG5ld1RvdGFsXG4gICAgKTtcblxuICAgIGNvbnN0IHJlc3VsdDogTWlzc2lvblJlc3VsdCA9IHtcbiAgICAgIG1pc3Npb25JZDogbS5pZCxcbiAgICAgIHN0YXJzLFxuICAgICAgYmF0dGVyeUxlZnQ6IE1hdGgucm91bmQocy5iYXR0ZXJ5KSxcbiAgICAgIGVsYXBzZWRTZWM6IE51bWJlcihzLmVsYXBzZWRTZWMudG9GaXhlZCgxKSksXG4gICAgICBjcmFzaENvdW50OiBzLmNyYXNoQ291bnQsXG4gICAgICBuZXdseVVubG9ja2VkR2VhcixcbiAgICB9O1xuXG4gICAgdGhpcy5idXMuZW1pdCgnbWlzc2lvbl9jb21wbGV0ZScsIHJlc3VsdCk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxJbnB1dCgpOiBGbGlnaHRJbnB1dCB7XG4gICAgY29uc3QgayA9IHRoaXMua2V5cztcbiAgICBsZXQgYW5hbG9nVGhyb3R0bGUgPSAwO1xuICAgIGxldCBhbmFsb2dQaXRjaCA9IDA7XG4gICAgbGV0IGdwUmV3aW5kID0gZmFsc2U7XG4gICAgbGV0IGdwSG92ZXIgPSBmYWxzZTtcblxuICAgIC8vIEhhcmR3YXJlIEdhbWVwYWQgU3VwcG9ydFxuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMgPyBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKSA6IFtdO1xuICAgIGNvbnN0IGdwID0gcGFkc1swXTtcbiAgICBpZiAoZ3ApIHtcbiAgICAgIGlmIChNYXRoLmFicyhncC5heGVzWzFdKSA+IDAuMTQpIGFuYWxvZ1Rocm90dGxlID0gLWdwLmF4ZXNbMV07XG4gICAgICBjb25zdCBzdGlja1ggPSBNYXRoLmFicyhncC5heGVzWzJdID8/IDApID4gMC4xNCA/IGdwLmF4ZXNbMl0gOiBncC5heGVzWzBdO1xuICAgICAgaWYgKE1hdGguYWJzKHN0aWNrWCkgPiAwLjE0KSBhbmFsb2dQaXRjaCA9IHN0aWNrWDtcbiAgICAgIGdwUmV3aW5kID0gQm9vbGVhbihncC5idXR0b25zWzJdPy5wcmVzc2VkIHx8IGdwLmJ1dHRvbnNbNF0/LnByZXNzZWQpO1xuICAgICAgZ3BIb3ZlciA9IEJvb2xlYW4oZ3AuYnV0dG9uc1swXT8ucHJlc3NlZCk7XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIHRocm90dGxlVXA6IEJvb2xlYW4oaz8udy5pc0Rvd24gfHwgaz8udXAuaXNEb3duIHx8IHRoaXMudG91Y2hJbnB1dC50aHJvdHRsZVVwKSxcbiAgICAgIHRocm90dGxlRG93bjogQm9vbGVhbihrPy5zLmlzRG93biB8fCBrPy5kb3duLmlzRG93biB8fCB0aGlzLnRvdWNoSW5wdXQudGhyb3R0bGVEb3duKSxcbiAgICAgIHBpdGNoTGVmdDogQm9vbGVhbihrPy5hLmlzRG93biB8fCBrPy5sZWZ0LmlzRG93biB8fCB0aGlzLnRvdWNoSW5wdXQucGl0Y2hMZWZ0KSxcbiAgICAgIHBpdGNoUmlnaHQ6IEJvb2xlYW4oaz8uZC5pc0Rvd24gfHwgaz8ucmlnaHQuaXNEb3duIHx8IHRoaXMudG91Y2hJbnB1dC5waXRjaFJpZ2h0KSxcbiAgICAgIGhvdmVyQXNzaXN0OiBCb29sZWFuKGs/LnNwYWNlLmlzRG93biB8fCB0aGlzLnRvdWNoSW5wdXQuaG92ZXJBc3Npc3QgfHwgZ3BIb3ZlciksXG4gICAgICByZXdpbmQ6IEJvb2xlYW4oaz8uci5pc0Rvd24gfHwgaz8uYmFja3NwYWNlLmlzRG93biB8fCB0aGlzLnRvdWNoSW5wdXQucmV3aW5kIHx8IGdwUmV3aW5kKSxcbiAgICAgIGFuYWxvZ1Rocm90dGxlLFxuICAgICAgYW5hbG9nUGl0Y2gsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3RpdGxlJykge1xuICAgICAgLy8gR2VudGxlIGxpdmUgYW5pbWF0ZWQgaG92ZXIgZGVtbyBiZWhpbmQgdGhlIHRpdGxlIG92ZXJsYXlcbiAgICAgIGNvbnN0IHQgPSB0aGlzLnRpbWUubm93ICogMC4wMDI7XG4gICAgICB0aGlzLnNpbS5zdGF0ZS54ID0gdGhpcy5jdXJyZW50TWlzc2lvbi5zdGFydFggKyAxNjAgKyBNYXRoLnNpbih0ICogMC42KSAqIDg1O1xuICAgICAgdGhpcy5zaW0uc3RhdGUueSA9IHRoaXMuY3VycmVudE1pc3Npb24uc3RhcnRZIC0gMTIwICsgTWF0aC5zaW4odCAqIDEuNCkgKiAxODtcbiAgICAgIHRoaXMuc2ltLnN0YXRlLnBpdGNoID0gTWF0aC5jb3ModCAqIDAuNikgKiAwLjE0O1xuICAgICAgdGhpcy5zaW0uc3RhdGUubW90b3JUaHJvdHRsZXMgPSBbMC41NSwgMC41NSwgMC41OCwgMC41OF07XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5jZW50ZXJPbih0aGlzLnNpbS5zdGF0ZS54LCB0aGlzLnNpbS5zdGF0ZS55ICsgMjApO1xuICAgICAgdGhpcy5yZW5kZXJXb3JsZFZpc3VhbHMoZHQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5hdWRpbz8udXBkYXRlVGVsZW1ldHJ5U291bmQoMCwgMCwgZmFsc2UpO1xuICAgICAgdGhpcy5yZW5kZXJXb3JsZFZpc3VhbHMoZHQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGlucHV0ID0gdGhpcy5wb2xsSW5wdXQoKTtcbiAgICBpZiAoaW5wdXQucmV3aW5kICYmIHRoaXMuc2ltLmhpc3RvcnkubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheVJld2luZCgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICB0aGlzLnNjcmVlbk1vZGUgPSAncGxheWluZyc7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ3JlY292ZXJlZF9yZXdpbmQnKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnNpbS5zdGVwKGR0LCBpbnB1dCk7XG5cbiAgICBjb25zdCBzID0gdGhpcy5zaW0uc3RhdGU7XG4gICAgY29uc3QgYXZnVCA9IChzLm1vdG9yVGhyb3R0bGVzWzBdICsgcy5tb3RvclRocm90dGxlc1sxXSArIHMubW90b3JUaHJvdHRsZXNbMl0gKyBzLm1vdG9yVGhyb3R0bGVzWzNdKSAqIDAuMjU7XG4gICAgY29uc3Qgd2luZE1hZyA9IE1hdGguaHlwb3Qocy53aW5kWCwgcy53aW5kWSk7XG4gICAgdGhpcy5hdWRpbz8udXBkYXRlVGVsZW1ldHJ5U291bmQoYXZnVCwgd2luZE1hZywgdGhpcy5zY3JlZW5Nb2RlID09PSAncGxheWluZycgJiYgIXMuY3Jhc2hlZCk7XG5cbiAgICAvLyBTbW9vdGggY2FtZXJhIGZvbGxvd1xuICAgIGNvbnN0IGNhbSA9IHRoaXMuY2FtZXJhcy5tYWluO1xuICAgIGNvbnN0IHRhcmdldFggPSBzLnggKyBzLnZ4ICogMC4yMjtcbiAgICBjb25zdCB0YXJnZXRZID0gcy55IC0gMjQ7XG4gICAgY2FtLnNjcm9sbFggKz0gKHRhcmdldFggLSBjYW0ud2lkdGggKiAwLjUgLSBjYW0uc2Nyb2xsWCkgKiBNYXRoLm1pbigxLCBkdCAqIDUuNSk7XG4gICAgY2FtLnNjcm9sbFkgKz0gKHRhcmdldFkgLSBjYW0uaGVpZ2h0ICogMC41IC0gY2FtLnNjcm9sbFkpICogTWF0aC5taW4oMSwgZHQgKiA0LjUpO1xuXG4gICAgdGhpcy5yZW5kZXJXb3JsZFZpc3VhbHMoZHQpO1xuXG4gICAgLy8gRW1pdCBIVUQgdGVsZW1ldHJ5IGF0IH4yMCBIelxuICAgIHRoaXMuaHVkRW1pdEFjY3VtICs9IGR0O1xuICAgIGlmICh0aGlzLmh1ZEVtaXRBY2N1bSA+PSAwLjA1KSB7XG4gICAgICB0aGlzLmh1ZEVtaXRBY2N1bSA9IDA7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCd0ZWxlbWV0cnknLCBzLCB0aGlzLmN1cnJlbnRNaXNzaW9uKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcldvcmxkVmlzdWFscyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnN0YXRlO1xuICAgIGNvbnN0IG0gPSB0aGlzLmN1cnJlbnRNaXNzaW9uO1xuXG4gICAgLy8gUGFyYWxsYXggYmFja2dyb3VuZCBzY3JvbGxcbiAgICB0aGlzLmJnVGlsZS50aWxlUG9zaXRpb25YID0gdGhpcy5jYW1lcmFzLm1haW4uc2Nyb2xsWCAqIDAuMjg7XG5cbiAgICAvLyBVcGRhdGUgRHJvbmUgU3ByaXRlXG4gICAgLy8gV2hlbiB5YXcgc3Bpbm5pbmcgKHVuYmFsYW5jZWQgdG9ycXVlKSwgc3VidGx5IGNvbXByZXNzIHNjYWxlWCB3aXRoIGNvcyh5YXdBbmdsZSkgdG8gc2hvdyAyLjVEIHNwaW4hXG4gICAgY29uc3QgeWF3U3F1YXNoID0gcy50b3JxdWVCYWxhbmNlZCA/IDEgOiAwLjcyICsgMC4yOCAqIE1hdGguY29zKHMueWF3QW5nbGUpO1xuICAgIHRoaXMuZHJvbmVTcHJpdGUuc2V0UG9zaXRpb24ocy54LCBzLnkpO1xuICAgIHRoaXMuZHJvbmVTcHJpdGUuc2V0Um90YXRpb24ocy5waXRjaCk7XG4gICAgdGhpcy5kcm9uZVNwcml0ZS5zZXRTY2FsZSgwLjI0ICogeWF3U3F1YXNoLCAwLjI0KTtcblxuICAgIC8vIFVwZGF0ZSBDYXJnbyBTcHJpdGVcbiAgICBpZiAobS5jYXJnbykge1xuICAgICAgdGhpcy5jYXJnb1Nwcml0ZS5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgdGhpcy5jYXJnb1Nwcml0ZS5zZXRQb3NpdGlvbihzLmNhcmdvWCwgcy5jYXJnb1kpO1xuICAgICAgdGhpcy5jYXJnb1Nwcml0ZS5zZXRSb3RhdGlvbihzLmhhc0NhcmdvID8gcy5waXRjaCAqIDAuNjUgOiAwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jYXJnb1Nwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IENyb3Nzd2luZCBab25lcyAmIEFuaW1hdGVkIFN0cmVhbWxpbmVzXG4gICAgdGhpcy53aW5kR2Z4LmNsZWFyKCk7XG4gICAgbS53aW5kWm9uZXMuZm9yRWFjaCgod3osIGlkeCkgPT4ge1xuICAgICAgdGhpcy53aW5kR2Z4LmZpbGxTdHlsZSgweDBlYTVlOSwgMC4wOSk7XG4gICAgICB0aGlzLndpbmRHZnguZmlsbFJlY3Qod3oueCwgd3oueSwgd3oudywgd3ouaCk7XG4gICAgICB0aGlzLndpbmRHZngubGluZVN0eWxlKDEuNSwgMHgzOGJkZjgsIDAuMzUpO1xuICAgICAgdGhpcy53aW5kR2Z4LnN0cm9rZVJlY3Qod3oueCwgd3oueSwgd3oudywgd3ouaCk7XG5cbiAgICAgIGNvbnN0IGRpckxlbiA9IE1hdGguaHlwb3Qod3ouZm9yY2VYLCB3ei5mb3JjZVkpIHx8IDE7XG4gICAgICBjb25zdCBueCA9IHd6LmZvcmNlWCAvIGRpckxlbjtcbiAgICAgIGNvbnN0IG55ID0gd3ouZm9yY2VZIC8gZGlyTGVuO1xuXG4gICAgICB0aGlzLndpbmRHZngubGluZVN0eWxlKDIsIDB4N2RkM2ZjLCAwLjU1KTtcbiAgICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLndpbmRQYXJ0aWNsZXMpIHtcbiAgICAgICAgaWYgKHAuem9uZUlkeCAhPT0gaWR4KSBjb250aW51ZTtcbiAgICAgICAgcC54ICs9IHd6LmZvcmNlWCAqIDEuNDUgKiBwLnNwZWVkICogZHQ7XG4gICAgICAgIHAueSArPSB3ei5mb3JjZVkgKiAxLjQ1ICogcC5zcGVlZCAqIGR0O1xuXG4gICAgICAgIGlmIChwLnggPCB3ei54KSBwLnggKz0gd3oudztcbiAgICAgICAgaWYgKHAueCA+IHd6LnggKyB3ei53KSBwLnggLT0gd3oudztcbiAgICAgICAgaWYgKHAueSA8IHd6LnkpIHAueSArPSB3ei5oO1xuICAgICAgICBpZiAocC55ID4gd3oueSArIHd6LmgpIHAueSAtPSB3ei5oO1xuXG4gICAgICAgIHRoaXMud2luZEdmeC5saW5lQmV0d2VlbihwLngsIHAueSwgcC54IC0gbnggKiBwLmxlbiwgcC55IC0gbnkgKiBwLmxlbik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBEcmF3IEZsaWdodCBQYXRoIC8gUmV3aW5kIEdob3N0IFRyYWlsXG4gICAgdGhpcy50cmFpbEdmeC5jbGVhcigpO1xuICAgIGlmICh0aGlzLnNpbS5oaXN0b3J5Lmxlbmd0aCA+IDIpIHtcbiAgICAgIGNvbnN0IGNvbG9yID0gcy5yZXdpbmRpbmcgPyAweGZiYmYyNCA6IDB4MzhiZGY4O1xuICAgICAgdGhpcy50cmFpbEdmeC5saW5lU3R5bGUocy5yZXdpbmRpbmcgPyAzIDogMiwgY29sb3IsIHMucmV3aW5kaW5nID8gMC44IDogMC4zMik7XG4gICAgICB0aGlzLnRyYWlsR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgY29uc3Qgc3RyaWRlID0gMjtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5zaW0uaGlzdG9yeS5sZW5ndGg7IGkgKz0gc3RyaWRlKSB7XG4gICAgICAgIGNvbnN0IHB0ID0gdGhpcy5zaW0uaGlzdG9yeVtpXTtcbiAgICAgICAgaWYgKGkgPT09IDApIHRoaXMudHJhaWxHZngubW92ZVRvKHB0LngsIHB0LnkpO1xuICAgICAgICBlbHNlIHRoaXMudHJhaWxHZngubGluZVRvKHB0LngsIHB0LnkpO1xuICAgICAgfVxuICAgICAgdGhpcy50cmFpbEdmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBHbG93aW5nIFJvdG9yLVRocnVzdCBSaW5ncywgU3Bpbm5pbmcgQmxhZGVzLCBUaHJ1c3QgJiBUb3JxdWUgVmVjdG9yc1xuICAgIHRoaXMuZHJvbmVPdmVybGF5R2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5yb3RvclBoYXNlICs9IGR0ICogKDE4ICsgcy5jb2xsZWN0aXZlICogMzIpO1xuXG4gICAgY29uc3QgY29zUCA9IE1hdGguY29zKHMucGl0Y2gpO1xuICAgIGNvbnN0IHNpblAgPSBNYXRoLnNpbihzLnBpdGNoKTtcbiAgICBjb25zdCBhcm1YID0gNDEgKiB5YXdTcXVhc2g7XG4gICAgY29uc3QgYXJtWSA9IC03O1xuXG4gICAgY29uc3QgdG9Xb3JsZCA9IChseDogbnVtYmVyLCBseTogbnVtYmVyKSA9PiAoe1xuICAgICAgeDogcy54ICsgbHggKiBjb3NQIC0gbHkgKiBzaW5QLFxuICAgICAgeTogcy55ICsgbHggKiBzaW5QICsgbHkgKiBjb3NQLFxuICAgIH0pO1xuXG4gICAgY29uc3QgcmVhclBvcyA9IHRvV29ybGQoLWFybVgsIGFybVkpO1xuICAgIGNvbnN0IGZyb250UG9zID0gdG9Xb3JsZChhcm1YLCBhcm1ZKTtcbiAgICBjb25zdCByZWFyVCA9IChzLm1vdG9yVGhyb3R0bGVzWzJdICsgcy5tb3RvclRocm90dGxlc1szXSkgKiAwLjU7XG4gICAgY29uc3QgZnJvbnRUID0gKHMubW90b3JUaHJvdHRsZXNbMF0gKyBzLm1vdG9yVGhyb3R0bGVzWzFdKSAqIDAuNTtcblxuICAgIGNvbnN0IGRyYXdSb3RvciA9IChwb3M6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSwgdGhyb3R0bGU6IG51bWJlciwgaXNDd0RvbWluYW50OiBib29sZWFuKSA9PiB7XG4gICAgICBjb25zdCByaW5nQ29sb3IgPSBpc0N3RG9taW5hbnQgPyAweDM4YmRmOCA6IDB4ZmJiZjI0O1xuICAgICAgY29uc3QgcnggPSAyMCArIHRocm90dGxlICogMTE7XG4gICAgICBjb25zdCByeSA9IDUgKyB0aHJvdHRsZSAqIDMuNTtcblxuICAgICAgLy8gR2xvd2luZyB0aHJ1c3QgaGFsbyByaW5nXG4gICAgICB0aGlzLmRyb25lT3ZlcmxheUdmeC5maWxsU3R5bGUocmluZ0NvbG9yLCAwLjE0ICsgdGhyb3R0bGUgKiAwLjI1KTtcbiAgICAgIHRoaXMuZHJvbmVPdmVybGF5R2Z4LmZpbGxFbGxpcHNlKHBvcy54LCBwb3MueSwgcnggKiAyLCByeSAqIDIpO1xuICAgICAgdGhpcy5kcm9uZU92ZXJsYXlHZngubGluZVN0eWxlKDIsIHJpbmdDb2xvciwgMC41NSArIHRocm90dGxlICogMC40NSk7XG4gICAgICB0aGlzLmRyb25lT3ZlcmxheUdmeC5zdHJva2VFbGxpcHNlKHBvcy54LCBwb3MueSwgcnggKiAyLCByeSAqIDIpO1xuXG4gICAgICAvLyBTcGlubmluZyBibGFkZSBzdHJlYWtcbiAgICAgIGNvbnN0IGJsYWRlU3BhbiA9IE1hdGguc2luKHRoaXMucm90b3JQaGFzZSkgKiByeDtcbiAgICAgIHRoaXMuZHJvbmVPdmVybGF5R2Z4LmxpbmVTdHlsZSgyLCAweGUwZjJmZSwgMC44NSk7XG4gICAgICB0aGlzLmRyb25lT3ZlcmxheUdmeC5saW5lQmV0d2VlbihcbiAgICAgICAgcG9zLnggLSBibGFkZVNwYW4gKiBjb3NQLFxuICAgICAgICBwb3MueSAtIGJsYWRlU3BhbiAqIHNpblAsXG4gICAgICAgIHBvcy54ICsgYmxhZGVTcGFuICogY29zUCxcbiAgICAgICAgcG9zLnkgKyBibGFkZVNwYW4gKiBzaW5QXG4gICAgICApO1xuXG4gICAgICAvLyBVcHdhcmQgdGhydXN0IHZlY3RvciBhcnJvd1xuICAgICAgY29uc3QgYXJyb3dMZW4gPSAxMiArIHRocm90dGxlICogNDI7XG4gICAgICBjb25zdCB0aXBYID0gcG9zLnggKyBzaW5QICogYXJyb3dMZW47XG4gICAgICBjb25zdCB0aXBZID0gcG9zLnkgLSBjb3NQICogYXJyb3dMZW47XG4gICAgICB0aGlzLmRyb25lT3ZlcmxheUdmeC5saW5lU3R5bGUoMi41LCAweDM0ZDM5OSwgMC43NSk7XG4gICAgICB0aGlzLmRyb25lT3ZlcmxheUdmeC5saW5lQmV0d2Vlbihwb3MueCwgcG9zLnksIHRpcFgsIHRpcFkpO1xuICAgICAgdGhpcy5kcm9uZU92ZXJsYXlHZnguZmlsbFN0eWxlKDB4MzRkMzk5LCAwLjkpO1xuICAgICAgdGhpcy5kcm9uZU92ZXJsYXlHZnguZmlsbENpcmNsZSh0aXBYLCB0aXBZLCAzKTtcbiAgICB9O1xuXG4gICAgZHJhd1JvdG9yKHJlYXJQb3MsIHJlYXJULCBzLm1vdG9yRGlyc1syXSArIHMubW90b3JEaXJzWzNdID49IDApO1xuICAgIGRyYXdSb3Rvcihmcm9udFBvcywgZnJvbnRULCBzLm1vdG9yRGlyc1swXSArIHMubW90b3JEaXJzWzFdID49IDApO1xuXG4gICAgLy8gVW5iYWxhbmNlZCBUb3JxdWUgV2FybmluZyBSaW5nIGFyb3VuZCBEcm9uZVxuICAgIGlmICghcy50b3JxdWVCYWxhbmNlZCAmJiBzLmNvbGxlY3RpdmUgPiAwLjE1KSB7XG4gICAgICB0aGlzLmRyb25lT3ZlcmxheUdmeC5saW5lU3R5bGUoMi41LCAweGZiNzE4NSwgMC44NSk7XG4gICAgICB0aGlzLmRyb25lT3ZlcmxheUdmeC5zdHJva2VDaXJjbGUocy54LCBzLnksIDU2ICsgTWF0aC5zaW4odGhpcy50aW1lLm5vdyAqIDAuMDEyKSAqIDUpO1xuICAgIH1cblxuICAgIC8vIERlbGl2ZXJ5IFBhZCBCZWFjb24gR3VpZGUgd2hlbiBob2xkaW5nIGNhcmdvXG4gICAgaWYgKHMuaGFzQ2FyZ28gJiYgIXMuY2FyZ29EZWxpdmVyZWQgJiYgdGhpcy5zY3JlZW5Nb2RlID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IHBhZCA9IG0uZGVsaXZlcnlQYWQ7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNCArIDAuNCAqIE1hdGguc2luKHRoaXMudGltZS5ub3cgKiAwLjAwNik7XG4gICAgICB0aGlzLmRyb25lT3ZlcmxheUdmeC5saW5lU3R5bGUoMiwgMHgzNGQzOTksIHB1bHNlKTtcbiAgICAgIHRoaXMuZHJvbmVPdmVybGF5R2Z4LnN0cm9rZVJlY3QocGFkLnggLSBwYWQud2lkdGggKiAwLjQ1LCBwYWQueSAtIDY4LCBwYWQud2lkdGggKiAwLjksIDU0KTtcbiAgICB9XG5cbiAgICAvLyBMYW5kaW5nIHByb2dyZXNzIHJpbmdcbiAgICBpZiAocy5sYW5kZWRUaW1lciA+IDAuMDIgJiYgIXMuY2FyZ29EZWxpdmVyZWQpIHtcbiAgICAgIGNvbnN0IHBjdCA9IE1hdGgubWluKDEsIHMubGFuZGVkVGltZXIgLyAwLjQpO1xuICAgICAgdGhpcy5kcm9uZU92ZXJsYXlHZngubGluZVN0eWxlKDQsIDB4MzRkMzk5LCAwLjk1KTtcbiAgICAgIHRoaXMuZHJvbmVPdmVybGF5R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5kcm9uZU92ZXJsYXlHZnguYXJjKFxuICAgICAgICBzLngsXG4gICAgICAgIHMueSxcbiAgICAgICAgNTIsXG4gICAgICAgIC1NYXRoLlBJIC8gMixcbiAgICAgICAgLU1hdGguUEkgLyAyICsgTWF0aC5QSSAqIDIgKiBwY3QsXG4gICAgICAgIGZhbHNlXG4gICAgICApO1xuICAgICAgdGhpcy5kcm9uZU92ZXJsYXlHZnguc3Ryb2tlUGF0aCgpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCB7IE1pc3Npb25EZWYgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBNSVNTSU9OUzogTWlzc2lvbkRlZltdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgY29kZTogJ00tMDEnLFxuICAgIHRpdGxlOiAnVG9ycXVlICYgSG92ZXIgQmFzaWNzJyxcbiAgICBzdWJ0aXRsZTogJ0JhbGFuY2UgdGhlIDQtcm90b3Igc3BpbiBkaXJlY3Rpb25zLCBob3ZlciBjbGVhbmx5LCBhbmQgbGFuZCBvbiBQYWQgQi4nLFxuICAgIHdvcmxkV2lkdGg6IDE2MDAsXG4gICAgd29ybGRIZWlnaHQ6IDc2MCxcbiAgICBzdGFydFg6IDI1MCxcbiAgICBzdGFydFk6IDU5MCxcbiAgICAvLyBJbnRlbnRpb25hbGx5IG1pc3dpcmVkICgzIENXLCAxIENDVykgc28gcGxheWVyIGxlYXJucyB0byBmbGlwIE0yIHRvIENDVyFcbiAgICBpbml0aWFsTW90b3JEaXJzOiBbMSwgMSwgLTEsIDFdLFxuICAgIHN0YXJ0UGFkOiB7IHg6IDI1MCwgeTogNjM1LCB3aWR0aDogMjIwLCBsYWJlbDogJ0xBVU5DSCBQQUQgQScgfSxcbiAgICBkZWxpdmVyeVBhZDogeyB4OiAxMjYwLCB5OiA2MzUsIHdpZHRoOiAyNDAsIGxhYmVsOiAnREVMSVZFUlkgUEFEIEInIH0sXG4gICAgb2JzdGFjbGVzOiBbXG4gICAgICB7IHg6IDc0MCwgeTogNDcwLCB3OiAxODAsIGg6IDQyLCBsYWJlbDogJ0NMRUFSQU5DRSBCRUFNJyB9LFxuICAgIF0sXG4gICAgd2luZFpvbmVzOiBbXSxcbiAgICBpbnRyb0xlc3NvbklkOiAndG9ycXVlX2Jhc2ljcycsXG4gICAgYmF0dGVyeURyYWluU2NhbGU6IDAuNzIsXG4gICAgc3RhcjJCYXR0ZXJ5OiA0NSxcbiAgICBzdGFyM0JhdHRlcnk6IDY1LFxuICAgIHBhclRpbWVTZWM6IDMyLFxuICAgIGlzVHV0b3JpYWw6IHRydWUsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBjb2RlOiAnTS0wMicsXG4gICAgdGl0bGU6ICdDYXJnbyBQaWNrdXAgJiBQaXRjaCcsXG4gICAgc3VidGl0bGU6ICdMYXRjaCB0aGUgc3VwcGx5IHBvZCwgd2VhdmUgYXJvdW5kIHRoZSBzdGVlbCBnaXJkZXJzLCBhbmQgbGFuZCBvbiB0aGUgdXBwZXIgZGVjay4nLFxuICAgIHdvcmxkV2lkdGg6IDIwNTAsXG4gICAgd29ybGRIZWlnaHQ6IDc4MCxcbiAgICBzdGFydFg6IDIxMCxcbiAgICBzdGFydFk6IDYwNSxcbiAgICBpbml0aWFsTW90b3JEaXJzOiBbMSwgLTEsIC0xLCAxXSxcbiAgICBzdGFydFBhZDogeyB4OiAyMTAsIHk6IDY1MCwgd2lkdGg6IDIxMCwgbGFiZWw6ICdMQVVOQ0ggUEFEJyB9LFxuICAgIGNhcmdvOiB7IHg6IDY0MCwgeTogNjE1IH0sXG4gICAgZGVsaXZlcnlQYWQ6IHsgeDogMTc1MCwgeTogMzkwLCB3aWR0aDogMjMwLCBsYWJlbDogJ1VQUEVSIERFTElWRVJZIERFQ0snIH0sXG4gICAgb2JzdGFjbGVzOiBbXG4gICAgICB7IHg6IDk4MCwgeTogNTAwLCB3OiAxOTAsIGg6IDQwLCBsYWJlbDogJ0xPV0VSIEdJUkRFUicgfSxcbiAgICAgIHsgeDogMTMyMCwgeTogMjQwLCB3OiAxOTAsIGg6IDQwLCBsYWJlbDogJ1VQUEVSIEdJUkRFUicgfSxcbiAgICAgIHsgeDogMTc1MCwgeTogNDI1LCB3OiAyNDAsIGg6IDI4IH0sXG4gICAgXSxcbiAgICB3aW5kWm9uZXM6IFtdLFxuICAgIGludHJvTGVzc29uSWQ6ICdkaWZmZXJlbnRpYWxfdGhydXN0JyxcbiAgICBiYXR0ZXJ5RHJhaW5TY2FsZTogMC44NSxcbiAgICBzdGFyMkJhdHRlcnk6IDM4LFxuICAgIHN0YXIzQmF0dGVyeTogNTgsXG4gICAgcGFyVGltZVNlYzogNDAsXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBjb2RlOiAnTS0wMycsXG4gICAgdGl0bGU6ICdDcm9zc3dpbmQgQ2FueW9uJyxcbiAgICBzdWJ0aXRsZTogJ0NvbXBlbnNhdGUgZm9yIHN0cm9uZyBoZWFkd2luZHMgYW5kIHVwZHJhZnRzIHRvIGRlbGl2ZXIgdGhlIGNhcmdvIHBvZCBzYWZlbHkuJyxcbiAgICB3b3JsZFdpZHRoOiAyMzAwLFxuICAgIHdvcmxkSGVpZ2h0OiA4MDAsXG4gICAgc3RhcnRYOiAyMTAsXG4gICAgc3RhcnRZOiA2MjUsXG4gICAgaW5pdGlhbE1vdG9yRGlyczogWzEsIC0xLCAtMSwgMV0sXG4gICAgc3RhcnRQYWQ6IHsgeDogMjEwLCB5OiA2NzAsIHdpZHRoOiAyMTAsIGxhYmVsOiAnTEFVTkNIIFBBRCcgfSxcbiAgICBjYXJnbzogeyB4OiA1NjAsIHk6IDYzNSB9LFxuICAgIGRlbGl2ZXJ5UGFkOiB7IHg6IDIwMTAsIHk6IDUzMCwgd2lkdGg6IDIzMCwgbGFiZWw6ICdDQU5ZT04gUEFEJyB9LFxuICAgIG9ic3RhY2xlczogW1xuICAgICAgeyB4OiAxMDIwLCB5OiAyNzAsIHc6IDIwMCwgaDogNDIgfSxcbiAgICAgIHsgeDogMTQ2MCwgeTogNTEwLCB3OiAyMDAsIGg6IDQyIH0sXG4gICAgICB7IHg6IDIwMTAsIHk6IDU2NSwgdzogMjQwLCBoOiAyOCB9LFxuICAgIF0sXG4gICAgd2luZFpvbmVzOiBbXG4gICAgICB7XG4gICAgICAgIHg6IDc4MCxcbiAgICAgICAgeTogMTIwLFxuICAgICAgICB3OiA0NDAsXG4gICAgICAgIGg6IDU2MCxcbiAgICAgICAgZm9yY2VYOiAtMTI1LFxuICAgICAgICBmb3JjZVk6IDAsXG4gICAgICAgIGxhYmVsOiAnSEVBRFdJTkQgMTIgbS9zJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHg6IDEzNjAsXG4gICAgICAgIHk6IDEwMCxcbiAgICAgICAgdzogNDEwLFxuICAgICAgICBoOiAzOTAsXG4gICAgICAgIGZvcmNlWDogLTc1LFxuICAgICAgICBmb3JjZVk6IC04NSxcbiAgICAgICAgbGFiZWw6ICdVUERSQUZUIEdVU1QnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGludHJvTGVzc29uSWQ6ICdjcm9zc3dpbmRzJyxcbiAgICBiYXR0ZXJ5RHJhaW5TY2FsZTogMC45NSxcbiAgICBzdGFyMkJhdHRlcnk6IDMyLFxuICAgIHN0YXIzQmF0dGVyeTogNTIsXG4gICAgcGFyVGltZVNlYzogNDgsXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICBjb2RlOiAnTS0wNCcsXG4gICAgdGl0bGU6ICdQcmVjaXNpb24gRWZmaWNpZW5jeSBSdW4nLFxuICAgIHN1YnRpdGxlOiAnTWFzdGVyIHNtb290aCB0aHJvdHRsZSBtaXhpbmcgdGhyb3VnaCBkdWFsIGd1c3RzIHVuZGVyIGEgc3RyaWN0IGJhdHRlcnkgYnVkZ2V0LicsXG4gICAgd29ybGRXaWR0aDogMjU1MCxcbiAgICB3b3JsZEhlaWdodDogODIwLFxuICAgIHN0YXJ0WDogMjAwLFxuICAgIHN0YXJ0WTogNjQ1LFxuICAgIC8vIFN0YXJ0cyBtaXN3aXJlZCBhZ2FpbiBhcyBhIHJlYWwgcHJlLWZsaWdodCBjaGVja2xpc3QgdGVzdCFcbiAgICBpbml0aWFsTW90b3JEaXJzOiBbLTEsIC0xLCAtMSwgMV0sXG4gICAgc3RhcnRQYWQ6IHsgeDogMjAwLCB5OiA2OTAsIHdpZHRoOiAyMTAsIGxhYmVsOiAnTEFVTkNIIFBBRCcgfSxcbiAgICBjYXJnbzogeyB4OiA2NDAsIHk6IDQyNSB9LFxuICAgIGRlbGl2ZXJ5UGFkOiB7IHg6IDIyNjAsIHk6IDM2MCwgd2lkdGg6IDIyMCwgbGFiZWw6ICdST09GVE9QIEhFTElQQUQnIH0sXG4gICAgb2JzdGFjbGVzOiBbXG4gICAgICB7IHg6IDY0MCwgeTogNDY1LCB3OiAyMTAsIGg6IDMyIH0sXG4gICAgICB7IHg6IDExMjAsIHk6IDMxMCwgdzogMjEwLCBoOiA0MiB9LFxuICAgICAgeyB4OiAxNTIwLCB5OiA1NDAsIHc6IDIxMCwgaDogNDIgfSxcbiAgICAgIHsgeDogMTg5MCwgeTogMjYwLCB3OiAxOTAsIGg6IDQwIH0sXG4gICAgICB7IHg6IDIyNjAsIHk6IDM5NSwgdzogMjMwLCBoOiAyOCB9LFxuICAgIF0sXG4gICAgd2luZFpvbmVzOiBbXG4gICAgICB7XG4gICAgICAgIHg6IDkyMCxcbiAgICAgICAgeTogMTEwLFxuICAgICAgICB3OiA0NjAsXG4gICAgICAgIGg6IDU5MCxcbiAgICAgICAgZm9yY2VYOiAtMTQ1LFxuICAgICAgICBmb3JjZVk6IDM1LFxuICAgICAgICBsYWJlbDogJ0RPV05EUkFGVCArIFdJTkQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgeDogMTY4MCxcbiAgICAgICAgeTogMTAwLFxuICAgICAgICB3OiA0MjAsXG4gICAgICAgIGg6IDU0MCxcbiAgICAgICAgZm9yY2VYOiAxMTAsXG4gICAgICAgIGZvcmNlWTogLTcwLFxuICAgICAgICBsYWJlbDogJ1RBSUxXSU5EIFNIRUFSJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBpbnRyb0xlc3NvbklkOiAnYmF0dGVyeV9lZmZpY2llbmN5JyxcbiAgICBiYXR0ZXJ5RHJhaW5TY2FsZTogMS4xMixcbiAgICBzdGFyMkJhdHRlcnk6IDMwLFxuICAgIHN0YXIzQmF0dGVyeTogNDgsXG4gICAgcGFyVGltZVNlYzogNTUsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IEdlYXJEZWYgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHRUFSX0xJU1Q6IEdlYXJEZWZbXSA9IFtcbiAge1xuICAgIGlkOiAncGlkX3N0YWJpbGl6ZXInLFxuICAgIG5hbWU6ICdQSUQgQXV0by1TdGFiaWxpemVyJyxcbiAgICBzdGFyc1JlcXVpcmVkOiAyLFxuICAgIHRhZ2xpbmU6ICdBdXRvLWxldmVscyB0aWx0ICYgZGFtcHMgd29iYmxlJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdBIHNtYXJ0IGZlZWRiYWNrIGxvb3AgdGhhdCBhdXRvbWF0aWNhbGx5IGxldmVscyB0aGUgZHJvbmUgd2hlbiB5b3UgcmVsZWFzZSBwaXRjaCBjb250cm9scyBhbmQgcmVkdWNlcyBib3VuY3kgb3ZlcnNob290LicsXG4gICAgcmVhbFdvcmxkTm90ZTpcbiAgICAgICdSZWFsIGZsaWdodCBjb250cm9sbGVycyBydW4gYSBQSUQgKFByb3BvcnRpb25hbC1JbnRlZ3JhbC1EZXJpdmF0aXZlKSBsb29wIGh1bmRyZWRzIG9mIHRpbWVzIHBlciBzZWNvbmQgdXNpbmcgYSBneXJvc2NvcGUgY2hpcC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdlY29fcHJvcHMnLFxuICAgIG5hbWU6ICdIaWdoLUVmZmljaWVuY3kgQ2FyYm9uIFByb3BzJyxcbiAgICBzdGFyc1JlcXVpcmVkOiA0LFxuICAgIHRhZ2xpbmU6ICcyNSUgbG93ZXIgYmF0dGVyeSBkcmF3JyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdTdGlmZiwgbGlnaHR3ZWlnaHQgY2FyYm9uLWZpYmVyIGJsYWRlcyBzbGljZSB0aGUgYWlyIHdpdGggbGVzcyBkcmFnLCBzdHJldGNoaW5nIHlvdXIgYmF0dGVyeSBmdXJ0aGVyIG9uIGxvbmcgZGVsaXZlcmllcy4nLFxuICAgIHJlYWxXb3JsZE5vdGU6XG4gICAgICAnQWVyb3NwYWNlIGVuZ2luZWVycyBzaGFwZSBwcm9wZWxsZXJzIGxpa2UgbWluaWF0dXJlIGFpcnBsYW5lIHdpbmdzIHRvIG1heGltaXplIGxpZnQgcGVyIHdhdHQgb2YgZWxlY3RyaWNhbCBwb3dlci4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd3aW5kX2NvbXAnLFxuICAgIG5hbWU6ICdQcmVjaXNpb24gV2luZC1Db21wZW5zYXRvcicsXG4gICAgc3RhcnNSZXF1aXJlZDogNixcbiAgICB0YWdsaW5lOiAnQ291bnRlcnMgNTUlIG9mIGNyb3Nzd2luZCBwdXNoJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdVc2VzIG9uYm9hcmQgYWlyc3BlZWQgYW5kIGFjY2VsZXJhdGlvbiBzZW5zb3JzIHRvIGF1dG9tYXRpY2FsbHkgbGVhbiBpbnRvIGNyb3Nzd2luZCBndXN0cyBiZWZvcmUgdGhlIGRyb25lIGRyaWZ0cyBvZmYgY291cnNlLicsXG4gICAgcmVhbFdvcmxkTm90ZTpcbiAgICAgICdDb21tZXJjaWFsIGRlbGl2ZXJ5IGRyb25lcyBjb21iaW5lIEdQUyBhbmQgSU1VIHNlbnNvcnMgdG8gaG9sZCBhIHN0ZWFkeSBob3ZlciBldmVuIGluIGd1c3R5IGNpdHkgY2FueW9ucy4nLFxuICB9LFxuXTtcbiIsICJpbXBvcnQge1xuICBEcm9uZVN0YXRlLFxuICBGbGlnaHRJbnB1dCxcbiAgR2VhcklkLFxuICBIaXN0b3J5RnJhbWUsXG4gIE1pc3Npb25EZWYsXG4gIE1vdG9yRGlyLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltRXZlbnRzIHtcbiAgb25DYXJnb1BpY2t1cD86ICgpID0+IHZvaWQ7XG4gIG9uQ29sbGlzaW9uPzogKGhhcmQ6IGJvb2xlYW4sIGltcGFjdFNwZWVkOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uVG9ycXVlQmFsYW5jZWQ/OiAoKSA9PiB2b2lkO1xuICBvbkVudGVyV2luZD86ICgpID0+IHZvaWQ7XG4gIG9uTWlzc2lvbkNvbXBsZXRlPzogKCkgPT4gdm9pZDtcbn1cblxuY29uc3QgR1JBVklUWSA9IDMwNTsgICAgICAgICAgLy8gcHgvc14yXG5jb25zdCBNQVhfVE9UQUxfVEhSVVNUID0gNjMwOyAvLyBweC9zXjIgYXQgY29sbGVjdGl2ZSAxLjAgKGhvdmVyIH4gMC40ODUpXG5jb25zdCBEUk9ORV9IQUxGX1cgPSA0NjtcbmNvbnN0IERST05FX0hBTEZfSCA9IDIyO1xuY29uc3QgRkxPT1JfTUFSR0lOID0gNTQ7XG5jb25zdCBDRUlMSU5HX01BUkdJTiA9IDQ0O1xuY29uc3QgSElTVE9SWV9IWiA9IDMwO1xuY29uc3QgTUFYX0hJU1RPUllfRlJBTUVTID0gSElTVE9SWV9IWiAqIDU7IC8vIDUgc2Vjb25kcyBvZiByZXdpbmRcblxuZXhwb3J0IGNsYXNzIFF1YWRjb3B0ZXJTaW0ge1xuICBwdWJsaWMgbWlzc2lvbjogTWlzc2lvbkRlZjtcbiAgcHVibGljIHN0YXRlOiBEcm9uZVN0YXRlO1xuICBwdWJsaWMgaGlzdG9yeTogSGlzdG9yeUZyYW1lW10gPSBbXTtcbiAgcHJpdmF0ZSBlcXVpcHBlZEdlYXI6IFNldDxHZWFySWQ+O1xuICBwcml2YXRlIGV2ZW50czogU2ltRXZlbnRzO1xuICBwcml2YXRlIGhpc3RvcnlBY2N1bSA9IDA7XG4gIHByaXZhdGUgcmV3aW5kQWNjdW0gPSAwO1xuICBwcml2YXRlIHdhc0luV2luZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKG1pc3Npb246IE1pc3Npb25EZWYsIGVxdWlwcGVkR2VhcjogR2VhcklkW10sIGV2ZW50czogU2ltRXZlbnRzID0ge30pIHtcbiAgICB0aGlzLm1pc3Npb24gPSBtaXNzaW9uO1xuICAgIHRoaXMuZXF1aXBwZWRHZWFyID0gbmV3IFNldChlcXVpcHBlZEdlYXIpO1xuICAgIHRoaXMuZXZlbnRzID0gZXZlbnRzO1xuICAgIHRoaXMuc3RhdGUgPSB0aGlzLmNyZWF0ZUluaXRpYWxTdGF0ZShtaXNzaW9uKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRFcXVpcHBlZEdlYXIoZ2VhcjogR2VhcklkW10pOiB2b2lkIHtcbiAgICB0aGlzLmVxdWlwcGVkR2VhciA9IG5ldyBTZXQoZ2Vhcik7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUluaXRpYWxTdGF0ZShtOiBNaXNzaW9uRGVmKTogRHJvbmVTdGF0ZSB7XG4gICAgY29uc3QgZGlyczogW01vdG9yRGlyLCBNb3RvckRpciwgTW90b3JEaXIsIE1vdG9yRGlyXSA9IFsuLi5tLmluaXRpYWxNb3RvckRpcnNdO1xuICAgIGNvbnN0IGJhbGFuY2VkID0gZGlyc1swXSArIGRpcnNbMV0gKyBkaXJzWzJdICsgZGlyc1szXSA9PT0gMDtcbiAgICByZXR1cm4ge1xuICAgICAgeDogbS5zdGFydFgsXG4gICAgICB5OiBtLnN0YXJ0WSxcbiAgICAgIHZ4OiAwLFxuICAgICAgdnk6IDAsXG4gICAgICBwaXRjaDogMCxcbiAgICAgIHBpdGNoUmF0ZTogMCxcbiAgICAgIHlhd0FuZ2xlOiAwLFxuICAgICAgeWF3UmF0ZTogMCxcbiAgICAgIG5ldFRvcnF1ZTogMCxcbiAgICAgIHRvcnF1ZUJhbGFuY2VkOiBiYWxhbmNlZCxcbiAgICAgIG1vdG9yRGlyczogZGlycyxcbiAgICAgIG1vdG9yVGhyb3R0bGVzOiBbMC4xMiwgMC4xMiwgMC4xMiwgMC4xMl0sXG4gICAgICBjb2xsZWN0aXZlOiAwLjEyLFxuICAgICAgYmF0dGVyeTogMTAwLFxuICAgICAgcG93ZXJEcmF3S3c6IDAuMixcbiAgICAgIHdpbmRYOiAwLFxuICAgICAgd2luZFk6IDAsXG4gICAgICBoYXNDYXJnbzogIW0uY2FyZ28sXG4gICAgICBjYXJnb0RlbGl2ZXJlZDogZmFsc2UsXG4gICAgICBjYXJnb1g6IG0uY2FyZ28gPyBtLmNhcmdvLnggOiBtLnN0YXJ0WCxcbiAgICAgIGNhcmdvWTogbS5jYXJnbyA/IG0uY2FyZ28ueSA6IG0uc3RhcnRZLFxuICAgICAgbGFuZGVkVGltZXI6IDAsXG4gICAgICBjcmFzaGVkOiBmYWxzZSxcbiAgICAgIGNyYXNoUmVhc29uOiAnJyxcbiAgICAgIGNyYXNoQ291bnQ6IDAsXG4gICAgICBlbGFwc2VkU2VjOiAwLFxuICAgICAgYWx0aXR1ZGVNOiAwLFxuICAgICAgc3BlZWRNczogMCxcbiAgICAgIHJld2luZGluZzogZmFsc2UsXG4gICAgICByZXdpbmRBdmFpbGFibGVTZWM6IDAsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyByZXNldChtaXNzaW9uPzogTWlzc2lvbkRlZik6IHZvaWQge1xuICAgIGlmIChtaXNzaW9uKSB0aGlzLm1pc3Npb24gPSBtaXNzaW9uO1xuICAgIHRoaXMuc3RhdGUgPSB0aGlzLmNyZWF0ZUluaXRpYWxTdGF0ZSh0aGlzLm1pc3Npb24pO1xuICAgIHRoaXMuaGlzdG9yeSA9IFtdO1xuICAgIHRoaXMuaGlzdG9yeUFjY3VtID0gMDtcbiAgICB0aGlzLnJld2luZEFjY3VtID0gMDtcbiAgICB0aGlzLndhc0luV2luZCA9IGZhbHNlO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU1vdG9yRGlyKGluZGV4OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAoaW5kZXggPCAwIHx8IGluZGV4ID4gMykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHdhc0JhbGFuY2VkID0gdGhpcy5zdGF0ZS50b3JxdWVCYWxhbmNlZDtcbiAgICB0aGlzLnN0YXRlLm1vdG9yRGlyc1tpbmRleF0gPSB0aGlzLnN0YXRlLm1vdG9yRGlyc1tpbmRleF0gPT09IDEgPyAtMSA6IDE7XG4gICAgY29uc3Qgc3VtID1cbiAgICAgIHRoaXMuc3RhdGUubW90b3JEaXJzWzBdICtcbiAgICAgIHRoaXMuc3RhdGUubW90b3JEaXJzWzFdICtcbiAgICAgIHRoaXMuc3RhdGUubW90b3JEaXJzWzJdICtcbiAgICAgIHRoaXMuc3RhdGUubW90b3JEaXJzWzNdO1xuICAgIHRoaXMuc3RhdGUudG9ycXVlQmFsYW5jZWQgPSBzdW0gPT09IDA7XG4gICAgaWYgKCF3YXNCYWxhbmNlZCAmJiB0aGlzLnN0YXRlLnRvcnF1ZUJhbGFuY2VkKSB7XG4gICAgICB0aGlzLmV2ZW50cy5vblRvcnF1ZUJhbGFuY2VkPy4oKTtcbiAgICB9XG4gICAgcmV0dXJuIHRoaXMuc3RhdGUudG9ycXVlQmFsYW5jZWQ7XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyLCBpbnB1dDogRmxpZ2h0SW5wdXQpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbihNYXRoLm1heChkdCwgMCksIDAuMDUpO1xuICAgIGlmIChjbGFtcGVkRHQgPD0gMCkgcmV0dXJuO1xuXG4gICAgLy8gSGFuZGxlIEluc3RhbnQgUmV3aW5kXG4gICAgaWYgKGlucHV0LnJld2luZCAmJiB0aGlzLmhpc3RvcnkubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5zdGF0ZS5yZXdpbmRpbmcgPSB0cnVlO1xuICAgICAgdGhpcy5yZXdpbmRBY2N1bSArPSBjbGFtcGVkRHQgKiAyLjI7IC8vIFJld2luZCBhdCAyLjJ4IHNwZWVkXG4gICAgICBjb25zdCBmcmFtZVN0ZXAgPSAxIC8gSElTVE9SWV9IWjtcbiAgICAgIHdoaWxlICh0aGlzLnJld2luZEFjY3VtID49IGZyYW1lU3RlcCAmJiB0aGlzLmhpc3RvcnkubGVuZ3RoID4gMCkge1xuICAgICAgICB0aGlzLnJld2luZEFjY3VtIC09IGZyYW1lU3RlcDtcbiAgICAgICAgY29uc3Qgc25hcCA9IHRoaXMuaGlzdG9yeS5wb3AoKSE7XG4gICAgICAgIHRoaXMuYXBwbHlTbmFwc2hvdChzbmFwKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3RhdGUuY3Jhc2hlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5zdGF0ZS5jcmFzaFJlYXNvbiA9ICcnO1xuICAgICAgdGhpcy5zdGF0ZS5sYW5kZWRUaW1lciA9IDA7XG4gICAgICB0aGlzLnN0YXRlLnJld2luZEF2YWlsYWJsZVNlYyA9IHRoaXMuaGlzdG9yeS5sZW5ndGggLyBISVNUT1JZX0haO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuc3RhdGUucmV3aW5kaW5nID0gZmFsc2U7XG4gICAgdGhpcy5yZXdpbmRBY2N1bSA9IDA7XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5jcmFzaGVkIHx8IHRoaXMuc3RhdGUuY2FyZ29EZWxpdmVyZWQpIHtcbiAgICAgIC8vIEdlbnRseSBkZWNheSBtb3RvciBSUE0gd2hlbiBjcmFzaGVkIG9yIGNvbXBsZXRlZFxuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5tb3RvclRocm90dGxlc1tpXSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUubW90b3JUaHJvdHRsZXNbaV0gLSBjbGFtcGVkRHQgKiAxLjgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuc3RhdGUuZWxhcHNlZFNlYyArPSBjbGFtcGVkRHQ7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgY29uc3QgbSA9IHRoaXMubWlzc2lvbjtcbiAgICBjb25zdCBoYXNQaWQgPSB0aGlzLmVxdWlwcGVkR2Vhci5oYXMoJ3BpZF9zdGFiaWxpemVyJyk7XG4gICAgY29uc3QgaGFzRWNvID0gdGhpcy5lcXVpcHBlZEdlYXIuaGFzKCdlY29fcHJvcHMnKTtcbiAgICBjb25zdCBoYXNXaW5kQ29tcCA9IHRoaXMuZXF1aXBwZWRHZWFyLmhhcygnd2luZF9jb21wJyk7XG5cbiAgICAvLyAxLiBTYW1wbGUgQ3Jvc3N3aW5kIFpvbmUgYXQgZHJvbmUgcG9zaXRpb25cbiAgICBsZXQgd3ggPSAwO1xuICAgIGxldCB3eSA9IDA7XG4gICAgZm9yIChjb25zdCB3eiBvZiBtLndpbmRab25lcykge1xuICAgICAgaWYgKHMueCA+PSB3ei54ICYmIHMueCA8PSB3ei54ICsgd3oudyAmJiBzLnkgPj0gd3oueSAmJiBzLnkgPD0gd3oueSArIHd6LmgpIHtcbiAgICAgICAgd3ggKz0gd3ouZm9yY2VYO1xuICAgICAgICB3eSArPSB3ei5mb3JjZVk7XG4gICAgICB9XG4gICAgfVxuICAgIHMud2luZFggPSB3eDtcbiAgICBzLndpbmRZID0gd3k7XG4gICAgaWYgKChNYXRoLmFicyh3eCkgPiA1IHx8IE1hdGguYWJzKHd5KSA+IDUpICYmICF0aGlzLndhc0luV2luZCkge1xuICAgICAgdGhpcy53YXNJbldpbmQgPSB0cnVlO1xuICAgICAgdGhpcy5ldmVudHMub25FbnRlcldpbmQ/LigpO1xuICAgIH1cblxuICAgIC8vIDIuIENvbGxlY3RpdmUgVGhyb3R0bGUgTWl4aW5nXG4gICAgY29uc3QgaG92ZXJUYXJnZXQgPSBzLmhhc0NhcmdvICYmIG0uY2FyZ28gPyAwLjUzIDogMC40ODU7XG4gICAgbGV0IHRocm90dGxlQ21kID0gMDtcbiAgICBpZiAoaW5wdXQudGhyb3R0bGVVcCkgdGhyb3R0bGVDbWQgKz0gMTtcbiAgICBpZiAoaW5wdXQudGhyb3R0bGVEb3duKSB0aHJvdHRsZUNtZCAtPSAxO1xuICAgIGlmIChpbnB1dC5hbmFsb2dUaHJvdHRsZSAmJiBNYXRoLmFicyhpbnB1dC5hbmFsb2dUaHJvdHRsZSkgPiAwLjA4KSB7XG4gICAgICB0aHJvdHRsZUNtZCA9IGlucHV0LmFuYWxvZ1Rocm90dGxlO1xuICAgIH1cblxuICAgIGlmIChzLmJhdHRlcnkgPD0gMC4wMSkge1xuICAgICAgcy5jb2xsZWN0aXZlID0gTWF0aC5tYXgoMCwgcy5jb2xsZWN0aXZlIC0gY2xhbXBlZER0ICogMS40KTtcbiAgICB9IGVsc2UgaWYgKHRocm90dGxlQ21kID4gMC4wNSkge1xuICAgICAgcy5jb2xsZWN0aXZlID0gTWF0aC5taW4oMS4wLCBzLmNvbGxlY3RpdmUgKyBjbGFtcGVkRHQgKiAxLjM1ICogdGhyb3R0bGVDbWQpO1xuICAgIH0gZWxzZSBpZiAodGhyb3R0bGVDbWQgPCAtMC4wNSkge1xuICAgICAgcy5jb2xsZWN0aXZlID0gTWF0aC5tYXgoMC4wNSwgcy5jb2xsZWN0aXZlICsgY2xhbXBlZER0ICogMS4yNSAqIHRocm90dGxlQ21kKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gR2VudGxlIHJldHVybiB0b3dhcmQgbmVhci1ob3ZlciB3aGVuIG9uL25lYXIgZmxpZ2h0XG4gICAgICBjb25zdCBhaXJib3JuZSA9IHMueSA8IG0uc3RhcnRQYWQueSAtIERST05FX0hBTEZfSCAtIDEyO1xuICAgICAgY29uc3QgaWRsZVRhcmdldCA9IGFpcmJvcm5lID8gKGhhc1BpZCA/IGhvdmVyVGFyZ2V0IDogaG92ZXJUYXJnZXQgLSAwLjAzKSA6IDAuMTQ7XG4gICAgICBzLmNvbGxlY3RpdmUgKz0gKGlkbGVUYXJnZXQgLSBzLmNvbGxlY3RpdmUpICogTWF0aC5taW4oMSwgY2xhbXBlZER0ICogKGhhc1BpZCA/IDQuNSA6IDIuMikpO1xuICAgIH1cblxuICAgIC8vIEhvdmVyIEFzc2lzdCAvIFF1aWNrIEJyYWtlIChTcGFjZSlcbiAgICBpZiAoaW5wdXQuaG92ZXJBc3Npc3QgJiYgcy5iYXR0ZXJ5ID4gMC4wMSkge1xuICAgICAgcy5jb2xsZWN0aXZlICs9IChob3ZlclRhcmdldCAtIHMuY29sbGVjdGl2ZSkgKiBNYXRoLm1pbigxLCBjbGFtcGVkRHQgKiA4KTtcbiAgICAgIHMudnggKj0gTWF0aC5wb3coMC4xOCwgY2xhbXBlZER0KTtcbiAgICAgIHMudnkgKj0gTWF0aC5wb3coMC4yNSwgY2xhbXBlZER0KTtcbiAgICB9XG5cbiAgICAvLyAzLiBQaXRjaCBEaWZmZXJlbnRpYWwgQ29tbWFuZCAoUmVhciBtb3RvcnMgZmFzdGVyIC0+IG5vc2UgcGl0Y2hlcyByaWdodC9mb3J3YXJkKVxuICAgIGxldCBwaXRjaENtZCA9IDA7XG4gICAgaWYgKGlucHV0LnBpdGNoUmlnaHQpIHBpdGNoQ21kICs9IDE7XG4gICAgaWYgKGlucHV0LnBpdGNoTGVmdCkgcGl0Y2hDbWQgLT0gMTtcbiAgICBpZiAoaW5wdXQuYW5hbG9nUGl0Y2ggJiYgTWF0aC5hYnMoaW5wdXQuYW5hbG9nUGl0Y2gpID4gMC4wOCkge1xuICAgICAgcGl0Y2hDbWQgPSBpbnB1dC5hbmFsb2dQaXRjaDtcbiAgICB9XG5cbiAgICAvLyBDb21wdXRlIDQgaW5kaXZpZHVhbCBtb3RvciB0aHJvdHRsZXMgKE0xIEZyb250LUxlZnQsIE0yIEZyb250LVJpZ2h0LCBNMyBSZWFyLUxlZnQsIE00IFJlYXItUmlnaHQpXG4gICAgLy8gSW4gc2lkZS12aWV3OiBNMSAmIE0yIGFyZSBvbiB0aGUgUklHSFQgKGZyb250L25vc2UpLCBNMyAmIE00IGFyZSBvbiB0aGUgTEVGVCAocmVhci90YWlsKS5cbiAgICBjb25zdCBkaWZmID0gcGl0Y2hDbWQgKiAwLjE2O1xuICAgIGNvbnN0IGNsYW1wVCA9ICh2OiBudW1iZXIpID0+IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHYpKTtcbiAgICBjb25zdCBmcm9udFQgPSBjbGFtcFQocy5jb2xsZWN0aXZlIC0gZGlmZik7XG4gICAgY29uc3QgcmVhclQgPSBjbGFtcFQocy5jb2xsZWN0aXZlICsgZGlmZik7XG4gICAgcy5tb3RvclRocm90dGxlcyA9IFtmcm9udFQsIGZyb250VCwgcmVhclQsIHJlYXJUXTtcblxuICAgIC8vIDQuIE5ldCBSb3RhdGlvbmFsIFlhdyBUb3JxdWUgZnJvbSBNb3RvciBTcGluIERpcmVjdGlvbnMgKENXID0gKzEsIENDVyA9IC0xKVxuICAgIGxldCB0b3JxdWVTdW0gPSAwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICB0b3JxdWVTdW0gKz0gcy5tb3RvckRpcnNbaV0gKiBNYXRoLnBvdyhzLm1vdG9yVGhyb3R0bGVzW2ldLCAxLjQpO1xuICAgIH1cbiAgICAvLyBOb3JtYWxpemUgdG9ycXVlIHRvIHJvdWdobHkgLTIuNSAuLiArMi41IE4qbVxuICAgIHMubmV0VG9ycXVlID0gdG9ycXVlU3VtICogMS4xO1xuICAgIGNvbnN0IGRpclN1bSA9IHMubW90b3JEaXJzWzBdICsgcy5tb3RvckRpcnNbMV0gKyBzLm1vdG9yRGlyc1syXSArIHMubW90b3JEaXJzWzNdO1xuICAgIHMudG9ycXVlQmFsYW5jZWQgPSBkaXJTdW0gPT09IDA7XG5cbiAgICAvLyBZYXcgc3BpbiBidWlsZHVwIHdoZW4gdW5iYWxhbmNlZFxuICAgIGlmICghcy50b3JxdWVCYWxhbmNlZCAmJiBzLmNvbGxlY3RpdmUgPiAwLjE4KSB7XG4gICAgICBzLnlhd1JhdGUgKz0gcy5uZXRUb3JxdWUgKiA0LjggKiBjbGFtcGVkRHQ7XG4gICAgICBzLnlhd1JhdGUgPSBNYXRoLm1heCgtNy41LCBNYXRoLm1pbig3LjUsIHMueWF3UmF0ZSkpO1xuICAgIH0gZWxzZSB7XG4gICAgICBzLnlhd1JhdGUgKj0gTWF0aC5wb3coMC4wOCwgY2xhbXBlZER0KTtcbiAgICB9XG4gICAgcy55YXdBbmdsZSA9IChzLnlhd0FuZ2xlICsgcy55YXdSYXRlICogY2xhbXBlZER0KSAlIChNYXRoLlBJICogMik7XG5cbiAgICAvLyA1LiBQaXRjaCBEeW5hbWljcyAoRGlmZmVyZW50aWFsIFRocnVzdCBUb3JxdWUgKyBBdXRvLUxldmVsaW5nICsgVW5iYWxhbmNlZCBXb2JibGUpXG4gICAgY29uc3QgcGl0Y2hUb3JxdWUgPSAoKHMubW90b3JUaHJvdHRsZXNbMl0gKyBzLm1vdG9yVGhyb3R0bGVzWzNdKSAtIChzLm1vdG9yVGhyb3R0bGVzWzBdICsgcy5tb3RvclRocm90dGxlc1sxXSkpICogNy44O1xuICAgIGNvbnN0IHdvYmJsZSA9ICFzLnRvcnF1ZUJhbGFuY2VkICYmIHMuY29sbGVjdGl2ZSA+IDAuMlxuICAgICAgPyBNYXRoLnNpbihzLmVsYXBzZWRTZWMgKiA5LjUpICogTWF0aC5hYnMocy5uZXRUb3JxdWUpICogMS42XG4gICAgICA6IDA7XG4gICAgY29uc3QgYXV0b0xldmVsSyA9IGhhc1BpZCA/IDcuMiA6IDIuODtcbiAgICBjb25zdCBkYW1waW5nSyA9IGhhc1BpZCA/IDYuNCA6IDMuMjtcblxuICAgIGlmIChNYXRoLmFicyhwaXRjaENtZCkgPiAwLjA1KSB7XG4gICAgICBzLnBpdGNoUmF0ZSArPSAocGl0Y2hUb3JxdWUgKyB3b2JibGUgLSBzLnBpdGNoUmF0ZSAqIGRhbXBpbmdLKSAqIGNsYW1wZWREdDtcbiAgICB9IGVsc2Uge1xuICAgICAgcy5waXRjaFJhdGUgKz0gKC1zLnBpdGNoICogYXV0b0xldmVsSyArIHdvYmJsZSAtIHMucGl0Y2hSYXRlICogZGFtcGluZ0spICogY2xhbXBlZER0O1xuICAgIH1cblxuICAgIHMucGl0Y2ggKz0gcy5waXRjaFJhdGUgKiBjbGFtcGVkRHQ7XG4gICAgcy5waXRjaCA9IE1hdGgubWF4KC0wLjYyLCBNYXRoLm1pbigwLjYyLCBzLnBpdGNoKSk7XG5cbiAgICAvLyA2LiBMaW5lYXIgRm9yY2VzICYgSW50ZWdyYXRpb25cbiAgICBjb25zdCBhdmdUaHJvdHRsZSA9IChzLm1vdG9yVGhyb3R0bGVzWzBdICsgcy5tb3RvclRocm90dGxlc1sxXSArIHMubW90b3JUaHJvdHRsZXNbMl0gKyBzLm1vdG9yVGhyb3R0bGVzWzNdKSAqIDAuMjU7XG4gICAgLy8gVW5iYWxhbmNlZCB5YXcgc3BpbiB3YXN0ZXMgfjE0JSB2ZXJ0aWNhbCBsaWZ0IGFuZCBpbmR1Y2VzIGVycmF0aWMgbGF0ZXJhbCBkcmlmdFxuICAgIGNvbnN0IGxpZnRFZmZpY2llbmN5ID0gcy50b3JxdWVCYWxhbmNlZCA/IDEuMCA6IDAuODY7XG4gICAgY29uc3QgY2FyZ29NYXNzRmFjdG9yID0gcy5oYXNDYXJnbyAmJiBtLmNhcmdvID8gMS4wOSA6IDEuMDtcbiAgICBjb25zdCB0aHJ1c3RBY2NlbCA9IChhdmdUaHJvdHRsZSAqIE1BWF9UT1RBTF9USFJVU1QgKiBsaWZ0RWZmaWNpZW5jeSkgLyBjYXJnb01hc3NGYWN0b3I7XG5cbiAgICBjb25zdCBheFRocnVzdCA9IE1hdGguc2luKHMucGl0Y2gpICogdGhydXN0QWNjZWw7XG4gICAgY29uc3QgYXlUaHJ1c3QgPSAtTWF0aC5jb3Mocy5waXRjaCkgKiB0aHJ1c3RBY2NlbDtcblxuICAgIGNvbnN0IHdpbmRTY2FsZSA9IGhhc1dpbmRDb21wID8gMC40NSA6IDEuMDtcbiAgICBjb25zdCB0b3JxdWVEcmlmdCA9ICFzLnRvcnF1ZUJhbGFuY2VkICYmIHMuY29sbGVjdGl2ZSA+IDAuMjJcbiAgICAgID8gTWF0aC5jb3Mocy55YXdBbmdsZSkgKiBNYXRoLmFicyhzLm5ldFRvcnF1ZSkgKiA1NVxuICAgICAgOiAwO1xuXG4gICAgY29uc3QgYXggPSBheFRocnVzdCArIHd4ICogd2luZFNjYWxlICsgdG9ycXVlRHJpZnQgLSBzLnZ4ICogMC45NTtcbiAgICBjb25zdCBheSA9IGF5VGhydXN0ICsgR1JBVklUWSArIHd5ICogd2luZFNjYWxlIC0gcy52eSAqIDAuODU7XG5cbiAgICBzLnZ4ICs9IGF4ICogY2xhbXBlZER0O1xuICAgIHMudnkgKz0gYXkgKiBjbGFtcGVkRHQ7XG4gICAgcy54ICs9IHMudnggKiBjbGFtcGVkRHQ7XG4gICAgcy55ICs9IHMudnkgKiBjbGFtcGVkRHQ7XG5cbiAgICAvLyA3LiBCYXR0ZXJ5IFBvd2VyIERyYXcgKHF1YWRyYXRpYyB3aXRoIHRocm90dGxlLCBwZW5hbGl6ZWQgaWYgdG9ycXVlIHVuYmFsYW5jZWQpXG4gICAgbGV0IHBvd2VyU3EgPSAwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBwb3dlclNxICs9IHMubW90b3JUaHJvdHRsZXNbaV0gKiBzLm1vdG9yVGhyb3R0bGVzW2ldO1xuICAgIH1cbiAgICBjb25zdCB0b3JxdWVQZW5hbHR5ID0gcy50b3JxdWVCYWxhbmNlZCA/IDEuMCA6IDEuNDU7XG4gICAgY29uc3QgZWNvRmFjdG9yID0gaGFzRWNvID8gMC43NSA6IDEuMDtcbiAgICBjb25zdCBkcmFpblJhdGUgPSAoMC4zNSArIHBvd2VyU3EgKiAxLjQ1KSAqIG0uYmF0dGVyeURyYWluU2NhbGUgKiB0b3JxdWVQZW5hbHR5ICogZWNvRmFjdG9yO1xuICAgIHMucG93ZXJEcmF3S3cgPSBOdW1iZXIoKDAuMTUgKyBwb3dlclNxICogMC44NSAqIHRvcnF1ZVBlbmFsdHkgKiBlY29GYWN0b3IpLnRvRml4ZWQoMikpO1xuICAgIHMuYmF0dGVyeSA9IE1hdGgubWF4KDAsIHMuYmF0dGVyeSAtIGRyYWluUmF0ZSAqIGNsYW1wZWREdCk7XG5cbiAgICAvLyA4LiBXb3JsZCBCb3VuZHMgJiBPYnN0YWNsZSBDb2xsaXNpb25zXG4gICAgdGhpcy5yZXNvbHZlQ29sbGlzaW9ucyhjbGFtcGVkRHQpO1xuXG4gICAgLy8gOS4gQ2FyZ28gUGlja3VwICYgQ2FycnlpbmdcbiAgICBpZiAobS5jYXJnbyAmJiAhcy5oYXNDYXJnbykge1xuICAgICAgY29uc3QgZHggPSBzLnggLSBzLmNhcmdvWDtcbiAgICAgIGNvbnN0IGR5ID0gcy55IC0gcy5jYXJnb1k7XG4gICAgICBpZiAoTWF0aC5oeXBvdChkeCwgZHkpIDwgNjQpIHtcbiAgICAgICAgcy5oYXNDYXJnbyA9IHRydWU7XG4gICAgICAgIHRoaXMuZXZlbnRzLm9uQ2FyZ29QaWNrdXA/LigpO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAobS5jYXJnbyAmJiBzLmhhc0NhcmdvKSB7XG4gICAgICBzLmNhcmdvWCA9IHMueCAtIE1hdGguc2luKHMucGl0Y2gpICogMjY7XG4gICAgICBzLmNhcmdvWSA9IHMueSArIE1hdGguY29zKHMucGl0Y2gpICogMjg7XG4gICAgfVxuXG4gICAgLy8gMTAuIERlbGl2ZXJ5IFBhZCBMYW5kaW5nIENoZWNrXG4gICAgdGhpcy5jaGVja0RlbGl2ZXJ5TGFuZGluZyhjbGFtcGVkRHQpO1xuXG4gICAgLy8gMTEuIFRlbGVtZXRyeSBEZXJpdmVkIFJlYWRvdXRzXG4gICAgY29uc3QgZmxvb3JZID0gbS53b3JsZEhlaWdodCAtIEZMT09SX01BUkdJTjtcbiAgICBzLmFsdGl0dWRlTSA9IE1hdGgubWF4KDAsIE51bWJlcigoKGZsb29yWSAtIChzLnkgKyBEUk9ORV9IQUxGX0gpKSAvIDI4KS50b0ZpeGVkKDEpKSk7XG4gICAgcy5zcGVlZE1zID0gTnVtYmVyKChNYXRoLmh5cG90KHMudngsIHMudnkpIC8gMjgpLnRvRml4ZWQoMSkpO1xuXG4gICAgLy8gMTIuIFJlY29yZCBSZXdpbmQgU25hcHNob3QgYXQgMzAgSHpcbiAgICB0aGlzLmhpc3RvcnlBY2N1bSArPSBjbGFtcGVkRHQ7XG4gICAgY29uc3Qgc3RlcEludCA9IDEgLyBISVNUT1JZX0haO1xuICAgIGlmICh0aGlzLmhpc3RvcnlBY2N1bSA+PSBzdGVwSW50KSB7XG4gICAgICB0aGlzLmhpc3RvcnlBY2N1bSAtPSBzdGVwSW50O1xuICAgICAgdGhpcy5oaXN0b3J5LnB1c2goe1xuICAgICAgICB4OiBzLngsXG4gICAgICAgIHk6IHMueSxcbiAgICAgICAgdng6IHMudngsXG4gICAgICAgIHZ5OiBzLnZ5LFxuICAgICAgICBwaXRjaDogcy5waXRjaCxcbiAgICAgICAgcGl0Y2hSYXRlOiBzLnBpdGNoUmF0ZSxcbiAgICAgICAgeWF3QW5nbGU6IHMueWF3QW5nbGUsXG4gICAgICAgIHlhd1JhdGU6IHMueWF3UmF0ZSxcbiAgICAgICAgY29sbGVjdGl2ZTogcy5jb2xsZWN0aXZlLFxuICAgICAgICBiYXR0ZXJ5OiBzLmJhdHRlcnksXG4gICAgICAgIGhhc0NhcmdvOiBzLmhhc0NhcmdvLFxuICAgICAgICBjYXJnb1g6IHMuY2FyZ29YLFxuICAgICAgICBjYXJnb1k6IHMuY2FyZ29ZLFxuICAgICAgICBlbGFwc2VkU2VjOiBzLmVsYXBzZWRTZWMsXG4gICAgICAgIG1vdG9yVGhyb3R0bGVzOiBbLi4ucy5tb3RvclRocm90dGxlc10sXG4gICAgICB9KTtcbiAgICAgIGlmICh0aGlzLmhpc3RvcnkubGVuZ3RoID4gTUFYX0hJU1RPUllfRlJBTUVTKSB7XG4gICAgICAgIHRoaXMuaGlzdG9yeS5zaGlmdCgpO1xuICAgICAgfVxuICAgICAgcy5yZXdpbmRBdmFpbGFibGVTZWMgPSB0aGlzLmhpc3RvcnkubGVuZ3RoIC8gSElTVE9SWV9IWjtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlc29sdmVDb2xsaXNpb25zKF9kdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgY29uc3QgbSA9IHRoaXMubWlzc2lvbjtcbiAgICBjb25zdCBmbG9vclkgPSBtLndvcmxkSGVpZ2h0IC0gRkxPT1JfTUFSR0lOO1xuXG4gICAgLy8gTGVmdCAvIFJpZ2h0IGJvdW5kc1xuICAgIGlmIChzLnggPCBEUk9ORV9IQUxGX1cgKyAxNikge1xuICAgICAgcy54ID0gRFJPTkVfSEFMRl9XICsgMTY7XG4gICAgICBzLnZ4ID0gTWF0aC5hYnMocy52eCkgKiAwLjM7XG4gICAgfSBlbHNlIGlmIChzLnggPiBtLndvcmxkV2lkdGggLSBEUk9ORV9IQUxGX1cgLSAxNikge1xuICAgICAgcy54ID0gbS53b3JsZFdpZHRoIC0gRFJPTkVfSEFMRl9XIC0gMTY7XG4gICAgICBzLnZ4ID0gLU1hdGguYWJzKHMudngpICogMC4zO1xuICAgIH1cblxuICAgIC8vIENlaWxpbmdcbiAgICBpZiAocy55IDwgQ0VJTElOR19NQVJHSU4gKyBEUk9ORV9IQUxGX0gpIHtcbiAgICAgIHMueSA9IENFSUxJTkdfTUFSR0lOICsgRFJPTkVfSEFMRl9IO1xuICAgICAgaWYgKHMudnkgPCAtMTUwKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlSW1wYWN0KE1hdGguYWJzKHMudnkpLCAnQ2VpbGluZyBzdHJpa2UhJyk7XG4gICAgICB9XG4gICAgICBzLnZ5ID0gTWF0aC5hYnMocy52eSkgKiAwLjI1O1xuICAgIH1cblxuICAgIC8vIFN0YXJ0IFBhZCAmIERlbGl2ZXJ5IFBhZCBkZWNrIGNvbGxpc2lvblxuICAgIGNvbnN0IHBhZHMgPSBbbS5zdGFydFBhZCwgbS5kZWxpdmVyeVBhZF07XG4gICAgZm9yIChjb25zdCBwYWQgb2YgcGFkcykge1xuICAgICAgY29uc3QgaGFsZlcgPSBwYWQud2lkdGggKiAwLjU7XG4gICAgICBpZiAoXG4gICAgICAgIHMueCArIERST05FX0hBTEZfVyAqIDAuNiA+IHBhZC54IC0gaGFsZlcgJiZcbiAgICAgICAgcy54IC0gRFJPTkVfSEFMRl9XICogMC42IDwgcGFkLnggKyBoYWxmV1xuICAgICAgKSB7XG4gICAgICAgIGNvbnN0IHBhZFRvcCA9IHBhZC55IC0gMTI7XG4gICAgICAgIGlmIChzLnkgKyBEUk9ORV9IQUxGX0ggPiBwYWRUb3AgJiYgcy55IC0gRFJPTkVfSEFMRl9IIDwgcGFkLnkgKyAxOCAmJiBzLnZ5ID49IDApIHtcbiAgICAgICAgICBjb25zdCBpbXBhY3QgPSBNYXRoLmh5cG90KHMudnggKiAwLjQsIHMudnkpO1xuICAgICAgICAgIGlmIChpbXBhY3QgPiAyMTUgfHwgTWF0aC5hYnMocy5waXRjaCkgPiAwLjQ4KSB7XG4gICAgICAgICAgICB0aGlzLmhhbmRsZUltcGFjdChpbXBhY3QsICdIYXJkIHRvdWNoZG93biBvbiBwYWQhJyk7XG4gICAgICAgICAgfSBlbHNlIGlmIChpbXBhY3QgPiA3NSkge1xuICAgICAgICAgICAgdGhpcy5ldmVudHMub25Db2xsaXNpb24/LihmYWxzZSwgaW1wYWN0KTtcbiAgICAgICAgICB9XG4gICAgICAgICAgcy55ID0gcGFkVG9wIC0gRFJPTkVfSEFMRl9IO1xuICAgICAgICAgIHMudnkgPSAwO1xuICAgICAgICAgIHMudnggKj0gMC44MjtcbiAgICAgICAgICBzLnBpdGNoICo9IDAuODtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEZsb29yIGNvbGxpc2lvblxuICAgIGlmIChzLnkgKyBEUk9ORV9IQUxGX0ggPiBmbG9vclkpIHtcbiAgICAgIGNvbnN0IGltcGFjdCA9IE1hdGguaHlwb3Qocy52eCAqIDAuNCwgcy52eSk7XG4gICAgICBpZiAoaW1wYWN0ID4gMjE1KSB7XG4gICAgICAgIHRoaXMuaGFuZGxlSW1wYWN0KGltcGFjdCwgJ0hhcmQgZ3JvdW5kIGltcGFjdCEnKTtcbiAgICAgIH0gZWxzZSBpZiAoaW1wYWN0ID4gODApIHtcbiAgICAgICAgdGhpcy5ldmVudHMub25Db2xsaXNpb24/LihmYWxzZSwgaW1wYWN0KTtcbiAgICAgIH1cbiAgICAgIHMueSA9IGZsb29yWSAtIERST05FX0hBTEZfSDtcbiAgICAgIHMudnkgPSAwO1xuICAgICAgcy52eCAqPSAwLjg7XG4gICAgICBzLnBpdGNoICo9IDAuODU7XG4gICAgfVxuXG4gICAgLy8gT2JzdGFjbGUgQmVhbXMgKEFBQkIgdnMgZHJvbmUgY29yZSBib3gpXG4gICAgZm9yIChjb25zdCBvYnMgb2YgbS5vYnN0YWNsZXMpIHtcbiAgICAgIGNvbnN0IGxlZnQgPSBvYnMueCAtIG9icy53ICogMC41O1xuICAgICAgY29uc3QgcmlnaHQgPSBvYnMueCArIG9icy53ICogMC41O1xuICAgICAgY29uc3QgdG9wID0gb2JzLnkgLSBvYnMuaCAqIDAuNTtcbiAgICAgIGNvbnN0IGJvdHRvbSA9IG9icy55ICsgb2JzLmggKiAwLjU7XG5cbiAgICAgIGNvbnN0IGRMZWZ0ID0gcy54IC0gRFJPTkVfSEFMRl9XICogMC44MjtcbiAgICAgIGNvbnN0IGRSaWdodCA9IHMueCArIERST05FX0hBTEZfVyAqIDAuODI7XG4gICAgICBjb25zdCBkVG9wID0gcy55IC0gRFJPTkVfSEFMRl9IICogMC44NTtcbiAgICAgIGNvbnN0IGRCb3R0b20gPSBzLnkgKyBEUk9ORV9IQUxGX0ggKiAwLjg1O1xuXG4gICAgICBpZiAoZFJpZ2h0ID4gbGVmdCAmJiBkTGVmdCA8IHJpZ2h0ICYmIGRCb3R0b20gPiB0b3AgJiYgZFRvcCA8IGJvdHRvbSkge1xuICAgICAgICBjb25zdCBvdmVybGFwTGVmdCA9IGRSaWdodCAtIGxlZnQ7XG4gICAgICAgIGNvbnN0IG92ZXJsYXBSaWdodCA9IHJpZ2h0IC0gZExlZnQ7XG4gICAgICAgIGNvbnN0IG92ZXJsYXBUb3AgPSBkQm90dG9tIC0gdG9wO1xuICAgICAgICBjb25zdCBvdmVybGFwQm90dG9tID0gYm90dG9tIC0gZFRvcDtcbiAgICAgICAgY29uc3QgbWluT3ZlcmxhcCA9IE1hdGgubWluKG92ZXJsYXBMZWZ0LCBvdmVybGFwUmlnaHQsIG92ZXJsYXBUb3AsIG92ZXJsYXBCb3R0b20pO1xuICAgICAgICBjb25zdCBpbXBhY3QgPSBNYXRoLmh5cG90KHMudngsIHMudnkpO1xuXG4gICAgICAgIGlmIChtaW5PdmVybGFwID09PSBvdmVybGFwVG9wKSB7XG4gICAgICAgICAgcy55IC09IG92ZXJsYXBUb3A7XG4gICAgICAgICAgaWYgKGltcGFjdCA+IDE4NSkgdGhpcy5oYW5kbGVJbXBhY3QoaW1wYWN0LCAnU3RydWNrIHN0ZWVsIGdpcmRlciEnKTtcbiAgICAgICAgICBlbHNlIHRoaXMuZXZlbnRzLm9uQ29sbGlzaW9uPy4oZmFsc2UsIGltcGFjdCk7XG4gICAgICAgICAgcy52eSA9IC1NYXRoLmFicyhzLnZ5KSAqIDAuMjU7XG4gICAgICAgIH0gZWxzZSBpZiAobWluT3ZlcmxhcCA9PT0gb3ZlcmxhcEJvdHRvbSkge1xuICAgICAgICAgIHMueSArPSBvdmVybGFwQm90dG9tO1xuICAgICAgICAgIGlmIChpbXBhY3QgPiAxNTUpIHRoaXMuaGFuZGxlSW1wYWN0KGltcGFjdCwgJ1Byb3BlbGxlcnMgY2xpcHBlZCBvdmVyaGVhZCBiZWFtIScpO1xuICAgICAgICAgIGVsc2UgdGhpcy5ldmVudHMub25Db2xsaXNpb24/LihmYWxzZSwgaW1wYWN0KTtcbiAgICAgICAgICBzLnZ5ID0gTWF0aC5hYnMocy52eSkgKiAwLjM1O1xuICAgICAgICB9IGVsc2UgaWYgKG1pbk92ZXJsYXAgPT09IG92ZXJsYXBMZWZ0KSB7XG4gICAgICAgICAgcy54IC09IG92ZXJsYXBMZWZ0O1xuICAgICAgICAgIGlmIChpbXBhY3QgPiAxNjUpIHRoaXMuaGFuZGxlSW1wYWN0KGltcGFjdCwgJ0NvbGxpZGVkIHdpdGggZ2lyZGVyIScpO1xuICAgICAgICAgIGVsc2UgdGhpcy5ldmVudHMub25Db2xsaXNpb24/LihmYWxzZSwgaW1wYWN0KTtcbiAgICAgICAgICBzLnZ4ID0gLU1hdGguYWJzKHMudngpICogMC4zNTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzLnggKz0gb3ZlcmxhcFJpZ2h0O1xuICAgICAgICAgIGlmIChpbXBhY3QgPiAxNjUpIHRoaXMuaGFuZGxlSW1wYWN0KGltcGFjdCwgJ0NvbGxpZGVkIHdpdGggZ2lyZGVyIScpO1xuICAgICAgICAgIGVsc2UgdGhpcy5ldmVudHMub25Db2xsaXNpb24/LihmYWxzZSwgaW1wYWN0KTtcbiAgICAgICAgICBzLnZ4ID0gTWF0aC5hYnMocy52eCkgKiAwLjM1O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQmF0dGVyeSBkZXBsZXRpb24gY2hlY2sgd2hlbiBzdGFsbGVkIG9uIGdyb3VuZFxuICAgIGlmIChzLmJhdHRlcnkgPD0gMC4wMSAmJiBNYXRoLmFicyhzLnZ5KSA8IDUgJiYgcy55ICsgRFJPTkVfSEFMRl9IID49IGZsb29yWSAtIDQpIHtcbiAgICAgIGlmICghcy5jcmFzaGVkICYmICFzLmNhcmdvRGVsaXZlcmVkKSB7XG4gICAgICAgIHMuY3Jhc2hlZCA9IHRydWU7XG4gICAgICAgIHMuY3Jhc2hSZWFzb24gPSAnQmF0dGVyeSBkZXBsZXRlZCBiZWZvcmUgcmVhY2hpbmcgdGhlIERlbGl2ZXJ5IFBhZCEnO1xuICAgICAgICBzLmNyYXNoQ291bnQgKz0gMTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUltcGFjdChpbXBhY3RTcGVlZDogbnVtYmVyLCByZWFzb246IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGlmIChzLmNyYXNoZWQpIHJldHVybjtcbiAgICBzLmNyYXNoZWQgPSB0cnVlO1xuICAgIHMuY3Jhc2hSZWFzb24gPSByZWFzb247XG4gICAgcy5jcmFzaENvdW50ICs9IDE7XG4gICAgdGhpcy5ldmVudHMub25Db2xsaXNpb24/Lih0cnVlLCBpbXBhY3RTcGVlZCk7XG4gIH1cblxuICBwcml2YXRlIGNoZWNrRGVsaXZlcnlMYW5kaW5nKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBjb25zdCBwYWQgPSB0aGlzLm1pc3Npb24uZGVsaXZlcnlQYWQ7XG4gICAgY29uc3QgaGFsZlcgPSBwYWQud2lkdGggKiAwLjQ4O1xuICAgIGNvbnN0IHBhZFRvcCA9IHBhZC55IC0gMTI7XG5cbiAgICBjb25zdCBvdmVyUGFkID0gTWF0aC5hYnMocy54IC0gcGFkLngpIDw9IGhhbGZXO1xuICAgIGNvbnN0IHRvdWNoaW5nUGFkID0gTWF0aC5hYnMocy55ICsgRFJPTkVfSEFMRl9IIC0gcGFkVG9wKSA8PSAxMDtcbiAgICBjb25zdCBzdGFibGUgPSBNYXRoLmh5cG90KHMudngsIHMudnkpIDwgNTUgJiYgTWF0aC5hYnMocy5waXRjaCkgPCAwLjI4ICYmIHMudG9ycXVlQmFsYW5jZWQ7XG5cbiAgICBpZiAocy5oYXNDYXJnbyAmJiBvdmVyUGFkICYmIHRvdWNoaW5nUGFkICYmIHN0YWJsZSkge1xuICAgICAgcy5sYW5kZWRUaW1lciArPSBkdDtcbiAgICAgIGlmIChzLmxhbmRlZFRpbWVyID49IDAuNCkge1xuICAgICAgICBzLmNhcmdvRGVsaXZlcmVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5ldmVudHMub25NaXNzaW9uQ29tcGxldGU/LigpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBzLmxhbmRlZFRpbWVyID0gTWF0aC5tYXgoMCwgcy5sYW5kZWRUaW1lciAtIGR0ICogMik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhcHBseVNuYXBzaG90KHNuYXA6IEhpc3RvcnlGcmFtZSk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIHMueCA9IHNuYXAueDtcbiAgICBzLnkgPSBzbmFwLnk7XG4gICAgcy52eCA9IHNuYXAudng7XG4gICAgcy52eSA9IHNuYXAudnk7XG4gICAgcy5waXRjaCA9IHNuYXAucGl0Y2g7XG4gICAgcy5waXRjaFJhdGUgPSBzbmFwLnBpdGNoUmF0ZTtcbiAgICBzLnlhd0FuZ2xlID0gc25hcC55YXdBbmdsZTtcbiAgICBzLnlhd1JhdGUgPSBzbmFwLnlhd1JhdGU7XG4gICAgcy5jb2xsZWN0aXZlID0gc25hcC5jb2xsZWN0aXZlO1xuICAgIHMuYmF0dGVyeSA9IHNuYXAuYmF0dGVyeTtcbiAgICBzLmhhc0NhcmdvID0gc25hcC5oYXNDYXJnbztcbiAgICBzLmNhcmdvWCA9IHNuYXAuY2FyZ29YO1xuICAgIHMuY2FyZ29ZID0gc25hcC5jYXJnb1k7XG4gICAgcy5lbGFwc2VkU2VjID0gc25hcC5lbGFwc2VkU2VjO1xuICAgIHMubW90b3JUaHJvdHRsZXMgPSBbLi4uc25hcC5tb3RvclRocm90dGxlc107XG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgRmxpZ2h0QXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgc3ludGhTdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgcm90b3JPc2MxOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHJvdG9yT3NjMjogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByb3RvckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgd2luZEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgd2luZEZpbHRlcjogQmlxdWFkRmlsdGVyTm9kZSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3F1YWRyb3Rvcl9mbGlnaHRfbGFiX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fZmxpZ2h0X2xhYi5tcDMnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICB3aXJlOiAnYXNzZXRzL2F1ZGlvL3NmeF93aXJlLndhdicsXG4gICAgICBiYWxhbmNlZDogJ2Fzc2V0cy9hdWRpby9zZnhfYmFsYW5jZWQud2F2JyxcbiAgICAgIGNvbGxpc2lvbjogJ2Fzc2V0cy9hdWRpby9zZnhfY29sbGlzaW9uLndhdicsXG4gICAgICByZXdpbmQ6ICdhc3NldHMvYXVkaW8vc2Z4X3Jld2luZC53YXYnLFxuICAgICAgcGlja3VwOiAnYXNzZXRzL2F1ZGlvL3NmeF9waWNrdXAud2F2JyxcbiAgICAgIHN1Y2Nlc3M6ICdhc3NldHMvYXVkaW8vc2Z4X3N1Y2Nlc3Mud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogNjAwIH0pO1xuICAgIHRoaXMuZW5zdXJlQ29udGludW91c1N5bnRocygpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbnN1cmVDb250aW51b3VzU3ludGhzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN5bnRoU3RhcnRlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBzZnhHYWluID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgdGhpcy5zeW50aFN0YXJ0ZWQgPSB0cnVlO1xuXG4gICAgdHJ5IHtcbiAgICAgIC8vIFJvdG9yIHdoaXJyaW5nIHR3aW4gc2F3dG9vdGgvdHJpYW5nbGUgdGhyb3VnaCBsb3dwYXNzIGZpbHRlclxuICAgICAgY29uc3QgckZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICAgIHJGaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIHJGaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gMzYwO1xuXG4gICAgICBjb25zdCByR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICByR2Fpbi5nYWluLnZhbHVlID0gMC4wMDAxO1xuXG4gICAgICBjb25zdCBvc2MxID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIG9zYzEudHlwZSA9ICdzYXd0b290aCc7XG4gICAgICBvc2MxLmZyZXF1ZW5jeS52YWx1ZSA9IDg4O1xuXG4gICAgICBjb25zdCBvc2MyID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIG9zYzIudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MyLmZyZXF1ZW5jeS52YWx1ZSA9IDE3NjtcblxuICAgICAgb3NjMS5jb25uZWN0KHJGaWx0ZXIpO1xuICAgICAgb3NjMi5jb25uZWN0KHJGaWx0ZXIpO1xuICAgICAgckZpbHRlci5jb25uZWN0KHJHYWluKTtcbiAgICAgIHJHYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG5cbiAgICAgIG9zYzEuc3RhcnQoKTtcbiAgICAgIG9zYzIuc3RhcnQoKTtcblxuICAgICAgdGhpcy5yb3Rvck9zYzEgPSBvc2MxO1xuICAgICAgdGhpcy5yb3Rvck9zYzIgPSBvc2MyO1xuICAgICAgdGhpcy5yb3RvckdhaW4gPSByR2FpbjtcblxuICAgICAgLy8gV2luZCB3aG9vc2ggZmlsdGVyZWQgbm9pc2VcbiAgICAgIGNvbnN0IGJ1ZmZlclNpemUgPSBjdHguc2FtcGxlUmF0ZSAqIDI7XG4gICAgICBjb25zdCBub2lzZUJ1ZiA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgYnVmZmVyU2l6ZSwgY3R4LnNhbXBsZVJhdGUpO1xuICAgICAgY29uc3QgZGF0YSA9IG5vaXNlQnVmLmdldENoYW5uZWxEYXRhKDApO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBidWZmZXJTaXplOyBpKyspIHtcbiAgICAgICAgZGF0YVtpXSA9IE1hdGgucmFuZG9tKCkgKiAyIC0gMTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IG5vaXNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgbm9pc2UuYnVmZmVyID0gbm9pc2VCdWY7XG4gICAgICBub2lzZS5sb29wID0gdHJ1ZTtcblxuICAgICAgY29uc3Qgd0ZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICAgIHdGaWx0ZXIudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgICB3RmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDMyMDtcbiAgICAgIHdGaWx0ZXIuUS52YWx1ZSA9IDEuNjtcblxuICAgICAgY29uc3Qgd0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgd0dhaW4uZ2Fpbi52YWx1ZSA9IDAuMDAwMTtcblxuICAgICAgbm9pc2UuY29ubmVjdCh3RmlsdGVyKTtcbiAgICAgIHdGaWx0ZXIuY29ubmVjdCh3R2Fpbik7XG4gICAgICB3R2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgbm9pc2Uuc3RhcnQoKTtcblxuICAgICAgdGhpcy53aW5kRmlsdGVyID0gd0ZpbHRlcjtcbiAgICAgIHRoaXMud2luZEdhaW4gPSB3R2FpbjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBXZWIgQXVkaW8gZ3JhcGggZXJyb3JzIGluIHJlc3RyaWN0ZWQgaGVhZGxlc3MgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZVRlbGVtZXRyeVNvdW5kKGF2Z1Rocm90dGxlOiBudW1iZXIsIHdpbmRNYWc6IG51bWJlciwgYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGlmICghY3R4IHx8ICF0aGlzLnJvdG9yR2FpbiB8fCAhdGhpcy5yb3Rvck9zYzEgfHwgIXRoaXMucm90b3JPc2MyKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgdGFyZ2V0Um90b3JHYWluID0gYWN0aXZlID8gTWF0aC5taW4oMC4xMSwgMC4wMTIgKyBhdmdUaHJvdHRsZSAqIDAuMDk1KSA6IDAuMDAwMTtcbiAgICBjb25zdCBiYXNlRnJlcSA9IDY4ICsgYXZnVGhyb3R0bGUgKiAxNDU7XG5cbiAgICB0aGlzLnJvdG9yR2Fpbi5nYWluLnNldFRhcmdldEF0VGltZSh0YXJnZXRSb3RvckdhaW4sIG5vdywgMC4wNik7XG4gICAgdGhpcy5yb3Rvck9zYzEuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZShiYXNlRnJlcSwgbm93LCAwLjA1KTtcbiAgICB0aGlzLnJvdG9yT3NjMi5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKGJhc2VGcmVxICogMi4wMiwgbm93LCAwLjA1KTtcblxuICAgIGlmICh0aGlzLndpbmRHYWluICYmIHRoaXMud2luZEZpbHRlcikge1xuICAgICAgY29uc3Qgd2luZE5vcm0gPSBNYXRoLm1pbigxLCB3aW5kTWFnIC8gMTYwKTtcbiAgICAgIGNvbnN0IHRhcmdldFdpbmRHYWluID0gYWN0aXZlICYmIHdpbmROb3JtID4gMC4wNSA/IHdpbmROb3JtICogMC4xNCA6IDAuMDAwMTtcbiAgICAgIHRoaXMud2luZEdhaW4uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUodGFyZ2V0V2luZEdhaW4sIG5vdywgMC4wOCk7XG4gICAgICB0aGlzLndpbmRGaWx0ZXIuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZSgyNDAgKyB3aW5kTm9ybSAqIDQ4MCwgbm93LCAwLjA4KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5V2lyZVRvZ2dsZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3dpcmUnLCB7IHZvbHVtZTogMC43LCBqaXR0ZXI6IDAuMDUgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUJhbGFuY2VkKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnYmFsYW5jZWQnLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q29sbGlzaW9uKGhhcmQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NvbGxpc2lvbicsIHsgdm9sdW1lOiBoYXJkID8gMC44NSA6IDAuNCwgcmF0ZTogaGFyZCA/IDAuOTIgOiAxLjE1IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlSZXdpbmQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdyZXdpbmQnLCB7IHZvbHVtZTogMC42NSwgbWluR2FwTXM6IDI2MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UGlja3VwKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGlja3VwJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVN1Y2Nlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdWNjZXNzJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBuZXh0ID0gIXRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMuYXVkaW8uc2V0TXV0ZWQobmV4dCk7XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgR2VhcklkLCBTYXZlRGF0YSB9IGZyb20gJy4uL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAncXVhZHJvdG9yX2ZsaWdodF9sYWJfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBtaXNzaW9uU3RhcnM6IHt9LFxuICBlcXVpcHBlZEdlYXI6IFtdLFxuICBzZWVuTGVzc29uczogW10sXG4gIG11dGVkOiBmYWxzZSxcbn07XG5cbmV4cG9ydCBjbGFzcyBQcm9ncmVzc1N0b3JlIHtcbiAgcHVibGljIGRhdGE6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIHByaXZhdGUgdW5zdWJzY3JpYmVBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgcHVibGljIGFzeW5jIGh5ZHJhdGUoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gICAgaWYgKHJhdyAmJiB0eXBlb2YgcmF3ID09PSAnb2JqZWN0Jykge1xuICAgICAgdGhpcy5kYXRhID0ge1xuICAgICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgICBtaXNzaW9uU3RhcnM6XG4gICAgICAgICAgcmF3Lm1pc3Npb25TdGFycyAmJiB0eXBlb2YgcmF3Lm1pc3Npb25TdGFycyA9PT0gJ29iamVjdCdcbiAgICAgICAgICAgID8geyAuLi5yYXcubWlzc2lvblN0YXJzIH1cbiAgICAgICAgICAgIDoge30sXG4gICAgICAgIGVxdWlwcGVkR2VhcjogQXJyYXkuaXNBcnJheShyYXcuZXF1aXBwZWRHZWFyKVxuICAgICAgICAgID8gKHJhdy5lcXVpcHBlZEdlYXIgYXMgR2VhcklkW10pXG4gICAgICAgICAgOiBbXSxcbiAgICAgICAgc2Vlbkxlc3NvbnM6IEFycmF5LmlzQXJyYXkocmF3LnNlZW5MZXNzb25zKSA/IFsuLi5yYXcuc2Vlbkxlc3NvbnNdIDogW10sXG4gICAgICAgIG11dGVkOiBCb29sZWFuKHJhdy5tdXRlZCksXG4gICAgICB9O1xuICAgIH1cblxuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSA9IHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gdGhpcy5kYXRhLCB7XG4gICAgICBpbnRlcnZhbE1zOiAxMjAwMCxcbiAgICAgIGtleTogU0FWRV9LRVksXG4gICAgfSk7XG4gICAgcmV0dXJuIHRoaXMuZGF0YTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRUb3RhbFN0YXJzKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIE9iamVjdC52YWx1ZXModGhpcy5kYXRhLm1pc3Npb25TdGFycykucmVkdWNlKChhLCBiKSA9PiBhICsgKE51bWJlci5pc0Zpbml0ZShiKSA/IGIgOiAwKSwgMCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0TWlzc2lvblN0YXJzKG1pc3Npb25JZDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5kYXRhLm1pc3Npb25TdGFyc1ttaXNzaW9uSWRdID8/IDA7XG4gIH1cblxuICBwdWJsaWMgcmVjb3JkTWlzc2lvblN0YXJzKG1pc3Npb25JZDogbnVtYmVyLCBzdGFyczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcHJldiA9IHRoaXMuZGF0YS5taXNzaW9uU3RhcnNbbWlzc2lvbklkXSA/PyAwO1xuICAgIGlmIChzdGFycyA+IHByZXYpIHtcbiAgICAgIHRoaXMuZGF0YS5taXNzaW9uU3RhcnNbbWlzc2lvbklkXSA9IHN0YXJzO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuZGF0YSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRvZ2dsZUdlYXIoZ2VhcklkOiBHZWFySWQpOiBib29sZWFuIHtcbiAgICBjb25zdCBpZHggPSB0aGlzLmRhdGEuZXF1aXBwZWRHZWFyLmluZGV4T2YoZ2VhcklkKTtcbiAgICBpZiAoaWR4ID49IDApIHtcbiAgICAgIHRoaXMuZGF0YS5lcXVpcHBlZEdlYXIuc3BsaWNlKGlkeCwgMSk7XG4gICAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgdGhpcy5kYXRhKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgdGhpcy5kYXRhLmVxdWlwcGVkR2Vhci5wdXNoKGdlYXJJZCk7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuZGF0YSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgbWFya0xlc3NvblNlZW4obGVzc29uSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kYXRhLnNlZW5MZXNzb25zLmluY2x1ZGVzKGxlc3NvbklkKSkge1xuICAgICAgdGhpcy5kYXRhLnNlZW5MZXNzb25zLnB1c2gobGVzc29uSWQpO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuZGF0YSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGhhc1NlZW5MZXNzb24obGVzc29uSWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmRhdGEuc2Vlbkxlc3NvbnMuaW5jbHVkZXMobGVzc29uSWQpO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlPy4oKTtcbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSBudWxsO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgTGVzc29uRGVmIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTEVTU09OUzogUmVjb3JkPHN0cmluZywgTGVzc29uRGVmPiA9IHtcbiAgdG9ycXVlX2Jhc2ljczoge1xuICAgIGlkOiAndG9ycXVlX2Jhc2ljcycsXG4gICAga2lja2VyOiAnRkxJR0hUIEFDQURFTVkgLy8gQ09OQ0VQVCAwMScsXG4gICAgdGl0bGU6ICdDb3VudGVyLVJvdGF0aW5nIFByb3BzICYgVG9ycXVlJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0V2ZXJ5IHNwaW5uaW5nIHByb3BlbGxlciBwdXNoZXMgYWlyIG9uZSB3YXlcdTIwMTRhbmQgcHVzaGVzIHRoZSBkcm9uZSBmcmFtZSB0aGUgb3Bwb3NpdGUgd2F5ISBUaGF0IHR3aXN0aW5nIGZvcmNlIGlzIGNhbGxlZCB0b3JxdWUuIFJpZ2h0IG5vdywgeW91ciBxdWFkY29wdGVyIGhhcyAzIENsb2Nrd2lzZSAoQ1cpIG1vdG9ycyBhbmQgb25seSAxIENvdW50ZXItQ2xvY2t3aXNlIChDQ1cpIG1vdG9yLCBzbyBpdCB3aWxsIHNwaW4gb3V0IG9mIGNvbnRyb2whJyxcbiAgICB3aHlJdFdvcmtzOlxuICAgICAgJ0ZpeCB0aGUgd2lyaW5nIGluIHRoZSBNb3RvciBEZWNrIChib3R0b20tbGVmdCk6IHRhcCBtb3RvciBNMiAob3IgcHJlc3Mga2V5IDIpIHRvIHN3aXRjaCBpdCB0byBDQ1cuIFdpdGggMiBDVyBhbmQgMiBDQ1cgbW90b3JzIG9uIG9wcG9zaXRlIGNvcm5lcnMsIHRoZWlyIHR3aXN0cyBjYW5jZWwgb3V0IHRvIDAuMCBOXHUwMEI3bVx1MjAxNGdpdmluZyB5b3Ugcm9jay1zdGVhZHkgaG92ZXIhJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbC1Xb3JsZCBFbmdpbmVlcmluZzogSGVsaWNvcHRlcnMgbmVlZCBhIHRhaWwgcm90b3IgdG8gZmlnaHQgbWFpbi1yb3RvciB0b3JxdWUsIGJ1dCBxdWFkY29wdGVycyBjYW5jZWwgdG9ycXVlIHVzaW5nIHR3byBDVyBhbmQgdHdvIENDVyBwcm9wZWxsZXJzIHdpdGggemVybyBleHRyYSBtb3ZpbmcgcGFydHMuJyxcbiAgICBjdGFMYWJlbDogJ09wZW4gRmxpZ2h0IENvbnRyb2xzJyxcbiAgfSxcbiAgZGlmZmVyZW50aWFsX3RocnVzdDoge1xuICAgIGlkOiAnZGlmZmVyZW50aWFsX3RocnVzdCcsXG4gICAga2lja2VyOiAnRkxJR0hUIEFDQURFTVkgLy8gQ09OQ0VQVCAwMicsXG4gICAgdGl0bGU6ICdEaWZmZXJlbnRpYWwgVGhydXN0ICYgUGl0Y2ggQ29udHJvbCcsXG4gICAgc3VtbWFyeTpcbiAgICAgICdRdWFkY29wdGVycyBoYXZlIG5vIHJ1ZGRlcnMgb3IgZWxldmF0b3JzIGxpa2UgYWlycGxhbmVzLiBJbnN0ZWFkLCB0aGUgZmxpZ2h0IGNvbnRyb2xsZXIgY2hhbmdlcyB0aGUgc3BlZWQgb2YgaW5kaXZpZHVhbCBtb3RvcnMgYnkgdGlueSBhbW91bnRzXHUyMDE0dGhpcyBpcyBjYWxsZWQgZGlmZmVyZW50aWFsIHRocnVzdC4nLFxuICAgIHdoeUl0V29ya3M6XG4gICAgICAnVG8gZmx5IGZvcndhcmQgKHJpZ2h0KSwgdGhlIHJlYXIgbW90b3JzIHNwaW4gc2xpZ2h0bHkgZmFzdGVyIHRoYW4gdGhlIGZyb250IG1vdG9ycywgdGlsdGluZyB0aGUgbm9zZSBkb3duIHNvIHBhcnQgb2YgeW91ciBsaWZ0IHB1c2hlcyB5b3UgZm9yd2FyZC4gSG9sZCBXIC8gXHUyMTkxIGZvciBsaWZ0LCBBIC8gRCAob3IgXHUyMTkwIC8gXHUyMTkyKSB0byB0aWx0LCBhbmQgU3BhY2UgdG8gZ2VudGx5IGJyYWtlLicsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1JlYWwtV29ybGQgRW5naW5lZXJpbmc6IFRpbnkgNSVcdTIwMTMxNSUgbW90b3IgUlBNIHR3ZWFrcyBoYXBwZW4gaW4gbWlsbGlzZWNvbmRzLCBsZXR0aW5nIHNlYXJjaC1hbmQtcmVzY3VlIGRyb25lcyB3ZWF2ZSBzbW9vdGhseSBhcm91bmQgb2JzdGFjbGVzLicsXG4gICAgY3RhTGFiZWw6ICdTdGFydCBEZWxpdmVyeSBSdW4nLFxuICB9LFxuICBpbnN0YW50X3Jld2luZDoge1xuICAgIGlkOiAnaW5zdGFudF9yZXdpbmQnLFxuICAgIGtpY2tlcjogJ0ZMSUdIVCBMQUIgVE9PTCAvLyBTQUZFVFkgUkVXSU5EJyxcbiAgICB0aXRsZTogJ0luc3RhbnQgVGltZS1SZXdpbmQgVGVsZW1ldHJ5JyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ01hZGUgYSByb3VnaCBsYW5kaW5nIG9yIGJ1bXBlZCBhIGdpcmRlcj8gSG9sZCBvciB0YXAgUkVXSU5EIChrZXkgUiBvciBCYWNrc3BhY2UpIHRvIHNtb290aGx5IHJldmVyc2UgdGhlIGxhc3QgZmV3IHNlY29uZHMgb2YgZmxpZ2h0XHUyMDE0cmVzdG9yaW5nIHlvdXIgcG9zaXRpb24sIHNwZWVkLCBhbmQgYmF0dGVyeSEnLFxuICAgIHdoeUl0V29ya3M6XG4gICAgICAnWW91ciBmbGlnaHQgbG9nZ2VyIHJlY29yZHMgMzAgdGVsZW1ldHJ5IHNuYXBzaG90cyBldmVyeSBzZWNvbmQuIFJld2luZGluZyBsZXRzIHlvdSB0ZXN0IGRhcmluZyBhcHByb2FjaGVzIGFuZCBmaW5lLXR1bmUgeW91ciB0aHJvdHRsZSB3aXRob3V0IHN0YXJ0aW5nIHRoZSBlbnRpcmUgbWlzc2lvbiBvdmVyLicsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1JlYWwtV29ybGQgRW5naW5lZXJpbmc6IERyb25lIGVuZ2luZWVycyB1c2UgZmxpZ2h0LWxvZyByZXBsYXkgYW5kIGhhcmR3YXJlLWluLXRoZS1sb29wIHNpbXVsYXRvcnMgdG8gc3R1ZHkgY3Jhc2hlcyBzYWZlbHkgYmVmb3JlIGZseWluZyBleHBlbnNpdmUgcHJvdG90eXBlcy4nLFxuICAgIGN0YUxhYmVsOiAnR290IEl0IFx1MjAxNCBLZWVwIEZseWluZycsXG4gIH0sXG4gIGNyb3Nzd2luZHM6IHtcbiAgICBpZDogJ2Nyb3Nzd2luZHMnLFxuICAgIGtpY2tlcjogJ0ZMSUdIVCBBQ0FERU1ZIC8vIENPTkNFUFQgMDMnLFxuICAgIHRpdGxlOiAnQ3Jvc3N3aW5kIFpvbmVzICYgVmVjdG9yIEJhbGFuY2UnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnR2xvd2luZyB3aW5kLXN0cmVhbSB0dW5uZWxzIHB1c2ggeW91ciBkcm9uZSBzaWRld2F5cyBvciB2ZXJ0aWNhbGx5LiBXYXRjaCB0aGUgV0lORCB0ZWxlbWV0cnkgcmVhZG91dCBpbiB0aGUgdG9wIGJhciBhbmQgdGhlIGFuaW1hdGVkIGFpciBzdHJlYW1zIGFoZWFkLicsXG4gICAgd2h5SXRXb3JrczpcbiAgICAgICdUbyBob3ZlciBzdGVhZGlseSBpbiBhIGhlYWR3aW5kLCB0aWx0IHNsaWdodGx5IElOVE8gdGhlIHdpbmQgc28geW91ciBob3Jpem9udGFsIHRocnVzdCBjYW5jZWxzIHRoZSB3aW5kIHB1c2guIEluY3JlYXNlIGNvbGxlY3RpdmUgdGhyb3R0bGUgYSBiaXQgdG9vLCBiZWNhdXNlIHRpbHRpbmcgc2hhcmVzIHNvbWUgb2YgeW91ciB1cHdhcmQgbGlmdCEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdSZWFsLVdvcmxkIEVuZ2luZWVyaW5nOiBNZWRpY2FsLWRlbGl2ZXJ5IGRyb25lcyBhdXRvbWF0aWNhbGx5IGNhbGN1bGF0ZSB3aW5kIHZlY3RvcnMgc28gdGhleSBjYW4gZHJvcCBzdXBwbGllcyBhY2N1cmF0ZWx5IG9uIHJvb2Z0b3AgcGFkcyBldmVuIG9uIGJyZWV6eSBkYXlzLicsXG4gICAgY3RhTGFiZWw6ICdFbnRlciBXaW5kIFR1bm5lbCcsXG4gIH0sXG4gIGJhdHRlcnlfZWZmaWNpZW5jeToge1xuICAgIGlkOiAnYmF0dGVyeV9lZmZpY2llbmN5JyxcbiAgICBraWNrZXI6ICdGTElHSFQgQUNBREVNWSAvLyBDT05DRVBUIDA0JyxcbiAgICB0aXRsZTogJ0JhdHRlcnkgUG93ZXIgQ3VydmUgJiBFZmZpY2llbmN5JyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0VsZWN0cmljYWwgcG93ZXIgZ3Jvd3MgbXVjaCBmYXN0ZXIgdGhhbiB0aHJ1c3QhIFNsYW1taW5nIGZ1bGwgdGhyb3R0bGUgdXNlcyBkcmFtYXRpY2FsbHkgbW9yZSBiYXR0ZXJ5IHRoYW4gZ2xpZGluZyBzbW9vdGhseSBhdCBzdGVhZHkgaG92ZXIgcG93ZXIuJyxcbiAgICB3aHlJdFdvcmtzOlxuICAgICAgJ0tlZXAgeW91ciBtb3RvcnMgYmFsYW5jZWQgKDIgQ1cgKyAyIENDVyksIGF2b2lkIHN0ZWVwIGplcmt5IGNsaW1icywgYW5kIGVxdWlwIGFueSBUdW5pbmcgR2VhciB5b3UgdW5sb2NrZWQgd2l0aCBzdGFycyBpbiB0aGUgRmxpZ2h0IEFjYWRlbXkgdG8gZmluaXNoIHdpdGggaGlnaCBiYXR0ZXJ5IHJlc2VydmVzIGZvciBhIDMtU3RhciByYXRpbmchJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbC1Xb3JsZCBFbmdpbmVlcmluZzogQmVjYXVzZSBwb3dlciBzY2FsZXMgcm91Z2hseSB3aXRoIHRocnVzdCBzcXVhcmVkLCBiYXR0ZXJ5LWVmZmljaWVudCBmbGlnaHQgcGF0aHMgY2FuIGRvdWJsZSBhIGRyb25lXHUyMDE5cyByZWFsLXdvcmxkIGRlbGl2ZXJ5IHJhbmdlLicsXG4gICAgY3RhTGFiZWw6ICdCZWdpbiBFZmZpY2llbmN5IFJ1bicsXG4gIH0sXG59O1xuIiwgImltcG9ydCB7IEZsaWdodFNjZW5lIH0gZnJvbSAnLi4vc2NlbmVzL0ZsaWdodFNjZW5lJztcbmltcG9ydCB7IEZsaWdodEF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8vRmxpZ2h0QXVkaW8nO1xuaW1wb3J0IHsgUHJvZ3Jlc3NTdG9yZSB9IGZyb20gJy4uL3N0b3JhZ2UvUHJvZ3Jlc3NTdG9yZSc7XG5pbXBvcnQgeyBNSVNTSU9OUyB9IGZyb20gJy4uL2RhdGEvbWlzc2lvbnMnO1xuaW1wb3J0IHsgR0VBUl9MSVNUIH0gZnJvbSAnLi4vZGF0YS9nZWFyJztcbmltcG9ydCB7IExFU1NPTlMgfSBmcm9tICcuLi9kYXRhL2xlc3NvbnMnO1xuaW1wb3J0IHsgRHJvbmVTdGF0ZSwgR2VhcklkLCBNaXNzaW9uRGVmLCBNaXNzaW9uUmVzdWx0IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgRmxpZ2h0SFVEIHtcbiAgcHJpdmF0ZSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzY2VuZTogRmxpZ2h0U2NlbmU7XG4gIHByaXZhdGUgYXVkaW86IEZsaWdodEF1ZGlvO1xuICBwcml2YXRlIHN0b3JlOiBQcm9ncmVzc1N0b3JlO1xuXG4gIHByaXZhdGUgdGl0bGVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFRvcEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RlcEJhbm5lckVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQm90dG9tRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEhvc3RFbCE6IEhUTUxFbGVtZW50O1xuXG4gIC8vIER5bmFtaWMgVGVsZW1ldHJ5IFJlZnNcbiAgcHJpdmF0ZSBtaXNzaW9uVGl0bGVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1pc3Npb25PYmpFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJhdHRWYWxFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJhdHRGaWxsRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhbHRWYWxFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpbHRWYWxFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdpbmRWYWxFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG11dGVCdG5FbCE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIFdpcmluZyBEZWNrIFJlZnNcbiAgcHJpdmF0ZSB3aXJpbmdEZWNrRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b3JxdWVQaWxsRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb3RvckJ0bnM6IEhUTUxCdXR0b25FbGVtZW50W10gPSBbXTtcbiAgcHJpdmF0ZSBtb3RvckRpckVsczogSFRNTEVsZW1lbnRbXSA9IFtdO1xuICBwcml2YXRlIG1vdG9yUnBtRWxzOiBIVE1MRWxlbWVudFtdID0gW107XG5cbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzY2VuZVJlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgYWN0aXZlTGVzc29uSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKFxuICAgIHJvb3Q6IEhUTUxFbGVtZW50LFxuICAgIHNjZW5lOiBGbGlnaHRTY2VuZSxcbiAgICBhdWRpbzogRmxpZ2h0QXVkaW8sXG4gICAgc3RvcmU6IFByb2dyZXNzU3RvcmVcbiAgKSB7XG4gICAgdGhpcy5yb290ID0gcm9vdDtcbiAgICB0aGlzLnNjZW5lID0gc2NlbmU7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuc3RvcmUgPSBzdG9yZTtcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9XG4gICAgICB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJlxuICAgICAgQm9vbGVhbih3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMpO1xuXG4gICAgdGhpcy5idWlsZERPTSgpO1xuICAgIHRoaXMuYmluZFNjZW5lRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkRE9NKCk6IHZvaWQge1xuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSAnJztcblxuICAgIC8vIDEuIFRpdGxlIFNjcmVlbiBPdmVybGF5IChzdGFydHMgZ2F0ZWQgdW50aWwgc2NlbmVfcmVhZHkpXG4gICAgdGhpcy50aXRsZUVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgdGhpcy50aXRsZUVsLmNsYXNzTmFtZSA9ICd0aXRsZS1zY3JlZW4nO1xuICAgIHRoaXMudGl0bGVFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtY2FyZFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYmFkZ2VcIj5BRVJPU1BBQ0UgRU5HSU5FRVJJTkcgU0lNIC8vIEZMSUdIVCBMQUI8L2Rpdj5cbiAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPlFVQURST1RPUiBGTElHSFQgTEFCPC9oMT5cbiAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1zdWJcIj5cbiAgICAgICAgICBXaXJlIGNvdW50ZXItcm90YXRpbmcgbW90b3JzIHRvIGNhbmNlbCB0b3JxdWUsIG1peCBmb3VyLXJvdG9yIHRocnVzdCB2ZWN0b3JzLFxuICAgICAgICAgIGJyYXZlIGNyb3Nzd2luZCBjYW55b25zLCBhbmQgbWFzdGVyIGJhdHRlcnktZWZmaWNpZW50IGRyb25lIGRlbGl2ZXJ5LlxuICAgICAgICA8L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1hY3Rpb25zXCI+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1zdGFydC1wbGF5XCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiBkaXNhYmxlZD5TVEFSVCBGTElHSFQgQUNBREVNWTwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tb3Blbi1hY2FkZW15XCIgY2xhc3M9XCJidG5cIiBkaXNhYmxlZD5NSVNTSU9OUyAmYW1wOyBHRUFSPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGlkPVwidGl0bGUtc3Rhci1zdW1tYXJ5XCIgY2xhc3M9XCJ0aXRsZS1zdGF0c1wiPjwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQodGhpcy50aXRsZUVsKTtcblxuICAgIC8vIDIuIFRvcCBIVUQgQmFyXG4gICAgdGhpcy5odWRUb3BFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMuaHVkVG9wRWwuY2xhc3NOYW1lID0gJ2h1ZC10b3AgaGlkZGVuJztcbiAgICB0aGlzLmh1ZFRvcEVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJodWQtc3RyaXAgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1pc3Npb24tdGFnXCI+XG4gICAgICAgICAgPGRpdiBpZD1cImh1ZC1taXNzaW9uLXRpdGxlXCIgY2xhc3M9XCJtaXNzaW9uLXRpdGxlXCI+TS0wMSAvLyBUb3JxdWUgJmFtcDsgSG92ZXI8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGlkPVwiaHVkLW1pc3Npb24tb2JqXCIgY2xhc3M9XCJtaXNzaW9uLW9ialwiPkJhbGFuY2UgbW90b3JzICZhbXA7IGxhbmQgb24gUGFkIEI8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnYXVnZS1ncm91cFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnYXVnZVwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJnYXVnZS1sYWJlbFwiPkJBVFRFUlk8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBpZD1cImctYmF0dFwiIGNsYXNzPVwiZ2F1Z2UtdmFsXCI+MTAwJTwvc3Bhbj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXR0ZXJ5LWJhci13cmFwXCI+PGRpdiBpZD1cImctYmF0dC1maWxsXCIgY2xhc3M9XCJiYXR0ZXJ5LWJhci1maWxsXCI+PC9kaXY+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdhdWdlXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImdhdWdlLWxhYmVsXCI+QUxUPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gaWQ9XCJnLWFsdFwiIGNsYXNzPVwiZ2F1Z2UtdmFsXCI+MC4wbTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2F1Z2VcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ2F1Z2UtbGFiZWxcIj5USUxUPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gaWQ9XCJnLXRpbHRcIiBjbGFzcz1cImdhdWdlLXZhbFwiPjBcdTAwQjA8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdhdWdlXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImdhdWdlLWxhYmVsXCI+V0lORDwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGlkPVwiZy13aW5kXCIgY2xhc3M9XCJnYXVnZS12YWxcIj4wIG0vczwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJodWQtYWN0aW9ucyBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWh1ZC1hY2FkZW15XCIgY2xhc3M9XCJidG4gYnRuLXNtXCIgdGl0bGU9XCJNaXNzaW9ucyAmYW1wOyBUdW5pbmcgR2VhclwiPkFDQURFTVk8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1odWQtaGVscFwiIGNsYXNzPVwiYnRuIGJ0bi1zbVwiIHRpdGxlPVwiRmxpZ2h0IENvbmNlcHQgR3VpZGVcIj4/PC9idXR0b24+XG4gICAgICAgIDxidXR0b24gaWQ9XCJidG4taHVkLXJlc3RhcnRcIiBjbGFzcz1cImJ0biBidG4tc21cIiB0aXRsZT1cIlJlc3RhcnQgTWlzc2lvblwiPlJFVFJZPC9idXR0b24+XG4gICAgICAgIDxidXR0b24gaWQ9XCJidG4taHVkLW11dGVcIiBjbGFzcz1cImJ0biBidG4tc21cIiB0aXRsZT1cIlRvZ2dsZSBBdWRpb1wiPlNGWCBPTjwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQodGhpcy5odWRUb3BFbCk7XG5cbiAgICAvLyAzLiBDb250ZXh0dWFsIFR1dG9yaWFsIC8gU3RhdHVzIEJhbm5lclxuICAgIHRoaXMuc3RlcEJhbm5lckVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgdGhpcy5zdGVwQmFubmVyRWwuY2xhc3NOYW1lID0gJ3N0ZXAtYmFubmVyIGhpZGRlbic7XG4gICAgdGhpcy5yb290LmFwcGVuZENoaWxkKHRoaXMuc3RlcEJhbm5lckVsKTtcblxuICAgIC8vIDQuIEJvdHRvbSBGbGlnaHQgRGVjayAoTW90b3IgV2lyaW5nICsgVGFjdGlsZSBGbGlnaHQgQ29udHJvbHMpXG4gICAgdGhpcy5odWRCb3R0b21FbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMuaHVkQm90dG9tRWwuY2xhc3NOYW1lID0gJ2h1ZC1ib3R0b20gaGlkZGVuJztcblxuICAgIGNvbnN0IGxhYmVscyA9IFtcbiAgICAgIHsgaWQ6IDAsIG5hbWU6ICdNMSBGTCcsIGtleTogJzEnIH0sXG4gICAgICB7IGlkOiAxLCBuYW1lOiAnTTIgRlInLCBrZXk6ICcyJyB9LFxuICAgICAgeyBpZDogMiwgbmFtZTogJ00zIFJMJywga2V5OiAnMycgfSxcbiAgICAgIHsgaWQ6IDMsIG5hbWU6ICdNNCBSUicsIGtleTogJzQnIH0sXG4gICAgXTtcblxuICAgIHRoaXMuaHVkQm90dG9tRWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBpZD1cIndpcmluZy1kZWNrXCIgY2xhc3M9XCJ3aXJpbmctZGVjayBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwid2lyaW5nLWhlYWRlclwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwid2lyaW5nLXRpdGxlXCI+TU9UT1IgV0lSSU5HPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGlkPVwidG9ycXVlLXBpbGxcIiBjbGFzcz1cInRvcnF1ZS1waWxsIG9rXCI+MC4wIE5cdTAwQjdtIE9LPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vdG9yLWdyaWRcIj5cbiAgICAgICAgICAke2xhYmVsc1xuICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgKG0pID0+IGBcbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJtb3Rvci1idG4gY3dcIiBkYXRhLW1vdG9yPVwiJHttLmlkfVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW90b3Itcm93XCI+XG4gICAgICAgICAgICAgICAgPHNwYW4+JHttLm5hbWV9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibW90b3ItZGlyIG1vdG9yLWRpci1jd1wiIGRhdGEtZGlyPVwiJHttLmlkfVwiPkNXIFx1MjFCQjwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJycG0tdHJhY2tcIj48ZGl2IGNsYXNzPVwicnBtLWZpbGxcIiBkYXRhLXJwbT1cIiR7bS5pZH1cIj48L2Rpdj48L2Rpdj5cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIGBcbiAgICAgICAgICAgIClcbiAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ3aXJpbmctaGludFwiPlxuICAgICAgICAgIDxzcGFuPlRhcCBtb3RvciB0byBmbGlwIENXL0NDVzwvc3Bhbj5cbiAgICAgICAgICA8c3Bhbj4ke3RoaXMuaXNDb2Fyc2VQb2ludGVyID8gJzIgQ1cgKyAyIENDVycgOiAnS2V5cyAxLTQnfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cImZsaWdodC1jb250cm9scyBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY3RybC1jbHVzdGVyXCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImN0cmwtcGFkXCIgZGF0YS1ob2xkPVwidGhyb3R0bGVVcFwiPlxuICAgICAgICAgICAgPHNwYW4+TElGVDwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwia2V5LWhpbnRcIj4ke3RoaXMuaXNDb2Fyc2VQb2ludGVyID8gJ1x1MjVCMicgOiAnVyAvIFx1MjE5MSd9PC9zcGFuPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjdHJsLXBhZFwiIGRhdGEtaG9sZD1cInRocm90dGxlRG93blwiPlxuICAgICAgICAgICAgPHNwYW4+RFJPUDwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwia2V5LWhpbnRcIj4ke3RoaXMuaXNDb2Fyc2VQb2ludGVyID8gJ1x1MjVCQycgOiAnUyAvIFx1MjE5Myd9PC9zcGFuPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjdHJsLXBhZFwiIGRhdGEtaG9sZD1cImhvdmVyQXNzaXN0XCI+XG4gICAgICAgICAgICA8c3Bhbj5IT0xEPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJrZXktaGludFwiPiR7dGhpcy5pc0NvYXJzZVBvaW50ZXIgPyAnSFZSJyA6ICdTUEMnfTwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjdHJsLWNsdXN0ZXJcIj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY3RybC1wYWRcIiBkYXRhLWhvbGQ9XCJwaXRjaExlZnRcIj5cbiAgICAgICAgICAgIDxzcGFuPlx1MjVDMCBMRUZUPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJrZXktaGludFwiPiR7dGhpcy5pc0NvYXJzZVBvaW50ZXIgPyAnVElMVCcgOiAnQSAvIFx1MjE5MCd9PC9zcGFuPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjdHJsLXBhZFwiIGRhdGEtaG9sZD1cInBpdGNoUmlnaHRcIj5cbiAgICAgICAgICAgIDxzcGFuPlJJR0hUIFx1MjVCNjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwia2V5LWhpbnRcIj4ke3RoaXMuaXNDb2Fyc2VQb2ludGVyID8gJ1RJTFQnIDogJ0QgLyBcdTIxOTInfTwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY3RybC1wYWQgY3RybC1wYWQtcmV3aW5kXCIgZGF0YS1ob2xkPVwicmV3aW5kXCI+XG4gICAgICAgICAgICA8c3Bhbj5SRVdJTkQ8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImtleS1oaW50XCI+JHt0aGlzLmlzQ29hcnNlUG9pbnRlciA/ICdcdTIxQkEnIDogJ1InfTwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZCh0aGlzLmh1ZEJvdHRvbUVsKTtcblxuICAgIC8vIDUuIE1vZGFsIEhvc3RcbiAgICB0aGlzLm1vZGFsSG9zdEVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgdGhpcy5yb290LmFwcGVuZENoaWxkKHRoaXMubW9kYWxIb3N0RWwpO1xuXG4gICAgLy8gQ2FjaGUgcmVmc1xuICAgIHRoaXMubWlzc2lvblRpdGxlRWwgPSB0aGlzLmh1ZFRvcEVsLnF1ZXJ5U2VsZWN0b3IoJyNodWQtbWlzc2lvbi10aXRsZScpITtcbiAgICB0aGlzLm1pc3Npb25PYmpFbCA9IHRoaXMuaHVkVG9wRWwucXVlcnlTZWxlY3RvcignI2h1ZC1taXNzaW9uLW9iaicpITtcbiAgICB0aGlzLmJhdHRWYWxFbCA9IHRoaXMuaHVkVG9wRWwucXVlcnlTZWxlY3RvcignI2ctYmF0dCcpITtcbiAgICB0aGlzLmJhdHRGaWxsRWwgPSB0aGlzLmh1ZFRvcEVsLnF1ZXJ5U2VsZWN0b3IoJyNnLWJhdHQtZmlsbCcpITtcbiAgICB0aGlzLmFsdFZhbEVsID0gdGhpcy5odWRUb3BFbC5xdWVyeVNlbGVjdG9yKCcjZy1hbHQnKSE7XG4gICAgdGhpcy50aWx0VmFsRWwgPSB0aGlzLmh1ZFRvcEVsLnF1ZXJ5U2VsZWN0b3IoJyNnLXRpbHQnKSE7XG4gICAgdGhpcy53aW5kVmFsRWwgPSB0aGlzLmh1ZFRvcEVsLnF1ZXJ5U2VsZWN0b3IoJyNnLXdpbmQnKSE7XG4gICAgdGhpcy5tdXRlQnRuRWwgPSB0aGlzLmh1ZFRvcEVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4taHVkLW11dGUnKSE7XG5cbiAgICB0aGlzLndpcmluZ0RlY2tFbCA9IHRoaXMuaHVkQm90dG9tRWwucXVlcnlTZWxlY3RvcignI3dpcmluZy1kZWNrJykhO1xuICAgIHRoaXMudG9ycXVlUGlsbEVsID0gdGhpcy5odWRCb3R0b21FbC5xdWVyeVNlbGVjdG9yKCcjdG9ycXVlLXBpbGwnKSE7XG5cbiAgICB0aGlzLm1vdG9yQnRucyA9IEFycmF5LmZyb20odGhpcy5odWRCb3R0b21FbC5xdWVyeVNlbGVjdG9yQWxsKCcubW90b3ItYnRuJykpO1xuICAgIHRoaXMubW90b3JEaXJFbHMgPSBBcnJheS5mcm9tKHRoaXMuaHVkQm90dG9tRWwucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtZGlyXScpKTtcbiAgICB0aGlzLm1vdG9yUnBtRWxzID0gQXJyYXkuZnJvbSh0aGlzLmh1ZEJvdHRvbUVsLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXJwbV0nKSk7XG5cbiAgICAvLyBCaW5kIEJ1dHRvbnNcbiAgICBjb25zdCBzdGFydEJ0biA9IHRoaXMudGl0bGVFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLXN0YXJ0LXBsYXknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBjb25zdCBhY2FkZW15QnRuID0gdGhpcy50aXRsZUVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tb3Blbi1hY2FkZW15JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICBzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5zY2VuZVJlYWR5KSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5oaWRlVGl0bGUoKTtcbiAgICAgIHRoaXMuc2NlbmUubG9hZE1pc3Npb24oMSwgdHJ1ZSk7XG4gICAgfSk7XG5cbiAgICBhY2FkZW15QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnNjZW5lUmVhZHkpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmhpZGVUaXRsZSgpO1xuICAgICAgdGhpcy5vcGVuQWNhZGVteU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmh1ZFRvcEVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4taHVkLWFjYWRlbXknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5vcGVuQWNhZGVteU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmh1ZFRvcEVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4taHVkLWhlbHAnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zaG93TGVzc29uTW9kYWwodGhpcy5zY2VuZS5jdXJyZW50TWlzc2lvbi5pbnRyb0xlc3NvbklkKTtcbiAgICB9KTtcblxuICAgIHRoaXMuaHVkVG9wRWwucXVlcnlTZWxlY3RvcignI2J0bi1odWQtcmVzdGFydCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuc2NlbmUucmVzdGFydE1pc3Npb24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMubXV0ZUJ0bkVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMubXV0ZUJ0bkVsLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gICAgfSk7XG5cbiAgICAvLyBNb3RvciBXaXJpbmcgQnV0dG9uc1xuICAgIHRoaXMubW90b3JCdG5zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBpZHggPSBOdW1iZXIoYnRuLmRhdGFzZXQubW90b3IpO1xuICAgICAgICB0aGlzLnNjZW5lLnRvZ2dsZU1vdG9yKGlkeCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIFRhY3RpbGUgSG9sZCBDb250cm9scyAoUG9pbnRlciBFdmVudHMgd29yayBzZWFtbGVzc2x5IG9uIFRvdWNoICYgTW91c2UpXG4gICAgY29uc3QgaG9sZFBhZHMgPSBBcnJheS5mcm9tKFxuICAgICAgdGhpcy5odWRCb3R0b21FbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtaG9sZF0nKVxuICAgICk7XG4gICAgaG9sZFBhZHMuZm9yRWFjaCgocGFkKSA9PiB7XG4gICAgICBjb25zdCBrZXkgPSBwYWQuZGF0YXNldC5ob2xkIGFzIGtleW9mIHR5cGVvZiB0aGlzLnNjZW5lLnRvdWNoSW5wdXQ7XG4gICAgICBjb25zdCBzZXRIZWxkID0gKHZhbDogYm9vbGVhbikgPT4ge1xuICAgICAgICBpZiAoa2V5IGluIHRoaXMuc2NlbmUudG91Y2hJbnB1dCkge1xuICAgICAgICAgICh0aGlzLnNjZW5lLnRvdWNoSW5wdXRba2V5XSBhcyBib29sZWFuKSA9IHZhbDtcbiAgICAgICAgfVxuICAgICAgICBwYWQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdmFsKTtcbiAgICAgIH07XG5cbiAgICAgIHBhZC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBwYWQuc2V0UG9pbnRlckNhcHR1cmU/LihlLnBvaW50ZXJJZCk7XG4gICAgICAgIHNldEhlbGQodHJ1ZSk7XG4gICAgICB9KTtcbiAgICAgIHBhZC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoKSA9PiBzZXRIZWxkKGZhbHNlKSk7XG4gICAgICBwYWQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsICgpID0+IHNldEhlbGQoZmFsc2UpKTtcbiAgICAgIHBhZC5hZGRFdmVudExpc3RlbmVyKCdsb3N0cG9pbnRlcmNhcHR1cmUnLCAoKSA9PiBzZXRIZWxkKGZhbHNlKSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnVwZGF0ZVRpdGxlU3RhcnMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFNjZW5lRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmUuYnVzLm9uKCdzY2VuZV9yZWFkeScsICgpID0+IHtcbiAgICAgIHRoaXMuc2NlbmVSZWFkeSA9IHRydWU7XG4gICAgICBjb25zdCBzdGFydEJ0biA9IHRoaXMudGl0bGVFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLXN0YXJ0LXBsYXknKSBhcyBIVE1MQnV0dG9uRWxlbWVudCB8IG51bGw7XG4gICAgICBjb25zdCBhY2FkZW15QnRuID0gdGhpcy50aXRsZUVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tb3Blbi1hY2FkZW15JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsO1xuICAgICAgaWYgKHN0YXJ0QnRuKSBzdGFydEJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgaWYgKGFjYWRlbXlCdG4pIGFjYWRlbXlCdG4uZGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMudXBkYXRlVGl0bGVTdGFycygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zY2VuZS5idXMub24oJ21pc3Npb25fbG9hZGVkJywgKG1pc3Npb246IE1pc3Npb25EZWYsIHN0YXRlOiBEcm9uZVN0YXRlKSA9PiB7XG4gICAgICB0aGlzLmh1ZFRvcEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRCb3R0b21FbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubWlzc2lvblRpdGxlRWwudGV4dENvbnRlbnQgPSBgJHttaXNzaW9uLmNvZGV9IC8vICR7bWlzc2lvbi50aXRsZX1gO1xuICAgICAgdGhpcy51cGRhdGVUZWxlbWV0cnkoc3RhdGUsIG1pc3Npb24pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zY2VuZS5idXMub24oJ3RlbGVtZXRyeScsIChzdGF0ZTogRHJvbmVTdGF0ZSwgbWlzc2lvbjogTWlzc2lvbkRlZikgPT4ge1xuICAgICAgdGhpcy51cGRhdGVUZWxlbWV0cnkoc3RhdGUsIG1pc3Npb24pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zY2VuZS5idXMub24oJ3Nob3dfYnJpZWZpbmcnLCAobGVzc29uSWQ6IHN0cmluZykgPT4ge1xuICAgICAgdGhpcy5zaG93QnJpZWZpbmdCYW5uZXIobGVzc29uSWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zY2VuZS5idXMub24oJ3Nob3dfbGVzc29uJywgKGxlc3NvbklkOiBzdHJpbmcpID0+IHtcbiAgICAgIHRoaXMuc2hvd0xlc3Nvbk1vZGFsKGxlc3NvbklkKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2NlbmUuYnVzLm9uKCdjcmFzaGVkJywgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgICB0aGlzLmFjdGl2ZUJyaWVmaW5nSWQgPSBudWxsO1xuICAgICAgdGhpcy5zdGVwQmFubmVyRWwuY2xhc3NOYW1lID0gJ3N0ZXAtYmFubmVyIHdhcm4gaW50ZXJhY3RpdmUnO1xuICAgICAgdGhpcy5zdGVwQmFubmVyRWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3Ryb25nPiR7cmVhc29ufTwvc3Ryb25nPiBcdTIwMTQgSG9sZCA8c3Ryb25nPlJFV0lORCAoUik8L3N0cm9uZz4gdG8gcmV2ZXJzZSAzcyBvciB0YXAgPHN0cm9uZz5SRVRSWTwvc3Ryb25nPi5cbiAgICAgIGA7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNjZW5lLmJ1cy5vbigncmVjb3ZlcmVkX3Jld2luZCcsICgpID0+IHtcbiAgICAgIHRoaXMuc3RlcEJhbm5lckVsLmNsYXNzTmFtZSA9ICdzdGVwLWJhbm5lciBoaWRkZW4nO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zY2VuZS5idXMub24oJ21pc3Npb25fY29tcGxldGUnLCAocmVzdWx0OiBNaXNzaW9uUmVzdWx0KSA9PiB7XG4gICAgICB0aGlzLnNob3dDb21wbGV0ZU1vZGFsKHJlc3VsdCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGFjdGl2ZUJyaWVmaW5nSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgc2hvd0JyaWVmaW5nQmFubmVyKGxlc3NvbklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBsZXNzb24gPSBMRVNTT05TW2xlc3NvbklkXTtcbiAgICBpZiAoIWxlc3NvbikgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlQnJpZWZpbmdJZCA9IGxlc3NvbklkO1xuICAgIHRoaXMuc3RvcmUubWFya0xlc3NvblNlZW4obGVzc29uSWQpO1xuICAgIHRoaXMuc3RlcEJhbm5lckVsLmNsYXNzTmFtZSA9ICdzdGVwLWJhbm5lciBicmllZmluZyBpbnRlcmFjdGl2ZSc7XG4gICAgdGhpcy5zdGVwQmFubmVyRWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImJyaWVmaW5nLXJvd1wiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYnJpZWZpbmctdGV4dFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYnJpZWZpbmctdGFnXCI+JHtsZXNzb24udGl0bGV9Ojwvc3Bhbj4gJHtsZXNzb24ud2h5SXRXb3Jrc31cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJicmllZmluZy1idG5zXCI+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1icmllZi1tb3JlXCIgY2xhc3M9XCJidG4gYnRuLXNtXCI+V0hZPzwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tYnJpZWYtb2tcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeSBidG4tc21cIj5HT1QgSVQ8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMuc3RlcEJhbm5lckVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tYnJpZWYtbW9yZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmFjdGl2ZUJyaWVmaW5nSWQgPSBudWxsO1xuICAgICAgdGhpcy5zaG93TGVzc29uTW9kYWwobGVzc29uSWQpO1xuICAgIH0pO1xuICAgIHRoaXMuc3RlcEJhbm5lckVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tYnJpZWYtb2snKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5hY3RpdmVCcmllZmluZ0lkID0gbnVsbDtcbiAgICAgIHRoaXMuc3RlcEJhbm5lckVsLmNsYXNzTmFtZSA9ICdzdGVwLWJhbm5lciBoaWRkZW4nO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRIdWRWaXNpYmxlKHZpc2libGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmh1ZFRvcEVsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICF2aXNpYmxlKTtcbiAgICB0aGlzLmh1ZEJvdHRvbUVsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICF2aXNpYmxlKTtcbiAgICBpZiAoIXZpc2libGUpIHtcbiAgICAgIHRoaXMuc3RlcEJhbm5lckVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGlkZVRpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFRvcEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQm90dG9tRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRpdGxlU3RhcnMoKTogdm9pZCB7XG4gICAgY29uc3QgZWwgPSB0aGlzLnRpdGxlRWwucXVlcnlTZWxlY3RvcignI3RpdGxlLXN0YXItc3VtbWFyeScpO1xuICAgIGlmICghZWwpIHJldHVybjtcbiAgICBjb25zdCB0b3RhbCA9IHRoaXMuc3RvcmUuZ2V0VG90YWxTdGFycygpO1xuICAgIGNvbnN0IG1heFN0YXJzID0gTUlTU0lPTlMubGVuZ3RoICogMztcbiAgICBlbC50ZXh0Q29udGVudCA9XG4gICAgICB0b3RhbCA+IDBcbiAgICAgICAgPyBgXHUyNjA1ICR7dG90YWx9IC8gJHttYXhTdGFyc30gQWNhZGVteSBTdGFycyBFYXJuZWRgXG4gICAgICAgIDogYDQgSW50ZXJhY3RpdmUgTWlzc2lvbnMgXHUyMDIyIEstMTIgRW5naW5lZXJpbmcgU2ltdWxhdGlvbmA7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRlbGVtZXRyeShzOiBEcm9uZVN0YXRlLCBtOiBNaXNzaW9uRGVmKTogdm9pZCB7XG4gICAgLy8gT2JqZWN0aXZlIHRleHRcbiAgICBpZiAoIXMudG9ycXVlQmFsYW5jZWQpIHtcbiAgICAgIHRoaXMubWlzc2lvbk9iakVsLnRleHRDb250ZW50ID0gJ0ZpeCBtb3RvciB3aXJpbmcgKG5lZWQgMiBDVyArIDIgQ0NXKSc7XG4gICAgfSBlbHNlIGlmIChtLmNhcmdvICYmICFzLmhhc0NhcmdvKSB7XG4gICAgICB0aGlzLm1pc3Npb25PYmpFbC50ZXh0Q29udGVudCA9ICdIb3ZlciBvdmVyIENhcmdvIFBvZCB0byBsYXRjaCc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubWlzc2lvbk9iakVsLnRleHRDb250ZW50ID0gYExhbmQgZ2VudGx5IG9uICR7bS5kZWxpdmVyeVBhZC5sYWJlbH1gO1xuICAgIH1cblxuICAgIC8vIEdhdWdlc1xuICAgIGNvbnN0IGJhdHQgPSBNYXRoLnJvdW5kKHMuYmF0dGVyeSk7XG4gICAgdGhpcy5iYXR0VmFsRWwudGV4dENvbnRlbnQgPSBgJHtiYXR0fSVgO1xuICAgIHRoaXMuYmF0dEZpbGxFbC5zdHlsZS53aWR0aCA9IGAke2JhdHR9JWA7XG4gICAgdGhpcy5iYXR0RmlsbEVsLnN0eWxlLmJhY2tncm91bmRDb2xvciA9XG4gICAgICBiYXR0ID4gNDUgPyAnIzM0ZDM5OScgOiBiYXR0ID4gMjAgPyAnI2ZiYmYyNCcgOiAnI2ZiNzE4NSc7XG5cbiAgICB0aGlzLmFsdFZhbEVsLnRleHRDb250ZW50ID0gYCR7cy5hbHRpdHVkZU0udG9GaXhlZCgxKX1tYDtcbiAgICBjb25zdCBkZWcgPSBNYXRoLnJvdW5kKChzLnBpdGNoICogMTgwKSAvIE1hdGguUEkpO1xuICAgIHRoaXMudGlsdFZhbEVsLnRleHRDb250ZW50ID0gYCR7ZGVnID49IDAgPyAnKycgOiAnJ30ke2RlZ31cdTAwQjBgO1xuXG4gICAgY29uc3Qgd2luZE1zID0gTWF0aC5yb3VuZChNYXRoLmh5cG90KHMud2luZFgsIHMud2luZFkpIC8gMTApO1xuICAgIHRoaXMud2luZFZhbEVsLnRleHRDb250ZW50ID0gd2luZE1zID4gMCA/IGAke3dpbmRNc30gbS9zYCA6ICdDQUxNJztcbiAgICB0aGlzLndpbmRWYWxFbC5zdHlsZS5jb2xvciA9IHdpbmRNcyA+IDAgPyAnIzdkZDNmYycgOiAnI2YxZjVmOSc7XG5cbiAgICAvLyBNb3RvciBXaXJpbmcgRGVja1xuICAgIHRoaXMud2lyaW5nRGVja0VsLmNsYXNzTGlzdC50b2dnbGUoJ3VuYmFsYW5jZWQnLCAhcy50b3JxdWVCYWxhbmNlZCk7XG4gICAgaWYgKHMudG9ycXVlQmFsYW5jZWQpIHtcbiAgICAgIHRoaXMudG9ycXVlUGlsbEVsLmNsYXNzTmFtZSA9ICd0b3JxdWUtcGlsbCBvayc7XG4gICAgICB0aGlzLnRvcnF1ZVBpbGxFbC50ZXh0Q29udGVudCA9ICcwLjAgTlx1MDBCN20gT0snO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCB0VmFsID0gTWF0aC5hYnMocy5uZXRUb3JxdWUpLnRvRml4ZWQoMSk7XG4gICAgICB0aGlzLnRvcnF1ZVBpbGxFbC5jbGFzc05hbWUgPSAndG9ycXVlLXBpbGwgYmFkJztcbiAgICAgIHRoaXMudG9ycXVlUGlsbEVsLnRleHRDb250ZW50ID0gYCR7dFZhbH0gTlx1MDBCN20gU1BJTiFgO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBjb25zdCBpc0N3ID0gcy5tb3RvckRpcnNbaV0gPT09IDE7XG4gICAgICB0aGlzLm1vdG9yQnRuc1tpXS5jbGFzc0xpc3QudG9nZ2xlKCdjdycsIGlzQ3cpO1xuICAgICAgdGhpcy5tb3RvckJ0bnNbaV0uY2xhc3NMaXN0LnRvZ2dsZSgnY2N3JywgIWlzQ3cpO1xuICAgICAgdGhpcy5tb3RvckRpckVsc1tpXS50ZXh0Q29udGVudCA9IGlzQ3cgPyAnQ1cgXHUyMUJCJyA6ICdDQ1cgXHUyMUJBJztcbiAgICAgIHRoaXMubW90b3JEaXJFbHNbaV0uY2xhc3NOYW1lID0gYG1vdG9yLWRpciAke2lzQ3cgPyAnbW90b3ItZGlyLWN3JyA6ICdtb3Rvci1kaXItY2N3J31gO1xuICAgICAgdGhpcy5tb3RvclJwbUVsc1tpXS5zdHlsZS53aWR0aCA9IGAke01hdGgucm91bmQocy5tb3RvclRocm90dGxlc1tpXSAqIDEwMCl9JWA7XG4gICAgfVxuXG4gICAgLy8gQ29udGV4dHVhbCBTdGVwIEJhbm5lciAoc2tpcCBpZiBjcmFzaGVkIG9yIHVzZXIgaXMgcmVhZGluZyBhY3RpdmUgYnJpZWZpbmcgY2FyZClcbiAgICBpZiAocy5jcmFzaGVkIHx8IHRoaXMuYWN0aXZlQnJpZWZpbmdJZCkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzLnJld2luZGluZykge1xuICAgICAgdGhpcy5zdGVwQmFubmVyRWwuY2xhc3NOYW1lID0gJ3N0ZXAtYmFubmVyIHdhcm4nO1xuICAgICAgdGhpcy5zdGVwQmFubmVyRWwudGV4dENvbnRlbnQgPSBgXHUyMUJBIFJFV0lORElORyBURUxFTUVUUlkgKCR7cy5yZXdpbmRBdmFpbGFibGVTZWMudG9GaXhlZCgxKX1zIGJ1ZmZlciBsZWZ0KWA7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKCFzLnRvcnF1ZUJhbGFuY2VkKSB7XG4gICAgICB0aGlzLnN0ZXBCYW5uZXJFbC5jbGFzc05hbWUgPSAnc3RlcC1iYW5uZXIgd2Fybic7XG4gICAgICB0aGlzLnN0ZXBCYW5uZXJFbC5pbm5lckhUTUwgPVxuICAgICAgICAnPHN0cm9uZz5UT1JRVUUgVU5CQUxBTkNFRCE8L3N0cm9uZz4gVGFwIGEgbW90b3IgaW4gdGhlIGJvdHRvbS1sZWZ0IGRlY2sgKG9yIHByZXNzIDFcdTIwMTM0KSB1bnRpbCB5b3UgaGF2ZSA8c3Ryb25nPjIgQ1cgKyAyIENDVzwvc3Ryb25nPi4nO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChtLmlzVHV0b3JpYWwpIHtcbiAgICAgIHRoaXMuc3RlcEJhbm5lckVsLmNsYXNzTmFtZSA9ICdzdGVwLWJhbm5lciBnb29kJztcbiAgICAgIGlmIChzLmFsdGl0dWRlTSA8IDAuOCAmJiBNYXRoLmFicyhzLnggLSBtLnN0YXJ0WCkgPCAxMjApIHtcbiAgICAgICAgdGhpcy5zdGVwQmFubmVyRWwuaW5uZXJIVE1MID0gdGhpcy5pc0NvYXJzZVBvaW50ZXJcbiAgICAgICAgICA/ICc8c3Ryb25nPlRPUlFVRSBCQUxBTkNFRCE8L3N0cm9uZz4gSG9sZCA8c3Ryb25nPkxJRlQ8L3N0cm9uZz4gdG8gcmlzZSwgdGhlbiB0YXAgPHN0cm9uZz5SSUdIVCBcdTI1QjY8L3N0cm9uZz4gdG8gZ2xpZGUgdG8gUGFkIEIuJ1xuICAgICAgICAgIDogJzxzdHJvbmc+VE9SUVVFIEJBTEFOQ0VEITwvc3Ryb25nPiBIb2xkIDxzdHJvbmc+VyAvIFx1MjE5MTwvc3Ryb25nPiB0byBsaWZ0IG9mZiwgdGhlbiA8c3Ryb25nPkQgLyBcdTIxOTI8L3N0cm9uZz4gdG8gcGl0Y2ggZm9yd2FyZCB0byBQYWQgQi4nO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdGVwQmFubmVyRWwuaW5uZXJIVE1MID1cbiAgICAgICAgICAnR3VpZGUgdGhlIGRyb25lIHNtb290aGx5IG92ZXIgdGhlIGJlYW0gYW5kIHRvdWNoIGRvd24gZ2VudGx5IG9uIDxzdHJvbmc+REVMSVZFUlkgUEFEIEI8L3N0cm9uZz4uJztcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAobS5jYXJnbyAmJiAhcy5oYXNDYXJnbykge1xuICAgICAgdGhpcy5zdGVwQmFubmVyRWwuY2xhc3NOYW1lID0gJ3N0ZXAtYmFubmVyJztcbiAgICAgIHRoaXMuc3RlcEJhbm5lckVsLnRleHRDb250ZW50ID0gJ09iamVjdGl2ZTogSG92ZXIgY2xvc2UgdG8gdGhlIGFtYmVyIENhcmdvIFBvZCB0byBsYXRjaCBpdCBtYWduZXRpY2FsbHkuJztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnN0ZXBCYW5uZXJFbC5jbGFzc05hbWUgPSAnc3RlcC1iYW5uZXIgaGlkZGVuJztcbiAgfVxuXG4gIHB1YmxpYyBzaG93TGVzc29uTW9kYWwobGVzc29uSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGxlc3NvbiA9IExFU1NPTlNbbGVzc29uSWRdO1xuICAgIGlmICghbGVzc29uKSByZXR1cm47XG4gICAgdGhpcy5hY3RpdmVMZXNzb25JZCA9IGxlc3NvbklkO1xuICAgIHRoaXMuc2NlbmUucGF1c2VkID0gdHJ1ZTtcbiAgICB0aGlzLnNldEh1ZFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuc3RvcmUubWFya0xlc3NvblNlZW4obGVzc29uSWQpO1xuXG4gICAgdGhpcy5tb2RhbEhvc3RFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+JHtsZXNzb24ua2lja2VyfTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtsZXNzb24udGl0bGV9PC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke2xlc3Nvbi5zdW1tYXJ5fTwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1ib3hcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+SG93IHRvIEZseSBJdDo8L3N0cm9uZz4gJHtsZXNzb24ud2h5SXRXb3Jrc31cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1ib3ggcmVhbHdvcmxkXCI+XG4gICAgICAgICAgICAke2xlc3Nvbi5yZWFsV29ybGR9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1sZXNzb24tb2tcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiPiR7bGVzc29uLmN0YUxhYmVsfTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLm1vZGFsSG9zdEVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbGVzc29uLW9rJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuYWN0aXZlTGVzc29uSWQgPSBudWxsO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB0aGlzLnNjZW5lLnBhdXNlZCA9IGZhbHNlO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIG9wZW5BY2FkZW15TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5zY2VuZS5wYXVzZWQgPSB0cnVlO1xuICAgIHRoaXMuc2V0SHVkVmlzaWJsZShmYWxzZSk7XG4gICAgY29uc3QgdG90YWxTdGFycyA9IHRoaXMuc3RvcmUuZ2V0VG90YWxTdGFycygpO1xuICAgIGNvbnN0IGVxdWlwcGVkID0gbmV3IFNldDxHZWFySWQ+KHRoaXMuc3RvcmUuZGF0YS5lcXVpcHBlZEdlYXIpO1xuXG4gICAgY29uc3QgbWlzc2lvbnNIdG1sID0gTUlTU0lPTlMubWFwKChtKSA9PiB7XG4gICAgICBjb25zdCBzdGFycyA9IHRoaXMuc3RvcmUuZ2V0TWlzc2lvblN0YXJzKG0uaWQpO1xuICAgICAgY29uc3Qgc3RhclN0ciA9ICdcdTI2MDUnLnJlcGVhdChzdGFycykgKyAnXHUyNjA2Jy5yZXBlYXQoMyAtIHN0YXJzKTtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJhY2FkZW15LWNhcmRcIj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImFjYWRlbXktY2FyZC10aXRsZVwiPiR7bS5jb2RlfTogJHttLnRpdGxlfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImFjYWRlbXktY2FyZC1kZXNjXCI+JHttLnN1YnRpdGxlfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXItcm93XCI+JHtzdGFyU3RyfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXByaW1hcnkgYnRuLXNtXCIgZGF0YS1sYXVuY2gtbWlzc2lvbj1cIiR7bS5pZH1cIj5GTFk8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgY29uc3QgZ2Vhckh0bWwgPSBHRUFSX0xJU1QubWFwKChnKSA9PiB7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IHRvdGFsU3RhcnMgPj0gZy5zdGFyc1JlcXVpcmVkO1xuICAgICAgY29uc3QgaXNFcSA9IGVxdWlwcGVkLmhhcyhnLmlkKTtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJhY2FkZW15LWNhcmQgJHt1bmxvY2tlZCA/IChpc0VxID8gJ2VxdWlwcGVkJyA6ICcnKSA6ICdsb2NrZWQnfVwiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYWNhZGVteS1jYXJkLXRpdGxlXCI+JHtnLm5hbWV9ICR7dW5sb2NrZWQgPyAnJyA6IGAoTmVlZCBcdTI2MDUke2cuc3RhcnNSZXF1aXJlZH0pYH08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhY2FkZW15LWNhcmQtZGVzY1wiPjxzdHJvbmc+JHtnLnRhZ2xpbmV9PC9zdHJvbmc+IFx1MjAxNCAke2cuZGVzY3JpcHRpb259PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgJHtcbiAgICAgICAgICAgIHVubG9ja2VkXG4gICAgICAgICAgICAgID8gYDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXNtICR7aXNFcSA/ICdidG4tZW1lcmFsZCcgOiAnJ31cIiBkYXRhLXRvZ2dsZS1nZWFyPVwiJHtnLmlkfVwiPiR7aXNFcSA/ICdFUVVJUFBFRCcgOiAnRVFVSVAnfTwvYnV0dG9uPmBcbiAgICAgICAgICAgICAgOiBgPHNwYW4gY2xhc3M9XCJ0b3JxdWUtcGlsbCBiYWRcIj5MT0NLRUQ8L3NwYW4+YFxuICAgICAgICAgIH1cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgdGhpcy5tb2RhbEhvc3RFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+RkxJR0hUIEFDQURFTVkgLy8gXHUyNjA1ICR7dG90YWxTdGFyc30gLyAke01JU1NJT05TLmxlbmd0aCAqIDN9IFNUQVJTPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5NaXNzaW9ucyAmYW1wOyBUdW5pbmcgR2VhcjwvaDI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtZ3JpZFwiPiR7bWlzc2lvbnNIdG1sfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIiBzdHlsZT1cIm1hcmdpbi10b3A6MTRweDtcIj5FTkdJTkVFUklORyBVUEdSQURFUzwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLWdyaWRcIj4ke2dlYXJIdG1sfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tYWNhZGVteS1jbG9zZVwiIGNsYXNzPVwiYnRuXCI+UkVTVU1FIEZMSUdIVDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLm1vZGFsSG9zdEVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1sYXVuY2gtbWlzc2lvbl0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgY29uc3QgaWQgPSBOdW1iZXIoYnRuLmRhdGFzZXQubGF1bmNoTWlzc2lvbik7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICB0aGlzLnNjZW5lLmxvYWRNaXNzaW9uKGlkLCB0cnVlKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tb2RhbEhvc3RFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtdG9nZ2xlLWdlYXJdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVdpcmVUb2dnbGUoKTtcbiAgICAgICAgY29uc3QgaWQgPSBidG4uZGF0YXNldC50b2dnbGVHZWFyIGFzIEdlYXJJZDtcbiAgICAgICAgdGhpcy5zdG9yZS50b2dnbGVHZWFyKGlkKTtcbiAgICAgICAgdGhpcy5zY2VuZS5zaW0uc2V0RXF1aXBwZWRHZWFyKHRoaXMuc3RvcmUuZGF0YS5lcXVpcHBlZEdlYXIpO1xuICAgICAgICB0aGlzLm9wZW5BY2FkZW15TW9kYWwoKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tb2RhbEhvc3RFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLWFjYWRlbXktY2xvc2UnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICBpZiAodGhpcy5zY2VuZS5zY3JlZW5Nb2RlID09PSAndGl0bGUnKSB7XG4gICAgICAgIHRoaXMuc2NlbmUubG9hZE1pc3Npb24oMSwgdHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNjZW5lLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93Q29tcGxldGVNb2RhbChyZXN1bHQ6IE1pc3Npb25SZXN1bHQpOiB2b2lkIHtcbiAgICB0aGlzLnNldEh1ZFZpc2libGUoZmFsc2UpO1xuICAgIGNvbnN0IHN0YXJTdHIgPSAnXHUyNjA1Jy5yZXBlYXQocmVzdWx0LnN0YXJzKSArICdcdTI2MDYnLnJlcGVhdCgzIC0gcmVzdWx0LnN0YXJzKTtcbiAgICBjb25zdCBuZXh0TWlzc2lvbiA9IE1JU1NJT05TLmZpbmQoKG0pID0+IG0uaWQgPT09IHJlc3VsdC5taXNzaW9uSWQgKyAxKTtcbiAgICBjb25zdCB1bmxvY2tIdG1sID1cbiAgICAgIHJlc3VsdC5uZXdseVVubG9ja2VkR2Vhci5sZW5ndGggPiAwXG4gICAgICAgID8gYDxkaXYgY2xhc3M9XCJjb25jZXB0LWJveCByZWFsd29ybGRcIj48c3Ryb25nPk5FVyBUVU5JTkcgR0VBUiBVTkxPQ0tFRDo8L3N0cm9uZz4gJHtyZXN1bHQubmV3bHlVbmxvY2tlZEdlYXJcbiAgICAgICAgICAgIC5tYXAoKGcpID0+IGcubmFtZSlcbiAgICAgICAgICAgIC5qb2luKCcsICcpfSEgRXF1aXAgaXQgaW4gdGhlIEZsaWdodCBBY2FkZW15LjwvZGl2PmBcbiAgICAgICAgOiAnJztcblxuICAgIHRoaXMubW9kYWxIb3N0RWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPkRFTElWRVJZIFZFUklGSUVEIC8vIE1JU1NJT04gQ09NUExFVEU8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7dGhpcy5zY2VuZS5jdXJyZW50TWlzc2lvbi50aXRsZX08L2gyPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGFyLXJvd1wiIHN0eWxlPVwiZm9udC1zaXplOjMycHg7IG1hcmdpbi1ib3R0b206OHB4O1wiPiR7c3RhclN0cn08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0c1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlLXZhbFwiPiR7cmVzdWx0LmJhdHRlcnlMZWZ0fSU8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZS1sYmxcIj5CQVRURVJZIExFRlQ8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlLXZhbFwiPiR7cmVzdWx0LmVsYXBzZWRTZWN9czwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlLWxibFwiPkZMSUdIVCBUSU1FPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZS12YWxcIj4ke3Jlc3VsdC5jcmFzaENvdW50fTwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlLWxibFwiPklNUEFDVFM8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICR7dW5sb2NrSHRtbH1cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWNvbXAtcmV0cnlcIiBjbGFzcz1cImJ0blwiPlJFUExBWTwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1jb21wLWFjYWRlbXlcIiBjbGFzcz1cImJ0blwiPkFDQURFTVkgJmFtcDsgR0VBUjwvYnV0dG9uPlxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgbmV4dE1pc3Npb25cbiAgICAgICAgICAgICAgICA/IGA8YnV0dG9uIGlkPVwiYnRuLWNvbXAtbmV4dFwiIGNsYXNzPVwiYnRuIGJ0bi1lbWVyYWxkXCI+TkVYVDogJHtuZXh0TWlzc2lvbi5jb2RlfSBcdTI1QjY8L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLm1vZGFsSG9zdEVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tY29tcC1yZXRyeScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuc2NlbmUucmVzdGFydE1pc3Npb24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMubW9kYWxIb3N0RWwucXVlcnlTZWxlY3RvcignI2J0bi1jb21wLWFjYWRlbXknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5vcGVuQWNhZGVteU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBuZXh0QnRuID0gdGhpcy5tb2RhbEhvc3RFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLWNvbXAtbmV4dCcpO1xuICAgIGlmIChuZXh0QnRuICYmIG5leHRNaXNzaW9uKSB7XG4gICAgICBuZXh0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgICAgdGhpcy5zY2VuZS5sb2FkTWlzc2lvbihuZXh0TWlzc2lvbi5pZCwgdHJ1ZSk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgY2xvc2VNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsSG9zdEVsLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMuYWN0aXZlTGVzc29uSWQgPSBudWxsO1xuICAgIGlmICh0aGlzLnNjZW5lLnNjcmVlbk1vZGUgIT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuc2V0SHVkVmlzaWJsZSh0cnVlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaXNNb2RhbE9wZW4oKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubW9kYWxIb3N0RWwuY2hpbGRFbGVtZW50Q291bnQgPiAwIHx8IHRoaXMuYWN0aXZlTGVzc29uSWQgIT09IG51bGw7XG4gIH1cbn1cbiJdLAogICJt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RyxhQUFhLEdBQUcsUUFBUSxDQUFDLENBQUM7QUFBQSxVQUNoRCxVQUFVLFFBQVEsR0FBRyxRQUFRO0FBQUEsVUFDN0IsUUFBUTtBQUFBLFlBQ04sR0FBRyxLQUFLLE1BQU0sR0FBRyxLQUFLLENBQUM7QUFBQSxZQUN2QixHQUFHLEtBQUssTUFBTSxHQUFHLEtBQUssQ0FBQztBQUFBLFlBQ3ZCLElBQUksS0FBSyxNQUFNLEdBQUcsTUFBTSxDQUFDO0FBQUEsWUFDekIsSUFBSSxLQUFLLE1BQU0sR0FBRyxNQUFNLENBQUM7QUFBQSxZQUN6QixPQUFPLFFBQVEsR0FBRyxTQUFTLEdBQUcsUUFBUSxDQUFDLENBQUM7QUFBQSxVQUMxQztBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLHNCQUFZLGVBQWUsSUFBSSxFQUFFO0FBQUEsUUFDbkM7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sb0JBQVksU0FBUztBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxTQUFTO0FBQ1Asb0JBQVksU0FBUztBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxhQUFhLFdBQW1CO0FBQzlCLFlBQUksV0FBVztBQUNmLG9CQUFZLFlBQVksV0FBVyxLQUFLO0FBQUEsTUFDMUM7QUFBQSxNQUNBLFlBQVksT0FBZTtBQUN6QixvQkFBWSxZQUFZLEtBQUs7QUFBQSxNQUMvQjtBQUFBLE1BQ0EsV0FBVyxVQUFVLEdBQUs7QUFDeEIsb0JBQVksbUJBQW1CLE9BQU87QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFFQSxTQUFLO0FBQUEsRUFDUDtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
