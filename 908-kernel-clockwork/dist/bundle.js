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

  // ../tmp/pf-build-phaser-shim-Tt6lN4/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Tt6lN4/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio/sound.ts
  var TRACKS = {
    bgm: "assets/audio/bgm_clockwork.mp3",
    switch: "assets/audio/sfx_switch.wav",
    swap: "assets/audio/sfx_swap.wav",
    deadlock_warn: "assets/audio/sfx_deadlock_warn.wav",
    deadlock_break: "assets/audio/sfx_deadlock_break.wav",
    warn: "assets/audio/sfx_warn.wav",
    task_done: "assets/audio/sfx_task_done.wav",
    victory: "assets/audio/sfx_victory.wav",
    panic: "assets/audio/sfx_panic.wav",
    ui: "assets/audio/sfx_ui.wav"
  };
  var SoundManager = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "kernel_clockwork_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 450 });
      }
    }
    play(key, opts) {
      this.audio.unlock();
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      this.audio.unlock();
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/config/shifts.ts
  var PROCESS_TEMPLATES = {
    music: {
      kind: "music",
      name: "Music Playback",
      shortName: "Music",
      iconFrame: 0,
      color: 5432744,
      hex: "#52e5a8",
      drainRate: 8.5,
      fillRate: 30,
      progressRate: 16,
      ramPagesNeeded: 2,
      okStatus: "Playing smoothly",
      warnStatus: "Buffer running low",
      starvedStatus: "Audio skipping!",
      realWorldHint: "Audio needs tiny, frequent CPU slices so songs never stutter."
    },
    video: {
      kind: "video",
      name: "Video Call",
      shortName: "Video Call",
      iconFrame: 1,
      color: 5688562,
      hex: "#56ccf2",
      drainRate: 7.2,
      fillRate: 26,
      progressRate: 13,
      ramPagesNeeded: 3,
      okStatus: "Crisp 60 FPS call",
      warnStatus: "Frames dropping",
      starvedStatus: "Video frozen!",
      realWorldHint: "Video calls decode live frames and need steady priority."
    },
    download: {
      kind: "download",
      name: "File Download",
      shortName: "Download",
      iconFrame: 2,
      color: 16234837,
      hex: "#f7b955",
      drainRate: 4.8,
      fillRate: 22,
      progressRate: 11,
      ramPagesNeeded: 2,
      okStatus: "Streaming packets",
      warnStatus: "Slowing down",
      starvedStatus: "Download stalled!",
      realWorldHint: "Downloads can wait a bit longer, making them great background tasks."
    },
    render: {
      kind: "render",
      name: "3D Science Model",
      shortName: "3D Model",
      iconFrame: 3,
      color: 12096255,
      hex: "#b892ff",
      drainRate: 6,
      fillRate: 24,
      progressRate: 10,
      ramPagesNeeded: 3,
      okStatus: "Building mesh",
      warnStatus: "Render waiting",
      starvedStatus: "Build paused!",
      realWorldHint: "Heavy creative apps use lots of RAM and share system locks."
    }
  };
  var SHIFTS = [
    {
      id: 1,
      code: "SHIFT 01",
      title: "Time-Slicing Basics",
      tag: "Guided Tour",
      description: "Juggle Music, Video Call & File Download with one CPU core using fast context switches.",
      durationSec: 55,
      lanes: ["music", "video", "download"],
      enableRam: false,
      ramSlotCount: 8,
      ramAllocInterval: 99,
      enableDeadlocks: false,
      deadlockInterval: 99,
      deadlockDuration: 12,
      drainMultiplier: 0.92,
      hasGuidedTour: true,
      realWorldFact: "Real CPUs switch between apps hundreds of times per second\u2014so fast your eyes and ears think everything runs at once!"
    },
    {
      id: 2,
      code: "SHIFT 02",
      title: "Virtual Memory & Swap",
      tag: "RAM + Disk",
      description: "Apps fill up your fast RAM shelf. Pack idle memory pages into suitcases and slide them to Disk!",
      durationSec: 68,
      lanes: ["music", "video", "download"],
      enableRam: true,
      ramSlotCount: 8,
      ramAllocInterval: 4.4,
      enableDeadlocks: false,
      deadlockInterval: 99,
      deadlockDuration: 12,
      drainMultiplier: 1,
      hasGuidedTour: false,
      realWorldFact: 'When your laptop runs out of fast RAM, the OS packs idle memory pages to the SSD ("paging") so active apps keep running smoothly.'
    },
    {
      id: 3,
      code: "SHIFT 03",
      title: "Full Desk & Deadlocks",
      tag: "Deadlocks",
      description: "Four apps share locks! Spot grinding red gears and break circular waits before the OS freezes.",
      durationSec: 80,
      lanes: ["music", "video", "download", "render"],
      enableRam: true,
      ramSlotCount: 8,
      ramAllocInterval: 4.8,
      enableDeadlocks: true,
      deadlockInterval: 17,
      deadlockDuration: 10.5,
      drainMultiplier: 1.04,
      hasGuidedTour: false,
      realWorldFact: 'In computer science, the "Dining Philosophers" puzzle shows how two programs waiting on each other\u2019s locked tools can freeze forever unless the OS steps in.'
    },
    {
      id: 4,
      code: "ENDLESS",
      title: "Kernel Sandbox",
      tag: "High Score",
      description: "Keep all four apps humming as long as you can with escalating multitasking, RAM swaps & deadlocks.",
      durationSec: 0,
      lanes: ["music", "video", "download", "render"],
      enableRam: true,
      ramSlotCount: 8,
      ramAllocInterval: 4.2,
      enableDeadlocks: true,
      deadlockInterval: 15,
      deadlockDuration: 9.5,
      drainMultiplier: 1.08,
      hasGuidedTour: false,
      realWorldFact: "Modern operating systems like Linux, macOS, and Windows run clever schedulers to balance battery life, smooth audio, and zero freezes."
    }
  ];
  var CONCEPT_TIPS = {
    time_slicing: {
      title: "Time-Slicing (Context Switching)",
      body: "One CPU core can only work on ONE app at a time\u2014like a chef chopping for three recipes by taking quick turns! Tap any lane (or press 1, 2, 3) to hand it the CPU slice.",
      target: "lane0",
      actionHint: "Tap a process lane to switch the CPU!"
    },
    priority: {
      title: "Priority Queues",
      body: "Music and Video Calls lose patience faster than a File Download. Give urgent apps quick slices first, or tap the \u25B2 arrow to boost a lane\u2019s priority!",
      target: "lane1",
      actionHint: "Keep all buffer bars out of the red zone."
    },
    virtual_memory: {
      title: "Virtual Memory & Page Swapping",
      body: "RAM is your fast desk space, and Disk is the storage crate. When RAM fills up, tap glowing IDLE blocks (or SWAP IDLE) to pack them in tiny suitcases and slide them to Disk!",
      target: "ram",
      actionHint: "Tap an IDLE RAM block or SWAP IDLE button!"
    },
    deadlock: {
      title: "Circular Deadlock! (Dining Philosophers)",
      body: "Uh-oh! Two apps each locked a tool the other needs, so their gears are jammed in a circle. Tap the grinding red gears (or press B) to free one lock before the system freezes!",
      target: "deadlock",
      actionHint: "Tap the grinding red gears to break the lock!"
    }
  };
  var RESOURCE_PAIRS = [
    ["Audio Bus", "Network Socket"],
    ["Disk Lock", "GPU Frame Buffer"],
    ["Network Socket", "Disk Lock"],
    ["Audio Bus", "USB Mic Lock"]
  ];
  var GLOSSARY_CARDS = [
    {
      term: "CPU Core & Time-Slicing",
      plain: 'Think of the CPU as one super-fast worker. By giving each app tiny millisecond turns ("time-slices"), it feels like Music, Video, and Downloads all run at the exact same time.'
    },
    {
      term: "Priority Queue",
      plain: "Not every task is equally urgent. Live music and video calls need quick turns so they do not stutter, while file downloads can patiently wait a second."
    },
    {
      term: "Virtual Memory & Swapping",
      plain: "RAM is a small, ultra-fast desk; Disk is a huge storage crate. Swapping packs idle memory pages into suitcases and slides them to Disk so active apps never run out of desk space."
    },
    {
      term: "Deadlock (Dining Philosophers)",
      plain: "If App A holds the Audio Bus while waiting for the Network, and App B holds the Network while waiting for the Audio Bus, both freeze forever until the OS kernel breaks the loop."
    }
  ];

  // src/scenes/DeskScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/sim/SchedulerSim.ts
  var TIMELINE_SLOTS = 28;
  var SLICE_SAMPLE_INTERVAL = 0.14;
  var SchedulerSim = class {
    shift = SHIFTS[0];
    lanes = [];
    activeLane = 0;
    stability = 100;
    score = 0;
    elapsed = 0;
    timeRemaining = 55;
    totalSwitches = 0;
    totalSwaps = 0;
    deadlocksBroken = 0;
    totalTasksCompleted = 0;
    msClock = 0;
    cpuUtilization = 100;
    contextSwitchFlash = 0;
    ramSlots = [];
    diskSwappedCount = 0;
    ramOverflowFlash = 0;
    deadlock = null;
    activeTooltip = null;
    isFinished = false;
    outcome = "none";
    panicReason = "";
    // Internal timers
    sliceSampleAcc = 0;
    nextPageId = 1;
    ramAllocAcc = 0;
    deadlockAcc = 0;
    starveSoundAcc = 0;
    seenConcepts = /* @__PURE__ */ new Set();
    tourStage = 0;
    // 0 = off, 1..3 = Shift 1 guided tour steps
    attractSwitchAcc = 0;
    attractSwapAcc = 0;
    constructor() {
      this.startShift(1, false);
    }
    startShift(shiftId, resetConcepts = false) {
      const found = SHIFTS.find((s) => s.id === shiftId) ?? SHIFTS[0];
      this.shift = found;
      if (resetConcepts) {
        this.seenConcepts.clear();
      }
      this.lanes = found.lanes.map((kind, idx) => {
        const tpl = PROCESS_TEMPLATES[kind];
        const priority = idx === 0 ? "HIGH" : idx === 1 ? "MED" : "LOW";
        return {
          id: idx,
          kind,
          name: tpl.name,
          shortName: tpl.shortName,
          iconFrame: tpl.iconFrame,
          color: tpl.color,
          hex: tpl.hex,
          buffer: 84 - idx * 6,
          progress: 12 + idx * 8,
          priority,
          tasksCompleted: 0,
          isStarved: false,
          isDeadlocked: false,
          heldResource: null,
          wantedResource: null,
          timeline: new Array(TIMELINE_SLOTS).fill(0),
          ramAllocTimer: 0,
          lastActiveAge: 0
        };
      });
      this.activeLane = 0;
      this.stability = 100;
      this.score = 0;
      this.elapsed = 0;
      this.timeRemaining = found.durationSec;
      this.totalSwitches = 0;
      this.totalSwaps = 0;
      this.deadlocksBroken = 0;
      this.totalTasksCompleted = 0;
      this.msClock = 0;
      this.cpuUtilization = 96;
      this.contextSwitchFlash = 0;
      this.ramSlots = new Array(found.ramSlotCount).fill(null);
      this.diskSwappedCount = 0;
      this.ramOverflowFlash = 0;
      this.deadlock = null;
      this.activeTooltip = null;
      this.isFinished = false;
      this.outcome = "none";
      this.panicReason = "";
      this.sliceSampleAcc = 0;
      this.ramAllocAcc = 0;
      this.deadlockAcc = found.enableDeadlocks ? found.deadlockInterval * 0.45 : 0;
      this.starveSoundAcc = 0;
      const events = [];
      if (found.enableRam) {
        this.allocateRamPage(0, "active");
        this.allocateRamPage(1, "idle");
        this.allocateRamPage(2, "active");
        if (this.lanes.length > 3) {
          this.allocateRamPage(3, "idle");
        }
      }
      if (found.hasGuidedTour) {
        this.tourStage = 1;
        this.activeTooltip = {
          id: "tour",
          title: "Welcome to Kernel Clockwork!",
          body: "You are the OS Kernel! Your single CPU Core must share milliseconds across Music, Video Call, and File Download so none of them freeze.",
          target: "cpu",
          actionHint: 'Tap "Next" to try your first Context Switch.',
          stepIndex: 1,
          totalSteps: 3
        };
        events.push({ type: "tooltip", tooltip: this.activeTooltip });
      } else {
        this.tourStage = 0;
        if (found.enableRam && !found.enableDeadlocks && !this.seenConcepts.has("virtual_memory")) {
          this.seenConcepts.add("virtual_memory");
          const tip = CONCEPT_TIPS.virtual_memory;
          this.activeTooltip = { id: "virtual_memory", ...tip };
          events.push({ type: "tooltip", tooltip: this.activeTooltip });
        }
      }
      return events;
    }
    getRamUsed() {
      let count = 0;
      for (const s of this.ramSlots) {
        if (s !== null) count++;
      }
      return count;
    }
    getIdleRamSlots() {
      const out = [];
      for (const s of this.ramSlots) {
        if (s && s.state === "idle") out.push(s);
      }
      return out;
    }
    selectLane(laneId) {
      if (this.isFinished) return [];
      if (laneId < 0 || laneId >= this.lanes.length) return [];
      const events = [];
      if (this.activeLane !== laneId) {
        this.activeLane = laneId;
        this.totalSwitches++;
        this.contextSwitchFlash = 1;
        this.score += 5;
        events.push({ type: "context_switch", laneId });
        if (this.tourStage === 2) {
          this.tourStage = 3;
          this.activeTooltip = {
            id: "tour",
            title: "Awesome Context Switch!",
            body: "See how the glowing timeline tracks each app\u2019s millisecond turns? Keep every patience bar out of the red\u2014tap \u25B2 on a lane to boost its priority!",
            target: "lane0",
            actionHint: 'Tap "Got it!" to run the desk!',
            stepIndex: 3,
            totalSteps: 3
          };
          events.push({ type: "tooltip", tooltip: this.activeTooltip });
        }
      }
      return events;
    }
    cycleLane(delta) {
      if (this.lanes.length === 0) return [];
      const next = (this.activeLane + delta + this.lanes.length) % this.lanes.length;
      return this.selectLane(next);
    }
    boostPriority(laneId) {
      if (this.isFinished || laneId < 0 || laneId >= this.lanes.length) return [];
      for (const lane of this.lanes) {
        if (lane.id === laneId) {
          lane.priority = "HIGH";
        } else if (lane.priority === "HIGH") {
          lane.priority = "MED";
        }
      }
      const events = this.selectLane(laneId);
      if (!this.seenConcepts.has("priority") && this.tourStage === 0 && !this.activeTooltip) {
        this.seenConcepts.add("priority");
        this.activeTooltip = { id: "priority", ...CONCEPT_TIPS.priority };
        events.push({ type: "tooltip", tooltip: this.activeTooltip });
      }
      return events;
    }
    dismissTooltip() {
      if (!this.activeTooltip) return [];
      const events = [];
      if (this.tourStage === 1) {
        this.tourStage = 2;
        this.activeTooltip = {
          id: "tour",
          title: "Try a Context Switch!",
          body: "Tap the Video Call lane (or press key 2) to move the CPU Core beam. Watch its patience meter refill and its timeline light up!",
          target: "lane1",
          actionHint: "Tap Lane 2 (Video Call) or press 2",
          stepIndex: 2,
          totalSteps: 3
        };
        events.push({ type: "tooltip", tooltip: this.activeTooltip });
        return events;
      }
      if (this.tourStage === 2) {
        this.tourStage = 3;
        this.activeTooltip = {
          id: "tour",
          title: "Watch the Patience Bars!",
          body: "Music skips fastest when ignored, while Downloads are patient. Keep every bar green until the shift timer finishes!",
          target: "lane0",
          actionHint: 'Tap "Got it!" to start!',
          stepIndex: 3,
          totalSteps: 3
        };
        events.push({ type: "tooltip", tooltip: this.activeTooltip });
        return events;
      }
      this.tourStage = 0;
      this.activeTooltip = null;
      return events;
    }
    swapRamSlot(slotIndex) {
      if (this.isFinished || !this.shift.enableRam) return [];
      if (slotIndex < 0 || slotIndex >= this.ramSlots.length) return [];
      const page = this.ramSlots[slotIndex];
      if (!page || page.state !== "idle") return [];
      this.ramSlots[slotIndex] = null;
      this.diskSwappedCount++;
      this.totalSwaps++;
      this.score += 35;
      this.stability = Math.min(100, this.stability + 2.5);
      if (this.activeTooltip?.id === "virtual_memory") {
        this.activeTooltip = null;
      }
      return [
        {
          type: "page_swapped",
          slotIndex,
          laneId: page.ownerLaneId,
          color: page.ownerColor,
          label: page.ownerLabel
        }
      ];
    }
    swapAnyIdlePage() {
      const idle = this.getIdleRamSlots();
      if (idle.length === 0) return [];
      idle.sort((a, b) => b.idleAge - a.idleAge);
      return this.swapRamSlot(idle[0].slotIndex);
    }
    breakDeadlock() {
      if (this.isFinished || !this.deadlock) return [];
      const dl = this.deadlock;
      const laneA = this.lanes[dl.laneA];
      const laneB = this.lanes[dl.laneB];
      if (laneA) {
        laneA.isDeadlocked = false;
        laneA.heldResource = null;
        laneA.wantedResource = null;
        laneA.buffer = Math.min(100, laneA.buffer + 12);
      }
      if (laneB) {
        laneB.isDeadlocked = false;
        laneB.heldResource = null;
        laneB.wantedResource = null;
        laneB.buffer = Math.min(100, laneB.buffer + 12);
      }
      this.deadlock = null;
      this.deadlocksBroken++;
      this.score += 85;
      this.stability = Math.min(100, this.stability + 6);
      if (this.activeTooltip?.id === "deadlock") {
        this.activeTooltip = null;
      }
      return [{ type: "deadlock_broken", laneId: dl.laneA }];
    }
    allocateRamPage(laneId, initialState = "active") {
      const freeIdx = this.ramSlots.findIndex((s) => s === null);
      if (freeIdx === -1) return false;
      const lane = this.lanes[laneId];
      if (!lane) return false;
      this.ramSlots[freeIdx] = {
        id: this.nextPageId++,
        slotIndex: freeIdx,
        ownerLaneId: laneId,
        ownerColor: lane.color,
        ownerLabel: lane.shortName.slice(0, 3).toUpperCase(),
        state: initialState,
        idleAge: initialState === "idle" ? 3 : 0
      };
      return true;
    }
    triggerDeadlock() {
      if (this.deadlock || this.lanes.length < 2) return [];
      const events = [];
      const idxA = Math.floor(Math.random() * this.lanes.length);
      const idxB = (idxA + 1 + Math.floor(Math.random() * (this.lanes.length - 1))) % this.lanes.length;
      const pair = RESOURCE_PAIRS[Math.floor(Math.random() * RESOURCE_PAIRS.length)];
      const dur = Math.max(7.2, this.shift.deadlockDuration - (this.shift.durationSec === 0 ? Math.min(2.5, this.elapsed * 0.015) : 0));
      this.deadlock = {
        laneA: idxA,
        laneB: idxB,
        resourceA: pair[0],
        resourceB: pair[1],
        timer: dur,
        maxTimer: dur
      };
      const la = this.lanes[idxA];
      const lb = this.lanes[idxB];
      la.isDeadlocked = true;
      la.heldResource = pair[0];
      la.wantedResource = pair[1];
      lb.isDeadlocked = true;
      lb.heldResource = pair[1];
      lb.wantedResource = pair[0];
      events.push({ type: "deadlock_start", laneId: idxA });
      if (!this.seenConcepts.has("deadlock")) {
        this.seenConcepts.add("deadlock");
        this.activeTooltip = { id: "deadlock", ...CONCEPT_TIPS.deadlock };
        events.push({ type: "tooltip", tooltip: this.activeTooltip });
      }
      return events;
    }
    /** Gentle live background demo while on the title screen */
    stepAttract(dt) {
      const events = [];
      this.msClock += dt * 1e3;
      this.contextSwitchFlash = Math.max(0, this.contextSwitchFlash - dt * 3.5);
      this.attractSwitchAcc += dt;
      if (this.attractSwitchAcc >= 1.35) {
        this.attractSwitchAcc = 0;
        this.activeLane = (this.activeLane + 1) % this.lanes.length;
        this.contextSwitchFlash = 1;
      }
      this.sliceSampleAcc += dt;
      if (this.sliceSampleAcc >= SLICE_SAMPLE_INTERVAL) {
        this.sliceSampleAcc -= SLICE_SAMPLE_INTERVAL;
        for (const lane of this.lanes) {
          lane.timeline.shift();
          lane.timeline.push(lane.id === this.activeLane ? 1 : 0);
        }
      }
      for (const lane of this.lanes) {
        if (lane.id === this.activeLane) {
          lane.buffer = Math.min(96, lane.buffer + 16 * dt);
          lane.progress = (lane.progress + 14 * dt) % 100;
        } else {
          lane.buffer = Math.max(42, lane.buffer - 5 * dt);
        }
      }
      if (this.shift.enableRam) {
        this.attractSwapAcc += dt;
        if (this.attractSwapAcc >= 3.2) {
          this.attractSwapAcc = 0;
          const idle = this.getIdleRamSlots();
          if (idle.length > 0) {
            const slot = idle[0];
            this.ramSlots[slot.slotIndex] = null;
            events.push({
              type: "page_swapped",
              slotIndex: slot.slotIndex,
              laneId: slot.ownerLaneId,
              color: slot.ownerColor,
              label: slot.ownerLabel
            });
          } else {
            this.allocateRamPage(this.activeLane, "idle");
          }
        }
      }
      return events;
    }
    step(dt) {
      if (this.isFinished) return [];
      const clampedDt = Math.min(dt, 0.1);
      const events = [];
      const readingSlowdown = this.activeTooltip ? 0.2 : 1;
      const simDt = clampedDt * readingSlowdown;
      this.elapsed += simDt;
      this.msClock += simDt * 1e3;
      this.contextSwitchFlash = Math.max(0, this.contextSwitchFlash - clampedDt * 4.2);
      this.ramOverflowFlash = Math.max(0, this.ramOverflowFlash - clampedDt * 2.5);
      if (this.shift.durationSec > 0) {
        this.timeRemaining = Math.max(0, this.shift.durationSec - this.elapsed);
        if (this.timeRemaining <= 0) {
          this.isFinished = true;
          this.outcome = "victory";
          this.score += Math.round(this.stability * 5);
          events.push({ type: "victory" });
          return events;
        }
      }
      const endlessRamp = this.shift.durationSec === 0 ? 1 + Math.min(0.42, this.elapsed * 45e-4) : 1;
      const ramUsed = this.getRamUsed();
      const ramFull = this.shift.enableRam && ramUsed >= this.ramSlots.length;
      const ramSpeedFactor = ramFull ? 0.55 : 1;
      this.sliceSampleAcc += clampedDt;
      if (this.sliceSampleAcc >= SLICE_SAMPLE_INTERVAL) {
        this.sliceSampleAcc -= SLICE_SAMPLE_INTERVAL;
        for (const lane of this.lanes) {
          lane.timeline.shift();
          if (lane.isDeadlocked) {
            lane.timeline.push(2);
          } else if (lane.id === this.activeLane) {
            lane.timeline.push(1);
          } else {
            lane.timeline.push(0);
          }
        }
      }
      let starvedCount = 0;
      for (const lane of this.lanes) {
        const tpl = PROCESS_TEMPLATES[lane.kind];
        const priorityBonus = lane.priority === "HIGH" ? 1.2 : lane.priority === "MED" ? 1 : 0.9;
        if (lane.isDeadlocked) {
          lane.buffer = Math.max(0, lane.buffer - tpl.drainRate * 0.45 * simDt);
          lane.isStarved = lane.buffer <= 0.1;
          if (lane.isStarved) starvedCount++;
          continue;
        }
        if (lane.id === this.activeLane) {
          lane.lastActiveAge = 0;
          lane.buffer = Math.min(100, lane.buffer + tpl.fillRate * priorityBonus * ramSpeedFactor * simDt);
          lane.progress += tpl.progressRate * priorityBonus * ramSpeedFactor * simDt;
          this.score += 4 * simDt;
          if (lane.progress >= 100) {
            lane.progress -= 100;
            lane.tasksCompleted++;
            this.totalTasksCompleted++;
            this.score += 50;
            this.stability = Math.min(100, this.stability + 3);
            events.push({ type: "task_complete", laneId: lane.id });
            if (this.shift.enableRam) {
              const ownActive = this.ramSlots.find(
                (p) => p && p.ownerLaneId === lane.id && p.state === "active"
              );
              if (ownActive) ownActive.state = "idle";
            }
          }
        } else {
          lane.lastActiveAge += simDt;
          const drain = tpl.drainRate * this.shift.drainMultiplier * endlessRamp * simDt;
          lane.buffer = Math.max(0, lane.buffer - drain);
        }
        lane.isStarved = lane.buffer <= 0.1;
        if (lane.isStarved) starvedCount++;
      }
      const activeObj = this.lanes[this.activeLane];
      const targetUtil = activeObj && activeObj.isDeadlocked ? 18 : ramFull ? 64 : 94 + Math.sin(this.elapsed * 3) * 4;
      this.cpuUtilization += (targetUtil - this.cpuUtilization) * Math.min(1, clampedDt * 6);
      if (this.shift.enableRam) {
        for (const page of this.ramSlots) {
          if (!page) continue;
          const owner = this.lanes[page.ownerLaneId];
          if (owner && owner.id !== this.activeLane && owner.lastActiveAge > 2.2) {
            page.idleAge += simDt;
            if (page.state === "active" && page.idleAge > 2.4) {
              page.state = "idle";
            }
          } else if (owner && owner.id === this.activeLane) {
            page.idleAge = Math.max(0, page.idleAge - simDt * 1.5);
          }
        }
        this.ramAllocAcc += simDt;
        const allocInterval = Math.max(2.6, this.shift.ramAllocInterval / endlessRamp);
        if (this.ramAllocAcc >= allocInterval) {
          this.ramAllocAcc = 0;
          const ok = this.allocateRamPage(this.activeLane, "active");
          if (ok) {
            events.push({ type: "page_allocated", laneId: this.activeLane });
            if (this.getRamUsed() >= this.ramSlots.length - 1 && this.getIdleRamSlots().length === 0) {
              const candidate = this.ramSlots.find((p) => p && p.ownerLaneId !== this.activeLane) ?? this.ramSlots.find((p) => p !== null);
              if (candidate) candidate.state = "idle";
            }
          } else {
            this.ramOverflowFlash = 1;
            this.stability = Math.max(0, this.stability - 6.5);
            let idled = this.getIdleRamSlots().length;
            for (const p of this.ramSlots) {
              if (p && p.state === "active" && idled < 2) {
                p.state = "idle";
                idled++;
              }
            }
            events.push({ type: "ram_overflow" });
          }
        }
        if (ramFull) {
          this.stability = Math.max(0, this.stability - 2.6 * simDt);
        }
      }
      if (this.shift.enableDeadlocks) {
        if (this.deadlock) {
          if (this.activeTooltip?.id !== "deadlock") {
            this.deadlock.timer = Math.max(0, this.deadlock.timer - clampedDt);
            if (this.deadlock.timer <= 0) {
              this.stability = 0;
              this.isFinished = true;
              this.outcome = "panic";
              this.panicReason = "Circular Deadlock froze the system! Two processes waited on each other forever.";
              events.push({ type: "panic", reason: this.panicReason });
              return events;
            }
          }
        } else {
          this.deadlockAcc += simDt;
          const dlInterval = Math.max(10.5, this.shift.deadlockInterval / endlessRamp);
          if (this.deadlockAcc >= dlInterval) {
            this.deadlockAcc = 0;
            events.push(...this.triggerDeadlock());
          }
        }
      }
      if (starvedCount > 0) {
        this.stability = Math.max(0, this.stability - starvedCount * 5.8 * simDt);
        this.starveSoundAcc += clampedDt;
        if (this.starveSoundAcc >= 1.15) {
          this.starveSoundAcc = 0;
          events.push({ type: "starve_tick" });
        }
      } else if (!ramFull && !this.deadlock) {
        this.stability = Math.min(100, this.stability + 1.4 * simDt);
      }
      if (this.stability <= 0) {
        this.stability = 0;
        this.isFinished = true;
        this.outcome = "panic";
        this.panicReason = ramFull ? "RAM overflowed with unswapped memory pages, causing a Kernel Panic!" : "Processes were starved of CPU time-slices for too long, freezing the desktop!";
        events.push({ type: "panic", reason: this.panicReason });
      }
      return events;
    }
  };

  // src/scenes/DeskScene.ts
  var DeskScene = class extends import_phaser.default.Scene {
    sim;
    screenMode = "title";
    hooks;
    layout;
    // Background & static/dynamic graphics
    bgImage;
    panelGfx;
    dynamicGfx;
    fxGfx;
    // CPU Hub
    cpuSprite;
    cpuLabel;
    cpuSubLabel;
    beamCurrentY = 0;
    // HUD text elements
    hudShiftText;
    hudTimerText;
    hudCpuText;
    hudRamText;
    hudStabText;
    hudScoreText;
    muteBtnRect = { x: 0, y: 0, w: 44, h: 36 };
    pauseBtnRect = { x: 0, y: 0, w: 44, h: 36 };
    muteBtnText;
    pauseBtnText;
    // Lane UI objects (up to 4 lanes)
    laneIcons = [];
    laneNameTexts = [];
    laneStatusTexts = [];
    laneMetaTexts = [];
    lanePriorityTexts = [];
    lanePriorityRects = [];
    laneKeyTexts = [];
    // Virtual Memory UI objects
    ramHeaderText;
    ramSlotTexts = [];
    crateSprite;
    crateCountText;
    swapBtnText;
    crateBounce = 0;
    // Deadlock gears (2 pairs = 4 gears)
    deadlockGears = [];
    deadlockBadgeText;
    deadlockBtnRect = { x: 0, y: 0, w: 0, h: 0 };
    // In-world friendly tooltip bubble
    tooltipGfx;
    tooltipTitle;
    tooltipBody;
    tooltipActionText;
    tooltipBtnText;
    tooltipBtnRect = { x: 0, y: 0, w: 0, h: 0 };
    // Animations & particles
    suitcases = [];
    floaters = [];
    sparks = [];
    visualTime = 0;
    deadlockWarnAcc = 0;
    lastGamepadButtons = [];
    resizeHandler;
    constructor() {
      super("DeskScene");
    }
    bindHooks(hooks) {
      this.hooks = hooks;
    }
    preload() {
      this.load.image("desk_bg", "assets/backgrounds/desk_bg.png");
      this.load.image("cpu_core", "assets/sprites/cpu_core.png");
      this.load.image("memory_suitcase", "assets/sprites/memory_suitcase.png");
      this.load.image("disk_crate", "assets/sprites/disk_crate.png");
      this.load.image("deadlock_gear", "assets/sprites/deadlock_gear.png");
      this.load.spritesheet("process_icons", "assets/sprites/process_icons_4x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
    }
    create() {
      this.sim = new SchedulerSim();
      this.sim.startShift(2, false);
      this.sim.activeTooltip = null;
      this.screenMode = "title";
      this.suitcases = [];
      this.floaters = [];
      this.sparks = [];
      this.visualTime = 0;
      this.bgImage = this.add.image(0, 0, "desk_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.panelGfx = this.add.graphics().setDepth(5);
      this.dynamicGfx = this.add.graphics().setDepth(15);
      this.fxGfx = this.add.graphics().setDepth(55);
      this.cpuSprite = this.add.image(0, 0, "cpu_core").setDepth(20);
      this.cpuLabel = this.add.text(0, 0, "CPU CORE", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#56ccf2"
      }).setOrigin(0.5, 0.5).setDepth(22);
      this.cpuSubLabel = this.add.text(0, 0, "0 ms", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "12px",
        color: "#9eb3cc"
      }).setOrigin(0.5, 0.5).setDepth(22);
      const hudStyle = {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#eef5ff"
      };
      this.hudShiftText = this.add.text(0, 0, "SHIFT 01", { ...hudStyle, color: "#56ccf2" }).setOrigin(0, 0.5).setDepth(25);
      this.hudTimerText = this.add.text(0, 0, "0:55", { ...hudStyle, color: "#ffffff" }).setOrigin(0, 0.5).setDepth(25);
      this.hudCpuText = this.add.text(0, 0, "CPU 98%", { ...hudStyle, color: "#52e5a8" }).setOrigin(0, 0.5).setDepth(25);
      this.hudRamText = this.add.text(0, 0, "RAM 3/8", { ...hudStyle, color: "#f7b955" }).setOrigin(0, 0.5).setDepth(25);
      this.hudStabText = this.add.text(0, 0, "STABILITY 100%", hudStyle).setOrigin(0, 0.5).setDepth(25);
      this.hudScoreText = this.add.text(0, 0, "SCORE 0", { ...hudStyle, color: "#d7ecff" }).setOrigin(1, 0.5).setDepth(25);
      this.muteBtnText = this.add.text(0, 0, "SFX", { ...hudStyle, fontSize: "12px", color: "#eef5ff" }).setOrigin(0.5, 0.5).setDepth(26);
      this.pauseBtnText = this.add.text(0, 0, "GUIDE", { ...hudStyle, fontSize: "12px", color: "#eef5ff" }).setOrigin(0.5, 0.5).setDepth(26);
      this.laneIcons = [];
      this.laneNameTexts = [];
      this.laneStatusTexts = [];
      this.laneMetaTexts = [];
      this.lanePriorityTexts = [];
      this.laneKeyTexts = [];
      this.lanePriorityRects = [];
      for (let i = 0; i < 4; i++) {
        this.laneIcons.push(this.add.image(0, 0, "process_icons", i).setDepth(22));
        this.laneNameTexts.push(
          this.add.text(0, 0, "", {
            fontFamily: "Chakra Petch, sans-serif",
            fontSize: "16px",
            fontStyle: "bold",
            color: "#ffffff"
          }).setOrigin(0, 0.5).setDepth(24)
        );
        this.laneStatusTexts.push(
          this.add.text(0, 0, "", {
            fontFamily: "Chakra Petch, sans-serif",
            fontSize: "12px",
            color: "#a8bed8"
          }).setOrigin(0, 0.5).setDepth(24)
        );
        this.laneMetaTexts.push(
          this.add.text(0, 0, "", {
            fontFamily: "Chakra Petch, sans-serif",
            fontSize: "12px",
            fontStyle: "bold",
            color: "#d8e7fa"
          }).setOrigin(1, 0.5).setDepth(24)
        );
        this.lanePriorityTexts.push(
          this.add.text(0, 0, "\u25B2 MED", {
            fontFamily: "Chakra Petch, sans-serif",
            fontSize: "11px",
            fontStyle: "bold",
            color: "#eef5ff"
          }).setOrigin(0.5, 0.5).setDepth(25)
        );
        this.laneKeyTexts.push(
          this.add.text(0, 0, `${i + 1}`, {
            fontFamily: "Chakra Petch, sans-serif",
            fontSize: "11px",
            fontStyle: "bold",
            color: "#0b1422"
          }).setOrigin(0.5, 0.5).setDepth(25)
        );
        this.lanePriorityRects.push({ x: 0, y: 0, w: 0, h: 0 });
      }
      this.ramHeaderText = this.add.text(0, 0, "VIRTUAL MEMORY (RAM SHELF) \u2014 Tap glowing IDLE blocks to pack suitcases to Disk", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#9fd8f5"
      }).setOrigin(0, 0.5).setDepth(24);
      this.ramSlotTexts = [];
      for (let i = 0; i < 8; i++) {
        this.ramSlotTexts.push(
          this.add.text(0, 0, "", {
            fontFamily: "Chakra Petch, sans-serif",
            fontSize: "11px",
            fontStyle: "bold",
            color: "#ffffff",
            align: "center"
          }).setOrigin(0.5, 0.5).setDepth(24)
        );
      }
      this.crateSprite = this.add.image(0, 0, "disk_crate").setDepth(22);
      this.crateCountText = this.add.text(0, 0, "DISK: 0", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#f7b955"
      }).setOrigin(0.5, 0.5).setDepth(25);
      this.swapBtnText = this.add.text(0, 0, "SWAP IDLE", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#091522"
      }).setOrigin(0.5, 0.5).setDepth(25);
      this.deadlockGears = [];
      for (let i = 0; i < 4; i++) {
        this.deadlockGears.push(this.add.image(0, 0, "deadlock_gear").setDepth(45).setVisible(false));
      }
      this.deadlockBadgeText = this.add.text(0, 0, "BREAK LOCK!", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#ffffff",
        align: "center"
      }).setOrigin(0.5, 0.5).setDepth(48).setVisible(false);
      this.tooltipGfx = this.add.graphics().setDepth(85);
      this.tooltipTitle = this.add.text(0, 0, "", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#56ccf2"
      }).setOrigin(0, 0).setDepth(88).setVisible(false);
      this.tooltipBody = this.add.text(0, 0, "", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "13px",
        color: "#eef5ff",
        wordWrap: { width: 320 },
        lineSpacing: 3
      }).setOrigin(0, 0).setDepth(88).setVisible(false);
      this.tooltipActionText = this.add.text(0, 0, "", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#52e5a8"
      }).setOrigin(0, 0.5).setDepth(88).setVisible(false);
      this.tooltipBtnText = this.add.text(0, 0, "Got it!", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#07131e"
      }).setOrigin(0.5, 0.5).setDepth(89).setVisible(false);
      this.input.on("pointerdown", (pointer) => {
        this.handlePointerDown(pointer.x, pointer.y);
      });
      this.input.keyboard?.on("keydown", (ev) => {
        this.handleKeyDown(ev);
      });
      this.relayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.relayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
    }
    startShift(shiftId) {
      this.clearTransientFx();
      const events = this.sim.startShift(shiftId, false);
      this.screenMode = "playing";
      this.hooks?.onScreenChange("playing");
      this.hooks?.sound.unlockAndStartBgm();
      this.relayout(this.scale.width, this.scale.height);
      const lane0 = this.layout.laneRects[0];
      if (lane0) this.beamCurrentY = lane0.y + lane0.h / 2;
      this.processEvents(events);
    }
    enterTitleMode() {
      this.clearTransientFx();
      this.sim.startShift(2, false);
      this.sim.activeTooltip = null;
      this.screenMode = "title";
      this.hooks?.onScreenChange("title");
      this.relayout(this.scale.width, this.scale.height);
    }
    setPaused(paused) {
      if (this.screenMode !== "playing" && this.screenMode !== "paused") return;
      this.screenMode = paused ? "paused" : "playing";
      this.hooks?.onScreenChange(this.screenMode);
    }
    stepDeterministic(seconds) {
      const stepSize = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 1e-4) {
        const dt = Math.min(stepSize, remaining);
        remaining -= dt;
        if (this.screenMode === "playing") {
          const events = this.sim.step(dt);
          this.processEvents(events);
        } else if (this.screenMode === "title") {
          const events = this.sim.stepAttract(dt);
          this.processEvents(events);
        }
        this.updateAnimations(dt);
      }
      this.renderFrame();
    }
    clearTransientFx() {
      for (const s of this.suitcases) s.sprite.destroy();
      this.suitcases = [];
      for (const f of this.floaters) f.text.destroy();
      this.floaters = [];
      this.sparks = [];
    }
    relayout(w, h) {
      const width = Math.max(320, w);
      const height = Math.max(320, h);
      const isPortrait = height > width * 1.05;
      const isCompact = width < 720 || height < 460;
      if (this.bgImage) {
        const scale = Math.max(width / 2048, height / 1024);
        this.bgImage.setPosition(width / 2, height / 2).setScale(scale);
      }
      const padX = isCompact ? 10 : 18;
      const topSafe = isCompact ? 8 : 12;
      const hudH = isPortrait ? 64 : isCompact ? 46 : 52;
      const hudRect = { x: padX, y: topSafe, w: width - padX * 2, h: hudH };
      const showRam = this.sim?.shift?.enableRam ?? false;
      const ramH = showRam ? isPortrait ? 132 : isCompact ? 92 : 112 : 0;
      const gap = isCompact ? 8 : 12;
      const mainTop = hudRect.y + hudRect.h + gap;
      const mainBottom = height - (showRam ? ramH + gap : 0) - (isCompact ? 8 : 14);
      const mainH = Math.max(140, mainBottom - mainTop);
      let cpuRect;
      let lanesArea;
      if (isPortrait) {
        const cpuH = 74;
        cpuRect = { x: padX, y: mainTop, w: width - padX * 2, h: cpuH };
        lanesArea = { x: padX, y: mainTop + cpuH + gap, w: width - padX * 2, h: Math.max(120, mainH - cpuH - gap) };
      } else {
        const cpuW = Math.min(185, Math.max(118, Math.round(width * 0.165)));
        cpuRect = { x: padX, y: mainTop, w: cpuW, h: mainH };
        const laneLeft = cpuRect.x + cpuRect.w + (isCompact ? 18 : 30);
        lanesArea = { x: laneLeft, y: mainTop, w: width - laneLeft - padX, h: mainH };
      }
      const laneCount = this.sim?.lanes?.length || 3;
      const laneGap = isCompact ? 6 : 10;
      const laneH = (lanesArea.h - laneGap * (laneCount - 1)) / laneCount;
      const laneRects = [];
      for (let i = 0; i < laneCount; i++) {
        laneRects.push({
          x: lanesArea.x,
          y: lanesArea.y + i * (laneH + laneGap),
          w: lanesArea.w,
          h: laneH
        });
      }
      let ramArea = null;
      const ramSlotRects = [];
      let cratePos = { x: width - 70, y: height - 60, size: 64 };
      let swapBtnRect = { x: 0, y: 0, w: 0, h: 0 };
      if (showRam) {
        ramArea = { x: padX, y: mainBottom + gap, w: width - padX * 2, h: ramH };
        const slotCount = this.sim?.ramSlots?.length || 8;
        const rightReserve = isPortrait ? 104 : isCompact ? 168 : 210;
        const innerPad = isCompact ? 8 : 12;
        const slotsTop = ramArea.y + (isCompact ? 24 : 28);
        const slotsH = ramArea.h - (isCompact ? 32 : 38);
        const slotsW = Math.max(140, ramArea.w - rightReserve - innerPad * 2);
        if (isPortrait) {
          const cols = 4;
          const rows = 2;
          const cellGap = 6;
          const cw = (slotsW - cellGap * (cols - 1)) / cols;
          const ch = (slotsH - cellGap) / rows;
          for (let i = 0; i < slotCount; i++) {
            const r = Math.floor(i / cols);
            const c = i % cols;
            ramSlotRects.push({
              x: ramArea.x + innerPad + c * (cw + cellGap),
              y: slotsTop + r * (ch + cellGap),
              w: cw,
              h: ch
            });
          }
          const crateSize = 52;
          cratePos = {
            x: ramArea.x + ramArea.w - rightReserve / 2 - 4,
            y: ramArea.y + 42,
            size: crateSize
          };
          swapBtnRect = {
            x: ramArea.x + ramArea.w - rightReserve + 4,
            y: ramArea.y + ramArea.h - 42,
            w: rightReserve - 12,
            h: 34
          };
        } else {
          const cellGap = isCompact ? 5 : 8;
          const cw = (slotsW - cellGap * (slotCount - 1)) / slotCount;
          for (let i = 0; i < slotCount; i++) {
            ramSlotRects.push({
              x: ramArea.x + innerPad + i * (cw + cellGap),
              y: slotsTop,
              w: cw,
              h: slotsH
            });
          }
          const crateSize = isCompact ? 54 : 68;
          cratePos = {
            x: ramArea.x + ramArea.w - crateSize * 0.65 - 10,
            y: ramArea.y + ramArea.h * 0.52,
            size: crateSize
          };
          swapBtnRect = {
            x: cratePos.x - crateSize * 0.6 - (isCompact ? 86 : 106),
            y: slotsTop + (slotsH - 38) / 2,
            w: isCompact ? 80 : 98,
            h: 38
          };
        }
      }
      this.layout = {
        w: width,
        h: height,
        isPortrait,
        isCompact,
        hudRect,
        cpuRect,
        lanesArea,
        laneRects,
        ramArea,
        ramSlotRects,
        cratePos,
        swapBtnRect
      };
      const btnH = isCompact ? 30 : 34;
      const btnW = isCompact ? 48 : 58;
      const btnY = hudRect.y + (hudRect.h - btnH) / 2;
      this.pauseBtnRect = { x: hudRect.x + hudRect.w - btnW - 8, y: btnY, w: btnW, h: btnH };
      this.muteBtnRect = { x: this.pauseBtnRect.x - btnW - 6, y: btnY, w: btnW, h: btnH };
      this.muteBtnText.setPosition(this.muteBtnRect.x + this.muteBtnRect.w / 2, this.muteBtnRect.y + this.muteBtnRect.h / 2);
      this.pauseBtnText.setPosition(this.pauseBtnRect.x + this.pauseBtnRect.w / 2, this.pauseBtnRect.y + this.pauseBtnRect.h / 2);
      const cpuSize = isPortrait ? 52 : Math.min(110, cpuRect.w * 0.66, cpuRect.h * 0.45);
      const cpuCx = isPortrait ? cpuRect.x + 42 : cpuRect.x + cpuRect.w / 2;
      const cpuCy = isPortrait ? cpuRect.y + cpuRect.h / 2 : cpuRect.y + cpuRect.h * 0.46;
      this.cpuSprite.setPosition(cpuCx, cpuCy).setScale(cpuSize / 256);
      if (isPortrait) {
        this.cpuLabel.setPosition(cpuCx + 42, cpuCy - 10).setOrigin(0, 0.5);
        this.cpuSubLabel.setPosition(cpuCx + 42, cpuCy + 11).setOrigin(0, 0.5);
      } else {
        this.cpuLabel.setPosition(cpuCx, cpuCy + cpuSize * 0.62 + 8).setOrigin(0.5, 0.5);
        this.cpuSubLabel.setPosition(cpuCx, cpuCy + cpuSize * 0.62 + 26).setOrigin(0.5, 0.5);
      }
      if (this.beamCurrentY === 0 && laneRects[0]) {
        this.beamCurrentY = laneRects[0].y + laneRects[0].h / 2;
      }
      this.ramHeaderText.setVisible(showRam);
      this.crateSprite.setVisible(showRam);
      this.crateCountText.setVisible(showRam);
      this.swapBtnText.setVisible(showRam);
      if (showRam && ramArea) {
        this.ramHeaderText.setPosition(ramArea.x + (isCompact ? 8 : 12), ramArea.y + 13).setFontSize(isCompact ? "11px" : "13px").setText(isCompact ? "RAM SHELF \u2014 Tap IDLE to Swap to Disk" : "VIRTUAL MEMORY (RAM SHELF) \u2014 Tap glowing IDLE blocks to pack suitcases to Disk");
        this.crateSprite.setPosition(cratePos.x, cratePos.y).setScale(cratePos.size / 256);
        this.crateCountText.setPosition(cratePos.x, cratePos.y + cratePos.size * 0.48 + 4);
        this.swapBtnText.setPosition(swapBtnRect.x + swapBtnRect.w / 2, swapBtnRect.y + swapBtnRect.h / 2);
      }
      for (let i = 0; i < 4; i++) {
        const visible = i < laneCount;
        this.laneIcons[i].setVisible(visible);
        this.laneNameTexts[i].setVisible(visible);
        this.laneStatusTexts[i].setVisible(visible);
        this.laneMetaTexts[i].setVisible(visible);
        this.lanePriorityTexts[i].setVisible(visible);
        this.laneKeyTexts[i].setVisible(visible);
      }
      for (let i = 0; i < 8; i++) {
        this.ramSlotTexts[i].setVisible(showRam && i < ramSlotRects.length);
      }
    }
    handleKeyDown(ev) {
      if (this.screenMode !== "playing") return;
      if (ev.key === "1" || ev.key === "2" || ev.key === "3" || ev.key === "4") {
        const idx = Number(ev.key) - 1;
        if (idx < this.sim.lanes.length) {
          this.hooks?.sound.unlockAndStartBgm();
          this.processEvents(this.sim.selectLane(idx));
        }
        return;
      }
      if (ev.key === "ArrowUp" || ev.key === "w" || ev.key === "W") {
        ev.preventDefault();
        this.hooks?.sound.unlockAndStartBgm();
        this.processEvents(this.sim.cycleLane(-1));
        return;
      }
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        this.hooks?.sound.unlockAndStartBgm();
        this.processEvents(this.sim.cycleLane(1));
        return;
      }
      if (ev.key === "s" || ev.key === "S") {
        ev.preventDefault();
        this.hooks?.sound.unlockAndStartBgm();
        this.processEvents(this.sim.swapAnyIdlePage());
        return;
      }
      if (ev.key === "b" || ev.key === "B") {
        ev.preventDefault();
        this.hooks?.sound.unlockAndStartBgm();
        this.processEvents(this.sim.breakDeadlock());
        return;
      }
      if (ev.key === " " || ev.key === "Enter") {
        if (this.sim.activeTooltip) {
          ev.preventDefault();
          this.hooks?.sound.play("ui");
          this.processEvents(this.sim.dismissTooltip());
        } else if (this.sim.deadlock) {
          ev.preventDefault();
          this.processEvents(this.sim.breakDeadlock());
        } else {
          ev.preventDefault();
          this.processEvents(this.sim.cycleLane(1));
        }
        return;
      }
      if (ev.key === "p" || ev.key === "P" || ev.key === "Escape") {
        ev.preventDefault();
        this.hooks?.onRequestPause();
        return;
      }
      if (ev.key === "m" || ev.key === "M") {
        this.hooks?.sound.toggleMute();
        return;
      }
    }
    hitTest(r, x, y, pad = 0) {
      return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
    }
    handlePointerDown(x, y) {
      if (this.screenMode !== "playing") return;
      this.hooks?.sound.unlockAndStartBgm();
      if (this.hitTest(this.muteBtnRect, x, y, 6)) {
        this.hooks?.sound.toggleMute();
        return;
      }
      if (this.hitTest(this.pauseBtnRect, x, y, 6)) {
        this.hooks?.sound.play("ui");
        this.hooks?.onRequestPause();
        return;
      }
      if (this.sim.activeTooltip && this.hitTest(this.tooltipBtnRect, x, y, 8)) {
        this.hooks?.sound.play("ui");
        this.processEvents(this.sim.dismissTooltip());
        return;
      }
      if (this.sim.deadlock) {
        if (this.hitTest(this.deadlockBtnRect, x, y, 12)) {
          this.processEvents(this.sim.breakDeadlock());
          return;
        }
        for (const g of this.deadlockGears) {
          if (g.visible && import_phaser.default.Math.Distance.Between(x, y, g.x, g.y) <= 44) {
            this.processEvents(this.sim.breakDeadlock());
            return;
          }
        }
      }
      if (this.sim.shift.enableRam && this.layout.ramArea) {
        if (this.hitTest(this.layout.swapBtnRect, x, y, 8)) {
          const evs = this.sim.swapAnyIdlePage();
          if (evs.length === 0) {
            this.spawnFloater(this.layout.swapBtnRect.x + this.layout.swapBtnRect.w / 2, this.layout.swapBtnRect.y - 6, "No idle RAM yet!", "#9eb3cc");
            this.hooks?.sound.play("ui", { rate: 0.8 });
          } else {
            this.processEvents(evs);
          }
          return;
        }
        for (let i = 0; i < this.layout.ramSlotRects.length; i++) {
          if (this.hitTest(this.layout.ramSlotRects[i], x, y, 4)) {
            const page = this.sim.ramSlots[i];
            if (page && page.state === "idle") {
              this.processEvents(this.sim.swapRamSlot(i));
            } else if (page && page.state === "active") {
              this.spawnFloater(
                this.layout.ramSlotRects[i].x + this.layout.ramSlotRects[i].w / 2,
                this.layout.ramSlotRects[i].y - 6,
                "In use! Wait for IDLE",
                "#f7b955"
              );
              this.hooks?.sound.play("ui", { rate: 0.78 });
            }
            return;
          }
        }
      }
      for (let i = 0; i < this.layout.laneRects.length; i++) {
        if (this.hitTest(this.lanePriorityRects[i], x, y, 6)) {
          this.processEvents(this.sim.boostPriority(i));
          this.spawnFloater(
            this.lanePriorityRects[i].x + this.lanePriorityRects[i].w / 2,
            this.lanePriorityRects[i].y - 6,
            "HIGH PRIORITY!",
            "#52e5a8"
          );
          return;
        }
        if (this.hitTest(this.layout.laneRects[i], x, y, 2)) {
          this.processEvents(this.sim.selectLane(i));
          return;
        }
      }
    }
    pollGamepad() {
      if (this.screenMode !== "playing" || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (!pad) return;
      const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed && !this.lastGamepadButtons[idx]);
      if (pressed(12)) this.processEvents(this.sim.cycleLane(-1));
      if (pressed(13)) this.processEvents(this.sim.cycleLane(1));
      if (pressed(0)) {
        if (this.sim.activeTooltip) this.processEvents(this.sim.dismissTooltip());
        else if (this.sim.deadlock) this.processEvents(this.sim.breakDeadlock());
        else this.processEvents(this.sim.swapAnyIdlePage());
      }
      if (pressed(1)) this.processEvents(this.sim.breakDeadlock());
      if (pressed(2)) this.processEvents(this.sim.swapAnyIdlePage());
      if (pressed(9)) this.hooks?.onRequestPause();
      this.lastGamepadButtons = pad.buttons.map((b) => b.pressed);
    }
    processEvents(events) {
      for (const ev of events) {
        switch (ev.type) {
          case "context_switch": {
            this.hooks?.sound.play("switch", { jitter: 0.06 });
            const rect = this.layout.laneRects[ev.laneId ?? 0];
            if (rect) {
              const lane = this.sim.lanes[ev.laneId ?? 0];
              this.emitSparks(rect.x + 8, rect.y + rect.h / 2, lane?.color ?? 5688562, 9);
            }
            break;
          }
          case "task_complete": {
            this.hooks?.sound.play("task_done");
            const rect = this.layout.laneRects[ev.laneId ?? 0];
            if (rect) {
              const lane = this.sim.lanes[ev.laneId ?? 0];
              this.emitSparks(rect.x + rect.w - 40, rect.y + rect.h / 2, lane?.color ?? 5432744, 14);
              this.spawnFloater(rect.x + rect.w - 60, rect.y + 12, "+50 TASK DONE!", lane?.hex ?? "#52e5a8");
            }
            break;
          }
          case "page_swapped": {
            if (this.screenMode === "playing") {
              this.hooks?.sound.play("swap", { jitter: 0.04 });
            }
            const slotRect = this.layout.ramSlotRects[ev.slotIndex ?? 0];
            if (slotRect) {
              this.spawnSuitcaseSwap(
                slotRect.x + slotRect.w / 2,
                slotRect.y + slotRect.h / 2,
                this.layout.cratePos.x,
                this.layout.cratePos.y - 8
              );
            }
            break;
          }
          case "ram_overflow": {
            this.hooks?.sound.play("warn");
            if (this.layout.ramArea) {
              this.spawnFloater(
                this.layout.ramArea.x + this.layout.ramArea.w * 0.4,
                this.layout.ramArea.y - 6,
                "RAM FULL! Swap IDLE pages!",
                "#ff6b6b"
              );
            }
            break;
          }
          case "deadlock_start": {
            this.hooks?.sound.play("deadlock_warn");
            this.deadlockWarnAcc = 0;
            break;
          }
          case "deadlock_broken": {
            this.hooks?.sound.play("deadlock_break");
            if (this.deadlockGears[0]) {
              this.emitSparks(this.deadlockGears[0].x, this.deadlockGears[0].y, 5432744, 18);
              this.spawnFloater(this.deadlockGears[0].x, this.deadlockGears[0].y - 18, "DEADLOCK BROKEN! +85", "#52e5a8");
            }
            break;
          }
          case "starve_tick": {
            this.hooks?.sound.play("warn", { volume: 0.45, minGapMs: 700 });
            break;
          }
          case "tooltip": {
            if (this.screenMode === "playing") {
              this.hooks?.sound.play("ui");
            }
            break;
          }
          case "victory": {
            this.screenMode = "victory";
            this.hooks?.sound.play("victory");
            this.hooks?.onScreenChange("victory");
            this.hooks?.onShiftVictory(this.sim);
            break;
          }
          case "panic": {
            this.screenMode = "gameover";
            this.hooks?.sound.play("panic");
            this.hooks?.onScreenChange("gameover");
            this.hooks?.onShiftPanic(this.sim);
            break;
          }
        }
      }
    }
    spawnSuitcaseSwap(startX, startY, endX, endY) {
      const sprite = this.add.image(startX, startY, "memory_suitcase").setDepth(60).setScale(0.18);
      this.suitcases.push({
        sprite,
        startX,
        startY,
        endX,
        endY,
        t: 0,
        duration: 0.56
      });
      this.emitSparks(startX, startY, 5432744, 8);
    }
    spawnFloater(x, y, message, color) {
      const txt = this.add.text(x, y, message, {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color,
        stroke: "#08101c",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(75);
      this.floaters.push({ text: txt, vy: -34, life: 0, maxLife: 1.05 });
    }
    emitSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + Math.random() * 0.5;
        const spd = 45 + Math.random() * 115;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color,
          size: 2.2 + Math.random() * 2.5,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.25
        });
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.08);
      this.pollGamepad();
      if (this.screenMode === "playing") {
        const events = this.sim.step(dt);
        this.processEvents(events);
        if (this.sim.deadlock && this.sim.activeTooltip?.id !== "deadlock") {
          this.deadlockWarnAcc += dt;
          if (this.deadlockWarnAcc >= 2.2) {
            this.deadlockWarnAcc = 0;
            this.hooks?.sound.play("deadlock_warn", { volume: 0.45, minGapMs: 1200 });
          }
        }
      } else if (this.screenMode === "title") {
        const events = this.sim.stepAttract(dt);
        this.processEvents(events);
      }
      this.updateAnimations(dt);
      this.renderFrame();
    }
    updateAnimations(dt) {
      this.visualTime += dt;
      this.crateBounce = Math.max(0, this.crateBounce - dt * 4.5);
      const spinSpeed = this.sim.deadlock ? 0.35 : 0.8 + this.sim.cpuUtilization / 100 * 1.4;
      this.cpuSprite.rotation += spinSpeed * dt;
      const activeRect = this.layout.laneRects[this.sim.activeLane];
      if (activeRect) {
        const targetY = activeRect.y + activeRect.h / 2;
        this.beamCurrentY += (targetY - this.beamCurrentY) * Math.min(1, dt * 18);
      }
      for (let i = this.suitcases.length - 1; i >= 0; i--) {
        const sc = this.suitcases[i];
        sc.t += dt / sc.duration;
        if (sc.t >= 1) {
          sc.sprite.destroy();
          this.suitcases.splice(i, 1);
          this.crateBounce = 1;
          this.emitSparks(this.layout.cratePos.x, this.layout.cratePos.y - 6, 16234837, 10);
          if (this.screenMode === "playing") {
            this.spawnFloater(this.layout.cratePos.x, this.layout.cratePos.y - 30, "+1 RAM Freed!", "#52e5a8");
          }
          continue;
        }
        const p = sc.t < 0.5 ? 2 * sc.t * sc.t : 1 - Math.pow(-2 * sc.t + 2, 2) / 2;
        const arc = Math.sin(sc.t * Math.PI) * 34;
        const x = import_phaser.default.Math.Linear(sc.startX, sc.endX, p);
        const y = import_phaser.default.Math.Linear(sc.startY, sc.endY, p) - arc;
        const scalePop = sc.t < 0.2 ? import_phaser.default.Math.Linear(0.14, 0.24, sc.t / 0.2) : sc.t > 0.8 ? import_phaser.default.Math.Linear(0.24, 0.12, (sc.t - 0.8) / 0.2) : 0.24;
        sc.sprite.setPosition(x, y).setScale(scalePop).setRotation(Math.sin(sc.t * Math.PI * 3) * 0.16);
      }
      if (this.crateSprite.visible) {
        const base = this.layout.cratePos.size / 256;
        const sx = base * (1 + this.crateBounce * 0.16);
        const sy = base * (1 - this.crateBounce * 0.12);
        this.crateSprite.setScale(sx, sy);
      }
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const fl = this.floaters[i];
        fl.life += dt;
        if (fl.life >= fl.maxLife) {
          fl.text.destroy();
          this.floaters.splice(i, 1);
          continue;
        }
        fl.text.y += fl.vy * dt;
        fl.text.setAlpha(1 - fl.life / fl.maxLife);
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= 0.94;
        sp.vy *= 0.94;
      }
    }
    renderFrame() {
      const g = this.panelGfx;
      const d = this.dynamicGfx;
      const fx = this.fxGfx;
      g.clear();
      d.clear();
      fx.clear();
      const { hudRect, cpuRect, laneRects, ramArea, ramSlotRects, swapBtnRect, isPortrait, isCompact } = this.layout;
      g.fillStyle(989224, 0.92);
      g.fillRoundedRect(hudRect.x, hudRect.y, hudRect.w, hudRect.h, 12);
      g.lineStyle(1.5, 3892104, 0.7);
      g.strokeRoundedRect(hudRect.x, hudRect.y, hudRect.w, hudRect.h, 12);
      const muted = this.hooks?.sound.isMuted() ?? false;
      g.fillStyle(muted ? 4071976 : 1978442, 0.95);
      g.fillRoundedRect(this.muteBtnRect.x, this.muteBtnRect.y, this.muteBtnRect.w, this.muteBtnRect.h, 8);
      g.lineStyle(1, muted ? 16739179 : 5688562, 0.65);
      g.strokeRoundedRect(this.muteBtnRect.x, this.muteBtnRect.y, this.muteBtnRect.w, this.muteBtnRect.h, 8);
      this.muteBtnText.setText(muted ? "MUTE" : "SFX");
      g.fillStyle(1978442, 0.95);
      g.fillRoundedRect(this.pauseBtnRect.x, this.pauseBtnRect.y, this.pauseBtnRect.w, this.pauseBtnRect.h, 8);
      g.lineStyle(1, 5688562, 0.65);
      g.strokeRoundedRect(this.pauseBtnRect.x, this.pauseBtnRect.y, this.pauseBtnRect.w, this.pauseBtnRect.h, 8);
      const leftSafe = isCompact ? 12 : 16;
      const rightLimit = this.muteBtnRect.x - 10;
      const timeStr = this.sim.shift.durationSec > 0 ? `${Math.floor(this.sim.timeRemaining / 60)}:${String(Math.ceil(this.sim.timeRemaining) % 60).padStart(2, "0")}` : `${Math.floor(this.sim.elapsed)}s`;
      const ramUsed = this.sim.getRamUsed();
      const ramTotal = this.sim.ramSlots.length;
      const stab = Math.round(this.sim.stability);
      const stabColor = stab > 60 ? 5432744 : stab > 30 ? 16234837 : 16739179;
      const stabHex = stab > 60 ? "#52e5a8" : stab > 30 ? "#f7b955" : "#ff6b6b";
      if (isPortrait) {
        const row1Y = hudRect.y + 18;
        const row2Y = hudRect.y + 44;
        this.hudShiftText.setPosition(hudRect.x + leftSafe, row1Y).setFontSize("12px").setText(`${this.sim.shift.code} \u2022 ${timeStr}`);
        this.hudTimerText.setVisible(false);
        this.hudCpuText.setPosition(hudRect.x + leftSafe, row2Y).setFontSize("12px").setText(`CPU ${Math.round(this.sim.cpuUtilization)}%`);
        this.hudRamText.setVisible(this.sim.shift.enableRam).setPosition(hudRect.x + leftSafe + 72, row2Y).setFontSize("12px").setText(`RAM ${ramUsed}/${ramTotal}`);
        this.hudStabText.setPosition(rightLimit, row1Y).setOrigin(1, 0.5).setFontSize("12px").setColor(stabHex).setText(`STAB ${stab}%`);
        this.hudScoreText.setPosition(rightLimit, row2Y).setOrigin(1, 0.5).setFontSize("12px").setText(`PTS ${Math.round(this.sim.score)}`);
      } else {
        const cy = hudRect.y + hudRect.h / 2;
        const fs = isCompact ? "12px" : "14px";
        this.hudShiftText.setPosition(hudRect.x + leftSafe, cy).setFontSize(fs).setText(this.sim.shift.code);
        this.hudTimerText.setVisible(true).setPosition(hudRect.x + leftSafe + (isCompact ? 68 : 88), cy).setFontSize(fs).setText(`TIME ${timeStr}`);
        this.hudCpuText.setPosition(hudRect.x + leftSafe + (isCompact ? 132 : 168), cy).setFontSize(fs).setText(`CPU ${Math.round(this.sim.cpuUtilization)}%`);
        this.hudRamText.setVisible(this.sim.shift.enableRam).setPosition(hudRect.x + leftSafe + (isCompact ? 208 : 265), cy).setFontSize(fs).setColor(ramUsed >= ramTotal ? "#ff6b6b" : "#f7b955").setText(`RAM ${ramUsed}/${ramTotal}`);
        const stabBarW = isCompact ? 76 : 112;
        const stabX = Math.min(rightLimit - 175, hudRect.x + hudRect.w * 0.55);
        this.hudStabText.setPosition(stabX, cy).setOrigin(0, 0.5).setFontSize(fs).setColor(stabHex).setText(`STAB ${stab}%`);
        const barX = stabX + (isCompact ? 72 : 88);
        if (barX + stabBarW < rightLimit - 74) {
          d.fillStyle(1779515, 1);
          d.fillRoundedRect(barX, cy - 6, stabBarW, 12, 5);
          d.fillStyle(stabColor, 1);
          d.fillRoundedRect(barX, cy - 6, Math.max(2, stabBarW * (stab / 100)), 12, 5);
        }
        this.hudScoreText.setPosition(rightLimit, cy).setOrigin(1, 0.5).setFontSize(fs).setText(`SCORE ${Math.round(this.sim.score)}`);
      }
      g.fillStyle(1121069, 0.92);
      g.fillRoundedRect(cpuRect.x, cpuRect.y, cpuRect.w, cpuRect.h, 14);
      const activeLaneObj = this.sim.lanes[this.sim.activeLane];
      const activeColor = activeLaneObj?.color ?? 5688562;
      g.lineStyle(2, activeColor, 0.55 + this.sim.contextSwitchFlash * 0.45);
      g.strokeRoundedRect(cpuRect.x, cpuRect.y, cpuRect.w, cpuRect.h, 14);
      d.fillStyle(activeColor, 0.14 + this.sim.contextSwitchFlash * 0.16);
      d.fillCircle(this.cpuSprite.x, this.cpuSprite.y, (isPortrait ? 30 : 54) + Math.sin(this.visualTime * 5) * 3);
      this.cpuSubLabel.setText(
        isPortrait ? `Running: ${activeLaneObj?.shortName ?? ""} \u2022 ${Math.floor(this.sim.msClock)} ms` : `${Math.floor(this.sim.msClock)} ms`
      );
      const targetLaneRect = laneRects[this.sim.activeLane];
      if (targetLaneRect) {
        const startX = isPortrait ? this.cpuSprite.x : cpuRect.x + cpuRect.w - 4;
        const startY = isPortrait ? cpuRect.y + cpuRect.h - 2 : this.cpuSprite.y;
        const endX = isPortrait ? targetLaneRect.x + 18 : targetLaneRect.x + 4;
        const endY = this.beamCurrentY;
        d.lineStyle(isCompact ? 4 : 6, activeColor, 0.25);
        d.beginPath();
        d.moveTo(startX, startY);
        d.lineTo((startX + endX) / 2, startY);
        d.lineTo((startX + endX) / 2, endY);
        d.lineTo(endX, endY);
        d.strokePath();
        d.lineStyle(2.5, activeColor, 0.95);
        d.beginPath();
        d.moveTo(startX, startY);
        d.lineTo((startX + endX) / 2, startY);
        d.lineTo((startX + endX) / 2, endY);
        d.lineTo(endX, endY);
        d.strokePath();
        const pulseT = this.visualTime * 2.8 % 1;
        let px = startX;
        let py = startY;
        const midX = (startX + endX) / 2;
        if (pulseT < 0.33) {
          px = import_phaser.default.Math.Linear(startX, midX, pulseT / 0.33);
          py = startY;
        } else if (pulseT < 0.66) {
          px = midX;
          py = import_phaser.default.Math.Linear(startY, endY, (pulseT - 0.33) / 0.33);
        } else {
          px = import_phaser.default.Math.Linear(midX, endX, (pulseT - 0.66) / 0.34);
          py = endY;
        }
        d.fillStyle(16777215, 0.95);
        d.fillCircle(px, py, 4.5);
      }
      for (let i = 0; i < this.sim.lanes.length; i++) {
        const lane = this.sim.lanes[i];
        const r = laneRects[i];
        if (!r) continue;
        const tpl = PROCESS_TEMPLATES[lane.kind];
        const isActive = i === this.sim.activeLane && !lane.isDeadlocked;
        const dangerPulse = 0.5 + 0.5 * Math.sin(this.visualTime * 11);
        const bgCol = lane.isDeadlocked ? 2954268 : isActive ? 1583424 : 1186862;
        g.fillStyle(bgCol, 0.94);
        g.fillRoundedRect(r.x, r.y, r.w, r.h, 12);
        const borderCol = lane.isDeadlocked ? 16731482 : lane.isStarved ? 16739179 : isActive ? lane.color : 2900060;
        const borderAlpha = lane.isDeadlocked || lane.isStarved ? 0.55 + dangerPulse * 0.45 : isActive ? 1 : 0.7;
        g.lineStyle(isActive || lane.isDeadlocked ? 2.5 : 1.5, borderCol, borderAlpha);
        g.strokeRoundedRect(r.x, r.y, r.w, r.h, 12);
        d.fillStyle(isActive ? lane.color : 3163489, 1);
        d.fillCircle(r.x + 2, r.y + r.h / 2, isActive ? 6 : 4);
        const iconSize = Math.min(r.h * 0.66, isCompact ? 38 : 54);
        const iconX = r.x + 14 + iconSize / 2;
        const iconY = r.y + r.h / 2;
        this.laneIcons[i].setPosition(iconX, iconY).setScale(iconSize / 256);
        d.fillStyle(isActive ? lane.color : 9349318, 1);
        d.fillRoundedRect(r.x + 10, r.y + 7, 18, 16, 4);
        this.laneKeyTexts[i].setPosition(r.x + 19, r.y + 15);
        const infoX = iconX + iconSize / 2 + (isCompact ? 8 : 12);
        const infoW = Math.min(isCompact ? 132 : 185, r.w * 0.34);
        const ultraShortLane = r.h < 64;
        this.laneNameTexts[i].setPosition(infoX, ultraShortLane ? r.y + r.h * 0.3 : r.y + r.h * 0.28).setFontSize(isCompact ? "13px" : "16px").setColor(isActive ? "#ffffff" : "#d2e2f5").setText(isCompact ? lane.shortName : lane.name);
        const statusStr = lane.isDeadlocked ? `LOCKED: ${lane.heldResource}` : lane.buffer <= 1 ? tpl.starvedStatus : lane.buffer < 35 ? tpl.warnStatus : isActive ? `RUNNING \u2022 ${tpl.okStatus}` : "Waiting for CPU slice";
        const statusColor = lane.isDeadlocked || lane.buffer <= 1 ? "#ff7b82" : lane.buffer < 35 ? "#f7b955" : isActive ? lane.hex : "#8aa2bf";
        this.laneStatusTexts[i].setVisible(!ultraShortLane).setPosition(infoX, r.y + r.h * 0.54).setFontSize(isCompact ? "10.5px" : "12px").setColor(statusColor).setText(statusStr);
        const pBtnW = isCompact ? 58 : 68;
        const pBtnH = isCompact ? 19 : 22;
        const pBtnRect = {
          x: infoX,
          y: r.y + r.h - pBtnH - 6,
          w: pBtnW,
          h: pBtnH
        };
        this.lanePriorityRects[i] = pBtnRect;
        const pCol = lane.priority === "HIGH" ? 5432744 : lane.priority === "MED" ? 5688562 : 7308707;
        g.fillStyle(pCol, lane.priority === "HIGH" ? 0.25 : 0.14);
        g.fillRoundedRect(pBtnRect.x, pBtnRect.y, pBtnRect.w, pBtnRect.h, 6);
        g.lineStyle(1, pCol, 0.7);
        g.strokeRoundedRect(pBtnRect.x, pBtnRect.y, pBtnRect.w, pBtnRect.h, 6);
        this.lanePriorityTexts[i].setPosition(pBtnRect.x + pBtnRect.w / 2, pBtnRect.y + pBtnRect.h / 2).setFontSize(isCompact ? "10px" : "11px").setColor(lane.priority === "HIGH" ? "#52e5a8" : "#d4e5f7").setText(`\u25B2 ${lane.priority}`);
        const rightX = infoX + infoW + (isCompact ? 6 : 12);
        const rightW = Math.max(80, r.x + r.w - rightX - 12);
        const tlY = r.y + (isCompact ? 8 : 11);
        const tlH = Math.max(14, r.h * 0.28);
        d.fillStyle(725536, 0.9);
        d.fillRoundedRect(rightX, tlY, rightW, tlH, 5);
        const slots = lane.timeline.length;
        const cellGap = 2;
        const cellW = Math.max(2, (rightW - 6 - cellGap * (slots - 1)) / slots);
        for (let s = 0; s < slots; s++) {
          const val = lane.timeline[s];
          const cx = rightX + 3 + s * (cellW + cellGap);
          if (val === 1) {
            d.fillStyle(lane.color, 0.92);
          } else if (val === 2) {
            d.fillStyle(16731482, 0.85);
          } else {
            d.fillStyle(2043204, 0.7);
          }
          d.fillRoundedRect(cx, tlY + 3, cellW, tlH - 6, 2);
        }
        const bufY = tlY + tlH + (isCompact ? 7 : 10);
        const barH = isCompact ? 10 : 12;
        const bufCol = lane.buffer > 50 ? 5432744 : lane.buffer > 25 ? 16234837 : 16734822;
        d.fillStyle(791587, 1);
        d.fillRoundedRect(rightX, bufY, rightW, barH, 5);
        d.fillStyle(bufCol, 1);
        d.fillRoundedRect(rightX, bufY, Math.max(2, rightW * (lane.buffer / 100)), barH, 5);
        const progY = bufY + barH + (isCompact ? 6 : 8);
        const progH = isCompact ? 7 : 8;
        d.fillStyle(791587, 1);
        d.fillRoundedRect(rightX, progY, rightW, progH, 4);
        d.fillStyle(lane.color, 0.85);
        d.fillRoundedRect(rightX, progY, Math.max(2, rightW * (lane.progress / 100)), progH, 4);
        this.laneMetaTexts[i].setPosition(r.x + r.w - 12, r.y + r.h - (isCompact ? 10 : 12)).setFontSize(isCompact ? "10px" : "11.5px").setText(`BUFFER ${Math.round(lane.buffer)}%  \u2022  DONE ${lane.tasksCompleted}`);
      }
      if (this.sim.shift.enableRam && ramArea) {
        const ramFull = this.sim.getRamUsed() >= this.sim.ramSlots.length;
        const overflowAlpha = this.sim.ramOverflowFlash;
        g.fillStyle(ramFull ? 2495778 : 1055276, 0.94);
        g.fillRoundedRect(ramArea.x, ramArea.y, ramArea.w, ramArea.h, 14);
        g.lineStyle(ramFull ? 2.5 : 1.5, ramFull || overflowAlpha > 0.1 ? 16739179 : 3892104, 0.85);
        g.strokeRoundedRect(ramArea.x, ramArea.y, ramArea.w, ramArea.h, 14);
        const pulse = 0.5 + 0.5 * Math.sin(this.visualTime * 6.5);
        let idleCount = 0;
        for (let i = 0; i < ramSlotRects.length; i++) {
          const sr = ramSlotRects[i];
          const page = this.sim.ramSlots[i];
          if (!page) {
            g.fillStyle(791586, 0.85);
            g.fillRoundedRect(sr.x, sr.y, sr.w, sr.h, 8);
            g.lineStyle(1, 2768476, 0.65);
            g.strokeRoundedRect(sr.x, sr.y, sr.w, sr.h, 8);
            this.ramSlotTexts[i].setPosition(sr.x + sr.w / 2, sr.y + sr.h / 2).setColor("#556b8a").setText("FREE");
          } else if (page.state === "idle") {
            idleCount++;
            g.fillStyle(1784902, 0.95);
            g.fillRoundedRect(sr.x, sr.y, sr.w, sr.h, 8);
            g.lineStyle(2, 5432744, 0.6 + pulse * 0.4);
            g.strokeRoundedRect(sr.x, sr.y, sr.w, sr.h, 8);
            d.fillStyle(page.ownerColor, 0.9);
            d.fillRoundedRect(sr.x + 4, sr.y + 4, sr.w - 8, 5, 2);
            this.ramSlotTexts[i].setPosition(sr.x + sr.w / 2, sr.y + sr.h / 2 + 2).setColor("#7bf7c6").setText(`${page.ownerLabel}
IDLE`);
          } else {
            g.fillStyle(1714240, 0.95);
            g.fillRoundedRect(sr.x, sr.y, sr.w, sr.h, 8);
            g.lineStyle(1.5, page.ownerColor, 0.85);
            g.strokeRoundedRect(sr.x, sr.y, sr.w, sr.h, 8);
            d.fillStyle(page.ownerColor, 1);
            d.fillRoundedRect(sr.x + 4, sr.y + 4, sr.w - 8, 5, 2);
            this.ramSlotTexts[i].setPosition(sr.x + sr.w / 2, sr.y + sr.h / 2 + 2).setColor("#e4f0ff").setText(`${page.ownerLabel}
ACT`);
          }
        }
        const canSwap = idleCount > 0;
        g.fillStyle(canSwap ? 5432744 : 2504013, canSwap ? 0.92 : 0.7);
        g.fillRoundedRect(swapBtnRect.x, swapBtnRect.y, swapBtnRect.w, swapBtnRect.h, 9);
        g.lineStyle(1.5, canSwap ? 11927521 : 4545920, 0.9);
        g.strokeRoundedRect(swapBtnRect.x, swapBtnRect.y, swapBtnRect.w, swapBtnRect.h, 9);
        this.swapBtnText.setColor(canSwap ? "#07141e" : "#7f95b3").setText(canSwap ? `SWAP (${idleCount})` : "SWAP IDLE");
        this.crateCountText.setText(`DISK: ${this.sim.diskSwappedCount}`);
      }
      const dl = this.sim.deadlock;
      if (dl && laneRects[dl.laneA] && laneRects[dl.laneB]) {
        const rA = laneRects[dl.laneA];
        const rB = laneRects[dl.laneB];
        const shakeX = Math.sin(this.visualTime * 54) * 3.2;
        const shakeY = Math.cos(this.visualTime * 47) * 2.6;
        const flash = 0.55 + 0.45 * Math.sin(this.visualTime * 14);
        const gearSize = isCompact ? 34 : 44;
        const ax = rA.x + rA.w * 0.56;
        const ay = rA.y + rA.h / 2;
        const bx = rB.x + rB.w * 0.56;
        const by = rB.y + rB.h / 2;
        this.deadlockGears[0].setVisible(true).setPosition(ax - gearSize * 0.36 + shakeX, ay + shakeY).setScale(gearSize / 256).setRotation(this.visualTime * 3.8 + Math.sin(this.visualTime * 28) * 0.25).setAlpha(0.75 + flash * 0.25);
        this.deadlockGears[1].setVisible(true).setPosition(ax + gearSize * 0.36 - shakeX, ay - shakeY).setScale(gearSize * 0.84 / 256).setRotation(-this.visualTime * 3.8 - Math.sin(this.visualTime * 28) * 0.25).setAlpha(0.75 + flash * 0.25);
        this.deadlockGears[2].setVisible(true).setPosition(bx - gearSize * 0.36 - shakeX, by + shakeY).setScale(gearSize / 256).setRotation(-this.visualTime * 3.8 + Math.sin(this.visualTime * 28) * 0.25).setAlpha(0.75 + flash * 0.25);
        this.deadlockGears[3].setVisible(true).setPosition(bx + gearSize * 0.36 + shakeX, by - shakeY).setScale(gearSize * 0.84 / 256).setRotation(this.visualTime * 3.8 - Math.sin(this.visualTime * 28) * 0.25).setAlpha(0.75 + flash * 0.25);
        fx.lineStyle(3.5, 16726862, 0.55 + flash * 0.45);
        fx.beginPath();
        fx.moveTo(ax, ay);
        fx.lineTo(ax + 44, (ay + by) / 2);
        fx.lineTo(bx, by);
        fx.strokePath();
        const btnW = isCompact ? 142 : 168;
        const btnH = 44;
        const midX = Math.min(this.layout.w - btnW / 2 - 14, ax + 52);
        const midY = (ay + by) / 2;
        this.deadlockBtnRect = { x: midX - btnW / 2, y: midY - btnH / 2, w: btnW, h: btnH };
        fx.fillStyle(14231096, 0.96);
        fx.fillRoundedRect(this.deadlockBtnRect.x, this.deadlockBtnRect.y, btnW, btnH, 10);
        fx.lineStyle(2.5, 16761543, 0.65 + flash * 0.35);
        fx.strokeRoundedRect(this.deadlockBtnRect.x, this.deadlockBtnRect.y, btnW, btnH, 10);
        this.deadlockBadgeText.setVisible(true).setPosition(midX, midY).setText(`BREAK LOCK! (${Math.ceil(dl.timer)}s)`);
      } else {
        for (const gear of this.deadlockGears) gear.setVisible(false);
        this.deadlockBadgeText.setVisible(false);
        this.deadlockBtnRect = { x: 0, y: 0, w: 0, h: 0 };
      }
      for (const sp of this.sparks) {
        const alpha = 1 - sp.life / sp.maxLife;
        fx.fillStyle(sp.color, alpha);
        fx.fillCircle(sp.x, sp.y, sp.size * alpha);
      }
      this.renderTooltipBubble();
    }
    renderTooltipBubble() {
      const tip = this.screenMode === "playing" ? this.sim.activeTooltip : null;
      this.tooltipGfx.clear();
      if (!tip) {
        this.tooltipTitle.setVisible(false);
        this.tooltipBody.setVisible(false);
        this.tooltipActionText.setVisible(false);
        this.tooltipBtnText.setVisible(false);
        this.tooltipBtnRect = { x: 0, y: 0, w: 0, h: 0 };
        return;
      }
      const { w, h, hudRect, cpuRect, laneRects, ramArea, isCompact } = this.layout;
      const bubbleW = Math.min(isCompact ? 310 : 390, w - 24);
      this.tooltipTitle.setVisible(true).setFontSize(isCompact ? "13.5px" : "15px").setText(
        tip.stepIndex ? `${tip.title} (${tip.stepIndex}/${tip.totalSteps})` : tip.title
      );
      this.tooltipBody.setVisible(true).setFontSize(isCompact ? "12px" : "13px").setWordWrapWidth(bubbleW - 28).setText(tip.body);
      this.tooltipActionText.setVisible(Boolean(tip.actionHint)).setFontSize(isCompact ? "11.5px" : "12px").setText(tip.actionHint ?? "");
      const bodyH = this.tooltipBody.height;
      const bubbleH = 14 + 22 + bodyH + 10 + 36 + 10;
      let targetX = w / 2;
      let targetY = hudRect.y + hudRect.h + 90;
      if (tip.target === "cpu") {
        if (this.layout.isPortrait) {
          targetX = cpuRect.x + cpuRect.w * 0.5;
          targetY = cpuRect.y + cpuRect.h + 4;
        } else {
          targetX = cpuRect.x + cpuRect.w + bubbleW * 0.5 + 18;
          targetY = cpuRect.y + cpuRect.h * 0.5;
        }
      } else if (tip.target === "lane0" && laneRects[0]) {
        targetX = laneRects[0].x + laneRects[0].w * 0.52;
        targetY = laneRects[0].y;
      } else if (tip.target === "lane1" && laneRects[1]) {
        targetX = laneRects[1].x + laneRects[1].w * 0.52;
        targetY = laneRects[1].y;
      } else if (tip.target === "ram" && ramArea) {
        targetX = ramArea.x + ramArea.w * 0.4;
        targetY = ramArea.y;
      } else if (tip.target === "deadlock" && this.sim.deadlock) {
        const rA = laneRects[this.sim.deadlock.laneA] ?? laneRects[0];
        targetX = Math.max(bubbleW * 0.5 + 16, (this.deadlockBtnRect.x || w * 0.5) - bubbleW * 0.5 - 16);
        targetY = rA ? rA.y + rA.h + 8 : h * 0.45;
      }
      let bx = import_phaser.default.Math.Clamp(targetX - bubbleW / 2, 12, w - bubbleW - 12);
      let by = targetY - bubbleH - 14;
      let pointerDown = true;
      if (by < hudRect.y + hudRect.h + 6) {
        by = Math.min(h - bubbleH - 12, Math.max(hudRect.y + hudRect.h + 8, targetY + 14));
        pointerDown = false;
      }
      this.tooltipGfx.fillStyle(726568, 0.97);
      this.tooltipGfx.fillRoundedRect(bx, by, bubbleW, bubbleH, 12);
      this.tooltipGfx.lineStyle(2, 5688562, 0.95);
      this.tooltipGfx.strokeRoundedRect(bx, by, bubbleW, bubbleH, 12);
      const tipPx = import_phaser.default.Math.Clamp(targetX, bx + 24, bx + bubbleW - 24);
      if (pointerDown) {
        this.tooltipGfx.fillStyle(726568, 1);
        this.tooltipGfx.fillTriangle(tipPx - 10, by + bubbleH - 1, tipPx + 10, by + bubbleH - 1, tipPx, by + bubbleH + 11);
        this.tooltipGfx.lineStyle(2, 5688562, 0.95);
        this.tooltipGfx.lineBetween(tipPx - 10, by + bubbleH, tipPx, by + bubbleH + 11);
        this.tooltipGfx.lineBetween(tipPx + 10, by + bubbleH, tipPx, by + bubbleH + 11);
      }
      this.tooltipTitle.setPosition(bx + 14, by + 12);
      this.tooltipBody.setPosition(bx + 14, by + 35);
      const footerY = by + bubbleH - 24;
      const btnW = 86;
      const btnH = 30;
      this.tooltipBtnRect = { x: bx + bubbleW - btnW - 12, y: footerY - btnH / 2, w: btnW, h: btnH };
      this.tooltipActionText.setPosition(bx + 14, footerY).setWordWrapWidth(bubbleW - btnW - 34);
      this.tooltipGfx.fillStyle(5432744, 1);
      this.tooltipGfx.fillRoundedRect(this.tooltipBtnRect.x, this.tooltipBtnRect.y, btnW, btnH, 8);
      this.tooltipBtnText.setVisible(true).setPosition(this.tooltipBtnRect.x + btnW / 2, this.tooltipBtnRect.y + btnH / 2).setText(tip.stepIndex && tip.stepIndex < (tip.totalSteps ?? 3) ? "Next \u2192" : "Got it!");
    }
    getShiftById(id) {
      return SHIFTS.find((s) => s.id === id) ?? SHIFTS[0];
    }
  };

  // src/ui/OverlayUI.ts
  var OverlayUI = class {
    root;
    callbacks;
    selectedShiftId = 1;
    progress = { unlockedShift: 1, bestScore: 0, completedShifts: [] };
    constructor(root, callbacks) {
      this.root = root;
      this.callbacks = callbacks;
    }
    setProgress(progress) {
      this.progress = progress;
    }
    hideAll() {
      this.root.innerHTML = "";
    }
    showTitle(selectedShiftId) {
      if (selectedShiftId) this.selectedShiftId = selectedShiftId;
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const controlHint = isCoarse ? "Tap process lanes to switch CPU slices \u2022 Tap glowing IDLE RAM to swap \u2022 Tap grinding red gears to break deadlocks" : "Click lanes (or keys 1\u20134 / \u2191\u2193) to switch CPU \u2022 Click IDLE RAM (or S) to swap \u2022 Click red gears (or B) to break deadlocks";
      const shiftCardsHtml = SHIFTS.map((s) => {
        const done = this.progress.completedShifts.includes(s.id);
        const selected = s.id === this.selectedShiftId;
        const badge = done ? "\u2713 Cleared" : s.tag;
        return `
        <button type="button" class="shift-btn ${selected ? "selected" : ""}" data-shift-id="${s.id}">
          <div class="shift-btn-head">
            <span>${s.code}: ${s.title}</span>
            <span class="shift-tag">${badge}</span>
          </div>
          <div class="shift-desc">${s.description}</div>
        </button>
      `;
      }).join("");
      this.root.innerHTML = `
      <div class="modal-backdrop" id="title-modal">
        <div class="desk-card" role="dialog" aria-label="Kernel Clockwork Title Screen">
          <div class="badge-pill">OS Kernel Simulation \u2022 K\u201312 Computer Science</div>
          <h1 class="title-heading">KERNEL CLOCKWORK</h1>
          <p class="title-sub">
            Step into the Operating System scheduler\u2019s seat! Slice milliseconds across apps with one CPU core, pack idle memory pages to disk in tiny suitcases, and untangle circular deadlocks.
          </p>
          <div class="shift-grid" id="shift-grid">
            ${shiftCardsHtml}
          </div>
          <div class="fact-box">${controlHint}</div>
          <div class="cta-row">
            <button type="button" class="btn-primary" id="btn-start-shift">Start ${this.getSelectedShift().code}</button>
            <button type="button" class="btn-secondary" id="btn-glossary-title">OS Field Guide</button>
          </div>
        </div>
      </div>
    `;
      const grid = this.root.querySelector("#shift-grid");
      grid?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-shift-id]");
        if (!btn) return;
        const id = Number(btn.dataset.shiftId);
        if (!Number.isFinite(id)) return;
        this.callbacks.onClickSfx();
        this.selectedShiftId = id;
        this.showTitle(id);
      });
      this.root.querySelector("#btn-start-shift")?.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onStartShift(this.selectedShiftId);
      });
      this.root.querySelector("#btn-glossary-title")?.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.showGlossary(true);
      });
    }
    showPause() {
      const cards = GLOSSARY_CARDS.map(
        (c) => `
        <div class="glossary-item">
          <h4>${c.term}</h4>
          <p>${c.plain}</p>
        </div>
      `
      ).join("");
      this.root.innerHTML = `
      <div class="modal-backdrop" id="pause-modal">
        <div class="desk-card" role="dialog" aria-label="Paused and OS Glossary">
          <div class="badge-pill">System Paused \u2022 OS Field Guide</div>
          <h2 class="title-heading" style="font-size: clamp(24px, 4vw, 34px);">Kernel Reference Desk</h2>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${cards}
          </div>
          <div class="cta-row">
            <button type="button" class="btn-primary" id="btn-resume">Resume Shift</button>
            <button type="button" class="btn-secondary" id="btn-retry-pause">Restart Shift</button>
            <button type="button" class="btn-secondary" id="btn-menu-pause">All Shifts</button>
          </div>
        </div>
      </div>
    `;
      this.root.querySelector("#btn-resume")?.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onResume();
      });
      this.root.querySelector("#btn-retry-pause")?.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onRetry();
      });
      this.root.querySelector("#btn-menu-pause")?.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onShowTitle();
      });
    }
    showGlossary(returnToTitle) {
      const cards = GLOSSARY_CARDS.map(
        (c) => `
        <div class="glossary-item">
          <h4>${c.term}</h4>
          <p>${c.plain}</p>
        </div>
      `
      ).join("");
      this.root.innerHTML = `
      <div class="modal-backdrop" id="glossary-modal">
        <div class="desk-card" role="dialog" aria-label="OS Field Guide">
          <div class="badge-pill">Plain-English OS Field Guide</div>
          <h2 class="title-heading" style="font-size: clamp(24px, 4vw, 32px);">How Your Computer Multitasks</h2>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${cards}
          </div>
          <div class="cta-row">
            <button type="button" class="btn-primary" id="btn-glossary-back">Back</button>
          </div>
        </div>
      </div>
    `;
      this.root.querySelector("#btn-glossary-back")?.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        if (returnToTitle) {
          this.showTitle(this.selectedShiftId);
        } else {
          this.callbacks.onResume();
        }
      });
    }
    showVictory(stats) {
      this.root.innerHTML = `
      <div class="modal-backdrop" id="victory-modal">
        <div class="desk-card win-accent" role="dialog" aria-label="Shift Complete">
          <div class="badge-pill win-pill">Shift Complete \u2022 Smooth Multitasking!</div>
          <h2 class="title-heading" style="font-size: clamp(26px, 4.2vw, 38px);">${stats.shift.code}: ${stats.shift.title}</h2>
          <div class="stats-grid">
            <div class="stat-box"><span class="stat-label">Score</span><span class="stat-val">${Math.round(stats.score)}</span></div>
            <div class="stat-box"><span class="stat-label">Stability</span><span class="stat-val">${Math.round(stats.stability)}%</span></div>
            <div class="stat-box"><span class="stat-label">CPU Switches</span><span class="stat-val">${stats.switches}</span></div>
            <div class="stat-box"><span class="stat-label">Pages Swapped</span><span class="stat-val">${stats.swaps}</span></div>
            ${stats.shift.enableDeadlocks ? `<div class="stat-box"><span class="stat-label">Deadlocks Broken</span><span class="stat-val">${stats.deadlocksBroken}</span></div>` : ""}
          </div>
          <div class="fact-box">
            <strong>Real-World OS Connection:</strong> ${stats.shift.realWorldFact}
          </div>
          <div class="cta-row">
            ${stats.hasNextShift ? `<button type="button" class="btn-primary" id="btn-next-shift">Next Shift \u2192</button>` : `<button type="button" class="btn-primary" id="btn-retry-win">Play Again</button>`}
            <button type="button" class="btn-secondary" id="btn-menu-win">All Shifts</button>
          </div>
        </div>
      </div>
    `;
      this.root.querySelector("#btn-next-shift")?.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onNextShift();
      });
      this.root.querySelector("#btn-retry-win")?.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onRetry();
      });
      this.root.querySelector("#btn-menu-win")?.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onShowTitle();
      });
    }
    showPanic(stats) {
      this.root.innerHTML = `
      <div class="modal-backdrop" id="panic-modal">
        <div class="desk-card panic-accent" role="dialog" aria-label="Kernel Panic System Freeze">
          <div class="badge-pill panic-pill">Kernel Panic \u2022 System Freeze</div>
          <h2 class="title-heading" style="font-size: clamp(26px, 4.2vw, 38px);">The Desktop Froze!</h2>
          <p class="title-sub" style="color:#ffd2d2;">${stats.reason}</p>
          <div class="stats-grid">
            <div class="stat-box"><span class="stat-label">Score</span><span class="stat-val">${Math.round(stats.score)}</span></div>
            <div class="stat-box"><span class="stat-label">CPU Switches</span><span class="stat-val">${stats.switches}</span></div>
            <div class="stat-box"><span class="stat-label">Pages Swapped</span><span class="stat-val">${stats.swaps}</span></div>
            ${stats.shift.enableDeadlocks ? `<div class="stat-box"><span class="stat-label">Deadlocks Broken</span><span class="stat-val">${stats.deadlocksBroken}</span></div>` : ""}
          </div>
          <div class="fact-box">
            <strong>Quick Tip:</strong> Keep Music &amp; Video Call slices rotating quickly, swap glowing IDLE RAM blocks into suitcases early, and tap grinding red gears right away!
          </div>
          <div class="cta-row">
            <button type="button" class="btn-primary" id="btn-retry-panic">Instant Retry</button>
            <button type="button" class="btn-secondary" id="btn-menu-panic">All Shifts</button>
          </div>
        </div>
      </div>
    `;
      this.root.querySelector("#btn-retry-panic")?.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onRetry();
      });
      this.root.querySelector("#btn-menu-panic")?.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onShowTitle();
      });
    }
    getSelectedShift() {
      return SHIFTS.find((s) => s.id === this.selectedShiftId) ?? SHIFTS[0];
    }
  };

  // src/main.ts
  var SAVE_KEY = "kernel_clockwork_progress_v1";
  var DEFAULT_PROGRESS = {
    unlockedShift: 1,
    bestScore: 0,
    completedShifts: []
  };
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const sound = new SoundManager();
    void sound.preload();
    let progress = await loadState(SAVE_KEY, DEFAULT_PROGRESS);
    if (!progress || !Array.isArray(progress.completedShifts)) {
      progress = { ...DEFAULT_PROGRESS };
    }
    const overlayRoot = document.getElementById("ui-overlay");
    const deskScene = new DeskScene();
    let currentShiftId = 1;
    const overlay = new OverlayUI(overlayRoot, {
      onStartShift: (shiftId) => {
        currentShiftId = shiftId;
        overlay.hideAll();
        deskScene.startShift(shiftId);
      },
      onResume: () => {
        overlay.hideAll();
        deskScene.setPaused(false);
      },
      onRetry: () => {
        overlay.hideAll();
        deskScene.startShift(currentShiftId);
      },
      onNextShift: () => {
        const nextId = Math.min(SHIFTS.length, currentShiftId + 1);
        currentShiftId = nextId;
        overlay.hideAll();
        deskScene.startShift(nextId);
      },
      onShowTitle: () => {
        deskScene.enterTitleMode();
        overlay.setProgress(progress);
        overlay.showTitle(currentShiftId);
      },
      onClickSfx: () => {
        sound.play("ui");
      }
    });
    overlay.setProgress(progress);
    deskScene.bindHooks({
      sound,
      onScreenChange: (_mode) => {
      },
      onRequestPause: () => {
        if (deskScene.screenMode === "playing") {
          deskScene.setPaused(true);
          overlay.showPause();
        } else if (deskScene.screenMode === "paused") {
          overlay.hideAll();
          deskScene.setPaused(false);
        }
      },
      onShiftVictory: (sim) => {
        const finalScore = Math.round(sim.score);
        if (!progress.completedShifts.includes(sim.shift.id)) {
          progress.completedShifts.push(sim.shift.id);
        }
        progress.unlockedShift = Math.max(progress.unlockedShift, Math.min(SHIFTS.length, sim.shift.id + 1));
        progress.bestScore = Math.max(progress.bestScore, finalScore);
        void saveState(SAVE_KEY, progress);
        overlay.setProgress(progress);
        overlay.showVictory({
          shift: sim.shift,
          score: finalScore,
          bestScore: progress.bestScore,
          switches: sim.totalSwitches,
          swaps: sim.totalSwaps,
          deadlocksBroken: sim.deadlocksBroken,
          stability: sim.stability,
          hasNextShift: sim.shift.id < SHIFTS.length
        });
      },
      onShiftPanic: (sim) => {
        const finalScore = Math.round(sim.score);
        progress.bestScore = Math.max(progress.bestScore, finalScore);
        void saveState(SAVE_KEY, progress);
        overlay.setProgress(progress);
        overlay.showPanic({
          shift: sim.shift,
          reason: sim.panicReason,
          score: finalScore,
          switches: sim.totalSwitches,
          swaps: sim.totalSwaps,
          deadlocksBroken: sim.deadlocksBroken
        });
      }
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0c121e",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [deskScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
      overlay.showTitle(1);
    });
    window.game = {
      get state() {
        const sim = deskScene.sim;
        return {
          screen: deskScene.screenMode,
          shiftId: sim?.shift?.id ?? 1,
          score: Math.round(sim?.score ?? 0),
          stability: Math.round(sim?.stability ?? 100),
          lives: sim && sim.stability > 0 ? 1 : 0,
          cpuUtilization: Math.round(sim?.cpuUtilization ?? 0),
          ramUsed: sim ? sim.getRamUsed() : 0,
          ramTotal: sim ? sim.ramSlots.length : 0,
          activeLane: sim?.activeLane ?? 0,
          deadlockActive: Boolean(sim?.deadlock),
          timeRemaining: Math.round(sim?.timeRemaining ?? 0),
          tasksCompleted: sim?.totalTasksCompleted ?? 0,
          tooltipActive: Boolean(sim?.activeTooltip),
          player: {
            activeLane: sim?.activeLane ?? 0,
            switches: sim?.totalSwitches ?? 0,
            swaps: sim?.totalSwaps ?? 0,
            deadlocksBroken: sim?.deadlocksBroken ?? 0
          }
        };
      },
      sim(seconds) {
        deskScene.stepDeterministic(seconds);
      },
      pause() {
        if (deskScene.screenMode === "playing") {
          deskScene.setPaused(true);
          overlay.showPause();
        }
      },
      resume() {
        if (deskScene.screenMode === "paused") {
          overlay.hideAll();
          deskScene.setPaused(false);
        }
      },
      startShift(shiftId = 1) {
        currentShiftId = shiftId;
        overlay.hideAll();
        deskScene.startShift(shiftId);
      },
      dismissTooltip() {
        if (deskScene.sim?.activeTooltip) {
          deskScene.sim.dismissTooltip();
        }
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVR0NmxONC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vc291bmQudHMiLCAiLi4vc3JjL2NvbmZpZy9zaGlmdHMudHMiLCAiLi4vc3JjL3NjZW5lcy9EZXNrU2NlbmUudHMiLCAiLi4vc3JjL3NpbS9TY2hlZHVsZXJTaW0udHMiLCAiLi4vc3JjL3VpL092ZXJsYXlVSS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgU291bmRNYW5hZ2VyIH0gZnJvbSAnLi9hdWRpby9zb3VuZCc7XG5pbXBvcnQgeyBTSElGVFMgfSBmcm9tICcuL2NvbmZpZy9zaGlmdHMnO1xuaW1wb3J0IHsgRGVza1NjZW5lIH0gZnJvbSAnLi9zY2VuZXMvRGVza1NjZW5lJztcbmltcG9ydCB7IFNhdmVQcm9ncmVzcywgU2NyZWVuTW9kZSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgT3ZlcmxheVVJIH0gZnJvbSAnLi91aS9PdmVybGF5VUknO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdrZXJuZWxfY2xvY2t3b3JrX3Byb2dyZXNzX3YxJztcbmNvbnN0IERFRkFVTFRfUFJPR1JFU1M6IFNhdmVQcm9ncmVzcyA9IHtcbiAgdW5sb2NrZWRTaGlmdDogMSxcbiAgYmVzdFNjb3JlOiAwLFxuICBjb21wbGV0ZWRTaGlmdHM6IFtdLFxufTtcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBsb2NhbCBAZm9udC1mYWNlIGZvbnRzIHNvIGNhbnZhcyB0ZXh0IHJlbmRlcnMgY3Jpc3BseSBvZmZsaW5lXG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9XG5cbiAgY29uc3Qgc291bmQgPSBuZXcgU291bmRNYW5hZ2VyKCk7XG4gIHZvaWQgc291bmQucHJlbG9hZCgpO1xuXG4gIGxldCBwcm9ncmVzczogU2F2ZVByb2dyZXNzID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVQcm9ncmVzcz4oU0FWRV9LRVksIERFRkFVTFRfUFJPR1JFU1MpO1xuICBpZiAoIXByb2dyZXNzIHx8ICFBcnJheS5pc0FycmF5KHByb2dyZXNzLmNvbXBsZXRlZFNoaWZ0cykpIHtcbiAgICBwcm9ncmVzcyA9IHsgLi4uREVGQVVMVF9QUk9HUkVTUyB9O1xuICB9XG5cbiAgY29uc3Qgb3ZlcmxheVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICBjb25zdCBkZXNrU2NlbmUgPSBuZXcgRGVza1NjZW5lKCk7XG4gIGxldCBjdXJyZW50U2hpZnRJZCA9IDE7XG5cbiAgY29uc3Qgb3ZlcmxheSA9IG5ldyBPdmVybGF5VUkob3ZlcmxheVJvb3QsIHtcbiAgICBvblN0YXJ0U2hpZnQ6IChzaGlmdElkKSA9PiB7XG4gICAgICBjdXJyZW50U2hpZnRJZCA9IHNoaWZ0SWQ7XG4gICAgICBvdmVybGF5LmhpZGVBbGwoKTtcbiAgICAgIGRlc2tTY2VuZS5zdGFydFNoaWZ0KHNoaWZ0SWQpO1xuICAgIH0sXG4gICAgb25SZXN1bWU6ICgpID0+IHtcbiAgICAgIG92ZXJsYXkuaGlkZUFsbCgpO1xuICAgICAgZGVza1NjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBvblJldHJ5OiAoKSA9PiB7XG4gICAgICBvdmVybGF5LmhpZGVBbGwoKTtcbiAgICAgIGRlc2tTY2VuZS5zdGFydFNoaWZ0KGN1cnJlbnRTaGlmdElkKTtcbiAgICB9LFxuICAgIG9uTmV4dFNoaWZ0OiAoKSA9PiB7XG4gICAgICBjb25zdCBuZXh0SWQgPSBNYXRoLm1pbihTSElGVFMubGVuZ3RoLCBjdXJyZW50U2hpZnRJZCArIDEpO1xuICAgICAgY3VycmVudFNoaWZ0SWQgPSBuZXh0SWQ7XG4gICAgICBvdmVybGF5LmhpZGVBbGwoKTtcbiAgICAgIGRlc2tTY2VuZS5zdGFydFNoaWZ0KG5leHRJZCk7XG4gICAgfSxcbiAgICBvblNob3dUaXRsZTogKCkgPT4ge1xuICAgICAgZGVza1NjZW5lLmVudGVyVGl0bGVNb2RlKCk7XG4gICAgICBvdmVybGF5LnNldFByb2dyZXNzKHByb2dyZXNzKTtcbiAgICAgIG92ZXJsYXkuc2hvd1RpdGxlKGN1cnJlbnRTaGlmdElkKTtcbiAgICB9LFxuICAgIG9uQ2xpY2tTZng6ICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXkoJ3VpJyk7XG4gICAgfSxcbiAgfSk7XG5cbiAgb3ZlcmxheS5zZXRQcm9ncmVzcyhwcm9ncmVzcyk7XG5cbiAgZGVza1NjZW5lLmJpbmRIb29rcyh7XG4gICAgc291bmQsXG4gICAgb25TY3JlZW5DaGFuZ2U6IChfbW9kZTogU2NyZWVuTW9kZSkgPT4ge1xuICAgICAgLy8gU3RhdGUgc3luYyBoYW5kbGVkIGJ5IHdpbmRvdy5nYW1lLnN0YXRlIGdldHRlclxuICAgIH0sXG4gICAgb25SZXF1ZXN0UGF1c2U6ICgpID0+IHtcbiAgICAgIGlmIChkZXNrU2NlbmUuc2NyZWVuTW9kZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGRlc2tTY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgICAgIG92ZXJsYXkuc2hvd1BhdXNlKCk7XG4gICAgICB9IGVsc2UgaWYgKGRlc2tTY2VuZS5zY3JlZW5Nb2RlID09PSAncGF1c2VkJykge1xuICAgICAgICBvdmVybGF5LmhpZGVBbGwoKTtcbiAgICAgICAgZGVza1NjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgICB9XG4gICAgfSxcbiAgICBvblNoaWZ0VmljdG9yeTogKHNpbSkgPT4ge1xuICAgICAgY29uc3QgZmluYWxTY29yZSA9IE1hdGgucm91bmQoc2ltLnNjb3JlKTtcbiAgICAgIGlmICghcHJvZ3Jlc3MuY29tcGxldGVkU2hpZnRzLmluY2x1ZGVzKHNpbS5zaGlmdC5pZCkpIHtcbiAgICAgICAgcHJvZ3Jlc3MuY29tcGxldGVkU2hpZnRzLnB1c2goc2ltLnNoaWZ0LmlkKTtcbiAgICAgIH1cbiAgICAgIHByb2dyZXNzLnVubG9ja2VkU2hpZnQgPSBNYXRoLm1heChwcm9ncmVzcy51bmxvY2tlZFNoaWZ0LCBNYXRoLm1pbihTSElGVFMubGVuZ3RoLCBzaW0uc2hpZnQuaWQgKyAxKSk7XG4gICAgICBwcm9ncmVzcy5iZXN0U2NvcmUgPSBNYXRoLm1heChwcm9ncmVzcy5iZXN0U2NvcmUsIGZpbmFsU2NvcmUpO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHByb2dyZXNzKTtcbiAgICAgIG92ZXJsYXkuc2V0UHJvZ3Jlc3MocHJvZ3Jlc3MpO1xuXG4gICAgICBvdmVybGF5LnNob3dWaWN0b3J5KHtcbiAgICAgICAgc2hpZnQ6IHNpbS5zaGlmdCxcbiAgICAgICAgc2NvcmU6IGZpbmFsU2NvcmUsXG4gICAgICAgIGJlc3RTY29yZTogcHJvZ3Jlc3MuYmVzdFNjb3JlLFxuICAgICAgICBzd2l0Y2hlczogc2ltLnRvdGFsU3dpdGNoZXMsXG4gICAgICAgIHN3YXBzOiBzaW0udG90YWxTd2FwcyxcbiAgICAgICAgZGVhZGxvY2tzQnJva2VuOiBzaW0uZGVhZGxvY2tzQnJva2VuLFxuICAgICAgICBzdGFiaWxpdHk6IHNpbS5zdGFiaWxpdHksXG4gICAgICAgIGhhc05leHRTaGlmdDogc2ltLnNoaWZ0LmlkIDwgU0hJRlRTLmxlbmd0aCxcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgb25TaGlmdFBhbmljOiAoc2ltKSA9PiB7XG4gICAgICBjb25zdCBmaW5hbFNjb3JlID0gTWF0aC5yb3VuZChzaW0uc2NvcmUpO1xuICAgICAgcHJvZ3Jlc3MuYmVzdFNjb3JlID0gTWF0aC5tYXgocHJvZ3Jlc3MuYmVzdFNjb3JlLCBmaW5hbFNjb3JlKTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBwcm9ncmVzcyk7XG4gICAgICBvdmVybGF5LnNldFByb2dyZXNzKHByb2dyZXNzKTtcblxuICAgICAgb3ZlcmxheS5zaG93UGFuaWMoe1xuICAgICAgICBzaGlmdDogc2ltLnNoaWZ0LFxuICAgICAgICByZWFzb246IHNpbS5wYW5pY1JlYXNvbixcbiAgICAgICAgc2NvcmU6IGZpbmFsU2NvcmUsXG4gICAgICAgIHN3aXRjaGVzOiBzaW0udG90YWxTd2l0Y2hlcyxcbiAgICAgICAgc3dhcHM6IHNpbS50b3RhbFN3YXBzLFxuICAgICAgICBkZWFkbG9ja3NCcm9rZW46IHNpbS5kZWFkbG9ja3NCcm9rZW4sXG4gICAgICB9KTtcbiAgICB9LFxuICB9KTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLXJvb3QnLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGMxMjFlJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbZGVza1NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG4gICAgLy8gU2hvdyB0aXRsZSBvdmVybGF5IG9ubHkgb25jZSBzY2VuZSBoYXMgYm9vdGVkXG4gICAgb3ZlcmxheS5zaG93VGl0bGUoMSk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSB0eXBlZCB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGRldGVybWluaXN0aWMgdGVzdGluZyAmIGRlYnVnZ2luZ1xuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICBjb25zdCBzaW0gPSBkZXNrU2NlbmUuc2ltO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc2NyZWVuOiBkZXNrU2NlbmUuc2NyZWVuTW9kZSxcbiAgICAgICAgc2hpZnRJZDogc2ltPy5zaGlmdD8uaWQgPz8gMSxcbiAgICAgICAgc2NvcmU6IE1hdGgucm91bmQoc2ltPy5zY29yZSA/PyAwKSxcbiAgICAgICAgc3RhYmlsaXR5OiBNYXRoLnJvdW5kKHNpbT8uc3RhYmlsaXR5ID8/IDEwMCksXG4gICAgICAgIGxpdmVzOiBzaW0gJiYgc2ltLnN0YWJpbGl0eSA+IDAgPyAxIDogMCxcbiAgICAgICAgY3B1VXRpbGl6YXRpb246IE1hdGgucm91bmQoc2ltPy5jcHVVdGlsaXphdGlvbiA/PyAwKSxcbiAgICAgICAgcmFtVXNlZDogc2ltID8gc2ltLmdldFJhbVVzZWQoKSA6IDAsXG4gICAgICAgIHJhbVRvdGFsOiBzaW0gPyBzaW0ucmFtU2xvdHMubGVuZ3RoIDogMCxcbiAgICAgICAgYWN0aXZlTGFuZTogc2ltPy5hY3RpdmVMYW5lID8/IDAsXG4gICAgICAgIGRlYWRsb2NrQWN0aXZlOiBCb29sZWFuKHNpbT8uZGVhZGxvY2spLFxuICAgICAgICB0aW1lUmVtYWluaW5nOiBNYXRoLnJvdW5kKHNpbT8udGltZVJlbWFpbmluZyA/PyAwKSxcbiAgICAgICAgdGFza3NDb21wbGV0ZWQ6IHNpbT8udG90YWxUYXNrc0NvbXBsZXRlZCA/PyAwLFxuICAgICAgICB0b29sdGlwQWN0aXZlOiBCb29sZWFuKHNpbT8uYWN0aXZlVG9vbHRpcCksXG4gICAgICAgIHBsYXllcjoge1xuICAgICAgICAgIGFjdGl2ZUxhbmU6IHNpbT8uYWN0aXZlTGFuZSA/PyAwLFxuICAgICAgICAgIHN3aXRjaGVzOiBzaW0/LnRvdGFsU3dpdGNoZXMgPz8gMCxcbiAgICAgICAgICBzd2Fwczogc2ltPy50b3RhbFN3YXBzID8/IDAsXG4gICAgICAgICAgZGVhZGxvY2tzQnJva2VuOiBzaW0/LmRlYWRsb2Nrc0Jyb2tlbiA/PyAwLFxuICAgICAgICB9LFxuICAgICAgfTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGRlc2tTY2VuZS5zdGVwRGV0ZXJtaW5pc3RpYyhzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgaWYgKGRlc2tTY2VuZS5zY3JlZW5Nb2RlID09PSAncGxheWluZycpIHtcbiAgICAgICAgZGVza1NjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICAgICAgb3ZlcmxheS5zaG93UGF1c2UoKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGlmIChkZXNrU2NlbmUuc2NyZWVuTW9kZSA9PT0gJ3BhdXNlZCcpIHtcbiAgICAgICAgb3ZlcmxheS5oaWRlQWxsKCk7XG4gICAgICAgIGRlc2tTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgfVxuICAgIH0sXG4gICAgc3RhcnRTaGlmdChzaGlmdElkID0gMSkge1xuICAgICAgY3VycmVudFNoaWZ0SWQgPSBzaGlmdElkO1xuICAgICAgb3ZlcmxheS5oaWRlQWxsKCk7XG4gICAgICBkZXNrU2NlbmUuc3RhcnRTaGlmdChzaGlmdElkKTtcbiAgICB9LFxuICAgIGRpc21pc3NUb29sdGlwKCkge1xuICAgICAgaWYgKGRlc2tTY2VuZS5zaW0/LmFjdGl2ZVRvb2x0aXApIHtcbiAgICAgICAgZGVza1NjZW5lLnNpbS5kaXNtaXNzVG9vbHRpcCgpO1xuICAgICAgfVxuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdzd2l0Y2gnXG4gIHwgJ3N3YXAnXG4gIHwgJ2RlYWRsb2NrX3dhcm4nXG4gIHwgJ2RlYWRsb2NrX2JyZWFrJ1xuICB8ICd3YXJuJ1xuICB8ICd0YXNrX2RvbmUnXG4gIHwgJ3ZpY3RvcnknXG4gIHwgJ3BhbmljJ1xuICB8ICd1aSc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9jbG9ja3dvcmsubXAzJyxcbiAgc3dpdGNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9zd2l0Y2gud2F2JyxcbiAgc3dhcDogJ2Fzc2V0cy9hdWRpby9zZnhfc3dhcC53YXYnLFxuICBkZWFkbG9ja193YXJuOiAnYXNzZXRzL2F1ZGlvL3NmeF9kZWFkbG9ja193YXJuLndhdicsXG4gIGRlYWRsb2NrX2JyZWFrOiAnYXNzZXRzL2F1ZGlvL3NmeF9kZWFkbG9ja19icmVhay53YXYnLFxuICB3YXJuOiAnYXNzZXRzL2F1ZGlvL3NmeF93YXJuLndhdicsXG4gIHRhc2tfZG9uZTogJ2Fzc2V0cy9hdWRpby9zZnhfdGFza19kb25lLndhdicsXG4gIHZpY3Rvcnk6ICdhc3NldHMvYXVkaW8vc2Z4X3ZpY3Rvcnkud2F2JyxcbiAgcGFuaWM6ICdhc3NldHMvYXVkaW8vc2Z4X3BhbmljLndhdicsXG4gIHVpOiAnYXNzZXRzL2F1ZGlvL3NmeF91aS53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIFNvdW5kTWFuYWdlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAna2VybmVsX2Nsb2Nrd29ya19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDU1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZChUUkFDS1MpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGF1ZGlvIGxvYWQgZmFpbHVyZXMgaW4gaGVhZGxlc3Mvb2ZmbGluZSBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA0NTAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXI7IG1pbkdhcE1zPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IENvbmNlcHRJZCwgUHJvY2Vzc0tpbmQsIFByb2Nlc3NUZW1wbGF0ZSwgU2hpZnRDb25maWcgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBQUk9DRVNTX1RFTVBMQVRFUzogUmVjb3JkPFByb2Nlc3NLaW5kLCBQcm9jZXNzVGVtcGxhdGU+ID0ge1xuICBtdXNpYzoge1xuICAgIGtpbmQ6ICdtdXNpYycsXG4gICAgbmFtZTogJ011c2ljIFBsYXliYWNrJyxcbiAgICBzaG9ydE5hbWU6ICdNdXNpYycsXG4gICAgaWNvbkZyYW1lOiAwLFxuICAgIGNvbG9yOiAweDUyZTVhOCxcbiAgICBoZXg6ICcjNTJlNWE4JyxcbiAgICBkcmFpblJhdGU6IDguNSxcbiAgICBmaWxsUmF0ZTogMzAsXG4gICAgcHJvZ3Jlc3NSYXRlOiAxNixcbiAgICByYW1QYWdlc05lZWRlZDogMixcbiAgICBva1N0YXR1czogJ1BsYXlpbmcgc21vb3RobHknLFxuICAgIHdhcm5TdGF0dXM6ICdCdWZmZXIgcnVubmluZyBsb3cnLFxuICAgIHN0YXJ2ZWRTdGF0dXM6ICdBdWRpbyBza2lwcGluZyEnLFxuICAgIHJlYWxXb3JsZEhpbnQ6ICdBdWRpbyBuZWVkcyB0aW55LCBmcmVxdWVudCBDUFUgc2xpY2VzIHNvIHNvbmdzIG5ldmVyIHN0dXR0ZXIuJyxcbiAgfSxcbiAgdmlkZW86IHtcbiAgICBraW5kOiAndmlkZW8nLFxuICAgIG5hbWU6ICdWaWRlbyBDYWxsJyxcbiAgICBzaG9ydE5hbWU6ICdWaWRlbyBDYWxsJyxcbiAgICBpY29uRnJhbWU6IDEsXG4gICAgY29sb3I6IDB4NTZjY2YyLFxuICAgIGhleDogJyM1NmNjZjInLFxuICAgIGRyYWluUmF0ZTogNy4yLFxuICAgIGZpbGxSYXRlOiAyNixcbiAgICBwcm9ncmVzc1JhdGU6IDEzLFxuICAgIHJhbVBhZ2VzTmVlZGVkOiAzLFxuICAgIG9rU3RhdHVzOiAnQ3Jpc3AgNjAgRlBTIGNhbGwnLFxuICAgIHdhcm5TdGF0dXM6ICdGcmFtZXMgZHJvcHBpbmcnLFxuICAgIHN0YXJ2ZWRTdGF0dXM6ICdWaWRlbyBmcm96ZW4hJyxcbiAgICByZWFsV29ybGRIaW50OiAnVmlkZW8gY2FsbHMgZGVjb2RlIGxpdmUgZnJhbWVzIGFuZCBuZWVkIHN0ZWFkeSBwcmlvcml0eS4nLFxuICB9LFxuICBkb3dubG9hZDoge1xuICAgIGtpbmQ6ICdkb3dubG9hZCcsXG4gICAgbmFtZTogJ0ZpbGUgRG93bmxvYWQnLFxuICAgIHNob3J0TmFtZTogJ0Rvd25sb2FkJyxcbiAgICBpY29uRnJhbWU6IDIsXG4gICAgY29sb3I6IDB4ZjdiOTU1LFxuICAgIGhleDogJyNmN2I5NTUnLFxuICAgIGRyYWluUmF0ZTogNC44LFxuICAgIGZpbGxSYXRlOiAyMixcbiAgICBwcm9ncmVzc1JhdGU6IDExLFxuICAgIHJhbVBhZ2VzTmVlZGVkOiAyLFxuICAgIG9rU3RhdHVzOiAnU3RyZWFtaW5nIHBhY2tldHMnLFxuICAgIHdhcm5TdGF0dXM6ICdTbG93aW5nIGRvd24nLFxuICAgIHN0YXJ2ZWRTdGF0dXM6ICdEb3dubG9hZCBzdGFsbGVkIScsXG4gICAgcmVhbFdvcmxkSGludDogJ0Rvd25sb2FkcyBjYW4gd2FpdCBhIGJpdCBsb25nZXIsIG1ha2luZyB0aGVtIGdyZWF0IGJhY2tncm91bmQgdGFza3MuJyxcbiAgfSxcbiAgcmVuZGVyOiB7XG4gICAga2luZDogJ3JlbmRlcicsXG4gICAgbmFtZTogJzNEIFNjaWVuY2UgTW9kZWwnLFxuICAgIHNob3J0TmFtZTogJzNEIE1vZGVsJyxcbiAgICBpY29uRnJhbWU6IDMsXG4gICAgY29sb3I6IDB4Yjg5MmZmLFxuICAgIGhleDogJyNiODkyZmYnLFxuICAgIGRyYWluUmF0ZTogNi4wLFxuICAgIGZpbGxSYXRlOiAyNCxcbiAgICBwcm9ncmVzc1JhdGU6IDEwLFxuICAgIHJhbVBhZ2VzTmVlZGVkOiAzLFxuICAgIG9rU3RhdHVzOiAnQnVpbGRpbmcgbWVzaCcsXG4gICAgd2FyblN0YXR1czogJ1JlbmRlciB3YWl0aW5nJyxcbiAgICBzdGFydmVkU3RhdHVzOiAnQnVpbGQgcGF1c2VkIScsXG4gICAgcmVhbFdvcmxkSGludDogJ0hlYXZ5IGNyZWF0aXZlIGFwcHMgdXNlIGxvdHMgb2YgUkFNIGFuZCBzaGFyZSBzeXN0ZW0gbG9ja3MuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBTSElGVFM6IFNoaWZ0Q29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogMSxcbiAgICBjb2RlOiAnU0hJRlQgMDEnLFxuICAgIHRpdGxlOiAnVGltZS1TbGljaW5nIEJhc2ljcycsXG4gICAgdGFnOiAnR3VpZGVkIFRvdXInLFxuICAgIGRlc2NyaXB0aW9uOiAnSnVnZ2xlIE11c2ljLCBWaWRlbyBDYWxsICYgRmlsZSBEb3dubG9hZCB3aXRoIG9uZSBDUFUgY29yZSB1c2luZyBmYXN0IGNvbnRleHQgc3dpdGNoZXMuJyxcbiAgICBkdXJhdGlvblNlYzogNTUsXG4gICAgbGFuZXM6IFsnbXVzaWMnLCAndmlkZW8nLCAnZG93bmxvYWQnXSxcbiAgICBlbmFibGVSYW06IGZhbHNlLFxuICAgIHJhbVNsb3RDb3VudDogOCxcbiAgICByYW1BbGxvY0ludGVydmFsOiA5OSxcbiAgICBlbmFibGVEZWFkbG9ja3M6IGZhbHNlLFxuICAgIGRlYWRsb2NrSW50ZXJ2YWw6IDk5LFxuICAgIGRlYWRsb2NrRHVyYXRpb246IDEyLFxuICAgIGRyYWluTXVsdGlwbGllcjogMC45MixcbiAgICBoYXNHdWlkZWRUb3VyOiB0cnVlLFxuICAgIHJlYWxXb3JsZEZhY3Q6ICdSZWFsIENQVXMgc3dpdGNoIGJldHdlZW4gYXBwcyBodW5kcmVkcyBvZiB0aW1lcyBwZXIgc2Vjb25kXHUyMDE0c28gZmFzdCB5b3VyIGV5ZXMgYW5kIGVhcnMgdGhpbmsgZXZlcnl0aGluZyBydW5zIGF0IG9uY2UhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIGNvZGU6ICdTSElGVCAwMicsXG4gICAgdGl0bGU6ICdWaXJ0dWFsIE1lbW9yeSAmIFN3YXAnLFxuICAgIHRhZzogJ1JBTSArIERpc2snLFxuICAgIGRlc2NyaXB0aW9uOiAnQXBwcyBmaWxsIHVwIHlvdXIgZmFzdCBSQU0gc2hlbGYuIFBhY2sgaWRsZSBtZW1vcnkgcGFnZXMgaW50byBzdWl0Y2FzZXMgYW5kIHNsaWRlIHRoZW0gdG8gRGlzayEnLFxuICAgIGR1cmF0aW9uU2VjOiA2OCxcbiAgICBsYW5lczogWydtdXNpYycsICd2aWRlbycsICdkb3dubG9hZCddLFxuICAgIGVuYWJsZVJhbTogdHJ1ZSxcbiAgICByYW1TbG90Q291bnQ6IDgsXG4gICAgcmFtQWxsb2NJbnRlcnZhbDogNC40LFxuICAgIGVuYWJsZURlYWRsb2NrczogZmFsc2UsXG4gICAgZGVhZGxvY2tJbnRlcnZhbDogOTksXG4gICAgZGVhZGxvY2tEdXJhdGlvbjogMTIsXG4gICAgZHJhaW5NdWx0aXBsaWVyOiAxLjAsXG4gICAgaGFzR3VpZGVkVG91cjogZmFsc2UsXG4gICAgcmVhbFdvcmxkRmFjdDogJ1doZW4geW91ciBsYXB0b3AgcnVucyBvdXQgb2YgZmFzdCBSQU0sIHRoZSBPUyBwYWNrcyBpZGxlIG1lbW9yeSBwYWdlcyB0byB0aGUgU1NEIChcInBhZ2luZ1wiKSBzbyBhY3RpdmUgYXBwcyBrZWVwIHJ1bm5pbmcgc21vb3RobHkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIGNvZGU6ICdTSElGVCAwMycsXG4gICAgdGl0bGU6ICdGdWxsIERlc2sgJiBEZWFkbG9ja3MnLFxuICAgIHRhZzogJ0RlYWRsb2NrcycsXG4gICAgZGVzY3JpcHRpb246ICdGb3VyIGFwcHMgc2hhcmUgbG9ja3MhIFNwb3QgZ3JpbmRpbmcgcmVkIGdlYXJzIGFuZCBicmVhayBjaXJjdWxhciB3YWl0cyBiZWZvcmUgdGhlIE9TIGZyZWV6ZXMuJyxcbiAgICBkdXJhdGlvblNlYzogODAsXG4gICAgbGFuZXM6IFsnbXVzaWMnLCAndmlkZW8nLCAnZG93bmxvYWQnLCAncmVuZGVyJ10sXG4gICAgZW5hYmxlUmFtOiB0cnVlLFxuICAgIHJhbVNsb3RDb3VudDogOCxcbiAgICByYW1BbGxvY0ludGVydmFsOiA0LjgsXG4gICAgZW5hYmxlRGVhZGxvY2tzOiB0cnVlLFxuICAgIGRlYWRsb2NrSW50ZXJ2YWw6IDE3LFxuICAgIGRlYWRsb2NrRHVyYXRpb246IDEwLjUsXG4gICAgZHJhaW5NdWx0aXBsaWVyOiAxLjA0LFxuICAgIGhhc0d1aWRlZFRvdXI6IGZhbHNlLFxuICAgIHJlYWxXb3JsZEZhY3Q6ICdJbiBjb21wdXRlciBzY2llbmNlLCB0aGUgXCJEaW5pbmcgUGhpbG9zb3BoZXJzXCIgcHV6emxlIHNob3dzIGhvdyB0d28gcHJvZ3JhbXMgd2FpdGluZyBvbiBlYWNoIG90aGVyXHUyMDE5cyBsb2NrZWQgdG9vbHMgY2FuIGZyZWV6ZSBmb3JldmVyIHVubGVzcyB0aGUgT1Mgc3RlcHMgaW4uJyxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIGNvZGU6ICdFTkRMRVNTJyxcbiAgICB0aXRsZTogJ0tlcm5lbCBTYW5kYm94JyxcbiAgICB0YWc6ICdIaWdoIFNjb3JlJyxcbiAgICBkZXNjcmlwdGlvbjogJ0tlZXAgYWxsIGZvdXIgYXBwcyBodW1taW5nIGFzIGxvbmcgYXMgeW91IGNhbiB3aXRoIGVzY2FsYXRpbmcgbXVsdGl0YXNraW5nLCBSQU0gc3dhcHMgJiBkZWFkbG9ja3MuJyxcbiAgICBkdXJhdGlvblNlYzogMCxcbiAgICBsYW5lczogWydtdXNpYycsICd2aWRlbycsICdkb3dubG9hZCcsICdyZW5kZXInXSxcbiAgICBlbmFibGVSYW06IHRydWUsXG4gICAgcmFtU2xvdENvdW50OiA4LFxuICAgIHJhbUFsbG9jSW50ZXJ2YWw6IDQuMixcbiAgICBlbmFibGVEZWFkbG9ja3M6IHRydWUsXG4gICAgZGVhZGxvY2tJbnRlcnZhbDogMTUsXG4gICAgZGVhZGxvY2tEdXJhdGlvbjogOS41LFxuICAgIGRyYWluTXVsdGlwbGllcjogMS4wOCxcbiAgICBoYXNHdWlkZWRUb3VyOiBmYWxzZSxcbiAgICByZWFsV29ybGRGYWN0OiAnTW9kZXJuIG9wZXJhdGluZyBzeXN0ZW1zIGxpa2UgTGludXgsIG1hY09TLCBhbmQgV2luZG93cyBydW4gY2xldmVyIHNjaGVkdWxlcnMgdG8gYmFsYW5jZSBiYXR0ZXJ5IGxpZmUsIHNtb290aCBhdWRpbywgYW5kIHplcm8gZnJlZXplcy4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfVElQUzogUmVjb3JkPENvbmNlcHRJZCwgeyB0aXRsZTogc3RyaW5nOyBib2R5OiBzdHJpbmc7IHRhcmdldDogJ2NwdScgfCAnbGFuZTAnIHwgJ2xhbmUxJyB8ICdyYW0nIHwgJ2RlYWRsb2NrJzsgYWN0aW9uSGludDogc3RyaW5nIH0+ID0ge1xuICB0aW1lX3NsaWNpbmc6IHtcbiAgICB0aXRsZTogJ1RpbWUtU2xpY2luZyAoQ29udGV4dCBTd2l0Y2hpbmcpJyxcbiAgICBib2R5OiAnT25lIENQVSBjb3JlIGNhbiBvbmx5IHdvcmsgb24gT05FIGFwcCBhdCBhIHRpbWVcdTIwMTRsaWtlIGEgY2hlZiBjaG9wcGluZyBmb3IgdGhyZWUgcmVjaXBlcyBieSB0YWtpbmcgcXVpY2sgdHVybnMhIFRhcCBhbnkgbGFuZSAob3IgcHJlc3MgMSwgMiwgMykgdG8gaGFuZCBpdCB0aGUgQ1BVIHNsaWNlLicsXG4gICAgdGFyZ2V0OiAnbGFuZTAnLFxuICAgIGFjdGlvbkhpbnQ6ICdUYXAgYSBwcm9jZXNzIGxhbmUgdG8gc3dpdGNoIHRoZSBDUFUhJyxcbiAgfSxcbiAgcHJpb3JpdHk6IHtcbiAgICB0aXRsZTogJ1ByaW9yaXR5IFF1ZXVlcycsXG4gICAgYm9keTogJ011c2ljIGFuZCBWaWRlbyBDYWxscyBsb3NlIHBhdGllbmNlIGZhc3RlciB0aGFuIGEgRmlsZSBEb3dubG9hZC4gR2l2ZSB1cmdlbnQgYXBwcyBxdWljayBzbGljZXMgZmlyc3QsIG9yIHRhcCB0aGUgXHUyNUIyIGFycm93IHRvIGJvb3N0IGEgbGFuZVx1MjAxOXMgcHJpb3JpdHkhJyxcbiAgICB0YXJnZXQ6ICdsYW5lMScsXG4gICAgYWN0aW9uSGludDogJ0tlZXAgYWxsIGJ1ZmZlciBiYXJzIG91dCBvZiB0aGUgcmVkIHpvbmUuJyxcbiAgfSxcbiAgdmlydHVhbF9tZW1vcnk6IHtcbiAgICB0aXRsZTogJ1ZpcnR1YWwgTWVtb3J5ICYgUGFnZSBTd2FwcGluZycsXG4gICAgYm9keTogJ1JBTSBpcyB5b3VyIGZhc3QgZGVzayBzcGFjZSwgYW5kIERpc2sgaXMgdGhlIHN0b3JhZ2UgY3JhdGUuIFdoZW4gUkFNIGZpbGxzIHVwLCB0YXAgZ2xvd2luZyBJRExFIGJsb2NrcyAob3IgU1dBUCBJRExFKSB0byBwYWNrIHRoZW0gaW4gdGlueSBzdWl0Y2FzZXMgYW5kIHNsaWRlIHRoZW0gdG8gRGlzayEnLFxuICAgIHRhcmdldDogJ3JhbScsXG4gICAgYWN0aW9uSGludDogJ1RhcCBhbiBJRExFIFJBTSBibG9jayBvciBTV0FQIElETEUgYnV0dG9uIScsXG4gIH0sXG4gIGRlYWRsb2NrOiB7XG4gICAgdGl0bGU6ICdDaXJjdWxhciBEZWFkbG9jayEgKERpbmluZyBQaGlsb3NvcGhlcnMpJyxcbiAgICBib2R5OiAnVWgtb2ghIFR3byBhcHBzIGVhY2ggbG9ja2VkIGEgdG9vbCB0aGUgb3RoZXIgbmVlZHMsIHNvIHRoZWlyIGdlYXJzIGFyZSBqYW1tZWQgaW4gYSBjaXJjbGUuIFRhcCB0aGUgZ3JpbmRpbmcgcmVkIGdlYXJzIChvciBwcmVzcyBCKSB0byBmcmVlIG9uZSBsb2NrIGJlZm9yZSB0aGUgc3lzdGVtIGZyZWV6ZXMhJyxcbiAgICB0YXJnZXQ6ICdkZWFkbG9jaycsXG4gICAgYWN0aW9uSGludDogJ1RhcCB0aGUgZ3JpbmRpbmcgcmVkIGdlYXJzIHRvIGJyZWFrIHRoZSBsb2NrIScsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgUkVTT1VSQ0VfUEFJUlM6IEFycmF5PFtzdHJpbmcsIHN0cmluZ10+ID0gW1xuICBbJ0F1ZGlvIEJ1cycsICdOZXR3b3JrIFNvY2tldCddLFxuICBbJ0Rpc2sgTG9jaycsICdHUFUgRnJhbWUgQnVmZmVyJ10sXG4gIFsnTmV0d29yayBTb2NrZXQnLCAnRGlzayBMb2NrJ10sXG4gIFsnQXVkaW8gQnVzJywgJ1VTQiBNaWMgTG9jayddLFxuXTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX0NBUkRTOiBBcnJheTx7IHRlcm06IHN0cmluZzsgcGxhaW46IHN0cmluZyB9PiA9IFtcbiAge1xuICAgIHRlcm06ICdDUFUgQ29yZSAmIFRpbWUtU2xpY2luZycsXG4gICAgcGxhaW46ICdUaGluayBvZiB0aGUgQ1BVIGFzIG9uZSBzdXBlci1mYXN0IHdvcmtlci4gQnkgZ2l2aW5nIGVhY2ggYXBwIHRpbnkgbWlsbGlzZWNvbmQgdHVybnMgKFwidGltZS1zbGljZXNcIiksIGl0IGZlZWxzIGxpa2UgTXVzaWMsIFZpZGVvLCBhbmQgRG93bmxvYWRzIGFsbCBydW4gYXQgdGhlIGV4YWN0IHNhbWUgdGltZS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1ByaW9yaXR5IFF1ZXVlJyxcbiAgICBwbGFpbjogJ05vdCBldmVyeSB0YXNrIGlzIGVxdWFsbHkgdXJnZW50LiBMaXZlIG11c2ljIGFuZCB2aWRlbyBjYWxscyBuZWVkIHF1aWNrIHR1cm5zIHNvIHRoZXkgZG8gbm90IHN0dXR0ZXIsIHdoaWxlIGZpbGUgZG93bmxvYWRzIGNhbiBwYXRpZW50bHkgd2FpdCBhIHNlY29uZC4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1ZpcnR1YWwgTWVtb3J5ICYgU3dhcHBpbmcnLFxuICAgIHBsYWluOiAnUkFNIGlzIGEgc21hbGwsIHVsdHJhLWZhc3QgZGVzazsgRGlzayBpcyBhIGh1Z2Ugc3RvcmFnZSBjcmF0ZS4gU3dhcHBpbmcgcGFja3MgaWRsZSBtZW1vcnkgcGFnZXMgaW50byBzdWl0Y2FzZXMgYW5kIHNsaWRlcyB0aGVtIHRvIERpc2sgc28gYWN0aXZlIGFwcHMgbmV2ZXIgcnVuIG91dCBvZiBkZXNrIHNwYWNlLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRGVhZGxvY2sgKERpbmluZyBQaGlsb3NvcGhlcnMpJyxcbiAgICBwbGFpbjogJ0lmIEFwcCBBIGhvbGRzIHRoZSBBdWRpbyBCdXMgd2hpbGUgd2FpdGluZyBmb3IgdGhlIE5ldHdvcmssIGFuZCBBcHAgQiBob2xkcyB0aGUgTmV0d29yayB3aGlsZSB3YWl0aW5nIGZvciB0aGUgQXVkaW8gQnVzLCBib3RoIGZyZWV6ZSBmb3JldmVyIHVudGlsIHRoZSBPUyBrZXJuZWwgYnJlYWtzIHRoZSBsb29wLicsXG4gIH0sXG5dO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IFBST0NFU1NfVEVNUExBVEVTLCBTSElGVFMgfSBmcm9tICcuLi9jb25maWcvc2hpZnRzJztcbmltcG9ydCB7IFNvdW5kTWFuYWdlciB9IGZyb20gJy4uL2F1ZGlvL3NvdW5kJztcbmltcG9ydCB7IFNjaGVkdWxlclNpbSB9IGZyb20gJy4uL3NpbS9TY2hlZHVsZXJTaW0nO1xuaW1wb3J0IHsgU2NyZWVuTW9kZSwgU2ltRXZlbnQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBSZWN0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRGVza0xheW91dCB7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xuICBpc1BvcnRyYWl0OiBib29sZWFuO1xuICBpc0NvbXBhY3Q6IGJvb2xlYW47XG4gIGh1ZFJlY3Q6IFJlY3Q7XG4gIGNwdVJlY3Q6IFJlY3Q7XG4gIGxhbmVzQXJlYTogUmVjdDtcbiAgbGFuZVJlY3RzOiBSZWN0W107XG4gIHJhbUFyZWE6IFJlY3QgfCBudWxsO1xuICByYW1TbG90UmVjdHM6IFJlY3RbXTtcbiAgY3JhdGVQb3M6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHNpemU6IG51bWJlciB9O1xuICBzd2FwQnRuUmVjdDogUmVjdDtcbn1cblxuaW50ZXJmYWNlIEZseWluZ1N1aXRjYXNlIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHN0YXJ0WDogbnVtYmVyO1xuICBzdGFydFk6IG51bWJlcjtcbiAgZW5kWDogbnVtYmVyO1xuICBlbmRZOiBudW1iZXI7XG4gIHQ6IG51bWJlcjtcbiAgZHVyYXRpb246IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEZsb2F0aW5nVGV4dCB7XG4gIHRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNwYXJrUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBEZXNrU2NlbmVIb29rcyB7XG4gIHNvdW5kOiBTb3VuZE1hbmFnZXI7XG4gIG9uU2hpZnRWaWN0b3J5OiAoc2ltOiBTY2hlZHVsZXJTaW0pID0+IHZvaWQ7XG4gIG9uU2hpZnRQYW5pYzogKHNpbTogU2NoZWR1bGVyU2ltKSA9PiB2b2lkO1xuICBvblJlcXVlc3RQYXVzZTogKCkgPT4gdm9pZDtcbiAgb25TY3JlZW5DaGFuZ2U6IChtb2RlOiBTY3JlZW5Nb2RlKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgRGVza1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHVibGljIHNpbSE6IFNjaGVkdWxlclNpbTtcbiAgcHVibGljIHNjcmVlbk1vZGU6IFNjcmVlbk1vZGUgPSAndGl0bGUnO1xuXG4gIHByaXZhdGUgaG9va3MhOiBEZXNrU2NlbmVIb29rcztcbiAgcHJpdmF0ZSBsYXlvdXQhOiBEZXNrTGF5b3V0O1xuXG4gIC8vIEJhY2tncm91bmQgJiBzdGF0aWMvZHluYW1pYyBncmFwaGljc1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcGFuZWxHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZHluYW1pY0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICAvLyBDUFUgSHViXG4gIHByaXZhdGUgY3B1U3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNwdUxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgY3B1U3ViTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBiZWFtQ3VycmVudFkgPSAwO1xuXG4gIC8vIEhVRCB0ZXh0IGVsZW1lbnRzXG4gIHByaXZhdGUgaHVkU2hpZnRUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkVGltZXJUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkQ3B1VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGh1ZFJhbVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRTdGFiVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGh1ZFNjb3JlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIG11dGVCdG5SZWN0OiBSZWN0ID0geyB4OiAwLCB5OiAwLCB3OiA0NCwgaDogMzYgfTtcbiAgcHJpdmF0ZSBwYXVzZUJ0blJlY3Q6IFJlY3QgPSB7IHg6IDAsIHk6IDAsIHc6IDQ0LCBoOiAzNiB9O1xuICBwcml2YXRlIG11dGVCdG5UZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcGF1c2VCdG5UZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gTGFuZSBVSSBvYmplY3RzICh1cCB0byA0IGxhbmVzKVxuICBwcml2YXRlIGxhbmVJY29uczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgcHJpdmF0ZSBsYW5lTmFtZVRleHRzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgbGFuZVN0YXR1c1RleHRzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgbGFuZU1ldGFUZXh0czogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIGxhbmVQcmlvcml0eVRleHRzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgbGFuZVByaW9yaXR5UmVjdHM6IFJlY3RbXSA9IFtdO1xuICBwcml2YXRlIGxhbmVLZXlUZXh0czogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuXG4gIC8vIFZpcnR1YWwgTWVtb3J5IFVJIG9iamVjdHNcbiAgcHJpdmF0ZSByYW1IZWFkZXJUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcmFtU2xvdFRleHRzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgY3JhdGVTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgY3JhdGVDb3VudFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBzd2FwQnRuVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGNyYXRlQm91bmNlID0gMDtcblxuICAvLyBEZWFkbG9jayBnZWFycyAoMiBwYWlycyA9IDQgZ2VhcnMpXG4gIHByaXZhdGUgZGVhZGxvY2tHZWFyczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgcHJpdmF0ZSBkZWFkbG9ja0JhZGdlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGRlYWRsb2NrQnRuUmVjdDogUmVjdCA9IHsgeDogMCwgeTogMCwgdzogMCwgaDogMCB9O1xuXG4gIC8vIEluLXdvcmxkIGZyaWVuZGx5IHRvb2x0aXAgYnViYmxlXG4gIHByaXZhdGUgdG9vbHRpcEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB0b29sdGlwVGl0bGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0b29sdGlwQm9keSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHRvb2x0aXBBY3Rpb25UZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdG9vbHRpcEJ0blRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0b29sdGlwQnRuUmVjdDogUmVjdCA9IHsgeDogMCwgeTogMCwgdzogMCwgaDogMCB9O1xuXG4gIC8vIEFuaW1hdGlvbnMgJiBwYXJ0aWNsZXNcbiAgcHJpdmF0ZSBzdWl0Y2FzZXM6IEZseWluZ1N1aXRjYXNlW10gPSBbXTtcbiAgcHJpdmF0ZSBmbG9hdGVyczogRmxvYXRpbmdUZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya3M6IFNwYXJrUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHZpc3VhbFRpbWUgPSAwO1xuICBwcml2YXRlIGRlYWRsb2NrV2FybkFjYyA9IDA7XG4gIHByaXZhdGUgbGFzdEdhbWVwYWRCdXR0b25zOiBib29sZWFuW10gPSBbXTtcblxuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ0Rlc2tTY2VuZScpO1xuICB9XG5cbiAgcHVibGljIGJpbmRIb29rcyhob29rczogRGVza1NjZW5lSG9va3MpOiB2b2lkIHtcbiAgICB0aGlzLmhvb2tzID0gaG9va3M7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Rlc2tfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL2Rlc2tfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjcHVfY29yZScsICdhc3NldHMvc3ByaXRlcy9jcHVfY29yZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ21lbW9yeV9zdWl0Y2FzZScsICdhc3NldHMvc3ByaXRlcy9tZW1vcnlfc3VpdGNhc2UucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkaXNrX2NyYXRlJywgJ2Fzc2V0cy9zcHJpdGVzL2Rpc2tfY3JhdGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkZWFkbG9ja19nZWFyJywgJ2Fzc2V0cy9zcHJpdGVzL2RlYWRsb2NrX2dlYXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdwcm9jZXNzX2ljb25zJywgJ2Fzc2V0cy9zcHJpdGVzL3Byb2Nlc3NfaWNvbnNfNHgxLnBuZycsIHtcbiAgICAgIGZyYW1lV2lkdGg6IDI1NixcbiAgICAgIGZyYW1lSGVpZ2h0OiAyNTYsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuc2ltID0gbmV3IFNjaGVkdWxlclNpbSgpO1xuICAgIC8vIFN0YXJ0IGluIGF0dHJhY3QgbW9kZSB3aXRoIFNoaWZ0IDIgdmlzdWFscyBlbmFibGVkIHNvIFJBTSArIFN1aXRjYXNlIGRlbW8gaXMgdmlzaWJsZSBiZWhpbmQgVGl0bGUhXG4gICAgdGhpcy5zaW0uc3RhcnRTaGlmdCgyLCBmYWxzZSk7XG4gICAgdGhpcy5zaW0uYWN0aXZlVG9vbHRpcCA9IG51bGw7XG4gICAgdGhpcy5zY3JlZW5Nb2RlID0gJ3RpdGxlJztcblxuICAgIHRoaXMuc3VpdGNhc2VzID0gW107XG4gICAgdGhpcy5mbG9hdGVycyA9IFtdO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG4gICAgdGhpcy52aXN1YWxUaW1lID0gMDtcblxuICAgIC8vIEJhY2tncm91bmRcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnZGVza19iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBMYXllcmVkIGdyYXBoaWNzXG4gICAgdGhpcy5wYW5lbEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5keW5hbWljR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNSk7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNTUpO1xuXG4gICAgLy8gQ1BVIENvcmUgc3ByaXRlICYgbGFiZWxzXG4gICAgdGhpcy5jcHVTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY3B1X2NvcmUnKS5zZXREZXB0aCgyMCk7XG4gICAgdGhpcy5jcHVMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQ1BVIENPUkUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjNTZjY2YyJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDIyKTtcbiAgICB0aGlzLmNwdVN1YkxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcwIG1zJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjOWViM2NjJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDIyKTtcblxuICAgIC8vIFRvcCBIVUQgdGV4dHNcbiAgICBjb25zdCBodWRTdHlsZTogUGhhc2VyLlR5cGVzLkdhbWVPYmplY3RzLlRleHQuVGV4dFN0eWxlID0ge1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyNlZWY1ZmYnLFxuICAgIH07XG4gICAgdGhpcy5odWRTaGlmdFRleHQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdTSElGVCAwMScsIHsgLi4uaHVkU3R5bGUsIGNvbG9yOiAnIzU2Y2NmMicgfSkuc2V0T3JpZ2luKDAsIDAuNSkuc2V0RGVwdGgoMjUpO1xuICAgIHRoaXMuaHVkVGltZXJUZXh0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnMDo1NScsIHsgLi4uaHVkU3R5bGUsIGNvbG9yOiAnI2ZmZmZmZicgfSkuc2V0T3JpZ2luKDAsIDAuNSkuc2V0RGVwdGgoMjUpO1xuICAgIHRoaXMuaHVkQ3B1VGV4dCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ0NQVSA5OCUnLCB7IC4uLmh1ZFN0eWxlLCBjb2xvcjogJyM1MmU1YTgnIH0pLnNldE9yaWdpbigwLCAwLjUpLnNldERlcHRoKDI1KTtcbiAgICB0aGlzLmh1ZFJhbVRleHQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdSQU0gMy84JywgeyAuLi5odWRTdHlsZSwgY29sb3I6ICcjZjdiOTU1JyB9KS5zZXRPcmlnaW4oMCwgMC41KS5zZXREZXB0aCgyNSk7XG4gICAgdGhpcy5odWRTdGFiVGV4dCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ1NUQUJJTElUWSAxMDAlJywgaHVkU3R5bGUpLnNldE9yaWdpbigwLCAwLjUpLnNldERlcHRoKDI1KTtcbiAgICB0aGlzLmh1ZFNjb3JlVGV4dCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ1NDT1JFIDAnLCB7IC4uLmh1ZFN0eWxlLCBjb2xvcjogJyNkN2VjZmYnIH0pLnNldE9yaWdpbigxLCAwLjUpLnNldERlcHRoKDI1KTtcblxuICAgIHRoaXMubXV0ZUJ0blRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1NGWCcsIHsgLi4uaHVkU3R5bGUsIGZvbnRTaXplOiAnMTJweCcsIGNvbG9yOiAnI2VlZjVmZicgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMjYpO1xuICAgIHRoaXMucGF1c2VCdG5UZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdHVUlERScsIHsgLi4uaHVkU3R5bGUsIGZvbnRTaXplOiAnMTJweCcsIGNvbG9yOiAnI2VlZjVmZicgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMjYpO1xuXG4gICAgLy8gUHJvY2VzcyBsYW5lIGRpc3BsYXkgb2JqZWN0cyAocHJlLWFsbG9jYXRlIDQpXG4gICAgdGhpcy5sYW5lSWNvbnMgPSBbXTtcbiAgICB0aGlzLmxhbmVOYW1lVGV4dHMgPSBbXTtcbiAgICB0aGlzLmxhbmVTdGF0dXNUZXh0cyA9IFtdO1xuICAgIHRoaXMubGFuZU1ldGFUZXh0cyA9IFtdO1xuICAgIHRoaXMubGFuZVByaW9yaXR5VGV4dHMgPSBbXTtcbiAgICB0aGlzLmxhbmVLZXlUZXh0cyA9IFtdO1xuICAgIHRoaXMubGFuZVByaW9yaXR5UmVjdHMgPSBbXTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICB0aGlzLmxhbmVJY29ucy5wdXNoKHRoaXMuYWRkLmltYWdlKDAsIDAsICdwcm9jZXNzX2ljb25zJywgaSkuc2V0RGVwdGgoMjIpKTtcbiAgICAgIHRoaXMubGFuZU5hbWVUZXh0cy5wdXNoKFxuICAgICAgICB0aGlzLmFkZFxuICAgICAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiAnMTZweCcsXG4gICAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgICAgfSlcbiAgICAgICAgICAuc2V0T3JpZ2luKDAsIDAuNSlcbiAgICAgICAgICAuc2V0RGVwdGgoMjQpXG4gICAgICApO1xuICAgICAgdGhpcy5sYW5lU3RhdHVzVGV4dHMucHVzaChcbiAgICAgICAgdGhpcy5hZGRcbiAgICAgICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICAgICAgY29sb3I6ICcjYThiZWQ4JyxcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXRPcmlnaW4oMCwgMC41KVxuICAgICAgICAgIC5zZXREZXB0aCgyNClcbiAgICAgICk7XG4gICAgICB0aGlzLmxhbmVNZXRhVGV4dHMucHVzaChcbiAgICAgICAgdGhpcy5hZGRcbiAgICAgICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgICBjb2xvcjogJyNkOGU3ZmEnLFxuICAgICAgICAgIH0pXG4gICAgICAgICAgLnNldE9yaWdpbigxLCAwLjUpXG4gICAgICAgICAgLnNldERlcHRoKDI0KVxuICAgICAgKTtcbiAgICAgIHRoaXMubGFuZVByaW9yaXR5VGV4dHMucHVzaChcbiAgICAgICAgdGhpcy5hZGRcbiAgICAgICAgICAudGV4dCgwLCAwLCAnXHUyNUIyIE1FRCcsIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgICAgY29sb3I6ICcjZWVmNWZmJyxcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgICAgLnNldERlcHRoKDI1KVxuICAgICAgKTtcbiAgICAgIHRoaXMubGFuZUtleVRleHRzLnB1c2goXG4gICAgICAgIHRoaXMuYWRkXG4gICAgICAgICAgLnRleHQoMCwgMCwgYCR7aSArIDF9YCwge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgICBjb2xvcjogJyMwYjE0MjInLFxuICAgICAgICAgIH0pXG4gICAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgICAuc2V0RGVwdGgoMjUpXG4gICAgICApO1xuICAgICAgdGhpcy5sYW5lUHJpb3JpdHlSZWN0cy5wdXNoKHsgeDogMCwgeTogMCwgdzogMCwgaDogMCB9KTtcbiAgICB9XG5cbiAgICAvLyBWaXJ0dWFsIE1lbW9yeSBSQU0gKyBEaXNrIENyYXRlIG9iamVjdHNcbiAgICB0aGlzLnJhbUhlYWRlclRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1ZJUlRVQUwgTUVNT1JZIChSQU0gU0hFTEYpIFx1MjAxNCBUYXAgZ2xvd2luZyBJRExFIGJsb2NrcyB0byBwYWNrIHN1aXRjYXNlcyB0byBEaXNrJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzlmZDhmNScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMjQpO1xuXG4gICAgdGhpcy5yYW1TbG90VGV4dHMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDg7IGkrKykge1xuICAgICAgdGhpcy5yYW1TbG90VGV4dHMucHVzaChcbiAgICAgICAgdGhpcy5hZGRcbiAgICAgICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICAgIH0pXG4gICAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgICAuc2V0RGVwdGgoMjQpXG4gICAgICApO1xuICAgIH1cblxuICAgIHRoaXMuY3JhdGVTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnZGlza19jcmF0ZScpLnNldERlcHRoKDIyKTtcbiAgICB0aGlzLmNyYXRlQ291bnRUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdESVNLOiAwJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2Y3Yjk1NScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyNSk7XG4gICAgdGhpcy5zd2FwQnRuVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnU1dBUCBJRExFJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzA5MTUyMicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyNSk7XG5cbiAgICAvLyBEZWFkbG9jayBnZWFyIHNwcml0ZXMgKDIgcGFpcnMgPSA0IGdlYXJzKVxuICAgIHRoaXMuZGVhZGxvY2tHZWFycyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICB0aGlzLmRlYWRsb2NrR2VhcnMucHVzaCh0aGlzLmFkZC5pbWFnZSgwLCAwLCAnZGVhZGxvY2tfZ2VhcicpLnNldERlcHRoKDQ1KS5zZXRWaXNpYmxlKGZhbHNlKSk7XG4gICAgfVxuICAgIHRoaXMuZGVhZGxvY2tCYWRnZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0JSRUFLIExPQ0shJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDQ4KVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgLy8gSW4td29ybGQgVG9vbHRpcCBCdWJibGUgKGFib3ZlIGFjdGl2ZSBsYW5lIC8gdGFyZ2V0KVxuICAgIHRoaXMudG9vbHRpcEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoODUpO1xuICAgIHRoaXMudG9vbHRpcFRpdGxlID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjNTZjY2YyJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDApXG4gICAgICAuc2V0RGVwdGgoODgpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy50b29sdGlwQm9keSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6ICcjZWVmNWZmJyxcbiAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IDMyMCB9LFxuICAgICAgICBsaW5lU3BhY2luZzogMyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDApXG4gICAgICAuc2V0RGVwdGgoODgpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy50b29sdGlwQWN0aW9uVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzUyZTVhOCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpXG4gICAgICAuc2V0RGVwdGgoODgpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy50b29sdGlwQnRuVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnR290IGl0IScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMwNzEzMWUnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoODkpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBJbnB1dCB3aXJpbmdcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVQb2ludGVyRG93bihwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bicsIChldjogS2V5Ym9hcmRFdmVudCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVLZXlEb3duKGV2KTtcbiAgICB9KTtcblxuICAgIC8vIFJlc3BvbnNpdmUgcmVzaXplXG4gICAgdGhpcy5yZWxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLnJlbGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRTaGlmdChzaGlmdElkOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyVHJhbnNpZW50RngoKTtcbiAgICBjb25zdCBldmVudHMgPSB0aGlzLnNpbS5zdGFydFNoaWZ0KHNoaWZ0SWQsIGZhbHNlKTtcbiAgICB0aGlzLnNjcmVlbk1vZGUgPSAncGxheWluZyc7XG4gICAgdGhpcy5ob29rcz8ub25TY3JlZW5DaGFuZ2UoJ3BsYXlpbmcnKTtcbiAgICB0aGlzLmhvb2tzPy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMucmVsYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIGNvbnN0IGxhbmUwID0gdGhpcy5sYXlvdXQubGFuZVJlY3RzWzBdO1xuICAgIGlmIChsYW5lMCkgdGhpcy5iZWFtQ3VycmVudFkgPSBsYW5lMC55ICsgbGFuZTAuaCAvIDI7XG4gICAgdGhpcy5wcm9jZXNzRXZlbnRzKGV2ZW50cyk7XG4gIH1cblxuICBwdWJsaWMgZW50ZXJUaXRsZU1vZGUoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhclRyYW5zaWVudEZ4KCk7XG4gICAgdGhpcy5zaW0uc3RhcnRTaGlmdCgyLCBmYWxzZSk7XG4gICAgdGhpcy5zaW0uYWN0aXZlVG9vbHRpcCA9IG51bGw7XG4gICAgdGhpcy5zY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgICB0aGlzLmhvb2tzPy5vblNjcmVlbkNoYW5nZSgndGl0bGUnKTtcbiAgICB0aGlzLnJlbGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQocGF1c2VkOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnICYmIHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BhdXNlZCcpIHJldHVybjtcbiAgICB0aGlzLnNjcmVlbk1vZGUgPSBwYXVzZWQgPyAncGF1c2VkJyA6ICdwbGF5aW5nJztcbiAgICB0aGlzLmhvb2tzPy5vblNjcmVlbkNoYW5nZSh0aGlzLnNjcmVlbk1vZGUpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBEZXRlcm1pbmlzdGljKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXBTaXplID0gMSAvIDYwO1xuICAgIGxldCByZW1haW5pbmcgPSBNYXRoLm1heCgwLCBzZWNvbmRzKTtcbiAgICB3aGlsZSAocmVtYWluaW5nID4gMC4wMDAxKSB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXBTaXplLCByZW1haW5pbmcpO1xuICAgICAgcmVtYWluaW5nIC09IGR0O1xuICAgICAgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGNvbnN0IGV2ZW50cyA9IHRoaXMuc2ltLnN0ZXAoZHQpO1xuICAgICAgICB0aGlzLnByb2Nlc3NFdmVudHMoZXZlbnRzKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW5Nb2RlID09PSAndGl0bGUnKSB7XG4gICAgICAgIGNvbnN0IGV2ZW50cyA9IHRoaXMuc2ltLnN0ZXBBdHRyYWN0KGR0KTtcbiAgICAgICAgdGhpcy5wcm9jZXNzRXZlbnRzKGV2ZW50cyk7XG4gICAgICB9XG4gICAgICB0aGlzLnVwZGF0ZUFuaW1hdGlvbnMoZHQpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyVHJhbnNpZW50RngoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3VpdGNhc2VzKSBzLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgdGhpcy5zdWl0Y2FzZXMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IGYgb2YgdGhpcy5mbG9hdGVycykgZi50ZXh0LmRlc3Ryb3koKTtcbiAgICB0aGlzLmZsb2F0ZXJzID0gW107XG4gICAgdGhpcy5zcGFya3MgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgcmVsYXlvdXQodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB3aWR0aCA9IE1hdGgubWF4KDMyMCwgdyk7XG4gICAgY29uc3QgaGVpZ2h0ID0gTWF0aC5tYXgoMzIwLCBoKTtcbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gaGVpZ2h0ID4gd2lkdGggKiAxLjA1O1xuICAgIGNvbnN0IGlzQ29tcGFjdCA9IHdpZHRoIDwgNzIwIHx8IGhlaWdodCA8IDQ2MDtcblxuICAgIC8vIENvdmVyIGJhY2tncm91bmQgY2xlYW5seVxuICAgIGlmICh0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgod2lkdGggLyAyMDQ4LCBoZWlnaHQgLyAxMDI0KTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3aWR0aCAvIDIsIGhlaWdodCAvIDIpLnNldFNjYWxlKHNjYWxlKTtcbiAgICB9XG5cbiAgICBjb25zdCBwYWRYID0gaXNDb21wYWN0ID8gMTAgOiAxODtcbiAgICBjb25zdCB0b3BTYWZlID0gaXNDb21wYWN0ID8gOCA6IDEyO1xuICAgIGNvbnN0IGh1ZEggPSBpc1BvcnRyYWl0ID8gNjQgOiBpc0NvbXBhY3QgPyA0NiA6IDUyO1xuICAgIGNvbnN0IGh1ZFJlY3Q6IFJlY3QgPSB7IHg6IHBhZFgsIHk6IHRvcFNhZmUsIHc6IHdpZHRoIC0gcGFkWCAqIDIsIGg6IGh1ZEggfTtcblxuICAgIGNvbnN0IHNob3dSYW0gPSB0aGlzLnNpbT8uc2hpZnQ/LmVuYWJsZVJhbSA/PyBmYWxzZTtcbiAgICBjb25zdCByYW1IID0gc2hvd1JhbSA/IChpc1BvcnRyYWl0ID8gMTMyIDogaXNDb21wYWN0ID8gOTIgOiAxMTIpIDogMDtcbiAgICBjb25zdCBnYXAgPSBpc0NvbXBhY3QgPyA4IDogMTI7XG5cbiAgICBjb25zdCBtYWluVG9wID0gaHVkUmVjdC55ICsgaHVkUmVjdC5oICsgZ2FwO1xuICAgIGNvbnN0IG1haW5Cb3R0b20gPSBoZWlnaHQgLSAoc2hvd1JhbSA/IHJhbUggKyBnYXAgOiAwKSAtIChpc0NvbXBhY3QgPyA4IDogMTQpO1xuICAgIGNvbnN0IG1haW5IID0gTWF0aC5tYXgoMTQwLCBtYWluQm90dG9tIC0gbWFpblRvcCk7XG5cbiAgICBsZXQgY3B1UmVjdDogUmVjdDtcbiAgICBsZXQgbGFuZXNBcmVhOiBSZWN0O1xuXG4gICAgaWYgKGlzUG9ydHJhaXQpIHtcbiAgICAgIGNvbnN0IGNwdUggPSA3NDtcbiAgICAgIGNwdVJlY3QgPSB7IHg6IHBhZFgsIHk6IG1haW5Ub3AsIHc6IHdpZHRoIC0gcGFkWCAqIDIsIGg6IGNwdUggfTtcbiAgICAgIGxhbmVzQXJlYSA9IHsgeDogcGFkWCwgeTogbWFpblRvcCArIGNwdUggKyBnYXAsIHc6IHdpZHRoIC0gcGFkWCAqIDIsIGg6IE1hdGgubWF4KDEyMCwgbWFpbkggLSBjcHVIIC0gZ2FwKSB9O1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBjcHVXID0gTWF0aC5taW4oMTg1LCBNYXRoLm1heCgxMTgsIE1hdGgucm91bmQod2lkdGggKiAwLjE2NSkpKTtcbiAgICAgIGNwdVJlY3QgPSB7IHg6IHBhZFgsIHk6IG1haW5Ub3AsIHc6IGNwdVcsIGg6IG1haW5IIH07XG4gICAgICBjb25zdCBsYW5lTGVmdCA9IGNwdVJlY3QueCArIGNwdVJlY3QudyArIChpc0NvbXBhY3QgPyAxOCA6IDMwKTtcbiAgICAgIGxhbmVzQXJlYSA9IHsgeDogbGFuZUxlZnQsIHk6IG1haW5Ub3AsIHc6IHdpZHRoIC0gbGFuZUxlZnQgLSBwYWRYLCBoOiBtYWluSCB9O1xuICAgIH1cblxuICAgIGNvbnN0IGxhbmVDb3VudCA9IHRoaXMuc2ltPy5sYW5lcz8ubGVuZ3RoIHx8IDM7XG4gICAgY29uc3QgbGFuZUdhcCA9IGlzQ29tcGFjdCA/IDYgOiAxMDtcbiAgICBjb25zdCBsYW5lSCA9IChsYW5lc0FyZWEuaCAtIGxhbmVHYXAgKiAobGFuZUNvdW50IC0gMSkpIC8gbGFuZUNvdW50O1xuICAgIGNvbnN0IGxhbmVSZWN0czogUmVjdFtdID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBsYW5lQ291bnQ7IGkrKykge1xuICAgICAgbGFuZVJlY3RzLnB1c2goe1xuICAgICAgICB4OiBsYW5lc0FyZWEueCxcbiAgICAgICAgeTogbGFuZXNBcmVhLnkgKyBpICogKGxhbmVIICsgbGFuZUdhcCksXG4gICAgICAgIHc6IGxhbmVzQXJlYS53LFxuICAgICAgICBoOiBsYW5lSCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFJBTSBhcmVhICYgc2xvdHNcbiAgICBsZXQgcmFtQXJlYTogUmVjdCB8IG51bGwgPSBudWxsO1xuICAgIGNvbnN0IHJhbVNsb3RSZWN0czogUmVjdFtdID0gW107XG4gICAgbGV0IGNyYXRlUG9zID0geyB4OiB3aWR0aCAtIDcwLCB5OiBoZWlnaHQgLSA2MCwgc2l6ZTogNjQgfTtcbiAgICBsZXQgc3dhcEJ0blJlY3Q6IFJlY3QgPSB7IHg6IDAsIHk6IDAsIHc6IDAsIGg6IDAgfTtcblxuICAgIGlmIChzaG93UmFtKSB7XG4gICAgICByYW1BcmVhID0geyB4OiBwYWRYLCB5OiBtYWluQm90dG9tICsgZ2FwLCB3OiB3aWR0aCAtIHBhZFggKiAyLCBoOiByYW1IIH07XG4gICAgICBjb25zdCBzbG90Q291bnQgPSB0aGlzLnNpbT8ucmFtU2xvdHM/Lmxlbmd0aCB8fCA4O1xuICAgICAgY29uc3QgcmlnaHRSZXNlcnZlID0gaXNQb3J0cmFpdCA/IDEwNCA6IGlzQ29tcGFjdCA/IDE2OCA6IDIxMDtcbiAgICAgIGNvbnN0IGlubmVyUGFkID0gaXNDb21wYWN0ID8gOCA6IDEyO1xuICAgICAgY29uc3Qgc2xvdHNUb3AgPSByYW1BcmVhLnkgKyAoaXNDb21wYWN0ID8gMjQgOiAyOCk7XG4gICAgICBjb25zdCBzbG90c0ggPSByYW1BcmVhLmggLSAoaXNDb21wYWN0ID8gMzIgOiAzOCk7XG4gICAgICBjb25zdCBzbG90c1cgPSBNYXRoLm1heCgxNDAsIHJhbUFyZWEudyAtIHJpZ2h0UmVzZXJ2ZSAtIGlubmVyUGFkICogMik7XG5cbiAgICAgIGlmIChpc1BvcnRyYWl0KSB7XG4gICAgICAgIC8vIDIgcm93cyBvZiA0IHNsb3RzIG9uIHBvcnRyYWl0IHBob25lXG4gICAgICAgIGNvbnN0IGNvbHMgPSA0O1xuICAgICAgICBjb25zdCByb3dzID0gMjtcbiAgICAgICAgY29uc3QgY2VsbEdhcCA9IDY7XG4gICAgICAgIGNvbnN0IGN3ID0gKHNsb3RzVyAtIGNlbGxHYXAgKiAoY29scyAtIDEpKSAvIGNvbHM7XG4gICAgICAgIGNvbnN0IGNoID0gKHNsb3RzSCAtIGNlbGxHYXApIC8gcm93cztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzbG90Q291bnQ7IGkrKykge1xuICAgICAgICAgIGNvbnN0IHIgPSBNYXRoLmZsb29yKGkgLyBjb2xzKTtcbiAgICAgICAgICBjb25zdCBjID0gaSAlIGNvbHM7XG4gICAgICAgICAgcmFtU2xvdFJlY3RzLnB1c2goe1xuICAgICAgICAgICAgeDogcmFtQXJlYS54ICsgaW5uZXJQYWQgKyBjICogKGN3ICsgY2VsbEdhcCksXG4gICAgICAgICAgICB5OiBzbG90c1RvcCArIHIgKiAoY2ggKyBjZWxsR2FwKSxcbiAgICAgICAgICAgIHc6IGN3LFxuICAgICAgICAgICAgaDogY2gsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY3JhdGVTaXplID0gNTI7XG4gICAgICAgIGNyYXRlUG9zID0ge1xuICAgICAgICAgIHg6IHJhbUFyZWEueCArIHJhbUFyZWEudyAtIHJpZ2h0UmVzZXJ2ZSAvIDIgLSA0LFxuICAgICAgICAgIHk6IHJhbUFyZWEueSArIDQyLFxuICAgICAgICAgIHNpemU6IGNyYXRlU2l6ZSxcbiAgICAgICAgfTtcbiAgICAgICAgc3dhcEJ0blJlY3QgPSB7XG4gICAgICAgICAgeDogcmFtQXJlYS54ICsgcmFtQXJlYS53IC0gcmlnaHRSZXNlcnZlICsgNCxcbiAgICAgICAgICB5OiByYW1BcmVhLnkgKyByYW1BcmVhLmggLSA0MixcbiAgICAgICAgICB3OiByaWdodFJlc2VydmUgLSAxMixcbiAgICAgICAgICBoOiAzNCxcbiAgICAgICAgfTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGNlbGxHYXAgPSBpc0NvbXBhY3QgPyA1IDogODtcbiAgICAgICAgY29uc3QgY3cgPSAoc2xvdHNXIC0gY2VsbEdhcCAqIChzbG90Q291bnQgLSAxKSkgLyBzbG90Q291bnQ7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2xvdENvdW50OyBpKyspIHtcbiAgICAgICAgICByYW1TbG90UmVjdHMucHVzaCh7XG4gICAgICAgICAgICB4OiByYW1BcmVhLnggKyBpbm5lclBhZCArIGkgKiAoY3cgKyBjZWxsR2FwKSxcbiAgICAgICAgICAgIHk6IHNsb3RzVG9wLFxuICAgICAgICAgICAgdzogY3csXG4gICAgICAgICAgICBoOiBzbG90c0gsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY3JhdGVTaXplID0gaXNDb21wYWN0ID8gNTQgOiA2ODtcbiAgICAgICAgY3JhdGVQb3MgPSB7XG4gICAgICAgICAgeDogcmFtQXJlYS54ICsgcmFtQXJlYS53IC0gY3JhdGVTaXplICogMC42NSAtIDEwLFxuICAgICAgICAgIHk6IHJhbUFyZWEueSArIHJhbUFyZWEuaCAqIDAuNTIsXG4gICAgICAgICAgc2l6ZTogY3JhdGVTaXplLFxuICAgICAgICB9O1xuICAgICAgICBzd2FwQnRuUmVjdCA9IHtcbiAgICAgICAgICB4OiBjcmF0ZVBvcy54IC0gY3JhdGVTaXplICogMC42IC0gKGlzQ29tcGFjdCA/IDg2IDogMTA2KSxcbiAgICAgICAgICB5OiBzbG90c1RvcCArIChzbG90c0ggLSAzOCkgLyAyLFxuICAgICAgICAgIHc6IGlzQ29tcGFjdCA/IDgwIDogOTgsXG4gICAgICAgICAgaDogMzgsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5sYXlvdXQgPSB7XG4gICAgICB3OiB3aWR0aCxcbiAgICAgIGg6IGhlaWdodCxcbiAgICAgIGlzUG9ydHJhaXQsXG4gICAgICBpc0NvbXBhY3QsXG4gICAgICBodWRSZWN0LFxuICAgICAgY3B1UmVjdCxcbiAgICAgIGxhbmVzQXJlYSxcbiAgICAgIGxhbmVSZWN0cyxcbiAgICAgIHJhbUFyZWEsXG4gICAgICByYW1TbG90UmVjdHMsXG4gICAgICBjcmF0ZVBvcyxcbiAgICAgIHN3YXBCdG5SZWN0LFxuICAgIH07XG5cbiAgICAvLyBQb3NpdGlvbiBIVUQgYnV0dG9ucyBvbiByaWdodCBlZGdlIG9mIEhVRFxuICAgIGNvbnN0IGJ0bkggPSBpc0NvbXBhY3QgPyAzMCA6IDM0O1xuICAgIGNvbnN0IGJ0blcgPSBpc0NvbXBhY3QgPyA0OCA6IDU4O1xuICAgIGNvbnN0IGJ0blkgPSBodWRSZWN0LnkgKyAoaHVkUmVjdC5oIC0gYnRuSCkgLyAyO1xuICAgIHRoaXMucGF1c2VCdG5SZWN0ID0geyB4OiBodWRSZWN0LnggKyBodWRSZWN0LncgLSBidG5XIC0gOCwgeTogYnRuWSwgdzogYnRuVywgaDogYnRuSCB9O1xuICAgIHRoaXMubXV0ZUJ0blJlY3QgPSB7IHg6IHRoaXMucGF1c2VCdG5SZWN0LnggLSBidG5XIC0gNiwgeTogYnRuWSwgdzogYnRuVywgaDogYnRuSCB9O1xuXG4gICAgdGhpcy5tdXRlQnRuVGV4dC5zZXRQb3NpdGlvbih0aGlzLm11dGVCdG5SZWN0LnggKyB0aGlzLm11dGVCdG5SZWN0LncgLyAyLCB0aGlzLm11dGVCdG5SZWN0LnkgKyB0aGlzLm11dGVCdG5SZWN0LmggLyAyKTtcbiAgICB0aGlzLnBhdXNlQnRuVGV4dC5zZXRQb3NpdGlvbih0aGlzLnBhdXNlQnRuUmVjdC54ICsgdGhpcy5wYXVzZUJ0blJlY3QudyAvIDIsIHRoaXMucGF1c2VCdG5SZWN0LnkgKyB0aGlzLnBhdXNlQnRuUmVjdC5oIC8gMik7XG5cbiAgICAvLyBQb3NpdGlvbiBDUFUgY29yZSBzcHJpdGVcbiAgICBjb25zdCBjcHVTaXplID0gaXNQb3J0cmFpdCA/IDUyIDogTWF0aC5taW4oMTEwLCBjcHVSZWN0LncgKiAwLjY2LCBjcHVSZWN0LmggKiAwLjQ1KTtcbiAgICBjb25zdCBjcHVDeCA9IGlzUG9ydHJhaXQgPyBjcHVSZWN0LnggKyA0MiA6IGNwdVJlY3QueCArIGNwdVJlY3QudyAvIDI7XG4gICAgY29uc3QgY3B1Q3kgPSBpc1BvcnRyYWl0ID8gY3B1UmVjdC55ICsgY3B1UmVjdC5oIC8gMiA6IGNwdVJlY3QueSArIGNwdVJlY3QuaCAqIDAuNDY7XG4gICAgdGhpcy5jcHVTcHJpdGUuc2V0UG9zaXRpb24oY3B1Q3gsIGNwdUN5KS5zZXRTY2FsZShjcHVTaXplIC8gMjU2KTtcblxuICAgIGlmIChpc1BvcnRyYWl0KSB7XG4gICAgICB0aGlzLmNwdUxhYmVsLnNldFBvc2l0aW9uKGNwdUN4ICsgNDIsIGNwdUN5IC0gMTApLnNldE9yaWdpbigwLCAwLjUpO1xuICAgICAgdGhpcy5jcHVTdWJMYWJlbC5zZXRQb3NpdGlvbihjcHVDeCArIDQyLCBjcHVDeSArIDExKS5zZXRPcmlnaW4oMCwgMC41KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jcHVMYWJlbC5zZXRQb3NpdGlvbihjcHVDeCwgY3B1Q3kgKyBjcHVTaXplICogMC42MiArIDgpLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgICB0aGlzLmNwdVN1YkxhYmVsLnNldFBvc2l0aW9uKGNwdUN4LCBjcHVDeSArIGNwdVNpemUgKiAwLjYyICsgMjYpLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuYmVhbUN1cnJlbnRZID09PSAwICYmIGxhbmVSZWN0c1swXSkge1xuICAgICAgdGhpcy5iZWFtQ3VycmVudFkgPSBsYW5lUmVjdHNbMF0ueSArIGxhbmVSZWN0c1swXS5oIC8gMjtcbiAgICB9XG5cbiAgICAvLyBQb3NpdGlvbiBSQU0gY3JhdGUgJiBoZWFkZXJcbiAgICB0aGlzLnJhbUhlYWRlclRleHQuc2V0VmlzaWJsZShzaG93UmFtKTtcbiAgICB0aGlzLmNyYXRlU3ByaXRlLnNldFZpc2libGUoc2hvd1JhbSk7XG4gICAgdGhpcy5jcmF0ZUNvdW50VGV4dC5zZXRWaXNpYmxlKHNob3dSYW0pO1xuICAgIHRoaXMuc3dhcEJ0blRleHQuc2V0VmlzaWJsZShzaG93UmFtKTtcblxuICAgIGlmIChzaG93UmFtICYmIHJhbUFyZWEpIHtcbiAgICAgIHRoaXMucmFtSGVhZGVyVGV4dFxuICAgICAgICAuc2V0UG9zaXRpb24ocmFtQXJlYS54ICsgKGlzQ29tcGFjdCA/IDggOiAxMiksIHJhbUFyZWEueSArIDEzKVxuICAgICAgICAuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzExcHgnIDogJzEzcHgnKVxuICAgICAgICAuc2V0VGV4dChpc0NvbXBhY3QgPyAnUkFNIFNIRUxGIFx1MjAxNCBUYXAgSURMRSB0byBTd2FwIHRvIERpc2snIDogJ1ZJUlRVQUwgTUVNT1JZIChSQU0gU0hFTEYpIFx1MjAxNCBUYXAgZ2xvd2luZyBJRExFIGJsb2NrcyB0byBwYWNrIHN1aXRjYXNlcyB0byBEaXNrJyk7XG5cbiAgICAgIHRoaXMuY3JhdGVTcHJpdGVcbiAgICAgICAgLnNldFBvc2l0aW9uKGNyYXRlUG9zLngsIGNyYXRlUG9zLnkpXG4gICAgICAgIC5zZXRTY2FsZShjcmF0ZVBvcy5zaXplIC8gMjU2KTtcbiAgICAgIHRoaXMuY3JhdGVDb3VudFRleHQuc2V0UG9zaXRpb24oY3JhdGVQb3MueCwgY3JhdGVQb3MueSArIGNyYXRlUG9zLnNpemUgKiAwLjQ4ICsgNCk7XG4gICAgICB0aGlzLnN3YXBCdG5UZXh0LnNldFBvc2l0aW9uKHN3YXBCdG5SZWN0LnggKyBzd2FwQnRuUmVjdC53IC8gMiwgc3dhcEJ0blJlY3QueSArIHN3YXBCdG5SZWN0LmggLyAyKTtcbiAgICB9XG5cbiAgICAvLyBIaWRlIHVudXNlZCBsYW5lIG9iamVjdHNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY29uc3QgdmlzaWJsZSA9IGkgPCBsYW5lQ291bnQ7XG4gICAgICB0aGlzLmxhbmVJY29uc1tpXS5zZXRWaXNpYmxlKHZpc2libGUpO1xuICAgICAgdGhpcy5sYW5lTmFtZVRleHRzW2ldLnNldFZpc2libGUodmlzaWJsZSk7XG4gICAgICB0aGlzLmxhbmVTdGF0dXNUZXh0c1tpXS5zZXRWaXNpYmxlKHZpc2libGUpO1xuICAgICAgdGhpcy5sYW5lTWV0YVRleHRzW2ldLnNldFZpc2libGUodmlzaWJsZSk7XG4gICAgICB0aGlzLmxhbmVQcmlvcml0eVRleHRzW2ldLnNldFZpc2libGUodmlzaWJsZSk7XG4gICAgICB0aGlzLmxhbmVLZXlUZXh0c1tpXS5zZXRWaXNpYmxlKHZpc2libGUpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgODsgaSsrKSB7XG4gICAgICB0aGlzLnJhbVNsb3RUZXh0c1tpXS5zZXRWaXNpYmxlKHNob3dSYW0gJiYgaSA8IHJhbVNsb3RSZWN0cy5sZW5ndGgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlS2V5RG93bihldjogS2V5Ym9hcmRFdmVudCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgaWYgKGV2LmtleSA9PT0gJzEnIHx8IGV2LmtleSA9PT0gJzInIHx8IGV2LmtleSA9PT0gJzMnIHx8IGV2LmtleSA9PT0gJzQnKSB7XG4gICAgICBjb25zdCBpZHggPSBOdW1iZXIoZXYua2V5KSAtIDE7XG4gICAgICBpZiAoaWR4IDwgdGhpcy5zaW0ubGFuZXMubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMuaG9va3M/LnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMucHJvY2Vzc0V2ZW50cyh0aGlzLnNpbS5zZWxlY3RMYW5lKGlkeCkpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoZXYua2V5ID09PSAnQXJyb3dVcCcgfHwgZXYua2V5ID09PSAndycgfHwgZXYua2V5ID09PSAnVycpIHtcbiAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmhvb2tzPy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5wcm9jZXNzRXZlbnRzKHRoaXMuc2ltLmN5Y2xlTGFuZSgtMSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoZXYua2V5ID09PSAnQXJyb3dEb3duJykge1xuICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuaG9va3M/LnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnByb2Nlc3NFdmVudHModGhpcy5zaW0uY3ljbGVMYW5lKDEpKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKGV2LmtleSA9PT0gJ3MnIHx8IGV2LmtleSA9PT0gJ1MnKSB7XG4gICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5ob29rcz8uc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMucHJvY2Vzc0V2ZW50cyh0aGlzLnNpbS5zd2FwQW55SWRsZVBhZ2UoKSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChldi5rZXkgPT09ICdiJyB8fCBldi5rZXkgPT09ICdCJykge1xuICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuaG9va3M/LnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnByb2Nlc3NFdmVudHModGhpcy5zaW0uYnJlYWtEZWFkbG9jaygpKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKGV2LmtleSA9PT0gJyAnIHx8IGV2LmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgaWYgKHRoaXMuc2ltLmFjdGl2ZVRvb2x0aXApIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5ob29rcz8uc291bmQucGxheSgndWknKTtcbiAgICAgICAgdGhpcy5wcm9jZXNzRXZlbnRzKHRoaXMuc2ltLmRpc21pc3NUb29sdGlwKCkpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNpbS5kZWFkbG9jaykge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnByb2Nlc3NFdmVudHModGhpcy5zaW0uYnJlYWtEZWFkbG9jaygpKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMucHJvY2Vzc0V2ZW50cyh0aGlzLnNpbS5jeWNsZUxhbmUoMSkpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoZXYua2V5ID09PSAncCcgfHwgZXYua2V5ID09PSAnUCcgfHwgZXYua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuaG9va3M/Lm9uUmVxdWVzdFBhdXNlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChldi5rZXkgPT09ICdtJyB8fCBldi5rZXkgPT09ICdNJykge1xuICAgICAgdGhpcy5ob29rcz8uc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGl0VGVzdChyOiBSZWN0LCB4OiBudW1iZXIsIHk6IG51bWJlciwgcGFkID0gMCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB4ID49IHIueCAtIHBhZCAmJiB4IDw9IHIueCArIHIudyArIHBhZCAmJiB5ID49IHIueSAtIHBhZCAmJiB5IDw9IHIueSArIHIuaCArIHBhZDtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlckRvd24oeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5Nb2RlICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmhvb2tzPy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgLy8gMS4gSFVEIE11dGUgJiBHdWlkZS9QYXVzZSBidXR0b25zXG4gICAgaWYgKHRoaXMuaGl0VGVzdCh0aGlzLm11dGVCdG5SZWN0LCB4LCB5LCA2KSkge1xuICAgICAgdGhpcy5ob29rcz8uc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5oaXRUZXN0KHRoaXMucGF1c2VCdG5SZWN0LCB4LCB5LCA2KSkge1xuICAgICAgdGhpcy5ob29rcz8uc291bmQucGxheSgndWknKTtcbiAgICAgIHRoaXMuaG9va3M/Lm9uUmVxdWVzdFBhdXNlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMi4gVG9vbHRpcCBidXR0b25cbiAgICBpZiAodGhpcy5zaW0uYWN0aXZlVG9vbHRpcCAmJiB0aGlzLmhpdFRlc3QodGhpcy50b29sdGlwQnRuUmVjdCwgeCwgeSwgOCkpIHtcbiAgICAgIHRoaXMuaG9va3M/LnNvdW5kLnBsYXkoJ3VpJyk7XG4gICAgICB0aGlzLnByb2Nlc3NFdmVudHModGhpcy5zaW0uZGlzbWlzc1Rvb2x0aXAoKSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMy4gRGVhZGxvY2sgQnJlYWsgYnV0dG9uIG9yIGdlYXJzXG4gICAgaWYgKHRoaXMuc2ltLmRlYWRsb2NrKSB7XG4gICAgICBpZiAodGhpcy5oaXRUZXN0KHRoaXMuZGVhZGxvY2tCdG5SZWN0LCB4LCB5LCAxMikpIHtcbiAgICAgICAgdGhpcy5wcm9jZXNzRXZlbnRzKHRoaXMuc2ltLmJyZWFrRGVhZGxvY2soKSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGZvciAoY29uc3QgZyBvZiB0aGlzLmRlYWRsb2NrR2VhcnMpIHtcbiAgICAgICAgaWYgKGcudmlzaWJsZSAmJiBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHgsIHksIGcueCwgZy55KSA8PSA0NCkge1xuICAgICAgICAgIHRoaXMucHJvY2Vzc0V2ZW50cyh0aGlzLnNpbS5icmVha0RlYWRsb2NrKCkpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIFJBTSBTd2FwIGJ1dHRvbiAmIGluZGl2aWR1YWwgUkFNIGJsb2Nrc1xuICAgIGlmICh0aGlzLnNpbS5zaGlmdC5lbmFibGVSYW0gJiYgdGhpcy5sYXlvdXQucmFtQXJlYSkge1xuICAgICAgaWYgKHRoaXMuaGl0VGVzdCh0aGlzLmxheW91dC5zd2FwQnRuUmVjdCwgeCwgeSwgOCkpIHtcbiAgICAgICAgY29uc3QgZXZzID0gdGhpcy5zaW0uc3dhcEFueUlkbGVQYWdlKCk7XG4gICAgICAgIGlmIChldnMubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgdGhpcy5zcGF3bkZsb2F0ZXIodGhpcy5sYXlvdXQuc3dhcEJ0blJlY3QueCArIHRoaXMubGF5b3V0LnN3YXBCdG5SZWN0LncgLyAyLCB0aGlzLmxheW91dC5zd2FwQnRuUmVjdC55IC0gNiwgJ05vIGlkbGUgUkFNIHlldCEnLCAnIzllYjNjYycpO1xuICAgICAgICAgIHRoaXMuaG9va3M/LnNvdW5kLnBsYXkoJ3VpJywgeyByYXRlOiAwLjggfSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5wcm9jZXNzRXZlbnRzKGV2cyk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmxheW91dC5yYW1TbG90UmVjdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHRoaXMuaGl0VGVzdCh0aGlzLmxheW91dC5yYW1TbG90UmVjdHNbaV0sIHgsIHksIDQpKSB7XG4gICAgICAgICAgY29uc3QgcGFnZSA9IHRoaXMuc2ltLnJhbVNsb3RzW2ldO1xuICAgICAgICAgIGlmIChwYWdlICYmIHBhZ2Uuc3RhdGUgPT09ICdpZGxlJykge1xuICAgICAgICAgICAgdGhpcy5wcm9jZXNzRXZlbnRzKHRoaXMuc2ltLnN3YXBSYW1TbG90KGkpKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHBhZ2UgJiYgcGFnZS5zdGF0ZSA9PT0gJ2FjdGl2ZScpIHtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25GbG9hdGVyKFxuICAgICAgICAgICAgICB0aGlzLmxheW91dC5yYW1TbG90UmVjdHNbaV0ueCArIHRoaXMubGF5b3V0LnJhbVNsb3RSZWN0c1tpXS53IC8gMixcbiAgICAgICAgICAgICAgdGhpcy5sYXlvdXQucmFtU2xvdFJlY3RzW2ldLnkgLSA2LFxuICAgICAgICAgICAgICAnSW4gdXNlISBXYWl0IGZvciBJRExFJyxcbiAgICAgICAgICAgICAgJyNmN2I5NTUnXG4gICAgICAgICAgICApO1xuICAgICAgICAgICAgdGhpcy5ob29rcz8uc291bmQucGxheSgndWknLCB7IHJhdGU6IDAuNzggfSk7XG4gICAgICAgICAgfVxuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIFByb2Nlc3MgbGFuZXMgKFByaW9yaXR5IGJvb3N0IGJ1dHRvbiBmaXJzdCwgdGhlbiBsYW5lIHNlbGVjdGlvbilcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMubGF5b3V0LmxhbmVSZWN0cy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKHRoaXMuaGl0VGVzdCh0aGlzLmxhbmVQcmlvcml0eVJlY3RzW2ldLCB4LCB5LCA2KSkge1xuICAgICAgICB0aGlzLnByb2Nlc3NFdmVudHModGhpcy5zaW0uYm9vc3RQcmlvcml0eShpKSk7XG4gICAgICAgIHRoaXMuc3Bhd25GbG9hdGVyKFxuICAgICAgICAgIHRoaXMubGFuZVByaW9yaXR5UmVjdHNbaV0ueCArIHRoaXMubGFuZVByaW9yaXR5UmVjdHNbaV0udyAvIDIsXG4gICAgICAgICAgdGhpcy5sYW5lUHJpb3JpdHlSZWN0c1tpXS55IC0gNixcbiAgICAgICAgICAnSElHSCBQUklPUklUWSEnLFxuICAgICAgICAgICcjNTJlNWE4J1xuICAgICAgICApO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5oaXRUZXN0KHRoaXMubGF5b3V0LmxhbmVSZWN0c1tpXSwgeCwgeSwgMikpIHtcbiAgICAgICAgdGhpcy5wcm9jZXNzRXZlbnRzKHRoaXMuc2ltLnNlbGVjdExhbmUoaSkpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5Nb2RlICE9PSAncGxheWluZycgfHwgIW5hdmlnYXRvci5nZXRHYW1lcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICBjb25zdCBwYWQgPSBwYWRzPy5bMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcbiAgICBjb25zdCBwcmVzc2VkID0gKGlkeDogbnVtYmVyKTogYm9vbGVhbiA9PiBCb29sZWFuKHBhZC5idXR0b25zW2lkeF0/LnByZXNzZWQgJiYgIXRoaXMubGFzdEdhbWVwYWRCdXR0b25zW2lkeF0pO1xuXG4gICAgaWYgKHByZXNzZWQoMTIpKSB0aGlzLnByb2Nlc3NFdmVudHModGhpcy5zaW0uY3ljbGVMYW5lKC0xKSk7IC8vIEQtcGFkIHVwXG4gICAgaWYgKHByZXNzZWQoMTMpKSB0aGlzLnByb2Nlc3NFdmVudHModGhpcy5zaW0uY3ljbGVMYW5lKDEpKTsgIC8vIEQtcGFkIGRvd25cbiAgICBpZiAocHJlc3NlZCgwKSkge1xuICAgICAgaWYgKHRoaXMuc2ltLmFjdGl2ZVRvb2x0aXApIHRoaXMucHJvY2Vzc0V2ZW50cyh0aGlzLnNpbS5kaXNtaXNzVG9vbHRpcCgpKTtcbiAgICAgIGVsc2UgaWYgKHRoaXMuc2ltLmRlYWRsb2NrKSB0aGlzLnByb2Nlc3NFdmVudHModGhpcy5zaW0uYnJlYWtEZWFkbG9jaygpKTtcbiAgICAgIGVsc2UgdGhpcy5wcm9jZXNzRXZlbnRzKHRoaXMuc2ltLnN3YXBBbnlJZGxlUGFnZSgpKTtcbiAgICB9XG4gICAgaWYgKHByZXNzZWQoMSkpIHRoaXMucHJvY2Vzc0V2ZW50cyh0aGlzLnNpbS5icmVha0RlYWRsb2NrKCkpO1xuICAgIGlmIChwcmVzc2VkKDIpKSB0aGlzLnByb2Nlc3NFdmVudHModGhpcy5zaW0uc3dhcEFueUlkbGVQYWdlKCkpO1xuICAgIGlmIChwcmVzc2VkKDkpKSB0aGlzLmhvb2tzPy5vblJlcXVlc3RQYXVzZSgpO1xuXG4gICAgdGhpcy5sYXN0R2FtZXBhZEJ1dHRvbnMgPSBwYWQuYnV0dG9ucy5tYXAoKGIpID0+IGIucHJlc3NlZCk7XG4gIH1cblxuICBwcml2YXRlIHByb2Nlc3NFdmVudHMoZXZlbnRzOiBTaW1FdmVudFtdKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBldiBvZiBldmVudHMpIHtcbiAgICAgIHN3aXRjaCAoZXYudHlwZSkge1xuICAgICAgICBjYXNlICdjb250ZXh0X3N3aXRjaCc6IHtcbiAgICAgICAgICB0aGlzLmhvb2tzPy5zb3VuZC5wbGF5KCdzd2l0Y2gnLCB7IGppdHRlcjogMC4wNiB9KTtcbiAgICAgICAgICBjb25zdCByZWN0ID0gdGhpcy5sYXlvdXQubGFuZVJlY3RzW2V2LmxhbmVJZCA/PyAwXTtcbiAgICAgICAgICBpZiAocmVjdCkge1xuICAgICAgICAgICAgY29uc3QgbGFuZSA9IHRoaXMuc2ltLmxhbmVzW2V2LmxhbmVJZCA/PyAwXTtcbiAgICAgICAgICAgIHRoaXMuZW1pdFNwYXJrcyhyZWN0LnggKyA4LCByZWN0LnkgKyByZWN0LmggLyAyLCBsYW5lPy5jb2xvciA/PyAweDU2Y2NmMiwgOSk7XG4gICAgICAgICAgfVxuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIGNhc2UgJ3Rhc2tfY29tcGxldGUnOiB7XG4gICAgICAgICAgdGhpcy5ob29rcz8uc291bmQucGxheSgndGFza19kb25lJyk7XG4gICAgICAgICAgY29uc3QgcmVjdCA9IHRoaXMubGF5b3V0LmxhbmVSZWN0c1tldi5sYW5lSWQgPz8gMF07XG4gICAgICAgICAgaWYgKHJlY3QpIHtcbiAgICAgICAgICAgIGNvbnN0IGxhbmUgPSB0aGlzLnNpbS5sYW5lc1tldi5sYW5lSWQgPz8gMF07XG4gICAgICAgICAgICB0aGlzLmVtaXRTcGFya3MocmVjdC54ICsgcmVjdC53IC0gNDAsIHJlY3QueSArIHJlY3QuaCAvIDIsIGxhbmU/LmNvbG9yID8/IDB4NTJlNWE4LCAxNCk7XG4gICAgICAgICAgICB0aGlzLnNwYXduRmxvYXRlcihyZWN0LnggKyByZWN0LncgLSA2MCwgcmVjdC55ICsgMTIsICcrNTAgVEFTSyBET05FIScsIGxhbmU/LmhleCA/PyAnIzUyZTVhOCcpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlICdwYWdlX3N3YXBwZWQnOiB7XG4gICAgICAgICAgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgICB0aGlzLmhvb2tzPy5zb3VuZC5wbGF5KCdzd2FwJywgeyBqaXR0ZXI6IDAuMDQgfSk7XG4gICAgICAgICAgfVxuICAgICAgICAgIGNvbnN0IHNsb3RSZWN0ID0gdGhpcy5sYXlvdXQucmFtU2xvdFJlY3RzW2V2LnNsb3RJbmRleCA/PyAwXTtcbiAgICAgICAgICBpZiAoc2xvdFJlY3QpIHtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25TdWl0Y2FzZVN3YXAoXG4gICAgICAgICAgICAgIHNsb3RSZWN0LnggKyBzbG90UmVjdC53IC8gMixcbiAgICAgICAgICAgICAgc2xvdFJlY3QueSArIHNsb3RSZWN0LmggLyAyLFxuICAgICAgICAgICAgICB0aGlzLmxheW91dC5jcmF0ZVBvcy54LFxuICAgICAgICAgICAgICB0aGlzLmxheW91dC5jcmF0ZVBvcy55IC0gOFxuICAgICAgICAgICAgKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgY2FzZSAncmFtX292ZXJmbG93Jzoge1xuICAgICAgICAgIHRoaXMuaG9va3M/LnNvdW5kLnBsYXkoJ3dhcm4nKTtcbiAgICAgICAgICBpZiAodGhpcy5sYXlvdXQucmFtQXJlYSkge1xuICAgICAgICAgICAgdGhpcy5zcGF3bkZsb2F0ZXIoXG4gICAgICAgICAgICAgIHRoaXMubGF5b3V0LnJhbUFyZWEueCArIHRoaXMubGF5b3V0LnJhbUFyZWEudyAqIDAuNCxcbiAgICAgICAgICAgICAgdGhpcy5sYXlvdXQucmFtQXJlYS55IC0gNixcbiAgICAgICAgICAgICAgJ1JBTSBGVUxMISBTd2FwIElETEUgcGFnZXMhJyxcbiAgICAgICAgICAgICAgJyNmZjZiNmInXG4gICAgICAgICAgICApO1xuICAgICAgICAgIH1cbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlICdkZWFkbG9ja19zdGFydCc6IHtcbiAgICAgICAgICB0aGlzLmhvb2tzPy5zb3VuZC5wbGF5KCdkZWFkbG9ja193YXJuJyk7XG4gICAgICAgICAgdGhpcy5kZWFkbG9ja1dhcm5BY2MgPSAwO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIGNhc2UgJ2RlYWRsb2NrX2Jyb2tlbic6IHtcbiAgICAgICAgICB0aGlzLmhvb2tzPy5zb3VuZC5wbGF5KCdkZWFkbG9ja19icmVhaycpO1xuICAgICAgICAgIGlmICh0aGlzLmRlYWRsb2NrR2VhcnNbMF0pIHtcbiAgICAgICAgICAgIHRoaXMuZW1pdFNwYXJrcyh0aGlzLmRlYWRsb2NrR2VhcnNbMF0ueCwgdGhpcy5kZWFkbG9ja0dlYXJzWzBdLnksIDB4NTJlNWE4LCAxOCk7XG4gICAgICAgICAgICB0aGlzLnNwYXduRmxvYXRlcih0aGlzLmRlYWRsb2NrR2VhcnNbMF0ueCwgdGhpcy5kZWFkbG9ja0dlYXJzWzBdLnkgLSAxOCwgJ0RFQURMT0NLIEJST0tFTiEgKzg1JywgJyM1MmU1YTgnKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgY2FzZSAnc3RhcnZlX3RpY2snOiB7XG4gICAgICAgICAgdGhpcy5ob29rcz8uc291bmQucGxheSgnd2FybicsIHsgdm9sdW1lOiAwLjQ1LCBtaW5HYXBNczogNzAwIH0pO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIGNhc2UgJ3Rvb2x0aXAnOiB7XG4gICAgICAgICAgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgICB0aGlzLmhvb2tzPy5zb3VuZC5wbGF5KCd1aScpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlICd2aWN0b3J5Jzoge1xuICAgICAgICAgIHRoaXMuc2NyZWVuTW9kZSA9ICd2aWN0b3J5JztcbiAgICAgICAgICB0aGlzLmhvb2tzPy5zb3VuZC5wbGF5KCd2aWN0b3J5Jyk7XG4gICAgICAgICAgdGhpcy5ob29rcz8ub25TY3JlZW5DaGFuZ2UoJ3ZpY3RvcnknKTtcbiAgICAgICAgICB0aGlzLmhvb2tzPy5vblNoaWZ0VmljdG9yeSh0aGlzLnNpbSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgY2FzZSAncGFuaWMnOiB7XG4gICAgICAgICAgdGhpcy5zY3JlZW5Nb2RlID0gJ2dhbWVvdmVyJztcbiAgICAgICAgICB0aGlzLmhvb2tzPy5zb3VuZC5wbGF5KCdwYW5pYycpO1xuICAgICAgICAgIHRoaXMuaG9va3M/Lm9uU2NyZWVuQ2hhbmdlKCdnYW1lb3ZlcicpO1xuICAgICAgICAgIHRoaXMuaG9va3M/Lm9uU2hpZnRQYW5pYyh0aGlzLnNpbSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3VpdGNhc2VTd2FwKHN0YXJ0WDogbnVtYmVyLCBzdGFydFk6IG51bWJlciwgZW5kWDogbnVtYmVyLCBlbmRZOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZShzdGFydFgsIHN0YXJ0WSwgJ21lbW9yeV9zdWl0Y2FzZScpLnNldERlcHRoKDYwKS5zZXRTY2FsZSgwLjE4KTtcbiAgICB0aGlzLnN1aXRjYXNlcy5wdXNoKHtcbiAgICAgIHNwcml0ZSxcbiAgICAgIHN0YXJ0WCxcbiAgICAgIHN0YXJ0WSxcbiAgICAgIGVuZFgsXG4gICAgICBlbmRZLFxuICAgICAgdDogMCxcbiAgICAgIGR1cmF0aW9uOiAwLjU2LFxuICAgIH0pO1xuICAgIHRoaXMuZW1pdFNwYXJrcyhzdGFydFgsIHN0YXJ0WSwgMHg1MmU1YTgsIDgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0ZXIoeDogbnVtYmVyLCB5OiBudW1iZXIsIG1lc3NhZ2U6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCBtZXNzYWdlLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwODEwMWMnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg3NSk7XG4gICAgdGhpcy5mbG9hdGVycy5wdXNoKHsgdGV4dDogdHh0LCB2eTogLTM0LCBsaWZlOiAwLCBtYXhMaWZlOiAxLjA1IH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0U3BhcmtzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgTWF0aC5yYW5kb20oKSAqIDAuNTtcbiAgICAgIGNvbnN0IHNwZCA9IDQ1ICsgTWF0aC5yYW5kb20oKSAqIDExNTtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzaXplOiAyLjIgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wOCk7XG4gICAgdGhpcy5wb2xsR2FtZXBhZCgpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBldmVudHMgPSB0aGlzLnNpbS5zdGVwKGR0KTtcbiAgICAgIHRoaXMucHJvY2Vzc0V2ZW50cyhldmVudHMpO1xuICAgICAgaWYgKHRoaXMuc2ltLmRlYWRsb2NrICYmIHRoaXMuc2ltLmFjdGl2ZVRvb2x0aXA/LmlkICE9PSAnZGVhZGxvY2snKSB7XG4gICAgICAgIHRoaXMuZGVhZGxvY2tXYXJuQWNjICs9IGR0O1xuICAgICAgICBpZiAodGhpcy5kZWFkbG9ja1dhcm5BY2MgPj0gMi4yKSB7XG4gICAgICAgICAgdGhpcy5kZWFkbG9ja1dhcm5BY2MgPSAwO1xuICAgICAgICAgIHRoaXMuaG9va3M/LnNvdW5kLnBsYXkoJ2RlYWRsb2NrX3dhcm4nLCB7IHZvbHVtZTogMC40NSwgbWluR2FwTXM6IDEyMDAgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3RpdGxlJykge1xuICAgICAgY29uc3QgZXZlbnRzID0gdGhpcy5zaW0uc3RlcEF0dHJhY3QoZHQpO1xuICAgICAgdGhpcy5wcm9jZXNzRXZlbnRzKGV2ZW50cyk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVBbmltYXRpb25zKGR0KTtcbiAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUFuaW1hdGlvbnMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudmlzdWFsVGltZSArPSBkdDtcbiAgICB0aGlzLmNyYXRlQm91bmNlID0gTWF0aC5tYXgoMCwgdGhpcy5jcmF0ZUJvdW5jZSAtIGR0ICogNC41KTtcblxuICAgIC8vIFNtb290aCBDUFUgcm90b3Igc3BpblxuICAgIGNvbnN0IHNwaW5TcGVlZCA9IHRoaXMuc2ltLmRlYWRsb2NrID8gMC4zNSA6IDAuOCArICh0aGlzLnNpbS5jcHVVdGlsaXphdGlvbiAvIDEwMCkgKiAxLjQ7XG4gICAgdGhpcy5jcHVTcHJpdGUucm90YXRpb24gKz0gc3BpblNwZWVkICogZHQ7XG5cbiAgICAvLyBTbW9vdGggZW5lcmd5IGJlYW0gWSBpbnRlcnBvbGF0aW9uXG4gICAgY29uc3QgYWN0aXZlUmVjdCA9IHRoaXMubGF5b3V0LmxhbmVSZWN0c1t0aGlzLnNpbS5hY3RpdmVMYW5lXTtcbiAgICBpZiAoYWN0aXZlUmVjdCkge1xuICAgICAgY29uc3QgdGFyZ2V0WSA9IGFjdGl2ZVJlY3QueSArIGFjdGl2ZVJlY3QuaCAvIDI7XG4gICAgICB0aGlzLmJlYW1DdXJyZW50WSArPSAodGFyZ2V0WSAtIHRoaXMuYmVhbUN1cnJlbnRZKSAqIE1hdGgubWluKDEsIGR0ICogMTgpO1xuICAgIH1cblxuICAgIC8vIFNsaWRpbmcgc3VpdGNhc2VzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3VpdGNhc2VzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzYyA9IHRoaXMuc3VpdGNhc2VzW2ldO1xuICAgICAgc2MudCArPSBkdCAvIHNjLmR1cmF0aW9uO1xuICAgICAgaWYgKHNjLnQgPj0gMSkge1xuICAgICAgICBzYy5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnN1aXRjYXNlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIHRoaXMuY3JhdGVCb3VuY2UgPSAxO1xuICAgICAgICB0aGlzLmVtaXRTcGFya3ModGhpcy5sYXlvdXQuY3JhdGVQb3MueCwgdGhpcy5sYXlvdXQuY3JhdGVQb3MueSAtIDYsIDB4ZjdiOTU1LCAxMCk7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMuc3Bhd25GbG9hdGVyKHRoaXMubGF5b3V0LmNyYXRlUG9zLngsIHRoaXMubGF5b3V0LmNyYXRlUG9zLnkgLSAzMCwgJysxIFJBTSBGcmVlZCEnLCAnIzUyZTVhOCcpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgLy8gU21vb3RoIGVhc2UtaW4tb3V0IGFyYyBmcm9tIFJBTSBzbG90IGludG8gRGlzayBTdG9yYWdlIENyYXRlXG4gICAgICBjb25zdCBwID0gc2MudCA8IDAuNSA/IDIgKiBzYy50ICogc2MudCA6IDEgLSBNYXRoLnBvdygtMiAqIHNjLnQgKyAyLCAyKSAvIDI7XG4gICAgICBjb25zdCBhcmMgPSBNYXRoLnNpbihzYy50ICogTWF0aC5QSSkgKiAzNDtcbiAgICAgIGNvbnN0IHggPSBQaGFzZXIuTWF0aC5MaW5lYXIoc2Muc3RhcnRYLCBzYy5lbmRYLCBwKTtcbiAgICAgIGNvbnN0IHkgPSBQaGFzZXIuTWF0aC5MaW5lYXIoc2Muc3RhcnRZLCBzYy5lbmRZLCBwKSAtIGFyYztcbiAgICAgIGNvbnN0IHNjYWxlUG9wID0gc2MudCA8IDAuMiA/IFBoYXNlci5NYXRoLkxpbmVhcigwLjE0LCAwLjI0LCBzYy50IC8gMC4yKSA6IHNjLnQgPiAwLjggPyBQaGFzZXIuTWF0aC5MaW5lYXIoMC4yNCwgMC4xMiwgKHNjLnQgLSAwLjgpIC8gMC4yKSA6IDAuMjQ7XG4gICAgICBzYy5zcHJpdGUuc2V0UG9zaXRpb24oeCwgeSkuc2V0U2NhbGUoc2NhbGVQb3ApLnNldFJvdGF0aW9uKE1hdGguc2luKHNjLnQgKiBNYXRoLlBJICogMykgKiAwLjE2KTtcbiAgICB9XG5cbiAgICAvLyBDcmF0ZSBib3VuY2VcbiAgICBpZiAodGhpcy5jcmF0ZVNwcml0ZS52aXNpYmxlKSB7XG4gICAgICBjb25zdCBiYXNlID0gdGhpcy5sYXlvdXQuY3JhdGVQb3Muc2l6ZSAvIDI1NjtcbiAgICAgIGNvbnN0IHN4ID0gYmFzZSAqICgxICsgdGhpcy5jcmF0ZUJvdW5jZSAqIDAuMTYpO1xuICAgICAgY29uc3Qgc3kgPSBiYXNlICogKDEgLSB0aGlzLmNyYXRlQm91bmNlICogMC4xMik7XG4gICAgICB0aGlzLmNyYXRlU3ByaXRlLnNldFNjYWxlKHN4LCBzeSk7XG4gICAgfVxuXG4gICAgLy8gRmxvYXRpbmcgdGV4dHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5mbG9hdGVycy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZmwgPSB0aGlzLmZsb2F0ZXJzW2ldO1xuICAgICAgZmwubGlmZSArPSBkdDtcbiAgICAgIGlmIChmbC5saWZlID49IGZsLm1heExpZmUpIHtcbiAgICAgICAgZmwudGV4dC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuZmxvYXRlcnMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGZsLnRleHQueSArPSBmbC52eSAqIGR0O1xuICAgICAgZmwudGV4dC5zZXRBbHBoYSgxIC0gZmwubGlmZSAvIGZsLm1heExpZmUpO1xuICAgIH1cblxuICAgIC8vIFNwYXJrIHBhcnRpY2xlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLnNwYXJrc1tpXTtcbiAgICAgIHNwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAoc3AubGlmZSA+PSBzcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBzcC54ICs9IHNwLnZ4ICogZHQ7XG4gICAgICBzcC55ICs9IHNwLnZ5ICogZHQ7XG4gICAgICBzcC52eCAqPSAwLjk0O1xuICAgICAgc3AudnkgKj0gMC45NDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZyYW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnBhbmVsR2Z4O1xuICAgIGNvbnN0IGQgPSB0aGlzLmR5bmFtaWNHZng7XG4gICAgY29uc3QgZnggPSB0aGlzLmZ4R2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBkLmNsZWFyKCk7XG4gICAgZnguY2xlYXIoKTtcblxuICAgIGNvbnN0IHsgaHVkUmVjdCwgY3B1UmVjdCwgbGFuZVJlY3RzLCByYW1BcmVhLCByYW1TbG90UmVjdHMsIHN3YXBCdG5SZWN0LCBpc1BvcnRyYWl0LCBpc0NvbXBhY3QgfSA9IHRoaXMubGF5b3V0O1xuXG4gICAgLy8gMS4gVG9wIEhVRCBCYXJcbiAgICBnLmZpbGxTdHlsZSgweDBmMTgyOCwgMC45Mik7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoaHVkUmVjdC54LCBodWRSZWN0LnksIGh1ZFJlY3QudywgaHVkUmVjdC5oLCAxMik7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDNiNjM4OCwgMC43KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGh1ZFJlY3QueCwgaHVkUmVjdC55LCBodWRSZWN0LncsIGh1ZFJlY3QuaCwgMTIpO1xuXG4gICAgLy8gSFVEIEJ1dHRvbnNcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuaG9va3M/LnNvdW5kLmlzTXV0ZWQoKSA/PyBmYWxzZTtcbiAgICBnLmZpbGxTdHlsZShtdXRlZCA/IDB4M2UyMjI4IDogMHgxZTMwNGEsIDAuOTUpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHRoaXMubXV0ZUJ0blJlY3QueCwgdGhpcy5tdXRlQnRuUmVjdC55LCB0aGlzLm11dGVCdG5SZWN0LncsIHRoaXMubXV0ZUJ0blJlY3QuaCwgOCk7XG4gICAgZy5saW5lU3R5bGUoMSwgbXV0ZWQgPyAweGZmNmI2YiA6IDB4NTZjY2YyLCAwLjY1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHRoaXMubXV0ZUJ0blJlY3QueCwgdGhpcy5tdXRlQnRuUmVjdC55LCB0aGlzLm11dGVCdG5SZWN0LncsIHRoaXMubXV0ZUJ0blJlY3QuaCwgOCk7XG4gICAgdGhpcy5tdXRlQnRuVGV4dC5zZXRUZXh0KG11dGVkID8gJ01VVEUnIDogJ1NGWCcpO1xuXG4gICAgZy5maWxsU3R5bGUoMHgxZTMwNGEsIDAuOTUpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHRoaXMucGF1c2VCdG5SZWN0LngsIHRoaXMucGF1c2VCdG5SZWN0LnksIHRoaXMucGF1c2VCdG5SZWN0LncsIHRoaXMucGF1c2VCdG5SZWN0LmgsIDgpO1xuICAgIGcubGluZVN0eWxlKDEsIDB4NTZjY2YyLCAwLjY1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHRoaXMucGF1c2VCdG5SZWN0LngsIHRoaXMucGF1c2VCdG5SZWN0LnksIHRoaXMucGF1c2VCdG5SZWN0LncsIHRoaXMucGF1c2VCdG5SZWN0LmgsIDgpO1xuXG4gICAgLy8gSFVEIHRlbGVtZXRyeSBsYXlvdXRcbiAgICBjb25zdCBsZWZ0U2FmZSA9IGlzQ29tcGFjdCA/IDEyIDogMTY7XG4gICAgY29uc3QgcmlnaHRMaW1pdCA9IHRoaXMubXV0ZUJ0blJlY3QueCAtIDEwO1xuICAgIGNvbnN0IHRpbWVTdHIgPVxuICAgICAgdGhpcy5zaW0uc2hpZnQuZHVyYXRpb25TZWMgPiAwXG4gICAgICAgID8gYCR7TWF0aC5mbG9vcih0aGlzLnNpbS50aW1lUmVtYWluaW5nIC8gNjApfToke1N0cmluZyhNYXRoLmNlaWwodGhpcy5zaW0udGltZVJlbWFpbmluZykgJSA2MCkucGFkU3RhcnQoMiwgJzAnKX1gXG4gICAgICAgIDogYCR7TWF0aC5mbG9vcih0aGlzLnNpbS5lbGFwc2VkKX1zYDtcblxuICAgIGNvbnN0IHJhbVVzZWQgPSB0aGlzLnNpbS5nZXRSYW1Vc2VkKCk7XG4gICAgY29uc3QgcmFtVG90YWwgPSB0aGlzLnNpbS5yYW1TbG90cy5sZW5ndGg7XG4gICAgY29uc3Qgc3RhYiA9IE1hdGgucm91bmQodGhpcy5zaW0uc3RhYmlsaXR5KTtcbiAgICBjb25zdCBzdGFiQ29sb3IgPSBzdGFiID4gNjAgPyAweDUyZTVhOCA6IHN0YWIgPiAzMCA/IDB4ZjdiOTU1IDogMHhmZjZiNmI7XG4gICAgY29uc3Qgc3RhYkhleCA9IHN0YWIgPiA2MCA/ICcjNTJlNWE4JyA6IHN0YWIgPiAzMCA/ICcjZjdiOTU1JyA6ICcjZmY2YjZiJztcblxuICAgIGlmIChpc1BvcnRyYWl0KSB7XG4gICAgICBjb25zdCByb3cxWSA9IGh1ZFJlY3QueSArIDE4O1xuICAgICAgY29uc3Qgcm93MlkgPSBodWRSZWN0LnkgKyA0NDtcbiAgICAgIHRoaXMuaHVkU2hpZnRUZXh0LnNldFBvc2l0aW9uKGh1ZFJlY3QueCArIGxlZnRTYWZlLCByb3cxWSkuc2V0Rm9udFNpemUoJzEycHgnKS5zZXRUZXh0KGAke3RoaXMuc2ltLnNoaWZ0LmNvZGV9IFx1MjAyMiAke3RpbWVTdHJ9YCk7XG4gICAgICB0aGlzLmh1ZFRpbWVyVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMuaHVkQ3B1VGV4dC5zZXRQb3NpdGlvbihodWRSZWN0LnggKyBsZWZ0U2FmZSwgcm93MlkpLnNldEZvbnRTaXplKCcxMnB4Jykuc2V0VGV4dChgQ1BVICR7TWF0aC5yb3VuZCh0aGlzLnNpbS5jcHVVdGlsaXphdGlvbil9JWApO1xuICAgICAgdGhpcy5odWRSYW1UZXh0XG4gICAgICAgIC5zZXRWaXNpYmxlKHRoaXMuc2ltLnNoaWZ0LmVuYWJsZVJhbSlcbiAgICAgICAgLnNldFBvc2l0aW9uKGh1ZFJlY3QueCArIGxlZnRTYWZlICsgNzIsIHJvdzJZKVxuICAgICAgICAuc2V0Rm9udFNpemUoJzEycHgnKVxuICAgICAgICAuc2V0VGV4dChgUkFNICR7cmFtVXNlZH0vJHtyYW1Ub3RhbH1gKTtcbiAgICAgIHRoaXMuaHVkU3RhYlRleHQuc2V0UG9zaXRpb24ocmlnaHRMaW1pdCwgcm93MVkpLnNldE9yaWdpbigxLCAwLjUpLnNldEZvbnRTaXplKCcxMnB4Jykuc2V0Q29sb3Ioc3RhYkhleCkuc2V0VGV4dChgU1RBQiAke3N0YWJ9JWApO1xuICAgICAgdGhpcy5odWRTY29yZVRleHQuc2V0UG9zaXRpb24ocmlnaHRMaW1pdCwgcm93MlkpLnNldE9yaWdpbigxLCAwLjUpLnNldEZvbnRTaXplKCcxMnB4Jykuc2V0VGV4dChgUFRTICR7TWF0aC5yb3VuZCh0aGlzLnNpbS5zY29yZSl9YCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGN5ID0gaHVkUmVjdC55ICsgaHVkUmVjdC5oIC8gMjtcbiAgICAgIGNvbnN0IGZzID0gaXNDb21wYWN0ID8gJzEycHgnIDogJzE0cHgnO1xuICAgICAgdGhpcy5odWRTaGlmdFRleHQuc2V0UG9zaXRpb24oaHVkUmVjdC54ICsgbGVmdFNhZmUsIGN5KS5zZXRGb250U2l6ZShmcykuc2V0VGV4dCh0aGlzLnNpbS5zaGlmdC5jb2RlKTtcbiAgICAgIHRoaXMuaHVkVGltZXJUZXh0LnNldFZpc2libGUodHJ1ZSkuc2V0UG9zaXRpb24oaHVkUmVjdC54ICsgbGVmdFNhZmUgKyAoaXNDb21wYWN0ID8gNjggOiA4OCksIGN5KS5zZXRGb250U2l6ZShmcykuc2V0VGV4dChgVElNRSAke3RpbWVTdHJ9YCk7XG4gICAgICB0aGlzLmh1ZENwdVRleHQuc2V0UG9zaXRpb24oaHVkUmVjdC54ICsgbGVmdFNhZmUgKyAoaXNDb21wYWN0ID8gMTMyIDogMTY4KSwgY3kpLnNldEZvbnRTaXplKGZzKS5zZXRUZXh0KGBDUFUgJHtNYXRoLnJvdW5kKHRoaXMuc2ltLmNwdVV0aWxpemF0aW9uKX0lYCk7XG4gICAgICB0aGlzLmh1ZFJhbVRleHRcbiAgICAgICAgLnNldFZpc2libGUodGhpcy5zaW0uc2hpZnQuZW5hYmxlUmFtKVxuICAgICAgICAuc2V0UG9zaXRpb24oaHVkUmVjdC54ICsgbGVmdFNhZmUgKyAoaXNDb21wYWN0ID8gMjA4IDogMjY1KSwgY3kpXG4gICAgICAgIC5zZXRGb250U2l6ZShmcylcbiAgICAgICAgLnNldENvbG9yKHJhbVVzZWQgPj0gcmFtVG90YWwgPyAnI2ZmNmI2YicgOiAnI2Y3Yjk1NScpXG4gICAgICAgIC5zZXRUZXh0KGBSQU0gJHtyYW1Vc2VkfS8ke3JhbVRvdGFsfWApO1xuXG4gICAgICAvLyBTdGFiaWxpdHkgYmFyICsgdGV4dFxuICAgICAgY29uc3Qgc3RhYkJhclcgPSBpc0NvbXBhY3QgPyA3NiA6IDExMjtcbiAgICAgIGNvbnN0IHN0YWJYID0gTWF0aC5taW4ocmlnaHRMaW1pdCAtIDE3NSwgaHVkUmVjdC54ICsgaHVkUmVjdC53ICogMC41NSk7XG4gICAgICB0aGlzLmh1ZFN0YWJUZXh0LnNldFBvc2l0aW9uKHN0YWJYLCBjeSkuc2V0T3JpZ2luKDAsIDAuNSkuc2V0Rm9udFNpemUoZnMpLnNldENvbG9yKHN0YWJIZXgpLnNldFRleHQoYFNUQUIgJHtzdGFifSVgKTtcbiAgICAgIGNvbnN0IGJhclggPSBzdGFiWCArIChpc0NvbXBhY3QgPyA3MiA6IDg4KTtcbiAgICAgIGlmIChiYXJYICsgc3RhYkJhclcgPCByaWdodExpbWl0IC0gNzQpIHtcbiAgICAgICAgZC5maWxsU3R5bGUoMHgxYjI3M2IsIDEpO1xuICAgICAgICBkLmZpbGxSb3VuZGVkUmVjdChiYXJYLCBjeSAtIDYsIHN0YWJCYXJXLCAxMiwgNSk7XG4gICAgICAgIGQuZmlsbFN0eWxlKHN0YWJDb2xvciwgMSk7XG4gICAgICAgIGQuZmlsbFJvdW5kZWRSZWN0KGJhclgsIGN5IC0gNiwgTWF0aC5tYXgoMiwgc3RhYkJhclcgKiAoc3RhYiAvIDEwMCkpLCAxMiwgNSk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuaHVkU2NvcmVUZXh0LnNldFBvc2l0aW9uKHJpZ2h0TGltaXQsIGN5KS5zZXRPcmlnaW4oMSwgMC41KS5zZXRGb250U2l6ZShmcykuc2V0VGV4dChgU0NPUkUgJHtNYXRoLnJvdW5kKHRoaXMuc2ltLnNjb3JlKX1gKTtcbiAgICB9XG5cbiAgICAvLyAyLiBDUFUgQ29yZSBQYW5lbFxuICAgIGcuZmlsbFN0eWxlKDB4MTExYjJkLCAwLjkyKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChjcHVSZWN0LngsIGNwdVJlY3QueSwgY3B1UmVjdC53LCBjcHVSZWN0LmgsIDE0KTtcbiAgICBjb25zdCBhY3RpdmVMYW5lT2JqID0gdGhpcy5zaW0ubGFuZXNbdGhpcy5zaW0uYWN0aXZlTGFuZV07XG4gICAgY29uc3QgYWN0aXZlQ29sb3IgPSBhY3RpdmVMYW5lT2JqPy5jb2xvciA/PyAweDU2Y2NmMjtcbiAgICBnLmxpbmVTdHlsZSgyLCBhY3RpdmVDb2xvciwgMC41NSArIHRoaXMuc2ltLmNvbnRleHRTd2l0Y2hGbGFzaCAqIDAuNDUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoY3B1UmVjdC54LCBjcHVSZWN0LnksIGNwdVJlY3QudywgY3B1UmVjdC5oLCAxNCk7XG5cbiAgICAvLyBTdWJ0bGUgZW5lcmd5IGhhbG8gYmVoaW5kIENQVSBDb3JlXG4gICAgZC5maWxsU3R5bGUoYWN0aXZlQ29sb3IsIDAuMTQgKyB0aGlzLnNpbS5jb250ZXh0U3dpdGNoRmxhc2ggKiAwLjE2KTtcbiAgICBkLmZpbGxDaXJjbGUodGhpcy5jcHVTcHJpdGUueCwgdGhpcy5jcHVTcHJpdGUueSwgKGlzUG9ydHJhaXQgPyAzMCA6IDU0KSArIE1hdGguc2luKHRoaXMudmlzdWFsVGltZSAqIDUpICogMyk7XG4gICAgdGhpcy5jcHVTdWJMYWJlbC5zZXRUZXh0KFxuICAgICAgaXNQb3J0cmFpdFxuICAgICAgICA/IGBSdW5uaW5nOiAke2FjdGl2ZUxhbmVPYmo/LnNob3J0TmFtZSA/PyAnJ30gXHUyMDIyICR7TWF0aC5mbG9vcih0aGlzLnNpbS5tc0Nsb2NrKX0gbXNgXG4gICAgICAgIDogYCR7TWF0aC5mbG9vcih0aGlzLnNpbS5tc0Nsb2NrKX0gbXNgXG4gICAgKTtcblxuICAgIC8vIENvbnRleHQtc3dpdGNoIGJlYW0gZnJvbSBDUFUgQ29yZSB0byBBY3RpdmUgUHJvY2VzcyBMYW5lXG4gICAgY29uc3QgdGFyZ2V0TGFuZVJlY3QgPSBsYW5lUmVjdHNbdGhpcy5zaW0uYWN0aXZlTGFuZV07XG4gICAgaWYgKHRhcmdldExhbmVSZWN0KSB7XG4gICAgICBjb25zdCBzdGFydFggPSBpc1BvcnRyYWl0ID8gdGhpcy5jcHVTcHJpdGUueCA6IGNwdVJlY3QueCArIGNwdVJlY3QudyAtIDQ7XG4gICAgICBjb25zdCBzdGFydFkgPSBpc1BvcnRyYWl0ID8gY3B1UmVjdC55ICsgY3B1UmVjdC5oIC0gMiA6IHRoaXMuY3B1U3ByaXRlLnk7XG4gICAgICBjb25zdCBlbmRYID0gaXNQb3J0cmFpdCA/IHRhcmdldExhbmVSZWN0LnggKyAxOCA6IHRhcmdldExhbmVSZWN0LnggKyA0O1xuICAgICAgY29uc3QgZW5kWSA9IHRoaXMuYmVhbUN1cnJlbnRZO1xuXG4gICAgICBkLmxpbmVTdHlsZShpc0NvbXBhY3QgPyA0IDogNiwgYWN0aXZlQ29sb3IsIDAuMjUpO1xuICAgICAgZC5iZWdpblBhdGgoKTtcbiAgICAgIGQubW92ZVRvKHN0YXJ0WCwgc3RhcnRZKTtcbiAgICAgIGQubGluZVRvKChzdGFydFggKyBlbmRYKSAvIDIsIHN0YXJ0WSk7XG4gICAgICBkLmxpbmVUbygoc3RhcnRYICsgZW5kWCkgLyAyLCBlbmRZKTtcbiAgICAgIGQubGluZVRvKGVuZFgsIGVuZFkpO1xuICAgICAgZC5zdHJva2VQYXRoKCk7XG5cbiAgICAgIGQubGluZVN0eWxlKDIuNSwgYWN0aXZlQ29sb3IsIDAuOTUpO1xuICAgICAgZC5iZWdpblBhdGgoKTtcbiAgICAgIGQubW92ZVRvKHN0YXJ0WCwgc3RhcnRZKTtcbiAgICAgIGQubGluZVRvKChzdGFydFggKyBlbmRYKSAvIDIsIHN0YXJ0WSk7XG4gICAgICBkLmxpbmVUbygoc3RhcnRYICsgZW5kWCkgLyAyLCBlbmRZKTtcbiAgICAgIGQubGluZVRvKGVuZFgsIGVuZFkpO1xuICAgICAgZC5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIEFuaW1hdGVkIGRhdGEgcHVsc2UgdHJhdmVsaW5nIGFsb25nIHRoZSBiZWFtXG4gICAgICBjb25zdCBwdWxzZVQgPSAodGhpcy52aXN1YWxUaW1lICogMi44KSAlIDE7XG4gICAgICBsZXQgcHggPSBzdGFydFg7XG4gICAgICBsZXQgcHkgPSBzdGFydFk7XG4gICAgICBjb25zdCBtaWRYID0gKHN0YXJ0WCArIGVuZFgpIC8gMjtcbiAgICAgIGlmIChwdWxzZVQgPCAwLjMzKSB7XG4gICAgICAgIHB4ID0gUGhhc2VyLk1hdGguTGluZWFyKHN0YXJ0WCwgbWlkWCwgcHVsc2VUIC8gMC4zMyk7XG4gICAgICAgIHB5ID0gc3RhcnRZO1xuICAgICAgfSBlbHNlIGlmIChwdWxzZVQgPCAwLjY2KSB7XG4gICAgICAgIHB4ID0gbWlkWDtcbiAgICAgICAgcHkgPSBQaGFzZXIuTWF0aC5MaW5lYXIoc3RhcnRZLCBlbmRZLCAocHVsc2VUIC0gMC4zMykgLyAwLjMzKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHB4ID0gUGhhc2VyLk1hdGguTGluZWFyKG1pZFgsIGVuZFgsIChwdWxzZVQgLSAwLjY2KSAvIDAuMzQpO1xuICAgICAgICBweSA9IGVuZFk7XG4gICAgICB9XG4gICAgICBkLmZpbGxTdHlsZSgweGZmZmZmZiwgMC45NSk7XG4gICAgICBkLmZpbGxDaXJjbGUocHgsIHB5LCA0LjUpO1xuICAgIH1cblxuICAgIC8vIDMuIFByb2Nlc3MgTGFuZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc2ltLmxhbmVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBsYW5lID0gdGhpcy5zaW0ubGFuZXNbaV07XG4gICAgICBjb25zdCByID0gbGFuZVJlY3RzW2ldO1xuICAgICAgaWYgKCFyKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHRwbCA9IFBST0NFU1NfVEVNUExBVEVTW2xhbmUua2luZF07XG4gICAgICBjb25zdCBpc0FjdGl2ZSA9IGkgPT09IHRoaXMuc2ltLmFjdGl2ZUxhbmUgJiYgIWxhbmUuaXNEZWFkbG9ja2VkO1xuICAgICAgY29uc3QgZGFuZ2VyUHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLnZpc3VhbFRpbWUgKiAxMSk7XG5cbiAgICAgIC8vIExhbmUgY2FyZCBiYWNrZ3JvdW5kXG4gICAgICBjb25zdCBiZ0NvbCA9IGxhbmUuaXNEZWFkbG9ja2VkID8gMHgyZDE0MWMgOiBpc0FjdGl2ZSA/IDB4MTgyOTQwIDogMHgxMjFjMmU7XG4gICAgICBnLmZpbGxTdHlsZShiZ0NvbCwgMC45NCk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChyLngsIHIueSwgci53LCByLmgsIDEyKTtcblxuICAgICAgY29uc3QgYm9yZGVyQ29sID0gbGFuZS5pc0RlYWRsb2NrZWRcbiAgICAgICAgPyAweGZmNGQ1YVxuICAgICAgICA6IGxhbmUuaXNTdGFydmVkXG4gICAgICAgICAgPyAweGZmNmI2YlxuICAgICAgICAgIDogaXNBY3RpdmVcbiAgICAgICAgICAgID8gbGFuZS5jb2xvclxuICAgICAgICAgICAgOiAweDJjNDA1YztcbiAgICAgIGNvbnN0IGJvcmRlckFscGhhID0gbGFuZS5pc0RlYWRsb2NrZWQgfHwgbGFuZS5pc1N0YXJ2ZWQgPyAwLjU1ICsgZGFuZ2VyUHVsc2UgKiAwLjQ1IDogaXNBY3RpdmUgPyAxIDogMC43O1xuICAgICAgZy5saW5lU3R5bGUoaXNBY3RpdmUgfHwgbGFuZS5pc0RlYWRsb2NrZWQgPyAyLjUgOiAxLjUsIGJvcmRlckNvbCwgYm9yZGVyQWxwaGEpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChyLngsIHIueSwgci53LCByLmgsIDEyKTtcblxuICAgICAgLy8gTGVmdCBzb2NrZXQgZG90XG4gICAgICBkLmZpbGxTdHlsZShpc0FjdGl2ZSA/IGxhbmUuY29sb3IgOiAweDMwNDU2MSwgMSk7XG4gICAgICBkLmZpbGxDaXJjbGUoci54ICsgMiwgci55ICsgci5oIC8gMiwgaXNBY3RpdmUgPyA2IDogNCk7XG5cbiAgICAgIC8vIEljb24gJiBrZXkgYmFkZ2VcbiAgICAgIGNvbnN0IGljb25TaXplID0gTWF0aC5taW4oci5oICogMC42NiwgaXNDb21wYWN0ID8gMzggOiA1NCk7XG4gICAgICBjb25zdCBpY29uWCA9IHIueCArIDE0ICsgaWNvblNpemUgLyAyO1xuICAgICAgY29uc3QgaWNvblkgPSByLnkgKyByLmggLyAyO1xuICAgICAgdGhpcy5sYW5lSWNvbnNbaV0uc2V0UG9zaXRpb24oaWNvblgsIGljb25ZKS5zZXRTY2FsZShpY29uU2l6ZSAvIDI1Nik7XG5cbiAgICAgIC8vIEtleSBiYWRnZSBbMV0uLls0XVxuICAgICAgZC5maWxsU3R5bGUoaXNBY3RpdmUgPyBsYW5lLmNvbG9yIDogMHg4ZWE4YzYsIDEpO1xuICAgICAgZC5maWxsUm91bmRlZFJlY3Qoci54ICsgMTAsIHIueSArIDcsIDE4LCAxNiwgNCk7XG4gICAgICB0aGlzLmxhbmVLZXlUZXh0c1tpXS5zZXRQb3NpdGlvbihyLnggKyAxOSwgci55ICsgMTUpO1xuXG4gICAgICBjb25zdCBpbmZvWCA9IGljb25YICsgaWNvblNpemUgLyAyICsgKGlzQ29tcGFjdCA/IDggOiAxMik7XG4gICAgICBjb25zdCBpbmZvVyA9IE1hdGgubWluKGlzQ29tcGFjdCA/IDEzMiA6IDE4NSwgci53ICogMC4zNCk7XG5cbiAgICAgIGNvbnN0IHVsdHJhU2hvcnRMYW5lID0gci5oIDwgNjQ7XG4gICAgICB0aGlzLmxhbmVOYW1lVGV4dHNbaV1cbiAgICAgICAgLnNldFBvc2l0aW9uKGluZm9YLCB1bHRyYVNob3J0TGFuZSA/IHIueSArIHIuaCAqIDAuMyA6IHIueSArIHIuaCAqIDAuMjgpXG4gICAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTNweCcgOiAnMTZweCcpXG4gICAgICAgIC5zZXRDb2xvcihpc0FjdGl2ZSA/ICcjZmZmZmZmJyA6ICcjZDJlMmY1JylcbiAgICAgICAgLnNldFRleHQoaXNDb21wYWN0ID8gbGFuZS5zaG9ydE5hbWUgOiBsYW5lLm5hbWUpO1xuXG4gICAgICBjb25zdCBzdGF0dXNTdHIgPSBsYW5lLmlzRGVhZGxvY2tlZFxuICAgICAgICA/IGBMT0NLRUQ6ICR7bGFuZS5oZWxkUmVzb3VyY2V9YFxuICAgICAgICA6IGxhbmUuYnVmZmVyIDw9IDFcbiAgICAgICAgICA/IHRwbC5zdGFydmVkU3RhdHVzXG4gICAgICAgICAgOiBsYW5lLmJ1ZmZlciA8IDM1XG4gICAgICAgICAgICA/IHRwbC53YXJuU3RhdHVzXG4gICAgICAgICAgICA6IGlzQWN0aXZlXG4gICAgICAgICAgICAgID8gYFJVTk5JTkcgXHUyMDIyICR7dHBsLm9rU3RhdHVzfWBcbiAgICAgICAgICAgICAgOiAnV2FpdGluZyBmb3IgQ1BVIHNsaWNlJztcbiAgICAgIGNvbnN0IHN0YXR1c0NvbG9yID0gbGFuZS5pc0RlYWRsb2NrZWQgfHwgbGFuZS5idWZmZXIgPD0gMSA/ICcjZmY3YjgyJyA6IGxhbmUuYnVmZmVyIDwgMzUgPyAnI2Y3Yjk1NScgOiBpc0FjdGl2ZSA/IGxhbmUuaGV4IDogJyM4YWEyYmYnO1xuICAgICAgdGhpcy5sYW5lU3RhdHVzVGV4dHNbaV1cbiAgICAgICAgLnNldFZpc2libGUoIXVsdHJhU2hvcnRMYW5lKVxuICAgICAgICAuc2V0UG9zaXRpb24oaW5mb1gsIHIueSArIHIuaCAqIDAuNTQpXG4gICAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTAuNXB4JyA6ICcxMnB4JylcbiAgICAgICAgLnNldENvbG9yKHN0YXR1c0NvbG9yKVxuICAgICAgICAuc2V0VGV4dChzdGF0dXNTdHIpO1xuXG4gICAgICAvLyBQcmlvcml0eSBidXR0b24gKGJvdHRvbS1sZWZ0IHVuZGVyIHN0YXR1cylcbiAgICAgIGNvbnN0IHBCdG5XID0gaXNDb21wYWN0ID8gNTggOiA2ODtcbiAgICAgIGNvbnN0IHBCdG5IID0gaXNDb21wYWN0ID8gMTkgOiAyMjtcbiAgICAgIGNvbnN0IHBCdG5SZWN0OiBSZWN0ID0ge1xuICAgICAgICB4OiBpbmZvWCxcbiAgICAgICAgeTogci55ICsgci5oIC0gcEJ0bkggLSA2LFxuICAgICAgICB3OiBwQnRuVyxcbiAgICAgICAgaDogcEJ0bkgsXG4gICAgICB9O1xuICAgICAgdGhpcy5sYW5lUHJpb3JpdHlSZWN0c1tpXSA9IHBCdG5SZWN0O1xuICAgICAgY29uc3QgcENvbCA9IGxhbmUucHJpb3JpdHkgPT09ICdISUdIJyA/IDB4NTJlNWE4IDogbGFuZS5wcmlvcml0eSA9PT0gJ01FRCcgPyAweDU2Y2NmMiA6IDB4NmY4NWEzO1xuICAgICAgZy5maWxsU3R5bGUocENvbCwgbGFuZS5wcmlvcml0eSA9PT0gJ0hJR0gnID8gMC4yNSA6IDAuMTQpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QocEJ0blJlY3QueCwgcEJ0blJlY3QueSwgcEJ0blJlY3QudywgcEJ0blJlY3QuaCwgNik7XG4gICAgICBnLmxpbmVTdHlsZSgxLCBwQ29sLCAwLjcpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChwQnRuUmVjdC54LCBwQnRuUmVjdC55LCBwQnRuUmVjdC53LCBwQnRuUmVjdC5oLCA2KTtcbiAgICAgIHRoaXMubGFuZVByaW9yaXR5VGV4dHNbaV1cbiAgICAgICAgLnNldFBvc2l0aW9uKHBCdG5SZWN0LnggKyBwQnRuUmVjdC53IC8gMiwgcEJ0blJlY3QueSArIHBCdG5SZWN0LmggLyAyKVxuICAgICAgICAuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzEwcHgnIDogJzExcHgnKVxuICAgICAgICAuc2V0Q29sb3IobGFuZS5wcmlvcml0eSA9PT0gJ0hJR0gnID8gJyM1MmU1YTgnIDogJyNkNGU1ZjcnKVxuICAgICAgICAuc2V0VGV4dChgXHUyNUIyICR7bGFuZS5wcmlvcml0eX1gKTtcblxuICAgICAgLy8gUmlnaHQgc2VjdGlvbjogU2Nyb2xsaW5nIFRpbWVsaW5lICsgQnVmZmVyIEJhciArIFByb2dyZXNzIEJhclxuICAgICAgY29uc3QgcmlnaHRYID0gaW5mb1ggKyBpbmZvVyArIChpc0NvbXBhY3QgPyA2IDogMTIpO1xuICAgICAgY29uc3QgcmlnaHRXID0gTWF0aC5tYXgoODAsIHIueCArIHIudyAtIHJpZ2h0WCAtIDEyKTtcblxuICAgICAgLy8gM2EuIFNjcm9sbGluZyAyRCBUaW1lLVNsaWNlIFRpbWVsaW5lIHN0cmlwXG4gICAgICBjb25zdCB0bFkgPSByLnkgKyAoaXNDb21wYWN0ID8gOCA6IDExKTtcbiAgICAgIGNvbnN0IHRsSCA9IE1hdGgubWF4KDE0LCByLmggKiAwLjI4KTtcbiAgICAgIGQuZmlsbFN0eWxlKDB4MGIxMjIwLCAwLjkpO1xuICAgICAgZC5maWxsUm91bmRlZFJlY3QocmlnaHRYLCB0bFksIHJpZ2h0VywgdGxILCA1KTtcblxuICAgICAgY29uc3Qgc2xvdHMgPSBsYW5lLnRpbWVsaW5lLmxlbmd0aDtcbiAgICAgIGNvbnN0IGNlbGxHYXAgPSAyO1xuICAgICAgY29uc3QgY2VsbFcgPSBNYXRoLm1heCgyLCAocmlnaHRXIC0gNiAtIGNlbGxHYXAgKiAoc2xvdHMgLSAxKSkgLyBzbG90cyk7XG4gICAgICBmb3IgKGxldCBzID0gMDsgcyA8IHNsb3RzOyBzKyspIHtcbiAgICAgICAgY29uc3QgdmFsID0gbGFuZS50aW1lbGluZVtzXTtcbiAgICAgICAgY29uc3QgY3ggPSByaWdodFggKyAzICsgcyAqIChjZWxsVyArIGNlbGxHYXApO1xuICAgICAgICBpZiAodmFsID09PSAxKSB7XG4gICAgICAgICAgZC5maWxsU3R5bGUobGFuZS5jb2xvciwgMC45Mik7XG4gICAgICAgIH0gZWxzZSBpZiAodmFsID09PSAyKSB7XG4gICAgICAgICAgZC5maWxsU3R5bGUoMHhmZjRkNWEsIDAuODUpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGQuZmlsbFN0eWxlKDB4MWYyZDQ0LCAwLjcpO1xuICAgICAgICB9XG4gICAgICAgIGQuZmlsbFJvdW5kZWRSZWN0KGN4LCB0bFkgKyAzLCBjZWxsVywgdGxIIC0gNiwgMik7XG4gICAgICB9XG5cbiAgICAgIC8vIDNiLiBQYXRpZW5jZSAvIEJ1ZmZlciBCYXJcbiAgICAgIGNvbnN0IGJ1ZlkgPSB0bFkgKyB0bEggKyAoaXNDb21wYWN0ID8gNyA6IDEwKTtcbiAgICAgIGNvbnN0IGJhckggPSBpc0NvbXBhY3QgPyAxMCA6IDEyO1xuICAgICAgY29uc3QgYnVmQ29sID0gbGFuZS5idWZmZXIgPiA1MCA/IDB4NTJlNWE4IDogbGFuZS5idWZmZXIgPiAyNSA/IDB4ZjdiOTU1IDogMHhmZjVhNjY7XG4gICAgICBkLmZpbGxTdHlsZSgweDBjMTQyMywgMSk7XG4gICAgICBkLmZpbGxSb3VuZGVkUmVjdChyaWdodFgsIGJ1ZlksIHJpZ2h0VywgYmFySCwgNSk7XG4gICAgICBkLmZpbGxTdHlsZShidWZDb2wsIDEpO1xuICAgICAgZC5maWxsUm91bmRlZFJlY3QocmlnaHRYLCBidWZZLCBNYXRoLm1heCgyLCByaWdodFcgKiAobGFuZS5idWZmZXIgLyAxMDApKSwgYmFySCwgNSk7XG5cbiAgICAgIC8vIDNjLiBQcm9ncmVzcyBCYXJcbiAgICAgIGNvbnN0IHByb2dZID0gYnVmWSArIGJhckggKyAoaXNDb21wYWN0ID8gNiA6IDgpO1xuICAgICAgY29uc3QgcHJvZ0ggPSBpc0NvbXBhY3QgPyA3IDogODtcbiAgICAgIGQuZmlsbFN0eWxlKDB4MGMxNDIzLCAxKTtcbiAgICAgIGQuZmlsbFJvdW5kZWRSZWN0KHJpZ2h0WCwgcHJvZ1ksIHJpZ2h0VywgcHJvZ0gsIDQpO1xuICAgICAgZC5maWxsU3R5bGUobGFuZS5jb2xvciwgMC44NSk7XG4gICAgICBkLmZpbGxSb3VuZGVkUmVjdChyaWdodFgsIHByb2dZLCBNYXRoLm1heCgyLCByaWdodFcgKiAobGFuZS5wcm9ncmVzcyAvIDEwMCkpLCBwcm9nSCwgNCk7XG5cbiAgICAgIC8vIE1ldGEgcmVhZG91dCBvbiByaWdodCBlZGdlXG4gICAgICB0aGlzLmxhbmVNZXRhVGV4dHNbaV1cbiAgICAgICAgLnNldFBvc2l0aW9uKHIueCArIHIudyAtIDEyLCByLnkgKyByLmggLSAoaXNDb21wYWN0ID8gMTAgOiAxMikpXG4gICAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTBweCcgOiAnMTEuNXB4JylcbiAgICAgICAgLnNldFRleHQoYEJVRkZFUiAke01hdGgucm91bmQobGFuZS5idWZmZXIpfSUgIFx1MjAyMiAgRE9ORSAke2xhbmUudGFza3NDb21wbGV0ZWR9YCk7XG4gICAgfVxuXG4gICAgLy8gNC4gVmlydHVhbCBNZW1vcnkgUkFNIFNoZWxmICsgRGlzayBTdG9yYWdlIENyYXRlXG4gICAgaWYgKHRoaXMuc2ltLnNoaWZ0LmVuYWJsZVJhbSAmJiByYW1BcmVhKSB7XG4gICAgICBjb25zdCByYW1GdWxsID0gdGhpcy5zaW0uZ2V0UmFtVXNlZCgpID49IHRoaXMuc2ltLnJhbVNsb3RzLmxlbmd0aDtcbiAgICAgIGNvbnN0IG92ZXJmbG93QWxwaGEgPSB0aGlzLnNpbS5yYW1PdmVyZmxvd0ZsYXNoO1xuICAgICAgZy5maWxsU3R5bGUocmFtRnVsbCA/IDB4MjYxNTIyIDogMHgxMDFhMmMsIDAuOTQpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QocmFtQXJlYS54LCByYW1BcmVhLnksIHJhbUFyZWEudywgcmFtQXJlYS5oLCAxNCk7XG4gICAgICBnLmxpbmVTdHlsZShyYW1GdWxsID8gMi41IDogMS41LCByYW1GdWxsIHx8IG92ZXJmbG93QWxwaGEgPiAwLjEgPyAweGZmNmI2YiA6IDB4M2I2Mzg4LCAwLjg1KTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QocmFtQXJlYS54LCByYW1BcmVhLnksIHJhbUFyZWEudywgcmFtQXJlYS5oLCAxNCk7XG5cbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy52aXN1YWxUaW1lICogNi41KTtcbiAgICAgIGxldCBpZGxlQ291bnQgPSAwO1xuXG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHJhbVNsb3RSZWN0cy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBzciA9IHJhbVNsb3RSZWN0c1tpXTtcbiAgICAgICAgY29uc3QgcGFnZSA9IHRoaXMuc2ltLnJhbVNsb3RzW2ldO1xuICAgICAgICBpZiAoIXBhZ2UpIHtcbiAgICAgICAgICBnLmZpbGxTdHlsZSgweDBjMTQyMiwgMC44NSk7XG4gICAgICAgICAgZy5maWxsUm91bmRlZFJlY3Qoc3IueCwgc3IueSwgc3Iudywgc3IuaCwgOCk7XG4gICAgICAgICAgZy5saW5lU3R5bGUoMSwgMHgyYTNlNWMsIDAuNjUpO1xuICAgICAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3Qoc3IueCwgc3IueSwgc3Iudywgc3IuaCwgOCk7XG4gICAgICAgICAgdGhpcy5yYW1TbG90VGV4dHNbaV0uc2V0UG9zaXRpb24oc3IueCArIHNyLncgLyAyLCBzci55ICsgc3IuaCAvIDIpLnNldENvbG9yKCcjNTU2YjhhJykuc2V0VGV4dCgnRlJFRScpO1xuICAgICAgICB9IGVsc2UgaWYgKHBhZ2Uuc3RhdGUgPT09ICdpZGxlJykge1xuICAgICAgICAgIGlkbGVDb3VudCsrO1xuICAgICAgICAgIGcuZmlsbFN0eWxlKDB4MWIzYzQ2LCAwLjk1KTtcbiAgICAgICAgICBnLmZpbGxSb3VuZGVkUmVjdChzci54LCBzci55LCBzci53LCBzci5oLCA4KTtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgyLCAweDUyZTVhOCwgMC42ICsgcHVsc2UgKiAwLjQpO1xuICAgICAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3Qoc3IueCwgc3IueSwgc3Iudywgc3IuaCwgOCk7XG4gICAgICAgICAgLy8gQ29sb3JlZCB0b3AgdGFnIGJhclxuICAgICAgICAgIGQuZmlsbFN0eWxlKHBhZ2Uub3duZXJDb2xvciwgMC45KTtcbiAgICAgICAgICBkLmZpbGxSb3VuZGVkUmVjdChzci54ICsgNCwgc3IueSArIDQsIHNyLncgLSA4LCA1LCAyKTtcbiAgICAgICAgICB0aGlzLnJhbVNsb3RUZXh0c1tpXVxuICAgICAgICAgICAgLnNldFBvc2l0aW9uKHNyLnggKyBzci53IC8gMiwgc3IueSArIHNyLmggLyAyICsgMilcbiAgICAgICAgICAgIC5zZXRDb2xvcignIzdiZjdjNicpXG4gICAgICAgICAgICAuc2V0VGV4dChgJHtwYWdlLm93bmVyTGFiZWx9XFxuSURMRWApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGcuZmlsbFN0eWxlKDB4MWEyODQwLCAwLjk1KTtcbiAgICAgICAgICBnLmZpbGxSb3VuZGVkUmVjdChzci54LCBzci55LCBzci53LCBzci5oLCA4KTtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgxLjUsIHBhZ2Uub3duZXJDb2xvciwgMC44NSk7XG4gICAgICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChzci54LCBzci55LCBzci53LCBzci5oLCA4KTtcbiAgICAgICAgICBkLmZpbGxTdHlsZShwYWdlLm93bmVyQ29sb3IsIDEpO1xuICAgICAgICAgIGQuZmlsbFJvdW5kZWRSZWN0KHNyLnggKyA0LCBzci55ICsgNCwgc3IudyAtIDgsIDUsIDIpO1xuICAgICAgICAgIHRoaXMucmFtU2xvdFRleHRzW2ldXG4gICAgICAgICAgICAuc2V0UG9zaXRpb24oc3IueCArIHNyLncgLyAyLCBzci55ICsgc3IuaCAvIDIgKyAyKVxuICAgICAgICAgICAgLnNldENvbG9yKCcjZTRmMGZmJylcbiAgICAgICAgICAgIC5zZXRUZXh0KGAke3BhZ2Uub3duZXJMYWJlbH1cXG5BQ1RgKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBTd2FwIElkbGUgcXVpY2sgYnV0dG9uXG4gICAgICBjb25zdCBjYW5Td2FwID0gaWRsZUNvdW50ID4gMDtcbiAgICAgIGcuZmlsbFN0eWxlKGNhblN3YXAgPyAweDUyZTVhOCA6IDB4MjYzNTRkLCBjYW5Td2FwID8gMC45MiA6IDAuNyk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChzd2FwQnRuUmVjdC54LCBzd2FwQnRuUmVjdC55LCBzd2FwQnRuUmVjdC53LCBzd2FwQnRuUmVjdC5oLCA5KTtcbiAgICAgIGcubGluZVN0eWxlKDEuNSwgY2FuU3dhcCA/IDB4YjVmZmUxIDogMHg0NTVkODAsIDAuOSk7XG4gICAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHN3YXBCdG5SZWN0LngsIHN3YXBCdG5SZWN0LnksIHN3YXBCdG5SZWN0LncsIHN3YXBCdG5SZWN0LmgsIDkpO1xuICAgICAgdGhpcy5zd2FwQnRuVGV4dFxuICAgICAgICAuc2V0Q29sb3IoY2FuU3dhcCA/ICcjMDcxNDFlJyA6ICcjN2Y5NWIzJylcbiAgICAgICAgLnNldFRleHQoY2FuU3dhcCA/IGBTV0FQICgke2lkbGVDb3VudH0pYCA6ICdTV0FQIElETEUnKTtcblxuICAgICAgdGhpcy5jcmF0ZUNvdW50VGV4dC5zZXRUZXh0KGBESVNLOiAke3RoaXMuc2ltLmRpc2tTd2FwcGVkQ291bnR9YCk7XG4gICAgfVxuXG4gICAgLy8gNS4gRmxhc2hpbmcgUmVkIEdyaW5kaW5nIEludGVybG9ja2luZyBEZWFkbG9jayBHZWFyc1xuICAgIGNvbnN0IGRsID0gdGhpcy5zaW0uZGVhZGxvY2s7XG4gICAgaWYgKGRsICYmIGxhbmVSZWN0c1tkbC5sYW5lQV0gJiYgbGFuZVJlY3RzW2RsLmxhbmVCXSkge1xuICAgICAgY29uc3QgckEgPSBsYW5lUmVjdHNbZGwubGFuZUFdO1xuICAgICAgY29uc3QgckIgPSBsYW5lUmVjdHNbZGwubGFuZUJdO1xuICAgICAgY29uc3Qgc2hha2VYID0gTWF0aC5zaW4odGhpcy52aXN1YWxUaW1lICogNTQpICogMy4yO1xuICAgICAgY29uc3Qgc2hha2VZID0gTWF0aC5jb3ModGhpcy52aXN1YWxUaW1lICogNDcpICogMi42O1xuICAgICAgY29uc3QgZmxhc2ggPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMudmlzdWFsVGltZSAqIDE0KTtcbiAgICAgIGNvbnN0IGdlYXJTaXplID0gaXNDb21wYWN0ID8gMzQgOiA0NDtcblxuICAgICAgY29uc3QgYXggPSByQS54ICsgckEudyAqIDAuNTY7XG4gICAgICBjb25zdCBheSA9IHJBLnkgKyByQS5oIC8gMjtcbiAgICAgIGNvbnN0IGJ4ID0gckIueCArIHJCLncgKiAwLjU2O1xuICAgICAgY29uc3QgYnkgPSByQi55ICsgckIuaCAvIDI7XG5cbiAgICAgIC8vIEludGVybG9ja2luZyBnZWFyIHBhaXIgb24gTGFuZSBBXG4gICAgICB0aGlzLmRlYWRsb2NrR2VhcnNbMF1cbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSlcbiAgICAgICAgLnNldFBvc2l0aW9uKGF4IC0gZ2VhclNpemUgKiAwLjM2ICsgc2hha2VYLCBheSArIHNoYWtlWSlcbiAgICAgICAgLnNldFNjYWxlKGdlYXJTaXplIC8gMjU2KVxuICAgICAgICAuc2V0Um90YXRpb24odGhpcy52aXN1YWxUaW1lICogMy44ICsgTWF0aC5zaW4odGhpcy52aXN1YWxUaW1lICogMjgpICogMC4yNSlcbiAgICAgICAgLnNldEFscGhhKDAuNzUgKyBmbGFzaCAqIDAuMjUpO1xuICAgICAgdGhpcy5kZWFkbG9ja0dlYXJzWzFdXG4gICAgICAgIC5zZXRWaXNpYmxlKHRydWUpXG4gICAgICAgIC5zZXRQb3NpdGlvbihheCArIGdlYXJTaXplICogMC4zNiAtIHNoYWtlWCwgYXkgLSBzaGFrZVkpXG4gICAgICAgIC5zZXRTY2FsZSgoZ2VhclNpemUgKiAwLjg0KSAvIDI1NilcbiAgICAgICAgLnNldFJvdGF0aW9uKC10aGlzLnZpc3VhbFRpbWUgKiAzLjggLSBNYXRoLnNpbih0aGlzLnZpc3VhbFRpbWUgKiAyOCkgKiAwLjI1KVxuICAgICAgICAuc2V0QWxwaGEoMC43NSArIGZsYXNoICogMC4yNSk7XG5cbiAgICAgIC8vIEludGVybG9ja2luZyBnZWFyIHBhaXIgb24gTGFuZSBCXG4gICAgICB0aGlzLmRlYWRsb2NrR2VhcnNbMl1cbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSlcbiAgICAgICAgLnNldFBvc2l0aW9uKGJ4IC0gZ2VhclNpemUgKiAwLjM2IC0gc2hha2VYLCBieSArIHNoYWtlWSlcbiAgICAgICAgLnNldFNjYWxlKGdlYXJTaXplIC8gMjU2KVxuICAgICAgICAuc2V0Um90YXRpb24oLXRoaXMudmlzdWFsVGltZSAqIDMuOCArIE1hdGguc2luKHRoaXMudmlzdWFsVGltZSAqIDI4KSAqIDAuMjUpXG4gICAgICAgIC5zZXRBbHBoYSgwLjc1ICsgZmxhc2ggKiAwLjI1KTtcbiAgICAgIHRoaXMuZGVhZGxvY2tHZWFyc1szXVxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgICAuc2V0UG9zaXRpb24oYnggKyBnZWFyU2l6ZSAqIDAuMzYgKyBzaGFrZVgsIGJ5IC0gc2hha2VZKVxuICAgICAgICAuc2V0U2NhbGUoKGdlYXJTaXplICogMC44NCkgLyAyNTYpXG4gICAgICAgIC5zZXRSb3RhdGlvbih0aGlzLnZpc3VhbFRpbWUgKiAzLjggLSBNYXRoLnNpbih0aGlzLnZpc3VhbFRpbWUgKiAyOCkgKiAwLjI1KVxuICAgICAgICAuc2V0QWxwaGEoMC43NSArIGZsYXNoICogMC4yNSk7XG5cbiAgICAgIC8vIENpcmN1bGFyIHdhaXQgcmVkIGxpbmsgYmV0d2VlbiBib3RoIGRlYWRsb2NrZWQgbGFuZXNcbiAgICAgIGZ4LmxpbmVTdHlsZSgzLjUsIDB4ZmYzYjRlLCAwLjU1ICsgZmxhc2ggKiAwLjQ1KTtcbiAgICAgIGZ4LmJlZ2luUGF0aCgpO1xuICAgICAgZngubW92ZVRvKGF4LCBheSk7XG4gICAgICBmeC5saW5lVG8oYXggKyA0NCwgKGF5ICsgYnkpIC8gMik7XG4gICAgICBmeC5saW5lVG8oYngsIGJ5KTtcbiAgICAgIGZ4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gQnJlYWsgTG9jayBidXR0b24gY2VudGVyZWQgYmV0d2VlbiB0aGUgdHdvIGxhbmVzXG4gICAgICBjb25zdCBidG5XID0gaXNDb21wYWN0ID8gMTQyIDogMTY4O1xuICAgICAgY29uc3QgYnRuSCA9IDQ0O1xuICAgICAgY29uc3QgbWlkWCA9IE1hdGgubWluKHRoaXMubGF5b3V0LncgLSBidG5XIC8gMiAtIDE0LCBheCArIDUyKTtcbiAgICAgIGNvbnN0IG1pZFkgPSAoYXkgKyBieSkgLyAyO1xuICAgICAgdGhpcy5kZWFkbG9ja0J0blJlY3QgPSB7IHg6IG1pZFggLSBidG5XIC8gMiwgeTogbWlkWSAtIGJ0bkggLyAyLCB3OiBidG5XLCBoOiBidG5IIH07XG5cbiAgICAgIGZ4LmZpbGxTdHlsZSgweGQ5MjYzOCwgMC45Nik7XG4gICAgICBmeC5maWxsUm91bmRlZFJlY3QodGhpcy5kZWFkbG9ja0J0blJlY3QueCwgdGhpcy5kZWFkbG9ja0J0blJlY3QueSwgYnRuVywgYnRuSCwgMTApO1xuICAgICAgZngubGluZVN0eWxlKDIuNSwgMHhmZmMyYzcsIDAuNjUgKyBmbGFzaCAqIDAuMzUpO1xuICAgICAgZnguc3Ryb2tlUm91bmRlZFJlY3QodGhpcy5kZWFkbG9ja0J0blJlY3QueCwgdGhpcy5kZWFkbG9ja0J0blJlY3QueSwgYnRuVywgYnRuSCwgMTApO1xuXG4gICAgICB0aGlzLmRlYWRsb2NrQmFkZ2VUZXh0XG4gICAgICAgIC5zZXRWaXNpYmxlKHRydWUpXG4gICAgICAgIC5zZXRQb3NpdGlvbihtaWRYLCBtaWRZKVxuICAgICAgICAuc2V0VGV4dChgQlJFQUsgTE9DSyEgKCR7TWF0aC5jZWlsKGRsLnRpbWVyKX1zKWApO1xuICAgIH0gZWxzZSB7XG4gICAgICBmb3IgKGNvbnN0IGdlYXIgb2YgdGhpcy5kZWFkbG9ja0dlYXJzKSBnZWFyLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgdGhpcy5kZWFkbG9ja0JhZGdlVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMuZGVhZGxvY2tCdG5SZWN0ID0geyB4OiAwLCB5OiAwLCB3OiAwLCBoOiAwIH07XG4gICAgfVxuXG4gICAgLy8gNi4gU3BhcmsgcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBzcCBvZiB0aGlzLnNwYXJrcykge1xuICAgICAgY29uc3QgYWxwaGEgPSAxIC0gc3AubGlmZSAvIHNwLm1heExpZmU7XG4gICAgICBmeC5maWxsU3R5bGUoc3AuY29sb3IsIGFscGhhKTtcbiAgICAgIGZ4LmZpbGxDaXJjbGUoc3AueCwgc3AueSwgc3Auc2l6ZSAqIGFscGhhKTtcbiAgICB9XG5cbiAgICAvLyA3LiBJbi13b3JsZCBGcmllbmRseSBFZHVjYXRpb25hbCBUb29sdGlwIEJ1YmJsZSByaWdodCBhYm92ZSBhY3RpdmUgbGFuZSAvIHRhcmdldFxuICAgIHRoaXMucmVuZGVyVG9vbHRpcEJ1YmJsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUb29sdGlwQnViYmxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHRpcCA9IHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3BsYXlpbmcnID8gdGhpcy5zaW0uYWN0aXZlVG9vbHRpcCA6IG51bGw7XG4gICAgdGhpcy50b29sdGlwR2Z4LmNsZWFyKCk7XG5cbiAgICBpZiAoIXRpcCkge1xuICAgICAgdGhpcy50b29sdGlwVGl0bGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB0aGlzLnRvb2x0aXBCb2R5LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgdGhpcy50b29sdGlwQWN0aW9uVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMudG9vbHRpcEJ0blRleHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB0aGlzLnRvb2x0aXBCdG5SZWN0ID0geyB4OiAwLCB5OiAwLCB3OiAwLCBoOiAwIH07XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgeyB3LCBoLCBodWRSZWN0LCBjcHVSZWN0LCBsYW5lUmVjdHMsIHJhbUFyZWEsIGlzQ29tcGFjdCB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3QgYnViYmxlVyA9IE1hdGgubWluKGlzQ29tcGFjdCA/IDMxMCA6IDM5MCwgdyAtIDI0KTtcblxuICAgIHRoaXMudG9vbHRpcFRpdGxlLnNldFZpc2libGUodHJ1ZSkuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzEzLjVweCcgOiAnMTVweCcpLnNldFRleHQoXG4gICAgICB0aXAuc3RlcEluZGV4ID8gYCR7dGlwLnRpdGxlfSAoJHt0aXAuc3RlcEluZGV4fS8ke3RpcC50b3RhbFN0ZXBzfSlgIDogdGlwLnRpdGxlXG4gICAgKTtcbiAgICB0aGlzLnRvb2x0aXBCb2R5XG4gICAgICAuc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxMnB4JyA6ICcxM3B4JylcbiAgICAgIC5zZXRXb3JkV3JhcFdpZHRoKGJ1YmJsZVcgLSAyOClcbiAgICAgIC5zZXRUZXh0KHRpcC5ib2R5KTtcbiAgICB0aGlzLnRvb2x0aXBBY3Rpb25UZXh0XG4gICAgICAuc2V0VmlzaWJsZShCb29sZWFuKHRpcC5hY3Rpb25IaW50KSlcbiAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTEuNXB4JyA6ICcxMnB4JylcbiAgICAgIC5zZXRUZXh0KHRpcC5hY3Rpb25IaW50ID8/ICcnKTtcblxuICAgIGNvbnN0IGJvZHlIID0gdGhpcy50b29sdGlwQm9keS5oZWlnaHQ7XG4gICAgY29uc3QgYnViYmxlSCA9IDE0ICsgMjIgKyBib2R5SCArIDEwICsgMzYgKyAxMDtcblxuICAgIC8vIERldGVybWluZSBhbmNob3IgcG9pbnQgKGRpcmVjdGx5IGFib3ZlIHRoZSBhY3RpdmUgbGFuZSAvIHBhbmVsKVxuICAgIGxldCB0YXJnZXRYID0gdyAvIDI7XG4gICAgbGV0IHRhcmdldFkgPSBodWRSZWN0LnkgKyBodWRSZWN0LmggKyA5MDtcbiAgICBpZiAodGlwLnRhcmdldCA9PT0gJ2NwdScpIHtcbiAgICAgIGlmICh0aGlzLmxheW91dC5pc1BvcnRyYWl0KSB7XG4gICAgICAgIHRhcmdldFggPSBjcHVSZWN0LnggKyBjcHVSZWN0LncgKiAwLjU7XG4gICAgICAgIHRhcmdldFkgPSBjcHVSZWN0LnkgKyBjcHVSZWN0LmggKyA0O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGFyZ2V0WCA9IGNwdVJlY3QueCArIGNwdVJlY3QudyArIGJ1YmJsZVcgKiAwLjUgKyAxODtcbiAgICAgICAgdGFyZ2V0WSA9IGNwdVJlY3QueSArIGNwdVJlY3QuaCAqIDAuNTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRpcC50YXJnZXQgPT09ICdsYW5lMCcgJiYgbGFuZVJlY3RzWzBdKSB7XG4gICAgICB0YXJnZXRYID0gbGFuZVJlY3RzWzBdLnggKyBsYW5lUmVjdHNbMF0udyAqIDAuNTI7XG4gICAgICB0YXJnZXRZID0gbGFuZVJlY3RzWzBdLnk7XG4gICAgfSBlbHNlIGlmICh0aXAudGFyZ2V0ID09PSAnbGFuZTEnICYmIGxhbmVSZWN0c1sxXSkge1xuICAgICAgdGFyZ2V0WCA9IGxhbmVSZWN0c1sxXS54ICsgbGFuZVJlY3RzWzFdLncgKiAwLjUyO1xuICAgICAgdGFyZ2V0WSA9IGxhbmVSZWN0c1sxXS55O1xuICAgIH0gZWxzZSBpZiAodGlwLnRhcmdldCA9PT0gJ3JhbScgJiYgcmFtQXJlYSkge1xuICAgICAgdGFyZ2V0WCA9IHJhbUFyZWEueCArIHJhbUFyZWEudyAqIDAuNDtcbiAgICAgIHRhcmdldFkgPSByYW1BcmVhLnk7XG4gICAgfSBlbHNlIGlmICh0aXAudGFyZ2V0ID09PSAnZGVhZGxvY2snICYmIHRoaXMuc2ltLmRlYWRsb2NrKSB7XG4gICAgICBjb25zdCByQSA9IGxhbmVSZWN0c1t0aGlzLnNpbS5kZWFkbG9jay5sYW5lQV0gPz8gbGFuZVJlY3RzWzBdO1xuICAgICAgdGFyZ2V0WCA9IE1hdGgubWF4KGJ1YmJsZVcgKiAwLjUgKyAxNiwgKHRoaXMuZGVhZGxvY2tCdG5SZWN0LnggfHwgdyAqIDAuNSkgLSBidWJibGVXICogMC41IC0gMTYpO1xuICAgICAgdGFyZ2V0WSA9IHJBID8gckEueSArIHJBLmggKyA4IDogaCAqIDAuNDU7XG4gICAgfVxuXG4gICAgLy8gUGxhY2UgYnViYmxlIHJpZ2h0IGFib3ZlIHRhcmdldCwgY2xhbXBpbmcgaW5zaWRlIHNhZmUgdmlld3BvcnQgYm91bmRzXG4gICAgbGV0IGJ4ID0gUGhhc2VyLk1hdGguQ2xhbXAodGFyZ2V0WCAtIGJ1YmJsZVcgLyAyLCAxMiwgdyAtIGJ1YmJsZVcgLSAxMik7XG4gICAgbGV0IGJ5ID0gdGFyZ2V0WSAtIGJ1YmJsZUggLSAxNDtcbiAgICBsZXQgcG9pbnRlckRvd24gPSB0cnVlO1xuXG4gICAgaWYgKGJ5IDwgaHVkUmVjdC55ICsgaHVkUmVjdC5oICsgNikge1xuICAgICAgLy8gSWYgbm90IGVub3VnaCByb29tIGFib3ZlLCBwbGFjZSBqdXN0IGJlbG93IHRoZSB0YXJnZXQncyB0b3AgZWRnZSBzYWZlbHlcbiAgICAgIGJ5ID0gTWF0aC5taW4oaCAtIGJ1YmJsZUggLSAxMiwgTWF0aC5tYXgoaHVkUmVjdC55ICsgaHVkUmVjdC5oICsgOCwgdGFyZ2V0WSArIDE0KSk7XG4gICAgICBwb2ludGVyRG93biA9IGZhbHNlO1xuICAgIH1cblxuICAgIC8vIERyYXcgYnViYmxlXG4gICAgdGhpcy50b29sdGlwR2Z4LmZpbGxTdHlsZSgweDBiMTYyOCwgMC45Nyk7XG4gICAgdGhpcy50b29sdGlwR2Z4LmZpbGxSb3VuZGVkUmVjdChieCwgYnksIGJ1YmJsZVcsIGJ1YmJsZUgsIDEyKTtcbiAgICB0aGlzLnRvb2x0aXBHZngubGluZVN0eWxlKDIsIDB4NTZjY2YyLCAwLjk1KTtcbiAgICB0aGlzLnRvb2x0aXBHZnguc3Ryb2tlUm91bmRlZFJlY3QoYngsIGJ5LCBidWJibGVXLCBidWJibGVILCAxMik7XG5cbiAgICAvLyBTcGVlY2ggcG9pbnRlciB0cmlhbmdsZVxuICAgIGNvbnN0IHRpcFB4ID0gUGhhc2VyLk1hdGguQ2xhbXAodGFyZ2V0WCwgYnggKyAyNCwgYnggKyBidWJibGVXIC0gMjQpO1xuICAgIGlmIChwb2ludGVyRG93bikge1xuICAgICAgdGhpcy50b29sdGlwR2Z4LmZpbGxTdHlsZSgweDBiMTYyOCwgMSk7XG4gICAgICB0aGlzLnRvb2x0aXBHZnguZmlsbFRyaWFuZ2xlKHRpcFB4IC0gMTAsIGJ5ICsgYnViYmxlSCAtIDEsIHRpcFB4ICsgMTAsIGJ5ICsgYnViYmxlSCAtIDEsIHRpcFB4LCBieSArIGJ1YmJsZUggKyAxMSk7XG4gICAgICB0aGlzLnRvb2x0aXBHZngubGluZVN0eWxlKDIsIDB4NTZjY2YyLCAwLjk1KTtcbiAgICAgIHRoaXMudG9vbHRpcEdmeC5saW5lQmV0d2Vlbih0aXBQeCAtIDEwLCBieSArIGJ1YmJsZUgsIHRpcFB4LCBieSArIGJ1YmJsZUggKyAxMSk7XG4gICAgICB0aGlzLnRvb2x0aXBHZngubGluZUJldHdlZW4odGlwUHggKyAxMCwgYnkgKyBidWJibGVILCB0aXBQeCwgYnkgKyBidWJibGVIICsgMTEpO1xuICAgIH1cblxuICAgIHRoaXMudG9vbHRpcFRpdGxlLnNldFBvc2l0aW9uKGJ4ICsgMTQsIGJ5ICsgMTIpO1xuICAgIHRoaXMudG9vbHRpcEJvZHkuc2V0UG9zaXRpb24oYnggKyAxNCwgYnkgKyAzNSk7XG5cbiAgICBjb25zdCBmb290ZXJZID0gYnkgKyBidWJibGVIIC0gMjQ7XG4gICAgY29uc3QgYnRuVyA9IDg2O1xuICAgIGNvbnN0IGJ0bkggPSAzMDtcbiAgICB0aGlzLnRvb2x0aXBCdG5SZWN0ID0geyB4OiBieCArIGJ1YmJsZVcgLSBidG5XIC0gMTIsIHk6IGZvb3RlclkgLSBidG5IIC8gMiwgdzogYnRuVywgaDogYnRuSCB9O1xuXG4gICAgdGhpcy50b29sdGlwQWN0aW9uVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKGJ4ICsgMTQsIGZvb3RlclkpXG4gICAgICAuc2V0V29yZFdyYXBXaWR0aChidWJibGVXIC0gYnRuVyAtIDM0KTtcblxuICAgIHRoaXMudG9vbHRpcEdmeC5maWxsU3R5bGUoMHg1MmU1YTgsIDEpO1xuICAgIHRoaXMudG9vbHRpcEdmeC5maWxsUm91bmRlZFJlY3QodGhpcy50b29sdGlwQnRuUmVjdC54LCB0aGlzLnRvb2x0aXBCdG5SZWN0LnksIGJ0blcsIGJ0bkgsIDgpO1xuICAgIHRoaXMudG9vbHRpcEJ0blRleHRcbiAgICAgIC5zZXRWaXNpYmxlKHRydWUpXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy50b29sdGlwQnRuUmVjdC54ICsgYnRuVyAvIDIsIHRoaXMudG9vbHRpcEJ0blJlY3QueSArIGJ0bkggLyAyKVxuICAgICAgLnNldFRleHQodGlwLnN0ZXBJbmRleCAmJiB0aXAuc3RlcEluZGV4IDwgKHRpcC50b3RhbFN0ZXBzID8/IDMpID8gJ05leHQgXHUyMTkyJyA6ICdHb3QgaXQhJyk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U2hpZnRCeUlkKGlkOiBudW1iZXIpIHtcbiAgICByZXR1cm4gU0hJRlRTLmZpbmQoKHMpID0+IHMuaWQgPT09IGlkKSA/PyBTSElGVFNbMF07XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBDT05DRVBUX1RJUFMsXG4gIFBST0NFU1NfVEVNUExBVEVTLFxuICBSRVNPVVJDRV9QQUlSUyxcbiAgU0hJRlRTLFxufSBmcm9tICcuLi9jb25maWcvc2hpZnRzJztcbmltcG9ydCB7XG4gIENvbmNlcHRJZCxcbiAgQ29uY2VwdFRvb2x0aXAsXG4gIERlYWRsb2NrU3RhdGUsXG4gIE1lbW9yeVBhZ2UsXG4gIFByaW9yaXR5TGV2ZWwsXG4gIFByb2Nlc3NMYW5lU3RhdGUsXG4gIFNoaWZ0Q29uZmlnLFxuICBTaW1FdmVudCxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5jb25zdCBUSU1FTElORV9TTE9UUyA9IDI4O1xuY29uc3QgU0xJQ0VfU0FNUExFX0lOVEVSVkFMID0gMC4xNDsgLy8gc2Vjb25kcyBwZXIgdGltZWxpbmUgYmxvY2tcblxuZXhwb3J0IGNsYXNzIFNjaGVkdWxlclNpbSB7XG4gIHB1YmxpYyBzaGlmdDogU2hpZnRDb25maWcgPSBTSElGVFNbMF07XG4gIHB1YmxpYyBsYW5lczogUHJvY2Vzc0xhbmVTdGF0ZVtdID0gW107XG4gIHB1YmxpYyBhY3RpdmVMYW5lID0gMDtcbiAgcHVibGljIHN0YWJpbGl0eSA9IDEwMDtcbiAgcHVibGljIHNjb3JlID0gMDtcbiAgcHVibGljIGVsYXBzZWQgPSAwO1xuICBwdWJsaWMgdGltZVJlbWFpbmluZyA9IDU1O1xuICBwdWJsaWMgdG90YWxTd2l0Y2hlcyA9IDA7XG4gIHB1YmxpYyB0b3RhbFN3YXBzID0gMDtcbiAgcHVibGljIGRlYWRsb2Nrc0Jyb2tlbiA9IDA7XG4gIHB1YmxpYyB0b3RhbFRhc2tzQ29tcGxldGVkID0gMDtcbiAgcHVibGljIG1zQ2xvY2sgPSAwO1xuICBwdWJsaWMgY3B1VXRpbGl6YXRpb24gPSAxMDA7XG4gIHB1YmxpYyBjb250ZXh0U3dpdGNoRmxhc2ggPSAwO1xuXG4gIHB1YmxpYyByYW1TbG90czogQXJyYXk8TWVtb3J5UGFnZSB8IG51bGw+ID0gW107XG4gIHB1YmxpYyBkaXNrU3dhcHBlZENvdW50ID0gMDtcbiAgcHVibGljIHJhbU92ZXJmbG93Rmxhc2ggPSAwO1xuXG4gIHB1YmxpYyBkZWFkbG9jazogRGVhZGxvY2tTdGF0ZSB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgYWN0aXZlVG9vbHRpcDogQ29uY2VwdFRvb2x0aXAgfCBudWxsID0gbnVsbDtcblxuICBwdWJsaWMgaXNGaW5pc2hlZCA9IGZhbHNlO1xuICBwdWJsaWMgb3V0Y29tZTogJ25vbmUnIHwgJ3ZpY3RvcnknIHwgJ3BhbmljJyA9ICdub25lJztcbiAgcHVibGljIHBhbmljUmVhc29uID0gJyc7XG5cbiAgLy8gSW50ZXJuYWwgdGltZXJzXG4gIHByaXZhdGUgc2xpY2VTYW1wbGVBY2MgPSAwO1xuICBwcml2YXRlIG5leHRQYWdlSWQgPSAxO1xuICBwcml2YXRlIHJhbUFsbG9jQWNjID0gMDtcbiAgcHJpdmF0ZSBkZWFkbG9ja0FjYyA9IDA7XG4gIHByaXZhdGUgc3RhcnZlU291bmRBY2MgPSAwO1xuICBwcml2YXRlIHNlZW5Db25jZXB0cyA9IG5ldyBTZXQ8Q29uY2VwdElkPigpO1xuICBwcml2YXRlIHRvdXJTdGFnZSA9IDA7IC8vIDAgPSBvZmYsIDEuLjMgPSBTaGlmdCAxIGd1aWRlZCB0b3VyIHN0ZXBzXG4gIHByaXZhdGUgYXR0cmFjdFN3aXRjaEFjYyA9IDA7XG4gIHByaXZhdGUgYXR0cmFjdFN3YXBBY2MgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuc3RhcnRTaGlmdCgxLCBmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRTaGlmdChzaGlmdElkOiBudW1iZXIsIHJlc2V0Q29uY2VwdHMgPSBmYWxzZSk6IFNpbUV2ZW50W10ge1xuICAgIGNvbnN0IGZvdW5kID0gU0hJRlRTLmZpbmQoKHMpID0+IHMuaWQgPT09IHNoaWZ0SWQpID8/IFNISUZUU1swXTtcbiAgICB0aGlzLnNoaWZ0ID0gZm91bmQ7XG4gICAgaWYgKHJlc2V0Q29uY2VwdHMpIHtcbiAgICAgIHRoaXMuc2VlbkNvbmNlcHRzLmNsZWFyKCk7XG4gICAgfVxuXG4gICAgdGhpcy5sYW5lcyA9IGZvdW5kLmxhbmVzLm1hcCgoa2luZCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB0cGwgPSBQUk9DRVNTX1RFTVBMQVRFU1traW5kXTtcbiAgICAgIGNvbnN0IHByaW9yaXR5OiBQcmlvcml0eUxldmVsID0gaWR4ID09PSAwID8gJ0hJR0gnIDogaWR4ID09PSAxID8gJ01FRCcgOiAnTE9XJztcbiAgICAgIHJldHVybiB7XG4gICAgICAgIGlkOiBpZHgsXG4gICAgICAgIGtpbmQsXG4gICAgICAgIG5hbWU6IHRwbC5uYW1lLFxuICAgICAgICBzaG9ydE5hbWU6IHRwbC5zaG9ydE5hbWUsXG4gICAgICAgIGljb25GcmFtZTogdHBsLmljb25GcmFtZSxcbiAgICAgICAgY29sb3I6IHRwbC5jb2xvcixcbiAgICAgICAgaGV4OiB0cGwuaGV4LFxuICAgICAgICBidWZmZXI6IDg0IC0gaWR4ICogNixcbiAgICAgICAgcHJvZ3Jlc3M6IDEyICsgaWR4ICogOCxcbiAgICAgICAgcHJpb3JpdHksXG4gICAgICAgIHRhc2tzQ29tcGxldGVkOiAwLFxuICAgICAgICBpc1N0YXJ2ZWQ6IGZhbHNlLFxuICAgICAgICBpc0RlYWRsb2NrZWQ6IGZhbHNlLFxuICAgICAgICBoZWxkUmVzb3VyY2U6IG51bGwsXG4gICAgICAgIHdhbnRlZFJlc291cmNlOiBudWxsLFxuICAgICAgICB0aW1lbGluZTogbmV3IEFycmF5KFRJTUVMSU5FX1NMT1RTKS5maWxsKDApLFxuICAgICAgICByYW1BbGxvY1RpbWVyOiAwLFxuICAgICAgICBsYXN0QWN0aXZlQWdlOiAwLFxuICAgICAgfTtcbiAgICB9KTtcblxuICAgIHRoaXMuYWN0aXZlTGFuZSA9IDA7XG4gICAgdGhpcy5zdGFiaWxpdHkgPSAxMDA7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBmb3VuZC5kdXJhdGlvblNlYztcbiAgICB0aGlzLnRvdGFsU3dpdGNoZXMgPSAwO1xuICAgIHRoaXMudG90YWxTd2FwcyA9IDA7XG4gICAgdGhpcy5kZWFkbG9ja3NCcm9rZW4gPSAwO1xuICAgIHRoaXMudG90YWxUYXNrc0NvbXBsZXRlZCA9IDA7XG4gICAgdGhpcy5tc0Nsb2NrID0gMDtcbiAgICB0aGlzLmNwdVV0aWxpemF0aW9uID0gOTY7XG4gICAgdGhpcy5jb250ZXh0U3dpdGNoRmxhc2ggPSAwO1xuXG4gICAgdGhpcy5yYW1TbG90cyA9IG5ldyBBcnJheShmb3VuZC5yYW1TbG90Q291bnQpLmZpbGwobnVsbCk7XG4gICAgdGhpcy5kaXNrU3dhcHBlZENvdW50ID0gMDtcbiAgICB0aGlzLnJhbU92ZXJmbG93Rmxhc2ggPSAwO1xuICAgIHRoaXMuZGVhZGxvY2sgPSBudWxsO1xuICAgIHRoaXMuYWN0aXZlVG9vbHRpcCA9IG51bGw7XG4gICAgdGhpcy5pc0ZpbmlzaGVkID0gZmFsc2U7XG4gICAgdGhpcy5vdXRjb21lID0gJ25vbmUnO1xuICAgIHRoaXMucGFuaWNSZWFzb24gPSAnJztcblxuICAgIHRoaXMuc2xpY2VTYW1wbGVBY2MgPSAwO1xuICAgIHRoaXMucmFtQWxsb2NBY2MgPSAwO1xuICAgIHRoaXMuZGVhZGxvY2tBY2MgPSBmb3VuZC5lbmFibGVEZWFkbG9ja3MgPyBmb3VuZC5kZWFkbG9ja0ludGVydmFsICogMC40NSA6IDA7XG4gICAgdGhpcy5zdGFydmVTb3VuZEFjYyA9IDA7XG5cbiAgICBjb25zdCBldmVudHM6IFNpbUV2ZW50W10gPSBbXTtcblxuICAgIC8vIFByZS1wb3B1bGF0ZSBhIGZldyBSQU0gYmxvY2tzIGlmIFJBTSBpcyBlbmFibGVkXG4gICAgaWYgKGZvdW5kLmVuYWJsZVJhbSkge1xuICAgICAgdGhpcy5hbGxvY2F0ZVJhbVBhZ2UoMCwgJ2FjdGl2ZScpO1xuICAgICAgdGhpcy5hbGxvY2F0ZVJhbVBhZ2UoMSwgJ2lkbGUnKTtcbiAgICAgIHRoaXMuYWxsb2NhdGVSYW1QYWdlKDIsICdhY3RpdmUnKTtcbiAgICAgIGlmICh0aGlzLmxhbmVzLmxlbmd0aCA+IDMpIHtcbiAgICAgICAgdGhpcy5hbGxvY2F0ZVJhbVBhZ2UoMywgJ2lkbGUnKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTdGFydCBndWlkZWQgdG91ciBvbiBTaGlmdCAxLCBvciBzaG93IG5ldy1jb25jZXB0IHRpcCBmb3IgU2hpZnQgMi8zXG4gICAgaWYgKGZvdW5kLmhhc0d1aWRlZFRvdXIpIHtcbiAgICAgIHRoaXMudG91clN0YWdlID0gMTtcbiAgICAgIHRoaXMuYWN0aXZlVG9vbHRpcCA9IHtcbiAgICAgICAgaWQ6ICd0b3VyJyxcbiAgICAgICAgdGl0bGU6ICdXZWxjb21lIHRvIEtlcm5lbCBDbG9ja3dvcmshJyxcbiAgICAgICAgYm9keTogJ1lvdSBhcmUgdGhlIE9TIEtlcm5lbCEgWW91ciBzaW5nbGUgQ1BVIENvcmUgbXVzdCBzaGFyZSBtaWxsaXNlY29uZHMgYWNyb3NzIE11c2ljLCBWaWRlbyBDYWxsLCBhbmQgRmlsZSBEb3dubG9hZCBzbyBub25lIG9mIHRoZW0gZnJlZXplLicsXG4gICAgICAgIHRhcmdldDogJ2NwdScsXG4gICAgICAgIGFjdGlvbkhpbnQ6ICdUYXAgXCJOZXh0XCIgdG8gdHJ5IHlvdXIgZmlyc3QgQ29udGV4dCBTd2l0Y2guJyxcbiAgICAgICAgc3RlcEluZGV4OiAxLFxuICAgICAgICB0b3RhbFN0ZXBzOiAzLFxuICAgICAgfTtcbiAgICAgIGV2ZW50cy5wdXNoKHsgdHlwZTogJ3Rvb2x0aXAnLCB0b29sdGlwOiB0aGlzLmFjdGl2ZVRvb2x0aXAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudG91clN0YWdlID0gMDtcbiAgICAgIGlmIChmb3VuZC5lbmFibGVSYW0gJiYgIWZvdW5kLmVuYWJsZURlYWRsb2NrcyAmJiAhdGhpcy5zZWVuQ29uY2VwdHMuaGFzKCd2aXJ0dWFsX21lbW9yeScpKSB7XG4gICAgICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZCgndmlydHVhbF9tZW1vcnknKTtcbiAgICAgICAgY29uc3QgdGlwID0gQ09OQ0VQVF9USVBTLnZpcnR1YWxfbWVtb3J5O1xuICAgICAgICB0aGlzLmFjdGl2ZVRvb2x0aXAgPSB7IGlkOiAndmlydHVhbF9tZW1vcnknLCAuLi50aXAgfTtcbiAgICAgICAgZXZlbnRzLnB1c2goeyB0eXBlOiAndG9vbHRpcCcsIHRvb2x0aXA6IHRoaXMuYWN0aXZlVG9vbHRpcCB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gZXZlbnRzO1xuICB9XG5cbiAgcHVibGljIGdldFJhbVVzZWQoKTogbnVtYmVyIHtcbiAgICBsZXQgY291bnQgPSAwO1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnJhbVNsb3RzKSB7XG4gICAgICBpZiAocyAhPT0gbnVsbCkgY291bnQrKztcbiAgICB9XG4gICAgcmV0dXJuIGNvdW50O1xuICB9XG5cbiAgcHVibGljIGdldElkbGVSYW1TbG90cygpOiBNZW1vcnlQYWdlW10ge1xuICAgIGNvbnN0IG91dDogTWVtb3J5UGFnZVtdID0gW107XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMucmFtU2xvdHMpIHtcbiAgICAgIGlmIChzICYmIHMuc3RhdGUgPT09ICdpZGxlJykgb3V0LnB1c2gocyk7XG4gICAgfVxuICAgIHJldHVybiBvdXQ7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0TGFuZShsYW5lSWQ6IG51bWJlcik6IFNpbUV2ZW50W10ge1xuICAgIGlmICh0aGlzLmlzRmluaXNoZWQpIHJldHVybiBbXTtcbiAgICBpZiAobGFuZUlkIDwgMCB8fCBsYW5lSWQgPj0gdGhpcy5sYW5lcy5sZW5ndGgpIHJldHVybiBbXTtcbiAgICBjb25zdCBldmVudHM6IFNpbUV2ZW50W10gPSBbXTtcblxuICAgIGlmICh0aGlzLmFjdGl2ZUxhbmUgIT09IGxhbmVJZCkge1xuICAgICAgdGhpcy5hY3RpdmVMYW5lID0gbGFuZUlkO1xuICAgICAgdGhpcy50b3RhbFN3aXRjaGVzKys7XG4gICAgICB0aGlzLmNvbnRleHRTd2l0Y2hGbGFzaCA9IDE7XG4gICAgICB0aGlzLnNjb3JlICs9IDU7XG4gICAgICBldmVudHMucHVzaCh7IHR5cGU6ICdjb250ZXh0X3N3aXRjaCcsIGxhbmVJZCB9KTtcblxuICAgICAgLy8gQWR2YW5jZSBndWlkZWQgdG91ciBzdGVwIDIgaWYgd2FpdGluZyBmb3IgYSBzd2l0Y2ggdG8gbGFuZSAxXG4gICAgICBpZiAodGhpcy50b3VyU3RhZ2UgPT09IDIpIHtcbiAgICAgICAgdGhpcy50b3VyU3RhZ2UgPSAzO1xuICAgICAgICB0aGlzLmFjdGl2ZVRvb2x0aXAgPSB7XG4gICAgICAgICAgaWQ6ICd0b3VyJyxcbiAgICAgICAgICB0aXRsZTogJ0F3ZXNvbWUgQ29udGV4dCBTd2l0Y2ghJyxcbiAgICAgICAgICBib2R5OiAnU2VlIGhvdyB0aGUgZ2xvd2luZyB0aW1lbGluZSB0cmFja3MgZWFjaCBhcHBcdTIwMTlzIG1pbGxpc2Vjb25kIHR1cm5zPyBLZWVwIGV2ZXJ5IHBhdGllbmNlIGJhciBvdXQgb2YgdGhlIHJlZFx1MjAxNHRhcCBcdTI1QjIgb24gYSBsYW5lIHRvIGJvb3N0IGl0cyBwcmlvcml0eSEnLFxuICAgICAgICAgIHRhcmdldDogJ2xhbmUwJyxcbiAgICAgICAgICBhY3Rpb25IaW50OiAnVGFwIFwiR290IGl0IVwiIHRvIHJ1biB0aGUgZGVzayEnLFxuICAgICAgICAgIHN0ZXBJbmRleDogMyxcbiAgICAgICAgICB0b3RhbFN0ZXBzOiAzLFxuICAgICAgICB9O1xuICAgICAgICBldmVudHMucHVzaCh7IHR5cGU6ICd0b29sdGlwJywgdG9vbHRpcDogdGhpcy5hY3RpdmVUb29sdGlwIH0pO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gZXZlbnRzO1xuICB9XG5cbiAgcHVibGljIGN5Y2xlTGFuZShkZWx0YTogbnVtYmVyKTogU2ltRXZlbnRbXSB7XG4gICAgaWYgKHRoaXMubGFuZXMubGVuZ3RoID09PSAwKSByZXR1cm4gW107XG4gICAgY29uc3QgbmV4dCA9ICh0aGlzLmFjdGl2ZUxhbmUgKyBkZWx0YSArIHRoaXMubGFuZXMubGVuZ3RoKSAlIHRoaXMubGFuZXMubGVuZ3RoO1xuICAgIHJldHVybiB0aGlzLnNlbGVjdExhbmUobmV4dCk7XG4gIH1cblxuICBwdWJsaWMgYm9vc3RQcmlvcml0eShsYW5lSWQ6IG51bWJlcik6IFNpbUV2ZW50W10ge1xuICAgIGlmICh0aGlzLmlzRmluaXNoZWQgfHwgbGFuZUlkIDwgMCB8fCBsYW5lSWQgPj0gdGhpcy5sYW5lcy5sZW5ndGgpIHJldHVybiBbXTtcbiAgICAvLyBTZXQgdGFyZ2V0IGxhbmUgdG8gSElHSCwgZGVtb3RlIGFueSBwcmV2aW91cyBISUdIIHRvIE1FRFxuICAgIGZvciAoY29uc3QgbGFuZSBvZiB0aGlzLmxhbmVzKSB7XG4gICAgICBpZiAobGFuZS5pZCA9PT0gbGFuZUlkKSB7XG4gICAgICAgIGxhbmUucHJpb3JpdHkgPSAnSElHSCc7XG4gICAgICB9IGVsc2UgaWYgKGxhbmUucHJpb3JpdHkgPT09ICdISUdIJykge1xuICAgICAgICBsYW5lLnByaW9yaXR5ID0gJ01FRCc7XG4gICAgICB9XG4gICAgfVxuICAgIGNvbnN0IGV2ZW50cyA9IHRoaXMuc2VsZWN0TGFuZShsYW5lSWQpO1xuICAgIGlmICghdGhpcy5zZWVuQ29uY2VwdHMuaGFzKCdwcmlvcml0eScpICYmIHRoaXMudG91clN0YWdlID09PSAwICYmICF0aGlzLmFjdGl2ZVRvb2x0aXApIHtcbiAgICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZCgncHJpb3JpdHknKTtcbiAgICAgIHRoaXMuYWN0aXZlVG9vbHRpcCA9IHsgaWQ6ICdwcmlvcml0eScsIC4uLkNPTkNFUFRfVElQUy5wcmlvcml0eSB9O1xuICAgICAgZXZlbnRzLnB1c2goeyB0eXBlOiAndG9vbHRpcCcsIHRvb2x0aXA6IHRoaXMuYWN0aXZlVG9vbHRpcCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIGV2ZW50cztcbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzVG9vbHRpcCgpOiBTaW1FdmVudFtdIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlVG9vbHRpcCkgcmV0dXJuIFtdO1xuICAgIGNvbnN0IGV2ZW50czogU2ltRXZlbnRbXSA9IFtdO1xuICAgIGlmICh0aGlzLnRvdXJTdGFnZSA9PT0gMSkge1xuICAgICAgdGhpcy50b3VyU3RhZ2UgPSAyO1xuICAgICAgdGhpcy5hY3RpdmVUb29sdGlwID0ge1xuICAgICAgICBpZDogJ3RvdXInLFxuICAgICAgICB0aXRsZTogJ1RyeSBhIENvbnRleHQgU3dpdGNoIScsXG4gICAgICAgIGJvZHk6ICdUYXAgdGhlIFZpZGVvIENhbGwgbGFuZSAob3IgcHJlc3Mga2V5IDIpIHRvIG1vdmUgdGhlIENQVSBDb3JlIGJlYW0uIFdhdGNoIGl0cyBwYXRpZW5jZSBtZXRlciByZWZpbGwgYW5kIGl0cyB0aW1lbGluZSBsaWdodCB1cCEnLFxuICAgICAgICB0YXJnZXQ6ICdsYW5lMScsXG4gICAgICAgIGFjdGlvbkhpbnQ6ICdUYXAgTGFuZSAyIChWaWRlbyBDYWxsKSBvciBwcmVzcyAyJyxcbiAgICAgICAgc3RlcEluZGV4OiAyLFxuICAgICAgICB0b3RhbFN0ZXBzOiAzLFxuICAgICAgfTtcbiAgICAgIGV2ZW50cy5wdXNoKHsgdHlwZTogJ3Rvb2x0aXAnLCB0b29sdGlwOiB0aGlzLmFjdGl2ZVRvb2x0aXAgfSk7XG4gICAgICByZXR1cm4gZXZlbnRzO1xuICAgIH1cbiAgICBpZiAodGhpcy50b3VyU3RhZ2UgPT09IDIpIHtcbiAgICAgIC8vIEFsbG93IHNraXBwaW5nIGRpcmVjdGx5IHRvIHN0ZXAgMyBpZiB1c2VyIGNsaWNrcyBOZXh0XG4gICAgICB0aGlzLnRvdXJTdGFnZSA9IDM7XG4gICAgICB0aGlzLmFjdGl2ZVRvb2x0aXAgPSB7XG4gICAgICAgIGlkOiAndG91cicsXG4gICAgICAgIHRpdGxlOiAnV2F0Y2ggdGhlIFBhdGllbmNlIEJhcnMhJyxcbiAgICAgICAgYm9keTogJ011c2ljIHNraXBzIGZhc3Rlc3Qgd2hlbiBpZ25vcmVkLCB3aGlsZSBEb3dubG9hZHMgYXJlIHBhdGllbnQuIEtlZXAgZXZlcnkgYmFyIGdyZWVuIHVudGlsIHRoZSBzaGlmdCB0aW1lciBmaW5pc2hlcyEnLFxuICAgICAgICB0YXJnZXQ6ICdsYW5lMCcsXG4gICAgICAgIGFjdGlvbkhpbnQ6ICdUYXAgXCJHb3QgaXQhXCIgdG8gc3RhcnQhJyxcbiAgICAgICAgc3RlcEluZGV4OiAzLFxuICAgICAgICB0b3RhbFN0ZXBzOiAzLFxuICAgICAgfTtcbiAgICAgIGV2ZW50cy5wdXNoKHsgdHlwZTogJ3Rvb2x0aXAnLCB0b29sdGlwOiB0aGlzLmFjdGl2ZVRvb2x0aXAgfSk7XG4gICAgICByZXR1cm4gZXZlbnRzO1xuICAgIH1cbiAgICB0aGlzLnRvdXJTdGFnZSA9IDA7XG4gICAgdGhpcy5hY3RpdmVUb29sdGlwID0gbnVsbDtcbiAgICByZXR1cm4gZXZlbnRzO1xuICB9XG5cbiAgcHVibGljIHN3YXBSYW1TbG90KHNsb3RJbmRleDogbnVtYmVyKTogU2ltRXZlbnRbXSB7XG4gICAgaWYgKHRoaXMuaXNGaW5pc2hlZCB8fCAhdGhpcy5zaGlmdC5lbmFibGVSYW0pIHJldHVybiBbXTtcbiAgICBpZiAoc2xvdEluZGV4IDwgMCB8fCBzbG90SW5kZXggPj0gdGhpcy5yYW1TbG90cy5sZW5ndGgpIHJldHVybiBbXTtcbiAgICBjb25zdCBwYWdlID0gdGhpcy5yYW1TbG90c1tzbG90SW5kZXhdO1xuICAgIGlmICghcGFnZSB8fCBwYWdlLnN0YXRlICE9PSAnaWRsZScpIHJldHVybiBbXTtcblxuICAgIHRoaXMucmFtU2xvdHNbc2xvdEluZGV4XSA9IG51bGw7XG4gICAgdGhpcy5kaXNrU3dhcHBlZENvdW50Kys7XG4gICAgdGhpcy50b3RhbFN3YXBzKys7XG4gICAgdGhpcy5zY29yZSArPSAzNTtcbiAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGFiaWxpdHkgKyAyLjUpO1xuXG4gICAgLy8gRGlzbWlzcyB2aXJ0dWFsIG1lbW9yeSB0aXAgb25jZSB0aGUgcGxheWVyIHBlcmZvcm1zIHRoZWlyIGZpcnN0IHN3YXBcbiAgICBpZiAodGhpcy5hY3RpdmVUb29sdGlwPy5pZCA9PT0gJ3ZpcnR1YWxfbWVtb3J5Jykge1xuICAgICAgdGhpcy5hY3RpdmVUb29sdGlwID0gbnVsbDtcbiAgICB9XG5cbiAgICByZXR1cm4gW1xuICAgICAge1xuICAgICAgICB0eXBlOiAncGFnZV9zd2FwcGVkJyxcbiAgICAgICAgc2xvdEluZGV4LFxuICAgICAgICBsYW5lSWQ6IHBhZ2Uub3duZXJMYW5lSWQsXG4gICAgICAgIGNvbG9yOiBwYWdlLm93bmVyQ29sb3IsXG4gICAgICAgIGxhYmVsOiBwYWdlLm93bmVyTGFiZWwsXG4gICAgICB9LFxuICAgIF07XG4gIH1cblxuICBwdWJsaWMgc3dhcEFueUlkbGVQYWdlKCk6IFNpbUV2ZW50W10ge1xuICAgIGNvbnN0IGlkbGUgPSB0aGlzLmdldElkbGVSYW1TbG90cygpO1xuICAgIGlmIChpZGxlLmxlbmd0aCA9PT0gMCkgcmV0dXJuIFtdO1xuICAgIC8vIFBpY2sgb2xkZXN0IGlkbGUgcGFnZVxuICAgIGlkbGUuc29ydCgoYSwgYikgPT4gYi5pZGxlQWdlIC0gYS5pZGxlQWdlKTtcbiAgICByZXR1cm4gdGhpcy5zd2FwUmFtU2xvdChpZGxlWzBdLnNsb3RJbmRleCk7XG4gIH1cblxuICBwdWJsaWMgYnJlYWtEZWFkbG9jaygpOiBTaW1FdmVudFtdIHtcbiAgICBpZiAodGhpcy5pc0ZpbmlzaGVkIHx8ICF0aGlzLmRlYWRsb2NrKSByZXR1cm4gW107XG4gICAgY29uc3QgZGwgPSB0aGlzLmRlYWRsb2NrO1xuICAgIGNvbnN0IGxhbmVBID0gdGhpcy5sYW5lc1tkbC5sYW5lQV07XG4gICAgY29uc3QgbGFuZUIgPSB0aGlzLmxhbmVzW2RsLmxhbmVCXTtcbiAgICBpZiAobGFuZUEpIHtcbiAgICAgIGxhbmVBLmlzRGVhZGxvY2tlZCA9IGZhbHNlO1xuICAgICAgbGFuZUEuaGVsZFJlc291cmNlID0gbnVsbDtcbiAgICAgIGxhbmVBLndhbnRlZFJlc291cmNlID0gbnVsbDtcbiAgICAgIGxhbmVBLmJ1ZmZlciA9IE1hdGgubWluKDEwMCwgbGFuZUEuYnVmZmVyICsgMTIpO1xuICAgIH1cbiAgICBpZiAobGFuZUIpIHtcbiAgICAgIGxhbmVCLmlzRGVhZGxvY2tlZCA9IGZhbHNlO1xuICAgICAgbGFuZUIuaGVsZFJlc291cmNlID0gbnVsbDtcbiAgICAgIGxhbmVCLndhbnRlZFJlc291cmNlID0gbnVsbDtcbiAgICAgIGxhbmVCLmJ1ZmZlciA9IE1hdGgubWluKDEwMCwgbGFuZUIuYnVmZmVyICsgMTIpO1xuICAgIH1cbiAgICB0aGlzLmRlYWRsb2NrID0gbnVsbDtcbiAgICB0aGlzLmRlYWRsb2Nrc0Jyb2tlbisrO1xuICAgIHRoaXMuc2NvcmUgKz0gODU7XG4gICAgdGhpcy5zdGFiaWxpdHkgPSBNYXRoLm1pbigxMDAsIHRoaXMuc3RhYmlsaXR5ICsgNik7XG5cbiAgICBpZiAodGhpcy5hY3RpdmVUb29sdGlwPy5pZCA9PT0gJ2RlYWRsb2NrJykge1xuICAgICAgdGhpcy5hY3RpdmVUb29sdGlwID0gbnVsbDtcbiAgICB9XG5cbiAgICByZXR1cm4gW3sgdHlwZTogJ2RlYWRsb2NrX2Jyb2tlbicsIGxhbmVJZDogZGwubGFuZUEgfV07XG4gIH1cblxuICBwcml2YXRlIGFsbG9jYXRlUmFtUGFnZShsYW5lSWQ6IG51bWJlciwgaW5pdGlhbFN0YXRlOiAnYWN0aXZlJyB8ICdpZGxlJyA9ICdhY3RpdmUnKTogYm9vbGVhbiB7XG4gICAgY29uc3QgZnJlZUlkeCA9IHRoaXMucmFtU2xvdHMuZmluZEluZGV4KChzKSA9PiBzID09PSBudWxsKTtcbiAgICBpZiAoZnJlZUlkeCA9PT0gLTEpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBsYW5lID0gdGhpcy5sYW5lc1tsYW5lSWRdO1xuICAgIGlmICghbGFuZSkgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMucmFtU2xvdHNbZnJlZUlkeF0gPSB7XG4gICAgICBpZDogdGhpcy5uZXh0UGFnZUlkKyssXG4gICAgICBzbG90SW5kZXg6IGZyZWVJZHgsXG4gICAgICBvd25lckxhbmVJZDogbGFuZUlkLFxuICAgICAgb3duZXJDb2xvcjogbGFuZS5jb2xvcixcbiAgICAgIG93bmVyTGFiZWw6IGxhbmUuc2hvcnROYW1lLnNsaWNlKDAsIDMpLnRvVXBwZXJDYXNlKCksXG4gICAgICBzdGF0ZTogaW5pdGlhbFN0YXRlLFxuICAgICAgaWRsZUFnZTogaW5pdGlhbFN0YXRlID09PSAnaWRsZScgPyAzIDogMCxcbiAgICB9O1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyRGVhZGxvY2soKTogU2ltRXZlbnRbXSB7XG4gICAgaWYgKHRoaXMuZGVhZGxvY2sgfHwgdGhpcy5sYW5lcy5sZW5ndGggPCAyKSByZXR1cm4gW107XG4gICAgY29uc3QgZXZlbnRzOiBTaW1FdmVudFtdID0gW107XG4gICAgLy8gUGljayB0d28gZGlzdGluY3QgbGFuZXMgKHByZWZlciBub24tYWN0aXZlICsgYWN0aXZlIG9yIHR3byBhZGphY2VudClcbiAgICBjb25zdCBpZHhBID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogdGhpcy5sYW5lcy5sZW5ndGgpO1xuICAgIGNvbnN0IGlkeEIgPSAoaWR4QSArIDEgKyBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAodGhpcy5sYW5lcy5sZW5ndGggLSAxKSkpICUgdGhpcy5sYW5lcy5sZW5ndGg7XG4gICAgY29uc3QgcGFpciA9IFJFU09VUkNFX1BBSVJTW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIFJFU09VUkNFX1BBSVJTLmxlbmd0aCldO1xuICAgIGNvbnN0IGR1ciA9IE1hdGgubWF4KDcuMiwgdGhpcy5zaGlmdC5kZWFkbG9ja0R1cmF0aW9uIC0gKHRoaXMuc2hpZnQuZHVyYXRpb25TZWMgPT09IDAgPyBNYXRoLm1pbigyLjUsIHRoaXMuZWxhcHNlZCAqIDAuMDE1KSA6IDApKTtcblxuICAgIHRoaXMuZGVhZGxvY2sgPSB7XG4gICAgICBsYW5lQTogaWR4QSxcbiAgICAgIGxhbmVCOiBpZHhCLFxuICAgICAgcmVzb3VyY2VBOiBwYWlyWzBdLFxuICAgICAgcmVzb3VyY2VCOiBwYWlyWzFdLFxuICAgICAgdGltZXI6IGR1cixcbiAgICAgIG1heFRpbWVyOiBkdXIsXG4gICAgfTtcblxuICAgIGNvbnN0IGxhID0gdGhpcy5sYW5lc1tpZHhBXTtcbiAgICBjb25zdCBsYiA9IHRoaXMubGFuZXNbaWR4Ql07XG4gICAgbGEuaXNEZWFkbG9ja2VkID0gdHJ1ZTtcbiAgICBsYS5oZWxkUmVzb3VyY2UgPSBwYWlyWzBdO1xuICAgIGxhLndhbnRlZFJlc291cmNlID0gcGFpclsxXTtcbiAgICBsYi5pc0RlYWRsb2NrZWQgPSB0cnVlO1xuICAgIGxiLmhlbGRSZXNvdXJjZSA9IHBhaXJbMV07XG4gICAgbGIud2FudGVkUmVzb3VyY2UgPSBwYWlyWzBdO1xuXG4gICAgZXZlbnRzLnB1c2goeyB0eXBlOiAnZGVhZGxvY2tfc3RhcnQnLCBsYW5lSWQ6IGlkeEEgfSk7XG5cbiAgICBpZiAoIXRoaXMuc2VlbkNvbmNlcHRzLmhhcygnZGVhZGxvY2snKSkge1xuICAgICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKCdkZWFkbG9jaycpO1xuICAgICAgdGhpcy5hY3RpdmVUb29sdGlwID0geyBpZDogJ2RlYWRsb2NrJywgLi4uQ09OQ0VQVF9USVBTLmRlYWRsb2NrIH07XG4gICAgICBldmVudHMucHVzaCh7IHR5cGU6ICd0b29sdGlwJywgdG9vbHRpcDogdGhpcy5hY3RpdmVUb29sdGlwIH0pO1xuICAgIH1cbiAgICByZXR1cm4gZXZlbnRzO1xuICB9XG5cbiAgLyoqIEdlbnRsZSBsaXZlIGJhY2tncm91bmQgZGVtbyB3aGlsZSBvbiB0aGUgdGl0bGUgc2NyZWVuICovXG4gIHB1YmxpYyBzdGVwQXR0cmFjdChkdDogbnVtYmVyKTogU2ltRXZlbnRbXSB7XG4gICAgY29uc3QgZXZlbnRzOiBTaW1FdmVudFtdID0gW107XG4gICAgdGhpcy5tc0Nsb2NrICs9IGR0ICogMTAwMDtcbiAgICB0aGlzLmNvbnRleHRTd2l0Y2hGbGFzaCA9IE1hdGgubWF4KDAsIHRoaXMuY29udGV4dFN3aXRjaEZsYXNoIC0gZHQgKiAzLjUpO1xuICAgIHRoaXMuYXR0cmFjdFN3aXRjaEFjYyArPSBkdDtcbiAgICBpZiAodGhpcy5hdHRyYWN0U3dpdGNoQWNjID49IDEuMzUpIHtcbiAgICAgIHRoaXMuYXR0cmFjdFN3aXRjaEFjYyA9IDA7XG4gICAgICB0aGlzLmFjdGl2ZUxhbmUgPSAodGhpcy5hY3RpdmVMYW5lICsgMSkgJSB0aGlzLmxhbmVzLmxlbmd0aDtcbiAgICAgIHRoaXMuY29udGV4dFN3aXRjaEZsYXNoID0gMTtcbiAgICB9XG5cbiAgICB0aGlzLnNsaWNlU2FtcGxlQWNjICs9IGR0O1xuICAgIGlmICh0aGlzLnNsaWNlU2FtcGxlQWNjID49IFNMSUNFX1NBTVBMRV9JTlRFUlZBTCkge1xuICAgICAgdGhpcy5zbGljZVNhbXBsZUFjYyAtPSBTTElDRV9TQU1QTEVfSU5URVJWQUw7XG4gICAgICBmb3IgKGNvbnN0IGxhbmUgb2YgdGhpcy5sYW5lcykge1xuICAgICAgICBsYW5lLnRpbWVsaW5lLnNoaWZ0KCk7XG4gICAgICAgIGxhbmUudGltZWxpbmUucHVzaChsYW5lLmlkID09PSB0aGlzLmFjdGl2ZUxhbmUgPyAxIDogMCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBsYW5lIG9mIHRoaXMubGFuZXMpIHtcbiAgICAgIGlmIChsYW5lLmlkID09PSB0aGlzLmFjdGl2ZUxhbmUpIHtcbiAgICAgICAgbGFuZS5idWZmZXIgPSBNYXRoLm1pbig5NiwgbGFuZS5idWZmZXIgKyAxNiAqIGR0KTtcbiAgICAgICAgbGFuZS5wcm9ncmVzcyA9IChsYW5lLnByb2dyZXNzICsgMTQgKiBkdCkgJSAxMDA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBsYW5lLmJ1ZmZlciA9IE1hdGgubWF4KDQyLCBsYW5lLmJ1ZmZlciAtIDUgKiBkdCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2hpZnQuZW5hYmxlUmFtKSB7XG4gICAgICB0aGlzLmF0dHJhY3RTd2FwQWNjICs9IGR0O1xuICAgICAgaWYgKHRoaXMuYXR0cmFjdFN3YXBBY2MgPj0gMy4yKSB7XG4gICAgICAgIHRoaXMuYXR0cmFjdFN3YXBBY2MgPSAwO1xuICAgICAgICBjb25zdCBpZGxlID0gdGhpcy5nZXRJZGxlUmFtU2xvdHMoKTtcbiAgICAgICAgaWYgKGlkbGUubGVuZ3RoID4gMCkge1xuICAgICAgICAgIGNvbnN0IHNsb3QgPSBpZGxlWzBdO1xuICAgICAgICAgIHRoaXMucmFtU2xvdHNbc2xvdC5zbG90SW5kZXhdID0gbnVsbDtcbiAgICAgICAgICBldmVudHMucHVzaCh7XG4gICAgICAgICAgICB0eXBlOiAncGFnZV9zd2FwcGVkJyxcbiAgICAgICAgICAgIHNsb3RJbmRleDogc2xvdC5zbG90SW5kZXgsXG4gICAgICAgICAgICBsYW5lSWQ6IHNsb3Qub3duZXJMYW5lSWQsXG4gICAgICAgICAgICBjb2xvcjogc2xvdC5vd25lckNvbG9yLFxuICAgICAgICAgICAgbGFiZWw6IHNsb3Qub3duZXJMYWJlbCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmFsbG9jYXRlUmFtUGFnZSh0aGlzLmFjdGl2ZUxhbmUsICdpZGxlJyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGV2ZW50cztcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiBTaW1FdmVudFtdIHtcbiAgICBpZiAodGhpcy5pc0ZpbmlzaGVkKSByZXR1cm4gW107XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMSk7XG4gICAgY29uc3QgZXZlbnRzOiBTaW1FdmVudFtdID0gW107XG5cbiAgICBjb25zdCByZWFkaW5nU2xvd2Rvd24gPSB0aGlzLmFjdGl2ZVRvb2x0aXAgPyAwLjIgOiAxLjA7XG4gICAgY29uc3Qgc2ltRHQgPSBjbGFtcGVkRHQgKiByZWFkaW5nU2xvd2Rvd247XG5cbiAgICB0aGlzLmVsYXBzZWQgKz0gc2ltRHQ7XG4gICAgdGhpcy5tc0Nsb2NrICs9IHNpbUR0ICogMTAwMDtcbiAgICB0aGlzLmNvbnRleHRTd2l0Y2hGbGFzaCA9IE1hdGgubWF4KDAsIHRoaXMuY29udGV4dFN3aXRjaEZsYXNoIC0gY2xhbXBlZER0ICogNC4yKTtcbiAgICB0aGlzLnJhbU92ZXJmbG93Rmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLnJhbU92ZXJmbG93Rmxhc2ggLSBjbGFtcGVkRHQgKiAyLjUpO1xuXG4gICAgaWYgKHRoaXMuc2hpZnQuZHVyYXRpb25TZWMgPiAwKSB7XG4gICAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLnNoaWZ0LmR1cmF0aW9uU2VjIC0gdGhpcy5lbGFwc2VkKTtcbiAgICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICB0aGlzLmlzRmluaXNoZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLm91dGNvbWUgPSAndmljdG9yeSc7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gTWF0aC5yb3VuZCh0aGlzLnN0YWJpbGl0eSAqIDUpO1xuICAgICAgICBldmVudHMucHVzaCh7IHR5cGU6ICd2aWN0b3J5JyB9KTtcbiAgICAgICAgcmV0dXJuIGV2ZW50cztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBFbmRsZXNzIGRpZmZpY3VsdHkgcmFtcFxuICAgIGNvbnN0IGVuZGxlc3NSYW1wID1cbiAgICAgIHRoaXMuc2hpZnQuZHVyYXRpb25TZWMgPT09IDAgPyAxICsgTWF0aC5taW4oMC40MiwgdGhpcy5lbGFwc2VkICogMC4wMDQ1KSA6IDEuMDtcbiAgICBjb25zdCByYW1Vc2VkID0gdGhpcy5nZXRSYW1Vc2VkKCk7XG4gICAgY29uc3QgcmFtRnVsbCA9IHRoaXMuc2hpZnQuZW5hYmxlUmFtICYmIHJhbVVzZWQgPj0gdGhpcy5yYW1TbG90cy5sZW5ndGg7XG4gICAgY29uc3QgcmFtU3BlZWRGYWN0b3IgPSByYW1GdWxsID8gMC41NSA6IDEuMDtcblxuICAgIC8vIFNhbXBsZSBzY3JvbGxpbmcgdGltZWxpbmUgc3RyaXBzXG4gICAgdGhpcy5zbGljZVNhbXBsZUFjYyArPSBjbGFtcGVkRHQ7XG4gICAgaWYgKHRoaXMuc2xpY2VTYW1wbGVBY2MgPj0gU0xJQ0VfU0FNUExFX0lOVEVSVkFMKSB7XG4gICAgICB0aGlzLnNsaWNlU2FtcGxlQWNjIC09IFNMSUNFX1NBTVBMRV9JTlRFUlZBTDtcbiAgICAgIGZvciAoY29uc3QgbGFuZSBvZiB0aGlzLmxhbmVzKSB7XG4gICAgICAgIGxhbmUudGltZWxpbmUuc2hpZnQoKTtcbiAgICAgICAgaWYgKGxhbmUuaXNEZWFkbG9ja2VkKSB7XG4gICAgICAgICAgbGFuZS50aW1lbGluZS5wdXNoKDIpO1xuICAgICAgICB9IGVsc2UgaWYgKGxhbmUuaWQgPT09IHRoaXMuYWN0aXZlTGFuZSkge1xuICAgICAgICAgIGxhbmUudGltZWxpbmUucHVzaCgxKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBsYW5lLnRpbWVsaW5lLnB1c2goMCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBsZXQgc3RhcnZlZENvdW50ID0gMDtcblxuICAgIGZvciAoY29uc3QgbGFuZSBvZiB0aGlzLmxhbmVzKSB7XG4gICAgICBjb25zdCB0cGwgPSBQUk9DRVNTX1RFTVBMQVRFU1tsYW5lLmtpbmRdO1xuICAgICAgY29uc3QgcHJpb3JpdHlCb251cyA9IGxhbmUucHJpb3JpdHkgPT09ICdISUdIJyA/IDEuMiA6IGxhbmUucHJpb3JpdHkgPT09ICdNRUQnID8gMS4wIDogMC45O1xuXG4gICAgICBpZiAobGFuZS5pc0RlYWRsb2NrZWQpIHtcbiAgICAgICAgLy8gRGVhZGxvY2tlZCBsYW5lcyBjYW5ub3QgcmVjZWl2ZSBDUFUgd29ya1xuICAgICAgICBsYW5lLmJ1ZmZlciA9IE1hdGgubWF4KDAsIGxhbmUuYnVmZmVyIC0gdHBsLmRyYWluUmF0ZSAqIDAuNDUgKiBzaW1EdCk7XG4gICAgICAgIGxhbmUuaXNTdGFydmVkID0gbGFuZS5idWZmZXIgPD0gMC4xO1xuICAgICAgICBpZiAobGFuZS5pc1N0YXJ2ZWQpIHN0YXJ2ZWRDb3VudCsrO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgaWYgKGxhbmUuaWQgPT09IHRoaXMuYWN0aXZlTGFuZSkge1xuICAgICAgICBsYW5lLmxhc3RBY3RpdmVBZ2UgPSAwO1xuICAgICAgICBsYW5lLmJ1ZmZlciA9IE1hdGgubWluKDEwMCwgbGFuZS5idWZmZXIgKyB0cGwuZmlsbFJhdGUgKiBwcmlvcml0eUJvbnVzICogcmFtU3BlZWRGYWN0b3IgKiBzaW1EdCk7XG4gICAgICAgIGxhbmUucHJvZ3Jlc3MgKz0gdHBsLnByb2dyZXNzUmF0ZSAqIHByaW9yaXR5Qm9udXMgKiByYW1TcGVlZEZhY3RvciAqIHNpbUR0O1xuICAgICAgICB0aGlzLnNjb3JlICs9IDQgKiBzaW1EdDtcblxuICAgICAgICBpZiAobGFuZS5wcm9ncmVzcyA+PSAxMDApIHtcbiAgICAgICAgICBsYW5lLnByb2dyZXNzIC09IDEwMDtcbiAgICAgICAgICBsYW5lLnRhc2tzQ29tcGxldGVkKys7XG4gICAgICAgICAgdGhpcy50b3RhbFRhc2tzQ29tcGxldGVkKys7XG4gICAgICAgICAgdGhpcy5zY29yZSArPSA1MDtcbiAgICAgICAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGFiaWxpdHkgKyAzKTtcbiAgICAgICAgICBldmVudHMucHVzaCh7IHR5cGU6ICd0YXNrX2NvbXBsZXRlJywgbGFuZUlkOiBsYW5lLmlkIH0pO1xuXG4gICAgICAgICAgLy8gTWFyayBvbmUgb2YgdGhpcyBsYW5lJ3MgYWN0aXZlIFJBTSBwYWdlcyBhcyBpZGxlIHdoZW4gYSBqb2IgZmluaXNoZXNcbiAgICAgICAgICBpZiAodGhpcy5zaGlmdC5lbmFibGVSYW0pIHtcbiAgICAgICAgICAgIGNvbnN0IG93bkFjdGl2ZSA9IHRoaXMucmFtU2xvdHMuZmluZChcbiAgICAgICAgICAgICAgKHApID0+IHAgJiYgcC5vd25lckxhbmVJZCA9PT0gbGFuZS5pZCAmJiBwLnN0YXRlID09PSAnYWN0aXZlJ1xuICAgICAgICAgICAgKTtcbiAgICAgICAgICAgIGlmIChvd25BY3RpdmUpIG93bkFjdGl2ZS5zdGF0ZSA9ICdpZGxlJztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGxhbmUubGFzdEFjdGl2ZUFnZSArPSBzaW1EdDtcbiAgICAgICAgY29uc3QgZHJhaW4gPSB0cGwuZHJhaW5SYXRlICogdGhpcy5zaGlmdC5kcmFpbk11bHRpcGxpZXIgKiBlbmRsZXNzUmFtcCAqIHNpbUR0O1xuICAgICAgICBsYW5lLmJ1ZmZlciA9IE1hdGgubWF4KDAsIGxhbmUuYnVmZmVyIC0gZHJhaW4pO1xuICAgICAgfVxuXG4gICAgICBsYW5lLmlzU3RhcnZlZCA9IGxhbmUuYnVmZmVyIDw9IDAuMTtcbiAgICAgIGlmIChsYW5lLmlzU3RhcnZlZCkgc3RhcnZlZENvdW50Kys7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIENQVSB1dGlsaXphdGlvbiB0ZWxlbWV0cnlcbiAgICBjb25zdCBhY3RpdmVPYmogPSB0aGlzLmxhbmVzW3RoaXMuYWN0aXZlTGFuZV07XG4gICAgY29uc3QgdGFyZ2V0VXRpbCA9IGFjdGl2ZU9iaiAmJiBhY3RpdmVPYmouaXNEZWFkbG9ja2VkID8gMTggOiByYW1GdWxsID8gNjQgOiA5NCArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMpICogNDtcbiAgICB0aGlzLmNwdVV0aWxpemF0aW9uICs9ICh0YXJnZXRVdGlsIC0gdGhpcy5jcHVVdGlsaXphdGlvbikgKiBNYXRoLm1pbigxLCBjbGFtcGVkRHQgKiA2KTtcblxuICAgIC8vIFZpcnR1YWwgTWVtb3J5IFJBTSBhbGxvY2F0aW9uICYgaWRsaW5nXG4gICAgaWYgKHRoaXMuc2hpZnQuZW5hYmxlUmFtKSB7XG4gICAgICBmb3IgKGNvbnN0IHBhZ2Ugb2YgdGhpcy5yYW1TbG90cykge1xuICAgICAgICBpZiAoIXBhZ2UpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBvd25lciA9IHRoaXMubGFuZXNbcGFnZS5vd25lckxhbmVJZF07XG4gICAgICAgIGlmIChvd25lciAmJiBvd25lci5pZCAhPT0gdGhpcy5hY3RpdmVMYW5lICYmIG93bmVyLmxhc3RBY3RpdmVBZ2UgPiAyLjIpIHtcbiAgICAgICAgICBwYWdlLmlkbGVBZ2UgKz0gc2ltRHQ7XG4gICAgICAgICAgaWYgKHBhZ2Uuc3RhdGUgPT09ICdhY3RpdmUnICYmIHBhZ2UuaWRsZUFnZSA+IDIuNCkge1xuICAgICAgICAgICAgcGFnZS5zdGF0ZSA9ICdpZGxlJztcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSBpZiAob3duZXIgJiYgb3duZXIuaWQgPT09IHRoaXMuYWN0aXZlTGFuZSkge1xuICAgICAgICAgIHBhZ2UuaWRsZUFnZSA9IE1hdGgubWF4KDAsIHBhZ2UuaWRsZUFnZSAtIHNpbUR0ICogMS41KTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICB0aGlzLnJhbUFsbG9jQWNjICs9IHNpbUR0O1xuICAgICAgY29uc3QgYWxsb2NJbnRlcnZhbCA9IE1hdGgubWF4KDIuNiwgdGhpcy5zaGlmdC5yYW1BbGxvY0ludGVydmFsIC8gZW5kbGVzc1JhbXApO1xuICAgICAgaWYgKHRoaXMucmFtQWxsb2NBY2MgPj0gYWxsb2NJbnRlcnZhbCkge1xuICAgICAgICB0aGlzLnJhbUFsbG9jQWNjID0gMDtcbiAgICAgICAgY29uc3Qgb2sgPSB0aGlzLmFsbG9jYXRlUmFtUGFnZSh0aGlzLmFjdGl2ZUxhbmUsICdhY3RpdmUnKTtcbiAgICAgICAgaWYgKG9rKSB7XG4gICAgICAgICAgZXZlbnRzLnB1c2goeyB0eXBlOiAncGFnZV9hbGxvY2F0ZWQnLCBsYW5lSWQ6IHRoaXMuYWN0aXZlTGFuZSB9KTtcbiAgICAgICAgICAvLyBFbnN1cmUgYXQgbGVhc3Qgb25lIHBhZ2UgYmVjb21lcyBpZGxlIGlmIFJBTSBnZXRzIG5lYXJseSBmdWxsIHNvIHBsYXllciBhbHdheXMgaGFzIGEgdmFsaWQgc3dhcFxuICAgICAgICAgIGlmICh0aGlzLmdldFJhbVVzZWQoKSA+PSB0aGlzLnJhbVNsb3RzLmxlbmd0aCAtIDEgJiYgdGhpcy5nZXRJZGxlUmFtU2xvdHMoKS5sZW5ndGggPT09IDApIHtcbiAgICAgICAgICAgIGNvbnN0IGNhbmRpZGF0ZSA9XG4gICAgICAgICAgICAgIHRoaXMucmFtU2xvdHMuZmluZCgocCkgPT4gcCAmJiBwLm93bmVyTGFuZUlkICE9PSB0aGlzLmFjdGl2ZUxhbmUpID8/XG4gICAgICAgICAgICAgIHRoaXMucmFtU2xvdHMuZmluZCgocCkgPT4gcCAhPT0gbnVsbCk7XG4gICAgICAgICAgICBpZiAoY2FuZGlkYXRlKSBjYW5kaWRhdGUuc3RhdGUgPSAnaWRsZSc7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFJBTSBvdmVyZmxvdyFcbiAgICAgICAgICB0aGlzLnJhbU92ZXJmbG93Rmxhc2ggPSAxO1xuICAgICAgICAgIHRoaXMuc3RhYmlsaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5zdGFiaWxpdHkgLSA2LjUpO1xuICAgICAgICAgIC8vIE1ha2Ugc3VyZSBhdCBsZWFzdCAyIHNsb3RzIGFyZSBpZGxlIHNvIHBsYXllciBjYW4gaW1tZWRpYXRlbHkgcmVjb3ZlclxuICAgICAgICAgIGxldCBpZGxlZCA9IHRoaXMuZ2V0SWRsZVJhbVNsb3RzKCkubGVuZ3RoO1xuICAgICAgICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnJhbVNsb3RzKSB7XG4gICAgICAgICAgICBpZiAocCAmJiBwLnN0YXRlID09PSAnYWN0aXZlJyAmJiBpZGxlZCA8IDIpIHtcbiAgICAgICAgICAgICAgcC5zdGF0ZSA9ICdpZGxlJztcbiAgICAgICAgICAgICAgaWRsZWQrKztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgICAgZXZlbnRzLnB1c2goeyB0eXBlOiAncmFtX292ZXJmbG93JyB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBHZW50bGUgb25nb2luZyBzdGFiaWxpdHkgZHJhaW4gaWYgUkFNIHN0YXlzIGNvbXBsZXRlbHkgZnVsbFxuICAgICAgaWYgKHJhbUZ1bGwpIHtcbiAgICAgICAgdGhpcy5zdGFiaWxpdHkgPSBNYXRoLm1heCgwLCB0aGlzLnN0YWJpbGl0eSAtIDIuNiAqIHNpbUR0KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEZWFkbG9jayB0aW1lciAmIHNwYXduaW5nXG4gICAgaWYgKHRoaXMuc2hpZnQuZW5hYmxlRGVhZGxvY2tzKSB7XG4gICAgICBpZiAodGhpcy5kZWFkbG9jaykge1xuICAgICAgICAvLyBQYXVzZSBkZWFkbG9jayBjb3VudGRvd24gd2hpbGUgdGhlIHBsYXllciBpcyByZWFkaW5nIHRoZSBmaXJzdCBEZWFkbG9jayBleHBsYW5hdGlvbiBwb3B1cFxuICAgICAgICBpZiAodGhpcy5hY3RpdmVUb29sdGlwPy5pZCAhPT0gJ2RlYWRsb2NrJykge1xuICAgICAgICAgIHRoaXMuZGVhZGxvY2sudGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmRlYWRsb2NrLnRpbWVyIC0gY2xhbXBlZER0KTtcbiAgICAgICAgICBpZiAodGhpcy5kZWFkbG9jay50aW1lciA8PSAwKSB7XG4gICAgICAgICAgICB0aGlzLnN0YWJpbGl0eSA9IDA7XG4gICAgICAgICAgICB0aGlzLmlzRmluaXNoZWQgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5vdXRjb21lID0gJ3BhbmljJztcbiAgICAgICAgICAgIHRoaXMucGFuaWNSZWFzb24gPSAnQ2lyY3VsYXIgRGVhZGxvY2sgZnJvemUgdGhlIHN5c3RlbSEgVHdvIHByb2Nlc3NlcyB3YWl0ZWQgb24gZWFjaCBvdGhlciBmb3JldmVyLic7XG4gICAgICAgICAgICBldmVudHMucHVzaCh7IHR5cGU6ICdwYW5pYycsIHJlYXNvbjogdGhpcy5wYW5pY1JlYXNvbiB9KTtcbiAgICAgICAgICAgIHJldHVybiBldmVudHM7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmRlYWRsb2NrQWNjICs9IHNpbUR0O1xuICAgICAgICBjb25zdCBkbEludGVydmFsID0gTWF0aC5tYXgoMTAuNSwgdGhpcy5zaGlmdC5kZWFkbG9ja0ludGVydmFsIC8gZW5kbGVzc1JhbXApO1xuICAgICAgICBpZiAodGhpcy5kZWFkbG9ja0FjYyA+PSBkbEludGVydmFsKSB7XG4gICAgICAgICAgdGhpcy5kZWFkbG9ja0FjYyA9IDA7XG4gICAgICAgICAgZXZlbnRzLnB1c2goLi4udGhpcy50cmlnZ2VyRGVhZGxvY2soKSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTdGFydmF0aW9uIHN0YWJpbGl0eSBkcmFpblxuICAgIGlmIChzdGFydmVkQ291bnQgPiAwKSB7XG4gICAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhYmlsaXR5IC0gc3RhcnZlZENvdW50ICogNS44ICogc2ltRHQpO1xuICAgICAgdGhpcy5zdGFydmVTb3VuZEFjYyArPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5zdGFydmVTb3VuZEFjYyA+PSAxLjE1KSB7XG4gICAgICAgIHRoaXMuc3RhcnZlU291bmRBY2MgPSAwO1xuICAgICAgICBldmVudHMucHVzaCh7IHR5cGU6ICdzdGFydmVfdGljaycgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICghcmFtRnVsbCAmJiAhdGhpcy5kZWFkbG9jaykge1xuICAgICAgLy8gR2VudGxlIHN0YWJpbGl0eSByZWNvdmVyeSB3aGVuIGRlc2sgaXMgcnVubmluZyBjbGVhbmx5XG4gICAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGFiaWxpdHkgKyAxLjQgKiBzaW1EdCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhYmlsaXR5IDw9IDApIHtcbiAgICAgIHRoaXMuc3RhYmlsaXR5ID0gMDtcbiAgICAgIHRoaXMuaXNGaW5pc2hlZCA9IHRydWU7XG4gICAgICB0aGlzLm91dGNvbWUgPSAncGFuaWMnO1xuICAgICAgdGhpcy5wYW5pY1JlYXNvbiA9IHJhbUZ1bGxcbiAgICAgICAgPyAnUkFNIG92ZXJmbG93ZWQgd2l0aCB1bnN3YXBwZWQgbWVtb3J5IHBhZ2VzLCBjYXVzaW5nIGEgS2VybmVsIFBhbmljISdcbiAgICAgICAgOiAnUHJvY2Vzc2VzIHdlcmUgc3RhcnZlZCBvZiBDUFUgdGltZS1zbGljZXMgZm9yIHRvbyBsb25nLCBmcmVlemluZyB0aGUgZGVza3RvcCEnO1xuICAgICAgZXZlbnRzLnB1c2goeyB0eXBlOiAncGFuaWMnLCByZWFzb246IHRoaXMucGFuaWNSZWFzb24gfSk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGV2ZW50cztcbiAgfVxufVxuIiwgImltcG9ydCB7IEdMT1NTQVJZX0NBUkRTLCBTSElGVFMgfSBmcm9tICcuLi9jb25maWcvc2hpZnRzJztcbmltcG9ydCB7IFNhdmVQcm9ncmVzcywgU2hpZnRDb25maWcgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgT3ZlcmxheUNhbGxiYWNrcyB7XG4gIG9uU3RhcnRTaGlmdDogKHNoaWZ0SWQ6IG51bWJlcikgPT4gdm9pZDtcbiAgb25SZXN1bWU6ICgpID0+IHZvaWQ7XG4gIG9uUmV0cnk6ICgpID0+IHZvaWQ7XG4gIG9uTmV4dFNoaWZ0OiAoKSA9PiB2b2lkO1xuICBvblNob3dUaXRsZTogKCkgPT4gdm9pZDtcbiAgb25DbGlja1NmeDogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIE92ZXJsYXlVSSB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBPdmVybGF5Q2FsbGJhY2tzO1xuICBwcml2YXRlIHNlbGVjdGVkU2hpZnRJZCA9IDE7XG4gIHByaXZhdGUgcHJvZ3Jlc3M6IFNhdmVQcm9ncmVzcyA9IHsgdW5sb2NrZWRTaGlmdDogMSwgYmVzdFNjb3JlOiAwLCBjb21wbGV0ZWRTaGlmdHM6IFtdIH07XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIGNhbGxiYWNrczogT3ZlcmxheUNhbGxiYWNrcykge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gIH1cblxuICBwdWJsaWMgc2V0UHJvZ3Jlc3MocHJvZ3Jlc3M6IFNhdmVQcm9ncmVzcyk6IHZvaWQge1xuICAgIHRoaXMucHJvZ3Jlc3MgPSBwcm9ncmVzcztcbiAgfVxuXG4gIHB1YmxpYyBoaWRlQWxsKCk6IHZvaWQge1xuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSAnJztcbiAgfVxuXG4gIHB1YmxpYyBzaG93VGl0bGUoc2VsZWN0ZWRTaGlmdElkPzogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHNlbGVjdGVkU2hpZnRJZCkgdGhpcy5zZWxlY3RlZFNoaWZ0SWQgPSBzZWxlY3RlZFNoaWZ0SWQ7XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgY29uc3QgY29udHJvbEhpbnQgPSBpc0NvYXJzZVxuICAgICAgPyAnVGFwIHByb2Nlc3MgbGFuZXMgdG8gc3dpdGNoIENQVSBzbGljZXMgXHUyMDIyIFRhcCBnbG93aW5nIElETEUgUkFNIHRvIHN3YXAgXHUyMDIyIFRhcCBncmluZGluZyByZWQgZ2VhcnMgdG8gYnJlYWsgZGVhZGxvY2tzJ1xuICAgICAgOiAnQ2xpY2sgbGFuZXMgKG9yIGtleXMgMVx1MjAxMzQgLyBcdTIxOTFcdTIxOTMpIHRvIHN3aXRjaCBDUFUgXHUyMDIyIENsaWNrIElETEUgUkFNIChvciBTKSB0byBzd2FwIFx1MjAyMiBDbGljayByZWQgZ2VhcnMgKG9yIEIpIHRvIGJyZWFrIGRlYWRsb2Nrcyc7XG5cbiAgICBjb25zdCBzaGlmdENhcmRzSHRtbCA9IFNISUZUUy5tYXAoKHMpID0+IHtcbiAgICAgIGNvbnN0IGRvbmUgPSB0aGlzLnByb2dyZXNzLmNvbXBsZXRlZFNoaWZ0cy5pbmNsdWRlcyhzLmlkKTtcbiAgICAgIGNvbnN0IHNlbGVjdGVkID0gcy5pZCA9PT0gdGhpcy5zZWxlY3RlZFNoaWZ0SWQ7XG4gICAgICBjb25zdCBiYWRnZSA9IGRvbmUgPyAnXHUyNzEzIENsZWFyZWQnIDogcy50YWc7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInNoaWZ0LWJ0biAke3NlbGVjdGVkID8gJ3NlbGVjdGVkJyA6ICcnfVwiIGRhdGEtc2hpZnQtaWQ9XCIke3MuaWR9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNoaWZ0LWJ0bi1oZWFkXCI+XG4gICAgICAgICAgICA8c3Bhbj4ke3MuY29kZX06ICR7cy50aXRsZX08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInNoaWZ0LXRhZ1wiPiR7YmFkZ2V9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzaGlmdC1kZXNjXCI+JHtzLmRlc2NyaXB0aW9ufTwvZGl2PlxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIGA7XG4gICAgfSkuam9pbignJyk7XG5cbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCIgaWQ9XCJ0aXRsZS1tb2RhbFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZGVzay1jYXJkXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCJLZXJuZWwgQ2xvY2t3b3JrIFRpdGxlIFNjcmVlblwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYWRnZS1waWxsXCI+T1MgS2VybmVsIFNpbXVsYXRpb24gXHUyMDIyIEtcdTIwMTMxMiBDb21wdXRlciBTY2llbmNlPC9kaXY+XG4gICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPktFUk5FTCBDTE9DS1dPUks8L2gxPlxuICAgICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3ViXCI+XG4gICAgICAgICAgICBTdGVwIGludG8gdGhlIE9wZXJhdGluZyBTeXN0ZW0gc2NoZWR1bGVyXHUyMDE5cyBzZWF0ISBTbGljZSBtaWxsaXNlY29uZHMgYWNyb3NzIGFwcHMgd2l0aCBvbmUgQ1BVIGNvcmUsIHBhY2sgaWRsZSBtZW1vcnkgcGFnZXMgdG8gZGlzayBpbiB0aW55IHN1aXRjYXNlcywgYW5kIHVudGFuZ2xlIGNpcmN1bGFyIGRlYWRsb2Nrcy5cbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNoaWZ0LWdyaWRcIiBpZD1cInNoaWZ0LWdyaWRcIj5cbiAgICAgICAgICAgICR7c2hpZnRDYXJkc0h0bWx9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImZhY3QtYm94XCI+JHtjb250cm9sSGludH08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY3RhLXJvd1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwiYnRuLXN0YXJ0LXNoaWZ0XCI+U3RhcnQgJHt0aGlzLmdldFNlbGVjdGVkU2hpZnQoKS5jb2RlfTwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgaWQ9XCJidG4tZ2xvc3NhcnktdGl0bGVcIj5PUyBGaWVsZCBHdWlkZTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBjb25zdCBncmlkID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNzaGlmdC1ncmlkJyk7XG4gICAgZ3JpZD8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50KS5jbG9zZXN0PEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtc2hpZnQtaWRdJyk7XG4gICAgICBpZiAoIWJ0bikgcmV0dXJuO1xuICAgICAgY29uc3QgaWQgPSBOdW1iZXIoYnRuLmRhdGFzZXQuc2hpZnRJZCk7XG4gICAgICBpZiAoIU51bWJlci5pc0Zpbml0ZShpZCkpIHJldHVybjtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuc2VsZWN0ZWRTaGlmdElkID0gaWQ7XG4gICAgICB0aGlzLnNob3dUaXRsZShpZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1zdGFydC1zaGlmdCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhcnRTaGlmdCh0aGlzLnNlbGVjdGVkU2hpZnRJZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1nbG9zc2FyeS10aXRsZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuc2hvd0dsb3NzYXJ5KHRydWUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dQYXVzZSgpOiB2b2lkIHtcbiAgICBjb25zdCBjYXJkcyA9IEdMT1NTQVJZX0NBUkRTLm1hcChcbiAgICAgIChjKSA9PiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtXCI+XG4gICAgICAgICAgPGg0PiR7Yy50ZXJtfTwvaDQ+XG4gICAgICAgICAgPHA+JHtjLnBsYWlufTwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgXG4gICAgKS5qb2luKCcnKTtcblxuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIiBpZD1cInBhdXNlLW1vZGFsXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJkZXNrLWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1sYWJlbD1cIlBhdXNlZCBhbmQgT1MgR2xvc3NhcnlcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFkZ2UtcGlsbFwiPlN5c3RlbSBQYXVzZWQgXHUyMDIyIE9TIEZpZWxkIEd1aWRlPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiIHN0eWxlPVwiZm9udC1zaXplOiBjbGFtcCgyNHB4LCA0dncsIDM0cHgpO1wiPktlcm5lbCBSZWZlcmVuY2UgRGVzazwvaDI+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDsgZmxleC1kaXJlY3Rpb246Y29sdW1uOyBnYXA6OHB4O1wiPlxuICAgICAgICAgICAgJHtjYXJkc31cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY3RhLXJvd1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwiYnRuLXJlc3VtZVwiPlJlc3VtZSBTaGlmdDwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgaWQ9XCJidG4tcmV0cnktcGF1c2VcIj5SZXN0YXJ0IFNoaWZ0PC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiBpZD1cImJ0bi1tZW51LXBhdXNlXCI+QWxsIFNoaWZ0czwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1yZXN1bWUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNsaWNrU2Z4KCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblJlc3VtZSgpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJldHJ5LXBhdXNlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25DbGlja1NmeCgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25SZXRyeSgpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLW1lbnUtcGF1c2UnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNsaWNrU2Z4KCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNob3dUaXRsZSgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dHbG9zc2FyeShyZXR1cm5Ub1RpdGxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgY2FyZHMgPSBHTE9TU0FSWV9DQVJEUy5tYXAoXG4gICAgICAoYykgPT4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPlxuICAgICAgICAgIDxoND4ke2MudGVybX08L2g0PlxuICAgICAgICAgIDxwPiR7Yy5wbGFpbn08L3A+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYFxuICAgICkuam9pbignJyk7XG5cbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCIgaWQ9XCJnbG9zc2FyeS1tb2RhbFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZGVzay1jYXJkXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCJPUyBGaWVsZCBHdWlkZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYWRnZS1waWxsXCI+UGxhaW4tRW5nbGlzaCBPUyBGaWVsZCBHdWlkZTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cInRpdGxlLWhlYWRpbmdcIiBzdHlsZT1cImZvbnQtc2l6ZTogY2xhbXAoMjRweCwgNHZ3LCAzMnB4KTtcIj5Ib3cgWW91ciBDb21wdXRlciBNdWx0aXRhc2tzPC9oMj5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4OyBmbGV4LWRpcmVjdGlvbjpjb2x1bW47IGdhcDo4cHg7XCI+XG4gICAgICAgICAgICAke2NhcmRzfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjdGEtcm93XCI+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tZ2xvc3NhcnktYmFja1wiPkJhY2s8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tZ2xvc3NhcnktYmFjaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2xpY2tTZngoKTtcbiAgICAgIGlmIChyZXR1cm5Ub1RpdGxlKSB7XG4gICAgICAgIHRoaXMuc2hvd1RpdGxlKHRoaXMuc2VsZWN0ZWRTaGlmdElkKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUmVzdW1lKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd1ZpY3Rvcnkoc3RhdHM6IHtcbiAgICBzaGlmdDogU2hpZnRDb25maWc7XG4gICAgc2NvcmU6IG51bWJlcjtcbiAgICBiZXN0U2NvcmU6IG51bWJlcjtcbiAgICBzd2l0Y2hlczogbnVtYmVyO1xuICAgIHN3YXBzOiBudW1iZXI7XG4gICAgZGVhZGxvY2tzQnJva2VuOiBudW1iZXI7XG4gICAgc3RhYmlsaXR5OiBudW1iZXI7XG4gICAgaGFzTmV4dFNoaWZ0OiBib29sZWFuO1xuICB9KTogdm9pZCB7XG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiIGlkPVwidmljdG9yeS1tb2RhbFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZGVzay1jYXJkIHdpbi1hY2NlbnRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1sYWJlbD1cIlNoaWZ0IENvbXBsZXRlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJhZGdlLXBpbGwgd2luLXBpbGxcIj5TaGlmdCBDb21wbGV0ZSBcdTIwMjIgU21vb3RoIE11bHRpdGFza2luZyE8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJ0aXRsZS1oZWFkaW5nXCIgc3R5bGU9XCJmb250LXNpemU6IGNsYW1wKDI2cHgsIDQuMnZ3LCAzOHB4KTtcIj4ke3N0YXRzLnNoaWZ0LmNvZGV9OiAke3N0YXRzLnNoaWZ0LnRpdGxlfTwvaDI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXRzLWdyaWRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuIGNsYXNzPVwic3RhdC1sYWJlbFwiPlNjb3JlPC9zcGFuPjxzcGFuIGNsYXNzPVwic3RhdC12YWxcIj4ke01hdGgucm91bmQoc3RhdHMuc2NvcmUpfTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuIGNsYXNzPVwic3RhdC1sYWJlbFwiPlN0YWJpbGl0eTwvc3Bhbj48c3BhbiBjbGFzcz1cInN0YXQtdmFsXCI+JHtNYXRoLnJvdW5kKHN0YXRzLnN0YWJpbGl0eSl9JTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuIGNsYXNzPVwic3RhdC1sYWJlbFwiPkNQVSBTd2l0Y2hlczwvc3Bhbj48c3BhbiBjbGFzcz1cInN0YXQtdmFsXCI+JHtzdGF0cy5zd2l0Y2hlc308L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3BhbiBjbGFzcz1cInN0YXQtbGFiZWxcIj5QYWdlcyBTd2FwcGVkPC9zcGFuPjxzcGFuIGNsYXNzPVwic3RhdC12YWxcIj4ke3N0YXRzLnN3YXBzfTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgICR7c3RhdHMuc2hpZnQuZW5hYmxlRGVhZGxvY2tzID8gYDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuIGNsYXNzPVwic3RhdC1sYWJlbFwiPkRlYWRsb2NrcyBCcm9rZW48L3NwYW4+PHNwYW4gY2xhc3M9XCJzdGF0LXZhbFwiPiR7c3RhdHMuZGVhZGxvY2tzQnJva2VufTwvc3Bhbj48L2Rpdj5gIDogJyd9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImZhY3QtYm94XCI+XG4gICAgICAgICAgICA8c3Ryb25nPlJlYWwtV29ybGQgT1MgQ29ubmVjdGlvbjo8L3N0cm9uZz4gJHtzdGF0cy5zaGlmdC5yZWFsV29ybGRGYWN0fVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjdGEtcm93XCI+XG4gICAgICAgICAgICAke3N0YXRzLmhhc05leHRTaGlmdCA/IGA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tbmV4dC1zaGlmdFwiPk5leHQgU2hpZnQgXHUyMTkyPC9idXR0b24+YCA6IGA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tcmV0cnktd2luXCI+UGxheSBBZ2FpbjwvYnV0dG9uPmB9XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiBpZD1cImJ0bi1tZW51LXdpblwiPkFsbCBTaGlmdHM8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tbmV4dC1zaGlmdCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTmV4dFNoaWZ0KCk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tcmV0cnktd2luJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25DbGlja1NmeCgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25SZXRyeSgpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLW1lbnUtd2luJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25DbGlja1NmeCgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TaG93VGl0bGUoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93UGFuaWMoc3RhdHM6IHtcbiAgICBzaGlmdDogU2hpZnRDb25maWc7XG4gICAgcmVhc29uOiBzdHJpbmc7XG4gICAgc2NvcmU6IG51bWJlcjtcbiAgICBzd2l0Y2hlczogbnVtYmVyO1xuICAgIHN3YXBzOiBudW1iZXI7XG4gICAgZGVhZGxvY2tzQnJva2VuOiBudW1iZXI7XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCIgaWQ9XCJwYW5pYy1tb2RhbFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZGVzay1jYXJkIHBhbmljLWFjY2VudFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLWxhYmVsPVwiS2VybmVsIFBhbmljIFN5c3RlbSBGcmVlemVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFkZ2UtcGlsbCBwYW5pYy1waWxsXCI+S2VybmVsIFBhbmljIFx1MjAyMiBTeXN0ZW0gRnJlZXplPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiIHN0eWxlPVwiZm9udC1zaXplOiBjbGFtcCgyNnB4LCA0LjJ2dywgMzhweCk7XCI+VGhlIERlc2t0b3AgRnJvemUhPC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXN1YlwiIHN0eWxlPVwiY29sb3I6I2ZmZDJkMjtcIj4ke3N0YXRzLnJlYXNvbn08L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXRzLWdyaWRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuIGNsYXNzPVwic3RhdC1sYWJlbFwiPlNjb3JlPC9zcGFuPjxzcGFuIGNsYXNzPVwic3RhdC12YWxcIj4ke01hdGgucm91bmQoc3RhdHMuc2NvcmUpfTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuIGNsYXNzPVwic3RhdC1sYWJlbFwiPkNQVSBTd2l0Y2hlczwvc3Bhbj48c3BhbiBjbGFzcz1cInN0YXQtdmFsXCI+JHtzdGF0cy5zd2l0Y2hlc308L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3BhbiBjbGFzcz1cInN0YXQtbGFiZWxcIj5QYWdlcyBTd2FwcGVkPC9zcGFuPjxzcGFuIGNsYXNzPVwic3RhdC12YWxcIj4ke3N0YXRzLnN3YXBzfTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgICR7c3RhdHMuc2hpZnQuZW5hYmxlRGVhZGxvY2tzID8gYDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuIGNsYXNzPVwic3RhdC1sYWJlbFwiPkRlYWRsb2NrcyBCcm9rZW48L3NwYW4+PHNwYW4gY2xhc3M9XCJzdGF0LXZhbFwiPiR7c3RhdHMuZGVhZGxvY2tzQnJva2VufTwvc3Bhbj48L2Rpdj5gIDogJyd9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImZhY3QtYm94XCI+XG4gICAgICAgICAgICA8c3Ryb25nPlF1aWNrIFRpcDo8L3N0cm9uZz4gS2VlcCBNdXNpYyAmYW1wOyBWaWRlbyBDYWxsIHNsaWNlcyByb3RhdGluZyBxdWlja2x5LCBzd2FwIGdsb3dpbmcgSURMRSBSQU0gYmxvY2tzIGludG8gc3VpdGNhc2VzIGVhcmx5LCBhbmQgdGFwIGdyaW5kaW5nIHJlZCBnZWFycyByaWdodCBhd2F5IVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjdGEtcm93XCI+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tcmV0cnktcGFuaWNcIj5JbnN0YW50IFJldHJ5PC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiBpZD1cImJ0bi1tZW51LXBhbmljXCI+QWxsIFNoaWZ0czwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1yZXRyeS1wYW5pYycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUmV0cnkoKTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1tZW51LXBhbmljJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25DbGlja1NmeCgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TaG93VGl0bGUoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U2VsZWN0ZWRTaGlmdCgpOiBTaGlmdENvbmZpZyB7XG4gICAgcmV0dXJuIFNISUZUUy5maW5kKChzKSA9PiBzLmlkID09PSB0aGlzLnNlbGVjdGVkU2hpZnRJZCkgPz8gU0hJRlRTWzBdO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFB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Q1YsY0FBTSxNQUFNLFVBQVU7QUFDdEIsZUFBTztBQUFBLFVBQ0wsUUFBUSxVQUFVO0FBQUEsVUFDbEIsU0FBUyxLQUFLLE9BQU8sTUFBTTtBQUFBLFVBQzNCLE9BQU8sS0FBSyxNQUFNLEtBQUssU0FBUyxDQUFDO0FBQUEsVUFDakMsV0FBVyxLQUFLLE1BQU0sS0FBSyxhQUFhLEdBQUc7QUFBQSxVQUMzQyxPQUFPLE9BQU8sSUFBSSxZQUFZLElBQUksSUFBSTtBQUFBLFVBQ3RDLGdCQUFnQixLQUFLLE1BQU0sS0FBSyxrQkFBa0IsQ0FBQztBQUFBLFVBQ25ELFNBQVMsTUFBTSxJQUFJLFdBQVcsSUFBSTtBQUFBLFVBQ2xDLFVBQVUsTUFBTSxJQUFJLFNBQVMsU0FBUztBQUFBLFVBQ3RDLFlBQVksS0FBSyxjQUFjO0FBQUEsVUFDL0IsZ0JBQWdCLFFBQVEsS0FBSyxRQUFRO0FBQUEsVUFDckMsZUFBZSxLQUFLLE1BQU0sS0FBSyxpQkFBaUIsQ0FBQztBQUFBLFVBQ2pELGdCQUFnQixLQUFLLHVCQUF1QjtBQUFBLFVBQzVDLGVBQWUsUUFBUSxLQUFLLGFBQWE7QUFBQSxVQUN6QyxRQUFRO0FBQUEsWUFDTixZQUFZLEtBQUssY0FBYztBQUFBLFlBQy9CLFVBQVUsS0FBSyxpQkFBaUI7QUFBQSxZQUNoQyxPQUFPLEtBQUssY0FBYztBQUFBLFlBQzFCLGlCQUFpQixLQUFLLG1CQUFtQjtBQUFBLFVBQzNDO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsa0JBQVUsa0JBQWtCLE9BQU87QUFBQSxNQUNyQztBQUFBLE1BQ0EsUUFBUTtBQUNOLFlBQUksVUFBVSxlQUFlLFdBQVc7QUFDdEMsb0JBQVUsVUFBVSxJQUFJO0FBQ3hCLGtCQUFRLFVBQVU7QUFBQSxRQUNwQjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFNBQVM7QUFDUCxZQUFJLFVBQVUsZUFBZSxVQUFVO0FBQ3JDLGtCQUFRLFFBQVE7QUFDaEIsb0JBQVUsVUFBVSxLQUFLO0FBQUEsUUFDM0I7QUFBQSxNQUNGO0FBQUEsTUFDQSxXQUFXLFVBQVUsR0FBRztBQUN0Qix5QkFBaUI7QUFDakIsZ0JBQVEsUUFBUTtBQUNoQixrQkFBVSxXQUFXLE9BQU87QUFBQSxNQUM5QjtBQUFBLE1BQ0EsaUJBQWlCO0FBQ2YsWUFBSSxVQUFVLEtBQUssZUFBZTtBQUNoQyxvQkFBVSxJQUFJLGVBQWU7QUFBQSxRQUMvQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
