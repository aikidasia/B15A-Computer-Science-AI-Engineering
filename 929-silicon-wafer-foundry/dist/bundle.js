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

  // ../tmp/pf-build-phaser-shim-Nm3QfM/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Nm3QfM/phaser-global-shim.cjs"(exports, module) {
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

  // src/data.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highestOrderUnlocked: 0,
    ordersCleared: 0,
    bestYieldPct: 0,
    highScore: 0,
    seenConcepts: []
  };
  var ORDERS = [
    {
      id: 1,
      name: "Order 1: 8-Bit Micro-Controller",
      shortName: "1. 8-Bit MCU",
      gridSize: 6,
      layers: 1,
      layerNames: ["Base Transistor Gate"],
      minYieldPct: 60,
      dustRate: 0.22,
      thermalDrift: false,
      seismicJitter: false,
      pressureHazard: false,
      euvTolerance: 0.068,
      unlockTool: "Thermal Stabilizer",
      unlockDescription: "Unlocked for Order 2: Counteracts nanoscale thermal drift during EUV alignment."
    },
    {
      id: 2,
      name: "Order 2: Dual-Core Logic Chip",
      shortName: "2. Dual-Core",
      gridSize: 6,
      layers: 2,
      layerNames: ["CMOS Silicon Wells", "Logic Gate Interconnect"],
      minYieldPct: 65,
      dustRate: 0.3,
      thermalDrift: true,
      seismicJitter: false,
      pressureHazard: false,
      euvTolerance: 0.058,
      unlockTool: "Chamber Pressure Seal & Seismic Damper",
      unlockDescription: "Unlocked for Order 3: Seals cleanroom pressure leaks and dampens floor vibrations."
    },
    {
      id: 3,
      name: "Order 3: Mobile Neural Engine",
      shortName: "3. Neural Core",
      gridSize: 8,
      layers: 2,
      layerNames: ["High-Density Fin Array", "Neural Matrix Bus"],
      minYieldPct: 68,
      dustRate: 0.38,
      thermalDrift: true,
      seismicJitter: true,
      pressureHazard: true,
      euvTolerance: 0.052,
      unlockTool: "Turbo HEPA Laminar Curtain",
      unlockDescription: "Unlocked for Order 4: Faster HEPA cooldown for 3nm multi-layer fabrication!"
    },
    {
      id: 4,
      name: "Order 4: 3nm FinFET Super-Chip",
      shortName: "4. 3nm FinFET",
      gridSize: 8,
      layers: 3,
      layerNames: ["3D FinFET Channels", "N/P Ion Transistors", "Copper Metal Interconnect"],
      minYieldPct: 72,
      dustRate: 0.44,
      thermalDrift: true,
      seismicJitter: true,
      pressureHazard: true,
      euvTolerance: 0.048,
      unlockTool: "Master Process Engineer Seal",
      unlockDescription: "You mastered every real-world photolithography stage in the Silicon Wafer Foundry!"
    }
  ];
  var CONCEPTS = {
    coat: {
      id: "coat",
      tag: "STAGE 1 \u2022 OXIDATION & PHOTORESIST",
      title: "Spin-Coating the Silicon Wafer",
      body: "Every microchip starts as purified quartz sand melted into a mirror-smooth circular silicon wafer. First, we grow a microscopic oxide shield and spin-coat it with golden-amber photoresist\u2014a light-sensitive liquid like camera film.",
      fact: "Real-World Fab Fact: Cleanrooms use amber-yellow lighting because regular white light would accidentally expose the photoresist too early!"
    },
    dust: {
      id: "dust",
      tag: "HAZARD \u2022 ISO-1 CLEANROOM",
      title: "Keep Dust Counts at Zero!",
      body: "Transistor wires are thousands of times thinner than a human hair. Even a single microscopic speck of dust landing on the wafer blocks UV light and ruins that entire processor die! Tap dust specks directly to zap them, or trigger the HEPA Air Shower.",
      fact: "Real-World Fab Fact: An ISO-1 semiconductor cleanroom is over 10,000 times cleaner than a hospital operating room."
    },
    euv: {
      id: "euv",
      tag: "STAGE 2 \u2022 EXTREME-UV LITHOGRAPHY",
      title: "Aligning the Photomask Reticle",
      body: "Next, we shine invisible Extreme-Ultraviolet (EUV) laser light through a blueprint stencil called a photomask. Drag the glowing mask (or use arrow keys) until its crosshairs lock onto the wafer target, then fire the EUV laser!",
      fact: "Real-World Fab Fact: EUV light has a wavelength of just 13.5 nanometers\u2014allowing engineers to pack billions of transistors onto one fingernail-sized chip."
    },
    etch: {
      id: "etch",
      tag: "STAGE 3 \u2022 CHEMICAL ETCHING",
      title: "Carving Circuits & Neutralizing Acid",
      body: "Chemical etchant washes away the softened photoresist and carves microscopic circuit channels into the silicon. Watch the Etch Depth gauge carefully and press Neutralize Acid right inside the green zone so it does not over-etch!",
      fact: "Real-World Fab Fact: After etching, wafers are rinsed in ultra-pure deionized water to safely neutralize every trace of chemical etchant."
    },
    doping: {
      id: "doping",
      tag: "STAGE 4 \u2022 N/P ION DOPING",
      title: "Implanting N-Type & P-Type Ions",
      body: "Pure silicon barely conducts electricity. By firing tiny beams of Phosphorus (N-type, extra electrons \u2014 Cyan) and Boron (P-type, electron holes \u2014 Violet) into marked grid zones, we create billions of microscopic on/off switches called transistors!",
      fact: "Real-World Fab Fact: Select the matching N-Ion or P-Ion beam and tap or paint across the glowing cyan and violet die cells."
    },
    thermal: {
      id: "thermal",
      tag: "NEW SYSTEM \u2022 THERMAL DRIFT",
      title: "Managing Nanoscale Thermal Drift",
      body: "Even a tiny 0.2\xB0C rise in wafer temperature causes silicon to expand microscopically, slowly drifting your EUV mask out of alignment! Watch the Thermal gauge at the top and click it whenever it flashes red to cool the chuck.",
      fact: "Real-World Fab Fact: Modern EUV lithography machines regulate temperature to within \xB10.01\xB0C using chilled water loops."
    },
    seismic: {
      id: "seismic",
      tag: "NEW SYSTEM \u2022 VIBRATION & PRESSURE",
      title: "Seismic Jitter & Chamber Pressure",
      body: "High-density 8\xD78 wafers are super sensitive! Micro-seismic floor vibrations can jitter your alignment, and chamber pressure leaks can pull dust inside. Click the Pressure gauge to re-seal the chamber whenever a leak alert triggers!",
      fact: "Real-World Fab Fact: Cleanroom floors sit on giant pneumatic air-spring dampeners so passing trucks outside cannot shake the lithography lasers."
    },
    finfet: {
      id: "finfet",
      tag: "ADVANCED \u2022 3NM FINFET LAYERS",
      title: "Multi-Layer 3D Microprocessors",
      body: "Your final order builds a 3-layer 3nm FinFET Super-Chip! Each lithography cycle stacks microscopic 3D transistor fins and copper wiring bridges on top of the previous layer with sub-nanometer precision.",
      fact: "Real-World Fab Fact: Cutting-edge microprocessors can require over 80 separate photolithography mask layers to complete!"
    }
  };

  // src/hud.ts
  var FabHud = class {
    actions;
    titleOverlay;
    startBtn;
    titleRecord;
    uiLayer;
    hudOrderName;
    hudLayer;
    hudYield;
    hudScore;
    hudDust;
    pillDust;
    pillThermal;
    hudThermal;
    pillPressure;
    hudPressure;
    mentorTipText;
    actionConsole;
    stageChips;
    conceptModal;
    conceptTag;
    conceptTitle;
    conceptBody;
    conceptFact;
    summaryModal;
    summaryTag;
    summaryTitle;
    sumYield;
    sumDies;
    sumGrade;
    summaryFeedback;
    summaryUnlock;
    btnSummaryNext;
    glossaryModal;
    glossaryList;
    btnMute;
    lastRenderedStage = null;
    lastOrderId = -1;
    lastConceptId = null;
    lastSummaryKey = "";
    constructor(actions) {
      this.actions = actions;
      this.titleOverlay = document.getElementById("title-overlay");
      this.startBtn = document.getElementById("start-btn");
      this.titleRecord = document.getElementById("title-record");
      this.uiLayer = document.getElementById("ui-layer");
      this.hudOrderName = document.getElementById("hud-order-name");
      this.hudLayer = document.getElementById("hud-layer");
      this.hudYield = document.getElementById("hud-yield");
      this.hudScore = document.getElementById("hud-score");
      this.hudDust = document.getElementById("hud-dust");
      this.pillDust = document.getElementById("pill-dust");
      this.pillThermal = document.getElementById("pill-thermal");
      this.hudThermal = document.getElementById("hud-thermal");
      this.pillPressure = document.getElementById("pill-pressure");
      this.hudPressure = document.getElementById("hud-pressure");
      this.mentorTipText = document.getElementById("mentor-tip-text");
      this.actionConsole = document.getElementById("action-console");
      this.stageChips = Array.from(document.querySelectorAll(".stage-chip"));
      this.conceptModal = document.getElementById("concept-modal");
      this.conceptTag = document.getElementById("concept-tag");
      this.conceptTitle = document.getElementById("concept-title");
      this.conceptBody = document.getElementById("concept-body");
      this.conceptFact = document.getElementById("concept-fact");
      this.summaryModal = document.getElementById("summary-modal");
      this.summaryTag = document.getElementById("summary-tag");
      this.summaryTitle = document.getElementById("summary-title");
      this.sumYield = document.getElementById("sum-yield");
      this.sumDies = document.getElementById("sum-dies");
      this.sumGrade = document.getElementById("sum-grade");
      this.summaryFeedback = document.getElementById("summary-feedback");
      this.summaryUnlock = document.getElementById("summary-unlock");
      this.btnSummaryNext = document.getElementById("btn-summary-next");
      this.glossaryModal = document.getElementById("glossary-modal");
      this.glossaryList = document.getElementById("glossary-list");
      this.btnMute = document.getElementById("btn-mute");
      this.bindStaticEvents();
    }
    bindStaticEvents() {
      this.startBtn.addEventListener("click", () => {
        if (this.startBtn.disabled) return;
        this.actions.onStartGame();
      });
      document.getElementById("btn-concept-ok").addEventListener("click", () => {
        this.actions.onDismissConcept();
      });
      document.getElementById("btn-summary-retry").addEventListener("click", () => {
        this.actions.onRetryOrder();
      });
      this.btnSummaryNext.addEventListener("click", () => {
        this.actions.onNextOrder();
      });
      this.pillThermal.addEventListener("click", () => {
        this.actions.onStabilizeThermal();
      });
      this.pillPressure.addEventListener("click", () => {
        this.actions.onSealPressure();
      });
      this.pillDust.addEventListener("click", () => {
        this.actions.onHepa();
      });
      document.getElementById("btn-guide").addEventListener("click", () => {
        this.openGlossary();
      });
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.glossaryModal.classList.add("hidden");
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.actions.onToggleMute();
        this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      });
    }
    setReady(save, muted) {
      this.startBtn.disabled = false;
      this.startBtn.textContent = "ENTER CLEANROOM";
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      const bestStr = save.bestYieldPct > 0 ? `${save.bestYieldPct}%` : "--%";
      this.titleRecord.textContent = `Best Yield: ${bestStr} | Orders Cleared: ${save.ordersCleared} / ${ORDERS.length}`;
    }
    openGlossary() {
      this.glossaryList.innerHTML = "";
      for (const c of Object.values(CONCEPTS)) {
        const item = document.createElement("div");
        item.className = "glossary-item";
        item.innerHTML = `<h4>${c.title}</h4><p>${c.body}</p>`;
        this.glossaryList.appendChild(item);
      }
      this.glossaryModal.classList.remove("hidden");
    }
    sync(snap) {
      const isTitle = snap.screen === "title";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.uiLayer.classList.toggle("hidden", isTitle);
      if (isTitle) return;
      this.hudOrderName.textContent = snap.order.shortName;
      this.hudLayer.textContent = `${Math.min(snap.layerIndex + 1, snap.order.layers)} / ${snap.order.layers}`;
      this.hudYield.textContent = `${snap.yieldPct}%`;
      this.hudYield.className = "pill-val " + (snap.yieldPct >= 85 ? "good" : snap.yieldPct >= snap.order.minYieldPct ? "" : "danger");
      this.hudScore.textContent = String(snap.score);
      this.hudDust.textContent = String(snap.dustCount);
      this.hudDust.className = "pill-val " + (snap.dustCount === 0 ? "good" : "danger");
      this.pillDust.classList.toggle("alert", snap.dustCount > 0 && snap.stage === "EUV");
      this.pillThermal.classList.toggle("hidden", !snap.order.thermalDrift);
      if (snap.order.thermalDrift) {
        this.hudThermal.textContent = `${snap.thermalTemp.toFixed(1)}\xB0C`;
        this.hudThermal.className = "pill-val " + (snap.thermalAlert ? "danger" : "good");
        this.pillThermal.classList.toggle("alert", snap.thermalAlert);
      }
      this.pillPressure.classList.toggle("hidden", !snap.order.pressureHazard);
      if (snap.order.pressureHazard) {
        this.hudPressure.textContent = `${snap.pressureKpa.toFixed(0)} kPa`;
        this.hudPressure.className = "pill-val " + (snap.pressureAlert ? "danger" : "cyan");
        this.pillPressure.classList.toggle("alert", snap.pressureAlert);
      }
      const orderIdxMap = {
        COAT: 0,
        EUV: 1,
        ETCH: 2,
        DOPING: 3,
        INSPECT: 4
      };
      const activeNum = orderIdxMap[snap.stage];
      this.stageChips.forEach((chip, i) => {
        chip.classList.toggle("active", i === activeNum);
        chip.classList.toggle("done", i < activeNum);
      });
      this.mentorTipText.innerHTML = snap.mentorTip;
      if (this.lastRenderedStage !== snap.stage || this.lastOrderId !== snap.order.id) {
        this.lastRenderedStage = snap.stage;
        this.lastOrderId = snap.order.id;
        this.buildActionConsole(snap);
      }
      this.updateActionConsoleLive(snap);
      const conceptId = snap.activeConcept?.id ?? null;
      if (conceptId !== this.lastConceptId) {
        this.lastConceptId = conceptId;
        if (snap.activeConcept) {
          this.conceptTag.textContent = snap.activeConcept.tag;
          this.conceptTitle.textContent = snap.activeConcept.title;
          this.conceptBody.textContent = snap.activeConcept.body;
          this.conceptFact.textContent = snap.activeConcept.fact;
          this.conceptModal.classList.remove("hidden");
        } else {
          this.conceptModal.classList.add("hidden");
        }
      }
      const sumKey = snap.summary ? `${snap.summary.orderId}_${snap.summary.yieldPct}_${snap.summary.passed}` : "";
      if (sumKey !== this.lastSummaryKey) {
        this.lastSummaryKey = sumKey;
        if (snap.summary) {
          const s = snap.summary;
          this.summaryTag.textContent = s.passed ? "WAFER QC PASSED" : "WAFER QC REJECTED";
          this.summaryTitle.textContent = s.orderName;
          this.sumYield.textContent = `${s.yieldPct}%`;
          this.sumDies.textContent = `${s.goodDies} / ${s.totalDies}`;
          this.sumGrade.textContent = s.grade;
          this.sumGrade.className = "yield-stat-val " + (s.grade === "S" ? "grade-s" : s.grade === "A" ? "grade-a" : s.grade === "B" || s.grade === "C" ? "grade-b" : "grade-fail");
          this.summaryFeedback.textContent = s.feedback;
          if (s.unlockTool && s.unlockDescription) {
            this.summaryUnlock.innerHTML = `<strong>Unlocked: ${s.unlockTool}</strong> \u2014 ${s.unlockDescription}`;
            this.summaryUnlock.classList.remove("hidden");
          } else {
            this.summaryUnlock.classList.add("hidden");
          }
          const hasNext = snap.player.orderIndex < ORDERS.length - 1;
          this.btnSummaryNext.classList.toggle("hidden", !s.passed);
          this.btnSummaryNext.textContent = hasNext ? "NEXT ORDER" : "PLAY AGAIN (ORDER 1)";
          this.summaryModal.classList.remove("hidden");
        } else {
          this.summaryModal.classList.add("hidden");
        }
      }
    }
    buildActionConsole(snap) {
      this.actionConsole.innerHTML = "";
      if (snap.stage === "COAT") {
        const meter = document.createElement("div");
        meter.className = "meter-wrap";
        meter.innerHTML = `
        <div class="meter-label-row"><span>Photoresist Film</span><span id="live-coat-pct">0%</span></div>
        <div class="meter-track"><div class="meter-fill" id="live-coat-fill"></div></div>
      `;
        const spinBtn = document.createElement("button");
        spinBtn.id = "btn-spin-coat";
        spinBtn.className = "action-btn primary";
        spinBtn.textContent = "HOLD: SPIN COAT";
        spinBtn.addEventListener("pointerdown", () => this.actions.onSpinHoldChange(true));
        spinBtn.addEventListener("pointerup", () => this.actions.onSpinHoldChange(false));
        spinBtn.addEventListener("pointerleave", () => this.actions.onSpinHoldChange(false));
        spinBtn.addEventListener("pointercancel", () => this.actions.onSpinHoldChange(false));
        spinBtn.addEventListener("click", () => this.actions.onSpinTap());
        this.actionConsole.appendChild(meter);
        this.actionConsole.appendChild(spinBtn);
      } else if (snap.stage === "EUV") {
        const nudgePad = document.createElement("div");
        nudgePad.className = "nudge-pad";
        const dirs = [
          ["\u25C0", -0.025, 0],
          ["\u25B2", 0, -0.025],
          ["\u25BC", 0, 0.025],
          ["\u25B6", 0.025, 0]
        ];
        for (const [label, dx, dy] of dirs) {
          const b = document.createElement("button");
          b.className = "nudge-btn";
          b.textContent = label;
          b.addEventListener("click", () => this.actions.onNudgeMask(dx, dy));
          nudgePad.appendChild(b);
        }
        const fireBtn = document.createElement("button");
        fireBtn.id = "btn-fire-euv";
        fireBtn.className = "action-btn primary";
        fireBtn.textContent = "FIRE EUV LASER";
        fireBtn.addEventListener("click", () => this.actions.onFireEuv());
        this.actionConsole.appendChild(nudgePad);
        this.actionConsole.appendChild(fireBtn);
      } else if (snap.stage === "ETCH") {
        const meter = document.createElement("div");
        meter.className = "meter-wrap";
        meter.innerHTML = `
        <div class="meter-label-row"><span>Etch Depth</span><span id="live-etch-pct">0%</span></div>
        <div class="meter-track">
          <div class="meter-target"></div>
          <div class="meter-fill" id="live-etch-fill"></div>
        </div>
      `;
        const etchBtn = document.createElement("button");
        etchBtn.id = "btn-etch-action";
        etchBtn.className = "action-btn primary";
        etchBtn.textContent = "START ETCH BATH";
        etchBtn.addEventListener("click", () => this.actions.onEtchAction());
        this.actionConsole.appendChild(meter);
        this.actionConsole.appendChild(etchBtn);
      } else if (snap.stage === "DOPING") {
        const nBtn = document.createElement("button");
        nBtn.id = "btn-ion-n";
        nBtn.className = "action-btn cyan selected";
        nBtn.textContent = "N-ION (CYAN)";
        nBtn.addEventListener("click", () => this.actions.onSelectIon("N"));
        const pBtn = document.createElement("button");
        pBtn.id = "btn-ion-p";
        pBtn.className = "action-btn violet";
        pBtn.textContent = "P-ION (VIOLET)";
        pBtn.addEventListener("click", () => this.actions.onSelectIon("P"));
        const countSpan = document.createElement("div");
        countSpan.id = "live-dope-count";
        countSpan.style.fontSize = "14px";
        countSpan.style.fontWeight = "700";
        countSpan.style.color = "#00f0ff";
        countSpan.textContent = "0 / 8";
        this.actionConsole.appendChild(nBtn);
        this.actionConsole.appendChild(pBtn);
        this.actionConsole.appendChild(countSpan);
      } else {
        const scanLabel = document.createElement("div");
        scanLabel.style.fontSize = "15px";
        scanLabel.style.fontWeight = "700";
        scanLabel.style.color = "#34d399";
        scanLabel.textContent = "SCANNING WAFER DIE YIELD...";
        this.actionConsole.appendChild(scanLabel);
      }
      if (snap.stage !== "INSPECT") {
        const hepaBtn = document.createElement("button");
        hepaBtn.id = "btn-hepa";
        hepaBtn.className = "action-btn cyan";
        hepaBtn.textContent = "HEPA SHOWER";
        hepaBtn.addEventListener("click", () => this.actions.onHepa());
        this.actionConsole.appendChild(hepaBtn);
      }
    }
    updateActionConsoleLive(snap) {
      if (snap.stage === "COAT") {
        const pct = Math.round(snap.coatProgress * 100);
        const el = document.getElementById("live-coat-pct");
        const fill = document.getElementById("live-coat-fill");
        if (el) el.textContent = `${pct}%`;
        if (fill) fill.style.width = `${pct}%`;
      } else if (snap.stage === "EUV") {
        const btn = document.getElementById("btn-fire-euv");
        if (btn) {
          btn.disabled = snap.euvFiring;
          if (snap.euvFiring) {
            btn.textContent = "EXPOSING EUV...";
            btn.className = "action-btn cyan";
          } else if (snap.maskAligned) {
            btn.textContent = "FIRE EUV LASER (LOCKED)";
            btn.className = "action-btn good";
          } else {
            btn.textContent = "FIRE EUV LASER";
            btn.className = "action-btn primary";
          }
        }
      } else if (snap.stage === "ETCH") {
        const pct = Math.min(100, Math.round(snap.etchDepth * 100));
        const el = document.getElementById("live-etch-pct");
        const fill = document.getElementById("live-etch-fill");
        const btn = document.getElementById("btn-etch-action");
        if (el) el.textContent = `${pct}%`;
        if (fill) {
          fill.style.width = `${pct}%`;
          fill.style.background = snap.etchDepth >= 0.72 && snap.etchDepth <= 0.96 ? "linear-gradient(90deg, #34d399, #00f0ff)" : snap.etchDepth > 0.96 ? "#ff4d4f" : "linear-gradient(90deg, #ffb000, #22d3ee)";
        }
        if (btn) {
          if (snap.etchActive) {
            btn.textContent = "NEUTRALIZE ACID!";
            btn.className = snap.etchDepth >= 0.72 && snap.etchDepth <= 0.96 ? "action-btn good" : snap.etchDepth > 0.96 ? "action-btn danger" : "action-btn primary";
          } else {
            btn.textContent = "START ETCH BATH";
            btn.className = "action-btn primary";
          }
        }
      } else if (snap.stage === "DOPING") {
        const nBtn = document.getElementById("btn-ion-n");
        const pBtn = document.getElementById("btn-ion-p");
        const count = document.getElementById("live-dope-count");
        if (nBtn) nBtn.classList.toggle("selected", snap.selectedIon === "N");
        if (pBtn) pBtn.classList.toggle("selected", snap.selectedIon === "P");
        if (count) count.textContent = `${snap.dopingDone} / ${snap.dopingTotal} Dies`;
      }
      const hepaBtn = document.getElementById("btn-hepa");
      if (hepaBtn) {
        if (snap.hepaCooldown > 0.05) {
          hepaBtn.disabled = true;
          hepaBtn.textContent = `HEPA (${Math.ceil(snap.hepaCooldown)}s)`;
        } else {
          hepaBtn.disabled = false;
          hepaBtn.textContent = snap.dustCount > 0 ? `HEPA (${snap.dustCount})` : "HEPA SHOWER";
        }
      }
    }
  };

  // src/scenes/FabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var FabScene = class extends import_phaser.default.Scene {
    sim;
    fabAudio;
    hud;
    bgImage;
    chuckImage;
    waferGfx;
    overlayGfx;
    waferCx = 640;
    waferCy = 360;
    waferRadius = 190;
    draggingMask = false;
    paintingIon = false;
    lastPointerX = 0;
    lastPointerY = 0;
    sparks = [];
    hepaSweepProgress = -1;
    cursors;
    keyW;
    keyA;
    keyS;
    keyD;
    onResizeBound;
    onKeyDownBound;
    constructor() {
      super({ key: "FabScene" });
    }
    preload() {
      this.load.image("cleanroom_bench", "assets/backgrounds/cleanroom_bench.png");
      this.load.image("wafer_chuck", "assets/sprites/wafer_chuck.png");
    }
    create() {
      this.sparks = [];
      this.hepaSweepProgress = -1;
      this.draggingMask = false;
      this.paintingIon = false;
      this.bgImage = this.add.image(0, 0, "cleanroom_bench").setOrigin(0.5, 0.5).setDepth(0);
      this.chuckImage = this.add.image(0, 0, "wafer_chuck").setOrigin(0.5, 0.5).setDepth(2);
      this.waferGfx = this.add.graphics().setDepth(4);
      this.overlayGfx = this.add.graphics().setDepth(6);
      this.layoutScene(this.scale.width, this.scale.height);
      this.onResizeBound = (size) => {
        this.layoutScene(size.width, size.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.input.on("pointerdown", (pointer) => {
        this.fabAudio.unlockAndStartBgm();
        if (this.sim.screen !== "playing" || this.sim.isModalOpen()) return;
        const { nx, ny } = this.screenToNorm(pointer.x, pointer.y);
        if (this.sim.tryZapDustAt(nx, ny)) {
          if (typeof navigator !== "undefined" && navigator.vibrate) {
            navigator.vibrate(12);
          }
          return;
        }
        const insideWafer = Math.hypot(nx, ny) <= 1.1;
        if (!insideWafer) return;
        if (this.sim.stage === "COAT") {
          this.sim.setSpinHolding(true);
          this.sim.tapSpinBoost();
        } else if (this.sim.stage === "EUV" && !this.sim.euvFiring) {
          this.draggingMask = true;
          this.lastPointerX = pointer.x;
          this.lastPointerY = pointer.y;
        } else if (this.sim.stage === "ETCH") {
          this.sim.toggleEtchOrNeutralize();
        } else if (this.sim.stage === "DOPING") {
          this.paintingIon = true;
          this.sim.tryImplantAt(nx, ny);
        }
      });
      this.input.on("pointermove", (pointer) => {
        if (this.sim.screen !== "playing" || this.sim.isModalOpen()) return;
        if (this.draggingMask && pointer.isDown && this.sim.stage === "EUV") {
          const dx = (pointer.x - this.lastPointerX) / this.waferRadius;
          const dy = (pointer.y - this.lastPointerY) / this.waferRadius;
          this.lastPointerX = pointer.x;
          this.lastPointerY = pointer.y;
          this.sim.nudgeMask(dx, dy);
        } else if (this.paintingIon && pointer.isDown && this.sim.stage === "DOPING") {
          const { nx, ny } = this.screenToNorm(pointer.x, pointer.y);
          this.sim.tryImplantAt(nx, ny);
        }
      });
      this.input.on("pointerup", () => {
        this.draggingMask = false;
        this.paintingIon = false;
        this.sim.setSpinHolding(false);
      });
      if (this.input.keyboard) {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyW = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W);
        this.keyA = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A);
        this.keyS = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S);
        this.keyD = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D);
      }
      this.onKeyDownBound = (ev) => {
        this.fabAudio.unlockAndStartBgm();
        if (this.sim.screen === "title" && (ev.code === "Space" || ev.code === "Enter")) {
          ev.preventDefault();
          this.sim.startNewSession(0);
          return;
        }
        if (this.sim.activeConcept && (ev.code === "Space" || ev.code === "Enter" || ev.code === "Escape")) {
          ev.preventDefault();
          this.sim.dismissConcept();
          return;
        }
        if (this.sim.screen !== "playing" || this.sim.isModalOpen()) return;
        if (ev.code === "Space" || ev.code === "Enter") {
          ev.preventDefault();
          if (this.sim.stage === "COAT") this.sim.tapSpinBoost();
          else if (this.sim.stage === "EUV") this.sim.fireEuvLaser();
          else if (this.sim.stage === "ETCH") this.sim.toggleEtchOrNeutralize();
        } else if (ev.code === "KeyH") {
          this.sim.activateHepa();
        } else if (ev.code === "Digit1") {
          this.sim.selectIon("N");
        } else if (ev.code === "Digit2") {
          this.sim.selectIon("P");
        }
      };
      window.addEventListener("keydown", this.onKeyDownBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) this.scale.off("resize", this.onResizeBound);
        if (this.onKeyDownBound) window.removeEventListener("keydown", this.onKeyDownBound);
      });
      this.hud.setReady(this.sim.save, this.fabAudio.isMuted());
    }
    spawnSparks(nx, ny, color) {
      for (let i = 0; i < 12; i++) {
        const a = Math.PI * 2 * i / 12 + Math.random() * 0.4;
        const spd = 0.25 + Math.random() * 0.45;
        this.sparks.push({
          nx,
          ny,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.2,
          color,
          size: 2.5 + Math.random() * 2.5
        });
      }
    }
    triggerHepaSweep() {
      this.hepaSweepProgress = 0;
    }
    layoutScene(w, h) {
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);
      const isShortLandscape = h < 460;
      const topReserve = isShortLandscape ? 58 : w < 640 ? 112 : 108;
      const bottomReserve = isShortLandscape ? 72 : w < 640 ? 152 : 140;
      const availH = Math.max(150, h - topReserve - bottomReserve);
      const availW = Math.max(150, w - 32);
      this.waferCx = w / 2;
      this.waferCy = topReserve + availH / 2;
      const chuckDiameter = Math.min(availW, availH) * 0.96;
      const chuckScale = chuckDiameter / 512;
      this.chuckImage.setPosition(this.waferCx, this.waferCy).setScale(chuckScale);
      this.waferRadius = chuckDiameter * (338 / 512) * 0.5 * 0.96;
    }
    screenToNorm(x, y) {
      return {
        nx: (x - this.waferCx) / this.waferRadius,
        ny: (y - this.waferCy) / this.waferRadius
      };
    }
    normToScreen(nx, ny) {
      return {
        x: this.waferCx + nx * this.waferRadius,
        y: this.waferCy + ny * this.waferRadius
      };
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      if (this.sim.screen === "playing" && !this.sim.isModalOpen() && this.sim.stage === "EUV" && !this.sim.euvFiring) {
        let mx = 0;
        let my = 0;
        if (this.cursors?.left.isDown || this.keyA?.isDown) mx -= 1;
        if (this.cursors?.right.isDown || this.keyD?.isDown) mx += 1;
        if (this.cursors?.up.isDown || this.keyW?.isDown) my -= 1;
        if (this.cursors?.down.isDown || this.keyS?.isDown) my += 1;
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        const pad = pads[0];
        if (pad) {
          if (Math.abs(pad.axes[0]) > 0.2) mx += pad.axes[0];
          if (Math.abs(pad.axes[1]) > 0.2) my += pad.axes[1];
          if (pad.buttons[0]?.pressed) this.sim.fireEuvLaser();
        }
        if (mx !== 0 || my !== 0) {
          const len = Math.hypot(mx, my) || 1;
          this.sim.nudgeMask(mx / len * dt * 0.42, my / len * dt * 0.42);
        }
      }
      this.sim.step(dt);
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += dt;
        s.nx += s.vx * dt;
        s.ny += s.vy * dt;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
        }
      }
      if (this.hepaSweepProgress >= 0) {
        this.hepaSweepProgress += dt * 2.1;
        if (this.hepaSweepProgress >= 1.2) {
          this.hepaSweepProgress = -1;
        }
      }
      this.renderWafer();
      this.hud.sync(this.sim.getSnapshot());
    }
    renderWafer() {
      const g = this.waferGfx;
      const ov = this.overlayGfx;
      g.clear();
      ov.clear();
      const shakePx = this.sim.seismicShake > 0 ? Math.sin(this.sim.elapsed * 48) * 3.5 * this.sim.seismicShake : 0;
      const cx = this.waferCx + shakePx;
      const cy = this.waferCy + shakePx * 0.5;
      const r = this.waferRadius;
      g.fillStyle(1253944, 1);
      g.fillCircle(cx, cy, r);
      const shimmerPhase = this.sim.elapsed * 0.9 + this.sim.waferSpinAngle * 0.3;
      const bandColors = [61695, 3718648, 11032055, 3003583];
      for (let i = 0; i < bandColors.length; i++) {
        const a0 = shimmerPhase + i * 1.45;
        g.lineStyle(r * 0.14, bandColors[i], 0.11);
        g.beginPath();
        g.arc(cx, cy, r * (0.48 + i * 0.11), a0, a0 + 1.15);
        g.strokePath();
      }
      g.lineStyle(2.5, 6220500, 0.75);
      g.strokeCircle(cx, cy, r);
      g.fillStyle(725276, 1);
      g.fillTriangle(cx - 10, cy + r + 2, cx + 10, cy + r + 2, cx, cy + r - 9);
      if (this.sim.stage === "COAT" && this.sim.coatProgress > 0) {
        const cr = r * Math.min(1, this.sim.coatProgress * 1.05);
        g.fillStyle(16756736, 0.24);
        g.fillCircle(cx, cy, cr);
        g.lineStyle(2, 16765286, 0.75);
        g.beginPath();
        g.arc(cx, cy, cr * 0.7, this.sim.waferSpinAngle, this.sim.waferSpinAngle + 2.4);
        g.strokePath();
      }
      const cellPx = this.sim.cellSizeNorm * r;
      const halfCell = cellPx * 0.5;
      for (const die of this.sim.dies) {
        const dx = cx + die.nx * r;
        const dy = cy + die.ny * r;
        let fillCol = 1715786;
        let fillAlpha = 0.88;
        let borderCol = 3718648;
        let borderAlpha = 0.45;
        if (die.defective) {
          fillCol = 3806236;
          borderCol = 16731471;
          borderAlpha = 0.9;
        } else if (die.implantedIon === "N") {
          fillCol = 740198;
          borderCol = 61695;
          borderAlpha = 0.95;
        } else if (die.implantedIon === "P") {
          fillCol = 3873630;
          borderCol = 12616956;
          borderAlpha = 0.95;
        } else if (die.etched) {
          fillCol = 1131082;
          borderCol = 3003583;
          borderAlpha = 0.85;
        } else if (die.exposed) {
          fillCol = 1981023;
          borderCol = 61695;
          borderAlpha = 0.8;
        } else if (die.coated > 0.15) {
          fillCol = 6044681;
          fillAlpha = 0.55 + die.coated * 0.35;
          borderCol = 16756736;
          borderAlpha = 0.75;
        } else if (die.layersCompleted > 0) {
          fillCol = 1456205;
          borderCol = 6220500;
          borderAlpha = 0.7;
        }
        g.fillStyle(fillCol, fillAlpha);
        g.fillRoundedRect(dx - halfCell, dy - halfCell, cellPx, cellPx, 3);
        g.lineStyle(1.4, borderCol, borderAlpha);
        g.strokeRoundedRect(dx - halfCell, dy - halfCell, cellPx, cellPx, 3);
        if (!die.defective && (die.exposed || die.etched || die.layersCompleted > 0)) {
          const traceCol = die.implantedIon === "N" ? 61695 : die.implantedIon === "P" ? 12616956 : 3718648;
          g.lineStyle(1, traceCol, 0.55);
          g.beginPath();
          g.moveTo(dx - halfCell * 0.65, dy - halfCell * 0.25);
          g.lineTo(dx + halfCell * 0.2, dy - halfCell * 0.25);
          g.lineTo(dx + halfCell * 0.2, dy + halfCell * 0.35);
          g.moveTo(dx - halfCell * 0.3, dy + halfCell * 0.45);
          g.lineTo(dx + halfCell * 0.65, dy + halfCell * 0.45);
          g.strokePath();
        }
        if (die.defective) {
          g.lineStyle(2, 16731471, 0.9);
          g.beginPath();
          g.moveTo(dx - halfCell * 0.45, dy - halfCell * 0.45);
          g.lineTo(dx + halfCell * 0.45, dy + halfCell * 0.45);
          g.moveTo(dx + halfCell * 0.45, dy - halfCell * 0.45);
          g.lineTo(dx - halfCell * 0.45, dy + halfCell * 0.45);
          g.strokePath();
        }
        if (this.sim.stage === "DOPING" && !die.defective && die.requiredIon && !die.implantedIon) {
          const pulse = 0.55 + Math.sin(this.sim.elapsed * 6 + die.id) * 0.35;
          const targetCol = die.requiredIon === "N" ? 61695 : 12616956;
          ov.lineStyle(2.4, targetCol, pulse);
          ov.strokeRoundedRect(dx - halfCell - 1.5, dy - halfCell - 1.5, cellPx + 3, cellPx + 3, 4);
          ov.fillStyle(targetCol, pulse);
          ov.fillCircle(dx, dy, Math.max(3, cellPx * 0.14));
        }
      }
      if (this.sim.stage === "EUV") {
        const tolPx = this.sim.currentOrder.euvTolerance * r;
        ov.lineStyle(1.8, 16756736, 0.75);
        ov.strokeCircle(cx, cy, tolPx);
        ov.beginPath();
        ov.moveTo(cx - 16, cy);
        ov.lineTo(cx + 16, cy);
        ov.moveTo(cx, cy - 16);
        ov.lineTo(cx, cy + 16);
        ov.strokePath();
        const mx = cx + this.sim.maskOffsetX * r;
        const my = cy + this.sim.maskOffsetY * r;
        const maskCol = this.sim.maskAligned ? 3462041 : 61695;
        ov.lineStyle(2.2, maskCol, 0.85);
        ov.strokeCircle(mx, my, r * 0.88);
        ov.lineStyle(1.2, maskCol, 0.32);
        for (let i = -2; i <= 2; i++) {
          const off = i * r * 0.28;
          ov.beginPath();
          ov.moveTo(mx - r * 0.72, my + off);
          ov.lineTo(mx + r * 0.72, my + off);
          ov.moveTo(mx + off, my - r * 0.72);
          ov.lineTo(mx + off, my + r * 0.72);
          ov.strokePath();
        }
        ov.lineStyle(2.5, maskCol, 0.95);
        ov.beginPath();
        ov.moveTo(mx - 14, my - 14);
        ov.lineTo(mx + 14, my + 14);
        ov.moveTo(mx + 14, my - 14);
        ov.lineTo(mx - 14, my + 14);
        ov.strokePath();
        if (this.sim.euvFiring) {
          const sy = cy - r + this.sim.euvSweep * r * 2;
          ov.fillStyle(61695, 0.22);
          ov.fillRect(cx - r, sy - 16, r * 2, 32);
          ov.lineStyle(3.5, 12616956, 0.95);
          ov.beginPath();
          ov.moveTo(cx - r, sy);
          ov.lineTo(cx + r, sy);
          ov.strokePath();
        }
      } else if (this.sim.stage === "ETCH" && this.sim.etchActive) {
        const danger = this.sim.etchDepth > 0.96;
        const bathCol = danger ? 16731471 : 3003583;
        ov.fillStyle(bathCol, 0.18 + Math.min(0.2, this.sim.etchDepth * 0.16));
        ov.fillCircle(cx, cy, r * 0.98);
        for (let i = 0; i < 14; i++) {
          const a = i * 1.7 + this.sim.elapsed * 1.3;
          const rad = (i * 37 + this.sim.elapsed * 45) % 85 / 100 * r;
          const bx = cx + Math.cos(a) * rad;
          const by = cy + Math.sin(a) * rad;
          ov.lineStyle(1.4, bathCol, 0.65);
          ov.strokeCircle(bx, by, 3 + i % 4);
        }
      } else if (this.sim.stage === "INSPECT") {
        const sx = cx - r + this.sim.inspectProgress * r * 2;
        ov.fillStyle(3462041, 0.2);
        ov.fillRect(sx - 12, cy - r, 24, r * 2);
        ov.lineStyle(3, 3462041, 0.95);
        ov.beginPath();
        ov.moveTo(sx, cy - r);
        ov.lineTo(sx, cy + r);
        ov.strokePath();
      }
      for (const p of this.sim.dust) {
        const pos = this.normToScreen(p.nx, p.ny);
        const pr = Math.max(7, p.radius * r * 0.9);
        const pulse = 0.65 + Math.sin(this.sim.elapsed * 8 + p.id) * 0.3;
        ov.lineStyle(1.8, 16731471, pulse);
        ov.strokeCircle(pos.x, pos.y, pr + 4);
        ov.fillStyle(16756736, 0.92);
        ov.fillCircle(pos.x, pos.y, pr * 0.55);
        ov.fillStyle(16777215, 0.9);
        ov.fillCircle(pos.x - 1.5, pos.y - 1.5, pr * 0.22);
      }
      if (this.hepaSweepProgress >= 0) {
        const hx = cx - r * 1.2 + this.hepaSweepProgress * r * 2.4;
        ov.fillStyle(61695, 0.16);
        ov.fillRect(hx - 24, cy - r * 1.15, 48, r * 2.3);
        ov.lineStyle(3, 61695, 0.85);
        ov.beginPath();
        ov.moveTo(hx, cy - r * 1.15);
        ov.lineTo(hx, cy + r * 1.15);
        ov.strokePath();
      }
      for (const s of this.sparks) {
        const pos = this.normToScreen(s.nx, s.ny);
        const alpha = 1 - s.life / s.maxLife;
        ov.fillStyle(s.color, alpha);
        ov.fillCircle(pos.x, pos.y, s.size * alpha);
      }
    }
    advanceOrderFromSummary() {
      const nextIdx = (this.sim.orderIndex + 1) % ORDERS.length;
      this.sim.startOrder(nextIdx);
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

  // src/sound.ts
  var FabAudio = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    lastSpinBeep = 0;
    lastEtchFizz = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "swf_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      try {
        const res = await this.audio.load({
          cleanroom_bgm: "assets/audio/cleanroom_bgm.mp3"
        });
        this.bgmLoaded = res.loaded.includes("cleanroom_bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("cleanroom_bgm", { loop: true, volume: 0.35, fadeMs: 600 });
      }
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    getCtx() {
      if (this.audio.isMuted()) return null;
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || ctx.state !== "running") return null;
      return { ctx, out };
    }
    playClick() {
      const g = this.getCtx();
      if (!g) return;
      const now = g.ctx.currentTime;
      const osc = g.ctx.createOscillator();
      const gain = g.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.045);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.055);
      osc.connect(gain);
      gain.connect(g.out);
      osc.start(now);
      osc.stop(now + 0.06);
    }
    playSpinTick(progress) {
      const g = this.getCtx();
      if (!g) return;
      const now = g.ctx.currentTime;
      if (now - this.lastSpinBeep < 0.09) return;
      this.lastSpinBeep = now;
      const osc = g.ctx.createOscillator();
      const gain = g.ctx.createGain();
      osc.type = "sine";
      const baseFreq = 240 + progress * 460;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.12, now + 0.08);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.09);
      osc.connect(gain);
      gain.connect(g.out);
      osc.start(now);
      osc.stop(now + 0.095);
    }
    playAlignLock() {
      const g = this.getCtx();
      if (!g) return;
      const now = g.ctx.currentTime;
      [660, 990].forEach((freq, idx) => {
        const osc = g.ctx.createOscillator();
        const gain = g.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.045);
        gain.gain.setValueAtTime(0.16, now + idx * 0.045);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + idx * 0.045 + 0.14);
        osc.connect(gain);
        gain.connect(g.out);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.15);
      });
    }
    playEuvFire() {
      const g = this.getCtx();
      if (!g) return;
      const now = g.ctx.currentTime;
      const osc1 = g.ctx.createOscillator();
      const osc2 = g.ctx.createOscillator();
      const gain = g.ctx.createGain();
      osc1.type = "sawtooth";
      osc2.type = "sine";
      osc1.frequency.setValueAtTime(220, now);
      osc1.frequency.exponentialRampToValueAtTime(880, now + 0.55);
      osc2.frequency.setValueAtTime(440, now);
      osc2.frequency.exponentialRampToValueAtTime(1760, now + 0.55);
      const filter = g.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(2800, now + 0.55);
      filter.Q.value = 3;
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.72);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(g.out);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.75);
      osc2.stop(now + 0.75);
    }
    playEtchFizz() {
      const g = this.getCtx();
      if (!g) return;
      const now = g.ctx.currentTime;
      if (now - this.lastEtchFizz < 0.12) return;
      this.lastEtchFizz = now;
      const bufferSize = Math.floor(g.ctx.sampleRate * 0.1);
      const buffer = g.ctx.createBuffer(1, bufferSize, g.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.5;
      }
      const noise = g.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = g.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 2600 + Math.random() * 1200;
      const gain = g.ctx.createGain();
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.1);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(g.out);
      noise.start(now);
    }
    playNeutralize(perfect) {
      const g = this.getCtx();
      if (!g) return;
      const now = g.ctx.currentTime;
      const notes = perfect ? [523.25, 659.25, 783.99, 1046.5] : [310, 230];
      notes.forEach((freq, i) => {
        const osc = g.ctx.createOscillator();
        const gain = g.ctx.createGain();
        osc.type = perfect ? "sine" : "sawtooth";
        osc.frequency.setValueAtTime(freq, now + i * 0.055);
        gain.gain.setValueAtTime(perfect ? 0.16 : 0.14, now + i * 0.055);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + i * 0.055 + 0.22);
        osc.connect(gain);
        gain.connect(g.out);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.24);
      });
    }
    playIonZap(type, correct) {
      const g = this.getCtx();
      if (!g) return;
      const now = g.ctx.currentTime;
      const osc = g.ctx.createOscillator();
      const gain = g.ctx.createGain();
      if (!correct) {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.linearRampToValueAtTime(115, now + 0.18);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.2);
        osc.connect(gain);
        gain.connect(g.out);
        osc.start(now);
        osc.stop(now + 0.21);
        return;
      }
      osc.type = "sine";
      const startFreq = type === "N" ? 880 : 620;
      const endFreq = type === "N" ? 1320 : 930;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.09);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.12);
      osc.connect(gain);
      gain.connect(g.out);
      osc.start(now);
      osc.stop(now + 0.13);
    }
    playDustZap() {
      const g = this.getCtx();
      if (!g) return;
      const now = g.ctx.currentTime;
      const osc = g.ctx.createOscillator();
      const gain = g.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(1450, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.08);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.09);
      osc.connect(gain);
      gain.connect(g.out);
      osc.start(now);
      osc.stop(now + 0.1);
    }
    playHepaSweep() {
      const g = this.getCtx();
      if (!g) return;
      const now = g.ctx.currentTime;
      const bufferSize = Math.floor(g.ctx.sampleRate * 0.45);
      const buffer = g.ctx.createBuffer(1, bufferSize, g.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = g.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = g.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(2200, now + 0.22);
      filter.frequency.exponentialRampToValueAtTime(600, now + 0.45);
      filter.Q.value = 1.6;
      const gain = g.ctx.createGain();
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.1);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.45);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(g.out);
      noise.start(now);
    }
    playAlert() {
      const g = this.getCtx();
      if (!g) return;
      const now = g.ctx.currentTime;
      [520, 420].forEach((freq, idx) => {
        const osc = g.ctx.createOscillator();
        const gain = g.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.15, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + idx * 0.12 + 0.1);
        osc.connect(gain);
        gain.connect(g.out);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.11);
      });
    }
    playYieldChime(passed) {
      const g = this.getCtx();
      if (!g) return;
      const now = g.ctx.currentTime;
      const chord = passed ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [392, 349.23, 293.66];
      chord.forEach((freq, i) => {
        const osc = g.ctx.createOscillator();
        const gain = g.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.17, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + i * 0.08 + 0.42);
        osc.connect(gain);
        gain.connect(g.out);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.45);
      });
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/wafer.ts
  var WaferSimulation = class {
    screen = "title";
    score = 0;
    lives = 3;
    orderIndex = 0;
    layerIndex = 0;
    stage = "COAT";
    dies = [];
    dust = [];
    nextDustId = 1;
    // Stage 1: Spin-coat photoresist
    coatProgress = 0;
    // 0..1
    spinHolding = false;
    waferSpinAngle = 0;
    // Stage 2: EUV Mask alignment & laser sweep
    maskOffsetX = 0;
    maskOffsetY = 0;
    maskAligned = false;
    wasAligned = false;
    euvFiring = false;
    euvSweep = 0;
    // 0..1
    // Stage 3: Chemical Etching & Neutralization
    etchActive = false;
    etchDepth = 0;
    // 0..1.15
    etchNeutralized = false;
    // Stage 4: N/P Ion Doping
    selectedIon = "N";
    dopingDone = 0;
    dopingTotal = 0;
    // Stage 5: Inspection
    inspectProgress = 0;
    // 0..1
    // Cleanroom Hazards & Tools
    hepaCooldown = 0;
    hepaMaxCooldown = 7;
    thermalTemp = 21;
    thermalAlert = false;
    pressureKpa = 101.3;
    pressureAlert = false;
    seismicShake = 0;
    seismicTimer = 4.5;
    dustSpawnAcc = 0;
    thermalDriftAngle = 0;
    // Educational & UI state
    save = structuredClone(DEFAULT_SAVE);
    activeConcept = null;
    conceptQueue = [];
    summary = null;
    paused = false;
    elapsed = 0;
    callbacks;
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.buildWaferGrid(ORDERS[0]);
    }
    hydrateSave(loaded) {
      if (!loaded || typeof loaded !== "object") return;
      this.save = {
        ...structuredClone(DEFAULT_SAVE),
        ...loaded,
        highestOrderUnlocked: Number.isFinite(loaded.highestOrderUnlocked) ? Math.max(0, Math.min(ORDERS.length - 1, loaded.highestOrderUnlocked)) : 0,
        ordersCleared: Number.isFinite(loaded.ordersCleared) ? loaded.ordersCleared : 0,
        bestYieldPct: Number.isFinite(loaded.bestYieldPct) ? loaded.bestYieldPct : 0,
        highScore: Number.isFinite(loaded.highScore) ? loaded.highScore : 0,
        seenConcepts: Array.isArray(loaded.seenConcepts) ? [...loaded.seenConcepts] : []
      };
    }
    get currentOrder() {
      return ORDERS[Math.max(0, Math.min(ORDERS.length - 1, this.orderIndex))];
    }
    startNewSession(orderIdx = 0) {
      this.orderIndex = Math.max(0, Math.min(ORDERS.length - 1, orderIdx));
      this.score = 0;
      this.lives = 3;
      this.screen = "playing";
      this.startOrder(this.orderIndex);
    }
    startOrder(orderIdx) {
      this.orderIndex = Math.max(0, Math.min(ORDERS.length - 1, orderIdx));
      this.layerIndex = 0;
      this.screen = "playing";
      this.summary = null;
      this.dust = [];
      this.dustSpawnAcc = 0;
      this.hepaMaxCooldown = this.orderIndex >= 3 ? 4.5 : 7;
      this.hepaCooldown = 0;
      this.thermalTemp = 21;
      this.thermalAlert = false;
      this.pressureKpa = 101.3;
      this.pressureAlert = false;
      this.seismicShake = 0;
      this.seismicTimer = 4;
      this.buildWaferGrid(this.currentOrder);
      this.enterStage("COAT");
      if (this.orderIndex === 0) {
        this.enqueueConcept("coat");
      } else if (this.orderIndex === 1) {
        this.enqueueConcept("thermal");
      } else if (this.orderIndex === 2) {
        this.enqueueConcept("seismic");
      } else if (this.orderIndex === 3) {
        this.enqueueConcept("finfet");
      }
    }
    buildWaferGrid(order) {
      const n = order.gridSize;
      const cellStep = 1.62 / n;
      const dies = [];
      let id = 0;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const nx = (c - (n - 1) / 2) * cellStep;
          const ny = (r - (n - 1) / 2) * cellStep;
          const dist = Math.hypot(nx, ny);
          if (dist <= 0.84) {
            dies.push({
              id: id++,
              row: r,
              col: c,
              nx,
              ny,
              coated: 0,
              exposed: false,
              etched: false,
              requiredIon: null,
              implantedIon: null,
              layersCompleted: 0,
              defective: false,
              defectReason: null
            });
          }
        }
      }
      this.dies = dies;
    }
    get cellSizeNorm() {
      return 1.62 / this.currentOrder.gridSize * 0.86;
    }
    enqueueConcept(id) {
      const entry = CONCEPTS[id];
      if (!entry) return;
      if (this.save.seenConcepts.includes(id)) return;
      this.save.seenConcepts.push(id);
      this.callbacks.onSaveChanged?.(this.save);
      if (!this.activeConcept) {
        this.activeConcept = entry;
      } else {
        this.conceptQueue.push(entry);
      }
    }
    dismissConcept() {
      this.callbacks.onSound?.("click");
      this.activeConcept = this.conceptQueue.shift() ?? null;
    }
    enterStage(next) {
      this.stage = next;
      this.spinHolding = false;
      if (next === "COAT") {
        this.coatProgress = 0;
        for (const d of this.dies) {
          d.coated = 0;
          d.exposed = false;
          d.etched = false;
          d.requiredIon = null;
          d.implantedIon = null;
        }
      } else if (next === "EUV") {
        const angle = 0.65 + this.layerIndex * 2.1 + this.orderIndex * 1.1;
        const dist = 0.24 + this.orderIndex * 0.03;
        this.maskOffsetX = Math.cos(angle) * dist;
        this.maskOffsetY = Math.sin(angle) * dist;
        this.maskAligned = false;
        this.wasAligned = false;
        this.euvFiring = false;
        this.euvSweep = 0;
        this.enqueueConcept("euv");
      } else if (next === "ETCH") {
        this.etchActive = false;
        this.etchDepth = 0;
        this.etchNeutralized = false;
        this.enqueueConcept("etch");
      } else if (next === "DOPING") {
        this.assignDopingTargets();
        this.selectedIon = "N";
        this.enqueueConcept("doping");
      } else if (next === "INSPECT") {
        this.inspectProgress = 0;
      }
    }
    assignDopingTargets() {
      const healthy = this.dies.filter((d) => !d.defective);
      const n = this.currentOrder.gridSize;
      let total = 0;
      for (const d of this.dies) {
        d.requiredIon = null;
        d.implantedIon = null;
      }
      const targetCount = Math.min(healthy.length, this.orderIndex >= 2 ? 10 : 8);
      const candidates = healthy.filter((d) => {
        if (this.layerIndex % 2 === 0) {
          return (d.row + d.col) % 2 === 0;
        }
        return d.row === Math.floor(n / 2) - 1 || d.row === Math.floor(n / 2);
      });
      const pool = candidates.length >= 6 ? candidates : healthy;
      for (let i = 0; i < Math.min(targetCount, pool.length); i++) {
        const cell = pool[i];
        cell.requiredIon = i % 2 === 0 ? "N" : "P";
        total++;
      }
      this.dopingDone = 0;
      this.dopingTotal = total;
    }
    // ---- Player Actions ----
    setSpinHolding(holding) {
      if (this.screen !== "playing" || this.stage !== "COAT" || this.isModalOpen()) {
        this.spinHolding = false;
        return;
      }
      this.spinHolding = holding;
    }
    tapSpinBoost() {
      if (this.screen !== "playing" || this.stage !== "COAT" || this.isModalOpen()) return;
      this.advanceCoat(0.24);
    }
    advanceCoat(amount) {
      this.coatProgress = Math.min(1, this.coatProgress + amount);
      this.waferSpinAngle += amount * 14;
      this.callbacks.onSound?.("spin", this.coatProgress);
      for (const d of this.dies) {
        const radial = Math.hypot(d.nx, d.ny);
        d.coated = Math.max(0, Math.min(1, this.coatProgress * 1.35 - radial * 0.35));
      }
      if (this.coatProgress >= 1) {
        this.spinHolding = false;
        this.score += 50;
        this.enterStage("EUV");
      }
    }
    nudgeMask(dx, dy) {
      if (this.screen !== "playing" || this.stage !== "EUV" || this.euvFiring || this.isModalOpen()) return;
      this.maskOffsetX = Math.max(-0.45, Math.min(0.45, this.maskOffsetX + dx));
      this.maskOffsetY = Math.max(-0.45, Math.min(0.45, this.maskOffsetY + dy));
      this.updateAlignmentState();
    }
    updateAlignmentState() {
      const err = Math.hypot(this.maskOffsetX, this.maskOffsetY);
      this.maskAligned = err <= this.currentOrder.euvTolerance;
      if (this.maskAligned && !this.wasAligned) {
        this.callbacks.onSound?.("alignLock");
      }
      this.wasAligned = this.maskAligned;
    }
    fireEuvLaser() {
      if (this.screen !== "playing" || this.stage !== "EUV" || this.euvFiring || this.isModalOpen()) return;
      this.euvFiring = true;
      this.euvSweep = 0;
      this.callbacks.onSound?.("euvFire");
      const err = Math.hypot(this.maskOffsetX, this.maskOffsetY);
      const tol = this.currentOrder.euvTolerance;
      if (err > tol) {
        const ruinCount = err > tol * 2.2 ? 5 : 2;
        const healthy = this.dies.filter((d) => !d.defective);
        for (let i = 0; i < Math.min(ruinCount, healthy.length); i++) {
          const idx = i * 5 % healthy.length;
          healthy[idx].defective = true;
          healthy[idx].defectReason = "EUV Mask Misalignment";
        }
      } else {
        this.score += 120;
      }
      for (const p of this.dust) {
        if (Math.hypot(p.nx, p.ny) <= 0.94) {
          const hitDie = this.findNearestDie(p.nx, p.ny);
          if (hitDie && !hitDie.defective) {
            hitDie.defective = true;
            hitDie.defectReason = "Dust Particle Shadow";
            this.callbacks.onSpark?.(hitDie.nx, hitDie.ny, 16731471);
          }
        }
      }
    }
    toggleEtchOrNeutralize() {
      if (this.screen !== "playing" || this.stage !== "ETCH" || this.isModalOpen()) return;
      if (!this.etchActive && !this.etchNeutralized) {
        this.etchActive = true;
        this.callbacks.onSound?.("click");
        return;
      }
      if (this.etchActive) {
        this.etchActive = false;
        this.etchNeutralized = true;
        const perfect = this.etchDepth >= 0.72 && this.etchDepth <= 0.96;
        if (perfect) {
          this.callbacks.onSound?.("neutralizeGood");
          this.score += 120;
          for (const d of this.dies) {
            if (!d.defective) d.etched = true;
          }
        } else {
          this.callbacks.onSound?.("neutralizeBad");
          const healthy = this.dies.filter((d) => !d.defective);
          const damage = this.etchDepth > 0.96 ? 4 : 2;
          for (let i = 0; i < Math.min(damage, healthy.length); i++) {
            healthy[i].defective = true;
            healthy[i].defectReason = this.etchDepth > 0.96 ? "Acid Over-Etch" : "Incomplete Etch";
          }
          for (const d of this.dies) {
            if (!d.defective) d.etched = true;
          }
        }
        this.enterStage("DOPING");
      }
    }
    selectIon(type) {
      this.selectedIon = type;
      this.callbacks.onSound?.("click");
    }
    tryImplantAt(nx, ny) {
      if (this.screen !== "playing" || this.stage !== "DOPING" || this.isModalOpen()) return false;
      const die = this.findDieAt(nx, ny);
      if (!die || die.defective || !die.requiredIon || die.implantedIon) return false;
      if (die.requiredIon === this.selectedIon) {
        die.implantedIon = this.selectedIon;
        this.dopingDone++;
        this.score += 35;
        this.callbacks.onSound?.(this.selectedIon === "N" ? "ionN" : "ionP");
        this.callbacks.onSpark?.(die.nx, die.ny, this.selectedIon === "N" ? 61695 : 12616956);
      } else {
        die.defective = true;
        die.defectReason = `Wrong Ion (${this.selectedIon}-Type in ${die.requiredIon}-Zone)`;
        this.dopingDone++;
        this.callbacks.onSound?.("ionBad");
        this.callbacks.onSpark?.(die.nx, die.ny, 16731471);
      }
      if (this.dopingDone >= this.dopingTotal) {
        this.completeLayer();
      }
      return true;
    }
    completeLayer() {
      for (const d of this.dies) {
        if (!d.defective) d.layersCompleted++;
      }
      this.layerIndex++;
      if (this.layerIndex < this.currentOrder.layers) {
        this.enterStage("COAT");
      } else {
        this.enterStage("INSPECT");
      }
    }
    tryZapDustAt(nx, ny) {
      if (this.screen !== "playing" || this.isModalOpen()) return false;
      let bestIdx = -1;
      let bestDist = 0.14;
      for (let i = 0; i < this.dust.length; i++) {
        const d = Math.hypot(this.dust[i].nx - nx, this.dust[i].ny - ny);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) {
        const removed = this.dust.splice(bestIdx, 1)[0];
        this.score += 15;
        this.callbacks.onSound?.("dustZap");
        this.callbacks.onSpark?.(removed.nx, removed.ny, 16756736);
        return true;
      }
      return false;
    }
    activateHepa() {
      if (this.screen !== "playing" || this.hepaCooldown > 0 || this.isModalOpen()) return false;
      this.hepaCooldown = this.hepaMaxCooldown;
      const cleared = this.dust.length;
      this.dust = [];
      this.score += cleared * 10;
      this.callbacks.onSound?.("hepa");
      this.callbacks.onHepaEffect?.();
      return true;
    }
    stabilizeThermal() {
      if (this.screen !== "playing") return;
      this.thermalTemp = 21;
      this.thermalAlert = false;
      this.score += 25;
      this.callbacks.onSound?.("click");
    }
    sealChamberPressure() {
      if (this.screen !== "playing") return;
      this.pressureKpa = 101.3;
      this.pressureAlert = false;
      this.score += 25;
      this.callbacks.onSound?.("click");
    }
    isModalOpen() {
      return this.activeConcept !== null || this.summary !== null;
    }
    // ---- Deterministic Update Loop ----
    step(dt) {
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      this.elapsed += clampedDt;
      if (this.screen === "title") {
        this.waferSpinAngle += clampedDt * 0.25;
        return;
      }
      if (this.paused || this.isModalOpen() || this.screen !== "playing") {
        return;
      }
      if (this.hepaCooldown > 0) {
        this.hepaCooldown = Math.max(0, this.hepaCooldown - clampedDt);
      }
      if (this.stage === "COAT" && this.spinHolding) {
        this.advanceCoat(clampedDt * 0.62);
      }
      if (this.stage === "EUV") {
        if (this.euvFiring) {
          this.euvSweep += clampedDt * 1.45;
          if (this.euvSweep >= 1) {
            this.euvFiring = false;
            for (const d of this.dies) {
              if (!d.defective) d.exposed = true;
            }
            this.enterStage("ETCH");
          }
        } else {
          if (this.currentOrder.thermalDrift) {
            this.thermalTemp += clampedDt * 0.14;
            if (this.thermalTemp >= 22 && !this.thermalAlert) {
              this.thermalAlert = true;
              this.callbacks.onSound?.("alert");
            }
            const driftMag = this.thermalAlert ? 0.042 : 0.015;
            this.thermalDriftAngle += clampedDt * 0.7;
            this.maskOffsetX = Math.max(-0.45, Math.min(0.45, this.maskOffsetX + Math.cos(this.thermalDriftAngle) * driftMag * clampedDt));
            this.maskOffsetY = Math.max(-0.45, Math.min(0.45, this.maskOffsetY + Math.sin(this.thermalDriftAngle) * driftMag * clampedDt));
          }
          if (this.currentOrder.seismicJitter) {
            this.seismicTimer -= clampedDt;
            if (this.seismicTimer <= 0) {
              this.seismicShake = 1;
              this.seismicTimer = 5.5 + this.elapsed % 2;
              this.callbacks.onSound?.("alert");
            }
            if (this.seismicShake > 0) {
              this.seismicShake = Math.max(0, this.seismicShake - clampedDt * 1.2);
              const jx = Math.sin(this.elapsed * 42) * 0.016 * this.seismicShake;
              const jy = Math.cos(this.elapsed * 37) * 0.016 * this.seismicShake;
              this.maskOffsetX = Math.max(-0.45, Math.min(0.45, this.maskOffsetX + jx * clampedDt * 8));
              this.maskOffsetY = Math.max(-0.45, Math.min(0.45, this.maskOffsetY + jy * clampedDt * 8));
            }
          }
          this.updateAlignmentState();
        }
      }
      if (this.stage === "ETCH" && this.etchActive) {
        this.etchDepth += clampedDt * 0.34;
        this.callbacks.onSound?.("etchFizz");
        if (this.etchDepth >= 1.12) {
          this.toggleEtchOrNeutralize();
        }
      }
      if (this.stage === "INSPECT") {
        this.inspectProgress += clampedDt * 0.9;
        if (this.inspectProgress >= 1) {
          this.finalizeOrderSummary();
        }
        return;
      }
      if (this.currentOrder.pressureHazard) {
        this.pressureKpa -= clampedDt * 0.28;
        if (this.pressureKpa <= 98.5 && !this.pressureAlert) {
          this.pressureAlert = true;
          this.callbacks.onSound?.("alert");
        }
      }
      const effectiveDustRate = this.currentOrder.dustRate * (this.pressureAlert ? 2.1 : 1);
      this.dustSpawnAcc += effectiveDustRate * clampedDt;
      if (this.dustSpawnAcc >= 1 && this.dust.length < 7) {
        this.dustSpawnAcc -= 1;
        this.spawnDustParticle();
      }
      for (const p of this.dust) {
        p.age += clampedDt;
        if (!p.settled) {
          p.nx += p.vx * clampedDt;
          p.ny += p.vy * clampedDt;
          if (Math.hypot(p.nx, p.ny) <= 0.72 && p.age > 2.2) {
            p.settled = true;
            p.vx *= 0.1;
            p.vy *= 0.1;
          }
        }
        if (Math.hypot(p.nx, p.ny) > 1.38) {
          p.vx = -p.nx * 0.18;
          p.vy = -p.ny * 0.18;
        }
      }
    }
    spawnDustParticle() {
      const angle = this.nextDustId * 2.39996 % (Math.PI * 2);
      const r = 1.18;
      const nx = Math.cos(angle) * r;
      const ny = Math.sin(angle) * r;
      const targetX = Math.cos(angle + 2.4) * 0.35;
      const targetY = Math.sin(angle + 2.4) * 0.35;
      const speed = 0.18 + this.orderIndex * 0.03;
      const dx = targetX - nx;
      const dy = targetY - ny;
      const len = Math.hypot(dx, dy) || 1;
      this.dust.push({
        id: this.nextDustId++,
        nx,
        ny,
        vx: dx / len * speed,
        vy: dy / len * speed,
        radius: 0.055,
        settled: false,
        age: 0
      });
      if (this.orderIndex === 0) {
        this.enqueueConcept("dust");
      }
    }
    finalizeOrderSummary() {
      const total = this.dies.length;
      const good = this.dies.filter((d) => !d.defective).length;
      const yieldPct = total > 0 ? Math.round(good / total * 100) : 0;
      const order = this.currentOrder;
      const passed = yieldPct >= order.minYieldPct;
      let grade = "FAIL";
      if (passed) {
        if (yieldPct >= 95) grade = "S";
        else if (yieldPct >= 85) grade = "A";
        else if (yieldPct >= 75) grade = "B";
        else grade = "C";
      }
      const bonus = Math.round(yieldPct * 5);
      if (passed) {
        this.score += bonus;
        this.save.bestYieldPct = Math.max(this.save.bestYieldPct, yieldPct);
        this.save.highScore = Math.max(this.save.highScore, this.score);
        this.save.ordersCleared = Math.max(this.save.ordersCleared, this.orderIndex + 1);
        this.save.highestOrderUnlocked = Math.min(
          ORDERS.length - 1,
          Math.max(this.save.highestOrderUnlocked, this.orderIndex + 1)
        );
        this.callbacks.onSaveChanged?.(this.save);
      } else {
        this.lives = Math.max(0, this.lives - 1);
        if (this.lives <= 0) {
          this.screen = "gameover";
        }
      }
      this.callbacks.onSound?.(passed ? "yieldPass" : "yieldFail");
      const feedback = passed ? yieldPct >= 95 ? "Incredible cleanroom precision! Almost every single silicon die on this wafer passed nanoscale quality control!" : `Great fabrication run! ${good} out of ${total} microprocessor dies are fully functional and ready for packaging.` : `Yield dropped below the ${order.minYieldPct}% foundry target. Zap cleanroom dust before EUV exposure and neutralize etchant right in the green zone!`;
      this.summary = {
        orderId: order.id,
        orderName: order.name,
        goodDies: good,
        totalDies: total,
        yieldPct,
        grade,
        passed,
        scoreEarned: bonus,
        unlockTool: passed ? order.unlockTool : null,
        unlockDescription: passed ? order.unlockDescription : null,
        feedback
      };
    }
    findDieAt(nx, ny) {
      const half = this.cellSizeNorm * 0.56;
      for (const d of this.dies) {
        if (Math.abs(nx - d.nx) <= half && Math.abs(ny - d.ny) <= half) {
          return d;
        }
      }
      return null;
    }
    findNearestDie(nx, ny) {
      let best = null;
      let bestD = 0.25;
      for (const d of this.dies) {
        const dist = Math.hypot(nx - d.nx, ny - d.ny);
        if (dist < bestD) {
          bestD = dist;
          best = d;
        }
      }
      return best;
    }
    getMentorTip() {
      if (this.dust.length > 0 && this.stage === "EUV") {
        return `<strong>Aria:</strong> ${this.dust.length} dust particle${this.dust.length > 1 ? "s" : ""} detected! Tap dust to zap or fire HEPA before exposing EUV!`;
      }
      if (this.thermalAlert) {
        return "<strong>Aria:</strong> Thermal drift alert! Click the flashing <strong>Thermal</strong> gauge at the top to cool the wafer!";
      }
      if (this.pressureAlert) {
        return "<strong>Aria:</strong> Chamber pressure dropping! Click the flashing <strong>Pressure</strong> gauge to re-seal!";
      }
      switch (this.stage) {
        case "COAT":
          return "<strong>Aria:</strong> Hold <strong>SPIN COAT</strong> (or hold/tap the wafer) to spread golden photoresist across all dies.";
        case "EUV":
          return this.maskAligned ? "<strong>Aria:</strong> Photomask LOCKED! Check dust is 0, then hit <strong>FIRE EUV LASER</strong>!" : "<strong>Aria:</strong> Drag on the wafer (or use arrows) to align the cyan crosshairs onto the wafer center.";
        case "ETCH":
          return this.etchActive ? "<strong>Aria:</strong> Watch the Etch Depth bar \u2014 hit <strong>NEUTRALIZE ACID</strong> right inside the green target zone!" : "<strong>Aria:</strong> Press <strong>START ETCH BATH</strong> to carve nanoscale circuit trenches into the silicon.";
        case "DOPING":
          return `<strong>Aria:</strong> Select <strong>N-ION (Cyan)</strong> or <strong>P-ION (Violet)</strong> and tap matching glowing dies (${this.dopingDone}/${this.dopingTotal}).`;
        case "INSPECT":
          return "<strong>Aria:</strong> Scanning completed silicon wafer for functional microprocessor die yield...";
      }
    }
    getSnapshot() {
      const total = this.dies.length;
      const good = this.dies.filter((d) => !d.defective).length;
      const yieldPct = total > 0 ? Math.round(good / total * 100) : 100;
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        player: {
          orderIndex: this.orderIndex,
          layerIndex: this.layerIndex,
          stage: this.stage,
          maskOffsetX: Number(this.maskOffsetX.toFixed(3)),
          maskOffsetY: Number(this.maskOffsetY.toFixed(3)),
          yieldPct
        },
        order: this.currentOrder,
        stage: this.stage,
        layerIndex: this.layerIndex,
        coatProgress: this.coatProgress,
        maskOffsetX: this.maskOffsetX,
        maskOffsetY: this.maskOffsetY,
        maskAligned: this.maskAligned,
        euvFiring: this.euvFiring,
        euvSweep: this.euvSweep,
        etchActive: this.etchActive,
        etchDepth: this.etchDepth,
        etchNeutralized: this.etchNeutralized,
        selectedIon: this.selectedIon,
        dopingDone: this.dopingDone,
        dopingTotal: this.dopingTotal,
        dustCount: this.dust.length,
        hepaCooldown: this.hepaCooldown,
        hepaMaxCooldown: this.hepaMaxCooldown,
        thermalTemp: this.thermalTemp,
        thermalAlert: this.thermalAlert,
        pressureKpa: this.pressureKpa,
        pressureAlert: this.pressureAlert,
        seismicShake: this.seismicShake,
        goodDies: good,
        totalDies: total,
        yieldPct,
        activeConcept: this.activeConcept,
        summary: this.summary,
        mentorTip: this.getMentorTip(),
        paused: this.paused
      };
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const fabAudio = new FabAudio();
    void fabAudio.preload();
    const saved = await loadState("swf_save_v1", structuredClone(DEFAULT_SAVE));
    let sceneRef = null;
    const sim = new WaferSimulation({
      onSound: (kind, val) => {
        switch (kind) {
          case "click":
            fabAudio.playClick();
            break;
          case "spin":
            fabAudio.playSpinTick(val ?? 0);
            break;
          case "alignLock":
            fabAudio.playAlignLock();
            break;
          case "euvFire":
            fabAudio.playEuvFire();
            break;
          case "etchFizz":
            fabAudio.playEtchFizz();
            break;
          case "neutralizeGood":
            fabAudio.playNeutralize(true);
            break;
          case "neutralizeBad":
            fabAudio.playNeutralize(false);
            break;
          case "ionN":
            fabAudio.playIonZap("N", true);
            break;
          case "ionP":
            fabAudio.playIonZap("P", true);
            break;
          case "ionBad":
            fabAudio.playIonZap("N", false);
            break;
          case "dustZap":
            fabAudio.playDustZap();
            break;
          case "hepa":
            fabAudio.playHepaSweep();
            break;
          case "alert":
            fabAudio.playAlert();
            break;
          case "yieldPass":
            fabAudio.playYieldChime(true);
            break;
          case "yieldFail":
            fabAudio.playYieldChime(false);
            break;
        }
      },
      onSpark: (nx, ny, color) => {
        sceneRef?.spawnSparks(nx, ny, color);
      },
      onHepaEffect: () => {
        sceneRef?.triggerHepaSweep();
      },
      onSaveChanged: (updated) => {
        void saveState("swf_save_v1", updated);
      }
    });
    sim.hydrateSave(saved);
    const hud = new FabHud({
      onStartGame: () => {
        fabAudio.unlockAndStartBgm();
        fabAudio.playClick();
        sim.startNewSession(0);
      },
      onSpinHoldChange: (holding) => {
        fabAudio.unlockAndStartBgm();
        sim.setSpinHolding(holding);
      },
      onSpinTap: () => {
        fabAudio.unlockAndStartBgm();
        sim.tapSpinBoost();
      },
      onNudgeMask: (dx, dy) => {
        fabAudio.unlockAndStartBgm();
        sim.nudgeMask(dx, dy);
      },
      onFireEuv: () => {
        fabAudio.unlockAndStartBgm();
        sim.fireEuvLaser();
      },
      onEtchAction: () => {
        fabAudio.unlockAndStartBgm();
        sim.toggleEtchOrNeutralize();
      },
      onSelectIon: (ion) => {
        fabAudio.unlockAndStartBgm();
        sim.selectIon(ion);
      },
      onHepa: () => {
        fabAudio.unlockAndStartBgm();
        sim.activateHepa();
      },
      onStabilizeThermal: () => {
        fabAudio.unlockAndStartBgm();
        sim.stabilizeThermal();
      },
      onSealPressure: () => {
        fabAudio.unlockAndStartBgm();
        sim.sealChamberPressure();
      },
      onDismissConcept: () => {
        fabAudio.unlockAndStartBgm();
        sim.dismissConcept();
      },
      onRetryOrder: () => {
        fabAudio.unlockAndStartBgm();
        sim.startOrder(sim.orderIndex);
      },
      onNextOrder: () => {
        fabAudio.unlockAndStartBgm();
        sceneRef?.advanceOrderFromSummary();
      },
      onToggleMute: () => {
        fabAudio.unlockAndStartBgm();
        return fabAudio.toggleMute();
      }
    });
    const fabScene = new FabScene();
    fabScene.sim = sim;
    fabScene.fabAudio = fabAudio;
    fabScene.hud = hud;
    sceneRef = fabScene;
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#070b12",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [fabScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          sim.paused = true;
        });
        canvas.addEventListener("webglcontextrestored", () => {
          sim.paused = false;
        });
      }
    });
    registerAutoSave(() => ({ swf_save_v1: sim.save }), { intervalMs: 12e3 });
    window.game = {
      get state() {
        return sim.getSnapshot();
      },
      sim(seconds) {
        const stepDt = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / stepDt));
        for (let i = 0; i < steps; i++) {
          sim.step(stepDt);
        }
        hud.sync(sim.getSnapshot());
      },
      pause() {
        sim.paused = true;
      },
      resume() {
        sim.paused = false;
      },
      startOrder(orderIndex) {
        sim.startOrder(orderIndex);
        hud.sync(sim.getSnapshot());
      },
      dismissConcept() {
        sim.dismissConcept();
        hud.sync(sim.getSnapshot());
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLU5tM1FmTS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2RhdGEudHMiLCAiLi4vc3JjL2h1ZC50cyIsICIuLi9zcmMvc2NlbmVzL0ZhYlNjZW5lLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL3NvdW5kLnRzIiwgIi4uL3NyYy93YWZlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgREVGQVVMVF9TQVZFIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7IEZhYkh1ZCB9IGZyb20gJy4vaHVkJztcbmltcG9ydCB7IEZhYlNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvRmFiU2NlbmUnO1xuaW1wb3J0IHsgRmFiQXVkaW8gfSBmcm9tICcuL3NvdW5kJztcbmltcG9ydCB7IFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBXYWZlclNpbXVsYXRpb24gfSBmcm9tICcuL3dhZmVyJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3Igb2ZmbGluZSBDaGFrcmFQZXRjaCBmb250IGJlZm9yZSBib290aW5nIHNjZW5lXG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIENvbnRpbnVlIGV2ZW4gaWYgZm9udCBwcm9taXNlIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBmYWJBdWRpbyA9IG5ldyBGYWJBdWRpbygpO1xuICB2b2lkIGZhYkF1ZGlvLnByZWxvYWQoKTtcblxuICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oJ3N3Zl9zYXZlX3YxJywgc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSkpO1xuXG4gIGxldCBzY2VuZVJlZjogRmFiU2NlbmUgfCBudWxsID0gbnVsbDtcblxuICBjb25zdCBzaW0gPSBuZXcgV2FmZXJTaW11bGF0aW9uKHtcbiAgICBvblNvdW5kOiAoa2luZCwgdmFsKSA9PiB7XG4gICAgICBzd2l0Y2ggKGtpbmQpIHtcbiAgICAgICAgY2FzZSAnY2xpY2snOlxuICAgICAgICAgIGZhYkF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdzcGluJzpcbiAgICAgICAgICBmYWJBdWRpby5wbGF5U3BpblRpY2sodmFsID8/IDApO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdhbGlnbkxvY2snOlxuICAgICAgICAgIGZhYkF1ZGlvLnBsYXlBbGlnbkxvY2soKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnZXV2RmlyZSc6XG4gICAgICAgICAgZmFiQXVkaW8ucGxheUV1dkZpcmUoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnZXRjaEZpenonOlxuICAgICAgICAgIGZhYkF1ZGlvLnBsYXlFdGNoRml6eigpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICduZXV0cmFsaXplR29vZCc6XG4gICAgICAgICAgZmFiQXVkaW8ucGxheU5ldXRyYWxpemUodHJ1ZSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ25ldXRyYWxpemVCYWQnOlxuICAgICAgICAgIGZhYkF1ZGlvLnBsYXlOZXV0cmFsaXplKGZhbHNlKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnaW9uTic6XG4gICAgICAgICAgZmFiQXVkaW8ucGxheUlvblphcCgnTicsIHRydWUpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdpb25QJzpcbiAgICAgICAgICBmYWJBdWRpby5wbGF5SW9uWmFwKCdQJywgdHJ1ZSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2lvbkJhZCc6XG4gICAgICAgICAgZmFiQXVkaW8ucGxheUlvblphcCgnTicsIGZhbHNlKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnZHVzdFphcCc6XG4gICAgICAgICAgZmFiQXVkaW8ucGxheUR1c3RaYXAoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnaGVwYSc6XG4gICAgICAgICAgZmFiQXVkaW8ucGxheUhlcGFTd2VlcCgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdhbGVydCc6XG4gICAgICAgICAgZmFiQXVkaW8ucGxheUFsZXJ0KCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3lpZWxkUGFzcyc6XG4gICAgICAgICAgZmFiQXVkaW8ucGxheVlpZWxkQ2hpbWUodHJ1ZSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3lpZWxkRmFpbCc6XG4gICAgICAgICAgZmFiQXVkaW8ucGxheVlpZWxkQ2hpbWUoZmFsc2UpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH0sXG4gICAgb25TcGFyazogKG54LCBueSwgY29sb3IpID0+IHtcbiAgICAgIHNjZW5lUmVmPy5zcGF3blNwYXJrcyhueCwgbnksIGNvbG9yKTtcbiAgICB9LFxuICAgIG9uSGVwYUVmZmVjdDogKCkgPT4ge1xuICAgICAgc2NlbmVSZWY/LnRyaWdnZXJIZXBhU3dlZXAoKTtcbiAgICB9LFxuICAgIG9uU2F2ZUNoYW5nZWQ6ICh1cGRhdGVkKSA9PiB7XG4gICAgICB2b2lkIHNhdmVTdGF0ZSgnc3dmX3NhdmVfdjEnLCB1cGRhdGVkKTtcbiAgICB9LFxuICB9KTtcblxuICBzaW0uaHlkcmF0ZVNhdmUoc2F2ZWQpO1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBGYWJIdWQoe1xuICAgIG9uU3RhcnRHYW1lOiAoKSA9PiB7XG4gICAgICBmYWJBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgZmFiQXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICBzaW0uc3RhcnROZXdTZXNzaW9uKDApO1xuICAgIH0sXG4gICAgb25TcGluSG9sZENoYW5nZTogKGhvbGRpbmcpID0+IHtcbiAgICAgIGZhYkF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0uc2V0U3BpbkhvbGRpbmcoaG9sZGluZyk7XG4gICAgfSxcbiAgICBvblNwaW5UYXA6ICgpID0+IHtcbiAgICAgIGZhYkF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0udGFwU3BpbkJvb3N0KCk7XG4gICAgfSxcbiAgICBvbk51ZGdlTWFzazogKGR4LCBkeSkgPT4ge1xuICAgICAgZmFiQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNpbS5udWRnZU1hc2soZHgsIGR5KTtcbiAgICB9LFxuICAgIG9uRmlyZUV1djogKCkgPT4ge1xuICAgICAgZmFiQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNpbS5maXJlRXV2TGFzZXIoKTtcbiAgICB9LFxuICAgIG9uRXRjaEFjdGlvbjogKCkgPT4ge1xuICAgICAgZmFiQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNpbS50b2dnbGVFdGNoT3JOZXV0cmFsaXplKCk7XG4gICAgfSxcbiAgICBvblNlbGVjdElvbjogKGlvbikgPT4ge1xuICAgICAgZmFiQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNpbS5zZWxlY3RJb24oaW9uKTtcbiAgICB9LFxuICAgIG9uSGVwYTogKCkgPT4ge1xuICAgICAgZmFiQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNpbS5hY3RpdmF0ZUhlcGEoKTtcbiAgICB9LFxuICAgIG9uU3RhYmlsaXplVGhlcm1hbDogKCkgPT4ge1xuICAgICAgZmFiQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNpbS5zdGFiaWxpemVUaGVybWFsKCk7XG4gICAgfSxcbiAgICBvblNlYWxQcmVzc3VyZTogKCkgPT4ge1xuICAgICAgZmFiQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNpbS5zZWFsQ2hhbWJlclByZXNzdXJlKCk7XG4gICAgfSxcbiAgICBvbkRpc21pc3NDb25jZXB0OiAoKSA9PiB7XG4gICAgICBmYWJBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc2ltLmRpc21pc3NDb25jZXB0KCk7XG4gICAgfSxcbiAgICBvblJldHJ5T3JkZXI6ICgpID0+IHtcbiAgICAgIGZhYkF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0uc3RhcnRPcmRlcihzaW0ub3JkZXJJbmRleCk7XG4gICAgfSxcbiAgICBvbk5leHRPcmRlcjogKCkgPT4ge1xuICAgICAgZmFiQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNjZW5lUmVmPy5hZHZhbmNlT3JkZXJGcm9tU3VtbWFyeSgpO1xuICAgIH0sXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICBmYWJBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgcmV0dXJuIGZhYkF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICB9LFxuICB9KTtcblxuICBjb25zdCBmYWJTY2VuZSA9IG5ldyBGYWJTY2VuZSgpO1xuICBmYWJTY2VuZS5zaW0gPSBzaW07XG4gIGZhYlNjZW5lLmZhYkF1ZGlvID0gZmFiQXVkaW87XG4gIGZhYlNjZW5lLmh1ZCA9IGh1ZDtcbiAgc2NlbmVSZWYgPSBmYWJTY2VuZTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzBiMTInLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtmYWJTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgY2xlYW5seVxuICBnYW1lLmV2ZW50cy5vbmNlKCdyZWFkeScsICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc2ltLnBhdXNlZCA9IHRydWU7XG4gICAgICB9KTtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRyZXN0b3JlZCcsICgpID0+IHtcbiAgICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IHN3Zl9zYXZlX3YxOiBzaW0uc2F2ZSB9KSwgeyBpbnRlcnZhbE1zOiAxMjAwMCB9KTtcblxuICAvLyBFeHBvc2UgdHlwZWQgd2luZG93LmdhbWUgaGFuZGxlIGZvciBkZXRlcm1pbmlzdGljIHRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBzaW0uZ2V0U25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBEdCA9IDEgLyA2MDtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzIC8gc3RlcER0KSk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2ltLnN0ZXAoc3RlcER0KTtcbiAgICAgIH1cbiAgICAgIGh1ZC5zeW5jKHNpbS5nZXRTbmFwc2hvdCgpKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2ltLnBhdXNlZCA9IHRydWU7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0ucGF1c2VkID0gZmFsc2U7XG4gICAgfSxcbiAgICBzdGFydE9yZGVyKG9yZGVySW5kZXg6IG51bWJlcikge1xuICAgICAgc2ltLnN0YXJ0T3JkZXIob3JkZXJJbmRleCk7XG4gICAgICBodWQuc3luYyhzaW0uZ2V0U25hcHNob3QoKSk7XG4gICAgfSxcbiAgICBkaXNtaXNzQ29uY2VwdCgpIHtcbiAgICAgIHNpbS5kaXNtaXNzQ29uY2VwdCgpO1xuICAgICAgaHVkLnN5bmMoc2ltLmdldFNuYXBzaG90KCkpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCB7IENvbmNlcHRFbnRyeSwgT3JkZXJDb25maWcsIFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoZXN0T3JkZXJVbmxvY2tlZDogMCxcbiAgb3JkZXJzQ2xlYXJlZDogMCxcbiAgYmVzdFlpZWxkUGN0OiAwLFxuICBoaWdoU2NvcmU6IDAsXG4gIHNlZW5Db25jZXB0czogW10sXG59O1xuXG5leHBvcnQgY29uc3QgT1JERVJTOiBPcmRlckNvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgbmFtZTogJ09yZGVyIDE6IDgtQml0IE1pY3JvLUNvbnRyb2xsZXInLFxuICAgIHNob3J0TmFtZTogJzEuIDgtQml0IE1DVScsXG4gICAgZ3JpZFNpemU6IDYsXG4gICAgbGF5ZXJzOiAxLFxuICAgIGxheWVyTmFtZXM6IFsnQmFzZSBUcmFuc2lzdG9yIEdhdGUnXSxcbiAgICBtaW5ZaWVsZFBjdDogNjAsXG4gICAgZHVzdFJhdGU6IDAuMjIsXG4gICAgdGhlcm1hbERyaWZ0OiBmYWxzZSxcbiAgICBzZWlzbWljSml0dGVyOiBmYWxzZSxcbiAgICBwcmVzc3VyZUhhemFyZDogZmFsc2UsXG4gICAgZXV2VG9sZXJhbmNlOiAwLjA2OCxcbiAgICB1bmxvY2tUb29sOiAnVGhlcm1hbCBTdGFiaWxpemVyJyxcbiAgICB1bmxvY2tEZXNjcmlwdGlvbjogJ1VubG9ja2VkIGZvciBPcmRlciAyOiBDb3VudGVyYWN0cyBuYW5vc2NhbGUgdGhlcm1hbCBkcmlmdCBkdXJpbmcgRVVWIGFsaWdubWVudC4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgbmFtZTogJ09yZGVyIDI6IER1YWwtQ29yZSBMb2dpYyBDaGlwJyxcbiAgICBzaG9ydE5hbWU6ICcyLiBEdWFsLUNvcmUnLFxuICAgIGdyaWRTaXplOiA2LFxuICAgIGxheWVyczogMixcbiAgICBsYXllck5hbWVzOiBbJ0NNT1MgU2lsaWNvbiBXZWxscycsICdMb2dpYyBHYXRlIEludGVyY29ubmVjdCddLFxuICAgIG1pbllpZWxkUGN0OiA2NSxcbiAgICBkdXN0UmF0ZTogMC4zMCxcbiAgICB0aGVybWFsRHJpZnQ6IHRydWUsXG4gICAgc2Vpc21pY0ppdHRlcjogZmFsc2UsXG4gICAgcHJlc3N1cmVIYXphcmQ6IGZhbHNlLFxuICAgIGV1dlRvbGVyYW5jZTogMC4wNTgsXG4gICAgdW5sb2NrVG9vbDogJ0NoYW1iZXIgUHJlc3N1cmUgU2VhbCAmIFNlaXNtaWMgRGFtcGVyJyxcbiAgICB1bmxvY2tEZXNjcmlwdGlvbjogJ1VubG9ja2VkIGZvciBPcmRlciAzOiBTZWFscyBjbGVhbnJvb20gcHJlc3N1cmUgbGVha3MgYW5kIGRhbXBlbnMgZmxvb3IgdmlicmF0aW9ucy4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgbmFtZTogJ09yZGVyIDM6IE1vYmlsZSBOZXVyYWwgRW5naW5lJyxcbiAgICBzaG9ydE5hbWU6ICczLiBOZXVyYWwgQ29yZScsXG4gICAgZ3JpZFNpemU6IDgsXG4gICAgbGF5ZXJzOiAyLFxuICAgIGxheWVyTmFtZXM6IFsnSGlnaC1EZW5zaXR5IEZpbiBBcnJheScsICdOZXVyYWwgTWF0cml4IEJ1cyddLFxuICAgIG1pbllpZWxkUGN0OiA2OCxcbiAgICBkdXN0UmF0ZTogMC4zOCxcbiAgICB0aGVybWFsRHJpZnQ6IHRydWUsXG4gICAgc2Vpc21pY0ppdHRlcjogdHJ1ZSxcbiAgICBwcmVzc3VyZUhhemFyZDogdHJ1ZSxcbiAgICBldXZUb2xlcmFuY2U6IDAuMDUyLFxuICAgIHVubG9ja1Rvb2w6ICdUdXJibyBIRVBBIExhbWluYXIgQ3VydGFpbicsXG4gICAgdW5sb2NrRGVzY3JpcHRpb246ICdVbmxvY2tlZCBmb3IgT3JkZXIgNDogRmFzdGVyIEhFUEEgY29vbGRvd24gZm9yIDNubSBtdWx0aS1sYXllciBmYWJyaWNhdGlvbiEnLFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgbmFtZTogJ09yZGVyIDQ6IDNubSBGaW5GRVQgU3VwZXItQ2hpcCcsXG4gICAgc2hvcnROYW1lOiAnNC4gM25tIEZpbkZFVCcsXG4gICAgZ3JpZFNpemU6IDgsXG4gICAgbGF5ZXJzOiAzLFxuICAgIGxheWVyTmFtZXM6IFsnM0QgRmluRkVUIENoYW5uZWxzJywgJ04vUCBJb24gVHJhbnNpc3RvcnMnLCAnQ29wcGVyIE1ldGFsIEludGVyY29ubmVjdCddLFxuICAgIG1pbllpZWxkUGN0OiA3MixcbiAgICBkdXN0UmF0ZTogMC40NCxcbiAgICB0aGVybWFsRHJpZnQ6IHRydWUsXG4gICAgc2Vpc21pY0ppdHRlcjogdHJ1ZSxcbiAgICBwcmVzc3VyZUhhemFyZDogdHJ1ZSxcbiAgICBldXZUb2xlcmFuY2U6IDAuMDQ4LFxuICAgIHVubG9ja1Rvb2w6ICdNYXN0ZXIgUHJvY2VzcyBFbmdpbmVlciBTZWFsJyxcbiAgICB1bmxvY2tEZXNjcmlwdGlvbjogJ1lvdSBtYXN0ZXJlZCBldmVyeSByZWFsLXdvcmxkIHBob3RvbGl0aG9ncmFwaHkgc3RhZ2UgaW4gdGhlIFNpbGljb24gV2FmZXIgRm91bmRyeSEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8c3RyaW5nLCBDb25jZXB0RW50cnk+ID0ge1xuICBjb2F0OiB7XG4gICAgaWQ6ICdjb2F0JyxcbiAgICB0YWc6ICdTVEFHRSAxIFx1MjAyMiBPWElEQVRJT04gJiBQSE9UT1JFU0lTVCcsXG4gICAgdGl0bGU6ICdTcGluLUNvYXRpbmcgdGhlIFNpbGljb24gV2FmZXInLFxuICAgIGJvZHk6ICdFdmVyeSBtaWNyb2NoaXAgc3RhcnRzIGFzIHB1cmlmaWVkIHF1YXJ0eiBzYW5kIG1lbHRlZCBpbnRvIGEgbWlycm9yLXNtb290aCBjaXJjdWxhciBzaWxpY29uIHdhZmVyLiBGaXJzdCwgd2UgZ3JvdyBhIG1pY3Jvc2NvcGljIG94aWRlIHNoaWVsZCBhbmQgc3Bpbi1jb2F0IGl0IHdpdGggZ29sZGVuLWFtYmVyIHBob3RvcmVzaXN0XHUyMDE0YSBsaWdodC1zZW5zaXRpdmUgbGlxdWlkIGxpa2UgY2FtZXJhIGZpbG0uJyxcbiAgICBmYWN0OiAnUmVhbC1Xb3JsZCBGYWIgRmFjdDogQ2xlYW5yb29tcyB1c2UgYW1iZXIteWVsbG93IGxpZ2h0aW5nIGJlY2F1c2UgcmVndWxhciB3aGl0ZSBsaWdodCB3b3VsZCBhY2NpZGVudGFsbHkgZXhwb3NlIHRoZSBwaG90b3Jlc2lzdCB0b28gZWFybHkhJyxcbiAgfSxcbiAgZHVzdDoge1xuICAgIGlkOiAnZHVzdCcsXG4gICAgdGFnOiAnSEFaQVJEIFx1MjAyMiBJU08tMSBDTEVBTlJPT00nLFxuICAgIHRpdGxlOiAnS2VlcCBEdXN0IENvdW50cyBhdCBaZXJvIScsXG4gICAgYm9keTogJ1RyYW5zaXN0b3Igd2lyZXMgYXJlIHRob3VzYW5kcyBvZiB0aW1lcyB0aGlubmVyIHRoYW4gYSBodW1hbiBoYWlyLiBFdmVuIGEgc2luZ2xlIG1pY3Jvc2NvcGljIHNwZWNrIG9mIGR1c3QgbGFuZGluZyBvbiB0aGUgd2FmZXIgYmxvY2tzIFVWIGxpZ2h0IGFuZCBydWlucyB0aGF0IGVudGlyZSBwcm9jZXNzb3IgZGllISBUYXAgZHVzdCBzcGVja3MgZGlyZWN0bHkgdG8gemFwIHRoZW0sIG9yIHRyaWdnZXIgdGhlIEhFUEEgQWlyIFNob3dlci4nLFxuICAgIGZhY3Q6ICdSZWFsLVdvcmxkIEZhYiBGYWN0OiBBbiBJU08tMSBzZW1pY29uZHVjdG9yIGNsZWFucm9vbSBpcyBvdmVyIDEwLDAwMCB0aW1lcyBjbGVhbmVyIHRoYW4gYSBob3NwaXRhbCBvcGVyYXRpbmcgcm9vbS4nLFxuICB9LFxuICBldXY6IHtcbiAgICBpZDogJ2V1dicsXG4gICAgdGFnOiAnU1RBR0UgMiBcdTIwMjIgRVhUUkVNRS1VViBMSVRIT0dSQVBIWScsXG4gICAgdGl0bGU6ICdBbGlnbmluZyB0aGUgUGhvdG9tYXNrIFJldGljbGUnLFxuICAgIGJvZHk6ICdOZXh0LCB3ZSBzaGluZSBpbnZpc2libGUgRXh0cmVtZS1VbHRyYXZpb2xldCAoRVVWKSBsYXNlciBsaWdodCB0aHJvdWdoIGEgYmx1ZXByaW50IHN0ZW5jaWwgY2FsbGVkIGEgcGhvdG9tYXNrLiBEcmFnIHRoZSBnbG93aW5nIG1hc2sgKG9yIHVzZSBhcnJvdyBrZXlzKSB1bnRpbCBpdHMgY3Jvc3NoYWlycyBsb2NrIG9udG8gdGhlIHdhZmVyIHRhcmdldCwgdGhlbiBmaXJlIHRoZSBFVVYgbGFzZXIhJyxcbiAgICBmYWN0OiAnUmVhbC1Xb3JsZCBGYWIgRmFjdDogRVVWIGxpZ2h0IGhhcyBhIHdhdmVsZW5ndGggb2YganVzdCAxMy41IG5hbm9tZXRlcnNcdTIwMTRhbGxvd2luZyBlbmdpbmVlcnMgdG8gcGFjayBiaWxsaW9ucyBvZiB0cmFuc2lzdG9ycyBvbnRvIG9uZSBmaW5nZXJuYWlsLXNpemVkIGNoaXAuJyxcbiAgfSxcbiAgZXRjaDoge1xuICAgIGlkOiAnZXRjaCcsXG4gICAgdGFnOiAnU1RBR0UgMyBcdTIwMjIgQ0hFTUlDQUwgRVRDSElORycsXG4gICAgdGl0bGU6ICdDYXJ2aW5nIENpcmN1aXRzICYgTmV1dHJhbGl6aW5nIEFjaWQnLFxuICAgIGJvZHk6ICdDaGVtaWNhbCBldGNoYW50IHdhc2hlcyBhd2F5IHRoZSBzb2Z0ZW5lZCBwaG90b3Jlc2lzdCBhbmQgY2FydmVzIG1pY3Jvc2NvcGljIGNpcmN1aXQgY2hhbm5lbHMgaW50byB0aGUgc2lsaWNvbi4gV2F0Y2ggdGhlIEV0Y2ggRGVwdGggZ2F1Z2UgY2FyZWZ1bGx5IGFuZCBwcmVzcyBOZXV0cmFsaXplIEFjaWQgcmlnaHQgaW5zaWRlIHRoZSBncmVlbiB6b25lIHNvIGl0IGRvZXMgbm90IG92ZXItZXRjaCEnLFxuICAgIGZhY3Q6ICdSZWFsLVdvcmxkIEZhYiBGYWN0OiBBZnRlciBldGNoaW5nLCB3YWZlcnMgYXJlIHJpbnNlZCBpbiB1bHRyYS1wdXJlIGRlaW9uaXplZCB3YXRlciB0byBzYWZlbHkgbmV1dHJhbGl6ZSBldmVyeSB0cmFjZSBvZiBjaGVtaWNhbCBldGNoYW50LicsXG4gIH0sXG4gIGRvcGluZzoge1xuICAgIGlkOiAnZG9waW5nJyxcbiAgICB0YWc6ICdTVEFHRSA0IFx1MjAyMiBOL1AgSU9OIERPUElORycsXG4gICAgdGl0bGU6ICdJbXBsYW50aW5nIE4tVHlwZSAmIFAtVHlwZSBJb25zJyxcbiAgICBib2R5OiAnUHVyZSBzaWxpY29uIGJhcmVseSBjb25kdWN0cyBlbGVjdHJpY2l0eS4gQnkgZmlyaW5nIHRpbnkgYmVhbXMgb2YgUGhvc3Bob3J1cyAoTi10eXBlLCBleHRyYSBlbGVjdHJvbnMgXHUyMDE0IEN5YW4pIGFuZCBCb3JvbiAoUC10eXBlLCBlbGVjdHJvbiBob2xlcyBcdTIwMTQgVmlvbGV0KSBpbnRvIG1hcmtlZCBncmlkIHpvbmVzLCB3ZSBjcmVhdGUgYmlsbGlvbnMgb2YgbWljcm9zY29waWMgb24vb2ZmIHN3aXRjaGVzIGNhbGxlZCB0cmFuc2lzdG9ycyEnLFxuICAgIGZhY3Q6ICdSZWFsLVdvcmxkIEZhYiBGYWN0OiBTZWxlY3QgdGhlIG1hdGNoaW5nIE4tSW9uIG9yIFAtSW9uIGJlYW0gYW5kIHRhcCBvciBwYWludCBhY3Jvc3MgdGhlIGdsb3dpbmcgY3lhbiBhbmQgdmlvbGV0IGRpZSBjZWxscy4nLFxuICB9LFxuICB0aGVybWFsOiB7XG4gICAgaWQ6ICd0aGVybWFsJyxcbiAgICB0YWc6ICdORVcgU1lTVEVNIFx1MjAyMiBUSEVSTUFMIERSSUZUJyxcbiAgICB0aXRsZTogJ01hbmFnaW5nIE5hbm9zY2FsZSBUaGVybWFsIERyaWZ0JyxcbiAgICBib2R5OiAnRXZlbiBhIHRpbnkgMC4yXHUwMEIwQyByaXNlIGluIHdhZmVyIHRlbXBlcmF0dXJlIGNhdXNlcyBzaWxpY29uIHRvIGV4cGFuZCBtaWNyb3Njb3BpY2FsbHksIHNsb3dseSBkcmlmdGluZyB5b3VyIEVVViBtYXNrIG91dCBvZiBhbGlnbm1lbnQhIFdhdGNoIHRoZSBUaGVybWFsIGdhdWdlIGF0IHRoZSB0b3AgYW5kIGNsaWNrIGl0IHdoZW5ldmVyIGl0IGZsYXNoZXMgcmVkIHRvIGNvb2wgdGhlIGNodWNrLicsXG4gICAgZmFjdDogJ1JlYWwtV29ybGQgRmFiIEZhY3Q6IE1vZGVybiBFVVYgbGl0aG9ncmFwaHkgbWFjaGluZXMgcmVndWxhdGUgdGVtcGVyYXR1cmUgdG8gd2l0aGluIFx1MDBCMTAuMDFcdTAwQjBDIHVzaW5nIGNoaWxsZWQgd2F0ZXIgbG9vcHMuJyxcbiAgfSxcbiAgc2Vpc21pYzoge1xuICAgIGlkOiAnc2Vpc21pYycsXG4gICAgdGFnOiAnTkVXIFNZU1RFTSBcdTIwMjIgVklCUkFUSU9OICYgUFJFU1NVUkUnLFxuICAgIHRpdGxlOiAnU2Vpc21pYyBKaXR0ZXIgJiBDaGFtYmVyIFByZXNzdXJlJyxcbiAgICBib2R5OiAnSGlnaC1kZW5zaXR5IDhcdTAwRDc4IHdhZmVycyBhcmUgc3VwZXIgc2Vuc2l0aXZlISBNaWNyby1zZWlzbWljIGZsb29yIHZpYnJhdGlvbnMgY2FuIGppdHRlciB5b3VyIGFsaWdubWVudCwgYW5kIGNoYW1iZXIgcHJlc3N1cmUgbGVha3MgY2FuIHB1bGwgZHVzdCBpbnNpZGUuIENsaWNrIHRoZSBQcmVzc3VyZSBnYXVnZSB0byByZS1zZWFsIHRoZSBjaGFtYmVyIHdoZW5ldmVyIGEgbGVhayBhbGVydCB0cmlnZ2VycyEnLFxuICAgIGZhY3Q6ICdSZWFsLVdvcmxkIEZhYiBGYWN0OiBDbGVhbnJvb20gZmxvb3JzIHNpdCBvbiBnaWFudCBwbmV1bWF0aWMgYWlyLXNwcmluZyBkYW1wZW5lcnMgc28gcGFzc2luZyB0cnVja3Mgb3V0c2lkZSBjYW5ub3Qgc2hha2UgdGhlIGxpdGhvZ3JhcGh5IGxhc2Vycy4nLFxuICB9LFxuICBmaW5mZXQ6IHtcbiAgICBpZDogJ2ZpbmZldCcsXG4gICAgdGFnOiAnQURWQU5DRUQgXHUyMDIyIDNOTSBGSU5GRVQgTEFZRVJTJyxcbiAgICB0aXRsZTogJ011bHRpLUxheWVyIDNEIE1pY3JvcHJvY2Vzc29ycycsXG4gICAgYm9keTogJ1lvdXIgZmluYWwgb3JkZXIgYnVpbGRzIGEgMy1sYXllciAzbm0gRmluRkVUIFN1cGVyLUNoaXAhIEVhY2ggbGl0aG9ncmFwaHkgY3ljbGUgc3RhY2tzIG1pY3Jvc2NvcGljIDNEIHRyYW5zaXN0b3IgZmlucyBhbmQgY29wcGVyIHdpcmluZyBicmlkZ2VzIG9uIHRvcCBvZiB0aGUgcHJldmlvdXMgbGF5ZXIgd2l0aCBzdWItbmFub21ldGVyIHByZWNpc2lvbi4nLFxuICAgIGZhY3Q6ICdSZWFsLVdvcmxkIEZhYiBGYWN0OiBDdXR0aW5nLWVkZ2UgbWljcm9wcm9jZXNzb3JzIGNhbiByZXF1aXJlIG92ZXIgODAgc2VwYXJhdGUgcGhvdG9saXRob2dyYXBoeSBtYXNrIGxheWVycyB0byBjb21wbGV0ZSEnLFxuICB9LFxufTtcbiIsICJpbXBvcnQgeyBDT05DRVBUUywgT1JERVJTIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7IEdhbWVTdGF0ZVNuYXBzaG90LCBJb25UeXBlLCBMaXRob1N0YWdlLCBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZEFjdGlvbnMge1xuICBvblN0YXJ0R2FtZTogKCkgPT4gdm9pZDtcbiAgb25TcGluSG9sZENoYW5nZTogKGhvbGRpbmc6IGJvb2xlYW4pID0+IHZvaWQ7XG4gIG9uU3BpblRhcDogKCkgPT4gdm9pZDtcbiAgb25OdWRnZU1hc2s6IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkZpcmVFdXY6ICgpID0+IHZvaWQ7XG4gIG9uRXRjaEFjdGlvbjogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RJb246IChpb246IElvblR5cGUpID0+IHZvaWQ7XG4gIG9uSGVwYTogKCkgPT4gdm9pZDtcbiAgb25TdGFiaWxpemVUaGVybWFsOiAoKSA9PiB2b2lkO1xuICBvblNlYWxQcmVzc3VyZTogKCkgPT4gdm9pZDtcbiAgb25EaXNtaXNzQ29uY2VwdDogKCkgPT4gdm9pZDtcbiAgb25SZXRyeU9yZGVyOiAoKSA9PiB2b2lkO1xuICBvbk5leHRPcmRlcjogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgRmFiSHVkIHtcbiAgcHJpdmF0ZSBhY3Rpb25zOiBIdWRBY3Rpb25zO1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhcnRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRpdGxlUmVjb3JkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB1aUxheWVyOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGh1ZE9yZGVyTmFtZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkTGF5ZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFlpZWxkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkRHVzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcGlsbER1c3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBpbGxUaGVybWFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUaGVybWFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwaWxsUHJlc3N1cmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFByZXNzdXJlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtZW50b3JUaXBUZXh0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhY3Rpb25Db25zb2xlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFnZUNoaXBzOiBIVE1MRWxlbWVudFtdO1xuXG4gIHByaXZhdGUgY29uY2VwdE1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0VGFnOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0VGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRCb2R5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0RmFjdDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdW1tYXJ5TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlUYWc6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtWWllbGQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bURpZXM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bUdyYWRlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5RmVlZGJhY2s6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlVbmxvY2s6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blN1bW1hcnlOZXh0OiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGdsb3NzYXJ5TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdsb3NzYXJ5TGlzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBsYXN0UmVuZGVyZWRTdGFnZTogTGl0aG9TdGFnZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RPcmRlcklkID0gLTE7XG4gIHByaXZhdGUgbGFzdENvbmNlcHRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdFN1bW1hcnlLZXkgPSAnJztcblxuICBjb25zdHJ1Y3RvcihhY3Rpb25zOiBIdWRBY3Rpb25zKSB7XG4gICAgdGhpcy5hY3Rpb25zID0gYWN0aW9ucztcblxuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5zdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFydC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnRpdGxlUmVjb3JkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLXJlY29yZCcpITtcbiAgICB0aGlzLnVpTGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktbGF5ZXInKSE7XG5cbiAgICB0aGlzLmh1ZE9yZGVyTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtb3JkZXItbmFtZScpITtcbiAgICB0aGlzLmh1ZExheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sYXllcicpITtcbiAgICB0aGlzLmh1ZFlpZWxkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC15aWVsZCcpITtcbiAgICB0aGlzLmh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgICB0aGlzLmh1ZER1c3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWR1c3QnKSE7XG4gICAgdGhpcy5waWxsRHVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaWxsLWR1c3QnKSE7XG4gICAgdGhpcy5waWxsVGhlcm1hbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaWxsLXRoZXJtYWwnKSE7XG4gICAgdGhpcy5odWRUaGVybWFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aGVybWFsJykhO1xuICAgIHRoaXMucGlsbFByZXNzdXJlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BpbGwtcHJlc3N1cmUnKSE7XG4gICAgdGhpcy5odWRQcmVzc3VyZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHJlc3N1cmUnKSE7XG4gICAgdGhpcy5tZW50b3JUaXBUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci10aXAtdGV4dCcpITtcbiAgICB0aGlzLmFjdGlvbkNvbnNvbGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWN0aW9uLWNvbnNvbGUnKSE7XG4gICAgdGhpcy5zdGFnZUNoaXBzID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcuc3RhZ2UtY2hpcCcpKTtcblxuICAgIHRoaXMuY29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSE7XG4gICAgdGhpcy5jb25jZXB0VGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGFnJykhO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGl0bGUnKSE7XG4gICAgdGhpcy5jb25jZXB0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJvZHknKSE7XG4gICAgdGhpcy5jb25jZXB0RmFjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWZhY3QnKSE7XG5cbiAgICB0aGlzLnN1bW1hcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW1vZGFsJykhO1xuICAgIHRoaXMuc3VtbWFyeVRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXRhZycpITtcbiAgICB0aGlzLnN1bW1hcnlUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXRpdGxlJykhO1xuICAgIHRoaXMuc3VtWWllbGQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXlpZWxkJykhO1xuICAgIHRoaXMuc3VtRGllcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tZGllcycpITtcbiAgICB0aGlzLnN1bUdyYWRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1ncmFkZScpITtcbiAgICB0aGlzLnN1bW1hcnlGZWVkYmFjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWZlZWRiYWNrJykhO1xuICAgIHRoaXMuc3VtbWFyeVVubG9jayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXVubG9jaycpITtcbiAgICB0aGlzLmJ0blN1bW1hcnlOZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdW1tYXJ5LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1tb2RhbCcpITtcbiAgICB0aGlzLmdsb3NzYXJ5TGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1saXN0JykhO1xuICAgIHRoaXMuYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5iaW5kU3RhdGljRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRTdGF0aWNFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnN0YXJ0QnRuLmRpc2FibGVkKSByZXR1cm47XG4gICAgICB0aGlzLmFjdGlvbnMub25TdGFydEdhbWUoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29uY2VwdC1vaycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbkRpc21pc3NDb25jZXB0KCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN1bW1hcnktcmV0cnknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25SZXRyeU9yZGVyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blN1bW1hcnlOZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uTmV4dE9yZGVyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnBpbGxUaGVybWFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uU3RhYmlsaXplVGhlcm1hbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5waWxsUHJlc3N1cmUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25TZWFsUHJlc3N1cmUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucGlsbER1c3QuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25IZXBhKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5vcGVuR2xvc3NhcnkoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnktY2xvc2UnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYWN0aW9ucy5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRSZWFkeShzYXZlOiBTYXZlRGF0YSwgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YXJ0QnRuLmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5zdGFydEJ0bi50ZXh0Q29udGVudCA9ICdFTlRFUiBDTEVBTlJPT00nO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcbiAgICBjb25zdCBiZXN0U3RyID0gc2F2ZS5iZXN0WWllbGRQY3QgPiAwID8gYCR7c2F2ZS5iZXN0WWllbGRQY3R9JWAgOiAnLS0lJztcbiAgICB0aGlzLnRpdGxlUmVjb3JkLnRleHRDb250ZW50ID0gYEJlc3QgWWllbGQ6ICR7YmVzdFN0cn0gfCBPcmRlcnMgQ2xlYXJlZDogJHtzYXZlLm9yZGVyc0NsZWFyZWR9IC8gJHtPUkRFUlMubGVuZ3RofWA7XG4gIH1cblxuICBwcml2YXRlIG9wZW5HbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5TGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGMgb2YgT2JqZWN0LnZhbHVlcyhDT05DRVBUUykpIHtcbiAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGl0ZW0uY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWl0ZW0nO1xuICAgICAgaXRlbS5pbm5lckhUTUwgPSBgPGg0PiR7Yy50aXRsZX08L2g0PjxwPiR7Yy5ib2R5fTwvcD5gO1xuICAgICAgdGhpcy5nbG9zc2FyeUxpc3QuYXBwZW5kQ2hpbGQoaXRlbSk7XG4gICAgfVxuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzeW5jKHNuYXA6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgaXNUaXRsZSA9IHNuYXAuc2NyZWVuID09PSAndGl0bGUnO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1RpdGxlKTtcbiAgICB0aGlzLnVpTGF5ZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgaXNUaXRsZSk7XG5cbiAgICBpZiAoaXNUaXRsZSkgcmV0dXJuO1xuXG4gICAgLy8gVG9wIHRlbGVtZXRyeVxuICAgIHRoaXMuaHVkT3JkZXJOYW1lLnRleHRDb250ZW50ID0gc25hcC5vcmRlci5zaG9ydE5hbWU7XG4gICAgdGhpcy5odWRMYXllci50ZXh0Q29udGVudCA9IGAke01hdGgubWluKHNuYXAubGF5ZXJJbmRleCArIDEsIHNuYXAub3JkZXIubGF5ZXJzKX0gLyAke3NuYXAub3JkZXIubGF5ZXJzfWA7XG4gICAgdGhpcy5odWRZaWVsZC50ZXh0Q29udGVudCA9IGAke3NuYXAueWllbGRQY3R9JWA7XG4gICAgdGhpcy5odWRZaWVsZC5jbGFzc05hbWUgPVxuICAgICAgJ3BpbGwtdmFsICcgKyAoc25hcC55aWVsZFBjdCA+PSA4NSA/ICdnb29kJyA6IHNuYXAueWllbGRQY3QgPj0gc25hcC5vcmRlci5taW5ZaWVsZFBjdCA/ICcnIDogJ2RhbmdlcicpO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG5cbiAgICB0aGlzLmh1ZER1c3QudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5kdXN0Q291bnQpO1xuICAgIHRoaXMuaHVkRHVzdC5jbGFzc05hbWUgPSAncGlsbC12YWwgJyArIChzbmFwLmR1c3RDb3VudCA9PT0gMCA/ICdnb29kJyA6ICdkYW5nZXInKTtcbiAgICB0aGlzLnBpbGxEdXN0LmNsYXNzTGlzdC50b2dnbGUoJ2FsZXJ0Jywgc25hcC5kdXN0Q291bnQgPiAwICYmIHNuYXAuc3RhZ2UgPT09ICdFVVYnKTtcblxuICAgIC8vIFRoZXJtYWwgdGVsZW1ldHJ5XG4gICAgdGhpcy5waWxsVGhlcm1hbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc25hcC5vcmRlci50aGVybWFsRHJpZnQpO1xuICAgIGlmIChzbmFwLm9yZGVyLnRoZXJtYWxEcmlmdCkge1xuICAgICAgdGhpcy5odWRUaGVybWFsLnRleHRDb250ZW50ID0gYCR7c25hcC50aGVybWFsVGVtcC50b0ZpeGVkKDEpfVx1MDBCMENgO1xuICAgICAgdGhpcy5odWRUaGVybWFsLmNsYXNzTmFtZSA9ICdwaWxsLXZhbCAnICsgKHNuYXAudGhlcm1hbEFsZXJ0ID8gJ2RhbmdlcicgOiAnZ29vZCcpO1xuICAgICAgdGhpcy5waWxsVGhlcm1hbC5jbGFzc0xpc3QudG9nZ2xlKCdhbGVydCcsIHNuYXAudGhlcm1hbEFsZXJ0KTtcbiAgICB9XG5cbiAgICAvLyBQcmVzc3VyZSB0ZWxlbWV0cnlcbiAgICB0aGlzLnBpbGxQcmVzc3VyZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc25hcC5vcmRlci5wcmVzc3VyZUhhemFyZCk7XG4gICAgaWYgKHNuYXAub3JkZXIucHJlc3N1cmVIYXphcmQpIHtcbiAgICAgIHRoaXMuaHVkUHJlc3N1cmUudGV4dENvbnRlbnQgPSBgJHtzbmFwLnByZXNzdXJlS3BhLnRvRml4ZWQoMCl9IGtQYWA7XG4gICAgICB0aGlzLmh1ZFByZXNzdXJlLmNsYXNzTmFtZSA9ICdwaWxsLXZhbCAnICsgKHNuYXAucHJlc3N1cmVBbGVydCA/ICdkYW5nZXInIDogJ2N5YW4nKTtcbiAgICAgIHRoaXMucGlsbFByZXNzdXJlLmNsYXNzTGlzdC50b2dnbGUoJ2FsZXJ0Jywgc25hcC5wcmVzc3VyZUFsZXJ0KTtcbiAgICB9XG5cbiAgICAvLyBQaXBlbGluZSBzdGFnZSBjaGlwc1xuICAgIGNvbnN0IG9yZGVySWR4TWFwOiBSZWNvcmQ8TGl0aG9TdGFnZSwgbnVtYmVyPiA9IHtcbiAgICAgIENPQVQ6IDAsXG4gICAgICBFVVY6IDEsXG4gICAgICBFVENIOiAyLFxuICAgICAgRE9QSU5HOiAzLFxuICAgICAgSU5TUEVDVDogNCxcbiAgICB9O1xuICAgIGNvbnN0IGFjdGl2ZU51bSA9IG9yZGVySWR4TWFwW3NuYXAuc3RhZ2VdO1xuICAgIHRoaXMuc3RhZ2VDaGlwcy5mb3JFYWNoKChjaGlwLCBpKSA9PiB7XG4gICAgICBjaGlwLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGkgPT09IGFjdGl2ZU51bSk7XG4gICAgICBjaGlwLmNsYXNzTGlzdC50b2dnbGUoJ2RvbmUnLCBpIDwgYWN0aXZlTnVtKTtcbiAgICB9KTtcblxuICAgIC8vIExpdmUgbWVudG9yIHRpcFxuICAgIHRoaXMubWVudG9yVGlwVGV4dC5pbm5lckhUTUwgPSBzbmFwLm1lbnRvclRpcDtcblxuICAgIC8vIFJlYnVpbGQgYWN0aW9uIGNvbnNvbGUgRE9NIG9ubHkgd2hlbiBzdGFnZSBvciBvcmRlciBjaGFuZ2VzXG4gICAgaWYgKHRoaXMubGFzdFJlbmRlcmVkU3RhZ2UgIT09IHNuYXAuc3RhZ2UgfHwgdGhpcy5sYXN0T3JkZXJJZCAhPT0gc25hcC5vcmRlci5pZCkge1xuICAgICAgdGhpcy5sYXN0UmVuZGVyZWRTdGFnZSA9IHNuYXAuc3RhZ2U7XG4gICAgICB0aGlzLmxhc3RPcmRlcklkID0gc25hcC5vcmRlci5pZDtcbiAgICAgIHRoaXMuYnVpbGRBY3Rpb25Db25zb2xlKHNuYXApO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZUFjdGlvbkNvbnNvbGVMaXZlKHNuYXApO1xuXG4gICAgLy8gQ29uY2VwdCBNb2RhbFxuICAgIGNvbnN0IGNvbmNlcHRJZCA9IHNuYXAuYWN0aXZlQ29uY2VwdD8uaWQgPz8gbnVsbDtcbiAgICBpZiAoY29uY2VwdElkICE9PSB0aGlzLmxhc3RDb25jZXB0SWQpIHtcbiAgICAgIHRoaXMubGFzdENvbmNlcHRJZCA9IGNvbmNlcHRJZDtcbiAgICAgIGlmIChzbmFwLmFjdGl2ZUNvbmNlcHQpIHtcbiAgICAgICAgdGhpcy5jb25jZXB0VGFnLnRleHRDb250ZW50ID0gc25hcC5hY3RpdmVDb25jZXB0LnRhZztcbiAgICAgICAgdGhpcy5jb25jZXB0VGl0bGUudGV4dENvbnRlbnQgPSBzbmFwLmFjdGl2ZUNvbmNlcHQudGl0bGU7XG4gICAgICAgIHRoaXMuY29uY2VwdEJvZHkudGV4dENvbnRlbnQgPSBzbmFwLmFjdGl2ZUNvbmNlcHQuYm9keTtcbiAgICAgICAgdGhpcy5jb25jZXB0RmFjdC50ZXh0Q29udGVudCA9IHNuYXAuYWN0aXZlQ29uY2VwdC5mYWN0O1xuICAgICAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN1bW1hcnkgTW9kYWxcbiAgICBjb25zdCBzdW1LZXkgPSBzbmFwLnN1bW1hcnlcbiAgICAgID8gYCR7c25hcC5zdW1tYXJ5Lm9yZGVySWR9XyR7c25hcC5zdW1tYXJ5LnlpZWxkUGN0fV8ke3NuYXAuc3VtbWFyeS5wYXNzZWR9YFxuICAgICAgOiAnJztcbiAgICBpZiAoc3VtS2V5ICE9PSB0aGlzLmxhc3RTdW1tYXJ5S2V5KSB7XG4gICAgICB0aGlzLmxhc3RTdW1tYXJ5S2V5ID0gc3VtS2V5O1xuICAgICAgaWYgKHNuYXAuc3VtbWFyeSkge1xuICAgICAgICBjb25zdCBzID0gc25hcC5zdW1tYXJ5O1xuICAgICAgICB0aGlzLnN1bW1hcnlUYWcudGV4dENvbnRlbnQgPSBzLnBhc3NlZCA/ICdXQUZFUiBRQyBQQVNTRUQnIDogJ1dBRkVSIFFDIFJFSkVDVEVEJztcbiAgICAgICAgdGhpcy5zdW1tYXJ5VGl0bGUudGV4dENvbnRlbnQgPSBzLm9yZGVyTmFtZTtcbiAgICAgICAgdGhpcy5zdW1ZaWVsZC50ZXh0Q29udGVudCA9IGAke3MueWllbGRQY3R9JWA7XG4gICAgICAgIHRoaXMuc3VtRGllcy50ZXh0Q29udGVudCA9IGAke3MuZ29vZERpZXN9IC8gJHtzLnRvdGFsRGllc31gO1xuICAgICAgICB0aGlzLnN1bUdyYWRlLnRleHRDb250ZW50ID0gcy5ncmFkZTtcbiAgICAgICAgdGhpcy5zdW1HcmFkZS5jbGFzc05hbWUgPVxuICAgICAgICAgICd5aWVsZC1zdGF0LXZhbCAnICtcbiAgICAgICAgICAocy5ncmFkZSA9PT0gJ1MnXG4gICAgICAgICAgICA/ICdncmFkZS1zJ1xuICAgICAgICAgICAgOiBzLmdyYWRlID09PSAnQSdcbiAgICAgICAgICAgID8gJ2dyYWRlLWEnXG4gICAgICAgICAgICA6IHMuZ3JhZGUgPT09ICdCJyB8fCBzLmdyYWRlID09PSAnQydcbiAgICAgICAgICAgID8gJ2dyYWRlLWInXG4gICAgICAgICAgICA6ICdncmFkZS1mYWlsJyk7XG4gICAgICAgIHRoaXMuc3VtbWFyeUZlZWRiYWNrLnRleHRDb250ZW50ID0gcy5mZWVkYmFjaztcbiAgICAgICAgaWYgKHMudW5sb2NrVG9vbCAmJiBzLnVubG9ja0Rlc2NyaXB0aW9uKSB7XG4gICAgICAgICAgdGhpcy5zdW1tYXJ5VW5sb2NrLmlubmVySFRNTCA9IGA8c3Ryb25nPlVubG9ja2VkOiAke3MudW5sb2NrVG9vbH08L3N0cm9uZz4gXHUyMDE0ICR7cy51bmxvY2tEZXNjcmlwdGlvbn1gO1xuICAgICAgICAgIHRoaXMuc3VtbWFyeVVubG9jay5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnN1bW1hcnlVbmxvY2suY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgaGFzTmV4dCA9IHNuYXAucGxheWVyLm9yZGVySW5kZXggPCBPUkRFUlMubGVuZ3RoIC0gMTtcbiAgICAgICAgdGhpcy5idG5TdW1tYXJ5TmV4dC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhcy5wYXNzZWQpO1xuICAgICAgICB0aGlzLmJ0blN1bW1hcnlOZXh0LnRleHRDb250ZW50ID0gaGFzTmV4dCA/ICdORVhUIE9SREVSJyA6ICdQTEFZIEFHQUlOIChPUkRFUiAxKSc7XG4gICAgICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEFjdGlvbkNvbnNvbGUoc25hcDogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGlvbkNvbnNvbGUuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBpZiAoc25hcC5zdGFnZSA9PT0gJ0NPQVQnKSB7XG4gICAgICBjb25zdCBtZXRlciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgbWV0ZXIuY2xhc3NOYW1lID0gJ21ldGVyLXdyYXAnO1xuICAgICAgbWV0ZXIuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItbGFiZWwtcm93XCI+PHNwYW4+UGhvdG9yZXNpc3QgRmlsbTwvc3Bhbj48c3BhbiBpZD1cImxpdmUtY29hdC1wY3RcIj4wJTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLXRyYWNrXCI+PGRpdiBjbGFzcz1cIm1ldGVyLWZpbGxcIiBpZD1cImxpdmUtY29hdC1maWxsXCI+PC9kaXY+PC9kaXY+XG4gICAgICBgO1xuICAgICAgY29uc3Qgc3BpbkJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgc3BpbkJ0bi5pZCA9ICdidG4tc3Bpbi1jb2F0JztcbiAgICAgIHNwaW5CdG4uY2xhc3NOYW1lID0gJ2FjdGlvbi1idG4gcHJpbWFyeSc7XG4gICAgICBzcGluQnRuLnRleHRDb250ZW50ID0gJ0hPTEQ6IFNQSU4gQ09BVCc7XG4gICAgICBzcGluQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uU3BpbkhvbGRDaGFuZ2UodHJ1ZSkpO1xuICAgICAgc3BpbkJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoKSA9PiB0aGlzLmFjdGlvbnMub25TcGluSG9sZENoYW5nZShmYWxzZSkpO1xuICAgICAgc3BpbkJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCAoKSA9PiB0aGlzLmFjdGlvbnMub25TcGluSG9sZENoYW5nZShmYWxzZSkpO1xuICAgICAgc3BpbkJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uU3BpbkhvbGRDaGFuZ2UoZmFsc2UpKTtcbiAgICAgIHNwaW5CdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25TcGluVGFwKCkpO1xuICAgICAgdGhpcy5hY3Rpb25Db25zb2xlLmFwcGVuZENoaWxkKG1ldGVyKTtcbiAgICAgIHRoaXMuYWN0aW9uQ29uc29sZS5hcHBlbmRDaGlsZChzcGluQnRuKTtcbiAgICB9IGVsc2UgaWYgKHNuYXAuc3RhZ2UgPT09ICdFVVYnKSB7XG4gICAgICBjb25zdCBudWRnZVBhZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgbnVkZ2VQYWQuY2xhc3NOYW1lID0gJ251ZGdlLXBhZCc7XG4gICAgICBjb25zdCBkaXJzOiBBcnJheTxbc3RyaW5nLCBudW1iZXIsIG51bWJlcl0+ID0gW1xuICAgICAgICBbJ1x1MjVDMCcsIC0wLjAyNSwgMF0sXG4gICAgICAgIFsnXHUyNUIyJywgMCwgLTAuMDI1XSxcbiAgICAgICAgWydcdTI1QkMnLCAwLCAwLjAyNV0sXG4gICAgICAgIFsnXHUyNUI2JywgMC4wMjUsIDBdLFxuICAgICAgXTtcbiAgICAgIGZvciAoY29uc3QgW2xhYmVsLCBkeCwgZHldIG9mIGRpcnMpIHtcbiAgICAgICAgY29uc3QgYiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBiLmNsYXNzTmFtZSA9ICdudWRnZS1idG4nO1xuICAgICAgICBiLnRleHRDb250ZW50ID0gbGFiZWw7XG4gICAgICAgIGIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25OdWRnZU1hc2soZHgsIGR5KSk7XG4gICAgICAgIG51ZGdlUGFkLmFwcGVuZENoaWxkKGIpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBmaXJlQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBmaXJlQnRuLmlkID0gJ2J0bi1maXJlLWV1dic7XG4gICAgICBmaXJlQnRuLmNsYXNzTmFtZSA9ICdhY3Rpb24tYnRuIHByaW1hcnknO1xuICAgICAgZmlyZUJ0bi50ZXh0Q29udGVudCA9ICdGSVJFIEVVViBMQVNFUic7XG4gICAgICBmaXJlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uRmlyZUV1digpKTtcblxuICAgICAgdGhpcy5hY3Rpb25Db25zb2xlLmFwcGVuZENoaWxkKG51ZGdlUGFkKTtcbiAgICAgIHRoaXMuYWN0aW9uQ29uc29sZS5hcHBlbmRDaGlsZChmaXJlQnRuKTtcbiAgICB9IGVsc2UgaWYgKHNuYXAuc3RhZ2UgPT09ICdFVENIJykge1xuICAgICAgY29uc3QgbWV0ZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIG1ldGVyLmNsYXNzTmFtZSA9ICdtZXRlci13cmFwJztcbiAgICAgIG1ldGVyLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLWxhYmVsLXJvd1wiPjxzcGFuPkV0Y2ggRGVwdGg8L3NwYW4+PHNwYW4gaWQ9XCJsaXZlLWV0Y2gtcGN0XCI+MCU8L3NwYW4+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci10cmFja1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci10YXJnZXRcIj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItZmlsbFwiIGlkPVwibGl2ZS1ldGNoLWZpbGxcIj48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgY29uc3QgZXRjaEJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgZXRjaEJ0bi5pZCA9ICdidG4tZXRjaC1hY3Rpb24nO1xuICAgICAgZXRjaEJ0bi5jbGFzc05hbWUgPSAnYWN0aW9uLWJ0biBwcmltYXJ5JztcbiAgICAgIGV0Y2hCdG4udGV4dENvbnRlbnQgPSAnU1RBUlQgRVRDSCBCQVRIJztcbiAgICAgIGV0Y2hCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25FdGNoQWN0aW9uKCkpO1xuICAgICAgdGhpcy5hY3Rpb25Db25zb2xlLmFwcGVuZENoaWxkKG1ldGVyKTtcbiAgICAgIHRoaXMuYWN0aW9uQ29uc29sZS5hcHBlbmRDaGlsZChldGNoQnRuKTtcbiAgICB9IGVsc2UgaWYgKHNuYXAuc3RhZ2UgPT09ICdET1BJTkcnKSB7XG4gICAgICBjb25zdCBuQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBuQnRuLmlkID0gJ2J0bi1pb24tbic7XG4gICAgICBuQnRuLmNsYXNzTmFtZSA9ICdhY3Rpb24tYnRuIGN5YW4gc2VsZWN0ZWQnO1xuICAgICAgbkJ0bi50ZXh0Q29udGVudCA9ICdOLUlPTiAoQ1lBTiknO1xuICAgICAgbkJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblNlbGVjdElvbignTicpKTtcblxuICAgICAgY29uc3QgcEJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgcEJ0bi5pZCA9ICdidG4taW9uLXAnO1xuICAgICAgcEJ0bi5jbGFzc05hbWUgPSAnYWN0aW9uLWJ0biB2aW9sZXQnO1xuICAgICAgcEJ0bi50ZXh0Q29udGVudCA9ICdQLUlPTiAoVklPTEVUKSc7XG4gICAgICBwQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uU2VsZWN0SW9uKCdQJykpO1xuXG4gICAgICBjb25zdCBjb3VudFNwYW4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNvdW50U3Bhbi5pZCA9ICdsaXZlLWRvcGUtY291bnQnO1xuICAgICAgY291bnRTcGFuLnN0eWxlLmZvbnRTaXplID0gJzE0cHgnO1xuICAgICAgY291bnRTcGFuLnN0eWxlLmZvbnRXZWlnaHQgPSAnNzAwJztcbiAgICAgIGNvdW50U3Bhbi5zdHlsZS5jb2xvciA9ICcjMDBmMGZmJztcbiAgICAgIGNvdW50U3Bhbi50ZXh0Q29udGVudCA9ICcwIC8gOCc7XG5cbiAgICAgIHRoaXMuYWN0aW9uQ29uc29sZS5hcHBlbmRDaGlsZChuQnRuKTtcbiAgICAgIHRoaXMuYWN0aW9uQ29uc29sZS5hcHBlbmRDaGlsZChwQnRuKTtcbiAgICAgIHRoaXMuYWN0aW9uQ29uc29sZS5hcHBlbmRDaGlsZChjb3VudFNwYW4pO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBzY2FuTGFiZWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHNjYW5MYWJlbC5zdHlsZS5mb250U2l6ZSA9ICcxNXB4JztcbiAgICAgIHNjYW5MYWJlbC5zdHlsZS5mb250V2VpZ2h0ID0gJzcwMCc7XG4gICAgICBzY2FuTGFiZWwuc3R5bGUuY29sb3IgPSAnIzM0ZDM5OSc7XG4gICAgICBzY2FuTGFiZWwudGV4dENvbnRlbnQgPSAnU0NBTk5JTkcgV0FGRVIgRElFIFlJRUxELi4uJztcbiAgICAgIHRoaXMuYWN0aW9uQ29uc29sZS5hcHBlbmRDaGlsZChzY2FuTGFiZWwpO1xuICAgIH1cblxuICAgIC8vIEFsd2F5cyBhcHBlbmQgSEVQQSBBaXIgU2hvd2VyIGJ1dHRvbiBvbiBhY3RpdmUgZmFicmljYXRpb24gc3RhZ2VzXG4gICAgaWYgKHNuYXAuc3RhZ2UgIT09ICdJTlNQRUNUJykge1xuICAgICAgY29uc3QgaGVwYUJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgaGVwYUJ0bi5pZCA9ICdidG4taGVwYSc7XG4gICAgICBoZXBhQnRuLmNsYXNzTmFtZSA9ICdhY3Rpb24tYnRuIGN5YW4nO1xuICAgICAgaGVwYUJ0bi50ZXh0Q29udGVudCA9ICdIRVBBIFNIT1dFUic7XG4gICAgICBoZXBhQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uSGVwYSgpKTtcbiAgICAgIHRoaXMuYWN0aW9uQ29uc29sZS5hcHBlbmRDaGlsZChoZXBhQnRuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUFjdGlvbkNvbnNvbGVMaXZlKHNuYXA6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgaWYgKHNuYXAuc3RhZ2UgPT09ICdDT0FUJykge1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZChzbmFwLmNvYXRQcm9ncmVzcyAqIDEwMCk7XG4gICAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsaXZlLWNvYXQtcGN0Jyk7XG4gICAgICBjb25zdCBmaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xpdmUtY29hdC1maWxsJyk7XG4gICAgICBpZiAoZWwpIGVsLnRleHRDb250ZW50ID0gYCR7cGN0fSVgO1xuICAgICAgaWYgKGZpbGwpIGZpbGwuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG4gICAgfSBlbHNlIGlmIChzbmFwLnN0YWdlID09PSAnRVVWJykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1maXJlLWV1dicpIGFzIEhUTUxCdXR0b25FbGVtZW50IHwgbnVsbDtcbiAgICAgIGlmIChidG4pIHtcbiAgICAgICAgYnRuLmRpc2FibGVkID0gc25hcC5ldXZGaXJpbmc7XG4gICAgICAgIGlmIChzbmFwLmV1dkZpcmluZykge1xuICAgICAgICAgIGJ0bi50ZXh0Q29udGVudCA9ICdFWFBPU0lORyBFVVYuLi4nO1xuICAgICAgICAgIGJ0bi5jbGFzc05hbWUgPSAnYWN0aW9uLWJ0biBjeWFuJztcbiAgICAgICAgfSBlbHNlIGlmIChzbmFwLm1hc2tBbGlnbmVkKSB7XG4gICAgICAgICAgYnRuLnRleHRDb250ZW50ID0gJ0ZJUkUgRVVWIExBU0VSIChMT0NLRUQpJztcbiAgICAgICAgICBidG4uY2xhc3NOYW1lID0gJ2FjdGlvbi1idG4gZ29vZCc7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgYnRuLnRleHRDb250ZW50ID0gJ0ZJUkUgRVVWIExBU0VSJztcbiAgICAgICAgICBidG4uY2xhc3NOYW1lID0gJ2FjdGlvbi1idG4gcHJpbWFyeSc7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHNuYXAuc3RhZ2UgPT09ICdFVENIJykge1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHNuYXAuZXRjaERlcHRoICogMTAwKSk7XG4gICAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsaXZlLWV0Y2gtcGN0Jyk7XG4gICAgICBjb25zdCBmaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xpdmUtZXRjaC1maWxsJyk7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWV0Y2gtYWN0aW9uJyk7XG4gICAgICBpZiAoZWwpIGVsLnRleHRDb250ZW50ID0gYCR7cGN0fSVgO1xuICAgICAgaWYgKGZpbGwpIHtcbiAgICAgICAgZmlsbC5zdHlsZS53aWR0aCA9IGAke3BjdH0lYDtcbiAgICAgICAgZmlsbC5zdHlsZS5iYWNrZ3JvdW5kID1cbiAgICAgICAgICBzbmFwLmV0Y2hEZXB0aCA+PSAwLjcyICYmIHNuYXAuZXRjaERlcHRoIDw9IDAuOTZcbiAgICAgICAgICAgID8gJ2xpbmVhci1ncmFkaWVudCg5MGRlZywgIzM0ZDM5OSwgIzAwZjBmZiknXG4gICAgICAgICAgICA6IHNuYXAuZXRjaERlcHRoID4gMC45NlxuICAgICAgICAgICAgPyAnI2ZmNGQ0ZidcbiAgICAgICAgICAgIDogJ2xpbmVhci1ncmFkaWVudCg5MGRlZywgI2ZmYjAwMCwgIzIyZDNlZSknO1xuICAgICAgfVxuICAgICAgaWYgKGJ0bikge1xuICAgICAgICBpZiAoc25hcC5ldGNoQWN0aXZlKSB7XG4gICAgICAgICAgYnRuLnRleHRDb250ZW50ID0gJ05FVVRSQUxJWkUgQUNJRCEnO1xuICAgICAgICAgIGJ0bi5jbGFzc05hbWUgPVxuICAgICAgICAgICAgc25hcC5ldGNoRGVwdGggPj0gMC43MiAmJiBzbmFwLmV0Y2hEZXB0aCA8PSAwLjk2XG4gICAgICAgICAgICAgID8gJ2FjdGlvbi1idG4gZ29vZCdcbiAgICAgICAgICAgICAgOiBzbmFwLmV0Y2hEZXB0aCA+IDAuOTZcbiAgICAgICAgICAgICAgPyAnYWN0aW9uLWJ0biBkYW5nZXInXG4gICAgICAgICAgICAgIDogJ2FjdGlvbi1idG4gcHJpbWFyeSc7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgYnRuLnRleHRDb250ZW50ID0gJ1NUQVJUIEVUQ0ggQkFUSCc7XG4gICAgICAgICAgYnRuLmNsYXNzTmFtZSA9ICdhY3Rpb24tYnRuIHByaW1hcnknO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChzbmFwLnN0YWdlID09PSAnRE9QSU5HJykge1xuICAgICAgY29uc3QgbkJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taW9uLW4nKTtcbiAgICAgIGNvbnN0IHBCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWlvbi1wJyk7XG4gICAgICBjb25zdCBjb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsaXZlLWRvcGUtY291bnQnKTtcbiAgICAgIGlmIChuQnRuKSBuQnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgc25hcC5zZWxlY3RlZElvbiA9PT0gJ04nKTtcbiAgICAgIGlmIChwQnRuKSBwQnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgc25hcC5zZWxlY3RlZElvbiA9PT0gJ1AnKTtcbiAgICAgIGlmIChjb3VudCkgY291bnQudGV4dENvbnRlbnQgPSBgJHtzbmFwLmRvcGluZ0RvbmV9IC8gJHtzbmFwLmRvcGluZ1RvdGFsfSBEaWVzYDtcbiAgICB9XG5cbiAgICBjb25zdCBoZXBhQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oZXBhJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsO1xuICAgIGlmIChoZXBhQnRuKSB7XG4gICAgICBpZiAoc25hcC5oZXBhQ29vbGRvd24gPiAwLjA1KSB7XG4gICAgICAgIGhlcGFCdG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICBoZXBhQnRuLnRleHRDb250ZW50ID0gYEhFUEEgKCR7TWF0aC5jZWlsKHNuYXAuaGVwYUNvb2xkb3duKX1zKWA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBoZXBhQnRuLmRpc2FibGVkID0gZmFsc2U7XG4gICAgICAgIGhlcGFCdG4udGV4dENvbnRlbnQgPSBzbmFwLmR1c3RDb3VudCA+IDAgPyBgSEVQQSAoJHtzbmFwLmR1c3RDb3VudH0pYCA6ICdIRVBBIFNIT1dFUic7XG4gICAgICB9XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgRmFiSHVkIH0gZnJvbSAnLi4vaHVkJztcbmltcG9ydCB7IEZhYkF1ZGlvIH0gZnJvbSAnLi4vc291bmQnO1xuaW1wb3J0IHsgV2FmZXJTaW11bGF0aW9uIH0gZnJvbSAnLi4vd2FmZXInO1xuaW1wb3J0IHsgT1JERVJTIH0gZnJvbSAnLi4vZGF0YSc7XG5cbmludGVyZmFjZSBTcGFya1BhcnRpY2xlIHtcbiAgbng6IG51bWJlcjtcbiAgbnk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEZhYlNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHVibGljIHNpbSE6IFdhZmVyU2ltdWxhdGlvbjtcbiAgcHVibGljIGZhYkF1ZGlvITogRmFiQXVkaW87XG4gIHB1YmxpYyBodWQhOiBGYWJIdWQ7XG5cbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNodWNrSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgd2FmZXJHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgb3ZlcmxheUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIHdhZmVyQ3ggPSA2NDA7XG4gIHByaXZhdGUgd2FmZXJDeSA9IDM2MDtcbiAgcHJpdmF0ZSB3YWZlclJhZGl1cyA9IDE5MDtcblxuICBwcml2YXRlIGRyYWdnaW5nTWFzayA9IGZhbHNlO1xuICBwcml2YXRlIHBhaW50aW5nSW9uID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFBvaW50ZXJYID0gMDtcbiAgcHJpdmF0ZSBsYXN0UG9pbnRlclkgPSAwO1xuXG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBoZXBhU3dlZXBQcm9ncmVzcyA9IC0xO1xuXG4gIHByaXZhdGUgY3Vyc29ycz86IFBoYXNlci5UeXBlcy5JbnB1dC5LZXlib2FyZC5DdXJzb3JLZXlzO1xuICBwcml2YXRlIGtleVc/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleUE/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVM/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleUQ/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuXG4gIHByaXZhdGUgb25SZXNpemVCb3VuZD86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvbktleURvd25Cb3VuZD86IChldjogS2V5Ym9hcmRFdmVudCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0ZhYlNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2xlYW5yb29tX2JlbmNoJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jbGVhbnJvb21fYmVuY2gucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd3YWZlcl9jaHVjaycsICdhc3NldHMvc3ByaXRlcy93YWZlcl9jaHVjay5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5zcGFya3MgPSBbXTtcbiAgICB0aGlzLmhlcGFTd2VlcFByb2dyZXNzID0gLTE7XG4gICAgdGhpcy5kcmFnZ2luZ01hc2sgPSBmYWxzZTtcbiAgICB0aGlzLnBhaW50aW5nSW9uID0gZmFsc2U7XG5cbiAgICAvLyBCYWNrZ3JvdW5kIG9wdGljYWwgYmVuY2hcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY2xlYW5yb29tX2JlbmNoJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIFByZWNpc2lvbiB2YWN1dW0gd2FmZXIgY2h1Y2tcbiAgICB0aGlzLmNodWNrSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnd2FmZXJfY2h1Y2snKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDIpO1xuXG4gICAgLy8gRHluYW1pYyBpcmlkZXNjZW50IHNpbGljb24gd2FmZXIgJiBkaWUgZ3JpZFxuICAgIHRoaXMud2FmZXJHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMub3ZlcmxheUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG5cbiAgICAvLyBSZXNwb25zaXZlIGxheW91dFxuICAgIHRoaXMubGF5b3V0U2NlbmUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMub25SZXNpemVCb3VuZCA9IChzaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dFNjZW5lKHNpemUud2lkdGgsIHNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG5cbiAgICAvLyBEaXJlY3QgcG9pbnRlci90b3VjaCBpbnRlcmFjdGlvbnMgb24gdGhlIHdhZmVyXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIHRoaXMuZmFiQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnNpbS5pc01vZGFsT3BlbigpKSByZXR1cm47XG5cbiAgICAgIGNvbnN0IHsgbngsIG55IH0gPSB0aGlzLnNjcmVlblRvTm9ybShwb2ludGVyLngsIHBvaW50ZXIueSk7XG5cbiAgICAgIC8vIDEuIEFsd2F5cyBhbGxvdyB0YXBwaW5nL2NsaWNraW5nIGR1c3QgcGFydGljbGVzIHRvIHphcCB0aGVtXG4gICAgICBpZiAodGhpcy5zaW0udHJ5WmFwRHVzdEF0KG54LCBueSkpIHtcbiAgICAgICAgaWYgKHR5cGVvZiBuYXZpZ2F0b3IgIT09ICd1bmRlZmluZWQnICYmIG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoMTIpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgY29uc3QgaW5zaWRlV2FmZXIgPSBNYXRoLmh5cG90KG54LCBueSkgPD0gMS4xO1xuICAgICAgaWYgKCFpbnNpZGVXYWZlcikgcmV0dXJuO1xuXG4gICAgICBpZiAodGhpcy5zaW0uc3RhZ2UgPT09ICdDT0FUJykge1xuICAgICAgICB0aGlzLnNpbS5zZXRTcGluSG9sZGluZyh0cnVlKTtcbiAgICAgICAgdGhpcy5zaW0udGFwU3BpbkJvb3N0KCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2ltLnN0YWdlID09PSAnRVVWJyAmJiAhdGhpcy5zaW0uZXV2RmlyaW5nKSB7XG4gICAgICAgIHRoaXMuZHJhZ2dpbmdNYXNrID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5sYXN0UG9pbnRlclggPSBwb2ludGVyLng7XG4gICAgICAgIHRoaXMubGFzdFBvaW50ZXJZID0gcG9pbnRlci55O1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNpbS5zdGFnZSA9PT0gJ0VUQ0gnKSB7XG4gICAgICAgIHRoaXMuc2ltLnRvZ2dsZUV0Y2hPck5ldXRyYWxpemUoKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zaW0uc3RhZ2UgPT09ICdET1BJTkcnKSB7XG4gICAgICAgIHRoaXMucGFpbnRpbmdJb24gPSB0cnVlO1xuICAgICAgICB0aGlzLnNpbS50cnlJbXBsYW50QXQobngsIG55KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zaW0uaXNNb2RhbE9wZW4oKSkgcmV0dXJuO1xuXG4gICAgICBpZiAodGhpcy5kcmFnZ2luZ01hc2sgJiYgcG9pbnRlci5pc0Rvd24gJiYgdGhpcy5zaW0uc3RhZ2UgPT09ICdFVVYnKSB7XG4gICAgICAgIGNvbnN0IGR4ID0gKHBvaW50ZXIueCAtIHRoaXMubGFzdFBvaW50ZXJYKSAvIHRoaXMud2FmZXJSYWRpdXM7XG4gICAgICAgIGNvbnN0IGR5ID0gKHBvaW50ZXIueSAtIHRoaXMubGFzdFBvaW50ZXJZKSAvIHRoaXMud2FmZXJSYWRpdXM7XG4gICAgICAgIHRoaXMubGFzdFBvaW50ZXJYID0gcG9pbnRlci54O1xuICAgICAgICB0aGlzLmxhc3RQb2ludGVyWSA9IHBvaW50ZXIueTtcbiAgICAgICAgdGhpcy5zaW0ubnVkZ2VNYXNrKGR4LCBkeSk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMucGFpbnRpbmdJb24gJiYgcG9pbnRlci5pc0Rvd24gJiYgdGhpcy5zaW0uc3RhZ2UgPT09ICdET1BJTkcnKSB7XG4gICAgICAgIGNvbnN0IHsgbngsIG55IH0gPSB0aGlzLnNjcmVlblRvTm9ybShwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICAgIHRoaXMuc2ltLnRyeUltcGxhbnRBdChueCwgbnkpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5kcmFnZ2luZ01hc2sgPSBmYWxzZTtcbiAgICAgIHRoaXMucGFpbnRpbmdJb24gPSBmYWxzZTtcbiAgICAgIHRoaXMuc2ltLnNldFNwaW5Ib2xkaW5nKGZhbHNlKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIGNvbnRyb2xzXG4gICAgaWYgKHRoaXMuaW5wdXQua2V5Ym9hcmQpIHtcbiAgICAgIHRoaXMuY3Vyc29ycyA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuY3JlYXRlQ3Vyc29yS2V5cygpO1xuICAgICAgdGhpcy5rZXlXID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlcpO1xuICAgICAgdGhpcy5rZXlBID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkEpO1xuICAgICAgdGhpcy5rZXlTID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlMpO1xuICAgICAgdGhpcy5rZXlEID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkQpO1xuICAgIH1cblxuICAgIHRoaXMub25LZXlEb3duQm91bmQgPSAoZXY6IEtleWJvYXJkRXZlbnQpID0+IHtcbiAgICAgIHRoaXMuZmFiQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZXYuY29kZSA9PT0gJ1NwYWNlJyB8fCBldi5jb2RlID09PSAnRW50ZXInKSkge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNpbS5zdGFydE5ld1Nlc3Npb24oMCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2ltLmFjdGl2ZUNvbmNlcHQgJiYgKGV2LmNvZGUgPT09ICdTcGFjZScgfHwgZXYuY29kZSA9PT0gJ0VudGVyJyB8fCBldi5jb2RlID09PSAnRXNjYXBlJykpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zaW0uZGlzbWlzc0NvbmNlcHQoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zaW0uaXNNb2RhbE9wZW4oKSkgcmV0dXJuO1xuXG4gICAgICBpZiAoZXYuY29kZSA9PT0gJ1NwYWNlJyB8fCBldi5jb2RlID09PSAnRW50ZXInKSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGlmICh0aGlzLnNpbS5zdGFnZSA9PT0gJ0NPQVQnKSB0aGlzLnNpbS50YXBTcGluQm9vc3QoKTtcbiAgICAgICAgZWxzZSBpZiAodGhpcy5zaW0uc3RhZ2UgPT09ICdFVVYnKSB0aGlzLnNpbS5maXJlRXV2TGFzZXIoKTtcbiAgICAgICAgZWxzZSBpZiAodGhpcy5zaW0uc3RhZ2UgPT09ICdFVENIJykgdGhpcy5zaW0udG9nZ2xlRXRjaE9yTmV1dHJhbGl6ZSgpO1xuICAgICAgfSBlbHNlIGlmIChldi5jb2RlID09PSAnS2V5SCcpIHtcbiAgICAgICAgdGhpcy5zaW0uYWN0aXZhdGVIZXBhKCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmNvZGUgPT09ICdEaWdpdDEnKSB7XG4gICAgICAgIHRoaXMuc2ltLnNlbGVjdElvbignTicpO1xuICAgICAgfSBlbHNlIGlmIChldi5jb2RlID09PSAnRGlnaXQyJykge1xuICAgICAgICB0aGlzLnNpbS5zZWxlY3RJb24oJ1AnKTtcbiAgICAgIH1cbiAgICB9O1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5vbktleURvd25Cb3VuZCk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLm9uUmVzaXplQm91bmQpIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgICAgaWYgKHRoaXMub25LZXlEb3duQm91bmQpIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5vbktleURvd25Cb3VuZCk7XG4gICAgfSk7XG5cbiAgICAvLyBOb3RpZnkgSFVEIHRoYXQgUGhhc2VyIHNjZW5lIGlzIGxpdmUgYW5kIHJlYWR5XG4gICAgdGhpcy5odWQuc2V0UmVhZHkodGhpcy5zaW0uc2F2ZSwgdGhpcy5mYWJBdWRpby5pc011dGVkKCkpO1xuICB9XG5cbiAgcHVibGljIHNwYXduU3BhcmtzKG54OiBudW1iZXIsIG55OiBudW1iZXIsIGNvbG9yOiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEyOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDEyICsgTWF0aC5yYW5kb20oKSAqIDAuNDtcbiAgICAgIGNvbnN0IHNwZCA9IDAuMjUgKyBNYXRoLnJhbmRvbSgpICogMC40NTtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICBueCxcbiAgICAgICAgbnksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGEpICogc3BkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuMixcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAyLjUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckhlcGFTd2VlcCgpOiB2b2lkIHtcbiAgICB0aGlzLmhlcGFTd2VlcFByb2dyZXNzID0gMDtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U2NlbmUodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIHByb3BvcnRpb25hbGx5XG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHcgLyAyMDQ4LCBoIC8gMTAyNCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMikuc2V0U2NhbGUoYmdTY2FsZSk7XG5cbiAgICAvLyBSZXNlcnZlIGNsZWFucm9vbSBIVUQgc2FmZSB6b25lcyB0b3AgJiBib3R0b21cbiAgICBjb25zdCBpc1Nob3J0TGFuZHNjYXBlID0gaCA8IDQ2MDtcbiAgICBjb25zdCB0b3BSZXNlcnZlID0gaXNTaG9ydExhbmRzY2FwZSA/IDU4IDogdyA8IDY0MCA/IDExMiA6IDEwODtcbiAgICBjb25zdCBib3R0b21SZXNlcnZlID0gaXNTaG9ydExhbmRzY2FwZSA/IDcyIDogdyA8IDY0MCA/IDE1MiA6IDE0MDtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxNTAsIGggLSB0b3BSZXNlcnZlIC0gYm90dG9tUmVzZXJ2ZSk7XG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMTUwLCB3IC0gMzIpO1xuXG4gICAgdGhpcy53YWZlckN4ID0gdyAvIDI7XG4gICAgdGhpcy53YWZlckN5ID0gdG9wUmVzZXJ2ZSArIGF2YWlsSCAvIDI7XG5cbiAgICBjb25zdCBjaHVja0RpYW1ldGVyID0gTWF0aC5taW4oYXZhaWxXLCBhdmFpbEgpICogMC45NjtcbiAgICBjb25zdCBjaHVja1NjYWxlID0gY2h1Y2tEaWFtZXRlciAvIDUxMjtcbiAgICB0aGlzLmNodWNrSW1hZ2Uuc2V0UG9zaXRpb24odGhpcy53YWZlckN4LCB0aGlzLndhZmVyQ3kpLnNldFNjYWxlKGNodWNrU2NhbGUpO1xuXG4gICAgLy8gSW5uZXIgcGxhdHRlciByYWRpdXMgZnJvbSBhc3NldCBtZXRhZGF0YTogMzM4LzUxMiA9IDAuNjYwIG9mIGNodWNrIGRpYW1ldGVyXG4gICAgdGhpcy53YWZlclJhZGl1cyA9IChjaHVja0RpYW1ldGVyICogKDMzOCAvIDUxMikpICogMC41ICogMC45NjtcbiAgfVxuXG4gIHByaXZhdGUgc2NyZWVuVG9Ob3JtKHg6IG51bWJlciwgeTogbnVtYmVyKTogeyBueDogbnVtYmVyOyBueTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7XG4gICAgICBueDogKHggLSB0aGlzLndhZmVyQ3gpIC8gdGhpcy53YWZlclJhZGl1cyxcbiAgICAgIG55OiAoeSAtIHRoaXMud2FmZXJDeSkgLyB0aGlzLndhZmVyUmFkaXVzLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIG5vcm1Ub1NjcmVlbihueDogbnVtYmVyLCBueTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy53YWZlckN4ICsgbnggKiB0aGlzLndhZmVyUmFkaXVzLFxuICAgICAgeTogdGhpcy53YWZlckN5ICsgbnkgKiB0aGlzLndhZmVyUmFkaXVzLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG5cbiAgICAvLyBDb250aW51b3VzIGtleWJvYXJkICYgaGFyZHdhcmUgZ2FtZXBhZCBtYXNrIGFsaWdubWVudFxuICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5zaW0uaXNNb2RhbE9wZW4oKSAmJiB0aGlzLnNpbS5zdGFnZSA9PT0gJ0VVVicgJiYgIXRoaXMuc2ltLmV1dkZpcmluZykge1xuICAgICAgbGV0IG14ID0gMDtcbiAgICAgIGxldCBteSA9IDA7XG4gICAgICBpZiAodGhpcy5jdXJzb3JzPy5sZWZ0LmlzRG93biB8fCB0aGlzLmtleUE/LmlzRG93bikgbXggLT0gMTtcbiAgICAgIGlmICh0aGlzLmN1cnNvcnM/LnJpZ2h0LmlzRG93biB8fCB0aGlzLmtleUQ/LmlzRG93bikgbXggKz0gMTtcbiAgICAgIGlmICh0aGlzLmN1cnNvcnM/LnVwLmlzRG93biB8fCB0aGlzLmtleVc/LmlzRG93bikgbXkgLT0gMTtcbiAgICAgIGlmICh0aGlzLmN1cnNvcnM/LmRvd24uaXNEb3duIHx8IHRoaXMua2V5Uz8uaXNEb3duKSBteSArPSAxO1xuXG4gICAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzID8gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCkgOiBbXTtcbiAgICAgIGNvbnN0IHBhZCA9IHBhZHNbMF07XG4gICAgICBpZiAocGFkKSB7XG4gICAgICAgIGlmIChNYXRoLmFicyhwYWQuYXhlc1swXSkgPiAwLjIpIG14ICs9IHBhZC5heGVzWzBdO1xuICAgICAgICBpZiAoTWF0aC5hYnMocGFkLmF4ZXNbMV0pID4gMC4yKSBteSArPSBwYWQuYXhlc1sxXTtcbiAgICAgICAgaWYgKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkKSB0aGlzLnNpbS5maXJlRXV2TGFzZXIoKTtcbiAgICAgIH1cblxuICAgICAgaWYgKG14ICE9PSAwIHx8IG15ICE9PSAwKSB7XG4gICAgICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QobXgsIG15KSB8fCAxO1xuICAgICAgICB0aGlzLnNpbS5udWRnZU1hc2soKG14IC8gbGVuKSAqIGR0ICogMC40MiwgKG15IC8gbGVuKSAqIGR0ICogMC40Mik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zaW0uc3RlcChkdCk7XG5cbiAgICAvLyBVcGRhdGUgc3BhcmtzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBzLmxpZmUgKz0gZHQ7XG4gICAgICBzLm54ICs9IHMudnggKiBkdDtcbiAgICAgIHMubnkgKz0gcy52eSAqIGR0O1xuICAgICAgaWYgKHMubGlmZSA+PSBzLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBIRVBBIGFpciBjdXJ0YWluIHZpc3VhbFxuICAgIGlmICh0aGlzLmhlcGFTd2VlcFByb2dyZXNzID49IDApIHtcbiAgICAgIHRoaXMuaGVwYVN3ZWVwUHJvZ3Jlc3MgKz0gZHQgKiAyLjE7XG4gICAgICBpZiAodGhpcy5oZXBhU3dlZXBQcm9ncmVzcyA+PSAxLjIpIHtcbiAgICAgICAgdGhpcy5oZXBhU3dlZXBQcm9ncmVzcyA9IC0xO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucmVuZGVyV2FmZXIoKTtcbiAgICB0aGlzLmh1ZC5zeW5jKHRoaXMuc2ltLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJXYWZlcigpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy53YWZlckdmeDtcbiAgICBjb25zdCBvdiA9IHRoaXMub3ZlcmxheUdmeDtcbiAgICBnLmNsZWFyKCk7XG4gICAgb3YuY2xlYXIoKTtcblxuICAgIGNvbnN0IHNoYWtlUHggPVxuICAgICAgdGhpcy5zaW0uc2Vpc21pY1NoYWtlID4gMFxuICAgICAgICA/IE1hdGguc2luKHRoaXMuc2ltLmVsYXBzZWQgKiA0OCkgKiAzLjUgKiB0aGlzLnNpbS5zZWlzbWljU2hha2VcbiAgICAgICAgOiAwO1xuICAgIGNvbnN0IGN4ID0gdGhpcy53YWZlckN4ICsgc2hha2VQeDtcbiAgICBjb25zdCBjeSA9IHRoaXMud2FmZXJDeSArIHNoYWtlUHggKiAwLjU7XG4gICAgY29uc3QgciA9IHRoaXMud2FmZXJSYWRpdXM7XG5cbiAgICAvLyAxLiBCYXNlIGlyaWRlc2NlbnQgY2lyY3VsYXIgc2lsaWNvbiB3YWZlclxuICAgIGcuZmlsbFN0eWxlKDB4MTMyMjM4LCAxKTtcbiAgICBnLmZpbGxDaXJjbGUoY3gsIGN5LCByKTtcblxuICAgIC8vIElyaWRlc2NlbnQgdGhpbi1maWxtIHNoaW1tZXIgYXJjcyAoY3lhbiAvIHRlYWwgLyB2aW9sZXQgc2hlZW4pXG4gICAgY29uc3Qgc2hpbW1lclBoYXNlID0gdGhpcy5zaW0uZWxhcHNlZCAqIDAuOSArIHRoaXMuc2ltLndhZmVyU3BpbkFuZ2xlICogMC4zO1xuICAgIGNvbnN0IGJhbmRDb2xvcnMgPSBbMHgwMGYwZmYsIDB4MzhiZGY4LCAweGE4NTVmNywgMHgyZGQ0YmZdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYmFuZENvbG9ycy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgYTAgPSBzaGltbWVyUGhhc2UgKyBpICogMS40NTtcbiAgICAgIGcubGluZVN0eWxlKHIgKiAwLjE0LCBiYW5kQ29sb3JzW2ldLCAwLjExKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLmFyYyhjeCwgY3ksIHIgKiAoMC40OCArIGkgKiAwLjExKSwgYTAsIGEwICsgMS4xNSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBXYWZlciBjaGFtZmVyIHJpbSAmIGZsYXQgb3JpZW50YXRpb24gbm90Y2ggYXQgYm90dG9tXG4gICAgZy5saW5lU3R5bGUoMi41LCAweDVlZWFkNCwgMC43NSk7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCByKTtcbiAgICBnLmZpbGxTdHlsZSgweDBiMTExYywgMSk7XG4gICAgZy5maWxsVHJpYW5nbGUoY3ggLSAxMCwgY3kgKyByICsgMiwgY3ggKyAxMCwgY3kgKyByICsgMiwgY3gsIGN5ICsgciAtIDkpO1xuXG4gICAgLy8gMi4gUGhvdG9yZXNpc3Qgc3Bpbi1jb2F0IHJhZGlhbCBnbG93IGR1cmluZyBDT0FUXG4gICAgaWYgKHRoaXMuc2ltLnN0YWdlID09PSAnQ09BVCcgJiYgdGhpcy5zaW0uY29hdFByb2dyZXNzID4gMCkge1xuICAgICAgY29uc3QgY3IgPSByICogTWF0aC5taW4oMSwgdGhpcy5zaW0uY29hdFByb2dyZXNzICogMS4wNSk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZmYjAwMCwgMC4yNCk7XG4gICAgICBnLmZpbGxDaXJjbGUoY3gsIGN5LCBjcik7XG4gICAgICBnLmxpbmVTdHlsZSgyLCAweGZmZDE2NiwgMC43NSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5hcmMoY3gsIGN5LCBjciAqIDAuNywgdGhpcy5zaW0ud2FmZXJTcGluQW5nbGUsIHRoaXMuc2ltLndhZmVyU3BpbkFuZ2xlICsgMi40KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIDMuIEluZGl2aWR1YWwgU3F1YXJlIERpZSBDZWxsc1xuICAgIGNvbnN0IGNlbGxQeCA9IHRoaXMuc2ltLmNlbGxTaXplTm9ybSAqIHI7XG4gICAgY29uc3QgaGFsZkNlbGwgPSBjZWxsUHggKiAwLjU7XG5cbiAgICBmb3IgKGNvbnN0IGRpZSBvZiB0aGlzLnNpbS5kaWVzKSB7XG4gICAgICBjb25zdCBkeCA9IGN4ICsgZGllLm54ICogcjtcbiAgICAgIGNvbnN0IGR5ID0gY3kgKyBkaWUubnkgKiByO1xuXG4gICAgICBsZXQgZmlsbENvbCA9IDB4MWEyZTRhO1xuICAgICAgbGV0IGZpbGxBbHBoYSA9IDAuODg7XG4gICAgICBsZXQgYm9yZGVyQ29sID0gMHgzOGJkZjg7XG4gICAgICBsZXQgYm9yZGVyQWxwaGEgPSAwLjQ1O1xuXG4gICAgICBpZiAoZGllLmRlZmVjdGl2ZSkge1xuICAgICAgICBmaWxsQ29sID0gMHgzYTE0MWM7XG4gICAgICAgIGJvcmRlckNvbCA9IDB4ZmY0ZDRmO1xuICAgICAgICBib3JkZXJBbHBoYSA9IDAuOTtcbiAgICAgIH0gZWxzZSBpZiAoZGllLmltcGxhbnRlZElvbiA9PT0gJ04nKSB7XG4gICAgICAgIGZpbGxDb2wgPSAweDBiNGI2NjtcbiAgICAgICAgYm9yZGVyQ29sID0gMHgwMGYwZmY7XG4gICAgICAgIGJvcmRlckFscGhhID0gMC45NTtcbiAgICAgIH0gZWxzZSBpZiAoZGllLmltcGxhbnRlZElvbiA9PT0gJ1AnKSB7XG4gICAgICAgIGZpbGxDb2wgPSAweDNiMWI1ZTtcbiAgICAgICAgYm9yZGVyQ29sID0gMHhjMDg0ZmM7XG4gICAgICAgIGJvcmRlckFscGhhID0gMC45NTtcbiAgICAgIH0gZWxzZSBpZiAoZGllLmV0Y2hlZCkge1xuICAgICAgICBmaWxsQ29sID0gMHgxMTQyNGE7XG4gICAgICAgIGJvcmRlckNvbCA9IDB4MmRkNGJmO1xuICAgICAgICBib3JkZXJBbHBoYSA9IDAuODU7XG4gICAgICB9IGVsc2UgaWYgKGRpZS5leHBvc2VkKSB7XG4gICAgICAgIGZpbGxDb2wgPSAweDFlM2E1ZjtcbiAgICAgICAgYm9yZGVyQ29sID0gMHgwMGYwZmY7XG4gICAgICAgIGJvcmRlckFscGhhID0gMC44O1xuICAgICAgfSBlbHNlIGlmIChkaWUuY29hdGVkID4gMC4xNSkge1xuICAgICAgICBmaWxsQ29sID0gMHg1YzNjMDk7XG4gICAgICAgIGZpbGxBbHBoYSA9IDAuNTUgKyBkaWUuY29hdGVkICogMC4zNTtcbiAgICAgICAgYm9yZGVyQ29sID0gMHhmZmIwMDA7XG4gICAgICAgIGJvcmRlckFscGhhID0gMC43NTtcbiAgICAgIH0gZWxzZSBpZiAoZGllLmxheWVyc0NvbXBsZXRlZCA+IDApIHtcbiAgICAgICAgZmlsbENvbCA9IDB4MTYzODRkO1xuICAgICAgICBib3JkZXJDb2wgPSAweDVlZWFkNDtcbiAgICAgICAgYm9yZGVyQWxwaGEgPSAwLjc7XG4gICAgICB9XG5cbiAgICAgIGcuZmlsbFN0eWxlKGZpbGxDb2wsIGZpbGxBbHBoYSk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChkeCAtIGhhbGZDZWxsLCBkeSAtIGhhbGZDZWxsLCBjZWxsUHgsIGNlbGxQeCwgMyk7XG4gICAgICBnLmxpbmVTdHlsZSgxLjQsIGJvcmRlckNvbCwgYm9yZGVyQWxwaGEpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChkeCAtIGhhbGZDZWxsLCBkeSAtIGhhbGZDZWxsLCBjZWxsUHgsIGNlbGxQeCwgMyk7XG5cbiAgICAgIC8vIE5hbm9zY2FsZSBjaXJjdWl0IG1pY3JvLXRyYWNlcyBpbnNpZGUgaGVhbHRoeSBwcm9jZXNzZWQgZGllc1xuICAgICAgaWYgKCFkaWUuZGVmZWN0aXZlICYmIChkaWUuZXhwb3NlZCB8fCBkaWUuZXRjaGVkIHx8IGRpZS5sYXllcnNDb21wbGV0ZWQgPiAwKSkge1xuICAgICAgICBjb25zdCB0cmFjZUNvbCA9XG4gICAgICAgICAgZGllLmltcGxhbnRlZElvbiA9PT0gJ04nXG4gICAgICAgICAgICA/IDB4MDBmMGZmXG4gICAgICAgICAgICA6IGRpZS5pbXBsYW50ZWRJb24gPT09ICdQJ1xuICAgICAgICAgICAgPyAweGMwODRmY1xuICAgICAgICAgICAgOiAweDM4YmRmODtcbiAgICAgICAgZy5saW5lU3R5bGUoMSwgdHJhY2VDb2wsIDAuNTUpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLm1vdmVUbyhkeCAtIGhhbGZDZWxsICogMC42NSwgZHkgLSBoYWxmQ2VsbCAqIDAuMjUpO1xuICAgICAgICBnLmxpbmVUbyhkeCArIGhhbGZDZWxsICogMC4yLCBkeSAtIGhhbGZDZWxsICogMC4yNSk7XG4gICAgICAgIGcubGluZVRvKGR4ICsgaGFsZkNlbGwgKiAwLjIsIGR5ICsgaGFsZkNlbGwgKiAwLjM1KTtcbiAgICAgICAgZy5tb3ZlVG8oZHggLSBoYWxmQ2VsbCAqIDAuMywgZHkgKyBoYWxmQ2VsbCAqIDAuNDUpO1xuICAgICAgICBnLmxpbmVUbyhkeCArIGhhbGZDZWxsICogMC42NSwgZHkgKyBoYWxmQ2VsbCAqIDAuNDUpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cblxuICAgICAgLy8gRGVmZWN0IGNyYWNrIFhcbiAgICAgIGlmIChkaWUuZGVmZWN0aXZlKSB7XG4gICAgICAgIGcubGluZVN0eWxlKDIsIDB4ZmY0ZDRmLCAwLjkpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLm1vdmVUbyhkeCAtIGhhbGZDZWxsICogMC40NSwgZHkgLSBoYWxmQ2VsbCAqIDAuNDUpO1xuICAgICAgICBnLmxpbmVUbyhkeCArIGhhbGZDZWxsICogMC40NSwgZHkgKyBoYWxmQ2VsbCAqIDAuNDUpO1xuICAgICAgICBnLm1vdmVUbyhkeCArIGhhbGZDZWxsICogMC40NSwgZHkgLSBoYWxmQ2VsbCAqIDAuNDUpO1xuICAgICAgICBnLmxpbmVUbyhkeCAtIGhhbGZDZWxsICogMC40NSwgZHkgKyBoYWxmQ2VsbCAqIDAuNDUpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cblxuICAgICAgLy8gRG9waW5nIHN0YWdlIGdsb3dpbmcgdGFyZ2V0IG91dGxpbmVzXG4gICAgICBpZiAodGhpcy5zaW0uc3RhZ2UgPT09ICdET1BJTkcnICYmICFkaWUuZGVmZWN0aXZlICYmIGRpZS5yZXF1aXJlZElvbiAmJiAhZGllLmltcGxhbnRlZElvbikge1xuICAgICAgICBjb25zdCBwdWxzZSA9IDAuNTUgKyBNYXRoLnNpbih0aGlzLnNpbS5lbGFwc2VkICogNiArIGRpZS5pZCkgKiAwLjM1O1xuICAgICAgICBjb25zdCB0YXJnZXRDb2wgPSBkaWUucmVxdWlyZWRJb24gPT09ICdOJyA/IDB4MDBmMGZmIDogMHhjMDg0ZmM7XG4gICAgICAgIG92LmxpbmVTdHlsZSgyLjQsIHRhcmdldENvbCwgcHVsc2UpO1xuICAgICAgICBvdi5zdHJva2VSb3VuZGVkUmVjdChkeCAtIGhhbGZDZWxsIC0gMS41LCBkeSAtIGhhbGZDZWxsIC0gMS41LCBjZWxsUHggKyAzLCBjZWxsUHggKyAzLCA0KTtcblxuICAgICAgICAvLyBTbWFsbCBjZW50ZXIgaW5kaWNhdG9yIGRvdFxuICAgICAgICBvdi5maWxsU3R5bGUodGFyZ2V0Q29sLCBwdWxzZSk7XG4gICAgICAgIG92LmZpbGxDaXJjbGUoZHgsIGR5LCBNYXRoLm1heCgzLCBjZWxsUHggKiAwLjE0KSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNC4gU3RhZ2Utc3BlY2lmaWMgb3ZlcmxheXNcbiAgICBpZiAodGhpcy5zaW0uc3RhZ2UgPT09ICdFVVYnKSB7XG4gICAgICAvLyBTdGF0aW9uYXJ5IHdhZmVyIGZpZHVjaWFsIHRhcmdldCBjcm9zc2hhaXIgYXQgY2VudGVyXG4gICAgICBjb25zdCB0b2xQeCA9IHRoaXMuc2ltLmN1cnJlbnRPcmRlci5ldXZUb2xlcmFuY2UgKiByO1xuICAgICAgb3YubGluZVN0eWxlKDEuOCwgMHhmZmIwMDAsIDAuNzUpO1xuICAgICAgb3Yuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgdG9sUHgpO1xuICAgICAgb3YuYmVnaW5QYXRoKCk7XG4gICAgICBvdi5tb3ZlVG8oY3ggLSAxNiwgY3kpO1xuICAgICAgb3YubGluZVRvKGN4ICsgMTYsIGN5KTtcbiAgICAgIG92Lm1vdmVUbyhjeCwgY3kgLSAxNik7XG4gICAgICBvdi5saW5lVG8oY3gsIGN5ICsgMTYpO1xuICAgICAgb3Yuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBNb3ZhYmxlIGhvbG9ncmFwaGljIHBob3RvbWFzayByZXRpY2xlXG4gICAgICBjb25zdCBteCA9IGN4ICsgdGhpcy5zaW0ubWFza09mZnNldFggKiByO1xuICAgICAgY29uc3QgbXkgPSBjeSArIHRoaXMuc2ltLm1hc2tPZmZzZXRZICogcjtcbiAgICAgIGNvbnN0IG1hc2tDb2wgPSB0aGlzLnNpbS5tYXNrQWxpZ25lZCA/IDB4MzRkMzk5IDogMHgwMGYwZmY7XG5cbiAgICAgIG92LmxpbmVTdHlsZSgyLjIsIG1hc2tDb2wsIDAuODUpO1xuICAgICAgb3Yuc3Ryb2tlQ2lyY2xlKG14LCBteSwgciAqIDAuODgpO1xuICAgICAgb3YubGluZVN0eWxlKDEuMiwgbWFza0NvbCwgMC4zMik7XG4gICAgICAvLyBIb2xvZ3JhcGhpYyByZXRpY2xlIHN0ZW5jaWwgZ3JpZCBsaW5lc1xuICAgICAgZm9yIChsZXQgaSA9IC0yOyBpIDw9IDI7IGkrKykge1xuICAgICAgICBjb25zdCBvZmYgPSBpICogciAqIDAuMjg7XG4gICAgICAgIG92LmJlZ2luUGF0aCgpO1xuICAgICAgICBvdi5tb3ZlVG8obXggLSByICogMC43MiwgbXkgKyBvZmYpO1xuICAgICAgICBvdi5saW5lVG8obXggKyByICogMC43MiwgbXkgKyBvZmYpO1xuICAgICAgICBvdi5tb3ZlVG8obXggKyBvZmYsIG15IC0gciAqIDAuNzIpO1xuICAgICAgICBvdi5saW5lVG8obXggKyBvZmYsIG15ICsgciAqIDAuNzIpO1xuICAgICAgICBvdi5zdHJva2VQYXRoKCk7XG4gICAgICB9XG4gICAgICAvLyBSZXRpY2xlIGNlbnRlciBjcm9zc2hhaXJcbiAgICAgIG92LmxpbmVTdHlsZSgyLjUsIG1hc2tDb2wsIDAuOTUpO1xuICAgICAgb3YuYmVnaW5QYXRoKCk7XG4gICAgICBvdi5tb3ZlVG8obXggLSAxNCwgbXkgLSAxNCk7XG4gICAgICBvdi5saW5lVG8obXggKyAxNCwgbXkgKyAxNCk7XG4gICAgICBvdi5tb3ZlVG8obXggKyAxNCwgbXkgLSAxNCk7XG4gICAgICBvdi5saW5lVG8obXggLSAxNCwgbXkgKyAxNCk7XG4gICAgICBvdi5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIEFjdGl2ZSBFVVYgTGFzZXIgc3dlZXAgYmVhbVxuICAgICAgaWYgKHRoaXMuc2ltLmV1dkZpcmluZykge1xuICAgICAgICBjb25zdCBzeSA9IGN5IC0gciArIHRoaXMuc2ltLmV1dlN3ZWVwICogciAqIDI7XG4gICAgICAgIG92LmZpbGxTdHlsZSgweDAwZjBmZiwgMC4yMik7XG4gICAgICAgIG92LmZpbGxSZWN0KGN4IC0gciwgc3kgLSAxNiwgciAqIDIsIDMyKTtcbiAgICAgICAgb3YubGluZVN0eWxlKDMuNSwgMHhjMDg0ZmMsIDAuOTUpO1xuICAgICAgICBvdi5iZWdpblBhdGgoKTtcbiAgICAgICAgb3YubW92ZVRvKGN4IC0gciwgc3kpO1xuICAgICAgICBvdi5saW5lVG8oY3ggKyByLCBzeSk7XG4gICAgICAgIG92LnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuc2ltLnN0YWdlID09PSAnRVRDSCcgJiYgdGhpcy5zaW0uZXRjaEFjdGl2ZSkge1xuICAgICAgLy8gQnViYmxpbmcgY2hlbWljYWwgZXRjaGFudCB3YXNoXG4gICAgICBjb25zdCBkYW5nZXIgPSB0aGlzLnNpbS5ldGNoRGVwdGggPiAwLjk2O1xuICAgICAgY29uc3QgYmF0aENvbCA9IGRhbmdlciA/IDB4ZmY0ZDRmIDogMHgyZGQ0YmY7XG4gICAgICBvdi5maWxsU3R5bGUoYmF0aENvbCwgMC4xOCArIE1hdGgubWluKDAuMiwgdGhpcy5zaW0uZXRjaERlcHRoICogMC4xNikpO1xuICAgICAgb3YuZmlsbENpcmNsZShjeCwgY3ksIHIgKiAwLjk4KTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTQ7IGkrKykge1xuICAgICAgICBjb25zdCBhID0gaSAqIDEuNyArIHRoaXMuc2ltLmVsYXBzZWQgKiAxLjM7XG4gICAgICAgIGNvbnN0IHJhZCA9ICgoaSAqIDM3ICsgdGhpcy5zaW0uZWxhcHNlZCAqIDQ1KSAlIDg1KSAvIDEwMCAqIHI7XG4gICAgICAgIGNvbnN0IGJ4ID0gY3ggKyBNYXRoLmNvcyhhKSAqIHJhZDtcbiAgICAgICAgY29uc3QgYnkgPSBjeSArIE1hdGguc2luKGEpICogcmFkO1xuICAgICAgICBvdi5saW5lU3R5bGUoMS40LCBiYXRoQ29sLCAwLjY1KTtcbiAgICAgICAgb3Yuc3Ryb2tlQ2lyY2xlKGJ4LCBieSwgMyArIChpICUgNCkpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zaW0uc3RhZ2UgPT09ICdJTlNQRUNUJykge1xuICAgICAgY29uc3Qgc3ggPSBjeCAtIHIgKyB0aGlzLnNpbS5pbnNwZWN0UHJvZ3Jlc3MgKiByICogMjtcbiAgICAgIG92LmZpbGxTdHlsZSgweDM0ZDM5OSwgMC4yKTtcbiAgICAgIG92LmZpbGxSZWN0KHN4IC0gMTIsIGN5IC0gciwgMjQsIHIgKiAyKTtcbiAgICAgIG92LmxpbmVTdHlsZSgzLCAweDM0ZDM5OSwgMC45NSk7XG4gICAgICBvdi5iZWdpblBhdGgoKTtcbiAgICAgIG92Lm1vdmVUbyhzeCwgY3kgLSByKTtcbiAgICAgIG92LmxpbmVUbyhzeCwgY3kgKyByKTtcbiAgICAgIG92LnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyA1LiBDbGVhbnJvb20gRHVzdCBNb3RlcyAoY2xpY2thYmxlL3RhcHBhYmxlISlcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5zaW0uZHVzdCkge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ub3JtVG9TY3JlZW4ocC5ueCwgcC5ueSk7XG4gICAgICBjb25zdCBwciA9IE1hdGgubWF4KDcsIHAucmFkaXVzICogciAqIDAuOSk7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNjUgKyBNYXRoLnNpbih0aGlzLnNpbS5lbGFwc2VkICogOCArIHAuaWQpICogMC4zO1xuICAgICAgb3YubGluZVN0eWxlKDEuOCwgMHhmZjRkNGYsIHB1bHNlKTtcbiAgICAgIG92LnN0cm9rZUNpcmNsZShwb3MueCwgcG9zLnksIHByICsgNCk7XG4gICAgICBvdi5maWxsU3R5bGUoMHhmZmIwMDAsIDAuOTIpO1xuICAgICAgb3YuZmlsbENpcmNsZShwb3MueCwgcG9zLnksIHByICogMC41NSk7XG4gICAgICBvdi5maWxsU3R5bGUoMHhmZmZmZmYsIDAuOSk7XG4gICAgICBvdi5maWxsQ2lyY2xlKHBvcy54IC0gMS41LCBwb3MueSAtIDEuNSwgcHIgKiAwLjIyKTtcbiAgICB9XG5cbiAgICAvLyA2LiBIRVBBIEFpciBTaG93ZXIgTGFtaW5hciBDdXJ0YWluIFZpc3VhbFxuICAgIGlmICh0aGlzLmhlcGFTd2VlcFByb2dyZXNzID49IDApIHtcbiAgICAgIGNvbnN0IGh4ID0gY3ggLSByICogMS4yICsgdGhpcy5oZXBhU3dlZXBQcm9ncmVzcyAqIHIgKiAyLjQ7XG4gICAgICBvdi5maWxsU3R5bGUoMHgwMGYwZmYsIDAuMTYpO1xuICAgICAgb3YuZmlsbFJlY3QoaHggLSAyNCwgY3kgLSByICogMS4xNSwgNDgsIHIgKiAyLjMpO1xuICAgICAgb3YubGluZVN0eWxlKDMsIDB4MDBmMGZmLCAwLjg1KTtcbiAgICAgIG92LmJlZ2luUGF0aCgpO1xuICAgICAgb3YubW92ZVRvKGh4LCBjeSAtIHIgKiAxLjE1KTtcbiAgICAgIG92LmxpbmVUbyhoeCwgY3kgKyByICogMS4xNSk7XG4gICAgICBvdi5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gNy4gTWljcm8tbGFzZXIgLyBJb24gU3BhcmsgUGFydGljbGVzXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3BhcmtzKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLm5vcm1Ub1NjcmVlbihzLm54LCBzLm55KTtcbiAgICAgIGNvbnN0IGFscGhhID0gMSAtIHMubGlmZSAvIHMubWF4TGlmZTtcbiAgICAgIG92LmZpbGxTdHlsZShzLmNvbG9yLCBhbHBoYSk7XG4gICAgICBvdi5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgcy5zaXplICogYWxwaGEpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlT3JkZXJGcm9tU3VtbWFyeSgpOiB2b2lkIHtcbiAgICBjb25zdCBuZXh0SWR4ID0gKHRoaXMuc2ltLm9yZGVySW5kZXggKyAxKSAlIE9SREVSUy5sZW5ndGg7XG4gICAgdGhpcy5zaW0uc3RhcnRPcmRlcihuZXh0SWR4KTtcbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBGYWJBdWRpbyB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFNwaW5CZWVwID0gMDtcbiAgcHJpdmF0ZSBsYXN0RXRjaEZpenogPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3N3Zl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGNsZWFucm9vbV9iZ206ICdhc3NldHMvYXVkaW8vY2xlYW5yb29tX2JnbS5tcDMnLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2NsZWFucm9vbV9iZ20nKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKHRoaXMuYmdtTG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2NsZWFucm9vbV9iZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNSwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdHgoKTogeyBjdHg6IEF1ZGlvQ29udGV4dDsgb3V0OiBHYWluTm9kZSB9IHwgbnVsbCB7XG4gICAgaWYgKHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgY3R4LnN0YXRlICE9PSAncnVubmluZycpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB7IGN0eCwgb3V0IH07XG4gIH1cblxuICBwdWJsaWMgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghZykgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGcuY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGcuY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gZy5jdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDc0MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTE4MCwgbm93ICsgMC4wNDUpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE4LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA1NSk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGcub3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA2KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U3BpblRpY2socHJvZ3Jlc3M6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghZykgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGcuY3R4LmN1cnJlbnRUaW1lO1xuICAgIGlmIChub3cgLSB0aGlzLmxhc3RTcGluQmVlcCA8IDAuMDkpIHJldHVybjtcbiAgICB0aGlzLmxhc3RTcGluQmVlcCA9IG5vdztcbiAgICBjb25zdCBvc2MgPSBnLmN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGcuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBjb25zdCBiYXNlRnJlcSA9IDI0MCArIHByb2dyZXNzICogNDYwO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoYmFzZUZyZXEsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGJhc2VGcmVxICogMS4xMiwgbm93ICsgMC4wOCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMSwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wOSk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGcub3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA5NSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUFsaWduTG9jaygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWcpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBnLmN0eC5jdXJyZW50VGltZTtcbiAgICBbNjYwLCA5OTBdLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gZy5jdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGcuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cgKyBpZHggKiAwLjA0NSk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNiwgbm93ICsgaWR4ICogMC4wNDUpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIGlkeCAqIDAuMDQ1ICsgMC4xNCk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChnLm91dCk7XG4gICAgICBvc2Muc3RhcnQobm93ICsgaWR4ICogMC4wNDUpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgaWR4ICogMC4wNDUgKyAwLjE1KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RXV2RmlyZSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWcpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBnLmN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MxID0gZy5jdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IG9zYzIgPSBnLmN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGcuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MxLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgIG9zYzIudHlwZSA9ICdzaW5lJztcbiAgICBvc2MxLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgyMjAsIG5vdyk7XG4gICAgb3NjMS5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg4ODAsIG5vdyArIDAuNTUpO1xuICAgIG9zYzIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDQ0MCwgbm93KTtcbiAgICBvc2MyLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDE3NjAsIG5vdyArIDAuNTUpO1xuXG4gICAgY29uc3QgZmlsdGVyID0gZy5jdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoOTAwLCBub3cpO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgyODAwLCBub3cgKyAwLjU1KTtcbiAgICBmaWx0ZXIuUS52YWx1ZSA9IDMuMDtcblxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjIyLCBub3cgKyAwLjA4KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC43Mik7XG5cbiAgICBvc2MxLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBvc2MyLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoZy5vdXQpO1xuICAgIG9zYzEuc3RhcnQobm93KTtcbiAgICBvc2MyLnN0YXJ0KG5vdyk7XG4gICAgb3NjMS5zdG9wKG5vdyArIDAuNzUpO1xuICAgIG9zYzIuc3RvcChub3cgKyAwLjc1KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RXRjaEZpenooKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFnKSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gZy5jdHguY3VycmVudFRpbWU7XG4gICAgaWYgKG5vdyAtIHRoaXMubGFzdEV0Y2hGaXp6IDwgMC4xMikgcmV0dXJuO1xuICAgIHRoaXMubGFzdEV0Y2hGaXp6ID0gbm93O1xuXG4gICAgY29uc3QgYnVmZmVyU2l6ZSA9IE1hdGguZmxvb3IoZy5jdHguc2FtcGxlUmF0ZSAqIDAuMSk7XG4gICAgY29uc3QgYnVmZmVyID0gZy5jdHguY3JlYXRlQnVmZmVyKDEsIGJ1ZmZlclNpemUsIGcuY3R4LnNhbXBsZVJhdGUpO1xuICAgIGNvbnN0IGRhdGEgPSBidWZmZXIuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBidWZmZXJTaXplOyBpKyspIHtcbiAgICAgIGRhdGFbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIDAuNTtcbiAgICB9XG4gICAgY29uc3Qgbm9pc2UgPSBnLmN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICBub2lzZS5idWZmZXIgPSBidWZmZXI7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBnLmN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBmaWx0ZXIudHlwZSA9ICdoaWdocGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDI2MDAgKyBNYXRoLnJhbmRvbSgpICogMTIwMDtcblxuICAgIGNvbnN0IGdhaW4gPSBnLmN0eC5jcmVhdGVHYWluKCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDksIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMSk7XG5cbiAgICBub2lzZS5jb25uZWN0KGZpbHRlcik7XG4gICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGcub3V0KTtcbiAgICBub2lzZS5zdGFydChub3cpO1xuICB9XG5cbiAgcHVibGljIHBsYXlOZXV0cmFsaXplKHBlcmZlY3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWcpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBnLmN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBub3RlcyA9IHBlcmZlY3QgPyBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XSA6IFszMTAsIDIzMF07XG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gZy5jdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGcuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gcGVyZmVjdCA/ICdzaW5lJyA6ICdzYXd0b290aCc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyArIGkgKiAwLjA1NSk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUocGVyZmVjdCA/IDAuMTYgOiAwLjE0LCBub3cgKyBpICogMC4wNTUpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIGkgKiAwLjA1NSArIDAuMjIpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoZy5vdXQpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyArIGkgKiAwLjA1NSk7XG4gICAgICBvc2Muc3RvcChub3cgKyBpICogMC4wNTUgKyAwLjI0KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5SW9uWmFwKHR5cGU6ICdOJyB8ICdQJywgY29ycmVjdDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghZykgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGcuY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGcuY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gZy5jdHguY3JlYXRlR2FpbigpO1xuICAgIGlmICghY29ycmVjdCkge1xuICAgICAgb3NjLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxOTAsIG5vdyk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDExNSwgbm93ICsgMC4xOCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yMiwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjIpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoZy5vdXQpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyAwLjIxKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgY29uc3Qgc3RhcnRGcmVxID0gdHlwZSA9PT0gJ04nID8gODgwIDogNjIwO1xuICAgIGNvbnN0IGVuZEZyZXEgPSB0eXBlID09PSAnTicgPyAxMzIwIDogOTMwO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoc3RhcnRGcmVxLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShlbmRGcmVxLCBub3cgKyAwLjA5KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNiwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xMik7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGcub3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjEzKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RHVzdFphcCgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWcpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBnLmN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBnLmN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGcuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzcXVhcmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTQ1MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNDIwLCBub3cgKyAwLjA4KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMywgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wOSk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGcub3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjEpO1xuICB9XG5cbiAgcHVibGljIHBsYXlIZXBhU3dlZXAoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFnKSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gZy5jdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgYnVmZmVyU2l6ZSA9IE1hdGguZmxvb3IoZy5jdHguc2FtcGxlUmF0ZSAqIDAuNDUpO1xuICAgIGNvbnN0IGJ1ZmZlciA9IGcuY3R4LmNyZWF0ZUJ1ZmZlcigxLCBidWZmZXJTaXplLCBnLmN0eC5zYW1wbGVSYXRlKTtcbiAgICBjb25zdCBkYXRhID0gYnVmZmVyLmdldENoYW5uZWxEYXRhKDApO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYnVmZmVyU2l6ZTsgaSsrKSB7XG4gICAgICBkYXRhW2ldID0gTWF0aC5yYW5kb20oKSAqIDIgLSAxO1xuICAgIH1cbiAgICBjb25zdCBub2lzZSA9IGcuY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIG5vaXNlLmJ1ZmZlciA9IGJ1ZmZlcjtcblxuICAgIGNvbnN0IGZpbHRlciA9IGcuY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGZpbHRlci50eXBlID0gJ2JhbmRwYXNzJztcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDQyMCwgbm93KTtcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMjIwMCwgbm93ICsgMC4yMik7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDYwMCwgbm93ICsgMC40NSk7XG4gICAgZmlsdGVyLlEudmFsdWUgPSAxLjY7XG5cbiAgICBjb25zdCBnYWluID0gZy5jdHguY3JlYXRlR2FpbigpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjI0LCBub3cgKyAwLjEpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjQ1KTtcblxuICAgIG5vaXNlLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoZy5vdXQpO1xuICAgIG5vaXNlLnN0YXJ0KG5vdyk7XG4gIH1cblxuICBwdWJsaWMgcGxheUFsZXJ0KCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghZykgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGcuY3R4LmN1cnJlbnRUaW1lO1xuICAgIFs1MjAsIDQyMF0uZm9yRWFjaCgoZnJlcSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBnLmN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gZy5jdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cgKyBpZHggKiAwLjEyKTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE1LCBub3cgKyBpZHggKiAwLjEyKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyBpZHggKiAwLjEyICsgMC4xKTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGcub3V0KTtcbiAgICAgIG9zYy5zdGFydChub3cgKyBpZHggKiAwLjEyKTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIGlkeCAqIDAuMTIgKyAwLjExKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5WWllbGRDaGltZShwYXNzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWcpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBnLmN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBjaG9yZCA9IHBhc3NlZCA/IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjUsIDEzMTguNV0gOiBbMzkyLCAzNDkuMjMsIDI5My42Nl07XG4gICAgY2hvcmQuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gZy5jdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGcuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cgKyBpICogMC4wOCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNywgbm93ICsgaSAqIDAuMDgpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIGkgKiAwLjA4ICsgMC40Mik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChnLm91dCk7XG4gICAgICBvc2Muc3RhcnQobm93ICsgaSAqIDAuMDgpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgaSAqIDAuMDggKyAwLjQ1KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ09OQ0VQVFMsIERFRkFVTFRfU0FWRSwgT1JERVJTIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7XG4gIENvbmNlcHRFbnRyeSxcbiAgRGllQ2VsbCxcbiAgRHVzdFBhcnRpY2xlLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgSW9uVHlwZSxcbiAgTGl0aG9TdGFnZSxcbiAgT3JkZXJDb25maWcsXG4gIFNhdmVEYXRhLFxuICBTY3JlZW5TdGF0ZSxcbiAgV2FmZXJTdW1tYXJ5LFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBGYWJFdmVudENhbGxiYWNrcyB7XG4gIG9uU291bmQ/OiAoXG4gICAga2luZDpcbiAgICAgIHwgJ2NsaWNrJ1xuICAgICAgfCAnc3BpbidcbiAgICAgIHwgJ2FsaWduTG9jaydcbiAgICAgIHwgJ2V1dkZpcmUnXG4gICAgICB8ICdldGNoRml6eidcbiAgICAgIHwgJ25ldXRyYWxpemVHb29kJ1xuICAgICAgfCAnbmV1dHJhbGl6ZUJhZCdcbiAgICAgIHwgJ2lvbk4nXG4gICAgICB8ICdpb25QJ1xuICAgICAgfCAnaW9uQmFkJ1xuICAgICAgfCAnZHVzdFphcCdcbiAgICAgIHwgJ2hlcGEnXG4gICAgICB8ICdhbGVydCdcbiAgICAgIHwgJ3lpZWxkUGFzcydcbiAgICAgIHwgJ3lpZWxkRmFpbCcsXG4gICAgdmFsdWU/OiBudW1iZXJcbiAgKSA9PiB2b2lkO1xuICBvblNwYXJrPzogKG54OiBudW1iZXIsIG55OiBudW1iZXIsIGNvbG9yOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uSGVwYUVmZmVjdD86ICgpID0+IHZvaWQ7XG4gIG9uU2F2ZUNoYW5nZWQ/OiAoc2F2ZTogU2F2ZURhdGEpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBXYWZlclNpbXVsYXRpb24ge1xuICBwdWJsaWMgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHB1YmxpYyBzY29yZSA9IDA7XG4gIHB1YmxpYyBsaXZlcyA9IDM7XG4gIHB1YmxpYyBvcmRlckluZGV4ID0gMDtcbiAgcHVibGljIGxheWVySW5kZXggPSAwO1xuICBwdWJsaWMgc3RhZ2U6IExpdGhvU3RhZ2UgPSAnQ09BVCc7XG5cbiAgcHVibGljIGRpZXM6IERpZUNlbGxbXSA9IFtdO1xuICBwdWJsaWMgZHVzdDogRHVzdFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBuZXh0RHVzdElkID0gMTtcblxuICAvLyBTdGFnZSAxOiBTcGluLWNvYXQgcGhvdG9yZXNpc3RcbiAgcHVibGljIGNvYXRQcm9ncmVzcyA9IDA7IC8vIDAuLjFcbiAgcHVibGljIHNwaW5Ib2xkaW5nID0gZmFsc2U7XG4gIHB1YmxpYyB3YWZlclNwaW5BbmdsZSA9IDA7XG5cbiAgLy8gU3RhZ2UgMjogRVVWIE1hc2sgYWxpZ25tZW50ICYgbGFzZXIgc3dlZXBcbiAgcHVibGljIG1hc2tPZmZzZXRYID0gMDtcbiAgcHVibGljIG1hc2tPZmZzZXRZID0gMDtcbiAgcHVibGljIG1hc2tBbGlnbmVkID0gZmFsc2U7XG4gIHByaXZhdGUgd2FzQWxpZ25lZCA9IGZhbHNlO1xuICBwdWJsaWMgZXV2RmlyaW5nID0gZmFsc2U7XG4gIHB1YmxpYyBldXZTd2VlcCA9IDA7IC8vIDAuLjFcblxuICAvLyBTdGFnZSAzOiBDaGVtaWNhbCBFdGNoaW5nICYgTmV1dHJhbGl6YXRpb25cbiAgcHVibGljIGV0Y2hBY3RpdmUgPSBmYWxzZTtcbiAgcHVibGljIGV0Y2hEZXB0aCA9IDA7IC8vIDAuLjEuMTVcbiAgcHVibGljIGV0Y2hOZXV0cmFsaXplZCA9IGZhbHNlO1xuXG4gIC8vIFN0YWdlIDQ6IE4vUCBJb24gRG9waW5nXG4gIHB1YmxpYyBzZWxlY3RlZElvbjogSW9uVHlwZSA9ICdOJztcbiAgcHVibGljIGRvcGluZ0RvbmUgPSAwO1xuICBwdWJsaWMgZG9waW5nVG90YWwgPSAwO1xuXG4gIC8vIFN0YWdlIDU6IEluc3BlY3Rpb25cbiAgcHVibGljIGluc3BlY3RQcm9ncmVzcyA9IDA7IC8vIDAuLjFcblxuICAvLyBDbGVhbnJvb20gSGF6YXJkcyAmIFRvb2xzXG4gIHB1YmxpYyBoZXBhQ29vbGRvd24gPSAwO1xuICBwdWJsaWMgaGVwYU1heENvb2xkb3duID0gNy4wO1xuICBwdWJsaWMgdGhlcm1hbFRlbXAgPSAyMS4wO1xuICBwdWJsaWMgdGhlcm1hbEFsZXJ0ID0gZmFsc2U7XG4gIHB1YmxpYyBwcmVzc3VyZUtwYSA9IDEwMS4zO1xuICBwdWJsaWMgcHJlc3N1cmVBbGVydCA9IGZhbHNlO1xuICBwdWJsaWMgc2Vpc21pY1NoYWtlID0gMDtcbiAgcHJpdmF0ZSBzZWlzbWljVGltZXIgPSA0LjU7XG4gIHByaXZhdGUgZHVzdFNwYXduQWNjID0gMDtcbiAgcHJpdmF0ZSB0aGVybWFsRHJpZnRBbmdsZSA9IDA7XG5cbiAgLy8gRWR1Y2F0aW9uYWwgJiBVSSBzdGF0ZVxuICBwdWJsaWMgc2F2ZTogU2F2ZURhdGEgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgcHVibGljIGFjdGl2ZUNvbmNlcHQ6IENvbmNlcHRFbnRyeSB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgY29uY2VwdFF1ZXVlOiBDb25jZXB0RW50cnlbXSA9IFtdO1xuICBwdWJsaWMgc3VtbWFyeTogV2FmZXJTdW1tYXJ5IHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyBwYXVzZWQgPSBmYWxzZTtcbiAgcHVibGljIGVsYXBzZWQgPSAwO1xuXG4gIHByaXZhdGUgY2FsbGJhY2tzOiBGYWJFdmVudENhbGxiYWNrcztcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IEZhYkV2ZW50Q2FsbGJhY2tzID0ge30pIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLmJ1aWxkV2FmZXJHcmlkKE9SREVSU1swXSk7XG4gIH1cblxuICBwdWJsaWMgaHlkcmF0ZVNhdmUobG9hZGVkOiBQYXJ0aWFsPFNhdmVEYXRhPiB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoIWxvYWRlZCB8fCB0eXBlb2YgbG9hZGVkICE9PSAnb2JqZWN0JykgcmV0dXJuO1xuICAgIHRoaXMuc2F2ZSA9IHtcbiAgICAgIC4uLnN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpLFxuICAgICAgLi4ubG9hZGVkLFxuICAgICAgaGlnaGVzdE9yZGVyVW5sb2NrZWQ6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuaGlnaGVzdE9yZGVyVW5sb2NrZWQpXG4gICAgICAgID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oT1JERVJTLmxlbmd0aCAtIDEsIGxvYWRlZC5oaWdoZXN0T3JkZXJVbmxvY2tlZCEpKVxuICAgICAgICA6IDAsXG4gICAgICBvcmRlcnNDbGVhcmVkOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkLm9yZGVyc0NsZWFyZWQpID8gbG9hZGVkLm9yZGVyc0NsZWFyZWQhIDogMCxcbiAgICAgIGJlc3RZaWVsZFBjdDogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC5iZXN0WWllbGRQY3QpID8gbG9hZGVkLmJlc3RZaWVsZFBjdCEgOiAwLFxuICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkLmhpZ2hTY29yZSkgPyBsb2FkZWQuaGlnaFNjb3JlISA6IDAsXG4gICAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkobG9hZGVkLnNlZW5Db25jZXB0cykgPyBbLi4ubG9hZGVkLnNlZW5Db25jZXB0c10gOiBbXSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGdldCBjdXJyZW50T3JkZXIoKTogT3JkZXJDb25maWcge1xuICAgIHJldHVybiBPUkRFUlNbTWF0aC5tYXgoMCwgTWF0aC5taW4oT1JERVJTLmxlbmd0aCAtIDEsIHRoaXMub3JkZXJJbmRleCkpXTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld1Nlc3Npb24ob3JkZXJJZHggPSAwKTogdm9pZCB7XG4gICAgdGhpcy5vcmRlckluZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oT1JERVJTLmxlbmd0aCAtIDEsIG9yZGVySWR4KSk7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IDM7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zdGFydE9yZGVyKHRoaXMub3JkZXJJbmRleCk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRPcmRlcihvcmRlcklkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5vcmRlckluZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oT1JERVJTLmxlbmd0aCAtIDEsIG9yZGVySWR4KSk7XG4gICAgdGhpcy5sYXllckluZGV4ID0gMDtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnN1bW1hcnkgPSBudWxsO1xuICAgIHRoaXMuZHVzdCA9IFtdO1xuICAgIHRoaXMuZHVzdFNwYXduQWNjID0gMDtcbiAgICB0aGlzLmhlcGFNYXhDb29sZG93biA9IHRoaXMub3JkZXJJbmRleCA+PSAzID8gNC41IDogNy4wO1xuICAgIHRoaXMuaGVwYUNvb2xkb3duID0gMDtcbiAgICB0aGlzLnRoZXJtYWxUZW1wID0gMjEuMDtcbiAgICB0aGlzLnRoZXJtYWxBbGVydCA9IGZhbHNlO1xuICAgIHRoaXMucHJlc3N1cmVLcGEgPSAxMDEuMztcbiAgICB0aGlzLnByZXNzdXJlQWxlcnQgPSBmYWxzZTtcbiAgICB0aGlzLnNlaXNtaWNTaGFrZSA9IDA7XG4gICAgdGhpcy5zZWlzbWljVGltZXIgPSA0LjA7XG4gICAgdGhpcy5idWlsZFdhZmVyR3JpZCh0aGlzLmN1cnJlbnRPcmRlcik7XG4gICAgdGhpcy5lbnRlclN0YWdlKCdDT0FUJyk7XG5cbiAgICAvLyBUcmlnZ2VyIG9yZGVyLXNwZWNpZmljIGVkdWNhdGlvbmFsIHBvcHVwc1xuICAgIGlmICh0aGlzLm9yZGVySW5kZXggPT09IDApIHtcbiAgICAgIHRoaXMuZW5xdWV1ZUNvbmNlcHQoJ2NvYXQnKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMub3JkZXJJbmRleCA9PT0gMSkge1xuICAgICAgdGhpcy5lbnF1ZXVlQ29uY2VwdCgndGhlcm1hbCcpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5vcmRlckluZGV4ID09PSAyKSB7XG4gICAgICB0aGlzLmVucXVldWVDb25jZXB0KCdzZWlzbWljJyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLm9yZGVySW5kZXggPT09IDMpIHtcbiAgICAgIHRoaXMuZW5xdWV1ZUNvbmNlcHQoJ2ZpbmZldCcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRXYWZlckdyaWQob3JkZXI6IE9yZGVyQ29uZmlnKTogdm9pZCB7XG4gICAgY29uc3QgbiA9IG9yZGVyLmdyaWRTaXplO1xuICAgIGNvbnN0IGNlbGxTdGVwID0gMS42MiAvIG47XG4gICAgY29uc3QgZGllczogRGllQ2VsbFtdID0gW107XG4gICAgbGV0IGlkID0gMDtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IG47IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBuOyBjKyspIHtcbiAgICAgICAgY29uc3QgbnggPSAoYyAtIChuIC0gMSkgLyAyKSAqIGNlbGxTdGVwO1xuICAgICAgICBjb25zdCBueSA9IChyIC0gKG4gLSAxKSAvIDIpICogY2VsbFN0ZXA7XG4gICAgICAgIC8vIENpcmN1bGFyIHNpbGljb24gd2FmZXIgbWFzayAobGVhdmUgY2xlYW5yb29tIHJpbSBhcm91bmQgY2lyY3VsYXIgZWRnZSlcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QobngsIG55KTtcbiAgICAgICAgaWYgKGRpc3QgPD0gMC44NCkge1xuICAgICAgICAgIGRpZXMucHVzaCh7XG4gICAgICAgICAgICBpZDogaWQrKyxcbiAgICAgICAgICAgIHJvdzogcixcbiAgICAgICAgICAgIGNvbDogYyxcbiAgICAgICAgICAgIG54LFxuICAgICAgICAgICAgbnksXG4gICAgICAgICAgICBjb2F0ZWQ6IDAsXG4gICAgICAgICAgICBleHBvc2VkOiBmYWxzZSxcbiAgICAgICAgICAgIGV0Y2hlZDogZmFsc2UsXG4gICAgICAgICAgICByZXF1aXJlZElvbjogbnVsbCxcbiAgICAgICAgICAgIGltcGxhbnRlZElvbjogbnVsbCxcbiAgICAgICAgICAgIGxheWVyc0NvbXBsZXRlZDogMCxcbiAgICAgICAgICAgIGRlZmVjdGl2ZTogZmFsc2UsXG4gICAgICAgICAgICBkZWZlY3RSZWFzb246IG51bGwsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5kaWVzID0gZGllcztcbiAgfVxuXG4gIHB1YmxpYyBnZXQgY2VsbFNpemVOb3JtKCk6IG51bWJlciB7XG4gICAgcmV0dXJuICgxLjYyIC8gdGhpcy5jdXJyZW50T3JkZXIuZ3JpZFNpemUpICogMC44NjtcbiAgfVxuXG4gIHB1YmxpYyBlbnF1ZXVlQ29uY2VwdChpZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgZW50cnkgPSBDT05DRVBUU1tpZF07XG4gICAgaWYgKCFlbnRyeSkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGlkKSkgcmV0dXJuO1xuICAgIHRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMucHVzaChpZCk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TYXZlQ2hhbmdlZD8uKHRoaXMuc2F2ZSk7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZUNvbmNlcHQpIHtcbiAgICAgIHRoaXMuYWN0aXZlQ29uY2VwdCA9IGVudHJ5O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNvbmNlcHRRdWV1ZS5wdXNoKGVudHJ5KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZGlzbWlzc0NvbmNlcHQoKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsYmFja3Mub25Tb3VuZD8uKCdjbGljaycpO1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdCA9IHRoaXMuY29uY2VwdFF1ZXVlLnNoaWZ0KCkgPz8gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgZW50ZXJTdGFnZShuZXh0OiBMaXRob1N0YWdlKTogdm9pZCB7XG4gICAgdGhpcy5zdGFnZSA9IG5leHQ7XG4gICAgdGhpcy5zcGluSG9sZGluZyA9IGZhbHNlO1xuXG4gICAgaWYgKG5leHQgPT09ICdDT0FUJykge1xuICAgICAgdGhpcy5jb2F0UHJvZ3Jlc3MgPSAwO1xuICAgICAgZm9yIChjb25zdCBkIG9mIHRoaXMuZGllcykge1xuICAgICAgICBkLmNvYXRlZCA9IDA7XG4gICAgICAgIGQuZXhwb3NlZCA9IGZhbHNlO1xuICAgICAgICBkLmV0Y2hlZCA9IGZhbHNlO1xuICAgICAgICBkLnJlcXVpcmVkSW9uID0gbnVsbDtcbiAgICAgICAgZC5pbXBsYW50ZWRJb24gPSBudWxsO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAobmV4dCA9PT0gJ0VVVicpIHtcbiAgICAgIC8vIE9mZnNldCB0aGUgcGhvdG9tYXNrIGRldGVybWluaXN0aWNhbGx5LXJhbmRvbSBzbyBwbGF5ZXIgYWxpZ25zIGl0XG4gICAgICBjb25zdCBhbmdsZSA9IDAuNjUgKyB0aGlzLmxheWVySW5kZXggKiAyLjEgKyB0aGlzLm9yZGVySW5kZXggKiAxLjE7XG4gICAgICBjb25zdCBkaXN0ID0gMC4yNCArICh0aGlzLm9yZGVySW5kZXggKiAwLjAzKTtcbiAgICAgIHRoaXMubWFza09mZnNldFggPSBNYXRoLmNvcyhhbmdsZSkgKiBkaXN0O1xuICAgICAgdGhpcy5tYXNrT2Zmc2V0WSA9IE1hdGguc2luKGFuZ2xlKSAqIGRpc3Q7XG4gICAgICB0aGlzLm1hc2tBbGlnbmVkID0gZmFsc2U7XG4gICAgICB0aGlzLndhc0FsaWduZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuZXV2RmlyaW5nID0gZmFsc2U7XG4gICAgICB0aGlzLmV1dlN3ZWVwID0gMDtcbiAgICAgIHRoaXMuZW5xdWV1ZUNvbmNlcHQoJ2V1dicpO1xuICAgIH0gZWxzZSBpZiAobmV4dCA9PT0gJ0VUQ0gnKSB7XG4gICAgICB0aGlzLmV0Y2hBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuZXRjaERlcHRoID0gMDtcbiAgICAgIHRoaXMuZXRjaE5ldXRyYWxpemVkID0gZmFsc2U7XG4gICAgICB0aGlzLmVucXVldWVDb25jZXB0KCdldGNoJyk7XG4gICAgfSBlbHNlIGlmIChuZXh0ID09PSAnRE9QSU5HJykge1xuICAgICAgdGhpcy5hc3NpZ25Eb3BpbmdUYXJnZXRzKCk7XG4gICAgICB0aGlzLnNlbGVjdGVkSW9uID0gJ04nO1xuICAgICAgdGhpcy5lbnF1ZXVlQ29uY2VwdCgnZG9waW5nJyk7XG4gICAgfSBlbHNlIGlmIChuZXh0ID09PSAnSU5TUEVDVCcpIHtcbiAgICAgIHRoaXMuaW5zcGVjdFByb2dyZXNzID0gMDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFzc2lnbkRvcGluZ1RhcmdldHMoKTogdm9pZCB7XG4gICAgY29uc3QgaGVhbHRoeSA9IHRoaXMuZGllcy5maWx0ZXIoKGQpID0+ICFkLmRlZmVjdGl2ZSk7XG4gICAgY29uc3QgbiA9IHRoaXMuY3VycmVudE9yZGVyLmdyaWRTaXplO1xuICAgIGxldCB0b3RhbCA9IDA7XG4gICAgLy8gQ2hvb3NlIGEgY2xlYW4gZWR1Y2F0aW9uYWwgQ01PUyBwYXR0ZXJuIChhbHRlcm5hdGluZyBOL1AgcmVnaW9ucylcbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5kaWVzKSB7XG4gICAgICBkLnJlcXVpcmVkSW9uID0gbnVsbDtcbiAgICAgIGQuaW1wbGFudGVkSW9uID0gbnVsbDtcbiAgICB9XG4gICAgY29uc3QgdGFyZ2V0Q291bnQgPSBNYXRoLm1pbihoZWFsdGh5Lmxlbmd0aCwgdGhpcy5vcmRlckluZGV4ID49IDIgPyAxMCA6IDgpO1xuICAgIC8vIFBpY2sgc3ltbWV0cmljIHF1YWRyYW50L2NoZWNrZXIgY2VsbHNcbiAgICBjb25zdCBjYW5kaWRhdGVzID0gaGVhbHRoeS5maWx0ZXIoKGQpID0+IHtcbiAgICAgIGlmICh0aGlzLmxheWVySW5kZXggJSAyID09PSAwKSB7XG4gICAgICAgIHJldHVybiAoZC5yb3cgKyBkLmNvbCkgJSAyID09PSAwO1xuICAgICAgfVxuICAgICAgcmV0dXJuIGQucm93ID09PSBNYXRoLmZsb29yKG4gLyAyKSAtIDEgfHwgZC5yb3cgPT09IE1hdGguZmxvb3IobiAvIDIpO1xuICAgIH0pO1xuICAgIGNvbnN0IHBvb2wgPSBjYW5kaWRhdGVzLmxlbmd0aCA+PSA2ID8gY2FuZGlkYXRlcyA6IGhlYWx0aHk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBNYXRoLm1pbih0YXJnZXRDb3VudCwgcG9vbC5sZW5ndGgpOyBpKyspIHtcbiAgICAgIGNvbnN0IGNlbGwgPSBwb29sW2ldO1xuICAgICAgY2VsbC5yZXF1aXJlZElvbiA9IGkgJSAyID09PSAwID8gJ04nIDogJ1AnO1xuICAgICAgdG90YWwrKztcbiAgICB9XG4gICAgdGhpcy5kb3BpbmdEb25lID0gMDtcbiAgICB0aGlzLmRvcGluZ1RvdGFsID0gdG90YWw7XG4gIH1cblxuICAvLyAtLS0tIFBsYXllciBBY3Rpb25zIC0tLS1cblxuICBwdWJsaWMgc2V0U3BpbkhvbGRpbmcoaG9sZGluZzogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhZ2UgIT09ICdDT0FUJyB8fCB0aGlzLmlzTW9kYWxPcGVuKCkpIHtcbiAgICAgIHRoaXMuc3BpbkhvbGRpbmcgPSBmYWxzZTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5zcGluSG9sZGluZyA9IGhvbGRpbmc7XG4gIH1cblxuICBwdWJsaWMgdGFwU3BpbkJvb3N0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhZ2UgIT09ICdDT0FUJyB8fCB0aGlzLmlzTW9kYWxPcGVuKCkpIHJldHVybjtcbiAgICB0aGlzLmFkdmFuY2VDb2F0KDAuMjQpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlQ29hdChhbW91bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuY29hdFByb2dyZXNzID0gTWF0aC5taW4oMSwgdGhpcy5jb2F0UHJvZ3Jlc3MgKyBhbW91bnQpO1xuICAgIHRoaXMud2FmZXJTcGluQW5nbGUgKz0gYW1vdW50ICogMTQ7XG4gICAgdGhpcy5jYWxsYmFja3Mub25Tb3VuZD8uKCdzcGluJywgdGhpcy5jb2F0UHJvZ3Jlc3MpO1xuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmRpZXMpIHtcbiAgICAgIGNvbnN0IHJhZGlhbCA9IE1hdGguaHlwb3QoZC5ueCwgZC5ueSk7XG4gICAgICBkLmNvYXRlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHRoaXMuY29hdFByb2dyZXNzICogMS4zNSAtIHJhZGlhbCAqIDAuMzUpKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuY29hdFByb2dyZXNzID49IDEpIHtcbiAgICAgIHRoaXMuc3BpbkhvbGRpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gNTA7XG4gICAgICB0aGlzLmVudGVyU3RhZ2UoJ0VVVicpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBudWRnZU1hc2soZHg6IG51bWJlciwgZHk6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhZ2UgIT09ICdFVVYnIHx8IHRoaXMuZXV2RmlyaW5nIHx8IHRoaXMuaXNNb2RhbE9wZW4oKSkgcmV0dXJuO1xuICAgIHRoaXMubWFza09mZnNldFggPSBNYXRoLm1heCgtMC40NSwgTWF0aC5taW4oMC40NSwgdGhpcy5tYXNrT2Zmc2V0WCArIGR4KSk7XG4gICAgdGhpcy5tYXNrT2Zmc2V0WSA9IE1hdGgubWF4KC0wLjQ1LCBNYXRoLm1pbigwLjQ1LCB0aGlzLm1hc2tPZmZzZXRZICsgZHkpKTtcbiAgICB0aGlzLnVwZGF0ZUFsaWdubWVudFN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUFsaWdubWVudFN0YXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IGVyciA9IE1hdGguaHlwb3QodGhpcy5tYXNrT2Zmc2V0WCwgdGhpcy5tYXNrT2Zmc2V0WSk7XG4gICAgdGhpcy5tYXNrQWxpZ25lZCA9IGVyciA8PSB0aGlzLmN1cnJlbnRPcmRlci5ldXZUb2xlcmFuY2U7XG4gICAgaWYgKHRoaXMubWFza0FsaWduZWQgJiYgIXRoaXMud2FzQWxpZ25lZCkge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25Tb3VuZD8uKCdhbGlnbkxvY2snKTtcbiAgICB9XG4gICAgdGhpcy53YXNBbGlnbmVkID0gdGhpcy5tYXNrQWxpZ25lZDtcbiAgfVxuXG4gIHB1YmxpYyBmaXJlRXV2TGFzZXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGFnZSAhPT0gJ0VVVicgfHwgdGhpcy5ldXZGaXJpbmcgfHwgdGhpcy5pc01vZGFsT3BlbigpKSByZXR1cm47XG4gICAgdGhpcy5ldXZGaXJpbmcgPSB0cnVlO1xuICAgIHRoaXMuZXV2U3dlZXAgPSAwO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uU291bmQ/LignZXV2RmlyZScpO1xuXG4gICAgLy8gQ2hlY2sgYWxpZ25tZW50IGFjY3VyYWN5XG4gICAgY29uc3QgZXJyID0gTWF0aC5oeXBvdCh0aGlzLm1hc2tPZmZzZXRYLCB0aGlzLm1hc2tPZmZzZXRZKTtcbiAgICBjb25zdCB0b2wgPSB0aGlzLmN1cnJlbnRPcmRlci5ldXZUb2xlcmFuY2U7XG4gICAgaWYgKGVyciA+IHRvbCkge1xuICAgICAgLy8gTWlzYWxpZ25lZCBleHBvc3VyZSBydWlucyBlZGdlIGRpZXMgcHJvcG9ydGlvbmFsbHkgdG8gZXJyb3JcbiAgICAgIGNvbnN0IHJ1aW5Db3VudCA9IGVyciA+IHRvbCAqIDIuMiA/IDUgOiAyO1xuICAgICAgY29uc3QgaGVhbHRoeSA9IHRoaXMuZGllcy5maWx0ZXIoKGQpID0+ICFkLmRlZmVjdGl2ZSk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IE1hdGgubWluKHJ1aW5Db3VudCwgaGVhbHRoeS5sZW5ndGgpOyBpKyspIHtcbiAgICAgICAgY29uc3QgaWR4ID0gKGkgKiA1KSAlIGhlYWx0aHkubGVuZ3RoO1xuICAgICAgICBoZWFsdGh5W2lkeF0uZGVmZWN0aXZlID0gdHJ1ZTtcbiAgICAgICAgaGVhbHRoeVtpZHhdLmRlZmVjdFJlYXNvbiA9ICdFVVYgTWFzayBNaXNhbGlnbm1lbnQnO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNjb3JlICs9IDEyMDtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBhbnkgZHVzdCBvbiB0aGUgd2FmZXIgYXQgZXhwb3N1cmUgdGltZSBcdTIwMTQgYmxvY2tzIFVWIGxpZ2h0IVxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLmR1c3QpIHtcbiAgICAgIGlmIChNYXRoLmh5cG90KHAubngsIHAubnkpIDw9IDAuOTQpIHtcbiAgICAgICAgY29uc3QgaGl0RGllID0gdGhpcy5maW5kTmVhcmVzdERpZShwLm54LCBwLm55KTtcbiAgICAgICAgaWYgKGhpdERpZSAmJiAhaGl0RGllLmRlZmVjdGl2ZSkge1xuICAgICAgICAgIGhpdERpZS5kZWZlY3RpdmUgPSB0cnVlO1xuICAgICAgICAgIGhpdERpZS5kZWZlY3RSZWFzb24gPSAnRHVzdCBQYXJ0aWNsZSBTaGFkb3cnO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3Bhcms/LihoaXREaWUubngsIGhpdERpZS5ueSwgMHhmZjRkNGYpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRvZ2dsZUV0Y2hPck5ldXRyYWxpemUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGFnZSAhPT0gJ0VUQ0gnIHx8IHRoaXMuaXNNb2RhbE9wZW4oKSkgcmV0dXJuO1xuICAgIGlmICghdGhpcy5ldGNoQWN0aXZlICYmICF0aGlzLmV0Y2hOZXV0cmFsaXplZCkge1xuICAgICAgdGhpcy5ldGNoQWN0aXZlID0gdHJ1ZTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU291bmQ/LignY2xpY2snKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuZXRjaEFjdGl2ZSkge1xuICAgICAgdGhpcy5ldGNoQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLmV0Y2hOZXV0cmFsaXplZCA9IHRydWU7XG4gICAgICBjb25zdCBwZXJmZWN0ID0gdGhpcy5ldGNoRGVwdGggPj0gMC43MiAmJiB0aGlzLmV0Y2hEZXB0aCA8PSAwLjk2O1xuICAgICAgaWYgKHBlcmZlY3QpIHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Tb3VuZD8uKCduZXV0cmFsaXplR29vZCcpO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDEyMDtcbiAgICAgICAgZm9yIChjb25zdCBkIG9mIHRoaXMuZGllcykge1xuICAgICAgICAgIGlmICghZC5kZWZlY3RpdmUpIGQuZXRjaGVkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Tb3VuZD8uKCduZXV0cmFsaXplQmFkJyk7XG4gICAgICAgIC8vIFVuZGVyLWV0Y2ggb3Igb3Zlci1ldGNoIGRhbWFnZXMgYSBmZXcgZGllc1xuICAgICAgICBjb25zdCBoZWFsdGh5ID0gdGhpcy5kaWVzLmZpbHRlcigoZCkgPT4gIWQuZGVmZWN0aXZlKTtcbiAgICAgICAgY29uc3QgZGFtYWdlID0gdGhpcy5ldGNoRGVwdGggPiAwLjk2ID8gNCA6IDI7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgTWF0aC5taW4oZGFtYWdlLCBoZWFsdGh5Lmxlbmd0aCk7IGkrKykge1xuICAgICAgICAgIGhlYWx0aHlbaV0uZGVmZWN0aXZlID0gdHJ1ZTtcbiAgICAgICAgICBoZWFsdGh5W2ldLmRlZmVjdFJlYXNvbiA9IHRoaXMuZXRjaERlcHRoID4gMC45NiA/ICdBY2lkIE92ZXItRXRjaCcgOiAnSW5jb21wbGV0ZSBFdGNoJztcbiAgICAgICAgfVxuICAgICAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5kaWVzKSB7XG4gICAgICAgICAgaWYgKCFkLmRlZmVjdGl2ZSkgZC5ldGNoZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmVudGVyU3RhZ2UoJ0RPUElORycpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RJb24odHlwZTogSW9uVHlwZSk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRJb24gPSB0eXBlO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uU291bmQ/LignY2xpY2snKTtcbiAgfVxuXG4gIHB1YmxpYyB0cnlJbXBsYW50QXQobng6IG51bWJlciwgbnk6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhZ2UgIT09ICdET1BJTkcnIHx8IHRoaXMuaXNNb2RhbE9wZW4oKSkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGRpZSA9IHRoaXMuZmluZERpZUF0KG54LCBueSk7XG4gICAgaWYgKCFkaWUgfHwgZGllLmRlZmVjdGl2ZSB8fCAhZGllLnJlcXVpcmVkSW9uIHx8IGRpZS5pbXBsYW50ZWRJb24pIHJldHVybiBmYWxzZTtcblxuICAgIGlmIChkaWUucmVxdWlyZWRJb24gPT09IHRoaXMuc2VsZWN0ZWRJb24pIHtcbiAgICAgIGRpZS5pbXBsYW50ZWRJb24gPSB0aGlzLnNlbGVjdGVkSW9uO1xuICAgICAgdGhpcy5kb3BpbmdEb25lKys7XG4gICAgICB0aGlzLnNjb3JlICs9IDM1O1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25Tb3VuZD8uKHRoaXMuc2VsZWN0ZWRJb24gPT09ICdOJyA/ICdpb25OJyA6ICdpb25QJyk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNwYXJrPy4oZGllLm54LCBkaWUubnksIHRoaXMuc2VsZWN0ZWRJb24gPT09ICdOJyA/IDB4MDBmMGZmIDogMHhjMDg0ZmMpO1xuICAgIH0gZWxzZSB7XG4gICAgICBkaWUuZGVmZWN0aXZlID0gdHJ1ZTtcbiAgICAgIGRpZS5kZWZlY3RSZWFzb24gPSBgV3JvbmcgSW9uICgke3RoaXMuc2VsZWN0ZWRJb259LVR5cGUgaW4gJHtkaWUucmVxdWlyZWRJb259LVpvbmUpYDtcbiAgICAgIHRoaXMuZG9waW5nRG9uZSsrO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25Tb3VuZD8uKCdpb25CYWQnKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3Bhcms/LihkaWUubngsIGRpZS5ueSwgMHhmZjRkNGYpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmRvcGluZ0RvbmUgPj0gdGhpcy5kb3BpbmdUb3RhbCkge1xuICAgICAgdGhpcy5jb21wbGV0ZUxheWVyKCk7XG4gICAgfVxuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZUxheWVyKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmRpZXMpIHtcbiAgICAgIGlmICghZC5kZWZlY3RpdmUpIGQubGF5ZXJzQ29tcGxldGVkKys7XG4gICAgfVxuICAgIHRoaXMubGF5ZXJJbmRleCsrO1xuICAgIGlmICh0aGlzLmxheWVySW5kZXggPCB0aGlzLmN1cnJlbnRPcmRlci5sYXllcnMpIHtcbiAgICAgIHRoaXMuZW50ZXJTdGFnZSgnQ09BVCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVudGVyU3RhZ2UoJ0lOU1BFQ1QnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJ5WmFwRHVzdEF0KG54OiBudW1iZXIsIG55OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlzTW9kYWxPcGVuKCkpIHJldHVybiBmYWxzZTtcbiAgICBsZXQgYmVzdElkeCA9IC0xO1xuICAgIGxldCBiZXN0RGlzdCA9IDAuMTQ7IC8vIGdlbmVyb3VzIHRvdWNoL2NsaWNrIGhpdCByYWRpdXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZHVzdC5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QodGhpcy5kdXN0W2ldLm54IC0gbngsIHRoaXMuZHVzdFtpXS5ueSAtIG55KTtcbiAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICBiZXN0SWR4ID0gaTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGJlc3RJZHggPj0gMCkge1xuICAgICAgY29uc3QgcmVtb3ZlZCA9IHRoaXMuZHVzdC5zcGxpY2UoYmVzdElkeCwgMSlbMF07XG4gICAgICB0aGlzLnNjb3JlICs9IDE1O1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25Tb3VuZD8uKCdkdXN0WmFwJyk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNwYXJrPy4ocmVtb3ZlZC5ueCwgcmVtb3ZlZC5ueSwgMHhmZmIwMDApO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHB1YmxpYyBhY3RpdmF0ZUhlcGEoKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5oZXBhQ29vbGRvd24gPiAwIHx8IHRoaXMuaXNNb2RhbE9wZW4oKSkgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMuaGVwYUNvb2xkb3duID0gdGhpcy5oZXBhTWF4Q29vbGRvd247XG4gICAgY29uc3QgY2xlYXJlZCA9IHRoaXMuZHVzdC5sZW5ndGg7XG4gICAgdGhpcy5kdXN0ID0gW107XG4gICAgdGhpcy5zY29yZSArPSBjbGVhcmVkICogMTA7XG4gICAgdGhpcy5jYWxsYmFja3Mub25Tb3VuZD8uKCdoZXBhJyk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25IZXBhRWZmZWN0Py4oKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFiaWxpemVUaGVybWFsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy50aGVybWFsVGVtcCA9IDIxLjA7XG4gICAgdGhpcy50aGVybWFsQWxlcnQgPSBmYWxzZTtcbiAgICB0aGlzLnNjb3JlICs9IDI1O1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uU291bmQ/LignY2xpY2snKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWFsQ2hhbWJlclByZXNzdXJlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5wcmVzc3VyZUtwYSA9IDEwMS4zO1xuICAgIHRoaXMucHJlc3N1cmVBbGVydCA9IGZhbHNlO1xuICAgIHRoaXMuc2NvcmUgKz0gMjU7XG4gICAgdGhpcy5jYWxsYmFja3Mub25Tb3VuZD8uKCdjbGljaycpO1xuICB9XG5cbiAgcHVibGljIGlzTW9kYWxPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmFjdGl2ZUNvbmNlcHQgIT09IG51bGwgfHwgdGhpcy5zdW1tYXJ5ICE9PSBudWxsO1xuICB9XG5cbiAgLy8gLS0tLSBEZXRlcm1pbmlzdGljIFVwZGF0ZSBMb29wIC0tLS1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oMC4xLCBNYXRoLm1heCgwLCBkdCkpO1xuICAgIHRoaXMuZWxhcHNlZCArPSBjbGFtcGVkRHQ7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIC8vIEdlbnRsZSBpZGxlIGlyaWRlc2NlbmNlIHNwaW4gb24gdGl0bGUgc2NyZWVuXG4gICAgICB0aGlzLndhZmVyU3BpbkFuZ2xlICs9IGNsYW1wZWREdCAqIDAuMjU7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGF1c2VkIHx8IHRoaXMuaXNNb2RhbE9wZW4oKSB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ29vbGRvd25zXG4gICAgaWYgKHRoaXMuaGVwYUNvb2xkb3duID4gMCkge1xuICAgICAgdGhpcy5oZXBhQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLmhlcGFDb29sZG93biAtIGNsYW1wZWREdCk7XG4gICAgfVxuXG4gICAgLy8gU3RhZ2Utc3BlY2lmaWMgY29udGludW91cyB1cGRhdGVzXG4gICAgaWYgKHRoaXMuc3RhZ2UgPT09ICdDT0FUJyAmJiB0aGlzLnNwaW5Ib2xkaW5nKSB7XG4gICAgICB0aGlzLmFkdmFuY2VDb2F0KGNsYW1wZWREdCAqIDAuNjIpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YWdlID09PSAnRVVWJykge1xuICAgICAgaWYgKHRoaXMuZXV2RmlyaW5nKSB7XG4gICAgICAgIHRoaXMuZXV2U3dlZXAgKz0gY2xhbXBlZER0ICogMS40NTtcbiAgICAgICAgaWYgKHRoaXMuZXV2U3dlZXAgPj0gMSkge1xuICAgICAgICAgIHRoaXMuZXV2RmlyaW5nID0gZmFsc2U7XG4gICAgICAgICAgZm9yIChjb25zdCBkIG9mIHRoaXMuZGllcykge1xuICAgICAgICAgICAgaWYgKCFkLmRlZmVjdGl2ZSkgZC5leHBvc2VkID0gdHJ1ZTtcbiAgICAgICAgICB9XG4gICAgICAgICAgdGhpcy5lbnRlclN0YWdlKCdFVENIJyk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFRoZXJtYWwgZHJpZnQgc2xvd2x5IHB1c2hlcyBtYXNrIG9mZi1jZW50ZXIgb24gT3JkZXIgMitcbiAgICAgICAgaWYgKHRoaXMuY3VycmVudE9yZGVyLnRoZXJtYWxEcmlmdCkge1xuICAgICAgICAgIHRoaXMudGhlcm1hbFRlbXAgKz0gY2xhbXBlZER0ICogMC4xNDtcbiAgICAgICAgICBpZiAodGhpcy50aGVybWFsVGVtcCA+PSAyMi4wICYmICF0aGlzLnRoZXJtYWxBbGVydCkge1xuICAgICAgICAgICAgdGhpcy50aGVybWFsQWxlcnQgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Tb3VuZD8uKCdhbGVydCcpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBjb25zdCBkcmlmdE1hZyA9IHRoaXMudGhlcm1hbEFsZXJ0ID8gMC4wNDIgOiAwLjAxNTtcbiAgICAgICAgICB0aGlzLnRoZXJtYWxEcmlmdEFuZ2xlICs9IGNsYW1wZWREdCAqIDAuNztcbiAgICAgICAgICB0aGlzLm1hc2tPZmZzZXRYID0gTWF0aC5tYXgoLTAuNDUsIE1hdGgubWluKDAuNDUsIHRoaXMubWFza09mZnNldFggKyBNYXRoLmNvcyh0aGlzLnRoZXJtYWxEcmlmdEFuZ2xlKSAqIGRyaWZ0TWFnICogY2xhbXBlZER0KSk7XG4gICAgICAgICAgdGhpcy5tYXNrT2Zmc2V0WSA9IE1hdGgubWF4KC0wLjQ1LCBNYXRoLm1pbigwLjQ1LCB0aGlzLm1hc2tPZmZzZXRZICsgTWF0aC5zaW4odGhpcy50aGVybWFsRHJpZnRBbmdsZSkgKiBkcmlmdE1hZyAqIGNsYW1wZWREdCkpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gTWljcm8tc2Vpc21pYyBmbG9vciB2aWJyYXRpb24gb24gT3JkZXIgMytcbiAgICAgICAgaWYgKHRoaXMuY3VycmVudE9yZGVyLnNlaXNtaWNKaXR0ZXIpIHtcbiAgICAgICAgICB0aGlzLnNlaXNtaWNUaW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgICAgICAgaWYgKHRoaXMuc2Vpc21pY1RpbWVyIDw9IDApIHtcbiAgICAgICAgICAgIHRoaXMuc2Vpc21pY1NoYWtlID0gMS4wO1xuICAgICAgICAgICAgdGhpcy5zZWlzbWljVGltZXIgPSA1LjUgKyAodGhpcy5lbGFwc2VkICUgMi4wKTtcbiAgICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU291bmQ/LignYWxlcnQnKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgaWYgKHRoaXMuc2Vpc21pY1NoYWtlID4gMCkge1xuICAgICAgICAgICAgdGhpcy5zZWlzbWljU2hha2UgPSBNYXRoLm1heCgwLCB0aGlzLnNlaXNtaWNTaGFrZSAtIGNsYW1wZWREdCAqIDEuMik7XG4gICAgICAgICAgICBjb25zdCBqeCA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDQyKSAqIDAuMDE2ICogdGhpcy5zZWlzbWljU2hha2U7XG4gICAgICAgICAgICBjb25zdCBqeSA9IE1hdGguY29zKHRoaXMuZWxhcHNlZCAqIDM3KSAqIDAuMDE2ICogdGhpcy5zZWlzbWljU2hha2U7XG4gICAgICAgICAgICB0aGlzLm1hc2tPZmZzZXRYID0gTWF0aC5tYXgoLTAuNDUsIE1hdGgubWluKDAuNDUsIHRoaXMubWFza09mZnNldFggKyBqeCAqIGNsYW1wZWREdCAqIDgpKTtcbiAgICAgICAgICAgIHRoaXMubWFza09mZnNldFkgPSBNYXRoLm1heCgtMC40NSwgTWF0aC5taW4oMC40NSwgdGhpcy5tYXNrT2Zmc2V0WSArIGp5ICogY2xhbXBlZER0ICogOCkpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICB0aGlzLnVwZGF0ZUFsaWdubWVudFN0YXRlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhZ2UgPT09ICdFVENIJyAmJiB0aGlzLmV0Y2hBY3RpdmUpIHtcbiAgICAgIHRoaXMuZXRjaERlcHRoICs9IGNsYW1wZWREdCAqIDAuMzQ7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNvdW5kPy4oJ2V0Y2hGaXp6Jyk7XG4gICAgICBpZiAodGhpcy5ldGNoRGVwdGggPj0gMS4xMikge1xuICAgICAgICAvLyBBdXRvLXN0b3Agd2l0aCBhY2lkIG92ZXItZXRjaCBkYW1hZ2VcbiAgICAgICAgdGhpcy50b2dnbGVFdGNoT3JOZXV0cmFsaXplKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhZ2UgPT09ICdJTlNQRUNUJykge1xuICAgICAgdGhpcy5pbnNwZWN0UHJvZ3Jlc3MgKz0gY2xhbXBlZER0ICogMC45O1xuICAgICAgaWYgKHRoaXMuaW5zcGVjdFByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5maW5hbGl6ZU9yZGVyU3VtbWFyeSgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENoYW1iZXIgcHJlc3N1cmUgaGF6YXJkIChPcmRlciAzKylcbiAgICBpZiAodGhpcy5jdXJyZW50T3JkZXIucHJlc3N1cmVIYXphcmQpIHtcbiAgICAgIHRoaXMucHJlc3N1cmVLcGEgLT0gY2xhbXBlZER0ICogMC4yODtcbiAgICAgIGlmICh0aGlzLnByZXNzdXJlS3BhIDw9IDk4LjUgJiYgIXRoaXMucHJlc3N1cmVBbGVydCkge1xuICAgICAgICB0aGlzLnByZXNzdXJlQWxlcnQgPSB0cnVlO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblNvdW5kPy4oJ2FsZXJ0Jyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2xlYW5yb29tIGR1c3Qgc3Bhd25pbmcgJiBkcmlmdGluZ1xuICAgIGNvbnN0IGVmZmVjdGl2ZUR1c3RSYXRlID1cbiAgICAgIHRoaXMuY3VycmVudE9yZGVyLmR1c3RSYXRlICogKHRoaXMucHJlc3N1cmVBbGVydCA/IDIuMSA6IDEuMCk7XG4gICAgdGhpcy5kdXN0U3Bhd25BY2MgKz0gZWZmZWN0aXZlRHVzdFJhdGUgKiBjbGFtcGVkRHQ7XG4gICAgaWYgKHRoaXMuZHVzdFNwYXduQWNjID49IDEuMCAmJiB0aGlzLmR1c3QubGVuZ3RoIDwgNykge1xuICAgICAgdGhpcy5kdXN0U3Bhd25BY2MgLT0gMS4wO1xuICAgICAgdGhpcy5zcGF3bkR1c3RQYXJ0aWNsZSgpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLmR1c3QpIHtcbiAgICAgIHAuYWdlICs9IGNsYW1wZWREdDtcbiAgICAgIGlmICghcC5zZXR0bGVkKSB7XG4gICAgICAgIHAubnggKz0gcC52eCAqIGNsYW1wZWREdDtcbiAgICAgICAgcC5ueSArPSBwLnZ5ICogY2xhbXBlZER0O1xuICAgICAgICAvLyBTZXR0bGUgZ2VudGx5IGluc2lkZSB3YWZlclxuICAgICAgICBpZiAoTWF0aC5oeXBvdChwLm54LCBwLm55KSA8PSAwLjcyICYmIHAuYWdlID4gMi4yKSB7XG4gICAgICAgICAgcC5zZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICBwLnZ4ICo9IDAuMTtcbiAgICAgICAgICBwLnZ5ICo9IDAuMTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgLy8gQm91bmNlIHNvZnRseSBpZiBkcmlmdGluZyB3YXkgb2ZmXG4gICAgICBpZiAoTWF0aC5oeXBvdChwLm54LCBwLm55KSA+IDEuMzgpIHtcbiAgICAgICAgcC52eCA9IC1wLm54ICogMC4xODtcbiAgICAgICAgcC52eSA9IC1wLm55ICogMC4xODtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduRHVzdFBhcnRpY2xlKCk6IHZvaWQge1xuICAgIGNvbnN0IGFuZ2xlID0gKHRoaXMubmV4dER1c3RJZCAqIDIuMzk5OTYpICUgKE1hdGguUEkgKiAyKTtcbiAgICBjb25zdCByID0gMS4xODtcbiAgICBjb25zdCBueCA9IE1hdGguY29zKGFuZ2xlKSAqIHI7XG4gICAgY29uc3QgbnkgPSBNYXRoLnNpbihhbmdsZSkgKiByO1xuICAgIGNvbnN0IHRhcmdldFggPSBNYXRoLmNvcyhhbmdsZSArIDIuNCkgKiAwLjM1O1xuICAgIGNvbnN0IHRhcmdldFkgPSBNYXRoLnNpbihhbmdsZSArIDIuNCkgKiAwLjM1O1xuICAgIGNvbnN0IHNwZWVkID0gMC4xOCArICh0aGlzLm9yZGVySW5kZXggKiAwLjAzKTtcbiAgICBjb25zdCBkeCA9IHRhcmdldFggLSBueDtcbiAgICBjb25zdCBkeSA9IHRhcmdldFkgLSBueTtcbiAgICBjb25zdCBsZW4gPSBNYXRoLmh5cG90KGR4LCBkeSkgfHwgMTtcbiAgICB0aGlzLmR1c3QucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0RHVzdElkKyssXG4gICAgICBueCxcbiAgICAgIG55LFxuICAgICAgdng6IChkeCAvIGxlbikgKiBzcGVlZCxcbiAgICAgIHZ5OiAoZHkgLyBsZW4pICogc3BlZWQsXG4gICAgICByYWRpdXM6IDAuMDU1LFxuICAgICAgc2V0dGxlZDogZmFsc2UsXG4gICAgICBhZ2U6IDAsXG4gICAgfSk7XG4gICAgaWYgKHRoaXMub3JkZXJJbmRleCA9PT0gMCkge1xuICAgICAgdGhpcy5lbnF1ZXVlQ29uY2VwdCgnZHVzdCcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluYWxpemVPcmRlclN1bW1hcnkoKTogdm9pZCB7XG4gICAgY29uc3QgdG90YWwgPSB0aGlzLmRpZXMubGVuZ3RoO1xuICAgIGNvbnN0IGdvb2QgPSB0aGlzLmRpZXMuZmlsdGVyKChkKSA9PiAhZC5kZWZlY3RpdmUpLmxlbmd0aDtcbiAgICBjb25zdCB5aWVsZFBjdCA9IHRvdGFsID4gMCA/IE1hdGgucm91bmQoKGdvb2QgLyB0b3RhbCkgKiAxMDApIDogMDtcbiAgICBjb25zdCBvcmRlciA9IHRoaXMuY3VycmVudE9yZGVyO1xuICAgIGNvbnN0IHBhc3NlZCA9IHlpZWxkUGN0ID49IG9yZGVyLm1pbllpZWxkUGN0O1xuXG4gICAgbGV0IGdyYWRlOiBXYWZlclN1bW1hcnlbJ2dyYWRlJ10gPSAnRkFJTCc7XG4gICAgaWYgKHBhc3NlZCkge1xuICAgICAgaWYgKHlpZWxkUGN0ID49IDk1KSBncmFkZSA9ICdTJztcbiAgICAgIGVsc2UgaWYgKHlpZWxkUGN0ID49IDg1KSBncmFkZSA9ICdBJztcbiAgICAgIGVsc2UgaWYgKHlpZWxkUGN0ID49IDc1KSBncmFkZSA9ICdCJztcbiAgICAgIGVsc2UgZ3JhZGUgPSAnQyc7XG4gICAgfVxuXG4gICAgY29uc3QgYm9udXMgPSBNYXRoLnJvdW5kKHlpZWxkUGN0ICogNSk7XG4gICAgaWYgKHBhc3NlZCkge1xuICAgICAgdGhpcy5zY29yZSArPSBib251cztcbiAgICAgIHRoaXMuc2F2ZS5iZXN0WWllbGRQY3QgPSBNYXRoLm1heCh0aGlzLnNhdmUuYmVzdFlpZWxkUGN0LCB5aWVsZFBjdCk7XG4gICAgICB0aGlzLnNhdmUuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgICB0aGlzLnNhdmUub3JkZXJzQ2xlYXJlZCA9IE1hdGgubWF4KHRoaXMuc2F2ZS5vcmRlcnNDbGVhcmVkLCB0aGlzLm9yZGVySW5kZXggKyAxKTtcbiAgICAgIHRoaXMuc2F2ZS5oaWdoZXN0T3JkZXJVbmxvY2tlZCA9IE1hdGgubWluKFxuICAgICAgICBPUkRFUlMubGVuZ3RoIC0gMSxcbiAgICAgICAgTWF0aC5tYXgodGhpcy5zYXZlLmhpZ2hlc3RPcmRlclVubG9ja2VkLCB0aGlzLm9yZGVySW5kZXggKyAxKVxuICAgICAgKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2F2ZUNoYW5nZWQ/Lih0aGlzLnNhdmUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgICAgaWYgKHRoaXMubGl2ZXMgPD0gMCkge1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5jYWxsYmFja3Mub25Tb3VuZD8uKHBhc3NlZCA/ICd5aWVsZFBhc3MnIDogJ3lpZWxkRmFpbCcpO1xuXG4gICAgY29uc3QgZmVlZGJhY2sgPSBwYXNzZWRcbiAgICAgID8geWllbGRQY3QgPj0gOTVcbiAgICAgICAgPyAnSW5jcmVkaWJsZSBjbGVhbnJvb20gcHJlY2lzaW9uISBBbG1vc3QgZXZlcnkgc2luZ2xlIHNpbGljb24gZGllIG9uIHRoaXMgd2FmZXIgcGFzc2VkIG5hbm9zY2FsZSBxdWFsaXR5IGNvbnRyb2whJ1xuICAgICAgICA6IGBHcmVhdCBmYWJyaWNhdGlvbiBydW4hICR7Z29vZH0gb3V0IG9mICR7dG90YWx9IG1pY3JvcHJvY2Vzc29yIGRpZXMgYXJlIGZ1bGx5IGZ1bmN0aW9uYWwgYW5kIHJlYWR5IGZvciBwYWNrYWdpbmcuYFxuICAgICAgOiBgWWllbGQgZHJvcHBlZCBiZWxvdyB0aGUgJHtvcmRlci5taW5ZaWVsZFBjdH0lIGZvdW5kcnkgdGFyZ2V0LiBaYXAgY2xlYW5yb29tIGR1c3QgYmVmb3JlIEVVViBleHBvc3VyZSBhbmQgbmV1dHJhbGl6ZSBldGNoYW50IHJpZ2h0IGluIHRoZSBncmVlbiB6b25lIWA7XG5cbiAgICB0aGlzLnN1bW1hcnkgPSB7XG4gICAgICBvcmRlcklkOiBvcmRlci5pZCxcbiAgICAgIG9yZGVyTmFtZTogb3JkZXIubmFtZSxcbiAgICAgIGdvb2REaWVzOiBnb29kLFxuICAgICAgdG90YWxEaWVzOiB0b3RhbCxcbiAgICAgIHlpZWxkUGN0LFxuICAgICAgZ3JhZGUsXG4gICAgICBwYXNzZWQsXG4gICAgICBzY29yZUVhcm5lZDogYm9udXMsXG4gICAgICB1bmxvY2tUb29sOiBwYXNzZWQgPyBvcmRlci51bmxvY2tUb29sIDogbnVsbCxcbiAgICAgIHVubG9ja0Rlc2NyaXB0aW9uOiBwYXNzZWQgPyBvcmRlci51bmxvY2tEZXNjcmlwdGlvbiA6IG51bGwsXG4gICAgICBmZWVkYmFjayxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5kRGllQXQobng6IG51bWJlciwgbnk6IG51bWJlcik6IERpZUNlbGwgfCBudWxsIHtcbiAgICBjb25zdCBoYWxmID0gdGhpcy5jZWxsU2l6ZU5vcm0gKiAwLjU2O1xuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmRpZXMpIHtcbiAgICAgIGlmIChNYXRoLmFicyhueCAtIGQubngpIDw9IGhhbGYgJiYgTWF0aC5hYnMobnkgLSBkLm55KSA8PSBoYWxmKSB7XG4gICAgICAgIHJldHVybiBkO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgZmluZE5lYXJlc3REaWUobng6IG51bWJlciwgbnk6IG51bWJlcik6IERpZUNlbGwgfCBudWxsIHtcbiAgICBsZXQgYmVzdDogRGllQ2VsbCB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RCA9IDAuMjU7XG4gICAgZm9yIChjb25zdCBkIG9mIHRoaXMuZGllcykge1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QobnggLSBkLm54LCBueSAtIGQubnkpO1xuICAgICAgaWYgKGRpc3QgPCBiZXN0RCkge1xuICAgICAgICBiZXN0RCA9IGRpc3Q7XG4gICAgICAgIGJlc3QgPSBkO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYmVzdDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRNZW50b3JUaXAoKTogc3RyaW5nIHtcbiAgICBpZiAodGhpcy5kdXN0Lmxlbmd0aCA+IDAgJiYgdGhpcy5zdGFnZSA9PT0gJ0VVVicpIHtcbiAgICAgIHJldHVybiBgPHN0cm9uZz5BcmlhOjwvc3Ryb25nPiAke3RoaXMuZHVzdC5sZW5ndGh9IGR1c3QgcGFydGljbGUke3RoaXMuZHVzdC5sZW5ndGggPiAxID8gJ3MnIDogJyd9IGRldGVjdGVkISBUYXAgZHVzdCB0byB6YXAgb3IgZmlyZSBIRVBBIGJlZm9yZSBleHBvc2luZyBFVVYhYDtcbiAgICB9XG4gICAgaWYgKHRoaXMudGhlcm1hbEFsZXJ0KSB7XG4gICAgICByZXR1cm4gJzxzdHJvbmc+QXJpYTo8L3N0cm9uZz4gVGhlcm1hbCBkcmlmdCBhbGVydCEgQ2xpY2sgdGhlIGZsYXNoaW5nIDxzdHJvbmc+VGhlcm1hbDwvc3Ryb25nPiBnYXVnZSBhdCB0aGUgdG9wIHRvIGNvb2wgdGhlIHdhZmVyISc7XG4gICAgfVxuICAgIGlmICh0aGlzLnByZXNzdXJlQWxlcnQpIHtcbiAgICAgIHJldHVybiAnPHN0cm9uZz5BcmlhOjwvc3Ryb25nPiBDaGFtYmVyIHByZXNzdXJlIGRyb3BwaW5nISBDbGljayB0aGUgZmxhc2hpbmcgPHN0cm9uZz5QcmVzc3VyZTwvc3Ryb25nPiBnYXVnZSB0byByZS1zZWFsISc7XG4gICAgfVxuICAgIHN3aXRjaCAodGhpcy5zdGFnZSkge1xuICAgICAgY2FzZSAnQ09BVCc6XG4gICAgICAgIHJldHVybiAnPHN0cm9uZz5BcmlhOjwvc3Ryb25nPiBIb2xkIDxzdHJvbmc+U1BJTiBDT0FUPC9zdHJvbmc+IChvciBob2xkL3RhcCB0aGUgd2FmZXIpIHRvIHNwcmVhZCBnb2xkZW4gcGhvdG9yZXNpc3QgYWNyb3NzIGFsbCBkaWVzLic7XG4gICAgICBjYXNlICdFVVYnOlxuICAgICAgICByZXR1cm4gdGhpcy5tYXNrQWxpZ25lZFxuICAgICAgICAgID8gJzxzdHJvbmc+QXJpYTo8L3N0cm9uZz4gUGhvdG9tYXNrIExPQ0tFRCEgQ2hlY2sgZHVzdCBpcyAwLCB0aGVuIGhpdCA8c3Ryb25nPkZJUkUgRVVWIExBU0VSPC9zdHJvbmc+ISdcbiAgICAgICAgICA6ICc8c3Ryb25nPkFyaWE6PC9zdHJvbmc+IERyYWcgb24gdGhlIHdhZmVyIChvciB1c2UgYXJyb3dzKSB0byBhbGlnbiB0aGUgY3lhbiBjcm9zc2hhaXJzIG9udG8gdGhlIHdhZmVyIGNlbnRlci4nO1xuICAgICAgY2FzZSAnRVRDSCc6XG4gICAgICAgIHJldHVybiB0aGlzLmV0Y2hBY3RpdmVcbiAgICAgICAgICA/ICc8c3Ryb25nPkFyaWE6PC9zdHJvbmc+IFdhdGNoIHRoZSBFdGNoIERlcHRoIGJhciBcdTIwMTQgaGl0IDxzdHJvbmc+TkVVVFJBTElaRSBBQ0lEPC9zdHJvbmc+IHJpZ2h0IGluc2lkZSB0aGUgZ3JlZW4gdGFyZ2V0IHpvbmUhJ1xuICAgICAgICAgIDogJzxzdHJvbmc+QXJpYTo8L3N0cm9uZz4gUHJlc3MgPHN0cm9uZz5TVEFSVCBFVENIIEJBVEg8L3N0cm9uZz4gdG8gY2FydmUgbmFub3NjYWxlIGNpcmN1aXQgdHJlbmNoZXMgaW50byB0aGUgc2lsaWNvbi4nO1xuICAgICAgY2FzZSAnRE9QSU5HJzpcbiAgICAgICAgcmV0dXJuIGA8c3Ryb25nPkFyaWE6PC9zdHJvbmc+IFNlbGVjdCA8c3Ryb25nPk4tSU9OIChDeWFuKTwvc3Ryb25nPiBvciA8c3Ryb25nPlAtSU9OIChWaW9sZXQpPC9zdHJvbmc+IGFuZCB0YXAgbWF0Y2hpbmcgZ2xvd2luZyBkaWVzICgke3RoaXMuZG9waW5nRG9uZX0vJHt0aGlzLmRvcGluZ1RvdGFsfSkuYDtcbiAgICAgIGNhc2UgJ0lOU1BFQ1QnOlxuICAgICAgICByZXR1cm4gJzxzdHJvbmc+QXJpYTo8L3N0cm9uZz4gU2Nhbm5pbmcgY29tcGxldGVkIHNpbGljb24gd2FmZXIgZm9yIGZ1bmN0aW9uYWwgbWljcm9wcm9jZXNzb3IgZGllIHlpZWxkLi4uJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IHRvdGFsID0gdGhpcy5kaWVzLmxlbmd0aDtcbiAgICBjb25zdCBnb29kID0gdGhpcy5kaWVzLmZpbHRlcigoZCkgPT4gIWQuZGVmZWN0aXZlKS5sZW5ndGg7XG4gICAgY29uc3QgeWllbGRQY3QgPSB0b3RhbCA+IDAgPyBNYXRoLnJvdW5kKChnb29kIC8gdG90YWwpICogMTAwKSA6IDEwMDtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgb3JkZXJJbmRleDogdGhpcy5vcmRlckluZGV4LFxuICAgICAgICBsYXllckluZGV4OiB0aGlzLmxheWVySW5kZXgsXG4gICAgICAgIHN0YWdlOiB0aGlzLnN0YWdlLFxuICAgICAgICBtYXNrT2Zmc2V0WDogTnVtYmVyKHRoaXMubWFza09mZnNldFgudG9GaXhlZCgzKSksXG4gICAgICAgIG1hc2tPZmZzZXRZOiBOdW1iZXIodGhpcy5tYXNrT2Zmc2V0WS50b0ZpeGVkKDMpKSxcbiAgICAgICAgeWllbGRQY3QsXG4gICAgICB9LFxuICAgICAgb3JkZXI6IHRoaXMuY3VycmVudE9yZGVyLFxuICAgICAgc3RhZ2U6IHRoaXMuc3RhZ2UsXG4gICAgICBsYXllckluZGV4OiB0aGlzLmxheWVySW5kZXgsXG4gICAgICBjb2F0UHJvZ3Jlc3M6IHRoaXMuY29hdFByb2dyZXNzLFxuICAgICAgbWFza09mZnNldFg6IHRoaXMubWFza09mZnNldFgsXG4gICAgICBtYXNrT2Zmc2V0WTogdGhpcy5tYXNrT2Zmc2V0WSxcbiAgICAgIG1hc2tBbGlnbmVkOiB0aGlzLm1hc2tBbGlnbmVkLFxuICAgICAgZXV2RmlyaW5nOiB0aGlzLmV1dkZpcmluZyxcbiAgICAgIGV1dlN3ZWVwOiB0aGlzLmV1dlN3ZWVwLFxuICAgICAgZXRjaEFjdGl2ZTogdGhpcy5ldGNoQWN0aXZlLFxuICAgICAgZXRjaERlcHRoOiB0aGlzLmV0Y2hEZXB0aCxcbiAgICAgIGV0Y2hOZXV0cmFsaXplZDogdGhpcy5ldGNoTmV1dHJhbGl6ZWQsXG4gICAgICBzZWxlY3RlZElvbjogdGhpcy5zZWxlY3RlZElvbixcbiAgICAgIGRvcGluZ0RvbmU6IHRoaXMuZG9waW5nRG9uZSxcbiAgICAgIGRvcGluZ1RvdGFsOiB0aGlzLmRvcGluZ1RvdGFsLFxuICAgICAgZHVzdENvdW50OiB0aGlzLmR1c3QubGVuZ3RoLFxuICAgICAgaGVwYUNvb2xkb3duOiB0aGlzLmhlcGFDb29sZG93bixcbiAgICAgIGhlcGFNYXhDb29sZG93bjogdGhpcy5oZXBhTWF4Q29vbGRvd24sXG4gICAgICB0aGVybWFsVGVtcDogdGhpcy50aGVybWFsVGVtcCxcbiAgICAgIHRoZXJtYWxBbGVydDogdGhpcy50aGVybWFsQWxlcnQsXG4gICAgICBwcmVzc3VyZUtwYTogdGhpcy5wcmVzc3VyZUtwYSxcbiAgICAgIHByZXNzdXJlQWxlcnQ6IHRoaXMucHJlc3N1cmVBbGVydCxcbiAgICAgIHNlaXNtaWNTaGFrZTogdGhpcy5zZWlzbWljU2hha2UsXG4gICAgICBnb29kRGllczogZ29vZCxcbiAgICAgIHRvdGFsRGllczogdG90YWwsXG4gICAgICB5aWVsZFBjdCxcbiAgICAgIGFjdGl2ZUNvbmNlcHQ6IHRoaXMuYWN0aXZlQ29uY2VwdCxcbiAgICAgIHN1bW1hcnk6IHRoaXMuc3VtbWFyeSxcbiAgICAgIG1lbnRvclRpcDogdGhpcy5nZXRNZW50b3JUaXAoKSxcbiAgICAgIHBhdXNlZDogdGhpcy5wYXVzZWQsXG4gICAgfTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFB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
