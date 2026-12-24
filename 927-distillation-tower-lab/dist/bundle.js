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

  // ../tmp/pf-build-phaser-shim-HDh4wq/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-HDh4wq/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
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

  // src/data/missions.ts
  var MISSIONS = [
    {
      id: "bio_ethanol",
      index: 0,
      title: "Batch 1: Bio-Ethanol & Water",
      shortTitle: "Bio-Ethanol",
      subtitle: "2 Fractions \u2022 Wide Boiling-Point Gap",
      realWorldContext: "Fermented plant sugars create a mix of Bio-Ethanol (fuel alcohol) and Water. Because ethanol boils 22\xB0C lower than water, a distillation column can separate them cleanly.",
      realWorldTakeaway: "Real biorefineries use tall multi-tray columns just like this to turn fermented corn or sugarcane broth into clean renewable fuel!",
      defaultHeat: 30,
      defaultTrays: 5,
      defaultReflux: 1.5,
      recommendedTrays: 6,
      recommendedReflux: 2.4,
      threeStarKwh: 28,
      twoStarKwh: 42,
      components: [
        {
          id: "ethanol",
          name: "Bio-Ethanol",
          shortName: "Ethanol",
          boilingPointC: 78,
          colorHex: "#38e8ff",
          colorInt: 3729663,
          feedFraction: 0.5,
          portIndex: 0,
          drawHeightRatio: 1,
          targetPurity: 90,
          targetVolumeL: 10
        },
        {
          id: "water",
          name: "Purified Water",
          shortName: "Water",
          boilingPointC: 100,
          colorHex: "#3b82f6",
          colorInt: 3900150,
          feedFraction: 0.5,
          portIndex: 1,
          drawHeightRatio: 0,
          targetPurity: 90,
          targetVolumeL: 10
        }
      ]
    },
    {
      id: "essential_oils",
      index: 1,
      title: "Batch 2: Botanical Essential Oils",
      shortTitle: "Essential Oils",
      subtitle: "3 Fractions \u2022 Closer Boiling Points",
      realWorldContext: "Botanical extracts contain fragrant Citrus Limonene, floral Lavender Linalool, and heavy Cedarwood Base. Their closer boiling points need extra trays and steady reflux.",
      realWorldTakeaway: "Perfumers and botanical labs use fractional distillation with side-draw ports to isolate delicate plant aromas without scorching them!",
      defaultHeat: 42,
      defaultTrays: 6,
      defaultReflux: 2,
      recommendedTrays: 9,
      recommendedReflux: 3.3,
      threeStarKwh: 44,
      twoStarKwh: 64,
      introConceptId: "side_draw",
      components: [
        {
          id: "limonene",
          name: "Citrus Limonene",
          shortName: "Citrus",
          boilingPointC: 176,
          colorHex: "#fbbf24",
          colorInt: 16498468,
          feedFraction: 0.34,
          portIndex: 0,
          drawHeightRatio: 1,
          targetPurity: 88,
          targetVolumeL: 8
        },
        {
          id: "linalool",
          name: "Lavender Linalool",
          shortName: "Lavender",
          boilingPointC: 198,
          colorHex: "#c084fc",
          colorInt: 12616956,
          feedFraction: 0.33,
          portIndex: 1,
          drawHeightRatio: 0.52,
          targetPurity: 84,
          targetVolumeL: 8
        },
        {
          id: "cedarwood",
          name: "Cedarwood Base",
          shortName: "Cedarwood",
          boilingPointC: 262,
          colorHex: "#f97316",
          colorInt: 16347926,
          feedFraction: 0.33,
          portIndex: 2,
          drawHeightRatio: 0,
          targetPurity: 88,
          targetVolumeL: 8
        }
      ]
    },
    {
      id: "crude_feedstock",
      index: 2,
      title: "Batch 3: Crude Feedstock Refinery",
      shortTitle: "Crude Feedstock",
      subtitle: "4 Fractions \u2022 Industrial Multi-Cut Tower",
      realWorldContext: "Industrial atmospheric towers separate crude feedstock into four useful cuts: Light Naphtha at the top, Kerosene and Diesel at side-draw trays, and Heavy Oil at the bottom.",
      realWorldTakeaway: "Every gallon of jet fuel, diesel, and chemical feedstock passes through massive 40-meter distillation columns tuned for maximum purity and minimal energy waste!",
      defaultHeat: 48,
      defaultTrays: 7,
      defaultReflux: 2.2,
      recommendedTrays: 11,
      recommendedReflux: 3.8,
      threeStarKwh: 64,
      twoStarKwh: 92,
      introConceptId: "crude_refining",
      components: [
        {
          id: "naphtha",
          name: "Light Naphtha",
          shortName: "Naphtha",
          boilingPointC: 95,
          colorHex: "#2dd4bf",
          colorInt: 3003583,
          feedFraction: 0.25,
          portIndex: 0,
          drawHeightRatio: 1,
          targetPurity: 86,
          targetVolumeL: 7
        },
        {
          id: "kerosene",
          name: "Kerosene Fuel",
          shortName: "Kerosene",
          boilingPointC: 210,
          colorHex: "#facc15",
          colorInt: 16436245,
          feedFraction: 0.25,
          portIndex: 1,
          drawHeightRatio: 0.66,
          targetPurity: 82,
          targetVolumeL: 7
        },
        {
          id: "diesel",
          name: "Diesel Oil",
          shortName: "Diesel",
          boilingPointC: 290,
          colorHex: "#fb923c",
          colorInt: 16486972,
          feedFraction: 0.25,
          portIndex: 2,
          drawHeightRatio: 0.34,
          targetPurity: 82,
          targetVolumeL: 7
        },
        {
          id: "heavy_oil",
          name: "Heavy Oil",
          shortName: "Heavy Oil",
          boilingPointC: 365,
          colorHex: "#ef4444",
          colorInt: 15680580,
          feedFraction: 0.25,
          portIndex: 3,
          drawHeightRatio: 0,
          targetPurity: 86,
          targetVolumeL: 7
        }
      ]
    }
  ];
  function getMissionById(id) {
    return MISSIONS.find((m) => m.id === id) ?? MISSIONS[0];
  }

  // src/sim/distillation.ts
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  var DistillationSim = class {
    mission;
    params;
    elapsedSeconds = 0;
    energyKwh = 0;
    floodLevel = 0;
    batchComplete = false;
    batchNeedsFlush = false;
    starsEarned = 0;
    portCollected = [];
    portPureMass = [];
    portInstantPurity = [];
    portFlowRate = [];
    constructor(mission) {
      this.mission = mission;
      this.params = {
        reboilerHeat: mission.defaultHeat,
        trayCount: mission.defaultTrays,
        refluxRatio: mission.defaultReflux
      };
      this.resetBatch(true);
    }
    getMission() {
      return this.mission;
    }
    loadMission(mission) {
      this.mission = mission;
      this.params = {
        reboilerHeat: mission.defaultHeat,
        trayCount: mission.defaultTrays,
        refluxRatio: mission.defaultReflux
      };
      this.resetBatch(true);
    }
    setParams(partial) {
      if (partial.reboilerHeat !== void 0) {
        this.params.reboilerHeat = clamp(Math.round(partial.reboilerHeat), 0, 100);
      }
      if (partial.trayCount !== void 0) {
        this.params.trayCount = clamp(Math.round(partial.trayCount), 4, 12);
      }
      if (partial.refluxRatio !== void 0) {
        this.params.refluxRatio = clamp(Math.round(partial.refluxRatio * 10) / 10, 0.5, 6);
      }
    }
    resetBatch(resetEnergy = true) {
      if (resetEnergy) {
        this.elapsedSeconds = 0;
        this.energyKwh = 0;
        this.floodLevel = 0;
      }
      this.batchComplete = false;
      this.batchNeedsFlush = false;
      this.starsEarned = 0;
      const count = this.mission.components.length;
      this.portCollected = new Array(count).fill(0);
      this.portPureMass = new Array(count).fill(0);
      this.portInstantPurity = new Array(count).fill(0);
      this.portFlowRate = new Array(count).fill(0);
    }
    flushFlasks() {
      this.resetBatch(false);
    }
    getFloodThreshold() {
      return Math.round(86 - (this.params.trayCount - 4) * 1.15);
    }
    step(dt) {
      if (dt <= 0) return this.getSnapshot();
      const safeDt = Math.min(dt, 0.1);
      if (!this.batchComplete) {
        this.elapsedSeconds += safeDt;
        const floodThreshold = this.getFloodThreshold();
        const heat = this.params.reboilerHeat;
        const trays = this.params.trayCount;
        const reflux = this.params.refluxRatio;
        if (heat > floodThreshold) {
          const excess = (heat - floodThreshold) / (100 - floodThreshold + 1);
          this.floodLevel = clamp(this.floodLevel + (0.38 + excess * 0.65) * safeDt, 0, 1);
        } else {
          this.floodLevel = clamp(this.floodLevel - 0.68 * safeDt, 0, 1);
        }
        const powerKw = this.computePowerKw();
        this.energyKwh += powerKw * safeDt * 0.45;
        const trayRatio = clamp(trays / this.mission.recommendedTrays, 0.35, 1.22);
        const refluxRatioNorm = clamp(reflux / this.mission.recommendedReflux, 0.35, 1.25);
        const trayTerm = trayRatio <= 1 ? trayRatio : 1 + (trayRatio - 1) * 0.28;
        const refluxTerm = refluxRatioNorm <= 1 ? refluxRatioNorm : 1 + (refluxRatioNorm - 1) * 0.25;
        const sepScore = 0.52 * trayTerm + 0.48 * refluxTerm;
        const heatDrive = clamp((heat - 20) / 56, 0, 1.25);
        const underheatPenalty = heat < 40 ? (40 - heat) * 0.7 : 0;
        const floodPenalty = this.floodLevel * 42;
        const comps = this.mission.components;
        let allVolumesFilled = true;
        let allPuritiesMet = true;
        for (let i = 0; i < comps.length; i++) {
          const c = comps[i];
          const isMiddleCut = c.drawHeightRatio > 0.05 && c.drawHeightRatio < 0.95;
          const cutDifficulty = isMiddleCut ? 3.5 : 0;
          const rawPurity = 56 + sepScore * 38.5 - cutDifficulty - underheatPenalty - floodPenalty;
          const instPurity = clamp(rawPurity, 22, 99.2);
          this.portInstantPurity[i] = instPurity;
          const refluxThrottle = 1 / (1 + reflux * 0.27);
          const floodChoke = 1 - this.floodLevel * 0.55;
          const baseSpeed = comps.length === 2 ? 1.15 : comps.length === 3 ? 0.96 : 0.86;
          const flowRate = heat > 22 && this.portCollected[i] < c.targetVolumeL ? baseSpeed * heatDrive * refluxThrottle * floodChoke : 0;
          this.portFlowRate[i] = flowRate;
          if (flowRate > 0) {
            const added = Math.min(flowRate * safeDt, c.targetVolumeL - this.portCollected[i]);
            this.portCollected[i] += added;
            this.portPureMass[i] += added * (instPurity / 100);
          }
          const avgPurity = this.portCollected[i] > 0.01 ? this.portPureMass[i] / this.portCollected[i] * 100 : instPurity;
          if (this.portCollected[i] < c.targetVolumeL - 0.01) {
            allVolumesFilled = false;
          }
          if (avgPurity < c.targetPurity) {
            allPuritiesMet = false;
          }
        }
        if (allVolumesFilled && allPuritiesMet) {
          this.batchComplete = true;
          this.batchNeedsFlush = false;
          if (this.energyKwh <= this.mission.threeStarKwh) {
            this.starsEarned = 3;
          } else if (this.energyKwh <= this.mission.twoStarKwh) {
            this.starsEarned = 2;
          } else {
            this.starsEarned = 1;
          }
        } else if (allVolumesFilled && !allPuritiesMet) {
          this.batchNeedsFlush = true;
        } else {
          this.batchNeedsFlush = false;
        }
      }
      return this.getSnapshot();
    }
    computePowerKw() {
      const heat = this.params.reboilerHeat;
      const trays = this.params.trayCount;
      const reflux = this.params.refluxRatio;
      return 0.28 + heat / 100 * 2.15 * (1 + (trays - 4) * 0.025) * (1 + reflux * 0.055) + this.floodLevel * 0.9;
    }
    getSnapshot() {
      const comps = this.mission.components;
      const minBp = comps[0].boilingPointC;
      const maxBp = comps[comps.length - 1].boilingPointC;
      const heatNorm = this.params.reboilerHeat / 100;
      const reboilerTempC = Math.round(lerp(24, maxBp + 32, clamp(heatNorm * 1.22, 0, 1.05)));
      const topTempC = Math.round(
        lerp(22, minBp + 14 - Math.min(8, this.params.refluxRatio * 1.4), clamp(heatNorm * 1.15, 0, 1))
      );
      const trays = [];
      const n = this.params.trayCount;
      for (let i = 0; i < n; i++) {
        const frac = n > 1 ? i / (n - 1) : 0.5;
        const tempC = Math.round(lerp(reboilerTempC - 6, topTempC + 4, frac));
        let bestComp = comps[0];
        let bestDist = Infinity;
        for (const c of comps) {
          const d = Math.abs(c.drawHeightRatio - frac);
          if (d < bestDist) {
            bestDist = d;
            bestComp = c;
          }
        }
        const baseLiquid = clamp(0.28 + heatNorm * 0.22 + this.params.refluxRatio * 0.04, 0.15, 0.72);
        trays.push({
          index: i,
          tempC,
          liquidLevel: baseLiquid + this.floodLevel * 0.85,
          dominantColorInt: bestComp.colorInt
        });
      }
      const ports = comps.map((c, idx) => {
        const collected = this.portCollected[idx] ?? 0;
        const inst = this.portInstantPurity[idx] ?? 0;
        const avg = collected > 0.01 ? this.portPureMass[idx] / collected * 100 : inst;
        const targetMet = collected >= c.targetVolumeL - 0.01 && avg >= c.targetPurity;
        return {
          componentId: c.id,
          name: c.name,
          shortName: c.shortName,
          boilingPointC: c.boilingPointC,
          colorHex: c.colorHex,
          colorInt: c.colorInt,
          drawHeightRatio: c.drawHeightRatio,
          targetPurity: c.targetPurity,
          targetVolumeL: c.targetVolumeL,
          collectedLiters: Math.round(collected * 100) / 100,
          instantPurity: Math.round(inst * 10) / 10,
          avgPurity: Math.round(avg * 10) / 10,
          flowRateLps: this.portFlowRate[idx] ?? 0,
          targetMet
        };
      });
      const floodThreshold = this.getFloodThreshold();
      const isFlooding = this.floodLevel > 0.15 || this.params.reboilerHeat > floodThreshold;
      return {
        missionId: this.mission.id,
        elapsedSeconds: this.elapsedSeconds,
        energyKwh: Math.round(this.energyKwh * 10) / 10,
        powerKw: Math.round(this.computePowerKw() * 100) / 100,
        reboilerTempC,
        topTempC,
        floodThreshold,
        floodLevel: this.floodLevel,
        isFlooding,
        isUnderheated: this.params.reboilerHeat < 25,
        vaporVelocity: clamp((this.params.reboilerHeat - 15) / 65, 0, 1.45),
        trays,
        ports,
        batchComplete: this.batchComplete,
        batchNeedsFlush: this.batchNeedsFlush,
        starsEarned: this.starsEarned
      };
    }
  };

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var LabScene = class extends import_phaser.default.Scene {
    bgImage;
    feedTank;
    towerGfx;
    particleGfx;
    labelGroup = [];
    bubbles = [];
    drops = [];
    feedDots = [];
    refluxDots = [];
    latestSnapshot;
    layout = {
      colX: 640,
      colTop: 110,
      colBottom: 560,
      colW: 136,
      colH: 450,
      reboilerTop: 500,
      reboilerH: 60,
      condenserX: 740,
      condenserY: 110,
      flaskBaseX: 830,
      feedTankX: 430,
      feedTankY: 460,
      feedTankScale: 0.55,
      compact: false
    };
    animTime = 0;
    bubbleSpawnAcc = 0;
    dropSpawnAcc = 0;
    onReadyCallback;
    onBubbleSfx;
    bubbleSfxCooldown = 0;
    constructor() {
      super({ key: "LabScene" });
    }
    setCallbacks(onReady, onBubbleSfx) {
      this.onReadyCallback = onReady;
      this.onBubbleSfx = onBubbleSfx;
    }
    setSnapshot(snapshot) {
      this.latestSnapshot = snapshot;
    }
    preload() {
      this.load.image("lab_bg", "assets/backgrounds/lab_bg.png");
      this.load.image("feed_tank", "assets/sprites/feed_tank.png");
    }
    create() {
      this.bubbles = [];
      this.drops = [];
      this.feedDots = [];
      this.refluxDots = [];
      this.labelGroup = [];
      this.animTime = 0;
      for (let i = 0; i < 6; i++) {
        this.feedDots.push({ t: i / 6, speed: 0.45, color: 3729663 });
        this.refluxDots.push({ t: i / 6, speed: 0.55, color: 3729663 });
      }
      this.bgImage = this.add.image(0, 0, "lab_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.feedTank = this.add.image(0, 0, "feed_tank").setOrigin(0.5, 1).setDepth(2);
      this.towerGfx = this.add.graphics().setDepth(3);
      this.particleGfx = this.add.graphics().setDepth(4);
      for (let i = 0; i < 16; i++) {
        const txt = this.add.text(0, 0, "", {
          fontFamily: "ChakraPetch, system-ui, sans-serif",
          fontSize: "13px",
          color: "#e8f6ff",
          stroke: "#071320",
          strokeThickness: 3
        }).setDepth(6).setVisible(false);
        this.labelGroup.push(txt);
      }
      this.handleResize(this.scale.width, this.scale.height);
      const resizeHandler = (gameSize) => {
        this.handleResize(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", resizeHandler);
      this.events.once("shutdown", () => {
        this.scale.off("resize", resizeHandler);
      });
      if (this.onReadyCallback) {
        this.onReadyCallback();
      }
    }
    handleResize(w, h) {
      if (!this.bgImage || !this.feedTank) return;
      const bgScale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
      this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);
      const isPortrait = h > w && w < 720;
      const isShortLandscape = h < 460;
      if (isPortrait) {
        const topSafe = 66;
        const bottomSafe = Math.max(h * 0.46, 320);
        const availH = Math.max(190, h - topSafe - bottomSafe);
        const colW = Math.min(96, w * 0.25);
        const colX = w * 0.45;
        const colTop = topSafe + 28;
        const colBottom = colTop + availH - 20;
        this.layout = {
          colX,
          colTop,
          colBottom,
          colW,
          colH: colBottom - colTop,
          reboilerTop: colBottom - Math.max(36, (colBottom - colTop) * 0.16),
          reboilerH: Math.max(36, (colBottom - colTop) * 0.16),
          condenserX: colX + colW * 0.95,
          condenserY: colTop + 8,
          flaskBaseX: colX + colW * 1.45,
          feedTankX: colX - colW * 1.15,
          feedTankY: colBottom + 4,
          feedTankScale: Math.min(0.42, availH * 0.35 / 256),
          compact: true
        };
      } else {
        const leftMargin = w < 960 ? 236 : 284;
        const rightMargin = w < 960 ? 218 : 264;
        const stageLeft = leftMargin;
        const stageRight = Math.max(stageLeft + 260, w - rightMargin);
        const stageW = stageRight - stageLeft;
        const stageCenterX = stageLeft + stageW * 0.45;
        const topSafe = isShortLandscape ? 54 : 84;
        const bottomSafe = isShortLandscape ? 78 : 122;
        const availH = Math.max(180, h - topSafe - bottomSafe);
        const colW = import_phaser.default.Math.Clamp(stageW * 0.25, 84, 146);
        const colTop = topSafe + 22;
        const colBottom = colTop + availH - 12;
        const reboilerH = Math.max(40, (colBottom - colTop) * 0.15);
        this.layout = {
          colX: stageCenterX,
          colTop,
          colBottom,
          colW,
          colH: colBottom - colTop,
          reboilerTop: colBottom - reboilerH,
          reboilerH,
          condenserX: stageCenterX + colW * 0.95,
          condenserY: colTop + 10,
          flaskBaseX: Math.min(stageRight - 46, stageCenterX + colW * 1.45),
          feedTankX: Math.max(stageLeft + 44, stageCenterX - colW * 1.18),
          feedTankY: colBottom + 4,
          feedTankScale: import_phaser.default.Math.Clamp(availH * 0.34 / 256, 0.32, 0.62),
          compact: isShortLandscape || stageW < 340
        };
      }
      this.feedTank.setPosition(this.layout.feedTankX, this.layout.feedTankY).setScale(this.layout.feedTankScale);
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.animTime += dt;
      this.bubbleSfxCooldown = Math.max(0, this.bubbleSfxCooldown - dt);
      if (!this.latestSnapshot || !this.towerGfx || !this.particleGfx) return;
      this.updateParticles(dt, this.latestSnapshot);
      this.drawTower(this.latestSnapshot);
      this.drawParticles(this.latestSnapshot);
    }
    updateParticles(dt, snap) {
      const L = this.layout;
      const vaporRate = snap.vaporVelocity;
      const comps = snap.ports;
      if (comps.length === 0) return;
      const spawnPerSec = 10 + vaporRate * 42 + snap.floodLevel * 28;
      this.bubbleSpawnAcc += spawnPerSec * dt;
      while (this.bubbleSpawnAcc >= 1 && this.bubbles.length < 150) {
        this.bubbleSpawnAcc -= 1;
        const comp = comps[Math.floor(Math.random() * comps.length)];
        const targetHeight = import_phaser.default.Math.Clamp(
          comp.drawHeightRatio + (Math.random() - 0.5) * 0.16 + (snap.isFlooding ? 0.25 : 0),
          0.08,
          1.02
        );
        this.bubbles.push({
          x: L.colX + (Math.random() - 0.5) * (L.colW - 22),
          y: L.colBottom - 10 - Math.random() * 14,
          vy: -(55 + vaporRate * 120 + Math.random() * 40),
          vx: (Math.random() - 0.5) * (snap.isFlooding ? 55 : 14),
          radius: 2.2 + Math.random() * 3.4,
          color: comp.colorInt,
          targetHeightRatio: targetHeight,
          alpha: 0.85,
          wobblePhase: Math.random() * Math.PI * 2
        });
        if (vaporRate > 0.35 && this.bubbleSfxCooldown <= 0 && Math.random() < 0.18) {
          this.bubbleSfxCooldown = 0.45 + Math.random() * 0.45;
          this.onBubbleSfx?.();
        }
      }
      const usableH = L.reboilerTop - (L.colTop + 18);
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        b.wobblePhase += dt * (snap.isFlooding ? 12 : 5);
        b.y += b.vy * dt;
        b.x += (b.vx + Math.sin(b.wobblePhase) * 14) * dt;
        const halfW = L.colW * 0.5 - 9;
        b.x = import_phaser.default.Math.Clamp(b.x, L.colX - halfW, L.colX + halfW);
        const currentRatio = 1 - (b.y - (L.colTop + 18)) / Math.max(1, usableH);
        if (currentRatio >= b.targetHeightRatio || b.y < L.colTop + 12) {
          b.alpha -= dt * 4.5;
          if (b.alpha <= 0) {
            this.bubbles.splice(i, 1);
          }
        }
      }
      const refluxRate = 4 + (snap.vaporVelocity > 0.1 ? 14 : 0) + snap.trays.length * 1.4;
      this.dropSpawnAcc += refluxRate * dt;
      while (this.dropSpawnAcc >= 1 && this.drops.length < 75) {
        this.dropSpawnAcc -= 1;
        const trayIdx = Math.floor(Math.random() * snap.trays.length);
        const tray = snap.trays[trayIdx];
        const frac = snap.trays.length > 1 ? trayIdx / (snap.trays.length - 1) : 0.5;
        const trayY = import_phaser.default.Math.Linear(L.reboilerTop - 16, L.colTop + 26, frac);
        const side = trayIdx % 2 === 0 ? -1 : 1;
        this.drops.push({
          x: L.colX + side * (L.colW * 0.34) + (Math.random() - 0.5) * 8,
          y: trayY + 2,
          vy: 50 + Math.random() * 45 - snap.floodLevel * 40,
          color: tray ? tray.dominantColorInt : 3729663,
          radius: 2.2 + Math.random() * 1.5,
          alpha: 0.85
        });
      }
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        d.y += d.vy * dt;
        d.alpha -= dt * 0.8;
        if (d.y > L.reboilerTop || d.alpha <= 0) {
          this.drops.splice(i, 1);
        }
      }
      const feedSpeed = 0.22 + vaporRate * 0.45;
      for (const dot of this.feedDots) {
        dot.t = (dot.t + feedSpeed * dt) % 1;
        dot.color = comps[Math.floor(comps.length / 2)].colorInt;
      }
      const refluxSpeed = 0.18 + vaporRate * 0.55;
      for (const dot of this.refluxDots) {
        dot.t = (dot.t + refluxSpeed * dt) % 1;
        dot.color = comps[0].colorInt;
      }
    }
    drawTower(snap) {
      const g = this.towerGfx;
      g.clear();
      for (const lbl of this.labelGroup) lbl.setVisible(false);
      let labelIdx = 0;
      const placeLabel = (x, y, text, color = "#e8f6ff", originX = 0.5, originY = 0.5, fontSize = "12px") => {
        if (labelIdx >= this.labelGroup.length) return;
        const lbl = this.labelGroup[labelIdx++];
        lbl.setText(text).setPosition(x, y).setOrigin(originX, originY).setColor(color).setFontSize(fontSize).setVisible(true);
      };
      const L = this.layout;
      const colLeft = L.colX - L.colW / 2;
      const colRight = L.colX + L.colW / 2;
      const feedY = L.colTop + L.colH * 0.52;
      const tankPipeX = L.feedTankX + 20 * L.feedTankScale;
      const tankPipeY = L.feedTankY - 82 * L.feedTankScale;
      g.lineStyle(8, 3362408, 1);
      g.beginPath();
      g.moveTo(tankPipeX, tankPipeY);
      g.lineTo(colLeft - 18, tankPipeY);
      g.lineTo(colLeft - 18, feedY);
      g.lineTo(colLeft, feedY);
      g.strokePath();
      g.lineStyle(3, 6454680, 0.9);
      g.strokePath();
      for (const dot of this.feedDots) {
        const p = this.samplePolyline(
          [
            { x: tankPipeX, y: tankPipeY },
            { x: colLeft - 18, y: tankPipeY },
            { x: colLeft - 18, y: feedY },
            { x: colLeft, y: feedY }
          ],
          dot.t
        );
        g.fillStyle(dot.color, 0.9);
        g.fillCircle(p.x, p.y, 3);
      }
      g.fillStyle(264980, 0.5);
      g.fillRoundedRect(colLeft - 5, L.colTop - 4, L.colW + 14, L.colH + 12, 18);
      g.fillStyle(3822186, 1);
      g.fillRoundedRect(colLeft - 6, L.colTop - 6, L.colW + 12, L.colH + 12, 16);
      g.fillStyle(661801, 0.94);
      g.fillRoundedRect(colLeft, L.colTop, L.colW, L.colH, 12);
      const heatIntensity = import_phaser.default.Math.Clamp((snap.reboilerTempC - 30) / 280, 0.08, 0.9);
      g.fillStyle(16739115, 0.14 + heatIntensity * 0.18);
      g.fillRect(colLeft + 2, L.reboilerTop - 20, L.colW - 4, L.reboilerH + 18);
      if (snap.floodLevel > 0.05) {
        const pulse = 0.16 + Math.sin(this.animTime * 9) * 0.08;
        g.fillStyle(15680580, snap.floodLevel * (0.28 + pulse));
        g.fillRoundedRect(colLeft + 2, L.colTop + 2, L.colW - 4, L.colH - 4, 10);
      }
      const bottomComp = snap.ports[snap.ports.length - 1];
      g.fillStyle(bottomComp ? bottomComp.colorInt : 3900150, 0.55);
      g.fillRoundedRect(colLeft + 3, L.reboilerTop + 6, L.colW - 6, L.reboilerH - 9, {
        tl: 0,
        tr: 0,
        bl: 10,
        br: 10
      });
      const coilGlow = import_phaser.default.Math.Clamp(snap.vaporVelocity * 0.85, 0.08, 1);
      const coilColor = import_phaser.default.Display.Color.Interpolate.ColorWithColor(
        import_phaser.default.Display.Color.ValueToColor(5398637),
        import_phaser.default.Display.Color.ValueToColor(16733986),
        100,
        Math.round(coilGlow * 100)
      );
      const coilHex = import_phaser.default.Display.Color.GetColor(coilColor.r, coilColor.g, coilColor.b);
      if (coilGlow > 0.25) {
        g.lineStyle(9, 16743209, coilGlow * 0.35);
        this.drawCoilPath(g, colLeft + 14, L.reboilerTop + L.reboilerH * 0.55, L.colW - 28, 14);
      }
      g.lineStyle(4, coilHex, 1);
      this.drawCoilPath(g, colLeft + 14, L.reboilerTop + L.reboilerH * 0.55, L.colW - 28, 14);
      const trayCount = snap.trays.length;
      const trayAreaTop = L.colTop + 24;
      const trayAreaBottom = L.reboilerTop - 16;
      for (let i = 0; i < trayCount; i++) {
        const tray = snap.trays[i];
        const frac = trayCount > 1 ? i / (trayCount - 1) : 0.5;
        const y = import_phaser.default.Math.Linear(trayAreaBottom, trayAreaTop, frac);
        const downcomerLeft = i % 2 === 0;
        const plateStart = downcomerLeft ? colLeft + 18 : colLeft + 4;
        const plateEnd = downcomerLeft ? colRight - 4 : colRight - 18;
        const plateW = plateEnd - plateStart;
        const liqH = import_phaser.default.Math.Clamp(3 + tray.liquidLevel * 7, 3, 18);
        g.fillStyle(tray.dominantColorInt, 0.45 + Math.min(0.4, snap.floodLevel * 0.4));
        g.fillRect(plateStart, y - liqH, plateW, liqH);
        if (snap.floodLevel > 0.12) {
          g.fillStyle(16708551, snap.floodLevel * 0.72);
          const foamStep = 10;
          for (let fx = plateStart + 4; fx < plateEnd - 4; fx += foamStep) {
            const jitter = Math.sin(this.animTime * 12 + fx + i) * 2.5;
            g.fillCircle(fx, y - liqH + jitter, 2.5 + snap.floodLevel * 2);
          }
        }
        g.fillStyle(10466248, 0.95);
        g.fillRect(plateStart, y, plateW, 3);
        const capCount = Math.max(3, Math.floor(plateW / 20));
        g.fillStyle(14279404, 0.9);
        for (let c = 0; c < capCount; c++) {
          const cx = plateStart + (c + 0.5) / capCount * plateW;
          g.fillRect(cx - 4, y - 3, 8, 3);
        }
        const weirX = downcomerLeft ? plateStart : plateEnd - 3;
        g.fillStyle(8095636, 0.95);
        g.fillRect(weirX, y - 5, 3, 12);
        if (!L.compact && (i === 0 || i === trayCount - 1 || i === Math.floor(trayCount / 2))) {
          placeLabel(colLeft - 10, y, `${tray.tempC}\xB0C`, "#9ec0d9", 1, 0.5, "11px");
        }
      }
      const topPipeY = L.colTop - 16;
      const condX = L.condenserX;
      const condY = L.colTop + 14;
      const topColor = snap.ports[0]?.colorInt ?? 3729663;
      g.lineStyle(7, 3822186, 1);
      g.beginPath();
      g.moveTo(L.colX, L.colTop);
      g.lineTo(L.colX, topPipeY);
      g.lineTo(condX, topPipeY);
      g.lineTo(condX, condY);
      g.strokePath();
      g.fillStyle(1782861, 0.95);
      g.lineStyle(2, 3729663, 0.85);
      g.fillRoundedRect(condX - 20, condY, 40, 34, 8);
      g.strokeRoundedRect(condX - 20, condY, 40, 34, 8);
      g.lineStyle(2.5, 8246268, 0.95);
      this.drawCoilPath(g, condX - 13, condY + 17, 26, 12);
      const refluxY = condY + 46;
      g.lineStyle(6, 3362408, 1);
      g.beginPath();
      g.moveTo(condX, condY + 34);
      g.lineTo(condX, refluxY);
      g.lineTo(colRight, refluxY);
      g.strokePath();
      for (const dot of this.refluxDots) {
        const p = this.samplePolyline(
          [
            { x: condX, y: condY + 34 },
            { x: condX, y: refluxY },
            { x: colRight, y: refluxY }
          ],
          dot.t
        );
        g.fillStyle(topColor, 0.95);
        g.fillCircle(p.x, p.y, 2.8);
      }
      if (!L.compact) {
        placeLabel(condX, topPipeY - 12, "CONDENSER", "#7dd3fc", 0.5, 0.5, "11px");
        placeLabel(L.colX, L.colBottom + 16, `REBOILER ${snap.reboilerTempC}\xB0C`, "#fbbf24", 0.5, 0.5, "12px");
      }
      const ports = snap.ports;
      const flaskW = L.compact ? 30 : 38;
      const flaskH = L.compact ? 42 : 52;
      const flaskX = L.flaskBaseX;
      for (let i = 0; i < ports.length; i++) {
        const port = ports[i];
        const portY = port.drawHeightRatio >= 0.95 ? refluxY : port.drawHeightRatio <= 0.05 ? L.reboilerTop + L.reboilerH * 0.5 : import_phaser.default.Math.Linear(trayAreaBottom, trayAreaTop, port.drawHeightRatio);
        const flaskSlotY = ports.length === 1 ? L.colTop + L.colH * 0.5 : import_phaser.default.Math.Linear(L.colTop + 56, L.colBottom - 26, i / (ports.length - 1));
        const startX = port.drawHeightRatio >= 0.95 ? condX : colRight;
        const midX = (startX + flaskX) * 0.5;
        g.lineStyle(5, 3822186, 1);
        g.beginPath();
        g.moveTo(startX, portY);
        g.lineTo(midX, portY);
        g.lineTo(midX, flaskSlotY - flaskH * 0.45);
        g.lineTo(flaskX, flaskSlotY - flaskH * 0.45);
        g.strokePath();
        if (port.flowRateLps > 0.01) {
          g.lineStyle(2, port.colorInt, 0.85);
          g.strokePath();
        }
        const fx = flaskX - flaskW / 2;
        const fy = flaskSlotY - flaskH / 2;
        g.fillStyle(728368, 0.86);
        g.fillRoundedRect(fx, fy, flaskW, flaskH, 7);
        const fillRatio = import_phaser.default.Math.Clamp(port.collectedLiters / port.targetVolumeL, 0, 1);
        if (fillRatio > 0.01) {
          const liqH = (flaskH - 6) * fillRatio;
          g.fillStyle(port.colorInt, 0.82);
          g.fillRoundedRect(fx + 3, fy + flaskH - 3 - liqH, flaskW - 6, liqH, {
            tl: 2,
            tr: 2,
            bl: 5,
            br: 5
          });
        }
        const borderColor = port.targetMet ? 4906624 : 8246268;
        g.lineStyle(2, borderColor, 0.9);
        g.strokeRoundedRect(fx, fy, flaskW, flaskH, 7);
        g.lineStyle(1.5, 16777215, 0.35);
        g.lineBetween(fx + 5, fy + 6, fx + 5, fy + flaskH - 8);
        const purityStr = `${Math.round(port.avgPurity)}%`;
        const purityColor = port.avgPurity >= port.targetPurity ? "#4ade80" : "#fbbf24";
        placeLabel(flaskX, fy - 10, purityStr, purityColor, 0.5, 0.5, "12px");
        if (!L.compact) {
          placeLabel(flaskX, fy + flaskH + 10, port.shortName, "#d6ecff", 0.5, 0.5, "11px");
        }
      }
      g.lineStyle(3, 16777215, 0.14);
      g.lineBetween(colLeft + 9, L.colTop + 14, colLeft + 9, L.colBottom - 14);
      g.lineStyle(1.5, 3729663, 0.45);
      g.strokeRoundedRect(colLeft, L.colTop, L.colW, L.colH, 12);
    }
    drawParticles(_snap) {
      const g = this.particleGfx;
      g.clear();
      for (const b of this.bubbles) {
        g.fillStyle(b.color, b.alpha * 0.45);
        g.fillCircle(b.x, b.y, b.radius + 1.2);
        g.fillStyle(16777215, b.alpha * 0.85);
        g.fillCircle(b.x - b.radius * 0.25, b.y - b.radius * 0.25, b.radius * 0.55);
      }
      for (const d of this.drops) {
        g.fillStyle(d.color, d.alpha);
        g.fillCircle(d.x, d.y, d.radius);
      }
    }
    drawCoilPath(g, startX, centerY, width, amp) {
      const segs = 6;
      g.beginPath();
      g.moveTo(startX, centerY);
      for (let i = 1; i <= segs; i++) {
        const x = startX + width * i / segs;
        const y = i === segs ? centerY : centerY + (i % 2 === 1 ? -amp : amp);
        g.lineTo(x, y);
      }
      g.strokePath();
    }
    samplePolyline(pts, t) {
      let total = 0;
      const segLens = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
        segLens.push(len);
        total += len;
      }
      let dist = t * total;
      for (let i = 0; i < segLens.length; i++) {
        if (dist <= segLens[i] || i === segLens.length - 1) {
          const localT = segLens[i] > 0 ? dist / segLens[i] : 0;
          return {
            x: import_phaser.default.Math.Linear(pts[i].x, pts[i + 1].x, localT),
            y: import_phaser.default.Math.Linear(pts[i].y, pts[i + 1].y, localT)
          };
        }
        dist -= segLens[i];
      }
      return pts[0];
    }
  };

  // src/data/glossary.ts
  var GLOSSARY_TERMS = [
    {
      id: "boiling_point",
      title: "Boiling Point (\xB0C)",
      definition: "The temperature where a liquid turns into vapor bubbles. Lighter molecules have lower boiling points, so they evaporate first and climb toward the top of the tower.",
      analogy: "Think of a race: light vapors sprint to the top floor while heavier liquids stay on the lower floors."
    },
    {
      id: "reboiler_heat",
      title: "Reboiler Heat (%)",
      definition: "The heater at the bottom of the tower that boils the mixed liquid into rising vapor. Too little heat stalls separation; too much heat causes a Vapor Flood.",
      analogy: "Like turning up the stove under a pot of soup\u2014enough heat creates a steady simmer, while max heat makes it boil over!"
    },
    {
      id: "trays",
      title: "Separation Trays (4\u201312)",
      definition: "Stacked perforated plates inside the tower where rising hot vapor bubbles through cooler liquid. Each tray gives molecules another chance to separate by boiling point.",
      analogy: "More trays act like extra sorting filters\u2014great for separating liquids with close boiling points, though they narrow your flood margin slightly."
    },
    {
      id: "reflux_ratio",
      title: "Top Reflux Ratio (R : 1)",
      definition: "How much condensed liquid from the top condenser is sent back down the tower compared to how much is collected as product. Higher reflux boosts purity but slows down collection and uses more energy per liter.",
      analogy: "Like rinsing dishes a second time: sending some clean liquid back down washes away stray heavy molecules, making the top product extra pure!"
    },
    {
      id: "vapor_flood",
      title: "Vapor Flood",
      definition: "A hydraulic backup that happens when reboiler heat is too high. Upward vapor rushes so fast through the tray holes that condensed liquid cannot drain downward, causing foam and ruined purity.",
      analogy: "Imagine trying to walk down a narrow staircase while a huge crowd sprints upward\u2014everything jams up until you slow the rush!"
    },
    {
      id: "side_draw",
      title: "Side-Draw Ports",
      definition: "Outlets built into middle trays of the tower. Because the tower is hotter at the bottom and cooler at the top, medium-boiling liquids naturally pool on middle trays where they can be drawn off.",
      analogy: "Like elevator stops on different floors\u2014each chemical exits at the exact floor matching its boiling temperature."
    },
    {
      id: "purity",
      title: "Fraction Purity (%)",
      definition: 'The percentage of the desired chemical inside a collection flask. If contaminated liquid enters a flask early, click "Flush Flasks" after tuning the tower to collect a clean batch.',
      analogy: "92% purity means 92 out of every 100 drops in the flask are the exact ingredient you wanted."
    },
    {
      id: "crude_refining",
      title: "Multi-Cut Fractional Refining",
      definition: "Real refineries separate complex mixtures into 4 or more cuts at once using 10\u201312+ theoretical trays, careful heat right below the flood limit, and high reflux to keep neighboring fuels from mixing.",
      analogy: "One tall tower acts like a whole factory in a single column\u2014sorting light naphtha, jet fuel, diesel, and heavy oil simultaneously!"
    },
    {
      id: "energy",
      title: "Energy Efficiency (kWh)",
      definition: "Total electrical energy spent by the reboiler to finish the batch. Higher heat and overly high reflux burn more kWh. Find the sweet spot that hits target purity with the least energy for 3 Stars!",
      analogy: "Just like driving at a steady highway speed saves gas compared to flooring the pedal and braking."
    }
  ];
  function getGlossaryTerm(id) {
    return GLOSSARY_TERMS.find((t) => t.id === id) ?? GLOSSARY_TERMS[0];
  }

  // src/ui/HudController.ts
  var TUTORIAL_STEPS = [
    {
      text: "Welcome to the pilot lab! Bio-Ethanol boils at 78\xB0C and Water at 100\xB0C. Click Next or turn up Reboiler Heat to start vapor rising!",
      expr: 0,
      checkDone: (p) => p.reboilerHeat >= 45
    },
    {
      text: "Step 2: Slide Reboiler Heat to 50\u201365% so vapor climbs steadily through the trays. Stay below the red Flood line!",
      expr: 1,
      checkDone: (p) => p.reboilerHeat >= 48 && p.reboilerHeat <= 78
    },
    {
      text: 'Step 3: Try tapping "+" on Separation Trays (6+ trays). Each tray acts like a mini-still that sharpens separation!',
      expr: 1,
      checkDone: (p) => p.trayCount >= 6
    },
    {
      text: "Step 4: Raise Top Reflux Ratio to ~2.2 : 1 or higher. Returning cool liquid down the tower washes away heavy water for 90%+ purity!",
      expr: 1,
      checkDone: (p) => p.refluxRatio >= 2.2
    },
    {
      text: 'Awesome tuning! Watch both flasks reach 90%+ purity and 10 L. If early liquid lowered your purity, tap "Flush Flasks" to collect a fresh pure batch!',
      expr: 3
    }
  ];
  var HudController = class {
    cb;
    saveData;
    titleOverlay;
    btnStart;
    hudRoot;
    missionTitleEl;
    missionSubEl;
    energyEl;
    energyTargetEl;
    statusEl;
    sliderHeat;
    valHeat;
    valReboilerTemp;
    valFloodLimit;
    heatFloodMarker;
    btnTrayMinus;
    btnTrayPlus;
    valTrays;
    sliderReflux;
    valReflux;
    btnPause;
    btnMute;
    floodBanner;
    floodBannerText;
    portCardsContainer;
    mentorBar;
    mentorBarAvatar;
    tutorialStepTag;
    mentorBarText;
    btnTutorialNext;
    conceptModal;
    conceptTitle;
    conceptBody;
    conceptAnalogy;
    conceptAvatar;
    glossaryModal;
    glossaryList;
    missionsModal;
    missionCardList;
    summaryModal;
    summaryTitle;
    summaryStars;
    summaryMessage;
    summaryStats;
    summaryTakeaway;
    btnSummaryNext;
    tutorialActive = true;
    tutorialStepIdx = 0;
    lastMissionId = "";
    currentPortCount = 0;
    summaryShownForBatch = false;
    constructor(callbacks, saveData) {
      this.cb = callbacks;
      this.saveData = saveData;
      this.titleOverlay = document.getElementById("title-overlay");
      this.btnStart = document.getElementById("btn-start-game");
      this.hudRoot = document.getElementById("hud-root");
      this.missionTitleEl = document.getElementById("hud-mission-title");
      this.missionSubEl = document.getElementById("hud-mission-sub");
      this.energyEl = document.getElementById("hud-energy");
      this.energyTargetEl = document.getElementById("hud-energy-target");
      this.statusEl = document.getElementById("hud-column-status");
      this.sliderHeat = document.getElementById("slider-heat");
      this.valHeat = document.getElementById("val-heat");
      this.valReboilerTemp = document.getElementById("val-reboiler-temp");
      this.valFloodLimit = document.getElementById("val-flood-limit");
      this.heatFloodMarker = document.getElementById("heat-flood-marker");
      this.btnTrayMinus = document.getElementById("btn-tray-minus");
      this.btnTrayPlus = document.getElementById("btn-tray-plus");
      this.valTrays = document.getElementById("val-trays");
      this.sliderReflux = document.getElementById("slider-reflux");
      this.valReflux = document.getElementById("val-reflux");
      this.btnPause = document.getElementById("btn-pause");
      this.btnMute = document.getElementById("btn-mute");
      this.floodBanner = document.getElementById("flood-banner");
      this.floodBannerText = document.getElementById("flood-banner-text");
      this.portCardsContainer = document.getElementById("port-cards-container");
      this.mentorBar = document.getElementById("mentor-bar");
      this.mentorBarAvatar = document.getElementById("mentor-bar-avatar");
      this.tutorialStepTag = document.getElementById("tutorial-step-tag");
      this.mentorBarText = document.getElementById("mentor-bar-text");
      this.btnTutorialNext = document.getElementById("btn-tutorial-next");
      this.conceptModal = document.getElementById("concept-modal");
      this.conceptTitle = document.getElementById("concept-title");
      this.conceptBody = document.getElementById("concept-body");
      this.conceptAnalogy = document.getElementById("concept-analogy");
      this.conceptAvatar = document.getElementById("concept-avatar");
      this.glossaryModal = document.getElementById("glossary-modal");
      this.glossaryList = document.getElementById("glossary-list");
      this.missionsModal = document.getElementById("missions-modal");
      this.missionCardList = document.getElementById("mission-card-list");
      this.summaryModal = document.getElementById("summary-modal");
      this.summaryTitle = document.getElementById("summary-title");
      this.summaryStars = document.getElementById("summary-stars");
      this.summaryMessage = document.getElementById("summary-message");
      this.summaryStats = document.getElementById("summary-stats");
      this.summaryTakeaway = document.getElementById("summary-takeaway");
      this.btnSummaryNext = document.getElementById("btn-summary-next");
      this.bindEvents();
      this.populateGlossary();
    }
    setSceneReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "Start Lab";
    }
    showGameplay(mission, params, isMuted) {
      this.titleOverlay.classList.add("hidden");
      this.hudRoot.style.display = "flex";
      this.btnMute.textContent = isMuted ? "Muted" : "SFX On";
      this.syncMissionHeader(mission, params);
      if (mission.id === "bio_ethanol" && !this.saveData.tutorialCompleted) {
        this.tutorialActive = true;
        this.tutorialStepIdx = 0;
        this.renderTutorialStep();
        this.mentorBar.classList.remove("hidden");
      } else {
        this.tutorialActive = false;
        this.showMentorTip(mission.realWorldContext, 0, mission.shortTitle);
      }
    }
    syncMissionHeader(mission, params) {
      this.lastMissionId = mission.id;
      this.summaryShownForBatch = false;
      this.summaryModal.classList.add("hidden");
      this.missionTitleEl.textContent = mission.title;
      this.missionSubEl.textContent = `${mission.components.length} Fractions`;
      this.energyTargetEl.textContent = `3\u2605 \u2264 ${mission.threeStarKwh} kWh`;
      this.syncControlInputs(params);
      this.rebuildPortCards(mission);
      if (mission.introConceptId && !this.saveData.seenConcepts.includes(mission.introConceptId)) {
        this.openConceptModal(mission.introConceptId, 1);
      }
    }
    syncControlInputs(params) {
      this.sliderHeat.value = String(params.reboilerHeat);
      this.valHeat.textContent = `${params.reboilerHeat}%`;
      this.valTrays.textContent = `${params.trayCount} Trays`;
      this.btnTrayMinus.disabled = params.trayCount <= 4;
      this.btnTrayPlus.disabled = params.trayCount >= 12;
      this.sliderReflux.value = params.refluxRatio.toFixed(1);
      this.valReflux.textContent = `${params.refluxRatio.toFixed(1)} : 1`;
    }
    updateFromSnapshot(mission, params, snap) {
      if (mission.id !== this.lastMissionId || snap.ports.length !== this.currentPortCount) {
        this.syncMissionHeader(mission, params);
      }
      this.energyEl.textContent = `${snap.energyKwh.toFixed(1)} kWh`;
      this.energyEl.style.color = snap.energyKwh <= mission.threeStarKwh ? "#4ade80" : snap.energyKwh <= mission.twoStarKwh ? "#fbbf24" : "#f87171";
      this.valReboilerTemp.textContent = `Reboiler: ${snap.reboilerTempC}\xB0C`;
      this.valFloodLimit.textContent = `Flood > ${snap.floodThreshold}%`;
      this.heatFloodMarker.style.left = `${snap.floodThreshold}%`;
      if (snap.isFlooding) {
        this.statusEl.textContent = "FLOODING";
        this.statusEl.style.color = "#f87171";
        this.floodBanner.classList.remove("hidden");
        this.floodBannerText.textContent = `Excess reboiler heat is pushing vapor up so fast that liquid backs up on the trays! Dial Reboiler Heat below ${snap.floodThreshold}% to recover.`;
      } else if (snap.isUnderheated) {
        this.statusEl.textContent = "LOW HEAT";
        this.statusEl.style.color = "#fbbf24";
        this.floodBanner.classList.add("hidden");
      } else if (snap.batchComplete) {
        this.statusEl.textContent = "COMPLETE";
        this.statusEl.style.color = "#38e8ff";
        this.floodBanner.classList.add("hidden");
      } else {
        this.statusEl.textContent = "STEADY";
        this.statusEl.style.color = "#4ade80";
        this.floodBanner.classList.add("hidden");
      }
      for (let i = 0; i < snap.ports.length; i++) {
        const p = snap.ports[i];
        const card = document.getElementById(`port-card-${i}`);
        if (!card) continue;
        card.classList.toggle("met", p.targetMet);
        const purityEl = card.querySelector(".js-purity");
        const volEl = card.querySelector(".js-vol");
        const barEl = card.querySelector(".js-bar");
        if (purityEl) {
          purityEl.textContent = `${p.avgPurity.toFixed(1)}% / ${p.targetPurity}%`;
          purityEl.className = "js-purity " + (p.avgPurity >= p.targetPurity ? "purity-good" : p.avgPurity >= p.targetPurity - 8 ? "purity-warn" : "purity-bad");
        }
        if (volEl) {
          volEl.textContent = `${p.collectedLiters.toFixed(1)} / ${p.targetVolumeL} L`;
        }
        if (barEl) {
          const pct = Math.min(100, p.collectedLiters / p.targetVolumeL * 100);
          barEl.style.width = `${pct.toFixed(1)}%`;
        }
      }
      if (this.tutorialActive && mission.id === "bio_ethanol") {
        const step = TUTORIAL_STEPS[this.tutorialStepIdx];
        if (step?.checkDone && step.checkDone(params, snap)) {
          this.tutorialStepIdx = Math.min(TUTORIAL_STEPS.length - 1, this.tutorialStepIdx + 1);
          this.renderTutorialStep();
          if (this.tutorialStepIdx === TUTORIAL_STEPS.length - 1) {
            this.cb.onTutorialComplete();
          }
        }
      }
      if (snap.batchNeedsFlush && !snap.isFlooding) {
        this.showMentorTip(
          'Your flasks filled up before reaching target purity! Tune Trays or Reflux slightly higher, then tap "Flush Flasks" to collect a clean batch.',
          2,
          "Tip"
        );
      }
      if (snap.batchComplete && !this.summaryShownForBatch) {
        this.summaryShownForBatch = true;
        this.openSummaryModal(mission, snap);
      }
    }
    openConceptModal(termId, expr = 1) {
      const term = getGlossaryTerm(termId);
      this.conceptTitle.textContent = term.title;
      this.conceptBody.textContent = term.definition;
      this.conceptAnalogy.textContent = `Real-World Analogy: ${term.analogy}`;
      this.conceptAvatar.className = `mentor-avatar expr-${expr}`;
      this.conceptModal.classList.remove("hidden");
      this.cb.onConceptShown(termId);
    }
    showMentorTip(text, expr, tag) {
      this.mentorBar.classList.remove("hidden");
      this.mentorBarAvatar.className = `mentor-avatar mentor-bar-avatar expr-${expr}`;
      this.tutorialStepTag.textContent = tag;
      this.mentorBarText.textContent = text;
      this.btnTutorialNext.style.display = "none";
    }
    renderTutorialStep() {
      const step = TUTORIAL_STEPS[this.tutorialStepIdx];
      this.mentorBarAvatar.className = `mentor-avatar mentor-bar-avatar expr-${step.expr}`;
      this.tutorialStepTag.textContent = `Step ${this.tutorialStepIdx + 1} / ${TUTORIAL_STEPS.length}`;
      this.mentorBarText.textContent = step.text;
      this.btnTutorialNext.style.display = this.tutorialStepIdx < TUTORIAL_STEPS.length - 1 ? "inline-block" : "none";
    }
    rebuildPortCards(mission) {
      this.currentPortCount = mission.components.length;
      this.portCardsContainer.innerHTML = "";
      mission.components.forEach((c, idx) => {
        const card = document.createElement("div");
        card.id = `port-card-${idx}`;
        card.className = "port-card";
        card.innerHTML = `
        <div class="port-head">
          <span class="port-name-wrap">
            <span class="color-dot" style="background:${c.colorHex};"></span>
            <span>${c.name}</span>
          </span>
          <span class="port-bp">BP ${c.boilingPointC}\xB0C</span>
        </div>
        <div class="port-metrics">
          <span>Purity: <strong class="js-purity purity-warn">0% / ${c.targetPurity}%</strong></span>
          <span class="js-vol">0.0 / ${c.targetVolumeL} L</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill js-bar" style="width:0%;background:${c.colorHex};"></div>
        </div>
      `;
        this.portCardsContainer.appendChild(card);
      });
    }
    populateGlossary() {
      this.glossaryList.innerHTML = "";
      for (const term of GLOSSARY_TERMS) {
        const item = document.createElement("div");
        item.className = "glossary-item";
        item.innerHTML = `
        <div class="glossary-term-title">${term.title}</div>
        <div class="glossary-term-desc">${term.definition}</div>
        <div style="font-size:13px;color:#5eead4;margin-top:4px;">Analogy: ${term.analogy}</div>
      `;
        this.glossaryList.appendChild(item);
      }
    }
    openMissionsModal() {
      this.missionCardList.innerHTML = "";
      for (const m of MISSIONS) {
        const stars = this.saveData.completedMissions[m.id] ?? 0;
        const bestKwh = this.saveData.bestEnergyKwh[m.id];
        const starsStr = "\u2605".repeat(stars) + "\u2606".repeat(3 - stars);
        const btn = document.createElement("button");
        btn.className = `mission-select-card ${m.id === this.lastMissionId ? "active" : ""}`;
        btn.innerHTML = `
        <div class="mission-card-top">
          <span>${m.title}</span>
          <span class="stars-text">${starsStr}</span>
        </div>
        <div style="font-size:13px;color:#9ec0d9;">${m.subtitle}${bestKwh ? ` \u2022 Best: ${bestKwh.toFixed(1)} kWh` : ""}</div>
        <div style="font-size:13px;color:#dceeff;margin-top:2px;">${m.realWorldContext}</div>
      `;
        btn.addEventListener("click", () => {
          this.cb.onUiClick();
          this.missionsModal.classList.add("hidden");
          this.cb.onSelectMission(m.id);
        });
        this.missionCardList.appendChild(btn);
      }
      this.missionsModal.classList.remove("hidden");
    }
    openSummaryModal(mission, snap) {
      this.summaryTitle.textContent = `${mission.shortTitle} Separated!`;
      this.summaryStars.textContent = "\u2605".repeat(snap.starsEarned) + "\u2606".repeat(3 - snap.starsEarned);
      this.summaryMessage.textContent = snap.starsEarned === 3 ? "Outstanding engineering! You hit every purity target with top energy efficiency!" : snap.starsEarned === 2 ? "Great separation! Try lowering excess reflux or heat slightly to earn 3 Stars for energy efficiency." : "Pure fractions collected! Next time, tune closer to the optimal reflux and heat sweet spot to save energy.";
      const avgPurityAll = snap.ports.reduce((acc, p) => acc + p.avgPurity, 0) / Math.max(1, snap.ports.length);
      this.summaryStats.innerHTML = `
      <div class="summary-stat">
        <div class="summary-stat-label">Average Purity</div>
        <div class="summary-stat-val" style="color:#4ade80;">${avgPurityAll.toFixed(1)}%</div>
      </div>
      <div class="summary-stat">
        <div class="summary-stat-label">Energy Used</div>
        <div class="summary-stat-val" style="color:#fbbf24;">${snap.energyKwh.toFixed(1)} kWh</div>
      </div>
    `;
      this.summaryTakeaway.textContent = `Real-World Connection: ${mission.realWorldTakeaway}`;
      const hasNext = mission.index < MISSIONS.length - 1;
      this.btnSummaryNext.textContent = hasNext ? "Next Feedstock" : "All Missions";
      this.summaryModal.classList.remove("hidden");
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.cb.onStartGame();
      });
      this.sliderHeat.addEventListener("input", () => {
        const val = Number(this.sliderHeat.value);
        this.valHeat.textContent = `${val}%`;
        this.cb.onParamsChange({ reboilerHeat: val }, "heat");
      });
      this.btnTrayMinus.addEventListener("click", () => {
        const cur = parseInt(this.valTrays.textContent || "6", 10);
        this.cb.onParamsChange({ trayCount: Math.max(4, cur - 1) }, "tray");
      });
      this.btnTrayPlus.addEventListener("click", () => {
        const cur = parseInt(this.valTrays.textContent || "6", 10);
        this.cb.onParamsChange({ trayCount: Math.min(12, cur + 1) }, "tray");
      });
      this.sliderReflux.addEventListener("input", () => {
        const val = Number(this.sliderReflux.value);
        this.valReflux.textContent = `${val.toFixed(1)} : 1`;
        this.cb.onParamsChange({ refluxRatio: val }, "reflux");
      });
      document.getElementById("btn-flush").addEventListener("click", () => {
        this.cb.onUiClick();
        this.cb.onFlushFlasks();
      });
      this.btnPause.addEventListener("click", () => {
        this.cb.onUiClick();
        const paused = this.cb.onTogglePause();
        this.btnPause.textContent = paused ? "Resume" : "Pause";
      });
      document.getElementById("btn-reset").addEventListener("click", () => {
        this.cb.onUiClick();
        this.cb.onResetBatch();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.btnMute.textContent = muted ? "Muted" : "SFX On";
      });
      document.getElementById("btn-glossary").addEventListener("click", () => {
        this.cb.onUiClick();
        this.glossaryModal.classList.remove("hidden");
      });
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.cb.onUiClick();
        this.glossaryModal.classList.add("hidden");
      });
      document.getElementById("btn-missions").addEventListener("click", () => {
        this.cb.onUiClick();
        this.openMissionsModal();
      });
      document.getElementById("btn-missions-close").addEventListener("click", () => {
        this.cb.onUiClick();
        this.missionsModal.classList.add("hidden");
      });
      document.getElementById("btn-concept-ok").addEventListener("click", () => {
        this.cb.onUiClick();
        this.conceptModal.classList.add("hidden");
      });
      this.btnTutorialNext.addEventListener("click", () => {
        this.cb.onUiClick();
        this.tutorialStepIdx = Math.min(TUTORIAL_STEPS.length - 1, this.tutorialStepIdx + 1);
        this.renderTutorialStep();
        if (this.tutorialStepIdx === TUTORIAL_STEPS.length - 1) {
          this.cb.onTutorialComplete();
        }
      });
      document.getElementById("btn-tutorial-skip").addEventListener("click", () => {
        this.cb.onUiClick();
        this.tutorialActive = false;
        this.mentorBar.classList.add("hidden");
        this.cb.onTutorialComplete();
      });
      document.getElementById("btn-summary-replay").addEventListener("click", () => {
        this.cb.onUiClick();
        this.summaryModal.classList.add("hidden");
        this.cb.onResetBatch();
      });
      this.btnSummaryNext.addEventListener("click", () => {
        this.cb.onUiClick();
        this.summaryModal.classList.add("hidden");
        const curIdx = MISSIONS.findIndex((m) => m.id === this.lastMissionId);
        if (curIdx >= 0 && curIdx < MISSIONS.length - 1) {
          this.cb.onSelectMission(MISSIONS[curIdx + 1].id);
        } else {
          this.openMissionsModal();
        }
      });
      document.querySelectorAll(".term-help").forEach((btn) => {
        btn.addEventListener("click", () => {
          const termId = btn.dataset.term;
          if (termId) {
            this.cb.onUiClick();
            this.openConceptModal(termId, 1);
          }
        });
      });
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
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "distillation_lab_muted",
        defaultSfxMinGapMs: 70
      });
    }
    async preload() {
      if (this.loaded) return;
      try {
        await this.manager.load({
          bgm: "assets/audio/lab_bgm.mp3",
          bubble: "assets/audio/bubble.wav",
          valve: "assets/audio/valve_click.wav",
          tray: "assets/audio/tray_step.wav",
          flood: "assets/audio/warning_flood.wav",
          success: "assets/audio/batch_success.wav",
          chime: "assets/audio/tutorial_chime.wav"
        });
        this.loaded = true;
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, fadeMs: 600 });
      }
    }
    playSfx(key, opts) {
      if (!this.loaded) return;
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      const next = !this.manager.isMuted();
      this.manager.setMuted(next);
      return next;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    completedMissions: {},
    bestEnergyKwh: {},
    seenConcepts: [],
    tutorialCompleted: false,
    lastMissionId: "bio_ethanol"
  };
  async function hydrateSave() {
    const raw = await loadState("distillation_lab_save_v1", DEFAULT_SAVE);
    if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_SAVE);
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...raw,
      completedMissions: raw.completedMissions && typeof raw.completedMissions === "object" ? { ...raw.completedMissions } : {},
      bestEnergyKwh: raw.bestEnergyKwh && typeof raw.bestEnergyKwh === "object" ? { ...raw.bestEnergyKwh } : {},
      seenConcepts: Array.isArray(raw.seenConcepts) ? [...raw.seenConcepts] : [],
      tutorialCompleted: Boolean(raw.tutorialCompleted),
      lastMissionId: typeof raw.lastMissionId === "string" && MISSIONS.some((m) => m.id === raw.lastMissionId) ? raw.lastMissionId : "bio_ethanol"
    };
  }
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const saveData = await hydrateSave();
    const audio = new LabAudio();
    void audio.preload();
    const initialMission = getMissionById(saveData.lastMissionId);
    const sim = new DistillationSim(initialMission);
    const labScene = new LabScene();
    let screen = "title";
    let paused = false;
    let wasFlooding = false;
    let wasBatchComplete = false;
    let totalScore = Object.values(saveData.completedMissions).reduce((a, b) => a + b * 100, 0);
    const hud = new HudController(
      {
        onStartGame: () => {
          startGame();
        },
        onParamsChange: (partial, source) => {
          audio.unlockAndStartBgm();
          sim.setParams(partial);
          hud.syncControlInputs(sim.params);
          if (source === "tray") {
            audio.playSfx("tray", { volume: 0.65 });
          } else {
            audio.playSfx("valve", { volume: 0.4, minGapMs: 90 });
          }
        },
        onFlushFlasks: () => {
          sim.flushFlasks();
          wasBatchComplete = false;
        },
        onResetBatch: () => {
          sim.resetBatch(true);
          wasBatchComplete = false;
          wasFlooding = false;
        },
        onTogglePause: () => {
          paused = !paused;
          return paused;
        },
        onToggleMute: () => {
          return audio.toggleMute();
        },
        onSelectMission: (missionId) => {
          loadMission(missionId);
        },
        onConceptShown: (conceptId) => {
          if (!saveData.seenConcepts.includes(conceptId)) {
            saveData.seenConcepts.push(conceptId);
            void saveState("distillation_lab_save_v1", saveData);
            audio.playSfx("chime", { volume: 0.5 });
          }
        },
        onTutorialComplete: () => {
          saveData.tutorialCompleted = true;
          void saveState("distillation_lab_save_v1", saveData);
        },
        onUiClick: () => {
          audio.unlockAndStartBgm();
          audio.playSfx("valve", { volume: 0.35 });
        }
      },
      saveData
    );
    function startGame() {
      if (screen === "playing") return;
      audio.unlockAndStartBgm();
      audio.playSfx("chime", { volume: 0.55 });
      screen = "playing";
      paused = false;
      sim.resetBatch(true);
      hud.showGameplay(sim.getMission(), sim.params, audio.isMuted());
    }
    function loadMission(missionId) {
      const m = getMissionById(missionId);
      sim.loadMission(m);
      saveData.lastMissionId = m.id;
      wasFlooding = false;
      wasBatchComplete = false;
      paused = false;
      hud.syncMissionHeader(m, sim.params);
      void saveState("distillation_lab_save_v1", saveData);
    }
    function stepSimulation(dt) {
      const snap = screen === "playing" && !paused ? sim.step(dt) : sim.getSnapshot();
      labScene.setSnapshot(snap);
      if (screen === "playing") {
        if (snap.isFlooding && !wasFlooding) {
          audio.playSfx("flood", { volume: 0.75 });
          if (!saveData.seenConcepts.includes("vapor_flood")) {
            hud.openConceptModal("vapor_flood", 2);
          }
        }
        wasFlooding = snap.isFlooding;
        if (snap.batchComplete && !wasBatchComplete) {
          wasBatchComplete = true;
          audio.playSfx("success", { volume: 0.8 });
          const mId = sim.getMission().id;
          const prevStars = saveData.completedMissions[mId] ?? 0;
          saveData.completedMissions[mId] = Math.max(prevStars, snap.starsEarned);
          const prevBest = saveData.bestEnergyKwh[mId];
          if (prevBest === void 0 || snap.energyKwh < prevBest) {
            saveData.bestEnergyKwh[mId] = snap.energyKwh;
          }
          totalScore = Object.values(saveData.completedMissions).reduce((a, b) => a + b * 100, 0);
          void saveState("distillation_lab_save_v1", saveData);
        }
        hud.updateFromSnapshot(sim.getMission(), sim.params, snap);
      }
      syncDebugHandle(snap);
    }
    function syncDebugHandle(snap = sim.getSnapshot()) {
      if (!window.game) return;
      window.game.state = {
        screen,
        score: totalScore,
        missionId: snap.missionId,
        energyKwh: snap.energyKwh,
        isFlooding: snap.isFlooding,
        batchComplete: snap.batchComplete,
        params: { ...sim.params },
        ports: snap.ports.map((p) => ({
          name: p.name,
          avgPurity: p.avgPurity,
          collectedLiters: p.collectedLiters,
          targetMet: p.targetMet
        }))
      };
    }
    labScene.setCallbacks(
      () => {
        labScene.setSnapshot(sim.getSnapshot());
        hud.setSceneReady();
      },
      () => {
        if (screen === "playing" && !paused) {
          audio.playSfx("bubble", { volume: 0.16, jitter: 0.25, minGapMs: 320 });
        }
      }
    );
    const phaserGame = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0a1420",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [labScene]
    });
    phaserGame.canvas?.addEventListener("webglcontextlost", (ev) => {
      ev.preventDefault();
    });
    let lastTs = performance.now();
    function frameLoop(now) {
      const dt = Math.min((now - lastTs) / 1e3, 0.05);
      lastTs = now;
      stepSimulation(dt);
      requestAnimationFrame(frameLoop);
    }
    requestAnimationFrame(frameLoop);
    registerAutoSave(() => ({ distillation_lab_save_v1: saveData }), { intervalMs: 15e3 });
    window.game = {
      state: {
        screen,
        score: totalScore,
        missionId: sim.getMission().id,
        energyKwh: 0,
        isFlooding: false,
        batchComplete: false,
        params: { ...sim.params },
        ports: []
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          stepSimulation(dt);
        }
      },
      pause() {
        paused = true;
      },
      resume() {
        paused = false;
      },
      startGame() {
        startGame();
      },
      setParams(partial) {
        sim.setParams(partial);
        hud.syncControlInputs(sim.params);
        stepSimulation(0.016);
      },
      loadMission(missionId) {
        loadMission(missionId);
        stepSimulation(0.016);
      },
      flushFlasks() {
        sim.flushFlasks();
        stepSimulation(0.016);
      }
    };
    syncDebugHandle();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUhEaDR3cS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2RhdGEvbWlzc2lvbnMudHMiLCAiLi4vc3JjL3NpbS9kaXN0aWxsYXRpb24udHMiLCAiLi4vc3JjL3NjZW5lcy9MYWJTY2VuZS50cyIsICIuLi9zcmMvZGF0YS9nbG9zc2FyeS50cyIsICIuLi9zcmMvdWkvSHVkQ29udHJvbGxlci50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgTUlTU0lPTlMsIGdldE1pc3Npb25CeUlkIH0gZnJvbSAnLi9kYXRhL21pc3Npb25zJztcbmltcG9ydCB7IERpc3RpbGxhdGlvblNpbSB9IGZyb20gJy4vc2ltL2Rpc3RpbGxhdGlvbic7XG5pbXBvcnQgeyBMYWJTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0xhYlNjZW5lJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL0h1ZENvbnRyb2xsZXInO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFNhdmVEYXRhLCBTaW1QYXJhbXMgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgY29tcGxldGVkTWlzc2lvbnM6IHt9LFxuICBiZXN0RW5lcmd5S3doOiB7fSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxuICBsYXN0TWlzc2lvbklkOiAnYmlvX2V0aGFub2wnLFxufTtcblxuYXN5bmMgZnVuY3Rpb24gaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KCdkaXN0aWxsYXRpb25fbGFiX3NhdmVfdjEnLCBERUZBVUxUX1NBVkUpO1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0JykgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICByZXR1cm4ge1xuICAgIC4uLnN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpLFxuICAgIC4uLnJhdyxcbiAgICBjb21wbGV0ZWRNaXNzaW9uczpcbiAgICAgIHJhdy5jb21wbGV0ZWRNaXNzaW9ucyAmJiB0eXBlb2YgcmF3LmNvbXBsZXRlZE1pc3Npb25zID09PSAnb2JqZWN0J1xuICAgICAgICA/IHsgLi4ucmF3LmNvbXBsZXRlZE1pc3Npb25zIH1cbiAgICAgICAgOiB7fSxcbiAgICBiZXN0RW5lcmd5S3doOlxuICAgICAgcmF3LmJlc3RFbmVyZ3lLd2ggJiYgdHlwZW9mIHJhdy5iZXN0RW5lcmd5S3doID09PSAnb2JqZWN0JyA/IHsgLi4ucmF3LmJlc3RFbmVyZ3lLd2ggfSA6IHt9LFxuICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShyYXcuc2VlbkNvbmNlcHRzKSA/IFsuLi5yYXcuc2VlbkNvbmNlcHRzXSA6IFtdLFxuICAgIHR1dG9yaWFsQ29tcGxldGVkOiBCb29sZWFuKHJhdy50dXRvcmlhbENvbXBsZXRlZCksXG4gICAgbGFzdE1pc3Npb25JZDpcbiAgICAgIHR5cGVvZiByYXcubGFzdE1pc3Npb25JZCA9PT0gJ3N0cmluZycgJiYgTUlTU0lPTlMuc29tZSgobSkgPT4gbS5pZCA9PT0gcmF3Lmxhc3RNaXNzaW9uSWQpXG4gICAgICAgID8gcmF3Lmxhc3RNaXNzaW9uSWRcbiAgICAgICAgOiAnYmlvX2V0aGFub2wnLFxuICB9O1xufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBsb2NhbCBPRkwgZm9udHMgc28gQ2FudmFzIHRleHQgcmVuZGVycyBjcmlzcGx5XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgY2xlYW5seVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHNhdmVEYXRhID0gYXdhaXQgaHlkcmF0ZVNhdmUoKTtcbiAgY29uc3QgYXVkaW8gPSBuZXcgTGFiQXVkaW8oKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3QgaW5pdGlhbE1pc3Npb24gPSBnZXRNaXNzaW9uQnlJZChzYXZlRGF0YS5sYXN0TWlzc2lvbklkKTtcbiAgY29uc3Qgc2ltID0gbmV3IERpc3RpbGxhdGlvblNpbShpbml0aWFsTWlzc2lvbik7XG4gIGNvbnN0IGxhYlNjZW5lID0gbmV3IExhYlNjZW5lKCk7XG5cbiAgbGV0IHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgPSAndGl0bGUnO1xuICBsZXQgcGF1c2VkID0gZmFsc2U7XG4gIGxldCB3YXNGbG9vZGluZyA9IGZhbHNlO1xuICBsZXQgd2FzQmF0Y2hDb21wbGV0ZSA9IGZhbHNlO1xuICBsZXQgdG90YWxTY29yZSA9IE9iamVjdC52YWx1ZXMoc2F2ZURhdGEuY29tcGxldGVkTWlzc2lvbnMpLnJlZHVjZSgoYSwgYikgPT4gYSArIGIgKiAxMDAsIDApO1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKFxuICAgIHtcbiAgICAgIG9uU3RhcnRHYW1lOiAoKSA9PiB7XG4gICAgICAgIHN0YXJ0R2FtZSgpO1xuICAgICAgfSxcbiAgICAgIG9uUGFyYW1zQ2hhbmdlOiAocGFydGlhbCwgc291cmNlKSA9PiB7XG4gICAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHNpbS5zZXRQYXJhbXMocGFydGlhbCk7XG4gICAgICAgIGh1ZC5zeW5jQ29udHJvbElucHV0cyhzaW0ucGFyYW1zKTtcbiAgICAgICAgaWYgKHNvdXJjZSA9PT0gJ3RyYXknKSB7XG4gICAgICAgICAgYXVkaW8ucGxheVNmeCgndHJheScsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGF1ZGlvLnBsYXlTZngoJ3ZhbHZlJywgeyB2b2x1bWU6IDAuNCwgbWluR2FwTXM6IDkwIH0pO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25GbHVzaEZsYXNrczogKCkgPT4ge1xuICAgICAgICBzaW0uZmx1c2hGbGFza3MoKTtcbiAgICAgICAgd2FzQmF0Y2hDb21wbGV0ZSA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIG9uUmVzZXRCYXRjaDogKCkgPT4ge1xuICAgICAgICBzaW0ucmVzZXRCYXRjaCh0cnVlKTtcbiAgICAgICAgd2FzQmF0Y2hDb21wbGV0ZSA9IGZhbHNlO1xuICAgICAgICB3YXNGbG9vZGluZyA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIG9uVG9nZ2xlUGF1c2U6ICgpID0+IHtcbiAgICAgICAgcGF1c2VkID0gIXBhdXNlZDtcbiAgICAgICAgcmV0dXJuIHBhdXNlZDtcbiAgICAgIH0sXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgcmV0dXJuIGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIH0sXG4gICAgICBvblNlbGVjdE1pc3Npb246IChtaXNzaW9uSWQpID0+IHtcbiAgICAgICAgbG9hZE1pc3Npb24obWlzc2lvbklkKTtcbiAgICAgIH0sXG4gICAgICBvbkNvbmNlcHRTaG93bjogKGNvbmNlcHRJZCkgPT4ge1xuICAgICAgICBpZiAoIXNhdmVEYXRhLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhjb25jZXB0SWQpKSB7XG4gICAgICAgICAgc2F2ZURhdGEuc2VlbkNvbmNlcHRzLnB1c2goY29uY2VwdElkKTtcbiAgICAgICAgICB2b2lkIHNhdmVTdGF0ZSgnZGlzdGlsbGF0aW9uX2xhYl9zYXZlX3YxJywgc2F2ZURhdGEpO1xuICAgICAgICAgIGF1ZGlvLnBsYXlTZngoJ2NoaW1lJywgeyB2b2x1bWU6IDAuNSB9KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIG9uVHV0b3JpYWxDb21wbGV0ZTogKCkgPT4ge1xuICAgICAgICBzYXZlRGF0YS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICAgIHZvaWQgc2F2ZVN0YXRlKCdkaXN0aWxsYXRpb25fbGFiX3NhdmVfdjEnLCBzYXZlRGF0YSk7XG4gICAgICB9LFxuICAgICAgb25VaUNsaWNrOiAoKSA9PiB7XG4gICAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGF1ZGlvLnBsYXlTZngoJ3ZhbHZlJywgeyB2b2x1bWU6IDAuMzUgfSk7XG4gICAgICB9LFxuICAgIH0sXG4gICAgc2F2ZURhdGFcbiAgKTtcblxuICBmdW5jdGlvbiBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgaWYgKHNjcmVlbiA9PT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBhdWRpby5wbGF5U2Z4KCdjaGltZScsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgIHNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICBwYXVzZWQgPSBmYWxzZTtcbiAgICBzaW0ucmVzZXRCYXRjaCh0cnVlKTtcbiAgICBodWQuc2hvd0dhbWVwbGF5KHNpbS5nZXRNaXNzaW9uKCksIHNpbS5wYXJhbXMsIGF1ZGlvLmlzTXV0ZWQoKSk7XG4gIH1cblxuICBmdW5jdGlvbiBsb2FkTWlzc2lvbihtaXNzaW9uSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IG0gPSBnZXRNaXNzaW9uQnlJZChtaXNzaW9uSWQpO1xuICAgIHNpbS5sb2FkTWlzc2lvbihtKTtcbiAgICBzYXZlRGF0YS5sYXN0TWlzc2lvbklkID0gbS5pZDtcbiAgICB3YXNGbG9vZGluZyA9IGZhbHNlO1xuICAgIHdhc0JhdGNoQ29tcGxldGUgPSBmYWxzZTtcbiAgICBwYXVzZWQgPSBmYWxzZTtcbiAgICBodWQuc3luY01pc3Npb25IZWFkZXIobSwgc2ltLnBhcmFtcyk7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ2Rpc3RpbGxhdGlvbl9sYWJfc2F2ZV92MScsIHNhdmVEYXRhKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzbmFwID1cbiAgICAgIHNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFwYXVzZWRcbiAgICAgICAgPyBzaW0uc3RlcChkdClcbiAgICAgICAgOiBzaW0uZ2V0U25hcHNob3QoKTtcblxuICAgIGxhYlNjZW5lLnNldFNuYXBzaG90KHNuYXApO1xuXG4gICAgaWYgKHNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAvLyBUcmlnZ2VyIFZhcG9yIEZsb29kIGF1ZGlvICsgZmlyc3QtdGltZSBjb25jZXB0IGV4cGxhbmF0aW9uXG4gICAgICBpZiAoc25hcC5pc0Zsb29kaW5nICYmICF3YXNGbG9vZGluZykge1xuICAgICAgICBhdWRpby5wbGF5U2Z4KCdmbG9vZCcsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICAgICAgICBpZiAoIXNhdmVEYXRhLnNlZW5Db25jZXB0cy5pbmNsdWRlcygndmFwb3JfZmxvb2QnKSkge1xuICAgICAgICAgIGh1ZC5vcGVuQ29uY2VwdE1vZGFsKCd2YXBvcl9mbG9vZCcsIDIpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB3YXNGbG9vZGluZyA9IHNuYXAuaXNGbG9vZGluZztcblxuICAgICAgLy8gVHJpZ2dlciBCYXRjaCBDb21wbGV0ZSBjZWxlYnJhdGlvbiAmIHBlcnNpc3RlbmNlXG4gICAgICBpZiAoc25hcC5iYXRjaENvbXBsZXRlICYmICF3YXNCYXRjaENvbXBsZXRlKSB7XG4gICAgICAgIHdhc0JhdGNoQ29tcGxldGUgPSB0cnVlO1xuICAgICAgICBhdWRpby5wbGF5U2Z4KCdzdWNjZXNzJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgICAgICAgY29uc3QgbUlkID0gc2ltLmdldE1pc3Npb24oKS5pZDtcbiAgICAgICAgY29uc3QgcHJldlN0YXJzID0gc2F2ZURhdGEuY29tcGxldGVkTWlzc2lvbnNbbUlkXSA/PyAwO1xuICAgICAgICBzYXZlRGF0YS5jb21wbGV0ZWRNaXNzaW9uc1ttSWRdID0gTWF0aC5tYXgocHJldlN0YXJzLCBzbmFwLnN0YXJzRWFybmVkKTtcbiAgICAgICAgY29uc3QgcHJldkJlc3QgPSBzYXZlRGF0YS5iZXN0RW5lcmd5S3doW21JZF07XG4gICAgICAgIGlmIChwcmV2QmVzdCA9PT0gdW5kZWZpbmVkIHx8IHNuYXAuZW5lcmd5S3doIDwgcHJldkJlc3QpIHtcbiAgICAgICAgICBzYXZlRGF0YS5iZXN0RW5lcmd5S3doW21JZF0gPSBzbmFwLmVuZXJneUt3aDtcbiAgICAgICAgfVxuICAgICAgICB0b3RhbFNjb3JlID0gT2JqZWN0LnZhbHVlcyhzYXZlRGF0YS5jb21wbGV0ZWRNaXNzaW9ucykucmVkdWNlKChhLCBiKSA9PiBhICsgYiAqIDEwMCwgMCk7XG4gICAgICAgIHZvaWQgc2F2ZVN0YXRlKCdkaXN0aWxsYXRpb25fbGFiX3NhdmVfdjEnLCBzYXZlRGF0YSk7XG4gICAgICB9XG5cbiAgICAgIGh1ZC51cGRhdGVGcm9tU25hcHNob3Qoc2ltLmdldE1pc3Npb24oKSwgc2ltLnBhcmFtcywgc25hcCk7XG4gICAgfVxuXG4gICAgLy8gU3luYyB3aW5kb3cuZ2FtZS5zdGF0ZSBmb3IgZGV0ZXJtaW5pc3RpYyBpbnNwZWN0aW9uXG4gICAgc3luY0RlYnVnSGFuZGxlKHNuYXApO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0RlYnVnSGFuZGxlKHNuYXAgPSBzaW0uZ2V0U25hcHNob3QoKSk6IHZvaWQge1xuICAgIGlmICghd2luZG93LmdhbWUpIHJldHVybjtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHtcbiAgICAgIHNjcmVlbixcbiAgICAgIHNjb3JlOiB0b3RhbFNjb3JlLFxuICAgICAgbWlzc2lvbklkOiBzbmFwLm1pc3Npb25JZCxcbiAgICAgIGVuZXJneUt3aDogc25hcC5lbmVyZ3lLd2gsXG4gICAgICBpc0Zsb29kaW5nOiBzbmFwLmlzRmxvb2RpbmcsXG4gICAgICBiYXRjaENvbXBsZXRlOiBzbmFwLmJhdGNoQ29tcGxldGUsXG4gICAgICBwYXJhbXM6IHsgLi4uc2ltLnBhcmFtcyB9LFxuICAgICAgcG9ydHM6IHNuYXAucG9ydHMubWFwKChwKSA9PiAoe1xuICAgICAgICBuYW1lOiBwLm5hbWUsXG4gICAgICAgIGF2Z1B1cml0eTogcC5hdmdQdXJpdHksXG4gICAgICAgIGNvbGxlY3RlZExpdGVyczogcC5jb2xsZWN0ZWRMaXRlcnMsXG4gICAgICAgIHRhcmdldE1ldDogcC50YXJnZXRNZXQsXG4gICAgICB9KSksXG4gICAgfTtcbiAgfVxuXG4gIGxhYlNjZW5lLnNldENhbGxiYWNrcyhcbiAgICAoKSA9PiB7XG4gICAgICAvLyBQdXNoIGFuIGFjdGl2ZSBwcmV2aWV3IHNuYXBzaG90IG9uIHRpdGxlIHNjcmVlbiBzbyB0b3dlciBidWJibGVzIGdlbnRseSBiZWhpbmQgb3ZlcmxheVxuICAgICAgbGFiU2NlbmUuc2V0U25hcHNob3Qoc2ltLmdldFNuYXBzaG90KCkpO1xuICAgICAgaHVkLnNldFNjZW5lUmVhZHkoKTtcbiAgICB9LFxuICAgICgpID0+IHtcbiAgICAgIGlmIChzY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhcGF1c2VkKSB7XG4gICAgICAgIGF1ZGlvLnBsYXlTZngoJ2J1YmJsZScsIHsgdm9sdW1lOiAwLjE2LCBqaXR0ZXI6IDAuMjUsIG1pbkdhcE1zOiAzMjAgfSk7XG4gICAgICB9XG4gICAgfVxuICApO1xuXG4gIC8vIFBoYXNlciA0IGdhbWUgaW5zdGFuY2Ugd2l0aCByZXNwb25zaXZlIFJFU0laRSBzY2FsaW5nIGFuZCBtaXBtYXAgZmlsdGVyaW5nXG4gIGNvbnN0IHBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzBhMTQyMCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW2xhYlNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIHBoYXNlckdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGV2KSA9PiB7XG4gICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gRHJpdmUgc2ltdWxhdGlvbiBmcm9tIHJlcXVlc3RBbmltYXRpb25GcmFtZSBzeW5jZWQgY2xlYW5seSBhdCA2MEh6IG1heCBkdFxuICBsZXQgbGFzdFRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gIGZ1bmN0aW9uIGZyYW1lTG9vcChub3c6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oKG5vdyAtIGxhc3RUcykgLyAxMDAwLCAwLjA1KTtcbiAgICBsYXN0VHMgPSBub3c7XG4gICAgc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShmcmFtZUxvb3ApO1xuICB9XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShmcmFtZUxvb3ApO1xuXG4gIC8vIFJlZ2lzdGVyIHRhYi1jbG9zZSAmIHBlcmlvZGljIGF1dG8tc2F2ZVxuICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IGRpc3RpbGxhdGlvbl9sYWJfc2F2ZV92MTogc2F2ZURhdGEgfSksIHsgaW50ZXJ2YWxNczogMTUwMDAgfSk7XG5cbiAgLy8gRXhwb3NlIHR5cGVkIHdpbmRvdy5nYW1lIGRlYnVnICYgdGVzdCBoYW5kbGVcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgc3RhdGU6IHtcbiAgICAgIHNjcmVlbixcbiAgICAgIHNjb3JlOiB0b3RhbFNjb3JlLFxuICAgICAgbWlzc2lvbklkOiBzaW0uZ2V0TWlzc2lvbigpLmlkLFxuICAgICAgZW5lcmd5S3doOiAwLFxuICAgICAgaXNGbG9vZGluZzogZmFsc2UsXG4gICAgICBiYXRjaENvbXBsZXRlOiBmYWxzZSxcbiAgICAgIHBhcmFtczogeyAuLi5zaW0ucGFyYW1zIH0sXG4gICAgICBwb3J0czogW10sXG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgcGF1c2VkID0gdHJ1ZTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHBhdXNlZCA9IGZhbHNlO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgc3RhcnRHYW1lKCk7XG4gICAgfSxcbiAgICBzZXRQYXJhbXMocGFydGlhbDogUGFydGlhbDxTaW1QYXJhbXM+KSB7XG4gICAgICBzaW0uc2V0UGFyYW1zKHBhcnRpYWwpO1xuICAgICAgaHVkLnN5bmNDb250cm9sSW5wdXRzKHNpbS5wYXJhbXMpO1xuICAgICAgc3RlcFNpbXVsYXRpb24oMC4wMTYpO1xuICAgIH0sXG4gICAgbG9hZE1pc3Npb24obWlzc2lvbklkOiBzdHJpbmcpIHtcbiAgICAgIGxvYWRNaXNzaW9uKG1pc3Npb25JZCk7XG4gICAgICBzdGVwU2ltdWxhdGlvbigwLjAxNik7XG4gICAgfSxcbiAgICBmbHVzaEZsYXNrcygpIHtcbiAgICAgIHNpbS5mbHVzaEZsYXNrcygpO1xuICAgICAgc3RlcFNpbXVsYXRpb24oMC4wMTYpO1xuICAgIH0sXG4gIH07XG4gIHN5bmNEZWJ1Z0hhbmRsZSgpO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgeyBNaXNzaW9uRGVmIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTUlTU0lPTlM6IE1pc3Npb25EZWZbXSA9IFtcbiAge1xuICAgIGlkOiAnYmlvX2V0aGFub2wnLFxuICAgIGluZGV4OiAwLFxuICAgIHRpdGxlOiAnQmF0Y2ggMTogQmlvLUV0aGFub2wgJiBXYXRlcicsXG4gICAgc2hvcnRUaXRsZTogJ0Jpby1FdGhhbm9sJyxcbiAgICBzdWJ0aXRsZTogJzIgRnJhY3Rpb25zIFx1MjAyMiBXaWRlIEJvaWxpbmctUG9pbnQgR2FwJyxcbiAgICByZWFsV29ybGRDb250ZXh0OlxuICAgICAgJ0Zlcm1lbnRlZCBwbGFudCBzdWdhcnMgY3JlYXRlIGEgbWl4IG9mIEJpby1FdGhhbm9sIChmdWVsIGFsY29ob2wpIGFuZCBXYXRlci4gQmVjYXVzZSBldGhhbm9sIGJvaWxzIDIyXHUwMEIwQyBsb3dlciB0aGFuIHdhdGVyLCBhIGRpc3RpbGxhdGlvbiBjb2x1bW4gY2FuIHNlcGFyYXRlIHRoZW0gY2xlYW5seS4nLFxuICAgIHJlYWxXb3JsZFRha2Vhd2F5OlxuICAgICAgJ1JlYWwgYmlvcmVmaW5lcmllcyB1c2UgdGFsbCBtdWx0aS10cmF5IGNvbHVtbnMganVzdCBsaWtlIHRoaXMgdG8gdHVybiBmZXJtZW50ZWQgY29ybiBvciBzdWdhcmNhbmUgYnJvdGggaW50byBjbGVhbiByZW5ld2FibGUgZnVlbCEnLFxuICAgIGRlZmF1bHRIZWF0OiAzMCxcbiAgICBkZWZhdWx0VHJheXM6IDUsXG4gICAgZGVmYXVsdFJlZmx1eDogMS41LFxuICAgIHJlY29tbWVuZGVkVHJheXM6IDYsXG4gICAgcmVjb21tZW5kZWRSZWZsdXg6IDIuNCxcbiAgICB0aHJlZVN0YXJLd2g6IDI4LFxuICAgIHR3b1N0YXJLd2g6IDQyLFxuICAgIGNvbXBvbmVudHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdldGhhbm9sJyxcbiAgICAgICAgbmFtZTogJ0Jpby1FdGhhbm9sJyxcbiAgICAgICAgc2hvcnROYW1lOiAnRXRoYW5vbCcsXG4gICAgICAgIGJvaWxpbmdQb2ludEM6IDc4LFxuICAgICAgICBjb2xvckhleDogJyMzOGU4ZmYnLFxuICAgICAgICBjb2xvckludDogMHgzOGU4ZmYsXG4gICAgICAgIGZlZWRGcmFjdGlvbjogMC41LFxuICAgICAgICBwb3J0SW5kZXg6IDAsXG4gICAgICAgIGRyYXdIZWlnaHRSYXRpbzogMS4wLFxuICAgICAgICB0YXJnZXRQdXJpdHk6IDkwLFxuICAgICAgICB0YXJnZXRWb2x1bWVMOiAxMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnd2F0ZXInLFxuICAgICAgICBuYW1lOiAnUHVyaWZpZWQgV2F0ZXInLFxuICAgICAgICBzaG9ydE5hbWU6ICdXYXRlcicsXG4gICAgICAgIGJvaWxpbmdQb2ludEM6IDEwMCxcbiAgICAgICAgY29sb3JIZXg6ICcjM2I4MmY2JyxcbiAgICAgICAgY29sb3JJbnQ6IDB4M2I4MmY2LFxuICAgICAgICBmZWVkRnJhY3Rpb246IDAuNSxcbiAgICAgICAgcG9ydEluZGV4OiAxLFxuICAgICAgICBkcmF3SGVpZ2h0UmF0aW86IDAuMCxcbiAgICAgICAgdGFyZ2V0UHVyaXR5OiA5MCxcbiAgICAgICAgdGFyZ2V0Vm9sdW1lTDogMTAsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Vzc2VudGlhbF9vaWxzJyxcbiAgICBpbmRleDogMSxcbiAgICB0aXRsZTogJ0JhdGNoIDI6IEJvdGFuaWNhbCBFc3NlbnRpYWwgT2lscycsXG4gICAgc2hvcnRUaXRsZTogJ0Vzc2VudGlhbCBPaWxzJyxcbiAgICBzdWJ0aXRsZTogJzMgRnJhY3Rpb25zIFx1MjAyMiBDbG9zZXIgQm9pbGluZyBQb2ludHMnLFxuICAgIHJlYWxXb3JsZENvbnRleHQ6XG4gICAgICAnQm90YW5pY2FsIGV4dHJhY3RzIGNvbnRhaW4gZnJhZ3JhbnQgQ2l0cnVzIExpbW9uZW5lLCBmbG9yYWwgTGF2ZW5kZXIgTGluYWxvb2wsIGFuZCBoZWF2eSBDZWRhcndvb2QgQmFzZS4gVGhlaXIgY2xvc2VyIGJvaWxpbmcgcG9pbnRzIG5lZWQgZXh0cmEgdHJheXMgYW5kIHN0ZWFkeSByZWZsdXguJyxcbiAgICByZWFsV29ybGRUYWtlYXdheTpcbiAgICAgICdQZXJmdW1lcnMgYW5kIGJvdGFuaWNhbCBsYWJzIHVzZSBmcmFjdGlvbmFsIGRpc3RpbGxhdGlvbiB3aXRoIHNpZGUtZHJhdyBwb3J0cyB0byBpc29sYXRlIGRlbGljYXRlIHBsYW50IGFyb21hcyB3aXRob3V0IHNjb3JjaGluZyB0aGVtIScsXG4gICAgZGVmYXVsdEhlYXQ6IDQyLFxuICAgIGRlZmF1bHRUcmF5czogNixcbiAgICBkZWZhdWx0UmVmbHV4OiAyLjAsXG4gICAgcmVjb21tZW5kZWRUcmF5czogOSxcbiAgICByZWNvbW1lbmRlZFJlZmx1eDogMy4zLFxuICAgIHRocmVlU3Rhckt3aDogNDQsXG4gICAgdHdvU3Rhckt3aDogNjQsXG4gICAgaW50cm9Db25jZXB0SWQ6ICdzaWRlX2RyYXcnLFxuICAgIGNvbXBvbmVudHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsaW1vbmVuZScsXG4gICAgICAgIG5hbWU6ICdDaXRydXMgTGltb25lbmUnLFxuICAgICAgICBzaG9ydE5hbWU6ICdDaXRydXMnLFxuICAgICAgICBib2lsaW5nUG9pbnRDOiAxNzYsXG4gICAgICAgIGNvbG9ySGV4OiAnI2ZiYmYyNCcsXG4gICAgICAgIGNvbG9ySW50OiAweGZiYmYyNCxcbiAgICAgICAgZmVlZEZyYWN0aW9uOiAwLjM0LFxuICAgICAgICBwb3J0SW5kZXg6IDAsXG4gICAgICAgIGRyYXdIZWlnaHRSYXRpbzogMS4wLFxuICAgICAgICB0YXJnZXRQdXJpdHk6IDg4LFxuICAgICAgICB0YXJnZXRWb2x1bWVMOiA4LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsaW5hbG9vbCcsXG4gICAgICAgIG5hbWU6ICdMYXZlbmRlciBMaW5hbG9vbCcsXG4gICAgICAgIHNob3J0TmFtZTogJ0xhdmVuZGVyJyxcbiAgICAgICAgYm9pbGluZ1BvaW50QzogMTk4LFxuICAgICAgICBjb2xvckhleDogJyNjMDg0ZmMnLFxuICAgICAgICBjb2xvckludDogMHhjMDg0ZmMsXG4gICAgICAgIGZlZWRGcmFjdGlvbjogMC4zMyxcbiAgICAgICAgcG9ydEluZGV4OiAxLFxuICAgICAgICBkcmF3SGVpZ2h0UmF0aW86IDAuNTIsXG4gICAgICAgIHRhcmdldFB1cml0eTogODQsXG4gICAgICAgIHRhcmdldFZvbHVtZUw6IDgsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2NlZGFyd29vZCcsXG4gICAgICAgIG5hbWU6ICdDZWRhcndvb2QgQmFzZScsXG4gICAgICAgIHNob3J0TmFtZTogJ0NlZGFyd29vZCcsXG4gICAgICAgIGJvaWxpbmdQb2ludEM6IDI2MixcbiAgICAgICAgY29sb3JIZXg6ICcjZjk3MzE2JyxcbiAgICAgICAgY29sb3JJbnQ6IDB4Zjk3MzE2LFxuICAgICAgICBmZWVkRnJhY3Rpb246IDAuMzMsXG4gICAgICAgIHBvcnRJbmRleDogMixcbiAgICAgICAgZHJhd0hlaWdodFJhdGlvOiAwLjAsXG4gICAgICAgIHRhcmdldFB1cml0eTogODgsXG4gICAgICAgIHRhcmdldFZvbHVtZUw6IDgsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NydWRlX2ZlZWRzdG9jaycsXG4gICAgaW5kZXg6IDIsXG4gICAgdGl0bGU6ICdCYXRjaCAzOiBDcnVkZSBGZWVkc3RvY2sgUmVmaW5lcnknLFxuICAgIHNob3J0VGl0bGU6ICdDcnVkZSBGZWVkc3RvY2snLFxuICAgIHN1YnRpdGxlOiAnNCBGcmFjdGlvbnMgXHUyMDIyIEluZHVzdHJpYWwgTXVsdGktQ3V0IFRvd2VyJyxcbiAgICByZWFsV29ybGRDb250ZXh0OlxuICAgICAgJ0luZHVzdHJpYWwgYXRtb3NwaGVyaWMgdG93ZXJzIHNlcGFyYXRlIGNydWRlIGZlZWRzdG9jayBpbnRvIGZvdXIgdXNlZnVsIGN1dHM6IExpZ2h0IE5hcGh0aGEgYXQgdGhlIHRvcCwgS2Vyb3NlbmUgYW5kIERpZXNlbCBhdCBzaWRlLWRyYXcgdHJheXMsIGFuZCBIZWF2eSBPaWwgYXQgdGhlIGJvdHRvbS4nLFxuICAgIHJlYWxXb3JsZFRha2Vhd2F5OlxuICAgICAgJ0V2ZXJ5IGdhbGxvbiBvZiBqZXQgZnVlbCwgZGllc2VsLCBhbmQgY2hlbWljYWwgZmVlZHN0b2NrIHBhc3NlcyB0aHJvdWdoIG1hc3NpdmUgNDAtbWV0ZXIgZGlzdGlsbGF0aW9uIGNvbHVtbnMgdHVuZWQgZm9yIG1heGltdW0gcHVyaXR5IGFuZCBtaW5pbWFsIGVuZXJneSB3YXN0ZSEnLFxuICAgIGRlZmF1bHRIZWF0OiA0OCxcbiAgICBkZWZhdWx0VHJheXM6IDcsXG4gICAgZGVmYXVsdFJlZmx1eDogMi4yLFxuICAgIHJlY29tbWVuZGVkVHJheXM6IDExLFxuICAgIHJlY29tbWVuZGVkUmVmbHV4OiAzLjgsXG4gICAgdGhyZWVTdGFyS3doOiA2NCxcbiAgICB0d29TdGFyS3doOiA5MixcbiAgICBpbnRyb0NvbmNlcHRJZDogJ2NydWRlX3JlZmluaW5nJyxcbiAgICBjb21wb25lbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbmFwaHRoYScsXG4gICAgICAgIG5hbWU6ICdMaWdodCBOYXBodGhhJyxcbiAgICAgICAgc2hvcnROYW1lOiAnTmFwaHRoYScsXG4gICAgICAgIGJvaWxpbmdQb2ludEM6IDk1LFxuICAgICAgICBjb2xvckhleDogJyMyZGQ0YmYnLFxuICAgICAgICBjb2xvckludDogMHgyZGQ0YmYsXG4gICAgICAgIGZlZWRGcmFjdGlvbjogMC4yNSxcbiAgICAgICAgcG9ydEluZGV4OiAwLFxuICAgICAgICBkcmF3SGVpZ2h0UmF0aW86IDEuMCxcbiAgICAgICAgdGFyZ2V0UHVyaXR5OiA4NixcbiAgICAgICAgdGFyZ2V0Vm9sdW1lTDogNyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAna2Vyb3NlbmUnLFxuICAgICAgICBuYW1lOiAnS2Vyb3NlbmUgRnVlbCcsXG4gICAgICAgIHNob3J0TmFtZTogJ0tlcm9zZW5lJyxcbiAgICAgICAgYm9pbGluZ1BvaW50QzogMjEwLFxuICAgICAgICBjb2xvckhleDogJyNmYWNjMTUnLFxuICAgICAgICBjb2xvckludDogMHhmYWNjMTUsXG4gICAgICAgIGZlZWRGcmFjdGlvbjogMC4yNSxcbiAgICAgICAgcG9ydEluZGV4OiAxLFxuICAgICAgICBkcmF3SGVpZ2h0UmF0aW86IDAuNjYsXG4gICAgICAgIHRhcmdldFB1cml0eTogODIsXG4gICAgICAgIHRhcmdldFZvbHVtZUw6IDcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2RpZXNlbCcsXG4gICAgICAgIG5hbWU6ICdEaWVzZWwgT2lsJyxcbiAgICAgICAgc2hvcnROYW1lOiAnRGllc2VsJyxcbiAgICAgICAgYm9pbGluZ1BvaW50QzogMjkwLFxuICAgICAgICBjb2xvckhleDogJyNmYjkyM2MnLFxuICAgICAgICBjb2xvckludDogMHhmYjkyM2MsXG4gICAgICAgIGZlZWRGcmFjdGlvbjogMC4yNSxcbiAgICAgICAgcG9ydEluZGV4OiAyLFxuICAgICAgICBkcmF3SGVpZ2h0UmF0aW86IDAuMzQsXG4gICAgICAgIHRhcmdldFB1cml0eTogODIsXG4gICAgICAgIHRhcmdldFZvbHVtZUw6IDcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2hlYXZ5X29pbCcsXG4gICAgICAgIG5hbWU6ICdIZWF2eSBPaWwnLFxuICAgICAgICBzaG9ydE5hbWU6ICdIZWF2eSBPaWwnLFxuICAgICAgICBib2lsaW5nUG9pbnRDOiAzNjUsXG4gICAgICAgIGNvbG9ySGV4OiAnI2VmNDQ0NCcsXG4gICAgICAgIGNvbG9ySW50OiAweGVmNDQ0NCxcbiAgICAgICAgZmVlZEZyYWN0aW9uOiAwLjI1LFxuICAgICAgICBwb3J0SW5kZXg6IDMsXG4gICAgICAgIGRyYXdIZWlnaHRSYXRpbzogMC4wLFxuICAgICAgICB0YXJnZXRQdXJpdHk6IDg2LFxuICAgICAgICB0YXJnZXRWb2x1bWVMOiA3LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldE1pc3Npb25CeUlkKGlkOiBzdHJpbmcpOiBNaXNzaW9uRGVmIHtcbiAgcmV0dXJuIE1JU1NJT05TLmZpbmQoKG0pID0+IG0uaWQgPT09IGlkKSA/PyBNSVNTSU9OU1swXTtcbn1cbiIsICJpbXBvcnQgeyBNaXNzaW9uRGVmLCBQb3J0T3V0cHV0LCBTaW1QYXJhbXMsIFNpbVNuYXBzaG90LCBUcmF5U3RhdGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGNsYW1wKHY6IG51bWJlciwgbWluOiBudW1iZXIsIG1heDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgubWF4KG1pbiwgTWF0aC5taW4obWF4LCB2KSk7XG59XG5cbmZ1bmN0aW9uIGxlcnAoYTogbnVtYmVyLCBiOiBudW1iZXIsIHQ6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBhICsgKGIgLSBhKSAqIHQ7XG59XG5cbmV4cG9ydCBjbGFzcyBEaXN0aWxsYXRpb25TaW0ge1xuICBwcml2YXRlIG1pc3Npb246IE1pc3Npb25EZWY7XG4gIHB1YmxpYyBwYXJhbXM6IFNpbVBhcmFtcztcbiAgcHVibGljIGVsYXBzZWRTZWNvbmRzID0gMDtcbiAgcHVibGljIGVuZXJneUt3aCA9IDA7XG4gIHB1YmxpYyBmbG9vZExldmVsID0gMDtcbiAgcHVibGljIGJhdGNoQ29tcGxldGUgPSBmYWxzZTtcbiAgcHVibGljIGJhdGNoTmVlZHNGbHVzaCA9IGZhbHNlO1xuICBwdWJsaWMgc3RhcnNFYXJuZWQgPSAwO1xuXG4gIHByaXZhdGUgcG9ydENvbGxlY3RlZDogbnVtYmVyW10gPSBbXTtcbiAgcHJpdmF0ZSBwb3J0UHVyZU1hc3M6IG51bWJlcltdID0gW107XG4gIHByaXZhdGUgcG9ydEluc3RhbnRQdXJpdHk6IG51bWJlcltdID0gW107XG4gIHByaXZhdGUgcG9ydEZsb3dSYXRlOiBudW1iZXJbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKG1pc3Npb246IE1pc3Npb25EZWYpIHtcbiAgICB0aGlzLm1pc3Npb24gPSBtaXNzaW9uO1xuICAgIHRoaXMucGFyYW1zID0ge1xuICAgICAgcmVib2lsZXJIZWF0OiBtaXNzaW9uLmRlZmF1bHRIZWF0LFxuICAgICAgdHJheUNvdW50OiBtaXNzaW9uLmRlZmF1bHRUcmF5cyxcbiAgICAgIHJlZmx1eFJhdGlvOiBtaXNzaW9uLmRlZmF1bHRSZWZsdXgsXG4gICAgfTtcbiAgICB0aGlzLnJlc2V0QmF0Y2godHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0TWlzc2lvbigpOiBNaXNzaW9uRGVmIHtcbiAgICByZXR1cm4gdGhpcy5taXNzaW9uO1xuICB9XG5cbiAgcHVibGljIGxvYWRNaXNzaW9uKG1pc3Npb246IE1pc3Npb25EZWYpOiB2b2lkIHtcbiAgICB0aGlzLm1pc3Npb24gPSBtaXNzaW9uO1xuICAgIHRoaXMucGFyYW1zID0ge1xuICAgICAgcmVib2lsZXJIZWF0OiBtaXNzaW9uLmRlZmF1bHRIZWF0LFxuICAgICAgdHJheUNvdW50OiBtaXNzaW9uLmRlZmF1bHRUcmF5cyxcbiAgICAgIHJlZmx1eFJhdGlvOiBtaXNzaW9uLmRlZmF1bHRSZWZsdXgsXG4gICAgfTtcbiAgICB0aGlzLnJlc2V0QmF0Y2godHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgc2V0UGFyYW1zKHBhcnRpYWw6IFBhcnRpYWw8U2ltUGFyYW1zPik6IHZvaWQge1xuICAgIGlmIChwYXJ0aWFsLnJlYm9pbGVySGVhdCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICB0aGlzLnBhcmFtcy5yZWJvaWxlckhlYXQgPSBjbGFtcChNYXRoLnJvdW5kKHBhcnRpYWwucmVib2lsZXJIZWF0KSwgMCwgMTAwKTtcbiAgICB9XG4gICAgaWYgKHBhcnRpYWwudHJheUNvdW50ICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIHRoaXMucGFyYW1zLnRyYXlDb3VudCA9IGNsYW1wKE1hdGgucm91bmQocGFydGlhbC50cmF5Q291bnQpLCA0LCAxMik7XG4gICAgfVxuICAgIGlmIChwYXJ0aWFsLnJlZmx1eFJhdGlvICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIHRoaXMucGFyYW1zLnJlZmx1eFJhdGlvID0gY2xhbXAoTWF0aC5yb3VuZChwYXJ0aWFsLnJlZmx1eFJhdGlvICogMTApIC8gMTAsIDAuNSwgNi4wKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzZXRCYXRjaChyZXNldEVuZXJneSA9IHRydWUpOiB2b2lkIHtcbiAgICBpZiAocmVzZXRFbmVyZ3kpIHtcbiAgICAgIHRoaXMuZWxhcHNlZFNlY29uZHMgPSAwO1xuICAgICAgdGhpcy5lbmVyZ3lLd2ggPSAwO1xuICAgICAgdGhpcy5mbG9vZExldmVsID0gMDtcbiAgICB9XG4gICAgdGhpcy5iYXRjaENvbXBsZXRlID0gZmFsc2U7XG4gICAgdGhpcy5iYXRjaE5lZWRzRmx1c2ggPSBmYWxzZTtcbiAgICB0aGlzLnN0YXJzRWFybmVkID0gMDtcbiAgICBjb25zdCBjb3VudCA9IHRoaXMubWlzc2lvbi5jb21wb25lbnRzLmxlbmd0aDtcbiAgICB0aGlzLnBvcnRDb2xsZWN0ZWQgPSBuZXcgQXJyYXkoY291bnQpLmZpbGwoMCk7XG4gICAgdGhpcy5wb3J0UHVyZU1hc3MgPSBuZXcgQXJyYXkoY291bnQpLmZpbGwoMCk7XG4gICAgdGhpcy5wb3J0SW5zdGFudFB1cml0eSA9IG5ldyBBcnJheShjb3VudCkuZmlsbCgwKTtcbiAgICB0aGlzLnBvcnRGbG93UmF0ZSA9IG5ldyBBcnJheShjb3VudCkuZmlsbCgwKTtcbiAgfVxuXG4gIHB1YmxpYyBmbHVzaEZsYXNrcygpOiB2b2lkIHtcbiAgICAvLyBFbXB0aWVzIGNvbGxlY3RlZCBmbGFza3Mgd2hpbGUga2VlcGluZyBjb2x1bW4gaG90IGFuZCBlbmVyZ3kgY3VtdWxhdGl2ZVxuICAgIHRoaXMucmVzZXRCYXRjaChmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0Rmxvb2RUaHJlc2hvbGQoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5yb3VuZCg4NiAtICh0aGlzLnBhcmFtcy50cmF5Q291bnQgLSA0KSAqIDEuMTUpO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IFNpbVNuYXBzaG90IHtcbiAgICBpZiAoZHQgPD0gMCkgcmV0dXJuIHRoaXMuZ2V0U25hcHNob3QoKTtcbiAgICBjb25zdCBzYWZlRHQgPSBNYXRoLm1pbihkdCwgMC4xKTtcblxuICAgIGlmICghdGhpcy5iYXRjaENvbXBsZXRlKSB7XG4gICAgICB0aGlzLmVsYXBzZWRTZWNvbmRzICs9IHNhZmVEdDtcblxuICAgICAgY29uc3QgZmxvb2RUaHJlc2hvbGQgPSB0aGlzLmdldEZsb29kVGhyZXNob2xkKCk7XG4gICAgICBjb25zdCBoZWF0ID0gdGhpcy5wYXJhbXMucmVib2lsZXJIZWF0O1xuICAgICAgY29uc3QgdHJheXMgPSB0aGlzLnBhcmFtcy50cmF5Q291bnQ7XG4gICAgICBjb25zdCByZWZsdXggPSB0aGlzLnBhcmFtcy5yZWZsdXhSYXRpbztcblxuICAgICAgLy8gVXBkYXRlIGZsb29kIGh5ZHJhdWxpY3NcbiAgICAgIGlmIChoZWF0ID4gZmxvb2RUaHJlc2hvbGQpIHtcbiAgICAgICAgY29uc3QgZXhjZXNzID0gKGhlYXQgLSBmbG9vZFRocmVzaG9sZCkgLyAoMTAwIC0gZmxvb2RUaHJlc2hvbGQgKyAxKTtcbiAgICAgICAgdGhpcy5mbG9vZExldmVsID0gY2xhbXAodGhpcy5mbG9vZExldmVsICsgKDAuMzggKyBleGNlc3MgKiAwLjY1KSAqIHNhZmVEdCwgMCwgMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmZsb29kTGV2ZWwgPSBjbGFtcCh0aGlzLmZsb29kTGV2ZWwgLSAwLjY4ICogc2FmZUR0LCAwLCAxKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ29tcHV0ZSBlbGVjdHJpY2FsIHBvd2VyIGFuZCBjdW11bGF0aXZlIGVuZXJneVxuICAgICAgY29uc3QgcG93ZXJLdyA9IHRoaXMuY29tcHV0ZVBvd2VyS3coKTtcbiAgICAgIC8vIFNjYWxlIHJlYWwtdGltZSBzZWNvbmRzIGludG8gbGFiIGJhdGNoIGtXaFxuICAgICAgdGhpcy5lbmVyZ3lLd2ggKz0gcG93ZXJLdyAqIHNhZmVEdCAqIDAuNDU7XG5cbiAgICAgIC8vIFNlcGFyYXRpb24gcXVhbGl0eSBjYWxjdWxhdGlvblxuICAgICAgY29uc3QgdHJheVJhdGlvID0gY2xhbXAodHJheXMgLyB0aGlzLm1pc3Npb24ucmVjb21tZW5kZWRUcmF5cywgMC4zNSwgMS4yMik7XG4gICAgICBjb25zdCByZWZsdXhSYXRpb05vcm0gPSBjbGFtcChyZWZsdXggLyB0aGlzLm1pc3Npb24ucmVjb21tZW5kZWRSZWZsdXgsIDAuMzUsIDEuMjUpO1xuXG4gICAgICAvLyBEaW1pbmlzaGluZyByZXR1cm5zIGN1cnZlIHBhc3QgcmVjb21tZW5kZWQgc2V0dGluZ3NcbiAgICAgIGNvbnN0IHRyYXlUZXJtID0gdHJheVJhdGlvIDw9IDEgPyB0cmF5UmF0aW8gOiAxICsgKHRyYXlSYXRpbyAtIDEpICogMC4yODtcbiAgICAgIGNvbnN0IHJlZmx1eFRlcm0gPSByZWZsdXhSYXRpb05vcm0gPD0gMSA/IHJlZmx1eFJhdGlvTm9ybSA6IDEgKyAocmVmbHV4UmF0aW9Ob3JtIC0gMSkgKiAwLjI1O1xuICAgICAgY29uc3Qgc2VwU2NvcmUgPSAwLjUyICogdHJheVRlcm0gKyAwLjQ4ICogcmVmbHV4VGVybTtcblxuICAgICAgLy8gVGhlcm1hbCBib2lsLXVwIGVmZmVjdGl2ZW5lc3NcbiAgICAgIGNvbnN0IGhlYXREcml2ZSA9IGNsYW1wKChoZWF0IC0gMjApIC8gNTYsIDAsIDEuMjUpO1xuICAgICAgY29uc3QgdW5kZXJoZWF0UGVuYWx0eSA9IGhlYXQgPCA0MCA/ICg0MCAtIGhlYXQpICogMC43IDogMDtcbiAgICAgIGNvbnN0IGZsb29kUGVuYWx0eSA9IHRoaXMuZmxvb2RMZXZlbCAqIDQyO1xuXG4gICAgICBjb25zdCBjb21wcyA9IHRoaXMubWlzc2lvbi5jb21wb25lbnRzO1xuICAgICAgbGV0IGFsbFZvbHVtZXNGaWxsZWQgPSB0cnVlO1xuICAgICAgbGV0IGFsbFB1cml0aWVzTWV0ID0gdHJ1ZTtcblxuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb21wcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBjID0gY29tcHNbaV07XG4gICAgICAgIGNvbnN0IGlzTWlkZGxlQ3V0ID0gYy5kcmF3SGVpZ2h0UmF0aW8gPiAwLjA1ICYmIGMuZHJhd0hlaWdodFJhdGlvIDwgMC45NTtcbiAgICAgICAgY29uc3QgY3V0RGlmZmljdWx0eSA9IGlzTWlkZGxlQ3V0ID8gMy41IDogMDtcblxuICAgICAgICAvLyBJbnN0YW50YW5lb3VzIHB1cml0eSAoMC4uOTkuMiUpXG4gICAgICAgIGNvbnN0IHJhd1B1cml0eSA9XG4gICAgICAgICAgNTYgK1xuICAgICAgICAgIHNlcFNjb3JlICogMzguNSAtXG4gICAgICAgICAgY3V0RGlmZmljdWx0eSAtXG4gICAgICAgICAgdW5kZXJoZWF0UGVuYWx0eSAtXG4gICAgICAgICAgZmxvb2RQZW5hbHR5O1xuICAgICAgICBjb25zdCBpbnN0UHVyaXR5ID0gY2xhbXAocmF3UHVyaXR5LCAyMiwgOTkuMik7XG4gICAgICAgIHRoaXMucG9ydEluc3RhbnRQdXJpdHlbaV0gPSBpbnN0UHVyaXR5O1xuXG4gICAgICAgIC8vIFByb2R1Y3QgZHJhdyBmbG93IHJhdGUgKEwvcylcbiAgICAgICAgLy8gSGlnaGVyIHJlZmx1eCBzbG93cyBkcmF3IHJhdGU7IGZsb29kaW5nIGNob2tlcyBjbGVhbiBkcmF3XG4gICAgICAgIGNvbnN0IHJlZmx1eFRocm90dGxlID0gMSAvICgxICsgcmVmbHV4ICogMC4yNyk7XG4gICAgICAgIGNvbnN0IGZsb29kQ2hva2UgPSAxIC0gdGhpcy5mbG9vZExldmVsICogMC41NTtcbiAgICAgICAgY29uc3QgYmFzZVNwZWVkID0gY29tcHMubGVuZ3RoID09PSAyID8gMS4xNSA6IGNvbXBzLmxlbmd0aCA9PT0gMyA/IDAuOTYgOiAwLjg2O1xuICAgICAgICBjb25zdCBmbG93UmF0ZSA9XG4gICAgICAgICAgaGVhdCA+IDIyICYmIHRoaXMucG9ydENvbGxlY3RlZFtpXSA8IGMudGFyZ2V0Vm9sdW1lTFxuICAgICAgICAgICAgPyBiYXNlU3BlZWQgKiBoZWF0RHJpdmUgKiByZWZsdXhUaHJvdHRsZSAqIGZsb29kQ2hva2VcbiAgICAgICAgICAgIDogMDtcbiAgICAgICAgdGhpcy5wb3J0Rmxvd1JhdGVbaV0gPSBmbG93UmF0ZTtcblxuICAgICAgICBpZiAoZmxvd1JhdGUgPiAwKSB7XG4gICAgICAgICAgY29uc3QgYWRkZWQgPSBNYXRoLm1pbihmbG93UmF0ZSAqIHNhZmVEdCwgYy50YXJnZXRWb2x1bWVMIC0gdGhpcy5wb3J0Q29sbGVjdGVkW2ldKTtcbiAgICAgICAgICB0aGlzLnBvcnRDb2xsZWN0ZWRbaV0gKz0gYWRkZWQ7XG4gICAgICAgICAgdGhpcy5wb3J0UHVyZU1hc3NbaV0gKz0gYWRkZWQgKiAoaW5zdFB1cml0eSAvIDEwMCk7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBhdmdQdXJpdHkgPVxuICAgICAgICAgIHRoaXMucG9ydENvbGxlY3RlZFtpXSA+IDAuMDFcbiAgICAgICAgICAgID8gKHRoaXMucG9ydFB1cmVNYXNzW2ldIC8gdGhpcy5wb3J0Q29sbGVjdGVkW2ldKSAqIDEwMFxuICAgICAgICAgICAgOiBpbnN0UHVyaXR5O1xuXG4gICAgICAgIGlmICh0aGlzLnBvcnRDb2xsZWN0ZWRbaV0gPCBjLnRhcmdldFZvbHVtZUwgLSAwLjAxKSB7XG4gICAgICAgICAgYWxsVm9sdW1lc0ZpbGxlZCA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIGlmIChhdmdQdXJpdHkgPCBjLnRhcmdldFB1cml0eSkge1xuICAgICAgICAgIGFsbFB1cml0aWVzTWV0ID0gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKGFsbFZvbHVtZXNGaWxsZWQgJiYgYWxsUHVyaXRpZXNNZXQpIHtcbiAgICAgICAgdGhpcy5iYXRjaENvbXBsZXRlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5iYXRjaE5lZWRzRmx1c2ggPSBmYWxzZTtcbiAgICAgICAgaWYgKHRoaXMuZW5lcmd5S3doIDw9IHRoaXMubWlzc2lvbi50aHJlZVN0YXJLd2gpIHtcbiAgICAgICAgICB0aGlzLnN0YXJzRWFybmVkID0gMztcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmVuZXJneUt3aCA8PSB0aGlzLm1pc3Npb24udHdvU3Rhckt3aCkge1xuICAgICAgICAgIHRoaXMuc3RhcnNFYXJuZWQgPSAyO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc3RhcnNFYXJuZWQgPSAxO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFsbFZvbHVtZXNGaWxsZWQgJiYgIWFsbFB1cml0aWVzTWV0KSB7XG4gICAgICAgIHRoaXMuYmF0Y2hOZWVkc0ZsdXNoID0gdHJ1ZTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYmF0Y2hOZWVkc0ZsdXNoID0gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHRoaXMuZ2V0U25hcHNob3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZVBvd2VyS3coKTogbnVtYmVyIHtcbiAgICBjb25zdCBoZWF0ID0gdGhpcy5wYXJhbXMucmVib2lsZXJIZWF0O1xuICAgIGNvbnN0IHRyYXlzID0gdGhpcy5wYXJhbXMudHJheUNvdW50O1xuICAgIGNvbnN0IHJlZmx1eCA9IHRoaXMucGFyYW1zLnJlZmx1eFJhdGlvO1xuICAgIHJldHVybiAoXG4gICAgICAwLjI4ICtcbiAgICAgIChoZWF0IC8gMTAwKSAqIDIuMTUgKiAoMSArICh0cmF5cyAtIDQpICogMC4wMjUpICogKDEgKyByZWZsdXggKiAwLjA1NSkgK1xuICAgICAgdGhpcy5mbG9vZExldmVsICogMC45XG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBTaW1TbmFwc2hvdCB7XG4gICAgY29uc3QgY29tcHMgPSB0aGlzLm1pc3Npb24uY29tcG9uZW50cztcbiAgICBjb25zdCBtaW5CcCA9IGNvbXBzWzBdLmJvaWxpbmdQb2ludEM7XG4gICAgY29uc3QgbWF4QnAgPSBjb21wc1tjb21wcy5sZW5ndGggLSAxXS5ib2lsaW5nUG9pbnRDO1xuICAgIGNvbnN0IGhlYXROb3JtID0gdGhpcy5wYXJhbXMucmVib2lsZXJIZWF0IC8gMTAwO1xuXG4gICAgLy8gVGVtcGVyYXR1cmUgZ3JhZGllbnQgYWxvbmcgY29sdW1uXG4gICAgY29uc3QgcmVib2lsZXJUZW1wQyA9IE1hdGgucm91bmQobGVycCgyNCwgbWF4QnAgKyAzMiwgY2xhbXAoaGVhdE5vcm0gKiAxLjIyLCAwLCAxLjA1KSkpO1xuICAgIGNvbnN0IHRvcFRlbXBDID0gTWF0aC5yb3VuZChcbiAgICAgIGxlcnAoMjIsIG1pbkJwICsgMTQgLSBNYXRoLm1pbig4LCB0aGlzLnBhcmFtcy5yZWZsdXhSYXRpbyAqIDEuNCksIGNsYW1wKGhlYXROb3JtICogMS4xNSwgMCwgMSkpXG4gICAgKTtcblxuICAgIGNvbnN0IHRyYXlzOiBUcmF5U3RhdGVbXSA9IFtdO1xuICAgIGNvbnN0IG4gPSB0aGlzLnBhcmFtcy50cmF5Q291bnQ7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBuOyBpKyspIHtcbiAgICAgIGNvbnN0IGZyYWMgPSBuID4gMSA/IGkgLyAobiAtIDEpIDogMC41OyAvLyAwID0gYm90dG9tLCAxID0gdG9wXG4gICAgICBjb25zdCB0ZW1wQyA9IE1hdGgucm91bmQobGVycChyZWJvaWxlclRlbXBDIC0gNiwgdG9wVGVtcEMgKyA0LCBmcmFjKSk7XG4gICAgICAvLyBQaWNrIGNsb3Nlc3QgY29tcG9uZW50IGNvbG9yIGJ5IHZlcnRpY2FsIHBvc2l0aW9uXG4gICAgICBsZXQgYmVzdENvbXAgPSBjb21wc1swXTtcbiAgICAgIGxldCBiZXN0RGlzdCA9IEluZmluaXR5O1xuICAgICAgZm9yIChjb25zdCBjIG9mIGNvbXBzKSB7XG4gICAgICAgIGNvbnN0IGQgPSBNYXRoLmFicyhjLmRyYXdIZWlnaHRSYXRpbyAtIGZyYWMpO1xuICAgICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICAgIGJlc3RDb21wID0gYztcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgY29uc3QgYmFzZUxpcXVpZCA9IGNsYW1wKDAuMjggKyBoZWF0Tm9ybSAqIDAuMjIgKyB0aGlzLnBhcmFtcy5yZWZsdXhSYXRpbyAqIDAuMDQsIDAuMTUsIDAuNzIpO1xuICAgICAgdHJheXMucHVzaCh7XG4gICAgICAgIGluZGV4OiBpLFxuICAgICAgICB0ZW1wQyxcbiAgICAgICAgbGlxdWlkTGV2ZWw6IGJhc2VMaXF1aWQgKyB0aGlzLmZsb29kTGV2ZWwgKiAwLjg1LFxuICAgICAgICBkb21pbmFudENvbG9ySW50OiBiZXN0Q29tcC5jb2xvckludCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IHBvcnRzOiBQb3J0T3V0cHV0W10gPSBjb21wcy5tYXAoKGMsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgY29sbGVjdGVkID0gdGhpcy5wb3J0Q29sbGVjdGVkW2lkeF0gPz8gMDtcbiAgICAgIGNvbnN0IGluc3QgPSB0aGlzLnBvcnRJbnN0YW50UHVyaXR5W2lkeF0gPz8gMDtcbiAgICAgIGNvbnN0IGF2ZyA9IGNvbGxlY3RlZCA+IDAuMDEgPyAodGhpcy5wb3J0UHVyZU1hc3NbaWR4XSAvIGNvbGxlY3RlZCkgKiAxMDAgOiBpbnN0O1xuICAgICAgY29uc3QgdGFyZ2V0TWV0ID0gY29sbGVjdGVkID49IGMudGFyZ2V0Vm9sdW1lTCAtIDAuMDEgJiYgYXZnID49IGMudGFyZ2V0UHVyaXR5O1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgY29tcG9uZW50SWQ6IGMuaWQsXG4gICAgICAgIG5hbWU6IGMubmFtZSxcbiAgICAgICAgc2hvcnROYW1lOiBjLnNob3J0TmFtZSxcbiAgICAgICAgYm9pbGluZ1BvaW50QzogYy5ib2lsaW5nUG9pbnRDLFxuICAgICAgICBjb2xvckhleDogYy5jb2xvckhleCxcbiAgICAgICAgY29sb3JJbnQ6IGMuY29sb3JJbnQsXG4gICAgICAgIGRyYXdIZWlnaHRSYXRpbzogYy5kcmF3SGVpZ2h0UmF0aW8sXG4gICAgICAgIHRhcmdldFB1cml0eTogYy50YXJnZXRQdXJpdHksXG4gICAgICAgIHRhcmdldFZvbHVtZUw6IGMudGFyZ2V0Vm9sdW1lTCxcbiAgICAgICAgY29sbGVjdGVkTGl0ZXJzOiBNYXRoLnJvdW5kKGNvbGxlY3RlZCAqIDEwMCkgLyAxMDAsXG4gICAgICAgIGluc3RhbnRQdXJpdHk6IE1hdGgucm91bmQoaW5zdCAqIDEwKSAvIDEwLFxuICAgICAgICBhdmdQdXJpdHk6IE1hdGgucm91bmQoYXZnICogMTApIC8gMTAsXG4gICAgICAgIGZsb3dSYXRlTHBzOiB0aGlzLnBvcnRGbG93UmF0ZVtpZHhdID8/IDAsXG4gICAgICAgIHRhcmdldE1ldCxcbiAgICAgIH07XG4gICAgfSk7XG5cbiAgICBjb25zdCBmbG9vZFRocmVzaG9sZCA9IHRoaXMuZ2V0Rmxvb2RUaHJlc2hvbGQoKTtcbiAgICBjb25zdCBpc0Zsb29kaW5nID0gdGhpcy5mbG9vZExldmVsID4gMC4xNSB8fCB0aGlzLnBhcmFtcy5yZWJvaWxlckhlYXQgPiBmbG9vZFRocmVzaG9sZDtcblxuICAgIHJldHVybiB7XG4gICAgICBtaXNzaW9uSWQ6IHRoaXMubWlzc2lvbi5pZCxcbiAgICAgIGVsYXBzZWRTZWNvbmRzOiB0aGlzLmVsYXBzZWRTZWNvbmRzLFxuICAgICAgZW5lcmd5S3doOiBNYXRoLnJvdW5kKHRoaXMuZW5lcmd5S3doICogMTApIC8gMTAsXG4gICAgICBwb3dlckt3OiBNYXRoLnJvdW5kKHRoaXMuY29tcHV0ZVBvd2VyS3coKSAqIDEwMCkgLyAxMDAsXG4gICAgICByZWJvaWxlclRlbXBDLFxuICAgICAgdG9wVGVtcEMsXG4gICAgICBmbG9vZFRocmVzaG9sZCxcbiAgICAgIGZsb29kTGV2ZWw6IHRoaXMuZmxvb2RMZXZlbCxcbiAgICAgIGlzRmxvb2RpbmcsXG4gICAgICBpc1VuZGVyaGVhdGVkOiB0aGlzLnBhcmFtcy5yZWJvaWxlckhlYXQgPCAyNSxcbiAgICAgIHZhcG9yVmVsb2NpdHk6IGNsYW1wKCh0aGlzLnBhcmFtcy5yZWJvaWxlckhlYXQgLSAxNSkgLyA2NSwgMCwgMS40NSksXG4gICAgICB0cmF5cyxcbiAgICAgIHBvcnRzLFxuICAgICAgYmF0Y2hDb21wbGV0ZTogdGhpcy5iYXRjaENvbXBsZXRlLFxuICAgICAgYmF0Y2hOZWVkc0ZsdXNoOiB0aGlzLmJhdGNoTmVlZHNGbHVzaCxcbiAgICAgIHN0YXJzRWFybmVkOiB0aGlzLnN0YXJzRWFybmVkLFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBTaW1TbmFwc2hvdCB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFZhcG9yQnViYmxlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICB0YXJnZXRIZWlnaHRSYXRpbzogbnVtYmVyOyAvLyAwLi4xIHdoZXJlIGl0IGNvbmRlbnNlc1xuICBhbHBoYTogbnVtYmVyO1xuICB3b2JibGVQaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgTGlxdWlkRHJvcCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFBpcGVGbG93RG90IHtcbiAgdDogbnVtYmVyOyAvLyAwLi4xXG4gIHNwZWVkOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBUb3dlckxheW91dCB7XG4gIGNvbFg6IG51bWJlcjsgLy8gY2VudGVyIFggb2YgZGlzdGlsbGF0aW9uIGNvbHVtblxuICBjb2xUb3A6IG51bWJlcjtcbiAgY29sQm90dG9tOiBudW1iZXI7XG4gIGNvbFc6IG51bWJlcjtcbiAgY29sSDogbnVtYmVyO1xuICByZWJvaWxlclRvcDogbnVtYmVyO1xuICByZWJvaWxlckg6IG51bWJlcjtcbiAgY29uZGVuc2VyWDogbnVtYmVyO1xuICBjb25kZW5zZXJZOiBudW1iZXI7XG4gIGZsYXNrQmFzZVg6IG51bWJlcjtcbiAgZmVlZFRhbmtYOiBudW1iZXI7XG4gIGZlZWRUYW5rWTogbnVtYmVyO1xuICBmZWVkVGFua1NjYWxlOiBudW1iZXI7XG4gIGNvbXBhY3Q6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBMYWJTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYmdJbWFnZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBmZWVkVGFuaz86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB0b3dlckdmeD86IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBwYXJ0aWNsZUdmeD86IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBsYWJlbEdyb3VwOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG5cbiAgcHJpdmF0ZSBidWJibGVzOiBWYXBvckJ1YmJsZVtdID0gW107XG4gIHByaXZhdGUgZHJvcHM6IExpcXVpZERyb3BbXSA9IFtdO1xuICBwcml2YXRlIGZlZWREb3RzOiBQaXBlRmxvd0RvdFtdID0gW107XG4gIHByaXZhdGUgcmVmbHV4RG90czogUGlwZUZsb3dEb3RbXSA9IFtdO1xuXG4gIHByaXZhdGUgbGF0ZXN0U25hcHNob3Q/OiBTaW1TbmFwc2hvdDtcbiAgcHJpdmF0ZSBsYXlvdXQ6IFRvd2VyTGF5b3V0ID0ge1xuICAgIGNvbFg6IDY0MCxcbiAgICBjb2xUb3A6IDExMCxcbiAgICBjb2xCb3R0b206IDU2MCxcbiAgICBjb2xXOiAxMzYsXG4gICAgY29sSDogNDUwLFxuICAgIHJlYm9pbGVyVG9wOiA1MDAsXG4gICAgcmVib2lsZXJIOiA2MCxcbiAgICBjb25kZW5zZXJYOiA3NDAsXG4gICAgY29uZGVuc2VyWTogMTEwLFxuICAgIGZsYXNrQmFzZVg6IDgzMCxcbiAgICBmZWVkVGFua1g6IDQzMCxcbiAgICBmZWVkVGFua1k6IDQ2MCxcbiAgICBmZWVkVGFua1NjYWxlOiAwLjU1LFxuICAgIGNvbXBhY3Q6IGZhbHNlLFxuICB9O1xuXG4gIHByaXZhdGUgYW5pbVRpbWUgPSAwO1xuICBwcml2YXRlIGJ1YmJsZVNwYXduQWNjID0gMDtcbiAgcHJpdmF0ZSBkcm9wU3Bhd25BY2MgPSAwO1xuICBwcml2YXRlIG9uUmVhZHlDYWxsYmFjaz86ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25CdWJibGVTZng/OiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIGJ1YmJsZVNmeENvb2xkb3duID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0xhYlNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRDYWxsYmFja3Mob25SZWFkeTogKCkgPT4gdm9pZCwgb25CdWJibGVTZng6ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IG9uUmVhZHk7XG4gICAgdGhpcy5vbkJ1YmJsZVNmeCA9IG9uQnViYmxlU2Z4O1xuICB9XG5cbiAgcHVibGljIHNldFNuYXBzaG90KHNuYXBzaG90OiBTaW1TbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMubGF0ZXN0U25hcHNob3QgPSBzbmFwc2hvdDtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGFiX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9sYWJfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdmZWVkX3RhbmsnLCAnYXNzZXRzL3Nwcml0ZXMvZmVlZF90YW5rLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ1YmJsZXMgPSBbXTtcbiAgICB0aGlzLmRyb3BzID0gW107XG4gICAgdGhpcy5mZWVkRG90cyA9IFtdO1xuICAgIHRoaXMucmVmbHV4RG90cyA9IFtdO1xuICAgIHRoaXMubGFiZWxHcm91cCA9IFtdO1xuICAgIHRoaXMuYW5pbVRpbWUgPSAwO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIHRoaXMuZmVlZERvdHMucHVzaCh7IHQ6IGkgLyA2LCBzcGVlZDogMC40NSwgY29sb3I6IDB4MzhlOGZmIH0pO1xuICAgICAgdGhpcy5yZWZsdXhEb3RzLnB1c2goeyB0OiBpIC8gNiwgc3BlZWQ6IDAuNTUsIGNvbG9yOiAweDM4ZThmZiB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbGFiX2JnJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLmZlZWRUYW5rID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2ZlZWRfdGFuaycpLnNldE9yaWdpbigwLjUsIDEpLnNldERlcHRoKDIpO1xuXG4gICAgdGhpcy50b3dlckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMyk7XG4gICAgdGhpcy5wYXJ0aWNsZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG5cbiAgICAvLyBQcmUtY3JlYXRlIHJldXNhYmxlIGNyaXNwIGNhbnZhcyBsYWJlbHMgZm9yIHRlbXBlcmF0dXJlcyAmIGZsYXNrc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTY7IGkrKykge1xuICAgICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHN5c3RlbS11aSwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBjb2xvcjogJyNlOGY2ZmYnLFxuICAgICAgICAgIHN0cm9rZTogJyMwNzEzMjAnLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldERlcHRoKDYpXG4gICAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMubGFiZWxHcm91cC5wdXNoKHR4dCk7XG4gICAgfVxuXG4gICAgdGhpcy5oYW5kbGVSZXNpemUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIGNvbnN0IHJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlUmVzaXplKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgcmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgcmVzaXplSGFuZGxlcik7XG4gICAgfSk7XG5cbiAgICBpZiAodGhpcy5vblJlYWR5Q2FsbGJhY2spIHtcbiAgICAgIHRoaXMub25SZWFkeUNhbGxiYWNrKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdJbWFnZSB8fCAhdGhpcy5mZWVkVGFuaykgcmV0dXJuO1xuXG4gICAgLy8gQ292ZXIgYmFja2dyb3VuZCBzZWFtbGVzc2x5XG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHcgLyB0aGlzLmJnSW1hZ2Uud2lkdGgsIGggLyB0aGlzLmJnSW1hZ2UuaGVpZ2h0KTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odyAvIDIsIGggLyAyKS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoID4gdyAmJiB3IDwgNzIwO1xuICAgIGNvbnN0IGlzU2hvcnRMYW5kc2NhcGUgPSBoIDwgNDYwO1xuXG4gICAgaWYgKGlzUG9ydHJhaXQpIHtcbiAgICAgIC8vIFBvcnRyYWl0IHBob25lOiBwbGFjZSB0b3dlciBpbiB1cHBlciBoYWxmIGFib3ZlIHRoZSBIVUQgY29udHJvbHNcbiAgICAgIGNvbnN0IHRvcFNhZmUgPSA2NjtcbiAgICAgIGNvbnN0IGJvdHRvbVNhZmUgPSBNYXRoLm1heChoICogMC40NiwgMzIwKTtcbiAgICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE5MCwgaCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcbiAgICAgIGNvbnN0IGNvbFcgPSBNYXRoLm1pbig5NiwgdyAqIDAuMjUpO1xuICAgICAgY29uc3QgY29sWCA9IHcgKiAwLjQ1O1xuICAgICAgY29uc3QgY29sVG9wID0gdG9wU2FmZSArIDI4O1xuICAgICAgY29uc3QgY29sQm90dG9tID0gY29sVG9wICsgYXZhaWxIIC0gMjA7XG5cbiAgICAgIHRoaXMubGF5b3V0ID0ge1xuICAgICAgICBjb2xYLFxuICAgICAgICBjb2xUb3AsXG4gICAgICAgIGNvbEJvdHRvbSxcbiAgICAgICAgY29sVyxcbiAgICAgICAgY29sSDogY29sQm90dG9tIC0gY29sVG9wLFxuICAgICAgICByZWJvaWxlclRvcDogY29sQm90dG9tIC0gTWF0aC5tYXgoMzYsIChjb2xCb3R0b20gLSBjb2xUb3ApICogMC4xNiksXG4gICAgICAgIHJlYm9pbGVySDogTWF0aC5tYXgoMzYsIChjb2xCb3R0b20gLSBjb2xUb3ApICogMC4xNiksXG4gICAgICAgIGNvbmRlbnNlclg6IGNvbFggKyBjb2xXICogMC45NSxcbiAgICAgICAgY29uZGVuc2VyWTogY29sVG9wICsgOCxcbiAgICAgICAgZmxhc2tCYXNlWDogY29sWCArIGNvbFcgKiAxLjQ1LFxuICAgICAgICBmZWVkVGFua1g6IGNvbFggLSBjb2xXICogMS4xNSxcbiAgICAgICAgZmVlZFRhbmtZOiBjb2xCb3R0b20gKyA0LFxuICAgICAgICBmZWVkVGFua1NjYWxlOiBNYXRoLm1pbigwLjQyLCAoYXZhaWxIICogMC4zNSkgLyAyNTYpLFxuICAgICAgICBjb21wYWN0OiB0cnVlLFxuICAgICAgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRGVza3RvcCAvIEVkaXRvciAvIExhbmRzY2FwZSBQaG9uZTogb3BlbiBjZW50ZXIgc3RhZ2UgYmV0d2VlbiBsZWZ0IGNvbnRyb2wgcGFuZWwgJiByaWdodCBvdXRwdXQgcGFuZWxcbiAgICAgIGNvbnN0IGxlZnRNYXJnaW4gPSB3IDwgOTYwID8gMjM2IDogMjg0O1xuICAgICAgY29uc3QgcmlnaHRNYXJnaW4gPSB3IDwgOTYwID8gMjE4IDogMjY0O1xuICAgICAgY29uc3Qgc3RhZ2VMZWZ0ID0gbGVmdE1hcmdpbjtcbiAgICAgIGNvbnN0IHN0YWdlUmlnaHQgPSBNYXRoLm1heChzdGFnZUxlZnQgKyAyNjAsIHcgLSByaWdodE1hcmdpbik7XG4gICAgICBjb25zdCBzdGFnZVcgPSBzdGFnZVJpZ2h0IC0gc3RhZ2VMZWZ0O1xuICAgICAgY29uc3Qgc3RhZ2VDZW50ZXJYID0gc3RhZ2VMZWZ0ICsgc3RhZ2VXICogMC40NTtcblxuICAgICAgY29uc3QgdG9wU2FmZSA9IGlzU2hvcnRMYW5kc2NhcGUgPyA1NCA6IDg0O1xuICAgICAgY29uc3QgYm90dG9tU2FmZSA9IGlzU2hvcnRMYW5kc2NhcGUgPyA3OCA6IDEyMjtcbiAgICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE4MCwgaCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcbiAgICAgIGNvbnN0IGNvbFcgPSBQaGFzZXIuTWF0aC5DbGFtcChzdGFnZVcgKiAwLjI1LCA4NCwgMTQ2KTtcbiAgICAgIGNvbnN0IGNvbFRvcCA9IHRvcFNhZmUgKyAyMjtcbiAgICAgIGNvbnN0IGNvbEJvdHRvbSA9IGNvbFRvcCArIGF2YWlsSCAtIDEyO1xuICAgICAgY29uc3QgcmVib2lsZXJIID0gTWF0aC5tYXgoNDAsIChjb2xCb3R0b20gLSBjb2xUb3ApICogMC4xNSk7XG5cbiAgICAgIHRoaXMubGF5b3V0ID0ge1xuICAgICAgICBjb2xYOiBzdGFnZUNlbnRlclgsXG4gICAgICAgIGNvbFRvcCxcbiAgICAgICAgY29sQm90dG9tLFxuICAgICAgICBjb2xXLFxuICAgICAgICBjb2xIOiBjb2xCb3R0b20gLSBjb2xUb3AsXG4gICAgICAgIHJlYm9pbGVyVG9wOiBjb2xCb3R0b20gLSByZWJvaWxlckgsXG4gICAgICAgIHJlYm9pbGVySCxcbiAgICAgICAgY29uZGVuc2VyWDogc3RhZ2VDZW50ZXJYICsgY29sVyAqIDAuOTUsXG4gICAgICAgIGNvbmRlbnNlclk6IGNvbFRvcCArIDEwLFxuICAgICAgICBmbGFza0Jhc2VYOiBNYXRoLm1pbihzdGFnZVJpZ2h0IC0gNDYsIHN0YWdlQ2VudGVyWCArIGNvbFcgKiAxLjQ1KSxcbiAgICAgICAgZmVlZFRhbmtYOiBNYXRoLm1heChzdGFnZUxlZnQgKyA0NCwgc3RhZ2VDZW50ZXJYIC0gY29sVyAqIDEuMTgpLFxuICAgICAgICBmZWVkVGFua1k6IGNvbEJvdHRvbSArIDQsXG4gICAgICAgIGZlZWRUYW5rU2NhbGU6IFBoYXNlci5NYXRoLkNsYW1wKChhdmFpbEggKiAwLjM0KSAvIDI1NiwgMC4zMiwgMC42MiksXG4gICAgICAgIGNvbXBhY3Q6IGlzU2hvcnRMYW5kc2NhcGUgfHwgc3RhZ2VXIDwgMzQwLFxuICAgICAgfTtcbiAgICB9XG5cbiAgICB0aGlzLmZlZWRUYW5rLnNldFBvc2l0aW9uKHRoaXMubGF5b3V0LmZlZWRUYW5rWCwgdGhpcy5sYXlvdXQuZmVlZFRhbmtZKS5zZXRTY2FsZSh0aGlzLmxheW91dC5mZWVkVGFua1NjYWxlKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLmFuaW1UaW1lICs9IGR0O1xuICAgIHRoaXMuYnViYmxlU2Z4Q29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLmJ1YmJsZVNmeENvb2xkb3duIC0gZHQpO1xuXG4gICAgaWYgKCF0aGlzLmxhdGVzdFNuYXBzaG90IHx8ICF0aGlzLnRvd2VyR2Z4IHx8ICF0aGlzLnBhcnRpY2xlR2Z4KSByZXR1cm47XG5cbiAgICB0aGlzLnVwZGF0ZVBhcnRpY2xlcyhkdCwgdGhpcy5sYXRlc3RTbmFwc2hvdCk7XG4gICAgdGhpcy5kcmF3VG93ZXIodGhpcy5sYXRlc3RTbmFwc2hvdCk7XG4gICAgdGhpcy5kcmF3UGFydGljbGVzKHRoaXMubGF0ZXN0U25hcHNob3QpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQYXJ0aWNsZXMoZHQ6IG51bWJlciwgc25hcDogU2ltU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBMID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3QgdmFwb3JSYXRlID0gc25hcC52YXBvclZlbG9jaXR5O1xuICAgIGNvbnN0IGNvbXBzID0gc25hcC5wb3J0cztcbiAgICBpZiAoY29tcHMubGVuZ3RoID09PSAwKSByZXR1cm47XG5cbiAgICAvLyBTcGF3biByaXNpbmcgdmFwb3IgYnViYmxlc1xuICAgIGNvbnN0IHNwYXduUGVyU2VjID0gMTAgKyB2YXBvclJhdGUgKiA0MiArIHNuYXAuZmxvb2RMZXZlbCAqIDI4O1xuICAgIHRoaXMuYnViYmxlU3Bhd25BY2MgKz0gc3Bhd25QZXJTZWMgKiBkdDtcbiAgICB3aGlsZSAodGhpcy5idWJibGVTcGF3bkFjYyA+PSAxICYmIHRoaXMuYnViYmxlcy5sZW5ndGggPCAxNTApIHtcbiAgICAgIHRoaXMuYnViYmxlU3Bhd25BY2MgLT0gMTtcbiAgICAgIGNvbnN0IGNvbXAgPSBjb21wc1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBjb21wcy5sZW5ndGgpXTtcbiAgICAgIC8vIExpZ2h0IGNvbXBvbmVudHMgcmlzZSBoaWdoLCBoZWF2aWVyIGNvbXBvbmVudHMgY29uZGVuc2UgbG93ZXJcbiAgICAgIGNvbnN0IHRhcmdldEhlaWdodCA9IFBoYXNlci5NYXRoLkNsYW1wKFxuICAgICAgICBjb21wLmRyYXdIZWlnaHRSYXRpbyArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMTYgKyAoc25hcC5pc0Zsb29kaW5nID8gMC4yNSA6IDApLFxuICAgICAgICAwLjA4LFxuICAgICAgICAxLjAyXG4gICAgICApO1xuICAgICAgdGhpcy5idWJibGVzLnB1c2goe1xuICAgICAgICB4OiBMLmNvbFggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAoTC5jb2xXIC0gMjIpLFxuICAgICAgICB5OiBMLmNvbEJvdHRvbSAtIDEwIC0gTWF0aC5yYW5kb20oKSAqIDE0LFxuICAgICAgICB2eTogLSg1NSArIHZhcG9yUmF0ZSAqIDEyMCArIE1hdGgucmFuZG9tKCkgKiA0MCksXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAoc25hcC5pc0Zsb29kaW5nID8gNTUgOiAxNCksXG4gICAgICAgIHJhZGl1czogMi4yICsgTWF0aC5yYW5kb20oKSAqIDMuNCxcbiAgICAgICAgY29sb3I6IGNvbXAuY29sb3JJbnQsXG4gICAgICAgIHRhcmdldEhlaWdodFJhdGlvOiB0YXJnZXRIZWlnaHQsXG4gICAgICAgIGFscGhhOiAwLjg1LFxuICAgICAgICB3b2JibGVQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG5cbiAgICAgIGlmICh2YXBvclJhdGUgPiAwLjM1ICYmIHRoaXMuYnViYmxlU2Z4Q29vbGRvd24gPD0gMCAmJiBNYXRoLnJhbmRvbSgpIDwgMC4xOCkge1xuICAgICAgICB0aGlzLmJ1YmJsZVNmeENvb2xkb3duID0gMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1O1xuICAgICAgICB0aGlzLm9uQnViYmxlU2Z4Py4oKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgYnViYmxlc1xuICAgIGNvbnN0IHVzYWJsZUggPSBMLnJlYm9pbGVyVG9wIC0gKEwuY29sVG9wICsgMTgpO1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmJ1YmJsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLmJ1YmJsZXNbaV07XG4gICAgICBiLndvYmJsZVBoYXNlICs9IGR0ICogKHNuYXAuaXNGbG9vZGluZyA/IDEyIDogNSk7XG4gICAgICBiLnkgKz0gYi52eSAqIGR0O1xuICAgICAgYi54ICs9IChiLnZ4ICsgTWF0aC5zaW4oYi53b2JibGVQaGFzZSkgKiAxNCkgKiBkdDtcbiAgICAgIC8vIEtlZXAgaW5zaWRlIGNvbHVtbiBnbGFzc1xuICAgICAgY29uc3QgaGFsZlcgPSBMLmNvbFcgKiAwLjUgLSA5O1xuICAgICAgYi54ID0gUGhhc2VyLk1hdGguQ2xhbXAoYi54LCBMLmNvbFggLSBoYWxmVywgTC5jb2xYICsgaGFsZlcpO1xuXG4gICAgICBjb25zdCBjdXJyZW50UmF0aW8gPSAxIC0gKGIueSAtIChMLmNvbFRvcCArIDE4KSkgLyBNYXRoLm1heCgxLCB1c2FibGVIKTtcbiAgICAgIGlmIChjdXJyZW50UmF0aW8gPj0gYi50YXJnZXRIZWlnaHRSYXRpbyB8fCBiLnkgPCBMLmNvbFRvcCArIDEyKSB7XG4gICAgICAgIGIuYWxwaGEgLT0gZHQgKiA0LjU7XG4gICAgICAgIGlmIChiLmFscGhhIDw9IDApIHtcbiAgICAgICAgICB0aGlzLmJ1YmJsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3Bhd24gY29uZGVuc2luZyBsaXF1aWQgZHJvcGxldHMgZmxvd2luZyBkb3duXG4gICAgY29uc3QgcmVmbHV4UmF0ZSA9IDQgKyAoc25hcC52YXBvclZlbG9jaXR5ID4gMC4xID8gMTQgOiAwKSArIHNuYXAudHJheXMubGVuZ3RoICogMS40O1xuICAgIHRoaXMuZHJvcFNwYXduQWNjICs9IHJlZmx1eFJhdGUgKiBkdDtcbiAgICB3aGlsZSAodGhpcy5kcm9wU3Bhd25BY2MgPj0gMSAmJiB0aGlzLmRyb3BzLmxlbmd0aCA8IDc1KSB7XG4gICAgICB0aGlzLmRyb3BTcGF3bkFjYyAtPSAxO1xuICAgICAgY29uc3QgdHJheUlkeCA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHNuYXAudHJheXMubGVuZ3RoKTtcbiAgICAgIGNvbnN0IHRyYXkgPSBzbmFwLnRyYXlzW3RyYXlJZHhdO1xuICAgICAgY29uc3QgZnJhYyA9IHNuYXAudHJheXMubGVuZ3RoID4gMSA/IHRyYXlJZHggLyAoc25hcC50cmF5cy5sZW5ndGggLSAxKSA6IDAuNTtcbiAgICAgIGNvbnN0IHRyYXlZID0gUGhhc2VyLk1hdGguTGluZWFyKEwucmVib2lsZXJUb3AgLSAxNiwgTC5jb2xUb3AgKyAyNiwgZnJhYyk7XG4gICAgICAvLyBBbHRlcm5hdGluZyBkb3duY29tZXIgc2lkZVxuICAgICAgY29uc3Qgc2lkZSA9IHRyYXlJZHggJSAyID09PSAwID8gLTEgOiAxO1xuICAgICAgdGhpcy5kcm9wcy5wdXNoKHtcbiAgICAgICAgeDogTC5jb2xYICsgc2lkZSAqIChMLmNvbFcgKiAwLjM0KSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDgsXG4gICAgICAgIHk6IHRyYXlZICsgMixcbiAgICAgICAgdnk6IDUwICsgTWF0aC5yYW5kb20oKSAqIDQ1IC0gc25hcC5mbG9vZExldmVsICogNDAsXG4gICAgICAgIGNvbG9yOiB0cmF5ID8gdHJheS5kb21pbmFudENvbG9ySW50IDogMHgzOGU4ZmYsXG4gICAgICAgIHJhZGl1czogMi4yICsgTWF0aC5yYW5kb20oKSAqIDEuNSxcbiAgICAgICAgYWxwaGE6IDAuODUsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5kcm9wcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZCA9IHRoaXMuZHJvcHNbaV07XG4gICAgICBkLnkgKz0gZC52eSAqIGR0O1xuICAgICAgZC5hbHBoYSAtPSBkdCAqIDAuODtcbiAgICAgIGlmIChkLnkgPiBMLnJlYm9pbGVyVG9wIHx8IGQuYWxwaGEgPD0gMCkge1xuICAgICAgICB0aGlzLmRyb3BzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBbmltYXRlIGZlZWQgJiByZWZsdXggcGlwZSBmbG93IGRvdHNcbiAgICBjb25zdCBmZWVkU3BlZWQgPSAwLjIyICsgdmFwb3JSYXRlICogMC40NTtcbiAgICBmb3IgKGNvbnN0IGRvdCBvZiB0aGlzLmZlZWREb3RzKSB7XG4gICAgICBkb3QudCA9IChkb3QudCArIGZlZWRTcGVlZCAqIGR0KSAlIDE7XG4gICAgICBkb3QuY29sb3IgPSBjb21wc1tNYXRoLmZsb29yKGNvbXBzLmxlbmd0aCAvIDIpXS5jb2xvckludDtcbiAgICB9XG4gICAgY29uc3QgcmVmbHV4U3BlZWQgPSAwLjE4ICsgdmFwb3JSYXRlICogMC41NTtcbiAgICBmb3IgKGNvbnN0IGRvdCBvZiB0aGlzLnJlZmx1eERvdHMpIHtcbiAgICAgIGRvdC50ID0gKGRvdC50ICsgcmVmbHV4U3BlZWQgKiBkdCkgJSAxO1xuICAgICAgZG90LmNvbG9yID0gY29tcHNbMF0uY29sb3JJbnQ7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VG93ZXIoc25hcDogU2ltU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy50b3dlckdmeCE7XG4gICAgZy5jbGVhcigpO1xuICAgIGZvciAoY29uc3QgbGJsIG9mIHRoaXMubGFiZWxHcm91cCkgbGJsLnNldFZpc2libGUoZmFsc2UpO1xuICAgIGxldCBsYWJlbElkeCA9IDA7XG5cbiAgICBjb25zdCBwbGFjZUxhYmVsID0gKFxuICAgICAgeDogbnVtYmVyLFxuICAgICAgeTogbnVtYmVyLFxuICAgICAgdGV4dDogc3RyaW5nLFxuICAgICAgY29sb3IgPSAnI2U4ZjZmZicsXG4gICAgICBvcmlnaW5YID0gMC41LFxuICAgICAgb3JpZ2luWSA9IDAuNSxcbiAgICAgIGZvbnRTaXplID0gJzEycHgnXG4gICAgKSA9PiB7XG4gICAgICBpZiAobGFiZWxJZHggPj0gdGhpcy5sYWJlbEdyb3VwLmxlbmd0aCkgcmV0dXJuO1xuICAgICAgY29uc3QgbGJsID0gdGhpcy5sYWJlbEdyb3VwW2xhYmVsSWR4KytdO1xuICAgICAgbGJsLnNldFRleHQodGV4dCkuc2V0UG9zaXRpb24oeCwgeSkuc2V0T3JpZ2luKG9yaWdpblgsIG9yaWdpblkpLnNldENvbG9yKGNvbG9yKS5zZXRGb250U2l6ZShmb250U2l6ZSkuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB9O1xuXG4gICAgY29uc3QgTCA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IGNvbExlZnQgPSBMLmNvbFggLSBMLmNvbFcgLyAyO1xuICAgIGNvbnN0IGNvbFJpZ2h0ID0gTC5jb2xYICsgTC5jb2xXIC8gMjtcblxuICAgIC8vIDEuIEZlZWQgcGlwZSBmcm9tIGZlZWQgdGFuayBpbnRvIG1pZGRsZSBvZiBjb2x1bW5cbiAgICBjb25zdCBmZWVkWSA9IEwuY29sVG9wICsgTC5jb2xIICogMC41MjtcbiAgICBjb25zdCB0YW5rUGlwZVggPSBMLmZlZWRUYW5rWCArIDIwICogTC5mZWVkVGFua1NjYWxlO1xuICAgIGNvbnN0IHRhbmtQaXBlWSA9IEwuZmVlZFRhbmtZIC0gODIgKiBMLmZlZWRUYW5rU2NhbGU7XG4gICAgZy5saW5lU3R5bGUoOCwgMHgzMzRlNjgsIDEpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8odGFua1BpcGVYLCB0YW5rUGlwZVkpO1xuICAgIGcubGluZVRvKGNvbExlZnQgLSAxOCwgdGFua1BpcGVZKTtcbiAgICBnLmxpbmVUbyhjb2xMZWZ0IC0gMTgsIGZlZWRZKTtcbiAgICBnLmxpbmVUbyhjb2xMZWZ0LCBmZWVkWSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG4gICAgZy5saW5lU3R5bGUoMywgMHg2MjdkOTgsIDAuOSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBBbmltYXRlZCBmZWVkIGZsb3cgZG90c1xuICAgIGZvciAoY29uc3QgZG90IG9mIHRoaXMuZmVlZERvdHMpIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnNhbXBsZVBvbHlsaW5lKFxuICAgICAgICBbXG4gICAgICAgICAgeyB4OiB0YW5rUGlwZVgsIHk6IHRhbmtQaXBlWSB9LFxuICAgICAgICAgIHsgeDogY29sTGVmdCAtIDE4LCB5OiB0YW5rUGlwZVkgfSxcbiAgICAgICAgICB7IHg6IGNvbExlZnQgLSAxOCwgeTogZmVlZFkgfSxcbiAgICAgICAgICB7IHg6IGNvbExlZnQsIHk6IGZlZWRZIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGRvdC50XG4gICAgICApO1xuICAgICAgZy5maWxsU3R5bGUoZG90LmNvbG9yLCAwLjkpO1xuICAgICAgZy5maWxsQ2lyY2xlKHAueCwgcC55LCAzKTtcbiAgICB9XG5cbiAgICAvLyAyLiBDb2x1bW4gb3V0ZXIgc3RhaW5sZXNzIHN0ZWVsIHNoZWxsICYgYm9yb3NpbGljYXRlIGdsYXNzIGludGVyaW9yXG4gICAgLy8gRHJvcCBzaGFkb3dcbiAgICBnLmZpbGxTdHlsZSgweDA0MGIxNCwgMC41KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChjb2xMZWZ0IC0gNSwgTC5jb2xUb3AgLSA0LCBMLmNvbFcgKyAxNCwgTC5jb2xIICsgMTIsIDE4KTtcblxuICAgIC8vIFN0ZWVsIHJpbVxuICAgIGcuZmlsbFN0eWxlKDB4M2E1MjZhLCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChjb2xMZWZ0IC0gNiwgTC5jb2xUb3AgLSA2LCBMLmNvbFcgKyAxMiwgTC5jb2xIICsgMTIsIDE2KTtcblxuICAgIC8vIEludGVyaW9yIGdsYXNzIGN1dGF3YXkgZGFyayBiYWNrZHJvcFxuICAgIGcuZmlsbFN0eWxlKDB4MGExOTI5LCAwLjk0KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChjb2xMZWZ0LCBMLmNvbFRvcCwgTC5jb2xXLCBMLmNvbEgsIDEyKTtcblxuICAgIC8vIFN1YnRsZSB2ZXJ0aWNhbCB0ZW1wZXJhdHVyZSBncmFkaWVudCBnbG93IGluc2lkZSBjb2x1bW5cbiAgICBjb25zdCBoZWF0SW50ZW5zaXR5ID0gUGhhc2VyLk1hdGguQ2xhbXAoKHNuYXAucmVib2lsZXJUZW1wQyAtIDMwKSAvIDI4MCwgMC4wOCwgMC45KTtcbiAgICBnLmZpbGxTdHlsZSgweGZmNmIyYiwgMC4xNCArIGhlYXRJbnRlbnNpdHkgKiAwLjE4KTtcbiAgICBnLmZpbGxSZWN0KGNvbExlZnQgKyAyLCBMLnJlYm9pbGVyVG9wIC0gMjAsIEwuY29sVyAtIDQsIEwucmVib2lsZXJIICsgMTgpO1xuXG4gICAgLy8gUmVkIGZsb29kIHdhcm5pbmcgdGludCBpbnNpZGUgY29sdW1uIGlmIGZsb29kaW5nXG4gICAgaWYgKHNuYXAuZmxvb2RMZXZlbCA+IDAuMDUpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC4xNiArIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA5KSAqIDAuMDg7XG4gICAgICBnLmZpbGxTdHlsZSgweGVmNDQ0NCwgc25hcC5mbG9vZExldmVsICogKDAuMjggKyBwdWxzZSkpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QoY29sTGVmdCArIDIsIEwuY29sVG9wICsgMiwgTC5jb2xXIC0gNCwgTC5jb2xIIC0gNCwgMTApO1xuICAgIH1cblxuICAgIC8vIDMuIEJvdHRvbSBSZWJvaWxlciBMaXF1aWQgUG9vbCAmIEdsb3dpbmcgSGVhdGluZyBDb2lsc1xuICAgIGNvbnN0IGJvdHRvbUNvbXAgPSBzbmFwLnBvcnRzW3NuYXAucG9ydHMubGVuZ3RoIC0gMV07XG4gICAgZy5maWxsU3R5bGUoYm90dG9tQ29tcCA/IGJvdHRvbUNvbXAuY29sb3JJbnQgOiAweDNiODJmNiwgMC41NSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoY29sTGVmdCArIDMsIEwucmVib2lsZXJUb3AgKyA2LCBMLmNvbFcgLSA2LCBMLnJlYm9pbGVySCAtIDksIHtcbiAgICAgIHRsOiAwLFxuICAgICAgdHI6IDAsXG4gICAgICBibDogMTAsXG4gICAgICBicjogMTAsXG4gICAgfSk7XG5cbiAgICAvLyBIZWF0aW5nIGNvaWwgemlnLXphZ1xuICAgIGNvbnN0IGNvaWxHbG93ID0gUGhhc2VyLk1hdGguQ2xhbXAoc25hcC52YXBvclZlbG9jaXR5ICogMC44NSwgMC4wOCwgMSk7XG4gICAgY29uc3QgY29pbENvbG9yID0gUGhhc2VyLkRpc3BsYXkuQ29sb3IuSW50ZXJwb2xhdGUuQ29sb3JXaXRoQ29sb3IoXG4gICAgICBQaGFzZXIuRGlzcGxheS5Db2xvci5WYWx1ZVRvQ29sb3IoMHg1MjYwNmQpLFxuICAgICAgUGhhc2VyLkRpc3BsYXkuQ29sb3IuVmFsdWVUb0NvbG9yKDB4ZmY1NzIyKSxcbiAgICAgIDEwMCxcbiAgICAgIE1hdGgucm91bmQoY29pbEdsb3cgKiAxMDApXG4gICAgKTtcbiAgICBjb25zdCBjb2lsSGV4ID0gUGhhc2VyLkRpc3BsYXkuQ29sb3IuR2V0Q29sb3IoY29pbENvbG9yLnIsIGNvaWxDb2xvci5nLCBjb2lsQ29sb3IuYik7XG4gICAgaWYgKGNvaWxHbG93ID4gMC4yNSkge1xuICAgICAgZy5saW5lU3R5bGUoOSwgMHhmZjdiMjksIGNvaWxHbG93ICogMC4zNSk7XG4gICAgICB0aGlzLmRyYXdDb2lsUGF0aChnLCBjb2xMZWZ0ICsgMTQsIEwucmVib2lsZXJUb3AgKyBMLnJlYm9pbGVySCAqIDAuNTUsIEwuY29sVyAtIDI4LCAxNCk7XG4gICAgfVxuICAgIGcubGluZVN0eWxlKDQsIGNvaWxIZXgsIDEpO1xuICAgIHRoaXMuZHJhd0NvaWxQYXRoKGcsIGNvbExlZnQgKyAxNCwgTC5yZWJvaWxlclRvcCArIEwucmVib2lsZXJIICogMC41NSwgTC5jb2xXIC0gMjgsIDE0KTtcblxuICAgIC8vIDQuIFNlcGFyYXRpb24gVHJheXMgKDQgdG8gMTIpXG4gICAgY29uc3QgdHJheUNvdW50ID0gc25hcC50cmF5cy5sZW5ndGg7XG4gICAgY29uc3QgdHJheUFyZWFUb3AgPSBMLmNvbFRvcCArIDI0O1xuICAgIGNvbnN0IHRyYXlBcmVhQm90dG9tID0gTC5yZWJvaWxlclRvcCAtIDE2O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdHJheUNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHRyYXkgPSBzbmFwLnRyYXlzW2ldO1xuICAgICAgY29uc3QgZnJhYyA9IHRyYXlDb3VudCA+IDEgPyBpIC8gKHRyYXlDb3VudCAtIDEpIDogMC41O1xuICAgICAgY29uc3QgeSA9IFBoYXNlci5NYXRoLkxpbmVhcih0cmF5QXJlYUJvdHRvbSwgdHJheUFyZWFUb3AsIGZyYWMpO1xuICAgICAgY29uc3QgZG93bmNvbWVyTGVmdCA9IGkgJSAyID09PSAwO1xuICAgICAgY29uc3QgcGxhdGVTdGFydCA9IGRvd25jb21lckxlZnQgPyBjb2xMZWZ0ICsgMTggOiBjb2xMZWZ0ICsgNDtcbiAgICAgIGNvbnN0IHBsYXRlRW5kID0gZG93bmNvbWVyTGVmdCA/IGNvbFJpZ2h0IC0gNCA6IGNvbFJpZ2h0IC0gMTg7XG4gICAgICBjb25zdCBwbGF0ZVcgPSBwbGF0ZUVuZCAtIHBsYXRlU3RhcnQ7XG5cbiAgICAgIC8vIExpcXVpZCBsYXllciBzaXR0aW5nIG9uIHRyYXkgKHRoaWNrZW5zICYgZm9hbXMgd2hlbiBmbG9vZGluZyEpXG4gICAgICBjb25zdCBsaXFIID0gUGhhc2VyLk1hdGguQ2xhbXAoMyArIHRyYXkubGlxdWlkTGV2ZWwgKiA3LCAzLCAxOCk7XG4gICAgICBnLmZpbGxTdHlsZSh0cmF5LmRvbWluYW50Q29sb3JJbnQsIDAuNDUgKyBNYXRoLm1pbigwLjQsIHNuYXAuZmxvb2RMZXZlbCAqIDAuNCkpO1xuICAgICAgZy5maWxsUmVjdChwbGF0ZVN0YXJ0LCB5IC0gbGlxSCwgcGxhdGVXLCBsaXFIKTtcblxuICAgICAgLy8gQWdpdGF0ZWQgZm9hbSBidWJibGVzIG9uIHRvcCBvZiB0cmF5IGxpcXVpZCBkdXJpbmcgZmxvb2RcbiAgICAgIGlmIChzbmFwLmZsb29kTGV2ZWwgPiAwLjEyKSB7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4ZmVmM2M3LCBzbmFwLmZsb29kTGV2ZWwgKiAwLjcyKTtcbiAgICAgICAgY29uc3QgZm9hbVN0ZXAgPSAxMDtcbiAgICAgICAgZm9yIChsZXQgZnggPSBwbGF0ZVN0YXJ0ICsgNDsgZnggPCBwbGF0ZUVuZCAtIDQ7IGZ4ICs9IGZvYW1TdGVwKSB7XG4gICAgICAgICAgY29uc3Qgaml0dGVyID0gTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDEyICsgZnggKyBpKSAqIDIuNTtcbiAgICAgICAgICBnLmZpbGxDaXJjbGUoZngsIHkgLSBsaXFIICsgaml0dGVyLCAyLjUgKyBzbmFwLmZsb29kTGV2ZWwgKiAyKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBTdGFpbmxlc3Mgc3RlZWwgc2lldmUvYnViYmxlLWNhcCBwbGF0ZVxuICAgICAgZy5maWxsU3R5bGUoMHg5ZmIzYzgsIDAuOTUpO1xuICAgICAgZy5maWxsUmVjdChwbGF0ZVN0YXJ0LCB5LCBwbGF0ZVcsIDMpO1xuXG4gICAgICAvLyBCdWJibGUgY2FwcyBhbG9uZyBwbGF0ZVxuICAgICAgY29uc3QgY2FwQ291bnQgPSBNYXRoLm1heCgzLCBNYXRoLmZsb29yKHBsYXRlVyAvIDIwKSk7XG4gICAgICBnLmZpbGxTdHlsZSgweGQ5ZTJlYywgMC45KTtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgY2FwQ291bnQ7IGMrKykge1xuICAgICAgICBjb25zdCBjeCA9IHBsYXRlU3RhcnQgKyAoKGMgKyAwLjUpIC8gY2FwQ291bnQpICogcGxhdGVXO1xuICAgICAgICBnLmZpbGxSZWN0KGN4IC0gNCwgeSAtIDMsIDgsIDMpO1xuICAgICAgfVxuXG4gICAgICAvLyBEb3duY29tZXIgd2VpclxuICAgICAgY29uc3Qgd2VpclggPSBkb3duY29tZXJMZWZ0ID8gcGxhdGVTdGFydCA6IHBsYXRlRW5kIC0gMztcbiAgICAgIGcuZmlsbFN0eWxlKDB4N2I4Nzk0LCAwLjk1KTtcbiAgICAgIGcuZmlsbFJlY3Qod2VpclgsIHkgLSA1LCAzLCAxMik7XG5cbiAgICAgIC8vIFNob3cgdGVtcGVyYXR1cmUgdGlja3Mgb24gdG9wLCBtaWRkbGUsIGJvdHRvbSB0cmF5c1xuICAgICAgaWYgKCFMLmNvbXBhY3QgJiYgKGkgPT09IDAgfHwgaSA9PT0gdHJheUNvdW50IC0gMSB8fCBpID09PSBNYXRoLmZsb29yKHRyYXlDb3VudCAvIDIpKSkge1xuICAgICAgICBwbGFjZUxhYmVsKGNvbExlZnQgLSAxMCwgeSwgYCR7dHJheS50ZW1wQ31cdTAwQjBDYCwgJyM5ZWMwZDknLCAxLCAwLjUsICcxMXB4Jyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNS4gVG9wIENvbmRlbnNlciAmIFJlZmx1eCBEaXZpZGVyXG4gICAgY29uc3QgdG9wUGlwZVkgPSBMLmNvbFRvcCAtIDE2O1xuICAgIGNvbnN0IGNvbmRYID0gTC5jb25kZW5zZXJYO1xuICAgIGNvbnN0IGNvbmRZID0gTC5jb2xUb3AgKyAxNDtcbiAgICBjb25zdCB0b3BDb2xvciA9IHNuYXAucG9ydHNbMF0/LmNvbG9ySW50ID8/IDB4MzhlOGZmO1xuXG4gICAgLy8gT3ZlcmhlYWQgdmFwb3IgcGlwZSBmcm9tIGNvbHVtbiB0b3AgdG8gY29uZGVuc2VyXG4gICAgZy5saW5lU3R5bGUoNywgMHgzYTUyNmEsIDEpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oTC5jb2xYLCBMLmNvbFRvcCk7XG4gICAgZy5saW5lVG8oTC5jb2xYLCB0b3BQaXBlWSk7XG4gICAgZy5saW5lVG8oY29uZFgsIHRvcFBpcGVZKTtcbiAgICBnLmxpbmVUbyhjb25kWCwgY29uZFkpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gQ29uZGVuc2VyIGNvb2xpbmcgY29pbCBob3VzaW5nXG4gICAgZy5maWxsU3R5bGUoMHgxYjM0NGQsIDAuOTUpO1xuICAgIGcubGluZVN0eWxlKDIsIDB4MzhlOGZmLCAwLjg1KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChjb25kWCAtIDIwLCBjb25kWSwgNDAsIDM0LCA4KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGNvbmRYIC0gMjAsIGNvbmRZLCA0MCwgMzQsIDgpO1xuICAgIC8vIEJsdWUgY29vbGluZyBjb2lsIGluc2lkZVxuICAgIGcubGluZVN0eWxlKDIuNSwgMHg3ZGQzZmMsIDAuOTUpO1xuICAgIHRoaXMuZHJhd0NvaWxQYXRoKGcsIGNvbmRYIC0gMTMsIGNvbmRZICsgMTcsIDI2LCAxMik7XG5cbiAgICAvLyBSZWZsdXggcmV0dXJuIGxpbmUgYmFjayBpbnRvIHRvcCB0cmF5ICh0aGlja25lc3Mgc2NhbGVzIHdpdGggcmVmbHV4ISlcbiAgICBjb25zdCByZWZsdXhZID0gY29uZFkgKyA0NjtcbiAgICBnLmxpbmVTdHlsZSg2LCAweDMzNGU2OCwgMSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhjb25kWCwgY29uZFkgKyAzNCk7XG4gICAgZy5saW5lVG8oY29uZFgsIHJlZmx1eFkpO1xuICAgIGcubGluZVRvKGNvbFJpZ2h0LCByZWZsdXhZKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIEFuaW1hdGVkIHJlZmx1eCByZXR1cm4gZG90c1xuICAgIGZvciAoY29uc3QgZG90IG9mIHRoaXMucmVmbHV4RG90cykge1xuICAgICAgY29uc3QgcCA9IHRoaXMuc2FtcGxlUG9seWxpbmUoXG4gICAgICAgIFtcbiAgICAgICAgICB7IHg6IGNvbmRYLCB5OiBjb25kWSArIDM0IH0sXG4gICAgICAgICAgeyB4OiBjb25kWCwgeTogcmVmbHV4WSB9LFxuICAgICAgICAgIHsgeDogY29sUmlnaHQsIHk6IHJlZmx1eFkgfSxcbiAgICAgICAgXSxcbiAgICAgICAgZG90LnRcbiAgICAgICk7XG4gICAgICBnLmZpbGxTdHlsZSh0b3BDb2xvciwgMC45NSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksIDIuOCk7XG4gICAgfVxuXG4gICAgaWYgKCFMLmNvbXBhY3QpIHtcbiAgICAgIHBsYWNlTGFiZWwoY29uZFgsIHRvcFBpcGVZIC0gMTIsICdDT05ERU5TRVInLCAnIzdkZDNmYycsIDAuNSwgMC41LCAnMTFweCcpO1xuICAgICAgcGxhY2VMYWJlbChMLmNvbFgsIEwuY29sQm90dG9tICsgMTYsIGBSRUJPSUxFUiAke3NuYXAucmVib2lsZXJUZW1wQ31cdTAwQjBDYCwgJyNmYmJmMjQnLCAwLjUsIDAuNSwgJzEycHgnKTtcbiAgICB9XG5cbiAgICAvLyA2LiBTaWRlLURyYXcgUG9ydHMgJiBHbGFzcyBDb2xsZWN0aW9uIEZsYXNrcyAoUmlnaHQgU2lkZSlcbiAgICBjb25zdCBwb3J0cyA9IHNuYXAucG9ydHM7XG4gICAgY29uc3QgZmxhc2tXID0gTC5jb21wYWN0ID8gMzAgOiAzODtcbiAgICBjb25zdCBmbGFza0ggPSBMLmNvbXBhY3QgPyA0MiA6IDUyO1xuICAgIGNvbnN0IGZsYXNrWCA9IEwuZmxhc2tCYXNlWDtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcG9ydHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHBvcnQgPSBwb3J0c1tpXTtcbiAgICAgIGNvbnN0IHBvcnRZID1cbiAgICAgICAgcG9ydC5kcmF3SGVpZ2h0UmF0aW8gPj0gMC45NVxuICAgICAgICAgID8gcmVmbHV4WVxuICAgICAgICAgIDogcG9ydC5kcmF3SGVpZ2h0UmF0aW8gPD0gMC4wNVxuICAgICAgICAgICAgPyBMLnJlYm9pbGVyVG9wICsgTC5yZWJvaWxlckggKiAwLjVcbiAgICAgICAgICAgIDogUGhhc2VyLk1hdGguTGluZWFyKHRyYXlBcmVhQm90dG9tLCB0cmF5QXJlYVRvcCwgcG9ydC5kcmF3SGVpZ2h0UmF0aW8pO1xuXG4gICAgICAvLyBFdmVubHkgc3BhY2UgZmxhc2tzIHZlcnRpY2FsbHkgYWxvbmdzaWRlIHRoZSByaWdodCBvZiB0aGUgdG93ZXJcbiAgICAgIGNvbnN0IGZsYXNrU2xvdFkgPVxuICAgICAgICBwb3J0cy5sZW5ndGggPT09IDFcbiAgICAgICAgICA/IEwuY29sVG9wICsgTC5jb2xIICogMC41XG4gICAgICAgICAgOiBQaGFzZXIuTWF0aC5MaW5lYXIoTC5jb2xUb3AgKyA1NiwgTC5jb2xCb3R0b20gLSAyNiwgaSAvIChwb3J0cy5sZW5ndGggLSAxKSk7XG5cbiAgICAgIC8vIERyYXcgcGlwZSBmcm9tIHBvcnQgdG8gZmxhc2tcbiAgICAgIGNvbnN0IHN0YXJ0WCA9IHBvcnQuZHJhd0hlaWdodFJhdGlvID49IDAuOTUgPyBjb25kWCA6IGNvbFJpZ2h0O1xuICAgICAgY29uc3QgbWlkWCA9IChzdGFydFggKyBmbGFza1gpICogMC41O1xuICAgICAgZy5saW5lU3R5bGUoNSwgMHgzYTUyNmEsIDEpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHN0YXJ0WCwgcG9ydFkpO1xuICAgICAgZy5saW5lVG8obWlkWCwgcG9ydFkpO1xuICAgICAgZy5saW5lVG8obWlkWCwgZmxhc2tTbG90WSAtIGZsYXNrSCAqIDAuNDUpO1xuICAgICAgZy5saW5lVG8oZmxhc2tYLCBmbGFza1Nsb3RZIC0gZmxhc2tIICogMC40NSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gQWN0aXZlIGZsb3dpbmcgc3RyZWFtIGNvbG9yIGluc2lkZSBwaXBlXG4gICAgICBpZiAocG9ydC5mbG93UmF0ZUxwcyA+IDAuMDEpIHtcbiAgICAgICAgZy5saW5lU3R5bGUoMiwgcG9ydC5jb2xvckludCwgMC44NSk7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBHbGFzcyBjb2xsZWN0aW9uIGZsYXNrIGJvZHlcbiAgICAgIGNvbnN0IGZ4ID0gZmxhc2tYIC0gZmxhc2tXIC8gMjtcbiAgICAgIGNvbnN0IGZ5ID0gZmxhc2tTbG90WSAtIGZsYXNrSCAvIDI7XG4gICAgICBnLmZpbGxTdHlsZSgweDBiMWQzMCwgMC44Nik7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChmeCwgZnksIGZsYXNrVywgZmxhc2tILCA3KTtcblxuICAgICAgLy8gTGlxdWlkIGZpbGwgbGV2ZWwgaW5zaWRlIGZsYXNrXG4gICAgICBjb25zdCBmaWxsUmF0aW8gPSBQaGFzZXIuTWF0aC5DbGFtcChwb3J0LmNvbGxlY3RlZExpdGVycyAvIHBvcnQudGFyZ2V0Vm9sdW1lTCwgMCwgMSk7XG4gICAgICBpZiAoZmlsbFJhdGlvID4gMC4wMSkge1xuICAgICAgICBjb25zdCBsaXFIID0gKGZsYXNrSCAtIDYpICogZmlsbFJhdGlvO1xuICAgICAgICBnLmZpbGxTdHlsZShwb3J0LmNvbG9ySW50LCAwLjgyKTtcbiAgICAgICAgZy5maWxsUm91bmRlZFJlY3QoZnggKyAzLCBmeSArIGZsYXNrSCAtIDMgLSBsaXFILCBmbGFza1cgLSA2LCBsaXFILCB7XG4gICAgICAgICAgdGw6IDIsXG4gICAgICAgICAgdHI6IDIsXG4gICAgICAgICAgYmw6IDUsXG4gICAgICAgICAgYnI6IDUsXG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICAvLyBGbGFzayBnbGFzcyBvdXRsaW5lICsgc3BlY3VsYXIgaGlnaGxpZ2h0XG4gICAgICBjb25zdCBib3JkZXJDb2xvciA9IHBvcnQudGFyZ2V0TWV0ID8gMHg0YWRlODAgOiAweDdkZDNmYztcbiAgICAgIGcubGluZVN0eWxlKDIsIGJvcmRlckNvbG9yLCAwLjkpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChmeCwgZnksIGZsYXNrVywgZmxhc2tILCA3KTtcbiAgICAgIGcubGluZVN0eWxlKDEuNSwgMHhmZmZmZmYsIDAuMzUpO1xuICAgICAgZy5saW5lQmV0d2VlbihmeCArIDUsIGZ5ICsgNiwgZnggKyA1LCBmeSArIGZsYXNrSCAtIDgpO1xuXG4gICAgICAvLyBQdXJpdHkgYmFkZ2Ugb3ZlciBmbGFza1xuICAgICAgY29uc3QgcHVyaXR5U3RyID0gYCR7TWF0aC5yb3VuZChwb3J0LmF2Z1B1cml0eSl9JWA7XG4gICAgICBjb25zdCBwdXJpdHlDb2xvciA9IHBvcnQuYXZnUHVyaXR5ID49IHBvcnQudGFyZ2V0UHVyaXR5ID8gJyM0YWRlODAnIDogJyNmYmJmMjQnO1xuICAgICAgcGxhY2VMYWJlbChmbGFza1gsIGZ5IC0gMTAsIHB1cml0eVN0ciwgcHVyaXR5Q29sb3IsIDAuNSwgMC41LCAnMTJweCcpO1xuICAgICAgaWYgKCFMLmNvbXBhY3QpIHtcbiAgICAgICAgcGxhY2VMYWJlbChmbGFza1gsIGZ5ICsgZmxhc2tIICsgMTAsIHBvcnQuc2hvcnROYW1lLCAnI2Q2ZWNmZicsIDAuNSwgMC41LCAnMTFweCcpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDcuIEdsYXNzIHNwZWN1bGFyIGhpZ2hsaWdodCBvbiBmcm9udCBvZiBkaXN0aWxsYXRpb24gY29sdW1uXG4gICAgZy5saW5lU3R5bGUoMywgMHhmZmZmZmYsIDAuMTQpO1xuICAgIGcubGluZUJldHdlZW4oY29sTGVmdCArIDksIEwuY29sVG9wICsgMTQsIGNvbExlZnQgKyA5LCBMLmNvbEJvdHRvbSAtIDE0KTtcbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4MzhlOGZmLCAwLjQ1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGNvbExlZnQsIEwuY29sVG9wLCBMLmNvbFcsIEwuY29sSCwgMTIpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFydGljbGVzKF9zbmFwOiBTaW1TbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnBhcnRpY2xlR2Z4ITtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBSaXNpbmcgdmFwb3IgYnViYmxlc1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJ1YmJsZXMpIHtcbiAgICAgIGcuZmlsbFN0eWxlKGIuY29sb3IsIGIuYWxwaGEgKiAwLjQ1KTtcbiAgICAgIGcuZmlsbENpcmNsZShiLngsIGIueSwgYi5yYWRpdXMgKyAxLjIpO1xuICAgICAgZy5maWxsU3R5bGUoMHhmZmZmZmYsIGIuYWxwaGEgKiAwLjg1KTtcbiAgICAgIGcuZmlsbENpcmNsZShiLnggLSBiLnJhZGl1cyAqIDAuMjUsIGIueSAtIGIucmFkaXVzICogMC4yNSwgYi5yYWRpdXMgKiAwLjU1KTtcbiAgICB9XG5cbiAgICAvLyBGYWxsaW5nIGxpcXVpZCBkcmlwc1xuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmRyb3BzKSB7XG4gICAgICBnLmZpbGxTdHlsZShkLmNvbG9yLCBkLmFscGhhKTtcbiAgICAgIGcuZmlsbENpcmNsZShkLngsIGQueSwgZC5yYWRpdXMpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NvaWxQYXRoKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBzdGFydFg6IG51bWJlcixcbiAgICBjZW50ZXJZOiBudW1iZXIsXG4gICAgd2lkdGg6IG51bWJlcixcbiAgICBhbXA6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzZWdzID0gNjtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKHN0YXJ0WCwgY2VudGVyWSk7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPD0gc2VnczsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gc3RhcnRYICsgKHdpZHRoICogaSkgLyBzZWdzO1xuICAgICAgY29uc3QgeSA9IGkgPT09IHNlZ3MgPyBjZW50ZXJZIDogY2VudGVyWSArIChpICUgMiA9PT0gMSA/IC1hbXAgOiBhbXApO1xuICAgICAgZy5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGcuc3Ryb2tlUGF0aCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzYW1wbGVQb2x5bGluZShwdHM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4sIHQ6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgbGV0IHRvdGFsID0gMDtcbiAgICBjb25zdCBzZWdMZW5zOiBudW1iZXJbXSA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHRzLmxlbmd0aCAtIDE7IGkrKykge1xuICAgICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChwdHNbaSArIDFdLnggLSBwdHNbaV0ueCwgcHRzW2kgKyAxXS55IC0gcHRzW2ldLnkpO1xuICAgICAgc2VnTGVucy5wdXNoKGxlbik7XG4gICAgICB0b3RhbCArPSBsZW47XG4gICAgfVxuICAgIGxldCBkaXN0ID0gdCAqIHRvdGFsO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2VnTGVucy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGRpc3QgPD0gc2VnTGVuc1tpXSB8fCBpID09PSBzZWdMZW5zLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgY29uc3QgbG9jYWxUID0gc2VnTGVuc1tpXSA+IDAgPyBkaXN0IC8gc2VnTGVuc1tpXSA6IDA7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgeDogUGhhc2VyLk1hdGguTGluZWFyKHB0c1tpXS54LCBwdHNbaSArIDFdLngsIGxvY2FsVCksXG4gICAgICAgICAgeTogUGhhc2VyLk1hdGguTGluZWFyKHB0c1tpXS55LCBwdHNbaSArIDFdLnksIGxvY2FsVCksXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgICBkaXN0IC09IHNlZ0xlbnNbaV07XG4gICAgfVxuICAgIHJldHVybiBwdHNbMF07XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBHbG9zc2FyeVRlcm0gfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9URVJNUzogR2xvc3NhcnlUZXJtW10gPSBbXG4gIHtcbiAgICBpZDogJ2JvaWxpbmdfcG9pbnQnLFxuICAgIHRpdGxlOiAnQm9pbGluZyBQb2ludCAoXHUwMEIwQyknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnVGhlIHRlbXBlcmF0dXJlIHdoZXJlIGEgbGlxdWlkIHR1cm5zIGludG8gdmFwb3IgYnViYmxlcy4gTGlnaHRlciBtb2xlY3VsZXMgaGF2ZSBsb3dlciBib2lsaW5nIHBvaW50cywgc28gdGhleSBldmFwb3JhdGUgZmlyc3QgYW5kIGNsaW1iIHRvd2FyZCB0aGUgdG9wIG9mIHRoZSB0b3dlci4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnVGhpbmsgb2YgYSByYWNlOiBsaWdodCB2YXBvcnMgc3ByaW50IHRvIHRoZSB0b3AgZmxvb3Igd2hpbGUgaGVhdmllciBsaXF1aWRzIHN0YXkgb24gdGhlIGxvd2VyIGZsb29ycy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyZWJvaWxlcl9oZWF0JyxcbiAgICB0aXRsZTogJ1JlYm9pbGVyIEhlYXQgKCUpJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1RoZSBoZWF0ZXIgYXQgdGhlIGJvdHRvbSBvZiB0aGUgdG93ZXIgdGhhdCBib2lscyB0aGUgbWl4ZWQgbGlxdWlkIGludG8gcmlzaW5nIHZhcG9yLiBUb28gbGl0dGxlIGhlYXQgc3RhbGxzIHNlcGFyYXRpb247IHRvbyBtdWNoIGhlYXQgY2F1c2VzIGEgVmFwb3IgRmxvb2QuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0xpa2UgdHVybmluZyB1cCB0aGUgc3RvdmUgdW5kZXIgYSBwb3Qgb2Ygc291cFx1MjAxNGVub3VnaCBoZWF0IGNyZWF0ZXMgYSBzdGVhZHkgc2ltbWVyLCB3aGlsZSBtYXggaGVhdCBtYWtlcyBpdCBib2lsIG92ZXIhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndHJheXMnLFxuICAgIHRpdGxlOiAnU2VwYXJhdGlvbiBUcmF5cyAoNFx1MjAxMzEyKScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdTdGFja2VkIHBlcmZvcmF0ZWQgcGxhdGVzIGluc2lkZSB0aGUgdG93ZXIgd2hlcmUgcmlzaW5nIGhvdCB2YXBvciBidWJibGVzIHRocm91Z2ggY29vbGVyIGxpcXVpZC4gRWFjaCB0cmF5IGdpdmVzIG1vbGVjdWxlcyBhbm90aGVyIGNoYW5jZSB0byBzZXBhcmF0ZSBieSBib2lsaW5nIHBvaW50LicsXG4gICAgYW5hbG9neTpcbiAgICAgICdNb3JlIHRyYXlzIGFjdCBsaWtlIGV4dHJhIHNvcnRpbmcgZmlsdGVyc1x1MjAxNGdyZWF0IGZvciBzZXBhcmF0aW5nIGxpcXVpZHMgd2l0aCBjbG9zZSBib2lsaW5nIHBvaW50cywgdGhvdWdoIHRoZXkgbmFycm93IHlvdXIgZmxvb2QgbWFyZ2luIHNsaWdodGx5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JlZmx1eF9yYXRpbycsXG4gICAgdGl0bGU6ICdUb3AgUmVmbHV4IFJhdGlvIChSIDogMSknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnSG93IG11Y2ggY29uZGVuc2VkIGxpcXVpZCBmcm9tIHRoZSB0b3AgY29uZGVuc2VyIGlzIHNlbnQgYmFjayBkb3duIHRoZSB0b3dlciBjb21wYXJlZCB0byBob3cgbXVjaCBpcyBjb2xsZWN0ZWQgYXMgcHJvZHVjdC4gSGlnaGVyIHJlZmx1eCBib29zdHMgcHVyaXR5IGJ1dCBzbG93cyBkb3duIGNvbGxlY3Rpb24gYW5kIHVzZXMgbW9yZSBlbmVyZ3kgcGVyIGxpdGVyLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdMaWtlIHJpbnNpbmcgZGlzaGVzIGEgc2Vjb25kIHRpbWU6IHNlbmRpbmcgc29tZSBjbGVhbiBsaXF1aWQgYmFjayBkb3duIHdhc2hlcyBhd2F5IHN0cmF5IGhlYXZ5IG1vbGVjdWxlcywgbWFraW5nIHRoZSB0b3AgcHJvZHVjdCBleHRyYSBwdXJlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3ZhcG9yX2Zsb29kJyxcbiAgICB0aXRsZTogJ1ZhcG9yIEZsb29kJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgaHlkcmF1bGljIGJhY2t1cCB0aGF0IGhhcHBlbnMgd2hlbiByZWJvaWxlciBoZWF0IGlzIHRvbyBoaWdoLiBVcHdhcmQgdmFwb3IgcnVzaGVzIHNvIGZhc3QgdGhyb3VnaCB0aGUgdHJheSBob2xlcyB0aGF0IGNvbmRlbnNlZCBsaXF1aWQgY2Fubm90IGRyYWluIGRvd253YXJkLCBjYXVzaW5nIGZvYW0gYW5kIHJ1aW5lZCBwdXJpdHkuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0ltYWdpbmUgdHJ5aW5nIHRvIHdhbGsgZG93biBhIG5hcnJvdyBzdGFpcmNhc2Ugd2hpbGUgYSBodWdlIGNyb3dkIHNwcmludHMgdXB3YXJkXHUyMDE0ZXZlcnl0aGluZyBqYW1zIHVwIHVudGlsIHlvdSBzbG93IHRoZSBydXNoIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NpZGVfZHJhdycsXG4gICAgdGl0bGU6ICdTaWRlLURyYXcgUG9ydHMnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnT3V0bGV0cyBidWlsdCBpbnRvIG1pZGRsZSB0cmF5cyBvZiB0aGUgdG93ZXIuIEJlY2F1c2UgdGhlIHRvd2VyIGlzIGhvdHRlciBhdCB0aGUgYm90dG9tIGFuZCBjb29sZXIgYXQgdGhlIHRvcCwgbWVkaXVtLWJvaWxpbmcgbGlxdWlkcyBuYXR1cmFsbHkgcG9vbCBvbiBtaWRkbGUgdHJheXMgd2hlcmUgdGhleSBjYW4gYmUgZHJhd24gb2ZmLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdMaWtlIGVsZXZhdG9yIHN0b3BzIG9uIGRpZmZlcmVudCBmbG9vcnNcdTIwMTRlYWNoIGNoZW1pY2FsIGV4aXRzIGF0IHRoZSBleGFjdCBmbG9vciBtYXRjaGluZyBpdHMgYm9pbGluZyB0ZW1wZXJhdHVyZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwdXJpdHknLFxuICAgIHRpdGxlOiAnRnJhY3Rpb24gUHVyaXR5ICglKScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUaGUgcGVyY2VudGFnZSBvZiB0aGUgZGVzaXJlZCBjaGVtaWNhbCBpbnNpZGUgYSBjb2xsZWN0aW9uIGZsYXNrLiBJZiBjb250YW1pbmF0ZWQgbGlxdWlkIGVudGVycyBhIGZsYXNrIGVhcmx5LCBjbGljayBcIkZsdXNoIEZsYXNrc1wiIGFmdGVyIHR1bmluZyB0aGUgdG93ZXIgdG8gY29sbGVjdCBhIGNsZWFuIGJhdGNoLicsXG4gICAgYW5hbG9neTpcbiAgICAgICc5MiUgcHVyaXR5IG1lYW5zIDkyIG91dCBvZiBldmVyeSAxMDAgZHJvcHMgaW4gdGhlIGZsYXNrIGFyZSB0aGUgZXhhY3QgaW5ncmVkaWVudCB5b3Ugd2FudGVkLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NydWRlX3JlZmluaW5nJyxcbiAgICB0aXRsZTogJ011bHRpLUN1dCBGcmFjdGlvbmFsIFJlZmluaW5nJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1JlYWwgcmVmaW5lcmllcyBzZXBhcmF0ZSBjb21wbGV4IG1peHR1cmVzIGludG8gNCBvciBtb3JlIGN1dHMgYXQgb25jZSB1c2luZyAxMFx1MjAxMzEyKyB0aGVvcmV0aWNhbCB0cmF5cywgY2FyZWZ1bCBoZWF0IHJpZ2h0IGJlbG93IHRoZSBmbG9vZCBsaW1pdCwgYW5kIGhpZ2ggcmVmbHV4IHRvIGtlZXAgbmVpZ2hib3JpbmcgZnVlbHMgZnJvbSBtaXhpbmcuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ09uZSB0YWxsIHRvd2VyIGFjdHMgbGlrZSBhIHdob2xlIGZhY3RvcnkgaW4gYSBzaW5nbGUgY29sdW1uXHUyMDE0c29ydGluZyBsaWdodCBuYXBodGhhLCBqZXQgZnVlbCwgZGllc2VsLCBhbmQgaGVhdnkgb2lsIHNpbXVsdGFuZW91c2x5IScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2VuZXJneScsXG4gICAgdGl0bGU6ICdFbmVyZ3kgRWZmaWNpZW5jeSAoa1doKScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUb3RhbCBlbGVjdHJpY2FsIGVuZXJneSBzcGVudCBieSB0aGUgcmVib2lsZXIgdG8gZmluaXNoIHRoZSBiYXRjaC4gSGlnaGVyIGhlYXQgYW5kIG92ZXJseSBoaWdoIHJlZmx1eCBidXJuIG1vcmUga1doLiBGaW5kIHRoZSBzd2VldCBzcG90IHRoYXQgaGl0cyB0YXJnZXQgcHVyaXR5IHdpdGggdGhlIGxlYXN0IGVuZXJneSBmb3IgMyBTdGFycyEnLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnSnVzdCBsaWtlIGRyaXZpbmcgYXQgYSBzdGVhZHkgaGlnaHdheSBzcGVlZCBzYXZlcyBnYXMgY29tcGFyZWQgdG8gZmxvb3JpbmcgdGhlIHBlZGFsIGFuZCBicmFraW5nLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0R2xvc3NhcnlUZXJtKGlkOiBzdHJpbmcpOiBHbG9zc2FyeVRlcm0ge1xuICByZXR1cm4gR0xPU1NBUllfVEVSTVMuZmluZCgodCkgPT4gdC5pZCA9PT0gaWQpID8/IEdMT1NTQVJZX1RFUk1TWzBdO1xufVxuIiwgImltcG9ydCB7IEdMT1NTQVJZX1RFUk1TLCBnZXRHbG9zc2FyeVRlcm0gfSBmcm9tICcuLi9kYXRhL2dsb3NzYXJ5JztcbmltcG9ydCB7IE1JU1NJT05TIH0gZnJvbSAnLi4vZGF0YS9taXNzaW9ucyc7XG5pbXBvcnQgeyBNaXNzaW9uRGVmLCBTYXZlRGF0YSwgU2ltUGFyYW1zLCBTaW1TbmFwc2hvdCB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFR1dG9yaWFsU3RlcCB7XG4gIHRleHQ6IHN0cmluZztcbiAgZXhwcjogMCB8IDEgfCAyIHwgMztcbiAgY2hlY2tEb25lPzogKHBhcmFtczogU2ltUGFyYW1zLCBzbmFwOiBTaW1TbmFwc2hvdCkgPT4gYm9vbGVhbjtcbn1cblxuY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgdGV4dDogJ1dlbGNvbWUgdG8gdGhlIHBpbG90IGxhYiEgQmlvLUV0aGFub2wgYm9pbHMgYXQgNzhcdTAwQjBDIGFuZCBXYXRlciBhdCAxMDBcdTAwQjBDLiBDbGljayBOZXh0IG9yIHR1cm4gdXAgUmVib2lsZXIgSGVhdCB0byBzdGFydCB2YXBvciByaXNpbmchJyxcbiAgICBleHByOiAwLFxuICAgIGNoZWNrRG9uZTogKHApID0+IHAucmVib2lsZXJIZWF0ID49IDQ1LFxuICB9LFxuICB7XG4gICAgdGV4dDogJ1N0ZXAgMjogU2xpZGUgUmVib2lsZXIgSGVhdCB0byA1MFx1MjAxMzY1JSBzbyB2YXBvciBjbGltYnMgc3RlYWRpbHkgdGhyb3VnaCB0aGUgdHJheXMuIFN0YXkgYmVsb3cgdGhlIHJlZCBGbG9vZCBsaW5lIScsXG4gICAgZXhwcjogMSxcbiAgICBjaGVja0RvbmU6IChwKSA9PiBwLnJlYm9pbGVySGVhdCA+PSA0OCAmJiBwLnJlYm9pbGVySGVhdCA8PSA3OCxcbiAgfSxcbiAge1xuICAgIHRleHQ6ICdTdGVwIDM6IFRyeSB0YXBwaW5nIFwiK1wiIG9uIFNlcGFyYXRpb24gVHJheXMgKDYrIHRyYXlzKS4gRWFjaCB0cmF5IGFjdHMgbGlrZSBhIG1pbmktc3RpbGwgdGhhdCBzaGFycGVucyBzZXBhcmF0aW9uIScsXG4gICAgZXhwcjogMSxcbiAgICBjaGVja0RvbmU6IChwKSA9PiBwLnRyYXlDb3VudCA+PSA2LFxuICB9LFxuICB7XG4gICAgdGV4dDogJ1N0ZXAgNDogUmFpc2UgVG9wIFJlZmx1eCBSYXRpbyB0byB+Mi4yIDogMSBvciBoaWdoZXIuIFJldHVybmluZyBjb29sIGxpcXVpZCBkb3duIHRoZSB0b3dlciB3YXNoZXMgYXdheSBoZWF2eSB3YXRlciBmb3IgOTAlKyBwdXJpdHkhJyxcbiAgICBleHByOiAxLFxuICAgIGNoZWNrRG9uZTogKHApID0+IHAucmVmbHV4UmF0aW8gPj0gMi4yLFxuICB9LFxuICB7XG4gICAgdGV4dDogJ0F3ZXNvbWUgdHVuaW5nISBXYXRjaCBib3RoIGZsYXNrcyByZWFjaCA5MCUrIHB1cml0eSBhbmQgMTAgTC4gSWYgZWFybHkgbGlxdWlkIGxvd2VyZWQgeW91ciBwdXJpdHksIHRhcCBcIkZsdXNoIEZsYXNrc1wiIHRvIGNvbGxlY3QgYSBmcmVzaCBwdXJlIGJhdGNoIScsXG4gICAgZXhwcjogMyxcbiAgfSxcbl07XG5cbmV4cG9ydCBpbnRlcmZhY2UgSHVkQ2FsbGJhY2tzIHtcbiAgb25TdGFydEdhbWU6ICgpID0+IHZvaWQ7XG4gIG9uUGFyYW1zQ2hhbmdlOiAocGFydGlhbDogUGFydGlhbDxTaW1QYXJhbXM+LCBzb3VyY2U6ICdoZWF0JyB8ICd0cmF5JyB8ICdyZWZsdXgnKSA9PiB2b2lkO1xuICBvbkZsdXNoRmxhc2tzOiAoKSA9PiB2b2lkO1xuICBvblJlc2V0QmF0Y2g6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlUGF1c2U6ICgpID0+IGJvb2xlYW47XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYm9vbGVhbjtcbiAgb25TZWxlY3RNaXNzaW9uOiAobWlzc2lvbklkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uQ29uY2VwdFNob3duOiAoY29uY2VwdElkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uVHV0b3JpYWxDb21wbGV0ZTogKCkgPT4gdm9pZDtcbiAgb25VaUNsaWNrOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgY2I6IEh1ZENhbGxiYWNrcztcbiAgcHJpdmF0ZSBzYXZlRGF0YTogU2F2ZURhdGE7XG5cbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blN0YXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRSb290OiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIG1pc3Npb25UaXRsZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtaXNzaW9uU3ViRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZXJneUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmVyZ3lUYXJnZXRFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdHVzRWw6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgc2xpZGVySGVhdDogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxIZWF0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxSZWJvaWxlclRlbXA6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbEZsb29kTGltaXQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGhlYXRGbG9vZE1hcmtlcjogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBidG5UcmF5TWludXM6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blRyYXlQbHVzOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxUcmF5czogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzbGlkZXJSZWZsdXg6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsUmVmbHV4OiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGJ0blBhdXNlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGZsb29kQmFubmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmbG9vZEJhbm5lclRleHQ6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcG9ydENhcmRzQ29udGFpbmVyOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIG1lbnRvckJhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWVudG9yQmFyQXZhdGFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXBUYWc6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1lbnRvckJhclRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blR1dG9yaWFsTmV4dDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjb25jZXB0TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdEJvZHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRBbmFsb2d5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0QXZhdGFyOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGdsb3NzYXJ5TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdsb3NzYXJ5TGlzdDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBtaXNzaW9uc01vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtaXNzaW9uQ2FyZExpc3Q6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgc3VtbWFyeU1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5VGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlTdGFyczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeU1lc3NhZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlTdGF0czogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVRha2Vhd2F5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdW1tYXJ5TmV4dDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbEFjdGl2ZSA9IHRydWU7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwSWR4ID0gMDtcbiAgcHJpdmF0ZSBsYXN0TWlzc2lvbklkID0gJyc7XG4gIHByaXZhdGUgY3VycmVudFBvcnRDb3VudCA9IDA7XG4gIHByaXZhdGUgc3VtbWFyeVNob3duRm9yQmF0Y2ggPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IEh1ZENhbGxiYWNrcywgc2F2ZURhdGE6IFNhdmVEYXRhKSB7XG4gICAgdGhpcy5jYiA9IGNhbGxiYWNrcztcbiAgICB0aGlzLnNhdmVEYXRhID0gc2F2ZURhdGE7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMuYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LWdhbWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmh1ZFJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJvb3QnKSE7XG5cbiAgICB0aGlzLm1pc3Npb25UaXRsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1taXNzaW9uLXRpdGxlJykhO1xuICAgIHRoaXMubWlzc2lvblN1YkVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1taXNzaW9uLXN1YicpITtcbiAgICB0aGlzLmVuZXJneUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1lbmVyZ3knKSE7XG4gICAgdGhpcy5lbmVyZ3lUYXJnZXRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZW5lcmd5LXRhcmdldCcpITtcbiAgICB0aGlzLnN0YXR1c0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jb2x1bW4tc3RhdHVzJykhO1xuXG4gICAgdGhpcy5zbGlkZXJIZWF0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1oZWF0JykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnZhbEhlYXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWhlYXQnKSE7XG4gICAgdGhpcy52YWxSZWJvaWxlclRlbXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXJlYm9pbGVyLXRlbXAnKSE7XG4gICAgdGhpcy52YWxGbG9vZExpbWl0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1mbG9vZC1saW1pdCcpITtcbiAgICB0aGlzLmhlYXRGbG9vZE1hcmtlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoZWF0LWZsb29kLW1hcmtlcicpITtcblxuICAgIHRoaXMuYnRuVHJheU1pbnVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10cmF5LW1pbnVzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5UcmF5UGx1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHJheS1wbHVzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy52YWxUcmF5cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtdHJheXMnKSE7XG5cbiAgICB0aGlzLnNsaWRlclJlZmx1eCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItcmVmbHV4JykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnZhbFJlZmx1eCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtcmVmbHV4JykhO1xuXG4gICAgdGhpcy5idG5QYXVzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGF1c2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuZmxvb2RCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmxvb2QtYmFubmVyJykhO1xuICAgIHRoaXMuZmxvb2RCYW5uZXJUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Zsb29kLWJhbm5lci10ZXh0JykhO1xuXG4gICAgdGhpcy5wb3J0Q2FyZHNDb250YWluZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9ydC1jYXJkcy1jb250YWluZXInKSE7XG5cbiAgICB0aGlzLm1lbnRvckJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZW50b3ItYmFyJykhO1xuICAgIHRoaXMubWVudG9yQmFyQXZhdGFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci1iYXItYXZhdGFyJykhO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwVGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLXN0ZXAtdGFnJykhO1xuICAgIHRoaXMubWVudG9yQmFyVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZW50b3ItYmFyLXRleHQnKSE7XG4gICAgdGhpcy5idG5UdXRvcmlhbE5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dG9yaWFsLW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuY29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSE7XG4gICAgdGhpcy5jb25jZXB0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpITtcbiAgICB0aGlzLmNvbmNlcHRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYm9keScpITtcbiAgICB0aGlzLmNvbmNlcHRBbmFsb2d5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYW5hbG9neScpITtcbiAgICB0aGlzLmNvbmNlcHRBdmF0YXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1hdmF0YXInKSE7XG5cbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbW9kYWwnKSE7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbGlzdCcpITtcblxuICAgIHRoaXMubWlzc2lvbnNNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaXNzaW9ucy1tb2RhbCcpITtcbiAgICB0aGlzLm1pc3Npb25DYXJkTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaXNzaW9uLWNhcmQtbGlzdCcpITtcblxuICAgIHRoaXMuc3VtbWFyeU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktbW9kYWwnKSE7XG4gICAgdGhpcy5zdW1tYXJ5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS10aXRsZScpITtcbiAgICB0aGlzLnN1bW1hcnlTdGFycyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXN0YXJzJykhO1xuICAgIHRoaXMuc3VtbWFyeU1lc3NhZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1tZXNzYWdlJykhO1xuICAgIHRoaXMuc3VtbWFyeVN0YXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktc3RhdHMnKSE7XG4gICAgdGhpcy5zdW1tYXJ5VGFrZWF3YXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS10YWtlYXdheScpITtcbiAgICB0aGlzLmJ0blN1bW1hcnlOZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdW1tYXJ5LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICB9XG5cbiAgcHVibGljIHNldFNjZW5lUmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnU3RhcnQgTGFiJztcbiAgfVxuXG4gIHB1YmxpYyBzaG93R2FtZXBsYXkobWlzc2lvbjogTWlzc2lvbkRlZiwgcGFyYW1zOiBTaW1QYXJhbXMsIGlzTXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFJvb3Quc3R5bGUuZGlzcGxheSA9ICdmbGV4JztcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBpc011dGVkID8gJ011dGVkJyA6ICdTRlggT24nO1xuICAgIHRoaXMuc3luY01pc3Npb25IZWFkZXIobWlzc2lvbiwgcGFyYW1zKTtcbiAgICBpZiAobWlzc2lvbi5pZCA9PT0gJ2Jpb19ldGhhbm9sJyAmJiAhdGhpcy5zYXZlRGF0YS50dXRvcmlhbENvbXBsZXRlZCkge1xuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IHRydWU7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcElkeCA9IDA7XG4gICAgICB0aGlzLnJlbmRlclR1dG9yaWFsU3RlcCgpO1xuICAgICAgdGhpcy5tZW50b3JCYXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuc2hvd01lbnRvclRpcChtaXNzaW9uLnJlYWxXb3JsZENvbnRleHQsIDAsIG1pc3Npb24uc2hvcnRUaXRsZSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN5bmNNaXNzaW9uSGVhZGVyKG1pc3Npb246IE1pc3Npb25EZWYsIHBhcmFtczogU2ltUGFyYW1zKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0TWlzc2lvbklkID0gbWlzc2lvbi5pZDtcbiAgICB0aGlzLnN1bW1hcnlTaG93bkZvckJhdGNoID0gZmFsc2U7XG4gICAgdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLm1pc3Npb25UaXRsZUVsLnRleHRDb250ZW50ID0gbWlzc2lvbi50aXRsZTtcbiAgICB0aGlzLm1pc3Npb25TdWJFbC50ZXh0Q29udGVudCA9IGAke21pc3Npb24uY29tcG9uZW50cy5sZW5ndGh9IEZyYWN0aW9uc2A7XG4gICAgdGhpcy5lbmVyZ3lUYXJnZXRFbC50ZXh0Q29udGVudCA9IGAzXHUyNjA1IFx1MjI2NCAke21pc3Npb24udGhyZWVTdGFyS3dofSBrV2hgO1xuXG4gICAgdGhpcy5zeW5jQ29udHJvbElucHV0cyhwYXJhbXMpO1xuICAgIHRoaXMucmVidWlsZFBvcnRDYXJkcyhtaXNzaW9uKTtcblxuICAgIGlmIChtaXNzaW9uLmludHJvQ29uY2VwdElkICYmICF0aGlzLnNhdmVEYXRhLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhtaXNzaW9uLmludHJvQ29uY2VwdElkKSkge1xuICAgICAgdGhpcy5vcGVuQ29uY2VwdE1vZGFsKG1pc3Npb24uaW50cm9Db25jZXB0SWQsIDEpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzeW5jQ29udHJvbElucHV0cyhwYXJhbXM6IFNpbVBhcmFtcyk6IHZvaWQge1xuICAgIHRoaXMuc2xpZGVySGVhdC52YWx1ZSA9IFN0cmluZyhwYXJhbXMucmVib2lsZXJIZWF0KTtcbiAgICB0aGlzLnZhbEhlYXQudGV4dENvbnRlbnQgPSBgJHtwYXJhbXMucmVib2lsZXJIZWF0fSVgO1xuXG4gICAgdGhpcy52YWxUcmF5cy50ZXh0Q29udGVudCA9IGAke3BhcmFtcy50cmF5Q291bnR9IFRyYXlzYDtcbiAgICB0aGlzLmJ0blRyYXlNaW51cy5kaXNhYmxlZCA9IHBhcmFtcy50cmF5Q291bnQgPD0gNDtcbiAgICB0aGlzLmJ0blRyYXlQbHVzLmRpc2FibGVkID0gcGFyYW1zLnRyYXlDb3VudCA+PSAxMjtcblxuICAgIHRoaXMuc2xpZGVyUmVmbHV4LnZhbHVlID0gcGFyYW1zLnJlZmx1eFJhdGlvLnRvRml4ZWQoMSk7XG4gICAgdGhpcy52YWxSZWZsdXgudGV4dENvbnRlbnQgPSBgJHtwYXJhbXMucmVmbHV4UmF0aW8udG9GaXhlZCgxKX0gOiAxYDtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVGcm9tU25hcHNob3QobWlzc2lvbjogTWlzc2lvbkRlZiwgcGFyYW1zOiBTaW1QYXJhbXMsIHNuYXA6IFNpbVNuYXBzaG90KTogdm9pZCB7XG4gICAgaWYgKG1pc3Npb24uaWQgIT09IHRoaXMubGFzdE1pc3Npb25JZCB8fCBzbmFwLnBvcnRzLmxlbmd0aCAhPT0gdGhpcy5jdXJyZW50UG9ydENvdW50KSB7XG4gICAgICB0aGlzLnN5bmNNaXNzaW9uSGVhZGVyKG1pc3Npb24sIHBhcmFtcyk7XG4gICAgfVxuXG4gICAgLy8gRW5lcmd5ICYgVGhlcm1hbCByZWFkb3V0c1xuICAgIHRoaXMuZW5lcmd5RWwudGV4dENvbnRlbnQgPSBgJHtzbmFwLmVuZXJneUt3aC50b0ZpeGVkKDEpfSBrV2hgO1xuICAgIHRoaXMuZW5lcmd5RWwuc3R5bGUuY29sb3IgPVxuICAgICAgc25hcC5lbmVyZ3lLd2ggPD0gbWlzc2lvbi50aHJlZVN0YXJLd2hcbiAgICAgICAgPyAnIzRhZGU4MCdcbiAgICAgICAgOiBzbmFwLmVuZXJneUt3aCA8PSBtaXNzaW9uLnR3b1N0YXJLd2hcbiAgICAgICAgICA/ICcjZmJiZjI0J1xuICAgICAgICAgIDogJyNmODcxNzEnO1xuXG4gICAgdGhpcy52YWxSZWJvaWxlclRlbXAudGV4dENvbnRlbnQgPSBgUmVib2lsZXI6ICR7c25hcC5yZWJvaWxlclRlbXBDfVx1MDBCMENgO1xuICAgIHRoaXMudmFsRmxvb2RMaW1pdC50ZXh0Q29udGVudCA9IGBGbG9vZCA+ICR7c25hcC5mbG9vZFRocmVzaG9sZH0lYDtcbiAgICB0aGlzLmhlYXRGbG9vZE1hcmtlci5zdHlsZS5sZWZ0ID0gYCR7c25hcC5mbG9vZFRocmVzaG9sZH0lYDtcblxuICAgIC8vIENvbHVtbiBzdGF0dXMgYmFkZ2UgJiBWYXBvciBGbG9vZCBiYW5uZXJcbiAgICBpZiAoc25hcC5pc0Zsb29kaW5nKSB7XG4gICAgICB0aGlzLnN0YXR1c0VsLnRleHRDb250ZW50ID0gJ0ZMT09ESU5HJztcbiAgICAgIHRoaXMuc3RhdHVzRWwuc3R5bGUuY29sb3IgPSAnI2Y4NzE3MSc7XG4gICAgICB0aGlzLmZsb29kQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5mbG9vZEJhbm5lclRleHQudGV4dENvbnRlbnQgPSBgRXhjZXNzIHJlYm9pbGVyIGhlYXQgaXMgcHVzaGluZyB2YXBvciB1cCBzbyBmYXN0IHRoYXQgbGlxdWlkIGJhY2tzIHVwIG9uIHRoZSB0cmF5cyEgRGlhbCBSZWJvaWxlciBIZWF0IGJlbG93ICR7c25hcC5mbG9vZFRocmVzaG9sZH0lIHRvIHJlY292ZXIuYDtcbiAgICB9IGVsc2UgaWYgKHNuYXAuaXNVbmRlcmhlYXRlZCkge1xuICAgICAgdGhpcy5zdGF0dXNFbC50ZXh0Q29udGVudCA9ICdMT1cgSEVBVCc7XG4gICAgICB0aGlzLnN0YXR1c0VsLnN0eWxlLmNvbG9yID0gJyNmYmJmMjQnO1xuICAgICAgdGhpcy5mbG9vZEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9IGVsc2UgaWYgKHNuYXAuYmF0Y2hDb21wbGV0ZSkge1xuICAgICAgdGhpcy5zdGF0dXNFbC50ZXh0Q29udGVudCA9ICdDT01QTEVURSc7XG4gICAgICB0aGlzLnN0YXR1c0VsLnN0eWxlLmNvbG9yID0gJyMzOGU4ZmYnO1xuICAgICAgdGhpcy5mbG9vZEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0dXNFbC50ZXh0Q29udGVudCA9ICdTVEVBRFknO1xuICAgICAgdGhpcy5zdGF0dXNFbC5zdHlsZS5jb2xvciA9ICcjNGFkZTgwJztcbiAgICAgIHRoaXMuZmxvb2RCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIG91dHB1dCBwb3J0IGNhcmRzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzbmFwLnBvcnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gc25hcC5wb3J0c1tpXTtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgcG9ydC1jYXJkLSR7aX1gKTtcbiAgICAgIGlmICghY2FyZCkgY29udGludWU7XG4gICAgICBjYXJkLmNsYXNzTGlzdC50b2dnbGUoJ21ldCcsIHAudGFyZ2V0TWV0KTtcblxuICAgICAgY29uc3QgcHVyaXR5RWwgPSBjYXJkLnF1ZXJ5U2VsZWN0b3IoJy5qcy1wdXJpdHknKSBhcyBIVE1MRWxlbWVudCB8IG51bGw7XG4gICAgICBjb25zdCB2b2xFbCA9IGNhcmQucXVlcnlTZWxlY3RvcignLmpzLXZvbCcpIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICAgIGNvbnN0IGJhckVsID0gY2FyZC5xdWVyeVNlbGVjdG9yKCcuanMtYmFyJykgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuXG4gICAgICBpZiAocHVyaXR5RWwpIHtcbiAgICAgICAgcHVyaXR5RWwudGV4dENvbnRlbnQgPSBgJHtwLmF2Z1B1cml0eS50b0ZpeGVkKDEpfSUgLyAke3AudGFyZ2V0UHVyaXR5fSVgO1xuICAgICAgICBwdXJpdHlFbC5jbGFzc05hbWUgPVxuICAgICAgICAgICdqcy1wdXJpdHkgJyArXG4gICAgICAgICAgKHAuYXZnUHVyaXR5ID49IHAudGFyZ2V0UHVyaXR5XG4gICAgICAgICAgICA/ICdwdXJpdHktZ29vZCdcbiAgICAgICAgICAgIDogcC5hdmdQdXJpdHkgPj0gcC50YXJnZXRQdXJpdHkgLSA4XG4gICAgICAgICAgICAgID8gJ3B1cml0eS13YXJuJ1xuICAgICAgICAgICAgICA6ICdwdXJpdHktYmFkJyk7XG4gICAgICB9XG4gICAgICBpZiAodm9sRWwpIHtcbiAgICAgICAgdm9sRWwudGV4dENvbnRlbnQgPSBgJHtwLmNvbGxlY3RlZExpdGVycy50b0ZpeGVkKDEpfSAvICR7cC50YXJnZXRWb2x1bWVMfSBMYDtcbiAgICAgIH1cbiAgICAgIGlmIChiYXJFbCkge1xuICAgICAgICBjb25zdCBwY3QgPSBNYXRoLm1pbigxMDAsIChwLmNvbGxlY3RlZExpdGVycyAvIHAudGFyZ2V0Vm9sdW1lTCkgKiAxMDApO1xuICAgICAgICBiYXJFbC5zdHlsZS53aWR0aCA9IGAke3BjdC50b0ZpeGVkKDEpfSVgO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgaW50ZXJhY3RpdmUgdHV0b3JpYWwgc3RlcHMgYXV0b21hdGljYWxseSB3aGVuIHBsYXllciBwZXJmb3JtcyBhY3Rpb25cbiAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSAmJiBtaXNzaW9uLmlkID09PSAnYmlvX2V0aGFub2wnKSB7XG4gICAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBJZHhdO1xuICAgICAgaWYgKHN0ZXA/LmNoZWNrRG9uZSAmJiBzdGVwLmNoZWNrRG9uZShwYXJhbXMsIHNuYXApKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwSWR4ID0gTWF0aC5taW4oVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSwgdGhpcy50dXRvcmlhbFN0ZXBJZHggKyAxKTtcbiAgICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbFN0ZXAoKTtcbiAgICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwSWR4ID09PSBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxKSB7XG4gICAgICAgICAgdGhpcy5jYi5vblR1dG9yaWFsQ29tcGxldGUoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEhlbHBmdWwgaGludCBpZiBmbGFza3MgYXJlIGZ1bGwgYnV0IHB1cml0eSBmZWxsIHNob3J0XG4gICAgaWYgKHNuYXAuYmF0Y2hOZWVkc0ZsdXNoICYmICFzbmFwLmlzRmxvb2RpbmcpIHtcbiAgICAgIHRoaXMuc2hvd01lbnRvclRpcChcbiAgICAgICAgJ1lvdXIgZmxhc2tzIGZpbGxlZCB1cCBiZWZvcmUgcmVhY2hpbmcgdGFyZ2V0IHB1cml0eSEgVHVuZSBUcmF5cyBvciBSZWZsdXggc2xpZ2h0bHkgaGlnaGVyLCB0aGVuIHRhcCBcIkZsdXNoIEZsYXNrc1wiIHRvIGNvbGxlY3QgYSBjbGVhbiBiYXRjaC4nLFxuICAgICAgICAyLFxuICAgICAgICAnVGlwJ1xuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBCYXRjaCBDb21wbGV0ZSBtb2RhbFxuICAgIGlmIChzbmFwLmJhdGNoQ29tcGxldGUgJiYgIXRoaXMuc3VtbWFyeVNob3duRm9yQmF0Y2gpIHtcbiAgICAgIHRoaXMuc3VtbWFyeVNob3duRm9yQmF0Y2ggPSB0cnVlO1xuICAgICAgdGhpcy5vcGVuU3VtbWFyeU1vZGFsKG1pc3Npb24sIHNuYXApO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBvcGVuQ29uY2VwdE1vZGFsKHRlcm1JZDogc3RyaW5nLCBleHByOiAwIHwgMSB8IDIgfCAzID0gMSk6IHZvaWQge1xuICAgIGNvbnN0IHRlcm0gPSBnZXRHbG9zc2FyeVRlcm0odGVybUlkKTtcbiAgICB0aGlzLmNvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IHRlcm0udGl0bGU7XG4gICAgdGhpcy5jb25jZXB0Qm9keS50ZXh0Q29udGVudCA9IHRlcm0uZGVmaW5pdGlvbjtcbiAgICB0aGlzLmNvbmNlcHRBbmFsb2d5LnRleHRDb250ZW50ID0gYFJlYWwtV29ybGQgQW5hbG9neTogJHt0ZXJtLmFuYWxvZ3l9YDtcbiAgICB0aGlzLmNvbmNlcHRBdmF0YXIuY2xhc3NOYW1lID0gYG1lbnRvci1hdmF0YXIgZXhwci0ke2V4cHJ9YDtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNiLm9uQ29uY2VwdFNob3duKHRlcm1JZCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dNZW50b3JUaXAodGV4dDogc3RyaW5nLCBleHByOiAwIHwgMSB8IDIgfCAzLCB0YWc6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMubWVudG9yQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMubWVudG9yQmFyQXZhdGFyLmNsYXNzTmFtZSA9IGBtZW50b3ItYXZhdGFyIG1lbnRvci1iYXItYXZhdGFyIGV4cHItJHtleHByfWA7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXBUYWcudGV4dENvbnRlbnQgPSB0YWc7XG4gICAgdGhpcy5tZW50b3JCYXJUZXh0LnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLmJ0blR1dG9yaWFsTmV4dC5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUdXRvcmlhbFN0ZXAoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwSWR4XTtcbiAgICB0aGlzLm1lbnRvckJhckF2YXRhci5jbGFzc05hbWUgPSBgbWVudG9yLWF2YXRhciBtZW50b3ItYmFyLWF2YXRhciBleHByLSR7c3RlcC5leHByfWA7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXBUYWcudGV4dENvbnRlbnQgPSBgU3RlcCAke3RoaXMudHV0b3JpYWxTdGVwSWR4ICsgMX0gLyAke1RVVE9SSUFMX1NURVBTLmxlbmd0aH1gO1xuICAgIHRoaXMubWVudG9yQmFyVGV4dC50ZXh0Q29udGVudCA9IHN0ZXAudGV4dDtcbiAgICB0aGlzLmJ0blR1dG9yaWFsTmV4dC5zdHlsZS5kaXNwbGF5ID1cbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwSWR4IDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSA/ICdpbmxpbmUtYmxvY2snIDogJ25vbmUnO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkUG9ydENhcmRzKG1pc3Npb246IE1pc3Npb25EZWYpOiB2b2lkIHtcbiAgICB0aGlzLmN1cnJlbnRQb3J0Q291bnQgPSBtaXNzaW9uLmNvbXBvbmVudHMubGVuZ3RoO1xuICAgIHRoaXMucG9ydENhcmRzQ29udGFpbmVyLmlubmVySFRNTCA9ICcnO1xuICAgIG1pc3Npb24uY29tcG9uZW50cy5mb3JFYWNoKChjLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuaWQgPSBgcG9ydC1jYXJkLSR7aWR4fWA7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICdwb3J0LWNhcmQnO1xuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJwb3J0LWhlYWRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInBvcnQtbmFtZS13cmFwXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvbG9yLWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke2MuY29sb3JIZXh9O1wiPjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuPiR7Yy5uYW1lfTwvc3Bhbj5cbiAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwb3J0LWJwXCI+QlAgJHtjLmJvaWxpbmdQb2ludEN9XHUwMEIwQzwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwb3J0LW1ldHJpY3NcIj5cbiAgICAgICAgICA8c3Bhbj5QdXJpdHk6IDxzdHJvbmcgY2xhc3M9XCJqcy1wdXJpdHkgcHVyaXR5LXdhcm5cIj4wJSAvICR7Yy50YXJnZXRQdXJpdHl9JTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImpzLXZvbFwiPjAuMCAvICR7Yy50YXJnZXRWb2x1bWVMfSBMPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInByb2dyZXNzLWJhclwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcm9ncmVzcy1maWxsIGpzLWJhclwiIHN0eWxlPVwid2lkdGg6MCU7YmFja2dyb3VuZDoke2MuY29sb3JIZXh9O1wiPjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLnBvcnRDYXJkc0NvbnRhaW5lci5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcG9wdWxhdGVHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5TGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHRlcm0gb2YgR0xPU1NBUllfVEVSTVMpIHtcbiAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGl0ZW0uY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWl0ZW0nO1xuICAgICAgaXRlbS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS10ZXJtLXRpdGxlXCI+JHt0ZXJtLnRpdGxlfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktdGVybS1kZXNjXCI+JHt0ZXJtLmRlZmluaXRpb259PC9kaXY+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTNweDtjb2xvcjojNWVlYWQ0O21hcmdpbi10b3A6NHB4O1wiPkFuYWxvZ3k6ICR7dGVybS5hbmFsb2d5fTwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmFwcGVuZENoaWxkKGl0ZW0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb3Blbk1pc3Npb25zTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5taXNzaW9uQ2FyZExpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBtIG9mIE1JU1NJT05TKSB7XG4gICAgICBjb25zdCBzdGFycyA9IHRoaXMuc2F2ZURhdGEuY29tcGxldGVkTWlzc2lvbnNbbS5pZF0gPz8gMDtcbiAgICAgIGNvbnN0IGJlc3RLd2ggPSB0aGlzLnNhdmVEYXRhLmJlc3RFbmVyZ3lLd2hbbS5pZF07XG4gICAgICBjb25zdCBzdGFyc1N0ciA9ICdcdTI2MDUnLnJlcGVhdChzdGFycykgKyAnXHUyNjA2Jy5yZXBlYXQoMyAtIHN0YXJzKTtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBtaXNzaW9uLXNlbGVjdC1jYXJkICR7bS5pZCA9PT0gdGhpcy5sYXN0TWlzc2lvbklkID8gJ2FjdGl2ZScgOiAnJ31gO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1pc3Npb24tY2FyZC10b3BcIj5cbiAgICAgICAgICA8c3Bhbj4ke20udGl0bGV9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhcnMtdGV4dFwiPiR7c3RhcnNTdHJ9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4O2NvbG9yOiM5ZWMwZDk7XCI+JHttLnN1YnRpdGxlfSR7YmVzdEt3aCA/IGAgXHUyMDIyIEJlc3Q6ICR7YmVzdEt3aC50b0ZpeGVkKDEpfSBrV2hgIDogJyd9PC9kaXY+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTNweDtjb2xvcjojZGNlZWZmO21hcmdpbi10b3A6MnB4O1wiPiR7bS5yZWFsV29ybGRDb250ZXh0fTwvZGl2PlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgICAgdGhpcy5taXNzaW9uc01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLmNiLm9uU2VsZWN0TWlzc2lvbihtLmlkKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5taXNzaW9uQ2FyZExpc3QuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gICAgdGhpcy5taXNzaW9uc01vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuU3VtbWFyeU1vZGFsKG1pc3Npb246IE1pc3Npb25EZWYsIHNuYXA6IFNpbVNuYXBzaG90KTogdm9pZCB7XG4gICAgdGhpcy5zdW1tYXJ5VGl0bGUudGV4dENvbnRlbnQgPSBgJHttaXNzaW9uLnNob3J0VGl0bGV9IFNlcGFyYXRlZCFgO1xuICAgIHRoaXMuc3VtbWFyeVN0YXJzLnRleHRDb250ZW50ID0gJ1x1MjYwNScucmVwZWF0KHNuYXAuc3RhcnNFYXJuZWQpICsgJ1x1MjYwNicucmVwZWF0KDMgLSBzbmFwLnN0YXJzRWFybmVkKTtcbiAgICB0aGlzLnN1bW1hcnlNZXNzYWdlLnRleHRDb250ZW50ID1cbiAgICAgIHNuYXAuc3RhcnNFYXJuZWQgPT09IDNcbiAgICAgICAgPyAnT3V0c3RhbmRpbmcgZW5naW5lZXJpbmchIFlvdSBoaXQgZXZlcnkgcHVyaXR5IHRhcmdldCB3aXRoIHRvcCBlbmVyZ3kgZWZmaWNpZW5jeSEnXG4gICAgICAgIDogc25hcC5zdGFyc0Vhcm5lZCA9PT0gMlxuICAgICAgICAgID8gJ0dyZWF0IHNlcGFyYXRpb24hIFRyeSBsb3dlcmluZyBleGNlc3MgcmVmbHV4IG9yIGhlYXQgc2xpZ2h0bHkgdG8gZWFybiAzIFN0YXJzIGZvciBlbmVyZ3kgZWZmaWNpZW5jeS4nXG4gICAgICAgICAgOiAnUHVyZSBmcmFjdGlvbnMgY29sbGVjdGVkISBOZXh0IHRpbWUsIHR1bmUgY2xvc2VyIHRvIHRoZSBvcHRpbWFsIHJlZmx1eCBhbmQgaGVhdCBzd2VldCBzcG90IHRvIHNhdmUgZW5lcmd5Lic7XG5cbiAgICBjb25zdCBhdmdQdXJpdHlBbGwgPVxuICAgICAgc25hcC5wb3J0cy5yZWR1Y2UoKGFjYywgcCkgPT4gYWNjICsgcC5hdmdQdXJpdHksIDApIC8gTWF0aC5tYXgoMSwgc25hcC5wb3J0cy5sZW5ndGgpO1xuICAgIHRoaXMuc3VtbWFyeVN0YXRzLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdC1sYWJlbFwiPkF2ZXJhZ2UgUHVyaXR5PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXQtdmFsXCIgc3R5bGU9XCJjb2xvcjojNGFkZTgwO1wiPiR7YXZnUHVyaXR5QWxsLnRvRml4ZWQoMSl9JTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXQtbGFiZWxcIj5FbmVyZ3kgVXNlZDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0LXZhbFwiIHN0eWxlPVwiY29sb3I6I2ZiYmYyNDtcIj4ke3NuYXAuZW5lcmd5S3doLnRvRml4ZWQoMSl9IGtXaDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLnN1bW1hcnlUYWtlYXdheS50ZXh0Q29udGVudCA9IGBSZWFsLVdvcmxkIENvbm5lY3Rpb246ICR7bWlzc2lvbi5yZWFsV29ybGRUYWtlYXdheX1gO1xuXG4gICAgY29uc3QgaGFzTmV4dCA9IG1pc3Npb24uaW5kZXggPCBNSVNTSU9OUy5sZW5ndGggLSAxO1xuICAgIHRoaXMuYnRuU3VtbWFyeU5leHQudGV4dENvbnRlbnQgPSBoYXNOZXh0ID8gJ05leHQgRmVlZHN0b2NrJyA6ICdBbGwgTWlzc2lvbnMnO1xuICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uU3RhcnRHYW1lKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNsaWRlckhlYXQuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBjb25zdCB2YWwgPSBOdW1iZXIodGhpcy5zbGlkZXJIZWF0LnZhbHVlKTtcbiAgICAgIHRoaXMudmFsSGVhdC50ZXh0Q29udGVudCA9IGAke3ZhbH0lYDtcbiAgICAgIHRoaXMuY2Iub25QYXJhbXNDaGFuZ2UoeyByZWJvaWxlckhlYXQ6IHZhbCB9LCAnaGVhdCcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5UcmF5TWludXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBjdXIgPSBwYXJzZUludCh0aGlzLnZhbFRyYXlzLnRleHRDb250ZW50IHx8ICc2JywgMTApO1xuICAgICAgdGhpcy5jYi5vblBhcmFtc0NoYW5nZSh7IHRyYXlDb3VudDogTWF0aC5tYXgoNCwgY3VyIC0gMSkgfSwgJ3RyYXknKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVHJheVBsdXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBjdXIgPSBwYXJzZUludCh0aGlzLnZhbFRyYXlzLnRleHRDb250ZW50IHx8ICc2JywgMTApO1xuICAgICAgdGhpcy5jYi5vblBhcmFtc0NoYW5nZSh7IHRyYXlDb3VudDogTWF0aC5taW4oMTIsIGN1ciArIDEpIH0sICd0cmF5Jyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNsaWRlclJlZmx1eC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHZhbCA9IE51bWJlcih0aGlzLnNsaWRlclJlZmx1eC52YWx1ZSk7XG4gICAgICB0aGlzLnZhbFJlZmx1eC50ZXh0Q29udGVudCA9IGAke3ZhbC50b0ZpeGVkKDEpfSA6IDFgO1xuICAgICAgdGhpcy5jYi5vblBhcmFtc0NoYW5nZSh7IHJlZmx1eFJhdGlvOiB2YWwgfSwgJ3JlZmx1eCcpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1mbHVzaCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNiLm9uRmx1c2hGbGFza3MoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgY29uc3QgcGF1c2VkID0gdGhpcy5jYi5vblRvZ2dsZVBhdXNlKCk7XG4gICAgICB0aGlzLmJ0blBhdXNlLnRleHRDb250ZW50ID0gcGF1c2VkID8gJ1Jlc3VtZScgOiAnUGF1c2UnO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNiLm9uUmVzZXRCYXRjaCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNiLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ1NGWCBPbic7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnktY2xvc2UnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1taXNzaW9ucycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5NaXNzaW9uc01vZGFsKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1pc3Npb25zLWNsb3NlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMubWlzc2lvbnNNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29uY2VwdC1vaycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVHV0b3JpYWxOZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwSWR4ID0gTWF0aC5taW4oVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSwgdGhpcy50dXRvcmlhbFN0ZXBJZHggKyAxKTtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWxTdGVwKCk7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXBJZHggPT09IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgdGhpcy5jYi5vblR1dG9yaWFsQ29tcGxldGUoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0b3JpYWwtc2tpcCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLm1lbnRvckJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY2Iub25UdXRvcmlhbENvbXBsZXRlKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN1bW1hcnktcmVwbGF5JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYi5vblJlc2V0QmF0Y2goKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3VtbWFyeU5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBjb25zdCBjdXJJZHggPSBNSVNTSU9OUy5maW5kSW5kZXgoKG0pID0+IG0uaWQgPT09IHRoaXMubGFzdE1pc3Npb25JZCk7XG4gICAgICBpZiAoY3VySWR4ID49IDAgJiYgY3VySWR4IDwgTUlTU0lPTlMubGVuZ3RoIC0gMSkge1xuICAgICAgICB0aGlzLmNiLm9uU2VsZWN0TWlzc2lvbihNSVNTSU9OU1tjdXJJZHggKyAxXS5pZCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLm9wZW5NaXNzaW9uc01vZGFsKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBJbmxpbmUgXCI/XCIgdm9jYWJ1bGFyeSB0ZXJtIGJ1dHRvbnNcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcudGVybS1oZWxwJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHRlcm1JZCA9IChidG4gYXMgSFRNTEVsZW1lbnQpLmRhdGFzZXQudGVybTtcbiAgICAgICAgaWYgKHRlcm1JZCkge1xuICAgICAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5vcGVuQ29uY2VwdE1vZGFsKHRlcm1JZCwgMSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnZGlzdGlsbGF0aW9uX2xhYl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDcwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2xhYl9iZ20ubXAzJyxcbiAgICAgICAgYnViYmxlOiAnYXNzZXRzL2F1ZGlvL2J1YmJsZS53YXYnLFxuICAgICAgICB2YWx2ZTogJ2Fzc2V0cy9hdWRpby92YWx2ZV9jbGljay53YXYnLFxuICAgICAgICB0cmF5OiAnYXNzZXRzL2F1ZGlvL3RyYXlfc3RlcC53YXYnLFxuICAgICAgICBmbG9vZDogJ2Fzc2V0cy9hdWRpby93YXJuaW5nX2Zsb29kLndhdicsXG4gICAgICAgIHN1Y2Nlc3M6ICdhc3NldHMvYXVkaW8vYmF0Y2hfc3VjY2Vzcy53YXYnLFxuICAgICAgICBjaGltZTogJ2Fzc2V0cy9hdWRpby90dXRvcmlhbF9jaGltZS53YXYnLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzIHdpdGhvdXQgYXVkaW8gY29kZWNcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkICYmIHRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlTZngoXG4gICAga2V5OiAnYnViYmxlJyB8ICd2YWx2ZScgfCAndHJheScgfCAnZmxvb2QnIHwgJ3N1Y2Nlc3MnIHwgJ2NoaW1lJyxcbiAgICBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlcjsgbWluR2FwTXM/OiBudW1iZXIgfVxuICApOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHQgPSAhdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgICB0aGlzLm1hbmFnZXIuc2V0TXV0ZWQobmV4dCk7XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0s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ZUFBQUEsUUFBTyxNQUFNO0FBQUEsUUFDbkIsWUFBWSxlQUFBQSxRQUFPLE1BQU07QUFBQSxNQUMzQjtBQUFBLE1BQ0EsUUFBUTtBQUFBLFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxPQUFPLENBQUMsUUFBUTtBQUFBLElBQ2xCLENBQUM7QUFHRCxlQUFXLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE9BQU87QUFDOUQsU0FBRyxlQUFlO0FBQUEsSUFDcEIsQ0FBQztBQUdELFFBQUksU0FBUyxZQUFZLElBQUk7QUFDN0IsYUFBUyxVQUFVLEtBQW1CO0FBQ3BDLFlBQU0sS0FBSyxLQUFLLEtBQUssTUFBTSxVQUFVLEtBQU0sSUFBSTtBQUMvQyxlQUFTO0FBQ1QscUJBQWUsRUFBRTtBQUNqQiw0QkFBc0IsU0FBUztBQUFBLElBQ2pDO0FBQ0EsMEJBQXNCLFNBQVM7QUFHL0IscUJBQWlCLE9BQU8sRUFBRSwwQkFBMEIsU0FBUyxJQUFJLEVBQUUsWUFBWSxLQUFNLENBQUM7QUFHdEYsV0FBTyxPQUFPO0FBQUEsTUFDWixPQUFPO0FBQUEsUUFDTDtBQUFBLFFBQ0EsT0FBTztBQUFBLFFBQ1AsV0FBVyxJQUFJLFdBQVcsRUFBRTtBQUFBLFFBQzVCLFdBQVc7QUFBQSxRQUNYLFlBQVk7QUFBQSxRQUNaLGVBQWU7QUFBQSxRQUNmLFFBQVEsRUFBRSxHQUFHLElBQUksT0FBTztBQUFBLFFBQ3hCLE9BQU8sQ0FBQztBQUFBLE1BQ1Y7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxXQUFXLElBQUksR0FBRyxDQUFDO0FBQ3ZELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5Qix5QkFBZSxFQUFFO0FBQUEsUUFDbkI7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04saUJBQVM7QUFBQSxNQUNYO0FBQUEsTUFDQSxTQUFTO0FBQ1AsaUJBQVM7QUFBQSxNQUNYO0FBQUEsTUFDQSxZQUFZO0FBQ1Ysa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVLFNBQTZCO0FBQ3JDLFlBQUksVUFBVSxPQUFPO0FBQ3JCLFlBQUksa0JBQWtCLElBQUksTUFBTTtBQUNoQyx1QkFBZSxLQUFLO0FBQUEsTUFDdEI7QUFBQSxNQUNBLFlBQVksV0FBbUI7QUFDN0Isb0JBQVksU0FBUztBQUNyQix1QkFBZSxLQUFLO0FBQUEsTUFDdEI7QUFBQSxNQUNBLGNBQWM7QUFDWixZQUFJLFlBQVk7QUFDaEIsdUJBQWUsS0FBSztBQUFBLE1BQ3RCO0FBQUEsSUFDRjtBQUNBLG9CQUFnQjtBQUFBLEVBQ2xCO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
