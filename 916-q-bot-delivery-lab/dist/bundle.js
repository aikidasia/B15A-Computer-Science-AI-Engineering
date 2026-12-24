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

  // ../tmp/pf-build-phaser-shim-tj3GQg/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-tj3GQg/phaser-global-shim.cjs"(exports, module) {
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

  // src/levels.ts
  var LEVELS = [
    {
      id: 1,
      name: "First Delivery",
      subtitle: "Learn the glowing Q-heatmap and guide Q-Bot around a battery spill.",
      objectiveText: "Train Q-Bot to make 5 efficient deliveries (\u2264 11 steps each).",
      rows: 5,
      cols: 7,
      layout: [
        ".......",
        ".S.#...",
        "...#.X.",
        ".....G.",
        "......."
      ],
      breadcrumbBudget: 3,
      cautionBudget: 3,
      targetSteps: 11,
      requiredStreak: 5,
      defaultEpsilon: 0.35,
      defaultGamma: 0.9
    },
    {
      id: 2,
      name: "Reward-Hacking Trap",
      subtitle: "Too many glowing breadcrumbs can trick Q-Bot into farming points instead of delivering!",
      objectiveText: "Spot & fix the reward-hacking loop! Reach 5 efficient deliveries (\u2264 13 steps).",
      rows: 6,
      cols: 8,
      layout: [
        ".BB.....",
        ".S.#.X..",
        "...#....",
        "...#.X..",
        "......G.",
        "........"
      ],
      breadcrumbBudget: 3,
      cautionBudget: 4,
      targetSteps: 13,
      requiredStreak: 5,
      defaultEpsilon: 0.3,
      defaultGamma: 0.92,
      introConcept: "reward_hacking"
    },
    {
      id: 3,
      name: "Forklift Alley",
      subtitle: "A predictable moving forklift patrols the center lane! Shape safe routes around it.",
      objectiveText: "Avoid the patrolling forklift & spills! Reach 5 deliveries (\u2264 15 steps).",
      rows: 6,
      cols: 9,
      layout: [
        ".........",
        ".S..#....",
        "....#..X.",
        "....#....",
        "..X....G.",
        "........."
      ],
      forklift: {
        path: [
          { row: 1, col: 5 },
          { row: 2, col: 5 },
          { row: 3, col: 5 },
          { row: 4, col: 5 }
        ]
      },
      breadcrumbBudget: 3,
      cautionBudget: 4,
      targetSteps: 15,
      requiredStreak: 5,
      defaultEpsilon: 0.3,
      defaultGamma: 0.92,
      introConcept: "dynamic_obstacles"
    },
    {
      id: 4,
      name: "Master Warehouse",
      subtitle: "Combine smart curiosity, future planning, and clean reward shaping in the full hub!",
      objectiveText: "Master the full warehouse: 5 efficient deliveries (\u2264 18 steps).",
      rows: 7,
      cols: 10,
      layout: [
        ".BB.......",
        ".S.#...#..",
        "...#.X.#..",
        ".......#..",
        "..X.......",
        "....#...G.",
        "....#....."
      ],
      forklift: {
        path: [
          { row: 1, col: 6 },
          { row: 2, col: 6 },
          { row: 3, col: 6 },
          { row: 4, col: 6 },
          { row: 5, col: 6 }
        ]
      },
      breadcrumbBudget: 4,
      cautionBudget: 5,
      targetSteps: 18,
      requiredStreak: 5,
      defaultEpsilon: 0.3,
      defaultGamma: 0.93
    }
  ];

  // src/qlearning.ts
  var DR = [-1, 0, 1, 0];
  var DC = [0, 1, 0, -1];
  var QAgent = class {
    level;
    rows = 0;
    cols = 0;
    tiles = [];
    shaping = [];
    startPos = { row: 0, col: 0 };
    goalPos = { row: 0, col: 0 };
    qTable = new Float32Array(0);
    visited = new Uint8Array(0);
    alpha = 0.28;
    epsilon = 0.35;
    gamma = 0.9;
    botRow = 0;
    botCol = 0;
    botFacing = 1;
    // RIGHT
    forklift = null;
    episode = 0;
    stepInEpisode = 0;
    episodeReward = 0;
    totalDeliveries = 0;
    score = 0;
    recentEpisodes = [];
    breadcrumbHitsThisEp = 0;
    levelMastered = false;
    breadcrumbsLeft = 0;
    cautionsLeft = 0;
    maxSteps = 50;
    constructor(level) {
      this.loadLevel(level);
    }
    loadLevel(level) {
      this.level = level;
      this.rows = level.rows;
      this.cols = level.cols;
      this.epsilon = level.defaultEpsilon;
      this.gamma = level.defaultGamma;
      this.breadcrumbsLeft = level.breadcrumbBudget;
      this.cautionsLeft = level.cautionBudget;
      this.maxSteps = Math.max(40, this.rows * this.cols * 2);
      this.tiles = [];
      this.shaping = [];
      for (let r = 0; r < this.rows; r++) {
        const rowTiles = [];
        const rowShape = [];
        const line = level.layout[r] || "";
        for (let c = 0; c < this.cols; c++) {
          const ch = line[c] || ".";
          if (ch === "#") {
            rowTiles.push("wall");
            rowShape.push("none");
          } else if (ch === "S") {
            rowTiles.push("start");
            rowShape.push("none");
            this.startPos = { row: r, col: c };
          } else if (ch === "G") {
            rowTiles.push("goal");
            rowShape.push("none");
            this.goalPos = { row: r, col: c };
          } else if (ch === "X") {
            rowTiles.push("hazard");
            rowShape.push("none");
          } else if (ch === "B") {
            rowTiles.push("empty");
            rowShape.push("breadcrumb");
          } else {
            rowTiles.push("empty");
            rowShape.push("none");
          }
        }
        this.tiles.push(rowTiles);
        this.shaping.push(rowShape);
      }
      this.resetQTable();
    }
    resetQTable() {
      this.qTable = new Float32Array(this.rows * this.cols * 4);
      this.visited = new Uint8Array(this.rows * this.cols);
      this.episode = 0;
      this.totalDeliveries = 0;
      this.recentEpisodes = [];
      this.levelMastered = false;
      this.resetEpisode();
    }
    resetEpisode() {
      this.botRow = this.startPos.row;
      this.botCol = this.startPos.col;
      this.botFacing = 1;
      this.stepInEpisode = 0;
      this.episodeReward = 0;
      this.breadcrumbHitsThisEp = 0;
      if (this.level.forklift && this.level.forklift.path.length > 0) {
        const first = this.level.forklift.path[0];
        this.forklift = {
          path: this.level.forklift.path,
          index: 0,
          dir: 1,
          row: first.row,
          col: first.col,
          prevRow: first.row,
          prevCol: first.col
        };
      } else {
        this.forklift = null;
      }
    }
    qIndex(r, c, a) {
      return (r * this.cols + c) * 4 + a;
    }
    getQ(r, c, a) {
      return this.qTable[this.qIndex(r, c, a)];
    }
    getMaxQ(r, c) {
      const base = (r * this.cols + c) * 4;
      let m = this.qTable[base];
      for (let a = 1; a < 4; a++) {
        if (this.qTable[base + a] > m) m = this.qTable[base + a];
      }
      return m;
    }
    getBestAction(r, c) {
      const base = (r * this.cols + c) * 4;
      let bestVal = -Infinity;
      const ties = [];
      for (let a = 0; a < 4; a++) {
        const val = this.qTable[base + a];
        if (val > bestVal + 1e-6) {
          bestVal = val;
          ties.length = 0;
          ties.push(a);
        } else if (Math.abs(val - bestVal) <= 1e-6) {
          ties.push(a);
        }
      }
      return ties[Math.floor(Math.random() * ties.length)];
    }
    hasVisited(r, c) {
      return this.visited[r * this.cols + c] === 1;
    }
    canEditTile(r, c) {
      if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return false;
      return this.tiles[r][c] === "empty";
    }
    applyTool(r, c, tool) {
      if (!this.canEditTile(r, c)) return { changed: false, placed: "none" };
      const current = this.shaping[r][c];
      if (tool === "erase") {
        if (current === "none") return { changed: false, placed: "none" };
        if (current === "breadcrumb") this.breadcrumbsLeft++;
        if (current === "caution") this.cautionsLeft++;
        this.shaping[r][c] = "none";
        return { changed: true, placed: "none" };
      }
      if (current === tool) {
        if (current === "breadcrumb") this.breadcrumbsLeft++;
        if (current === "caution") this.cautionsLeft++;
        this.shaping[r][c] = "none";
        return { changed: true, placed: "none" };
      }
      if (tool === "breadcrumb") {
        if (this.breadcrumbsLeft <= 0) return { changed: false, placed: current };
        if (current === "caution") this.cautionsLeft++;
        this.shaping[r][c] = "breadcrumb";
        this.breadcrumbsLeft--;
        return { changed: true, placed: "breadcrumb" };
      }
      if (tool === "caution") {
        if (this.cautionsLeft <= 0) return { changed: false, placed: current };
        if (current === "breadcrumb") this.breadcrumbsLeft++;
        this.shaping[r][c] = "caution";
        this.cautionsLeft--;
        return { changed: true, placed: "caution" };
      }
      return { changed: false, placed: current };
    }
    advanceForklift() {
      if (!this.forklift || this.forklift.path.length <= 1) return;
      const fl = this.forklift;
      fl.prevRow = fl.row;
      fl.prevCol = fl.col;
      let nextIdx = fl.index + fl.dir;
      if (nextIdx >= fl.path.length) {
        fl.dir = -1;
        nextIdx = fl.path.length - 2;
      } else if (nextIdx < 0) {
        fl.dir = 1;
        nextIdx = 1;
      }
      fl.index = nextIdx;
      fl.row = fl.path[nextIdx].row;
      fl.col = fl.path[nextIdx].col;
    }
    step() {
      const prevRow = this.botRow;
      const prevCol = this.botCol;
      this.visited[prevRow * this.cols + prevCol] = 1;
      let action;
      let wasExploring = false;
      if (Math.random() < this.epsilon) {
        action = Math.floor(Math.random() * 4);
        wasExploring = true;
      } else {
        action = this.getBestAction(prevRow, prevCol);
      }
      this.botFacing = action;
      this.stepInEpisode++;
      this.advanceForklift();
      let nextRow = prevRow + DR[action];
      let nextCol = prevCol + DC[action];
      let reward = -0.25;
      let event = "move";
      let terminal = false;
      let rewardHackDetected = false;
      if (nextRow < 0 || nextRow >= this.rows || nextCol < 0 || nextCol >= this.cols || this.tiles[nextRow][nextCol] === "wall") {
        nextRow = prevRow;
        nextCol = prevCol;
        reward = -1;
        event = "wall";
      } else {
        const hitForklift = this.forklift !== null && (nextRow === this.forklift.row && nextCol === this.forklift.col || nextRow === this.forklift.prevRow && nextCol === this.forklift.prevCol && prevRow === this.forklift.row && prevCol === this.forklift.col);
        if (hitForklift) {
          reward = -15;
          event = "forklift";
          terminal = true;
        } else {
          const tile = this.tiles[nextRow][nextCol];
          if (tile === "goal") {
            reward = 30;
            event = "goal";
            terminal = true;
          } else if (tile === "hazard") {
            reward = -15;
            event = "hazard";
            terminal = true;
          } else {
            const shape = this.shaping[nextRow][nextCol];
            if (shape === "breadcrumb") {
              reward = 2.5;
              event = "breadcrumb";
              this.breadcrumbHitsThisEp++;
              if (this.breadcrumbHitsThisEp === 4) {
                rewardHackDetected = true;
              }
            } else if (shape === "caution") {
              reward = -6;
              event = "caution";
            }
          }
        }
      }
      const idx = this.qIndex(prevRow, prevCol, action);
      const oldQ = this.qTable[idx];
      const nextMaxQ = terminal ? 0 : this.getMaxQ(nextRow, nextCol);
      const target = reward + this.gamma * nextMaxQ;
      this.qTable[idx] = oldQ + this.alpha * (target - oldQ);
      this.visited[nextRow * this.cols + nextCol] = 1;
      this.botRow = nextRow;
      this.botCol = nextCol;
      this.episodeReward += reward;
      let episodeEnded = terminal;
      if (!terminal && this.stepInEpisode >= this.maxSteps) {
        episodeEnded = true;
        event = "timeout";
        if (this.breadcrumbHitsThisEp >= 3) {
          rewardHackDetected = true;
        }
      }
      if (episodeEnded) {
        this.episode++;
        const delivered = event === "goal";
        const efficient = delivered && this.stepInEpisode <= this.level.targetSteps;
        if (delivered) {
          this.totalDeliveries++;
          this.score += efficient ? 150 : 100;
        }
        this.recentEpisodes.push({
          delivered,
          steps: this.stepInEpisode,
          totalReward: this.episodeReward,
          efficient
        });
        if (this.recentEpisodes.length > 6) {
          this.recentEpisodes.shift();
        }
        if (this.getMasteryCount() >= this.level.requiredStreak) {
          this.levelMastered = true;
        }
        this.resetEpisode();
      }
      return {
        prevRow,
        prevCol,
        row: nextRow,
        col: nextCol,
        action,
        reward,
        event,
        episodeEnded,
        rewardHackDetected,
        wasExploring
      };
    }
    getMasteryCount() {
      let count = 0;
      for (const ep of this.recentEpisodes) {
        if (ep.efficient) count++;
      }
      return count;
    }
    getAverageDeliverySteps() {
      const delivered = this.recentEpisodes.filter((e) => e.delivered);
      if (delivered.length === 0) return null;
      const sum = delivered.reduce((acc, e) => acc + e.steps, 0);
      return Math.round(sum / delivered.length * 10) / 10;
    }
  };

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
    bgmStarted = false;
    lastStepTime = 0;
    loaded = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "qbot_delivery_lab_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_lab.mp3"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, fadeMs: 600 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      this.audio.toggleMute();
      if (!this.audio.isMuted() && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, fadeMs: 400 });
      }
      return this.audio.isMuted();
    }
    playTone(freqStart, freqEnd, duration, type, gainPeak, delay = 0) {
      if (this.audio.isMuted()) return;
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
    playClick() {
      this.playTone(620, 880, 0.055, "triangle", 0.16);
    }
    playStep() {
      const now = performance.now();
      if (now - this.lastStepTime < 95) return;
      this.lastStepTime = now;
      this.playTone(260, 320, 0.035, "sine", 0.06);
    }
    playBreadcrumb() {
      this.playTone(740, 987, 0.09, "triangle", 0.18, 0);
      this.playTone(987, 1318, 0.11, "sine", 0.16, 0.05);
    }
    playCaution() {
      this.playTone(240, 150, 0.14, "sawtooth", 0.14, 0);
    }
    playPenalty() {
      this.playTone(220, 95, 0.22, "sawtooth", 0.22, 0);
      this.playTone(155, 78, 0.24, "square", 0.14, 0.04);
    }
    playDeliver() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        this.playTone(freq, freq * 1.01, 0.18, "triangle", 0.22, i * 0.065);
      });
    }
    playLevelComplete() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((freq, i) => {
        this.playTone(freq, freq, 0.28, "triangle", 0.24, i * 0.085);
        this.playTone(freq * 0.5, freq * 0.5, 0.28, "sine", 0.14, i * 0.085);
      });
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/scenes/WarehouseScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/scenes/WarehouseScene.ts
  var ACTION_ANGLES = {
    0: -Math.PI / 2,
    // UP
    1: 0,
    // RIGHT
    2: Math.PI / 2,
    // DOWN
    3: Math.PI
    // LEFT
  };
  var WarehouseScene = class extends import_phaser.default.Scene {
    eventsBus = new eventemitter3_default();
    agent;
    labAudio;
    activeTool = "breadcrumb";
    isDemoMode = true;
    isRunning = false;
    speed = 1;
    floorTile;
    boardFrame;
    heatmapGfx;
    arrowGfx;
    hoverGfx;
    flashOverlay;
    staticSprites = [];
    shapingSprites = /* @__PURE__ */ new Map();
    qbotSprite;
    forkliftSprite = null;
    goalSprite = null;
    confettiEmitter;
    sparkEmitter;
    // Grid geometry
    originX = 0;
    originY = 0;
    tileSize = 64;
    hoverTile = null;
    // Step timing & interpolation
    stepAccum = 0;
    botVisualX = 0;
    botVisualY = 0;
    botTargetX = 0;
    botTargetY = 0;
    botTargetAngle = 0;
    flVisualX = 0;
    flVisualY = 0;
    flTargetX = 0;
    flTargetY = 0;
    flTargetAngle = 0;
    pulseTime = 0;
    resizeHandler;
    constructor() {
      super({ key: "WarehouseScene" });
    }
    bindSystems(agent, audio) {
      this.agent = agent;
      this.labAudio = audio;
    }
    setDemoMode(demo) {
      this.isDemoMode = demo;
    }
    setRunning(running) {
      this.isRunning = running;
    }
    setSpeed(speed) {
      this.speed = speed;
    }
    setTool(tool) {
      this.activeTool = tool;
    }
    preload() {
      this.load.image("warehouse_floor", "assets/backgrounds/warehouse_floor.png");
      this.load.image("qbot", "assets/sprites/qbot.png");
      this.load.image("forklift", "assets/sprites/forklift.png");
      this.load.image("goal_dock", "assets/sprites/goal_dock.png");
      this.load.image("crate_wall", "assets/sprites/crate_wall.png");
      this.load.image("hazard_spill", "assets/sprites/hazard_spill.png");
      this.load.image("breadcrumb_token", "assets/sprites/breadcrumb_token.png");
      this.load.image("caution_cone", "assets/sprites/caution_cone.png");
    }
    create() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (!this.textures.exists("fx_confetti")) {
        const g = this.make.graphics({ x: 0, y: 0 });
        g.fillStyle(16777215, 1);
        g.fillRoundedRect(0, 0, 10, 10, 2);
        g.generateTexture("fx_confetti", 10, 10);
        g.destroy();
      }
      this.floorTile = this.add.tileSprite(w / 2, h / 2, w, h, "warehouse_floor");
      this.floorTile.setTint(6583435);
      this.floorTile.setDepth(0);
      this.boardFrame = this.add.graphics().setDepth(2);
      this.heatmapGfx = this.add.graphics().setDepth(3);
      this.arrowGfx = this.add.graphics().setDepth(5);
      this.hoverGfx = this.add.graphics().setDepth(9);
      this.confettiEmitter = this.add.particles(0, 0, "fx_confetti", {
        speed: { min: 90, max: 260 },
        angle: { min: 0, max: 360 },
        scale: { start: 1, end: 0.1 },
        alpha: { start: 1, end: 0 },
        lifespan: 750,
        gravityY: 160,
        tint: [3718648, 3462041, 16498468, 16020150, 10980346],
        emitting: false
      });
      this.confettiEmitter.setDepth(20);
      this.sparkEmitter = this.add.particles(0, 0, "fx_confetti", {
        speed: { min: 70, max: 190 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.9, end: 0.1 },
        alpha: { start: 1, end: 0 },
        lifespan: 420,
        tint: [16281969, 16486972, 16707722],
        emitting: false
      });
      this.sparkEmitter.setDepth(20);
      this.flashOverlay = this.add.rectangle(w / 2, h / 2, w, h, 15680580, 0).setDepth(25);
      this.qbotSprite = this.add.image(0, 0, "qbot").setDepth(14);
      this.input.on("pointermove", (pointer) => {
        if (this.isDemoMode) return;
        this.hoverTile = this.screenToTile(pointer.x, pointer.y);
        this.drawHover();
      });
      this.input.on("pointerdown", (pointer) => {
        if (this.isDemoMode) return;
        const cell = this.screenToTile(pointer.x, pointer.y);
        if (!cell) return;
        this.labAudio.unlockAndStartBgm();
        const result = this.agent.applyTool(cell.row, cell.col, this.activeTool);
        if (result.changed) {
          this.rebuildShapingSprites();
          if (result.placed === "breadcrumb") this.labAudio.playBreadcrumb();
          else if (result.placed === "caution") this.labAudio.playCaution();
          else this.labAudio.playClick();
          this.eventsBus.emit("tileEdited", {
            row: cell.row,
            col: cell.col,
            placed: result.placed
          });
        }
      });
      this.rebuildBoard();
      this.resizeHandler = (gameSize) => {
        this.handleResize(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.eventsBus.emit("ready");
    }
    handleResize(w, h) {
      if (!this.floorTile || !this.flashOverlay) return;
      this.floorTile.setPosition(w / 2, h / 2).setSize(w, h);
      this.flashOverlay.setPosition(w / 2, h / 2).setSize(w, h);
      this.computeLayout();
      this.positionAllSprites(true);
      this.drawBoardFrame();
      this.drawHeatmapAndArrows();
      this.drawHover();
    }
    computeLayout() {
      const w = this.scale.width;
      const h = this.scale.height;
      const isPortraitPhone = w <= 680 && h > w;
      const isCompactLandscape = h <= 440 && w > h;
      let padTop = 70;
      let padBottom = 56;
      let padLeft = 20;
      let padRight = 324;
      if (this.isDemoMode) {
        padTop = 24;
        padBottom = 24;
        padLeft = 24;
        padRight = 24;
      } else {
        const topHudEl = document.getElementById("top-hud");
        const dockEl = document.getElementById("control-dock");
        const topHudBottom = topHudEl ? topHudEl.getBoundingClientRect().bottom : 64;
        const dockRect = dockEl ? dockEl.getBoundingClientRect() : null;
        if (isPortraitPhone) {
          padTop = Math.max(110, Math.ceil(topHudBottom) + 38);
          padBottom = dockRect && dockRect.height > 0 ? Math.ceil(h - dockRect.top) + 12 : Math.round(h * 0.45);
          padLeft = 10;
          padRight = 10;
        } else {
          padTop = Math.max(54, Math.ceil(topHudBottom) + 14);
          padBottom = isCompactLandscape ? 40 : 56;
          padLeft = isCompactLandscape ? 12 : 20;
          padRight = dockRect && dockRect.width > 0 ? Math.ceil(w - dockRect.left) + 16 : 324;
        }
      }
      const availW = Math.max(160, w - padLeft - padRight);
      const availH = Math.max(140, h - padTop - padBottom);
      this.tileSize = Math.floor(Math.min(availW / this.agent.cols, availH / this.agent.rows, 96));
      const gridW = this.tileSize * this.agent.cols;
      const gridH = this.tileSize * this.agent.rows;
      this.originX = Math.round(padLeft + (availW - gridW) / 2);
      this.originY = Math.round(padTop + (availH - gridH) / 2);
    }
    tileCenter(r, c) {
      return {
        x: this.originX + (c + 0.5) * this.tileSize,
        y: this.originY + (r + 0.5) * this.tileSize
      };
    }
    screenToTile(x, y) {
      const col = Math.floor((x - this.originX) / this.tileSize);
      const row = Math.floor((y - this.originY) / this.tileSize);
      if (row < 0 || row >= this.agent.rows || col < 0 || col >= this.agent.cols) return null;
      return { row, col };
    }
    rebuildBoard() {
      for (const s of this.staticSprites) s.destroy();
      this.staticSprites = [];
      this.goalSprite = null;
      if (this.forkliftSprite) {
        this.forkliftSprite.destroy();
        this.forkliftSprite = null;
      }
      this.computeLayout();
      for (let r = 0; r < this.agent.rows; r++) {
        for (let c = 0; c < this.agent.cols; c++) {
          const t = this.agent.tiles[r][c];
          const pos = this.tileCenter(r, c);
          if (t === "wall") {
            const s = this.add.image(pos.x, pos.y, "crate_wall").setDepth(6);
            s.setData("gridPos", { r, c, scaleFactor: 0.94 });
            this.staticSprites.push(s);
          } else if (t === "goal") {
            const s = this.add.image(pos.x, pos.y, "goal_dock").setDepth(6);
            s.setData("gridPos", { r, c, scaleFactor: 0.95 });
            this.staticSprites.push(s);
            this.goalSprite = s;
          } else if (t === "hazard") {
            const s = this.add.image(pos.x, pos.y, "hazard_spill").setDepth(6);
            s.setData("gridPos", { r, c, scaleFactor: 0.88 });
            this.staticSprites.push(s);
          }
        }
      }
      if (this.agent.forklift) {
        const fl = this.agent.forklift;
        const pos = this.tileCenter(fl.row, fl.col);
        this.forkliftSprite = this.add.image(pos.x, pos.y, "forklift").setDepth(12);
      }
      this.rebuildShapingSprites();
      this.positionAllSprites(true);
      this.drawBoardFrame();
      this.drawHeatmapAndArrows();
    }
    rebuildShapingSprites() {
      for (const s of this.shapingSprites.values()) s.destroy();
      this.shapingSprites.clear();
      for (let r = 0; r < this.agent.rows; r++) {
        for (let c = 0; c < this.agent.cols; c++) {
          const sh = this.agent.shaping[r][c];
          if (sh === "none") continue;
          const pos = this.tileCenter(r, c);
          const key = sh === "breadcrumb" ? "breadcrumb_token" : "caution_cone";
          const s = this.add.image(pos.x, pos.y, key).setDepth(7);
          s.setDisplaySize(this.tileSize * 0.68, this.tileSize * 0.68);
          this.shapingSprites.set(`${r},${c}`, s);
        }
      }
    }
    positionAllSprites(snap) {
      for (const s of this.staticSprites) {
        const info = s.getData("gridPos");
        const pos = this.tileCenter(info.r, info.c);
        s.setPosition(pos.x, pos.y);
        s.setDisplaySize(this.tileSize * info.scaleFactor, this.tileSize * info.scaleFactor);
      }
      for (const [key, s] of this.shapingSprites.entries()) {
        const [r, c] = key.split(",").map(Number);
        const pos = this.tileCenter(r, c);
        s.setPosition(pos.x, pos.y);
        s.setDisplaySize(this.tileSize * 0.68, this.tileSize * 0.68);
      }
      const botPos = this.tileCenter(this.agent.botRow, this.agent.botCol);
      this.botTargetX = botPos.x;
      this.botTargetY = botPos.y;
      this.botTargetAngle = ACTION_ANGLES[this.agent.botFacing];
      this.qbotSprite.setDisplaySize(this.tileSize * 0.78, this.tileSize * 0.78);
      if (snap) {
        this.botVisualX = botPos.x;
        this.botVisualY = botPos.y;
        this.qbotSprite.setPosition(botPos.x, botPos.y);
        this.qbotSprite.setRotation(this.botTargetAngle);
      }
      if (this.forkliftSprite && this.agent.forklift) {
        const fl = this.agent.forklift;
        const flPos = this.tileCenter(fl.row, fl.col);
        this.flTargetX = flPos.x;
        this.flTargetY = flPos.y;
        const nextIdx = import_phaser.default.Math.Clamp(fl.index + fl.dir, 0, fl.path.length - 1);
        const dr = fl.path[nextIdx].row - fl.row;
        const dc = fl.path[nextIdx].col - fl.col;
        if (dr !== 0 || dc !== 0) {
          this.flTargetAngle = Math.atan2(dr, dc);
        }
        const flW = this.tileSize * 0.92;
        this.forkliftSprite.setDisplaySize(flW, flW * 0.5);
        if (snap) {
          this.flVisualX = flPos.x;
          this.flVisualY = flPos.y;
          this.forkliftSprite.setPosition(flPos.x, flPos.y);
          this.forkliftSprite.setRotation(this.flTargetAngle);
        }
      }
    }
    drawBoardFrame() {
      const g = this.boardFrame;
      g.clear();
      const gridW = this.tileSize * this.agent.cols;
      const gridH = this.tileSize * this.agent.rows;
      g.fillStyle(725796, 0.86);
      g.fillRoundedRect(this.originX - 8, this.originY - 8, gridW + 16, gridH + 16, 14);
      g.lineStyle(2, 3718648, 0.55);
      g.strokeRoundedRect(this.originX - 8, this.originY - 8, gridW + 16, gridH + 16, 14);
      if (this.agent.level.forklift && this.agent.level.forklift.path.length > 1) {
        const path = this.agent.level.forklift.path;
        for (const cell of path) {
          const tx = this.originX + cell.col * this.tileSize;
          const ty = this.originY + cell.row * this.tileSize;
          g.fillStyle(16498468, 0.1);
          g.fillRect(tx + 2, ty + 2, this.tileSize - 4, this.tileSize - 4);
          g.lineStyle(1.5, 16498468, 0.35);
          g.strokeRect(tx + 3, ty + 3, this.tileSize - 6, this.tileSize - 6);
        }
      }
      const sp = this.tileCenter(this.agent.startPos.row, this.agent.startPos.col);
      g.lineStyle(2, 3718648, 0.55);
      g.strokeCircle(sp.x, sp.y, this.tileSize * 0.36);
    }
    drawHeatmapAndArrows() {
      const hg = this.heatmapGfx;
      const ag = this.arrowGfx;
      hg.clear();
      ag.clear();
      const ts = this.tileSize;
      for (let r = 0; r < this.agent.rows; r++) {
        for (let c = 0; c < this.agent.cols; c++) {
          const tile = this.agent.tiles[r][c];
          const x = this.originX + c * ts;
          const y = this.originY + r * ts;
          hg.lineStyle(1, 3359061, 0.45);
          hg.strokeRect(x, y, ts, ts);
          if (tile === "wall" || tile === "goal" || tile === "hazard") continue;
          if (!this.agent.hasVisited(r, c)) continue;
          const maxQ = this.agent.getMaxQ(r, c);
          if (Math.abs(maxQ) > 0.04) {
            let color = 3718648;
            let alpha = 0.22;
            if (maxQ > 0) {
              const norm = import_phaser.default.Math.Clamp(maxQ / 24, 0, 1);
              color = norm > 0.45 ? 3462041 : 3718648;
              alpha = 0.18 + norm * 0.48;
            } else {
              const norm = import_phaser.default.Math.Clamp(Math.abs(maxQ) / 12, 0, 1);
              color = 16281969;
              alpha = 0.16 + norm * 0.42;
            }
            hg.fillStyle(color, alpha);
            hg.fillRoundedRect(x + 3, y + 3, ts - 6, ts - 6, 7);
            hg.lineStyle(1.5, color, Math.min(0.85, alpha + 0.25));
            hg.strokeRoundedRect(x + 3, y + 3, ts - 6, ts - 6, 7);
          }
          const bestA = this.agent.getBestAction(r, c);
          const bestVal = this.agent.getQ(r, c, bestA);
          if (Math.abs(bestVal) > 0.06) {
            const cx = x + ts * 0.5;
            const cy = y + ts * 0.5;
            const ang = ACTION_ANGLES[bestA];
            const len = ts * 0.25;
            const arrowColor = bestVal >= 0 ? bestVal > 10 ? 7268279 : 8246268 : 16557477;
            const alpha = import_phaser.default.Math.Clamp(0.55 + Math.abs(bestVal) / 22, 0.55, 0.98);
            const tipX = cx + Math.cos(ang) * len;
            const tipY = cy + Math.sin(ang) * len;
            const tailX = cx - Math.cos(ang) * (len * 0.68);
            const tailY = cy - Math.sin(ang) * (len * 0.68);
            ag.lineStyle(Math.max(6, ts * 0.11), arrowColor, alpha * 0.28);
            ag.beginPath();
            ag.moveTo(tailX, tailY);
            ag.lineTo(tipX, tipY);
            ag.strokePath();
            ag.lineStyle(Math.max(2.8, ts * 0.055), arrowColor, alpha);
            ag.beginPath();
            ag.moveTo(tailX, tailY);
            ag.lineTo(tipX, tipY);
            ag.strokePath();
            const headLen = ts * 0.15;
            const leftAng = ang + Math.PI * 0.78;
            const rightAng = ang - Math.PI * 0.78;
            ag.fillStyle(arrowColor, alpha);
            ag.fillTriangle(
              tipX,
              tipY,
              tipX + Math.cos(leftAng) * headLen,
              tipY + Math.sin(leftAng) * headLen,
              tipX + Math.cos(rightAng) * headLen,
              tipY + Math.sin(rightAng) * headLen
            );
          }
        }
      }
    }
    drawHover() {
      const g = this.hoverGfx;
      g.clear();
      if (!this.hoverTile || this.isDemoMode) return;
      if (!this.agent.canEditTile(this.hoverTile.row, this.hoverTile.col)) return;
      const x = this.originX + this.hoverTile.col * this.tileSize;
      const y = this.originY + this.hoverTile.row * this.tileSize;
      const color = this.activeTool === "breadcrumb" ? 16498468 : this.activeTool === "caution" ? 16281969 : 3718648;
      g.lineStyle(2.5, color, 0.9);
      g.strokeRoundedRect(x + 2, y + 2, this.tileSize - 4, this.tileSize - 4, 7);
    }
    performSingleStep() {
      const res = this.agent.step();
      this.handleStepVisuals(res);
      this.eventsBus.emit("stepCompleted", res);
      return res;
    }
    handleStepVisuals(res) {
      this.drawHeatmapAndArrows();
      const destPos = this.tileCenter(res.row, res.col);
      if (res.episodeEnded) {
        const startPos = this.tileCenter(this.agent.botRow, this.agent.botCol);
        this.botVisualX = startPos.x;
        this.botVisualY = startPos.y;
        this.botTargetX = startPos.x;
        this.botTargetY = startPos.y;
        this.botTargetAngle = ACTION_ANGLES[this.agent.botFacing];
      } else {
        this.botTargetX = destPos.x;
        this.botTargetY = destPos.y;
        this.botTargetAngle = ACTION_ANGLES[this.agent.botFacing];
      }
      if (this.forkliftSprite && this.agent.forklift) {
        const fl = this.agent.forklift;
        const flPos = this.tileCenter(fl.row, fl.col);
        this.flTargetX = flPos.x;
        this.flTargetY = flPos.y;
        if (res.episodeEnded) {
          this.flVisualX = flPos.x;
          this.flVisualY = flPos.y;
        }
        const nextIdx = import_phaser.default.Math.Clamp(fl.index + fl.dir, 0, fl.path.length - 1);
        const dr = fl.path[nextIdx].row - fl.row;
        const dc = fl.path[nextIdx].col - fl.col;
        if (dr !== 0 || dc !== 0) {
          this.flTargetAngle = Math.atan2(dr, dc);
        }
      }
      if (this.isDemoMode) return;
      if (res.event === "goal") {
        this.labAudio.playDeliver();
        this.confettiEmitter.explode(26, destPos.x, destPos.y);
        this.spawnFloatingText(destPos.x, destPos.y - 10, "+30 DELIVERED!", "#34d399");
      } else if (res.event === "hazard" || res.event === "forklift") {
        this.labAudio.playPenalty();
        this.triggerRedFlash();
        this.sparkEmitter.explode(14, destPos.x, destPos.y);
        const label = res.event === "forklift" ? "-15 FORKLIFT!" : "-15 SPILL!";
        this.spawnFloatingText(destPos.x, destPos.y - 10, label, "#f87171");
      } else if (res.event === "caution") {
        this.labAudio.playCaution();
        this.triggerRedFlash(0.14);
        if (this.speed <= 2) {
          this.spawnFloatingText(destPos.x, destPos.y - 8, "-6", "#fca5a5");
        }
      } else if (res.event === "breadcrumb") {
        if (this.speed <= 2) {
          this.labAudio.playBreadcrumb();
          this.spawnFloatingText(destPos.x, destPos.y - 8, "+2.5", "#fbbf24");
        }
      } else if (res.event === "move" && this.speed <= 2) {
        this.labAudio.playStep();
      }
    }
    triggerRedFlash(peakAlpha = 0.28) {
      this.flashOverlay.setAlpha(peakAlpha);
      this.tweens.killTweensOf(this.flashOverlay);
      this.tweens.add({
        targets: this.flashOverlay,
        alpha: 0,
        duration: 240,
        ease: "Quad.easeOut"
      });
    }
    spawnFloatingText(x, y, text, color) {
      const txt = this.add.text(x, y, text, {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color,
        stroke: "#06131f",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(22);
      this.tweens.add({
        targets: txt,
        y: y - 34,
        alpha: 0,
        duration: 680,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    advanceSimulation(dtSeconds) {
      const active = this.isDemoMode || this.isRunning;
      if (!active) return;
      const stepsPerSec = this.isDemoMode ? 5 : 4 * this.speed;
      this.stepAccum += dtSeconds * stepsPerSec;
      const maxBatch = Math.min(Math.floor(this.stepAccum), 12);
      if (maxBatch > 0) {
        this.stepAccum -= maxBatch;
        for (let i = 0; i < maxBatch; i++) {
          this.performSingleStep();
        }
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.pulseTime += dt;
      this.advanceSimulation(dt);
      const lerpRate = Math.min(1, dt * (this.speed >= 5 ? 28 : 16));
      this.botVisualX = import_phaser.default.Math.Linear(this.botVisualX, this.botTargetX, lerpRate);
      this.botVisualY = import_phaser.default.Math.Linear(this.botVisualY, this.botTargetY, lerpRate);
      this.qbotSprite.setPosition(this.botVisualX, this.botVisualY);
      const angleDiff = import_phaser.default.Math.Angle.Wrap(this.botTargetAngle - this.qbotSprite.rotation);
      this.qbotSprite.setRotation(this.qbotSprite.rotation + angleDiff * Math.min(1, dt * 18));
      if (this.goalSprite) {
        const pulse = 0.95 + Math.sin(this.pulseTime * 3.2) * 0.035;
        this.goalSprite.setDisplaySize(this.tileSize * pulse, this.tileSize * pulse);
      }
      if (this.forkliftSprite && this.agent.forklift) {
        this.flVisualX = import_phaser.default.Math.Linear(this.flVisualX, this.flTargetX, lerpRate);
        this.flVisualY = import_phaser.default.Math.Linear(this.flVisualY, this.flTargetY, lerpRate);
        this.forkliftSprite.setPosition(this.flVisualX, this.flVisualY);
        const flDiff = import_phaser.default.Math.Angle.Wrap(this.flTargetAngle - this.forkliftSprite.rotation);
        this.forkliftSprite.setRotation(this.forkliftSprite.rotation + flDiff * Math.min(1, dt * 16));
      }
    }
  };

  // src/concepts.ts
  var TUTORIAL_STEPS = [
    {
      title: "Meet Q-Bot & The Delivery Dock",
      body: "Q-Bot starts with a totally blank brain! Its job is to learn how to reach the glowing green Delivery Dock while avoiding red battery spills."
    },
    {
      title: "Watch Trial-and-Error Learning",
      body: "Press PLAY on the right panel (or click Next and we will start it for you). At first Q-Bot wanders randomly\u2014every mistake and delivery updates its memory!"
    },
    {
      title: "Read the Glowing Q-Heatmap",
      body: "As Q-Bot learns, floor tiles glow cyan and green for high-value spots, and red for danger. Glowing arrows show Q-Bot's favorite direction on each tile."
    },
    {
      title: "Tune AI Dials & Place Rewards",
      body: "Once Q-Bot finds the goal, lower Curiosity (Epsilon) so it uses its best route! You can also click empty tiles to place +Reward breadcrumbs or -Caution cones."
    }
  ];
  var CONCEPTS = {
    exploration: {
      id: "exploration",
      tag: "AI Concept \u2022 Exploration vs. Exploitation",
      title: "Curiosity (Epsilon) Balances Learning & Winning",
      body: "When Curiosity (Epsilon) is high, Q-Bot tries random new moves to discover shortcuts. When Curiosity is low, Q-Bot sticks to the best glowing arrows it already knows. Great AI trainers start curious, then dial Curiosity down once a great path is found!",
      realWorld: "Real-world connection: Video streaming apps and autonomous delivery bots use Epsilon-Greedy strategies\u2014testing new routes or recommendations a small percentage of the time while mostly picking proven winners."
    },
    qtable: {
      id: "qtable",
      tag: "AI Concept \u2022 Q-Table & Policy Arrows",
      title: "Inside Q-Bot's Glowing Brain",
      body: `Every tile stores 4 "Quality" scores (Up, Right, Down, Left) called a Q-Table. Each time Q-Bot reaches the green Delivery Dock (+30), those points ripple backward tile-by-tile! The glowing arrow points to the highest-scoring move\u2014that's Q-Bot's learned Policy.`,
      realWorld: "Real-world connection: Warehouse logistics robots and game-playing AIs build value maps just like this to turn millions of tiny trial-and-error steps into instant split-second decisions."
    },
    reward_hacking: {
      id: "reward_hacking",
      tag: "AI Concept \u2022 Reward Shaping & Reward Hacking",
      title: "Watch Out for Reward-Hacking Loops!",
      body: "Placing a +Reward breadcrumb can help nudge Q-Bot toward the goal. But if two +Reward tiles sit right next to each other, Q-Bot might bounce back and forth forever farming points instead of delivering the package! Use the Erase tool to remove distracting traps.",
      realWorld: 'Real-world connection: AI safety engineers call this "Reward Hacking." In real labs, cleaning robots rewarded for picking up dust have tried dumping dust back out just to clean it again! Designing clean rewards is a core AI skill.'
    },
    dynamic_obstacles: {
      id: "dynamic_obstacles",
      tag: "AI Concept \u2022 Dynamic Obstacles",
      title: "Adapting to a Moving Forklift",
      body: "A yellow autonomous forklift now patrols back and forth! Because it moves on a steady loop, stepping into its lane is risky. Try placing -Caution cones to warn Q-Bot away from danger zones, or let Q-Bot learn a safe bypass route.",
      realWorld: "Real-world connection: Modern fulfillment centers have hundreds of robots sharing aisles with human-driven forklifts. AI planners combine safety zones with learned policies to avoid collisions."
    },
    real_world: {
      id: "real_world",
      tag: "Real-World AI \u2022 Future Planning (Gamma)",
      title: "Short-Term vs. Long-Term Thinking",
      body: "Future Planning (Gamma) controls how much Q-Bot cares about rewards many steps away. With low Gamma (0.3), Q-Bot only cares about the very next step. With high Gamma (0.9+), Q-Bot happily takes a longer safe detour to earn the big Delivery Dock reward!",
      realWorld: "Real-world connection: Self-driving cars, smart power grids, and financial planners all use discount factors (Gamma) to balance immediate comfort against long-term safety and efficiency."
    }
  };
  var GLOSSARY_ORDER = [
    "qtable",
    "exploration",
    "reward_hacking",
    "dynamic_obstacles",
    "real_world"
  ];

  // src/ui/HudController.ts
  var HudController = class {
    cb;
    titleOverlay;
    uiLayer;
    levelPills;
    statEpisode;
    statDeliveries;
    statSteps;
    statMastery;
    objectiveStrip;
    statusToast;
    btnPlayPause;
    btnMute;
    speedLabel;
    speedButtons;
    sliderEpsilon;
    valEpsilon;
    sliderGamma;
    valGamma;
    toolButtons;
    budgetBreadcrumb;
    budgetCaution;
    tutorialCard;
    tutStepBadge;
    tutTitle;
    tutBody;
    tutPrev;
    tutNext;
    modalBackdrop;
    modalContent;
    tutorialStep = 0;
    tutorialActive = false;
    toastTimer = null;
    constructor(callbacks) {
      this.cb = callbacks;
      this.titleOverlay = document.getElementById("title-overlay");
      this.uiLayer = document.getElementById("ui-layer");
      this.levelPills = document.getElementById("level-pills");
      this.statEpisode = document.getElementById("stat-episode");
      this.statDeliveries = document.getElementById("stat-deliveries");
      this.statSteps = document.getElementById("stat-steps");
      this.statMastery = document.getElementById("stat-mastery");
      this.objectiveStrip = document.getElementById("objective-strip");
      this.statusToast = document.getElementById("status-toast");
      this.btnPlayPause = document.getElementById("btn-play-pause");
      this.btnMute = document.getElementById("btn-mute");
      this.speedLabel = document.getElementById("speed-label");
      this.speedButtons = document.querySelectorAll(".btn-speed");
      this.sliderEpsilon = document.getElementById("slider-epsilon");
      this.valEpsilon = document.getElementById("val-epsilon");
      this.sliderGamma = document.getElementById("slider-gamma");
      this.valGamma = document.getElementById("val-gamma");
      this.toolButtons = document.querySelectorAll(".btn-tool");
      this.budgetBreadcrumb = document.getElementById("budget-breadcrumb");
      this.budgetCaution = document.getElementById("budget-caution");
      this.tutorialCard = document.getElementById("tutorial-card");
      this.tutStepBadge = document.getElementById("tut-step-badge");
      this.tutTitle = document.getElementById("tut-title");
      this.tutBody = document.getElementById("tut-body");
      this.tutPrev = document.getElementById("tut-prev");
      this.tutNext = document.getElementById("tut-next");
      this.modalBackdrop = document.getElementById("modal-backdrop");
      this.modalContent = document.getElementById("modal-content");
      this.bindEvents();
    }
    bindEvents() {
      const startBtn = document.getElementById("btn-start-game");
      startBtn.addEventListener("click", () => this.cb.onStartGame());
      this.btnPlayPause.addEventListener("click", () => this.cb.onTogglePlay());
      document.getElementById("btn-step").addEventListener("click", () => this.cb.onStepOnce());
      document.getElementById("btn-reset-q").addEventListener("click", () => this.cb.onResetQ());
      this.btnMute.addEventListener("click", () => this.cb.onToggleMute());
      document.getElementById("btn-glossary").addEventListener("click", () => this.openGlossary());
      this.speedButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const sp = Number(btn.dataset.speed || 1);
          this.cb.onSetSpeed(sp);
        });
      });
      this.sliderEpsilon.addEventListener("input", () => {
        const eps = Number(this.sliderEpsilon.value) / 100;
        this.cb.onSetEpsilon(eps);
      });
      this.sliderGamma.addEventListener("input", () => {
        const g = Number(this.sliderGamma.value) / 100;
        this.cb.onSetGamma(g);
      });
      this.toolButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const tool = btn.dataset.tool || "breadcrumb";
          this.cb.onSelectTool(tool);
        });
      });
      document.getElementById("tut-skip").addEventListener("click", () => this.closeTutorial());
      this.tutPrev.addEventListener("click", () => {
        if (this.tutorialStep > 0) {
          this.tutorialStep--;
          this.renderTutorial();
        }
      });
      this.tutNext.addEventListener("click", () => {
        if (this.tutorialStep === 1) {
          this.cb.onTutorialStartSim();
        }
        if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
          this.tutorialStep++;
          this.renderTutorial();
        } else {
          this.closeTutorial();
        }
      });
      if (window.matchMedia?.("(pointer: coarse)").matches) {
        const tip = document.getElementById("palette-tip");
        if (tip) tip.textContent = "Tap any empty floor tile to place or remove rewards.";
      }
    }
    showGameplay() {
      this.titleOverlay.classList.add("hidden");
      this.uiLayer.classList.remove("hidden");
    }
    startTutorial() {
      this.tutorialStep = 0;
      this.tutorialActive = true;
      this.tutorialCard.classList.remove("hidden");
      this.objectiveStrip.classList.add("hidden");
      this.renderTutorial();
    }
    closeTutorial() {
      this.tutorialActive = false;
      this.tutorialCard.classList.add("hidden");
      this.objectiveStrip.classList.remove("hidden");
    }
    renderTutorial() {
      const step = TUTORIAL_STEPS[this.tutorialStep];
      this.tutStepBadge.textContent = `STEP ${this.tutorialStep + 1} OF ${TUTORIAL_STEPS.length}`;
      this.tutTitle.textContent = step.title;
      this.tutBody.textContent = step.body;
      this.tutPrev.style.visibility = this.tutorialStep === 0 ? "hidden" : "visible";
      this.tutNext.textContent = this.tutorialStep === TUTORIAL_STEPS.length - 1 ? "Start Experimenting!" : "Next";
    }
    showToast(msg, variant = "warn", durationMs = 4500) {
      this.statusToast.textContent = msg;
      this.statusToast.className = variant;
      this.statusToast.classList.remove("hidden");
      if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.statusToast.classList.add("hidden");
      }, durationMs);
    }
    showConceptModal(id) {
      const c = CONCEPTS[id];
      if (!c) return;
      this.cb.onModalPause(true);
      this.modalContent.innerHTML = `
      <div class="modal-tag">${c.tag}</div>
      <h2 class="modal-title">${c.title}</h2>
      <p class="modal-body">${c.body}</p>
      <div class="modal-realworld"><strong>Real-World AI:</strong> ${c.realWorld.replace(/^Real-world connection:\s*/i, "")}</div>
      <div class="modal-actions">
        <button id="btn-modal-close" class="btn-sm-primary">Got it!</button>
      </div>
    `;
      this.modalBackdrop.classList.remove("hidden");
      document.getElementById("btn-modal-close").addEventListener("click", () => this.closeModal());
    }
    showLevelCompleteModal(levelIndex, avgSteps, hasNext, onNext) {
      const lvl = LEVELS[levelIndex];
      this.cb.onModalPause(true);
      this.modalContent.innerHTML = `
      <div class="modal-tag" style="color: var(--emerald); border-color: rgba(52,211,153,0.45); background: rgba(52,211,153,0.14);">Warehouse Mastered!</div>
      <h2 class="modal-title">${lvl.name} Converged!</h2>
      <p class="modal-body">
        Awesome training! Q-Bot learned a reliable, safe delivery policy averaging
        <strong>${avgSteps ?? lvl.targetSteps} steps</strong> per delivery.
      </p>
      <div class="modal-realworld">
        <strong>Real-World AI Connection:</strong> Just like real fulfillment center robots, your Q-Bot turned trial-and-error experience into a fast, repeatable policy!
      </div>
      <div class="modal-actions">
        <button id="btn-stay-lab" class="btn-ghost">Keep Experimenting</button>
        ${hasNext ? '<button id="btn-next-level" class="btn-sm-primary">Next Warehouse &rarr;</button>' : '<button id="btn-next-level" class="btn-sm-primary">Play Again</button>'}
      </div>
    `;
      this.modalBackdrop.classList.remove("hidden");
      document.getElementById("btn-stay-lab").addEventListener("click", () => this.closeModal());
      document.getElementById("btn-next-level").addEventListener("click", () => {
        this.closeModal();
        onNext();
      });
    }
    openGlossary() {
      this.cb.onModalPause(true);
      const itemsHtml = GLOSSARY_ORDER.map((id) => {
        const c = CONCEPTS[id];
        return `
        <div class="glossary-item">
          <h4>${c.title}</h4>
          <p>${c.body}</p>
        </div>
      `;
      }).join("");
      this.modalContent.innerHTML = `
      <div class="modal-tag">K-12 AI Trainer Guide</div>
      <h2 class="modal-title">Reinforcement Learning Glossary</h2>
      ${itemsHtml}
      <div class="modal-actions">
        <button id="btn-modal-close" class="btn-sm-primary">Back to Lab</button>
      </div>
    `;
      this.modalBackdrop.classList.remove("hidden");
      document.getElementById("btn-modal-close").addEventListener("click", () => this.closeModal());
    }
    closeModal() {
      this.modalBackdrop.classList.add("hidden");
      this.cb.onModalPause(false);
    }
    isModalOpen() {
      return !this.modalBackdrop.classList.contains("hidden");
    }
    sync(state, isMuted) {
      if (this.levelPills.childElementCount !== LEVELS.length) {
        this.levelPills.innerHTML = "";
        LEVELS.forEach((lvl2, idx) => {
          const btn = document.createElement("button");
          btn.className = "level-pill";
          btn.dataset.idx = String(idx);
          btn.addEventListener("click", () => this.cb.onSelectLevel(idx));
          this.levelPills.appendChild(btn);
        });
      }
      Array.from(this.levelPills.children).forEach((el, idx) => {
        const btn = el;
        const completed = state.completedLevels.includes(idx);
        btn.textContent = completed ? `L${idx + 1} \u2713` : `L${idx + 1}`;
        btn.title = LEVELS[idx].name;
        btn.classList.toggle("active", idx === state.levelIndex);
        btn.classList.toggle("completed", completed);
      });
      this.statEpisode.textContent = String(state.episode);
      this.statDeliveries.textContent = String(state.deliveries);
      this.statSteps.textContent = state.avgSteps !== null ? String(state.avgSteps) : "--";
      this.statMastery.textContent = `${state.masteryCount}/${state.requiredMastery}`;
      this.statMastery.className = `stat-val ${state.masteryCount >= state.requiredMastery ? "good" : "warn"}`;
      const lvl = LEVELS[state.levelIndex];
      this.objectiveStrip.innerHTML = `<strong>Level ${lvl.id}: ${lvl.name}</strong> \u2014 ${lvl.objectiveText}`;
      this.btnPlayPause.textContent = state.running ? "Pause" : "Play";
      this.btnPlayPause.className = `btn-sim ${state.running ? "play-active" : "paused-cta"}`;
      this.speedLabel.textContent = `${state.speed}x`;
      this.speedButtons.forEach((btn) => {
        btn.classList.toggle("active", Number(btn.dataset.speed) === state.speed);
      });
      const epsPct = Math.round(state.epsilon * 100);
      if (Number(this.sliderEpsilon.value) !== epsPct) {
        this.sliderEpsilon.value = String(epsPct);
      }
      this.valEpsilon.textContent = `${epsPct}%`;
      const gammaInt = Math.round(state.gamma * 100);
      if (Number(this.sliderGamma.value) !== gammaInt) {
        this.sliderGamma.value = String(gammaInt);
      }
      this.valGamma.textContent = state.gamma.toFixed(2);
      this.budgetBreadcrumb.textContent = `${state.breadcrumbsLeft} left`;
      this.budgetCaution.textContent = `${state.cautionsLeft} left`;
      this.toolButtons.forEach((btn) => {
        const t = btn.dataset.tool;
        btn.classList.remove("active-breadcrumb", "active-caution", "active-erase");
        if (t === state.activeTool) {
          btn.classList.add(`active-${t}`);
        }
      });
      this.btnMute.textContent = isMuted ? "Muted" : "SFX On";
      if (this.tutorialActive) {
        this.tutorialCard.classList.toggle("hidden", this.isModalOpen());
      }
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    completedLevels: [],
    seenConcepts: [],
    tutorialDone: false
  };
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
  var QBotDeliveryLab = class {
    screen = "title";
    levelIndex = 0;
    running = false;
    wasRunningBeforeModal = false;
    speed = 1;
    activeTool = "breadcrumb";
    levelWinShown = false;
    agent;
    audio;
    scene;
    hud;
    game;
    completedLevels = /* @__PURE__ */ new Set();
    seenConcepts = /* @__PURE__ */ new Set();
    tutorialDone = false;
    constructor() {
      this.agent = new QAgent(LEVELS[0]);
      this.audio = new LabAudio();
      this.scene = new WarehouseScene();
      this.scene.bindSystems(this.agent, this.audio);
      this.hud = new HudController({
        onStartGame: () => this.startGame(),
        onSelectLevel: (idx) => this.selectLevel(idx),
        onTogglePlay: () => this.togglePlay(),
        onStepOnce: () => this.stepOnce(),
        onResetQ: () => this.resetQ(),
        onSetSpeed: (sp) => this.setSpeed(sp),
        onSetEpsilon: (eps) => this.setEpsilon(eps),
        onSetGamma: (g) => this.setGamma(g),
        onSelectTool: (t) => this.setTool(t),
        onToggleMute: () => {
          this.audio.toggleMute();
          this.syncAll();
        },
        onTutorialStartSim: () => {
          if (!this.running) this.togglePlay();
        },
        onModalPause: (paused) => {
          if (paused) {
            this.wasRunningBeforeModal = this.running;
            this.running = false;
            this.scene.setRunning(false);
          } else {
            if (this.wasRunningBeforeModal) {
              this.running = true;
              this.scene.setRunning(true);
            }
          }
          this.syncAll();
        }
      });
      this.init();
    }
    async init() {
      try {
        await document.fonts.ready;
      } catch {
      }
      const saved = await loadState("qbot_progress_v1", DEFAULT_SAVE);
      saved.completedLevels.forEach((i) => this.completedLevels.add(i));
      saved.seenConcepts.forEach((c) => this.seenConcepts.add(c));
      this.tutorialDone = Boolean(saved.tutorialDone);
      this.audio.preload();
      this.game = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#0b1120",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        callbacks: {
          postBoot: enableTileSpriteHardwareRepeat
        },
        scene: [this.scene]
      });
      this.game.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        this.running = false;
        this.scene.setRunning(false);
      });
      this.scene.eventsBus.on("stepCompleted", (res) => {
        if (this.screen !== "playing") return;
        if (res.event === "goal" && this.agent.totalDeliveries === 1) {
          this.triggerConceptOnce("qtable");
        } else if (res.rewardHackDetected) {
          this.hud.showToast(
            "Reward-Hacking Loop detected! Q-Bot is farming breadcrumbs instead of delivering. Try Erasing adjacent +Rewards!",
            "danger",
            6e3
          );
          this.triggerConceptOnce("reward_hacking");
        } else if (res.episodeEnded && this.agent.episode === 4) {
          this.triggerConceptOnce("exploration");
        }
        if (this.agent.levelMastered && !this.levelWinShown) {
          this.levelWinShown = true;
          this.completedLevels.add(this.levelIndex);
          this.persistProgress();
          this.audio.playLevelComplete();
          const hasNext = this.levelIndex < LEVELS.length - 1;
          this.hud.showLevelCompleteModal(
            this.levelIndex,
            this.agent.getAverageDeliverySteps(),
            hasNext,
            () => {
              if (hasNext) this.selectLevel(this.levelIndex + 1);
              else this.selectLevel(0);
            }
          );
        }
        this.syncAll();
      });
      this.scene.eventsBus.on("tileEdited", () => {
        this.syncAll();
      });
      this.exposeWindowHandle();
      this.syncAll();
    }
    persistProgress() {
      saveState("qbot_progress_v1", {
        completedLevels: Array.from(this.completedLevels),
        seenConcepts: Array.from(this.seenConcepts),
        tutorialDone: this.tutorialDone
      });
    }
    triggerConceptOnce(id) {
      if (this.seenConcepts.has(id) || this.hud.isModalOpen()) return;
      this.seenConcepts.add(id);
      this.persistProgress();
      this.hud.showConceptModal(id);
    }
    startGame() {
      if (this.screen === "playing") return;
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.screen = "playing";
      this.scene.setDemoMode(false);
      this.hud.showGameplay();
      this.selectLevel(0, false);
      if (!this.tutorialDone) {
        this.tutorialDone = true;
        this.persistProgress();
        this.hud.startTutorial();
      } else {
        this.running = true;
        this.scene.setRunning(true);
      }
      this.syncAll();
    }
    selectLevel(index, playSfx = true) {
      const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
      this.levelIndex = clamped;
      this.levelWinShown = false;
      this.running = false;
      this.scene.setRunning(false);
      this.agent.loadLevel(LEVELS[clamped]);
      this.scene.rebuildBoard();
      if (playSfx) this.audio.playClick();
      const introConcept = LEVELS[clamped].introConcept;
      if (introConcept && this.screen === "playing") {
        this.triggerConceptOnce(introConcept);
      }
      this.syncAll();
    }
    togglePlay() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.running = !this.running;
      this.scene.setRunning(this.running);
      this.syncAll();
    }
    stepOnce() {
      this.audio.unlockAndStartBgm();
      this.running = false;
      this.scene.setRunning(false);
      this.scene.performSingleStep();
      this.syncAll();
    }
    resetQ() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.levelWinShown = false;
      this.agent.resetQTable();
      this.scene.rebuildBoard();
      this.hud.showToast("Q-Table erased! Q-Bot starts learning with a fresh brain.", "warn", 3e3);
      this.syncAll();
    }
    setSpeed(sp) {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.speed = sp;
      this.scene.setSpeed(sp);
      this.syncAll();
    }
    setEpsilon(eps) {
      this.agent.epsilon = Math.max(0, Math.min(1, eps));
      this.syncAll();
    }
    setGamma(gamma) {
      this.agent.gamma = Math.max(0.1, Math.min(0.99, gamma));
      this.syncAll();
    }
    setTool(tool) {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.activeTool = tool;
      this.scene.setTool(tool);
      this.syncAll();
    }
    getStateSnapshot() {
      return {
        screen: this.screen,
        score: this.agent.score,
        lives: 3,
        levelIndex: this.levelIndex,
        levelName: LEVELS[this.levelIndex].name,
        episode: this.agent.episode,
        deliveries: this.agent.totalDeliveries,
        avgSteps: this.agent.getAverageDeliverySteps(),
        masteryCount: this.agent.getMasteryCount(),
        requiredMastery: LEVELS[this.levelIndex].requiredStreak,
        running: this.running,
        speed: this.speed,
        epsilon: this.agent.epsilon,
        gamma: this.agent.gamma,
        activeTool: this.activeTool,
        breadcrumbsLeft: this.agent.breadcrumbsLeft,
        cautionsLeft: this.agent.cautionsLeft,
        player: { row: this.agent.botRow, col: this.agent.botCol },
        unlockedLevels: LEVELS.length,
        completedLevels: Array.from(this.completedLevels)
      };
    }
    syncAll() {
      const snap = this.getStateSnapshot();
      this.hud.sync(snap, this.audio.isMuted());
      if (window.game) {
        window.game.state = snap;
      }
    }
    exposeWindowHandle() {
      window.game = {
        state: this.getStateSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 15));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.scene.advanceSimulation(dt);
          }
          this.syncAll();
        },
        pause: () => {
          this.running = false;
          this.scene.setRunning(false);
          this.syncAll();
        },
        resume: () => {
          this.running = true;
          this.scene.setRunning(true);
          this.syncAll();
        },
        startLevel: (index) => {
          if (this.screen === "title") this.startGame();
          this.selectLevel(index, false);
        },
        setParams: ({ epsilon, gamma, speed }) => {
          if (epsilon !== void 0) this.setEpsilon(epsilon);
          if (gamma !== void 0) this.setGamma(gamma);
          if (speed !== void 0) this.setSpeed(speed);
        }
      };
    }
  };
  new QBotDeliveryLab();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXRqM0dRZy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uL3NyYy9sZXZlbHMudHMiLCAiLi4vc3JjL3FsZWFybmluZy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc2NlbmVzL1dhcmVob3VzZVNjZW5lLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2NvbmNlcHRzLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgTEVWRUxTIH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHsgUUFnZW50IH0gZnJvbSAnLi9xbGVhcm5pbmcnO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFdhcmVob3VzZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvV2FyZWhvdXNlU2NlbmUnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvSHVkQ29udHJvbGxlcic7XG5pbXBvcnQgeyBDb25jZXB0SWQsIEdhbWVTdGF0ZVNuYXBzaG90LCBUb29sVHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU2F2ZWRQcm9ncmVzcyB7XG4gIGNvbXBsZXRlZExldmVsczogbnVtYmVyW107XG4gIHNlZW5Db25jZXB0czogQ29uY2VwdElkW107XG4gIHR1dG9yaWFsRG9uZTogYm9vbGVhbjtcbn1cblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlZFByb2dyZXNzID0ge1xuICBjb21wbGV0ZWRMZXZlbHM6IFtdLFxuICBzZWVuQ29uY2VwdHM6IFtdLFxuICB0dXRvcmlhbERvbmU6IGZhbHNlLFxufTtcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgYW55KT8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKTtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKTtcbiAgaWYgKCFzdWJtaXR0ZXIgfHwgIXRleHR1cmVyIHx8IHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQpIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uICh0aGlzOiBhbnksIGN0eDogYW55LCBnbzogYW55LCBlbDogYW55KSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmLnUwID09PSAwICYmXG4gICAgICBmLnYwID09PSAxICYmXG4gICAgICBmLnUxID09PSAxICYmXG4gICAgICBmLnYxID09PSAwO1xuICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgaWYgKGh3UmVwZWF0KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuY2xhc3MgUUJvdERlbGl2ZXJ5TGFiIHtcbiAgcHJpdmF0ZSBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBsZXZlbEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBydW5uaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgd2FzUnVubmluZ0JlZm9yZU1vZGFsID0gZmFsc2U7XG4gIHByaXZhdGUgc3BlZWQgPSAxO1xuICBwcml2YXRlIGFjdGl2ZVRvb2w6IFRvb2xUeXBlID0gJ2JyZWFkY3J1bWInO1xuICBwcml2YXRlIGxldmVsV2luU2hvd24gPSBmYWxzZTtcblxuICBwcml2YXRlIGFnZW50OiBRQWdlbnQ7XG4gIHByaXZhdGUgYXVkaW86IExhYkF1ZGlvO1xuICBwcml2YXRlIHNjZW5lOiBXYXJlaG91c2VTY2VuZTtcbiAgcHJpdmF0ZSBodWQ6IEh1ZENvbnRyb2xsZXI7XG4gIHByaXZhdGUgZ2FtZSE6IFBoYXNlci5HYW1lO1xuXG4gIHByaXZhdGUgY29tcGxldGVkTGV2ZWxzOiBTZXQ8bnVtYmVyPiA9IG5ldyBTZXQoKTtcbiAgcHJpdmF0ZSBzZWVuQ29uY2VwdHM6IFNldDxDb25jZXB0SWQ+ID0gbmV3IFNldCgpO1xuICBwcml2YXRlIHR1dG9yaWFsRG9uZSA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYWdlbnQgPSBuZXcgUUFnZW50KExFVkVMU1swXSk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBMYWJBdWRpbygpO1xuICAgIHRoaXMuc2NlbmUgPSBuZXcgV2FyZWhvdXNlU2NlbmUoKTtcbiAgICB0aGlzLnNjZW5lLmJpbmRTeXN0ZW1zKHRoaXMuYWdlbnQsIHRoaXMuYXVkaW8pO1xuXG4gICAgdGhpcy5odWQgPSBuZXcgSHVkQ29udHJvbGxlcih7XG4gICAgICBvblN0YXJ0R2FtZTogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIG9uU2VsZWN0TGV2ZWw6IChpZHgpID0+IHRoaXMuc2VsZWN0TGV2ZWwoaWR4KSxcbiAgICAgIG9uVG9nZ2xlUGxheTogKCkgPT4gdGhpcy50b2dnbGVQbGF5KCksXG4gICAgICBvblN0ZXBPbmNlOiAoKSA9PiB0aGlzLnN0ZXBPbmNlKCksXG4gICAgICBvblJlc2V0UTogKCkgPT4gdGhpcy5yZXNldFEoKSxcbiAgICAgIG9uU2V0U3BlZWQ6IChzcCkgPT4gdGhpcy5zZXRTcGVlZChzcCksXG4gICAgICBvblNldEVwc2lsb246IChlcHMpID0+IHRoaXMuc2V0RXBzaWxvbihlcHMpLFxuICAgICAgb25TZXRHYW1tYTogKGcpID0+IHRoaXMuc2V0R2FtbWEoZyksXG4gICAgICBvblNlbGVjdFRvb2w6ICh0KSA9PiB0aGlzLnNldFRvb2wodCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMuc3luY0FsbCgpO1xuICAgICAgfSxcbiAgICAgIG9uVHV0b3JpYWxTdGFydFNpbTogKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMucnVubmluZykgdGhpcy50b2dnbGVQbGF5KCk7XG4gICAgICB9LFxuICAgICAgb25Nb2RhbFBhdXNlOiAocGF1c2VkKSA9PiB7XG4gICAgICAgIGlmIChwYXVzZWQpIHtcbiAgICAgICAgICB0aGlzLndhc1J1bm5pbmdCZWZvcmVNb2RhbCA9IHRoaXMucnVubmluZztcbiAgICAgICAgICB0aGlzLnJ1bm5pbmcgPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLnNjZW5lLnNldFJ1bm5pbmcoZmFsc2UpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGlmICh0aGlzLndhc1J1bm5pbmdCZWZvcmVNb2RhbCkge1xuICAgICAgICAgICAgdGhpcy5ydW5uaW5nID0gdHJ1ZTtcbiAgICAgICAgICAgIHRoaXMuc2NlbmUuc2V0UnVubmluZyh0cnVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy5pbml0KCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgLy8gTG9hZCBvZmZsaW5lIGZvbnRzICYgc2F2ZWQgcHJvZ3Jlc3NcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmVcbiAgICB9XG4gICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRQcm9ncmVzcz4oJ3Fib3RfcHJvZ3Jlc3NfdjEnLCBERUZBVUxUX1NBVkUpO1xuICAgIHNhdmVkLmNvbXBsZXRlZExldmVscy5mb3JFYWNoKChpKSA9PiB0aGlzLmNvbXBsZXRlZExldmVscy5hZGQoaSkpO1xuICAgIHNhdmVkLnNlZW5Db25jZXB0cy5mb3JFYWNoKChjKSA9PiB0aGlzLnNlZW5Db25jZXB0cy5hZGQoYykpO1xuICAgIHRoaXMudHV0b3JpYWxEb25lID0gQm9vbGVhbihzYXZlZC50dXRvcmlhbERvbmUpO1xuXG4gICAgdGhpcy5hdWRpby5wcmVsb2FkKCk7XG5cbiAgICB0aGlzLmdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwYjExMjAnLFxuICAgICAgc2NhbGU6IHtcbiAgICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICAgIH0sXG4gICAgICByZW5kZXI6IHtcbiAgICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICB9LFxuICAgICAgY2FsbGJhY2tzOiB7XG4gICAgICAgIHBvc3RCb290OiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQsXG4gICAgICB9LFxuICAgICAgc2NlbmU6IFt0aGlzLnNjZW5lXSxcbiAgICB9KTtcblxuICAgIC8vIFdlYkdMIGNvbnRleHQgbG9zcyBzYWZlZ3VhcmRcbiAgICB0aGlzLmdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMucnVubmluZyA9IGZhbHNlO1xuICAgICAgdGhpcy5zY2VuZS5zZXRSdW5uaW5nKGZhbHNlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2NlbmUuZXZlbnRzQnVzLm9uKCdzdGVwQ29tcGxldGVkJywgKHJlcykgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgLy8gSnVzdC1pbi10aW1lIGVkdWNhdGlvbmFsIHBvcC11cHNcbiAgICAgIGlmIChyZXMuZXZlbnQgPT09ICdnb2FsJyAmJiB0aGlzLmFnZW50LnRvdGFsRGVsaXZlcmllcyA9PT0gMSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0T25jZSgncXRhYmxlJyk7XG4gICAgICB9IGVsc2UgaWYgKHJlcy5yZXdhcmRIYWNrRGV0ZWN0ZWQpIHtcbiAgICAgICAgdGhpcy5odWQuc2hvd1RvYXN0KFxuICAgICAgICAgICdSZXdhcmQtSGFja2luZyBMb29wIGRldGVjdGVkISBRLUJvdCBpcyBmYXJtaW5nIGJyZWFkY3J1bWJzIGluc3RlYWQgb2YgZGVsaXZlcmluZy4gVHJ5IEVyYXNpbmcgYWRqYWNlbnQgK1Jld2FyZHMhJyxcbiAgICAgICAgICAnZGFuZ2VyJyxcbiAgICAgICAgICA2MDAwXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRPbmNlKCdyZXdhcmRfaGFja2luZycpO1xuICAgICAgfSBlbHNlIGlmIChyZXMuZXBpc29kZUVuZGVkICYmIHRoaXMuYWdlbnQuZXBpc29kZSA9PT0gNCkge1xuICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0T25jZSgnZXhwbG9yYXRpb24nKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2hlY2sgbGV2ZWwgbWFzdGVyeSBjb252ZXJnZW5jZVxuICAgICAgaWYgKHRoaXMuYWdlbnQubGV2ZWxNYXN0ZXJlZCAmJiAhdGhpcy5sZXZlbFdpblNob3duKSB7XG4gICAgICAgIHRoaXMubGV2ZWxXaW5TaG93biA9IHRydWU7XG4gICAgICAgIHRoaXMuY29tcGxldGVkTGV2ZWxzLmFkZCh0aGlzLmxldmVsSW5kZXgpO1xuICAgICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlMZXZlbENvbXBsZXRlKCk7XG4gICAgICAgIGNvbnN0IGhhc05leHQgPSB0aGlzLmxldmVsSW5kZXggPCBMRVZFTFMubGVuZ3RoIC0gMTtcbiAgICAgICAgdGhpcy5odWQuc2hvd0xldmVsQ29tcGxldGVNb2RhbChcbiAgICAgICAgICB0aGlzLmxldmVsSW5kZXgsXG4gICAgICAgICAgdGhpcy5hZ2VudC5nZXRBdmVyYWdlRGVsaXZlcnlTdGVwcygpLFxuICAgICAgICAgIGhhc05leHQsXG4gICAgICAgICAgKCkgPT4ge1xuICAgICAgICAgICAgaWYgKGhhc05leHQpIHRoaXMuc2VsZWN0TGV2ZWwodGhpcy5sZXZlbEluZGV4ICsgMSk7XG4gICAgICAgICAgICBlbHNlIHRoaXMuc2VsZWN0TGV2ZWwoMCk7XG4gICAgICAgICAgfVxuICAgICAgICApO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnN5bmNBbGwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2NlbmUuZXZlbnRzQnVzLm9uKCd0aWxlRWRpdGVkJywgKCkgPT4ge1xuICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmV4cG9zZVdpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuc3luY0FsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0UHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgc2F2ZVN0YXRlPFNhdmVkUHJvZ3Jlc3M+KCdxYm90X3Byb2dyZXNzX3YxJywge1xuICAgICAgY29tcGxldGVkTGV2ZWxzOiBBcnJheS5mcm9tKHRoaXMuY29tcGxldGVkTGV2ZWxzKSxcbiAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuZnJvbSh0aGlzLnNlZW5Db25jZXB0cyksXG4gICAgICB0dXRvcmlhbERvbmU6IHRoaXMudHV0b3JpYWxEb25lLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyQ29uY2VwdE9uY2UoaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNlZW5Db25jZXB0cy5oYXMoaWQpIHx8IHRoaXMuaHVkLmlzTW9kYWxPcGVuKCkpIHJldHVybjtcbiAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQoaWQpO1xuICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gICAgdGhpcy5odWQuc2hvd0NvbmNlcHRNb2RhbChpZCk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY2VuZS5zZXREZW1vTW9kZShmYWxzZSk7XG4gICAgdGhpcy5odWQuc2hvd0dhbWVwbGF5KCk7XG5cbiAgICAvLyBMb2FkIGZyZXNoIExldmVsIDEgc28gZGVtbyBRLXRhYmxlIGRvZXNuJ3Qgc3BvaWwgbGVhcm5pbmdcbiAgICB0aGlzLnNlbGVjdExldmVsKDAsIGZhbHNlKTtcblxuICAgIGlmICghdGhpcy50dXRvcmlhbERvbmUpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxEb25lID0gdHJ1ZTtcbiAgICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gICAgICB0aGlzLmh1ZC5zdGFydFR1dG9yaWFsKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucnVubmluZyA9IHRydWU7XG4gICAgICB0aGlzLnNjZW5lLnNldFJ1bm5pbmcodHJ1ZSk7XG4gICAgfVxuICAgIHRoaXMuc3luY0FsbCgpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdExldmVsKGluZGV4OiBudW1iZXIsIHBsYXlTZnggPSB0cnVlKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBpbmRleCkpO1xuICAgIHRoaXMubGV2ZWxJbmRleCA9IGNsYW1wZWQ7XG4gICAgdGhpcy5sZXZlbFdpblNob3duID0gZmFsc2U7XG4gICAgdGhpcy5ydW5uaW5nID0gZmFsc2U7XG4gICAgdGhpcy5zY2VuZS5zZXRSdW5uaW5nKGZhbHNlKTtcbiAgICB0aGlzLmFnZW50LmxvYWRMZXZlbChMRVZFTFNbY2xhbXBlZF0pO1xuICAgIHRoaXMuc2NlbmUucmVidWlsZEJvYXJkKCk7XG5cbiAgICBpZiAocGxheVNmeCkgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcblxuICAgIGNvbnN0IGludHJvQ29uY2VwdCA9IExFVkVMU1tjbGFtcGVkXS5pbnRyb0NvbmNlcHQ7XG4gICAgaWYgKGludHJvQ29uY2VwdCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnRyaWdnZXJDb25jZXB0T25jZShpbnRyb0NvbmNlcHQpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY0FsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVQbGF5KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMucnVubmluZyA9ICF0aGlzLnJ1bm5pbmc7XG4gICAgdGhpcy5zY2VuZS5zZXRSdW5uaW5nKHRoaXMucnVubmluZyk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBPbmNlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnJ1bm5pbmcgPSBmYWxzZTtcbiAgICB0aGlzLnNjZW5lLnNldFJ1bm5pbmcoZmFsc2UpO1xuICAgIHRoaXMuc2NlbmUucGVyZm9ybVNpbmdsZVN0ZXAoKTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRRKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMubGV2ZWxXaW5TaG93biA9IGZhbHNlO1xuICAgIHRoaXMuYWdlbnQucmVzZXRRVGFibGUoKTtcbiAgICB0aGlzLnNjZW5lLnJlYnVpbGRCb2FyZCgpO1xuICAgIHRoaXMuaHVkLnNob3dUb2FzdCgnUS1UYWJsZSBlcmFzZWQhIFEtQm90IHN0YXJ0cyBsZWFybmluZyB3aXRoIGEgZnJlc2ggYnJhaW4uJywgJ3dhcm4nLCAzMDAwKTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0U3BlZWQoc3A6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMuc3BlZWQgPSBzcDtcbiAgICB0aGlzLnNjZW5lLnNldFNwZWVkKHNwKTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0RXBzaWxvbihlcHM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYWdlbnQuZXBzaWxvbiA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIGVwcykpO1xuICAgIHRoaXMuc3luY0FsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRHYW1tYShnYW1tYTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hZ2VudC5nYW1tYSA9IE1hdGgubWF4KDAuMSwgTWF0aC5taW4oMC45OSwgZ2FtbWEpKTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0VG9vbCh0b29sOiBUb29sVHlwZSk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMuYWN0aXZlVG9vbCA9IHRvb2w7XG4gICAgdGhpcy5zY2VuZS5zZXRUb29sKHRvb2wpO1xuICAgIHRoaXMuc3luY0FsbCgpO1xuICB9XG5cbiAgcHVibGljIGdldFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuYWdlbnQuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIGxldmVsSW5kZXg6IHRoaXMubGV2ZWxJbmRleCxcbiAgICAgIGxldmVsTmFtZTogTEVWRUxTW3RoaXMubGV2ZWxJbmRleF0ubmFtZSxcbiAgICAgIGVwaXNvZGU6IHRoaXMuYWdlbnQuZXBpc29kZSxcbiAgICAgIGRlbGl2ZXJpZXM6IHRoaXMuYWdlbnQudG90YWxEZWxpdmVyaWVzLFxuICAgICAgYXZnU3RlcHM6IHRoaXMuYWdlbnQuZ2V0QXZlcmFnZURlbGl2ZXJ5U3RlcHMoKSxcbiAgICAgIG1hc3RlcnlDb3VudDogdGhpcy5hZ2VudC5nZXRNYXN0ZXJ5Q291bnQoKSxcbiAgICAgIHJlcXVpcmVkTWFzdGVyeTogTEVWRUxTW3RoaXMubGV2ZWxJbmRleF0ucmVxdWlyZWRTdHJlYWssXG4gICAgICBydW5uaW5nOiB0aGlzLnJ1bm5pbmcsXG4gICAgICBzcGVlZDogdGhpcy5zcGVlZCxcbiAgICAgIGVwc2lsb246IHRoaXMuYWdlbnQuZXBzaWxvbixcbiAgICAgIGdhbW1hOiB0aGlzLmFnZW50LmdhbW1hLFxuICAgICAgYWN0aXZlVG9vbDogdGhpcy5hY3RpdmVUb29sLFxuICAgICAgYnJlYWRjcnVtYnNMZWZ0OiB0aGlzLmFnZW50LmJyZWFkY3J1bWJzTGVmdCxcbiAgICAgIGNhdXRpb25zTGVmdDogdGhpcy5hZ2VudC5jYXV0aW9uc0xlZnQsXG4gICAgICBwbGF5ZXI6IHsgcm93OiB0aGlzLmFnZW50LmJvdFJvdywgY29sOiB0aGlzLmFnZW50LmJvdENvbCB9LFxuICAgICAgdW5sb2NrZWRMZXZlbHM6IExFVkVMUy5sZW5ndGgsXG4gICAgICBjb21wbGV0ZWRMZXZlbHM6IEFycmF5LmZyb20odGhpcy5jb21wbGV0ZWRMZXZlbHMpLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHN5bmNBbGwoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuZ2V0U3RhdGVTbmFwc2hvdCgpO1xuICAgIHRoaXMuaHVkLnN5bmMoc25hcCwgdGhpcy5hdWRpby5pc011dGVkKCkpO1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSBzbmFwO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZXhwb3NlV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgc3RhdGU6IHRoaXMuZ2V0U3RhdGVTbmFwc2hvdCgpLFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogMTUpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuc2NlbmUuYWR2YW5jZVNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc3luY0FsbCgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucnVubmluZyA9IGZhbHNlO1xuICAgICAgICB0aGlzLnNjZW5lLnNldFJ1bm5pbmcoZmFsc2UpO1xuICAgICAgICB0aGlzLnN5bmNBbGwoKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5ydW5uaW5nID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5zY2VuZS5zZXRSdW5uaW5nKHRydWUpO1xuICAgICAgICB0aGlzLnN5bmNBbGwoKTtcbiAgICAgIH0sXG4gICAgICBzdGFydExldmVsOiAoaW5kZXg6IG51bWJlcikgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIHRoaXMuc2VsZWN0TGV2ZWwoaW5kZXgsIGZhbHNlKTtcbiAgICAgIH0sXG4gICAgICBzZXRQYXJhbXM6ICh7IGVwc2lsb24sIGdhbW1hLCBzcGVlZCB9KSA9PiB7XG4gICAgICAgIGlmIChlcHNpbG9uICE9PSB1bmRlZmluZWQpIHRoaXMuc2V0RXBzaWxvbihlcHNpbG9uKTtcbiAgICAgICAgaWYgKGdhbW1hICE9PSB1bmRlZmluZWQpIHRoaXMuc2V0R2FtbWEoZ2FtbWEpO1xuICAgICAgICBpZiAoc3BlZWQgIT09IHVuZGVmaW5lZCkgdGhpcy5zZXRTcGVlZChzcGVlZCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cblxubmV3IFFCb3REZWxpdmVyeUxhYigpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCB7IExldmVsRGVmIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBMRVZFTFM6IExldmVsRGVmW10gPSBbXG4gIHtcbiAgICBpZDogMSxcbiAgICBuYW1lOiAnRmlyc3QgRGVsaXZlcnknLFxuICAgIHN1YnRpdGxlOiAnTGVhcm4gdGhlIGdsb3dpbmcgUS1oZWF0bWFwIGFuZCBndWlkZSBRLUJvdCBhcm91bmQgYSBiYXR0ZXJ5IHNwaWxsLicsXG4gICAgb2JqZWN0aXZlVGV4dDogJ1RyYWluIFEtQm90IHRvIG1ha2UgNSBlZmZpY2llbnQgZGVsaXZlcmllcyAoXHUyMjY0IDExIHN0ZXBzIGVhY2gpLicsXG4gICAgcm93czogNSxcbiAgICBjb2xzOiA3LFxuICAgIGxheW91dDogW1xuICAgICAgJy4uLi4uLi4nLFxuICAgICAgJy5TLiMuLi4nLFxuICAgICAgJy4uLiMuWC4nLFxuICAgICAgJy4uLi4uRy4nLFxuICAgICAgJy4uLi4uLi4nLFxuICAgIF0sXG4gICAgYnJlYWRjcnVtYkJ1ZGdldDogMyxcbiAgICBjYXV0aW9uQnVkZ2V0OiAzLFxuICAgIHRhcmdldFN0ZXBzOiAxMSxcbiAgICByZXF1aXJlZFN0cmVhazogNSxcbiAgICBkZWZhdWx0RXBzaWxvbjogMC4zNSxcbiAgICBkZWZhdWx0R2FtbWE6IDAuOTAsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBuYW1lOiAnUmV3YXJkLUhhY2tpbmcgVHJhcCcsXG4gICAgc3VidGl0bGU6ICdUb28gbWFueSBnbG93aW5nIGJyZWFkY3J1bWJzIGNhbiB0cmljayBRLUJvdCBpbnRvIGZhcm1pbmcgcG9pbnRzIGluc3RlYWQgb2YgZGVsaXZlcmluZyEnLFxuICAgIG9iamVjdGl2ZVRleHQ6ICdTcG90ICYgZml4IHRoZSByZXdhcmQtaGFja2luZyBsb29wISBSZWFjaCA1IGVmZmljaWVudCBkZWxpdmVyaWVzIChcdTIyNjQgMTMgc3RlcHMpLicsXG4gICAgcm93czogNixcbiAgICBjb2xzOiA4LFxuICAgIGxheW91dDogW1xuICAgICAgJy5CQi4uLi4uJyxcbiAgICAgICcuUy4jLlguLicsXG4gICAgICAnLi4uIy4uLi4nLFxuICAgICAgJy4uLiMuWC4uJyxcbiAgICAgICcuLi4uLi5HLicsXG4gICAgICAnLi4uLi4uLi4nLFxuICAgIF0sXG4gICAgYnJlYWRjcnVtYkJ1ZGdldDogMyxcbiAgICBjYXV0aW9uQnVkZ2V0OiA0LFxuICAgIHRhcmdldFN0ZXBzOiAxMyxcbiAgICByZXF1aXJlZFN0cmVhazogNSxcbiAgICBkZWZhdWx0RXBzaWxvbjogMC4zMCxcbiAgICBkZWZhdWx0R2FtbWE6IDAuOTIsXG4gICAgaW50cm9Db25jZXB0OiAncmV3YXJkX2hhY2tpbmcnLFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgbmFtZTogJ0ZvcmtsaWZ0IEFsbGV5JyxcbiAgICBzdWJ0aXRsZTogJ0EgcHJlZGljdGFibGUgbW92aW5nIGZvcmtsaWZ0IHBhdHJvbHMgdGhlIGNlbnRlciBsYW5lISBTaGFwZSBzYWZlIHJvdXRlcyBhcm91bmQgaXQuJyxcbiAgICBvYmplY3RpdmVUZXh0OiAnQXZvaWQgdGhlIHBhdHJvbGxpbmcgZm9ya2xpZnQgJiBzcGlsbHMhIFJlYWNoIDUgZGVsaXZlcmllcyAoXHUyMjY0IDE1IHN0ZXBzKS4nLFxuICAgIHJvd3M6IDYsXG4gICAgY29sczogOSxcbiAgICBsYXlvdXQ6IFtcbiAgICAgICcuLi4uLi4uLi4nLFxuICAgICAgJy5TLi4jLi4uLicsXG4gICAgICAnLi4uLiMuLlguJyxcbiAgICAgICcuLi4uIy4uLi4nLFxuICAgICAgJy4uWC4uLi5HLicsXG4gICAgICAnLi4uLi4uLi4uJyxcbiAgICBdLFxuICAgIGZvcmtsaWZ0OiB7XG4gICAgICBwYXRoOiBbXG4gICAgICAgIHsgcm93OiAxLCBjb2w6IDUgfSxcbiAgICAgICAgeyByb3c6IDIsIGNvbDogNSB9LFxuICAgICAgICB7IHJvdzogMywgY29sOiA1IH0sXG4gICAgICAgIHsgcm93OiA0LCBjb2w6IDUgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgICBicmVhZGNydW1iQnVkZ2V0OiAzLFxuICAgIGNhdXRpb25CdWRnZXQ6IDQsXG4gICAgdGFyZ2V0U3RlcHM6IDE1LFxuICAgIHJlcXVpcmVkU3RyZWFrOiA1LFxuICAgIGRlZmF1bHRFcHNpbG9uOiAwLjMwLFxuICAgIGRlZmF1bHRHYW1tYTogMC45MixcbiAgICBpbnRyb0NvbmNlcHQ6ICdkeW5hbWljX29ic3RhY2xlcycsXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICBuYW1lOiAnTWFzdGVyIFdhcmVob3VzZScsXG4gICAgc3VidGl0bGU6ICdDb21iaW5lIHNtYXJ0IGN1cmlvc2l0eSwgZnV0dXJlIHBsYW5uaW5nLCBhbmQgY2xlYW4gcmV3YXJkIHNoYXBpbmcgaW4gdGhlIGZ1bGwgaHViIScsXG4gICAgb2JqZWN0aXZlVGV4dDogJ01hc3RlciB0aGUgZnVsbCB3YXJlaG91c2U6IDUgZWZmaWNpZW50IGRlbGl2ZXJpZXMgKFx1MjI2NCAxOCBzdGVwcykuJyxcbiAgICByb3dzOiA3LFxuICAgIGNvbHM6IDEwLFxuICAgIGxheW91dDogW1xuICAgICAgJy5CQi4uLi4uLi4nLFxuICAgICAgJy5TLiMuLi4jLi4nLFxuICAgICAgJy4uLiMuWC4jLi4nLFxuICAgICAgJy4uLi4uLi4jLi4nLFxuICAgICAgJy4uWC4uLi4uLi4nLFxuICAgICAgJy4uLi4jLi4uRy4nLFxuICAgICAgJy4uLi4jLi4uLi4nLFxuICAgIF0sXG4gICAgZm9ya2xpZnQ6IHtcbiAgICAgIHBhdGg6IFtcbiAgICAgICAgeyByb3c6IDEsIGNvbDogNiB9LFxuICAgICAgICB7IHJvdzogMiwgY29sOiA2IH0sXG4gICAgICAgIHsgcm93OiAzLCBjb2w6IDYgfSxcbiAgICAgICAgeyByb3c6IDQsIGNvbDogNiB9LFxuICAgICAgICB7IHJvdzogNSwgY29sOiA2IH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgYnJlYWRjcnVtYkJ1ZGdldDogNCxcbiAgICBjYXV0aW9uQnVkZ2V0OiA1LFxuICAgIHRhcmdldFN0ZXBzOiAxOCxcbiAgICByZXF1aXJlZFN0cmVhazogNSxcbiAgICBkZWZhdWx0RXBzaWxvbjogMC4zMCxcbiAgICBkZWZhdWx0R2FtbWE6IDAuOTMsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7XG4gIEFjdGlvbixcbiAgRXBpc29kZVJlY29yZCxcbiAgRm9ya2xpZnRSdW50aW1lLFxuICBHcmlkUG9zLFxuICBMZXZlbERlZixcbiAgU2hhcGluZ1R5cGUsXG4gIFN0ZXBSZXN1bHQsXG4gIFRpbGVUeXBlLFxuICBUb29sVHlwZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERSID0gWy0xLCAwLCAxLCAwXTsgLy8gVVAsIFJJR0hULCBET1dOLCBMRUZUXG5jb25zdCBEQyA9IFswLCAxLCAwLCAtMV07XG5cbmV4cG9ydCBjbGFzcyBRQWdlbnQge1xuICBwdWJsaWMgbGV2ZWwhOiBMZXZlbERlZjtcbiAgcHVibGljIHJvd3MgPSAwO1xuICBwdWJsaWMgY29scyA9IDA7XG4gIHB1YmxpYyB0aWxlczogVGlsZVR5cGVbXVtdID0gW107XG4gIHB1YmxpYyBzaGFwaW5nOiBTaGFwaW5nVHlwZVtdW10gPSBbXTtcbiAgcHVibGljIHN0YXJ0UG9zOiBHcmlkUG9zID0geyByb3c6IDAsIGNvbDogMCB9O1xuICBwdWJsaWMgZ29hbFBvczogR3JpZFBvcyA9IHsgcm93OiAwLCBjb2w6IDAgfTtcblxuICBwdWJsaWMgcVRhYmxlOiBGbG9hdDMyQXJyYXkgPSBuZXcgRmxvYXQzMkFycmF5KDApO1xuICBwdWJsaWMgdmlzaXRlZDogVWludDhBcnJheSA9IG5ldyBVaW50OEFycmF5KDApO1xuXG4gIHB1YmxpYyBhbHBoYSA9IDAuMjg7XG4gIHB1YmxpYyBlcHNpbG9uID0gMC4zNTtcbiAgcHVibGljIGdhbW1hID0gMC45MDtcblxuICBwdWJsaWMgYm90Um93ID0gMDtcbiAgcHVibGljIGJvdENvbCA9IDA7XG4gIHB1YmxpYyBib3RGYWNpbmc6IEFjdGlvbiA9IDE7IC8vIFJJR0hUXG4gIHB1YmxpYyBmb3JrbGlmdDogRm9ya2xpZnRSdW50aW1lIHwgbnVsbCA9IG51bGw7XG5cbiAgcHVibGljIGVwaXNvZGUgPSAwO1xuICBwdWJsaWMgc3RlcEluRXBpc29kZSA9IDA7XG4gIHB1YmxpYyBlcGlzb2RlUmV3YXJkID0gMDtcbiAgcHVibGljIHRvdGFsRGVsaXZlcmllcyA9IDA7XG4gIHB1YmxpYyBzY29yZSA9IDA7XG4gIHB1YmxpYyByZWNlbnRFcGlzb2RlczogRXBpc29kZVJlY29yZFtdID0gW107XG4gIHB1YmxpYyBicmVhZGNydW1iSGl0c1RoaXNFcCA9IDA7XG4gIHB1YmxpYyBsZXZlbE1hc3RlcmVkID0gZmFsc2U7XG5cbiAgcHVibGljIGJyZWFkY3J1bWJzTGVmdCA9IDA7XG4gIHB1YmxpYyBjYXV0aW9uc0xlZnQgPSAwO1xuICBwcml2YXRlIG1heFN0ZXBzID0gNTA7XG5cbiAgY29uc3RydWN0b3IobGV2ZWw6IExldmVsRGVmKSB7XG4gICAgdGhpcy5sb2FkTGV2ZWwobGV2ZWwpO1xuICB9XG5cbiAgcHVibGljIGxvYWRMZXZlbChsZXZlbDogTGV2ZWxEZWYpOiB2b2lkIHtcbiAgICB0aGlzLmxldmVsID0gbGV2ZWw7XG4gICAgdGhpcy5yb3dzID0gbGV2ZWwucm93cztcbiAgICB0aGlzLmNvbHMgPSBsZXZlbC5jb2xzO1xuICAgIHRoaXMuZXBzaWxvbiA9IGxldmVsLmRlZmF1bHRFcHNpbG9uO1xuICAgIHRoaXMuZ2FtbWEgPSBsZXZlbC5kZWZhdWx0R2FtbWE7XG4gICAgdGhpcy5icmVhZGNydW1ic0xlZnQgPSBsZXZlbC5icmVhZGNydW1iQnVkZ2V0O1xuICAgIHRoaXMuY2F1dGlvbnNMZWZ0ID0gbGV2ZWwuY2F1dGlvbkJ1ZGdldDtcbiAgICB0aGlzLm1heFN0ZXBzID0gTWF0aC5tYXgoNDAsIHRoaXMucm93cyAqIHRoaXMuY29scyAqIDIpO1xuXG4gICAgdGhpcy50aWxlcyA9IFtdO1xuICAgIHRoaXMuc2hhcGluZyA9IFtdO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgdGhpcy5yb3dzOyByKyspIHtcbiAgICAgIGNvbnN0IHJvd1RpbGVzOiBUaWxlVHlwZVtdID0gW107XG4gICAgICBjb25zdCByb3dTaGFwZTogU2hhcGluZ1R5cGVbXSA9IFtdO1xuICAgICAgY29uc3QgbGluZSA9IGxldmVsLmxheW91dFtyXSB8fCAnJztcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgdGhpcy5jb2xzOyBjKyspIHtcbiAgICAgICAgY29uc3QgY2ggPSBsaW5lW2NdIHx8ICcuJztcbiAgICAgICAgaWYgKGNoID09PSAnIycpIHtcbiAgICAgICAgICByb3dUaWxlcy5wdXNoKCd3YWxsJyk7XG4gICAgICAgICAgcm93U2hhcGUucHVzaCgnbm9uZScpO1xuICAgICAgICB9IGVsc2UgaWYgKGNoID09PSAnUycpIHtcbiAgICAgICAgICByb3dUaWxlcy5wdXNoKCdzdGFydCcpO1xuICAgICAgICAgIHJvd1NoYXBlLnB1c2goJ25vbmUnKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0UG9zID0geyByb3c6IHIsIGNvbDogYyB9O1xuICAgICAgICB9IGVsc2UgaWYgKGNoID09PSAnRycpIHtcbiAgICAgICAgICByb3dUaWxlcy5wdXNoKCdnb2FsJyk7XG4gICAgICAgICAgcm93U2hhcGUucHVzaCgnbm9uZScpO1xuICAgICAgICAgIHRoaXMuZ29hbFBvcyA9IHsgcm93OiByLCBjb2w6IGMgfTtcbiAgICAgICAgfSBlbHNlIGlmIChjaCA9PT0gJ1gnKSB7XG4gICAgICAgICAgcm93VGlsZXMucHVzaCgnaGF6YXJkJyk7XG4gICAgICAgICAgcm93U2hhcGUucHVzaCgnbm9uZScpO1xuICAgICAgICB9IGVsc2UgaWYgKGNoID09PSAnQicpIHtcbiAgICAgICAgICByb3dUaWxlcy5wdXNoKCdlbXB0eScpO1xuICAgICAgICAgIHJvd1NoYXBlLnB1c2goJ2JyZWFkY3J1bWInKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByb3dUaWxlcy5wdXNoKCdlbXB0eScpO1xuICAgICAgICAgIHJvd1NoYXBlLnB1c2goJ25vbmUnKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy50aWxlcy5wdXNoKHJvd1RpbGVzKTtcbiAgICAgIHRoaXMuc2hhcGluZy5wdXNoKHJvd1NoYXBlKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlc2V0UVRhYmxlKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzZXRRVGFibGUoKTogdm9pZCB7XG4gICAgdGhpcy5xVGFibGUgPSBuZXcgRmxvYXQzMkFycmF5KHRoaXMucm93cyAqIHRoaXMuY29scyAqIDQpO1xuICAgIHRoaXMudmlzaXRlZCA9IG5ldyBVaW50OEFycmF5KHRoaXMucm93cyAqIHRoaXMuY29scyk7XG4gICAgdGhpcy5lcGlzb2RlID0gMDtcbiAgICB0aGlzLnRvdGFsRGVsaXZlcmllcyA9IDA7XG4gICAgdGhpcy5yZWNlbnRFcGlzb2RlcyA9IFtdO1xuICAgIHRoaXMubGV2ZWxNYXN0ZXJlZCA9IGZhbHNlO1xuICAgIHRoaXMucmVzZXRFcGlzb2RlKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzZXRFcGlzb2RlKCk6IHZvaWQge1xuICAgIHRoaXMuYm90Um93ID0gdGhpcy5zdGFydFBvcy5yb3c7XG4gICAgdGhpcy5ib3RDb2wgPSB0aGlzLnN0YXJ0UG9zLmNvbDtcbiAgICB0aGlzLmJvdEZhY2luZyA9IDE7XG4gICAgdGhpcy5zdGVwSW5FcGlzb2RlID0gMDtcbiAgICB0aGlzLmVwaXNvZGVSZXdhcmQgPSAwO1xuICAgIHRoaXMuYnJlYWRjcnVtYkhpdHNUaGlzRXAgPSAwO1xuXG4gICAgaWYgKHRoaXMubGV2ZWwuZm9ya2xpZnQgJiYgdGhpcy5sZXZlbC5mb3JrbGlmdC5wYXRoLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGZpcnN0ID0gdGhpcy5sZXZlbC5mb3JrbGlmdC5wYXRoWzBdO1xuICAgICAgdGhpcy5mb3JrbGlmdCA9IHtcbiAgICAgICAgcGF0aDogdGhpcy5sZXZlbC5mb3JrbGlmdC5wYXRoLFxuICAgICAgICBpbmRleDogMCxcbiAgICAgICAgZGlyOiAxLFxuICAgICAgICByb3c6IGZpcnN0LnJvdyxcbiAgICAgICAgY29sOiBmaXJzdC5jb2wsXG4gICAgICAgIHByZXZSb3c6IGZpcnN0LnJvdyxcbiAgICAgICAgcHJldkNvbDogZmlyc3QuY29sLFxuICAgICAgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5mb3JrbGlmdCA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHFJbmRleChyOiBudW1iZXIsIGM6IG51bWJlciwgYTogQWN0aW9uKTogbnVtYmVyIHtcbiAgICByZXR1cm4gKHIgKiB0aGlzLmNvbHMgKyBjKSAqIDQgKyBhO1xuICB9XG5cbiAgcHVibGljIGdldFEocjogbnVtYmVyLCBjOiBudW1iZXIsIGE6IEFjdGlvbik6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMucVRhYmxlW3RoaXMucUluZGV4KHIsIGMsIGEpXTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRNYXhRKHI6IG51bWJlciwgYzogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBiYXNlID0gKHIgKiB0aGlzLmNvbHMgKyBjKSAqIDQ7XG4gICAgbGV0IG0gPSB0aGlzLnFUYWJsZVtiYXNlXTtcbiAgICBmb3IgKGxldCBhID0gMTsgYSA8IDQ7IGErKykge1xuICAgICAgaWYgKHRoaXMucVRhYmxlW2Jhc2UgKyBhXSA+IG0pIG0gPSB0aGlzLnFUYWJsZVtiYXNlICsgYV07XG4gICAgfVxuICAgIHJldHVybiBtO1xuICB9XG5cbiAgcHVibGljIGdldEJlc3RBY3Rpb24ocjogbnVtYmVyLCBjOiBudW1iZXIpOiBBY3Rpb24ge1xuICAgIGNvbnN0IGJhc2UgPSAociAqIHRoaXMuY29scyArIGMpICogNDtcbiAgICBsZXQgYmVzdFZhbCA9IC1JbmZpbml0eTtcbiAgICBjb25zdCB0aWVzOiBBY3Rpb25bXSA9IFtdO1xuICAgIGZvciAobGV0IGEgPSAwOyBhIDwgNDsgYSsrKSB7XG4gICAgICBjb25zdCB2YWwgPSB0aGlzLnFUYWJsZVtiYXNlICsgYV07XG4gICAgICBpZiAodmFsID4gYmVzdFZhbCArIDFlLTYpIHtcbiAgICAgICAgYmVzdFZhbCA9IHZhbDtcbiAgICAgICAgdGllcy5sZW5ndGggPSAwO1xuICAgICAgICB0aWVzLnB1c2goYSBhcyBBY3Rpb24pO1xuICAgICAgfSBlbHNlIGlmIChNYXRoLmFicyh2YWwgLSBiZXN0VmFsKSA8PSAxZS02KSB7XG4gICAgICAgIHRpZXMucHVzaChhIGFzIEFjdGlvbik7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiB0aWVzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHRpZXMubGVuZ3RoKV07XG4gIH1cblxuICBwdWJsaWMgaGFzVmlzaXRlZChyOiBudW1iZXIsIGM6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLnZpc2l0ZWRbciAqIHRoaXMuY29scyArIGNdID09PSAxO1xuICB9XG5cbiAgcHVibGljIGNhbkVkaXRUaWxlKHI6IG51bWJlciwgYzogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKHIgPCAwIHx8IHIgPj0gdGhpcy5yb3dzIHx8IGMgPCAwIHx8IGMgPj0gdGhpcy5jb2xzKSByZXR1cm4gZmFsc2U7XG4gICAgcmV0dXJuIHRoaXMudGlsZXNbcl1bY10gPT09ICdlbXB0eSc7XG4gIH1cblxuICBwdWJsaWMgYXBwbHlUb29sKHI6IG51bWJlciwgYzogbnVtYmVyLCB0b29sOiBUb29sVHlwZSk6IHsgY2hhbmdlZDogYm9vbGVhbjsgcGxhY2VkOiBTaGFwaW5nVHlwZSB9IHtcbiAgICBpZiAoIXRoaXMuY2FuRWRpdFRpbGUociwgYykpIHJldHVybiB7IGNoYW5nZWQ6IGZhbHNlLCBwbGFjZWQ6ICdub25lJyB9O1xuICAgIGNvbnN0IGN1cnJlbnQgPSB0aGlzLnNoYXBpbmdbcl1bY107XG5cbiAgICBpZiAodG9vbCA9PT0gJ2VyYXNlJykge1xuICAgICAgaWYgKGN1cnJlbnQgPT09ICdub25lJykgcmV0dXJuIHsgY2hhbmdlZDogZmFsc2UsIHBsYWNlZDogJ25vbmUnIH07XG4gICAgICBpZiAoY3VycmVudCA9PT0gJ2JyZWFkY3J1bWInKSB0aGlzLmJyZWFkY3J1bWJzTGVmdCsrO1xuICAgICAgaWYgKGN1cnJlbnQgPT09ICdjYXV0aW9uJykgdGhpcy5jYXV0aW9uc0xlZnQrKztcbiAgICAgIHRoaXMuc2hhcGluZ1tyXVtjXSA9ICdub25lJztcbiAgICAgIHJldHVybiB7IGNoYW5nZWQ6IHRydWUsIHBsYWNlZDogJ25vbmUnIH07XG4gICAgfVxuXG4gICAgLy8gQ2xpY2tpbmcgYW4gZXhpc3RpbmcgdGlsZSBvZiB0aGUgc2FtZSB0eXBlIHRvZ2dsZXMgaXQgb2ZmXG4gICAgaWYgKGN1cnJlbnQgPT09IHRvb2wpIHtcbiAgICAgIGlmIChjdXJyZW50ID09PSAnYnJlYWRjcnVtYicpIHRoaXMuYnJlYWRjcnVtYnNMZWZ0Kys7XG4gICAgICBpZiAoY3VycmVudCA9PT0gJ2NhdXRpb24nKSB0aGlzLmNhdXRpb25zTGVmdCsrO1xuICAgICAgdGhpcy5zaGFwaW5nW3JdW2NdID0gJ25vbmUnO1xuICAgICAgcmV0dXJuIHsgY2hhbmdlZDogdHJ1ZSwgcGxhY2VkOiAnbm9uZScgfTtcbiAgICB9XG5cbiAgICBpZiAodG9vbCA9PT0gJ2JyZWFkY3J1bWInKSB7XG4gICAgICBpZiAodGhpcy5icmVhZGNydW1ic0xlZnQgPD0gMCkgcmV0dXJuIHsgY2hhbmdlZDogZmFsc2UsIHBsYWNlZDogY3VycmVudCB9O1xuICAgICAgaWYgKGN1cnJlbnQgPT09ICdjYXV0aW9uJykgdGhpcy5jYXV0aW9uc0xlZnQrKztcbiAgICAgIHRoaXMuc2hhcGluZ1tyXVtjXSA9ICdicmVhZGNydW1iJztcbiAgICAgIHRoaXMuYnJlYWRjcnVtYnNMZWZ0LS07XG4gICAgICByZXR1cm4geyBjaGFuZ2VkOiB0cnVlLCBwbGFjZWQ6ICdicmVhZGNydW1iJyB9O1xuICAgIH1cblxuICAgIGlmICh0b29sID09PSAnY2F1dGlvbicpIHtcbiAgICAgIGlmICh0aGlzLmNhdXRpb25zTGVmdCA8PSAwKSByZXR1cm4geyBjaGFuZ2VkOiBmYWxzZSwgcGxhY2VkOiBjdXJyZW50IH07XG4gICAgICBpZiAoY3VycmVudCA9PT0gJ2JyZWFkY3J1bWInKSB0aGlzLmJyZWFkY3J1bWJzTGVmdCsrO1xuICAgICAgdGhpcy5zaGFwaW5nW3JdW2NdID0gJ2NhdXRpb24nO1xuICAgICAgdGhpcy5jYXV0aW9uc0xlZnQtLTtcbiAgICAgIHJldHVybiB7IGNoYW5nZWQ6IHRydWUsIHBsYWNlZDogJ2NhdXRpb24nIH07XG4gICAgfVxuXG4gICAgcmV0dXJuIHsgY2hhbmdlZDogZmFsc2UsIHBsYWNlZDogY3VycmVudCB9O1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlRm9ya2xpZnQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmZvcmtsaWZ0IHx8IHRoaXMuZm9ya2xpZnQucGF0aC5sZW5ndGggPD0gMSkgcmV0dXJuO1xuICAgIGNvbnN0IGZsID0gdGhpcy5mb3JrbGlmdDtcbiAgICBmbC5wcmV2Um93ID0gZmwucm93O1xuICAgIGZsLnByZXZDb2wgPSBmbC5jb2w7XG4gICAgbGV0IG5leHRJZHggPSBmbC5pbmRleCArIGZsLmRpcjtcbiAgICBpZiAobmV4dElkeCA+PSBmbC5wYXRoLmxlbmd0aCkge1xuICAgICAgZmwuZGlyID0gLTE7XG4gICAgICBuZXh0SWR4ID0gZmwucGF0aC5sZW5ndGggLSAyO1xuICAgIH0gZWxzZSBpZiAobmV4dElkeCA8IDApIHtcbiAgICAgIGZsLmRpciA9IDE7XG4gICAgICBuZXh0SWR4ID0gMTtcbiAgICB9XG4gICAgZmwuaW5kZXggPSBuZXh0SWR4O1xuICAgIGZsLnJvdyA9IGZsLnBhdGhbbmV4dElkeF0ucm93O1xuICAgIGZsLmNvbCA9IGZsLnBhdGhbbmV4dElkeF0uY29sO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoKTogU3RlcFJlc3VsdCB7XG4gICAgY29uc3QgcHJldlJvdyA9IHRoaXMuYm90Um93O1xuICAgIGNvbnN0IHByZXZDb2wgPSB0aGlzLmJvdENvbDtcbiAgICB0aGlzLnZpc2l0ZWRbcHJldlJvdyAqIHRoaXMuY29scyArIHByZXZDb2xdID0gMTtcblxuICAgIC8vIEVwc2lsb24tZ3JlZWR5IGFjdGlvbiBzZWxlY3Rpb25cbiAgICBsZXQgYWN0aW9uOiBBY3Rpb247XG4gICAgbGV0IHdhc0V4cGxvcmluZyA9IGZhbHNlO1xuICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgdGhpcy5lcHNpbG9uKSB7XG4gICAgICBhY3Rpb24gPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiA0KSBhcyBBY3Rpb247XG4gICAgICB3YXNFeHBsb3JpbmcgPSB0cnVlO1xuICAgIH0gZWxzZSB7XG4gICAgICBhY3Rpb24gPSB0aGlzLmdldEJlc3RBY3Rpb24ocHJldlJvdywgcHJldkNvbCk7XG4gICAgfVxuXG4gICAgdGhpcy5ib3RGYWNpbmcgPSBhY3Rpb247XG4gICAgdGhpcy5zdGVwSW5FcGlzb2RlKys7XG5cbiAgICAvLyBBZHZhbmNlIG1vdmluZyBmb3JrbGlmdFxuICAgIHRoaXMuYWR2YW5jZUZvcmtsaWZ0KCk7XG5cbiAgICBsZXQgbmV4dFJvdyA9IHByZXZSb3cgKyBEUlthY3Rpb25dO1xuICAgIGxldCBuZXh0Q29sID0gcHJldkNvbCArIERDW2FjdGlvbl07XG5cbiAgICBsZXQgcmV3YXJkID0gLTAuMjU7XG4gICAgbGV0IGV2ZW50OiBTdGVwUmVzdWx0WydldmVudCddID0gJ21vdmUnO1xuICAgIGxldCB0ZXJtaW5hbCA9IGZhbHNlO1xuICAgIGxldCByZXdhcmRIYWNrRGV0ZWN0ZWQgPSBmYWxzZTtcblxuICAgIC8vIENoZWNrIGJvdW5kcyBvciB3YWxsXG4gICAgaWYgKFxuICAgICAgbmV4dFJvdyA8IDAgfHxcbiAgICAgIG5leHRSb3cgPj0gdGhpcy5yb3dzIHx8XG4gICAgICBuZXh0Q29sIDwgMCB8fFxuICAgICAgbmV4dENvbCA+PSB0aGlzLmNvbHMgfHxcbiAgICAgIHRoaXMudGlsZXNbbmV4dFJvd11bbmV4dENvbF0gPT09ICd3YWxsJ1xuICAgICkge1xuICAgICAgbmV4dFJvdyA9IHByZXZSb3c7XG4gICAgICBuZXh0Q29sID0gcHJldkNvbDtcbiAgICAgIHJld2FyZCA9IC0xLjA7XG4gICAgICBldmVudCA9ICd3YWxsJztcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gQ2hlY2sgZm9ya2xpZnQgY29sbGlzaW9uIChzYW1lIHRpbGUgb3IgaGVhZC1vbiBzd2FwKVxuICAgICAgY29uc3QgaGl0Rm9ya2xpZnQgPVxuICAgICAgICB0aGlzLmZvcmtsaWZ0ICE9PSBudWxsICYmXG4gICAgICAgICgobmV4dFJvdyA9PT0gdGhpcy5mb3JrbGlmdC5yb3cgJiYgbmV4dENvbCA9PT0gdGhpcy5mb3JrbGlmdC5jb2wpIHx8XG4gICAgICAgICAgKG5leHRSb3cgPT09IHRoaXMuZm9ya2xpZnQucHJldlJvdyAmJlxuICAgICAgICAgICAgbmV4dENvbCA9PT0gdGhpcy5mb3JrbGlmdC5wcmV2Q29sICYmXG4gICAgICAgICAgICBwcmV2Um93ID09PSB0aGlzLmZvcmtsaWZ0LnJvdyAmJlxuICAgICAgICAgICAgcHJldkNvbCA9PT0gdGhpcy5mb3JrbGlmdC5jb2wpKTtcblxuICAgICAgaWYgKGhpdEZvcmtsaWZ0KSB7XG4gICAgICAgIHJld2FyZCA9IC0xNS4wO1xuICAgICAgICBldmVudCA9ICdmb3JrbGlmdCc7XG4gICAgICAgIHRlcm1pbmFsID0gdHJ1ZTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHRpbGUgPSB0aGlzLnRpbGVzW25leHRSb3ddW25leHRDb2xdO1xuICAgICAgICBpZiAodGlsZSA9PT0gJ2dvYWwnKSB7XG4gICAgICAgICAgcmV3YXJkID0gMzAuMDtcbiAgICAgICAgICBldmVudCA9ICdnb2FsJztcbiAgICAgICAgICB0ZXJtaW5hbCA9IHRydWU7XG4gICAgICAgIH0gZWxzZSBpZiAodGlsZSA9PT0gJ2hhemFyZCcpIHtcbiAgICAgICAgICByZXdhcmQgPSAtMTUuMDtcbiAgICAgICAgICBldmVudCA9ICdoYXphcmQnO1xuICAgICAgICAgIHRlcm1pbmFsID0gdHJ1ZTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjb25zdCBzaGFwZSA9IHRoaXMuc2hhcGluZ1tuZXh0Um93XVtuZXh0Q29sXTtcbiAgICAgICAgICBpZiAoc2hhcGUgPT09ICdicmVhZGNydW1iJykge1xuICAgICAgICAgICAgcmV3YXJkID0gMi41O1xuICAgICAgICAgICAgZXZlbnQgPSAnYnJlYWRjcnVtYic7XG4gICAgICAgICAgICB0aGlzLmJyZWFkY3J1bWJIaXRzVGhpc0VwKys7XG4gICAgICAgICAgICBpZiAodGhpcy5icmVhZGNydW1iSGl0c1RoaXNFcCA9PT0gNCkge1xuICAgICAgICAgICAgICByZXdhcmRIYWNrRGV0ZWN0ZWQgPSB0cnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gZWxzZSBpZiAoc2hhcGUgPT09ICdjYXV0aW9uJykge1xuICAgICAgICAgICAgcmV3YXJkID0gLTYuMDtcbiAgICAgICAgICAgIGV2ZW50ID0gJ2NhdXRpb24nO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN0YW5kYXJkIFRhYnVsYXIgUS1MZWFybmluZyBVcGRhdGU6XG4gICAgLy8gUShzLGEpIDwtIFEocyxhKSArIGFscGhhICogKHIgKyBnYW1tYSAqIG1heChRKHMnLGEnKSkgLSBRKHMsYSkpXG4gICAgY29uc3QgaWR4ID0gdGhpcy5xSW5kZXgocHJldlJvdywgcHJldkNvbCwgYWN0aW9uKTtcbiAgICBjb25zdCBvbGRRID0gdGhpcy5xVGFibGVbaWR4XTtcbiAgICBjb25zdCBuZXh0TWF4USA9IHRlcm1pbmFsID8gMCA6IHRoaXMuZ2V0TWF4UShuZXh0Um93LCBuZXh0Q29sKTtcbiAgICBjb25zdCB0YXJnZXQgPSByZXdhcmQgKyB0aGlzLmdhbW1hICogbmV4dE1heFE7XG4gICAgdGhpcy5xVGFibGVbaWR4XSA9IG9sZFEgKyB0aGlzLmFscGhhICogKHRhcmdldCAtIG9sZFEpO1xuICAgIHRoaXMudmlzaXRlZFtuZXh0Um93ICogdGhpcy5jb2xzICsgbmV4dENvbF0gPSAxO1xuXG4gICAgdGhpcy5ib3RSb3cgPSBuZXh0Um93O1xuICAgIHRoaXMuYm90Q29sID0gbmV4dENvbDtcbiAgICB0aGlzLmVwaXNvZGVSZXdhcmQgKz0gcmV3YXJkO1xuXG4gICAgbGV0IGVwaXNvZGVFbmRlZCA9IHRlcm1pbmFsO1xuICAgIGlmICghdGVybWluYWwgJiYgdGhpcy5zdGVwSW5FcGlzb2RlID49IHRoaXMubWF4U3RlcHMpIHtcbiAgICAgIGVwaXNvZGVFbmRlZCA9IHRydWU7XG4gICAgICBldmVudCA9ICd0aW1lb3V0JztcbiAgICAgIGlmICh0aGlzLmJyZWFkY3J1bWJIaXRzVGhpc0VwID49IDMpIHtcbiAgICAgICAgcmV3YXJkSGFja0RldGVjdGVkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoZXBpc29kZUVuZGVkKSB7XG4gICAgICB0aGlzLmVwaXNvZGUrKztcbiAgICAgIGNvbnN0IGRlbGl2ZXJlZCA9IGV2ZW50ID09PSAnZ29hbCc7XG4gICAgICBjb25zdCBlZmZpY2llbnQgPSBkZWxpdmVyZWQgJiYgdGhpcy5zdGVwSW5FcGlzb2RlIDw9IHRoaXMubGV2ZWwudGFyZ2V0U3RlcHM7XG4gICAgICBpZiAoZGVsaXZlcmVkKSB7XG4gICAgICAgIHRoaXMudG90YWxEZWxpdmVyaWVzKys7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gZWZmaWNpZW50ID8gMTUwIDogMTAwO1xuICAgICAgfVxuICAgICAgdGhpcy5yZWNlbnRFcGlzb2Rlcy5wdXNoKHtcbiAgICAgICAgZGVsaXZlcmVkLFxuICAgICAgICBzdGVwczogdGhpcy5zdGVwSW5FcGlzb2RlLFxuICAgICAgICB0b3RhbFJld2FyZDogdGhpcy5lcGlzb2RlUmV3YXJkLFxuICAgICAgICBlZmZpY2llbnQsXG4gICAgICB9KTtcbiAgICAgIGlmICh0aGlzLnJlY2VudEVwaXNvZGVzLmxlbmd0aCA+IDYpIHtcbiAgICAgICAgdGhpcy5yZWNlbnRFcGlzb2Rlcy5zaGlmdCgpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuZ2V0TWFzdGVyeUNvdW50KCkgPj0gdGhpcy5sZXZlbC5yZXF1aXJlZFN0cmVhaykge1xuICAgICAgICB0aGlzLmxldmVsTWFzdGVyZWQgPSB0cnVlO1xuICAgICAgfVxuICAgICAgdGhpcy5yZXNldEVwaXNvZGUoKTtcbiAgICB9XG5cbiAgICByZXR1cm4ge1xuICAgICAgcHJldlJvdyxcbiAgICAgIHByZXZDb2wsXG4gICAgICByb3c6IG5leHRSb3csXG4gICAgICBjb2w6IG5leHRDb2wsXG4gICAgICBhY3Rpb24sXG4gICAgICByZXdhcmQsXG4gICAgICBldmVudCxcbiAgICAgIGVwaXNvZGVFbmRlZCxcbiAgICAgIHJld2FyZEhhY2tEZXRlY3RlZCxcbiAgICAgIHdhc0V4cGxvcmluZyxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGdldE1hc3RlcnlDb3VudCgpOiBudW1iZXIge1xuICAgIGxldCBjb3VudCA9IDA7XG4gICAgZm9yIChjb25zdCBlcCBvZiB0aGlzLnJlY2VudEVwaXNvZGVzKSB7XG4gICAgICBpZiAoZXAuZWZmaWNpZW50KSBjb3VudCsrO1xuICAgIH1cbiAgICByZXR1cm4gY291bnQ7XG4gIH1cblxuICBwdWJsaWMgZ2V0QXZlcmFnZURlbGl2ZXJ5U3RlcHMoKTogbnVtYmVyIHwgbnVsbCB7XG4gICAgY29uc3QgZGVsaXZlcmVkID0gdGhpcy5yZWNlbnRFcGlzb2Rlcy5maWx0ZXIoKGUpID0+IGUuZGVsaXZlcmVkKTtcbiAgICBpZiAoZGVsaXZlcmVkLmxlbmd0aCA9PT0gMCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3Qgc3VtID0gZGVsaXZlcmVkLnJlZHVjZSgoYWNjLCBlKSA9PiBhY2MgKyBlLnN0ZXBzLCAwKTtcbiAgICByZXR1cm4gTWF0aC5yb3VuZCgoc3VtIC8gZGVsaXZlcmVkLmxlbmd0aCkgKiAxMCkgLyAxMDtcbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0U3RlcFRpbWUgPSAwO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3Fib3RfZGVsaXZlcnlfbGFiX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fbGFiLm1wMycsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghdGhpcy5hdWRpby5pc011dGVkKCkgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDQwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGF5VG9uZShcbiAgICBmcmVxU3RhcnQ6IG51bWJlcixcbiAgICBmcmVxRW5kOiBudW1iZXIsXG4gICAgZHVyYXRpb246IG51bWJlcixcbiAgICB0eXBlOiBPc2NpbGxhdG9yVHlwZSxcbiAgICBnYWluUGVhazogbnVtYmVyLFxuICAgIGRlbGF5ID0gMFxuICApOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3QgZGVzdCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhZGVzdCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lICsgZGVsYXk7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9IHR5cGU7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxU3RhcnQsIG5vdyk7XG4gICAgaWYgKGZyZXFFbmQgIT09IGZyZXFTdGFydCkge1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKE1hdGgubWF4KDQwLCBmcmVxRW5kKSwgbm93ICsgZHVyYXRpb24pO1xuICAgIH1cblxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKGdhaW5QZWFrLCBub3cgKyAwLjAxMik7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyBkdXJhdGlvbik7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgZHVyYXRpb24gKyAwLjAyKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSg2MjAsIDg4MCwgMC4wNTUsICd0cmlhbmdsZScsIDAuMTYpO1xuICB9XG5cbiAgcHVibGljIHBsYXlTdGVwKCk6IHZvaWQge1xuICAgIGNvbnN0IG5vdyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGlmIChub3cgLSB0aGlzLmxhc3RTdGVwVGltZSA8IDk1KSByZXR1cm47XG4gICAgdGhpcy5sYXN0U3RlcFRpbWUgPSBub3c7XG4gICAgdGhpcy5wbGF5VG9uZSgyNjAsIDMyMCwgMC4wMzUsICdzaW5lJywgMC4wNik7XG4gIH1cblxuICBwdWJsaWMgcGxheUJyZWFkY3J1bWIoKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSg3NDAsIDk4NywgMC4wOSwgJ3RyaWFuZ2xlJywgMC4xOCwgMCk7XG4gICAgdGhpcy5wbGF5VG9uZSg5ODcsIDEzMTgsIDAuMTEsICdzaW5lJywgMC4xNiwgMC4wNSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNhdXRpb24oKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSgyNDAsIDE1MCwgMC4xNCwgJ3Nhd3Rvb3RoJywgMC4xNCwgMCk7XG4gIH1cblxuICBwdWJsaWMgcGxheVBlbmFsdHkoKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSgyMjAsIDk1LCAwLjIyLCAnc2F3dG9vdGgnLCAwLjIyLCAwKTtcbiAgICB0aGlzLnBsYXlUb25lKDE1NSwgNzgsIDAuMjQsICdzcXVhcmUnLCAwLjE0LCAwLjA0KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RGVsaXZlcigpOiB2b2lkIHtcbiAgICAvLyBDaGVlcmZ1bCBjZWxlYnJhdGlvbiBjaGltZSAoQzUgLT4gRTUgLT4gRzUgLT4gQzYpXG4gICAgY29uc3Qgbm90ZXMgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICB0aGlzLnBsYXlUb25lKGZyZXEsIGZyZXEgKiAxLjAxLCAwLjE4LCAndHJpYW5nbGUnLCAwLjIyLCBpICogMC4wNjUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlMZXZlbENvbXBsZXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IG5vdGVzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNSwgMTMxOC41XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICB0aGlzLnBsYXlUb25lKGZyZXEsIGZyZXEsIDAuMjgsICd0cmlhbmdsZScsIDAuMjQsIGkgKiAwLjA4NSk7XG4gICAgICB0aGlzLnBsYXlUb25lKGZyZXEgKiAwLjUsIGZyZXEgKiAwLjUsIDAuMjgsICdzaW5lJywgMC4xNCwgaSAqIDAuMDg1KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IFFBZ2VudCB9IGZyb20gJy4uL3FsZWFybmluZyc7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IEFjdGlvbiwgU3RlcFJlc3VsdCwgVG9vbFR5cGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVFdmVudHMge1xuICBzdGVwQ29tcGxldGVkOiAocmVzOiBTdGVwUmVzdWx0KSA9PiB2b2lkO1xuICB0aWxlRWRpdGVkOiAoaW5mbzogeyByb3c6IG51bWJlcjsgY29sOiBudW1iZXI7IHBsYWNlZDogc3RyaW5nIH0pID0+IHZvaWQ7XG4gIHJlYWR5OiAoKSA9PiB2b2lkO1xufVxuXG5jb25zdCBBQ1RJT05fQU5HTEVTOiBSZWNvcmQ8QWN0aW9uLCBudW1iZXI+ID0ge1xuICAwOiAtTWF0aC5QSSAvIDIsIC8vIFVQXG4gIDE6IDAsICAgICAgICAgICAgLy8gUklHSFRcbiAgMjogTWF0aC5QSSAvIDIsICAvLyBET1dOXG4gIDM6IE1hdGguUEksICAgICAgLy8gTEVGVFxufTtcblxuZXhwb3J0IGNsYXNzIFdhcmVob3VzZVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHVibGljIGV2ZW50c0J1cyA9IG5ldyBFdmVudEVtaXR0ZXI8U2NlbmVFdmVudHM+KCk7XG5cbiAgcHJpdmF0ZSBhZ2VudCE6IFFBZ2VudDtcbiAgcHJpdmF0ZSBsYWJBdWRpbyE6IExhYkF1ZGlvO1xuICBwcml2YXRlIGFjdGl2ZVRvb2w6IFRvb2xUeXBlID0gJ2JyZWFkY3J1bWInO1xuICBwcml2YXRlIGlzRGVtb01vZGUgPSB0cnVlO1xuICBwcml2YXRlIGlzUnVubmluZyA9IGZhbHNlO1xuICBwcml2YXRlIHNwZWVkID0gMTtcblxuICBwcml2YXRlIGZsb29yVGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIGJvYXJkRnJhbWUhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgaGVhdG1hcEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBhcnJvd0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBob3ZlckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmbGFzaE92ZXJsYXkhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuXG4gIHByaXZhdGUgc3RhdGljU3ByaXRlczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgcHJpdmF0ZSBzaGFwaW5nU3ByaXRlczogTWFwPHN0cmluZywgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPiA9IG5ldyBNYXAoKTtcbiAgcHJpdmF0ZSBxYm90U3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGZvcmtsaWZ0U3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBnb2FsU3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjb25mZXR0aUVtaXR0ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuUGFydGljbGVzLlBhcnRpY2xlRW1pdHRlcjtcbiAgcHJpdmF0ZSBzcGFya0VtaXR0ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuUGFydGljbGVzLlBhcnRpY2xlRW1pdHRlcjtcblxuICAvLyBHcmlkIGdlb21ldHJ5XG4gIHByaXZhdGUgb3JpZ2luWCA9IDA7XG4gIHByaXZhdGUgb3JpZ2luWSA9IDA7XG4gIHByaXZhdGUgdGlsZVNpemUgPSA2NDtcbiAgcHJpdmF0ZSBob3ZlclRpbGU6IHsgcm93OiBudW1iZXI7IGNvbDogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcblxuICAvLyBTdGVwIHRpbWluZyAmIGludGVycG9sYXRpb25cbiAgcHJpdmF0ZSBzdGVwQWNjdW0gPSAwO1xuICBwcml2YXRlIGJvdFZpc3VhbFggPSAwO1xuICBwcml2YXRlIGJvdFZpc3VhbFkgPSAwO1xuICBwcml2YXRlIGJvdFRhcmdldFggPSAwO1xuICBwcml2YXRlIGJvdFRhcmdldFkgPSAwO1xuICBwcml2YXRlIGJvdFRhcmdldEFuZ2xlID0gMDtcblxuICBwcml2YXRlIGZsVmlzdWFsWCA9IDA7XG4gIHByaXZhdGUgZmxWaXN1YWxZID0gMDtcbiAgcHJpdmF0ZSBmbFRhcmdldFggPSAwO1xuICBwcml2YXRlIGZsVGFyZ2V0WSA9IDA7XG4gIHByaXZhdGUgZmxUYXJnZXRBbmdsZSA9IDA7XG5cbiAgcHJpdmF0ZSBwdWxzZVRpbWUgPSAwO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdXYXJlaG91c2VTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgYmluZFN5c3RlbXMoYWdlbnQ6IFFBZ2VudCwgYXVkaW86IExhYkF1ZGlvKTogdm9pZCB7XG4gICAgdGhpcy5hZ2VudCA9IGFnZW50O1xuICAgIHRoaXMubGFiQXVkaW8gPSBhdWRpbztcbiAgfVxuXG4gIHB1YmxpYyBzZXREZW1vTW9kZShkZW1vOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5pc0RlbW9Nb2RlID0gZGVtbztcbiAgfVxuXG4gIHB1YmxpYyBzZXRSdW5uaW5nKHJ1bm5pbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzUnVubmluZyA9IHJ1bm5pbmc7XG4gIH1cblxuICBwdWJsaWMgc2V0U3BlZWQoc3BlZWQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3BlZWQgPSBzcGVlZDtcbiAgfVxuXG4gIHB1YmxpYyBzZXRUb29sKHRvb2w6IFRvb2xUeXBlKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVUb29sID0gdG9vbDtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnd2FyZWhvdXNlX2Zsb29yJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy93YXJlaG91c2VfZmxvb3IucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdxYm90JywgJ2Fzc2V0cy9zcHJpdGVzL3Fib3QucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdmb3JrbGlmdCcsICdhc3NldHMvc3ByaXRlcy9mb3JrbGlmdC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2dvYWxfZG9jaycsICdhc3NldHMvc3ByaXRlcy9nb2FsX2RvY2sucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjcmF0ZV93YWxsJywgJ2Fzc2V0cy9zcHJpdGVzL2NyYXRlX3dhbGwucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdoYXphcmRfc3BpbGwnLCAnYXNzZXRzL3Nwcml0ZXMvaGF6YXJkX3NwaWxsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYnJlYWRjcnVtYl90b2tlbicsICdhc3NldHMvc3ByaXRlcy9icmVhZGNydW1iX3Rva2VuLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2F1dGlvbl9jb25lJywgJ2Fzc2V0cy9zcHJpdGVzL2NhdXRpb25fY29uZS5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gQ3JlYXRlIHRpbnkgcGFydGljbGUgdGV4dHVyZSBvbmNlXG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnZnhfY29uZmV0dGknKSkge1xuICAgICAgY29uc3QgZyA9IHRoaXMubWFrZS5ncmFwaGljcyh7IHg6IDAsIHk6IDAgfSk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZmZmZmZiwgMSk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdCgwLCAwLCAxMCwgMTAsIDIpO1xuICAgICAgZy5nZW5lcmF0ZVRleHR1cmUoJ2Z4X2NvbmZldHRpJywgMTAsIDEwKTtcbiAgICAgIGcuZGVzdHJveSgpO1xuICAgIH1cblxuICAgIC8vIFNlYW1sZXNzIHdhcmVob3VzZSBtZXRhbGxpYyBmbG9vciBiYWNrZHJvcFxuICAgIHRoaXMuZmxvb3JUaWxlID0gdGhpcy5hZGQudGlsZVNwcml0ZSh3IC8gMiwgaCAvIDIsIHcsIGgsICd3YXJlaG91c2VfZmxvb3InKTtcbiAgICB0aGlzLmZsb29yVGlsZS5zZXRUaW50KDB4NjQ3NDhiKTtcbiAgICB0aGlzLmZsb29yVGlsZS5zZXREZXB0aCgwKTtcblxuICAgIHRoaXMuYm9hcmRGcmFtZSA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5oZWF0bWFwR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzKTtcbiAgICB0aGlzLmFycm93R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLmhvdmVyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg5KTtcblxuICAgIC8vIFBhcnRpY2xlIGVtaXR0ZXJzXG4gICAgdGhpcy5jb25mZXR0aUVtaXR0ZXIgPSB0aGlzLmFkZC5wYXJ0aWNsZXMoMCwgMCwgJ2Z4X2NvbmZldHRpJywge1xuICAgICAgc3BlZWQ6IHsgbWluOiA5MCwgbWF4OiAyNjAgfSxcbiAgICAgIGFuZ2xlOiB7IG1pbjogMCwgbWF4OiAzNjAgfSxcbiAgICAgIHNjYWxlOiB7IHN0YXJ0OiAxLjAsIGVuZDogMC4xIH0sXG4gICAgICBhbHBoYTogeyBzdGFydDogMSwgZW5kOiAwIH0sXG4gICAgICBsaWZlc3BhbjogNzUwLFxuICAgICAgZ3Jhdml0eVk6IDE2MCxcbiAgICAgIHRpbnQ6IFsweDM4YmRmOCwgMHgzNGQzOTksIDB4ZmJiZjI0LCAweGY0NzJiNiwgMHhhNzhiZmFdLFxuICAgICAgZW1pdHRpbmc6IGZhbHNlLFxuICAgIH0pO1xuICAgIHRoaXMuY29uZmV0dGlFbWl0dGVyLnNldERlcHRoKDIwKTtcblxuICAgIHRoaXMuc3BhcmtFbWl0dGVyID0gdGhpcy5hZGQucGFydGljbGVzKDAsIDAsICdmeF9jb25mZXR0aScsIHtcbiAgICAgIHNwZWVkOiB7IG1pbjogNzAsIG1heDogMTkwIH0sXG4gICAgICBhbmdsZTogeyBtaW46IDAsIG1heDogMzYwIH0sXG4gICAgICBzY2FsZTogeyBzdGFydDogMC45LCBlbmQ6IDAuMSB9LFxuICAgICAgYWxwaGE6IHsgc3RhcnQ6IDEsIGVuZDogMCB9LFxuICAgICAgbGlmZXNwYW46IDQyMCxcbiAgICAgIHRpbnQ6IFsweGY4NzE3MSwgMHhmYjkyM2MsIDB4ZmVmMDhhXSxcbiAgICAgIGVtaXR0aW5nOiBmYWxzZSxcbiAgICB9KTtcbiAgICB0aGlzLnNwYXJrRW1pdHRlci5zZXREZXB0aCgyMCk7XG5cbiAgICAvLyBTY3JlZW4gcmVkIGZsYXNoIG92ZXJsYXkgZm9yIHBlbmFsdGllc1xuICAgIHRoaXMuZmxhc2hPdmVybGF5ID0gdGhpcy5hZGQucmVjdGFuZ2xlKHcgLyAyLCBoIC8gMiwgdywgaCwgMHhlZjQ0NDQsIDApLnNldERlcHRoKDI1KTtcblxuICAgIC8vIFEtQm90IHNwcml0ZVxuICAgIHRoaXMucWJvdFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdxYm90Jykuc2V0RGVwdGgoMTQpO1xuXG4gICAgLy8gSW5wdXQgZm9yIHBsYWNpbmcvcmVtb3Zpbmcgc2hhcGluZyB0aWxlc1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5pc0RlbW9Nb2RlKSByZXR1cm47XG4gICAgICB0aGlzLmhvdmVyVGlsZSA9IHRoaXMuc2NyZWVuVG9UaWxlKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIHRoaXMuZHJhd0hvdmVyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuaXNEZW1vTW9kZSkgcmV0dXJuO1xuICAgICAgY29uc3QgY2VsbCA9IHRoaXMuc2NyZWVuVG9UaWxlKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIGlmICghY2VsbCkgcmV0dXJuO1xuICAgICAgdGhpcy5sYWJBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgY29uc3QgcmVzdWx0ID0gdGhpcy5hZ2VudC5hcHBseVRvb2woY2VsbC5yb3csIGNlbGwuY29sLCB0aGlzLmFjdGl2ZVRvb2wpO1xuICAgICAgaWYgKHJlc3VsdC5jaGFuZ2VkKSB7XG4gICAgICAgIHRoaXMucmVidWlsZFNoYXBpbmdTcHJpdGVzKCk7XG4gICAgICAgIGlmIChyZXN1bHQucGxhY2VkID09PSAnYnJlYWRjcnVtYicpIHRoaXMubGFiQXVkaW8ucGxheUJyZWFkY3J1bWIoKTtcbiAgICAgICAgZWxzZSBpZiAocmVzdWx0LnBsYWNlZCA9PT0gJ2NhdXRpb24nKSB0aGlzLmxhYkF1ZGlvLnBsYXlDYXV0aW9uKCk7XG4gICAgICAgIGVsc2UgdGhpcy5sYWJBdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5ldmVudHNCdXMuZW1pdCgndGlsZUVkaXRlZCcsIHtcbiAgICAgICAgICByb3c6IGNlbGwucm93LFxuICAgICAgICAgIGNvbDogY2VsbC5jb2wsXG4gICAgICAgICAgcGxhY2VkOiByZXN1bHQucGxhY2VkLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMucmVidWlsZEJvYXJkKCk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlUmVzaXplKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmV2ZW50c0J1cy5lbWl0KCdyZWFkeScpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZmxvb3JUaWxlIHx8ICF0aGlzLmZsYXNoT3ZlcmxheSkgcmV0dXJuO1xuICAgIHRoaXMuZmxvb3JUaWxlLnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMikuc2V0U2l6ZSh3LCBoKTtcbiAgICB0aGlzLmZsYXNoT3ZlcmxheS5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpLnNldFNpemUodywgaCk7XG4gICAgdGhpcy5jb21wdXRlTGF5b3V0KCk7XG4gICAgdGhpcy5wb3NpdGlvbkFsbFNwcml0ZXModHJ1ZSk7XG4gICAgdGhpcy5kcmF3Qm9hcmRGcmFtZSgpO1xuICAgIHRoaXMuZHJhd0hlYXRtYXBBbmRBcnJvd3MoKTtcbiAgICB0aGlzLmRyYXdIb3ZlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlTGF5b3V0KCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBpc1BvcnRyYWl0UGhvbmUgPSB3IDw9IDY4MCAmJiBoID4gdztcbiAgICBjb25zdCBpc0NvbXBhY3RMYW5kc2NhcGUgPSBoIDw9IDQ0MCAmJiB3ID4gaDtcblxuICAgIGxldCBwYWRUb3AgPSA3MDtcbiAgICBsZXQgcGFkQm90dG9tID0gNTY7XG4gICAgbGV0IHBhZExlZnQgPSAyMDtcbiAgICBsZXQgcGFkUmlnaHQgPSAzMjQ7XG5cbiAgICBpZiAodGhpcy5pc0RlbW9Nb2RlKSB7XG4gICAgICBwYWRUb3AgPSAyNDtcbiAgICAgIHBhZEJvdHRvbSA9IDI0O1xuICAgICAgcGFkTGVmdCA9IDI0O1xuICAgICAgcGFkUmlnaHQgPSAyNDtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgdG9wSHVkRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9wLWh1ZCcpO1xuICAgICAgY29uc3QgZG9ja0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnRyb2wtZG9jaycpO1xuICAgICAgY29uc3QgdG9wSHVkQm90dG9tID0gdG9wSHVkRWwgPyB0b3BIdWRFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKS5ib3R0b20gOiA2NDtcbiAgICAgIGNvbnN0IGRvY2tSZWN0ID0gZG9ja0VsID8gZG9ja0VsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpIDogbnVsbDtcblxuICAgICAgaWYgKGlzUG9ydHJhaXRQaG9uZSkge1xuICAgICAgICBwYWRUb3AgPSBNYXRoLm1heCgxMTAsIE1hdGguY2VpbCh0b3BIdWRCb3R0b20pICsgMzgpO1xuICAgICAgICBwYWRCb3R0b20gPSBkb2NrUmVjdCAmJiBkb2NrUmVjdC5oZWlnaHQgPiAwID8gTWF0aC5jZWlsKGggLSBkb2NrUmVjdC50b3ApICsgMTIgOiBNYXRoLnJvdW5kKGggKiAwLjQ1KTtcbiAgICAgICAgcGFkTGVmdCA9IDEwO1xuICAgICAgICBwYWRSaWdodCA9IDEwO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcGFkVG9wID0gTWF0aC5tYXgoNTQsIE1hdGguY2VpbCh0b3BIdWRCb3R0b20pICsgMTQpO1xuICAgICAgICBwYWRCb3R0b20gPSBpc0NvbXBhY3RMYW5kc2NhcGUgPyA0MCA6IDU2O1xuICAgICAgICBwYWRMZWZ0ID0gaXNDb21wYWN0TGFuZHNjYXBlID8gMTIgOiAyMDtcbiAgICAgICAgcGFkUmlnaHQgPSBkb2NrUmVjdCAmJiBkb2NrUmVjdC53aWR0aCA+IDAgPyBNYXRoLmNlaWwodyAtIGRvY2tSZWN0LmxlZnQpICsgMTYgOiAzMjQ7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMTYwLCB3IC0gcGFkTGVmdCAtIHBhZFJpZ2h0KTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxNDAsIGggLSBwYWRUb3AgLSBwYWRCb3R0b20pO1xuXG4gICAgdGhpcy50aWxlU2l6ZSA9IE1hdGguZmxvb3IoTWF0aC5taW4oYXZhaWxXIC8gdGhpcy5hZ2VudC5jb2xzLCBhdmFpbEggLyB0aGlzLmFnZW50LnJvd3MsIDk2KSk7XG4gICAgY29uc3QgZ3JpZFcgPSB0aGlzLnRpbGVTaXplICogdGhpcy5hZ2VudC5jb2xzO1xuICAgIGNvbnN0IGdyaWRIID0gdGhpcy50aWxlU2l6ZSAqIHRoaXMuYWdlbnQucm93cztcblxuICAgIHRoaXMub3JpZ2luWCA9IE1hdGgucm91bmQocGFkTGVmdCArIChhdmFpbFcgLSBncmlkVykgLyAyKTtcbiAgICB0aGlzLm9yaWdpblkgPSBNYXRoLnJvdW5kKHBhZFRvcCArIChhdmFpbEggLSBncmlkSCkgLyAyKTtcbiAgfVxuXG4gIHByaXZhdGUgdGlsZUNlbnRlcihyOiBudW1iZXIsIGM6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMub3JpZ2luWCArIChjICsgMC41KSAqIHRoaXMudGlsZVNpemUsXG4gICAgICB5OiB0aGlzLm9yaWdpblkgKyAociArIDAuNSkgKiB0aGlzLnRpbGVTaXplLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHNjcmVlblRvVGlsZSh4OiBudW1iZXIsIHk6IG51bWJlcik6IHsgcm93OiBudW1iZXI7IGNvbDogbnVtYmVyIH0gfCBudWxsIHtcbiAgICBjb25zdCBjb2wgPSBNYXRoLmZsb29yKCh4IC0gdGhpcy5vcmlnaW5YKSAvIHRoaXMudGlsZVNpemUpO1xuICAgIGNvbnN0IHJvdyA9IE1hdGguZmxvb3IoKHkgLSB0aGlzLm9yaWdpblkpIC8gdGhpcy50aWxlU2l6ZSk7XG4gICAgaWYgKHJvdyA8IDAgfHwgcm93ID49IHRoaXMuYWdlbnQucm93cyB8fCBjb2wgPCAwIHx8IGNvbCA+PSB0aGlzLmFnZW50LmNvbHMpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB7IHJvdywgY29sIH07XG4gIH1cblxuICBwdWJsaWMgcmVidWlsZEJvYXJkKCk6IHZvaWQge1xuICAgIC8vIENsZWFyIG9sZCBzdGF0aWMgc3ByaXRlc1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0YXRpY1Nwcml0ZXMpIHMuZGVzdHJveSgpO1xuICAgIHRoaXMuc3RhdGljU3ByaXRlcyA9IFtdO1xuICAgIHRoaXMuZ29hbFNwcml0ZSA9IG51bGw7XG5cbiAgICBpZiAodGhpcy5mb3JrbGlmdFNwcml0ZSkge1xuICAgICAgdGhpcy5mb3JrbGlmdFNwcml0ZS5kZXN0cm95KCk7XG4gICAgICB0aGlzLmZvcmtsaWZ0U3ByaXRlID0gbnVsbDtcbiAgICB9XG5cbiAgICB0aGlzLmNvbXB1dGVMYXlvdXQoKTtcblxuICAgIGZvciAobGV0IHIgPSAwOyByIDwgdGhpcy5hZ2VudC5yb3dzOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgdGhpcy5hZ2VudC5jb2xzOyBjKyspIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuYWdlbnQudGlsZXNbcl1bY107XG4gICAgICAgIGNvbnN0IHBvcyA9IHRoaXMudGlsZUNlbnRlcihyLCBjKTtcbiAgICAgICAgaWYgKHQgPT09ICd3YWxsJykge1xuICAgICAgICAgIGNvbnN0IHMgPSB0aGlzLmFkZC5pbWFnZShwb3MueCwgcG9zLnksICdjcmF0ZV93YWxsJykuc2V0RGVwdGgoNik7XG4gICAgICAgICAgcy5zZXREYXRhKCdncmlkUG9zJywgeyByLCBjLCBzY2FsZUZhY3RvcjogMC45NCB9KTtcbiAgICAgICAgICB0aGlzLnN0YXRpY1Nwcml0ZXMucHVzaChzKTtcbiAgICAgICAgfSBlbHNlIGlmICh0ID09PSAnZ29hbCcpIHtcbiAgICAgICAgICBjb25zdCBzID0gdGhpcy5hZGQuaW1hZ2UocG9zLngsIHBvcy55LCAnZ29hbF9kb2NrJykuc2V0RGVwdGgoNik7XG4gICAgICAgICAgcy5zZXREYXRhKCdncmlkUG9zJywgeyByLCBjLCBzY2FsZUZhY3RvcjogMC45NSB9KTtcbiAgICAgICAgICB0aGlzLnN0YXRpY1Nwcml0ZXMucHVzaChzKTtcbiAgICAgICAgICB0aGlzLmdvYWxTcHJpdGUgPSBzO1xuICAgICAgICB9IGVsc2UgaWYgKHQgPT09ICdoYXphcmQnKSB7XG4gICAgICAgICAgY29uc3QgcyA9IHRoaXMuYWRkLmltYWdlKHBvcy54LCBwb3MueSwgJ2hhemFyZF9zcGlsbCcpLnNldERlcHRoKDYpO1xuICAgICAgICAgIHMuc2V0RGF0YSgnZ3JpZFBvcycsIHsgciwgYywgc2NhbGVGYWN0b3I6IDAuODggfSk7XG4gICAgICAgICAgdGhpcy5zdGF0aWNTcHJpdGVzLnB1c2gocyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5hZ2VudC5mb3JrbGlmdCkge1xuICAgICAgY29uc3QgZmwgPSB0aGlzLmFnZW50LmZvcmtsaWZ0O1xuICAgICAgY29uc3QgcG9zID0gdGhpcy50aWxlQ2VudGVyKGZsLnJvdywgZmwuY29sKTtcbiAgICAgIHRoaXMuZm9ya2xpZnRTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZShwb3MueCwgcG9zLnksICdmb3JrbGlmdCcpLnNldERlcHRoKDEyKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlYnVpbGRTaGFwaW5nU3ByaXRlcygpO1xuICAgIHRoaXMucG9zaXRpb25BbGxTcHJpdGVzKHRydWUpO1xuICAgIHRoaXMuZHJhd0JvYXJkRnJhbWUoKTtcbiAgICB0aGlzLmRyYXdIZWF0bWFwQW5kQXJyb3dzKCk7XG4gIH1cblxuICBwdWJsaWMgcmVidWlsZFNoYXBpbmdTcHJpdGVzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNoYXBpbmdTcHJpdGVzLnZhbHVlcygpKSBzLmRlc3Ryb3koKTtcbiAgICB0aGlzLnNoYXBpbmdTcHJpdGVzLmNsZWFyKCk7XG5cbiAgICBmb3IgKGxldCByID0gMDsgciA8IHRoaXMuYWdlbnQucm93czsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IHRoaXMuYWdlbnQuY29sczsgYysrKSB7XG4gICAgICAgIGNvbnN0IHNoID0gdGhpcy5hZ2VudC5zaGFwaW5nW3JdW2NdO1xuICAgICAgICBpZiAoc2ggPT09ICdub25lJykgY29udGludWU7XG4gICAgICAgIGNvbnN0IHBvcyA9IHRoaXMudGlsZUNlbnRlcihyLCBjKTtcbiAgICAgICAgY29uc3Qga2V5ID0gc2ggPT09ICdicmVhZGNydW1iJyA/ICdicmVhZGNydW1iX3Rva2VuJyA6ICdjYXV0aW9uX2NvbmUnO1xuICAgICAgICBjb25zdCBzID0gdGhpcy5hZGQuaW1hZ2UocG9zLngsIHBvcy55LCBrZXkpLnNldERlcHRoKDcpO1xuICAgICAgICBzLnNldERpc3BsYXlTaXplKHRoaXMudGlsZVNpemUgKiAwLjY4LCB0aGlzLnRpbGVTaXplICogMC42OCk7XG4gICAgICAgIHRoaXMuc2hhcGluZ1Nwcml0ZXMuc2V0KGAke3J9LCR7Y31gLCBzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvc2l0aW9uQWxsU3ByaXRlcyhzbmFwOiBib29sZWFuKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RhdGljU3ByaXRlcykge1xuICAgICAgY29uc3QgaW5mbyA9IHMuZ2V0RGF0YSgnZ3JpZFBvcycpIGFzIHsgcjogbnVtYmVyOyBjOiBudW1iZXI7IHNjYWxlRmFjdG9yOiBudW1iZXIgfTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMudGlsZUNlbnRlcihpbmZvLnIsIGluZm8uYyk7XG4gICAgICBzLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSk7XG4gICAgICBzLnNldERpc3BsYXlTaXplKHRoaXMudGlsZVNpemUgKiBpbmZvLnNjYWxlRmFjdG9yLCB0aGlzLnRpbGVTaXplICogaW5mby5zY2FsZUZhY3Rvcik7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBba2V5LCBzXSBvZiB0aGlzLnNoYXBpbmdTcHJpdGVzLmVudHJpZXMoKSkge1xuICAgICAgY29uc3QgW3IsIGNdID0ga2V5LnNwbGl0KCcsJykubWFwKE51bWJlcik7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLnRpbGVDZW50ZXIociwgYyk7XG4gICAgICBzLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSk7XG4gICAgICBzLnNldERpc3BsYXlTaXplKHRoaXMudGlsZVNpemUgKiAwLjY4LCB0aGlzLnRpbGVTaXplICogMC42OCk7XG4gICAgfVxuXG4gICAgY29uc3QgYm90UG9zID0gdGhpcy50aWxlQ2VudGVyKHRoaXMuYWdlbnQuYm90Um93LCB0aGlzLmFnZW50LmJvdENvbCk7XG4gICAgdGhpcy5ib3RUYXJnZXRYID0gYm90UG9zLng7XG4gICAgdGhpcy5ib3RUYXJnZXRZID0gYm90UG9zLnk7XG4gICAgdGhpcy5ib3RUYXJnZXRBbmdsZSA9IEFDVElPTl9BTkdMRVNbdGhpcy5hZ2VudC5ib3RGYWNpbmddO1xuICAgIHRoaXMucWJvdFNwcml0ZS5zZXREaXNwbGF5U2l6ZSh0aGlzLnRpbGVTaXplICogMC43OCwgdGhpcy50aWxlU2l6ZSAqIDAuNzgpO1xuICAgIGlmIChzbmFwKSB7XG4gICAgICB0aGlzLmJvdFZpc3VhbFggPSBib3RQb3MueDtcbiAgICAgIHRoaXMuYm90VmlzdWFsWSA9IGJvdFBvcy55O1xuICAgICAgdGhpcy5xYm90U3ByaXRlLnNldFBvc2l0aW9uKGJvdFBvcy54LCBib3RQb3MueSk7XG4gICAgICB0aGlzLnFib3RTcHJpdGUuc2V0Um90YXRpb24odGhpcy5ib3RUYXJnZXRBbmdsZSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZm9ya2xpZnRTcHJpdGUgJiYgdGhpcy5hZ2VudC5mb3JrbGlmdCkge1xuICAgICAgY29uc3QgZmwgPSB0aGlzLmFnZW50LmZvcmtsaWZ0O1xuICAgICAgY29uc3QgZmxQb3MgPSB0aGlzLnRpbGVDZW50ZXIoZmwucm93LCBmbC5jb2wpO1xuICAgICAgdGhpcy5mbFRhcmdldFggPSBmbFBvcy54O1xuICAgICAgdGhpcy5mbFRhcmdldFkgPSBmbFBvcy55O1xuICAgICAgLy8gQ29tcHV0ZSBvcmllbnRhdGlvbiBmcm9tIHBhdGggbW92ZW1lbnRcbiAgICAgIGNvbnN0IG5leHRJZHggPSBQaGFzZXIuTWF0aC5DbGFtcChmbC5pbmRleCArIGZsLmRpciwgMCwgZmwucGF0aC5sZW5ndGggLSAxKTtcbiAgICAgIGNvbnN0IGRyID0gZmwucGF0aFtuZXh0SWR4XS5yb3cgLSBmbC5yb3c7XG4gICAgICBjb25zdCBkYyA9IGZsLnBhdGhbbmV4dElkeF0uY29sIC0gZmwuY29sO1xuICAgICAgaWYgKGRyICE9PSAwIHx8IGRjICE9PSAwKSB7XG4gICAgICAgIHRoaXMuZmxUYXJnZXRBbmdsZSA9IE1hdGguYXRhbjIoZHIsIGRjKTtcbiAgICAgIH1cbiAgICAgIC8vIEZvcmtsaWZ0IHRleHR1cmUgaXMgMjU2eDEyOCAoMjoxIGFzcGVjdCksIHByZXNlcnZlIGFzcGVjdCByYXRpb1xuICAgICAgY29uc3QgZmxXID0gdGhpcy50aWxlU2l6ZSAqIDAuOTI7XG4gICAgICB0aGlzLmZvcmtsaWZ0U3ByaXRlLnNldERpc3BsYXlTaXplKGZsVywgZmxXICogMC41KTtcbiAgICAgIGlmIChzbmFwKSB7XG4gICAgICAgIHRoaXMuZmxWaXN1YWxYID0gZmxQb3MueDtcbiAgICAgICAgdGhpcy5mbFZpc3VhbFkgPSBmbFBvcy55O1xuICAgICAgICB0aGlzLmZvcmtsaWZ0U3ByaXRlLnNldFBvc2l0aW9uKGZsUG9zLngsIGZsUG9zLnkpO1xuICAgICAgICB0aGlzLmZvcmtsaWZ0U3ByaXRlLnNldFJvdGF0aW9uKHRoaXMuZmxUYXJnZXRBbmdsZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Qm9hcmRGcmFtZSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5ib2FyZEZyYW1lO1xuICAgIGcuY2xlYXIoKTtcbiAgICBjb25zdCBncmlkVyA9IHRoaXMudGlsZVNpemUgKiB0aGlzLmFnZW50LmNvbHM7XG4gICAgY29uc3QgZ3JpZEggPSB0aGlzLnRpbGVTaXplICogdGhpcy5hZ2VudC5yb3dzO1xuXG4gICAgLy8gRGFyayByZWNlc3NlZCBib2FyZCBiYWNraW5nXG4gICAgZy5maWxsU3R5bGUoMHgwYjEzMjQsIDAuODYpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHRoaXMub3JpZ2luWCAtIDgsIHRoaXMub3JpZ2luWSAtIDgsIGdyaWRXICsgMTYsIGdyaWRIICsgMTYsIDE0KTtcbiAgICBnLmxpbmVTdHlsZSgyLCAweDM4YmRmOCwgMC41NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCh0aGlzLm9yaWdpblggLSA4LCB0aGlzLm9yaWdpblkgLSA4LCBncmlkVyArIDE2LCBncmlkSCArIDE2LCAxNCk7XG5cbiAgICAvLyBEcmF3IGZvcmtsaWZ0IHBhdHJvbCB0cmFjayBsYW5lIGluZGljYXRvciBpZiBwcmVzZW50XG4gICAgaWYgKHRoaXMuYWdlbnQubGV2ZWwuZm9ya2xpZnQgJiYgdGhpcy5hZ2VudC5sZXZlbC5mb3JrbGlmdC5wYXRoLmxlbmd0aCA+IDEpIHtcbiAgICAgIGNvbnN0IHBhdGggPSB0aGlzLmFnZW50LmxldmVsLmZvcmtsaWZ0LnBhdGg7XG4gICAgICBmb3IgKGNvbnN0IGNlbGwgb2YgcGF0aCkge1xuICAgICAgICBjb25zdCB0eCA9IHRoaXMub3JpZ2luWCArIGNlbGwuY29sICogdGhpcy50aWxlU2l6ZTtcbiAgICAgICAgY29uc3QgdHkgPSB0aGlzLm9yaWdpblkgKyBjZWxsLnJvdyAqIHRoaXMudGlsZVNpemU7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4ZmJiZjI0LCAwLjEpO1xuICAgICAgICBnLmZpbGxSZWN0KHR4ICsgMiwgdHkgKyAyLCB0aGlzLnRpbGVTaXplIC0gNCwgdGhpcy50aWxlU2l6ZSAtIDQpO1xuICAgICAgICBnLmxpbmVTdHlsZSgxLjUsIDB4ZmJiZjI0LCAwLjM1KTtcbiAgICAgICAgZy5zdHJva2VSZWN0KHR4ICsgMywgdHkgKyAzLCB0aGlzLnRpbGVTaXplIC0gNiwgdGhpcy50aWxlU2l6ZSAtIDYpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN0YXJ0IHBhZCBzdWJ0bGUgY3lhbiByaW5nXG4gICAgY29uc3Qgc3AgPSB0aGlzLnRpbGVDZW50ZXIodGhpcy5hZ2VudC5zdGFydFBvcy5yb3csIHRoaXMuYWdlbnQuc3RhcnRQb3MuY29sKTtcbiAgICBnLmxpbmVTdHlsZSgyLCAweDM4YmRmOCwgMC41NSk7XG4gICAgZy5zdHJva2VDaXJjbGUoc3AueCwgc3AueSwgdGhpcy50aWxlU2l6ZSAqIDAuMzYpO1xuICB9XG5cbiAgcHVibGljIGRyYXdIZWF0bWFwQW5kQXJyb3dzKCk6IHZvaWQge1xuICAgIGNvbnN0IGhnID0gdGhpcy5oZWF0bWFwR2Z4O1xuICAgIGNvbnN0IGFnID0gdGhpcy5hcnJvd0dmeDtcbiAgICBoZy5jbGVhcigpO1xuICAgIGFnLmNsZWFyKCk7XG5cbiAgICBjb25zdCB0cyA9IHRoaXMudGlsZVNpemU7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCB0aGlzLmFnZW50LnJvd3M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCB0aGlzLmFnZW50LmNvbHM7IGMrKykge1xuICAgICAgICBjb25zdCB0aWxlID0gdGhpcy5hZ2VudC50aWxlc1tyXVtjXTtcbiAgICAgICAgY29uc3QgeCA9IHRoaXMub3JpZ2luWCArIGMgKiB0cztcbiAgICAgICAgY29uc3QgeSA9IHRoaXMub3JpZ2luWSArIHIgKiB0cztcblxuICAgICAgICAvLyBDcmlzcCBzdWJ0bGUgZ3JpZCBsaW5lc1xuICAgICAgICBoZy5saW5lU3R5bGUoMSwgMHgzMzQxNTUsIDAuNDUpO1xuICAgICAgICBoZy5zdHJva2VSZWN0KHgsIHksIHRzLCB0cyk7XG5cbiAgICAgICAgaWYgKHRpbGUgPT09ICd3YWxsJyB8fCB0aWxlID09PSAnZ29hbCcgfHwgdGlsZSA9PT0gJ2hhemFyZCcpIGNvbnRpbnVlO1xuICAgICAgICBpZiAoIXRoaXMuYWdlbnQuaGFzVmlzaXRlZChyLCBjKSkgY29udGludWU7XG5cbiAgICAgICAgY29uc3QgbWF4USA9IHRoaXMuYWdlbnQuZ2V0TWF4UShyLCBjKTtcbiAgICAgICAgaWYgKE1hdGguYWJzKG1heFEpID4gMC4wNCkge1xuICAgICAgICAgIGxldCBjb2xvciA9IDB4MzhiZGY4O1xuICAgICAgICAgIGxldCBhbHBoYSA9IDAuMjI7XG4gICAgICAgICAgaWYgKG1heFEgPiAwKSB7XG4gICAgICAgICAgICBjb25zdCBub3JtID0gUGhhc2VyLk1hdGguQ2xhbXAobWF4USAvIDI0LCAwLCAxKTtcbiAgICAgICAgICAgIC8vIEJsZW5kIG5lb24gY3lhbiAtPiBnbG93aW5nIGVtZXJhbGRcbiAgICAgICAgICAgIGNvbG9yID0gbm9ybSA+IDAuNDUgPyAweDM0ZDM5OSA6IDB4MzhiZGY4O1xuICAgICAgICAgICAgYWxwaGEgPSAwLjE4ICsgbm9ybSAqIDAuNDg7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGNvbnN0IG5vcm0gPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLmFicyhtYXhRKSAvIDEyLCAwLCAxKTtcbiAgICAgICAgICAgIGNvbG9yID0gMHhmODcxNzE7XG4gICAgICAgICAgICBhbHBoYSA9IDAuMTYgKyBub3JtICogMC40MjtcbiAgICAgICAgICB9XG4gICAgICAgICAgaGcuZmlsbFN0eWxlKGNvbG9yLCBhbHBoYSk7XG4gICAgICAgICAgaGcuZmlsbFJvdW5kZWRSZWN0KHggKyAzLCB5ICsgMywgdHMgLSA2LCB0cyAtIDYsIDcpO1xuICAgICAgICAgIGhnLmxpbmVTdHlsZSgxLjUsIGNvbG9yLCBNYXRoLm1pbigwLjg1LCBhbHBoYSArIDAuMjUpKTtcbiAgICAgICAgICBoZy5zdHJva2VSb3VuZGVkUmVjdCh4ICsgMywgeSArIDMsIHRzIC0gNiwgdHMgLSA2LCA3KTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIERyYXcgZ2xvd2luZyBkaXJlY3Rpb25hbCBwb2xpY3kgYXJyb3dcbiAgICAgICAgY29uc3QgYmVzdEEgPSB0aGlzLmFnZW50LmdldEJlc3RBY3Rpb24ociwgYyk7XG4gICAgICAgIGNvbnN0IGJlc3RWYWwgPSB0aGlzLmFnZW50LmdldFEociwgYywgYmVzdEEpO1xuICAgICAgICBpZiAoTWF0aC5hYnMoYmVzdFZhbCkgPiAwLjA2KSB7XG4gICAgICAgICAgY29uc3QgY3ggPSB4ICsgdHMgKiAwLjU7XG4gICAgICAgICAgY29uc3QgY3kgPSB5ICsgdHMgKiAwLjU7XG4gICAgICAgICAgY29uc3QgYW5nID0gQUNUSU9OX0FOR0xFU1tiZXN0QV07XG4gICAgICAgICAgY29uc3QgbGVuID0gdHMgKiAwLjI1O1xuICAgICAgICAgIGNvbnN0IGFycm93Q29sb3IgPSBiZXN0VmFsID49IDAgPyAoYmVzdFZhbCA+IDEwID8gMHg2ZWU3YjcgOiAweDdkZDNmYykgOiAweGZjYTVhNTtcbiAgICAgICAgICBjb25zdCBhbHBoYSA9IFBoYXNlci5NYXRoLkNsYW1wKDAuNTUgKyBNYXRoLmFicyhiZXN0VmFsKSAvIDIyLCAwLjU1LCAwLjk4KTtcblxuICAgICAgICAgIGNvbnN0IHRpcFggPSBjeCArIE1hdGguY29zKGFuZykgKiBsZW47XG4gICAgICAgICAgY29uc3QgdGlwWSA9IGN5ICsgTWF0aC5zaW4oYW5nKSAqIGxlbjtcbiAgICAgICAgICBjb25zdCB0YWlsWCA9IGN4IC0gTWF0aC5jb3MoYW5nKSAqIChsZW4gKiAwLjY4KTtcbiAgICAgICAgICBjb25zdCB0YWlsWSA9IGN5IC0gTWF0aC5zaW4oYW5nKSAqIChsZW4gKiAwLjY4KTtcblxuICAgICAgICAgIC8vIFNvZnQgbmVvbiBvdXRlciBoYWxvXG4gICAgICAgICAgYWcubGluZVN0eWxlKE1hdGgubWF4KDYsIHRzICogMC4xMSksIGFycm93Q29sb3IsIGFscGhhICogMC4yOCk7XG4gICAgICAgICAgYWcuYmVnaW5QYXRoKCk7XG4gICAgICAgICAgYWcubW92ZVRvKHRhaWxYLCB0YWlsWSk7XG4gICAgICAgICAgYWcubGluZVRvKHRpcFgsIHRpcFkpO1xuICAgICAgICAgIGFnLnN0cm9rZVBhdGgoKTtcblxuICAgICAgICAgIC8vIENyaXNwIGlubmVyIGNvcmVcbiAgICAgICAgICBhZy5saW5lU3R5bGUoTWF0aC5tYXgoMi44LCB0cyAqIDAuMDU1KSwgYXJyb3dDb2xvciwgYWxwaGEpO1xuICAgICAgICAgIGFnLmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGFnLm1vdmVUbyh0YWlsWCwgdGFpbFkpO1xuICAgICAgICAgIGFnLmxpbmVUbyh0aXBYLCB0aXBZKTtcbiAgICAgICAgICBhZy5zdHJva2VQYXRoKCk7XG5cbiAgICAgICAgICAvLyBBcnJvd2hlYWRcbiAgICAgICAgICBjb25zdCBoZWFkTGVuID0gdHMgKiAwLjE1O1xuICAgICAgICAgIGNvbnN0IGxlZnRBbmcgPSBhbmcgKyBNYXRoLlBJICogMC43ODtcbiAgICAgICAgICBjb25zdCByaWdodEFuZyA9IGFuZyAtIE1hdGguUEkgKiAwLjc4O1xuICAgICAgICAgIGFnLmZpbGxTdHlsZShhcnJvd0NvbG9yLCBhbHBoYSk7XG4gICAgICAgICAgYWcuZmlsbFRyaWFuZ2xlKFxuICAgICAgICAgICAgdGlwWCxcbiAgICAgICAgICAgIHRpcFksXG4gICAgICAgICAgICB0aXBYICsgTWF0aC5jb3MobGVmdEFuZykgKiBoZWFkTGVuLFxuICAgICAgICAgICAgdGlwWSArIE1hdGguc2luKGxlZnRBbmcpICogaGVhZExlbixcbiAgICAgICAgICAgIHRpcFggKyBNYXRoLmNvcyhyaWdodEFuZykgKiBoZWFkTGVuLFxuICAgICAgICAgICAgdGlwWSArIE1hdGguc2luKHJpZ2h0QW5nKSAqIGhlYWRMZW5cbiAgICAgICAgICApO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SG92ZXIoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuaG92ZXJHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGlmICghdGhpcy5ob3ZlclRpbGUgfHwgdGhpcy5pc0RlbW9Nb2RlKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLmFnZW50LmNhbkVkaXRUaWxlKHRoaXMuaG92ZXJUaWxlLnJvdywgdGhpcy5ob3ZlclRpbGUuY29sKSkgcmV0dXJuO1xuXG4gICAgY29uc3QgeCA9IHRoaXMub3JpZ2luWCArIHRoaXMuaG92ZXJUaWxlLmNvbCAqIHRoaXMudGlsZVNpemU7XG4gICAgY29uc3QgeSA9IHRoaXMub3JpZ2luWSArIHRoaXMuaG92ZXJUaWxlLnJvdyAqIHRoaXMudGlsZVNpemU7XG4gICAgY29uc3QgY29sb3IgPVxuICAgICAgdGhpcy5hY3RpdmVUb29sID09PSAnYnJlYWRjcnVtYidcbiAgICAgICAgPyAweGZiYmYyNFxuICAgICAgICA6IHRoaXMuYWN0aXZlVG9vbCA9PT0gJ2NhdXRpb24nXG4gICAgICAgICAgPyAweGY4NzE3MVxuICAgICAgICAgIDogMHgzOGJkZjg7XG4gICAgZy5saW5lU3R5bGUoMi41LCBjb2xvciwgMC45KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHggKyAyLCB5ICsgMiwgdGhpcy50aWxlU2l6ZSAtIDQsIHRoaXMudGlsZVNpemUgLSA0LCA3KTtcbiAgfVxuXG4gIHB1YmxpYyBwZXJmb3JtU2luZ2xlU3RlcCgpOiBTdGVwUmVzdWx0IHtcbiAgICBjb25zdCByZXMgPSB0aGlzLmFnZW50LnN0ZXAoKTtcbiAgICB0aGlzLmhhbmRsZVN0ZXBWaXN1YWxzKHJlcyk7XG4gICAgdGhpcy5ldmVudHNCdXMuZW1pdCgnc3RlcENvbXBsZXRlZCcsIHJlcyk7XG4gICAgcmV0dXJuIHJlcztcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlU3RlcFZpc3VhbHMocmVzOiBTdGVwUmVzdWx0KTogdm9pZCB7XG4gICAgdGhpcy5kcmF3SGVhdG1hcEFuZEFycm93cygpO1xuXG4gICAgY29uc3QgZGVzdFBvcyA9IHRoaXMudGlsZUNlbnRlcihyZXMucm93LCByZXMuY29sKTtcbiAgICBpZiAocmVzLmVwaXNvZGVFbmRlZCkge1xuICAgICAgLy8gU25hcCBiYWNrIHRvIHN0YXJ0IGFmdGVyIHRyaWdnZXJpbmcgRlggYXQgdGhlIGV2ZW50IHRpbGVcbiAgICAgIGNvbnN0IHN0YXJ0UG9zID0gdGhpcy50aWxlQ2VudGVyKHRoaXMuYWdlbnQuYm90Um93LCB0aGlzLmFnZW50LmJvdENvbCk7XG4gICAgICB0aGlzLmJvdFZpc3VhbFggPSBzdGFydFBvcy54O1xuICAgICAgdGhpcy5ib3RWaXN1YWxZID0gc3RhcnRQb3MueTtcbiAgICAgIHRoaXMuYm90VGFyZ2V0WCA9IHN0YXJ0UG9zLng7XG4gICAgICB0aGlzLmJvdFRhcmdldFkgPSBzdGFydFBvcy55O1xuICAgICAgdGhpcy5ib3RUYXJnZXRBbmdsZSA9IEFDVElPTl9BTkdMRVNbdGhpcy5hZ2VudC5ib3RGYWNpbmddO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJvdFRhcmdldFggPSBkZXN0UG9zLng7XG4gICAgICB0aGlzLmJvdFRhcmdldFkgPSBkZXN0UG9zLnk7XG4gICAgICB0aGlzLmJvdFRhcmdldEFuZ2xlID0gQUNUSU9OX0FOR0xFU1t0aGlzLmFnZW50LmJvdEZhY2luZ107XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZm9ya2xpZnRTcHJpdGUgJiYgdGhpcy5hZ2VudC5mb3JrbGlmdCkge1xuICAgICAgY29uc3QgZmwgPSB0aGlzLmFnZW50LmZvcmtsaWZ0O1xuICAgICAgY29uc3QgZmxQb3MgPSB0aGlzLnRpbGVDZW50ZXIoZmwucm93LCBmbC5jb2wpO1xuICAgICAgdGhpcy5mbFRhcmdldFggPSBmbFBvcy54O1xuICAgICAgdGhpcy5mbFRhcmdldFkgPSBmbFBvcy55O1xuICAgICAgaWYgKHJlcy5lcGlzb2RlRW5kZWQpIHtcbiAgICAgICAgdGhpcy5mbFZpc3VhbFggPSBmbFBvcy54O1xuICAgICAgICB0aGlzLmZsVmlzdWFsWSA9IGZsUG9zLnk7XG4gICAgICB9XG4gICAgICBjb25zdCBuZXh0SWR4ID0gUGhhc2VyLk1hdGguQ2xhbXAoZmwuaW5kZXggKyBmbC5kaXIsIDAsIGZsLnBhdGgubGVuZ3RoIC0gMSk7XG4gICAgICBjb25zdCBkciA9IGZsLnBhdGhbbmV4dElkeF0ucm93IC0gZmwucm93O1xuICAgICAgY29uc3QgZGMgPSBmbC5wYXRoW25leHRJZHhdLmNvbCAtIGZsLmNvbDtcbiAgICAgIGlmIChkciAhPT0gMCB8fCBkYyAhPT0gMCkge1xuICAgICAgICB0aGlzLmZsVGFyZ2V0QW5nbGUgPSBNYXRoLmF0YW4yKGRyLCBkYyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuaXNEZW1vTW9kZSkgcmV0dXJuO1xuXG4gICAgaWYgKHJlcy5ldmVudCA9PT0gJ2dvYWwnKSB7XG4gICAgICB0aGlzLmxhYkF1ZGlvLnBsYXlEZWxpdmVyKCk7XG4gICAgICB0aGlzLmNvbmZldHRpRW1pdHRlci5leHBsb2RlKDI2LCBkZXN0UG9zLngsIGRlc3RQb3MueSk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KGRlc3RQb3MueCwgZGVzdFBvcy55IC0gMTAsICcrMzAgREVMSVZFUkVEIScsICcjMzRkMzk5Jyk7XG4gICAgfSBlbHNlIGlmIChyZXMuZXZlbnQgPT09ICdoYXphcmQnIHx8IHJlcy5ldmVudCA9PT0gJ2ZvcmtsaWZ0Jykge1xuICAgICAgdGhpcy5sYWJBdWRpby5wbGF5UGVuYWx0eSgpO1xuICAgICAgdGhpcy50cmlnZ2VyUmVkRmxhc2goKTtcbiAgICAgIHRoaXMuc3BhcmtFbWl0dGVyLmV4cGxvZGUoMTQsIGRlc3RQb3MueCwgZGVzdFBvcy55KTtcbiAgICAgIGNvbnN0IGxhYmVsID0gcmVzLmV2ZW50ID09PSAnZm9ya2xpZnQnID8gJy0xNSBGT1JLTElGVCEnIDogJy0xNSBTUElMTCEnO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChkZXN0UG9zLngsIGRlc3RQb3MueSAtIDEwLCBsYWJlbCwgJyNmODcxNzEnKTtcbiAgICB9IGVsc2UgaWYgKHJlcy5ldmVudCA9PT0gJ2NhdXRpb24nKSB7XG4gICAgICB0aGlzLmxhYkF1ZGlvLnBsYXlDYXV0aW9uKCk7XG4gICAgICB0aGlzLnRyaWdnZXJSZWRGbGFzaCgwLjE0KTtcbiAgICAgIGlmICh0aGlzLnNwZWVkIDw9IDIpIHtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChkZXN0UG9zLngsIGRlc3RQb3MueSAtIDgsICctNicsICcjZmNhNWE1Jyk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChyZXMuZXZlbnQgPT09ICdicmVhZGNydW1iJykge1xuICAgICAgaWYgKHRoaXMuc3BlZWQgPD0gMikge1xuICAgICAgICB0aGlzLmxhYkF1ZGlvLnBsYXlCcmVhZGNydW1iKCk7XG4gICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoZGVzdFBvcy54LCBkZXN0UG9zLnkgLSA4LCAnKzIuNScsICcjZmJiZjI0Jyk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChyZXMuZXZlbnQgPT09ICdtb3ZlJyAmJiB0aGlzLnNwZWVkIDw9IDIpIHtcbiAgICAgIHRoaXMubGFiQXVkaW8ucGxheVN0ZXAoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJSZWRGbGFzaChwZWFrQWxwaGEgPSAwLjI4KTogdm9pZCB7XG4gICAgdGhpcy5mbGFzaE92ZXJsYXkuc2V0QWxwaGEocGVha0FscGhhKTtcbiAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodGhpcy5mbGFzaE92ZXJsYXkpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLmZsYXNoT3ZlcmxheSxcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDI0MCxcbiAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nVGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIHRleHQsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc3Ryb2tlOiAnIzA2MTMxZicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMik7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdHh0LFxuICAgICAgeTogeSAtIDM0LFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogNjgwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gdHh0LmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlU2ltdWxhdGlvbihkdFNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuaXNEZW1vTW9kZSB8fCB0aGlzLmlzUnVubmluZztcbiAgICBpZiAoIWFjdGl2ZSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgc3RlcHNQZXJTZWMgPSB0aGlzLmlzRGVtb01vZGUgPyA1IDogNCAqIHRoaXMuc3BlZWQ7XG4gICAgdGhpcy5zdGVwQWNjdW0gKz0gZHRTZWNvbmRzICogc3RlcHNQZXJTZWM7XG5cbiAgICAvLyBDYXAgc3RlcHMgcGVyIHRpY2sgc28gZnJhbWUgc3RheXMgc21vb3RoIGF0IDYwZnBzXG4gICAgY29uc3QgbWF4QmF0Y2ggPSBNYXRoLm1pbihNYXRoLmZsb29yKHRoaXMuc3RlcEFjY3VtKSwgMTIpO1xuICAgIGlmIChtYXhCYXRjaCA+IDApIHtcbiAgICAgIHRoaXMuc3RlcEFjY3VtIC09IG1heEJhdGNoO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBtYXhCYXRjaDsgaSsrKSB7XG4gICAgICAgIHRoaXMucGVyZm9ybVNpbmdsZVN0ZXAoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4xKTtcbiAgICB0aGlzLnB1bHNlVGltZSArPSBkdDtcblxuICAgIHRoaXMuYWR2YW5jZVNpbXVsYXRpb24oZHQpO1xuXG4gICAgLy8gU21vb3RobHkgaW50ZXJwb2xhdGUgUS1Cb3QgcG9zaXRpb24gJiBmYWNpbmdcbiAgICBjb25zdCBsZXJwUmF0ZSA9IE1hdGgubWluKDEsIGR0ICogKHRoaXMuc3BlZWQgPj0gNSA/IDI4IDogMTYpKTtcbiAgICB0aGlzLmJvdFZpc3VhbFggPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5ib3RWaXN1YWxYLCB0aGlzLmJvdFRhcmdldFgsIGxlcnBSYXRlKTtcbiAgICB0aGlzLmJvdFZpc3VhbFkgPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5ib3RWaXN1YWxZLCB0aGlzLmJvdFRhcmdldFksIGxlcnBSYXRlKTtcbiAgICB0aGlzLnFib3RTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5ib3RWaXN1YWxYLCB0aGlzLmJvdFZpc3VhbFkpO1xuXG4gICAgY29uc3QgYW5nbGVEaWZmID0gUGhhc2VyLk1hdGguQW5nbGUuV3JhcCh0aGlzLmJvdFRhcmdldEFuZ2xlIC0gdGhpcy5xYm90U3ByaXRlLnJvdGF0aW9uKTtcbiAgICB0aGlzLnFib3RTcHJpdGUuc2V0Um90YXRpb24odGhpcy5xYm90U3ByaXRlLnJvdGF0aW9uICsgYW5nbGVEaWZmICogTWF0aC5taW4oMSwgZHQgKiAxOCkpO1xuXG4gICAgLy8gU3VidGxlIGJyZWF0aGluZyBwdWxzZSBvbiBnb2FsIGRvY2tcbiAgICBpZiAodGhpcy5nb2FsU3ByaXRlKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuOTUgKyBNYXRoLnNpbih0aGlzLnB1bHNlVGltZSAqIDMuMikgKiAwLjAzNTtcbiAgICAgIHRoaXMuZ29hbFNwcml0ZS5zZXREaXNwbGF5U2l6ZSh0aGlzLnRpbGVTaXplICogcHVsc2UsIHRoaXMudGlsZVNpemUgKiBwdWxzZSk7XG4gICAgfVxuXG4gICAgLy8gU21vb3RoIGZvcmtsaWZ0IGludGVycG9sYXRpb25cbiAgICBpZiAodGhpcy5mb3JrbGlmdFNwcml0ZSAmJiB0aGlzLmFnZW50LmZvcmtsaWZ0KSB7XG4gICAgICB0aGlzLmZsVmlzdWFsWCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLmZsVmlzdWFsWCwgdGhpcy5mbFRhcmdldFgsIGxlcnBSYXRlKTtcbiAgICAgIHRoaXMuZmxWaXN1YWxZID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuZmxWaXN1YWxZLCB0aGlzLmZsVGFyZ2V0WSwgbGVycFJhdGUpO1xuICAgICAgdGhpcy5mb3JrbGlmdFNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLmZsVmlzdWFsWCwgdGhpcy5mbFZpc3VhbFkpO1xuICAgICAgY29uc3QgZmxEaWZmID0gUGhhc2VyLk1hdGguQW5nbGUuV3JhcCh0aGlzLmZsVGFyZ2V0QW5nbGUgLSB0aGlzLmZvcmtsaWZ0U3ByaXRlLnJvdGF0aW9uKTtcbiAgICAgIHRoaXMuZm9ya2xpZnRTcHJpdGUuc2V0Um90YXRpb24odGhpcy5mb3JrbGlmdFNwcml0ZS5yb3RhdGlvbiArIGZsRGlmZiAqIE1hdGgubWluKDEsIGR0ICogMTYpKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgeyBDb25jZXB0RW50cnksIENvbmNlcHRJZCwgVHV0b3JpYWxTdGVwIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwW10gPSBbXG4gIHtcbiAgICB0aXRsZTogJ01lZXQgUS1Cb3QgJiBUaGUgRGVsaXZlcnkgRG9jaycsXG4gICAgYm9keTogJ1EtQm90IHN0YXJ0cyB3aXRoIGEgdG90YWxseSBibGFuayBicmFpbiEgSXRzIGpvYiBpcyB0byBsZWFybiBob3cgdG8gcmVhY2ggdGhlIGdsb3dpbmcgZ3JlZW4gRGVsaXZlcnkgRG9jayB3aGlsZSBhdm9pZGluZyByZWQgYmF0dGVyeSBzcGlsbHMuJyxcbiAgfSxcbiAge1xuICAgIHRpdGxlOiAnV2F0Y2ggVHJpYWwtYW5kLUVycm9yIExlYXJuaW5nJyxcbiAgICBib2R5OiAnUHJlc3MgUExBWSBvbiB0aGUgcmlnaHQgcGFuZWwgKG9yIGNsaWNrIE5leHQgYW5kIHdlIHdpbGwgc3RhcnQgaXQgZm9yIHlvdSkuIEF0IGZpcnN0IFEtQm90IHdhbmRlcnMgcmFuZG9tbHlcdTIwMTRldmVyeSBtaXN0YWtlIGFuZCBkZWxpdmVyeSB1cGRhdGVzIGl0cyBtZW1vcnkhJyxcbiAgfSxcbiAge1xuICAgIHRpdGxlOiAnUmVhZCB0aGUgR2xvd2luZyBRLUhlYXRtYXAnLFxuICAgIGJvZHk6ICdBcyBRLUJvdCBsZWFybnMsIGZsb29yIHRpbGVzIGdsb3cgY3lhbiBhbmQgZ3JlZW4gZm9yIGhpZ2gtdmFsdWUgc3BvdHMsIGFuZCByZWQgZm9yIGRhbmdlci4gR2xvd2luZyBhcnJvd3Mgc2hvdyBRLUJvdFxcJ3MgZmF2b3JpdGUgZGlyZWN0aW9uIG9uIGVhY2ggdGlsZS4nLFxuICB9LFxuICB7XG4gICAgdGl0bGU6ICdUdW5lIEFJIERpYWxzICYgUGxhY2UgUmV3YXJkcycsXG4gICAgYm9keTogJ09uY2UgUS1Cb3QgZmluZHMgdGhlIGdvYWwsIGxvd2VyIEN1cmlvc2l0eSAoRXBzaWxvbikgc28gaXQgdXNlcyBpdHMgYmVzdCByb3V0ZSEgWW91IGNhbiBhbHNvIGNsaWNrIGVtcHR5IHRpbGVzIHRvIHBsYWNlICtSZXdhcmQgYnJlYWRjcnVtYnMgb3IgLUNhdXRpb24gY29uZXMuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPENvbmNlcHRJZCwgQ29uY2VwdEVudHJ5PiA9IHtcbiAgZXhwbG9yYXRpb246IHtcbiAgICBpZDogJ2V4cGxvcmF0aW9uJyxcbiAgICB0YWc6ICdBSSBDb25jZXB0IFx1MjAyMiBFeHBsb3JhdGlvbiB2cy4gRXhwbG9pdGF0aW9uJyxcbiAgICB0aXRsZTogJ0N1cmlvc2l0eSAoRXBzaWxvbikgQmFsYW5jZXMgTGVhcm5pbmcgJiBXaW5uaW5nJyxcbiAgICBib2R5OiAnV2hlbiBDdXJpb3NpdHkgKEVwc2lsb24pIGlzIGhpZ2gsIFEtQm90IHRyaWVzIHJhbmRvbSBuZXcgbW92ZXMgdG8gZGlzY292ZXIgc2hvcnRjdXRzLiBXaGVuIEN1cmlvc2l0eSBpcyBsb3csIFEtQm90IHN0aWNrcyB0byB0aGUgYmVzdCBnbG93aW5nIGFycm93cyBpdCBhbHJlYWR5IGtub3dzLiBHcmVhdCBBSSB0cmFpbmVycyBzdGFydCBjdXJpb3VzLCB0aGVuIGRpYWwgQ3VyaW9zaXR5IGRvd24gb25jZSBhIGdyZWF0IHBhdGggaXMgZm91bmQhJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLXdvcmxkIGNvbm5lY3Rpb246IFZpZGVvIHN0cmVhbWluZyBhcHBzIGFuZCBhdXRvbm9tb3VzIGRlbGl2ZXJ5IGJvdHMgdXNlIEVwc2lsb24tR3JlZWR5IHN0cmF0ZWdpZXNcdTIwMTR0ZXN0aW5nIG5ldyByb3V0ZXMgb3IgcmVjb21tZW5kYXRpb25zIGEgc21hbGwgcGVyY2VudGFnZSBvZiB0aGUgdGltZSB3aGlsZSBtb3N0bHkgcGlja2luZyBwcm92ZW4gd2lubmVycy4nLFxuICB9LFxuICBxdGFibGU6IHtcbiAgICBpZDogJ3F0YWJsZScsXG4gICAgdGFnOiAnQUkgQ29uY2VwdCBcdTIwMjIgUS1UYWJsZSAmIFBvbGljeSBBcnJvd3MnLFxuICAgIHRpdGxlOiAnSW5zaWRlIFEtQm90XFwncyBHbG93aW5nIEJyYWluJyxcbiAgICBib2R5OiAnRXZlcnkgdGlsZSBzdG9yZXMgNCBcIlF1YWxpdHlcIiBzY29yZXMgKFVwLCBSaWdodCwgRG93biwgTGVmdCkgY2FsbGVkIGEgUS1UYWJsZS4gRWFjaCB0aW1lIFEtQm90IHJlYWNoZXMgdGhlIGdyZWVuIERlbGl2ZXJ5IERvY2sgKCszMCksIHRob3NlIHBvaW50cyByaXBwbGUgYmFja3dhcmQgdGlsZS1ieS10aWxlISBUaGUgZ2xvd2luZyBhcnJvdyBwb2ludHMgdG8gdGhlIGhpZ2hlc3Qtc2NvcmluZyBtb3ZlXHUyMDE0dGhhdFxcJ3MgUS1Cb3RcXCdzIGxlYXJuZWQgUG9saWN5LicsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC13b3JsZCBjb25uZWN0aW9uOiBXYXJlaG91c2UgbG9naXN0aWNzIHJvYm90cyBhbmQgZ2FtZS1wbGF5aW5nIEFJcyBidWlsZCB2YWx1ZSBtYXBzIGp1c3QgbGlrZSB0aGlzIHRvIHR1cm4gbWlsbGlvbnMgb2YgdGlueSB0cmlhbC1hbmQtZXJyb3Igc3RlcHMgaW50byBpbnN0YW50IHNwbGl0LXNlY29uZCBkZWNpc2lvbnMuJyxcbiAgfSxcbiAgcmV3YXJkX2hhY2tpbmc6IHtcbiAgICBpZDogJ3Jld2FyZF9oYWNraW5nJyxcbiAgICB0YWc6ICdBSSBDb25jZXB0IFx1MjAyMiBSZXdhcmQgU2hhcGluZyAmIFJld2FyZCBIYWNraW5nJyxcbiAgICB0aXRsZTogJ1dhdGNoIE91dCBmb3IgUmV3YXJkLUhhY2tpbmcgTG9vcHMhJyxcbiAgICBib2R5OiAnUGxhY2luZyBhICtSZXdhcmQgYnJlYWRjcnVtYiBjYW4gaGVscCBudWRnZSBRLUJvdCB0b3dhcmQgdGhlIGdvYWwuIEJ1dCBpZiB0d28gK1Jld2FyZCB0aWxlcyBzaXQgcmlnaHQgbmV4dCB0byBlYWNoIG90aGVyLCBRLUJvdCBtaWdodCBib3VuY2UgYmFjayBhbmQgZm9ydGggZm9yZXZlciBmYXJtaW5nIHBvaW50cyBpbnN0ZWFkIG9mIGRlbGl2ZXJpbmcgdGhlIHBhY2thZ2UhIFVzZSB0aGUgRXJhc2UgdG9vbCB0byByZW1vdmUgZGlzdHJhY3RpbmcgdHJhcHMuJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLXdvcmxkIGNvbm5lY3Rpb246IEFJIHNhZmV0eSBlbmdpbmVlcnMgY2FsbCB0aGlzIFwiUmV3YXJkIEhhY2tpbmcuXCIgSW4gcmVhbCBsYWJzLCBjbGVhbmluZyByb2JvdHMgcmV3YXJkZWQgZm9yIHBpY2tpbmcgdXAgZHVzdCBoYXZlIHRyaWVkIGR1bXBpbmcgZHVzdCBiYWNrIG91dCBqdXN0IHRvIGNsZWFuIGl0IGFnYWluISBEZXNpZ25pbmcgY2xlYW4gcmV3YXJkcyBpcyBhIGNvcmUgQUkgc2tpbGwuJyxcbiAgfSxcbiAgZHluYW1pY19vYnN0YWNsZXM6IHtcbiAgICBpZDogJ2R5bmFtaWNfb2JzdGFjbGVzJyxcbiAgICB0YWc6ICdBSSBDb25jZXB0IFx1MjAyMiBEeW5hbWljIE9ic3RhY2xlcycsXG4gICAgdGl0bGU6ICdBZGFwdGluZyB0byBhIE1vdmluZyBGb3JrbGlmdCcsXG4gICAgYm9keTogJ0EgeWVsbG93IGF1dG9ub21vdXMgZm9ya2xpZnQgbm93IHBhdHJvbHMgYmFjayBhbmQgZm9ydGghIEJlY2F1c2UgaXQgbW92ZXMgb24gYSBzdGVhZHkgbG9vcCwgc3RlcHBpbmcgaW50byBpdHMgbGFuZSBpcyByaXNreS4gVHJ5IHBsYWNpbmcgLUNhdXRpb24gY29uZXMgdG8gd2FybiBRLUJvdCBhd2F5IGZyb20gZGFuZ2VyIHpvbmVzLCBvciBsZXQgUS1Cb3QgbGVhcm4gYSBzYWZlIGJ5cGFzcyByb3V0ZS4nLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtd29ybGQgY29ubmVjdGlvbjogTW9kZXJuIGZ1bGZpbGxtZW50IGNlbnRlcnMgaGF2ZSBodW5kcmVkcyBvZiByb2JvdHMgc2hhcmluZyBhaXNsZXMgd2l0aCBodW1hbi1kcml2ZW4gZm9ya2xpZnRzLiBBSSBwbGFubmVycyBjb21iaW5lIHNhZmV0eSB6b25lcyB3aXRoIGxlYXJuZWQgcG9saWNpZXMgdG8gYXZvaWQgY29sbGlzaW9ucy4nLFxuICB9LFxuICByZWFsX3dvcmxkOiB7XG4gICAgaWQ6ICdyZWFsX3dvcmxkJyxcbiAgICB0YWc6ICdSZWFsLVdvcmxkIEFJIFx1MjAyMiBGdXR1cmUgUGxhbm5pbmcgKEdhbW1hKScsXG4gICAgdGl0bGU6ICdTaG9ydC1UZXJtIHZzLiBMb25nLVRlcm0gVGhpbmtpbmcnLFxuICAgIGJvZHk6ICdGdXR1cmUgUGxhbm5pbmcgKEdhbW1hKSBjb250cm9scyBob3cgbXVjaCBRLUJvdCBjYXJlcyBhYm91dCByZXdhcmRzIG1hbnkgc3RlcHMgYXdheS4gV2l0aCBsb3cgR2FtbWEgKDAuMyksIFEtQm90IG9ubHkgY2FyZXMgYWJvdXQgdGhlIHZlcnkgbmV4dCBzdGVwLiBXaXRoIGhpZ2ggR2FtbWEgKDAuOSspLCBRLUJvdCBoYXBwaWx5IHRha2VzIGEgbG9uZ2VyIHNhZmUgZGV0b3VyIHRvIGVhcm4gdGhlIGJpZyBEZWxpdmVyeSBEb2NrIHJld2FyZCEnLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtd29ybGQgY29ubmVjdGlvbjogU2VsZi1kcml2aW5nIGNhcnMsIHNtYXJ0IHBvd2VyIGdyaWRzLCBhbmQgZmluYW5jaWFsIHBsYW5uZXJzIGFsbCB1c2UgZGlzY291bnQgZmFjdG9ycyAoR2FtbWEpIHRvIGJhbGFuY2UgaW1tZWRpYXRlIGNvbWZvcnQgYWdhaW5zdCBsb25nLXRlcm0gc2FmZXR5IGFuZCBlZmZpY2llbmN5LicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfT1JERVI6IENvbmNlcHRJZFtdID0gW1xuICAncXRhYmxlJyxcbiAgJ2V4cGxvcmF0aW9uJyxcbiAgJ3Jld2FyZF9oYWNraW5nJyxcbiAgJ2R5bmFtaWNfb2JzdGFjbGVzJyxcbiAgJ3JlYWxfd29ybGQnLFxuXTtcbiIsICJpbXBvcnQgeyBDT05DRVBUUywgR0xPU1NBUllfT1JERVIsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi4vY29uY2VwdHMnO1xuaW1wb3J0IHsgTEVWRUxTIH0gZnJvbSAnLi4vbGV2ZWxzJztcbmltcG9ydCB7IENvbmNlcHRJZCwgR2FtZVN0YXRlU25hcHNob3QsIFRvb2xUeXBlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZENhbGxiYWNrcyB7XG4gIG9uU3RhcnRHYW1lOiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdExldmVsOiAoaW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25Ub2dnbGVQbGF5OiAoKSA9PiB2b2lkO1xuICBvblN0ZXBPbmNlOiAoKSA9PiB2b2lkO1xuICBvblJlc2V0UTogKCkgPT4gdm9pZDtcbiAgb25TZXRTcGVlZDogKHNwZWVkOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uU2V0RXBzaWxvbjogKGVwczogbnVtYmVyKSA9PiB2b2lkO1xuICBvblNldEdhbW1hOiAoZ2FtbWE6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TZWxlY3RUb29sOiAodG9vbDogVG9vbFR5cGUpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25UdXRvcmlhbFN0YXJ0U2ltOiAoKSA9PiB2b2lkO1xuICBvbk1vZGFsUGF1c2U6IChwYXVzZWQ6IGJvb2xlYW4pID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBjYjogSHVkQ2FsbGJhY2tzO1xuXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB1aUxheWVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBsZXZlbFBpbGxzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0RXBpc29kZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdERlbGl2ZXJpZXM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRTdGVwczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdE1hc3Rlcnk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG9iamVjdGl2ZVN0cmlwOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0dXNUb2FzdDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBidG5QbGF5UGF1c2U6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHNwZWVkTGFiZWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNwZWVkQnV0dG9uczogTm9kZUxpc3RPZjxIVE1MQnV0dG9uRWxlbWVudD47XG5cbiAgcHJpdmF0ZSBzbGlkZXJFcHNpbG9uOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHZhbEVwc2lsb246IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNsaWRlckdhbW1hOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHZhbEdhbW1hOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHRvb2xCdXR0b25zOiBOb2RlTGlzdE9mPEhUTUxCdXR0b25FbGVtZW50PjtcbiAgcHJpdmF0ZSBidWRnZXRCcmVhZGNydW1iOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidWRnZXRDYXV0aW9uOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHR1dG9yaWFsQ2FyZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0U3RlcEJhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0Qm9keTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0UHJldjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0TmV4dDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBtb2RhbEJhY2tkcm9wOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbENvbnRlbnQ6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMDtcbiAgcHJpdmF0ZSB0dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogSHVkQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYiA9IGNhbGxiYWNrcztcblxuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy51aUxheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLWxheWVyJykhO1xuICAgIHRoaXMubGV2ZWxQaWxscyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZXZlbC1waWxscycpITtcbiAgICB0aGlzLnN0YXRFcGlzb2RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtZXBpc29kZScpITtcbiAgICB0aGlzLnN0YXREZWxpdmVyaWVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtZGVsaXZlcmllcycpITtcbiAgICB0aGlzLnN0YXRTdGVwcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXN0ZXBzJykhO1xuICAgIHRoaXMuc3RhdE1hc3RlcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1tYXN0ZXJ5JykhO1xuICAgIHRoaXMub2JqZWN0aXZlU3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb2JqZWN0aXZlLXN0cmlwJykhO1xuICAgIHRoaXMuc3RhdHVzVG9hc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdHVzLXRvYXN0JykhO1xuXG4gICAgdGhpcy5idG5QbGF5UGF1c2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktcGF1c2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnNwZWVkTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3BlZWQtbGFiZWwnKSE7XG4gICAgdGhpcy5zcGVlZEJ1dHRvbnMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcuYnRuLXNwZWVkJyk7XG5cbiAgICB0aGlzLnNsaWRlckVwc2lsb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLWVwc2lsb24nKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMudmFsRXBzaWxvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtZXBzaWxvbicpITtcbiAgICB0aGlzLnNsaWRlckdhbW1hID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1nYW1tYScpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgdGhpcy52YWxHYW1tYSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtZ2FtbWEnKSE7XG5cbiAgICB0aGlzLnRvb2xCdXR0b25zID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLmJ0bi10b29sJyk7XG4gICAgdGhpcy5idWRnZXRCcmVhZGNydW1iID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J1ZGdldC1icmVhZGNydW1iJykhO1xuICAgIHRoaXMuYnVkZ2V0Q2F1dGlvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidWRnZXQtY2F1dGlvbicpITtcblxuICAgIHRoaXMudHV0b3JpYWxDYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWNhcmQnKSE7XG4gICAgdGhpcy50dXRTdGVwQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtYmFkZ2UnKSE7XG4gICAgdGhpcy50dXRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtdGl0bGUnKSE7XG4gICAgdGhpcy50dXRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1ib2R5JykhO1xuICAgIHRoaXMudHV0UHJldiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtcHJldicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMudHV0TmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJhY2tkcm9wJykhO1xuICAgIHRoaXMubW9kYWxDb250ZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWNvbnRlbnQnKSE7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtZ2FtZScpITtcbiAgICBzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdGFydEdhbWUoKSk7XG5cbiAgICB0aGlzLmJ0blBsYXlQYXVzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVQbGF5KCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RlcCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdGVwT25jZSgpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0LXEnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uUmVzZXRRKCkpO1xuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLm9wZW5HbG9zc2FyeSgpKTtcblxuICAgIHRoaXMuc3BlZWRCdXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBzcCA9IE51bWJlcihidG4uZGF0YXNldC5zcGVlZCB8fCAxKTtcbiAgICAgICAgdGhpcy5jYi5vblNldFNwZWVkKHNwKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zbGlkZXJFcHNpbG9uLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgY29uc3QgZXBzID0gTnVtYmVyKHRoaXMuc2xpZGVyRXBzaWxvbi52YWx1ZSkgLyAxMDA7XG4gICAgICB0aGlzLmNiLm9uU2V0RXBzaWxvbihlcHMpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zbGlkZXJHYW1tYS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IGcgPSBOdW1iZXIodGhpcy5zbGlkZXJHYW1tYS52YWx1ZSkgLyAxMDA7XG4gICAgICB0aGlzLmNiLm9uU2V0R2FtbWEoZyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnRvb2xCdXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB0b29sID0gKGJ0bi5kYXRhc2V0LnRvb2wgfHwgJ2JyZWFkY3J1bWInKSBhcyBUb29sVHlwZTtcbiAgICAgICAgdGhpcy5jYi5vblNlbGVjdFRvb2wodG9vbCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtc2tpcCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2xvc2VUdXRvcmlhbCgpKTtcbiAgICB0aGlzLnR1dFByZXYuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPiAwKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwLS07XG4gICAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICB0aGlzLnR1dE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDEpIHtcbiAgICAgICAgdGhpcy5jYi5vblR1dG9yaWFsU3RhcnRTaW0oKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXArKztcbiAgICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jbG9zZVR1dG9yaWFsKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBVcGRhdGUgdG91Y2gtZnJpZW5kbHkgY29weSBvbiBjb2Fyc2UgcG9pbnRlcnNcbiAgICBpZiAod2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzKSB7XG4gICAgICBjb25zdCB0aXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGFsZXR0ZS10aXAnKTtcbiAgICAgIGlmICh0aXApIHRpcC50ZXh0Q29udGVudCA9ICdUYXAgYW55IGVtcHR5IGZsb29yIHRpbGUgdG8gcGxhY2Ugb3IgcmVtb3ZlIHJld2FyZHMuJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd0dhbWVwbGF5KCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudWlMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnR1dG9yaWFsQ2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLm9iamVjdGl2ZVN0cmlwLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZVR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnR1dG9yaWFsQ2FyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm9iamVjdGl2ZVN0cmlwLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBdO1xuICAgIHRoaXMudHV0U3RlcEJhZGdlLnRleHRDb250ZW50ID0gYFNURVAgJHt0aGlzLnR1dG9yaWFsU3RlcCArIDF9IE9GICR7VFVUT1JJQUxfU1RFUFMubGVuZ3RofWA7XG4gICAgdGhpcy50dXRUaXRsZS50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgdGhpcy50dXRCb2R5LnRleHRDb250ZW50ID0gc3RlcC5ib2R5O1xuICAgIHRoaXMudHV0UHJldi5zdHlsZS52aXNpYmlsaXR5ID0gdGhpcy50dXRvcmlhbFN0ZXAgPT09IDAgPyAnaGlkZGVuJyA6ICd2aXNpYmxlJztcbiAgICB0aGlzLnR1dE5leHQudGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPT09IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEgPyAnU3RhcnQgRXhwZXJpbWVudGluZyEnIDogJ05leHQnO1xuICB9XG5cbiAgcHVibGljIHNob3dUb2FzdChtc2c6IHN0cmluZywgdmFyaWFudDogJ3dhcm4nIHwgJ2dvb2QnIHwgJ2RhbmdlcicgPSAnd2FybicsIGR1cmF0aW9uTXMgPSA0NTAwKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0dXNUb2FzdC50ZXh0Q29udGVudCA9IG1zZztcbiAgICB0aGlzLnN0YXR1c1RvYXN0LmNsYXNzTmFtZSA9IHZhcmlhbnQ7XG4gICAgdGhpcy5zdGF0dXNUb2FzdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5zdGF0dXNUb2FzdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9LCBkdXJhdGlvbk1zKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93Q29uY2VwdE1vZGFsKGlkOiBDb25jZXB0SWQpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gQ09OQ0VQVFNbaWRdO1xuICAgIGlmICghYykgcmV0dXJuO1xuICAgIHRoaXMuY2Iub25Nb2RhbFBhdXNlKHRydWUpO1xuICAgIHRoaXMubW9kYWxDb250ZW50LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC10YWdcIj4ke2MudGFnfTwvZGl2PlxuICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2MudGl0bGV9PC9oMj5cbiAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPiR7Yy5ib2R5fTwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1yZWFsd29ybGRcIj48c3Ryb25nPlJlYWwtV29ybGQgQUk6PC9zdHJvbmc+ICR7Yy5yZWFsV29ybGQucmVwbGFjZSgvXlJlYWwtd29ybGQgY29ubmVjdGlvbjpcXHMqL2ksICcnKX08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJidG4tbW9kYWwtY2xvc2VcIiBjbGFzcz1cImJ0bi1zbS1wcmltYXJ5XCI+R290IGl0ITwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tb2RhbC1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2xvc2VNb2RhbCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93TGV2ZWxDb21wbGV0ZU1vZGFsKGxldmVsSW5kZXg6IG51bWJlciwgYXZnU3RlcHM6IG51bWJlciB8IG51bGwsIGhhc05leHQ6IGJvb2xlYW4sIG9uTmV4dDogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIGNvbnN0IGx2bCA9IExFVkVMU1tsZXZlbEluZGV4XTtcbiAgICB0aGlzLmNiLm9uTW9kYWxQYXVzZSh0cnVlKTtcbiAgICB0aGlzLm1vZGFsQ29udGVudC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtdGFnXCIgc3R5bGU9XCJjb2xvcjogdmFyKC0tZW1lcmFsZCk7IGJvcmRlci1jb2xvcjogcmdiYSg1MiwyMTEsMTUzLDAuNDUpOyBiYWNrZ3JvdW5kOiByZ2JhKDUyLDIxMSwxNTMsMC4xNCk7XCI+V2FyZWhvdXNlIE1hc3RlcmVkITwvZGl2PlxuICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2x2bC5uYW1lfSBDb252ZXJnZWQhPC9oMj5cbiAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICBBd2Vzb21lIHRyYWluaW5nISBRLUJvdCBsZWFybmVkIGEgcmVsaWFibGUsIHNhZmUgZGVsaXZlcnkgcG9saWN5IGF2ZXJhZ2luZ1xuICAgICAgICA8c3Ryb25nPiR7YXZnU3RlcHMgPz8gbHZsLnRhcmdldFN0ZXBzfSBzdGVwczwvc3Ryb25nPiBwZXIgZGVsaXZlcnkuXG4gICAgICA8L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtcmVhbHdvcmxkXCI+XG4gICAgICAgIDxzdHJvbmc+UmVhbC1Xb3JsZCBBSSBDb25uZWN0aW9uOjwvc3Ryb25nPiBKdXN0IGxpa2UgcmVhbCBmdWxmaWxsbWVudCBjZW50ZXIgcm9ib3RzLCB5b3VyIFEtQm90IHR1cm5lZCB0cmlhbC1hbmQtZXJyb3IgZXhwZXJpZW5jZSBpbnRvIGEgZmFzdCwgcmVwZWF0YWJsZSBwb2xpY3khXG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJidG4tc3RheS1sYWJcIiBjbGFzcz1cImJ0bi1naG9zdFwiPktlZXAgRXhwZXJpbWVudGluZzwvYnV0dG9uPlxuICAgICAgICAke2hhc05leHQgPyAnPGJ1dHRvbiBpZD1cImJ0bi1uZXh0LWxldmVsXCIgY2xhc3M9XCJidG4tc20tcHJpbWFyeVwiPk5leHQgV2FyZWhvdXNlICZyYXJyOzwvYnV0dG9uPicgOiAnPGJ1dHRvbiBpZD1cImJ0bi1uZXh0LWxldmVsXCIgY2xhc3M9XCJidG4tc20tcHJpbWFyeVwiPlBsYXkgQWdhaW48L2J1dHRvbj4nfVxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGF5LWxhYicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2xvc2VNb2RhbCgpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtbGV2ZWwnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIG9uTmV4dCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIG9wZW5HbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmNiLm9uTW9kYWxQYXVzZSh0cnVlKTtcbiAgICBjb25zdCBpdGVtc0h0bWwgPSBHTE9TU0FSWV9PUkRFUi5tYXAoKGlkKSA9PiB7XG4gICAgICBjb25zdCBjID0gQ09OQ0VQVFNbaWRdO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW1cIj5cbiAgICAgICAgICA8aDQ+JHtjLnRpdGxlfTwvaDQ+XG4gICAgICAgICAgPHA+JHtjLmJvZHl9PC9wPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfSkuam9pbignJyk7XG5cbiAgICB0aGlzLm1vZGFsQ29udGVudC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtdGFnXCI+Sy0xMiBBSSBUcmFpbmVyIEd1aWRlPC9kaXY+XG4gICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlJlaW5mb3JjZW1lbnQgTGVhcm5pbmcgR2xvc3Nhcnk8L2gyPlxuICAgICAgJHtpdGVtc0h0bWx9XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLW1vZGFsLWNsb3NlXCIgY2xhc3M9XCJidG4tc20tcHJpbWFyeVwiPkJhY2sgdG8gTGFiPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1vZGFsLWNsb3NlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jbG9zZU1vZGFsKCkpO1xuICB9XG5cbiAgcHVibGljIGNsb3NlTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY2Iub25Nb2RhbFBhdXNlKGZhbHNlKTtcbiAgfVxuXG4gIHB1YmxpYyBpc01vZGFsT3BlbigpOiBib29sZWFuIHtcbiAgICByZXR1cm4gIXRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHN5bmMoc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90LCBpc011dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgLy8gTGV2ZWwgcGlsbHNcbiAgICBpZiAodGhpcy5sZXZlbFBpbGxzLmNoaWxkRWxlbWVudENvdW50ICE9PSBMRVZFTFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmxldmVsUGlsbHMuaW5uZXJIVE1MID0gJyc7XG4gICAgICBMRVZFTFMuZm9yRWFjaCgobHZsLCBpZHgpID0+IHtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSAnbGV2ZWwtcGlsbCc7XG4gICAgICAgIGJ0bi5kYXRhc2V0LmlkeCA9IFN0cmluZyhpZHgpO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU2VsZWN0TGV2ZWwoaWR4KSk7XG4gICAgICAgIHRoaXMubGV2ZWxQaWxscy5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgQXJyYXkuZnJvbSh0aGlzLmxldmVsUGlsbHMuY2hpbGRyZW4pLmZvckVhY2goKGVsLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGVsIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgICAgY29uc3QgY29tcGxldGVkID0gc3RhdGUuY29tcGxldGVkTGV2ZWxzLmluY2x1ZGVzKGlkeCk7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBjb21wbGV0ZWQgPyBgTCR7aWR4ICsgMX0gXHUyNzEzYCA6IGBMJHtpZHggKyAxfWA7XG4gICAgICBidG4udGl0bGUgPSBMRVZFTFNbaWR4XS5uYW1lO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGlkeCA9PT0gc3RhdGUubGV2ZWxJbmRleCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnY29tcGxldGVkJywgY29tcGxldGVkKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc3RhdEVwaXNvZGUudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuZXBpc29kZSk7XG4gICAgdGhpcy5zdGF0RGVsaXZlcmllcy50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5kZWxpdmVyaWVzKTtcbiAgICB0aGlzLnN0YXRTdGVwcy50ZXh0Q29udGVudCA9IHN0YXRlLmF2Z1N0ZXBzICE9PSBudWxsID8gU3RyaW5nKHN0YXRlLmF2Z1N0ZXBzKSA6ICctLSc7XG4gICAgdGhpcy5zdGF0TWFzdGVyeS50ZXh0Q29udGVudCA9IGAke3N0YXRlLm1hc3RlcnlDb3VudH0vJHtzdGF0ZS5yZXF1aXJlZE1hc3Rlcnl9YDtcbiAgICB0aGlzLnN0YXRNYXN0ZXJ5LmNsYXNzTmFtZSA9IGBzdGF0LXZhbCAke3N0YXRlLm1hc3RlcnlDb3VudCA+PSBzdGF0ZS5yZXF1aXJlZE1hc3RlcnkgPyAnZ29vZCcgOiAnd2Fybid9YDtcblxuICAgIGNvbnN0IGx2bCA9IExFVkVMU1tzdGF0ZS5sZXZlbEluZGV4XTtcbiAgICB0aGlzLm9iamVjdGl2ZVN0cmlwLmlubmVySFRNTCA9IGA8c3Ryb25nPkxldmVsICR7bHZsLmlkfTogJHtsdmwubmFtZX08L3N0cm9uZz4gXHUyMDE0ICR7bHZsLm9iamVjdGl2ZVRleHR9YDtcblxuICAgIC8vIFBsYXkvUGF1c2VcbiAgICB0aGlzLmJ0blBsYXlQYXVzZS50ZXh0Q29udGVudCA9IHN0YXRlLnJ1bm5pbmcgPyAnUGF1c2UnIDogJ1BsYXknO1xuICAgIHRoaXMuYnRuUGxheVBhdXNlLmNsYXNzTmFtZSA9IGBidG4tc2ltICR7c3RhdGUucnVubmluZyA/ICdwbGF5LWFjdGl2ZScgOiAncGF1c2VkLWN0YSd9YDtcblxuICAgIC8vIFNwZWVkXG4gICAgdGhpcy5zcGVlZExhYmVsLnRleHRDb250ZW50ID0gYCR7c3RhdGUuc3BlZWR9eGA7XG4gICAgdGhpcy5zcGVlZEJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgTnVtYmVyKGJ0bi5kYXRhc2V0LnNwZWVkKSA9PT0gc3RhdGUuc3BlZWQpO1xuICAgIH0pO1xuXG4gICAgLy8gU2xpZGVyc1xuICAgIGNvbnN0IGVwc1BjdCA9IE1hdGgucm91bmQoc3RhdGUuZXBzaWxvbiAqIDEwMCk7XG4gICAgaWYgKE51bWJlcih0aGlzLnNsaWRlckVwc2lsb24udmFsdWUpICE9PSBlcHNQY3QpIHtcbiAgICAgIHRoaXMuc2xpZGVyRXBzaWxvbi52YWx1ZSA9IFN0cmluZyhlcHNQY3QpO1xuICAgIH1cbiAgICB0aGlzLnZhbEVwc2lsb24udGV4dENvbnRlbnQgPSBgJHtlcHNQY3R9JWA7XG5cbiAgICBjb25zdCBnYW1tYUludCA9IE1hdGgucm91bmQoc3RhdGUuZ2FtbWEgKiAxMDApO1xuICAgIGlmIChOdW1iZXIodGhpcy5zbGlkZXJHYW1tYS52YWx1ZSkgIT09IGdhbW1hSW50KSB7XG4gICAgICB0aGlzLnNsaWRlckdhbW1hLnZhbHVlID0gU3RyaW5nKGdhbW1hSW50KTtcbiAgICB9XG4gICAgdGhpcy52YWxHYW1tYS50ZXh0Q29udGVudCA9IHN0YXRlLmdhbW1hLnRvRml4ZWQoMik7XG5cbiAgICAvLyBUb29sc1xuICAgIHRoaXMuYnVkZ2V0QnJlYWRjcnVtYi50ZXh0Q29udGVudCA9IGAke3N0YXRlLmJyZWFkY3J1bWJzTGVmdH0gbGVmdGA7XG4gICAgdGhpcy5idWRnZXRDYXV0aW9uLnRleHRDb250ZW50ID0gYCR7c3RhdGUuY2F1dGlvbnNMZWZ0fSBsZWZ0YDtcbiAgICB0aGlzLnRvb2xCdXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgY29uc3QgdCA9IGJ0bi5kYXRhc2V0LnRvb2wgYXMgVG9vbFR5cGU7XG4gICAgICBidG4uY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlLWJyZWFkY3J1bWInLCAnYWN0aXZlLWNhdXRpb24nLCAnYWN0aXZlLWVyYXNlJyk7XG4gICAgICBpZiAodCA9PT0gc3RhdGUuYWN0aXZlVG9vbCkge1xuICAgICAgICBidG4uY2xhc3NMaXN0LmFkZChgYWN0aXZlLSR7dH1gKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IGlzTXV0ZWQgPyAnTXV0ZWQnIDogJ1NGWCBPbic7XG5cbiAgICAvLyBIaWRlIHR1dG9yaWFsIGNhcmQgaWYgbW9kYWwgaXMgb3BlbiBzbyB0aGV5IG5ldmVyIG92ZXJsYXBcbiAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgdGhpcy50dXRvcmlhbENhcmQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdGhpcy5pc01vZGFsT3BlbigpKTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFDaEUsU0FBUSxRQUFRLEdBQUcsSUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEdBQUcsUUFBUTtBQUUzRCxlQUFPO0FBQUEsTUFDVDtBQVNBLGVBQVMsV0FBVyxTQUFTLEtBQUs7QUFDaEMsWUFBSSxFQUFFLFFBQVEsaUJBQWlCLEVBQUcsU0FBUSxVQUFVLElBQUksT0FBTztBQUFBLFlBQzFELFFBQU8sUUFBUSxRQUFRLEdBQUc7QUFBQSxNQUNqQztBQVNBLGVBQVNBLGdCQUFlO0FBQ3RCLGFBQUssVUFBVSxJQUFJLE9BQU87QUFDMUIsYUFBSyxlQUFlO0FBQUEsTUFDdEI7QUFTQSxNQUFBQSxjQUFhLFVBQVUsYUFBYSxTQUFTLGFBQWE7QUFDeEQsWUFBSSxRQUFRLENBQUMsR0FDVCxRQUNBO0FBRUosWUFBSSxLQUFLLGlCQUFpQixFQUFHLFFBQU87QUFFcEMsYUFBSyxRQUFTLFNBQVMsS0FBSyxTQUFVO0FBQ3BDLGNBQUksSUFBSSxLQUFLLFFBQVEsSUFBSSxFQUFHLE9BQU0sS0FBSyxTQUFTLEtBQUssTUFBTSxDQUFDLElBQUksSUFBSTtBQUFBLFFBQ3RFO0FBRUEsWUFBSSxPQUFPLHVCQUF1QjtBQUNoQyxpQkFBTyxNQUFNLE9BQU8sT0FBTyxzQkFBc0IsTUFBTSxDQUFDO0FBQUEsUUFDMUQ7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVNBLE1BQUFBLGNBQWEsVUFBVSxZQUFZLFNBQVMsVUFBVSxPQUFPO0FBQzNELFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUSxPQUNoQyxXQUFXLEtBQUssUUFBUSxHQUFHO0FBRS9CLFlBQUksQ0FBQyxTQUFVLFFBQU8sQ0FBQztBQUN2QixZQUFJLFNBQVMsR0FBSSxRQUFPLENBQUMsU0FBUyxFQUFFO0FBRXBDLGlCQUFTLElBQUksR0FBRyxJQUFJLFNBQVMsUUFBUSxLQUFLLElBQUksTUFBTSxDQUFDLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDbEUsYUFBRyxDQUFDLElBQUksU0FBUyxDQUFDLEVBQUU7QUFBQSxRQUN0QjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLGdCQUFnQixTQUFTLGNBQWMsT0FBTztBQUNuRSxZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVEsT0FDaEMsWUFBWSxLQUFLLFFBQVEsR0FBRztBQUVoQyxZQUFJLENBQUMsVUFBVyxRQUFPO0FBQ3ZCLFlBQUksVUFBVSxHQUFJLFFBQU87QUFDekIsZUFBTyxVQUFVO0FBQUEsTUFDbkI7QUFTQSxNQUFBQSxjQUFhLFVBQVUsT0FBTyxTQUFTLEtBQUssT0FBTyxJQUFJLElBQUksSUFBSSxJQUFJLElBQUk7QUFDckUsWUFBSSxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxLQUFLLFFBQVEsR0FBRyxFQUFHLFFBQU87QUFFL0IsWUFBSSxZQUFZLEtBQUssUUFBUSxHQUFHLEdBQzVCLE1BQU0sVUFBVSxRQUNoQixNQUNBO0FBRUosWUFBSSxVQUFVLElBQUk7QUFDaEIsY0FBSSxVQUFVLEtBQU0sTUFBSyxlQUFlLE9BQU8sVUFBVSxJQUFJLFFBQVcsSUFBSTtBQUU1RSxrQkFBUSxLQUFLO0FBQUEsWUFDWCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxPQUFPLEdBQUc7QUFBQSxZQUNyRCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLEVBQUUsR0FBRztBQUFBLFlBQ3pELEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxFQUFFLEdBQUc7QUFBQSxZQUM3RCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLElBQUksSUFBSSxFQUFFLEdBQUc7QUFBQSxZQUNqRSxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLElBQUksSUFBSSxJQUFJLEVBQUUsR0FBRztBQUFBLFlBQ3JFLEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxJQUFJLElBQUksSUFBSSxFQUFFLEdBQUc7QUFBQSxVQUMzRTtBQUVBLGVBQUssSUFBSSxHQUFHLE9BQU8sSUFBSSxNQUFNLE1BQUssQ0FBQyxHQUFHLElBQUksS0FBSyxLQUFLO0FBQ2xELGlCQUFLLElBQUksQ0FBQyxJQUFJLFVBQVUsQ0FBQztBQUFBLFVBQzNCO0FBRUEsb0JBQVUsR0FBRyxNQUFNLFVBQVUsU0FBUyxJQUFJO0FBQUEsUUFDNUMsT0FBTztBQUNMLGNBQUksU0FBUyxVQUFVLFFBQ25CO0FBRUosZUFBSyxJQUFJLEdBQUcsSUFBSSxRQUFRLEtBQUs7QUFDM0IsZ0JBQUksVUFBVSxDQUFDLEVBQUUsS0FBTSxNQUFLLGVBQWUsT0FBTyxVQUFVLENBQUMsRUFBRSxJQUFJLFFBQVcsSUFBSTtBQUVsRixvQkFBUSxLQUFLO0FBQUEsY0FDWCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxPQUFPO0FBQUc7QUFBQSxjQUNwRCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxTQUFTLEVBQUU7QUFBRztBQUFBLGNBQ3hELEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSSxFQUFFO0FBQUc7QUFBQSxjQUM1RCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxTQUFTLElBQUksSUFBSSxFQUFFO0FBQUc7QUFBQSxjQUNoRTtBQUNFLG9CQUFJLENBQUMsS0FBTSxNQUFLLElBQUksR0FBRyxPQUFPLElBQUksTUFBTSxNQUFLLENBQUMsR0FBRyxJQUFJLEtBQUssS0FBSztBQUM3RCx1QkFBSyxJQUFJLENBQUMsSUFBSSxVQUFVLENBQUM7QUFBQSxnQkFDM0I7QUFFQSwwQkFBVSxDQUFDLEVBQUUsR0FBRyxNQUFNLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSTtBQUFBLFlBQ3BEO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVdBLE1BQUFBLGNBQWEsVUFBVSxLQUFLLFNBQVMsR0FBRyxPQUFPLElBQUksU0FBUztBQUMxRCxlQUFPLFlBQVksTUFBTSxPQUFPLElBQUksU0FBUyxLQUFLO0FBQUEsTUFDcEQ7QUFXQSxNQUFBQSxjQUFhLFVBQVUsT0FBTyxTQUFTLEtBQUssT0FBTyxJQUFJLFNBQVM7QUFDOUQsZUFBTyxZQUFZLE1BQU0sT0FBTyxJQUFJLFNBQVMsSUFBSTtBQUFBLE1BQ25EO0FBWUEsTUFBQUEsY0FBYSxVQUFVLGlCQUFpQixTQUFTLGVBQWUsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN4RixZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLEtBQUssUUFBUSxHQUFHLEVBQUcsUUFBTztBQUMvQixZQUFJLENBQUMsSUFBSTtBQUNQLHFCQUFXLE1BQU0sR0FBRztBQUNwQixpQkFBTztBQUFBLFFBQ1Q7QUFFQSxZQUFJLFlBQVksS0FBSyxRQUFRLEdBQUc7QUFFaEMsWUFBSSxVQUFVLElBQUk7QUFDaEIsY0FDRSxVQUFVLE9BQU8sT0FDaEIsQ0FBQyxRQUFRLFVBQVUsVUFDbkIsQ0FBQyxXQUFXLFVBQVUsWUFBWSxVQUNuQztBQUNBLHVCQUFXLE1BQU0sR0FBRztBQUFBLFVBQ3RCO0FBQUEsUUFDRixPQUFPO0FBQ0wsbUJBQVMsSUFBSSxHQUFHLFNBQVMsQ0FBQyxHQUFHLFNBQVMsVUFBVSxRQUFRLElBQUksUUFBUSxLQUFLO0FBQ3ZFLGdCQUNFLFVBQVUsQ0FBQyxFQUFFLE9BQU8sTUFDbkIsUUFBUSxDQUFDLFVBQVUsQ0FBQyxFQUFFLFFBQ3RCLFdBQVcsVUFBVSxDQUFDLEVBQUUsWUFBWSxTQUNyQztBQUNBLHFCQUFPLEtBQUssVUFBVSxDQUFDLENBQUM7QUFBQSxZQUMxQjtBQUFBLFVBQ0Y7QUFLQSxjQUFJLE9BQU8sT0FBUSxNQUFLLFFBQVEsR0FBRyxJQUFJLE9BQU8sV0FBVyxJQUFJLE9BQU8sQ0FBQyxJQUFJO0FBQUEsY0FDcEUsWUFBVyxNQUFNLEdBQUc7QUFBQSxRQUMzQjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLHFCQUFxQixTQUFTLG1CQUFtQixPQUFPO0FBQzdFLFlBQUk7QUFFSixZQUFJLE9BQU87QUFDVCxnQkFBTSxTQUFTLFNBQVMsUUFBUTtBQUNoQyxjQUFJLEtBQUssUUFBUSxHQUFHLEVBQUcsWUFBVyxNQUFNLEdBQUc7QUFBQSxRQUM3QyxPQUFPO0FBQ0wsZUFBSyxVQUFVLElBQUksT0FBTztBQUMxQixlQUFLLGVBQWU7QUFBQSxRQUN0QjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBS0EsTUFBQUEsY0FBYSxVQUFVLE1BQU1BLGNBQWEsVUFBVTtBQUNwRCxNQUFBQSxjQUFhLFVBQVUsY0FBY0EsY0FBYSxVQUFVO0FBSzVELE1BQUFBLGNBQWEsV0FBVztBQUt4QixNQUFBQSxjQUFhLGVBQWVBO0FBSzVCLFVBQUksZ0JBQWdCLE9BQU8sUUFBUTtBQUNqQyxlQUFPLFVBQVVBO0FBQUEsTUFDbkI7QUFBQTtBQUFBOzs7QUMvVUEsTUFBQUMsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVBQUksUUFBUSxRQUFRLFFBQVEsT0FBVyxRQUFPO0FBQzlDLGFBQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN2QixRQUFRO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxRQUFJO0FBQ0YsVUFBSSxVQUFVLFFBQVc7QUFDdkIsbUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFVBQUksZUFBZSxRQUFXO0FBQzVCLG1CQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxNQUNsRDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixjQUFNLFFBQVEsTUFBTTtBQUFBLFVBQWdCO0FBQUEsVUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsUUFDbEM7QUFDQSxlQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLE1BQ2hFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFdBQU8saUJBQWlCLEtBQUssWUFBWTtBQUFBLEVBQzNDO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixlQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNyRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxzQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFdBQU87QUFBQSxFQUNUOzs7QUN0S08sTUFBTSxTQUFxQjtBQUFBLElBQ2hDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixlQUFlO0FBQUEsTUFDZixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsUUFDTjtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBQUEsTUFDQSxrQkFBa0I7QUFBQSxNQUNsQixlQUFlO0FBQUEsTUFDZixhQUFhO0FBQUEsTUFDYixnQkFBZ0I7QUFBQSxNQUNoQixnQkFBZ0I7QUFBQSxNQUNoQixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixlQUFlO0FBQUEsTUFDZixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsUUFDTjtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUFBLE1BQ0Esa0JBQWtCO0FBQUEsTUFDbEIsZUFBZTtBQUFBLE1BQ2YsYUFBYTtBQUFBLE1BQ2IsZ0JBQWdCO0FBQUEsTUFDaEIsZ0JBQWdCO0FBQUEsTUFDaEIsY0FBYztBQUFBLE1BQ2QsY0FBYztBQUFBLElBQ2hCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2YsTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLFFBQ047QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFVBQVU7QUFBQSxRQUNSLE1BQU07QUFBQSxVQUNKLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLFVBQ2pCLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLFVBQ2pCLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLFVBQ2pCLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLFFBQ25CO0FBQUEsTUFDRjtBQUFBLE1BQ0Esa0JBQWtCO0FBQUEsTUFDbEIsZUFBZTtBQUFBLE1BQ2YsYUFBYTtBQUFBLE1BQ2IsZ0JBQWdCO0FBQUEsTUFDaEIsZ0JBQWdCO0FBQUEsTUFDaEIsY0FBYztBQUFBLE1BQ2QsY0FBYztBQUFBLElBQ2hCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2YsTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLFFBQ047QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBQUEsTUFDQSxVQUFVO0FBQUEsUUFDUixNQUFNO0FBQUEsVUFDSixFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUU7QUFBQSxVQUNqQixFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUU7QUFBQSxVQUNqQixFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUU7QUFBQSxVQUNqQixFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUU7QUFBQSxVQUNqQixFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUU7QUFBQSxRQUNuQjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGtCQUFrQjtBQUFBLE1BQ2xCLGVBQWU7QUFBQSxNQUNmLGFBQWE7QUFBQSxNQUNiLGdCQUFnQjtBQUFBLE1BQ2hCLGdCQUFnQjtBQUFBLE1BQ2hCLGNBQWM7QUFBQSxJQUNoQjtBQUFBLEVBQ0Y7OztBQ2xHQSxNQUFNLEtBQUssQ0FBQyxJQUFJLEdBQUcsR0FBRyxDQUFDO0FBQ3ZCLE1BQU0sS0FBSyxDQUFDLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFFaEIsTUFBTSxTQUFOLE1BQWE7QUFBQSxJQUNYO0FBQUEsSUFDQSxPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUEsSUFDUCxRQUFzQixDQUFDO0FBQUEsSUFDdkIsVUFBMkIsQ0FBQztBQUFBLElBQzVCLFdBQW9CLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLElBQ3JDLFVBQW1CLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLElBRXBDLFNBQXVCLElBQUksYUFBYSxDQUFDO0FBQUEsSUFDekMsVUFBc0IsSUFBSSxXQUFXLENBQUM7QUFBQSxJQUV0QyxRQUFRO0FBQUEsSUFDUixVQUFVO0FBQUEsSUFDVixRQUFRO0FBQUEsSUFFUixTQUFTO0FBQUEsSUFDVCxTQUFTO0FBQUEsSUFDVCxZQUFvQjtBQUFBO0FBQUEsSUFDcEIsV0FBbUM7QUFBQSxJQUVuQyxVQUFVO0FBQUEsSUFDVixnQkFBZ0I7QUFBQSxJQUNoQixnQkFBZ0I7QUFBQSxJQUNoQixrQkFBa0I7QUFBQSxJQUNsQixRQUFRO0FBQUEsSUFDUixpQkFBa0MsQ0FBQztBQUFBLElBQ25DLHVCQUF1QjtBQUFBLElBQ3ZCLGdCQUFnQjtBQUFBLElBRWhCLGtCQUFrQjtBQUFBLElBQ2xCLGVBQWU7QUFBQSxJQUNkLFdBQVc7QUFBQSxJQUVuQixZQUFZLE9BQWlCO0FBQzNCLFdBQUssVUFBVSxLQUFLO0FBQUEsSUFDdEI7QUFBQSxJQUVPLFVBQVUsT0FBdUI7QUFDdEMsV0FBSyxRQUFRO0FBQ2IsV0FBSyxPQUFPLE1BQU07QUFDbEIsV0FBSyxPQUFPLE1BQU07QUFDbEIsV0FBSyxVQUFVLE1BQU07QUFDckIsV0FBSyxRQUFRLE1BQU07QUFDbkIsV0FBSyxrQkFBa0IsTUFBTTtBQUM3QixXQUFLLGVBQWUsTUFBTTtBQUMxQixXQUFLLFdBQVcsS0FBSyxJQUFJLElBQUksS0FBSyxPQUFPLEtBQUssT0FBTyxDQUFDO0FBRXRELFdBQUssUUFBUSxDQUFDO0FBQ2QsV0FBSyxVQUFVLENBQUM7QUFDaEIsZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE1BQU0sS0FBSztBQUNsQyxjQUFNLFdBQXVCLENBQUM7QUFDOUIsY0FBTSxXQUEwQixDQUFDO0FBQ2pDLGNBQU0sT0FBTyxNQUFNLE9BQU8sQ0FBQyxLQUFLO0FBQ2hDLGlCQUFTLElBQUksR0FBRyxJQUFJLEtBQUssTUFBTSxLQUFLO0FBQ2xDLGdCQUFNLEtBQUssS0FBSyxDQUFDLEtBQUs7QUFDdEIsY0FBSSxPQUFPLEtBQUs7QUFDZCxxQkFBUyxLQUFLLE1BQU07QUFDcEIscUJBQVMsS0FBSyxNQUFNO0FBQUEsVUFDdEIsV0FBVyxPQUFPLEtBQUs7QUFDckIscUJBQVMsS0FBSyxPQUFPO0FBQ3JCLHFCQUFTLEtBQUssTUFBTTtBQUNwQixpQkFBSyxXQUFXLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLFVBQ25DLFdBQVcsT0FBTyxLQUFLO0FBQ3JCLHFCQUFTLEtBQUssTUFBTTtBQUNwQixxQkFBUyxLQUFLLE1BQU07QUFDcEIsaUJBQUssVUFBVSxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUU7QUFBQSxVQUNsQyxXQUFXLE9BQU8sS0FBSztBQUNyQixxQkFBUyxLQUFLLFFBQVE7QUFDdEIscUJBQVMsS0FBSyxNQUFNO0FBQUEsVUFDdEIsV0FBVyxPQUFPLEtBQUs7QUFDckIscUJBQVMsS0FBSyxPQUFPO0FBQ3JCLHFCQUFTLEtBQUssWUFBWTtBQUFBLFVBQzVCLE9BQU87QUFDTCxxQkFBUyxLQUFLLE9BQU87QUFDckIscUJBQVMsS0FBSyxNQUFNO0FBQUEsVUFDdEI7QUFBQSxRQUNGO0FBQ0EsYUFBSyxNQUFNLEtBQUssUUFBUTtBQUN4QixhQUFLLFFBQVEsS0FBSyxRQUFRO0FBQUEsTUFDNUI7QUFFQSxXQUFLLFlBQVk7QUFBQSxJQUNuQjtBQUFBLElBRU8sY0FBb0I7QUFDekIsV0FBSyxTQUFTLElBQUksYUFBYSxLQUFLLE9BQU8sS0FBSyxPQUFPLENBQUM7QUFDeEQsV0FBSyxVQUFVLElBQUksV0FBVyxLQUFLLE9BQU8sS0FBSyxJQUFJO0FBQ25ELFdBQUssVUFBVTtBQUNmLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssaUJBQWlCLENBQUM7QUFDdkIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxhQUFhO0FBQUEsSUFDcEI7QUFBQSxJQUVPLGVBQXFCO0FBQzFCLFdBQUssU0FBUyxLQUFLLFNBQVM7QUFDNUIsV0FBSyxTQUFTLEtBQUssU0FBUztBQUM1QixXQUFLLFlBQVk7QUFDakIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyx1QkFBdUI7QUFFNUIsVUFBSSxLQUFLLE1BQU0sWUFBWSxLQUFLLE1BQU0sU0FBUyxLQUFLLFNBQVMsR0FBRztBQUM5RCxjQUFNLFFBQVEsS0FBSyxNQUFNLFNBQVMsS0FBSyxDQUFDO0FBQ3hDLGFBQUssV0FBVztBQUFBLFVBQ2QsTUFBTSxLQUFLLE1BQU0sU0FBUztBQUFBLFVBQzFCLE9BQU87QUFBQSxVQUNQLEtBQUs7QUFBQSxVQUNMLEtBQUssTUFBTTtBQUFBLFVBQ1gsS0FBSyxNQUFNO0FBQUEsVUFDWCxTQUFTLE1BQU07QUFBQSxVQUNmLFNBQVMsTUFBTTtBQUFBLFFBQ2pCO0FBQUEsTUFDRixPQUFPO0FBQ0wsYUFBSyxXQUFXO0FBQUEsTUFDbEI7QUFBQSxJQUNGO0FBQUEsSUFFTyxPQUFPLEdBQVcsR0FBVyxHQUFtQjtBQUNyRCxjQUFRLElBQUksS0FBSyxPQUFPLEtBQUssSUFBSTtBQUFBLElBQ25DO0FBQUEsSUFFTyxLQUFLLEdBQVcsR0FBVyxHQUFtQjtBQUNuRCxhQUFPLEtBQUssT0FBTyxLQUFLLE9BQU8sR0FBRyxHQUFHLENBQUMsQ0FBQztBQUFBLElBQ3pDO0FBQUEsSUFFTyxRQUFRLEdBQVcsR0FBbUI7QUFDM0MsWUFBTSxRQUFRLElBQUksS0FBSyxPQUFPLEtBQUs7QUFDbkMsVUFBSSxJQUFJLEtBQUssT0FBTyxJQUFJO0FBQ3hCLGVBQVMsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQzFCLFlBQUksS0FBSyxPQUFPLE9BQU8sQ0FBQyxJQUFJLEVBQUcsS0FBSSxLQUFLLE9BQU8sT0FBTyxDQUFDO0FBQUEsTUFDekQ7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sY0FBYyxHQUFXLEdBQW1CO0FBQ2pELFlBQU0sUUFBUSxJQUFJLEtBQUssT0FBTyxLQUFLO0FBQ25DLFVBQUksVUFBVTtBQUNkLFlBQU0sT0FBaUIsQ0FBQztBQUN4QixlQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixjQUFNLE1BQU0sS0FBSyxPQUFPLE9BQU8sQ0FBQztBQUNoQyxZQUFJLE1BQU0sVUFBVSxNQUFNO0FBQ3hCLG9CQUFVO0FBQ1YsZUFBSyxTQUFTO0FBQ2QsZUFBSyxLQUFLLENBQVc7QUFBQSxRQUN2QixXQUFXLEtBQUssSUFBSSxNQUFNLE9BQU8sS0FBSyxNQUFNO0FBQzFDLGVBQUssS0FBSyxDQUFXO0FBQUEsUUFDdkI7QUFBQSxNQUNGO0FBQ0EsYUFBTyxLQUFLLEtBQUssTUFBTSxLQUFLLE9BQU8sSUFBSSxLQUFLLE1BQU0sQ0FBQztBQUFBLElBQ3JEO0FBQUEsSUFFTyxXQUFXLEdBQVcsR0FBb0I7QUFDL0MsYUFBTyxLQUFLLFFBQVEsSUFBSSxLQUFLLE9BQU8sQ0FBQyxNQUFNO0FBQUEsSUFDN0M7QUFBQSxJQUVPLFlBQVksR0FBVyxHQUFvQjtBQUNoRCxVQUFJLElBQUksS0FBSyxLQUFLLEtBQUssUUFBUSxJQUFJLEtBQUssS0FBSyxLQUFLLEtBQU0sUUFBTztBQUMvRCxhQUFPLEtBQUssTUFBTSxDQUFDLEVBQUUsQ0FBQyxNQUFNO0FBQUEsSUFDOUI7QUFBQSxJQUVPLFVBQVUsR0FBVyxHQUFXLE1BQTJEO0FBQ2hHLFVBQUksQ0FBQyxLQUFLLFlBQVksR0FBRyxDQUFDLEVBQUcsUUFBTyxFQUFFLFNBQVMsT0FBTyxRQUFRLE9BQU87QUFDckUsWUFBTSxVQUFVLEtBQUssUUFBUSxDQUFDLEVBQUUsQ0FBQztBQUVqQyxVQUFJLFNBQVMsU0FBUztBQUNwQixZQUFJLFlBQVksT0FBUSxRQUFPLEVBQUUsU0FBUyxPQUFPLFFBQVEsT0FBTztBQUNoRSxZQUFJLFlBQVksYUFBYyxNQUFLO0FBQ25DLFlBQUksWUFBWSxVQUFXLE1BQUs7QUFDaEMsYUFBSyxRQUFRLENBQUMsRUFBRSxDQUFDLElBQUk7QUFDckIsZUFBTyxFQUFFLFNBQVMsTUFBTSxRQUFRLE9BQU87QUFBQSxNQUN6QztBQUdBLFVBQUksWUFBWSxNQUFNO0FBQ3BCLFlBQUksWUFBWSxhQUFjLE1BQUs7QUFDbkMsWUFBSSxZQUFZLFVBQVcsTUFBSztBQUNoQyxhQUFLLFFBQVEsQ0FBQyxFQUFFLENBQUMsSUFBSTtBQUNyQixlQUFPLEVBQUUsU0FBUyxNQUFNLFFBQVEsT0FBTztBQUFBLE1BQ3pDO0FBRUEsVUFBSSxTQUFTLGNBQWM7QUFDekIsWUFBSSxLQUFLLG1CQUFtQixFQUFHLFFBQU8sRUFBRSxTQUFTLE9BQU8sUUFBUSxRQUFRO0FBQ3hFLFlBQUksWUFBWSxVQUFXLE1BQUs7QUFDaEMsYUFBSyxRQUFRLENBQUMsRUFBRSxDQUFDLElBQUk7QUFDckIsYUFBSztBQUNMLGVBQU8sRUFBRSxTQUFTLE1BQU0sUUFBUSxhQUFhO0FBQUEsTUFDL0M7QUFFQSxVQUFJLFNBQVMsV0FBVztBQUN0QixZQUFJLEtBQUssZ0JBQWdCLEVBQUcsUUFBTyxFQUFFLFNBQVMsT0FBTyxRQUFRLFFBQVE7QUFDckUsWUFBSSxZQUFZLGFBQWMsTUFBSztBQUNuQyxhQUFLLFFBQVEsQ0FBQyxFQUFFLENBQUMsSUFBSTtBQUNyQixhQUFLO0FBQ0wsZUFBTyxFQUFFLFNBQVMsTUFBTSxRQUFRLFVBQVU7QUFBQSxNQUM1QztBQUVBLGFBQU8sRUFBRSxTQUFTLE9BQU8sUUFBUSxRQUFRO0FBQUEsSUFDM0M7QUFBQSxJQUVRLGtCQUF3QjtBQUM5QixVQUFJLENBQUMsS0FBSyxZQUFZLEtBQUssU0FBUyxLQUFLLFVBQVUsRUFBRztBQUN0RCxZQUFNLEtBQUssS0FBSztBQUNoQixTQUFHLFVBQVUsR0FBRztBQUNoQixTQUFHLFVBQVUsR0FBRztBQUNoQixVQUFJLFVBQVUsR0FBRyxRQUFRLEdBQUc7QUFDNUIsVUFBSSxXQUFXLEdBQUcsS0FBSyxRQUFRO0FBQzdCLFdBQUcsTUFBTTtBQUNULGtCQUFVLEdBQUcsS0FBSyxTQUFTO0FBQUEsTUFDN0IsV0FBVyxVQUFVLEdBQUc7QUFDdEIsV0FBRyxNQUFNO0FBQ1Qsa0JBQVU7QUFBQSxNQUNaO0FBQ0EsU0FBRyxRQUFRO0FBQ1gsU0FBRyxNQUFNLEdBQUcsS0FBSyxPQUFPLEVBQUU7QUFDMUIsU0FBRyxNQUFNLEdBQUcsS0FBSyxPQUFPLEVBQUU7QUFBQSxJQUM1QjtBQUFBLElBRU8sT0FBbUI7QUFDeEIsWUFBTSxVQUFVLEtBQUs7QUFDckIsWUFBTSxVQUFVLEtBQUs7QUFDckIsV0FBSyxRQUFRLFVBQVUsS0FBSyxPQUFPLE9BQU8sSUFBSTtBQUc5QyxVQUFJO0FBQ0osVUFBSSxlQUFlO0FBQ25CLFVBQUksS0FBSyxPQUFPLElBQUksS0FBSyxTQUFTO0FBQ2hDLGlCQUFTLEtBQUssTUFBTSxLQUFLLE9BQU8sSUFBSSxDQUFDO0FBQ3JDLHVCQUFlO0FBQUEsTUFDakIsT0FBTztBQUNMLGlCQUFTLEtBQUssY0FBYyxTQUFTLE9BQU87QUFBQSxNQUM5QztBQUVBLFdBQUssWUFBWTtBQUNqQixXQUFLO0FBR0wsV0FBSyxnQkFBZ0I7QUFFckIsVUFBSSxVQUFVLFVBQVUsR0FBRyxNQUFNO0FBQ2pDLFVBQUksVUFBVSxVQUFVLEdBQUcsTUFBTTtBQUVqQyxVQUFJLFNBQVM7QUFDYixVQUFJLFFBQTZCO0FBQ2pDLFVBQUksV0FBVztBQUNmLFVBQUkscUJBQXFCO0FBR3pCLFVBQ0UsVUFBVSxLQUNWLFdBQVcsS0FBSyxRQUNoQixVQUFVLEtBQ1YsV0FBVyxLQUFLLFFBQ2hCLEtBQUssTUFBTSxPQUFPLEVBQUUsT0FBTyxNQUFNLFFBQ2pDO0FBQ0Esa0JBQVU7QUFDVixrQkFBVTtBQUNWLGlCQUFTO0FBQ1QsZ0JBQVE7QUFBQSxNQUNWLE9BQU87QUFFTCxjQUFNLGNBQ0osS0FBSyxhQUFhLFNBQ2hCLFlBQVksS0FBSyxTQUFTLE9BQU8sWUFBWSxLQUFLLFNBQVMsT0FDMUQsWUFBWSxLQUFLLFNBQVMsV0FDekIsWUFBWSxLQUFLLFNBQVMsV0FDMUIsWUFBWSxLQUFLLFNBQVMsT0FDMUIsWUFBWSxLQUFLLFNBQVM7QUFFaEMsWUFBSSxhQUFhO0FBQ2YsbUJBQVM7QUFDVCxrQkFBUTtBQUNSLHFCQUFXO0FBQUEsUUFDYixPQUFPO0FBQ0wsZ0JBQU0sT0FBTyxLQUFLLE1BQU0sT0FBTyxFQUFFLE9BQU87QUFDeEMsY0FBSSxTQUFTLFFBQVE7QUFDbkIscUJBQVM7QUFDVCxvQkFBUTtBQUNSLHVCQUFXO0FBQUEsVUFDYixXQUFXLFNBQVMsVUFBVTtBQUM1QixxQkFBUztBQUNULG9CQUFRO0FBQ1IsdUJBQVc7QUFBQSxVQUNiLE9BQU87QUFDTCxrQkFBTSxRQUFRLEtBQUssUUFBUSxPQUFPLEVBQUUsT0FBTztBQUMzQyxnQkFBSSxVQUFVLGNBQWM7QUFDMUIsdUJBQVM7QUFDVCxzQkFBUTtBQUNSLG1CQUFLO0FBQ0wsa0JBQUksS0FBSyx5QkFBeUIsR0FBRztBQUNuQyxxQ0FBcUI7QUFBQSxjQUN2QjtBQUFBLFlBQ0YsV0FBVyxVQUFVLFdBQVc7QUFDOUIsdUJBQVM7QUFDVCxzQkFBUTtBQUFBLFlBQ1Y7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFJQSxZQUFNLE1BQU0sS0FBSyxPQUFPLFNBQVMsU0FBUyxNQUFNO0FBQ2hELFlBQU0sT0FBTyxLQUFLLE9BQU8sR0FBRztBQUM1QixZQUFNLFdBQVcsV0FBVyxJQUFJLEtBQUssUUFBUSxTQUFTLE9BQU87QUFDN0QsWUFBTSxTQUFTLFNBQVMsS0FBSyxRQUFRO0FBQ3JDLFdBQUssT0FBTyxHQUFHLElBQUksT0FBTyxLQUFLLFNBQVMsU0FBUztBQUNqRCxXQUFLLFFBQVEsVUFBVSxLQUFLLE9BQU8sT0FBTyxJQUFJO0FBRTlDLFdBQUssU0FBUztBQUNkLFdBQUssU0FBUztBQUNkLFdBQUssaUJBQWlCO0FBRXRCLFVBQUksZUFBZTtBQUNuQixVQUFJLENBQUMsWUFBWSxLQUFLLGlCQUFpQixLQUFLLFVBQVU7QUFDcEQsdUJBQWU7QUFDZixnQkFBUTtBQUNSLFlBQUksS0FBSyx3QkFBd0IsR0FBRztBQUNsQywrQkFBcUI7QUFBQSxRQUN2QjtBQUFBLE1BQ0Y7QUFFQSxVQUFJLGNBQWM7QUFDaEIsYUFBSztBQUNMLGNBQU0sWUFBWSxVQUFVO0FBQzVCLGNBQU0sWUFBWSxhQUFhLEtBQUssaUJBQWlCLEtBQUssTUFBTTtBQUNoRSxZQUFJLFdBQVc7QUFDYixlQUFLO0FBQ0wsZUFBSyxTQUFTLFlBQVksTUFBTTtBQUFBLFFBQ2xDO0FBQ0EsYUFBSyxlQUFlLEtBQUs7QUFBQSxVQUN2QjtBQUFBLFVBQ0EsT0FBTyxLQUFLO0FBQUEsVUFDWixhQUFhLEtBQUs7QUFBQSxVQUNsQjtBQUFBLFFBQ0YsQ0FBQztBQUNELFlBQUksS0FBSyxlQUFlLFNBQVMsR0FBRztBQUNsQyxlQUFLLGVBQWUsTUFBTTtBQUFBLFFBQzVCO0FBQ0EsWUFBSSxLQUFLLGdCQUFnQixLQUFLLEtBQUssTUFBTSxnQkFBZ0I7QUFDdkQsZUFBSyxnQkFBZ0I7QUFBQSxRQUN2QjtBQUNBLGFBQUssYUFBYTtBQUFBLE1BQ3BCO0FBRUEsYUFBTztBQUFBLFFBQ0w7QUFBQSxRQUNBO0FBQUEsUUFDQSxLQUFLO0FBQUEsUUFDTCxLQUFLO0FBQUEsUUFDTDtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVPLGtCQUEwQjtBQUMvQixVQUFJLFFBQVE7QUFDWixpQkFBVyxNQUFNLEtBQUssZ0JBQWdCO0FBQ3BDLFlBQUksR0FBRyxVQUFXO0FBQUEsTUFDcEI7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sMEJBQXlDO0FBQzlDLFlBQU0sWUFBWSxLQUFLLGVBQWUsT0FBTyxDQUFDLE1BQU0sRUFBRSxTQUFTO0FBQy9ELFVBQUksVUFBVSxXQUFXLEVBQUcsUUFBTztBQUNuQyxZQUFNLE1BQU0sVUFBVSxPQUFPLENBQUMsS0FBSyxNQUFNLE1BQU0sRUFBRSxPQUFPLENBQUM7QUFDekQsYUFBTyxLQUFLLE1BQU8sTUFBTSxVQUFVLFNBQVUsRUFBRSxJQUFJO0FBQUEsSUFDckQ7QUFBQSxFQUNGOzs7QUNyVEEsV0FBUyxRQUFRLEdBQW1CO0FBQ2xDLFdBQU8sT0FBTyxTQUFTLENBQUMsSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLENBQUMsSUFBSTtBQUFBLEVBQzVEO0FBRUEsaUJBQWUsY0FBYyxLQUFzQztBQUNqRSxVQUFNLE1BQU0sTUFBTSxVQUEwQixLQUFLLElBQUk7QUFDckQsV0FBTyxPQUFPLFFBQVEsWUFBWSxNQUFNO0FBQUEsRUFDMUM7QUFFQSxXQUFTLGVBQWUsS0FBYSxPQUFzQjtBQUN6RCxTQUFLLFVBQVUsS0FBSyxLQUFLO0FBQUEsRUFDM0I7QUFHTyxXQUFTLFlBQVksVUFBd0IsQ0FBQyxHQUFpQjtBQUNwRSxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFFBQVEsUUFBUSxRQUFRLFNBQVMsS0FBSztBQUMxQyxVQUFNLGlCQUFpQixRQUFRO0FBQy9CLFVBQU0scUJBQXFCLEtBQUssSUFBSSxHQUFHLFFBQVEsc0JBQXNCLEVBQUU7QUFDdkUsVUFBTSxNQUFNLFFBQVEsUUFBUSxNQUFNLFlBQVksSUFBSTtBQUVsRCxRQUFJLE1BQTJCO0FBQy9CLFFBQUksYUFBOEI7QUFDbEMsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFVBQTJCO0FBQy9CLFFBQUksV0FBVztBQUNmLFFBQUksb0JBQW9CO0FBRXhCLFVBQU0sV0FBVyxvQkFBSSxJQUF5QjtBQUM5QyxVQUFNLFVBQVUsb0JBQUksSUFBeUI7QUFDN0MsVUFBTSxlQUFlLG9CQUFJLElBQTJCO0FBQ3BELFVBQU0saUJBQWlCLG9CQUFJLElBQVk7QUFDdkMsVUFBTSxpQkFBaUIsb0JBQUksSUFBeUM7QUFDcEUsVUFBTSxZQUFZLG9CQUFJLElBQW9CO0FBRTFDLFFBQUksYUFJTztBQUNYLFFBQUksYUFBeUQ7QUFDN0QsUUFBSSxnQkFBK0I7QUFDbkMsUUFBSSxnQkFBZ0I7QUFFcEIsUUFBSSxnQkFBZ0I7QUFDbEIsV0FBSyxjQUFjLGNBQWMsRUFBRSxLQUFLLENBQUMsVUFBVTtBQUNqRCxZQUFJLENBQUMsWUFBWSxDQUFDLHFCQUFxQixVQUFVLE1BQU07QUFDckQsa0JBQVE7QUFDUixvQkFBVTtBQUFBLFFBQ1o7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxZQUFrQjtBQUN6QixVQUFJLFdBQVksWUFBVyxLQUFLLFFBQVEsUUFBUSxJQUFJO0FBQ3BELFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUNsQyxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFBQSxJQUNwQztBQUVBLGFBQVMsZ0JBQXFDO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFVBQUksSUFBSyxRQUFPO0FBQ2hCLFlBQU0sT0FDSixRQUFRLGtCQUNQLE1BQU07QUFDTCxjQUFNLFdBQ0osV0FBVyxnQkFDVixXQUNFO0FBQ0wsWUFBSSxDQUFDLFNBQVUsT0FBTSxJQUFJLE1BQU0sMEJBQTBCO0FBQ3pELGVBQU8sSUFBSSxTQUFTO0FBQUEsTUFDdEI7QUFDRixVQUFJO0FBQ0YsY0FBTSxLQUFLO0FBQ1gscUJBQWEsSUFBSSxXQUFXO0FBQzVCLGtCQUFVLElBQUksV0FBVztBQUN6QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixtQkFBVyxRQUFRLElBQUksV0FBVztBQUNsQyxrQkFBVTtBQUNWLGVBQU87QUFBQSxNQUNULFFBQVE7QUFDTixjQUFNO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsV0FBVyxLQUFnRDtBQUN4RSxVQUFJO0FBRUYsY0FBTSxNQUFNLE1BQU0sTUFBTSxPQUFPLEdBQUcsQ0FBQztBQUNuQyxZQUFJLENBQUMsSUFBSSxHQUFJLFFBQU87QUFDcEIsZUFBTyxNQUFNLElBQUksWUFBWTtBQUFBLE1BQy9CLFFBQVE7QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxjQUFjLFVBQStDO0FBQzFFLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFlBQU0sU0FBUyxRQUFRLElBQUksUUFBUTtBQUNuQyxVQUFJLE9BQVEsUUFBTztBQUNuQixZQUFNLFdBQVcsZUFBZSxJQUFJLFFBQVE7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFFckIsWUFBTSxRQUFRLFlBQVk7QUFDeEIsWUFBSTtBQUNGLGdCQUFNLGNBQWMsYUFBYSxJQUFJLFFBQVE7QUFDN0MsY0FBSSxhQUFhO0FBQ2Ysa0JBQU07QUFDTixnQkFBSSxTQUFVLFFBQU87QUFDckIsa0JBQU0sWUFBWSxRQUFRLElBQUksUUFBUTtBQUN0QyxnQkFBSSxVQUFXLFFBQU87QUFBQSxVQUN4QjtBQUNBLGdCQUFNLFdBQVcsY0FBYztBQUMvQixjQUFJLENBQUMsU0FBVSxRQUFPO0FBQ3RCLGNBQUksUUFBUSxTQUFTLElBQUksUUFBUTtBQUNqQyxjQUFJLENBQUMsT0FBTztBQUNWLGdCQUFJLGVBQWUsSUFBSSxRQUFRLEVBQUcsUUFBTztBQUN6QyxrQkFBTSxVQUFVLE1BQU0sV0FBVyxRQUFRO0FBQ3pDLGdCQUFJLENBQUMsV0FBVyxTQUFVLFFBQU87QUFDakMsb0JBQVE7QUFBQSxVQUNWO0FBRUEsZ0JBQU0sTUFBTSxNQUFNLFNBQVMsZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDekQsY0FBSSxTQUFVLFFBQU87QUFDckIsbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGtCQUFRLElBQUksVUFBVSxHQUFHO0FBQ3pCLGlCQUFPO0FBQUEsUUFDVCxRQUFRO0FBQ04sbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGlCQUFPO0FBQUEsUUFDVCxVQUFFO0FBQ0EseUJBQWUsT0FBTyxRQUFRO0FBQUEsUUFDaEM7QUFBQSxNQUNGLEdBQUc7QUFDSCxxQkFBZSxJQUFJLFVBQVUsSUFBSTtBQUNqQyxhQUFPO0FBQUEsSUFDVDtBQUVBLGFBQVMsUUFBUSxTQUFTLEdBQVM7QUFDakM7QUFDQSxtQkFBYTtBQUNiLHNCQUFnQjtBQUNoQixVQUFJLENBQUMsV0FBWTtBQUNqQixZQUFNLFNBQVM7QUFDZixtQkFBYTtBQUNiLFVBQUk7QUFDRixZQUFJLFNBQVMsS0FBSyxPQUFPLE9BQU8sS0FBSyxLQUFLLHlCQUF5QjtBQUNqRSxnQkFBTSxJQUFJLElBQUk7QUFDZCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLENBQUM7QUFDMUMsaUJBQU8sS0FBSyxLQUFLLGlCQUFpQixPQUFPLEtBQUssS0FBSyxPQUFPLENBQUM7QUFDM0QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixHQUFHLElBQUksU0FBUyxHQUFJO0FBQzdELGlCQUFPLE9BQU8sS0FBSyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ3RDLE9BQU87QUFDTCxpQkFBTyxPQUFPLEtBQUs7QUFBQSxRQUNyQjtBQUFBLE1BQ0YsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsYUFBUyxZQUFZLEtBQWEsTUFBc0IsS0FBbUI7QUFDekUsc0JBQWdCO0FBQ2hCLFdBQUssY0FBYyxHQUFHLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDdkMsWUFBSSxRQUFRLGlCQUFpQixrQkFBa0IsS0FBSztBQUNsRCwwQkFBZ0I7QUFBQSxRQUNsQjtBQUNBLFlBQUksWUFBWSxRQUFRLGlCQUFpQixDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsU0FBUztBQUNwRTtBQUFBLFFBQ0Y7QUFDQSxZQUFJLElBQUksVUFBVSxhQUFhO0FBQzdCLHVCQUFhLEVBQUMsS0FBSyxLQUFJO0FBQ3ZCO0FBQUEsUUFDRjtBQUNBLGNBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGNBQU0sWUFBWSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGVBQU8sU0FBUztBQUNoQixlQUFPLE9BQU8sS0FBSyxRQUFRO0FBQzNCLGVBQU8sUUFBUSxJQUFJO0FBQ25CLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGNBQU0sU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLFVBQVUsQ0FBQztBQUMzQyxZQUFJLFNBQVMsS0FBSyxLQUFLLEtBQUsseUJBQXlCO0FBQ25ELGdCQUFNLElBQUksSUFBSTtBQUNkLGVBQUssS0FBSyxpQkFBaUIsR0FBRyxDQUFDO0FBQy9CLGVBQUssS0FBSyx3QkFBd0IsV0FBVyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ2hFLE9BQU87QUFDTCxlQUFLLEtBQUssUUFBUTtBQUFBLFFBQ3BCO0FBQ0EsZUFBTyxVQUFVLE1BQU07QUFDckIsY0FBSSxZQUFZLFdBQVcsUUFBUTtBQUNqQyx5QkFBYTtBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQ0EsZUFBTyxNQUFNO0FBQ2IscUJBQWEsRUFBQyxLQUFLLFFBQVEsS0FBSTtBQUFBLE1BQ2pDLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxRQUFRLFVBQWtCLE9BQXVCLENBQUMsR0FBUztBQUNsRSxVQUFJLFNBQVU7QUFDZCxVQUFJLFlBQVksUUFBUSxZQUFZLGtCQUFrQixTQUFVO0FBQ2hFLGNBQVEsS0FBSyxVQUFVLENBQUM7QUFDeEIsWUFBTSxNQUFNLEVBQUU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsYUFBYTtBQUMvQyxxQkFBYSxFQUFDLEtBQUssVUFBVSxLQUFJO0FBQ2pDO0FBQUEsTUFDRjtBQUNBLGtCQUFZLFVBQVUsTUFBTSxHQUFHO0FBQUEsSUFDakM7QUFFQSxtQkFBZSxTQUF3QjtBQUNyQyxVQUFJLFNBQVU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsU0FBVTtBQUNmLFVBQUksU0FBUyxVQUFVLGFBQWE7QUFDbEMsWUFBSTtBQUNGLGdCQUFNLFNBQVMsT0FBTztBQUFBLFFBQ3hCLFFBQVE7QUFDTjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQ0EsVUFBSSxTQUFTLFVBQVUsV0FBVztBQUNoQyxjQUFNLE1BQU07QUFDWixZQUFJLGNBQWMsQ0FBQyxVQUFVO0FBQzNCLGdCQUFNLEVBQUMsS0FBSyxLQUFJLElBQUk7QUFDcEIsdUJBQWE7QUFDYixzQkFBWSxLQUFLLE1BQU0sYUFBYTtBQUFBLFFBQ3RDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsVUFBTSxNQUFPLFdBQWlDO0FBQzlDLFFBQUksS0FBSyxrQkFBa0I7QUFDekIsWUFBTSxZQUFZLE1BQU07QUFDdEIsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUNBLFVBQUksaUJBQWlCLGVBQWUsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFDckUsVUFBSSxpQkFBaUIsV0FBVyxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUFBLElBQ25FO0FBRUEsV0FBTztBQUFBLE1BQ0wsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0E7QUFBQSxNQUNBLE1BQU0sS0FBSyxRQUFRO0FBQ2pCLFlBQUksU0FBVSxRQUFPLEVBQUMsUUFBUSxDQUFDLEdBQUcsUUFBUSxPQUFPLEtBQUssTUFBTSxFQUFDO0FBQzdELGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxRQUFRO0FBQUEsVUFDWixPQUFPLFFBQVEsTUFBTSxFQUFFLElBQUksQ0FBQyxDQUFDLEtBQUssR0FBRyxNQUFNO0FBQ3pDLDJCQUFlLElBQUksR0FBRztBQUN0QixrQkFBTSxRQUFRLFlBQVk7QUFDeEIsb0JBQU0sUUFBUSxNQUFNLFdBQVcsR0FBRztBQUNsQyxrQkFBSSxDQUFDLFNBQVMsVUFBVTtBQUN0Qix1QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGNBQ0Y7QUFDQSxrQkFBSSxLQUFLO0FBQ1Asb0JBQUk7QUFDRix3QkFBTSxNQUFNLE1BQU0sSUFBSSxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUNwRCxzQkFBSSxVQUFVO0FBQ1osMkJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxrQkFDRjtBQUNBLDBCQUFRLElBQUksS0FBSyxHQUFHO0FBQ3BCLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0YsUUFBUTtBQUNOLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0Y7QUFBQSxjQUNGO0FBQ0EsdUJBQVMsSUFBSSxLQUFLLEtBQUs7QUFDdkIscUJBQU8sS0FBSyxHQUFHO0FBQUEsWUFDakIsR0FBRztBQUNILGtCQUFNLFVBQVUsS0FBSyxRQUFRLE1BQU07QUFDakMsa0JBQUksYUFBYSxJQUFJLEdBQUcsTUFBTSxTQUFTO0FBQ3JDLDZCQUFhLE9BQU8sR0FBRztBQUFBLGNBQ3pCO0FBQUEsWUFDRixDQUFDO0FBQ0QseUJBQWEsSUFBSSxLQUFLLE9BQU87QUFDN0IsbUJBQU87QUFBQSxVQUNULENBQUM7QUFBQSxRQUNIO0FBQ0EsZUFBTyxFQUFDLFFBQVEsT0FBTTtBQUFBLE1BQ3hCO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBLFFBQVEsVUFBVSxPQUFPLENBQUMsR0FBRztBQUMzQixZQUFJLFlBQVksTUFBTztBQUN2QixjQUFNLFdBQVcsY0FBYztBQUMvQixZQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsZUFBZSxDQUFDLFFBQVM7QUFDN0QsY0FBTSxTQUFTLEtBQUssWUFBWTtBQUNoQyxjQUFNLElBQUksSUFBSTtBQUNkLGNBQU0sT0FBTyxVQUFVLElBQUksUUFBUTtBQUNuQyxZQUFJLFNBQVMsS0FBSyxTQUFTLFVBQWEsSUFBSSxPQUFPLE9BQVE7QUFDM0Qsa0JBQVUsSUFBSSxVQUFVLENBQUM7QUFFekIsYUFBSyxjQUFjLFFBQVEsRUFBRSxLQUFLLENBQUMsV0FBVztBQUM1QyxjQUFJLFlBQVksU0FBUyxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsUUFBUztBQUN0RCxnQkFBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGdCQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGlCQUFPLFNBQVM7QUFDaEIsZ0JBQU0sV0FBVyxLQUFLLFFBQVE7QUFDOUIsZ0JBQU0sU0FBUyxLQUFLLFVBQVU7QUFDOUIsY0FBSSxPQUFPLGNBQWM7QUFDdkIsbUJBQU8sYUFBYSxRQUNsQixTQUFTLElBQ0wsS0FBSyxJQUFJLE1BQU0sWUFBWSxLQUFLLE9BQU8sSUFBSSxJQUFJLEtBQUssTUFBTSxJQUMxRDtBQUFBLFVBQ1I7QUFDQSxlQUFLLEtBQUssUUFBUSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGlCQUFPLFFBQVEsSUFBSTtBQUNuQixlQUFLLFFBQVEsT0FBTztBQUNwQixpQkFBTyxNQUFNO0FBQUEsUUFDZixDQUFDO0FBQUEsTUFDSDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQ2IsNEJBQW9CO0FBQ3BCLGdCQUFRLFFBQVEsSUFBSTtBQUNwQixrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFBQSxNQUMxRDtBQUFBLE1BQ0EsYUFBYTtBQUNYLDRCQUFvQjtBQUNwQixnQkFBUSxDQUFDO0FBQ1Qsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQ3hELGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFBQSxNQUNmLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsVUFBVTtBQUNSLG1CQUFXO0FBQ1gsZ0JBQVE7QUFDUixjQUFNLE1BQU07QUFDWixjQUFNLFVBQVU7QUFDaEIsY0FBTTtBQUNOLHFCQUFhO0FBQ2Isa0JBQVU7QUFDVixrQkFBVTtBQUNWLGFBQUssU0FBUyxRQUFRLEVBQUUsTUFBTSxNQUFNO0FBQUEsUUFBQyxDQUFDO0FBQUEsTUFDeEM7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDMWJPLE1BQU0sV0FBTixNQUFlO0FBQUEsSUFDWjtBQUFBLElBQ0EsYUFBYTtBQUFBLElBQ2IsZUFBZTtBQUFBLElBQ2YsU0FBUztBQUFBLElBRWpCLGNBQWM7QUFDWixXQUFLLFFBQVEsWUFBWTtBQUFBLFFBQ3ZCLFdBQVc7QUFBQSxRQUNYLFdBQVc7QUFBQSxRQUNYLGdCQUFnQjtBQUFBLFFBQ2hCLG9CQUFvQjtBQUFBLE1BQ3RCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxNQUFhLFVBQXlCO0FBQ3BDLFVBQUksS0FBSyxPQUFRO0FBQ2pCLFdBQUssU0FBUztBQUNkLFlBQU0sS0FBSyxNQUFNLEtBQUs7QUFBQSxRQUNwQixLQUFLO0FBQUEsTUFDUCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sb0JBQTBCO0FBQy9CLFdBQUssTUFBTSxPQUFPO0FBQ2xCLFVBQUksQ0FBQyxLQUFLLFlBQVk7QUFDcEIsYUFBSyxhQUFhO0FBQ2xCLGFBQUssTUFBTSxRQUFRLE9BQU8sRUFBRSxNQUFNLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxNQUN2RDtBQUFBLElBQ0Y7QUFBQSxJQUVPLFVBQW1CO0FBQ3hCLGFBQU8sS0FBSyxNQUFNLFFBQVE7QUFBQSxJQUM1QjtBQUFBLElBRU8sYUFBc0I7QUFDM0IsV0FBSyxNQUFNLE9BQU87QUFDbEIsV0FBSyxNQUFNLFdBQVc7QUFDdEIsVUFBSSxDQUFDLEtBQUssTUFBTSxRQUFRLEtBQUssQ0FBQyxLQUFLLFlBQVk7QUFDN0MsYUFBSyxhQUFhO0FBQ2xCLGFBQUssTUFBTSxRQUFRLE9BQU8sRUFBRSxNQUFNLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxNQUN2RDtBQUNBLGFBQU8sS0FBSyxNQUFNLFFBQVE7QUFBQSxJQUM1QjtBQUFBLElBRVEsU0FDTixXQUNBLFNBQ0EsVUFDQSxNQUNBLFVBQ0EsUUFBUSxHQUNGO0FBQ04sVUFBSSxLQUFLLE1BQU0sUUFBUSxFQUFHO0FBQzFCLFlBQU0sTUFBTSxLQUFLLE1BQU07QUFDdkIsWUFBTSxPQUFPLEtBQUssTUFBTTtBQUN4QixVQUFJLENBQUMsT0FBTyxDQUFDLEtBQU07QUFFbkIsWUFBTSxNQUFNLElBQUksY0FBYztBQUM5QixZQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsWUFBTSxPQUFPLElBQUksV0FBVztBQUM1QixVQUFJLE9BQU87QUFDWCxVQUFJLFVBQVUsZUFBZSxXQUFXLEdBQUc7QUFDM0MsVUFBSSxZQUFZLFdBQVc7QUFDekIsWUFBSSxVQUFVLDZCQUE2QixLQUFLLElBQUksSUFBSSxPQUFPLEdBQUcsTUFBTSxRQUFRO0FBQUEsTUFDbEY7QUFFQSxXQUFLLEtBQUssZUFBZSxNQUFRLEdBQUc7QUFDcEMsV0FBSyxLQUFLLHdCQUF3QixVQUFVLE1BQU0sS0FBSztBQUN2RCxXQUFLLEtBQUssNkJBQTZCLE1BQVEsTUFBTSxRQUFRO0FBRTdELFVBQUksUUFBUSxJQUFJO0FBQ2hCLFdBQUssUUFBUSxJQUFJO0FBQ2pCLFVBQUksTUFBTSxHQUFHO0FBQ2IsVUFBSSxLQUFLLE1BQU0sV0FBVyxJQUFJO0FBQUEsSUFDaEM7QUFBQSxJQUVPLFlBQWtCO0FBQ3ZCLFdBQUssU0FBUyxLQUFLLEtBQUssT0FBTyxZQUFZLElBQUk7QUFBQSxJQUNqRDtBQUFBLElBRU8sV0FBaUI7QUFDdEIsWUFBTSxNQUFNLFlBQVksSUFBSTtBQUM1QixVQUFJLE1BQU0sS0FBSyxlQUFlLEdBQUk7QUFDbEMsV0FBSyxlQUFlO0FBQ3BCLFdBQUssU0FBUyxLQUFLLEtBQUssT0FBTyxRQUFRLElBQUk7QUFBQSxJQUM3QztBQUFBLElBRU8saUJBQXVCO0FBQzVCLFdBQUssU0FBUyxLQUFLLEtBQUssTUFBTSxZQUFZLE1BQU0sQ0FBQztBQUNqRCxXQUFLLFNBQVMsS0FBSyxNQUFNLE1BQU0sUUFBUSxNQUFNLElBQUk7QUFBQSxJQUNuRDtBQUFBLElBRU8sY0FBb0I7QUFDekIsV0FBSyxTQUFTLEtBQUssS0FBSyxNQUFNLFlBQVksTUFBTSxDQUFDO0FBQUEsSUFDbkQ7QUFBQSxJQUVPLGNBQW9CO0FBQ3pCLFdBQUssU0FBUyxLQUFLLElBQUksTUFBTSxZQUFZLE1BQU0sQ0FBQztBQUNoRCxXQUFLLFNBQVMsS0FBSyxJQUFJLE1BQU0sVUFBVSxNQUFNLElBQUk7QUFBQSxJQUNuRDtBQUFBLElBRU8sY0FBb0I7QUFFekIsWUFBTSxRQUFRLENBQUMsUUFBUSxRQUFRLFFBQVEsTUFBTTtBQUM3QyxZQUFNLFFBQVEsQ0FBQyxNQUFNLE1BQU07QUFDekIsYUFBSyxTQUFTLE1BQU0sT0FBTyxNQUFNLE1BQU0sWUFBWSxNQUFNLElBQUksS0FBSztBQUFBLE1BQ3BFLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxvQkFBMEI7QUFDL0IsWUFBTSxRQUFRLENBQUMsUUFBUSxRQUFRLFFBQVEsUUFBUSxNQUFNO0FBQ3JELFlBQU0sUUFBUSxDQUFDLE1BQU0sTUFBTTtBQUN6QixhQUFLLFNBQVMsTUFBTSxNQUFNLE1BQU0sWUFBWSxNQUFNLElBQUksS0FBSztBQUMzRCxhQUFLLFNBQVMsT0FBTyxLQUFLLE9BQU8sS0FBSyxNQUFNLFFBQVEsTUFBTSxJQUFJLEtBQUs7QUFBQSxNQUNyRSxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sVUFBZ0I7QUFDckIsV0FBSyxNQUFNLFFBQVE7QUFBQSxJQUNyQjtBQUFBLEVBQ0Y7OztBQzNIQSxzQkFBbUI7OztBQ0FuQixxQkFBeUI7QUFHekIsTUFBTyx3QkFBUSxhQUFBQzs7O0FEU2YsTUFBTSxnQkFBd0M7QUFBQSxJQUM1QyxHQUFHLENBQUMsS0FBSyxLQUFLO0FBQUE7QUFBQSxJQUNkLEdBQUc7QUFBQTtBQUFBLElBQ0gsR0FBRyxLQUFLLEtBQUs7QUFBQTtBQUFBLElBQ2IsR0FBRyxLQUFLO0FBQUE7QUFBQSxFQUNWO0FBRU8sTUFBTSxpQkFBTixjQUE2QixjQUFBQyxRQUFPLE1BQU07QUFBQSxJQUN4QyxZQUFZLElBQUksc0JBQTBCO0FBQUEsSUFFekM7QUFBQSxJQUNBO0FBQUEsSUFDQSxhQUF1QjtBQUFBLElBQ3ZCLGFBQWE7QUFBQSxJQUNiLFlBQVk7QUFBQSxJQUNaLFFBQVE7QUFBQSxJQUVSO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBLGdCQUE0QyxDQUFDO0FBQUEsSUFDN0MsaUJBQXdELG9CQUFJLElBQUk7QUFBQSxJQUNoRTtBQUFBLElBQ0EsaUJBQWtEO0FBQUEsSUFDbEQsYUFBOEM7QUFBQSxJQUM5QztBQUFBLElBQ0E7QUFBQTtBQUFBLElBR0EsVUFBVTtBQUFBLElBQ1YsVUFBVTtBQUFBLElBQ1YsV0FBVztBQUFBLElBQ1gsWUFBaUQ7QUFBQTtBQUFBLElBR2pELFlBQVk7QUFBQSxJQUNaLGFBQWE7QUFBQSxJQUNiLGFBQWE7QUFBQSxJQUNiLGFBQWE7QUFBQSxJQUNiLGFBQWE7QUFBQSxJQUNiLGlCQUFpQjtBQUFBLElBRWpCLFlBQVk7QUFBQSxJQUNaLFlBQVk7QUFBQSxJQUNaLFlBQVk7QUFBQSxJQUNaLFlBQVk7QUFBQSxJQUNaLGdCQUFnQjtBQUFBLElBRWhCLFlBQVk7QUFBQSxJQUNaO0FBQUEsSUFFUixjQUFjO0FBQ1osWUFBTSxFQUFFLEtBQUssaUJBQWlCLENBQUM7QUFBQSxJQUNqQztBQUFBLElBRU8sWUFBWSxPQUFlLE9BQXVCO0FBQ3ZELFdBQUssUUFBUTtBQUNiLFdBQUssV0FBVztBQUFBLElBQ2xCO0FBQUEsSUFFTyxZQUFZLE1BQXFCO0FBQ3RDLFdBQUssYUFBYTtBQUFBLElBQ3BCO0FBQUEsSUFFTyxXQUFXLFNBQXdCO0FBQ3hDLFdBQUssWUFBWTtBQUFBLElBQ25CO0FBQUEsSUFFTyxTQUFTLE9BQXFCO0FBQ25DLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVPLFFBQVEsTUFBc0I7QUFDbkMsV0FBSyxhQUFhO0FBQUEsSUFDcEI7QUFBQSxJQUVPLFVBQWdCO0FBQ3JCLFdBQUssS0FBSyxNQUFNLG1CQUFtQix3Q0FBd0M7QUFDM0UsV0FBSyxLQUFLLE1BQU0sUUFBUSx5QkFBeUI7QUFDakQsV0FBSyxLQUFLLE1BQU0sWUFBWSw2QkFBNkI7QUFDekQsV0FBSyxLQUFLLE1BQU0sYUFBYSw4QkFBOEI7QUFDM0QsV0FBSyxLQUFLLE1BQU0sY0FBYywrQkFBK0I7QUFDN0QsV0FBSyxLQUFLLE1BQU0sZ0JBQWdCLGlDQUFpQztBQUNqRSxXQUFLLEtBQUssTUFBTSxvQkFBb0IscUNBQXFDO0FBQ3pFLFdBQUssS0FBSyxNQUFNLGdCQUFnQixpQ0FBaUM7QUFBQSxJQUNuRTtBQUFBLElBRU8sU0FBZTtBQUNwQixZQUFNLElBQUksS0FBSyxNQUFNO0FBQ3JCLFlBQU0sSUFBSSxLQUFLLE1BQU07QUFHckIsVUFBSSxDQUFDLEtBQUssU0FBUyxPQUFPLGFBQWEsR0FBRztBQUN4QyxjQUFNLElBQUksS0FBSyxLQUFLLFNBQVMsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFLENBQUM7QUFDM0MsVUFBRSxVQUFVLFVBQVUsQ0FBQztBQUN2QixVQUFFLGdCQUFnQixHQUFHLEdBQUcsSUFBSSxJQUFJLENBQUM7QUFDakMsVUFBRSxnQkFBZ0IsZUFBZSxJQUFJLEVBQUU7QUFDdkMsVUFBRSxRQUFRO0FBQUEsTUFDWjtBQUdBLFdBQUssWUFBWSxLQUFLLElBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxHQUFHLEdBQUcsR0FBRyxpQkFBaUI7QUFDMUUsV0FBSyxVQUFVLFFBQVEsT0FBUTtBQUMvQixXQUFLLFVBQVUsU0FBUyxDQUFDO0FBRXpCLFdBQUssYUFBYSxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUNoRCxXQUFLLGFBQWEsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLENBQUM7QUFDaEQsV0FBSyxXQUFXLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxDQUFDO0FBQzlDLFdBQUssV0FBVyxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUc5QyxXQUFLLGtCQUFrQixLQUFLLElBQUksVUFBVSxHQUFHLEdBQUcsZUFBZTtBQUFBLFFBQzdELE9BQU8sRUFBRSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsUUFDM0IsT0FBTyxFQUFFLEtBQUssR0FBRyxLQUFLLElBQUk7QUFBQSxRQUMxQixPQUFPLEVBQUUsT0FBTyxHQUFLLEtBQUssSUFBSTtBQUFBLFFBQzlCLE9BQU8sRUFBRSxPQUFPLEdBQUcsS0FBSyxFQUFFO0FBQUEsUUFDMUIsVUFBVTtBQUFBLFFBQ1YsVUFBVTtBQUFBLFFBQ1YsTUFBTSxDQUFDLFNBQVUsU0FBVSxVQUFVLFVBQVUsUUFBUTtBQUFBLFFBQ3ZELFVBQVU7QUFBQSxNQUNaLENBQUM7QUFDRCxXQUFLLGdCQUFnQixTQUFTLEVBQUU7QUFFaEMsV0FBSyxlQUFlLEtBQUssSUFBSSxVQUFVLEdBQUcsR0FBRyxlQUFlO0FBQUEsUUFDMUQsT0FBTyxFQUFFLEtBQUssSUFBSSxLQUFLLElBQUk7QUFBQSxRQUMzQixPQUFPLEVBQUUsS0FBSyxHQUFHLEtBQUssSUFBSTtBQUFBLFFBQzFCLE9BQU8sRUFBRSxPQUFPLEtBQUssS0FBSyxJQUFJO0FBQUEsUUFDOUIsT0FBTyxFQUFFLE9BQU8sR0FBRyxLQUFLLEVBQUU7QUFBQSxRQUMxQixVQUFVO0FBQUEsUUFDVixNQUFNLENBQUMsVUFBVSxVQUFVLFFBQVE7QUFBQSxRQUNuQyxVQUFVO0FBQUEsTUFDWixDQUFDO0FBQ0QsV0FBSyxhQUFhLFNBQVMsRUFBRTtBQUc3QixXQUFLLGVBQWUsS0FBSyxJQUFJLFVBQVUsSUFBSSxHQUFHLElBQUksR0FBRyxHQUFHLEdBQUcsVUFBVSxDQUFDLEVBQUUsU0FBUyxFQUFFO0FBR25GLFdBQUssYUFBYSxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsTUFBTSxFQUFFLFNBQVMsRUFBRTtBQUcxRCxXQUFLLE1BQU0sR0FBRyxlQUFlLENBQUMsWUFBa0M7QUFDOUQsWUFBSSxLQUFLLFdBQVk7QUFDckIsYUFBSyxZQUFZLEtBQUssYUFBYSxRQUFRLEdBQUcsUUFBUSxDQUFDO0FBQ3ZELGFBQUssVUFBVTtBQUFBLE1BQ2pCLENBQUM7QUFFRCxXQUFLLE1BQU0sR0FBRyxlQUFlLENBQUMsWUFBa0M7QUFDOUQsWUFBSSxLQUFLLFdBQVk7QUFDckIsY0FBTSxPQUFPLEtBQUssYUFBYSxRQUFRLEdBQUcsUUFBUSxDQUFDO0FBQ25ELFlBQUksQ0FBQyxLQUFNO0FBQ1gsYUFBSyxTQUFTLGtCQUFrQjtBQUNoQyxjQUFNLFNBQVMsS0FBSyxNQUFNLFVBQVUsS0FBSyxLQUFLLEtBQUssS0FBSyxLQUFLLFVBQVU7QUFDdkUsWUFBSSxPQUFPLFNBQVM7QUFDbEIsZUFBSyxzQkFBc0I7QUFDM0IsY0FBSSxPQUFPLFdBQVcsYUFBYyxNQUFLLFNBQVMsZUFBZTtBQUFBLG1CQUN4RCxPQUFPLFdBQVcsVUFBVyxNQUFLLFNBQVMsWUFBWTtBQUFBLGNBQzNELE1BQUssU0FBUyxVQUFVO0FBQzdCLGVBQUssVUFBVSxLQUFLLGNBQWM7QUFBQSxZQUNoQyxLQUFLLEtBQUs7QUFBQSxZQUNWLEtBQUssS0FBSztBQUFBLFlBQ1YsUUFBUSxPQUFPO0FBQUEsVUFDakIsQ0FBQztBQUFBLFFBQ0g7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLGFBQWE7QUFFbEIsV0FBSyxnQkFBZ0IsQ0FBQyxhQUFrQztBQUN0RCxhQUFLLGFBQWEsU0FBUyxPQUFPLFNBQVMsTUFBTTtBQUFBLE1BQ25EO0FBQ0EsV0FBSyxNQUFNLEdBQUcsVUFBVSxLQUFLLGFBQWE7QUFDMUMsV0FBSyxPQUFPLEtBQUssWUFBWSxNQUFNO0FBQ2pDLFlBQUksS0FBSyxlQUFlO0FBQ3RCLGVBQUssTUFBTSxJQUFJLFVBQVUsS0FBSyxhQUFhO0FBQUEsUUFDN0M7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLFVBQVUsS0FBSyxPQUFPO0FBQUEsSUFDN0I7QUFBQSxJQUVRLGFBQWEsR0FBVyxHQUFpQjtBQUMvQyxVQUFJLENBQUMsS0FBSyxhQUFhLENBQUMsS0FBSyxhQUFjO0FBQzNDLFdBQUssVUFBVSxZQUFZLElBQUksR0FBRyxJQUFJLENBQUMsRUFBRSxRQUFRLEdBQUcsQ0FBQztBQUNyRCxXQUFLLGFBQWEsWUFBWSxJQUFJLEdBQUcsSUFBSSxDQUFDLEVBQUUsUUFBUSxHQUFHLENBQUM7QUFDeEQsV0FBSyxjQUFjO0FBQ25CLFdBQUssbUJBQW1CLElBQUk7QUFDNUIsV0FBSyxlQUFlO0FBQ3BCLFdBQUsscUJBQXFCO0FBQzFCLFdBQUssVUFBVTtBQUFBLElBQ2pCO0FBQUEsSUFFUSxnQkFBc0I7QUFDNUIsWUFBTSxJQUFJLEtBQUssTUFBTTtBQUNyQixZQUFNLElBQUksS0FBSyxNQUFNO0FBQ3JCLFlBQU0sa0JBQWtCLEtBQUssT0FBTyxJQUFJO0FBQ3hDLFlBQU0scUJBQXFCLEtBQUssT0FBTyxJQUFJO0FBRTNDLFVBQUksU0FBUztBQUNiLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLFdBQVc7QUFFZixVQUFJLEtBQUssWUFBWTtBQUNuQixpQkFBUztBQUNULG9CQUFZO0FBQ1osa0JBQVU7QUFDVixtQkFBVztBQUFBLE1BQ2IsT0FBTztBQUNMLGNBQU0sV0FBVyxTQUFTLGVBQWUsU0FBUztBQUNsRCxjQUFNLFNBQVMsU0FBUyxlQUFlLGNBQWM7QUFDckQsY0FBTSxlQUFlLFdBQVcsU0FBUyxzQkFBc0IsRUFBRSxTQUFTO0FBQzFFLGNBQU0sV0FBVyxTQUFTLE9BQU8sc0JBQXNCLElBQUk7QUFFM0QsWUFBSSxpQkFBaUI7QUFDbkIsbUJBQVMsS0FBSyxJQUFJLEtBQUssS0FBSyxLQUFLLFlBQVksSUFBSSxFQUFFO0FBQ25ELHNCQUFZLFlBQVksU0FBUyxTQUFTLElBQUksS0FBSyxLQUFLLElBQUksU0FBUyxHQUFHLElBQUksS0FBSyxLQUFLLE1BQU0sSUFBSSxJQUFJO0FBQ3BHLG9CQUFVO0FBQ1YscUJBQVc7QUFBQSxRQUNiLE9BQU87QUFDTCxtQkFBUyxLQUFLLElBQUksSUFBSSxLQUFLLEtBQUssWUFBWSxJQUFJLEVBQUU7QUFDbEQsc0JBQVkscUJBQXFCLEtBQUs7QUFDdEMsb0JBQVUscUJBQXFCLEtBQUs7QUFDcEMscUJBQVcsWUFBWSxTQUFTLFFBQVEsSUFBSSxLQUFLLEtBQUssSUFBSSxTQUFTLElBQUksSUFBSSxLQUFLO0FBQUEsUUFDbEY7QUFBQSxNQUNGO0FBRUEsWUFBTSxTQUFTLEtBQUssSUFBSSxLQUFLLElBQUksVUFBVSxRQUFRO0FBQ25ELFlBQU0sU0FBUyxLQUFLLElBQUksS0FBSyxJQUFJLFNBQVMsU0FBUztBQUVuRCxXQUFLLFdBQVcsS0FBSyxNQUFNLEtBQUssSUFBSSxTQUFTLEtBQUssTUFBTSxNQUFNLFNBQVMsS0FBSyxNQUFNLE1BQU0sRUFBRSxDQUFDO0FBQzNGLFlBQU0sUUFBUSxLQUFLLFdBQVcsS0FBSyxNQUFNO0FBQ3pDLFlBQU0sUUFBUSxLQUFLLFdBQVcsS0FBSyxNQUFNO0FBRXpDLFdBQUssVUFBVSxLQUFLLE1BQU0sV0FBVyxTQUFTLFNBQVMsQ0FBQztBQUN4RCxXQUFLLFVBQVUsS0FBSyxNQUFNLFVBQVUsU0FBUyxTQUFTLENBQUM7QUFBQSxJQUN6RDtBQUFBLElBRVEsV0FBVyxHQUFXLEdBQXFDO0FBQ2pFLGFBQU87QUFBQSxRQUNMLEdBQUcsS0FBSyxXQUFXLElBQUksT0FBTyxLQUFLO0FBQUEsUUFDbkMsR0FBRyxLQUFLLFdBQVcsSUFBSSxPQUFPLEtBQUs7QUFBQSxNQUNyQztBQUFBLElBQ0Y7QUFBQSxJQUVRLGFBQWEsR0FBVyxHQUFnRDtBQUM5RSxZQUFNLE1BQU0sS0FBSyxPQUFPLElBQUksS0FBSyxXQUFXLEtBQUssUUFBUTtBQUN6RCxZQUFNLE1BQU0sS0FBSyxPQUFPLElBQUksS0FBSyxXQUFXLEtBQUssUUFBUTtBQUN6RCxVQUFJLE1BQU0sS0FBSyxPQUFPLEtBQUssTUFBTSxRQUFRLE1BQU0sS0FBSyxPQUFPLEtBQUssTUFBTSxLQUFNLFFBQU87QUFDbkYsYUFBTyxFQUFFLEtBQUssSUFBSTtBQUFBLElBQ3BCO0FBQUEsSUFFTyxlQUFxQjtBQUUxQixpQkFBVyxLQUFLLEtBQUssY0FBZSxHQUFFLFFBQVE7QUFDOUMsV0FBSyxnQkFBZ0IsQ0FBQztBQUN0QixXQUFLLGFBQWE7QUFFbEIsVUFBSSxLQUFLLGdCQUFnQjtBQUN2QixhQUFLLGVBQWUsUUFBUTtBQUM1QixhQUFLLGlCQUFpQjtBQUFBLE1BQ3hCO0FBRUEsV0FBSyxjQUFjO0FBRW5CLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLE1BQU0sS0FBSztBQUN4QyxpQkFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE1BQU0sTUFBTSxLQUFLO0FBQ3hDLGdCQUFNLElBQUksS0FBSyxNQUFNLE1BQU0sQ0FBQyxFQUFFLENBQUM7QUFDL0IsZ0JBQU0sTUFBTSxLQUFLLFdBQVcsR0FBRyxDQUFDO0FBQ2hDLGNBQUksTUFBTSxRQUFRO0FBQ2hCLGtCQUFNLElBQUksS0FBSyxJQUFJLE1BQU0sSUFBSSxHQUFHLElBQUksR0FBRyxZQUFZLEVBQUUsU0FBUyxDQUFDO0FBQy9ELGNBQUUsUUFBUSxXQUFXLEVBQUUsR0FBRyxHQUFHLGFBQWEsS0FBSyxDQUFDO0FBQ2hELGlCQUFLLGNBQWMsS0FBSyxDQUFDO0FBQUEsVUFDM0IsV0FBVyxNQUFNLFFBQVE7QUFDdkIsa0JBQU0sSUFBSSxLQUFLLElBQUksTUFBTSxJQUFJLEdBQUcsSUFBSSxHQUFHLFdBQVcsRUFBRSxTQUFTLENBQUM7QUFDOUQsY0FBRSxRQUFRLFdBQVcsRUFBRSxHQUFHLEdBQUcsYUFBYSxLQUFLLENBQUM7QUFDaEQsaUJBQUssY0FBYyxLQUFLLENBQUM7QUFDekIsaUJBQUssYUFBYTtBQUFBLFVBQ3BCLFdBQVcsTUFBTSxVQUFVO0FBQ3pCLGtCQUFNLElBQUksS0FBSyxJQUFJLE1BQU0sSUFBSSxHQUFHLElBQUksR0FBRyxjQUFjLEVBQUUsU0FBUyxDQUFDO0FBQ2pFLGNBQUUsUUFBUSxXQUFXLEVBQUUsR0FBRyxHQUFHLGFBQWEsS0FBSyxDQUFDO0FBQ2hELGlCQUFLLGNBQWMsS0FBSyxDQUFDO0FBQUEsVUFDM0I7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUVBLFVBQUksS0FBSyxNQUFNLFVBQVU7QUFDdkIsY0FBTSxLQUFLLEtBQUssTUFBTTtBQUN0QixjQUFNLE1BQU0sS0FBSyxXQUFXLEdBQUcsS0FBSyxHQUFHLEdBQUc7QUFDMUMsYUFBSyxpQkFBaUIsS0FBSyxJQUFJLE1BQU0sSUFBSSxHQUFHLElBQUksR0FBRyxVQUFVLEVBQUUsU0FBUyxFQUFFO0FBQUEsTUFDNUU7QUFFQSxXQUFLLHNCQUFzQjtBQUMzQixXQUFLLG1CQUFtQixJQUFJO0FBQzVCLFdBQUssZUFBZTtBQUNwQixXQUFLLHFCQUFxQjtBQUFBLElBQzVCO0FBQUEsSUFFTyx3QkFBOEI7QUFDbkMsaUJBQVcsS0FBSyxLQUFLLGVBQWUsT0FBTyxFQUFHLEdBQUUsUUFBUTtBQUN4RCxXQUFLLGVBQWUsTUFBTTtBQUUxQixlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssTUFBTSxNQUFNLEtBQUs7QUFDeEMsaUJBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLE1BQU0sS0FBSztBQUN4QyxnQkFBTSxLQUFLLEtBQUssTUFBTSxRQUFRLENBQUMsRUFBRSxDQUFDO0FBQ2xDLGNBQUksT0FBTyxPQUFRO0FBQ25CLGdCQUFNLE1BQU0sS0FBSyxXQUFXLEdBQUcsQ0FBQztBQUNoQyxnQkFBTSxNQUFNLE9BQU8sZUFBZSxxQkFBcUI7QUFDdkQsZ0JBQU0sSUFBSSxLQUFLLElBQUksTUFBTSxJQUFJLEdBQUcsSUFBSSxHQUFHLEdBQUcsRUFBRSxTQUFTLENBQUM7QUFDdEQsWUFBRSxlQUFlLEtBQUssV0FBVyxNQUFNLEtBQUssV0FBVyxJQUFJO0FBQzNELGVBQUssZUFBZSxJQUFJLEdBQUcsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDO0FBQUEsUUFDeEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsbUJBQW1CLE1BQXFCO0FBQzlDLGlCQUFXLEtBQUssS0FBSyxlQUFlO0FBQ2xDLGNBQU0sT0FBTyxFQUFFLFFBQVEsU0FBUztBQUNoQyxjQUFNLE1BQU0sS0FBSyxXQUFXLEtBQUssR0FBRyxLQUFLLENBQUM7QUFDMUMsVUFBRSxZQUFZLElBQUksR0FBRyxJQUFJLENBQUM7QUFDMUIsVUFBRSxlQUFlLEtBQUssV0FBVyxLQUFLLGFBQWEsS0FBSyxXQUFXLEtBQUssV0FBVztBQUFBLE1BQ3JGO0FBRUEsaUJBQVcsQ0FBQyxLQUFLLENBQUMsS0FBSyxLQUFLLGVBQWUsUUFBUSxHQUFHO0FBQ3BELGNBQU0sQ0FBQyxHQUFHLENBQUMsSUFBSSxJQUFJLE1BQU0sR0FBRyxFQUFFLElBQUksTUFBTTtBQUN4QyxjQUFNLE1BQU0sS0FBSyxXQUFXLEdBQUcsQ0FBQztBQUNoQyxVQUFFLFlBQVksSUFBSSxHQUFHLElBQUksQ0FBQztBQUMxQixVQUFFLGVBQWUsS0FBSyxXQUFXLE1BQU0sS0FBSyxXQUFXLElBQUk7QUFBQSxNQUM3RDtBQUVBLFlBQU0sU0FBUyxLQUFLLFdBQVcsS0FBSyxNQUFNLFFBQVEsS0FBSyxNQUFNLE1BQU07QUFDbkUsV0FBSyxhQUFhLE9BQU87QUFDekIsV0FBSyxhQUFhLE9BQU87QUFDekIsV0FBSyxpQkFBaUIsY0FBYyxLQUFLLE1BQU0sU0FBUztBQUN4RCxXQUFLLFdBQVcsZUFBZSxLQUFLLFdBQVcsTUFBTSxLQUFLLFdBQVcsSUFBSTtBQUN6RSxVQUFJLE1BQU07QUFDUixhQUFLLGFBQWEsT0FBTztBQUN6QixhQUFLLGFBQWEsT0FBTztBQUN6QixhQUFLLFdBQVcsWUFBWSxPQUFPLEdBQUcsT0FBTyxDQUFDO0FBQzlDLGFBQUssV0FBVyxZQUFZLEtBQUssY0FBYztBQUFBLE1BQ2pEO0FBRUEsVUFBSSxLQUFLLGtCQUFrQixLQUFLLE1BQU0sVUFBVTtBQUM5QyxjQUFNLEtBQUssS0FBSyxNQUFNO0FBQ3RCLGNBQU0sUUFBUSxLQUFLLFdBQVcsR0FBRyxLQUFLLEdBQUcsR0FBRztBQUM1QyxhQUFLLFlBQVksTUFBTTtBQUN2QixhQUFLLFlBQVksTUFBTTtBQUV2QixjQUFNLFVBQVUsY0FBQUEsUUFBTyxLQUFLLE1BQU0sR0FBRyxRQUFRLEdBQUcsS0FBSyxHQUFHLEdBQUcsS0FBSyxTQUFTLENBQUM7QUFDMUUsY0FBTSxLQUFLLEdBQUcsS0FBSyxPQUFPLEVBQUUsTUFBTSxHQUFHO0FBQ3JDLGNBQU0sS0FBSyxHQUFHLEtBQUssT0FBTyxFQUFFLE1BQU0sR0FBRztBQUNyQyxZQUFJLE9BQU8sS0FBSyxPQUFPLEdBQUc7QUFDeEIsZUFBSyxnQkFBZ0IsS0FBSyxNQUFNLElBQUksRUFBRTtBQUFBLFFBQ3hDO0FBRUEsY0FBTSxNQUFNLEtBQUssV0FBVztBQUM1QixhQUFLLGVBQWUsZUFBZSxLQUFLLE1BQU0sR0FBRztBQUNqRCxZQUFJLE1BQU07QUFDUixlQUFLLFlBQVksTUFBTTtBQUN2QixlQUFLLFlBQVksTUFBTTtBQUN2QixlQUFLLGVBQWUsWUFBWSxNQUFNLEdBQUcsTUFBTSxDQUFDO0FBQ2hELGVBQUssZUFBZSxZQUFZLEtBQUssYUFBYTtBQUFBLFFBQ3BEO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGlCQUF1QjtBQUM3QixZQUFNLElBQUksS0FBSztBQUNmLFFBQUUsTUFBTTtBQUNSLFlBQU0sUUFBUSxLQUFLLFdBQVcsS0FBSyxNQUFNO0FBQ3pDLFlBQU0sUUFBUSxLQUFLLFdBQVcsS0FBSyxNQUFNO0FBR3pDLFFBQUUsVUFBVSxRQUFVLElBQUk7QUFDMUIsUUFBRSxnQkFBZ0IsS0FBSyxVQUFVLEdBQUcsS0FBSyxVQUFVLEdBQUcsUUFBUSxJQUFJLFFBQVEsSUFBSSxFQUFFO0FBQ2hGLFFBQUUsVUFBVSxHQUFHLFNBQVUsSUFBSTtBQUM3QixRQUFFLGtCQUFrQixLQUFLLFVBQVUsR0FBRyxLQUFLLFVBQVUsR0FBRyxRQUFRLElBQUksUUFBUSxJQUFJLEVBQUU7QUFHbEYsVUFBSSxLQUFLLE1BQU0sTUFBTSxZQUFZLEtBQUssTUFBTSxNQUFNLFNBQVMsS0FBSyxTQUFTLEdBQUc7QUFDMUUsY0FBTSxPQUFPLEtBQUssTUFBTSxNQUFNLFNBQVM7QUFDdkMsbUJBQVcsUUFBUSxNQUFNO0FBQ3ZCLGdCQUFNLEtBQUssS0FBSyxVQUFVLEtBQUssTUFBTSxLQUFLO0FBQzFDLGdCQUFNLEtBQUssS0FBSyxVQUFVLEtBQUssTUFBTSxLQUFLO0FBQzFDLFlBQUUsVUFBVSxVQUFVLEdBQUc7QUFDekIsWUFBRSxTQUFTLEtBQUssR0FBRyxLQUFLLEdBQUcsS0FBSyxXQUFXLEdBQUcsS0FBSyxXQUFXLENBQUM7QUFDL0QsWUFBRSxVQUFVLEtBQUssVUFBVSxJQUFJO0FBQy9CLFlBQUUsV0FBVyxLQUFLLEdBQUcsS0FBSyxHQUFHLEtBQUssV0FBVyxHQUFHLEtBQUssV0FBVyxDQUFDO0FBQUEsUUFDbkU7QUFBQSxNQUNGO0FBR0EsWUFBTSxLQUFLLEtBQUssV0FBVyxLQUFLLE1BQU0sU0FBUyxLQUFLLEtBQUssTUFBTSxTQUFTLEdBQUc7QUFDM0UsUUFBRSxVQUFVLEdBQUcsU0FBVSxJQUFJO0FBQzdCLFFBQUUsYUFBYSxHQUFHLEdBQUcsR0FBRyxHQUFHLEtBQUssV0FBVyxJQUFJO0FBQUEsSUFDakQ7QUFBQSxJQUVPLHVCQUE2QjtBQUNsQyxZQUFNLEtBQUssS0FBSztBQUNoQixZQUFNLEtBQUssS0FBSztBQUNoQixTQUFHLE1BQU07QUFDVCxTQUFHLE1BQU07QUFFVCxZQUFNLEtBQUssS0FBSztBQUNoQixlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssTUFBTSxNQUFNLEtBQUs7QUFDeEMsaUJBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLE1BQU0sS0FBSztBQUN4QyxnQkFBTSxPQUFPLEtBQUssTUFBTSxNQUFNLENBQUMsRUFBRSxDQUFDO0FBQ2xDLGdCQUFNLElBQUksS0FBSyxVQUFVLElBQUk7QUFDN0IsZ0JBQU0sSUFBSSxLQUFLLFVBQVUsSUFBSTtBQUc3QixhQUFHLFVBQVUsR0FBRyxTQUFVLElBQUk7QUFDOUIsYUFBRyxXQUFXLEdBQUcsR0FBRyxJQUFJLEVBQUU7QUFFMUIsY0FBSSxTQUFTLFVBQVUsU0FBUyxVQUFVLFNBQVMsU0FBVTtBQUM3RCxjQUFJLENBQUMsS0FBSyxNQUFNLFdBQVcsR0FBRyxDQUFDLEVBQUc7QUFFbEMsZ0JBQU0sT0FBTyxLQUFLLE1BQU0sUUFBUSxHQUFHLENBQUM7QUFDcEMsY0FBSSxLQUFLLElBQUksSUFBSSxJQUFJLE1BQU07QUFDekIsZ0JBQUksUUFBUTtBQUNaLGdCQUFJLFFBQVE7QUFDWixnQkFBSSxPQUFPLEdBQUc7QUFDWixvQkFBTSxPQUFPLGNBQUFBLFFBQU8sS0FBSyxNQUFNLE9BQU8sSUFBSSxHQUFHLENBQUM7QUFFOUMsc0JBQVEsT0FBTyxPQUFPLFVBQVc7QUFDakMsc0JBQVEsT0FBTyxPQUFPO0FBQUEsWUFDeEIsT0FBTztBQUNMLG9CQUFNLE9BQU8sY0FBQUEsUUFBTyxLQUFLLE1BQU0sS0FBSyxJQUFJLElBQUksSUFBSSxJQUFJLEdBQUcsQ0FBQztBQUN4RCxzQkFBUTtBQUNSLHNCQUFRLE9BQU8sT0FBTztBQUFBLFlBQ3hCO0FBQ0EsZUFBRyxVQUFVLE9BQU8sS0FBSztBQUN6QixlQUFHLGdCQUFnQixJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUssR0FBRyxLQUFLLEdBQUcsQ0FBQztBQUNsRCxlQUFHLFVBQVUsS0FBSyxPQUFPLEtBQUssSUFBSSxNQUFNLFFBQVEsSUFBSSxDQUFDO0FBQ3JELGVBQUcsa0JBQWtCLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSyxHQUFHLEtBQUssR0FBRyxDQUFDO0FBQUEsVUFDdEQ7QUFHQSxnQkFBTSxRQUFRLEtBQUssTUFBTSxjQUFjLEdBQUcsQ0FBQztBQUMzQyxnQkFBTSxVQUFVLEtBQUssTUFBTSxLQUFLLEdBQUcsR0FBRyxLQUFLO0FBQzNDLGNBQUksS0FBSyxJQUFJLE9BQU8sSUFBSSxNQUFNO0FBQzVCLGtCQUFNLEtBQUssSUFBSSxLQUFLO0FBQ3BCLGtCQUFNLEtBQUssSUFBSSxLQUFLO0FBQ3BCLGtCQUFNLE1BQU0sY0FBYyxLQUFLO0FBQy9CLGtCQUFNLE1BQU0sS0FBSztBQUNqQixrQkFBTSxhQUFhLFdBQVcsSUFBSyxVQUFVLEtBQUssVUFBVyxVQUFZO0FBQ3pFLGtCQUFNLFFBQVEsY0FBQUEsUUFBTyxLQUFLLE1BQU0sT0FBTyxLQUFLLElBQUksT0FBTyxJQUFJLElBQUksTUFBTSxJQUFJO0FBRXpFLGtCQUFNLE9BQU8sS0FBSyxLQUFLLElBQUksR0FBRyxJQUFJO0FBQ2xDLGtCQUFNLE9BQU8sS0FBSyxLQUFLLElBQUksR0FBRyxJQUFJO0FBQ2xDLGtCQUFNLFFBQVEsS0FBSyxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU07QUFDMUMsa0JBQU0sUUFBUSxLQUFLLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTTtBQUcxQyxlQUFHLFVBQVUsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsWUFBWSxRQUFRLElBQUk7QUFDN0QsZUFBRyxVQUFVO0FBQ2IsZUFBRyxPQUFPLE9BQU8sS0FBSztBQUN0QixlQUFHLE9BQU8sTUFBTSxJQUFJO0FBQ3BCLGVBQUcsV0FBVztBQUdkLGVBQUcsVUFBVSxLQUFLLElBQUksS0FBSyxLQUFLLEtBQUssR0FBRyxZQUFZLEtBQUs7QUFDekQsZUFBRyxVQUFVO0FBQ2IsZUFBRyxPQUFPLE9BQU8sS0FBSztBQUN0QixlQUFHLE9BQU8sTUFBTSxJQUFJO0FBQ3BCLGVBQUcsV0FBVztBQUdkLGtCQUFNLFVBQVUsS0FBSztBQUNyQixrQkFBTSxVQUFVLE1BQU0sS0FBSyxLQUFLO0FBQ2hDLGtCQUFNLFdBQVcsTUFBTSxLQUFLLEtBQUs7QUFDakMsZUFBRyxVQUFVLFlBQVksS0FBSztBQUM5QixlQUFHO0FBQUEsY0FDRDtBQUFBLGNBQ0E7QUFBQSxjQUNBLE9BQU8sS0FBSyxJQUFJLE9BQU8sSUFBSTtBQUFBLGNBQzNCLE9BQU8sS0FBSyxJQUFJLE9BQU8sSUFBSTtBQUFBLGNBQzNCLE9BQU8sS0FBSyxJQUFJLFFBQVEsSUFBSTtBQUFBLGNBQzVCLE9BQU8sS0FBSyxJQUFJLFFBQVEsSUFBSTtBQUFBLFlBQzlCO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsWUFBa0I7QUFDeEIsWUFBTSxJQUFJLEtBQUs7QUFDZixRQUFFLE1BQU07QUFDUixVQUFJLENBQUMsS0FBSyxhQUFhLEtBQUssV0FBWTtBQUN4QyxVQUFJLENBQUMsS0FBSyxNQUFNLFlBQVksS0FBSyxVQUFVLEtBQUssS0FBSyxVQUFVLEdBQUcsRUFBRztBQUVyRSxZQUFNLElBQUksS0FBSyxVQUFVLEtBQUssVUFBVSxNQUFNLEtBQUs7QUFDbkQsWUFBTSxJQUFJLEtBQUssVUFBVSxLQUFLLFVBQVUsTUFBTSxLQUFLO0FBQ25ELFlBQU0sUUFDSixLQUFLLGVBQWUsZUFDaEIsV0FDQSxLQUFLLGVBQWUsWUFDbEIsV0FDQTtBQUNSLFFBQUUsVUFBVSxLQUFLLE9BQU8sR0FBRztBQUMzQixRQUFFLGtCQUFrQixJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUssV0FBVyxHQUFHLEtBQUssV0FBVyxHQUFHLENBQUM7QUFBQSxJQUMzRTtBQUFBLElBRU8sb0JBQWdDO0FBQ3JDLFlBQU0sTUFBTSxLQUFLLE1BQU0sS0FBSztBQUM1QixXQUFLLGtCQUFrQixHQUFHO0FBQzFCLFdBQUssVUFBVSxLQUFLLGlCQUFpQixHQUFHO0FBQ3hDLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxrQkFBa0IsS0FBdUI7QUFDL0MsV0FBSyxxQkFBcUI7QUFFMUIsWUFBTSxVQUFVLEtBQUssV0FBVyxJQUFJLEtBQUssSUFBSSxHQUFHO0FBQ2hELFVBQUksSUFBSSxjQUFjO0FBRXBCLGNBQU0sV0FBVyxLQUFLLFdBQVcsS0FBSyxNQUFNLFFBQVEsS0FBSyxNQUFNLE1BQU07QUFDckUsYUFBSyxhQUFhLFNBQVM7QUFDM0IsYUFBSyxhQUFhLFNBQVM7QUFDM0IsYUFBSyxhQUFhLFNBQVM7QUFDM0IsYUFBSyxhQUFhLFNBQVM7QUFDM0IsYUFBSyxpQkFBaUIsY0FBYyxLQUFLLE1BQU0sU0FBUztBQUFBLE1BQzFELE9BQU87QUFDTCxhQUFLLGFBQWEsUUFBUTtBQUMxQixhQUFLLGFBQWEsUUFBUTtBQUMxQixhQUFLLGlCQUFpQixjQUFjLEtBQUssTUFBTSxTQUFTO0FBQUEsTUFDMUQ7QUFFQSxVQUFJLEtBQUssa0JBQWtCLEtBQUssTUFBTSxVQUFVO0FBQzlDLGNBQU0sS0FBSyxLQUFLLE1BQU07QUFDdEIsY0FBTSxRQUFRLEtBQUssV0FBVyxHQUFHLEtBQUssR0FBRyxHQUFHO0FBQzVDLGFBQUssWUFBWSxNQUFNO0FBQ3ZCLGFBQUssWUFBWSxNQUFNO0FBQ3ZCLFlBQUksSUFBSSxjQUFjO0FBQ3BCLGVBQUssWUFBWSxNQUFNO0FBQ3ZCLGVBQUssWUFBWSxNQUFNO0FBQUEsUUFDekI7QUFDQSxjQUFNLFVBQVUsY0FBQUEsUUFBTyxLQUFLLE1BQU0sR0FBRyxRQUFRLEdBQUcsS0FBSyxHQUFHLEdBQUcsS0FBSyxTQUFTLENBQUM7QUFDMUUsY0FBTSxLQUFLLEdBQUcsS0FBSyxPQUFPLEVBQUUsTUFBTSxHQUFHO0FBQ3JDLGNBQU0sS0FBSyxHQUFHLEtBQUssT0FBTyxFQUFFLE1BQU0sR0FBRztBQUNyQyxZQUFJLE9BQU8sS0FBSyxPQUFPLEdBQUc7QUFDeEIsZUFBSyxnQkFBZ0IsS0FBSyxNQUFNLElBQUksRUFBRTtBQUFBLFFBQ3hDO0FBQUEsTUFDRjtBQUVBLFVBQUksS0FBSyxXQUFZO0FBRXJCLFVBQUksSUFBSSxVQUFVLFFBQVE7QUFDeEIsYUFBSyxTQUFTLFlBQVk7QUFDMUIsYUFBSyxnQkFBZ0IsUUFBUSxJQUFJLFFBQVEsR0FBRyxRQUFRLENBQUM7QUFDckQsYUFBSyxrQkFBa0IsUUFBUSxHQUFHLFFBQVEsSUFBSSxJQUFJLGtCQUFrQixTQUFTO0FBQUEsTUFDL0UsV0FBVyxJQUFJLFVBQVUsWUFBWSxJQUFJLFVBQVUsWUFBWTtBQUM3RCxhQUFLLFNBQVMsWUFBWTtBQUMxQixhQUFLLGdCQUFnQjtBQUNyQixhQUFLLGFBQWEsUUFBUSxJQUFJLFFBQVEsR0FBRyxRQUFRLENBQUM7QUFDbEQsY0FBTSxRQUFRLElBQUksVUFBVSxhQUFhLGtCQUFrQjtBQUMzRCxhQUFLLGtCQUFrQixRQUFRLEdBQUcsUUFBUSxJQUFJLElBQUksT0FBTyxTQUFTO0FBQUEsTUFDcEUsV0FBVyxJQUFJLFVBQVUsV0FBVztBQUNsQyxhQUFLLFNBQVMsWUFBWTtBQUMxQixhQUFLLGdCQUFnQixJQUFJO0FBQ3pCLFlBQUksS0FBSyxTQUFTLEdBQUc7QUFDbkIsZUFBSyxrQkFBa0IsUUFBUSxHQUFHLFFBQVEsSUFBSSxHQUFHLE1BQU0sU0FBUztBQUFBLFFBQ2xFO0FBQUEsTUFDRixXQUFXLElBQUksVUFBVSxjQUFjO0FBQ3JDLFlBQUksS0FBSyxTQUFTLEdBQUc7QUFDbkIsZUFBSyxTQUFTLGVBQWU7QUFDN0IsZUFBSyxrQkFBa0IsUUFBUSxHQUFHLFFBQVEsSUFBSSxHQUFHLFFBQVEsU0FBUztBQUFBLFFBQ3BFO0FBQUEsTUFDRixXQUFXLElBQUksVUFBVSxVQUFVLEtBQUssU0FBUyxHQUFHO0FBQ2xELGFBQUssU0FBUyxTQUFTO0FBQUEsTUFDekI7QUFBQSxJQUNGO0FBQUEsSUFFUSxnQkFBZ0IsWUFBWSxNQUFZO0FBQzlDLFdBQUssYUFBYSxTQUFTLFNBQVM7QUFDcEMsV0FBSyxPQUFPLGFBQWEsS0FBSyxZQUFZO0FBQzFDLFdBQUssT0FBTyxJQUFJO0FBQUEsUUFDZCxTQUFTLEtBQUs7QUFBQSxRQUNkLE9BQU87QUFBQSxRQUNQLFVBQVU7QUFBQSxRQUNWLE1BQU07QUFBQSxNQUNSLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSxrQkFBa0IsR0FBVyxHQUFXLE1BQWMsT0FBcUI7QUFDakYsWUFBTSxNQUFNLEtBQUssSUFDZCxLQUFLLEdBQUcsR0FBRyxNQUFNO0FBQUEsUUFDaEIsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsV0FBVztBQUFBLFFBQ1g7QUFBQSxRQUNBLFFBQVE7QUFBQSxRQUNSLGlCQUFpQjtBQUFBLE1BQ25CLENBQUMsRUFDQSxVQUFVLEdBQUcsRUFDYixTQUFTLEVBQUU7QUFFZCxXQUFLLE9BQU8sSUFBSTtBQUFBLFFBQ2QsU0FBUztBQUFBLFFBQ1QsR0FBRyxJQUFJO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxVQUFVO0FBQUEsUUFDVixNQUFNO0FBQUEsUUFDTixZQUFZLE1BQU0sSUFBSSxRQUFRO0FBQUEsTUFDaEMsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLGtCQUFrQixXQUF5QjtBQUNoRCxZQUFNLFNBQVMsS0FBSyxjQUFjLEtBQUs7QUFDdkMsVUFBSSxDQUFDLE9BQVE7QUFFYixZQUFNLGNBQWMsS0FBSyxhQUFhLElBQUksSUFBSSxLQUFLO0FBQ25ELFdBQUssYUFBYSxZQUFZO0FBRzlCLFlBQU0sV0FBVyxLQUFLLElBQUksS0FBSyxNQUFNLEtBQUssU0FBUyxHQUFHLEVBQUU7QUFDeEQsVUFBSSxXQUFXLEdBQUc7QUFDaEIsYUFBSyxhQUFhO0FBQ2xCLGlCQUFTLElBQUksR0FBRyxJQUFJLFVBQVUsS0FBSztBQUNqQyxlQUFLLGtCQUFrQjtBQUFBLFFBQ3pCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVPLE9BQU8sT0FBZSxPQUFxQjtBQUNoRCxZQUFNLEtBQUssS0FBSyxJQUFJLFFBQVEsS0FBTSxHQUFHO0FBQ3JDLFdBQUssYUFBYTtBQUVsQixXQUFLLGtCQUFrQixFQUFFO0FBR3pCLFlBQU0sV0FBVyxLQUFLLElBQUksR0FBRyxNQUFNLEtBQUssU0FBUyxJQUFJLEtBQUssR0FBRztBQUM3RCxXQUFLLGFBQWEsY0FBQUEsUUFBTyxLQUFLLE9BQU8sS0FBSyxZQUFZLEtBQUssWUFBWSxRQUFRO0FBQy9FLFdBQUssYUFBYSxjQUFBQSxRQUFPLEtBQUssT0FBTyxLQUFLLFlBQVksS0FBSyxZQUFZLFFBQVE7QUFDL0UsV0FBSyxXQUFXLFlBQVksS0FBSyxZQUFZLEtBQUssVUFBVTtBQUU1RCxZQUFNLFlBQVksY0FBQUEsUUFBTyxLQUFLLE1BQU0sS0FBSyxLQUFLLGlCQUFpQixLQUFLLFdBQVcsUUFBUTtBQUN2RixXQUFLLFdBQVcsWUFBWSxLQUFLLFdBQVcsV0FBVyxZQUFZLEtBQUssSUFBSSxHQUFHLEtBQUssRUFBRSxDQUFDO0FBR3ZGLFVBQUksS0FBSyxZQUFZO0FBQ25CLGNBQU0sUUFBUSxPQUFPLEtBQUssSUFBSSxLQUFLLFlBQVksR0FBRyxJQUFJO0FBQ3RELGFBQUssV0FBVyxlQUFlLEtBQUssV0FBVyxPQUFPLEtBQUssV0FBVyxLQUFLO0FBQUEsTUFDN0U7QUFHQSxVQUFJLEtBQUssa0JBQWtCLEtBQUssTUFBTSxVQUFVO0FBQzlDLGFBQUssWUFBWSxjQUFBQSxRQUFPLEtBQUssT0FBTyxLQUFLLFdBQVcsS0FBSyxXQUFXLFFBQVE7QUFDNUUsYUFBSyxZQUFZLGNBQUFBLFFBQU8sS0FBSyxPQUFPLEtBQUssV0FBVyxLQUFLLFdBQVcsUUFBUTtBQUM1RSxhQUFLLGVBQWUsWUFBWSxLQUFLLFdBQVcsS0FBSyxTQUFTO0FBQzlELGNBQU0sU0FBUyxjQUFBQSxRQUFPLEtBQUssTUFBTSxLQUFLLEtBQUssZ0JBQWdCLEtBQUssZUFBZSxRQUFRO0FBQ3ZGLGFBQUssZUFBZSxZQUFZLEtBQUssZUFBZSxXQUFXLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxFQUFFLENBQUM7QUFBQSxNQUM5RjtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUU1cEJPLE1BQU0saUJBQWlDO0FBQUEsSUFDNUM7QUFBQSxNQUNFLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxJQUNSO0FBQUEsRUFDRjtBQUVPLE1BQU0sV0FBNEM7QUFBQSxJQUN2RCxhQUFhO0FBQUEsTUFDWCxJQUFJO0FBQUEsTUFDSixLQUFLO0FBQUEsTUFDTCxPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsSUFDYjtBQUFBLElBQ0EsUUFBUTtBQUFBLE1BQ04sSUFBSTtBQUFBLE1BQ0osS0FBSztBQUFBLE1BQ0wsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLElBQ2I7QUFBQSxJQUNBLGdCQUFnQjtBQUFBLE1BQ2QsSUFBSTtBQUFBLE1BQ0osS0FBSztBQUFBLE1BQ0wsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLElBQ2I7QUFBQSxJQUNBLG1CQUFtQjtBQUFBLE1BQ2pCLElBQUk7QUFBQSxNQUNKLEtBQUs7QUFBQSxNQUNMLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQSxZQUFZO0FBQUEsTUFDVixJQUFJO0FBQUEsTUFDSixLQUFLO0FBQUEsTUFDTCxPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsSUFDYjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLGlCQUE4QjtBQUFBLElBQ3pDO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLEVBQ0Y7OztBQzlDTyxNQUFNLGdCQUFOLE1BQW9CO0FBQUEsSUFDakI7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFFQSxlQUFlO0FBQUEsSUFDZixpQkFBaUI7QUFBQSxJQUNqQixhQUE0QjtBQUFBLElBRXBDLFlBQVksV0FBeUI7QUFDbkMsV0FBSyxLQUFLO0FBRVYsV0FBSyxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQzNELFdBQUssVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUNqRCxXQUFLLGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFDdkQsV0FBSyxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQ3pELFdBQUssaUJBQWlCLFNBQVMsZUFBZSxpQkFBaUI7QUFDL0QsV0FBSyxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQ3JELFdBQUssY0FBYyxTQUFTLGVBQWUsY0FBYztBQUN6RCxXQUFLLGlCQUFpQixTQUFTLGVBQWUsaUJBQWlCO0FBQy9ELFdBQUssY0FBYyxTQUFTLGVBQWUsY0FBYztBQUV6RCxXQUFLLGVBQWUsU0FBUyxlQUFlLGdCQUFnQjtBQUM1RCxXQUFLLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFDakQsV0FBSyxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQ3ZELFdBQUssZUFBZSxTQUFTLGlCQUFpQixZQUFZO0FBRTFELFdBQUssZ0JBQWdCLFNBQVMsZUFBZSxnQkFBZ0I7QUFDN0QsV0FBSyxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQ3ZELFdBQUssY0FBYyxTQUFTLGVBQWUsY0FBYztBQUN6RCxXQUFLLFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFFbkQsV0FBSyxjQUFjLFNBQVMsaUJBQWlCLFdBQVc7QUFDeEQsV0FBSyxtQkFBbUIsU0FBUyxlQUFlLG1CQUFtQjtBQUNuRSxXQUFLLGdCQUFnQixTQUFTLGVBQWUsZ0JBQWdCO0FBRTdELFdBQUssZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUMzRCxXQUFLLGVBQWUsU0FBUyxlQUFlLGdCQUFnQjtBQUM1RCxXQUFLLFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFDbkQsV0FBSyxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBQ2pELFdBQUssVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUNqRCxXQUFLLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFFakQsV0FBSyxnQkFBZ0IsU0FBUyxlQUFlLGdCQUFnQjtBQUM3RCxXQUFLLGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFFM0QsV0FBSyxXQUFXO0FBQUEsSUFDbEI7QUFBQSxJQUVRLGFBQW1CO0FBQ3pCLFlBQU0sV0FBVyxTQUFTLGVBQWUsZ0JBQWdCO0FBQ3pELGVBQVMsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsWUFBWSxDQUFDO0FBRTlELFdBQUssYUFBYSxpQkFBaUIsU0FBUyxNQUFNLEtBQUssR0FBRyxhQUFhLENBQUM7QUFDeEUsZUFBUyxlQUFlLFVBQVUsRUFBRyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssR0FBRyxXQUFXLENBQUM7QUFDekYsZUFBUyxlQUFlLGFBQWEsRUFBRyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssR0FBRyxTQUFTLENBQUM7QUFDMUYsV0FBSyxRQUFRLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxHQUFHLGFBQWEsQ0FBQztBQUNuRSxlQUFTLGVBQWUsY0FBYyxFQUFHLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxhQUFhLENBQUM7QUFFNUYsV0FBSyxhQUFhLFFBQVEsQ0FBQyxRQUFRO0FBQ2pDLFlBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxnQkFBTSxLQUFLLE9BQU8sSUFBSSxRQUFRLFNBQVMsQ0FBQztBQUN4QyxlQUFLLEdBQUcsV0FBVyxFQUFFO0FBQUEsUUFDdkIsQ0FBQztBQUFBLE1BQ0gsQ0FBQztBQUVELFdBQUssY0FBYyxpQkFBaUIsU0FBUyxNQUFNO0FBQ2pELGNBQU0sTUFBTSxPQUFPLEtBQUssY0FBYyxLQUFLLElBQUk7QUFDL0MsYUFBSyxHQUFHLGFBQWEsR0FBRztBQUFBLE1BQzFCLENBQUM7QUFFRCxXQUFLLFlBQVksaUJBQWlCLFNBQVMsTUFBTTtBQUMvQyxjQUFNLElBQUksT0FBTyxLQUFLLFlBQVksS0FBSyxJQUFJO0FBQzNDLGFBQUssR0FBRyxXQUFXLENBQUM7QUFBQSxNQUN0QixDQUFDO0FBRUQsV0FBSyxZQUFZLFFBQVEsQ0FBQyxRQUFRO0FBQ2hDLFlBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxnQkFBTSxPQUFRLElBQUksUUFBUSxRQUFRO0FBQ2xDLGVBQUssR0FBRyxhQUFhLElBQUk7QUFBQSxRQUMzQixDQUFDO0FBQUEsTUFDSCxDQUFDO0FBRUQsZUFBUyxlQUFlLFVBQVUsRUFBRyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssY0FBYyxDQUFDO0FBQ3pGLFdBQUssUUFBUSxpQkFBaUIsU0FBUyxNQUFNO0FBQzNDLFlBQUksS0FBSyxlQUFlLEdBQUc7QUFDekIsZUFBSztBQUNMLGVBQUssZUFBZTtBQUFBLFFBQ3RCO0FBQUEsTUFDRixDQUFDO0FBQ0QsV0FBSyxRQUFRLGlCQUFpQixTQUFTLE1BQU07QUFDM0MsWUFBSSxLQUFLLGlCQUFpQixHQUFHO0FBQzNCLGVBQUssR0FBRyxtQkFBbUI7QUFBQSxRQUM3QjtBQUNBLFlBQUksS0FBSyxlQUFlLGVBQWUsU0FBUyxHQUFHO0FBQ2pELGVBQUs7QUFDTCxlQUFLLGVBQWU7QUFBQSxRQUN0QixPQUFPO0FBQ0wsZUFBSyxjQUFjO0FBQUEsUUFDckI7QUFBQSxNQUNGLENBQUM7QUFHRCxVQUFJLE9BQU8sYUFBYSxtQkFBbUIsRUFBRSxTQUFTO0FBQ3BELGNBQU0sTUFBTSxTQUFTLGVBQWUsYUFBYTtBQUNqRCxZQUFJLElBQUssS0FBSSxjQUFjO0FBQUEsTUFDN0I7QUFBQSxJQUNGO0FBQUEsSUFFTyxlQUFxQjtBQUMxQixXQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsV0FBSyxRQUFRLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDeEM7QUFBQSxJQUVPLGdCQUFzQjtBQUMzQixXQUFLLGVBQWU7QUFDcEIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxhQUFhLFVBQVUsT0FBTyxRQUFRO0FBQzNDLFdBQUssZUFBZSxVQUFVLElBQUksUUFBUTtBQUMxQyxXQUFLLGVBQWU7QUFBQSxJQUN0QjtBQUFBLElBRU8sZ0JBQXNCO0FBQzNCLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssYUFBYSxVQUFVLElBQUksUUFBUTtBQUN4QyxXQUFLLGVBQWUsVUFBVSxPQUFPLFFBQVE7QUFBQSxJQUMvQztBQUFBLElBRVEsaUJBQXVCO0FBQzdCLFlBQU0sT0FBTyxlQUFlLEtBQUssWUFBWTtBQUM3QyxXQUFLLGFBQWEsY0FBYyxRQUFRLEtBQUssZUFBZSxDQUFDLE9BQU8sZUFBZSxNQUFNO0FBQ3pGLFdBQUssU0FBUyxjQUFjLEtBQUs7QUFDakMsV0FBSyxRQUFRLGNBQWMsS0FBSztBQUNoQyxXQUFLLFFBQVEsTUFBTSxhQUFhLEtBQUssaUJBQWlCLElBQUksV0FBVztBQUNyRSxXQUFLLFFBQVEsY0FDWCxLQUFLLGlCQUFpQixlQUFlLFNBQVMsSUFBSSx5QkFBeUI7QUFBQSxJQUMvRTtBQUFBLElBRU8sVUFBVSxLQUFhLFVBQXNDLFFBQVEsYUFBYSxNQUFZO0FBQ25HLFdBQUssWUFBWSxjQUFjO0FBQy9CLFdBQUssWUFBWSxZQUFZO0FBQzdCLFdBQUssWUFBWSxVQUFVLE9BQU8sUUFBUTtBQUMxQyxVQUFJLEtBQUssZUFBZSxLQUFNLFFBQU8sYUFBYSxLQUFLLFVBQVU7QUFDakUsV0FBSyxhQUFhLE9BQU8sV0FBVyxNQUFNO0FBQ3hDLGFBQUssWUFBWSxVQUFVLElBQUksUUFBUTtBQUFBLE1BQ3pDLEdBQUcsVUFBVTtBQUFBLElBQ2Y7QUFBQSxJQUVPLGlCQUFpQixJQUFxQjtBQUMzQyxZQUFNLElBQUksU0FBUyxFQUFFO0FBQ3JCLFVBQUksQ0FBQyxFQUFHO0FBQ1IsV0FBSyxHQUFHLGFBQWEsSUFBSTtBQUN6QixXQUFLLGFBQWEsWUFBWTtBQUFBLCtCQUNILEVBQUUsR0FBRztBQUFBLGdDQUNKLEVBQUUsS0FBSztBQUFBLDhCQUNULEVBQUUsSUFBSTtBQUFBLHFFQUNpQyxFQUFFLFVBQVUsUUFBUSwrQkFBK0IsRUFBRSxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFLdkgsV0FBSyxjQUFjLFVBQVUsT0FBTyxRQUFRO0FBQzVDLGVBQVMsZUFBZSxpQkFBaUIsRUFBRyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssV0FBVyxDQUFDO0FBQUEsSUFDL0Y7QUFBQSxJQUVPLHVCQUF1QixZQUFvQixVQUF5QixTQUFrQixRQUEwQjtBQUNySCxZQUFNLE1BQU0sT0FBTyxVQUFVO0FBQzdCLFdBQUssR0FBRyxhQUFhLElBQUk7QUFDekIsV0FBSyxhQUFhLFlBQVk7QUFBQTtBQUFBLGdDQUVGLElBQUksSUFBSTtBQUFBO0FBQUE7QUFBQSxrQkFHdEIsWUFBWSxJQUFJLFdBQVc7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxVQU9uQyxVQUFVLHNGQUFzRix3RUFBd0U7QUFBQTtBQUFBO0FBRzlLLFdBQUssY0FBYyxVQUFVLE9BQU8sUUFBUTtBQUM1QyxlQUFTLGVBQWUsY0FBYyxFQUFHLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxXQUFXLENBQUM7QUFDMUYsZUFBUyxlQUFlLGdCQUFnQixFQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDekUsYUFBSyxXQUFXO0FBQ2hCLGVBQU87QUFBQSxNQUNULENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxlQUFxQjtBQUMxQixXQUFLLEdBQUcsYUFBYSxJQUFJO0FBQ3pCLFlBQU0sWUFBWSxlQUFlLElBQUksQ0FBQyxPQUFPO0FBQzNDLGNBQU0sSUFBSSxTQUFTLEVBQUU7QUFDckIsZUFBTztBQUFBO0FBQUEsZ0JBRUcsRUFBRSxLQUFLO0FBQUEsZUFDUixFQUFFLElBQUk7QUFBQTtBQUFBO0FBQUEsTUFHakIsQ0FBQyxFQUFFLEtBQUssRUFBRTtBQUVWLFdBQUssYUFBYSxZQUFZO0FBQUE7QUFBQTtBQUFBLFFBRzFCLFNBQVM7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUtiLFdBQUssY0FBYyxVQUFVLE9BQU8sUUFBUTtBQUM1QyxlQUFTLGVBQWUsaUJBQWlCLEVBQUcsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLFdBQVcsQ0FBQztBQUFBLElBQy9GO0FBQUEsSUFFTyxhQUFtQjtBQUN4QixXQUFLLGNBQWMsVUFBVSxJQUFJLFFBQVE7QUFDekMsV0FBSyxHQUFHLGFBQWEsS0FBSztBQUFBLElBQzVCO0FBQUEsSUFFTyxjQUF1QjtBQUM1QixhQUFPLENBQUMsS0FBSyxjQUFjLFVBQVUsU0FBUyxRQUFRO0FBQUEsSUFDeEQ7QUFBQSxJQUVPLEtBQUssT0FBMEIsU0FBd0I7QUFFNUQsVUFBSSxLQUFLLFdBQVcsc0JBQXNCLE9BQU8sUUFBUTtBQUN2RCxhQUFLLFdBQVcsWUFBWTtBQUM1QixlQUFPLFFBQVEsQ0FBQ0MsTUFBSyxRQUFRO0FBQzNCLGdCQUFNLE1BQU0sU0FBUyxjQUFjLFFBQVE7QUFDM0MsY0FBSSxZQUFZO0FBQ2hCLGNBQUksUUFBUSxNQUFNLE9BQU8sR0FBRztBQUM1QixjQUFJLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxHQUFHLGNBQWMsR0FBRyxDQUFDO0FBQzlELGVBQUssV0FBVyxZQUFZLEdBQUc7QUFBQSxRQUNqQyxDQUFDO0FBQUEsTUFDSDtBQUVBLFlBQU0sS0FBSyxLQUFLLFdBQVcsUUFBUSxFQUFFLFFBQVEsQ0FBQyxJQUFJLFFBQVE7QUFDeEQsY0FBTSxNQUFNO0FBQ1osY0FBTSxZQUFZLE1BQU0sZ0JBQWdCLFNBQVMsR0FBRztBQUNwRCxZQUFJLGNBQWMsWUFBWSxJQUFJLE1BQU0sQ0FBQyxZQUFPLElBQUksTUFBTSxDQUFDO0FBQzNELFlBQUksUUFBUSxPQUFPLEdBQUcsRUFBRTtBQUN4QixZQUFJLFVBQVUsT0FBTyxVQUFVLFFBQVEsTUFBTSxVQUFVO0FBQ3ZELFlBQUksVUFBVSxPQUFPLGFBQWEsU0FBUztBQUFBLE1BQzdDLENBQUM7QUFFRCxXQUFLLFlBQVksY0FBYyxPQUFPLE1BQU0sT0FBTztBQUNuRCxXQUFLLGVBQWUsY0FBYyxPQUFPLE1BQU0sVUFBVTtBQUN6RCxXQUFLLFVBQVUsY0FBYyxNQUFNLGFBQWEsT0FBTyxPQUFPLE1BQU0sUUFBUSxJQUFJO0FBQ2hGLFdBQUssWUFBWSxjQUFjLEdBQUcsTUFBTSxZQUFZLElBQUksTUFBTSxlQUFlO0FBQzdFLFdBQUssWUFBWSxZQUFZLFlBQVksTUFBTSxnQkFBZ0IsTUFBTSxrQkFBa0IsU0FBUyxNQUFNO0FBRXRHLFlBQU0sTUFBTSxPQUFPLE1BQU0sVUFBVTtBQUNuQyxXQUFLLGVBQWUsWUFBWSxpQkFBaUIsSUFBSSxFQUFFLEtBQUssSUFBSSxJQUFJLG9CQUFlLElBQUksYUFBYTtBQUdwRyxXQUFLLGFBQWEsY0FBYyxNQUFNLFVBQVUsVUFBVTtBQUMxRCxXQUFLLGFBQWEsWUFBWSxXQUFXLE1BQU0sVUFBVSxnQkFBZ0IsWUFBWTtBQUdyRixXQUFLLFdBQVcsY0FBYyxHQUFHLE1BQU0sS0FBSztBQUM1QyxXQUFLLGFBQWEsUUFBUSxDQUFDLFFBQVE7QUFDakMsWUFBSSxVQUFVLE9BQU8sVUFBVSxPQUFPLElBQUksUUFBUSxLQUFLLE1BQU0sTUFBTSxLQUFLO0FBQUEsTUFDMUUsQ0FBQztBQUdELFlBQU0sU0FBUyxLQUFLLE1BQU0sTUFBTSxVQUFVLEdBQUc7QUFDN0MsVUFBSSxPQUFPLEtBQUssY0FBYyxLQUFLLE1BQU0sUUFBUTtBQUMvQyxhQUFLLGNBQWMsUUFBUSxPQUFPLE1BQU07QUFBQSxNQUMxQztBQUNBLFdBQUssV0FBVyxjQUFjLEdBQUcsTUFBTTtBQUV2QyxZQUFNLFdBQVcsS0FBSyxNQUFNLE1BQU0sUUFBUSxHQUFHO0FBQzdDLFVBQUksT0FBTyxLQUFLLFlBQVksS0FBSyxNQUFNLFVBQVU7QUFDL0MsYUFBSyxZQUFZLFFBQVEsT0FBTyxRQUFRO0FBQUEsTUFDMUM7QUFDQSxXQUFLLFNBQVMsY0FBYyxNQUFNLE1BQU0sUUFBUSxDQUFDO0FBR2pELFdBQUssaUJBQWlCLGNBQWMsR0FBRyxNQUFNLGVBQWU7QUFDNUQsV0FBSyxjQUFjLGNBQWMsR0FBRyxNQUFNLFlBQVk7QUFDdEQsV0FBSyxZQUFZLFFBQVEsQ0FBQyxRQUFRO0FBQ2hDLGNBQU0sSUFBSSxJQUFJLFFBQVE7QUFDdEIsWUFBSSxVQUFVLE9BQU8scUJBQXFCLGtCQUFrQixjQUFjO0FBQzFFLFlBQUksTUFBTSxNQUFNLFlBQVk7QUFDMUIsY0FBSSxVQUFVLElBQUksVUFBVSxDQUFDLEVBQUU7QUFBQSxRQUNqQztBQUFBLE1BQ0YsQ0FBQztBQUVELFdBQUssUUFBUSxjQUFjLFVBQVUsVUFBVTtBQUcvQyxVQUFJLEtBQUssZ0JBQWdCO0FBQ3ZCLGFBQUssYUFBYSxVQUFVLE9BQU8sVUFBVSxLQUFLLFlBQVksQ0FBQztBQUFBLE1BQ2pFO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBVDVVQSxNQUFNLGVBQThCO0FBQUEsSUFDbEMsaUJBQWlCLENBQUM7QUFBQSxJQUNsQixjQUFjLENBQUM7QUFBQSxJQUNmLGNBQWM7QUFBQSxFQUNoQjtBQUVBLFdBQVMsK0JBQStCLE1BQXlCO0FBQy9ELFVBQU0sUUFBUyxLQUFLLFVBQWtCO0FBQ3RDLFVBQU0sWUFBWSxPQUFPLFVBQVUscUJBQXFCO0FBQ3hELFVBQU0sV0FBVyxPQUFPLFVBQVUsb0JBQW9CO0FBQ3RELFFBQUksQ0FBQyxhQUFhLENBQUMsWUFBWSxTQUFTLGlCQUFrQjtBQUMxRCxhQUFTLG1CQUFtQjtBQUM1QixVQUFNLFVBQVUsU0FBUztBQUN6QixhQUFTLE1BQU0sU0FBcUIsS0FBVSxJQUFTLElBQVM7QUFDOUQsY0FBUSxLQUFLLE1BQU0sS0FBSyxJQUFJLEVBQUU7QUFDOUIsWUFBTSxJQUFJLEtBQUs7QUFDZixZQUFNLFFBQVEsR0FBRyxRQUFRO0FBQ3pCLFlBQU0sV0FDSixDQUFDLEdBQUcsYUFDSixPQUFPLFVBQVUsZUFBQUMsUUFBTyxTQUFTLFNBQVMsVUFDMUMsT0FBTyxVQUFVLGVBQUFBLFFBQU8sU0FBUyxTQUFTLFVBQzFDLEVBQUUsT0FBTyxLQUNULEVBQUUsT0FBTyxLQUNULEVBQUUsT0FBTyxLQUNULEVBQUUsT0FBTztBQUNYLGdCQUFVLGVBQWUsWUFBWSxDQUFDO0FBQ3RDLFVBQUksVUFBVTtBQUNaLGNBQU0sSUFBSSxLQUFLLFNBQVM7QUFDeEIsVUFBRSxDQUFDLElBQUksSUFBSSxFQUFFLENBQUM7QUFDZCxVQUFFLENBQUMsSUFBSSxJQUFJLEVBQUUsQ0FBQztBQUNkLFVBQUUsQ0FBQyxJQUFJLElBQUksRUFBRSxDQUFDO0FBQ2QsVUFBRSxDQUFDLElBQUksSUFBSSxFQUFFLENBQUM7QUFBQSxNQUNoQjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsTUFBTSxrQkFBTixNQUFzQjtBQUFBLElBQ1osU0FBMkM7QUFBQSxJQUMzQyxhQUFhO0FBQUEsSUFDYixVQUFVO0FBQUEsSUFDVix3QkFBd0I7QUFBQSxJQUN4QixRQUFRO0FBQUEsSUFDUixhQUF1QjtBQUFBLElBQ3ZCLGdCQUFnQjtBQUFBLElBRWhCO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUEsa0JBQStCLG9CQUFJLElBQUk7QUFBQSxJQUN2QyxlQUErQixvQkFBSSxJQUFJO0FBQUEsSUFDdkMsZUFBZTtBQUFBLElBRXZCLGNBQWM7QUFDWixXQUFLLFFBQVEsSUFBSSxPQUFPLE9BQU8sQ0FBQyxDQUFDO0FBQ2pDLFdBQUssUUFBUSxJQUFJLFNBQVM7QUFDMUIsV0FBSyxRQUFRLElBQUksZUFBZTtBQUNoQyxXQUFLLE1BQU0sWUFBWSxLQUFLLE9BQU8sS0FBSyxLQUFLO0FBRTdDLFdBQUssTUFBTSxJQUFJLGNBQWM7QUFBQSxRQUMzQixhQUFhLE1BQU0sS0FBSyxVQUFVO0FBQUEsUUFDbEMsZUFBZSxDQUFDLFFBQVEsS0FBSyxZQUFZLEdBQUc7QUFBQSxRQUM1QyxjQUFjLE1BQU0sS0FBSyxXQUFXO0FBQUEsUUFDcEMsWUFBWSxNQUFNLEtBQUssU0FBUztBQUFBLFFBQ2hDLFVBQVUsTUFBTSxLQUFLLE9BQU87QUFBQSxRQUM1QixZQUFZLENBQUMsT0FBTyxLQUFLLFNBQVMsRUFBRTtBQUFBLFFBQ3BDLGNBQWMsQ0FBQyxRQUFRLEtBQUssV0FBVyxHQUFHO0FBQUEsUUFDMUMsWUFBWSxDQUFDLE1BQU0sS0FBSyxTQUFTLENBQUM7QUFBQSxRQUNsQyxjQUFjLENBQUMsTUFBTSxLQUFLLFFBQVEsQ0FBQztBQUFBLFFBQ25DLGNBQWMsTUFBTTtBQUNsQixlQUFLLE1BQU0sV0FBVztBQUN0QixlQUFLLFFBQVE7QUFBQSxRQUNmO0FBQUEsUUFDQSxvQkFBb0IsTUFBTTtBQUN4QixjQUFJLENBQUMsS0FBSyxRQUFTLE1BQUssV0FBVztBQUFBLFFBQ3JDO0FBQUEsUUFDQSxjQUFjLENBQUMsV0FBVztBQUN4QixjQUFJLFFBQVE7QUFDVixpQkFBSyx3QkFBd0IsS0FBSztBQUNsQyxpQkFBSyxVQUFVO0FBQ2YsaUJBQUssTUFBTSxXQUFXLEtBQUs7QUFBQSxVQUM3QixPQUFPO0FBQ0wsZ0JBQUksS0FBSyx1QkFBdUI7QUFDOUIsbUJBQUssVUFBVTtBQUNmLG1CQUFLLE1BQU0sV0FBVyxJQUFJO0FBQUEsWUFDNUI7QUFBQSxVQUNGO0FBQ0EsZUFBSyxRQUFRO0FBQUEsUUFDZjtBQUFBLE1BQ0YsQ0FBQztBQUVELFdBQUssS0FBSztBQUFBLElBQ1o7QUFBQSxJQUVBLE1BQWMsT0FBc0I7QUFFbEMsVUFBSTtBQUNGLGNBQU0sU0FBUyxNQUFNO0FBQUEsTUFDdkIsUUFBUTtBQUFBLE1BRVI7QUFDQSxZQUFNLFFBQVEsTUFBTSxVQUF5QixvQkFBb0IsWUFBWTtBQUM3RSxZQUFNLGdCQUFnQixRQUFRLENBQUMsTUFBTSxLQUFLLGdCQUFnQixJQUFJLENBQUMsQ0FBQztBQUNoRSxZQUFNLGFBQWEsUUFBUSxDQUFDLE1BQU0sS0FBSyxhQUFhLElBQUksQ0FBQyxDQUFDO0FBQzFELFdBQUssZUFBZSxRQUFRLE1BQU0sWUFBWTtBQUU5QyxXQUFLLE1BQU0sUUFBUTtBQUVuQixXQUFLLE9BQU8sSUFBSSxlQUFBQSxRQUFPLEtBQUs7QUFBQSxRQUMxQixNQUFNLGVBQUFBLFFBQU87QUFBQSxRQUNiLFFBQVE7QUFBQSxRQUNSLE9BQU8sT0FBTztBQUFBLFFBQ2QsUUFBUSxPQUFPO0FBQUEsUUFDZixpQkFBaUI7QUFBQSxRQUNqQixPQUFPO0FBQUEsVUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFVBQ25CLFlBQVksZUFBQUEsUUFBTyxNQUFNO0FBQUEsUUFDM0I7QUFBQSxRQUNBLFFBQVE7QUFBQSxVQUNOLFdBQVc7QUFBQSxVQUNYLGNBQWM7QUFBQSxRQUNoQjtBQUFBLFFBQ0EsV0FBVztBQUFBLFVBQ1QsVUFBVTtBQUFBLFFBQ1o7QUFBQSxRQUNBLE9BQU8sQ0FBQyxLQUFLLEtBQUs7QUFBQSxNQUNwQixDQUFDO0FBR0QsV0FBSyxLQUFLLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDNUQsVUFBRSxlQUFlO0FBQ2pCLGFBQUssVUFBVTtBQUNmLGFBQUssTUFBTSxXQUFXLEtBQUs7QUFBQSxNQUM3QixDQUFDO0FBRUQsV0FBSyxNQUFNLFVBQVUsR0FBRyxpQkFBaUIsQ0FBQyxRQUFRO0FBQ2hELFlBQUksS0FBSyxXQUFXLFVBQVc7QUFHL0IsWUFBSSxJQUFJLFVBQVUsVUFBVSxLQUFLLE1BQU0sb0JBQW9CLEdBQUc7QUFDNUQsZUFBSyxtQkFBbUIsUUFBUTtBQUFBLFFBQ2xDLFdBQVcsSUFBSSxvQkFBb0I7QUFDakMsZUFBSyxJQUFJO0FBQUEsWUFDUDtBQUFBLFlBQ0E7QUFBQSxZQUNBO0FBQUEsVUFDRjtBQUNBLGVBQUssbUJBQW1CLGdCQUFnQjtBQUFBLFFBQzFDLFdBQVcsSUFBSSxnQkFBZ0IsS0FBSyxNQUFNLFlBQVksR0FBRztBQUN2RCxlQUFLLG1CQUFtQixhQUFhO0FBQUEsUUFDdkM7QUFHQSxZQUFJLEtBQUssTUFBTSxpQkFBaUIsQ0FBQyxLQUFLLGVBQWU7QUFDbkQsZUFBSyxnQkFBZ0I7QUFDckIsZUFBSyxnQkFBZ0IsSUFBSSxLQUFLLFVBQVU7QUFDeEMsZUFBSyxnQkFBZ0I7QUFDckIsZUFBSyxNQUFNLGtCQUFrQjtBQUM3QixnQkFBTSxVQUFVLEtBQUssYUFBYSxPQUFPLFNBQVM7QUFDbEQsZUFBSyxJQUFJO0FBQUEsWUFDUCxLQUFLO0FBQUEsWUFDTCxLQUFLLE1BQU0sd0JBQXdCO0FBQUEsWUFDbkM7QUFBQSxZQUNBLE1BQU07QUFDSixrQkFBSSxRQUFTLE1BQUssWUFBWSxLQUFLLGFBQWEsQ0FBQztBQUFBLGtCQUM1QyxNQUFLLFlBQVksQ0FBQztBQUFBLFlBQ3pCO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFFQSxhQUFLLFFBQVE7QUFBQSxNQUNmLENBQUM7QUFFRCxXQUFLLE1BQU0sVUFBVSxHQUFHLGNBQWMsTUFBTTtBQUMxQyxhQUFLLFFBQVE7QUFBQSxNQUNmLENBQUM7QUFFRCxXQUFLLG1CQUFtQjtBQUN4QixXQUFLLFFBQVE7QUFBQSxJQUNmO0FBQUEsSUFFUSxrQkFBd0I7QUFDOUIsZ0JBQXlCLG9CQUFvQjtBQUFBLFFBQzNDLGlCQUFpQixNQUFNLEtBQUssS0FBSyxlQUFlO0FBQUEsUUFDaEQsY0FBYyxNQUFNLEtBQUssS0FBSyxZQUFZO0FBQUEsUUFDMUMsY0FBYyxLQUFLO0FBQUEsTUFDckIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLG1CQUFtQixJQUFxQjtBQUM5QyxVQUFJLEtBQUssYUFBYSxJQUFJLEVBQUUsS0FBSyxLQUFLLElBQUksWUFBWSxFQUFHO0FBQ3pELFdBQUssYUFBYSxJQUFJLEVBQUU7QUFDeEIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxJQUFJLGlCQUFpQixFQUFFO0FBQUEsSUFDOUI7QUFBQSxJQUVPLFlBQWtCO0FBQ3ZCLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFDL0IsV0FBSyxNQUFNLGtCQUFrQjtBQUM3QixXQUFLLE1BQU0sVUFBVTtBQUNyQixXQUFLLFNBQVM7QUFDZCxXQUFLLE1BQU0sWUFBWSxLQUFLO0FBQzVCLFdBQUssSUFBSSxhQUFhO0FBR3RCLFdBQUssWUFBWSxHQUFHLEtBQUs7QUFFekIsVUFBSSxDQUFDLEtBQUssY0FBYztBQUN0QixhQUFLLGVBQWU7QUFDcEIsYUFBSyxnQkFBZ0I7QUFDckIsYUFBSyxJQUFJLGNBQWM7QUFBQSxNQUN6QixPQUFPO0FBQ0wsYUFBSyxVQUFVO0FBQ2YsYUFBSyxNQUFNLFdBQVcsSUFBSTtBQUFBLE1BQzVCO0FBQ0EsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRU8sWUFBWSxPQUFlLFVBQVUsTUFBWTtBQUN0RCxZQUFNLFVBQVUsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLE9BQU8sU0FBUyxHQUFHLEtBQUssQ0FBQztBQUM5RCxXQUFLLGFBQWE7QUFDbEIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxVQUFVO0FBQ2YsV0FBSyxNQUFNLFdBQVcsS0FBSztBQUMzQixXQUFLLE1BQU0sVUFBVSxPQUFPLE9BQU8sQ0FBQztBQUNwQyxXQUFLLE1BQU0sYUFBYTtBQUV4QixVQUFJLFFBQVMsTUFBSyxNQUFNLFVBQVU7QUFFbEMsWUFBTSxlQUFlLE9BQU8sT0FBTyxFQUFFO0FBQ3JDLFVBQUksZ0JBQWdCLEtBQUssV0FBVyxXQUFXO0FBQzdDLGFBQUssbUJBQW1CLFlBQVk7QUFBQSxNQUN0QztBQUVBLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVRLGFBQW1CO0FBQ3pCLFdBQUssTUFBTSxrQkFBa0I7QUFDN0IsV0FBSyxNQUFNLFVBQVU7QUFDckIsV0FBSyxVQUFVLENBQUMsS0FBSztBQUNyQixXQUFLLE1BQU0sV0FBVyxLQUFLLE9BQU87QUFDbEMsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRVEsV0FBaUI7QUFDdkIsV0FBSyxNQUFNLGtCQUFrQjtBQUM3QixXQUFLLFVBQVU7QUFDZixXQUFLLE1BQU0sV0FBVyxLQUFLO0FBQzNCLFdBQUssTUFBTSxrQkFBa0I7QUFDN0IsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRVEsU0FBZTtBQUNyQixXQUFLLE1BQU0sa0JBQWtCO0FBQzdCLFdBQUssTUFBTSxVQUFVO0FBQ3JCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssTUFBTSxZQUFZO0FBQ3ZCLFdBQUssTUFBTSxhQUFhO0FBQ3hCLFdBQUssSUFBSSxVQUFVLDZEQUE2RCxRQUFRLEdBQUk7QUFDNUYsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRVEsU0FBUyxJQUFrQjtBQUNqQyxXQUFLLE1BQU0sa0JBQWtCO0FBQzdCLFdBQUssTUFBTSxVQUFVO0FBQ3JCLFdBQUssUUFBUTtBQUNiLFdBQUssTUFBTSxTQUFTLEVBQUU7QUFDdEIsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRVEsV0FBVyxLQUFtQjtBQUNwQyxXQUFLLE1BQU0sVUFBVSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxHQUFHLENBQUM7QUFDakQsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRVEsU0FBUyxPQUFxQjtBQUNwQyxXQUFLLE1BQU0sUUFBUSxLQUFLLElBQUksS0FBSyxLQUFLLElBQUksTUFBTSxLQUFLLENBQUM7QUFDdEQsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRVEsUUFBUSxNQUFzQjtBQUNwQyxXQUFLLE1BQU0sa0JBQWtCO0FBQzdCLFdBQUssTUFBTSxVQUFVO0FBQ3JCLFdBQUssYUFBYTtBQUNsQixXQUFLLE1BQU0sUUFBUSxJQUFJO0FBQ3ZCLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVPLG1CQUFzQztBQUMzQyxhQUFPO0FBQUEsUUFDTCxRQUFRLEtBQUs7QUFBQSxRQUNiLE9BQU8sS0FBSyxNQUFNO0FBQUEsUUFDbEIsT0FBTztBQUFBLFFBQ1AsWUFBWSxLQUFLO0FBQUEsUUFDakIsV0FBVyxPQUFPLEtBQUssVUFBVSxFQUFFO0FBQUEsUUFDbkMsU0FBUyxLQUFLLE1BQU07QUFBQSxRQUNwQixZQUFZLEtBQUssTUFBTTtBQUFBLFFBQ3ZCLFVBQVUsS0FBSyxNQUFNLHdCQUF3QjtBQUFBLFFBQzdDLGNBQWMsS0FBSyxNQUFNLGdCQUFnQjtBQUFBLFFBQ3pDLGlCQUFpQixPQUFPLEtBQUssVUFBVSxFQUFFO0FBQUEsUUFDekMsU0FBUyxLQUFLO0FBQUEsUUFDZCxPQUFPLEtBQUs7QUFBQSxRQUNaLFNBQVMsS0FBSyxNQUFNO0FBQUEsUUFDcEIsT0FBTyxLQUFLLE1BQU07QUFBQSxRQUNsQixZQUFZLEtBQUs7QUFBQSxRQUNqQixpQkFBaUIsS0FBSyxNQUFNO0FBQUEsUUFDNUIsY0FBYyxLQUFLLE1BQU07QUFBQSxRQUN6QixRQUFRLEVBQUUsS0FBSyxLQUFLLE1BQU0sUUFBUSxLQUFLLEtBQUssTUFBTSxPQUFPO0FBQUEsUUFDekQsZ0JBQWdCLE9BQU87QUFBQSxRQUN2QixpQkFBaUIsTUFBTSxLQUFLLEtBQUssZUFBZTtBQUFBLE1BQ2xEO0FBQUEsSUFDRjtBQUFBLElBRVEsVUFBZ0I7QUFDdEIsWUFBTSxPQUFPLEtBQUssaUJBQWlCO0FBQ25DLFdBQUssSUFBSSxLQUFLLE1BQU0sS0FBSyxNQUFNLFFBQVEsQ0FBQztBQUN4QyxVQUFJLE9BQU8sTUFBTTtBQUNmLGVBQU8sS0FBSyxRQUFRO0FBQUEsTUFDdEI7QUFBQSxJQUNGO0FBQUEsSUFFUSxxQkFBMkI7QUFDakMsYUFBTyxPQUFPO0FBQUEsUUFDWixPQUFPLEtBQUssaUJBQWlCO0FBQUEsUUFDN0IsS0FBSyxDQUFDLFlBQW9CO0FBQ3hCLGdCQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGdCQUFNLEtBQUssVUFBVTtBQUNyQixtQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsaUJBQUssTUFBTSxrQkFBa0IsRUFBRTtBQUFBLFVBQ2pDO0FBQ0EsZUFBSyxRQUFRO0FBQUEsUUFDZjtBQUFBLFFBQ0EsT0FBTyxNQUFNO0FBQ1gsZUFBSyxVQUFVO0FBQ2YsZUFBSyxNQUFNLFdBQVcsS0FBSztBQUMzQixlQUFLLFFBQVE7QUFBQSxRQUNmO0FBQUEsUUFDQSxRQUFRLE1BQU07QUFDWixlQUFLLFVBQVU7QUFDZixlQUFLLE1BQU0sV0FBVyxJQUFJO0FBQzFCLGVBQUssUUFBUTtBQUFBLFFBQ2Y7QUFBQSxRQUNBLFlBQVksQ0FBQyxVQUFrQjtBQUM3QixjQUFJLEtBQUssV0FBVyxRQUFTLE1BQUssVUFBVTtBQUM1QyxlQUFLLFlBQVksT0FBTyxLQUFLO0FBQUEsUUFDL0I7QUFBQSxRQUNBLFdBQVcsQ0FBQyxFQUFFLFNBQVMsT0FBTyxNQUFNLE1BQU07QUFDeEMsY0FBSSxZQUFZLE9BQVcsTUFBSyxXQUFXLE9BQU87QUFDbEQsY0FBSSxVQUFVLE9BQVcsTUFBSyxTQUFTLEtBQUs7QUFDNUMsY0FBSSxVQUFVLE9BQVcsTUFBSyxTQUFTLEtBQUs7QUFBQSxRQUM5QztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE1BQUksZ0JBQWdCOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgImx2bCIsICJQaGFzZXIiXQp9Cg==
