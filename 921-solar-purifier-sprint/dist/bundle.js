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
  async function deleteState(key) {
    const storage = getPillowfort()?.storage;
    if (storage?.delete) {
      try {
        await callHostStorage(storage, () => storage.delete(key));
        return;
      } catch {
      }
    }
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
    }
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
  var GameAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.58,
        muteStorageKey: "solar_purifier_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/workshop_bgm.mp3",
        place: "assets/audio/place.wav",
        click: "assets/audio/click.wav",
        chamber_hum: "assets/audio/chamber_hum.wav",
        warning: "assets/audio/warning.wav",
        success: "assets/audio/success.wav",
        popup: "assets/audio/popup.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.26, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.mgr.unlock();
      this.mgr.playSfx(key, {
        volume: opts?.volume ?? 0.65,
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.03
      });
    }
    toggleMute() {
      this.mgr.unlock();
      const muted = this.mgr.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/data.ts
  var SUBSYSTEMS = [
    {
      id: "collector",
      index: 1,
      label: "1. Solar Collector",
      shortLabel: "Collector",
      description: "Captures and concentrates sunlight to heat raw water."
    },
    {
      id: "chamber",
      index: 2,
      label: "2. Boiling Chamber",
      shortLabel: "Boiler",
      description: "Holds raw water and boils it into pure steam under solar heat."
    },
    {
      id: "condenser",
      index: 3,
      label: "3. Condenser Coil",
      shortLabel: "Condenser",
      description: "Cools hot steam back into safe, clean drinking water."
    },
    {
      id: "frame",
      index: 4,
      label: "4. Frame & Housing",
      shortLabel: "Frame",
      description: "Supports all parts and shields the purifier in field weather."
    }
  ];
  var COMPONENTS = [
    // 1. Solar Collectors
    {
      id: "collector_absorber",
      subsystem: "collector",
      name: "Matte Black Absorber",
      shortName: "Black Absorber",
      materialTag: "Coated Sheet",
      cost: 45,
      weight: 1.8,
      maxTemp: 140,
      durability: 82,
      output: 2.4,
      thermalLoad: 85,
      tradeoff: "Affordable and gentle on heat, so plastics stay safe\u2014but it boils water slowly.",
      accentColor: "#334155"
    },
    {
      id: "collector_fresnel",
      subsystem: "collector",
      name: "Fresnel Acrylic Lens",
      shortName: "Fresnel Lens",
      materialTag: "Optical Polymer",
      cost: 85,
      weight: 2.4,
      maxTemp: 155,
      durability: 76,
      output: 4.2,
      thermalLoad: 118,
      tradeoff: "Lightweight ridged lens focuses strong sunlight fast, but creates high heat that warps weak plastics.",
      accentColor: "#0284c7"
    },
    {
      id: "collector_parabolic",
      subsystem: "collector",
      name: "Parabolic Glass Mirror",
      shortName: "Parabolic Mirror",
      materialTag: "Tempered Mirror",
      cost: 130,
      weight: 5.2,
      maxTemp: 210,
      durability: 94,
      output: 5.8,
      thermalLoad: 145,
      tradeoff: "Maximum water output and extreme heat resistance, but very heavy and expensive.",
      accentColor: "#0369a1"
    },
    // 2. Boiling / Heating Chambers
    {
      id: "chamber_polymer",
      subsystem: "chamber",
      name: "High-Temp Polymer Tank",
      shortName: "Polymer Tank",
      materialTag: "Lightweight Plastic",
      cost: 35,
      weight: 1.4,
      maxTemp: 125,
      durability: 62,
      output: 0.5,
      tradeoff: "Ultra-light and cheap, but warps above 125\xB0C if paired with a high-heat solar collector!",
      accentColor: "#d97706"
    },
    {
      id: "chamber_steel",
      subsystem: "chamber",
      name: "Stainless Steel Vessel",
      shortName: "Steel Vessel",
      materialTag: "304 Stainless",
      cost: 75,
      weight: 3.6,
      maxTemp: 185,
      durability: 90,
      output: 1,
      tradeoff: "Tough, rust-proof metal that shrugs off high solar heat at a balanced price and weight.",
      accentColor: "#64748b"
    },
    {
      id: "chamber_copper",
      subsystem: "chamber",
      name: "Heavy Copper Tank",
      shortName: "Copper Tank",
      materialTag: "Solid Copper",
      cost: 115,
      weight: 5.4,
      maxTemp: 205,
      durability: 96,
      output: 1.8,
      tradeoff: "Transfers heat fastest for top output and safety, but adds major weight and cost.",
      accentColor: "#b45309"
    },
    // 3. Condenser Coils
    {
      id: "condenser_silicone",
      subsystem: "condenser",
      name: "Silicone-Lined Tube",
      shortName: "Silicone Tube",
      materialTag: "Flexible Silicone",
      cost: 30,
      weight: 1,
      maxTemp: 130,
      durability: 66,
      output: 0.6,
      tradeoff: "Featherweight and budget-friendly, but softens above 130\xB0C during intense solar cycles.",
      accentColor: "#0d9488"
    },
    {
      id: "condenser_aluminum",
      subsystem: "condenser",
      name: "Aluminum Finned Tube",
      shortName: "Aluminum Fins",
      materialTag: "Anodized Alloy",
      cost: 65,
      weight: 2.2,
      maxTemp: 175,
      durability: 86,
      output: 1.4,
      tradeoff: "Cooling fins shed heat rapidly at low weight\u2014an engineering sweet spot for safety and output.",
      accentColor: "#475569"
    },
    {
      id: "condenser_copper",
      subsystem: "condenser",
      name: "Heavy Copper Coil",
      shortName: "Copper Coil",
      materialTag: "Wound Copper",
      cost: 105,
      weight: 4.4,
      maxTemp: 210,
      durability: 95,
      output: 2.1,
      tradeoff: "Highest steam-to-water condensation rate and durability, but heavy and costly.",
      accentColor: "#c2410c"
    },
    // 4. Frame & Housing
    {
      id: "frame_composite",
      subsystem: "frame",
      name: "Reinforced Composite Shell",
      shortName: "Composite Shell",
      materialTag: "Fiber Composite",
      cost: 55,
      weight: 1.9,
      maxTemp: 155,
      durability: 80,
      output: 0.4,
      tradeoff: "Cuts carry weight dramatically while surviving Fresnel heat, though extreme mirror heat can stress it.",
      accentColor: "#2563eb"
    },
    {
      id: "frame_aluminum",
      subsystem: "frame",
      name: "Aluminum Tube Frame",
      shortName: "Aluminum Frame",
      materialTag: "6061 Aluminum",
      cost: 70,
      weight: 3,
      maxTemp: 185,
      durability: 90,
      output: 0.6,
      tradeoff: "Sturdy, corrosion-resistant metal frame that balances weight, heat safety, and cost.",
      accentColor: "#475569"
    },
    {
      id: "frame_steel",
      subsystem: "frame",
      name: "Heavy Steel Truss",
      shortName: "Steel Truss",
      materialTag: "Structural Steel",
      cost: 95,
      weight: 5.8,
      maxTemp: 220,
      durability: 98,
      output: 0.5,
      tradeoff: "Rock-solid structural strength for maximum safety factor, but very heavy to transport.",
      accentColor: "#334155"
    }
  ];
  var DEFAULT_LOADOUT = {
    collector: "collector_absorber",
    chamber: "chamber_polymer",
    condenser: "condenser_silicone",
    frame: "frame_steel"
  };
  var SPRINTS = [
    {
      id: 1,
      badge: "SPRINT 1 / 3",
      title: "Define & Baseline",
      brief: "Build a working emergency solar purifier that meets basic output and safety targets within budget.",
      stakeholderNote: "Field clinics need at least 5.5 L/hr of clean water without breaking the $360 unit budget.",
      ambientBoostC: 15,
      constraints: {
        maxCost: 360,
        maxWeight: 16,
        minOutput: 5.5,
        minSafetyFactor: 1.3
      },
      weights: {
        cost: 25,
        weight: 15,
        safety: 30,
        output: 30
      }
    },
    {
      id: 2,
      badge: "SPRINT 2 / 3",
      title: "Weight-Limit Crunch",
      brief: "Emergency airlift teams cap carry weight at 10.5 kg! Shed heavy metal without warping parts in desert heat.",
      stakeholderNote: "Aid workers must carry each unit by hand (<= 10.5 kg) through arid 45\xB0C heatwaves.",
      ambientBoostC: 25,
      constraints: {
        maxCost: 310,
        maxWeight: 10.5,
        minOutput: 6,
        minSafetyFactor: 1.35
      },
      weights: {
        cost: 20,
        weight: 35,
        safety: 25,
        output: 20
      },
      introConceptId: "weight_crunch"
    },
    {
      id: 3,
      badge: "SPRINT 3 / 3",
      title: "Final Stakeholder Sign-Off",
      brief: "Production launch! Hit strict cost, weight, safety, and output targets across 6 months of extreme sun.",
      stakeholderNote: "Final sign-off requires <= $285, <= 10.2 kg, >= 6.8 L/hr, and Safety Factor >= 1.40\xD7.",
      ambientBoostC: 30,
      constraints: {
        maxCost: 285,
        maxWeight: 10.2,
        minOutput: 6.8,
        minSafetyFactor: 1.4
      },
      weights: {
        cost: 25,
        weight: 25,
        safety: 25,
        output: 25
      }
    }
  ];
  var CONCEPTS = {
    safety_factor: {
      id: "safety_factor",
      kicker: "CORE CONCEPT \u2022 SAFETY",
      title: "Safety Factor",
      plainDefinition: "Safety Factor compares how strong a part is to the stress it actually faces. A 1.40\xD7 Safety Factor means your purifier can handle 40% more heat and wear than normal use before failing.",
      realWorldConnection: "Bridge and aerospace engineers always build in a Safety Factor so unexpected heatwaves, bumps, or aging materials never cause sudden breakdowns."
    },
    thermal_stress: {
      id: "thermal_stress",
      kicker: "TESTING LAB \u2022 MATERIALS",
      title: "Thermal Stress Chamber",
      plainDefinition: "Thermal Stress happens when materials heat up and cool down over hundreds of sunny days. Metals stay rigid at high temperatures, while lightweight plastics can soften and warp if pushed past their limit.",
      realWorldConnection: "Engineers run accelerated chamber tests that simulate months of harsh sunlight in minutes\u2014catching weak parts before anyone relies on them in the field."
    },
    decision_matrix: {
      id: "decision_matrix",
      kicker: "TRADE-OFF TOOL \u2022 BALANCE",
      title: "Weighted Decision Matrix",
      plainDefinition: "A Weighted Decision Matrix scores your design against every goal\u2014giving higher percentages to what stakeholders care about most right now, like Weight in Sprint 2.",
      realWorldConnection: "No single material is cheapest, lightest, and strongest all at once. Decision matrices help engineering teams make fair, data-driven trade-offs instead of guessing."
    },
    weight_crunch: {
      id: "weight_crunch",
      kicker: "SPRINT 2 CHALLENGE \u2022 CONSTRAINTS",
      title: "Weight-Limit Crunch",
      plainDefinition: "When stakeholders tighten a weight limit mid-project, engineers swap heavy metals for lightweight composites or plastics\u2014while keeping heat-resistant metal where temperatures peak.",
      realWorldConnection: "Emergency gear, bikes, and spacecraft all use hybrid designs: tough metal cores for hot or high-stress zones, paired with lightweight composite outer shells."
    },
    iteration: {
      id: "iteration",
      kicker: "DESIGN PROCESS \u2022 TELEMETRY",
      title: "Learning from Failure Telemetry",
      plainDefinition: "In engineering, a failed test is not a mistake\u2014it is valuable telemetry! Reading exactly which part failed and why tells you which single swap will fix the bottleneck.",
      realWorldConnection: "Real product teams run rapid build-test-refine sprints, changing one or two parts at a time so they can measure exactly what improved."
    }
  };
  var TUTORIAL_STEPS = [
    {
      id: 0,
      title: "Step 1: Upgrade Your Solar Collector",
      body: "Tap or click a Solar Collector in the Parts Bench (right) to boost clean-water output above 5.5 L/hr.",
      targetSlot: "collector",
      requireAction: "select_part"
    },
    {
      id: 1,
      title: "Step 2: Watch Your Constraints Bar",
      body: "Look at the top bar: green means passing, red means over budget, too heavy, too slow, or unsafe. Try swapping Boiler, Condenser, or Frame parts!",
      requireAction: "check_constraints"
    },
    {
      id: 2,
      title: "Step 3: Inspect the Balance Matrix",
      body: 'Open the "Balance Matrix" tab to see how stakeholder weights score your trade-offs and tip the Balance Scale Fulcrum.',
      requireAction: "view_matrix"
    },
    {
      id: 3,
      title: "Step 4: Run the Thermal Stress Test",
      body: 'Press "\u25B6 Run Thermal Test" to simulate 6 months of sun cycles and check if every part survives the peak heat!',
      requireAction: "run_test"
    }
  ];
  function getComponentById(id) {
    const found = COMPONENTS.find((c) => c.id === id);
    if (!found) return COMPONENTS[0];
    return found;
  }
  function getComponentsForSubsystem(sub) {
    return COMPONENTS.filter((c) => c.subsystem === sub);
  }
  function getSubsystemMeta(sub) {
    return SUBSYSTEMS.find((s) => s.id === sub) ?? SUBSYSTEMS[0];
  }

  // src/benchCanvas.ts
  var BenchCanvas = class {
    canvas;
    ctx;
    bgImg;
    bgReady = false;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    smoothTilt = 0;
    hitZones = [];
    particles = [];
    swapFlash = {};
    onSlotSelect;
    constructor(canvas, onSlotSelect) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not acquire 2D canvas context");
      }
      this.ctx = context;
      this.onSlotSelect = onSlotSelect;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgReady = true;
      };
      this.bgImg.src = "assets/backgrounds/blueprint_desk.png";
      this.canvas.addEventListener("pointerdown", this.handlePointerDown);
      this.resize();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
    }
    triggerSwapFlash(slot) {
      this.swapFlash[slot] = 1;
    }
    destroy() {
      this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    }
    handlePointerDown = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      for (const z of this.hitZones) {
        if (px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h) {
          this.onSlotSelect(z.slot);
          return;
        }
      }
    };
    /** Compute the open stage rectangle (excluding HUD & inspector panel) */
    getStageRect(isTitle) {
      if (isTitle) {
        return { x: 0, y: 0, w: this.width, h: this.height };
      }
      const stageEl = document.querySelector(".stage-overlay");
      if (stageEl) {
        const r = stageEl.getBoundingClientRect();
        const actionBar = document.querySelector(".bench-action-bar");
        const barH = actionBar ? actionBar.getBoundingClientRect().height + 14 : 66;
        const availH = Math.max(140, r.height - barH);
        if (r.width > 120 && availH > 120) {
          return { x: r.left, y: r.top, w: r.width, h: availH };
        }
      }
      const isPortrait = this.width < 760;
      if (isPortrait) {
        const topOffset2 = 148;
        const bottomPanel = Math.min(340, this.height * 0.4);
        return {
          x: 12,
          y: topOffset2,
          w: Math.max(200, this.width - 24),
          h: Math.max(180, this.height - topOffset2 - bottomPanel - 64)
        };
      }
      const panelWidth = this.width < 960 ? 310 : 370;
      const topOffset = 114;
      const bottomOffset = 68;
      return {
        x: 16,
        y: topOffset,
        w: Math.max(260, this.width - panelWidth - 36),
        h: Math.max(220, this.height - topOffset - bottomOffset)
      };
    }
    update(dt, evaluation, simRun, isTitle) {
      this.time += dt;
      const targetTilt = evaluation.balanceTilt;
      this.smoothTilt += (targetTilt - this.smoothTilt) * Math.min(1, dt * 7);
      for (const key of Object.keys(this.swapFlash)) {
        const val = this.swapFlash[key] ?? 0;
        if (val > 0) {
          this.swapFlash[key] = Math.max(0, val - dt * 2.4);
        }
      }
      const stage = this.getStageRect(isTitle);
      const cx = stage.x + stage.w * 0.5;
      const cy = stage.y + stage.h * 0.46;
      const scale = Math.min(stage.w / 620, stage.h / 420);
      if (simRun.active && !isTitle) {
        const spawnRate = 18 * dt;
        if (Math.random() < spawnRate) {
          this.particles.push({
            x: cx - 10 * scale + (Math.random() - 0.5) * 65 * scale,
            y: cy + 20 * scale + (Math.random() - 0.5) * 30 * scale,
            vx: (Math.random() - 0.5) * 14 * scale,
            vy: -(24 + Math.random() * 28) * scale,
            life: 0,
            maxLife: 0.7 + Math.random() * 0.5,
            size: (3 + Math.random() * 4) * scale,
            kind: "bubble"
          });
        }
        if (Math.random() < 12 * dt) {
          this.particles.push({
            x: cx + 175 * scale,
            y: cy + 12 * scale + (Math.random() - 0.5) * 18 * scale,
            vx: (16 + Math.random() * 14) * scale,
            vy: (28 + Math.random() * 24) * scale,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.35,
            size: (3 + Math.random() * 2.5) * scale,
            kind: "droplet"
          });
        }
        if (!evaluation.thermalPass && simRun.progress > 0.45 && Math.random() < 16 * dt) {
          this.particles.push({
            x: cx + (Math.random() - 0.5) * 140 * scale,
            y: cy + (Math.random() - 0.5) * 80 * scale,
            vx: (Math.random() - 0.5) * 60 * scale,
            vy: -(30 + Math.random() * 45) * scale,
            life: 0,
            maxLife: 0.45 + Math.random() * 0.3,
            size: (2.5 + Math.random() * 2.5) * scale,
            kind: "spark"
          });
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === "droplet") {
          p.vy += 45 * dt;
        }
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        }
      }
      if (this.particles.length > 90) {
        this.particles.splice(0, this.particles.length - 90);
      }
    }
    render(loadout, selectedSlot, evaluation, simRun, isTitle) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawBackground(ctx);
      const stage = this.getStageRect(isTitle);
      const cx = stage.x + stage.w * 0.5;
      const cy = stage.y + stage.h * (isTitle ? 0.5 : 0.52);
      const scale = Math.max(0.42, Math.min(stage.w / 680, stage.h / 490));
      if (simRun.active && !isTitle) {
        this.drawThermalChamberEffects(ctx, stage, simRun, evaluation);
      }
      this.drawSchematicPlate(ctx, cx, cy, scale, isTitle);
      this.hitZones = [];
      this.drawPurifierAssembly(ctx, cx, cy, scale, loadout, selectedSlot, evaluation, simRun, isTitle);
      this.drawParticles(ctx);
      if (!isTitle && stage.h >= 245) {
        const scaleY = stage.y + stage.h - 46 * Math.min(1, scale + 0.15);
        this.drawBalanceFulcrum(ctx, cx, scaleY, Math.min(1, scale * 1.05), evaluation);
      }
      ctx.restore();
    }
    drawBackground(ctx) {
      ctx.fillStyle = "#f5f2e8";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.bgReady) {
        const iw = this.bgImg.naturalWidth || 2048;
        const ih = this.bgImg.naturalHeight || 1024;
        const r = Math.max(this.width / iw, this.height / ih);
        const dw = iw * r;
        const dh = ih * r;
        const dx = (this.width - dw) * 0.5;
        const dy = (this.height - dh) * 0.5;
        ctx.drawImage(this.bgImg, dx, dy, dw, dh);
      }
      ctx.strokeStyle = "rgba(30, 64, 108, 0.055)";
      ctx.lineWidth = 1;
      const step = 32;
      ctx.beginPath();
      for (let x = 0; x < this.width; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, this.height);
      }
      for (let y = 0; y < this.height; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(this.width, y + 0.5);
      }
      ctx.stroke();
    }
    drawThermalChamberEffects(ctx, stage, simRun, evaluation) {
      const heatIntensity = Math.min(1, (simRun.currentTemp - 25) / 145);
      const overheated = !evaluation.thermalPass && simRun.progress > 0.45;
      const grad = ctx.createRadialGradient(
        stage.x + stage.w * 0.5,
        stage.y + stage.h * 0.45,
        30,
        stage.x + stage.w * 0.5,
        stage.y + stage.h * 0.45,
        Math.max(stage.w, stage.h) * 0.6
      );
      if (overheated) {
        grad.addColorStop(0, `rgba(239, 68, 68, ${0.14 + 0.08 * Math.sin(this.time * 12)})`);
        grad.addColorStop(1, "rgba(239, 68, 68, 0.02)");
      } else {
        grad.addColorStop(0, `rgba(245, 158, 11, ${0.16 * heatIntensity})`);
        grad.addColorStop(1, "rgba(245, 158, 11, 0.01)");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(stage.x, stage.y, stage.w, stage.h);
      ctx.save();
      ctx.strokeStyle = overheated ? "rgba(239, 68, 68, 0.22)" : `rgba(245, 158, 11, ${0.18 + 0.14 * heatIntensity})`;
      ctx.lineWidth = 3;
      const offset = this.time * 42 % 48;
      for (let i = -3; i <= 5; i++) {
        const bx = stage.x + stage.w * 0.22 + i * 48 + offset;
        ctx.beginPath();
        ctx.moveTo(bx - 40, stage.y + 10);
        ctx.lineTo(bx + 20, stage.y + stage.h * 0.62);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawSchematicPlate(ctx, cx, cy, scale, isTitle) {
      const pw = 560 * scale;
      const ph = 285 * scale;
      const x = cx - pw * 0.5;
      const y = cy - ph * 0.5;
      ctx.save();
      ctx.fillStyle = isTitle ? "rgba(255, 253, 247, 0.65)" : "rgba(255, 253, 247, 0.82)";
      ctx.strokeStyle = "#1e406c";
      ctx.lineWidth = 1.6;
      this.roundRect(ctx, x, y, pw, ph, 10 * scale);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(30, 64, 108, 0.25)";
      ctx.lineWidth = 1;
      this.roundRect(ctx, x + 8 * scale, y + 8 * scale, pw - 16 * scale, ph - 16 * scale, 6 * scale);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#1e406c";
      ctx.font = `700 ${Math.max(10, Math.round(11 * scale))}px "SpaceMono", monospace`;
      ctx.textAlign = "left";
      ctx.fillText("FIG. 01 \u2014 TOP-DOWN SOLAR PURIFIER BENCH", x + 16 * scale, y + 23 * scale);
      ctx.textAlign = "right";
      ctx.fillStyle = "#475569";
      ctx.fillText("SCALE 1:10 \u2022 THERMAL RIG", x + pw - 16 * scale, y + 23 * scale);
      ctx.restore();
    }
    drawPurifierAssembly(ctx, cx, cy, scale, loadout, selectedSlot, evaluation, simRun, isTitle) {
      const collector = getComponentById(loadout.collector);
      const chamber = getComponentById(loadout.chamber);
      const condenser = getComponentById(loadout.condenser);
      const frame = getComponentById(loadout.frame);
      const showWarp = (sub) => simRun.active && simRun.progress > 0.42 && evaluation.failingSubsystems.includes(sub);
      const frameRect = {
        x: cx - 235 * scale,
        y: cy - 92 * scale,
        w: 470 * scale,
        h: 198 * scale
      };
      this.drawFrameComponent(ctx, frameRect, frame.id, selectedSlot === "frame" && !isTitle, showWarp("frame"), scale);
      this.drawPiping(ctx, cx, cy, scale, simRun.active);
      const colRect = {
        x: cx - 216 * scale,
        y: cy - 64 * scale,
        w: 138 * scale,
        h: 140 * scale
      };
      this.drawCollectorComponent(ctx, colRect, collector.id, selectedSlot === "collector" && !isTitle, showWarp("collector"), scale);
      const chRect = {
        x: cx - 58 * scale,
        y: cy - 58 * scale,
        w: 118 * scale,
        h: 128 * scale
      };
      this.drawChamberComponent(ctx, chRect, chamber.id, selectedSlot === "chamber" && !isTitle, showWarp("chamber"), scale, simRun);
      const conRect = {
        x: cx + 82 * scale,
        y: cy - 58 * scale,
        w: 128 * scale,
        h: 128 * scale
      };
      this.drawCondenserComponent(ctx, conRect, condenser.id, selectedSlot === "condenser" && !isTitle, showWarp("condenser"), scale, simRun);
      this.drawCleanWaterOutput(ctx, cx + 215 * scale, cy + 56 * scale, scale, evaluation.totalOutput, simRun);
      if (!isTitle) {
        this.hitZones.push(
          { slot: "collector", ...colRect },
          { slot: "chamber", ...chRect },
          { slot: "condenser", ...conRect },
          { slot: "frame", ...frameRect }
        );
      }
      this.drawCalloutTag(ctx, colRect.x + colRect.w * 0.5, colRect.y + colRect.h + 15 * scale, `1. ${collector.shortName}`, selectedSlot === "collector" && !isTitle, showWarp("collector"), scale);
      this.drawCalloutTag(ctx, chRect.x + chRect.w * 0.5, chRect.y + chRect.h + 15 * scale, `2. ${chamber.shortName}`, selectedSlot === "chamber" && !isTitle, showWarp("chamber"), scale);
      this.drawCalloutTag(ctx, conRect.x + conRect.w * 0.5, conRect.y + conRect.h + 15 * scale, `3. ${condenser.shortName}`, selectedSlot === "condenser" && !isTitle, showWarp("condenser"), scale);
      this.drawCalloutTag(ctx, cx, frameRect.y - 10 * scale, `4. ${frame.shortName}`, selectedSlot === "frame" && !isTitle, showWarp("frame"), scale);
    }
    drawPiping(ctx, cx, cy, scale, isTesting) {
      ctx.save();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 7 * scale;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 78 * scale, cy + 6 * scale);
      ctx.lineTo(cx - 58 * scale, cy + 6 * scale);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 60 * scale, cy + 6 * scale);
      ctx.lineTo(cx + 82 * scale, cy + 6 * scale);
      ctx.stroke();
      ctx.strokeStyle = isTesting ? "#f97316" : "#38bdf8";
      ctx.lineWidth = 3 * scale;
      ctx.setLineDash([6 * scale, 6 * scale]);
      ctx.lineDashOffset = -this.time * (isTesting ? 55 : 22);
      ctx.beginPath();
      ctx.moveTo(cx - 78 * scale, cy + 6 * scale);
      ctx.lineTo(cx - 58 * scale, cy + 6 * scale);
      ctx.moveTo(cx + 60 * scale, cy + 6 * scale);
      ctx.lineTo(cx + 82 * scale, cy + 6 * scale);
      ctx.stroke();
      ctx.restore();
    }
    drawFrameComponent(ctx, r, partId, selected, warped, scale) {
      const flash = this.swapFlash.frame ?? 0;
      ctx.save();
      if (warped) {
        ctx.translate(Math.sin(this.time * 38) * 2.5 * scale, 0);
      }
      const stroke = warped ? "#dc2626" : selected ? "#0284c7" : partId === "frame_composite" ? "#2563eb" : partId === "frame_aluminum" ? "#475569" : "#1e293b";
      const fill = partId === "frame_composite" ? "rgba(219, 234, 254, 0.45)" : partId === "frame_aluminum" ? "rgba(226, 232, 240, 0.45)" : "rgba(203, 213, 225, 0.55)";
      ctx.fillStyle = flash > 0 ? `rgba(14, 165, 233, ${0.22 * flash})` : fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = (partId === "frame_steel" ? 5.5 : partId === "frame_aluminum" ? 3.8 : 3) * scale;
      this.roundRect(ctx, r.x, r.y, r.w, r.h, (partId === "frame_composite" ? 22 : 8) * scale);
      ctx.fill();
      ctx.stroke();
      if (partId === "frame_steel") {
        ctx.fillStyle = "#334155";
        const b = 10 * scale;
        for (const [bx, by] of [
          [r.x + b, r.y + b],
          [r.x + r.w - b, r.y + b],
          [r.x + b, r.y + r.h - b],
          [r.x + r.w - b, r.y + r.h - b]
        ]) {
          ctx.beginPath();
          ctx.arc(bx, by, 4 * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (partId === "frame_aluminum") {
        ctx.strokeStyle = "rgba(71, 85, 105, 0.45)";
        ctx.lineWidth = 1.5 * scale;
        this.roundRect(ctx, r.x + 6 * scale, r.y + 6 * scale, r.w - 12 * scale, r.h - 12 * scale, 5 * scale);
        ctx.stroke();
      } else {
        ctx.strokeStyle = "rgba(37, 99, 235, 0.35)";
        ctx.lineWidth = 1.5 * scale;
        ctx.setLineDash([8 * scale, 4 * scale]);
        this.roundRect(ctx, r.x + 7 * scale, r.y + 7 * scale, r.w - 14 * scale, r.h - 14 * scale, 16 * scale);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
    drawCollectorComponent(ctx, r, partId, selected, warped, scale) {
      const flash = this.swapFlash.collector ?? 0;
      ctx.save();
      if (warped) ctx.translate(Math.sin(this.time * 42) * 3 * scale, 0);
      const cx = r.x + r.w * 0.5;
      const cy = r.y + r.h * 0.5;
      if (selected || flash > 0) {
        ctx.fillStyle = selected ? "rgba(2, 132, 199, 0.12)" : `rgba(14, 165, 233, ${0.25 * flash})`;
        ctx.strokeStyle = "#0284c7";
        ctx.lineWidth = 2 * scale;
        this.roundRect(ctx, r.x - 5 * scale, r.y - 5 * scale, r.w + 10 * scale, r.h + 10 * scale, 10 * scale);
        ctx.fill();
        ctx.stroke();
      }
      if (partId === "collector_absorber") {
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = warped ? "#dc2626" : "#0f172a";
        ctx.lineWidth = 2.5 * scale;
        this.roundRect(ctx, r.x + 8 * scale, r.y + 8 * scale, r.w - 16 * scale, r.h - 16 * scale, 6 * scale);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 1.5 * scale;
        for (let i = 1; i <= 5; i++) {
          const ly = r.y + 8 * scale + (r.h - 16 * scale) / 6 * i;
          ctx.beginPath();
          ctx.moveTo(r.x + 14 * scale, ly);
          ctx.lineTo(r.x + r.w - 14 * scale, ly);
          ctx.stroke();
        }
      } else if (partId === "collector_fresnel") {
        ctx.fillStyle = "rgba(186, 230, 253, 0.85)";
        ctx.strokeStyle = warped ? "#dc2626" : "#0284c7";
        ctx.lineWidth = 2.5 * scale;
        this.roundRect(ctx, r.x + 8 * scale, r.y + 8 * scale, r.w - 16 * scale, r.h - 16 * scale, 10 * scale);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "rgba(2, 132, 199, 0.55)";
        ctx.lineWidth = 1.6 * scale;
        for (let rad = 12; rad <= 48; rad += 11) {
          ctx.beginPath();
          ctx.arc(cx, cy, rad * scale, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.arc(cx, cy, 5 * scale, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const rad = Math.min(r.w, r.h) * 0.44;
        const g = ctx.createRadialGradient(cx - rad * 0.25, cy - rad * 0.25, 4, cx, cy, rad);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.55, "#bae6fd");
        g.addColorStop(1, "#0369a1");
        ctx.fillStyle = g;
        ctx.strokeStyle = warped ? "#dc2626" : "#0c4a6e";
        ctx.lineWidth = 3.2 * scale;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2 * scale;
        for (let a = 0; a < 3; a++) {
          const ang = a * Math.PI * 2 / 3 + Math.PI / 6;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
          ctx.lineTo(cx, cy);
          ctx.stroke();
        }
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.arc(cx, cy, 7 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      if (warped) {
        this.drawWarpBadge(ctx, cx, cy, scale);
      }
      ctx.restore();
    }
    drawChamberComponent(ctx, r, partId, selected, warped, scale, simRun) {
      const flash = this.swapFlash.chamber ?? 0;
      ctx.save();
      if (warped) ctx.translate(Math.sin(this.time * 45) * 3.5 * scale, 0);
      const cx = r.x + r.w * 0.5;
      const cy = r.y + r.h * 0.5;
      if (selected || flash > 0) {
        ctx.fillStyle = selected ? "rgba(2, 132, 199, 0.12)" : `rgba(14, 165, 233, ${0.25 * flash})`;
        ctx.strokeStyle = "#0284c7";
        ctx.lineWidth = 2 * scale;
        this.roundRect(ctx, r.x - 5 * scale, r.y - 5 * scale, r.w + 10 * scale, r.h + 10 * scale, 10 * scale);
        ctx.fill();
        ctx.stroke();
      }
      const rad = Math.min(r.w, r.h) * 0.42;
      const outerColor = partId === "chamber_copper" ? "#b45309" : partId === "chamber_steel" ? "#64748b" : "#f59e0b";
      const fillColor = partId === "chamber_copper" ? "#fed7aa" : partId === "chamber_steel" ? "#e2e8f0" : "#fef3c7";
      ctx.fillStyle = fillColor;
      ctx.strokeStyle = warped ? "#dc2626" : outerColor;
      ctx.lineWidth = (partId === "chamber_polymer" ? 2.5 : 4.2) * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const heatMix = simRun.active ? Math.min(1, (simRun.currentTemp - 30) / 130) : 0.15;
      ctx.fillStyle = heatMix > 0.6 ? "rgba(251, 146, 60, 0.55)" : "rgba(56, 189, 248, 0.55)";
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(cx, cy, 8 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, cy, 4 * scale, 0, Math.PI * 2);
      ctx.fill();
      if (warped) {
        this.drawWarpBadge(ctx, cx, cy, scale);
      }
      ctx.restore();
    }
    drawCondenserComponent(ctx, r, partId, selected, warped, scale, simRun) {
      const flash = this.swapFlash.condenser ?? 0;
      ctx.save();
      if (warped) ctx.translate(Math.sin(this.time * 40) * 3 * scale, 0);
      const cx = r.x + r.w * 0.5;
      const cy = r.y + r.h * 0.5;
      if (selected || flash > 0) {
        ctx.fillStyle = selected ? "rgba(2, 132, 199, 0.12)" : `rgba(14, 165, 233, ${0.25 * flash})`;
        ctx.strokeStyle = "#0284c7";
        ctx.lineWidth = 2 * scale;
        this.roundRect(ctx, r.x - 5 * scale, r.y - 5 * scale, r.w + 10 * scale, r.h + 10 * scale, 10 * scale);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(241, 245, 249, 0.85)";
      ctx.strokeStyle = warped ? "#dc2626" : "#64748b";
      ctx.lineWidth = 1.8 * scale;
      this.roundRect(ctx, r.x + 8 * scale, r.y + 10 * scale, r.w - 16 * scale, r.h - 20 * scale, 8 * scale);
      ctx.fill();
      ctx.stroke();
      const coilColor = partId === "condenser_copper" ? "#c2410c" : partId === "condenser_aluminum" ? "#475569" : "#0d9488";
      ctx.strokeStyle = warped ? "#dc2626" : coilColor;
      ctx.lineWidth = (partId === "condenser_copper" ? 5.2 : 4) * scale;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const left = r.x + 22 * scale;
      const right = r.x + r.w - 22 * scale;
      const top = r.y + 24 * scale;
      const stepY = (r.h - 48 * scale) / 4;
      ctx.beginPath();
      ctx.moveTo(left, top);
      for (let i = 0; i < 4; i++) {
        const y1 = top + i * stepY;
        const y2 = y1 + stepY;
        const targetX = i % 2 === 0 ? right : left;
        ctx.lineTo(targetX, y1);
        ctx.lineTo(targetX, y2);
      }
      ctx.lineTo(right, top + 4 * stepY);
      ctx.stroke();
      if (partId === "condenser_aluminum") {
        ctx.strokeStyle = "rgba(100, 116, 139, 0.55)";
        ctx.lineWidth = 1.4 * scale;
        for (let x = left + 12 * scale; x < right - 6 * scale; x += 12 * scale) {
          ctx.beginPath();
          ctx.moveTo(x, top - 4 * scale);
          ctx.lineTo(x, top + 4 * stepY + 4 * scale);
          ctx.stroke();
        }
      }
      if (simRun.active) {
        ctx.strokeStyle = "rgba(14, 165, 233, 0.65)";
        ctx.lineWidth = 2 * scale;
        ctx.setLineDash([4 * scale, 8 * scale]);
        ctx.lineDashOffset = -this.time * 40;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (warped) {
        this.drawWarpBadge(ctx, cx, cy, scale);
      }
      ctx.restore();
    }
    drawCleanWaterOutput(ctx, x, y, scale, outputLhr, simRun) {
      ctx.save();
      const w = 16 * scale;
      const h = 34 * scale;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 1.8 * scale;
      this.roundRect(ctx, x - w * 0.5, y - h * 0.5, w, h, 4 * scale);
      ctx.fill();
      ctx.stroke();
      const fillPct = simRun.active ? Math.min(0.9, 0.2 + simRun.progress * 0.7) : Math.min(0.85, outputLhr / 10);
      ctx.fillStyle = "#38bdf8";
      const fh = (h - 4 * scale) * fillPct;
      ctx.fillRect(x - w * 0.5 + 2 * scale, y + h * 0.5 - fh - 2 * scale, w - 4 * scale, fh);
      ctx.restore();
    }
    drawWarpBadge(ctx, x, y, scale) {
      ctx.save();
      ctx.fillStyle = "#dc2626";
      this.roundRect(ctx, x - 34 * scale, y - 12 * scale, 68 * scale, 24 * scale, 6 * scale);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${Math.max(10, Math.round(11 * scale))}px "ChakraPetch", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("WARPED!", x, y + 1);
      ctx.restore();
    }
    drawCalloutTag(ctx, x, y, label, selected, warped, scale) {
      ctx.save();
      const fontSize = Math.max(10, Math.round(11.5 * scale));
      ctx.font = `700 ${fontSize}px "ChakraPetch", sans-serif`;
      const tw = ctx.measureText(label).width;
      const pw = tw + 16 * scale;
      const ph = 20 * scale;
      ctx.fillStyle = warped ? "#fee2e2" : selected ? "#0284c7" : "#ffffff";
      ctx.strokeStyle = warped ? "#dc2626" : selected ? "#0369a1" : "#94a3b8";
      ctx.lineWidth = 1.4;
      this.roundRect(ctx, x - pw * 0.5, y - ph * 0.5, pw, ph, 6 * scale);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = warped ? "#b91c1c" : selected ? "#ffffff" : "#1e293b";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x, y + 0.5);
      ctx.restore();
    }
    drawBalanceFulcrum(ctx, cx, cy, scale, evaluation) {
      ctx.save();
      const beamHalf = 128 * scale;
      const angle = this.smoothTilt * 0.22;
      ctx.fillStyle = "rgba(255, 253, 247, 0.86)";
      ctx.strokeStyle = "rgba(30, 64, 108, 0.22)";
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, cx - 188 * scale, cy - 34 * scale, 376 * scale, 64 * scale, 10 * scale);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#1e406c";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 4 * scale);
      ctx.lineTo(cx - 12 * scale, cy + 16 * scale);
      ctx.lineTo(cx + 12 * scale, cy + 16 * scale);
      ctx.closePath();
      ctx.fill();
      const lx = cx - Math.cos(angle) * beamHalf;
      const ly = cy - 4 * scale - Math.sin(angle) * beamHalf;
      const rx = cx + Math.cos(angle) * beamHalf;
      const ry = cy - 4 * scale + Math.sin(angle) * beamHalf;
      ctx.strokeStyle = evaluation.allPassed ? "#15803d" : "#1e406c";
      ctx.lineWidth = 3.5 * scale;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(rx, ry);
      ctx.stroke();
      ctx.fillStyle = evaluation.costPass && evaluation.weightPass ? "#16a34a" : "#dc2626";
      ctx.beginPath();
      ctx.arc(lx, ly, 6 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = evaluation.outputPass && evaluation.safetyPass && evaluation.thermalPass ? "#16a34a" : "#dc2626";
      ctx.beginPath();
      ctx.arc(rx, ry, 6 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `700 ${Math.max(10, Math.round(10.5 * scale))}px "ChakraPetch", sans-serif`;
      ctx.fillStyle = "#334155";
      ctx.textAlign = "center";
      ctx.fillText("COST & WEIGHT", lx, ly - 12 * scale);
      ctx.fillText("OUTPUT & SAFETY", rx, ry - 12 * scale);
      ctx.font = `700 ${Math.max(9.5, Math.round(10 * scale))}px "SpaceMono", monospace`;
      ctx.fillStyle = evaluation.allPassed ? "#15803d" : "#475569";
      const balanceMsg = Math.abs(this.smoothTilt) < 0.22 ? "FULCRUM BALANCED" : this.smoothTilt < 0 ? "HEAVY / OVERBUILT" : "LIGHT / LOW MARGIN";
      ctx.fillText(balanceMsg, cx, cy + 25 * scale);
      ctx.restore();
    }
    drawParticles(ctx) {
      ctx.save();
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        if (p.kind === "bubble") {
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
          ctx.fillStyle = `rgba(186, 230, 253, ${alpha * 0.45})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (p.kind === "droplet") {
          ctx.fillStyle = `rgba(14, 165, 233, ${alpha * 0.9})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === "spark") {
          ctx.fillStyle = `rgba(239, 68, 68, ${alpha})`;
          ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
        }
      }
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      const rad = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }
  };

  // src/simulation.ts
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function evaluatePrototype(loadout, sprint) {
    const collector = getComponentById(loadout.collector);
    const chamber = getComponentById(loadout.chamber);
    const condenser = getComponentById(loadout.condenser);
    const frame = getComponentById(loadout.frame);
    const parts = [collector, chamber, condenser, frame];
    const totalCost = parts.reduce((sum, p) => sum + p.cost, 0);
    const totalWeight = Math.round(parts.reduce((sum, p) => sum + p.weight, 0) * 10) / 10;
    const totalOutput = Math.round(parts.reduce((sum, p) => sum + p.output, 0) * 10) / 10;
    const peakTemp = (collector.thermalLoad ?? 85) + sprint.ambientBoostC;
    const minMaxTemp = Math.min(...parts.map((p) => p.maxTemp));
    const thermalMargin = minMaxTemp - peakTemp;
    const avgDurability = parts.reduce((sum, p) => sum + p.durability, 0) / parts.length;
    const marginBonus = clamp(thermalMargin / 40, -0.8, 0.8) * 0.45;
    const rawSF = avgDurability / 58 + marginBonus;
    const safetyFactor = Math.round(clamp(rawSF, 0.5, 2.5) * 100) / 100;
    const { constraints, weights } = sprint;
    const costPass = totalCost <= constraints.maxCost;
    const weightPass = totalWeight <= constraints.maxWeight;
    const outputPass = totalOutput >= constraints.minOutput;
    const safetyPass = safetyFactor >= constraints.minSafetyFactor;
    const failingSubsystems = [];
    const diagnostics = [];
    for (const part of parts) {
      if (part.maxTemp < peakTemp) {
        failingSubsystems.push(part.subsystem);
        const subMeta = getSubsystemMeta(part.subsystem);
        const overheatBy = peakTemp - part.maxTemp;
        diagnostics.push({
          severity: "critical",
          category: "thermal",
          partId: part.id,
          subsystem: part.subsystem,
          what: `${part.name} warped at ${part.maxTemp}\xB0C (chamber reached ${peakTemp}\xB0C)`,
          why: `Your ${collector.shortName} + Sprint ${sprint.id} sun cycles drove heat ${overheatBy}\xB0C above the ${part.shortName}'s safe thermal limit (${part.maxTemp}\xB0C).`,
          howToIterate: `Swap the ${subMeta.shortLabel} to a metal or higher-temp part rated above ${peakTemp}\xB0C\u2014or switch to a cooler Solar Collector.`
        });
      }
    }
    const thermalPass = failingSubsystems.length === 0;
    if (!weightPass) {
      const overKg = (totalWeight - constraints.maxWeight).toFixed(1);
      const heaviest = [...parts].sort((a, b) => b.weight - a.weight)[0];
      diagnostics.push({
        severity: "critical",
        category: "weight",
        subsystem: heaviest.subsystem,
        what: `Prototype is ${overKg} kg over the ${constraints.maxWeight.toFixed(1)} kg limit`,
        why: `Total weight is ${totalWeight.toFixed(1)} kg. The ${heaviest.name} alone adds ${heaviest.weight.toFixed(1)} kg.`,
        howToIterate: `Swap heavy metal parts (like ${heaviest.shortName}) for lighter alloys or composites\u2014while keeping heat-resistant metal where temperatures peak.`
      });
    }
    if (!costPass) {
      const overUsd = totalCost - constraints.maxCost;
      const priciest = [...parts].sort((a, b) => b.cost - a.cost)[0];
      diagnostics.push({
        severity: "critical",
        category: "cost",
        subsystem: priciest.subsystem,
        what: `Unit cost is $${overUsd} over the $${constraints.maxCost} budget`,
        why: `Total parts cost $${totalCost}. ${priciest.name} ($${priciest.cost}) is the biggest budget driver.`,
        howToIterate: `Replace ${priciest.shortName} with a mid-tier component that still meets output and heat requirements.`
      });
    }
    if (!outputPass) {
      const shortL = (constraints.minOutput - totalOutput).toFixed(1);
      diagnostics.push({
        severity: "critical",
        category: "output",
        subsystem: "collector",
        what: `Clean-water output (${totalOutput.toFixed(1)} L/hr) is ${shortL} L/hr below target`,
        why: `Stakeholders require at least ${constraints.minOutput.toFixed(1)} L/hr to supply drinking water reliably.`,
        howToIterate: `Upgrade your Solar Collector (like Fresnel Lens) or Condenser Coil (like Aluminum Finned Tube) to boost steam-to-water flow.`
      });
    }
    if (!safetyPass) {
      diagnostics.push({
        severity: "critical",
        category: "safety",
        what: `Safety Factor (${safetyFactor.toFixed(2)}\xD7) is below the ${constraints.minSafetyFactor.toFixed(2)}\xD7 minimum`,
        why: `Low durability parts or tight thermal margins leave too little cushion against months of sun and handling.`,
        howToIterate: `Use higher-durability alloys (like Stainless Steel or Aluminum Finned Tube) to widen your thermal and structural margin.`
      });
    }
    const costScore = Math.round(
      clamp(100 - (totalCost - 160) / Math.max(80, constraints.maxCost - 140) * 55, 10, 100)
    );
    const weightScore = Math.round(
      clamp(100 - (totalWeight - 6) / Math.max(4.5, constraints.maxWeight - 5.5) * 55, 10, 100)
    );
    const outputScore = Math.round(
      clamp(totalOutput / (constraints.minOutput * 1.25) * 100, 10, 100)
    );
    const safetyScore = Math.round(
      clamp(
        thermalPass ? safetyFactor / (constraints.minSafetyFactor * 1.3) * 100 : Math.min(35, safetyFactor / constraints.minSafetyFactor * 50),
        5,
        100
      )
    );
    const matrixRows = [
      {
        key: "cost",
        label: "Cost Budget",
        weightPct: weights.cost,
        rawScore: costScore,
        weightedScore: Math.round(costScore * weights.cost / 100),
        passing: costPass,
        displayValue: `$${totalCost}`,
        targetValue: `<= $${constraints.maxCost}`
      },
      {
        key: "weight",
        label: "Carry Weight",
        weightPct: weights.weight,
        rawScore: weightScore,
        weightedScore: Math.round(weightScore * weights.weight / 100),
        passing: weightPass,
        displayValue: `${totalWeight.toFixed(1)} kg`,
        targetValue: `<= ${constraints.maxWeight.toFixed(1)} kg`
      },
      {
        key: "safety",
        label: "Safety Factor",
        weightPct: weights.safety,
        rawScore: safetyScore,
        weightedScore: Math.round(safetyScore * weights.safety / 100),
        passing: safetyPass && thermalPass,
        displayValue: `${safetyFactor.toFixed(2)}\xD7`,
        targetValue: `>= ${constraints.minSafetyFactor.toFixed(2)}\xD7`
      },
      {
        key: "output",
        label: "Water Output",
        weightPct: weights.output,
        rawScore: outputScore,
        weightedScore: Math.round(outputScore * weights.output / 100),
        passing: outputPass,
        displayValue: `${totalOutput.toFixed(1)} L/hr`,
        targetValue: `>= ${constraints.minOutput.toFixed(1)} L/hr`
      }
    ];
    const matrixScore = clamp(
      matrixRows.reduce((sum, r) => sum + r.weightedScore, 0),
      0,
      100
    );
    const efficiencyPan = (costScore + weightScore) / 2;
    const strengthPan = (outputScore + safetyScore) / 2;
    const balanceTilt = clamp((efficiencyPan - strengthPan) / 65, -1, 1);
    const allPassed = costPass && weightPass && outputPass && safetyPass && thermalPass;
    return {
      totalCost,
      totalWeight,
      totalOutput,
      peakTemp,
      minMaxTemp,
      thermalMargin,
      safetyFactor,
      matrixScore,
      balanceTilt,
      costPass,
      weightPass,
      outputPass,
      safetyPass,
      thermalPass,
      allPassed,
      failingSubsystems,
      diagnostics,
      matrixRows
    };
  }

  // src/ui.ts
  function el(id) {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing DOM element #${id}`);
    return node;
  }
  var GameUI = class {
    cb;
    // Overlays
    titleOverlay = el("title-overlay");
    hudRoot = el("hud-root");
    conceptModal = el("concept-modal");
    resultModal = el("result-modal");
    glossaryModal = el("glossary-modal");
    signoffOverlay = el("signoff-overlay");
    // Title controls
    btnStart = el("btn-start");
    btnContinue = el("btn-continue");
    titleHint = el("title-input-hint");
    // Top bar & constraints
    sprintBadge = el("sprint-badge");
    sprintTitle = el("sprint-title");
    sprintBrief = el("sprint-brief");
    iterCounter = el("iter-counter");
    audioIcon = el("audio-icon");
    audioLabel = el("audio-label");
    pillCost = el("pill-cost");
    pillWeight = el("pill-weight");
    pillOutput = el("pill-output");
    pillSafety = el("pill-safety");
    valCost = el("val-cost");
    valWeight = el("val-weight");
    valOutput = el("val-output");
    valSafety = el("val-safety");
    valMatrix = el("val-matrix");
    // Tutorial
    tutorialBanner = el("tutorial-banner");
    tutStepTag = el("tut-step-tag");
    tutTitle = el("tut-title");
    tutBody = el("tut-body");
    btnTutNext = el("btn-tut-next");
    // Telemetry strip
    telemetryStrip = el("telemetry-strip");
    telePhase = el("tele-phase");
    teleTemp = el("tele-temp");
    teleProgress = el("tele-progress");
    telePeak = el("tele-peak");
    teleMargin = el("tele-margin");
    teleFlow = el("tele-flow");
    // Action bar
    btnRunTest = el("btn-run-test");
    slotButtons;
    // Inspector tabs & panes
    tabButtons;
    paneParts = el("pane-parts");
    paneMatrix = el("pane-matrix");
    paneReport = el("pane-report");
    paneSlotTitle = el("pane-slot-title");
    paneSlotDesc = el("pane-slot-desc");
    partsList = el("parts-list");
    balanceSummary = el("balance-summary");
    matrixRows = el("matrix-rows");
    reportContent = el("report-content");
    // Concept modal
    conceptKicker = el("concept-kicker");
    conceptTitle = el("concept-title");
    conceptBody = el("concept-body");
    conceptRealWorld = el("concept-realworld");
    // Result modal
    resultStamp = el("result-stamp");
    resultTitle = el("result-title");
    resultSummary = el("result-summary");
    resultFindings = el("result-findings");
    btnResultAction = el("btn-result-action");
    lastResultPassed = false;
    // Glossary & Signoff
    glossaryList = el("glossary-list");
    signoffStats = el("signoff-stats");
    signoffParts = el("signoff-parts");
    constructor(callbacks) {
      this.cb = callbacks;
      this.slotButtons = Array.from(document.querySelectorAll(".slot-pill"));
      this.tabButtons = Array.from(document.querySelectorAll(".panel-tab"));
      this.bindEvents();
      this.updateDeviceCopy();
    }
    updateDeviceCopy() {
      const coarse = window.matchMedia?.("(pointer: coarse)").matches;
      this.titleHint.textContent = coarse ? "Tap components on the blueprint bench to build & test your purifier" : "Click components on the blueprint bench (or press 1\u20134) to build & test your purifier";
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.cb.onStartNew());
      this.btnContinue.addEventListener("click", () => this.cb.onContinueSaved());
      el("btn-replay").addEventListener("click", () => this.cb.onReplay());
      el("btn-audio").addEventListener("click", () => this.cb.onToggleAudio());
      el("btn-glossary").addEventListener("click", () => this.openGlossary());
      el("btn-glossary-close").addEventListener("click", () => this.closeGlossary());
      this.btnRunTest.addEventListener("click", () => this.cb.onRunTest());
      el("btn-tut-skip").addEventListener("click", () => this.cb.onSkipTutorial());
      this.btnTutNext.addEventListener("click", () => this.cb.onNextTutorial());
      el("btn-concept-ok").addEventListener("click", () => this.cb.onDismissConcept());
      this.btnResultAction.addEventListener("click", () => {
        if (this.lastResultPassed) {
          this.cb.onAdvanceSprint();
        } else {
          this.cb.onDismissResult();
        }
      });
      for (const btn of this.slotButtons) {
        btn.addEventListener("click", () => {
          const slot = btn.dataset.slot;
          if (slot) this.cb.onSelectSlot(slot);
        });
      }
      for (const btn of this.tabButtons) {
        btn.addEventListener("click", () => {
          const tab = btn.dataset.tab;
          if (tab) this.cb.onSelectTab(tab);
        });
      }
    }
    setHasSavedGame(hasSave, sprintNumber) {
      if (hasSave) {
        this.btnContinue.classList.remove("hidden");
        this.btnContinue.textContent = `Resume Sprint ${sprintNumber}`;
      } else {
        this.btnContinue.classList.add("hidden");
      }
    }
    showTitle() {
      this.titleOverlay.classList.remove("hidden");
      this.hudRoot.classList.add("hidden");
      this.signoffOverlay.classList.add("hidden");
      this.conceptModal.classList.add("hidden");
      this.resultModal.classList.add("hidden");
    }
    showGameplay() {
      this.titleOverlay.classList.add("hidden");
      this.hudRoot.classList.remove("hidden");
      this.signoffOverlay.classList.add("hidden");
    }
    setAudioMuted(muted) {
      this.audioIcon.textContent = muted ? "\u2715" : "\u266A";
      this.audioLabel.textContent = muted ? "Muted" : "Sound On";
    }
    setActiveTab(tab) {
      for (const btn of this.tabButtons) {
        const active = btn.dataset.tab === tab;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", String(active));
      }
      this.paneParts.classList.toggle("active", tab === "parts");
      this.paneMatrix.classList.toggle("active", tab === "matrix");
      this.paneReport.classList.toggle("active", tab === "report");
    }
    renderHUD(sprint, loadout, selectedSlot, evaluation, sprintIterations, isTesting) {
      this.sprintBadge.textContent = sprint.badge;
      this.sprintTitle.textContent = sprint.title;
      this.sprintBrief.textContent = sprint.brief;
      this.iterCounter.textContent = `Tests: ${sprintIterations}`;
      this.valCost.textContent = `$${evaluation.totalCost} / $${sprint.constraints.maxCost}`;
      this.pillCost.className = `constraint-pill ${evaluation.costPass ? "pass" : "fail"}`;
      this.valWeight.textContent = `${evaluation.totalWeight.toFixed(1)} / ${sprint.constraints.maxWeight.toFixed(1)} kg`;
      this.pillWeight.className = `constraint-pill ${evaluation.weightPass ? "pass" : "fail"}`;
      this.valOutput.textContent = `${evaluation.totalOutput.toFixed(1)} / ${sprint.constraints.minOutput.toFixed(1)} L/hr`;
      this.pillOutput.className = `constraint-pill ${evaluation.outputPass ? "pass" : "fail"}`;
      const sfPass = evaluation.safetyPass && evaluation.thermalPass;
      this.valSafety.textContent = `${evaluation.safetyFactor.toFixed(2)} / ${sprint.constraints.minSafetyFactor.toFixed(2)}\xD7`;
      this.pillSafety.className = `constraint-pill ${sfPass ? "pass" : "fail"}`;
      this.valMatrix.textContent = `${evaluation.matrixScore} / 100`;
      for (const btn of this.slotButtons) {
        const slot = btn.dataset.slot;
        btn.classList.toggle("active", slot === selectedSlot);
        btn.classList.toggle("warn", evaluation.failingSubsystems.includes(slot));
      }
      this.btnRunTest.disabled = isTesting;
      this.btnRunTest.textContent = isTesting ? "Testing Chamber..." : "\u25B6 Run Thermal Test";
      this.renderPartsPane(selectedSlot, loadout, evaluation);
      this.renderMatrixPane(sprint, evaluation);
    }
    renderPartsPane(selectedSlot, loadout, evaluation) {
      const meta = getSubsystemMeta(selectedSlot);
      this.paneSlotTitle.textContent = meta.label;
      this.paneSlotDesc.textContent = meta.description;
      const options = getComponentsForSubsystem(selectedSlot);
      const currentId = loadout[selectedSlot];
      this.partsList.innerHTML = "";
      for (const opt of options) {
        const isSelected = opt.id === currentId;
        const thermalRisk = opt.maxTemp < evaluation.peakTemp;
        const card = document.createElement("button");
        card.type = "button";
        card.className = `part-card${isSelected ? " selected" : ""}${thermalRisk ? " thermal-risk" : ""}`;
        card.innerHTML = `
        <div class="part-card-head">
          <span class="part-name">${opt.name}</span>
          <span class="part-tag">${isSelected ? "INSTALLED" : opt.materialTag}</span>
        </div>
        <div class="part-stats">
          <div class="p-stat">
            <span class="p-stat-k">Cost</span>
            <span class="p-stat-v">$${opt.cost}</span>
          </div>
          <div class="p-stat">
            <span class="p-stat-k">Weight</span>
            <span class="p-stat-v">${opt.weight.toFixed(1)}kg</span>
          </div>
          <div class="p-stat">
            <span class="p-stat-k">Max \xB0C</span>
            <span class="p-stat-v${thermalRisk ? " danger" : ""}">${opt.maxTemp}\xB0C</span>
          </div>
          <div class="p-stat">
            <span class="p-stat-k">Output</span>
            <span class="p-stat-v">+${opt.output.toFixed(1)}L</span>
          </div>
        </div>
        <p class="part-tradeoff">${opt.tradeoff}</p>
      `;
        card.addEventListener("click", () => this.cb.onSelectPart(selectedSlot, opt.id));
        this.partsList.appendChild(card);
      }
    }
    renderMatrixPane(sprint, evaluation) {
      const tiltWord = Math.abs(evaluation.balanceTilt) < 0.22 ? "Balanced Fulcrum" : evaluation.balanceTilt < 0 ? "Leaning Heavy / Overbuilt" : "Leaning Light / Low Safety Margin";
      this.balanceSummary.innerHTML = `
      <strong>Fulcrum Status:</strong> ${tiltWord} \u2022
      <strong>Weighted Total:</strong> ${evaluation.matrixScore}/100<br>
      <span style="font-size:12px;color:#475569;">${sprint.stakeholderNote}</span>
    `;
      this.matrixRows.innerHTML = "";
      for (const row of evaluation.matrixRows) {
        const barColor = row.passing ? "#16a34a" : "#dc2626";
        const div = document.createElement("div");
        div.className = "matrix-row";
        div.innerHTML = `
        <div class="matrix-row-top">
          <span>${row.label}</span>
          <span class="matrix-weight">Weight ${row.weightPct}% \u2022 +${row.weightedScore} pts</span>
        </div>
        <div class="matrix-bar-bg">
          <div class="matrix-bar-fg" style="width:${row.rawScore}%;background:${barColor};"></div>
        </div>
        <div class="matrix-row-sub">
          <span>Current: ${row.displayValue}</span>
          <span>Target: ${row.targetValue}</span>
        </div>
      `;
        this.matrixRows.appendChild(div);
      }
    }
    renderTelemetryStrip(simRun, evaluation) {
      if (!simRun.active) {
        this.telemetryStrip.classList.add("hidden");
        return;
      }
      this.tutorialBanner.classList.add("hidden");
      this.telemetryStrip.classList.remove("hidden");
      this.telePhase.textContent = `THERMAL STRESS CHAMBER \u2014 MONTH ${simRun.currentMonth} / 6`;
      this.teleTemp.textContent = `${Math.round(simRun.currentTemp)}\xB0C`;
      this.teleProgress.style.width = `${Math.round(simRun.progress * 100)}%`;
      this.telePeak.textContent = `${evaluation.peakTemp}\xB0C`;
      this.teleMargin.textContent = evaluation.thermalMargin >= 0 ? `+${evaluation.thermalMargin}\xB0C OK` : `${evaluation.thermalMargin}\xB0C WARP!`;
      this.teleFlow.textContent = `${evaluation.totalOutput.toFixed(1)} L/hr`;
    }
    renderTutorial(stepIndex) {
      if (stepIndex === null || stepIndex >= TUTORIAL_STEPS.length) {
        this.tutorialBanner.classList.add("hidden");
        return;
      }
      const step = TUTORIAL_STEPS[stepIndex];
      this.tutorialBanner.classList.remove("hidden");
      this.tutStepTag.textContent = `GUIDE ${stepIndex + 1}/${TUTORIAL_STEPS.length}`;
      this.tutTitle.textContent = step.title;
      this.tutBody.textContent = step.body;
      this.btnTutNext.classList.toggle("hidden", step.requireAction !== "check_constraints");
    }
    showConceptModal(conceptId) {
      const def = CONCEPTS[conceptId];
      this.conceptKicker.textContent = def.kicker;
      this.conceptTitle.textContent = def.title;
      this.conceptBody.textContent = def.plainDefinition;
      this.conceptRealWorld.textContent = def.realWorldConnection;
      this.conceptModal.classList.remove("hidden");
    }
    hideConceptModal() {
      this.conceptModal.classList.add("hidden");
    }
    showTestResult(sprint, evaluation, isFinalSprint) {
      this.lastResultPassed = evaluation.allPassed;
      this.resultStamp.textContent = evaluation.allPassed ? `SPRINT ${sprint.id} PASSED!` : "FAILURE TELEMETRY REPORT";
      this.resultStamp.className = `result-stamp${evaluation.allPassed ? " passed" : ""}`;
      if (evaluation.allPassed) {
        this.resultTitle.textContent = isFinalSprint ? "All Stakeholder Requirements Satisfied!" : `Sprint ${sprint.id} Prototype Verified!`;
        this.resultSummary.textContent = `Your purifier survived 6 months of simulated solar heat (${evaluation.peakTemp}\xB0C peak) with a ${evaluation.safetyFactor.toFixed(2)}\xD7 Safety Factor and ${evaluation.matrixScore}/100 Decision Matrix score.`;
        this.btnResultAction.textContent = isFinalSprint ? "View Stakeholder Sign-Off" : `Advance to Sprint ${sprint.id + 1} \u2192`;
      } else {
        const count = evaluation.diagnostics.length;
        this.resultTitle.textContent = count === 1 ? "1 Engineering Issue Found" : `${count} Engineering Issues Found`;
        this.resultSummary.textContent = "Great data! Review the telemetry below to see what failed, why it happened, and which part swap will fix it.";
        this.btnResultAction.textContent = "Refine Prototype";
      }
      const html = this.buildFindingsHtml(evaluation);
      this.resultFindings.innerHTML = html;
      this.reportContent.innerHTML = html;
      this.resultModal.classList.remove("hidden");
    }
    hideResultModal() {
      this.resultModal.classList.add("hidden");
    }
    buildFindingsHtml(evaluation) {
      if (evaluation.allPassed) {
        return `
        <div class="finding-card pass-card">
          <div class="finding-what">\u2713 Zero Thermal Failures \u2022 All Constraints Met</div>
          <div class="finding-why">
            Cost: $${evaluation.totalCost} | Weight: ${evaluation.totalWeight.toFixed(1)} kg |
            Output: ${evaluation.totalOutput.toFixed(1)} L/hr | Safety Factor: ${evaluation.safetyFactor.toFixed(2)}\xD7
          </div>
          <div class="finding-tip">
            Peak chamber temperature (${evaluation.peakTemp}\xB0C) stayed safely below your lowest-rated part (${evaluation.minMaxTemp}\xB0C).
          </div>
        </div>
      `;
      }
      return evaluation.diagnostics.map(
        (d) => `
        <div class="finding-card">
          <div class="finding-what">\u26A0 ${d.what}</div>
          <div class="finding-why"><strong>Why:</strong> ${d.why}</div>
          <div class="finding-tip"><strong>How to Iterate:</strong> ${d.howToIterate}</div>
        </div>
      `
      ).join("");
    }
    openGlossary() {
      this.glossaryList.innerHTML = Object.values(CONCEPTS).map(
        (c) => `
        <div class="glossary-item">
          <h4>${c.title}</h4>
          <p>${c.plainDefinition}</p>
        </div>
      `
      ).join("");
      this.glossaryModal.classList.remove("hidden");
    }
    closeGlossary() {
      this.glossaryModal.classList.add("hidden");
    }
    showSignOff(loadout, evaluation, totalIterations) {
      this.hudRoot.classList.add("hidden");
      this.resultModal.classList.add("hidden");
      this.conceptModal.classList.add("hidden");
      this.signoffStats.innerHTML = `
      <div class="so-stat"><span>Final Unit Cost</span><strong>$${evaluation.totalCost}</strong></div>
      <div class="so-stat"><span>Carry Weight</span><strong>${evaluation.totalWeight.toFixed(1)} kg</strong></div>
      <div class="so-stat"><span>Clean Water Output</span><strong>${evaluation.totalOutput.toFixed(1)} L/hr</strong></div>
      <div class="so-stat"><span>Safety Factor / Score</span><strong>${evaluation.safetyFactor.toFixed(2)}\xD7 (${evaluation.matrixScore}/100)</strong></div>
    `;
      const partLines = SUBSYSTEMS.map((s) => {
        const part = getComponentById(loadout[s.id]);
        return `<div><strong>${s.label}:</strong> ${part.name} ($${part.cost}, ${part.weight.toFixed(1)} kg)</div>`;
      }).join("");
      this.signoffParts.innerHTML = `
      <div style="margin-bottom:6px;font-family:'ChakraPetch',sans-serif;color:#15803d;">
        Certified Production Bill of Materials (${totalIterations} total test iterations)
      </div>
      ${partLines}
    `;
      this.signoffOverlay.classList.remove("hidden");
    }
    isModalOpen() {
      return !this.conceptModal.classList.contains("hidden") || !this.resultModal.classList.contains("hidden") || !this.glossaryModal.classList.contains("hidden");
    }
  };

  // src/main.ts
  var SAVE_KEY = "solar_purifier_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    sprintIndex: 0,
    loadout: { ...DEFAULT_LOADOUT },
    seenConcepts: [],
    tutorialDone: false,
    totalIterations: 0,
    sprintIterations: [0, 0, 0],
    bestMatrixScore: 0,
    completedRuns: 0
  };
  var SolarPurifierGame = class {
    audio = new GameAudio();
    canvas;
    ui;
    screen = "title";
    sprintIndex = 0;
    loadout = { ...DEFAULT_LOADOUT };
    selectedSlot = "collector";
    activeTab = "parts";
    seenConcepts = /* @__PURE__ */ new Set();
    conceptQueue = [];
    activeConcept = null;
    tutorialStep = 0;
    tutorialDone = false;
    totalIterations = 0;
    sprintIterations = [0, 0, 0];
    bestMatrixScore = 0;
    completedRuns = 0;
    evaluation;
    simRun = {
      active: false,
      elapsed: 0,
      duration: 2.6,
      progress: 0,
      currentMonth: 1,
      currentTemp: 24,
      completed: false
    };
    paused = false;
    lastTs = 0;
    humTimer = 0;
    savedSnapshot = null;
    constructor() {
      const canvasEl = document.getElementById("bench-canvas");
      this.canvas = new BenchCanvas(canvasEl, (slot) => this.handleSelectSlot(slot));
      this.ui = new GameUI({
        onStartNew: () => this.startNewRun(),
        onContinueSaved: () => this.continueSavedRun(),
        onSelectSlot: (slot) => this.handleSelectSlot(slot),
        onSelectPart: (slot, partId) => this.handleSelectPart(slot, partId),
        onSelectTab: (tab) => this.handleSelectTab(tab),
        onRunTest: () => this.startThermalTest(),
        onAdvanceSprint: () => this.advanceSprint(),
        onDismissResult: () => this.dismissResult(),
        onDismissConcept: () => this.dismissConcept(),
        onSkipTutorial: () => this.finishTutorial(),
        onNextTutorial: () => this.advanceTutorialStep(),
        onToggleAudio: () => this.toggleAudio(),
        onReplay: () => this.startNewRun()
      });
      this.evaluation = evaluatePrototype(this.loadout, SPRINTS[0]);
      this.registerWindowHandle();
      this.bindGlobalEvents();
    }
    async init() {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((r) => setTimeout(r, 400))
        ]);
      } catch {
      }
      this.audio.preload().catch(() => {
      });
      this.ui.setAudioMuted(this.audio.isMuted());
      try {
        const raw = await loadState(SAVE_KEY, null);
        if (raw && typeof raw === "object" && Number.isFinite(raw.sprintIndex)) {
          const clampedIdx = Math.max(0, Math.min(SPRINTS.length - 1, raw.sprintIndex));
          this.savedSnapshot = {
            ...structuredClone(DEFAULT_SAVE),
            ...raw,
            sprintIndex: clampedIdx,
            loadout: { ...DEFAULT_LOADOUT, ...raw.loadout ?? {} },
            seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [],
            sprintIterations: Array.isArray(raw.sprintIterations) ? raw.sprintIterations : [0, 0, 0]
          };
          const hasProgress = this.savedSnapshot.sprintIndex > 0 || this.savedSnapshot.totalIterations > 0;
          this.ui.setHasSavedGame(hasProgress, this.savedSnapshot.sprintIndex + 1);
        }
      } catch {
      }
      registerAutoSave(() => this.buildSavePayload(), { intervalMs: 12e3, key: SAVE_KEY });
      this.ui.showTitle();
      this.syncHandle();
      this.lastTs = performance.now();
      requestAnimationFrame((ts) => this.loop(ts));
    }
    bindGlobalEvents() {
      window.addEventListener("resize", () => this.canvas.resize());
      window.addEventListener("keydown", (e) => {
        if (this.screen !== "playing" || this.ui.isModalOpen()) return;
        if (e.key === "1") this.handleSelectSlot("collector");
        else if (e.key === "2") this.handleSelectSlot("chamber");
        else if (e.key === "3") this.handleSelectSlot("condenser");
        else if (e.key === "4") this.handleSelectSlot("frame");
        else if (e.key === "m" || e.key === "M") this.toggleAudio();
        else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.startThermalTest();
        }
      });
    }
    buildSavePayload() {
      return {
        schemaVersion: 1,
        sprintIndex: this.sprintIndex,
        loadout: { ...this.loadout },
        seenConcepts: Array.from(this.seenConcepts),
        tutorialDone: this.tutorialDone,
        totalIterations: this.totalIterations,
        sprintIterations: [...this.sprintIterations],
        bestMatrixScore: this.bestMatrixScore,
        completedRuns: this.completedRuns
      };
    }
    persistProgress() {
      saveState(SAVE_KEY, this.buildSavePayload()).catch(() => {
      });
    }
    startNewRun() {
      this.audio.unlockAndStartBgm();
      this.audio.play("click");
      this.sprintIndex = 0;
      this.loadout = { ...DEFAULT_LOADOUT };
      this.selectedSlot = "collector";
      this.activeTab = "parts";
      this.totalIterations = 0;
      this.sprintIterations = [0, 0, 0];
      this.tutorialDone = false;
      this.tutorialStep = 0;
      this.conceptQueue = [];
      this.activeConcept = null;
      this.simRun.active = false;
      this.screen = "playing";
      deleteState(SAVE_KEY).catch(() => {
      });
      this.recalculate();
      this.ui.showGameplay();
      this.ui.setActiveTab("parts");
      this.ui.renderTutorial(this.tutorialStep);
      this.refreshUI();
    }
    continueSavedRun() {
      if (!this.savedSnapshot) {
        this.startNewRun();
        return;
      }
      this.audio.unlockAndStartBgm();
      this.audio.play("click");
      this.sprintIndex = this.savedSnapshot.sprintIndex;
      this.loadout = { ...this.savedSnapshot.loadout };
      this.seenConcepts = new Set(this.savedSnapshot.seenConcepts);
      this.tutorialDone = this.savedSnapshot.tutorialDone;
      this.tutorialStep = this.tutorialDone ? null : 0;
      this.totalIterations = this.savedSnapshot.totalIterations;
      this.sprintIterations = [...this.savedSnapshot.sprintIterations];
      this.bestMatrixScore = this.savedSnapshot.bestMatrixScore;
      this.completedRuns = this.savedSnapshot.completedRuns;
      this.selectedSlot = "collector";
      this.activeTab = "parts";
      this.simRun.active = false;
      this.screen = "playing";
      this.recalculate();
      this.ui.showGameplay();
      this.ui.setActiveTab("parts");
      this.ui.renderTutorial(this.tutorialStep);
      this.refreshUI();
    }
    handleSelectSlot(slot) {
      if (this.screen !== "playing" || this.simRun.active) return;
      this.audio.play("click", { volume: 0.45 });
      this.selectedSlot = slot;
      if (this.activeTab !== "parts") {
        this.activeTab = "parts";
        this.ui.setActiveTab("parts");
      }
      this.refreshUI();
    }
    handleSelectPart(slot, partId) {
      if (this.screen !== "playing" || this.simRun.active) return;
      if (this.loadout[slot] === partId) return;
      this.loadout = { ...this.loadout, [slot]: partId };
      this.audio.play("place");
      this.canvas.triggerSwapFlash(slot);
      this.recalculate();
      if (this.tutorialStep === 0 && slot === "collector") {
        this.tutorialStep = 1;
        this.ui.renderTutorial(this.tutorialStep);
      }
      this.refreshUI();
      this.persistProgress();
    }
    handleSelectTab(tab) {
      this.audio.play("click", { volume: 0.45 });
      this.activeTab = tab;
      this.ui.setActiveTab(tab);
      if (tab === "matrix") {
        this.enqueueConcept("decision_matrix");
        if (this.tutorialStep === 2) {
          this.tutorialStep = 3;
          this.ui.renderTutorial(this.tutorialStep);
        }
      }
    }
    advanceTutorialStep() {
      if (this.tutorialStep === null) return;
      this.audio.play("click", { volume: 0.5 });
      this.tutorialStep += 1;
      if (this.tutorialStep >= 4) {
        this.finishTutorial();
      } else {
        this.ui.renderTutorial(this.tutorialStep);
      }
    }
    finishTutorial() {
      this.tutorialDone = true;
      this.tutorialStep = null;
      this.ui.renderTutorial(null);
      this.persistProgress();
    }
    enqueueConcept(id) {
      if (this.seenConcepts.has(id) || this.conceptQueue.includes(id) || this.activeConcept === id) {
        return;
      }
      this.conceptQueue.push(id);
      this.maybeShowNextConcept();
    }
    maybeShowNextConcept() {
      if (this.activeConcept !== null || this.simRun.active) return;
      if (this.ui.isModalOpen()) return;
      const next = this.conceptQueue.shift();
      if (!next) return;
      this.activeConcept = next;
      this.seenConcepts.add(next);
      this.audio.play("popup", { volume: 0.55 });
      this.ui.showConceptModal(next);
      this.persistProgress();
    }
    dismissConcept() {
      this.audio.play("click", { volume: 0.5 });
      this.activeConcept = null;
      this.ui.hideConceptModal();
      this.maybeShowNextConcept();
    }
    startThermalTest() {
      if (this.screen !== "playing" || this.simRun.active) return;
      this.audio.unlockAndStartBgm();
      this.audio.play("chamber_hum", { volume: 0.55 });
      if (this.tutorialStep === 3) {
        this.finishTutorial();
      }
      this.recalculate();
      this.totalIterations += 1;
      this.sprintIterations[this.sprintIndex] = (this.sprintIterations[this.sprintIndex] ?? 0) + 1;
      this.simRun = {
        active: true,
        elapsed: 0,
        duration: 2.5,
        progress: 0,
        currentMonth: 1,
        currentTemp: 24,
        completed: false
      };
      this.screen = "testing";
      this.humTimer = 0.55;
      this.refreshUI();
    }
    completeThermalTest() {
      this.simRun.active = false;
      this.simRun.completed = true;
      this.simRun.progress = 1;
      this.screen = "playing";
      const sprint = SPRINTS[this.sprintIndex];
      this.recalculate();
      if (this.evaluation.matrixScore > this.bestMatrixScore) {
        this.bestMatrixScore = this.evaluation.matrixScore;
      }
      if (this.evaluation.allPassed) {
        this.audio.play("success", { volume: 0.7 });
        if (!this.seenConcepts.has("safety_factor")) {
          this.conceptQueue.push("safety_factor");
        }
      } else {
        this.audio.play("warning", { volume: 0.65 });
        if (!this.seenConcepts.has("iteration")) {
          this.conceptQueue.push("iteration");
        }
      }
      if (!this.seenConcepts.has("thermal_stress")) {
        this.conceptQueue.unshift("thermal_stress");
      }
      this.ui.renderTelemetryStrip(this.simRun, this.evaluation);
      this.ui.showTestResult(sprint, this.evaluation, this.sprintIndex === SPRINTS.length - 1);
      this.refreshUI();
      this.persistProgress();
    }
    dismissResult() {
      this.audio.play("click");
      this.ui.hideResultModal();
      this.ui.renderTutorial(this.tutorialStep);
      this.maybeShowNextConcept();
    }
    advanceSprint() {
      this.audio.play("click");
      this.ui.hideResultModal();
      if (this.sprintIndex >= SPRINTS.length - 1) {
        this.completedRuns += 1;
        this.screen = "gameover";
        this.audio.play("success", { volume: 0.75 });
        this.ui.showSignOff(this.loadout, this.evaluation, this.totalIterations);
        this.persistProgress();
        this.syncHandle();
        return;
      }
      this.sprintIndex += 1;
      const nextSprint = SPRINTS[this.sprintIndex];
      this.recalculate();
      this.refreshUI();
      this.persistProgress();
      if (nextSprint.introConceptId) {
        this.enqueueConcept(nextSprint.introConceptId);
      } else {
        this.maybeShowNextConcept();
      }
    }
    toggleAudio() {
      const muted = this.audio.toggleMute();
      this.ui.setAudioMuted(muted);
    }
    recalculate() {
      this.evaluation = evaluatePrototype(this.loadout, SPRINTS[this.sprintIndex]);
      this.syncHandle();
    }
    refreshUI() {
      const sprint = SPRINTS[this.sprintIndex];
      this.ui.renderHUD(
        sprint,
        this.loadout,
        this.selectedSlot,
        this.evaluation,
        this.sprintIterations[this.sprintIndex] ?? 0,
        this.simRun.active
      );
      this.ui.renderTelemetryStrip(this.simRun, this.evaluation);
      this.syncHandle();
    }
    stepSimulation(dt) {
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      if (this.simRun.active) {
        this.simRun.elapsed += clampedDt;
        this.simRun.progress = Math.min(1, this.simRun.elapsed / this.simRun.duration);
        this.simRun.currentMonth = Math.min(6, Math.floor(this.simRun.progress * 6) + 1);
        const ramp = Math.min(1, this.simRun.progress * 1.35);
        this.simRun.currentTemp = 24 + (this.evaluation.peakTemp - 24) * ramp;
        this.humTimer -= clampedDt;
        if (this.humTimer <= 0 && this.simRun.progress < 0.88) {
          this.audio.play("chamber_hum", { volume: 0.35, rate: 0.96 + this.simRun.progress * 0.14 });
          this.humTimer = 0.62;
        }
        this.ui.renderTelemetryStrip(this.simRun, this.evaluation);
        if (this.simRun.elapsed >= this.simRun.duration) {
          this.completeThermalTest();
        }
      }
      this.canvas.update(clampedDt, this.evaluation, this.simRun, this.screen === "title");
      this.canvas.render(
        this.loadout,
        this.selectedSlot,
        this.evaluation,
        this.simRun,
        this.screen === "title"
      );
    }
    loop(ts) {
      const dt = (ts - this.lastTs) / 1e3;
      this.lastTs = ts;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      requestAnimationFrame((nextTs) => this.loop(nextTs));
    }
    syncHandle() {
      if (!window.game) return;
      window.game.state = {
        screen: this.screen === "testing" ? "playing" : this.screen,
        score: this.evaluation.matrixScore,
        lives: SPRINTS.length - this.sprintIndex,
        sprintIndex: this.sprintIndex,
        sprintNumber: this.sprintIndex + 1,
        iterations: this.totalIterations,
        testing: this.simRun.active,
        allPassed: this.evaluation.allPassed,
        player: {
          loadout: { ...this.loadout },
          selectedSlot: this.selectedSlot,
          totalCost: this.evaluation.totalCost,
          totalWeight: this.evaluation.totalWeight,
          totalOutput: this.evaluation.totalOutput,
          safetyFactor: this.evaluation.safetyFactor
        }
      };
    }
    registerWindowHandle() {
      window.game = {
        state: {
          screen: "title",
          score: 0,
          lives: 3,
          sprintIndex: 0,
          sprintNumber: 1,
          iterations: 0,
          testing: false,
          allPassed: false,
          player: {
            loadout: { ...this.loadout },
            selectedSlot: this.selectedSlot,
            totalCost: 0,
            totalWeight: 0,
            totalOutput: 0,
            safetyFactor: 0
          }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const stepDt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(stepDt);
          }
          this.syncHandle();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastTs = performance.now();
        },
        selectPart: (subsystem, partId) => {
          if (SUBSYSTEMS.some((s) => s.id === subsystem)) {
            this.handleSelectPart(subsystem, partId);
          }
        },
        runTest: () => {
          this.startThermalTest();
        }
      };
    }
  };
  var app = new SolarPurifierGame();
  app.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi9zcmMvYmVuY2hDYW52YXMudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9ICdwbGFjZScgfCAnY2xpY2snIHwgJ2NoYW1iZXJfaHVtJyB8ICd3YXJuaW5nJyB8ICdzdWNjZXNzJyB8ICdwb3B1cCc7XG5cbmV4cG9ydCBjbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yOCxcbiAgICAgIHNmeFZvbHVtZTogMC41OCxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnc29sYXJfcHVyaWZpZXJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL3dvcmtzaG9wX2JnbS5tcDMnLFxuICAgICAgcGxhY2U6ICdhc3NldHMvYXVkaW8vcGxhY2Uud2F2JyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL2NsaWNrLndhdicsXG4gICAgICBjaGFtYmVyX2h1bTogJ2Fzc2V0cy9hdWRpby9jaGFtYmVyX2h1bS53YXYnLFxuICAgICAgd2FybmluZzogJ2Fzc2V0cy9hdWRpby93YXJuaW5nLndhdicsXG4gICAgICBzdWNjZXNzOiAnYXNzZXRzL2F1ZGlvL3N1Y2Nlc3Mud2F2JyxcbiAgICAgIHBvcHVwOiAnYXNzZXRzL2F1ZGlvL3BvcHVwLndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI2LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeChrZXksIHtcbiAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuNjUsXG4gICAgICByYXRlOiBvcHRzPy5yYXRlID8/IDEsXG4gICAgICBqaXR0ZXI6IG9wdHM/LmppdHRlciA/PyAwLjAzLFxuICAgIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUge1xuICBDb21wb25lbnRPcHRpb24sXG4gIENvbmNlcHREZWYsXG4gIENvbmNlcHRJZCxcbiAgUHJvdG90eXBlTG9hZG91dCxcbiAgU3ByaW50Q29uZmlnLFxuICBTdWJzeXN0ZW1JZCxcbiAgU3Vic3lzdGVtTWV0YSxcbiAgVHV0b3JpYWxTdGVwLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFNVQlNZU1RFTVM6IFN1YnN5c3RlbU1ldGFbXSA9IFtcbiAge1xuICAgIGlkOiAnY29sbGVjdG9yJyxcbiAgICBpbmRleDogMSxcbiAgICBsYWJlbDogJzEuIFNvbGFyIENvbGxlY3RvcicsXG4gICAgc2hvcnRMYWJlbDogJ0NvbGxlY3RvcicsXG4gICAgZGVzY3JpcHRpb246ICdDYXB0dXJlcyBhbmQgY29uY2VudHJhdGVzIHN1bmxpZ2h0IHRvIGhlYXQgcmF3IHdhdGVyLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NoYW1iZXInLFxuICAgIGluZGV4OiAyLFxuICAgIGxhYmVsOiAnMi4gQm9pbGluZyBDaGFtYmVyJyxcbiAgICBzaG9ydExhYmVsOiAnQm9pbGVyJyxcbiAgICBkZXNjcmlwdGlvbjogJ0hvbGRzIHJhdyB3YXRlciBhbmQgYm9pbHMgaXQgaW50byBwdXJlIHN0ZWFtIHVuZGVyIHNvbGFyIGhlYXQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY29uZGVuc2VyJyxcbiAgICBpbmRleDogMyxcbiAgICBsYWJlbDogJzMuIENvbmRlbnNlciBDb2lsJyxcbiAgICBzaG9ydExhYmVsOiAnQ29uZGVuc2VyJyxcbiAgICBkZXNjcmlwdGlvbjogJ0Nvb2xzIGhvdCBzdGVhbSBiYWNrIGludG8gc2FmZSwgY2xlYW4gZHJpbmtpbmcgd2F0ZXIuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZnJhbWUnLFxuICAgIGluZGV4OiA0LFxuICAgIGxhYmVsOiAnNC4gRnJhbWUgJiBIb3VzaW5nJyxcbiAgICBzaG9ydExhYmVsOiAnRnJhbWUnLFxuICAgIGRlc2NyaXB0aW9uOiAnU3VwcG9ydHMgYWxsIHBhcnRzIGFuZCBzaGllbGRzIHRoZSBwdXJpZmllciBpbiBmaWVsZCB3ZWF0aGVyLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ09NUE9ORU5UUzogQ29tcG9uZW50T3B0aW9uW10gPSBbXG4gIC8vIDEuIFNvbGFyIENvbGxlY3RvcnNcbiAge1xuICAgIGlkOiAnY29sbGVjdG9yX2Fic29yYmVyJyxcbiAgICBzdWJzeXN0ZW06ICdjb2xsZWN0b3InLFxuICAgIG5hbWU6ICdNYXR0ZSBCbGFjayBBYnNvcmJlcicsXG4gICAgc2hvcnROYW1lOiAnQmxhY2sgQWJzb3JiZXInLFxuICAgIG1hdGVyaWFsVGFnOiAnQ29hdGVkIFNoZWV0JyxcbiAgICBjb3N0OiA0NSxcbiAgICB3ZWlnaHQ6IDEuOCxcbiAgICBtYXhUZW1wOiAxNDAsXG4gICAgZHVyYWJpbGl0eTogODIsXG4gICAgb3V0cHV0OiAyLjQsXG4gICAgdGhlcm1hbExvYWQ6IDg1LFxuICAgIHRyYWRlb2ZmOiAnQWZmb3JkYWJsZSBhbmQgZ2VudGxlIG9uIGhlYXQsIHNvIHBsYXN0aWNzIHN0YXkgc2FmZVx1MjAxNGJ1dCBpdCBib2lscyB3YXRlciBzbG93bHkuJyxcbiAgICBhY2NlbnRDb2xvcjogJyMzMzQxNTUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb2xsZWN0b3JfZnJlc25lbCcsXG4gICAgc3Vic3lzdGVtOiAnY29sbGVjdG9yJyxcbiAgICBuYW1lOiAnRnJlc25lbCBBY3J5bGljIExlbnMnLFxuICAgIHNob3J0TmFtZTogJ0ZyZXNuZWwgTGVucycsXG4gICAgbWF0ZXJpYWxUYWc6ICdPcHRpY2FsIFBvbHltZXInLFxuICAgIGNvc3Q6IDg1LFxuICAgIHdlaWdodDogMi40LFxuICAgIG1heFRlbXA6IDE1NSxcbiAgICBkdXJhYmlsaXR5OiA3NixcbiAgICBvdXRwdXQ6IDQuMixcbiAgICB0aGVybWFsTG9hZDogMTE4LFxuICAgIHRyYWRlb2ZmOiAnTGlnaHR3ZWlnaHQgcmlkZ2VkIGxlbnMgZm9jdXNlcyBzdHJvbmcgc3VubGlnaHQgZmFzdCwgYnV0IGNyZWF0ZXMgaGlnaCBoZWF0IHRoYXQgd2FycHMgd2VhayBwbGFzdGljcy4nLFxuICAgIGFjY2VudENvbG9yOiAnIzAyODRjNycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvbGxlY3Rvcl9wYXJhYm9saWMnLFxuICAgIHN1YnN5c3RlbTogJ2NvbGxlY3RvcicsXG4gICAgbmFtZTogJ1BhcmFib2xpYyBHbGFzcyBNaXJyb3InLFxuICAgIHNob3J0TmFtZTogJ1BhcmFib2xpYyBNaXJyb3InLFxuICAgIG1hdGVyaWFsVGFnOiAnVGVtcGVyZWQgTWlycm9yJyxcbiAgICBjb3N0OiAxMzAsXG4gICAgd2VpZ2h0OiA1LjIsXG4gICAgbWF4VGVtcDogMjEwLFxuICAgIGR1cmFiaWxpdHk6IDk0LFxuICAgIG91dHB1dDogNS44LFxuICAgIHRoZXJtYWxMb2FkOiAxNDUsXG4gICAgdHJhZGVvZmY6ICdNYXhpbXVtIHdhdGVyIG91dHB1dCBhbmQgZXh0cmVtZSBoZWF0IHJlc2lzdGFuY2UsIGJ1dCB2ZXJ5IGhlYXZ5IGFuZCBleHBlbnNpdmUuJyxcbiAgICBhY2NlbnRDb2xvcjogJyMwMzY5YTEnLFxuICB9LFxuXG4gIC8vIDIuIEJvaWxpbmcgLyBIZWF0aW5nIENoYW1iZXJzXG4gIHtcbiAgICBpZDogJ2NoYW1iZXJfcG9seW1lcicsXG4gICAgc3Vic3lzdGVtOiAnY2hhbWJlcicsXG4gICAgbmFtZTogJ0hpZ2gtVGVtcCBQb2x5bWVyIFRhbmsnLFxuICAgIHNob3J0TmFtZTogJ1BvbHltZXIgVGFuaycsXG4gICAgbWF0ZXJpYWxUYWc6ICdMaWdodHdlaWdodCBQbGFzdGljJyxcbiAgICBjb3N0OiAzNSxcbiAgICB3ZWlnaHQ6IDEuNCxcbiAgICBtYXhUZW1wOiAxMjUsXG4gICAgZHVyYWJpbGl0eTogNjIsXG4gICAgb3V0cHV0OiAwLjUsXG4gICAgdHJhZGVvZmY6ICdVbHRyYS1saWdodCBhbmQgY2hlYXAsIGJ1dCB3YXJwcyBhYm92ZSAxMjVcdTAwQjBDIGlmIHBhaXJlZCB3aXRoIGEgaGlnaC1oZWF0IHNvbGFyIGNvbGxlY3RvciEnLFxuICAgIGFjY2VudENvbG9yOiAnI2Q5NzcwNicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NoYW1iZXJfc3RlZWwnLFxuICAgIHN1YnN5c3RlbTogJ2NoYW1iZXInLFxuICAgIG5hbWU6ICdTdGFpbmxlc3MgU3RlZWwgVmVzc2VsJyxcbiAgICBzaG9ydE5hbWU6ICdTdGVlbCBWZXNzZWwnLFxuICAgIG1hdGVyaWFsVGFnOiAnMzA0IFN0YWlubGVzcycsXG4gICAgY29zdDogNzUsXG4gICAgd2VpZ2h0OiAzLjYsXG4gICAgbWF4VGVtcDogMTg1LFxuICAgIGR1cmFiaWxpdHk6IDkwLFxuICAgIG91dHB1dDogMS4wLFxuICAgIHRyYWRlb2ZmOiAnVG91Z2gsIHJ1c3QtcHJvb2YgbWV0YWwgdGhhdCBzaHJ1Z3Mgb2ZmIGhpZ2ggc29sYXIgaGVhdCBhdCBhIGJhbGFuY2VkIHByaWNlIGFuZCB3ZWlnaHQuJyxcbiAgICBhY2NlbnRDb2xvcjogJyM2NDc0OGInLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjaGFtYmVyX2NvcHBlcicsXG4gICAgc3Vic3lzdGVtOiAnY2hhbWJlcicsXG4gICAgbmFtZTogJ0hlYXZ5IENvcHBlciBUYW5rJyxcbiAgICBzaG9ydE5hbWU6ICdDb3BwZXIgVGFuaycsXG4gICAgbWF0ZXJpYWxUYWc6ICdTb2xpZCBDb3BwZXInLFxuICAgIGNvc3Q6IDExNSxcbiAgICB3ZWlnaHQ6IDUuNCxcbiAgICBtYXhUZW1wOiAyMDUsXG4gICAgZHVyYWJpbGl0eTogOTYsXG4gICAgb3V0cHV0OiAxLjgsXG4gICAgdHJhZGVvZmY6ICdUcmFuc2ZlcnMgaGVhdCBmYXN0ZXN0IGZvciB0b3Agb3V0cHV0IGFuZCBzYWZldHksIGJ1dCBhZGRzIG1ham9yIHdlaWdodCBhbmQgY29zdC4nLFxuICAgIGFjY2VudENvbG9yOiAnI2I0NTMwOScsXG4gIH0sXG5cbiAgLy8gMy4gQ29uZGVuc2VyIENvaWxzXG4gIHtcbiAgICBpZDogJ2NvbmRlbnNlcl9zaWxpY29uZScsXG4gICAgc3Vic3lzdGVtOiAnY29uZGVuc2VyJyxcbiAgICBuYW1lOiAnU2lsaWNvbmUtTGluZWQgVHViZScsXG4gICAgc2hvcnROYW1lOiAnU2lsaWNvbmUgVHViZScsXG4gICAgbWF0ZXJpYWxUYWc6ICdGbGV4aWJsZSBTaWxpY29uZScsXG4gICAgY29zdDogMzAsXG4gICAgd2VpZ2h0OiAxLjAsXG4gICAgbWF4VGVtcDogMTMwLFxuICAgIGR1cmFiaWxpdHk6IDY2LFxuICAgIG91dHB1dDogMC42LFxuICAgIHRyYWRlb2ZmOiAnRmVhdGhlcndlaWdodCBhbmQgYnVkZ2V0LWZyaWVuZGx5LCBidXQgc29mdGVucyBhYm92ZSAxMzBcdTAwQjBDIGR1cmluZyBpbnRlbnNlIHNvbGFyIGN5Y2xlcy4nLFxuICAgIGFjY2VudENvbG9yOiAnIzBkOTQ4OCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvbmRlbnNlcl9hbHVtaW51bScsXG4gICAgc3Vic3lzdGVtOiAnY29uZGVuc2VyJyxcbiAgICBuYW1lOiAnQWx1bWludW0gRmlubmVkIFR1YmUnLFxuICAgIHNob3J0TmFtZTogJ0FsdW1pbnVtIEZpbnMnLFxuICAgIG1hdGVyaWFsVGFnOiAnQW5vZGl6ZWQgQWxsb3knLFxuICAgIGNvc3Q6IDY1LFxuICAgIHdlaWdodDogMi4yLFxuICAgIG1heFRlbXA6IDE3NSxcbiAgICBkdXJhYmlsaXR5OiA4NixcbiAgICBvdXRwdXQ6IDEuNCxcbiAgICB0cmFkZW9mZjogJ0Nvb2xpbmcgZmlucyBzaGVkIGhlYXQgcmFwaWRseSBhdCBsb3cgd2VpZ2h0XHUyMDE0YW4gZW5naW5lZXJpbmcgc3dlZXQgc3BvdCBmb3Igc2FmZXR5IGFuZCBvdXRwdXQuJyxcbiAgICBhY2NlbnRDb2xvcjogJyM0NzU1NjknLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb25kZW5zZXJfY29wcGVyJyxcbiAgICBzdWJzeXN0ZW06ICdjb25kZW5zZXInLFxuICAgIG5hbWU6ICdIZWF2eSBDb3BwZXIgQ29pbCcsXG4gICAgc2hvcnROYW1lOiAnQ29wcGVyIENvaWwnLFxuICAgIG1hdGVyaWFsVGFnOiAnV291bmQgQ29wcGVyJyxcbiAgICBjb3N0OiAxMDUsXG4gICAgd2VpZ2h0OiA0LjQsXG4gICAgbWF4VGVtcDogMjEwLFxuICAgIGR1cmFiaWxpdHk6IDk1LFxuICAgIG91dHB1dDogMi4xLFxuICAgIHRyYWRlb2ZmOiAnSGlnaGVzdCBzdGVhbS10by13YXRlciBjb25kZW5zYXRpb24gcmF0ZSBhbmQgZHVyYWJpbGl0eSwgYnV0IGhlYXZ5IGFuZCBjb3N0bHkuJyxcbiAgICBhY2NlbnRDb2xvcjogJyNjMjQxMGMnLFxuICB9LFxuXG4gIC8vIDQuIEZyYW1lICYgSG91c2luZ1xuICB7XG4gICAgaWQ6ICdmcmFtZV9jb21wb3NpdGUnLFxuICAgIHN1YnN5c3RlbTogJ2ZyYW1lJyxcbiAgICBuYW1lOiAnUmVpbmZvcmNlZCBDb21wb3NpdGUgU2hlbGwnLFxuICAgIHNob3J0TmFtZTogJ0NvbXBvc2l0ZSBTaGVsbCcsXG4gICAgbWF0ZXJpYWxUYWc6ICdGaWJlciBDb21wb3NpdGUnLFxuICAgIGNvc3Q6IDU1LFxuICAgIHdlaWdodDogMS45LFxuICAgIG1heFRlbXA6IDE1NSxcbiAgICBkdXJhYmlsaXR5OiA4MCxcbiAgICBvdXRwdXQ6IDAuNCxcbiAgICB0cmFkZW9mZjogJ0N1dHMgY2Fycnkgd2VpZ2h0IGRyYW1hdGljYWxseSB3aGlsZSBzdXJ2aXZpbmcgRnJlc25lbCBoZWF0LCB0aG91Z2ggZXh0cmVtZSBtaXJyb3IgaGVhdCBjYW4gc3RyZXNzIGl0LicsXG4gICAgYWNjZW50Q29sb3I6ICcjMjU2M2ViJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZnJhbWVfYWx1bWludW0nLFxuICAgIHN1YnN5c3RlbTogJ2ZyYW1lJyxcbiAgICBuYW1lOiAnQWx1bWludW0gVHViZSBGcmFtZScsXG4gICAgc2hvcnROYW1lOiAnQWx1bWludW0gRnJhbWUnLFxuICAgIG1hdGVyaWFsVGFnOiAnNjA2MSBBbHVtaW51bScsXG4gICAgY29zdDogNzAsXG4gICAgd2VpZ2h0OiAzLjAsXG4gICAgbWF4VGVtcDogMTg1LFxuICAgIGR1cmFiaWxpdHk6IDkwLFxuICAgIG91dHB1dDogMC42LFxuICAgIHRyYWRlb2ZmOiAnU3R1cmR5LCBjb3Jyb3Npb24tcmVzaXN0YW50IG1ldGFsIGZyYW1lIHRoYXQgYmFsYW5jZXMgd2VpZ2h0LCBoZWF0IHNhZmV0eSwgYW5kIGNvc3QuJyxcbiAgICBhY2NlbnRDb2xvcjogJyM0NzU1NjknLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmcmFtZV9zdGVlbCcsXG4gICAgc3Vic3lzdGVtOiAnZnJhbWUnLFxuICAgIG5hbWU6ICdIZWF2eSBTdGVlbCBUcnVzcycsXG4gICAgc2hvcnROYW1lOiAnU3RlZWwgVHJ1c3MnLFxuICAgIG1hdGVyaWFsVGFnOiAnU3RydWN0dXJhbCBTdGVlbCcsXG4gICAgY29zdDogOTUsXG4gICAgd2VpZ2h0OiA1LjgsXG4gICAgbWF4VGVtcDogMjIwLFxuICAgIGR1cmFiaWxpdHk6IDk4LFxuICAgIG91dHB1dDogMC41LFxuICAgIHRyYWRlb2ZmOiAnUm9jay1zb2xpZCBzdHJ1Y3R1cmFsIHN0cmVuZ3RoIGZvciBtYXhpbXVtIHNhZmV0eSBmYWN0b3IsIGJ1dCB2ZXJ5IGhlYXZ5IHRvIHRyYW5zcG9ydC4nLFxuICAgIGFjY2VudENvbG9yOiAnIzMzNDE1NScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9MT0FET1VUOiBQcm90b3R5cGVMb2Fkb3V0ID0ge1xuICBjb2xsZWN0b3I6ICdjb2xsZWN0b3JfYWJzb3JiZXInLFxuICBjaGFtYmVyOiAnY2hhbWJlcl9wb2x5bWVyJyxcbiAgY29uZGVuc2VyOiAnY29uZGVuc2VyX3NpbGljb25lJyxcbiAgZnJhbWU6ICdmcmFtZV9zdGVlbCcsXG59O1xuXG5leHBvcnQgY29uc3QgU1BSSU5UUzogU3ByaW50Q29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogMSxcbiAgICBiYWRnZTogJ1NQUklOVCAxIC8gMycsXG4gICAgdGl0bGU6ICdEZWZpbmUgJiBCYXNlbGluZScsXG4gICAgYnJpZWY6ICdCdWlsZCBhIHdvcmtpbmcgZW1lcmdlbmN5IHNvbGFyIHB1cmlmaWVyIHRoYXQgbWVldHMgYmFzaWMgb3V0cHV0IGFuZCBzYWZldHkgdGFyZ2V0cyB3aXRoaW4gYnVkZ2V0LicsXG4gICAgc3Rha2Vob2xkZXJOb3RlOiAnRmllbGQgY2xpbmljcyBuZWVkIGF0IGxlYXN0IDUuNSBML2hyIG9mIGNsZWFuIHdhdGVyIHdpdGhvdXQgYnJlYWtpbmcgdGhlICQzNjAgdW5pdCBidWRnZXQuJyxcbiAgICBhbWJpZW50Qm9vc3RDOiAxNSxcbiAgICBjb25zdHJhaW50czoge1xuICAgICAgbWF4Q29zdDogMzYwLFxuICAgICAgbWF4V2VpZ2h0OiAxNi4wLFxuICAgICAgbWluT3V0cHV0OiA1LjUsXG4gICAgICBtaW5TYWZldHlGYWN0b3I6IDEuMyxcbiAgICB9LFxuICAgIHdlaWdodHM6IHtcbiAgICAgIGNvc3Q6IDI1LFxuICAgICAgd2VpZ2h0OiAxNSxcbiAgICAgIHNhZmV0eTogMzAsXG4gICAgICBvdXRwdXQ6IDMwLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBiYWRnZTogJ1NQUklOVCAyIC8gMycsXG4gICAgdGl0bGU6ICdXZWlnaHQtTGltaXQgQ3J1bmNoJyxcbiAgICBicmllZjogJ0VtZXJnZW5jeSBhaXJsaWZ0IHRlYW1zIGNhcCBjYXJyeSB3ZWlnaHQgYXQgMTAuNSBrZyEgU2hlZCBoZWF2eSBtZXRhbCB3aXRob3V0IHdhcnBpbmcgcGFydHMgaW4gZGVzZXJ0IGhlYXQuJyxcbiAgICBzdGFrZWhvbGRlck5vdGU6ICdBaWQgd29ya2VycyBtdXN0IGNhcnJ5IGVhY2ggdW5pdCBieSBoYW5kICg8PSAxMC41IGtnKSB0aHJvdWdoIGFyaWQgNDVcdTAwQjBDIGhlYXR3YXZlcy4nLFxuICAgIGFtYmllbnRCb29zdEM6IDI1LFxuICAgIGNvbnN0cmFpbnRzOiB7XG4gICAgICBtYXhDb3N0OiAzMTAsXG4gICAgICBtYXhXZWlnaHQ6IDEwLjUsXG4gICAgICBtaW5PdXRwdXQ6IDYuMCxcbiAgICAgIG1pblNhZmV0eUZhY3RvcjogMS4zNSxcbiAgICB9LFxuICAgIHdlaWdodHM6IHtcbiAgICAgIGNvc3Q6IDIwLFxuICAgICAgd2VpZ2h0OiAzNSxcbiAgICAgIHNhZmV0eTogMjUsXG4gICAgICBvdXRwdXQ6IDIwLFxuICAgIH0sXG4gICAgaW50cm9Db25jZXB0SWQ6ICd3ZWlnaHRfY3J1bmNoJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIGJhZGdlOiAnU1BSSU5UIDMgLyAzJyxcbiAgICB0aXRsZTogJ0ZpbmFsIFN0YWtlaG9sZGVyIFNpZ24tT2ZmJyxcbiAgICBicmllZjogJ1Byb2R1Y3Rpb24gbGF1bmNoISBIaXQgc3RyaWN0IGNvc3QsIHdlaWdodCwgc2FmZXR5LCBhbmQgb3V0cHV0IHRhcmdldHMgYWNyb3NzIDYgbW9udGhzIG9mIGV4dHJlbWUgc3VuLicsXG4gICAgc3Rha2Vob2xkZXJOb3RlOiAnRmluYWwgc2lnbi1vZmYgcmVxdWlyZXMgPD0gJDI4NSwgPD0gMTAuMiBrZywgPj0gNi44IEwvaHIsIGFuZCBTYWZldHkgRmFjdG9yID49IDEuNDBcdTAwRDcuJyxcbiAgICBhbWJpZW50Qm9vc3RDOiAzMCxcbiAgICBjb25zdHJhaW50czoge1xuICAgICAgbWF4Q29zdDogMjg1LFxuICAgICAgbWF4V2VpZ2h0OiAxMC4yLFxuICAgICAgbWluT3V0cHV0OiA2LjgsXG4gICAgICBtaW5TYWZldHlGYWN0b3I6IDEuNCxcbiAgICB9LFxuICAgIHdlaWdodHM6IHtcbiAgICAgIGNvc3Q6IDI1LFxuICAgICAgd2VpZ2h0OiAyNSxcbiAgICAgIHNhZmV0eTogMjUsXG4gICAgICBvdXRwdXQ6IDI1LFxuICAgIH0sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHREZWY+ID0ge1xuICBzYWZldHlfZmFjdG9yOiB7XG4gICAgaWQ6ICdzYWZldHlfZmFjdG9yJyxcbiAgICBraWNrZXI6ICdDT1JFIENPTkNFUFQgXHUyMDIyIFNBRkVUWScsXG4gICAgdGl0bGU6ICdTYWZldHkgRmFjdG9yJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnU2FmZXR5IEZhY3RvciBjb21wYXJlcyBob3cgc3Ryb25nIGEgcGFydCBpcyB0byB0aGUgc3RyZXNzIGl0IGFjdHVhbGx5IGZhY2VzLiBBIDEuNDBcdTAwRDcgU2FmZXR5IEZhY3RvciBtZWFucyB5b3VyIHB1cmlmaWVyIGNhbiBoYW5kbGUgNDAlIG1vcmUgaGVhdCBhbmQgd2VhciB0aGFuIG5vcm1hbCB1c2UgYmVmb3JlIGZhaWxpbmcuJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ0JyaWRnZSBhbmQgYWVyb3NwYWNlIGVuZ2luZWVycyBhbHdheXMgYnVpbGQgaW4gYSBTYWZldHkgRmFjdG9yIHNvIHVuZXhwZWN0ZWQgaGVhdHdhdmVzLCBidW1wcywgb3IgYWdpbmcgbWF0ZXJpYWxzIG5ldmVyIGNhdXNlIHN1ZGRlbiBicmVha2Rvd25zLicsXG4gIH0sXG4gIHRoZXJtYWxfc3RyZXNzOiB7XG4gICAgaWQ6ICd0aGVybWFsX3N0cmVzcycsXG4gICAga2lja2VyOiAnVEVTVElORyBMQUIgXHUyMDIyIE1BVEVSSUFMUycsXG4gICAgdGl0bGU6ICdUaGVybWFsIFN0cmVzcyBDaGFtYmVyJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnVGhlcm1hbCBTdHJlc3MgaGFwcGVucyB3aGVuIG1hdGVyaWFscyBoZWF0IHVwIGFuZCBjb29sIGRvd24gb3ZlciBodW5kcmVkcyBvZiBzdW5ueSBkYXlzLiBNZXRhbHMgc3RheSByaWdpZCBhdCBoaWdoIHRlbXBlcmF0dXJlcywgd2hpbGUgbGlnaHR3ZWlnaHQgcGxhc3RpY3MgY2FuIHNvZnRlbiBhbmQgd2FycCBpZiBwdXNoZWQgcGFzdCB0aGVpciBsaW1pdC4nLFxuICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAnRW5naW5lZXJzIHJ1biBhY2NlbGVyYXRlZCBjaGFtYmVyIHRlc3RzIHRoYXQgc2ltdWxhdGUgbW9udGhzIG9mIGhhcnNoIHN1bmxpZ2h0IGluIG1pbnV0ZXNcdTIwMTRjYXRjaGluZyB3ZWFrIHBhcnRzIGJlZm9yZSBhbnlvbmUgcmVsaWVzIG9uIHRoZW0gaW4gdGhlIGZpZWxkLicsXG4gIH0sXG4gIGRlY2lzaW9uX21hdHJpeDoge1xuICAgIGlkOiAnZGVjaXNpb25fbWF0cml4JyxcbiAgICBraWNrZXI6ICdUUkFERS1PRkYgVE9PTCBcdTIwMjIgQkFMQU5DRScsXG4gICAgdGl0bGU6ICdXZWlnaHRlZCBEZWNpc2lvbiBNYXRyaXgnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIFdlaWdodGVkIERlY2lzaW9uIE1hdHJpeCBzY29yZXMgeW91ciBkZXNpZ24gYWdhaW5zdCBldmVyeSBnb2FsXHUyMDE0Z2l2aW5nIGhpZ2hlciBwZXJjZW50YWdlcyB0byB3aGF0IHN0YWtlaG9sZGVycyBjYXJlIGFib3V0IG1vc3QgcmlnaHQgbm93LCBsaWtlIFdlaWdodCBpbiBTcHJpbnQgMi4nLFxuICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAnTm8gc2luZ2xlIG1hdGVyaWFsIGlzIGNoZWFwZXN0LCBsaWdodGVzdCwgYW5kIHN0cm9uZ2VzdCBhbGwgYXQgb25jZS4gRGVjaXNpb24gbWF0cmljZXMgaGVscCBlbmdpbmVlcmluZyB0ZWFtcyBtYWtlIGZhaXIsIGRhdGEtZHJpdmVuIHRyYWRlLW9mZnMgaW5zdGVhZCBvZiBndWVzc2luZy4nLFxuICB9LFxuICB3ZWlnaHRfY3J1bmNoOiB7XG4gICAgaWQ6ICd3ZWlnaHRfY3J1bmNoJyxcbiAgICBraWNrZXI6ICdTUFJJTlQgMiBDSEFMTEVOR0UgXHUyMDIyIENPTlNUUkFJTlRTJyxcbiAgICB0aXRsZTogJ1dlaWdodC1MaW1pdCBDcnVuY2gnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdXaGVuIHN0YWtlaG9sZGVycyB0aWdodGVuIGEgd2VpZ2h0IGxpbWl0IG1pZC1wcm9qZWN0LCBlbmdpbmVlcnMgc3dhcCBoZWF2eSBtZXRhbHMgZm9yIGxpZ2h0d2VpZ2h0IGNvbXBvc2l0ZXMgb3IgcGxhc3RpY3NcdTIwMTR3aGlsZSBrZWVwaW5nIGhlYXQtcmVzaXN0YW50IG1ldGFsIHdoZXJlIHRlbXBlcmF0dXJlcyBwZWFrLicsXG4gICAgcmVhbFdvcmxkQ29ubmVjdGlvbjpcbiAgICAgICdFbWVyZ2VuY3kgZ2VhciwgYmlrZXMsIGFuZCBzcGFjZWNyYWZ0IGFsbCB1c2UgaHlicmlkIGRlc2lnbnM6IHRvdWdoIG1ldGFsIGNvcmVzIGZvciBob3Qgb3IgaGlnaC1zdHJlc3Mgem9uZXMsIHBhaXJlZCB3aXRoIGxpZ2h0d2VpZ2h0IGNvbXBvc2l0ZSBvdXRlciBzaGVsbHMuJyxcbiAgfSxcbiAgaXRlcmF0aW9uOiB7XG4gICAgaWQ6ICdpdGVyYXRpb24nLFxuICAgIGtpY2tlcjogJ0RFU0lHTiBQUk9DRVNTIFx1MjAyMiBURUxFTUVUUlknLFxuICAgIHRpdGxlOiAnTGVhcm5pbmcgZnJvbSBGYWlsdXJlIFRlbGVtZXRyeScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0luIGVuZ2luZWVyaW5nLCBhIGZhaWxlZCB0ZXN0IGlzIG5vdCBhIG1pc3Rha2VcdTIwMTRpdCBpcyB2YWx1YWJsZSB0ZWxlbWV0cnkhIFJlYWRpbmcgZXhhY3RseSB3aGljaCBwYXJ0IGZhaWxlZCBhbmQgd2h5IHRlbGxzIHlvdSB3aGljaCBzaW5nbGUgc3dhcCB3aWxsIGZpeCB0aGUgYm90dGxlbmVjay4nLFxuICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAnUmVhbCBwcm9kdWN0IHRlYW1zIHJ1biByYXBpZCBidWlsZC10ZXN0LXJlZmluZSBzcHJpbnRzLCBjaGFuZ2luZyBvbmUgb3IgdHdvIHBhcnRzIGF0IGEgdGltZSBzbyB0aGV5IGNhbiBtZWFzdXJlIGV4YWN0bHkgd2hhdCBpbXByb3ZlZC4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIGlkOiAwLFxuICAgIHRpdGxlOiAnU3RlcCAxOiBVcGdyYWRlIFlvdXIgU29sYXIgQ29sbGVjdG9yJyxcbiAgICBib2R5OiAnVGFwIG9yIGNsaWNrIGEgU29sYXIgQ29sbGVjdG9yIGluIHRoZSBQYXJ0cyBCZW5jaCAocmlnaHQpIHRvIGJvb3N0IGNsZWFuLXdhdGVyIG91dHB1dCBhYm92ZSA1LjUgTC9oci4nLFxuICAgIHRhcmdldFNsb3Q6ICdjb2xsZWN0b3InLFxuICAgIHJlcXVpcmVBY3Rpb246ICdzZWxlY3RfcGFydCcsXG4gIH0sXG4gIHtcbiAgICBpZDogMSxcbiAgICB0aXRsZTogJ1N0ZXAgMjogV2F0Y2ggWW91ciBDb25zdHJhaW50cyBCYXInLFxuICAgIGJvZHk6ICdMb29rIGF0IHRoZSB0b3AgYmFyOiBncmVlbiBtZWFucyBwYXNzaW5nLCByZWQgbWVhbnMgb3ZlciBidWRnZXQsIHRvbyBoZWF2eSwgdG9vIHNsb3csIG9yIHVuc2FmZS4gVHJ5IHN3YXBwaW5nIEJvaWxlciwgQ29uZGVuc2VyLCBvciBGcmFtZSBwYXJ0cyEnLFxuICAgIHJlcXVpcmVBY3Rpb246ICdjaGVja19jb25zdHJhaW50cycsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICB0aXRsZTogJ1N0ZXAgMzogSW5zcGVjdCB0aGUgQmFsYW5jZSBNYXRyaXgnLFxuICAgIGJvZHk6ICdPcGVuIHRoZSBcIkJhbGFuY2UgTWF0cml4XCIgdGFiIHRvIHNlZSBob3cgc3Rha2Vob2xkZXIgd2VpZ2h0cyBzY29yZSB5b3VyIHRyYWRlLW9mZnMgYW5kIHRpcCB0aGUgQmFsYW5jZSBTY2FsZSBGdWxjcnVtLicsXG4gICAgcmVxdWlyZUFjdGlvbjogJ3ZpZXdfbWF0cml4JyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIHRpdGxlOiAnU3RlcCA0OiBSdW4gdGhlIFRoZXJtYWwgU3RyZXNzIFRlc3QnLFxuICAgIGJvZHk6ICdQcmVzcyBcIlx1MjVCNiBSdW4gVGhlcm1hbCBUZXN0XCIgdG8gc2ltdWxhdGUgNiBtb250aHMgb2Ygc3VuIGN5Y2xlcyBhbmQgY2hlY2sgaWYgZXZlcnkgcGFydCBzdXJ2aXZlcyB0aGUgcGVhayBoZWF0IScsXG4gICAgcmVxdWlyZUFjdGlvbjogJ3J1bl90ZXN0JyxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRDb21wb25lbnRCeUlkKGlkOiBzdHJpbmcpOiBDb21wb25lbnRPcHRpb24ge1xuICBjb25zdCBmb3VuZCA9IENPTVBPTkVOVFMuZmluZCgoYykgPT4gYy5pZCA9PT0gaWQpO1xuICBpZiAoIWZvdW5kKSByZXR1cm4gQ09NUE9ORU5UU1swXTtcbiAgcmV0dXJuIGZvdW5kO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0Q29tcG9uZW50c0ZvclN1YnN5c3RlbShzdWI6IFN1YnN5c3RlbUlkKTogQ29tcG9uZW50T3B0aW9uW10ge1xuICByZXR1cm4gQ09NUE9ORU5UUy5maWx0ZXIoKGMpID0+IGMuc3Vic3lzdGVtID09PSBzdWIpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U3Vic3lzdGVtTWV0YShzdWI6IFN1YnN5c3RlbUlkKTogU3Vic3lzdGVtTWV0YSB7XG4gIHJldHVybiBTVUJTWVNURU1TLmZpbmQoKHMpID0+IHMuaWQgPT09IHN1YikgPz8gU1VCU1lTVEVNU1swXTtcbn1cbiIsICJpbXBvcnQgeyBnZXRDb21wb25lbnRCeUlkIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB0eXBlIHtcbiAgRXZhbHVhdGlvblJlc3VsdCxcbiAgUHJvdG90eXBlTG9hZG91dCxcbiAgU2ltdWxhdGlvblJ1blN0YXRlLFxuICBTdWJzeXN0ZW1JZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBIaXRab25lIHtcbiAgc2xvdDogU3Vic3lzdGVtSWQ7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGtpbmQ6ICdidWJibGUnIHwgJ3N0ZWFtJyB8ICdkcm9wbGV0JyB8ICdzcGFyayc7XG59XG5cbmV4cG9ydCBjbGFzcyBCZW5jaENhbnZhcyB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBiZ0ltZzogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBiZ1JlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuICBwcml2YXRlIHNtb290aFRpbHQgPSAwO1xuICBwcml2YXRlIGhpdFpvbmVzOiBIaXRab25lW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBzd2FwRmxhc2g6IFBhcnRpYWw8UmVjb3JkPFN1YnN5c3RlbUlkLCBudW1iZXI+PiA9IHt9O1xuXG4gIHByaXZhdGUgb25TbG90U2VsZWN0OiAoc2xvdDogU3Vic3lzdGVtSWQpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgb25TbG90U2VsZWN0OiAoc2xvdDogU3Vic3lzdGVtSWQpID0+IHZvaWQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjb250ZXh0ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjb250ZXh0KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBhY3F1aXJlIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY29udGV4dDtcbiAgICB0aGlzLm9uU2xvdFNlbGVjdCA9IG9uU2xvdFNlbGVjdDtcblxuICAgIHRoaXMuYmdJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdSZWFkeSA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmJnSW1nLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvYmx1ZXByaW50X2Rlc2sucG5nJztcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdGhpcy5oYW5kbGVQb2ludGVyRG93bik7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICB0aGlzLmhlaWdodCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy53aWR0aCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt0aGlzLndpZHRofXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG4gIH1cblxuICB0cmlnZ2VyU3dhcEZsYXNoKHNsb3Q6IFN1YnN5c3RlbUlkKTogdm9pZCB7XG4gICAgdGhpcy5zd2FwRmxhc2hbc2xvdF0gPSAxLjA7XG4gIH1cblxuICBkZXN0cm95KCk6IHZvaWQge1xuICAgIHRoaXMuY2FudmFzLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdGhpcy5oYW5kbGVQb2ludGVyRG93bik7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVBvaW50ZXJEb3duID0gKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQgPT4ge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBweCA9IGUuY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCBweSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuXG4gICAgZm9yIChjb25zdCB6IG9mIHRoaXMuaGl0Wm9uZXMpIHtcbiAgICAgIGlmIChweCA+PSB6LnggJiYgcHggPD0gei54ICsgei53ICYmIHB5ID49IHoueSAmJiBweSA8PSB6LnkgKyB6LmgpIHtcbiAgICAgICAgdGhpcy5vblNsb3RTZWxlY3Qoei5zbG90KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICAvKiogQ29tcHV0ZSB0aGUgb3BlbiBzdGFnZSByZWN0YW5nbGUgKGV4Y2x1ZGluZyBIVUQgJiBpbnNwZWN0b3IgcGFuZWwpICovXG4gIHByaXZhdGUgZ2V0U3RhZ2VSZWN0KGlzVGl0bGU6IGJvb2xlYW4pOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9IHtcbiAgICBpZiAoaXNUaXRsZSkge1xuICAgICAgcmV0dXJuIHsgeDogMCwgeTogMCwgdzogdGhpcy53aWR0aCwgaDogdGhpcy5oZWlnaHQgfTtcbiAgICB9XG4gICAgY29uc3Qgc3RhZ2VFbCA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJy5zdGFnZS1vdmVybGF5Jyk7XG4gICAgaWYgKHN0YWdlRWwpIHtcbiAgICAgIGNvbnN0IHIgPSBzdGFnZUVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgY29uc3QgYWN0aW9uQmFyID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignLmJlbmNoLWFjdGlvbi1iYXInKTtcbiAgICAgIGNvbnN0IGJhckggPSBhY3Rpb25CYXIgPyBhY3Rpb25CYXIuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkuaGVpZ2h0ICsgMTQgOiA2NjtcbiAgICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE0MCwgci5oZWlnaHQgLSBiYXJIKTtcbiAgICAgIGlmIChyLndpZHRoID4gMTIwICYmIGF2YWlsSCA+IDEyMCkge1xuICAgICAgICByZXR1cm4geyB4OiByLmxlZnQsIHk6IHIudG9wLCB3OiByLndpZHRoLCBoOiBhdmFpbEggfTtcbiAgICAgIH1cbiAgICB9XG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IHRoaXMud2lkdGggPCA3NjA7XG4gICAgaWYgKGlzUG9ydHJhaXQpIHtcbiAgICAgIGNvbnN0IHRvcE9mZnNldCA9IDE0ODtcbiAgICAgIGNvbnN0IGJvdHRvbVBhbmVsID0gTWF0aC5taW4oMzQwLCB0aGlzLmhlaWdodCAqIDAuNCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICB4OiAxMixcbiAgICAgICAgeTogdG9wT2Zmc2V0LFxuICAgICAgICB3OiBNYXRoLm1heCgyMDAsIHRoaXMud2lkdGggLSAyNCksXG4gICAgICAgIGg6IE1hdGgubWF4KDE4MCwgdGhpcy5oZWlnaHQgLSB0b3BPZmZzZXQgLSBib3R0b21QYW5lbCAtIDY0KSxcbiAgICAgIH07XG4gICAgfVxuICAgIGNvbnN0IHBhbmVsV2lkdGggPSB0aGlzLndpZHRoIDwgOTYwID8gMzEwIDogMzcwO1xuICAgIGNvbnN0IHRvcE9mZnNldCA9IDExNDtcbiAgICBjb25zdCBib3R0b21PZmZzZXQgPSA2ODtcbiAgICByZXR1cm4ge1xuICAgICAgeDogMTYsXG4gICAgICB5OiB0b3BPZmZzZXQsXG4gICAgICB3OiBNYXRoLm1heCgyNjAsIHRoaXMud2lkdGggLSBwYW5lbFdpZHRoIC0gMzYpLFxuICAgICAgaDogTWF0aC5tYXgoMjIwLCB0aGlzLmhlaWdodCAtIHRvcE9mZnNldCAtIGJvdHRvbU9mZnNldCksXG4gICAgfTtcbiAgfVxuXG4gIHVwZGF0ZShcbiAgICBkdDogbnVtYmVyLFxuICAgIGV2YWx1YXRpb246IEV2YWx1YXRpb25SZXN1bHQsXG4gICAgc2ltUnVuOiBTaW11bGF0aW9uUnVuU3RhdGUsXG4gICAgaXNUaXRsZTogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICB0aGlzLnRpbWUgKz0gZHQ7XG4gICAgLy8gU3ByaW5nLWRhbXBlZCBiYWxhbmNlIHNjYWxlIGZ1bGNydW0gdGlsdFxuICAgIGNvbnN0IHRhcmdldFRpbHQgPSBldmFsdWF0aW9uLmJhbGFuY2VUaWx0O1xuICAgIHRoaXMuc21vb3RoVGlsdCArPSAodGFyZ2V0VGlsdCAtIHRoaXMuc21vb3RoVGlsdCkgKiBNYXRoLm1pbigxLCBkdCAqIDcpO1xuXG4gICAgLy8gRGVjYXkgc3dhcCBoaWdobGlnaHRzXG4gICAgZm9yIChjb25zdCBrZXkgb2YgT2JqZWN0LmtleXModGhpcy5zd2FwRmxhc2gpIGFzIFN1YnN5c3RlbUlkW10pIHtcbiAgICAgIGNvbnN0IHZhbCA9IHRoaXMuc3dhcEZsYXNoW2tleV0gPz8gMDtcbiAgICAgIGlmICh2YWwgPiAwKSB7XG4gICAgICAgIHRoaXMuc3dhcEZsYXNoW2tleV0gPSBNYXRoLm1heCgwLCB2YWwgLSBkdCAqIDIuNCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3Bhd24gdGhlcm1hbCAvIHdhdGVyIC8gZmFpbHVyZSBwYXJ0aWNsZXMgZHVyaW5nIGFjdGl2ZSBjaGFtYmVyIHRlc3Qgb3Igc3VidGxlIGlkbGUgcHJldmlld1xuICAgIGNvbnN0IHN0YWdlID0gdGhpcy5nZXRTdGFnZVJlY3QoaXNUaXRsZSk7XG4gICAgY29uc3QgY3ggPSBzdGFnZS54ICsgc3RhZ2UudyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHN0YWdlLnkgKyBzdGFnZS5oICogMC40NjtcbiAgICBjb25zdCBzY2FsZSA9IE1hdGgubWluKHN0YWdlLncgLyA2MjAsIHN0YWdlLmggLyA0MjApO1xuXG4gICAgaWYgKHNpbVJ1bi5hY3RpdmUgJiYgIWlzVGl0bGUpIHtcbiAgICAgIGNvbnN0IHNwYXduUmF0ZSA9IDE4ICogZHQ7XG4gICAgICBpZiAoTWF0aC5yYW5kb20oKSA8IHNwYXduUmF0ZSkge1xuICAgICAgICAvLyBCb2lsaW5nIGJ1YmJsZXMgaW4gY2hhbWJlclxuICAgICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgICB4OiBjeCAtIDEwICogc2NhbGUgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA2NSAqIHNjYWxlLFxuICAgICAgICAgIHk6IGN5ICsgMjAgKiBzY2FsZSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDMwICogc2NhbGUsXG4gICAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE0ICogc2NhbGUsXG4gICAgICAgICAgdnk6IC0oMjQgKyBNYXRoLnJhbmRvbSgpICogMjgpICogc2NhbGUsXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjcgKyBNYXRoLnJhbmRvbSgpICogMC41LFxuICAgICAgICAgIHNpemU6ICgzICsgTWF0aC5yYW5kb20oKSAqIDQpICogc2NhbGUsXG4gICAgICAgICAga2luZDogJ2J1YmJsZScsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCAxMiAqIGR0KSB7XG4gICAgICAgIC8vIENsZWFuIGRyb3BsZXRzIGV4aXRpbmcgY29uZGVuc2VyXG4gICAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICAgIHg6IGN4ICsgMTc1ICogc2NhbGUsXG4gICAgICAgICAgeTogY3kgKyAxMiAqIHNjYWxlICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTggKiBzY2FsZSxcbiAgICAgICAgICB2eDogKDE2ICsgTWF0aC5yYW5kb20oKSAqIDE0KSAqIHNjYWxlLFxuICAgICAgICAgIHZ5OiAoMjggKyBNYXRoLnJhbmRvbSgpICogMjQpICogc2NhbGUsXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjY1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgICAgc2l6ZTogKDMgKyBNYXRoLnJhbmRvbSgpICogMi41KSAqIHNjYWxlLFxuICAgICAgICAgIGtpbmQ6ICdkcm9wbGV0JyxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICBpZiAoIWV2YWx1YXRpb24udGhlcm1hbFBhc3MgJiYgc2ltUnVuLnByb2dyZXNzID4gMC40NSAmJiBNYXRoLnJhbmRvbSgpIDwgMTYgKiBkdCkge1xuICAgICAgICAvLyBXYXJuaW5nIHNwYXJrcyBuZWFyIG92ZXJoZWF0aW5nIGNvbXBvbmVudFxuICAgICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgICB4OiBjeCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE0MCAqIHNjYWxlLFxuICAgICAgICAgIHk6IGN5ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogODAgKiBzY2FsZSxcbiAgICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNjAgKiBzY2FsZSxcbiAgICAgICAgICB2eTogLSgzMCArIE1hdGgucmFuZG9tKCkgKiA0NSkgKiBzY2FsZSxcbiAgICAgICAgICBsaWZlOiAwLFxuICAgICAgICAgIG1heExpZmU6IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC4zLFxuICAgICAgICAgIHNpemU6ICgyLjUgKyBNYXRoLnJhbmRvbSgpICogMi41KSAqIHNjYWxlLFxuICAgICAgICAgIGtpbmQ6ICdzcGFyaycsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgaWYgKHAua2luZCA9PT0gJ2Ryb3BsZXQnKSB7XG4gICAgICAgIHAudnkgKz0gNDUgKiBkdDtcbiAgICAgIH1cbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHRoaXMucGFydGljbGVzLmxlbmd0aCA+IDkwKSB7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoMCwgdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gOTApO1xuICAgIH1cbiAgfVxuXG4gIHJlbmRlcihcbiAgICBsb2Fkb3V0OiBQcm90b3R5cGVMb2Fkb3V0LFxuICAgIHNlbGVjdGVkU2xvdDogU3Vic3lzdGVtSWQsXG4gICAgZXZhbHVhdGlvbjogRXZhbHVhdGlvblJlc3VsdCxcbiAgICBzaW1SdW46IFNpbXVsYXRpb25SdW5TdGF0ZSxcbiAgICBpc1RpdGxlOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNjYWxlKHRoaXMuZHByLCB0aGlzLmRwcik7XG5cbiAgICAvLyAxLiBEcmF3IGRyYWZ0aW5nIHBhcGVyIGJhY2tncm91bmQgKGNvdmVyIG1vZGUpXG4gICAgdGhpcy5kcmF3QmFja2dyb3VuZChjdHgpO1xuXG4gICAgY29uc3Qgc3RhZ2UgPSB0aGlzLmdldFN0YWdlUmVjdChpc1RpdGxlKTtcbiAgICBjb25zdCBjeCA9IHN0YWdlLnggKyBzdGFnZS53ICogMC41O1xuICAgIGNvbnN0IGN5ID0gc3RhZ2UueSArIHN0YWdlLmggKiAoaXNUaXRsZSA/IDAuNSA6IDAuNTIpO1xuICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgoMC40MiwgTWF0aC5taW4oc3RhZ2UudyAvIDY4MCwgc3RhZ2UuaCAvIDQ5MCkpO1xuXG4gICAgLy8gMi4gVGhlcm1hbCBjaGFtYmVyIGFtYmllbnQgZ2xvdyB3aGVuIHRlc3RpbmdcbiAgICBpZiAoc2ltUnVuLmFjdGl2ZSAmJiAhaXNUaXRsZSkge1xuICAgICAgdGhpcy5kcmF3VGhlcm1hbENoYW1iZXJFZmZlY3RzKGN0eCwgc3RhZ2UsIHNpbVJ1biwgZXZhbHVhdGlvbik7XG4gICAgfVxuXG4gICAgLy8gMy4gRHJhdyBibHVlcHJpbnQgc2NoZW1hdGljIGZyYW1lICYgZGltZW5zaW9uIGd1aWRlc1xuICAgIHRoaXMuZHJhd1NjaGVtYXRpY1BsYXRlKGN0eCwgY3gsIGN5LCBzY2FsZSwgaXNUaXRsZSk7XG5cbiAgICAvLyA0LiBEcmF3IHB1cmlmaWVyIHN1YnN5c3RlbXMgaW4gdG9wLWRvd24gZW5naW5lZXJpbmcgdmlld1xuICAgIHRoaXMuaGl0Wm9uZXMgPSBbXTtcbiAgICB0aGlzLmRyYXdQdXJpZmllckFzc2VtYmx5KGN0eCwgY3gsIGN5LCBzY2FsZSwgbG9hZG91dCwgc2VsZWN0ZWRTbG90LCBldmFsdWF0aW9uLCBzaW1SdW4sIGlzVGl0bGUpO1xuXG4gICAgLy8gNS4gRHJhdyBsaXZlIHBhcnRpY2xlc1xuICAgIHRoaXMuZHJhd1BhcnRpY2xlcyhjdHgpO1xuXG4gICAgLy8gNi4gRHJhdyBCYWxhbmNlIFNjYWxlIEZ1bGNydW0gYmVsb3cgc2NoZW1hdGljICh3aGVuIHBsYXlpbmcgJiBlbm91Z2ggdmVydGljYWwgcm9vbSlcbiAgICBpZiAoIWlzVGl0bGUgJiYgc3RhZ2UuaCA+PSAyNDUpIHtcbiAgICAgIGNvbnN0IHNjYWxlWSA9IHN0YWdlLnkgKyBzdGFnZS5oIC0gNDYgKiBNYXRoLm1pbigxLCBzY2FsZSArIDAuMTUpO1xuICAgICAgdGhpcy5kcmF3QmFsYW5jZUZ1bGNydW0oY3R4LCBjeCwgc2NhbGVZLCBNYXRoLm1pbigxLCBzY2FsZSAqIDEuMDUpLCBldmFsdWF0aW9uKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFja2dyb3VuZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y1ZjJlOCc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIGlmICh0aGlzLmJnUmVhZHkpIHtcbiAgICAgIGNvbnN0IGl3ID0gdGhpcy5iZ0ltZy5uYXR1cmFsV2lkdGggfHwgMjA0ODtcbiAgICAgIGNvbnN0IGloID0gdGhpcy5iZ0ltZy5uYXR1cmFsSGVpZ2h0IHx8IDEwMjQ7XG4gICAgICBjb25zdCByID0gTWF0aC5tYXgodGhpcy53aWR0aCAvIGl3LCB0aGlzLmhlaWdodCAvIGloKTtcbiAgICAgIGNvbnN0IGR3ID0gaXcgKiByO1xuICAgICAgY29uc3QgZGggPSBpaCAqIHI7XG4gICAgICBjb25zdCBkeCA9ICh0aGlzLndpZHRoIC0gZHcpICogMC41O1xuICAgICAgY29uc3QgZHkgPSAodGhpcy5oZWlnaHQgLSBkaCkgKiAwLjU7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWcsIGR4LCBkeSwgZHcsIGRoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgY3Jpc3AgZW5naW5lZXJpbmcgZ3JpZCByZWluZm9yY2VtZW50XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzAsIDY0LCAxMDgsIDAuMDU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3Qgc3RlcCA9IDMyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8IHRoaXMud2lkdGg7IHggKz0gc3RlcCkge1xuICAgICAgY3R4Lm1vdmVUbyh4ICsgMC41LCAwKTtcbiAgICAgIGN0eC5saW5lVG8oeCArIDAuNSwgdGhpcy5oZWlnaHQpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IHRoaXMuaGVpZ2h0OyB5ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSArIDAuNSk7XG4gICAgICBjdHgubGluZVRvKHRoaXMud2lkdGgsIHkgKyAwLjUpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUaGVybWFsQ2hhbWJlckVmZmVjdHMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc3RhZ2U6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHc6IG51bWJlcjsgaDogbnVtYmVyIH0sXG4gICAgc2ltUnVuOiBTaW11bGF0aW9uUnVuU3RhdGUsXG4gICAgZXZhbHVhdGlvbjogRXZhbHVhdGlvblJlc3VsdFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBoZWF0SW50ZW5zaXR5ID0gTWF0aC5taW4oMSwgKHNpbVJ1bi5jdXJyZW50VGVtcCAtIDI1KSAvIDE0NSk7XG4gICAgY29uc3Qgb3ZlcmhlYXRlZCA9ICFldmFsdWF0aW9uLnRoZXJtYWxQYXNzICYmIHNpbVJ1bi5wcm9ncmVzcyA+IDAuNDU7XG5cbiAgICAvLyBXYXJtIHNvbGFyIGNoYW1iZXIgcGVyaW1ldGVyIHdhc2hcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgc3RhZ2UueCArIHN0YWdlLncgKiAwLjUsXG4gICAgICBzdGFnZS55ICsgc3RhZ2UuaCAqIDAuNDUsXG4gICAgICAzMCxcbiAgICAgIHN0YWdlLnggKyBzdGFnZS53ICogMC41LFxuICAgICAgc3RhZ2UueSArIHN0YWdlLmggKiAwLjQ1LFxuICAgICAgTWF0aC5tYXgoc3RhZ2Uudywgc3RhZ2UuaCkgKiAwLjZcbiAgICApO1xuICAgIGlmIChvdmVyaGVhdGVkKSB7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgyMzksIDY4LCA2OCwgJHswLjE0ICsgMC4wOCAqIE1hdGguc2luKHRoaXMudGltZSAqIDEyKX0pYCk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyMzksIDY4LCA2OCwgMC4wMiknKTtcbiAgICB9IGVsc2Uge1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjQ1LCAxNTgsIDExLCAkezAuMTYgKiBoZWF0SW50ZW5zaXR5fSlgKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC4wMSknKTtcbiAgICB9XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KHN0YWdlLngsIHN0YWdlLnksIHN0YWdlLncsIHN0YWdlLmgpO1xuXG4gICAgLy8gQW5pbWF0ZWQgZGlhZ29uYWwgc3VuYmVhbXMgc3dlZXBpbmcgYWNyb3NzIGNvbGxlY3RvclxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gb3ZlcmhlYXRlZFxuICAgICAgPyAncmdiYSgyMzksIDY4LCA2OCwgMC4yMiknXG4gICAgICA6IGByZ2JhKDI0NSwgMTU4LCAxMSwgJHswLjE4ICsgMC4xNCAqIGhlYXRJbnRlbnNpdHl9KWA7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY29uc3Qgb2Zmc2V0ID0gKHRoaXMudGltZSAqIDQyKSAlIDQ4O1xuICAgIGZvciAobGV0IGkgPSAtMzsgaSA8PSA1OyBpKyspIHtcbiAgICAgIGNvbnN0IGJ4ID0gc3RhZ2UueCArIHN0YWdlLncgKiAwLjIyICsgaSAqIDQ4ICsgb2Zmc2V0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhieCAtIDQwLCBzdGFnZS55ICsgMTApO1xuICAgICAgY3R4LmxpbmVUbyhieCArIDIwLCBzdGFnZS55ICsgc3RhZ2UuaCAqIDAuNjIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2NoZW1hdGljUGxhdGUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHNjYWxlOiBudW1iZXIsXG4gICAgaXNUaXRsZTogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBwdyA9IDU2MCAqIHNjYWxlO1xuICAgIGNvbnN0IHBoID0gMjg1ICogc2NhbGU7XG4gICAgY29uc3QgeCA9IGN4IC0gcHcgKiAwLjU7XG4gICAgY29uc3QgeSA9IGN5IC0gcGggKiAwLjU7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIENyaXNwIGJsdWVwcmludCBib3JkZXIgZnJhbWVcbiAgICBjdHguZmlsbFN0eWxlID0gaXNUaXRsZSA/ICdyZ2JhKDI1NSwgMjUzLCAyNDcsIDAuNjUpJyA6ICdyZ2JhKDI1NSwgMjUzLCAyNDcsIDAuODIpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzFlNDA2Yyc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHgsIHksIHB3LCBwaCwgMTAgKiBzY2FsZSk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBJbm5lciBkYXNoZWQgdGVjaG5pY2FsIGRyYWZ0aW5nIGJvcmRlclxuICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgNV0pO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDMwLCA2NCwgMTA4LCAwLjI1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4ICsgOCAqIHNjYWxlLCB5ICsgOCAqIHNjYWxlLCBwdyAtIDE2ICogc2NhbGUsIHBoIC0gMTYgKiBzY2FsZSwgNiAqIHNjYWxlKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIENvcm5lciByZWdpc3RyYXRpb24gdGlja3MgJiBzY2hlbWF0aWMgdGl0bGUgc3RhbXBcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxZTQwNmMnO1xuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDEwLCBNYXRoLnJvdW5kKDExICogc2NhbGUpKX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LmZpbGxUZXh0KCdGSUcuIDAxIFx1MjAxNCBUT1AtRE9XTiBTT0xBUiBQVVJJRklFUiBCRU5DSCcsIHggKyAxNiAqIHNjYWxlLCB5ICsgMjMgKiBzY2FsZSk7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNDc1NTY5JztcbiAgICBjdHguZmlsbFRleHQoJ1NDQUxFIDE6MTAgXHUyMDIyIFRIRVJNQUwgUklHJywgeCArIHB3IC0gMTYgKiBzY2FsZSwgeSArIDIzICogc2NhbGUpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQdXJpZmllckFzc2VtYmx5KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBzY2FsZTogbnVtYmVyLFxuICAgIGxvYWRvdXQ6IFByb3RvdHlwZUxvYWRvdXQsXG4gICAgc2VsZWN0ZWRTbG90OiBTdWJzeXN0ZW1JZCxcbiAgICBldmFsdWF0aW9uOiBFdmFsdWF0aW9uUmVzdWx0LFxuICAgIHNpbVJ1bjogU2ltdWxhdGlvblJ1blN0YXRlLFxuICAgIGlzVGl0bGU6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY29sbGVjdG9yID0gZ2V0Q29tcG9uZW50QnlJZChsb2Fkb3V0LmNvbGxlY3Rvcik7XG4gICAgY29uc3QgY2hhbWJlciA9IGdldENvbXBvbmVudEJ5SWQobG9hZG91dC5jaGFtYmVyKTtcbiAgICBjb25zdCBjb25kZW5zZXIgPSBnZXRDb21wb25lbnRCeUlkKGxvYWRvdXQuY29uZGVuc2VyKTtcbiAgICBjb25zdCBmcmFtZSA9IGdldENvbXBvbmVudEJ5SWQobG9hZG91dC5mcmFtZSk7XG5cbiAgICBjb25zdCBzaG93V2FycCA9IChzdWI6IFN1YnN5c3RlbUlkKTogYm9vbGVhbiA9PlxuICAgICAgc2ltUnVuLmFjdGl2ZSAmJiBzaW1SdW4ucHJvZ3Jlc3MgPiAwLjQyICYmIGV2YWx1YXRpb24uZmFpbGluZ1N1YnN5c3RlbXMuaW5jbHVkZXMoc3ViKTtcblxuICAgIC8vIC0tLSA0LiBGUkFNRSAmIEhPVVNJTkcgKG91dGVyIHN0cnVjdHVyYWwgY2hhc3NpcykgLS0tXG4gICAgY29uc3QgZnJhbWVSZWN0ID0ge1xuICAgICAgeDogY3ggLSAyMzUgKiBzY2FsZSxcbiAgICAgIHk6IGN5IC0gOTIgKiBzY2FsZSxcbiAgICAgIHc6IDQ3MCAqIHNjYWxlLFxuICAgICAgaDogMTk4ICogc2NhbGUsXG4gICAgfTtcbiAgICB0aGlzLmRyYXdGcmFtZUNvbXBvbmVudChjdHgsIGZyYW1lUmVjdCwgZnJhbWUuaWQsIHNlbGVjdGVkU2xvdCA9PT0gJ2ZyYW1lJyAmJiAhaXNUaXRsZSwgc2hvd1dhcnAoJ2ZyYW1lJyksIHNjYWxlKTtcblxuICAgIC8vIEZsb3cgcGlwZXMgY29ubmVjdGluZyBDb2xsZWN0b3IgLT4gQm9pbGVyIC0+IENvbmRlbnNlciAtPiBDYXJhZmVcbiAgICB0aGlzLmRyYXdQaXBpbmcoY3R4LCBjeCwgY3ksIHNjYWxlLCBzaW1SdW4uYWN0aXZlKTtcblxuICAgIC8vIC0tLSAxLiBTT0xBUiBDT0xMRUNUT1IgKGxlZnQgem9uZSkgLS0tXG4gICAgY29uc3QgY29sUmVjdCA9IHtcbiAgICAgIHg6IGN4IC0gMjE2ICogc2NhbGUsXG4gICAgICB5OiBjeSAtIDY0ICogc2NhbGUsXG4gICAgICB3OiAxMzggKiBzY2FsZSxcbiAgICAgIGg6IDE0MCAqIHNjYWxlLFxuICAgIH07XG4gICAgdGhpcy5kcmF3Q29sbGVjdG9yQ29tcG9uZW50KGN0eCwgY29sUmVjdCwgY29sbGVjdG9yLmlkLCBzZWxlY3RlZFNsb3QgPT09ICdjb2xsZWN0b3InICYmICFpc1RpdGxlLCBzaG93V2FycCgnY29sbGVjdG9yJyksIHNjYWxlKTtcblxuICAgIC8vIC0tLSAyLiBCT0lMSU5HIENIQU1CRVIgKGNlbnRlciB6b25lKSAtLS1cbiAgICBjb25zdCBjaFJlY3QgPSB7XG4gICAgICB4OiBjeCAtIDU4ICogc2NhbGUsXG4gICAgICB5OiBjeSAtIDU4ICogc2NhbGUsXG4gICAgICB3OiAxMTggKiBzY2FsZSxcbiAgICAgIGg6IDEyOCAqIHNjYWxlLFxuICAgIH07XG4gICAgdGhpcy5kcmF3Q2hhbWJlckNvbXBvbmVudChjdHgsIGNoUmVjdCwgY2hhbWJlci5pZCwgc2VsZWN0ZWRTbG90ID09PSAnY2hhbWJlcicgJiYgIWlzVGl0bGUsIHNob3dXYXJwKCdjaGFtYmVyJyksIHNjYWxlLCBzaW1SdW4pO1xuXG4gICAgLy8gLS0tIDMuIENPTkRFTlNFUiBDT0lMIChyaWdodCB6b25lKSAtLS1cbiAgICBjb25zdCBjb25SZWN0ID0ge1xuICAgICAgeDogY3ggKyA4MiAqIHNjYWxlLFxuICAgICAgeTogY3kgLSA1OCAqIHNjYWxlLFxuICAgICAgdzogMTI4ICogc2NhbGUsXG4gICAgICBoOiAxMjggKiBzY2FsZSxcbiAgICB9O1xuICAgIHRoaXMuZHJhd0NvbmRlbnNlckNvbXBvbmVudChjdHgsIGNvblJlY3QsIGNvbmRlbnNlci5pZCwgc2VsZWN0ZWRTbG90ID09PSAnY29uZGVuc2VyJyAmJiAhaXNUaXRsZSwgc2hvd1dhcnAoJ2NvbmRlbnNlcicpLCBzY2FsZSwgc2ltUnVuKTtcblxuICAgIC8vIENsZWFuIHdhdGVyIGNvbGxlY3Rpb24gYmVha2VyIGluZGljYXRvciAoZmFyIHJpZ2h0IGluc2lkZSBmcmFtZSlcbiAgICB0aGlzLmRyYXdDbGVhbldhdGVyT3V0cHV0KGN0eCwgY3ggKyAyMTUgKiBzY2FsZSwgY3kgKyA1NiAqIHNjYWxlLCBzY2FsZSwgZXZhbHVhdGlvbi50b3RhbE91dHB1dCwgc2ltUnVuKTtcblxuICAgIC8vIFJlZ2lzdGVyIGNsaWNrYWJsZSBoaXQgem9uZXMgKGlubmVyIHBhcnRzIGZpcnN0LCBmcmFtZSBhcyBmYWxsYmFjaylcbiAgICBpZiAoIWlzVGl0bGUpIHtcbiAgICAgIHRoaXMuaGl0Wm9uZXMucHVzaChcbiAgICAgICAgeyBzbG90OiAnY29sbGVjdG9yJywgLi4uY29sUmVjdCB9LFxuICAgICAgICB7IHNsb3Q6ICdjaGFtYmVyJywgLi4uY2hSZWN0IH0sXG4gICAgICAgIHsgc2xvdDogJ2NvbmRlbnNlcicsIC4uLmNvblJlY3QgfSxcbiAgICAgICAgeyBzbG90OiAnZnJhbWUnLCAuLi5mcmFtZVJlY3QgfVxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IGNyaXNwIGNvbXBvbmVudCBsYWJlbHMgJiBjYWxsb3V0IHBpbnNcbiAgICB0aGlzLmRyYXdDYWxsb3V0VGFnKGN0eCwgY29sUmVjdC54ICsgY29sUmVjdC53ICogMC41LCBjb2xSZWN0LnkgKyBjb2xSZWN0LmggKyAxNSAqIHNjYWxlLCBgMS4gJHtjb2xsZWN0b3Iuc2hvcnROYW1lfWAsIHNlbGVjdGVkU2xvdCA9PT0gJ2NvbGxlY3RvcicgJiYgIWlzVGl0bGUsIHNob3dXYXJwKCdjb2xsZWN0b3InKSwgc2NhbGUpO1xuICAgIHRoaXMuZHJhd0NhbGxvdXRUYWcoY3R4LCBjaFJlY3QueCArIGNoUmVjdC53ICogMC41LCBjaFJlY3QueSArIGNoUmVjdC5oICsgMTUgKiBzY2FsZSwgYDIuICR7Y2hhbWJlci5zaG9ydE5hbWV9YCwgc2VsZWN0ZWRTbG90ID09PSAnY2hhbWJlcicgJiYgIWlzVGl0bGUsIHNob3dXYXJwKCdjaGFtYmVyJyksIHNjYWxlKTtcbiAgICB0aGlzLmRyYXdDYWxsb3V0VGFnKGN0eCwgY29uUmVjdC54ICsgY29uUmVjdC53ICogMC41LCBjb25SZWN0LnkgKyBjb25SZWN0LmggKyAxNSAqIHNjYWxlLCBgMy4gJHtjb25kZW5zZXIuc2hvcnROYW1lfWAsIHNlbGVjdGVkU2xvdCA9PT0gJ2NvbmRlbnNlcicgJiYgIWlzVGl0bGUsIHNob3dXYXJwKCdjb25kZW5zZXInKSwgc2NhbGUpO1xuICAgIHRoaXMuZHJhd0NhbGxvdXRUYWcoY3R4LCBjeCwgZnJhbWVSZWN0LnkgLSAxMCAqIHNjYWxlLCBgNC4gJHtmcmFtZS5zaG9ydE5hbWV9YCwgc2VsZWN0ZWRTbG90ID09PSAnZnJhbWUnICYmICFpc1RpdGxlLCBzaG93V2FycCgnZnJhbWUnKSwgc2NhbGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGlwaW5nKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBzY2FsZTogbnVtYmVyLFxuICAgIGlzVGVzdGluZzogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMzM0MTU1JztcbiAgICBjdHgubGluZVdpZHRoID0gNyAqIHNjYWxlO1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcblxuICAgIC8vIENvbGxlY3RvciAtPiBDaGFtYmVyIHRoZXJtYWwgY29uZHVpdFxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4IC0gNzggKiBzY2FsZSwgY3kgKyA2ICogc2NhbGUpO1xuICAgIGN0eC5saW5lVG8oY3ggLSA1OCAqIHNjYWxlLCBjeSArIDYgKiBzY2FsZSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQ2hhbWJlciAtPiBDb25kZW5zZXIgc3RlYW0gbGluZVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4ICsgNjAgKiBzY2FsZSwgY3kgKyA2ICogc2NhbGUpO1xuICAgIGN0eC5saW5lVG8oY3ggKyA4MiAqIHNjYWxlLCBjeSArIDYgKiBzY2FsZSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQW5pbWF0ZWQgZmxvdyBkYXNoZXMgaW5zaWRlIHBpcGVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gaXNUZXN0aW5nID8gJyNmOTczMTYnIDogJyMzOGJkZjgnO1xuICAgIGN0eC5saW5lV2lkdGggPSAzICogc2NhbGU7XG4gICAgY3R4LnNldExpbmVEYXNoKFs2ICogc2NhbGUsIDYgKiBzY2FsZV0pO1xuICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IC10aGlzLnRpbWUgKiAoaXNUZXN0aW5nID8gNTUgOiAyMik7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3ggLSA3OCAqIHNjYWxlLCBjeSArIDYgKiBzY2FsZSk7XG4gICAgY3R4LmxpbmVUbyhjeCAtIDU4ICogc2NhbGUsIGN5ICsgNiAqIHNjYWxlKTtcbiAgICBjdHgubW92ZVRvKGN4ICsgNjAgKiBzY2FsZSwgY3kgKyA2ICogc2NhbGUpO1xuICAgIGN0eC5saW5lVG8oY3ggKyA4MiAqIHNjYWxlLCBjeSArIDYgKiBzY2FsZSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdGcmFtZUNvbXBvbmVudChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICByOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9LFxuICAgIHBhcnRJZDogc3RyaW5nLFxuICAgIHNlbGVjdGVkOiBib29sZWFuLFxuICAgIHdhcnBlZDogYm9vbGVhbixcbiAgICBzY2FsZTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGZsYXNoID0gdGhpcy5zd2FwRmxhc2guZnJhbWUgPz8gMDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGlmICh3YXJwZWQpIHtcbiAgICAgIGN0eC50cmFuc2xhdGUoTWF0aC5zaW4odGhpcy50aW1lICogMzgpICogMi41ICogc2NhbGUsIDApO1xuICAgIH1cblxuICAgIGNvbnN0IHN0cm9rZSA9IHdhcnBlZFxuICAgICAgPyAnI2RjMjYyNidcbiAgICAgIDogc2VsZWN0ZWRcbiAgICAgICAgPyAnIzAyODRjNydcbiAgICAgICAgOiBwYXJ0SWQgPT09ICdmcmFtZV9jb21wb3NpdGUnXG4gICAgICAgICAgPyAnIzI1NjNlYidcbiAgICAgICAgICA6IHBhcnRJZCA9PT0gJ2ZyYW1lX2FsdW1pbnVtJ1xuICAgICAgICAgICAgPyAnIzQ3NTU2OSdcbiAgICAgICAgICAgIDogJyMxZTI5M2InO1xuXG4gICAgY29uc3QgZmlsbCA9XG4gICAgICBwYXJ0SWQgPT09ICdmcmFtZV9jb21wb3NpdGUnXG4gICAgICAgID8gJ3JnYmEoMjE5LCAyMzQsIDI1NCwgMC40NSknXG4gICAgICAgIDogcGFydElkID09PSAnZnJhbWVfYWx1bWludW0nXG4gICAgICAgICAgPyAncmdiYSgyMjYsIDIzMiwgMjQwLCAwLjQ1KSdcbiAgICAgICAgICA6ICdyZ2JhKDIwMywgMjEzLCAyMjUsIDAuNTUpJztcblxuICAgIGN0eC5maWxsU3R5bGUgPSBmbGFzaCA+IDAgPyBgcmdiYSgxNCwgMTY1LCAyMzMsICR7MC4yMiAqIGZsYXNofSlgIDogZmlsbDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdHJva2U7XG4gICAgY3R4LmxpbmVXaWR0aCA9IChwYXJ0SWQgPT09ICdmcmFtZV9zdGVlbCcgPyA1LjUgOiBwYXJ0SWQgPT09ICdmcmFtZV9hbHVtaW51bScgPyAzLjggOiAzLjApICogc2NhbGU7XG5cbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHIueCwgci55LCByLncsIHIuaCwgKHBhcnRJZCA9PT0gJ2ZyYW1lX2NvbXBvc2l0ZScgPyAyMiA6IDgpICogc2NhbGUpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3RydWN0dXJhbCBkZXRhaWxzIHBlciBmcmFtZSB0eXBlXG4gICAgaWYgKHBhcnRJZCA9PT0gJ2ZyYW1lX3N0ZWVsJykge1xuICAgICAgLy8gQ29ybmVyIGd1c3NldCBwbGF0ZXMgJiBib2x0c1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMzM0MTU1JztcbiAgICAgIGNvbnN0IGIgPSAxMCAqIHNjYWxlO1xuICAgICAgZm9yIChjb25zdCBbYngsIGJ5XSBvZiBbXG4gICAgICAgIFtyLnggKyBiLCByLnkgKyBiXSxcbiAgICAgICAgW3IueCArIHIudyAtIGIsIHIueSArIGJdLFxuICAgICAgICBbci54ICsgYiwgci55ICsgci5oIC0gYl0sXG4gICAgICAgIFtyLnggKyByLncgLSBiLCByLnkgKyByLmggLSBiXSxcbiAgICAgIF0pIHtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKGJ4LCBieSwgNCAqIHNjYWxlLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChwYXJ0SWQgPT09ICdmcmFtZV9hbHVtaW51bScpIHtcbiAgICAgIC8vIExpZ2h0d2VpZ2h0IHR1YnVsYXIgY29ybmVyIHJhaWxzXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg3MSwgODUsIDEwNSwgMC40NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNSAqIHNjYWxlO1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCByLnggKyA2ICogc2NhbGUsIHIueSArIDYgKiBzY2FsZSwgci53IC0gMTIgKiBzY2FsZSwgci5oIC0gMTIgKiBzY2FsZSwgNSAqIHNjYWxlKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gQ29tcG9zaXRlIGFlcm9keW5hbWljIHJpYnNcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM3LCA5OSwgMjM1LCAwLjM1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41ICogc2NhbGU7XG4gICAgICBjdHguc2V0TGluZURhc2goWzggKiBzY2FsZSwgNCAqIHNjYWxlXSk7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHIueCArIDcgKiBzY2FsZSwgci55ICsgNyAqIHNjYWxlLCByLncgLSAxNCAqIHNjYWxlLCByLmggLSAxNCAqIHNjYWxlLCAxNiAqIHNjYWxlKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NvbGxlY3RvckNvbXBvbmVudChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICByOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9LFxuICAgIHBhcnRJZDogc3RyaW5nLFxuICAgIHNlbGVjdGVkOiBib29sZWFuLFxuICAgIHdhcnBlZDogYm9vbGVhbixcbiAgICBzY2FsZTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGZsYXNoID0gdGhpcy5zd2FwRmxhc2guY29sbGVjdG9yID8/IDA7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBpZiAod2FycGVkKSBjdHgudHJhbnNsYXRlKE1hdGguc2luKHRoaXMudGltZSAqIDQyKSAqIDMgKiBzY2FsZSwgMCk7XG5cbiAgICBjb25zdCBjeCA9IHIueCArIHIudyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHIueSArIHIuaCAqIDAuNTtcblxuICAgIC8vIFNlbGVjdGlvbiBoYWxvXG4gICAgaWYgKHNlbGVjdGVkIHx8IGZsYXNoID4gMCkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHNlbGVjdGVkID8gJ3JnYmEoMiwgMTMyLCAxOTksIDAuMTIpJyA6IGByZ2JhKDE0LCAxNjUsIDIzMywgJHswLjI1ICogZmxhc2h9KWA7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzAyODRjNyc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMiAqIHNjYWxlO1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCByLnggLSA1ICogc2NhbGUsIHIueSAtIDUgKiBzY2FsZSwgci53ICsgMTAgKiBzY2FsZSwgci5oICsgMTAgKiBzY2FsZSwgMTAgKiBzY2FsZSk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIGlmIChwYXJ0SWQgPT09ICdjb2xsZWN0b3JfYWJzb3JiZXInKSB7XG4gICAgICAvLyBNYXR0ZSBCbGFjayBBYnNvcmJlcjogZGFyayByaWJiZWQgc29sYXIgYWJzb3JiZXIgcGxhdGVcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzFlMjkzYic7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSB3YXJwZWQgPyAnI2RjMjYyNicgOiAnIzBmMTcyYSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41ICogc2NhbGU7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHIueCArIDggKiBzY2FsZSwgci55ICsgOCAqIHNjYWxlLCByLncgLSAxNiAqIHNjYWxlLCByLmggLSAxNiAqIHNjYWxlLCA2ICogc2NhbGUpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM0NzU1NjknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNSAqIHNjYWxlO1xuICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPD0gNTsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGx5ID0gci55ICsgOCAqIHNjYWxlICsgKChyLmggLSAxNiAqIHNjYWxlKSAvIDYpICogaTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHIueCArIDE0ICogc2NhbGUsIGx5KTtcbiAgICAgICAgY3R4LmxpbmVUbyhyLnggKyByLncgLSAxNCAqIHNjYWxlLCBseSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHBhcnRJZCA9PT0gJ2NvbGxlY3Rvcl9mcmVzbmVsJykge1xuICAgICAgLy8gRnJlc25lbCBBY3J5bGljIExlbnM6IHRyYW5zbHVjZW50IGN5YW4gc3F1YXJlIHdpdGggY29uY2VudHJpYyBvcHRpY2FsIHJpbmdzXG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTg2LCAyMzAsIDI1MywgMC44NSknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gd2FycGVkID8gJyNkYzI2MjYnIDogJyMwMjg0YzcnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNSAqIHNjYWxlO1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCByLnggKyA4ICogc2NhbGUsIHIueSArIDggKiBzY2FsZSwgci53IC0gMTYgKiBzY2FsZSwgci5oIC0gMTYgKiBzY2FsZSwgMTAgKiBzY2FsZSk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyLCAxMzIsIDE5OSwgMC41NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNiAqIHNjYWxlO1xuICAgICAgZm9yIChsZXQgcmFkID0gMTI7IHJhZCA8PSA0ODsgcmFkICs9IDExKSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhjeCwgY3ksIHJhZCAqIHNjYWxlLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICAgIC8vIEJyaWdodCBmb2NhbCBkb3RcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y1OWUwYic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgNSAqIHNjYWxlLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBQYXJhYm9saWMgR2xhc3MgTWlycm9yOiBsYXJnZSByZWZsZWN0aXZlIG1ldGFsbGljIGRpc2ggd2l0aCBzcGVjdWxhciBjcm9zcy1hcmNcbiAgICAgIGNvbnN0IHJhZCA9IE1hdGgubWluKHIudywgci5oKSAqIDAuNDQ7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGN4IC0gcmFkICogMC4yNSwgY3kgLSByYWQgKiAwLjI1LCA0LCBjeCwgY3ksIHJhZCk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgwLCAnI2ZmZmZmZicpO1xuICAgICAgZy5hZGRDb2xvclN0b3AoMC41NSwgJyNiYWU2ZmQnKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDEsICcjMDM2OWExJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHdhcnBlZCA/ICcjZGMyNjI2JyA6ICcjMGM0YTZlJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzLjIgKiBzY2FsZTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY3gsIGN5LCByYWQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIEZvY2FsIHN0cnV0c1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxZTI5M2InO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIgKiBzY2FsZTtcbiAgICAgIGZvciAobGV0IGEgPSAwOyBhIDwgMzsgYSsrKSB7XG4gICAgICAgIGNvbnN0IGFuZyA9IChhICogTWF0aC5QSSAqIDIpIC8gMyArIE1hdGguUEkgLyA2O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oY3ggKyBNYXRoLmNvcyhhbmcpICogcmFkLCBjeSArIE1hdGguc2luKGFuZykgKiByYWQpO1xuICAgICAgICBjdHgubGluZVRvKGN4LCBjeSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y5NzMxNic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgNyAqIHNjYWxlLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIGlmICh3YXJwZWQpIHtcbiAgICAgIHRoaXMuZHJhd1dhcnBCYWRnZShjdHgsIGN4LCBjeSwgc2NhbGUpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2hhbWJlckNvbXBvbmVudChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICByOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9LFxuICAgIHBhcnRJZDogc3RyaW5nLFxuICAgIHNlbGVjdGVkOiBib29sZWFuLFxuICAgIHdhcnBlZDogYm9vbGVhbixcbiAgICBzY2FsZTogbnVtYmVyLFxuICAgIHNpbVJ1bjogU2ltdWxhdGlvblJ1blN0YXRlXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGZsYXNoID0gdGhpcy5zd2FwRmxhc2guY2hhbWJlciA/PyAwO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgaWYgKHdhcnBlZCkgY3R4LnRyYW5zbGF0ZShNYXRoLnNpbih0aGlzLnRpbWUgKiA0NSkgKiAzLjUgKiBzY2FsZSwgMCk7XG5cbiAgICBjb25zdCBjeCA9IHIueCArIHIudyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHIueSArIHIuaCAqIDAuNTtcblxuICAgIGlmIChzZWxlY3RlZCB8fCBmbGFzaCA+IDApIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzZWxlY3RlZCA/ICdyZ2JhKDIsIDEzMiwgMTk5LCAwLjEyKScgOiBgcmdiYSgxNCwgMTY1LCAyMzMsICR7MC4yNSAqIGZsYXNofSlgO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMwMjg0YzcnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIgKiBzY2FsZTtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgci54IC0gNSAqIHNjYWxlLCByLnkgLSA1ICogc2NhbGUsIHIudyArIDEwICogc2NhbGUsIHIuaCArIDEwICogc2NhbGUsIDEwICogc2NhbGUpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICBjb25zdCByYWQgPSBNYXRoLm1pbihyLncsIHIuaCkgKiAwLjQyO1xuICAgIGNvbnN0IG91dGVyQ29sb3IgPVxuICAgICAgcGFydElkID09PSAnY2hhbWJlcl9jb3BwZXInXG4gICAgICAgID8gJyNiNDUzMDknXG4gICAgICAgIDogcGFydElkID09PSAnY2hhbWJlcl9zdGVlbCdcbiAgICAgICAgICA/ICcjNjQ3NDhiJ1xuICAgICAgICAgIDogJyNmNTllMGInO1xuXG4gICAgY29uc3QgZmlsbENvbG9yID1cbiAgICAgIHBhcnRJZCA9PT0gJ2NoYW1iZXJfY29wcGVyJ1xuICAgICAgICA/ICcjZmVkN2FhJ1xuICAgICAgICA6IHBhcnRJZCA9PT0gJ2NoYW1iZXJfc3RlZWwnXG4gICAgICAgICAgPyAnI2UyZThmMCdcbiAgICAgICAgICA6ICcjZmVmM2M3JztcblxuICAgIC8vIE91dGVyIHRhbmsgcmluZ1xuICAgIGN0eC5maWxsU3R5bGUgPSBmaWxsQ29sb3I7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gd2FycGVkID8gJyNkYzI2MjYnIDogb3V0ZXJDb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gKHBhcnRJZCA9PT0gJ2NoYW1iZXJfcG9seW1lcicgPyAyLjUgOiA0LjIpICogc2NhbGU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCByYWQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIElubmVyIHdhdGVyIGJhdGhcbiAgICBjb25zdCBoZWF0TWl4ID0gc2ltUnVuLmFjdGl2ZSA/IE1hdGgubWluKDEsIChzaW1SdW4uY3VycmVudFRlbXAgLSAzMCkgLyAxMzApIDogMC4xNTtcbiAgICBjdHguZmlsbFN0eWxlID0gaGVhdE1peCA+IDAuNiA/ICdyZ2JhKDI1MSwgMTQ2LCA2MCwgMC41NSknIDogJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjU1KSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCByYWQgKiAwLjcyLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFByZXNzdXJlIHJlbGllZiBnYXVnZSBjYXBcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxZTI5M2InO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgOCAqIHNjYWxlLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgNCAqIHNjYWxlLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGlmICh3YXJwZWQpIHtcbiAgICAgIHRoaXMuZHJhd1dhcnBCYWRnZShjdHgsIGN4LCBjeSwgc2NhbGUpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q29uZGVuc2VyQ29tcG9uZW50KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHI6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHc6IG51bWJlcjsgaDogbnVtYmVyIH0sXG4gICAgcGFydElkOiBzdHJpbmcsXG4gICAgc2VsZWN0ZWQ6IGJvb2xlYW4sXG4gICAgd2FycGVkOiBib29sZWFuLFxuICAgIHNjYWxlOiBudW1iZXIsXG4gICAgc2ltUnVuOiBTaW11bGF0aW9uUnVuU3RhdGVcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZmxhc2ggPSB0aGlzLnN3YXBGbGFzaC5jb25kZW5zZXIgPz8gMDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGlmICh3YXJwZWQpIGN0eC50cmFuc2xhdGUoTWF0aC5zaW4odGhpcy50aW1lICogNDApICogMyAqIHNjYWxlLCAwKTtcblxuICAgIGNvbnN0IGN4ID0gci54ICsgci53ICogMC41O1xuICAgIGNvbnN0IGN5ID0gci55ICsgci5oICogMC41O1xuXG4gICAgaWYgKHNlbGVjdGVkIHx8IGZsYXNoID4gMCkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHNlbGVjdGVkID8gJ3JnYmEoMiwgMTMyLCAxOTksIDAuMTIpJyA6IGByZ2JhKDE0LCAxNjUsIDIzMywgJHswLjI1ICogZmxhc2h9KWA7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzAyODRjNyc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMiAqIHNjYWxlO1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCByLnggLSA1ICogc2NhbGUsIHIueSAtIDUgKiBzY2FsZSwgci53ICsgMTAgKiBzY2FsZSwgci5oICsgMTAgKiBzY2FsZSwgMTAgKiBzY2FsZSk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIEJhY2tpbmcgY29vbGluZyB0cmF5XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0MSwgMjQ1LCAyNDksIDAuODUpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB3YXJwZWQgPyAnI2RjMjYyNicgOiAnIzY0NzQ4Yic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuOCAqIHNjYWxlO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgci54ICsgOCAqIHNjYWxlLCByLnkgKyAxMCAqIHNjYWxlLCByLncgLSAxNiAqIHNjYWxlLCByLmggLSAyMCAqIHNjYWxlLCA4ICogc2NhbGUpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU2VycGVudGluZSBjb25kZW5zZXIgY29pbFxuICAgIGNvbnN0IGNvaWxDb2xvciA9XG4gICAgICBwYXJ0SWQgPT09ICdjb25kZW5zZXJfY29wcGVyJ1xuICAgICAgICA/ICcjYzI0MTBjJ1xuICAgICAgICA6IHBhcnRJZCA9PT0gJ2NvbmRlbnNlcl9hbHVtaW51bSdcbiAgICAgICAgICA/ICcjNDc1NTY5J1xuICAgICAgICAgIDogJyMwZDk0ODgnO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gd2FycGVkID8gJyNkYzI2MjYnIDogY29pbENvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAocGFydElkID09PSAnY29uZGVuc2VyX2NvcHBlcicgPyA1LjIgOiA0KSAqIHNjYWxlO1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuXG4gICAgY29uc3QgbGVmdCA9IHIueCArIDIyICogc2NhbGU7XG4gICAgY29uc3QgcmlnaHQgPSByLnggKyByLncgLSAyMiAqIHNjYWxlO1xuICAgIGNvbnN0IHRvcCA9IHIueSArIDI0ICogc2NhbGU7XG4gICAgY29uc3Qgc3RlcFkgPSAoci5oIC0gNDggKiBzY2FsZSkgLyA0O1xuXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8obGVmdCwgdG9wKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY29uc3QgeTEgPSB0b3AgKyBpICogc3RlcFk7XG4gICAgICBjb25zdCB5MiA9IHkxICsgc3RlcFk7XG4gICAgICBjb25zdCB0YXJnZXRYID0gaSAlIDIgPT09IDAgPyByaWdodCA6IGxlZnQ7XG4gICAgICBjdHgubGluZVRvKHRhcmdldFgsIHkxKTtcbiAgICAgIGN0eC5saW5lVG8odGFyZ2V0WCwgeTIpO1xuICAgIH1cbiAgICBjdHgubGluZVRvKHJpZ2h0LCB0b3AgKyA0ICogc3RlcFkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEFsdW1pbnVtIGNvb2xpbmcgZmlucyBpZiBhbHVtaW51bSBjb25kZW5zZXJcbiAgICBpZiAocGFydElkID09PSAnY29uZGVuc2VyX2FsdW1pbnVtJykge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTAwLCAxMTYsIDEzOSwgMC41NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNCAqIHNjYWxlO1xuICAgICAgZm9yIChsZXQgeCA9IGxlZnQgKyAxMiAqIHNjYWxlOyB4IDwgcmlnaHQgLSA2ICogc2NhbGU7IHggKz0gMTIgKiBzY2FsZSkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oeCwgdG9wIC0gNCAqIHNjYWxlKTtcbiAgICAgICAgY3R4LmxpbmVUbyh4LCB0b3AgKyA0ICogc3RlcFkgKyA0ICogc2NhbGUpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGNvb2wgd2F0ZXIgaGlnaGxpZ2h0IHdoZW4gcnVubmluZ1xuICAgIGlmIChzaW1SdW4uYWN0aXZlKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNCwgMTY1LCAyMzMsIDAuNjUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyICogc2NhbGU7XG4gICAgICBjdHguc2V0TGluZURhc2goWzQgKiBzY2FsZSwgOCAqIHNjYWxlXSk7XG4gICAgICBjdHgubGluZURhc2hPZmZzZXQgPSAtdGhpcy50aW1lICogNDA7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIH1cblxuICAgIGlmICh3YXJwZWQpIHtcbiAgICAgIHRoaXMuZHJhd1dhcnBCYWRnZShjdHgsIGN4LCBjeSwgc2NhbGUpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2xlYW5XYXRlck91dHB1dChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHNjYWxlOiBudW1iZXIsXG4gICAgb3V0cHV0TGhyOiBudW1iZXIsXG4gICAgc2ltUnVuOiBTaW11bGF0aW9uUnVuU3RhdGVcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCB3ID0gMTYgKiBzY2FsZTtcbiAgICBjb25zdCBoID0gMzQgKiBzY2FsZTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMDI4NGM3JztcbiAgICBjdHgubGluZVdpZHRoID0gMS44ICogc2NhbGU7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4IC0gdyAqIDAuNSwgeSAtIGggKiAwLjUsIHcsIGgsIDQgKiBzY2FsZSk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjb25zdCBmaWxsUGN0ID0gc2ltUnVuLmFjdGl2ZSA/IE1hdGgubWluKDAuOSwgMC4yICsgc2ltUnVuLnByb2dyZXNzICogMC43KSA6IE1hdGgubWluKDAuODUsIG91dHB1dExociAvIDEwKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzOGJkZjgnO1xuICAgIGNvbnN0IGZoID0gKGggLSA0ICogc2NhbGUpICogZmlsbFBjdDtcbiAgICBjdHguZmlsbFJlY3QoeCAtIHcgKiAwLjUgKyAyICogc2NhbGUsIHkgKyBoICogMC41IC0gZmggLSAyICogc2NhbGUsIHcgLSA0ICogc2NhbGUsIGZoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3V2FycEJhZGdlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB4OiBudW1iZXIsIHk6IG51bWJlciwgc2NhbGU6IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZGMyNjI2JztcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHggLSAzNCAqIHNjYWxlLCB5IC0gMTIgKiBzY2FsZSwgNjggKiBzY2FsZSwgMjQgKiBzY2FsZSwgNiAqIHNjYWxlKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoMTAsIE1hdGgucm91bmQoMTEgKiBzY2FsZSkpfXB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoJ1dBUlBFRCEnLCB4LCB5ICsgMSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NhbGxvdXRUYWcoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICBsYWJlbDogc3RyaW5nLFxuICAgIHNlbGVjdGVkOiBib29sZWFuLFxuICAgIHdhcnBlZDogYm9vbGVhbixcbiAgICBzY2FsZTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgZm9udFNpemUgPSBNYXRoLm1heCgxMCwgTWF0aC5yb3VuZCgxMS41ICogc2NhbGUpKTtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtmb250U2l6ZX1weCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KGxhYmVsKS53aWR0aDtcbiAgICBjb25zdCBwdyA9IHR3ICsgMTYgKiBzY2FsZTtcbiAgICBjb25zdCBwaCA9IDIwICogc2NhbGU7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gd2FycGVkID8gJyNmZWUyZTInIDogc2VsZWN0ZWQgPyAnIzAyODRjNycgOiAnI2ZmZmZmZic7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gd2FycGVkID8gJyNkYzI2MjYnIDogc2VsZWN0ZWQgPyAnIzAzNjlhMScgOiAnIzk0YTNiOCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHggLSBwdyAqIDAuNSwgeSAtIHBoICogMC41LCBwdywgcGgsIDYgKiBzY2FsZSk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gd2FycGVkID8gJyNiOTFjMWMnIDogc2VsZWN0ZWQgPyAnI2ZmZmZmZicgOiAnIzFlMjkzYic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQobGFiZWwsIHgsIHkgKyAwLjUpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYWxhbmNlRnVsY3J1bShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgc2NhbGU6IG51bWJlcixcbiAgICBldmFsdWF0aW9uOiBFdmFsdWF0aW9uUmVzdWx0XG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgYmVhbUhhbGYgPSAxMjggKiBzY2FsZTtcbiAgICBjb25zdCBhbmdsZSA9IHRoaXMuc21vb3RoVGlsdCAqIDAuMjI7IC8vIHJhZGlhbnNcblxuICAgIC8vIFN1YnRsZSBiYWNraW5nIHBsYXRlXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMjUzLCAyNDcsIDAuODYpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgzMCwgNjQsIDEwOCwgMC4yMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBjeCAtIDE4OCAqIHNjYWxlLCBjeSAtIDM0ICogc2NhbGUsIDM3NiAqIHNjYWxlLCA2NCAqIHNjYWxlLCAxMCAqIHNjYWxlKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEZ1bGNydW0gdHJpYW5nbGVcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxZTQwNmMnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4LCBjeSAtIDQgKiBzY2FsZSk7XG4gICAgY3R4LmxpbmVUbyhjeCAtIDEyICogc2NhbGUsIGN5ICsgMTYgKiBzY2FsZSk7XG4gICAgY3R4LmxpbmVUbyhjeCArIDEyICogc2NhbGUsIGN5ICsgMTYgKiBzY2FsZSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBUaWx0aW5nIGJlYW1cbiAgICBjb25zdCBseCA9IGN4IC0gTWF0aC5jb3MoYW5nbGUpICogYmVhbUhhbGY7XG4gICAgY29uc3QgbHkgPSBjeSAtIDQgKiBzY2FsZSAtIE1hdGguc2luKGFuZ2xlKSAqIGJlYW1IYWxmO1xuICAgIGNvbnN0IHJ4ID0gY3ggKyBNYXRoLmNvcyhhbmdsZSkgKiBiZWFtSGFsZjtcbiAgICBjb25zdCByeSA9IGN5IC0gNCAqIHNjYWxlICsgTWF0aC5zaW4oYW5nbGUpICogYmVhbUhhbGY7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBldmFsdWF0aW9uLmFsbFBhc3NlZCA/ICcjMTU4MDNkJyA6ICcjMWU0MDZjJztcbiAgICBjdHgubGluZVdpZHRoID0gMy41ICogc2NhbGU7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGx4LCBseSk7XG4gICAgY3R4LmxpbmVUbyhyeCwgcnkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFBhbiBkb3RzXG4gICAgY3R4LmZpbGxTdHlsZSA9IGV2YWx1YXRpb24uY29zdFBhc3MgJiYgZXZhbHVhdGlvbi53ZWlnaHRQYXNzID8gJyMxNmEzNGEnIDogJyNkYzI2MjYnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGx4LCBseSwgNiAqIHNjYWxlLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBldmFsdWF0aW9uLm91dHB1dFBhc3MgJiYgZXZhbHVhdGlvbi5zYWZldHlQYXNzICYmIGV2YWx1YXRpb24udGhlcm1hbFBhc3MgPyAnIzE2YTM0YScgOiAnI2RjMjYyNic7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMocngsIHJ5LCA2ICogc2NhbGUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gTGFiZWxzXG4gICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoMTAsIE1hdGgucm91bmQoMTAuNSAqIHNjYWxlKSl9cHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzMzQxNTUnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoJ0NPU1QgJiBXRUlHSFQnLCBseCwgbHkgLSAxMiAqIHNjYWxlKTtcbiAgICBjdHguZmlsbFRleHQoJ09VVFBVVCAmIFNBRkVUWScsIHJ4LCByeSAtIDEyICogc2NhbGUpO1xuXG4gICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoOS41LCBNYXRoLnJvdW5kKDEwICogc2NhbGUpKX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC5maWxsU3R5bGUgPSBldmFsdWF0aW9uLmFsbFBhc3NlZCA/ICcjMTU4MDNkJyA6ICcjNDc1NTY5JztcbiAgICBjb25zdCBiYWxhbmNlTXNnID1cbiAgICAgIE1hdGguYWJzKHRoaXMuc21vb3RoVGlsdCkgPCAwLjIyXG4gICAgICAgID8gJ0ZVTENSVU0gQkFMQU5DRUQnXG4gICAgICAgIDogdGhpcy5zbW9vdGhUaWx0IDwgMFxuICAgICAgICAgID8gJ0hFQVZZIC8gT1ZFUkJVSUxUJ1xuICAgICAgICAgIDogJ0xJR0hUIC8gTE9XIE1BUkdJTic7XG4gICAgY3R4LmZpbGxUZXh0KGJhbGFuY2VNc2csIGN4LCBjeSArIDI1ICogc2NhbGUpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYXJ0aWNsZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIGlmIChwLmtpbmQgPT09ICdidWJibGUnKSB7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1NSwgMjU1LCAyNTUsICR7YWxwaGEgKiAwLjl9KWA7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxODYsIDIzMCwgMjUzLCAke2FscGhhICogMC40NX0pYDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHAueCwgcC55LCBwLnNpemUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfSBlbHNlIGlmIChwLmtpbmQgPT09ICdkcm9wbGV0Jykge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMTQsIDE2NSwgMjMzLCAke2FscGhhICogMC45fSlgO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocC54LCBwLnksIHAuc2l6ZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfSBlbHNlIGlmIChwLmtpbmQgPT09ICdzcGFyaycpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDIzOSwgNjgsIDY4LCAke2FscGhhfSlgO1xuICAgICAgICBjdHguZmlsbFJlY3QocC54IC0gcC5zaXplICogMC41LCBwLnkgLSBwLnNpemUgKiAwLjUsIHAuc2l6ZSwgcC5zaXplKTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcmFkID0gTWF0aC5taW4ociwgdyAqIDAuNSwgaCAqIDAuNSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHJhZCwgeSk7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5LCB4ICsgdywgeSArIGgsIHJhZCk7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHJhZCk7XG4gICAgY3R4LmFyY1RvKHgsIHkgKyBoLCB4LCB5LCByYWQpO1xuICAgIGN0eC5hcmNUbyh4LCB5LCB4ICsgdywgeSwgcmFkKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBnZXRDb21wb25lbnRCeUlkLCBnZXRTdWJzeXN0ZW1NZXRhIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB0eXBlIHtcbiAgRXZhbHVhdGlvblJlc3VsdCxcbiAgRmFpbHVyZURpYWdub3N0aWMsXG4gIE1hdHJpeFJvd1Njb3JlLFxuICBQcm90b3R5cGVMb2Fkb3V0LFxuICBTcHJpbnRDb25maWcsXG4gIFN1YnN5c3RlbUlkLFxufSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gY2xhbXAodjogbnVtYmVyLCBtaW46IG51bWJlciwgbWF4OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5tYXgobWluLCBNYXRoLm1pbihtYXgsIHYpKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlUHJvdG90eXBlKFxuICBsb2Fkb3V0OiBQcm90b3R5cGVMb2Fkb3V0LFxuICBzcHJpbnQ6IFNwcmludENvbmZpZ1xuKTogRXZhbHVhdGlvblJlc3VsdCB7XG4gIGNvbnN0IGNvbGxlY3RvciA9IGdldENvbXBvbmVudEJ5SWQobG9hZG91dC5jb2xsZWN0b3IpO1xuICBjb25zdCBjaGFtYmVyID0gZ2V0Q29tcG9uZW50QnlJZChsb2Fkb3V0LmNoYW1iZXIpO1xuICBjb25zdCBjb25kZW5zZXIgPSBnZXRDb21wb25lbnRCeUlkKGxvYWRvdXQuY29uZGVuc2VyKTtcbiAgY29uc3QgZnJhbWUgPSBnZXRDb21wb25lbnRCeUlkKGxvYWRvdXQuZnJhbWUpO1xuXG4gIGNvbnN0IHBhcnRzID0gW2NvbGxlY3RvciwgY2hhbWJlciwgY29uZGVuc2VyLCBmcmFtZV07XG5cbiAgY29uc3QgdG90YWxDb3N0ID0gcGFydHMucmVkdWNlKChzdW0sIHApID0+IHN1bSArIHAuY29zdCwgMCk7XG4gIGNvbnN0IHRvdGFsV2VpZ2h0ID0gTWF0aC5yb3VuZChwYXJ0cy5yZWR1Y2UoKHN1bSwgcCkgPT4gc3VtICsgcC53ZWlnaHQsIDApICogMTApIC8gMTA7XG4gIGNvbnN0IHRvdGFsT3V0cHV0ID0gTWF0aC5yb3VuZChwYXJ0cy5yZWR1Y2UoKHN1bSwgcCkgPT4gc3VtICsgcC5vdXRwdXQsIDApICogMTApIC8gMTA7XG5cbiAgY29uc3QgcGVha1RlbXAgPSAoY29sbGVjdG9yLnRoZXJtYWxMb2FkID8/IDg1KSArIHNwcmludC5hbWJpZW50Qm9vc3RDO1xuICBjb25zdCBtaW5NYXhUZW1wID0gTWF0aC5taW4oLi4ucGFydHMubWFwKChwKSA9PiBwLm1heFRlbXApKTtcbiAgY29uc3QgdGhlcm1hbE1hcmdpbiA9IG1pbk1heFRlbXAgLSBwZWFrVGVtcDtcblxuICAvLyBTYWZldHkgRmFjdG9yIGNvbWJpbmVzIGF2ZXJhZ2UgY29tcG9uZW50IGR1cmFiaWxpdHkgd2l0aCB0aGVybWFsIGhlYWRyb29tXG4gIGNvbnN0IGF2Z0R1cmFiaWxpdHkgPSBwYXJ0cy5yZWR1Y2UoKHN1bSwgcCkgPT4gc3VtICsgcC5kdXJhYmlsaXR5LCAwKSAvIHBhcnRzLmxlbmd0aDtcbiAgY29uc3QgbWFyZ2luQm9udXMgPSBjbGFtcCh0aGVybWFsTWFyZ2luIC8gNDAsIC0wLjgsIDAuOCkgKiAwLjQ1O1xuICBjb25zdCByYXdTRiA9IGF2Z0R1cmFiaWxpdHkgLyA1OCArIG1hcmdpbkJvbnVzO1xuICBjb25zdCBzYWZldHlGYWN0b3IgPSBNYXRoLnJvdW5kKGNsYW1wKHJhd1NGLCAwLjUsIDIuNSkgKiAxMDApIC8gMTAwO1xuXG4gIGNvbnN0IHsgY29uc3RyYWludHMsIHdlaWdodHMgfSA9IHNwcmludDtcbiAgY29uc3QgY29zdFBhc3MgPSB0b3RhbENvc3QgPD0gY29uc3RyYWludHMubWF4Q29zdDtcbiAgY29uc3Qgd2VpZ2h0UGFzcyA9IHRvdGFsV2VpZ2h0IDw9IGNvbnN0cmFpbnRzLm1heFdlaWdodDtcbiAgY29uc3Qgb3V0cHV0UGFzcyA9IHRvdGFsT3V0cHV0ID49IGNvbnN0cmFpbnRzLm1pbk91dHB1dDtcbiAgY29uc3Qgc2FmZXR5UGFzcyA9IHNhZmV0eUZhY3RvciA+PSBjb25zdHJhaW50cy5taW5TYWZldHlGYWN0b3I7XG5cbiAgY29uc3QgZmFpbGluZ1N1YnN5c3RlbXM6IFN1YnN5c3RlbUlkW10gPSBbXTtcbiAgY29uc3QgZGlhZ25vc3RpY3M6IEZhaWx1cmVEaWFnbm9zdGljW10gPSBbXTtcblxuICAvLyAxLiBDaGVjayB0aGVybWFsIGZhaWx1cmVzIHBlciBwYXJ0XG4gIGZvciAoY29uc3QgcGFydCBvZiBwYXJ0cykge1xuICAgIGlmIChwYXJ0Lm1heFRlbXAgPCBwZWFrVGVtcCkge1xuICAgICAgZmFpbGluZ1N1YnN5c3RlbXMucHVzaChwYXJ0LnN1YnN5c3RlbSk7XG4gICAgICBjb25zdCBzdWJNZXRhID0gZ2V0U3Vic3lzdGVtTWV0YShwYXJ0LnN1YnN5c3RlbSk7XG4gICAgICBjb25zdCBvdmVyaGVhdEJ5ID0gcGVha1RlbXAgLSBwYXJ0Lm1heFRlbXA7XG4gICAgICBkaWFnbm9zdGljcy5wdXNoKHtcbiAgICAgICAgc2V2ZXJpdHk6ICdjcml0aWNhbCcsXG4gICAgICAgIGNhdGVnb3J5OiAndGhlcm1hbCcsXG4gICAgICAgIHBhcnRJZDogcGFydC5pZCxcbiAgICAgICAgc3Vic3lzdGVtOiBwYXJ0LnN1YnN5c3RlbSxcbiAgICAgICAgd2hhdDogYCR7cGFydC5uYW1lfSB3YXJwZWQgYXQgJHtwYXJ0Lm1heFRlbXB9XHUwMEIwQyAoY2hhbWJlciByZWFjaGVkICR7cGVha1RlbXB9XHUwMEIwQylgLFxuICAgICAgICB3aHk6IGBZb3VyICR7Y29sbGVjdG9yLnNob3J0TmFtZX0gKyBTcHJpbnQgJHtzcHJpbnQuaWR9IHN1biBjeWNsZXMgZHJvdmUgaGVhdCAke292ZXJoZWF0Qnl9XHUwMEIwQyBhYm92ZSB0aGUgJHtwYXJ0LnNob3J0TmFtZX0ncyBzYWZlIHRoZXJtYWwgbGltaXQgKCR7cGFydC5tYXhUZW1wfVx1MDBCMEMpLmAsXG4gICAgICAgIGhvd1RvSXRlcmF0ZTogYFN3YXAgdGhlICR7c3ViTWV0YS5zaG9ydExhYmVsfSB0byBhIG1ldGFsIG9yIGhpZ2hlci10ZW1wIHBhcnQgcmF0ZWQgYWJvdmUgJHtwZWFrVGVtcH1cdTAwQjBDXHUyMDE0b3Igc3dpdGNoIHRvIGEgY29vbGVyIFNvbGFyIENvbGxlY3Rvci5gLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG4gIGNvbnN0IHRoZXJtYWxQYXNzID0gZmFpbGluZ1N1YnN5c3RlbXMubGVuZ3RoID09PSAwO1xuXG4gIC8vIDIuIENoZWNrIHdlaWdodCBjb25zdHJhaW50XG4gIGlmICghd2VpZ2h0UGFzcykge1xuICAgIGNvbnN0IG92ZXJLZyA9ICh0b3RhbFdlaWdodCAtIGNvbnN0cmFpbnRzLm1heFdlaWdodCkudG9GaXhlZCgxKTtcbiAgICBjb25zdCBoZWF2aWVzdCA9IFsuLi5wYXJ0c10uc29ydCgoYSwgYikgPT4gYi53ZWlnaHQgLSBhLndlaWdodClbMF07XG4gICAgZGlhZ25vc3RpY3MucHVzaCh7XG4gICAgICBzZXZlcml0eTogJ2NyaXRpY2FsJyxcbiAgICAgIGNhdGVnb3J5OiAnd2VpZ2h0JyxcbiAgICAgIHN1YnN5c3RlbTogaGVhdmllc3Quc3Vic3lzdGVtLFxuICAgICAgd2hhdDogYFByb3RvdHlwZSBpcyAke292ZXJLZ30ga2cgb3ZlciB0aGUgJHtjb25zdHJhaW50cy5tYXhXZWlnaHQudG9GaXhlZCgxKX0ga2cgbGltaXRgLFxuICAgICAgd2h5OiBgVG90YWwgd2VpZ2h0IGlzICR7dG90YWxXZWlnaHQudG9GaXhlZCgxKX0ga2cuIFRoZSAke2hlYXZpZXN0Lm5hbWV9IGFsb25lIGFkZHMgJHtoZWF2aWVzdC53ZWlnaHQudG9GaXhlZCgxKX0ga2cuYCxcbiAgICAgIGhvd1RvSXRlcmF0ZTogYFN3YXAgaGVhdnkgbWV0YWwgcGFydHMgKGxpa2UgJHtoZWF2aWVzdC5zaG9ydE5hbWV9KSBmb3IgbGlnaHRlciBhbGxveXMgb3IgY29tcG9zaXRlc1x1MjAxNHdoaWxlIGtlZXBpbmcgaGVhdC1yZXNpc3RhbnQgbWV0YWwgd2hlcmUgdGVtcGVyYXR1cmVzIHBlYWsuYCxcbiAgICB9KTtcbiAgfVxuXG4gIC8vIDMuIENoZWNrIGNvc3QgY29uc3RyYWludFxuICBpZiAoIWNvc3RQYXNzKSB7XG4gICAgY29uc3Qgb3ZlclVzZCA9IHRvdGFsQ29zdCAtIGNvbnN0cmFpbnRzLm1heENvc3Q7XG4gICAgY29uc3QgcHJpY2llc3QgPSBbLi4ucGFydHNdLnNvcnQoKGEsIGIpID0+IGIuY29zdCAtIGEuY29zdClbMF07XG4gICAgZGlhZ25vc3RpY3MucHVzaCh7XG4gICAgICBzZXZlcml0eTogJ2NyaXRpY2FsJyxcbiAgICAgIGNhdGVnb3J5OiAnY29zdCcsXG4gICAgICBzdWJzeXN0ZW06IHByaWNpZXN0LnN1YnN5c3RlbSxcbiAgICAgIHdoYXQ6IGBVbml0IGNvc3QgaXMgJCR7b3ZlclVzZH0gb3ZlciB0aGUgJCR7Y29uc3RyYWludHMubWF4Q29zdH0gYnVkZ2V0YCxcbiAgICAgIHdoeTogYFRvdGFsIHBhcnRzIGNvc3QgJCR7dG90YWxDb3N0fS4gJHtwcmljaWVzdC5uYW1lfSAoJCR7cHJpY2llc3QuY29zdH0pIGlzIHRoZSBiaWdnZXN0IGJ1ZGdldCBkcml2ZXIuYCxcbiAgICAgIGhvd1RvSXRlcmF0ZTogYFJlcGxhY2UgJHtwcmljaWVzdC5zaG9ydE5hbWV9IHdpdGggYSBtaWQtdGllciBjb21wb25lbnQgdGhhdCBzdGlsbCBtZWV0cyBvdXRwdXQgYW5kIGhlYXQgcmVxdWlyZW1lbnRzLmAsXG4gICAgfSk7XG4gIH1cblxuICAvLyA0LiBDaGVjayBwdXJpZmljYXRpb24gb3V0cHV0XG4gIGlmICghb3V0cHV0UGFzcykge1xuICAgIGNvbnN0IHNob3J0TCA9IChjb25zdHJhaW50cy5taW5PdXRwdXQgLSB0b3RhbE91dHB1dCkudG9GaXhlZCgxKTtcbiAgICBkaWFnbm9zdGljcy5wdXNoKHtcbiAgICAgIHNldmVyaXR5OiAnY3JpdGljYWwnLFxuICAgICAgY2F0ZWdvcnk6ICdvdXRwdXQnLFxuICAgICAgc3Vic3lzdGVtOiAnY29sbGVjdG9yJyxcbiAgICAgIHdoYXQ6IGBDbGVhbi13YXRlciBvdXRwdXQgKCR7dG90YWxPdXRwdXQudG9GaXhlZCgxKX0gTC9ocikgaXMgJHtzaG9ydEx9IEwvaHIgYmVsb3cgdGFyZ2V0YCxcbiAgICAgIHdoeTogYFN0YWtlaG9sZGVycyByZXF1aXJlIGF0IGxlYXN0ICR7Y29uc3RyYWludHMubWluT3V0cHV0LnRvRml4ZWQoMSl9IEwvaHIgdG8gc3VwcGx5IGRyaW5raW5nIHdhdGVyIHJlbGlhYmx5LmAsXG4gICAgICBob3dUb0l0ZXJhdGU6IGBVcGdyYWRlIHlvdXIgU29sYXIgQ29sbGVjdG9yIChsaWtlIEZyZXNuZWwgTGVucykgb3IgQ29uZGVuc2VyIENvaWwgKGxpa2UgQWx1bWludW0gRmlubmVkIFR1YmUpIHRvIGJvb3N0IHN0ZWFtLXRvLXdhdGVyIGZsb3cuYCxcbiAgICB9KTtcbiAgfVxuXG4gIC8vIDUuIENoZWNrIHNhZmV0eSBmYWN0b3JcbiAgaWYgKCFzYWZldHlQYXNzKSB7XG4gICAgZGlhZ25vc3RpY3MucHVzaCh7XG4gICAgICBzZXZlcml0eTogJ2NyaXRpY2FsJyxcbiAgICAgIGNhdGVnb3J5OiAnc2FmZXR5JyxcbiAgICAgIHdoYXQ6IGBTYWZldHkgRmFjdG9yICgke3NhZmV0eUZhY3Rvci50b0ZpeGVkKDIpfVx1MDBENykgaXMgYmVsb3cgdGhlICR7Y29uc3RyYWludHMubWluU2FmZXR5RmFjdG9yLnRvRml4ZWQoMil9XHUwMEQ3IG1pbmltdW1gLFxuICAgICAgd2h5OiBgTG93IGR1cmFiaWxpdHkgcGFydHMgb3IgdGlnaHQgdGhlcm1hbCBtYXJnaW5zIGxlYXZlIHRvbyBsaXR0bGUgY3VzaGlvbiBhZ2FpbnN0IG1vbnRocyBvZiBzdW4gYW5kIGhhbmRsaW5nLmAsXG4gICAgICBob3dUb0l0ZXJhdGU6IGBVc2UgaGlnaGVyLWR1cmFiaWxpdHkgYWxsb3lzIChsaWtlIFN0YWlubGVzcyBTdGVlbCBvciBBbHVtaW51bSBGaW5uZWQgVHViZSkgdG8gd2lkZW4geW91ciB0aGVybWFsIGFuZCBzdHJ1Y3R1cmFsIG1hcmdpbi5gLFxuICAgIH0pO1xuICB9XG5cbiAgLy8gV2VpZ2h0ZWQgRGVjaXNpb24gTWF0cml4IHNjb3JpbmcgKDAuLjEwMCBwZXIgY3JpdGVyaW9uKVxuICBjb25zdCBjb3N0U2NvcmUgPSBNYXRoLnJvdW5kKFxuICAgIGNsYW1wKDEwMCAtICgodG90YWxDb3N0IC0gMTYwKSAvIE1hdGgubWF4KDgwLCBjb25zdHJhaW50cy5tYXhDb3N0IC0gMTQwKSkgKiA1NSwgMTAsIDEwMClcbiAgKTtcbiAgY29uc3Qgd2VpZ2h0U2NvcmUgPSBNYXRoLnJvdW5kKFxuICAgIGNsYW1wKDEwMCAtICgodG90YWxXZWlnaHQgLSA2LjApIC8gTWF0aC5tYXgoNC41LCBjb25zdHJhaW50cy5tYXhXZWlnaHQgLSA1LjUpKSAqIDU1LCAxMCwgMTAwKVxuICApO1xuICBjb25zdCBvdXRwdXRTY29yZSA9IE1hdGgucm91bmQoXG4gICAgY2xhbXAoKHRvdGFsT3V0cHV0IC8gKGNvbnN0cmFpbnRzLm1pbk91dHB1dCAqIDEuMjUpKSAqIDEwMCwgMTAsIDEwMClcbiAgKTtcbiAgY29uc3Qgc2FmZXR5U2NvcmUgPSBNYXRoLnJvdW5kKFxuICAgIGNsYW1wKFxuICAgICAgdGhlcm1hbFBhc3NcbiAgICAgICAgPyAoc2FmZXR5RmFjdG9yIC8gKGNvbnN0cmFpbnRzLm1pblNhZmV0eUZhY3RvciAqIDEuMykpICogMTAwXG4gICAgICAgIDogTWF0aC5taW4oMzUsIChzYWZldHlGYWN0b3IgLyBjb25zdHJhaW50cy5taW5TYWZldHlGYWN0b3IpICogNTApLFxuICAgICAgNSxcbiAgICAgIDEwMFxuICAgIClcbiAgKTtcblxuICBjb25zdCBtYXRyaXhSb3dzOiBNYXRyaXhSb3dTY29yZVtdID0gW1xuICAgIHtcbiAgICAgIGtleTogJ2Nvc3QnLFxuICAgICAgbGFiZWw6ICdDb3N0IEJ1ZGdldCcsXG4gICAgICB3ZWlnaHRQY3Q6IHdlaWdodHMuY29zdCxcbiAgICAgIHJhd1Njb3JlOiBjb3N0U2NvcmUsXG4gICAgICB3ZWlnaHRlZFNjb3JlOiBNYXRoLnJvdW5kKChjb3N0U2NvcmUgKiB3ZWlnaHRzLmNvc3QpIC8gMTAwKSxcbiAgICAgIHBhc3Npbmc6IGNvc3RQYXNzLFxuICAgICAgZGlzcGxheVZhbHVlOiBgJCR7dG90YWxDb3N0fWAsXG4gICAgICB0YXJnZXRWYWx1ZTogYDw9ICQke2NvbnN0cmFpbnRzLm1heENvc3R9YCxcbiAgICB9LFxuICAgIHtcbiAgICAgIGtleTogJ3dlaWdodCcsXG4gICAgICBsYWJlbDogJ0NhcnJ5IFdlaWdodCcsXG4gICAgICB3ZWlnaHRQY3Q6IHdlaWdodHMud2VpZ2h0LFxuICAgICAgcmF3U2NvcmU6IHdlaWdodFNjb3JlLFxuICAgICAgd2VpZ2h0ZWRTY29yZTogTWF0aC5yb3VuZCgod2VpZ2h0U2NvcmUgKiB3ZWlnaHRzLndlaWdodCkgLyAxMDApLFxuICAgICAgcGFzc2luZzogd2VpZ2h0UGFzcyxcbiAgICAgIGRpc3BsYXlWYWx1ZTogYCR7dG90YWxXZWlnaHQudG9GaXhlZCgxKX0ga2dgLFxuICAgICAgdGFyZ2V0VmFsdWU6IGA8PSAke2NvbnN0cmFpbnRzLm1heFdlaWdodC50b0ZpeGVkKDEpfSBrZ2AsXG4gICAgfSxcbiAgICB7XG4gICAgICBrZXk6ICdzYWZldHknLFxuICAgICAgbGFiZWw6ICdTYWZldHkgRmFjdG9yJyxcbiAgICAgIHdlaWdodFBjdDogd2VpZ2h0cy5zYWZldHksXG4gICAgICByYXdTY29yZTogc2FmZXR5U2NvcmUsXG4gICAgICB3ZWlnaHRlZFNjb3JlOiBNYXRoLnJvdW5kKChzYWZldHlTY29yZSAqIHdlaWdodHMuc2FmZXR5KSAvIDEwMCksXG4gICAgICBwYXNzaW5nOiBzYWZldHlQYXNzICYmIHRoZXJtYWxQYXNzLFxuICAgICAgZGlzcGxheVZhbHVlOiBgJHtzYWZldHlGYWN0b3IudG9GaXhlZCgyKX1cdTAwRDdgLFxuICAgICAgdGFyZ2V0VmFsdWU6IGA+PSAke2NvbnN0cmFpbnRzLm1pblNhZmV0eUZhY3Rvci50b0ZpeGVkKDIpfVx1MDBEN2AsXG4gICAgfSxcbiAgICB7XG4gICAgICBrZXk6ICdvdXRwdXQnLFxuICAgICAgbGFiZWw6ICdXYXRlciBPdXRwdXQnLFxuICAgICAgd2VpZ2h0UGN0OiB3ZWlnaHRzLm91dHB1dCxcbiAgICAgIHJhd1Njb3JlOiBvdXRwdXRTY29yZSxcbiAgICAgIHdlaWdodGVkU2NvcmU6IE1hdGgucm91bmQoKG91dHB1dFNjb3JlICogd2VpZ2h0cy5vdXRwdXQpIC8gMTAwKSxcbiAgICAgIHBhc3Npbmc6IG91dHB1dFBhc3MsXG4gICAgICBkaXNwbGF5VmFsdWU6IGAke3RvdGFsT3V0cHV0LnRvRml4ZWQoMSl9IEwvaHJgLFxuICAgICAgdGFyZ2V0VmFsdWU6IGA+PSAke2NvbnN0cmFpbnRzLm1pbk91dHB1dC50b0ZpeGVkKDEpfSBML2hyYCxcbiAgICB9LFxuICBdO1xuXG4gIGNvbnN0IG1hdHJpeFNjb3JlID0gY2xhbXAoXG4gICAgbWF0cml4Um93cy5yZWR1Y2UoKHN1bSwgcikgPT4gc3VtICsgci53ZWlnaHRlZFNjb3JlLCAwKSxcbiAgICAwLFxuICAgIDEwMFxuICApO1xuXG4gIC8vIEJhbGFuY2UgU2NhbGUgRnVsY3J1bSB0aWx0OlxuICAvLyBMZWZ0IHBhbiA9IE1hc3MgJiBCdWRnZXQgQnVyZGVuIChjb3N0U2NvcmUgKyB3ZWlnaHRTY29yZSBhdmVyYWdlZClcbiAgLy8gUmlnaHQgcGFuID0gUGVyZm9ybWFuY2UgJiBTYWZldHkgU3RyZW5ndGggKG91dHB1dFNjb3JlICsgc2FmZXR5U2NvcmUgYXZlcmFnZWQpXG4gIC8vIHRpbHQgaW4gWy0xLCAxXTogbmVnYXRpdmUgbGVhbnMgbGVmdCAob3ZlcmJ1aWx0L2hlYXZ5KSwgcG9zaXRpdmUgbGVhbnMgcmlnaHQgKHVuZGVyYnVpbHQvbGlnaHR3ZWlnaHQpXG4gIGNvbnN0IGVmZmljaWVuY3lQYW4gPSAoY29zdFNjb3JlICsgd2VpZ2h0U2NvcmUpIC8gMjtcbiAgY29uc3Qgc3RyZW5ndGhQYW4gPSAob3V0cHV0U2NvcmUgKyBzYWZldHlTY29yZSkgLyAyO1xuICBjb25zdCBiYWxhbmNlVGlsdCA9IGNsYW1wKChlZmZpY2llbmN5UGFuIC0gc3RyZW5ndGhQYW4pIC8gNjUsIC0xLCAxKTtcblxuICBjb25zdCBhbGxQYXNzZWQgPSBjb3N0UGFzcyAmJiB3ZWlnaHRQYXNzICYmIG91dHB1dFBhc3MgJiYgc2FmZXR5UGFzcyAmJiB0aGVybWFsUGFzcztcblxuICByZXR1cm4ge1xuICAgIHRvdGFsQ29zdCxcbiAgICB0b3RhbFdlaWdodCxcbiAgICB0b3RhbE91dHB1dCxcbiAgICBwZWFrVGVtcCxcbiAgICBtaW5NYXhUZW1wLFxuICAgIHRoZXJtYWxNYXJnaW4sXG4gICAgc2FmZXR5RmFjdG9yLFxuICAgIG1hdHJpeFNjb3JlLFxuICAgIGJhbGFuY2VUaWx0LFxuICAgIGNvc3RQYXNzLFxuICAgIHdlaWdodFBhc3MsXG4gICAgb3V0cHV0UGFzcyxcbiAgICBzYWZldHlQYXNzLFxuICAgIHRoZXJtYWxQYXNzLFxuICAgIGFsbFBhc3NlZCxcbiAgICBmYWlsaW5nU3Vic3lzdGVtcyxcbiAgICBkaWFnbm9zdGljcyxcbiAgICBtYXRyaXhSb3dzLFxuICB9O1xufVxuIiwgImltcG9ydCB7XG4gIENPTkNFUFRTLFxuICBnZXRDb21wb25lbnRCeUlkLFxuICBnZXRDb21wb25lbnRzRm9yU3Vic3lzdGVtLFxuICBnZXRTdWJzeXN0ZW1NZXRhLFxuICBTVUJTWVNURU1TLFxuICBUVVRPUklBTF9TVEVQUyxcbn0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB0eXBlIHtcbiAgQ29uY2VwdElkLFxuICBFdmFsdWF0aW9uUmVzdWx0LFxuICBJbnNwZWN0b3JUYWIsXG4gIFByb3RvdHlwZUxvYWRvdXQsXG4gIFNpbXVsYXRpb25SdW5TdGF0ZSxcbiAgU3ByaW50Q29uZmlnLFxuICBTdWJzeXN0ZW1JZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0TmV3OiAoKSA9PiB2b2lkO1xuICBvbkNvbnRpbnVlU2F2ZWQ6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0U2xvdDogKHNsb3Q6IFN1YnN5c3RlbUlkKSA9PiB2b2lkO1xuICBvblNlbGVjdFBhcnQ6IChzbG90OiBTdWJzeXN0ZW1JZCwgcGFydElkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uU2VsZWN0VGFiOiAodGFiOiBJbnNwZWN0b3JUYWIpID0+IHZvaWQ7XG4gIG9uUnVuVGVzdDogKCkgPT4gdm9pZDtcbiAgb25BZHZhbmNlU3ByaW50OiAoKSA9PiB2b2lkO1xuICBvbkRpc21pc3NSZXN1bHQ6ICgpID0+IHZvaWQ7XG4gIG9uRGlzbWlzc0NvbmNlcHQ6ICgpID0+IHZvaWQ7XG4gIG9uU2tpcFR1dG9yaWFsOiAoKSA9PiB2b2lkO1xuICBvbk5leHRUdXRvcmlhbDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVBdWRpbzogKCkgPT4gdm9pZDtcbiAgb25SZXBsYXk6ICgpID0+IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGVsPFQgZXh0ZW5kcyBIVE1MRWxlbWVudD4oaWQ6IHN0cmluZyk6IFQge1xuICBjb25zdCBub2RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICBpZiAoIW5vZGUpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBET00gZWxlbWVudCAjJHtpZH1gKTtcbiAgcmV0dXJuIG5vZGUgYXMgVDtcbn1cblxuZXhwb3J0IGNsYXNzIEdhbWVVSSB7XG4gIHByaXZhdGUgY2I6IFVJQ2FsbGJhY2tzO1xuXG4gIC8vIE92ZXJsYXlzXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCd0aXRsZS1vdmVybGF5Jyk7XG4gIHByaXZhdGUgaHVkUm9vdCA9IGVsPEhUTUxEaXZFbGVtZW50PignaHVkLXJvb3QnKTtcbiAgcHJpdmF0ZSBjb25jZXB0TW9kYWwgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ2NvbmNlcHQtbW9kYWwnKTtcbiAgcHJpdmF0ZSByZXN1bHRNb2RhbCA9IGVsPEhUTUxEaXZFbGVtZW50PigncmVzdWx0LW1vZGFsJyk7XG4gIHByaXZhdGUgZ2xvc3NhcnlNb2RhbCA9IGVsPEhUTUxEaXZFbGVtZW50PignZ2xvc3NhcnktbW9kYWwnKTtcbiAgcHJpdmF0ZSBzaWdub2ZmT3ZlcmxheSA9IGVsPEhUTUxEaXZFbGVtZW50Pignc2lnbm9mZi1vdmVybGF5Jyk7XG5cbiAgLy8gVGl0bGUgY29udHJvbHNcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXN0YXJ0Jyk7XG4gIHByaXZhdGUgYnRuQ29udGludWUgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1jb250aW51ZScpO1xuICBwcml2YXRlIHRpdGxlSGludCA9IGVsPEhUTUxQYXJhZ3JhcGhFbGVtZW50PigndGl0bGUtaW5wdXQtaGludCcpO1xuXG4gIC8vIFRvcCBiYXIgJiBjb25zdHJhaW50c1xuICBwcml2YXRlIHNwcmludEJhZGdlID0gZWw8SFRNTFNwYW5FbGVtZW50Pignc3ByaW50LWJhZGdlJyk7XG4gIHByaXZhdGUgc3ByaW50VGl0bGUgPSBlbDxIVE1MSGVhZGluZ0VsZW1lbnQ+KCdzcHJpbnQtdGl0bGUnKTtcbiAgcHJpdmF0ZSBzcHJpbnRCcmllZiA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ3NwcmludC1icmllZicpO1xuICBwcml2YXRlIGl0ZXJDb3VudGVyID0gZWw8SFRNTFNwYW5FbGVtZW50PignaXRlci1jb3VudGVyJyk7XG4gIHByaXZhdGUgYXVkaW9JY29uID0gZWw8SFRNTFNwYW5FbGVtZW50PignYXVkaW8taWNvbicpO1xuICBwcml2YXRlIGF1ZGlvTGFiZWwgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdhdWRpby1sYWJlbCcpO1xuXG4gIHByaXZhdGUgcGlsbENvc3QgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ3BpbGwtY29zdCcpO1xuICBwcml2YXRlIHBpbGxXZWlnaHQgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ3BpbGwtd2VpZ2h0Jyk7XG4gIHByaXZhdGUgcGlsbE91dHB1dCA9IGVsPEhUTUxEaXZFbGVtZW50PigncGlsbC1vdXRwdXQnKTtcbiAgcHJpdmF0ZSBwaWxsU2FmZXR5ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdwaWxsLXNhZmV0eScpO1xuICBwcml2YXRlIHZhbENvc3QgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCd2YWwtY29zdCcpO1xuICBwcml2YXRlIHZhbFdlaWdodCA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ3ZhbC13ZWlnaHQnKTtcbiAgcHJpdmF0ZSB2YWxPdXRwdXQgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCd2YWwtb3V0cHV0Jyk7XG4gIHByaXZhdGUgdmFsU2FmZXR5ID0gZWw8SFRNTFNwYW5FbGVtZW50PigndmFsLXNhZmV0eScpO1xuICBwcml2YXRlIHZhbE1hdHJpeCA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ3ZhbC1tYXRyaXgnKTtcblxuICAvLyBUdXRvcmlhbFxuICBwcml2YXRlIHR1dG9yaWFsQmFubmVyID0gZWw8SFRNTERpdkVsZW1lbnQ+KCd0dXRvcmlhbC1iYW5uZXInKTtcbiAgcHJpdmF0ZSB0dXRTdGVwVGFnID0gZWw8SFRNTFNwYW5FbGVtZW50PigndHV0LXN0ZXAtdGFnJyk7XG4gIHByaXZhdGUgdHV0VGl0bGUgPSBlbDxIVE1MRWxlbWVudD4oJ3R1dC10aXRsZScpO1xuICBwcml2YXRlIHR1dEJvZHkgPSBlbDxIVE1MUGFyYWdyYXBoRWxlbWVudD4oJ3R1dC1ib2R5Jyk7XG4gIHByaXZhdGUgYnRuVHV0TmV4dCA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXR1dC1uZXh0Jyk7XG5cbiAgLy8gVGVsZW1ldHJ5IHN0cmlwXG4gIHByaXZhdGUgdGVsZW1ldHJ5U3RyaXAgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ3RlbGVtZXRyeS1zdHJpcCcpO1xuICBwcml2YXRlIHRlbGVQaGFzZSA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ3RlbGUtcGhhc2UnKTtcbiAgcHJpdmF0ZSB0ZWxlVGVtcCA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ3RlbGUtdGVtcCcpO1xuICBwcml2YXRlIHRlbGVQcm9ncmVzcyA9IGVsPEhUTUxEaXZFbGVtZW50PigndGVsZS1wcm9ncmVzcycpO1xuICBwcml2YXRlIHRlbGVQZWFrID0gZWw8SFRNTEVsZW1lbnQ+KCd0ZWxlLXBlYWsnKTtcbiAgcHJpdmF0ZSB0ZWxlTWFyZ2luID0gZWw8SFRNTEVsZW1lbnQ+KCd0ZWxlLW1hcmdpbicpO1xuICBwcml2YXRlIHRlbGVGbG93ID0gZWw8SFRNTEVsZW1lbnQ+KCd0ZWxlLWZsb3cnKTtcblxuICAvLyBBY3Rpb24gYmFyXG4gIHByaXZhdGUgYnRuUnVuVGVzdCA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXJ1bi10ZXN0Jyk7XG4gIHByaXZhdGUgc2xvdEJ1dHRvbnM6IEhUTUxCdXR0b25FbGVtZW50W107XG5cbiAgLy8gSW5zcGVjdG9yIHRhYnMgJiBwYW5lc1xuICBwcml2YXRlIHRhYkJ1dHRvbnM6IEhUTUxCdXR0b25FbGVtZW50W107XG4gIHByaXZhdGUgcGFuZVBhcnRzID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdwYW5lLXBhcnRzJyk7XG4gIHByaXZhdGUgcGFuZU1hdHJpeCA9IGVsPEhUTUxEaXZFbGVtZW50PigncGFuZS1tYXRyaXgnKTtcbiAgcHJpdmF0ZSBwYW5lUmVwb3J0ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdwYW5lLXJlcG9ydCcpO1xuICBwcml2YXRlIHBhbmVTbG90VGl0bGUgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ3BhbmUtc2xvdC10aXRsZScpO1xuICBwcml2YXRlIHBhbmVTbG90RGVzYyA9IGVsPEhUTUxQYXJhZ3JhcGhFbGVtZW50PigncGFuZS1zbG90LWRlc2MnKTtcbiAgcHJpdmF0ZSBwYXJ0c0xpc3QgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ3BhcnRzLWxpc3QnKTtcbiAgcHJpdmF0ZSBiYWxhbmNlU3VtbWFyeSA9IGVsPEhUTUxEaXZFbGVtZW50PignYmFsYW5jZS1zdW1tYXJ5Jyk7XG4gIHByaXZhdGUgbWF0cml4Um93cyA9IGVsPEhUTUxEaXZFbGVtZW50PignbWF0cml4LXJvd3MnKTtcbiAgcHJpdmF0ZSByZXBvcnRDb250ZW50ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdyZXBvcnQtY29udGVudCcpO1xuXG4gIC8vIENvbmNlcHQgbW9kYWxcbiAgcHJpdmF0ZSBjb25jZXB0S2lja2VyID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdjb25jZXB0LWtpY2tlcicpO1xuICBwcml2YXRlIGNvbmNlcHRUaXRsZSA9IGVsPEhUTUxIZWFkaW5nRWxlbWVudD4oJ2NvbmNlcHQtdGl0bGUnKTtcbiAgcHJpdmF0ZSBjb25jZXB0Qm9keSA9IGVsPEhUTUxQYXJhZ3JhcGhFbGVtZW50PignY29uY2VwdC1ib2R5Jyk7XG4gIHByaXZhdGUgY29uY2VwdFJlYWxXb3JsZCA9IGVsPEhUTUxQYXJhZ3JhcGhFbGVtZW50PignY29uY2VwdC1yZWFsd29ybGQnKTtcblxuICAvLyBSZXN1bHQgbW9kYWxcbiAgcHJpdmF0ZSByZXN1bHRTdGFtcCA9IGVsPEhUTUxEaXZFbGVtZW50PigncmVzdWx0LXN0YW1wJyk7XG4gIHByaXZhdGUgcmVzdWx0VGl0bGUgPSBlbDxIVE1MSGVhZGluZ0VsZW1lbnQ+KCdyZXN1bHQtdGl0bGUnKTtcbiAgcHJpdmF0ZSByZXN1bHRTdW1tYXJ5ID0gZWw8SFRNTFBhcmFncmFwaEVsZW1lbnQ+KCdyZXN1bHQtc3VtbWFyeScpO1xuICBwcml2YXRlIHJlc3VsdEZpbmRpbmdzID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdyZXN1bHQtZmluZGluZ3MnKTtcbiAgcHJpdmF0ZSBidG5SZXN1bHRBY3Rpb24gPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1yZXN1bHQtYWN0aW9uJyk7XG4gIHByaXZhdGUgbGFzdFJlc3VsdFBhc3NlZCA9IGZhbHNlO1xuXG4gIC8vIEdsb3NzYXJ5ICYgU2lnbm9mZlxuICBwcml2YXRlIGdsb3NzYXJ5TGlzdCA9IGVsPEhUTUxEaXZFbGVtZW50PignZ2xvc3NhcnktbGlzdCcpO1xuICBwcml2YXRlIHNpZ25vZmZTdGF0cyA9IGVsPEhUTUxEaXZFbGVtZW50Pignc2lnbm9mZi1zdGF0cycpO1xuICBwcml2YXRlIHNpZ25vZmZQYXJ0cyA9IGVsPEhUTUxEaXZFbGVtZW50Pignc2lnbm9mZi1wYXJ0cycpO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogVUlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNiID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuc2xvdEJ1dHRvbnMgPSBBcnJheS5mcm9tKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuc2xvdC1waWxsJykpO1xuICAgIHRoaXMudGFiQnV0dG9ucyA9IEFycmF5LmZyb20oZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5wYW5lbC10YWInKSk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZURldmljZUNvcHkoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRGV2aWNlQ29weSgpOiB2b2lkIHtcbiAgICBjb25zdCBjb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgdGhpcy50aXRsZUhpbnQudGV4dENvbnRlbnQgPSBjb2Fyc2VcbiAgICAgID8gJ1RhcCBjb21wb25lbnRzIG9uIHRoZSBibHVlcHJpbnQgYmVuY2ggdG8gYnVpbGQgJiB0ZXN0IHlvdXIgcHVyaWZpZXInXG4gICAgICA6ICdDbGljayBjb21wb25lbnRzIG9uIHRoZSBibHVlcHJpbnQgYmVuY2ggKG9yIHByZXNzIDFcdTIwMTM0KSB0byBidWlsZCAmIHRlc3QgeW91ciBwdXJpZmllcic7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdGFydE5ldygpKTtcbiAgICB0aGlzLmJ0bkNvbnRpbnVlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkNvbnRpbnVlU2F2ZWQoKSk7XG4gICAgZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tcmVwbGF5JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uUmVwbGF5KCkpO1xuXG4gICAgZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tYXVkaW8nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVBdWRpbygpKTtcbiAgICBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1nbG9zc2FyeScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5vcGVuR2xvc3NhcnkoKSk7XG4gICAgZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tZ2xvc3NhcnktY2xvc2UnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2xvc2VHbG9zc2FyeSgpKTtcblxuICAgIHRoaXMuYnRuUnVuVGVzdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25SdW5UZXN0KCkpO1xuXG4gICAgZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tdHV0LXNraXAnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ta2lwVHV0b3JpYWwoKSk7XG4gICAgdGhpcy5idG5UdXROZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbk5leHRUdXRvcmlhbCgpKTtcblxuICAgIGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWNvbmNlcHQtb2snKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25EaXNtaXNzQ29uY2VwdCgpKTtcblxuICAgIHRoaXMuYnRuUmVzdWx0QWN0aW9uLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMubGFzdFJlc3VsdFBhc3NlZCkge1xuICAgICAgICB0aGlzLmNiLm9uQWR2YW5jZVNwcmludCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jYi5vbkRpc21pc3NSZXN1bHQoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMuc2xvdEJ1dHRvbnMpIHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3Qgc2xvdCA9IGJ0bi5kYXRhc2V0LnNsb3QgYXMgU3Vic3lzdGVtSWQ7XG4gICAgICAgIGlmIChzbG90KSB0aGlzLmNiLm9uU2VsZWN0U2xvdChzbG90KTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMudGFiQnV0dG9ucykge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB0YWIgPSBidG4uZGF0YXNldC50YWIgYXMgSW5zcGVjdG9yVGFiO1xuICAgICAgICBpZiAodGFiKSB0aGlzLmNiLm9uU2VsZWN0VGFiKHRhYik7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBzZXRIYXNTYXZlZEdhbWUoaGFzU2F2ZTogYm9vbGVhbiwgc3ByaW50TnVtYmVyOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoaGFzU2F2ZSkge1xuICAgICAgdGhpcy5idG5Db250aW51ZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYnRuQ29udGludWUudGV4dENvbnRlbnQgPSBgUmVzdW1lIFNwcmludCAke3NwcmludE51bWJlcn1gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJ0bkNvbnRpbnVlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFJvb3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zaWdub2ZmT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlc3VsdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgc2hvd0dhbWVwbGF5KCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNpZ25vZmZPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgc2V0QXVkaW9NdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW9JY29uLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHUyNzE1JyA6ICdcdTI2NkEnO1xuICAgIHRoaXMuYXVkaW9MYWJlbC50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTb3VuZCBPbic7XG4gIH1cblxuICBzZXRBY3RpdmVUYWIodGFiOiBJbnNwZWN0b3JUYWIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGJ0biBvZiB0aGlzLnRhYkJ1dHRvbnMpIHtcbiAgICAgIGNvbnN0IGFjdGl2ZSA9IGJ0bi5kYXRhc2V0LnRhYiA9PT0gdGFiO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGFjdGl2ZSk7XG4gICAgICBidG4uc2V0QXR0cmlidXRlKCdhcmlhLXNlbGVjdGVkJywgU3RyaW5nKGFjdGl2ZSkpO1xuICAgIH1cbiAgICB0aGlzLnBhbmVQYXJ0cy5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0YWIgPT09ICdwYXJ0cycpO1xuICAgIHRoaXMucGFuZU1hdHJpeC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0YWIgPT09ICdtYXRyaXgnKTtcbiAgICB0aGlzLnBhbmVSZXBvcnQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGFiID09PSAncmVwb3J0Jyk7XG4gIH1cblxuICByZW5kZXJIVUQoXG4gICAgc3ByaW50OiBTcHJpbnRDb25maWcsXG4gICAgbG9hZG91dDogUHJvdG90eXBlTG9hZG91dCxcbiAgICBzZWxlY3RlZFNsb3Q6IFN1YnN5c3RlbUlkLFxuICAgIGV2YWx1YXRpb246IEV2YWx1YXRpb25SZXN1bHQsXG4gICAgc3ByaW50SXRlcmF0aW9uczogbnVtYmVyLFxuICAgIGlzVGVzdGluZzogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICB0aGlzLnNwcmludEJhZGdlLnRleHRDb250ZW50ID0gc3ByaW50LmJhZGdlO1xuICAgIHRoaXMuc3ByaW50VGl0bGUudGV4dENvbnRlbnQgPSBzcHJpbnQudGl0bGU7XG4gICAgdGhpcy5zcHJpbnRCcmllZi50ZXh0Q29udGVudCA9IHNwcmludC5icmllZjtcbiAgICB0aGlzLml0ZXJDb3VudGVyLnRleHRDb250ZW50ID0gYFRlc3RzOiAke3NwcmludEl0ZXJhdGlvbnN9YDtcblxuICAgIC8vIENvbnN0cmFpbnRzIHBpbGxzXG4gICAgdGhpcy52YWxDb3N0LnRleHRDb250ZW50ID0gYCQke2V2YWx1YXRpb24udG90YWxDb3N0fSAvICQke3NwcmludC5jb25zdHJhaW50cy5tYXhDb3N0fWA7XG4gICAgdGhpcy5waWxsQ29zdC5jbGFzc05hbWUgPSBgY29uc3RyYWludC1waWxsICR7ZXZhbHVhdGlvbi5jb3N0UGFzcyA/ICdwYXNzJyA6ICdmYWlsJ31gO1xuXG4gICAgdGhpcy52YWxXZWlnaHQudGV4dENvbnRlbnQgPSBgJHtldmFsdWF0aW9uLnRvdGFsV2VpZ2h0LnRvRml4ZWQoMSl9IC8gJHtzcHJpbnQuY29uc3RyYWludHMubWF4V2VpZ2h0LnRvRml4ZWQoMSl9IGtnYDtcbiAgICB0aGlzLnBpbGxXZWlnaHQuY2xhc3NOYW1lID0gYGNvbnN0cmFpbnQtcGlsbCAke2V2YWx1YXRpb24ud2VpZ2h0UGFzcyA/ICdwYXNzJyA6ICdmYWlsJ31gO1xuXG4gICAgdGhpcy52YWxPdXRwdXQudGV4dENvbnRlbnQgPSBgJHtldmFsdWF0aW9uLnRvdGFsT3V0cHV0LnRvRml4ZWQoMSl9IC8gJHtzcHJpbnQuY29uc3RyYWludHMubWluT3V0cHV0LnRvRml4ZWQoMSl9IEwvaHJgO1xuICAgIHRoaXMucGlsbE91dHB1dC5jbGFzc05hbWUgPSBgY29uc3RyYWludC1waWxsICR7ZXZhbHVhdGlvbi5vdXRwdXRQYXNzID8gJ3Bhc3MnIDogJ2ZhaWwnfWA7XG5cbiAgICBjb25zdCBzZlBhc3MgPSBldmFsdWF0aW9uLnNhZmV0eVBhc3MgJiYgZXZhbHVhdGlvbi50aGVybWFsUGFzcztcbiAgICB0aGlzLnZhbFNhZmV0eS50ZXh0Q29udGVudCA9IGAke2V2YWx1YXRpb24uc2FmZXR5RmFjdG9yLnRvRml4ZWQoMil9IC8gJHtzcHJpbnQuY29uc3RyYWludHMubWluU2FmZXR5RmFjdG9yLnRvRml4ZWQoMil9XHUwMEQ3YDtcbiAgICB0aGlzLnBpbGxTYWZldHkuY2xhc3NOYW1lID0gYGNvbnN0cmFpbnQtcGlsbCAke3NmUGFzcyA/ICdwYXNzJyA6ICdmYWlsJ31gO1xuXG4gICAgdGhpcy52YWxNYXRyaXgudGV4dENvbnRlbnQgPSBgJHtldmFsdWF0aW9uLm1hdHJpeFNjb3JlfSAvIDEwMGA7XG5cbiAgICAvLyBTbG90IHF1aWNrLXNlbGVjdCBwaWxsc1xuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMuc2xvdEJ1dHRvbnMpIHtcbiAgICAgIGNvbnN0IHNsb3QgPSBidG4uZGF0YXNldC5zbG90IGFzIFN1YnN5c3RlbUlkO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHNsb3QgPT09IHNlbGVjdGVkU2xvdCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnd2FybicsIGV2YWx1YXRpb24uZmFpbGluZ1N1YnN5c3RlbXMuaW5jbHVkZXMoc2xvdCkpO1xuICAgIH1cblxuICAgIC8vIFJ1biBidXR0b24gc3RhdGVcbiAgICB0aGlzLmJ0blJ1blRlc3QuZGlzYWJsZWQgPSBpc1Rlc3Rpbmc7XG4gICAgdGhpcy5idG5SdW5UZXN0LnRleHRDb250ZW50ID0gaXNUZXN0aW5nID8gJ1Rlc3RpbmcgQ2hhbWJlci4uLicgOiAnXHUyNUI2IFJ1biBUaGVybWFsIFRlc3QnO1xuXG4gICAgLy8gUGFydHMgQmVuY2ggbGlzdFxuICAgIHRoaXMucmVuZGVyUGFydHNQYW5lKHNlbGVjdGVkU2xvdCwgbG9hZG91dCwgZXZhbHVhdGlvbik7XG5cbiAgICAvLyBXZWlnaHRlZCBEZWNpc2lvbiBNYXRyaXhcbiAgICB0aGlzLnJlbmRlck1hdHJpeFBhbmUoc3ByaW50LCBldmFsdWF0aW9uKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUGFydHNQYW5lKFxuICAgIHNlbGVjdGVkU2xvdDogU3Vic3lzdGVtSWQsXG4gICAgbG9hZG91dDogUHJvdG90eXBlTG9hZG91dCxcbiAgICBldmFsdWF0aW9uOiBFdmFsdWF0aW9uUmVzdWx0XG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG1ldGEgPSBnZXRTdWJzeXN0ZW1NZXRhKHNlbGVjdGVkU2xvdCk7XG4gICAgdGhpcy5wYW5lU2xvdFRpdGxlLnRleHRDb250ZW50ID0gbWV0YS5sYWJlbDtcbiAgICB0aGlzLnBhbmVTbG90RGVzYy50ZXh0Q29udGVudCA9IG1ldGEuZGVzY3JpcHRpb247XG5cbiAgICBjb25zdCBvcHRpb25zID0gZ2V0Q29tcG9uZW50c0ZvclN1YnN5c3RlbShzZWxlY3RlZFNsb3QpO1xuICAgIGNvbnN0IGN1cnJlbnRJZCA9IGxvYWRvdXRbc2VsZWN0ZWRTbG90XTtcblxuICAgIHRoaXMucGFydHNMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3Qgb3B0IG9mIG9wdGlvbnMpIHtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBvcHQuaWQgPT09IGN1cnJlbnRJZDtcbiAgICAgIGNvbnN0IHRoZXJtYWxSaXNrID0gb3B0Lm1heFRlbXAgPCBldmFsdWF0aW9uLnBlYWtUZW1wO1xuXG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBjYXJkLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gYHBhcnQtY2FyZCR7aXNTZWxlY3RlZCA/ICcgc2VsZWN0ZWQnIDogJyd9JHt0aGVybWFsUmlzayA/ICcgdGhlcm1hbC1yaXNrJyA6ICcnfWA7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInBhcnQtY2FyZC1oZWFkXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYXJ0LW5hbWVcIj4ke29wdC5uYW1lfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInBhcnQtdGFnXCI+JHtpc1NlbGVjdGVkID8gJ0lOU1RBTExFRCcgOiBvcHQubWF0ZXJpYWxUYWd9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBhcnQtc3RhdHNcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicC1zdGF0XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInAtc3RhdC1rXCI+Q29zdDwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicC1zdGF0LXZcIj4kJHtvcHQuY29zdH08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInAtc3RhdFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwLXN0YXQta1wiPldlaWdodDwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicC1zdGF0LXZcIj4ke29wdC53ZWlnaHQudG9GaXhlZCgxKX1rZzwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicC1zdGF0XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInAtc3RhdC1rXCI+TWF4IFx1MDBCMEM8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInAtc3RhdC12JHt0aGVybWFsUmlzayA/ICcgZGFuZ2VyJyA6ICcnfVwiPiR7b3B0Lm1heFRlbXB9XHUwMEIwQzwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicC1zdGF0XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInAtc3RhdC1rXCI+T3V0cHV0PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwLXN0YXQtdlwiPiske29wdC5vdXRwdXQudG9GaXhlZCgxKX1MPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJwYXJ0LXRyYWRlb2ZmXCI+JHtvcHQudHJhZGVvZmZ9PC9wPlxuICAgICAgYDtcbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU2VsZWN0UGFydChzZWxlY3RlZFNsb3QsIG9wdC5pZCkpO1xuICAgICAgdGhpcy5wYXJ0c0xpc3QuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJNYXRyaXhQYW5lKHNwcmludDogU3ByaW50Q29uZmlnLCBldmFsdWF0aW9uOiBFdmFsdWF0aW9uUmVzdWx0KTogdm9pZCB7XG4gICAgY29uc3QgdGlsdFdvcmQgPVxuICAgICAgTWF0aC5hYnMoZXZhbHVhdGlvbi5iYWxhbmNlVGlsdCkgPCAwLjIyXG4gICAgICAgID8gJ0JhbGFuY2VkIEZ1bGNydW0nXG4gICAgICAgIDogZXZhbHVhdGlvbi5iYWxhbmNlVGlsdCA8IDBcbiAgICAgICAgICA/ICdMZWFuaW5nIEhlYXZ5IC8gT3ZlcmJ1aWx0J1xuICAgICAgICAgIDogJ0xlYW5pbmcgTGlnaHQgLyBMb3cgU2FmZXR5IE1hcmdpbic7XG5cbiAgICB0aGlzLmJhbGFuY2VTdW1tYXJ5LmlubmVySFRNTCA9IGBcbiAgICAgIDxzdHJvbmc+RnVsY3J1bSBTdGF0dXM6PC9zdHJvbmc+ICR7dGlsdFdvcmR9IFx1MjAyMlxuICAgICAgPHN0cm9uZz5XZWlnaHRlZCBUb3RhbDo8L3N0cm9uZz4gJHtldmFsdWF0aW9uLm1hdHJpeFNjb3JlfS8xMDA8YnI+XG4gICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2NvbG9yOiM0NzU1Njk7XCI+JHtzcHJpbnQuc3Rha2Vob2xkZXJOb3RlfTwvc3Bhbj5cbiAgICBgO1xuXG4gICAgdGhpcy5tYXRyaXhSb3dzLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3Qgcm93IG9mIGV2YWx1YXRpb24ubWF0cml4Um93cykge1xuICAgICAgY29uc3QgYmFyQ29sb3IgPSByb3cucGFzc2luZyA/ICcjMTZhMzRhJyA6ICcjZGMyNjI2JztcbiAgICAgIGNvbnN0IGRpdiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZGl2LmNsYXNzTmFtZSA9ICdtYXRyaXgtcm93JztcbiAgICAgIGRpdi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtYXRyaXgtcm93LXRvcFwiPlxuICAgICAgICAgIDxzcGFuPiR7cm93LmxhYmVsfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1hdHJpeC13ZWlnaHRcIj5XZWlnaHQgJHtyb3cud2VpZ2h0UGN0fSUgXHUyMDIyICske3Jvdy53ZWlnaHRlZFNjb3JlfSBwdHM8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWF0cml4LWJhci1iZ1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtYXRyaXgtYmFyLWZnXCIgc3R5bGU9XCJ3aWR0aDoke3Jvdy5yYXdTY29yZX0lO2JhY2tncm91bmQ6JHtiYXJDb2xvcn07XCI+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWF0cml4LXJvdy1zdWJcIj5cbiAgICAgICAgICA8c3Bhbj5DdXJyZW50OiAke3Jvdy5kaXNwbGF5VmFsdWV9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuPlRhcmdldDogJHtyb3cudGFyZ2V0VmFsdWV9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLm1hdHJpeFJvd3MuYXBwZW5kQ2hpbGQoZGl2KTtcbiAgICB9XG4gIH1cblxuICByZW5kZXJUZWxlbWV0cnlTdHJpcChzaW1SdW46IFNpbXVsYXRpb25SdW5TdGF0ZSwgZXZhbHVhdGlvbjogRXZhbHVhdGlvblJlc3VsdCk6IHZvaWQge1xuICAgIGlmICghc2ltUnVuLmFjdGl2ZSkge1xuICAgICAgdGhpcy50ZWxlbWV0cnlTdHJpcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnRlbGVtZXRyeVN0cmlwLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMudGVsZVBoYXNlLnRleHRDb250ZW50ID0gYFRIRVJNQUwgU1RSRVNTIENIQU1CRVIgXHUyMDE0IE1PTlRIICR7c2ltUnVuLmN1cnJlbnRNb250aH0gLyA2YDtcbiAgICB0aGlzLnRlbGVUZW1wLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzaW1SdW4uY3VycmVudFRlbXApfVx1MDBCMENgO1xuICAgIHRoaXMudGVsZVByb2dyZXNzLnN0eWxlLndpZHRoID0gYCR7TWF0aC5yb3VuZChzaW1SdW4ucHJvZ3Jlc3MgKiAxMDApfSVgO1xuICAgIHRoaXMudGVsZVBlYWsudGV4dENvbnRlbnQgPSBgJHtldmFsdWF0aW9uLnBlYWtUZW1wfVx1MDBCMENgO1xuICAgIHRoaXMudGVsZU1hcmdpbi50ZXh0Q29udGVudCA9XG4gICAgICBldmFsdWF0aW9uLnRoZXJtYWxNYXJnaW4gPj0gMFxuICAgICAgICA/IGArJHtldmFsdWF0aW9uLnRoZXJtYWxNYXJnaW59XHUwMEIwQyBPS2BcbiAgICAgICAgOiBgJHtldmFsdWF0aW9uLnRoZXJtYWxNYXJnaW59XHUwMEIwQyBXQVJQIWA7XG4gICAgdGhpcy50ZWxlRmxvdy50ZXh0Q29udGVudCA9IGAke2V2YWx1YXRpb24udG90YWxPdXRwdXQudG9GaXhlZCgxKX0gTC9ocmA7XG4gIH1cblxuICByZW5kZXJUdXRvcmlhbChzdGVwSW5kZXg6IG51bWJlciB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoc3RlcEluZGV4ID09PSBudWxsIHx8IHN0ZXBJbmRleCA+PSBUVVRPUklBTF9TVEVQUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1tzdGVwSW5kZXhdO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy50dXRTdGVwVGFnLnRleHRDb250ZW50ID0gYEdVSURFICR7c3RlcEluZGV4ICsgMX0vJHtUVVRPUklBTF9TVEVQUy5sZW5ndGh9YDtcbiAgICB0aGlzLnR1dFRpdGxlLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICB0aGlzLnR1dEJvZHkudGV4dENvbnRlbnQgPSBzdGVwLmJvZHk7XG4gICAgdGhpcy5idG5UdXROZXh0LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHN0ZXAucmVxdWlyZUFjdGlvbiAhPT0gJ2NoZWNrX2NvbnN0cmFpbnRzJyk7XG4gIH1cblxuICBzaG93Q29uY2VwdE1vZGFsKGNvbmNlcHRJZDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgY29uc3QgZGVmID0gQ09OQ0VQVFNbY29uY2VwdElkXTtcbiAgICB0aGlzLmNvbmNlcHRLaWNrZXIudGV4dENvbnRlbnQgPSBkZWYua2lja2VyO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gZGVmLnRpdGxlO1xuICAgIHRoaXMuY29uY2VwdEJvZHkudGV4dENvbnRlbnQgPSBkZWYucGxhaW5EZWZpbml0aW9uO1xuICAgIHRoaXMuY29uY2VwdFJlYWxXb3JsZC50ZXh0Q29udGVudCA9IGRlZi5yZWFsV29ybGRDb25uZWN0aW9uO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgaGlkZUNvbmNlcHRNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dUZXN0UmVzdWx0KHNwcmludDogU3ByaW50Q29uZmlnLCBldmFsdWF0aW9uOiBFdmFsdWF0aW9uUmVzdWx0LCBpc0ZpbmFsU3ByaW50OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0UmVzdWx0UGFzc2VkID0gZXZhbHVhdGlvbi5hbGxQYXNzZWQ7XG4gICAgdGhpcy5yZXN1bHRTdGFtcC50ZXh0Q29udGVudCA9IGV2YWx1YXRpb24uYWxsUGFzc2VkXG4gICAgICA/IGBTUFJJTlQgJHtzcHJpbnQuaWR9IFBBU1NFRCFgXG4gICAgICA6ICdGQUlMVVJFIFRFTEVNRVRSWSBSRVBPUlQnO1xuICAgIHRoaXMucmVzdWx0U3RhbXAuY2xhc3NOYW1lID0gYHJlc3VsdC1zdGFtcCR7ZXZhbHVhdGlvbi5hbGxQYXNzZWQgPyAnIHBhc3NlZCcgOiAnJ31gO1xuXG4gICAgaWYgKGV2YWx1YXRpb24uYWxsUGFzc2VkKSB7XG4gICAgICB0aGlzLnJlc3VsdFRpdGxlLnRleHRDb250ZW50ID0gaXNGaW5hbFNwcmludFxuICAgICAgICA/ICdBbGwgU3Rha2Vob2xkZXIgUmVxdWlyZW1lbnRzIFNhdGlzZmllZCEnXG4gICAgICAgIDogYFNwcmludCAke3NwcmludC5pZH0gUHJvdG90eXBlIFZlcmlmaWVkIWA7XG4gICAgICB0aGlzLnJlc3VsdFN1bW1hcnkudGV4dENvbnRlbnQgPSBgWW91ciBwdXJpZmllciBzdXJ2aXZlZCA2IG1vbnRocyBvZiBzaW11bGF0ZWQgc29sYXIgaGVhdCAoJHtldmFsdWF0aW9uLnBlYWtUZW1wfVx1MDBCMEMgcGVhaykgd2l0aCBhICR7ZXZhbHVhdGlvbi5zYWZldHlGYWN0b3IudG9GaXhlZCgyKX1cdTAwRDcgU2FmZXR5IEZhY3RvciBhbmQgJHtldmFsdWF0aW9uLm1hdHJpeFNjb3JlfS8xMDAgRGVjaXNpb24gTWF0cml4IHNjb3JlLmA7XG4gICAgICB0aGlzLmJ0blJlc3VsdEFjdGlvbi50ZXh0Q29udGVudCA9IGlzRmluYWxTcHJpbnRcbiAgICAgICAgPyAnVmlldyBTdGFrZWhvbGRlciBTaWduLU9mZidcbiAgICAgICAgOiBgQWR2YW5jZSB0byBTcHJpbnQgJHtzcHJpbnQuaWQgKyAxfSBcdTIxOTJgO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBjb3VudCA9IGV2YWx1YXRpb24uZGlhZ25vc3RpY3MubGVuZ3RoO1xuICAgICAgdGhpcy5yZXN1bHRUaXRsZS50ZXh0Q29udGVudCA9XG4gICAgICAgIGNvdW50ID09PSAxID8gJzEgRW5naW5lZXJpbmcgSXNzdWUgRm91bmQnIDogYCR7Y291bnR9IEVuZ2luZWVyaW5nIElzc3VlcyBGb3VuZGA7XG4gICAgICB0aGlzLnJlc3VsdFN1bW1hcnkudGV4dENvbnRlbnQgPVxuICAgICAgICAnR3JlYXQgZGF0YSEgUmV2aWV3IHRoZSB0ZWxlbWV0cnkgYmVsb3cgdG8gc2VlIHdoYXQgZmFpbGVkLCB3aHkgaXQgaGFwcGVuZWQsIGFuZCB3aGljaCBwYXJ0IHN3YXAgd2lsbCBmaXggaXQuJztcbiAgICAgIHRoaXMuYnRuUmVzdWx0QWN0aW9uLnRleHRDb250ZW50ID0gJ1JlZmluZSBQcm90b3R5cGUnO1xuICAgIH1cblxuICAgIGNvbnN0IGh0bWwgPSB0aGlzLmJ1aWxkRmluZGluZ3NIdG1sKGV2YWx1YXRpb24pO1xuICAgIHRoaXMucmVzdWx0RmluZGluZ3MuaW5uZXJIVE1MID0gaHRtbDtcbiAgICB0aGlzLnJlcG9ydENvbnRlbnQuaW5uZXJIVE1MID0gaHRtbDtcbiAgICB0aGlzLnJlc3VsdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgaGlkZVJlc3VsdE1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMucmVzdWx0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkRmluZGluZ3NIdG1sKGV2YWx1YXRpb246IEV2YWx1YXRpb25SZXN1bHQpOiBzdHJpbmcge1xuICAgIGlmIChldmFsdWF0aW9uLmFsbFBhc3NlZCkge1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImZpbmRpbmctY2FyZCBwYXNzLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmluZGluZy13aGF0XCI+XHUyNzEzIFplcm8gVGhlcm1hbCBGYWlsdXJlcyBcdTIwMjIgQWxsIENvbnN0cmFpbnRzIE1ldDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJmaW5kaW5nLXdoeVwiPlxuICAgICAgICAgICAgQ29zdDogJCR7ZXZhbHVhdGlvbi50b3RhbENvc3R9IHwgV2VpZ2h0OiAke2V2YWx1YXRpb24udG90YWxXZWlnaHQudG9GaXhlZCgxKX0ga2cgfFxuICAgICAgICAgICAgT3V0cHV0OiAke2V2YWx1YXRpb24udG90YWxPdXRwdXQudG9GaXhlZCgxKX0gTC9ociB8IFNhZmV0eSBGYWN0b3I6ICR7ZXZhbHVhdGlvbi5zYWZldHlGYWN0b3IudG9GaXhlZCgyKX1cdTAwRDdcbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmluZGluZy10aXBcIj5cbiAgICAgICAgICAgIFBlYWsgY2hhbWJlciB0ZW1wZXJhdHVyZSAoJHtldmFsdWF0aW9uLnBlYWtUZW1wfVx1MDBCMEMpIHN0YXllZCBzYWZlbHkgYmVsb3cgeW91ciBsb3dlc3QtcmF0ZWQgcGFydCAoJHtldmFsdWF0aW9uLm1pbk1heFRlbXB9XHUwMEIwQykuXG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICByZXR1cm4gZXZhbHVhdGlvbi5kaWFnbm9zdGljc1xuICAgICAgLm1hcChcbiAgICAgICAgKGQpID0+IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImZpbmRpbmctY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJmaW5kaW5nLXdoYXRcIj5cdTI2QTAgJHtkLndoYXR9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImZpbmRpbmctd2h5XCI+PHN0cm9uZz5XaHk6PC9zdHJvbmc+ICR7ZC53aHl9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImZpbmRpbmctdGlwXCI+PHN0cm9uZz5Ib3cgdG8gSXRlcmF0ZTo8L3N0cm9uZz4gJHtkLmhvd1RvSXRlcmF0ZX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG4gIH1cblxuICBvcGVuR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QuaW5uZXJIVE1MID0gT2JqZWN0LnZhbHVlcyhDT05DRVBUUylcbiAgICAgIC5tYXAoXG4gICAgICAgIChjKSA9PiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtXCI+XG4gICAgICAgICAgPGg0PiR7Yy50aXRsZX08L2g0PlxuICAgICAgICAgIDxwPiR7Yy5wbGFpbkRlZmluaXRpb259PC9wPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGBcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBjbG9zZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dTaWduT2ZmKFxuICAgIGxvYWRvdXQ6IFByb3RvdHlwZUxvYWRvdXQsXG4gICAgZXZhbHVhdGlvbjogRXZhbHVhdGlvblJlc3VsdCxcbiAgICB0b3RhbEl0ZXJhdGlvbnM6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICB0aGlzLmh1ZFJvb3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5yZXN1bHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcblxuICAgIHRoaXMuc2lnbm9mZlN0YXRzLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzby1zdGF0XCI+PHNwYW4+RmluYWwgVW5pdCBDb3N0PC9zcGFuPjxzdHJvbmc+JCR7ZXZhbHVhdGlvbi50b3RhbENvc3R9PC9zdHJvbmc+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic28tc3RhdFwiPjxzcGFuPkNhcnJ5IFdlaWdodDwvc3Bhbj48c3Ryb25nPiR7ZXZhbHVhdGlvbi50b3RhbFdlaWdodC50b0ZpeGVkKDEpfSBrZzwvc3Ryb25nPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInNvLXN0YXRcIj48c3Bhbj5DbGVhbiBXYXRlciBPdXRwdXQ8L3NwYW4+PHN0cm9uZz4ke2V2YWx1YXRpb24udG90YWxPdXRwdXQudG9GaXhlZCgxKX0gTC9ocjwvc3Ryb25nPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInNvLXN0YXRcIj48c3Bhbj5TYWZldHkgRmFjdG9yIC8gU2NvcmU8L3NwYW4+PHN0cm9uZz4ke2V2YWx1YXRpb24uc2FmZXR5RmFjdG9yLnRvRml4ZWQoMil9XHUwMEQ3ICgke2V2YWx1YXRpb24ubWF0cml4U2NvcmV9LzEwMCk8L3N0cm9uZz48L2Rpdj5cbiAgICBgO1xuXG4gICAgY29uc3QgcGFydExpbmVzID0gU1VCU1lTVEVNUy5tYXAoKHMpID0+IHtcbiAgICAgIGNvbnN0IHBhcnQgPSBnZXRDb21wb25lbnRCeUlkKGxvYWRvdXRbcy5pZF0pO1xuICAgICAgcmV0dXJuIGA8ZGl2PjxzdHJvbmc+JHtzLmxhYmVsfTo8L3N0cm9uZz4gJHtwYXJ0Lm5hbWV9ICgkJHtwYXJ0LmNvc3R9LCAke3BhcnQud2VpZ2h0LnRvRml4ZWQoMSl9IGtnKTwvZGl2PmA7XG4gICAgfSkuam9pbignJyk7XG5cbiAgICB0aGlzLnNpZ25vZmZQYXJ0cy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IHN0eWxlPVwibWFyZ2luLWJvdHRvbTo2cHg7Zm9udC1mYW1pbHk6J0NoYWtyYVBldGNoJyxzYW5zLXNlcmlmO2NvbG9yOiMxNTgwM2Q7XCI+XG4gICAgICAgIENlcnRpZmllZCBQcm9kdWN0aW9uIEJpbGwgb2YgTWF0ZXJpYWxzICgke3RvdGFsSXRlcmF0aW9uc30gdG90YWwgdGVzdCBpdGVyYXRpb25zKVxuICAgICAgPC9kaXY+XG4gICAgICAke3BhcnRMaW5lc31cbiAgICBgO1xuXG4gICAgdGhpcy5zaWdub2ZmT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGlzTW9kYWxPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAoXG4gICAgICAhdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgIXRoaXMucmVzdWx0TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgIXRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpXG4gICAgKTtcbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIGRlbGV0ZVN0YXRlLFxuICBsb2FkU3RhdGUsXG4gIHJlZ2lzdGVyQXV0b1NhdmUsXG4gIHNhdmVTdGF0ZSxcbn0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBHYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEJlbmNoQ2FudmFzIH0gZnJvbSAnLi9iZW5jaENhbnZhcyc7XG5pbXBvcnQgeyBERUZBVUxUX0xPQURPVVQsIFNQUklOVFMsIFNVQlNZU1RFTVMgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgZXZhbHVhdGVQcm90b3R5cGUgfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUge1xuICBDb25jZXB0SWQsXG4gIEV2YWx1YXRpb25SZXN1bHQsXG4gIEdhbWVTY3JlZW4sXG4gIEluc3BlY3RvclRhYixcbiAgUHJvdG90eXBlTG9hZG91dCxcbiAgU2F2ZWRQcm9ncmVzcyxcbiAgU2ltdWxhdGlvblJ1blN0YXRlLFxuICBTdWJzeXN0ZW1JZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBHYW1lVUkgfSBmcm9tICcuL3VpJztcblxuY29uc3QgU0FWRV9LRVkgPSAnc29sYXJfcHVyaWZpZXJfc2F2ZV92MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZWRQcm9ncmVzcyA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgc3ByaW50SW5kZXg6IDAsXG4gIGxvYWRvdXQ6IHsgLi4uREVGQVVMVF9MT0FET1VUIH0sXG4gIHNlZW5Db25jZXB0czogW10sXG4gIHR1dG9yaWFsRG9uZTogZmFsc2UsXG4gIHRvdGFsSXRlcmF0aW9uczogMCxcbiAgc3ByaW50SXRlcmF0aW9uczogWzAsIDAsIDBdLFxuICBiZXN0TWF0cml4U2NvcmU6IDAsXG4gIGNvbXBsZXRlZFJ1bnM6IDAsXG59O1xuXG5jbGFzcyBTb2xhclB1cmlmaWVyR2FtZSB7XG4gIHByaXZhdGUgYXVkaW8gPSBuZXcgR2FtZUF1ZGlvKCk7XG4gIHByaXZhdGUgY2FudmFzOiBCZW5jaENhbnZhcztcbiAgcHJpdmF0ZSB1aTogR2FtZVVJO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzcHJpbnRJbmRleCA9IDA7XG4gIHByaXZhdGUgbG9hZG91dDogUHJvdG90eXBlTG9hZG91dCA9IHsgLi4uREVGQVVMVF9MT0FET1VUIH07XG4gIHByaXZhdGUgc2VsZWN0ZWRTbG90OiBTdWJzeXN0ZW1JZCA9ICdjb2xsZWN0b3InO1xuICBwcml2YXRlIGFjdGl2ZVRhYjogSW5zcGVjdG9yVGFiID0gJ3BhcnRzJztcbiAgcHJpdmF0ZSBzZWVuQ29uY2VwdHMgPSBuZXcgU2V0PENvbmNlcHRJZD4oKTtcbiAgcHJpdmF0ZSBjb25jZXB0UXVldWU6IENvbmNlcHRJZFtdID0gW107XG4gIHByaXZhdGUgYWN0aXZlQ29uY2VwdDogQ29uY2VwdElkIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXA6IG51bWJlciB8IG51bGwgPSAwO1xuICBwcml2YXRlIHR1dG9yaWFsRG9uZSA9IGZhbHNlO1xuXG4gIHByaXZhdGUgdG90YWxJdGVyYXRpb25zID0gMDtcbiAgcHJpdmF0ZSBzcHJpbnRJdGVyYXRpb25zID0gWzAsIDAsIDBdO1xuICBwcml2YXRlIGJlc3RNYXRyaXhTY29yZSA9IDA7XG4gIHByaXZhdGUgY29tcGxldGVkUnVucyA9IDA7XG5cbiAgcHJpdmF0ZSBldmFsdWF0aW9uOiBFdmFsdWF0aW9uUmVzdWx0O1xuICBwcml2YXRlIHNpbVJ1bjogU2ltdWxhdGlvblJ1blN0YXRlID0ge1xuICAgIGFjdGl2ZTogZmFsc2UsXG4gICAgZWxhcHNlZDogMCxcbiAgICBkdXJhdGlvbjogMi42LFxuICAgIHByb2dyZXNzOiAwLFxuICAgIGN1cnJlbnRNb250aDogMSxcbiAgICBjdXJyZW50VGVtcDogMjQsXG4gICAgY29tcGxldGVkOiBmYWxzZSxcbiAgfTtcblxuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RUcyA9IDA7XG4gIHByaXZhdGUgaHVtVGltZXIgPSAwO1xuICBwcml2YXRlIHNhdmVkU25hcHNob3Q6IFNhdmVkUHJvZ3Jlc3MgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBjb25zdCBjYW52YXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiZW5jaC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLmNhbnZhcyA9IG5ldyBCZW5jaENhbnZhcyhjYW52YXNFbCwgKHNsb3QpID0+IHRoaXMuaGFuZGxlU2VsZWN0U2xvdChzbG90KSk7XG4gICAgdGhpcy51aSA9IG5ldyBHYW1lVUkoe1xuICAgICAgb25TdGFydE5ldzogKCkgPT4gdGhpcy5zdGFydE5ld1J1bigpLFxuICAgICAgb25Db250aW51ZVNhdmVkOiAoKSA9PiB0aGlzLmNvbnRpbnVlU2F2ZWRSdW4oKSxcbiAgICAgIG9uU2VsZWN0U2xvdDogKHNsb3QpID0+IHRoaXMuaGFuZGxlU2VsZWN0U2xvdChzbG90KSxcbiAgICAgIG9uU2VsZWN0UGFydDogKHNsb3QsIHBhcnRJZCkgPT4gdGhpcy5oYW5kbGVTZWxlY3RQYXJ0KHNsb3QsIHBhcnRJZCksXG4gICAgICBvblNlbGVjdFRhYjogKHRhYikgPT4gdGhpcy5oYW5kbGVTZWxlY3RUYWIodGFiKSxcbiAgICAgIG9uUnVuVGVzdDogKCkgPT4gdGhpcy5zdGFydFRoZXJtYWxUZXN0KCksXG4gICAgICBvbkFkdmFuY2VTcHJpbnQ6ICgpID0+IHRoaXMuYWR2YW5jZVNwcmludCgpLFxuICAgICAgb25EaXNtaXNzUmVzdWx0OiAoKSA9PiB0aGlzLmRpc21pc3NSZXN1bHQoKSxcbiAgICAgIG9uRGlzbWlzc0NvbmNlcHQ6ICgpID0+IHRoaXMuZGlzbWlzc0NvbmNlcHQoKSxcbiAgICAgIG9uU2tpcFR1dG9yaWFsOiAoKSA9PiB0aGlzLmZpbmlzaFR1dG9yaWFsKCksXG4gICAgICBvbk5leHRUdXRvcmlhbDogKCkgPT4gdGhpcy5hZHZhbmNlVHV0b3JpYWxTdGVwKCksXG4gICAgICBvblRvZ2dsZUF1ZGlvOiAoKSA9PiB0aGlzLnRvZ2dsZUF1ZGlvKCksXG4gICAgICBvblJlcGxheTogKCkgPT4gdGhpcy5zdGFydE5ld1J1bigpLFxuICAgIH0pO1xuXG4gICAgdGhpcy5ldmFsdWF0aW9uID0gZXZhbHVhdGVQcm90b3R5cGUodGhpcy5sb2Fkb3V0LCBTUFJJTlRTWzBdKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy5iaW5kR2xvYmFsRXZlbnRzKCk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIC8vIFdhaXQgYnJpZWZseSBmb3Igb2ZmbGluZSBmb250cyBzbyBjYW52YXMgdGV4dCBkcmF3cyB3aXRoIENoYWtyYVBldGNoL1NwYWNlTW9ub1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgICAgbmV3IFByb21pc2UoKHIpID0+IHNldFRpbWVvdXQociwgNDAwKSksXG4gICAgICBdKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBmb250IGxvYWQgcmVqZWN0aW9uc1xuICAgIH1cblxuICAgIHRoaXMuYXVkaW8ucHJlbG9hZCgpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB0aGlzLnVpLnNldEF1ZGlvTXV0ZWQodGhpcy5hdWRpby5pc011dGVkKCkpO1xuXG4gICAgLy8gSHlkcmF0ZSBzYXZlZCBwcm9ncmVzc1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRQcm9ncmVzcyB8IG51bGw+KFNBVkVfS0VZLCBudWxsKTtcbiAgICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcgJiYgTnVtYmVyLmlzRmluaXRlKHJhdy5zcHJpbnRJbmRleCkpIHtcbiAgICAgICAgY29uc3QgY2xhbXBlZElkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKFNQUklOVFMubGVuZ3RoIC0gMSwgcmF3LnNwcmludEluZGV4KSk7XG4gICAgICAgIHRoaXMuc2F2ZWRTbmFwc2hvdCA9IHtcbiAgICAgICAgICAuLi5zdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKSxcbiAgICAgICAgICAuLi5yYXcsXG4gICAgICAgICAgc3ByaW50SW5kZXg6IGNsYW1wZWRJZHgsXG4gICAgICAgICAgbG9hZG91dDogeyAuLi5ERUZBVUxUX0xPQURPVVQsIC4uLihyYXcubG9hZG91dCA/PyB7fSkgfSxcbiAgICAgICAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkocmF3LnNlZW5Db25jZXB0cykgPyByYXcuc2VlbkNvbmNlcHRzIDogW10sXG4gICAgICAgICAgc3ByaW50SXRlcmF0aW9uczogQXJyYXkuaXNBcnJheShyYXcuc3ByaW50SXRlcmF0aW9ucylcbiAgICAgICAgICAgID8gcmF3LnNwcmludEl0ZXJhdGlvbnNcbiAgICAgICAgICAgIDogWzAsIDAsIDBdLFxuICAgICAgICB9O1xuICAgICAgICBjb25zdCBoYXNQcm9ncmVzcyA9XG4gICAgICAgICAgdGhpcy5zYXZlZFNuYXBzaG90LnNwcmludEluZGV4ID4gMCB8fCB0aGlzLnNhdmVkU25hcHNob3QudG90YWxJdGVyYXRpb25zID4gMDtcbiAgICAgICAgdGhpcy51aS5zZXRIYXNTYXZlZEdhbWUoaGFzUHJvZ3Jlc3MsIHRoaXMuc2F2ZWRTbmFwc2hvdC5zcHJpbnRJbmRleCArIDEpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIHN0b3JhZ2UgZmFsbGJhY2sgZXJyb3JzXG4gICAgfVxuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiB0aGlzLmJ1aWxkU2F2ZVBheWxvYWQoKSwgeyBpbnRlcnZhbE1zOiAxMjAwMCwga2V5OiBTQVZFX0tFWSB9KTtcblxuICAgIHRoaXMudWkuc2hvd1RpdGxlKCk7XG4gICAgdGhpcy5zeW5jSGFuZGxlKCk7XG4gICAgdGhpcy5sYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHRzKSA9PiB0aGlzLmxvb3AodHMpKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEdsb2JhbEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5jYW52YXMucmVzaXplKCkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMudWkuaXNNb2RhbE9wZW4oKSkgcmV0dXJuO1xuICAgICAgaWYgKGUua2V5ID09PSAnMScpIHRoaXMuaGFuZGxlU2VsZWN0U2xvdCgnY29sbGVjdG9yJyk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzInKSB0aGlzLmhhbmRsZVNlbGVjdFNsb3QoJ2NoYW1iZXInKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMycpIHRoaXMuaGFuZGxlU2VsZWN0U2xvdCgnY29uZGVuc2VyJyk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzQnKSB0aGlzLmhhbmRsZVNlbGVjdFNsb3QoJ2ZyYW1lJyk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHRoaXMudG9nZ2xlQXVkaW8oKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0VGhlcm1hbFRlc3QoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTYXZlUGF5bG9hZCgpOiBTYXZlZFByb2dyZXNzIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIHNwcmludEluZGV4OiB0aGlzLnNwcmludEluZGV4LFxuICAgICAgbG9hZG91dDogeyAuLi50aGlzLmxvYWRvdXQgfSxcbiAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuZnJvbSh0aGlzLnNlZW5Db25jZXB0cyksXG4gICAgICB0dXRvcmlhbERvbmU6IHRoaXMudHV0b3JpYWxEb25lLFxuICAgICAgdG90YWxJdGVyYXRpb25zOiB0aGlzLnRvdGFsSXRlcmF0aW9ucyxcbiAgICAgIHNwcmludEl0ZXJhdGlvbnM6IFsuLi50aGlzLnNwcmludEl0ZXJhdGlvbnNdLFxuICAgICAgYmVzdE1hdHJpeFNjb3JlOiB0aGlzLmJlc3RNYXRyaXhTY29yZSxcbiAgICAgIGNvbXBsZXRlZFJ1bnM6IHRoaXMuY29tcGxldGVkUnVucyxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0UHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLmJ1aWxkU2F2ZVBheWxvYWQoKSkuY2F0Y2goKCkgPT4ge30pO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydE5ld1J1bigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuXG4gICAgdGhpcy5zcHJpbnRJbmRleCA9IDA7XG4gICAgdGhpcy5sb2Fkb3V0ID0geyAuLi5ERUZBVUxUX0xPQURPVVQgfTtcbiAgICB0aGlzLnNlbGVjdGVkU2xvdCA9ICdjb2xsZWN0b3InO1xuICAgIHRoaXMuYWN0aXZlVGFiID0gJ3BhcnRzJztcbiAgICB0aGlzLnRvdGFsSXRlcmF0aW9ucyA9IDA7XG4gICAgdGhpcy5zcHJpbnRJdGVyYXRpb25zID0gWzAsIDAsIDBdO1xuICAgIHRoaXMudHV0b3JpYWxEb25lID0gZmFsc2U7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgIHRoaXMuY29uY2VwdFF1ZXVlID0gW107XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0ID0gbnVsbDtcbiAgICB0aGlzLnNpbVJ1bi5hY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcblxuICAgIGRlbGV0ZVN0YXRlKFNBVkVfS0VZKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgdGhpcy5yZWNhbGN1bGF0ZSgpO1xuICAgIHRoaXMudWkuc2hvd0dhbWVwbGF5KCk7XG4gICAgdGhpcy51aS5zZXRBY3RpdmVUYWIoJ3BhcnRzJyk7XG4gICAgdGhpcy51aS5yZW5kZXJUdXRvcmlhbCh0aGlzLnR1dG9yaWFsU3RlcCk7XG4gICAgdGhpcy5yZWZyZXNoVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgY29udGludWVTYXZlZFJ1bigpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2F2ZWRTbmFwc2hvdCkge1xuICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuXG4gICAgdGhpcy5zcHJpbnRJbmRleCA9IHRoaXMuc2F2ZWRTbmFwc2hvdC5zcHJpbnRJbmRleDtcbiAgICB0aGlzLmxvYWRvdXQgPSB7IC4uLnRoaXMuc2F2ZWRTbmFwc2hvdC5sb2Fkb3V0IH07XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMgPSBuZXcgU2V0KHRoaXMuc2F2ZWRTbmFwc2hvdC5zZWVuQ29uY2VwdHMpO1xuICAgIHRoaXMudHV0b3JpYWxEb25lID0gdGhpcy5zYXZlZFNuYXBzaG90LnR1dG9yaWFsRG9uZTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IHRoaXMudHV0b3JpYWxEb25lID8gbnVsbCA6IDA7XG4gICAgdGhpcy50b3RhbEl0ZXJhdGlvbnMgPSB0aGlzLnNhdmVkU25hcHNob3QudG90YWxJdGVyYXRpb25zO1xuICAgIHRoaXMuc3ByaW50SXRlcmF0aW9ucyA9IFsuLi50aGlzLnNhdmVkU25hcHNob3Quc3ByaW50SXRlcmF0aW9uc107XG4gICAgdGhpcy5iZXN0TWF0cml4U2NvcmUgPSB0aGlzLnNhdmVkU25hcHNob3QuYmVzdE1hdHJpeFNjb3JlO1xuICAgIHRoaXMuY29tcGxldGVkUnVucyA9IHRoaXMuc2F2ZWRTbmFwc2hvdC5jb21wbGV0ZWRSdW5zO1xuICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gJ2NvbGxlY3Rvcic7XG4gICAgdGhpcy5hY3RpdmVUYWIgPSAncGFydHMnO1xuICAgIHRoaXMuc2ltUnVuLmFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuXG4gICAgdGhpcy5yZWNhbGN1bGF0ZSgpO1xuICAgIHRoaXMudWkuc2hvd0dhbWVwbGF5KCk7XG4gICAgdGhpcy51aS5zZXRBY3RpdmVUYWIoJ3BhcnRzJyk7XG4gICAgdGhpcy51aS5yZW5kZXJUdXRvcmlhbCh0aGlzLnR1dG9yaWFsU3RlcCk7XG4gICAgdGhpcy5yZWZyZXNoVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlU2VsZWN0U2xvdChzbG90OiBTdWJzeXN0ZW1JZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2ltUnVuLmFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICB0aGlzLnNlbGVjdGVkU2xvdCA9IHNsb3Q7XG4gICAgaWYgKHRoaXMuYWN0aXZlVGFiICE9PSAncGFydHMnKSB7XG4gICAgICB0aGlzLmFjdGl2ZVRhYiA9ICdwYXJ0cyc7XG4gICAgICB0aGlzLnVpLnNldEFjdGl2ZVRhYigncGFydHMnKTtcbiAgICB9XG4gICAgdGhpcy5yZWZyZXNoVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlU2VsZWN0UGFydChzbG90OiBTdWJzeXN0ZW1JZCwgcGFydElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnNpbVJ1bi5hY3RpdmUpIHJldHVybjtcbiAgICBpZiAodGhpcy5sb2Fkb3V0W3Nsb3RdID09PSBwYXJ0SWQpIHJldHVybjtcblxuICAgIHRoaXMubG9hZG91dCA9IHsgLi4udGhpcy5sb2Fkb3V0LCBbc2xvdF06IHBhcnRJZCB9O1xuICAgIHRoaXMuYXVkaW8ucGxheSgncGxhY2UnKTtcbiAgICB0aGlzLmNhbnZhcy50cmlnZ2VyU3dhcEZsYXNoKHNsb3QpO1xuICAgIHRoaXMucmVjYWxjdWxhdGUoKTtcblxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCAmJiBzbG90ID09PSAnY29sbGVjdG9yJykge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgdGhpcy51aS5yZW5kZXJUdXRvcmlhbCh0aGlzLnR1dG9yaWFsU3RlcCk7XG4gICAgfVxuXG4gICAgdGhpcy5yZWZyZXNoVUkoKTtcbiAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTZWxlY3RUYWIodGFiOiBJbnNwZWN0b3JUYWIpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgdGhpcy5hY3RpdmVUYWIgPSB0YWI7XG4gICAgdGhpcy51aS5zZXRBY3RpdmVUYWIodGFiKTtcblxuICAgIGlmICh0YWIgPT09ICdtYXRyaXgnKSB7XG4gICAgICB0aGlzLmVucXVldWVDb25jZXB0KCdkZWNpc2lvbl9tYXRyaXgnKTtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMikge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICAgIHRoaXMudWkucmVuZGVyVHV0b3JpYWwodGhpcy50dXRvcmlhbFN0ZXApO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVR1dG9yaWFsU3RlcCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IG51bGwpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNSB9KTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCArPSAxO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA+PSA0KSB7XG4gICAgICB0aGlzLmZpbmlzaFR1dG9yaWFsKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudWkucmVuZGVyVHV0b3JpYWwodGhpcy50dXRvcmlhbFN0ZXApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbERvbmUgPSB0cnVlO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gbnVsbDtcbiAgICB0aGlzLnVpLnJlbmRlclR1dG9yaWFsKG51bGwpO1xuICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gIH1cblxuICBwcml2YXRlIGVucXVldWVDb25jZXB0KGlkOiBDb25jZXB0SWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zZWVuQ29uY2VwdHMuaGFzKGlkKSB8fCB0aGlzLmNvbmNlcHRRdWV1ZS5pbmNsdWRlcyhpZCkgfHwgdGhpcy5hY3RpdmVDb25jZXB0ID09PSBpZCkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmNvbmNlcHRRdWV1ZS5wdXNoKGlkKTtcbiAgICB0aGlzLm1heWJlU2hvd05leHRDb25jZXB0KCk7XG4gIH1cblxuICBwcml2YXRlIG1heWJlU2hvd05leHRDb25jZXB0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmFjdGl2ZUNvbmNlcHQgIT09IG51bGwgfHwgdGhpcy5zaW1SdW4uYWN0aXZlKSByZXR1cm47XG4gICAgaWYgKHRoaXMudWkuaXNNb2RhbE9wZW4oKSkgcmV0dXJuO1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLmNvbmNlcHRRdWV1ZS5zaGlmdCgpO1xuICAgIGlmICghbmV4dCkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdCA9IG5leHQ7XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKG5leHQpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgncG9wdXAnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICB0aGlzLnVpLnNob3dDb25jZXB0TW9kYWwobmV4dCk7XG4gICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgZGlzbWlzc0NvbmNlcHQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycsIHsgdm9sdW1lOiAwLjUgfSk7XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0ID0gbnVsbDtcbiAgICB0aGlzLnVpLmhpZGVDb25jZXB0TW9kYWwoKTtcbiAgICB0aGlzLm1heWJlU2hvd05leHRDb25jZXB0KCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0VGhlcm1hbFRlc3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zaW1SdW4uYWN0aXZlKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2hhbWJlcl9odW0nLCB7IHZvbHVtZTogMC41NSB9KTtcblxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMykge1xuICAgICAgdGhpcy5maW5pc2hUdXRvcmlhbCgpO1xuICAgIH1cblxuICAgIHRoaXMucmVjYWxjdWxhdGUoKTtcbiAgICB0aGlzLnRvdGFsSXRlcmF0aW9ucyArPSAxO1xuICAgIHRoaXMuc3ByaW50SXRlcmF0aW9uc1t0aGlzLnNwcmludEluZGV4XSA9ICh0aGlzLnNwcmludEl0ZXJhdGlvbnNbdGhpcy5zcHJpbnRJbmRleF0gPz8gMCkgKyAxO1xuXG4gICAgdGhpcy5zaW1SdW4gPSB7XG4gICAgICBhY3RpdmU6IHRydWUsXG4gICAgICBlbGFwc2VkOiAwLFxuICAgICAgZHVyYXRpb246IDIuNSxcbiAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgY3VycmVudE1vbnRoOiAxLFxuICAgICAgY3VycmVudFRlbXA6IDI0LFxuICAgICAgY29tcGxldGVkOiBmYWxzZSxcbiAgICB9O1xuICAgIHRoaXMuc2NyZWVuID0gJ3Rlc3RpbmcnO1xuICAgIHRoaXMuaHVtVGltZXIgPSAwLjU1O1xuICAgIHRoaXMucmVmcmVzaFVJKCk7XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlVGhlcm1hbFRlc3QoKTogdm9pZCB7XG4gICAgdGhpcy5zaW1SdW4uYWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5zaW1SdW4uY29tcGxldGVkID0gdHJ1ZTtcbiAgICB0aGlzLnNpbVJ1bi5wcm9ncmVzcyA9IDE7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG5cbiAgICBjb25zdCBzcHJpbnQgPSBTUFJJTlRTW3RoaXMuc3ByaW50SW5kZXhdO1xuICAgIHRoaXMucmVjYWxjdWxhdGUoKTtcblxuICAgIGlmICh0aGlzLmV2YWx1YXRpb24ubWF0cml4U2NvcmUgPiB0aGlzLmJlc3RNYXRyaXhTY29yZSkge1xuICAgICAgdGhpcy5iZXN0TWF0cml4U2NvcmUgPSB0aGlzLmV2YWx1YXRpb24ubWF0cml4U2NvcmU7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZXZhbHVhdGlvbi5hbGxQYXNzZWQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc3VjY2VzcycsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgICBpZiAoIXRoaXMuc2VlbkNvbmNlcHRzLmhhcygnc2FmZXR5X2ZhY3RvcicpKSB7XG4gICAgICAgIHRoaXMuY29uY2VwdFF1ZXVlLnB1c2goJ3NhZmV0eV9mYWN0b3InKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd3YXJuaW5nJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgICBpZiAoIXRoaXMuc2VlbkNvbmNlcHRzLmhhcygnaXRlcmF0aW9uJykpIHtcbiAgICAgICAgdGhpcy5jb25jZXB0UXVldWUucHVzaCgnaXRlcmF0aW9uJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLnNlZW5Db25jZXB0cy5oYXMoJ3RoZXJtYWxfc3RyZXNzJykpIHtcbiAgICAgIHRoaXMuY29uY2VwdFF1ZXVlLnVuc2hpZnQoJ3RoZXJtYWxfc3RyZXNzJyk7XG4gICAgfVxuXG4gICAgdGhpcy51aS5yZW5kZXJUZWxlbWV0cnlTdHJpcCh0aGlzLnNpbVJ1biwgdGhpcy5ldmFsdWF0aW9uKTtcbiAgICB0aGlzLnVpLnNob3dUZXN0UmVzdWx0KHNwcmludCwgdGhpcy5ldmFsdWF0aW9uLCB0aGlzLnNwcmludEluZGV4ID09PSBTUFJJTlRTLmxlbmd0aCAtIDEpO1xuICAgIHRoaXMucmVmcmVzaFVJKCk7XG4gICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgZGlzbWlzc1Jlc3VsdCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy51aS5oaWRlUmVzdWx0TW9kYWwoKTtcbiAgICB0aGlzLnVpLnJlbmRlclR1dG9yaWFsKHRoaXMudHV0b3JpYWxTdGVwKTtcbiAgICB0aGlzLm1heWJlU2hvd05leHRDb25jZXB0KCk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VTcHJpbnQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgIHRoaXMudWkuaGlkZVJlc3VsdE1vZGFsKCk7XG5cbiAgICBpZiAodGhpcy5zcHJpbnRJbmRleCA+PSBTUFJJTlRTLmxlbmd0aCAtIDEpIHtcbiAgICAgIHRoaXMuY29tcGxldGVkUnVucyArPSAxO1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdzdWNjZXNzJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gICAgICB0aGlzLnVpLnNob3dTaWduT2ZmKHRoaXMubG9hZG91dCwgdGhpcy5ldmFsdWF0aW9uLCB0aGlzLnRvdGFsSXRlcmF0aW9ucyk7XG4gICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgdGhpcy5zeW5jSGFuZGxlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5zcHJpbnRJbmRleCArPSAxO1xuICAgIGNvbnN0IG5leHRTcHJpbnQgPSBTUFJJTlRTW3RoaXMuc3ByaW50SW5kZXhdO1xuICAgIHRoaXMucmVjYWxjdWxhdGUoKTtcbiAgICB0aGlzLnJlZnJlc2hVSSgpO1xuICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG5cbiAgICBpZiAobmV4dFNwcmludC5pbnRyb0NvbmNlcHRJZCkge1xuICAgICAgdGhpcy5lbnF1ZXVlQ29uY2VwdChuZXh0U3ByaW50LmludHJvQ29uY2VwdElkKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5tYXliZVNob3dOZXh0Q29uY2VwdCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlQXVkaW8oKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICB0aGlzLnVpLnNldEF1ZGlvTXV0ZWQobXV0ZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWNhbGN1bGF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmV2YWx1YXRpb24gPSBldmFsdWF0ZVByb3RvdHlwZSh0aGlzLmxvYWRvdXQsIFNQUklOVFNbdGhpcy5zcHJpbnRJbmRleF0pO1xuICAgIHRoaXMuc3luY0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoVUkoKTogdm9pZCB7XG4gICAgY29uc3Qgc3ByaW50ID0gU1BSSU5UU1t0aGlzLnNwcmludEluZGV4XTtcbiAgICB0aGlzLnVpLnJlbmRlckhVRChcbiAgICAgIHNwcmludCxcbiAgICAgIHRoaXMubG9hZG91dCxcbiAgICAgIHRoaXMuc2VsZWN0ZWRTbG90LFxuICAgICAgdGhpcy5ldmFsdWF0aW9uLFxuICAgICAgdGhpcy5zcHJpbnRJdGVyYXRpb25zW3RoaXMuc3ByaW50SW5kZXhdID8/IDAsXG4gICAgICB0aGlzLnNpbVJ1bi5hY3RpdmVcbiAgICApO1xuICAgIHRoaXMudWkucmVuZGVyVGVsZW1ldHJ5U3RyaXAodGhpcy5zaW1SdW4sIHRoaXMuZXZhbHVhdGlvbik7XG4gICAgdGhpcy5zeW5jSGFuZGxlKCk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbigwLjEsIE1hdGgubWF4KDAsIGR0KSk7XG5cbiAgICBpZiAodGhpcy5zaW1SdW4uYWN0aXZlKSB7XG4gICAgICB0aGlzLnNpbVJ1bi5lbGFwc2VkICs9IGNsYW1wZWREdDtcbiAgICAgIHRoaXMuc2ltUnVuLnByb2dyZXNzID0gTWF0aC5taW4oMSwgdGhpcy5zaW1SdW4uZWxhcHNlZCAvIHRoaXMuc2ltUnVuLmR1cmF0aW9uKTtcbiAgICAgIHRoaXMuc2ltUnVuLmN1cnJlbnRNb250aCA9IE1hdGgubWluKDYsIE1hdGguZmxvb3IodGhpcy5zaW1SdW4ucHJvZ3Jlc3MgKiA2KSArIDEpO1xuICAgICAgLy8gU21vb3RoIHJhbXAgdXAgdG8gcGVhayBjaGFtYmVyIHRlbXBlcmF0dXJlXG4gICAgICBjb25zdCByYW1wID0gTWF0aC5taW4oMSwgdGhpcy5zaW1SdW4ucHJvZ3Jlc3MgKiAxLjM1KTtcbiAgICAgIHRoaXMuc2ltUnVuLmN1cnJlbnRUZW1wID0gMjQgKyAodGhpcy5ldmFsdWF0aW9uLnBlYWtUZW1wIC0gMjQpICogcmFtcDtcblxuICAgICAgdGhpcy5odW1UaW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5odW1UaW1lciA8PSAwICYmIHRoaXMuc2ltUnVuLnByb2dyZXNzIDwgMC44OCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NoYW1iZXJfaHVtJywgeyB2b2x1bWU6IDAuMzUsIHJhdGU6IDAuOTYgKyB0aGlzLnNpbVJ1bi5wcm9ncmVzcyAqIDAuMTQgfSk7XG4gICAgICAgIHRoaXMuaHVtVGltZXIgPSAwLjYyO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnVpLnJlbmRlclRlbGVtZXRyeVN0cmlwKHRoaXMuc2ltUnVuLCB0aGlzLmV2YWx1YXRpb24pO1xuXG4gICAgICBpZiAodGhpcy5zaW1SdW4uZWxhcHNlZCA+PSB0aGlzLnNpbVJ1bi5kdXJhdGlvbikge1xuICAgICAgICB0aGlzLmNvbXBsZXRlVGhlcm1hbFRlc3QoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmNhbnZhcy51cGRhdGUoY2xhbXBlZER0LCB0aGlzLmV2YWx1YXRpb24sIHRoaXMuc2ltUnVuLCB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5jYW52YXMucmVuZGVyKFxuICAgICAgdGhpcy5sb2Fkb3V0LFxuICAgICAgdGhpcy5zZWxlY3RlZFNsb3QsXG4gICAgICB0aGlzLmV2YWx1YXRpb24sXG4gICAgICB0aGlzLnNpbVJ1bixcbiAgICAgIHRoaXMuc2NyZWVuID09PSAndGl0bGUnXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcCh0czogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSAodHMgLSB0aGlzLmxhc3RUcykgLyAxMDAwO1xuICAgIHRoaXMubGFzdFRzID0gdHM7XG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgfVxuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgobmV4dFRzKSA9PiB0aGlzLmxvb3AobmV4dFRzKSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNIYW5kbGUoKTogdm9pZCB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlID0ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbiA9PT0gJ3Rlc3RpbmcnID8gJ3BsYXlpbmcnIDogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5ldmFsdWF0aW9uLm1hdHJpeFNjb3JlLFxuICAgICAgbGl2ZXM6IFNQUklOVFMubGVuZ3RoIC0gdGhpcy5zcHJpbnRJbmRleCxcbiAgICAgIHNwcmludEluZGV4OiB0aGlzLnNwcmludEluZGV4LFxuICAgICAgc3ByaW50TnVtYmVyOiB0aGlzLnNwcmludEluZGV4ICsgMSxcbiAgICAgIGl0ZXJhdGlvbnM6IHRoaXMudG90YWxJdGVyYXRpb25zLFxuICAgICAgdGVzdGluZzogdGhpcy5zaW1SdW4uYWN0aXZlLFxuICAgICAgYWxsUGFzc2VkOiB0aGlzLmV2YWx1YXRpb24uYWxsUGFzc2VkLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIGxvYWRvdXQ6IHsgLi4udGhpcy5sb2Fkb3V0IH0sXG4gICAgICAgIHNlbGVjdGVkU2xvdDogdGhpcy5zZWxlY3RlZFNsb3QsXG4gICAgICAgIHRvdGFsQ29zdDogdGhpcy5ldmFsdWF0aW9uLnRvdGFsQ29zdCxcbiAgICAgICAgdG90YWxXZWlnaHQ6IHRoaXMuZXZhbHVhdGlvbi50b3RhbFdlaWdodCxcbiAgICAgICAgdG90YWxPdXRwdXQ6IHRoaXMuZXZhbHVhdGlvbi50b3RhbE91dHB1dCxcbiAgICAgICAgc2FmZXR5RmFjdG9yOiB0aGlzLmV2YWx1YXRpb24uc2FmZXR5RmFjdG9yLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgICAgc2NvcmU6IDAsXG4gICAgICAgIGxpdmVzOiAzLFxuICAgICAgICBzcHJpbnRJbmRleDogMCxcbiAgICAgICAgc3ByaW50TnVtYmVyOiAxLFxuICAgICAgICBpdGVyYXRpb25zOiAwLFxuICAgICAgICB0ZXN0aW5nOiBmYWxzZSxcbiAgICAgICAgYWxsUGFzc2VkOiBmYWxzZSxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgbG9hZG91dDogeyAuLi50aGlzLmxvYWRvdXQgfSxcbiAgICAgICAgICBzZWxlY3RlZFNsb3Q6IHRoaXMuc2VsZWN0ZWRTbG90LFxuICAgICAgICAgIHRvdGFsQ29zdDogMCxcbiAgICAgICAgICB0b3RhbFdlaWdodDogMCxcbiAgICAgICAgICB0b3RhbE91dHB1dDogMCxcbiAgICAgICAgICBzYWZldHlGYWN0b3I6IDAsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjA1KSk7XG4gICAgICAgIGNvbnN0IHN0ZXBEdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihzdGVwRHQpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc3luY0hhbmRsZSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5sYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgIH0sXG4gICAgICBzZWxlY3RQYXJ0OiAoc3Vic3lzdGVtOiBTdWJzeXN0ZW1JZCwgcGFydElkOiBzdHJpbmcpID0+IHtcbiAgICAgICAgaWYgKFNVQlNZU1RFTVMuc29tZSgocykgPT4gcy5pZCA9PT0gc3Vic3lzdGVtKSkge1xuICAgICAgICAgIHRoaXMuaGFuZGxlU2VsZWN0UGFydChzdWJzeXN0ZW0sIHBhcnRJZCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBydW5UZXN0OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc3RhcnRUaGVybWFsVGVzdCgpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbmNvbnN0IGFwcCA9IG5ldyBTb2xhclB1cmlmaWVyR2FtZSgpO1xuYXBwLmluaXQoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNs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
