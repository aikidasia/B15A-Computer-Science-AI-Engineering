(() => {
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

  // src/audio.ts
  var OpticsAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.62,
        muteStorageKey: "prism_pulse_muted",
        defaultSfxMinGapMs: 70
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/bgm_prism.mp3",
        bounce: "assets/audio/laser_bounce.wav",
        prism: "assets/audio/prism_tune.wav",
        burst: "assets/audio/data_burst.wav",
        city: "assets/audio/city_lightup.wav",
        leak: "assets/audio/leak_warn.wav",
        click: "assets/audio/ui_click.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playClick() {
      this.mgr.playSfx("click", { volume: 0.45, jitter: 0.05 });
    }
    playBounce() {
      this.mgr.playSfx("bounce", { volume: 0.4, jitter: 0.08, minGapMs: 140 });
    }
    playPrismTune() {
      this.mgr.playSfx("prism", { volume: 0.65, jitter: 0.03, minGapMs: 220 });
    }
    playDataBurst() {
      this.mgr.playSfx("burst", { volume: 0.72, jitter: 0.04, minGapMs: 240 });
    }
    playCityLightup() {
      this.mgr.playSfx("city", { volume: 0.78, minGapMs: 300 });
    }
    playLeakWarn() {
      this.mgr.playSfx("leak", { volume: 0.48, minGapMs: 420 });
    }
    toggleMute() {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/concepts.ts
  var CONCEPTS = {
    tir: {
      id: "tir",
      shortLabel: "Total Internal Reflection",
      title: "Total Internal Reflection (TIR)",
      lead: "Fiber-optic cables trap light inside a hair-thin glass core by turning the outer glass wall into a perfect mirror.",
      howItWorks: "Light travels slower in denser glass (higher refractive index n\u2081) and faster in less-dense glass (lower n\u2082). When the Core has a higher refractive index than the Cladding (n\u2081 > n\u2082), light hitting the wall at a shallow glancing angle bounces 100% back inside instead of escaping!",
      formula: "Required for TIR:  n\u2081 (Core)  >  n\u2082 (Cladding)",
      realWorld: "Over 98% of international internet traffic\u2014video calls, games, and websites\u2014races across the ocean floor inside glass strands no thicker than a human hair using Total Internal Reflection."
    },
    critical_angle: {
      id: "critical_angle",
      shortLabel: "Critical Angle",
      title: "The Critical Angle (\u03B8c)",
      lead: "The Critical Angle is the exact steepness limit that decides whether a laser bounces inside the glass or leaks out.",
      howItWorks: "Measure the angle between the laser beam and a line straight out from the glass wall (called the Normal). If the beam strikes at an angle GREATER than \u03B8c, it reflects cleanly. Making the gap between n\u2081 and n\u2082 larger lowers \u03B8c, giving you a wider safe bounce zone!",
      formula: "\u03B8c = arcsin( n\u2082 / n\u2081 )   \u2022   Bounce if \u03B8_hit > \u03B8c",
      realWorld: "Optical engineers carefully choose glass recipes (like pure silica doped with germanium) to tune the critical angle for both short home fibers and 6,000-kilometer ocean cables."
    },
    bend_loss: {
      id: "bend_loss",
      shortLabel: "Cable Bend Loss",
      title: "Cable Bend Loss (Macrobending)",
      lead: "Bending a glass fiber into a tight kink lets laser light slip straight out of the curve into the ocean!",
      howItWorks: "On a sharp curve, the laser beam hits the outer glass wall much more head-on (a smaller angle than the Critical Angle \u03B8c). Instead of bouncing, the light refracts out through the cladding and weakens your signal.",
      formula: "Safe Curve:  Bend Radius > Minimum Safe Radius",
      realWorld: "Cable-laying ships map underwater mountains and trenches so transoceanic cables sweep in gentle curves, and home fiber installers use curved trays to prevent kinks."
    },
    wdm: {
      id: "wdm",
      shortLabel: "64-Color WDM",
      title: "Wavelength-Division Multiplexing (WDM)",
      lead: "Instead of sending one laser down a fiber, engineers send 64 different rainbow colors down the exact same strand at once!",
      howItWorks: "Different colors of light have slightly different wavelengths and pass right through each other without interfering. A Multiplexer Prism merges many colored lasers into one beam at the start, and a Demultiplexer splits them cleanly back into separate data streams at the destination.",
      formula: "Total Capacity = Channels (up to 64) \xD7 Speed per Color",
      realWorld: "Dense WDM (DWDM) lets a single transoceanic fiber pair carry over 30 to 64 Terabits per second\u2014enough to stream millions of HD movies across the Atlantic simultaneously."
    },
    repeater: {
      id: "repeater",
      shortLabel: "Ocean Repeater",
      title: "Transoceanic Optical Repeater",
      lead: "Even ultra-pure glass slightly dims light over thousands of kilometers, so undersea repeaters boost all 64 colors at once.",
      howItWorks: "Every 60\u2013100 km along the ocean floor, a titanium capsule called an Erbium-Doped Fiber Amplifier (EDFA) uses a tiny pump laser to energize passing light pulses directly\u2014no slow conversion to electricity needed!",
      formula: "Signal Out = Amplified Signal In (All Wavelengths Together)",
      realWorld: "Modern subsea cables carry high-voltage power in a thin copper sleeve to run hundreds of deep-sea optical repeaters 4,000 meters beneath the waves for 25+ years."
    }
  };
  var CONCEPT_ORDER = [
    "tir",
    "critical_angle",
    "bend_loss",
    "wdm",
    "repeater"
  ];
  var MISSIONS = [
    {
      id: 0,
      name: "Mission 1: Trap the Light (TIR)",
      objective: "Set Core (n\u2081) higher than Cladding (n\u2082) to lock Total Internal Reflection, then Send Data Burst.",
      targetTbps: 4,
      initialNCore: 1.42,
      initialNCladding: 1.48,
      initialChannels: 8,
      controlPoints: [
        { id: "tx", nx: 0.12, ny: 0.48, draggable: false, label: "New York TX" },
        { id: "mux", nx: 0.25, ny: 0.48, draggable: false },
        { id: "mid1", nx: 0.42, ny: 0.45, draggable: true, label: "Cable Buoy A" },
        { id: "mid2", nx: 0.62, ny: 0.5, draggable: true, label: "Cable Buoy B" },
        { id: "demux", nx: 0.78, ny: 0.48, draggable: false }
      ],
      prismStart: { x: 0.25, y: 0.48 },
      prismTarget: { x: 0.25, y: 0.48 },
      repeaterPos: { x: 0.52, y: 0.47 },
      introConcept: "tir",
      requirePrism: false,
      requireRepeater: false
    },
    {
      id: 1,
      name: "Mission 2: Smooth Cable Bends",
      objective: "Drag the glowing ocean Cable Buoys to straighten the sharp kink and stop Bend Loss!",
      targetTbps: 8,
      initialNCore: 1.54,
      initialNCladding: 1.44,
      initialChannels: 16,
      controlPoints: [
        { id: "tx", nx: 0.12, ny: 0.48, draggable: false, label: "New York TX" },
        { id: "mux", nx: 0.25, ny: 0.48, draggable: false },
        { id: "mid1", nx: 0.45, ny: 0.2, draggable: true, label: "Cable Buoy A" },
        { id: "mid2", nx: 0.56, ny: 0.78, draggable: true, label: "Cable Buoy B" },
        { id: "demux", nx: 0.78, ny: 0.48, draggable: false }
      ],
      prismStart: { x: 0.25, y: 0.48 },
      prismTarget: { x: 0.25, y: 0.48 },
      repeaterPos: { x: 0.51, y: 0.48 },
      introConcept: "bend_loss",
      requirePrism: false,
      requireRepeater: false
    },
    {
      id: 2,
      name: "Mission 3: Rainbow Prism (WDM)",
      objective: "Drag the Wavelength Filter Prism onto the glowing MUX target ring to combine 16 rainbow channels!",
      targetTbps: 12,
      initialNCore: 1.56,
      initialNCladding: 1.43,
      initialChannels: 16,
      controlPoints: [
        { id: "tx", nx: 0.12, ny: 0.48, draggable: false, label: "New York TX" },
        { id: "mux", nx: 0.25, ny: 0.48, draggable: false },
        { id: "mid1", nx: 0.43, ny: 0.44, draggable: true, label: "Cable Buoy A" },
        { id: "mid2", nx: 0.61, ny: 0.51, draggable: true, label: "Cable Buoy B" },
        { id: "demux", nx: 0.78, ny: 0.48, draggable: false }
      ],
      prismStart: { x: 0.25, y: 0.23 },
      prismTarget: { x: 0.25, y: 0.48 },
      repeaterPos: { x: 0.52, y: 0.47 },
      introConcept: "wdm",
      requirePrism: true,
      requireRepeater: false
    },
    {
      id: 3,
      name: "Mission 4: 64-Ch Ocean Backbone",
      objective: "Tune glass TIR, smooth the kink, align the Prism, route through the Repeater, and send a 64-Channel burst!",
      targetTbps: 48,
      initialNCore: 1.45,
      initialNCladding: 1.48,
      initialChannels: 64,
      controlPoints: [
        { id: "tx", nx: 0.12, ny: 0.48, draggable: false, label: "New York TX" },
        { id: "mux", nx: 0.25, ny: 0.48, draggable: false },
        { id: "mid1", nx: 0.41, ny: 0.22, draggable: true, label: "Cable Buoy A" },
        { id: "mid2", nx: 0.62, ny: 0.74, draggable: true, label: "Cable Buoy B" },
        { id: "demux", nx: 0.78, ny: 0.48, draggable: false }
      ],
      prismStart: { x: 0.25, y: 0.72 },
      prismTarget: { x: 0.25, y: 0.48 },
      repeaterPos: { x: 0.52, y: 0.48 },
      introConcept: "repeater",
      requirePrism: true,
      requireRepeater: true
    },
    {
      id: 4,
      name: "Free Sandbox Lab",
      objective: "Experiment freely with refractive indices, bend losses, the filter prism, and 64-channel WDM bursts!",
      targetTbps: 0,
      initialNCore: 1.58,
      initialNCladding: 1.42,
      initialChannels: 64,
      controlPoints: [
        { id: "tx", nx: 0.12, ny: 0.48, draggable: false, label: "New York TX" },
        { id: "mux", nx: 0.25, ny: 0.48, draggable: false },
        { id: "mid1", nx: 0.43, ny: 0.43, draggable: true, label: "Cable Buoy A" },
        { id: "mid2", nx: 0.61, ny: 0.52, draggable: true, label: "Cable Buoy B" },
        { id: "demux", nx: 0.78, ny: 0.48, draggable: false }
      ],
      prismStart: { x: 0.25, y: 0.48 },
      prismTarget: { x: 0.25, y: 0.48 },
      repeaterPos: { x: 0.52, y: 0.48 },
      introConcept: "tir",
      requirePrism: false,
      requireRepeater: false
    }
  ];
  var RAINBOW_SPECTRUM = [
    "#ff4d6d",
    // 1565 nm Red
    "#ff9f1c",
    // 1558 nm Amber
    "#ffe66d",
    // 1552 nm Gold
    "#34f5a8",
    // 1546 nm Emerald
    "#38e8ff",
    // 1540 nm Cyan
    "#5e8bff",
    // 1534 nm Cobalt
    "#c77dff"
    // 1528 nm Violet
  ];

  // src/physics.ts
  function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return {
      x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
      y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
    };
  }
  function sampleFiberSpline(controlPoints, width, height, samplesPerSeg = 26) {
    const pts = controlPoints.slice(1).map((cp) => ({
      x: cp.nx * width,
      y: cp.ny * height
    }));
    if (pts.length < 2) return [];
    const raw = [];
    const segCount = pts.length - 1;
    for (let i = 0; i < segCount; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const steps = i === segCount - 1 ? samplesPerSeg : samplesPerSeg;
      for (let s = 0; s < steps; s++) {
        if (i > 0 && s === 0) continue;
        const u = s / (steps - 1);
        raw.push(catmullRom(p0, p1, p2, p3, u));
      }
    }
    const samples = [];
    const n = raw.length;
    for (let i = 0; i < n; i++) {
      const prev = raw[Math.max(0, i - 1)];
      const curr = raw[i];
      const next = raw[Math.min(n - 1, i + 1)];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const tx = dx / len;
      const ty = dy / len;
      const nx = -ty;
      const ny = tx;
      let curvature = 0;
      if (i > 1 && i < n - 2) {
        const a = raw[i - 2];
        const b = raw[i];
        const c = raw[i + 2];
        const v1x = b.x - a.x;
        const v1y = b.y - a.y;
        const v2x = c.x - b.x;
        const v2y = c.y - b.y;
        const l1 = Math.hypot(v1x, v1y) || 1;
        const l2 = Math.hypot(v2x, v2y) || 1;
        const cross = (v1x * v2y - v1y * v2x) / (l1 * l2);
        const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
        const dTheta = Math.acos(dot);
        const ds = 0.5 * (l1 + l2);
        curvature = ds > 0.5 ? Math.sign(cross || 1) * dTheta / ds : 0;
      }
      samples.push({
        x: curr.x,
        y: curr.y,
        tx,
        ty,
        nx,
        ny,
        curvature,
        t: n > 1 ? i / (n - 1) : 0
      });
    }
    return samples;
  }
  function evaluateOpticsPhysics(nCore, nCladding, channels, controlPoints, prism, repeater, width, height) {
    const spline = sampleFiberSpline(controlPoints, width, height, 28);
    const deltaN = nCore - nCladding;
    let criticalAngleDeg = null;
    if (nCore > nCladding + 1e-4) {
      const ratio = Math.min(1, Math.max(0, nCladding / nCore));
      criticalAngleDeg = Math.asin(ratio) * 180 / Math.PI;
    }
    const baseIncidenceDeg = 78.5;
    const tirActive = criticalAngleDeg !== null && baseIncidenceDeg > criticalAngleDeg;
    const numericalAperture = nCore > nCladding ? Math.sqrt(Math.max(0, nCore * nCore - nCladding * nCladding)) : 0;
    const refSpan = Math.max(320, Math.min(width, height * 1.45));
    const confinementBonus = Math.min(1.35, 0.75 + Math.max(0, deltaN) * 3);
    const safeCurvature = 2.15 / refSpan * confinementBonus;
    let maxCurvature = 0;
    let bendLossAccum = 0;
    const leakPoints = [];
    for (let i = 4; i < spline.length - 4; i++) {
      const s = spline[i];
      const absK = Math.abs(s.curvature);
      if (absK > maxCurvature) maxCurvature = absK;
      if (absK > safeCurvature) {
        const excess = (absK - safeCurvature) / (safeCurvature * 1.35);
        const severity = Math.min(1, excess);
        bendLossAccum += severity * 0.042;
        const prevK = Math.abs(spline[i - 1].curvature);
        const nextK = Math.abs(spline[i + 1].curvature);
        if (absK >= prevK && absK >= nextK && severity > 0.14) {
          const outSign = s.curvature >= 0 ? -1 : 1;
          leakPoints.push({
            x: s.x,
            y: s.y,
            dirX: s.nx * outSign * 0.75 + s.tx * 0.66,
            dirY: s.ny * outSign * 0.75 + s.ty * 0.66,
            severity,
            curveRadiusPx: absK > 1e-4 ? 1 / absK : 9999
          });
        }
      }
    }
    const bendLossRatio = Math.min(0.92, bendLossAccum);
    const px = prism.nx * width;
    const py = prism.ny * height;
    const tx = prism.targetNx * width;
    const ty = prism.targetNy * height;
    const prismDist = Math.hypot(px - tx, py - ty);
    const snapRadius = Math.max(36, Math.min(width, height) * 0.06);
    const falloffRadius = Math.max(130, Math.min(width, height) * 0.22);
    let prismEfficiency = 1;
    if (prismDist <= snapRadius) {
      prismEfficiency = 1;
      prism.aligned = true;
    } else {
      prism.aligned = false;
      prismEfficiency = Math.max(0.08, 1 - (prismDist - snapRadius) / falloffRadius);
    }
    prism.couplingEfficiency = prismEfficiency;
    const rx = repeater.nx * width;
    const ry = repeater.ny * height;
    let minRepeaterDist = Infinity;
    for (let i = 0; i < spline.length; i += 2) {
      const d = Math.hypot(spline[i].x - rx, spline[i].y - ry);
      if (d < minRepeaterDist) minRepeaterDist = d;
    }
    const repeaterRadius = Math.max(44, Math.min(width, height) * 0.075);
    const repeaterBoosted = minRepeaterDist <= repeaterRadius;
    repeater.active = repeaterBoosted;
    repeater.boostAmount = repeaterBoosted ? 1 : 0;
    let signalStrength = 0;
    if (tirActive) {
      const distanceFactor = repeaterBoosted ? 1 : 0.68;
      const tirMargin = criticalAngleDeg !== null ? Math.min(1, (baseIncidenceDeg - criticalAngleDeg) / 8 + 0.45) : 0;
      signalStrength = Math.max(
        0.04,
        Math.min(1, distanceFactor * tirMargin * (1 - bendLossRatio) * prismEfficiency)
      );
    } else {
      signalStrength = 0.04;
    }
    const throughputTbps = tirActive ? Number((channels * signalStrength).toFixed(1)) : 0;
    const bendAngleDrop = Math.min(26, bendLossRatio * 30);
    const incidenceAngleDeg = Math.max(42, baseIncidenceDeg - bendAngleDrop);
    return {
      nCore,
      nCladding,
      criticalAngleDeg,
      incidenceAngleDeg,
      tirActive,
      numericalAperture,
      bendLossRatio,
      maxCurvature,
      prismEfficiency,
      repeaterBoosted,
      signalStrength,
      throughputTbps,
      leakPoints,
      spline
    };
  }

  // src/renderer.ts
  function loadRenderAssets() {
    const load = (src) => {
      const img = new Image();
      img.src = src;
      return img;
    };
    return {
      bgMap: load("assets/bg_ocean_map.png"),
      prism: load("assets/prism.png"),
      repeater: load("assets/repeater.png"),
      city: load("assets/city_node.png")
    };
  }
  var OpticsRenderer = class {
    assets;
    constructor(assets) {
      this.assets = assets;
    }
    render(ctx, state) {
      const { width, height, physics, time } = state;
      ctx.save();
      this.drawBackdrop(ctx, width, height, time);
      this.drawTransmitterBeams(ctx, state);
      this.drawGlassFiber(ctx, state);
      this.drawDemuxBeams(ctx, state);
      this.drawRepeater(ctx, state);
      this.drawPrism(ctx, state);
      this.drawControlPoints(ctx, state);
      this.drawCities(ctx, state);
      this.drawDataPulses(ctx, state);
      this.drawParticles(ctx, state);
      this.drawCallouts(ctx, state);
      if (state.isPlaying && width >= 540 && height >= 430) {
        this.drawTirMicroscope(ctx, width, height, physics, time);
      }
      ctx.restore();
    }
    drawBackdrop(ctx, w, h, time) {
      ctx.fillStyle = "#040914";
      ctx.fillRect(0, 0, w, h);
      const img = this.assets.bgMap;
      if (img.complete && img.naturalWidth > 0) {
        const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        const dx = (w - dw) * 0.5;
        const dy = (h - dh) * 0.5;
        ctx.globalAlpha = 0.86;
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.globalAlpha = 1;
      }
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.2, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      vig.addColorStop(0, "rgba(5, 14, 30, 0.14)");
      vig.addColorStop(1, "rgba(3, 7, 16, 0.72)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(56, 232, 255, 0.05)";
      ctx.lineWidth = 1;
      const rBase = time * 24 % 180 + 60;
      ctx.beginPath();
      ctx.arc(w * 0.52, h * 0.48, rBase, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawTransmitterBeams(ctx, state) {
      const { width, height, controlPoints, prism, channels, time } = state;
      const txPt = controlPoints[0];
      const muxPt = controlPoints[1];
      if (!txPt || !muxPt) return;
      const txX = txPt.nx * width;
      const txY = txPt.ny * height;
      const prismX = prism.nx * width;
      const prismY = prism.ny * height;
      const muxX = muxPt.nx * width;
      const muxY = muxPt.ny * height;
      const visibleColors = channels === 1 ? [RAINBOW_SPECTRUM[4]] : RAINBOW_SPECTRUM.slice(0, channels >= 16 ? 7 : 5);
      const spread = Math.min(54, height * 0.085);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      visibleColors.forEach((color, idx) => {
        const frac = visibleColors.length === 1 ? 0 : idx / (visibleColors.length - 1) - 0.5;
        const startY = txY + frac * spread;
        const hitY = prismY + frac * (spread * 0.35);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.6;
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.moveTo(txX, startY);
        ctx.lineTo(prismX, hitY);
        ctx.stroke();
        ctx.lineWidth = 7;
        ctx.globalAlpha = 0.2;
        ctx.stroke();
        ctx.globalAlpha = prism.aligned ? 0.85 : 0.42;
        ctx.lineWidth = prism.aligned ? 2.4 : 2;
        ctx.beginPath();
        ctx.moveTo(prismX, hitY);
        if (prism.aligned) {
          ctx.lineTo(muxX, muxY);
        } else {
          const missX = prismX + Math.min(110, width * 0.12);
          const missY = hitY + frac * 68 + Math.sin(time * 2 + idx) * 4;
          ctx.lineTo(missX, missY);
        }
        ctx.stroke();
      });
      ctx.restore();
    }
    drawGlassFiber(ctx, state) {
      const { physics, channels, time } = state;
      const spline = physics.spline;
      if (spline.length < 2) return;
      const claddingWidth = 22 + (physics.nCladding - 1.25) * 14;
      const coreWidth = 10 + (physics.nCore - 1.3) * 12;
      const tracePath = () => {
        ctx.beginPath();
        ctx.moveTo(spline[0].x, spline[0].y);
        for (let i = 1; i < spline.length; i++) {
          ctx.lineTo(spline[i].x, spline[i].y);
        }
      };
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      tracePath();
      ctx.strokeStyle = physics.tirActive ? "rgba(56, 232, 255, 0.14)" : "rgba(255, 93, 115, 0.16)";
      ctx.lineWidth = claddingWidth + 16;
      ctx.stroke();
      tracePath();
      ctx.strokeStyle = "rgba(110, 175, 255, 0.26)";
      ctx.lineWidth = claddingWidth;
      ctx.stroke();
      tracePath();
      ctx.strokeStyle = "rgba(170, 226, 255, 0.45)";
      ctx.lineWidth = claddingWidth;
      ctx.globalAlpha = 0.22;
      ctx.stroke();
      ctx.globalAlpha = 1;
      tracePath();
      ctx.strokeStyle = physics.tirActive ? "rgba(18, 54, 96, 0.85)" : "rgba(65, 20, 36, 0.78)";
      ctx.lineWidth = coreWidth;
      ctx.stroke();
      tracePath();
      ctx.strokeStyle = "rgba(210, 245, 255, 0.35)";
      ctx.lineWidth = Math.max(2, coreWidth * 0.25);
      ctx.stroke();
      const bounceHalfAmp = Math.max(3.5, coreWidth * 0.44);
      const visibleRays = channels === 1 ? 1 : channels >= 64 ? 5 : 3;
      ctx.globalCompositeOperation = "lighter";
      for (let r = 0; r < visibleRays; r++) {
        const color = visibleRays === 1 ? "#38e8ff" : RAINBOW_SPECTRUM[Math.floor(r / visibleRays * RAINBOW_SPECTRUM.length)];
        const phaseOffset = r * 1.15 - time * 5.2;
        ctx.strokeStyle = color;
        ctx.lineWidth = visibleRays === 1 ? 2.4 : 1.7;
        ctx.globalAlpha = physics.tirActive ? 0.65 * Math.max(0.25, physics.prismEfficiency) : 0.22;
        ctx.beginPath();
        let started = false;
        const maxIndex = physics.tirActive ? spline.length : Math.min(spline.length, 16);
        for (let i = 0; i < maxIndex; i++) {
          const s = spline[i];
          const freq = 0.48;
          const tri = 2 / Math.PI * Math.asin(Math.sin(i * freq + phaseOffset));
          const offset = tri * bounceHalfAmp;
          const bx = s.x + s.nx * offset;
          const by = s.y + s.ny * offset;
          if (!started) {
            ctx.moveTo(bx, by);
            started = true;
          } else {
            ctx.lineTo(bx, by);
          }
        }
        ctx.stroke();
      }
      if (!physics.tirActive && spline.length > 10) {
        for (let i = 3; i < 18; i += 3) {
          const s = spline[i];
          const side = i % 2 === 0 ? 1 : -1;
          const rayLen = 48 + Math.sin(time * 6 + i) * 10;
          const ex = s.x + (s.nx * side * 0.8 + s.tx * 0.6) * rayLen;
          const ey = s.y + (s.ny * side * 0.8 + s.ty * 0.6) * rayLen;
          const grad = ctx.createLinearGradient(s.x, s.y, ex, ey);
          grad.addColorStop(0, "rgba(255, 93, 115, 0.9)");
          grad.addColorStop(1, "rgba(255, 93, 115, 0)");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.4;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      }
      for (const leak of physics.leakPoints) {
        const rayCount = 4;
        for (let k = 0; k < rayCount; k++) {
          const spreadAngle = (k - (rayCount - 1) / 2) * 0.16;
          const cos = Math.cos(spreadAngle);
          const sin = Math.sin(spreadAngle);
          const dx = leak.dirX * cos - leak.dirY * sin;
          const dy = leak.dirX * sin + leak.dirY * cos;
          const len = 36 + leak.severity * 42 + Math.sin(time * 8 + k) * 6;
          const ex = leak.x + dx * len;
          const ey = leak.y + dy * len;
          const grad = ctx.createLinearGradient(leak.x, leak.y, ex, ey);
          grad.addColorStop(0, RAINBOW_SPECTRUM[k % RAINBOW_SPECTRUM.length]);
          grad.addColorStop(1, "rgba(255, 93, 115, 0)");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.5;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.moveTo(leak.x, leak.y);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      }
      ctx.restore();
      if (!physics.tirActive && spline.length > 16) {
        const s = spline[Math.floor(spline.length * 0.28)];
        this.drawWarningTag(ctx, s.x, s.y + 42, "TIR Lost: Raise Core n1 > n2");
      } else if (physics.leakPoints.length > 0) {
        const worst = physics.leakPoints.reduce((a, b) => b.severity > a.severity ? b : a, physics.leakPoints[0]);
        this.drawWarningTag(ctx, worst.x, worst.y - 34, "Tight Bend Loss! Smooth Curve");
      }
    }
    drawWarningTag(ctx, x, y, text) {
      ctx.save();
      ctx.font = '700 12px "ChakraPetch", sans-serif';
      const w = ctx.measureText(text).width + 18;
      const h = 24;
      const rx = Math.max(12, Math.min(ctx.canvas.clientWidth - w - 12, x - w / 2));
      const ry = Math.max(76, y - h / 2);
      ctx.fillStyle = "rgba(42, 10, 22, 0.9)";
      ctx.strokeStyle = "#ff5d73";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(rx, ry, w, h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffd4dc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, rx + w / 2, ry + h / 2 + 0.5);
      ctx.restore();
    }
    drawDemuxBeams(ctx, state) {
      const { width, height, controlPoints, cities, physics } = state;
      const demux = controlPoints[controlPoints.length - 1];
      if (!demux) return;
      const dx = demux.nx * width;
      const dy = demux.ny * height;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const city of cities) {
        const cx = city.nx * width;
        const cy = city.ny * height;
        ctx.strokeStyle = "rgba(110, 175, 255, 0.25)";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.lineTo(cx, cy);
        ctx.stroke();
        if (physics.tirActive && physics.signalStrength > 0.1) {
          ctx.strokeStyle = city.channelColor;
          ctx.lineWidth = 2.6 + city.litAmount * 1.8;
          ctx.globalAlpha = 0.25 + physics.signalStrength * 0.65;
          ctx.beginPath();
          ctx.moveTo(dx, dy);
          ctx.lineTo(cx, cy);
          ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(14, 34, 66, 0.92)";
      ctx.strokeStyle = "#38e8ff";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(dx, dy - 14);
      ctx.lineTo(dx + 14, dy);
      ctx.lineTo(dx, dy + 14);
      ctx.lineTo(dx - 14, dy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 11px "SpaceMono", monospace';
      ctx.fillStyle = "#9ab8d6";
      ctx.textAlign = "center";
      ctx.fillText("DEMUX", dx, dy + 28);
      ctx.restore();
    }
    drawRepeater(ctx, state) {
      const { width, height, repeater, time } = state;
      const x = repeater.nx * width;
      const y = repeater.ny * height;
      const img = this.assets.repeater;
      ctx.save();
      if (repeater.active) {
        const pulseR = 38 + Math.sin(time * 5) * 5 + repeater.pulseGlow * 18;
        const grad = ctx.createRadialGradient(x, y, 8, x, y, pulseR);
        grad.addColorStop(0, "rgba(52, 245, 168, 0.45)");
        grad.addColorStop(1, "rgba(52, 245, 168, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, pulseR, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = "rgba(255, 209, 102, 0.42)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(x, y, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const drawW = 74;
      const drawH = 37;
      if (img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, x - drawW / 2, y - drawH / 2, drawW, drawH);
      } else {
        ctx.fillStyle = "#143055";
        ctx.strokeStyle = "#38e8ff";
        ctx.fillRect(x - 32, y - 14, 64, 28);
        ctx.strokeRect(x - 32, y - 14, 64, 28);
      }
      ctx.font = '700 11px "ChakraPetch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = repeater.active ? "#34f5a8" : "#ffd166";
      ctx.fillText(repeater.active ? "REPEATER BOOST ON" : "OCEAN REPEATER", x, y + 31);
      ctx.restore();
    }
    drawPrism(ctx, state) {
      const { width, height, prism, time, draggingId, hoveredId } = state;
      const tx = prism.targetNx * width;
      const ty = prism.targetNy * height;
      const px = prism.nx * width;
      const py = prism.ny * height;
      ctx.save();
      if (!prism.aligned) {
        const pulse = 32 + Math.sin(time * 5.5) * 4;
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(tx, ty, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 11px "ChakraPetch", sans-serif';
        ctx.fillStyle = "#ffd166";
        ctx.textAlign = "center";
        ctx.fillText("DROP PRISM HERE", tx, ty + pulse + 14);
      }
      const isActive = draggingId === "prism" || hoveredId === "prism";
      const haloR = isActive ? 44 : 36;
      const grad = ctx.createRadialGradient(px, py, 6, px, py, haloR);
      grad.addColorStop(
        0,
        prism.aligned ? "rgba(56, 232, 255, 0.45)" : "rgba(255, 209, 102, 0.42)"
      );
      grad.addColorStop(1, "rgba(56, 232, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, haloR, 0, Math.PI * 2);
      ctx.fill();
      const size = isActive ? 68 : 62;
      const img = this.assets.prism;
      if (img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, px - size / 2, py - size / 2, size, size);
      } else {
        ctx.fillStyle = "rgba(56, 232, 255, 0.4)";
        ctx.beginPath();
        ctx.arc(px, py, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.font = '700 11px "ChakraPetch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = prism.aligned ? "#38e8ff" : "#ffd166";
      ctx.fillText(prism.aligned ? "WDM PRISM (LOCKED)" : "DRAG FILTER PRISM", px, py - size / 2 - 8);
      ctx.restore();
    }
    drawControlPoints(ctx, state) {
      const { width, height, controlPoints, draggingId, hoveredId, time } = state;
      ctx.save();
      for (const cp of controlPoints) {
        if (!cp.draggable) continue;
        const x = cp.nx * width;
        const y = cp.ny * height;
        const active = draggingId === cp.id || hoveredId === cp.id;
        const r = active ? 16 : 13;
        ctx.strokeStyle = active ? "#ffffff" : "rgba(56, 232, 255, 0.72)";
        ctx.lineWidth = active ? 2.5 : 1.8;
        ctx.beginPath();
        ctx.arc(x, y, r + 4 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
        ctx.stroke();
        const grad = ctx.createRadialGradient(x - 3, y - 3, 2, x, y, r);
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.5, "#38e8ff");
        grad.addColorStop(1, "#0b2545");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        if (cp.label) {
          ctx.font = '700 11px "ChakraPetch", sans-serif';
          ctx.fillStyle = "rgba(215, 236, 255, 0.85)";
          ctx.textAlign = "center";
          ctx.fillText(cp.label, x, y + r + 16);
        }
      }
      ctx.restore();
    }
    drawCities(ctx, state) {
      const { width, height, controlPoints, cities, time } = state;
      const img = this.assets.city;
      const citySize = Math.min(54, Math.max(34, Math.round(height * 0.082)));
      const tx = controlPoints[0];
      if (tx) {
        const x = tx.nx * width;
        const y = tx.ny * height;
        this.drawCitySprite(ctx, img, x, y, citySize + 2, 0.85, "#38e8ff", "NEW YORK TX", "Laser Hub", time, 0);
      }
      for (const city of cities) {
        const x = city.nx * width;
        const y = city.ny * height;
        const sub = city.receivedTbps > 0 ? `${city.receivedTbps.toFixed(1)} Tbps` : "Awaiting Pulse";
        this.drawCitySprite(
          ctx,
          img,
          x,
          y,
          citySize,
          city.litAmount,
          city.channelColor,
          city.name.toUpperCase(),
          sub,
          time,
          city.pulseFlash
        );
      }
    }
    drawCitySprite(ctx, img, x, y, size, litAmount, accentColor, title, subtitle, time, pulseFlash) {
      ctx.save();
      if (litAmount > 0.05 || pulseFlash > 0.05) {
        const r = size * (0.85 + litAmount * 0.4 + pulseFlash * 0.7);
        const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
        grad.addColorStop(0, accentColor);
        grad.addColorStop(0.45, "rgba(56, 232, 255, 0.25)");
        grad.addColorStop(1, "rgba(56, 232, 255, 0)");
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.min(1, 0.35 + litAmount * 0.65);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
      }
      if (pulseFlash > 0.02) {
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 2.2;
        ctx.globalAlpha = pulseFlash;
        ctx.beginPath();
        ctx.arc(x, y, size * 0.55 + (1 - pulseFlash) * 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
      } else {
        ctx.fillStyle = "#122645";
        ctx.beginPath();
        ctx.arc(x, y, size * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = litAmount > 0.2 ? "#ffffff" : accentColor;
      ctx.beginPath();
      ctx.arc(x, y, 4 + Math.sin(time * 4) * 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 12px "ChakraPetch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "rgba(0,0,0,0.9)";
      ctx.shadowBlur = 4;
      ctx.fillText(title, x, y + size / 2 + 13);
      ctx.font = '400 11px "SpaceMono", monospace';
      ctx.fillStyle = litAmount > 0.2 ? "#34f5a8" : "#9ab8d6";
      ctx.fillText(subtitle, x, y + size / 2 + 26);
      ctx.restore();
    }
    drawDataPulses(ctx, state) {
      const { physics, pulses } = state;
      const spline = physics.spline;
      if (spline.length < 2 || pulses.length === 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const p of pulses) {
        const idxFloat = Math.max(0, Math.min(spline.length - 1, p.t * (spline.length - 1)));
        const idx = Math.floor(idxFloat);
        const nextIdx = Math.min(spline.length - 1, idx + 1);
        const frac = idxFloat - idx;
        const s0 = spline[idx];
        const s1 = spline[nextIdx];
        const x = s0.x + (s1.x - s0.x) * frac;
        const y = s0.y + (s1.y - s0.y) * frac;
        const trailSteps = 8;
        for (let k = 0; k < trailSteps; k++) {
          const ti = Math.max(0, idx - k);
          const ts = spline[ti];
          const alpha = (1 - k / trailSteps) * 0.75 * p.strength;
          const color = p.colors[k % p.colors.length];
          ctx.fillStyle = color;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(ts.x, ts.y, 7 + (1 - k / trailSteps) * 8, 0, Math.PI * 2);
          ctx.fill();
        }
        const grad = ctx.createRadialGradient(x, y, 2, x, y, 22);
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.45, p.colors[0] || "#38e8ff");
        grad.addColorStop(1, "rgba(56, 232, 255, 0)");
        ctx.globalAlpha = Math.max(0.25, p.strength);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawParticles(ctx, state) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const pt of state.leakParticles) {
        const a = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = a * 0.85;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const fw of state.fireworks) {
        const a = Math.max(0, fw.life / fw.maxLife);
        ctx.fillStyle = fw.color;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(fw.x, fw.y, 3.2 * a + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawCallouts(ctx, state) {
      ctx.save();
      ctx.font = '700 15px "SpaceMono", monospace';
      ctx.textAlign = "center";
      for (const c of state.callouts) {
        const a = Math.min(1, c.life / (c.maxLife * 0.4));
        ctx.globalAlpha = a;
        ctx.fillStyle = c.color;
        ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
        ctx.shadowBlur = 5;
        ctx.fillText(c.text, c.x, c.y);
      }
      ctx.restore();
    }
    /**
     * Compact Live TIR Angle Microscope Inset:
     * Visualizes the core-cladding glass boundary, the dashed Normal line,
     * the Critical Angle θc zone, and the live bouncing/leaking laser ray.
     */
    drawTirMicroscope(ctx, w, _h, physics, time) {
      const boxW = 200;
      const boxH = 104;
      const x = w - boxW - 16;
      const y = 66;
      ctx.save();
      ctx.fillStyle = "rgba(7, 16, 32, 0.86)";
      ctx.strokeStyle = physics.tirActive ? "rgba(56, 232, 255, 0.45)" : "rgba(255, 93, 115, 0.65)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(x, y, boxW, boxH, 12);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 10px "SpaceMono", monospace';
      ctx.fillStyle = "#9ab8d6";
      ctx.textAlign = "left";
      ctx.fillText("GLASS WALL MICROSCOPE", x + 10, y + 16);
      const wallY = y + 56;
      ctx.fillStyle = "rgba(130, 175, 255, 0.14)";
      ctx.fillRect(x + 8, y + 24, boxW - 16, wallY - (y + 24));
      ctx.fillStyle = "rgba(56, 232, 255, 0.12)";
      ctx.fillRect(x + 8, wallY, boxW - 16, y + boxH - 8 - wallY);
      ctx.strokeStyle = "rgba(180, 235, 255, 0.65)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + 8, wallY);
      ctx.lineTo(x + boxW - 8, wallY);
      ctx.stroke();
      ctx.font = '400 10px "SpaceMono", monospace';
      ctx.fillStyle = "#a78bfa";
      ctx.fillText(`Clad n2=${physics.nCladding.toFixed(2)}`, x + 12, y + 36);
      ctx.fillStyle = "#38e8ff";
      ctx.fillText(`Core n1=${physics.nCore.toFixed(2)}`, x + 12, y + boxH - 13);
      const hitX = x + boxW * 0.56;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hitX, y + 26);
      ctx.lineTo(hitX, y + boxH - 10);
      ctx.stroke();
      ctx.setLineDash([]);
      const incRad = physics.incidenceAngleDeg * Math.PI / 180;
      const rayLen = 46;
      const startX = hitX - Math.sin(incRad) * rayLen;
      const startY = wallY + Math.cos(incRad) * rayLen;
      ctx.strokeStyle = "#38e8ff";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(hitX, wallY);
      ctx.stroke();
      if (physics.tirActive) {
        const endX = hitX + Math.sin(incRad) * rayLen;
        const endY = wallY + Math.cos(incRad) * rayLen;
        ctx.strokeStyle = "#34f5a8";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(hitX, wallY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(hitX, wallY, 2.5 + Math.sin(time * 7) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const leakX = hitX + Math.sin(incRad * 0.65) * 38;
        const leakY = wallY - Math.cos(incRad * 0.65) * 32;
        ctx.strokeStyle = "#ff5d73";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(hitX, wallY);
        ctx.lineTo(leakX, leakY);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  // src/main.ts
  var PrismPulseGame = class {
    canvas;
    ctx;
    renderer;
    audio;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    paused = false;
    rafId = 0;
    lastTs = 0;
    screen = "title";
    missionIndex = 0;
    nCore = 1.54;
    nCladding = 1.44;
    channels = 8;
    controlPoints = [];
    prism = {
      nx: 0.25,
      ny: 0.48,
      targetNx: 0.25,
      targetNy: 0.48,
      aligned: true,
      couplingEfficiency: 1
    };
    repeater = {
      nx: 0.52,
      ny: 0.48,
      active: true,
      boostAmount: 1,
      pulseGlow: 0
    };
    cities = [];
    physics;
    pulses = [];
    nextPulseId = 1;
    leakParticles = [];
    fireworks = [];
    callouts = [];
    draggingId = null;
    hoveredId = null;
    score = 0;
    burstsDelivered = 0;
    missionCompleted = false;
    tutorialActive = true;
    tutorialStep = 0;
    // 0: TIR, 1: Bend, 2: Prism, 3: Burst, 4: Done
    seenConcepts = /* @__PURE__ */ new Set();
    leakSoundCooldown = 0;
    demoPulseTimer = 0;
    // Cached DOM references
    titleOverlay;
    topHud;
    bottomDock;
    tutorialBanner;
    tutStepTag;
    tutText;
    missionSelect;
    hudThroughput;
    hudSignal;
    hudCities;
    sliderNCore;
    sliderNClad;
    valNCore;
    valNClad;
    valCritical;
    valTirStatus;
    valChannels;
    chButtons;
    btnMute;
    conceptModal;
    guideTabs;
    modalBadge;
    modalTitle;
    modalLead;
    modalHow;
    modalFormula;
    modalRealworld;
    missionToast;
    toastTitle;
    toastDesc;
    btnNextMission;
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      const ctx = this.canvas.getContext("2d");
      if (!ctx) throw new Error("Could not acquire 2D canvas context");
      this.ctx = ctx;
      this.renderer = new OpticsRenderer(loadRenderAssets());
      this.audio = new OpticsAudio();
      this.bindDom();
      this.initCities();
      this.loadMission(0, false);
      this.resize();
      this.bindEvents();
      this.registerWindowHandle();
      void this.audio.init();
      this.lastTs = performance.now();
      this.loop(this.lastTs);
    }
    bindDom() {
      this.titleOverlay = document.getElementById("title-overlay");
      this.topHud = document.getElementById("top-hud");
      this.bottomDock = document.getElementById("bottom-dock");
      this.tutorialBanner = document.getElementById("tutorial-banner");
      this.tutStepTag = document.getElementById("tut-step-tag");
      this.tutText = document.getElementById("tut-text");
      this.missionSelect = document.getElementById("mission-select");
      this.hudThroughput = document.getElementById("hud-throughput");
      this.hudSignal = document.getElementById("hud-signal");
      this.hudCities = document.getElementById("hud-cities");
      this.sliderNCore = document.getElementById("slider-ncore");
      this.sliderNClad = document.getElementById("slider-nclad");
      this.valNCore = document.getElementById("val-ncore");
      this.valNClad = document.getElementById("val-nclad");
      this.valCritical = document.getElementById("val-critical");
      this.valTirStatus = document.getElementById("val-tir-status");
      this.valChannels = document.getElementById("val-channels");
      this.chButtons = document.querySelectorAll(".ch-btn");
      this.btnMute = document.getElementById("btn-mute");
      this.conceptModal = document.getElementById("concept-modal");
      this.guideTabs = document.getElementById("guide-tabs");
      this.modalBadge = document.getElementById("modal-badge");
      this.modalTitle = document.getElementById("modal-title");
      this.modalLead = document.getElementById("modal-lead");
      this.modalHow = document.getElementById("modal-how");
      this.modalFormula = document.getElementById("modal-formula");
      this.modalRealworld = document.getElementById("modal-realworld");
      this.missionToast = document.getElementById("mission-toast");
      this.toastTitle = document.getElementById("toast-title");
      this.toastDesc = document.getElementById("toast-desc");
      this.btnNextMission = document.getElementById("btn-next-mission");
    }
    initCities() {
      this.cities = [
        {
          id: "london",
          name: "London",
          region: "UK",
          nx: 0.89,
          ny: 0.33,
          litAmount: 0,
          receivedTbps: 0,
          pulseFlash: 0,
          channelColor: "#38e8ff"
        },
        {
          id: "lisbon",
          name: "Lisbon",
          region: "Portugal",
          nx: 0.9,
          ny: 0.51,
          litAmount: 0,
          receivedTbps: 0,
          pulseFlash: 0,
          channelColor: "#34f5a8"
        },
        {
          id: "casablanca",
          name: "Casablanca",
          region: "Morocco",
          nx: 0.88,
          ny: 0.68,
          litAmount: 0,
          receivedTbps: 0,
          pulseFlash: 0,
          channelColor: "#ff9f1c"
        }
      ];
    }
    bindEvents() {
      window.addEventListener("resize", () => this.resize());
      document.getElementById("btn-start-mission").addEventListener("click", () => {
        this.startPlaying(0, true);
      });
      document.getElementById("btn-start-sandbox").addEventListener("click", () => {
        this.startPlaying(4, false);
      });
      this.missionSelect.addEventListener("change", () => {
        this.audio.playClick();
        const idx = parseInt(this.missionSelect.value, 10);
        this.loadMission(idx, true);
      });
      this.sliderNCore.addEventListener("input", () => {
        const prevTir = this.physics.tirActive;
        this.nCore = parseFloat(this.sliderNCore.value);
        this.recomputePhysics();
        if (!prevTir && this.physics.tirActive) {
          this.audio.playBounce();
          this.maybeShowConcept("critical_angle");
        } else if (prevTir && !this.physics.tirActive) {
          this.audio.playLeakWarn();
        }
        this.syncHud();
      });
      this.sliderNClad.addEventListener("input", () => {
        const prevTir = this.physics.tirActive;
        this.nCladding = parseFloat(this.sliderNClad.value);
        this.recomputePhysics();
        if (!prevTir && this.physics.tirActive) {
          this.audio.playBounce();
          this.maybeShowConcept("critical_angle");
        } else if (prevTir && !this.physics.tirActive) {
          this.audio.playLeakWarn();
        }
        this.syncHud();
      });
      this.chButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.playPrismTune();
          this.channels = parseInt(btn.dataset.ch || "8", 10);
          this.recomputePhysics();
          this.syncHud();
          if (this.channels >= 16) {
            this.maybeShowConcept("wdm");
          }
        });
      });
      document.getElementById("btn-send-burst").addEventListener("click", () => {
        this.sendDataBurst();
      });
      document.getElementById("btn-guide").addEventListener("click", () => {
        this.audio.playClick();
        this.openConceptModal("tir", true);
      });
      document.getElementById("btn-reset").addEventListener("click", () => {
        this.audio.playClick();
        this.loadMission(this.missionIndex, false);
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "Sound: Off" : "Sound: On";
      });
      document.getElementById("btn-tut-skip").addEventListener("click", () => {
        this.audio.playClick();
        this.tutorialActive = false;
        this.tutorialBanner.classList.add("hidden");
      });
      document.getElementById("btn-modal-close").addEventListener("click", () => {
        this.audio.playClick();
        this.conceptModal.classList.add("hidden");
      });
      this.btnNextMission.addEventListener("click", () => {
        this.audio.playClick();
        const next = (this.missionIndex + 1) % MISSIONS.length;
        this.loadMission(next, true);
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen !== "playing") {
          if (e.code === "Space" || e.code === "Enter") {
            this.startPlaying(0, true);
          }
          return;
        }
        if (!this.conceptModal.classList.contains("hidden")) {
          if (e.code === "Escape" || e.code === "Enter" || e.code === "Space") {
            e.preventDefault();
            this.conceptModal.classList.add("hidden");
          }
          return;
        }
        if (e.code === "Space") {
          e.preventDefault();
          this.sendDataBurst();
        } else if (e.key.toLowerCase() === "m") {
          const muted = this.audio.toggleMute();
          this.btnMute.textContent = muted ? "Sound: Off" : "Sound: On";
        } else if (e.key.toLowerCase() === "g") {
          this.openConceptModal("tir", true);
        }
      });
      this.canvas.addEventListener("pointerdown", (e) => this.onPointerDown(e));
      window.addEventListener("pointermove", (e) => this.onPointerMove(e));
      window.addEventListener("pointerup", () => this.onPointerUp());
      window.addEventListener("pointercancel", () => this.onPointerUp());
    }
    startPlaying(missionIdx, enableTutorial) {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.screen = "playing";
      this.tutorialActive = enableTutorial && missionIdx === 0;
      this.titleOverlay.classList.add("hidden");
      this.topHud.classList.remove("hidden");
      this.bottomDock.classList.remove("hidden");
      this.loadMission(missionIdx, true);
    }
    loadMission(index, triggerConceptPopup) {
      const safeIdx = Math.max(0, Math.min(MISSIONS.length - 1, index));
      this.missionIndex = safeIdx;
      const cfg = MISSIONS[safeIdx];
      this.nCore = cfg.initialNCore;
      this.nCladding = cfg.initialNCladding;
      this.channels = cfg.initialChannels;
      this.controlPoints = cfg.controlPoints.map((cp) => ({ ...cp }));
      this.prism = {
        nx: cfg.prismStart.x,
        ny: cfg.prismStart.y,
        targetNx: cfg.prismTarget.x,
        targetNy: cfg.prismTarget.y,
        aligned: false,
        couplingEfficiency: 1
      };
      this.repeater = {
        nx: cfg.repeaterPos.x,
        ny: cfg.repeaterPos.y,
        active: false,
        boostAmount: 0,
        pulseGlow: 0
      };
      this.pulses = [];
      this.missionCompleted = false;
      this.missionToast.classList.add("hidden");
      this.missionSelect.value = String(safeIdx);
      for (const c of this.cities) {
        c.litAmount = 0;
        c.receivedTbps = 0;
        c.pulseFlash = 0;
      }
      if (this.screen === "title") {
        this.nCore = 1.56;
        this.nCladding = 1.43;
        this.channels = 64;
      }
      this.recomputePhysics();
      this.syncHud();
      if (this.screen === "playing" && triggerConceptPopup) {
        this.maybeShowConcept(cfg.introConcept);
      }
    }
    maybeShowConcept(id) {
      if (this.seenConcepts.has(id)) return;
      this.seenConcepts.add(id);
      this.openConceptModal(id, false);
    }
    openConceptModal(id, showAllTabs) {
      const entry = CONCEPTS[id];
      this.modalBadge.textContent = showAllTabs ? "Optics Field Guide" : "New Concept Unlocked";
      this.modalTitle.textContent = entry.title;
      this.modalLead.textContent = entry.lead;
      this.modalHow.textContent = entry.howItWorks;
      this.modalFormula.textContent = entry.formula;
      this.modalRealworld.textContent = entry.realWorld;
      if (showAllTabs) {
        this.guideTabs.classList.remove("hidden");
        this.guideTabs.innerHTML = "";
        for (const cid of CONCEPT_ORDER) {
          const btn = document.createElement("button");
          btn.className = `guide-tab${cid === id ? " active" : ""}`;
          btn.textContent = CONCEPTS[cid].shortLabel;
          btn.addEventListener("click", () => {
            this.audio.playClick();
            this.openConceptModal(cid, true);
          });
          this.guideTabs.appendChild(btn);
        }
      } else {
        this.guideTabs.classList.add("hidden");
      }
      this.conceptModal.classList.remove("hidden");
    }
    getCanvasPoint(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }
    hitTestDraggable(x, y) {
      const px = this.prism.nx * this.width;
      const py = this.prism.ny * this.height;
      if (Math.hypot(x - px, y - py) <= 40) {
        return "prism";
      }
      for (const cp of this.controlPoints) {
        if (!cp.draggable) continue;
        const cx = cp.nx * this.width;
        const cy = cp.ny * this.height;
        if (Math.hypot(x - cx, y - cy) <= 32) {
          return cp.id;
        }
      }
      return null;
    }
    onPointerDown(e) {
      if (this.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      const { x, y } = this.getCanvasPoint(e);
      const hit = this.hitTestDraggable(x, y);
      if (hit) {
        this.draggingId = hit;
        this.canvas.style.cursor = "grabbing";
        this.audio.playClick();
      }
    }
    onPointerMove(e) {
      if (this.screen !== "playing") return;
      const { x, y } = this.getCanvasPoint(e);
      if (!this.draggingId) {
        const hit = this.hitTestDraggable(x, y);
        this.hoveredId = hit;
        this.canvas.style.cursor = hit ? "grab" : "default";
        return;
      }
      const nx = Math.max(0.18, Math.min(0.75, x / this.width));
      const ny = Math.max(0.16, Math.min(0.82, y / this.height));
      if (this.draggingId === "prism") {
        const wasAligned = this.prism.aligned;
        this.prism.nx = nx;
        this.prism.ny = ny;
        const dist = Math.hypot(
          (this.prism.nx - this.prism.targetNx) * this.width,
          (this.prism.ny - this.prism.targetNy) * this.height
        );
        if (dist < 34) {
          this.prism.nx = this.prism.targetNx;
          this.prism.ny = this.prism.targetNy;
        }
        this.recomputePhysics();
        if (!wasAligned && this.prism.aligned) {
          this.audio.playPrismTune();
          this.spawnCallout(
            this.prism.nx * this.width,
            this.prism.ny * this.height - 44,
            "PRISM ALIGNED!",
            "#34f5a8"
          );
        }
        this.syncHud();
        return;
      }
      const cp = this.controlPoints.find((p) => p.id === this.draggingId);
      if (cp) {
        const prevBoost = this.repeater.active;
        cp.nx = Math.max(0.3, Math.min(0.73, nx));
        cp.ny = ny;
        this.recomputePhysics();
        if (!prevBoost && this.repeater.active) {
          this.audio.playPrismTune();
          this.maybeShowConcept("repeater");
          this.spawnCallout(
            this.repeater.nx * this.width,
            this.repeater.ny * this.height - 36,
            "REPEATER BOOST!",
            "#34f5a8"
          );
        } else if (this.physics.bendLossRatio > 0.35 && this.leakSoundCooldown <= 0) {
          this.audio.playLeakWarn();
          this.leakSoundCooldown = 1.1;
          this.maybeShowConcept("bend_loss");
        }
        this.syncHud();
      }
    }
    onPointerUp() {
      if (this.draggingId) {
        this.draggingId = null;
        this.canvas.style.cursor = "default";
      }
    }
    sendDataBurst() {
      if (this.screen === "playing") {
        this.audio.unlockAndStartBgm();
      }
      this.recomputePhysics();
      const colors = this.channels === 1 ? ["#38e8ff"] : RAINBOW_SPECTRUM.slice(0, this.channels >= 16 ? 7 : 5);
      const pulse = {
        id: this.nextPulseId++,
        t: 0,
        speed: 0.72,
        channels: this.channels,
        strength: this.physics.tirActive ? Math.max(0.2, this.physics.prismEfficiency) : 0.12,
        colors,
        boosted: false,
        completed: false,
        failedAtT: this.physics.tirActive ? null : 0.14
      };
      this.pulses.push(pulse);
      if (this.screen === "playing") {
        if (this.physics.tirActive) {
          this.audio.playDataBurst();
        } else {
          this.audio.playLeakWarn();
          this.spawnCallout(
            this.width * 0.35,
            this.height * 0.42,
            "LIGHT LEAKED! RAISE n\u2081 > n\u2082",
            "#ff5d73"
          );
        }
      }
    }
    recomputePhysics() {
      this.physics = evaluateOpticsPhysics(
        this.nCore,
        this.nCladding,
        this.channels,
        this.controlPoints,
        this.prism,
        this.repeater,
        this.width,
        this.height
      );
    }
    syncHud() {
      this.sliderNCore.value = this.nCore.toFixed(2);
      this.sliderNClad.value = this.nCladding.toFixed(2);
      this.valNCore.textContent = this.nCore.toFixed(2);
      this.valNClad.textContent = this.nCladding.toFixed(2);
      if (this.physics.criticalAngleDeg !== null) {
        this.valCritical.textContent = `${this.physics.criticalAngleDeg.toFixed(1)}\xB0`;
      } else {
        this.valCritical.textContent = "None";
      }
      if (this.physics.tirActive) {
        this.valCritical.style.color = "#34f5a8";
        this.valTirStatus.textContent = this.physics.bendLossRatio > 0.18 ? "Bend Leak!" : "TIR Locked";
        this.valTirStatus.style.color = this.physics.bendLossRatio > 0.18 ? "#ffd166" : "#34f5a8";
      } else {
        this.valCritical.style.color = "#ff5d73";
        this.valTirStatus.textContent = "Refraction Leak";
        this.valTirStatus.style.color = "#ff5d73";
      }
      this.valChannels.textContent = this.channels === 1 ? "1 Color" : `${this.channels} Colors`;
      this.chButtons.forEach((btn) => {
        const ch = parseInt(btn.dataset.ch || "1", 10);
        btn.classList.toggle("active", ch === this.channels);
      });
      const sigPct = Math.round(this.physics.signalStrength * 100);
      this.hudThroughput.textContent = `${this.physics.throughputTbps.toFixed(1)} Tbps`;
      this.hudSignal.textContent = `${sigPct}%`;
      this.hudSignal.className = `stat-value ${sigPct >= 75 ? "good" : sigPct >= 40 ? "warn" : "bad"}`;
      const litCount = this.cities.filter((c) => c.litAmount > 0.25).length;
      this.hudCities.textContent = `${litCount} / ${this.cities.length}`;
      this.updateTutorialBanner();
    }
    updateTutorialBanner() {
      if (!this.tutorialActive || this.screen !== "playing") {
        this.tutorialBanner.classList.add("hidden");
        return;
      }
      this.tutorialBanner.classList.remove("hidden");
      if (!this.physics.tirActive) {
        this.tutorialStep = 0;
        this.tutStepTag.textContent = "Step 1 of 4 \u2022 Total Internal Reflection";
        this.tutText.textContent = "Drag the Core Glass (n\u2081) slider higher than Cladding (n\u2082) so laser rays bounce cleanly inside the glass!";
      } else if (this.physics.bendLossRatio > 0.18) {
        this.tutorialStep = 1;
        this.tutStepTag.textContent = "Step 2 of 4 \u2022 Avoid Cable Bend Loss";
        this.tutText.textContent = "Drag the glowing Cable Buoys on the ocean map to smooth out sharp kinks so light stops leaking!";
      } else if (!this.prism.aligned) {
        this.tutorialStep = 2;
        this.tutStepTag.textContent = "Step 3 of 4 \u2022 Multiplex Rainbow Channels";
        this.tutText.textContent = "Drag the Wavelength Filter Prism onto the dashed golden MUX ring to merge all rainbow lasers into one fiber!";
      } else if (this.burstsDelivered === 0) {
        this.tutorialStep = 3;
        this.tutStepTag.textContent = "Step 4 of 4 \u2022 Light Up Distant Cities";
        this.tutText.textContent = 'Press "Send Data Burst" (or Spacebar) to shoot rainbow light pulses across the Atlantic!';
      } else {
        this.tutorialStep = 4;
        this.tutorialBanner.classList.add("hidden");
      }
    }
    spawnCallout(x, y, text, color) {
      this.callouts.push({ x, y, text, color, life: 1.5, maxLife: 1.5 });
    }
    spawnCityFireworks(x, y, color) {
      for (let i = 0; i < 18; i++) {
        const ang = Math.PI * 2 * i / 18 + Math.random() * 0.2;
        const spd = 45 + Math.random() * 85;
        this.fireworks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color: i % 3 === 0 ? "#ffffff" : color,
          life: 0.75 + Math.random() * 0.35,
          maxLife: 1.1
        });
      }
    }
    step(dt) {
      this.time += dt;
      if (this.leakSoundCooldown > 0) this.leakSoundCooldown -= dt;
      if (this.repeater.pulseGlow > 0) this.repeater.pulseGlow = Math.max(0, this.repeater.pulseGlow - dt * 1.8);
      if (this.screen === "title") {
        this.demoPulseTimer += dt;
        if (this.demoPulseTimer >= 1.65) {
          this.demoPulseTimer = 0;
          this.sendDataBurst();
        }
      }
      if (this.physics.leakPoints.length > 0 && Math.random() < 0.6) {
        const lp = this.physics.leakPoints[Math.floor(Math.random() * this.physics.leakPoints.length)];
        this.leakParticles.push({
          x: lp.x,
          y: lp.y,
          vx: lp.dirX * (70 + Math.random() * 60),
          vy: lp.dirY * (70 + Math.random() * 60),
          color: RAINBOW_SPECTRUM[Math.floor(Math.random() * RAINBOW_SPECTRUM.length)],
          life: 0.6,
          maxLife: 0.6,
          size: 2.5 + Math.random() * 2
        });
      } else if (!this.physics.tirActive && this.physics.spline.length > 10 && Math.random() < 0.55) {
        const s = this.physics.spline[4 + Math.floor(Math.random() * 10)];
        const side = Math.random() < 0.5 ? 1 : -1;
        this.leakParticles.push({
          x: s.x,
          y: s.y,
          vx: (s.nx * side * 0.8 + s.tx * 0.5) * (65 + Math.random() * 45),
          vy: (s.ny * side * 0.8 + s.ty * 0.5) * (65 + Math.random() * 45),
          color: "#ff5d73",
          life: 0.55,
          maxLife: 0.55,
          size: 2.4
        });
      }
      for (const p of this.pulses) {
        p.t += p.speed * dt;
        if (!p.boosted && p.t >= 0.48 && this.repeater.active && this.physics.tirActive) {
          p.boosted = true;
          p.strength = Math.min(1, p.strength + 0.35);
          this.repeater.pulseGlow = 1;
          if (this.screen === "playing") {
            this.audio.playBounce();
          }
        }
        if (p.failedAtT !== null && p.t >= p.failedAtT) {
          p.completed = true;
          continue;
        }
        if (p.t >= 1) {
          p.completed = true;
          this.onPulseArrived(p);
        }
      }
      this.pulses = this.pulses.filter((p) => !p.completed);
      for (const c of this.cities) {
        if (c.pulseFlash > 0) c.pulseFlash = Math.max(0, c.pulseFlash - dt * 1.4);
      }
      for (const pt of this.leakParticles) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
      }
      this.leakParticles = this.leakParticles.filter((pt) => pt.life > 0);
      for (const fw of this.fireworks) {
        fw.x += fw.vx * dt;
        fw.y += fw.vy * dt;
        fw.vx *= 0.96;
        fw.vy *= 0.96;
        fw.life -= dt;
      }
      this.fireworks = this.fireworks.filter((fw) => fw.life > 0);
      for (const c of this.callouts) {
        c.y -= 26 * dt;
        c.life -= dt;
      }
      this.callouts = this.callouts.filter((c) => c.life > 0);
    }
    onPulseArrived(_pulse) {
      const deliveredTbps = this.physics.throughputTbps;
      const perCity = deliveredTbps / this.cities.length;
      const litGain = Math.min(1, 0.45 + this.physics.signalStrength * 0.55);
      for (const city of this.cities) {
        city.litAmount = Math.max(city.litAmount, litGain);
        city.receivedTbps = perCity;
        city.pulseFlash = 1;
        this.spawnCityFireworks(city.nx * this.width, city.ny * this.height, city.channelColor);
      }
      if (this.screen !== "playing") return;
      this.burstsDelivered += 1;
      this.score += Math.round(deliveredTbps * 10);
      this.audio.playCityLightup();
      this.spawnCallout(
        this.width * 0.86,
        this.height * 0.4,
        `+${deliveredTbps.toFixed(1)} Tbps DELIVERED!`,
        "#34f5a8"
      );
      const cfg = MISSIONS[this.missionIndex];
      if (!this.missionCompleted && cfg.targetTbps > 0 && deliveredTbps >= cfg.targetTbps && this.physics.bendLossRatio <= 0.25 && (!cfg.requirePrism || this.prism.aligned) && (!cfg.requireRepeater || this.repeater.active)) {
        this.missionCompleted = true;
        this.toastTitle.textContent = `${cfg.name} Complete!`;
        this.toastDesc.textContent = `Delivered ${deliveredTbps.toFixed(1)} Tbps cleanly across the ocean!`;
        this.btnNextMission.textContent = this.missionIndex < MISSIONS.length - 1 ? "Next Mission" : "Replay Mission 1";
        this.missionToast.classList.remove("hidden");
      }
      this.syncHud();
    }
    resize() {
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(320, window.innerHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.recomputePhysics();
      this.syncHud();
    }
    loop = (ts) => {
      const dt = Math.min(0.05, Math.max(1e-3, (ts - this.lastTs) / 1e3));
      this.lastTs = ts;
      if (!this.paused) {
        this.step(dt);
      }
      this.renderer.render(this.ctx, {
        time: this.time,
        width: this.width,
        height: this.height,
        physics: this.physics,
        controlPoints: this.controlPoints,
        cities: this.cities,
        prism: this.prism,
        repeater: this.repeater,
        channels: this.channels,
        pulses: this.pulses,
        leakParticles: this.leakParticles,
        fireworks: this.fireworks,
        callouts: this.callouts,
        draggingId: this.draggingId,
        hoveredId: this.hoveredId,
        isPlaying: this.screen === "playing"
      });
      this.rafId = requestAnimationFrame(this.loop);
    };
    getStateSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        missionIndex: this.missionIndex,
        throughputTbps: this.physics.throughputTbps,
        signalPercent: Math.round(this.physics.signalStrength * 100),
        tirActive: this.physics.tirActive,
        bendLossPercent: Math.round(this.physics.bendLossRatio * 100),
        prismAligned: this.prism.aligned,
        repeaterBoosted: this.repeater.active,
        citiesLit: this.cities.filter((c) => c.litAmount > 0.25).length,
        burstsDelivered: this.burstsDelivered,
        tutorialStep: this.tutorialStep,
        player: {
          nCore: this.nCore,
          nCladding: this.nCladding,
          channels: this.channels
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          return self.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        sendBurst() {
          self.sendDataBurst();
        },
        setOptics(nCore, nCladding) {
          self.nCore = nCore;
          self.nCladding = nCladding;
          self.recomputePhysics();
          self.syncHud();
        },
        setMission(index) {
          self.loadMission(index, false);
        }
      };
      window.game = handle;
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
    }
  };
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    new PrismPulseGame();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY29uY2VwdHMudHMiLCAiLi4vc3JjL3BoeXNpY3MudHMiLCAiLi4vc3JjL3JlbmRlcmVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBPcHRpY3NBdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjYyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdwcmlzbV9wdWxzZV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDcwLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX3ByaXNtLm1wMycsXG4gICAgICBib3VuY2U6ICdhc3NldHMvYXVkaW8vbGFzZXJfYm91bmNlLndhdicsXG4gICAgICBwcmlzbTogJ2Fzc2V0cy9hdWRpby9wcmlzbV90dW5lLndhdicsXG4gICAgICBidXJzdDogJ2Fzc2V0cy9hdWRpby9kYXRhX2J1cnN0LndhdicsXG4gICAgICBjaXR5OiAnYXNzZXRzL2F1ZGlvL2NpdHlfbGlnaHR1cC53YXYnLFxuICAgICAgbGVhazogJ2Fzc2V0cy9hdWRpby9sZWFrX3dhcm4ud2F2JyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3VpX2NsaWNrLndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC40NSwgaml0dGVyOiAwLjA1IH0pO1xuICB9XG5cbiAgcGxheUJvdW5jZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdib3VuY2UnLCB7IHZvbHVtZTogMC40LCBqaXR0ZXI6IDAuMDgsIG1pbkdhcE1zOiAxNDAgfSk7XG4gIH1cblxuICBwbGF5UHJpc21UdW5lKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3ByaXNtJywgeyB2b2x1bWU6IDAuNjUsIGppdHRlcjogMC4wMywgbWluR2FwTXM6IDIyMCB9KTtcbiAgfVxuXG4gIHBsYXlEYXRhQnVyc3QoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnYnVyc3QnLCB7IHZvbHVtZTogMC43Miwgaml0dGVyOiAwLjA0LCBtaW5HYXBNczogMjQwIH0pO1xuICB9XG5cbiAgcGxheUNpdHlMaWdodHVwKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2NpdHknLCB7IHZvbHVtZTogMC43OCwgbWluR2FwTXM6IDMwMCB9KTtcbiAgfVxuXG4gIHBsYXlMZWFrV2FybigpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdsZWFrJywgeyB2b2x1bWU6IDAuNDgsIG1pbkdhcE1zOiA0MjAgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ29uY2VwdEVudHJ5LCBDb25jZXB0SWQsIE1pc3Npb25Db25maWcgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8Q29uY2VwdElkLCBDb25jZXB0RW50cnk+ID0ge1xuICB0aXI6IHtcbiAgICBpZDogJ3RpcicsXG4gICAgc2hvcnRMYWJlbDogJ1RvdGFsIEludGVybmFsIFJlZmxlY3Rpb24nLFxuICAgIHRpdGxlOiAnVG90YWwgSW50ZXJuYWwgUmVmbGVjdGlvbiAoVElSKScsXG4gICAgbGVhZDogJ0ZpYmVyLW9wdGljIGNhYmxlcyB0cmFwIGxpZ2h0IGluc2lkZSBhIGhhaXItdGhpbiBnbGFzcyBjb3JlIGJ5IHR1cm5pbmcgdGhlIG91dGVyIGdsYXNzIHdhbGwgaW50byBhIHBlcmZlY3QgbWlycm9yLicsXG4gICAgaG93SXRXb3JrczpcbiAgICAgICdMaWdodCB0cmF2ZWxzIHNsb3dlciBpbiBkZW5zZXIgZ2xhc3MgKGhpZ2hlciByZWZyYWN0aXZlIGluZGV4IG5cdTIwODEpIGFuZCBmYXN0ZXIgaW4gbGVzcy1kZW5zZSBnbGFzcyAobG93ZXIgblx1MjA4MikuIFdoZW4gdGhlIENvcmUgaGFzIGEgaGlnaGVyIHJlZnJhY3RpdmUgaW5kZXggdGhhbiB0aGUgQ2xhZGRpbmcgKG5cdTIwODEgPiBuXHUyMDgyKSwgbGlnaHQgaGl0dGluZyB0aGUgd2FsbCBhdCBhIHNoYWxsb3cgZ2xhbmNpbmcgYW5nbGUgYm91bmNlcyAxMDAlIGJhY2sgaW5zaWRlIGluc3RlYWQgb2YgZXNjYXBpbmchJyxcbiAgICBmb3JtdWxhOiAnUmVxdWlyZWQgZm9yIFRJUjogIG5cdTIwODEgKENvcmUpICA+ICBuXHUyMDgyIChDbGFkZGluZyknLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdPdmVyIDk4JSBvZiBpbnRlcm5hdGlvbmFsIGludGVybmV0IHRyYWZmaWNcdTIwMTR2aWRlbyBjYWxscywgZ2FtZXMsIGFuZCB3ZWJzaXRlc1x1MjAxNHJhY2VzIGFjcm9zcyB0aGUgb2NlYW4gZmxvb3IgaW5zaWRlIGdsYXNzIHN0cmFuZHMgbm8gdGhpY2tlciB0aGFuIGEgaHVtYW4gaGFpciB1c2luZyBUb3RhbCBJbnRlcm5hbCBSZWZsZWN0aW9uLicsXG4gIH0sXG4gIGNyaXRpY2FsX2FuZ2xlOiB7XG4gICAgaWQ6ICdjcml0aWNhbF9hbmdsZScsXG4gICAgc2hvcnRMYWJlbDogJ0NyaXRpY2FsIEFuZ2xlJyxcbiAgICB0aXRsZTogJ1RoZSBDcml0aWNhbCBBbmdsZSAoXHUwM0I4YyknLFxuICAgIGxlYWQ6ICdUaGUgQ3JpdGljYWwgQW5nbGUgaXMgdGhlIGV4YWN0IHN0ZWVwbmVzcyBsaW1pdCB0aGF0IGRlY2lkZXMgd2hldGhlciBhIGxhc2VyIGJvdW5jZXMgaW5zaWRlIHRoZSBnbGFzcyBvciBsZWFrcyBvdXQuJyxcbiAgICBob3dJdFdvcmtzOlxuICAgICAgJ01lYXN1cmUgdGhlIGFuZ2xlIGJldHdlZW4gdGhlIGxhc2VyIGJlYW0gYW5kIGEgbGluZSBzdHJhaWdodCBvdXQgZnJvbSB0aGUgZ2xhc3Mgd2FsbCAoY2FsbGVkIHRoZSBOb3JtYWwpLiBJZiB0aGUgYmVhbSBzdHJpa2VzIGF0IGFuIGFuZ2xlIEdSRUFURVIgdGhhbiBcdTAzQjhjLCBpdCByZWZsZWN0cyBjbGVhbmx5LiBNYWtpbmcgdGhlIGdhcCBiZXR3ZWVuIG5cdTIwODEgYW5kIG5cdTIwODIgbGFyZ2VyIGxvd2VycyBcdTAzQjhjLCBnaXZpbmcgeW91IGEgd2lkZXIgc2FmZSBib3VuY2Ugem9uZSEnLFxuICAgIGZvcm11bGE6ICdcdTAzQjhjID0gYXJjc2luKCBuXHUyMDgyIC8gblx1MjA4MSApICAgXHUyMDIyICAgQm91bmNlIGlmIFx1MDNCOF9oaXQgPiBcdTAzQjhjJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnT3B0aWNhbCBlbmdpbmVlcnMgY2FyZWZ1bGx5IGNob29zZSBnbGFzcyByZWNpcGVzIChsaWtlIHB1cmUgc2lsaWNhIGRvcGVkIHdpdGggZ2VybWFuaXVtKSB0byB0dW5lIHRoZSBjcml0aWNhbCBhbmdsZSBmb3IgYm90aCBzaG9ydCBob21lIGZpYmVycyBhbmQgNiwwMDAta2lsb21ldGVyIG9jZWFuIGNhYmxlcy4nLFxuICB9LFxuICBiZW5kX2xvc3M6IHtcbiAgICBpZDogJ2JlbmRfbG9zcycsXG4gICAgc2hvcnRMYWJlbDogJ0NhYmxlIEJlbmQgTG9zcycsXG4gICAgdGl0bGU6ICdDYWJsZSBCZW5kIExvc3MgKE1hY3JvYmVuZGluZyknLFxuICAgIGxlYWQ6ICdCZW5kaW5nIGEgZ2xhc3MgZmliZXIgaW50byBhIHRpZ2h0IGtpbmsgbGV0cyBsYXNlciBsaWdodCBzbGlwIHN0cmFpZ2h0IG91dCBvZiB0aGUgY3VydmUgaW50byB0aGUgb2NlYW4hJyxcbiAgICBob3dJdFdvcmtzOlxuICAgICAgJ09uIGEgc2hhcnAgY3VydmUsIHRoZSBsYXNlciBiZWFtIGhpdHMgdGhlIG91dGVyIGdsYXNzIHdhbGwgbXVjaCBtb3JlIGhlYWQtb24gKGEgc21hbGxlciBhbmdsZSB0aGFuIHRoZSBDcml0aWNhbCBBbmdsZSBcdTAzQjhjKS4gSW5zdGVhZCBvZiBib3VuY2luZywgdGhlIGxpZ2h0IHJlZnJhY3RzIG91dCB0aHJvdWdoIHRoZSBjbGFkZGluZyBhbmQgd2Vha2VucyB5b3VyIHNpZ25hbC4nLFxuICAgIGZvcm11bGE6ICdTYWZlIEN1cnZlOiAgQmVuZCBSYWRpdXMgPiBNaW5pbXVtIFNhZmUgUmFkaXVzJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnQ2FibGUtbGF5aW5nIHNoaXBzIG1hcCB1bmRlcndhdGVyIG1vdW50YWlucyBhbmQgdHJlbmNoZXMgc28gdHJhbnNvY2VhbmljIGNhYmxlcyBzd2VlcCBpbiBnZW50bGUgY3VydmVzLCBhbmQgaG9tZSBmaWJlciBpbnN0YWxsZXJzIHVzZSBjdXJ2ZWQgdHJheXMgdG8gcHJldmVudCBraW5rcy4nLFxuICB9LFxuICB3ZG06IHtcbiAgICBpZDogJ3dkbScsXG4gICAgc2hvcnRMYWJlbDogJzY0LUNvbG9yIFdETScsXG4gICAgdGl0bGU6ICdXYXZlbGVuZ3RoLURpdmlzaW9uIE11bHRpcGxleGluZyAoV0RNKScsXG4gICAgbGVhZDogJ0luc3RlYWQgb2Ygc2VuZGluZyBvbmUgbGFzZXIgZG93biBhIGZpYmVyLCBlbmdpbmVlcnMgc2VuZCA2NCBkaWZmZXJlbnQgcmFpbmJvdyBjb2xvcnMgZG93biB0aGUgZXhhY3Qgc2FtZSBzdHJhbmQgYXQgb25jZSEnLFxuICAgIGhvd0l0V29ya3M6XG4gICAgICAnRGlmZmVyZW50IGNvbG9ycyBvZiBsaWdodCBoYXZlIHNsaWdodGx5IGRpZmZlcmVudCB3YXZlbGVuZ3RocyBhbmQgcGFzcyByaWdodCB0aHJvdWdoIGVhY2ggb3RoZXIgd2l0aG91dCBpbnRlcmZlcmluZy4gQSBNdWx0aXBsZXhlciBQcmlzbSBtZXJnZXMgbWFueSBjb2xvcmVkIGxhc2VycyBpbnRvIG9uZSBiZWFtIGF0IHRoZSBzdGFydCwgYW5kIGEgRGVtdWx0aXBsZXhlciBzcGxpdHMgdGhlbSBjbGVhbmx5IGJhY2sgaW50byBzZXBhcmF0ZSBkYXRhIHN0cmVhbXMgYXQgdGhlIGRlc3RpbmF0aW9uLicsXG4gICAgZm9ybXVsYTogJ1RvdGFsIENhcGFjaXR5ID0gQ2hhbm5lbHMgKHVwIHRvIDY0KSBcdTAwRDcgU3BlZWQgcGVyIENvbG9yJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnRGVuc2UgV0RNIChEV0RNKSBsZXRzIGEgc2luZ2xlIHRyYW5zb2NlYW5pYyBmaWJlciBwYWlyIGNhcnJ5IG92ZXIgMzAgdG8gNjQgVGVyYWJpdHMgcGVyIHNlY29uZFx1MjAxNGVub3VnaCB0byBzdHJlYW0gbWlsbGlvbnMgb2YgSEQgbW92aWVzIGFjcm9zcyB0aGUgQXRsYW50aWMgc2ltdWx0YW5lb3VzbHkuJyxcbiAgfSxcbiAgcmVwZWF0ZXI6IHtcbiAgICBpZDogJ3JlcGVhdGVyJyxcbiAgICBzaG9ydExhYmVsOiAnT2NlYW4gUmVwZWF0ZXInLFxuICAgIHRpdGxlOiAnVHJhbnNvY2VhbmljIE9wdGljYWwgUmVwZWF0ZXInLFxuICAgIGxlYWQ6ICdFdmVuIHVsdHJhLXB1cmUgZ2xhc3Mgc2xpZ2h0bHkgZGltcyBsaWdodCBvdmVyIHRob3VzYW5kcyBvZiBraWxvbWV0ZXJzLCBzbyB1bmRlcnNlYSByZXBlYXRlcnMgYm9vc3QgYWxsIDY0IGNvbG9ycyBhdCBvbmNlLicsXG4gICAgaG93SXRXb3JrczpcbiAgICAgICdFdmVyeSA2MFx1MjAxMzEwMCBrbSBhbG9uZyB0aGUgb2NlYW4gZmxvb3IsIGEgdGl0YW5pdW0gY2Fwc3VsZSBjYWxsZWQgYW4gRXJiaXVtLURvcGVkIEZpYmVyIEFtcGxpZmllciAoRURGQSkgdXNlcyBhIHRpbnkgcHVtcCBsYXNlciB0byBlbmVyZ2l6ZSBwYXNzaW5nIGxpZ2h0IHB1bHNlcyBkaXJlY3RseVx1MjAxNG5vIHNsb3cgY29udmVyc2lvbiB0byBlbGVjdHJpY2l0eSBuZWVkZWQhJyxcbiAgICBmb3JtdWxhOiAnU2lnbmFsIE91dCA9IEFtcGxpZmllZCBTaWduYWwgSW4gKEFsbCBXYXZlbGVuZ3RocyBUb2dldGhlciknLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdNb2Rlcm4gc3Vic2VhIGNhYmxlcyBjYXJyeSBoaWdoLXZvbHRhZ2UgcG93ZXIgaW4gYSB0aGluIGNvcHBlciBzbGVldmUgdG8gcnVuIGh1bmRyZWRzIG9mIGRlZXAtc2VhIG9wdGljYWwgcmVwZWF0ZXJzIDQsMDAwIG1ldGVycyBiZW5lYXRoIHRoZSB3YXZlcyBmb3IgMjUrIHllYXJzLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVF9PUkRFUjogQ29uY2VwdElkW10gPSBbXG4gICd0aXInLFxuICAnY3JpdGljYWxfYW5nbGUnLFxuICAnYmVuZF9sb3NzJyxcbiAgJ3dkbScsXG4gICdyZXBlYXRlcicsXG5dO1xuXG5leHBvcnQgY29uc3QgTUlTU0lPTlM6IE1pc3Npb25Db25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAwLFxuICAgIG5hbWU6ICdNaXNzaW9uIDE6IFRyYXAgdGhlIExpZ2h0IChUSVIpJyxcbiAgICBvYmplY3RpdmU6ICdTZXQgQ29yZSAoblx1MjA4MSkgaGlnaGVyIHRoYW4gQ2xhZGRpbmcgKG5cdTIwODIpIHRvIGxvY2sgVG90YWwgSW50ZXJuYWwgUmVmbGVjdGlvbiwgdGhlbiBTZW5kIERhdGEgQnVyc3QuJyxcbiAgICB0YXJnZXRUYnBzOiA0LjAsXG4gICAgaW5pdGlhbE5Db3JlOiAxLjQyLFxuICAgIGluaXRpYWxOQ2xhZGRpbmc6IDEuNDgsXG4gICAgaW5pdGlhbENoYW5uZWxzOiA4LFxuICAgIGNvbnRyb2xQb2ludHM6IFtcbiAgICAgIHsgaWQ6ICd0eCcsIG54OiAwLjEyLCBueTogMC40OCwgZHJhZ2dhYmxlOiBmYWxzZSwgbGFiZWw6ICdOZXcgWW9yayBUWCcgfSxcbiAgICAgIHsgaWQ6ICdtdXgnLCBueDogMC4yNSwgbnk6IDAuNDgsIGRyYWdnYWJsZTogZmFsc2UgfSxcbiAgICAgIHsgaWQ6ICdtaWQxJywgbng6IDAuNDIsIG55OiAwLjQ1LCBkcmFnZ2FibGU6IHRydWUsIGxhYmVsOiAnQ2FibGUgQnVveSBBJyB9LFxuICAgICAgeyBpZDogJ21pZDInLCBueDogMC42Miwgbnk6IDAuNTAsIGRyYWdnYWJsZTogdHJ1ZSwgbGFiZWw6ICdDYWJsZSBCdW95IEInIH0sXG4gICAgICB7IGlkOiAnZGVtdXgnLCBueDogMC43OCwgbnk6IDAuNDgsIGRyYWdnYWJsZTogZmFsc2UgfSxcbiAgICBdLFxuICAgIHByaXNtU3RhcnQ6IHsgeDogMC4yNSwgeTogMC40OCB9LFxuICAgIHByaXNtVGFyZ2V0OiB7IHg6IDAuMjUsIHk6IDAuNDggfSxcbiAgICByZXBlYXRlclBvczogeyB4OiAwLjUyLCB5OiAwLjQ3IH0sXG4gICAgaW50cm9Db25jZXB0OiAndGlyJyxcbiAgICByZXF1aXJlUHJpc206IGZhbHNlLFxuICAgIHJlcXVpcmVSZXBlYXRlcjogZmFsc2UsXG4gIH0sXG4gIHtcbiAgICBpZDogMSxcbiAgICBuYW1lOiAnTWlzc2lvbiAyOiBTbW9vdGggQ2FibGUgQmVuZHMnLFxuICAgIG9iamVjdGl2ZTogJ0RyYWcgdGhlIGdsb3dpbmcgb2NlYW4gQ2FibGUgQnVveXMgdG8gc3RyYWlnaHRlbiB0aGUgc2hhcnAga2luayBhbmQgc3RvcCBCZW5kIExvc3MhJyxcbiAgICB0YXJnZXRUYnBzOiA4LjAsXG4gICAgaW5pdGlhbE5Db3JlOiAxLjU0LFxuICAgIGluaXRpYWxOQ2xhZGRpbmc6IDEuNDQsXG4gICAgaW5pdGlhbENoYW5uZWxzOiAxNixcbiAgICBjb250cm9sUG9pbnRzOiBbXG4gICAgICB7IGlkOiAndHgnLCBueDogMC4xMiwgbnk6IDAuNDgsIGRyYWdnYWJsZTogZmFsc2UsIGxhYmVsOiAnTmV3IFlvcmsgVFgnIH0sXG4gICAgICB7IGlkOiAnbXV4Jywgbng6IDAuMjUsIG55OiAwLjQ4LCBkcmFnZ2FibGU6IGZhbHNlIH0sXG4gICAgICB7IGlkOiAnbWlkMScsIG54OiAwLjQ1LCBueTogMC4yMCwgZHJhZ2dhYmxlOiB0cnVlLCBsYWJlbDogJ0NhYmxlIEJ1b3kgQScgfSxcbiAgICAgIHsgaWQ6ICdtaWQyJywgbng6IDAuNTYsIG55OiAwLjc4LCBkcmFnZ2FibGU6IHRydWUsIGxhYmVsOiAnQ2FibGUgQnVveSBCJyB9LFxuICAgICAgeyBpZDogJ2RlbXV4Jywgbng6IDAuNzgsIG55OiAwLjQ4LCBkcmFnZ2FibGU6IGZhbHNlIH0sXG4gICAgXSxcbiAgICBwcmlzbVN0YXJ0OiB7IHg6IDAuMjUsIHk6IDAuNDggfSxcbiAgICBwcmlzbVRhcmdldDogeyB4OiAwLjI1LCB5OiAwLjQ4IH0sXG4gICAgcmVwZWF0ZXJQb3M6IHsgeDogMC41MSwgeTogMC40OCB9LFxuICAgIGludHJvQ29uY2VwdDogJ2JlbmRfbG9zcycsXG4gICAgcmVxdWlyZVByaXNtOiBmYWxzZSxcbiAgICByZXF1aXJlUmVwZWF0ZXI6IGZhbHNlLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgbmFtZTogJ01pc3Npb24gMzogUmFpbmJvdyBQcmlzbSAoV0RNKScsXG4gICAgb2JqZWN0aXZlOiAnRHJhZyB0aGUgV2F2ZWxlbmd0aCBGaWx0ZXIgUHJpc20gb250byB0aGUgZ2xvd2luZyBNVVggdGFyZ2V0IHJpbmcgdG8gY29tYmluZSAxNiByYWluYm93IGNoYW5uZWxzIScsXG4gICAgdGFyZ2V0VGJwczogMTIuMCxcbiAgICBpbml0aWFsTkNvcmU6IDEuNTYsXG4gICAgaW5pdGlhbE5DbGFkZGluZzogMS40MyxcbiAgICBpbml0aWFsQ2hhbm5lbHM6IDE2LFxuICAgIGNvbnRyb2xQb2ludHM6IFtcbiAgICAgIHsgaWQ6ICd0eCcsIG54OiAwLjEyLCBueTogMC40OCwgZHJhZ2dhYmxlOiBmYWxzZSwgbGFiZWw6ICdOZXcgWW9yayBUWCcgfSxcbiAgICAgIHsgaWQ6ICdtdXgnLCBueDogMC4yNSwgbnk6IDAuNDgsIGRyYWdnYWJsZTogZmFsc2UgfSxcbiAgICAgIHsgaWQ6ICdtaWQxJywgbng6IDAuNDMsIG55OiAwLjQ0LCBkcmFnZ2FibGU6IHRydWUsIGxhYmVsOiAnQ2FibGUgQnVveSBBJyB9LFxuICAgICAgeyBpZDogJ21pZDInLCBueDogMC42MSwgbnk6IDAuNTEsIGRyYWdnYWJsZTogdHJ1ZSwgbGFiZWw6ICdDYWJsZSBCdW95IEInIH0sXG4gICAgICB7IGlkOiAnZGVtdXgnLCBueDogMC43OCwgbnk6IDAuNDgsIGRyYWdnYWJsZTogZmFsc2UgfSxcbiAgICBdLFxuICAgIHByaXNtU3RhcnQ6IHsgeDogMC4yNSwgeTogMC4yMyB9LFxuICAgIHByaXNtVGFyZ2V0OiB7IHg6IDAuMjUsIHk6IDAuNDggfSxcbiAgICByZXBlYXRlclBvczogeyB4OiAwLjUyLCB5OiAwLjQ3IH0sXG4gICAgaW50cm9Db25jZXB0OiAnd2RtJyxcbiAgICByZXF1aXJlUHJpc206IHRydWUsXG4gICAgcmVxdWlyZVJlcGVhdGVyOiBmYWxzZSxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIG5hbWU6ICdNaXNzaW9uIDQ6IDY0LUNoIE9jZWFuIEJhY2tib25lJyxcbiAgICBvYmplY3RpdmU6ICdUdW5lIGdsYXNzIFRJUiwgc21vb3RoIHRoZSBraW5rLCBhbGlnbiB0aGUgUHJpc20sIHJvdXRlIHRocm91Z2ggdGhlIFJlcGVhdGVyLCBhbmQgc2VuZCBhIDY0LUNoYW5uZWwgYnVyc3QhJyxcbiAgICB0YXJnZXRUYnBzOiA0OC4wLFxuICAgIGluaXRpYWxOQ29yZTogMS40NSxcbiAgICBpbml0aWFsTkNsYWRkaW5nOiAxLjQ4LFxuICAgIGluaXRpYWxDaGFubmVsczogNjQsXG4gICAgY29udHJvbFBvaW50czogW1xuICAgICAgeyBpZDogJ3R4Jywgbng6IDAuMTIsIG55OiAwLjQ4LCBkcmFnZ2FibGU6IGZhbHNlLCBsYWJlbDogJ05ldyBZb3JrIFRYJyB9LFxuICAgICAgeyBpZDogJ211eCcsIG54OiAwLjI1LCBueTogMC40OCwgZHJhZ2dhYmxlOiBmYWxzZSB9LFxuICAgICAgeyBpZDogJ21pZDEnLCBueDogMC40MSwgbnk6IDAuMjIsIGRyYWdnYWJsZTogdHJ1ZSwgbGFiZWw6ICdDYWJsZSBCdW95IEEnIH0sXG4gICAgICB7IGlkOiAnbWlkMicsIG54OiAwLjYyLCBueTogMC43NCwgZHJhZ2dhYmxlOiB0cnVlLCBsYWJlbDogJ0NhYmxlIEJ1b3kgQicgfSxcbiAgICAgIHsgaWQ6ICdkZW11eCcsIG54OiAwLjc4LCBueTogMC40OCwgZHJhZ2dhYmxlOiBmYWxzZSB9LFxuICAgIF0sXG4gICAgcHJpc21TdGFydDogeyB4OiAwLjI1LCB5OiAwLjcyIH0sXG4gICAgcHJpc21UYXJnZXQ6IHsgeDogMC4yNSwgeTogMC40OCB9LFxuICAgIHJlcGVhdGVyUG9zOiB7IHg6IDAuNTIsIHk6IDAuNDggfSxcbiAgICBpbnRyb0NvbmNlcHQ6ICdyZXBlYXRlcicsXG4gICAgcmVxdWlyZVByaXNtOiB0cnVlLFxuICAgIHJlcXVpcmVSZXBlYXRlcjogdHJ1ZSxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIG5hbWU6ICdGcmVlIFNhbmRib3ggTGFiJyxcbiAgICBvYmplY3RpdmU6ICdFeHBlcmltZW50IGZyZWVseSB3aXRoIHJlZnJhY3RpdmUgaW5kaWNlcywgYmVuZCBsb3NzZXMsIHRoZSBmaWx0ZXIgcHJpc20sIGFuZCA2NC1jaGFubmVsIFdETSBidXJzdHMhJyxcbiAgICB0YXJnZXRUYnBzOiAwLFxuICAgIGluaXRpYWxOQ29yZTogMS41OCxcbiAgICBpbml0aWFsTkNsYWRkaW5nOiAxLjQyLFxuICAgIGluaXRpYWxDaGFubmVsczogNjQsXG4gICAgY29udHJvbFBvaW50czogW1xuICAgICAgeyBpZDogJ3R4Jywgbng6IDAuMTIsIG55OiAwLjQ4LCBkcmFnZ2FibGU6IGZhbHNlLCBsYWJlbDogJ05ldyBZb3JrIFRYJyB9LFxuICAgICAgeyBpZDogJ211eCcsIG54OiAwLjI1LCBueTogMC40OCwgZHJhZ2dhYmxlOiBmYWxzZSB9LFxuICAgICAgeyBpZDogJ21pZDEnLCBueDogMC40Mywgbnk6IDAuNDMsIGRyYWdnYWJsZTogdHJ1ZSwgbGFiZWw6ICdDYWJsZSBCdW95IEEnIH0sXG4gICAgICB7IGlkOiAnbWlkMicsIG54OiAwLjYxLCBueTogMC41MiwgZHJhZ2dhYmxlOiB0cnVlLCBsYWJlbDogJ0NhYmxlIEJ1b3kgQicgfSxcbiAgICAgIHsgaWQ6ICdkZW11eCcsIG54OiAwLjc4LCBueTogMC40OCwgZHJhZ2dhYmxlOiBmYWxzZSB9LFxuICAgIF0sXG4gICAgcHJpc21TdGFydDogeyB4OiAwLjI1LCB5OiAwLjQ4IH0sXG4gICAgcHJpc21UYXJnZXQ6IHsgeDogMC4yNSwgeTogMC40OCB9LFxuICAgIHJlcGVhdGVyUG9zOiB7IHg6IDAuNTIsIHk6IDAuNDggfSxcbiAgICBpbnRyb0NvbmNlcHQ6ICd0aXInLFxuICAgIHJlcXVpcmVQcmlzbTogZmFsc2UsXG4gICAgcmVxdWlyZVJlcGVhdGVyOiBmYWxzZSxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBSQUlOQk9XX1NQRUNUUlVNID0gW1xuICAnI2ZmNGQ2ZCcsIC8vIDE1NjUgbm0gUmVkXG4gICcjZmY5ZjFjJywgLy8gMTU1OCBubSBBbWJlclxuICAnI2ZmZTY2ZCcsIC8vIDE1NTIgbm0gR29sZFxuICAnIzM0ZjVhOCcsIC8vIDE1NDYgbm0gRW1lcmFsZFxuICAnIzM4ZThmZicsIC8vIDE1NDAgbm0gQ3lhblxuICAnIzVlOGJmZicsIC8vIDE1MzQgbm0gQ29iYWx0XG4gICcjYzc3ZGZmJywgLy8gMTUyOCBubSBWaW9sZXRcbl07XG4iLCAiaW1wb3J0IHtcbiAgQmVuZExlYWtQb2ludCxcbiAgRmliZXJDb250cm9sUG9pbnQsXG4gIFBoeXNpY3NTbmFwc2hvdCxcbiAgUHJpc21TdGF0ZSxcbiAgUmVwZWF0ZXJTdGF0ZSxcbiAgU3BsaW5lU2FtcGxlLFxuICBWZWMyLFxufSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gY2F0bXVsbFJvbShwMDogVmVjMiwgcDE6IFZlYzIsIHAyOiBWZWMyLCBwMzogVmVjMiwgdDogbnVtYmVyKTogVmVjMiB7XG4gIGNvbnN0IHQyID0gdCAqIHQ7XG4gIGNvbnN0IHQzID0gdDIgKiB0O1xuICByZXR1cm4ge1xuICAgIHg6XG4gICAgICAwLjUgKlxuICAgICAgKDIgKiBwMS54ICtcbiAgICAgICAgKC1wMC54ICsgcDIueCkgKiB0ICtcbiAgICAgICAgKDIgKiBwMC54IC0gNSAqIHAxLnggKyA0ICogcDIueCAtIHAzLngpICogdDIgK1xuICAgICAgICAoLXAwLnggKyAzICogcDEueCAtIDMgKiBwMi54ICsgcDMueCkgKiB0MyksXG4gICAgeTpcbiAgICAgIDAuNSAqXG4gICAgICAoMiAqIHAxLnkgK1xuICAgICAgICAoLXAwLnkgKyBwMi55KSAqIHQgK1xuICAgICAgICAoMiAqIHAwLnkgLSA1ICogcDEueSArIDQgKiBwMi55IC0gcDMueSkgKiB0MiArXG4gICAgICAgICgtcDAueSArIDMgKiBwMS55IC0gMyAqIHAyLnkgKyBwMy55KSAqIHQzKSxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNhbXBsZUZpYmVyU3BsaW5lKFxuICBjb250cm9sUG9pbnRzOiBGaWJlckNvbnRyb2xQb2ludFtdLFxuICB3aWR0aDogbnVtYmVyLFxuICBoZWlnaHQ6IG51bWJlcixcbiAgc2FtcGxlc1BlclNlZyA9IDI2XG4pOiBTcGxpbmVTYW1wbGVbXSB7XG4gIC8vIFN0YXJ0IHNwbGluZSBhdCBNVVggKGluZGV4IDEpIHRocm91Z2ggbWlkIHdheXBvaW50cyB0byBERU1VWCAobGFzdCBpbmRleClcbiAgY29uc3QgcHRzOiBWZWMyW10gPSBjb250cm9sUG9pbnRzLnNsaWNlKDEpLm1hcCgoY3ApID0+ICh7XG4gICAgeDogY3AubnggKiB3aWR0aCxcbiAgICB5OiBjcC5ueSAqIGhlaWdodCxcbiAgfSkpO1xuXG4gIGlmIChwdHMubGVuZ3RoIDwgMikgcmV0dXJuIFtdO1xuXG4gIGNvbnN0IHJhdzogVmVjMltdID0gW107XG4gIGNvbnN0IHNlZ0NvdW50ID0gcHRzLmxlbmd0aCAtIDE7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgc2VnQ291bnQ7IGkrKykge1xuICAgIGNvbnN0IHAwID0gcHRzW01hdGgubWF4KDAsIGkgLSAxKV07XG4gICAgY29uc3QgcDEgPSBwdHNbaV07XG4gICAgY29uc3QgcDIgPSBwdHNbaSArIDFdO1xuICAgIGNvbnN0IHAzID0gcHRzW01hdGgubWluKHB0cy5sZW5ndGggLSAxLCBpICsgMildO1xuICAgIGNvbnN0IHN0ZXBzID0gaSA9PT0gc2VnQ291bnQgLSAxID8gc2FtcGxlc1BlclNlZyA6IHNhbXBsZXNQZXJTZWc7XG4gICAgZm9yIChsZXQgcyA9IDA7IHMgPCBzdGVwczsgcysrKSB7XG4gICAgICBpZiAoaSA+IDAgJiYgcyA9PT0gMCkgY29udGludWU7XG4gICAgICBjb25zdCB1ID0gcyAvIChzdGVwcyAtIDEpO1xuICAgICAgcmF3LnB1c2goY2F0bXVsbFJvbShwMCwgcDEsIHAyLCBwMywgdSkpO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHNhbXBsZXM6IFNwbGluZVNhbXBsZVtdID0gW107XG4gIGNvbnN0IG4gPSByYXcubGVuZ3RoO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IG47IGkrKykge1xuICAgIGNvbnN0IHByZXYgPSByYXdbTWF0aC5tYXgoMCwgaSAtIDEpXTtcbiAgICBjb25zdCBjdXJyID0gcmF3W2ldO1xuICAgIGNvbnN0IG5leHQgPSByYXdbTWF0aC5taW4obiAtIDEsIGkgKyAxKV07XG5cbiAgICBjb25zdCBkeCA9IG5leHQueCAtIHByZXYueDtcbiAgICBjb25zdCBkeSA9IG5leHQueSAtIHByZXYueTtcbiAgICBjb25zdCBsZW4gPSBNYXRoLmh5cG90KGR4LCBkeSkgfHwgMTtcbiAgICBjb25zdCB0eCA9IGR4IC8gbGVuO1xuICAgIGNvbnN0IHR5ID0gZHkgLyBsZW47XG4gICAgY29uc3QgbnggPSAtdHk7XG4gICAgY29uc3QgbnkgPSB0eDtcblxuICAgIGxldCBjdXJ2YXR1cmUgPSAwO1xuICAgIGlmIChpID4gMSAmJiBpIDwgbiAtIDIpIHtcbiAgICAgIGNvbnN0IGEgPSByYXdbaSAtIDJdO1xuICAgICAgY29uc3QgYiA9IHJhd1tpXTtcbiAgICAgIGNvbnN0IGMgPSByYXdbaSArIDJdO1xuICAgICAgY29uc3QgdjF4ID0gYi54IC0gYS54O1xuICAgICAgY29uc3QgdjF5ID0gYi55IC0gYS55O1xuICAgICAgY29uc3QgdjJ4ID0gYy54IC0gYi54O1xuICAgICAgY29uc3QgdjJ5ID0gYy55IC0gYi55O1xuICAgICAgY29uc3QgbDEgPSBNYXRoLmh5cG90KHYxeCwgdjF5KSB8fCAxO1xuICAgICAgY29uc3QgbDIgPSBNYXRoLmh5cG90KHYyeCwgdjJ5KSB8fCAxO1xuICAgICAgY29uc3QgY3Jvc3MgPSAodjF4ICogdjJ5IC0gdjF5ICogdjJ4KSAvIChsMSAqIGwyKTtcbiAgICAgIGNvbnN0IGRvdCA9IE1hdGgubWF4KC0xLCBNYXRoLm1pbigxLCAodjF4ICogdjJ4ICsgdjF5ICogdjJ5KSAvIChsMSAqIGwyKSkpO1xuICAgICAgY29uc3QgZFRoZXRhID0gTWF0aC5hY29zKGRvdCk7XG4gICAgICBjb25zdCBkcyA9IDAuNSAqIChsMSArIGwyKTtcbiAgICAgIGN1cnZhdHVyZSA9IGRzID4gMC41ID8gKE1hdGguc2lnbihjcm9zcyB8fCAxKSAqIGRUaGV0YSkgLyBkcyA6IDA7XG4gICAgfVxuXG4gICAgc2FtcGxlcy5wdXNoKHtcbiAgICAgIHg6IGN1cnIueCxcbiAgICAgIHk6IGN1cnIueSxcbiAgICAgIHR4LFxuICAgICAgdHksXG4gICAgICBueCxcbiAgICAgIG55LFxuICAgICAgY3VydmF0dXJlLFxuICAgICAgdDogbiA+IDEgPyBpIC8gKG4gLSAxKSA6IDAsXG4gICAgfSk7XG4gIH1cblxuICByZXR1cm4gc2FtcGxlcztcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlT3B0aWNzUGh5c2ljcyhcbiAgbkNvcmU6IG51bWJlcixcbiAgbkNsYWRkaW5nOiBudW1iZXIsXG4gIGNoYW5uZWxzOiBudW1iZXIsXG4gIGNvbnRyb2xQb2ludHM6IEZpYmVyQ29udHJvbFBvaW50W10sXG4gIHByaXNtOiBQcmlzbVN0YXRlLFxuICByZXBlYXRlcjogUmVwZWF0ZXJTdGF0ZSxcbiAgd2lkdGg6IG51bWJlcixcbiAgaGVpZ2h0OiBudW1iZXJcbik6IFBoeXNpY3NTbmFwc2hvdCB7XG4gIGNvbnN0IHNwbGluZSA9IHNhbXBsZUZpYmVyU3BsaW5lKGNvbnRyb2xQb2ludHMsIHdpZHRoLCBoZWlnaHQsIDI4KTtcblxuICAvLyAxLiBDcml0aWNhbCBBbmdsZSAmIFRvdGFsIEludGVybmFsIFJlZmxlY3Rpb24gKFRJUilcbiAgY29uc3QgZGVsdGFOID0gbkNvcmUgLSBuQ2xhZGRpbmc7XG4gIGxldCBjcml0aWNhbEFuZ2xlRGVnOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgaWYgKG5Db3JlID4gbkNsYWRkaW5nICsgMC4wMDAxKSB7XG4gICAgY29uc3QgcmF0aW8gPSBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCBuQ2xhZGRpbmcgLyBuQ29yZSkpO1xuICAgIGNyaXRpY2FsQW5nbGVEZWcgPSAoTWF0aC5hc2luKHJhdGlvKSAqIDE4MCkgLyBNYXRoLlBJO1xuICB9XG5cbiAgLy8gU3RhbmRhcmQgZ3VpZGVkIGxhdW5jaCBhbmdsZSBpbnNpZGUgZmliZXIgY29yZSByZWxhdGl2ZSB0byB3YWxsIG5vcm1hbCAofjc2IGRlZylcbiAgLy8gSGlnaGVyIGN1cnZhdHVyZSByZWR1Y2VzIHRoZSBlZmZlY3RpdmUgaW5jaWRlbmNlIGFuZ2xlIG9uIG91dGVyIGJlbmQgd2FsbC5cbiAgY29uc3QgYmFzZUluY2lkZW5jZURlZyA9IDc4LjU7XG4gIGNvbnN0IHRpckFjdGl2ZSA9IGNyaXRpY2FsQW5nbGVEZWcgIT09IG51bGwgJiYgYmFzZUluY2lkZW5jZURlZyA+IGNyaXRpY2FsQW5nbGVEZWc7XG4gIGNvbnN0IG51bWVyaWNhbEFwZXJ0dXJlID1cbiAgICBuQ29yZSA+IG5DbGFkZGluZyA/IE1hdGguc3FydChNYXRoLm1heCgwLCBuQ29yZSAqIG5Db3JlIC0gbkNsYWRkaW5nICogbkNsYWRkaW5nKSkgOiAwO1xuXG4gIC8vIDIuIENhYmxlIEJlbmQgTG9zcyBhbG9uZyBzcGxpbmVcbiAgLy8gU2NhbGUgY3VydmF0dXJlIHRocmVzaG9sZCByZWxhdGl2ZSB0byB2aWV3cG9ydCBzaXplIHNvIG1vYmlsZSAmIGRlc2t0b3AgZmVlbCBjb25zaXN0ZW50XG4gIGNvbnN0IHJlZlNwYW4gPSBNYXRoLm1heCgzMjAsIE1hdGgubWluKHdpZHRoLCBoZWlnaHQgKiAxLjQ1KSk7XG4gIC8vIEhpZ2hlciBkZWx0YU4gZ2l2ZXMgc2xpZ2h0bHkgYmV0dGVyIGJlbmQgdG9sZXJhbmNlICh0aWdodGVyIGNvbmZpbmVtZW50KVxuICBjb25zdCBjb25maW5lbWVudEJvbnVzID0gTWF0aC5taW4oMS4zNSwgMC43NSArIE1hdGgubWF4KDAsIGRlbHRhTikgKiAzLjApO1xuICBjb25zdCBzYWZlQ3VydmF0dXJlID0gKDIuMTUgLyByZWZTcGFuKSAqIGNvbmZpbmVtZW50Qm9udXM7XG5cbiAgbGV0IG1heEN1cnZhdHVyZSA9IDA7XG4gIGxldCBiZW5kTG9zc0FjY3VtID0gMDtcbiAgY29uc3QgbGVha1BvaW50czogQmVuZExlYWtQb2ludFtdID0gW107XG5cbiAgZm9yIChsZXQgaSA9IDQ7IGkgPCBzcGxpbmUubGVuZ3RoIC0gNDsgaSsrKSB7XG4gICAgY29uc3QgcyA9IHNwbGluZVtpXTtcbiAgICBjb25zdCBhYnNLID0gTWF0aC5hYnMocy5jdXJ2YXR1cmUpO1xuICAgIGlmIChhYnNLID4gbWF4Q3VydmF0dXJlKSBtYXhDdXJ2YXR1cmUgPSBhYnNLO1xuXG4gICAgaWYgKGFic0sgPiBzYWZlQ3VydmF0dXJlKSB7XG4gICAgICBjb25zdCBleGNlc3MgPSAoYWJzSyAtIHNhZmVDdXJ2YXR1cmUpIC8gKHNhZmVDdXJ2YXR1cmUgKiAxLjM1KTtcbiAgICAgIGNvbnN0IHNldmVyaXR5ID0gTWF0aC5taW4oMSwgZXhjZXNzKTtcbiAgICAgIGJlbmRMb3NzQWNjdW0gKz0gc2V2ZXJpdHkgKiAwLjA0MjtcblxuICAgICAgLy8gUmVjb3JkIGxvY2FsIHBlYWtzIGZvciB2aXN1YWwgZXNjYXBpbmcgcmF5c1xuICAgICAgY29uc3QgcHJldksgPSBNYXRoLmFicyhzcGxpbmVbaSAtIDFdLmN1cnZhdHVyZSk7XG4gICAgICBjb25zdCBuZXh0SyA9IE1hdGguYWJzKHNwbGluZVtpICsgMV0uY3VydmF0dXJlKTtcbiAgICAgIGlmIChhYnNLID49IHByZXZLICYmIGFic0sgPj0gbmV4dEsgJiYgc2V2ZXJpdHkgPiAwLjE0KSB7XG4gICAgICAgIC8vIExpZ2h0IGVzY2FwZXMgdG93YXJkIHRoZSBvdXRzaWRlIG9mIHRoZSBiZW5kXG4gICAgICAgIGNvbnN0IG91dFNpZ24gPSBzLmN1cnZhdHVyZSA+PSAwID8gLTEgOiAxO1xuICAgICAgICBsZWFrUG9pbnRzLnB1c2goe1xuICAgICAgICAgIHg6IHMueCxcbiAgICAgICAgICB5OiBzLnksXG4gICAgICAgICAgZGlyWDogcy5ueCAqIG91dFNpZ24gKiAwLjc1ICsgcy50eCAqIDAuNjYsXG4gICAgICAgICAgZGlyWTogcy5ueSAqIG91dFNpZ24gKiAwLjc1ICsgcy50eSAqIDAuNjYsXG4gICAgICAgICAgc2V2ZXJpdHksXG4gICAgICAgICAgY3VydmVSYWRpdXNQeDogYWJzSyA+IDAuMDAwMSA/IDEgLyBhYnNLIDogOTk5OSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYmVuZExvc3NSYXRpbyA9IE1hdGgubWluKDAuOTIsIGJlbmRMb3NzQWNjdW0pO1xuXG4gIC8vIDMuIFByaXNtIFdETSBBbGlnbm1lbnQgRWZmaWNpZW5jeVxuICBjb25zdCBweCA9IHByaXNtLm54ICogd2lkdGg7XG4gIGNvbnN0IHB5ID0gcHJpc20ubnkgKiBoZWlnaHQ7XG4gIGNvbnN0IHR4ID0gcHJpc20udGFyZ2V0TnggKiB3aWR0aDtcbiAgY29uc3QgdHkgPSBwcmlzbS50YXJnZXROeSAqIGhlaWdodDtcbiAgY29uc3QgcHJpc21EaXN0ID0gTWF0aC5oeXBvdChweCAtIHR4LCBweSAtIHR5KTtcbiAgY29uc3Qgc25hcFJhZGl1cyA9IE1hdGgubWF4KDM2LCBNYXRoLm1pbih3aWR0aCwgaGVpZ2h0KSAqIDAuMDYpO1xuICBjb25zdCBmYWxsb2ZmUmFkaXVzID0gTWF0aC5tYXgoMTMwLCBNYXRoLm1pbih3aWR0aCwgaGVpZ2h0KSAqIDAuMjIpO1xuXG4gIGxldCBwcmlzbUVmZmljaWVuY3kgPSAxO1xuICBpZiAocHJpc21EaXN0IDw9IHNuYXBSYWRpdXMpIHtcbiAgICBwcmlzbUVmZmljaWVuY3kgPSAxO1xuICAgIHByaXNtLmFsaWduZWQgPSB0cnVlO1xuICB9IGVsc2Uge1xuICAgIHByaXNtLmFsaWduZWQgPSBmYWxzZTtcbiAgICBwcmlzbUVmZmljaWVuY3kgPSBNYXRoLm1heCgwLjA4LCAxIC0gKHByaXNtRGlzdCAtIHNuYXBSYWRpdXMpIC8gZmFsbG9mZlJhZGl1cyk7XG4gIH1cbiAgcHJpc20uY291cGxpbmdFZmZpY2llbmN5ID0gcHJpc21FZmZpY2llbmN5O1xuXG4gIC8vIDQuIFRyYW5zb2NlYW5pYyBPcHRpY2FsIFJlcGVhdGVyIFByb3hpbWl0eVxuICBjb25zdCByeCA9IHJlcGVhdGVyLm54ICogd2lkdGg7XG4gIGNvbnN0IHJ5ID0gcmVwZWF0ZXIubnkgKiBoZWlnaHQ7XG4gIGxldCBtaW5SZXBlYXRlckRpc3QgPSBJbmZpbml0eTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBzcGxpbmUubGVuZ3RoOyBpICs9IDIpIHtcbiAgICBjb25zdCBkID0gTWF0aC5oeXBvdChzcGxpbmVbaV0ueCAtIHJ4LCBzcGxpbmVbaV0ueSAtIHJ5KTtcbiAgICBpZiAoZCA8IG1pblJlcGVhdGVyRGlzdCkgbWluUmVwZWF0ZXJEaXN0ID0gZDtcbiAgfVxuICBjb25zdCByZXBlYXRlclJhZGl1cyA9IE1hdGgubWF4KDQ0LCBNYXRoLm1pbih3aWR0aCwgaGVpZ2h0KSAqIDAuMDc1KTtcbiAgY29uc3QgcmVwZWF0ZXJCb29zdGVkID0gbWluUmVwZWF0ZXJEaXN0IDw9IHJlcGVhdGVyUmFkaXVzO1xuICByZXBlYXRlci5hY3RpdmUgPSByZXBlYXRlckJvb3N0ZWQ7XG4gIHJlcGVhdGVyLmJvb3N0QW1vdW50ID0gcmVwZWF0ZXJCb29zdGVkID8gMSA6IDA7XG5cbiAgLy8gNS4gT3ZlcmFsbCBTaWduYWwgU3RyZW5ndGggJiBUZXJhYml0IFRocm91Z2hwdXRcbiAgbGV0IHNpZ25hbFN0cmVuZ3RoID0gMDtcbiAgaWYgKHRpckFjdGl2ZSkge1xuICAgIC8vIEJhc2UgdHJhbnNvY2VhbmljIGF0dGVudWF0aW9uICg2MiUgd2l0aG91dCByZXBlYXRlciwgYm9vc3RlZCB0byAxMDAlIHdpdGggcmVwZWF0ZXIpXG4gICAgY29uc3QgZGlzdGFuY2VGYWN0b3IgPSByZXBlYXRlckJvb3N0ZWQgPyAxLjAgOiAwLjY4O1xuICAgIC8vIFNsaWdodCBtYXJnaW4gYm9udXMgd2hlbiBjcml0aWNhbCBhbmdsZSBpcyBjb21mb3J0YWJseSBiZWxvdyBpbmNpZGVuY2UgYW5nbGVcbiAgICBjb25zdCB0aXJNYXJnaW4gPSBjcml0aWNhbEFuZ2xlRGVnICE9PSBudWxsID8gTWF0aC5taW4oMSwgKGJhc2VJbmNpZGVuY2VEZWcgLSBjcml0aWNhbEFuZ2xlRGVnKSAvIDggKyAwLjQ1KSA6IDA7XG4gICAgc2lnbmFsU3RyZW5ndGggPSBNYXRoLm1heChcbiAgICAgIDAuMDQsXG4gICAgICBNYXRoLm1pbigxLCBkaXN0YW5jZUZhY3RvciAqIHRpck1hcmdpbiAqICgxIC0gYmVuZExvc3NSYXRpbykgKiBwcmlzbUVmZmljaWVuY3kpXG4gICAgKTtcbiAgfSBlbHNlIHtcbiAgICBzaWduYWxTdHJlbmd0aCA9IDAuMDQ7XG4gIH1cblxuICAvLyBFYWNoIFdETSBjaGFubmVsIGNhcnJpZXMgMS4wIFRicHMgYXQgZnVsbCBzaWduYWwgc3RyZW5ndGggKHVwIHRvIDY0LjAgVGJwcyEpXG4gIGNvbnN0IHRocm91Z2hwdXRUYnBzID0gdGlyQWN0aXZlID8gTnVtYmVyKChjaGFubmVscyAqIHNpZ25hbFN0cmVuZ3RoKS50b0ZpeGVkKDEpKSA6IDA7XG5cbiAgLy8gRWZmZWN0aXZlIGluY2lkZW5jZSBhbmdsZSBzaG93biBpbiBtaWNyb3Njb3BlIChkcm9wcyB3aGVuIGJlbnQgdGlnaHRseSlcbiAgY29uc3QgYmVuZEFuZ2xlRHJvcCA9IE1hdGgubWluKDI2LCBiZW5kTG9zc1JhdGlvICogMzApO1xuICBjb25zdCBpbmNpZGVuY2VBbmdsZURlZyA9IE1hdGgubWF4KDQyLCBiYXNlSW5jaWRlbmNlRGVnIC0gYmVuZEFuZ2xlRHJvcCk7XG5cbiAgcmV0dXJuIHtcbiAgICBuQ29yZSxcbiAgICBuQ2xhZGRpbmcsXG4gICAgY3JpdGljYWxBbmdsZURlZyxcbiAgICBpbmNpZGVuY2VBbmdsZURlZyxcbiAgICB0aXJBY3RpdmUsXG4gICAgbnVtZXJpY2FsQXBlcnR1cmUsXG4gICAgYmVuZExvc3NSYXRpbyxcbiAgICBtYXhDdXJ2YXR1cmUsXG4gICAgcHJpc21FZmZpY2llbmN5LFxuICAgIHJlcGVhdGVyQm9vc3RlZCxcbiAgICBzaWduYWxTdHJlbmd0aCxcbiAgICB0aHJvdWdocHV0VGJwcyxcbiAgICBsZWFrUG9pbnRzLFxuICAgIHNwbGluZSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBSQUlOQk9XX1NQRUNUUlVNIH0gZnJvbSAnLi9jb25jZXB0cyc7XG5pbXBvcnQge1xuICBDaXR5RmlyZXdvcmssXG4gIENpdHlOb2RlLFxuICBEYXRhUHVsc2UsXG4gIEZpYmVyQ29udHJvbFBvaW50LFxuICBGbG9hdGluZ0NhbGxvdXQsXG4gIExlYWtQYXJ0aWNsZSxcbiAgUGh5c2ljc1NuYXBzaG90LFxuICBQcmlzbVN0YXRlLFxuICBSZXBlYXRlclN0YXRlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJBc3NldHMge1xuICBiZ01hcDogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpc206IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHJlcGVhdGVyOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBjaXR5OiBIVE1MSW1hZ2VFbGVtZW50O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFJlbmRlckNvbnRleHRTdGF0ZSB7XG4gIHRpbWU6IG51bWJlcjtcbiAgd2lkdGg6IG51bWJlcjtcbiAgaGVpZ2h0OiBudW1iZXI7XG4gIHBoeXNpY3M6IFBoeXNpY3NTbmFwc2hvdDtcbiAgY29udHJvbFBvaW50czogRmliZXJDb250cm9sUG9pbnRbXTtcbiAgY2l0aWVzOiBDaXR5Tm9kZVtdO1xuICBwcmlzbTogUHJpc21TdGF0ZTtcbiAgcmVwZWF0ZXI6IFJlcGVhdGVyU3RhdGU7XG4gIGNoYW5uZWxzOiBudW1iZXI7XG4gIHB1bHNlczogRGF0YVB1bHNlW107XG4gIGxlYWtQYXJ0aWNsZXM6IExlYWtQYXJ0aWNsZVtdO1xuICBmaXJld29ya3M6IENpdHlGaXJld29ya1tdO1xuICBjYWxsb3V0czogRmxvYXRpbmdDYWxsb3V0W107XG4gIGRyYWdnaW5nSWQ6IHN0cmluZyB8IG51bGw7XG4gIGhvdmVyZWRJZDogc3RyaW5nIHwgbnVsbDtcbiAgaXNQbGF5aW5nOiBib29sZWFuO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gbG9hZFJlbmRlckFzc2V0cygpOiBSZW5kZXJBc3NldHMge1xuICBjb25zdCBsb2FkID0gKHNyYzogc3RyaW5nKSA9PiB7XG4gICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgaW1nLnNyYyA9IHNyYztcbiAgICByZXR1cm4gaW1nO1xuICB9O1xuICByZXR1cm4ge1xuICAgIGJnTWFwOiBsb2FkKCdhc3NldHMvYmdfb2NlYW5fbWFwLnBuZycpLFxuICAgIHByaXNtOiBsb2FkKCdhc3NldHMvcHJpc20ucG5nJyksXG4gICAgcmVwZWF0ZXI6IGxvYWQoJ2Fzc2V0cy9yZXBlYXRlci5wbmcnKSxcbiAgICBjaXR5OiBsb2FkKCdhc3NldHMvY2l0eV9ub2RlLnBuZycpLFxuICB9O1xufVxuXG5leHBvcnQgY2xhc3MgT3B0aWNzUmVuZGVyZXIge1xuICBwcml2YXRlIGFzc2V0czogUmVuZGVyQXNzZXRzO1xuXG4gIGNvbnN0cnVjdG9yKGFzc2V0czogUmVuZGVyQXNzZXRzKSB7XG4gICAgdGhpcy5hc3NldHMgPSBhc3NldHM7XG4gIH1cblxuICByZW5kZXIoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJDb250ZXh0U3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB7IHdpZHRoLCBoZWlnaHQsIHBoeXNpY3MsIHRpbWUgfSA9IHN0YXRlO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyAxLiBEZWVwIG9ic2lkaWFuIG9jZWFuIGJhY2tkcm9wXG4gICAgdGhpcy5kcmF3QmFja2Ryb3AoY3R4LCB3aWR0aCwgaGVpZ2h0LCB0aW1lKTtcblxuICAgIC8vIDIuIFRyYW5zbWl0dGVyIG11bHRpLWNvbG9yIGxhc2VyIGJlYW1zIC0+IFByaXNtIC0+IE1VWFxuICAgIHRoaXMuZHJhd1RyYW5zbWl0dGVyQmVhbXMoY3R4LCBzdGF0ZSk7XG5cbiAgICAvLyAzLiBNYWluIFRyYW5zb2NlYW5pYyBHbGFzcyBGaWJlciAoQ2xhZGRpbmcgKyBDb3JlICsgQm91bmNpbmcgVElSIFJheXMpXG4gICAgdGhpcy5kcmF3R2xhc3NGaWJlcihjdHgsIHN0YXRlKTtcblxuICAgIC8vIDQuIERlbXVsdGlwbGV4ZXIgc3BsaXQgZmFuIC0+IERlc3RpbmF0aW9uIENvYXN0YWwgQ2l0aWVzXG4gICAgdGhpcy5kcmF3RGVtdXhCZWFtcyhjdHgsIHN0YXRlKTtcblxuICAgIC8vIDUuIFRyYW5zb2NlYW5pYyBPcHRpY2FsIFJlcGVhdGVyXG4gICAgdGhpcy5kcmF3UmVwZWF0ZXIoY3R4LCBzdGF0ZSk7XG5cbiAgICAvLyA2LiBEcmFnZ2FibGUgV2F2ZWxlbmd0aCBGaWx0ZXIgUHJpc20gJiBUYXJnZXQgUmluZ1xuICAgIHRoaXMuZHJhd1ByaXNtKGN0eCwgc3RhdGUpO1xuXG4gICAgLy8gNy4gRHJhZ2dhYmxlIENhYmxlIEJ1b3kgQ29udHJvbCBQb2ludHNcbiAgICB0aGlzLmRyYXdDb250cm9sUG9pbnRzKGN0eCwgc3RhdGUpO1xuXG4gICAgLy8gOC4gQ29hc3RhbCBDaXRpZXMgKFRYICYgUlggSHVicylcbiAgICB0aGlzLmRyYXdDaXRpZXMoY3R4LCBzdGF0ZSk7XG5cbiAgICAvLyA5LiBEYXRhIEJ1cnN0IFB1bHNlcywgTGVha2FnZSBQYXJ0aWNsZXMgJiBDaXR5IEZpcmV3b3Jrc1xuICAgIHRoaXMuZHJhd0RhdGFQdWxzZXMoY3R4LCBzdGF0ZSk7XG4gICAgdGhpcy5kcmF3UGFydGljbGVzKGN0eCwgc3RhdGUpO1xuICAgIHRoaXMuZHJhd0NhbGxvdXRzKGN0eCwgc3RhdGUpO1xuXG4gICAgLy8gMTAuIExpdmUgVElSIEFuZ2xlIE1pY3Jvc2NvcGUgSW5zZXQgKHdoZW4gcGxheWluZyBhbmQgdmlld3BvcnQgaGFzIHJvb20pXG4gICAgaWYgKHN0YXRlLmlzUGxheWluZyAmJiB3aWR0aCA+PSA1NDAgJiYgaGVpZ2h0ID49IDQzMCkge1xuICAgICAgdGhpcy5kcmF3VGlyTWljcm9zY29wZShjdHgsIHdpZHRoLCBoZWlnaHQsIHBoeXNpY3MsIHRpbWUpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYWNrZHJvcChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdzogbnVtYmVyLCBoOiBudW1iZXIsIHRpbWU6IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA0MDkxNCc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgY29uc3QgaW1nID0gdGhpcy5hc3NldHMuYmdNYXA7XG4gICAgaWYgKGltZy5jb21wbGV0ZSAmJiBpbWcubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3IC8gaW1nLm5hdHVyYWxXaWR0aCwgaCAvIGltZy5uYXR1cmFsSGVpZ2h0KTtcbiAgICAgIGNvbnN0IGR3ID0gaW1nLm5hdHVyYWxXaWR0aCAqIHNjYWxlO1xuICAgICAgY29uc3QgZGggPSBpbWcubmF0dXJhbEhlaWdodCAqIHNjYWxlO1xuICAgICAgY29uc3QgZHggPSAodyAtIGR3KSAqIDAuNTtcbiAgICAgIGNvbnN0IGR5ID0gKGggLSBkaCkgKiAwLjU7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjg2O1xuICAgICAgY3R4LmRyYXdJbWFnZShpbWcsIGR4LCBkeSwgZHcsIGRoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGRhcmstZ2xhc3MgdmlnbmV0dGUgc28gZ2xvd2luZyByYWluYm93IGxhc2VycyBzdGFuZCBvdXQgdml2aWRseVxuICAgIGNvbnN0IHZpZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh3ICogMC41LCBoICogMC40OCwgTWF0aC5taW4odywgaCkgKiAwLjIsIHcgKiAwLjUsIGggKiAwLjUsIE1hdGgubWF4KHcsIGgpICogMC43Mik7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgwLCAncmdiYSg1LCAxNCwgMzAsIDAuMTQpJyk7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgzLCA3LCAxNiwgMC43MiknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gdmlnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIEdlbnRsZSBvY2VhbiBiYXRoeW1ldHJpYyBwdWxzZSByaW5ncyBpbiB0aGUgY2VudGVyXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDIzMiwgMjU1LCAwLjA1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3QgckJhc2UgPSAoKHRpbWUgKiAyNCkgJSAxODApICsgNjA7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmModyAqIDAuNTIsIGggKiAwLjQ4LCByQmFzZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RyYW5zbWl0dGVyQmVhbXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJDb250ZXh0U3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB7IHdpZHRoLCBoZWlnaHQsIGNvbnRyb2xQb2ludHMsIHByaXNtLCBjaGFubmVscywgdGltZSB9ID0gc3RhdGU7XG4gICAgY29uc3QgdHhQdCA9IGNvbnRyb2xQb2ludHNbMF07XG4gICAgY29uc3QgbXV4UHQgPSBjb250cm9sUG9pbnRzWzFdO1xuICAgIGlmICghdHhQdCB8fCAhbXV4UHQpIHJldHVybjtcblxuICAgIGNvbnN0IHR4WCA9IHR4UHQubnggKiB3aWR0aDtcbiAgICBjb25zdCB0eFkgPSB0eFB0Lm55ICogaGVpZ2h0O1xuICAgIGNvbnN0IHByaXNtWCA9IHByaXNtLm54ICogd2lkdGg7XG4gICAgY29uc3QgcHJpc21ZID0gcHJpc20ubnkgKiBoZWlnaHQ7XG4gICAgY29uc3QgbXV4WCA9IG11eFB0Lm54ICogd2lkdGg7XG4gICAgY29uc3QgbXV4WSA9IG11eFB0Lm55ICogaGVpZ2h0O1xuXG4gICAgY29uc3QgdmlzaWJsZUNvbG9ycyA9IGNoYW5uZWxzID09PSAxID8gW1JBSU5CT1dfU1BFQ1RSVU1bNF1dIDogUkFJTkJPV19TUEVDVFJVTS5zbGljZSgwLCBjaGFubmVscyA+PSAxNiA/IDcgOiA1KTtcbiAgICBjb25zdCBzcHJlYWQgPSBNYXRoLm1pbig1NCwgaGVpZ2h0ICogMC4wODUpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuXG4gICAgdmlzaWJsZUNvbG9ycy5mb3JFYWNoKChjb2xvciwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBmcmFjID0gdmlzaWJsZUNvbG9ycy5sZW5ndGggPT09IDEgPyAwIDogaWR4IC8gKHZpc2libGVDb2xvcnMubGVuZ3RoIC0gMSkgLSAwLjU7XG4gICAgICBjb25zdCBzdGFydFkgPSB0eFkgKyBmcmFjICogc3ByZWFkO1xuICAgICAgY29uc3QgaGl0WSA9IHByaXNtWSArIGZyYWMgKiAoc3ByZWFkICogMC4zNSk7XG5cbiAgICAgIC8vIEJlYW0gZnJvbSBUWCBjaXR5IHRvIFByaXNtXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjY7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjc4O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh0eFgsIHN0YXJ0WSk7XG4gICAgICBjdHgubGluZVRvKHByaXNtWCwgaGl0WSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIEdsb3cgaGFsb1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDc7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjI7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIFJlZnJhY3RlZCBiZWFtIGV4aXRpbmcgUHJpc20gdG93YXJkIE1VWCAoaWYgbWlzYWxpZ25lZCwgYmVhbSBmYW5zIGF3YXkhKVxuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gcHJpc20uYWxpZ25lZCA/IDAuODUgOiAwLjQyO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHByaXNtLmFsaWduZWQgPyAyLjQgOiAyLjA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHByaXNtWCwgaGl0WSk7XG4gICAgICBpZiAocHJpc20uYWxpZ25lZCkge1xuICAgICAgICBjdHgubGluZVRvKG11eFgsIG11eFkpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gRGlzcGVyc2VkIG1pc2FsaWduZWQgcmFpbmJvdyByYXlzIG1pc3MgdGhlIGZpYmVyIGNvcmVcbiAgICAgICAgY29uc3QgbWlzc1ggPSBwcmlzbVggKyBNYXRoLm1pbigxMTAsIHdpZHRoICogMC4xMik7XG4gICAgICAgIGNvbnN0IG1pc3NZID0gaGl0WSArIGZyYWMgKiA2OCArIE1hdGguc2luKHRpbWUgKiAyICsgaWR4KSAqIDQ7XG4gICAgICAgIGN0eC5saW5lVG8obWlzc1gsIG1pc3NZKTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9KTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdHbGFzc0ZpYmVyKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyBwaHlzaWNzLCBjaGFubmVscywgdGltZSB9ID0gc3RhdGU7XG4gICAgY29uc3Qgc3BsaW5lID0gcGh5c2ljcy5zcGxpbmU7XG4gICAgaWYgKHNwbGluZS5sZW5ndGggPCAyKSByZXR1cm47XG5cbiAgICBjb25zdCBjbGFkZGluZ1dpZHRoID0gMjIgKyAocGh5c2ljcy5uQ2xhZGRpbmcgLSAxLjI1KSAqIDE0O1xuICAgIGNvbnN0IGNvcmVXaWR0aCA9IDEwICsgKHBoeXNpY3MubkNvcmUgLSAxLjMpICogMTI7XG5cbiAgICBjb25zdCB0cmFjZVBhdGggPSAoKSA9PiB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHNwbGluZVswXS54LCBzcGxpbmVbMF0ueSk7XG4gICAgICBmb3IgKGxldCBpID0gMTsgaSA8IHNwbGluZS5sZW5ndGg7IGkrKykge1xuICAgICAgICBjdHgubGluZVRvKHNwbGluZVtpXS54LCBzcGxpbmVbaV0ueSk7XG4gICAgICB9XG4gICAgfTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5saW5lSm9pbiA9ICdyb3VuZCc7XG5cbiAgICAvLyBPdXRlciBvY2VhbiBhbWJpZW50IGdsb3dcbiAgICB0cmFjZVBhdGgoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBwaHlzaWNzLnRpckFjdGl2ZVxuICAgICAgPyAncmdiYSg1NiwgMjMyLCAyNTUsIDAuMTQpJ1xuICAgICAgOiAncmdiYSgyNTUsIDkzLCAxMTUsIDAuMTYpJztcbiAgICBjdHgubGluZVdpZHRoID0gY2xhZGRpbmdXaWR0aCArIDE2O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENsYWRkaW5nIGdsYXNzIHNoZWF0aCAob3V0ZXIgdHJhbnNsdWNlbnQgbGF5ZXIpXG4gICAgdHJhY2VQYXRoKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTEwLCAxNzUsIDI1NSwgMC4yNiknO1xuICAgIGN0eC5saW5lV2lkdGggPSBjbGFkZGluZ1dpZHRoO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENsYWRkaW5nIGdsYXNzIG91dGVyIGJvcmRlciBoaWdobGlnaHRzXG4gICAgdHJhY2VQYXRoKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTcwLCAyMjYsIDI1NSwgMC40NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSBjbGFkZGluZ1dpZHRoO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMjI7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG5cbiAgICAvLyBJbm5lciBDb3JlIGdsYXNzIGNoYW5uZWxcbiAgICB0cmFjZVBhdGgoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBwaHlzaWNzLnRpckFjdGl2ZVxuICAgICAgPyAncmdiYSgxOCwgNTQsIDk2LCAwLjg1KSdcbiAgICAgIDogJ3JnYmEoNjUsIDIwLCAzNiwgMC43OCknO1xuICAgIGN0eC5saW5lV2lkdGggPSBjb3JlV2lkdGg7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3BlY3VsYXIgZ2xhc3MgY2VudGVyIHNoZWVuXG4gICAgdHJhY2VQYXRoKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjEwLCAyNDUsIDI1NSwgMC4zNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSBNYXRoLm1heCgyLCBjb3JlV2lkdGggKiAwLjI1KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBMaXZlIGJvdW5jaW5nIHppZy16YWcgbGFzZXIgcmF5cyBpbnNpZGUgdGhlIGdsYXNzIGNvcmUhXG4gICAgY29uc3QgYm91bmNlSGFsZkFtcCA9IE1hdGgubWF4KDMuNSwgY29yZVdpZHRoICogMC40NCk7XG4gICAgY29uc3QgdmlzaWJsZVJheXMgPSBjaGFubmVscyA9PT0gMSA/IDEgOiBjaGFubmVscyA+PSA2NCA/IDUgOiAzO1xuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG5cbiAgICBmb3IgKGxldCByID0gMDsgciA8IHZpc2libGVSYXlzOyByKyspIHtcbiAgICAgIGNvbnN0IGNvbG9yID1cbiAgICAgICAgdmlzaWJsZVJheXMgPT09IDFcbiAgICAgICAgICA/ICcjMzhlOGZmJ1xuICAgICAgICAgIDogUkFJTkJPV19TUEVDVFJVTVtNYXRoLmZsb29yKChyIC8gdmlzaWJsZVJheXMpICogUkFJTkJPV19TUEVDVFJVTS5sZW5ndGgpXTtcbiAgICAgIGNvbnN0IHBoYXNlT2Zmc2V0ID0gciAqIDEuMTUgLSB0aW1lICogNS4yO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSB2aXNpYmxlUmF5cyA9PT0gMSA/IDIuNCA6IDEuNztcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHBoeXNpY3MudGlyQWN0aXZlID8gMC42NSAqIE1hdGgubWF4KDAuMjUsIHBoeXNpY3MucHJpc21FZmZpY2llbmN5KSA6IDAuMjI7XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGxldCBzdGFydGVkID0gZmFsc2U7XG4gICAgICBjb25zdCBtYXhJbmRleCA9IHBoeXNpY3MudGlyQWN0aXZlID8gc3BsaW5lLmxlbmd0aCA6IE1hdGgubWluKHNwbGluZS5sZW5ndGgsIDE2KTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbWF4SW5kZXg7IGkrKykge1xuICAgICAgICBjb25zdCBzID0gc3BsaW5lW2ldO1xuICAgICAgICAvLyBaaWctemFnIHRyaWFuZ2xlIHdhdmUgZm9yIGNyaXNwIG9wdGljYWwgcmVmbGVjdGlvbiBib3VuY2VzXG4gICAgICAgIGNvbnN0IGZyZXEgPSAwLjQ4O1xuICAgICAgICBjb25zdCB0cmkgPSAoMiAvIE1hdGguUEkpICogTWF0aC5hc2luKE1hdGguc2luKGkgKiBmcmVxICsgcGhhc2VPZmZzZXQpKTtcbiAgICAgICAgY29uc3Qgb2Zmc2V0ID0gdHJpICogYm91bmNlSGFsZkFtcDtcbiAgICAgICAgY29uc3QgYnggPSBzLnggKyBzLm54ICogb2Zmc2V0O1xuICAgICAgICBjb25zdCBieSA9IHMueSArIHMubnkgKiBvZmZzZXQ7XG4gICAgICAgIGlmICghc3RhcnRlZCkge1xuICAgICAgICAgIGN0eC5tb3ZlVG8oYngsIGJ5KTtcbiAgICAgICAgICBzdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjdHgubGluZVRvKGJ4LCBieSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBJZiBUSVIgaXMgYnJva2VuIChuX2NvcmUgPD0gbl9jbGFkZGluZyksIGRyYXcgcmVmcmFjdGVkIHJheXMgbGVha2luZyBvdXQgbmVhciB0aGUgc3RhcnQhXG4gICAgaWYgKCFwaHlzaWNzLnRpckFjdGl2ZSAmJiBzcGxpbmUubGVuZ3RoID4gMTApIHtcbiAgICAgIGZvciAobGV0IGkgPSAzOyBpIDwgMTg7IGkgKz0gMykge1xuICAgICAgICBjb25zdCBzID0gc3BsaW5lW2ldO1xuICAgICAgICBjb25zdCBzaWRlID0gaSAlIDIgPT09IDAgPyAxIDogLTE7XG4gICAgICAgIGNvbnN0IHJheUxlbiA9IDQ4ICsgTWF0aC5zaW4odGltZSAqIDYgKyBpKSAqIDEwO1xuICAgICAgICBjb25zdCBleCA9IHMueCArIChzLm54ICogc2lkZSAqIDAuOCArIHMudHggKiAwLjYpICogcmF5TGVuO1xuICAgICAgICBjb25zdCBleSA9IHMueSArIChzLm55ICogc2lkZSAqIDAuOCArIHMudHkgKiAwLjYpICogcmF5TGVuO1xuXG4gICAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQocy54LCBzLnksIGV4LCBleSk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgOTMsIDExNSwgMC45KScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNTUsIDkzLCAxMTUsIDApJyk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGdyYWQ7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyLjQ7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuODU7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhzLngsIHMueSk7XG4gICAgICAgIGN0eC5saW5lVG8oZXgsIGV5KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERyYXcgQmVuZCBMb3NzIGVzY2FwaW5nIHJheXMgJiBmbG9hdGluZyB3YXJuaW5nIHBpbGxzXG4gICAgZm9yIChjb25zdCBsZWFrIG9mIHBoeXNpY3MubGVha1BvaW50cykge1xuICAgICAgY29uc3QgcmF5Q291bnQgPSA0O1xuICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCByYXlDb3VudDsgaysrKSB7XG4gICAgICAgIGNvbnN0IHNwcmVhZEFuZ2xlID0gKGsgLSAocmF5Q291bnQgLSAxKSAvIDIpICogMC4xNjtcbiAgICAgICAgY29uc3QgY29zID0gTWF0aC5jb3Moc3ByZWFkQW5nbGUpO1xuICAgICAgICBjb25zdCBzaW4gPSBNYXRoLnNpbihzcHJlYWRBbmdsZSk7XG4gICAgICAgIGNvbnN0IGR4ID0gbGVhay5kaXJYICogY29zIC0gbGVhay5kaXJZICogc2luO1xuICAgICAgICBjb25zdCBkeSA9IGxlYWsuZGlyWCAqIHNpbiArIGxlYWsuZGlyWSAqIGNvcztcbiAgICAgICAgY29uc3QgbGVuID0gKDM2ICsgbGVhay5zZXZlcml0eSAqIDQyKSArIE1hdGguc2luKHRpbWUgKiA4ICsgaykgKiA2O1xuICAgICAgICBjb25zdCBleCA9IGxlYWsueCArIGR4ICogbGVuO1xuICAgICAgICBjb25zdCBleSA9IGxlYWsueSArIGR5ICogbGVuO1xuXG4gICAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQobGVhay54LCBsZWFrLnksIGV4LCBleSk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIFJBSU5CT1dfU1BFQ1RSVU1bayAlIFJBSU5CT1dfU1BFQ1RSVU0ubGVuZ3RoXSk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwgOTMsIDExNSwgMCknKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gZ3JhZDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC44NTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGxlYWsueCwgbGVhay55KTtcbiAgICAgICAgY3R4LmxpbmVUbyhleCwgZXkpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIERyYXcgY3Jpc3Agd2FybmluZyBwaWxsIGF0IHRoZSB3b3JzdCBiZW5kIGxlYWsgb3IgVElSIGZhaWx1cmVcbiAgICBpZiAoIXBoeXNpY3MudGlyQWN0aXZlICYmIHNwbGluZS5sZW5ndGggPiAxNikge1xuICAgICAgY29uc3QgcyA9IHNwbGluZVtNYXRoLmZsb29yKHNwbGluZS5sZW5ndGggKiAwLjI4KV07XG4gICAgICB0aGlzLmRyYXdXYXJuaW5nVGFnKGN0eCwgcy54LCBzLnkgKyA0MiwgJ1RJUiBMb3N0OiBSYWlzZSBDb3JlIG4xID4gbjInKTtcbiAgICB9IGVsc2UgaWYgKHBoeXNpY3MubGVha1BvaW50cy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCB3b3JzdCA9IHBoeXNpY3MubGVha1BvaW50cy5yZWR1Y2UoKGEsIGIpID0+IChiLnNldmVyaXR5ID4gYS5zZXZlcml0eSA/IGIgOiBhKSwgcGh5c2ljcy5sZWFrUG9pbnRzWzBdKTtcbiAgICAgIHRoaXMuZHJhd1dhcm5pbmdUYWcoY3R4LCB3b3JzdC54LCB3b3JzdC55IC0gMzQsICdUaWdodCBCZW5kIExvc3MhIFNtb290aCBDdXJ2ZScpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1dhcm5pbmdUYWcoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHg6IG51bWJlciwgeTogbnVtYmVyLCB0ZXh0OiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY29uc3QgdyA9IGN0eC5tZWFzdXJlVGV4dCh0ZXh0KS53aWR0aCArIDE4O1xuICAgIGNvbnN0IGggPSAyNDtcbiAgICBjb25zdCByeCA9IE1hdGgubWF4KDEyLCBNYXRoLm1pbihjdHguY2FudmFzLmNsaWVudFdpZHRoIC0gdyAtIDEyLCB4IC0gdyAvIDIpKTtcbiAgICBjb25zdCByeSA9IE1hdGgubWF4KDc2LCB5IC0gaCAvIDIpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDQyLCAxMCwgMjIsIDAuOSknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmY1ZDczJztcbiAgICBjdHgubGluZVdpZHRoID0gMS40O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KHJ4LCByeSwgdywgaCwgOCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZmQ0ZGMnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KHRleHQsIHJ4ICsgdyAvIDIsIHJ5ICsgaCAvIDIgKyAwLjUpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEZW11eEJlYW1zKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0LCBjb250cm9sUG9pbnRzLCBjaXRpZXMsIHBoeXNpY3MgfSA9IHN0YXRlO1xuICAgIGNvbnN0IGRlbXV4ID0gY29udHJvbFBvaW50c1tjb250cm9sUG9pbnRzLmxlbmd0aCAtIDFdO1xuICAgIGlmICghZGVtdXgpIHJldHVybjtcblxuICAgIGNvbnN0IGR4ID0gZGVtdXgubnggKiB3aWR0aDtcbiAgICBjb25zdCBkeSA9IGRlbXV4Lm55ICogaGVpZ2h0O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuXG4gICAgZm9yIChjb25zdCBjaXR5IG9mIGNpdGllcykge1xuICAgICAgY29uc3QgY3ggPSBjaXR5Lm54ICogd2lkdGg7XG4gICAgICBjb25zdCBjeSA9IGNpdHkubnkgKiBoZWlnaHQ7XG5cbiAgICAgIC8vIEdsYXNzIGJyYW5jaCBjb25kdWl0XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxMTAsIDE3NSwgMjU1LCAwLjI1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gODtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZHgsIGR5KTtcbiAgICAgIGN0eC5saW5lVG8oY3gsIGN5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gRGVtdWx0aXBsZXhlZCB3YXZlbGVuZ3RoIGJlYW1cbiAgICAgIGlmIChwaHlzaWNzLnRpckFjdGl2ZSAmJiBwaHlzaWNzLnNpZ25hbFN0cmVuZ3RoID4gMC4xKSB7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGNpdHkuY2hhbm5lbENvbG9yO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMi42ICsgY2l0eS5saXRBbW91bnQgKiAxLjg7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMjUgKyBwaHlzaWNzLnNpZ25hbFN0cmVuZ3RoICogMC42NTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGR4LCBkeSk7XG4gICAgICAgIGN0eC5saW5lVG8oY3gsIGN5KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERlbXV4IHNwbGl0dGVyIGNyeXN0YWwgZGlhbW9uZFxuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnc291cmNlLW92ZXInO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE0LCAzNCwgNjYsIDAuOTIpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzM4ZThmZic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhkeCwgZHkgLSAxNCk7XG4gICAgY3R4LmxpbmVUbyhkeCArIDE0LCBkeSk7XG4gICAgY3R4LmxpbmVUbyhkeCwgZHkgKyAxNCk7XG4gICAgY3R4LmxpbmVUbyhkeCAtIDE0LCBkeSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyM5YWI4ZDYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoJ0RFTVVYJywgZHgsIGR5ICsgMjgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1JlcGVhdGVyKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0LCByZXBlYXRlciwgdGltZSB9ID0gc3RhdGU7XG4gICAgY29uc3QgeCA9IHJlcGVhdGVyLm54ICogd2lkdGg7XG4gICAgY29uc3QgeSA9IHJlcGVhdGVyLm55ICogaGVpZ2h0O1xuICAgIGNvbnN0IGltZyA9IHRoaXMuYXNzZXRzLnJlcGVhdGVyO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBBY3RpdmUgYW1wbGlmaWNhdGlvbiBhdXJhXG4gICAgaWYgKHJlcGVhdGVyLmFjdGl2ZSkge1xuICAgICAgY29uc3QgcHVsc2VSID0gMzggKyBNYXRoLnNpbih0aW1lICogNSkgKiA1ICsgcmVwZWF0ZXIucHVsc2VHbG93ICogMTg7XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHgsIHksIDgsIHgsIHksIHB1bHNlUik7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg1MiwgMjQ1LCAxNjgsIDAuNDUpJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1MiwgMjQ1LCAxNjgsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgcHVsc2VSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTdWJ0bGUgZGFzaGVkIHJpbmcgc2hvd2luZyB3aGVyZSB0byByb3V0ZSBmb3IgYm9vc3RcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMjA5LCAxMDIsIDAuNDIpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICBjdHguc2V0TGluZURhc2goWzUsIDVdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgMzQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgfVxuXG4gICAgY29uc3QgZHJhd1cgPSA3NDtcbiAgICBjb25zdCBkcmF3SCA9IDM3O1xuICAgIGlmIChpbWcuY29tcGxldGUgJiYgaW1nLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIGN0eC5kcmF3SW1hZ2UoaW1nLCB4IC0gZHJhd1cgLyAyLCB5IC0gZHJhd0ggLyAyLCBkcmF3VywgZHJhd0gpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMxNDMwNTUnO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzOGU4ZmYnO1xuICAgICAgY3R4LmZpbGxSZWN0KHggLSAzMiwgeSAtIDE0LCA2NCwgMjgpO1xuICAgICAgY3R4LnN0cm9rZVJlY3QoeCAtIDMyLCB5IC0gMTQsIDY0LCAyOCk7XG4gICAgfVxuXG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHJlcGVhdGVyLmFjdGl2ZSA/ICcjMzRmNWE4JyA6ICcjZmZkMTY2JztcbiAgICBjdHguZmlsbFRleHQocmVwZWF0ZXIuYWN0aXZlID8gJ1JFUEVBVEVSIEJPT1NUIE9OJyA6ICdPQ0VBTiBSRVBFQVRFUicsIHgsIHkgKyAzMSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1ByaXNtKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0LCBwcmlzbSwgdGltZSwgZHJhZ2dpbmdJZCwgaG92ZXJlZElkIH0gPSBzdGF0ZTtcbiAgICBjb25zdCB0eCA9IHByaXNtLnRhcmdldE54ICogd2lkdGg7XG4gICAgY29uc3QgdHkgPSBwcmlzbS50YXJnZXROeSAqIGhlaWdodDtcbiAgICBjb25zdCBweCA9IHByaXNtLm54ICogd2lkdGg7XG4gICAgY29uc3QgcHkgPSBwcmlzbS5ueSAqIGhlaWdodDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gRHJhdyB0YXJnZXQgTVVYIGZvY2FsIHJpbmcgaWYgcHJpc20gaXMgbm90IGFsaWduZWRcbiAgICBpZiAoIXByaXNtLmFsaWduZWQpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMzIgKyBNYXRoLnNpbih0aW1lICogNS41KSAqIDQ7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZDE2Nic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNV0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh0eCwgdHksIHB1bHNlLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZkMTY2JztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC5maWxsVGV4dCgnRFJPUCBQUklTTSBIRVJFJywgdHgsIHR5ICsgcHVsc2UgKyAxNCk7XG4gICAgfVxuXG4gICAgLy8gSGlnaGxpZ2h0IGhhbG8gYXJvdW5kIHByaXNtXG4gICAgY29uc3QgaXNBY3RpdmUgPSBkcmFnZ2luZ0lkID09PSAncHJpc20nIHx8IGhvdmVyZWRJZCA9PT0gJ3ByaXNtJztcbiAgICBjb25zdCBoYWxvUiA9IGlzQWN0aXZlID8gNDQgOiAzNjtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHB4LCBweSwgNiwgcHgsIHB5LCBoYWxvUik7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoXG4gICAgICAwLFxuICAgICAgcHJpc20uYWxpZ25lZCA/ICdyZ2JhKDU2LCAyMzIsIDI1NSwgMC40NSknIDogJ3JnYmEoMjU1LCAyMDksIDEwMiwgMC40MiknXG4gICAgKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1NiwgMjMyLCAyNTUsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMocHgsIHB5LCBoYWxvUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjb25zdCBzaXplID0gaXNBY3RpdmUgPyA2OCA6IDYyO1xuICAgIGNvbnN0IGltZyA9IHRoaXMuYXNzZXRzLnByaXNtO1xuICAgIGlmIChpbWcuY29tcGxldGUgJiYgaW1nLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIGN0eC5kcmF3SW1hZ2UoaW1nLCBweCAtIHNpemUgLyAyLCBweSAtIHNpemUgLyAyLCBzaXplLCBzaXplKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDU2LCAyMzIsIDI1NSwgMC40KSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHB4LCBweSwgMjQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHByaXNtLmFsaWduZWQgPyAnIzM4ZThmZicgOiAnI2ZmZDE2Nic7XG4gICAgY3R4LmZpbGxUZXh0KHByaXNtLmFsaWduZWQgPyAnV0RNIFBSSVNNIChMT0NLRUQpJyA6ICdEUkFHIEZJTFRFUiBQUklTTScsIHB4LCBweSAtIHNpemUgLyAyIC0gOCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NvbnRyb2xQb2ludHMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJDb250ZXh0U3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB7IHdpZHRoLCBoZWlnaHQsIGNvbnRyb2xQb2ludHMsIGRyYWdnaW5nSWQsIGhvdmVyZWRJZCwgdGltZSB9ID0gc3RhdGU7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgY3Agb2YgY29udHJvbFBvaW50cykge1xuICAgICAgaWYgKCFjcC5kcmFnZ2FibGUpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgeCA9IGNwLm54ICogd2lkdGg7XG4gICAgICBjb25zdCB5ID0gY3AubnkgKiBoZWlnaHQ7XG4gICAgICBjb25zdCBhY3RpdmUgPSBkcmFnZ2luZ0lkID09PSBjcC5pZCB8fCBob3ZlcmVkSWQgPT09IGNwLmlkO1xuICAgICAgY29uc3QgciA9IGFjdGl2ZSA/IDE2IDogMTM7XG5cbiAgICAgIC8vIE91dGVyIHB1bHNlIHJpbmdcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGFjdGl2ZSA/ICcjZmZmZmZmJyA6ICdyZ2JhKDU2LCAyMzIsIDI1NSwgMC43MiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGFjdGl2ZSA/IDIuNSA6IDEuODtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgciArIDQgKyBNYXRoLnNpbih0aW1lICogNCkgKiAyLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIEdsYXNzIGJ1b3kgY2VudGVyXG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHggLSAzLCB5IC0gMywgMiwgeCwgeSwgcik7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAnI2ZmZmZmZicpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41LCAnIzM4ZThmZicpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwYjI1NDUnKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh4LCB5LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBpZiAoY3AubGFiZWwpIHtcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIxNSwgMjM2LCAyNTUsIDAuODUpJztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHguZmlsbFRleHQoY3AubGFiZWwsIHgsIHkgKyByICsgMTYpO1xuICAgICAgfVxuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2l0aWVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0LCBjb250cm9sUG9pbnRzLCBjaXRpZXMsIHRpbWUgfSA9IHN0YXRlO1xuICAgIGNvbnN0IGltZyA9IHRoaXMuYXNzZXRzLmNpdHk7XG5cbiAgICBjb25zdCBjaXR5U2l6ZSA9IE1hdGgubWluKDU0LCBNYXRoLm1heCgzNCwgTWF0aC5yb3VuZChoZWlnaHQgKiAwLjA4MikpKTtcblxuICAgIC8vIFdlc3QgY29hc3QgVFggaHViIChOZXcgWW9yaylcbiAgICBjb25zdCB0eCA9IGNvbnRyb2xQb2ludHNbMF07XG4gICAgaWYgKHR4KSB7XG4gICAgICBjb25zdCB4ID0gdHgubnggKiB3aWR0aDtcbiAgICAgIGNvbnN0IHkgPSB0eC5ueSAqIGhlaWdodDtcbiAgICAgIHRoaXMuZHJhd0NpdHlTcHJpdGUoY3R4LCBpbWcsIHgsIHksIGNpdHlTaXplICsgMiwgMC44NSwgJyMzOGU4ZmYnLCAnTkVXIFlPUksgVFgnLCAnTGFzZXIgSHViJywgdGltZSwgMCk7XG4gICAgfVxuXG4gICAgLy8gRWFzdCBjb2FzdCBSWCBkZXN0aW5hdGlvbiBjaXRpZXNcbiAgICBmb3IgKGNvbnN0IGNpdHkgb2YgY2l0aWVzKSB7XG4gICAgICBjb25zdCB4ID0gY2l0eS5ueCAqIHdpZHRoO1xuICAgICAgY29uc3QgeSA9IGNpdHkubnkgKiBoZWlnaHQ7XG4gICAgICBjb25zdCBzdWIgPSBjaXR5LnJlY2VpdmVkVGJwcyA+IDAgPyBgJHtjaXR5LnJlY2VpdmVkVGJwcy50b0ZpeGVkKDEpfSBUYnBzYCA6ICdBd2FpdGluZyBQdWxzZSc7XG4gICAgICB0aGlzLmRyYXdDaXR5U3ByaXRlKFxuICAgICAgICBjdHgsXG4gICAgICAgIGltZyxcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgY2l0eVNpemUsXG4gICAgICAgIGNpdHkubGl0QW1vdW50LFxuICAgICAgICBjaXR5LmNoYW5uZWxDb2xvcixcbiAgICAgICAgY2l0eS5uYW1lLnRvVXBwZXJDYXNlKCksXG4gICAgICAgIHN1YixcbiAgICAgICAgdGltZSxcbiAgICAgICAgY2l0eS5wdWxzZUZsYXNoXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NpdHlTcHJpdGUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgaW1nOiBIVE1MSW1hZ2VFbGVtZW50LFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgc2l6ZTogbnVtYmVyLFxuICAgIGxpdEFtb3VudDogbnVtYmVyLFxuICAgIGFjY2VudENvbG9yOiBzdHJpbmcsXG4gICAgdGl0bGU6IHN0cmluZyxcbiAgICBzdWJ0aXRsZTogc3RyaW5nLFxuICAgIHRpbWU6IG51bWJlcixcbiAgICBwdWxzZUZsYXNoOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBDZWxlYnJhdG9yeSBjaXR5IGxpZ2h0LXVwIGhhbG9cbiAgICBpZiAobGl0QW1vdW50ID4gMC4wNSB8fCBwdWxzZUZsYXNoID4gMC4wNSkge1xuICAgICAgY29uc3QgciA9IHNpemUgKiAoMC44NSArIGxpdEFtb3VudCAqIDAuNCArIHB1bHNlRmxhc2ggKiAwLjcpO1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh4LCB5LCA0LCB4LCB5LCByKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIGFjY2VudENvbG9yKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNDUsICdyZ2JhKDU2LCAyMzIsIDI1NSwgMC4yNSknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDU2LCAyMzIsIDI1NSwgMCknKTtcbiAgICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1pbigxLCAwLjM1ICsgbGl0QW1vdW50ICogMC42NSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnc291cmNlLW92ZXInO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgICB9XG5cbiAgICBpZiAocHVsc2VGbGFzaCA+IDAuMDIpIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGFjY2VudENvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHB1bHNlRmxhc2g7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHgsIHksIHNpemUgKiAwLjU1ICsgKDEgLSBwdWxzZUZsYXNoKSAqIDQ0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuICAgIH1cblxuICAgIGlmIChpbWcuY29tcGxldGUgJiYgaW1nLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIGN0eC5kcmF3SW1hZ2UoaW1nLCB4IC0gc2l6ZSAvIDIsIHkgLSBzaXplIC8gMiwgc2l6ZSwgc2l6ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzEyMjY0NSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHgsIHksIHNpemUgKiAwLjQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gQ2VudGVyIGJlYWNvbiBkb3RcbiAgICBjdHguZmlsbFN0eWxlID0gbGl0QW1vdW50ID4gMC4yID8gJyNmZmZmZmYnIDogYWNjZW50Q29sb3I7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoeCwgeSwgNCArIE1hdGguc2luKHRpbWUgKiA0KSAqIDEsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gTGFiZWwgcGxhdGUgZm9yIGhpZ2ggbGVnaWJpbGl0eVxuICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMCwwLDAsMC45KSc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSA0O1xuICAgIGN0eC5maWxsVGV4dCh0aXRsZSwgeCwgeSArIHNpemUgLyAyICsgMTMpO1xuXG4gICAgY3R4LmZvbnQgPSAnNDAwIDExcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gbGl0QW1vdW50ID4gMC4yID8gJyMzNGY1YTgnIDogJyM5YWI4ZDYnO1xuICAgIGN0eC5maWxsVGV4dChzdWJ0aXRsZSwgeCwgeSArIHNpemUgLyAyICsgMjYpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEYXRhUHVsc2VzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyBwaHlzaWNzLCBwdWxzZXMgfSA9IHN0YXRlO1xuICAgIGNvbnN0IHNwbGluZSA9IHBoeXNpY3Muc3BsaW5lO1xuICAgIGlmIChzcGxpbmUubGVuZ3RoIDwgMiB8fCBwdWxzZXMubGVuZ3RoID09PSAwKSByZXR1cm47XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG5cbiAgICBmb3IgKGNvbnN0IHAgb2YgcHVsc2VzKSB7XG4gICAgICBjb25zdCBpZHhGbG9hdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKHNwbGluZS5sZW5ndGggLSAxLCBwLnQgKiAoc3BsaW5lLmxlbmd0aCAtIDEpKSk7XG4gICAgICBjb25zdCBpZHggPSBNYXRoLmZsb29yKGlkeEZsb2F0KTtcbiAgICAgIGNvbnN0IG5leHRJZHggPSBNYXRoLm1pbihzcGxpbmUubGVuZ3RoIC0gMSwgaWR4ICsgMSk7XG4gICAgICBjb25zdCBmcmFjID0gaWR4RmxvYXQgLSBpZHg7XG4gICAgICBjb25zdCBzMCA9IHNwbGluZVtpZHhdO1xuICAgICAgY29uc3QgczEgPSBzcGxpbmVbbmV4dElkeF07XG4gICAgICBjb25zdCB4ID0gczAueCArIChzMS54IC0gczAueCkgKiBmcmFjO1xuICAgICAgY29uc3QgeSA9IHMwLnkgKyAoczEueSAtIHMwLnkpICogZnJhYztcblxuICAgICAgLy8gVHJhaWxpbmcgc3BlY3RyYWwgc3RyZWFrXG4gICAgICBjb25zdCB0cmFpbFN0ZXBzID0gODtcbiAgICAgIGZvciAobGV0IGsgPSAwOyBrIDwgdHJhaWxTdGVwczsgaysrKSB7XG4gICAgICAgIGNvbnN0IHRpID0gTWF0aC5tYXgoMCwgaWR4IC0gayk7XG4gICAgICAgIGNvbnN0IHRzID0gc3BsaW5lW3RpXTtcbiAgICAgICAgY29uc3QgYWxwaGEgPSAoMSAtIGsgLyB0cmFpbFN0ZXBzKSAqIDAuNzUgKiBwLnN0cmVuZ3RoO1xuICAgICAgICBjb25zdCBjb2xvciA9IHAuY29sb3JzW2sgJSBwLmNvbG9ycy5sZW5ndGhdO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gY29sb3I7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmModHMueCwgdHMueSwgNyArICgxIC0gayAvIHRyYWlsU3RlcHMpICogOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBCcmlnaHQgY29yZSBwaG90b24gcGFja2V0XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHgsIHksIDIsIHgsIHksIDIyKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjZmZmZmZmJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjQ1LCBwLmNvbG9yc1swXSB8fCAnIzM4ZThmZicpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNTYsIDIzMiwgMjU1LCAwKScpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gTWF0aC5tYXgoMC4yNSwgcC5zdHJlbmd0aCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgMjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhcnRpY2xlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFJlbmRlckNvbnRleHRTdGF0ZSk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcblxuICAgIGZvciAoY29uc3QgcHQgb2Ygc3RhdGUubGVha1BhcnRpY2xlcykge1xuICAgICAgY29uc3QgYSA9IE1hdGgubWF4KDAsIHB0LmxpZmUgLyBwdC5tYXhMaWZlKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwdC5jb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGEgKiAwLjg1O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwdC54LCBwdC55LCBwdC5zaXplLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgZncgb2Ygc3RhdGUuZmlyZXdvcmtzKSB7XG4gICAgICBjb25zdCBhID0gTWF0aC5tYXgoMCwgZncubGlmZSAvIGZ3Lm1heExpZmUpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGZ3LmNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoZncueCwgZncueSwgMy4yICogYSArIDEsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NhbGxvdXRzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9ICc3MDAgMTVweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBmb3IgKGNvbnN0IGMgb2Ygc3RhdGUuY2FsbG91dHMpIHtcbiAgICAgIGNvbnN0IGEgPSBNYXRoLm1pbigxLCBjLmxpZmUgLyAoYy5tYXhMaWZlICogMC40KSk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGMuY29sb3I7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgwLCAwLCAwLCAwLjkpJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gNTtcbiAgICAgIGN0eC5maWxsVGV4dChjLnRleHQsIGMueCwgYy55KTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBDb21wYWN0IExpdmUgVElSIEFuZ2xlIE1pY3Jvc2NvcGUgSW5zZXQ6XG4gICAqIFZpc3VhbGl6ZXMgdGhlIGNvcmUtY2xhZGRpbmcgZ2xhc3MgYm91bmRhcnksIHRoZSBkYXNoZWQgTm9ybWFsIGxpbmUsXG4gICAqIHRoZSBDcml0aWNhbCBBbmdsZSBcdTAzQjhjIHpvbmUsIGFuZCB0aGUgbGl2ZSBib3VuY2luZy9sZWFraW5nIGxhc2VyIHJheS5cbiAgICovXG4gIHByaXZhdGUgZHJhd1Rpck1pY3Jvc2NvcGUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdzogbnVtYmVyLFxuICAgIF9oOiBudW1iZXIsXG4gICAgcGh5c2ljczogUGh5c2ljc1NuYXBzaG90LFxuICAgIHRpbWU6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBib3hXID0gMjAwO1xuICAgIGNvbnN0IGJveEggPSAxMDQ7XG4gICAgY29uc3QgeCA9IHcgLSBib3hXIC0gMTY7XG4gICAgY29uc3QgeSA9IDY2O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBEYXJrLWdsYXNzIGNhcmQgZnJhbWVcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNywgMTYsIDMyLCAwLjg2KSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gcGh5c2ljcy50aXJBY3RpdmUgPyAncmdiYSg1NiwgMjMyLCAyNTUsIDAuNDUpJyA6ICdyZ2JhKDI1NSwgOTMsIDExNSwgMC42NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QoeCwgeSwgYm94VywgYm94SCwgMTIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gSGVhZGVyXG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyM5YWI4ZDYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LmZpbGxUZXh0KCdHTEFTUyBXQUxMIE1JQ1JPU0NPUEUnLCB4ICsgMTAsIHkgKyAxNik7XG5cbiAgICAvLyBDbGFkZGluZyAodG9wIGhhbGYpIHZzIENvcmUgKGJvdHRvbSBoYWxmKVxuICAgIGNvbnN0IHdhbGxZID0geSArIDU2O1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMzAsIDE3NSwgMjU1LCAwLjE0KSc7XG4gICAgY3R4LmZpbGxSZWN0KHggKyA4LCB5ICsgMjQsIGJveFcgLSAxNiwgd2FsbFkgLSAoeSArIDI0KSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDU2LCAyMzIsIDI1NSwgMC4xMiknO1xuICAgIGN0eC5maWxsUmVjdCh4ICsgOCwgd2FsbFksIGJveFcgLSAxNiwgeSArIGJveEggLSA4IC0gd2FsbFkpO1xuXG4gICAgLy8gQm91bmRhcnkgbGluZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE4MCwgMjM1LCAyNTUsIDAuNjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS40O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyA4LCB3YWxsWSk7XG4gICAgY3R4LmxpbmVUbyh4ICsgYm94VyAtIDgsIHdhbGxZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBMYWJlbHMgZm9yIG4yIC8gbjFcbiAgICBjdHguZm9udCA9ICc0MDAgMTBweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2E3OGJmYSc7XG4gICAgY3R4LmZpbGxUZXh0KGBDbGFkIG4yPSR7cGh5c2ljcy5uQ2xhZGRpbmcudG9GaXhlZCgyKX1gLCB4ICsgMTIsIHkgKyAzNik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMzhlOGZmJztcbiAgICBjdHguZmlsbFRleHQoYENvcmUgbjE9JHtwaHlzaWNzLm5Db3JlLnRvRml4ZWQoMil9YCwgeCArIDEyLCB5ICsgYm94SCAtIDEzKTtcblxuICAgIC8vIE5vcm1hbCBkYXNoZWQgbGluZSBhdCBjZW50ZXJcbiAgICBjb25zdCBoaXRYID0geCArIGJveFcgKiAwLjU2O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMzUpJztcbiAgICBjdHguc2V0TGluZURhc2goWzMsIDNdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhoaXRYLCB5ICsgMjYpO1xuICAgIGN0eC5saW5lVG8oaGl0WCwgeSArIGJveEggLSAxMCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBJbmNvbWluZyBsYXNlciByYXkgZnJvbSBib3R0b20tbGVmdCB0byAoaGl0WCwgd2FsbFkpXG4gICAgY29uc3QgaW5jUmFkID0gKHBoeXNpY3MuaW5jaWRlbmNlQW5nbGVEZWcgKiBNYXRoLlBJKSAvIDE4MDtcbiAgICBjb25zdCByYXlMZW4gPSA0NjtcbiAgICBjb25zdCBzdGFydFggPSBoaXRYIC0gTWF0aC5zaW4oaW5jUmFkKSAqIHJheUxlbjtcbiAgICBjb25zdCBzdGFydFkgPSB3YWxsWSArIE1hdGguY29zKGluY1JhZCkgKiByYXlMZW47XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzM4ZThmZic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhzdGFydFgsIHN0YXJ0WSk7XG4gICAgY3R4LmxpbmVUbyhoaXRYLCB3YWxsWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gUmVmbGVjdGVkIChUSVIpIG9yIFJlZnJhY3RlZCAoTGVhaykgcmF5XG4gICAgaWYgKHBoeXNpY3MudGlyQWN0aXZlKSB7XG4gICAgICBjb25zdCBlbmRYID0gaGl0WCArIE1hdGguc2luKGluY1JhZCkgKiByYXlMZW47XG4gICAgICBjb25zdCBlbmRZID0gd2FsbFkgKyBNYXRoLmNvcyhpbmNSYWQpICogcmF5TGVuO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzNGY1YTgnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oaGl0WCwgd2FsbFkpO1xuICAgICAgY3R4LmxpbmVUbyhlbmRYLCBlbmRZKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gU3BhcmtsZSBhdCBib3VuY2UgcG9pbnRcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGhpdFgsIHdhbGxZLCAyLjUgKyBNYXRoLnNpbih0aW1lICogNykgKiAwLjgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIEVzY2FwaW5nIHJlZnJhY3RlZCByYXkgaW50byBjbGFkZGluZyFcbiAgICAgIGNvbnN0IGxlYWtYID0gaGl0WCArIE1hdGguc2luKGluY1JhZCAqIDAuNjUpICogMzg7XG4gICAgICBjb25zdCBsZWFrWSA9IHdhbGxZIC0gTWF0aC5jb3MoaW5jUmFkICogMC42NSkgKiAzMjtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmY1ZDczJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGhpdFgsIHdhbGxZKTtcbiAgICAgIGN0eC5saW5lVG8obGVha1gsIGxlYWtZKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgT3B0aWNzQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IENPTkNFUFRTLCBDT05DRVBUX09SREVSLCBNSVNTSU9OUywgUkFJTkJPV19TUEVDVFJVTSB9IGZyb20gJy4vY29uY2VwdHMnO1xuaW1wb3J0IHsgZXZhbHVhdGVPcHRpY3NQaHlzaWNzIH0gZnJvbSAnLi9waHlzaWNzJztcbmltcG9ydCB7IGxvYWRSZW5kZXJBc3NldHMsIE9wdGljc1JlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXJlcic7XG5pbXBvcnQge1xuICBDaXR5RmlyZXdvcmssXG4gIENpdHlOb2RlLFxuICBDb25jZXB0SWQsXG4gIERhdGFQdWxzZSxcbiAgRmliZXJDb250cm9sUG9pbnQsXG4gIEZsb2F0aW5nQ2FsbG91dCxcbiAgR2FtZUhhbmRsZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIExlYWtQYXJ0aWNsZSxcbiAgUGh5c2ljc1NuYXBzaG90LFxuICBQcmlzbVN0YXRlLFxuICBSZXBlYXRlclN0YXRlLFxufSBmcm9tICcuL3R5cGVzJztcblxuY2xhc3MgUHJpc21QdWxzZUdhbWUge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgcmVuZGVyZXI6IE9wdGljc1JlbmRlcmVyO1xuICBwcml2YXRlIGF1ZGlvOiBPcHRpY3NBdWRpbztcblxuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdFRzID0gMDtcblxuICBwcml2YXRlIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgPSAndGl0bGUnO1xuICBwcml2YXRlIG1pc3Npb25JbmRleCA9IDA7XG4gIHByaXZhdGUgbkNvcmUgPSAxLjU0O1xuICBwcml2YXRlIG5DbGFkZGluZyA9IDEuNDQ7XG4gIHByaXZhdGUgY2hhbm5lbHMgPSA4O1xuXG4gIHByaXZhdGUgY29udHJvbFBvaW50czogRmliZXJDb250cm9sUG9pbnRbXSA9IFtdO1xuICBwcml2YXRlIHByaXNtOiBQcmlzbVN0YXRlID0ge1xuICAgIG54OiAwLjI1LFxuICAgIG55OiAwLjQ4LFxuICAgIHRhcmdldE54OiAwLjI1LFxuICAgIHRhcmdldE55OiAwLjQ4LFxuICAgIGFsaWduZWQ6IHRydWUsXG4gICAgY291cGxpbmdFZmZpY2llbmN5OiAxLFxuICB9O1xuICBwcml2YXRlIHJlcGVhdGVyOiBSZXBlYXRlclN0YXRlID0ge1xuICAgIG54OiAwLjUyLFxuICAgIG55OiAwLjQ4LFxuICAgIGFjdGl2ZTogdHJ1ZSxcbiAgICBib29zdEFtb3VudDogMSxcbiAgICBwdWxzZUdsb3c6IDAsXG4gIH07XG4gIHByaXZhdGUgY2l0aWVzOiBDaXR5Tm9kZVtdID0gW107XG5cbiAgcHJpdmF0ZSBwaHlzaWNzITogUGh5c2ljc1NuYXBzaG90O1xuICBwcml2YXRlIHB1bHNlczogRGF0YVB1bHNlW10gPSBbXTtcbiAgcHJpdmF0ZSBuZXh0UHVsc2VJZCA9IDE7XG4gIHByaXZhdGUgbGVha1BhcnRpY2xlczogTGVha1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBmaXJld29ya3M6IENpdHlGaXJld29ya1tdID0gW107XG4gIHByaXZhdGUgY2FsbG91dHM6IEZsb2F0aW5nQ2FsbG91dFtdID0gW107XG5cbiAgcHJpdmF0ZSBkcmFnZ2luZ0lkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBob3ZlcmVkSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGJ1cnN0c0RlbGl2ZXJlZCA9IDA7XG4gIHByaXZhdGUgbWlzc2lvbkNvbXBsZXRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHR1dG9yaWFsQWN0aXZlID0gdHJ1ZTtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAwOyAvLyAwOiBUSVIsIDE6IEJlbmQsIDI6IFByaXNtLCAzOiBCdXJzdCwgNDogRG9uZVxuICBwcml2YXRlIHNlZW5Db25jZXB0cyA9IG5ldyBTZXQ8Q29uY2VwdElkPigpO1xuICBwcml2YXRlIGxlYWtTb3VuZENvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBkZW1vUHVsc2VUaW1lciA9IDA7XG5cbiAgLy8gQ2FjaGVkIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9wSHVkITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYm90dG9tRG9jayE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsQmFubmVyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0U3RlcFRhZyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dFRleHQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtaXNzaW9uU2VsZWN0ITogSFRNTFNlbGVjdEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkVGhyb3VnaHB1dCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNpZ25hbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZENpdGllcyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNsaWRlck5Db3JlITogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZXJOQ2xhZCE6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsTkNvcmUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxOQ2xhZCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbENyaXRpY2FsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsVGlyU3RhdHVzITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsQ2hhbm5lbHMhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjaEJ1dHRvbnMhOiBOb2RlTGlzdE9mPEhUTUxCdXR0b25FbGVtZW50PjtcbiAgcHJpdmF0ZSBidG5NdXRlITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdE1vZGFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ3VpZGVUYWJzITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxCYWRnZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsVGl0bGUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbExlYWQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEhvdyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsRm9ybXVsYSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsUmVhbHdvcmxkITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWlzc2lvblRvYXN0ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RUaXRsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvYXN0RGVzYyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bk5leHRNaXNzaW9uITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5jYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICBjb25zdCBjdHggPSB0aGlzLmNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBhY3F1aXJlIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IE9wdGljc1JlbmRlcmVyKGxvYWRSZW5kZXJBc3NldHMoKSk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBPcHRpY3NBdWRpbygpO1xuXG4gICAgdGhpcy5iaW5kRG9tKCk7XG4gICAgdGhpcy5pbml0Q2l0aWVzKCk7XG4gICAgdGhpcy5sb2FkTWlzc2lvbigwLCBmYWxzZSk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG5cbiAgICAvLyBMb2FkIGF1ZGlvIGFzeW5jaHJvbm91c2x5XG4gICAgdm9pZCB0aGlzLmF1ZGlvLmluaXQoKTtcblxuICAgIC8vIFN0YXJ0IGxpdmUgYW5pbWF0ZWQgbG9vcCAoYWxzbyBhbmltYXRlcyBiZWhpbmQgdGl0bGUgc2NyZWVuKVxuICAgIHRoaXMubGFzdFRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5sb29wKHRoaXMubGFzdFRzKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZERvbSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMudG9wSHVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcC1odWQnKSE7XG4gICAgdGhpcy5ib3R0b21Eb2NrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvdHRvbS1kb2NrJykhO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFubmVyJykhO1xuICAgIHRoaXMudHV0U3RlcFRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtc3RlcC10YWcnKSE7XG4gICAgdGhpcy50dXRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC10ZXh0JykhO1xuICAgIHRoaXMubWlzc2lvblNlbGVjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaXNzaW9uLXNlbGVjdCcpIGFzIEhUTUxTZWxlY3RFbGVtZW50O1xuICAgIHRoaXMuaHVkVGhyb3VnaHB1dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGhyb3VnaHB1dCcpITtcbiAgICB0aGlzLmh1ZFNpZ25hbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2lnbmFsJykhO1xuICAgIHRoaXMuaHVkQ2l0aWVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jaXRpZXMnKSE7XG4gICAgdGhpcy5zbGlkZXJOQ29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItbmNvcmUnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuc2xpZGVyTkNsYWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLW5jbGFkJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnZhbE5Db3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1uY29yZScpITtcbiAgICB0aGlzLnZhbE5DbGFkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1uY2xhZCcpITtcbiAgICB0aGlzLnZhbENyaXRpY2FsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1jcml0aWNhbCcpITtcbiAgICB0aGlzLnZhbFRpclN0YXR1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtdGlyLXN0YXR1cycpITtcbiAgICB0aGlzLnZhbENoYW5uZWxzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1jaGFubmVscycpITtcbiAgICB0aGlzLmNoQnV0dG9ucyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJy5jaC1idG4nKTtcbiAgICB0aGlzLmJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LW1vZGFsJykhO1xuICAgIHRoaXMuZ3VpZGVUYWJzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLXRhYnMnKSE7XG4gICAgdGhpcy5tb2RhbEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJhZGdlJykhO1xuICAgIHRoaXMubW9kYWxUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC10aXRsZScpITtcbiAgICB0aGlzLm1vZGFsTGVhZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1sZWFkJykhO1xuICAgIHRoaXMubW9kYWxIb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtaG93JykhO1xuICAgIHRoaXMubW9kYWxGb3JtdWxhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWZvcm11bGEnKSE7XG4gICAgdGhpcy5tb2RhbFJlYWx3b3JsZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1yZWFsd29ybGQnKSE7XG4gICAgdGhpcy5taXNzaW9uVG9hc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlzc2lvbi10b2FzdCcpITtcbiAgICB0aGlzLnRvYXN0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QtdGl0bGUnKSE7XG4gICAgdGhpcy50b2FzdERlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QtZGVzYycpITtcbiAgICB0aGlzLmJ0bk5leHRNaXNzaW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LW1pc3Npb24nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdENpdGllcygpOiB2b2lkIHtcbiAgICB0aGlzLmNpdGllcyA9IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsb25kb24nLFxuICAgICAgICBuYW1lOiAnTG9uZG9uJyxcbiAgICAgICAgcmVnaW9uOiAnVUsnLFxuICAgICAgICBueDogMC44OSxcbiAgICAgICAgbnk6IDAuMzMsXG4gICAgICAgIGxpdEFtb3VudDogMCxcbiAgICAgICAgcmVjZWl2ZWRUYnBzOiAwLFxuICAgICAgICBwdWxzZUZsYXNoOiAwLFxuICAgICAgICBjaGFubmVsQ29sb3I6ICcjMzhlOGZmJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbGlzYm9uJyxcbiAgICAgICAgbmFtZTogJ0xpc2JvbicsXG4gICAgICAgIHJlZ2lvbjogJ1BvcnR1Z2FsJyxcbiAgICAgICAgbng6IDAuOTAsXG4gICAgICAgIG55OiAwLjUxLFxuICAgICAgICBsaXRBbW91bnQ6IDAsXG4gICAgICAgIHJlY2VpdmVkVGJwczogMCxcbiAgICAgICAgcHVsc2VGbGFzaDogMCxcbiAgICAgICAgY2hhbm5lbENvbG9yOiAnIzM0ZjVhOCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Nhc2FibGFuY2EnLFxuICAgICAgICBuYW1lOiAnQ2FzYWJsYW5jYScsXG4gICAgICAgIHJlZ2lvbjogJ01vcm9jY28nLFxuICAgICAgICBueDogMC44OCxcbiAgICAgICAgbnk6IDAuNjgsXG4gICAgICAgIGxpdEFtb3VudDogMCxcbiAgICAgICAgcmVjZWl2ZWRUYnBzOiAwLFxuICAgICAgICBwdWxzZUZsYXNoOiAwLFxuICAgICAgICBjaGFubmVsQ29sb3I6ICcjZmY5ZjFjJyxcbiAgICAgIH0sXG4gICAgXTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5yZXNpemUoKSk7XG5cbiAgICAvLyBUaXRsZSBzY3JlZW4gYnV0dG9uc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtbWlzc2lvbicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnRQbGF5aW5nKDAsIHRydWUpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtc2FuZGJveCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnRQbGF5aW5nKDQsIGZhbHNlKTtcbiAgICB9KTtcblxuICAgIC8vIE1pc3Npb24gc3dpdGNoZXJcbiAgICB0aGlzLm1pc3Npb25TZWxlY3QuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIGNvbnN0IGlkeCA9IHBhcnNlSW50KHRoaXMubWlzc2lvblNlbGVjdC52YWx1ZSwgMTApO1xuICAgICAgdGhpcy5sb2FkTWlzc2lvbihpZHgsIHRydWUpO1xuICAgIH0pO1xuXG4gICAgLy8gUmVmcmFjdGl2ZSBpbmRleCBzbGlkZXJzXG4gICAgdGhpcy5zbGlkZXJOQ29yZS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHByZXZUaXIgPSB0aGlzLnBoeXNpY3MudGlyQWN0aXZlO1xuICAgICAgdGhpcy5uQ29yZSA9IHBhcnNlRmxvYXQodGhpcy5zbGlkZXJOQ29yZS52YWx1ZSk7XG4gICAgICB0aGlzLnJlY29tcHV0ZVBoeXNpY3MoKTtcbiAgICAgIGlmICghcHJldlRpciAmJiB0aGlzLnBoeXNpY3MudGlyQWN0aXZlKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUJvdW5jZSgpO1xuICAgICAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ2NyaXRpY2FsX2FuZ2xlJyk7XG4gICAgICB9IGVsc2UgaWYgKHByZXZUaXIgJiYgIXRoaXMucGh5c2ljcy50aXJBY3RpdmUpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5TGVha1dhcm4oKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zbGlkZXJOQ2xhZC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHByZXZUaXIgPSB0aGlzLnBoeXNpY3MudGlyQWN0aXZlO1xuICAgICAgdGhpcy5uQ2xhZGRpbmcgPSBwYXJzZUZsb2F0KHRoaXMuc2xpZGVyTkNsYWQudmFsdWUpO1xuICAgICAgdGhpcy5yZWNvbXB1dGVQaHlzaWNzKCk7XG4gICAgICBpZiAoIXByZXZUaXIgJiYgdGhpcy5waHlzaWNzLnRpckFjdGl2ZSkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCb3VuY2UoKTtcbiAgICAgICAgdGhpcy5tYXliZVNob3dDb25jZXB0KCdjcml0aWNhbF9hbmdsZScpO1xuICAgICAgfSBlbHNlIGlmIChwcmV2VGlyICYmICF0aGlzLnBoeXNpY3MudGlyQWN0aXZlKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUxlYWtXYXJuKCk7XG4gICAgICB9XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB9KTtcblxuICAgIC8vIFdETSBjaGFubmVsIHRvZ2dsZXNcbiAgICB0aGlzLmNoQnV0dG9ucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5UHJpc21UdW5lKCk7XG4gICAgICAgIHRoaXMuY2hhbm5lbHMgPSBwYXJzZUludChidG4uZGF0YXNldC5jaCB8fCAnOCcsIDEwKTtcbiAgICAgICAgdGhpcy5yZWNvbXB1dGVQaHlzaWNzKCk7XG4gICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgICBpZiAodGhpcy5jaGFubmVscyA+PSAxNikge1xuICAgICAgICAgIHRoaXMubWF5YmVTaG93Q29uY2VwdCgnd2RtJyk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gU2VuZCBEYXRhIEJ1cnN0IENUQVxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2VuZC1idXJzdCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2VuZERhdGFCdXJzdCgpO1xuICAgIH0pO1xuXG4gICAgLy8gVG9wIEhVRCB1dGlsaXRpZXNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3BlbkNvbmNlcHRNb2RhbCgndGlyJywgdHJ1ZSk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmxvYWRNaXNzaW9uKHRoaXMubWlzc2lvbkluZGV4LCBmYWxzZSk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NvdW5kOiBPZmYnIDogJ1NvdW5kOiBPbic7XG4gICAgfSk7XG5cbiAgICAvLyBUdXRvcmlhbCBza2lwXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtc2tpcCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgLy8gTW9kYWwgZGlzbWlzc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbW9kYWwtY2xvc2UnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICAvLyBOZXh0IG1pc3Npb24gYnV0dG9uXG4gICAgdGhpcy5idG5OZXh0TWlzc2lvbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICBjb25zdCBuZXh0ID0gKHRoaXMubWlzc2lvbkluZGV4ICsgMSkgJSBNSVNTSU9OUy5sZW5ndGg7XG4gICAgICB0aGlzLmxvYWRNaXNzaW9uKG5leHQsIHRydWUpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0UGxheWluZygwLCB0cnVlKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoIXRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ0VzY2FwZScgfHwgZS5jb2RlID09PSAnRW50ZXInIHx8IGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zZW5kRGF0YUJ1cnN0KCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdtJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTb3VuZDogT2ZmJyA6ICdTb3VuZDogT24nO1xuICAgICAgfSBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnZycpIHtcbiAgICAgICAgdGhpcy5vcGVuQ29uY2VwdE1vZGFsKCd0aXInLCB0cnVlKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFBvaW50ZXIgLyB0b3VjaCBkcmFnZ2luZyBvbiBjYW52YXNcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB0aGlzLm9uUG9pbnRlckRvd24oZSkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB0aGlzLm9uUG9pbnRlck1vdmUoZSkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoKSA9PiB0aGlzLm9uUG9pbnRlclVwKCkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgKCkgPT4gdGhpcy5vblBvaW50ZXJVcCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRQbGF5aW5nKG1pc3Npb25JZHg6IG51bWJlciwgZW5hYmxlVHV0b3JpYWw6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZW5hYmxlVHV0b3JpYWwgJiYgbWlzc2lvbklkeCA9PT0gMDtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnRvcEh1ZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJvdHRvbURvY2suY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5sb2FkTWlzc2lvbihtaXNzaW9uSWR4LCB0cnVlKTtcbiAgfVxuXG4gIGxvYWRNaXNzaW9uKGluZGV4OiBudW1iZXIsIHRyaWdnZXJDb25jZXB0UG9wdXA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBzYWZlSWR4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTUlTU0lPTlMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICB0aGlzLm1pc3Npb25JbmRleCA9IHNhZmVJZHg7XG4gICAgY29uc3QgY2ZnID0gTUlTU0lPTlNbc2FmZUlkeF07XG5cbiAgICB0aGlzLm5Db3JlID0gY2ZnLmluaXRpYWxOQ29yZTtcbiAgICB0aGlzLm5DbGFkZGluZyA9IGNmZy5pbml0aWFsTkNsYWRkaW5nO1xuICAgIHRoaXMuY2hhbm5lbHMgPSBjZmcuaW5pdGlhbENoYW5uZWxzO1xuICAgIHRoaXMuY29udHJvbFBvaW50cyA9IGNmZy5jb250cm9sUG9pbnRzLm1hcCgoY3ApID0+ICh7IC4uLmNwIH0pKTtcbiAgICB0aGlzLnByaXNtID0ge1xuICAgICAgbng6IGNmZy5wcmlzbVN0YXJ0LngsXG4gICAgICBueTogY2ZnLnByaXNtU3RhcnQueSxcbiAgICAgIHRhcmdldE54OiBjZmcucHJpc21UYXJnZXQueCxcbiAgICAgIHRhcmdldE55OiBjZmcucHJpc21UYXJnZXQueSxcbiAgICAgIGFsaWduZWQ6IGZhbHNlLFxuICAgICAgY291cGxpbmdFZmZpY2llbmN5OiAxLFxuICAgIH07XG4gICAgdGhpcy5yZXBlYXRlciA9IHtcbiAgICAgIG54OiBjZmcucmVwZWF0ZXJQb3MueCxcbiAgICAgIG55OiBjZmcucmVwZWF0ZXJQb3MueSxcbiAgICAgIGFjdGl2ZTogZmFsc2UsXG4gICAgICBib29zdEFtb3VudDogMCxcbiAgICAgIHB1bHNlR2xvdzogMCxcbiAgICB9O1xuXG4gICAgdGhpcy5wdWxzZXMgPSBbXTtcbiAgICB0aGlzLm1pc3Npb25Db21wbGV0ZWQgPSBmYWxzZTtcbiAgICB0aGlzLm1pc3Npb25Ub2FzdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1pc3Npb25TZWxlY3QudmFsdWUgPSBTdHJpbmcoc2FmZUlkeCk7XG5cbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jaXRpZXMpIHtcbiAgICAgIGMubGl0QW1vdW50ID0gMDtcbiAgICAgIGMucmVjZWl2ZWRUYnBzID0gMDtcbiAgICAgIGMucHVsc2VGbGFzaCA9IDA7XG4gICAgfVxuXG4gICAgLy8gT24gdGl0bGUgc2NyZWVuLCBzdGFydCB3aXRoIGEgcHJldHR5IGxvY2tlZCBUSVIgZGVtbyBmaWJlclxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5uQ29yZSA9IDEuNTY7XG4gICAgICB0aGlzLm5DbGFkZGluZyA9IDEuNDM7XG4gICAgICB0aGlzLmNoYW5uZWxzID0gNjQ7XG4gICAgfVxuXG4gICAgdGhpcy5yZWNvbXB1dGVQaHlzaWNzKCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0cmlnZ2VyQ29uY2VwdFBvcHVwKSB7XG4gICAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoY2ZnLmludHJvQ29uY2VwdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBtYXliZVNob3dDb25jZXB0KGlkOiBDb25jZXB0SWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zZWVuQ29uY2VwdHMuaGFzKGlkKSkgcmV0dXJuO1xuICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZChpZCk7XG4gICAgdGhpcy5vcGVuQ29uY2VwdE1vZGFsKGlkLCBmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Db25jZXB0TW9kYWwoaWQ6IENvbmNlcHRJZCwgc2hvd0FsbFRhYnM6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBlbnRyeSA9IENPTkNFUFRTW2lkXTtcbiAgICB0aGlzLm1vZGFsQmFkZ2UudGV4dENvbnRlbnQgPSBzaG93QWxsVGFicyA/ICdPcHRpY3MgRmllbGQgR3VpZGUnIDogJ05ldyBDb25jZXB0IFVubG9ja2VkJztcbiAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSBlbnRyeS50aXRsZTtcbiAgICB0aGlzLm1vZGFsTGVhZC50ZXh0Q29udGVudCA9IGVudHJ5LmxlYWQ7XG4gICAgdGhpcy5tb2RhbEhvdy50ZXh0Q29udGVudCA9IGVudHJ5Lmhvd0l0V29ya3M7XG4gICAgdGhpcy5tb2RhbEZvcm11bGEudGV4dENvbnRlbnQgPSBlbnRyeS5mb3JtdWxhO1xuICAgIHRoaXMubW9kYWxSZWFsd29ybGQudGV4dENvbnRlbnQgPSBlbnRyeS5yZWFsV29ybGQ7XG5cbiAgICBpZiAoc2hvd0FsbFRhYnMpIHtcbiAgICAgIHRoaXMuZ3VpZGVUYWJzLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5ndWlkZVRhYnMuaW5uZXJIVE1MID0gJyc7XG4gICAgICBmb3IgKGNvbnN0IGNpZCBvZiBDT05DRVBUX09SREVSKSB7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gYGd1aWRlLXRhYiR7Y2lkID09PSBpZCA/ICcgYWN0aXZlJyA6ICcnfWA7XG4gICAgICAgIGJ0bi50ZXh0Q29udGVudCA9IENPTkNFUFRTW2NpZF0uc2hvcnRMYWJlbDtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5vcGVuQ29uY2VwdE1vZGFsKGNpZCwgdHJ1ZSk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmd1aWRlVGFicy5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmd1aWRlVGFicy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q2FudmFzUG9pbnQoZTogUG9pbnRlckV2ZW50KTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IGUuY2xpZW50WCAtIHJlY3QubGVmdCxcbiAgICAgIHk6IGUuY2xpZW50WSAtIHJlY3QudG9wLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGhpdFRlc3REcmFnZ2FibGUoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBzdHJpbmcgfCBudWxsIHtcbiAgICAvLyBDaGVjayBXYXZlbGVuZ3RoIEZpbHRlciBQcmlzbSBmaXJzdFxuICAgIGNvbnN0IHB4ID0gdGhpcy5wcmlzbS5ueCAqIHRoaXMud2lkdGg7XG4gICAgY29uc3QgcHkgPSB0aGlzLnByaXNtLm55ICogdGhpcy5oZWlnaHQ7XG4gICAgaWYgKE1hdGguaHlwb3QoeCAtIHB4LCB5IC0gcHkpIDw9IDQwKSB7XG4gICAgICByZXR1cm4gJ3ByaXNtJztcbiAgICB9XG5cbiAgICAvLyBDaGVjayBkcmFnZ2FibGUgQ2FibGUgQnVveXNcbiAgICBmb3IgKGNvbnN0IGNwIG9mIHRoaXMuY29udHJvbFBvaW50cykge1xuICAgICAgaWYgKCFjcC5kcmFnZ2FibGUpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgY3ggPSBjcC5ueCAqIHRoaXMud2lkdGg7XG4gICAgICBjb25zdCBjeSA9IGNwLm55ICogdGhpcy5oZWlnaHQ7XG4gICAgICBpZiAoTWF0aC5oeXBvdCh4IC0gY3gsIHkgLSBjeSkgPD0gMzIpIHtcbiAgICAgICAgcmV0dXJuIGNwLmlkO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgb25Qb2ludGVyRG93bihlOiBQb2ludGVyRXZlbnQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjb25zdCB7IHgsIHkgfSA9IHRoaXMuZ2V0Q2FudmFzUG9pbnQoZSk7XG4gICAgY29uc3QgaGl0ID0gdGhpcy5oaXRUZXN0RHJhZ2dhYmxlKHgsIHkpO1xuICAgIGlmIChoaXQpIHtcbiAgICAgIHRoaXMuZHJhZ2dpbmdJZCA9IGhpdDtcbiAgICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9ICdncmFiYmluZyc7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25Qb2ludGVyTW92ZShlOiBQb2ludGVyRXZlbnQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IHsgeCwgeSB9ID0gdGhpcy5nZXRDYW52YXNQb2ludChlKTtcblxuICAgIGlmICghdGhpcy5kcmFnZ2luZ0lkKSB7XG4gICAgICBjb25zdCBoaXQgPSB0aGlzLmhpdFRlc3REcmFnZ2FibGUoeCwgeSk7XG4gICAgICB0aGlzLmhvdmVyZWRJZCA9IGhpdDtcbiAgICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9IGhpdCA/ICdncmFiJyA6ICdkZWZhdWx0JztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBueCA9IE1hdGgubWF4KDAuMTgsIE1hdGgubWluKDAuNzUsIHggLyB0aGlzLndpZHRoKSk7XG4gICAgY29uc3QgbnkgPSBNYXRoLm1heCgwLjE2LCBNYXRoLm1pbigwLjgyLCB5IC8gdGhpcy5oZWlnaHQpKTtcblxuICAgIGlmICh0aGlzLmRyYWdnaW5nSWQgPT09ICdwcmlzbScpIHtcbiAgICAgIGNvbnN0IHdhc0FsaWduZWQgPSB0aGlzLnByaXNtLmFsaWduZWQ7XG4gICAgICB0aGlzLnByaXNtLm54ID0gbng7XG4gICAgICB0aGlzLnByaXNtLm55ID0gbnk7XG4gICAgICAvLyBTb2Z0IG1hZ25ldGljIHNuYXAgdG8gTVVYIHRhcmdldFxuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoXG4gICAgICAgICh0aGlzLnByaXNtLm54IC0gdGhpcy5wcmlzbS50YXJnZXROeCkgKiB0aGlzLndpZHRoLFxuICAgICAgICAodGhpcy5wcmlzbS5ueSAtIHRoaXMucHJpc20udGFyZ2V0TnkpICogdGhpcy5oZWlnaHRcbiAgICAgICk7XG4gICAgICBpZiAoZGlzdCA8IDM0KSB7XG4gICAgICAgIHRoaXMucHJpc20ubnggPSB0aGlzLnByaXNtLnRhcmdldE54O1xuICAgICAgICB0aGlzLnByaXNtLm55ID0gdGhpcy5wcmlzbS50YXJnZXROeTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVjb21wdXRlUGh5c2ljcygpO1xuICAgICAgaWYgKCF3YXNBbGlnbmVkICYmIHRoaXMucHJpc20uYWxpZ25lZCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlQcmlzbVR1bmUoKTtcbiAgICAgICAgdGhpcy5zcGF3bkNhbGxvdXQoXG4gICAgICAgICAgdGhpcy5wcmlzbS5ueCAqIHRoaXMud2lkdGgsXG4gICAgICAgICAgdGhpcy5wcmlzbS5ueSAqIHRoaXMuaGVpZ2h0IC0gNDQsXG4gICAgICAgICAgJ1BSSVNNIEFMSUdORUQhJyxcbiAgICAgICAgICAnIzM0ZjVhOCdcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGNwID0gdGhpcy5jb250cm9sUG9pbnRzLmZpbmQoKHApID0+IHAuaWQgPT09IHRoaXMuZHJhZ2dpbmdJZCk7XG4gICAgaWYgKGNwKSB7XG4gICAgICBjb25zdCBwcmV2Qm9vc3QgPSB0aGlzLnJlcGVhdGVyLmFjdGl2ZTtcbiAgICAgIGNwLm54ID0gTWF0aC5tYXgoMC4zMCwgTWF0aC5taW4oMC43MywgbngpKTtcbiAgICAgIGNwLm55ID0gbnk7XG4gICAgICB0aGlzLnJlY29tcHV0ZVBoeXNpY3MoKTtcbiAgICAgIGlmICghcHJldkJvb3N0ICYmIHRoaXMucmVwZWF0ZXIuYWN0aXZlKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVByaXNtVHVuZSgpO1xuICAgICAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ3JlcGVhdGVyJyk7XG4gICAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KFxuICAgICAgICAgIHRoaXMucmVwZWF0ZXIubnggKiB0aGlzLndpZHRoLFxuICAgICAgICAgIHRoaXMucmVwZWF0ZXIubnkgKiB0aGlzLmhlaWdodCAtIDM2LFxuICAgICAgICAgICdSRVBFQVRFUiBCT09TVCEnLFxuICAgICAgICAgICcjMzRmNWE4J1xuICAgICAgICApO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnBoeXNpY3MuYmVuZExvc3NSYXRpbyA+IDAuMzUgJiYgdGhpcy5sZWFrU291bmRDb29sZG93biA8PSAwKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUxlYWtXYXJuKCk7XG4gICAgICAgIHRoaXMubGVha1NvdW5kQ29vbGRvd24gPSAxLjE7XG4gICAgICAgIHRoaXMubWF5YmVTaG93Q29uY2VwdCgnYmVuZF9sb3NzJyk7XG4gICAgICB9XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9uUG9pbnRlclVwKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmRyYWdnaW5nSWQpIHtcbiAgICAgIHRoaXMuZHJhZ2dpbmdJZCA9IG51bGw7XG4gICAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPSAnZGVmYXVsdCc7XG4gICAgfVxuICB9XG5cbiAgc2VuZERhdGFCdXJzdCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIH1cbiAgICB0aGlzLnJlY29tcHV0ZVBoeXNpY3MoKTtcblxuICAgIGNvbnN0IGNvbG9ycyA9XG4gICAgICB0aGlzLmNoYW5uZWxzID09PSAxXG4gICAgICAgID8gWycjMzhlOGZmJ11cbiAgICAgICAgOiBSQUlOQk9XX1NQRUNUUlVNLnNsaWNlKDAsIHRoaXMuY2hhbm5lbHMgPj0gMTYgPyA3IDogNSk7XG5cbiAgICBjb25zdCBwdWxzZTogRGF0YVB1bHNlID0ge1xuICAgICAgaWQ6IHRoaXMubmV4dFB1bHNlSWQrKyxcbiAgICAgIHQ6IDAsXG4gICAgICBzcGVlZDogMC43MixcbiAgICAgIGNoYW5uZWxzOiB0aGlzLmNoYW5uZWxzLFxuICAgICAgc3RyZW5ndGg6IHRoaXMucGh5c2ljcy50aXJBY3RpdmUgPyBNYXRoLm1heCgwLjIsIHRoaXMucGh5c2ljcy5wcmlzbUVmZmljaWVuY3kpIDogMC4xMixcbiAgICAgIGNvbG9ycyxcbiAgICAgIGJvb3N0ZWQ6IGZhbHNlLFxuICAgICAgY29tcGxldGVkOiBmYWxzZSxcbiAgICAgIGZhaWxlZEF0VDogdGhpcy5waHlzaWNzLnRpckFjdGl2ZSA/IG51bGwgOiAwLjE0LFxuICAgIH07XG5cbiAgICB0aGlzLnB1bHNlcy5wdXNoKHB1bHNlKTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAodGhpcy5waHlzaWNzLnRpckFjdGl2ZSkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlEYXRhQnVyc3QoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUxlYWtXYXJuKCk7XG4gICAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KFxuICAgICAgICAgIHRoaXMud2lkdGggKiAwLjM1LFxuICAgICAgICAgIHRoaXMuaGVpZ2h0ICogMC40MixcbiAgICAgICAgICAnTElHSFQgTEVBS0VEISBSQUlTRSBuXHUyMDgxID4gblx1MjA4MicsXG4gICAgICAgICAgJyNmZjVkNzMnXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWNvbXB1dGVQaHlzaWNzKCk6IHZvaWQge1xuICAgIHRoaXMucGh5c2ljcyA9IGV2YWx1YXRlT3B0aWNzUGh5c2ljcyhcbiAgICAgIHRoaXMubkNvcmUsXG4gICAgICB0aGlzLm5DbGFkZGluZyxcbiAgICAgIHRoaXMuY2hhbm5lbHMsXG4gICAgICB0aGlzLmNvbnRyb2xQb2ludHMsXG4gICAgICB0aGlzLnByaXNtLFxuICAgICAgdGhpcy5yZXBlYXRlcixcbiAgICAgIHRoaXMud2lkdGgsXG4gICAgICB0aGlzLmhlaWdodFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNIdWQoKTogdm9pZCB7XG4gICAgdGhpcy5zbGlkZXJOQ29yZS52YWx1ZSA9IHRoaXMubkNvcmUudG9GaXhlZCgyKTtcbiAgICB0aGlzLnNsaWRlck5DbGFkLnZhbHVlID0gdGhpcy5uQ2xhZGRpbmcudG9GaXhlZCgyKTtcbiAgICB0aGlzLnZhbE5Db3JlLnRleHRDb250ZW50ID0gdGhpcy5uQ29yZS50b0ZpeGVkKDIpO1xuICAgIHRoaXMudmFsTkNsYWQudGV4dENvbnRlbnQgPSB0aGlzLm5DbGFkZGluZy50b0ZpeGVkKDIpO1xuXG4gICAgaWYgKHRoaXMucGh5c2ljcy5jcml0aWNhbEFuZ2xlRGVnICE9PSBudWxsKSB7XG4gICAgICB0aGlzLnZhbENyaXRpY2FsLnRleHRDb250ZW50ID0gYCR7dGhpcy5waHlzaWNzLmNyaXRpY2FsQW5nbGVEZWcudG9GaXhlZCgxKX1cdTAwQjBgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnZhbENyaXRpY2FsLnRleHRDb250ZW50ID0gJ05vbmUnO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnBoeXNpY3MudGlyQWN0aXZlKSB7XG4gICAgICB0aGlzLnZhbENyaXRpY2FsLnN0eWxlLmNvbG9yID0gJyMzNGY1YTgnO1xuICAgICAgdGhpcy52YWxUaXJTdGF0dXMudGV4dENvbnRlbnQgPVxuICAgICAgICB0aGlzLnBoeXNpY3MuYmVuZExvc3NSYXRpbyA+IDAuMTggPyAnQmVuZCBMZWFrIScgOiAnVElSIExvY2tlZCc7XG4gICAgICB0aGlzLnZhbFRpclN0YXR1cy5zdHlsZS5jb2xvciA9XG4gICAgICAgIHRoaXMucGh5c2ljcy5iZW5kTG9zc1JhdGlvID4gMC4xOCA/ICcjZmZkMTY2JyA6ICcjMzRmNWE4JztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy52YWxDcml0aWNhbC5zdHlsZS5jb2xvciA9ICcjZmY1ZDczJztcbiAgICAgIHRoaXMudmFsVGlyU3RhdHVzLnRleHRDb250ZW50ID0gJ1JlZnJhY3Rpb24gTGVhayc7XG4gICAgICB0aGlzLnZhbFRpclN0YXR1cy5zdHlsZS5jb2xvciA9ICcjZmY1ZDczJztcbiAgICB9XG5cbiAgICB0aGlzLnZhbENoYW5uZWxzLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMuY2hhbm5lbHMgPT09IDEgPyAnMSBDb2xvcicgOiBgJHt0aGlzLmNoYW5uZWxzfSBDb2xvcnNgO1xuICAgIHRoaXMuY2hCdXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgY29uc3QgY2ggPSBwYXJzZUludChidG4uZGF0YXNldC5jaCB8fCAnMScsIDEwKTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBjaCA9PT0gdGhpcy5jaGFubmVscyk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBzaWdQY3QgPSBNYXRoLnJvdW5kKHRoaXMucGh5c2ljcy5zaWduYWxTdHJlbmd0aCAqIDEwMCk7XG4gICAgdGhpcy5odWRUaHJvdWdocHV0LnRleHRDb250ZW50ID0gYCR7dGhpcy5waHlzaWNzLnRocm91Z2hwdXRUYnBzLnRvRml4ZWQoMSl9IFRicHNgO1xuICAgIHRoaXMuaHVkU2lnbmFsLnRleHRDb250ZW50ID0gYCR7c2lnUGN0fSVgO1xuICAgIHRoaXMuaHVkU2lnbmFsLmNsYXNzTmFtZSA9IGBzdGF0LXZhbHVlICR7c2lnUGN0ID49IDc1ID8gJ2dvb2QnIDogc2lnUGN0ID49IDQwID8gJ3dhcm4nIDogJ2JhZCd9YDtcblxuICAgIGNvbnN0IGxpdENvdW50ID0gdGhpcy5jaXRpZXMuZmlsdGVyKChjKSA9PiBjLmxpdEFtb3VudCA+IDAuMjUpLmxlbmd0aDtcbiAgICB0aGlzLmh1ZENpdGllcy50ZXh0Q29udGVudCA9IGAke2xpdENvdW50fSAvICR7dGhpcy5jaXRpZXMubGVuZ3RofWA7XG5cbiAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsQmFubmVyKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVR1dG9yaWFsQmFubmVyKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50dXRvcmlhbEFjdGl2ZSB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgaWYgKCF0aGlzLnBoeXNpY3MudGlyQWN0aXZlKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgICB0aGlzLnR1dFN0ZXBUYWcudGV4dENvbnRlbnQgPSAnU3RlcCAxIG9mIDQgXHUyMDIyIFRvdGFsIEludGVybmFsIFJlZmxlY3Rpb24nO1xuICAgICAgdGhpcy50dXRUZXh0LnRleHRDb250ZW50ID1cbiAgICAgICAgJ0RyYWcgdGhlIENvcmUgR2xhc3MgKG5cdTIwODEpIHNsaWRlciBoaWdoZXIgdGhhbiBDbGFkZGluZyAoblx1MjA4Mikgc28gbGFzZXIgcmF5cyBib3VuY2UgY2xlYW5seSBpbnNpZGUgdGhlIGdsYXNzISc7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoeXNpY3MuYmVuZExvc3NSYXRpbyA+IDAuMTgpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMTtcbiAgICAgIHRoaXMudHV0U3RlcFRhZy50ZXh0Q29udGVudCA9ICdTdGVwIDIgb2YgNCBcdTIwMjIgQXZvaWQgQ2FibGUgQmVuZCBMb3NzJztcbiAgICAgIHRoaXMudHV0VGV4dC50ZXh0Q29udGVudCA9XG4gICAgICAgICdEcmFnIHRoZSBnbG93aW5nIENhYmxlIEJ1b3lzIG9uIHRoZSBvY2VhbiBtYXAgdG8gc21vb3RoIG91dCBzaGFycCBraW5rcyBzbyBsaWdodCBzdG9wcyBsZWFraW5nISc7XG4gICAgfSBlbHNlIGlmICghdGhpcy5wcmlzbS5hbGlnbmVkKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICB0aGlzLnR1dFN0ZXBUYWcudGV4dENvbnRlbnQgPSAnU3RlcCAzIG9mIDQgXHUyMDIyIE11bHRpcGxleCBSYWluYm93IENoYW5uZWxzJztcbiAgICAgIHRoaXMudHV0VGV4dC50ZXh0Q29udGVudCA9XG4gICAgICAgICdEcmFnIHRoZSBXYXZlbGVuZ3RoIEZpbHRlciBQcmlzbSBvbnRvIHRoZSBkYXNoZWQgZ29sZGVuIE1VWCByaW5nIHRvIG1lcmdlIGFsbCByYWluYm93IGxhc2VycyBpbnRvIG9uZSBmaWJlciEnO1xuICAgIH0gZWxzZSBpZiAodGhpcy5idXJzdHNEZWxpdmVyZWQgPT09IDApIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMztcbiAgICAgIHRoaXMudHV0U3RlcFRhZy50ZXh0Q29udGVudCA9ICdTdGVwIDQgb2YgNCBcdTIwMjIgTGlnaHQgVXAgRGlzdGFudCBDaXRpZXMnO1xuICAgICAgdGhpcy50dXRUZXh0LnRleHRDb250ZW50ID1cbiAgICAgICAgJ1ByZXNzIFwiU2VuZCBEYXRhIEJ1cnN0XCIgKG9yIFNwYWNlYmFyKSB0byBzaG9vdCByYWluYm93IGxpZ2h0IHB1bHNlcyBhY3Jvc3MgdGhlIEF0bGFudGljISc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gNDtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkNhbGxvdXQoeDogbnVtYmVyLCB5OiBudW1iZXIsIHRleHQ6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuY2FsbG91dHMucHVzaCh7IHgsIHksIHRleHQsIGNvbG9yLCBsaWZlOiAxLjUsIG1heExpZmU6IDEuNSB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25DaXR5RmlyZXdvcmtzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxODsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDE4ICsgTWF0aC5yYW5kb20oKSAqIDAuMjtcbiAgICAgIGNvbnN0IHNwZCA9IDQ1ICsgTWF0aC5yYW5kb20oKSAqIDg1O1xuICAgICAgdGhpcy5maXJld29ya3MucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgY29sb3I6IGkgJSAzID09PSAwID8gJyNmZmZmZmYnIDogY29sb3IsXG4gICAgICAgIGxpZmU6IDAuNzUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgbWF4TGlmZTogMS4xLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuICAgIGlmICh0aGlzLmxlYWtTb3VuZENvb2xkb3duID4gMCkgdGhpcy5sZWFrU291bmRDb29sZG93biAtPSBkdDtcbiAgICBpZiAodGhpcy5yZXBlYXRlci5wdWxzZUdsb3cgPiAwKSB0aGlzLnJlcGVhdGVyLnB1bHNlR2xvdyA9IE1hdGgubWF4KDAsIHRoaXMucmVwZWF0ZXIucHVsc2VHbG93IC0gZHQgKiAxLjgpO1xuXG4gICAgLy8gU3VidGxlIGFtYmllbnQgZGVtbyBwdWxzZSBvbiB0aXRsZSBzY3JlZW5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuZGVtb1B1bHNlVGltZXIgKz0gZHQ7XG4gICAgICBpZiAodGhpcy5kZW1vUHVsc2VUaW1lciA+PSAxLjY1KSB7XG4gICAgICAgIHRoaXMuZGVtb1B1bHNlVGltZXIgPSAwO1xuICAgICAgICB0aGlzLnNlbmREYXRhQnVyc3QoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTcGF3biBhbWJpZW50IGxlYWthZ2Ugc3BhcmtzIGF0IHNoYXJwIGJlbmRzIG9yIGJyb2tlbiBUSVJcbiAgICBpZiAodGhpcy5waHlzaWNzLmxlYWtQb2ludHMubGVuZ3RoID4gMCAmJiBNYXRoLnJhbmRvbSgpIDwgMC42KSB7XG4gICAgICBjb25zdCBscCA9IHRoaXMucGh5c2ljcy5sZWFrUG9pbnRzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHRoaXMucGh5c2ljcy5sZWFrUG9pbnRzLmxlbmd0aCldO1xuICAgICAgdGhpcy5sZWFrUGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBscC54LFxuICAgICAgICB5OiBscC55LFxuICAgICAgICB2eDogbHAuZGlyWCAqICg3MCArIE1hdGgucmFuZG9tKCkgKiA2MCksXG4gICAgICAgIHZ5OiBscC5kaXJZICogKDcwICsgTWF0aC5yYW5kb20oKSAqIDYwKSxcbiAgICAgICAgY29sb3I6IFJBSU5CT1dfU1BFQ1RSVU1bTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogUkFJTkJPV19TUEVDVFJVTS5sZW5ndGgpXSxcbiAgICAgICAgbGlmZTogMC42LFxuICAgICAgICBtYXhMaWZlOiAwLjYsXG4gICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAyLFxuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICghdGhpcy5waHlzaWNzLnRpckFjdGl2ZSAmJiB0aGlzLnBoeXNpY3Muc3BsaW5lLmxlbmd0aCA+IDEwICYmIE1hdGgucmFuZG9tKCkgPCAwLjU1KSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5waHlzaWNzLnNwbGluZVs0ICsgTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogMTApXTtcbiAgICAgIGNvbnN0IHNpZGUgPSBNYXRoLnJhbmRvbSgpIDwgMC41ID8gMSA6IC0xO1xuICAgICAgdGhpcy5sZWFrUGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBzLngsXG4gICAgICAgIHk6IHMueSxcbiAgICAgICAgdng6IChzLm54ICogc2lkZSAqIDAuOCArIHMudHggKiAwLjUpICogKDY1ICsgTWF0aC5yYW5kb20oKSAqIDQ1KSxcbiAgICAgICAgdnk6IChzLm55ICogc2lkZSAqIDAuOCArIHMudHkgKiAwLjUpICogKDY1ICsgTWF0aC5yYW5kb20oKSAqIDQ1KSxcbiAgICAgICAgY29sb3I6ICcjZmY1ZDczJyxcbiAgICAgICAgbGlmZTogMC41NSxcbiAgICAgICAgbWF4TGlmZTogMC41NSxcbiAgICAgICAgc2l6ZTogMi40LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIERhdGEgUHVsc2VzIGFsb25nIHRoZSBzcGxpbmVcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wdWxzZXMpIHtcbiAgICAgIHAudCArPSBwLnNwZWVkICogZHQ7XG5cbiAgICAgIC8vIE1pZC1vY2VhbiByZXBlYXRlciBib29zdCBjaGVja1xuICAgICAgaWYgKCFwLmJvb3N0ZWQgJiYgcC50ID49IDAuNDggJiYgdGhpcy5yZXBlYXRlci5hY3RpdmUgJiYgdGhpcy5waHlzaWNzLnRpckFjdGl2ZSkge1xuICAgICAgICBwLmJvb3N0ZWQgPSB0cnVlO1xuICAgICAgICBwLnN0cmVuZ3RoID0gTWF0aC5taW4oMSwgcC5zdHJlbmd0aCArIDAuMzUpO1xuICAgICAgICB0aGlzLnJlcGVhdGVyLnB1bHNlR2xvdyA9IDE7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5Qm91bmNlKCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gTGVhayBmYWlsdXJlIGVhcmx5IGlmIFRJUiBpcyBicm9rZW5cbiAgICAgIGlmIChwLmZhaWxlZEF0VCAhPT0gbnVsbCAmJiBwLnQgPj0gcC5mYWlsZWRBdFQpIHtcbiAgICAgICAgcC5jb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgLy8gQXJyaXZlZCBhdCBFYXN0IENvYXN0IERlbXV4IC0+IGxpZ2h0IHVwIGNvYXN0YWwgY2l0aWVzIVxuICAgICAgaWYgKHAudCA+PSAxKSB7XG4gICAgICAgIHAuY29tcGxldGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5vblB1bHNlQXJyaXZlZChwKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5wdWxzZXMgPSB0aGlzLnB1bHNlcy5maWx0ZXIoKHApID0+ICFwLmNvbXBsZXRlZCk7XG5cbiAgICAvLyBVcGRhdGUgY2l0eSBnbG93IGRlY2F5ICYgZmxhc2hcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jaXRpZXMpIHtcbiAgICAgIGlmIChjLnB1bHNlRmxhc2ggPiAwKSBjLnB1bHNlRmxhc2ggPSBNYXRoLm1heCgwLCBjLnB1bHNlRmxhc2ggLSBkdCAqIDEuNCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcHQgb2YgdGhpcy5sZWFrUGFydGljbGVzKSB7XG4gICAgICBwdC54ICs9IHB0LnZ4ICogZHQ7XG4gICAgICBwdC55ICs9IHB0LnZ5ICogZHQ7XG4gICAgICBwdC5saWZlIC09IGR0O1xuICAgIH1cbiAgICB0aGlzLmxlYWtQYXJ0aWNsZXMgPSB0aGlzLmxlYWtQYXJ0aWNsZXMuZmlsdGVyKChwdCkgPT4gcHQubGlmZSA+IDApO1xuXG4gICAgZm9yIChjb25zdCBmdyBvZiB0aGlzLmZpcmV3b3Jrcykge1xuICAgICAgZncueCArPSBmdy52eCAqIGR0O1xuICAgICAgZncueSArPSBmdy52eSAqIGR0O1xuICAgICAgZncudnggKj0gMC45NjtcbiAgICAgIGZ3LnZ5ICo9IDAuOTY7XG4gICAgICBmdy5saWZlIC09IGR0O1xuICAgIH1cbiAgICB0aGlzLmZpcmV3b3JrcyA9IHRoaXMuZmlyZXdvcmtzLmZpbHRlcigoZncpID0+IGZ3LmxpZmUgPiAwKTtcblxuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNhbGxvdXRzKSB7XG4gICAgICBjLnkgLT0gMjYgKiBkdDtcbiAgICAgIGMubGlmZSAtPSBkdDtcbiAgICB9XG4gICAgdGhpcy5jYWxsb3V0cyA9IHRoaXMuY2FsbG91dHMuZmlsdGVyKChjKSA9PiBjLmxpZmUgPiAwKTtcbiAgfVxuXG4gIHByaXZhdGUgb25QdWxzZUFycml2ZWQoX3B1bHNlOiBEYXRhUHVsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBkZWxpdmVyZWRUYnBzID0gdGhpcy5waHlzaWNzLnRocm91Z2hwdXRUYnBzO1xuICAgIGNvbnN0IHBlckNpdHkgPSBkZWxpdmVyZWRUYnBzIC8gdGhpcy5jaXRpZXMubGVuZ3RoO1xuICAgIGNvbnN0IGxpdEdhaW4gPSBNYXRoLm1pbigxLCAwLjQ1ICsgdGhpcy5waHlzaWNzLnNpZ25hbFN0cmVuZ3RoICogMC41NSk7XG5cbiAgICBmb3IgKGNvbnN0IGNpdHkgb2YgdGhpcy5jaXRpZXMpIHtcbiAgICAgIGNpdHkubGl0QW1vdW50ID0gTWF0aC5tYXgoY2l0eS5saXRBbW91bnQsIGxpdEdhaW4pO1xuICAgICAgY2l0eS5yZWNlaXZlZFRicHMgPSBwZXJDaXR5O1xuICAgICAgY2l0eS5wdWxzZUZsYXNoID0gMTtcbiAgICAgIHRoaXMuc3Bhd25DaXR5RmlyZXdvcmtzKGNpdHkubnggKiB0aGlzLndpZHRoLCBjaXR5Lm55ICogdGhpcy5oZWlnaHQsIGNpdHkuY2hhbm5lbENvbG9yKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgdGhpcy5idXJzdHNEZWxpdmVyZWQgKz0gMTtcbiAgICB0aGlzLnNjb3JlICs9IE1hdGgucm91bmQoZGVsaXZlcmVkVGJwcyAqIDEwKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDaXR5TGlnaHR1cCgpO1xuXG4gICAgdGhpcy5zcGF3bkNhbGxvdXQoXG4gICAgICB0aGlzLndpZHRoICogMC44NixcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC40MCxcbiAgICAgIGArJHtkZWxpdmVyZWRUYnBzLnRvRml4ZWQoMSl9IFRicHMgREVMSVZFUkVEIWAsXG4gICAgICAnIzM0ZjVhOCdcbiAgICApO1xuXG4gICAgY29uc3QgY2ZnID0gTUlTU0lPTlNbdGhpcy5taXNzaW9uSW5kZXhdO1xuICAgIGlmIChcbiAgICAgICF0aGlzLm1pc3Npb25Db21wbGV0ZWQgJiZcbiAgICAgIGNmZy50YXJnZXRUYnBzID4gMCAmJlxuICAgICAgZGVsaXZlcmVkVGJwcyA+PSBjZmcudGFyZ2V0VGJwcyAmJlxuICAgICAgdGhpcy5waHlzaWNzLmJlbmRMb3NzUmF0aW8gPD0gMC4yNSAmJlxuICAgICAgKCFjZmcucmVxdWlyZVByaXNtIHx8IHRoaXMucHJpc20uYWxpZ25lZCkgJiZcbiAgICAgICghY2ZnLnJlcXVpcmVSZXBlYXRlciB8fCB0aGlzLnJlcGVhdGVyLmFjdGl2ZSlcbiAgICApIHtcbiAgICAgIHRoaXMubWlzc2lvbkNvbXBsZXRlZCA9IHRydWU7XG4gICAgICB0aGlzLnRvYXN0VGl0bGUudGV4dENvbnRlbnQgPSBgJHtjZmcubmFtZX0gQ29tcGxldGUhYDtcbiAgICAgIHRoaXMudG9hc3REZXNjLnRleHRDb250ZW50ID0gYERlbGl2ZXJlZCAke2RlbGl2ZXJlZFRicHMudG9GaXhlZCgxKX0gVGJwcyBjbGVhbmx5IGFjcm9zcyB0aGUgb2NlYW4hYDtcbiAgICAgIHRoaXMuYnRuTmV4dE1pc3Npb24udGV4dENvbnRlbnQgPVxuICAgICAgICB0aGlzLm1pc3Npb25JbmRleCA8IE1JU1NJT05TLmxlbmd0aCAtIDEgPyAnTmV4dCBNaXNzaW9uJyA6ICdSZXBsYXkgTWlzc2lvbiAxJztcbiAgICAgIHRoaXMubWlzc2lvblRvYXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDMyMCwgd2luZG93LmlubmVyV2lkdGgpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG5cbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybSh0aGlzLmRwciwgMCwgMCwgdGhpcy5kcHIsIDAsIDApO1xuXG4gICAgdGhpcy5yZWNvbXB1dGVQaHlzaWNzKCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGxvb3AgPSAodHM6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsICh0cyAtIHRoaXMubGFzdFRzKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RUcyA9IHRzO1xuXG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih0aGlzLmN0eCwge1xuICAgICAgdGltZTogdGhpcy50aW1lLFxuICAgICAgd2lkdGg6IHRoaXMud2lkdGgsXG4gICAgICBoZWlnaHQ6IHRoaXMuaGVpZ2h0LFxuICAgICAgcGh5c2ljczogdGhpcy5waHlzaWNzLFxuICAgICAgY29udHJvbFBvaW50czogdGhpcy5jb250cm9sUG9pbnRzLFxuICAgICAgY2l0aWVzOiB0aGlzLmNpdGllcyxcbiAgICAgIHByaXNtOiB0aGlzLnByaXNtLFxuICAgICAgcmVwZWF0ZXI6IHRoaXMucmVwZWF0ZXIsXG4gICAgICBjaGFubmVsczogdGhpcy5jaGFubmVscyxcbiAgICAgIHB1bHNlczogdGhpcy5wdWxzZXMsXG4gICAgICBsZWFrUGFydGljbGVzOiB0aGlzLmxlYWtQYXJ0aWNsZXMsXG4gICAgICBmaXJld29ya3M6IHRoaXMuZmlyZXdvcmtzLFxuICAgICAgY2FsbG91dHM6IHRoaXMuY2FsbG91dHMsXG4gICAgICBkcmFnZ2luZ0lkOiB0aGlzLmRyYWdnaW5nSWQsXG4gICAgICBob3ZlcmVkSWQ6IHRoaXMuaG92ZXJlZElkLFxuICAgICAgaXNQbGF5aW5nOiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnLFxuICAgIH0pO1xuXG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9O1xuXG4gIHByaXZhdGUgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIG1pc3Npb25JbmRleDogdGhpcy5taXNzaW9uSW5kZXgsXG4gICAgICB0aHJvdWdocHV0VGJwczogdGhpcy5waHlzaWNzLnRocm91Z2hwdXRUYnBzLFxuICAgICAgc2lnbmFsUGVyY2VudDogTWF0aC5yb3VuZCh0aGlzLnBoeXNpY3Muc2lnbmFsU3RyZW5ndGggKiAxMDApLFxuICAgICAgdGlyQWN0aXZlOiB0aGlzLnBoeXNpY3MudGlyQWN0aXZlLFxuICAgICAgYmVuZExvc3NQZXJjZW50OiBNYXRoLnJvdW5kKHRoaXMucGh5c2ljcy5iZW5kTG9zc1JhdGlvICogMTAwKSxcbiAgICAgIHByaXNtQWxpZ25lZDogdGhpcy5wcmlzbS5hbGlnbmVkLFxuICAgICAgcmVwZWF0ZXJCb29zdGVkOiB0aGlzLnJlcGVhdGVyLmFjdGl2ZSxcbiAgICAgIGNpdGllc0xpdDogdGhpcy5jaXRpZXMuZmlsdGVyKChjKSA9PiBjLmxpdEFtb3VudCA+IDAuMjUpLmxlbmd0aCxcbiAgICAgIGJ1cnN0c0RlbGl2ZXJlZDogdGhpcy5idXJzdHNEZWxpdmVyZWQsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIG5Db3JlOiB0aGlzLm5Db3JlLFxuICAgICAgICBuQ2xhZGRpbmc6IHRoaXMubkNsYWRkaW5nLFxuICAgICAgICBjaGFubmVsczogdGhpcy5jaGFubmVscyxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzZW5kQnVyc3QoKSB7XG4gICAgICAgIHNlbGYuc2VuZERhdGFCdXJzdCgpO1xuICAgICAgfSxcbiAgICAgIHNldE9wdGljcyhuQ29yZTogbnVtYmVyLCBuQ2xhZGRpbmc6IG51bWJlcikge1xuICAgICAgICBzZWxmLm5Db3JlID0gbkNvcmU7XG4gICAgICAgIHNlbGYubkNsYWRkaW5nID0gbkNsYWRkaW5nO1xuICAgICAgICBzZWxmLnJlY29tcHV0ZVBoeXNpY3MoKTtcbiAgICAgICAgc2VsZi5zeW5jSHVkKCk7XG4gICAgICB9LFxuICAgICAgc2V0TWlzc2lvbihpbmRleDogbnVtYmVyKSB7XG4gICAgICAgIHNlbGYubG9hZE1pc3Npb24oaW5kZXgsIGZhbHNlKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHNcbiAgICB9XG4gIH1cbiAgbmV3IFByaXNtUHVsc2VHYW1lKCk7XG59XG5cbnZvaWQgYm9vdCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxpQkFBb0IsS0FBYSxjQUFvQjtBQUM1RCxRQUFJO0FBQ0YsWUFBTSxNQUFNLFdBQVcsY0FBYyxRQUFRLEdBQUc7QUFDaEQsVUFBSSxRQUFRLFFBQVEsUUFBUSxPQUFXLFFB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
