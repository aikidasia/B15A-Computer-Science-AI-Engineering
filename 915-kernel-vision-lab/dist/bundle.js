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
  var LabAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "kvl_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/bgm_lab.mp3",
        slide: "assets/audio/sfx_slide.wav",
        match: "assets/audio/sfx_match.wav",
        pool: "assets/audio/sfx_pool.wav",
        storm: "assets/audio/sfx_storm.wav",
        sweep: "assets/audio/sfx_sweep.wav",
        unlock: "assets/audio/sfx_unlock.wav",
        click: "assets/audio/sfx_click.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, fadeMs: 600 });
      }
    }
    play(key, rate = 1) {
      this.manager.playSfx(key, { rate, jitter: key === "slide" ? 0.04 : 0.02 });
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/data/missions.ts
  var KERNELS = {
    corner: {
      id: "corner",
      name: "Corner & Peak",
      shortName: "Corner",
      subtitle: "Tips & Eyes",
      weights: [
        [0, -1, 0],
        [-1, 4, -1],
        [0, -1, 0]
      ],
      threshold: 1.5,
      description: "Subtracts neighbors from the center pixel to spotlight sharp tips, corners, and bright eyes!"
    },
    horizontal: {
      id: "horizontal",
      name: "Horizontal Edge",
      shortName: "Horiz",
      subtitle: "Top & Bottom",
      weights: [
        [-1, -1, -1],
        [0, 0, 0],
        [1, 1, 1]
      ],
      threshold: 1.4,
      description: "Compares the top row against the bottom row to light up flat horizontal lines!"
    },
    vertical: {
      id: "vertical",
      name: "Vertical Edge",
      shortName: "Vert",
      subtitle: "Left & Right",
      weights: [
        [-1, 0, 1],
        [-1, 0, 1],
        [-1, 0, 1]
      ],
      threshold: 1.4,
      description: "Compares the left column against the right column to light up tall vertical walls!"
    }
  };
  var KERNEL_ORDER = ["corner", "horizontal", "vertical"];
  var MISSIONS = [
    {
      id: "cat",
      index: 0,
      title: "Cat Face",
      targetKernel: "corner",
      unlockedPart: "Cat Ears & Eyes Detector",
      realWorldContext: "Wildlife conservation cameras use CNN ear & face detectors to count endangered wildcats automatically without disturbing them.",
      hasStorm: false,
      stormTriggerCount: 0,
      // 8x8 Pixel-Art Cat Face (clear pointed ears, glowing eyes, cheeks, nose)
      grid: [
        [0, 1, 0, 0, 0, 0, 1, 0],
        [0, 1, 0.8, 0, 0, 0.8, 1, 0],
        [0, 0.8, 0.7, 0.7, 0.7, 0.7, 0.8, 0],
        [0, 0.7, 1, 0.3, 0.3, 1, 0.7, 0],
        [0, 0.7, 0.4, 0.5, 0.5, 0.4, 0.7, 0],
        [0.4, 0.7, 0.5, 1, 1, 0.5, 0.7, 0.4],
        [0, 0.3, 0.7, 0.7, 0.7, 0.7, 0.3, 0],
        [0, 0, 0, 0, 0, 0, 0, 0]
      ]
    },
    {
      id: "sign",
      index: 1,
      title: "Traffic Stop Sign",
      targetKernel: "horizontal",
      unlockedPart: "Octagon Road Sign Detector",
      realWorldContext: "Self-driving cars and driver-assist systems use edge kernels to spot stop signs in rain, fog, or at an angle.",
      hasStorm: true,
      stormTriggerCount: 14,
      // 8x8 Octagonal Stop Sign with crisp top/bottom borders & center bar
      grid: [
        [0, 0, 1, 1, 1, 1, 0, 0],
        [0, 1, 0.8, 0.8, 0.8, 0.8, 1, 0],
        [1, 0.8, 0.2, 0.2, 0.2, 0.2, 0.8, 1],
        [1, 0.8, 1, 1, 1, 1, 0.8, 1],
        [1, 0.8, 1, 1, 1, 1, 0.8, 1],
        [1, 0.8, 0.2, 0.2, 0.2, 0.2, 0.8, 1],
        [0, 1, 0.8, 0.8, 0.8, 0.8, 1, 0],
        [0, 0, 1, 1, 1, 1, 0, 0]
      ]
    },
    {
      id: "house",
      index: 2,
      title: "Cozy House",
      targetKernel: "vertical",
      unlockedPart: "Roof & Wall Structure Detector",
      realWorldContext: "Satellite mapping AI uses vertical wall and roof detectors to map neighborhoods and help emergency responders.",
      hasStorm: true,
      stormTriggerCount: 12,
      // 8x8 House with pitched roof, vertical walls, door & window
      grid: [
        [0, 0, 0, 1, 1, 0, 0, 0],
        [0, 0, 1, 0.8, 0.8, 1, 0, 0],
        [0, 1, 0.8, 0.8, 0.8, 0.8, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1],
        [0, 1, 0.2, 0.2, 0.9, 0.2, 1, 0],
        [0, 1, 0.2, 0.9, 0.9, 0.2, 1, 0],
        [0, 1, 0.2, 0.9, 0.2, 0.2, 1, 0],
        [0, 1, 1, 1, 1, 1, 1, 0]
      ]
    }
  ];
  var WIZARDS = {
    welcome: {
      id: "welcome",
      kicker: "STEP 1 \u2022 CONVOLUTION",
      title: "Meet the 3\xD73 Kernel Filter!",
      paragraphs: [
        "Computers do not see pictures the way human eyes do\u2014they see a grid of brightness numbers from 0 (dark) to 1 (bright).",
        "A <strong>Kernel</strong> is a tiny 3\xD73 math magnifying glass. Drag or tap across the <strong>Input Grid</strong> (or press <strong>AUTO-SCAN</strong>) to slide your filter and light up the <strong>Feature Map</strong>!"
      ],
      realWorld: "Every modern photo app, medical scanner, and robotics camera starts by sliding tiny 3\xD73 filters just like this.",
      buttonLabel: "START SCANNING"
    },
    feature_map: {
      id: "feature_map",
      kicker: "CONCEPT \u2022 FEATURE MAP",
      title: "Neon Cyan Match Detected!",
      paragraphs: [
        "When your 3\xD73 window flashes <strong>bright cyan</strong>, the pixels matched your filter pattern strongly!",
        "Each bright cell in the <strong>6\xD76 Feature Map</strong> records where that edge or corner lives. Tip: try equipping your <strong>Filter Glasses</strong> in the top bar to spot edge hotspots!"
      ],
      buttonLabel: "KEEP SCANNING"
    },
    glasses: {
      id: "glasses",
      kicker: "STARTER GEAR \u2022 FILTER GLASSES",
      title: "Edge-Gradient Vision Active!",
      paragraphs: [
        "Your <strong>Filter Glasses</strong> highlight where pixel brightness jumps sharply between neighbors\u2014those glowing cyan edges are where kernels fire strongest!"
      ],
      buttonLabel: "AWESOME!"
    },
    pooling: {
      id: "pooling",
      kicker: "STEP 2 \u2022 MAX-POOLING",
      title: "Shrink the Map, Keep the Clues!",
      paragraphs: [
        "Great scan! Now comes <strong>2\xD72 Max-Pooling</strong>. Tap each 2\xD72 block on the Feature Map (or tap <strong>AUTO-POOL</strong>) to copy only the <strong>strongest</strong> signal into the 3\xD73 Pooled Map.",
        "This shrinks data by 75% while keeping the important shapes\u2014and makes the AI much less sensitive to small shifts!"
      ],
      realWorld: "Max-Pooling lets phones run AI fast on battery power while recognizing objects even if your hand shakes slightly.",
      buttonLabel: "START MAX-POOLING"
    },
    storm: {
      id: "storm",
      kicker: "ALERT \u2022 PIXEL STORM",
      title: "Data Noise Hit the Sensor!",
      paragraphs: [
        "Real cameras deal with rain, dust, and static! A <strong>Pixel Storm</strong> just scrambled part of the input grid.",
        "Perform a <strong>Clean Sweep</strong> by tapping or clicking the Input Grid <strong>3 times</strong> (or pressing Space 3 times) to reset the corrupted pixels!"
      ],
      realWorld: "Computer-vision engineers clean noisy camera frames with denoising filters before feeding them to neural networks.",
      buttonLabel: "CLEAN THE GRID!"
    },
    generalize: {
      id: "generalize",
      kicker: "STEP 3 \u2022 GENERALIZATION TEST",
      title: "Object Part Unlocked! Test Shift & Rotate",
      paragraphs: [
        "You extracted a real <strong>CNN Feature Hierarchy</strong>! Now test what happens when the image moves or rotates.",
        "Watch how a <strong>Brittle Pixel Template</strong> breaks immediately when pixels shift, while your <strong>CNN Feature Hierarchy</strong> still recognizes the object!"
      ],
      realWorld: "Because CNNs look for edges and parts rather than memorizing exact pixel coordinates, they generalize to real-world scenes.",
      buttonLabel: "TEST MY CNN!"
    }
  };
  function computeDotProduct(grid, kernel, outRow, outCol) {
    let sum = 0;
    let posContrib = 0;
    let negContrib = 0;
    for (let kr = 0; kr < 3; kr++) {
      for (let kc = 0; kc < 3; kc++) {
        const px = grid[outRow + kr][outCol + kc];
        const w = kernel.weights[kr][kc];
        const prod = px * w;
        sum += prod;
        if (prod > 0) posContrib += prod;
        if (prod < 0) negContrib += prod;
      }
    }
    const absVal = Math.abs(sum);
    const maxPossible = kernel.id === "corner" ? 4 : 3;
    const normalized = Math.min(1, absVal / maxPossible);
    const isMatch = absVal >= kernel.threshold;
    const formulaText = `Pos (+${posContrib.toFixed(1)}) + Neg (${negContrib.toFixed(1)}) = ${sum >= 0 ? "+" : ""}${sum.toFixed(1)}`;
    return { sum, normalized, isMatch, formulaText };
  }
  function computeEdgeGradientMap(grid) {
    const h = grid.length;
    const w = grid[0].length;
    const out = Array.from({ length: h }, () => Array(w).fill(0));
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const left = c > 0 ? grid[r][c - 1] : grid[r][c];
        const right = c < w - 1 ? grid[r][c + 1] : grid[r][c];
        const up = r > 0 ? grid[r - 1][c] : grid[r][c];
        const down = r < h - 1 ? grid[r + 1][c] : grid[r][c];
        const gx = Math.abs(right - left);
        const gy = Math.abs(down - up);
        out[r][c] = Math.min(1, Math.hypot(gx, gy));
      }
    }
    return out;
  }
  function computeFullFeatureMap(grid, kernel) {
    const fm = [];
    for (let r = 0; r < 6; r++) {
      const row = [];
      for (let c = 0; c < 6; c++) {
        row.push(computeDotProduct(grid, kernel, r, c).normalized);
      }
      fm.push(row);
    }
    return fm;
  }
  function computeMaxPoolBlock(featureMap, pr, pc) {
    let maxVal = -1;
    let bestR = pr * 2;
    let bestC = pc * 2;
    for (let dr = 0; dr < 2; dr++) {
      for (let dc = 0; dc < 2; dc++) {
        const r = pr * 2 + dr;
        const c = pc * 2 + dc;
        const v = featureMap[r][c] ?? 0;
        if (v > maxVal) {
          maxVal = v;
          bestR = r;
          bestC = c;
        }
      }
    }
    return { maxVal: Math.max(0, maxVal), bestR, bestC };
  }
  function transformGrid(grid, mode) {
    const n = grid.length;
    const out = Array.from({ length: n }, () => Array(n).fill(0));
    if (mode === "original") {
      return grid.map((row) => [...row]);
    }
    if (mode === "shiftRight") {
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          out[r][c] = c >= 1 ? grid[r][c - 1] : 0;
        }
      }
      return out;
    }
    if (mode === "shiftDown") {
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          out[r][c] = r >= 1 ? grid[r - 1][c] : 0;
        }
      }
      return out;
    }
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        out[c][n - 1 - r] = grid[r][c];
      }
    }
    return out;
  }
  function evaluateTemplateVsCNN(originalGrid, transformedGrid, mode) {
    if (mode === "original") {
      return { templateScore: 100, cnnScore: 98 };
    }
    let diffSum = 0;
    let energy = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        diffSum += Math.abs(originalGrid[r][c] - transformedGrid[r][c]);
        energy += Math.max(originalGrid[r][c], transformedGrid[r][c]);
      }
    }
    const rawTemplate = Math.max(0.12, 1 - diffSum / Math.max(1, energy));
    const templateScore = Math.round(Math.min(48, rawTemplate * 65));
    const extractSummary = (g) => {
      const vec = [];
      for (const kId of KERNEL_ORDER) {
        const fm = computeFullFeatureMap(g, KERNELS[kId]);
        const pooled = [];
        for (let pr = 0; pr < 3; pr++) {
          for (let pc = 0; pc < 3; pc++) {
            pooled.push(computeMaxPoolBlock(fm, pr, pc).maxVal);
          }
        }
        pooled.sort((a, b) => b - a);
        vec.push(...pooled.slice(0, 5));
      }
      return vec;
    };
    const v1 = extractSummary(originalGrid);
    const v2 = extractSummary(transformedGrid);
    let dot = 0;
    let m1 = 0;
    let m2 = 0;
    for (let i = 0; i < v1.length; i++) {
      dot += v1[i] * v2[i];
      m1 += v1[i] * v1[i];
      m2 += v2[i] * v2[i];
    }
    const cosine = dot / Math.max(1e-6, Math.sqrt(m1) * Math.sqrt(m2));
    const cnnScore = Math.round(Math.min(97, Math.max(84, cosine * 96)));
    return { templateScore, cnnScore };
  }

  // src/renderer.ts
  var LabRenderer = class {
    canvas;
    ctx;
    bgImg;
    bgReady = false;
    width = 1280;
    height = 720;
    dpr = 1;
    layout;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize 2D canvas context");
      this.ctx = ctx;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgReady = true;
      };
      this.bgImg.src = "assets/backgrounds/lab_bg.png";
      this.layout = this.computeLayout(1280, 720, "convolve");
      this.resize();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth || 1280;
      this.height = window.innerHeight || 720;
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
    }
    computeLayout(w, h, stage) {
      const isPortrait = h > w * 1.05;
      const isShort = h < 460;
      const topSafe = isShort ? 50 : isPortrait ? 116 : stage === "test" ? 68 : 74;
      const bottomSafe = stage === "test" ? isShort ? 185 : isPortrait ? 305 : 295 : isShort ? 64 : isPortrait ? 172 : 128;
      const availW = Math.max(260, w - 32);
      const availH = Math.max(180, h - topSafe - bottomSafe);
      const centerX = w / 2;
      const centerY = topSafe + availH / 2;
      if (!isPortrait) {
        const showPool = stage === "pool" || stage === "test";
        const gap = Math.max(16, Math.min(34, availW * 0.028));
        const kernelBoxW = showPool ? 0 : Math.min(110, Math.max(76, availW * 0.1));
        const totalUnitsW = showPool ? 8 + 6 + 3.6 : 8 + 6;
        const usableW = availW - gap * (showPool ? 2.6 : 2.2) - kernelBoxW;
        const cellByW = usableW / totalUnitsW;
        const cellByH = (availH - 42) / 8;
        const inputCell = Math.max(18, Math.min(52, Math.floor(Math.min(cellByW, cellByH))));
        const inputSize = inputCell * 8;
        const featureCell = Math.max(16, Math.min(48, Math.floor(inputSize * 0.94 / 6)));
        const featureSize = featureCell * 6;
        const pooledCell = showPool ? Math.max(22, Math.min(56, Math.floor(featureSize * 0.85 / 3))) : 0;
        const pooledSize = pooledCell * 3;
        const totalW = showPool ? inputSize + gap + featureSize + gap + pooledSize : inputSize + gap + kernelBoxW + gap + featureSize;
        const startX = centerX - totalW / 2;
        const inputRect = {
          x: Math.round(startX),
          y: Math.round(centerY - inputSize / 2 + 8),
          w: inputSize,
          h: inputSize
        };
        if (!showPool) {
          const kernelRect = {
            x: Math.round(inputRect.x + inputSize + gap),
            y: Math.round(centerY - kernelBoxW / 2 + 8),
            w: Math.round(kernelBoxW),
            h: Math.round(kernelBoxW)
          };
          const featureRect = {
            x: Math.round(kernelRect.x + kernelBoxW + gap),
            y: Math.round(centerY - featureSize / 2 + 8),
            w: featureSize,
            h: featureSize
          };
          return {
            isPortrait: false,
            inputRect,
            inputCell,
            kernelRect,
            featureRect,
            featureCell,
            pooledRect: null,
            pooledCell: 0
          };
        } else {
          const featureRect = {
            x: Math.round(inputRect.x + inputSize + gap),
            y: Math.round(centerY - featureSize / 2 + 8),
            w: featureSize,
            h: featureSize
          };
          const pooledRect = {
            x: Math.round(featureRect.x + featureSize + gap),
            y: Math.round(centerY - pooledSize / 2 + 8),
            w: pooledSize,
            h: pooledSize
          };
          const kernelRect = { x: 0, y: 0, w: 0, h: 0 };
          return {
            isPortrait: false,
            inputRect,
            inputCell,
            kernelRect,
            featureRect,
            featureCell,
            pooledRect,
            pooledCell
          };
        }
      } else {
        const showPool = stage === "pool" || stage === "test";
        const vGap = 36;
        const hGap = 16;
        const topH = availH * 0.52;
        const botH = availH * 0.44;
        const inputCell = Math.max(
          18,
          Math.min(40, Math.floor(Math.min((availW - 12) / 8, (topH - 28) / 8)))
        );
        const inputSize = inputCell * 8;
        const inputRect = {
          x: Math.round(centerX - inputSize / 2),
          y: Math.round(topSafe + 22),
          w: inputSize,
          h: inputSize
        };
        const botY = inputRect.y + inputSize + vGap;
        if (!showPool) {
          const kernelBoxW = 74;
          const featureCell = Math.max(
            16,
            Math.min(34, Math.floor(Math.min((availW - kernelBoxW - hGap) / 6, (botH - 24) / 6)))
          );
          const featureSize = featureCell * 6;
          const rowW = kernelBoxW + hGap + featureSize;
          const startX = centerX - rowW / 2;
          const kernelRect = {
            x: Math.round(startX),
            y: Math.round(botY + (featureSize - kernelBoxW) / 2),
            w: kernelBoxW,
            h: kernelBoxW
          };
          const featureRect = {
            x: Math.round(kernelRect.x + kernelBoxW + hGap),
            y: Math.round(botY),
            w: featureSize,
            h: featureSize
          };
          return {
            isPortrait: true,
            inputRect,
            inputCell,
            kernelRect,
            featureRect,
            featureCell,
            pooledRect: null,
            pooledCell: 0
          };
        } else {
          const featureCell = Math.max(
            14,
            Math.min(28, Math.floor(Math.min((availW - hGap) / 9.8, (botH - 24) / 6)))
          );
          const featureSize = featureCell * 6;
          const pooledCell = Math.max(18, Math.min(34, Math.floor(featureSize * 0.9 / 3)));
          const pooledSize = pooledCell * 3;
          const rowW = featureSize + hGap + pooledSize;
          const startX = centerX - rowW / 2;
          const featureRect = {
            x: Math.round(startX),
            y: Math.round(botY),
            w: featureSize,
            h: featureSize
          };
          const pooledRect = {
            x: Math.round(featureRect.x + featureSize + hGap),
            y: Math.round(botY + (featureSize - pooledSize) / 2),
            w: pooledSize,
            h: pooledSize
          };
          return {
            isPortrait: true,
            inputRect,
            inputCell,
            kernelRect: { x: 0, y: 0, w: 0, h: 0 },
            featureRect,
            featureCell,
            pooledRect,
            pooledCell
          };
        }
      }
    }
    hitTestInputGrid(clientX, clientY) {
      const r = this.layout.inputRect;
      if (clientX < r.x || clientX > r.x + r.w || clientY < r.y || clientY > r.y + r.h) {
        return null;
      }
      const c = Math.floor((clientX - r.x) / this.layout.inputCell);
      const row = Math.floor((clientY - r.y) / this.layout.inputCell);
      return {
        row: Math.max(0, Math.min(7, row)),
        col: Math.max(0, Math.min(7, c))
      };
    }
    hitTestFeatureMap(clientX, clientY) {
      const r = this.layout.featureRect;
      if (clientX < r.x || clientX > r.x + r.w || clientY < r.y || clientY > r.y + r.h) {
        return null;
      }
      const c = Math.floor((clientX - r.x) / this.layout.featureCell);
      const row = Math.floor((clientY - r.y) / this.layout.featureCell);
      return {
        pr: Math.max(0, Math.min(2, Math.floor(row / 2))),
        pc: Math.max(0, Math.min(2, Math.floor(c / 2)))
      };
    }
    getInputCellCenter(row, col) {
      const { inputRect, inputCell } = this.layout;
      return {
        x: inputRect.x + (col + 0.5) * inputCell,
        y: inputRect.y + (row + 0.5) * inputCell
      };
    }
    getFeatureCellCenter(row, col) {
      const { featureRect, featureCell } = this.layout;
      return {
        x: featureRect.x + (col + 0.5) * featureCell,
        y: featureRect.y + (row + 0.5) * featureCell
      };
    }
    getPooledCellCenter(pr, pc) {
      if (!this.layout.pooledRect) return null;
      const { pooledRect, pooledCell } = this.layout;
      return {
        x: pooledRect.x + (pc + 0.5) * pooledCell,
        y: pooledRect.y + (pr + 0.5) * pooledCell
      };
    }
    render(state) {
      this.layout = this.computeLayout(this.width, this.height, state.stage);
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawBackdrop(ctx, state.time);
      this.drawPanelFrame(ctx, this.layout.inputRect, `INPUT IMAGE (8\xD78) \u2022 ${state.missionTitle.toUpperCase()}`, "#22d3ee");
      this.drawInputGrid(ctx, state);
      if (this.layout.kernelRect.w > 0) {
        this.drawKernelPanel(ctx, state);
        this.drawConvolutionBeams(ctx, state);
      }
      const fmLabel = state.stage === "pool" ? "FEATURE MAP (6\xD76) \u2022 TAP 2\xD72 BLOCKS" : `FEATURE MAP (6\xD76) \u2022 ${state.kernel.shortName.toUpperCase()}`;
      this.drawPanelFrame(ctx, this.layout.featureRect, fmLabel, state.stage === "pool" ? "#f59e0b" : "#14b8a6");
      this.drawFeatureMap(ctx, state);
      if (this.layout.pooledRect) {
        this.drawPanelFrame(ctx, this.layout.pooledRect, "MAX-POOLED (3\xD73)", "#22d3ee");
        this.drawPooledMap(ctx, state);
        this.drawPoolingBeams(ctx, state);
      }
      this.drawWaves(ctx, state.waves);
      this.drawParticles(ctx, state.particles);
      ctx.restore();
    }
    drawBackdrop(ctx, time) {
      ctx.fillStyle = "#07101e";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.bgReady) {
        const scale = Math.max(this.width / this.bgImg.width, this.height / this.bgImg.height);
        const dw = this.bgImg.width * scale;
        const dh = this.bgImg.height * scale;
        ctx.globalAlpha = 0.42;
        ctx.drawImage(this.bgImg, (this.width - dw) / 2, (this.height - dh) / 2, dw, dh);
        ctx.globalAlpha = 1;
      }
      const grad = ctx.createRadialGradient(
        this.width / 2,
        this.height / 2,
        80,
        this.width / 2,
        this.height / 2,
        Math.max(this.width, this.height) * 0.72
      );
      grad.addColorStop(0, "rgba(7, 18, 34, 0.25)");
      grad.addColorStop(1, "rgba(4, 10, 20, 0.78)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      const scanY = time * 38 % (this.height + 120) - 60;
      const scanGrad = ctx.createLinearGradient(0, scanY - 40, 0, scanY + 40);
      scanGrad.addColorStop(0, "rgba(34, 211, 238, 0)");
      scanGrad.addColorStop(0.5, "rgba(34, 211, 238, 0.05)");
      scanGrad.addColorStop(1, "rgba(34, 211, 238, 0)");
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 40, this.width, 80);
    }
    drawPanelFrame(ctx, rect, label, accent) {
      const pad = 8;
      ctx.save();
      ctx.fillStyle = "rgba(8, 18, 34, 0.86)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.24)";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, rect.x - pad, rect.y - pad, rect.w + pad * 2, rect.h + pad * 2, 12);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 12px "SpaceMono", monospace';
      ctx.fillStyle = accent;
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(label, rect.x - 2, rect.y - pad - 5);
      ctx.restore();
    }
    drawInputGrid(ctx, state) {
      const { inputRect, inputCell } = this.layout;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const x = inputRect.x + c * inputCell;
          const y = inputRect.y + r * inputCell;
          const val = state.grid[r][c];
          const corrupted = state.corruptedMask[r][c];
          const lum = Math.round(14 + val * 215);
          const blueTint = Math.round(28 + val * 225);
          ctx.fillStyle = corrupted ? `rgb(${150 + Math.round(Math.sin(state.time * 24 + r * 3 + c) * 70)}, 32, ${95 + Math.round(Math.cos(state.time * 19 + c) * 60)})` : `rgb(${Math.round(lum * 0.72)}, ${Math.round(lum * 0.92)}, ${blueTint})`;
          ctx.fillRect(x + 1, y + 1, inputCell - 2, inputCell - 2);
          if (state.glassesOn && !corrupted) {
            const g = state.gradientMap[r][c];
            if (g > 0.35) {
              ctx.fillStyle = `rgba(34, 211, 238, ${g * 0.34})`;
              ctx.fillRect(x + 1, y + 1, inputCell - 2, inputCell - 2);
              ctx.strokeStyle = `rgba(103, 232, 249, ${g * 0.85})`;
              ctx.lineWidth = 1.5;
              ctx.strokeRect(x + 2, y + 2, inputCell - 4, inputCell - 4);
            }
          }
          if (corrupted) {
            ctx.fillStyle = "rgba(255, 228, 230, 0.75)";
            const jitter = Math.sin(state.time * 32 + r * 5 + c * 7) * 3;
            ctx.fillRect(x + 4, y + inputCell * 0.35 + jitter, inputCell - 8, 3);
            ctx.fillRect(x + 6, y + inputCell * 0.65 - jitter, inputCell - 12, 2);
          } else if (inputCell >= 28) {
            ctx.font = '700 10px "SpaceMono", monospace';
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = val > 0.55 ? "rgba(6, 18, 34, 0.82)" : "rgba(148, 163, 184, 0.62)";
            ctx.fillText(val.toFixed(1).replace("0.", "."), x + inputCell / 2, y + inputCell / 2);
          }
          ctx.strokeStyle = "rgba(30, 58, 95, 0.55)";
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, inputCell - 1, inputCell - 1);
        }
      }
      if (state.stage === "convolve") {
        const wx = inputRect.x + state.cursorCol * inputCell;
        const wy = inputRect.y + state.cursorRow * inputCell;
        const ws = inputCell * 3;
        const flash = state.matchFlash;
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 6);
        ctx.save();
        ctx.shadowColor = state.stormActive ? "#fb7185" : "#22d3ee";
        ctx.shadowBlur = state.stormActive ? 14 : 14 + flash * 28 + pulse * 6;
        ctx.fillStyle = state.stormActive ? "rgba(251, 113, 133, 0.14)" : `rgba(34, 211, 238, ${0.12 + flash * 0.32})`;
        ctx.fillRect(wx, wy, ws, ws);
        ctx.strokeStyle = state.stormActive ? "#fb7185" : flash > 0.2 ? "#a5f3fc" : "#22d3ee";
        ctx.lineWidth = 2.5 + flash * 2.5;
        ctx.strokeRect(wx + 1, wy + 1, ws - 2, ws - 2);
        const b = Math.min(12, inputCell * 0.38);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.shadowBlur = 0;
        const corners = [
          [wx, wy, 1, 1],
          [wx + ws, wy, -1, 1],
          [wx, wy + ws, 1, -1],
          [wx + ws, wy + ws, -1, -1]
        ];
        for (const [cx, cy, dx, dy] of corners) {
          ctx.beginPath();
          ctx.moveTo(cx + dx * b, cy);
          ctx.lineTo(cx, cy);
          ctx.lineTo(cx, cy + dy * b);
          ctx.stroke();
        }
        if (inputCell >= 26 && !state.stormActive) {
          ctx.font = '700 10px "SpaceMono", monospace';
          ctx.textAlign = "right";
          ctx.textBaseline = "top";
          for (let kr = 0; kr < 3; kr++) {
            for (let kc = 0; kc < 3; kc++) {
              const w = state.kernel.weights[kr][kc];
              if (w === 0) continue;
              ctx.fillStyle = w > 0 ? "#67e8f9" : "#fda4af";
              ctx.fillText(
                w > 0 ? `+${w}` : `${w}`,
                wx + (kc + 1) * inputCell - 3,
                wy + kr * inputCell + 2
              );
            }
          }
        }
        ctx.restore();
      }
    }
    drawKernelPanel(ctx, state) {
      const r = this.layout.kernelRect;
      const cell = r.w / 3;
      ctx.save();
      ctx.fillStyle = "rgba(10, 22, 42, 0.92)";
      ctx.strokeStyle = "rgba(34, 211, 238, 0.55)";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 10);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 10px "SpaceMono", monospace';
      ctx.fillStyle = "#67e8f9";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText("3\xD73 KERNEL", r.x + r.w / 2, r.y - 9);
      for (let kr = 0; kr < 3; kr++) {
        for (let kc = 0; kc < 3; kc++) {
          const w = state.kernel.weights[kr][kc];
          const x = r.x + kc * cell;
          const y = r.y + kr * cell;
          ctx.fillStyle = w > 0 ? "rgba(34, 211, 238, 0.25)" : w < 0 ? "rgba(251, 113, 133, 0.22)" : "rgba(30, 41, 59, 0.6)";
          ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
          ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
          ctx.font = `700 ${Math.max(11, Math.floor(cell * 0.42))}px "SpaceMono", monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = w > 0 ? "#67e8f9" : w < 0 ? "#fda4af" : "#94a3b8";
          ctx.fillText(w > 0 ? `+${w}` : `${w}`, x + cell / 2, y + cell / 2);
        }
      }
      ctx.restore();
    }
    drawConvolutionBeams(ctx, state) {
      const { inputRect, inputCell, kernelRect, featureRect, featureCell } = this.layout;
      const wx = inputRect.x + (state.cursorCol + 1.5) * inputCell;
      const wy = inputRect.y + (state.cursorRow + 1.5) * inputCell;
      const kx = kernelRect.x + kernelRect.w / 2;
      const ky = kernelRect.y + kernelRect.h / 2;
      const fx = featureRect.x + (state.cursorCol + 0.5) * featureCell;
      const fy = featureRect.y + (state.cursorRow + 0.5) * featureCell;
      ctx.save();
      ctx.strokeStyle = state.matchFlash > 0.2 ? "rgba(103, 232, 249, 0.85)" : "rgba(34, 211, 238, 0.35)";
      ctx.lineWidth = 1.5 + state.matchFlash * 2;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = -state.time * 36;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(kx, ky);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      ctx.restore();
    }
    drawFeatureMap(ctx, state) {
      const { featureRect, featureCell } = this.layout;
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          const x = featureRect.x + c * featureCell;
          const y = featureRect.y + r * featureCell;
          const val = state.featureMap[r][c];
          if (val === null) {
            ctx.fillStyle = "rgba(15, 28, 48, 0.8)";
            ctx.fillRect(x + 1, y + 1, featureCell - 2, featureCell - 2);
          } else {
            const strong = val >= 0.45;
            const alpha = 0.14 + val * 0.86;
            ctx.fillStyle = strong ? `rgba(34, 211, 238, ${alpha})` : `rgba(20, 184, 166, ${alpha * 0.72})`;
            ctx.fillRect(x + 1, y + 1, featureCell - 2, featureCell - 2);
            if (featureCell >= 24) {
              ctx.font = '700 10px "SpaceMono", monospace';
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillStyle = val > 0.5 ? "#041220" : "#cbd5e1";
              ctx.fillText(Math.round(val * 9).toString(), x + featureCell / 2, y + featureCell / 2);
            }
          }
          ctx.strokeStyle = "rgba(30, 58, 95, 0.65)";
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, featureCell - 1, featureCell - 1);
        }
      }
      if (state.stage === "convolve") {
        const fx = featureRect.x + state.cursorCol * featureCell;
        const fy = featureRect.y + state.cursorRow * featureCell;
        ctx.save();
        ctx.strokeStyle = state.matchFlash > 0.2 ? "#ffffff" : "#67e8f9";
        ctx.lineWidth = 2.5;
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 10 + state.matchFlash * 16;
        ctx.strokeRect(fx + 1, fy + 1, featureCell - 2, featureCell - 2);
        ctx.restore();
      }
      if (state.stage === "pool" || state.stage === "test") {
        for (let pr = 0; pr < 3; pr++) {
          for (let pc = 0; pc < 3; pc++) {
            const bx = featureRect.x + pc * 2 * featureCell;
            const by = featureRect.y + pr * 2 * featureCell;
            const bs = featureCell * 2;
            const isPooled = state.pooledMap[pr][pc] !== null;
            const isActive = state.stage === "pool" && pr === state.poolCursorRow && pc === state.poolCursorCol;
            ctx.save();
            ctx.strokeStyle = isActive ? "#fbbf24" : isPooled ? "rgba(34, 211, 238, 0.65)" : "rgba(245, 158, 11, 0.45)";
            ctx.lineWidth = isActive ? 3 : 1.5;
            if (isActive) {
              ctx.shadowColor = "#f59e0b";
              ctx.shadowBlur = 14;
            }
            ctx.strokeRect(bx + 1.5, by + 1.5, bs - 3, bs - 3);
            const best = state.pooledBestCell[pr][pc];
            if (best) {
              const mx = featureRect.x + best.c * featureCell;
              const my = featureRect.y + best.r * featureCell;
              ctx.strokeStyle = "#ffffff";
              ctx.lineWidth = 2;
              ctx.strokeRect(mx + 2, my + 2, featureCell - 4, featureCell - 4);
            }
            ctx.restore();
          }
        }
      }
    }
    drawPooledMap(ctx, state) {
      const prRect = this.layout.pooledRect;
      if (!prRect) return;
      const cell = this.layout.pooledCell;
      for (let pr = 0; pr < 3; pr++) {
        for (let pc = 0; pc < 3; pc++) {
          const x = prRect.x + pc * cell;
          const y = prRect.y + pr * cell;
          const val = state.pooledMap[pr][pc];
          if (val === null) {
            ctx.fillStyle = "rgba(15, 28, 48, 0.85)";
            ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
          } else {
            ctx.save();
            ctx.fillStyle = `rgba(34, 211, 238, ${0.18 + val * 0.82})`;
            if (val >= 0.45) {
              ctx.shadowColor = "#22d3ee";
              ctx.shadowBlur = 12;
            }
            ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
            ctx.restore();
            ctx.font = '700 13px "SpaceMono", monospace';
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = val > 0.5 ? "#041220" : "#e2e8f0";
            ctx.fillText(Math.round(val * 9).toString(), x + cell / 2, y + cell / 2);
          }
          const isActive = state.stage === "pool" && pr === state.poolCursorRow && pc === state.poolCursorCol;
          ctx.strokeStyle = isActive ? "#fbbf24" : "rgba(34, 211, 238, 0.45)";
          ctx.lineWidth = isActive ? 2.5 : 1;
          ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
        }
      }
    }
    drawPoolingBeams(ctx, state) {
      if (state.stage !== "pool" || !this.layout.pooledRect) return;
      const { featureRect, featureCell, pooledRect, pooledCell } = this.layout;
      const fx = featureRect.x + (state.poolCursorCol * 2 + 1) * featureCell;
      const fy = featureRect.y + (state.poolCursorRow * 2 + 1) * featureCell;
      const px = pooledRect.x + (state.poolCursorCol + 0.5) * pooledCell;
      const py = pooledRect.y + (state.poolCursorRow + 0.5) * pooledCell;
      ctx.save();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.72)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -state.time * 32;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.restore();
    }
    drawWaves(ctx, waves) {
      for (const w of waves) {
        const alpha = Math.max(0, 1 - w.life / w.maxLife);
        ctx.save();
        ctx.strokeStyle = `rgba(34, 211, 238, ${alpha * 0.9})`;
        ctx.lineWidth = 3 * alpha + 1;
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    drawParticles(ctx, particles) {
      for (const p of particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  };

  // src/ui.ts
  var LabUI = class {
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    btnContinue = document.getElementById("btn-continue");
    titleHint = document.getElementById("title-hint");
    hudLayer = document.getElementById("hud-layer");
    hudMissionNum = document.getElementById("hud-mission-num");
    hudMissionName = document.getElementById("hud-mission-name");
    hudScore = document.getElementById("hud-score");
    stepChips = Array.from(document.querySelectorAll(".step-chip"));
    btnGlasses = document.getElementById("btn-glasses");
    glassesStateEl = document.getElementById("glasses-state");
    btnHelp = document.getElementById("btn-help");
    btnMute = document.getElementById("btn-mute");
    stormBanner = document.getElementById("storm-banner");
    stormActionText = document.getElementById("storm-action-text");
    stormCounter = document.getElementById("storm-counter");
    testPanel = document.getElementById("test-panel");
    unlockBadge = document.getElementById("unlock-badge");
    testDesc = document.getElementById("test-desc");
    transformBtns = Array.from(document.querySelectorAll(".btn-transform"));
    templatePct = document.getElementById("template-pct");
    templateBar = document.getElementById("template-bar");
    cnnPct = document.getElementById("cnn-pct");
    cnnBar = document.getElementById("cnn-bar");
    testInsight = document.getElementById("test-insight");
    btnNextMission = document.getElementById("btn-next-mission");
    hudBottom = document.getElementById("hud-bottom");
    mathFormula = document.getElementById("math-formula");
    mathResult = document.getElementById("math-result");
    kernelGroup = document.getElementById("kernel-group");
    kernelBtns = Array.from(document.querySelectorAll(".btn-kernel"));
    progressLabel = document.getElementById("progress-label");
    progressVal = document.getElementById("progress-val");
    btnAutoScan = document.getElementById("btn-autoscan");
    btnStageNext = document.getElementById("btn-stage-next");
    wizardModal = document.getElementById("wizard-modal");
    wizardKicker = document.getElementById("wizard-kicker");
    wizardTitle = document.getElementById("wizard-title");
    wizardBody = document.getElementById("wizard-body");
    wizardRealWorld = document.getElementById("wizard-realworld");
    wizardRwText = document.getElementById("wizard-rw-text");
    btnWizardOk = document.getElementById("btn-wizard-ok");
    victoryOverlay = document.getElementById("victory-overlay");
    victoryParts = document.getElementById("victory-parts");
    victoryScore = document.getElementById("victory-score");
    victoryBest = document.getElementById("victory-best");
    victoryStorms = document.getElementById("victory-storms");
    btnReplay = document.getElementById("btn-replay");
    isTouch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    constructor(handlers) {
      if (this.isTouch) {
        this.titleHint.textContent = "Drag or tap pixels to slide the 3\xD73 filter \u2022 Tap 3\xD7 to clear Pixel Storms";
        this.stormActionText.textContent = "tap the grid 3 times for Clean Sweep";
      } else {
        this.stormActionText.textContent = "click the grid (or press Space) 3 times for Clean Sweep";
      }
      this.btnStart.addEventListener("click", () => handlers.onStart());
      this.btnContinue.addEventListener("click", () => handlers.onContinue());
      this.btnGlasses.addEventListener("click", () => handlers.onToggleGlasses());
      this.btnAutoScan.addEventListener("click", () => handlers.onToggleAutoScan());
      this.btnStageNext.addEventListener("click", () => handlers.onStageNext());
      this.btnNextMission.addEventListener("click", () => handlers.onNextMission());
      this.btnWizardOk.addEventListener("click", () => handlers.onDismissWizard());
      this.btnHelp.addEventListener("click", () => handlers.onOpenGuide());
      this.btnMute.addEventListener("click", () => handlers.onToggleMute());
      this.btnReplay.addEventListener("click", () => handlers.onReplay());
      for (const btn of this.kernelBtns) {
        btn.addEventListener("click", () => {
          const id = btn.dataset.kernel;
          handlers.onSelectKernel(id);
        });
      }
      for (const btn of this.transformBtns) {
        btn.addEventListener("click", () => {
          const mode = btn.dataset.transform;
          handlers.onSelectTransform(mode);
        });
      }
    }
    setContinueVisible(visible, missionIndex) {
      this.btnContinue.classList.toggle("hidden", !visible);
      if (visible) {
        const m = MISSIONS[Math.min(missionIndex, MISSIONS.length - 1)];
        this.btnContinue.textContent = `CONTINUE LAB ${m.index + 1}`;
      }
    }
    setMuted(muted) {
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    showWizard(content) {
      this.wizardKicker.textContent = content.kicker;
      this.wizardTitle.textContent = content.title;
      this.wizardBody.innerHTML = content.paragraphs.map((p) => `<p>${p}</p>`).join("");
      if (content.realWorld) {
        this.wizardRealWorld.classList.remove("hidden");
        this.wizardRwText.textContent = content.realWorld;
      } else {
        this.wizardRealWorld.classList.add("hidden");
      }
      this.btnWizardOk.textContent = content.buttonLabel;
      this.wizardModal.classList.remove("hidden");
    }
    hideWizard() {
      this.wizardModal.classList.add("hidden");
    }
    updateMathReadout(dot, state) {
      if (state.stage === "pool") {
        this.mathFormula.textContent = "2\xD72 Max-Pooling: Picks the highest activation in each 2\xD72 square";
        this.mathResult.textContent = `${state.pooledCount}/${state.totalPoolCells} POOLED`;
        return;
      }
      if (!dot) {
        this.mathFormula.textContent = "Slide the 3\xD73 window across the Input Grid to scan edges";
        this.mathResult.textContent = "\u2014";
        return;
      }
      const k = KERNELS[state.activeKernel];
      this.mathFormula.textContent = `${k.shortName} (${state.cursorRow},${state.cursorCol}): ${dot.formulaText}`;
      this.mathResult.textContent = dot.isMatch ? "CYAN MATCH!" : `Strength ${Math.round(dot.normalized * 100)}%`;
    }
    sync(state, unlockedParts, stormsCleared) {
      const mission = MISSIONS[state.missionIndex];
      this.titleOverlay.classList.toggle("hidden", state.screen !== "title");
      this.hudLayer.classList.toggle("hidden", state.screen !== "playing");
      this.victoryOverlay.classList.toggle("hidden", state.screen !== "gameover");
      if (state.screen === "gameover") {
        this.victoryScore.textContent = String(state.score);
        this.victoryBest.textContent = String(state.highScore);
        this.victoryStorms.textContent = String(stormsCleared);
        this.victoryParts.innerHTML = unlockedParts.map((p) => `<span class="part-badge">\u2713 ${p}</span>`).join("");
        return;
      }
      if (state.screen !== "playing") return;
      this.hudMissionNum.textContent = `LAB ${mission.index + 1}/${MISSIONS.length}`;
      this.hudMissionName.textContent = mission.title;
      this.hudScore.textContent = String(state.score);
      const stageIdx = state.stage === "convolve" ? 0 : state.stage === "pool" ? 1 : 2;
      this.stepChips.forEach((chip, idx) => {
        chip.classList.toggle("active", idx === stageIdx);
        chip.classList.toggle("done", idx < stageIdx);
      });
      this.btnGlasses.classList.toggle("equipped", state.glassesOn);
      this.glassesStateEl.textContent = state.glassesOn ? "ON" : "OFF";
      this.stormBanner.classList.toggle("hidden", !state.stormActive);
      if (state.stormActive) {
        this.stormCounter.textContent = `${state.cleanSweepTaps} / 3`;
      }
      const inTest = state.stage === "test";
      this.hudBottom.classList.toggle("hidden", inTest);
      this.testPanel.classList.toggle("hidden", !inTest);
      if (!inTest) {
        this.kernelGroup.classList.toggle("hidden", state.stage !== "convolve");
        for (const btn of this.kernelBtns) {
          const id = btn.dataset.kernel;
          btn.classList.toggle("active", id === state.activeKernel);
          btn.classList.toggle("recommended", id === mission.targetKernel);
        }
        if (state.stage === "convolve") {
          this.progressLabel.textContent = "Scanned";
          this.progressVal.textContent = `${state.scannedCount} / ${state.totalCells}`;
          this.btnAutoScan.textContent = state.autoScanning ? "PAUSE SCAN" : "AUTO-SCAN";
          this.btnAutoScan.classList.toggle("active", state.autoScanning);
          const ready = state.scannedCount >= state.totalCells && !state.stormActive;
          this.btnStageNext.classList.toggle("hidden", !ready);
          this.btnStageNext.textContent = "GO TO MAX-POOL \u203A";
        } else {
          this.progressLabel.textContent = "Pooled";
          this.progressVal.textContent = `${state.pooledCount} / ${state.totalPoolCells}`;
          this.btnAutoScan.textContent = state.autoScanning ? "PAUSE POOL" : "AUTO-POOL";
          this.btnAutoScan.classList.toggle("active", state.autoScanning);
          const ready = state.pooledCount >= state.totalPoolCells;
          this.btnStageNext.classList.toggle("hidden", !ready);
          this.btnStageNext.textContent = "TEST SHIFT & ROTATE \u203A";
        }
      } else {
        this.unlockBadge.textContent = `UNLOCKED: ${mission.unlockedPart.toUpperCase()}`;
        this.testDesc.textContent = mission.realWorldContext;
        for (const btn of this.transformBtns) {
          btn.classList.toggle("active", btn.dataset.transform === state.transformMode);
        }
        const broken = state.templateScore < 60;
        this.templatePct.textContent = broken ? `${state.templateScore}% BROKEN!` : `${state.templateScore}% MATCH`;
        this.templatePct.className = broken ? "pct-fail" : "pct-good";
        this.templateBar.style.width = `${state.templateScore}%`;
        this.templateBar.classList.toggle("broken", broken);
        this.cnnPct.textContent = `${state.cnnScore}% MATCH!`;
        this.cnnBar.style.width = `${state.cnnScore}%`;
        if (state.transformMode === "original") {
          this.testInsight.textContent = 'Tap "Shift \u2192", "Shift \u2193", or "Rotate 90\xB0" to see how CNNs beat pixel templates!';
        } else {
          this.testInsight.textContent = "Pixel template broke when pixels moved\u2014but your CNN pooled features still recognize the object!";
        }
        this.btnNextMission.textContent = state.missionIndex < MISSIONS.length - 1 ? "NEXT MISSION \u203A" : "FINISH LAB \u203A";
      }
    }
  };

  // src/game.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    missionIndex: 0,
    unlockedParts: [],
    seenWizards: [],
    stormsCleared: 0
  };
  var KernelVisionGame = class {
    canvas;
    renderer;
    ui;
    audio;
    screen = "title";
    paused = false;
    rafId = 0;
    lastTimestamp = 0;
    time = 0;
    // Mission & CNN state
    missionIndex = 0;
    stage = "convolve";
    activeKernel = "corner";
    cursorRow = 0;
    cursorCol = 0;
    poolCursorRow = 0;
    poolCursorCol = 0;
    activeGrid = [];
    gradientMap = [];
    corruptedMask = [];
    featureMap = [];
    pooledMap = [];
    pooledBestCell = [];
    scannedCount = 0;
    pooledCount = 0;
    score = 0;
    highScore = 0;
    glassesOn = false;
    stormActive = false;
    stormTriggeredThisMission = false;
    cleanSweepTaps = 0;
    stormsCleared = 0;
    autoScanning = false;
    autoScanTimer = 0;
    matchFlash = 0;
    lastDot = null;
    transformMode = "original";
    templateScore = 100;
    cnnScore = 98;
    wizardOpen = null;
    seenWizards = /* @__PURE__ */ new Set();
    unlockedParts = [];
    particles = [];
    waves = [];
    isPointerDown = false;
    gamepadCooldown = 0;
    titleDemoTimer = 0;
    unsubscribeAutoSave = null;
    constructor(canvas) {
      this.canvas = canvas;
      this.renderer = new LabRenderer(canvas);
      this.audio = new LabAudio();
      this.ui = new LabUI({
        onStart: () => this.startNewRun(),
        onContinue: () => this.continueRun(),
        onSelectKernel: (id) => this.selectKernel(id),
        onToggleGlasses: () => this.toggleGlasses(),
        onToggleAutoScan: () => this.toggleAutoScan(),
        onStageNext: () => this.advanceStage(),
        onSelectTransform: (mode) => this.setTransform(mode),
        onNextMission: () => this.advanceMission(),
        onDismissWizard: () => this.dismissWizard(),
        onOpenGuide: () => this.openCurrentGuide(),
        onToggleMute: () => this.toggleMute(),
        onReplay: () => this.startNewRun()
      });
      this.loadMission(0, true);
      this.bindEvents();
      this.hydrateSave();
      this.audio.init();
      this.ui.setMuted(this.audio.isMuted());
      this.syncUI();
      this.startLoop();
    }
    async hydrateSave() {
      const raw = await loadState("kvl_save_v1", DEFAULT_SAVE);
      const merged = {
        ...DEFAULT_SAVE,
        ...raw && typeof raw === "object" ? raw : {}
      };
      this.highScore = Number.isFinite(merged.highScore) ? merged.highScore : 0;
      this.stormsCleared = Number.isFinite(merged.stormsCleared) ? merged.stormsCleared : 0;
      this.unlockedParts = Array.isArray(merged.unlockedParts) ? [...merged.unlockedParts] : [];
      if (Array.isArray(merged.seenWizards)) {
        merged.seenWizards.forEach((w) => this.seenWizards.add(w));
      }
      const savedMission = Number.isFinite(merged.missionIndex) && merged.missionIndex > 0 && merged.missionIndex < MISSIONS.length ? merged.missionIndex : 0;
      this.ui.setContinueVisible(savedMission > 0, savedMission);
      this.unsubscribeAutoSave = registerAutoSave(() => this.buildSaveSnapshot(), {
        intervalMs: 12e3,
        key: "kvl_save_v1"
      });
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        highScore: Math.max(this.highScore, this.score),
        missionIndex: this.missionIndex,
        unlockedParts: [...this.unlockedParts],
        seenWizards: Array.from(this.seenWizards),
        stormsCleared: this.stormsCleared
      };
    }
    persistProgress() {
      this.highScore = Math.max(this.highScore, this.score);
      void saveState("kvl_save_v1", this.buildSaveSnapshot());
    }
    bindEvents() {
      window.addEventListener("resize", () => this.renderer.resize());
      this.canvas.addEventListener("pointerdown", (e) => {
        this.audio.unlockAndStartBgm();
        if (this.screen !== "playing" || this.wizardOpen) return;
        this.isPointerDown = true;
        this.handlePointerAt(e.clientX, e.clientY, true);
      });
      window.addEventListener("pointermove", (e) => {
        if (!this.isPointerDown || this.screen !== "playing" || this.wizardOpen) return;
        this.handlePointerAt(e.clientX, e.clientY, false);
      });
      window.addEventListener("pointerup", () => {
        this.isPointerDown = false;
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startNewRun();
          return;
        }
        if (this.wizardOpen && (e.key === "Enter" || e.key === " " || e.key === "Escape")) {
          e.preventDefault();
          this.dismissWizard();
          return;
        }
        if (this.screen !== "playing") return;
        if (e.key === "g" || e.key === "G") {
          this.toggleGlasses();
          return;
        }
        if (e.key === " " && this.stormActive) {
          e.preventDefault();
          this.cleanSweepTap();
          return;
        }
        if (e.key === "1") this.selectKernel("corner");
        if (e.key === "2") this.selectKernel("horizontal");
        if (e.key === "3") this.selectKernel("vertical");
        let dr = 0;
        let dc = 0;
        if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") dr = -1;
        if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") dr = 1;
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") dc = -1;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") dc = 1;
        if (dr !== 0 || dc !== 0) {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.moveCursorBy(dr, dc);
        }
      });
    }
    handlePointerAt(clientX, clientY, isDown) {
      if (this.stage === "convolve") {
        const hit = this.renderer.hitTestInputGrid(clientX, clientY);
        if (!hit) return;
        if (this.stormActive) {
          if (isDown) {
            this.cleanSweepTap(clientX, clientY);
          }
          return;
        }
        const outR = Math.max(0, Math.min(5, hit.row - 1));
        const outC = Math.max(0, Math.min(5, hit.col - 1));
        if (isDown || outR !== this.cursorRow || outC !== this.cursorCol) {
          this.autoScanning = false;
          this.scanAt(outR, outC);
        }
      } else if (this.stage === "pool") {
        const hit = this.renderer.hitTestFeatureMap(clientX, clientY);
        if (!hit) return;
        if (isDown || hit.pr !== this.poolCursorRow || hit.pc !== this.poolCursorCol) {
          this.autoScanning = false;
          this.poolAt(hit.pr, hit.pc);
        }
      }
    }
    moveCursorBy(dr, dc) {
      if (this.stormActive) return;
      this.autoScanning = false;
      if (this.stage === "convolve") {
        const nr = Math.max(0, Math.min(5, this.cursorRow + dr));
        const nc = Math.max(0, Math.min(5, this.cursorCol + dc));
        this.scanAt(nr, nc);
      } else if (this.stage === "pool") {
        const nr = Math.max(0, Math.min(2, this.poolCursorRow + dr));
        const nc = Math.max(0, Math.min(2, this.poolCursorCol + dc));
        this.poolAt(nr, nc);
      }
    }
    startNewRun() {
      this.audio.unlockAndStartBgm();
      this.audio.play("click");
      this.score = 0;
      this.screen = "playing";
      this.loadMission(0, false);
      this.maybeShowWizard("welcome", true);
      this.syncUI();
    }
    async continueRun() {
      this.audio.unlockAndStartBgm();
      this.audio.play("click");
      const saved = await loadState("kvl_save_v1", DEFAULT_SAVE);
      const idx = Math.max(0, Math.min(MISSIONS.length - 1, saved.missionIndex || 0));
      this.screen = "playing";
      this.loadMission(idx, false);
      this.syncUI();
    }
    loadMission(index, isDemo) {
      this.missionIndex = index;
      const mission = MISSIONS[index];
      this.stage = "convolve";
      this.activeKernel = mission.targetKernel;
      this.cursorRow = 0;
      this.cursorCol = 0;
      this.poolCursorRow = 0;
      this.poolCursorCol = 0;
      this.activeGrid = mission.grid.map((r) => [...r]);
      this.gradientMap = computeEdgeGradientMap(this.activeGrid);
      this.corruptedMask = Array.from({ length: 8 }, () => Array(8).fill(false));
      this.featureMap = Array.from({ length: 6 }, () => Array(6).fill(null));
      this.pooledMap = Array.from({ length: 3 }, () => Array(3).fill(null));
      this.pooledBestCell = Array.from({ length: 3 }, () => Array(3).fill(null));
      this.scannedCount = 0;
      this.pooledCount = 0;
      this.stormActive = false;
      this.stormTriggeredThisMission = false;
      this.cleanSweepTaps = 0;
      this.autoScanning = false;
      this.transformMode = "original";
      this.templateScore = 100;
      this.cnnScore = 98;
      this.lastDot = null;
      if (!isDemo) {
        this.lastDot = computeDotProduct(this.activeGrid, KERNELS[this.activeKernel], 0, 0);
        this.ui.updateMathReadout(this.lastDot, this.getPublicState());
      }
    }
    selectKernel(id) {
      if (this.stage !== "convolve" || this.activeKernel === id) return;
      this.audio.play("click");
      this.activeKernel = id;
      this.featureMap = Array.from({ length: 6 }, () => Array(6).fill(null));
      this.scannedCount = 0;
      this.autoScanning = false;
      this.lastDot = computeDotProduct(this.activeGrid, KERNELS[this.activeKernel], this.cursorRow, this.cursorCol);
      this.ui.updateMathReadout(this.lastDot, this.getPublicState());
      this.syncUI();
    }
    toggleGlasses() {
      this.audio.unlockAndStartBgm();
      this.audio.play("click");
      this.glassesOn = !this.glassesOn;
      if (this.glassesOn) {
        this.maybeShowWizard("glasses");
      }
      this.syncUI();
    }
    toggleAutoScan() {
      this.audio.unlockAndStartBgm();
      if (this.stormActive) return;
      this.audio.play("click");
      this.autoScanning = !this.autoScanning;
      this.autoScanTimer = 0;
      this.syncUI();
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      this.ui.setMuted(muted);
    }
    openCurrentGuide() {
      this.audio.play("click");
      const concept = this.stormActive ? "storm" : this.stage === "convolve" ? "welcome" : this.stage === "pool" ? "pooling" : "generalize";
      this.showWizardDirect(concept);
    }
    maybeShowWizard(id, force = false) {
      if (!force && this.seenWizards.has(id)) return;
      this.seenWizards.add(id);
      this.showWizardDirect(id);
    }
    showWizardDirect(id) {
      this.wizardOpen = id;
      this.autoScanning = false;
      this.ui.showWizard(WIZARDS[id]);
      this.syncUI();
    }
    dismissWizard() {
      if (!this.wizardOpen) return;
      this.audio.play("click");
      this.wizardOpen = null;
      this.ui.hideWizard();
      this.syncUI();
    }
    scanAt(r, c) {
      this.cursorRow = r;
      this.cursorCol = c;
      const kernel = KERNELS[this.activeKernel];
      const dot = computeDotProduct(this.activeGrid, kernel, r, c);
      this.lastDot = dot;
      const wasNull = this.featureMap[r][c] === null;
      this.featureMap[r][c] = dot.normalized;
      if (wasNull) {
        this.scannedCount++;
        this.score += dot.isMatch ? 25 : 10;
      }
      if (dot.isMatch) {
        this.matchFlash = 1;
        this.audio.play("match");
        const center = this.renderer.getInputCellCenter(r + 1, c + 1);
        this.spawnSparks(center.x, center.y, "#22d3ee", 10);
        const fmCenter = this.renderer.getFeatureCellCenter(r, c);
        this.spawnSparks(fmCenter.x, fmCenter.y, "#67e8f9", 6);
        if (this.scannedCount >= 4 && !this.seenWizards.has("feature_map")) {
          this.maybeShowWizard("feature_map");
        }
      } else {
        this.audio.play("slide");
      }
      const mission = MISSIONS[this.missionIndex];
      if (mission.hasStorm && !this.stormTriggeredThisMission && this.scannedCount >= mission.stormTriggerCount) {
        this.triggerStorm();
      }
      if (this.scannedCount >= 36 && !this.stormActive) {
        this.autoScanning = false;
        this.score += 100;
        this.audio.play("unlock");
      }
      this.ui.updateMathReadout(dot, this.getPublicState());
      this.syncUI();
    }
    triggerStorm() {
      if (this.stormActive) return;
      this.stormActive = true;
      this.stormTriggeredThisMission = true;
      this.autoScanning = false;
      this.cleanSweepTaps = 0;
      this.corruptedMask = Array.from({ length: 8 }, () => Array(8).fill(false));
      const coords = [
        [1, 2],
        [1, 5],
        [2, 3],
        [2, 6],
        [3, 1],
        [3, 4],
        [4, 2],
        [4, 6],
        [5, 3],
        [5, 5]
      ];
      for (const [r, c] of coords) {
        this.corruptedMask[r][c] = true;
      }
      this.audio.play("storm");
      this.maybeShowWizard("storm");
      this.syncUI();
    }
    cleanSweepTap(x, y) {
      if (!this.stormActive) return;
      this.cleanSweepTaps++;
      const cx = x ?? this.renderer.layout.inputRect.x + this.renderer.layout.inputRect.w / 2;
      const cy = y ?? this.renderer.layout.inputRect.y + this.renderer.layout.inputRect.h / 2;
      this.waves.push({
        x: cx,
        y: cy,
        radius: 12,
        maxRadius: Math.max(this.renderer.layout.inputRect.w * 0.85, 160),
        life: 0,
        maxLife: 0.45
      });
      this.spawnSparks(cx, cy, "#22d3ee", 12);
      this.audio.play("sweep", 0.9 + this.cleanSweepTaps * 0.16);
      navigator.vibrate?.(15);
      if (this.cleanSweepTaps >= 3) {
        this.stormActive = false;
        this.corruptedMask = Array.from({ length: 8 }, () => Array(8).fill(false));
        this.stormsCleared++;
        this.score += 120;
        this.audio.play("unlock");
        this.persistProgress();
      }
      this.syncUI();
    }
    poolAt(pr, pc) {
      this.poolCursorRow = pr;
      this.poolCursorCol = pc;
      const { maxVal, bestR, bestC } = computeMaxPoolBlock(this.featureMap, pr, pc);
      const wasNull = this.pooledMap[pr][pc] === null;
      this.pooledMap[pr][pc] = maxVal;
      this.pooledBestCell[pr][pc] = { r: bestR, c: bestC };
      if (wasNull) {
        this.pooledCount++;
        this.score += 30;
      }
      this.audio.play("pool");
      const pCenter = this.renderer.getPooledCellCenter(pr, pc);
      if (pCenter) {
        this.spawnSparks(pCenter.x, pCenter.y, "#fbbf24", 8);
      }
      if (this.pooledCount >= 9) {
        this.autoScanning = false;
        this.score += 150;
        this.audio.play("unlock");
      }
      this.ui.updateMathReadout(null, this.getPublicState());
      this.syncUI();
    }
    advanceStage() {
      this.audio.play("click");
      if (this.stage === "convolve" && this.scannedCount >= 36 && !this.stormActive) {
        this.stage = "pool";
        this.autoScanning = false;
        this.poolCursorRow = 0;
        this.poolCursorCol = 0;
        this.maybeShowWizard("pooling");
        this.ui.updateMathReadout(null, this.getPublicState());
        this.syncUI();
      } else if (this.stage === "pool" && this.pooledCount >= 9) {
        this.stage = "test";
        this.autoScanning = false;
        const mission = MISSIONS[this.missionIndex];
        if (!this.unlockedParts.includes(mission.unlockedPart)) {
          this.unlockedParts.push(mission.unlockedPart);
        }
        this.setTransform("original");
        this.maybeShowWizard("generalize");
        this.persistProgress();
        this.syncUI();
      }
    }
    setTransform(mode) {
      this.audio.play("click");
      this.transformMode = mode;
      const mission = MISSIONS[this.missionIndex];
      this.activeGrid = transformGrid(mission.grid, mode);
      this.gradientMap = computeEdgeGradientMap(this.activeGrid);
      const fm = computeFullFeatureMap(this.activeGrid, KERNELS[this.activeKernel]);
      this.featureMap = fm;
      for (let pr = 0; pr < 3; pr++) {
        for (let pc = 0; pc < 3; pc++) {
          const { maxVal, bestR, bestC } = computeMaxPoolBlock(fm, pr, pc);
          this.pooledMap[pr][pc] = maxVal;
          this.pooledBestCell[pr][pc] = { r: bestR, c: bestC };
        }
      }
      const res = evaluateTemplateVsCNN(mission.grid, this.activeGrid, mode);
      this.templateScore = res.templateScore;
      this.cnnScore = res.cnnScore;
      this.syncUI();
    }
    advanceMission() {
      this.audio.play("unlock");
      if (this.missionIndex < MISSIONS.length - 1) {
        this.loadMission(this.missionIndex + 1, false);
        this.persistProgress();
        this.syncUI();
      } else {
        this.screen = "gameover";
        this.highScore = Math.max(this.highScore, this.score);
        this.persistProgress();
        this.syncUI();
      }
    }
    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + Math.random() * 0.4;
        const spd = 45 + Math.random() * 85;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.25,
          color,
          size: 2 + Math.random() * 2.5
        });
      }
    }
    startLoop() {
      this.lastTimestamp = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastTimestamp) / 1e3));
        this.lastTimestamp = now;
        if (!this.paused) {
          this.update(dt);
        }
        this.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    sim(seconds) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 0) {
        const dt = Math.min(step, remaining);
        this.update(dt);
        remaining -= dt;
      }
      this.render();
    }
    update(dt) {
      this.time += dt;
      this.matchFlash = Math.max(0, this.matchFlash - dt * 2.6);
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        if (p.life >= p.maxLife) this.particles.splice(i, 1);
      }
      for (let i = this.waves.length - 1; i >= 0; i--) {
        const w = this.waves[i];
        w.life += dt;
        w.radius = w.life / w.maxLife * w.maxRadius;
        if (w.life >= w.maxLife) this.waves.splice(i, 1);
      }
      if (this.screen === "title") {
        this.titleDemoTimer += dt;
        if (this.titleDemoTimer >= 0.16) {
          this.titleDemoTimer = 0;
          let idx = this.cursorRow * 6 + this.cursorCol;
          idx = (idx + 1) % 36;
          this.cursorRow = Math.floor(idx / 6);
          this.cursorCol = idx % 6;
          if (idx === 0) {
            this.featureMap = Array.from({ length: 6 }, () => Array(6).fill(null));
          }
          const dot = computeDotProduct(this.activeGrid, KERNELS[this.activeKernel], this.cursorRow, this.cursorCol);
          this.featureMap[this.cursorRow][this.cursorCol] = dot.normalized;
          if (dot.isMatch) this.matchFlash = 0.95;
        }
        return;
      }
      if (this.screen !== "playing" || this.wizardOpen) return;
      this.pollGamepad(dt);
      if (this.autoScanning && !this.stormActive) {
        this.autoScanTimer += dt;
        const interval = this.stage === "convolve" ? 0.085 : 0.18;
        if (this.autoScanTimer >= interval) {
          this.autoScanTimer = 0;
          if (this.stage === "convolve") {
            const next = this.findNextUnscanned();
            if (next) {
              this.scanAt(next.r, next.c);
            } else {
              this.autoScanning = false;
              this.syncUI();
            }
          } else if (this.stage === "pool") {
            const next = this.findNextUnpooled();
            if (next) {
              this.poolAt(next.pr, next.pc);
            } else {
              this.autoScanning = false;
              this.syncUI();
            }
          }
        }
      }
    }
    pollGamepad(dt) {
      this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad || this.gamepadCooldown > 0) return;
      const axX = pad.axes[0] ?? 0;
      const axY = pad.axes[1] ?? 0;
      let dr = 0;
      let dc = 0;
      if (axY < -0.5 || pad.buttons[12]?.pressed) dr = -1;
      else if (axY > 0.5 || pad.buttons[13]?.pressed) dr = 1;
      if (axX < -0.5 || pad.buttons[14]?.pressed) dc = -1;
      else if (axX > 0.5 || pad.buttons[15]?.pressed) dc = 1;
      if (dr !== 0 || dc !== 0) {
        this.moveCursorBy(dr, dc);
        this.gamepadCooldown = 0.16;
      } else if (pad.buttons[0]?.pressed && this.stormActive) {
        this.cleanSweepTap();
        this.gamepadCooldown = 0.22;
      }
    }
    findNextUnscanned() {
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          if (this.featureMap[r][c] === null) return { r, c };
        }
      }
      return null;
    }
    findNextUnpooled() {
      for (let pr = 0; pr < 3; pr++) {
        for (let pc = 0; pc < 3; pc++) {
          if (this.pooledMap[pr][pc] === null) return { pr, pc };
        }
      }
      return null;
    }
    render() {
      const mission = MISSIONS[this.missionIndex];
      this.renderer.render({
        stage: this.stage,
        grid: this.activeGrid,
        gradientMap: this.gradientMap,
        corruptedMask: this.corruptedMask,
        featureMap: this.featureMap,
        pooledMap: this.pooledMap,
        pooledBestCell: this.pooledBestCell,
        kernel: KERNELS[this.activeKernel],
        cursorRow: this.cursorRow,
        cursorCol: this.cursorCol,
        poolCursorRow: this.poolCursorRow,
        poolCursorCol: this.poolCursorCol,
        matchFlash: this.matchFlash,
        glassesOn: this.glassesOn,
        stormActive: this.stormActive,
        cleanSweepTaps: this.cleanSweepTaps,
        time: this.time,
        particles: this.particles,
        waves: this.waves,
        isTitleDemo: this.screen === "title",
        missionTitle: mission.title
      });
    }
    syncUI() {
      this.ui.sync(this.getPublicState(), this.unlockedParts, this.stormsCleared);
    }
    getPublicState() {
      const mission = MISSIONS[this.missionIndex];
      return {
        screen: this.screen,
        score: this.score,
        highScore: Math.max(this.highScore, this.score),
        lives: 3,
        missionIndex: this.missionIndex,
        missionId: mission.id,
        stage: this.stage,
        activeKernel: this.activeKernel,
        cursorRow: this.cursorRow,
        cursorCol: this.cursorCol,
        scannedCount: this.scannedCount,
        totalCells: 36,
        pooledCount: this.pooledCount,
        totalPoolCells: 9,
        glassesOn: this.glassesOn,
        stormActive: this.stormActive,
        cleanSweepTaps: this.cleanSweepTaps,
        autoScanning: this.autoScanning,
        transformMode: this.transformMode,
        templateScore: this.templateScore,
        cnnScore: this.cnnScore,
        wizardOpen: this.wizardOpen,
        player: { row: this.cursorRow, col: this.cursorCol }
      };
    }
    createHandle() {
      return {
        get state() {
          return gameRef.getPublicState();
        },
        sim: (seconds) => this.sim(seconds),
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startLab: () => this.startNewRun(),
        dismissWizard: () => this.dismissWizard(),
        triggerStorm: () => this.triggerStorm(),
        cleanSweepTap: () => this.cleanSweepTap(),
        selectKernel: (id) => this.selectKernel(id),
        toggleGlasses: () => this.toggleGlasses(),
        toggleAutoScan: () => this.toggleAutoScan(),
        setTransform: (mode) => this.setTransform(mode)
      };
    }
    destroy() {
      cancelAnimationFrame(this.rafId);
      this.unsubscribeAutoSave?.();
    }
  };
  var gameRef;
  function bootKernelVisionLab(canvas) {
    gameRef = new KernelVisionGame(canvas);
    return gameRef.createHandle();
  }

  // src/main.ts
  async function main() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const canvas = document.getElementById("lab-canvas");
    if (!canvas) {
      throw new Error("Missing #lab-canvas element");
    }
    window.game = bootKernelVisionLab(canvas);
  }
  void main();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9taXNzaW9ucy50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy9nYW1lLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9ICdzbGlkZScgfCAnbWF0Y2gnIHwgJ3Bvb2wnIHwgJ3N0b3JtJyB8ICdzd2VlcCcgfCAndW5sb2NrJyB8ICdjbGljayc7XG5cbmV4cG9ydCBjbGFzcyBMYWJBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2t2bF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9sYWIubXAzJyxcbiAgICAgIHNsaWRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9zbGlkZS53YXYnLFxuICAgICAgbWF0Y2g6ICdhc3NldHMvYXVkaW8vc2Z4X21hdGNoLndhdicsXG4gICAgICBwb29sOiAnYXNzZXRzL2F1ZGlvL3NmeF9wb29sLndhdicsXG4gICAgICBzdG9ybTogJ2Fzc2V0cy9hdWRpby9zZnhfc3Rvcm0ud2F2JyxcbiAgICAgIHN3ZWVwOiAnYXNzZXRzL2F1ZGlvL3NmeF9zd2VlcC53YXYnLFxuICAgICAgdW5sb2NrOiAnYXNzZXRzL2F1ZGlvL3NmeF91bmxvY2sud2F2JyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgcmF0ZSA9IDEuMCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSwgeyByYXRlLCBqaXR0ZXI6IGtleSA9PT0gJ3NsaWRlJyA/IDAuMDQgOiAwLjAyIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBEb3RQcm9kdWN0UmVzdWx0LCBLZXJuZWxEZWYsIEtlcm5lbElkLCBNaXNzaW9uRGVmLCBUcmFuc2Zvcm1Nb2RlLCBXaXphcmRDb25jZXB0SWQsIFdpemFyZENvbnRlbnQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBLRVJORUxTOiBSZWNvcmQ8S2VybmVsSWQsIEtlcm5lbERlZj4gPSB7XG4gIGNvcm5lcjoge1xuICAgIGlkOiAnY29ybmVyJyxcbiAgICBuYW1lOiAnQ29ybmVyICYgUGVhaycsXG4gICAgc2hvcnROYW1lOiAnQ29ybmVyJyxcbiAgICBzdWJ0aXRsZTogJ1RpcHMgJiBFeWVzJyxcbiAgICB3ZWlnaHRzOiBbXG4gICAgICBbMCwgLTEsIDBdLFxuICAgICAgWy0xLCA0LCAtMV0sXG4gICAgICBbMCwgLTEsIDBdLFxuICAgIF0sXG4gICAgdGhyZXNob2xkOiAxLjUsXG4gICAgZGVzY3JpcHRpb246ICdTdWJ0cmFjdHMgbmVpZ2hib3JzIGZyb20gdGhlIGNlbnRlciBwaXhlbCB0byBzcG90bGlnaHQgc2hhcnAgdGlwcywgY29ybmVycywgYW5kIGJyaWdodCBleWVzIScsXG4gIH0sXG4gIGhvcml6b250YWw6IHtcbiAgICBpZDogJ2hvcml6b250YWwnLFxuICAgIG5hbWU6ICdIb3Jpem9udGFsIEVkZ2UnLFxuICAgIHNob3J0TmFtZTogJ0hvcml6JyxcbiAgICBzdWJ0aXRsZTogJ1RvcCAmIEJvdHRvbScsXG4gICAgd2VpZ2h0czogW1xuICAgICAgWy0xLCAtMSwgLTFdLFxuICAgICAgWzAsIDAsIDBdLFxuICAgICAgWzEsIDEsIDFdLFxuICAgIF0sXG4gICAgdGhyZXNob2xkOiAxLjQsXG4gICAgZGVzY3JpcHRpb246ICdDb21wYXJlcyB0aGUgdG9wIHJvdyBhZ2FpbnN0IHRoZSBib3R0b20gcm93IHRvIGxpZ2h0IHVwIGZsYXQgaG9yaXpvbnRhbCBsaW5lcyEnLFxuICB9LFxuICB2ZXJ0aWNhbDoge1xuICAgIGlkOiAndmVydGljYWwnLFxuICAgIG5hbWU6ICdWZXJ0aWNhbCBFZGdlJyxcbiAgICBzaG9ydE5hbWU6ICdWZXJ0JyxcbiAgICBzdWJ0aXRsZTogJ0xlZnQgJiBSaWdodCcsXG4gICAgd2VpZ2h0czogW1xuICAgICAgWy0xLCAwLCAxXSxcbiAgICAgIFstMSwgMCwgMV0sXG4gICAgICBbLTEsIDAsIDFdLFxuICAgIF0sXG4gICAgdGhyZXNob2xkOiAxLjQsXG4gICAgZGVzY3JpcHRpb246ICdDb21wYXJlcyB0aGUgbGVmdCBjb2x1bW4gYWdhaW5zdCB0aGUgcmlnaHQgY29sdW1uIHRvIGxpZ2h0IHVwIHRhbGwgdmVydGljYWwgd2FsbHMhJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBLRVJORUxfT1JERVI6IEtlcm5lbElkW10gPSBbJ2Nvcm5lcicsICdob3Jpem9udGFsJywgJ3ZlcnRpY2FsJ107XG5cbmV4cG9ydCBjb25zdCBNSVNTSU9OUzogTWlzc2lvbkRlZltdID0gW1xuICB7XG4gICAgaWQ6ICdjYXQnLFxuICAgIGluZGV4OiAwLFxuICAgIHRpdGxlOiAnQ2F0IEZhY2UnLFxuICAgIHRhcmdldEtlcm5lbDogJ2Nvcm5lcicsXG4gICAgdW5sb2NrZWRQYXJ0OiAnQ2F0IEVhcnMgJiBFeWVzIERldGVjdG9yJyxcbiAgICByZWFsV29ybGRDb250ZXh0OiAnV2lsZGxpZmUgY29uc2VydmF0aW9uIGNhbWVyYXMgdXNlIENOTiBlYXIgJiBmYWNlIGRldGVjdG9ycyB0byBjb3VudCBlbmRhbmdlcmVkIHdpbGRjYXRzIGF1dG9tYXRpY2FsbHkgd2l0aG91dCBkaXN0dXJiaW5nIHRoZW0uJyxcbiAgICBoYXNTdG9ybTogZmFsc2UsXG4gICAgc3Rvcm1UcmlnZ2VyQ291bnQ6IDAsXG4gICAgLy8gOHg4IFBpeGVsLUFydCBDYXQgRmFjZSAoY2xlYXIgcG9pbnRlZCBlYXJzLCBnbG93aW5nIGV5ZXMsIGNoZWVrcywgbm9zZSlcbiAgICBncmlkOiBbXG4gICAgICBbMC4wLCAxLjAsIDAuMCwgMC4wLCAwLjAsIDAuMCwgMS4wLCAwLjBdLFxuICAgICAgWzAuMCwgMS4wLCAwLjgsIDAuMCwgMC4wLCAwLjgsIDEuMCwgMC4wXSxcbiAgICAgIFswLjAsIDAuOCwgMC43LCAwLjcsIDAuNywgMC43LCAwLjgsIDAuMF0sXG4gICAgICBbMC4wLCAwLjcsIDEuMCwgMC4zLCAwLjMsIDEuMCwgMC43LCAwLjBdLFxuICAgICAgWzAuMCwgMC43LCAwLjQsIDAuNSwgMC41LCAwLjQsIDAuNywgMC4wXSxcbiAgICAgIFswLjQsIDAuNywgMC41LCAxLjAsIDEuMCwgMC41LCAwLjcsIDAuNF0sXG4gICAgICBbMC4wLCAwLjMsIDAuNywgMC43LCAwLjcsIDAuNywgMC4zLCAwLjBdLFxuICAgICAgWzAuMCwgMC4wLCAwLjAsIDAuMCwgMC4wLCAwLjAsIDAuMCwgMC4wXSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzaWduJyxcbiAgICBpbmRleDogMSxcbiAgICB0aXRsZTogJ1RyYWZmaWMgU3RvcCBTaWduJyxcbiAgICB0YXJnZXRLZXJuZWw6ICdob3Jpem9udGFsJyxcbiAgICB1bmxvY2tlZFBhcnQ6ICdPY3RhZ29uIFJvYWQgU2lnbiBEZXRlY3RvcicsXG4gICAgcmVhbFdvcmxkQ29udGV4dDogJ1NlbGYtZHJpdmluZyBjYXJzIGFuZCBkcml2ZXItYXNzaXN0IHN5c3RlbXMgdXNlIGVkZ2Uga2VybmVscyB0byBzcG90IHN0b3Agc2lnbnMgaW4gcmFpbiwgZm9nLCBvciBhdCBhbiBhbmdsZS4nLFxuICAgIGhhc1N0b3JtOiB0cnVlLFxuICAgIHN0b3JtVHJpZ2dlckNvdW50OiAxNCxcbiAgICAvLyA4eDggT2N0YWdvbmFsIFN0b3AgU2lnbiB3aXRoIGNyaXNwIHRvcC9ib3R0b20gYm9yZGVycyAmIGNlbnRlciBiYXJcbiAgICBncmlkOiBbXG4gICAgICBbMC4wLCAwLjAsIDEuMCwgMS4wLCAxLjAsIDEuMCwgMC4wLCAwLjBdLFxuICAgICAgWzAuMCwgMS4wLCAwLjgsIDAuOCwgMC44LCAwLjgsIDEuMCwgMC4wXSxcbiAgICAgIFsxLjAsIDAuOCwgMC4yLCAwLjIsIDAuMiwgMC4yLCAwLjgsIDEuMF0sXG4gICAgICBbMS4wLCAwLjgsIDEuMCwgMS4wLCAxLjAsIDEuMCwgMC44LCAxLjBdLFxuICAgICAgWzEuMCwgMC44LCAxLjAsIDEuMCwgMS4wLCAxLjAsIDAuOCwgMS4wXSxcbiAgICAgIFsxLjAsIDAuOCwgMC4yLCAwLjIsIDAuMiwgMC4yLCAwLjgsIDEuMF0sXG4gICAgICBbMC4wLCAxLjAsIDAuOCwgMC44LCAwLjgsIDAuOCwgMS4wLCAwLjBdLFxuICAgICAgWzAuMCwgMC4wLCAxLjAsIDEuMCwgMS4wLCAxLjAsIDAuMCwgMC4wXSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdob3VzZScsXG4gICAgaW5kZXg6IDIsXG4gICAgdGl0bGU6ICdDb3p5IEhvdXNlJyxcbiAgICB0YXJnZXRLZXJuZWw6ICd2ZXJ0aWNhbCcsXG4gICAgdW5sb2NrZWRQYXJ0OiAnUm9vZiAmIFdhbGwgU3RydWN0dXJlIERldGVjdG9yJyxcbiAgICByZWFsV29ybGRDb250ZXh0OiAnU2F0ZWxsaXRlIG1hcHBpbmcgQUkgdXNlcyB2ZXJ0aWNhbCB3YWxsIGFuZCByb29mIGRldGVjdG9ycyB0byBtYXAgbmVpZ2hib3Job29kcyBhbmQgaGVscCBlbWVyZ2VuY3kgcmVzcG9uZGVycy4nLFxuICAgIGhhc1N0b3JtOiB0cnVlLFxuICAgIHN0b3JtVHJpZ2dlckNvdW50OiAxMixcbiAgICAvLyA4eDggSG91c2Ugd2l0aCBwaXRjaGVkIHJvb2YsIHZlcnRpY2FsIHdhbGxzLCBkb29yICYgd2luZG93XG4gICAgZ3JpZDogW1xuICAgICAgWzAuMCwgMC4wLCAwLjAsIDEuMCwgMS4wLCAwLjAsIDAuMCwgMC4wXSxcbiAgICAgIFswLjAsIDAuMCwgMS4wLCAwLjgsIDAuOCwgMS4wLCAwLjAsIDAuMF0sXG4gICAgICBbMC4wLCAxLjAsIDAuOCwgMC44LCAwLjgsIDAuOCwgMS4wLCAwLjBdLFxuICAgICAgWzEuMCwgMS4wLCAxLjAsIDEuMCwgMS4wLCAxLjAsIDEuMCwgMS4wXSxcbiAgICAgIFswLjAsIDEuMCwgMC4yLCAwLjIsIDAuOSwgMC4yLCAxLjAsIDAuMF0sXG4gICAgICBbMC4wLCAxLjAsIDAuMiwgMC45LCAwLjksIDAuMiwgMS4wLCAwLjBdLFxuICAgICAgWzAuMCwgMS4wLCAwLjIsIDAuOSwgMC4yLCAwLjIsIDEuMCwgMC4wXSxcbiAgICAgIFswLjAsIDEuMCwgMS4wLCAxLjAsIDEuMCwgMS4wLCAxLjAsIDAuMF0sXG4gICAgXSxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBXSVpBUkRTOiBSZWNvcmQ8V2l6YXJkQ29uY2VwdElkLCBXaXphcmRDb250ZW50PiA9IHtcbiAgd2VsY29tZToge1xuICAgIGlkOiAnd2VsY29tZScsXG4gICAga2lja2VyOiAnU1RFUCAxIFx1MjAyMiBDT05WT0xVVElPTicsXG4gICAgdGl0bGU6ICdNZWV0IHRoZSAzXHUwMEQ3MyBLZXJuZWwgRmlsdGVyIScsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAgJ0NvbXB1dGVycyBkbyBub3Qgc2VlIHBpY3R1cmVzIHRoZSB3YXkgaHVtYW4gZXllcyBkb1x1MjAxNHRoZXkgc2VlIGEgZ3JpZCBvZiBicmlnaHRuZXNzIG51bWJlcnMgZnJvbSAwIChkYXJrKSB0byAxIChicmlnaHQpLicsXG4gICAgICAnQSA8c3Ryb25nPktlcm5lbDwvc3Ryb25nPiBpcyBhIHRpbnkgM1x1MDBENzMgbWF0aCBtYWduaWZ5aW5nIGdsYXNzLiBEcmFnIG9yIHRhcCBhY3Jvc3MgdGhlIDxzdHJvbmc+SW5wdXQgR3JpZDwvc3Ryb25nPiAob3IgcHJlc3MgPHN0cm9uZz5BVVRPLVNDQU48L3N0cm9uZz4pIHRvIHNsaWRlIHlvdXIgZmlsdGVyIGFuZCBsaWdodCB1cCB0aGUgPHN0cm9uZz5GZWF0dXJlIE1hcDwvc3Ryb25nPiEnLFxuICAgIF0sXG4gICAgcmVhbFdvcmxkOiAnRXZlcnkgbW9kZXJuIHBob3RvIGFwcCwgbWVkaWNhbCBzY2FubmVyLCBhbmQgcm9ib3RpY3MgY2FtZXJhIHN0YXJ0cyBieSBzbGlkaW5nIHRpbnkgM1x1MDBENzMgZmlsdGVycyBqdXN0IGxpa2UgdGhpcy4nLFxuICAgIGJ1dHRvbkxhYmVsOiAnU1RBUlQgU0NBTk5JTkcnLFxuICB9LFxuICBmZWF0dXJlX21hcDoge1xuICAgIGlkOiAnZmVhdHVyZV9tYXAnLFxuICAgIGtpY2tlcjogJ0NPTkNFUFQgXHUyMDIyIEZFQVRVUkUgTUFQJyxcbiAgICB0aXRsZTogJ05lb24gQ3lhbiBNYXRjaCBEZXRlY3RlZCEnLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICdXaGVuIHlvdXIgM1x1MDBENzMgd2luZG93IGZsYXNoZXMgPHN0cm9uZz5icmlnaHQgY3lhbjwvc3Ryb25nPiwgdGhlIHBpeGVscyBtYXRjaGVkIHlvdXIgZmlsdGVyIHBhdHRlcm4gc3Ryb25nbHkhJyxcbiAgICAgICdFYWNoIGJyaWdodCBjZWxsIGluIHRoZSA8c3Ryb25nPjZcdTAwRDc2IEZlYXR1cmUgTWFwPC9zdHJvbmc+IHJlY29yZHMgd2hlcmUgdGhhdCBlZGdlIG9yIGNvcm5lciBsaXZlcy4gVGlwOiB0cnkgZXF1aXBwaW5nIHlvdXIgPHN0cm9uZz5GaWx0ZXIgR2xhc3Nlczwvc3Ryb25nPiBpbiB0aGUgdG9wIGJhciB0byBzcG90IGVkZ2UgaG90c3BvdHMhJyxcbiAgICBdLFxuICAgIGJ1dHRvbkxhYmVsOiAnS0VFUCBTQ0FOTklORycsXG4gIH0sXG4gIGdsYXNzZXM6IHtcbiAgICBpZDogJ2dsYXNzZXMnLFxuICAgIGtpY2tlcjogJ1NUQVJURVIgR0VBUiBcdTIwMjIgRklMVEVSIEdMQVNTRVMnLFxuICAgIHRpdGxlOiAnRWRnZS1HcmFkaWVudCBWaXNpb24gQWN0aXZlIScsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAgJ1lvdXIgPHN0cm9uZz5GaWx0ZXIgR2xhc3Nlczwvc3Ryb25nPiBoaWdobGlnaHQgd2hlcmUgcGl4ZWwgYnJpZ2h0bmVzcyBqdW1wcyBzaGFycGx5IGJldHdlZW4gbmVpZ2hib3JzXHUyMDE0dGhvc2UgZ2xvd2luZyBjeWFuIGVkZ2VzIGFyZSB3aGVyZSBrZXJuZWxzIGZpcmUgc3Ryb25nZXN0IScsXG4gICAgXSxcbiAgICBidXR0b25MYWJlbDogJ0FXRVNPTUUhJyxcbiAgfSxcbiAgcG9vbGluZzoge1xuICAgIGlkOiAncG9vbGluZycsXG4gICAga2lja2VyOiAnU1RFUCAyIFx1MjAyMiBNQVgtUE9PTElORycsXG4gICAgdGl0bGU6ICdTaHJpbmsgdGhlIE1hcCwgS2VlcCB0aGUgQ2x1ZXMhJyxcbiAgICBwYXJhZ3JhcGhzOiBbXG4gICAgICAnR3JlYXQgc2NhbiEgTm93IGNvbWVzIDxzdHJvbmc+Mlx1MDBENzIgTWF4LVBvb2xpbmc8L3N0cm9uZz4uIFRhcCBlYWNoIDJcdTAwRDcyIGJsb2NrIG9uIHRoZSBGZWF0dXJlIE1hcCAob3IgdGFwIDxzdHJvbmc+QVVUTy1QT09MPC9zdHJvbmc+KSB0byBjb3B5IG9ubHkgdGhlIDxzdHJvbmc+c3Ryb25nZXN0PC9zdHJvbmc+IHNpZ25hbCBpbnRvIHRoZSAzXHUwMEQ3MyBQb29sZWQgTWFwLicsXG4gICAgICAnVGhpcyBzaHJpbmtzIGRhdGEgYnkgNzUlIHdoaWxlIGtlZXBpbmcgdGhlIGltcG9ydGFudCBzaGFwZXNcdTIwMTRhbmQgbWFrZXMgdGhlIEFJIG11Y2ggbGVzcyBzZW5zaXRpdmUgdG8gc21hbGwgc2hpZnRzIScsXG4gICAgXSxcbiAgICByZWFsV29ybGQ6ICdNYXgtUG9vbGluZyBsZXRzIHBob25lcyBydW4gQUkgZmFzdCBvbiBiYXR0ZXJ5IHBvd2VyIHdoaWxlIHJlY29nbml6aW5nIG9iamVjdHMgZXZlbiBpZiB5b3VyIGhhbmQgc2hha2VzIHNsaWdodGx5LicsXG4gICAgYnV0dG9uTGFiZWw6ICdTVEFSVCBNQVgtUE9PTElORycsXG4gIH0sXG4gIHN0b3JtOiB7XG4gICAgaWQ6ICdzdG9ybScsXG4gICAga2lja2VyOiAnQUxFUlQgXHUyMDIyIFBJWEVMIFNUT1JNJyxcbiAgICB0aXRsZTogJ0RhdGEgTm9pc2UgSGl0IHRoZSBTZW5zb3IhJyxcbiAgICBwYXJhZ3JhcGhzOiBbXG4gICAgICAnUmVhbCBjYW1lcmFzIGRlYWwgd2l0aCByYWluLCBkdXN0LCBhbmQgc3RhdGljISBBIDxzdHJvbmc+UGl4ZWwgU3Rvcm08L3N0cm9uZz4ganVzdCBzY3JhbWJsZWQgcGFydCBvZiB0aGUgaW5wdXQgZ3JpZC4nLFxuICAgICAgJ1BlcmZvcm0gYSA8c3Ryb25nPkNsZWFuIFN3ZWVwPC9zdHJvbmc+IGJ5IHRhcHBpbmcgb3IgY2xpY2tpbmcgdGhlIElucHV0IEdyaWQgPHN0cm9uZz4zIHRpbWVzPC9zdHJvbmc+IChvciBwcmVzc2luZyBTcGFjZSAzIHRpbWVzKSB0byByZXNldCB0aGUgY29ycnVwdGVkIHBpeGVscyEnLFxuICAgIF0sXG4gICAgcmVhbFdvcmxkOiAnQ29tcHV0ZXItdmlzaW9uIGVuZ2luZWVycyBjbGVhbiBub2lzeSBjYW1lcmEgZnJhbWVzIHdpdGggZGVub2lzaW5nIGZpbHRlcnMgYmVmb3JlIGZlZWRpbmcgdGhlbSB0byBuZXVyYWwgbmV0d29ya3MuJyxcbiAgICBidXR0b25MYWJlbDogJ0NMRUFOIFRIRSBHUklEIScsXG4gIH0sXG4gIGdlbmVyYWxpemU6IHtcbiAgICBpZDogJ2dlbmVyYWxpemUnLFxuICAgIGtpY2tlcjogJ1NURVAgMyBcdTIwMjIgR0VORVJBTElaQVRJT04gVEVTVCcsXG4gICAgdGl0bGU6ICdPYmplY3QgUGFydCBVbmxvY2tlZCEgVGVzdCBTaGlmdCAmIFJvdGF0ZScsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAgJ1lvdSBleHRyYWN0ZWQgYSByZWFsIDxzdHJvbmc+Q05OIEZlYXR1cmUgSGllcmFyY2h5PC9zdHJvbmc+ISBOb3cgdGVzdCB3aGF0IGhhcHBlbnMgd2hlbiB0aGUgaW1hZ2UgbW92ZXMgb3Igcm90YXRlcy4nLFxuICAgICAgJ1dhdGNoIGhvdyBhIDxzdHJvbmc+QnJpdHRsZSBQaXhlbCBUZW1wbGF0ZTwvc3Ryb25nPiBicmVha3MgaW1tZWRpYXRlbHkgd2hlbiBwaXhlbHMgc2hpZnQsIHdoaWxlIHlvdXIgPHN0cm9uZz5DTk4gRmVhdHVyZSBIaWVyYXJjaHk8L3N0cm9uZz4gc3RpbGwgcmVjb2duaXplcyB0aGUgb2JqZWN0IScsXG4gICAgXSxcbiAgICByZWFsV29ybGQ6ICdCZWNhdXNlIENOTnMgbG9vayBmb3IgZWRnZXMgYW5kIHBhcnRzIHJhdGhlciB0aGFuIG1lbW9yaXppbmcgZXhhY3QgcGl4ZWwgY29vcmRpbmF0ZXMsIHRoZXkgZ2VuZXJhbGl6ZSB0byByZWFsLXdvcmxkIHNjZW5lcy4nLFxuICAgIGJ1dHRvbkxhYmVsOiAnVEVTVCBNWSBDTk4hJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlRG90UHJvZHVjdChcbiAgZ3JpZDogbnVtYmVyW11bXSxcbiAga2VybmVsOiBLZXJuZWxEZWYsXG4gIG91dFJvdzogbnVtYmVyLFxuICBvdXRDb2w6IG51bWJlclxuKTogRG90UHJvZHVjdFJlc3VsdCB7XG4gIGxldCBzdW0gPSAwO1xuICBsZXQgcG9zQ29udHJpYiA9IDA7XG4gIGxldCBuZWdDb250cmliID0gMDtcbiAgZm9yIChsZXQga3IgPSAwOyBrciA8IDM7IGtyKyspIHtcbiAgICBmb3IgKGxldCBrYyA9IDA7IGtjIDwgMzsga2MrKykge1xuICAgICAgY29uc3QgcHggPSBncmlkW291dFJvdyArIGtyXVtvdXRDb2wgKyBrY107XG4gICAgICBjb25zdCB3ID0ga2VybmVsLndlaWdodHNba3JdW2tjXTtcbiAgICAgIGNvbnN0IHByb2QgPSBweCAqIHc7XG4gICAgICBzdW0gKz0gcHJvZDtcbiAgICAgIGlmIChwcm9kID4gMCkgcG9zQ29udHJpYiArPSBwcm9kO1xuICAgICAgaWYgKHByb2QgPCAwKSBuZWdDb250cmliICs9IHByb2Q7XG4gICAgfVxuICB9XG4gIGNvbnN0IGFic1ZhbCA9IE1hdGguYWJzKHN1bSk7XG4gIGNvbnN0IG1heFBvc3NpYmxlID0ga2VybmVsLmlkID09PSAnY29ybmVyJyA/IDQuMCA6IDMuMDtcbiAgY29uc3Qgbm9ybWFsaXplZCA9IE1hdGgubWluKDEsIGFic1ZhbCAvIG1heFBvc3NpYmxlKTtcbiAgY29uc3QgaXNNYXRjaCA9IGFic1ZhbCA+PSBrZXJuZWwudGhyZXNob2xkO1xuICBjb25zdCBmb3JtdWxhVGV4dCA9IGBQb3MgKCske3Bvc0NvbnRyaWIudG9GaXhlZCgxKX0pICsgTmVnICgke25lZ0NvbnRyaWIudG9GaXhlZCgxKX0pID0gJHtzdW0gPj0gMCA/ICcrJyA6ICcnfSR7c3VtLnRvRml4ZWQoMSl9YDtcbiAgcmV0dXJuIHsgc3VtLCBub3JtYWxpemVkLCBpc01hdGNoLCBmb3JtdWxhVGV4dCB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUVkZ2VHcmFkaWVudE1hcChncmlkOiBudW1iZXJbXVtdKTogbnVtYmVyW11bXSB7XG4gIGNvbnN0IGggPSBncmlkLmxlbmd0aDtcbiAgY29uc3QgdyA9IGdyaWRbMF0ubGVuZ3RoO1xuICBjb25zdCBvdXQ6IG51bWJlcltdW10gPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiBoIH0sICgpID0+IEFycmF5KHcpLmZpbGwoMCkpO1xuICBmb3IgKGxldCByID0gMDsgciA8IGg7IHIrKykge1xuICAgIGZvciAobGV0IGMgPSAwOyBjIDwgdzsgYysrKSB7XG4gICAgICBjb25zdCBsZWZ0ID0gYyA+IDAgPyBncmlkW3JdW2MgLSAxXSA6IGdyaWRbcl1bY107XG4gICAgICBjb25zdCByaWdodCA9IGMgPCB3IC0gMSA/IGdyaWRbcl1bYyArIDFdIDogZ3JpZFtyXVtjXTtcbiAgICAgIGNvbnN0IHVwID0gciA+IDAgPyBncmlkW3IgLSAxXVtjXSA6IGdyaWRbcl1bY107XG4gICAgICBjb25zdCBkb3duID0gciA8IGggLSAxID8gZ3JpZFtyICsgMV1bY10gOiBncmlkW3JdW2NdO1xuICAgICAgY29uc3QgZ3ggPSBNYXRoLmFicyhyaWdodCAtIGxlZnQpO1xuICAgICAgY29uc3QgZ3kgPSBNYXRoLmFicyhkb3duIC0gdXApO1xuICAgICAgb3V0W3JdW2NdID0gTWF0aC5taW4oMSwgTWF0aC5oeXBvdChneCwgZ3kpKTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIG91dDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVGdWxsRmVhdHVyZU1hcChncmlkOiBudW1iZXJbXVtdLCBrZXJuZWw6IEtlcm5lbERlZik6IG51bWJlcltdW10ge1xuICBjb25zdCBmbTogbnVtYmVyW11bXSA9IFtdO1xuICBmb3IgKGxldCByID0gMDsgciA8IDY7IHIrKykge1xuICAgIGNvbnN0IHJvdzogbnVtYmVyW10gPSBbXTtcbiAgICBmb3IgKGxldCBjID0gMDsgYyA8IDY7IGMrKykge1xuICAgICAgcm93LnB1c2goY29tcHV0ZURvdFByb2R1Y3QoZ3JpZCwga2VybmVsLCByLCBjKS5ub3JtYWxpemVkKTtcbiAgICB9XG4gICAgZm0ucHVzaChyb3cpO1xuICB9XG4gIHJldHVybiBmbTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVNYXhQb29sQmxvY2soXG4gIGZlYXR1cmVNYXA6IChudW1iZXIgfCBudWxsKVtdW10sXG4gIHByOiBudW1iZXIsXG4gIHBjOiBudW1iZXJcbik6IHsgbWF4VmFsOiBudW1iZXI7IGJlc3RSOiBudW1iZXI7IGJlc3RDOiBudW1iZXIgfSB7XG4gIGxldCBtYXhWYWwgPSAtMTtcbiAgbGV0IGJlc3RSID0gcHIgKiAyO1xuICBsZXQgYmVzdEMgPSBwYyAqIDI7XG4gIGZvciAobGV0IGRyID0gMDsgZHIgPCAyOyBkcisrKSB7XG4gICAgZm9yIChsZXQgZGMgPSAwOyBkYyA8IDI7IGRjKyspIHtcbiAgICAgIGNvbnN0IHIgPSBwciAqIDIgKyBkcjtcbiAgICAgIGNvbnN0IGMgPSBwYyAqIDIgKyBkYztcbiAgICAgIGNvbnN0IHYgPSBmZWF0dXJlTWFwW3JdW2NdID8/IDA7XG4gICAgICBpZiAodiA+IG1heFZhbCkge1xuICAgICAgICBtYXhWYWwgPSB2O1xuICAgICAgICBiZXN0UiA9IHI7XG4gICAgICAgIGJlc3RDID0gYztcbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHsgbWF4VmFsOiBNYXRoLm1heCgwLCBtYXhWYWwpLCBiZXN0UiwgYmVzdEMgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHRyYW5zZm9ybUdyaWQoZ3JpZDogbnVtYmVyW11bXSwgbW9kZTogVHJhbnNmb3JtTW9kZSk6IG51bWJlcltdW10ge1xuICBjb25zdCBuID0gZ3JpZC5sZW5ndGg7XG4gIGNvbnN0IG91dDogbnVtYmVyW11bXSA9IEFycmF5LmZyb20oeyBsZW5ndGg6IG4gfSwgKCkgPT4gQXJyYXkobikuZmlsbCgwKSk7XG4gIGlmIChtb2RlID09PSAnb3JpZ2luYWwnKSB7XG4gICAgcmV0dXJuIGdyaWQubWFwKChyb3cpID0+IFsuLi5yb3ddKTtcbiAgfVxuICBpZiAobW9kZSA9PT0gJ3NoaWZ0UmlnaHQnKSB7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBuOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgbjsgYysrKSB7XG4gICAgICAgIG91dFtyXVtjXSA9IGMgPj0gMSA/IGdyaWRbcl1bYyAtIDFdIDogMDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG91dDtcbiAgfVxuICBpZiAobW9kZSA9PT0gJ3NoaWZ0RG93bicpIHtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IG47IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBuOyBjKyspIHtcbiAgICAgICAgb3V0W3JdW2NdID0gciA+PSAxID8gZ3JpZFtyIC0gMV1bY10gOiAwO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gb3V0O1xuICB9XG4gIC8vIHJvdGF0ZTkwIGNsb2Nrd2lzZVxuICBmb3IgKGxldCByID0gMDsgciA8IG47IHIrKykge1xuICAgIGZvciAobGV0IGMgPSAwOyBjIDwgbjsgYysrKSB7XG4gICAgICBvdXRbY11bbiAtIDEgLSByXSA9IGdyaWRbcl1bY107XG4gICAgfVxuICB9XG4gIHJldHVybiBvdXQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZVRlbXBsYXRlVnNDTk4oXG4gIG9yaWdpbmFsR3JpZDogbnVtYmVyW11bXSxcbiAgdHJhbnNmb3JtZWRHcmlkOiBudW1iZXJbXVtdLFxuICBtb2RlOiBUcmFuc2Zvcm1Nb2RlXG4pOiB7IHRlbXBsYXRlU2NvcmU6IG51bWJlcjsgY25uU2NvcmU6IG51bWJlciB9IHtcbiAgaWYgKG1vZGUgPT09ICdvcmlnaW5hbCcpIHtcbiAgICByZXR1cm4geyB0ZW1wbGF0ZVNjb3JlOiAxMDAsIGNublNjb3JlOiA5OCB9O1xuICB9XG4gIC8vIFJlYWwgcGl4ZWwtYnktcGl4ZWwgdGVtcGxhdGUgc2ltaWxhcml0eSAoMSAtIG1lYW4gYWJzIGRpZmYgb24gYWN0aXZlIHBpeGVscylcbiAgbGV0IGRpZmZTdW0gPSAwO1xuICBsZXQgZW5lcmd5ID0gMDtcbiAgZm9yIChsZXQgciA9IDA7IHIgPCA4OyByKyspIHtcbiAgICBmb3IgKGxldCBjID0gMDsgYyA8IDg7IGMrKykge1xuICAgICAgZGlmZlN1bSArPSBNYXRoLmFicyhvcmlnaW5hbEdyaWRbcl1bY10gLSB0cmFuc2Zvcm1lZEdyaWRbcl1bY10pO1xuICAgICAgZW5lcmd5ICs9IE1hdGgubWF4KG9yaWdpbmFsR3JpZFtyXVtjXSwgdHJhbnNmb3JtZWRHcmlkW3JdW2NdKTtcbiAgICB9XG4gIH1cbiAgY29uc3QgcmF3VGVtcGxhdGUgPSBNYXRoLm1heCgwLjEyLCAxIC0gZGlmZlN1bSAvIE1hdGgubWF4KDEsIGVuZXJneSkpO1xuICAvLyBNYWtlIGJyaXR0bGUgcGl4ZWwgZHJvcCB1bm1pc3Rha2FibHkgY2xlYXIgd2hpbGUgZ3JvdW5kZWQgaW4gcGl4ZWwgZGlmZlxuICBjb25zdCB0ZW1wbGF0ZVNjb3JlID0gTWF0aC5yb3VuZChNYXRoLm1pbig0OCwgcmF3VGVtcGxhdGUgKiA2NSkpO1xuXG4gIC8vIENOTiBmZWF0dXJlIGhpZXJhcmNoeTogcG9vbCBzb3J0ZWQgZWRnZStjb3JuZXIgYWN0aXZhdGlvbnMgYWNyb3NzIGFsbCAzIGtlcm5lbHNcbiAgY29uc3QgZXh0cmFjdFN1bW1hcnkgPSAoZzogbnVtYmVyW11bXSk6IG51bWJlcltdID0+IHtcbiAgICBjb25zdCB2ZWM6IG51bWJlcltdID0gW107XG4gICAgZm9yIChjb25zdCBrSWQgb2YgS0VSTkVMX09SREVSKSB7XG4gICAgICBjb25zdCBmbSA9IGNvbXB1dGVGdWxsRmVhdHVyZU1hcChnLCBLRVJORUxTW2tJZF0pO1xuICAgICAgY29uc3QgcG9vbGVkOiBudW1iZXJbXSA9IFtdO1xuICAgICAgZm9yIChsZXQgcHIgPSAwOyBwciA8IDM7IHByKyspIHtcbiAgICAgICAgZm9yIChsZXQgcGMgPSAwOyBwYyA8IDM7IHBjKyspIHtcbiAgICAgICAgICBwb29sZWQucHVzaChjb21wdXRlTWF4UG9vbEJsb2NrKGZtLCBwciwgcGMpLm1heFZhbCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIC8vIEJhZyBvZiBwb29sZWQgZmVhdHVyZSBzdHJlbmd0aHMgKHRyYW5zbGF0aW9uICYgcm90YXRpb24gdG9sZXJhbnQpXG4gICAgICBwb29sZWQuc29ydCgoYSwgYikgPT4gYiAtIGEpO1xuICAgICAgdmVjLnB1c2goLi4ucG9vbGVkLnNsaWNlKDAsIDUpKTtcbiAgICB9XG4gICAgcmV0dXJuIHZlYztcbiAgfTtcbiAgY29uc3QgdjEgPSBleHRyYWN0U3VtbWFyeShvcmlnaW5hbEdyaWQpO1xuICBjb25zdCB2MiA9IGV4dHJhY3RTdW1tYXJ5KHRyYW5zZm9ybWVkR3JpZCk7XG4gIGxldCBkb3QgPSAwO1xuICBsZXQgbTEgPSAwO1xuICBsZXQgbTIgPSAwO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IHYxLmxlbmd0aDsgaSsrKSB7XG4gICAgZG90ICs9IHYxW2ldICogdjJbaV07XG4gICAgbTEgKz0gdjFbaV0gKiB2MVtpXTtcbiAgICBtMiArPSB2MltpXSAqIHYyW2ldO1xuICB9XG4gIGNvbnN0IGNvc2luZSA9IGRvdCAvIE1hdGgubWF4KDFlLTYsIE1hdGguc3FydChtMSkgKiBNYXRoLnNxcnQobTIpKTtcbiAgY29uc3QgY25uU2NvcmUgPSBNYXRoLnJvdW5kKE1hdGgubWluKDk3LCBNYXRoLm1heCg4NCwgY29zaW5lICogOTYpKSk7XG4gIHJldHVybiB7IHRlbXBsYXRlU2NvcmUsIGNublNjb3JlIH07XG59XG4iLCAiaW1wb3J0IHsgS2VybmVsRGVmLCBMYWJTdGFnZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFJlY3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3BhcmtQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbiAgc2l6ZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFJhZGFyV2F2ZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFJlbmRlclN0YXRlIHtcbiAgc3RhZ2U6IExhYlN0YWdlO1xuICBncmlkOiBudW1iZXJbXVtdOyAvLyA4eDggYWN0aXZlIChwb3NzaWJseSB0cmFuc2Zvcm1lZCBvciBub2lzeSlcbiAgZ3JhZGllbnRNYXA6IG51bWJlcltdW107IC8vIDh4OCBmb3IgRmlsdGVyIEdsYXNzZXNcbiAgY29ycnVwdGVkTWFzazogYm9vbGVhbltdW107IC8vIDh4OCBQaXhlbCBTdG9ybSBjZWxsc1xuICBmZWF0dXJlTWFwOiAobnVtYmVyIHwgbnVsbClbXVtdOyAvLyA2eDZcbiAgcG9vbGVkTWFwOiAobnVtYmVyIHwgbnVsbClbXVtdOyAvLyAzeDNcbiAgcG9vbGVkQmVzdENlbGw6ICh7IHI6IG51bWJlcjsgYzogbnVtYmVyIH0gfCBudWxsKVtdW107IC8vIDN4M1xuICBrZXJuZWw6IEtlcm5lbERlZjtcbiAgY3Vyc29yUm93OiBudW1iZXI7IC8vIDAuLjVcbiAgY3Vyc29yQ29sOiBudW1iZXI7IC8vIDAuLjVcbiAgcG9vbEN1cnNvclJvdzogbnVtYmVyOyAvLyAwLi4yXG4gIHBvb2xDdXJzb3JDb2w6IG51bWJlcjsgLy8gMC4uMlxuICBtYXRjaEZsYXNoOiBudW1iZXI7IC8vIDAuLjEgY3lhbiBuZW9uIGdsb3cgaW50ZW5zaXR5XG4gIGdsYXNzZXNPbjogYm9vbGVhbjtcbiAgc3Rvcm1BY3RpdmU6IGJvb2xlYW47XG4gIGNsZWFuU3dlZXBUYXBzOiBudW1iZXI7XG4gIHRpbWU6IG51bWJlcjtcbiAgcGFydGljbGVzOiBTcGFya1BhcnRpY2xlW107XG4gIHdhdmVzOiBSYWRhcldhdmVbXTtcbiAgaXNUaXRsZURlbW86IGJvb2xlYW47XG4gIG1pc3Npb25UaXRsZTogc3RyaW5nO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIExhYkxheW91dCB7XG4gIGlzUG9ydHJhaXQ6IGJvb2xlYW47XG4gIGlucHV0UmVjdDogUmVjdDtcbiAgaW5wdXRDZWxsOiBudW1iZXI7XG4gIGtlcm5lbFJlY3Q6IFJlY3Q7XG4gIGZlYXR1cmVSZWN0OiBSZWN0O1xuICBmZWF0dXJlQ2VsbDogbnVtYmVyO1xuICBwb29sZWRSZWN0OiBSZWN0IHwgbnVsbDtcbiAgcG9vbGVkQ2VsbDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdSZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHVibGljIGxheW91dDogTGFiTGF5b3V0O1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuXG4gICAgdGhpcy5iZ0ltZyA9IG5ldyBJbWFnZSgpO1xuICAgIHRoaXMuYmdJbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iZ1JlYWR5ID0gdHJ1ZTtcbiAgICB9O1xuICAgIHRoaXMuYmdJbWcuc3JjID0gJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9sYWJfYmcucG5nJztcblxuICAgIHRoaXMubGF5b3V0ID0gdGhpcy5jb21wdXRlTGF5b3V0KDEyODAsIDcyMCwgJ2NvbnZvbHZlJyk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aCB8fCAxMjgwO1xuICAgIHRoaXMuaGVpZ2h0ID0gd2luZG93LmlubmVySGVpZ2h0IHx8IDcyMDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICB9XG5cbiAgY29tcHV0ZUxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlciwgc3RhZ2U6IExhYlN0YWdlKTogTGFiTGF5b3V0IHtcbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gaCA+IHcgKiAxLjA1O1xuICAgIGNvbnN0IGlzU2hvcnQgPSBoIDwgNDYwO1xuICAgIGNvbnN0IHRvcFNhZmUgPSBpc1Nob3J0ID8gNTAgOiBpc1BvcnRyYWl0ID8gMTE2IDogc3RhZ2UgPT09ICd0ZXN0JyA/IDY4IDogNzQ7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9XG4gICAgICBzdGFnZSA9PT0gJ3Rlc3QnXG4gICAgICAgID8gaXNTaG9ydFxuICAgICAgICAgID8gMTg1XG4gICAgICAgICAgOiBpc1BvcnRyYWl0XG4gICAgICAgICAgICA/IDMwNVxuICAgICAgICAgICAgOiAyOTVcbiAgICAgICAgOiBpc1Nob3J0XG4gICAgICAgICAgPyA2NFxuICAgICAgICAgIDogaXNQb3J0cmFpdFxuICAgICAgICAgICAgPyAxNzJcbiAgICAgICAgICAgIDogMTI4O1xuXG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjYwLCB3IC0gMzIpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE4MCwgaCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcbiAgICBjb25zdCBjZW50ZXJYID0gdyAvIDI7XG4gICAgY29uc3QgY2VudGVyWSA9IHRvcFNhZmUgKyBhdmFpbEggLyAyO1xuXG4gICAgaWYgKCFpc1BvcnRyYWl0KSB7XG4gICAgICAvLyBIb3Jpem9udGFsIHBpcGVsaW5lOiBbOHg4IElucHV0XSAtPiBbM3gzIEtlcm5lbF0gLT4gWzZ4NiBGZWF0dXJlXSAoLT4gWzN4MyBQb29sZWRdKVxuICAgICAgY29uc3Qgc2hvd1Bvb2wgPSBzdGFnZSA9PT0gJ3Bvb2wnIHx8IHN0YWdlID09PSAndGVzdCc7XG4gICAgICBjb25zdCBnYXAgPSBNYXRoLm1heCgxNiwgTWF0aC5taW4oMzQsIGF2YWlsVyAqIDAuMDI4KSk7XG4gICAgICBjb25zdCBrZXJuZWxCb3hXID0gc2hvd1Bvb2wgPyAwIDogTWF0aC5taW4oMTEwLCBNYXRoLm1heCg3NiwgYXZhaWxXICogMC4xKSk7XG5cbiAgICAgIC8vIENvbXB1dGUgY2VsbCBzaXplcyBzbyBldmVyeXRoaW5nIGZpdHMgY2xlYW5seVxuICAgICAgY29uc3QgdG90YWxVbml0c1cgPSBzaG93UG9vbCA/IDggKyA2ICsgMy42IDogOCArIDY7XG4gICAgICBjb25zdCB1c2FibGVXID0gYXZhaWxXIC0gZ2FwICogKHNob3dQb29sID8gMi42IDogMi4yKSAtIGtlcm5lbEJveFc7XG4gICAgICBjb25zdCBjZWxsQnlXID0gdXNhYmxlVyAvIHRvdGFsVW5pdHNXO1xuICAgICAgY29uc3QgY2VsbEJ5SCA9IChhdmFpbEggLSA0MikgLyA4O1xuICAgICAgY29uc3QgaW5wdXRDZWxsID0gTWF0aC5tYXgoMTgsIE1hdGgubWluKDUyLCBNYXRoLmZsb29yKE1hdGgubWluKGNlbGxCeVcsIGNlbGxCeUgpKSkpO1xuICAgICAgY29uc3QgaW5wdXRTaXplID0gaW5wdXRDZWxsICogODtcblxuICAgICAgY29uc3QgZmVhdHVyZUNlbGwgPSBNYXRoLm1heCgxNiwgTWF0aC5taW4oNDgsIE1hdGguZmxvb3IoKGlucHV0U2l6ZSAqIDAuOTQpIC8gNikpKTtcbiAgICAgIGNvbnN0IGZlYXR1cmVTaXplID0gZmVhdHVyZUNlbGwgKiA2O1xuXG4gICAgICBjb25zdCBwb29sZWRDZWxsID0gc2hvd1Bvb2wgPyBNYXRoLm1heCgyMiwgTWF0aC5taW4oNTYsIE1hdGguZmxvb3IoKGZlYXR1cmVTaXplICogMC44NSkgLyAzKSkpIDogMDtcbiAgICAgIGNvbnN0IHBvb2xlZFNpemUgPSBwb29sZWRDZWxsICogMztcblxuICAgICAgY29uc3QgdG90YWxXID0gc2hvd1Bvb2xcbiAgICAgICAgPyBpbnB1dFNpemUgKyBnYXAgKyBmZWF0dXJlU2l6ZSArIGdhcCArIHBvb2xlZFNpemVcbiAgICAgICAgOiBpbnB1dFNpemUgKyBnYXAgKyBrZXJuZWxCb3hXICsgZ2FwICsgZmVhdHVyZVNpemU7XG4gICAgICBjb25zdCBzdGFydFggPSBjZW50ZXJYIC0gdG90YWxXIC8gMjtcblxuICAgICAgY29uc3QgaW5wdXRSZWN0OiBSZWN0ID0ge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHN0YXJ0WCksXG4gICAgICAgIHk6IE1hdGgucm91bmQoY2VudGVyWSAtIGlucHV0U2l6ZSAvIDIgKyA4KSxcbiAgICAgICAgdzogaW5wdXRTaXplLFxuICAgICAgICBoOiBpbnB1dFNpemUsXG4gICAgICB9O1xuXG4gICAgICBpZiAoIXNob3dQb29sKSB7XG4gICAgICAgIGNvbnN0IGtlcm5lbFJlY3Q6IFJlY3QgPSB7XG4gICAgICAgICAgeDogTWF0aC5yb3VuZChpbnB1dFJlY3QueCArIGlucHV0U2l6ZSArIGdhcCksXG4gICAgICAgICAgeTogTWF0aC5yb3VuZChjZW50ZXJZIC0ga2VybmVsQm94VyAvIDIgKyA4KSxcbiAgICAgICAgICB3OiBNYXRoLnJvdW5kKGtlcm5lbEJveFcpLFxuICAgICAgICAgIGg6IE1hdGgucm91bmQoa2VybmVsQm94VyksXG4gICAgICAgIH07XG4gICAgICAgIGNvbnN0IGZlYXR1cmVSZWN0OiBSZWN0ID0ge1xuICAgICAgICAgIHg6IE1hdGgucm91bmQoa2VybmVsUmVjdC54ICsga2VybmVsQm94VyArIGdhcCksXG4gICAgICAgICAgeTogTWF0aC5yb3VuZChjZW50ZXJZIC0gZmVhdHVyZVNpemUgLyAyICsgOCksXG4gICAgICAgICAgdzogZmVhdHVyZVNpemUsXG4gICAgICAgICAgaDogZmVhdHVyZVNpemUsXG4gICAgICAgIH07XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgaXNQb3J0cmFpdDogZmFsc2UsXG4gICAgICAgICAgaW5wdXRSZWN0LFxuICAgICAgICAgIGlucHV0Q2VsbCxcbiAgICAgICAgICBrZXJuZWxSZWN0LFxuICAgICAgICAgIGZlYXR1cmVSZWN0LFxuICAgICAgICAgIGZlYXR1cmVDZWxsLFxuICAgICAgICAgIHBvb2xlZFJlY3Q6IG51bGwsXG4gICAgICAgICAgcG9vbGVkQ2VsbDogMCxcbiAgICAgICAgfTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGZlYXR1cmVSZWN0OiBSZWN0ID0ge1xuICAgICAgICAgIHg6IE1hdGgucm91bmQoaW5wdXRSZWN0LnggKyBpbnB1dFNpemUgKyBnYXApLFxuICAgICAgICAgIHk6IE1hdGgucm91bmQoY2VudGVyWSAtIGZlYXR1cmVTaXplIC8gMiArIDgpLFxuICAgICAgICAgIHc6IGZlYXR1cmVTaXplLFxuICAgICAgICAgIGg6IGZlYXR1cmVTaXplLFxuICAgICAgICB9O1xuICAgICAgICBjb25zdCBwb29sZWRSZWN0OiBSZWN0ID0ge1xuICAgICAgICAgIHg6IE1hdGgucm91bmQoZmVhdHVyZVJlY3QueCArIGZlYXR1cmVTaXplICsgZ2FwKSxcbiAgICAgICAgICB5OiBNYXRoLnJvdW5kKGNlbnRlclkgLSBwb29sZWRTaXplIC8gMiArIDgpLFxuICAgICAgICAgIHc6IHBvb2xlZFNpemUsXG4gICAgICAgICAgaDogcG9vbGVkU2l6ZSxcbiAgICAgICAgfTtcbiAgICAgICAgY29uc3Qga2VybmVsUmVjdDogUmVjdCA9IHsgeDogMCwgeTogMCwgdzogMCwgaDogMCB9O1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIGlzUG9ydHJhaXQ6IGZhbHNlLFxuICAgICAgICAgIGlucHV0UmVjdCxcbiAgICAgICAgICBpbnB1dENlbGwsXG4gICAgICAgICAga2VybmVsUmVjdCxcbiAgICAgICAgICBmZWF0dXJlUmVjdCxcbiAgICAgICAgICBmZWF0dXJlQ2VsbCxcbiAgICAgICAgICBwb29sZWRSZWN0LFxuICAgICAgICAgIHBvb2xlZENlbGwsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFBvcnRyYWl0IHN0YWNrZWQgbGF5b3V0OiBUb3AgPSA4eDggSW5wdXQsIEJvdHRvbSA9IDZ4NiBGZWF0dXJlICgrIDN4MyBQb29sZWQgYmVzaWRlIGl0KVxuICAgICAgY29uc3Qgc2hvd1Bvb2wgPSBzdGFnZSA9PT0gJ3Bvb2wnIHx8IHN0YWdlID09PSAndGVzdCc7XG4gICAgICBjb25zdCB2R2FwID0gMzY7XG4gICAgICBjb25zdCBoR2FwID0gMTY7XG4gICAgICBjb25zdCB0b3BIID0gYXZhaWxIICogMC41MjtcbiAgICAgIGNvbnN0IGJvdEggPSBhdmFpbEggKiAwLjQ0O1xuXG4gICAgICBjb25zdCBpbnB1dENlbGwgPSBNYXRoLm1heChcbiAgICAgICAgMTgsXG4gICAgICAgIE1hdGgubWluKDQwLCBNYXRoLmZsb29yKE1hdGgubWluKChhdmFpbFcgLSAxMikgLyA4LCAodG9wSCAtIDI4KSAvIDgpKSlcbiAgICAgICk7XG4gICAgICBjb25zdCBpbnB1dFNpemUgPSBpbnB1dENlbGwgKiA4O1xuICAgICAgY29uc3QgaW5wdXRSZWN0OiBSZWN0ID0ge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKGNlbnRlclggLSBpbnB1dFNpemUgLyAyKSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0b3BTYWZlICsgMjIpLFxuICAgICAgICB3OiBpbnB1dFNpemUsXG4gICAgICAgIGg6IGlucHV0U2l6ZSxcbiAgICAgIH07XG5cbiAgICAgIGNvbnN0IGJvdFkgPSBpbnB1dFJlY3QueSArIGlucHV0U2l6ZSArIHZHYXA7XG4gICAgICBpZiAoIXNob3dQb29sKSB7XG4gICAgICAgIGNvbnN0IGtlcm5lbEJveFcgPSA3NDtcbiAgICAgICAgY29uc3QgZmVhdHVyZUNlbGwgPSBNYXRoLm1heChcbiAgICAgICAgICAxNixcbiAgICAgICAgICBNYXRoLm1pbigzNCwgTWF0aC5mbG9vcihNYXRoLm1pbigoYXZhaWxXIC0ga2VybmVsQm94VyAtIGhHYXApIC8gNiwgKGJvdEggLSAyNCkgLyA2KSkpXG4gICAgICAgICk7XG4gICAgICAgIGNvbnN0IGZlYXR1cmVTaXplID0gZmVhdHVyZUNlbGwgKiA2O1xuICAgICAgICBjb25zdCByb3dXID0ga2VybmVsQm94VyArIGhHYXAgKyBmZWF0dXJlU2l6ZTtcbiAgICAgICAgY29uc3Qgc3RhcnRYID0gY2VudGVyWCAtIHJvd1cgLyAyO1xuICAgICAgICBjb25zdCBrZXJuZWxSZWN0OiBSZWN0ID0ge1xuICAgICAgICAgIHg6IE1hdGgucm91bmQoc3RhcnRYKSxcbiAgICAgICAgICB5OiBNYXRoLnJvdW5kKGJvdFkgKyAoZmVhdHVyZVNpemUgLSBrZXJuZWxCb3hXKSAvIDIpLFxuICAgICAgICAgIHc6IGtlcm5lbEJveFcsXG4gICAgICAgICAgaDoga2VybmVsQm94VyxcbiAgICAgICAgfTtcbiAgICAgICAgY29uc3QgZmVhdHVyZVJlY3Q6IFJlY3QgPSB7XG4gICAgICAgICAgeDogTWF0aC5yb3VuZChrZXJuZWxSZWN0LnggKyBrZXJuZWxCb3hXICsgaEdhcCksXG4gICAgICAgICAgeTogTWF0aC5yb3VuZChib3RZKSxcbiAgICAgICAgICB3OiBmZWF0dXJlU2l6ZSxcbiAgICAgICAgICBoOiBmZWF0dXJlU2l6ZSxcbiAgICAgICAgfTtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBpc1BvcnRyYWl0OiB0cnVlLFxuICAgICAgICAgIGlucHV0UmVjdCxcbiAgICAgICAgICBpbnB1dENlbGwsXG4gICAgICAgICAga2VybmVsUmVjdCxcbiAgICAgICAgICBmZWF0dXJlUmVjdCxcbiAgICAgICAgICBmZWF0dXJlQ2VsbCxcbiAgICAgICAgICBwb29sZWRSZWN0OiBudWxsLFxuICAgICAgICAgIHBvb2xlZENlbGw6IDAsXG4gICAgICAgIH07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBmZWF0dXJlQ2VsbCA9IE1hdGgubWF4KFxuICAgICAgICAgIDE0LFxuICAgICAgICAgIE1hdGgubWluKDI4LCBNYXRoLmZsb29yKE1hdGgubWluKChhdmFpbFcgLSBoR2FwKSAvIDkuOCwgKGJvdEggLSAyNCkgLyA2KSkpXG4gICAgICAgICk7XG4gICAgICAgIGNvbnN0IGZlYXR1cmVTaXplID0gZmVhdHVyZUNlbGwgKiA2O1xuICAgICAgICBjb25zdCBwb29sZWRDZWxsID0gTWF0aC5tYXgoMTgsIE1hdGgubWluKDM0LCBNYXRoLmZsb29yKChmZWF0dXJlU2l6ZSAqIDAuOSkgLyAzKSkpO1xuICAgICAgICBjb25zdCBwb29sZWRTaXplID0gcG9vbGVkQ2VsbCAqIDM7XG4gICAgICAgIGNvbnN0IHJvd1cgPSBmZWF0dXJlU2l6ZSArIGhHYXAgKyBwb29sZWRTaXplO1xuICAgICAgICBjb25zdCBzdGFydFggPSBjZW50ZXJYIC0gcm93VyAvIDI7XG4gICAgICAgIGNvbnN0IGZlYXR1cmVSZWN0OiBSZWN0ID0ge1xuICAgICAgICAgIHg6IE1hdGgucm91bmQoc3RhcnRYKSxcbiAgICAgICAgICB5OiBNYXRoLnJvdW5kKGJvdFkpLFxuICAgICAgICAgIHc6IGZlYXR1cmVTaXplLFxuICAgICAgICAgIGg6IGZlYXR1cmVTaXplLFxuICAgICAgICB9O1xuICAgICAgICBjb25zdCBwb29sZWRSZWN0OiBSZWN0ID0ge1xuICAgICAgICAgIHg6IE1hdGgucm91bmQoZmVhdHVyZVJlY3QueCArIGZlYXR1cmVTaXplICsgaEdhcCksXG4gICAgICAgICAgeTogTWF0aC5yb3VuZChib3RZICsgKGZlYXR1cmVTaXplIC0gcG9vbGVkU2l6ZSkgLyAyKSxcbiAgICAgICAgICB3OiBwb29sZWRTaXplLFxuICAgICAgICAgIGg6IHBvb2xlZFNpemUsXG4gICAgICAgIH07XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgaXNQb3J0cmFpdDogdHJ1ZSxcbiAgICAgICAgICBpbnB1dFJlY3QsXG4gICAgICAgICAgaW5wdXRDZWxsLFxuICAgICAgICAgIGtlcm5lbFJlY3Q6IHsgeDogMCwgeTogMCwgdzogMCwgaDogMCB9LFxuICAgICAgICAgIGZlYXR1cmVSZWN0LFxuICAgICAgICAgIGZlYXR1cmVDZWxsLFxuICAgICAgICAgIHBvb2xlZFJlY3QsXG4gICAgICAgICAgcG9vbGVkQ2VsbCxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBoaXRUZXN0SW5wdXRHcmlkKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogeyByb3c6IG51bWJlcjsgY29sOiBudW1iZXIgfSB8IG51bGwge1xuICAgIGNvbnN0IHIgPSB0aGlzLmxheW91dC5pbnB1dFJlY3Q7XG4gICAgaWYgKGNsaWVudFggPCByLnggfHwgY2xpZW50WCA+IHIueCArIHIudyB8fCBjbGllbnRZIDwgci55IHx8IGNsaWVudFkgPiByLnkgKyByLmgpIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICBjb25zdCBjID0gTWF0aC5mbG9vcigoY2xpZW50WCAtIHIueCkgLyB0aGlzLmxheW91dC5pbnB1dENlbGwpO1xuICAgIGNvbnN0IHJvdyA9IE1hdGguZmxvb3IoKGNsaWVudFkgLSByLnkpIC8gdGhpcy5sYXlvdXQuaW5wdXRDZWxsKTtcbiAgICByZXR1cm4ge1xuICAgICAgcm93OiBNYXRoLm1heCgwLCBNYXRoLm1pbig3LCByb3cpKSxcbiAgICAgIGNvbDogTWF0aC5tYXgoMCwgTWF0aC5taW4oNywgYykpLFxuICAgIH07XG4gIH1cblxuICBoaXRUZXN0RmVhdHVyZU1hcChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IHsgcHI6IG51bWJlcjsgcGM6IG51bWJlciB9IHwgbnVsbCB7XG4gICAgY29uc3QgciA9IHRoaXMubGF5b3V0LmZlYXR1cmVSZWN0O1xuICAgIGlmIChjbGllbnRYIDwgci54IHx8IGNsaWVudFggPiByLnggKyByLncgfHwgY2xpZW50WSA8IHIueSB8fCBjbGllbnRZID4gci55ICsgci5oKSB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gICAgY29uc3QgYyA9IE1hdGguZmxvb3IoKGNsaWVudFggLSByLngpIC8gdGhpcy5sYXlvdXQuZmVhdHVyZUNlbGwpO1xuICAgIGNvbnN0IHJvdyA9IE1hdGguZmxvb3IoKGNsaWVudFkgLSByLnkpIC8gdGhpcy5sYXlvdXQuZmVhdHVyZUNlbGwpO1xuICAgIHJldHVybiB7XG4gICAgICBwcjogTWF0aC5tYXgoMCwgTWF0aC5taW4oMiwgTWF0aC5mbG9vcihyb3cgLyAyKSkpLFxuICAgICAgcGM6IE1hdGgubWF4KDAsIE1hdGgubWluKDIsIE1hdGguZmxvb3IoYyAvIDIpKSksXG4gICAgfTtcbiAgfVxuXG4gIGdldElucHV0Q2VsbENlbnRlcihyb3c6IG51bWJlciwgY29sOiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHsgaW5wdXRSZWN0LCBpbnB1dENlbGwgfSA9IHRoaXMubGF5b3V0O1xuICAgIHJldHVybiB7XG4gICAgICB4OiBpbnB1dFJlY3QueCArIChjb2wgKyAwLjUpICogaW5wdXRDZWxsLFxuICAgICAgeTogaW5wdXRSZWN0LnkgKyAocm93ICsgMC41KSAqIGlucHV0Q2VsbCxcbiAgICB9O1xuICB9XG5cbiAgZ2V0RmVhdHVyZUNlbGxDZW50ZXIocm93OiBudW1iZXIsIGNvbDogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCB7IGZlYXR1cmVSZWN0LCBmZWF0dXJlQ2VsbCB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IGZlYXR1cmVSZWN0LnggKyAoY29sICsgMC41KSAqIGZlYXR1cmVDZWxsLFxuICAgICAgeTogZmVhdHVyZVJlY3QueSArIChyb3cgKyAwLjUpICogZmVhdHVyZUNlbGwsXG4gICAgfTtcbiAgfVxuXG4gIGdldFBvb2xlZENlbGxDZW50ZXIocHI6IG51bWJlciwgcGM6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB8IG51bGwge1xuICAgIGlmICghdGhpcy5sYXlvdXQucG9vbGVkUmVjdCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgeyBwb29sZWRSZWN0LCBwb29sZWRDZWxsIH0gPSB0aGlzLmxheW91dDtcbiAgICByZXR1cm4ge1xuICAgICAgeDogcG9vbGVkUmVjdC54ICsgKHBjICsgMC41KSAqIHBvb2xlZENlbGwsXG4gICAgICB5OiBwb29sZWRSZWN0LnkgKyAocHIgKyAwLjUpICogcG9vbGVkQ2VsbCxcbiAgICB9O1xuICB9XG5cbiAgcmVuZGVyKHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMubGF5b3V0ID0gdGhpcy5jb21wdXRlTGF5b3V0KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0LCBzdGF0ZS5zdGFnZSk7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcblxuICAgIHRoaXMuZHJhd0JhY2tkcm9wKGN0eCwgc3RhdGUudGltZSk7XG4gICAgdGhpcy5kcmF3UGFuZWxGcmFtZShjdHgsIHRoaXMubGF5b3V0LmlucHV0UmVjdCwgYElOUFVUIElNQUdFICg4XHUwMEQ3OCkgXHUyMDIyICR7c3RhdGUubWlzc2lvblRpdGxlLnRvVXBwZXJDYXNlKCl9YCwgJyMyMmQzZWUnKTtcbiAgICB0aGlzLmRyYXdJbnB1dEdyaWQoY3R4LCBzdGF0ZSk7XG5cbiAgICBpZiAodGhpcy5sYXlvdXQua2VybmVsUmVjdC53ID4gMCkge1xuICAgICAgdGhpcy5kcmF3S2VybmVsUGFuZWwoY3R4LCBzdGF0ZSk7XG4gICAgICB0aGlzLmRyYXdDb252b2x1dGlvbkJlYW1zKGN0eCwgc3RhdGUpO1xuICAgIH1cblxuICAgIGNvbnN0IGZtTGFiZWwgPVxuICAgICAgc3RhdGUuc3RhZ2UgPT09ICdwb29sJ1xuICAgICAgICA/ICdGRUFUVVJFIE1BUCAoNlx1MDBENzYpIFx1MjAyMiBUQVAgMlx1MDBENzIgQkxPQ0tTJ1xuICAgICAgICA6IGBGRUFUVVJFIE1BUCAoNlx1MDBENzYpIFx1MjAyMiAke3N0YXRlLmtlcm5lbC5zaG9ydE5hbWUudG9VcHBlckNhc2UoKX1gO1xuICAgIHRoaXMuZHJhd1BhbmVsRnJhbWUoY3R4LCB0aGlzLmxheW91dC5mZWF0dXJlUmVjdCwgZm1MYWJlbCwgc3RhdGUuc3RhZ2UgPT09ICdwb29sJyA/ICcjZjU5ZTBiJyA6ICcjMTRiOGE2Jyk7XG4gICAgdGhpcy5kcmF3RmVhdHVyZU1hcChjdHgsIHN0YXRlKTtcblxuICAgIGlmICh0aGlzLmxheW91dC5wb29sZWRSZWN0KSB7XG4gICAgICB0aGlzLmRyYXdQYW5lbEZyYW1lKGN0eCwgdGhpcy5sYXlvdXQucG9vbGVkUmVjdCwgJ01BWC1QT09MRUQgKDNcdTAwRDczKScsICcjMjJkM2VlJyk7XG4gICAgICB0aGlzLmRyYXdQb29sZWRNYXAoY3R4LCBzdGF0ZSk7XG4gICAgICB0aGlzLmRyYXdQb29saW5nQmVhbXMoY3R4LCBzdGF0ZSk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3V2F2ZXMoY3R4LCBzdGF0ZS53YXZlcyk7XG4gICAgdGhpcy5kcmF3UGFydGljbGVzKGN0eCwgc3RhdGUucGFydGljbGVzKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYWNrZHJvcChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDcxMDFlJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgaWYgKHRoaXMuYmdSZWFkeSkge1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh0aGlzLndpZHRoIC8gdGhpcy5iZ0ltZy53aWR0aCwgdGhpcy5oZWlnaHQgLyB0aGlzLmJnSW1nLmhlaWdodCk7XG4gICAgICBjb25zdCBkdyA9IHRoaXMuYmdJbWcud2lkdGggKiBzY2FsZTtcbiAgICAgIGNvbnN0IGRoID0gdGhpcy5iZ0ltZy5oZWlnaHQgKiBzY2FsZTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNDI7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWcsICh0aGlzLndpZHRoIC0gZHcpIC8gMiwgKHRoaXMuaGVpZ2h0IC0gZGgpIC8gMiwgZHcsIGRoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGRhcmsgcmVhZGFiaWxpdHkgcmFkaWFsIG92ZXJsYXlcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy53aWR0aCAvIDIsXG4gICAgICB0aGlzLmhlaWdodCAvIDIsXG4gICAgICA4MCxcbiAgICAgIHRoaXMud2lkdGggLyAyLFxuICAgICAgdGhpcy5oZWlnaHQgLyAyLFxuICAgICAgTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC43MlxuICAgICk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNywgMTgsIDM0LCAwLjI1KScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDQsIDEwLCAyMCwgMC43OCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gQW5pbWF0ZWQgZmFpbnQgYmx1ZXByaW50IHNjYW5saW5lXG4gICAgY29uc3Qgc2NhblkgPSAoKHRpbWUgKiAzOCkgJSAodGhpcy5oZWlnaHQgKyAxMjApKSAtIDYwO1xuICAgIGNvbnN0IHNjYW5HcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHNjYW5ZIC0gNDAsIDAsIHNjYW5ZICsgNDApO1xuICAgIHNjYW5HcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgzNCwgMjExLCAyMzgsIDApJyk7XG4gICAgc2NhbkdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjA1KScpO1xuICAgIHNjYW5HcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgzNCwgMjExLCAyMzgsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHNjYW5HcmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCBzY2FuWSAtIDQwLCB0aGlzLndpZHRoLCA4MCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYW5lbEZyYW1lKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCByZWN0OiBSZWN0LCBsYWJlbDogc3RyaW5nLCBhY2NlbnQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHBhZCA9IDg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoOCwgMTgsIDM0LCAwLjg2KSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4yNCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCByZWN0LnggLSBwYWQsIHJlY3QueSAtIHBhZCwgcmVjdC53ICsgcGFkICogMiwgcmVjdC5oICsgcGFkICogMiwgMTIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gSGVhZGVyIGxhYmVsIGFib3ZlIHBhbmVsXG4gICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gYWNjZW50O1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdib3R0b20nO1xuICAgIGN0eC5maWxsVGV4dChsYWJlbCwgcmVjdC54IC0gMiwgcmVjdC55IC0gcGFkIC0gNSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0lucHV0R3JpZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyBpbnB1dFJlY3QsIGlucHV0Q2VsbCB9ID0gdGhpcy5sYXlvdXQ7XG5cbiAgICBmb3IgKGxldCByID0gMDsgciA8IDg7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCA4OyBjKyspIHtcbiAgICAgICAgY29uc3QgeCA9IGlucHV0UmVjdC54ICsgYyAqIGlucHV0Q2VsbDtcbiAgICAgICAgY29uc3QgeSA9IGlucHV0UmVjdC55ICsgciAqIGlucHV0Q2VsbDtcbiAgICAgICAgY29uc3QgdmFsID0gc3RhdGUuZ3JpZFtyXVtjXTtcbiAgICAgICAgY29uc3QgY29ycnVwdGVkID0gc3RhdGUuY29ycnVwdGVkTWFza1tyXVtjXTtcblxuICAgICAgICAvLyBCYXNlIHBpeGVsIGx1bWluYW5jZVxuICAgICAgICBjb25zdCBsdW0gPSBNYXRoLnJvdW5kKDE0ICsgdmFsICogMjE1KTtcbiAgICAgICAgY29uc3QgYmx1ZVRpbnQgPSBNYXRoLnJvdW5kKDI4ICsgdmFsICogMjI1KTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGNvcnJ1cHRlZFxuICAgICAgICAgID8gYHJnYigkezE1MCArIE1hdGgucm91bmQoTWF0aC5zaW4oc3RhdGUudGltZSAqIDI0ICsgciAqIDMgKyBjKSAqIDcwKX0sIDMyLCAkezk1ICsgTWF0aC5yb3VuZChNYXRoLmNvcyhzdGF0ZS50aW1lICogMTkgKyBjKSAqIDYwKX0pYFxuICAgICAgICAgIDogYHJnYigke01hdGgucm91bmQobHVtICogMC43Mil9LCAke01hdGgucm91bmQobHVtICogMC45Mil9LCAke2JsdWVUaW50fSlgO1xuICAgICAgICBjdHguZmlsbFJlY3QoeCArIDEsIHkgKyAxLCBpbnB1dENlbGwgLSAyLCBpbnB1dENlbGwgLSAyKTtcblxuICAgICAgICAvLyBGaWx0ZXIgR2xhc3NlcyBlZGdlIGdyYWRpZW50IG92ZXJsYXlcbiAgICAgICAgaWYgKHN0YXRlLmdsYXNzZXNPbiAmJiAhY29ycnVwdGVkKSB7XG4gICAgICAgICAgY29uc3QgZyA9IHN0YXRlLmdyYWRpZW50TWFwW3JdW2NdO1xuICAgICAgICAgIGlmIChnID4gMC4zNSkge1xuICAgICAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDM0LCAyMTEsIDIzOCwgJHtnICogMC4zNH0pYDtcbiAgICAgICAgICAgIGN0eC5maWxsUmVjdCh4ICsgMSwgeSArIDEsIGlucHV0Q2VsbCAtIDIsIGlucHV0Q2VsbCAtIDIpO1xuICAgICAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMTAzLCAyMzIsIDI0OSwgJHtnICogMC44NX0pYDtcbiAgICAgICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICAgICAgICBjdHguc3Ryb2tlUmVjdCh4ICsgMiwgeSArIDIsIGlucHV0Q2VsbCAtIDQsIGlucHV0Q2VsbCAtIDQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIENvcnJ1cHRlZCBub2lzZSBzdGF0aWMgYmFyc1xuICAgICAgICBpZiAoY29ycnVwdGVkKSB7XG4gICAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMjI4LCAyMzAsIDAuNzUpJztcbiAgICAgICAgICBjb25zdCBqaXR0ZXIgPSBNYXRoLnNpbihzdGF0ZS50aW1lICogMzIgKyByICogNSArIGMgKiA3KSAqIDM7XG4gICAgICAgICAgY3R4LmZpbGxSZWN0KHggKyA0LCB5ICsgaW5wdXRDZWxsICogMC4zNSArIGppdHRlciwgaW5wdXRDZWxsIC0gOCwgMyk7XG4gICAgICAgICAgY3R4LmZpbGxSZWN0KHggKyA2LCB5ICsgaW5wdXRDZWxsICogMC42NSAtIGppdHRlciwgaW5wdXRDZWxsIC0gMTIsIDIpO1xuICAgICAgICB9IGVsc2UgaWYgKGlucHV0Q2VsbCA+PSAyOCkge1xuICAgICAgICAgIC8vIENyaXNwIGJyaWdodG5lc3MgbnVtYmVyXG4gICAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSB2YWwgPiAwLjU1ID8gJ3JnYmEoNiwgMTgsIDM0LCAwLjgyKScgOiAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjYyKSc7XG4gICAgICAgICAgY3R4LmZpbGxUZXh0KHZhbC50b0ZpeGVkKDEpLnJlcGxhY2UoJzAuJywgJy4nKSwgeCArIGlucHV0Q2VsbCAvIDIsIHkgKyBpbnB1dENlbGwgLyAyKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDMwLCA1OCwgOTUsIDAuNTUpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICAgIGN0eC5zdHJva2VSZWN0KHggKyAwLjUsIHkgKyAwLjUsIGlucHV0Q2VsbCAtIDEsIGlucHV0Q2VsbCAtIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERyYXcgYW5pbWF0ZWQgM3gzIHNjYW5uaW5nIHdpbmRvdyBkdXJpbmcgY29udm9sdmUgc3RhZ2UgKGFuZCB0aXRsZSBkZW1vKVxuICAgIGlmIChzdGF0ZS5zdGFnZSA9PT0gJ2NvbnZvbHZlJykge1xuICAgICAgY29uc3Qgd3ggPSBpbnB1dFJlY3QueCArIHN0YXRlLmN1cnNvckNvbCAqIGlucHV0Q2VsbDtcbiAgICAgIGNvbnN0IHd5ID0gaW5wdXRSZWN0LnkgKyBzdGF0ZS5jdXJzb3JSb3cgKiBpbnB1dENlbGw7XG4gICAgICBjb25zdCB3cyA9IGlucHV0Q2VsbCAqIDM7XG4gICAgICBjb25zdCBmbGFzaCA9IHN0YXRlLm1hdGNoRmxhc2g7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHN0YXRlLnRpbWUgKiA2KTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIC8vIE5lb24gb3V0ZXIgZ2xvd1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gc3RhdGUuc3Rvcm1BY3RpdmUgPyAnI2ZiNzE4NScgOiAnIzIyZDNlZSc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IHN0YXRlLnN0b3JtQWN0aXZlID8gMTQgOiAxNCArIGZsYXNoICogMjggKyBwdWxzZSAqIDY7XG4gICAgICBjdHguZmlsbFN0eWxlID0gc3RhdGUuc3Rvcm1BY3RpdmVcbiAgICAgICAgPyAncmdiYSgyNTEsIDExMywgMTMzLCAwLjE0KSdcbiAgICAgICAgOiBgcmdiYSgzNCwgMjExLCAyMzgsICR7MC4xMiArIGZsYXNoICogMC4zMn0pYDtcbiAgICAgIGN0eC5maWxsUmVjdCh3eCwgd3ksIHdzLCB3cyk7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLnN0b3JtQWN0aXZlXG4gICAgICAgID8gJyNmYjcxODUnXG4gICAgICAgIDogZmxhc2ggPiAwLjJcbiAgICAgICAgICA/ICcjYTVmM2ZjJ1xuICAgICAgICAgIDogJyMyMmQzZWUnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNSArIGZsYXNoICogMi41O1xuICAgICAgY3R4LnN0cm9rZVJlY3Qod3ggKyAxLCB3eSArIDEsIHdzIC0gMiwgd3MgLSAyKTtcblxuICAgICAgLy8gQ29ybmVyIGJyYWNrZXRzIGZvciBjcmlzcCBzY2ktZmkgc2Nhbm5pbmcgbG9va1xuICAgICAgY29uc3QgYiA9IE1hdGgubWluKDEyLCBpbnB1dENlbGwgKiAwLjM4KTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICBjb25zdCBjb3JuZXJzID0gW1xuICAgICAgICBbd3gsIHd5LCAxLCAxXSxcbiAgICAgICAgW3d4ICsgd3MsIHd5LCAtMSwgMV0sXG4gICAgICAgIFt3eCwgd3kgKyB3cywgMSwgLTFdLFxuICAgICAgICBbd3ggKyB3cywgd3kgKyB3cywgLTEsIC0xXSxcbiAgICAgIF07XG4gICAgICBmb3IgKGNvbnN0IFtjeCwgY3ksIGR4LCBkeV0gb2YgY29ybmVycykge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oY3ggKyBkeCAqIGIsIGN5KTtcbiAgICAgICAgY3R4LmxpbmVUbyhjeCwgY3kpO1xuICAgICAgICBjdHgubGluZVRvKGN4LCBjeSArIGR5ICogYik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cblxuICAgICAgLy8gT3ZlcmxheSBrZXJuZWwgd2VpZ2h0cyBmYWludGx5IGluc2lkZSB0aGUgM3gzIHdpbmRvd1xuICAgICAgaWYgKGlucHV0Q2VsbCA+PSAyNiAmJiAhc3RhdGUuc3Rvcm1BY3RpdmUpIHtcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICAgICAgZm9yIChsZXQga3IgPSAwOyBrciA8IDM7IGtyKyspIHtcbiAgICAgICAgICBmb3IgKGxldCBrYyA9IDA7IGtjIDwgMzsga2MrKykge1xuICAgICAgICAgICAgY29uc3QgdyA9IHN0YXRlLmtlcm5lbC53ZWlnaHRzW2tyXVtrY107XG4gICAgICAgICAgICBpZiAodyA9PT0gMCkgY29udGludWU7XG4gICAgICAgICAgICBjdHguZmlsbFN0eWxlID0gdyA+IDAgPyAnIzY3ZThmOScgOiAnI2ZkYTRhZic7XG4gICAgICAgICAgICBjdHguZmlsbFRleHQoXG4gICAgICAgICAgICAgIHcgPiAwID8gYCske3d9YCA6IGAke3d9YCxcbiAgICAgICAgICAgICAgd3ggKyAoa2MgKyAxKSAqIGlucHV0Q2VsbCAtIDMsXG4gICAgICAgICAgICAgIHd5ICsga3IgKiBpbnB1dENlbGwgKyAyXG4gICAgICAgICAgICApO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdLZXJuZWxQYW5lbChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgciA9IHRoaXMubGF5b3V0Lmtlcm5lbFJlY3Q7XG4gICAgY29uc3QgY2VsbCA9IHIudyAvIDM7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMCwgMjIsIDQyLCAwLjkyKSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHIueCAtIDYsIHIueSAtIDYsIHIudyArIDEyLCByLmggKyAxMiwgMTApO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyM2N2U4ZjknO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgY3R4LmZpbGxUZXh0KCczXHUwMEQ3MyBLRVJORUwnLCByLnggKyByLncgLyAyLCByLnkgLSA5KTtcblxuICAgIGZvciAobGV0IGtyID0gMDsga3IgPCAzOyBrcisrKSB7XG4gICAgICBmb3IgKGxldCBrYyA9IDA7IGtjIDwgMzsga2MrKykge1xuICAgICAgICBjb25zdCB3ID0gc3RhdGUua2VybmVsLndlaWdodHNba3JdW2tjXTtcbiAgICAgICAgY29uc3QgeCA9IHIueCArIGtjICogY2VsbDtcbiAgICAgICAgY29uc3QgeSA9IHIueSArIGtyICogY2VsbDtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICAgICAgdyA+IDBcbiAgICAgICAgICAgID8gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjI1KSdcbiAgICAgICAgICAgIDogdyA8IDBcbiAgICAgICAgICAgICAgPyAncmdiYSgyNTEsIDExMywgMTMzLCAwLjIyKSdcbiAgICAgICAgICAgICAgOiAncmdiYSgzMCwgNDEsIDU5LCAwLjYpJztcbiAgICAgICAgY3R4LmZpbGxSZWN0KHggKyAyLCB5ICsgMiwgY2VsbCAtIDQsIGNlbGwgLSA0KTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4zKSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgICBjdHguc3Ryb2tlUmVjdCh4ICsgMiwgeSArIDIsIGNlbGwgLSA0LCBjZWxsIC0gNCk7XG5cbiAgICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoMTEsIE1hdGguZmxvb3IoY2VsbCAqIDAuNDIpKX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IHcgPiAwID8gJyM2N2U4ZjknIDogdyA8IDAgPyAnI2ZkYTRhZicgOiAnIzk0YTNiOCc7XG4gICAgICAgIGN0eC5maWxsVGV4dCh3ID4gMCA/IGArJHt3fWAgOiBgJHt3fWAsIHggKyBjZWxsIC8gMiwgeSArIGNlbGwgLyAyKTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NvbnZvbHV0aW9uQmVhbXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHsgaW5wdXRSZWN0LCBpbnB1dENlbGwsIGtlcm5lbFJlY3QsIGZlYXR1cmVSZWN0LCBmZWF0dXJlQ2VsbCB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3Qgd3ggPSBpbnB1dFJlY3QueCArIChzdGF0ZS5jdXJzb3JDb2wgKyAxLjUpICogaW5wdXRDZWxsO1xuICAgIGNvbnN0IHd5ID0gaW5wdXRSZWN0LnkgKyAoc3RhdGUuY3Vyc29yUm93ICsgMS41KSAqIGlucHV0Q2VsbDtcbiAgICBjb25zdCBreCA9IGtlcm5lbFJlY3QueCArIGtlcm5lbFJlY3QudyAvIDI7XG4gICAgY29uc3Qga3kgPSBrZXJuZWxSZWN0LnkgKyBrZXJuZWxSZWN0LmggLyAyO1xuICAgIGNvbnN0IGZ4ID0gZmVhdHVyZVJlY3QueCArIChzdGF0ZS5jdXJzb3JDb2wgKyAwLjUpICogZmVhdHVyZUNlbGw7XG4gICAgY29uc3QgZnkgPSBmZWF0dXJlUmVjdC55ICsgKHN0YXRlLmN1cnNvclJvdyArIDAuNSkgKiBmZWF0dXJlQ2VsbDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID1cbiAgICAgIHN0YXRlLm1hdGNoRmxhc2ggPiAwLjJcbiAgICAgICAgPyAncmdiYSgxMDMsIDIzMiwgMjQ5LCAwLjg1KSdcbiAgICAgICAgOiAncmdiYSgzNCwgMjExLCAyMzgsIDAuMzUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41ICsgc3RhdGUubWF0Y2hGbGFzaCAqIDI7XG4gICAgY3R4LnNldExpbmVEYXNoKFs1LCA1XSk7XG4gICAgY3R4LmxpbmVEYXNoT2Zmc2V0ID0gLXN0YXRlLnRpbWUgKiAzNjtcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHd4LCB3eSk7XG4gICAgY3R4LmxpbmVUbyhreCwga3kpO1xuICAgIGN0eC5saW5lVG8oZngsIGZ5KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0ZlYXR1cmVNYXAoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHsgZmVhdHVyZVJlY3QsIGZlYXR1cmVDZWxsIH0gPSB0aGlzLmxheW91dDtcblxuICAgIGZvciAobGV0IHIgPSAwOyByIDwgNjsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IDY7IGMrKykge1xuICAgICAgICBjb25zdCB4ID0gZmVhdHVyZVJlY3QueCArIGMgKiBmZWF0dXJlQ2VsbDtcbiAgICAgICAgY29uc3QgeSA9IGZlYXR1cmVSZWN0LnkgKyByICogZmVhdHVyZUNlbGw7XG4gICAgICAgIGNvbnN0IHZhbCA9IHN0YXRlLmZlYXR1cmVNYXBbcl1bY107XG5cbiAgICAgICAgaWYgKHZhbCA9PT0gbnVsbCkge1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNSwgMjgsIDQ4LCAwLjgpJztcbiAgICAgICAgICBjdHguZmlsbFJlY3QoeCArIDEsIHkgKyAxLCBmZWF0dXJlQ2VsbCAtIDIsIGZlYXR1cmVDZWxsIC0gMik7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gQ3lhbi90ZWFsIGFjdGl2YXRpb24gZ2xvd1xuICAgICAgICAgIGNvbnN0IHN0cm9uZyA9IHZhbCA+PSAwLjQ1O1xuICAgICAgICAgIGNvbnN0IGFscGhhID0gMC4xNCArIHZhbCAqIDAuODY7XG4gICAgICAgICAgY3R4LmZpbGxTdHlsZSA9IHN0cm9uZ1xuICAgICAgICAgICAgPyBgcmdiYSgzNCwgMjExLCAyMzgsICR7YWxwaGF9KWBcbiAgICAgICAgICAgIDogYHJnYmEoMjAsIDE4NCwgMTY2LCAke2FscGhhICogMC43Mn0pYDtcbiAgICAgICAgICBjdHguZmlsbFJlY3QoeCArIDEsIHkgKyAxLCBmZWF0dXJlQ2VsbCAtIDIsIGZlYXR1cmVDZWxsIC0gMik7XG5cbiAgICAgICAgICBpZiAoZmVhdHVyZUNlbGwgPj0gMjQpIHtcbiAgICAgICAgICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgICAgICBjdHguZmlsbFN0eWxlID0gdmFsID4gMC41ID8gJyMwNDEyMjAnIDogJyNjYmQ1ZTEnO1xuICAgICAgICAgICAgY3R4LmZpbGxUZXh0KE1hdGgucm91bmQodmFsICogOSkudG9TdHJpbmcoKSwgeCArIGZlYXR1cmVDZWxsIC8gMiwgeSArIGZlYXR1cmVDZWxsIC8gMik7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzAsIDU4LCA5NSwgMC42NSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgICAgY3R4LnN0cm9rZVJlY3QoeCArIDAuNSwgeSArIDAuNSwgZmVhdHVyZUNlbGwgLSAxLCBmZWF0dXJlQ2VsbCAtIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFjdGl2ZSB0YXJnZXQgY2VsbCBoaWdobGlnaHQgZHVyaW5nIGNvbnZvbHZlXG4gICAgaWYgKHN0YXRlLnN0YWdlID09PSAnY29udm9sdmUnKSB7XG4gICAgICBjb25zdCBmeCA9IGZlYXR1cmVSZWN0LnggKyBzdGF0ZS5jdXJzb3JDb2wgKiBmZWF0dXJlQ2VsbDtcbiAgICAgIGNvbnN0IGZ5ID0gZmVhdHVyZVJlY3QueSArIHN0YXRlLmN1cnNvclJvdyAqIGZlYXR1cmVDZWxsO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLm1hdGNoRmxhc2ggPiAwLjIgPyAnI2ZmZmZmZicgOiAnIzY3ZThmOSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyMyMmQzZWUnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMCArIHN0YXRlLm1hdGNoRmxhc2ggKiAxNjtcbiAgICAgIGN0eC5zdHJva2VSZWN0KGZ4ICsgMSwgZnkgKyAxLCBmZWF0dXJlQ2VsbCAtIDIsIGZlYXR1cmVDZWxsIC0gMik7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDJ4MiBNYXgtUG9vbGluZyBibG9ja3MgZHVyaW5nIHBvb2wgJiB0ZXN0IHN0YWdlc1xuICAgIGlmIChzdGF0ZS5zdGFnZSA9PT0gJ3Bvb2wnIHx8IHN0YXRlLnN0YWdlID09PSAndGVzdCcpIHtcbiAgICAgIGZvciAobGV0IHByID0gMDsgcHIgPCAzOyBwcisrKSB7XG4gICAgICAgIGZvciAobGV0IHBjID0gMDsgcGMgPCAzOyBwYysrKSB7XG4gICAgICAgICAgY29uc3QgYnggPSBmZWF0dXJlUmVjdC54ICsgcGMgKiAyICogZmVhdHVyZUNlbGw7XG4gICAgICAgICAgY29uc3QgYnkgPSBmZWF0dXJlUmVjdC55ICsgcHIgKiAyICogZmVhdHVyZUNlbGw7XG4gICAgICAgICAgY29uc3QgYnMgPSBmZWF0dXJlQ2VsbCAqIDI7XG4gICAgICAgICAgY29uc3QgaXNQb29sZWQgPSBzdGF0ZS5wb29sZWRNYXBbcHJdW3BjXSAhPT0gbnVsbDtcbiAgICAgICAgICBjb25zdCBpc0FjdGl2ZSA9XG4gICAgICAgICAgICBzdGF0ZS5zdGFnZSA9PT0gJ3Bvb2wnICYmIHByID09PSBzdGF0ZS5wb29sQ3Vyc29yUm93ICYmIHBjID09PSBzdGF0ZS5wb29sQ3Vyc29yQ29sO1xuXG4gICAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0FjdGl2ZVxuICAgICAgICAgICAgPyAnI2ZiYmYyNCdcbiAgICAgICAgICAgIDogaXNQb29sZWRcbiAgICAgICAgICAgICAgPyAncmdiYSgzNCwgMjExLCAyMzgsIDAuNjUpJ1xuICAgICAgICAgICAgICA6ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC40NSknO1xuICAgICAgICAgIGN0eC5saW5lV2lkdGggPSBpc0FjdGl2ZSA/IDMgOiAxLjU7XG4gICAgICAgICAgaWYgKGlzQWN0aXZlKSB7XG4gICAgICAgICAgICBjdHguc2hhZG93Q29sb3IgPSAnI2Y1OWUwYic7XG4gICAgICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDE0O1xuICAgICAgICAgIH1cbiAgICAgICAgICBjdHguc3Ryb2tlUmVjdChieCArIDEuNSwgYnkgKyAxLjUsIGJzIC0gMywgYnMgLSAzKTtcblxuICAgICAgICAgIC8vIEhpZ2hsaWdodCB0aGUgd2lubmluZyBtYXggY2VsbCBpbnNpZGUgcG9vbGVkIGJsb2Nrc1xuICAgICAgICAgIGNvbnN0IGJlc3QgPSBzdGF0ZS5wb29sZWRCZXN0Q2VsbFtwcl1bcGNdO1xuICAgICAgICAgIGlmIChiZXN0KSB7XG4gICAgICAgICAgICBjb25zdCBteCA9IGZlYXR1cmVSZWN0LnggKyBiZXN0LmMgKiBmZWF0dXJlQ2VsbDtcbiAgICAgICAgICAgIGNvbnN0IG15ID0gZmVhdHVyZVJlY3QueSArIGJlc3QuciAqIGZlYXR1cmVDZWxsO1xuICAgICAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmZmZmYnO1xuICAgICAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgICAgICBjdHguc3Ryb2tlUmVjdChteCArIDIsIG15ICsgMiwgZmVhdHVyZUNlbGwgLSA0LCBmZWF0dXJlQ2VsbCAtIDQpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UG9vbGVkTWFwKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBwclJlY3QgPSB0aGlzLmxheW91dC5wb29sZWRSZWN0O1xuICAgIGlmICghcHJSZWN0KSByZXR1cm47XG4gICAgY29uc3QgY2VsbCA9IHRoaXMubGF5b3V0LnBvb2xlZENlbGw7XG5cbiAgICBmb3IgKGxldCBwciA9IDA7IHByIDwgMzsgcHIrKykge1xuICAgICAgZm9yIChsZXQgcGMgPSAwOyBwYyA8IDM7IHBjKyspIHtcbiAgICAgICAgY29uc3QgeCA9IHByUmVjdC54ICsgcGMgKiBjZWxsO1xuICAgICAgICBjb25zdCB5ID0gcHJSZWN0LnkgKyBwciAqIGNlbGw7XG4gICAgICAgIGNvbnN0IHZhbCA9IHN0YXRlLnBvb2xlZE1hcFtwcl1bcGNdO1xuXG4gICAgICAgIGlmICh2YWwgPT09IG51bGwpIHtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTUsIDI4LCA0OCwgMC44NSknO1xuICAgICAgICAgIGN0eC5maWxsUmVjdCh4ICsgMiwgeSArIDIsIGNlbGwgLSA0LCBjZWxsIC0gNCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMzQsIDIxMSwgMjM4LCAkezAuMTggKyB2YWwgKiAwLjgyfSlgO1xuICAgICAgICAgIGlmICh2YWwgPj0gMC40NSkge1xuICAgICAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyMyMmQzZWUnO1xuICAgICAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMjtcbiAgICAgICAgICB9XG4gICAgICAgICAgY3R4LmZpbGxSZWN0KHggKyAyLCB5ICsgMiwgY2VsbCAtIDQsIGNlbGwgLSA0KTtcbiAgICAgICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDEzcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSB2YWwgPiAwLjUgPyAnIzA0MTIyMCcgOiAnI2UyZThmMCc7XG4gICAgICAgICAgY3R4LmZpbGxUZXh0KE1hdGgucm91bmQodmFsICogOSkudG9TdHJpbmcoKSwgeCArIGNlbGwgLyAyLCB5ICsgY2VsbCAvIDIpO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgaXNBY3RpdmUgPVxuICAgICAgICAgIHN0YXRlLnN0YWdlID09PSAncG9vbCcgJiYgcHIgPT09IHN0YXRlLnBvb2xDdXJzb3JSb3cgJiYgcGMgPT09IHN0YXRlLnBvb2xDdXJzb3JDb2w7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzQWN0aXZlID8gJyNmYmJmMjQnIDogJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjQ1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSBpc0FjdGl2ZSA/IDIuNSA6IDE7XG4gICAgICAgIGN0eC5zdHJva2VSZWN0KHggKyAxLCB5ICsgMSwgY2VsbCAtIDIsIGNlbGwgLSAyKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdQb29saW5nQmVhbXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGlmIChzdGF0ZS5zdGFnZSAhPT0gJ3Bvb2wnIHx8ICF0aGlzLmxheW91dC5wb29sZWRSZWN0KSByZXR1cm47XG4gICAgY29uc3QgeyBmZWF0dXJlUmVjdCwgZmVhdHVyZUNlbGwsIHBvb2xlZFJlY3QsIHBvb2xlZENlbGwgfSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IGZ4ID0gZmVhdHVyZVJlY3QueCArIChzdGF0ZS5wb29sQ3Vyc29yQ29sICogMiArIDEpICogZmVhdHVyZUNlbGw7XG4gICAgY29uc3QgZnkgPSBmZWF0dXJlUmVjdC55ICsgKHN0YXRlLnBvb2xDdXJzb3JSb3cgKiAyICsgMSkgKiBmZWF0dXJlQ2VsbDtcbiAgICBjb25zdCBweCA9IHBvb2xlZFJlY3QueCArIChzdGF0ZS5wb29sQ3Vyc29yQ29sICsgMC41KSAqIHBvb2xlZENlbGw7XG4gICAgY29uc3QgcHkgPSBwb29sZWRSZWN0LnkgKyAoc3RhdGUucG9vbEN1cnNvclJvdyArIDAuNSkgKiBwb29sZWRDZWxsO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNzIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguc2V0TGluZURhc2goWzUsIDRdKTtcbiAgICBjdHgubGluZURhc2hPZmZzZXQgPSAtc3RhdGUudGltZSAqIDMyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGZ4LCBmeSk7XG4gICAgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3V2F2ZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHdhdmVzOiBSYWRhcldhdmVbXSk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgdyBvZiB3YXZlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gdy5saWZlIC8gdy5tYXhMaWZlKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgzNCwgMjExLCAyMzgsICR7YWxwaGEgKiAwLjl9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMyAqIGFscGhhICsgMTtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjMjJkM2VlJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHcueCwgdy55LCB3LnJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYXJ0aWNsZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHBhcnRpY2xlczogU3BhcmtQYXJ0aWNsZVtdKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwIG9mIHBhcnRpY2xlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gcC5jb2xvcjtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gODtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIHAuc2l6ZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3QoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHI6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgciwgeSk7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5LCB4ICsgdywgeSArIGgsIHIpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSArIGgsIHgsIHkgKyBoLCByKTtcbiAgICBjdHguYXJjVG8oeCwgeSArIGgsIHgsIHksIHIpO1xuICAgIGN0eC5hcmNUbyh4LCB5LCB4ICsgdywgeSwgcik7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgS0VSTkVMUywgTUlTU0lPTlMgfSBmcm9tICcuL2RhdGEvbWlzc2lvbnMnO1xuaW1wb3J0IHtcbiAgRG90UHJvZHVjdFJlc3VsdCxcbiAgR2FtZVB1YmxpY1N0YXRlLFxuICBLZXJuZWxJZCxcbiAgVHJhbnNmb3JtTW9kZSxcbiAgV2l6YXJkQ29udGVudCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlIYW5kbGVycyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uQ29udGludWU6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0S2VybmVsOiAoaWQ6IEtlcm5lbElkKSA9PiB2b2lkO1xuICBvblRvZ2dsZUdsYXNzZXM6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlQXV0b1NjYW46ICgpID0+IHZvaWQ7XG4gIG9uU3RhZ2VOZXh0OiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdFRyYW5zZm9ybTogKG1vZGU6IFRyYW5zZm9ybU1vZGUpID0+IHZvaWQ7XG4gIG9uTmV4dE1pc3Npb246ICgpID0+IHZvaWQ7XG4gIG9uRGlzbWlzc1dpemFyZDogKCkgPT4gdm9pZDtcbiAgb25PcGVuR3VpZGU6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25SZXBsYXk6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBMYWJVSSB7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ29udGludWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbnRpbnVlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWhpbnQnKSE7XG5cbiAgcHJpdmF0ZSBodWRMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGF5ZXInKSE7XG4gIHByaXZhdGUgaHVkTWlzc2lvbk51bSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbWlzc2lvbi1udW0nKSE7XG4gIHByaXZhdGUgaHVkTWlzc2lvbk5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW1pc3Npb24tbmFtZScpITtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgc3RlcENoaXBzID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLnN0ZXAtY2hpcCcpKTtcblxuICBwcml2YXRlIGJ0bkdsYXNzZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsYXNzZXMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBnbGFzc2VzU3RhdGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbGFzc2VzLXN0YXRlJykhO1xuICBwcml2YXRlIGJ0bkhlbHAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhlbHAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdG9ybUJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdG9ybS1iYW5uZXInKSE7XG4gIHByaXZhdGUgc3Rvcm1BY3Rpb25UZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0b3JtLWFjdGlvbi10ZXh0JykhO1xuICBwcml2YXRlIHN0b3JtQ291bnRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdG9ybS1jb3VudGVyJykhO1xuXG4gIHByaXZhdGUgdGVzdFBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rlc3QtcGFuZWwnKSE7XG4gIHByaXZhdGUgdW5sb2NrQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndW5sb2NrLWJhZGdlJykhO1xuICBwcml2YXRlIHRlc3REZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rlc3QtZGVzYycpITtcbiAgcHJpdmF0ZSB0cmFuc2Zvcm1CdG5zID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmJ0bi10cmFuc2Zvcm0nKSk7XG4gIHByaXZhdGUgdGVtcGxhdGVQY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGVtcGxhdGUtcGN0JykhO1xuICBwcml2YXRlIHRlbXBsYXRlQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RlbXBsYXRlLWJhcicpITtcbiAgcHJpdmF0ZSBjbm5QY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY25uLXBjdCcpITtcbiAgcHJpdmF0ZSBjbm5CYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY25uLWJhcicpITtcbiAgcHJpdmF0ZSB0ZXN0SW5zaWdodCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZXN0LWluc2lnaHQnKSE7XG4gIHByaXZhdGUgYnRuTmV4dE1pc3Npb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtbWlzc2lvbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgaHVkQm90dG9tID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1ib3R0b20nKSE7XG4gIHByaXZhdGUgbWF0aEZvcm11bGEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWF0aC1mb3JtdWxhJykhO1xuICBwcml2YXRlIG1hdGhSZXN1bHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWF0aC1yZXN1bHQnKSE7XG4gIHByaXZhdGUga2VybmVsR3JvdXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgna2VybmVsLWdyb3VwJykhO1xuICBwcml2YXRlIGtlcm5lbEJ0bnMgPSBBcnJheS5mcm9tKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuYnRuLWtlcm5lbCcpKTtcbiAgcHJpdmF0ZSBwcm9ncmVzc0xhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Byb2dyZXNzLWxhYmVsJykhO1xuICBwcml2YXRlIHByb2dyZXNzVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Byb2dyZXNzLXZhbCcpITtcbiAgcHJpdmF0ZSBidG5BdXRvU2NhbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYXV0b3NjYW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFnZU5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YWdlLW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHdpemFyZE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpemFyZC1tb2RhbCcpITtcbiAgcHJpdmF0ZSB3aXphcmRLaWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLWtpY2tlcicpITtcbiAgcHJpdmF0ZSB3aXphcmRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aXphcmQtdGl0bGUnKSE7XG4gIHByaXZhdGUgd2l6YXJkQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aXphcmQtYm9keScpITtcbiAgcHJpdmF0ZSB3aXphcmRSZWFsV29ybGQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLXJlYWx3b3JsZCcpITtcbiAgcHJpdmF0ZSB3aXphcmRSd1RleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLXJ3LXRleHQnKSE7XG4gIHByaXZhdGUgYnRuV2l6YXJkT2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXdpemFyZC1vaycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdmljdG9yeU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmljdG9yeS1vdmVybGF5JykhO1xuICBwcml2YXRlIHZpY3RvcnlQYXJ0cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWN0b3J5LXBhcnRzJykhO1xuICBwcml2YXRlIHZpY3RvcnlTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWN0b3J5LXNjb3JlJykhO1xuICBwcml2YXRlIHZpY3RvcnlCZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3RvcnktYmVzdCcpITtcbiAgcHJpdmF0ZSB2aWN0b3J5U3Rvcm1zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3Rvcnktc3Rvcm1zJykhO1xuICBwcml2YXRlIGJ0blJlcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwbGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBpc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKGhhbmRsZXJzOiBVSUhhbmRsZXJzKSB7XG4gICAgaWYgKHRoaXMuaXNUb3VjaCkge1xuICAgICAgdGhpcy50aXRsZUhpbnQudGV4dENvbnRlbnQgPSAnRHJhZyBvciB0YXAgcGl4ZWxzIHRvIHNsaWRlIHRoZSAzXHUwMEQ3MyBmaWx0ZXIgXHUyMDIyIFRhcCAzXHUwMEQ3IHRvIGNsZWFyIFBpeGVsIFN0b3Jtcyc7XG4gICAgICB0aGlzLnN0b3JtQWN0aW9uVGV4dC50ZXh0Q29udGVudCA9ICd0YXAgdGhlIGdyaWQgMyB0aW1lcyBmb3IgQ2xlYW4gU3dlZXAnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0b3JtQWN0aW9uVGV4dC50ZXh0Q29udGVudCA9ICdjbGljayB0aGUgZ3JpZCAob3IgcHJlc3MgU3BhY2UpIDMgdGltZXMgZm9yIENsZWFuIFN3ZWVwJztcbiAgICB9XG5cbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gaGFuZGxlcnMub25TdGFydCgpKTtcbiAgICB0aGlzLmJ0bkNvbnRpbnVlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gaGFuZGxlcnMub25Db250aW51ZSgpKTtcbiAgICB0aGlzLmJ0bkdsYXNzZXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBoYW5kbGVycy5vblRvZ2dsZUdsYXNzZXMoKSk7XG4gICAgdGhpcy5idG5BdXRvU2Nhbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGhhbmRsZXJzLm9uVG9nZ2xlQXV0b1NjYW4oKSk7XG4gICAgdGhpcy5idG5TdGFnZU5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBoYW5kbGVycy5vblN0YWdlTmV4dCgpKTtcbiAgICB0aGlzLmJ0bk5leHRNaXNzaW9uLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gaGFuZGxlcnMub25OZXh0TWlzc2lvbigpKTtcbiAgICB0aGlzLmJ0bldpemFyZE9rLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gaGFuZGxlcnMub25EaXNtaXNzV2l6YXJkKCkpO1xuICAgIHRoaXMuYnRuSGVscC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGhhbmRsZXJzLm9uT3Blbkd1aWRlKCkpO1xuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGhhbmRsZXJzLm9uVG9nZ2xlTXV0ZSgpKTtcbiAgICB0aGlzLmJ0blJlcGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGhhbmRsZXJzLm9uUmVwbGF5KCkpO1xuXG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy5rZXJuZWxCdG5zKSB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGlkID0gYnRuLmRhdGFzZXQua2VybmVsIGFzIEtlcm5lbElkO1xuICAgICAgICBoYW5kbGVycy5vblNlbGVjdEtlcm5lbChpZCk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGJ0biBvZiB0aGlzLnRyYW5zZm9ybUJ0bnMpIHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgbW9kZSA9IGJ0bi5kYXRhc2V0LnRyYW5zZm9ybSBhcyBUcmFuc2Zvcm1Nb2RlO1xuICAgICAgICBoYW5kbGVycy5vblNlbGVjdFRyYW5zZm9ybShtb2RlKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHNldENvbnRpbnVlVmlzaWJsZSh2aXNpYmxlOiBib29sZWFuLCBtaXNzaW9uSW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYnRuQ29udGludWUuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXZpc2libGUpO1xuICAgIGlmICh2aXNpYmxlKSB7XG4gICAgICBjb25zdCBtID0gTUlTU0lPTlNbTWF0aC5taW4obWlzc2lvbkluZGV4LCBNSVNTSU9OUy5sZW5ndGggLSAxKV07XG4gICAgICB0aGlzLmJ0bkNvbnRpbnVlLnRleHRDb250ZW50ID0gYENPTlRJTlVFIExBQiAke20uaW5kZXggKyAxfWA7XG4gICAgfVxuICB9XG5cbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gIH1cblxuICBzaG93V2l6YXJkKGNvbnRlbnQ6IFdpemFyZENvbnRlbnQpOiB2b2lkIHtcbiAgICB0aGlzLndpemFyZEtpY2tlci50ZXh0Q29udGVudCA9IGNvbnRlbnQua2lja2VyO1xuICAgIHRoaXMud2l6YXJkVGl0bGUudGV4dENvbnRlbnQgPSBjb250ZW50LnRpdGxlO1xuICAgIHRoaXMud2l6YXJkQm9keS5pbm5lckhUTUwgPSBjb250ZW50LnBhcmFncmFwaHMubWFwKChwKSA9PiBgPHA+JHtwfTwvcD5gKS5qb2luKCcnKTtcbiAgICBpZiAoY29udGVudC5yZWFsV29ybGQpIHtcbiAgICAgIHRoaXMud2l6YXJkUmVhbFdvcmxkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy53aXphcmRSd1RleHQudGV4dENvbnRlbnQgPSBjb250ZW50LnJlYWxXb3JsZDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53aXphcmRSZWFsV29ybGQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICAgIHRoaXMuYnRuV2l6YXJkT2sudGV4dENvbnRlbnQgPSBjb250ZW50LmJ1dHRvbkxhYmVsO1xuICAgIHRoaXMud2l6YXJkTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBoaWRlV2l6YXJkKCk6IHZvaWQge1xuICAgIHRoaXMud2l6YXJkTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICB1cGRhdGVNYXRoUmVhZG91dChkb3Q6IERvdFByb2R1Y3RSZXN1bHQgfCBudWxsLCBzdGF0ZTogR2FtZVB1YmxpY1N0YXRlKTogdm9pZCB7XG4gICAgaWYgKHN0YXRlLnN0YWdlID09PSAncG9vbCcpIHtcbiAgICAgIHRoaXMubWF0aEZvcm11bGEudGV4dENvbnRlbnQgPSAnMlx1MDBENzIgTWF4LVBvb2xpbmc6IFBpY2tzIHRoZSBoaWdoZXN0IGFjdGl2YXRpb24gaW4gZWFjaCAyXHUwMEQ3MiBzcXVhcmUnO1xuICAgICAgdGhpcy5tYXRoUmVzdWx0LnRleHRDb250ZW50ID0gYCR7c3RhdGUucG9vbGVkQ291bnR9LyR7c3RhdGUudG90YWxQb29sQ2VsbHN9IFBPT0xFRGA7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICghZG90KSB7XG4gICAgICB0aGlzLm1hdGhGb3JtdWxhLnRleHRDb250ZW50ID0gJ1NsaWRlIHRoZSAzXHUwMEQ3MyB3aW5kb3cgYWNyb3NzIHRoZSBJbnB1dCBHcmlkIHRvIHNjYW4gZWRnZXMnO1xuICAgICAgdGhpcy5tYXRoUmVzdWx0LnRleHRDb250ZW50ID0gJ1x1MjAxNCc7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IGsgPSBLRVJORUxTW3N0YXRlLmFjdGl2ZUtlcm5lbF07XG4gICAgdGhpcy5tYXRoRm9ybXVsYS50ZXh0Q29udGVudCA9IGAke2suc2hvcnROYW1lfSAoJHtzdGF0ZS5jdXJzb3JSb3d9LCR7c3RhdGUuY3Vyc29yQ29sfSk6ICR7ZG90LmZvcm11bGFUZXh0fWA7XG4gICAgdGhpcy5tYXRoUmVzdWx0LnRleHRDb250ZW50ID0gZG90LmlzTWF0Y2ggPyAnQ1lBTiBNQVRDSCEnIDogYFN0cmVuZ3RoICR7TWF0aC5yb3VuZChkb3Qubm9ybWFsaXplZCAqIDEwMCl9JWA7XG4gIH1cblxuICBzeW5jKHN0YXRlOiBHYW1lUHVibGljU3RhdGUsIHVubG9ja2VkUGFydHM6IHN0cmluZ1tdLCBzdG9ybXNDbGVhcmVkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBtaXNzaW9uID0gTUlTU0lPTlNbc3RhdGUubWlzc2lvbkluZGV4XTtcblxuICAgIC8vIFNjcmVlbnNcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzdGF0ZS5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMuaHVkTGF5ZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpO1xuICAgIHRoaXMudmljdG9yeU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc3RhdGUuc2NyZWVuICE9PSAnZ2FtZW92ZXInKTtcblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMudmljdG9yeVNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLnNjb3JlKTtcbiAgICAgIHRoaXMudmljdG9yeUJlc3QudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuaGlnaFNjb3JlKTtcbiAgICAgIHRoaXMudmljdG9yeVN0b3Jtcy50ZXh0Q29udGVudCA9IFN0cmluZyhzdG9ybXNDbGVhcmVkKTtcbiAgICAgIHRoaXMudmljdG9yeVBhcnRzLmlubmVySFRNTCA9IHVubG9ja2VkUGFydHNcbiAgICAgICAgLm1hcCgocCkgPT4gYDxzcGFuIGNsYXNzPVwicGFydC1iYWRnZVwiPlx1MjcxMyAke3B9PC9zcGFuPmApXG4gICAgICAgIC5qb2luKCcnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIC8vIFRvcCBiYXJcbiAgICB0aGlzLmh1ZE1pc3Npb25OdW0udGV4dENvbnRlbnQgPSBgTEFCICR7bWlzc2lvbi5pbmRleCArIDF9LyR7TUlTU0lPTlMubGVuZ3RofWA7XG4gICAgdGhpcy5odWRNaXNzaW9uTmFtZS50ZXh0Q29udGVudCA9IG1pc3Npb24udGl0bGU7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5zY29yZSk7XG5cbiAgICAvLyBTdGFnZSBzdGVwcGVyXG4gICAgY29uc3Qgc3RhZ2VJZHggPSBzdGF0ZS5zdGFnZSA9PT0gJ2NvbnZvbHZlJyA/IDAgOiBzdGF0ZS5zdGFnZSA9PT0gJ3Bvb2wnID8gMSA6IDI7XG4gICAgdGhpcy5zdGVwQ2hpcHMuZm9yRWFjaCgoY2hpcCwgaWR4KSA9PiB7XG4gICAgICBjaGlwLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGlkeCA9PT0gc3RhZ2VJZHgpO1xuICAgICAgY2hpcC5jbGFzc0xpc3QudG9nZ2xlKCdkb25lJywgaWR4IDwgc3RhZ2VJZHgpO1xuICAgIH0pO1xuXG4gICAgLy8gR2xhc3NlcyBnZWFyIGJ1dHRvblxuICAgIHRoaXMuYnRuR2xhc3Nlcy5jbGFzc0xpc3QudG9nZ2xlKCdlcXVpcHBlZCcsIHN0YXRlLmdsYXNzZXNPbik7XG4gICAgdGhpcy5nbGFzc2VzU3RhdGVFbC50ZXh0Q29udGVudCA9IHN0YXRlLmdsYXNzZXNPbiA/ICdPTicgOiAnT0ZGJztcblxuICAgIC8vIFBpeGVsIFN0b3JtIGJhbm5lclxuICAgIHRoaXMuc3Rvcm1CYW5uZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXN0YXRlLnN0b3JtQWN0aXZlKTtcbiAgICBpZiAoc3RhdGUuc3Rvcm1BY3RpdmUpIHtcbiAgICAgIHRoaXMuc3Rvcm1Db3VudGVyLnRleHRDb250ZW50ID0gYCR7c3RhdGUuY2xlYW5Td2VlcFRhcHN9IC8gM2A7XG4gICAgfVxuXG4gICAgLy8gQm90dG9tIGRvY2sgdnMgVGVzdCBwYW5lbFxuICAgIGNvbnN0IGluVGVzdCA9IHN0YXRlLnN0YWdlID09PSAndGVzdCc7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgaW5UZXN0KTtcbiAgICB0aGlzLnRlc3RQYW5lbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaW5UZXN0KTtcblxuICAgIGlmICghaW5UZXN0KSB7XG4gICAgICAvLyBLZXJuZWxzIG9ubHkgc2VsZWN0YWJsZSBpbiBjb252b2x2ZSBzdGFnZVxuICAgICAgdGhpcy5rZXJuZWxHcm91cC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzdGF0ZS5zdGFnZSAhPT0gJ2NvbnZvbHZlJyk7XG4gICAgICBmb3IgKGNvbnN0IGJ0biBvZiB0aGlzLmtlcm5lbEJ0bnMpIHtcbiAgICAgICAgY29uc3QgaWQgPSBidG4uZGF0YXNldC5rZXJuZWwgYXMgS2VybmVsSWQ7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBpZCA9PT0gc3RhdGUuYWN0aXZlS2VybmVsKTtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3JlY29tbWVuZGVkJywgaWQgPT09IG1pc3Npb24udGFyZ2V0S2VybmVsKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHN0YXRlLnN0YWdlID09PSAnY29udm9sdmUnKSB7XG4gICAgICAgIHRoaXMucHJvZ3Jlc3NMYWJlbC50ZXh0Q29udGVudCA9ICdTY2FubmVkJztcbiAgICAgICAgdGhpcy5wcm9ncmVzc1ZhbC50ZXh0Q29udGVudCA9IGAke3N0YXRlLnNjYW5uZWRDb3VudH0gLyAke3N0YXRlLnRvdGFsQ2VsbHN9YDtcbiAgICAgICAgdGhpcy5idG5BdXRvU2Nhbi50ZXh0Q29udGVudCA9IHN0YXRlLmF1dG9TY2FubmluZyA/ICdQQVVTRSBTQ0FOJyA6ICdBVVRPLVNDQU4nO1xuICAgICAgICB0aGlzLmJ0bkF1dG9TY2FuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHN0YXRlLmF1dG9TY2FubmluZyk7XG4gICAgICAgIGNvbnN0IHJlYWR5ID0gc3RhdGUuc2Nhbm5lZENvdW50ID49IHN0YXRlLnRvdGFsQ2VsbHMgJiYgIXN0YXRlLnN0b3JtQWN0aXZlO1xuICAgICAgICB0aGlzLmJ0blN0YWdlTmV4dC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhcmVhZHkpO1xuICAgICAgICB0aGlzLmJ0blN0YWdlTmV4dC50ZXh0Q29udGVudCA9ICdHTyBUTyBNQVgtUE9PTCBcdTIwM0EnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5wcm9ncmVzc0xhYmVsLnRleHRDb250ZW50ID0gJ1Bvb2xlZCc7XG4gICAgICAgIHRoaXMucHJvZ3Jlc3NWYWwudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5wb29sZWRDb3VudH0gLyAke3N0YXRlLnRvdGFsUG9vbENlbGxzfWA7XG4gICAgICAgIHRoaXMuYnRuQXV0b1NjYW4udGV4dENvbnRlbnQgPSBzdGF0ZS5hdXRvU2Nhbm5pbmcgPyAnUEFVU0UgUE9PTCcgOiAnQVVUTy1QT09MJztcbiAgICAgICAgdGhpcy5idG5BdXRvU2Nhbi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzdGF0ZS5hdXRvU2Nhbm5pbmcpO1xuICAgICAgICBjb25zdCByZWFkeSA9IHN0YXRlLnBvb2xlZENvdW50ID49IHN0YXRlLnRvdGFsUG9vbENlbGxzO1xuICAgICAgICB0aGlzLmJ0blN0YWdlTmV4dC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhcmVhZHkpO1xuICAgICAgICB0aGlzLmJ0blN0YWdlTmV4dC50ZXh0Q29udGVudCA9ICdURVNUIFNISUZUICYgUk9UQVRFIFx1MjAzQSc7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFN0YWdlIDMgVGVzdCBQYW5lbFxuICAgICAgdGhpcy51bmxvY2tCYWRnZS50ZXh0Q29udGVudCA9IGBVTkxPQ0tFRDogJHttaXNzaW9uLnVubG9ja2VkUGFydC50b1VwcGVyQ2FzZSgpfWA7XG4gICAgICB0aGlzLnRlc3REZXNjLnRleHRDb250ZW50ID0gbWlzc2lvbi5yZWFsV29ybGRDb250ZXh0O1xuICAgICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy50cmFuc2Zvcm1CdG5zKSB7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBidG4uZGF0YXNldC50cmFuc2Zvcm0gPT09IHN0YXRlLnRyYW5zZm9ybU1vZGUpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBicm9rZW4gPSBzdGF0ZS50ZW1wbGF0ZVNjb3JlIDwgNjA7XG4gICAgICB0aGlzLnRlbXBsYXRlUGN0LnRleHRDb250ZW50ID0gYnJva2VuXG4gICAgICAgID8gYCR7c3RhdGUudGVtcGxhdGVTY29yZX0lIEJST0tFTiFgXG4gICAgICAgIDogYCR7c3RhdGUudGVtcGxhdGVTY29yZX0lIE1BVENIYDtcbiAgICAgIHRoaXMudGVtcGxhdGVQY3QuY2xhc3NOYW1lID0gYnJva2VuID8gJ3BjdC1mYWlsJyA6ICdwY3QtZ29vZCc7XG4gICAgICB0aGlzLnRlbXBsYXRlQmFyLnN0eWxlLndpZHRoID0gYCR7c3RhdGUudGVtcGxhdGVTY29yZX0lYDtcbiAgICAgIHRoaXMudGVtcGxhdGVCYXIuY2xhc3NMaXN0LnRvZ2dsZSgnYnJva2VuJywgYnJva2VuKTtcblxuICAgICAgdGhpcy5jbm5QY3QudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5jbm5TY29yZX0lIE1BVENIIWA7XG4gICAgICB0aGlzLmNubkJhci5zdHlsZS53aWR0aCA9IGAke3N0YXRlLmNublNjb3JlfSVgO1xuXG4gICAgICBpZiAoc3RhdGUudHJhbnNmb3JtTW9kZSA9PT0gJ29yaWdpbmFsJykge1xuICAgICAgICB0aGlzLnRlc3RJbnNpZ2h0LnRleHRDb250ZW50ID0gJ1RhcCBcIlNoaWZ0IFx1MjE5MlwiLCBcIlNoaWZ0IFx1MjE5M1wiLCBvciBcIlJvdGF0ZSA5MFx1MDBCMFwiIHRvIHNlZSBob3cgQ05OcyBiZWF0IHBpeGVsIHRlbXBsYXRlcyEnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50ZXN0SW5zaWdodC50ZXh0Q29udGVudCA9XG4gICAgICAgICAgJ1BpeGVsIHRlbXBsYXRlIGJyb2tlIHdoZW4gcGl4ZWxzIG1vdmVkXHUyMDE0YnV0IHlvdXIgQ05OIHBvb2xlZCBmZWF0dXJlcyBzdGlsbCByZWNvZ25pemUgdGhlIG9iamVjdCEnO1xuICAgICAgfVxuICAgICAgdGhpcy5idG5OZXh0TWlzc2lvbi50ZXh0Q29udGVudCA9XG4gICAgICAgIHN0YXRlLm1pc3Npb25JbmRleCA8IE1JU1NJT05TLmxlbmd0aCAtIDEgPyAnTkVYVCBNSVNTSU9OIFx1MjAzQScgOiAnRklOSVNIIExBQiBcdTIwM0EnO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHtcbiAgY29tcHV0ZURvdFByb2R1Y3QsXG4gIGNvbXB1dGVFZGdlR3JhZGllbnRNYXAsXG4gIGNvbXB1dGVGdWxsRmVhdHVyZU1hcCxcbiAgY29tcHV0ZU1heFBvb2xCbG9jayxcbiAgZXZhbHVhdGVUZW1wbGF0ZVZzQ05OLFxuICBLRVJORUxTLFxuICBNSVNTSU9OUyxcbiAgdHJhbnNmb3JtR3JpZCxcbiAgV0laQVJEUyxcbn0gZnJvbSAnLi9kYXRhL21pc3Npb25zJztcbmltcG9ydCB7IExhYlJlbmRlcmVyLCBSYWRhcldhdmUsIFNwYXJrUGFydGljbGUgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7XG4gIERvdFByb2R1Y3RSZXN1bHQsXG4gIEdhbWVIYW5kbGUsXG4gIEdhbWVQdWJsaWNTdGF0ZSxcbiAgS2VybmVsSWQsXG4gIExhYlN0YWdlLFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuU3RhdGUsXG4gIFRyYW5zZm9ybU1vZGUsXG4gIFdpemFyZENvbmNlcHRJZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBMYWJVSSB9IGZyb20gJy4vdWknO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIG1pc3Npb25JbmRleDogMCxcbiAgdW5sb2NrZWRQYXJ0czogW10sXG4gIHNlZW5XaXphcmRzOiBbXSxcbiAgc3Rvcm1zQ2xlYXJlZDogMCxcbn07XG5cbmV4cG9ydCBjbGFzcyBLZXJuZWxWaXNpb25HYW1lIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlbmRlcmVyOiBMYWJSZW5kZXJlcjtcbiAgcHJpdmF0ZSB1aTogTGFiVUk7XG4gIHByaXZhdGUgYXVkaW86IExhYkF1ZGlvO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGxhc3RUaW1lc3RhbXAgPSAwO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuXG4gIC8vIE1pc3Npb24gJiBDTk4gc3RhdGVcbiAgcHJpdmF0ZSBtaXNzaW9uSW5kZXggPSAwO1xuICBwcml2YXRlIHN0YWdlOiBMYWJTdGFnZSA9ICdjb252b2x2ZSc7XG4gIHByaXZhdGUgYWN0aXZlS2VybmVsOiBLZXJuZWxJZCA9ICdjb3JuZXInO1xuICBwcml2YXRlIGN1cnNvclJvdyA9IDA7XG4gIHByaXZhdGUgY3Vyc29yQ29sID0gMDtcbiAgcHJpdmF0ZSBwb29sQ3Vyc29yUm93ID0gMDtcbiAgcHJpdmF0ZSBwb29sQ3Vyc29yQ29sID0gMDtcbiAgcHJpdmF0ZSBhY3RpdmVHcmlkOiBudW1iZXJbXVtdID0gW107XG4gIHByaXZhdGUgZ3JhZGllbnRNYXA6IG51bWJlcltdW10gPSBbXTtcbiAgcHJpdmF0ZSBjb3JydXB0ZWRNYXNrOiBib29sZWFuW11bXSA9IFtdO1xuICBwcml2YXRlIGZlYXR1cmVNYXA6IChudW1iZXIgfCBudWxsKVtdW10gPSBbXTtcbiAgcHJpdmF0ZSBwb29sZWRNYXA6IChudW1iZXIgfCBudWxsKVtdW10gPSBbXTtcbiAgcHJpdmF0ZSBwb29sZWRCZXN0Q2VsbDogKHsgcjogbnVtYmVyOyBjOiBudW1iZXIgfSB8IG51bGwpW11bXSA9IFtdO1xuXG4gIHByaXZhdGUgc2Nhbm5lZENvdW50ID0gMDtcbiAgcHJpdmF0ZSBwb29sZWRDb3VudCA9IDA7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGhpZ2hTY29yZSA9IDA7XG4gIHByaXZhdGUgZ2xhc3Nlc09uID0gZmFsc2U7XG4gIHByaXZhdGUgc3Rvcm1BY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzdG9ybVRyaWdnZXJlZFRoaXNNaXNzaW9uID0gZmFsc2U7XG4gIHByaXZhdGUgY2xlYW5Td2VlcFRhcHMgPSAwO1xuICBwcml2YXRlIHN0b3Jtc0NsZWFyZWQgPSAwO1xuXG4gIHByaXZhdGUgYXV0b1NjYW5uaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgYXV0b1NjYW5UaW1lciA9IDA7XG4gIHByaXZhdGUgbWF0Y2hGbGFzaCA9IDA7XG4gIHByaXZhdGUgbGFzdERvdDogRG90UHJvZHVjdFJlc3VsdCB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgdHJhbnNmb3JtTW9kZTogVHJhbnNmb3JtTW9kZSA9ICdvcmlnaW5hbCc7XG4gIHByaXZhdGUgdGVtcGxhdGVTY29yZSA9IDEwMDtcbiAgcHJpdmF0ZSBjbm5TY29yZSA9IDk4O1xuXG4gIHByaXZhdGUgd2l6YXJkT3BlbjogV2l6YXJkQ29uY2VwdElkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2VlbldpemFyZHMgPSBuZXcgU2V0PFdpemFyZENvbmNlcHRJZD4oKTtcbiAgcHJpdmF0ZSB1bmxvY2tlZFBhcnRzOiBzdHJpbmdbXSA9IFtdO1xuXG4gIHByaXZhdGUgcGFydGljbGVzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSB3YXZlczogUmFkYXJXYXZlW10gPSBbXTtcbiAgcHJpdmF0ZSBpc1BvaW50ZXJEb3duID0gZmFsc2U7XG4gIHByaXZhdGUgZ2FtZXBhZENvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSB0aXRsZURlbW9UaW1lciA9IDA7XG4gIHByaXZhdGUgdW5zdWJzY3JpYmVBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgTGFiUmVuZGVyZXIoY2FudmFzKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG5cbiAgICB0aGlzLnVpID0gbmV3IExhYlVJKHtcbiAgICAgIG9uU3RhcnQ6ICgpID0+IHRoaXMuc3RhcnROZXdSdW4oKSxcbiAgICAgIG9uQ29udGludWU6ICgpID0+IHRoaXMuY29udGludWVSdW4oKSxcbiAgICAgIG9uU2VsZWN0S2VybmVsOiAoaWQpID0+IHRoaXMuc2VsZWN0S2VybmVsKGlkKSxcbiAgICAgIG9uVG9nZ2xlR2xhc3NlczogKCkgPT4gdGhpcy50b2dnbGVHbGFzc2VzKCksXG4gICAgICBvblRvZ2dsZUF1dG9TY2FuOiAoKSA9PiB0aGlzLnRvZ2dsZUF1dG9TY2FuKCksXG4gICAgICBvblN0YWdlTmV4dDogKCkgPT4gdGhpcy5hZHZhbmNlU3RhZ2UoKSxcbiAgICAgIG9uU2VsZWN0VHJhbnNmb3JtOiAobW9kZSkgPT4gdGhpcy5zZXRUcmFuc2Zvcm0obW9kZSksXG4gICAgICBvbk5leHRNaXNzaW9uOiAoKSA9PiB0aGlzLmFkdmFuY2VNaXNzaW9uKCksXG4gICAgICBvbkRpc21pc3NXaXphcmQ6ICgpID0+IHRoaXMuZGlzbWlzc1dpemFyZCgpLFxuICAgICAgb25PcGVuR3VpZGU6ICgpID0+IHRoaXMub3BlbkN1cnJlbnRHdWlkZSgpLFxuICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB0aGlzLnRvZ2dsZU11dGUoKSxcbiAgICAgIG9uUmVwbGF5OiAoKSA9PiB0aGlzLnN0YXJ0TmV3UnVuKCksXG4gICAgfSk7XG5cbiAgICB0aGlzLmxvYWRNaXNzaW9uKDAsIHRydWUpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMuaHlkcmF0ZVNhdmUoKTtcbiAgICB0aGlzLmF1ZGlvLmluaXQoKTtcbiAgICB0aGlzLnVpLnNldE11dGVkKHRoaXMuYXVkaW8uaXNNdXRlZCgpKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICAgIHRoaXMuc3RhcnRMb29wKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oJ2t2bF9zYXZlX3YxJywgREVGQVVMVF9TQVZFKTtcbiAgICBjb25zdCBtZXJnZWQ6IFNhdmVEYXRhID0ge1xuICAgICAgLi4uREVGQVVMVF9TQVZFLFxuICAgICAgLi4uKHJhdyAmJiB0eXBlb2YgcmF3ID09PSAnb2JqZWN0JyA/IHJhdyA6IHt9KSxcbiAgICB9O1xuICAgIHRoaXMuaGlnaFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKG1lcmdlZC5oaWdoU2NvcmUpID8gbWVyZ2VkLmhpZ2hTY29yZSA6IDA7XG4gICAgdGhpcy5zdG9ybXNDbGVhcmVkID0gTnVtYmVyLmlzRmluaXRlKG1lcmdlZC5zdG9ybXNDbGVhcmVkKSA/IG1lcmdlZC5zdG9ybXNDbGVhcmVkIDogMDtcbiAgICB0aGlzLnVubG9ja2VkUGFydHMgPSBBcnJheS5pc0FycmF5KG1lcmdlZC51bmxvY2tlZFBhcnRzKSA/IFsuLi5tZXJnZWQudW5sb2NrZWRQYXJ0c10gOiBbXTtcbiAgICBpZiAoQXJyYXkuaXNBcnJheShtZXJnZWQuc2VlbldpemFyZHMpKSB7XG4gICAgICBtZXJnZWQuc2VlbldpemFyZHMuZm9yRWFjaCgodykgPT4gdGhpcy5zZWVuV2l6YXJkcy5hZGQodykpO1xuICAgIH1cbiAgICBjb25zdCBzYXZlZE1pc3Npb24gPVxuICAgICAgTnVtYmVyLmlzRmluaXRlKG1lcmdlZC5taXNzaW9uSW5kZXgpICYmXG4gICAgICBtZXJnZWQubWlzc2lvbkluZGV4ID4gMCAmJlxuICAgICAgbWVyZ2VkLm1pc3Npb25JbmRleCA8IE1JU1NJT05TLmxlbmd0aFxuICAgICAgICA/IG1lcmdlZC5taXNzaW9uSW5kZXhcbiAgICAgICAgOiAwO1xuICAgIHRoaXMudWkuc2V0Q29udGludWVWaXNpYmxlKHNhdmVkTWlzc2lvbiA+IDAsIHNhdmVkTWlzc2lvbik7XG5cbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSByZWdpc3RlckF1dG9TYXZlKCgpID0+IHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKSwge1xuICAgICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAgICBrZXk6ICdrdmxfc2F2ZV92MScsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2F2ZVNuYXBzaG90KCk6IFNhdmVEYXRhIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgbWlzc2lvbkluZGV4OiB0aGlzLm1pc3Npb25JbmRleCxcbiAgICAgIHVubG9ja2VkUGFydHM6IFsuLi50aGlzLnVubG9ja2VkUGFydHNdLFxuICAgICAgc2VlbldpemFyZHM6IEFycmF5LmZyb20odGhpcy5zZWVuV2l6YXJkcyksXG4gICAgICBzdG9ybXNDbGVhcmVkOiB0aGlzLnN0b3Jtc0NsZWFyZWQsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFByb2dyZXNzKCk6IHZvaWQge1xuICAgIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdrdmxfc2F2ZV92MScsIHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMucmVuZGVyZXIucmVzaXplKCkpO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy53aXphcmRPcGVuKSByZXR1cm47XG4gICAgICB0aGlzLmlzUG9pbnRlckRvd24gPSB0cnVlO1xuICAgICAgdGhpcy5oYW5kbGVQb2ludGVyQXQoZS5jbGllbnRYLCBlLmNsaWVudFksIHRydWUpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc1BvaW50ZXJEb3duIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy53aXphcmRPcGVuKSByZXR1cm47XG4gICAgICB0aGlzLmhhbmRsZVBvaW50ZXJBdChlLmNsaWVudFgsIGUuY2xpZW50WSwgZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsICgpID0+IHtcbiAgICAgIHRoaXMuaXNQb2ludGVyRG93biA9IGZhbHNlO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMud2l6YXJkT3BlbiAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJyB8fCBlLmtleSA9PT0gJ0VzY2FwZScpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5kaXNtaXNzV2l6YXJkKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmIChlLmtleSA9PT0gJ2cnIHx8IGUua2V5ID09PSAnRycpIHtcbiAgICAgICAgdGhpcy50b2dnbGVHbGFzc2VzKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChlLmtleSA9PT0gJyAnICYmIHRoaXMuc3Rvcm1BY3RpdmUpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmNsZWFuU3dlZXBUYXAoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUua2V5ID09PSAnMScpIHRoaXMuc2VsZWN0S2VybmVsKCdjb3JuZXInKTtcbiAgICAgIGlmIChlLmtleSA9PT0gJzInKSB0aGlzLnNlbGVjdEtlcm5lbCgnaG9yaXpvbnRhbCcpO1xuICAgICAgaWYgKGUua2V5ID09PSAnMycpIHRoaXMuc2VsZWN0S2VybmVsKCd2ZXJ0aWNhbCcpO1xuXG4gICAgICBsZXQgZHIgPSAwO1xuICAgICAgbGV0IGRjID0gMDtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAndycgfHwgZS5rZXkgPT09ICdXJykgZHIgPSAtMTtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93RG93bicgfHwgZS5rZXkgPT09ICdzJyB8fCBlLmtleSA9PT0gJ1MnKSBkciA9IDE7XG4gICAgICBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGUua2V5ID09PSAnYScgfHwgZS5rZXkgPT09ICdBJykgZGMgPSAtMTtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykgZGMgPSAxO1xuICAgICAgaWYgKGRyICE9PSAwIHx8IGRjICE9PSAwKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLm1vdmVDdXJzb3JCeShkciwgZGMpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQb2ludGVyQXQoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIsIGlzRG93bjogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YWdlID09PSAnY29udm9sdmUnKSB7XG4gICAgICBjb25zdCBoaXQgPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3RJbnB1dEdyaWQoY2xpZW50WCwgY2xpZW50WSk7XG4gICAgICBpZiAoIWhpdCkgcmV0dXJuO1xuXG4gICAgICBpZiAodGhpcy5zdG9ybUFjdGl2ZSkge1xuICAgICAgICBpZiAoaXNEb3duKSB7XG4gICAgICAgICAgdGhpcy5jbGVhblN3ZWVwVGFwKGNsaWVudFgsIGNsaWVudFkpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gTWFwIHRhcHBlZCBwaXhlbCB0byB0aGUgY2VudGVyZWQgM3gzIHdpbmRvdyB0b3AtbGVmdCAoY2xhbXBlZCAwLi41KVxuICAgICAgY29uc3Qgb3V0UiA9IE1hdGgubWF4KDAsIE1hdGgubWluKDUsIGhpdC5yb3cgLSAxKSk7XG4gICAgICBjb25zdCBvdXRDID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oNSwgaGl0LmNvbCAtIDEpKTtcbiAgICAgIGlmIChpc0Rvd24gfHwgb3V0UiAhPT0gdGhpcy5jdXJzb3JSb3cgfHwgb3V0QyAhPT0gdGhpcy5jdXJzb3JDb2wpIHtcbiAgICAgICAgdGhpcy5hdXRvU2Nhbm5pbmcgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5zY2FuQXQob3V0Uiwgb3V0Qyk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YWdlID09PSAncG9vbCcpIHtcbiAgICAgIGNvbnN0IGhpdCA9IHRoaXMucmVuZGVyZXIuaGl0VGVzdEZlYXR1cmVNYXAoY2xpZW50WCwgY2xpZW50WSk7XG4gICAgICBpZiAoIWhpdCkgcmV0dXJuO1xuICAgICAgaWYgKGlzRG93biB8fCBoaXQucHIgIT09IHRoaXMucG9vbEN1cnNvclJvdyB8fCBoaXQucGMgIT09IHRoaXMucG9vbEN1cnNvckNvbCkge1xuICAgICAgICB0aGlzLmF1dG9TY2FubmluZyA9IGZhbHNlO1xuICAgICAgICB0aGlzLnBvb2xBdChoaXQucHIsIGhpdC5wYyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBtb3ZlQ3Vyc29yQnkoZHI6IG51bWJlciwgZGM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0b3JtQWN0aXZlKSByZXR1cm47XG4gICAgdGhpcy5hdXRvU2Nhbm5pbmcgPSBmYWxzZTtcbiAgICBpZiAodGhpcy5zdGFnZSA9PT0gJ2NvbnZvbHZlJykge1xuICAgICAgY29uc3QgbnIgPSBNYXRoLm1heCgwLCBNYXRoLm1pbig1LCB0aGlzLmN1cnNvclJvdyArIGRyKSk7XG4gICAgICBjb25zdCBuYyA9IE1hdGgubWF4KDAsIE1hdGgubWluKDUsIHRoaXMuY3Vyc29yQ29sICsgZGMpKTtcbiAgICAgIHRoaXMuc2NhbkF0KG5yLCBuYyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YWdlID09PSAncG9vbCcpIHtcbiAgICAgIGNvbnN0IG5yID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMiwgdGhpcy5wb29sQ3Vyc29yUm93ICsgZHIpKTtcbiAgICAgIGNvbnN0IG5jID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMiwgdGhpcy5wb29sQ3Vyc29yQ29sICsgZGMpKTtcbiAgICAgIHRoaXMucG9vbEF0KG5yLCBuYyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5sb2FkTWlzc2lvbigwLCBmYWxzZSk7XG4gICAgdGhpcy5tYXliZVNob3dXaXphcmQoJ3dlbGNvbWUnLCB0cnVlKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGNvbnRpbnVlUnVuKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZURhdGE+KCdrdmxfc2F2ZV92MScsIERFRkFVTFRfU0FWRSk7XG4gICAgY29uc3QgaWR4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTUlTU0lPTlMubGVuZ3RoIC0gMSwgc2F2ZWQubWlzc2lvbkluZGV4IHx8IDApKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmxvYWRNaXNzaW9uKGlkeCwgZmFsc2UpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRNaXNzaW9uKGluZGV4OiBudW1iZXIsIGlzRGVtbzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubWlzc2lvbkluZGV4ID0gaW5kZXg7XG4gICAgY29uc3QgbWlzc2lvbiA9IE1JU1NJT05TW2luZGV4XTtcbiAgICB0aGlzLnN0YWdlID0gJ2NvbnZvbHZlJztcbiAgICB0aGlzLmFjdGl2ZUtlcm5lbCA9IG1pc3Npb24udGFyZ2V0S2VybmVsO1xuICAgIHRoaXMuY3Vyc29yUm93ID0gMDtcbiAgICB0aGlzLmN1cnNvckNvbCA9IDA7XG4gICAgdGhpcy5wb29sQ3Vyc29yUm93ID0gMDtcbiAgICB0aGlzLnBvb2xDdXJzb3JDb2wgPSAwO1xuICAgIHRoaXMuYWN0aXZlR3JpZCA9IG1pc3Npb24uZ3JpZC5tYXAoKHIpID0+IFsuLi5yXSk7XG4gICAgdGhpcy5ncmFkaWVudE1hcCA9IGNvbXB1dGVFZGdlR3JhZGllbnRNYXAodGhpcy5hY3RpdmVHcmlkKTtcbiAgICB0aGlzLmNvcnJ1cHRlZE1hc2sgPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiA4IH0sICgpID0+IEFycmF5KDgpLmZpbGwoZmFsc2UpKTtcbiAgICB0aGlzLmZlYXR1cmVNYXAgPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiA2IH0sICgpID0+IEFycmF5KDYpLmZpbGwobnVsbCkpO1xuICAgIHRoaXMucG9vbGVkTWFwID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogMyB9LCAoKSA9PiBBcnJheSgzKS5maWxsKG51bGwpKTtcbiAgICB0aGlzLnBvb2xlZEJlc3RDZWxsID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogMyB9LCAoKSA9PiBBcnJheSgzKS5maWxsKG51bGwpKTtcbiAgICB0aGlzLnNjYW5uZWRDb3VudCA9IDA7XG4gICAgdGhpcy5wb29sZWRDb3VudCA9IDA7XG4gICAgdGhpcy5zdG9ybUFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuc3Rvcm1UcmlnZ2VyZWRUaGlzTWlzc2lvbiA9IGZhbHNlO1xuICAgIHRoaXMuY2xlYW5Td2VlcFRhcHMgPSAwO1xuICAgIHRoaXMuYXV0b1NjYW5uaW5nID0gZmFsc2U7XG4gICAgdGhpcy50cmFuc2Zvcm1Nb2RlID0gJ29yaWdpbmFsJztcbiAgICB0aGlzLnRlbXBsYXRlU2NvcmUgPSAxMDA7XG4gICAgdGhpcy5jbm5TY29yZSA9IDk4O1xuICAgIHRoaXMubGFzdERvdCA9IG51bGw7XG5cbiAgICBpZiAoIWlzRGVtbykge1xuICAgICAgLy8gUHJlLWNvbXB1dGUgaW5pdGlhbCBjZWxsIHJlYWRvdXQgd2l0aG91dCBtYXJraW5nIHNjYW5uZWRcbiAgICAgIHRoaXMubGFzdERvdCA9IGNvbXB1dGVEb3RQcm9kdWN0KHRoaXMuYWN0aXZlR3JpZCwgS0VSTkVMU1t0aGlzLmFjdGl2ZUtlcm5lbF0sIDAsIDApO1xuICAgICAgdGhpcy51aS51cGRhdGVNYXRoUmVhZG91dCh0aGlzLmxhc3REb3QsIHRoaXMuZ2V0UHVibGljU3RhdGUoKSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNlbGVjdEtlcm5lbChpZDogS2VybmVsSWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGFnZSAhPT0gJ2NvbnZvbHZlJyB8fCB0aGlzLmFjdGl2ZUtlcm5lbCA9PT0gaWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy5hY3RpdmVLZXJuZWwgPSBpZDtcbiAgICB0aGlzLmZlYXR1cmVNYXAgPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiA2IH0sICgpID0+IEFycmF5KDYpLmZpbGwobnVsbCkpO1xuICAgIHRoaXMuc2Nhbm5lZENvdW50ID0gMDtcbiAgICB0aGlzLmF1dG9TY2FubmluZyA9IGZhbHNlO1xuICAgIHRoaXMubGFzdERvdCA9IGNvbXB1dGVEb3RQcm9kdWN0KHRoaXMuYWN0aXZlR3JpZCwgS0VSTkVMU1t0aGlzLmFjdGl2ZUtlcm5lbF0sIHRoaXMuY3Vyc29yUm93LCB0aGlzLmN1cnNvckNvbCk7XG4gICAgdGhpcy51aS51cGRhdGVNYXRoUmVhZG91dCh0aGlzLmxhc3REb3QsIHRoaXMuZ2V0UHVibGljU3RhdGUoKSk7XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVHbGFzc2VzKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy5nbGFzc2VzT24gPSAhdGhpcy5nbGFzc2VzT247XG4gICAgaWYgKHRoaXMuZ2xhc3Nlc09uKSB7XG4gICAgICB0aGlzLm1heWJlU2hvd1dpemFyZCgnZ2xhc3NlcycpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZUF1dG9TY2FuKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAodGhpcy5zdG9ybUFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICB0aGlzLmF1dG9TY2FubmluZyA9ICF0aGlzLmF1dG9TY2FubmluZztcbiAgICB0aGlzLmF1dG9TY2FuVGltZXIgPSAwO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMudWkuc2V0TXV0ZWQobXV0ZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuQ3VycmVudEd1aWRlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICBjb25zdCBjb25jZXB0OiBXaXphcmRDb25jZXB0SWQgPSB0aGlzLnN0b3JtQWN0aXZlXG4gICAgICA/ICdzdG9ybSdcbiAgICAgIDogdGhpcy5zdGFnZSA9PT0gJ2NvbnZvbHZlJ1xuICAgICAgICA/ICd3ZWxjb21lJ1xuICAgICAgICA6IHRoaXMuc3RhZ2UgPT09ICdwb29sJ1xuICAgICAgICAgID8gJ3Bvb2xpbmcnXG4gICAgICAgICAgOiAnZ2VuZXJhbGl6ZSc7XG4gICAgdGhpcy5zaG93V2l6YXJkRGlyZWN0KGNvbmNlcHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBtYXliZVNob3dXaXphcmQoaWQ6IFdpemFyZENvbmNlcHRJZCwgZm9yY2UgPSBmYWxzZSk6IHZvaWQge1xuICAgIGlmICghZm9yY2UgJiYgdGhpcy5zZWVuV2l6YXJkcy5oYXMoaWQpKSByZXR1cm47XG4gICAgdGhpcy5zZWVuV2l6YXJkcy5hZGQoaWQpO1xuICAgIHRoaXMuc2hvd1dpemFyZERpcmVjdChpZCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dXaXphcmREaXJlY3QoaWQ6IFdpemFyZENvbmNlcHRJZCk6IHZvaWQge1xuICAgIHRoaXMud2l6YXJkT3BlbiA9IGlkO1xuICAgIHRoaXMuYXV0b1NjYW5uaW5nID0gZmFsc2U7XG4gICAgdGhpcy51aS5zaG93V2l6YXJkKFdJWkFSRFNbaWRdKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHVibGljIGRpc21pc3NXaXphcmQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLndpemFyZE9wZW4pIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy53aXphcmRPcGVuID0gbnVsbDtcbiAgICB0aGlzLnVpLmhpZGVXaXphcmQoKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzY2FuQXQocjogbnVtYmVyLCBjOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmN1cnNvclJvdyA9IHI7XG4gICAgdGhpcy5jdXJzb3JDb2wgPSBjO1xuICAgIGNvbnN0IGtlcm5lbCA9IEtFUk5FTFNbdGhpcy5hY3RpdmVLZXJuZWxdO1xuICAgIGNvbnN0IGRvdCA9IGNvbXB1dGVEb3RQcm9kdWN0KHRoaXMuYWN0aXZlR3JpZCwga2VybmVsLCByLCBjKTtcbiAgICB0aGlzLmxhc3REb3QgPSBkb3Q7XG5cbiAgICBjb25zdCB3YXNOdWxsID0gdGhpcy5mZWF0dXJlTWFwW3JdW2NdID09PSBudWxsO1xuICAgIHRoaXMuZmVhdHVyZU1hcFtyXVtjXSA9IGRvdC5ub3JtYWxpemVkO1xuICAgIGlmICh3YXNOdWxsKSB7XG4gICAgICB0aGlzLnNjYW5uZWRDb3VudCsrO1xuICAgICAgdGhpcy5zY29yZSArPSBkb3QuaXNNYXRjaCA/IDI1IDogMTA7XG4gICAgfVxuXG4gICAgaWYgKGRvdC5pc01hdGNoKSB7XG4gICAgICB0aGlzLm1hdGNoRmxhc2ggPSAxLjA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ21hdGNoJyk7XG4gICAgICBjb25zdCBjZW50ZXIgPSB0aGlzLnJlbmRlcmVyLmdldElucHV0Q2VsbENlbnRlcihyICsgMSwgYyArIDEpO1xuICAgICAgdGhpcy5zcGF3blNwYXJrcyhjZW50ZXIueCwgY2VudGVyLnksICcjMjJkM2VlJywgMTApO1xuICAgICAgY29uc3QgZm1DZW50ZXIgPSB0aGlzLnJlbmRlcmVyLmdldEZlYXR1cmVDZWxsQ2VudGVyKHIsIGMpO1xuICAgICAgdGhpcy5zcGF3blNwYXJrcyhmbUNlbnRlci54LCBmbUNlbnRlci55LCAnIzY3ZThmOScsIDYpO1xuICAgICAgaWYgKHRoaXMuc2Nhbm5lZENvdW50ID49IDQgJiYgIXRoaXMuc2VlbldpemFyZHMuaGFzKCdmZWF0dXJlX21hcCcpKSB7XG4gICAgICAgIHRoaXMubWF5YmVTaG93V2l6YXJkKCdmZWF0dXJlX21hcCcpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NsaWRlJyk7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgUGl4ZWwgU3Rvcm0gdHJpZ2dlclxuICAgIGNvbnN0IG1pc3Npb24gPSBNSVNTSU9OU1t0aGlzLm1pc3Npb25JbmRleF07XG4gICAgaWYgKFxuICAgICAgbWlzc2lvbi5oYXNTdG9ybSAmJlxuICAgICAgIXRoaXMuc3Rvcm1UcmlnZ2VyZWRUaGlzTWlzc2lvbiAmJlxuICAgICAgdGhpcy5zY2FubmVkQ291bnQgPj0gbWlzc2lvbi5zdG9ybVRyaWdnZXJDb3VudFxuICAgICkge1xuICAgICAgdGhpcy50cmlnZ2VyU3Rvcm0oKTtcbiAgICB9XG5cbiAgICAvLyBDb21wbGV0ZSBzY2FuIGNoZWNrXG4gICAgaWYgKHRoaXMuc2Nhbm5lZENvdW50ID49IDM2ICYmICF0aGlzLnN0b3JtQWN0aXZlKSB7XG4gICAgICB0aGlzLmF1dG9TY2FubmluZyA9IGZhbHNlO1xuICAgICAgdGhpcy5zY29yZSArPSAxMDA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VubG9jaycpO1xuICAgIH1cblxuICAgIHRoaXMudWkudXBkYXRlTWF0aFJlYWRvdXQoZG90LCB0aGlzLmdldFB1YmxpY1N0YXRlKCkpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclN0b3JtKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0b3JtQWN0aXZlKSByZXR1cm47XG4gICAgdGhpcy5zdG9ybUFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5zdG9ybVRyaWdnZXJlZFRoaXNNaXNzaW9uID0gdHJ1ZTtcbiAgICB0aGlzLmF1dG9TY2FubmluZyA9IGZhbHNlO1xuICAgIHRoaXMuY2xlYW5Td2VlcFRhcHMgPSAwO1xuXG4gICAgLy8gU2NyYW1ibGUgMTAgZGV0ZXJtaW5pc3RpYy1sb29raW5nIGNlbGxzIGFjcm9zcyB0aGUgaW5wdXQgZ3JpZFxuICAgIHRoaXMuY29ycnVwdGVkTWFzayA9IEFycmF5LmZyb20oeyBsZW5ndGg6IDggfSwgKCkgPT4gQXJyYXkoOCkuZmlsbChmYWxzZSkpO1xuICAgIGNvbnN0IGNvb3JkcyA9IFtcbiAgICAgIFsxLCAyXSwgWzEsIDVdLCBbMiwgM10sIFsyLCA2XSwgWzMsIDFdLFxuICAgICAgWzMsIDRdLCBbNCwgMl0sIFs0LCA2XSwgWzUsIDNdLCBbNSwgNV0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IFtyLCBjXSBvZiBjb29yZHMpIHtcbiAgICAgIHRoaXMuY29ycnVwdGVkTWFza1tyXVtjXSA9IHRydWU7XG4gICAgfVxuICAgIHRoaXMuYXVkaW8ucGxheSgnc3Rvcm0nKTtcbiAgICB0aGlzLm1heWJlU2hvd1dpemFyZCgnc3Rvcm0nKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHVibGljIGNsZWFuU3dlZXBUYXAoeD86IG51bWJlciwgeT86IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5zdG9ybUFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMuY2xlYW5Td2VlcFRhcHMrKztcbiAgICBjb25zdCBjeCA9IHggPz8gdGhpcy5yZW5kZXJlci5sYXlvdXQuaW5wdXRSZWN0LnggKyB0aGlzLnJlbmRlcmVyLmxheW91dC5pbnB1dFJlY3QudyAvIDI7XG4gICAgY29uc3QgY3kgPSB5ID8/IHRoaXMucmVuZGVyZXIubGF5b3V0LmlucHV0UmVjdC55ICsgdGhpcy5yZW5kZXJlci5sYXlvdXQuaW5wdXRSZWN0LmggLyAyO1xuXG4gICAgdGhpcy53YXZlcy5wdXNoKHtcbiAgICAgIHg6IGN4LFxuICAgICAgeTogY3ksXG4gICAgICByYWRpdXM6IDEyLFxuICAgICAgbWF4UmFkaXVzOiBNYXRoLm1heCh0aGlzLnJlbmRlcmVyLmxheW91dC5pbnB1dFJlY3QudyAqIDAuODUsIDE2MCksXG4gICAgICBsaWZlOiAwLFxuICAgICAgbWF4TGlmZTogMC40NSxcbiAgICB9KTtcbiAgICB0aGlzLnNwYXduU3BhcmtzKGN4LCBjeSwgJyMyMmQzZWUnLCAxMik7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdzd2VlcCcsIDAuOSArIHRoaXMuY2xlYW5Td2VlcFRhcHMgKiAwLjE2KTtcbiAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDE1KTtcblxuICAgIGlmICh0aGlzLmNsZWFuU3dlZXBUYXBzID49IDMpIHtcbiAgICAgIHRoaXMuc3Rvcm1BY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuY29ycnVwdGVkTWFzayA9IEFycmF5LmZyb20oeyBsZW5ndGg6IDggfSwgKCkgPT4gQXJyYXkoOCkuZmlsbChmYWxzZSkpO1xuICAgICAgdGhpcy5zdG9ybXNDbGVhcmVkKys7XG4gICAgICB0aGlzLnNjb3JlICs9IDEyMDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndW5sb2NrJyk7XG4gICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb29sQXQocHI6IG51bWJlciwgcGM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucG9vbEN1cnNvclJvdyA9IHByO1xuICAgIHRoaXMucG9vbEN1cnNvckNvbCA9IHBjO1xuICAgIGNvbnN0IHsgbWF4VmFsLCBiZXN0UiwgYmVzdEMgfSA9IGNvbXB1dGVNYXhQb29sQmxvY2sodGhpcy5mZWF0dXJlTWFwLCBwciwgcGMpO1xuICAgIGNvbnN0IHdhc051bGwgPSB0aGlzLnBvb2xlZE1hcFtwcl1bcGNdID09PSBudWxsO1xuICAgIHRoaXMucG9vbGVkTWFwW3ByXVtwY10gPSBtYXhWYWw7XG4gICAgdGhpcy5wb29sZWRCZXN0Q2VsbFtwcl1bcGNdID0geyByOiBiZXN0UiwgYzogYmVzdEMgfTtcbiAgICBpZiAod2FzTnVsbCkge1xuICAgICAgdGhpcy5wb29sZWRDb3VudCsrO1xuICAgICAgdGhpcy5zY29yZSArPSAzMDtcbiAgICB9XG4gICAgdGhpcy5hdWRpby5wbGF5KCdwb29sJyk7XG4gICAgY29uc3QgcENlbnRlciA9IHRoaXMucmVuZGVyZXIuZ2V0UG9vbGVkQ2VsbENlbnRlcihwciwgcGMpO1xuICAgIGlmIChwQ2VudGVyKSB7XG4gICAgICB0aGlzLnNwYXduU3BhcmtzKHBDZW50ZXIueCwgcENlbnRlci55LCAnI2ZiYmYyNCcsIDgpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnBvb2xlZENvdW50ID49IDkpIHtcbiAgICAgIHRoaXMuYXV0b1NjYW5uaW5nID0gZmFsc2U7XG4gICAgICB0aGlzLnNjb3JlICs9IDE1MDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndW5sb2NrJyk7XG4gICAgfVxuXG4gICAgdGhpcy51aS51cGRhdGVNYXRoUmVhZG91dChudWxsLCB0aGlzLmdldFB1YmxpY1N0YXRlKCkpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwdWJsaWMgYWR2YW5jZVN0YWdlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICBpZiAodGhpcy5zdGFnZSA9PT0gJ2NvbnZvbHZlJyAmJiB0aGlzLnNjYW5uZWRDb3VudCA+PSAzNiAmJiAhdGhpcy5zdG9ybUFjdGl2ZSkge1xuICAgICAgdGhpcy5zdGFnZSA9ICdwb29sJztcbiAgICAgIHRoaXMuYXV0b1NjYW5uaW5nID0gZmFsc2U7XG4gICAgICB0aGlzLnBvb2xDdXJzb3JSb3cgPSAwO1xuICAgICAgdGhpcy5wb29sQ3Vyc29yQ29sID0gMDtcbiAgICAgIHRoaXMubWF5YmVTaG93V2l6YXJkKCdwb29saW5nJyk7XG4gICAgICB0aGlzLnVpLnVwZGF0ZU1hdGhSZWFkb3V0KG51bGwsIHRoaXMuZ2V0UHVibGljU3RhdGUoKSk7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGFnZSA9PT0gJ3Bvb2wnICYmIHRoaXMucG9vbGVkQ291bnQgPj0gOSkge1xuICAgICAgdGhpcy5zdGFnZSA9ICd0ZXN0JztcbiAgICAgIHRoaXMuYXV0b1NjYW5uaW5nID0gZmFsc2U7XG4gICAgICBjb25zdCBtaXNzaW9uID0gTUlTU0lPTlNbdGhpcy5taXNzaW9uSW5kZXhdO1xuICAgICAgaWYgKCF0aGlzLnVubG9ja2VkUGFydHMuaW5jbHVkZXMobWlzc2lvbi51bmxvY2tlZFBhcnQpKSB7XG4gICAgICAgIHRoaXMudW5sb2NrZWRQYXJ0cy5wdXNoKG1pc3Npb24udW5sb2NrZWRQYXJ0KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc2V0VHJhbnNmb3JtKCdvcmlnaW5hbCcpO1xuICAgICAgdGhpcy5tYXliZVNob3dXaXphcmQoJ2dlbmVyYWxpemUnKTtcbiAgICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRUcmFuc2Zvcm0obW9kZTogVHJhbnNmb3JtTW9kZSk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICB0aGlzLnRyYW5zZm9ybU1vZGUgPSBtb2RlO1xuICAgIGNvbnN0IG1pc3Npb24gPSBNSVNTSU9OU1t0aGlzLm1pc3Npb25JbmRleF07XG4gICAgdGhpcy5hY3RpdmVHcmlkID0gdHJhbnNmb3JtR3JpZChtaXNzaW9uLmdyaWQsIG1vZGUpO1xuICAgIHRoaXMuZ3JhZGllbnRNYXAgPSBjb21wdXRlRWRnZUdyYWRpZW50TWFwKHRoaXMuYWN0aXZlR3JpZCk7XG5cbiAgICAvLyBSZWNvbXB1dGUgbGl2ZSBmZWF0dXJlIG1hcCAmIHBvb2xlZCBtYXAgZm9yIHRoZSB0cmFuc2Zvcm1lZCBpbWFnZSFcbiAgICBjb25zdCBmbSA9IGNvbXB1dGVGdWxsRmVhdHVyZU1hcCh0aGlzLmFjdGl2ZUdyaWQsIEtFUk5FTFNbdGhpcy5hY3RpdmVLZXJuZWxdKTtcbiAgICB0aGlzLmZlYXR1cmVNYXAgPSBmbTtcbiAgICBmb3IgKGxldCBwciA9IDA7IHByIDwgMzsgcHIrKykge1xuICAgICAgZm9yIChsZXQgcGMgPSAwOyBwYyA8IDM7IHBjKyspIHtcbiAgICAgICAgY29uc3QgeyBtYXhWYWwsIGJlc3RSLCBiZXN0QyB9ID0gY29tcHV0ZU1heFBvb2xCbG9jayhmbSwgcHIsIHBjKTtcbiAgICAgICAgdGhpcy5wb29sZWRNYXBbcHJdW3BjXSA9IG1heFZhbDtcbiAgICAgICAgdGhpcy5wb29sZWRCZXN0Q2VsbFtwcl1bcGNdID0geyByOiBiZXN0UiwgYzogYmVzdEMgfTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCByZXMgPSBldmFsdWF0ZVRlbXBsYXRlVnNDTk4obWlzc2lvbi5ncmlkLCB0aGlzLmFjdGl2ZUdyaWQsIG1vZGUpO1xuICAgIHRoaXMudGVtcGxhdGVTY29yZSA9IHJlcy50ZW1wbGF0ZVNjb3JlO1xuICAgIHRoaXMuY25uU2NvcmUgPSByZXMuY25uU2NvcmU7XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlTWlzc2lvbigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VubG9jaycpO1xuICAgIGlmICh0aGlzLm1pc3Npb25JbmRleCA8IE1JU1NJT05TLmxlbmd0aCAtIDEpIHtcbiAgICAgIHRoaXMubG9hZE1pc3Npb24odGhpcy5taXNzaW9uSW5kZXggKyAxLCBmYWxzZSk7XG4gICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BhcmtzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogc3RyaW5nLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgTWF0aC5yYW5kb20oKSAqIDAuNDtcbiAgICAgIGNvbnN0IHNwZCA9IDQ1ICsgTWF0aC5yYW5kb20oKSAqIDg1O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjI1LFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc2l6ZTogMiArIE1hdGgucmFuZG9tKCkgKiAyLjUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TG9vcCgpOiB2b2lkIHtcbiAgICB0aGlzLmxhc3RUaW1lc3RhbXAgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBjb25zdCB0aWNrID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAobm93IC0gdGhpcy5sYXN0VGltZXN0YW1wKSAvIDEwMDApKTtcbiAgICAgIHRoaXMubGFzdFRpbWVzdGFtcCA9IG5vdztcbiAgICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgICAgdGhpcy51cGRhdGUoZHQpO1xuICAgICAgfVxuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gICAgfTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9XG5cbiAgcHVibGljIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gMSAvIDYwO1xuICAgIGxldCByZW1haW5pbmcgPSBNYXRoLm1heCgwLCBzZWNvbmRzKTtcbiAgICB3aGlsZSAocmVtYWluaW5nID4gMCkge1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbihzdGVwLCByZW1haW5pbmcpO1xuICAgICAgdGhpcy51cGRhdGUoZHQpO1xuICAgICAgcmVtYWluaW5nIC09IGR0O1xuICAgIH1cbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGltZSArPSBkdDtcbiAgICB0aGlzLm1hdGNoRmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLm1hdGNoRmxhc2ggLSBkdCAqIDIuNik7XG5cbiAgICAvLyBVcGRhdGUgcGFydGljbGVzICYgcmFkYXIgd2F2ZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC52eCAqPSAwLjk0O1xuICAgICAgcC52eSAqPSAwLjk0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IHRoaXMud2F2ZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHcgPSB0aGlzLndhdmVzW2ldO1xuICAgICAgdy5saWZlICs9IGR0O1xuICAgICAgdy5yYWRpdXMgPSAody5saWZlIC8gdy5tYXhMaWZlKSAqIHcubWF4UmFkaXVzO1xuICAgICAgaWYgKHcubGlmZSA+PSB3Lm1heExpZmUpIHRoaXMud2F2ZXMuc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIC8vIExpdmUgYW5pbWF0ZWQgc2Nhbm5pbmcgZGVtbyBiZWhpbmQgdGhlIHRpdGxlIHNjcmVlblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aXRsZURlbW9UaW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLnRpdGxlRGVtb1RpbWVyID49IDAuMTYpIHtcbiAgICAgICAgdGhpcy50aXRsZURlbW9UaW1lciA9IDA7XG4gICAgICAgIGxldCBpZHggPSB0aGlzLmN1cnNvclJvdyAqIDYgKyB0aGlzLmN1cnNvckNvbDtcbiAgICAgICAgaWR4ID0gKGlkeCArIDEpICUgMzY7XG4gICAgICAgIHRoaXMuY3Vyc29yUm93ID0gTWF0aC5mbG9vcihpZHggLyA2KTtcbiAgICAgICAgdGhpcy5jdXJzb3JDb2wgPSBpZHggJSA2O1xuICAgICAgICBpZiAoaWR4ID09PSAwKSB7XG4gICAgICAgICAgdGhpcy5mZWF0dXJlTWFwID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogNiB9LCAoKSA9PiBBcnJheSg2KS5maWxsKG51bGwpKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBkb3QgPSBjb21wdXRlRG90UHJvZHVjdCh0aGlzLmFjdGl2ZUdyaWQsIEtFUk5FTFNbdGhpcy5hY3RpdmVLZXJuZWxdLCB0aGlzLmN1cnNvclJvdywgdGhpcy5jdXJzb3JDb2wpO1xuICAgICAgICB0aGlzLmZlYXR1cmVNYXBbdGhpcy5jdXJzb3JSb3ddW3RoaXMuY3Vyc29yQ29sXSA9IGRvdC5ub3JtYWxpemVkO1xuICAgICAgICBpZiAoZG90LmlzTWF0Y2gpIHRoaXMubWF0Y2hGbGFzaCA9IDAuOTU7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy53aXphcmRPcGVuKSByZXR1cm47XG5cbiAgICB0aGlzLnBvbGxHYW1lcGFkKGR0KTtcblxuICAgIC8vIEF1dG8tU2NhbiAvIEF1dG8tUG9vbCBzdGVwcGVyXG4gICAgaWYgKHRoaXMuYXV0b1NjYW5uaW5nICYmICF0aGlzLnN0b3JtQWN0aXZlKSB7XG4gICAgICB0aGlzLmF1dG9TY2FuVGltZXIgKz0gZHQ7XG4gICAgICBjb25zdCBpbnRlcnZhbCA9IHRoaXMuc3RhZ2UgPT09ICdjb252b2x2ZScgPyAwLjA4NSA6IDAuMTg7XG4gICAgICBpZiAodGhpcy5hdXRvU2NhblRpbWVyID49IGludGVydmFsKSB7XG4gICAgICAgIHRoaXMuYXV0b1NjYW5UaW1lciA9IDA7XG4gICAgICAgIGlmICh0aGlzLnN0YWdlID09PSAnY29udm9sdmUnKSB7XG4gICAgICAgICAgY29uc3QgbmV4dCA9IHRoaXMuZmluZE5leHRVbnNjYW5uZWQoKTtcbiAgICAgICAgICBpZiAobmV4dCkge1xuICAgICAgICAgICAgdGhpcy5zY2FuQXQobmV4dC5yLCBuZXh0LmMpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLmF1dG9TY2FubmluZyA9IGZhbHNlO1xuICAgICAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5zdGFnZSA9PT0gJ3Bvb2wnKSB7XG4gICAgICAgICAgY29uc3QgbmV4dCA9IHRoaXMuZmluZE5leHRVbnBvb2xlZCgpO1xuICAgICAgICAgIGlmIChuZXh0KSB7XG4gICAgICAgICAgICB0aGlzLnBvb2xBdChuZXh0LnByLCBuZXh0LnBjKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5hdXRvU2Nhbm5pbmcgPSBmYWxzZTtcbiAgICAgICAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLmdhbWVwYWRDb29sZG93biAtIGR0KTtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkIHx8IHRoaXMuZ2FtZXBhZENvb2xkb3duID4gMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgYXhYID0gcGFkLmF4ZXNbMF0gPz8gMDtcbiAgICBjb25zdCBheFkgPSBwYWQuYXhlc1sxXSA/PyAwO1xuICAgIGxldCBkciA9IDA7XG4gICAgbGV0IGRjID0gMDtcbiAgICBpZiAoYXhZIDwgLTAuNSB8fCBwYWQuYnV0dG9uc1sxMl0/LnByZXNzZWQpIGRyID0gLTE7XG4gICAgZWxzZSBpZiAoYXhZID4gMC41IHx8IHBhZC5idXR0b25zWzEzXT8ucHJlc3NlZCkgZHIgPSAxO1xuICAgIGlmIChheFggPCAtMC41IHx8IHBhZC5idXR0b25zWzE0XT8ucHJlc3NlZCkgZGMgPSAtMTtcbiAgICBlbHNlIGlmIChheFggPiAwLjUgfHwgcGFkLmJ1dHRvbnNbMTVdPy5wcmVzc2VkKSBkYyA9IDE7XG5cbiAgICBpZiAoZHIgIT09IDAgfHwgZGMgIT09IDApIHtcbiAgICAgIHRoaXMubW92ZUN1cnNvckJ5KGRyLCBkYyk7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMTY7XG4gICAgfSBlbHNlIGlmIChwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCAmJiB0aGlzLnN0b3JtQWN0aXZlKSB7XG4gICAgICB0aGlzLmNsZWFuU3dlZXBUYXAoKTtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yMjtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmROZXh0VW5zY2FubmVkKCk6IHsgcjogbnVtYmVyOyBjOiBudW1iZXIgfSB8IG51bGwge1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgNjsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IDY7IGMrKykge1xuICAgICAgICBpZiAodGhpcy5mZWF0dXJlTWFwW3JdW2NdID09PSBudWxsKSByZXR1cm4geyByLCBjIH07XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5kTmV4dFVucG9vbGVkKCk6IHsgcHI6IG51bWJlcjsgcGM6IG51bWJlciB9IHwgbnVsbCB7XG4gICAgZm9yIChsZXQgcHIgPSAwOyBwciA8IDM7IHByKyspIHtcbiAgICAgIGZvciAobGV0IHBjID0gMDsgcGMgPCAzOyBwYysrKSB7XG4gICAgICAgIGlmICh0aGlzLnBvb2xlZE1hcFtwcl1bcGNdID09PSBudWxsKSByZXR1cm4geyBwciwgcGMgfTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBtaXNzaW9uID0gTUlTU0lPTlNbdGhpcy5taXNzaW9uSW5kZXhdO1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHtcbiAgICAgIHN0YWdlOiB0aGlzLnN0YWdlLFxuICAgICAgZ3JpZDogdGhpcy5hY3RpdmVHcmlkLFxuICAgICAgZ3JhZGllbnRNYXA6IHRoaXMuZ3JhZGllbnRNYXAsXG4gICAgICBjb3JydXB0ZWRNYXNrOiB0aGlzLmNvcnJ1cHRlZE1hc2ssXG4gICAgICBmZWF0dXJlTWFwOiB0aGlzLmZlYXR1cmVNYXAsXG4gICAgICBwb29sZWRNYXA6IHRoaXMucG9vbGVkTWFwLFxuICAgICAgcG9vbGVkQmVzdENlbGw6IHRoaXMucG9vbGVkQmVzdENlbGwsXG4gICAgICBrZXJuZWw6IEtFUk5FTFNbdGhpcy5hY3RpdmVLZXJuZWxdLFxuICAgICAgY3Vyc29yUm93OiB0aGlzLmN1cnNvclJvdyxcbiAgICAgIGN1cnNvckNvbDogdGhpcy5jdXJzb3JDb2wsXG4gICAgICBwb29sQ3Vyc29yUm93OiB0aGlzLnBvb2xDdXJzb3JSb3csXG4gICAgICBwb29sQ3Vyc29yQ29sOiB0aGlzLnBvb2xDdXJzb3JDb2wsXG4gICAgICBtYXRjaEZsYXNoOiB0aGlzLm1hdGNoRmxhc2gsXG4gICAgICBnbGFzc2VzT246IHRoaXMuZ2xhc3Nlc09uLFxuICAgICAgc3Rvcm1BY3RpdmU6IHRoaXMuc3Rvcm1BY3RpdmUsXG4gICAgICBjbGVhblN3ZWVwVGFwczogdGhpcy5jbGVhblN3ZWVwVGFwcyxcbiAgICAgIHRpbWU6IHRoaXMudGltZSxcbiAgICAgIHBhcnRpY2xlczogdGhpcy5wYXJ0aWNsZXMsXG4gICAgICB3YXZlczogdGhpcy53YXZlcyxcbiAgICAgIGlzVGl0bGVEZW1vOiB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyxcbiAgICAgIG1pc3Npb25UaXRsZTogbWlzc2lvbi50aXRsZSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1VJKCk6IHZvaWQge1xuICAgIHRoaXMudWkuc3luYyh0aGlzLmdldFB1YmxpY1N0YXRlKCksIHRoaXMudW5sb2NrZWRQYXJ0cywgdGhpcy5zdG9ybXNDbGVhcmVkKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRQdWJsaWNTdGF0ZSgpOiBHYW1lUHVibGljU3RhdGUge1xuICAgIGNvbnN0IG1pc3Npb24gPSBNSVNTSU9OU1t0aGlzLm1pc3Npb25JbmRleF07XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBtaXNzaW9uSW5kZXg6IHRoaXMubWlzc2lvbkluZGV4LFxuICAgICAgbWlzc2lvbklkOiBtaXNzaW9uLmlkLFxuICAgICAgc3RhZ2U6IHRoaXMuc3RhZ2UsXG4gICAgICBhY3RpdmVLZXJuZWw6IHRoaXMuYWN0aXZlS2VybmVsLFxuICAgICAgY3Vyc29yUm93OiB0aGlzLmN1cnNvclJvdyxcbiAgICAgIGN1cnNvckNvbDogdGhpcy5jdXJzb3JDb2wsXG4gICAgICBzY2FubmVkQ291bnQ6IHRoaXMuc2Nhbm5lZENvdW50LFxuICAgICAgdG90YWxDZWxsczogMzYsXG4gICAgICBwb29sZWRDb3VudDogdGhpcy5wb29sZWRDb3VudCxcbiAgICAgIHRvdGFsUG9vbENlbGxzOiA5LFxuICAgICAgZ2xhc3Nlc09uOiB0aGlzLmdsYXNzZXNPbixcbiAgICAgIHN0b3JtQWN0aXZlOiB0aGlzLnN0b3JtQWN0aXZlLFxuICAgICAgY2xlYW5Td2VlcFRhcHM6IHRoaXMuY2xlYW5Td2VlcFRhcHMsXG4gICAgICBhdXRvU2Nhbm5pbmc6IHRoaXMuYXV0b1NjYW5uaW5nLFxuICAgICAgdHJhbnNmb3JtTW9kZTogdGhpcy50cmFuc2Zvcm1Nb2RlLFxuICAgICAgdGVtcGxhdGVTY29yZTogdGhpcy50ZW1wbGF0ZVNjb3JlLFxuICAgICAgY25uU2NvcmU6IHRoaXMuY25uU2NvcmUsXG4gICAgICB3aXphcmRPcGVuOiB0aGlzLndpemFyZE9wZW4sXG4gICAgICBwbGF5ZXI6IHsgcm93OiB0aGlzLmN1cnNvclJvdywgY29sOiB0aGlzLmN1cnNvckNvbCB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlSGFuZGxlKCk6IEdhbWVIYW5kbGUge1xuICAgIHJldHVybiB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBnYW1lUmVmLmdldFB1YmxpY1N0YXRlKCk7XG4gICAgICB9LFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB0aGlzLnNpbShzZWNvbmRzKSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydExhYjogKCkgPT4gdGhpcy5zdGFydE5ld1J1bigpLFxuICAgICAgZGlzbWlzc1dpemFyZDogKCkgPT4gdGhpcy5kaXNtaXNzV2l6YXJkKCksXG4gICAgICB0cmlnZ2VyU3Rvcm06ICgpID0+IHRoaXMudHJpZ2dlclN0b3JtKCksXG4gICAgICBjbGVhblN3ZWVwVGFwOiAoKSA9PiB0aGlzLmNsZWFuU3dlZXBUYXAoKSxcbiAgICAgIHNlbGVjdEtlcm5lbDogKGlkOiBLZXJuZWxJZCkgPT4gdGhpcy5zZWxlY3RLZXJuZWwoaWQpLFxuICAgICAgdG9nZ2xlR2xhc3NlczogKCkgPT4gdGhpcy50b2dnbGVHbGFzc2VzKCksXG4gICAgICB0b2dnbGVBdXRvU2NhbjogKCkgPT4gdGhpcy50b2dnbGVBdXRvU2NhbigpLFxuICAgICAgc2V0VHJhbnNmb3JtOiAobW9kZTogVHJhbnNmb3JtTW9kZSkgPT4gdGhpcy5zZXRUcmFuc2Zvcm0obW9kZSksXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBkZXN0cm95KCk6IHZvaWQge1xuICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZT8uKCk7XG4gIH1cbn1cblxubGV0IGdhbWVSZWY6IEtlcm5lbFZpc2lvbkdhbWU7XG5leHBvcnQgZnVuY3Rpb24gYm9vdEtlcm5lbFZpc2lvbkxhYihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KTogR2FtZUhhbmRsZSB7XG4gIGdhbWVSZWYgPSBuZXcgS2VybmVsVmlzaW9uR2FtZShjYW52YXMpO1xuICByZXR1cm4gZ2FtZVJlZi5jcmVhdGVIYW5kbGUoKTtcbn1cbiIsICJpbXBvcnQgeyBib290S2VybmVsVmlzaW9uTGFiIH0gZnJvbSAnLi9nYW1lJztcblxuYXN5bmMgZnVuY3Rpb24gbWFpbigpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhYi1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGw7XG4gIGlmICghY2FudmFzKSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICNsYWItY2FudmFzIGVsZW1lbnQnKTtcbiAgfVxuICB3aW5kb3cuZ2FtZSA9IGJvb3RLZXJuZWxWaXNpb25MYWIoY2FudmFzKTtcbn1cblxudm9pZCBtYWluKCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUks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
