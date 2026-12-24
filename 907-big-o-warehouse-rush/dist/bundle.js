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

  // ../tmp/pf-build-phaser-shim-fiWXq7/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-fiWXq7/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/data.ts
  var CONTAINERS = {
    stack: {
      id: "stack",
      name: "LIFO Stack",
      shortName: "STACK",
      bigO: "O(1)",
      colorHex: "#f59e0b",
      colorNum: 16096779,
      tagline: "Last-In, First-Out",
      plainExplanation: "A Stack works just like a spring-loaded pile of cafeteria trays: the newest item placed on top is always the very first one you grab back!",
      realWorldExample: "Real-life uses: Browser Undo button, Back history, and nested function calls.",
      spriteKey: "container_stack",
      spritePath: "assets/sprites/container_stack.png",
      bodyWidth: 222,
      bodyHeight: 383
    },
    queue: {
      id: "queue",
      name: "FIFO Queue",
      shortName: "QUEUE",
      bigO: "O(1)",
      colorHex: "#f97316",
      colorNum: 16347926,
      tagline: "First-In, First-Out",
      plainExplanation: "A Queue works just like a fair movie ticket line: whoever arrives first gets served first, and new arrivals wait at the back.",
      realWorldExample: "Real-life uses: Printer spool, customer support lines, and chat message delivery.",
      spriteKey: "container_queue",
      spritePath: "assets/sprites/container_queue.png",
      bodyWidth: 384,
      bodyHeight: 296
    },
    array: {
      id: "array",
      name: "Contiguous Array",
      shortName: "ARRAY",
      bigO: "O(1)",
      colorHex: "#0ea5e9",
      colorNum: 959977,
      tagline: "Instant Index Lookup",
      plainExplanation: "An Array stores items side-by-side in numbered cubbies (0, 1, 2...). Because every slot has an exact address, the computer can jump straight to slot #42 in one instant step!",
      realWorldExample: "Real-life uses: Pixel grids on a screen, seat charts, and game inventory slots.",
      spriteKey: "container_array",
      spritePath: "assets/sprites/container_array.png",
      bodyWidth: 384,
      bodyHeight: 329
    },
    linkedlist: {
      id: "linkedlist",
      name: "Linked List",
      shortName: "LINKED LIST",
      bigO: "O(1)",
      colorHex: "#10b981",
      colorNum: 1096065,
      tagline: "Fast Mid-Insert / Delete",
      plainExplanation: "A Linked List connects pods with flexible links\u2014like train cars! To add or remove a car in the middle, you just unhook two links instead of sliding every item down.",
      realWorldExample: "Real-life uses: Music playlists, photo slideshows, and train car routing.",
      spriteKey: "container_linkedlist",
      spritePath: "assets/sprites/container_linkedlist.png",
      bodyWidth: 384,
      bodyHeight: 281
    },
    bst: {
      id: "bst",
      name: "Binary Search Tree",
      shortName: "SEARCH TREE",
      bigO: "O(log n)",
      colorHex: "#8b5cf6",
      colorNum: 9133302,
      tagline: "Fast Sorted Search",
      plainExplanation: "A Binary Search Tree keeps data sorted by branching left (smaller) and right (larger). Every step cuts the remaining choices in half\u2014just like guessing a number from 1 to 100!",
      realWorldExample: "Real-life uses: Instant leaderboard search, phonebook lookup, and price filters.",
      spriteKey: "container_bst",
      spritePath: "assets/sprites/container_bst.png",
      bodyWidth: 213,
      bodyHeight: 285
    }
  };
  var CONTAINER_ORDER = ["array", "linkedlist", "stack", "queue", "bst"];
  var WORKLOADS = [
    // STACK (LIFO)
    {
      id: "browser_undo",
      title: "Browser Undo",
      hint: "Reverse last action first",
      optimal: "stack",
      fastLabel: "O(1) LIFO Pop!",
      slowLabel: "O(n) Slow! Needs Stack"
    },
    {
      id: "back_button",
      title: "Web Back Button",
      hint: "Return to most recent page",
      optimal: "stack",
      fastLabel: "O(1) Top Page!",
      slowLabel: "O(n) Slow! Needs Stack"
    },
    {
      id: "call_stack",
      title: "Code Function Return",
      hint: "Finish newest call first",
      optimal: "stack",
      fastLabel: "O(1) Call Stack!",
      slowLabel: "O(n) Slow! Needs Stack"
    },
    {
      id: "draw_undo",
      title: "Paint Brush Undo",
      hint: "Erase newest stroke first",
      optimal: "stack",
      fastLabel: "O(1) LIFO Undo!",
      slowLabel: "O(n) Slow! Needs Stack"
    },
    {
      id: "plate_dispenser",
      title: "Tray Dispenser",
      hint: "Grab top item added last",
      optimal: "stack",
      fastLabel: "O(1) Top Grab!",
      slowLabel: "O(n) Slow! Needs Stack"
    },
    // QUEUE (FIFO)
    {
      id: "printer_spool",
      title: "Printer Spool",
      hint: "First doc sent prints first",
      optimal: "queue",
      fastLabel: "O(1) Fair FIFO!",
      slowLabel: "O(n) Slow! Needs Queue"
    },
    {
      id: "ticket_line",
      title: "Concert Ticket Line",
      hint: "Serve oldest arrival first",
      optimal: "queue",
      fastLabel: "O(1) First-In Out!",
      slowLabel: "O(n) Slow! Needs Queue"
    },
    {
      id: "support_chat",
      title: "Help Desk Tickets",
      hint: "Answer in arrival order",
      optimal: "queue",
      fastLabel: "O(1) Orderly Queue!",
      slowLabel: "O(n) Slow! Needs Queue"
    },
    {
      id: "matchmaking",
      title: "Game Matchmaking",
      hint: "Pair waiting players in order",
      optimal: "queue",
      fastLabel: "O(1) FIFO Match!",
      slowLabel: "O(n) Slow! Needs Queue"
    },
    {
      id: "food_orders",
      title: "Kitchen Order Feed",
      hint: "Cook earliest order first",
      optimal: "queue",
      fastLabel: "O(1) FIFO Order!",
      slowLabel: "O(n) Slow! Needs Queue"
    },
    // ARRAY (Instant Index Lookup)
    {
      id: "pixel_lookup",
      title: "Pixel Grid Lookup",
      hint: "Jump to cell #42 instantly",
      optimal: "array",
      fastLabel: "O(1) Index Jump!",
      slowLabel: "O(n) Slow! Needs Array"
    },
    {
      id: "seat_chart",
      title: "Stadium Seat #108",
      hint: "Direct lookup by number",
      optimal: "array",
      fastLabel: "O(1) Direct Slot!",
      slowLabel: "O(n) Slow! Needs Array"
    },
    {
      id: "hotbar_slot",
      title: "Inventory Slot #3",
      hint: "Read fixed numbered slot",
      optimal: "array",
      fastLabel: "O(1) Fast Index!",
      slowLabel: "O(n) Slow! Needs Array"
    },
    {
      id: "monthly_temps",
      title: "Day #15 Weather",
      hint: "Fetch exact index in table",
      optimal: "array",
      fastLabel: "O(1) Contiguous!",
      slowLabel: "O(n) Slow! Needs Array"
    },
    {
      id: "audio_sample",
      title: "Audio Frame #900",
      hint: "Seek straight to sample ID",
      optimal: "array",
      fastLabel: "O(1) Random Access!",
      slowLabel: "O(n) Slow! Needs Array"
    },
    // LINKED LIST (Fast Mid-Insert / Delete)
    {
      id: "playlist_insert",
      title: "Playlist Mid-Insert",
      hint: "Add song in middle of list",
      optimal: "linkedlist",
      fastLabel: "O(1) Link Splice!",
      slowLabel: "O(n) Shift! Needs List"
    },
    {
      id: "train_car",
      title: "Insert Train Car",
      hint: "Unhook & add car mid-chain",
      optimal: "linkedlist",
      fastLabel: "O(1) Re-Link!",
      slowLabel: "O(n) Shift! Needs List"
    },
    {
      id: "slide_reorder",
      title: "Remove Mid Slide",
      hint: "Delete item without shifting",
      optimal: "linkedlist",
      fastLabel: "O(1) Clean Delete!",
      slowLabel: "O(n) Shift! Needs List"
    },
    {
      id: "photo_carousel",
      title: "Next/Prev Photo Link",
      hint: "Swap neighbors mid-album",
      optimal: "linkedlist",
      fastLabel: "O(1) Node Swap!",
      slowLabel: "O(n) Shift! Needs List"
    },
    {
      id: "recipe_step",
      title: "Add Step Mid-Recipe",
      hint: "Splice new step between two",
      optimal: "linkedlist",
      fastLabel: "O(1) Mid-Insert!",
      slowLabel: "O(n) Shift! Needs List"
    },
    // BINARY SEARCH TREE (O(log n) Sorted Search)
    {
      id: "leaderboard_search",
      title: "Leaderboard Search",
      hint: "Find rank in sorted scores",
      optimal: "bst",
      fastLabel: "O(log n) Split!",
      slowLabel: "O(n) Scan! Needs Tree"
    },
    {
      id: "dictionary_word",
      title: "Dictionary Lookup",
      hint: "Search A-Z sorted words",
      optimal: "bst",
      fastLabel: "O(log n) Sorted!",
      slowLabel: "O(n) Scan! Needs Tree"
    },
    {
      id: "price_range",
      title: "Store Price Filter",
      hint: "Find items under $25 fast",
      optimal: "bst",
      fastLabel: "O(log n) Range!",
      slowLabel: "O(n) Scan! Needs Tree"
    },
    {
      id: "contact_search",
      title: "Sorted Contact Find",
      hint: "Halve search space each hop",
      optimal: "bst",
      fastLabel: "O(log n) Tree Hop!",
      slowLabel: "O(n) Scan! Needs Tree"
    },
    {
      id: "high_score_rank",
      title: "Top-100 Score Query",
      hint: "Locate value in sorted data",
      optimal: "bst",
      fastLabel: "O(log n) Fast Tree!",
      slowLabel: "O(n) Scan! Needs Tree"
    }
  ];
  var SHIFTS = [
    {
      shiftNumber: 1,
      title: "Shift 1: Stacks & Queues",
      subtitle: "Learn LIFO vs. FIFO sorting and keep latency green!",
      targetWorkloads: 10,
      containers: ["stack", "queue"],
      toolsUnlocked: [],
      baseSpawnIntervalSec: 4,
      beltSpeedPxPerSec: 68,
      corruptedChance: 0,
      spikeAtProgress: []
    },
    {
      shiftNumber: 2,
      title: "Shift 2: Instant Arrays",
      subtitle: "Contiguous Arrays & Overclock Boost unlocked!",
      targetWorkloads: 14,
      containers: ["array", "stack", "queue"],
      toolsUnlocked: ["overclock"],
      baseSpawnIntervalSec: 3.4,
      beltSpeedPxPerSec: 78,
      corruptedChance: 0,
      spikeAtProgress: []
    },
    {
      shiftNumber: 3,
      title: "Shift 3: Linked Lists & Glitches",
      subtitle: "Mid-inserts, Corrupted Packets, and Memory Sweep!",
      targetWorkloads: 18,
      containers: ["array", "linkedlist", "stack", "queue"],
      toolsUnlocked: ["sweep", "overclock"],
      baseSpawnIntervalSec: 3.1,
      beltSpeedPxPerSec: 84,
      corruptedChance: 0.16,
      spikeAtProgress: []
    },
    {
      shiftNumber: 4,
      title: "Shift 4: Binary Search Trees",
      subtitle: "All 5 structures, Traffic Spikes, and Auto-Router Drone!",
      targetWorkloads: 22,
      containers: ["array", "linkedlist", "stack", "queue", "bst"],
      toolsUnlocked: ["sweep", "overclock", "drone"],
      baseSpawnIntervalSec: 2.8,
      beltSpeedPxPerSec: 90,
      corruptedChance: 0.16,
      spikeAtProgress: [0.55]
    },
    {
      shiftNumber: 5,
      title: "Shift 5: Master Architect Rush",
      subtitle: "Peak traffic across all 5 data structures!",
      targetWorkloads: 28,
      containers: ["array", "linkedlist", "stack", "queue", "bst"],
      toolsUnlocked: ["sweep", "overclock", "drone"],
      baseSpawnIntervalSec: 2.4,
      beltSpeedPxPerSec: 98,
      corruptedChance: 0.2,
      spikeAtProgress: [0.35, 0.72]
    }
  ];
  var ENDLESS_SHIFT = {
    shiftNumber: 0,
    title: "Endless Stress Test",
    subtitle: "Survive escalating traffic spikes with all 5 containers!",
    targetWorkloads: 0,
    containers: ["array", "linkedlist", "stack", "queue", "bst"],
    toolsUnlocked: ["sweep", "overclock", "drone"],
    baseSpawnIntervalSec: 2.6,
    beltSpeedPxPerSec: 92,
    corruptedChance: 0.18,
    spikeAtProgress: [],
    isEndless: true
  };
  var GUIDES = {
    array: {
      id: "array",
      kicker: "New Container: Contiguous Array",
      title: "Instant Index Lookup \u2014 O(1)",
      body: CONTAINERS.array.plainExplanation,
      example: CONTAINERS.array.realWorldExample
    },
    linkedlist: {
      id: "linkedlist",
      kicker: "New Container: Linked List",
      title: "Fast Mid-Insert & Delete \u2014 O(1)",
      body: CONTAINERS.linkedlist.plainExplanation,
      example: CONTAINERS.linkedlist.realWorldExample
    },
    bst: {
      id: "bst",
      kicker: "New Container: Binary Search Tree",
      title: "Logarithmic Sorted Search \u2014 O(log n)",
      body: CONTAINERS.bst.plainExplanation,
      example: CONTAINERS.bst.realWorldExample
    },
    overclock: {
      id: "overclock",
      kicker: "New Special Tool",
      title: "Overclock Boost",
      body: "Activate Overclock Boost to temporarily cool down system latency and award bonus Efficiency Points for every optimal sort!",
      example: "Use it when the conveyor starts filling up or when you want to push for an S-Rank Medal."
    },
    corrupted: {
      id: "corrupted",
      kicker: "Hazard Alert: Corrupted Packet",
      title: "Frozen Containers & Memory Sweep",
      body: "Watch out for red icy Corrupted Memory Packets! If one reaches the end of the belt, it freezes a container so it cannot accept crates.",
      example: "Tap Memory Sweep (or press 1) to clear all frozen containers and zap corrupted packets on the belt!"
    },
    spike: {
      id: "spike",
      kicker: "Traffic Spike Incoming!",
      title: "Auto-Router Drone Ready",
      body: "A sudden rush of users just hit the warehouse! Crates will arrive much faster for a few seconds.",
      example: "Activate the Auto-Router Drone (or press 3) to automatically zip incoming crates into their optimal containers!"
    }
  };
  var UPGRADES = [
    {
      id: "belts",
      title: "Turbo Sorting Belts",
      description: "Cools latency faster on optimal sorts and slows wait-time buildup.",
      maxLevel: 3,
      costs: [80, 160, 260]
    },
    {
      id: "capacitor",
      title: "Tool Capacitor",
      description: "Adds +1 starting charge to Memory Sweep, Overclock, and Auto-Drone.",
      maxLevel: 3,
      costs: [100, 190, 300]
    },
    {
      id: "drone",
      title: "Drone & Overclock AI",
      description: "Extends Auto-Router Drone and Overclock Boost duration by +3 seconds.",
      maxLevel: 2,
      costs: [120, 240]
    },
    {
      id: "endless",
      title: "Endless Stress Test",
      description: "Unlocks the infinite survival mode with escalating waves and high scores.",
      maxLevel: 1,
      costs: [200]
    }
  ];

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

  // src/audio.ts
  var TRACKS = {
    bgm: "assets/audio/bgm_warehouse.mp3",
    pickup: "assets/audio/sfx_pickup.wav",
    optimal: "assets/audio/sfx_optimal.wav",
    suboptimal: "assets/audio/sfx_suboptimal.wav",
    freeze: "assets/audio/sfx_freeze.wav",
    sweep: "assets/audio/sfx_sweep.wav",
    overclock: "assets/audio/sfx_overclock.wav",
    drone: "assets/audio/sfx_drone.wav",
    spike: "assets/audio/sfx_spike.wav",
    upgrade: "assets/audio/sfx_upgrade.wav",
    shift_complete: "assets/audio/sfx_shift_complete.wav",
    click: "assets/audio/sfx_click.wav"
  };
  var WarehouseAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "bigo_warehouse_muted",
        defaultSfxMinGapMs: 45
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
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 500 });
      }
    }
    playSfx(key, opts) {
      this.mgr.unlock();
      this.mgr.playSfx(key, opts);
    }
    playOptimal(streak) {
      const rate = Math.min(1.45, 1 + Math.min(streak, 10) * 0.045);
      this.playSfx("optimal", { volume: 0.72, rate });
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/storage.ts
  var SAVE_KEY = "bigo_warehouse_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    ep: 0,
    highestShiftCompleted: 0,
    currentShift: 1,
    upgrades: {
      belts: 0,
      capacitor: 0,
      drone: 0,
      endlessUnlocked: false
    },
    bestEndlessScore: 0,
    seenGuides: [],
    tutorialCompleted: false,
    shiftRanks: {}
  };
  function hydrateSave(raw) {
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_SAVE);
    }
    const obj = raw;
    const up = obj.upgrades && typeof obj.upgrades === "object" ? obj.upgrades : {};
    return {
      schemaVersion: 1,
      ep: typeof obj.ep === "number" && Number.isFinite(obj.ep) ? Math.max(0, Math.floor(obj.ep)) : 0,
      highestShiftCompleted: typeof obj.highestShiftCompleted === "number" && Number.isFinite(obj.highestShiftCompleted) ? Math.max(0, Math.min(5, Math.floor(obj.highestShiftCompleted))) : 0,
      currentShift: typeof obj.currentShift === "number" && Number.isFinite(obj.currentShift) ? Math.max(1, Math.min(5, Math.floor(obj.currentShift))) : 1,
      upgrades: {
        belts: typeof up.belts === "number" && Number.isFinite(up.belts) ? Math.max(0, Math.min(3, Math.floor(up.belts))) : 0,
        capacitor: typeof up.capacitor === "number" && Number.isFinite(up.capacitor) ? Math.max(0, Math.min(3, Math.floor(up.capacitor))) : 0,
        drone: typeof up.drone === "number" && Number.isFinite(up.drone) ? Math.max(0, Math.min(2, Math.floor(up.drone))) : 0,
        endlessUnlocked: Boolean(up.endlessUnlocked)
      },
      bestEndlessScore: typeof obj.bestEndlessScore === "number" && Number.isFinite(obj.bestEndlessScore) ? Math.max(0, Math.floor(obj.bestEndlessScore)) : 0,
      seenGuides: Array.isArray(obj.seenGuides) ? obj.seenGuides.filter((x) => typeof x === "string") : [],
      tutorialCompleted: Boolean(obj.tutorialCompleted),
      shiftRanks: obj.shiftRanks && typeof obj.shiftRanks === "object" ? { ...obj.shiftRanks } : {}
    };
  }
  async function loadWarehouseSave() {
    const raw = await loadState(SAVE_KEY, null);
    return hydrateSave(raw);
  }
  async function persistWarehouseSave(data) {
    await saveState(SAVE_KEY, data);
  }
  function bindAutoSave(getSnapshot) {
    return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), { intervalMs: 12e3 });
  }

  // src/scenes/WarehouseScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var WarehouseScene = class extends import_phaser.default.Scene {
    hooks;
    screenState = "title";
    paused = false;
    guideQueue = [];
    // Visual layers
    floorTile;
    beltGfx;
    beltRollersGfx;
    tetherGfx;
    tutorialArrowGfx;
    droneSprite;
    droneBeamGfx;
    // Layout geometry
    viewW = 1280;
    viewH = 720;
    isPortrait = false;
    beltLeftX = 80;
    beltRightX = 1200;
    beltY = 230;
    beltHeight = 84;
    beltScrollOffset = 0;
    // Entities
    stations = /* @__PURE__ */ new Map();
    crates = [];
    crateCounter = 0;
    selectedCrateId = null;
    draggingCrate = null;
    dragStartPos = { x: 0, y: 0 };
    dragMoved = false;
    hoveredStationId = null;
    // Shift simulation state
    currentShiftCfg = SHIFTS[0];
    latency = 12;
    latencySum = 0;
    latencySamples = 0;
    sortedCount = 0;
    optimalCount = 0;
    suboptimalCount = 0;
    streak = 0;
    shiftEpEarned = 0;
    spawnTimer = 0;
    elapsedShiftSec = 0;
    spikeActive = false;
    spikeTimer = 0;
    triggeredSpikes = /* @__PURE__ */ new Set();
    // Tools
    toolCharges = { sweep: 0, overclock: 0, drone: 0 };
    toolTimers = { sweep: 0, overclock: 0, drone: 0 };
    droneActionCooldown = 0;
    // Interactive tutorial (Shift 1)
    tutorialStep = -1;
    // -1 = inactive, 0 = undo->stack, 1 = printer->queue, 2 = done banner
    tutorialBannerTimer = 0;
    // Bound resize handler reference for clean shutdown
    boundOnResize;
    hudSyncAccum = 0;
    constructor() {
      super("WarehouseScene");
    }
    bindHooks(hooks) {
      this.hooks = hooks;
    }
    preload() {
      this.load.image("warehouse_floor", "assets/backgrounds/warehouse_floor.png");
      Object.values(CONTAINERS).forEach((c) => {
        this.load.image(c.spriteKey, c.spritePath);
      });
      this.load.image("crate_workload", "assets/sprites/crate_workload.png");
      this.load.image("crate_corrupted", "assets/sprites/crate_corrupted.png");
      this.load.image("drone_router", "assets/sprites/drone_router.png");
    }
    create() {
      this.viewW = this.scale.width || window.innerWidth || 1280;
      this.viewH = this.scale.height || window.innerHeight || 720;
      this.floorTile = this.add.tileSprite(0, 0, this.viewW, this.viewH, "warehouse_floor");
      this.floorTile.setOrigin(0, 0);
      this.floorTile.setTileScale(0.32, 0.32);
      this.floorTile.setDepth(0);
      this.beltGfx = this.add.graphics().setDepth(5);
      this.beltRollersGfx = this.add.graphics().setDepth(6);
      this.tetherGfx = this.add.graphics().setDepth(45);
      this.tutorialArrowGfx = this.add.graphics().setDepth(18);
      this.droneBeamGfx = this.add.graphics().setDepth(48);
      this.droneSprite = this.add.image(-200, -200, "drone_router").setDepth(49).setVisible(false);
      this.rebuildStations(["array", "linkedlist", "stack", "queue", "bst"]);
      this.applyLayout(this.viewW, this.viewH);
      this.input.on("pointermove", (pointer) => {
        this.handlePointerMove(pointer);
      });
      this.input.on("pointerup", (pointer) => {
        this.handlePointerUp(pointer);
      });
      this.input.keyboard?.on("keydown-ONE", () => this.triggerTool("sweep"));
      this.input.keyboard?.on("keydown-TWO", () => this.triggerTool("overclock"));
      this.input.keyboard?.on("keydown-THREE", () => this.triggerTool("drone"));
      this.boundOnResize = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.boundOnResize);
      this.events.once("shutdown", () => {
        if (this.boundOnResize) {
          this.scale.off("resize", this.boundOnResize);
        }
        this.clearAllCrates();
        this.clearStations();
      });
    }
    startShift(shiftNumber, isEndless = false) {
      this.hooks.audio.unlockAndStartBgm();
      this.clearAllCrates();
      this.guideQueue = [];
      this.paused = false;
      this.screenState = "playing";
      this.currentShiftCfg = isEndless ? ENDLESS_SHIFT : SHIFTS[Math.max(0, Math.min(SHIFTS.length - 1, shiftNumber - 1))];
      const save = this.hooks.getSave();
      const extraCap = save.upgrades.capacitor;
      this.latency = 12;
      this.latencySum = 0;
      this.latencySamples = 0;
      this.sortedCount = 0;
      this.optimalCount = 0;
      this.suboptimalCount = 0;
      this.streak = 0;
      this.shiftEpEarned = 0;
      this.elapsedShiftSec = 0;
      this.spawnTimer = 0.7;
      this.spikeActive = false;
      this.spikeTimer = 0;
      this.triggeredSpikes.clear();
      this.selectedCrateId = null;
      this.draggingCrate = null;
      this.hoveredStationId = null;
      this.toolCharges = {
        sweep: this.currentShiftCfg.toolsUnlocked.includes("sweep") ? 2 + extraCap : 0,
        overclock: this.currentShiftCfg.toolsUnlocked.includes("overclock") ? 1 + extraCap : 0,
        drone: this.currentShiftCfg.toolsUnlocked.includes("drone") ? 1 + extraCap : 0
      };
      this.toolTimers = { sweep: 0, overclock: 0, drone: 0 };
      this.droneSprite.setVisible(false);
      this.droneBeamGfx.clear();
      this.rebuildStations(this.currentShiftCfg.containers);
      this.applyLayout(this.viewW, this.viewH);
      if (this.currentShiftCfg.shiftNumber === 1 && !save.tutorialCompleted) {
        this.tutorialStep = 0;
        this.tutorialBannerTimer = 0;
        this.spawnSpecificWorkload("browser_undo");
        this.hooks.onTutorialBanner(
          "TUTORIAL 1/2",
          'Drag "Browser Undo" (or tap it, then tap) to the amber LIFO STACK! Newest action comes off first.'
        );
      } else {
        this.tutorialStep = -1;
        this.hooks.onTutorialBanner(null, null);
      }
      this.queueShiftGuides(save);
      this.emitHud();
    }
    returnToTitle() {
      this.screenState = "title";
      this.paused = false;
      this.clearAllCrates();
      this.droneSprite.setVisible(false);
      this.droneBeamGfx.clear();
      this.tetherGfx.clear();
      this.tutorialArrowGfx.clear();
      this.rebuildStations(["array", "linkedlist", "stack", "queue", "bst"]);
      this.applyLayout(this.viewW, this.viewH);
    }
    setPaused(p) {
      this.paused = p;
    }
    dismissCurrentGuide() {
      if (this.guideQueue.length > 0) {
        const next = this.guideQueue.shift();
        this.hooks.onShowGuide(next);
      } else {
        this.paused = false;
      }
    }
    queueShiftGuides(save) {
      const candidates = [];
      if (this.currentShiftCfg.containers.includes("array")) candidates.push("array");
      if (this.currentShiftCfg.toolsUnlocked.includes("overclock")) candidates.push("overclock");
      if (this.currentShiftCfg.containers.includes("linkedlist")) candidates.push("linkedlist");
      if (this.currentShiftCfg.containers.includes("bst")) candidates.push("bst");
      for (const key of candidates) {
        if (!save.seenGuides.includes(key) && GUIDES[key]) {
          save.seenGuides.push(key);
          this.guideQueue.push(GUIDES[key]);
        }
      }
      if (this.guideQueue.length > 0) {
        this.hooks.onSaveChanged();
        this.paused = true;
        const first = this.guideQueue.shift();
        this.hooks.onShowGuide(first);
      }
    }
    maybeTriggerGuide(key) {
      const save = this.hooks.getSave();
      if (!save.seenGuides.includes(key) && GUIDES[key]) {
        save.seenGuides.push(key);
        this.hooks.onSaveChanged();
        this.paused = true;
        this.hooks.onShowGuide(GUIDES[key]);
      }
    }
    triggerTool(tool) {
      if (this.screenState !== "playing" || this.paused) return false;
      if (!this.currentShiftCfg.toolsUnlocked.includes(tool)) return false;
      if (this.toolCharges[tool] <= 0 || this.toolTimers[tool] > 0) return false;
      const save = this.hooks.getSave();
      const bonusDur = save.upgrades.drone * 3;
      if (tool === "sweep") {
        this.toolCharges.sweep -= 1;
        this.hooks.audio.playSfx("sweep", { volume: 0.75 });
        let cleared = 0;
        this.stations.forEach((st) => {
          if (st.frozen) {
            st.frozen = false;
            st.freezeOverlay.setVisible(false);
            st.freezeTag.setVisible(false);
            this.spawnBurst(st.x, st.y, 3718648);
            cleared++;
          }
        });
        for (let i = this.crates.length - 1; i >= 0; i--) {
          const c = this.crates[i];
          if (c.isCorrupted) {
            this.spawnBurst(c.root.x, c.root.y, 16007006);
            this.spawnFloatingText(c.root.x, c.root.y - 30, "SWEPT!", "#38bdf8");
            this.destroyCrate(c);
            cleared++;
          }
        }
        if (cleared === 0) {
          this.latency = Math.max(0, this.latency - 6);
          this.spawnFloatingText(this.viewW * 0.5, this.beltY - 55, "MEMORY CLEANED! -6% LATENCY", "#38bdf8");
        } else {
          this.latency = Math.max(0, this.latency - 10);
          this.spawnFloatingText(this.viewW * 0.5, this.beltY - 55, `MEMORY SWEEP! ${cleared} CLEARED`, "#38bdf8");
        }
        this.emitHud();
        return true;
      }
      if (tool === "overclock") {
        this.toolCharges.overclock -= 1;
        this.toolTimers.overclock = 8 + bonusDur;
        this.latency = Math.max(0, this.latency - 12);
        this.hooks.audio.playSfx("overclock", { volume: 0.7 });
        this.spawnFloatingText(this.viewW * 0.5, this.beltY - 55, "OVERCLOCK BOOST! 2x EP & COOLING", "#facc15");
        this.emitHud();
        return true;
      }
      if (tool === "drone") {
        this.toolCharges.drone -= 1;
        this.toolTimers.drone = 9 + bonusDur;
        this.droneActionCooldown = 0.25;
        this.hooks.audio.playSfx("drone", { volume: 0.72 });
        this.droneSprite.setVisible(true);
        this.droneSprite.setPosition(this.viewW * 0.5, this.beltY - 90);
        this.spawnFloatingText(this.viewW * 0.5, this.beltY - 55, "AUTO-ROUTER DRONE DEPLOYED!", "#22d3ee");
        this.emitHud();
        return true;
      }
      return false;
    }
    update(_time, deltaMs) {
      const dt = Math.min(0.05, deltaMs / 1e3);
      this.stepSimulation(dt);
    }
    sim(seconds) {
      const steps = Math.max(1, Math.ceil(seconds / 0.016));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        this.stepSimulation(dt);
      }
    }
    stepSimulation(dt) {
      const beltSpeed = this.screenState === "playing" && !this.paused ? this.getEffectiveBeltSpeed() : 34;
      this.beltScrollOffset = (this.beltScrollOffset + beltSpeed * dt) % 44;
      this.drawBeltRollers();
      if (this.screenState !== "playing" || this.paused) {
        this.drawTutorialArrow(dt);
        return;
      }
      this.elapsedShiftSec += dt;
      this.latencySum += this.latency * dt;
      this.latencySamples += dt;
      if (this.tutorialStep === 2 && this.tutorialBannerTimer > 0) {
        this.tutorialBannerTimer -= dt;
        if (this.tutorialBannerTimer <= 0) {
          this.tutorialStep = -1;
          this.hooks.onTutorialBanner(null, null);
        }
      }
      if (this.toolTimers.overclock > 0) {
        this.toolTimers.overclock = Math.max(0, this.toolTimers.overclock - dt);
        this.latency = Math.max(0, this.latency - 2.6 * dt);
      }
      if (this.toolTimers.drone > 0) {
        this.toolTimers.drone = Math.max(0, this.toolTimers.drone - dt);
        this.updateDrone(dt);
        if (this.toolTimers.drone <= 0) {
          this.droneSprite.setVisible(false);
          this.droneBeamGfx.clear();
        }
      }
      if (this.spikeActive) {
        this.spikeTimer -= dt;
        if (this.spikeTimer <= 0) {
          this.spikeActive = false;
        }
      } else if (!this.currentShiftCfg.isEndless && this.currentShiftCfg.targetWorkloads > 0) {
        const progress = this.sortedCount / this.currentShiftCfg.targetWorkloads;
        this.currentShiftCfg.spikeAtProgress.forEach((threshold, idx) => {
          if (!this.triggeredSpikes.has(idx) && progress >= threshold) {
            this.triggeredSpikes.add(idx);
            this.startTrafficSpike();
          }
        });
      } else if (this.currentShiftCfg.isEndless) {
        const waveIdx = Math.floor(this.elapsedShiftSec / 32);
        if (waveIdx > 0 && !this.triggeredSpikes.has(waveIdx)) {
          this.triggeredSpikes.add(waveIdx);
          this.startTrafficSpike();
        }
      }
      if (this.tutorialStep !== 0 && this.tutorialStep !== 1) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0 && this.crates.length < 7) {
          this.spawnNextCrate();
          this.spawnTimer = this.getEffectiveSpawnInterval();
        }
      }
      const beltSpan = Math.max(200, this.beltRightX - this.beltLeftX);
      const save = this.hooks.getSave();
      const beltUpgradeCooling = 1 - save.upgrades.belts * 0.14;
      for (let i = this.crates.length - 1; i >= 0; i--) {
        const crate = this.crates[i];
        if (crate.flying) continue;
        crate.ageSec += dt;
        if (!crate.dragging) {
          const tutorialHold = (this.tutorialStep === 0 || this.tutorialStep === 1) && crate.beltProgress >= 0.45;
          if (!tutorialHold) {
            crate.beltProgress += beltSpeed * dt / beltSpan;
          }
          const targetX = this.beltLeftX + crate.beltProgress * beltSpan;
          crate.root.x = targetX;
          crate.root.y = this.beltY - 12 + Math.sin(crate.ageSec * 4) * 2;
        }
        this.drawCrateUrgency(crate);
        if (!crate.isCorrupted && crate.beltProgress > 0.7 && this.tutorialStep < 0) {
          this.latency = Math.min(100, this.latency + 2.4 * beltUpgradeCooling * dt);
        }
        if (crate.beltProgress >= 1 && !crate.dragging) {
          this.handleBeltOverflow(crate);
        }
      }
      const anyFrozen = this.getFrozenContainers().length > 0;
      if (anyFrozen) {
        this.latency = Math.min(100, this.latency + 1.8 * dt);
      } else if (this.crates.length === 0 && this.latency > 10) {
        this.latency = Math.max(10, this.latency - 2.5 * dt);
      }
      this.drawTether();
      this.drawTutorialArrow(dt);
      if (this.latency >= 100 && this.tutorialStep < 0) {
        this.triggerGameOver();
        return;
      }
      this.hudSyncAccum += dt;
      if (this.hudSyncAccum >= 0.08) {
        this.hudSyncAccum = 0;
        this.emitHud();
      }
    }
    getEffectiveBeltSpeed() {
      let speed = this.currentShiftCfg.beltSpeedPxPerSec;
      if (this.currentShiftCfg.isEndless) {
        speed += Math.min(60, this.sortedCount * 1.1);
      }
      if (this.spikeActive) speed *= 1.32;
      if (this.isPortrait) speed *= 0.72;
      return speed;
    }
    getEffectiveSpawnInterval() {
      let interval = this.currentShiftCfg.baseSpawnIntervalSec;
      if (this.currentShiftCfg.isEndless) {
        interval = Math.max(1.25, interval - this.sortedCount * 0.025);
      }
      if (this.spikeActive) interval *= 0.55;
      return interval;
    }
    startTrafficSpike() {
      this.spikeActive = true;
      this.spikeTimer = 10;
      this.hooks.audio.playSfx("spike", { volume: 0.6 });
      this.maybeTriggerGuide("spike");
      this.emitHud();
    }
    updateDrone(dt) {
      const hoverX = this.viewW * 0.5 + Math.sin(this.elapsedShiftSec * 2.4) * Math.min(220, this.viewW * 0.25);
      const hoverY = this.beltY - (this.isPortrait ? 78 : 88) + Math.cos(this.elapsedShiftSec * 4) * 5;
      this.droneSprite.x = import_phaser.default.Math.Linear(this.droneSprite.x, hoverX, Math.min(1, dt * 5));
      this.droneSprite.y = import_phaser.default.Math.Linear(this.droneSprite.y, hoverY, Math.min(1, dt * 5));
      this.droneBeamGfx.clear();
      this.droneActionCooldown -= dt;
      if (this.droneActionCooldown > 0) return;
      const targetCrate = this.crates.filter((c) => !c.isCorrupted && !c.dragging && !c.flying && c.workload).sort((a, b) => b.beltProgress - a.beltProgress)[0];
      if (!targetCrate || !targetCrate.workload) return;
      const destStation = this.stations.get(targetCrate.workload.optimal);
      if (!destStation || destStation.frozen) return;
      this.droneBeamGfx.lineStyle(4, 2282478, 0.85);
      this.droneBeamGfx.lineBetween(this.droneSprite.x, this.droneSprite.y + 18, targetCrate.root.x, targetCrate.root.y);
      this.droneActionCooldown = 0.72;
      this.deliverCrateToStation(targetCrate, destStation, true);
    }
    spawnNextCrate() {
      if (this.currentShiftCfg.corruptedChance > 0 && Math.random() < this.currentShiftCfg.corruptedChance && !this.crates.some((c) => c.isCorrupted)) {
        this.spawnCorruptedPacket();
        this.maybeTriggerGuide("corrupted");
        return;
      }
      const allowed = this.currentShiftCfg.containers;
      const pool = WORKLOADS.filter((w) => allowed.includes(w.optimal));
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      this.createCrateEntity(chosen, false);
    }
    spawnSpecificWorkload(workloadId) {
      const def = WORKLOADS.find((w) => w.id === workloadId) || WORKLOADS[0];
      this.createCrateEntity(def, false);
    }
    spawnCorruptedPacket() {
      this.createCrateEntity(null, true);
    }
    createCrateEntity(workload, isCorrupted) {
      const id = `crate_${++this.crateCounter}`;
      const root = this.add.container(this.beltLeftX, this.beltY - 12).setDepth(30);
      const selectRing = this.add.circle(0, 6, 42, 2282478, 0.16);
      selectRing.setStrokeStyle(3, 2282478, 0.95);
      selectRing.setVisible(false);
      const spriteScale = this.isPortrait ? 0.25 : 0.28;
      const sprite = this.add.image(0, 4, isCorrupted ? "crate_corrupted" : "crate_workload");
      sprite.setScale(spriteScale);
      const cardW = this.isPortrait ? 136 : 156;
      const cardH = 44;
      const cardBg = this.add.graphics();
      cardBg.fillStyle(isCorrupted ? 8917815 : 988970, 0.94);
      cardBg.fillRoundedRect(-cardW / 2, -68, cardW, cardH, 10);
      cardBg.lineStyle(2, isCorrupted ? 16007006 : 3718648, 0.9);
      cardBg.strokeRoundedRect(-cardW / 2, -68, cardW, cardH, 10);
      const titleText = this.add.text(0, -56, isCorrupted ? "CORRUPTED PACKET" : workload.title, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: this.isPortrait ? "12px" : "13px",
        color: isCorrupted ? "#fda4af" : "#ffffff",
        align: "center"
      }).setOrigin(0.5);
      const hintText = this.add.text(0, -37, isCorrupted ? "Freezes container!" : workload.hint, {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: this.isPortrait ? "10px" : "11px",
        color: isCorrupted ? "#fecdd3" : "#93c5fd",
        align: "center"
      }).setOrigin(0.5);
      const urgencyBar = this.add.graphics();
      root.add([selectRing, sprite, cardBg, titleText, hintText, urgencyBar]);
      const hitArea = new import_phaser.default.Geom.Rectangle(-cardW / 2, -68, cardW, 114);
      root.setInteractive(hitArea, import_phaser.default.Geom.Rectangle.Contains);
      root.input.cursor = "grab";
      const entity = {
        id,
        isCorrupted,
        workload,
        root,
        sprite,
        selectRing,
        cardBg,
        titleText,
        hintText,
        urgencyBar,
        beltProgress: 0.02,
        dragging: false,
        flying: false,
        ageSec: 0
      };
      root.on("pointerdown", (pointer) => {
        if (this.screenState !== "playing" || this.paused || entity.flying) return;
        if (entity.isCorrupted) {
          if (!this.triggerTool("sweep")) {
            this.hooks.audio.playSfx("suboptimal", { volume: 0.5 });
            this.spawnFloatingText(entity.root.x, entity.root.y - 50, "No Memory Sweep charges!", "#fb7185");
          }
          return;
        }
        this.hooks.audio.playSfx("pickup", { volume: 0.55 });
        this.selectCrate(entity.id);
        this.draggingCrate = entity;
        this.dragStartPos = { x: pointer.x, y: pointer.y };
        this.dragMoved = false;
        entity.root.setDepth(55);
      });
      this.crates.push(entity);
    }
    selectCrate(id) {
      this.selectedCrateId = id;
      this.crates.forEach((c) => {
        c.selectRing.setVisible(c.id === id);
      });
    }
    handlePointerMove(pointer) {
      if (!this.draggingCrate || this.paused) return;
      const dist = import_phaser.default.Math.Distance.Between(
        this.dragStartPos.x,
        this.dragStartPos.y,
        pointer.x,
        pointer.y
      );
      if (dist > 7) {
        this.dragMoved = true;
        this.draggingCrate.dragging = true;
      }
      if (this.draggingCrate.dragging) {
        this.draggingCrate.root.x = pointer.x;
        this.draggingCrate.root.y = pointer.y;
        this.draggingCrate.root.setScale(1.08);
        this.hoveredStationId = this.findStationAt(pointer.x, pointer.y);
        this.updateStationHoverHighlights();
      }
    }
    handlePointerUp(pointer) {
      if (!this.draggingCrate) return;
      const crate = this.draggingCrate;
      this.draggingCrate = null;
      crate.root.setScale(1);
      crate.root.setDepth(30);
      if (this.dragMoved && crate.dragging) {
        crate.dragging = false;
        const stationId = this.findStationAt(pointer.x, pointer.y);
        this.hoveredStationId = null;
        this.updateStationHoverHighlights();
        if (stationId) {
          const station = this.stations.get(stationId);
          this.deliverCrateToStation(crate, station, false);
        } else {
          const beltSpan = Math.max(200, this.beltRightX - this.beltLeftX);
          crate.root.x = this.beltLeftX + crate.beltProgress * beltSpan;
          crate.root.y = this.beltY - 12;
        }
      } else {
        crate.dragging = false;
      }
    }
    findStationAt(x, y) {
      let closest = null;
      let bestDist = Infinity;
      this.stations.forEach((st) => {
        const d = import_phaser.default.Math.Distance.Between(x, y, st.x, st.y);
        if (d <= st.hitRadius && d < bestDist) {
          bestDist = d;
          closest = st.id;
        }
      });
      return closest;
    }
    updateStationHoverHighlights() {
      this.stations.forEach((st) => {
        const hovered = st.id === this.hoveredStationId && !st.frozen;
        st.ring.setVisible(hovered);
        const targetScale = hovered ? st.baseScale * 1.09 : st.baseScale;
        st.sprite.setScale(targetScale);
      });
    }
    deliverCrateToStation(crate, station, byDrone) {
      if (station.frozen) {
        this.hooks.audio.playSfx("freeze", { volume: 0.6 });
        this.spawnFloatingText(station.x, station.y - 50, "FROZEN! Use Memory Sweep (1)", "#38bdf8");
        const beltSpan = Math.max(200, this.beltRightX - this.beltLeftX);
        crate.root.x = this.beltLeftX + crate.beltProgress * beltSpan;
        crate.root.y = this.beltY - 12;
        return;
      }
      if (!crate.workload) return;
      if (this.tutorialStep === 0 && station.id !== "stack") {
        this.hooks.audio.playSfx("suboptimal", { volume: 0.5 });
        this.spawnFloatingText(station.x, station.y - 55, "Try the amber LIFO STACK!", "#f59e0b");
        const beltSpan = Math.max(200, this.beltRightX - this.beltLeftX);
        crate.root.x = this.beltLeftX + crate.beltProgress * beltSpan;
        crate.root.y = this.beltY - 12;
        return;
      }
      if (this.tutorialStep === 1 && station.id !== "queue") {
        this.hooks.audio.playSfx("suboptimal", { volume: 0.5 });
        this.spawnFloatingText(station.x, station.y - 55, "Try the coral FIFO QUEUE!", "#f97316");
        const beltSpan = Math.max(200, this.beltRightX - this.beltLeftX);
        crate.root.x = this.beltLeftX + crate.beltProgress * beltSpan;
        crate.root.y = this.beltY - 12;
        return;
      }
      crate.flying = true;
      crate.dragging = false;
      if (this.selectedCrateId === crate.id) {
        this.selectCrate(null);
      }
      const workload = crate.workload;
      const isOptimal = workload.optimal === station.id;
      this.tweens.add({
        targets: crate.root,
        x: station.x,
        y: station.y - 10,
        scaleX: 0.25,
        scaleY: 0.25,
        alpha: 0.2,
        duration: byDrone ? 240 : 170,
        ease: "Cubic.easeIn",
        onComplete: () => {
          this.destroyCrate(crate);
          this.resolveDelivery(workload, station, isOptimal);
        }
      });
    }
    resolveDelivery(workload, station, isOptimal) {
      if (this.screenState !== "playing") return;
      const save = this.hooks.getSave();
      this.sortedCount += 1;
      this.tweens.add({
        targets: station.sprite,
        scaleX: station.baseScale * 1.14,
        scaleY: station.baseScale * 0.9,
        duration: 90,
        yoyo: true,
        ease: "Quad.easeOut"
      });
      if (isOptimal) {
        this.optimalCount += 1;
        this.streak += 1;
        const coolAmount = 7 + save.upgrades.belts * 2;
        this.latency = Math.max(0, this.latency - coolAmount);
        const mult = this.toolTimers.overclock > 0 ? 2 : 1;
        const epGain = (15 + Math.min(20, this.streak * 2)) * mult;
        this.shiftEpEarned += epGain;
        save.ep += epGain;
        this.hooks.audio.playOptimal(this.streak);
        this.spawnBurst(station.x, station.y - 10, CONTAINERS[station.id].colorNum);
        this.spawnFloatingText(
          station.x,
          station.y - 54,
          `${workload.fastLabel} +${epGain} EP`,
          "#16a34a"
        );
        navigator.vibrate?.(12);
      } else {
        this.suboptimalCount += 1;
        this.streak = 0;
        const penalty = Math.max(10, 17 - save.upgrades.belts * 2);
        this.latency = Math.min(100, this.latency + penalty);
        this.hooks.audio.playSfx("suboptimal", { volume: 0.65 });
        station.sprite.setTint(16007006).setTintMode(import_phaser.default.TintModes.FILL);
        this.time.delayedCall(150, () => {
          station.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        });
        this.spawnFloatingText(
          station.x,
          station.y - 54,
          `${workload.slowLabel}`,
          "#e11d48"
        );
        navigator.vibrate?.(25);
      }
      if (this.tutorialStep === 0 && isOptimal) {
        this.tutorialStep = 1;
        this.spawnSpecificWorkload("printer_spool");
        this.hooks.onTutorialBanner(
          "TUTORIAL 2/2",
          'Awesome! Now route "Printer Spool" to the coral FIFO QUEUE (First-In, First-Out)!'
        );
      } else if (this.tutorialStep === 1 && isOptimal) {
        this.tutorialStep = 2;
        this.tutorialBannerTimer = 4.5;
        save.tutorialCompleted = true;
        this.hooks.onSaveChanged();
        this.hooks.onTutorialBanner(
          "READY TO RUSH!",
          "Great job! Keep the Big-O Latency Meter GREEN to earn an S-Rank Medal & upgrade points!"
        );
        this.spawnTimer = 1;
      }
      this.emitHud();
      if (!this.currentShiftCfg.isEndless && this.currentShiftCfg.targetWorkloads > 0 && this.sortedCount >= this.currentShiftCfg.targetWorkloads) {
        this.completeShift();
      }
    }
    handleBeltOverflow(crate) {
      const x = crate.root.x;
      const y = crate.root.y;
      if (crate.isCorrupted) {
        this.destroyCrate(crate);
        this.freezeRandomContainer();
        return;
      }
      this.destroyCrate(crate);
      this.streak = 0;
      this.suboptimalCount += 1;
      this.latency = Math.min(100, this.latency + 14);
      this.hooks.audio.playSfx("suboptimal", { volume: 0.65 });
      this.spawnFloatingText(x - 40, y - 40, "DROPPED! +14% LATENCY", "#e11d48");
      this.emitHud();
    }
    freezeRandomContainer() {
      const candidates = Array.from(this.stations.values()).filter((s) => !s.frozen);
      if (candidates.length === 0) return;
      const target = candidates[Math.floor(Math.random() * candidates.length)];
      target.frozen = true;
      target.freezeOverlay.setVisible(true);
      target.freezeTag.setVisible(true);
      this.hooks.audio.playSfx("freeze", { volume: 0.72 });
      this.spawnBurst(target.x, target.y, 3718648);
      this.spawnFloatingText(target.x, target.y - 60, "CONTAINER FROZEN!", "#0284c7");
      this.emitHud();
    }
    completeShift() {
      this.screenState = "shop";
      this.paused = true;
      this.clearAllCrates();
      this.droneSprite.setVisible(false);
      this.droneBeamGfx.clear();
      this.tetherGfx.clear();
      this.tutorialArrowGfx.clear();
      const totalAttempts = Math.max(1, this.optimalCount + this.suboptimalCount);
      const accuracy = this.optimalCount / totalAttempts * 100;
      const avgLatency = this.latencySamples > 0 ? this.latencySum / this.latencySamples : this.latency;
      let rank = "C";
      let rankBonus = 25;
      if (avgLatency < 28 && accuracy >= 90) {
        rank = "S";
        rankBonus = 90;
      } else if (avgLatency < 45 && accuracy >= 78) {
        rank = "A";
        rankBonus = 65;
      } else if (avgLatency < 65 && accuracy >= 62) {
        rank = "B";
        rankBonus = 40;
      }
      const save = this.hooks.getSave();
      this.shiftEpEarned += rankBonus;
      save.ep += rankBonus;
      save.highestShiftCompleted = Math.max(save.highestShiftCompleted, this.currentShiftCfg.shiftNumber);
      save.currentShift = Math.min(5, this.currentShiftCfg.shiftNumber + 1);
      if (save.highestShiftCompleted >= 5) {
        save.upgrades.endlessUnlocked = true;
      }
      save.shiftRanks[String(this.currentShiftCfg.shiftNumber)] = rank;
      this.hooks.onSaveChanged();
      this.hooks.audio.playSfx("shift_complete", { volume: 0.75 });
      this.hooks.onShiftComplete({
        shiftNumber: this.currentShiftCfg.shiftNumber,
        isEndless: false,
        sortedCount: this.sortedCount,
        optimalCount: this.optimalCount,
        suboptimalCount: this.suboptimalCount,
        avgLatency,
        accuracy,
        rank,
        epEarned: this.shiftEpEarned,
        totalEp: save.ep
      });
    }
    triggerGameOver() {
      this.screenState = "gameover";
      this.paused = true;
      this.clearAllCrates();
      this.droneSprite.setVisible(false);
      this.droneBeamGfx.clear();
      this.tetherGfx.clear();
      const save = this.hooks.getSave();
      if (this.currentShiftCfg.isEndless) {
        save.bestEndlessScore = Math.max(save.bestEndlessScore, this.sortedCount);
        this.hooks.onSaveChanged();
      }
      this.hooks.audio.playSfx("freeze", { volume: 0.7 });
      this.hooks.onGameOver(Boolean(this.currentShiftCfg.isEndless), this.sortedCount, save.bestEndlessScore);
    }
    rebuildStations(containerIds) {
      this.clearStations();
      containerIds.forEach((id) => {
        const def = CONTAINERS[id];
        const root = this.add.container(0, 0).setDepth(20);
        const shadow = this.add.ellipse(0, 42, 130, 44, 988970, 0.16);
        const ring = this.add.circle(0, 8, 72, def.colorNum, 0.16);
        ring.setStrokeStyle(4, def.colorNum, 0.95);
        ring.setVisible(false);
        const sprite = this.add.image(0, 0, def.spriteKey);
        const freezeOverlay = this.add.graphics();
        freezeOverlay.fillStyle(3718648, 0.36);
        freezeOverlay.fillRoundedRect(-64, -64, 128, 122, 18);
        freezeOverlay.lineStyle(3, 14742270, 0.95);
        freezeOverlay.strokeRoundedRect(-64, -64, 128, 122, 18);
        freezeOverlay.setVisible(false);
        const freezeTag = this.add.text(0, -10, "FROZEN!\nSWEEP (1)", {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "14px",
          color: "#ffffff",
          backgroundColor: "#0284c7",
          padding: { x: 8, y: 4 },
          align: "center"
        }).setOrigin(0.5).setVisible(false);
        const badgeBg = this.add.graphics();
        const nameText = this.add.text(0, 62, def.shortName, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "14px",
          color: "#ffffff"
        }).setOrigin(0.5);
        const bigOText = this.add.text(0, 79, `${def.bigO} \xB7 ${def.tagline}`, {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "11px",
          color: "#e2e8f0"
        }).setOrigin(0.5);
        root.add([shadow, ring, sprite, freezeOverlay, freezeTag, badgeBg, nameText, bigOText]);
        const hitArea = new import_phaser.default.Geom.Circle(0, 6, 78);
        root.setInteractive(hitArea, import_phaser.default.Geom.Circle.Contains);
        root.input.cursor = "pointer";
        const station = {
          id,
          root,
          shadow,
          ring,
          sprite,
          freezeOverlay,
          freezeTag,
          badgeBg,
          nameText,
          bigOText,
          frozen: false,
          baseScale: 0.32,
          x: 0,
          y: 0,
          hitRadius: 86
        };
        root.on("pointerdown", () => {
          if (this.screenState !== "playing" || this.paused) return;
          if (station.frozen) {
            this.triggerTool("sweep");
            return;
          }
          if (this.selectedCrateId) {
            const crate = this.crates.find((c) => c.id === this.selectedCrateId && !c.flying);
            if (crate) {
              this.deliverCrateToStation(crate, station, false);
            }
          }
        });
        this.stations.set(id, station);
      });
    }
    applyLayout(width, height) {
      this.viewW = Math.max(320, width);
      this.viewH = Math.max(320, height);
      this.isPortrait = this.viewH > this.viewW * 1.05;
      if (this.floorTile) {
        this.floorTile.setSize(this.viewW, this.viewH);
      }
      const topSafe = this.isPortrait ? 132 : 94;
      const bottomSafe = this.isPortrait ? 92 : 84;
      const usableH = Math.max(220, this.viewH - topSafe - bottomSafe);
      this.beltLeftX = Math.max(20, this.viewW * 0.05);
      this.beltRightX = this.viewW - this.beltLeftX;
      this.beltHeight = this.isPortrait ? 64 : 78;
      this.beltY = topSafe + (this.isPortrait ? usableH * 0.24 : usableH * 0.28);
      this.drawBeltBase();
      this.drawBeltRollers();
      const list = Array.from(this.stations.values());
      const count = list.length;
      if (count === 0) return;
      const stationZoneTop = this.beltY + this.beltHeight * 0.5 + (this.isPortrait ? 66 : 74);
      const stationZoneBottom = this.viewH - bottomSafe - 52;
      const zoneH = Math.max(120, stationZoneBottom - stationZoneTop);
      list.forEach((st, index) => {
        const def = CONTAINERS[st.id];
        let x = this.viewW * 0.5;
        let y = stationZoneTop + zoneH * 0.5;
        let rowSlotWidth = this.viewW / Math.max(1, count);
        if (this.isPortrait && count >= 3) {
          const topRowCount = Math.ceil(count / 2);
          const isTopRow = index < topRowCount;
          const rowCount = isTopRow ? topRowCount : count - topRowCount;
          const col = isTopRow ? index : index - topRowCount;
          const marginX = 16;
          const spanX = Math.max(160, this.viewW - marginX * 2);
          rowSlotWidth = spanX / rowCount;
          x = marginX + spanX * (col + 0.5) / rowCount;
          y = stationZoneTop + (isTopRow ? zoneH * 0.22 : zoneH * 0.76);
        } else {
          const marginX = this.isPortrait ? 18 : Math.max(64, this.viewW * 0.07);
          const spanX = Math.max(220, this.viewW - marginX * 2);
          rowSlotWidth = spanX / count;
          x = marginX + spanX * (index + 0.5) / count;
          const arcOffset = count >= 4 && index % 2 === 1 ? Math.min(26, zoneH * 0.14) : 0;
          y = stationZoneTop + zoneH * 0.44 + arcOffset;
        }
        const targetVisualH = this.isPortrait ? count >= 4 ? 86 : 104 : Math.min(132, Math.max(96, zoneH * 0.55));
        const targetVisualW = this.isPortrait ? Math.min(126, rowSlotWidth - 20) : Math.min(168, rowSlotWidth - 24);
        const scale = Math.min(targetVisualH / def.bodyHeight, targetVisualW / def.bodyWidth);
        st.x = x;
        st.y = y;
        st.baseScale = scale;
        st.hitRadius = this.isPortrait ? 68 : 88;
        st.root.setPosition(x, y);
        st.sprite.setScale(scale);
        st.shadow.setPosition(0, targetVisualH * 0.42);
        st.shadow.setSize(targetVisualW * 0.84, 34);
        st.ring.setRadius(Math.max(50, targetVisualW * 0.46));
        const badgeW = Math.max(106, Math.min(166, rowSlotWidth - 12));
        const badgeY = targetVisualH * 0.46;
        st.badgeBg.clear();
        st.badgeBg.fillStyle(988970, 0.92);
        st.badgeBg.fillRoundedRect(-badgeW / 2, badgeY, badgeW, 38, 10);
        st.badgeBg.lineStyle(2, def.colorNum, 0.95);
        st.badgeBg.strokeRoundedRect(-badgeW / 2, badgeY, badgeW, 38, 10);
        st.nameText.setPosition(0, badgeY + 12);
        st.nameText.setFontSize(this.isPortrait ? "12px" : "13px");
        st.bigOText.setPosition(0, badgeY + 27);
        st.bigOText.setFontSize("10px");
        st.bigOText.setText(`${def.bigO} \xB7 ${this.isPortrait ? def.tagline.split(" ")[0] : def.tagline}`);
      });
    }
    drawBeltBase() {
      this.beltGfx.clear();
      const x = this.beltLeftX - 10;
      const y = this.beltY - this.beltHeight / 2;
      const w = this.beltRightX - this.beltLeftX + 20;
      const h = this.beltHeight;
      this.beltGfx.fillStyle(988970, 0.16);
      this.beltGfx.fillRoundedRect(x, y + 10, w, h, 18);
      this.beltGfx.fillStyle(3359061, 1);
      this.beltGfx.fillRoundedRect(x, y, w, h, 16);
      this.beltGfx.lineStyle(3, 959977, 0.85);
      this.beltGfx.strokeRoundedRect(x, y, w, h, 16);
      this.beltGfx.fillStyle(1976635, 1);
      this.beltGfx.fillRoundedRect(x + 8, y + 8, w - 16, h - 16, 10);
      this.beltGfx.fillStyle(16007006, 0.28);
      this.beltGfx.fillRoundedRect(this.beltRightX - 36, y + 8, 36, h - 16, 8);
      this.beltGfx.lineStyle(2, 16007006, 0.8);
      this.beltGfx.strokeLineShape(new import_phaser.default.Geom.Line(this.beltRightX - 36, y + 8, this.beltRightX - 36, y + h - 8));
    }
    drawBeltRollers() {
      this.beltRollersGfx.clear();
      const y = this.beltY;
      const halfH = this.beltHeight * 0.25;
      const color = this.spikeActive ? 16478597 : this.toolTimers.overclock > 0 ? 16638023 : 3718648;
      this.beltRollersGfx.lineStyle(3, color, 0.42);
      for (let x = this.beltLeftX + this.beltScrollOffset; x < this.beltRightX - 24; x += 44) {
        this.beltRollersGfx.beginPath();
        this.beltRollersGfx.moveTo(x - 10, y - halfH);
        this.beltRollersGfx.lineTo(x + 4, y);
        this.beltRollersGfx.lineTo(x - 10, y + halfH);
        this.beltRollersGfx.strokePath();
      }
    }
    drawCrateUrgency(crate) {
      crate.urgencyBar.clear();
      if (crate.isCorrupted || crate.dragging || crate.beltProgress < 0.55) return;
      const pct = import_phaser.default.Math.Clamp((crate.beltProgress - 0.55) / 0.45, 0, 1);
      const barW = 90;
      const color = pct > 0.65 ? 16007006 : 16436245;
      crate.urgencyBar.fillStyle(988970, 0.85);
      crate.urgencyBar.fillRoundedRect(-barW / 2, 34, barW, 7, 3);
      crate.urgencyBar.fillStyle(color, 1);
      crate.urgencyBar.fillRoundedRect(-barW / 2, 34, barW * pct, 7, 3);
    }
    drawTether() {
      this.tetherGfx.clear();
      if (!this.draggingCrate || !this.hoveredStationId) return;
      const st = this.stations.get(this.hoveredStationId);
      if (!st || st.frozen) return;
      this.tetherGfx.lineStyle(4, CONTAINERS[st.id].colorNum, 0.85);
      this.tetherGfx.lineBetween(this.draggingCrate.root.x, this.draggingCrate.root.y, st.x, st.y);
    }
    drawTutorialArrow(_dt) {
      this.tutorialArrowGfx.clear();
      if (this.screenState !== "playing" || this.tutorialStep !== 0 && this.tutorialStep !== 1) return;
      const targetId = this.tutorialStep === 0 ? "stack" : "queue";
      const st = this.stations.get(targetId);
      const crate = this.crates[0];
      if (!st || !crate) return;
      const pulse = 0.65 + 0.35 * Math.sin(this.time.now * 8e-3);
      this.tutorialArrowGfx.lineStyle(5, CONTAINERS[targetId].colorNum, pulse);
      this.tutorialArrowGfx.strokeCircle(st.x, st.y, st.ring.radius + 8 + pulse * 6);
      this.tutorialArrowGfx.lineStyle(3, 959977, pulse);
      this.tutorialArrowGfx.lineBetween(crate.root.x, crate.root.y + 18, st.x, st.y - 34);
    }
    spawnBurst(x, y, color) {
      for (let i = 0; i < 8; i++) {
        const angle = Math.PI * 2 * i / 8 + Math.random() * 0.3;
        const dot = this.add.circle(x, y, 5, color, 0.95).setDepth(60);
        const dist = 36 + Math.random() * 28;
        this.tweens.add({
          targets: dot,
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist,
          alpha: 0,
          scale: 0.2,
          duration: 380,
          ease: "Quad.easeOut",
          onComplete: () => dot.destroy()
        });
      }
    }
    spawnFloatingText(x, y, text, colorHex) {
      const label = this.add.text(x, y, text, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "16px",
        color: "#ffffff",
        backgroundColor: colorHex,
        padding: { x: 10, y: 4 }
      }).setOrigin(0.5).setDepth(65);
      this.tweens.add({
        targets: label,
        y: y - 44,
        alpha: 0,
        duration: 1050,
        ease: "Cubic.easeOut",
        onComplete: () => label.destroy()
      });
    }
    destroyCrate(crate) {
      const idx = this.crates.indexOf(crate);
      if (idx !== -1) this.crates.splice(idx, 1);
      if (this.selectedCrateId === crate.id) this.selectedCrateId = null;
      if (this.draggingCrate === crate) this.draggingCrate = null;
      crate.root.destroy();
    }
    clearAllCrates() {
      while (this.crates.length > 0) {
        const c = this.crates.pop();
        c.root.destroy();
      }
      this.selectedCrateId = null;
      this.draggingCrate = null;
    }
    clearStations() {
      this.stations.forEach((st) => st.root.destroy());
      this.stations.clear();
    }
    getFrozenContainers() {
      const list = [];
      this.stations.forEach((st) => {
        if (st.frozen) list.push(st.id);
      });
      return list;
    }
    emitHud() {
      if (!this.hooks) return;
      const save = this.hooks.getSave();
      this.hooks.onHudUpdate({
        shiftNumber: this.currentShiftCfg.shiftNumber,
        isEndless: Boolean(this.currentShiftCfg.isEndless),
        sortedCount: this.sortedCount,
        targetCount: this.currentShiftCfg.targetWorkloads,
        ep: save.ep,
        streak: this.streak,
        latency: this.latency,
        spikeActive: this.spikeActive,
        toolsUnlocked: this.currentShiftCfg.toolsUnlocked,
        toolCharges: { ...this.toolCharges },
        toolActiveTimers: { ...this.toolTimers },
        anyFrozen: this.getFrozenContainers().length > 0
      });
    }
    getSnapshot() {
      const save = this.hooks ? this.hooks.getSave() : { ep: 0 };
      return {
        screen: this.screenState,
        score: this.sortedCount * 100 + this.shiftEpEarned,
        lives: Math.max(0, Math.round(100 - this.latency)),
        shift: this.currentShiftCfg.shiftNumber,
        isEndless: Boolean(this.currentShiftCfg.isEndless),
        latency: Math.round(this.latency),
        ep: save.ep,
        streak: this.streak,
        sortedCount: this.sortedCount,
        targetCount: this.currentShiftCfg.targetWorkloads,
        paused: this.paused,
        frozenContainers: this.getFrozenContainers(),
        activeCrates: this.crates.length,
        tutorialStep: this.tutorialStep,
        player: {
          x: Math.round(this.viewW * 0.5),
          y: Math.round(this.beltY),
          selectedCrateId: this.selectedCrateId
        }
      };
    }
  };

  // src/ui.ts
  var WarehouseUI = class {
    callbacks;
    isTouch = false;
    // DOM elements
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    hudShiftLabel = document.getElementById("hud-shift-label");
    hudProgress = document.getElementById("hud-progress");
    hudEp = document.getElementById("hud-ep");
    hudStreak = document.getElementById("hud-streak");
    hudBigoBadge = document.getElementById("hud-bigo-badge");
    latencyFill = document.getElementById("latency-fill");
    spikeBanner = document.getElementById("spike-banner");
    tutorialBanner = document.getElementById("tutorial-banner");
    tutStepBadge = document.getElementById("tut-step-badge");
    tutStepText = document.getElementById("tut-step-text");
    btnMute = document.getElementById("btn-mute");
    btnPause = document.getElementById("btn-pause");
    btnCheatSheet = document.getElementById("btn-cheatsheet");
    toolButtons = {
      sweep: document.getElementById("tool-sweep"),
      overclock: document.getElementById("tool-overclock"),
      drone: document.getElementById("tool-drone")
    };
    toolStatusEls = {
      sweep: document.getElementById("tool-sweep-status"),
      overclock: document.getElementById("tool-overclock-status"),
      drone: document.getElementById("tool-drone-status")
    };
    overlayTitle = document.getElementById("overlay-title");
    btnStartGame = document.getElementById("btn-start-game");
    btnStartEndless = document.getElementById("btn-start-endless");
    btnTitleGuide = document.getElementById("btn-title-guide");
    overlayGuide = document.getElementById("overlay-guide");
    guideKicker = document.getElementById("guide-kicker");
    guideTitle = document.getElementById("guide-title");
    guideBody = document.getElementById("guide-body");
    guideExample = document.getElementById("guide-example");
    btnGuideOk = document.getElementById("btn-guide-ok");
    overlayCheatSheet = document.getElementById("overlay-cheatsheet");
    cheatGrid = document.getElementById("cheat-grid");
    btnCloseCheatSheet = document.getElementById("btn-close-cheatsheet");
    btnRestartShift = document.getElementById("btn-restart-shift");
    controlsHelpText = document.getElementById("controls-help-text");
    overlayShop = document.getElementById("overlay-shop");
    shopKicker = document.getElementById("shop-kicker");
    shopTitle = document.getElementById("shop-title");
    shopRankMedal = document.getElementById("shop-rank-medal");
    shopStatAcc = document.getElementById("shop-stat-acc");
    shopStatLat = document.getElementById("shop-stat-lat");
    shopStatEp = document.getElementById("shop-stat-ep");
    shopGrid = document.getElementById("shop-grid");
    btnNextShift = document.getElementById("btn-next-shift");
    btnShopEndless = document.getElementById("btn-shop-endless");
    overlayGameOver = document.getElementById("overlay-gameover");
    gameOverTitle = document.getElementById("gameover-title");
    gameOverBody = document.getElementById("gameover-body");
    btnGameOverRetry = document.getElementById("btn-gameover-retry");
    btnGameOverTitle = document.getElementById("btn-gameover-title");
    cheatOpenedFromTitle = false;
    pendingNextShift = 2;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.isTouch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.controlsHelpText.textContent = this.isTouch ? "Drag crates into containers (or tap a crate, then tap a container). Tap tools at the bottom." : "Drag crates into containers (or click a crate, then click a container). Keys 1 / 2 / 3 activate tools.";
      this.populateCheatSheet();
      this.bindEvents();
    }
    bindEvents() {
      this.btnStartGame.addEventListener("click", () => {
        this.callbacks.onButtonClickSfx();
        const shift = Number(this.btnStartGame.dataset.shift || "1");
        this.callbacks.onStartShift(shift, false);
      });
      this.btnStartEndless.addEventListener("click", () => {
        this.callbacks.onButtonClickSfx();
        this.callbacks.onStartShift(0, true);
      });
      this.btnTitleGuide.addEventListener("click", () => {
        this.callbacks.onButtonClickSfx();
        this.cheatOpenedFromTitle = true;
        this.btnRestartShift.classList.add("hidden");
        this.btnCloseCheatSheet.textContent = "Close";
        this.overlayCheatSheet.classList.remove("hidden");
      });
      this.btnCheatSheet.addEventListener("click", () => {
        this.callbacks.onButtonClickSfx();
        this.openCheatSheetInGame();
      });
      this.btnPause.addEventListener("click", () => {
        this.callbacks.onButtonClickSfx();
        this.openCheatSheetInGame();
      });
      this.btnCloseCheatSheet.addEventListener("click", () => {
        this.callbacks.onButtonClickSfx();
        this.overlayCheatSheet.classList.add("hidden");
        if (!this.cheatOpenedFromTitle) {
          this.callbacks.onPauseToggle(false);
        }
        this.cheatOpenedFromTitle = false;
      });
      this.btnRestartShift.addEventListener("click", () => {
        this.callbacks.onButtonClickSfx();
        this.overlayCheatSheet.classList.add("hidden");
        this.callbacks.onRestartShift();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.updateMuteLabel(muted);
      });
      this.btnGuideOk.addEventListener("click", () => {
        this.callbacks.onButtonClickSfx();
        this.overlayGuide.classList.add("hidden");
        this.callbacks.onGuideDismiss();
      });
      ["sweep", "overclock", "drone"].forEach((tool) => {
        this.toolButtons[tool].addEventListener("click", () => {
          this.callbacks.onTriggerTool(tool);
        });
      });
      this.btnNextShift.addEventListener("click", () => {
        this.callbacks.onButtonClickSfx();
        this.overlayShop.classList.add("hidden");
        this.callbacks.onStartShift(this.pendingNextShift, false);
      });
      this.btnShopEndless.addEventListener("click", () => {
        this.callbacks.onButtonClickSfx();
        this.overlayShop.classList.add("hidden");
        this.callbacks.onStartShift(0, true);
      });
      this.btnGameOverRetry.addEventListener("click", () => {
        this.callbacks.onButtonClickSfx();
        this.overlayGameOver.classList.add("hidden");
        this.callbacks.onRestartShift();
      });
      this.btnGameOverTitle.addEventListener("click", () => {
        this.callbacks.onButtonClickSfx();
        this.overlayGameOver.classList.add("hidden");
        this.callbacks.onReturnTitle();
      });
    }
    openCheatSheetInGame() {
      this.cheatOpenedFromTitle = false;
      this.btnRestartShift.classList.remove("hidden");
      this.btnCloseCheatSheet.textContent = "Resume";
      this.overlayCheatSheet.classList.remove("hidden");
      this.callbacks.onPauseToggle(true);
    }
    closeAllModals() {
      this.overlayGuide.classList.add("hidden");
      this.overlayCheatSheet.classList.add("hidden");
      this.overlayShop.classList.add("hidden");
      this.overlayGameOver.classList.add("hidden");
    }
    updateMuteLabel(muted) {
      this.btnMute.textContent = muted ? "MUTED" : "SFX";
    }
    showTitle(save) {
      this.closeAllModals();
      this.hudTop.classList.add("hidden");
      this.hudBottom.classList.add("hidden");
      this.tutorialBanner.classList.add("hidden");
      this.spikeBanner.classList.add("hidden");
      const nextShift = Math.min(5, Math.max(1, save.currentShift));
      this.btnStartGame.dataset.shift = String(nextShift);
      this.btnStartGame.textContent = save.highestShiftCompleted > 0 ? `Play Shift ${nextShift}` : "Start Shift 1";
      if (save.upgrades.endlessUnlocked || save.highestShiftCompleted >= 5) {
        this.btnStartEndless.classList.remove("hidden");
      } else {
        this.btnStartEndless.classList.add("hidden");
      }
      this.overlayTitle.classList.remove("hidden");
    }
    showPlaying() {
      this.overlayTitle.classList.add("hidden");
      this.overlayShop.classList.add("hidden");
      this.overlayGameOver.classList.add("hidden");
      this.hudTop.classList.remove("hidden");
      this.hudBottom.classList.remove("hidden");
    }
    showTutorialBanner(badge, text) {
      if (!badge || !text) {
        this.tutorialBanner.classList.add("hidden");
        return;
      }
      this.tutStepBadge.textContent = badge;
      this.tutStepText.textContent = text;
      this.tutorialBanner.classList.remove("hidden");
    }
    showGuideModal(guide) {
      this.guideKicker.textContent = guide.kicker;
      this.guideTitle.textContent = guide.title;
      this.guideBody.textContent = guide.body;
      this.guideExample.textContent = guide.example;
      this.overlayGuide.classList.remove("hidden");
    }
    updateHud(data) {
      this.hudShiftLabel.textContent = data.isEndless ? "ENDLESS" : `SHIFT ${data.shiftNumber}`;
      this.hudProgress.textContent = data.isEndless ? `${data.sortedCount} Sorted` : `${data.sortedCount} / ${data.targetCount}`;
      this.hudEp.textContent = String(data.ep);
      this.hudStreak.textContent = `${data.streak}x`;
      const lat = Math.max(0, Math.min(100, Math.round(data.latency)));
      this.latencyFill.style.width = `${Math.max(4, lat)}%`;
      if (lat < 40) {
        this.latencyFill.style.background = "linear-gradient(90deg, #16a34a, #4ade80)";
        this.hudBigoBadge.style.background = "#16a34a";
        this.hudBigoBadge.textContent = `O(1) GREEN \xB7 ${lat}%`;
      } else if (lat < 70) {
        this.latencyFill.style.background = "linear-gradient(90deg, #eab308, #facc15)";
        this.hudBigoBadge.style.background = "#ca8a04";
        this.hudBigoBadge.textContent = `O(log n) WARN \xB7 ${lat}%`;
      } else {
        this.latencyFill.style.background = "linear-gradient(90deg, #f97316, #f43f5e)";
        this.hudBigoBadge.style.background = "#e11d48";
        this.hudBigoBadge.textContent = `O(n\xB2) HIGH \xB7 ${lat}%`;
      }
      if (data.spikeActive) {
        this.spikeBanner.classList.remove("hidden");
      } else {
        this.spikeBanner.classList.add("hidden");
      }
      let anyToolVisible = false;
      ["sweep", "overclock", "drone"].forEach((tool) => {
        const btn = this.toolButtons[tool];
        const status = this.toolStatusEls[tool];
        const unlocked = data.toolsUnlocked.includes(tool);
        if (!unlocked) {
          btn.classList.add("hidden");
          return;
        }
        anyToolVisible = true;
        btn.classList.remove("hidden");
        const charges = data.toolCharges[tool];
        const timer = data.toolActiveTimers[tool];
        btn.classList.toggle("active-boost", timer > 0);
        btn.classList.toggle("urgent-glow", tool === "sweep" && data.anyFrozen && charges > 0);
        if (timer > 0) {
          status.textContent = `Active ${Math.ceil(timer)}s`;
          btn.disabled = true;
        } else {
          status.textContent = charges > 0 ? `Charges: ${charges}` : "Empty";
          btn.disabled = charges <= 0;
        }
      });
      this.hudBottom.classList.toggle("hidden", !anyToolVisible);
    }
    showShiftComplete(result, save) {
      this.tutorialBanner.classList.add("hidden");
      this.spikeBanner.classList.add("hidden");
      this.shopKicker.textContent = `Shift ${result.shiftNumber} Complete! +${result.epEarned} EP`;
      this.shopTitle.textContent = result.shiftNumber >= SHIFTS.length ? "Master Architect Review & Upgrades" : `Shift ${result.shiftNumber} Rank Review & Shop`;
      this.shopRankMedal.textContent = result.rank;
      this.shopRankMedal.className = `rank-medal rank-${result.rank}`;
      this.shopStatAcc.textContent = `${Math.round(result.accuracy)}%`;
      this.shopStatLat.textContent = `${Math.round(result.avgLatency)}%`;
      this.shopStatEp.textContent = `${save.ep} EP`;
      this.pendingNextShift = result.shiftNumber < SHIFTS.length ? result.shiftNumber + 1 : 5;
      this.btnNextShift.textContent = result.shiftNumber < SHIFTS.length ? `Start Shift ${this.pendingNextShift}` : "Replay Shift 5";
      if (save.upgrades.endlessUnlocked || save.highestShiftCompleted >= 5) {
        this.btnShopEndless.classList.remove("hidden");
      } else {
        this.btnShopEndless.classList.add("hidden");
      }
      this.renderShopCards(save);
      this.overlayShop.classList.remove("hidden");
    }
    renderShopCards(save) {
      this.shopStatEp.textContent = `${save.ep} EP`;
      if (save.upgrades.endlessUnlocked || save.highestShiftCompleted >= 5) {
        this.btnShopEndless.classList.remove("hidden");
      }
      this.shopGrid.innerHTML = "";
      UPGRADES.forEach((u) => {
        const level = u.id === "endless" ? save.upgrades.endlessUnlocked ? 1 : 0 : save.upgrades[u.id];
        const maxed = level >= u.maxLevel;
        const cost = maxed ? 0 : u.costs[level];
        const canAfford = !maxed && save.ep >= cost;
        const card = document.createElement("div");
        card.className = "shop-card";
        card.innerHTML = `
        <div>
          <div class="shop-card-head">
            <span class="shop-card-title">${u.title}</span>
            <span class="shop-card-lvl">${maxed ? "MAXED" : `Lv ${level}/${u.maxLevel}`}</span>
          </div>
          <div class="shop-card-desc">${u.description}</div>
        </div>
      `;
        const buyBtn = document.createElement("button");
        buyBtn.className = maxed ? "btn btn-light-secondary" : "btn btn-primary";
        buyBtn.style.minHeight = "40px";
        buyBtn.style.fontSize = "14px";
        buyBtn.style.padding = "6px 12px";
        buyBtn.textContent = maxed ? "Unlocked" : `Upgrade (${cost} EP)`;
        buyBtn.disabled = !canAfford;
        buyBtn.addEventListener("click", () => {
          this.callbacks.onBuyUpgrade(u.id);
        });
        card.appendChild(buyBtn);
        this.shopGrid.appendChild(card);
      });
    }
    showGameOver(isEndless, sortedCount, bestEndless) {
      this.tutorialBanner.classList.add("hidden");
      this.spikeBanner.classList.add("hidden");
      if (isEndless) {
        this.gameOverTitle.textContent = `Stress Test Complete: ${sortedCount} Sorted!`;
        this.gameOverBody.textContent = `System latency hit 100% under peak load. Best Endless record: ${bestEndless} workloads sorted.`;
      } else {
        this.gameOverTitle.textContent = "System Latency Overload!";
        this.gameOverBody.textContent = "Latency reached 100%! Too many crates waited on the conveyor or landed in slow O(n) containers.";
      }
      this.overlayGameOver.classList.remove("hidden");
    }
    populateCheatSheet() {
      this.cheatGrid.innerHTML = "";
      CONTAINER_ORDER.forEach((id) => {
        const c = CONTAINERS[id];
        const item = document.createElement("div");
        item.className = "cheat-item";
        item.style.borderColor = c.colorHex;
        item.innerHTML = `
        <div class="cheat-head">
          <span class="cheat-name">${c.name}</span>
          <span class="cheat-bigo" style="background:${c.colorHex};">${c.bigO}</span>
        </div>
        <div class="cheat-desc">${c.plainExplanation}</div>
        <div class="cheat-ex">${c.realWorldExample}</div>
      `;
        this.cheatGrid.appendChild(item);
      });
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
      if (hwRepeat) {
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
      await document.fonts.ready;
    }
    let save = structuredClone(DEFAULT_SAVE);
    try {
      save = await loadWarehouseSave();
    } catch {
      save = structuredClone(DEFAULT_SAVE);
    }
    const audio = new WarehouseAudio();
    void audio.preload();
    const scene = new WarehouseScene();
    let lastStartedShift = save.currentShift;
    let lastStartedEndless = false;
    const ui = new WarehouseUI({
      onStartShift: (shiftNum, isEndless = false) => {
        lastStartedShift = shiftNum;
        lastStartedEndless = isEndless;
        ui.showPlaying();
        scene.startShift(shiftNum, isEndless);
      },
      onTriggerTool: (tool) => {
        scene.triggerTool(tool);
      },
      onToggleMute: () => audio.toggleMute(),
      onPauseToggle: (paused) => {
        scene.setPaused(paused);
      },
      onGuideDismiss: () => {
        scene.dismissCurrentGuide();
      },
      onBuyUpgrade: (upgradeId) => {
        const def = UPGRADES.find((u) => u.id === upgradeId);
        if (!def) return;
        const lvl = upgradeId === "endless" ? save.upgrades.endlessUnlocked ? 1 : 0 : save.upgrades[upgradeId];
        if (lvl >= def.maxLevel) return;
        const cost = def.costs[lvl];
        if (save.ep < cost) return;
        save.ep -= cost;
        if (upgradeId === "endless") {
          save.upgrades.endlessUnlocked = true;
        } else {
          save.upgrades[upgradeId] += 1;
        }
        audio.playSfx("upgrade", { volume: 0.72 });
        void persistWarehouseSave(save);
        ui.renderShopCards(save);
      },
      onRestartShift: () => {
        ui.showPlaying();
        scene.startShift(lastStartedShift, lastStartedEndless);
      },
      onReturnTitle: () => {
        scene.returnToTitle();
        ui.showTitle(save);
      },
      onButtonClickSfx: () => {
        audio.playSfx("click", { volume: 0.55 });
      }
    });
    ui.updateMuteLabel(audio.isMuted());
    scene.bindHooks({
      audio,
      getSave: () => save,
      onSaveChanged: () => {
        void persistWarehouseSave(save);
      },
      onHudUpdate: (data) => ui.updateHud(data),
      onTutorialBanner: (badge, text) => ui.showTutorialBanner(badge, text),
      onShowGuide: (guide) => ui.showGuideModal(guide),
      onShiftComplete: (result) => ui.showShiftComplete(result, save),
      onGameOver: (isEndless, sortedCount, bestEndless) => ui.showGameOver(isEndless, sortedCount, bestEndless)
    });
    bindAutoSave(() => save);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth || 1280,
      height: window.innerHeight || 720,
      backgroundColor: "#dce8f2",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        antialias: true
      },
      callbacks: {
        postBoot: (bootedGame) => {
          enableTileSpriteHardwareRepeat(bootedGame);
        }
      },
      scene: [scene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      scene.setPaused(true);
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" || e.key === "p" || e.key === "P") {
        if (scene.getSnapshot().screen === "playing") {
          ui.openCheatSheetInGame();
        }
      } else if (e.key === "m" || e.key === "M") {
        ui.updateMuteLabel(audio.toggleMute());
      }
    });
    ui.showTitle(save);
    window.game = {
      get state() {
        return scene.getSnapshot();
      },
      sim(seconds) {
        scene.sim(seconds);
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      startShift(shiftNum = 1) {
        ui.showPlaying();
        scene.startShift(shiftNum, shiftNum === 0);
      },
      triggerTool(tool) {
        return scene.triggerTool(tool);
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWZpV1hxNy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9kYXRhLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3N0b3JhZ2UudHMiLCAiLi4vc3JjL3NjZW5lcy9XYXJlaG91c2VTY2VuZS50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgVVBHUkFERVMgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgV2FyZWhvdXNlQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IGJpbmRBdXRvU2F2ZSwgREVGQVVMVF9TQVZFLCBsb2FkV2FyZWhvdXNlU2F2ZSwgcGVyc2lzdFdhcmVob3VzZVNhdmUgfSBmcm9tICcuL3N0b3JhZ2UnO1xuaW1wb3J0IHsgV2FyZWhvdXNlU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9XYXJlaG91c2VTY2VuZSc7XG5pbXBvcnQgeyBTYXZlRGF0YSwgVG9vbElkIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBXYXJlaG91c2VVSSB9IGZyb20gJy4vdWknO1xuXG5mdW5jdGlvbiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQoZ2FtZTogUGhhc2VyLkdhbWUpOiB2b2lkIHtcbiAgY29uc3Qgbm9kZXMgPSAoZ2FtZS5yZW5kZXJlciBhcyB1bmtub3duIGFzIHsgcmVuZGVyTm9kZXM/OiB7IGdldE5vZGU/OiAoazogc3RyaW5nKSA9PiB1bmtub3duIH0gfSlcbiAgICA/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJykgYXNcbiAgICB8IHsgX3JlbmRlck9wdGlvbnM6IHsgd3JhcEZyYW1lOiBib29sZWFuIH0gfVxuICAgIHwgdW5kZWZpbmVkO1xuICBjb25zdCB0ZXh0dXJlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1RleHR1cmVyVGlsZVNwcml0ZScpIGFzXG4gICAgfCB7XG4gICAgICAgIF9od1JlcGVhdFBhdGNoZWQ/OiBib29sZWFuO1xuICAgICAgICBydW46IChjdHg6IHVua25vd24sIGdvOiB7IGlzQ3JvcHBlZD86IGJvb2xlYW4gfSwgZWw6IHVua25vd24pID0+IHZvaWQ7XG4gICAgICAgIGZyYW1lPzoge1xuICAgICAgICAgIHUwOiBudW1iZXI7XG4gICAgICAgICAgdjA6IG51bWJlcjtcbiAgICAgICAgICB1MTogbnVtYmVyO1xuICAgICAgICAgIHYxOiBudW1iZXI7XG4gICAgICAgICAgc291cmNlPzogeyBnbFRleHR1cmU/OiB7IHdyYXBTOiBudW1iZXI7IHdyYXBUOiBudW1iZXIgfSB9O1xuICAgICAgICB9O1xuICAgICAgICB1dk1hdHJpeDogeyBxdWFkOiBudW1iZXJbXSB9O1xuICAgICAgfVxuICAgIHwgdW5kZWZpbmVkO1xuXG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAoY3R4OiB1bmtub3duLCBnbzogeyBpc0Nyb3BwZWQ/OiBib29sZWFuIH0sIGVsOiB1bmtub3duKSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmPy51MCA9PT0gMCAmJlxuICAgICAgZj8udjAgPT09IDEgJiZcbiAgICAgIGY/LnUxID09PSAxICYmXG4gICAgICBmPy52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gRW5zdXJlIG9mZmxpbmUgQGZvbnQtZmFjZSBmb250cyBhcmUgcmVhZHkgYmVmb3JlIGNhbnZhcyB0ZXh0IGRyYXdzXG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfVxuXG4gIGxldCBzYXZlOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICB0cnkge1xuICAgIHNhdmUgPSBhd2FpdCBsb2FkV2FyZWhvdXNlU2F2ZSgpO1xuICB9IGNhdGNoIHtcbiAgICBzYXZlID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBXYXJlaG91c2VBdWRpbygpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBjb25zdCBzY2VuZSA9IG5ldyBXYXJlaG91c2VTY2VuZSgpO1xuICBsZXQgbGFzdFN0YXJ0ZWRTaGlmdCA9IHNhdmUuY3VycmVudFNoaWZ0O1xuICBsZXQgbGFzdFN0YXJ0ZWRFbmRsZXNzID0gZmFsc2U7XG5cbiAgY29uc3QgdWkgPSBuZXcgV2FyZWhvdXNlVUkoe1xuICAgIG9uU3RhcnRTaGlmdDogKHNoaWZ0TnVtLCBpc0VuZGxlc3MgPSBmYWxzZSkgPT4ge1xuICAgICAgbGFzdFN0YXJ0ZWRTaGlmdCA9IHNoaWZ0TnVtO1xuICAgICAgbGFzdFN0YXJ0ZWRFbmRsZXNzID0gaXNFbmRsZXNzO1xuICAgICAgdWkuc2hvd1BsYXlpbmcoKTtcbiAgICAgIHNjZW5lLnN0YXJ0U2hpZnQoc2hpZnROdW0sIGlzRW5kbGVzcyk7XG4gICAgfSxcbiAgICBvblRyaWdnZXJUb29sOiAodG9vbDogVG9vbElkKSA9PiB7XG4gICAgICBzY2VuZS50cmlnZ2VyVG9vbCh0b29sKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYXVkaW8udG9nZ2xlTXV0ZSgpLFxuICAgIG9uUGF1c2VUb2dnbGU6IChwYXVzZWQpID0+IHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZChwYXVzZWQpO1xuICAgIH0sXG4gICAgb25HdWlkZURpc21pc3M6ICgpID0+IHtcbiAgICAgIHNjZW5lLmRpc21pc3NDdXJyZW50R3VpZGUoKTtcbiAgICB9LFxuICAgIG9uQnV5VXBncmFkZTogKHVwZ3JhZGVJZCkgPT4ge1xuICAgICAgY29uc3QgZGVmID0gVVBHUkFERVMuZmluZCgodSkgPT4gdS5pZCA9PT0gdXBncmFkZUlkKTtcbiAgICAgIGlmICghZGVmKSByZXR1cm47XG4gICAgICBjb25zdCBsdmwgPSB1cGdyYWRlSWQgPT09ICdlbmRsZXNzJyA/IChzYXZlLnVwZ3JhZGVzLmVuZGxlc3NVbmxvY2tlZCA/IDEgOiAwKSA6IHNhdmUudXBncmFkZXNbdXBncmFkZUlkXTtcbiAgICAgIGlmIChsdmwgPj0gZGVmLm1heExldmVsKSByZXR1cm47XG4gICAgICBjb25zdCBjb3N0ID0gZGVmLmNvc3RzW2x2bF07XG4gICAgICBpZiAoc2F2ZS5lcCA8IGNvc3QpIHJldHVybjtcblxuICAgICAgc2F2ZS5lcCAtPSBjb3N0O1xuICAgICAgaWYgKHVwZ3JhZGVJZCA9PT0gJ2VuZGxlc3MnKSB7XG4gICAgICAgIHNhdmUudXBncmFkZXMuZW5kbGVzc1VubG9ja2VkID0gdHJ1ZTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNhdmUudXBncmFkZXNbdXBncmFkZUlkXSArPSAxO1xuICAgICAgfVxuICAgICAgYXVkaW8ucGxheVNmeCgndXBncmFkZScsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgICAgdm9pZCBwZXJzaXN0V2FyZWhvdXNlU2F2ZShzYXZlKTtcbiAgICAgIHVpLnJlbmRlclNob3BDYXJkcyhzYXZlKTtcbiAgICB9LFxuICAgIG9uUmVzdGFydFNoaWZ0OiAoKSA9PiB7XG4gICAgICB1aS5zaG93UGxheWluZygpO1xuICAgICAgc2NlbmUuc3RhcnRTaGlmdChsYXN0U3RhcnRlZFNoaWZ0LCBsYXN0U3RhcnRlZEVuZGxlc3MpO1xuICAgIH0sXG4gICAgb25SZXR1cm5UaXRsZTogKCkgPT4ge1xuICAgICAgc2NlbmUucmV0dXJuVG9UaXRsZSgpO1xuICAgICAgdWkuc2hvd1RpdGxlKHNhdmUpO1xuICAgIH0sXG4gICAgb25CdXR0b25DbGlja1NmeDogKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICB9LFxuICB9KTtcblxuICB1aS51cGRhdGVNdXRlTGFiZWwoYXVkaW8uaXNNdXRlZCgpKTtcblxuICBzY2VuZS5iaW5kSG9va3Moe1xuICAgIGF1ZGlvLFxuICAgIGdldFNhdmU6ICgpID0+IHNhdmUsXG4gICAgb25TYXZlQ2hhbmdlZDogKCkgPT4ge1xuICAgICAgdm9pZCBwZXJzaXN0V2FyZWhvdXNlU2F2ZShzYXZlKTtcbiAgICB9LFxuICAgIG9uSHVkVXBkYXRlOiAoZGF0YSkgPT4gdWkudXBkYXRlSHVkKGRhdGEpLFxuICAgIG9uVHV0b3JpYWxCYW5uZXI6IChiYWRnZSwgdGV4dCkgPT4gdWkuc2hvd1R1dG9yaWFsQmFubmVyKGJhZGdlLCB0ZXh0KSxcbiAgICBvblNob3dHdWlkZTogKGd1aWRlKSA9PiB1aS5zaG93R3VpZGVNb2RhbChndWlkZSksXG4gICAgb25TaGlmdENvbXBsZXRlOiAocmVzdWx0KSA9PiB1aS5zaG93U2hpZnRDb21wbGV0ZShyZXN1bHQsIHNhdmUpLFxuICAgIG9uR2FtZU92ZXI6IChpc0VuZGxlc3MsIHNvcnRlZENvdW50LCBiZXN0RW5kbGVzcykgPT5cbiAgICAgIHVpLnNob3dHYW1lT3Zlcihpc0VuZGxlc3MsIHNvcnRlZENvdW50LCBiZXN0RW5kbGVzcyksXG4gIH0pO1xuXG4gIGJpbmRBdXRvU2F2ZSgoKSA9PiBzYXZlKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoIHx8IDEyODAsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQgfHwgNzIwLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyNkY2U4ZjInLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogKGJvb3RlZEdhbWUpID0+IHtcbiAgICAgICAgZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGJvb3RlZEdhbWUpO1xuICAgICAgfSxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICBzY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gIH0pO1xuXG4gIC8vIEtleWJvYXJkIHBhdXNlIHRvZ2dsZVxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJyB8fCBlLmtleSA9PT0gJ3AnIHx8IGUua2V5ID09PSAnUCcpIHtcbiAgICAgIGlmIChzY2VuZS5nZXRTbmFwc2hvdCgpLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHVpLm9wZW5DaGVhdFNoZWV0SW5HYW1lKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgIHVpLnVwZGF0ZU11dGVMYWJlbChhdWRpby50b2dnbGVNdXRlKCkpO1xuICAgIH1cbiAgfSk7XG5cbiAgdWkuc2hvd1RpdGxlKHNhdmUpO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIGRlYnVnL3BsYXl0ZXN0IGhhbmRsZVxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gc2NlbmUuZ2V0U25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIHNjZW5lLnNpbShzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0U2hpZnQoc2hpZnROdW0gPSAxKSB7XG4gICAgICB1aS5zaG93UGxheWluZygpO1xuICAgICAgc2NlbmUuc3RhcnRTaGlmdChzaGlmdE51bSwgc2hpZnROdW0gPT09IDApO1xuICAgIH0sXG4gICAgdHJpZ2dlclRvb2wodG9vbDogVG9vbElkKSB7XG4gICAgICByZXR1cm4gc2NlbmUudHJpZ2dlclRvb2wodG9vbCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICJpbXBvcnQgeyBDb250YWluZXJEZWYsIENvbnRhaW5lcklkLCBHdWlkZU1vZGFsQ29udGVudCwgU2hpZnRDb25maWcsIFVwZ3JhZGVEZWYsIFdvcmtsb2FkRGVmIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDT05UQUlORVJTOiBSZWNvcmQ8Q29udGFpbmVySWQsIENvbnRhaW5lckRlZj4gPSB7XG4gIHN0YWNrOiB7XG4gICAgaWQ6ICdzdGFjaycsXG4gICAgbmFtZTogJ0xJRk8gU3RhY2snLFxuICAgIHNob3J0TmFtZTogJ1NUQUNLJyxcbiAgICBiaWdPOiAnTygxKScsXG4gICAgY29sb3JIZXg6ICcjZjU5ZTBiJyxcbiAgICBjb2xvck51bTogMHhmNTllMGIsXG4gICAgdGFnbGluZTogJ0xhc3QtSW4sIEZpcnN0LU91dCcsXG4gICAgcGxhaW5FeHBsYW5hdGlvbjpcbiAgICAgICdBIFN0YWNrIHdvcmtzIGp1c3QgbGlrZSBhIHNwcmluZy1sb2FkZWQgcGlsZSBvZiBjYWZldGVyaWEgdHJheXM6IHRoZSBuZXdlc3QgaXRlbSBwbGFjZWQgb24gdG9wIGlzIGFsd2F5cyB0aGUgdmVyeSBmaXJzdCBvbmUgeW91IGdyYWIgYmFjayEnLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6ICdSZWFsLWxpZmUgdXNlczogQnJvd3NlciBVbmRvIGJ1dHRvbiwgQmFjayBoaXN0b3J5LCBhbmQgbmVzdGVkIGZ1bmN0aW9uIGNhbGxzLicsXG4gICAgc3ByaXRlS2V5OiAnY29udGFpbmVyX3N0YWNrJyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY29udGFpbmVyX3N0YWNrLnBuZycsXG4gICAgYm9keVdpZHRoOiAyMjIsXG4gICAgYm9keUhlaWdodDogMzgzLFxuICB9LFxuICBxdWV1ZToge1xuICAgIGlkOiAncXVldWUnLFxuICAgIG5hbWU6ICdGSUZPIFF1ZXVlJyxcbiAgICBzaG9ydE5hbWU6ICdRVUVVRScsXG4gICAgYmlnTzogJ08oMSknLFxuICAgIGNvbG9ySGV4OiAnI2Y5NzMxNicsXG4gICAgY29sb3JOdW06IDB4Zjk3MzE2LFxuICAgIHRhZ2xpbmU6ICdGaXJzdC1JbiwgRmlyc3QtT3V0JyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0EgUXVldWUgd29ya3MganVzdCBsaWtlIGEgZmFpciBtb3ZpZSB0aWNrZXQgbGluZTogd2hvZXZlciBhcnJpdmVzIGZpcnN0IGdldHMgc2VydmVkIGZpcnN0LCBhbmQgbmV3IGFycml2YWxzIHdhaXQgYXQgdGhlIGJhY2suJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOiAnUmVhbC1saWZlIHVzZXM6IFByaW50ZXIgc3Bvb2wsIGN1c3RvbWVyIHN1cHBvcnQgbGluZXMsIGFuZCBjaGF0IG1lc3NhZ2UgZGVsaXZlcnkuJyxcbiAgICBzcHJpdGVLZXk6ICdjb250YWluZXJfcXVldWUnLFxuICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9jb250YWluZXJfcXVldWUucG5nJyxcbiAgICBib2R5V2lkdGg6IDM4NCxcbiAgICBib2R5SGVpZ2h0OiAyOTYsXG4gIH0sXG4gIGFycmF5OiB7XG4gICAgaWQ6ICdhcnJheScsXG4gICAgbmFtZTogJ0NvbnRpZ3VvdXMgQXJyYXknLFxuICAgIHNob3J0TmFtZTogJ0FSUkFZJyxcbiAgICBiaWdPOiAnTygxKScsXG4gICAgY29sb3JIZXg6ICcjMGVhNWU5JyxcbiAgICBjb2xvck51bTogMHgwZWE1ZTksXG4gICAgdGFnbGluZTogJ0luc3RhbnQgSW5kZXggTG9va3VwJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0FuIEFycmF5IHN0b3JlcyBpdGVtcyBzaWRlLWJ5LXNpZGUgaW4gbnVtYmVyZWQgY3ViYmllcyAoMCwgMSwgMi4uLikuIEJlY2F1c2UgZXZlcnkgc2xvdCBoYXMgYW4gZXhhY3QgYWRkcmVzcywgdGhlIGNvbXB1dGVyIGNhbiBqdW1wIHN0cmFpZ2h0IHRvIHNsb3QgIzQyIGluIG9uZSBpbnN0YW50IHN0ZXAhJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOiAnUmVhbC1saWZlIHVzZXM6IFBpeGVsIGdyaWRzIG9uIGEgc2NyZWVuLCBzZWF0IGNoYXJ0cywgYW5kIGdhbWUgaW52ZW50b3J5IHNsb3RzLicsXG4gICAgc3ByaXRlS2V5OiAnY29udGFpbmVyX2FycmF5JyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY29udGFpbmVyX2FycmF5LnBuZycsXG4gICAgYm9keVdpZHRoOiAzODQsXG4gICAgYm9keUhlaWdodDogMzI5LFxuICB9LFxuICBsaW5rZWRsaXN0OiB7XG4gICAgaWQ6ICdsaW5rZWRsaXN0JyxcbiAgICBuYW1lOiAnTGlua2VkIExpc3QnLFxuICAgIHNob3J0TmFtZTogJ0xJTktFRCBMSVNUJyxcbiAgICBiaWdPOiAnTygxKScsXG4gICAgY29sb3JIZXg6ICcjMTBiOTgxJyxcbiAgICBjb2xvck51bTogMHgxMGI5ODEsXG4gICAgdGFnbGluZTogJ0Zhc3QgTWlkLUluc2VydCAvIERlbGV0ZScsXG4gICAgcGxhaW5FeHBsYW5hdGlvbjpcbiAgICAgICdBIExpbmtlZCBMaXN0IGNvbm5lY3RzIHBvZHMgd2l0aCBmbGV4aWJsZSBsaW5rc1x1MjAxNGxpa2UgdHJhaW4gY2FycyEgVG8gYWRkIG9yIHJlbW92ZSBhIGNhciBpbiB0aGUgbWlkZGxlLCB5b3UganVzdCB1bmhvb2sgdHdvIGxpbmtzIGluc3RlYWQgb2Ygc2xpZGluZyBldmVyeSBpdGVtIGRvd24uJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOiAnUmVhbC1saWZlIHVzZXM6IE11c2ljIHBsYXlsaXN0cywgcGhvdG8gc2xpZGVzaG93cywgYW5kIHRyYWluIGNhciByb3V0aW5nLicsXG4gICAgc3ByaXRlS2V5OiAnY29udGFpbmVyX2xpbmtlZGxpc3QnLFxuICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9jb250YWluZXJfbGlua2VkbGlzdC5wbmcnLFxuICAgIGJvZHlXaWR0aDogMzg0LFxuICAgIGJvZHlIZWlnaHQ6IDI4MSxcbiAgfSxcbiAgYnN0OiB7XG4gICAgaWQ6ICdic3QnLFxuICAgIG5hbWU6ICdCaW5hcnkgU2VhcmNoIFRyZWUnLFxuICAgIHNob3J0TmFtZTogJ1NFQVJDSCBUUkVFJyxcbiAgICBiaWdPOiAnTyhsb2cgbiknLFxuICAgIGNvbG9ySGV4OiAnIzhiNWNmNicsXG4gICAgY29sb3JOdW06IDB4OGI1Y2Y2LFxuICAgIHRhZ2xpbmU6ICdGYXN0IFNvcnRlZCBTZWFyY2gnLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnQSBCaW5hcnkgU2VhcmNoIFRyZWUga2VlcHMgZGF0YSBzb3J0ZWQgYnkgYnJhbmNoaW5nIGxlZnQgKHNtYWxsZXIpIGFuZCByaWdodCAobGFyZ2VyKS4gRXZlcnkgc3RlcCBjdXRzIHRoZSByZW1haW5pbmcgY2hvaWNlcyBpbiBoYWxmXHUyMDE0anVzdCBsaWtlIGd1ZXNzaW5nIGEgbnVtYmVyIGZyb20gMSB0byAxMDAhJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOiAnUmVhbC1saWZlIHVzZXM6IEluc3RhbnQgbGVhZGVyYm9hcmQgc2VhcmNoLCBwaG9uZWJvb2sgbG9va3VwLCBhbmQgcHJpY2UgZmlsdGVycy4nLFxuICAgIHNwcml0ZUtleTogJ2NvbnRhaW5lcl9ic3QnLFxuICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9jb250YWluZXJfYnN0LnBuZycsXG4gICAgYm9keVdpZHRoOiAyMTMsXG4gICAgYm9keUhlaWdodDogMjg1LFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IENPTlRBSU5FUl9PUkRFUjogQ29udGFpbmVySWRbXSA9IFsnYXJyYXknLCAnbGlua2VkbGlzdCcsICdzdGFjaycsICdxdWV1ZScsICdic3QnXTtcblxuZXhwb3J0IGNvbnN0IFdPUktMT0FEUzogV29ya2xvYWREZWZbXSA9IFtcbiAgLy8gU1RBQ0sgKExJRk8pXG4gIHtcbiAgICBpZDogJ2Jyb3dzZXJfdW5kbycsXG4gICAgdGl0bGU6ICdCcm93c2VyIFVuZG8nLFxuICAgIGhpbnQ6ICdSZXZlcnNlIGxhc3QgYWN0aW9uIGZpcnN0JyxcbiAgICBvcHRpbWFsOiAnc3RhY2snLFxuICAgIGZhc3RMYWJlbDogJ08oMSkgTElGTyBQb3AhJyxcbiAgICBzbG93TGFiZWw6ICdPKG4pIFNsb3chIE5lZWRzIFN0YWNrJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmFja19idXR0b24nLFxuICAgIHRpdGxlOiAnV2ViIEJhY2sgQnV0dG9uJyxcbiAgICBoaW50OiAnUmV0dXJuIHRvIG1vc3QgcmVjZW50IHBhZ2UnLFxuICAgIG9wdGltYWw6ICdzdGFjaycsXG4gICAgZmFzdExhYmVsOiAnTygxKSBUb3AgUGFnZSEnLFxuICAgIHNsb3dMYWJlbDogJ08obikgU2xvdyEgTmVlZHMgU3RhY2snLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYWxsX3N0YWNrJyxcbiAgICB0aXRsZTogJ0NvZGUgRnVuY3Rpb24gUmV0dXJuJyxcbiAgICBoaW50OiAnRmluaXNoIG5ld2VzdCBjYWxsIGZpcnN0JyxcbiAgICBvcHRpbWFsOiAnc3RhY2snLFxuICAgIGZhc3RMYWJlbDogJ08oMSkgQ2FsbCBTdGFjayEnLFxuICAgIHNsb3dMYWJlbDogJ08obikgU2xvdyEgTmVlZHMgU3RhY2snLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkcmF3X3VuZG8nLFxuICAgIHRpdGxlOiAnUGFpbnQgQnJ1c2ggVW5kbycsXG4gICAgaGludDogJ0VyYXNlIG5ld2VzdCBzdHJva2UgZmlyc3QnLFxuICAgIG9wdGltYWw6ICdzdGFjaycsXG4gICAgZmFzdExhYmVsOiAnTygxKSBMSUZPIFVuZG8hJyxcbiAgICBzbG93TGFiZWw6ICdPKG4pIFNsb3chIE5lZWRzIFN0YWNrJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncGxhdGVfZGlzcGVuc2VyJyxcbiAgICB0aXRsZTogJ1RyYXkgRGlzcGVuc2VyJyxcbiAgICBoaW50OiAnR3JhYiB0b3AgaXRlbSBhZGRlZCBsYXN0JyxcbiAgICBvcHRpbWFsOiAnc3RhY2snLFxuICAgIGZhc3RMYWJlbDogJ08oMSkgVG9wIEdyYWIhJyxcbiAgICBzbG93TGFiZWw6ICdPKG4pIFNsb3chIE5lZWRzIFN0YWNrJyxcbiAgfSxcblxuICAvLyBRVUVVRSAoRklGTylcbiAge1xuICAgIGlkOiAncHJpbnRlcl9zcG9vbCcsXG4gICAgdGl0bGU6ICdQcmludGVyIFNwb29sJyxcbiAgICBoaW50OiAnRmlyc3QgZG9jIHNlbnQgcHJpbnRzIGZpcnN0JyxcbiAgICBvcHRpbWFsOiAncXVldWUnLFxuICAgIGZhc3RMYWJlbDogJ08oMSkgRmFpciBGSUZPIScsXG4gICAgc2xvd0xhYmVsOiAnTyhuKSBTbG93ISBOZWVkcyBRdWV1ZScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RpY2tldF9saW5lJyxcbiAgICB0aXRsZTogJ0NvbmNlcnQgVGlja2V0IExpbmUnLFxuICAgIGhpbnQ6ICdTZXJ2ZSBvbGRlc3QgYXJyaXZhbCBmaXJzdCcsXG4gICAgb3B0aW1hbDogJ3F1ZXVlJyxcbiAgICBmYXN0TGFiZWw6ICdPKDEpIEZpcnN0LUluIE91dCEnLFxuICAgIHNsb3dMYWJlbDogJ08obikgU2xvdyEgTmVlZHMgUXVldWUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdXBwb3J0X2NoYXQnLFxuICAgIHRpdGxlOiAnSGVscCBEZXNrIFRpY2tldHMnLFxuICAgIGhpbnQ6ICdBbnN3ZXIgaW4gYXJyaXZhbCBvcmRlcicsXG4gICAgb3B0aW1hbDogJ3F1ZXVlJyxcbiAgICBmYXN0TGFiZWw6ICdPKDEpIE9yZGVybHkgUXVldWUhJyxcbiAgICBzbG93TGFiZWw6ICdPKG4pIFNsb3chIE5lZWRzIFF1ZXVlJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWF0Y2htYWtpbmcnLFxuICAgIHRpdGxlOiAnR2FtZSBNYXRjaG1ha2luZycsXG4gICAgaGludDogJ1BhaXIgd2FpdGluZyBwbGF5ZXJzIGluIG9yZGVyJyxcbiAgICBvcHRpbWFsOiAncXVldWUnLFxuICAgIGZhc3RMYWJlbDogJ08oMSkgRklGTyBNYXRjaCEnLFxuICAgIHNsb3dMYWJlbDogJ08obikgU2xvdyEgTmVlZHMgUXVldWUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmb29kX29yZGVycycsXG4gICAgdGl0bGU6ICdLaXRjaGVuIE9yZGVyIEZlZWQnLFxuICAgIGhpbnQ6ICdDb29rIGVhcmxpZXN0IG9yZGVyIGZpcnN0JyxcbiAgICBvcHRpbWFsOiAncXVldWUnLFxuICAgIGZhc3RMYWJlbDogJ08oMSkgRklGTyBPcmRlciEnLFxuICAgIHNsb3dMYWJlbDogJ08obikgU2xvdyEgTmVlZHMgUXVldWUnLFxuICB9LFxuXG4gIC8vIEFSUkFZIChJbnN0YW50IEluZGV4IExvb2t1cClcbiAge1xuICAgIGlkOiAncGl4ZWxfbG9va3VwJyxcbiAgICB0aXRsZTogJ1BpeGVsIEdyaWQgTG9va3VwJyxcbiAgICBoaW50OiAnSnVtcCB0byBjZWxsICM0MiBpbnN0YW50bHknLFxuICAgIG9wdGltYWw6ICdhcnJheScsXG4gICAgZmFzdExhYmVsOiAnTygxKSBJbmRleCBKdW1wIScsXG4gICAgc2xvd0xhYmVsOiAnTyhuKSBTbG93ISBOZWVkcyBBcnJheScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NlYXRfY2hhcnQnLFxuICAgIHRpdGxlOiAnU3RhZGl1bSBTZWF0ICMxMDgnLFxuICAgIGhpbnQ6ICdEaXJlY3QgbG9va3VwIGJ5IG51bWJlcicsXG4gICAgb3B0aW1hbDogJ2FycmF5JyxcbiAgICBmYXN0TGFiZWw6ICdPKDEpIERpcmVjdCBTbG90IScsXG4gICAgc2xvd0xhYmVsOiAnTyhuKSBTbG93ISBOZWVkcyBBcnJheScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2hvdGJhcl9zbG90JyxcbiAgICB0aXRsZTogJ0ludmVudG9yeSBTbG90ICMzJyxcbiAgICBoaW50OiAnUmVhZCBmaXhlZCBudW1iZXJlZCBzbG90JyxcbiAgICBvcHRpbWFsOiAnYXJyYXknLFxuICAgIGZhc3RMYWJlbDogJ08oMSkgRmFzdCBJbmRleCEnLFxuICAgIHNsb3dMYWJlbDogJ08obikgU2xvdyEgTmVlZHMgQXJyYXknLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtb250aGx5X3RlbXBzJyxcbiAgICB0aXRsZTogJ0RheSAjMTUgV2VhdGhlcicsXG4gICAgaGludDogJ0ZldGNoIGV4YWN0IGluZGV4IGluIHRhYmxlJyxcbiAgICBvcHRpbWFsOiAnYXJyYXknLFxuICAgIGZhc3RMYWJlbDogJ08oMSkgQ29udGlndW91cyEnLFxuICAgIHNsb3dMYWJlbDogJ08obikgU2xvdyEgTmVlZHMgQXJyYXknLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhdWRpb19zYW1wbGUnLFxuICAgIHRpdGxlOiAnQXVkaW8gRnJhbWUgIzkwMCcsXG4gICAgaGludDogJ1NlZWsgc3RyYWlnaHQgdG8gc2FtcGxlIElEJyxcbiAgICBvcHRpbWFsOiAnYXJyYXknLFxuICAgIGZhc3RMYWJlbDogJ08oMSkgUmFuZG9tIEFjY2VzcyEnLFxuICAgIHNsb3dMYWJlbDogJ08obikgU2xvdyEgTmVlZHMgQXJyYXknLFxuICB9LFxuXG4gIC8vIExJTktFRCBMSVNUIChGYXN0IE1pZC1JbnNlcnQgLyBEZWxldGUpXG4gIHtcbiAgICBpZDogJ3BsYXlsaXN0X2luc2VydCcsXG4gICAgdGl0bGU6ICdQbGF5bGlzdCBNaWQtSW5zZXJ0JyxcbiAgICBoaW50OiAnQWRkIHNvbmcgaW4gbWlkZGxlIG9mIGxpc3QnLFxuICAgIG9wdGltYWw6ICdsaW5rZWRsaXN0JyxcbiAgICBmYXN0TGFiZWw6ICdPKDEpIExpbmsgU3BsaWNlIScsXG4gICAgc2xvd0xhYmVsOiAnTyhuKSBTaGlmdCEgTmVlZHMgTGlzdCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RyYWluX2NhcicsXG4gICAgdGl0bGU6ICdJbnNlcnQgVHJhaW4gQ2FyJyxcbiAgICBoaW50OiAnVW5ob29rICYgYWRkIGNhciBtaWQtY2hhaW4nLFxuICAgIG9wdGltYWw6ICdsaW5rZWRsaXN0JyxcbiAgICBmYXN0TGFiZWw6ICdPKDEpIFJlLUxpbmshJyxcbiAgICBzbG93TGFiZWw6ICdPKG4pIFNoaWZ0ISBOZWVkcyBMaXN0JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2xpZGVfcmVvcmRlcicsXG4gICAgdGl0bGU6ICdSZW1vdmUgTWlkIFNsaWRlJyxcbiAgICBoaW50OiAnRGVsZXRlIGl0ZW0gd2l0aG91dCBzaGlmdGluZycsXG4gICAgb3B0aW1hbDogJ2xpbmtlZGxpc3QnLFxuICAgIGZhc3RMYWJlbDogJ08oMSkgQ2xlYW4gRGVsZXRlIScsXG4gICAgc2xvd0xhYmVsOiAnTyhuKSBTaGlmdCEgTmVlZHMgTGlzdCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3Bob3RvX2Nhcm91c2VsJyxcbiAgICB0aXRsZTogJ05leHQvUHJldiBQaG90byBMaW5rJyxcbiAgICBoaW50OiAnU3dhcCBuZWlnaGJvcnMgbWlkLWFsYnVtJyxcbiAgICBvcHRpbWFsOiAnbGlua2VkbGlzdCcsXG4gICAgZmFzdExhYmVsOiAnTygxKSBOb2RlIFN3YXAhJyxcbiAgICBzbG93TGFiZWw6ICdPKG4pIFNoaWZ0ISBOZWVkcyBMaXN0JyxcbiAgfSxcbiAge1xuICAgIGlkOiAncmVjaXBlX3N0ZXAnLFxuICAgIHRpdGxlOiAnQWRkIFN0ZXAgTWlkLVJlY2lwZScsXG4gICAgaGludDogJ1NwbGljZSBuZXcgc3RlcCBiZXR3ZWVuIHR3bycsXG4gICAgb3B0aW1hbDogJ2xpbmtlZGxpc3QnLFxuICAgIGZhc3RMYWJlbDogJ08oMSkgTWlkLUluc2VydCEnLFxuICAgIHNsb3dMYWJlbDogJ08obikgU2hpZnQhIE5lZWRzIExpc3QnLFxuICB9LFxuXG4gIC8vIEJJTkFSWSBTRUFSQ0ggVFJFRSAoTyhsb2cgbikgU29ydGVkIFNlYXJjaClcbiAge1xuICAgIGlkOiAnbGVhZGVyYm9hcmRfc2VhcmNoJyxcbiAgICB0aXRsZTogJ0xlYWRlcmJvYXJkIFNlYXJjaCcsXG4gICAgaGludDogJ0ZpbmQgcmFuayBpbiBzb3J0ZWQgc2NvcmVzJyxcbiAgICBvcHRpbWFsOiAnYnN0JyxcbiAgICBmYXN0TGFiZWw6ICdPKGxvZyBuKSBTcGxpdCEnLFxuICAgIHNsb3dMYWJlbDogJ08obikgU2NhbiEgTmVlZHMgVHJlZScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2RpY3Rpb25hcnlfd29yZCcsXG4gICAgdGl0bGU6ICdEaWN0aW9uYXJ5IExvb2t1cCcsXG4gICAgaGludDogJ1NlYXJjaCBBLVogc29ydGVkIHdvcmRzJyxcbiAgICBvcHRpbWFsOiAnYnN0JyxcbiAgICBmYXN0TGFiZWw6ICdPKGxvZyBuKSBTb3J0ZWQhJyxcbiAgICBzbG93TGFiZWw6ICdPKG4pIFNjYW4hIE5lZWRzIFRyZWUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwcmljZV9yYW5nZScsXG4gICAgdGl0bGU6ICdTdG9yZSBQcmljZSBGaWx0ZXInLFxuICAgIGhpbnQ6ICdGaW5kIGl0ZW1zIHVuZGVyICQyNSBmYXN0JyxcbiAgICBvcHRpbWFsOiAnYnN0JyxcbiAgICBmYXN0TGFiZWw6ICdPKGxvZyBuKSBSYW5nZSEnLFxuICAgIHNsb3dMYWJlbDogJ08obikgU2NhbiEgTmVlZHMgVHJlZScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvbnRhY3Rfc2VhcmNoJyxcbiAgICB0aXRsZTogJ1NvcnRlZCBDb250YWN0IEZpbmQnLFxuICAgIGhpbnQ6ICdIYWx2ZSBzZWFyY2ggc3BhY2UgZWFjaCBob3AnLFxuICAgIG9wdGltYWw6ICdic3QnLFxuICAgIGZhc3RMYWJlbDogJ08obG9nIG4pIFRyZWUgSG9wIScsXG4gICAgc2xvd0xhYmVsOiAnTyhuKSBTY2FuISBOZWVkcyBUcmVlJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnaGlnaF9zY29yZV9yYW5rJyxcbiAgICB0aXRsZTogJ1RvcC0xMDAgU2NvcmUgUXVlcnknLFxuICAgIGhpbnQ6ICdMb2NhdGUgdmFsdWUgaW4gc29ydGVkIGRhdGEnLFxuICAgIG9wdGltYWw6ICdic3QnLFxuICAgIGZhc3RMYWJlbDogJ08obG9nIG4pIEZhc3QgVHJlZSEnLFxuICAgIHNsb3dMYWJlbDogJ08obikgU2NhbiEgTmVlZHMgVHJlZScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgU0hJRlRTOiBTaGlmdENvbmZpZ1tdID0gW1xuICB7XG4gICAgc2hpZnROdW1iZXI6IDEsXG4gICAgdGl0bGU6ICdTaGlmdCAxOiBTdGFja3MgJiBRdWV1ZXMnLFxuICAgIHN1YnRpdGxlOiAnTGVhcm4gTElGTyB2cy4gRklGTyBzb3J0aW5nIGFuZCBrZWVwIGxhdGVuY3kgZ3JlZW4hJyxcbiAgICB0YXJnZXRXb3JrbG9hZHM6IDEwLFxuICAgIGNvbnRhaW5lcnM6IFsnc3RhY2snLCAncXVldWUnXSxcbiAgICB0b29sc1VubG9ja2VkOiBbXSxcbiAgICBiYXNlU3Bhd25JbnRlcnZhbFNlYzogNC4wLFxuICAgIGJlbHRTcGVlZFB4UGVyU2VjOiA2OCxcbiAgICBjb3JydXB0ZWRDaGFuY2U6IDAsXG4gICAgc3Bpa2VBdFByb2dyZXNzOiBbXSxcbiAgfSxcbiAge1xuICAgIHNoaWZ0TnVtYmVyOiAyLFxuICAgIHRpdGxlOiAnU2hpZnQgMjogSW5zdGFudCBBcnJheXMnLFxuICAgIHN1YnRpdGxlOiAnQ29udGlndW91cyBBcnJheXMgJiBPdmVyY2xvY2sgQm9vc3QgdW5sb2NrZWQhJyxcbiAgICB0YXJnZXRXb3JrbG9hZHM6IDE0LFxuICAgIGNvbnRhaW5lcnM6IFsnYXJyYXknLCAnc3RhY2snLCAncXVldWUnXSxcbiAgICB0b29sc1VubG9ja2VkOiBbJ292ZXJjbG9jayddLFxuICAgIGJhc2VTcGF3bkludGVydmFsU2VjOiAzLjQsXG4gICAgYmVsdFNwZWVkUHhQZXJTZWM6IDc4LFxuICAgIGNvcnJ1cHRlZENoYW5jZTogMCxcbiAgICBzcGlrZUF0UHJvZ3Jlc3M6IFtdLFxuICB9LFxuICB7XG4gICAgc2hpZnROdW1iZXI6IDMsXG4gICAgdGl0bGU6ICdTaGlmdCAzOiBMaW5rZWQgTGlzdHMgJiBHbGl0Y2hlcycsXG4gICAgc3VidGl0bGU6ICdNaWQtaW5zZXJ0cywgQ29ycnVwdGVkIFBhY2tldHMsIGFuZCBNZW1vcnkgU3dlZXAhJyxcbiAgICB0YXJnZXRXb3JrbG9hZHM6IDE4LFxuICAgIGNvbnRhaW5lcnM6IFsnYXJyYXknLCAnbGlua2VkbGlzdCcsICdzdGFjaycsICdxdWV1ZSddLFxuICAgIHRvb2xzVW5sb2NrZWQ6IFsnc3dlZXAnLCAnb3ZlcmNsb2NrJ10sXG4gICAgYmFzZVNwYXduSW50ZXJ2YWxTZWM6IDMuMSxcbiAgICBiZWx0U3BlZWRQeFBlclNlYzogODQsXG4gICAgY29ycnVwdGVkQ2hhbmNlOiAwLjE2LFxuICAgIHNwaWtlQXRQcm9ncmVzczogW10sXG4gIH0sXG4gIHtcbiAgICBzaGlmdE51bWJlcjogNCxcbiAgICB0aXRsZTogJ1NoaWZ0IDQ6IEJpbmFyeSBTZWFyY2ggVHJlZXMnLFxuICAgIHN1YnRpdGxlOiAnQWxsIDUgc3RydWN0dXJlcywgVHJhZmZpYyBTcGlrZXMsIGFuZCBBdXRvLVJvdXRlciBEcm9uZSEnLFxuICAgIHRhcmdldFdvcmtsb2FkczogMjIsXG4gICAgY29udGFpbmVyczogWydhcnJheScsICdsaW5rZWRsaXN0JywgJ3N0YWNrJywgJ3F1ZXVlJywgJ2JzdCddLFxuICAgIHRvb2xzVW5sb2NrZWQ6IFsnc3dlZXAnLCAnb3ZlcmNsb2NrJywgJ2Ryb25lJ10sXG4gICAgYmFzZVNwYXduSW50ZXJ2YWxTZWM6IDIuOCxcbiAgICBiZWx0U3BlZWRQeFBlclNlYzogOTAsXG4gICAgY29ycnVwdGVkQ2hhbmNlOiAwLjE2LFxuICAgIHNwaWtlQXRQcm9ncmVzczogWzAuNTVdLFxuICB9LFxuICB7XG4gICAgc2hpZnROdW1iZXI6IDUsXG4gICAgdGl0bGU6ICdTaGlmdCA1OiBNYXN0ZXIgQXJjaGl0ZWN0IFJ1c2gnLFxuICAgIHN1YnRpdGxlOiAnUGVhayB0cmFmZmljIGFjcm9zcyBhbGwgNSBkYXRhIHN0cnVjdHVyZXMhJyxcbiAgICB0YXJnZXRXb3JrbG9hZHM6IDI4LFxuICAgIGNvbnRhaW5lcnM6IFsnYXJyYXknLCAnbGlua2VkbGlzdCcsICdzdGFjaycsICdxdWV1ZScsICdic3QnXSxcbiAgICB0b29sc1VubG9ja2VkOiBbJ3N3ZWVwJywgJ292ZXJjbG9jaycsICdkcm9uZSddLFxuICAgIGJhc2VTcGF3bkludGVydmFsU2VjOiAyLjQsXG4gICAgYmVsdFNwZWVkUHhQZXJTZWM6IDk4LFxuICAgIGNvcnJ1cHRlZENoYW5jZTogMC4yLFxuICAgIHNwaWtlQXRQcm9ncmVzczogWzAuMzUsIDAuNzJdLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEVORExFU1NfU0hJRlQ6IFNoaWZ0Q29uZmlnID0ge1xuICBzaGlmdE51bWJlcjogMCxcbiAgdGl0bGU6ICdFbmRsZXNzIFN0cmVzcyBUZXN0JyxcbiAgc3VidGl0bGU6ICdTdXJ2aXZlIGVzY2FsYXRpbmcgdHJhZmZpYyBzcGlrZXMgd2l0aCBhbGwgNSBjb250YWluZXJzIScsXG4gIHRhcmdldFdvcmtsb2FkczogMCxcbiAgY29udGFpbmVyczogWydhcnJheScsICdsaW5rZWRsaXN0JywgJ3N0YWNrJywgJ3F1ZXVlJywgJ2JzdCddLFxuICB0b29sc1VubG9ja2VkOiBbJ3N3ZWVwJywgJ292ZXJjbG9jaycsICdkcm9uZSddLFxuICBiYXNlU3Bhd25JbnRlcnZhbFNlYzogMi42LFxuICBiZWx0U3BlZWRQeFBlclNlYzogOTIsXG4gIGNvcnJ1cHRlZENoYW5jZTogMC4xOCxcbiAgc3Bpa2VBdFByb2dyZXNzOiBbXSxcbiAgaXNFbmRsZXNzOiB0cnVlLFxufTtcblxuZXhwb3J0IGNvbnN0IEdVSURFUzogUmVjb3JkPHN0cmluZywgR3VpZGVNb2RhbENvbnRlbnQ+ID0ge1xuICBhcnJheToge1xuICAgIGlkOiAnYXJyYXknLFxuICAgIGtpY2tlcjogJ05ldyBDb250YWluZXI6IENvbnRpZ3VvdXMgQXJyYXknLFxuICAgIHRpdGxlOiAnSW5zdGFudCBJbmRleCBMb29rdXAgXHUyMDE0IE8oMSknLFxuICAgIGJvZHk6IENPTlRBSU5FUlMuYXJyYXkucGxhaW5FeHBsYW5hdGlvbixcbiAgICBleGFtcGxlOiBDT05UQUlORVJTLmFycmF5LnJlYWxXb3JsZEV4YW1wbGUsXG4gIH0sXG4gIGxpbmtlZGxpc3Q6IHtcbiAgICBpZDogJ2xpbmtlZGxpc3QnLFxuICAgIGtpY2tlcjogJ05ldyBDb250YWluZXI6IExpbmtlZCBMaXN0JyxcbiAgICB0aXRsZTogJ0Zhc3QgTWlkLUluc2VydCAmIERlbGV0ZSBcdTIwMTQgTygxKScsXG4gICAgYm9keTogQ09OVEFJTkVSUy5saW5rZWRsaXN0LnBsYWluRXhwbGFuYXRpb24sXG4gICAgZXhhbXBsZTogQ09OVEFJTkVSUy5saW5rZWRsaXN0LnJlYWxXb3JsZEV4YW1wbGUsXG4gIH0sXG4gIGJzdDoge1xuICAgIGlkOiAnYnN0JyxcbiAgICBraWNrZXI6ICdOZXcgQ29udGFpbmVyOiBCaW5hcnkgU2VhcmNoIFRyZWUnLFxuICAgIHRpdGxlOiAnTG9nYXJpdGhtaWMgU29ydGVkIFNlYXJjaCBcdTIwMTQgTyhsb2cgbiknLFxuICAgIGJvZHk6IENPTlRBSU5FUlMuYnN0LnBsYWluRXhwbGFuYXRpb24sXG4gICAgZXhhbXBsZTogQ09OVEFJTkVSUy5ic3QucmVhbFdvcmxkRXhhbXBsZSxcbiAgfSxcbiAgb3ZlcmNsb2NrOiB7XG4gICAgaWQ6ICdvdmVyY2xvY2snLFxuICAgIGtpY2tlcjogJ05ldyBTcGVjaWFsIFRvb2wnLFxuICAgIHRpdGxlOiAnT3ZlcmNsb2NrIEJvb3N0JyxcbiAgICBib2R5OiAnQWN0aXZhdGUgT3ZlcmNsb2NrIEJvb3N0IHRvIHRlbXBvcmFyaWx5IGNvb2wgZG93biBzeXN0ZW0gbGF0ZW5jeSBhbmQgYXdhcmQgYm9udXMgRWZmaWNpZW5jeSBQb2ludHMgZm9yIGV2ZXJ5IG9wdGltYWwgc29ydCEnLFxuICAgIGV4YW1wbGU6ICdVc2UgaXQgd2hlbiB0aGUgY29udmV5b3Igc3RhcnRzIGZpbGxpbmcgdXAgb3Igd2hlbiB5b3Ugd2FudCB0byBwdXNoIGZvciBhbiBTLVJhbmsgTWVkYWwuJyxcbiAgfSxcbiAgY29ycnVwdGVkOiB7XG4gICAgaWQ6ICdjb3JydXB0ZWQnLFxuICAgIGtpY2tlcjogJ0hhemFyZCBBbGVydDogQ29ycnVwdGVkIFBhY2tldCcsXG4gICAgdGl0bGU6ICdGcm96ZW4gQ29udGFpbmVycyAmIE1lbW9yeSBTd2VlcCcsXG4gICAgYm9keTogJ1dhdGNoIG91dCBmb3IgcmVkIGljeSBDb3JydXB0ZWQgTWVtb3J5IFBhY2tldHMhIElmIG9uZSByZWFjaGVzIHRoZSBlbmQgb2YgdGhlIGJlbHQsIGl0IGZyZWV6ZXMgYSBjb250YWluZXIgc28gaXQgY2Fubm90IGFjY2VwdCBjcmF0ZXMuJyxcbiAgICBleGFtcGxlOiAnVGFwIE1lbW9yeSBTd2VlcCAob3IgcHJlc3MgMSkgdG8gY2xlYXIgYWxsIGZyb3plbiBjb250YWluZXJzIGFuZCB6YXAgY29ycnVwdGVkIHBhY2tldHMgb24gdGhlIGJlbHQhJyxcbiAgfSxcbiAgc3Bpa2U6IHtcbiAgICBpZDogJ3NwaWtlJyxcbiAgICBraWNrZXI6ICdUcmFmZmljIFNwaWtlIEluY29taW5nIScsXG4gICAgdGl0bGU6ICdBdXRvLVJvdXRlciBEcm9uZSBSZWFkeScsXG4gICAgYm9keTogJ0Egc3VkZGVuIHJ1c2ggb2YgdXNlcnMganVzdCBoaXQgdGhlIHdhcmVob3VzZSEgQ3JhdGVzIHdpbGwgYXJyaXZlIG11Y2ggZmFzdGVyIGZvciBhIGZldyBzZWNvbmRzLicsXG4gICAgZXhhbXBsZTogJ0FjdGl2YXRlIHRoZSBBdXRvLVJvdXRlciBEcm9uZSAob3IgcHJlc3MgMykgdG8gYXV0b21hdGljYWxseSB6aXAgaW5jb21pbmcgY3JhdGVzIGludG8gdGhlaXIgb3B0aW1hbCBjb250YWluZXJzIScsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgVVBHUkFERVM6IFVwZ3JhZGVEZWZbXSA9IFtcbiAge1xuICAgIGlkOiAnYmVsdHMnLFxuICAgIHRpdGxlOiAnVHVyYm8gU29ydGluZyBCZWx0cycsXG4gICAgZGVzY3JpcHRpb246ICdDb29scyBsYXRlbmN5IGZhc3RlciBvbiBvcHRpbWFsIHNvcnRzIGFuZCBzbG93cyB3YWl0LXRpbWUgYnVpbGR1cC4nLFxuICAgIG1heExldmVsOiAzLFxuICAgIGNvc3RzOiBbODAsIDE2MCwgMjYwXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FwYWNpdG9yJyxcbiAgICB0aXRsZTogJ1Rvb2wgQ2FwYWNpdG9yJyxcbiAgICBkZXNjcmlwdGlvbjogJ0FkZHMgKzEgc3RhcnRpbmcgY2hhcmdlIHRvIE1lbW9yeSBTd2VlcCwgT3ZlcmNsb2NrLCBhbmQgQXV0by1Ecm9uZS4nLFxuICAgIG1heExldmVsOiAzLFxuICAgIGNvc3RzOiBbMTAwLCAxOTAsIDMwMF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Ryb25lJyxcbiAgICB0aXRsZTogJ0Ryb25lICYgT3ZlcmNsb2NrIEFJJyxcbiAgICBkZXNjcmlwdGlvbjogJ0V4dGVuZHMgQXV0by1Sb3V0ZXIgRHJvbmUgYW5kIE92ZXJjbG9jayBCb29zdCBkdXJhdGlvbiBieSArMyBzZWNvbmRzLicsXG4gICAgbWF4TGV2ZWw6IDIsXG4gICAgY29zdHM6IFsxMjAsIDI0MF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2VuZGxlc3MnLFxuICAgIHRpdGxlOiAnRW5kbGVzcyBTdHJlc3MgVGVzdCcsXG4gICAgZGVzY3JpcHRpb246ICdVbmxvY2tzIHRoZSBpbmZpbml0ZSBzdXJ2aXZhbCBtb2RlIHdpdGggZXNjYWxhdGluZyB3YXZlcyBhbmQgaGlnaCBzY29yZXMuJyxcbiAgICBtYXhMZXZlbDogMSxcbiAgICBjb3N0czogWzIwMF0sXG4gIH0sXG5dO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX3dhcmVob3VzZS5tcDMnLFxuICBwaWNrdXA6ICdhc3NldHMvYXVkaW8vc2Z4X3BpY2t1cC53YXYnLFxuICBvcHRpbWFsOiAnYXNzZXRzL2F1ZGlvL3NmeF9vcHRpbWFsLndhdicsXG4gIHN1Ym9wdGltYWw6ICdhc3NldHMvYXVkaW8vc2Z4X3N1Ym9wdGltYWwud2F2JyxcbiAgZnJlZXplOiAnYXNzZXRzL2F1ZGlvL3NmeF9mcmVlemUud2F2JyxcbiAgc3dlZXA6ICdhc3NldHMvYXVkaW8vc2Z4X3N3ZWVwLndhdicsXG4gIG92ZXJjbG9jazogJ2Fzc2V0cy9hdWRpby9zZnhfb3ZlcmNsb2NrLndhdicsXG4gIGRyb25lOiAnYXNzZXRzL2F1ZGlvL3NmeF9kcm9uZS53YXYnLFxuICBzcGlrZTogJ2Fzc2V0cy9hdWRpby9zZnhfc3Bpa2Uud2F2JyxcbiAgdXBncmFkZTogJ2Fzc2V0cy9hdWRpby9zZnhfdXBncmFkZS53YXYnLFxuICBzaGlmdF9jb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfc2hpZnRfY29tcGxldGUud2F2JyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgV2FyZWhvdXNlQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnYmlnb193YXJlaG91c2VfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tZ3IubG9hZChUUkFDS1MpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGxvYWQgZXJyb3JzIGluIGhlYWRsZXNzIGVudmlyb25tZW50c1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDUwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheVNmeChcbiAgICBrZXk6IGtleW9mIHR5cGVvZiBUUkFDS1MsXG4gICAgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfVxuICApOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KGtleSwgb3B0cyk7XG4gIH1cblxuICBwdWJsaWMgcGxheU9wdGltYWwoc3RyZWFrOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCByYXRlID0gTWF0aC5taW4oMS40NSwgMS4wICsgTWF0aC5taW4oc3RyZWFrLCAxMCkgKiAwLjA0NSk7XG4gICAgdGhpcy5wbGF5U2Z4KCdvcHRpbWFsJywgeyB2b2x1bWU6IDAuNzIsIHJhdGUgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBTQVZFX0tFWSA9ICdiaWdvX3dhcmVob3VzZV9zYXZlX3YxJztcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGVwOiAwLFxuICBoaWdoZXN0U2hpZnRDb21wbGV0ZWQ6IDAsXG4gIGN1cnJlbnRTaGlmdDogMSxcbiAgdXBncmFkZXM6IHtcbiAgICBiZWx0czogMCxcbiAgICBjYXBhY2l0b3I6IDAsXG4gICAgZHJvbmU6IDAsXG4gICAgZW5kbGVzc1VubG9ja2VkOiBmYWxzZSxcbiAgfSxcbiAgYmVzdEVuZGxlc3NTY29yZTogMCxcbiAgc2Vlbkd1aWRlczogW10sXG4gIHR1dG9yaWFsQ29tcGxldGVkOiBmYWxzZSxcbiAgc2hpZnRSYW5rczoge30sXG59O1xuXG5leHBvcnQgZnVuY3Rpb24gaHlkcmF0ZVNhdmUocmF3OiB1bmtub3duKTogU2F2ZURhdGEge1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgIHJldHVybiBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgfVxuICBjb25zdCBvYmogPSByYXcgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj47XG4gIGNvbnN0IHVwID0gKG9iai51cGdyYWRlcyAmJiB0eXBlb2Ygb2JqLnVwZ3JhZGVzID09PSAnb2JqZWN0JyA/IG9iai51cGdyYWRlcyA6IHt9KSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPjtcblxuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgZXA6IHR5cGVvZiBvYmouZXAgPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShvYmouZXApID8gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcihvYmouZXApKSA6IDAsXG4gICAgaGlnaGVzdFNoaWZ0Q29tcGxldGVkOlxuICAgICAgdHlwZW9mIG9iai5oaWdoZXN0U2hpZnRDb21wbGV0ZWQgPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShvYmouaGlnaGVzdFNoaWZ0Q29tcGxldGVkKVxuICAgICAgICA/IE1hdGgubWF4KDAsIE1hdGgubWluKDUsIE1hdGguZmxvb3Iob2JqLmhpZ2hlc3RTaGlmdENvbXBsZXRlZCkpKVxuICAgICAgICA6IDAsXG4gICAgY3VycmVudFNoaWZ0OlxuICAgICAgdHlwZW9mIG9iai5jdXJyZW50U2hpZnQgPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShvYmouY3VycmVudFNoaWZ0KVxuICAgICAgICA/IE1hdGgubWF4KDEsIE1hdGgubWluKDUsIE1hdGguZmxvb3Iob2JqLmN1cnJlbnRTaGlmdCkpKVxuICAgICAgICA6IDEsXG4gICAgdXBncmFkZXM6IHtcbiAgICAgIGJlbHRzOiB0eXBlb2YgdXAuYmVsdHMgPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZSh1cC5iZWx0cykgPyBNYXRoLm1heCgwLCBNYXRoLm1pbigzLCBNYXRoLmZsb29yKHVwLmJlbHRzKSkpIDogMCxcbiAgICAgIGNhcGFjaXRvcjpcbiAgICAgICAgdHlwZW9mIHVwLmNhcGFjaXRvciA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKHVwLmNhcGFjaXRvcilcbiAgICAgICAgICA/IE1hdGgubWF4KDAsIE1hdGgubWluKDMsIE1hdGguZmxvb3IodXAuY2FwYWNpdG9yKSkpXG4gICAgICAgICAgOiAwLFxuICAgICAgZHJvbmU6IHR5cGVvZiB1cC5kcm9uZSA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKHVwLmRyb25lKSA/IE1hdGgubWF4KDAsIE1hdGgubWluKDIsIE1hdGguZmxvb3IodXAuZHJvbmUpKSkgOiAwLFxuICAgICAgZW5kbGVzc1VubG9ja2VkOiBCb29sZWFuKHVwLmVuZGxlc3NVbmxvY2tlZCksXG4gICAgfSxcbiAgICBiZXN0RW5kbGVzc1Njb3JlOlxuICAgICAgdHlwZW9mIG9iai5iZXN0RW5kbGVzc1Njb3JlID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUob2JqLmJlc3RFbmRsZXNzU2NvcmUpXG4gICAgICAgID8gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcihvYmouYmVzdEVuZGxlc3NTY29yZSkpXG4gICAgICAgIDogMCxcbiAgICBzZWVuR3VpZGVzOiBBcnJheS5pc0FycmF5KG9iai5zZWVuR3VpZGVzKSA/IG9iai5zZWVuR3VpZGVzLmZpbHRlcigoeCk6IHggaXMgc3RyaW5nID0+IHR5cGVvZiB4ID09PSAnc3RyaW5nJykgOiBbXSxcbiAgICB0dXRvcmlhbENvbXBsZXRlZDogQm9vbGVhbihvYmoudHV0b3JpYWxDb21wbGV0ZWQpLFxuICAgIHNoaWZ0UmFua3M6XG4gICAgICBvYmouc2hpZnRSYW5rcyAmJiB0eXBlb2Ygb2JqLnNoaWZ0UmFua3MgPT09ICdvYmplY3QnXG4gICAgICAgID8geyAuLi4ob2JqLnNoaWZ0UmFua3MgYXMgUmVjb3JkPHN0cmluZywgU2F2ZURhdGFbJ3NoaWZ0UmFua3MnXVtzdHJpbmddPikgfVxuICAgICAgICA6IHt9LFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFdhcmVob3VzZVNhdmUoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8dW5rbm93bj4oU0FWRV9LRVksIG51bGwpO1xuICByZXR1cm4gaHlkcmF0ZVNhdmUocmF3KTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RXYXJlaG91c2VTYXZlKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgZGF0YSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBiaW5kQXV0b1NhdmUoZ2V0U25hcHNob3Q6ICgpID0+IFNhdmVEYXRhKTogKCkgPT4gdm9pZCB7XG4gIHJldHVybiByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IGdldFNuYXBzaG90KCkgfSksIHsgaW50ZXJ2YWxNczogMTIwMDAgfSk7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQ09OVEFJTkVSUywgRU5ETEVTU19TSElGVCwgR1VJREVTLCBTSElGVFMsIFdPUktMT0FEUyB9IGZyb20gJy4uL2RhdGEnO1xuaW1wb3J0IHsgV2FyZWhvdXNlQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQge1xuICBDb250YWluZXJJZCxcbiAgR2FtZVNuYXBzaG90LFxuICBHdWlkZU1vZGFsQ29udGVudCxcbiAgUmFua0dyYWRlLFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuU3RhdGUsXG4gIFNoaWZ0Q29uZmlnLFxuICBTaGlmdFJlc3VsdCxcbiAgVG9vbElkLFxuICBXb3JrbG9hZERlZixcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgSHVkVXBkYXRlRGF0YSB9IGZyb20gJy4uL3VpJztcblxuaW50ZXJmYWNlIENvbnRhaW5lclN0YXRpb24ge1xuICBpZDogQ29udGFpbmVySWQ7XG4gIHJvb3Q6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHNoYWRvdzogUGhhc2VyLkdhbWVPYmplY3RzLkVsbGlwc2U7XG4gIHJpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBmcmVlemVPdmVybGF5OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGZyZWV6ZVRhZzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGJhZGdlQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgbmFtZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBiaWdPVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGZyb3plbjogYm9vbGVhbjtcbiAgYmFzZVNjYWxlOiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBoaXRSYWRpdXM6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIENyYXRlRW50aXR5IHtcbiAgaWQ6IHN0cmluZztcbiAgaXNDb3JydXB0ZWQ6IGJvb2xlYW47XG4gIHdvcmtsb2FkOiBXb3JrbG9hZERlZiB8IG51bGw7XG4gIHJvb3Q6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBzZWxlY3RSaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBjYXJkQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgdGl0bGVUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgaGludFRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB1cmdlbmN5QmFyOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGJlbHRQcm9ncmVzczogbnVtYmVyOyAvLyAwLi4xIGFsb25nIGJlbHRcbiAgZHJhZ2dpbmc6IGJvb2xlYW47XG4gIGZseWluZzogYm9vbGVhbjtcbiAgYWdlU2VjOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVIb29rcyB7XG4gIGF1ZGlvOiBXYXJlaG91c2VBdWRpbztcbiAgZ2V0U2F2ZTogKCkgPT4gU2F2ZURhdGE7XG4gIG9uU2F2ZUNoYW5nZWQ6ICgpID0+IHZvaWQ7XG4gIG9uSHVkVXBkYXRlOiAoZGF0YTogSHVkVXBkYXRlRGF0YSkgPT4gdm9pZDtcbiAgb25UdXRvcmlhbEJhbm5lcjogKGJhZGdlOiBzdHJpbmcgfCBudWxsLCB0ZXh0OiBzdHJpbmcgfCBudWxsKSA9PiB2b2lkO1xuICBvblNob3dHdWlkZTogKGd1aWRlOiBHdWlkZU1vZGFsQ29udGVudCkgPT4gdm9pZDtcbiAgb25TaGlmdENvbXBsZXRlOiAocmVzdWx0OiBTaGlmdFJlc3VsdCkgPT4gdm9pZDtcbiAgb25HYW1lT3ZlcjogKGlzRW5kbGVzczogYm9vbGVhbiwgc29ydGVkQ291bnQ6IG51bWJlciwgYmVzdEVuZGxlc3M6IG51bWJlcikgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIFdhcmVob3VzZVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBob29rcyE6IFNjZW5lSG9va3M7XG4gIHByaXZhdGUgc2NyZWVuU3RhdGU6IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBndWlkZVF1ZXVlOiBHdWlkZU1vZGFsQ29udGVudFtdID0gW107XG5cbiAgLy8gVmlzdWFsIGxheWVyc1xuICBwcml2YXRlIGZsb29yVGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIGJlbHRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYmVsdFJvbGxlcnNHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdGV0aGVyR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHR1dG9yaWFsQXJyb3dHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZHJvbmVTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZHJvbmVCZWFtR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIC8vIExheW91dCBnZW9tZXRyeVxuICBwcml2YXRlIHZpZXdXID0gMTI4MDtcbiAgcHJpdmF0ZSB2aWV3SCA9IDcyMDtcbiAgcHJpdmF0ZSBpc1BvcnRyYWl0ID0gZmFsc2U7XG4gIHByaXZhdGUgYmVsdExlZnRYID0gODA7XG4gIHByaXZhdGUgYmVsdFJpZ2h0WCA9IDEyMDA7XG4gIHByaXZhdGUgYmVsdFkgPSAyMzA7XG4gIHByaXZhdGUgYmVsdEhlaWdodCA9IDg0O1xuICBwcml2YXRlIGJlbHRTY3JvbGxPZmZzZXQgPSAwO1xuXG4gIC8vIEVudGl0aWVzXG4gIHByaXZhdGUgc3RhdGlvbnM6IE1hcDxDb250YWluZXJJZCwgQ29udGFpbmVyU3RhdGlvbj4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgY3JhdGVzOiBDcmF0ZUVudGl0eVtdID0gW107XG4gIHByaXZhdGUgY3JhdGVDb3VudGVyID0gMDtcbiAgcHJpdmF0ZSBzZWxlY3RlZENyYXRlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdnaW5nQ3JhdGU6IENyYXRlRW50aXR5IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0UG9zID0geyB4OiAwLCB5OiAwIH07XG4gIHByaXZhdGUgZHJhZ01vdmVkID0gZmFsc2U7XG4gIHByaXZhdGUgaG92ZXJlZFN0YXRpb25JZDogQ29udGFpbmVySWQgfCBudWxsID0gbnVsbDtcblxuICAvLyBTaGlmdCBzaW11bGF0aW9uIHN0YXRlXG4gIHByaXZhdGUgY3VycmVudFNoaWZ0Q2ZnOiBTaGlmdENvbmZpZyA9IFNISUZUU1swXTtcbiAgcHJpdmF0ZSBsYXRlbmN5ID0gMTI7XG4gIHByaXZhdGUgbGF0ZW5jeVN1bSA9IDA7XG4gIHByaXZhdGUgbGF0ZW5jeVNhbXBsZXMgPSAwO1xuICBwcml2YXRlIHNvcnRlZENvdW50ID0gMDtcbiAgcHJpdmF0ZSBvcHRpbWFsQ291bnQgPSAwO1xuICBwcml2YXRlIHN1Ym9wdGltYWxDb3VudCA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBzaGlmdEVwRWFybmVkID0gMDtcbiAgcHJpdmF0ZSBzcGF3blRpbWVyID0gMDtcbiAgcHJpdmF0ZSBlbGFwc2VkU2hpZnRTZWMgPSAwO1xuICBwcml2YXRlIHNwaWtlQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgc3Bpa2VUaW1lciA9IDA7XG4gIHByaXZhdGUgdHJpZ2dlcmVkU3Bpa2VzOiBTZXQ8bnVtYmVyPiA9IG5ldyBTZXQoKTtcblxuICAvLyBUb29sc1xuICBwcml2YXRlIHRvb2xDaGFyZ2VzOiBSZWNvcmQ8VG9vbElkLCBudW1iZXI+ID0geyBzd2VlcDogMCwgb3ZlcmNsb2NrOiAwLCBkcm9uZTogMCB9O1xuICBwcml2YXRlIHRvb2xUaW1lcnM6IFJlY29yZDxUb29sSWQsIG51bWJlcj4gPSB7IHN3ZWVwOiAwLCBvdmVyY2xvY2s6IDAsIGRyb25lOiAwIH07XG4gIHByaXZhdGUgZHJvbmVBY3Rpb25Db29sZG93biA9IDA7XG5cbiAgLy8gSW50ZXJhY3RpdmUgdHV0b3JpYWwgKFNoaWZ0IDEpXG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gLTE7IC8vIC0xID0gaW5hY3RpdmUsIDAgPSB1bmRvLT5zdGFjaywgMSA9IHByaW50ZXItPnF1ZXVlLCAyID0gZG9uZSBiYW5uZXJcbiAgcHJpdmF0ZSB0dXRvcmlhbEJhbm5lclRpbWVyID0gMDtcblxuICAvLyBCb3VuZCByZXNpemUgaGFuZGxlciByZWZlcmVuY2UgZm9yIGNsZWFuIHNodXRkb3duXG4gIHByaXZhdGUgYm91bmRPblJlc2l6ZT86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBodWRTeW5jQWNjdW0gPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdXYXJlaG91c2VTY2VuZScpO1xuICB9XG5cbiAgcHVibGljIGJpbmRIb29rcyhob29rczogU2NlbmVIb29rcyk6IHZvaWQge1xuICAgIHRoaXMuaG9va3MgPSBob29rcztcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnd2FyZWhvdXNlX2Zsb29yJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy93YXJlaG91c2VfZmxvb3IucG5nJyk7XG4gICAgT2JqZWN0LnZhbHVlcyhDT05UQUlORVJTKS5mb3JFYWNoKChjKSA9PiB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoYy5zcHJpdGVLZXksIGMuc3ByaXRlUGF0aCk7XG4gICAgfSk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjcmF0ZV93b3JrbG9hZCcsICdhc3NldHMvc3ByaXRlcy9jcmF0ZV93b3JrbG9hZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NyYXRlX2NvcnJ1cHRlZCcsICdhc3NldHMvc3ByaXRlcy9jcmF0ZV9jb3JydXB0ZWQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkcm9uZV9yb3V0ZXInLCAnYXNzZXRzL3Nwcml0ZXMvZHJvbmVfcm91dGVyLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnZpZXdXID0gdGhpcy5zY2FsZS53aWR0aCB8fCB3aW5kb3cuaW5uZXJXaWR0aCB8fCAxMjgwO1xuICAgIHRoaXMudmlld0ggPSB0aGlzLnNjYWxlLmhlaWdodCB8fCB3aW5kb3cuaW5uZXJIZWlnaHQgfHwgNzIwO1xuXG4gICAgLy8gU2VhbWxlc3MgYnJpZ2h0IHdhcmVob3VzZSBmbG9vclxuICAgIHRoaXMuZmxvb3JUaWxlID0gdGhpcy5hZGQudGlsZVNwcml0ZSgwLCAwLCB0aGlzLnZpZXdXLCB0aGlzLnZpZXdILCAnd2FyZWhvdXNlX2Zsb29yJyk7XG4gICAgdGhpcy5mbG9vclRpbGUuc2V0T3JpZ2luKDAsIDApO1xuICAgIHRoaXMuZmxvb3JUaWxlLnNldFRpbGVTY2FsZSgwLjMyLCAwLjMyKTtcbiAgICB0aGlzLmZsb29yVGlsZS5zZXREZXB0aCgwKTtcblxuICAgIHRoaXMuYmVsdEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5iZWx0Um9sbGVyc0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG4gICAgdGhpcy50ZXRoZXJHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQ1KTtcbiAgICB0aGlzLnR1dG9yaWFsQXJyb3dHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE4KTtcbiAgICB0aGlzLmRyb25lQmVhbUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNDgpO1xuXG4gICAgdGhpcy5kcm9uZVNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKC0yMDAsIC0yMDAsICdkcm9uZV9yb3V0ZXInKS5zZXREZXB0aCg0OSkuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBCdWlsZCBpbml0aWFsIHByZXZpZXcgc3RhdGlvbnMgKGFsbCA1IHZpc2libGUgYmVoaW5kIHRpdGxlIHNjcmVlbiEpXG4gICAgdGhpcy5yZWJ1aWxkU3RhdGlvbnMoWydhcnJheScsICdsaW5rZWRsaXN0JywgJ3N0YWNrJywgJ3F1ZXVlJywgJ2JzdCddKTtcbiAgICB0aGlzLmFwcGx5TGF5b3V0KHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuXG4gICAgLy8gR2xvYmFsIHBvaW50ZXIgaGFuZGxlcnMgZm9yIGRyYWcgJiBjbGljay10by1wbGFjZVxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZVBvaW50ZXJNb3ZlKHBvaW50ZXIpO1xuICAgIH0pO1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVQb2ludGVyVXAocG9pbnRlcik7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1PTkUnLCAoKSA9PiB0aGlzLnRyaWdnZXJUb29sKCdzd2VlcCcpKTtcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1UV08nLCAoKSA9PiB0aGlzLnRyaWdnZXJUb29sKCdvdmVyY2xvY2snKSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tVEhSRUUnLCAoKSA9PiB0aGlzLnRyaWdnZXJUb29sKCdkcm9uZScpKTtcblxuICAgIHRoaXMuYm91bmRPblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5hcHBseUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuYm91bmRPblJlc2l6ZSk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmJvdW5kT25SZXNpemUpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuYm91bmRPblJlc2l6ZSk7XG4gICAgICB9XG4gICAgICB0aGlzLmNsZWFyQWxsQ3JhdGVzKCk7XG4gICAgICB0aGlzLmNsZWFyU3RhdGlvbnMoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFNoaWZ0KHNoaWZ0TnVtYmVyOiBudW1iZXIsIGlzRW5kbGVzcyA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5ob29rcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuY2xlYXJBbGxDcmF0ZXMoKTtcbiAgICB0aGlzLmd1aWRlUXVldWUgPSBbXTtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAncGxheWluZyc7XG5cbiAgICB0aGlzLmN1cnJlbnRTaGlmdENmZyA9IGlzRW5kbGVzc1xuICAgICAgPyBFTkRMRVNTX1NISUZUXG4gICAgICA6IFNISUZUU1tNYXRoLm1heCgwLCBNYXRoLm1pbihTSElGVFMubGVuZ3RoIC0gMSwgc2hpZnROdW1iZXIgLSAxKSldO1xuXG4gICAgY29uc3Qgc2F2ZSA9IHRoaXMuaG9va3MuZ2V0U2F2ZSgpO1xuICAgIGNvbnN0IGV4dHJhQ2FwID0gc2F2ZS51cGdyYWRlcy5jYXBhY2l0b3I7XG5cbiAgICB0aGlzLmxhdGVuY3kgPSAxMjtcbiAgICB0aGlzLmxhdGVuY3lTdW0gPSAwO1xuICAgIHRoaXMubGF0ZW5jeVNhbXBsZXMgPSAwO1xuICAgIHRoaXMuc29ydGVkQ291bnQgPSAwO1xuICAgIHRoaXMub3B0aW1hbENvdW50ID0gMDtcbiAgICB0aGlzLnN1Ym9wdGltYWxDb3VudCA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuc2hpZnRFcEVhcm5lZCA9IDA7XG4gICAgdGhpcy5lbGFwc2VkU2hpZnRTZWMgPSAwO1xuICAgIHRoaXMuc3Bhd25UaW1lciA9IDAuNztcbiAgICB0aGlzLnNwaWtlQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5zcGlrZVRpbWVyID0gMDtcbiAgICB0aGlzLnRyaWdnZXJlZFNwaWtlcy5jbGVhcigpO1xuICAgIHRoaXMuc2VsZWN0ZWRDcmF0ZUlkID0gbnVsbDtcbiAgICB0aGlzLmRyYWdnaW5nQ3JhdGUgPSBudWxsO1xuICAgIHRoaXMuaG92ZXJlZFN0YXRpb25JZCA9IG51bGw7XG5cbiAgICB0aGlzLnRvb2xDaGFyZ2VzID0ge1xuICAgICAgc3dlZXA6IHRoaXMuY3VycmVudFNoaWZ0Q2ZnLnRvb2xzVW5sb2NrZWQuaW5jbHVkZXMoJ3N3ZWVwJykgPyAyICsgZXh0cmFDYXAgOiAwLFxuICAgICAgb3ZlcmNsb2NrOiB0aGlzLmN1cnJlbnRTaGlmdENmZy50b29sc1VubG9ja2VkLmluY2x1ZGVzKCdvdmVyY2xvY2snKSA/IDEgKyBleHRyYUNhcCA6IDAsXG4gICAgICBkcm9uZTogdGhpcy5jdXJyZW50U2hpZnRDZmcudG9vbHNVbmxvY2tlZC5pbmNsdWRlcygnZHJvbmUnKSA/IDEgKyBleHRyYUNhcCA6IDAsXG4gICAgfTtcbiAgICB0aGlzLnRvb2xUaW1lcnMgPSB7IHN3ZWVwOiAwLCBvdmVyY2xvY2s6IDAsIGRyb25lOiAwIH07XG4gICAgdGhpcy5kcm9uZVNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmRyb25lQmVhbUdmeC5jbGVhcigpO1xuXG4gICAgdGhpcy5yZWJ1aWxkU3RhdGlvbnModGhpcy5jdXJyZW50U2hpZnRDZmcuY29udGFpbmVycyk7XG4gICAgdGhpcy5hcHBseUxheW91dCh0aGlzLnZpZXdXLCB0aGlzLnZpZXdIKTtcblxuICAgIC8vIEludGVyYWN0aXZlIHR1dG9yaWFsIG9uIFNoaWZ0IDEgaWYgbm90IHlldCBjb21wbGV0ZWRcbiAgICBpZiAodGhpcy5jdXJyZW50U2hpZnRDZmcuc2hpZnROdW1iZXIgPT09IDEgJiYgIXNhdmUudHV0b3JpYWxDb21wbGV0ZWQpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXJUaW1lciA9IDA7XG4gICAgICB0aGlzLnNwYXduU3BlY2lmaWNXb3JrbG9hZCgnYnJvd3Nlcl91bmRvJyk7XG4gICAgICB0aGlzLmhvb2tzLm9uVHV0b3JpYWxCYW5uZXIoXG4gICAgICAgICdUVVRPUklBTCAxLzInLFxuICAgICAgICAnRHJhZyBcIkJyb3dzZXIgVW5kb1wiIChvciB0YXAgaXQsIHRoZW4gdGFwKSB0byB0aGUgYW1iZXIgTElGTyBTVEFDSyEgTmV3ZXN0IGFjdGlvbiBjb21lcyBvZmYgZmlyc3QuJ1xuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAtMTtcbiAgICAgIHRoaXMuaG9va3Mub25UdXRvcmlhbEJhbm5lcihudWxsLCBudWxsKTtcbiAgICB9XG5cbiAgICAvLyBRdWV1ZSBwb3AtdXAgZXhwbGFuYXRpb25zIGZvciBuZXdseSBpbnRyb2R1Y2VkIGNvbnRhaW5lcnMvdG9vbHMgaW4gdGhpcyBzaGlmdFxuICAgIHRoaXMucXVldWVTaGlmdEd1aWRlcyhzYXZlKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXR1cm5Ub1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5jbGVhckFsbENyYXRlcygpO1xuICAgIHRoaXMuZHJvbmVTcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5kcm9uZUJlYW1HZnguY2xlYXIoKTtcbiAgICB0aGlzLnRldGhlckdmeC5jbGVhcigpO1xuICAgIHRoaXMudHV0b3JpYWxBcnJvd0dmeC5jbGVhcigpO1xuICAgIHRoaXMucmVidWlsZFN0YXRpb25zKFsnYXJyYXknLCAnbGlua2VkbGlzdCcsICdzdGFjaycsICdxdWV1ZScsICdic3QnXSk7XG4gICAgdGhpcy5hcHBseUxheW91dCh0aGlzLnZpZXdXLCB0aGlzLnZpZXdIKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQocDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gcDtcbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzQ3VycmVudEd1aWRlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmd1aWRlUXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgbmV4dCA9IHRoaXMuZ3VpZGVRdWV1ZS5zaGlmdCgpITtcbiAgICAgIHRoaXMuaG9va3Mub25TaG93R3VpZGUobmV4dCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBxdWV1ZVNoaWZ0R3VpZGVzKHNhdmU6IFNhdmVEYXRhKTogdm9pZCB7XG4gICAgY29uc3QgY2FuZGlkYXRlczogc3RyaW5nW10gPSBbXTtcbiAgICBpZiAodGhpcy5jdXJyZW50U2hpZnRDZmcuY29udGFpbmVycy5pbmNsdWRlcygnYXJyYXknKSkgY2FuZGlkYXRlcy5wdXNoKCdhcnJheScpO1xuICAgIGlmICh0aGlzLmN1cnJlbnRTaGlmdENmZy50b29sc1VubG9ja2VkLmluY2x1ZGVzKCdvdmVyY2xvY2snKSkgY2FuZGlkYXRlcy5wdXNoKCdvdmVyY2xvY2snKTtcbiAgICBpZiAodGhpcy5jdXJyZW50U2hpZnRDZmcuY29udGFpbmVycy5pbmNsdWRlcygnbGlua2VkbGlzdCcpKSBjYW5kaWRhdGVzLnB1c2goJ2xpbmtlZGxpc3QnKTtcbiAgICBpZiAodGhpcy5jdXJyZW50U2hpZnRDZmcuY29udGFpbmVycy5pbmNsdWRlcygnYnN0JykpIGNhbmRpZGF0ZXMucHVzaCgnYnN0Jyk7XG5cbiAgICBmb3IgKGNvbnN0IGtleSBvZiBjYW5kaWRhdGVzKSB7XG4gICAgICBpZiAoIXNhdmUuc2Vlbkd1aWRlcy5pbmNsdWRlcyhrZXkpICYmIEdVSURFU1trZXldKSB7XG4gICAgICAgIHNhdmUuc2Vlbkd1aWRlcy5wdXNoKGtleSk7XG4gICAgICAgIHRoaXMuZ3VpZGVRdWV1ZS5wdXNoKEdVSURFU1trZXldKTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHRoaXMuZ3VpZGVRdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLmhvb2tzLm9uU2F2ZUNoYW5nZWQoKTtcbiAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIGNvbnN0IGZpcnN0ID0gdGhpcy5ndWlkZVF1ZXVlLnNoaWZ0KCkhO1xuICAgICAgdGhpcy5ob29rcy5vblNob3dHdWlkZShmaXJzdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBtYXliZVRyaWdnZXJHdWlkZShrZXk6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHNhdmUgPSB0aGlzLmhvb2tzLmdldFNhdmUoKTtcbiAgICBpZiAoIXNhdmUuc2Vlbkd1aWRlcy5pbmNsdWRlcyhrZXkpICYmIEdVSURFU1trZXldKSB7XG4gICAgICBzYXZlLnNlZW5HdWlkZXMucHVzaChrZXkpO1xuICAgICAgdGhpcy5ob29rcy5vblNhdmVDaGFuZ2VkKCk7XG4gICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB0aGlzLmhvb2tzLm9uU2hvd0d1aWRlKEdVSURFU1trZXldKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclRvb2wodG9vbDogVG9vbElkKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICghdGhpcy5jdXJyZW50U2hpZnRDZmcudG9vbHNVbmxvY2tlZC5pbmNsdWRlcyh0b29sKSkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLnRvb2xDaGFyZ2VzW3Rvb2xdIDw9IDAgfHwgdGhpcy50b29sVGltZXJzW3Rvb2xdID4gMCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3Qgc2F2ZSA9IHRoaXMuaG9va3MuZ2V0U2F2ZSgpO1xuICAgIGNvbnN0IGJvbnVzRHVyID0gc2F2ZS51cGdyYWRlcy5kcm9uZSAqIDM7XG5cbiAgICBpZiAodG9vbCA9PT0gJ3N3ZWVwJykge1xuICAgICAgdGhpcy50b29sQ2hhcmdlcy5zd2VlcCAtPSAxO1xuICAgICAgdGhpcy5ob29rcy5hdWRpby5wbGF5U2Z4KCdzd2VlcCcsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICAgICAgbGV0IGNsZWFyZWQgPSAwO1xuXG4gICAgICAvLyBVbmZyZWV6ZSBhbGwgZnJvemVuIGNvbnRhaW5lcnNcbiAgICAgIHRoaXMuc3RhdGlvbnMuZm9yRWFjaCgoc3QpID0+IHtcbiAgICAgICAgaWYgKHN0LmZyb3plbikge1xuICAgICAgICAgIHN0LmZyb3plbiA9IGZhbHNlO1xuICAgICAgICAgIHN0LmZyZWV6ZU92ZXJsYXkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgICAgc3QuZnJlZXplVGFnLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdChzdC54LCBzdC55LCAweDM4YmRmOCk7XG4gICAgICAgICAgY2xlYXJlZCsrO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgLy8gWmFwIGFueSBjb3JydXB0ZWQgcGFja2V0cyBvbiB0aGUgYmVsdFxuICAgICAgZm9yIChsZXQgaSA9IHRoaXMuY3JhdGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICAgIGNvbnN0IGMgPSB0aGlzLmNyYXRlc1tpXTtcbiAgICAgICAgaWYgKGMuaXNDb3JydXB0ZWQpIHtcbiAgICAgICAgICB0aGlzLnNwYXduQnVyc3QoYy5yb290LngsIGMucm9vdC55LCAweGY0M2Y1ZSk7XG4gICAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChjLnJvb3QueCwgYy5yb290LnkgLSAzMCwgJ1NXRVBUIScsICcjMzhiZGY4Jyk7XG4gICAgICAgICAgdGhpcy5kZXN0cm95Q3JhdGUoYyk7XG4gICAgICAgICAgY2xlYXJlZCsrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChjbGVhcmVkID09PSAwKSB7XG4gICAgICAgIHRoaXMubGF0ZW5jeSA9IE1hdGgubWF4KDAsIHRoaXMubGF0ZW5jeSAtIDYpO1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHRoaXMudmlld1cgKiAwLjUsIHRoaXMuYmVsdFkgLSA1NSwgJ01FTU9SWSBDTEVBTkVEISAtNiUgTEFURU5DWScsICcjMzhiZGY4Jyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmxhdGVuY3kgPSBNYXRoLm1heCgwLCB0aGlzLmxhdGVuY3kgLSAxMCk7XG4gICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQodGhpcy52aWV3VyAqIDAuNSwgdGhpcy5iZWx0WSAtIDU1LCBgTUVNT1JZIFNXRUVQISAke2NsZWFyZWR9IENMRUFSRURgLCAnIzM4YmRmOCcpO1xuICAgICAgfVxuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAodG9vbCA9PT0gJ292ZXJjbG9jaycpIHtcbiAgICAgIHRoaXMudG9vbENoYXJnZXMub3ZlcmNsb2NrIC09IDE7XG4gICAgICB0aGlzLnRvb2xUaW1lcnMub3ZlcmNsb2NrID0gOCArIGJvbnVzRHVyO1xuICAgICAgdGhpcy5sYXRlbmN5ID0gTWF0aC5tYXgoMCwgdGhpcy5sYXRlbmN5IC0gMTIpO1xuICAgICAgdGhpcy5ob29rcy5hdWRpby5wbGF5U2Z4KCdvdmVyY2xvY2snLCB7IHZvbHVtZTogMC43IH0pO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dCh0aGlzLnZpZXdXICogMC41LCB0aGlzLmJlbHRZIC0gNTUsICdPVkVSQ0xPQ0sgQk9PU1QhIDJ4IEVQICYgQ09PTElORycsICcjZmFjYzE1Jyk7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIGlmICh0b29sID09PSAnZHJvbmUnKSB7XG4gICAgICB0aGlzLnRvb2xDaGFyZ2VzLmRyb25lIC09IDE7XG4gICAgICB0aGlzLnRvb2xUaW1lcnMuZHJvbmUgPSA5ICsgYm9udXNEdXI7XG4gICAgICB0aGlzLmRyb25lQWN0aW9uQ29vbGRvd24gPSAwLjI1O1xuICAgICAgdGhpcy5ob29rcy5hdWRpby5wbGF5U2Z4KCdkcm9uZScsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgICAgdGhpcy5kcm9uZVNwcml0ZS5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgdGhpcy5kcm9uZVNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLnZpZXdXICogMC41LCB0aGlzLmJlbHRZIC0gOTApO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dCh0aGlzLnZpZXdXICogMC41LCB0aGlzLmJlbHRZIC0gNTUsICdBVVRPLVJPVVRFUiBEUk9ORSBERVBMT1lFRCEnLCAnIzIyZDNlZScpO1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhTXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgZGVsdGFNcyAvIDEwMDApO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHVibGljIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gMC4wMTYpKTtcbiAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIEFuaW1hdGUgZmxvb3Igc2hpbW1lciAmIGJlbHQgcm9sbGVycyBldmVuIG9uIHRpdGxlIHNjcmVlbiBmb3IgYSBsaXZlIHdvcmxkIVxuICAgIGNvbnN0IGJlbHRTcGVlZCA9XG4gICAgICB0aGlzLnNjcmVlblN0YXRlID09PSAncGxheWluZycgJiYgIXRoaXMucGF1c2VkXG4gICAgICAgID8gdGhpcy5nZXRFZmZlY3RpdmVCZWx0U3BlZWQoKVxuICAgICAgICA6IDM0O1xuXG4gICAgdGhpcy5iZWx0U2Nyb2xsT2Zmc2V0ID0gKHRoaXMuYmVsdFNjcm9sbE9mZnNldCArIGJlbHRTcGVlZCAqIGR0KSAlIDQ0O1xuICAgIHRoaXMuZHJhd0JlbHRSb2xsZXJzKCk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLmRyYXdUdXRvcmlhbEFycm93KGR0KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmVsYXBzZWRTaGlmdFNlYyArPSBkdDtcbiAgICB0aGlzLmxhdGVuY3lTdW0gKz0gdGhpcy5sYXRlbmN5ICogZHQ7XG4gICAgdGhpcy5sYXRlbmN5U2FtcGxlcyArPSBkdDtcblxuICAgIC8vIFR1dG9yaWFsIGNvbXBsZXRpb24gYmFubmVyIHRpbWVvdXRcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDIgJiYgdGhpcy50dXRvcmlhbEJhbm5lclRpbWVyID4gMCkge1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lclRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxCYW5uZXJUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gLTE7XG4gICAgICAgIHRoaXMuaG9va3Mub25UdXRvcmlhbEJhbm5lcihudWxsLCBudWxsKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBUb29sIHRpbWVyc1xuICAgIGlmICh0aGlzLnRvb2xUaW1lcnMub3ZlcmNsb2NrID4gMCkge1xuICAgICAgdGhpcy50b29sVGltZXJzLm92ZXJjbG9jayA9IE1hdGgubWF4KDAsIHRoaXMudG9vbFRpbWVycy5vdmVyY2xvY2sgLSBkdCk7XG4gICAgICB0aGlzLmxhdGVuY3kgPSBNYXRoLm1heCgwLCB0aGlzLmxhdGVuY3kgLSAyLjYgKiBkdCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudG9vbFRpbWVycy5kcm9uZSA+IDApIHtcbiAgICAgIHRoaXMudG9vbFRpbWVycy5kcm9uZSA9IE1hdGgubWF4KDAsIHRoaXMudG9vbFRpbWVycy5kcm9uZSAtIGR0KTtcbiAgICAgIHRoaXMudXBkYXRlRHJvbmUoZHQpO1xuICAgICAgaWYgKHRoaXMudG9vbFRpbWVycy5kcm9uZSA8PSAwKSB7XG4gICAgICAgIHRoaXMuZHJvbmVTcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgIHRoaXMuZHJvbmVCZWFtR2Z4LmNsZWFyKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVHJhZmZpYyBzcGlrZXNcbiAgICBpZiAodGhpcy5zcGlrZUFjdGl2ZSkge1xuICAgICAgdGhpcy5zcGlrZVRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuc3Bpa2VUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3Bpa2VBY3RpdmUgPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKCF0aGlzLmN1cnJlbnRTaGlmdENmZy5pc0VuZGxlc3MgJiYgdGhpcy5jdXJyZW50U2hpZnRDZmcudGFyZ2V0V29ya2xvYWRzID4gMCkge1xuICAgICAgY29uc3QgcHJvZ3Jlc3MgPSB0aGlzLnNvcnRlZENvdW50IC8gdGhpcy5jdXJyZW50U2hpZnRDZmcudGFyZ2V0V29ya2xvYWRzO1xuICAgICAgdGhpcy5jdXJyZW50U2hpZnRDZmcuc3Bpa2VBdFByb2dyZXNzLmZvckVhY2goKHRocmVzaG9sZCwgaWR4KSA9PiB7XG4gICAgICAgIGlmICghdGhpcy50cmlnZ2VyZWRTcGlrZXMuaGFzKGlkeCkgJiYgcHJvZ3Jlc3MgPj0gdGhyZXNob2xkKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyZWRTcGlrZXMuYWRkKGlkeCk7XG4gICAgICAgICAgdGhpcy5zdGFydFRyYWZmaWNTcGlrZSgpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuY3VycmVudFNoaWZ0Q2ZnLmlzRW5kbGVzcykge1xuICAgICAgLy8gVHJpZ2dlciBwZXJpb2RpYyB0cmFmZmljIHNwaWtlcyBldmVyeSB+MzIgc2Vjb25kcyBpbiBFbmRsZXNzXG4gICAgICBjb25zdCB3YXZlSWR4ID0gTWF0aC5mbG9vcih0aGlzLmVsYXBzZWRTaGlmdFNlYyAvIDMyKTtcbiAgICAgIGlmICh3YXZlSWR4ID4gMCAmJiAhdGhpcy50cmlnZ2VyZWRTcGlrZXMuaGFzKHdhdmVJZHgpKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlcmVkU3Bpa2VzLmFkZCh3YXZlSWR4KTtcbiAgICAgICAgdGhpcy5zdGFydFRyYWZmaWNTcGlrZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNwYXduaW5nIGNyYXRlcyAocGF1c2VkIGR1cmluZyBpbnRlcmFjdGl2ZSB0dXRvcmlhbCBzdGVwcyAwICYgMSlcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgIT09IDAgJiYgdGhpcy50dXRvcmlhbFN0ZXAgIT09IDEpIHtcbiAgICAgIHRoaXMuc3Bhd25UaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnNwYXduVGltZXIgPD0gMCAmJiB0aGlzLmNyYXRlcy5sZW5ndGggPCA3KSB7XG4gICAgICAgIHRoaXMuc3Bhd25OZXh0Q3JhdGUoKTtcbiAgICAgICAgdGhpcy5zcGF3blRpbWVyID0gdGhpcy5nZXRFZmZlY3RpdmVTcGF3bkludGVydmFsKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTW92ZSBjcmF0ZXMgb24gYmVsdCAmIGFjY3VtdWxhdGUgd2FpdC10aW1lIGxhdGVuY3lcbiAgICBjb25zdCBiZWx0U3BhbiA9IE1hdGgubWF4KDIwMCwgdGhpcy5iZWx0UmlnaHRYIC0gdGhpcy5iZWx0TGVmdFgpO1xuICAgIGNvbnN0IHNhdmUgPSB0aGlzLmhvb2tzLmdldFNhdmUoKTtcbiAgICBjb25zdCBiZWx0VXBncmFkZUNvb2xpbmcgPSAxIC0gc2F2ZS51cGdyYWRlcy5iZWx0cyAqIDAuMTQ7XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5jcmF0ZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGNyYXRlID0gdGhpcy5jcmF0ZXNbaV07XG4gICAgICBpZiAoY3JhdGUuZmx5aW5nKSBjb250aW51ZTtcbiAgICAgIGNyYXRlLmFnZVNlYyArPSBkdDtcblxuICAgICAgaWYgKCFjcmF0ZS5kcmFnZ2luZykge1xuICAgICAgICAvLyBJbiB0dXRvcmlhbCBzdGVwcyAwICYgMSwgZ2VudGx5IGhvbGQgY3JhdGUgbmVhciBjZW50ZXIgc28ga2lkL3BhcmVudCBuZXZlciBsb3NlcyBpdCFcbiAgICAgICAgY29uc3QgdHV0b3JpYWxIb2xkID1cbiAgICAgICAgICAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDAgfHwgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDEpICYmIGNyYXRlLmJlbHRQcm9ncmVzcyA+PSAwLjQ1O1xuICAgICAgICBpZiAoIXR1dG9yaWFsSG9sZCkge1xuICAgICAgICAgIGNyYXRlLmJlbHRQcm9ncmVzcyArPSAoYmVsdFNwZWVkICogZHQpIC8gYmVsdFNwYW47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgdGFyZ2V0WCA9IHRoaXMuYmVsdExlZnRYICsgY3JhdGUuYmVsdFByb2dyZXNzICogYmVsdFNwYW47XG4gICAgICAgIGNyYXRlLnJvb3QueCA9IHRhcmdldFg7XG4gICAgICAgIGNyYXRlLnJvb3QueSA9IHRoaXMuYmVsdFkgLSAxMiArIE1hdGguc2luKGNyYXRlLmFnZVNlYyAqIDQpICogMjtcbiAgICAgIH1cblxuICAgICAgLy8gRHJhdyB1cmdlbmN5IGJhciBpZiBjcmF0ZSBpcyBwYXN0IDU1JSBvZiBiZWx0XG4gICAgICB0aGlzLmRyYXdDcmF0ZVVyZ2VuY3koY3JhdGUpO1xuXG4gICAgICAvLyBXYWl0aW5nIHRvbyBsb25nIHBhc3QgNzAlIGdlbnRseSByYWlzZXMgbGF0ZW5jeVxuICAgICAgaWYgKCFjcmF0ZS5pc0NvcnJ1cHRlZCAmJiBjcmF0ZS5iZWx0UHJvZ3Jlc3MgPiAwLjcgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPCAwKSB7XG4gICAgICAgIHRoaXMubGF0ZW5jeSA9IE1hdGgubWluKDEwMCwgdGhpcy5sYXRlbmN5ICsgMi40ICogYmVsdFVwZ3JhZGVDb29saW5nICogZHQpO1xuICAgICAgfVxuXG4gICAgICAvLyBSZWFjaGVkIGVuZCBvZiBjb252ZXlvciBiZWx0IVxuICAgICAgaWYgKGNyYXRlLmJlbHRQcm9ncmVzcyA+PSAxLjAgJiYgIWNyYXRlLmRyYWdnaW5nKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlQmVsdE92ZXJmbG93KGNyYXRlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBQYXNzaXZlIGdlbnRsZSBsYXRlbmN5IHJlY292ZXJ5IHdoZW4gYmVsdCBpcyBjbGVhciBhbmQgbm8gY29udGFpbmVycyBmcm96ZW5cbiAgICBjb25zdCBhbnlGcm96ZW4gPSB0aGlzLmdldEZyb3plbkNvbnRhaW5lcnMoKS5sZW5ndGggPiAwO1xuICAgIGlmIChhbnlGcm96ZW4pIHtcbiAgICAgIHRoaXMubGF0ZW5jeSA9IE1hdGgubWluKDEwMCwgdGhpcy5sYXRlbmN5ICsgMS44ICogZHQpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5jcmF0ZXMubGVuZ3RoID09PSAwICYmIHRoaXMubGF0ZW5jeSA+IDEwKSB7XG4gICAgICB0aGlzLmxhdGVuY3kgPSBNYXRoLm1heCgxMCwgdGhpcy5sYXRlbmN5IC0gMi41ICogZHQpO1xuICAgIH1cblxuICAgIC8vIERyYXcgdGV0aGVyIGlmIGRyYWdnaW5nIG9yIHNlbGVjdGVkXG4gICAgdGhpcy5kcmF3VGV0aGVyKCk7XG4gICAgdGhpcy5kcmF3VHV0b3JpYWxBcnJvdyhkdCk7XG5cbiAgICAvLyBDaGVjayBsYXRlbmN5IG92ZXJsb2FkXG4gICAgaWYgKHRoaXMubGF0ZW5jeSA+PSAxMDAgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPCAwKSB7XG4gICAgICB0aGlzLnRyaWdnZXJHYW1lT3ZlcigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFBlcmlvZGljIEhVRCBzeW5jXG4gICAgdGhpcy5odWRTeW5jQWNjdW0gKz0gZHQ7XG4gICAgaWYgKHRoaXMuaHVkU3luY0FjY3VtID49IDAuMDgpIHtcbiAgICAgIHRoaXMuaHVkU3luY0FjY3VtID0gMDtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0RWZmZWN0aXZlQmVsdFNwZWVkKCk6IG51bWJlciB7XG4gICAgbGV0IHNwZWVkID0gdGhpcy5jdXJyZW50U2hpZnRDZmcuYmVsdFNwZWVkUHhQZXJTZWM7XG4gICAgaWYgKHRoaXMuY3VycmVudFNoaWZ0Q2ZnLmlzRW5kbGVzcykge1xuICAgICAgc3BlZWQgKz0gTWF0aC5taW4oNjAsIHRoaXMuc29ydGVkQ291bnQgKiAxLjEpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zcGlrZUFjdGl2ZSkgc3BlZWQgKj0gMS4zMjtcbiAgICBpZiAodGhpcy5pc1BvcnRyYWl0KSBzcGVlZCAqPSAwLjcyO1xuICAgIHJldHVybiBzcGVlZDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0RWZmZWN0aXZlU3Bhd25JbnRlcnZhbCgpOiBudW1iZXIge1xuICAgIGxldCBpbnRlcnZhbCA9IHRoaXMuY3VycmVudFNoaWZ0Q2ZnLmJhc2VTcGF3bkludGVydmFsU2VjO1xuICAgIGlmICh0aGlzLmN1cnJlbnRTaGlmdENmZy5pc0VuZGxlc3MpIHtcbiAgICAgIGludGVydmFsID0gTWF0aC5tYXgoMS4yNSwgaW50ZXJ2YWwgLSB0aGlzLnNvcnRlZENvdW50ICogMC4wMjUpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zcGlrZUFjdGl2ZSkgaW50ZXJ2YWwgKj0gMC41NTtcbiAgICByZXR1cm4gaW50ZXJ2YWw7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0VHJhZmZpY1NwaWtlKCk6IHZvaWQge1xuICAgIHRoaXMuc3Bpa2VBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuc3Bpa2VUaW1lciA9IDEwO1xuICAgIHRoaXMuaG9va3MuYXVkaW8ucGxheVNmeCgnc3Bpa2UnLCB7IHZvbHVtZTogMC42IH0pO1xuICAgIHRoaXMubWF5YmVUcmlnZ2VyR3VpZGUoJ3NwaWtlJyk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZURyb25lKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBHZW50bGUgaG92ZXIgYWJvdmUgYmVsdFxuICAgIGNvbnN0IGhvdmVyWCA9IHRoaXMudmlld1cgKiAwLjUgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWRTaGlmdFNlYyAqIDIuNCkgKiBNYXRoLm1pbigyMjAsIHRoaXMudmlld1cgKiAwLjI1KTtcbiAgICBjb25zdCBob3ZlclkgPSB0aGlzLmJlbHRZIC0gKHRoaXMuaXNQb3J0cmFpdCA/IDc4IDogODgpICsgTWF0aC5jb3ModGhpcy5lbGFwc2VkU2hpZnRTZWMgKiA0KSAqIDU7XG4gICAgdGhpcy5kcm9uZVNwcml0ZS54ID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuZHJvbmVTcHJpdGUueCwgaG92ZXJYLCBNYXRoLm1pbigxLCBkdCAqIDUpKTtcbiAgICB0aGlzLmRyb25lU3ByaXRlLnkgPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5kcm9uZVNwcml0ZS55LCBob3ZlclksIE1hdGgubWluKDEsIGR0ICogNSkpO1xuXG4gICAgdGhpcy5kcm9uZUJlYW1HZnguY2xlYXIoKTtcbiAgICB0aGlzLmRyb25lQWN0aW9uQ29vbGRvd24gLT0gZHQ7XG4gICAgaWYgKHRoaXMuZHJvbmVBY3Rpb25Db29sZG93biA+IDApIHJldHVybjtcblxuICAgIC8vIEZpbmQgcmlnaHRtb3N0IG5vcm1hbCBjcmF0ZSBub3QgY3VycmVudGx5IGRyYWdnaW5nL2ZseWluZ1xuICAgIGNvbnN0IHRhcmdldENyYXRlID0gdGhpcy5jcmF0ZXNcbiAgICAgIC5maWx0ZXIoKGMpID0+ICFjLmlzQ29ycnVwdGVkICYmICFjLmRyYWdnaW5nICYmICFjLmZseWluZyAmJiBjLndvcmtsb2FkKVxuICAgICAgLnNvcnQoKGEsIGIpID0+IGIuYmVsdFByb2dyZXNzIC0gYS5iZWx0UHJvZ3Jlc3MpWzBdO1xuXG4gICAgaWYgKCF0YXJnZXRDcmF0ZSB8fCAhdGFyZ2V0Q3JhdGUud29ya2xvYWQpIHJldHVybjtcbiAgICBjb25zdCBkZXN0U3RhdGlvbiA9IHRoaXMuc3RhdGlvbnMuZ2V0KHRhcmdldENyYXRlLndvcmtsb2FkLm9wdGltYWwpO1xuICAgIGlmICghZGVzdFN0YXRpb24gfHwgZGVzdFN0YXRpb24uZnJvemVuKSByZXR1cm47XG5cbiAgICAvLyBEcmF3IHRyYWN0b3IgYmVhbSAmIHppcCBjcmF0ZSBpbnRvIG9wdGltYWwgY29udGFpbmVyIVxuICAgIHRoaXMuZHJvbmVCZWFtR2Z4LmxpbmVTdHlsZSg0LCAweDIyZDNlZSwgMC44NSk7XG4gICAgdGhpcy5kcm9uZUJlYW1HZngubGluZUJldHdlZW4odGhpcy5kcm9uZVNwcml0ZS54LCB0aGlzLmRyb25lU3ByaXRlLnkgKyAxOCwgdGFyZ2V0Q3JhdGUucm9vdC54LCB0YXJnZXRDcmF0ZS5yb290LnkpO1xuICAgIHRoaXMuZHJvbmVBY3Rpb25Db29sZG93biA9IDAuNzI7XG4gICAgdGhpcy5kZWxpdmVyQ3JhdGVUb1N0YXRpb24odGFyZ2V0Q3JhdGUsIGRlc3RTdGF0aW9uLCB0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25OZXh0Q3JhdGUoKTogdm9pZCB7XG4gICAgLy8gQ2hhbmNlIHRvIHNwYXduIGNvcnJ1cHRlZCBtZW1vcnkgcGFja2V0IG9uIHNoaWZ0cyAzK1xuICAgIGlmIChcbiAgICAgIHRoaXMuY3VycmVudFNoaWZ0Q2ZnLmNvcnJ1cHRlZENoYW5jZSA+IDAgJiZcbiAgICAgIE1hdGgucmFuZG9tKCkgPCB0aGlzLmN1cnJlbnRTaGlmdENmZy5jb3JydXB0ZWRDaGFuY2UgJiZcbiAgICAgICF0aGlzLmNyYXRlcy5zb21lKChjKSA9PiBjLmlzQ29ycnVwdGVkKVxuICAgICkge1xuICAgICAgdGhpcy5zcGF3bkNvcnJ1cHRlZFBhY2tldCgpO1xuICAgICAgdGhpcy5tYXliZVRyaWdnZXJHdWlkZSgnY29ycnVwdGVkJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgYWxsb3dlZCA9IHRoaXMuY3VycmVudFNoaWZ0Q2ZnLmNvbnRhaW5lcnM7XG4gICAgY29uc3QgcG9vbCA9IFdPUktMT0FEUy5maWx0ZXIoKHcpID0+IGFsbG93ZWQuaW5jbHVkZXMody5vcHRpbWFsKSk7XG4gICAgY29uc3QgY2hvc2VuID0gcG9vbFtNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBwb29sLmxlbmd0aCldO1xuICAgIHRoaXMuY3JlYXRlQ3JhdGVFbnRpdHkoY2hvc2VuLCBmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BlY2lmaWNXb3JrbG9hZCh3b3JrbG9hZElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBkZWYgPSBXT1JLTE9BRFMuZmluZCgodykgPT4gdy5pZCA9PT0gd29ya2xvYWRJZCkgfHwgV09SS0xPQURTWzBdO1xuICAgIHRoaXMuY3JlYXRlQ3JhdGVFbnRpdHkoZGVmLCBmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ29ycnVwdGVkUGFja2V0KCk6IHZvaWQge1xuICAgIHRoaXMuY3JlYXRlQ3JhdGVFbnRpdHkobnVsbCwgdHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUNyYXRlRW50aXR5KHdvcmtsb2FkOiBXb3JrbG9hZERlZiB8IG51bGwsIGlzQ29ycnVwdGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgaWQgPSBgY3JhdGVfJHsrK3RoaXMuY3JhdGVDb3VudGVyfWA7XG4gICAgY29uc3Qgcm9vdCA9IHRoaXMuYWRkLmNvbnRhaW5lcih0aGlzLmJlbHRMZWZ0WCwgdGhpcy5iZWx0WSAtIDEyKS5zZXREZXB0aCgzMCk7XG5cbiAgICBjb25zdCBzZWxlY3RSaW5nID0gdGhpcy5hZGQuY2lyY2xlKDAsIDYsIDQyLCAweDIyZDNlZSwgMC4xNik7XG4gICAgc2VsZWN0UmluZy5zZXRTdHJva2VTdHlsZSgzLCAweDIyZDNlZSwgMC45NSk7XG4gICAgc2VsZWN0UmluZy5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIGNvbnN0IHNwcml0ZVNjYWxlID0gdGhpcy5pc1BvcnRyYWl0ID8gMC4yNSA6IDAuMjg7XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgNCwgaXNDb3JydXB0ZWQgPyAnY3JhdGVfY29ycnVwdGVkJyA6ICdjcmF0ZV93b3JrbG9hZCcpO1xuICAgIHNwcml0ZS5zZXRTY2FsZShzcHJpdGVTY2FsZSk7XG5cbiAgICAvLyBDcmlzcCByZWFkYWJsZSBmbG9hdGluZyBjYXJkIGFib3ZlIHRoZSBjcmF0ZVxuICAgIGNvbnN0IGNhcmRXID0gdGhpcy5pc1BvcnRyYWl0ID8gMTM2IDogMTU2O1xuICAgIGNvbnN0IGNhcmRIID0gNDQ7XG4gICAgY29uc3QgY2FyZEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBjYXJkQmcuZmlsbFN0eWxlKGlzQ29ycnVwdGVkID8gMHg4ODEzMzcgOiAweDBmMTcyYSwgMC45NCk7XG4gICAgY2FyZEJnLmZpbGxSb3VuZGVkUmVjdCgtY2FyZFcgLyAyLCAtNjgsIGNhcmRXLCBjYXJkSCwgMTApO1xuICAgIGNhcmRCZy5saW5lU3R5bGUoMiwgaXNDb3JydXB0ZWQgPyAweGY0M2Y1ZSA6IDB4MzhiZGY4LCAwLjkpO1xuICAgIGNhcmRCZy5zdHJva2VSb3VuZGVkUmVjdCgtY2FyZFcgLyAyLCAtNjgsIGNhcmRXLCBjYXJkSCwgMTApO1xuXG4gICAgY29uc3QgdGl0bGVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIC01NiwgaXNDb3JydXB0ZWQgPyAnQ09SUlVQVEVEIFBBQ0tFVCcgOiB3b3JrbG9hZCEudGl0bGUsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IHRoaXMuaXNQb3J0cmFpdCA/ICcxMnB4JyA6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6IGlzQ29ycnVwdGVkID8gJyNmZGE0YWYnIDogJyNmZmZmZmYnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29uc3QgaGludFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTM3LCBpc0NvcnJ1cHRlZCA/ICdGcmVlemVzIGNvbnRhaW5lciEnIDogd29ya2xvYWQhLmhpbnQsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IHRoaXMuaXNQb3J0cmFpdCA/ICcxMHB4JyA6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6IGlzQ29ycnVwdGVkID8gJyNmZWNkZDMnIDogJyM5M2M1ZmQnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29uc3QgdXJnZW5jeUJhciA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICByb290LmFkZChbc2VsZWN0UmluZywgc3ByaXRlLCBjYXJkQmcsIHRpdGxlVGV4dCwgaGludFRleHQsIHVyZ2VuY3lCYXJdKTtcblxuICAgIC8vIEdlbmVyb3VzIGludGVyYWN0aXZlIGhpdCBhcmVhIGNvdmVyaW5nIGNyYXRlICsgbGFiZWwgY2FyZFxuICAgIGNvbnN0IGhpdEFyZWEgPSBuZXcgUGhhc2VyLkdlb20uUmVjdGFuZ2xlKC1jYXJkVyAvIDIsIC02OCwgY2FyZFcsIDExNCk7XG4gICAgcm9vdC5zZXRJbnRlcmFjdGl2ZShoaXRBcmVhLCBQaGFzZXIuR2VvbS5SZWN0YW5nbGUuQ29udGFpbnMpO1xuICAgIHJvb3QuaW5wdXQhLmN1cnNvciA9ICdncmFiJztcblxuICAgIGNvbnN0IGVudGl0eTogQ3JhdGVFbnRpdHkgPSB7XG4gICAgICBpZCxcbiAgICAgIGlzQ29ycnVwdGVkLFxuICAgICAgd29ya2xvYWQsXG4gICAgICByb290LFxuICAgICAgc3ByaXRlLFxuICAgICAgc2VsZWN0UmluZyxcbiAgICAgIGNhcmRCZyxcbiAgICAgIHRpdGxlVGV4dCxcbiAgICAgIGhpbnRUZXh0LFxuICAgICAgdXJnZW5jeUJhcixcbiAgICAgIGJlbHRQcm9ncmVzczogMC4wMixcbiAgICAgIGRyYWdnaW5nOiBmYWxzZSxcbiAgICAgIGZseWluZzogZmFsc2UsXG4gICAgICBhZ2VTZWM6IDAsXG4gICAgfTtcblxuICAgIHJvb3Qub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkIHx8IGVudGl0eS5mbHlpbmcpIHJldHVybjtcblxuICAgICAgaWYgKGVudGl0eS5pc0NvcnJ1cHRlZCkge1xuICAgICAgICAvLyBDbGlja2luZy90YXBwaW5nIGEgY29ycnVwdGVkIHBhY2tldCB0cmlnZ2VycyBNZW1vcnkgU3dlZXAgaWYgYXZhaWxhYmxlIVxuICAgICAgICBpZiAoIXRoaXMudHJpZ2dlclRvb2woJ3N3ZWVwJykpIHtcbiAgICAgICAgICB0aGlzLmhvb2tzLmF1ZGlvLnBsYXlTZngoJ3N1Ym9wdGltYWwnLCB7IHZvbHVtZTogMC41IH0pO1xuICAgICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoZW50aXR5LnJvb3QueCwgZW50aXR5LnJvb3QueSAtIDUwLCAnTm8gTWVtb3J5IFN3ZWVwIGNoYXJnZXMhJywgJyNmYjcxODUnKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHRoaXMuaG9va3MuYXVkaW8ucGxheVNmeCgncGlja3VwJywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gICAgICB0aGlzLnNlbGVjdENyYXRlKGVudGl0eS5pZCk7XG4gICAgICB0aGlzLmRyYWdnaW5nQ3JhdGUgPSBlbnRpdHk7XG4gICAgICB0aGlzLmRyYWdTdGFydFBvcyA9IHsgeDogcG9pbnRlci54LCB5OiBwb2ludGVyLnkgfTtcbiAgICAgIHRoaXMuZHJhZ01vdmVkID0gZmFsc2U7XG4gICAgICBlbnRpdHkucm9vdC5zZXREZXB0aCg1NSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNyYXRlcy5wdXNoKGVudGl0eSk7XG4gIH1cblxuICBwcml2YXRlIHNlbGVjdENyYXRlKGlkOiBzdHJpbmcgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RlZENyYXRlSWQgPSBpZDtcbiAgICB0aGlzLmNyYXRlcy5mb3JFYWNoKChjKSA9PiB7XG4gICAgICBjLnNlbGVjdFJpbmcuc2V0VmlzaWJsZShjLmlkID09PSBpZCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVBvaW50ZXJNb3ZlKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmRyYWdnaW5nQ3JhdGUgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihcbiAgICAgIHRoaXMuZHJhZ1N0YXJ0UG9zLngsXG4gICAgICB0aGlzLmRyYWdTdGFydFBvcy55LFxuICAgICAgcG9pbnRlci54LFxuICAgICAgcG9pbnRlci55XG4gICAgKTtcbiAgICBpZiAoZGlzdCA+IDcpIHtcbiAgICAgIHRoaXMuZHJhZ01vdmVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuZHJhZ2dpbmdDcmF0ZS5kcmFnZ2luZyA9IHRydWU7XG4gICAgfVxuICAgIGlmICh0aGlzLmRyYWdnaW5nQ3JhdGUuZHJhZ2dpbmcpIHtcbiAgICAgIHRoaXMuZHJhZ2dpbmdDcmF0ZS5yb290LnggPSBwb2ludGVyLng7XG4gICAgICB0aGlzLmRyYWdnaW5nQ3JhdGUucm9vdC55ID0gcG9pbnRlci55O1xuICAgICAgdGhpcy5kcmFnZ2luZ0NyYXRlLnJvb3Quc2V0U2NhbGUoMS4wOCk7XG4gICAgICB0aGlzLmhvdmVyZWRTdGF0aW9uSWQgPSB0aGlzLmZpbmRTdGF0aW9uQXQocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgdGhpcy51cGRhdGVTdGF0aW9uSG92ZXJIaWdobGlnaHRzKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQb2ludGVyVXAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZHJhZ2dpbmdDcmF0ZSkgcmV0dXJuO1xuICAgIGNvbnN0IGNyYXRlID0gdGhpcy5kcmFnZ2luZ0NyYXRlO1xuICAgIHRoaXMuZHJhZ2dpbmdDcmF0ZSA9IG51bGw7XG4gICAgY3JhdGUucm9vdC5zZXRTY2FsZSgxKTtcbiAgICBjcmF0ZS5yb290LnNldERlcHRoKDMwKTtcblxuICAgIGlmICh0aGlzLmRyYWdNb3ZlZCAmJiBjcmF0ZS5kcmFnZ2luZykge1xuICAgICAgY3JhdGUuZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgIGNvbnN0IHN0YXRpb25JZCA9IHRoaXMuZmluZFN0YXRpb25BdChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICB0aGlzLmhvdmVyZWRTdGF0aW9uSWQgPSBudWxsO1xuICAgICAgdGhpcy51cGRhdGVTdGF0aW9uSG92ZXJIaWdobGlnaHRzKCk7XG5cbiAgICAgIGlmIChzdGF0aW9uSWQpIHtcbiAgICAgICAgY29uc3Qgc3RhdGlvbiA9IHRoaXMuc3RhdGlvbnMuZ2V0KHN0YXRpb25JZCkhO1xuICAgICAgICB0aGlzLmRlbGl2ZXJDcmF0ZVRvU3RhdGlvbihjcmF0ZSwgc3RhdGlvbiwgZmFsc2UpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gU25hcCBiYWNrIHRvIGNvbnZleW9yIGJlbHRcbiAgICAgICAgY29uc3QgYmVsdFNwYW4gPSBNYXRoLm1heCgyMDAsIHRoaXMuYmVsdFJpZ2h0WCAtIHRoaXMuYmVsdExlZnRYKTtcbiAgICAgICAgY3JhdGUucm9vdC54ID0gdGhpcy5iZWx0TGVmdFggKyBjcmF0ZS5iZWx0UHJvZ3Jlc3MgKiBiZWx0U3BhbjtcbiAgICAgICAgY3JhdGUucm9vdC55ID0gdGhpcy5iZWx0WSAtIDEyO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBRdWljayB0YXAvY2xpY2sga2VlcHMgY3JhdGUgc2VsZWN0ZWQgZm9yIGFjY2Vzc2libGUgY2xpY2stdG8tY29udGFpbmVyIHBsYWNlbWVudFxuICAgICAgY3JhdGUuZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmRTdGF0aW9uQXQoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBDb250YWluZXJJZCB8IG51bGwge1xuICAgIGxldCBjbG9zZXN0OiBDb250YWluZXJJZCB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IEluZmluaXR5O1xuICAgIHRoaXMuc3RhdGlvbnMuZm9yRWFjaCgoc3QpID0+IHtcbiAgICAgIGNvbnN0IGQgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHgsIHksIHN0LngsIHN0LnkpO1xuICAgICAgaWYgKGQgPD0gc3QuaGl0UmFkaXVzICYmIGQgPCBiZXN0RGlzdCkge1xuICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgIGNsb3Nlc3QgPSBzdC5pZDtcbiAgICAgIH1cbiAgICB9KTtcbiAgICByZXR1cm4gY2xvc2VzdDtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU3RhdGlvbkhvdmVySGlnaGxpZ2h0cygpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRpb25zLmZvckVhY2goKHN0KSA9PiB7XG4gICAgICBjb25zdCBob3ZlcmVkID0gc3QuaWQgPT09IHRoaXMuaG92ZXJlZFN0YXRpb25JZCAmJiAhc3QuZnJvemVuO1xuICAgICAgc3QucmluZy5zZXRWaXNpYmxlKGhvdmVyZWQpO1xuICAgICAgY29uc3QgdGFyZ2V0U2NhbGUgPSBob3ZlcmVkID8gc3QuYmFzZVNjYWxlICogMS4wOSA6IHN0LmJhc2VTY2FsZTtcbiAgICAgIHN0LnNwcml0ZS5zZXRTY2FsZSh0YXJnZXRTY2FsZSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGRlbGl2ZXJDcmF0ZVRvU3RhdGlvbihcbiAgICBjcmF0ZTogQ3JhdGVFbnRpdHksXG4gICAgc3RhdGlvbjogQ29udGFpbmVyU3RhdGlvbixcbiAgICBieURyb25lOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGlmIChzdGF0aW9uLmZyb3plbikge1xuICAgICAgdGhpcy5ob29rcy5hdWRpby5wbGF5U2Z4KCdmcmVlemUnLCB7IHZvbHVtZTogMC42IH0pO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChzdGF0aW9uLngsIHN0YXRpb24ueSAtIDUwLCAnRlJPWkVOISBVc2UgTWVtb3J5IFN3ZWVwICgxKScsICcjMzhiZGY4Jyk7XG4gICAgICBjb25zdCBiZWx0U3BhbiA9IE1hdGgubWF4KDIwMCwgdGhpcy5iZWx0UmlnaHRYIC0gdGhpcy5iZWx0TGVmdFgpO1xuICAgICAgY3JhdGUucm9vdC54ID0gdGhpcy5iZWx0TGVmdFggKyBjcmF0ZS5iZWx0UHJvZ3Jlc3MgKiBiZWx0U3BhbjtcbiAgICAgIGNyYXRlLnJvb3QueSA9IHRoaXMuYmVsdFkgLSAxMjtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoIWNyYXRlLndvcmtsb2FkKSByZXR1cm47XG5cbiAgICAvLyBUdXRvcmlhbCBnYXRlOiBkdXJpbmcgU2hpZnQgMSBndWlkZWQgc3RlcHMsIGdlbnRseSBndWlkZSBwbGF5ZXIgaWYgdGhleSBwaWNrIHdyb25nIGNvbnRhaW5lclxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCAmJiBzdGF0aW9uLmlkICE9PSAnc3RhY2snKSB7XG4gICAgICB0aGlzLmhvb2tzLmF1ZGlvLnBsYXlTZngoJ3N1Ym9wdGltYWwnLCB7IHZvbHVtZTogMC41IH0pO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChzdGF0aW9uLngsIHN0YXRpb24ueSAtIDU1LCAnVHJ5IHRoZSBhbWJlciBMSUZPIFNUQUNLIScsICcjZjU5ZTBiJyk7XG4gICAgICBjb25zdCBiZWx0U3BhbiA9IE1hdGgubWF4KDIwMCwgdGhpcy5iZWx0UmlnaHRYIC0gdGhpcy5iZWx0TGVmdFgpO1xuICAgICAgY3JhdGUucm9vdC54ID0gdGhpcy5iZWx0TGVmdFggKyBjcmF0ZS5iZWx0UHJvZ3Jlc3MgKiBiZWx0U3BhbjtcbiAgICAgIGNyYXRlLnJvb3QueSA9IHRoaXMuYmVsdFkgLSAxMjtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAxICYmIHN0YXRpb24uaWQgIT09ICdxdWV1ZScpIHtcbiAgICAgIHRoaXMuaG9va3MuYXVkaW8ucGxheVNmeCgnc3Vib3B0aW1hbCcsIHsgdm9sdW1lOiAwLjUgfSk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHN0YXRpb24ueCwgc3RhdGlvbi55IC0gNTUsICdUcnkgdGhlIGNvcmFsIEZJRk8gUVVFVUUhJywgJyNmOTczMTYnKTtcbiAgICAgIGNvbnN0IGJlbHRTcGFuID0gTWF0aC5tYXgoMjAwLCB0aGlzLmJlbHRSaWdodFggLSB0aGlzLmJlbHRMZWZ0WCk7XG4gICAgICBjcmF0ZS5yb290LnggPSB0aGlzLmJlbHRMZWZ0WCArIGNyYXRlLmJlbHRQcm9ncmVzcyAqIGJlbHRTcGFuO1xuICAgICAgY3JhdGUucm9vdC55ID0gdGhpcy5iZWx0WSAtIDEyO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNyYXRlLmZseWluZyA9IHRydWU7XG4gICAgY3JhdGUuZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICBpZiAodGhpcy5zZWxlY3RlZENyYXRlSWQgPT09IGNyYXRlLmlkKSB7XG4gICAgICB0aGlzLnNlbGVjdENyYXRlKG51bGwpO1xuICAgIH1cblxuICAgIGNvbnN0IHdvcmtsb2FkID0gY3JhdGUud29ya2xvYWQ7XG4gICAgY29uc3QgaXNPcHRpbWFsID0gd29ya2xvYWQub3B0aW1hbCA9PT0gc3RhdGlvbi5pZDtcblxuICAgIC8vIFppcCBhbmltYXRpb24gaW50byBjb250YWluZXJcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogY3JhdGUucm9vdCxcbiAgICAgIHg6IHN0YXRpb24ueCxcbiAgICAgIHk6IHN0YXRpb24ueSAtIDEwLFxuICAgICAgc2NhbGVYOiAwLjI1LFxuICAgICAgc2NhbGVZOiAwLjI1LFxuICAgICAgYWxwaGE6IDAuMixcbiAgICAgIGR1cmF0aW9uOiBieURyb25lID8gMjQwIDogMTcwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VJbicsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuZGVzdHJveUNyYXRlKGNyYXRlKTtcbiAgICAgICAgdGhpcy5yZXNvbHZlRGVsaXZlcnkod29ya2xvYWQsIHN0YXRpb24sIGlzT3B0aW1hbCk7XG4gICAgICB9LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNvbHZlRGVsaXZlcnkoXG4gICAgd29ya2xvYWQ6IFdvcmtsb2FkRGVmLFxuICAgIHN0YXRpb246IENvbnRhaW5lclN0YXRpb24sXG4gICAgaXNPcHRpbWFsOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlblN0YXRlICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGNvbnN0IHNhdmUgPSB0aGlzLmhvb2tzLmdldFNhdmUoKTtcbiAgICB0aGlzLnNvcnRlZENvdW50ICs9IDE7XG5cbiAgICAvLyBCb3VuY2Ugc3RhdGlvbiBzcHJpdGVcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogc3RhdGlvbi5zcHJpdGUsXG4gICAgICBzY2FsZVg6IHN0YXRpb24uYmFzZVNjYWxlICogMS4xNCxcbiAgICAgIHNjYWxlWTogc3RhdGlvbi5iYXNlU2NhbGUgKiAwLjksXG4gICAgICBkdXJhdGlvbjogOTAsXG4gICAgICB5b3lvOiB0cnVlLFxuICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICBpZiAoaXNPcHRpbWFsKSB7XG4gICAgICB0aGlzLm9wdGltYWxDb3VudCArPSAxO1xuICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgIGNvbnN0IGNvb2xBbW91bnQgPSA3ICsgc2F2ZS51cGdyYWRlcy5iZWx0cyAqIDI7XG4gICAgICB0aGlzLmxhdGVuY3kgPSBNYXRoLm1heCgwLCB0aGlzLmxhdGVuY3kgLSBjb29sQW1vdW50KTtcblxuICAgICAgY29uc3QgbXVsdCA9IHRoaXMudG9vbFRpbWVycy5vdmVyY2xvY2sgPiAwID8gMiA6IDE7XG4gICAgICBjb25zdCBlcEdhaW4gPSAoMTUgKyBNYXRoLm1pbigyMCwgdGhpcy5zdHJlYWsgKiAyKSkgKiBtdWx0O1xuICAgICAgdGhpcy5zaGlmdEVwRWFybmVkICs9IGVwR2FpbjtcbiAgICAgIHNhdmUuZXAgKz0gZXBHYWluO1xuXG4gICAgICB0aGlzLmhvb2tzLmF1ZGlvLnBsYXlPcHRpbWFsKHRoaXMuc3RyZWFrKTtcbiAgICAgIHRoaXMuc3Bhd25CdXJzdChzdGF0aW9uLngsIHN0YXRpb24ueSAtIDEwLCBDT05UQUlORVJTW3N0YXRpb24uaWRdLmNvbG9yTnVtKTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoXG4gICAgICAgIHN0YXRpb24ueCxcbiAgICAgICAgc3RhdGlvbi55IC0gNTQsXG4gICAgICAgIGAke3dvcmtsb2FkLmZhc3RMYWJlbH0gKyR7ZXBHYWlufSBFUGAsXG4gICAgICAgICcjMTZhMzRhJ1xuICAgICAgKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTIpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN1Ym9wdGltYWxDb3VudCArPSAxO1xuICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgICAgY29uc3QgcGVuYWx0eSA9IE1hdGgubWF4KDEwLCAxNyAtIHNhdmUudXBncmFkZXMuYmVsdHMgKiAyKTtcbiAgICAgIHRoaXMubGF0ZW5jeSA9IE1hdGgubWluKDEwMCwgdGhpcy5sYXRlbmN5ICsgcGVuYWx0eSk7XG5cbiAgICAgIHRoaXMuaG9va3MuYXVkaW8ucGxheVNmeCgnc3Vib3B0aW1hbCcsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgICAgc3RhdGlvbi5zcHJpdGUuc2V0VGludCgweGY0M2Y1ZSkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5GSUxMKTtcbiAgICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCgxNTAsICgpID0+IHtcbiAgICAgICAgc3RhdGlvbi5zcHJpdGUuY2xlYXJUaW50KCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoXG4gICAgICAgIHN0YXRpb24ueCxcbiAgICAgICAgc3RhdGlvbi55IC0gNTQsXG4gICAgICAgIGAke3dvcmtsb2FkLnNsb3dMYWJlbH1gLFxuICAgICAgICAnI2UxMWQ0OCdcbiAgICAgICk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDI1KTtcbiAgICB9XG5cbiAgICAvLyBBZHZhbmNlIGludGVyYWN0aXZlIHR1dG9yaWFsXG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwICYmIGlzT3B0aW1hbCkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgdGhpcy5zcGF3blNwZWNpZmljV29ya2xvYWQoJ3ByaW50ZXJfc3Bvb2wnKTtcbiAgICAgIHRoaXMuaG9va3Mub25UdXRvcmlhbEJhbm5lcihcbiAgICAgICAgJ1RVVE9SSUFMIDIvMicsXG4gICAgICAgICdBd2Vzb21lISBOb3cgcm91dGUgXCJQcmludGVyIFNwb29sXCIgdG8gdGhlIGNvcmFsIEZJRk8gUVVFVUUgKEZpcnN0LUluLCBGaXJzdC1PdXQpISdcbiAgICAgICk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSAmJiBpc09wdGltYWwpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMjtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXJUaW1lciA9IDQuNTtcbiAgICAgIHNhdmUudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5ob29rcy5vblNhdmVDaGFuZ2VkKCk7XG4gICAgICB0aGlzLmhvb2tzLm9uVHV0b3JpYWxCYW5uZXIoXG4gICAgICAgICdSRUFEWSBUTyBSVVNIIScsXG4gICAgICAgICdHcmVhdCBqb2IhIEtlZXAgdGhlIEJpZy1PIExhdGVuY3kgTWV0ZXIgR1JFRU4gdG8gZWFybiBhbiBTLVJhbmsgTWVkYWwgJiB1cGdyYWRlIHBvaW50cyEnXG4gICAgICApO1xuICAgICAgdGhpcy5zcGF3blRpbWVyID0gMS4wO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdEh1ZCgpO1xuXG4gICAgLy8gQ2hlY2sgc2hpZnQgY29tcGxldGlvblxuICAgIGlmIChcbiAgICAgICF0aGlzLmN1cnJlbnRTaGlmdENmZy5pc0VuZGxlc3MgJiZcbiAgICAgIHRoaXMuY3VycmVudFNoaWZ0Q2ZnLnRhcmdldFdvcmtsb2FkcyA+IDAgJiZcbiAgICAgIHRoaXMuc29ydGVkQ291bnQgPj0gdGhpcy5jdXJyZW50U2hpZnRDZmcudGFyZ2V0V29ya2xvYWRzXG4gICAgKSB7XG4gICAgICB0aGlzLmNvbXBsZXRlU2hpZnQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUJlbHRPdmVyZmxvdyhjcmF0ZTogQ3JhdGVFbnRpdHkpOiB2b2lkIHtcbiAgICBjb25zdCB4ID0gY3JhdGUucm9vdC54O1xuICAgIGNvbnN0IHkgPSBjcmF0ZS5yb290Lnk7XG5cbiAgICBpZiAoY3JhdGUuaXNDb3JydXB0ZWQpIHtcbiAgICAgIHRoaXMuZGVzdHJveUNyYXRlKGNyYXRlKTtcbiAgICAgIHRoaXMuZnJlZXplUmFuZG9tQ29udGFpbmVyKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5kZXN0cm95Q3JhdGUoY3JhdGUpO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLnN1Ym9wdGltYWxDb3VudCArPSAxO1xuICAgIHRoaXMubGF0ZW5jeSA9IE1hdGgubWluKDEwMCwgdGhpcy5sYXRlbmN5ICsgMTQpO1xuICAgIHRoaXMuaG9va3MuYXVkaW8ucGxheVNmeCgnc3Vib3B0aW1hbCcsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoeCAtIDQwLCB5IC0gNDAsICdEUk9QUEVEISArMTQlIExBVEVOQ1knLCAnI2UxMWQ0OCcpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBmcmVlemVSYW5kb21Db250YWluZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY2FuZGlkYXRlcyA9IEFycmF5LmZyb20odGhpcy5zdGF0aW9ucy52YWx1ZXMoKSkuZmlsdGVyKChzKSA9PiAhcy5mcm96ZW4pO1xuICAgIGlmIChjYW5kaWRhdGVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IHRhcmdldCA9IGNhbmRpZGF0ZXNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogY2FuZGlkYXRlcy5sZW5ndGgpXTtcbiAgICB0YXJnZXQuZnJvemVuID0gdHJ1ZTtcbiAgICB0YXJnZXQuZnJlZXplT3ZlcmxheS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIHRhcmdldC5mcmVlemVUYWcuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB0aGlzLmhvb2tzLmF1ZGlvLnBsYXlTZngoJ2ZyZWV6ZScsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgIHRoaXMuc3Bhd25CdXJzdCh0YXJnZXQueCwgdGFyZ2V0LnksIDB4MzhiZGY4KTtcbiAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHRhcmdldC54LCB0YXJnZXQueSAtIDYwLCAnQ09OVEFJTkVSIEZST1pFTiEnLCAnIzAyODRjNycpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZVNoaWZ0KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAnc2hvcCc7XG4gICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgIHRoaXMuY2xlYXJBbGxDcmF0ZXMoKTtcbiAgICB0aGlzLmRyb25lU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuZHJvbmVCZWFtR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy50ZXRoZXJHZnguY2xlYXIoKTtcbiAgICB0aGlzLnR1dG9yaWFsQXJyb3dHZnguY2xlYXIoKTtcblxuICAgIGNvbnN0IHRvdGFsQXR0ZW1wdHMgPSBNYXRoLm1heCgxLCB0aGlzLm9wdGltYWxDb3VudCArIHRoaXMuc3Vib3B0aW1hbENvdW50KTtcbiAgICBjb25zdCBhY2N1cmFjeSA9ICh0aGlzLm9wdGltYWxDb3VudCAvIHRvdGFsQXR0ZW1wdHMpICogMTAwO1xuICAgIGNvbnN0IGF2Z0xhdGVuY3kgPSB0aGlzLmxhdGVuY3lTYW1wbGVzID4gMCA/IHRoaXMubGF0ZW5jeVN1bSAvIHRoaXMubGF0ZW5jeVNhbXBsZXMgOiB0aGlzLmxhdGVuY3k7XG5cbiAgICBsZXQgcmFuazogUmFua0dyYWRlID0gJ0MnO1xuICAgIGxldCByYW5rQm9udXMgPSAyNTtcbiAgICBpZiAoYXZnTGF0ZW5jeSA8IDI4ICYmIGFjY3VyYWN5ID49IDkwKSB7XG4gICAgICByYW5rID0gJ1MnO1xuICAgICAgcmFua0JvbnVzID0gOTA7XG4gICAgfSBlbHNlIGlmIChhdmdMYXRlbmN5IDwgNDUgJiYgYWNjdXJhY3kgPj0gNzgpIHtcbiAgICAgIHJhbmsgPSAnQSc7XG4gICAgICByYW5rQm9udXMgPSA2NTtcbiAgICB9IGVsc2UgaWYgKGF2Z0xhdGVuY3kgPCA2NSAmJiBhY2N1cmFjeSA+PSA2Mikge1xuICAgICAgcmFuayA9ICdCJztcbiAgICAgIHJhbmtCb251cyA9IDQwO1xuICAgIH1cblxuICAgIGNvbnN0IHNhdmUgPSB0aGlzLmhvb2tzLmdldFNhdmUoKTtcbiAgICB0aGlzLnNoaWZ0RXBFYXJuZWQgKz0gcmFua0JvbnVzO1xuICAgIHNhdmUuZXAgKz0gcmFua0JvbnVzO1xuICAgIHNhdmUuaGlnaGVzdFNoaWZ0Q29tcGxldGVkID0gTWF0aC5tYXgoc2F2ZS5oaWdoZXN0U2hpZnRDb21wbGV0ZWQsIHRoaXMuY3VycmVudFNoaWZ0Q2ZnLnNoaWZ0TnVtYmVyKTtcbiAgICBzYXZlLmN1cnJlbnRTaGlmdCA9IE1hdGgubWluKDUsIHRoaXMuY3VycmVudFNoaWZ0Q2ZnLnNoaWZ0TnVtYmVyICsgMSk7XG4gICAgaWYgKHNhdmUuaGlnaGVzdFNoaWZ0Q29tcGxldGVkID49IDUpIHtcbiAgICAgIHNhdmUudXBncmFkZXMuZW5kbGVzc1VubG9ja2VkID0gdHJ1ZTtcbiAgICB9XG4gICAgc2F2ZS5zaGlmdFJhbmtzW1N0cmluZyh0aGlzLmN1cnJlbnRTaGlmdENmZy5zaGlmdE51bWJlcildID0gcmFuaztcbiAgICB0aGlzLmhvb2tzLm9uU2F2ZUNoYW5nZWQoKTtcblxuICAgIHRoaXMuaG9va3MuYXVkaW8ucGxheVNmeCgnc2hpZnRfY29tcGxldGUnLCB7IHZvbHVtZTogMC43NSB9KTtcblxuICAgIHRoaXMuaG9va3Mub25TaGlmdENvbXBsZXRlKHtcbiAgICAgIHNoaWZ0TnVtYmVyOiB0aGlzLmN1cnJlbnRTaGlmdENmZy5zaGlmdE51bWJlcixcbiAgICAgIGlzRW5kbGVzczogZmFsc2UsXG4gICAgICBzb3J0ZWRDb3VudDogdGhpcy5zb3J0ZWRDb3VudCxcbiAgICAgIG9wdGltYWxDb3VudDogdGhpcy5vcHRpbWFsQ291bnQsXG4gICAgICBzdWJvcHRpbWFsQ291bnQ6IHRoaXMuc3Vib3B0aW1hbENvdW50LFxuICAgICAgYXZnTGF0ZW5jeSxcbiAgICAgIGFjY3VyYWN5LFxuICAgICAgcmFuayxcbiAgICAgIGVwRWFybmVkOiB0aGlzLnNoaWZ0RXBFYXJuZWQsXG4gICAgICB0b3RhbEVwOiBzYXZlLmVwLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR2FtZU92ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW5TdGF0ZSA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgIHRoaXMuY2xlYXJBbGxDcmF0ZXMoKTtcbiAgICB0aGlzLmRyb25lU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuZHJvbmVCZWFtR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy50ZXRoZXJHZnguY2xlYXIoKTtcblxuICAgIGNvbnN0IHNhdmUgPSB0aGlzLmhvb2tzLmdldFNhdmUoKTtcbiAgICBpZiAodGhpcy5jdXJyZW50U2hpZnRDZmcuaXNFbmRsZXNzKSB7XG4gICAgICBzYXZlLmJlc3RFbmRsZXNzU2NvcmUgPSBNYXRoLm1heChzYXZlLmJlc3RFbmRsZXNzU2NvcmUsIHRoaXMuc29ydGVkQ291bnQpO1xuICAgICAgdGhpcy5ob29rcy5vblNhdmVDaGFuZ2VkKCk7XG4gICAgfVxuICAgIHRoaXMuaG9va3MuYXVkaW8ucGxheVNmeCgnZnJlZXplJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICB0aGlzLmhvb2tzLm9uR2FtZU92ZXIoQm9vbGVhbih0aGlzLmN1cnJlbnRTaGlmdENmZy5pc0VuZGxlc3MpLCB0aGlzLnNvcnRlZENvdW50LCBzYXZlLmJlc3RFbmRsZXNzU2NvcmUpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkU3RhdGlvbnMoY29udGFpbmVySWRzOiBDb250YWluZXJJZFtdKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhclN0YXRpb25zKCk7XG5cbiAgICBjb250YWluZXJJZHMuZm9yRWFjaCgoaWQpID0+IHtcbiAgICAgIGNvbnN0IGRlZiA9IENPTlRBSU5FUlNbaWRdO1xuICAgICAgY29uc3Qgcm9vdCA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgyMCk7XG5cbiAgICAgIGNvbnN0IHNoYWRvdyA9IHRoaXMuYWRkLmVsbGlwc2UoMCwgNDIsIDEzMCwgNDQsIDB4MGYxNzJhLCAwLjE2KTtcbiAgICAgIGNvbnN0IHJpbmcgPSB0aGlzLmFkZC5jaXJjbGUoMCwgOCwgNzIsIGRlZi5jb2xvck51bSwgMC4xNik7XG4gICAgICByaW5nLnNldFN0cm9rZVN0eWxlKDQsIGRlZi5jb2xvck51bSwgMC45NSk7XG4gICAgICByaW5nLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCBkZWYuc3ByaXRlS2V5KTtcblxuICAgICAgY29uc3QgZnJlZXplT3ZlcmxheSA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBmcmVlemVPdmVybGF5LmZpbGxTdHlsZSgweDM4YmRmOCwgMC4zNik7XG4gICAgICBmcmVlemVPdmVybGF5LmZpbGxSb3VuZGVkUmVjdCgtNjQsIC02NCwgMTI4LCAxMjIsIDE4KTtcbiAgICAgIGZyZWV6ZU92ZXJsYXkubGluZVN0eWxlKDMsIDB4ZTBmMmZlLCAwLjk1KTtcbiAgICAgIGZyZWV6ZU92ZXJsYXkuc3Ryb2tlUm91bmRlZFJlY3QoLTY0LCAtNjQsIDEyOCwgMTIyLCAxOCk7XG4gICAgICBmcmVlemVPdmVybGF5LnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgICBjb25zdCBmcmVlemVUYWcgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAtMTAsICdGUk9aRU4hXFxuU1dFRVAgKDEpJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwMjg0YzcnLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogOCwgeTogNCB9LFxuICAgICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgICAgY29uc3QgYmFkZ2VCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBjb25zdCBuYW1lVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDYyLCBkZWYuc2hvcnROYW1lLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgY29uc3QgYmlnT1RleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCA3OSwgYCR7ZGVmLmJpZ099IFx1MDBCNyAke2RlZi50YWdsaW5lfWAsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgY29sb3I6ICcjZTJlOGYwJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgICByb290LmFkZChbc2hhZG93LCByaW5nLCBzcHJpdGUsIGZyZWV6ZU92ZXJsYXksIGZyZWV6ZVRhZywgYmFkZ2VCZywgbmFtZVRleHQsIGJpZ09UZXh0XSk7XG5cbiAgICAgIC8vIENsaWNrL3RhcCBjb250YWluZXIgdG8gZGVsaXZlciBzZWxlY3RlZCBjcmF0ZSBvciBzd2VlcCBpZiBmcm96ZW5cbiAgICAgIGNvbnN0IGhpdEFyZWEgPSBuZXcgUGhhc2VyLkdlb20uQ2lyY2xlKDAsIDYsIDc4KTtcbiAgICAgIHJvb3Quc2V0SW50ZXJhY3RpdmUoaGl0QXJlYSwgUGhhc2VyLkdlb20uQ2lyY2xlLkNvbnRhaW5zKTtcbiAgICAgIHJvb3QuaW5wdXQhLmN1cnNvciA9ICdwb2ludGVyJztcblxuICAgICAgY29uc3Qgc3RhdGlvbjogQ29udGFpbmVyU3RhdGlvbiA9IHtcbiAgICAgICAgaWQsXG4gICAgICAgIHJvb3QsXG4gICAgICAgIHNoYWRvdyxcbiAgICAgICAgcmluZyxcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICBmcmVlemVPdmVybGF5LFxuICAgICAgICBmcmVlemVUYWcsXG4gICAgICAgIGJhZGdlQmcsXG4gICAgICAgIG5hbWVUZXh0LFxuICAgICAgICBiaWdPVGV4dCxcbiAgICAgICAgZnJvemVuOiBmYWxzZSxcbiAgICAgICAgYmFzZVNjYWxlOiAwLjMyLFxuICAgICAgICB4OiAwLFxuICAgICAgICB5OiAwLFxuICAgICAgICBoaXRSYWRpdXM6IDg2LFxuICAgICAgfTtcblxuICAgICAgcm9vdC5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlblN0YXRlICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICAgICAgaWYgKHN0YXRpb24uZnJvemVuKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyVG9vbCgnc3dlZXAnKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRDcmF0ZUlkKSB7XG4gICAgICAgICAgY29uc3QgY3JhdGUgPSB0aGlzLmNyYXRlcy5maW5kKChjKSA9PiBjLmlkID09PSB0aGlzLnNlbGVjdGVkQ3JhdGVJZCAmJiAhYy5mbHlpbmcpO1xuICAgICAgICAgIGlmIChjcmF0ZSkge1xuICAgICAgICAgICAgdGhpcy5kZWxpdmVyQ3JhdGVUb1N0YXRpb24oY3JhdGUsIHN0YXRpb24sIGZhbHNlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLnN0YXRpb25zLnNldChpZCwgc3RhdGlvbik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5TGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy52aWV3VyA9IE1hdGgubWF4KDMyMCwgd2lkdGgpO1xuICAgIHRoaXMudmlld0ggPSBNYXRoLm1heCgzMjAsIGhlaWdodCk7XG4gICAgdGhpcy5pc1BvcnRyYWl0ID0gdGhpcy52aWV3SCA+IHRoaXMudmlld1cgKiAxLjA1O1xuXG4gICAgaWYgKHRoaXMuZmxvb3JUaWxlKSB7XG4gICAgICB0aGlzLmZsb29yVGlsZS5zZXRTaXplKHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuICAgIH1cblxuICAgIGNvbnN0IHRvcFNhZmUgPSB0aGlzLmlzUG9ydHJhaXQgPyAxMzIgOiA5NDtcbiAgICBjb25zdCBib3R0b21TYWZlID0gdGhpcy5pc1BvcnRyYWl0ID8gOTIgOiA4NDtcbiAgICBjb25zdCB1c2FibGVIID0gTWF0aC5tYXgoMjIwLCB0aGlzLnZpZXdIIC0gdG9wU2FmZSAtIGJvdHRvbVNhZmUpO1xuXG4gICAgdGhpcy5iZWx0TGVmdFggPSBNYXRoLm1heCgyMCwgdGhpcy52aWV3VyAqIDAuMDUpO1xuICAgIHRoaXMuYmVsdFJpZ2h0WCA9IHRoaXMudmlld1cgLSB0aGlzLmJlbHRMZWZ0WDtcbiAgICB0aGlzLmJlbHRIZWlnaHQgPSB0aGlzLmlzUG9ydHJhaXQgPyA2NCA6IDc4O1xuICAgIHRoaXMuYmVsdFkgPSB0b3BTYWZlICsgKHRoaXMuaXNQb3J0cmFpdCA/IHVzYWJsZUggKiAwLjI0IDogdXNhYmxlSCAqIDAuMjgpO1xuXG4gICAgdGhpcy5kcmF3QmVsdEJhc2UoKTtcbiAgICB0aGlzLmRyYXdCZWx0Um9sbGVycygpO1xuXG4gICAgLy8gUG9zaXRpb24gY29udGFpbmVyIHN0YXRpb25zIGNsZWFubHkgYmVsb3cgdGhlIGNvbnZleW9yIGJlbHRcbiAgICBjb25zdCBsaXN0ID0gQXJyYXkuZnJvbSh0aGlzLnN0YXRpb25zLnZhbHVlcygpKTtcbiAgICBjb25zdCBjb3VudCA9IGxpc3QubGVuZ3RoO1xuICAgIGlmIChjb3VudCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgc3RhdGlvblpvbmVUb3AgPSB0aGlzLmJlbHRZICsgdGhpcy5iZWx0SGVpZ2h0ICogMC41ICsgKHRoaXMuaXNQb3J0cmFpdCA/IDY2IDogNzQpO1xuICAgIGNvbnN0IHN0YXRpb25ab25lQm90dG9tID0gdGhpcy52aWV3SCAtIGJvdHRvbVNhZmUgLSA1MjtcbiAgICBjb25zdCB6b25lSCA9IE1hdGgubWF4KDEyMCwgc3RhdGlvblpvbmVCb3R0b20gLSBzdGF0aW9uWm9uZVRvcCk7XG5cbiAgICBsaXN0LmZvckVhY2goKHN0LCBpbmRleCkgPT4ge1xuICAgICAgY29uc3QgZGVmID0gQ09OVEFJTkVSU1tzdC5pZF07XG4gICAgICBsZXQgeCA9IHRoaXMudmlld1cgKiAwLjU7XG4gICAgICBsZXQgeSA9IHN0YXRpb25ab25lVG9wICsgem9uZUggKiAwLjU7XG4gICAgICBsZXQgcm93U2xvdFdpZHRoID0gdGhpcy52aWV3VyAvIE1hdGgubWF4KDEsIGNvdW50KTtcblxuICAgICAgaWYgKHRoaXMuaXNQb3J0cmFpdCAmJiBjb3VudCA+PSAzKSB7XG4gICAgICAgIGNvbnN0IHRvcFJvd0NvdW50ID0gTWF0aC5jZWlsKGNvdW50IC8gMik7XG4gICAgICAgIGNvbnN0IGlzVG9wUm93ID0gaW5kZXggPCB0b3BSb3dDb3VudDtcbiAgICAgICAgY29uc3Qgcm93Q291bnQgPSBpc1RvcFJvdyA/IHRvcFJvd0NvdW50IDogY291bnQgLSB0b3BSb3dDb3VudDtcbiAgICAgICAgY29uc3QgY29sID0gaXNUb3BSb3cgPyBpbmRleCA6IGluZGV4IC0gdG9wUm93Q291bnQ7XG4gICAgICAgIGNvbnN0IG1hcmdpblggPSAxNjtcbiAgICAgICAgY29uc3Qgc3BhblggPSBNYXRoLm1heCgxNjAsIHRoaXMudmlld1cgLSBtYXJnaW5YICogMik7XG4gICAgICAgIHJvd1Nsb3RXaWR0aCA9IHNwYW5YIC8gcm93Q291bnQ7XG4gICAgICAgIHggPSBtYXJnaW5YICsgKHNwYW5YICogKGNvbCArIDAuNSkpIC8gcm93Q291bnQ7XG4gICAgICAgIHkgPSBzdGF0aW9uWm9uZVRvcCArIChpc1RvcFJvdyA/IHpvbmVIICogMC4yMiA6IHpvbmVIICogMC43Nik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBtYXJnaW5YID0gdGhpcy5pc1BvcnRyYWl0ID8gMTggOiBNYXRoLm1heCg2NCwgdGhpcy52aWV3VyAqIDAuMDcpO1xuICAgICAgICBjb25zdCBzcGFuWCA9IE1hdGgubWF4KDIyMCwgdGhpcy52aWV3VyAtIG1hcmdpblggKiAyKTtcbiAgICAgICAgcm93U2xvdFdpZHRoID0gc3BhblggLyBjb3VudDtcbiAgICAgICAgeCA9IG1hcmdpblggKyAoc3BhblggKiAoaW5kZXggKyAwLjUpKSAvIGNvdW50O1xuICAgICAgICAvLyBHZW50bGUgc3RhZ2dlcmVkIGFyYyBmb3IgNC01IHN0YXRpb25zIGluIGxhbmRzY2FwZSBzbyBiYWRnZXMgbmV2ZXIgY29sbGlkZVxuICAgICAgICBjb25zdCBhcmNPZmZzZXQgPSBjb3VudCA+PSA0ICYmIGluZGV4ICUgMiA9PT0gMSA/IE1hdGgubWluKDI2LCB6b25lSCAqIDAuMTQpIDogMDtcbiAgICAgICAgeSA9IHN0YXRpb25ab25lVG9wICsgem9uZUggKiAwLjQ0ICsgYXJjT2Zmc2V0O1xuICAgICAgfVxuXG4gICAgICAvLyBOb3JtYWxpemUgc3ByaXRlIHNjYWxlIHVzaW5nIG9wYXF1ZSBib2R5IGRpbWVuc2lvbnMgc28gYWxsIDUgc3RhdGlvbnMgZmVlbCBiYWxhbmNlZFxuICAgICAgY29uc3QgdGFyZ2V0VmlzdWFsSCA9IHRoaXMuaXNQb3J0cmFpdCA/IChjb3VudCA+PSA0ID8gODYgOiAxMDQpIDogTWF0aC5taW4oMTMyLCBNYXRoLm1heCg5Niwgem9uZUggKiAwLjU1KSk7XG4gICAgICBjb25zdCB0YXJnZXRWaXN1YWxXID0gdGhpcy5pc1BvcnRyYWl0XG4gICAgICAgID8gTWF0aC5taW4oMTI2LCByb3dTbG90V2lkdGggLSAyMClcbiAgICAgICAgOiBNYXRoLm1pbigxNjgsIHJvd1Nsb3RXaWR0aCAtIDI0KTtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5taW4odGFyZ2V0VmlzdWFsSCAvIGRlZi5ib2R5SGVpZ2h0LCB0YXJnZXRWaXN1YWxXIC8gZGVmLmJvZHlXaWR0aCk7XG5cbiAgICAgIHN0LnggPSB4O1xuICAgICAgc3QueSA9IHk7XG4gICAgICBzdC5iYXNlU2NhbGUgPSBzY2FsZTtcbiAgICAgIHN0LmhpdFJhZGl1cyA9IHRoaXMuaXNQb3J0cmFpdCA/IDY4IDogODg7XG4gICAgICBzdC5yb290LnNldFBvc2l0aW9uKHgsIHkpO1xuICAgICAgc3Quc3ByaXRlLnNldFNjYWxlKHNjYWxlKTtcbiAgICAgIHN0LnNoYWRvdy5zZXRQb3NpdGlvbigwLCB0YXJnZXRWaXN1YWxIICogMC40Mik7XG4gICAgICBzdC5zaGFkb3cuc2V0U2l6ZSh0YXJnZXRWaXN1YWxXICogMC44NCwgMzQpO1xuICAgICAgc3QucmluZy5zZXRSYWRpdXMoTWF0aC5tYXgoNTAsIHRhcmdldFZpc3VhbFcgKiAwLjQ2KSk7XG5cbiAgICAgIGNvbnN0IGJhZGdlVyA9IE1hdGgubWF4KDEwNiwgTWF0aC5taW4oMTY2LCByb3dTbG90V2lkdGggLSAxMikpO1xuICAgICAgY29uc3QgYmFkZ2VZID0gdGFyZ2V0VmlzdWFsSCAqIDAuNDY7XG4gICAgICBzdC5iYWRnZUJnLmNsZWFyKCk7XG4gICAgICBzdC5iYWRnZUJnLmZpbGxTdHlsZSgweDBmMTcyYSwgMC45Mik7XG4gICAgICBzdC5iYWRnZUJnLmZpbGxSb3VuZGVkUmVjdCgtYmFkZ2VXIC8gMiwgYmFkZ2VZLCBiYWRnZVcsIDM4LCAxMCk7XG4gICAgICBzdC5iYWRnZUJnLmxpbmVTdHlsZSgyLCBkZWYuY29sb3JOdW0sIDAuOTUpO1xuICAgICAgc3QuYmFkZ2VCZy5zdHJva2VSb3VuZGVkUmVjdCgtYmFkZ2VXIC8gMiwgYmFkZ2VZLCBiYWRnZVcsIDM4LCAxMCk7XG5cbiAgICAgIHN0Lm5hbWVUZXh0LnNldFBvc2l0aW9uKDAsIGJhZGdlWSArIDEyKTtcbiAgICAgIHN0Lm5hbWVUZXh0LnNldEZvbnRTaXplKHRoaXMuaXNQb3J0cmFpdCA/ICcxMnB4JyA6ICcxM3B4Jyk7XG4gICAgICBzdC5iaWdPVGV4dC5zZXRQb3NpdGlvbigwLCBiYWRnZVkgKyAyNyk7XG4gICAgICBzdC5iaWdPVGV4dC5zZXRGb250U2l6ZSgnMTBweCcpO1xuICAgICAgc3QuYmlnT1RleHQuc2V0VGV4dChgJHtkZWYuYmlnT30gXHUwMEI3ICR7dGhpcy5pc1BvcnRyYWl0ID8gZGVmLnRhZ2xpbmUuc3BsaXQoJyAnKVswXSA6IGRlZi50YWdsaW5lfWApO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmVsdEJhc2UoKTogdm9pZCB7XG4gICAgdGhpcy5iZWx0R2Z4LmNsZWFyKCk7XG4gICAgY29uc3QgeCA9IHRoaXMuYmVsdExlZnRYIC0gMTA7XG4gICAgY29uc3QgeSA9IHRoaXMuYmVsdFkgLSB0aGlzLmJlbHRIZWlnaHQgLyAyO1xuICAgIGNvbnN0IHcgPSB0aGlzLmJlbHRSaWdodFggLSB0aGlzLmJlbHRMZWZ0WCArIDIwO1xuICAgIGNvbnN0IGggPSB0aGlzLmJlbHRIZWlnaHQ7XG5cbiAgICAvLyBTb2Z0IGRyb3Agc2hhZG93XG4gICAgdGhpcy5iZWx0R2Z4LmZpbGxTdHlsZSgweDBmMTcyYSwgMC4xNik7XG4gICAgdGhpcy5iZWx0R2Z4LmZpbGxSb3VuZGVkUmVjdCh4LCB5ICsgMTAsIHcsIGgsIDE4KTtcblxuICAgIC8vIE1ldGFsbGljIHJhaWxzXG4gICAgdGhpcy5iZWx0R2Z4LmZpbGxTdHlsZSgweDMzNDE1NSwgMSk7XG4gICAgdGhpcy5iZWx0R2Z4LmZpbGxSb3VuZGVkUmVjdCh4LCB5LCB3LCBoLCAxNik7XG4gICAgdGhpcy5iZWx0R2Z4LmxpbmVTdHlsZSgzLCAweDBlYTVlOSwgMC44NSk7XG4gICAgdGhpcy5iZWx0R2Z4LnN0cm9rZVJvdW5kZWRSZWN0KHgsIHksIHcsIGgsIDE2KTtcblxuICAgIC8vIElubmVyIHRyYWNrXG4gICAgdGhpcy5iZWx0R2Z4LmZpbGxTdHlsZSgweDFlMjkzYiwgMSk7XG4gICAgdGhpcy5iZWx0R2Z4LmZpbGxSb3VuZGVkUmVjdCh4ICsgOCwgeSArIDgsIHcgLSAxNiwgaCAtIDE2LCAxMCk7XG5cbiAgICAvLyBPdmVyZmxvdyBkYW5nZXIgc2Vuc29yIGF0IHJpZ2h0IGVuZFxuICAgIHRoaXMuYmVsdEdmeC5maWxsU3R5bGUoMHhmNDNmNWUsIDAuMjgpO1xuICAgIHRoaXMuYmVsdEdmeC5maWxsUm91bmRlZFJlY3QodGhpcy5iZWx0UmlnaHRYIC0gMzYsIHkgKyA4LCAzNiwgaCAtIDE2LCA4KTtcbiAgICB0aGlzLmJlbHRHZngubGluZVN0eWxlKDIsIDB4ZjQzZjVlLCAwLjgpO1xuICAgIHRoaXMuYmVsdEdmeC5zdHJva2VMaW5lU2hhcGUobmV3IFBoYXNlci5HZW9tLkxpbmUodGhpcy5iZWx0UmlnaHRYIC0gMzYsIHkgKyA4LCB0aGlzLmJlbHRSaWdodFggLSAzNiwgeSArIGggLSA4KSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCZWx0Um9sbGVycygpOiB2b2lkIHtcbiAgICB0aGlzLmJlbHRSb2xsZXJzR2Z4LmNsZWFyKCk7XG4gICAgY29uc3QgeSA9IHRoaXMuYmVsdFk7XG4gICAgY29uc3QgaGFsZkggPSB0aGlzLmJlbHRIZWlnaHQgKiAwLjI1O1xuICAgIGNvbnN0IGNvbG9yID0gdGhpcy5zcGlrZUFjdGl2ZSA/IDB4ZmI3MTg1IDogdGhpcy50b29sVGltZXJzLm92ZXJjbG9jayA+IDAgPyAweGZkZTA0NyA6IDB4MzhiZGY4O1xuICAgIHRoaXMuYmVsdFJvbGxlcnNHZngubGluZVN0eWxlKDMsIGNvbG9yLCAwLjQyKTtcblxuICAgIGZvciAobGV0IHggPSB0aGlzLmJlbHRMZWZ0WCArIHRoaXMuYmVsdFNjcm9sbE9mZnNldDsgeCA8IHRoaXMuYmVsdFJpZ2h0WCAtIDI0OyB4ICs9IDQ0KSB7XG4gICAgICB0aGlzLmJlbHRSb2xsZXJzR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5iZWx0Um9sbGVyc0dmeC5tb3ZlVG8oeCAtIDEwLCB5IC0gaGFsZkgpO1xuICAgICAgdGhpcy5iZWx0Um9sbGVyc0dmeC5saW5lVG8oeCArIDQsIHkpO1xuICAgICAgdGhpcy5iZWx0Um9sbGVyc0dmeC5saW5lVG8oeCAtIDEwLCB5ICsgaGFsZkgpO1xuICAgICAgdGhpcy5iZWx0Um9sbGVyc0dmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q3JhdGVVcmdlbmN5KGNyYXRlOiBDcmF0ZUVudGl0eSk6IHZvaWQge1xuICAgIGNyYXRlLnVyZ2VuY3lCYXIuY2xlYXIoKTtcbiAgICBpZiAoY3JhdGUuaXNDb3JydXB0ZWQgfHwgY3JhdGUuZHJhZ2dpbmcgfHwgY3JhdGUuYmVsdFByb2dyZXNzIDwgMC41NSkgcmV0dXJuO1xuICAgIGNvbnN0IHBjdCA9IFBoYXNlci5NYXRoLkNsYW1wKChjcmF0ZS5iZWx0UHJvZ3Jlc3MgLSAwLjU1KSAvIDAuNDUsIDAsIDEpO1xuICAgIGNvbnN0IGJhclcgPSA5MDtcbiAgICBjb25zdCBjb2xvciA9IHBjdCA+IDAuNjUgPyAweGY0M2Y1ZSA6IDB4ZmFjYzE1O1xuICAgIGNyYXRlLnVyZ2VuY3lCYXIuZmlsbFN0eWxlKDB4MGYxNzJhLCAwLjg1KTtcbiAgICBjcmF0ZS51cmdlbmN5QmFyLmZpbGxSb3VuZGVkUmVjdCgtYmFyVyAvIDIsIDM0LCBiYXJXLCA3LCAzKTtcbiAgICBjcmF0ZS51cmdlbmN5QmFyLmZpbGxTdHlsZShjb2xvciwgMSk7XG4gICAgY3JhdGUudXJnZW5jeUJhci5maWxsUm91bmRlZFJlY3QoLWJhclcgLyAyLCAzNCwgYmFyVyAqIHBjdCwgNywgMyk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUZXRoZXIoKTogdm9pZCB7XG4gICAgdGhpcy50ZXRoZXJHZnguY2xlYXIoKTtcbiAgICBpZiAoIXRoaXMuZHJhZ2dpbmdDcmF0ZSB8fCAhdGhpcy5ob3ZlcmVkU3RhdGlvbklkKSByZXR1cm47XG4gICAgY29uc3Qgc3QgPSB0aGlzLnN0YXRpb25zLmdldCh0aGlzLmhvdmVyZWRTdGF0aW9uSWQpO1xuICAgIGlmICghc3QgfHwgc3QuZnJvemVuKSByZXR1cm47XG4gICAgdGhpcy50ZXRoZXJHZngubGluZVN0eWxlKDQsIENPTlRBSU5FUlNbc3QuaWRdLmNvbG9yTnVtLCAwLjg1KTtcbiAgICB0aGlzLnRldGhlckdmeC5saW5lQmV0d2Vlbih0aGlzLmRyYWdnaW5nQ3JhdGUucm9vdC54LCB0aGlzLmRyYWdnaW5nQ3JhdGUucm9vdC55LCBzdC54LCBzdC55KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1R1dG9yaWFsQXJyb3coX2R0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsQXJyb3dHZnguY2xlYXIoKTtcbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnIHx8ICh0aGlzLnR1dG9yaWFsU3RlcCAhPT0gMCAmJiB0aGlzLnR1dG9yaWFsU3RlcCAhPT0gMSkpIHJldHVybjtcbiAgICBjb25zdCB0YXJnZXRJZDogQ29udGFpbmVySWQgPSB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCA/ICdzdGFjaycgOiAncXVldWUnO1xuICAgIGNvbnN0IHN0ID0gdGhpcy5zdGF0aW9ucy5nZXQodGFyZ2V0SWQpO1xuICAgIGNvbnN0IGNyYXRlID0gdGhpcy5jcmF0ZXNbMF07XG4gICAgaWYgKCFzdCB8fCAhY3JhdGUpIHJldHVybjtcblxuICAgIGNvbnN0IHB1bHNlID0gMC42NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLnRpbWUubm93ICogMC4wMDgpO1xuICAgIHRoaXMudHV0b3JpYWxBcnJvd0dmeC5saW5lU3R5bGUoNSwgQ09OVEFJTkVSU1t0YXJnZXRJZF0uY29sb3JOdW0sIHB1bHNlKTtcbiAgICB0aGlzLnR1dG9yaWFsQXJyb3dHZnguc3Ryb2tlQ2lyY2xlKHN0LngsIHN0LnksIHN0LnJpbmcucmFkaXVzICsgOCArIHB1bHNlICogNik7XG4gICAgdGhpcy50dXRvcmlhbEFycm93R2Z4LmxpbmVTdHlsZSgzLCAweDBlYTVlOSwgcHVsc2UpO1xuICAgIHRoaXMudHV0b3JpYWxBcnJvd0dmeC5saW5lQmV0d2VlbihjcmF0ZS5yb290LngsIGNyYXRlLnJvb3QueSArIDE4LCBzdC54LCBzdC55IC0gMzQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA4OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyA4ICsgTWF0aC5yYW5kb20oKSAqIDAuMztcbiAgICAgIGNvbnN0IGRvdCA9IHRoaXMuYWRkLmNpcmNsZSh4LCB5LCA1LCBjb2xvciwgMC45NSkuc2V0RGVwdGgoNjApO1xuICAgICAgY29uc3QgZGlzdCA9IDM2ICsgTWF0aC5yYW5kb20oKSAqIDI4O1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogZG90LFxuICAgICAgICB4OiB4ICsgTWF0aC5jb3MoYW5nbGUpICogZGlzdCxcbiAgICAgICAgeTogeSArIE1hdGguc2luKGFuZ2xlKSAqIGRpc3QsXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBzY2FsZTogMC4yLFxuICAgICAgICBkdXJhdGlvbjogMzgwLFxuICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gZG90LmRlc3Ryb3koKSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GbG9hdGluZ1RleHQoeDogbnVtYmVyLCB5OiBudW1iZXIsIHRleHQ6IHN0cmluZywgY29sb3JIZXg6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIHRleHQsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiBjb2xvckhleCxcbiAgICAgICAgcGFkZGluZzogeyB4OiAxMCwgeTogNCB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDY1KTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBsYWJlbCxcbiAgICAgIHk6IHkgLSA0NCxcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDEwNTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiBsYWJlbC5kZXN0cm95KCksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGRlc3Ryb3lDcmF0ZShjcmF0ZTogQ3JhdGVFbnRpdHkpOiB2b2lkIHtcbiAgICBjb25zdCBpZHggPSB0aGlzLmNyYXRlcy5pbmRleE9mKGNyYXRlKTtcbiAgICBpZiAoaWR4ICE9PSAtMSkgdGhpcy5jcmF0ZXMuc3BsaWNlKGlkeCwgMSk7XG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRDcmF0ZUlkID09PSBjcmF0ZS5pZCkgdGhpcy5zZWxlY3RlZENyYXRlSWQgPSBudWxsO1xuICAgIGlmICh0aGlzLmRyYWdnaW5nQ3JhdGUgPT09IGNyYXRlKSB0aGlzLmRyYWdnaW5nQ3JhdGUgPSBudWxsO1xuICAgIGNyYXRlLnJvb3QuZGVzdHJveSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckFsbENyYXRlcygpOiB2b2lkIHtcbiAgICB3aGlsZSAodGhpcy5jcmF0ZXMubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY3JhdGVzLnBvcCgpITtcbiAgICAgIGMucm9vdC5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuc2VsZWN0ZWRDcmF0ZUlkID0gbnVsbDtcbiAgICB0aGlzLmRyYWdnaW5nQ3JhdGUgPSBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhclN0YXRpb25zKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGlvbnMuZm9yRWFjaCgoc3QpID0+IHN0LnJvb3QuZGVzdHJveSgpKTtcbiAgICB0aGlzLnN0YXRpb25zLmNsZWFyKCk7XG4gIH1cblxuICBwcml2YXRlIGdldEZyb3plbkNvbnRhaW5lcnMoKTogQ29udGFpbmVySWRbXSB7XG4gICAgY29uc3QgbGlzdDogQ29udGFpbmVySWRbXSA9IFtdO1xuICAgIHRoaXMuc3RhdGlvbnMuZm9yRWFjaCgoc3QpID0+IHtcbiAgICAgIGlmIChzdC5mcm96ZW4pIGxpc3QucHVzaChzdC5pZCk7XG4gICAgfSk7XG4gICAgcmV0dXJuIGxpc3Q7XG4gIH1cblxuICBwcml2YXRlIGVtaXRIdWQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmhvb2tzKSByZXR1cm47XG4gICAgY29uc3Qgc2F2ZSA9IHRoaXMuaG9va3MuZ2V0U2F2ZSgpO1xuICAgIHRoaXMuaG9va3Mub25IdWRVcGRhdGUoe1xuICAgICAgc2hpZnROdW1iZXI6IHRoaXMuY3VycmVudFNoaWZ0Q2ZnLnNoaWZ0TnVtYmVyLFxuICAgICAgaXNFbmRsZXNzOiBCb29sZWFuKHRoaXMuY3VycmVudFNoaWZ0Q2ZnLmlzRW5kbGVzcyksXG4gICAgICBzb3J0ZWRDb3VudDogdGhpcy5zb3J0ZWRDb3VudCxcbiAgICAgIHRhcmdldENvdW50OiB0aGlzLmN1cnJlbnRTaGlmdENmZy50YXJnZXRXb3JrbG9hZHMsXG4gICAgICBlcDogc2F2ZS5lcCxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBsYXRlbmN5OiB0aGlzLmxhdGVuY3ksXG4gICAgICBzcGlrZUFjdGl2ZTogdGhpcy5zcGlrZUFjdGl2ZSxcbiAgICAgIHRvb2xzVW5sb2NrZWQ6IHRoaXMuY3VycmVudFNoaWZ0Q2ZnLnRvb2xzVW5sb2NrZWQsXG4gICAgICB0b29sQ2hhcmdlczogeyAuLi50aGlzLnRvb2xDaGFyZ2VzIH0sXG4gICAgICB0b29sQWN0aXZlVGltZXJzOiB7IC4uLnRoaXMudG9vbFRpbWVycyB9LFxuICAgICAgYW55RnJvemVuOiB0aGlzLmdldEZyb3plbkNvbnRhaW5lcnMoKS5sZW5ndGggPiAwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTbmFwc2hvdCB7XG4gICAgY29uc3Qgc2F2ZSA9IHRoaXMuaG9va3MgPyB0aGlzLmhvb2tzLmdldFNhdmUoKSA6IHsgZXA6IDAgfTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlblN0YXRlLFxuICAgICAgc2NvcmU6IHRoaXMuc29ydGVkQ291bnQgKiAxMDAgKyB0aGlzLnNoaWZ0RXBFYXJuZWQsXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgTWF0aC5yb3VuZCgxMDAgLSB0aGlzLmxhdGVuY3kpKSxcbiAgICAgIHNoaWZ0OiB0aGlzLmN1cnJlbnRTaGlmdENmZy5zaGlmdE51bWJlcixcbiAgICAgIGlzRW5kbGVzczogQm9vbGVhbih0aGlzLmN1cnJlbnRTaGlmdENmZy5pc0VuZGxlc3MpLFxuICAgICAgbGF0ZW5jeTogTWF0aC5yb3VuZCh0aGlzLmxhdGVuY3kpLFxuICAgICAgZXA6IHNhdmUuZXAsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgc29ydGVkQ291bnQ6IHRoaXMuc29ydGVkQ291bnQsXG4gICAgICB0YXJnZXRDb3VudDogdGhpcy5jdXJyZW50U2hpZnRDZmcudGFyZ2V0V29ya2xvYWRzLFxuICAgICAgcGF1c2VkOiB0aGlzLnBhdXNlZCxcbiAgICAgIGZyb3plbkNvbnRhaW5lcnM6IHRoaXMuZ2V0RnJvemVuQ29udGFpbmVycygpLFxuICAgICAgYWN0aXZlQ3JhdGVzOiB0aGlzLmNyYXRlcy5sZW5ndGgsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQodGhpcy52aWV3VyAqIDAuNSksXG4gICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5iZWx0WSksXG4gICAgICAgIHNlbGVjdGVkQ3JhdGVJZDogdGhpcy5zZWxlY3RlZENyYXRlSWQsXG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDT05UQUlORVJTLCBDT05UQUlORVJfT1JERVIsIFNISUZUUywgVVBHUkFERVMgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgR3VpZGVNb2RhbENvbnRlbnQsIFNhdmVEYXRhLCBTaGlmdFJlc3VsdCwgVG9vbElkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0U2hpZnQ6IChzaGlmdE51bWJlcjogbnVtYmVyLCBpc0VuZGxlc3M/OiBib29sZWFuKSA9PiB2b2lkO1xuICBvblRyaWdnZXJUb29sOiAodG9vbDogVG9vbElkKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG4gIG9uUGF1c2VUb2dnbGU6IChwYXVzZWQ6IGJvb2xlYW4pID0+IHZvaWQ7XG4gIG9uR3VpZGVEaXNtaXNzOiAoKSA9PiB2b2lkO1xuICBvbkJ1eVVwZ3JhZGU6ICh1cGdyYWRlSWQ6ICdiZWx0cycgfCAnY2FwYWNpdG9yJyB8ICdkcm9uZScgfCAnZW5kbGVzcycpID0+IHZvaWQ7XG4gIG9uUmVzdGFydFNoaWZ0OiAoKSA9PiB2b2lkO1xuICBvblJldHVyblRpdGxlOiAoKSA9PiB2b2lkO1xuICBvbkJ1dHRvbkNsaWNrU2Z4OiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZFVwZGF0ZURhdGEge1xuICBzaGlmdE51bWJlcjogbnVtYmVyO1xuICBpc0VuZGxlc3M6IGJvb2xlYW47XG4gIHNvcnRlZENvdW50OiBudW1iZXI7XG4gIHRhcmdldENvdW50OiBudW1iZXI7XG4gIGVwOiBudW1iZXI7XG4gIHN0cmVhazogbnVtYmVyO1xuICBsYXRlbmN5OiBudW1iZXI7XG4gIHNwaWtlQWN0aXZlOiBib29sZWFuO1xuICB0b29sc1VubG9ja2VkOiBUb29sSWRbXTtcbiAgdG9vbENoYXJnZXM6IFJlY29yZDxUb29sSWQsIG51bWJlcj47XG4gIHRvb2xBY3RpdmVUaW1lcnM6IFJlY29yZDxUb29sSWQsIG51bWJlcj47XG4gIGFueUZyb3plbjogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIFdhcmVob3VzZVVJIHtcbiAgcHJpdmF0ZSBjYWxsYmFja3M6IFVJQ2FsbGJhY2tzO1xuICBwcml2YXRlIGlzVG91Y2ggPSBmYWxzZTtcblxuICAvLyBET00gZWxlbWVudHNcbiAgcHJpdmF0ZSBodWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgcHJpdmF0ZSBodWRCb3R0b20gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJvdHRvbScpITtcbiAgcHJpdmF0ZSBodWRTaGlmdExhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zaGlmdC1sYWJlbCcpITtcbiAgcHJpdmF0ZSBodWRQcm9ncmVzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHJvZ3Jlc3MnKSE7XG4gIHByaXZhdGUgaHVkRXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWVwJykhO1xuICBwcml2YXRlIGh1ZFN0cmVhayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrJykhO1xuICBwcml2YXRlIGh1ZEJpZ29CYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmlnby1iYWRnZScpITtcbiAgcHJpdmF0ZSBsYXRlbmN5RmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsYXRlbmN5LWZpbGwnKSE7XG4gIHByaXZhdGUgc3Bpa2VCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3Bpa2UtYmFubmVyJykhO1xuICBwcml2YXRlIHR1dG9yaWFsQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWJhbm5lcicpITtcbiAgcHJpdmF0ZSB0dXRTdGVwQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtYmFkZ2UnKSE7XG4gIHByaXZhdGUgdHV0U3RlcFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtdGV4dCcpITtcblxuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSE7XG4gIHByaXZhdGUgYnRuUGF1c2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhdXNlJykhO1xuICBwcml2YXRlIGJ0bkNoZWF0U2hlZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNoZWF0c2hlZXQnKSE7XG5cbiAgcHJpdmF0ZSB0b29sQnV0dG9uczogUmVjb3JkPFRvb2xJZCwgSFRNTEJ1dHRvbkVsZW1lbnQ+ID0ge1xuICAgIHN3ZWVwOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbC1zd2VlcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIG92ZXJjbG9jazogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2wtb3ZlcmNsb2NrJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgZHJvbmU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29sLWRyb25lJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gIH07XG4gIHByaXZhdGUgdG9vbFN0YXR1c0VsczogUmVjb3JkPFRvb2xJZCwgSFRNTEVsZW1lbnQ+ID0ge1xuICAgIHN3ZWVwOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbC1zd2VlcC1zdGF0dXMnKSEsXG4gICAgb3ZlcmNsb2NrOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbC1vdmVyY2xvY2stc3RhdHVzJykhLFxuICAgIGRyb25lOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbC1kcm9uZS1zdGF0dXMnKSEsXG4gIH07XG5cbiAgcHJpdmF0ZSBvdmVybGF5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3ZlcmxheS10aXRsZScpITtcbiAgcHJpdmF0ZSBidG5TdGFydEdhbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LWdhbWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydEVuZGxlc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LWVuZGxlc3MnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5UaXRsZUd1aWRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10aXRsZS1ndWlkZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgb3ZlcmxheUd1aWRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktZ3VpZGUnKSE7XG4gIHByaXZhdGUgZ3VpZGVLaWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3VpZGUta2lja2VyJykhO1xuICBwcml2YXRlIGd1aWRlVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3VpZGUtdGl0bGUnKSE7XG4gIHByaXZhdGUgZ3VpZGVCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLWJvZHknKSE7XG4gIHByaXZhdGUgZ3VpZGVFeGFtcGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLWV4YW1wbGUnKSE7XG4gIHByaXZhdGUgYnRuR3VpZGVPayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ3VpZGUtb2snKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG92ZXJsYXlDaGVhdFNoZWV0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktY2hlYXRzaGVldCcpITtcbiAgcHJpdmF0ZSBjaGVhdEdyaWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2hlYXQtZ3JpZCcpITtcbiAgcHJpdmF0ZSBidG5DbG9zZUNoZWF0U2hlZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWNoZWF0c2hlZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0U2hpZnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQtc2hpZnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBjb250cm9sc0hlbHBUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnRyb2xzLWhlbHAtdGV4dCcpITtcblxuICBwcml2YXRlIG92ZXJsYXlTaG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktc2hvcCcpITtcbiAgcHJpdmF0ZSBzaG9wS2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nob3Ata2lja2VyJykhO1xuICBwcml2YXRlIHNob3BUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaG9wLXRpdGxlJykhO1xuICBwcml2YXRlIHNob3BSYW5rTWVkYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hvcC1yYW5rLW1lZGFsJykhO1xuICBwcml2YXRlIHNob3BTdGF0QWNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nob3Atc3RhdC1hY2MnKSE7XG4gIHByaXZhdGUgc2hvcFN0YXRMYXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hvcC1zdGF0LWxhdCcpITtcbiAgcHJpdmF0ZSBzaG9wU3RhdEVwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nob3Atc3RhdC1lcCcpITtcbiAgcHJpdmF0ZSBzaG9wR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaG9wLWdyaWQnKSE7XG4gIHByaXZhdGUgYnRuTmV4dFNoaWZ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LXNoaWZ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU2hvcEVuZGxlc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNob3AtZW5kbGVzcycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgb3ZlcmxheUdhbWVPdmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktZ2FtZW92ZXInKSE7XG4gIHByaXZhdGUgZ2FtZU92ZXJUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci10aXRsZScpITtcbiAgcHJpdmF0ZSBnYW1lT3ZlckJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItYm9keScpITtcbiAgcHJpdmF0ZSBidG5HYW1lT3ZlclJldHJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nYW1lb3Zlci1yZXRyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkdhbWVPdmVyVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdhbWVvdmVyLXRpdGxlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjaGVhdE9wZW5lZEZyb21UaXRsZSA9IGZhbHNlO1xuICBwcml2YXRlIHBlbmRpbmdOZXh0U2hpZnQgPSAyO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogVUlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLmlzVG91Y2ggPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPz8gZmFsc2U7XG4gICAgdGhpcy5jb250cm9sc0hlbHBUZXh0LnRleHRDb250ZW50ID0gdGhpcy5pc1RvdWNoXG4gICAgICA/ICdEcmFnIGNyYXRlcyBpbnRvIGNvbnRhaW5lcnMgKG9yIHRhcCBhIGNyYXRlLCB0aGVuIHRhcCBhIGNvbnRhaW5lcikuIFRhcCB0b29scyBhdCB0aGUgYm90dG9tLidcbiAgICAgIDogJ0RyYWcgY3JhdGVzIGludG8gY29udGFpbmVycyAob3IgY2xpY2sgYSBjcmF0ZSwgdGhlbiBjbGljayBhIGNvbnRhaW5lcikuIEtleXMgMSAvIDIgLyAzIGFjdGl2YXRlIHRvb2xzLic7XG4gICAgdGhpcy5wb3B1bGF0ZUNoZWF0U2hlZXQoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0R2FtZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQnV0dG9uQ2xpY2tTZngoKTtcbiAgICAgIGNvbnN0IHNoaWZ0ID0gTnVtYmVyKHRoaXMuYnRuU3RhcnRHYW1lLmRhdGFzZXQuc2hpZnQgfHwgJzEnKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhcnRTaGlmdChzaGlmdCwgZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TdGFydEVuZGxlc3MuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkJ1dHRvbkNsaWNrU2Z4KCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0U2hpZnQoMCwgdHJ1ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blRpdGxlR3VpZGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkJ1dHRvbkNsaWNrU2Z4KCk7XG4gICAgICB0aGlzLmNoZWF0T3BlbmVkRnJvbVRpdGxlID0gdHJ1ZTtcbiAgICAgIHRoaXMuYnRuUmVzdGFydFNoaWZ0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5idG5DbG9zZUNoZWF0U2hlZXQudGV4dENvbnRlbnQgPSAnQ2xvc2UnO1xuICAgICAgdGhpcy5vdmVybGF5Q2hlYXRTaGVldC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ2hlYXRTaGVldC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQnV0dG9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMub3BlbkNoZWF0U2hlZXRJbkdhbWUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkJ1dHRvbkNsaWNrU2Z4KCk7XG4gICAgICB0aGlzLm9wZW5DaGVhdFNoZWV0SW5HYW1lKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNsb3NlQ2hlYXRTaGVldC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQnV0dG9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMub3ZlcmxheUNoZWF0U2hlZXQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBpZiAoIXRoaXMuY2hlYXRPcGVuZWRGcm9tVGl0bGUpIHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25QYXVzZVRvZ2dsZShmYWxzZSk7XG4gICAgICB9XG4gICAgICB0aGlzLmNoZWF0T3BlbmVkRnJvbVRpdGxlID0gZmFsc2U7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc3RhcnRTaGlmdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQnV0dG9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMub3ZlcmxheUNoZWF0U2hlZXQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblJlc3RhcnRTaGlmdCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKG11dGVkKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR3VpZGVPay5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQnV0dG9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMub3ZlcmxheUd1aWRlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25HdWlkZURpc21pc3MoKTtcbiAgICB9KTtcblxuICAgIChbJ3N3ZWVwJywgJ292ZXJjbG9jaycsICdkcm9uZSddIGFzIFRvb2xJZFtdKS5mb3JFYWNoKCh0b29sKSA9PiB7XG4gICAgICB0aGlzLnRvb2xCdXR0b25zW3Rvb2xdLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblRyaWdnZXJUb29sKHRvb2wpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk5leHRTaGlmdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQnV0dG9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMub3ZlcmxheVNob3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0U2hpZnQodGhpcy5wZW5kaW5nTmV4dFNoaWZ0LCBmYWxzZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blNob3BFbmRsZXNzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25CdXR0b25DbGlja1NmeCgpO1xuICAgICAgdGhpcy5vdmVybGF5U2hvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhcnRTaGlmdCgwLCB0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2FtZU92ZXJSZXRyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQnV0dG9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMub3ZlcmxheUdhbWVPdmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25SZXN0YXJ0U2hpZnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2FtZU92ZXJUaXRsZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQnV0dG9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMub3ZlcmxheUdhbWVPdmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25SZXR1cm5UaXRsZSgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIG9wZW5DaGVhdFNoZWV0SW5HYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuY2hlYXRPcGVuZWRGcm9tVGl0bGUgPSBmYWxzZTtcbiAgICB0aGlzLmJ0blJlc3RhcnRTaGlmdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJ0bkNsb3NlQ2hlYXRTaGVldC50ZXh0Q29udGVudCA9ICdSZXN1bWUnO1xuICAgIHRoaXMub3ZlcmxheUNoZWF0U2hlZXQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25QYXVzZVRvZ2dsZSh0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZUFsbE1vZGFscygpOiB2b2lkIHtcbiAgICB0aGlzLm92ZXJsYXlHdWlkZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm92ZXJsYXlDaGVhdFNoZWV0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMub3ZlcmxheVNob3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5vdmVybGF5R2FtZU92ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlTXV0ZUxhYmVsKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ1NGWCc7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RpdGxlKHNhdmU6IFNhdmVEYXRhKTogdm9pZCB7XG4gICAgdGhpcy5jbG9zZUFsbE1vZGFscygpO1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQm90dG9tLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zcGlrZUJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcblxuICAgIGNvbnN0IG5leHRTaGlmdCA9IE1hdGgubWluKDUsIE1hdGgubWF4KDEsIHNhdmUuY3VycmVudFNoaWZ0KSk7XG4gICAgdGhpcy5idG5TdGFydEdhbWUuZGF0YXNldC5zaGlmdCA9IFN0cmluZyhuZXh0U2hpZnQpO1xuICAgIHRoaXMuYnRuU3RhcnRHYW1lLnRleHRDb250ZW50ID1cbiAgICAgIHNhdmUuaGlnaGVzdFNoaWZ0Q29tcGxldGVkID4gMCA/IGBQbGF5IFNoaWZ0ICR7bmV4dFNoaWZ0fWAgOiAnU3RhcnQgU2hpZnQgMSc7XG5cbiAgICBpZiAoc2F2ZS51cGdyYWRlcy5lbmRsZXNzVW5sb2NrZWQgfHwgc2F2ZS5oaWdoZXN0U2hpZnRDb21wbGV0ZWQgPj0gNSkge1xuICAgICAgdGhpcy5idG5TdGFydEVuZGxlc3MuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnRuU3RhcnRFbmRsZXNzLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIHRoaXMub3ZlcmxheVRpdGxlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dQbGF5aW5nKCk6IHZvaWQge1xuICAgIHRoaXMub3ZlcmxheVRpdGxlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMub3ZlcmxheVNob3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5vdmVybGF5R2FtZU92ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd1R1dG9yaWFsQmFubmVyKGJhZGdlOiBzdHJpbmcgfCBudWxsLCB0ZXh0OiBzdHJpbmcgfCBudWxsKTogdm9pZCB7XG4gICAgaWYgKCFiYWRnZSB8fCAhdGV4dCkge1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy50dXRTdGVwQmFkZ2UudGV4dENvbnRlbnQgPSBiYWRnZTtcbiAgICB0aGlzLnR1dFN0ZXBUZXh0LnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dHdWlkZU1vZGFsKGd1aWRlOiBHdWlkZU1vZGFsQ29udGVudCk6IHZvaWQge1xuICAgIHRoaXMuZ3VpZGVLaWNrZXIudGV4dENvbnRlbnQgPSBndWlkZS5raWNrZXI7XG4gICAgdGhpcy5ndWlkZVRpdGxlLnRleHRDb250ZW50ID0gZ3VpZGUudGl0bGU7XG4gICAgdGhpcy5ndWlkZUJvZHkudGV4dENvbnRlbnQgPSBndWlkZS5ib2R5O1xuICAgIHRoaXMuZ3VpZGVFeGFtcGxlLnRleHRDb250ZW50ID0gZ3VpZGUuZXhhbXBsZTtcbiAgICB0aGlzLm92ZXJsYXlHdWlkZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVIdWQoZGF0YTogSHVkVXBkYXRlRGF0YSk6IHZvaWQge1xuICAgIHRoaXMuaHVkU2hpZnRMYWJlbC50ZXh0Q29udGVudCA9IGRhdGEuaXNFbmRsZXNzID8gJ0VORExFU1MnIDogYFNISUZUICR7ZGF0YS5zaGlmdE51bWJlcn1gO1xuICAgIHRoaXMuaHVkUHJvZ3Jlc3MudGV4dENvbnRlbnQgPSBkYXRhLmlzRW5kbGVzc1xuICAgICAgPyBgJHtkYXRhLnNvcnRlZENvdW50fSBTb3J0ZWRgXG4gICAgICA6IGAke2RhdGEuc29ydGVkQ291bnR9IC8gJHtkYXRhLnRhcmdldENvdW50fWA7XG4gICAgdGhpcy5odWRFcC50ZXh0Q29udGVudCA9IFN0cmluZyhkYXRhLmVwKTtcbiAgICB0aGlzLmh1ZFN0cmVhay50ZXh0Q29udGVudCA9IGAke2RhdGEuc3RyZWFrfXhgO1xuXG4gICAgY29uc3QgbGF0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKGRhdGEubGF0ZW5jeSkpKTtcbiAgICB0aGlzLmxhdGVuY3lGaWxsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoNCwgbGF0KX0lYDtcblxuICAgIGlmIChsYXQgPCA0MCkge1xuICAgICAgdGhpcy5sYXRlbmN5RmlsbC5zdHlsZS5iYWNrZ3JvdW5kID0gJ2xpbmVhci1ncmFkaWVudCg5MGRlZywgIzE2YTM0YSwgIzRhZGU4MCknO1xuICAgICAgdGhpcy5odWRCaWdvQmFkZ2Uuc3R5bGUuYmFja2dyb3VuZCA9ICcjMTZhMzRhJztcbiAgICAgIHRoaXMuaHVkQmlnb0JhZGdlLnRleHRDb250ZW50ID0gYE8oMSkgR1JFRU4gXHUwMEI3ICR7bGF0fSVgO1xuICAgIH0gZWxzZSBpZiAobGF0IDwgNzApIHtcbiAgICAgIHRoaXMubGF0ZW5jeUZpbGwuc3R5bGUuYmFja2dyb3VuZCA9ICdsaW5lYXItZ3JhZGllbnQoOTBkZWcsICNlYWIzMDgsICNmYWNjMTUpJztcbiAgICAgIHRoaXMuaHVkQmlnb0JhZGdlLnN0eWxlLmJhY2tncm91bmQgPSAnI2NhOGEwNCc7XG4gICAgICB0aGlzLmh1ZEJpZ29CYWRnZS50ZXh0Q29udGVudCA9IGBPKGxvZyBuKSBXQVJOIFx1MDBCNyAke2xhdH0lYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sYXRlbmN5RmlsbC5zdHlsZS5iYWNrZ3JvdW5kID0gJ2xpbmVhci1ncmFkaWVudCg5MGRlZywgI2Y5NzMxNiwgI2Y0M2Y1ZSknO1xuICAgICAgdGhpcy5odWRCaWdvQmFkZ2Uuc3R5bGUuYmFja2dyb3VuZCA9ICcjZTExZDQ4JztcbiAgICAgIHRoaXMuaHVkQmlnb0JhZGdlLnRleHRDb250ZW50ID0gYE8oblx1MDBCMikgSElHSCBcdTAwQjcgJHtsYXR9JWA7XG4gICAgfVxuXG4gICAgaWYgKGRhdGEuc3Bpa2VBY3RpdmUpIHtcbiAgICAgIHRoaXMuc3Bpa2VCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3Bpa2VCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHRvb2wgYmVsdFxuICAgIGxldCBhbnlUb29sVmlzaWJsZSA9IGZhbHNlO1xuICAgIChbJ3N3ZWVwJywgJ292ZXJjbG9jaycsICdkcm9uZSddIGFzIFRvb2xJZFtdKS5mb3JFYWNoKCh0b29sKSA9PiB7XG4gICAgICBjb25zdCBidG4gPSB0aGlzLnRvb2xCdXR0b25zW3Rvb2xdO1xuICAgICAgY29uc3Qgc3RhdHVzID0gdGhpcy50b29sU3RhdHVzRWxzW3Rvb2xdO1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSBkYXRhLnRvb2xzVW5sb2NrZWQuaW5jbHVkZXModG9vbCk7XG4gICAgICBpZiAoIXVubG9ja2VkKSB7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgYW55VG9vbFZpc2libGUgPSB0cnVlO1xuICAgICAgYnRuLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgY29uc3QgY2hhcmdlcyA9IGRhdGEudG9vbENoYXJnZXNbdG9vbF07XG4gICAgICBjb25zdCB0aW1lciA9IGRhdGEudG9vbEFjdGl2ZVRpbWVyc1t0b29sXTtcblxuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZS1ib29zdCcsIHRpbWVyID4gMCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgndXJnZW50LWdsb3cnLCB0b29sID09PSAnc3dlZXAnICYmIGRhdGEuYW55RnJvemVuICYmIGNoYXJnZXMgPiAwKTtcblxuICAgICAgaWYgKHRpbWVyID4gMCkge1xuICAgICAgICBzdGF0dXMudGV4dENvbnRlbnQgPSBgQWN0aXZlICR7TWF0aC5jZWlsKHRpbWVyKX1zYDtcbiAgICAgICAgYnRuLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHN0YXR1cy50ZXh0Q29udGVudCA9IGNoYXJnZXMgPiAwID8gYENoYXJnZXM6ICR7Y2hhcmdlc31gIDogJ0VtcHR5JztcbiAgICAgICAgYnRuLmRpc2FibGVkID0gY2hhcmdlcyA8PSAwO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWFueVRvb2xWaXNpYmxlKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93U2hpZnRDb21wbGV0ZShyZXN1bHQ6IFNoaWZ0UmVzdWx0LCBzYXZlOiBTYXZlRGF0YSk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zcGlrZUJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcblxuICAgIHRoaXMuc2hvcEtpY2tlci50ZXh0Q29udGVudCA9IGBTaGlmdCAke3Jlc3VsdC5zaGlmdE51bWJlcn0gQ29tcGxldGUhICske3Jlc3VsdC5lcEVhcm5lZH0gRVBgO1xuICAgIHRoaXMuc2hvcFRpdGxlLnRleHRDb250ZW50ID1cbiAgICAgIHJlc3VsdC5zaGlmdE51bWJlciA+PSBTSElGVFMubGVuZ3RoXG4gICAgICAgID8gJ01hc3RlciBBcmNoaXRlY3QgUmV2aWV3ICYgVXBncmFkZXMnXG4gICAgICAgIDogYFNoaWZ0ICR7cmVzdWx0LnNoaWZ0TnVtYmVyfSBSYW5rIFJldmlldyAmIFNob3BgO1xuXG4gICAgdGhpcy5zaG9wUmFua01lZGFsLnRleHRDb250ZW50ID0gcmVzdWx0LnJhbms7XG4gICAgdGhpcy5zaG9wUmFua01lZGFsLmNsYXNzTmFtZSA9IGByYW5rLW1lZGFsIHJhbmstJHtyZXN1bHQucmFua31gO1xuICAgIHRoaXMuc2hvcFN0YXRBY2MudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHJlc3VsdC5hY2N1cmFjeSl9JWA7XG4gICAgdGhpcy5zaG9wU3RhdExhdC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQocmVzdWx0LmF2Z0xhdGVuY3kpfSVgO1xuICAgIHRoaXMuc2hvcFN0YXRFcC50ZXh0Q29udGVudCA9IGAke3NhdmUuZXB9IEVQYDtcblxuICAgIHRoaXMucGVuZGluZ05leHRTaGlmdCA9IHJlc3VsdC5zaGlmdE51bWJlciA8IFNISUZUUy5sZW5ndGggPyByZXN1bHQuc2hpZnROdW1iZXIgKyAxIDogNTtcbiAgICB0aGlzLmJ0bk5leHRTaGlmdC50ZXh0Q29udGVudCA9XG4gICAgICByZXN1bHQuc2hpZnROdW1iZXIgPCBTSElGVFMubGVuZ3RoXG4gICAgICAgID8gYFN0YXJ0IFNoaWZ0ICR7dGhpcy5wZW5kaW5nTmV4dFNoaWZ0fWBcbiAgICAgICAgOiAnUmVwbGF5IFNoaWZ0IDUnO1xuXG4gICAgaWYgKHNhdmUudXBncmFkZXMuZW5kbGVzc1VubG9ja2VkIHx8IHNhdmUuaGlnaGVzdFNoaWZ0Q29tcGxldGVkID49IDUpIHtcbiAgICAgIHRoaXMuYnRuU2hvcEVuZGxlc3MuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnRuU2hvcEVuZGxlc3MuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJTaG9wQ2FyZHMoc2F2ZSk7XG4gICAgdGhpcy5vdmVybGF5U2hvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJTaG9wQ2FyZHMoc2F2ZTogU2F2ZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLnNob3BTdGF0RXAudGV4dENvbnRlbnQgPSBgJHtzYXZlLmVwfSBFUGA7XG4gICAgaWYgKHNhdmUudXBncmFkZXMuZW5kbGVzc1VubG9ja2VkIHx8IHNhdmUuaGlnaGVzdFNoaWZ0Q29tcGxldGVkID49IDUpIHtcbiAgICAgIHRoaXMuYnRuU2hvcEVuZGxlc3MuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5zaG9wR3JpZC5pbm5lckhUTUwgPSAnJztcbiAgICBVUEdSQURFUy5mb3JFYWNoKCh1KSA9PiB7XG4gICAgICBjb25zdCBsZXZlbCA9XG4gICAgICAgIHUuaWQgPT09ICdlbmRsZXNzJ1xuICAgICAgICAgID8gc2F2ZS51cGdyYWRlcy5lbmRsZXNzVW5sb2NrZWRcbiAgICAgICAgICAgID8gMVxuICAgICAgICAgICAgOiAwXG4gICAgICAgICAgOiBzYXZlLnVwZ3JhZGVzW3UuaWRdO1xuICAgICAgY29uc3QgbWF4ZWQgPSBsZXZlbCA+PSB1Lm1heExldmVsO1xuICAgICAgY29uc3QgY29zdCA9IG1heGVkID8gMCA6IHUuY29zdHNbbGV2ZWxdO1xuICAgICAgY29uc3QgY2FuQWZmb3JkID0gIW1heGVkICYmIHNhdmUuZXAgPj0gY29zdDtcblxuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAnc2hvcC1jYXJkJztcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzaG9wLWNhcmQtaGVhZFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzaG9wLWNhcmQtdGl0bGVcIj4ke3UudGl0bGV9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzaG9wLWNhcmQtbHZsXCI+JHttYXhlZCA/ICdNQVhFRCcgOiBgTHYgJHtsZXZlbH0vJHt1Lm1heExldmVsfWB9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzaG9wLWNhcmQtZGVzY1wiPiR7dS5kZXNjcmlwdGlvbn08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBjb25zdCBidXlCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ1eUJ0bi5jbGFzc05hbWUgPSBtYXhlZCA/ICdidG4gYnRuLWxpZ2h0LXNlY29uZGFyeScgOiAnYnRuIGJ0bi1wcmltYXJ5JztcbiAgICAgIGJ1eUJ0bi5zdHlsZS5taW5IZWlnaHQgPSAnNDBweCc7XG4gICAgICBidXlCdG4uc3R5bGUuZm9udFNpemUgPSAnMTRweCc7XG4gICAgICBidXlCdG4uc3R5bGUucGFkZGluZyA9ICc2cHggMTJweCc7XG4gICAgICBidXlCdG4udGV4dENvbnRlbnQgPSBtYXhlZCA/ICdVbmxvY2tlZCcgOiBgVXBncmFkZSAoJHtjb3N0fSBFUClgO1xuICAgICAgYnV5QnRuLmRpc2FibGVkID0gIWNhbkFmZm9yZDtcbiAgICAgIGJ1eUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25CdXlVcGdyYWRlKHUuaWQpO1xuICAgICAgfSk7XG5cbiAgICAgIGNhcmQuYXBwZW5kQ2hpbGQoYnV5QnRuKTtcbiAgICAgIHRoaXMuc2hvcEdyaWQuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0dhbWVPdmVyKGlzRW5kbGVzczogYm9vbGVhbiwgc29ydGVkQ291bnQ6IG51bWJlciwgYmVzdEVuZGxlc3M6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zcGlrZUJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBpZiAoaXNFbmRsZXNzKSB7XG4gICAgICB0aGlzLmdhbWVPdmVyVGl0bGUudGV4dENvbnRlbnQgPSBgU3RyZXNzIFRlc3QgQ29tcGxldGU6ICR7c29ydGVkQ291bnR9IFNvcnRlZCFgO1xuICAgICAgdGhpcy5nYW1lT3ZlckJvZHkudGV4dENvbnRlbnQgPSBgU3lzdGVtIGxhdGVuY3kgaGl0IDEwMCUgdW5kZXIgcGVhayBsb2FkLiBCZXN0IEVuZGxlc3MgcmVjb3JkOiAke2Jlc3RFbmRsZXNzfSB3b3JrbG9hZHMgc29ydGVkLmA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZ2FtZU92ZXJUaXRsZS50ZXh0Q29udGVudCA9ICdTeXN0ZW0gTGF0ZW5jeSBPdmVybG9hZCEnO1xuICAgICAgdGhpcy5nYW1lT3ZlckJvZHkudGV4dENvbnRlbnQgPVxuICAgICAgICAnTGF0ZW5jeSByZWFjaGVkIDEwMCUhIFRvbyBtYW55IGNyYXRlcyB3YWl0ZWQgb24gdGhlIGNvbnZleW9yIG9yIGxhbmRlZCBpbiBzbG93IE8obikgY29udGFpbmVycy4nO1xuICAgIH1cbiAgICB0aGlzLm92ZXJsYXlHYW1lT3Zlci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9wdWxhdGVDaGVhdFNoZWV0KCk6IHZvaWQge1xuICAgIHRoaXMuY2hlYXRHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIENPTlRBSU5FUl9PUkRFUi5mb3JFYWNoKChpZCkgPT4ge1xuICAgICAgY29uc3QgYyA9IENPTlRBSU5FUlNbaWRdO1xuICAgICAgY29uc3QgaXRlbSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgaXRlbS5jbGFzc05hbWUgPSAnY2hlYXQtaXRlbSc7XG4gICAgICBpdGVtLnN0eWxlLmJvcmRlckNvbG9yID0gYy5jb2xvckhleDtcbiAgICAgIGl0ZW0uaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2hlYXQtaGVhZFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hlYXQtbmFtZVwiPiR7Yy5uYW1lfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNoZWF0LWJpZ29cIiBzdHlsZT1cImJhY2tncm91bmQ6JHtjLmNvbG9ySGV4fTtcIj4ke2MuYmlnT308L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2hlYXQtZGVzY1wiPiR7Yy5wbGFpbkV4cGxhbmF0aW9ufTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2hlYXQtZXhcIj4ke2MucmVhbFdvcmxkRXhhbXBsZX08L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLmNoZWF0R3JpZC5hcHBlbmRDaGlsZChpdGVtKTtcbiAgICB9KTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUNFWixNQUFNLGFBQWdEO0FBQUEsSUFDM0QsT0FBTztBQUFBLE1BQ0wsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsU0FBUztBQUFBLE1BQ1Qsa0JBQ0U7QUFBQSxNQUNGLGtCQUFrQjtBQUFBLE1BQ2xCLFdBQVc7QUFBQSxNQUNYLFlBQVk7QUFBQSxNQUNaLFdBQVc7QUFBQSxNQUNYLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQSxPQUFPO0FBQUEsTUFDTCxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixTQUFTO0FBQUEsTUFDVCxrQkFDRTtBQUFBLE1BQ0Ysa0JBQWtCO0FBQUEsTUFDbEIsV0FBVztBQUFBLE1BQ1gsWUFBWTtBQUFBLE1BQ1osV0FBVztBQUFBLE1BQ1gsWUFBWTtBQUFBLElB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
