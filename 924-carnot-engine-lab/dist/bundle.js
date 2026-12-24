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
  var LabAudio = class {
    audio;
    bgmStarted = false;
    loaded = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.55,
        muteStorageKey: "carnot_lab_muted"
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/lab_bgm.mp3"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      } else if (!this.bgmStarted) {
        this.init().then(() => {
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
          }
        });
      }
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      return muted;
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
    playPhaseChime(phaseIndex) {
      const target = this.getCtx();
      if (!target) return;
      const { ctx, out } = target;
      const now = ctx.currentTime;
      const freqs = [392, 440, 523.25, 587.33];
      const freq = freqs[phaseIndex % freqs.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.015, now + 0.12);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.22);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.24);
    }
    playPistonWhoosh(expanding) {
      const target = this.getCtx();
      if (!target) return;
      const { ctx, out } = target;
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.14);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 2.2;
      filter.frequency.setValueAtTime(expanding ? 340 : 620, now);
      filter.frequency.exponentialRampToValueAtTime(expanding ? 780 : 280, now + 0.13);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.14);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      noise.start(now);
    }
    playCycleComplete() {
      const target = this.getCtx();
      if (!target) return;
      const { ctx, out } = target;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const start = now + i * 0.065;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(1e-3, start);
        gain.gain.linearRampToValueAtTime(0.16, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, start + 0.38);
        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + 0.4);
      });
    }
    playLeakWarning() {
      const target = this.getCtx();
      if (!target) return;
      const { ctx, out } = target;
      const now = ctx.currentTime;
      [0, 0.16].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(660, now + offset);
        osc.frequency.setValueAtTime(520, now + offset + 0.07);
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 1400;
        gain.gain.setValueAtTime(1e-3, now + offset);
        gain.gain.linearRampToValueAtTime(0.11, now + offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + offset + 0.12);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now + offset);
        osc.stop(now + offset + 0.13);
      });
    }
    playSealTighten() {
      const target = this.getCtx();
      if (!target) return;
      const { ctx, out } = target;
      const now = ctx.currentTime;
      const freqs = [310, 480, 740];
      freqs.forEach((f, idx) => {
        const t = now + idx * 0.045;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.17, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.09);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.1);
      });
    }
    playClick() {
      const target = this.getCtx();
      if (!target) return;
      const { ctx, out } = target;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(540, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.04);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.045);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  };

  // src/content.ts
  var PHASE_INFO = [
    {
      index: 0,
      name: "Isothermal Expansion",
      shortName: "1. Hot Expand",
      badge: "HEAT IN (Q_in)",
      color: "#E65B28",
      plainSummary: "Gas absorbs heat from the hot plate and pushes the piston outward at steady temperature."
    },
    {
      index: 1,
      name: "Adiabatic Expansion",
      shortName: "2. Cool Expand",
      badge: "INSULATED",
      color: "#C78A2B",
      plainSummary: "No heat enters or leaves. The gas keeps expanding, spending its own energy and cooling down."
    },
    {
      index: 2,
      name: "Isothermal Compression",
      shortName: "3. Cold Compress",
      badge: "HEAT OUT (Q_out)",
      color: "#2A7DA8",
      plainSummary: "The piston pushes down while touching the cold sink, releasing leftover heat at steady temperature."
    },
    {
      index: 3,
      name: "Adiabatic Compression",
      shortName: "4. Heat Compress",
      badge: "INSULATED",
      color: "#7E5FA8",
      plainSummary: "Insulated again! Squeezing the gas raises its temperature back up to T_hot to close the loop."
    }
  ];
  var TUTORIAL_STEPS = [
    {
      step: 0,
      title: "Step 1/4: Trace Your First Heat Loop",
      goalText: "Complete 1 full Carnot cycle (drag the piston or hold Drive Cycle).",
      introCard: {
        id: "tut_1",
        speaker: "Chief Engineer Maya",
        title: "Welcome to the Carnot Engine Lab!",
        body: "Hi! I am Maya. Together we will run a real heat engine\u2014turning thermal energy into spinning mechanical work. Watch how the piston on the left traces a glowing loop on the Pressure-Volume (PV) graph on the right!",
        term: {
          word: "Isothermal vs. Adiabatic",
          definition: "Isothermal means temperature stays steady while heat flows in or out. Adiabatic means the cylinder is insulated so zero heat crosses the walls."
        },
        tip: 'Hold "Drive Cycle", press SPACE, or drag the brass piston handle to guide the gas through all 4 phases!',
        buttonLabel: "Let\u2019s Run It!"
      }
    },
    {
      step: 1,
      title: "Step 2/4: Push the Carnot Limit",
      goalText: "Adjust T_hot & T_cold until Carnot Limit >= 60%, then finish 1 cycle.",
      introCard: {
        id: "tut_2",
        speaker: "Chief Engineer Maya",
        title: "The Second Law & The Carnot Limit",
        body: "Nice loop! The shaded area inside your PV loop is the Net Work (W) your engine produced. Notice that some heat ALWAYS flows into the cold sink\u2014no heat engine can ever be 100% efficient!",
        term: {
          word: "Carnot Limit (1 - T_cold / T_hot)",
          definition: "Nature\u2019s strict speed limit on heat-engine efficiency, measured in Kelvin (K). A bigger temperature gap between hot and cold raises your maximum possible efficiency."
        },
        tip: "Use the Hot Reservoir and Cold Sink sliders to reach at least 60% Carnot Limit, then complete a cycle.",
        buttonLabel: "Adjust Temps"
      }
    },
    {
      step: 2,
      title: "Step 3/4: Seal the Valve Leak",
      goalText: 'Click "Tighten Seal" (or tap the hissing valve) and finish a clean cycle.',
      introCard: {
        id: "tut_3",
        speaker: "Chief Engineer Maya",
        title: "Heads Up \u2014 Valve Seal Bleed-Off!",
        body: "Real power plants battle tiny pressure leaks! When a valve seal loosens, gas pressure bleeds below the ideal curve\u2014shrinking your PV loop area and dropping efficiency below the Carnot Limit.",
        term: {
          word: "PV-Loop Work Area",
          definition: "On a Pressure-Volume graph, the area enclosed by the loop equals the mechanical work extracted each cycle. Pressure leaks pinch that area smaller!"
        },
        tip: 'Hit "Tighten Seal" (key F) or tap the glowing hissing valve directly to snap it back onto the ideal curve!',
        buttonLabel: "Fix the Leak!"
      }
    },
    {
      step: 3,
      title: "Step 4/4: Recover Waste Heat (Cogeneration)",
      goalText: "Switch Cogeneration ON and complete a cycle with >= 75% Plant Efficiency.",
      introCard: {
        id: "tut_4",
        speaker: "Chief Engineer Maya",
        title: "Smart Engineering: Cogeneration!",
        body: "Even a perfect Carnot engine must reject waste heat to the cold sink because of Entropy. Real-world Combined Heat & Power (CHP) plants route that warm exhaust through a heat exchanger to heat nearby buildings!",
        term: {
          word: "Entropy & Cogeneration",
          definition: "Entropy is nature\u2019s tendency for energy to spread out. Cogeneration does not break the Carnot limit for electricity, but it reuses leftover thermal energy to boost total plant efficiency!"
        },
        tip: 'Toggle "Cogeneration Loop" ON and run one more cycle to see Combined Plant Efficiency soar!',
        buttonLabel: "Enable Recovery"
      }
    }
  ];
  var TUTORIAL_COMPLETE_CARD = {
    id: "tut_done",
    speaker: "Chief Engineer Maya",
    title: "Certified Thermal Systems Engineer!",
    body: "You mastered the Carnot Cycle, sealed pressure bleed-offs, and unlocked cogeneration recovery! Ready for real-world plant missions, or want to experiment freely in Sandbox mode?",
    tip: "You can open the Glossary anytime to review thermodynamics terms and equations.",
    buttonLabel: "Start Missions!"
  };
  var CHALLENGE_MISSIONS = [
    {
      id: "mission_geothermal",
      number: 1,
      title: "Geothermal Steam Plant",
      context: "Underground geothermal vents cap our boiler at 700 K. Tune the cold cooling tower to maximize efficiency!",
      objectiveText: "Complete a cycle with Engine Efficiency >= 55% while T_hot <= 700 K.",
      check: (s) => s.lastCycle !== null && s.tHot <= 700 && s.lastCycle.engineEfficiency >= 0.55,
      rewardText: "Geothermal turbine balanced! Lowering T_cold is just as powerful as raising T_hot."
    },
    {
      id: "mission_district",
      number: 2,
      title: "Campus District Heating (CHP)",
      context: "Winter has arrived! Use Cogeneration to heat campus dorms while keeping seals leak-free.",
      objectiveText: "Complete a leak-free cycle with Cogeneration ON and Plant Efficiency >= 82%.",
      check: (s) => s.lastCycle !== null && s.cogeneration && !s.lastCycle.hadLeakThisCycle && s.lastCycle.plantEfficiency >= 0.82,
      rewardText: "Campus buildings are cozy and warm! Combined Heat & Power captures energy most plants waste."
    },
    {
      id: "mission_peak_work",
      number: 3,
      title: "Peak Grid Output",
      context: "Evening power demand is spiking! Maximize the PV-loop area to deliver heavy mechanical work.",
      objectiveText: "Complete a single cycle producing >= 360 J of Net Mechanical Work (W).",
      check: (s) => s.lastCycle !== null && s.lastCycle.netWork >= 360,
      rewardText: "Grid stabilized! You are now a Master of Thermodynamics\u2014keep experimenting in Sandbox mode!"
    }
  ];
  var GLOSSARY_ENTRIES = [
    {
      term: "Carnot Limit",
      formula: "\u03B7_max = 1 \u2212 (T_cold / T_hot)",
      plainDefinition: "The absolute highest efficiency any heat engine can theoretically reach between two temperatures measured in Kelvin.",
      realWorldExample: "A coal or nuclear steam turbine running at 600 K with a 300 K river cooling sink can never convert more than 50% of its heat into electricity."
    },
    {
      term: "Isothermal Process",
      formula: "T = constant  (P \xD7 V = constant)",
      plainDefinition: "A step where gas expands or compresses slowly while staying at the exact same temperature by absorbing or releasing heat.",
      realWorldExample: "Heating a metal cylinder on a steady burner so the gas pushes a piston smoothly without cooling off."
    },
    {
      term: "Adiabatic Process",
      formula: "Q = 0  (P \xD7 V^\u03B3 = constant)",
      plainDefinition: "A step with complete thermal insulation\u2014zero heat enters or escapes, so expanding gas cools down and compressed gas heats up.",
      realWorldExample: "When you pump up a bicycle tire quickly, the pump barrel gets hot from adiabatic compression!"
    },
    {
      term: "PV-Loop Work Area",
      formula: "W = \u222E P dV",
      plainDefinition: "The shaded area enclosed by a closed cycle on a Pressure-Volume graph. Bigger enclosed area means more useful mechanical work per turn.",
      realWorldExample: "Car engines and steam pistons measure indicator diagrams (PV loops) to tune valve timing and maximize horsepower."
    },
    {
      term: "Entropy",
      formula: "\u0394S \u2265 Q / T",
      plainDefinition: "A measure of how spread-out thermal energy becomes. Because total entropy cannot decrease, some heat must always be rejected to a colder place.",
      realWorldExample: "A hot cup of cocoa naturally warms the room around it, never spontaneously freezing to boil itself hotter."
    },
    {
      term: "Cogeneration (CHP)",
      formula: "\u03B7_plant = (W + Q_recovered) / Q_in",
      plainDefinition: "Combined Heat and Power: capturing the leftover exhaust heat that an engine must reject and piping it to heat water or buildings.",
      realWorldExample: "Universities and hospitals use cogeneration turbines to generate electricity while warming classrooms and hot-water tanks at over 80% total efficiency."
    }
  ];

  // src/physics.ts
  var GAMMA = 5 / 3;
  var NR_SCALE = 1;
  var V_MIN_BASE = 1;
  var EXPANSION_RATIO = 2.15;
  var COGEN_RECOVERY_FRACTION = 0.62;
  var CarnotEngineSim = class {
    tHot = 600;
    // Kelvin [450..900]
    tCold = 300;
    // Kelvin [250..400]
    // Cycle progression
    phase = 0;
    phaseProgress = 0;
    // 0..1 within current phase
    flywheelAngle = 0;
    flywheelAngularVel = 0;
    // Live physical state
    volume = V_MIN_BASE;
    pressure = 600;
    idealPressure = 600;
    temperature = 600;
    pressureBleed = 0;
    // 0..0.38 fractional drop caused by valve leak
    // Active cycle integration
    tracedLoop = [];
    lastCompletedLoop = [];
    currentCycleWork = 0;
    currentCycleQIn = 0;
    currentCycleQOut = 0;
    hadLeakThisCycle = false;
    // Results & stats
    lastCycle = null;
    cyclesCompleted = 0;
    totalNetWork = 0;
    cleanCyclesStreak = 0;
    score = 0;
    // Features
    cogeneration = false;
    autoCycle = false;
    leaksEnabled = false;
    leak = {
      active: false,
      valve: "exhaust",
      severity: 0,
      cooldown: 8,
      tightenFlash: 0,
      leaksFixedTotal: 0
    };
    // Visual particles
    particles = [];
    steamPuffs = [];
    heatFlowPhase = 0;
    cogenFlowPhase = 0;
    cycleCelebrateTimer = 0;
    // Callback hooks
    onPhaseChange;
    onCycleComplete;
    onLeakTriggered;
    constructor() {
      this.initParticles(38);
      this.syncStateFromPhase();
      this.tracedLoop = [
        { v: this.volume, p: this.pressure, t: this.temperature, phase: 0 }
      ];
    }
    initParticles(count) {
      this.particles = [];
      for (let i = 0; i < count; i++) {
        const angle = i * 2.39996 % (Math.PI * 2);
        const speed = 0.35 + i % 7 * 0.08;
        this.particles.push({
          x: 0.1 + i * 0.618033 % 0.8,
          y: 0.1 + i * 0.381966 % 0.8,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 3.2 + i % 3 * 0.7
        });
      }
    }
    getCarnotLimit() {
      return Math.max(0, 1 - this.tCold / this.tHot);
    }
    getCorners() {
      const v1 = V_MIN_BASE;
      const v2 = v1 * EXPANSION_RATIO;
      const tempRatio = this.tHot / this.tCold;
      const adiabaticVolRatio = Math.min(Math.pow(tempRatio, 1 / (GAMMA - 1)), 4.2);
      const v3 = v2 * adiabaticVolRatio;
      const v4 = v1 * adiabaticVolRatio;
      const p1 = NR_SCALE * this.tHot / v1;
      const p2 = NR_SCALE * this.tHot / v2;
      const p3 = NR_SCALE * this.tCold / v3;
      const p4 = NR_SCALE * this.tCold / v4;
      const vAxisMax = Math.ceil(v3 * 1.18 / 2) * 2;
      const pAxisMax = Math.ceil(p1 * 1.16 / 100) * 100;
      return { v1, p1, v2, p2, v3, p3, v4, p4, vAxisMax, pAxisMax };
    }
    setTemperatures(tHot, tCold) {
      const clampedHot = Math.max(450, Math.min(900, Math.round(tHot)));
      const clampedCold = Math.max(250, Math.min(400, Math.round(tCold)));
      if (clampedHot - clampedCold < 100) {
        return;
      }
      this.tHot = clampedHot;
      this.tCold = clampedCold;
      this.syncStateFromPhase();
    }
    /**
     * Compute ideal (V, P, T) at a given (phase, u in [0..1])
     */
    sampleIdealState(phase, u) {
      const c = this.getCorners();
      const t = Math.max(0, Math.min(1, u));
      if (phase === 0) {
        const v = c.v1 + (c.v2 - c.v1) * t;
        const temp = this.tHot;
        const p = NR_SCALE * temp / v;
        return { v, p, t: temp };
      } else if (phase === 1) {
        const v = c.v2 + (c.v3 - c.v2) * t;
        const effGamma = Math.log(c.p2 / c.p3) / Math.log(c.v3 / c.v2);
        const p = c.p2 * Math.pow(c.v2 / v, effGamma);
        const temp = p * v / NR_SCALE;
        return { v, p, t: temp };
      } else if (phase === 2) {
        const v = c.v3 + (c.v4 - c.v3) * t;
        const temp = this.tCold;
        const p = NR_SCALE * temp / v;
        return { v, p, t: temp };
      } else {
        const v = c.v4 + (c.v1 - c.v4) * t;
        const effGamma = Math.log(c.p1 / c.p4) / Math.log(c.v4 / c.v1);
        const p = c.p4 * Math.pow(c.v4 / v, effGamma);
        const temp = p * v / NR_SCALE;
        return { v, p, t: temp };
      }
    }
    syncStateFromPhase() {
      const ideal = this.sampleIdealState(this.phase, this.phaseProgress);
      this.volume = ideal.v;
      this.idealPressure = ideal.p;
      this.pressure = Math.max(20, ideal.p * (1 - this.pressureBleed));
      this.temperature = ideal.t;
    }
    /**
     * Normalized piston height 0 (most compressed, V1) to 1 (most expanded, V3)
     */
    getNormalizedVolume() {
      const c = this.getCorners();
      return Math.max(0, Math.min(1, (this.volume - c.v1) / (c.v3 - c.v1)));
    }
    /**
     * Advance the Carnot cycle by `deltaProgress` (where 1.0 = one full phase, 4.0 = full cycle)
     */
    advanceCycle(deltaProgress) {
      if (deltaProgress <= 0) return;
      const steps = Math.max(1, Math.ceil(deltaProgress / 0.04));
      const stepDelta = deltaProgress / steps;
      for (let s = 0; s < steps; s++) {
        let remaining = stepDelta;
        while (remaining > 1e-9) {
          const prevV = this.volume;
          const prevP = this.pressure;
          const activePhase = this.phase;
          const distToEnd = 1 - this.phaseProgress;
          const willComplete = remaining >= distToEnd - 1e-9;
          const chunk = willComplete ? distToEnd : remaining;
          this.phaseProgress = willComplete ? 1 : this.phaseProgress + chunk;
          this.flywheelAngularVel = Math.min(8.5, this.flywheelAngularVel + chunk * 6.5);
          remaining -= chunk;
          this.syncStateFromPhase();
          const dV = this.volume - prevV;
          const avgP = 0.5 * (prevP + this.pressure);
          this.currentCycleWork += avgP * dV;
          if (activePhase === 0 && dV > 0) {
            this.currentCycleQIn += this.idealPressure * dV;
          } else if (activePhase === 2 && dV < 0) {
            this.currentCycleQOut += Math.abs(this.idealPressure * dV);
          }
          if (this.leak.active) {
            this.hadLeakThisCycle = true;
          }
          const last = this.tracedLoop[this.tracedLoop.length - 1];
          if (willComplete || !last || Math.hypot(this.volume - last.v, (this.pressure - last.p) / 140) > 0.05) {
            this.tracedLoop.push({
              v: this.volume,
              p: this.pressure,
              t: this.temperature,
              phase: activePhase
            });
          }
          if (willComplete) {
            const nextPhase = (this.phase + 1) % 4;
            this.phase = nextPhase;
            this.phaseProgress = 0;
            this.syncStateFromPhase();
            this.onPhaseChange?.(nextPhase);
            if (nextPhase === 0) {
              this.finishCycle();
            }
          }
        }
      }
    }
    /**
     * Drive the piston directly toward a target normalized volume (used when dragging the piston handle)
     */
    dragTowardNormalizedVolume(targetNormV) {
      const currentNormV = this.getNormalizedVolume();
      const isExpanding = this.phase === 0 || this.phase === 1;
      const diff = targetNormV - currentNormV;
      if (isExpanding && diff > 4e-3) {
        this.advanceCycle(Math.min(0.18, diff * 1.65));
      } else if (!isExpanding && diff < -4e-3) {
        this.advanceCycle(Math.min(0.18, Math.abs(diff) * 1.65));
      }
    }
    finishCycle() {
      const qIn = Math.max(1, this.currentCycleQIn);
      const carnotLimit = this.getCarnotLimit();
      const maxTheoreticalWork = qIn * carnotLimit;
      const netWork = Math.max(0, Math.min(maxTheoreticalWork, this.currentCycleWork));
      const qOut = Math.max(0, qIn - netWork);
      const qRecovered = this.cogeneration ? qOut * COGEN_RECOVERY_FRACTION : 0;
      const engineEfficiency = Math.min(carnotLimit, netWork / qIn);
      const plantEfficiency = Math.min(0.95, (netWork + qRecovered) / qIn);
      const metrics = {
        qIn,
        qOut,
        qRecovered,
        netWork,
        engineEfficiency,
        carnotLimit,
        plantEfficiency,
        hadLeakThisCycle: this.hadLeakThisCycle
      };
      this.lastCycle = metrics;
      this.lastCompletedLoop = [...this.tracedLoop];
      this.tracedLoop = [
        { v: this.volume, p: this.pressure, t: this.temperature, phase: 0 }
      ];
      this.cyclesCompleted += 1;
      this.totalNetWork += netWork;
      if (!this.hadLeakThisCycle) {
        this.cleanCyclesStreak += 1;
      } else {
        this.cleanCyclesStreak = 0;
      }
      const cyclePoints = Math.round(
        netWork * 0.5 + plantEfficiency * 120 + (this.hadLeakThisCycle ? 0 : 40)
      );
      this.score += cyclePoints;
      this.cycleCelebrateTimer = 1.6;
      this.currentCycleWork = 0;
      this.currentCycleQIn = 0;
      this.currentCycleQOut = 0;
      this.hadLeakThisCycle = this.leak.active;
      this.onCycleComplete?.(metrics);
    }
    triggerLeak(valve) {
      if (this.leak.active) return;
      this.leak.active = true;
      this.leak.valve = valve ?? (Math.random() < 0.5 ? "intake" : "exhaust");
      this.leak.severity = 0.15;
      this.hadLeakThisCycle = true;
      this.onLeakTriggered?.(this.leak.valve);
    }
    tightenSeal() {
      if (!this.leak.active) {
        this.leak.tightenFlash = 0.35;
        return false;
      }
      this.leak.active = false;
      this.leak.severity = 0;
      this.leak.cooldown = 11 + Math.random() * 6;
      this.leak.tightenFlash = 0.75;
      this.leak.leaksFixedTotal += 1;
      this.score += 35;
      return true;
    }
    update(dt, isDriving) {
      const safeDt = Math.min(dt, 0.05);
      if (isDriving) {
        this.advanceCycle(safeDt * 0.78);
      } else if (this.autoCycle) {
        this.advanceCycle(safeDt * 0.42);
      }
      this.flywheelAngle = (this.flywheelAngle + this.flywheelAngularVel * safeDt) % (Math.PI * 2);
      this.flywheelAngularVel *= Math.pow(0.18, safeDt);
      if (this.flywheelAngularVel < 0.05) this.flywheelAngularVel = 0;
      this.heatFlowPhase = (this.heatFlowPhase + safeDt * 1.8) % 1;
      this.cogenFlowPhase = (this.cogenFlowPhase + safeDt * 1.4) % 1;
      if (this.cycleCelebrateTimer > 0) {
        this.cycleCelebrateTimer = Math.max(0, this.cycleCelebrateTimer - safeDt);
      }
      if (this.leak.tightenFlash > 0) {
        this.leak.tightenFlash = Math.max(0, this.leak.tightenFlash - safeDt);
      }
      if (this.leaksEnabled && !this.leak.active) {
        this.leak.cooldown -= safeDt;
        if (this.leak.cooldown <= 0) {
          this.triggerLeak();
        }
      }
      if (this.leak.active) {
        this.leak.severity = Math.min(1, this.leak.severity + safeDt * 0.14);
        this.pressureBleed = Math.min(0.34, this.pressureBleed + safeDt * 0.055);
        if (Math.random() < safeDt * 14) {
          this.steamPuffs.push({
            x: 0,
            y: 0,
            vx: (this.leak.valve === "intake" ? -1 : 1) * (24 + Math.random() * 28),
            vy: -18 - Math.random() * 22,
            life: 0,
            maxLife: 0.7 + Math.random() * 0.4,
            size: 5 + Math.random() * 7
          });
        }
      } else {
        this.pressureBleed = Math.max(0, this.pressureBleed - safeDt * 0.45);
      }
      this.syncStateFromPhase();
      for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
        const p = this.steamPuffs[i];
        p.life += safeDt;
        p.x += p.vx * safeDt;
        p.y += p.vy * safeDt;
        if (p.life >= p.maxLife) {
          this.steamPuffs.splice(i, 1);
        }
      }
      const tempSpeedScale = Math.sqrt(this.temperature / 300) * 0.85;
      for (const pt of this.particles) {
        pt.x += pt.vx * tempSpeedScale * safeDt;
        pt.y += pt.vy * tempSpeedScale * safeDt;
        if (pt.x < 0.06) {
          pt.x = 0.06;
          pt.vx = Math.abs(pt.vx);
        } else if (pt.x > 0.94) {
          pt.x = 0.94;
          pt.vx = -Math.abs(pt.vx);
        }
        if (pt.y < 0.08) {
          pt.y = 0.08;
          pt.vy = Math.abs(pt.vy);
        } else if (pt.y > 0.92) {
          pt.y = 0.92;
          pt.vy = -Math.abs(pt.vy);
        }
      }
    }
  };

  // src/renderer.ts
  var PALETTE = {
    bgPaper: "#FBF5E8",
    bgGrid: "rgba(130, 102, 68, 0.09)",
    cardBg: "#FFFDF8",
    cardBorder: "#D4BEA0",
    ink: "#2A231C",
    inkMuted: "#6B5B4A",
    brass: "#C9893C",
    brassLight: "#E8B86D",
    brassDark: "#87541E",
    steel: "#687078",
    steelLight: "#9FA8B0",
    steelDark: "#3F464D",
    hot: "#E65B28",
    hotGlow: "#FF9248",
    cold: "#2A7DA8",
    coldGlow: "#6BC2E8",
    cogen: "#2E8B57",
    cogenGlow: "#58C487",
    adiabatic: "#9B8265",
    leakWarn: "#E03E2D"
  };
  function lerp(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
  }
  function lerpColor(tHotNorm) {
    const t = Math.max(0, Math.min(1, tHotNorm));
    if (t < 0.5) {
      const k = t * 2;
      const r = Math.round(lerp(53, 224, k));
      const g = Math.round(lerp(136, 161, k));
      const b = Math.round(lerp(181, 67, k));
      return `rgb(${r}, ${g}, ${b})`;
    } else {
      const k = (t - 0.5) * 2;
      const r = Math.round(lerp(224, 232, k));
      const g = Math.round(lerp(161, 88, k));
      const b = Math.round(lerp(67, 38, k));
      return `rgb(${r}, ${g}, ${b})`;
    }
  }
  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }
  var LabRenderer = class {
    canvas;
    ctx;
    layout;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.layout = this.computeLayout(1280, 720, 64, 120);
    }
    resize(width, height, topInset, bottomInset) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.floor(width));
      const h = Math.max(240, Math.floor(height));
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.layout = this.computeLayout(w, h, topInset, bottomInset);
    }
    computeLayout(width, height, topInset, bottomInset) {
      const isPortrait = width < height * 0.92;
      const padX = Math.max(10, Math.min(20, width * 0.02));
      const padY = Math.max(8, Math.min(14, height * 0.015));
      const usableX = padX;
      const usableY = topInset + padY;
      const usableW = Math.max(260, width - padX * 2);
      const usableH = Math.max(180, height - topInset - bottomInset - padY * 2);
      const gap = Math.max(10, Math.min(16, width * 0.015));
      let pistonPane;
      let pvPane;
      if (isPortrait) {
        const topH = Math.floor((usableH - gap) * 0.51);
        const botH = usableH - gap - topH;
        pistonPane = { x: usableX, y: usableY, w: usableW, h: topH };
        pvPane = { x: usableX, y: usableY + topH + gap, w: usableW, h: botH };
      } else {
        const leftW = Math.floor((usableW - gap) * 0.48);
        const rightW = usableW - gap - leftW;
        pistonPane = { x: usableX, y: usableY, w: leftW, h: usableH };
        pvPane = { x: usableX + leftW + gap, y: usableY, w: rightW, h: usableH };
      }
      return {
        isPortrait,
        width,
        height,
        pistonPane,
        pvPane,
        pistonHandle: { x: 0, y: 0, w: 0, h: 0, minY: 0, maxY: 0 },
        pvDot: { x: 0, y: 0, r: 16 },
        pvPlot: { x: 0, y: 0, w: 0, h: 0 },
        intakeValve: { x: 0, y: 0, r: 22 },
        exhaustValve: { x: 0, y: 0, r: 22 }
      };
    }
    render(sim, isDraggingPiston, isCoarsePointer) {
      const ctx = this.ctx;
      const { width, height, pistonPane, pvPane } = this.layout;
      ctx.fillStyle = PALETTE.bgPaper;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = PALETTE.bgGrid;
      ctx.lineWidth = 1;
      const gridStep = 28;
      ctx.beginPath();
      for (let x = gridStep; x < width; x += gridStep) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = gridStep; y < height; y += gridStep) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
      this.drawPaneCard(pistonPane, "CUTAWAY HEAT ENGINE");
      this.drawPistonAssembly(sim, pistonPane, isDraggingPiston, isCoarsePointer);
      this.drawPaneCard(pvPane, "PRESSURE\u2013VOLUME (PV) DIAGRAM");
      this.drawPVDiagram(sim, pvPane);
    }
    drawPaneCard(rect, title) {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = "rgba(72, 49, 24, 0.08)";
      drawRoundedRect(ctx, rect.x + 2, rect.y + 4, rect.w, rect.h, 14);
      ctx.fill();
      ctx.fillStyle = PALETTE.cardBg;
      ctx.strokeStyle = PALETTE.cardBorder;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
      ctx.fill();
      ctx.stroke();
      const rivetOffset = 9;
      ctx.fillStyle = PALETTE.brassLight;
      ctx.strokeStyle = PALETTE.brassDark;
      ctx.lineWidth = 1;
      for (const [rx, ry] of [
        [rect.x + rivetOffset, rect.y + rivetOffset],
        [rect.x + rect.w - rivetOffset, rect.y + rivetOffset],
        [rect.x + rivetOffset, rect.y + rect.h - rivetOffset],
        [rect.x + rect.w - rivetOffset, rect.y + rect.h - rivetOffset]
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      const compact = rect.h < 250 || rect.w < 340;
      ctx.fillStyle = PALETTE.inkMuted;
      ctx.font = `700 ${compact ? 10 : 11}px "SpaceMono", monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(title, rect.x + 18, rect.y + 8);
      ctx.restore();
    }
    drawPistonAssembly(sim, pane, isDraggingPiston, isCoarsePointer) {
      const ctx = this.ctx;
      const compact = pane.h < 250 || pane.w < 340;
      const innerTop = pane.y + (compact ? 24 : 30);
      const innerBottom = pane.y + pane.h - 12;
      const innerH = innerBottom - innerTop;
      const cylW = Math.max(96, Math.min(pane.w * 0.38, innerH * 0.62, 180));
      const cylH = Math.max(90, Math.min(innerH * 0.56, 210));
      const cylX = pane.x + pane.w * 0.36 - cylW * 0.5;
      const cylBottomY = innerBottom - Math.max(38, innerH * 0.19);
      const cylTopY = cylBottomY - cylH;
      const normV = sim.getNormalizedVolume();
      const minGasH = cylH * 0.24;
      const maxGasH = cylH * 0.86;
      const gasH = lerp(minGasH, maxGasH, normV);
      const pistonBottomY = cylBottomY - gasH;
      const pistonThickness = Math.max(16, Math.min(24, cylH * 0.13));
      const pistonTopY = pistonBottomY - pistonThickness;
      const handleW = Math.max(48, cylW * 0.44);
      const handleH = Math.max(22, pistonThickness * 1.15);
      const rodLen = Math.max(28, innerH * 0.17);
      const handleY = pistonTopY - rodLen - handleH * 0.5;
      this.layout.pistonHandle = {
        x: cylX + cylW * 0.5 - handleW * 0.5,
        y: handleY,
        w: handleW,
        h: handleH,
        minY: cylBottomY - maxGasH - pistonThickness - rodLen,
        maxY: cylBottomY - minGasH - pistonThickness - rodLen
      };
      const tempNorm = (sim.temperature - 250) / (900 - 250);
      const gasColor = lerpColor(tempNorm);
      const isAdiabatic = sim.phase === 1 || sim.phase === 3;
      const isHotPhase = sim.phase === 0;
      const isColdPhase = sim.phase === 2;
      const rightColX = cylX + cylW + Math.max(20, pane.w * 0.06);
      const rightColW = Math.max(76, pane.x + pane.w - rightColX - 14);
      this.drawFlywheelAndCogen(
        sim,
        cylX + cylW * 0.5,
        pistonTopY - rodLen,
        cylX + cylW,
        cylBottomY,
        rightColX,
        innerTop,
        rightColW,
        innerBottom - innerTop,
        compact
      );
      const plateH = Math.max(24, Math.min(34, innerH * 0.13));
      const plateW = cylW + 28;
      const plateX = cylX - 14;
      const plateY = cylBottomY + 4;
      ctx.save();
      if (isHotPhase) {
        const grad = ctx.createLinearGradient(plateX, plateY, plateX, plateY + plateH);
        grad.addColorStop(0, PALETTE.hotGlow);
        grad.addColorStop(1, "#B83914");
        ctx.fillStyle = grad;
        ctx.shadowColor = "rgba(230, 91, 40, 0.45)";
        ctx.shadowBlur = 14;
        drawRoundedRect(ctx, plateX, plateY, plateW, plateH, 8);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#7E240B";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = "rgba(255, 211, 154, 0.85)";
        ctx.lineWidth = 2;
        for (const cx of [plateX + 12, plateX + plateW - 12]) {
          ctx.beginPath();
          ctx.arc(cx, plateY + plateH * 0.5, 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (isColdPhase) {
        const grad = ctx.createLinearGradient(plateX, plateY, plateX, plateY + plateH);
        grad.addColorStop(0, PALETTE.coldGlow);
        grad.addColorStop(1, "#1A5778");
        ctx.fillStyle = grad;
        ctx.shadowColor = "rgba(42, 125, 168, 0.35)";
        ctx.shadowBlur = 10;
        drawRoundedRect(ctx, plateX, plateY, plateW, plateH, 8);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#123D54";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = "rgba(199, 238, 255, 0.7)";
        ctx.lineWidth = 2;
        for (const fx of [plateX + 10, plateX + 16, plateX + plateW - 16, plateX + plateW - 10]) {
          ctx.beginPath();
          ctx.moveTo(fx, plateY + 5);
          ctx.lineTo(fx, plateY + plateH - 5);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = "#D9C7AE";
        drawRoundedRect(ctx, plateX, plateY, plateW, plateH, 8);
        ctx.fill();
        ctx.strokeStyle = PALETTE.adiabatic;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = "rgba(110, 86, 58, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let hx = plateX + 10; hx < plateX + plateW - 6; hx += 12) {
          ctx.moveTo(hx, plateY + plateH - 3);
          ctx.lineTo(hx + 8, plateY + 3);
        }
        ctx.stroke();
      }
      ctx.fillStyle = isAdiabatic ? PALETTE.ink : "#FFFDF8";
      ctx.font = `700 ${compact ? 9 : 11}px "SpaceMono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const plateLabel = isHotPhase ? `HOT RESERVOIR  ${sim.tHot} K` : isColdPhase ? `COLD SINK  ${sim.tCold} K` : "INSULATED (Q = 0)";
      ctx.fillText(plateLabel, plateX + plateW * 0.5, plateY + plateH * 0.5 + 0.5);
      ctx.restore();
      ctx.save();
      const gasGrad = ctx.createLinearGradient(cylX, pistonBottomY, cylX, cylBottomY);
      gasGrad.addColorStop(0, gasColor);
      gasGrad.addColorStop(1, isHotPhase ? "#F57A36" : isColdPhase ? "#256F96" : gasColor);
      ctx.globalAlpha = 0.28 + tempNorm * 0.2;
      ctx.fillStyle = gasGrad;
      ctx.fillRect(cylX + 4, pistonBottomY, cylW - 8, gasH);
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.beginPath();
      ctx.rect(cylX + 5, pistonBottomY + 2, cylW - 10, Math.max(4, gasH - 4));
      ctx.clip();
      for (const pt of sim.particles) {
        const px = cylX + 6 + pt.x * (cylW - 12);
        const py = pistonBottomY + 4 + pt.y * Math.max(4, gasH - 8);
        ctx.beginPath();
        ctx.arc(px, py, pt.radius, 0, Math.PI * 2);
        ctx.fillStyle = gasColor;
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.65)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
      if (isHotPhase || isColdPhase) {
        const arrowCount = 3;
        const arrowColor = isHotPhase ? "#FF6B2B" : "#2382B5";
        for (let i = 0; i < arrowCount; i++) {
          const ax = cylX + cylW * (0.26 + i * 0.24);
          const phaseOffset = (sim.heatFlowPhase + i * 0.25) % 1;
          const ay = isHotPhase ? cylBottomY + 10 - phaseOffset * 32 : cylBottomY - 22 + phaseOffset * 32;
          const alpha = Math.sin(phaseOffset * Math.PI);
          ctx.save();
          ctx.globalAlpha = alpha * 0.9;
          ctx.strokeStyle = arrowColor;
          ctx.fillStyle = arrowColor;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(ax, ay + (isHotPhase ? 9 : -9));
          ctx.lineTo(ax, ay - (isHotPhase ? 7 : -7));
          ctx.stroke();
          ctx.beginPath();
          const dir = isHotPhase ? -1 : 1;
          ctx.moveTo(ax, ay + dir * 9);
          ctx.lineTo(ax - 5, ay + dir * 2);
          ctx.lineTo(ax + 5, ay + dir * 2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      const wallW = 10;
      ctx.fillStyle = PALETTE.steel;
      ctx.strokeStyle = PALETTE.steelDark;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, cylX - wallW + 4, cylTopY - 4, wallW, cylH + 8, 3);
      ctx.fill();
      ctx.stroke();
      drawRoundedRect(ctx, cylX + cylW - 4, cylTopY - 4, wallW, cylH + 8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isHotPhase ? "#D96B38" : isColdPhase ? "#4B9AC4" : PALETTE.steelLight;
      ctx.fillRect(cylX + 3, cylBottomY - 3, cylW - 6, 6);
      if (isAdiabatic) {
        ctx.strokeStyle = "#C9974C";
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(cylX - wallW - 1, cylTopY - 6, cylW + wallW * 2 + 2, cylH + 12);
        ctx.setLineDash([]);
      }
      ctx.fillStyle = PALETTE.steelLight;
      ctx.strokeStyle = PALETTE.steelDark;
      ctx.lineWidth = 1.8;
      const rodW = Math.max(8, cylW * 0.085);
      ctx.fillRect(cylX + cylW * 0.5 - rodW * 0.5, handleY + handleH * 0.5, rodW, pistonTopY - (handleY + handleH * 0.5));
      ctx.strokeRect(cylX + cylW * 0.5 - rodW * 0.5, handleY + handleH * 0.5, rodW, pistonTopY - (handleY + handleH * 0.5));
      const pGrad = ctx.createLinearGradient(cylX + 4, pistonTopY, cylX + cylW - 4, pistonTopY);
      pGrad.addColorStop(0, PALETTE.brassDark);
      pGrad.addColorStop(0.25, PALETTE.brassLight);
      pGrad.addColorStop(0.7, PALETTE.brass);
      pGrad.addColorStop(1, PALETTE.brassDark);
      ctx.fillStyle = pGrad;
      drawRoundedRect(ctx, cylX + 4, pistonTopY, cylW - 8, pistonThickness, 4);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.strokeStyle = "#573612";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cylX + 6, pistonTopY + pistonThickness * 0.35);
      ctx.lineTo(cylX + cylW - 6, pistonTopY + pistonThickness * 0.35);
      ctx.moveTo(cylX + 6, pistonTopY + pistonThickness * 0.68);
      ctx.lineTo(cylX + cylW - 6, pistonTopY + pistonThickness * 0.68);
      ctx.stroke();
      const hRect = this.layout.pistonHandle;
      ctx.save();
      if (isDraggingPiston) {
        ctx.shadowColor = "rgba(201, 137, 60, 0.55)";
        ctx.shadowBlur = 10;
      }
      ctx.fillStyle = isDraggingPiston ? "#F5C469" : PALETTE.brass;
      drawRoundedRect(ctx, hRect.x, hRect.y, hRect.w, hRect.h, 8);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.shadowBlur = 0;
      const expanding = sim.phase === 0 || sim.phase === 1;
      ctx.fillStyle = "#FFFDF8";
      ctx.font = `700 ${compact ? 9 : 10}px "SpaceMono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(expanding ? "\u25B2 DRAG" : "\u25BC DRAG", hRect.x + hRect.w * 0.5, hRect.y + hRect.h * 0.5 + 0.5);
      ctx.restore();
      const valveY = cylBottomY - cylH * 0.24;
      const intakeX = cylX - wallW - 14;
      const exhaustX = cylX + cylW + wallW + 14;
      this.layout.intakeValve = { x: intakeX, y: valveY, r: isCoarsePointer ? 26 : 20 };
      this.layout.exhaustValve = { x: exhaustX, y: valveY, r: isCoarsePointer ? 26 : 20 };
      this.drawValve(sim, intakeX, valveY, "intake", cylX - wallW + 4, compact);
      this.drawValve(sim, exhaustX, valveY, "exhaust", cylX + cylW + wallW - 4, compact);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 ${compact ? 10 : 12}px "SpaceMono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (gasH > 32) {
        const pillW = compact ? 76 : 92;
        const pillH = compact ? 18 : 22;
        const pillX = cylX + cylW * 0.5 - pillW * 0.5;
        const pillY = pistonBottomY + gasH * 0.5 - pillH * 0.5;
        ctx.fillStyle = "rgba(255, 253, 248, 0.88)";
        drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 9);
        ctx.fill();
        ctx.strokeStyle = "rgba(42, 35, 28, 0.25)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = PALETTE.ink;
        ctx.fillText(`${Math.round(sim.temperature)} K`, cylX + cylW * 0.5, pillY + pillH * 0.5 + 0.5);
      }
      ctx.restore();
    }
    drawValve(sim, vx, vy, side, wallEdgeX, compact) {
      const ctx = this.ctx;
      const isLeaking = sim.leak.active && sim.leak.valve === side;
      const wobble = isLeaking ? Math.sin(performance.now() * 0.025) * 2.5 : 0;
      ctx.save();
      ctx.strokeStyle = PALETTE.steelDark;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(wallEdgeX, vy);
      ctx.lineTo(vx, vy);
      ctx.stroke();
      if (isLeaking) {
        const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.012);
        ctx.beginPath();
        ctx.arc(vx, vy, 16 + pulse * 7, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(224, 62, 45, ${0.18 + pulse * 0.18})`;
        ctx.fill();
        ctx.strokeStyle = PALETTE.leakWarn;
        ctx.lineWidth = 2;
        ctx.stroke();
        for (const puff of sim.steamPuffs) {
          const t = puff.life / puff.maxLife;
          ctx.beginPath();
          ctx.arc(vx + puff.x, vy + puff.y, puff.size * (0.7 + t * 0.9), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(245, 240, 232, ${(1 - t) * 0.78})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(180, 165, 148, ${(1 - t) * 0.5})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      } else if (sim.leak.tightenFlash > 0) {
        ctx.beginPath();
        ctx.arc(vx, vy, 16 + (1 - sim.leak.tightenFlash) * 8, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(46, 139, 87, ${sim.leak.tightenFlash})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.translate(vx + wobble, vy);
      ctx.fillStyle = isLeaking ? "#F05D43" : PALETTE.brass;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, compact ? 9 : 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(6, 0);
      ctx.moveTo(0, -6);
      ctx.lineTo(0, 6);
      ctx.stroke();
      if (isLeaking) {
        ctx.fillStyle = PALETTE.leakWarn;
        drawRoundedRect(ctx, -30, 14, 60, 16, 4);
        ctx.fill();
        ctx.fillStyle = "#FFFDF8";
        ctx.font = '700 9px "SpaceMono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("LEAK! TAP", 0, 22.5);
      }
      ctx.restore();
    }
    drawFlywheelAndCogen(sim, pistonCenterX, pistonHandleY, cylRightX, cylBottomY, colX, colTopY, colW, colH, compact) {
      const ctx = this.ctx;
      const wheelR = Math.max(20, Math.min(colW * 0.34, colH * 0.17, 42));
      const wheelX = colX + colW * 0.52;
      const wheelY = colTopY + wheelR + (compact ? 4 : 16);
      ctx.save();
      const crankPinX = wheelX + Math.cos(sim.flywheelAngle) * (wheelR * 0.58);
      const crankPinY = wheelY + Math.sin(sim.flywheelAngle) * (wheelR * 0.58);
      ctx.strokeStyle = PALETTE.steelDark;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(pistonCenterX, pistonHandleY + 6);
      ctx.lineTo(crankPinX, crankPinY);
      ctx.stroke();
      ctx.translate(wheelX, wheelY);
      ctx.rotate(sim.flywheelAngle);
      ctx.beginPath();
      ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
      ctx.fillStyle = "#EFE3CE";
      ctx.fill();
      ctx.lineWidth = compact ? 5 : 7;
      ctx.strokeStyle = PALETTE.brassDark;
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = PALETTE.brassLight;
      ctx.stroke();
      ctx.strokeStyle = PALETTE.brassDark;
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (wheelR - 4), Math.sin(a) * (wheelR - 4));
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.steelDark;
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.fillStyle = PALETTE.inkMuted;
      ctx.font = `700 ${compact ? 8 : 10}px "SpaceMono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("FLYWHEEL WORK", wheelX, wheelY + wheelR + 4);
      const displayW = sim.lastCycle ? Math.round(sim.lastCycle.netWork) : Math.max(0, Math.round(sim.currentCycleWork));
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 ${compact ? 10 : 13}px "SpaceMono", monospace`;
      ctx.fillText(`${displayW} J`, wheelX, wheelY + wheelR + (compact ? 14 : 18));
      const cogenW = Math.max(70, Math.min(colW - 4, 128));
      const minCogenTop = wheelY + wheelR + (compact ? 29 : 38);
      const availCogenH = Math.max(42, cylBottomY + 22 - minCogenTop);
      const cogenH = Math.min(availCogenH, Math.max(46, Math.min(colH * 0.3, 74)));
      const cogenX = wheelX - cogenW * 0.5;
      const cogenY = Math.max(minCogenTop, cylBottomY - cogenH + 14);
      ctx.beginPath();
      ctx.moveTo(cylRightX + 12, cylBottomY + 14);
      ctx.lineTo(cogenX, cylBottomY + 14);
      ctx.strokeStyle = sim.cogeneration ? PALETTE.cogen : "#C7B8A1";
      ctx.lineWidth = sim.cogeneration ? 5 : 3;
      ctx.stroke();
      if (sim.cogeneration) {
        const pulseX = lerp(cylRightX + 14, cogenX - 2, sim.cogenFlowPhase);
        ctx.beginPath();
        ctx.arc(pulseX, cylBottomY + 14, 4, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.cogenGlow;
        ctx.fill();
      }
      ctx.fillStyle = sim.cogeneration ? "#EAF7EF" : "#F4EEE2";
      ctx.strokeStyle = sim.cogeneration ? PALETTE.cogen : "#C7B8A1";
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, cogenX, cogenY, cogenW, cogenH, 8);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = sim.cogeneration ? PALETTE.cogen : "#A69884";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const coilX0 = cogenX + 12;
      const coilX1 = cogenX + cogenW - 12;
      const coilY0 = cogenY + 18;
      const stepY = (cogenH - 34) / 3;
      ctx.moveTo(coilX0, coilY0);
      ctx.lineTo(coilX1, coilY0);
      ctx.lineTo(coilX1, coilY0 + stepY);
      ctx.lineTo(coilX0, coilY0 + stepY);
      ctx.lineTo(coilX0, coilY0 + stepY * 2);
      ctx.lineTo(coilX1, coilY0 + stepY * 2);
      ctx.stroke();
      ctx.fillStyle = sim.cogeneration ? "#1F633E" : PALETTE.inkMuted;
      ctx.font = `700 ${compact ? 8 : 9}px "SpaceMono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(sim.cogeneration ? "COGEN: ACTIVE" : "COGEN: OFF", cogenX + cogenW * 0.5, cogenY + 5);
      ctx.textBaseline = "bottom";
      const recQ = sim.lastCycle ? Math.round(sim.lastCycle.qRecovered) : 0;
      ctx.fillText(
        sim.cogeneration ? `+${recQ} J HEAT` : "WASTE HEAT",
        cogenX + cogenW * 0.5,
        cogenY + cogenH - 4
      );
      ctx.restore();
    }
    drawPVDiagram(sim, pane) {
      const ctx = this.ctx;
      const compact = pane.h < 250 || pane.w < 340;
      const padLeft = compact ? 44 : 54;
      const padRight = compact ? 16 : 22;
      const padTop = compact ? 30 : 36;
      const padBottom = compact ? 34 : 42;
      const plotX = pane.x + padLeft;
      const plotY = pane.y + padTop;
      const plotW = Math.max(120, pane.w - padLeft - padRight);
      const plotH = Math.max(80, pane.h - padTop - padBottom);
      this.layout.pvPlot = { x: plotX, y: plotY, w: plotW, h: plotH };
      const corners = sim.getCorners();
      const toX = (v) => plotX + v / corners.vAxisMax * plotW;
      const toY = (p) => plotY + plotH - p / corners.pAxisMax * plotH;
      ctx.save();
      ctx.fillStyle = "#FCF9F0";
      ctx.fillRect(plotX, plotY, plotW, plotH);
      ctx.strokeStyle = "rgba(130, 102, 68, 0.14)";
      ctx.lineWidth = 1;
      const vSteps = 4;
      const pSteps = 4;
      ctx.fillStyle = PALETTE.inkMuted;
      ctx.font = `700 ${compact ? 9 : 10}px "SpaceMono", monospace`;
      for (let i = 0; i <= vSteps; i++) {
        const vVal = corners.vAxisMax * i / vSteps;
        const gx = toX(vVal);
        ctx.beginPath();
        ctx.moveTo(gx, plotY);
        ctx.lineTo(gx, plotY + plotH);
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(vVal.toFixed(1), gx, plotY + plotH + 5);
      }
      for (let i = 0; i <= pSteps; i++) {
        const pVal = corners.pAxisMax * i / pSteps;
        const gy = toY(pVal);
        ctx.beginPath();
        ctx.moveTo(plotX, gy);
        ctx.lineTo(plotX + plotW, gy);
        ctx.stroke();
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(`${Math.round(pVal)}`, plotX - 6, gy);
      }
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(plotX, plotY);
      ctx.lineTo(plotX, plotY + plotH);
      ctx.lineTo(plotX + plotW, plotY + plotH);
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 ${compact ? 9 : 11}px "SpaceMono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText("VOLUME V (L)", plotX + plotW * 0.5, pane.y + pane.h - 6);
      ctx.save();
      ctx.translate(pane.x + 14, plotY + plotH * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("PRESSURE P (kPa)", 0, 0);
      ctx.restore();
      const idealPoly = [];
      for (let ph = 0; ph < 4; ph = ph + 1) {
        ctx.save();
        ctx.strokeStyle = PHASE_INFO[ph].color;
        ctx.globalAlpha = ph === sim.phase ? 0.85 : 0.35;
        ctx.lineWidth = ph === sim.phase ? 2.5 : 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        const samples = 24;
        for (let i = 0; i <= samples; i++) {
          const pt = sim.sampleIdealState(ph, i / samples);
          const px = toX(pt.v);
          const py = toY(pt.p);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
          if (i < samples) idealPoly.push({ x: px, y: py });
        }
        ctx.stroke();
        ctx.restore();
      }
      if (idealPoly.length > 3) {
        ctx.save();
        ctx.beginPath();
        idealPoly.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.closePath();
        ctx.fillStyle = "rgba(230, 148, 56, 0.08)";
        ctx.fill();
        ctx.restore();
      }
      if (sim.lastCompletedLoop.length > 4) {
        this.drawWorkLoopFill(sim.lastCompletedLoop, toX, toY, sim.cycleCelebrateTimer > 0 ? 0.36 : 0.22);
      }
      if (sim.tracedLoop.length > 1) {
        ctx.save();
        ctx.lineWidth = 3.2;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        for (let i = 1; i < sim.tracedLoop.length; i++) {
          const a = sim.tracedLoop[i - 1];
          const b = sim.tracedLoop[i];
          ctx.strokeStyle = PHASE_INFO[b.phase].color;
          ctx.beginPath();
          ctx.moveTo(toX(a.v), toY(a.p));
          ctx.lineTo(toX(b.v), toY(b.p));
          ctx.stroke();
        }
        ctx.restore();
      }
      const cornerPts = [
        { label: "1", v: corners.v1, p: corners.p1 },
        { label: "2", v: corners.v2, p: corners.p2 },
        { label: "3", v: corners.v3, p: corners.p3 },
        { label: "4", v: corners.v4, p: corners.p4 }
      ];
      for (const cp of cornerPts) {
        const cx = toX(cp.v);
        const cy = toY(cp.p);
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFDF8";
        ctx.fill();
        ctx.strokeStyle = PALETTE.inkMuted;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = PALETTE.ink;
        ctx.font = '700 9px "SpaceMono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(cp.label, cx, cy + 0.5);
      }
      const centerV = (corners.v1 + corners.v2 + corners.v3 + corners.v4) / 4;
      const centerP = (corners.p1 + corners.p2 + corners.p3 + corners.p4) / 4;
      const cxLabel = toX(centerV);
      const cyLabel = toY(centerP);
      ctx.save();
      ctx.fillStyle = "rgba(255, 253, 248, 0.85)";
      const wTagW = compact ? 74 : 92;
      const wTagH = compact ? 22 : 26;
      drawRoundedRect(ctx, cxLabel - wTagW / 2, cyLabel - wTagH / 2, wTagW, wTagH, 6);
      ctx.fill();
      ctx.strokeStyle = "rgba(201, 137, 60, 0.45)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#8C4D14";
      ctx.font = `700 ${compact ? 9 : 11}px "SpaceMono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const workVal = sim.lastCycle ? Math.round(sim.lastCycle.netWork) : Math.max(0, Math.round(sim.currentCycleWork));
      ctx.fillText(`W = ${workVal} J`, cxLabel, cyLabel + 0.5);
      ctx.restore();
      const dotX = toX(sim.volume);
      const dotY = toY(sim.pressure);
      this.layout.pvDot = { x: dotX, y: dotY, r: 18 };
      if (sim.pressureBleed > 0.015) {
        const idealY = toY(sim.idealPressure);
        ctx.save();
        ctx.strokeStyle = PALETTE.leakWarn;
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(dotX, idealY);
        ctx.lineTo(dotX, dotY);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(dotX, dotY, 12, 0, Math.PI * 2);
      ctx.fillStyle = `${PHASE_INFO[sim.phase].color}33`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(dotX, dotY, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = sim.leak.active ? PALETTE.leakWarn : PHASE_INFO[sim.phase].color;
      ctx.fill();
      ctx.strokeStyle = "#FFFDF8";
      ctx.lineWidth = 2;
      ctx.stroke();
      const badgeW = compact ? 112 : 138;
      const badgeH = compact ? 32 : 36;
      const bx = plotX + plotW - badgeW - 6;
      const by = plotY + 6;
      ctx.fillStyle = "rgba(255, 253, 248, 0.92)";
      drawRoundedRect(ctx, bx, by, badgeW, badgeH, 8);
      ctx.fill();
      ctx.strokeStyle = PALETTE.cardBorder;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 ${compact ? 9 : 10}px "SpaceMono", monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(`P: ${Math.round(sim.pressure)} kPa`, bx + 8, by + 5);
      ctx.fillText(`V: ${sim.volume.toFixed(2)} L`, bx + 8, by + (compact ? 17 : 19));
      ctx.restore();
    }
    drawWorkLoopFill(points, toX, toY, alpha) {
      const ctx = this.ctx;
      ctx.save();
      ctx.beginPath();
      points.forEach((pt, idx) => {
        const px = toX(pt.v);
        const py = toY(pt.p);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fillStyle = `rgba(232, 134, 42, ${alpha})`;
      ctx.fill();
      ctx.strokeStyle = "rgba(201, 110, 32, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  };

  // src/main.ts
  var CarnotEngineLabApp = class {
    canvas;
    renderer;
    sim;
    audio;
    screen = "title";
    mode = "tutorial";
    paused = false;
    rafId = 0;
    lastTimestamp = 0;
    // Progression
    tutorialStep = 0;
    missionIndex = 0;
    dialogueOpen = false;
    glossaryOpen = false;
    // Input state
    isHoldingDrive = false;
    isDraggingPiston = false;
    isDraggingPV = false;
    isCoarsePointer = false;
    keysDown = /* @__PURE__ */ new Set();
    lastWhooshTime = 0;
    toastTimer = 0;
    // DOM references
    topHud;
    bottomDeck;
    titleOverlay;
    dialogueModal;
    glossaryModal;
    toastEl;
    // HUD readouts
    phasePill;
    goalBanner;
    effEngineVal;
    effCarnotVal;
    effPlantVal;
    cyclesVal;
    tHotSlider;
    tColdSlider;
    tHotVal;
    tColdVal;
    driveBtn;
    autoBtn;
    sealBtn;
    cogenBtn;
    muteBtn;
    glossaryBtn;
    modeBadge;
    // Dialogue DOM
    dlgTitle;
    dlgBody;
    dlgTermBox;
    dlgTermWord;
    dlgTermDef;
    dlgTip;
    dlgBtn;
    constructor() {
      this.canvas = document.getElementById("lab-canvas");
      this.renderer = new LabRenderer(this.canvas);
      this.sim = new CarnotEngineSim();
      this.audio = new LabAudio();
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.bindDOM();
      this.bindSimulationHooks();
      this.bindEvents();
      this.populateGlossary();
      this.registerGlobalHandle();
      void this.audio.init();
      const doResize = () => this.handleResize();
      doResize();
      document.fonts?.ready.then(doResize);
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
    bindDOM() {
      this.topHud = document.getElementById("top-hud");
      this.bottomDeck = document.getElementById("bottom-deck");
      this.titleOverlay = document.getElementById("title-overlay");
      this.dialogueModal = document.getElementById("dialogue-modal");
      this.glossaryModal = document.getElementById("glossary-modal");
      this.toastEl = document.getElementById("lab-toast");
      this.phasePill = document.getElementById("phase-pill");
      this.goalBanner = document.getElementById("goal-banner");
      this.effEngineVal = document.getElementById("eff-engine-val");
      this.effCarnotVal = document.getElementById("eff-carnot-val");
      this.effPlantVal = document.getElementById("eff-plant-val");
      this.cyclesVal = document.getElementById("cycles-val");
      this.modeBadge = document.getElementById("mode-badge");
      this.tHotSlider = document.getElementById("t-hot-slider");
      this.tColdSlider = document.getElementById("t-cold-slider");
      this.tHotVal = document.getElementById("t-hot-val");
      this.tColdVal = document.getElementById("t-cold-val");
      this.driveBtn = document.getElementById("btn-drive");
      this.autoBtn = document.getElementById("btn-auto");
      this.sealBtn = document.getElementById("btn-seal");
      this.cogenBtn = document.getElementById("btn-cogen");
      this.muteBtn = document.getElementById("btn-mute");
      this.glossaryBtn = document.getElementById("btn-glossary");
      this.dlgTitle = document.getElementById("dlg-title");
      this.dlgBody = document.getElementById("dlg-body");
      this.dlgTermBox = document.getElementById("dlg-term-box");
      this.dlgTermWord = document.getElementById("dlg-term-word");
      this.dlgTermDef = document.getElementById("dlg-term-def");
      this.dlgTip = document.getElementById("dlg-tip");
      this.dlgBtn = document.getElementById("dlg-btn");
    }
    bindSimulationHooks() {
      this.sim.onPhaseChange = (newPhase) => {
        if (this.screen === "playing") {
          this.audio.playPhaseChime(newPhase);
        }
      };
      this.sim.onLeakTriggered = () => {
        if (this.screen === "playing") {
          this.audio.playLeakWarning();
          this.showToast('Valve seal loosened! Tap "Tighten Seal" to stop pressure bleed-off.');
        }
      };
      this.sim.onCycleComplete = (metrics) => {
        if (this.screen !== "playing") return;
        this.audio.playCycleComplete();
        this.evaluateProgression(metrics);
      };
    }
    bindEvents() {
      window.addEventListener("resize", () => this.handleResize());
      document.getElementById("btn-start-tutorial")?.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.startLab("tutorial");
      });
      document.getElementById("btn-start-sandbox")?.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.startLab("sandbox");
      });
      this.dlgBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.dismissDialogue();
      });
      this.glossaryBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.toggleGlossary(true);
      });
      document.getElementById("btn-close-glossary")?.addEventListener("click", () => {
        this.audio.playClick();
        this.toggleGlossary(false);
      });
      this.muteBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        const muted = this.audio.toggleMute();
        this.muteBtn.textContent = muted ? "Muted" : "Audio";
        this.muteBtn.classList.toggle("is-muted", muted);
      });
      this.tHotSlider.addEventListener("input", () => {
        this.audio.unlockAndStartBgm();
        const hot = Number(this.tHotSlider.value);
        const cold = Math.min(this.sim.tCold, hot - 100);
        this.sim.setTemperatures(hot, cold);
        this.tColdSlider.value = String(this.sim.tCold);
        this.syncHud();
      });
      this.tColdSlider.addEventListener("input", () => {
        this.audio.unlockAndStartBgm();
        const cold = Number(this.tColdSlider.value);
        const hot = Math.max(this.sim.tHot, cold + 100);
        this.sim.setTemperatures(hot, cold);
        this.tHotSlider.value = String(this.sim.tHot);
        this.syncHud();
      });
      const startDrive = (e) => {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.isHoldingDrive = true;
        this.driveBtn.classList.add("is-active");
        this.triggerWhooshIfReady();
      };
      const stopDrive = () => {
        this.isHoldingDrive = false;
        this.driveBtn.classList.remove("is-active");
      };
      this.driveBtn.addEventListener("pointerdown", startDrive);
      window.addEventListener("pointerup", stopDrive);
      window.addEventListener("pointercancel", stopDrive);
      this.autoBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.sim.autoCycle = !this.sim.autoCycle;
        this.syncHud();
      });
      this.sealBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.tightenSeal();
      });
      this.cogenBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.sim.cogeneration = !this.sim.cogeneration;
        this.showToast(
          this.sim.cogeneration ? "Cogeneration ON: Exhaust heat now warms the district loop!" : "Cogeneration OFF: Exhaust heat rejected directly to cold sink."
        );
        this.syncHud();
      });
      this.canvas.addEventListener("pointerdown", (e) => this.onCanvasPointerDown(e));
      window.addEventListener("pointermove", (e) => this.onCanvasPointerMove(e));
      window.addEventListener("pointerup", () => {
        this.isDraggingPiston = false;
        this.isDraggingPV = false;
      });
      window.addEventListener("keydown", (e) => {
        if (e.code === "Space" || e.code === "ArrowRight") {
          if (this.screen === "title") {
            e.preventDefault();
            this.audio.unlockAndStartBgm();
            this.startLab("tutorial");
            return;
          }
          if (this.dialogueOpen) {
            e.preventDefault();
            this.dismissDialogue();
            return;
          }
          if (this.glossaryOpen) {
            e.preventDefault();
            this.toggleGlossary(false);
            return;
          }
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.keysDown.add(e.code);
          this.triggerWhooshIfReady();
        } else if (e.code === "KeyF" && this.screen === "playing" && !this.dialogueOpen) {
          this.audio.unlockAndStartBgm();
          this.tightenSeal();
        } else if (e.code === "KeyC" && this.screen === "playing" && !this.dialogueOpen) {
          this.audio.unlockAndStartBgm();
          this.sim.cogeneration = !this.sim.cogeneration;
          this.audio.playClick();
          this.syncHud();
        } else if (e.code === "Escape" && this.glossaryOpen) {
          this.toggleGlossary(false);
        }
      });
      window.addEventListener("keyup", (e) => {
        this.keysDown.delete(e.code);
      });
    }
    onCanvasPointerDown(e) {
      if (this.screen !== "playing" || this.dialogueOpen || this.glossaryOpen) return;
      this.audio.unlockAndStartBgm();
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const L = this.renderer.layout;
      if (this.sim.leak.active) {
        const vHit = this.sim.leak.valve === "intake" ? L.intakeValve : L.exhaustValve;
        if (Math.hypot(x - vHit.x, y - vHit.y) <= vHit.r + 16) {
          this.tightenSeal();
          return;
        }
      }
      const ph = L.pistonHandle;
      if (x >= ph.x - 24 && x <= ph.x + ph.w + 24 && y >= ph.y - 24 && y <= ph.y + ph.h + 24) {
        this.isDraggingPiston = true;
        this.triggerWhooshIfReady();
        return;
      }
      if (Math.hypot(x - L.pvDot.x, y - L.pvDot.y) <= L.pvDot.r + 22) {
        this.isDraggingPV = true;
        this.triggerWhooshIfReady();
        return;
      }
    }
    onCanvasPointerMove(e) {
      if (!this.isDraggingPiston && !this.isDraggingPV) return;
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const L = this.renderer.layout;
      if (this.isDraggingPiston) {
        const ph = L.pistonHandle;
        const normV = 1 - (y - ph.minY) / Math.max(1, ph.maxY - ph.minY);
        this.sim.dragTowardNormalizedVolume(Math.max(0, Math.min(1, normV)));
      } else if (this.isDraggingPV) {
        const plot = L.pvPlot;
        const corners = this.sim.getCorners();
        const targetV = (x - plot.x) / Math.max(1, plot.w) * corners.vAxisMax;
        const normV = (targetV - corners.v1) / Math.max(0.01, corners.v3 - corners.v1);
        this.sim.dragTowardNormalizedVolume(Math.max(0, Math.min(1, normV)));
      }
    }
    triggerWhooshIfReady() {
      const now = performance.now();
      if (now - this.lastWhooshTime > 260) {
        this.lastWhooshTime = now;
        this.audio.playPistonWhoosh(this.sim.phase === 0 || this.sim.phase === 1);
      }
    }
    handleResize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const topH = this.screen === "playing" ? this.topHud.offsetHeight : 0;
      const botH = this.screen === "playing" ? this.bottomDeck.offsetHeight : 0;
      this.renderer.resize(w, h, topH, botH);
    }
    startLab(mode = "tutorial") {
      this.screen = "playing";
      this.mode = mode;
      this.titleOverlay.classList.add("is-hidden");
      this.topHud.classList.remove("is-hidden");
      this.bottomDeck.classList.remove("is-hidden");
      this.sim = new CarnotEngineSim();
      this.bindSimulationHooks();
      this.tutorialStep = 0;
      this.missionIndex = 0;
      this.tHotSlider.value = String(this.sim.tHot);
      this.tColdSlider.value = String(this.sim.tCold);
      if (mode === "tutorial") {
        this.sim.leaksEnabled = false;
        this.sim.cogeneration = false;
        this.showDialogue(TUTORIAL_STEPS[0].introCard);
      } else {
        this.sim.leaksEnabled = true;
        this.sim.leak.cooldown = 10;
        this.showToast("Sandbox Mode active! Experiment freely with Carnot limits, seals & cogeneration.");
      }
      this.syncHud();
      requestAnimationFrame(() => this.handleResize());
    }
    showDialogue(card) {
      this.dialogueOpen = true;
      this.dlgTitle.textContent = card.title;
      this.dlgBody.textContent = card.body;
      if (card.term) {
        this.dlgTermBox.classList.remove("is-hidden");
        this.dlgTermWord.textContent = card.term.word;
        this.dlgTermDef.textContent = card.term.definition;
      } else {
        this.dlgTermBox.classList.add("is-hidden");
      }
      if (card.tip) {
        this.dlgTip.classList.remove("is-hidden");
        this.dlgTip.textContent = card.tip;
      } else {
        this.dlgTip.classList.add("is-hidden");
      }
      this.dlgBtn.textContent = card.buttonLabel ?? "Got It!";
      this.dialogueModal.classList.remove("is-hidden");
    }
    dismissDialogue() {
      if (!this.dialogueOpen) return;
      this.dialogueOpen = false;
      this.dialogueModal.classList.add("is-hidden");
      if (this.mode === "tutorial" && this.tutorialStep === 2 && !this.sim.leak.active) {
        this.sim.triggerLeak("exhaust");
      }
      this.syncHud();
    }
    toggleGlossary(open) {
      this.glossaryOpen = open;
      this.glossaryModal.classList.toggle("is-hidden", !open);
    }
    populateGlossary() {
      const list = document.getElementById("glossary-list");
      if (!list) return;
      list.innerHTML = "";
      for (const entry of GLOSSARY_ENTRIES) {
        const card = document.createElement("div");
        card.className = "glossary-item";
        card.innerHTML = `
        <div class="glossary-item-head">
          <strong>${entry.term}</strong>
          ${entry.formula ? `<span class="glossary-formula">${entry.formula}</span>` : ""}
        </div>
        <p>${entry.plainDefinition}</p>
        <p class="glossary-ex"><em>Real-world:</em> ${entry.realWorldExample}</p>
      `;
        list.appendChild(card);
      }
    }
    tightenSeal() {
      const fixed = this.sim.tightenSeal();
      this.audio.playSealTighten();
      if (fixed) {
        this.showToast("Seal tightened! Cylinder pressure restored to the ideal Carnot curve.");
        navigator.vibrate?.(15);
      } else {
        this.showToast("All valve seals are already tight!");
      }
      this.syncHud();
    }
    evaluateProgression(metrics) {
      if (this.mode === "tutorial") {
        if (this.tutorialStep === 0) {
          this.tutorialStep = 1;
          this.showDialogue(TUTORIAL_STEPS[1].introCard);
        } else if (this.tutorialStep === 1) {
          if (metrics.carnotLimit >= 0.6) {
            this.tutorialStep = 2;
            this.sim.leaksEnabled = true;
            this.showDialogue(TUTORIAL_STEPS[2].introCard);
          } else {
            this.showToast(
              `Carnot Limit is ${Math.round(metrics.carnotLimit * 100)}%. Raise T_hot or lower T_cold to hit 60%!`
            );
          }
        } else if (this.tutorialStep === 2) {
          if (!this.sim.leak.active && this.sim.leak.leaksFixedTotal > 0) {
            this.tutorialStep = 3;
            this.showDialogue(TUTORIAL_STEPS[3].introCard);
          } else {
            this.showToast('Fix the valve leak with "Tighten Seal" first, then complete a cycle!');
          }
        } else if (this.tutorialStep === 3) {
          if (this.sim.cogeneration && metrics.plantEfficiency >= 0.75) {
            this.mode = "challenge";
            this.missionIndex = 0;
            this.showDialogue(TUTORIAL_COMPLETE_CARD);
          } else {
            this.showToast("Toggle Cogeneration ON to boost Plant Efficiency >= 75%!");
          }
        }
      } else if (this.mode === "challenge" && this.missionIndex < CHALLENGE_MISSIONS.length) {
        const mission = CHALLENGE_MISSIONS[this.missionIndex];
        const snap = {
          tHot: this.sim.tHot,
          tCold: this.sim.tCold,
          cogeneration: this.sim.cogeneration,
          lastCycle: metrics,
          cyclesCompleted: this.sim.cyclesCompleted,
          totalNetWork: this.sim.totalNetWork,
          cleanCyclesStreak: this.sim.cleanCyclesStreak,
          leaksFixedTotal: this.sim.leak.leaksFixedTotal
        };
        if (mission.check(snap)) {
          this.sim.score += 250;
          this.missionIndex += 1;
          const nextMission = CHALLENGE_MISSIONS[this.missionIndex];
          this.showDialogue({
            id: `mission_done_${mission.id}`,
            speaker: "Chief Engineer Maya",
            title: `Mission ${mission.number} Complete!`,
            body: mission.rewardText,
            tip: nextMission ? `Next up \u2014 Mission ${nextMission.number}: ${nextMission.objectiveText}` : "All missions complete! You unlocked open Sandbox Lab mode.",
            buttonLabel: nextMission ? "Next Mission" : "Enter Sandbox"
          });
          if (!nextMission) {
            this.mode = "sandbox";
          }
        }
      }
      this.syncHud();
    }
    showToast(message) {
      this.toastEl.textContent = message;
      this.toastEl.classList.remove("is-hidden");
      this.toastTimer = 3.6;
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return false;
      for (const gp of pads) {
        if (!gp) continue;
        if (gp.buttons[0]?.pressed || gp.buttons[7]?.pressed) return true;
        if (gp.buttons[2]?.pressed && this.sim.leak.active) {
          this.tightenSeal();
        }
      }
      return false;
    }
    syncHud() {
      const pInfo = PHASE_INFO[this.sim.phase];
      this.phasePill.textContent = pInfo.shortName;
      this.phasePill.style.borderColor = pInfo.color;
      this.phasePill.style.color = pInfo.color;
      const carnotPct = Math.round(this.sim.getCarnotLimit() * 100);
      const engPct = this.sim.lastCycle ? Math.round(this.sim.lastCycle.engineEfficiency * 100) : Math.round(this.sim.getCarnotLimit() * (1 - this.sim.pressureBleed) * 100);
      const plantPct = this.sim.lastCycle ? Math.round(this.sim.lastCycle.plantEfficiency * 100) : this.sim.cogeneration ? Math.min(94, Math.round(engPct + (100 - engPct) * 0.62)) : engPct;
      this.effEngineVal.textContent = `${engPct}%`;
      this.effCarnotVal.textContent = `${carnotPct}%`;
      this.effPlantVal.textContent = `${plantPct}%`;
      this.cyclesVal.textContent = String(this.sim.cyclesCompleted);
      this.tHotVal.textContent = `${this.sim.tHot} K`;
      this.tColdVal.textContent = `${this.sim.tCold} K`;
      this.autoBtn.classList.toggle("is-on", this.sim.autoCycle);
      this.autoBtn.textContent = this.sim.autoCycle ? "Auto: ON" : "Auto: OFF";
      this.cogenBtn.classList.toggle("is-on", this.sim.cogeneration);
      this.cogenBtn.textContent = this.sim.cogeneration ? "Cogen: ON" : "Cogen: OFF";
      this.sealBtn.classList.toggle("is-alert", this.sim.leak.active);
      this.sealBtn.textContent = this.sim.leak.active ? "Tighten Seal!" : "Seal Tight";
      if (this.mode === "tutorial") {
        const stepData = TUTORIAL_STEPS[Math.min(this.tutorialStep, TUTORIAL_STEPS.length - 1)];
        this.modeBadge.textContent = `TUTORIAL ${this.tutorialStep + 1}/4`;
        this.goalBanner.textContent = stepData.goalText;
      } else if (this.mode === "challenge" && this.missionIndex < CHALLENGE_MISSIONS.length) {
        const m = CHALLENGE_MISSIONS[this.missionIndex];
        this.modeBadge.textContent = `MISSION ${m.number}/${CHALLENGE_MISSIONS.length}`;
        this.goalBanner.textContent = `${m.title}: ${m.objectiveText}`;
      } else {
        this.modeBadge.textContent = "SANDBOX LAB";
        this.goalBanner.textContent = "Experiment freely! Drag the piston or tune T_hot, T_cold & Cogeneration.";
      }
    }
    stepSimulation(dt) {
      if (this.paused) return;
      if (this.screen === "title") {
        this.sim.advanceCycle(dt * 0.34);
        this.sim.update(dt, false);
        return;
      }
      if (this.dialogueOpen || this.glossaryOpen) {
        this.sim.update(dt * 0.35, false);
        return;
      }
      const gpDrive = this.pollGamepad();
      const keyDrive = this.keysDown.has("Space") || this.keysDown.has("ArrowRight");
      const isDriving = this.isHoldingDrive || keyDrive || gpDrive;
      this.sim.update(dt, isDriving);
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.toastEl.classList.add("is-hidden");
        }
      }
      this.syncHud();
    }
    loop(ts) {
      const dt = Math.min(0.05, Math.max(1e-3, (ts - this.lastTimestamp) / 1e3));
      this.lastTimestamp = ts;
      this.stepSimulation(dt);
      this.renderer.render(this.sim, this.isDraggingPiston, this.isCoarsePointer);
      this.rafId = requestAnimationFrame((nextTs) => this.loop(nextTs));
    }
    registerGlobalHandle() {
      const self = this;
      window.game = {
        get state() {
          return {
            screen: self.screen,
            mode: self.mode,
            score: self.sim.score,
            lives: 3,
            phase: self.sim.phase,
            phaseProgress: Number(self.sim.phaseProgress.toFixed(3)),
            tHot: self.sim.tHot,
            tCold: self.sim.tCold,
            pressure: Math.round(self.sim.pressure),
            volume: Number(self.sim.volume.toFixed(2)),
            temperature: Math.round(self.sim.temperature),
            carnotLimit: Number(self.sim.getCarnotLimit().toFixed(3)),
            engineEfficiency: Number(
              (self.sim.lastCycle?.engineEfficiency ?? self.sim.getCarnotLimit()).toFixed(3)
            ),
            plantEfficiency: Number(
              (self.sim.lastCycle?.plantEfficiency ?? self.sim.getCarnotLimit()).toFixed(3)
            ),
            cogeneration: self.sim.cogeneration,
            leakActive: self.sim.leak.active,
            cyclesCompleted: self.sim.cyclesCompleted,
            tutorialStep: self.tutorialStep,
            missionIndex: self.missionIndex,
            dialogueOpen: self.dialogueOpen,
            player: {
              x: Math.round(self.renderer.layout.pvDot.x),
              y: Math.round(self.renderer.layout.pvDot.y)
            }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / 0.016));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          self.renderer.render(self.sim, self.isDraggingPiston, self.isCoarsePointer);
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startLab(mode) {
          self.startLab(mode ?? "tutorial");
        },
        dismissDialogue() {
          self.dismissDialogue();
        },
        advancePhase(amount = 1) {
          self.sim.advanceCycle(amount);
          self.syncHud();
          self.renderer.render(self.sim, false, self.isCoarsePointer);
        },
        tightenSeal() {
          self.tightenSeal();
        },
        setTemperatures(tHot, tCold) {
          self.sim.setTemperatures(tHot, tCold);
          self.tHotSlider.value = String(self.sim.tHot);
          self.tColdSlider.value = String(self.sim.tCold);
          self.syncHud();
        },
        setCogeneration(enabled) {
          self.sim.cogeneration = enabled;
          self.syncHud();
        }
      };
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new CarnotEngineLabApp();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY29udGVudC50cyIsICIuLi9zcmMvcGh5c2ljcy50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjMyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjYXJub3RfbGFiX211dGVkJyxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vbGFiX2JnbS5tcDMnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCAmJiB0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogNjAwIH0pO1xuICAgIH0gZWxzZSBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgLy8gTG9hZCB0aGVuIHBsYXlcbiAgICAgIHRoaXMuaW5pdCgpLnRoZW4oKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zMiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3R4KCk6IHsgY3R4OiBBdWRpb0NvbnRleHQ7IG91dDogR2Fpbk5vZGUgfSB8IG51bGwge1xuICAgIGlmICh0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhb3V0IHx8IGN0eC5zdGF0ZSAhPT0gJ3J1bm5pbmcnKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4geyBjdHgsIG91dCB9O1xuICB9XG5cbiAgcGxheVBoYXNlQ2hpbWUocGhhc2VJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIXRhcmdldCkgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IHRhcmdldDtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBmcmVxcyA9IFszOTIuMCwgNDQwLjAsIDUyMy4yNSwgNTg3LjMzXTsgLy8gRzQsIEE0LCBDNSwgRDVcbiAgICBjb25zdCBmcmVxID0gZnJlcXNbcGhhc2VJbmRleCAlIGZyZXFzLmxlbmd0aF07XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGZyZXEgKiAxLjAxNSwgbm93ICsgMC4xMik7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTgsIG5vdyArIDAuMDE1KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4yMik7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjI0KTtcbiAgfVxuXG4gIHBsYXlQaXN0b25XaG9vc2goZXhwYW5kaW5nOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIXRhcmdldCkgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IHRhcmdldDtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBidWZmZXJTaXplID0gTWF0aC5mbG9vcihjdHguc2FtcGxlUmF0ZSAqIDAuMTQpO1xuICAgIGNvbnN0IGJ1ZmZlciA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgYnVmZmVyU2l6ZSwgY3R4LnNhbXBsZVJhdGUpO1xuICAgIGNvbnN0IGRhdGEgPSBidWZmZXIuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBidWZmZXJTaXplOyBpKyspIHtcbiAgICAgIGRhdGFbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqICgxIC0gaSAvIGJ1ZmZlclNpemUpO1xuICAgIH1cblxuICAgIGNvbnN0IG5vaXNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIG5vaXNlLmJ1ZmZlciA9IGJ1ZmZlcjtcblxuICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBmaWx0ZXIudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgZmlsdGVyLlEudmFsdWUgPSAyLjI7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShleHBhbmRpbmcgPyAzNDAgOiA2MjAsIG5vdyk7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGV4cGFuZGluZyA/IDc4MCA6IDI4MCwgbm93ICsgMC4xMyk7XG5cbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTIsIG5vdyArIDAuMDMpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjE0KTtcblxuICAgIG5vaXNlLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBub2lzZS5zdGFydChub3cpO1xuICB9XG5cbiAgcGxheUN5Y2xlQ29tcGxldGUoKTogdm9pZCB7XG4gICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIXRhcmdldCkgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IHRhcmdldDtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBub3RlcyA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjVdOyAvLyBDNSBFNSBHNSBDNiB3YXJtIG1ham9yIGNob3JkIGFycGVnZ2lvXG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3Qgc3RhcnQgPSBub3cgKyBpICogMC4wNjU7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgc3RhcnQpO1xuXG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHN0YXJ0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE2LCBzdGFydCArIDAuMDIpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHN0YXJ0ICsgMC4zOCk7XG5cbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQoc3RhcnQpO1xuICAgICAgb3NjLnN0b3Aoc3RhcnQgKyAwLjQpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheUxlYWtXYXJuaW5nKCk6IHZvaWQge1xuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCF0YXJnZXQpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSB0YXJnZXQ7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgLy8gRG91YmxlIGdlbnRsZSBhbWJlciBhbGVydCBiZWVwICsgYnJpZWYgc3RlYW0gaGlzc1xuICAgIFswLCAwLjE2XS5mb3JFYWNoKChvZmZzZXQpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNjYwLCBub3cgKyBvZmZzZXQpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg1MjAsIG5vdyArIG9mZnNldCArIDAuMDcpO1xuXG4gICAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSAxNDAwO1xuXG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIG9mZnNldCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xMSwgbm93ICsgb2Zmc2V0ICsgMC4wMTUpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIG9mZnNldCArIDAuMTIpO1xuXG4gICAgICBvc2MuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydChub3cgKyBvZmZzZXQpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgb2Zmc2V0ICsgMC4xMyk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5U2VhbFRpZ2h0ZW4oKTogdm9pZCB7XG4gICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIXRhcmdldCkgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IHRhcmdldDtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyBDcmlzcCBtZXRhbGxpYyBicmFzcyB3cmVuY2ggcmF0Y2hldCArIHBvc2l0aXZlIGxvY2sgdG9uZVxuICAgIGNvbnN0IGZyZXFzID0gWzMxMCwgNDgwLCA3NDBdO1xuICAgIGZyZXFzLmZvckVhY2goKGYsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgdCA9IG5vdyArIGlkeCAqIDAuMDQ1O1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNywgdCArIDAuMDEpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjA5KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC4xKTtcbiAgICB9KTtcbiAgfVxuXG4gIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghdGFyZ2V0KSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gdGFyZ2V0O1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg1NDAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDMyMCwgbm93ICsgMC4wNCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTIsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDQ1KTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDUpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDaGFsbGVuZ2VNaXNzaW9uLCBEaWFsb2d1ZUNhcmQsIEdsb3NzYXJ5RW50cnkgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFBIQVNFX0lORk8gPSBbXG4gIHtcbiAgICBpbmRleDogMCBhcyBjb25zdCxcbiAgICBuYW1lOiAnSXNvdGhlcm1hbCBFeHBhbnNpb24nLFxuICAgIHNob3J0TmFtZTogJzEuIEhvdCBFeHBhbmQnLFxuICAgIGJhZGdlOiAnSEVBVCBJTiAoUV9pbiknLFxuICAgIGNvbG9yOiAnI0U2NUIyOCcsXG4gICAgcGxhaW5TdW1tYXJ5OiAnR2FzIGFic29yYnMgaGVhdCBmcm9tIHRoZSBob3QgcGxhdGUgYW5kIHB1c2hlcyB0aGUgcGlzdG9uIG91dHdhcmQgYXQgc3RlYWR5IHRlbXBlcmF0dXJlLicsXG4gIH0sXG4gIHtcbiAgICBpbmRleDogMSBhcyBjb25zdCxcbiAgICBuYW1lOiAnQWRpYWJhdGljIEV4cGFuc2lvbicsXG4gICAgc2hvcnROYW1lOiAnMi4gQ29vbCBFeHBhbmQnLFxuICAgIGJhZGdlOiAnSU5TVUxBVEVEJyxcbiAgICBjb2xvcjogJyNDNzhBMkInLFxuICAgIHBsYWluU3VtbWFyeTogJ05vIGhlYXQgZW50ZXJzIG9yIGxlYXZlcy4gVGhlIGdhcyBrZWVwcyBleHBhbmRpbmcsIHNwZW5kaW5nIGl0cyBvd24gZW5lcmd5IGFuZCBjb29saW5nIGRvd24uJyxcbiAgfSxcbiAge1xuICAgIGluZGV4OiAyIGFzIGNvbnN0LFxuICAgIG5hbWU6ICdJc290aGVybWFsIENvbXByZXNzaW9uJyxcbiAgICBzaG9ydE5hbWU6ICczLiBDb2xkIENvbXByZXNzJyxcbiAgICBiYWRnZTogJ0hFQVQgT1VUIChRX291dCknLFxuICAgIGNvbG9yOiAnIzJBN0RBOCcsXG4gICAgcGxhaW5TdW1tYXJ5OiAnVGhlIHBpc3RvbiBwdXNoZXMgZG93biB3aGlsZSB0b3VjaGluZyB0aGUgY29sZCBzaW5rLCByZWxlYXNpbmcgbGVmdG92ZXIgaGVhdCBhdCBzdGVhZHkgdGVtcGVyYXR1cmUuJyxcbiAgfSxcbiAge1xuICAgIGluZGV4OiAzIGFzIGNvbnN0LFxuICAgIG5hbWU6ICdBZGlhYmF0aWMgQ29tcHJlc3Npb24nLFxuICAgIHNob3J0TmFtZTogJzQuIEhlYXQgQ29tcHJlc3MnLFxuICAgIGJhZGdlOiAnSU5TVUxBVEVEJyxcbiAgICBjb2xvcjogJyM3RTVGQTgnLFxuICAgIHBsYWluU3VtbWFyeTogJ0luc3VsYXRlZCBhZ2FpbiEgU3F1ZWV6aW5nIHRoZSBnYXMgcmFpc2VzIGl0cyB0ZW1wZXJhdHVyZSBiYWNrIHVwIHRvIFRfaG90IHRvIGNsb3NlIHRoZSBsb29wLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IHtcbiAgc3RlcDogbnVtYmVyO1xuICB0aXRsZTogc3RyaW5nO1xuICBnb2FsVGV4dDogc3RyaW5nO1xuICBpbnRyb0NhcmQ6IERpYWxvZ3VlQ2FyZDtcbn1bXSA9IFtcbiAge1xuICAgIHN0ZXA6IDAsXG4gICAgdGl0bGU6ICdTdGVwIDEvNDogVHJhY2UgWW91ciBGaXJzdCBIZWF0IExvb3AnLFxuICAgIGdvYWxUZXh0OiAnQ29tcGxldGUgMSBmdWxsIENhcm5vdCBjeWNsZSAoZHJhZyB0aGUgcGlzdG9uIG9yIGhvbGQgRHJpdmUgQ3ljbGUpLicsXG4gICAgaW50cm9DYXJkOiB7XG4gICAgICBpZDogJ3R1dF8xJyxcbiAgICAgIHNwZWFrZXI6ICdDaGllZiBFbmdpbmVlciBNYXlhJyxcbiAgICAgIHRpdGxlOiAnV2VsY29tZSB0byB0aGUgQ2Fybm90IEVuZ2luZSBMYWIhJyxcbiAgICAgIGJvZHk6ICdIaSEgSSBhbSBNYXlhLiBUb2dldGhlciB3ZSB3aWxsIHJ1biBhIHJlYWwgaGVhdCBlbmdpbmVcdTIwMTR0dXJuaW5nIHRoZXJtYWwgZW5lcmd5IGludG8gc3Bpbm5pbmcgbWVjaGFuaWNhbCB3b3JrLiBXYXRjaCBob3cgdGhlIHBpc3RvbiBvbiB0aGUgbGVmdCB0cmFjZXMgYSBnbG93aW5nIGxvb3Agb24gdGhlIFByZXNzdXJlLVZvbHVtZSAoUFYpIGdyYXBoIG9uIHRoZSByaWdodCEnLFxuICAgICAgdGVybToge1xuICAgICAgICB3b3JkOiAnSXNvdGhlcm1hbCB2cy4gQWRpYWJhdGljJyxcbiAgICAgICAgZGVmaW5pdGlvbjpcbiAgICAgICAgICAnSXNvdGhlcm1hbCBtZWFucyB0ZW1wZXJhdHVyZSBzdGF5cyBzdGVhZHkgd2hpbGUgaGVhdCBmbG93cyBpbiBvciBvdXQuIEFkaWFiYXRpYyBtZWFucyB0aGUgY3lsaW5kZXIgaXMgaW5zdWxhdGVkIHNvIHplcm8gaGVhdCBjcm9zc2VzIHRoZSB3YWxscy4nLFxuICAgICAgfSxcbiAgICAgIHRpcDogJ0hvbGQgXCJEcml2ZSBDeWNsZVwiLCBwcmVzcyBTUEFDRSwgb3IgZHJhZyB0aGUgYnJhc3MgcGlzdG9uIGhhbmRsZSB0byBndWlkZSB0aGUgZ2FzIHRocm91Z2ggYWxsIDQgcGhhc2VzIScsXG4gICAgICBidXR0b25MYWJlbDogJ0xldFx1MjAxOXMgUnVuIEl0IScsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIHN0ZXA6IDEsXG4gICAgdGl0bGU6ICdTdGVwIDIvNDogUHVzaCB0aGUgQ2Fybm90IExpbWl0JyxcbiAgICBnb2FsVGV4dDogJ0FkanVzdCBUX2hvdCAmIFRfY29sZCB1bnRpbCBDYXJub3QgTGltaXQgPj0gNjAlLCB0aGVuIGZpbmlzaCAxIGN5Y2xlLicsXG4gICAgaW50cm9DYXJkOiB7XG4gICAgICBpZDogJ3R1dF8yJyxcbiAgICAgIHNwZWFrZXI6ICdDaGllZiBFbmdpbmVlciBNYXlhJyxcbiAgICAgIHRpdGxlOiAnVGhlIFNlY29uZCBMYXcgJiBUaGUgQ2Fybm90IExpbWl0JyxcbiAgICAgIGJvZHk6ICdOaWNlIGxvb3AhIFRoZSBzaGFkZWQgYXJlYSBpbnNpZGUgeW91ciBQViBsb29wIGlzIHRoZSBOZXQgV29yayAoVykgeW91ciBlbmdpbmUgcHJvZHVjZWQuIE5vdGljZSB0aGF0IHNvbWUgaGVhdCBBTFdBWVMgZmxvd3MgaW50byB0aGUgY29sZCBzaW5rXHUyMDE0bm8gaGVhdCBlbmdpbmUgY2FuIGV2ZXIgYmUgMTAwJSBlZmZpY2llbnQhJyxcbiAgICAgIHRlcm06IHtcbiAgICAgICAgd29yZDogJ0Nhcm5vdCBMaW1pdCAoMSAtIFRfY29sZCAvIFRfaG90KScsXG4gICAgICAgIGRlZmluaXRpb246XG4gICAgICAgICAgJ05hdHVyZVx1MjAxOXMgc3RyaWN0IHNwZWVkIGxpbWl0IG9uIGhlYXQtZW5naW5lIGVmZmljaWVuY3ksIG1lYXN1cmVkIGluIEtlbHZpbiAoSykuIEEgYmlnZ2VyIHRlbXBlcmF0dXJlIGdhcCBiZXR3ZWVuIGhvdCBhbmQgY29sZCByYWlzZXMgeW91ciBtYXhpbXVtIHBvc3NpYmxlIGVmZmljaWVuY3kuJyxcbiAgICAgIH0sXG4gICAgICB0aXA6ICdVc2UgdGhlIEhvdCBSZXNlcnZvaXIgYW5kIENvbGQgU2luayBzbGlkZXJzIHRvIHJlYWNoIGF0IGxlYXN0IDYwJSBDYXJub3QgTGltaXQsIHRoZW4gY29tcGxldGUgYSBjeWNsZS4nLFxuICAgICAgYnV0dG9uTGFiZWw6ICdBZGp1c3QgVGVtcHMnLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBzdGVwOiAyLFxuICAgIHRpdGxlOiAnU3RlcCAzLzQ6IFNlYWwgdGhlIFZhbHZlIExlYWsnLFxuICAgIGdvYWxUZXh0OiAnQ2xpY2sgXCJUaWdodGVuIFNlYWxcIiAob3IgdGFwIHRoZSBoaXNzaW5nIHZhbHZlKSBhbmQgZmluaXNoIGEgY2xlYW4gY3ljbGUuJyxcbiAgICBpbnRyb0NhcmQ6IHtcbiAgICAgIGlkOiAndHV0XzMnLFxuICAgICAgc3BlYWtlcjogJ0NoaWVmIEVuZ2luZWVyIE1heWEnLFxuICAgICAgdGl0bGU6ICdIZWFkcyBVcCBcdTIwMTQgVmFsdmUgU2VhbCBCbGVlZC1PZmYhJyxcbiAgICAgIGJvZHk6ICdSZWFsIHBvd2VyIHBsYW50cyBiYXR0bGUgdGlueSBwcmVzc3VyZSBsZWFrcyEgV2hlbiBhIHZhbHZlIHNlYWwgbG9vc2VucywgZ2FzIHByZXNzdXJlIGJsZWVkcyBiZWxvdyB0aGUgaWRlYWwgY3VydmVcdTIwMTRzaHJpbmtpbmcgeW91ciBQViBsb29wIGFyZWEgYW5kIGRyb3BwaW5nIGVmZmljaWVuY3kgYmVsb3cgdGhlIENhcm5vdCBMaW1pdC4nLFxuICAgICAgdGVybToge1xuICAgICAgICB3b3JkOiAnUFYtTG9vcCBXb3JrIEFyZWEnLFxuICAgICAgICBkZWZpbml0aW9uOlxuICAgICAgICAgICdPbiBhIFByZXNzdXJlLVZvbHVtZSBncmFwaCwgdGhlIGFyZWEgZW5jbG9zZWQgYnkgdGhlIGxvb3AgZXF1YWxzIHRoZSBtZWNoYW5pY2FsIHdvcmsgZXh0cmFjdGVkIGVhY2ggY3ljbGUuIFByZXNzdXJlIGxlYWtzIHBpbmNoIHRoYXQgYXJlYSBzbWFsbGVyIScsXG4gICAgICB9LFxuICAgICAgdGlwOiAnSGl0IFwiVGlnaHRlbiBTZWFsXCIgKGtleSBGKSBvciB0YXAgdGhlIGdsb3dpbmcgaGlzc2luZyB2YWx2ZSBkaXJlY3RseSB0byBzbmFwIGl0IGJhY2sgb250byB0aGUgaWRlYWwgY3VydmUhJyxcbiAgICAgIGJ1dHRvbkxhYmVsOiAnRml4IHRoZSBMZWFrIScsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIHN0ZXA6IDMsXG4gICAgdGl0bGU6ICdTdGVwIDQvNDogUmVjb3ZlciBXYXN0ZSBIZWF0IChDb2dlbmVyYXRpb24pJyxcbiAgICBnb2FsVGV4dDogJ1N3aXRjaCBDb2dlbmVyYXRpb24gT04gYW5kIGNvbXBsZXRlIGEgY3ljbGUgd2l0aCA+PSA3NSUgUGxhbnQgRWZmaWNpZW5jeS4nLFxuICAgIGludHJvQ2FyZDoge1xuICAgICAgaWQ6ICd0dXRfNCcsXG4gICAgICBzcGVha2VyOiAnQ2hpZWYgRW5naW5lZXIgTWF5YScsXG4gICAgICB0aXRsZTogJ1NtYXJ0IEVuZ2luZWVyaW5nOiBDb2dlbmVyYXRpb24hJyxcbiAgICAgIGJvZHk6ICdFdmVuIGEgcGVyZmVjdCBDYXJub3QgZW5naW5lIG11c3QgcmVqZWN0IHdhc3RlIGhlYXQgdG8gdGhlIGNvbGQgc2luayBiZWNhdXNlIG9mIEVudHJvcHkuIFJlYWwtd29ybGQgQ29tYmluZWQgSGVhdCAmIFBvd2VyIChDSFApIHBsYW50cyByb3V0ZSB0aGF0IHdhcm0gZXhoYXVzdCB0aHJvdWdoIGEgaGVhdCBleGNoYW5nZXIgdG8gaGVhdCBuZWFyYnkgYnVpbGRpbmdzIScsXG4gICAgICB0ZXJtOiB7XG4gICAgICAgIHdvcmQ6ICdFbnRyb3B5ICYgQ29nZW5lcmF0aW9uJyxcbiAgICAgICAgZGVmaW5pdGlvbjpcbiAgICAgICAgICAnRW50cm9weSBpcyBuYXR1cmVcdTIwMTlzIHRlbmRlbmN5IGZvciBlbmVyZ3kgdG8gc3ByZWFkIG91dC4gQ29nZW5lcmF0aW9uIGRvZXMgbm90IGJyZWFrIHRoZSBDYXJub3QgbGltaXQgZm9yIGVsZWN0cmljaXR5LCBidXQgaXQgcmV1c2VzIGxlZnRvdmVyIHRoZXJtYWwgZW5lcmd5IHRvIGJvb3N0IHRvdGFsIHBsYW50IGVmZmljaWVuY3khJyxcbiAgICAgIH0sXG4gICAgICB0aXA6ICdUb2dnbGUgXCJDb2dlbmVyYXRpb24gTG9vcFwiIE9OIGFuZCBydW4gb25lIG1vcmUgY3ljbGUgdG8gc2VlIENvbWJpbmVkIFBsYW50IEVmZmljaWVuY3kgc29hciEnLFxuICAgICAgYnV0dG9uTGFiZWw6ICdFbmFibGUgUmVjb3ZlcnknLFxuICAgIH0sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfQ09NUExFVEVfQ0FSRDogRGlhbG9ndWVDYXJkID0ge1xuICBpZDogJ3R1dF9kb25lJyxcbiAgc3BlYWtlcjogJ0NoaWVmIEVuZ2luZWVyIE1heWEnLFxuICB0aXRsZTogJ0NlcnRpZmllZCBUaGVybWFsIFN5c3RlbXMgRW5naW5lZXIhJyxcbiAgYm9keTogJ1lvdSBtYXN0ZXJlZCB0aGUgQ2Fybm90IEN5Y2xlLCBzZWFsZWQgcHJlc3N1cmUgYmxlZWQtb2ZmcywgYW5kIHVubG9ja2VkIGNvZ2VuZXJhdGlvbiByZWNvdmVyeSEgUmVhZHkgZm9yIHJlYWwtd29ybGQgcGxhbnQgbWlzc2lvbnMsIG9yIHdhbnQgdG8gZXhwZXJpbWVudCBmcmVlbHkgaW4gU2FuZGJveCBtb2RlPycsXG4gIHRpcDogJ1lvdSBjYW4gb3BlbiB0aGUgR2xvc3NhcnkgYW55dGltZSB0byByZXZpZXcgdGhlcm1vZHluYW1pY3MgdGVybXMgYW5kIGVxdWF0aW9ucy4nLFxuICBidXR0b25MYWJlbDogJ1N0YXJ0IE1pc3Npb25zIScsXG59O1xuXG5leHBvcnQgY29uc3QgQ0hBTExFTkdFX01JU1NJT05TOiBDaGFsbGVuZ2VNaXNzaW9uW10gPSBbXG4gIHtcbiAgICBpZDogJ21pc3Npb25fZ2VvdGhlcm1hbCcsXG4gICAgbnVtYmVyOiAxLFxuICAgIHRpdGxlOiAnR2VvdGhlcm1hbCBTdGVhbSBQbGFudCcsXG4gICAgY29udGV4dDogJ1VuZGVyZ3JvdW5kIGdlb3RoZXJtYWwgdmVudHMgY2FwIG91ciBib2lsZXIgYXQgNzAwIEsuIFR1bmUgdGhlIGNvbGQgY29vbGluZyB0b3dlciB0byBtYXhpbWl6ZSBlZmZpY2llbmN5IScsXG4gICAgb2JqZWN0aXZlVGV4dDogJ0NvbXBsZXRlIGEgY3ljbGUgd2l0aCBFbmdpbmUgRWZmaWNpZW5jeSA+PSA1NSUgd2hpbGUgVF9ob3QgPD0gNzAwIEsuJyxcbiAgICBjaGVjazogKHMpID0+XG4gICAgICBzLmxhc3RDeWNsZSAhPT0gbnVsbCAmJlxuICAgICAgcy50SG90IDw9IDcwMCAmJlxuICAgICAgcy5sYXN0Q3ljbGUuZW5naW5lRWZmaWNpZW5jeSA+PSAwLjU1LFxuICAgIHJld2FyZFRleHQ6ICdHZW90aGVybWFsIHR1cmJpbmUgYmFsYW5jZWQhIExvd2VyaW5nIFRfY29sZCBpcyBqdXN0IGFzIHBvd2VyZnVsIGFzIHJhaXNpbmcgVF9ob3QuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWlzc2lvbl9kaXN0cmljdCcsXG4gICAgbnVtYmVyOiAyLFxuICAgIHRpdGxlOiAnQ2FtcHVzIERpc3RyaWN0IEhlYXRpbmcgKENIUCknLFxuICAgIGNvbnRleHQ6ICdXaW50ZXIgaGFzIGFycml2ZWQhIFVzZSBDb2dlbmVyYXRpb24gdG8gaGVhdCBjYW1wdXMgZG9ybXMgd2hpbGUga2VlcGluZyBzZWFscyBsZWFrLWZyZWUuJyxcbiAgICBvYmplY3RpdmVUZXh0OiAnQ29tcGxldGUgYSBsZWFrLWZyZWUgY3ljbGUgd2l0aCBDb2dlbmVyYXRpb24gT04gYW5kIFBsYW50IEVmZmljaWVuY3kgPj0gODIlLicsXG4gICAgY2hlY2s6IChzKSA9PlxuICAgICAgcy5sYXN0Q3ljbGUgIT09IG51bGwgJiZcbiAgICAgIHMuY29nZW5lcmF0aW9uICYmXG4gICAgICAhcy5sYXN0Q3ljbGUuaGFkTGVha1RoaXNDeWNsZSAmJlxuICAgICAgcy5sYXN0Q3ljbGUucGxhbnRFZmZpY2llbmN5ID49IDAuODIsXG4gICAgcmV3YXJkVGV4dDogJ0NhbXB1cyBidWlsZGluZ3MgYXJlIGNvenkgYW5kIHdhcm0hIENvbWJpbmVkIEhlYXQgJiBQb3dlciBjYXB0dXJlcyBlbmVyZ3kgbW9zdCBwbGFudHMgd2FzdGUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWlzc2lvbl9wZWFrX3dvcmsnLFxuICAgIG51bWJlcjogMyxcbiAgICB0aXRsZTogJ1BlYWsgR3JpZCBPdXRwdXQnLFxuICAgIGNvbnRleHQ6ICdFdmVuaW5nIHBvd2VyIGRlbWFuZCBpcyBzcGlraW5nISBNYXhpbWl6ZSB0aGUgUFYtbG9vcCBhcmVhIHRvIGRlbGl2ZXIgaGVhdnkgbWVjaGFuaWNhbCB3b3JrLicsXG4gICAgb2JqZWN0aXZlVGV4dDogJ0NvbXBsZXRlIGEgc2luZ2xlIGN5Y2xlIHByb2R1Y2luZyA+PSAzNjAgSiBvZiBOZXQgTWVjaGFuaWNhbCBXb3JrIChXKS4nLFxuICAgIGNoZWNrOiAocykgPT5cbiAgICAgIHMubGFzdEN5Y2xlICE9PSBudWxsICYmXG4gICAgICBzLmxhc3RDeWNsZS5uZXRXb3JrID49IDM2MCxcbiAgICByZXdhcmRUZXh0OiAnR3JpZCBzdGFiaWxpemVkISBZb3UgYXJlIG5vdyBhIE1hc3RlciBvZiBUaGVybW9keW5hbWljc1x1MjAxNGtlZXAgZXhwZXJpbWVudGluZyBpbiBTYW5kYm94IG1vZGUhJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9FTlRSSUVTOiBHbG9zc2FyeUVudHJ5W10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnQ2Fybm90IExpbWl0JyxcbiAgICBmb3JtdWxhOiAnXHUwM0I3X21heCA9IDEgXHUyMjEyIChUX2NvbGQgLyBUX2hvdCknLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdUaGUgYWJzb2x1dGUgaGlnaGVzdCBlZmZpY2llbmN5IGFueSBoZWF0IGVuZ2luZSBjYW4gdGhlb3JldGljYWxseSByZWFjaCBiZXR3ZWVuIHR3byB0ZW1wZXJhdHVyZXMgbWVhc3VyZWQgaW4gS2VsdmluLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdBIGNvYWwgb3IgbnVjbGVhciBzdGVhbSB0dXJiaW5lIHJ1bm5pbmcgYXQgNjAwIEsgd2l0aCBhIDMwMCBLIHJpdmVyIGNvb2xpbmcgc2luayBjYW4gbmV2ZXIgY29udmVydCBtb3JlIHRoYW4gNTAlIG9mIGl0cyBoZWF0IGludG8gZWxlY3RyaWNpdHkuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdJc290aGVybWFsIFByb2Nlc3MnLFxuICAgIGZvcm11bGE6ICdUID0gY29uc3RhbnQgIChQIFx1MDBENyBWID0gY29uc3RhbnQpJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBzdGVwIHdoZXJlIGdhcyBleHBhbmRzIG9yIGNvbXByZXNzZXMgc2xvd2x5IHdoaWxlIHN0YXlpbmcgYXQgdGhlIGV4YWN0IHNhbWUgdGVtcGVyYXR1cmUgYnkgYWJzb3JiaW5nIG9yIHJlbGVhc2luZyBoZWF0LicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdIZWF0aW5nIGEgbWV0YWwgY3lsaW5kZXIgb24gYSBzdGVhZHkgYnVybmVyIHNvIHRoZSBnYXMgcHVzaGVzIGEgcGlzdG9uIHNtb290aGx5IHdpdGhvdXQgY29vbGluZyBvZmYuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdBZGlhYmF0aWMgUHJvY2VzcycsXG4gICAgZm9ybXVsYTogJ1EgPSAwICAoUCBcdTAwRDcgVl5cdTAzQjMgPSBjb25zdGFudCknLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIHN0ZXAgd2l0aCBjb21wbGV0ZSB0aGVybWFsIGluc3VsYXRpb25cdTIwMTR6ZXJvIGhlYXQgZW50ZXJzIG9yIGVzY2FwZXMsIHNvIGV4cGFuZGluZyBnYXMgY29vbHMgZG93biBhbmQgY29tcHJlc3NlZCBnYXMgaGVhdHMgdXAuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ1doZW4geW91IHB1bXAgdXAgYSBiaWN5Y2xlIHRpcmUgcXVpY2tseSwgdGhlIHB1bXAgYmFycmVsIGdldHMgaG90IGZyb20gYWRpYWJhdGljIGNvbXByZXNzaW9uIScsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnUFYtTG9vcCBXb3JrIEFyZWEnLFxuICAgIGZvcm11bGE6ICdXID0gXHUyMjJFIFAgZFYnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdUaGUgc2hhZGVkIGFyZWEgZW5jbG9zZWQgYnkgYSBjbG9zZWQgY3ljbGUgb24gYSBQcmVzc3VyZS1Wb2x1bWUgZ3JhcGguIEJpZ2dlciBlbmNsb3NlZCBhcmVhIG1lYW5zIG1vcmUgdXNlZnVsIG1lY2hhbmljYWwgd29yayBwZXIgdHVybi4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnQ2FyIGVuZ2luZXMgYW5kIHN0ZWFtIHBpc3RvbnMgbWVhc3VyZSBpbmRpY2F0b3IgZGlhZ3JhbXMgKFBWIGxvb3BzKSB0byB0dW5lIHZhbHZlIHRpbWluZyBhbmQgbWF4aW1pemUgaG9yc2Vwb3dlci4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0VudHJvcHknLFxuICAgIGZvcm11bGE6ICdcdTAzOTRTIFx1MjI2NSBRIC8gVCcsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgbWVhc3VyZSBvZiBob3cgc3ByZWFkLW91dCB0aGVybWFsIGVuZXJneSBiZWNvbWVzLiBCZWNhdXNlIHRvdGFsIGVudHJvcHkgY2Fubm90IGRlY3JlYXNlLCBzb21lIGhlYXQgbXVzdCBhbHdheXMgYmUgcmVqZWN0ZWQgdG8gYSBjb2xkZXIgcGxhY2UuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0EgaG90IGN1cCBvZiBjb2NvYSBuYXR1cmFsbHkgd2FybXMgdGhlIHJvb20gYXJvdW5kIGl0LCBuZXZlciBzcG9udGFuZW91c2x5IGZyZWV6aW5nIHRvIGJvaWwgaXRzZWxmIGhvdHRlci4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0NvZ2VuZXJhdGlvbiAoQ0hQKScsXG4gICAgZm9ybXVsYTogJ1x1MDNCN19wbGFudCA9IChXICsgUV9yZWNvdmVyZWQpIC8gUV9pbicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0NvbWJpbmVkIEhlYXQgYW5kIFBvd2VyOiBjYXB0dXJpbmcgdGhlIGxlZnRvdmVyIGV4aGF1c3QgaGVhdCB0aGF0IGFuIGVuZ2luZSBtdXN0IHJlamVjdCBhbmQgcGlwaW5nIGl0IHRvIGhlYXQgd2F0ZXIgb3IgYnVpbGRpbmdzLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdVbml2ZXJzaXRpZXMgYW5kIGhvc3BpdGFscyB1c2UgY29nZW5lcmF0aW9uIHR1cmJpbmVzIHRvIGdlbmVyYXRlIGVsZWN0cmljaXR5IHdoaWxlIHdhcm1pbmcgY2xhc3Nyb29tcyBhbmQgaG90LXdhdGVyIHRhbmtzIGF0IG92ZXIgODAlIHRvdGFsIGVmZmljaWVuY3kuJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHR5cGUge1xuICBDYXJub3RQaGFzZUluZGV4LFxuICBDeWNsZU1ldHJpY3MsXG4gIEdhc1BhcnRpY2xlLFxuICBQVlBvaW50LFxuICBTdGVhbVB1ZmYsXG4gIFZhbHZlTGVha1N0YXRlLFxufSBmcm9tICcuL3R5cGVzJztcblxuLy8gSWRlYWwgbW9uYXRvbWljIGdhcyBjb25zdGFudHMgKHNjYWxlZCBmb3IgY2xlYW4gSy0xMiByZWFkYWJsZSBrUGEsIEwsIGFuZCBKb3VsZXMpXG5leHBvcnQgY29uc3QgR0FNTUEgPSA1IC8gMzsgLy8gMS42NjY3IFx1MjAxNCBzdGVlcCwgdmlzdWFsbHkgZGlzdGluY3QgYWRpYWJhdHMgdnMgaXNvdGhlcm1zXG5leHBvcnQgY29uc3QgTlJfU0NBTEUgPSAxLjA7IC8vIFAgKGtQYSkgKiBWIChMKSA9IG5SICogVCAoSyksIHNvIDEga1BhKkwgPSAxIEpvdWxlIVxuZXhwb3J0IGNvbnN0IFZfTUlOX0JBU0UgPSAxLjA7IC8vIFN0YXJ0aW5nIGNvbXByZXNzZWQgdm9sdW1lIFYxIChMaXRlcnMpXG5leHBvcnQgY29uc3QgRVhQQU5TSU9OX1JBVElPID0gMi4xNTsgLy8gVjIgLyBWMSBpc290aGVybWFsIGV4cGFuc2lvbiByYXRpb1xuZXhwb3J0IGNvbnN0IENPR0VOX1JFQ09WRVJZX0ZSQUNUSU9OID0gMC42MjsgLy8gRnJhY3Rpb24gb2YgUV9vdXQgcmVjb3ZlcmVkIGFzIHVzZWZ1bCB0aGVybWFsIGhlYXRpbmdcblxuZXhwb3J0IGludGVyZmFjZSBDYXJub3RDb3JuZXJzIHtcbiAgdjE6IG51bWJlcjtcbiAgcDE6IG51bWJlcjtcbiAgdjI6IG51bWJlcjtcbiAgcDI6IG51bWJlcjtcbiAgdjM6IG51bWJlcjtcbiAgcDM6IG51bWJlcjtcbiAgdjQ6IG51bWJlcjtcbiAgcDQ6IG51bWJlcjtcbiAgdkF4aXNNYXg6IG51bWJlcjtcbiAgcEF4aXNNYXg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIENhcm5vdEVuZ2luZVNpbSB7XG4gIHRIb3QgPSA2MDA7IC8vIEtlbHZpbiBbNDUwLi45MDBdXG4gIHRDb2xkID0gMzAwOyAvLyBLZWx2aW4gWzI1MC4uNDAwXVxuXG4gIC8vIEN5Y2xlIHByb2dyZXNzaW9uXG4gIHBoYXNlOiBDYXJub3RQaGFzZUluZGV4ID0gMDtcbiAgcGhhc2VQcm9ncmVzcyA9IDA7IC8vIDAuLjEgd2l0aGluIGN1cnJlbnQgcGhhc2VcbiAgZmx5d2hlZWxBbmdsZSA9IDA7XG4gIGZseXdoZWVsQW5ndWxhclZlbCA9IDA7XG5cbiAgLy8gTGl2ZSBwaHlzaWNhbCBzdGF0ZVxuICB2b2x1bWUgPSBWX01JTl9CQVNFO1xuICBwcmVzc3VyZSA9IDYwMDtcbiAgaWRlYWxQcmVzc3VyZSA9IDYwMDtcbiAgdGVtcGVyYXR1cmUgPSA2MDA7XG4gIHByZXNzdXJlQmxlZWQgPSAwOyAvLyAwLi4wLjM4IGZyYWN0aW9uYWwgZHJvcCBjYXVzZWQgYnkgdmFsdmUgbGVha1xuXG4gIC8vIEFjdGl2ZSBjeWNsZSBpbnRlZ3JhdGlvblxuICB0cmFjZWRMb29wOiBQVlBvaW50W10gPSBbXTtcbiAgbGFzdENvbXBsZXRlZExvb3A6IFBWUG9pbnRbXSA9IFtdO1xuICBjdXJyZW50Q3ljbGVXb3JrID0gMDtcbiAgY3VycmVudEN5Y2xlUUluID0gMDtcbiAgY3VycmVudEN5Y2xlUU91dCA9IDA7XG4gIGhhZExlYWtUaGlzQ3ljbGUgPSBmYWxzZTtcblxuICAvLyBSZXN1bHRzICYgc3RhdHNcbiAgbGFzdEN5Y2xlOiBDeWNsZU1ldHJpY3MgfCBudWxsID0gbnVsbDtcbiAgY3ljbGVzQ29tcGxldGVkID0gMDtcbiAgdG90YWxOZXRXb3JrID0gMDtcbiAgY2xlYW5DeWNsZXNTdHJlYWsgPSAwO1xuICBzY29yZSA9IDA7XG5cbiAgLy8gRmVhdHVyZXNcbiAgY29nZW5lcmF0aW9uID0gZmFsc2U7XG4gIGF1dG9DeWNsZSA9IGZhbHNlO1xuICBsZWFrc0VuYWJsZWQgPSBmYWxzZTtcbiAgbGVhazogVmFsdmVMZWFrU3RhdGUgPSB7XG4gICAgYWN0aXZlOiBmYWxzZSxcbiAgICB2YWx2ZTogJ2V4aGF1c3QnLFxuICAgIHNldmVyaXR5OiAwLFxuICAgIGNvb2xkb3duOiA4LFxuICAgIHRpZ2h0ZW5GbGFzaDogMCxcbiAgICBsZWFrc0ZpeGVkVG90YWw6IDAsXG4gIH07XG5cbiAgLy8gVmlzdWFsIHBhcnRpY2xlc1xuICBwYXJ0aWNsZXM6IEdhc1BhcnRpY2xlW10gPSBbXTtcbiAgc3RlYW1QdWZmczogU3RlYW1QdWZmW10gPSBbXTtcbiAgaGVhdEZsb3dQaGFzZSA9IDA7XG4gIGNvZ2VuRmxvd1BoYXNlID0gMDtcbiAgY3ljbGVDZWxlYnJhdGVUaW1lciA9IDA7XG5cbiAgLy8gQ2FsbGJhY2sgaG9va3NcbiAgb25QaGFzZUNoYW5nZT86IChuZXdQaGFzZTogQ2Fybm90UGhhc2VJbmRleCkgPT4gdm9pZDtcbiAgb25DeWNsZUNvbXBsZXRlPzogKG1ldHJpY3M6IEN5Y2xlTWV0cmljcykgPT4gdm9pZDtcbiAgb25MZWFrVHJpZ2dlcmVkPzogKHZhbHZlOiAnaW50YWtlJyB8ICdleGhhdXN0JykgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmluaXRQYXJ0aWNsZXMoMzgpO1xuICAgIHRoaXMuc3luY1N0YXRlRnJvbVBoYXNlKCk7XG4gICAgdGhpcy50cmFjZWRMb29wID0gW1xuICAgICAgeyB2OiB0aGlzLnZvbHVtZSwgcDogdGhpcy5wcmVzc3VyZSwgdDogdGhpcy50ZW1wZXJhdHVyZSwgcGhhc2U6IDAgfSxcbiAgICBdO1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0UGFydGljbGVzKGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoaSAqIDIuMzk5OTYpICUgKE1hdGguUEkgKiAyKTtcbiAgICAgIGNvbnN0IHNwZWVkID0gMC4zNSArIChpICUgNykgKiAwLjA4O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IDAuMSArICgoaSAqIDAuNjE4MDMzKSAlIDAuOCksXG4gICAgICAgIHk6IDAuMSArICgoaSAqIDAuMzgxOTY2KSAlIDAuOCksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICByYWRpdXM6IDMuMiArIChpICUgMykgKiAwLjcsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBnZXRDYXJub3RMaW1pdCgpOiBudW1iZXIge1xuICAgIHJldHVybiBNYXRoLm1heCgwLCAxIC0gdGhpcy50Q29sZCAvIHRoaXMudEhvdCk7XG4gIH1cblxuICBnZXRDb3JuZXJzKCk6IENhcm5vdENvcm5lcnMge1xuICAgIGNvbnN0IHYxID0gVl9NSU5fQkFTRTtcbiAgICBjb25zdCB2MiA9IHYxICogRVhQQU5TSU9OX1JBVElPO1xuICAgIGNvbnN0IHRlbXBSYXRpbyA9IHRoaXMudEhvdCAvIHRoaXMudENvbGQ7XG4gICAgLy8gQWRpYWJhdGljIHJlbGF0aW9uOiBUICogVl4oZ2FtbWEgLSAxKSA9IGNvbnN0ID0+IFYzIC8gVjIgPSAoVGggLyBUYyleKDEvKGdhbW1hIC0gMSkpXG4gICAgLy8gQ2FwIHZvbHVtZSByYXRpbyBncmFjZWZ1bGx5IHNvIGV4dHJlbWUgdGVtcHMgc3RpbGwgbG9vayBsZWdpYmxlIG9uIHRoZSBQViBncmFwaFxuICAgIGNvbnN0IGFkaWFiYXRpY1ZvbFJhdGlvID0gTWF0aC5taW4oTWF0aC5wb3codGVtcFJhdGlvLCAxIC8gKEdBTU1BIC0gMSkpLCA0LjIpO1xuICAgIGNvbnN0IHYzID0gdjIgKiBhZGlhYmF0aWNWb2xSYXRpbztcbiAgICBjb25zdCB2NCA9IHYxICogYWRpYWJhdGljVm9sUmF0aW87XG5cbiAgICBjb25zdCBwMSA9IChOUl9TQ0FMRSAqIHRoaXMudEhvdCkgLyB2MTtcbiAgICBjb25zdCBwMiA9IChOUl9TQ0FMRSAqIHRoaXMudEhvdCkgLyB2MjtcbiAgICBjb25zdCBwMyA9IChOUl9TQ0FMRSAqIHRoaXMudENvbGQpIC8gdjM7XG4gICAgY29uc3QgcDQgPSAoTlJfU0NBTEUgKiB0aGlzLnRDb2xkKSAvIHY0O1xuXG4gICAgY29uc3QgdkF4aXNNYXggPSBNYXRoLmNlaWwoKHYzICogMS4xOCkgLyAyKSAqIDI7XG4gICAgY29uc3QgcEF4aXNNYXggPSBNYXRoLmNlaWwoKHAxICogMS4xNikgLyAxMDApICogMTAwO1xuXG4gICAgcmV0dXJuIHsgdjEsIHAxLCB2MiwgcDIsIHYzLCBwMywgdjQsIHA0LCB2QXhpc01heCwgcEF4aXNNYXggfTtcbiAgfVxuXG4gIHNldFRlbXBlcmF0dXJlcyh0SG90OiBudW1iZXIsIHRDb2xkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkSG90ID0gTWF0aC5tYXgoNDUwLCBNYXRoLm1pbig5MDAsIE1hdGgucm91bmQodEhvdCkpKTtcbiAgICBjb25zdCBjbGFtcGVkQ29sZCA9IE1hdGgubWF4KDI1MCwgTWF0aC5taW4oNDAwLCBNYXRoLnJvdW5kKHRDb2xkKSkpO1xuICAgIGlmIChjbGFtcGVkSG90IC0gY2xhbXBlZENvbGQgPCAxMDApIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy50SG90ID0gY2xhbXBlZEhvdDtcbiAgICB0aGlzLnRDb2xkID0gY2xhbXBlZENvbGQ7XG4gICAgdGhpcy5zeW5jU3RhdGVGcm9tUGhhc2UoKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBDb21wdXRlIGlkZWFsIChWLCBQLCBUKSBhdCBhIGdpdmVuIChwaGFzZSwgdSBpbiBbMC4uMV0pXG4gICAqL1xuICBzYW1wbGVJZGVhbFN0YXRlKHBoYXNlOiBDYXJub3RQaGFzZUluZGV4LCB1OiBudW1iZXIpOiB7IHY6IG51bWJlcjsgcDogbnVtYmVyOyB0OiBudW1iZXIgfSB7XG4gICAgY29uc3QgYyA9IHRoaXMuZ2V0Q29ybmVycygpO1xuICAgIGNvbnN0IHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB1KSk7XG5cbiAgICBpZiAocGhhc2UgPT09IDApIHtcbiAgICAgIC8vIElzb3RoZXJtYWwgZXhwYW5zaW9uOiBWMSAtPiBWMiBhdCBUX2hvdFxuICAgICAgY29uc3QgdiA9IGMudjEgKyAoYy52MiAtIGMudjEpICogdDtcbiAgICAgIGNvbnN0IHRlbXAgPSB0aGlzLnRIb3Q7XG4gICAgICBjb25zdCBwID0gKE5SX1NDQUxFICogdGVtcCkgLyB2O1xuICAgICAgcmV0dXJuIHsgdiwgcCwgdDogdGVtcCB9O1xuICAgIH0gZWxzZSBpZiAocGhhc2UgPT09IDEpIHtcbiAgICAgIC8vIEFkaWFiYXRpYyBleHBhbnNpb246IFYyIC0+IFYzLCBQID0gUDIgKiAoVjIvVileZ2FtbWFcbiAgICAgIGNvbnN0IHYgPSBjLnYyICsgKGMudjMgLSBjLnYyKSAqIHQ7XG4gICAgICAvLyBCbGVuZCBleHBvbmVudCBzbGlnaHRseSBpZiBhZGlhYmF0aWNWb2xSYXRpbyB3YXMgY2FwcGVkIHNvIGN1cnZlIG1lZXRzICh2MywgcDMpIGNsZWFubHlcbiAgICAgIGNvbnN0IGVmZkdhbW1hID0gTWF0aC5sb2coYy5wMiAvIGMucDMpIC8gTWF0aC5sb2coYy52MyAvIGMudjIpO1xuICAgICAgY29uc3QgcCA9IGMucDIgKiBNYXRoLnBvdyhjLnYyIC8gdiwgZWZmR2FtbWEpO1xuICAgICAgY29uc3QgdGVtcCA9IChwICogdikgLyBOUl9TQ0FMRTtcbiAgICAgIHJldHVybiB7IHYsIHAsIHQ6IHRlbXAgfTtcbiAgICB9IGVsc2UgaWYgKHBoYXNlID09PSAyKSB7XG4gICAgICAvLyBJc290aGVybWFsIGNvbXByZXNzaW9uOiBWMyAtPiBWNCBhdCBUX2NvbGRcbiAgICAgIGNvbnN0IHYgPSBjLnYzICsgKGMudjQgLSBjLnYzKSAqIHQ7XG4gICAgICBjb25zdCB0ZW1wID0gdGhpcy50Q29sZDtcbiAgICAgIGNvbnN0IHAgPSAoTlJfU0NBTEUgKiB0ZW1wKSAvIHY7XG4gICAgICByZXR1cm4geyB2LCBwLCB0OiB0ZW1wIH07XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIEFkaWFiYXRpYyBjb21wcmVzc2lvbjogVjQgLT4gVjFcbiAgICAgIGNvbnN0IHYgPSBjLnY0ICsgKGMudjEgLSBjLnY0KSAqIHQ7XG4gICAgICBjb25zdCBlZmZHYW1tYSA9IE1hdGgubG9nKGMucDEgLyBjLnA0KSAvIE1hdGgubG9nKGMudjQgLyBjLnYxKTtcbiAgICAgIGNvbnN0IHAgPSBjLnA0ICogTWF0aC5wb3coYy52NCAvIHYsIGVmZkdhbW1hKTtcbiAgICAgIGNvbnN0IHRlbXAgPSAocCAqIHYpIC8gTlJfU0NBTEU7XG4gICAgICByZXR1cm4geyB2LCBwLCB0OiB0ZW1wIH07XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jU3RhdGVGcm9tUGhhc2UoKTogdm9pZCB7XG4gICAgY29uc3QgaWRlYWwgPSB0aGlzLnNhbXBsZUlkZWFsU3RhdGUodGhpcy5waGFzZSwgdGhpcy5waGFzZVByb2dyZXNzKTtcbiAgICB0aGlzLnZvbHVtZSA9IGlkZWFsLnY7XG4gICAgdGhpcy5pZGVhbFByZXNzdXJlID0gaWRlYWwucDtcbiAgICAvLyBWYWx2ZSBsZWFrIHJlZHVjZXMgYWN0dWFsIHByZXNzdXJlIGJlbG93IGlkZWFsIGN1cnZlIGR1cmluZyBleHBhbnNpb24vaGlnaC1wcmVzc3VyZSBwaGFzZXNcbiAgICB0aGlzLnByZXNzdXJlID0gTWF0aC5tYXgoMjAsIGlkZWFsLnAgKiAoMSAtIHRoaXMucHJlc3N1cmVCbGVlZCkpO1xuICAgIHRoaXMudGVtcGVyYXR1cmUgPSBpZGVhbC50O1xuICB9XG5cbiAgLyoqXG4gICAqIE5vcm1hbGl6ZWQgcGlzdG9uIGhlaWdodCAwIChtb3N0IGNvbXByZXNzZWQsIFYxKSB0byAxIChtb3N0IGV4cGFuZGVkLCBWMylcbiAgICovXG4gIGdldE5vcm1hbGl6ZWRWb2x1bWUoKTogbnVtYmVyIHtcbiAgICBjb25zdCBjID0gdGhpcy5nZXRDb3JuZXJzKCk7XG4gICAgcmV0dXJuIE1hdGgubWF4KDAsIE1hdGgubWluKDEsICh0aGlzLnZvbHVtZSAtIGMudjEpIC8gKGMudjMgLSBjLnYxKSkpO1xuICB9XG5cbiAgLyoqXG4gICAqIEFkdmFuY2UgdGhlIENhcm5vdCBjeWNsZSBieSBgZGVsdGFQcm9ncmVzc2AgKHdoZXJlIDEuMCA9IG9uZSBmdWxsIHBoYXNlLCA0LjAgPSBmdWxsIGN5Y2xlKVxuICAgKi9cbiAgYWR2YW5jZUN5Y2xlKGRlbHRhUHJvZ3Jlc3M6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChkZWx0YVByb2dyZXNzIDw9IDApIHJldHVybjtcblxuICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKGRlbHRhUHJvZ3Jlc3MgLyAwLjA0KSk7XG4gICAgY29uc3Qgc3RlcERlbHRhID0gZGVsdGFQcm9ncmVzcyAvIHN0ZXBzO1xuXG4gICAgZm9yIChsZXQgcyA9IDA7IHMgPCBzdGVwczsgcysrKSB7XG4gICAgICBsZXQgcmVtYWluaW5nID0gc3RlcERlbHRhO1xuXG4gICAgICB3aGlsZSAocmVtYWluaW5nID4gMWUtOSkge1xuICAgICAgICBjb25zdCBwcmV2ViA9IHRoaXMudm9sdW1lO1xuICAgICAgICBjb25zdCBwcmV2UCA9IHRoaXMucHJlc3N1cmU7XG4gICAgICAgIGNvbnN0IGFjdGl2ZVBoYXNlID0gdGhpcy5waGFzZTtcblxuICAgICAgICBjb25zdCBkaXN0VG9FbmQgPSAxIC0gdGhpcy5waGFzZVByb2dyZXNzO1xuICAgICAgICBjb25zdCB3aWxsQ29tcGxldGUgPSByZW1haW5pbmcgPj0gZGlzdFRvRW5kIC0gMWUtOTtcbiAgICAgICAgY29uc3QgY2h1bmsgPSB3aWxsQ29tcGxldGUgPyBkaXN0VG9FbmQgOiByZW1haW5pbmc7XG5cbiAgICAgICAgdGhpcy5waGFzZVByb2dyZXNzID0gd2lsbENvbXBsZXRlID8gMSA6IHRoaXMucGhhc2VQcm9ncmVzcyArIGNodW5rO1xuICAgICAgICB0aGlzLmZseXdoZWVsQW5ndWxhclZlbCA9IE1hdGgubWluKDguNSwgdGhpcy5mbHl3aGVlbEFuZ3VsYXJWZWwgKyBjaHVuayAqIDYuNSk7XG4gICAgICAgIHJlbWFpbmluZyAtPSBjaHVuaztcblxuICAgICAgICB0aGlzLnN5bmNTdGF0ZUZyb21QaGFzZSgpO1xuXG4gICAgICAgIC8vIFRyYXBlem9pZGFsIGludGVncmF0aW9uIG9mIFAgZFYgZm9yIG5ldCBtZWNoYW5pY2FsIHdvcmsgKEopXG4gICAgICAgIGNvbnN0IGRWID0gdGhpcy52b2x1bWUgLSBwcmV2VjtcbiAgICAgICAgY29uc3QgYXZnUCA9IDAuNSAqIChwcmV2UCArIHRoaXMucHJlc3N1cmUpO1xuICAgICAgICB0aGlzLmN1cnJlbnRDeWNsZVdvcmsgKz0gYXZnUCAqIGRWO1xuXG4gICAgICAgIC8vIFRyYWNrIGhlYXQgaW5wdXQgZHVyaW5nIFBoYXNlIDAgKElzb3RoZXJtYWwgRXhwYW5zaW9uKSBhbmQgaGVhdCByZWplY3RlZCBkdXJpbmcgUGhhc2UgMlxuICAgICAgICBpZiAoYWN0aXZlUGhhc2UgPT09IDAgJiYgZFYgPiAwKSB7XG4gICAgICAgICAgdGhpcy5jdXJyZW50Q3ljbGVRSW4gKz0gdGhpcy5pZGVhbFByZXNzdXJlICogZFY7XG4gICAgICAgIH0gZWxzZSBpZiAoYWN0aXZlUGhhc2UgPT09IDIgJiYgZFYgPCAwKSB7XG4gICAgICAgICAgdGhpcy5jdXJyZW50Q3ljbGVRT3V0ICs9IE1hdGguYWJzKHRoaXMuaWRlYWxQcmVzc3VyZSAqIGRWKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh0aGlzLmxlYWsuYWN0aXZlKSB7XG4gICAgICAgICAgdGhpcy5oYWRMZWFrVGhpc0N5Y2xlID0gdHJ1ZTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFJlY29yZCB0cmFjZSBwb2ludCBhdCBjb3JuZXJzIG9yIHdoZW4gbW92ZWQgbm90aWNlYWJseVxuICAgICAgICBjb25zdCBsYXN0ID0gdGhpcy50cmFjZWRMb29wW3RoaXMudHJhY2VkTG9vcC5sZW5ndGggLSAxXTtcbiAgICAgICAgaWYgKFxuICAgICAgICAgIHdpbGxDb21wbGV0ZSB8fFxuICAgICAgICAgICFsYXN0IHx8XG4gICAgICAgICAgTWF0aC5oeXBvdCh0aGlzLnZvbHVtZSAtIGxhc3QudiwgKHRoaXMucHJlc3N1cmUgLSBsYXN0LnApIC8gMTQwKSA+IDAuMDVcbiAgICAgICAgKSB7XG4gICAgICAgICAgdGhpcy50cmFjZWRMb29wLnB1c2goe1xuICAgICAgICAgICAgdjogdGhpcy52b2x1bWUsXG4gICAgICAgICAgICBwOiB0aGlzLnByZXNzdXJlLFxuICAgICAgICAgICAgdDogdGhpcy50ZW1wZXJhdHVyZSxcbiAgICAgICAgICAgIHBoYXNlOiBhY3RpdmVQaGFzZSxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh3aWxsQ29tcGxldGUpIHtcbiAgICAgICAgICBjb25zdCBuZXh0UGhhc2UgPSAoKHRoaXMucGhhc2UgKyAxKSAlIDQpIGFzIENhcm5vdFBoYXNlSW5kZXg7XG4gICAgICAgICAgdGhpcy5waGFzZSA9IG5leHRQaGFzZTtcbiAgICAgICAgICB0aGlzLnBoYXNlUHJvZ3Jlc3MgPSAwO1xuICAgICAgICAgIHRoaXMuc3luY1N0YXRlRnJvbVBoYXNlKCk7XG4gICAgICAgICAgdGhpcy5vblBoYXNlQ2hhbmdlPy4obmV4dFBoYXNlKTtcblxuICAgICAgICAgIGlmIChuZXh0UGhhc2UgPT09IDApIHtcbiAgICAgICAgICAgIHRoaXMuZmluaXNoQ3ljbGUoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogRHJpdmUgdGhlIHBpc3RvbiBkaXJlY3RseSB0b3dhcmQgYSB0YXJnZXQgbm9ybWFsaXplZCB2b2x1bWUgKHVzZWQgd2hlbiBkcmFnZ2luZyB0aGUgcGlzdG9uIGhhbmRsZSlcbiAgICovXG4gIGRyYWdUb3dhcmROb3JtYWxpemVkVm9sdW1lKHRhcmdldE5vcm1WOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdXJyZW50Tm9ybVYgPSB0aGlzLmdldE5vcm1hbGl6ZWRWb2x1bWUoKTtcbiAgICBjb25zdCBpc0V4cGFuZGluZyA9IHRoaXMucGhhc2UgPT09IDAgfHwgdGhpcy5waGFzZSA9PT0gMTtcbiAgICBjb25zdCBkaWZmID0gdGFyZ2V0Tm9ybVYgLSBjdXJyZW50Tm9ybVY7XG5cbiAgICAvLyBPbmx5IGFkdmFuY2UgZm9yd2FyZCBhbG9uZyB0aGUgY3VycmVudCB0aGVybW9keW5hbWljIGRpcmVjdGlvblxuICAgIGlmIChpc0V4cGFuZGluZyAmJiBkaWZmID4gMC4wMDQpIHtcbiAgICAgIHRoaXMuYWR2YW5jZUN5Y2xlKE1hdGgubWluKDAuMTgsIGRpZmYgKiAxLjY1KSk7XG4gICAgfSBlbHNlIGlmICghaXNFeHBhbmRpbmcgJiYgZGlmZiA8IC0wLjAwNCkge1xuICAgICAgdGhpcy5hZHZhbmNlQ3ljbGUoTWF0aC5taW4oMC4xOCwgTWF0aC5hYnMoZGlmZikgKiAxLjY1KSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hDeWNsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBxSW4gPSBNYXRoLm1heCgxLCB0aGlzLmN1cnJlbnRDeWNsZVFJbik7XG4gICAgY29uc3QgY2Fybm90TGltaXQgPSB0aGlzLmdldENhcm5vdExpbWl0KCk7XG4gICAgLy8gTmV0IHdvcmsgaXMgYm91bmRlZCBzdHJpY3RseSBieSBDYXJub3QgbGltaXQgKiBRX2luIChudW1lcmljYWwgc2FmZXR5KVxuICAgIGNvbnN0IG1heFRoZW9yZXRpY2FsV29yayA9IHFJbiAqIGNhcm5vdExpbWl0O1xuICAgIGNvbnN0IG5ldFdvcmsgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihtYXhUaGVvcmV0aWNhbFdvcmssIHRoaXMuY3VycmVudEN5Y2xlV29yaykpO1xuICAgIGNvbnN0IHFPdXQgPSBNYXRoLm1heCgwLCBxSW4gLSBuZXRXb3JrKTtcbiAgICBjb25zdCBxUmVjb3ZlcmVkID0gdGhpcy5jb2dlbmVyYXRpb24gPyBxT3V0ICogQ09HRU5fUkVDT1ZFUllfRlJBQ1RJT04gOiAwO1xuXG4gICAgY29uc3QgZW5naW5lRWZmaWNpZW5jeSA9IE1hdGgubWluKGNhcm5vdExpbWl0LCBuZXRXb3JrIC8gcUluKTtcbiAgICBjb25zdCBwbGFudEVmZmljaWVuY3kgPSBNYXRoLm1pbigwLjk1LCAobmV0V29yayArIHFSZWNvdmVyZWQpIC8gcUluKTtcblxuICAgIGNvbnN0IG1ldHJpY3M6IEN5Y2xlTWV0cmljcyA9IHtcbiAgICAgIHFJbixcbiAgICAgIHFPdXQsXG4gICAgICBxUmVjb3ZlcmVkLFxuICAgICAgbmV0V29yayxcbiAgICAgIGVuZ2luZUVmZmljaWVuY3ksXG4gICAgICBjYXJub3RMaW1pdCxcbiAgICAgIHBsYW50RWZmaWNpZW5jeSxcbiAgICAgIGhhZExlYWtUaGlzQ3ljbGU6IHRoaXMuaGFkTGVha1RoaXNDeWNsZSxcbiAgICB9O1xuXG4gICAgdGhpcy5sYXN0Q3ljbGUgPSBtZXRyaWNzO1xuICAgIHRoaXMubGFzdENvbXBsZXRlZExvb3AgPSBbLi4udGhpcy50cmFjZWRMb29wXTtcbiAgICB0aGlzLnRyYWNlZExvb3AgPSBbXG4gICAgICB7IHY6IHRoaXMudm9sdW1lLCBwOiB0aGlzLnByZXNzdXJlLCB0OiB0aGlzLnRlbXBlcmF0dXJlLCBwaGFzZTogMCB9LFxuICAgIF07XG5cbiAgICB0aGlzLmN5Y2xlc0NvbXBsZXRlZCArPSAxO1xuICAgIHRoaXMudG90YWxOZXRXb3JrICs9IG5ldFdvcms7XG4gICAgaWYgKCF0aGlzLmhhZExlYWtUaGlzQ3ljbGUpIHtcbiAgICAgIHRoaXMuY2xlYW5DeWNsZXNTdHJlYWsgKz0gMTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jbGVhbkN5Y2xlc1N0cmVhayA9IDA7XG4gICAgfVxuXG4gICAgLy8gU2NvcmUgcmV3YXJkcyBlZmZpY2llbnQgd29yayArIGNsZWFuIGN5Y2xlcyArIGNvZ2VuZXJhdGlvbiB1dGlsaXphdGlvblxuICAgIGNvbnN0IGN5Y2xlUG9pbnRzID0gTWF0aC5yb3VuZChcbiAgICAgIG5ldFdvcmsgKiAwLjUgKyBwbGFudEVmZmljaWVuY3kgKiAxMjAgKyAodGhpcy5oYWRMZWFrVGhpc0N5Y2xlID8gMCA6IDQwKVxuICAgICk7XG4gICAgdGhpcy5zY29yZSArPSBjeWNsZVBvaW50cztcbiAgICB0aGlzLmN5Y2xlQ2VsZWJyYXRlVGltZXIgPSAxLjY7XG5cbiAgICAvLyBSZXNldCBhY2N1bXVsYXRvcnNcbiAgICB0aGlzLmN1cnJlbnRDeWNsZVdvcmsgPSAwO1xuICAgIHRoaXMuY3VycmVudEN5Y2xlUUluID0gMDtcbiAgICB0aGlzLmN1cnJlbnRDeWNsZVFPdXQgPSAwO1xuICAgIHRoaXMuaGFkTGVha1RoaXNDeWNsZSA9IHRoaXMubGVhay5hY3RpdmU7XG5cbiAgICB0aGlzLm9uQ3ljbGVDb21wbGV0ZT8uKG1ldHJpY3MpO1xuICB9XG5cbiAgdHJpZ2dlckxlYWsodmFsdmU/OiAnaW50YWtlJyB8ICdleGhhdXN0Jyk6IHZvaWQge1xuICAgIGlmICh0aGlzLmxlYWsuYWN0aXZlKSByZXR1cm47XG4gICAgdGhpcy5sZWFrLmFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5sZWFrLnZhbHZlID0gdmFsdmUgPz8gKE1hdGgucmFuZG9tKCkgPCAwLjUgPyAnaW50YWtlJyA6ICdleGhhdXN0Jyk7XG4gICAgdGhpcy5sZWFrLnNldmVyaXR5ID0gMC4xNTtcbiAgICB0aGlzLmhhZExlYWtUaGlzQ3ljbGUgPSB0cnVlO1xuICAgIHRoaXMub25MZWFrVHJpZ2dlcmVkPy4odGhpcy5sZWFrLnZhbHZlKTtcbiAgfVxuXG4gIHRpZ2h0ZW5TZWFsKCk6IGJvb2xlYW4ge1xuICAgIGlmICghdGhpcy5sZWFrLmFjdGl2ZSkge1xuICAgICAgLy8gU3RpbGwgZ2l2ZSBzdWJ0bGUgdmlzdWFsIGZlZWRiYWNrIGV2ZW4gaWYgYWxyZWFkeSB0aWdodFxuICAgICAgdGhpcy5sZWFrLnRpZ2h0ZW5GbGFzaCA9IDAuMzU7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIHRoaXMubGVhay5hY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmxlYWsuc2V2ZXJpdHkgPSAwO1xuICAgIHRoaXMubGVhay5jb29sZG93biA9IDExICsgTWF0aC5yYW5kb20oKSAqIDY7XG4gICAgdGhpcy5sZWFrLnRpZ2h0ZW5GbGFzaCA9IDAuNzU7XG4gICAgdGhpcy5sZWFrLmxlYWtzRml4ZWRUb3RhbCArPSAxO1xuICAgIHRoaXMuc2NvcmUgKz0gMzU7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICB1cGRhdGUoZHQ6IG51bWJlciwgaXNEcml2aW5nOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3Qgc2FmZUR0ID0gTWF0aC5taW4oZHQsIDAuMDUpO1xuXG4gICAgLy8gQWR2YW5jZSBjeWNsZSBpZiBob2xkaW5nIGRyaXZlIGJ1dHRvbiBvciBhdXRvLWN5Y2xlIGlzIGFjdGl2ZVxuICAgIGlmIChpc0RyaXZpbmcpIHtcbiAgICAgIHRoaXMuYWR2YW5jZUN5Y2xlKHNhZmVEdCAqIDAuNzgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5hdXRvQ3ljbGUpIHtcbiAgICAgIHRoaXMuYWR2YW5jZUN5Y2xlKHNhZmVEdCAqIDAuNDIpO1xuICAgIH1cblxuICAgIC8vIEZseXdoZWVsIGluZXJ0aWEgJiBkZWNheVxuICAgIHRoaXMuZmx5d2hlZWxBbmdsZSA9ICh0aGlzLmZseXdoZWVsQW5nbGUgKyB0aGlzLmZseXdoZWVsQW5ndWxhclZlbCAqIHNhZmVEdCkgJSAoTWF0aC5QSSAqIDIpO1xuICAgIHRoaXMuZmx5d2hlZWxBbmd1bGFyVmVsICo9IE1hdGgucG93KDAuMTgsIHNhZmVEdCk7XG4gICAgaWYgKHRoaXMuZmx5d2hlZWxBbmd1bGFyVmVsIDwgMC4wNSkgdGhpcy5mbHl3aGVlbEFuZ3VsYXJWZWwgPSAwO1xuXG4gICAgLy8gVGhlcm1hbCBhcnJvdyBhbmltYXRpb24gdGltZXJzXG4gICAgdGhpcy5oZWF0Rmxvd1BoYXNlID0gKHRoaXMuaGVhdEZsb3dQaGFzZSArIHNhZmVEdCAqIDEuOCkgJSAxO1xuICAgIHRoaXMuY29nZW5GbG93UGhhc2UgPSAodGhpcy5jb2dlbkZsb3dQaGFzZSArIHNhZmVEdCAqIDEuNCkgJSAxO1xuICAgIGlmICh0aGlzLmN5Y2xlQ2VsZWJyYXRlVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmN5Y2xlQ2VsZWJyYXRlVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmN5Y2xlQ2VsZWJyYXRlVGltZXIgLSBzYWZlRHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5sZWFrLnRpZ2h0ZW5GbGFzaCA+IDApIHtcbiAgICAgIHRoaXMubGVhay50aWdodGVuRmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLmxlYWsudGlnaHRlbkZsYXNoIC0gc2FmZUR0KTtcbiAgICB9XG5cbiAgICAvLyBMZWFrIGxpZmVjeWNsZSAmIHNsb3cgcHJlc3N1cmUgYmxlZWQtb2ZmXG4gICAgaWYgKHRoaXMubGVha3NFbmFibGVkICYmICF0aGlzLmxlYWsuYWN0aXZlKSB7XG4gICAgICB0aGlzLmxlYWsuY29vbGRvd24gLT0gc2FmZUR0O1xuICAgICAgaWYgKHRoaXMubGVhay5jb29sZG93biA8PSAwKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckxlYWsoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5sZWFrLmFjdGl2ZSkge1xuICAgICAgdGhpcy5sZWFrLnNldmVyaXR5ID0gTWF0aC5taW4oMSwgdGhpcy5sZWFrLnNldmVyaXR5ICsgc2FmZUR0ICogMC4xNCk7XG4gICAgICAvLyBCbGVlZCBwcmVzc3VyZSBzbG93bHkgdXAgdG8gMzQlIGRyb3BcbiAgICAgIHRoaXMucHJlc3N1cmVCbGVlZCA9IE1hdGgubWluKDAuMzQsIHRoaXMucHJlc3N1cmVCbGVlZCArIHNhZmVEdCAqIDAuMDU1KTtcbiAgICAgIC8vIFNwYXduIHN0ZWFtIHB1ZmZzIGZyb20gbGVha2luZyB2YWx2ZVxuICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCBzYWZlRHQgKiAxNCkge1xuICAgICAgICB0aGlzLnN0ZWFtUHVmZnMucHVzaCh7XG4gICAgICAgICAgeDogMCxcbiAgICAgICAgICB5OiAwLFxuICAgICAgICAgIHZ4OiAodGhpcy5sZWFrLnZhbHZlID09PSAnaW50YWtlJyA/IC0xIDogMSkgKiAoMjQgKyBNYXRoLnJhbmRvbSgpICogMjgpLFxuICAgICAgICAgIHZ5OiAtMTggLSBNYXRoLnJhbmRvbSgpICogMjIsXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjcgKyBNYXRoLnJhbmRvbSgpICogMC40LFxuICAgICAgICAgIHNpemU6IDUgKyBNYXRoLnJhbmRvbSgpICogNyxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFJlY292ZXIgcHJlc3N1cmUgc21vb3RobHkgb25jZSBzZWFsIGlzIHRpZ2h0ZW5lZFxuICAgICAgdGhpcy5wcmVzc3VyZUJsZWVkID0gTWF0aC5tYXgoMCwgdGhpcy5wcmVzc3VyZUJsZWVkIC0gc2FmZUR0ICogMC40NSk7XG4gICAgfVxuICAgIHRoaXMuc3luY1N0YXRlRnJvbVBoYXNlKCk7XG5cbiAgICAvLyBVcGRhdGUgc3RlYW0gcHVmZnNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zdGVhbVB1ZmZzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5zdGVhbVB1ZmZzW2ldO1xuICAgICAgcC5saWZlICs9IHNhZmVEdDtcbiAgICAgIHAueCArPSBwLnZ4ICogc2FmZUR0O1xuICAgICAgcC55ICs9IHAudnkgKiBzYWZlRHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnN0ZWFtUHVmZnMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBhbmltYXRlZCBnYXMgbW9sZWN1bGVzIChzcGVlZCBzY2FsZXMgd2l0aCBzcXJ0KFRlbXBlcmF0dXJlKSEpXG4gICAgY29uc3QgdGVtcFNwZWVkU2NhbGUgPSBNYXRoLnNxcnQodGhpcy50ZW1wZXJhdHVyZSAvIDMwMCkgKiAwLjg1O1xuICAgIGZvciAoY29uc3QgcHQgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIHB0LnggKz0gcHQudnggKiB0ZW1wU3BlZWRTY2FsZSAqIHNhZmVEdDtcbiAgICAgIHB0LnkgKz0gcHQudnkgKiB0ZW1wU3BlZWRTY2FsZSAqIHNhZmVEdDtcbiAgICAgIGlmIChwdC54IDwgMC4wNikge1xuICAgICAgICBwdC54ID0gMC4wNjtcbiAgICAgICAgcHQudnggPSBNYXRoLmFicyhwdC52eCk7XG4gICAgICB9IGVsc2UgaWYgKHB0LnggPiAwLjk0KSB7XG4gICAgICAgIHB0LnggPSAwLjk0O1xuICAgICAgICBwdC52eCA9IC1NYXRoLmFicyhwdC52eCk7XG4gICAgICB9XG4gICAgICBpZiAocHQueSA8IDAuMDgpIHtcbiAgICAgICAgcHQueSA9IDAuMDg7XG4gICAgICAgIHB0LnZ5ID0gTWF0aC5hYnMocHQudnkpO1xuICAgICAgfSBlbHNlIGlmIChwdC55ID4gMC45Mikge1xuICAgICAgICBwdC55ID0gMC45MjtcbiAgICAgICAgcHQudnkgPSAtTWF0aC5hYnMocHQudnkpO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IFBIQVNFX0lORk8gfSBmcm9tICcuL2NvbnRlbnQnO1xuaW1wb3J0IHsgQ2Fybm90RW5naW5lU2ltIH0gZnJvbSAnLi9waHlzaWNzJztcbmltcG9ydCB0eXBlIHsgQ2Fybm90UGhhc2VJbmRleCwgTGF5b3V0UmVjdHMsIFBWUG9pbnQgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgUEFMRVRURSA9IHtcbiAgYmdQYXBlcjogJyNGQkY1RTgnLFxuICBiZ0dyaWQ6ICdyZ2JhKDEzMCwgMTAyLCA2OCwgMC4wOSknLFxuICBjYXJkQmc6ICcjRkZGREY4JyxcbiAgY2FyZEJvcmRlcjogJyNENEJFQTAnLFxuICBpbms6ICcjMkEyMzFDJyxcbiAgaW5rTXV0ZWQ6ICcjNkI1QjRBJyxcbiAgYnJhc3M6ICcjQzk4OTNDJyxcbiAgYnJhc3NMaWdodDogJyNFOEI4NkQnLFxuICBicmFzc0Rhcms6ICcjODc1NDFFJyxcbiAgc3RlZWw6ICcjNjg3MDc4JyxcbiAgc3RlZWxMaWdodDogJyM5RkE4QjAnLFxuICBzdGVlbERhcms6ICcjM0Y0NjREJyxcbiAgaG90OiAnI0U2NUIyOCcsXG4gIGhvdEdsb3c6ICcjRkY5MjQ4JyxcbiAgY29sZDogJyMyQTdEQTgnLFxuICBjb2xkR2xvdzogJyM2QkMyRTgnLFxuICBjb2dlbjogJyMyRThCNTcnLFxuICBjb2dlbkdsb3c6ICcjNThDNDg3JyxcbiAgYWRpYWJhdGljOiAnIzlCODI2NScsXG4gIGxlYWtXYXJuOiAnI0UwM0UyRCcsXG59O1xuXG5mdW5jdGlvbiBsZXJwKGE6IG51bWJlciwgYjogbnVtYmVyLCB0OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gYSArIChiIC0gYSkgKiBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0KSk7XG59XG5cbmZ1bmN0aW9uIGxlcnBDb2xvcih0SG90Tm9ybTogbnVtYmVyKTogc3RyaW5nIHtcbiAgLy8gMCA9IGNvb2wgYmx1ZSAoIzM1ODhCNSksIDAuNSA9IHdhcm0gYW1iZXIgKCNFMEExNDMpLCAxID0gaG90IG9yYW5nZS1yZWQgKCNFODU4MjYpXG4gIGNvbnN0IHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0SG90Tm9ybSkpO1xuICBpZiAodCA8IDAuNSkge1xuICAgIGNvbnN0IGsgPSB0ICogMjtcbiAgICBjb25zdCByID0gTWF0aC5yb3VuZChsZXJwKDUzLCAyMjQsIGspKTtcbiAgICBjb25zdCBnID0gTWF0aC5yb3VuZChsZXJwKDEzNiwgMTYxLCBrKSk7XG4gICAgY29uc3QgYiA9IE1hdGgucm91bmQobGVycCgxODEsIDY3LCBrKSk7XG4gICAgcmV0dXJuIGByZ2IoJHtyfSwgJHtnfSwgJHtifSlgO1xuICB9IGVsc2Uge1xuICAgIGNvbnN0IGsgPSAodCAtIDAuNSkgKiAyO1xuICAgIGNvbnN0IHIgPSBNYXRoLnJvdW5kKGxlcnAoMjI0LCAyMzIsIGspKTtcbiAgICBjb25zdCBnID0gTWF0aC5yb3VuZChsZXJwKDE2MSwgODgsIGspKTtcbiAgICBjb25zdCBiID0gTWF0aC5yb3VuZChsZXJwKDY3LCAzOCwgaykpO1xuICAgIHJldHVybiBgcmdiKCR7cn0sICR7Z30sICR7Yn0pYDtcbiAgfVxufVxuXG5mdW5jdGlvbiBkcmF3Um91bmRlZFJlY3QoXG4gIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICB4OiBudW1iZXIsXG4gIHk6IG51bWJlcixcbiAgdzogbnVtYmVyLFxuICBoOiBudW1iZXIsXG4gIHI6IG51bWJlclxuKTogdm9pZCB7XG4gIGNvbnN0IHJhZCA9IE1hdGgubWluKHIsIHcgLyAyLCBoIC8gMik7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgY3R4Lm1vdmVUbyh4ICsgcmFkLCB5KTtcbiAgY3R4LmxpbmVUbyh4ICsgdyAtIHJhZCwgeSk7XG4gIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5LCB4ICsgdywgeSArIHJhZCk7XG4gIGN0eC5saW5lVG8oeCArIHcsIHkgKyBoIC0gcmFkKTtcbiAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCArIHcsIHkgKyBoLCB4ICsgdyAtIHJhZCwgeSArIGgpO1xuICBjdHgubGluZVRvKHggKyByYWQsIHkgKyBoKTtcbiAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSArIGgsIHgsIHkgKyBoIC0gcmFkKTtcbiAgY3R4LmxpbmVUbyh4LCB5ICsgcmFkKTtcbiAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSwgeCArIHJhZCwgeSk7XG4gIGN0eC5jbG9zZVBhdGgoKTtcbn1cblxuZXhwb3J0IGNsYXNzIExhYlJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBsYXlvdXQ6IExheW91dFJlY3RzO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICB0aGlzLmxheW91dCA9IHRoaXMuY29tcHV0ZUxheW91dCgxMjgwLCA3MjAsIDY0LCAxMjApO1xuICB9XG5cbiAgcmVzaXplKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyLCB0b3BJbnNldDogbnVtYmVyLCBib3R0b21JbnNldDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDMwMCwgTWF0aC5mbG9vcih3aWR0aCkpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgyNDAsIE1hdGguZmxvb3IoaGVpZ2h0KSk7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHcgKiBkcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGguZmxvb3IoaCAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt3fXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHtofXB4YDtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICAgIHRoaXMubGF5b3V0ID0gdGhpcy5jb21wdXRlTGF5b3V0KHcsIGgsIHRvcEluc2V0LCBib3R0b21JbnNldCk7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVMYXlvdXQoXG4gICAgd2lkdGg6IG51bWJlcixcbiAgICBoZWlnaHQ6IG51bWJlcixcbiAgICB0b3BJbnNldDogbnVtYmVyLFxuICAgIGJvdHRvbUluc2V0OiBudW1iZXJcbiAgKTogTGF5b3V0UmVjdHMge1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSB3aWR0aCA8IGhlaWdodCAqIDAuOTI7XG4gICAgY29uc3QgcGFkWCA9IE1hdGgubWF4KDEwLCBNYXRoLm1pbigyMCwgd2lkdGggKiAwLjAyKSk7XG4gICAgY29uc3QgcGFkWSA9IE1hdGgubWF4KDgsIE1hdGgubWluKDE0LCBoZWlnaHQgKiAwLjAxNSkpO1xuICAgIGNvbnN0IHVzYWJsZVggPSBwYWRYO1xuICAgIGNvbnN0IHVzYWJsZVkgPSB0b3BJbnNldCArIHBhZFk7XG4gICAgY29uc3QgdXNhYmxlVyA9IE1hdGgubWF4KDI2MCwgd2lkdGggLSBwYWRYICogMik7XG4gICAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDE4MCwgaGVpZ2h0IC0gdG9wSW5zZXQgLSBib3R0b21JbnNldCAtIHBhZFkgKiAyKTtcbiAgICBjb25zdCBnYXAgPSBNYXRoLm1heCgxMCwgTWF0aC5taW4oMTYsIHdpZHRoICogMC4wMTUpKTtcblxuICAgIGxldCBwaXN0b25QYW5lOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9O1xuICAgIGxldCBwdlBhbmU6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHc6IG51bWJlcjsgaDogbnVtYmVyIH07XG5cbiAgICBpZiAoaXNQb3J0cmFpdCkge1xuICAgICAgY29uc3QgdG9wSCA9IE1hdGguZmxvb3IoKHVzYWJsZUggLSBnYXApICogMC41MSk7XG4gICAgICBjb25zdCBib3RIID0gdXNhYmxlSCAtIGdhcCAtIHRvcEg7XG4gICAgICBwaXN0b25QYW5lID0geyB4OiB1c2FibGVYLCB5OiB1c2FibGVZLCB3OiB1c2FibGVXLCBoOiB0b3BIIH07XG4gICAgICBwdlBhbmUgPSB7IHg6IHVzYWJsZVgsIHk6IHVzYWJsZVkgKyB0b3BIICsgZ2FwLCB3OiB1c2FibGVXLCBoOiBib3RIIH07XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGxlZnRXID0gTWF0aC5mbG9vcigodXNhYmxlVyAtIGdhcCkgKiAwLjQ4KTtcbiAgICAgIGNvbnN0IHJpZ2h0VyA9IHVzYWJsZVcgLSBnYXAgLSBsZWZ0VztcbiAgICAgIHBpc3RvblBhbmUgPSB7IHg6IHVzYWJsZVgsIHk6IHVzYWJsZVksIHc6IGxlZnRXLCBoOiB1c2FibGVIIH07XG4gICAgICBwdlBhbmUgPSB7IHg6IHVzYWJsZVggKyBsZWZ0VyArIGdhcCwgeTogdXNhYmxlWSwgdzogcmlnaHRXLCBoOiB1c2FibGVIIH07XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIGlzUG9ydHJhaXQsXG4gICAgICB3aWR0aCxcbiAgICAgIGhlaWdodCxcbiAgICAgIHBpc3RvblBhbmUsXG4gICAgICBwdlBhbmUsXG4gICAgICBwaXN0b25IYW5kbGU6IHsgeDogMCwgeTogMCwgdzogMCwgaDogMCwgbWluWTogMCwgbWF4WTogMCB9LFxuICAgICAgcHZEb3Q6IHsgeDogMCwgeTogMCwgcjogMTYgfSxcbiAgICAgIHB2UGxvdDogeyB4OiAwLCB5OiAwLCB3OiAwLCBoOiAwIH0sXG4gICAgICBpbnRha2VWYWx2ZTogeyB4OiAwLCB5OiAwLCByOiAyMiB9LFxuICAgICAgZXhoYXVzdFZhbHZlOiB7IHg6IDAsIHk6IDAsIHI6IDIyIH0sXG4gICAgfTtcbiAgfVxuXG4gIHJlbmRlcihzaW06IENhcm5vdEVuZ2luZVNpbSwgaXNEcmFnZ2luZ1Bpc3RvbjogYm9vbGVhbiwgaXNDb2Fyc2VQb2ludGVyOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0LCBwaXN0b25QYW5lLCBwdlBhbmUgfSA9IHRoaXMubGF5b3V0O1xuXG4gICAgLy8gMS4gV2FybSBEcmFmdGluZyBQYXBlciBCYWNrZ3JvdW5kXG4gICAgY3R4LmZpbGxTdHlsZSA9IFBBTEVUVEUuYmdQYXBlcjtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgd2lkdGgsIGhlaWdodCk7XG5cbiAgICAvLyBTdWJ0bGUgYmx1ZXByaW50IGRyYWZ0aW5nIGdyaWRcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBQQUxFVFRFLmJnR3JpZDtcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBncmlkU3RlcCA9IDI4O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCB4ID0gZ3JpZFN0ZXA7IHggPCB3aWR0aDsgeCArPSBncmlkU3RlcCkge1xuICAgICAgY3R4Lm1vdmVUbyh4LCAwKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgaGVpZ2h0KTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IGdyaWRTdGVwOyB5IDwgaGVpZ2h0OyB5ICs9IGdyaWRTdGVwKSB7XG4gICAgICBjdHgubW92ZVRvKDAsIHkpO1xuICAgICAgY3R4LmxpbmVUbyh3aWR0aCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIDIuIFJlbmRlciBDdXRhd2F5IFBpc3RvbiBFbmdpbmUgQ2FyZFxuICAgIHRoaXMuZHJhd1BhbmVDYXJkKHBpc3RvblBhbmUsICdDVVRBV0FZIEhFQVQgRU5HSU5FJyk7XG4gICAgdGhpcy5kcmF3UGlzdG9uQXNzZW1ibHkoc2ltLCBwaXN0b25QYW5lLCBpc0RyYWdnaW5nUGlzdG9uLCBpc0NvYXJzZVBvaW50ZXIpO1xuXG4gICAgLy8gMy4gUmVuZGVyIExpdmUgUFYgRGlhZ3JhbSBDYXJkXG4gICAgdGhpcy5kcmF3UGFuZUNhcmQocHZQYW5lLCAnUFJFU1NVUkVcdTIwMTNWT0xVTUUgKFBWKSBESUFHUkFNJyk7XG4gICAgdGhpcy5kcmF3UFZEaWFncmFtKHNpbSwgcHZQYW5lKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhbmVDYXJkKFxuICAgIHJlY3Q6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHc6IG51bWJlcjsgaDogbnVtYmVyIH0sXG4gICAgdGl0bGU6IHN0cmluZ1xuICApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIFNvZnQgc2hhZG93XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDcyLCA0OSwgMjQsIDAuMDgpJztcbiAgICBkcmF3Um91bmRlZFJlY3QoY3R4LCByZWN0LnggKyAyLCByZWN0LnkgKyA0LCByZWN0LncsIHJlY3QuaCwgMTQpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBXYXJtIGNyZWFtIGNhcmRcbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5jYXJkQmc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gUEFMRVRURS5jYXJkQm9yZGVyO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGRyYXdSb3VuZGVkUmVjdChjdHgsIHJlY3QueCwgcmVjdC55LCByZWN0LncsIHJlY3QuaCwgMTQpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQ29ybmVyIGJyYXNzIHJpdmV0c1xuICAgIGNvbnN0IHJpdmV0T2Zmc2V0ID0gOTtcbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5icmFzc0xpZ2h0O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IFBBTEVUVEUuYnJhc3NEYXJrO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGZvciAoY29uc3QgW3J4LCByeV0gb2YgW1xuICAgICAgW3JlY3QueCArIHJpdmV0T2Zmc2V0LCByZWN0LnkgKyByaXZldE9mZnNldF0sXG4gICAgICBbcmVjdC54ICsgcmVjdC53IC0gcml2ZXRPZmZzZXQsIHJlY3QueSArIHJpdmV0T2Zmc2V0XSxcbiAgICAgIFtyZWN0LnggKyByaXZldE9mZnNldCwgcmVjdC55ICsgcmVjdC5oIC0gcml2ZXRPZmZzZXRdLFxuICAgICAgW3JlY3QueCArIHJlY3QudyAtIHJpdmV0T2Zmc2V0LCByZWN0LnkgKyByZWN0LmggLSByaXZldE9mZnNldF0sXG4gICAgXSkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhyeCwgcnksIDIuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBDYXJkIGhlYWRlciB0ZXh0XG4gICAgY29uc3QgY29tcGFjdCA9IHJlY3QuaCA8IDI1MCB8fCByZWN0LncgPCAzNDA7XG4gICAgY3R4LmZpbGxTdHlsZSA9IFBBTEVUVEUuaW5rTXV0ZWQ7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDEwIDogMTF9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjdHguZmlsbFRleHQodGl0bGUsIHJlY3QueCArIDE4LCByZWN0LnkgKyA4KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGlzdG9uQXNzZW1ibHkoXG4gICAgc2ltOiBDYXJub3RFbmdpbmVTaW0sXG4gICAgcGFuZTogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgdzogbnVtYmVyOyBoOiBudW1iZXIgfSxcbiAgICBpc0RyYWdnaW5nUGlzdG9uOiBib29sZWFuLFxuICAgIGlzQ29hcnNlUG9pbnRlcjogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBjb21wYWN0ID0gcGFuZS5oIDwgMjUwIHx8IHBhbmUudyA8IDM0MDtcbiAgICBjb25zdCBpbm5lclRvcCA9IHBhbmUueSArIChjb21wYWN0ID8gMjQgOiAzMCk7XG4gICAgY29uc3QgaW5uZXJCb3R0b20gPSBwYW5lLnkgKyBwYW5lLmggLSAxMjtcbiAgICBjb25zdCBpbm5lckggPSBpbm5lckJvdHRvbSAtIGlubmVyVG9wO1xuXG4gICAgLy8gQ3lsaW5kZXIgZ2VvbWV0cnkgY2VudGVyZWQgc2xpZ2h0bHkgbGVmdCBzbyBGbHl3aGVlbCAmIENvZ2VuIGZpdCBuaWNlbHkgb24gdGhlIHJpZ2h0XG4gICAgY29uc3QgY3lsVyA9IE1hdGgubWF4KDk2LCBNYXRoLm1pbihwYW5lLncgKiAwLjM4LCBpbm5lckggKiAwLjYyLCAxODApKTtcbiAgICBjb25zdCBjeWxIID0gTWF0aC5tYXgoOTAsIE1hdGgubWluKGlubmVySCAqIDAuNTYsIDIxMCkpO1xuICAgIGNvbnN0IGN5bFggPSBwYW5lLnggKyBwYW5lLncgKiAwLjM2IC0gY3lsVyAqIDAuNTtcbiAgICBjb25zdCBjeWxCb3R0b21ZID0gaW5uZXJCb3R0b20gLSBNYXRoLm1heCgzOCwgaW5uZXJIICogMC4xOSk7XG4gICAgY29uc3QgY3lsVG9wWSA9IGN5bEJvdHRvbVkgLSBjeWxIO1xuXG4gICAgLy8gTm9ybWFsaXplZCB2b2x1bWU6IDAgPSBjb21wcmVzc2VkIChsb3cgcGlzdG9uKSwgMSA9IGV4cGFuZGVkIChoaWdoIHBpc3RvbilcbiAgICBjb25zdCBub3JtViA9IHNpbS5nZXROb3JtYWxpemVkVm9sdW1lKCk7XG4gICAgY29uc3QgbWluR2FzSCA9IGN5bEggKiAwLjI0O1xuICAgIGNvbnN0IG1heEdhc0ggPSBjeWxIICogMC44NjtcbiAgICBjb25zdCBnYXNIID0gbGVycChtaW5HYXNILCBtYXhHYXNILCBub3JtVik7XG4gICAgY29uc3QgcGlzdG9uQm90dG9tWSA9IGN5bEJvdHRvbVkgLSBnYXNIO1xuICAgIGNvbnN0IHBpc3RvblRoaWNrbmVzcyA9IE1hdGgubWF4KDE2LCBNYXRoLm1pbigyNCwgY3lsSCAqIDAuMTMpKTtcbiAgICBjb25zdCBwaXN0b25Ub3BZID0gcGlzdG9uQm90dG9tWSAtIHBpc3RvblRoaWNrbmVzcztcblxuICAgIC8vIFVwZGF0ZSBpbnRlcmFjdGl2ZSBoaXRib3ggZm9yIHBpc3RvbiBoYW5kbGVcbiAgICBjb25zdCBoYW5kbGVXID0gTWF0aC5tYXgoNDgsIGN5bFcgKiAwLjQ0KTtcbiAgICBjb25zdCBoYW5kbGVIID0gTWF0aC5tYXgoMjIsIHBpc3RvblRoaWNrbmVzcyAqIDEuMTUpO1xuICAgIGNvbnN0IHJvZExlbiA9IE1hdGgubWF4KDI4LCBpbm5lckggKiAwLjE3KTtcbiAgICBjb25zdCBoYW5kbGVZID0gcGlzdG9uVG9wWSAtIHJvZExlbiAtIGhhbmRsZUggKiAwLjU7XG4gICAgdGhpcy5sYXlvdXQucGlzdG9uSGFuZGxlID0ge1xuICAgICAgeDogY3lsWCArIGN5bFcgKiAwLjUgLSBoYW5kbGVXICogMC41LFxuICAgICAgeTogaGFuZGxlWSxcbiAgICAgIHc6IGhhbmRsZVcsXG4gICAgICBoOiBoYW5kbGVILFxuICAgICAgbWluWTogY3lsQm90dG9tWSAtIG1heEdhc0ggLSBwaXN0b25UaGlja25lc3MgLSByb2RMZW4sXG4gICAgICBtYXhZOiBjeWxCb3R0b21ZIC0gbWluR2FzSCAtIHBpc3RvblRoaWNrbmVzcyAtIHJvZExlbixcbiAgICB9O1xuXG4gICAgY29uc3QgdGVtcE5vcm0gPSAoc2ltLnRlbXBlcmF0dXJlIC0gMjUwKSAvICg5MDAgLSAyNTApO1xuICAgIGNvbnN0IGdhc0NvbG9yID0gbGVycENvbG9yKHRlbXBOb3JtKTtcbiAgICBjb25zdCBpc0FkaWFiYXRpYyA9IHNpbS5waGFzZSA9PT0gMSB8fCBzaW0ucGhhc2UgPT09IDM7XG4gICAgY29uc3QgaXNIb3RQaGFzZSA9IHNpbS5waGFzZSA9PT0gMDtcbiAgICBjb25zdCBpc0NvbGRQaGFzZSA9IHNpbS5waGFzZSA9PT0gMjtcblxuICAgIC8vIC0tLSBBLiBDb2dlbmVyYXRpb24gSGVhdCBFeGNoYW5nZXIgTG9vcCAoUmlnaHQgU2lkZSwgYm90dG9tLXRvLW1pZCkgLS0tXG4gICAgY29uc3QgcmlnaHRDb2xYID0gY3lsWCArIGN5bFcgKyBNYXRoLm1heCgyMCwgcGFuZS53ICogMC4wNik7XG4gICAgY29uc3QgcmlnaHRDb2xXID0gTWF0aC5tYXgoNzYsIHBhbmUueCArIHBhbmUudyAtIHJpZ2h0Q29sWCAtIDE0KTtcbiAgICB0aGlzLmRyYXdGbHl3aGVlbEFuZENvZ2VuKFxuICAgICAgc2ltLFxuICAgICAgY3lsWCArIGN5bFcgKiAwLjUsXG4gICAgICBwaXN0b25Ub3BZIC0gcm9kTGVuLFxuICAgICAgY3lsWCArIGN5bFcsXG4gICAgICBjeWxCb3R0b21ZLFxuICAgICAgcmlnaHRDb2xYLFxuICAgICAgaW5uZXJUb3AsXG4gICAgICByaWdodENvbFcsXG4gICAgICBpbm5lckJvdHRvbSAtIGlubmVyVG9wLFxuICAgICAgY29tcGFjdFxuICAgICk7XG5cbiAgICAvLyAtLS0gQi4gVGhlcm1hbCBCYXNlcGxhdGUgKEhvdCBSZXNlcnZvaXIgLyBJbnN1bGF0b3IgLyBDb2xkIFNpbmspIC0tLVxuICAgIGNvbnN0IHBsYXRlSCA9IE1hdGgubWF4KDI0LCBNYXRoLm1pbigzNCwgaW5uZXJIICogMC4xMykpO1xuICAgIGNvbnN0IHBsYXRlVyA9IGN5bFcgKyAyODtcbiAgICBjb25zdCBwbGF0ZVggPSBjeWxYIC0gMTQ7XG4gICAgY29uc3QgcGxhdGVZID0gY3lsQm90dG9tWSArIDQ7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGlmIChpc0hvdFBoYXNlKSB7XG4gICAgICAvLyBHbG93aW5nIGhvdCByZXNlcnZvaXIgcGxhdGVcbiAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQocGxhdGVYLCBwbGF0ZVksIHBsYXRlWCwgcGxhdGVZICsgcGxhdGVIKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIFBBTEVUVEUuaG90R2xvdyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAnI0I4MzkxNCcpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgyMzAsIDkxLCA0MCwgMC40NSknO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxNDtcbiAgICAgIGRyYXdSb3VuZGVkUmVjdChjdHgsIHBsYXRlWCwgcGxhdGVZLCBwbGF0ZVcsIHBsYXRlSCwgOCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM3RTI0MEInO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIFN1YnRsZSBoZWF0aW5nIGNvaWxzIGF0IGxlZnQgYW5kIHJpZ2h0IGVuZHMgKGtlZXBzIGNlbnRlciBsYWJlbCBjcmlzcClcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMjExLCAxNTQsIDAuODUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgZm9yIChjb25zdCBjeCBvZiBbcGxhdGVYICsgMTIsIHBsYXRlWCArIHBsYXRlVyAtIDEyXSkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoY3gsIHBsYXRlWSArIHBsYXRlSCAqIDAuNSwgNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChpc0NvbGRQaGFzZSkge1xuICAgICAgLy8gQ29vbCBibHVlIGNvbGQtc2luayBwbGF0ZSB3aXRoIGZpbnNcbiAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQocGxhdGVYLCBwbGF0ZVksIHBsYXRlWCwgcGxhdGVZICsgcGxhdGVIKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIFBBTEVUVEUuY29sZEdsb3cpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyMxQTU3NzgnKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoNDIsIDEyNSwgMTY4LCAwLjM1KSc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgZHJhd1JvdW5kZWRSZWN0KGN0eCwgcGxhdGVYLCBwbGF0ZVksIHBsYXRlVywgcGxhdGVILCA4KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzEyM0Q1NCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gQ29vbGluZyBmaW5zIGF0IGxlZnQgYW5kIHJpZ2h0IGVuZHNcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE5OSwgMjM4LCAyNTUsIDAuNyknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBmb3IgKGNvbnN0IGZ4IG9mIFtwbGF0ZVggKyAxMCwgcGxhdGVYICsgMTYsIHBsYXRlWCArIHBsYXRlVyAtIDE2LCBwbGF0ZVggKyBwbGF0ZVcgLSAxMF0pIHtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGZ4LCBwbGF0ZVkgKyA1KTtcbiAgICAgICAgY3R4LmxpbmVUbyhmeCwgcGxhdGVZICsgcGxhdGVIIC0gNSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gQWRpYWJhdGljIGluc3VsYXRlZCBjZXJhbWljIHNoaWVsZFxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRDlDN0FFJztcbiAgICAgIGRyYXdSb3VuZGVkUmVjdChjdHgsIHBsYXRlWCwgcGxhdGVZLCBwbGF0ZVcsIHBsYXRlSCwgOCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gUEFMRVRURS5hZGlhYmF0aWM7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIC8vIERpYWdvbmFsIGluc3VsYXRpb24gaGF0Y2hcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDExMCwgODYsIDU4LCAwLjQ1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgaHggPSBwbGF0ZVggKyAxMDsgaHggPCBwbGF0ZVggKyBwbGF0ZVcgLSA2OyBoeCArPSAxMikge1xuICAgICAgICBjdHgubW92ZVRvKGh4LCBwbGF0ZVkgKyBwbGF0ZUggLSAzKTtcbiAgICAgICAgY3R4LmxpbmVUbyhoeCArIDgsIHBsYXRlWSArIDMpO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIEJhc2VwbGF0ZSBsYWJlbFxuICAgIGN0eC5maWxsU3R5bGUgPSBpc0FkaWFiYXRpYyA/IFBBTEVUVEUuaW5rIDogJyNGRkZERjgnO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyA5IDogMTF9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGNvbnN0IHBsYXRlTGFiZWwgPSBpc0hvdFBoYXNlXG4gICAgICA/IGBIT1QgUkVTRVJWT0lSICAke3NpbS50SG90fSBLYFxuICAgICAgOiBpc0NvbGRQaGFzZVxuICAgICAgICA/IGBDT0xEIFNJTksgICR7c2ltLnRDb2xkfSBLYFxuICAgICAgICA6ICdJTlNVTEFURUQgKFEgPSAwKSc7XG4gICAgY3R4LmZpbGxUZXh0KHBsYXRlTGFiZWwsIHBsYXRlWCArIHBsYXRlVyAqIDAuNSwgcGxhdGVZICsgcGxhdGVIICogMC41ICsgMC41KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gLS0tIEMuIEN5bGluZGVyIENoYW1iZXIgJiBHYXMgUGFydGljbGVzIC0tLVxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gR2FzIGJhY2tncm91bmQgZmlsbFxuICAgIGNvbnN0IGdhc0dyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoY3lsWCwgcGlzdG9uQm90dG9tWSwgY3lsWCwgY3lsQm90dG9tWSk7XG4gICAgZ2FzR3JhZC5hZGRDb2xvclN0b3AoMCwgZ2FzQ29sb3IpO1xuICAgIGdhc0dyYWQuYWRkQ29sb3JTdG9wKDEsIGlzSG90UGhhc2UgPyAnI0Y1N0EzNicgOiBpc0NvbGRQaGFzZSA/ICcjMjU2Rjk2JyA6IGdhc0NvbG9yKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjI4ICsgdGVtcE5vcm0gKiAwLjI7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdhc0dyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KGN5bFggKyA0LCBwaXN0b25Cb3R0b21ZLCBjeWxXIC0gOCwgZ2FzSCk7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgIC8vIEFuaW1hdGVkIGdhcyBtb2xlY3VsZXMgY2xpcHBlZCBpbnNpZGUgY2hhbWJlclxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yZWN0KGN5bFggKyA1LCBwaXN0b25Cb3R0b21ZICsgMiwgY3lsVyAtIDEwLCBNYXRoLm1heCg0LCBnYXNIIC0gNCkpO1xuICAgIGN0eC5jbGlwKCk7XG4gICAgZm9yIChjb25zdCBwdCBvZiBzaW0ucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBweCA9IGN5bFggKyA2ICsgcHQueCAqIChjeWxXIC0gMTIpO1xuICAgICAgY29uc3QgcHkgPSBwaXN0b25Cb3R0b21ZICsgNCArIHB0LnkgKiBNYXRoLm1heCg0LCBnYXNIIC0gOCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHB4LCBweSwgcHQucmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ2FzQ29sb3I7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LDI1NSwyNTUsMC42NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBBbmltYXRlZCBIZWF0IEZsb3cgQXJyb3dzIChRX2luIHJpc2luZyBvciBRX291dCBmYWxsaW5nKVxuICAgIGlmIChpc0hvdFBoYXNlIHx8IGlzQ29sZFBoYXNlKSB7XG4gICAgICBjb25zdCBhcnJvd0NvdW50ID0gMztcbiAgICAgIGNvbnN0IGFycm93Q29sb3IgPSBpc0hvdFBoYXNlID8gJyNGRjZCMkInIDogJyMyMzgyQjUnO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBhcnJvd0NvdW50OyBpKyspIHtcbiAgICAgICAgY29uc3QgYXggPSBjeWxYICsgY3lsVyAqICgwLjI2ICsgaSAqIDAuMjQpO1xuICAgICAgICBjb25zdCBwaGFzZU9mZnNldCA9IChzaW0uaGVhdEZsb3dQaGFzZSArIGkgKiAwLjI1KSAlIDE7XG4gICAgICAgIGNvbnN0IGF5ID0gaXNIb3RQaGFzZVxuICAgICAgICAgID8gY3lsQm90dG9tWSArIDEwIC0gcGhhc2VPZmZzZXQgKiAzMlxuICAgICAgICAgIDogY3lsQm90dG9tWSAtIDIyICsgcGhhc2VPZmZzZXQgKiAzMjtcbiAgICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLnNpbihwaGFzZU9mZnNldCAqIE1hdGguUEkpO1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYSAqIDAuOTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYXJyb3dDb2xvcjtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGFycm93Q29sb3I7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhheCwgYXkgKyAoaXNIb3RQaGFzZSA/IDkgOiAtOSkpO1xuICAgICAgICBjdHgubGluZVRvKGF4LCBheSAtIChpc0hvdFBoYXNlID8gNyA6IC03KSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgLy8gQXJyb3doZWFkXG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY29uc3QgZGlyID0gaXNIb3RQaGFzZSA/IC0xIDogMTtcbiAgICAgICAgY3R4Lm1vdmVUbyhheCwgYXkgKyBkaXIgKiA5KTtcbiAgICAgICAgY3R4LmxpbmVUbyhheCAtIDUsIGF5ICsgZGlyICogMik7XG4gICAgICAgIGN0eC5saW5lVG8oYXggKyA1LCBheSArIGRpciAqIDIpO1xuICAgICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ3V0YXdheSBDeWxpbmRlciBTdGVlbCBXYWxscyAobGVmdCAmIHJpZ2h0IHRoaWNrIHdhbGxzIHdpdGggYm9sdHMpXG4gICAgY29uc3Qgd2FsbFcgPSAxMDtcbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5zdGVlbDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBQQUxFVFRFLnN0ZWVsRGFyaztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAvLyBMZWZ0IHdhbGxcbiAgICBkcmF3Um91bmRlZFJlY3QoY3R4LCBjeWxYIC0gd2FsbFcgKyA0LCBjeWxUb3BZIC0gNCwgd2FsbFcsIGN5bEggKyA4LCAzKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICAvLyBSaWdodCB3YWxsXG4gICAgZHJhd1JvdW5kZWRSZWN0KGN0eCwgY3lsWCArIGN5bFcgLSA0LCBjeWxUb3BZIC0gNCwgd2FsbFcsIGN5bEggKyA4LCAzKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICAvLyBCb3R0b20gY3lsaW5kZXIgZmxvb3JcbiAgICBjdHguZmlsbFN0eWxlID0gaXNIb3RQaGFzZSA/ICcjRDk2QjM4JyA6IGlzQ29sZFBoYXNlID8gJyM0QjlBQzQnIDogUEFMRVRURS5zdGVlbExpZ2h0O1xuICAgIGN0eC5maWxsUmVjdChjeWxYICsgMywgY3lsQm90dG9tWSAtIDMsIGN5bFcgLSA2LCA2KTtcblxuICAgIC8vIEFkaWFiYXRpYyBJbnN1bGF0aW9uIEphY2tldCBvdmVybGF5IG9uIG91dGVyIHdhbGxzXG4gICAgaWYgKGlzQWRpYWJhdGljKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0M5OTc0Qyc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgNF0pO1xuICAgICAgY3R4LnN0cm9rZVJlY3QoY3lsWCAtIHdhbGxXIC0gMSwgY3lsVG9wWSAtIDYsIGN5bFcgKyB3YWxsVyAqIDIgKyAyLCBjeWxIICsgMTIpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICB9XG5cbiAgICAvLyAtLS0gRC4gUGlzdG9uIEhlYWQsIENvbm5lY3RpbmcgUm9kICYgRHJhZ2dhYmxlIEhhbmRsZSAtLS1cbiAgICAvLyBSb2RcbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5zdGVlbExpZ2h0O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IFBBTEVUVEUuc3RlZWxEYXJrO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgY29uc3Qgcm9kVyA9IE1hdGgubWF4KDgsIGN5bFcgKiAwLjA4NSk7XG4gICAgY3R4LmZpbGxSZWN0KGN5bFggKyBjeWxXICogMC41IC0gcm9kVyAqIDAuNSwgaGFuZGxlWSArIGhhbmRsZUggKiAwLjUsIHJvZFcsIHBpc3RvblRvcFkgLSAoaGFuZGxlWSArIGhhbmRsZUggKiAwLjUpKTtcbiAgICBjdHguc3Ryb2tlUmVjdChjeWxYICsgY3lsVyAqIDAuNSAtIHJvZFcgKiAwLjUsIGhhbmRsZVkgKyBoYW5kbGVIICogMC41LCByb2RXLCBwaXN0b25Ub3BZIC0gKGhhbmRsZVkgKyBoYW5kbGVIICogMC41KSk7XG5cbiAgICAvLyBCcmFzcyBQaXN0b24gSGVhZFxuICAgIGNvbnN0IHBHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KGN5bFggKyA0LCBwaXN0b25Ub3BZLCBjeWxYICsgY3lsVyAtIDQsIHBpc3RvblRvcFkpO1xuICAgIHBHcmFkLmFkZENvbG9yU3RvcCgwLCBQQUxFVFRFLmJyYXNzRGFyayk7XG4gICAgcEdyYWQuYWRkQ29sb3JTdG9wKDAuMjUsIFBBTEVUVEUuYnJhc3NMaWdodCk7XG4gICAgcEdyYWQuYWRkQ29sb3JTdG9wKDAuNywgUEFMRVRURS5icmFzcyk7XG4gICAgcEdyYWQuYWRkQ29sb3JTdG9wKDEsIFBBTEVUVEUuYnJhc3NEYXJrKTtcbiAgICBjdHguZmlsbFN0eWxlID0gcEdyYWQ7XG4gICAgZHJhd1JvdW5kZWRSZWN0KGN0eCwgY3lsWCArIDQsIHBpc3RvblRvcFksIGN5bFcgLSA4LCBwaXN0b25UaGlja25lc3MsIDQpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gUEFMRVRURS5pbms7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBQaXN0b24gY29tcHJlc3Npb24gcmluZ3NcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzU3MzYxMic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjeWxYICsgNiwgcGlzdG9uVG9wWSArIHBpc3RvblRoaWNrbmVzcyAqIDAuMzUpO1xuICAgIGN0eC5saW5lVG8oY3lsWCArIGN5bFcgLSA2LCBwaXN0b25Ub3BZICsgcGlzdG9uVGhpY2tuZXNzICogMC4zNSk7XG4gICAgY3R4Lm1vdmVUbyhjeWxYICsgNiwgcGlzdG9uVG9wWSArIHBpc3RvblRoaWNrbmVzcyAqIDAuNjgpO1xuICAgIGN0eC5saW5lVG8oY3lsWCArIGN5bFcgLSA2LCBwaXN0b25Ub3BZICsgcGlzdG9uVGhpY2tuZXNzICogMC42OCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gRHJhZ2dhYmxlIEJyYXNzIEhhbmRsZVxuICAgIGNvbnN0IGhSZWN0ID0gdGhpcy5sYXlvdXQucGlzdG9uSGFuZGxlO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgaWYgKGlzRHJhZ2dpbmdQaXN0b24pIHtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICdyZ2JhKDIwMSwgMTM3LCA2MCwgMC41NSknO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICB9XG4gICAgY3R4LmZpbGxTdHlsZSA9IGlzRHJhZ2dpbmdQaXN0b24gPyAnI0Y1QzQ2OScgOiBQQUxFVFRFLmJyYXNzO1xuICAgIGRyYXdSb3VuZGVkUmVjdChjdHgsIGhSZWN0LngsIGhSZWN0LnksIGhSZWN0LncsIGhSZWN0LmgsIDgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gUEFMRVRURS5pbms7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIC8vIEhhbmRsZSBncmlwIGFycm93cyBzaG93aW5nIGRpcmVjdGlvbiBvZiBjdXJyZW50IHBoYXNlXG4gICAgY29uc3QgZXhwYW5kaW5nID0gc2ltLnBoYXNlID09PSAwIHx8IHNpbS5waGFzZSA9PT0gMTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZERjgnO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyA5IDogMTB9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dChleHBhbmRpbmcgPyAnXHUyNUIyIERSQUcnIDogJ1x1MjVCQyBEUkFHJywgaFJlY3QueCArIGhSZWN0LncgKiAwLjUsIGhSZWN0LnkgKyBoUmVjdC5oICogMC41ICsgMC41KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gLS0tIEUuIEludGFrZSAmIEV4aGF1c3QgVmFsdmVzICsgVmFsdmUgTGVhayBCbGVlZC1vZmYgVmlzdWFscyAtLS1cbiAgICBjb25zdCB2YWx2ZVkgPSBjeWxCb3R0b21ZIC0gY3lsSCAqIDAuMjQ7XG4gICAgY29uc3QgaW50YWtlWCA9IGN5bFggLSB3YWxsVyAtIDE0O1xuICAgIGNvbnN0IGV4aGF1c3RYID0gY3lsWCArIGN5bFcgKyB3YWxsVyArIDE0O1xuICAgIHRoaXMubGF5b3V0LmludGFrZVZhbHZlID0geyB4OiBpbnRha2VYLCB5OiB2YWx2ZVksIHI6IGlzQ29hcnNlUG9pbnRlciA/IDI2IDogMjAgfTtcbiAgICB0aGlzLmxheW91dC5leGhhdXN0VmFsdmUgPSB7IHg6IGV4aGF1c3RYLCB5OiB2YWx2ZVksIHI6IGlzQ29hcnNlUG9pbnRlciA/IDI2IDogMjAgfTtcblxuICAgIHRoaXMuZHJhd1ZhbHZlKHNpbSwgaW50YWtlWCwgdmFsdmVZLCAnaW50YWtlJywgY3lsWCAtIHdhbGxXICsgNCwgY29tcGFjdCk7XG4gICAgdGhpcy5kcmF3VmFsdmUoc2ltLCBleGhhdXN0WCwgdmFsdmVZLCAnZXhoYXVzdCcsIGN5bFggKyBjeWxXICsgd2FsbFcgLSA0LCBjb21wYWN0KTtcblxuICAgIC8vIExpdmUgdGVtcGVyYXR1cmUgJiBwcmVzc3VyZSBiYWRnZSBpbnNpZGUvYmVzaWRlIGN5bGluZGVyXG4gICAgY3R4LmZpbGxTdHlsZSA9IFBBTEVUVEUuaW5rO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMCA6IDEyfXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBpZiAoZ2FzSCA+IDMyKSB7XG4gICAgICAvLyBIaWdoLWNvbnRyYXN0IGJhY2tpbmcgcGlsbCBpbnNpZGUgY2hhbWJlclxuICAgICAgY29uc3QgcGlsbFcgPSBjb21wYWN0ID8gNzYgOiA5MjtcbiAgICAgIGNvbnN0IHBpbGxIID0gY29tcGFjdCA/IDE4IDogMjI7XG4gICAgICBjb25zdCBwaWxsWCA9IGN5bFggKyBjeWxXICogMC41IC0gcGlsbFcgKiAwLjU7XG4gICAgICBjb25zdCBwaWxsWSA9IHBpc3RvbkJvdHRvbVkgKyBnYXNIICogMC41IC0gcGlsbEggKiAwLjU7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU1LCAyNTMsIDI0OCwgMC44OCknO1xuICAgICAgZHJhd1JvdW5kZWRSZWN0KGN0eCwgcGlsbFgsIHBpbGxZLCBwaWxsVywgcGlsbEgsIDkpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDQyLCAzNSwgMjgsIDAuMjUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IFBBTEVUVEUuaW5rO1xuICAgICAgY3R4LmZpbGxUZXh0KGAke01hdGgucm91bmQoc2ltLnRlbXBlcmF0dXJlKX0gS2AsIGN5bFggKyBjeWxXICogMC41LCBwaWxsWSArIHBpbGxIICogMC41ICsgMC41KTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1ZhbHZlKFxuICAgIHNpbTogQ2Fybm90RW5naW5lU2ltLFxuICAgIHZ4OiBudW1iZXIsXG4gICAgdnk6IG51bWJlcixcbiAgICBzaWRlOiAnaW50YWtlJyB8ICdleGhhdXN0JyxcbiAgICB3YWxsRWRnZVg6IG51bWJlcixcbiAgICBjb21wYWN0OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IGlzTGVha2luZyA9IHNpbS5sZWFrLmFjdGl2ZSAmJiBzaW0ubGVhay52YWx2ZSA9PT0gc2lkZTtcbiAgICBjb25zdCB3b2JibGUgPSBpc0xlYWtpbmcgPyBNYXRoLnNpbihwZXJmb3JtYW5jZS5ub3coKSAqIDAuMDI1KSAqIDIuNSA6IDA7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIFBpcGUgc3R1YiBjb25uZWN0aW5nIHZhbHZlIHRvIGN5bGluZGVyIHdhbGxcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBQQUxFVFRFLnN0ZWVsRGFyaztcbiAgICBjdHgubGluZVdpZHRoID0gNjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh3YWxsRWRnZVgsIHZ5KTtcbiAgICBjdHgubGluZVRvKHZ4LCB2eSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gUHVsc2luZyB3YXJuaW5nIHJpbmcgaWYgbGVha2luZ1xuICAgIGlmIChpc0xlYWtpbmcpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4ocGVyZm9ybWFuY2Uubm93KCkgKiAwLjAxMik7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHZ4LCB2eSwgMTYgKyBwdWxzZSAqIDcsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyMjQsIDYyLCA0NSwgJHswLjE4ICsgcHVsc2UgKiAwLjE4fSlgO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IFBBTEVUVEUubGVha1dhcm47XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gRHJhdyBlc2NhcGluZyBzdGVhbSBwdWZmc1xuICAgICAgZm9yIChjb25zdCBwdWZmIG9mIHNpbS5zdGVhbVB1ZmZzKSB7XG4gICAgICAgIGNvbnN0IHQgPSBwdWZmLmxpZmUgLyBwdWZmLm1heExpZmU7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyh2eCArIHB1ZmYueCwgdnkgKyBwdWZmLnksIHB1ZmYuc2l6ZSAqICgwLjcgKyB0ICogMC45KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjQ1LCAyNDAsIDIzMiwgJHsoMSAtIHQpICogMC43OH0pYDtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMTgwLCAxNjUsIDE0OCwgJHsoMSAtIHQpICogMC41fSlgO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoc2ltLmxlYWsudGlnaHRlbkZsYXNoID4gMCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh2eCwgdnksIDE2ICsgKDEgLSBzaW0ubGVhay50aWdodGVuRmxhc2gpICogOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoNDYsIDEzOSwgODcsICR7c2ltLmxlYWsudGlnaHRlbkZsYXNofSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBCcmFzcyB2YWx2ZSBoYW5kd2hlZWxcbiAgICBjdHgudHJhbnNsYXRlKHZ4ICsgd29iYmxlLCB2eSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGlzTGVha2luZyA/ICcjRjA1RDQzJyA6IFBBTEVUVEUuYnJhc3M7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gUEFMRVRURS5pbms7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgY29tcGFjdCA/IDkgOiAxMSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3Bva2VzXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oLTYsIDApO1xuICAgIGN0eC5saW5lVG8oNiwgMCk7XG4gICAgY3R4Lm1vdmVUbygwLCAtNik7XG4gICAgY3R4LmxpbmVUbygwLCA2KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBXYXJuaW5nIHRhZyBiZWxvdyBsZWFraW5nIHZhbHZlXG4gICAgaWYgKGlzTGVha2luZykge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IFBBTEVUVEUubGVha1dhcm47XG4gICAgICBkcmF3Um91bmRlZFJlY3QoY3R4LCAtMzAsIDE0LCA2MCwgMTYsIDQpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRkRGOCc7XG4gICAgICBjdHguZm9udCA9ICc3MDAgOXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoJ0xFQUshIFRBUCcsIDAsIDIyLjUpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Rmx5d2hlZWxBbmRDb2dlbihcbiAgICBzaW06IENhcm5vdEVuZ2luZVNpbSxcbiAgICBwaXN0b25DZW50ZXJYOiBudW1iZXIsXG4gICAgcGlzdG9uSGFuZGxlWTogbnVtYmVyLFxuICAgIGN5bFJpZ2h0WDogbnVtYmVyLFxuICAgIGN5bEJvdHRvbVk6IG51bWJlcixcbiAgICBjb2xYOiBudW1iZXIsXG4gICAgY29sVG9wWTogbnVtYmVyLFxuICAgIGNvbFc6IG51bWJlcixcbiAgICBjb2xIOiBudW1iZXIsXG4gICAgY29tcGFjdDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3aGVlbFIgPSBNYXRoLm1heCgyMCwgTWF0aC5taW4oY29sVyAqIDAuMzQsIGNvbEggKiAwLjE3LCA0MikpO1xuICAgIGNvbnN0IHdoZWVsWCA9IGNvbFggKyBjb2xXICogMC41MjtcbiAgICBjb25zdCB3aGVlbFkgPSBjb2xUb3BZICsgd2hlZWxSICsgKGNvbXBhY3QgPyA0IDogMTYpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBDcmFua3NoYWZ0IGxpbmthZ2UgZnJvbSBwaXN0b24gdG9wIHRvIGZseXdoZWVsXG4gICAgY29uc3QgY3JhbmtQaW5YID0gd2hlZWxYICsgTWF0aC5jb3Moc2ltLmZseXdoZWVsQW5nbGUpICogKHdoZWVsUiAqIDAuNTgpO1xuICAgIGNvbnN0IGNyYW5rUGluWSA9IHdoZWVsWSArIE1hdGguc2luKHNpbS5mbHl3aGVlbEFuZ2xlKSAqICh3aGVlbFIgKiAwLjU4KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBQQUxFVFRFLnN0ZWVsRGFyaztcbiAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHBpc3RvbkNlbnRlclgsIHBpc3RvbkhhbmRsZVkgKyA2KTtcbiAgICBjdHgubGluZVRvKGNyYW5rUGluWCwgY3JhbmtQaW5ZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBGbHl3aGVlbCByaW1cbiAgICBjdHgudHJhbnNsYXRlKHdoZWVsWCwgd2hlZWxZKTtcbiAgICBjdHgucm90YXRlKHNpbS5mbHl3aGVlbEFuZ2xlKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCB3aGVlbFIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNFRkUzQ0UnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGNvbXBhY3QgPyA1IDogNztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBQQUxFVFRFLmJyYXNzRGFyaztcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gUEFMRVRURS5icmFzc0xpZ2h0O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEZseXdoZWVsIHNwb2tlc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IFBBTEVUVEUuYnJhc3NEYXJrO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKGkgKiBNYXRoLlBJKSAvIDI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgICAgY3R4LmxpbmVUbyhNYXRoLmNvcyhhKSAqICh3aGVlbFIgLSA0KSwgTWF0aC5zaW4oYSkgKiAod2hlZWxSIC0gNCkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICAvLyBDZW50ZXIgaHViXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBQQUxFVFRFLnN0ZWVsRGFyaztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBGbHl3aGVlbCBXb3JrIE91dHB1dCBMYWJlbFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IFBBTEVUVEUuaW5rTXV0ZWQ7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDggOiAxMH1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgY3R4LmZpbGxUZXh0KCdGTFlXSEVFTCBXT1JLJywgd2hlZWxYLCB3aGVlbFkgKyB3aGVlbFIgKyA0KTtcbiAgICBjb25zdCBkaXNwbGF5VyA9IHNpbS5sYXN0Q3ljbGUgPyBNYXRoLnJvdW5kKHNpbS5sYXN0Q3ljbGUubmV0V29yaykgOiBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKHNpbS5jdXJyZW50Q3ljbGVXb3JrKSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IFBBTEVUVEUuaW5rO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMCA6IDEzfXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxUZXh0KGAke2Rpc3BsYXlXfSBKYCwgd2hlZWxYLCB3aGVlbFkgKyB3aGVlbFIgKyAoY29tcGFjdCA/IDE0IDogMTgpKTtcblxuICAgIC8vIC0tLSBDb2dlbmVyYXRpb24gSGVhdCBFeGNoYW5nZXIgQm94IChMb3dlciBSaWdodCkgLS0tXG4gICAgY29uc3QgY29nZW5XID0gTWF0aC5tYXgoNzAsIE1hdGgubWluKGNvbFcgLSA0LCAxMjgpKTtcbiAgICBjb25zdCBtaW5Db2dlblRvcCA9IHdoZWVsWSArIHdoZWVsUiArIChjb21wYWN0ID8gMjkgOiAzOCk7XG4gICAgY29uc3QgYXZhaWxDb2dlbkggPSBNYXRoLm1heCg0MiwgY3lsQm90dG9tWSArIDIyIC0gbWluQ29nZW5Ub3ApO1xuICAgIGNvbnN0IGNvZ2VuSCA9IE1hdGgubWluKGF2YWlsQ29nZW5ILCBNYXRoLm1heCg0NiwgTWF0aC5taW4oY29sSCAqIDAuMywgNzQpKSk7XG4gICAgY29uc3QgY29nZW5YID0gd2hlZWxYIC0gY29nZW5XICogMC41O1xuICAgIGNvbnN0IGNvZ2VuWSA9IE1hdGgubWF4KG1pbkNvZ2VuVG9wLCBjeWxCb3R0b21ZIC0gY29nZW5IICsgMTQpO1xuXG4gICAgLy8gUGlwZSBmcm9tIENvbGQgU2luayAvIEN5bGluZGVyIEJhc2UgaW50byBDb2dlbmVyYXRpb24gRXhjaGFuZ2VyXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3lsUmlnaHRYICsgMTIsIGN5bEJvdHRvbVkgKyAxNCk7XG4gICAgY3R4LmxpbmVUbyhjb2dlblgsIGN5bEJvdHRvbVkgKyAxNCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc2ltLmNvZ2VuZXJhdGlvbiA/IFBBTEVUVEUuY29nZW4gOiAnI0M3QjhBMSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IHNpbS5jb2dlbmVyYXRpb24gPyA1IDogMztcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBBbmltYXRlZCBncmVlbiB0aGVybWFsIHB1bHNlcyBhbG9uZyBwaXBlIHdoZW4gQ29nZW5lcmF0aW9uIGlzIGFjdGl2ZVxuICAgIGlmIChzaW0uY29nZW5lcmF0aW9uKSB7XG4gICAgICBjb25zdCBwdWxzZVggPSBsZXJwKGN5bFJpZ2h0WCArIDE0LCBjb2dlblggLSAyLCBzaW0uY29nZW5GbG93UGhhc2UpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwdWxzZVgsIGN5bEJvdHRvbVkgKyAxNCwgNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IFBBTEVUVEUuY29nZW5HbG93O1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBIZWF0IEV4Y2hhbmdlciBDYXJkXG4gICAgY3R4LmZpbGxTdHlsZSA9IHNpbS5jb2dlbmVyYXRpb24gPyAnI0VBRjdFRicgOiAnI0Y0RUVFMic7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc2ltLmNvZ2VuZXJhdGlvbiA/IFBBTEVUVEUuY29nZW4gOiAnI0M3QjhBMSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgZHJhd1JvdW5kZWRSZWN0KGN0eCwgY29nZW5YLCBjb2dlblksIGNvZ2VuVywgY29nZW5ILCA4KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFNlcnBlbnRpbmUgaGVhdC1leGNoYW5nZXIgY29pbCBncmFwaGljXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc2ltLmNvZ2VuZXJhdGlvbiA/IFBBTEVUVEUuY29nZW4gOiAnI0E2OTg4NCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY29uc3QgY29pbFgwID0gY29nZW5YICsgMTI7XG4gICAgY29uc3QgY29pbFgxID0gY29nZW5YICsgY29nZW5XIC0gMTI7XG4gICAgY29uc3QgY29pbFkwID0gY29nZW5ZICsgMTg7XG4gICAgY29uc3Qgc3RlcFkgPSAoY29nZW5IIC0gMzQpIC8gMztcbiAgICBjdHgubW92ZVRvKGNvaWxYMCwgY29pbFkwKTtcbiAgICBjdHgubGluZVRvKGNvaWxYMSwgY29pbFkwKTtcbiAgICBjdHgubGluZVRvKGNvaWxYMSwgY29pbFkwICsgc3RlcFkpO1xuICAgIGN0eC5saW5lVG8oY29pbFgwLCBjb2lsWTAgKyBzdGVwWSk7XG4gICAgY3R4LmxpbmVUbyhjb2lsWDAsIGNvaWxZMCArIHN0ZXBZICogMik7XG4gICAgY3R4LmxpbmVUbyhjb2lsWDEsIGNvaWxZMCArIHN0ZXBZICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTGFiZWxcbiAgICBjdHguZmlsbFN0eWxlID0gc2ltLmNvZ2VuZXJhdGlvbiA/ICcjMUY2MzNFJyA6IFBBTEVUVEUuaW5rTXV0ZWQ7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDggOiA5fXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjdHguZmlsbFRleHQoc2ltLmNvZ2VuZXJhdGlvbiA/ICdDT0dFTjogQUNUSVZFJyA6ICdDT0dFTjogT0ZGJywgY29nZW5YICsgY29nZW5XICogMC41LCBjb2dlblkgKyA1KTtcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgY29uc3QgcmVjUSA9IHNpbS5sYXN0Q3ljbGUgPyBNYXRoLnJvdW5kKHNpbS5sYXN0Q3ljbGUucVJlY292ZXJlZCkgOiAwO1xuICAgIGN0eC5maWxsVGV4dChcbiAgICAgIHNpbS5jb2dlbmVyYXRpb24gPyBgKyR7cmVjUX0gSiBIRUFUYCA6ICdXQVNURSBIRUFUJyxcbiAgICAgIGNvZ2VuWCArIGNvZ2VuVyAqIDAuNSxcbiAgICAgIGNvZ2VuWSArIGNvZ2VuSCAtIDRcbiAgICApO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQVkRpYWdyYW0oXG4gICAgc2ltOiBDYXJub3RFbmdpbmVTaW0sXG4gICAgcGFuZTogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgdzogbnVtYmVyOyBoOiBudW1iZXIgfVxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBjb21wYWN0ID0gcGFuZS5oIDwgMjUwIHx8IHBhbmUudyA8IDM0MDtcbiAgICBjb25zdCBwYWRMZWZ0ID0gY29tcGFjdCA/IDQ0IDogNTQ7XG4gICAgY29uc3QgcGFkUmlnaHQgPSBjb21wYWN0ID8gMTYgOiAyMjtcbiAgICBjb25zdCBwYWRUb3AgPSBjb21wYWN0ID8gMzAgOiAzNjtcbiAgICBjb25zdCBwYWRCb3R0b20gPSBjb21wYWN0ID8gMzQgOiA0MjtcblxuICAgIGNvbnN0IHBsb3RYID0gcGFuZS54ICsgcGFkTGVmdDtcbiAgICBjb25zdCBwbG90WSA9IHBhbmUueSArIHBhZFRvcDtcbiAgICBjb25zdCBwbG90VyA9IE1hdGgubWF4KDEyMCwgcGFuZS53IC0gcGFkTGVmdCAtIHBhZFJpZ2h0KTtcbiAgICBjb25zdCBwbG90SCA9IE1hdGgubWF4KDgwLCBwYW5lLmggLSBwYWRUb3AgLSBwYWRCb3R0b20pO1xuICAgIHRoaXMubGF5b3V0LnB2UGxvdCA9IHsgeDogcGxvdFgsIHk6IHBsb3RZLCB3OiBwbG90VywgaDogcGxvdEggfTtcblxuICAgIGNvbnN0IGNvcm5lcnMgPSBzaW0uZ2V0Q29ybmVycygpO1xuICAgIGNvbnN0IHRvWCA9ICh2OiBudW1iZXIpID0+IHBsb3RYICsgKHYgLyBjb3JuZXJzLnZBeGlzTWF4KSAqIHBsb3RXO1xuICAgIGNvbnN0IHRvWSA9IChwOiBudW1iZXIpID0+IHBsb3RZICsgcGxvdEggLSAocCAvIGNvcm5lcnMucEF4aXNNYXgpICogcGxvdEg7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIEdyYXBoIHBhcGVyIGJhY2tncm91bmRcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGQ0Y5RjAnO1xuICAgIGN0eC5maWxsUmVjdChwbG90WCwgcGxvdFksIHBsb3RXLCBwbG90SCk7XG5cbiAgICAvLyBHcmlkIGxpbmVzICYgYXhpcyB0aWNrc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEzMCwgMTAyLCA2OCwgMC4xNCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IHZTdGVwcyA9IDQ7XG4gICAgY29uc3QgcFN0ZXBzID0gNDtcbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5pbmtNdXRlZDtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gOSA6IDEwfXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSB2U3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgdlZhbCA9IChjb3JuZXJzLnZBeGlzTWF4ICogaSkgLyB2U3RlcHM7XG4gICAgICBjb25zdCBneCA9IHRvWCh2VmFsKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZ3gsIHBsb3RZKTtcbiAgICAgIGN0eC5saW5lVG8oZ3gsIHBsb3RZICsgcGxvdEgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgICBjdHguZmlsbFRleHQodlZhbC50b0ZpeGVkKDEpLCBneCwgcGxvdFkgKyBwbG90SCArIDUpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHBTdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCBwVmFsID0gKGNvcm5lcnMucEF4aXNNYXggKiBpKSAvIHBTdGVwcztcbiAgICAgIGNvbnN0IGd5ID0gdG9ZKHBWYWwpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwbG90WCwgZ3kpO1xuICAgICAgY3R4LmxpbmVUbyhwbG90WCArIHBsb3RXLCBneSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KGAke01hdGgucm91bmQocFZhbCl9YCwgcGxvdFggLSA2LCBneSk7XG4gICAgfVxuXG4gICAgLy8gQXhlc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IFBBTEVUVEUuaW5rO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHBsb3RYLCBwbG90WSk7XG4gICAgY3R4LmxpbmVUbyhwbG90WCwgcGxvdFkgKyBwbG90SCk7XG4gICAgY3R4LmxpbmVUbyhwbG90WCArIHBsb3RXLCBwbG90WSArIHBsb3RIKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBBeGlzIHRpdGxlc1xuICAgIGN0eC5maWxsU3R5bGUgPSBQQUxFVFRFLmluaztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gOSA6IDExfXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICBjdHguZmlsbFRleHQoJ1ZPTFVNRSBWIChMKScsIHBsb3RYICsgcGxvdFcgKiAwLjUsIHBhbmUueSArIHBhbmUuaCAtIDYpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKHBhbmUueCArIDE0LCBwbG90WSArIHBsb3RIICogMC41KTtcbiAgICBjdHgucm90YXRlKC1NYXRoLlBJIC8gMik7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjdHguZmlsbFRleHQoJ1BSRVNTVVJFIFAgKGtQYSknLCAwLCAwKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gLS0tIElkZWFsIENhcm5vdCBSZWZlcmVuY2UgQ3ljbGUgKDQgZGFzaGVkIGN1cnZlcykgLS0tXG4gICAgY29uc3QgaWRlYWxQb2x5OiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH1bXSA9IFtdO1xuICAgIGZvciAobGV0IHBoID0gMCBhcyBDYXJub3RQaGFzZUluZGV4OyBwaCA8IDQ7IHBoID0gKHBoICsgMSkgYXMgQ2Fybm90UGhhc2VJbmRleCkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IFBIQVNFX0lORk9bcGhdLmNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gcGggPT09IHNpbS5waGFzZSA/IDAuODUgOiAwLjM1O1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHBoID09PSBzaW0ucGhhc2UgPyAyLjUgOiAxLjY7XG4gICAgICBjdHguc2V0TGluZURhc2goWzUsIDRdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGNvbnN0IHNhbXBsZXMgPSAyNDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHNhbXBsZXM7IGkrKykge1xuICAgICAgICBjb25zdCBwdCA9IHNpbS5zYW1wbGVJZGVhbFN0YXRlKHBoLCBpIC8gc2FtcGxlcyk7XG4gICAgICAgIGNvbnN0IHB4ID0gdG9YKHB0LnYpO1xuICAgICAgICBjb25zdCBweSA9IHRvWShwdC5wKTtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgICAgIGlmIChpIDwgc2FtcGxlcykgaWRlYWxQb2x5LnB1c2goeyB4OiBweCwgeTogcHkgfSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBpZGVhbCB3b3JrIGFyZWEgYmFja2Ryb3BcbiAgICBpZiAoaWRlYWxQb2x5Lmxlbmd0aCA+IDMpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBpZGVhbFBvbHkuZm9yRWFjaCgocHQsIGlkeCkgPT4ge1xuICAgICAgICBpZiAoaWR4ID09PSAwKSBjdHgubW92ZVRvKHB0LngsIHB0LnkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8ocHQueCwgcHQueSk7XG4gICAgICB9KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMzAsIDE0OCwgNTYsIDAuMDgpJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIC0tLSBMYXN0IENvbXBsZXRlZCBMb29wIChTaGFkZWQgV29yayBBcmVhIFcpIC0tLVxuICAgIGlmIChzaW0ubGFzdENvbXBsZXRlZExvb3AubGVuZ3RoID4gNCkge1xuICAgICAgdGhpcy5kcmF3V29ya0xvb3BGaWxsKHNpbS5sYXN0Q29tcGxldGVkTG9vcCwgdG9YLCB0b1ksIHNpbS5jeWNsZUNlbGVicmF0ZVRpbWVyID4gMCA/IDAuMzYgOiAwLjIyKTtcbiAgICB9XG5cbiAgICAvLyAtLS0gTGl2ZSBUcmFjZWQgUGF0aCAtLS1cbiAgICBpZiAoc2ltLnRyYWNlZExvb3AubGVuZ3RoID4gMSkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzLjI7XG4gICAgICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuICAgICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCBzaW0udHJhY2VkTG9vcC5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBhID0gc2ltLnRyYWNlZExvb3BbaSAtIDFdO1xuICAgICAgICBjb25zdCBiID0gc2ltLnRyYWNlZExvb3BbaV07XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IFBIQVNFX0lORk9bYi5waGFzZV0uY29sb3I7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyh0b1goYS52KSwgdG9ZKGEucCkpO1xuICAgICAgICBjdHgubGluZVRvKHRvWChiLnYpLCB0b1koYi5wKSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gQ29ybmVyIG1hcmtlcnMgKDEsIDIsIDMsIDQpXG4gICAgY29uc3QgY29ybmVyUHRzID0gW1xuICAgICAgeyBsYWJlbDogJzEnLCB2OiBjb3JuZXJzLnYxLCBwOiBjb3JuZXJzLnAxIH0sXG4gICAgICB7IGxhYmVsOiAnMicsIHY6IGNvcm5lcnMudjIsIHA6IGNvcm5lcnMucDIgfSxcbiAgICAgIHsgbGFiZWw6ICczJywgdjogY29ybmVycy52MywgcDogY29ybmVycy5wMyB9LFxuICAgICAgeyBsYWJlbDogJzQnLCB2OiBjb3JuZXJzLnY0LCBwOiBjb3JuZXJzLnA0IH0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IGNwIG9mIGNvcm5lclB0cykge1xuICAgICAgY29uc3QgY3ggPSB0b1goY3Audik7XG4gICAgICBjb25zdCBjeSA9IHRvWShjcC5wKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY3gsIGN5LCA4LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZERjgnO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IFBBTEVUVEUuaW5rTXV0ZWQ7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IFBBTEVUVEUuaW5rO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDlweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KGNwLmxhYmVsLCBjeCwgY3kgKyAwLjUpO1xuICAgIH1cblxuICAgIC8vIFdvcmsgQXJlYSBDZW50ZXIgTGFiZWxcbiAgICBjb25zdCBjZW50ZXJWID0gKGNvcm5lcnMudjEgKyBjb3JuZXJzLnYyICsgY29ybmVycy52MyArIGNvcm5lcnMudjQpIC8gNDtcbiAgICBjb25zdCBjZW50ZXJQID0gKGNvcm5lcnMucDEgKyBjb3JuZXJzLnAyICsgY29ybmVycy5wMyArIGNvcm5lcnMucDQpIC8gNDtcbiAgICBjb25zdCBjeExhYmVsID0gdG9YKGNlbnRlclYpO1xuICAgIGNvbnN0IGN5TGFiZWwgPSB0b1koY2VudGVyUCk7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU1LCAyNTMsIDI0OCwgMC44NSknO1xuICAgIGNvbnN0IHdUYWdXID0gY29tcGFjdCA/IDc0IDogOTI7XG4gICAgY29uc3Qgd1RhZ0ggPSBjb21wYWN0ID8gMjIgOiAyNjtcbiAgICBkcmF3Um91bmRlZFJlY3QoY3R4LCBjeExhYmVsIC0gd1RhZ1cgLyAyLCBjeUxhYmVsIC0gd1RhZ0ggLyAyLCB3VGFnVywgd1RhZ0gsIDYpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjAxLCAxMzcsIDYwLCAwLjQ1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzhDNEQxNCc7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDkgOiAxMX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY29uc3Qgd29ya1ZhbCA9IHNpbS5sYXN0Q3ljbGUgPyBNYXRoLnJvdW5kKHNpbS5sYXN0Q3ljbGUubmV0V29yaykgOiBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKHNpbS5jdXJyZW50Q3ljbGVXb3JrKSk7XG4gICAgY3R4LmZpbGxUZXh0KGBXID0gJHt3b3JrVmFsfSBKYCwgY3hMYWJlbCwgY3lMYWJlbCArIDAuNSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIC0tLSBMaXZlIEdsb3dpbmcgU3RhdGUgUG9pbnQgKFAsIFYpIC0tLVxuICAgIGNvbnN0IGRvdFggPSB0b1goc2ltLnZvbHVtZSk7XG4gICAgY29uc3QgZG90WSA9IHRvWShzaW0ucHJlc3N1cmUpO1xuICAgIHRoaXMubGF5b3V0LnB2RG90ID0geyB4OiBkb3RYLCB5OiBkb3RZLCByOiAxOCB9O1xuXG4gICAgLy8gSWYgbGVha2luZywgZHJhdyBkYXNoZWQgZHJvcCBsaW5lIGZyb20gaWRlYWwgcHJlc3N1cmUgdG8gYWN0dWFsIGJsZWQgcHJlc3N1cmVcbiAgICBpZiAoc2ltLnByZXNzdXJlQmxlZWQgPiAwLjAxNSkge1xuICAgICAgY29uc3QgaWRlYWxZID0gdG9ZKHNpbS5pZGVhbFByZXNzdXJlKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBQQUxFVFRFLmxlYWtXYXJuO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguc2V0TGluZURhc2goWzMsIDNdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZG90WCwgaWRlYWxZKTtcbiAgICAgIGN0eC5saW5lVG8oZG90WCwgZG90WSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIE91dGVyIGhhbG9cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhkb3RYLCBkb3RZLCAxMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBgJHtQSEFTRV9JTkZPW3NpbS5waGFzZV0uY29sb3J9MzNgO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDcmlzcCBkb3RcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhkb3RYLCBkb3RZLCA2LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gc2ltLmxlYWsuYWN0aXZlID8gUEFMRVRURS5sZWFrV2FybiA6IFBIQVNFX0lORk9bc2ltLnBoYXNlXS5jb2xvcjtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjRkZGREY4JztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBMaXZlIFAsIFYgdGVsZW1ldHJ5IGJhZGdlIGluIHRvcC1yaWdodCBvZiBQViBwbG90XG4gICAgY29uc3QgYmFkZ2VXID0gY29tcGFjdCA/IDExMiA6IDEzODtcbiAgICBjb25zdCBiYWRnZUggPSBjb21wYWN0ID8gMzIgOiAzNjtcbiAgICBjb25zdCBieCA9IHBsb3RYICsgcGxvdFcgLSBiYWRnZVcgLSA2O1xuICAgIGNvbnN0IGJ5ID0gcGxvdFkgKyA2O1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDI1MywgMjQ4LCAwLjkyKSc7XG4gICAgZHJhd1JvdW5kZWRSZWN0KGN0eCwgYngsIGJ5LCBiYWRnZVcsIGJhZGdlSCwgOCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBQQUxFVFRFLmNhcmRCb3JkZXI7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5pbms7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDkgOiAxMH1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC5maWxsVGV4dChgUDogJHtNYXRoLnJvdW5kKHNpbS5wcmVzc3VyZSl9IGtQYWAsIGJ4ICsgOCwgYnkgKyA1KTtcbiAgICBjdHguZmlsbFRleHQoYFY6ICR7c2ltLnZvbHVtZS50b0ZpeGVkKDIpfSBMYCwgYnggKyA4LCBieSArIChjb21wYWN0ID8gMTcgOiAxOSkpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1dvcmtMb29wRmlsbChcbiAgICBwb2ludHM6IFBWUG9pbnRbXSxcbiAgICB0b1g6ICh2OiBudW1iZXIpID0+IG51bWJlcixcbiAgICB0b1k6IChwOiBudW1iZXIpID0+IG51bWJlcixcbiAgICBhbHBoYTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIHBvaW50cy5mb3JFYWNoKChwdCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBweCA9IHRvWChwdC52KTtcbiAgICAgIGNvbnN0IHB5ID0gdG9ZKHB0LnApO1xuICAgICAgaWYgKGlkeCA9PT0gMCkgY3R4Lm1vdmVUbyhweCwgcHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgfSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyMzIsIDEzNCwgNDIsICR7YWxwaGF9KWA7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMDEsIDExMCwgMzIsIDAuNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7XG4gIENIQUxMRU5HRV9NSVNTSU9OUyxcbiAgR0xPU1NBUllfRU5UUklFUyxcbiAgUEhBU0VfSU5GTyxcbiAgVFVUT1JJQUxfQ09NUExFVEVfQ0FSRCxcbiAgVFVUT1JJQUxfU1RFUFMsXG59IGZyb20gJy4vY29udGVudCc7XG5pbXBvcnQgeyBDYXJub3RFbmdpbmVTaW0gfSBmcm9tICcuL3BoeXNpY3MnO1xuaW1wb3J0IHsgTGFiUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB0eXBlIHtcbiAgQ2Fybm90UGhhc2VJbmRleCxcbiAgQ3ljbGVNZXRyaWNzLFxuICBEaWFsb2d1ZUNhcmQsXG4gIEdhbWVNb2RlLFxuICBHYW1lU2NyZWVuLFxuICBTaW1TdGF0ZVNuYXBzaG90LFxufSBmcm9tICcuL3R5cGVzJztcblxuY2xhc3MgQ2Fybm90RW5naW5lTGFiQXBwIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlbmRlcmVyOiBMYWJSZW5kZXJlcjtcbiAgcHJpdmF0ZSBzaW06IENhcm5vdEVuZ2luZVNpbTtcbiAgcHJpdmF0ZSBhdWRpbzogTGFiQXVkaW87XG5cbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIG1vZGU6IEdhbWVNb2RlID0gJ3R1dG9yaWFsJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdFRpbWVzdGFtcCA9IDA7XG5cbiAgLy8gUHJvZ3Jlc3Npb25cbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAwO1xuICBwcml2YXRlIG1pc3Npb25JbmRleCA9IDA7XG4gIHByaXZhdGUgZGlhbG9ndWVPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG5cbiAgLy8gSW5wdXQgc3RhdGVcbiAgcHJpdmF0ZSBpc0hvbGRpbmdEcml2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGlzRHJhZ2dpbmdQaXN0b24gPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nUFYgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSBmYWxzZTtcbiAgcHJpdmF0ZSBrZXlzRG93biA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIGxhc3RXaG9vc2hUaW1lID0gMDtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyID0gMDtcblxuICAvLyBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIHRvcEh1ZCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJvdHRvbURlY2shOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkaWFsb2d1ZU1vZGFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ2xvc3NhcnlNb2RhbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvYXN0RWwhOiBIVE1MRWxlbWVudDtcblxuICAvLyBIVUQgcmVhZG91dHNcbiAgcHJpdmF0ZSBwaGFzZVBpbGwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb2FsQmFubmVyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWZmRW5naW5lVmFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWZmQ2Fybm90VmFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWZmUGxhbnRWYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjeWNsZXNWYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0SG90U2xpZGVyITogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSB0Q29sZFNsaWRlciE6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgdEhvdFZhbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRDb2xkVmFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZHJpdmVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBhdXRvQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc2VhbEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGNvZ2VuQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGdsb3NzYXJ5QnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kZUJhZGdlITogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gRGlhbG9ndWUgRE9NXG4gIHByaXZhdGUgZGxnVGl0bGUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkbGdCb2R5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGxnVGVybUJveCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRsZ1Rlcm1Xb3JkITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGxnVGVybURlZiE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRsZ1RpcCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRsZ0J0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhYi1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IExhYlJlbmRlcmVyKHRoaXMuY2FudmFzKTtcbiAgICB0aGlzLnNpbSA9IG5ldyBDYXJub3RFbmdpbmVTaW0oKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPz8gZmFsc2U7XG5cbiAgICB0aGlzLmJpbmRET00oKTtcbiAgICB0aGlzLmJpbmRTaW11bGF0aW9uSG9va3MoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnBvcHVsYXRlR2xvc3NhcnkoKTtcbiAgICB0aGlzLnJlZ2lzdGVyR2xvYmFsSGFuZGxlKCk7XG5cbiAgICAvLyBQcmVsb2FkIGF1ZGlvIGFzc2V0IGluIGJhY2tncm91bmQgKHN0YXJ0cyBvbiBmaXJzdCB1c2VyIGdlc3R1cmUpXG4gICAgdm9pZCB0aGlzLmF1ZGlvLmluaXQoKTtcblxuICAgIC8vIEhhbmRsZSBpbml0aWFsIGxheW91dCBvbmNlIGZvbnRzIGFyZSByZWFkeVxuICAgIGNvbnN0IGRvUmVzaXplID0gKCkgPT4gdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICBkb1Jlc2l6ZSgpO1xuICAgIGRvY3VtZW50LmZvbnRzPy5yZWFkeS50aGVuKGRvUmVzaXplKTtcblxuICAgIC8vIFN0YXJ0IGxpdmUgYW5pbWF0aW9uIGxvb3AgKGJhY2tncm91bmQgdGl0bGUgYW5pbWF0aW9uIHJ1bnMgc21vb3RobHkhKVxuICAgIHRoaXMubGFzdFRpbWVzdGFtcCA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHRzKSA9PiB0aGlzLmxvb3AodHMpKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZERPTSgpOiB2b2lkIHtcbiAgICB0aGlzLnRvcEh1ZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3AtaHVkJykhO1xuICAgIHRoaXMuYm90dG9tRGVjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib3R0b20tZGVjaycpITtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMuZGlhbG9ndWVNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaWFsb2d1ZS1tb2RhbCcpITtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbW9kYWwnKSE7XG4gICAgdGhpcy50b2FzdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhYi10b2FzdCcpITtcblxuICAgIHRoaXMucGhhc2VQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BoYXNlLXBpbGwnKSE7XG4gICAgdGhpcy5nb2FsQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvYWwtYmFubmVyJykhO1xuICAgIHRoaXMuZWZmRW5naW5lVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VmZi1lbmdpbmUtdmFsJykhO1xuICAgIHRoaXMuZWZmQ2Fybm90VmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VmZi1jYXJub3QtdmFsJykhO1xuICAgIHRoaXMuZWZmUGxhbnRWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZWZmLXBsYW50LXZhbCcpITtcbiAgICB0aGlzLmN5Y2xlc1ZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjeWNsZXMtdmFsJykhO1xuICAgIHRoaXMubW9kZUJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGUtYmFkZ2UnKSE7XG5cbiAgICB0aGlzLnRIb3RTbGlkZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndC1ob3Qtc2xpZGVyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnRDb2xkU2xpZGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3QtY29sZC1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMudEhvdFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0LWhvdC12YWwnKSE7XG4gICAgdGhpcy50Q29sZFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0LWNvbGQtdmFsJykhO1xuXG4gICAgdGhpcy5kcml2ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZHJpdmUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmF1dG9CdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWF1dG8nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnNlYWxCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNlYWwnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmNvZ2VuQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb2dlbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMubXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZ2xvc3NhcnlCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLmRsZ1RpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RsZy10aXRsZScpITtcbiAgICB0aGlzLmRsZ0JvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGxnLWJvZHknKSE7XG4gICAgdGhpcy5kbGdUZXJtQm94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RsZy10ZXJtLWJveCcpITtcbiAgICB0aGlzLmRsZ1Rlcm1Xb3JkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RsZy10ZXJtLXdvcmQnKSE7XG4gICAgdGhpcy5kbGdUZXJtRGVmID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RsZy10ZXJtLWRlZicpITtcbiAgICB0aGlzLmRsZ1RpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkbGctdGlwJykhO1xuICAgIHRoaXMuZGxnQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RsZy1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFNpbXVsYXRpb25Ib29rcygpOiB2b2lkIHtcbiAgICB0aGlzLnNpbS5vblBoYXNlQ2hhbmdlID0gKG5ld1BoYXNlOiBDYXJub3RQaGFzZUluZGV4KSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlQaGFzZUNoaW1lKG5ld1BoYXNlKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgdGhpcy5zaW0ub25MZWFrVHJpZ2dlcmVkID0gKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5TGVha1dhcm5pbmcoKTtcbiAgICAgICAgdGhpcy5zaG93VG9hc3QoJ1ZhbHZlIHNlYWwgbG9vc2VuZWQhIFRhcCBcIlRpZ2h0ZW4gU2VhbFwiIHRvIHN0b3AgcHJlc3N1cmUgYmxlZWQtb2ZmLicpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICB0aGlzLnNpbS5vbkN5Y2xlQ29tcGxldGUgPSAobWV0cmljczogQ3ljbGVNZXRyaWNzKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q3ljbGVDb21wbGV0ZSgpO1xuICAgICAgdGhpcy5ldmFsdWF0ZVByb2dyZXNzaW9uKG1ldHJpY3MpO1xuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuXG4gICAgLy8gVGl0bGUgYnV0dG9uc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtdHV0b3JpYWwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zdGFydExhYigndHV0b3JpYWwnKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LXNhbmRib3gnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zdGFydExhYignc2FuZGJveCcpO1xuICAgIH0pO1xuXG4gICAgLy8gRGlhbG9ndWUgJiBHbG9zc2FyeSBtb2RhbHNcbiAgICB0aGlzLmRsZ0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmRpc21pc3NEaWFsb2d1ZSgpO1xuICAgIH0pO1xuICAgIHRoaXMuZ2xvc3NhcnlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy50b2dnbGVHbG9zc2FyeSh0cnVlKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWdsb3NzYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMudG9nZ2xlR2xvc3NhcnkoZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgLy8gTXV0ZSB0b2dnbGVcbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ0F1ZGlvJztcbiAgICAgIHRoaXMubXV0ZUJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdpcy1tdXRlZCcsIG11dGVkKTtcbiAgICB9KTtcblxuICAgIC8vIFRlbXBlcmF0dXJlIHNsaWRlcnNcbiAgICB0aGlzLnRIb3RTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBjb25zdCBob3QgPSBOdW1iZXIodGhpcy50SG90U2xpZGVyLnZhbHVlKTtcbiAgICAgIGNvbnN0IGNvbGQgPSBNYXRoLm1pbih0aGlzLnNpbS50Q29sZCwgaG90IC0gMTAwKTtcbiAgICAgIHRoaXMuc2ltLnNldFRlbXBlcmF0dXJlcyhob3QsIGNvbGQpO1xuICAgICAgdGhpcy50Q29sZFNsaWRlci52YWx1ZSA9IFN0cmluZyh0aGlzLnNpbS50Q29sZCk7XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMudENvbGRTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBjb25zdCBjb2xkID0gTnVtYmVyKHRoaXMudENvbGRTbGlkZXIudmFsdWUpO1xuICAgICAgY29uc3QgaG90ID0gTWF0aC5tYXgodGhpcy5zaW0udEhvdCwgY29sZCArIDEwMCk7XG4gICAgICB0aGlzLnNpbS5zZXRUZW1wZXJhdHVyZXMoaG90LCBjb2xkKTtcbiAgICAgIHRoaXMudEhvdFNsaWRlci52YWx1ZSA9IFN0cmluZyh0aGlzLnNpbS50SG90KTtcbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIH0pO1xuXG4gICAgLy8gSG9sZC10by1kcml2ZSBidXR0b24gKHdvcmtzIHdpdGggbW91c2UgYW5kIHRvdWNoKVxuICAgIGNvbnN0IHN0YXJ0RHJpdmUgPSAoZTogRXZlbnQpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuaXNIb2xkaW5nRHJpdmUgPSB0cnVlO1xuICAgICAgdGhpcy5kcml2ZUJ0bi5jbGFzc0xpc3QuYWRkKCdpcy1hY3RpdmUnKTtcbiAgICAgIHRoaXMudHJpZ2dlcldob29zaElmUmVhZHkoKTtcbiAgICB9O1xuICAgIGNvbnN0IHN0b3BEcml2ZSA9ICgpID0+IHtcbiAgICAgIHRoaXMuaXNIb2xkaW5nRHJpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuZHJpdmVCdG4uY2xhc3NMaXN0LnJlbW92ZSgnaXMtYWN0aXZlJyk7XG4gICAgfTtcbiAgICB0aGlzLmRyaXZlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgc3RhcnREcml2ZSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIHN0b3BEcml2ZSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBzdG9wRHJpdmUpO1xuXG4gICAgLy8gQXV0by1jeWNsZSB0b2dnbGVcbiAgICB0aGlzLmF1dG9CdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zaW0uYXV0b0N5Y2xlID0gIXRoaXMuc2ltLmF1dG9DeWNsZTtcbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIH0pO1xuXG4gICAgLy8gVGlnaHRlbiBTZWFsIGJ1dHRvblxuICAgIHRoaXMuc2VhbEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudGlnaHRlblNlYWwoKTtcbiAgICB9KTtcblxuICAgIC8vIENvZ2VuZXJhdGlvbiB0b2dnbGVcbiAgICB0aGlzLmNvZ2VuQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2ltLmNvZ2VuZXJhdGlvbiA9ICF0aGlzLnNpbS5jb2dlbmVyYXRpb247XG4gICAgICB0aGlzLnNob3dUb2FzdChcbiAgICAgICAgdGhpcy5zaW0uY29nZW5lcmF0aW9uXG4gICAgICAgICAgPyAnQ29nZW5lcmF0aW9uIE9OOiBFeGhhdXN0IGhlYXQgbm93IHdhcm1zIHRoZSBkaXN0cmljdCBsb29wISdcbiAgICAgICAgICA6ICdDb2dlbmVyYXRpb24gT0ZGOiBFeGhhdXN0IGhlYXQgcmVqZWN0ZWQgZGlyZWN0bHkgdG8gY29sZCBzaW5rLidcbiAgICAgICk7XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB9KTtcblxuICAgIC8vIENhbnZhcyBkaXJlY3QgaW50ZXJhY3Rpb24gKGRyYWcgcGlzdG9uIGhhbmRsZSwgZHJhZyBQViBkb3QsIG9yIHRhcCBsZWFraW5nIHZhbHZlKVxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHRoaXMub25DYW52YXNQb2ludGVyRG93bihlKSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHRoaXMub25DYW52YXNQb2ludGVyTW92ZShlKSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsICgpID0+IHtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ1Bpc3RvbiA9IGZhbHNlO1xuICAgICAgdGhpcy5pc0RyYWdnaW5nUFYgPSBmYWxzZTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIGNvbnRyb2xzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdBcnJvd1JpZ2h0Jykge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRMYWIoJ3R1dG9yaWFsJyk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLmRpYWxvZ3VlT3Blbikge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmRpc21pc3NEaWFsb2d1ZSgpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5nbG9zc2FyeU9wZW4pIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy50b2dnbGVHbG9zc2FyeShmYWxzZSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmtleXNEb3duLmFkZChlLmNvZGUpO1xuICAgICAgICB0aGlzLnRyaWdnZXJXaG9vc2hJZlJlYWR5KCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleUYnICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuZGlhbG9ndWVPcGVuKSB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy50aWdodGVuU2VhbCgpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlDJyAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLmRpYWxvZ3VlT3Blbikge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc2ltLmNvZ2VuZXJhdGlvbiA9ICF0aGlzLnNpbS5jb2dlbmVyYXRpb247XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdFc2NhcGUnICYmIHRoaXMuZ2xvc3NhcnlPcGVuKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlR2xvc3NhcnkoZmFsc2UpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleXVwJywgKGUpID0+IHtcbiAgICAgIHRoaXMua2V5c0Rvd24uZGVsZXRlKGUuY29kZSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG9uQ2FudmFzUG9pbnRlckRvd24oZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5kaWFsb2d1ZU9wZW4gfHwgdGhpcy5nbG9zc2FyeU9wZW4pIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHggPSBlLmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3QgeSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuICAgIGNvbnN0IEwgPSB0aGlzLnJlbmRlcmVyLmxheW91dDtcblxuICAgIC8vIDEuIENoZWNrIGxlYWtpbmcgdmFsdmUgdGFwIGZpcnN0XG4gICAgaWYgKHRoaXMuc2ltLmxlYWsuYWN0aXZlKSB7XG4gICAgICBjb25zdCB2SGl0ID0gdGhpcy5zaW0ubGVhay52YWx2ZSA9PT0gJ2ludGFrZScgPyBMLmludGFrZVZhbHZlIDogTC5leGhhdXN0VmFsdmU7XG4gICAgICBpZiAoTWF0aC5oeXBvdCh4IC0gdkhpdC54LCB5IC0gdkhpdC55KSA8PSB2SGl0LnIgKyAxNikge1xuICAgICAgICB0aGlzLnRpZ2h0ZW5TZWFsKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBDaGVjayBwaXN0b24gaGFuZGxlIGRyYWdcbiAgICBjb25zdCBwaCA9IEwucGlzdG9uSGFuZGxlO1xuICAgIGlmICh4ID49IHBoLnggLSAyNCAmJiB4IDw9IHBoLnggKyBwaC53ICsgMjQgJiYgeSA+PSBwaC55IC0gMjQgJiYgeSA8PSBwaC55ICsgcGguaCArIDI0KSB7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmdQaXN0b24gPSB0cnVlO1xuICAgICAgdGhpcy50cmlnZ2VyV2hvb3NoSWZSZWFkeSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDMuIENoZWNrIFBWIGRvdCBkcmFnXG4gICAgaWYgKE1hdGguaHlwb3QoeCAtIEwucHZEb3QueCwgeSAtIEwucHZEb3QueSkgPD0gTC5wdkRvdC5yICsgMjIpIHtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ1BWID0gdHJ1ZTtcbiAgICAgIHRoaXMudHJpZ2dlcldob29zaElmUmVhZHkoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9uQ2FudmFzUG9pbnRlck1vdmUoZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmlzRHJhZ2dpbmdQaXN0b24gJiYgIXRoaXMuaXNEcmFnZ2luZ1BWKSByZXR1cm47XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHggPSBlLmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3QgeSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuICAgIGNvbnN0IEwgPSB0aGlzLnJlbmRlcmVyLmxheW91dDtcblxuICAgIGlmICh0aGlzLmlzRHJhZ2dpbmdQaXN0b24pIHtcbiAgICAgIGNvbnN0IHBoID0gTC5waXN0b25IYW5kbGU7XG4gICAgICAvLyBIaWdoZXIgWSBvbiBzY3JlZW4gPSBjb21wcmVzc2VkIChub3JtViA9IDApOyBsb3dlciBZIG9uIHNjcmVlbiA9IGV4cGFuZGVkIChub3JtViA9IDEpXG4gICAgICBjb25zdCBub3JtViA9IDEgLSAoeSAtIHBoLm1pblkpIC8gTWF0aC5tYXgoMSwgcGgubWF4WSAtIHBoLm1pblkpO1xuICAgICAgdGhpcy5zaW0uZHJhZ1Rvd2FyZE5vcm1hbGl6ZWRWb2x1bWUoTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgbm9ybVYpKSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmlzRHJhZ2dpbmdQVikge1xuICAgICAgY29uc3QgcGxvdCA9IEwucHZQbG90O1xuICAgICAgY29uc3QgY29ybmVycyA9IHRoaXMuc2ltLmdldENvcm5lcnMoKTtcbiAgICAgIGNvbnN0IHRhcmdldFYgPSAoKHggLSBwbG90LngpIC8gTWF0aC5tYXgoMSwgcGxvdC53KSkgKiBjb3JuZXJzLnZBeGlzTWF4O1xuICAgICAgY29uc3Qgbm9ybVYgPSAodGFyZ2V0ViAtIGNvcm5lcnMudjEpIC8gTWF0aC5tYXgoMC4wMSwgY29ybmVycy52MyAtIGNvcm5lcnMudjEpO1xuICAgICAgdGhpcy5zaW0uZHJhZ1Rvd2FyZE5vcm1hbGl6ZWRWb2x1bWUoTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgbm9ybVYpKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyV2hvb3NoSWZSZWFkeSgpOiB2b2lkIHtcbiAgICBjb25zdCBub3cgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBpZiAobm93IC0gdGhpcy5sYXN0V2hvb3NoVGltZSA+IDI2MCkge1xuICAgICAgdGhpcy5sYXN0V2hvb3NoVGltZSA9IG5vdztcbiAgICAgIHRoaXMuYXVkaW8ucGxheVBpc3Rvbldob29zaCh0aGlzLnNpbS5waGFzZSA9PT0gMCB8fCB0aGlzLnNpbS5waGFzZSA9PT0gMSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIGNvbnN0IGggPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgY29uc3QgdG9wSCA9IHRoaXMuc2NyZWVuID09PSAncGxheWluZycgPyB0aGlzLnRvcEh1ZC5vZmZzZXRIZWlnaHQgOiAwO1xuICAgIGNvbnN0IGJvdEggPSB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnID8gdGhpcy5ib3R0b21EZWNrLm9mZnNldEhlaWdodCA6IDA7XG4gICAgdGhpcy5yZW5kZXJlci5yZXNpemUodywgaCwgdG9wSCwgYm90SCk7XG4gIH1cblxuICBzdGFydExhYihtb2RlOiBHYW1lTW9kZSA9ICd0dXRvcmlhbCcpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLm1vZGUgPSBtb2RlO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2lzLWhpZGRlbicpO1xuICAgIHRoaXMudG9wSHVkLmNsYXNzTGlzdC5yZW1vdmUoJ2lzLWhpZGRlbicpO1xuICAgIHRoaXMuYm90dG9tRGVjay5jbGFzc0xpc3QucmVtb3ZlKCdpcy1oaWRkZW4nKTtcblxuICAgIC8vIFJlc2V0IHNpbXVsYXRpb24gY2xlYW5seVxuICAgIHRoaXMuc2ltID0gbmV3IENhcm5vdEVuZ2luZVNpbSgpO1xuICAgIHRoaXMuYmluZFNpbXVsYXRpb25Ib29rcygpO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB0aGlzLm1pc3Npb25JbmRleCA9IDA7XG4gICAgdGhpcy50SG90U2xpZGVyLnZhbHVlID0gU3RyaW5nKHRoaXMuc2ltLnRIb3QpO1xuICAgIHRoaXMudENvbGRTbGlkZXIudmFsdWUgPSBTdHJpbmcodGhpcy5zaW0udENvbGQpO1xuXG4gICAgaWYgKG1vZGUgPT09ICd0dXRvcmlhbCcpIHtcbiAgICAgIHRoaXMuc2ltLmxlYWtzRW5hYmxlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5zaW0uY29nZW5lcmF0aW9uID0gZmFsc2U7XG4gICAgICB0aGlzLnNob3dEaWFsb2d1ZShUVVRPUklBTF9TVEVQU1swXS5pbnRyb0NhcmQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNpbS5sZWFrc0VuYWJsZWQgPSB0cnVlO1xuICAgICAgdGhpcy5zaW0ubGVhay5jb29sZG93biA9IDEwO1xuICAgICAgdGhpcy5zaG93VG9hc3QoJ1NhbmRib3ggTW9kZSBhY3RpdmUhIEV4cGVyaW1lbnQgZnJlZWx5IHdpdGggQ2Fybm90IGxpbWl0cywgc2VhbHMgJiBjb2dlbmVyYXRpb24uJyk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgLy8gUmUtbWVhc3VyZSBIVUQgaGVpZ2h0cyBub3cgdGhhdCB0aGV5IGFyZSB2aXNpYmxlXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93RGlhbG9ndWUoY2FyZDogRGlhbG9ndWVDYXJkKTogdm9pZCB7XG4gICAgdGhpcy5kaWFsb2d1ZU9wZW4gPSB0cnVlO1xuICAgIHRoaXMuZGxnVGl0bGUudGV4dENvbnRlbnQgPSBjYXJkLnRpdGxlO1xuICAgIHRoaXMuZGxnQm9keS50ZXh0Q29udGVudCA9IGNhcmQuYm9keTtcbiAgICBpZiAoY2FyZC50ZXJtKSB7XG4gICAgICB0aGlzLmRsZ1Rlcm1Cb3guY2xhc3NMaXN0LnJlbW92ZSgnaXMtaGlkZGVuJyk7XG4gICAgICB0aGlzLmRsZ1Rlcm1Xb3JkLnRleHRDb250ZW50ID0gY2FyZC50ZXJtLndvcmQ7XG4gICAgICB0aGlzLmRsZ1Rlcm1EZWYudGV4dENvbnRlbnQgPSBjYXJkLnRlcm0uZGVmaW5pdGlvbjtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5kbGdUZXJtQm94LmNsYXNzTGlzdC5hZGQoJ2lzLWhpZGRlbicpO1xuICAgIH1cbiAgICBpZiAoY2FyZC50aXApIHtcbiAgICAgIHRoaXMuZGxnVGlwLmNsYXNzTGlzdC5yZW1vdmUoJ2lzLWhpZGRlbicpO1xuICAgICAgdGhpcy5kbGdUaXAudGV4dENvbnRlbnQgPSBjYXJkLnRpcDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5kbGdUaXAuY2xhc3NMaXN0LmFkZCgnaXMtaGlkZGVuJyk7XG4gICAgfVxuICAgIHRoaXMuZGxnQnRuLnRleHRDb250ZW50ID0gY2FyZC5idXR0b25MYWJlbCA/PyAnR290IEl0ISc7XG4gICAgdGhpcy5kaWFsb2d1ZU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2lzLWhpZGRlbicpO1xuICB9XG5cbiAgZGlzbWlzc0RpYWxvZ3VlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kaWFsb2d1ZU9wZW4pIHJldHVybjtcbiAgICB0aGlzLmRpYWxvZ3VlT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuZGlhbG9ndWVNb2RhbC5jbGFzc0xpc3QuYWRkKCdpcy1oaWRkZW4nKTtcblxuICAgIC8vIFRyaWdnZXIgc2NyaXB0ZWQgbGVhayByaWdodCB3aGVuIFN0ZXAgMyBiZWdpbnNcbiAgICBpZiAodGhpcy5tb2RlID09PSAndHV0b3JpYWwnICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAyICYmICF0aGlzLnNpbS5sZWFrLmFjdGl2ZSkge1xuICAgICAgdGhpcy5zaW0udHJpZ2dlckxlYWsoJ2V4aGF1c3QnKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZUdsb3NzYXJ5KG9wZW46IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5T3BlbiA9IG9wZW47XG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2lzLWhpZGRlbicsICFvcGVuKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9wdWxhdGVHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICBjb25zdCBsaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LWxpc3QnKTtcbiAgICBpZiAoIWxpc3QpIHJldHVybjtcbiAgICBsaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgZW50cnkgb2YgR0xPU1NBUllfRU5UUklFUykge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAnZ2xvc3NhcnktaXRlbSc7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW0taGVhZFwiPlxuICAgICAgICAgIDxzdHJvbmc+JHtlbnRyeS50ZXJtfTwvc3Ryb25nPlxuICAgICAgICAgICR7ZW50cnkuZm9ybXVsYSA/IGA8c3BhbiBjbGFzcz1cImdsb3NzYXJ5LWZvcm11bGFcIj4ke2VudHJ5LmZvcm11bGF9PC9zcGFuPmAgOiAnJ31cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwPiR7ZW50cnkucGxhaW5EZWZpbml0aW9ufTwvcD5cbiAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1leFwiPjxlbT5SZWFsLXdvcmxkOjwvZW0+ICR7ZW50cnkucmVhbFdvcmxkRXhhbXBsZX08L3A+XG4gICAgICBgO1xuICAgICAgbGlzdC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICB0aWdodGVuU2VhbCgpOiB2b2lkIHtcbiAgICBjb25zdCBmaXhlZCA9IHRoaXMuc2ltLnRpZ2h0ZW5TZWFsKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2VhbFRpZ2h0ZW4oKTtcbiAgICBpZiAoZml4ZWQpIHtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdTZWFsIHRpZ2h0ZW5lZCEgQ3lsaW5kZXIgcHJlc3N1cmUgcmVzdG9yZWQgdG8gdGhlIGlkZWFsIENhcm5vdCBjdXJ2ZS4nKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnQWxsIHZhbHZlIHNlYWxzIGFyZSBhbHJlYWR5IHRpZ2h0IScpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgZXZhbHVhdGVQcm9ncmVzc2lvbihtZXRyaWNzOiBDeWNsZU1ldHJpY3MpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tb2RlID09PSAndHV0b3JpYWwnKSB7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDApIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgICB0aGlzLnNob3dEaWFsb2d1ZShUVVRPUklBTF9TVEVQU1sxXS5pbnRyb0NhcmQpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgICBpZiAobWV0cmljcy5jYXJub3RMaW1pdCA+PSAwLjYpIHtcbiAgICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICAgICAgdGhpcy5zaW0ubGVha3NFbmFibGVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLnNob3dEaWFsb2d1ZShUVVRPUklBTF9TVEVQU1syXS5pbnRyb0NhcmQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc2hvd1RvYXN0KFxuICAgICAgICAgICAgYENhcm5vdCBMaW1pdCBpcyAke01hdGgucm91bmQobWV0cmljcy5jYXJub3RMaW1pdCAqIDEwMCl9JS4gUmFpc2UgVF9ob3Qgb3IgbG93ZXIgVF9jb2xkIHRvIGhpdCA2MCUhYFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDIpIHtcbiAgICAgICAgaWYgKCF0aGlzLnNpbS5sZWFrLmFjdGl2ZSAmJiB0aGlzLnNpbS5sZWFrLmxlYWtzRml4ZWRUb3RhbCA+IDApIHtcbiAgICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICAgICAgdGhpcy5zaG93RGlhbG9ndWUoVFVUT1JJQUxfU1RFUFNbM10uaW50cm9DYXJkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNob3dUb2FzdCgnRml4IHRoZSB2YWx2ZSBsZWFrIHdpdGggXCJUaWdodGVuIFNlYWxcIiBmaXJzdCwgdGhlbiBjb21wbGV0ZSBhIGN5Y2xlIScpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAzKSB7XG4gICAgICAgIGlmICh0aGlzLnNpbS5jb2dlbmVyYXRpb24gJiYgbWV0cmljcy5wbGFudEVmZmljaWVuY3kgPj0gMC43NSkge1xuICAgICAgICAgIHRoaXMubW9kZSA9ICdjaGFsbGVuZ2UnO1xuICAgICAgICAgIHRoaXMubWlzc2lvbkluZGV4ID0gMDtcbiAgICAgICAgICB0aGlzLnNob3dEaWFsb2d1ZShUVVRPUklBTF9DT01QTEVURV9DQVJEKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNob3dUb2FzdCgnVG9nZ2xlIENvZ2VuZXJhdGlvbiBPTiB0byBib29zdCBQbGFudCBFZmZpY2llbmN5ID49IDc1JSEnKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5tb2RlID09PSAnY2hhbGxlbmdlJyAmJiB0aGlzLm1pc3Npb25JbmRleCA8IENIQUxMRU5HRV9NSVNTSU9OUy5sZW5ndGgpIHtcbiAgICAgIGNvbnN0IG1pc3Npb24gPSBDSEFMTEVOR0VfTUlTU0lPTlNbdGhpcy5taXNzaW9uSW5kZXhdO1xuICAgICAgY29uc3Qgc25hcDogU2ltU3RhdGVTbmFwc2hvdCA9IHtcbiAgICAgICAgdEhvdDogdGhpcy5zaW0udEhvdCxcbiAgICAgICAgdENvbGQ6IHRoaXMuc2ltLnRDb2xkLFxuICAgICAgICBjb2dlbmVyYXRpb246IHRoaXMuc2ltLmNvZ2VuZXJhdGlvbixcbiAgICAgICAgbGFzdEN5Y2xlOiBtZXRyaWNzLFxuICAgICAgICBjeWNsZXNDb21wbGV0ZWQ6IHRoaXMuc2ltLmN5Y2xlc0NvbXBsZXRlZCxcbiAgICAgICAgdG90YWxOZXRXb3JrOiB0aGlzLnNpbS50b3RhbE5ldFdvcmssXG4gICAgICAgIGNsZWFuQ3ljbGVzU3RyZWFrOiB0aGlzLnNpbS5jbGVhbkN5Y2xlc1N0cmVhayxcbiAgICAgICAgbGVha3NGaXhlZFRvdGFsOiB0aGlzLnNpbS5sZWFrLmxlYWtzRml4ZWRUb3RhbCxcbiAgICAgIH07XG4gICAgICBpZiAobWlzc2lvbi5jaGVjayhzbmFwKSkge1xuICAgICAgICB0aGlzLnNpbS5zY29yZSArPSAyNTA7XG4gICAgICAgIHRoaXMubWlzc2lvbkluZGV4ICs9IDE7XG4gICAgICAgIGNvbnN0IG5leHRNaXNzaW9uID0gQ0hBTExFTkdFX01JU1NJT05TW3RoaXMubWlzc2lvbkluZGV4XTtcbiAgICAgICAgdGhpcy5zaG93RGlhbG9ndWUoe1xuICAgICAgICAgIGlkOiBgbWlzc2lvbl9kb25lXyR7bWlzc2lvbi5pZH1gLFxuICAgICAgICAgIHNwZWFrZXI6ICdDaGllZiBFbmdpbmVlciBNYXlhJyxcbiAgICAgICAgICB0aXRsZTogYE1pc3Npb24gJHttaXNzaW9uLm51bWJlcn0gQ29tcGxldGUhYCxcbiAgICAgICAgICBib2R5OiBtaXNzaW9uLnJld2FyZFRleHQsXG4gICAgICAgICAgdGlwOiBuZXh0TWlzc2lvblxuICAgICAgICAgICAgPyBgTmV4dCB1cCBcdTIwMTQgTWlzc2lvbiAke25leHRNaXNzaW9uLm51bWJlcn06ICR7bmV4dE1pc3Npb24ub2JqZWN0aXZlVGV4dH1gXG4gICAgICAgICAgICA6ICdBbGwgbWlzc2lvbnMgY29tcGxldGUhIFlvdSB1bmxvY2tlZCBvcGVuIFNhbmRib3ggTGFiIG1vZGUuJyxcbiAgICAgICAgICBidXR0b25MYWJlbDogbmV4dE1pc3Npb24gPyAnTmV4dCBNaXNzaW9uJyA6ICdFbnRlciBTYW5kYm94JyxcbiAgICAgICAgfSk7XG4gICAgICAgIGlmICghbmV4dE1pc3Npb24pIHtcbiAgICAgICAgICB0aGlzLm1vZGUgPSAnc2FuZGJveCc7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dUb2FzdChtZXNzYWdlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnRvYXN0RWwudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QucmVtb3ZlKCdpcy1oaWRkZW4nKTtcbiAgICB0aGlzLnRvYXN0VGltZXIgPSAzLjY7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuIGZhbHNlO1xuICAgIGZvciAoY29uc3QgZ3Agb2YgcGFkcykge1xuICAgICAgaWYgKCFncCkgY29udGludWU7XG4gICAgICBpZiAoZ3AuYnV0dG9uc1swXT8ucHJlc3NlZCB8fCBncC5idXR0b25zWzddPy5wcmVzc2VkKSByZXR1cm4gdHJ1ZTtcbiAgICAgIGlmIChncC5idXR0b25zWzJdPy5wcmVzc2VkICYmIHRoaXMuc2ltLmxlYWsuYWN0aXZlKSB7XG4gICAgICAgIHRoaXMudGlnaHRlblNlYWwoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IHBJbmZvID0gUEhBU0VfSU5GT1t0aGlzLnNpbS5waGFzZV07XG4gICAgdGhpcy5waGFzZVBpbGwudGV4dENvbnRlbnQgPSBwSW5mby5zaG9ydE5hbWU7XG4gICAgdGhpcy5waGFzZVBpbGwuc3R5bGUuYm9yZGVyQ29sb3IgPSBwSW5mby5jb2xvcjtcbiAgICB0aGlzLnBoYXNlUGlsbC5zdHlsZS5jb2xvciA9IHBJbmZvLmNvbG9yO1xuXG4gICAgY29uc3QgY2Fybm90UGN0ID0gTWF0aC5yb3VuZCh0aGlzLnNpbS5nZXRDYXJub3RMaW1pdCgpICogMTAwKTtcbiAgICBjb25zdCBlbmdQY3QgPSB0aGlzLnNpbS5sYXN0Q3ljbGVcbiAgICAgID8gTWF0aC5yb3VuZCh0aGlzLnNpbS5sYXN0Q3ljbGUuZW5naW5lRWZmaWNpZW5jeSAqIDEwMClcbiAgICAgIDogTWF0aC5yb3VuZCh0aGlzLnNpbS5nZXRDYXJub3RMaW1pdCgpICogKDEgLSB0aGlzLnNpbS5wcmVzc3VyZUJsZWVkKSAqIDEwMCk7XG4gICAgY29uc3QgcGxhbnRQY3QgPSB0aGlzLnNpbS5sYXN0Q3ljbGVcbiAgICAgID8gTWF0aC5yb3VuZCh0aGlzLnNpbS5sYXN0Q3ljbGUucGxhbnRFZmZpY2llbmN5ICogMTAwKVxuICAgICAgOiB0aGlzLnNpbS5jb2dlbmVyYXRpb25cbiAgICAgICAgPyBNYXRoLm1pbig5NCwgTWF0aC5yb3VuZChlbmdQY3QgKyAoMTAwIC0gZW5nUGN0KSAqIDAuNjIpKVxuICAgICAgICA6IGVuZ1BjdDtcblxuICAgIHRoaXMuZWZmRW5naW5lVmFsLnRleHRDb250ZW50ID0gYCR7ZW5nUGN0fSVgO1xuICAgIHRoaXMuZWZmQ2Fybm90VmFsLnRleHRDb250ZW50ID0gYCR7Y2Fybm90UGN0fSVgO1xuICAgIHRoaXMuZWZmUGxhbnRWYWwudGV4dENvbnRlbnQgPSBgJHtwbGFudFBjdH0lYDtcbiAgICB0aGlzLmN5Y2xlc1ZhbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNpbS5jeWNsZXNDb21wbGV0ZWQpO1xuXG4gICAgdGhpcy50SG90VmFsLnRleHRDb250ZW50ID0gYCR7dGhpcy5zaW0udEhvdH0gS2A7XG4gICAgdGhpcy50Q29sZFZhbC50ZXh0Q29udGVudCA9IGAke3RoaXMuc2ltLnRDb2xkfSBLYDtcblxuICAgIHRoaXMuYXV0b0J0bi5jbGFzc0xpc3QudG9nZ2xlKCdpcy1vbicsIHRoaXMuc2ltLmF1dG9DeWNsZSk7XG4gICAgdGhpcy5hdXRvQnRuLnRleHRDb250ZW50ID0gdGhpcy5zaW0uYXV0b0N5Y2xlID8gJ0F1dG86IE9OJyA6ICdBdXRvOiBPRkYnO1xuXG4gICAgdGhpcy5jb2dlbkJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdpcy1vbicsIHRoaXMuc2ltLmNvZ2VuZXJhdGlvbik7XG4gICAgdGhpcy5jb2dlbkJ0bi50ZXh0Q29udGVudCA9IHRoaXMuc2ltLmNvZ2VuZXJhdGlvbiA/ICdDb2dlbjogT04nIDogJ0NvZ2VuOiBPRkYnO1xuXG4gICAgdGhpcy5zZWFsQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2lzLWFsZXJ0JywgdGhpcy5zaW0ubGVhay5hY3RpdmUpO1xuICAgIHRoaXMuc2VhbEJ0bi50ZXh0Q29udGVudCA9IHRoaXMuc2ltLmxlYWsuYWN0aXZlID8gJ1RpZ2h0ZW4gU2VhbCEnIDogJ1NlYWwgVGlnaHQnO1xuXG4gICAgLy8gTW9kZSAmIGdvYWwgYmFubmVyIGNvcHlcbiAgICBpZiAodGhpcy5tb2RlID09PSAndHV0b3JpYWwnKSB7XG4gICAgICBjb25zdCBzdGVwRGF0YSA9IFRVVE9SSUFMX1NURVBTW01hdGgubWluKHRoaXMudHV0b3JpYWxTdGVwLCBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxKV07XG4gICAgICB0aGlzLm1vZGVCYWRnZS50ZXh0Q29udGVudCA9IGBUVVRPUklBTCAke3RoaXMudHV0b3JpYWxTdGVwICsgMX0vNGA7XG4gICAgICB0aGlzLmdvYWxCYW5uZXIudGV4dENvbnRlbnQgPSBzdGVwRGF0YS5nb2FsVGV4dDtcbiAgICB9IGVsc2UgaWYgKHRoaXMubW9kZSA9PT0gJ2NoYWxsZW5nZScgJiYgdGhpcy5taXNzaW9uSW5kZXggPCBDSEFMTEVOR0VfTUlTU0lPTlMubGVuZ3RoKSB7XG4gICAgICBjb25zdCBtID0gQ0hBTExFTkdFX01JU1NJT05TW3RoaXMubWlzc2lvbkluZGV4XTtcbiAgICAgIHRoaXMubW9kZUJhZGdlLnRleHRDb250ZW50ID0gYE1JU1NJT04gJHttLm51bWJlcn0vJHtDSEFMTEVOR0VfTUlTU0lPTlMubGVuZ3RofWA7XG4gICAgICB0aGlzLmdvYWxCYW5uZXIudGV4dENvbnRlbnQgPSBgJHttLnRpdGxlfTogJHttLm9iamVjdGl2ZVRleHR9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5tb2RlQmFkZ2UudGV4dENvbnRlbnQgPSAnU0FOREJPWCBMQUInO1xuICAgICAgdGhpcy5nb2FsQmFubmVyLnRleHRDb250ZW50ID0gJ0V4cGVyaW1lbnQgZnJlZWx5ISBEcmFnIHRoZSBwaXN0b24gb3IgdHVuZSBUX2hvdCwgVF9jb2xkICYgQ29nZW5lcmF0aW9uLic7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIC8vIEdlbnRsZSBsaXZpbmcgYmFja2dyb3VuZCBzaG93Y2FzZSBvbiB0aGUgdGl0bGUgc2NyZWVuXG4gICAgICB0aGlzLnNpbS5hZHZhbmNlQ3ljbGUoZHQgKiAwLjM0KTtcbiAgICAgIHRoaXMuc2ltLnVwZGF0ZShkdCwgZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmRpYWxvZ3VlT3BlbiB8fCB0aGlzLmdsb3NzYXJ5T3Blbikge1xuICAgICAgLy8gU3RpbGwgZ2VudGx5IGFuaW1hdGUgZ2FzIG1vbGVjdWxlcyBzbyB0aGUgbGFiIGZlZWxzIGFsaXZlIGJlaGluZCBtb2RhbHNcbiAgICAgIHRoaXMuc2ltLnVwZGF0ZShkdCAqIDAuMzUsIGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBncERyaXZlID0gdGhpcy5wb2xsR2FtZXBhZCgpO1xuICAgIGNvbnN0IGtleURyaXZlID0gdGhpcy5rZXlzRG93bi5oYXMoJ1NwYWNlJykgfHwgdGhpcy5rZXlzRG93bi5oYXMoJ0Fycm93UmlnaHQnKTtcbiAgICBjb25zdCBpc0RyaXZpbmcgPSB0aGlzLmlzSG9sZGluZ0RyaXZlIHx8IGtleURyaXZlIHx8IGdwRHJpdmU7XG5cbiAgICB0aGlzLnNpbS51cGRhdGUoZHQsIGlzRHJpdmluZyk7XG5cbiAgICBpZiAodGhpcy50b2FzdFRpbWVyID4gMCkge1xuICAgICAgdGhpcy50b2FzdFRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMudG9hc3RUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QuYWRkKCdpcy1oaWRkZW4nKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcCh0czogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLjAwMSwgKHRzIC0gdGhpcy5sYXN0VGltZXN0YW1wKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RUaW1lc3RhbXAgPSB0cztcblxuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuc2ltLCB0aGlzLmlzRHJhZ2dpbmdQaXN0b24sIHRoaXMuaXNDb2Fyc2VQb2ludGVyKTtcblxuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKG5leHRUcykgPT4gdGhpcy5sb29wKG5leHRUcykpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3Rlckdsb2JhbEhhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBzY3JlZW46IHNlbGYuc2NyZWVuLFxuICAgICAgICAgIG1vZGU6IHNlbGYubW9kZSxcbiAgICAgICAgICBzY29yZTogc2VsZi5zaW0uc2NvcmUsXG4gICAgICAgICAgbGl2ZXM6IDMsXG4gICAgICAgICAgcGhhc2U6IHNlbGYuc2ltLnBoYXNlLFxuICAgICAgICAgIHBoYXNlUHJvZ3Jlc3M6IE51bWJlcihzZWxmLnNpbS5waGFzZVByb2dyZXNzLnRvRml4ZWQoMykpLFxuICAgICAgICAgIHRIb3Q6IHNlbGYuc2ltLnRIb3QsXG4gICAgICAgICAgdENvbGQ6IHNlbGYuc2ltLnRDb2xkLFxuICAgICAgICAgIHByZXNzdXJlOiBNYXRoLnJvdW5kKHNlbGYuc2ltLnByZXNzdXJlKSxcbiAgICAgICAgICB2b2x1bWU6IE51bWJlcihzZWxmLnNpbS52b2x1bWUudG9GaXhlZCgyKSksXG4gICAgICAgICAgdGVtcGVyYXR1cmU6IE1hdGgucm91bmQoc2VsZi5zaW0udGVtcGVyYXR1cmUpLFxuICAgICAgICAgIGNhcm5vdExpbWl0OiBOdW1iZXIoc2VsZi5zaW0uZ2V0Q2Fybm90TGltaXQoKS50b0ZpeGVkKDMpKSxcbiAgICAgICAgICBlbmdpbmVFZmZpY2llbmN5OiBOdW1iZXIoXG4gICAgICAgICAgICAoc2VsZi5zaW0ubGFzdEN5Y2xlPy5lbmdpbmVFZmZpY2llbmN5ID8/IHNlbGYuc2ltLmdldENhcm5vdExpbWl0KCkpLnRvRml4ZWQoMylcbiAgICAgICAgICApLFxuICAgICAgICAgIHBsYW50RWZmaWNpZW5jeTogTnVtYmVyKFxuICAgICAgICAgICAgKHNlbGYuc2ltLmxhc3RDeWNsZT8ucGxhbnRFZmZpY2llbmN5ID8/IHNlbGYuc2ltLmdldENhcm5vdExpbWl0KCkpLnRvRml4ZWQoMylcbiAgICAgICAgICApLFxuICAgICAgICAgIGNvZ2VuZXJhdGlvbjogc2VsZi5zaW0uY29nZW5lcmF0aW9uLFxuICAgICAgICAgIGxlYWtBY3RpdmU6IHNlbGYuc2ltLmxlYWsuYWN0aXZlLFxuICAgICAgICAgIGN5Y2xlc0NvbXBsZXRlZDogc2VsZi5zaW0uY3ljbGVzQ29tcGxldGVkLFxuICAgICAgICAgIHR1dG9yaWFsU3RlcDogc2VsZi50dXRvcmlhbFN0ZXAsXG4gICAgICAgICAgbWlzc2lvbkluZGV4OiBzZWxmLm1pc3Npb25JbmRleCxcbiAgICAgICAgICBkaWFsb2d1ZU9wZW46IHNlbGYuZGlhbG9ndWVPcGVuLFxuICAgICAgICAgIHBsYXllcjoge1xuICAgICAgICAgICAgeDogTWF0aC5yb3VuZChzZWxmLnJlbmRlcmVyLmxheW91dC5wdkRvdC54KSxcbiAgICAgICAgICAgIHk6IE1hdGgucm91bmQoc2VsZi5yZW5kZXJlci5sYXlvdXQucHZEb3QueSksXG4gICAgICAgICAgfSxcbiAgICAgICAgfTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjAxNikpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5yZW5kZXJlci5yZW5kZXIoc2VsZi5zaW0sIHNlbGYuaXNEcmFnZ2luZ1Bpc3Rvbiwgc2VsZi5pc0NvYXJzZVBvaW50ZXIpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0TGFiKG1vZGU/OiBHYW1lTW9kZSkge1xuICAgICAgICBzZWxmLnN0YXJ0TGFiKG1vZGUgPz8gJ3R1dG9yaWFsJyk7XG4gICAgICB9LFxuICAgICAgZGlzbWlzc0RpYWxvZ3VlKCkge1xuICAgICAgICBzZWxmLmRpc21pc3NEaWFsb2d1ZSgpO1xuICAgICAgfSxcbiAgICAgIGFkdmFuY2VQaGFzZShhbW91bnQgPSAxLjApIHtcbiAgICAgICAgc2VsZi5zaW0uYWR2YW5jZUN5Y2xlKGFtb3VudCk7XG4gICAgICAgIHNlbGYuc3luY0h1ZCgpO1xuICAgICAgICBzZWxmLnJlbmRlcmVyLnJlbmRlcihzZWxmLnNpbSwgZmFsc2UsIHNlbGYuaXNDb2Fyc2VQb2ludGVyKTtcbiAgICAgIH0sXG4gICAgICB0aWdodGVuU2VhbCgpIHtcbiAgICAgICAgc2VsZi50aWdodGVuU2VhbCgpO1xuICAgICAgfSxcbiAgICAgIHNldFRlbXBlcmF0dXJlcyh0SG90OiBudW1iZXIsIHRDb2xkOiBudW1iZXIpIHtcbiAgICAgICAgc2VsZi5zaW0uc2V0VGVtcGVyYXR1cmVzKHRIb3QsIHRDb2xkKTtcbiAgICAgICAgc2VsZi50SG90U2xpZGVyLnZhbHVlID0gU3RyaW5nKHNlbGYuc2ltLnRIb3QpO1xuICAgICAgICBzZWxmLnRDb2xkU2xpZGVyLnZhbHVlID0gU3RyaW5nKHNlbGYuc2ltLnRDb2xkKTtcbiAgICAgICAgc2VsZi5zeW5jSHVkKCk7XG4gICAgICB9LFxuICAgICAgc2V0Q29nZW5lcmF0aW9uKGVuYWJsZWQ6IGJvb2xlYW4pIHtcbiAgICAgICAgc2VsZi5zaW0uY29nZW5lcmF0aW9uID0gZW5hYmxlZDtcbiAgICAgICAgc2VsZi5zeW5jSHVkKCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cblxud2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gIG5ldyBDYXJub3RFbmdpbmVMYWJBcHAoKTtcbn0pO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxpQkFBb0IsS0FBYSxjQUFvQjtBQUM1RCxRQUFJO0FBQ0YsWUFBTSxNQUFNLFdBQVcsY0FBYyxRQUFRLEdBQUc7QUFDaEQsVUFBSSxRQUFRLFFBQVEsUUFBUSxPQUFXLFFBQU87QUFDOUMsYUFBTyxLQUFLLE1BQU0sR0FBRztBQUFBLElBQ3ZCLFFBQVE7QUFDTixhQUFPO0FBQUEsSUFDVDtBQUFBLEVBQ0Y7QUFFQSxXQUFTLGtCQUFrQixLQUFhLE9BQXNCO0FBQzVELFFBQUk7QUFDRixVQUFJLFVBQVUsUUFBVztBQUN2QixtQkFBVyxjQUFjLFdBQVcsR0FBRztBQUN2QztBQUFBLE1BQ0Y7QUFDQSxZQUFNLGFBQWEsS0FBSyxVQUFVLEtBQUs7QUFDdkMsVUFBSSxlQUFlLFFBQVc7QUFDNUIsbUJBQVcsY0FBYyxRQUFRLEtBQUssVUFBVTtBQUFBLE1BQ2xEO0FBQUEsSUFDRixRQUFRO0FBQUEsSUFFUjtBQUFBLEVBQ0Y7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLGNBQTZCO0FBQzNFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGNBQU0sUUFBUSxNQUFNO0FBQUEsVUFBZ0I7QUFBQSxVQUFTLE1BQzNDLFFBQVEsSUFBTyxLQUFLLFlBQVk7QUFBQSxRQUNsQztBQUNBLGVBQU8sVUFBVSxRQUFRLFVBQVUsU0FBWSxlQUFlO0FBQUEsTUFDaEUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0EsV0FBTyxpQkFBaUIsS0FBSyxZQUFZO0FBQUEsRUFDM0M7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLE9BQXNCO0FBQ3BFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGVBQU8sTUFBTSxnQkFBZ0IsU0FBUyxNQUFNLFFBQVEsSUFBSSxLQUFLLEtBQUssQ0FBQztBQUFBLE1BQ3JFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLHNCQUFrQixLQUFLLEtBQUs7QUFDNUIsV0FBTztBQUFBLEVBQ1Q7OztBQ3hGQSxXQUFTLFFBQVEsR0FBbUI7QUFDbEMsV0FBTyxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQyxJQUFJO0FBQUEsRUFDNUQ7QUFFQSxpQkFBZSxjQUFjLEtBQXNDO0FBQ2pFLFVBQU0sTUFBTSxNQUFNLFVBQTBCLEtBQUssSUFBSTtBQUNyRCxXQUFPLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFBQSxFQUMxQztBQUVBLFdBQVMsZUFBZSxLQUFhLE9BQXNCO0FBQ3pELFNBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUdPLFdBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFVBQU0saUJBQWlCLFFBQVE7QUFDL0IsVUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxVQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELFFBQUksTUFBMkI7QUFDL0IsUUFBSSxhQUE4QjtBQUNsQyxRQUFJLFVBQTJCO0FBQy9CLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxXQUFXO0FBQ2YsUUFBSSxvQkFBb0I7QUFFeEIsVUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFVBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxVQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsVUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxVQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxVQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsUUFBSSxhQUlPO0FBQ1gsUUFBSSxhQUF5RDtBQUM3RCxRQUFJLGdCQUErQjtBQUNuQyxRQUFJLGdCQUFnQjtBQUVwQixRQUFJLGdCQUFnQjtBQUNsQixXQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFlBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxrQkFBUTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFlBQWtCO0FBQ3pCLFVBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLElBQ3BDO0FBRUEsYUFBUyxnQkFBcUM7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFDckIsVUFBSSxJQUFLLFFBQU87QUFDaEIsWUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLGNBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxZQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsZUFBTyxJQUFJLFNBQVM7QUFBQSxNQUN0QjtBQUNGLFVBQUk7QUFDRixjQUFNLEtBQUs7QUFDWCxxQkFBYSxJQUFJLFdBQVc7QUFDNUIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGtCQUFVLElBQUksV0FBVztBQUN6QixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLG1CQUFXLFFBQVEsSUFBSSxXQUFXO0FBQ2xDLGtCQUFVO0FBQ1YsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGNBQU07QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxXQUFXLEtBQWdEO0FBQ3hFLFVBQUk7QUFFRixjQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sR0FBRyxDQUFDO0FBQ25DLFlBQUksQ0FBQyxJQUFJLEdBQUksUUFBTztBQUNwQixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0IsUUFBUTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLGNBQWMsVUFBK0M7QUFDMUUsVUFBSSxTQUFVLFFBQU87QUFDckIsWUFBTSxTQUFTLFFBQVEsSUFBSSxRQUFRO0FBQ25DLFVBQUksT0FBUSxRQUFPO0FBQ25CLFlBQU0sV0FBVyxlQUFlLElBQUksUUFBUTtBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUVyQixZQUFNLFFBQVEsWUFBWTtBQUN4QixZQUFJO0FBQ0YsZ0JBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxjQUFJLGFBQWE7QUFDZixrQkFBTTtBQUNOLGdCQUFJLFNBQVUsUUFBTztBQUNyQixrQkFBTSxZQUFZLFFBQVEsSUFBSSxRQUFRO0FBQ3RDLGdCQUFJLFVBQVcsUUFBTztBQUFBLFVBQ3hCO0FBQ0EsZ0JBQU0sV0FBVyxjQUFjO0FBQy9CLGNBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsY0FBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLGNBQUksQ0FBQyxPQUFPO0FBQ1YsZ0JBQUksZUFBZSxJQUFJLFFBQVEsRUFBRyxRQUFPO0FBQ3pDLGtCQUFNLFVBQVUsTUFBTSxXQUFXLFFBQVE7QUFDekMsZ0JBQUksQ0FBQyxXQUFXLFNBQVUsUUFBTztBQUNqQyxvQkFBUTtBQUFBLFVBQ1Y7QUFFQSxnQkFBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxjQUFJLFNBQVUsUUFBTztBQUNyQixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsa0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsaUJBQU87QUFBQSxRQUNULFFBQVE7QUFDTixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsaUJBQU87QUFBQSxRQUNULFVBQUU7QUFDQSx5QkFBZSxPQUFPLFFBQVE7QUFBQSxRQUNoQztBQUFBLE1BQ0YsR0FBRztBQUNILHFCQUFlLElBQUksVUFBVSxJQUFJO0FBQ2pDLGFBQU87QUFBQSxJQUNUO0FBRUEsYUFBUyxRQUFRLFNBQVMsR0FBUztBQUNqQztBQUNBLG1CQUFhO0FBQ2Isc0JBQWdCO0FBQ2hCLFVBQUksQ0FBQyxXQUFZO0FBQ2pCLFlBQU0sU0FBUztBQUNmLG1CQUFhO0FBQ2IsVUFBSTtBQUNGLFlBQUksU0FBUyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUsseUJBQXlCO0FBQ2pFLGdCQUFNLElBQUksSUFBSTtBQUNkLGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsQ0FBQztBQUMxQyxpQkFBTyxLQUFLLEtBQUssaUJBQWlCLE9BQU8sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUMzRCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsaUJBQU8sT0FBTyxLQUFLLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDdEMsT0FBTztBQUNMLGlCQUFPLE9BQU8sS0FBSztBQUFBLFFBQ3JCO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxhQUFTLFlBQVksS0FBYSxNQUFzQixLQUFtQjtBQUN6RSxzQkFBZ0I7QUFDaEIsV0FBSyxjQUFjLEdBQUcsRUFBRSxLQUFLLENBQUMsV0FBVztBQUN2QyxZQUFJLFFBQVEsaUJBQWlCLGtCQUFrQixLQUFLO0FBQ2xELDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxZQUFZLFFBQVEsaUJBQWlCLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxTQUFTO0FBQ3BFO0FBQUEsUUFDRjtBQUNBLFlBQUksSUFBSSxVQUFVLGFBQWE7QUFDN0IsdUJBQWEsRUFBQyxLQUFLLEtBQUk7QUFDdkI7QUFBQSxRQUNGO0FBQ0EsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBTSxZQUFZLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sT0FBTyxLQUFLLFFBQVE7QUFDM0IsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQzNDLFlBQUksU0FBUyxLQUFLLEtBQUssS0FBSyx5QkFBeUI7QUFDbkQsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsZUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDaEUsT0FBTztBQUNMLGVBQUssS0FBSyxRQUFRO0FBQUEsUUFDcEI7QUFDQSxlQUFPLFVBQVUsTUFBTTtBQUNyQixjQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHlCQUFhO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLE1BQU07QUFDYixxQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFVBQUksU0FBVTtBQUNkLFVBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsY0FBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixZQUFNLE1BQU0sRUFBRTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLHFCQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxNQUNGO0FBQ0Esa0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxJQUNqQztBQUVBLG1CQUFlLFNBQXdCO0FBQ3JDLFVBQUksU0FBVTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxTQUFVO0FBQ2YsVUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxZQUFJO0FBQ0YsZ0JBQU0sU0FBUyxPQUFPO0FBQUEsUUFDeEIsUUFBUTtBQUNOO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsVUFBVSxXQUFXO0FBQ2hDLGNBQU0sTUFBTTtBQUNaLFlBQUksY0FBYyxDQUFDLFVBQVU7QUFDM0IsZ0JBQU0sRUFBQyxLQUFLLEtBQUksSUFBSTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZLEtBQUssTUFBTSxhQUFhO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsUUFBSSxLQUFLLGtCQUFrQjtBQUN6QixZQUFNLFlBQVksTUFBTTtBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsVUFBSSxpQkFBaUIsZUFBZSxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUNyRSxVQUFJLGlCQUFpQixXQUFXLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxXQUFPO0FBQUEsTUFDTCxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQTtBQUFBLE1BQ0EsTUFBTSxLQUFLLFFBQVE7QUFDakIsWUFBSSxTQUFVLFFBQU8sRUFBQyxRQUFRLENBQUMsR0FBRyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUM7QUFDN0QsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFFBQVE7QUFBQSxVQUNaLE9BQU8sUUFBUSxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsS0FBSyxHQUFHLE1BQU07QUFDekMsMkJBQWUsSUFBSSxHQUFHO0FBQ3RCLGtCQUFNLFFBQVEsWUFBWTtBQUN4QixvQkFBTSxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2xDLGtCQUFJLENBQUMsU0FBUyxVQUFVO0FBQ3RCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRjtBQUNBLGtCQUFJLEtBQUs7QUFDUCxvQkFBSTtBQUNGLHdCQUFNLE1BQU0sTUFBTSxJQUFJLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3BELHNCQUFJLFVBQVU7QUFDWiwyQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGtCQUNGO0FBQ0EsMEJBQVEsSUFBSSxLQUFLLEdBQUc7QUFDcEIseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRixRQUFRO0FBQ04seUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFDQSx1QkFBUyxJQUFJLEtBQUssS0FBSztBQUN2QixxQkFBTyxLQUFLLEdBQUc7QUFBQSxZQUNqQixHQUFHO0FBQ0gsa0JBQU0sVUFBVSxLQUFLLFFBQVEsTUFBTTtBQUNqQyxrQkFBSSxhQUFhLElBQUksR0FBRyxNQUFNLFNBQVM7QUFDckMsNkJBQWEsT0FBTyxHQUFHO0FBQUEsY0FDekI7QUFBQSxZQUNGLENBQUM7QUFDRCx5QkFBYSxJQUFJLEtBQUssT0FBTztBQUM3QixtQkFBTztBQUFBLFVBQ1QsQ0FBQztBQUFBLFFBQ0g7QUFDQSxlQUFPLEVBQUMsUUFBUSxPQUFNO0FBQUEsTUFDeEI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsUUFBUSxVQUFVLE9BQU8sQ0FBQyxHQUFHO0FBQzNCLFlBQUksWUFBWSxNQUFPO0FBQ3ZCLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxlQUFlLENBQUMsUUFBUztBQUM3RCxjQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFlBQUksU0FBUyxLQUFLLFNBQVMsVUFBYSxJQUFJLE9BQU8sT0FBUTtBQUMzRCxrQkFBVSxJQUFJLFVBQVUsQ0FBQztBQUV6QixhQUFLLGNBQWMsUUFBUSxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQzVDLGNBQUksWUFBWSxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxRQUFTO0FBQ3RELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsaUJBQU8sU0FBUztBQUNoQixnQkFBTSxXQUFXLEtBQUssUUFBUTtBQUM5QixnQkFBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixjQUFJLE9BQU8sY0FBYztBQUN2QixtQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsVUFDUjtBQUNBLGVBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFPLE1BQU07QUFBQSxRQUNmLENBQUM7QUFBQSxNQUNIO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFDYiw0QkFBb0I7QUFDcEIsZ0JBQVEsUUFBUSxJQUFJO0FBQ3BCLGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLE1BQzFEO0FBQUEsTUFDQSxhQUFhO0FBQ1gsNEJBQW9CO0FBQ3BCLGdCQUFRLENBQUM7QUFDVCxrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFDeEQsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUFBLE1BQ2YsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsbUJBQVc7QUFDWCxnQkFBUTtBQUNSLGNBQU0sTUFBTTtBQUNaLGNBQU0sVUFBVTtBQUNoQixjQUFNO0FBQ04scUJBQWE7QUFDYixrQkFBVTtBQUNWLGtCQUFVO0FBQ1YsYUFBSyxTQUFTLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxRQUFDLENBQUM7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUMxYk8sTUFBTSxXQUFOLE1BQWU7QUFBQSxJQUNaO0FBQUEsSUFDQSxhQUFhO0FBQUEsSUFDYixTQUFTO0FBQUEsSUFFakIsY0FBYztBQUNaLFdBQUssUUFBUSxZQUFZO0FBQUEsUUFDdkIsV0FBVztBQUFBLFFBQ1gsV0FBVztBQUFBLFFBQ1gsZ0JBQWdCO0FBQUEsTUFDbEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVBLE1BQU0sT0FBc0I7QUFDMUIsVUFBSSxLQUFLLE9BQVE7QUFDakIsV0FBSyxTQUFTO0FBQ2QsWUFBTSxLQUFLLE1BQU0sS0FBSztBQUFBLFFBQ3BCLEtBQUs7QUFBQSxNQUNQLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxvQkFBMEI7QUFDeEIsV0FBSyxNQUFNLE9BQU87QUFDbEIsVUFBSSxDQUFDLEtBQUssY0FBYyxLQUFLLFFBQVE7QUFDbkMsYUFBSyxhQUFhO0FBQ2xCLGFBQUssTUFBTSxRQUFRLE9BQU8sRUFBRSxNQUFNLE1BQU0sUUFBUSxNQUFNLFFBQVEsSUFBSSxDQUFDO0FBQUEsTUFDckUsV0FBVyxDQUFDLEtBQUssWUFBWTtBQUUzQixhQUFLLEtBQUssRUFBRSxLQUFLLE1BQU07QUFDckIsY0FBSSxDQUFDLEtBQUssWUFBWTtBQUNwQixpQkFBSyxhQUFhO0FBQ2xCLGlCQUFLLE1BQU0sUUFBUSxPQUFPLEVBQUUsTUFBTSxNQUFNLFFBQVEsTUFBTSxRQUFRLElBQUksQ0FBQztBQUFBLFVBQ3JFO0FBQUEsUUFDRixDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFBQSxJQUVBLGFBQXNCO0FBQ3BCLFlBQU0sUUFBUSxLQUFLLE1BQU0sV0FBVztBQUNwQyxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRUEsVUFBbUI7QUFDakIsYUFBTyxLQUFLLE1BQU0sUUFBUTtBQUFBLElBQzVCO0FBQUEsSUFFUSxTQUFzRDtBQUM1RCxVQUFJLEtBQUssTUFBTSxRQUFRLEVBQUcsUUFBTztBQUNqQyxZQUFNLE1BQU0sS0FBSyxNQUFNO0FBQ3ZCLFlBQU0sTUFBTSxLQUFLLE1BQU07QUFDdkIsVUFBSSxDQUFDLE9BQU8sQ0FBQyxPQUFPLElBQUksVUFBVSxVQUFXLFFBQU87QUFDcEQsYUFBTyxFQUFFLEtBQUssSUFBSTtBQUFBLElBQ3BCO0FBQUEsSUFFQSxlQUFlLFlBQTBCO0FBQ3ZDLFlBQU0sU0FBUyxLQUFLLE9BQU87QUFDM0IsVUFBSSxDQUFDLE9BQVE7QUFDYixZQUFNLEVBQUUsS0FBSyxJQUFJLElBQUk7QUFDckIsWUFBTSxNQUFNLElBQUk7QUFFaEIsWUFBTSxRQUFRLENBQUMsS0FBTyxLQUFPLFFBQVEsTUFBTTtBQUMzQyxZQUFNLE9BQU8sTUFBTSxhQUFhLE1BQU0sTUFBTTtBQUU1QyxZQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsWUFBTSxPQUFPLElBQUksV0FBVztBQUM1QixVQUFJLE9BQU87QUFDWCxVQUFJLFVBQVUsZUFBZSxNQUFNLEdBQUc7QUFDdEMsVUFBSSxVQUFVLDZCQUE2QixPQUFPLE9BQU8sTUFBTSxJQUFJO0FBRW5FLFdBQUssS0FBSyxlQUFlLE1BQU8sR0FBRztBQUNuQyxXQUFLLEtBQUssd0JBQXdCLE1BQU0sTUFBTSxLQUFLO0FBQ25ELFdBQUssS0FBSyw2QkFBNkIsTUFBTyxNQUFNLElBQUk7QUFFeEQsVUFBSSxRQUFRLElBQUk7QUFDaEIsV0FBSyxRQUFRLEdBQUc7QUFDaEIsVUFBSSxNQUFNLEdBQUc7QUFDYixVQUFJLEtBQUssTUFBTSxJQUFJO0FBQUEsSUFDckI7QUFBQSxJQUVBLGlCQUFpQixXQUEwQjtBQUN6QyxZQUFNLFNBQVMsS0FBSyxPQUFPO0FBQzNCLFVBQUksQ0FBQyxPQUFRO0FBQ2IsWUFBTSxFQUFFLEtBQUssSUFBSSxJQUFJO0FBQ3JCLFlBQU0sTUFBTSxJQUFJO0FBRWhCLFlBQU0sYUFBYSxLQUFLLE1BQU0sSUFBSSxhQUFhLElBQUk7QUFDbkQsWUFBTSxTQUFTLElBQUksYUFBYSxHQUFHLFlBQVksSUFBSSxVQUFVO0FBQzdELFlBQU0sT0FBTyxPQUFPLGVBQWUsQ0FBQztBQUNwQyxlQUFTLElBQUksR0FBRyxJQUFJLFlBQVksS0FBSztBQUNuQyxhQUFLLENBQUMsS0FBSyxLQUFLLE9BQU8sSUFBSSxJQUFJLE1BQU0sSUFBSSxJQUFJO0FBQUEsTUFDL0M7QUFFQSxZQUFNLFFBQVEsSUFBSSxtQkFBbUI7QUFDckMsWUFBTSxTQUFTO0FBRWYsWUFBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGFBQU8sT0FBTztBQUNkLGFBQU8sRUFBRSxRQUFRO0FBQ2pCLGFBQU8sVUFBVSxlQUFlLFlBQVksTUFBTSxLQUFLLEdBQUc7QUFDMUQsYUFBTyxVQUFVLDZCQUE2QixZQUFZLE1BQU0sS0FBSyxNQUFNLElBQUk7QUFFL0UsWUFBTSxPQUFPLElBQUksV0FBVztBQUM1QixXQUFLLEtBQUssZUFBZSxNQUFPLEdBQUc7QUFDbkMsV0FBSyxLQUFLLHdCQUF3QixNQUFNLE1BQU0sSUFBSTtBQUNsRCxXQUFLLEtBQUssNkJBQTZCLE1BQU8sTUFBTSxJQUFJO0FBRXhELFlBQU0sUUFBUSxNQUFNO0FBQ3BCLGFBQU8sUUFBUSxJQUFJO0FBQ25CLFdBQUssUUFBUSxHQUFHO0FBQ2hCLFlBQU0sTUFBTSxHQUFHO0FBQUEsSUFDakI7QUFBQSxJQUVBLG9CQUEwQjtBQUN4QixZQUFNLFNBQVMsS0FBSyxPQUFPO0FBQzNCLFVBQUksQ0FBQyxPQUFRO0FBQ2IsWUFBTSxFQUFFLEtBQUssSUFBSSxJQUFJO0FBQ3JCLFlBQU0sTUFBTSxJQUFJO0FBRWhCLFlBQU0sUUFBUSxDQUFDLFFBQVEsUUFBUSxRQUFRLE1BQU07QUFDN0MsWUFBTSxRQUFRLENBQUMsTUFBTSxNQUFNO0FBQ3pCLGNBQU0sUUFBUSxNQUFNLElBQUk7QUFDeEIsY0FBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsWUFBSSxPQUFPO0FBQ1gsWUFBSSxVQUFVLGVBQWUsTUFBTSxLQUFLO0FBRXhDLGFBQUssS0FBSyxlQUFlLE1BQU8sS0FBSztBQUNyQyxhQUFLLEtBQUssd0JBQXdCLE1BQU0sUUFBUSxJQUFJO0FBQ3BELGFBQUssS0FBSyw2QkFBNkIsTUFBTyxRQUFRLElBQUk7QUFFMUQsWUFBSSxRQUFRLElBQUk7QUFDaEIsYUFBSyxRQUFRLEdBQUc7QUFDaEIsWUFBSSxNQUFNLEtBQUs7QUFDZixZQUFJLEtBQUssUUFBUSxHQUFHO0FBQUEsTUFDdEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVBLGtCQUF3QjtBQUN0QixZQUFNLFNBQVMsS0FBSyxPQUFPO0FBQzNCLFVBQUksQ0FBQyxPQUFRO0FBQ2IsWUFBTSxFQUFFLEtBQUssSUFBSSxJQUFJO0FBQ3JCLFlBQU0sTUFBTSxJQUFJO0FBR2hCLE9BQUMsR0FBRyxJQUFJLEVBQUUsUUFBUSxDQUFDLFdBQVc7QUFDNUIsY0FBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsWUFBSSxPQUFPO0FBQ1gsWUFBSSxVQUFVLGVBQWUsS0FBSyxNQUFNLE1BQU07QUFDOUMsWUFBSSxVQUFVLGVBQWUsS0FBSyxNQUFNLFNBQVMsSUFBSTtBQUVyRCxjQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZUFBTyxPQUFPO0FBQ2QsZUFBTyxVQUFVLFFBQVE7QUFFekIsYUFBSyxLQUFLLGVBQWUsTUFBTyxNQUFNLE1BQU07QUFDNUMsYUFBSyxLQUFLLHdCQUF3QixNQUFNLE1BQU0sU0FBUyxLQUFLO0FBQzVELGFBQUssS0FBSyw2QkFBNkIsTUFBTyxNQUFNLFNBQVMsSUFBSTtBQUVqRSxZQUFJLFFBQVEsTUFBTTtBQUNsQixlQUFPLFFBQVEsSUFBSTtBQUNuQixhQUFLLFFBQVEsR0FBRztBQUNoQixZQUFJLE1BQU0sTUFBTSxNQUFNO0FBQ3RCLFlBQUksS0FBSyxNQUFNLFNBQVMsSUFBSTtBQUFBLE1BQzlCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxrQkFBd0I7QUFDdEIsWUFBTSxTQUFTLEtBQUssT0FBTztBQUMzQixVQUFJLENBQUMsT0FBUTtBQUNiLFlBQU0sRUFBRSxLQUFLLElBQUksSUFBSTtBQUNyQixZQUFNLE1BQU0sSUFBSTtBQUdoQixZQUFNLFFBQVEsQ0FBQyxLQUFLLEtBQUssR0FBRztBQUM1QixZQUFNLFFBQVEsQ0FBQyxHQUFHLFFBQVE7QUFDeEIsY0FBTSxJQUFJLE1BQU0sTUFBTTtBQUN0QixjQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixZQUFJLE9BQU87QUFDWCxZQUFJLFVBQVUsZUFBZSxHQUFHLENBQUM7QUFDakMsYUFBSyxLQUFLLGVBQWUsTUFBTyxDQUFDO0FBQ2pDLGFBQUssS0FBSyx3QkFBd0IsTUFBTSxJQUFJLElBQUk7QUFDaEQsYUFBSyxLQUFLLDZCQUE2QixNQUFPLElBQUksSUFBSTtBQUN0RCxZQUFJLFFBQVEsSUFBSTtBQUNoQixhQUFLLFFBQVEsR0FBRztBQUNoQixZQUFJLE1BQU0sQ0FBQztBQUNYLFlBQUksS0FBSyxJQUFJLEdBQUc7QUFBQSxNQUNsQixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRUEsWUFBa0I7QUFDaEIsWUFBTSxTQUFTLEtBQUssT0FBTztBQUMzQixVQUFJLENBQUMsT0FBUTtBQUNiLFlBQU0sRUFBRSxLQUFLLElBQUksSUFBSTtBQUNyQixZQUFNLE1BQU0sSUFBSTtBQUVoQixZQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsWUFBTSxPQUFPLElBQUksV0FBVztBQUM1QixVQUFJLE9BQU87QUFDWCxVQUFJLFVBQVUsZUFBZSxLQUFLLEdBQUc7QUFDckMsVUFBSSxVQUFVLDZCQUE2QixLQUFLLE1BQU0sSUFBSTtBQUMxRCxXQUFLLEtBQUssZUFBZSxNQUFNLEdBQUc7QUFDbEMsV0FBSyxLQUFLLDZCQUE2QixNQUFPLE1BQU0sS0FBSztBQUV6RCxVQUFJLFFBQVEsSUFBSTtBQUNoQixXQUFLLFFBQVEsR0FBRztBQUNoQixVQUFJLE1BQU0sR0FBRztBQUNiLFVBQUksS0FBSyxNQUFNLElBQUk7QUFBQSxJQUNyQjtBQUFBLEVBQ0Y7OztBQ2xOTyxNQUFNLGFBQWE7QUFBQSxJQUN4QjtBQUFBLE1BQ0UsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsY0FBYztBQUFBLElBQ2hCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsY0FBYztBQUFBLElBQ2hCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsY0FBYztBQUFBLElBQ2hCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsY0FBYztBQUFBLElBQ2hCO0FBQUEsRUFDRjtBQUVPLE1BQU0saUJBS1A7QUFBQSxJQUNKO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsUUFDVCxJQUFJO0FBQUEsUUFDSixTQUFTO0FBQUEsUUFDVCxPQUFPO0FBQUEsUUFDUCxNQUFNO0FBQUEsUUFDTixNQUFNO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixZQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0EsS0FBSztBQUFBLFFBQ0wsYUFBYTtBQUFBLE1BQ2Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsVUFBVTtBQUFBLE1BQ1YsV0FBVztBQUFBLFFBQ1QsSUFBSTtBQUFBLFFBQ0osU0FBUztBQUFBLFFBQ1QsT0FBTztBQUFBLFFBQ1AsTUFBTTtBQUFBLFFBQ04sTUFBTTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sWUFDRTtBQUFBLFFBQ0o7QUFBQSxRQUNBLEtBQUs7QUFBQSxRQUNMLGFBQWE7QUFBQSxNQUNmO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxRQUNULElBQUk7QUFBQSxRQUNKLFNBQVM7QUFBQSxRQUNULE9BQU87QUFBQSxRQUNQLE1BQU07QUFBQSxRQUNOLE1BQU07QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLFlBQ0U7QUFBQSxRQUNKO0FBQUEsUUFDQSxLQUFLO0FBQUEsUUFDTCxhQUFhO0FBQUEsTUFDZjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsUUFDVCxJQUFJO0FBQUEsUUFDSixTQUFTO0FBQUEsUUFDVCxPQUFPO0FBQUEsUUFDUCxNQUFNO0FBQUEsUUFDTixNQUFNO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixZQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0EsS0FBSztBQUFBLFFBQ0wsYUFBYTtBQUFBLE1BQ2Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVPLE1BQU0seUJBQXVDO0FBQUEsSUFDbEQsSUFBSTtBQUFBLElBQ0osU0FBUztBQUFBLElBQ1QsT0FBTztBQUFBLElBQ1AsTUFBTTtBQUFBLElBQ04sS0FBSztBQUFBLElBQ0wsYUFBYTtBQUFBLEVBQ2Y7QUFFTyxNQUFNLHFCQUF5QztBQUFBLElBQ3BEO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxTQUFTO0FBQUEsTUFDVCxlQUFlO0FBQUEsTUFDZixPQUFPLENBQUMsTUFDTixFQUFFLGNBQWMsUUFDaEIsRUFBRSxRQUFRLE9BQ1YsRUFBRSxVQUFVLG9CQUFvQjtBQUFBLE1BQ2xDLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsU0FBUztBQUFBLE1BQ1QsZUFBZTtBQUFBLE1BQ2YsT0FBTyxDQUFDLE1BQ04sRUFBRSxjQUFjLFFBQ2hCLEVBQUUsZ0JBQ0YsQ0FBQyxFQUFFLFVBQVUsb0JBQ2IsRUFBRSxVQUFVLG1CQUFtQjtBQUFBLE1BQ2pDLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsU0FBUztBQUFBLE1BQ1QsZUFBZTtBQUFBLE1BQ2YsT0FBTyxDQUFDLE1BQ04sRUFBRSxjQUFjLFFBQ2hCLEVBQUUsVUFBVSxXQUFXO0FBQUEsTUFDekIsWUFBWTtBQUFBLElBQ2Q7QUFBQSxFQUNGO0FBRU8sTUFBTSxtQkFBb0M7QUFBQSxJQUMvQztBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sU0FBUztBQUFBLE1BQ1QsaUJBQ0U7QUFBQSxNQUNGLGtCQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFNBQVM7QUFBQSxNQUNULGlCQUNFO0FBQUEsTUFDRixrQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxpQkFDRTtBQUFBLE1BQ0Ysa0JBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sU0FBUztBQUFBLE1BQ1QsaUJBQ0U7QUFBQSxNQUNGLGtCQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFNBQVM7QUFBQSxNQUNULGlCQUNFO0FBQUEsTUFDRixrQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxpQkFDRTtBQUFBLE1BQ0Ysa0JBQ0U7QUFBQSxJQUNKO0FBQUEsRUFDRjs7O0FDNU1PLE1BQU0sUUFBUSxJQUFJO0FBQ2xCLE1BQU0sV0FBVztBQUNqQixNQUFNLGFBQWE7QUFDbkIsTUFBTSxrQkFBa0I7QUFDeEIsTUFBTSwwQkFBMEI7QUFlaEMsTUFBTSxrQkFBTixNQUFzQjtBQUFBLElBQzNCLE9BQU87QUFBQTtBQUFBLElBQ1AsUUFBUTtBQUFBO0FBQUE7QUFBQSxJQUdSLFFBQTBCO0FBQUEsSUFDMUIsZ0JBQWdCO0FBQUE7QUFBQSxJQUNoQixnQkFBZ0I7QUFBQSxJQUNoQixxQkFBcUI7QUFBQTtBQUFBLElBR3JCLFNBQVM7QUFBQSxJQUNULFdBQVc7QUFBQSxJQUNYLGdCQUFnQjtBQUFBLElBQ2hCLGNBQWM7QUFBQSxJQUNkLGdCQUFnQjtBQUFBO0FBQUE7QUFBQSxJQUdoQixhQUF3QixDQUFDO0FBQUEsSUFDekIsb0JBQStCLENBQUM7QUFBQSxJQUNoQyxtQkFBbUI7QUFBQSxJQUNuQixrQkFBa0I7QUFBQSxJQUNsQixtQkFBbUI7QUFBQSxJQUNuQixtQkFBbUI7QUFBQTtBQUFBLElBR25CLFlBQWlDO0FBQUEsSUFDakMsa0JBQWtCO0FBQUEsSUFDbEIsZUFBZTtBQUFBLElBQ2Ysb0JBQW9CO0FBQUEsSUFDcEIsUUFBUTtBQUFBO0FBQUEsSUFHUixlQUFlO0FBQUEsSUFDZixZQUFZO0FBQUEsSUFDWixlQUFlO0FBQUEsSUFDZixPQUF1QjtBQUFBLE1BQ3JCLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLGNBQWM7QUFBQSxNQUNkLGlCQUFpQjtBQUFBLElBQ25CO0FBQUE7QUFBQSxJQUdBLFlBQTJCLENBQUM7QUFBQSxJQUM1QixhQUEwQixDQUFDO0FBQUEsSUFDM0IsZ0JBQWdCO0FBQUEsSUFDaEIsaUJBQWlCO0FBQUEsSUFDakIsc0JBQXNCO0FBQUE7QUFBQSxJQUd0QjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQSxjQUFjO0FBQ1osV0FBSyxjQUFjLEVBQUU7QUFDckIsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxhQUFhO0FBQUEsUUFDaEIsRUFBRSxHQUFHLEtBQUssUUFBUSxHQUFHLEtBQUssVUFBVSxHQUFHLEtBQUssYUFBYSxPQUFPLEVBQUU7QUFBQSxNQUNwRTtBQUFBLElBQ0Y7QUFBQSxJQUVRLGNBQWMsT0FBcUI7QUFDekMsV0FBSyxZQUFZLENBQUM7QUFDbEIsZUFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBTSxRQUFTLElBQUksV0FBWSxLQUFLLEtBQUs7QUFDekMsY0FBTSxRQUFRLE9BQVEsSUFBSSxJQUFLO0FBQy9CLGFBQUssVUFBVSxLQUFLO0FBQUEsVUFDbEIsR0FBRyxNQUFRLElBQUksV0FBWTtBQUFBLFVBQzNCLEdBQUcsTUFBUSxJQUFJLFdBQVk7QUFBQSxVQUMzQixJQUFJLEtBQUssSUFBSSxLQUFLLElBQUk7QUFBQSxVQUN0QixJQUFJLEtBQUssSUFBSSxLQUFLLElBQUk7QUFBQSxVQUN0QixRQUFRLE1BQU8sSUFBSSxJQUFLO0FBQUEsUUFDMUIsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGO0FBQUEsSUFFQSxpQkFBeUI7QUFDdkIsYUFBTyxLQUFLLElBQUksR0FBRyxJQUFJLEtBQUssUUFBUSxLQUFLLElBQUk7QUFBQSxJQUMvQztBQUFBLElBRUEsYUFBNEI7QUFDMUIsWUFBTSxLQUFLO0FBQ1gsWUFBTSxLQUFLLEtBQUs7QUFDaEIsWUFBTSxZQUFZLEtBQUssT0FBTyxLQUFLO0FBR25DLFlBQU0sb0JBQW9CLEtBQUssSUFBSSxLQUFLLElBQUksV0FBVyxLQUFLLFFBQVEsRUFBRSxHQUFHLEdBQUc7QUFDNUUsWUFBTSxLQUFLLEtBQUs7QUFDaEIsWUFBTSxLQUFLLEtBQUs7QUFFaEIsWUFBTSxLQUFNLFdBQVcsS0FBSyxPQUFRO0FBQ3BDLFlBQU0sS0FBTSxXQUFXLEtBQUssT0FBUTtBQUNwQyxZQUFNLEtBQU0sV0FBVyxLQUFLLFFBQVM7QUFDckMsWUFBTSxLQUFNLFdBQVcsS0FBSyxRQUFTO0FBRXJDLFlBQU0sV0FBVyxLQUFLLEtBQU0sS0FBSyxPQUFRLENBQUMsSUFBSTtBQUM5QyxZQUFNLFdBQVcsS0FBSyxLQUFNLEtBQUssT0FBUSxHQUFHLElBQUk7QUFFaEQsYUFBTyxFQUFFLElBQUksSUFBSSxJQUFJLElBQUksSUFBSSxJQUFJLElBQUksSUFBSSxVQUFVLFNBQVM7QUFBQSxJQUM5RDtBQUFBLElBRUEsZ0JBQWdCLE1BQWMsT0FBcUI7QUFDakQsWUFBTSxhQUFhLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxLQUFLLEtBQUssTUFBTSxJQUFJLENBQUMsQ0FBQztBQUNoRSxZQUFNLGNBQWMsS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLEtBQUssS0FBSyxNQUFNLEtBQUssQ0FBQyxDQUFDO0FBQ2xFLFVBQUksYUFBYSxjQUFjLEtBQUs7QUFDbEM7QUFBQSxNQUNGO0FBQ0EsV0FBSyxPQUFPO0FBQ1osV0FBSyxRQUFRO0FBQ2IsV0FBSyxtQkFBbUI7QUFBQSxJQUMxQjtBQUFBO0FBQUE7QUFBQTtBQUFBLElBS0EsaUJBQWlCLE9BQXlCLEdBQWdEO0FBQ3hGLFlBQU0sSUFBSSxLQUFLLFdBQVc7QUFDMUIsWUFBTSxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQztBQUVwQyxVQUFJLFVBQVUsR0FBRztBQUVmLGNBQU0sSUFBSSxFQUFFLE1BQU0sRUFBRSxLQUFLLEVBQUUsTUFBTTtBQUNqQyxjQUFNLE9BQU8sS0FBSztBQUNsQixjQUFNLElBQUssV0FBVyxPQUFRO0FBQzlCLGVBQU8sRUFBRSxHQUFHLEdBQUcsR0FBRyxLQUFLO0FBQUEsTUFDekIsV0FBVyxVQUFVLEdBQUc7QUFFdEIsY0FBTSxJQUFJLEVBQUUsTUFBTSxFQUFFLEtBQUssRUFBRSxNQUFNO0FBRWpDLGNBQU0sV0FBVyxLQUFLLElBQUksRUFBRSxLQUFLLEVBQUUsRUFBRSxJQUFJLEtBQUssSUFBSSxFQUFFLEtBQUssRUFBRSxFQUFFO0FBQzdELGNBQU0sSUFBSSxFQUFFLEtBQUssS0FBSyxJQUFJLEVBQUUsS0FBSyxHQUFHLFFBQVE7QUFDNUMsY0FBTSxPQUFRLElBQUksSUFBSztBQUN2QixlQUFPLEVBQUUsR0FBRyxHQUFHLEdBQUcsS0FBSztBQUFBLE1BQ3pCLFdBQVcsVUFBVSxHQUFHO0FBRXRCLGNBQU0sSUFBSSxFQUFFLE1BQU0sRUFBRSxLQUFLLEVBQUUsTUFBTTtBQUNqQyxjQUFNLE9BQU8sS0FBSztBQUNsQixjQUFNLElBQUssV0FBVyxPQUFRO0FBQzlCLGVBQU8sRUFBRSxHQUFHLEdBQUcsR0FBRyxLQUFLO0FBQUEsTUFDekIsT0FBTztBQUVMLGNBQU0sSUFBSSxFQUFFLE1BQU0sRUFBRSxLQUFLLEVBQUUsTUFBTTtBQUNqQyxjQUFNLFdBQVcsS0FBSyxJQUFJLEVBQUUsS0FBSyxFQUFFLEVBQUUsSUFBSSxLQUFLLElBQUksRUFBRSxLQUFLLEVBQUUsRUFBRTtBQUM3RCxjQUFNLElBQUksRUFBRSxLQUFLLEtBQUssSUFBSSxFQUFFLEtBQUssR0FBRyxRQUFRO0FBQzVDLGNBQU0sT0FBUSxJQUFJLElBQUs7QUFDdkIsZUFBTyxFQUFFLEdBQUcsR0FBRyxHQUFHLEtBQUs7QUFBQSxNQUN6QjtBQUFBLElBQ0Y7QUFBQSxJQUVRLHFCQUEyQjtBQUNqQyxZQUFNLFFBQVEsS0FBSyxpQkFBaUIsS0FBSyxPQUFPLEtBQUssYUFBYTtBQUNsRSxXQUFLLFNBQVMsTUFBTTtBQUNwQixXQUFLLGdCQUFnQixNQUFNO0FBRTNCLFdBQUssV0FBVyxLQUFLLElBQUksSUFBSSxNQUFNLEtBQUssSUFBSSxLQUFLLGNBQWM7QUFDL0QsV0FBSyxjQUFjLE1BQU07QUFBQSxJQUMzQjtBQUFBO0FBQUE7QUFBQTtBQUFBLElBS0Esc0JBQThCO0FBQzVCLFlBQU0sSUFBSSxLQUFLLFdBQVc7QUFDMUIsYUFBTyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksSUFBSSxLQUFLLFNBQVMsRUFBRSxPQUFPLEVBQUUsS0FBSyxFQUFFLEdBQUcsQ0FBQztBQUFBLElBQ3RFO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFLQSxhQUFhLGVBQTZCO0FBQ3hDLFVBQUksaUJBQWlCLEVBQUc7QUFFeEIsWUFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxnQkFBZ0IsSUFBSSxDQUFDO0FBQ3pELFlBQU0sWUFBWSxnQkFBZ0I7QUFFbEMsZUFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsWUFBSSxZQUFZO0FBRWhCLGVBQU8sWUFBWSxNQUFNO0FBQ3ZCLGdCQUFNLFFBQVEsS0FBSztBQUNuQixnQkFBTSxRQUFRLEtBQUs7QUFDbkIsZ0JBQU0sY0FBYyxLQUFLO0FBRXpCLGdCQUFNLFlBQVksSUFBSSxLQUFLO0FBQzNCLGdCQUFNLGVBQWUsYUFBYSxZQUFZO0FBQzlDLGdCQUFNLFFBQVEsZUFBZSxZQUFZO0FBRXpDLGVBQUssZ0JBQWdCLGVBQWUsSUFBSSxLQUFLLGdCQUFnQjtBQUM3RCxlQUFLLHFCQUFxQixLQUFLLElBQUksS0FBSyxLQUFLLHFCQUFxQixRQUFRLEdBQUc7QUFDN0UsdUJBQWE7QUFFYixlQUFLLG1CQUFtQjtBQUd4QixnQkFBTSxLQUFLLEtBQUssU0FBUztBQUN6QixnQkFBTSxPQUFPLE9BQU8sUUFBUSxLQUFLO0FBQ2pDLGVBQUssb0JBQW9CLE9BQU87QUFHaEMsY0FBSSxnQkFBZ0IsS0FBSyxLQUFLLEdBQUc7QUFDL0IsaUJBQUssbUJBQW1CLEtBQUssZ0JBQWdCO0FBQUEsVUFDL0MsV0FBVyxnQkFBZ0IsS0FBSyxLQUFLLEdBQUc7QUFDdEMsaUJBQUssb0JBQW9CLEtBQUssSUFBSSxLQUFLLGdCQUFnQixFQUFFO0FBQUEsVUFDM0Q7QUFFQSxjQUFJLEtBQUssS0FBSyxRQUFRO0FBQ3BCLGlCQUFLLG1CQUFtQjtBQUFBLFVBQzFCO0FBR0EsZ0JBQU0sT0FBTyxLQUFLLFdBQVcsS0FBSyxXQUFXLFNBQVMsQ0FBQztBQUN2RCxjQUNFLGdCQUNBLENBQUMsUUFDRCxLQUFLLE1BQU0sS0FBSyxTQUFTLEtBQUssSUFBSSxLQUFLLFdBQVcsS0FBSyxLQUFLLEdBQUcsSUFBSSxNQUNuRTtBQUNBLGlCQUFLLFdBQVcsS0FBSztBQUFBLGNBQ25CLEdBQUcsS0FBSztBQUFBLGNBQ1IsR0FBRyxLQUFLO0FBQUEsY0FDUixHQUFHLEtBQUs7QUFBQSxjQUNSLE9BQU87QUFBQSxZQUNULENBQUM7QUFBQSxVQUNIO0FBRUEsY0FBSSxjQUFjO0FBQ2hCLGtCQUFNLGFBQWMsS0FBSyxRQUFRLEtBQUs7QUFDdEMsaUJBQUssUUFBUTtBQUNiLGlCQUFLLGdCQUFnQjtBQUNyQixpQkFBSyxtQkFBbUI7QUFDeEIsaUJBQUssZ0JBQWdCLFNBQVM7QUFFOUIsZ0JBQUksY0FBYyxHQUFHO0FBQ25CLG1CQUFLLFlBQVk7QUFBQSxZQUNuQjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQUtBLDJCQUEyQixhQUEyQjtBQUNwRCxZQUFNLGVBQWUsS0FBSyxvQkFBb0I7QUFDOUMsWUFBTSxjQUFjLEtBQUssVUFBVSxLQUFLLEtBQUssVUFBVTtBQUN2RCxZQUFNLE9BQU8sY0FBYztBQUczQixVQUFJLGVBQWUsT0FBTyxNQUFPO0FBQy9CLGFBQUssYUFBYSxLQUFLLElBQUksTUFBTSxPQUFPLElBQUksQ0FBQztBQUFBLE1BQy9DLFdBQVcsQ0FBQyxlQUFlLE9BQU8sT0FBUTtBQUN4QyxhQUFLLGFBQWEsS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLElBQUksSUFBSSxJQUFJLENBQUM7QUFBQSxNQUN6RDtBQUFBLElBQ0Y7QUFBQSxJQUVRLGNBQW9CO0FBQzFCLFlBQU0sTUFBTSxLQUFLLElBQUksR0FBRyxLQUFLLGVBQWU7QUFDNUMsWUFBTSxjQUFjLEtBQUssZUFBZTtBQUV4QyxZQUFNLHFCQUFxQixNQUFNO0FBQ2pDLFlBQU0sVUFBVSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksb0JBQW9CLEtBQUssZ0JBQWdCLENBQUM7QUFDL0UsWUFBTSxPQUFPLEtBQUssSUFBSSxHQUFHLE1BQU0sT0FBTztBQUN0QyxZQUFNLGFBQWEsS0FBSyxlQUFlLE9BQU8sMEJBQTBCO0FBRXhFLFlBQU0sbUJBQW1CLEtBQUssSUFBSSxhQUFhLFVBQVUsR0FBRztBQUM1RCxZQUFNLGtCQUFrQixLQUFLLElBQUksT0FBTyxVQUFVLGNBQWMsR0FBRztBQUVuRSxZQUFNLFVBQXdCO0FBQUEsUUFDNUI7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBLGtCQUFrQixLQUFLO0FBQUEsTUFDekI7QUFFQSxXQUFLLFlBQVk7QUFDakIsV0FBSyxvQkFBb0IsQ0FBQyxHQUFHLEtBQUssVUFBVTtBQUM1QyxXQUFLLGFBQWE7QUFBQSxRQUNoQixFQUFFLEdBQUcsS0FBSyxRQUFRLEdBQUcsS0FBSyxVQUFVLEdBQUcsS0FBSyxhQUFhLE9BQU8sRUFBRTtBQUFBLE1BQ3BFO0FBRUEsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxnQkFBZ0I7QUFDckIsVUFBSSxDQUFDLEtBQUssa0JBQWtCO0FBQzFCLGFBQUsscUJBQXFCO0FBQUEsTUFDNUIsT0FBTztBQUNMLGFBQUssb0JBQW9CO0FBQUEsTUFDM0I7QUFHQSxZQUFNLGNBQWMsS0FBSztBQUFBLFFBQ3ZCLFVBQVUsTUFBTSxrQkFBa0IsT0FBTyxLQUFLLG1CQUFtQixJQUFJO0FBQUEsTUFDdkU7QUFDQSxXQUFLLFNBQVM7QUFDZCxXQUFLLHNCQUFzQjtBQUczQixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLGtCQUFrQjtBQUN2QixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLG1CQUFtQixLQUFLLEtBQUs7QUFFbEMsV0FBSyxrQkFBa0IsT0FBTztBQUFBLElBQ2hDO0FBQUEsSUFFQSxZQUFZLE9BQW9DO0FBQzlDLFVBQUksS0FBSyxLQUFLLE9BQVE7QUFDdEIsV0FBSyxLQUFLLFNBQVM7QUFDbkIsV0FBSyxLQUFLLFFBQVEsVUFBVSxLQUFLLE9BQU8sSUFBSSxNQUFNLFdBQVc7QUFDN0QsV0FBSyxLQUFLLFdBQVc7QUFDckIsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxrQkFBa0IsS0FBSyxLQUFLLEtBQUs7QUFBQSxJQUN4QztBQUFBLElBRUEsY0FBdUI7QUFDckIsVUFBSSxDQUFDLEtBQUssS0FBSyxRQUFRO0FBRXJCLGFBQUssS0FBSyxlQUFlO0FBQ3pCLGVBQU87QUFBQSxNQUNUO0FBQ0EsV0FBSyxLQUFLLFNBQVM7QUFDbkIsV0FBSyxLQUFLLFdBQVc7QUFDckIsV0FBSyxLQUFLLFdBQVcsS0FBSyxLQUFLLE9BQU8sSUFBSTtBQUMxQyxXQUFLLEtBQUssZUFBZTtBQUN6QixXQUFLLEtBQUssbUJBQW1CO0FBQzdCLFdBQUssU0FBUztBQUNkLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFQSxPQUFPLElBQVksV0FBMEI7QUFDM0MsWUFBTSxTQUFTLEtBQUssSUFBSSxJQUFJLElBQUk7QUFHaEMsVUFBSSxXQUFXO0FBQ2IsYUFBSyxhQUFhLFNBQVMsSUFBSTtBQUFBLE1BQ2pDLFdBQVcsS0FBSyxXQUFXO0FBQ3pCLGFBQUssYUFBYSxTQUFTLElBQUk7QUFBQSxNQUNqQztBQUdBLFdBQUssaUJBQWlCLEtBQUssZ0JBQWdCLEtBQUsscUJBQXFCLFdBQVcsS0FBSyxLQUFLO0FBQzFGLFdBQUssc0JBQXNCLEtBQUssSUFBSSxNQUFNLE1BQU07QUFDaEQsVUFBSSxLQUFLLHFCQUFxQixLQUFNLE1BQUsscUJBQXFCO0FBRzlELFdBQUssaUJBQWlCLEtBQUssZ0JBQWdCLFNBQVMsT0FBTztBQUMzRCxXQUFLLGtCQUFrQixLQUFLLGlCQUFpQixTQUFTLE9BQU87QUFDN0QsVUFBSSxLQUFLLHNCQUFzQixHQUFHO0FBQ2hDLGFBQUssc0JBQXNCLEtBQUssSUFBSSxHQUFHLEtBQUssc0JBQXNCLE1BQU07QUFBQSxNQUMxRTtBQUNBLFVBQUksS0FBSyxLQUFLLGVBQWUsR0FBRztBQUM5QixhQUFLLEtBQUssZUFBZSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssZUFBZSxNQUFNO0FBQUEsTUFDdEU7QUFHQSxVQUFJLEtBQUssZ0JBQWdCLENBQUMsS0FBSyxLQUFLLFFBQVE7QUFDMUMsYUFBSyxLQUFLLFlBQVk7QUFDdEIsWUFBSSxLQUFLLEtBQUssWUFBWSxHQUFHO0FBQzNCLGVBQUssWUFBWTtBQUFBLFFBQ25CO0FBQUEsTUFDRjtBQUVBLFVBQUksS0FBSyxLQUFLLFFBQVE7QUFDcEIsYUFBSyxLQUFLLFdBQVcsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLFdBQVcsU0FBUyxJQUFJO0FBRW5FLGFBQUssZ0JBQWdCLEtBQUssSUFBSSxNQUFNLEtBQUssZ0JBQWdCLFNBQVMsS0FBSztBQUV2RSxZQUFJLEtBQUssT0FBTyxJQUFJLFNBQVMsSUFBSTtBQUMvQixlQUFLLFdBQVcsS0FBSztBQUFBLFlBQ25CLEdBQUc7QUFBQSxZQUNILEdBQUc7QUFBQSxZQUNILEtBQUssS0FBSyxLQUFLLFVBQVUsV0FBVyxLQUFLLE1BQU0sS0FBSyxLQUFLLE9BQU8sSUFBSTtBQUFBLFlBQ3BFLElBQUksTUFBTSxLQUFLLE9BQU8sSUFBSTtBQUFBLFlBQzFCLE1BQU07QUFBQSxZQUNOLFNBQVMsTUFBTSxLQUFLLE9BQU8sSUFBSTtBQUFBLFlBQy9CLE1BQU0sSUFBSSxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQzVCLENBQUM7QUFBQSxRQUNIO0FBQUEsTUFDRixPQUFPO0FBRUwsYUFBSyxnQkFBZ0IsS0FBSyxJQUFJLEdBQUcsS0FBSyxnQkFBZ0IsU0FBUyxJQUFJO0FBQUEsTUFDckU7QUFDQSxXQUFLLG1CQUFtQjtBQUd4QixlQUFTLElBQUksS0FBSyxXQUFXLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUNwRCxjQUFNLElBQUksS0FBSyxXQUFXLENBQUM7QUFDM0IsVUFBRSxRQUFRO0FBQ1YsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFDZCxZQUFJLEVBQUUsUUFBUSxFQUFFLFNBQVM7QUFDdkIsZUFBSyxXQUFXLE9BQU8sR0FBRyxDQUFDO0FBQUEsUUFDN0I7QUFBQSxNQUNGO0FBR0EsWUFBTSxpQkFBaUIsS0FBSyxLQUFLLEtBQUssY0FBYyxHQUFHLElBQUk7QUFDM0QsaUJBQVcsTUFBTSxLQUFLLFdBQVc7QUFDL0IsV0FBRyxLQUFLLEdBQUcsS0FBSyxpQkFBaUI7QUFDakMsV0FBRyxLQUFLLEdBQUcsS0FBSyxpQkFBaUI7QUFDakMsWUFBSSxHQUFHLElBQUksTUFBTTtBQUNmLGFBQUcsSUFBSTtBQUNQLGFBQUcsS0FBSyxLQUFLLElBQUksR0FBRyxFQUFFO0FBQUEsUUFDeEIsV0FBVyxHQUFHLElBQUksTUFBTTtBQUN0QixhQUFHLElBQUk7QUFDUCxhQUFHLEtBQUssQ0FBQyxLQUFLLElBQUksR0FBRyxFQUFFO0FBQUEsUUFDekI7QUFDQSxZQUFJLEdBQUcsSUFBSSxNQUFNO0FBQ2YsYUFBRyxJQUFJO0FBQ1AsYUFBRyxLQUFLLEtBQUssSUFBSSxHQUFHLEVBQUU7QUFBQSxRQUN4QixXQUFXLEdBQUcsSUFBSSxNQUFNO0FBQ3RCLGFBQUcsSUFBSTtBQUNQLGFBQUcsS0FBSyxDQUFDLEtBQUssSUFBSSxHQUFHLEVBQUU7QUFBQSxRQUN6QjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDaGNBLE1BQU0sVUFBVTtBQUFBLElBQ2QsU0FBUztBQUFBLElBQ1QsUUFBUTtBQUFBLElBQ1IsUUFBUTtBQUFBLElBQ1IsWUFBWTtBQUFBLElBQ1osS0FBSztBQUFBLElBQ0wsVUFBVTtBQUFBLElBQ1YsT0FBTztBQUFBLElBQ1AsWUFBWTtBQUFBLElBQ1osV0FBVztBQUFBLElBQ1gsT0FBTztBQUFBLElBQ1AsWUFBWTtBQUFBLElBQ1osV0FBVztBQUFBLElBQ1gsS0FBSztBQUFBLElBQ0wsU0FBUztBQUFBLElBQ1QsTUFBTTtBQUFBLElBQ04sVUFBVTtBQUFBLElBQ1YsT0FBTztBQUFBLElBQ1AsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBLElBQ1gsVUFBVTtBQUFBLEVBQ1o7QUFFQSxXQUFTLEtBQUssR0FBVyxHQUFXLEdBQW1CO0FBQ3JELFdBQU8sS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsQ0FBQyxDQUFDO0FBQUEsRUFDakQ7QUFFQSxXQUFTLFVBQVUsVUFBMEI7QUFFM0MsVUFBTSxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLFFBQVEsQ0FBQztBQUMzQyxRQUFJLElBQUksS0FBSztBQUNYLFlBQU0sSUFBSSxJQUFJO0FBQ2QsWUFBTSxJQUFJLEtBQUssTUFBTSxLQUFLLElBQUksS0FBSyxDQUFDLENBQUM7QUFDckMsWUFBTSxJQUFJLEtBQUssTUFBTSxLQUFLLEtBQUssS0FBSyxDQUFDLENBQUM7QUFDdEMsWUFBTSxJQUFJLEtBQUssTUFBTSxLQUFLLEtBQUssSUFBSSxDQUFDLENBQUM7QUFDckMsYUFBTyxPQUFPLENBQUMsS0FBSyxDQUFDLEtBQUssQ0FBQztBQUFBLElBQzdCLE9BQU87QUFDTCxZQUFNLEtBQUssSUFBSSxPQUFPO0FBQ3RCLFlBQU0sSUFBSSxLQUFLLE1BQU0sS0FBSyxLQUFLLEtBQUssQ0FBQyxDQUFDO0FBQ3RDLFlBQU0sSUFBSSxLQUFLLE1BQU0sS0FBSyxLQUFLLElBQUksQ0FBQyxDQUFDO0FBQ3JDLFlBQU0sSUFBSSxLQUFLLE1BQU0sS0FBSyxJQUFJLElBQUksQ0FBQyxDQUFDO0FBQ3BDLGFBQU8sT0FBTyxDQUFDLEtBQUssQ0FBQyxLQUFLLENBQUM7QUFBQSxJQUM3QjtBQUFBLEVBQ0Y7QUFFQSxXQUFTLGdCQUNQLEtBQ0EsR0FDQSxHQUNBLEdBQ0EsR0FDQSxHQUNNO0FBQ04sVUFBTSxNQUFNLEtBQUssSUFBSSxHQUFHLElBQUksR0FBRyxJQUFJLENBQUM7QUFDcEMsUUFBSSxVQUFVO0FBQ2QsUUFBSSxPQUFPLElBQUksS0FBSyxDQUFDO0FBQ3JCLFFBQUksT0FBTyxJQUFJLElBQUksS0FBSyxDQUFDO0FBQ3pCLFFBQUksaUJBQWlCLElBQUksR0FBRyxHQUFHLElBQUksR0FBRyxJQUFJLEdBQUc7QUFDN0MsUUFBSSxPQUFPLElBQUksR0FBRyxJQUFJLElBQUksR0FBRztBQUM3QixRQUFJLGlCQUFpQixJQUFJLEdBQUcsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLLElBQUksQ0FBQztBQUNyRCxRQUFJLE9BQU8sSUFBSSxLQUFLLElBQUksQ0FBQztBQUN6QixRQUFJLGlCQUFpQixHQUFHLElBQUksR0FBRyxHQUFHLElBQUksSUFBSSxHQUFHO0FBQzdDLFFBQUksT0FBTyxHQUFHLElBQUksR0FBRztBQUNyQixRQUFJLGlCQUFpQixHQUFHLEdBQUcsSUFBSSxLQUFLLENBQUM7QUFDckMsUUFBSSxVQUFVO0FBQUEsRUFDaEI7QUFFTyxNQUFNLGNBQU4sTUFBa0I7QUFBQSxJQUNmO0FBQUEsSUFDQTtBQUFBLElBQ1I7QUFBQSxJQUVBLFlBQVksUUFBMkI7QUFDckMsV0FBSyxTQUFTO0FBQ2QsWUFBTSxNQUFNLE9BQU8sV0FBVyxJQUFJO0FBQ2xDLFVBQUksQ0FBQyxLQUFLO0FBQ1IsY0FBTSxJQUFJLE1BQU0sd0NBQXdDO0FBQUEsTUFDMUQ7QUFDQSxXQUFLLE1BQU07QUFDWCxXQUFLLFNBQVMsS0FBSyxjQUFjLE1BQU0sS0FBSyxJQUFJLEdBQUc7QUFBQSxJQUNyRDtBQUFBLElBRUEsT0FBTyxPQUFlLFFBQWdCLFVBQWtCLGFBQTJCO0FBQ2pGLFlBQU0sTUFBTSxLQUFLLElBQUksT0FBTyxvQkFBb0IsR0FBRyxDQUFDO0FBQ3BELFlBQU0sSUFBSSxLQUFLLElBQUksS0FBSyxLQUFLLE1BQU0sS0FBSyxDQUFDO0FBQ3pDLFlBQU0sSUFBSSxLQUFLLElBQUksS0FBSyxLQUFLLE1BQU0sTUFBTSxDQUFDO0FBQzFDLFdBQUssT0FBTyxRQUFRLEtBQUssTUFBTSxJQUFJLEdBQUc7QUFDdEMsV0FBSyxPQUFPLFNBQVMsS0FBSyxNQUFNLElBQUksR0FBRztBQUN2QyxXQUFLLE9BQU8sTUFBTSxRQUFRLEdBQUcsQ0FBQztBQUM5QixXQUFLLE9BQU8sTUFBTSxTQUFTLEdBQUcsQ0FBQztBQUMvQixXQUFLLElBQUksYUFBYSxLQUFLLEdBQUcsR0FBRyxLQUFLLEdBQUcsQ0FBQztBQUMxQyxXQUFLLFNBQVMsS0FBSyxjQUFjLEdBQUcsR0FBRyxVQUFVLFdBQVc7QUFBQSxJQUM5RDtBQUFBLElBRVEsY0FDTixPQUNBLFFBQ0EsVUFDQSxhQUNhO0FBQ2IsWUFBTSxhQUFhLFFBQVEsU0FBUztBQUNwQyxZQUFNLE9BQU8sS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksUUFBUSxJQUFJLENBQUM7QUFDcEQsWUFBTSxPQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxJQUFJLFNBQVMsS0FBSyxDQUFDO0FBQ3JELFlBQU0sVUFBVTtBQUNoQixZQUFNLFVBQVUsV0FBVztBQUMzQixZQUFNLFVBQVUsS0FBSyxJQUFJLEtBQUssUUFBUSxPQUFPLENBQUM7QUFDOUMsWUFBTSxVQUFVLEtBQUssSUFBSSxLQUFLLFNBQVMsV0FBVyxjQUFjLE9BQU8sQ0FBQztBQUN4RSxZQUFNLE1BQU0sS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksUUFBUSxLQUFLLENBQUM7QUFFcEQsVUFBSTtBQUNKLFVBQUk7QUFFSixVQUFJLFlBQVk7QUFDZCxjQUFNLE9BQU8sS0FBSyxPQUFPLFVBQVUsT0FBTyxJQUFJO0FBQzlDLGNBQU0sT0FBTyxVQUFVLE1BQU07QUFDN0IscUJBQWEsRUFBRSxHQUFHLFNBQVMsR0FBRyxTQUFTLEdBQUcsU0FBUyxHQUFHLEtBQUs7QUFDM0QsaUJBQVMsRUFBRSxHQUFHLFNBQVMsR0FBRyxVQUFVLE9BQU8sS0FBSyxHQUFHLFNBQVMsR0FBRyxLQUFLO0FBQUEsTUFDdEUsT0FBTztBQUNMLGNBQU0sUUFBUSxLQUFLLE9BQU8sVUFBVSxPQUFPLElBQUk7QUFDL0MsY0FBTSxTQUFTLFVBQVUsTUFBTTtBQUMvQixxQkFBYSxFQUFFLEdBQUcsU0FBUyxHQUFHLFNBQVMsR0FBRyxPQUFPLEdBQUcsUUFBUTtBQUM1RCxpQkFBUyxFQUFFLEdBQUcsVUFBVSxRQUFRLEtBQUssR0FBRyxTQUFTLEdBQUcsUUFBUSxHQUFHLFFBQVE7QUFBQSxNQUN6RTtBQUVBLGFBQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0EsY0FBYyxFQUFFLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxNQUFNLEdBQUcsTUFBTSxFQUFFO0FBQUEsUUFDekQsT0FBTyxFQUFFLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHO0FBQUEsUUFDM0IsUUFBUSxFQUFFLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsRUFBRTtBQUFBLFFBQ2pDLGFBQWEsRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRztBQUFBLFFBQ2pDLGNBQWMsRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRztBQUFBLE1BQ3BDO0FBQUEsSUFDRjtBQUFBLElBRUEsT0FBTyxLQUFzQixrQkFBMkIsaUJBQWdDO0FBQ3RGLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFlBQU0sRUFBRSxPQUFPLFFBQVEsWUFBWSxPQUFPLElBQUksS0FBSztBQUduRCxVQUFJLFlBQVksUUFBUTtBQUN4QixVQUFJLFNBQVMsR0FBRyxHQUFHLE9BQU8sTUFBTTtBQUdoQyxVQUFJLGNBQWMsUUFBUTtBQUMxQixVQUFJLFlBQVk7QUFDaEIsWUFBTSxXQUFXO0FBQ2pCLFVBQUksVUFBVTtBQUNkLGVBQVMsSUFBSSxVQUFVLElBQUksT0FBTyxLQUFLLFVBQVU7QUFDL0MsWUFBSSxPQUFPLEdBQUcsQ0FBQztBQUNmLFlBQUksT0FBTyxHQUFHLE1BQU07QUFBQSxNQUN0QjtBQUNBLGVBQVMsSUFBSSxVQUFVLElBQUksUUFBUSxLQUFLLFVBQVU7QUFDaEQsWUFBSSxPQUFPLEdBQUcsQ0FBQztBQUNmLFlBQUksT0FBTyxPQUFPLENBQUM7QUFBQSxNQUNyQjtBQUNBLFVBQUksT0FBTztBQUdYLFdBQUssYUFBYSxZQUFZLHFCQUFxQjtBQUNuRCxXQUFLLG1CQUFtQixLQUFLLFlBQVksa0JBQWtCLGVBQWU7QUFHMUUsV0FBSyxhQUFhLFFBQVEsbUNBQThCO0FBQ3hELFdBQUssY0FBYyxLQUFLLE1BQU07QUFBQSxJQUNoQztBQUFBLElBRVEsYUFDTixNQUNBLE9BQ007QUFDTixZQUFNLE1BQU0sS0FBSztBQUNqQixVQUFJLEtBQUs7QUFFVCxVQUFJLFlBQVk7QUFDaEIsc0JBQWdCLEtBQUssS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsS0FBSyxHQUFHLEtBQUssR0FBRyxFQUFFO0FBQy9ELFVBQUksS0FBSztBQUdULFVBQUksWUFBWSxRQUFRO0FBQ3hCLFVBQUksY0FBYyxRQUFRO0FBQzFCLFVBQUksWUFBWTtBQUNoQixzQkFBZ0IsS0FBSyxLQUFLLEdBQUcsS0FBSyxHQUFHLEtBQUssR0FBRyxLQUFLLEdBQUcsRUFBRTtBQUN2RCxVQUFJLEtBQUs7QUFDVCxVQUFJLE9BQU87QUFHWCxZQUFNLGNBQWM7QUFDcEIsVUFBSSxZQUFZLFFBQVE7QUFDeEIsVUFBSSxjQUFjLFFBQVE7QUFDMUIsVUFBSSxZQUFZO0FBQ2hCLGlCQUFXLENBQUMsSUFBSSxFQUFFLEtBQUs7QUFBQSxRQUNyQixDQUFDLEtBQUssSUFBSSxhQUFhLEtBQUssSUFBSSxXQUFXO0FBQUEsUUFDM0MsQ0FBQyxLQUFLLElBQUksS0FBSyxJQUFJLGFBQWEsS0FBSyxJQUFJLFdBQVc7QUFBQSxRQUNwRCxDQUFDLEtBQUssSUFBSSxhQUFhLEtBQUssSUFBSSxLQUFLLElBQUksV0FBVztBQUFBLFFBQ3BELENBQUMsS0FBSyxJQUFJLEtBQUssSUFBSSxhQUFhLEtBQUssSUFBSSxLQUFLLElBQUksV0FBVztBQUFBLE1BQy9ELEdBQUc7QUFDRCxZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksSUFBSSxJQUFJLEtBQUssR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNuQyxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFBQSxNQUNiO0FBR0EsWUFBTSxVQUFVLEtBQUssSUFBSSxPQUFPLEtBQUssSUFBSTtBQUN6QyxVQUFJLFlBQVksUUFBUTtBQUN4QixVQUFJLE9BQU8sT0FBTyxVQUFVLEtBQUssRUFBRTtBQUNuQyxVQUFJLFlBQVk7QUFDaEIsVUFBSSxlQUFlO0FBQ25CLFVBQUksU0FBUyxPQUFPLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxDQUFDO0FBQzNDLFVBQUksUUFBUTtBQUFBLElBQ2Q7QUFBQSxJQUVRLG1CQUNOLEtBQ0EsTUFDQSxrQkFDQSxpQkFDTTtBQUNOLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFlBQU0sVUFBVSxLQUFLLElBQUksT0FBTyxLQUFLLElBQUk7QUFDekMsWUFBTSxXQUFXLEtBQUssS0FBSyxVQUFVLEtBQUs7QUFDMUMsWUFBTSxjQUFjLEtBQUssSUFBSSxLQUFLLElBQUk7QUFDdEMsWUFBTSxTQUFTLGNBQWM7QUFHN0IsWUFBTSxPQUFPLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksTUFBTSxTQUFTLE1BQU0sR0FBRyxDQUFDO0FBQ3JFLFlBQU0sT0FBTyxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksU0FBUyxNQUFNLEdBQUcsQ0FBQztBQUN0RCxZQUFNLE9BQU8sS0FBSyxJQUFJLEtBQUssSUFBSSxPQUFPLE9BQU87QUFDN0MsWUFBTSxhQUFhLGNBQWMsS0FBSyxJQUFJLElBQUksU0FBUyxJQUFJO0FBQzNELFlBQU0sVUFBVSxhQUFhO0FBRzdCLFlBQU0sUUFBUSxJQUFJLG9CQUFvQjtBQUN0QyxZQUFNLFVBQVUsT0FBTztBQUN2QixZQUFNLFVBQVUsT0FBTztBQUN2QixZQUFNLE9BQU8sS0FBSyxTQUFTLFNBQVMsS0FBSztBQUN6QyxZQUFNLGdCQUFnQixhQUFhO0FBQ25DLFlBQU0sa0JBQWtCLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJLE9BQU8sSUFBSSxDQUFDO0FBQzlELFlBQU0sYUFBYSxnQkFBZ0I7QUFHbkMsWUFBTSxVQUFVLEtBQUssSUFBSSxJQUFJLE9BQU8sSUFBSTtBQUN4QyxZQUFNLFVBQVUsS0FBSyxJQUFJLElBQUksa0JBQWtCLElBQUk7QUFDbkQsWUFBTSxTQUFTLEtBQUssSUFBSSxJQUFJLFNBQVMsSUFBSTtBQUN6QyxZQUFNLFVBQVUsYUFBYSxTQUFTLFVBQVU7QUFDaEQsV0FBSyxPQUFPLGVBQWU7QUFBQSxRQUN6QixHQUFHLE9BQU8sT0FBTyxNQUFNLFVBQVU7QUFBQSxRQUNqQyxHQUFHO0FBQUEsUUFDSCxHQUFHO0FBQUEsUUFDSCxHQUFHO0FBQUEsUUFDSCxNQUFNLGFBQWEsVUFBVSxrQkFBa0I7QUFBQSxRQUMvQyxNQUFNLGFBQWEsVUFBVSxrQkFBa0I7QUFBQSxNQUNqRDtBQUVBLFlBQU0sWUFBWSxJQUFJLGNBQWMsUUFBUSxNQUFNO0FBQ2xELFlBQU0sV0FBVyxVQUFVLFFBQVE7QUFDbkMsWUFBTSxjQUFjLElBQUksVUFBVSxLQUFLLElBQUksVUFBVTtBQUNyRCxZQUFNLGFBQWEsSUFBSSxVQUFVO0FBQ2pDLFlBQU0sY0FBYyxJQUFJLFVBQVU7QUFHbEMsWUFBTSxZQUFZLE9BQU8sT0FBTyxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksSUFBSTtBQUMxRCxZQUFNLFlBQVksS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxZQUFZLEVBQUU7QUFDL0QsV0FBSztBQUFBLFFBQ0g7QUFBQSxRQUNBLE9BQU8sT0FBTztBQUFBLFFBQ2QsYUFBYTtBQUFBLFFBQ2IsT0FBTztBQUFBLFFBQ1A7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBLGNBQWM7QUFBQSxRQUNkO0FBQUEsTUFDRjtBQUdBLFlBQU0sU0FBUyxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksSUFBSSxTQUFTLElBQUksQ0FBQztBQUN2RCxZQUFNLFNBQVMsT0FBTztBQUN0QixZQUFNLFNBQVMsT0FBTztBQUN0QixZQUFNLFNBQVMsYUFBYTtBQUU1QixVQUFJLEtBQUs7QUFDVCxVQUFJLFlBQVk7QUFFZCxjQUFNLE9BQU8sSUFBSSxxQkFBcUIsUUFBUSxRQUFRLFFBQVEsU0FBUyxNQUFNO0FBQzdFLGFBQUssYUFBYSxHQUFHLFFBQVEsT0FBTztBQUNwQyxhQUFLLGFBQWEsR0FBRyxTQUFTO0FBQzlCLFlBQUksWUFBWTtBQUNoQixZQUFJLGNBQWM7QUFDbEIsWUFBSSxhQUFhO0FBQ2pCLHdCQUFnQixLQUFLLFFBQVEsUUFBUSxRQUFRLFFBQVEsQ0FBQztBQUN0RCxZQUFJLEtBQUs7QUFDVCxZQUFJLGFBQWE7QUFDakIsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUNoQixZQUFJLE9BQU87QUFHWCxZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLG1CQUFXLE1BQU0sQ0FBQyxTQUFTLElBQUksU0FBUyxTQUFTLEVBQUUsR0FBRztBQUNwRCxjQUFJLFVBQVU7QUFDZCxjQUFJLElBQUksSUFBSSxTQUFTLFNBQVMsS0FBSyxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDcEQsY0FBSSxPQUFPO0FBQUEsUUFDYjtBQUFBLE1BQ0YsV0FBVyxhQUFhO0FBRXRCLGNBQU0sT0FBTyxJQUFJLHFCQUFxQixRQUFRLFFBQVEsUUFBUSxTQUFTLE1BQU07QUFDN0UsYUFBSyxhQUFhLEdBQUcsUUFBUSxRQUFRO0FBQ3JDLGFBQUssYUFBYSxHQUFHLFNBQVM7QUFDOUIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksY0FBYztBQUNsQixZQUFJLGFBQWE7QUFDakIsd0JBQWdCLEtBQUssUUFBUSxRQUFRLFFBQVEsUUFBUSxDQUFDO0FBQ3RELFlBQUksS0FBSztBQUNULFlBQUksYUFBYTtBQUNqQixZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksT0FBTztBQUdYLFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVk7QUFDaEIsbUJBQVcsTUFBTSxDQUFDLFNBQVMsSUFBSSxTQUFTLElBQUksU0FBUyxTQUFTLElBQUksU0FBUyxTQUFTLEVBQUUsR0FBRztBQUN2RixjQUFJLFVBQVU7QUFDZCxjQUFJLE9BQU8sSUFBSSxTQUFTLENBQUM7QUFDekIsY0FBSSxPQUFPLElBQUksU0FBUyxTQUFTLENBQUM7QUFDbEMsY0FBSSxPQUFPO0FBQUEsUUFDYjtBQUFBLE1BQ0YsT0FBTztBQUVMLFlBQUksWUFBWTtBQUNoQix3QkFBZ0IsS0FBSyxRQUFRLFFBQVEsUUFBUSxRQUFRLENBQUM7QUFDdEQsWUFBSSxLQUFLO0FBQ1QsWUFBSSxjQUFjLFFBQVE7QUFDMUIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksT0FBTztBQUVYLFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsaUJBQVMsS0FBSyxTQUFTLElBQUksS0FBSyxTQUFTLFNBQVMsR0FBRyxNQUFNLElBQUk7QUFDN0QsY0FBSSxPQUFPLElBQUksU0FBUyxTQUFTLENBQUM7QUFDbEMsY0FBSSxPQUFPLEtBQUssR0FBRyxTQUFTLENBQUM7QUFBQSxRQUMvQjtBQUNBLFlBQUksT0FBTztBQUFBLE1BQ2I7QUFHQSxVQUFJLFlBQVksY0FBYyxRQUFRLE1BQU07QUFDNUMsVUFBSSxPQUFPLE9BQU8sVUFBVSxJQUFJLEVBQUU7QUFDbEMsVUFBSSxZQUFZO0FBQ2hCLFVBQUksZUFBZTtBQUNuQixZQUFNLGFBQWEsYUFDZixrQkFBa0IsSUFBSSxJQUFJLE9BQzFCLGNBQ0UsY0FBYyxJQUFJLEtBQUssT0FDdkI7QUFDTixVQUFJLFNBQVMsWUFBWSxTQUFTLFNBQVMsS0FBSyxTQUFTLFNBQVMsTUFBTSxHQUFHO0FBQzNFLFVBQUksUUFBUTtBQUdaLFVBQUksS0FBSztBQUVULFlBQU0sVUFBVSxJQUFJLHFCQUFxQixNQUFNLGVBQWUsTUFBTSxVQUFVO0FBQzlFLGNBQVEsYUFBYSxHQUFHLFFBQVE7QUFDaEMsY0FBUSxhQUFhLEdBQUcsYUFBYSxZQUFZLGNBQWMsWUFBWSxRQUFRO0FBQ25GLFVBQUksY0FBYyxPQUFPLFdBQVc7QUFDcEMsVUFBSSxZQUFZO0FBQ2hCLFVBQUksU0FBUyxPQUFPLEdBQUcsZUFBZSxPQUFPLEdBQUcsSUFBSTtBQUNwRCxVQUFJLGNBQWM7QUFHbEIsVUFBSSxLQUFLO0FBQ1QsVUFBSSxVQUFVO0FBQ2QsVUFBSSxLQUFLLE9BQU8sR0FBRyxnQkFBZ0IsR0FBRyxPQUFPLElBQUksS0FBSyxJQUFJLEdBQUcsT0FBTyxDQUFDLENBQUM7QUFDdEUsVUFBSSxLQUFLO0FBQ1QsaUJBQVcsTUFBTSxJQUFJLFdBQVc7QUFDOUIsY0FBTSxLQUFLLE9BQU8sSUFBSSxHQUFHLEtBQUssT0FBTztBQUNyQyxjQUFNLEtBQUssZ0JBQWdCLElBQUksR0FBRyxJQUFJLEtBQUssSUFBSSxHQUFHLE9BQU8sQ0FBQztBQUMxRCxZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksSUFBSSxJQUFJLEdBQUcsUUFBUSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3pDLFlBQUksWUFBWTtBQUNoQixZQUFJLEtBQUs7QUFDVCxZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksT0FBTztBQUFBLE1BQ2I7QUFDQSxVQUFJLFFBQVE7QUFHWixVQUFJLGNBQWMsYUFBYTtBQUM3QixjQUFNLGFBQWE7QUFDbkIsY0FBTSxhQUFhLGFBQWEsWUFBWTtBQUM1QyxpQkFBUyxJQUFJLEdBQUcsSUFBSSxZQUFZLEtBQUs7QUFDbkMsZ0JBQU0sS0FBSyxPQUFPLFFBQVEsT0FBTyxJQUFJO0FBQ3JDLGdCQUFNLGVBQWUsSUFBSSxnQkFBZ0IsSUFBSSxRQUFRO0FBQ3JELGdCQUFNLEtBQUssYUFDUCxhQUFhLEtBQUssY0FBYyxLQUNoQyxhQUFhLEtBQUssY0FBYztBQUNwQyxnQkFBTSxRQUFRLEtBQUssSUFBSSxjQUFjLEtBQUssRUFBRTtBQUM1QyxjQUFJLEtBQUs7QUFDVCxjQUFJLGNBQWMsUUFBUTtBQUMxQixjQUFJLGNBQWM7QUFDbEIsY0FBSSxZQUFZO0FBQ2hCLGNBQUksWUFBWTtBQUNoQixjQUFJLFVBQVU7QUFDZCxjQUFJLE9BQU8sSUFBSSxNQUFNLGFBQWEsSUFBSSxHQUFHO0FBQ3pDLGNBQUksT0FBTyxJQUFJLE1BQU0sYUFBYSxJQUFJLEdBQUc7QUFDekMsY0FBSSxPQUFPO0FBRVgsY0FBSSxVQUFVO0FBQ2QsZ0JBQU0sTUFBTSxhQUFhLEtBQUs7QUFDOUIsY0FBSSxPQUFPLElBQUksS0FBSyxNQUFNLENBQUM7QUFDM0IsY0FBSSxPQUFPLEtBQUssR0FBRyxLQUFLLE1BQU0sQ0FBQztBQUMvQixjQUFJLE9BQU8sS0FBSyxHQUFHLEtBQUssTUFBTSxDQUFDO0FBQy9CLGNBQUksVUFBVTtBQUNkLGNBQUksS0FBSztBQUNULGNBQUksUUFBUTtBQUFBLFFBQ2Q7QUFBQSxNQUNGO0FBR0EsWUFBTSxRQUFRO0FBQ2QsVUFBSSxZQUFZLFFBQVE7QUFDeEIsVUFBSSxjQUFjLFFBQVE7QUFDMUIsVUFBSSxZQUFZO0FBRWhCLHNCQUFnQixLQUFLLE9BQU8sUUFBUSxHQUFHLFVBQVUsR0FBRyxPQUFPLE9BQU8sR0FBRyxDQUFDO0FBQ3RFLFVBQUksS0FBSztBQUNULFVBQUksT0FBTztBQUVYLHNCQUFnQixLQUFLLE9BQU8sT0FBTyxHQUFHLFVBQVUsR0FBRyxPQUFPLE9BQU8sR0FBRyxDQUFDO0FBQ3JFLFVBQUksS0FBSztBQUNULFVBQUksT0FBTztBQUVYLFVBQUksWUFBWSxhQUFhLFlBQVksY0FBYyxZQUFZLFFBQVE7QUFDM0UsVUFBSSxTQUFTLE9BQU8sR0FBRyxhQUFhLEdBQUcsT0FBTyxHQUFHLENBQUM7QUFHbEQsVUFBSSxhQUFhO0FBQ2YsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUNoQixZQUFJLFlBQVksQ0FBQyxHQUFHLENBQUMsQ0FBQztBQUN0QixZQUFJLFdBQVcsT0FBTyxRQUFRLEdBQUcsVUFBVSxHQUFHLE9BQU8sUUFBUSxJQUFJLEdBQUcsT0FBTyxFQUFFO0FBQzdFLFlBQUksWUFBWSxDQUFDLENBQUM7QUFBQSxNQUNwQjtBQUlBLFVBQUksWUFBWSxRQUFRO0FBQ3hCLFVBQUksY0FBYyxRQUFRO0FBQzFCLFVBQUksWUFBWTtBQUNoQixZQUFNLE9BQU8sS0FBSyxJQUFJLEdBQUcsT0FBTyxLQUFLO0FBQ3JDLFVBQUksU0FBUyxPQUFPLE9BQU8sTUFBTSxPQUFPLEtBQUssVUFBVSxVQUFVLEtBQUssTUFBTSxjQUFjLFVBQVUsVUFBVSxJQUFJO0FBQ2xILFVBQUksV0FBVyxPQUFPLE9BQU8sTUFBTSxPQUFPLEtBQUssVUFBVSxVQUFVLEtBQUssTUFBTSxjQUFjLFVBQVUsVUFBVSxJQUFJO0FBR3BILFlBQU0sUUFBUSxJQUFJLHFCQUFxQixPQUFPLEdBQUcsWUFBWSxPQUFPLE9BQU8sR0FBRyxVQUFVO0FBQ3hGLFlBQU0sYUFBYSxHQUFHLFFBQVEsU0FBUztBQUN2QyxZQUFNLGFBQWEsTUFBTSxRQUFRLFVBQVU7QUFDM0MsWUFBTSxhQUFhLEtBQUssUUFBUSxLQUFLO0FBQ3JDLFlBQU0sYUFBYSxHQUFHLFFBQVEsU0FBUztBQUN2QyxVQUFJLFlBQVk7QUFDaEIsc0JBQWdCLEtBQUssT0FBTyxHQUFHLFlBQVksT0FBTyxHQUFHLGlCQUFpQixDQUFDO0FBQ3ZFLFVBQUksS0FBSztBQUNULFVBQUksY0FBYyxRQUFRO0FBQzFCLFVBQUksWUFBWTtBQUNoQixVQUFJLE9BQU87QUFHWCxVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksT0FBTyxPQUFPLEdBQUcsYUFBYSxrQkFBa0IsSUFBSTtBQUN4RCxVQUFJLE9BQU8sT0FBTyxPQUFPLEdBQUcsYUFBYSxrQkFBa0IsSUFBSTtBQUMvRCxVQUFJLE9BQU8sT0FBTyxHQUFHLGFBQWEsa0JBQWtCLElBQUk7QUFDeEQsVUFBSSxPQUFPLE9BQU8sT0FBTyxHQUFHLGFBQWEsa0JBQWtCLElBQUk7QUFDL0QsVUFBSSxPQUFPO0FBR1gsWUFBTSxRQUFRLEtBQUssT0FBTztBQUMxQixVQUFJLEtBQUs7QUFDVCxVQUFJLGtCQUFrQjtBQUNwQixZQUFJLGNBQWM7QUFDbEIsWUFBSSxhQUFhO0FBQUEsTUFDbkI7QUFDQSxVQUFJLFlBQVksbUJBQW1CLFlBQVksUUFBUTtBQUN2RCxzQkFBZ0IsS0FBSyxNQUFNLEdBQUcsTUFBTSxHQUFHLE1BQU0sR0FBRyxNQUFNLEdBQUcsQ0FBQztBQUMxRCxVQUFJLEtBQUs7QUFDVCxVQUFJLGNBQWMsUUFBUTtBQUMxQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxPQUFPO0FBQ1gsVUFBSSxhQUFhO0FBR2pCLFlBQU0sWUFBWSxJQUFJLFVBQVUsS0FBSyxJQUFJLFVBQVU7QUFDbkQsVUFBSSxZQUFZO0FBQ2hCLFVBQUksT0FBTyxPQUFPLFVBQVUsSUFBSSxFQUFFO0FBQ2xDLFVBQUksWUFBWTtBQUNoQixVQUFJLGVBQWU7QUFDbkIsVUFBSSxTQUFTLFlBQVksZ0JBQVcsZUFBVSxNQUFNLElBQUksTUFBTSxJQUFJLEtBQUssTUFBTSxJQUFJLE1BQU0sSUFBSSxNQUFNLEdBQUc7QUFDcEcsVUFBSSxRQUFRO0FBR1osWUFBTSxTQUFTLGFBQWEsT0FBTztBQUNuQyxZQUFNLFVBQVUsT0FBTyxRQUFRO0FBQy9CLFlBQU0sV0FBVyxPQUFPLE9BQU8sUUFBUTtBQUN2QyxXQUFLLE9BQU8sY0FBYyxFQUFFLEdBQUcsU0FBUyxHQUFHLFFBQVEsR0FBRyxrQkFBa0IsS0FBSyxHQUFHO0FBQ2hGLFdBQUssT0FBTyxlQUFlLEVBQUUsR0FBRyxVQUFVLEdBQUcsUUFBUSxHQUFHLGtCQUFrQixLQUFLLEdBQUc7QUFFbEYsV0FBSyxVQUFVLEtBQUssU0FBUyxRQUFRLFVBQVUsT0FBTyxRQUFRLEdBQUcsT0FBTztBQUN4RSxXQUFLLFVBQVUsS0FBSyxVQUFVLFFBQVEsV0FBVyxPQUFPLE9BQU8sUUFBUSxHQUFHLE9BQU87QUFHakYsVUFBSSxZQUFZLFFBQVE7QUFDeEIsVUFBSSxPQUFPLE9BQU8sVUFBVSxLQUFLLEVBQUU7QUFDbkMsVUFBSSxZQUFZO0FBQ2hCLFVBQUksZUFBZTtBQUNuQixVQUFJLE9BQU8sSUFBSTtBQUViLGNBQU0sUUFBUSxVQUFVLEtBQUs7QUFDN0IsY0FBTSxRQUFRLFVBQVUsS0FBSztBQUM3QixjQUFNLFFBQVEsT0FBTyxPQUFPLE1BQU0sUUFBUTtBQUMxQyxjQUFNLFFBQVEsZ0JBQWdCLE9BQU8sTUFBTSxRQUFRO0FBQ25ELFlBQUksWUFBWTtBQUNoQix3QkFBZ0IsS0FBSyxPQUFPLE9BQU8sT0FBTyxPQUFPLENBQUM7QUFDbEQsWUFBSSxLQUFLO0FBQ1QsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUNoQixZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVksUUFBUTtBQUN4QixZQUFJLFNBQVMsR0FBRyxLQUFLLE1BQU0sSUFBSSxXQUFXLENBQUMsTUFBTSxPQUFPLE9BQU8sS0FBSyxRQUFRLFFBQVEsTUFBTSxHQUFHO0FBQUEsTUFDL0Y7QUFDQSxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxVQUNOLEtBQ0EsSUFDQSxJQUNBLE1BQ0EsV0FDQSxTQUNNO0FBQ04sWUFBTSxNQUFNLEtBQUs7QUFDakIsWUFBTSxZQUFZLElBQUksS0FBSyxVQUFVLElBQUksS0FBSyxVQUFVO0FBQ3hELFlBQU0sU0FBUyxZQUFZLEtBQUssSUFBSSxZQUFZLElBQUksSUFBSSxLQUFLLElBQUksTUFBTTtBQUV2RSxVQUFJLEtBQUs7QUFFVCxVQUFJLGNBQWMsUUFBUTtBQUMxQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLFdBQVcsRUFBRTtBQUN4QixVQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLFVBQUksT0FBTztBQUdYLFVBQUksV0FBVztBQUNiLGNBQU0sUUFBUSxNQUFNLE1BQU0sS0FBSyxJQUFJLFlBQVksSUFBSSxJQUFJLEtBQUs7QUFDNUQsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLElBQUksSUFBSSxLQUFLLFFBQVEsR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzlDLFlBQUksWUFBWSxxQkFBcUIsT0FBTyxRQUFRLElBQUk7QUFDeEQsWUFBSSxLQUFLO0FBQ1QsWUFBSSxjQUFjLFFBQVE7QUFDMUIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksT0FBTztBQUdYLG1CQUFXLFFBQVEsSUFBSSxZQUFZO0FBQ2pDLGdCQUFNLElBQUksS0FBSyxPQUFPLEtBQUs7QUFDM0IsY0FBSSxVQUFVO0FBQ2QsY0FBSSxJQUFJLEtBQUssS0FBSyxHQUFHLEtBQUssS0FBSyxHQUFHLEtBQUssUUFBUSxNQUFNLElBQUksTUFBTSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzdFLGNBQUksWUFBWSx3QkFBd0IsSUFBSSxLQUFLLElBQUk7QUFDckQsY0FBSSxLQUFLO0FBQ1QsY0FBSSxjQUFjLHdCQUF3QixJQUFJLEtBQUssR0FBRztBQUN0RCxjQUFJLFlBQVk7QUFDaEIsY0FBSSxPQUFPO0FBQUEsUUFDYjtBQUFBLE1BQ0YsV0FBVyxJQUFJLEtBQUssZUFBZSxHQUFHO0FBQ3BDLFlBQUksVUFBVTtBQUNkLFlBQUksSUFBSSxJQUFJLElBQUksTUFBTSxJQUFJLElBQUksS0FBSyxnQkFBZ0IsR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3BFLFlBQUksY0FBYyxxQkFBcUIsSUFBSSxLQUFLLFlBQVk7QUFDNUQsWUFBSSxZQUFZO0FBQ2hCLFlBQUksT0FBTztBQUFBLE1BQ2I7QUFHQSxVQUFJLFVBQVUsS0FBSyxRQUFRLEVBQUU7QUFDN0IsVUFBSSxZQUFZLFlBQVksWUFBWSxRQUFRO0FBQ2hELFVBQUksY0FBYyxRQUFRO0FBQzFCLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLElBQUksR0FBRyxHQUFHLFVBQVUsSUFBSSxJQUFJLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDOUMsVUFBSSxLQUFLO0FBQ1QsVUFBSSxPQUFPO0FBR1gsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLElBQUksQ0FBQztBQUNoQixVQUFJLE9BQU8sR0FBRyxDQUFDO0FBQ2YsVUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixVQUFJLE9BQU8sR0FBRyxDQUFDO0FBQ2YsVUFBSSxPQUFPO0FBR1gsVUFBSSxXQUFXO0FBQ2IsWUFBSSxZQUFZLFFBQVE7QUFDeEIsd0JBQWdCLEtBQUssS0FBSyxJQUFJLElBQUksSUFBSSxDQUFDO0FBQ3ZDLFlBQUksS0FBSztBQUNULFlBQUksWUFBWTtBQUNoQixZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxlQUFlO0FBQ25CLFlBQUksU0FBUyxhQUFhLEdBQUcsSUFBSTtBQUFBLE1BQ25DO0FBQ0EsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLElBRVEscUJBQ04sS0FDQSxlQUNBLGVBQ0EsV0FDQSxZQUNBLE1BQ0EsU0FDQSxNQUNBLE1BQ0EsU0FDTTtBQUNOLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFlBQU0sU0FBUyxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksT0FBTyxNQUFNLE9BQU8sTUFBTSxFQUFFLENBQUM7QUFDbEUsWUFBTSxTQUFTLE9BQU8sT0FBTztBQUM3QixZQUFNLFNBQVMsVUFBVSxVQUFVLFVBQVUsSUFBSTtBQUVqRCxVQUFJLEtBQUs7QUFFVCxZQUFNLFlBQVksU0FBUyxLQUFLLElBQUksSUFBSSxhQUFhLEtBQUssU0FBUztBQUNuRSxZQUFNLFlBQVksU0FBUyxLQUFLLElBQUksSUFBSSxhQUFhLEtBQUssU0FBUztBQUNuRSxVQUFJLGNBQWMsUUFBUTtBQUMxQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLGVBQWUsZ0JBQWdCLENBQUM7QUFDM0MsVUFBSSxPQUFPLFdBQVcsU0FBUztBQUMvQixVQUFJLE9BQU87QUFHWCxVQUFJLFVBQVUsUUFBUSxNQUFNO0FBQzVCLFVBQUksT0FBTyxJQUFJLGFBQWE7QUFDNUIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLEdBQUcsR0FBRyxRQUFRLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDcEMsVUFBSSxZQUFZO0FBQ2hCLFVBQUksS0FBSztBQUNULFVBQUksWUFBWSxVQUFVLElBQUk7QUFDOUIsVUFBSSxjQUFjLFFBQVE7QUFDMUIsVUFBSSxPQUFPO0FBQ1gsVUFBSSxZQUFZO0FBQ2hCLFVBQUksY0FBYyxRQUFRO0FBQzFCLFVBQUksT0FBTztBQUdYLFVBQUksY0FBYyxRQUFRO0FBQzFCLFVBQUksWUFBWTtBQUNoQixlQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixjQUFNLElBQUssSUFBSSxLQUFLLEtBQU07QUFDMUIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEdBQUcsQ0FBQztBQUNmLFlBQUksT0FBTyxLQUFLLElBQUksQ0FBQyxLQUFLLFNBQVMsSUFBSSxLQUFLLElBQUksQ0FBQyxLQUFLLFNBQVMsRUFBRTtBQUNqRSxZQUFJLE9BQU87QUFBQSxNQUNiO0FBRUEsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLEdBQUcsR0FBRyxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDL0IsVUFBSSxZQUFZLFFBQVE7QUFDeEIsVUFBSSxLQUFLO0FBQ1QsVUFBSSxRQUFRO0FBR1osVUFBSSxLQUFLO0FBQ1QsVUFBSSxZQUFZLFFBQVE7QUFDeEIsVUFBSSxPQUFPLE9BQU8sVUFBVSxJQUFJLEVBQUU7QUFDbEMsVUFBSSxZQUFZO0FBQ2hCLFVBQUksZUFBZTtBQUNuQixVQUFJLFNBQVMsaUJBQWlCLFFBQVEsU0FBUyxTQUFTLENBQUM7QUFDekQsWUFBTSxXQUFXLElBQUksWUFBWSxLQUFLLE1BQU0sSUFBSSxVQUFVLE9BQU8sSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sSUFBSSxnQkFBZ0IsQ0FBQztBQUNqSCxVQUFJLFlBQVksUUFBUTtBQUN4QixVQUFJLE9BQU8sT0FBTyxVQUFVLEtBQUssRUFBRTtBQUNuQyxVQUFJLFNBQVMsR0FBRyxRQUFRLE1BQU0sUUFBUSxTQUFTLFVBQVUsVUFBVSxLQUFLLEdBQUc7QUFHM0UsWUFBTSxTQUFTLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxPQUFPLEdBQUcsR0FBRyxDQUFDO0FBQ25ELFlBQU0sY0FBYyxTQUFTLFVBQVUsVUFBVSxLQUFLO0FBQ3RELFlBQU0sY0FBYyxLQUFLLElBQUksSUFBSSxhQUFhLEtBQUssV0FBVztBQUM5RCxZQUFNLFNBQVMsS0FBSyxJQUFJLGFBQWEsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLE9BQU8sS0FBSyxFQUFFLENBQUMsQ0FBQztBQUMzRSxZQUFNLFNBQVMsU0FBUyxTQUFTO0FBQ2pDLFlBQU0sU0FBUyxLQUFLLElBQUksYUFBYSxhQUFhLFNBQVMsRUFBRTtBQUc3RCxVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sWUFBWSxJQUFJLGFBQWEsRUFBRTtBQUMxQyxVQUFJLE9BQU8sUUFBUSxhQUFhLEVBQUU7QUFDbEMsVUFBSSxjQUFjLElBQUksZUFBZSxRQUFRLFFBQVE7QUFDckQsVUFBSSxZQUFZLElBQUksZUFBZSxJQUFJO0FBQ3ZDLFVBQUksT0FBTztBQUdYLFVBQUksSUFBSSxjQUFjO0FBQ3BCLGNBQU0sU0FBUyxLQUFLLFlBQVksSUFBSSxTQUFTLEdBQUcsSUFBSSxjQUFjO0FBQ2xFLFlBQUksVUFBVTtBQUNkLFlBQUksSUFBSSxRQUFRLGFBQWEsSUFBSSxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDbEQsWUFBSSxZQUFZLFFBQVE7QUFDeEIsWUFBSSxLQUFLO0FBQUEsTUFDWDtBQUdBLFVBQUksWUFBWSxJQUFJLGVBQWUsWUFBWTtBQUMvQyxVQUFJLGNBQWMsSUFBSSxlQUFlLFFBQVEsUUFBUTtBQUNyRCxVQUFJLFlBQVk7QUFDaEIsc0JBQWdCLEtBQUssUUFBUSxRQUFRLFFBQVEsUUFBUSxDQUFDO0FBQ3RELFVBQUksS0FBSztBQUNULFVBQUksT0FBTztBQUdYLFVBQUksY0FBYyxJQUFJLGVBQWUsUUFBUSxRQUFRO0FBQ3JELFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxZQUFNLFNBQVMsU0FBUztBQUN4QixZQUFNLFNBQVMsU0FBUyxTQUFTO0FBQ2pDLFlBQU0sU0FBUyxTQUFTO0FBQ3hCLFlBQU0sU0FBUyxTQUFTLE1BQU07QUFDOUIsVUFBSSxPQUFPLFFBQVEsTUFBTTtBQUN6QixVQUFJLE9BQU8sUUFBUSxNQUFNO0FBQ3pCLFVBQUksT0FBTyxRQUFRLFNBQVMsS0FBSztBQUNqQyxVQUFJLE9BQU8sUUFBUSxTQUFTLEtBQUs7QUFDakMsVUFBSSxPQUFPLFFBQVEsU0FBUyxRQUFRLENBQUM7QUFDckMsVUFBSSxPQUFPLFFBQVEsU0FBUyxRQUFRLENBQUM7QUFDckMsVUFBSSxPQUFPO0FBR1gsVUFBSSxZQUFZLElBQUksZUFBZSxZQUFZLFFBQVE7QUFDdkQsVUFBSSxPQUFPLE9BQU8sVUFBVSxJQUFJLENBQUM7QUFDakMsVUFBSSxZQUFZO0FBQ2hCLFVBQUksZUFBZTtBQUNuQixVQUFJLFNBQVMsSUFBSSxlQUFlLGtCQUFrQixjQUFjLFNBQVMsU0FBUyxLQUFLLFNBQVMsQ0FBQztBQUNqRyxVQUFJLGVBQWU7QUFDbkIsWUFBTSxPQUFPLElBQUksWUFBWSxLQUFLLE1BQU0sSUFBSSxVQUFVLFVBQVUsSUFBSTtBQUNwRSxVQUFJO0FBQUEsUUFDRixJQUFJLGVBQWUsSUFBSSxJQUFJLFlBQVk7QUFBQSxRQUN2QyxTQUFTLFNBQVM7QUFBQSxRQUNsQixTQUFTLFNBQVM7QUFBQSxNQUNwQjtBQUNBLFVBQUksUUFBUTtBQUFBLElBQ2Q7QUFBQSxJQUVRLGNBQ04sS0FDQSxNQUNNO0FBQ04sWUFBTSxNQUFNLEtBQUs7QUFDakIsWUFBTSxVQUFVLEtBQUssSUFBSSxPQUFPLEtBQUssSUFBSTtBQUN6QyxZQUFNLFVBQVUsVUFBVSxLQUFLO0FBQy9CLFlBQU0sV0FBVyxVQUFVLEtBQUs7QUFDaEMsWUFBTSxTQUFTLFVBQVUsS0FBSztBQUM5QixZQUFNLFlBQVksVUFBVSxLQUFLO0FBRWpDLFlBQU0sUUFBUSxLQUFLLElBQUk7QUFDdkIsWUFBTSxRQUFRLEtBQUssSUFBSTtBQUN2QixZQUFNLFFBQVEsS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLFVBQVUsUUFBUTtBQUN2RCxZQUFNLFFBQVEsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLFNBQVMsU0FBUztBQUN0RCxXQUFLLE9BQU8sU0FBUyxFQUFFLEdBQUcsT0FBTyxHQUFHLE9BQU8sR0FBRyxPQUFPLEdBQUcsTUFBTTtBQUU5RCxZQUFNLFVBQVUsSUFBSSxXQUFXO0FBQy9CLFlBQU0sTUFBTSxDQUFDLE1BQWMsUUFBUyxJQUFJLFFBQVEsV0FBWTtBQUM1RCxZQUFNLE1BQU0sQ0FBQyxNQUFjLFFBQVEsUUFBUyxJQUFJLFFBQVEsV0FBWTtBQUVwRSxVQUFJLEtBQUs7QUFFVCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxTQUFTLE9BQU8sT0FBTyxPQUFPLEtBQUs7QUFHdkMsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixZQUFNLFNBQVM7QUFDZixZQUFNLFNBQVM7QUFDZixVQUFJLFlBQVksUUFBUTtBQUN4QixVQUFJLE9BQU8sT0FBTyxVQUFVLElBQUksRUFBRTtBQUVsQyxlQUFTLElBQUksR0FBRyxLQUFLLFFBQVEsS0FBSztBQUNoQyxjQUFNLE9BQVEsUUFBUSxXQUFXLElBQUs7QUFDdEMsY0FBTSxLQUFLLElBQUksSUFBSTtBQUNuQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sSUFBSSxLQUFLO0FBQ3BCLFlBQUksT0FBTyxJQUFJLFFBQVEsS0FBSztBQUM1QixZQUFJLE9BQU87QUFFWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxlQUFlO0FBQ25CLFlBQUksU0FBUyxLQUFLLFFBQVEsQ0FBQyxHQUFHLElBQUksUUFBUSxRQUFRLENBQUM7QUFBQSxNQUNyRDtBQUVBLGVBQVMsSUFBSSxHQUFHLEtBQUssUUFBUSxLQUFLO0FBQ2hDLGNBQU0sT0FBUSxRQUFRLFdBQVcsSUFBSztBQUN0QyxjQUFNLEtBQUssSUFBSSxJQUFJO0FBQ25CLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxPQUFPLEVBQUU7QUFDcEIsWUFBSSxPQUFPLFFBQVEsT0FBTyxFQUFFO0FBQzVCLFlBQUksT0FBTztBQUVYLFlBQUksWUFBWTtBQUNoQixZQUFJLGVBQWU7QUFDbkIsWUFBSSxTQUFTLEdBQUcsS0FBSyxNQUFNLElBQUksQ0FBQyxJQUFJLFFBQVEsR0FBRyxFQUFFO0FBQUEsTUFDbkQ7QUFHQSxVQUFJLGNBQWMsUUFBUTtBQUMxQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLE9BQU8sS0FBSztBQUN2QixVQUFJLE9BQU8sT0FBTyxRQUFRLEtBQUs7QUFDL0IsVUFBSSxPQUFPLFFBQVEsT0FBTyxRQUFRLEtBQUs7QUFDdkMsVUFBSSxPQUFPO0FBR1gsVUFBSSxZQUFZLFFBQVE7QUFDeEIsVUFBSSxPQUFPLE9BQU8sVUFBVSxJQUFJLEVBQUU7QUFDbEMsVUFBSSxZQUFZO0FBQ2hCLFVBQUksZUFBZTtBQUNuQixVQUFJLFNBQVMsZ0JBQWdCLFFBQVEsUUFBUSxLQUFLLEtBQUssSUFBSSxLQUFLLElBQUksQ0FBQztBQUVyRSxVQUFJLEtBQUs7QUFDVCxVQUFJLFVBQVUsS0FBSyxJQUFJLElBQUksUUFBUSxRQUFRLEdBQUc7QUFDOUMsVUFBSSxPQUFPLENBQUMsS0FBSyxLQUFLLENBQUM7QUFDdkIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksZUFBZTtBQUNuQixVQUFJLFNBQVMsb0JBQW9CLEdBQUcsQ0FBQztBQUNyQyxVQUFJLFFBQVE7QUFHWixZQUFNLFlBQXdDLENBQUM7QUFDL0MsZUFBUyxLQUFLLEdBQXVCLEtBQUssR0FBRyxLQUFNLEtBQUssR0FBd0I7QUFDOUUsWUFBSSxLQUFLO0FBQ1QsWUFBSSxjQUFjLFdBQVcsRUFBRSxFQUFFO0FBQ2pDLFlBQUksY0FBYyxPQUFPLElBQUksUUFBUSxPQUFPO0FBQzVDLFlBQUksWUFBWSxPQUFPLElBQUksUUFBUSxNQUFNO0FBQ3pDLFlBQUksWUFBWSxDQUFDLEdBQUcsQ0FBQyxDQUFDO0FBQ3RCLFlBQUksVUFBVTtBQUNkLGNBQU0sVUFBVTtBQUNoQixpQkFBUyxJQUFJLEdBQUcsS0FBSyxTQUFTLEtBQUs7QUFDakMsZ0JBQU0sS0FBSyxJQUFJLGlCQUFpQixJQUFJLElBQUksT0FBTztBQUMvQyxnQkFBTSxLQUFLLElBQUksR0FBRyxDQUFDO0FBQ25CLGdCQUFNLEtBQUssSUFBSSxHQUFHLENBQUM7QUFDbkIsY0FBSSxNQUFNLEVBQUcsS0FBSSxPQUFPLElBQUksRUFBRTtBQUFBLGNBQ3pCLEtBQUksT0FBTyxJQUFJLEVBQUU7QUFDdEIsY0FBSSxJQUFJLFFBQVMsV0FBVSxLQUFLLEVBQUUsR0FBRyxJQUFJLEdBQUcsR0FBRyxDQUFDO0FBQUEsUUFDbEQ7QUFDQSxZQUFJLE9BQU87QUFDWCxZQUFJLFFBQVE7QUFBQSxNQUNkO0FBR0EsVUFBSSxVQUFVLFNBQVMsR0FBRztBQUN4QixZQUFJLEtBQUs7QUFDVCxZQUFJLFVBQVU7QUFDZCxrQkFBVSxRQUFRLENBQUMsSUFBSSxRQUFRO0FBQzdCLGNBQUksUUFBUSxFQUFHLEtBQUksT0FBTyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQUEsY0FDL0IsS0FBSSxPQUFPLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFBQSxRQUM1QixDQUFDO0FBQ0QsWUFBSSxVQUFVO0FBQ2QsWUFBSSxZQUFZO0FBQ2hCLFlBQUksS0FBSztBQUNULFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFHQSxVQUFJLElBQUksa0JBQWtCLFNBQVMsR0FBRztBQUNwQyxhQUFLLGlCQUFpQixJQUFJLG1CQUFtQixLQUFLLEtBQUssSUFBSSxzQkFBc0IsSUFBSSxPQUFPLElBQUk7QUFBQSxNQUNsRztBQUdBLFVBQUksSUFBSSxXQUFXLFNBQVMsR0FBRztBQUM3QixZQUFJLEtBQUs7QUFDVCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxXQUFXO0FBQ2YsWUFBSSxVQUFVO0FBQ2QsaUJBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxXQUFXLFFBQVEsS0FBSztBQUM5QyxnQkFBTSxJQUFJLElBQUksV0FBVyxJQUFJLENBQUM7QUFDOUIsZ0JBQU0sSUFBSSxJQUFJLFdBQVcsQ0FBQztBQUMxQixjQUFJLGNBQWMsV0FBVyxFQUFFLEtBQUssRUFBRTtBQUN0QyxjQUFJLFVBQVU7QUFDZCxjQUFJLE9BQU8sSUFBSSxFQUFFLENBQUMsR0FBRyxJQUFJLEVBQUUsQ0FBQyxDQUFDO0FBQzdCLGNBQUksT0FBTyxJQUFJLEVBQUUsQ0FBQyxHQUFHLElBQUksRUFBRSxDQUFDLENBQUM7QUFDN0IsY0FBSSxPQUFPO0FBQUEsUUFDYjtBQUNBLFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFHQSxZQUFNLFlBQVk7QUFBQSxRQUNoQixFQUFFLE9BQU8sS0FBSyxHQUFHLFFBQVEsSUFBSSxHQUFHLFFBQVEsR0FBRztBQUFBLFFBQzNDLEVBQUUsT0FBTyxLQUFLLEdBQUcsUUFBUSxJQUFJLEdBQUcsUUFBUSxHQUFHO0FBQUEsUUFDM0MsRUFBRSxPQUFPLEtBQUssR0FBRyxRQUFRLElBQUksR0FBRyxRQUFRLEdBQUc7QUFBQSxRQUMzQyxFQUFFLE9BQU8sS0FBSyxHQUFHLFFBQVEsSUFBSSxHQUFHLFFBQVEsR0FBRztBQUFBLE1BQzdDO0FBQ0EsaUJBQVcsTUFBTSxXQUFXO0FBQzFCLGNBQU0sS0FBSyxJQUFJLEdBQUcsQ0FBQztBQUNuQixjQUFNLEtBQUssSUFBSSxHQUFHLENBQUM7QUFDbkIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLElBQUksSUFBSSxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDakMsWUFBSSxZQUFZO0FBQ2hCLFlBQUksS0FBSztBQUNULFlBQUksY0FBYyxRQUFRO0FBQzFCLFlBQUksWUFBWTtBQUNoQixZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVksUUFBUTtBQUN4QixZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxlQUFlO0FBQ25CLFlBQUksU0FBUyxHQUFHLE9BQU8sSUFBSSxLQUFLLEdBQUc7QUFBQSxNQUNyQztBQUdBLFlBQU0sV0FBVyxRQUFRLEtBQUssUUFBUSxLQUFLLFFBQVEsS0FBSyxRQUFRLE1BQU07QUFDdEUsWUFBTSxXQUFXLFFBQVEsS0FBSyxRQUFRLEtBQUssUUFBUSxLQUFLLFFBQVEsTUFBTTtBQUN0RSxZQUFNLFVBQVUsSUFBSSxPQUFPO0FBQzNCLFlBQU0sVUFBVSxJQUFJLE9BQU87QUFDM0IsVUFBSSxLQUFLO0FBQ1QsVUFBSSxZQUFZO0FBQ2hCLFlBQU0sUUFBUSxVQUFVLEtBQUs7QUFDN0IsWUFBTSxRQUFRLFVBQVUsS0FBSztBQUM3QixzQkFBZ0IsS0FBSyxVQUFVLFFBQVEsR0FBRyxVQUFVLFFBQVEsR0FBRyxPQUFPLE9BQU8sQ0FBQztBQUM5RSxVQUFJLEtBQUs7QUFDVCxVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksT0FBTztBQUNYLFVBQUksWUFBWTtBQUNoQixVQUFJLE9BQU8sT0FBTyxVQUFVLElBQUksRUFBRTtBQUNsQyxVQUFJLFlBQVk7QUFDaEIsVUFBSSxlQUFlO0FBQ25CLFlBQU0sVUFBVSxJQUFJLFlBQVksS0FBSyxNQUFNLElBQUksVUFBVSxPQUFPLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLElBQUksZ0JBQWdCLENBQUM7QUFDaEgsVUFBSSxTQUFTLE9BQU8sT0FBTyxNQUFNLFNBQVMsVUFBVSxHQUFHO0FBQ3ZELFVBQUksUUFBUTtBQUdaLFlBQU0sT0FBTyxJQUFJLElBQUksTUFBTTtBQUMzQixZQUFNLE9BQU8sSUFBSSxJQUFJLFFBQVE7QUFDN0IsV0FBSyxPQUFPLFFBQVEsRUFBRSxHQUFHLE1BQU0sR0FBRyxNQUFNLEdBQUcsR0FBRztBQUc5QyxVQUFJLElBQUksZ0JBQWdCLE9BQU87QUFDN0IsY0FBTSxTQUFTLElBQUksSUFBSSxhQUFhO0FBQ3BDLFlBQUksS0FBSztBQUNULFlBQUksY0FBYyxRQUFRO0FBQzFCLFlBQUksWUFBWTtBQUNoQixZQUFJLFlBQVksQ0FBQyxHQUFHLENBQUMsQ0FBQztBQUN0QixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sTUFBTSxNQUFNO0FBQ3ZCLFlBQUksT0FBTyxNQUFNLElBQUk7QUFDckIsWUFBSSxPQUFPO0FBQ1gsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUdBLFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxNQUFNLE1BQU0sSUFBSSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3RDLFVBQUksWUFBWSxHQUFHLFdBQVcsSUFBSSxLQUFLLEVBQUUsS0FBSztBQUM5QyxVQUFJLEtBQUs7QUFHVCxVQUFJLFVBQVU7QUFDZCxVQUFJLElBQUksTUFBTSxNQUFNLEtBQUssR0FBRyxLQUFLLEtBQUssQ0FBQztBQUN2QyxVQUFJLFlBQVksSUFBSSxLQUFLLFNBQVMsUUFBUSxXQUFXLFdBQVcsSUFBSSxLQUFLLEVBQUU7QUFDM0UsVUFBSSxLQUFLO0FBQ1QsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLE9BQU87QUFHWCxZQUFNLFNBQVMsVUFBVSxNQUFNO0FBQy9CLFlBQU0sU0FBUyxVQUFVLEtBQUs7QUFDOUIsWUFBTSxLQUFLLFFBQVEsUUFBUSxTQUFTO0FBQ3BDLFlBQU0sS0FBSyxRQUFRO0FBQ25CLFVBQUksWUFBWTtBQUNoQixzQkFBZ0IsS0FBSyxJQUFJLElBQUksUUFBUSxRQUFRLENBQUM7QUFDOUMsVUFBSSxLQUFLO0FBQ1QsVUFBSSxjQUFjLFFBQVE7QUFDMUIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksT0FBTztBQUVYLFVBQUksWUFBWSxRQUFRO0FBQ3hCLFVBQUksT0FBTyxPQUFPLFVBQVUsSUFBSSxFQUFFO0FBQ2xDLFVBQUksWUFBWTtBQUNoQixVQUFJLGVBQWU7QUFDbkIsVUFBSSxTQUFTLE1BQU0sS0FBSyxNQUFNLElBQUksUUFBUSxDQUFDLFFBQVEsS0FBSyxHQUFHLEtBQUssQ0FBQztBQUNqRSxVQUFJLFNBQVMsTUFBTSxJQUFJLE9BQU8sUUFBUSxDQUFDLENBQUMsTUFBTSxLQUFLLEdBQUcsTUFBTSxVQUFVLEtBQUssR0FBRztBQUU5RSxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxpQkFDTixRQUNBLEtBQ0EsS0FDQSxPQUNNO0FBQ04sWUFBTSxNQUFNLEtBQUs7QUFDakIsVUFBSSxLQUFLO0FBQ1QsVUFBSSxVQUFVO0FBQ2QsYUFBTyxRQUFRLENBQUMsSUFBSSxRQUFRO0FBQzFCLGNBQU0sS0FBSyxJQUFJLEdBQUcsQ0FBQztBQUNuQixjQUFNLEtBQUssSUFBSSxHQUFHLENBQUM7QUFDbkIsWUFBSSxRQUFRLEVBQUcsS0FBSSxPQUFPLElBQUksRUFBRTtBQUFBLFlBQzNCLEtBQUksT0FBTyxJQUFJLEVBQUU7QUFBQSxNQUN4QixDQUFDO0FBQ0QsVUFBSSxVQUFVO0FBQ2QsVUFBSSxZQUFZLHNCQUFzQixLQUFLO0FBQzNDLFVBQUksS0FBSztBQUNULFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxPQUFPO0FBQ1gsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLEVBQ0Y7OztBQ3QvQkEsTUFBTSxxQkFBTixNQUF5QjtBQUFBLElBQ2Y7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBLFNBQXFCO0FBQUEsSUFDckIsT0FBaUI7QUFBQSxJQUNqQixTQUFTO0FBQUEsSUFDVCxRQUFRO0FBQUEsSUFDUixnQkFBZ0I7QUFBQTtBQUFBLElBR2hCLGVBQWU7QUFBQSxJQUNmLGVBQWU7QUFBQSxJQUNmLGVBQWU7QUFBQSxJQUNmLGVBQWU7QUFBQTtBQUFBLElBR2YsaUJBQWlCO0FBQUEsSUFDakIsbUJBQW1CO0FBQUEsSUFDbkIsZUFBZTtBQUFBLElBQ2Ysa0JBQWtCO0FBQUEsSUFDbEIsV0FBVyxvQkFBSSxJQUFZO0FBQUEsSUFDM0IsaUJBQWlCO0FBQUEsSUFDakIsYUFBYTtBQUFBO0FBQUEsSUFHYjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUE7QUFBQSxJQUdBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBO0FBQUEsSUFHQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRVIsY0FBYztBQUNaLFdBQUssU0FBUyxTQUFTLGVBQWUsWUFBWTtBQUNsRCxXQUFLLFdBQVcsSUFBSSxZQUFZLEtBQUssTUFBTTtBQUMzQyxXQUFLLE1BQU0sSUFBSSxnQkFBZ0I7QUFDL0IsV0FBSyxRQUFRLElBQUksU0FBUztBQUMxQixXQUFLLGtCQUFrQixPQUFPLGFBQWEsbUJBQW1CLEVBQUUsV0FBVztBQUUzRSxXQUFLLFFBQVE7QUFDYixXQUFLLG9CQUFvQjtBQUN6QixXQUFLLFdBQVc7QUFDaEIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxxQkFBcUI7QUFHMUIsV0FBSyxLQUFLLE1BQU0sS0FBSztBQUdyQixZQUFNLFdBQVcsTUFBTSxLQUFLLGFBQWE7QUFDekMsZUFBUztBQUNULGVBQVMsT0FBTyxNQUFNLEtBQUssUUFBUTtBQUduQyxXQUFLLGdCQUFnQixZQUFZLElBQUk7QUFDckMsV0FBSyxRQUFRLHNCQUFzQixDQUFDLE9BQU8sS0FBSyxLQUFLLEVBQUUsQ0FBQztBQUFBLElBQzFEO0FBQUEsSUFFUSxVQUFnQjtBQUN0QixXQUFLLFNBQVMsU0FBUyxlQUFlLFNBQVM7QUFDL0MsV0FBSyxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQ3ZELFdBQUssZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUMzRCxXQUFLLGdCQUFnQixTQUFTLGVBQWUsZ0JBQWdCO0FBQzdELFdBQUssZ0JBQWdCLFNBQVMsZUFBZSxnQkFBZ0I7QUFDN0QsV0FBSyxVQUFVLFNBQVMsZUFBZSxXQUFXO0FBRWxELFdBQUssWUFBWSxTQUFTLGVBQWUsWUFBWTtBQUNyRCxXQUFLLGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFDdkQsV0FBSyxlQUFlLFNBQVMsZUFBZSxnQkFBZ0I7QUFDNUQsV0FBSyxlQUFlLFNBQVMsZUFBZSxnQkFBZ0I7QUFDNUQsV0FBSyxjQUFjLFNBQVMsZUFBZSxlQUFlO0FBQzFELFdBQUssWUFBWSxTQUFTLGVBQWUsWUFBWTtBQUNyRCxXQUFLLFlBQVksU0FBUyxlQUFlLFlBQVk7QUFFckQsV0FBSyxhQUFhLFNBQVMsZUFBZSxjQUFjO0FBQ3hELFdBQUssY0FBYyxTQUFTLGVBQWUsZUFBZTtBQUMxRCxXQUFLLFVBQVUsU0FBUyxlQUFlLFdBQVc7QUFDbEQsV0FBSyxXQUFXLFNBQVMsZUFBZSxZQUFZO0FBRXBELFdBQUssV0FBVyxTQUFTLGVBQWUsV0FBVztBQUNuRCxXQUFLLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFDakQsV0FBSyxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBQ2pELFdBQUssV0FBVyxTQUFTLGVBQWUsV0FBVztBQUNuRCxXQUFLLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFDakQsV0FBSyxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBRXpELFdBQUssV0FBVyxTQUFTLGVBQWUsV0FBVztBQUNuRCxXQUFLLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFDakQsV0FBSyxhQUFhLFNBQVMsZUFBZSxjQUFjO0FBQ3hELFdBQUssY0FBYyxTQUFTLGVBQWUsZUFBZTtBQUMxRCxXQUFLLGFBQWEsU0FBUyxlQUFlLGNBQWM7QUFDeEQsV0FBSyxTQUFTLFNBQVMsZUFBZSxTQUFTO0FBQy9DLFdBQUssU0FBUyxTQUFTLGVBQWUsU0FBUztBQUFBLElBQ2pEO0FBQUEsSUFFUSxzQkFBNEI7QUFDbEMsV0FBSyxJQUFJLGdCQUFnQixDQUFDLGFBQStCO0FBQ3ZELFlBQUksS0FBSyxXQUFXLFdBQVc7QUFDN0IsZUFBSyxNQUFNLGVBQWUsUUFBUTtBQUFBLFFBQ3BDO0FBQUEsTUFDRjtBQUVBLFdBQUssSUFBSSxrQkFBa0IsTUFBTTtBQUMvQixZQUFJLEtBQUssV0FBVyxXQUFXO0FBQzdCLGVBQUssTUFBTSxnQkFBZ0I7QUFDM0IsZUFBSyxVQUFVLHFFQUFxRTtBQUFBLFFBQ3RGO0FBQUEsTUFDRjtBQUVBLFdBQUssSUFBSSxrQkFBa0IsQ0FBQyxZQUEwQjtBQUNwRCxZQUFJLEtBQUssV0FBVyxVQUFXO0FBQy9CLGFBQUssTUFBTSxrQkFBa0I7QUFDN0IsYUFBSyxvQkFBb0IsT0FBTztBQUFBLE1BQ2xDO0FBQUEsSUFDRjtBQUFBLElBRVEsYUFBbUI7QUFDekIsYUFBTyxpQkFBaUIsVUFBVSxNQUFNLEtBQUssYUFBYSxDQUFDO0FBRzNELGVBQVMsZUFBZSxvQkFBb0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQzdFLGFBQUssTUFBTSxrQkFBa0I7QUFDN0IsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSyxTQUFTLFVBQVU7QUFBQSxNQUMxQixDQUFDO0FBQ0QsZUFBUyxlQUFlLG1CQUFtQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDNUUsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixhQUFLLE1BQU0sVUFBVTtBQUNyQixhQUFLLFNBQVMsU0FBUztBQUFBLE1BQ3pCLENBQUM7QUFHRCxXQUFLLE9BQU8saUJBQWlCLFNBQVMsTUFBTTtBQUMxQyxhQUFLLE1BQU0sa0JBQWtCO0FBQzdCLGFBQUssTUFBTSxVQUFVO0FBQ3JCLGFBQUssZ0JBQWdCO0FBQUEsTUFDdkIsQ0FBQztBQUNELFdBQUssWUFBWSxpQkFBaUIsU0FBUyxNQUFNO0FBQy9DLGFBQUssTUFBTSxrQkFBa0I7QUFDN0IsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSyxlQUFlLElBQUk7QUFBQSxNQUMxQixDQUFDO0FBQ0QsZUFBUyxlQUFlLG9CQUFvQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDN0UsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSyxlQUFlLEtBQUs7QUFBQSxNQUMzQixDQUFDO0FBR0QsV0FBSyxRQUFRLGlCQUFpQixTQUFTLE1BQU07QUFDM0MsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixjQUFNLFFBQVEsS0FBSyxNQUFNLFdBQVc7QUFDcEMsYUFBSyxRQUFRLGNBQWMsUUFBUSxVQUFVO0FBQzdDLGFBQUssUUFBUSxVQUFVLE9BQU8sWUFBWSxLQUFLO0FBQUEsTUFDakQsQ0FBQztBQUdELFdBQUssV0FBVyxpQkFBaUIsU0FBUyxNQUFNO0FBQzlDLGFBQUssTUFBTSxrQkFBa0I7QUFDN0IsY0FBTSxNQUFNLE9BQU8sS0FBSyxXQUFXLEtBQUs7QUFDeEMsY0FBTSxPQUFPLEtBQUssSUFBSSxLQUFLLElBQUksT0FBTyxNQUFNLEdBQUc7QUFDL0MsYUFBSyxJQUFJLGdCQUFnQixLQUFLLElBQUk7QUFDbEMsYUFBSyxZQUFZLFFBQVEsT0FBTyxLQUFLLElBQUksS0FBSztBQUM5QyxhQUFLLFFBQVE7QUFBQSxNQUNmLENBQUM7QUFFRCxXQUFLLFlBQVksaUJBQWlCLFNBQVMsTUFBTTtBQUMvQyxhQUFLLE1BQU0sa0JBQWtCO0FBQzdCLGNBQU0sT0FBTyxPQUFPLEtBQUssWUFBWSxLQUFLO0FBQzFDLGNBQU0sTUFBTSxLQUFLLElBQUksS0FBSyxJQUFJLE1BQU0sT0FBTyxHQUFHO0FBQzlDLGFBQUssSUFBSSxnQkFBZ0IsS0FBSyxJQUFJO0FBQ2xDLGFBQUssV0FBVyxRQUFRLE9BQU8sS0FBSyxJQUFJLElBQUk7QUFDNUMsYUFBSyxRQUFRO0FBQUEsTUFDZixDQUFDO0FBR0QsWUFBTSxhQUFhLENBQUMsTUFBYTtBQUMvQixVQUFFLGVBQWU7QUFDakIsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixhQUFLLGlCQUFpQjtBQUN0QixhQUFLLFNBQVMsVUFBVSxJQUFJLFdBQVc7QUFDdkMsYUFBSyxxQkFBcUI7QUFBQSxNQUM1QjtBQUNBLFlBQU0sWUFBWSxNQUFNO0FBQ3RCLGFBQUssaUJBQWlCO0FBQ3RCLGFBQUssU0FBUyxVQUFVLE9BQU8sV0FBVztBQUFBLE1BQzVDO0FBQ0EsV0FBSyxTQUFTLGlCQUFpQixlQUFlLFVBQVU7QUFDeEQsYUFBTyxpQkFBaUIsYUFBYSxTQUFTO0FBQzlDLGFBQU8saUJBQWlCLGlCQUFpQixTQUFTO0FBR2xELFdBQUssUUFBUSxpQkFBaUIsU0FBUyxNQUFNO0FBQzNDLGFBQUssTUFBTSxrQkFBa0I7QUFDN0IsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSyxJQUFJLFlBQVksQ0FBQyxLQUFLLElBQUk7QUFDL0IsYUFBSyxRQUFRO0FBQUEsTUFDZixDQUFDO0FBR0QsV0FBSyxRQUFRLGlCQUFpQixTQUFTLE1BQU07QUFDM0MsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixhQUFLLFlBQVk7QUFBQSxNQUNuQixDQUFDO0FBR0QsV0FBSyxTQUFTLGlCQUFpQixTQUFTLE1BQU07QUFDNUMsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixhQUFLLE1BQU0sVUFBVTtBQUNyQixhQUFLLElBQUksZUFBZSxDQUFDLEtBQUssSUFBSTtBQUNsQyxhQUFLO0FBQUEsVUFDSCxLQUFLLElBQUksZUFDTCwrREFDQTtBQUFBLFFBQ047QUFDQSxhQUFLLFFBQVE7QUFBQSxNQUNmLENBQUM7QUFHRCxXQUFLLE9BQU8saUJBQWlCLGVBQWUsQ0FBQyxNQUFNLEtBQUssb0JBQW9CLENBQUMsQ0FBQztBQUM5RSxhQUFPLGlCQUFpQixlQUFlLENBQUMsTUFBTSxLQUFLLG9CQUFvQixDQUFDLENBQUM7QUFDekUsYUFBTyxpQkFBaUIsYUFBYSxNQUFNO0FBQ3pDLGFBQUssbUJBQW1CO0FBQ3hCLGFBQUssZUFBZTtBQUFBLE1BQ3RCLENBQUM7QUFHRCxhQUFPLGlCQUFpQixXQUFXLENBQUMsTUFBTTtBQUN4QyxZQUFJLEVBQUUsU0FBUyxXQUFXLEVBQUUsU0FBUyxjQUFjO0FBQ2pELGNBQUksS0FBSyxXQUFXLFNBQVM7QUFDM0IsY0FBRSxlQUFlO0FBQ2pCLGlCQUFLLE1BQU0sa0JBQWtCO0FBQzdCLGlCQUFLLFNBQVMsVUFBVTtBQUN4QjtBQUFBLFVBQ0Y7QUFDQSxjQUFJLEtBQUssY0FBYztBQUNyQixjQUFFLGVBQWU7QUFDakIsaUJBQUssZ0JBQWdCO0FBQ3JCO0FBQUEsVUFDRjtBQUNBLGNBQUksS0FBSyxjQUFjO0FBQ3JCLGNBQUUsZUFBZTtBQUNqQixpQkFBSyxlQUFlLEtBQUs7QUFDekI7QUFBQSxVQUNGO0FBQ0EsWUFBRSxlQUFlO0FBQ2pCLGVBQUssTUFBTSxrQkFBa0I7QUFDN0IsZUFBSyxTQUFTLElBQUksRUFBRSxJQUFJO0FBQ3hCLGVBQUsscUJBQXFCO0FBQUEsUUFDNUIsV0FBVyxFQUFFLFNBQVMsVUFBVSxLQUFLLFdBQVcsYUFBYSxDQUFDLEtBQUssY0FBYztBQUMvRSxlQUFLLE1BQU0sa0JBQWtCO0FBQzdCLGVBQUssWUFBWTtBQUFBLFFBQ25CLFdBQVcsRUFBRSxTQUFTLFVBQVUsS0FBSyxXQUFXLGFBQWEsQ0FBQyxLQUFLLGNBQWM7QUFDL0UsZUFBSyxNQUFNLGtCQUFrQjtBQUM3QixlQUFLLElBQUksZUFBZSxDQUFDLEtBQUssSUFBSTtBQUNsQyxlQUFLLE1BQU0sVUFBVTtBQUNyQixlQUFLLFFBQVE7QUFBQSxRQUNmLFdBQVcsRUFBRSxTQUFTLFlBQVksS0FBSyxjQUFjO0FBQ25ELGVBQUssZUFBZSxLQUFLO0FBQUEsUUFDM0I7QUFBQSxNQUNGLENBQUM7QUFFRCxhQUFPLGlCQUFpQixTQUFTLENBQUMsTUFBTTtBQUN0QyxhQUFLLFNBQVMsT0FBTyxFQUFFLElBQUk7QUFBQSxNQUM3QixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsb0JBQW9CLEdBQXVCO0FBQ2pELFVBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxnQkFBZ0IsS0FBSyxhQUFjO0FBQ3pFLFdBQUssTUFBTSxrQkFBa0I7QUFDN0IsWUFBTSxPQUFPLEtBQUssT0FBTyxzQkFBc0I7QUFDL0MsWUFBTSxJQUFJLEVBQUUsVUFBVSxLQUFLO0FBQzNCLFlBQU0sSUFBSSxFQUFFLFVBQVUsS0FBSztBQUMzQixZQUFNLElBQUksS0FBSyxTQUFTO0FBR3hCLFVBQUksS0FBSyxJQUFJLEtBQUssUUFBUTtBQUN4QixjQUFNLE9BQU8sS0FBSyxJQUFJLEtBQUssVUFBVSxXQUFXLEVBQUUsY0FBYyxFQUFFO0FBQ2xFLFlBQUksS0FBSyxNQUFNLElBQUksS0FBSyxHQUFHLElBQUksS0FBSyxDQUFDLEtBQUssS0FBSyxJQUFJLElBQUk7QUFDckQsZUFBSyxZQUFZO0FBQ2pCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFHQSxZQUFNLEtBQUssRUFBRTtBQUNiLFVBQUksS0FBSyxHQUFHLElBQUksTUFBTSxLQUFLLEdBQUcsSUFBSSxHQUFHLElBQUksTUFBTSxLQUFLLEdBQUcsSUFBSSxNQUFNLEtBQUssR0FBRyxJQUFJLEdBQUcsSUFBSSxJQUFJO0FBQ3RGLGFBQUssbUJBQW1CO0FBQ3hCLGFBQUsscUJBQXFCO0FBQzFCO0FBQUEsTUFDRjtBQUdBLFVBQUksS0FBSyxNQUFNLElBQUksRUFBRSxNQUFNLEdBQUcsSUFBSSxFQUFFLE1BQU0sQ0FBQyxLQUFLLEVBQUUsTUFBTSxJQUFJLElBQUk7QUFDOUQsYUFBSyxlQUFlO0FBQ3BCLGFBQUsscUJBQXFCO0FBQzFCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLG9CQUFvQixHQUF1QjtBQUNqRCxVQUFJLENBQUMsS0FBSyxvQkFBb0IsQ0FBQyxLQUFLLGFBQWM7QUFDbEQsWUFBTSxPQUFPLEtBQUssT0FBTyxzQkFBc0I7QUFDL0MsWUFBTSxJQUFJLEVBQUUsVUFBVSxLQUFLO0FBQzNCLFlBQU0sSUFBSSxFQUFFLFVBQVUsS0FBSztBQUMzQixZQUFNLElBQUksS0FBSyxTQUFTO0FBRXhCLFVBQUksS0FBSyxrQkFBa0I7QUFDekIsY0FBTSxLQUFLLEVBQUU7QUFFYixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsUUFBUSxLQUFLLElBQUksR0FBRyxHQUFHLE9BQU8sR0FBRyxJQUFJO0FBQy9ELGFBQUssSUFBSSwyQkFBMkIsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsS0FBSyxDQUFDLENBQUM7QUFBQSxNQUNyRSxXQUFXLEtBQUssY0FBYztBQUM1QixjQUFNLE9BQU8sRUFBRTtBQUNmLGNBQU0sVUFBVSxLQUFLLElBQUksV0FBVztBQUNwQyxjQUFNLFdBQVksSUFBSSxLQUFLLEtBQUssS0FBSyxJQUFJLEdBQUcsS0FBSyxDQUFDLElBQUssUUFBUTtBQUMvRCxjQUFNLFNBQVMsVUFBVSxRQUFRLE1BQU0sS0FBSyxJQUFJLE1BQU0sUUFBUSxLQUFLLFFBQVEsRUFBRTtBQUM3RSxhQUFLLElBQUksMkJBQTJCLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLEtBQUssQ0FBQyxDQUFDO0FBQUEsTUFDckU7QUFBQSxJQUNGO0FBQUEsSUFFUSx1QkFBNkI7QUFDbkMsWUFBTSxNQUFNLFlBQVksSUFBSTtBQUM1QixVQUFJLE1BQU0sS0FBSyxpQkFBaUIsS0FBSztBQUNuQyxhQUFLLGlCQUFpQjtBQUN0QixhQUFLLE1BQU0saUJBQWlCLEtBQUssSUFBSSxVQUFVLEtBQUssS0FBSyxJQUFJLFVBQVUsQ0FBQztBQUFBLE1BQzFFO0FBQUEsSUFDRjtBQUFBLElBRVEsZUFBcUI7QUFDM0IsWUFBTSxJQUFJLE9BQU87QUFDakIsWUFBTSxJQUFJLE9BQU87QUFDakIsWUFBTSxPQUFPLEtBQUssV0FBVyxZQUFZLEtBQUssT0FBTyxlQUFlO0FBQ3BFLFlBQU0sT0FBTyxLQUFLLFdBQVcsWUFBWSxLQUFLLFdBQVcsZUFBZTtBQUN4RSxXQUFLLFNBQVMsT0FBTyxHQUFHLEdBQUcsTUFBTSxJQUFJO0FBQUEsSUFDdkM7QUFBQSxJQUVBLFNBQVMsT0FBaUIsWUFBa0I7QUFDMUMsV0FBSyxTQUFTO0FBQ2QsV0FBSyxPQUFPO0FBQ1osV0FBSyxhQUFhLFVBQVUsSUFBSSxXQUFXO0FBQzNDLFdBQUssT0FBTyxVQUFVLE9BQU8sV0FBVztBQUN4QyxXQUFLLFdBQVcsVUFBVSxPQUFPLFdBQVc7QUFHNUMsV0FBSyxNQUFNLElBQUksZ0JBQWdCO0FBQy9CLFdBQUssb0JBQW9CO0FBQ3pCLFdBQUssZUFBZTtBQUNwQixXQUFLLGVBQWU7QUFDcEIsV0FBSyxXQUFXLFFBQVEsT0FBTyxLQUFLLElBQUksSUFBSTtBQUM1QyxXQUFLLFlBQVksUUFBUSxPQUFPLEtBQUssSUFBSSxLQUFLO0FBRTlDLFVBQUksU0FBUyxZQUFZO0FBQ3ZCLGFBQUssSUFBSSxlQUFlO0FBQ3hCLGFBQUssSUFBSSxlQUFlO0FBQ3hCLGFBQUssYUFBYSxlQUFlLENBQUMsRUFBRSxTQUFTO0FBQUEsTUFDL0MsT0FBTztBQUNMLGFBQUssSUFBSSxlQUFlO0FBQ3hCLGFBQUssSUFBSSxLQUFLLFdBQVc7QUFDekIsYUFBSyxVQUFVLGtGQUFrRjtBQUFBLE1BQ25HO0FBRUEsV0FBSyxRQUFRO0FBRWIsNEJBQXNCLE1BQU0sS0FBSyxhQUFhLENBQUM7QUFBQSxJQUNqRDtBQUFBLElBRVEsYUFBYSxNQUEwQjtBQUM3QyxXQUFLLGVBQWU7QUFDcEIsV0FBSyxTQUFTLGNBQWMsS0FBSztBQUNqQyxXQUFLLFFBQVEsY0FBYyxLQUFLO0FBQ2hDLFVBQUksS0FBSyxNQUFNO0FBQ2IsYUFBSyxXQUFXLFVBQVUsT0FBTyxXQUFXO0FBQzVDLGFBQUssWUFBWSxjQUFjLEtBQUssS0FBSztBQUN6QyxhQUFLLFdBQVcsY0FBYyxLQUFLLEtBQUs7QUFBQSxNQUMxQyxPQUFPO0FBQ0wsYUFBSyxXQUFXLFVBQVUsSUFBSSxXQUFXO0FBQUEsTUFDM0M7QUFDQSxVQUFJLEtBQUssS0FBSztBQUNaLGFBQUssT0FBTyxVQUFVLE9BQU8sV0FBVztBQUN4QyxhQUFLLE9BQU8sY0FBYyxLQUFLO0FBQUEsTUFDakMsT0FBTztBQUNMLGFBQUssT0FBTyxVQUFVLElBQUksV0FBVztBQUFBLE1BQ3ZDO0FBQ0EsV0FBSyxPQUFPLGNBQWMsS0FBSyxlQUFlO0FBQzlDLFdBQUssY0FBYyxVQUFVLE9BQU8sV0FBVztBQUFBLElBQ2pEO0FBQUEsSUFFQSxrQkFBd0I7QUFDdEIsVUFBSSxDQUFDLEtBQUssYUFBYztBQUN4QixXQUFLLGVBQWU7QUFDcEIsV0FBSyxjQUFjLFVBQVUsSUFBSSxXQUFXO0FBRzVDLFVBQUksS0FBSyxTQUFTLGNBQWMsS0FBSyxpQkFBaUIsS0FBSyxDQUFDLEtBQUssSUFBSSxLQUFLLFFBQVE7QUFDaEYsYUFBSyxJQUFJLFlBQVksU0FBUztBQUFBLE1BQ2hDO0FBQ0EsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRVEsZUFBZSxNQUFxQjtBQUMxQyxXQUFLLGVBQWU7QUFDcEIsV0FBSyxjQUFjLFVBQVUsT0FBTyxhQUFhLENBQUMsSUFBSTtBQUFBLElBQ3hEO0FBQUEsSUFFUSxtQkFBeUI7QUFDL0IsWUFBTSxPQUFPLFNBQVMsZUFBZSxlQUFlO0FBQ3BELFVBQUksQ0FBQyxLQUFNO0FBQ1gsV0FBSyxZQUFZO0FBQ2pCLGlCQUFXLFNBQVMsa0JBQWtCO0FBQ3BDLGNBQU0sT0FBTyxTQUFTLGNBQWMsS0FBSztBQUN6QyxhQUFLLFlBQVk7QUFDakIsYUFBSyxZQUFZO0FBQUE7QUFBQSxvQkFFSCxNQUFNLElBQUk7QUFBQSxZQUNsQixNQUFNLFVBQVUsa0NBQWtDLE1BQU0sT0FBTyxZQUFZLEVBQUU7QUFBQTtBQUFBLGFBRTVFLE1BQU0sZUFBZTtBQUFBLHNEQUNvQixNQUFNLGdCQUFnQjtBQUFBO0FBRXRFLGFBQUssWUFBWSxJQUFJO0FBQUEsTUFDdkI7QUFBQSxJQUNGO0FBQUEsSUFFQSxjQUFvQjtBQUNsQixZQUFNLFFBQVEsS0FBSyxJQUFJLFlBQVk7QUFDbkMsV0FBSyxNQUFNLGdCQUFnQjtBQUMzQixVQUFJLE9BQU87QUFDVCxhQUFLLFVBQVUsdUVBQXVFO0FBQ3RGLGtCQUFVLFVBQVUsRUFBRTtBQUFBLE1BQ3hCLE9BQU87QUFDTCxhQUFLLFVBQVUsb0NBQW9DO0FBQUEsTUFDckQ7QUFDQSxXQUFLLFFBQVE7QUFBQSxJQUNmO0FBQUEsSUFFUSxvQkFBb0IsU0FBNkI7QUFDdkQsVUFBSSxLQUFLLFNBQVMsWUFBWTtBQUM1QixZQUFJLEtBQUssaUJBQWlCLEdBQUc7QUFDM0IsZUFBSyxlQUFlO0FBQ3BCLGVBQUssYUFBYSxlQUFlLENBQUMsRUFBRSxTQUFTO0FBQUEsUUFDL0MsV0FBVyxLQUFLLGlCQUFpQixHQUFHO0FBQ2xDLGNBQUksUUFBUSxlQUFlLEtBQUs7QUFDOUIsaUJBQUssZUFBZTtBQUNwQixpQkFBSyxJQUFJLGVBQWU7QUFDeEIsaUJBQUssYUFBYSxlQUFlLENBQUMsRUFBRSxTQUFTO0FBQUEsVUFDL0MsT0FBTztBQUNMLGlCQUFLO0FBQUEsY0FDSCxtQkFBbUIsS0FBSyxNQUFNLFFBQVEsY0FBYyxHQUFHLENBQUM7QUFBQSxZQUMxRDtBQUFBLFVBQ0Y7QUFBQSxRQUNGLFdBQVcsS0FBSyxpQkFBaUIsR0FBRztBQUNsQyxjQUFJLENBQUMsS0FBSyxJQUFJLEtBQUssVUFBVSxLQUFLLElBQUksS0FBSyxrQkFBa0IsR0FBRztBQUM5RCxpQkFBSyxlQUFlO0FBQ3BCLGlCQUFLLGFBQWEsZUFBZSxDQUFDLEVBQUUsU0FBUztBQUFBLFVBQy9DLE9BQU87QUFDTCxpQkFBSyxVQUFVLHNFQUFzRTtBQUFBLFVBQ3ZGO0FBQUEsUUFDRixXQUFXLEtBQUssaUJBQWlCLEdBQUc7QUFDbEMsY0FBSSxLQUFLLElBQUksZ0JBQWdCLFFBQVEsbUJBQW1CLE1BQU07QUFDNUQsaUJBQUssT0FBTztBQUNaLGlCQUFLLGVBQWU7QUFDcEIsaUJBQUssYUFBYSxzQkFBc0I7QUFBQSxVQUMxQyxPQUFPO0FBQ0wsaUJBQUssVUFBVSwwREFBMEQ7QUFBQSxVQUMzRTtBQUFBLFFBQ0Y7QUFBQSxNQUNGLFdBQVcsS0FBSyxTQUFTLGVBQWUsS0FBSyxlQUFlLG1CQUFtQixRQUFRO0FBQ3JGLGNBQU0sVUFBVSxtQkFBbUIsS0FBSyxZQUFZO0FBQ3BELGNBQU0sT0FBeUI7QUFBQSxVQUM3QixNQUFNLEtBQUssSUFBSTtBQUFBLFVBQ2YsT0FBTyxLQUFLLElBQUk7QUFBQSxVQUNoQixjQUFjLEtBQUssSUFBSTtBQUFBLFVBQ3ZCLFdBQVc7QUFBQSxVQUNYLGlCQUFpQixLQUFLLElBQUk7QUFBQSxVQUMxQixjQUFjLEtBQUssSUFBSTtBQUFBLFVBQ3ZCLG1CQUFtQixLQUFLLElBQUk7QUFBQSxVQUM1QixpQkFBaUIsS0FBSyxJQUFJLEtBQUs7QUFBQSxRQUNqQztBQUNBLFlBQUksUUFBUSxNQUFNLElBQUksR0FBRztBQUN2QixlQUFLLElBQUksU0FBUztBQUNsQixlQUFLLGdCQUFnQjtBQUNyQixnQkFBTSxjQUFjLG1CQUFtQixLQUFLLFlBQVk7QUFDeEQsZUFBSyxhQUFhO0FBQUEsWUFDaEIsSUFBSSxnQkFBZ0IsUUFBUSxFQUFFO0FBQUEsWUFDOUIsU0FBUztBQUFBLFlBQ1QsT0FBTyxXQUFXLFFBQVEsTUFBTTtBQUFBLFlBQ2hDLE1BQU0sUUFBUTtBQUFBLFlBQ2QsS0FBSyxjQUNELDBCQUFxQixZQUFZLE1BQU0sS0FBSyxZQUFZLGFBQWEsS0FDckU7QUFBQSxZQUNKLGFBQWEsY0FBYyxpQkFBaUI7QUFBQSxVQUM5QyxDQUFDO0FBQ0QsY0FBSSxDQUFDLGFBQWE7QUFDaEIsaUJBQUssT0FBTztBQUFBLFVBQ2Q7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUNBLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVRLFVBQVUsU0FBdUI7QUFDdkMsV0FBSyxRQUFRLGNBQWM7QUFDM0IsV0FBSyxRQUFRLFVBQVUsT0FBTyxXQUFXO0FBQ3pDLFdBQUssYUFBYTtBQUFBLElBQ3BCO0FBQUEsSUFFUSxjQUF1QjtBQUM3QixZQUFNLE9BQU8sVUFBVSxjQUFjO0FBQ3JDLFVBQUksQ0FBQyxLQUFNLFFBQU87QUFDbEIsaUJBQVcsTUFBTSxNQUFNO0FBQ3JCLFlBQUksQ0FBQyxHQUFJO0FBQ1QsWUFBSSxHQUFHLFFBQVEsQ0FBQyxHQUFHLFdBQVcsR0FBRyxRQUFRLENBQUMsR0FBRyxRQUFTLFFBQU87QUFDN0QsWUFBSSxHQUFHLFFBQVEsQ0FBQyxHQUFHLFdBQVcsS0FBSyxJQUFJLEtBQUssUUFBUTtBQUNsRCxlQUFLLFlBQVk7QUFBQSxRQUNuQjtBQUFBLE1BQ0Y7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRVEsVUFBZ0I7QUFDdEIsWUFBTSxRQUFRLFdBQVcsS0FBSyxJQUFJLEtBQUs7QUFDdkMsV0FBSyxVQUFVLGNBQWMsTUFBTTtBQUNuQyxXQUFLLFVBQVUsTUFBTSxjQUFjLE1BQU07QUFDekMsV0FBSyxVQUFVLE1BQU0sUUFBUSxNQUFNO0FBRW5DLFlBQU0sWUFBWSxLQUFLLE1BQU0sS0FBSyxJQUFJLGVBQWUsSUFBSSxHQUFHO0FBQzVELFlBQU0sU0FBUyxLQUFLLElBQUksWUFDcEIsS0FBSyxNQUFNLEtBQUssSUFBSSxVQUFVLG1CQUFtQixHQUFHLElBQ3BELEtBQUssTUFBTSxLQUFLLElBQUksZUFBZSxLQUFLLElBQUksS0FBSyxJQUFJLGlCQUFpQixHQUFHO0FBQzdFLFlBQU0sV0FBVyxLQUFLLElBQUksWUFDdEIsS0FBSyxNQUFNLEtBQUssSUFBSSxVQUFVLGtCQUFrQixHQUFHLElBQ25ELEtBQUssSUFBSSxlQUNQLEtBQUssSUFBSSxJQUFJLEtBQUssTUFBTSxVQUFVLE1BQU0sVUFBVSxJQUFJLENBQUMsSUFDdkQ7QUFFTixXQUFLLGFBQWEsY0FBYyxHQUFHLE1BQU07QUFDekMsV0FBSyxhQUFhLGNBQWMsR0FBRyxTQUFTO0FBQzVDLFdBQUssWUFBWSxjQUFjLEdBQUcsUUFBUTtBQUMxQyxXQUFLLFVBQVUsY0FBYyxPQUFPLEtBQUssSUFBSSxlQUFlO0FBRTVELFdBQUssUUFBUSxjQUFjLEdBQUcsS0FBSyxJQUFJLElBQUk7QUFDM0MsV0FBSyxTQUFTLGNBQWMsR0FBRyxLQUFLLElBQUksS0FBSztBQUU3QyxXQUFLLFFBQVEsVUFBVSxPQUFPLFNBQVMsS0FBSyxJQUFJLFNBQVM7QUFDekQsV0FBSyxRQUFRLGNBQWMsS0FBSyxJQUFJLFlBQVksYUFBYTtBQUU3RCxXQUFLLFNBQVMsVUFBVSxPQUFPLFNBQVMsS0FBSyxJQUFJLFlBQVk7QUFDN0QsV0FBSyxTQUFTLGNBQWMsS0FBSyxJQUFJLGVBQWUsY0FBYztBQUVsRSxXQUFLLFFBQVEsVUFBVSxPQUFPLFlBQVksS0FBSyxJQUFJLEtBQUssTUFBTTtBQUM5RCxXQUFLLFFBQVEsY0FBYyxLQUFLLElBQUksS0FBSyxTQUFTLGtCQUFrQjtBQUdwRSxVQUFJLEtBQUssU0FBUyxZQUFZO0FBQzVCLGNBQU0sV0FBVyxlQUFlLEtBQUssSUFBSSxLQUFLLGNBQWMsZUFBZSxTQUFTLENBQUMsQ0FBQztBQUN0RixhQUFLLFVBQVUsY0FBYyxZQUFZLEtBQUssZUFBZSxDQUFDO0FBQzlELGFBQUssV0FBVyxjQUFjLFNBQVM7QUFBQSxNQUN6QyxXQUFXLEtBQUssU0FBUyxlQUFlLEtBQUssZUFBZSxtQkFBbUIsUUFBUTtBQUNyRixjQUFNLElBQUksbUJBQW1CLEtBQUssWUFBWTtBQUM5QyxhQUFLLFVBQVUsY0FBYyxXQUFXLEVBQUUsTUFBTSxJQUFJLG1CQUFtQixNQUFNO0FBQzdFLGFBQUssV0FBVyxjQUFjLEdBQUcsRUFBRSxLQUFLLEtBQUssRUFBRSxhQUFhO0FBQUEsTUFDOUQsT0FBTztBQUNMLGFBQUssVUFBVSxjQUFjO0FBQzdCLGFBQUssV0FBVyxjQUFjO0FBQUEsTUFDaEM7QUFBQSxJQUNGO0FBQUEsSUFFUSxlQUFlLElBQWtCO0FBQ3ZDLFVBQUksS0FBSyxPQUFRO0FBRWpCLFVBQUksS0FBSyxXQUFXLFNBQVM7QUFFM0IsYUFBSyxJQUFJLGFBQWEsS0FBSyxJQUFJO0FBQy9CLGFBQUssSUFBSSxPQUFPLElBQUksS0FBSztBQUN6QjtBQUFBLE1BQ0Y7QUFFQSxVQUFJLEtBQUssZ0JBQWdCLEtBQUssY0FBYztBQUUxQyxhQUFLLElBQUksT0FBTyxLQUFLLE1BQU0sS0FBSztBQUNoQztBQUFBLE1BQ0Y7QUFFQSxZQUFNLFVBQVUsS0FBSyxZQUFZO0FBQ2pDLFlBQU0sV0FBVyxLQUFLLFNBQVMsSUFBSSxPQUFPLEtBQUssS0FBSyxTQUFTLElBQUksWUFBWTtBQUM3RSxZQUFNLFlBQVksS0FBSyxrQkFBa0IsWUFBWTtBQUVyRCxXQUFLLElBQUksT0FBTyxJQUFJLFNBQVM7QUFFN0IsVUFBSSxLQUFLLGFBQWEsR0FBRztBQUN2QixhQUFLLGNBQWM7QUFDbkIsWUFBSSxLQUFLLGNBQWMsR0FBRztBQUN4QixlQUFLLFFBQVEsVUFBVSxJQUFJLFdBQVc7QUFBQSxRQUN4QztBQUFBLE1BQ0Y7QUFFQSxXQUFLLFFBQVE7QUFBQSxJQUNmO0FBQUEsSUFFUSxLQUFLLElBQWtCO0FBQzdCLFlBQU0sS0FBSyxLQUFLLElBQUksTUFBTSxLQUFLLElBQUksT0FBUSxLQUFLLEtBQUssaUJBQWlCLEdBQUksQ0FBQztBQUMzRSxXQUFLLGdCQUFnQjtBQUVyQixXQUFLLGVBQWUsRUFBRTtBQUN0QixXQUFLLFNBQVMsT0FBTyxLQUFLLEtBQUssS0FBSyxrQkFBa0IsS0FBSyxlQUFlO0FBRTFFLFdBQUssUUFBUSxzQkFBc0IsQ0FBQyxXQUFXLEtBQUssS0FBSyxNQUFNLENBQUM7QUFBQSxJQUNsRTtBQUFBLElBRVEsdUJBQTZCO0FBQ25DLFlBQU0sT0FBTztBQUNiLGFBQU8sT0FBTztBQUFBLFFBQ1osSUFBSSxRQUFRO0FBQ1YsaUJBQU87QUFBQSxZQUNMLFFBQVEsS0FBSztBQUFBLFlBQ2IsTUFBTSxLQUFLO0FBQUEsWUFDWCxPQUFPLEtBQUssSUFBSTtBQUFBLFlBQ2hCLE9BQU87QUFBQSxZQUNQLE9BQU8sS0FBSyxJQUFJO0FBQUEsWUFDaEIsZUFBZSxPQUFPLEtBQUssSUFBSSxjQUFjLFFBQVEsQ0FBQyxDQUFDO0FBQUEsWUFDdkQsTUFBTSxLQUFLLElBQUk7QUFBQSxZQUNmLE9BQU8sS0FBSyxJQUFJO0FBQUEsWUFDaEIsVUFBVSxLQUFLLE1BQU0sS0FBSyxJQUFJLFFBQVE7QUFBQSxZQUN0QyxRQUFRLE9BQU8sS0FBSyxJQUFJLE9BQU8sUUFBUSxDQUFDLENBQUM7QUFBQSxZQUN6QyxhQUFhLEtBQUssTUFBTSxLQUFLLElBQUksV0FBVztBQUFBLFlBQzVDLGFBQWEsT0FBTyxLQUFLLElBQUksZUFBZSxFQUFFLFFBQVEsQ0FBQyxDQUFDO0FBQUEsWUFDeEQsa0JBQWtCO0FBQUEsZUFDZixLQUFLLElBQUksV0FBVyxvQkFBb0IsS0FBSyxJQUFJLGVBQWUsR0FBRyxRQUFRLENBQUM7QUFBQSxZQUMvRTtBQUFBLFlBQ0EsaUJBQWlCO0FBQUEsZUFDZCxLQUFLLElBQUksV0FBVyxtQkFBbUIsS0FBSyxJQUFJLGVBQWUsR0FBRyxRQUFRLENBQUM7QUFBQSxZQUM5RTtBQUFBLFlBQ0EsY0FBYyxLQUFLLElBQUk7QUFBQSxZQUN2QixZQUFZLEtBQUssSUFBSSxLQUFLO0FBQUEsWUFDMUIsaUJBQWlCLEtBQUssSUFBSTtBQUFBLFlBQzFCLGNBQWMsS0FBSztBQUFBLFlBQ25CLGNBQWMsS0FBSztBQUFBLFlBQ25CLGNBQWMsS0FBSztBQUFBLFlBQ25CLFFBQVE7QUFBQSxjQUNOLEdBQUcsS0FBSyxNQUFNLEtBQUssU0FBUyxPQUFPLE1BQU0sQ0FBQztBQUFBLGNBQzFDLEdBQUcsS0FBSyxNQUFNLEtBQUssU0FBUyxPQUFPLE1BQU0sQ0FBQztBQUFBLFlBQzVDO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLElBQUksU0FBaUI7QUFDbkIsZ0JBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssVUFBVSxLQUFLLENBQUM7QUFDcEQsZ0JBQU0sS0FBSyxVQUFVO0FBQ3JCLG1CQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixpQkFBSyxlQUFlLEVBQUU7QUFBQSxVQUN4QjtBQUNBLGVBQUssU0FBUyxPQUFPLEtBQUssS0FBSyxLQUFLLGtCQUFrQixLQUFLLGVBQWU7QUFBQSxRQUM1RTtBQUFBLFFBQ0EsUUFBUTtBQUNOLGVBQUssU0FBUztBQUFBLFFBQ2hCO0FBQUEsUUFDQSxTQUFTO0FBQ1AsZUFBSyxTQUFTO0FBQUEsUUFDaEI7QUFBQSxRQUNBLFNBQVMsTUFBaUI7QUFDeEIsZUFBSyxTQUFTLFFBQVEsVUFBVTtBQUFBLFFBQ2xDO0FBQUEsUUFDQSxrQkFBa0I7QUFDaEIsZUFBSyxnQkFBZ0I7QUFBQSxRQUN2QjtBQUFBLFFBQ0EsYUFBYSxTQUFTLEdBQUs7QUFDekIsZUFBSyxJQUFJLGFBQWEsTUFBTTtBQUM1QixlQUFLLFFBQVE7QUFDYixlQUFLLFNBQVMsT0FBTyxLQUFLLEtBQUssT0FBTyxLQUFLLGVBQWU7QUFBQSxRQUM1RDtBQUFBLFFBQ0EsY0FBYztBQUNaLGVBQUssWUFBWTtBQUFBLFFBQ25CO0FBQUEsUUFDQSxnQkFBZ0IsTUFBYyxPQUFlO0FBQzNDLGVBQUssSUFBSSxnQkFBZ0IsTUFBTSxLQUFLO0FBQ3BDLGVBQUssV0FBVyxRQUFRLE9BQU8sS0FBSyxJQUFJLElBQUk7QUFDNUMsZUFBSyxZQUFZLFFBQVEsT0FBTyxLQUFLLElBQUksS0FBSztBQUM5QyxlQUFLLFFBQVE7QUFBQSxRQUNmO0FBQUEsUUFDQSxnQkFBZ0IsU0FBa0I7QUFDaEMsZUFBSyxJQUFJLGVBQWU7QUFDeEIsZUFBSyxRQUFRO0FBQUEsUUFDZjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLFNBQU8saUJBQWlCLG9CQUFvQixNQUFNO0FBQ2hELFFBQUksbUJBQW1CO0FBQUEsRUFDekIsQ0FBQzsiLAogICJuYW1lcyI6IFtdCn0K
