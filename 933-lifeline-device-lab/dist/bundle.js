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
  var SFX_TRACKS = {
    bgm: "assets/audio/clinical_studio_bgm.mp3",
    click: "assets/audio/sfx_click.wav",
    scan: "assets/audio/sfx_scan.wav",
    chime: "assets/audio/sfx_chime.wav",
    success: "assets/audio/sfx_success.wav",
    warn: "assets/audio/sfx_warn.wav",
    grip: "assets/audio/sfx_grip.wav",
    crack: "assets/audio/sfx_crack.wav",
    whoosh: "assets/audio/sfx_whoosh.wav",
    thump: "assets/audio/sfx_thump.wav"
  };
  var LabAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.55,
        muteStorageKey: "lifeline_lab_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load(SFX_TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 900 });
      }
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    playClick() {
      this.manager.playSfx("click", { volume: 0.5, jitter: 0.05 });
    }
    playScan() {
      this.manager.playSfx("scan", { volume: 0.45 });
    }
    playChime(pitchRate = 1) {
      this.manager.playSfx("chime", { volume: 0.55, rate: pitchRate });
    }
    playSuccess() {
      this.manager.playSfx("success", { volume: 0.6 });
    }
    playWarn() {
      this.manager.playSfx("warn", { volume: 0.5 });
    }
    playGrip() {
      this.manager.playSfx("grip", { volume: 0.42 });
    }
    playCrack() {
      this.manager.playSfx("crack", { volume: 0.65 });
    }
    playWhoosh() {
      this.manager.playSfx("whoosh", { volume: 0.48 });
    }
    playThump() {
      this.manager.playSfx("thump", { volume: 0.55 });
    }
  };
  var labAudio = new LabAudio();

  // src/content.ts
  var VOCAB_TERMS = [
    {
      id: "biocompatibility",
      term: "Biocompatibility",
      pronunciation: "BY-oh-kum-PAT-ih-BIL-ih-tee",
      station: "biomaterials",
      simpleDefinition: "How well a material gets along with living human tissue without causing swelling, rust, or an immune system attack.",
      realWorldExample: "Medical-grade titanium naturally grows a microscopic protective shield on its surface, so warm, salty body fluids cannot corrode it.",
      keyTakeaway: "Safe implants work in harmony with the body instead of triggering rejection."
    },
    {
      id: "fatigue_cracking",
      term: "Fatigue Cracking",
      pronunciation: "fuh-TEEG KRAK-ing",
      station: "biomaterials",
      simpleDefinition: "Tiny cracks that slowly grow in metal when it bends back and forth thousands or millions of times\u2014like bending a paperclip until it snaps.",
      realWorldExample: "A person takes over 1 million steps per year! A shin bone plate that is too thin will crack under repeated walking loads.",
      keyTakeaway: "Implants must be thick enough to handle millions of everyday movement cycles."
    },
    {
      id: "stress_shielding",
      term: "Stress Shielding",
      pronunciation: "stres SHEEL-ding",
      station: "biomaterials",
      simpleDefinition: "When a metal bone plate is too thick and stiff, it carries almost all the body weight\u2014causing the real bone underneath to get lazy and grow weaker.",
      realWorldExample: "Living bone stays strong only when it feels healthy everyday force. Engineers balance plate thickness so both bone and metal share the load.",
      keyTakeaway: "Too thick is just as risky as too thin\u2014strong bones still need exercise!"
    },
    {
      id: "osseointegration",
      term: "Osseointegration (Cell Adhesion)",
      pronunciation: "AH-see-oh-in-tuh-GRAY-shun",
      station: "biomaterials",
      simpleDefinition: "The process where living bone cells crawl into microscopic pores on an implant and lock onto it like tree roots gripping soil.",
      realWorldExample: "Adding a porous hydroxyapatite coating lets the shin bone fuse tightly with a titanium implant so it never wobbles loose.",
      keyTakeaway: "Microscopic pores give bone cells cozy anchors to bind tightly."
    },
    {
      id: "shock_absorption",
      term: "Shock Absorption",
      pronunciation: "shok ab-ZORP-shun",
      station: "biomaterials",
      simpleDefinition: "Spreading out a sudden impact force over time and space so the surrounding bone and tissue are cushioned instead of jarred.",
      realWorldExample: "Porous spongy-bone-like layers under an implant act like running-shoe foam every time your heel hits the ground.",
      keyTakeaway: "Cushioning layers protect fragile bone edges from sudden jolts."
    },
    {
      id: "myoelectric",
      term: "Myoelectric Sensors",
      pronunciation: "MY-oh-ee-LEK-trik SEN-surz",
      station: "prosthetic",
      simpleDefinition: "Tiny skin sensors that listen to the faint electrical signals your forearm muscles make whenever you think about closing or opening your hand.",
      realWorldExample: "Modern bionic hands read these tiny voltage pulses and translate them into smooth finger motions in milliseconds.",
      keyTakeaway: "Your muscles speak in electricity\u2014myoelectric sensors translate that language for robotics."
    },
    {
      id: "force_feedback",
      term: "Grip-Force Feedback",
      pronunciation: "grip fors FEED-bak",
      station: "prosthetic",
      simpleDefinition: "A smart safety loop where fingertip pressure sensors tell the prosthetic motor to slow down and hold steady before crushing a delicate object.",
      realWorldExample: "Without force feedback, a bionic hand could easily crush a paper cup or crack an egg. Feedback makes the grip gentle and reliable.",
      keyTakeaway: "Sensing touch force turns raw motor power into delicate human-like control."
    },
    {
      id: "vascular_stent",
      term: "Balloon-Expandable Stent",
      pronunciation: "buh-LOON ek-SPAN-duh-bul stent",
      station: "stent",
      simpleDefinition: "A tiny metal mesh tube threaded through a blood vessel on a deflated balloon, then gently inflated to prop open a narrowed artery.",
      realWorldExample: "Doctors can repair a blocked heart artery through a pinhole in the wrist instead of open-heart surgery\u2014a minimally invasive procedure!",
      keyTakeaway: "Inflate just enough to restore healthy blood flow without stretching the vessel wall too far."
    }
  ];
  var VOCAB_BY_ID = Object.fromEntries(
    VOCAB_TERMS.map((t) => [t.id, t])
  );
  var TUTORIAL_STEPS = [
    {
      badge: "Lab Orientation \u2022 1 of 3",
      title: "Welcome to Lifeline Device Lab!",
      body: "Hi! I am Dr. Sam Chen, Lead Biomedical Engineer. Your mission is to design life-saving medical devices that work safely inside the human body.",
      calloutTitle: "Why is the human body a tough workspace?",
      calloutBody: "Inside us, it is warm (37 \xB0C), salty, wet, and constantly moving. Ordinary metals can rust, and ordinary plastics can trigger an immune attack!",
      buttonLabel: "Next: Your 3 Stations"
    },
    {
      badge: "Lab Orientation \u2022 2 of 3",
      title: "Three Real-World Engineering Stations",
      body: "You will test biocompatible shin-bone implants (Station 1), tune a myoelectric bionic hand to lift a fragile egg (Station 2), and deploy a minimally invasive vascular stent (Station 3).",
      calloutTitle: "Your Lab Notebook",
      calloutBody: "Every time a new engineering term appears, a plain-English card pops up and saves automatically into your Lab Notebook so you can review it anytime.",
      buttonLabel: "Next: Ready to Test"
    },
    {
      badge: "Lab Orientation \u2022 3 of 3",
      title: "Start at Station 1: Biomaterials Lab",
      body: 'First up: match safe biomaterials to three different stresses inside the body. Pick a material on the right and press "Run Tissue Scan" to see how living cells react!',
      calloutTitle: "Pro Tip",
      calloutBody: "Don\u2019t worry about mistakes\u2014real biomedical engineers learn by testing, reading sensor data, and refining their designs!",
      buttonLabel: "Begin Lab Work"
    }
  ];
  var BIOMATERIALS = [
    {
      id: "titanium",
      name: "Medical-Grade Titanium",
      shortName: "Titanium (Ti-6Al-4V)",
      corrosionResistance: 98,
      flexibility: 45,
      strength: 95,
      biocompatible: true,
      summary: "Ultra-strong, lightweight, and resists salty body fluids with zero rejection.",
      color: "#22d3ee"
    },
    {
      id: "silicone",
      name: "Medical Silicone Elastomer",
      shortName: "Silicone Elastomer",
      corrosionResistance: 95,
      flexibility: 98,
      strength: 30,
      biocompatible: true,
      summary: "Soft, bendable polymer that cushions moving tissue and insulates pacemaker wires.",
      color: "#34d399"
    },
    {
      id: "stainless",
      name: "316L Surgical Stainless Steel",
      shortName: "316L Stainless Steel",
      corrosionResistance: 76,
      flexibility: 35,
      strength: 86,
      biocompatible: true,
      summary: "Strong, cost-effective alloy best suited for short-term surgical fixation screws.",
      color: "#94a3b8"
    },
    {
      id: "plastic",
      name: "Untreated Industrial Plastic",
      shortName: "Untreated Plastic",
      corrosionResistance: 40,
      flexibility: 55,
      strength: 25,
      biocompatible: false,
      summary: "Leaches harsh chemicals in warm salty fluid and triggers immune inflammation.",
      color: "#fb7185"
    }
  ];
  var STRESS_SCENARIOS = [
    {
      id: "tibia_plate",
      title: "Case 1: Permanent Shin Bone Plate",
      bodySite: "Lower Leg (Tibia)",
      stressDescription: "Must survive warm, salty fluid for decades while supporting heavy cyclic walking loads without corroding.",
      idealMaterialId: "titanium",
      successNote: "Excellent match! Titanium forms a self-healing oxide skin, shrugs off salty body fluid, and carries heavy walking loads safely.",
      failureHints: {
        titanium: "",
        silicone: "Silicone is biocompatible, but it is far too soft and flexible to hold a fractured shin bone steady!",
        stainless: "Surgical stainless steel works for short-term hardware, but over decades in salty fluid titanium resists corrosion and fatigue much better.",
        plastic: "Immune Alert! Untreated plastic irritates surrounding tissue and snaps under walking weight."
      }
    },
    {
      id: "pacemaker_lead",
      title: "Case 2: Pacemaker Wire Jacket",
      bodySite: "Chest & Beating Heart",
      stressDescription: "Wraps delicate electrical pacemaker wires that flex 100,000 times a day against soft, moving heart tissue.",
      idealMaterialId: "silicone",
      successNote: "Spot on! Medical silicone elastomer bends smoothly with every heartbeat and keeps soft tissue calm and healthy.",
      failureHints: {
        titanium: "Titanium is biocompatible, but a rigid metal jacket cannot flex with a beating heart!",
        silicone: "",
        stainless: "Stainless steel is stiff and conducts electricity\u2014it would short-circuit and chafe soft heart tissue.",
        plastic: "Immune Alert! Untreated plastic stiffens, cracks, and causes inflammation near the heart."
      }
    },
    {
      id: "temp_screw",
      title: "Case 3: Temporary Healing Pin",
      bodySite: "Wrist Fracture (Removed in 8 Weeks)",
      stressDescription: "Needs high stiffness and easy surgical shaping for a short 8-week recovery before doctors remove it.",
      idealMaterialId: "stainless",
      successNote: "Great engineering judgment! 316L surgical stainless steel gives reliable short-term strength and is easy to remove cleanly after healing.",
      failureHints: {
        titanium: "Titanium is great for permanent implants, because bone bonds tightly to it\u2014which actually makes temporary 8-week removal harder!",
        silicone: "Silicone is too rubbery to keep broken wrist bones locked in alignment.",
        stainless: "",
        plastic: "Immune Alert! Untreated plastic triggers swelling and cannot hold bone alignment."
      }
    }
  ];
  var REAL_WORLD_CONNECTIONS = [
    {
      station: "Orthopedic Implants",
      title: "Helping Bones Heal Stronger",
      text: "Biomedical engineers use 3D-printed porous titanium plates and hip stems so living bone cells grow right into the metal, preventing loosening over decades of walking and running."
    },
    {
      station: "Myoelectric Prosthetics",
      title: "Turning Muscle Signals Into Gentle Grip",
      text: "Modern bionic arms read tiny microvolt signals from forearm muscles and use fingertip pressure sensors so people can tie shoelaces, hold eggs, and play instruments."
    },
    {
      station: "Minimally Invasive Stents",
      title: "Opening Blocked Arteries Through a Pinhole",
      text: "Balloon-expandable stents let cardiologists restore blood flow through a tiny catheter in the wrist, helping patients recover in days instead of months."
    }
  ];

  // src/stations/biomaterialsStation.ts
  var BiomaterialsStation = class {
    id = "biomaterials";
    cb;
    subTab = "match";
    // 1A: Biomaterial Matchup
    scenarioIdx = 0;
    selectedMaterialId = "titanium";
    solvedScenarios = /* @__PURE__ */ new Set();
    scanActive = false;
    scanProgress = 0;
    scanResult = null;
    // 1B: Tibia Thickness Tester
    plateThicknessMm = 2.2;
    // starts in fatigue zone so player discovers sweet spot
    walkTestTimer = 0;
    walkCyclePhase = 0;
    thicknessCertified = false;
    thicknessFeedback = "Adjust thickness and run a Walk Load Test to inspect bone & plate stress.";
    // 1C: Cell Adhesion & Shock Absorption Assays
    coatingType = "smooth";
    pores = [];
    seedingActive = false;
    bindingStrength = 18;
    adhesionPassed = false;
    cushionType = "none";
    shockWaveTimer = 0;
    lastPeakImpactG = 0;
    shockPassed = false;
    assayFeedback = "Select a coating and seed bone cells, then run the shock impact test.";
    constructor(cb) {
      this.cb = cb;
      this.initPores();
    }
    initPores() {
      this.pores = [];
      const cols = 7;
      const rows = 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          this.pores.push({
            nx: (c + 0.5) / cols,
            ny: r === 0 ? 0.32 : 0.68,
            r: 0.042 + (c + r) % 3 * 6e-3,
            bound: 0.1,
            targetBound: 0.15,
            pulsePhase: (c * 0.7 + r * 1.4) % (Math.PI * 2)
          });
        }
      }
    }
    enter() {
      this.cb.onUnlockTerm("biocompatibility");
    }
    setSubTab(tab) {
      if (this.subTab === tab) return;
      this.subTab = tab;
      labAudio.playClick();
      if (tab === "thickness") {
        this.cb.onUnlockTerm("fatigue_cracking");
        this.cb.onUnlockTerm("stress_shielding");
      } else if (tab === "assay") {
        this.cb.onUnlockTerm("osseointegration");
        this.cb.onUnlockTerm("shock_absorption");
      }
      this.cb.onControlsChanged();
    }
    // --- 1A Logic ---
    runTissueScan() {
      const scenario = STRESS_SCENARIOS[this.scenarioIdx];
      this.scanActive = true;
      this.scanProgress = 0;
      this.scanResult = null;
      labAudio.playScan();
      const ok = this.selectedMaterialId === scenario.idealMaterialId;
      setTimeout(() => {
        if (!this.scanActive) return;
        this.scanActive = false;
        this.scanProgress = 1;
        if (ok) {
          this.solvedScenarios.add(scenario.id);
          this.scanResult = { ok: true, message: scenario.successNote };
          labAudio.playSuccess();
          if (this.solvedScenarios.size === STRESS_SCENARIOS.length) {
            this.cb.onCompleteMilestone("biomaterialsMatch", 200);
          }
        } else {
          this.scanResult = {
            ok: false,
            message: scenario.failureHints[this.selectedMaterialId]
          };
          labAudio.playWarn();
        }
        this.cb.onControlsChanged();
      }, 680);
      this.cb.onControlsChanged();
    }
    // --- 1B Logic ---
    getThicknessMetrics() {
      const t = this.plateThicknessMm;
      const plateLoadPct = Math.round(Math.min(94, Math.max(18, 12 + t * t * 2.15)));
      const boneLoadPct = 100 - plateLoadPct;
      let fatigueRisk = 0;
      let shieldingRisk = 0;
      if (t < 3.4) {
        fatigueRisk = Math.min(100, Math.round((3.4 - t) / 1.9 * 100));
      } else {
        fatigueRisk = Math.max(5, Math.round(14 - (t - 3.4) * 2.5));
      }
      if (t > 5) {
        shieldingRisk = Math.min(100, Math.round((t - 5) / 3 * 100));
      } else {
        shieldingRisk = Math.max(8, Math.round(18 - (5 - t) * 3));
      }
      const status = t < 3.4 ? "fatigue" : t > 5 ? "shielding" : "safe";
      return { fatigueRisk, shieldingRisk, boneLoadPct, plateLoadPct, status };
    }
    runWalkLoadTest() {
      this.walkTestTimer = 2;
      const m = this.getThicknessMetrics();
      if (m.status === "safe") {
        this.thicknessCertified = true;
        this.thicknessFeedback = "Certified Safe! Balanced load sharing keeps the titanium plate crack-free while letting the tibia stay strong.";
        labAudio.playSuccess();
        this.cb.onCompleteMilestone("tibiaThickness", 200);
      } else if (m.status === "fatigue") {
        this.thicknessFeedback = "Fatigue Cracking Alert! At " + this.plateThicknessMm.toFixed(1) + " mm, cyclic walking steps over-stress the thin plate. Try increasing thickness to 3.4\u20135.0 mm.";
        labAudio.playCrack();
      } else {
        this.thicknessFeedback = "Stress Shielding Alert! At " + this.plateThicknessMm.toFixed(1) + " mm, the overly stiff plate steals " + m.plateLoadPct + "% of the load, weakening living bone underneath.";
        labAudio.playWarn();
      }
      this.cb.onControlsChanged();
    }
    // --- 1C Logic ---
    runCellSeeding() {
      this.seedingActive = true;
      const target = this.coatingType === "porous" ? 0.94 : this.coatingType === "sandblasted" ? 0.56 : 0.2;
      this.pores.forEach((p, i) => {
        p.targetBound = Math.min(1, target + (i % 3 - 1) * 0.04);
      });
      if (this.coatingType === "porous") {
        labAudio.playChime(1);
        setTimeout(() => labAudio.playChime(1.18), 220);
        setTimeout(() => labAudio.playChime(1.36), 440);
        this.adhesionPassed = true;
        this.assayFeedback = "Strong Osseointegration! Living bone cells locked into the micro-pores and lit up emerald green.";
        this.checkAssayMilestone();
      } else {
        labAudio.playScan();
        this.assayFeedback = this.coatingType === "smooth" ? "Smooth metal gives bone cells nothing to grip (Binding < 25%). Try the Micro-Porous Hydroxyapatite coating!" : "Sandblasted texture helps a bit (~55%), but deep Micro-Porous coatings anchor bone cells much stronger!";
      }
      this.cb.onControlsChanged();
    }
    runShockDropTest() {
      this.shockWaveTimer = 1.4;
      labAudio.playThump();
      if (this.cushionType === "trabecular") {
        this.lastPeakImpactG = 2.4;
        this.shockPassed = true;
        this.assayFeedback = "Impact Cushioned! The porous trabecular layer absorbed 68% of heel-strike shock, protecting surrounding bone.";
        setTimeout(() => labAudio.playSuccess(), 240);
        this.checkAssayMilestone();
      } else if (this.cushionType === "thin") {
        this.lastPeakImpactG = 5.1;
        this.assayFeedback = "Moderate shock (5.1 G). Better than rigid contact, but a Porous Trabecular Cushion protects bone much better.";
        setTimeout(() => labAudio.playWarn(), 220);
      } else {
        this.lastPeakImpactG = 8.4;
        this.assayFeedback = "High Impact Spike (8.4 G)! Without a porous cushion layer, sudden walking jolts hammer the bone edge.";
        setTimeout(() => labAudio.playWarn(), 220);
      }
      this.cb.onControlsChanged();
    }
    checkAssayMilestone() {
      if (this.adhesionPassed && this.shockPassed) {
        this.cb.onCompleteMilestone("cellAdhesionAndShock", 200);
      }
    }
    handleCanvasPointerDown(x, y, width, height) {
      if (this.subTab !== "assay") return;
      const boxX = width * 0.08;
      const boxY = height * 0.14;
      const boxW = width * 0.84;
      const boxH = height * 0.36;
      if (x >= boxX && x <= boxX + boxW && y >= boxY && y <= boxY + boxH) {
        for (const pore of this.pores) {
          const px = boxX + pore.nx * boxW;
          const py = boxY + pore.ny * boxH;
          const dist = Math.hypot(x - px, y - py);
          if (dist < Math.max(24, pore.r * boxW * 1.4)) {
            const boost = this.coatingType === "porous" ? 0.35 : 0.12;
            pore.targetBound = Math.min(1, pore.targetBound + boost);
            pore.bound = Math.min(1, pore.bound + boost * 0.8);
            labAudio.playChime(0.95 + pore.bound * 0.45);
            if (this.coatingType === "porous" && this.bindingStrength >= 82) {
              this.adhesionPassed = true;
              this.checkAssayMilestone();
              this.cb.onControlsChanged();
            }
            break;
          }
        }
      }
    }
    update(dt, _time) {
      if (this.scanActive) {
        this.scanProgress = Math.min(1, this.scanProgress + dt * 1.5);
      }
      if (this.walkTestTimer > 0) {
        this.walkTestTimer = Math.max(0, this.walkTestTimer - dt);
        this.walkCyclePhase += dt * 7.5;
      } else {
        this.walkCyclePhase += dt * 2.2;
      }
      if (this.shockWaveTimer > 0) {
        this.shockWaveTimer = Math.max(0, this.shockWaveTimer - dt);
      }
      let sum = 0;
      for (const p of this.pores) {
        p.bound += (p.targetBound - p.bound) * Math.min(1, dt * 3.8);
        sum += p.bound;
      }
      if (this.pores.length > 0) {
        this.bindingStrength = Math.round(sum / this.pores.length * 100);
      }
    }
    render(rc) {
      if (this.subTab === "match") {
        this.renderMatchScene(rc);
      } else if (this.subTab === "thickness") {
        this.renderThicknessScene(rc);
      } else {
        this.renderAssayScene(rc);
      }
    }
    renderMatchScene({ ctx, width, height, time, sprites }) {
      const scenario = STRESS_SCENARIOS[this.scenarioIdx];
      const mat = BIOMATERIALS.find((m) => m.id === this.selectedMaterialId);
      this.drawCanvasBadge(ctx, 18, 18, "TISSUE IMMERSION CHAMBER \u2022 37\xB0C SALINE");
      const cx = width * 0.5;
      const cy = height * 0.52;
      const chamberR = Math.min(width, height) * 0.33;
      const grad = ctx.createRadialGradient(cx, cy, chamberR * 0.15, cx, cy, chamberR * 1.15);
      const isRejected = this.scanResult && !this.scanResult.ok || !mat.biocompatible;
      grad.addColorStop(
        0,
        isRejected ? "rgba(251, 113, 133, 0.22)" : "rgba(34, 211, 238, 0.20)"
      );
      grad.addColorStop(1, "rgba(11, 19, 32, 0.05)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, chamberR * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isRejected ? "#fb7185" : "#22d3ee";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, chamberR, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 18; i++) {
        const ang = i / 18 * Math.PI * 2 + time * (isRejected ? 1.1 : 0.35);
        const dist = chamberR * (0.62 + 0.26 * Math.sin(time * 1.4 + i * 1.9));
        const px = cx + Math.cos(ang) * dist;
        const py = cy + Math.sin(ang) * dist;
        ctx.fillStyle = isRejected ? i % 2 === 0 ? "rgba(251, 113, 133, 0.85)" : "rgba(251, 191, 36, 0.75)" : "rgba(52, 211, 153, 0.78)";
        ctx.beginPath();
        ctx.arc(px, py, isRejected ? 5.5 : 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (sprites.tibia && scenario.id === "tibia_plate") {
        const h = chamberR * 1.15;
        const w = h * (sprites.tibia.width / sprites.tibia.height);
        ctx.save();
        ctx.shadowColor = mat.color;
        ctx.shadowBlur = 18;
        ctx.drawImage(sprites.tibia, cx - w / 2, cy - h / 2, w, h);
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.shadowColor = mat.color;
        ctx.shadowBlur = 16;
        ctx.fillStyle = mat.color;
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 2;
        if (scenario.id === "pacemaker_lead") {
          ctx.beginPath();
          for (let i = -50; i <= 50; i += 4) {
            const lx = i * (chamberR / 72);
            const ly = Math.sin(i * 0.08 + time * 4) * 16;
            if (i === -50) ctx.moveTo(lx, ly);
            else ctx.lineTo(lx, ly);
          }
          ctx.lineWidth = 10;
          ctx.strokeStyle = mat.color;
          ctx.lineCap = "round";
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.roundRect(-24, -chamberR * 0.45, 48, chamberR * 0.9, 14);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#0b1320";
          for (let k = -1; k <= 1; k++) {
            ctx.beginPath();
            ctx.arc(0, k * chamberR * 0.22, 6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
      if (this.scanActive) {
        const sy = cy - chamberR + this.scanProgress * chamberR * 2;
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - chamberR, sy);
        ctx.lineTo(cx + chamberR, sy);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
      ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
      ctx.lineWidth = 1.5;
      const pillW = Math.min(width - 36, 360);
      const pillX = cx - pillW / 2;
      const pillY = height - 48;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, 32, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e2e8f0";
      ctx.font = '600 13px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(
        `${scenario.bodySite}  \u2022  Sample: ${mat.shortName}`,
        cx,
        pillY + 21
      );
      ctx.textAlign = "left";
    }
    renderThicknessScene({ ctx, width, height, time }) {
      const m = this.getThicknessMetrics();
      this.drawCanvasBadge(ctx, 18, 18, "TIBIA IMPLANT LOAD SIMULATOR \u2022 CYCLIC GAIT");
      const cx = width * 0.5;
      const topY = height * 0.16;
      const botY = height * 0.84;
      const boneH = botY - topY;
      const pulse = Math.sin(this.walkCyclePhase) * 0.5 + 0.5;
      const loadBoost = this.walkTestTimer > 0 ? 1 : 0.45;
      ctx.save();
      const boneAlpha = m.status === "shielding" ? 0.42 + 0.15 * Math.sin(time * 5) : 0.88;
      const boneStroke = m.status === "shielding" ? "#fbbf24" : "#38bdf8";
      ctx.fillStyle = m.status === "shielding" ? `rgba(251, 191, 36, ${boneAlpha * 0.22})` : `rgba(56, 189, 248, ${boneAlpha * 0.22})`;
      ctx.strokeStyle = boneStroke;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 56, topY + 12);
      ctx.quadraticCurveTo(cx - 32, topY + boneH * 0.22, cx - 26, topY + boneH * 0.5);
      ctx.quadraticCurveTo(cx - 28, topY + boneH * 0.82, cx - 44, botY - 8);
      ctx.lineTo(cx + 44, botY - 8);
      ctx.quadraticCurveTo(cx + 28, topY + boneH * 0.82, cx + 26, topY + boneH * 0.5);
      ctx.quadraticCurveTo(cx + 32, topY + boneH * 0.22, cx + 56, topY + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const midY = (topY + botY) * 0.5;
      ctx.strokeStyle = "rgba(248, 250, 252, 0.55)";
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(cx - 25, midY - 6);
      ctx.lineTo(cx + 25, midY + 8);
      ctx.stroke();
      ctx.setLineDash([]);
      const platePx = 8 + this.plateThicknessMm * 4.2;
      const plateX = cx + 24;
      const plateTop = topY + boneH * 0.17;
      const plateH = boneH * 0.66;
      ctx.fillStyle = m.status === "fatigue" ? "#fb7185" : m.status === "safe" ? "#34d399" : "#fbbf24";
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 12 + pulse * 10 * loadBoost;
      ctx.beginPath();
      ctx.roundRect(plateX, plateTop, platePx, plateH, 6);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 3;
      for (const frac of [0.16, 0.34, 0.66, 0.84]) {
        const sy = plateTop + plateH * frac;
        ctx.beginPath();
        ctx.moveTo(plateX + platePx + 3, sy);
        ctx.lineTo(cx - 18, sy);
        ctx.stroke();
      }
      if (m.status === "fatigue") {
        ctx.strokeStyle = "#fff1f2";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(plateX + platePx, midY);
        ctx.lineTo(plateX + platePx * 0.35, midY - 7);
        ctx.lineTo(plateX + platePx * 0.7, midY + 6);
        ctx.stroke();
      }
      const arrowOffset = pulse * 10 * loadBoost;
      ctx.strokeStyle = "#22d3ee";
      ctx.fillStyle = "#22d3ee";
      ctx.lineWidth = 2.5;
      for (const ax of [cx - 14, cx + 14]) {
        const ay1 = topY - 24 + arrowOffset;
        const ay2 = topY - 4 + arrowOffset;
        ctx.beginPath();
        ctx.moveTo(ax, ay1);
        ctx.lineTo(ax, ay2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ax - 5, ay2 - 6);
        ctx.lineTo(ax + 5, ay2 - 6);
        ctx.lineTo(ax, ay2 + 2);
        ctx.closePath();
        ctx.fill();
      }
      this.drawCalloutBox(
        ctx,
        18,
        height * 0.42,
        `BONE LOAD`,
        `${m.boneLoadPct}%`,
        m.status === "shielding" ? "#fbbf24" : "#34d399"
      );
      this.drawCalloutBox(
        ctx,
        width - 134,
        height * 0.42,
        `PLATE (${this.plateThicknessMm.toFixed(1)} mm)`,
        `${m.plateLoadPct}%`,
        m.status === "fatigue" ? "#fb7185" : m.status === "safe" ? "#34d399" : "#fbbf24"
      );
      ctx.restore();
    }
    renderAssayScene({ ctx, width, height, time }) {
      this.drawCanvasBadge(
        ctx,
        18,
        14,
        "POROUS COATING CELL ADHESION & SHOCK CUSHION ASSAY"
      );
      const boxX = width * 0.08;
      const boxY = height * 0.14;
      const boxW = width * 0.84;
      const boxH = height * 0.36;
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.strokeStyle = "rgba(34, 211, 238, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#94a3b8";
      ctx.font = '600 12px "Chakra Petch", sans-serif';
      ctx.fillText(
        `OSSEOINTEGRATION PORES (Tap pores or click Seed)  \u2022  Binding: ${this.bindingStrength}%`,
        boxX + 12,
        boxY + 18
      );
      for (const pore of this.pores) {
        const px = boxX + pore.nx * boxW;
        const py = boxY + 12 + pore.ny * (boxH - 18);
        const rad = Math.max(10, pore.r * boxW);
        ctx.fillStyle = "#09111d";
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
        const glow = pore.bound;
        const pulse = 0.88 + 0.12 * Math.sin(time * 4 + pore.pulsePhase);
        ctx.strokeStyle = glow > 0.72 ? `rgba(52, 211, 153, ${0.95 * pulse})` : glow > 0.4 ? "rgba(34, 211, 238, 0.75)" : "rgba(148, 163, 184, 0.45)";
        ctx.lineWidth = 2 + glow * 2.5;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.stroke();
        if (glow > 0.25) {
          ctx.fillStyle = `rgba(52, 211, 153, ${glow * 0.65 * pulse})`;
          ctx.beginPath();
          ctx.arc(px, py, rad * (0.35 + glow * 0.48), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const sY = height * 0.56;
      const sH = height * 0.36;
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.strokeStyle = "rgba(34, 211, 238, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(boxX, sY, boxW, sH, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#94a3b8";
      ctx.fillText(
        `SHOCK ABSORPTION TEST  \u2022  Layer: ${this.cushionType.toUpperCase()}  \u2022  Peak Bone Force: ${this.lastPeakImpactG > 0 ? this.lastPeakImpactG.toFixed(1) + " G" : "--"}`,
        boxX + 12,
        sY + 18
      );
      const layerX = boxX + 24;
      const layerW = boxW - 48;
      const impactY = sY + 34;
      const cushionH = this.cushionType === "trabecular" ? 28 : this.cushionType === "thin" ? 14 : 4;
      const boneY = impactY + 26 + cushionH;
      const dropOffset = this.shockWaveTimer > 0 ? Math.sin(Math.min(1, (1.4 - this.shockWaveTimer) * 4) * Math.PI) * 14 : 0;
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.roundRect(layerX + layerW * 0.2, impactY + dropOffset, layerW * 0.6, 14, 4);
      ctx.fill();
      if (this.cushionType !== "none") {
        ctx.fillStyle = this.cushionType === "trabecular" ? "rgba(52, 211, 153, 0.55)" : "rgba(34, 211, 238, 0.4)";
        ctx.strokeStyle = this.cushionType === "trabecular" ? "#34d399" : "#22d3ee";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(layerX, impactY + 22, layerW, cushionH, 6);
        ctx.fill();
        ctx.stroke();
      }
      const shockColor = this.shockWaveTimer > 0 && this.cushionType === "none" ? "#fb7185" : this.shockPassed ? "#34d399" : "#38bdf8";
      ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
      ctx.strokeStyle = shockColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(layerX, boneY, layerW, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e2e8f0";
      ctx.textAlign = "center";
      ctx.fillText("LIVING TIBIA BONE", layerX + layerW / 2, boneY + 16);
      ctx.textAlign = "left";
      if (this.shockWaveTimer > 0) {
        const prog = 1 - this.shockWaveTimer / 1.4;
        ctx.strokeStyle = this.cushionType === "trabecular" ? `rgba(52, 211, 153, ${1 - prog})` : `rgba(251, 113, 133, ${1 - prog})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(
          layerX + layerW / 2,
          impactY + 28,
          24 + prog * layerW * 0.45,
          8 + prog * 24,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
    }
    drawCanvasBadge(ctx, x, y, text) {
      ctx.save();
      ctx.font = '700 11px "Space Mono", monospace';
      const w = ctx.measureText(text).width + 20;
      ctx.fillStyle = "rgba(11, 19, 32, 0.84)";
      ctx.strokeStyle = "rgba(34, 211, 238, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, w, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#22d3ee";
      ctx.fillText(text, x + 10, y + 16);
      ctx.restore();
    }
    drawCalloutBox(ctx, x, y, label, val, color) {
      ctx.save();
      ctx.fillStyle = "rgba(11, 19, 32, 0.88)";
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, 116, 52, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#94a3b8";
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.fillText(label, x + 10, y + 18);
      ctx.fillStyle = color;
      ctx.font = '700 20px "Space Mono", monospace';
      ctx.fillText(val, x + 10, y + 42);
      ctx.restore();
    }
    renderControls(container) {
      const subTabsHtml = `
      <div class="subtab-row">
        <button class="subtab-btn ${this.subTab === "match" ? "active" : ""}" data-subtab="match">
          1A. Materials ${this.solvedScenarios.size === STRESS_SCENARIOS.length ? "\u2713" : `(${this.solvedScenarios.size}/3)`}
        </button>
        <button class="subtab-btn ${this.subTab === "thickness" ? "active" : ""}" data-subtab="thickness">
          1B. Plate Test ${this.thicknessCertified ? "\u2713" : ""}
        </button>
        <button class="subtab-btn ${this.subTab === "assay" ? "active" : ""}" data-subtab="assay">
          1C. Pores & Shock ${this.adhesionPassed && this.shockPassed ? "\u2713" : ""}
        </button>
      </div>
    `;
      let bodyHtml = "";
      if (this.subTab === "match") {
        const scenario = STRESS_SCENARIOS[this.scenarioIdx];
        bodyHtml = `
        <div class="panel-card">
          <div class="case-nav">
            ${STRESS_SCENARIOS.map(
          (s, i) => `
              <button class="pill-btn ${i === this.scenarioIdx ? "active" : ""} ${this.solvedScenarios.has(s.id) ? "done" : ""}" data-case="${i}">
                Case ${i + 1}${this.solvedScenarios.has(s.id) ? " \u2713" : ""}
              </button>
            `
        ).join("")}
          </div>
          <h3 class="card-title">${scenario.title}</h3>
          <p class="card-desc">${scenario.stressDescription}</p>
        </div>

        <div class="material-grid">
          ${BIOMATERIALS.map(
          (m) => `
            <button class="mat-card ${this.selectedMaterialId === m.id ? "selected" : ""}" data-mat="${m.id}">
              <div class="mat-head">
                <span class="mat-dot" style="background:${m.color}"></span>
                <strong>${m.shortName}</strong>
              </div>
              <div class="mat-summary">${m.summary}</div>
            </button>
          `
        ).join("")}
        </div>

        <button class="primary-btn" id="btn-run-scan" ${this.scanActive ? "disabled" : ""}>
          ${this.scanActive ? "Scanning Tissue Response..." : "Run Tissue Immersion Scan"}
        </button>

        ${this.scanResult ? `<div class="feedback-banner ${this.scanResult.ok ? "ok" : "warn"}">${this.scanResult.message}</div>` : ""}
      `;
      } else if (this.subTab === "thickness") {
        const m = this.getThicknessMetrics();
        bodyHtml = `
        <div class="panel-card">
          <h3 class="card-title">Titanium Shin Plate Thickness</h3>
          <p class="card-desc">Balance strength against cyclic walking loads without stealing too much weight from the living tibia.</p>
          <div class="slider-block">
            <div class="slider-label">
              <span>Plate Thickness</span>
              <strong class="mono">${this.plateThicknessMm.toFixed(1)} mm</strong>
            </div>
            <input id="slider-thickness" type="range" min="1.5" max="8.0" step="0.1" value="${this.plateThicknessMm.toFixed(1)}" />
            <div class="range-hints">
              <span>1.5 mm (Thin)</span>
              <span>Sweet Spot</span>
              <span>8.0 mm (Thick)</span>
            </div>
          </div>

          <div class="meter-row">
            <div class="mini-meter">
              <span>Fatigue Crack Risk</span>
              <div class="bar-track"><div class="bar-fill ${m.fatigueRisk > 45 ? "coral" : "emerald"}" style="width:${m.fatigueRisk}%"></div></div>
            </div>
            <div class="mini-meter">
              <span>Stress Shielding Risk</span>
              <div class="bar-track"><div class="bar-fill ${m.shieldingRisk > 45 ? "amber" : "emerald"}" style="width:${m.shieldingRisk}%"></div></div>
            </div>
          </div>
        </div>

        <button class="primary-btn" id="btn-walk-test">Run 1-Million-Step Walk Test</button>
        <div class="feedback-banner ${this.thicknessCertified && m.status === "safe" ? "ok" : m.status === "safe" ? "info" : "warn"}">${this.thicknessFeedback}</div>
      `;
      } else {
        bodyHtml = `
        <div class="panel-card">
          <h3 class="card-title">1. Cell Adhesion Surface Coating ${this.adhesionPassed ? "\u2713" : ""}</h3>
          <div class="choice-row">
            <button class="choice-btn ${this.coatingType === "smooth" ? "active" : ""}" data-coat="smooth">Smooth</button>
            <button class="choice-btn ${this.coatingType === "sandblasted" ? "active" : ""}" data-coat="sandblasted">Sandblasted</button>
            <button class="choice-btn ${this.coatingType === "porous" ? "active" : ""}" data-coat="porous">Micro-Porous</button>
          </div>
          <button class="secondary-btn" id="btn-seed-cells">Seed Bone Cells (Binding: ${this.bindingStrength}%)</button>
        </div>

        <div class="panel-card">
          <h3 class="card-title">2. Shock Absorption Cushion ${this.shockPassed ? "\u2713" : ""}</h3>
          <div class="choice-row">
            <button class="choice-btn ${this.cushionType === "none" ? "active" : ""}" data-cush="none">None</button>
            <button class="choice-btn ${this.cushionType === "thin" ? "active" : ""}" data-cush="thin">Thin Layer</button>
            <button class="choice-btn ${this.cushionType === "trabecular" ? "active" : ""}" data-cush="trabecular">Porous Cushion</button>
          </div>
          <button class="primary-btn" id="btn-shock-test">Run Heel-Strike Impact Test</button>
        </div>

        <div class="feedback-banner ${this.adhesionPassed && this.shockPassed ? "ok" : "info"}">${this.assayFeedback}</div>
      `;
      }
      container.innerHTML = subTabsHtml + bodyHtml;
      container.querySelectorAll("[data-subtab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.setSubTab(btn.dataset.subtab);
        });
      });
      container.querySelectorAll("[data-case]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.scenarioIdx = Number(btn.dataset.case);
          this.scanResult = null;
          labAudio.playClick();
          this.cb.onControlsChanged();
        });
      });
      container.querySelectorAll("[data-mat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.selectedMaterialId = btn.dataset.mat;
          this.scanResult = null;
          labAudio.playClick();
          this.cb.onControlsChanged();
        });
      });
      container.querySelector("#btn-run-scan")?.addEventListener("click", () => {
        this.runTissueScan();
      });
      const slider = container.querySelector("#slider-thickness");
      slider?.addEventListener("input", () => {
        this.plateThicknessMm = Number(slider.value);
        this.cb.onControlsChanged();
      });
      container.querySelector("#btn-walk-test")?.addEventListener("click", () => {
        this.runWalkLoadTest();
      });
      container.querySelectorAll("[data-coat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.coatingType = btn.dataset.coat;
          labAudio.playClick();
          this.cb.onControlsChanged();
        });
      });
      container.querySelector("#btn-seed-cells")?.addEventListener("click", () => {
        this.runCellSeeding();
      });
      container.querySelectorAll("[data-cush]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.cushionType = btn.dataset.cush;
          labAudio.playClick();
          this.cb.onControlsChanged();
        });
      });
      container.querySelector("#btn-shock-test")?.addEventListener("click", () => {
        this.runShockDropTest();
      });
    }
    getStatusSummary() {
      const done = (this.solvedScenarios.size === STRESS_SCENARIOS.length ? 1 : 0) + (this.thicknessCertified ? 1 : 0) + (this.adhesionPassed && this.shockPassed ? 1 : 0);
      return {
        label: `Station 1: ${done}/3 Lab Tests Certified`,
        ready: done === 3
      };
    }
  };

  // src/stations/prostheticStation.ts
  var ProstheticStation = class {
    id = "prosthetic";
    cb;
    // Tunable myoelectric parameters
    sensorGain = 2.4;
    // 0.5 .. 3.0 (starts too hot so player sees crack risk!)
    thresholdPct = 28;
    // 10 .. 60 (%)
    dampingPct = 25;
    // 0 .. 100 (%)
    // Live simulation state
    emgHistory = new Array(110).fill(0);
    flexCommand = 0;
    // 0..1 user flex or automated test pulse
    autoTestTimer = 0;
    manualFlexing = false;
    gripForceN = 0;
    // 0..12 N (safe egg zone: 3.5 .. 6.2 N)
    eggLiftHeight = 0;
    // 0..1
    holdSafeSeconds = 0;
    eggState = "ready";
    certified = false;
    feedback = "Tune Sensor Gain, Threshold, and Force Feedback Damping, then test the Egg-Grip Challenge!";
    constructor(cb) {
      this.cb = cb;
    }
    enter() {
      this.cb.onUnlockTerm("myoelectric");
      this.cb.onUnlockTerm("force_feedback");
    }
    startEggTest() {
      this.eggState = "lifting";
      this.autoTestTimer = 3.1;
      this.holdSafeSeconds = 0;
      this.eggLiftHeight = 0;
      this.gripForceN = 0;
      labAudio.playGrip();
      this.feedback = "Reading forearm EMG signal... closing bionic fingers on egg...";
      this.cb.onControlsChanged();
    }
    setManualFlex(active) {
      if (active && this.eggState !== "lifting" && this.eggState !== "held") {
        this.eggState = "lifting";
        this.holdSafeSeconds = 0;
        this.eggLiftHeight = 0;
        labAudio.playGrip();
      }
      this.manualFlexing = active;
    }
    resetEgg() {
      this.eggState = "ready";
      this.autoTestTimer = 0;
      this.manualFlexing = false;
      this.holdSafeSeconds = 0;
      this.eggLiftHeight = 0;
      this.gripForceN = 0;
      labAudio.playClick();
      this.cb.onControlsChanged();
    }
    update(dt, time) {
      const baseNoise = 11 + Math.sin(time * 23) * 4.5 + Math.cos(time * 37) * 3.5;
      if (this.autoTestTimer > 0) {
        this.autoTestTimer = Math.max(0, this.autoTestTimer - dt);
        this.flexCommand = this.autoTestTimer > 0.25 ? 1 : 0;
      } else if (this.manualFlexing) {
        this.flexCommand = 1;
      } else {
        this.flexCommand = Math.max(0, this.flexCommand - dt * 4);
      }
      const activeMuscle = this.flexCommand * (48 + Math.sin(time * 14) * 5.5 + Math.cos(time * 29) * 3.2);
      const rawEmg = Math.min(100, Math.max(0, baseNoise + activeMuscle));
      this.emgHistory.push(rawEmg);
      if (this.emgHistory.length > 110) {
        this.emgHistory.shift();
      }
      const aboveThreshold = Math.max(0, rawEmg - this.thresholdPct);
      const amplified = aboveThreshold / 45 * this.sensorGain * 4.6;
      const feedbackStrength = this.dampingPct / 100;
      let targetForce = amplified;
      if (targetForce > 4.4 && feedbackStrength > 0.2) {
        const excess = targetForce - 4.4;
        targetForce = 4.4 + excess * (1 - feedbackStrength * 0.78);
      }
      targetForce = Math.min(11.5, Math.max(0, targetForce));
      const responseRate = 10 - feedbackStrength * 6.5;
      this.gripForceN += (targetForce - this.gripForceN) * Math.min(1, dt * responseRate);
      if (this.eggState === "lifting") {
        if (this.gripForceN > 6.5) {
          this.eggState = "cracked";
          this.autoTestTimer = 0;
          this.manualFlexing = false;
          labAudio.playCrack();
          this.feedback = "Egg Cracked! Force spiked to " + this.gripForceN.toFixed(1) + " N (> 6.5 N). Lower Sensor Gain or raise Force Feedback Damping!";
          this.cb.onControlsChanged();
        } else if (this.gripForceN >= 3.5 && this.gripForceN <= 6.3) {
          this.holdSafeSeconds += dt;
          this.eggLiftHeight = Math.min(1, this.holdSafeSeconds / 1.4);
          if (this.holdSafeSeconds >= 1.8) {
            this.eggState = "held";
            this.certified = true;
            this.autoTestTimer = 0;
            labAudio.playSuccess();
            this.feedback = "Egg Lifted Intact! Smooth myoelectric tuning held " + this.gripForceN.toFixed(1) + " N inside the safe zone.";
            this.cb.onCompleteMilestone("prostheticEggGrip", 200);
            this.cb.onControlsChanged();
          }
        } else if (this.autoTestTimer === 0 && !this.manualFlexing && this.holdSafeSeconds < 1.8) {
          this.eggState = "slipped";
          labAudio.playWarn();
          this.feedback = "Egg Slipped! Grip force stayed below 3.5 N. Try raising Sensor Gain or lowering Threshold.";
          this.cb.onControlsChanged();
        }
      }
    }
    render({ ctx, width, height, time }) {
      const oscX = 18;
      const oscY = 16;
      const oscW = width - 36;
      const oscH = Math.max(76, height * 0.24);
      ctx.fillStyle = "rgba(11, 19, 32, 0.86)";
      ctx.strokeStyle = "rgba(34, 211, 238, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(oscX, oscY, oscW, oscH, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#22d3ee";
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillText(
        `FOREARM EMG SIGNAL (\xB5V)  \u2022  THRESHOLD: ${this.thresholdPct}%`,
        oscX + 12,
        oscY + 18
      );
      const threshY = oscY + oscH - 12 - this.thresholdPct / 100 * (oscH - 34);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.8)";
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(oscX + 10, threshY);
      ctx.lineTo(oscX + oscW - 10, threshY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const len = this.emgHistory.length;
      for (let i = 0; i < len; i++) {
        const px = oscX + 10 + i / (len - 1) * (oscW - 20);
        const py = oscY + oscH - 12 - this.emgHistory[i] / 100 * (oscH - 34);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      const stageTop = oscY + oscH + 14;
      const stageH = height - stageTop - 16;
      const cx = width * 0.44;
      const tableY = stageTop + stageH * 0.84;
      const liftPx = this.eggLiftHeight * Math.min(64, stageH * 0.25);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 110, tableY);
      ctx.lineTo(cx + 110, tableY);
      ctx.stroke();
      const eggY = tableY - 34 - liftPx;
      const eggRx = 26;
      const eggRy = 34;
      const closeFrac = Math.min(1, this.gripForceN / 6);
      const spread = 66 - closeFrac * 36;
      const fingerColor = this.eggState === "cracked" ? "#fb7185" : this.gripForceN >= 3.5 && this.gripForceN <= 6.3 ? "#34d399" : "#22d3ee";
      ctx.save();
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 34, eggY - 102, 68, 34, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(cx - 24, eggY - 88, 48, 5);
      for (const dir of [-1, 1]) {
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 10;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(cx + dir * 24, eggY - 70);
        ctx.lineTo(cx + dir * (spread + 14), eggY - 30);
        ctx.lineTo(cx + dir * spread, eggY + 4);
        ctx.stroke();
        ctx.fillStyle = fingerColor;
        ctx.shadowColor = fingerColor;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(cx + dir * (spread - 3), eggY + 2, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.fillStyle = this.eggState === "cracked" ? "#fecdd3" : "#f8fafc";
      ctx.strokeStyle = this.eggState === "cracked" ? "#fb7185" : "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, eggY, eggRx, eggRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.beginPath();
      ctx.ellipse(cx - 8, eggY - 11, 5, 11, -0.3, 0, Math.PI * 2);
      ctx.fill();
      if (this.eggState === "cracked") {
        ctx.strokeStyle = "#e11d48";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx - 18, eggY - 6);
        ctx.lineTo(cx - 4, eggY + 3);
        ctx.lineTo(cx + 6, eggY - 8);
        ctx.lineTo(cx + 19, eggY + 5);
        ctx.stroke();
      }
      if (this.eggState === "lifting" && this.holdSafeSeconds > 0) {
        const prog = Math.min(1, this.holdSafeSeconds / 1.8);
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, eggY, 44, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
        ctx.stroke();
      } else if (this.eggState === "held") {
        ctx.fillStyle = "#34d399";
        ctx.font = '700 13px "Chakra Petch", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("\u2713 EGG SAFE & INTACT", cx, eggY + 52);
        ctx.textAlign = "left";
      }
      ctx.restore();
      const meterW = 34;
      const meterH = Math.max(120, stageH * 0.78);
      const meterX = width - 78;
      const meterY = stageTop + (stageH - meterH) * 0.5;
      ctx.fillStyle = "rgba(11, 19, 32, 0.88)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(meterX, meterY, meterW, meterH, 8);
      ctx.fill();
      ctx.stroke();
      const safeTopY = meterY + meterH * (1 - 6.3 / 10);
      const safeBotY = meterY + meterH * (1 - 3.5 / 10);
      ctx.fillStyle = "rgba(52, 211, 153, 0.28)";
      ctx.fillRect(meterX + 2, safeTopY, meterW - 4, safeBotY - safeTopY);
      const crackBotY = meterY + meterH * (1 - 6.5 / 10);
      ctx.fillStyle = "rgba(251, 113, 133, 0.26)";
      ctx.fillRect(meterX + 2, meterY + 2, meterW - 4, crackBotY - meterY - 2);
      const fillFrac = Math.min(1, this.gripForceN / 10);
      const fillH = fillFrac * (meterH - 4);
      ctx.fillStyle = this.gripForceN > 6.5 ? "#fb7185" : this.gripForceN >= 3.5 ? "#34d399" : "#22d3ee";
      ctx.beginPath();
      ctx.roundRect(meterX + 5, meterY + meterH - 2 - fillH, meterW - 10, fillH, 4);
      ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.font = '700 12px "Space Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText(`${this.gripForceN.toFixed(1)}N`, meterX + meterW / 2, meterY - 8);
      ctx.fillStyle = "#34d399";
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.fillText("SAFE", meterX - 22, (safeTopY + safeBotY) / 2 + 4);
      ctx.fillStyle = "#fb7185";
      ctx.fillText("CRACK", meterX - 24, meterY + 14);
      ctx.textAlign = "left";
      if (this.eggState === "ready" && Math.sin(time * 3) > 0) {
        ctx.fillStyle = "rgba(34, 211, 238, 0.8)";
        ctx.font = '600 12px "Chakra Petch", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("Target Grip: 3.5 \u2013 6.2 N", cx, tableY + 22);
        ctx.textAlign = "left";
      }
    }
    renderControls(container) {
      container.innerHTML = `
      <div class="panel-card">
        <h3 class="card-title">Myoelectric Forearm Sensor Tuner</h3>
        <p class="card-desc">Adjust signal gain, noise filter, and fingertip feedback so the bionic hand lifts the egg cleanly (3.5 \u2013 6.2 N).</p>

        <div class="slider-block">
          <div class="slider-label">
            <span>Sensor Gain (Amplification)</span>
            <strong class="mono">${this.sensorGain.toFixed(1)}\xD7</strong>
          </div>
          <input id="sl-gain" type="range" min="0.5" max="3.0" step="0.1" value="${this.sensorGain.toFixed(1)}" />
        </div>

        <div class="slider-block">
          <div class="slider-label">
            <span>Noise Threshold</span>
            <strong class="mono">${this.thresholdPct}%</strong>
          </div>
          <input id="sl-thresh" type="range" min="10" max="60" step="1" value="${this.thresholdPct}" />
        </div>

        <div class="slider-block">
          <div class="slider-label">
            <span>Grip-Force Feedback Damping</span>
            <strong class="mono">${this.dampingPct}%</strong>
          </div>
          <input id="sl-damp" type="range" min="0" max="100" step="5" value="${this.dampingPct}" />
        </div>
      </div>

      <div class="btn-row">
        <button class="primary-btn" id="btn-egg-test">Test Egg Grip</button>
        <button class="secondary-btn" id="btn-egg-flex">Hold to Flex</button>
      </div>
      ${this.eggState === "cracked" || this.eggState === "slipped" ? '<button class="ghost-btn" id="btn-egg-reset">Load Fresh Egg</button>' : ""}

      <div class="feedback-banner ${this.eggState === "held" ? "ok" : this.eggState === "cracked" || this.eggState === "slipped" ? "warn" : "info"}">${this.feedback}</div>
    `;
      const slGain = container.querySelector("#sl-gain");
      slGain?.addEventListener("input", () => {
        this.sensorGain = Number(slGain.value);
        this.cb.onControlsChanged();
      });
      const slThresh = container.querySelector("#sl-thresh");
      slThresh?.addEventListener("input", () => {
        this.thresholdPct = Number(slThresh.value);
        this.cb.onControlsChanged();
      });
      const slDamp = container.querySelector("#sl-damp");
      slDamp?.addEventListener("input", () => {
        this.dampingPct = Number(slDamp.value);
        this.cb.onControlsChanged();
      });
      container.querySelector("#btn-egg-test")?.addEventListener("click", () => {
        this.startEggTest();
      });
      const flexBtn = container.querySelector("#btn-egg-flex");
      if (flexBtn) {
        flexBtn.addEventListener("pointerdown", () => this.setManualFlex(true));
        flexBtn.addEventListener("pointerup", () => this.setManualFlex(false));
        flexBtn.addEventListener("pointerleave", () => this.setManualFlex(false));
      }
      container.querySelector("#btn-egg-reset")?.addEventListener("click", () => {
        this.resetEgg();
      });
    }
    getStatusSummary() {
      return {
        label: this.certified ? "Station 2: Egg-Grip Certified \u2713" : "Station 2: Tune Grip to Lift Egg Safely",
        ready: this.certified
      };
    }
  };

  // src/stations/stentStation.ts
  var StentStation = class {
    id = "stent";
    cb;
    // Catheter & stent state
    catheterPos = 0.16;
    // 0.1 .. 0.85 (target plaque center = 0.54)
    plaqueCenter = 0.54;
    balloonPressureAtm = 0;
    // 0 .. 14 atm (ideal: 8.0 .. 10.6 atm)
    deployed = false;
    vesselDamaged = false;
    certified = false;
    feedback = "Step 1: Guide the catheter into the narrowed amber plaque zone. Step 2: Inflate the balloon to 8.0\u201310.5 atm and deploy!";
    cells = [];
    draggingCatheter = false;
    lastWhooshAtm = 0;
    constructor(cb) {
      this.cb = cb;
      for (let i = 0; i < 34; i++) {
        this.cells.push({
          x: i / 34 + i % 3 * 0.01,
          lane: i * 37 % 100 / 50 - 1,
          speed: 0.14 + i % 5 * 0.018,
          size: 5 + i % 3 * 1.4
        });
      }
    }
    enter() {
      this.cb.onUnlockTerm("vascular_stent");
    }
    isAligned() {
      return Math.abs(this.catheterPos - this.plaqueCenter) <= 0.065;
    }
    getBloodFlowPct() {
      if (!this.isAligned() && !this.deployed) {
        return 32;
      }
      const exp = Math.min(1, this.balloonPressureAtm / 9.2);
      return Math.round(32 + exp * 66);
    }
    setPressure(atm) {
      if (this.deployed) return;
      if (!this.isAligned() && atm > 1) {
        this.feedback = "Align the catheter inside the plaque zone first before inflating the balloon!";
        labAudio.playWarn();
        this.cb.onControlsChanged();
        return;
      }
      this.balloonPressureAtm = Math.max(0, Math.min(14, atm));
      if (Math.abs(this.balloonPressureAtm - this.lastWhooshAtm) >= 2.2) {
        this.lastWhooshAtm = this.balloonPressureAtm;
        labAudio.playWhoosh();
      }
      if (this.balloonPressureAtm > 11.4) {
        this.vesselDamaged = true;
        labAudio.playWarn();
        this.feedback = "Over-Expansion Warning! Pressure above 11.4 atm stretches the arterial wall dangerously. Ease back to 8.0\u201310.5 atm!";
      } else if (this.balloonPressureAtm >= 8) {
        this.vesselDamaged = false;
        this.feedback = "Ideal Expansion Zone (" + this.balloonPressureAtm.toFixed(1) + " atm)! Blood flow restored to " + this.getBloodFlowPct() + '%. Press "Deploy & Lock Stent"!';
      } else {
        this.vesselDamaged = false;
        this.feedback = "Expanding stent... keep inflating gently until blood flow reaches >85% (8.0\u201310.5 atm).";
      }
      this.cb.onControlsChanged();
    }
    deployStent() {
      if (!this.isAligned()) {
        labAudio.playWarn();
        this.feedback = "Center the stent over the plaque zone before deploying!";
        this.cb.onControlsChanged();
        return;
      }
      if (this.balloonPressureAtm < 8) {
        labAudio.playWarn();
        this.feedback = "Stent is under-expanded! Inflate to at least 8.0 atm to restore healthy blood flow.";
        this.cb.onControlsChanged();
        return;
      }
      if (this.balloonPressureAtm > 11.4) {
        labAudio.playCrack();
        this.feedback = "Too much pressure! Ease pressure below 11.0 atm so you do not injure the vessel wall.";
        this.cb.onControlsChanged();
        return;
      }
      this.deployed = true;
      this.certified = true;
      labAudio.playSuccess();
      this.feedback = "Stent Deployed Cleanly! Balloon deflated and catheter withdrawn\u2014healthy blood flow is permanently restored.";
      this.cb.onCompleteMilestone("vascularStent", 200);
      this.cb.onControlsChanged();
    }
    resetProcedure() {
      this.deployed = false;
      this.vesselDamaged = false;
      this.catheterPos = 0.16;
      this.balloonPressureAtm = 0;
      this.lastWhooshAtm = 0;
      labAudio.playClick();
      this.feedback = "Ready for a fresh catheter run. Guide to plaque and inflate safely!";
      this.cb.onControlsChanged();
    }
    handleCanvasPointerDown(x, y, width, height) {
      if (this.deployed) return;
      if (y > height * 0.25 && y < height * 0.78) {
        this.draggingCatheter = true;
        this.updateCatheterFromX(x, width);
      }
    }
    handleCanvasPointerMove(x, _y, width, _height, isDown) {
      if (this.draggingCatheter && isDown && !this.deployed) {
        this.updateCatheterFromX(x, width);
      }
    }
    handleCanvasPointerUp() {
      this.draggingCatheter = false;
    }
    updateCatheterFromX(x, width) {
      const pad = 28;
      const norm = Math.max(0.1, Math.min(0.84, (x - pad) / (width - pad * 2)));
      this.catheterPos = norm;
      if (this.isAligned()) {
        this.feedback = "Target Aligned! Now inflate the balloon to 8.0\u201310.5 atm to expand the stent.";
      }
      this.cb.onControlsChanged();
    }
    update(dt, _time) {
      const flowFactor = this.getBloodFlowPct() / 100;
      for (const c of this.cells) {
        const nearPlaque = Math.abs(c.x - this.plaqueCenter) < 0.15;
        const spd = c.speed * (0.45 + flowFactor * 1.15) * (nearPlaque ? 1.25 : 1);
        c.x += spd * dt;
        if (c.x > 1.04) c.x = -0.04;
      }
    }
    render({ ctx, width, height, time }) {
      const cy = height * 0.52;
      const baseHalfH = Math.min(82, height * 0.23);
      const pulse = Math.sin(time * 5.2) * 2.5;
      const aligned = this.isAligned();
      const expansion = aligned || this.deployed ? Math.min(1.28, this.balloonPressureAtm / 9.4) : 0;
      const overExpanded = this.balloonPressureAtm > 11.4;
      ctx.save();
      const badge = `CORONARY ARTERY FLUOROSCOPY  \u2022  BLOOD FLOW: ${this.getBloodFlowPct()}%`;
      ctx.font = '700 11px "Space Mono", monospace';
      const bw = ctx.measureText(badge).width + 20;
      ctx.fillStyle = "rgba(11, 19, 32, 0.86)";
      ctx.strokeStyle = overExpanded ? "#fb7185" : "#22d3ee";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(18, 16, bw, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = overExpanded ? "#fb7185" : "#22d3ee";
      ctx.fillText(badge, 28, 32);
      ctx.restore();
      const plaqueX = width * this.plaqueCenter;
      const plaqueW = width * 0.24;
      const plaqueBulge = Math.max(8, baseHalfH * 0.62 * (1 - Math.min(1, expansion) * 0.84));
      const wallStretch = overExpanded ? (this.balloonPressureAtm - 11.4) * 5.5 : 0;
      const getHalfLumen = (nx) => {
        const dist = Math.abs(nx - this.plaqueCenter) / 0.13;
        const bump = dist < 1 ? Math.cos(dist * Math.PI * 0.5) ** 2 : 0;
        return baseHalfH + pulse + bump * wallStretch - bump * plaqueBulge;
      };
      ctx.fillStyle = "rgba(159, 18, 57, 0.24)";
      ctx.beginPath();
      ctx.moveTo(0, cy - baseHalfH - 14 - pulse);
      for (let i = 0; i <= 40; i++) {
        const nx = i / 40;
        const dist = Math.abs(nx - this.plaqueCenter) / 0.14;
        const bump = dist < 1 ? Math.cos(dist * Math.PI * 0.5) ** 2 : 0;
        ctx.lineTo(nx * width, cy - baseHalfH - 14 - pulse - bump * wallStretch);
      }
      for (let i = 40; i >= 0; i--) {
        const nx = i / 40;
        const dist = Math.abs(nx - this.plaqueCenter) / 0.14;
        const bump = dist < 1 ? Math.cos(dist * Math.PI * 0.5) ** 2 : 0;
        ctx.lineTo(nx * width, cy + baseHalfH + 14 + pulse + bump * wallStretch);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = overExpanded ? "#fb7185" : "#f43f5e";
      ctx.lineWidth = overExpanded ? 3.5 : 2.5;
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const nx = i / 40;
          const dist = Math.abs(nx - this.plaqueCenter) / 0.14;
          const bump = dist < 1 ? Math.cos(dist * Math.PI * 0.5) ** 2 : 0;
          const wy = cy + sign * (baseHalfH + pulse + bump * wallStretch);
          if (i === 0) ctx.moveTo(nx * width, wy);
          else ctx.lineTo(nx * width, wy);
        }
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(245, 158, 11, 0.65)";
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 1.5;
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        const startX = plaqueX - plaqueW * 0.55;
        const endX = plaqueX + plaqueW * 0.55;
        const outerY = cy + sign * (baseHalfH + pulse);
        ctx.moveTo(startX, outerY);
        ctx.quadraticCurveTo(plaqueX, outerY - sign * plaqueBulge * 1.65, endX, outerY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      for (const cell of this.cells) {
        const px = cell.x * width;
        const halfL = Math.max(12, getHalfLumen(cell.x) - 8);
        const py = cy + cell.lane * halfL * 0.78;
        ctx.fillStyle = "rgba(244, 63, 94, 0.85)";
        ctx.beginPath();
        ctx.ellipse(px, py, cell.size * 1.25, cell.size * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!this.deployed) {
        ctx.strokeStyle = aligned ? "#34d399" : "rgba(34, 211, 238, 0.55)";
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(plaqueX - plaqueW * 0.36, cy - baseHalfH - 22, plaqueW * 0.72, (baseHalfH + 22) * 2);
        ctx.setLineDash([]);
        ctx.fillStyle = aligned ? "#34d399" : "#94a3b8";
        ctx.font = '700 11px "Chakra Petch", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(aligned ? "TARGET ALIGNED \u2713" : "STENOSIS TARGET ZONE", plaqueX, cy - baseHalfH - 28);
        ctx.textAlign = "left";
      }
      const stentCenterX = this.deployed ? plaqueX : this.catheterPos * width;
      const stentHalfW = plaqueW * 0.34;
      const stentHalfH = 11 + expansion * (baseHalfH - 18);
      if (!this.deployed) {
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, cy);
        ctx.lineTo(stentCenterX + stentHalfW + 24, cy);
        ctx.stroke();
        if (this.balloonPressureAtm > 0.2) {
          ctx.fillStyle = overExpanded ? "rgba(251, 113, 133, 0.38)" : "rgba(34, 211, 238, 0.30)";
          ctx.strokeStyle = overExpanded ? "#fb7185" : "#22d3ee";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(
            stentCenterX - stentHalfW - 6,
            cy - stentHalfH + 3,
            (stentHalfW + 6) * 2,
            (stentHalfH - 3) * 2,
            12
          );
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.save();
      ctx.strokeStyle = this.deployed ? "#34d399" : overExpanded ? "#fb7185" : "#e2e8f0";
      ctx.lineWidth = 2.2;
      const cols = 6;
      const x0 = stentCenterX - stentHalfW;
      const stepX = stentHalfW * 2 / cols;
      ctx.beginPath();
      for (let i = 0; i < cols; i++) {
        const lx = x0 + i * stepX;
        const rx = lx + stepX;
        ctx.moveTo(lx, cy - stentHalfH);
        ctx.lineTo(rx, cy + stentHalfH);
        ctx.moveTo(lx, cy + stentHalfH);
        ctx.lineTo(rx, cy - stentHalfH);
      }
      ctx.moveTo(x0, cy - stentHalfH);
      ctx.lineTo(x0 + stentHalfW * 2, cy - stentHalfH);
      ctx.moveTo(x0, cy + stentHalfH);
      ctx.lineTo(x0 + stentHalfW * 2, cy + stentHalfH);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#94a3b8";
      ctx.font = '600 12px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(
        this.deployed ? "\u2713 Minimally Invasive Stent Deployed \u2014 Healthy Arterial Flow Restored" : "Tip: Drag directly on the artery or use the Catheter Slider to position the stent",
        width * 0.5,
        height - 16
      );
      ctx.textAlign = "left";
    }
    renderControls(container) {
      const aligned = this.isAligned();
      const flow = this.getBloodFlowPct();
      container.innerHTML = `
      <div class="panel-card">
        <h3 class="card-title">Minimally Invasive Stent Deployment</h3>
        <p class="card-desc">Thread the catheter to the plaque bottleneck, inflate the balloon safely (8.0\u201310.5 atm), and lock the mesh stent open.</p>

        <div class="slider-block">
          <div class="slider-label">
            <span>1. Catheter Position</span>
            <strong class="mono">${aligned ? "ALIGNED \u2713" : Math.round(this.catheterPos * 100) + "%"}</strong>
          </div>
          <input id="sl-cath" type="range" min="0.12" max="0.82" step="0.01" value="${this.catheterPos.toFixed(2)}" ${this.deployed ? "disabled" : ""} />
        </div>

        <div class="slider-block">
          <div class="slider-label">
            <span>2. Balloon Pressure</span>
            <strong class="mono">${this.balloonPressureAtm.toFixed(1)} atm</strong>
          </div>
          <input id="sl-atm" type="range" min="0" max="14" step="0.2" value="${this.balloonPressureAtm.toFixed(1)}" ${this.deployed ? "disabled" : ""} />
          <div class="range-hints">
            <span>0 atm</span>
            <span>Safe: 8.0\u201310.5</span>
            <span>14 atm (Tear!)</span>
          </div>
        </div>

        <div class="meter-row">
          <div class="mini-meter">
            <span>Blood Flow Restored (${flow}%)</span>
            <div class="bar-track"><div class="bar-fill ${flow >= 85 ? "emerald" : "cyan"}" style="width:${flow}%"></div></div>
          </div>
          <div class="mini-meter">
            <span>Vessel Wall Stress</span>
            <div class="bar-track"><div class="bar-fill ${this.balloonPressureAtm > 11.4 ? "coral" : "emerald"}" style="width:${Math.min(100, Math.round(this.balloonPressureAtm / 13 * 100))}%"></div></div>
          </div>
        </div>
      </div>

      <div class="btn-row">
        <button class="primary-btn" id="btn-deploy-stent" ${this.deployed ? "disabled" : ""}>
          ${this.deployed ? "Stent Deployed \u2713" : "Deploy & Lock Stent"}
        </button>
        ${this.deployed ? '<button class="secondary-btn" id="btn-reset-stent">Run Again</button>' : ""}
      </div>

      <div class="feedback-banner ${this.deployed ? "ok" : this.vesselDamaged ? "warn" : "info"}">${this.feedback}</div>
    `;
      const slCath = container.querySelector("#sl-cath");
      slCath?.addEventListener("input", () => {
        this.catheterPos = Number(slCath.value);
        if (this.isAligned()) {
          this.feedback = "Target Aligned! Now inflate the balloon to 8.0\u201310.5 atm to expand the stent.";
        }
        this.cb.onControlsChanged();
      });
      const slAtm = container.querySelector("#sl-atm");
      slAtm?.addEventListener("input", () => {
        this.setPressure(Number(slAtm.value));
      });
      container.querySelector("#btn-deploy-stent")?.addEventListener("click", () => {
        this.deployStent();
      });
      container.querySelector("#btn-reset-stent")?.addEventListener("click", () => {
        this.resetProcedure();
      });
    }
    getStatusSummary() {
      return {
        label: this.certified ? "Station 3: Vascular Stent Deployed \u2713" : "Station 3: Deploy Stent Safely",
        ready: this.certified
      };
    }
  };

  // src/main.ts
  var SAVE_KEY = "lifeline_device_lab_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    tutorialDone: false,
    score: 0,
    milestones: {
      biomaterialsMatch: false,
      tibiaThickness: false,
      cellAdhesionAndShock: false,
      prostheticEggGrip: false,
      vascularStent: false
    },
    unlockedTerms: [],
    activeStation: "biomaterials"
  };
  function hydrateSave(raw) {
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_SAVE);
    }
    const r = raw;
    const m = r.milestones && typeof r.milestones === "object" ? r.milestones : {};
    const validStations = ["biomaterials", "prosthetic", "stent"];
    const activeStation = validStations.includes(r.activeStation) ? r.activeStation : "biomaterials";
    return {
      schemaVersion: 1,
      tutorialDone: Boolean(r.tutorialDone),
      score: Number.isFinite(r.score) ? Math.max(0, Math.min(1e3, Number(r.score))) : 0,
      milestones: {
        biomaterialsMatch: Boolean(m.biomaterialsMatch),
        tibiaThickness: Boolean(m.tibiaThickness),
        cellAdhesionAndShock: Boolean(m.cellAdhesionAndShock),
        prostheticEggGrip: Boolean(m.prostheticEggGrip),
        vascularStent: Boolean(m.vascularStent)
      },
      unlockedTerms: Array.isArray(r.unlockedTerms) ? r.unlockedTerms.filter((id) => typeof id === "string" && id in VOCAB_BY_ID) : [],
      activeStation
    };
  }
  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }
  var LifelineDeviceLabApp = class {
    save = structuredClone(DEFAULT_SAVE);
    screen = "title";
    paused = false;
    simTime = 0;
    lastRaf = 0;
    bgCanvas;
    bgCtx;
    simCanvas;
    simCtx;
    sprites = {
      bg: null,
      tibia: null,
      prosthetic: null,
      stent: null
    };
    stations;
    biomaterialsStation;
    prostheticStation;
    stentStation;
    dialogQueue = [];
    activeDialog = null;
    pointerDownOnCanvas = false;
    controlsDirty = true;
    async boot() {
      this.bgCanvas = document.getElementById("bg-canvas");
      this.bgCtx = this.bgCanvas.getContext("2d");
      this.simCanvas = document.getElementById("sim-canvas");
      this.simCtx = this.simCanvas.getContext("2d");
      this.createStations();
      this.bindGlobalUi();
      this.bindCanvasInput();
      this.exposeWindowHandle();
      const [savedRaw, bg, tibia, prosthetic, stent] = await Promise.all([
        loadState(SAVE_KEY, null).catch(() => null),
        loadImage("assets/backgrounds/lab_studio_bg.png"),
        loadImage("assets/sprites/device_tibia_implant.png"),
        loadImage("assets/sprites/device_prosthetic_hand.png"),
        loadImage("assets/sprites/device_vascular_stent.png")
      ]);
      this.sprites = { bg, tibia, prosthetic, stent };
      this.save = hydrateSave(savedRaw);
      this.syncMilestonesIntoStations();
      this.updateTitleResumeLabel();
      this.updateTopHud();
      void labAudio.init();
      registerAutoSave(() => ({ [SAVE_KEY]: this.save }), {
        intervalMs: 12e3,
        key: SAVE_KEY
      });
      this.resizeCanvases();
      window.addEventListener("resize", () => this.resizeCanvases());
      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => this.resizeCanvases());
        const wrap = document.getElementById("sim-stage-wrap");
        if (wrap) ro.observe(wrap);
      }
      this.lastRaf = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }
    createStations() {
      this.biomaterialsStation = new BiomaterialsStation({
        onUnlockTerm: (termId) => this.unlockTerm(termId),
        onCompleteMilestone: (key, pts) => this.completeMilestone(key, pts),
        onControlsChanged: () => {
          this.controlsDirty = true;
        }
      });
      this.prostheticStation = new ProstheticStation({
        onUnlockTerm: (termId) => this.unlockTerm(termId),
        onCompleteMilestone: (key, pts) => this.completeMilestone(key, pts),
        onControlsChanged: () => {
          this.controlsDirty = true;
        }
      });
      this.stentStation = new StentStation({
        onUnlockTerm: (termId) => this.unlockTerm(termId),
        onCompleteMilestone: (key, pts) => this.completeMilestone(key, pts),
        onControlsChanged: () => {
          this.controlsDirty = true;
        }
      });
      this.stations = {
        biomaterials: this.biomaterialsStation,
        prosthetic: this.prostheticStation,
        stent: this.stentStation
      };
    }
    syncMilestonesIntoStations() {
      if (this.save.milestones.tibiaThickness) {
        this.biomaterialsStation.thicknessCertified = true;
      }
      if (this.save.milestones.cellAdhesionAndShock) {
        this.biomaterialsStation.adhesionPassed = true;
        this.biomaterialsStation.shockPassed = true;
      }
      if (this.save.milestones.prostheticEggGrip) {
        this.prostheticStation.certified = true;
      }
      if (this.save.milestones.vascularStent) {
        this.stentStation.certified = true;
      }
    }
    updateTitleResumeLabel() {
      const startBtn = document.getElementById("btn-start-lab");
      if (!startBtn) return;
      const count = this.getCompletedMilestoneCount();
      startBtn.textContent = count > 0 ? `Continue Lab (${count}/5 Certified)` : "Start Lab Session";
    }
    bindGlobalUi() {
      document.getElementById("btn-start-lab")?.addEventListener("click", () => {
        labAudio.unlockAndStartBgm();
        labAudio.playClick();
        this.startLab();
      });
      document.querySelectorAll("[data-station-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          labAudio.unlockAndStartBgm();
          labAudio.playClick();
          const target = btn.dataset.stationTab;
          if (target === "report") {
            this.openReport();
          } else {
            this.selectStation(target);
          }
        });
      });
      document.getElementById("btn-notebook")?.addEventListener("click", () => {
        labAudio.playClick();
        this.openNotebook();
      });
      document.getElementById("btn-close-notebook")?.addEventListener("click", () => {
        labAudio.playClick();
        this.closeNotebook();
      });
      document.getElementById("btn-mute")?.addEventListener("click", () => {
        const muted = labAudio.toggleMute();
        this.updateMuteButton(muted);
      });
      document.getElementById("mentor-confirm")?.addEventListener("click", () => {
        labAudio.playClick();
        const current = this.activeDialog;
        this.activeDialog = null;
        document.getElementById("mentor-modal")?.classList.add("hidden");
        this.syncModalBodyState();
        current?.onConfirm?.();
        this.showNextDialog();
      });
      document.getElementById("mentor-skip")?.addEventListener("click", () => {
        labAudio.playClick();
        this.dialogQueue = [];
        this.activeDialog = null;
        this.save.tutorialDone = true;
        void saveState(SAVE_KEY, this.save);
        document.getElementById("mentor-modal")?.classList.add("hidden");
        this.syncModalBodyState();
      });
      document.getElementById("btn-reset-progress")?.addEventListener("click", () => {
        labAudio.playClick();
        void this.resetAllProgress();
      });
      document.getElementById("btn-back-to-lab")?.addEventListener("click", () => {
        labAudio.playClick();
        this.selectStation(this.save.activeStation);
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen !== "playing") return;
        if (e.key === "1") this.selectStation("biomaterials");
        else if (e.key === "2") this.selectStation("prosthetic");
        else if (e.key === "3") this.selectStation("stent");
        else if (e.key === " " && this.save.activeStation === "prosthetic") {
          e.preventDefault();
          this.prostheticStation.setManualFlex(true);
        } else if (e.key === "Escape") {
          this.closeNotebook();
        }
      });
      window.addEventListener("keyup", (e) => {
        if (e.key === " " && this.save.activeStation === "prosthetic") {
          this.prostheticStation.setManualFlex(false);
        }
      });
    }
    bindCanvasInput() {
      const getPos = (e) => {
        const rect = this.simCanvas.getBoundingClientRect();
        return {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          w: rect.width,
          h: rect.height
        };
      };
      this.simCanvas.addEventListener("pointerdown", (e) => {
        labAudio.unlockAndStartBgm();
        this.pointerDownOnCanvas = true;
        const p = getPos(e);
        const st = this.stations[this.save.activeStation];
        st.handleCanvasPointerDown?.(p.x, p.y, p.w, p.h);
      });
      this.simCanvas.addEventListener("pointermove", (e) => {
        if (!this.pointerDownOnCanvas) return;
        const p = getPos(e);
        const st = this.stations[this.save.activeStation];
        st.handleCanvasPointerMove?.(p.x, p.y, p.w, p.h, this.pointerDownOnCanvas);
      });
      window.addEventListener("pointerup", () => {
        if (!this.pointerDownOnCanvas) return;
        this.pointerDownOnCanvas = false;
        const st = this.stations[this.save.activeStation];
        st.handleCanvasPointerUp?.();
      });
    }
    startLab() {
      this.screen = "playing";
      document.getElementById("title-overlay")?.classList.add("hidden");
      document.getElementById("app-shell")?.classList.remove("hidden");
      document.getElementById("report-view")?.classList.add("hidden");
      document.getElementById("workspace-grid")?.classList.remove("hidden");
      this.resizeCanvases();
      this.selectStation(this.save.activeStation, false);
      this.updateMuteButton(labAudio.isMuted());
      if (!this.save.tutorialDone) {
        this.enqueueTutorial();
      }
    }
    enqueueTutorial() {
      TUTORIAL_STEPS.forEach((step, idx) => {
        this.enqueueDialog({
          badge: step.badge,
          title: step.title,
          body: step.body,
          calloutTitle: step.calloutTitle,
          calloutBody: step.calloutBody,
          buttonLabel: step.buttonLabel,
          stepIndicator: `Step ${idx + 1} of ${TUTORIAL_STEPS.length}`,
          onConfirm: idx === TUTORIAL_STEPS.length - 1 ? () => {
            this.save.tutorialDone = true;
            void saveState(SAVE_KEY, this.save);
            this.unlockTerm("biocompatibility");
          } : void 0
        });
      });
    }
    selectStation(station, triggerEnter = true) {
      this.save.activeStation = station;
      this.screen = "playing";
      document.getElementById("report-view")?.classList.add("hidden");
      document.getElementById("workspace-grid")?.classList.remove("hidden");
      if (triggerEnter || this.save.tutorialDone) {
        this.stations[station].enter();
      }
      this.controlsDirty = true;
      this.updateTopHud();
      this.resizeCanvases();
      void saveState(SAVE_KEY, this.save);
    }
    openReport() {
      this.screen = "report";
      document.getElementById("workspace-grid")?.classList.add("hidden");
      const reportEl = document.getElementById("report-view");
      if (reportEl) {
        reportEl.classList.remove("hidden");
        this.renderReportContent();
      }
      this.updateTopHud();
    }
    renderReportContent() {
      const done = this.getCompletedMilestoneCount();
      const rank = done === 5 ? "Chief Biomedical Device Engineer" : done >= 3 ? "Clinical Systems Designer" : "Junior Biomedical Engineer";
      const rankEl = document.getElementById("report-rank");
      const scoreEl = document.getElementById("report-score");
      const listEl = document.getElementById("report-milestones");
      const rwEl = document.getElementById("report-realworld");
      if (rankEl) rankEl.textContent = rank;
      if (scoreEl) scoreEl.textContent = `${this.save.score} / 1000 PTS  \u2022  ${done}/5 CERTIFIED`;
      const items = [
        { key: "biomaterialsMatch", title: "Biomaterials Compatibility Match (3 Body Sites)", station: "Station 1A" },
        { key: "tibiaThickness", title: "Titanium Tibia Plate Load & Fatigue Balance", station: "Station 1B" },
        { key: "cellAdhesionAndShock", title: "Porous Cell Adhesion & Shock Cushion Assays", station: "Station 1C" },
        { key: "prostheticEggGrip", title: "Myoelectric Prosthetic Egg-Grip Calibration", station: "Station 2" },
        { key: "vascularStent", title: "Minimally Invasive Vascular Stent Deployment", station: "Station 3" }
      ];
      if (listEl) {
        listEl.innerHTML = items.map((it) => {
          const ok = this.save.milestones[it.key];
          return `
            <div class="report-item ${ok ? "done" : ""}">
              <span class="report-check">${ok ? "\u2713" : "\u25CB"}</span>
              <div>
                <strong>${it.title}</strong>
                <div class="report-sub">${it.station} \u2022 ${ok ? "Certified Safe" : "Pending Lab Test"}</div>
              </div>
            </div>
          `;
        }).join("");
      }
      if (rwEl) {
        rwEl.innerHTML = REAL_WORLD_CONNECTIONS.map(
          (c) => `
          <div class="rw-card">
            <div class="rw-tag">${c.station}</div>
            <h4>${c.title}</h4>
            <p>${c.text}</p>
          </div>
        `
        ).join("");
      }
    }
    unlockTerm(termId) {
      const term = VOCAB_BY_ID[termId];
      if (!term) return;
      if (this.save.unlockedTerms.includes(termId)) return;
      this.save.unlockedTerms.push(termId);
      this.updateTopHud();
      void saveState(SAVE_KEY, this.save);
      this.enqueueDialog({
        badge: `Lab Notebook \u2022 New Concept`,
        title: `${term.term}`,
        body: `${term.simpleDefinition}`,
        calloutTitle: `Pronounced: ${term.pronunciation} \u2014 Real-World Connection`,
        calloutBody: `${term.realWorldExample} (${term.keyTakeaway})`,
        buttonLabel: "Save to Lab Notebook"
      });
    }
    completeMilestone(key, points) {
      if (this.save.milestones[key]) return;
      this.save.milestones[key] = true;
      this.save.score = Math.min(1e3, this.save.score + points);
      this.updateTopHud();
      void saveState(SAVE_KEY, this.save);
      const completed = this.getCompletedMilestoneCount();
      if (completed === 5) {
        this.enqueueDialog({
          badge: "Lab Certification Complete!",
          title: "All 5 Biomedical Challenges Certified!",
          body: "Outstanding engineering! You balanced bone implant loads, tuned a gentle myoelectric prosthetic hand, and restored blood flow with a vascular stent.",
          calloutTitle: "Final Score: " + this.save.score + " / 1000",
          calloutBody: "Open the Summary Report tab to review your certification and real-world biomedical engineering connections.",
          buttonLabel: "View Summary Report",
          onConfirm: () => this.openReport()
        });
      }
    }
    enqueueDialog(data) {
      this.dialogQueue.push(data);
      if (!this.activeDialog) {
        this.showNextDialog();
      }
    }
    showNextDialog() {
      if (this.activeDialog || this.dialogQueue.length === 0) return;
      const next = this.dialogQueue.shift();
      this.activeDialog = next;
      const modal = document.getElementById("mentor-modal");
      if (!modal) return;
      const set = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      };
      set("mentor-badge", next.badge);
      set("mentor-title", next.title);
      set("mentor-body", next.body);
      set("mentor-callout-title", next.calloutTitle || "");
      set("mentor-callout-body", next.calloutBody || "");
      set("mentor-confirm", next.buttonLabel || "Got It");
      const calloutBox = document.getElementById("mentor-callout");
      calloutBox?.classList.toggle("hidden", !next.calloutBody);
      const skipBtn = document.getElementById("mentor-skip");
      skipBtn?.classList.toggle("hidden", !next.stepIndicator);
      modal.classList.remove("hidden");
      this.syncModalBodyState();
    }
    syncModalBodyState() {
      const mentorOpen = !document.getElementById("mentor-modal")?.classList.contains("hidden");
      const nbOpen = !document.getElementById("notebook-modal")?.classList.contains("hidden");
      document.body.classList.toggle("modal-open", mentorOpen || nbOpen);
      if (!mentorOpen && !nbOpen) {
        this.resizeCanvases();
      }
    }
    openNotebook() {
      const drawer = document.getElementById("notebook-modal");
      const list = document.getElementById("notebook-terms");
      if (!drawer || !list) return;
      list.innerHTML = VOCAB_TERMS.map((t) => {
        const unlocked = this.save.unlockedTerms.includes(t.id);
        return `
        <div class="vocab-card ${unlocked ? "unlocked" : "locked"}">
          <div class="vocab-head">
            <strong>${unlocked ? t.term : "Locked Concept"}</strong>
            <span class="vocab-tag">${unlocked ? t.pronunciation : `Explore ${t.station}`}</span>
          </div>
          ${unlocked ? `<p class="vocab-def">${t.simpleDefinition}</p>
                 <div class="vocab-rw"><strong>Real-World:</strong> ${t.realWorldExample}</div>` : `<p class="vocab-def muted">Visit this station and run lab tests to unlock this term in your Lab Notebook.</p>`}
        </div>
      `;
      }).join("");
      drawer.classList.remove("hidden");
      this.syncModalBodyState();
    }
    closeNotebook() {
      document.getElementById("notebook-modal")?.classList.add("hidden");
      this.syncModalBodyState();
    }
    async resetAllProgress() {
      await deleteState(SAVE_KEY).catch(() => {
      });
      this.save = structuredClone(DEFAULT_SAVE);
      this.save.tutorialDone = true;
      this.createStations();
      this.selectStation("biomaterials");
      this.updateTopHud();
    }
    getCompletedMilestoneCount() {
      return Object.values(this.save.milestones).filter(Boolean).length;
    }
    updateTopHud() {
      document.querySelectorAll("[data-station-tab]").forEach((btn) => {
        const t = btn.dataset.stationTab;
        const isActive = this.screen === "report" && t === "report" || this.screen === "playing" && t === this.save.activeStation;
        btn.classList.toggle("active", isActive);
      });
      const scoreEl = document.getElementById("hud-score");
      if (scoreEl) scoreEl.textContent = `${this.save.score} PTS`;
      const nbEl = document.getElementById("hud-notebook-count");
      if (nbEl) nbEl.textContent = `${this.save.unlockedTerms.length}/${VOCAB_TERMS.length}`;
    }
    updateMuteButton(muted) {
      const btn = document.getElementById("btn-mute");
      if (btn) {
        btn.textContent = muted ? "Audio: Off" : "Audio: On";
        btn.setAttribute("aria-pressed", String(muted));
      }
    }
    resizeCanvases() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bw = window.innerWidth;
      const bh = window.innerHeight;
      if (this.bgCanvas.width !== Math.round(bw * dpr) || this.bgCanvas.height !== Math.round(bh * dpr)) {
        this.bgCanvas.width = Math.round(bw * dpr);
        this.bgCanvas.height = Math.round(bh * dpr);
        this.bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      const wrap = document.getElementById("sim-stage-wrap");
      if (wrap && wrap.clientWidth > 0 && wrap.clientHeight > 0) {
        const sw = wrap.clientWidth;
        const sh = wrap.clientHeight;
        if (this.simCanvas.width !== Math.round(sw * dpr) || this.simCanvas.height !== Math.round(sh * dpr)) {
          this.simCanvas.width = Math.round(sw * dpr);
          this.simCanvas.height = Math.round(sh * dpr);
          this.simCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      }
    }
    stepSimulation(dt) {
      this.simTime += dt;
      if (this.screen === "playing") {
        this.stations[this.save.activeStation].update(dt, this.simTime);
      }
    }
    renderBackground() {
      const ctx = this.bgCtx;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);
      if (this.sprites.bg) {
        const img = this.sprites.bg;
        const scale = Math.max(w / img.width, h / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.globalAlpha = 0.72;
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = "#0b1320";
        ctx.fillRect(0, 0, w, h);
      }
      if (this.screen === "title") {
        ctx.save();
        ctx.strokeStyle = "rgba(34, 211, 238, 0.28)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        const baseY = h * 0.78;
        for (let x = 0; x <= w; x += 6) {
          const phase = ((x * 0.015 - this.simTime * 1.4) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          let spike = 0;
          if (phase > 2.6 && phase < 3.4) {
            spike = Math.sin((phase - 2.6) * 7.8) * 34;
          }
          const y = baseY - spike;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }
    }
    renderActiveStation(dt) {
      if (this.screen !== "playing") return;
      const wrap = document.getElementById("sim-stage-wrap");
      if (!wrap || wrap.clientWidth === 0 || wrap.clientHeight === 0) return;
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      const ctx = this.simCtx;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      const active = this.stations[this.save.activeStation];
      active.render({
        ctx,
        width: w,
        height: h,
        time: this.simTime,
        dt,
        sprites: this.sprites
      });
      if (this.controlsDirty) {
        this.controlsDirty = false;
        const deck = document.getElementById("control-deck");
        if (deck) {
          active.renderControls(deck);
        }
      }
    }
    loop(now) {
      const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastRaf) / 1e3));
      this.lastRaf = now;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.renderBackground();
      this.renderActiveStation(dt);
      this.syncWindowHandleState();
      requestAnimationFrame((t) => this.loop(t));
    }
    syncWindowHandleState() {
      if (!window.game) return;
      window.game.state.screen = this.screen;
      window.game.state.station = this.save.activeStation;
      window.game.state.score = this.save.score;
      window.game.state.milestonesCompleted = this.getCompletedMilestoneCount();
      window.game.state.tutorialDone = this.save.tutorialDone;
    }
    exposeWindowHandle() {
      window.game = {
        state: {
          screen: this.screen,
          station: this.save.activeStation,
          score: this.save.score,
          lives: 3,
          milestonesCompleted: 0,
          totalMilestones: 5,
          tutorialDone: false,
          player: { x: 0, y: 0 }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds / (1 / 60)));
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(1 / 60);
          }
          this.renderBackground();
          this.renderActiveStation(1 / 60);
          this.syncWindowHandleState();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        selectStation: (station) => {
          if (this.screen === "title") this.startLab();
          this.selectStation(station);
        },
        openReport: () => {
          if (this.screen === "title") this.startLab();
          this.openReport();
        }
      };
    }
  };
  document.addEventListener("DOMContentLoaded", () => {
    const app = new LifelineDeviceLabApp();
    void app.boot();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY29udGVudC50cyIsICIuLi9zcmMvc3RhdGlvbnMvYmlvbWF0ZXJpYWxzU3RhdGlvbi50cyIsICIuLi9zcmMvc3RhdGlvbnMvcHJvc3RoZXRpY1N0YXRpb24udHMiLCAiLi4vc3JjL3N0YXRpb25zL3N0ZW50U3RhdGlvbi50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBTRlhfVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vY2xpbmljYWxfc3R1ZGlvX2JnbS5tcDMnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgc2NhbjogJ2Fzc2V0cy9hdWRpby9zZnhfc2Nhbi53YXYnLFxuICBjaGltZTogJ2Fzc2V0cy9hdWRpby9zZnhfY2hpbWUud2F2JyxcbiAgc3VjY2VzczogJ2Fzc2V0cy9hdWRpby9zZnhfc3VjY2Vzcy53YXYnLFxuICB3YXJuOiAnYXNzZXRzL2F1ZGlvL3NmeF93YXJuLndhdicsXG4gIGdyaXA6ICdhc3NldHMvYXVkaW8vc2Z4X2dyaXAud2F2JyxcbiAgY3JhY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NyYWNrLndhdicsXG4gIHdob29zaDogJ2Fzc2V0cy9hdWRpby9zZnhfd2hvb3NoLndhdicsXG4gIHRodW1wOiAnYXNzZXRzL2F1ZGlvL3NmeF90aHVtcC53YXYnLFxufTtcblxuY2xhc3MgTGFiQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdsaWZlbGluZV9sYWJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZChTRlhfVFJBQ0tTKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEF1ZGlvIGRlY29kZSBjYW4gZmFpbCBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHM7IGNvbnRpbnVlIHNpbGVudGx5XG4gICAgfVxuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNSwgaml0dGVyOiAwLjA1IH0pO1xuICB9XG5cbiAgcGxheVNjYW4oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3NjYW4nLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgfVxuXG4gIHBsYXlDaGltZShwaXRjaFJhdGUgPSAxKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2NoaW1lJywgeyB2b2x1bWU6IDAuNTUsIHJhdGU6IHBpdGNoUmF0ZSB9KTtcbiAgfVxuXG4gIHBsYXlTdWNjZXNzKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdzdWNjZXNzJywgeyB2b2x1bWU6IDAuNiB9KTtcbiAgfVxuXG4gIHBsYXlXYXJuKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCd3YXJuJywgeyB2b2x1bWU6IDAuNSB9KTtcbiAgfVxuXG4gIHBsYXlHcmlwKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdncmlwJywgeyB2b2x1bWU6IDAuNDIgfSk7XG4gIH1cblxuICBwbGF5Q3JhY2soKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2NyYWNrJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gIH1cblxuICBwbGF5V2hvb3NoKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCd3aG9vc2gnLCB7IHZvbHVtZTogMC40OCB9KTtcbiAgfVxuXG4gIHBsYXlUaHVtcCgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgndGh1bXAnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgbGFiQXVkaW8gPSBuZXcgTGFiQXVkaW8oKTtcbiIsICJpbXBvcnQgeyBCaW9tYXRlcmlhbE9wdGlvbiwgU3RyZXNzU2NlbmFyaW8sIFZvY2FiVGVybSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVk9DQUJfVEVSTVM6IFZvY2FiVGVybVtdID0gW1xuICB7XG4gICAgaWQ6ICdiaW9jb21wYXRpYmlsaXR5JyxcbiAgICB0ZXJtOiAnQmlvY29tcGF0aWJpbGl0eScsXG4gICAgcHJvbnVuY2lhdGlvbjogJ0JZLW9oLWt1bS1QQVQtaWgtQklMLWloLXRlZScsXG4gICAgc3RhdGlvbjogJ2Jpb21hdGVyaWFscycsXG4gICAgc2ltcGxlRGVmaW5pdGlvbjpcbiAgICAgICdIb3cgd2VsbCBhIG1hdGVyaWFsIGdldHMgYWxvbmcgd2l0aCBsaXZpbmcgaHVtYW4gdGlzc3VlIHdpdGhvdXQgY2F1c2luZyBzd2VsbGluZywgcnVzdCwgb3IgYW4gaW1tdW5lIHN5c3RlbSBhdHRhY2suJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ01lZGljYWwtZ3JhZGUgdGl0YW5pdW0gbmF0dXJhbGx5IGdyb3dzIGEgbWljcm9zY29waWMgcHJvdGVjdGl2ZSBzaGllbGQgb24gaXRzIHN1cmZhY2UsIHNvIHdhcm0sIHNhbHR5IGJvZHkgZmx1aWRzIGNhbm5vdCBjb3Jyb2RlIGl0LicsXG4gICAga2V5VGFrZWF3YXk6XG4gICAgICAnU2FmZSBpbXBsYW50cyB3b3JrIGluIGhhcm1vbnkgd2l0aCB0aGUgYm9keSBpbnN0ZWFkIG9mIHRyaWdnZXJpbmcgcmVqZWN0aW9uLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZhdGlndWVfY3JhY2tpbmcnLFxuICAgIHRlcm06ICdGYXRpZ3VlIENyYWNraW5nJyxcbiAgICBwcm9udW5jaWF0aW9uOiAnZnVoLVRFRUcgS1JBSy1pbmcnLFxuICAgIHN0YXRpb246ICdiaW9tYXRlcmlhbHMnLFxuICAgIHNpbXBsZURlZmluaXRpb246XG4gICAgICAnVGlueSBjcmFja3MgdGhhdCBzbG93bHkgZ3JvdyBpbiBtZXRhbCB3aGVuIGl0IGJlbmRzIGJhY2sgYW5kIGZvcnRoIHRob3VzYW5kcyBvciBtaWxsaW9ucyBvZiB0aW1lc1x1MjAxNGxpa2UgYmVuZGluZyBhIHBhcGVyY2xpcCB1bnRpbCBpdCBzbmFwcy4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnQSBwZXJzb24gdGFrZXMgb3ZlciAxIG1pbGxpb24gc3RlcHMgcGVyIHllYXIhIEEgc2hpbiBib25lIHBsYXRlIHRoYXQgaXMgdG9vIHRoaW4gd2lsbCBjcmFjayB1bmRlciByZXBlYXRlZCB3YWxraW5nIGxvYWRzLicsXG4gICAga2V5VGFrZWF3YXk6XG4gICAgICAnSW1wbGFudHMgbXVzdCBiZSB0aGljayBlbm91Z2ggdG8gaGFuZGxlIG1pbGxpb25zIG9mIGV2ZXJ5ZGF5IG1vdmVtZW50IGN5Y2xlcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdHJlc3Nfc2hpZWxkaW5nJyxcbiAgICB0ZXJtOiAnU3RyZXNzIFNoaWVsZGluZycsXG4gICAgcHJvbnVuY2lhdGlvbjogJ3N0cmVzIFNIRUVMLWRpbmcnLFxuICAgIHN0YXRpb246ICdiaW9tYXRlcmlhbHMnLFxuICAgIHNpbXBsZURlZmluaXRpb246XG4gICAgICAnV2hlbiBhIG1ldGFsIGJvbmUgcGxhdGUgaXMgdG9vIHRoaWNrIGFuZCBzdGlmZiwgaXQgY2FycmllcyBhbG1vc3QgYWxsIHRoZSBib2R5IHdlaWdodFx1MjAxNGNhdXNpbmcgdGhlIHJlYWwgYm9uZSB1bmRlcm5lYXRoIHRvIGdldCBsYXp5IGFuZCBncm93IHdlYWtlci4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnTGl2aW5nIGJvbmUgc3RheXMgc3Ryb25nIG9ubHkgd2hlbiBpdCBmZWVscyBoZWFsdGh5IGV2ZXJ5ZGF5IGZvcmNlLiBFbmdpbmVlcnMgYmFsYW5jZSBwbGF0ZSB0aGlja25lc3Mgc28gYm90aCBib25lIGFuZCBtZXRhbCBzaGFyZSB0aGUgbG9hZC4nLFxuICAgIGtleVRha2Vhd2F5OlxuICAgICAgJ1RvbyB0aGljayBpcyBqdXN0IGFzIHJpc2t5IGFzIHRvbyB0aGluXHUyMDE0c3Ryb25nIGJvbmVzIHN0aWxsIG5lZWQgZXhlcmNpc2UhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnb3NzZW9pbnRlZ3JhdGlvbicsXG4gICAgdGVybTogJ09zc2VvaW50ZWdyYXRpb24gKENlbGwgQWRoZXNpb24pJyxcbiAgICBwcm9udW5jaWF0aW9uOiAnQUgtc2VlLW9oLWluLXR1aC1HUkFZLXNodW4nLFxuICAgIHN0YXRpb246ICdiaW9tYXRlcmlhbHMnLFxuICAgIHNpbXBsZURlZmluaXRpb246XG4gICAgICAnVGhlIHByb2Nlc3Mgd2hlcmUgbGl2aW5nIGJvbmUgY2VsbHMgY3Jhd2wgaW50byBtaWNyb3Njb3BpYyBwb3JlcyBvbiBhbiBpbXBsYW50IGFuZCBsb2NrIG9udG8gaXQgbGlrZSB0cmVlIHJvb3RzIGdyaXBwaW5nIHNvaWwuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0FkZGluZyBhIHBvcm91cyBoeWRyb3h5YXBhdGl0ZSBjb2F0aW5nIGxldHMgdGhlIHNoaW4gYm9uZSBmdXNlIHRpZ2h0bHkgd2l0aCBhIHRpdGFuaXVtIGltcGxhbnQgc28gaXQgbmV2ZXIgd29iYmxlcyBsb29zZS4nLFxuICAgIGtleVRha2Vhd2F5OlxuICAgICAgJ01pY3Jvc2NvcGljIHBvcmVzIGdpdmUgYm9uZSBjZWxscyBjb3p5IGFuY2hvcnMgdG8gYmluZCB0aWdodGx5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3Nob2NrX2Fic29ycHRpb24nLFxuICAgIHRlcm06ICdTaG9jayBBYnNvcnB0aW9uJyxcbiAgICBwcm9udW5jaWF0aW9uOiAnc2hvayBhYi1aT1JQLXNodW4nLFxuICAgIHN0YXRpb246ICdiaW9tYXRlcmlhbHMnLFxuICAgIHNpbXBsZURlZmluaXRpb246XG4gICAgICAnU3ByZWFkaW5nIG91dCBhIHN1ZGRlbiBpbXBhY3QgZm9yY2Ugb3ZlciB0aW1lIGFuZCBzcGFjZSBzbyB0aGUgc3Vycm91bmRpbmcgYm9uZSBhbmQgdGlzc3VlIGFyZSBjdXNoaW9uZWQgaW5zdGVhZCBvZiBqYXJyZWQuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ1Bvcm91cyBzcG9uZ3ktYm9uZS1saWtlIGxheWVycyB1bmRlciBhbiBpbXBsYW50IGFjdCBsaWtlIHJ1bm5pbmctc2hvZSBmb2FtIGV2ZXJ5IHRpbWUgeW91ciBoZWVsIGhpdHMgdGhlIGdyb3VuZC4nLFxuICAgIGtleVRha2Vhd2F5OlxuICAgICAgJ0N1c2hpb25pbmcgbGF5ZXJzIHByb3RlY3QgZnJhZ2lsZSBib25lIGVkZ2VzIGZyb20gc3VkZGVuIGpvbHRzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ215b2VsZWN0cmljJyxcbiAgICB0ZXJtOiAnTXlvZWxlY3RyaWMgU2Vuc29ycycsXG4gICAgcHJvbnVuY2lhdGlvbjogJ01ZLW9oLWVlLUxFSy10cmlrIFNFTi1zdXJ6JyxcbiAgICBzdGF0aW9uOiAncHJvc3RoZXRpYycsXG4gICAgc2ltcGxlRGVmaW5pdGlvbjpcbiAgICAgICdUaW55IHNraW4gc2Vuc29ycyB0aGF0IGxpc3RlbiB0byB0aGUgZmFpbnQgZWxlY3RyaWNhbCBzaWduYWxzIHlvdXIgZm9yZWFybSBtdXNjbGVzIG1ha2Ugd2hlbmV2ZXIgeW91IHRoaW5rIGFib3V0IGNsb3Npbmcgb3Igb3BlbmluZyB5b3VyIGhhbmQuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ01vZGVybiBiaW9uaWMgaGFuZHMgcmVhZCB0aGVzZSB0aW55IHZvbHRhZ2UgcHVsc2VzIGFuZCB0cmFuc2xhdGUgdGhlbSBpbnRvIHNtb290aCBmaW5nZXIgbW90aW9ucyBpbiBtaWxsaXNlY29uZHMuJyxcbiAgICBrZXlUYWtlYXdheTpcbiAgICAgICdZb3VyIG11c2NsZXMgc3BlYWsgaW4gZWxlY3RyaWNpdHlcdTIwMTRteW9lbGVjdHJpYyBzZW5zb3JzIHRyYW5zbGF0ZSB0aGF0IGxhbmd1YWdlIGZvciByb2JvdGljcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmb3JjZV9mZWVkYmFjaycsXG4gICAgdGVybTogJ0dyaXAtRm9yY2UgRmVlZGJhY2snLFxuICAgIHByb251bmNpYXRpb246ICdncmlwIGZvcnMgRkVFRC1iYWsnLFxuICAgIHN0YXRpb246ICdwcm9zdGhldGljJyxcbiAgICBzaW1wbGVEZWZpbml0aW9uOlxuICAgICAgJ0Egc21hcnQgc2FmZXR5IGxvb3Agd2hlcmUgZmluZ2VydGlwIHByZXNzdXJlIHNlbnNvcnMgdGVsbCB0aGUgcHJvc3RoZXRpYyBtb3RvciB0byBzbG93IGRvd24gYW5kIGhvbGQgc3RlYWR5IGJlZm9yZSBjcnVzaGluZyBhIGRlbGljYXRlIG9iamVjdC4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnV2l0aG91dCBmb3JjZSBmZWVkYmFjaywgYSBiaW9uaWMgaGFuZCBjb3VsZCBlYXNpbHkgY3J1c2ggYSBwYXBlciBjdXAgb3IgY3JhY2sgYW4gZWdnLiBGZWVkYmFjayBtYWtlcyB0aGUgZ3JpcCBnZW50bGUgYW5kIHJlbGlhYmxlLicsXG4gICAga2V5VGFrZWF3YXk6XG4gICAgICAnU2Vuc2luZyB0b3VjaCBmb3JjZSB0dXJucyByYXcgbW90b3IgcG93ZXIgaW50byBkZWxpY2F0ZSBodW1hbi1saWtlIGNvbnRyb2wuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndmFzY3VsYXJfc3RlbnQnLFxuICAgIHRlcm06ICdCYWxsb29uLUV4cGFuZGFibGUgU3RlbnQnLFxuICAgIHByb251bmNpYXRpb246ICdidWgtTE9PTiBlay1TUEFOLWR1aC1idWwgc3RlbnQnLFxuICAgIHN0YXRpb246ICdzdGVudCcsXG4gICAgc2ltcGxlRGVmaW5pdGlvbjpcbiAgICAgICdBIHRpbnkgbWV0YWwgbWVzaCB0dWJlIHRocmVhZGVkIHRocm91Z2ggYSBibG9vZCB2ZXNzZWwgb24gYSBkZWZsYXRlZCBiYWxsb29uLCB0aGVuIGdlbnRseSBpbmZsYXRlZCB0byBwcm9wIG9wZW4gYSBuYXJyb3dlZCBhcnRlcnkuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0RvY3RvcnMgY2FuIHJlcGFpciBhIGJsb2NrZWQgaGVhcnQgYXJ0ZXJ5IHRocm91Z2ggYSBwaW5ob2xlIGluIHRoZSB3cmlzdCBpbnN0ZWFkIG9mIG9wZW4taGVhcnQgc3VyZ2VyeVx1MjAxNGEgbWluaW1hbGx5IGludmFzaXZlIHByb2NlZHVyZSEnLFxuICAgIGtleVRha2Vhd2F5OlxuICAgICAgJ0luZmxhdGUganVzdCBlbm91Z2ggdG8gcmVzdG9yZSBoZWFsdGh5IGJsb29kIGZsb3cgd2l0aG91dCBzdHJldGNoaW5nIHRoZSB2ZXNzZWwgd2FsbCB0b28gZmFyLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVk9DQUJfQllfSUQ6IFJlY29yZDxzdHJpbmcsIFZvY2FiVGVybT4gPSBPYmplY3QuZnJvbUVudHJpZXMoXG4gIFZPQ0FCX1RFUk1TLm1hcCgodCkgPT4gW3QuaWQsIHRdKVxuKTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTID0gW1xuICB7XG4gICAgYmFkZ2U6ICdMYWIgT3JpZW50YXRpb24gXHUyMDIyIDEgb2YgMycsXG4gICAgdGl0bGU6ICdXZWxjb21lIHRvIExpZmVsaW5lIERldmljZSBMYWIhJyxcbiAgICBib2R5OiAnSGkhIEkgYW0gRHIuIFNhbSBDaGVuLCBMZWFkIEJpb21lZGljYWwgRW5naW5lZXIuIFlvdXIgbWlzc2lvbiBpcyB0byBkZXNpZ24gbGlmZS1zYXZpbmcgbWVkaWNhbCBkZXZpY2VzIHRoYXQgd29yayBzYWZlbHkgaW5zaWRlIHRoZSBodW1hbiBib2R5LicsXG4gICAgY2FsbG91dFRpdGxlOiAnV2h5IGlzIHRoZSBodW1hbiBib2R5IGEgdG91Z2ggd29ya3NwYWNlPycsXG4gICAgY2FsbG91dEJvZHk6XG4gICAgICAnSW5zaWRlIHVzLCBpdCBpcyB3YXJtICgzNyBcdTAwQjBDKSwgc2FsdHksIHdldCwgYW5kIGNvbnN0YW50bHkgbW92aW5nLiBPcmRpbmFyeSBtZXRhbHMgY2FuIHJ1c3QsIGFuZCBvcmRpbmFyeSBwbGFzdGljcyBjYW4gdHJpZ2dlciBhbiBpbW11bmUgYXR0YWNrIScsXG4gICAgYnV0dG9uTGFiZWw6ICdOZXh0OiBZb3VyIDMgU3RhdGlvbnMnLFxuICB9LFxuICB7XG4gICAgYmFkZ2U6ICdMYWIgT3JpZW50YXRpb24gXHUyMDIyIDIgb2YgMycsXG4gICAgdGl0bGU6ICdUaHJlZSBSZWFsLVdvcmxkIEVuZ2luZWVyaW5nIFN0YXRpb25zJyxcbiAgICBib2R5OiAnWW91IHdpbGwgdGVzdCBiaW9jb21wYXRpYmxlIHNoaW4tYm9uZSBpbXBsYW50cyAoU3RhdGlvbiAxKSwgdHVuZSBhIG15b2VsZWN0cmljIGJpb25pYyBoYW5kIHRvIGxpZnQgYSBmcmFnaWxlIGVnZyAoU3RhdGlvbiAyKSwgYW5kIGRlcGxveSBhIG1pbmltYWxseSBpbnZhc2l2ZSB2YXNjdWxhciBzdGVudCAoU3RhdGlvbiAzKS4nLFxuICAgIGNhbGxvdXRUaXRsZTogJ1lvdXIgTGFiIE5vdGVib29rJyxcbiAgICBjYWxsb3V0Qm9keTpcbiAgICAgICdFdmVyeSB0aW1lIGEgbmV3IGVuZ2luZWVyaW5nIHRlcm0gYXBwZWFycywgYSBwbGFpbi1FbmdsaXNoIGNhcmQgcG9wcyB1cCBhbmQgc2F2ZXMgYXV0b21hdGljYWxseSBpbnRvIHlvdXIgTGFiIE5vdGVib29rIHNvIHlvdSBjYW4gcmV2aWV3IGl0IGFueXRpbWUuJyxcbiAgICBidXR0b25MYWJlbDogJ05leHQ6IFJlYWR5IHRvIFRlc3QnLFxuICB9LFxuICB7XG4gICAgYmFkZ2U6ICdMYWIgT3JpZW50YXRpb24gXHUyMDIyIDMgb2YgMycsXG4gICAgdGl0bGU6ICdTdGFydCBhdCBTdGF0aW9uIDE6IEJpb21hdGVyaWFscyBMYWInLFxuICAgIGJvZHk6ICdGaXJzdCB1cDogbWF0Y2ggc2FmZSBiaW9tYXRlcmlhbHMgdG8gdGhyZWUgZGlmZmVyZW50IHN0cmVzc2VzIGluc2lkZSB0aGUgYm9keS4gUGljayBhIG1hdGVyaWFsIG9uIHRoZSByaWdodCBhbmQgcHJlc3MgXCJSdW4gVGlzc3VlIFNjYW5cIiB0byBzZWUgaG93IGxpdmluZyBjZWxscyByZWFjdCEnLFxuICAgIGNhbGxvdXRUaXRsZTogJ1BybyBUaXAnLFxuICAgIGNhbGxvdXRCb2R5OlxuICAgICAgJ0Rvblx1MjAxOXQgd29ycnkgYWJvdXQgbWlzdGFrZXNcdTIwMTRyZWFsIGJpb21lZGljYWwgZW5naW5lZXJzIGxlYXJuIGJ5IHRlc3RpbmcsIHJlYWRpbmcgc2Vuc29yIGRhdGEsIGFuZCByZWZpbmluZyB0aGVpciBkZXNpZ25zIScsXG4gICAgYnV0dG9uTGFiZWw6ICdCZWdpbiBMYWIgV29yaycsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQklPTUFURVJJQUxTOiBCaW9tYXRlcmlhbE9wdGlvbltdID0gW1xuICB7XG4gICAgaWQ6ICd0aXRhbml1bScsXG4gICAgbmFtZTogJ01lZGljYWwtR3JhZGUgVGl0YW5pdW0nLFxuICAgIHNob3J0TmFtZTogJ1RpdGFuaXVtIChUaS02QWwtNFYpJyxcbiAgICBjb3Jyb3Npb25SZXNpc3RhbmNlOiA5OCxcbiAgICBmbGV4aWJpbGl0eTogNDUsXG4gICAgc3RyZW5ndGg6IDk1LFxuICAgIGJpb2NvbXBhdGlibGU6IHRydWUsXG4gICAgc3VtbWFyeTogJ1VsdHJhLXN0cm9uZywgbGlnaHR3ZWlnaHQsIGFuZCByZXNpc3RzIHNhbHR5IGJvZHkgZmx1aWRzIHdpdGggemVybyByZWplY3Rpb24uJyxcbiAgICBjb2xvcjogJyMyMmQzZWUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzaWxpY29uZScsXG4gICAgbmFtZTogJ01lZGljYWwgU2lsaWNvbmUgRWxhc3RvbWVyJyxcbiAgICBzaG9ydE5hbWU6ICdTaWxpY29uZSBFbGFzdG9tZXInLFxuICAgIGNvcnJvc2lvblJlc2lzdGFuY2U6IDk1LFxuICAgIGZsZXhpYmlsaXR5OiA5OCxcbiAgICBzdHJlbmd0aDogMzAsXG4gICAgYmlvY29tcGF0aWJsZTogdHJ1ZSxcbiAgICBzdW1tYXJ5OiAnU29mdCwgYmVuZGFibGUgcG9seW1lciB0aGF0IGN1c2hpb25zIG1vdmluZyB0aXNzdWUgYW5kIGluc3VsYXRlcyBwYWNlbWFrZXIgd2lyZXMuJyxcbiAgICBjb2xvcjogJyMzNGQzOTknLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdGFpbmxlc3MnLFxuICAgIG5hbWU6ICczMTZMIFN1cmdpY2FsIFN0YWlubGVzcyBTdGVlbCcsXG4gICAgc2hvcnROYW1lOiAnMzE2TCBTdGFpbmxlc3MgU3RlZWwnLFxuICAgIGNvcnJvc2lvblJlc2lzdGFuY2U6IDc2LFxuICAgIGZsZXhpYmlsaXR5OiAzNSxcbiAgICBzdHJlbmd0aDogODYsXG4gICAgYmlvY29tcGF0aWJsZTogdHJ1ZSxcbiAgICBzdW1tYXJ5OiAnU3Ryb25nLCBjb3N0LWVmZmVjdGl2ZSBhbGxveSBiZXN0IHN1aXRlZCBmb3Igc2hvcnQtdGVybSBzdXJnaWNhbCBmaXhhdGlvbiBzY3Jld3MuJyxcbiAgICBjb2xvcjogJyM5NGEzYjgnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwbGFzdGljJyxcbiAgICBuYW1lOiAnVW50cmVhdGVkIEluZHVzdHJpYWwgUGxhc3RpYycsXG4gICAgc2hvcnROYW1lOiAnVW50cmVhdGVkIFBsYXN0aWMnLFxuICAgIGNvcnJvc2lvblJlc2lzdGFuY2U6IDQwLFxuICAgIGZsZXhpYmlsaXR5OiA1NSxcbiAgICBzdHJlbmd0aDogMjUsXG4gICAgYmlvY29tcGF0aWJsZTogZmFsc2UsXG4gICAgc3VtbWFyeTogJ0xlYWNoZXMgaGFyc2ggY2hlbWljYWxzIGluIHdhcm0gc2FsdHkgZmx1aWQgYW5kIHRyaWdnZXJzIGltbXVuZSBpbmZsYW1tYXRpb24uJyxcbiAgICBjb2xvcjogJyNmYjcxODUnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFNUUkVTU19TQ0VOQVJJT1M6IFN0cmVzc1NjZW5hcmlvW10gPSBbXG4gIHtcbiAgICBpZDogJ3RpYmlhX3BsYXRlJyxcbiAgICB0aXRsZTogJ0Nhc2UgMTogUGVybWFuZW50IFNoaW4gQm9uZSBQbGF0ZScsXG4gICAgYm9keVNpdGU6ICdMb3dlciBMZWcgKFRpYmlhKScsXG4gICAgc3RyZXNzRGVzY3JpcHRpb246XG4gICAgICAnTXVzdCBzdXJ2aXZlIHdhcm0sIHNhbHR5IGZsdWlkIGZvciBkZWNhZGVzIHdoaWxlIHN1cHBvcnRpbmcgaGVhdnkgY3ljbGljIHdhbGtpbmcgbG9hZHMgd2l0aG91dCBjb3Jyb2RpbmcuJyxcbiAgICBpZGVhbE1hdGVyaWFsSWQ6ICd0aXRhbml1bScsXG4gICAgc3VjY2Vzc05vdGU6XG4gICAgICAnRXhjZWxsZW50IG1hdGNoISBUaXRhbml1bSBmb3JtcyBhIHNlbGYtaGVhbGluZyBveGlkZSBza2luLCBzaHJ1Z3Mgb2ZmIHNhbHR5IGJvZHkgZmx1aWQsIGFuZCBjYXJyaWVzIGhlYXZ5IHdhbGtpbmcgbG9hZHMgc2FmZWx5LicsXG4gICAgZmFpbHVyZUhpbnRzOiB7XG4gICAgICB0aXRhbml1bTogJycsXG4gICAgICBzaWxpY29uZTpcbiAgICAgICAgJ1NpbGljb25lIGlzIGJpb2NvbXBhdGlibGUsIGJ1dCBpdCBpcyBmYXIgdG9vIHNvZnQgYW5kIGZsZXhpYmxlIHRvIGhvbGQgYSBmcmFjdHVyZWQgc2hpbiBib25lIHN0ZWFkeSEnLFxuICAgICAgc3RhaW5sZXNzOlxuICAgICAgICAnU3VyZ2ljYWwgc3RhaW5sZXNzIHN0ZWVsIHdvcmtzIGZvciBzaG9ydC10ZXJtIGhhcmR3YXJlLCBidXQgb3ZlciBkZWNhZGVzIGluIHNhbHR5IGZsdWlkIHRpdGFuaXVtIHJlc2lzdHMgY29ycm9zaW9uIGFuZCBmYXRpZ3VlIG11Y2ggYmV0dGVyLicsXG4gICAgICBwbGFzdGljOlxuICAgICAgICAnSW1tdW5lIEFsZXJ0ISBVbnRyZWF0ZWQgcGxhc3RpYyBpcnJpdGF0ZXMgc3Vycm91bmRpbmcgdGlzc3VlIGFuZCBzbmFwcyB1bmRlciB3YWxraW5nIHdlaWdodC4nLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BhY2VtYWtlcl9sZWFkJyxcbiAgICB0aXRsZTogJ0Nhc2UgMjogUGFjZW1ha2VyIFdpcmUgSmFja2V0JyxcbiAgICBib2R5U2l0ZTogJ0NoZXN0ICYgQmVhdGluZyBIZWFydCcsXG4gICAgc3RyZXNzRGVzY3JpcHRpb246XG4gICAgICAnV3JhcHMgZGVsaWNhdGUgZWxlY3RyaWNhbCBwYWNlbWFrZXIgd2lyZXMgdGhhdCBmbGV4IDEwMCwwMDAgdGltZXMgYSBkYXkgYWdhaW5zdCBzb2Z0LCBtb3ZpbmcgaGVhcnQgdGlzc3VlLicsXG4gICAgaWRlYWxNYXRlcmlhbElkOiAnc2lsaWNvbmUnLFxuICAgIHN1Y2Nlc3NOb3RlOlxuICAgICAgJ1Nwb3Qgb24hIE1lZGljYWwgc2lsaWNvbmUgZWxhc3RvbWVyIGJlbmRzIHNtb290aGx5IHdpdGggZXZlcnkgaGVhcnRiZWF0IGFuZCBrZWVwcyBzb2Z0IHRpc3N1ZSBjYWxtIGFuZCBoZWFsdGh5LicsXG4gICAgZmFpbHVyZUhpbnRzOiB7XG4gICAgICB0aXRhbml1bTpcbiAgICAgICAgJ1RpdGFuaXVtIGlzIGJpb2NvbXBhdGlibGUsIGJ1dCBhIHJpZ2lkIG1ldGFsIGphY2tldCBjYW5ub3QgZmxleCB3aXRoIGEgYmVhdGluZyBoZWFydCEnLFxuICAgICAgc2lsaWNvbmU6ICcnLFxuICAgICAgc3RhaW5sZXNzOlxuICAgICAgICAnU3RhaW5sZXNzIHN0ZWVsIGlzIHN0aWZmIGFuZCBjb25kdWN0cyBlbGVjdHJpY2l0eVx1MjAxNGl0IHdvdWxkIHNob3J0LWNpcmN1aXQgYW5kIGNoYWZlIHNvZnQgaGVhcnQgdGlzc3VlLicsXG4gICAgICBwbGFzdGljOlxuICAgICAgICAnSW1tdW5lIEFsZXJ0ISBVbnRyZWF0ZWQgcGxhc3RpYyBzdGlmZmVucywgY3JhY2tzLCBhbmQgY2F1c2VzIGluZmxhbW1hdGlvbiBuZWFyIHRoZSBoZWFydC4nLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RlbXBfc2NyZXcnLFxuICAgIHRpdGxlOiAnQ2FzZSAzOiBUZW1wb3JhcnkgSGVhbGluZyBQaW4nLFxuICAgIGJvZHlTaXRlOiAnV3Jpc3QgRnJhY3R1cmUgKFJlbW92ZWQgaW4gOCBXZWVrcyknLFxuICAgIHN0cmVzc0Rlc2NyaXB0aW9uOlxuICAgICAgJ05lZWRzIGhpZ2ggc3RpZmZuZXNzIGFuZCBlYXN5IHN1cmdpY2FsIHNoYXBpbmcgZm9yIGEgc2hvcnQgOC13ZWVrIHJlY292ZXJ5IGJlZm9yZSBkb2N0b3JzIHJlbW92ZSBpdC4nLFxuICAgIGlkZWFsTWF0ZXJpYWxJZDogJ3N0YWlubGVzcycsXG4gICAgc3VjY2Vzc05vdGU6XG4gICAgICAnR3JlYXQgZW5naW5lZXJpbmcganVkZ21lbnQhIDMxNkwgc3VyZ2ljYWwgc3RhaW5sZXNzIHN0ZWVsIGdpdmVzIHJlbGlhYmxlIHNob3J0LXRlcm0gc3RyZW5ndGggYW5kIGlzIGVhc3kgdG8gcmVtb3ZlIGNsZWFubHkgYWZ0ZXIgaGVhbGluZy4nLFxuICAgIGZhaWx1cmVIaW50czoge1xuICAgICAgdGl0YW5pdW06XG4gICAgICAgICdUaXRhbml1bSBpcyBncmVhdCBmb3IgcGVybWFuZW50IGltcGxhbnRzLCBiZWNhdXNlIGJvbmUgYm9uZHMgdGlnaHRseSB0byBpdFx1MjAxNHdoaWNoIGFjdHVhbGx5IG1ha2VzIHRlbXBvcmFyeSA4LXdlZWsgcmVtb3ZhbCBoYXJkZXIhJyxcbiAgICAgIHNpbGljb25lOlxuICAgICAgICAnU2lsaWNvbmUgaXMgdG9vIHJ1YmJlcnkgdG8ga2VlcCBicm9rZW4gd3Jpc3QgYm9uZXMgbG9ja2VkIGluIGFsaWdubWVudC4nLFxuICAgICAgc3RhaW5sZXNzOiAnJyxcbiAgICAgIHBsYXN0aWM6XG4gICAgICAgICdJbW11bmUgQWxlcnQhIFVudHJlYXRlZCBwbGFzdGljIHRyaWdnZXJzIHN3ZWxsaW5nIGFuZCBjYW5ub3QgaG9sZCBib25lIGFsaWdubWVudC4nLFxuICAgIH0sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgUkVBTF9XT1JMRF9DT05ORUNUSU9OUyA9IFtcbiAge1xuICAgIHN0YXRpb246ICdPcnRob3BlZGljIEltcGxhbnRzJyxcbiAgICB0aXRsZTogJ0hlbHBpbmcgQm9uZXMgSGVhbCBTdHJvbmdlcicsXG4gICAgdGV4dDogJ0Jpb21lZGljYWwgZW5naW5lZXJzIHVzZSAzRC1wcmludGVkIHBvcm91cyB0aXRhbml1bSBwbGF0ZXMgYW5kIGhpcCBzdGVtcyBzbyBsaXZpbmcgYm9uZSBjZWxscyBncm93IHJpZ2h0IGludG8gdGhlIG1ldGFsLCBwcmV2ZW50aW5nIGxvb3NlbmluZyBvdmVyIGRlY2FkZXMgb2Ygd2Fsa2luZyBhbmQgcnVubmluZy4nLFxuICB9LFxuICB7XG4gICAgc3RhdGlvbjogJ015b2VsZWN0cmljIFByb3N0aGV0aWNzJyxcbiAgICB0aXRsZTogJ1R1cm5pbmcgTXVzY2xlIFNpZ25hbHMgSW50byBHZW50bGUgR3JpcCcsXG4gICAgdGV4dDogJ01vZGVybiBiaW9uaWMgYXJtcyByZWFkIHRpbnkgbWljcm92b2x0IHNpZ25hbHMgZnJvbSBmb3JlYXJtIG11c2NsZXMgYW5kIHVzZSBmaW5nZXJ0aXAgcHJlc3N1cmUgc2Vuc29ycyBzbyBwZW9wbGUgY2FuIHRpZSBzaG9lbGFjZXMsIGhvbGQgZWdncywgYW5kIHBsYXkgaW5zdHJ1bWVudHMuJyxcbiAgfSxcbiAge1xuICAgIHN0YXRpb246ICdNaW5pbWFsbHkgSW52YXNpdmUgU3RlbnRzJyxcbiAgICB0aXRsZTogJ09wZW5pbmcgQmxvY2tlZCBBcnRlcmllcyBUaHJvdWdoIGEgUGluaG9sZScsXG4gICAgdGV4dDogJ0JhbGxvb24tZXhwYW5kYWJsZSBzdGVudHMgbGV0IGNhcmRpb2xvZ2lzdHMgcmVzdG9yZSBibG9vZCBmbG93IHRocm91Z2ggYSB0aW55IGNhdGhldGVyIGluIHRoZSB3cmlzdCwgaGVscGluZyBwYXRpZW50cyByZWNvdmVyIGluIGRheXMgaW5zdGVhZCBvZiBtb250aHMuJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgbGFiQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBCSU9NQVRFUklBTFMsIFNUUkVTU19TQ0VOQVJJT1MgfSBmcm9tICcuLi9jb250ZW50JztcbmltcG9ydCB7XG4gIEJpb21hdGVyaWFsT3B0aW9uLFxuICBCaW9tYXRlcmlhbHNTdWJUYWIsXG4gIFNpbUNhbnZhc0NvbnRleHQsXG4gIFN0YXRpb25Db250cm9sbGVyLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgQmlvbWF0ZXJpYWxzQ2FsbGJhY2tzIHtcbiAgb25VbmxvY2tUZXJtOiAodGVybUlkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uQ29tcGxldGVNaWxlc3RvbmU6IChcbiAgICBrZXk6ICdiaW9tYXRlcmlhbHNNYXRjaCcgfCAndGliaWFUaGlja25lc3MnIHwgJ2NlbGxBZGhlc2lvbkFuZFNob2NrJyxcbiAgICBwb2ludHM6IG51bWJlclxuICApID0+IHZvaWQ7XG4gIG9uQ29udHJvbHNDaGFuZ2VkOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUG9yZU5vZGUge1xuICBueDogbnVtYmVyOyAvLyBub3JtYWxpemVkIDAuLjEgaW5zaWRlIHBvcmUgY2hhbWJlclxuICBueTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIGJvdW5kOiBudW1iZXI7IC8vIDAuLjFcbiAgdGFyZ2V0Qm91bmQ6IG51bWJlcjtcbiAgcHVsc2VQaGFzZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQmlvbWF0ZXJpYWxzU3RhdGlvbiBpbXBsZW1lbnRzIFN0YXRpb25Db250cm9sbGVyIHtcbiAgcmVhZG9ubHkgaWQgPSAnYmlvbWF0ZXJpYWxzJyBhcyBjb25zdDtcbiAgcHJpdmF0ZSBjYjogQmlvbWF0ZXJpYWxzQ2FsbGJhY2tzO1xuXG4gIHN1YlRhYjogQmlvbWF0ZXJpYWxzU3ViVGFiID0gJ21hdGNoJztcblxuICAvLyAxQTogQmlvbWF0ZXJpYWwgTWF0Y2h1cFxuICBzY2VuYXJpb0lkeCA9IDA7XG4gIHNlbGVjdGVkTWF0ZXJpYWxJZDogQmlvbWF0ZXJpYWxPcHRpb25bJ2lkJ10gPSAndGl0YW5pdW0nO1xuICBzb2x2ZWRTY2VuYXJpb3MgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgc2NhbkFjdGl2ZSA9IGZhbHNlO1xuICBzY2FuUHJvZ3Jlc3MgPSAwO1xuICBzY2FuUmVzdWx0OiB7IG9rOiBib29sZWFuOyBtZXNzYWdlOiBzdHJpbmcgfSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIDFCOiBUaWJpYSBUaGlja25lc3MgVGVzdGVyXG4gIHBsYXRlVGhpY2tuZXNzTW0gPSAyLjI7IC8vIHN0YXJ0cyBpbiBmYXRpZ3VlIHpvbmUgc28gcGxheWVyIGRpc2NvdmVycyBzd2VldCBzcG90XG4gIHdhbGtUZXN0VGltZXIgPSAwO1xuICB3YWxrQ3ljbGVQaGFzZSA9IDA7XG4gIHRoaWNrbmVzc0NlcnRpZmllZCA9IGZhbHNlO1xuICB0aGlja25lc3NGZWVkYmFjayA9ICdBZGp1c3QgdGhpY2tuZXNzIGFuZCBydW4gYSBXYWxrIExvYWQgVGVzdCB0byBpbnNwZWN0IGJvbmUgJiBwbGF0ZSBzdHJlc3MuJztcblxuICAvLyAxQzogQ2VsbCBBZGhlc2lvbiAmIFNob2NrIEFic29ycHRpb24gQXNzYXlzXG4gIGNvYXRpbmdUeXBlOiAnc21vb3RoJyB8ICdzYW5kYmxhc3RlZCcgfCAncG9yb3VzJyA9ICdzbW9vdGgnO1xuICBwb3JlczogUG9yZU5vZGVbXSA9IFtdO1xuICBzZWVkaW5nQWN0aXZlID0gZmFsc2U7XG4gIGJpbmRpbmdTdHJlbmd0aCA9IDE4O1xuICBhZGhlc2lvblBhc3NlZCA9IGZhbHNlO1xuXG4gIGN1c2hpb25UeXBlOiAnbm9uZScgfCAndGhpbicgfCAndHJhYmVjdWxhcicgPSAnbm9uZSc7XG4gIHNob2NrV2F2ZVRpbWVyID0gMDtcbiAgbGFzdFBlYWtJbXBhY3RHID0gMDtcbiAgc2hvY2tQYXNzZWQgPSBmYWxzZTtcbiAgYXNzYXlGZWVkYmFjayA9ICdTZWxlY3QgYSBjb2F0aW5nIGFuZCBzZWVkIGJvbmUgY2VsbHMsIHRoZW4gcnVuIHRoZSBzaG9jayBpbXBhY3QgdGVzdC4nO1xuXG4gIGNvbnN0cnVjdG9yKGNiOiBCaW9tYXRlcmlhbHNDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNiID0gY2I7XG4gICAgdGhpcy5pbml0UG9yZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdFBvcmVzKCk6IHZvaWQge1xuICAgIHRoaXMucG9yZXMgPSBbXTtcbiAgICBjb25zdCBjb2xzID0gNztcbiAgICBjb25zdCByb3dzID0gMjtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IHJvd3M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBjb2xzOyBjKyspIHtcbiAgICAgICAgdGhpcy5wb3Jlcy5wdXNoKHtcbiAgICAgICAgICBueDogKGMgKyAwLjUpIC8gY29scyxcbiAgICAgICAgICBueTogciA9PT0gMCA/IDAuMzIgOiAwLjY4LFxuICAgICAgICAgIHI6IDAuMDQyICsgKChjICsgcikgJSAzKSAqIDAuMDA2LFxuICAgICAgICAgIGJvdW5kOiAwLjEsXG4gICAgICAgICAgdGFyZ2V0Qm91bmQ6IDAuMTUsXG4gICAgICAgICAgcHVsc2VQaGFzZTogKGMgKiAwLjcgKyByICogMS40KSAlIChNYXRoLlBJICogMiksXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGVudGVyKCk6IHZvaWQge1xuICAgIHRoaXMuY2Iub25VbmxvY2tUZXJtKCdiaW9jb21wYXRpYmlsaXR5Jyk7XG4gIH1cblxuICBzZXRTdWJUYWIodGFiOiBCaW9tYXRlcmlhbHNTdWJUYWIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdWJUYWIgPT09IHRhYikgcmV0dXJuO1xuICAgIHRoaXMuc3ViVGFiID0gdGFiO1xuICAgIGxhYkF1ZGlvLnBsYXlDbGljaygpO1xuICAgIGlmICh0YWIgPT09ICd0aGlja25lc3MnKSB7XG4gICAgICB0aGlzLmNiLm9uVW5sb2NrVGVybSgnZmF0aWd1ZV9jcmFja2luZycpO1xuICAgICAgdGhpcy5jYi5vblVubG9ja1Rlcm0oJ3N0cmVzc19zaGllbGRpbmcnKTtcbiAgICB9IGVsc2UgaWYgKHRhYiA9PT0gJ2Fzc2F5Jykge1xuICAgICAgdGhpcy5jYi5vblVubG9ja1Rlcm0oJ29zc2VvaW50ZWdyYXRpb24nKTtcbiAgICAgIHRoaXMuY2Iub25VbmxvY2tUZXJtKCdzaG9ja19hYnNvcnB0aW9uJyk7XG4gICAgfVxuICAgIHRoaXMuY2Iub25Db250cm9sc0NoYW5nZWQoKTtcbiAgfVxuXG4gIC8vIC0tLSAxQSBMb2dpYyAtLS1cbiAgcnVuVGlzc3VlU2NhbigpOiB2b2lkIHtcbiAgICBjb25zdCBzY2VuYXJpbyA9IFNUUkVTU19TQ0VOQVJJT1NbdGhpcy5zY2VuYXJpb0lkeF07XG4gICAgdGhpcy5zY2FuQWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnNjYW5Qcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5zY2FuUmVzdWx0ID0gbnVsbDtcbiAgICBsYWJBdWRpby5wbGF5U2NhbigpO1xuXG4gICAgY29uc3Qgb2sgPSB0aGlzLnNlbGVjdGVkTWF0ZXJpYWxJZCA9PT0gc2NlbmFyaW8uaWRlYWxNYXRlcmlhbElkO1xuICAgIC8vIFJlc3VsdCByZXNvbHZlcyBhdCBlbmQgb2Ygc2NhbiBhbmltYXRpb24gKH4wLjdzKVxuICAgIHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnNjYW5BY3RpdmUpIHJldHVybjtcbiAgICAgIHRoaXMuc2NhbkFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5zY2FuUHJvZ3Jlc3MgPSAxO1xuICAgICAgaWYgKG9rKSB7XG4gICAgICAgIHRoaXMuc29sdmVkU2NlbmFyaW9zLmFkZChzY2VuYXJpby5pZCk7XG4gICAgICAgIHRoaXMuc2NhblJlc3VsdCA9IHsgb2s6IHRydWUsIG1lc3NhZ2U6IHNjZW5hcmlvLnN1Y2Nlc3NOb3RlIH07XG4gICAgICAgIGxhYkF1ZGlvLnBsYXlTdWNjZXNzKCk7XG4gICAgICAgIGlmICh0aGlzLnNvbHZlZFNjZW5hcmlvcy5zaXplID09PSBTVFJFU1NfU0NFTkFSSU9TLmxlbmd0aCkge1xuICAgICAgICAgIHRoaXMuY2Iub25Db21wbGV0ZU1pbGVzdG9uZSgnYmlvbWF0ZXJpYWxzTWF0Y2gnLCAyMDApO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNjYW5SZXN1bHQgPSB7XG4gICAgICAgICAgb2s6IGZhbHNlLFxuICAgICAgICAgIG1lc3NhZ2U6IHNjZW5hcmlvLmZhaWx1cmVIaW50c1t0aGlzLnNlbGVjdGVkTWF0ZXJpYWxJZF0sXG4gICAgICAgIH07XG4gICAgICAgIGxhYkF1ZGlvLnBsYXlXYXJuKCk7XG4gICAgICB9XG4gICAgICB0aGlzLmNiLm9uQ29udHJvbHNDaGFuZ2VkKCk7XG4gICAgfSwgNjgwKTtcbiAgICB0aGlzLmNiLm9uQ29udHJvbHNDaGFuZ2VkKCk7XG4gIH1cblxuICAvLyAtLS0gMUIgTG9naWMgLS0tXG4gIGdldFRoaWNrbmVzc01ldHJpY3MoKToge1xuICAgIGZhdGlndWVSaXNrOiBudW1iZXI7XG4gICAgc2hpZWxkaW5nUmlzazogbnVtYmVyO1xuICAgIGJvbmVMb2FkUGN0OiBudW1iZXI7XG4gICAgcGxhdGVMb2FkUGN0OiBudW1iZXI7XG4gICAgc3RhdHVzOiAnZmF0aWd1ZScgfCAnc2FmZScgfCAnc2hpZWxkaW5nJztcbiAgfSB7XG4gICAgY29uc3QgdCA9IHRoaXMucGxhdGVUaGlja25lc3NNbTtcbiAgICAvLyBQbGF0ZSBsb2FkIHNoYXJlIGluY3JlYXNlcyBzbW9vdGhseSB3aXRoIHRoaWNrbmVzc14yXG4gICAgY29uc3QgcGxhdGVMb2FkUGN0ID0gTWF0aC5yb3VuZChNYXRoLm1pbig5NCwgTWF0aC5tYXgoMTgsIDEyICsgdCAqIHQgKiAyLjE1KSkpO1xuICAgIGNvbnN0IGJvbmVMb2FkUGN0ID0gMTAwIC0gcGxhdGVMb2FkUGN0O1xuXG4gICAgbGV0IGZhdGlndWVSaXNrID0gMDtcbiAgICBsZXQgc2hpZWxkaW5nUmlzayA9IDA7XG4gICAgaWYgKHQgPCAzLjQpIHtcbiAgICAgIGZhdGlndWVSaXNrID0gTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKCgoMy40IC0gdCkgLyAxLjkpICogMTAwKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGZhdGlndWVSaXNrID0gTWF0aC5tYXgoNSwgTWF0aC5yb3VuZCgxNCAtICh0IC0gMy40KSAqIDIuNSkpO1xuICAgIH1cblxuICAgIGlmICh0ID4gNS4wKSB7XG4gICAgICBzaGllbGRpbmdSaXNrID0gTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKCgodCAtIDUuMCkgLyAzLjApICogMTAwKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHNoaWVsZGluZ1Jpc2sgPSBNYXRoLm1heCg4LCBNYXRoLnJvdW5kKDE4IC0gKDUuMCAtIHQpICogMykpO1xuICAgIH1cblxuICAgIGNvbnN0IHN0YXR1czogJ2ZhdGlndWUnIHwgJ3NhZmUnIHwgJ3NoaWVsZGluZycgPVxuICAgICAgdCA8IDMuNCA/ICdmYXRpZ3VlJyA6IHQgPiA1LjAgPyAnc2hpZWxkaW5nJyA6ICdzYWZlJztcblxuICAgIHJldHVybiB7IGZhdGlndWVSaXNrLCBzaGllbGRpbmdSaXNrLCBib25lTG9hZFBjdCwgcGxhdGVMb2FkUGN0LCBzdGF0dXMgfTtcbiAgfVxuXG4gIHJ1bldhbGtMb2FkVGVzdCgpOiB2b2lkIHtcbiAgICB0aGlzLndhbGtUZXN0VGltZXIgPSAyLjA7XG4gICAgY29uc3QgbSA9IHRoaXMuZ2V0VGhpY2tuZXNzTWV0cmljcygpO1xuICAgIGlmIChtLnN0YXR1cyA9PT0gJ3NhZmUnKSB7XG4gICAgICB0aGlzLnRoaWNrbmVzc0NlcnRpZmllZCA9IHRydWU7XG4gICAgICB0aGlzLnRoaWNrbmVzc0ZlZWRiYWNrID1cbiAgICAgICAgJ0NlcnRpZmllZCBTYWZlISBCYWxhbmNlZCBsb2FkIHNoYXJpbmcga2VlcHMgdGhlIHRpdGFuaXVtIHBsYXRlIGNyYWNrLWZyZWUgd2hpbGUgbGV0dGluZyB0aGUgdGliaWEgc3RheSBzdHJvbmcuJztcbiAgICAgIGxhYkF1ZGlvLnBsYXlTdWNjZXNzKCk7XG4gICAgICB0aGlzLmNiLm9uQ29tcGxldGVNaWxlc3RvbmUoJ3RpYmlhVGhpY2tuZXNzJywgMjAwKTtcbiAgICB9IGVsc2UgaWYgKG0uc3RhdHVzID09PSAnZmF0aWd1ZScpIHtcbiAgICAgIHRoaXMudGhpY2tuZXNzRmVlZGJhY2sgPVxuICAgICAgICAnRmF0aWd1ZSBDcmFja2luZyBBbGVydCEgQXQgJyArXG4gICAgICAgIHRoaXMucGxhdGVUaGlja25lc3NNbS50b0ZpeGVkKDEpICtcbiAgICAgICAgJyBtbSwgY3ljbGljIHdhbGtpbmcgc3RlcHMgb3Zlci1zdHJlc3MgdGhlIHRoaW4gcGxhdGUuIFRyeSBpbmNyZWFzaW5nIHRoaWNrbmVzcyB0byAzLjRcdTIwMTM1LjAgbW0uJztcbiAgICAgIGxhYkF1ZGlvLnBsYXlDcmFjaygpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRoaWNrbmVzc0ZlZWRiYWNrID1cbiAgICAgICAgJ1N0cmVzcyBTaGllbGRpbmcgQWxlcnQhIEF0ICcgK1xuICAgICAgICB0aGlzLnBsYXRlVGhpY2tuZXNzTW0udG9GaXhlZCgxKSArXG4gICAgICAgICcgbW0sIHRoZSBvdmVybHkgc3RpZmYgcGxhdGUgc3RlYWxzICcgK1xuICAgICAgICBtLnBsYXRlTG9hZFBjdCArXG4gICAgICAgICclIG9mIHRoZSBsb2FkLCB3ZWFrZW5pbmcgbGl2aW5nIGJvbmUgdW5kZXJuZWF0aC4nO1xuICAgICAgbGFiQXVkaW8ucGxheVdhcm4oKTtcbiAgICB9XG4gICAgdGhpcy5jYi5vbkNvbnRyb2xzQ2hhbmdlZCgpO1xuICB9XG5cbiAgLy8gLS0tIDFDIExvZ2ljIC0tLVxuICBydW5DZWxsU2VlZGluZygpOiB2b2lkIHtcbiAgICB0aGlzLnNlZWRpbmdBY3RpdmUgPSB0cnVlO1xuICAgIGNvbnN0IHRhcmdldCA9XG4gICAgICB0aGlzLmNvYXRpbmdUeXBlID09PSAncG9yb3VzJ1xuICAgICAgICA/IDAuOTRcbiAgICAgICAgOiB0aGlzLmNvYXRpbmdUeXBlID09PSAnc2FuZGJsYXN0ZWQnXG4gICAgICAgICAgPyAwLjU2XG4gICAgICAgICAgOiAwLjI7XG4gICAgdGhpcy5wb3Jlcy5mb3JFYWNoKChwLCBpKSA9PiB7XG4gICAgICBwLnRhcmdldEJvdW5kID0gTWF0aC5taW4oMSwgdGFyZ2V0ICsgKChpICUgMykgLSAxKSAqIDAuMDQpO1xuICAgIH0pO1xuICAgIGlmICh0aGlzLmNvYXRpbmdUeXBlID09PSAncG9yb3VzJykge1xuICAgICAgbGFiQXVkaW8ucGxheUNoaW1lKDEuMCk7XG4gICAgICBzZXRUaW1lb3V0KCgpID0+IGxhYkF1ZGlvLnBsYXlDaGltZSgxLjE4KSwgMjIwKTtcbiAgICAgIHNldFRpbWVvdXQoKCkgPT4gbGFiQXVkaW8ucGxheUNoaW1lKDEuMzYpLCA0NDApO1xuICAgICAgdGhpcy5hZGhlc2lvblBhc3NlZCA9IHRydWU7XG4gICAgICB0aGlzLmFzc2F5RmVlZGJhY2sgPVxuICAgICAgICAnU3Ryb25nIE9zc2VvaW50ZWdyYXRpb24hIExpdmluZyBib25lIGNlbGxzIGxvY2tlZCBpbnRvIHRoZSBtaWNyby1wb3JlcyBhbmQgbGl0IHVwIGVtZXJhbGQgZ3JlZW4uJztcbiAgICAgIHRoaXMuY2hlY2tBc3NheU1pbGVzdG9uZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICBsYWJBdWRpby5wbGF5U2NhbigpO1xuICAgICAgdGhpcy5hc3NheUZlZWRiYWNrID1cbiAgICAgICAgdGhpcy5jb2F0aW5nVHlwZSA9PT0gJ3Ntb290aCdcbiAgICAgICAgICA/ICdTbW9vdGggbWV0YWwgZ2l2ZXMgYm9uZSBjZWxscyBub3RoaW5nIHRvIGdyaXAgKEJpbmRpbmcgPCAyNSUpLiBUcnkgdGhlIE1pY3JvLVBvcm91cyBIeWRyb3h5YXBhdGl0ZSBjb2F0aW5nISdcbiAgICAgICAgICA6ICdTYW5kYmxhc3RlZCB0ZXh0dXJlIGhlbHBzIGEgYml0ICh+NTUlKSwgYnV0IGRlZXAgTWljcm8tUG9yb3VzIGNvYXRpbmdzIGFuY2hvciBib25lIGNlbGxzIG11Y2ggc3Ryb25nZXIhJztcbiAgICB9XG4gICAgdGhpcy5jYi5vbkNvbnRyb2xzQ2hhbmdlZCgpO1xuICB9XG5cbiAgcnVuU2hvY2tEcm9wVGVzdCgpOiB2b2lkIHtcbiAgICB0aGlzLnNob2NrV2F2ZVRpbWVyID0gMS40O1xuICAgIGxhYkF1ZGlvLnBsYXlUaHVtcCgpO1xuICAgIGlmICh0aGlzLmN1c2hpb25UeXBlID09PSAndHJhYmVjdWxhcicpIHtcbiAgICAgIHRoaXMubGFzdFBlYWtJbXBhY3RHID0gMi40O1xuICAgICAgdGhpcy5zaG9ja1Bhc3NlZCA9IHRydWU7XG4gICAgICB0aGlzLmFzc2F5RmVlZGJhY2sgPVxuICAgICAgICAnSW1wYWN0IEN1c2hpb25lZCEgVGhlIHBvcm91cyB0cmFiZWN1bGFyIGxheWVyIGFic29yYmVkIDY4JSBvZiBoZWVsLXN0cmlrZSBzaG9jaywgcHJvdGVjdGluZyBzdXJyb3VuZGluZyBib25lLic7XG4gICAgICBzZXRUaW1lb3V0KCgpID0+IGxhYkF1ZGlvLnBsYXlTdWNjZXNzKCksIDI0MCk7XG4gICAgICB0aGlzLmNoZWNrQXNzYXlNaWxlc3RvbmUoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuY3VzaGlvblR5cGUgPT09ICd0aGluJykge1xuICAgICAgdGhpcy5sYXN0UGVha0ltcGFjdEcgPSA1LjE7XG4gICAgICB0aGlzLmFzc2F5RmVlZGJhY2sgPVxuICAgICAgICAnTW9kZXJhdGUgc2hvY2sgKDUuMSBHKS4gQmV0dGVyIHRoYW4gcmlnaWQgY29udGFjdCwgYnV0IGEgUG9yb3VzIFRyYWJlY3VsYXIgQ3VzaGlvbiBwcm90ZWN0cyBib25lIG11Y2ggYmV0dGVyLic7XG4gICAgICBzZXRUaW1lb3V0KCgpID0+IGxhYkF1ZGlvLnBsYXlXYXJuKCksIDIyMCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubGFzdFBlYWtJbXBhY3RHID0gOC40O1xuICAgICAgdGhpcy5hc3NheUZlZWRiYWNrID1cbiAgICAgICAgJ0hpZ2ggSW1wYWN0IFNwaWtlICg4LjQgRykhIFdpdGhvdXQgYSBwb3JvdXMgY3VzaGlvbiBsYXllciwgc3VkZGVuIHdhbGtpbmcgam9sdHMgaGFtbWVyIHRoZSBib25lIGVkZ2UuJztcbiAgICAgIHNldFRpbWVvdXQoKCkgPT4gbGFiQXVkaW8ucGxheVdhcm4oKSwgMjIwKTtcbiAgICB9XG4gICAgdGhpcy5jYi5vbkNvbnRyb2xzQ2hhbmdlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja0Fzc2F5TWlsZXN0b25lKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmFkaGVzaW9uUGFzc2VkICYmIHRoaXMuc2hvY2tQYXNzZWQpIHtcbiAgICAgIHRoaXMuY2Iub25Db21wbGV0ZU1pbGVzdG9uZSgnY2VsbEFkaGVzaW9uQW5kU2hvY2snLCAyMDApO1xuICAgIH1cbiAgfVxuXG4gIGhhbmRsZUNhbnZhc1BvaW50ZXJEb3duKHg6IG51bWJlciwgeTogbnVtYmVyLCB3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnN1YlRhYiAhPT0gJ2Fzc2F5JykgcmV0dXJuO1xuICAgIC8vIENoZWNrIGlmIHBsYXllciB0YXBwZWQgYSBwb3JlIGluIHRoZSB1cHBlciBjZWxsIGFkaGVzaW9uIGNoYW1iZXJcbiAgICBjb25zdCBib3hYID0gd2lkdGggKiAwLjA4O1xuICAgIGNvbnN0IGJveFkgPSBoZWlnaHQgKiAwLjE0O1xuICAgIGNvbnN0IGJveFcgPSB3aWR0aCAqIDAuODQ7XG4gICAgY29uc3QgYm94SCA9IGhlaWdodCAqIDAuMzY7XG4gICAgaWYgKHggPj0gYm94WCAmJiB4IDw9IGJveFggKyBib3hXICYmIHkgPj0gYm94WSAmJiB5IDw9IGJveFkgKyBib3hIKSB7XG4gICAgICBmb3IgKGNvbnN0IHBvcmUgb2YgdGhpcy5wb3Jlcykge1xuICAgICAgICBjb25zdCBweCA9IGJveFggKyBwb3JlLm54ICogYm94VztcbiAgICAgICAgY29uc3QgcHkgPSBib3hZICsgcG9yZS5ueSAqIGJveEg7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHggLSBweCwgeSAtIHB5KTtcbiAgICAgICAgaWYgKGRpc3QgPCBNYXRoLm1heCgyNCwgcG9yZS5yICogYm94VyAqIDEuNCkpIHtcbiAgICAgICAgICBjb25zdCBib29zdCA9IHRoaXMuY29hdGluZ1R5cGUgPT09ICdwb3JvdXMnID8gMC4zNSA6IDAuMTI7XG4gICAgICAgICAgcG9yZS50YXJnZXRCb3VuZCA9IE1hdGgubWluKDEsIHBvcmUudGFyZ2V0Qm91bmQgKyBib29zdCk7XG4gICAgICAgICAgcG9yZS5ib3VuZCA9IE1hdGgubWluKDEsIHBvcmUuYm91bmQgKyBib29zdCAqIDAuOCk7XG4gICAgICAgICAgbGFiQXVkaW8ucGxheUNoaW1lKDAuOTUgKyBwb3JlLmJvdW5kICogMC40NSk7XG4gICAgICAgICAgaWYgKHRoaXMuY29hdGluZ1R5cGUgPT09ICdwb3JvdXMnICYmIHRoaXMuYmluZGluZ1N0cmVuZ3RoID49IDgyKSB7XG4gICAgICAgICAgICB0aGlzLmFkaGVzaW9uUGFzc2VkID0gdHJ1ZTtcbiAgICAgICAgICAgIHRoaXMuY2hlY2tBc3NheU1pbGVzdG9uZSgpO1xuICAgICAgICAgICAgdGhpcy5jYi5vbkNvbnRyb2xzQ2hhbmdlZCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShkdDogbnVtYmVyLCBfdGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NhbkFjdGl2ZSkge1xuICAgICAgdGhpcy5zY2FuUHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCB0aGlzLnNjYW5Qcm9ncmVzcyArIGR0ICogMS41KTtcbiAgICB9XG4gICAgaWYgKHRoaXMud2Fsa1Rlc3RUaW1lciA+IDApIHtcbiAgICAgIHRoaXMud2Fsa1Rlc3RUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMud2Fsa1Rlc3RUaW1lciAtIGR0KTtcbiAgICAgIHRoaXMud2Fsa0N5Y2xlUGhhc2UgKz0gZHQgKiA3LjU7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMud2Fsa0N5Y2xlUGhhc2UgKz0gZHQgKiAyLjI7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2hvY2tXYXZlVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnNob2NrV2F2ZVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zaG9ja1dhdmVUaW1lciAtIGR0KTtcbiAgICB9XG5cbiAgICAvLyBTbW9vdGhseSBhbmltYXRlIHBvcmUgYmluZGluZ1xuICAgIGxldCBzdW0gPSAwO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBvcmVzKSB7XG4gICAgICBwLmJvdW5kICs9IChwLnRhcmdldEJvdW5kIC0gcC5ib3VuZCkgKiBNYXRoLm1pbigxLCBkdCAqIDMuOCk7XG4gICAgICBzdW0gKz0gcC5ib3VuZDtcbiAgICB9XG4gICAgaWYgKHRoaXMucG9yZXMubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5iaW5kaW5nU3RyZW5ndGggPSBNYXRoLnJvdW5kKChzdW0gLyB0aGlzLnBvcmVzLmxlbmd0aCkgKiAxMDApO1xuICAgIH1cbiAgfVxuXG4gIHJlbmRlcihyYzogU2ltQ2FudmFzQ29udGV4dCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN1YlRhYiA9PT0gJ21hdGNoJykge1xuICAgICAgdGhpcy5yZW5kZXJNYXRjaFNjZW5lKHJjKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3ViVGFiID09PSAndGhpY2tuZXNzJykge1xuICAgICAgdGhpcy5yZW5kZXJUaGlja25lc3NTY2VuZShyYyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmVuZGVyQXNzYXlTY2VuZShyYyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJNYXRjaFNjZW5lKHsgY3R4LCB3aWR0aCwgaGVpZ2h0LCB0aW1lLCBzcHJpdGVzIH06IFNpbUNhbnZhc0NvbnRleHQpOiB2b2lkIHtcbiAgICBjb25zdCBzY2VuYXJpbyA9IFNUUkVTU19TQ0VOQVJJT1NbdGhpcy5zY2VuYXJpb0lkeF07XG4gICAgY29uc3QgbWF0ID0gQklPTUFURVJJQUxTLmZpbmQoKG0pID0+IG0uaWQgPT09IHRoaXMuc2VsZWN0ZWRNYXRlcmlhbElkKSE7XG5cbiAgICAvLyBIZWFkZXIgdGFnIGluc2lkZSBjYW52YXNcbiAgICB0aGlzLmRyYXdDYW52YXNCYWRnZShjdHgsIDE4LCAxOCwgJ1RJU1NVRSBJTU1FUlNJT04gQ0hBTUJFUiBcdTIwMjIgMzdcdTAwQjBDIFNBTElORScpO1xuXG4gICAgY29uc3QgY3ggPSB3aWR0aCAqIDAuNTtcbiAgICBjb25zdCBjeSA9IGhlaWdodCAqIDAuNTI7XG4gICAgY29uc3QgY2hhbWJlclIgPSBNYXRoLm1pbih3aWR0aCwgaGVpZ2h0KSAqIDAuMzM7XG5cbiAgICAvLyBPdXRlciBnbG93aW5nIHNhbGluZSBiYXRoIHJpbmdcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGN4LCBjeSwgY2hhbWJlclIgKiAwLjE1LCBjeCwgY3ksIGNoYW1iZXJSICogMS4xNSk7XG4gICAgY29uc3QgaXNSZWplY3RlZCA9XG4gICAgICAodGhpcy5zY2FuUmVzdWx0ICYmICF0aGlzLnNjYW5SZXN1bHQub2spIHx8ICFtYXQuYmlvY29tcGF0aWJsZTtcbiAgICBncmFkLmFkZENvbG9yU3RvcChcbiAgICAgIDAsXG4gICAgICBpc1JlamVjdGVkID8gJ3JnYmEoMjUxLCAxMTMsIDEzMywgMC4yMiknIDogJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjIwKSdcbiAgICApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDExLCAxOSwgMzIsIDAuMDUpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCBjaGFtYmVyUiAqIDEuMTUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQ2hhbWJlciByaW5nIGJvcmRlclxuICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzUmVqZWN0ZWQgPyAnI2ZiNzE4NScgOiAnIzIyZDNlZSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIGNoYW1iZXJSLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gRmxvYXRpbmcgd2FybSBzYWxpbmUgcGFydGljbGVzICYgbGl2aW5nIGNlbGxzIGFyb3VuZCBpbXBsYW50XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxODsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoaSAvIDE4KSAqIE1hdGguUEkgKiAyICsgdGltZSAqIChpc1JlamVjdGVkID8gMS4xIDogMC4zNSk7XG4gICAgICBjb25zdCBkaXN0ID0gY2hhbWJlclIgKiAoMC42MiArIDAuMjYgKiBNYXRoLnNpbih0aW1lICogMS40ICsgaSAqIDEuOSkpO1xuICAgICAgY29uc3QgcHggPSBjeCArIE1hdGguY29zKGFuZykgKiBkaXN0O1xuICAgICAgY29uc3QgcHkgPSBjeSArIE1hdGguc2luKGFuZykgKiBkaXN0O1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzUmVqZWN0ZWRcbiAgICAgICAgPyBpICUgMiA9PT0gMFxuICAgICAgICAgID8gJ3JnYmEoMjUxLCAxMTMsIDEzMywgMC44NSknXG4gICAgICAgICAgOiAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNzUpJ1xuICAgICAgICA6ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC43OCknO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhweCwgcHksIGlzUmVqZWN0ZWQgPyA1LjUgOiA0LjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gQ2VudGVyIGltcGxhbnQgc2FtcGxlIHZpc3VhbGl6YXRpb25cbiAgICBpZiAoc3ByaXRlcy50aWJpYSAmJiBzY2VuYXJpby5pZCA9PT0gJ3RpYmlhX3BsYXRlJykge1xuICAgICAgY29uc3QgaCA9IGNoYW1iZXJSICogMS4xNTtcbiAgICAgIGNvbnN0IHcgPSBoICogKHNwcml0ZXMudGliaWEud2lkdGggLyBzcHJpdGVzLnRpYmlhLmhlaWdodCk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gbWF0LmNvbG9yO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxODtcbiAgICAgIGN0eC5kcmF3SW1hZ2Uoc3ByaXRlcy50aWJpYSwgY3ggLSB3IC8gMiwgY3kgLSBoIC8gMiwgdywgaCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBDbGVhbiBzY2hlbWF0aWMgc2FtcGxlIGNhcHN1bGUvbGVhZFxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC50cmFuc2xhdGUoY3gsIGN5KTtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IG1hdC5jb2xvcjtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTY7XG4gICAgICBjdHguZmlsbFN0eWxlID0gbWF0LmNvbG9yO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNlMmU4ZjAnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBpZiAoc2NlbmFyaW8uaWQgPT09ICdwYWNlbWFrZXJfbGVhZCcpIHtcbiAgICAgICAgLy8gRmxleGlibGUgcHVsc2luZyB3YXZlIGxlYWRcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBmb3IgKGxldCBpID0gLTUwOyBpIDw9IDUwOyBpICs9IDQpIHtcbiAgICAgICAgICBjb25zdCBseCA9IGkgKiAoY2hhbWJlclIgLyA3Mik7XG4gICAgICAgICAgY29uc3QgbHkgPSBNYXRoLnNpbihpICogMC4wOCArIHRpbWUgKiA0KSAqIDE2O1xuICAgICAgICAgIGlmIChpID09PSAtNTApIGN0eC5tb3ZlVG8obHgsIGx5KTtcbiAgICAgICAgICBlbHNlIGN0eC5saW5lVG8obHgsIGx5KTtcbiAgICAgICAgfVxuICAgICAgICBjdHgubGluZVdpZHRoID0gMTA7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IG1hdC5jb2xvcjtcbiAgICAgICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBTdXJnaWNhbCBwaW4vcGxhdGUgc2FtcGxlXG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LnJvdW5kUmVjdCgtMjQsIC1jaGFtYmVyUiAqIDAuNDUsIDQ4LCBjaGFtYmVyUiAqIDAuOSwgMTQpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzBiMTMyMCc7XG4gICAgICAgIGZvciAobGV0IGsgPSAtMTsgayA8PSAxOyBrKyspIHtcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgY3R4LmFyYygwLCBrICogY2hhbWJlclIgKiAwLjIyLCA2LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgc2Nhbm5lciBiZWFtXG4gICAgaWYgKHRoaXMuc2NhbkFjdGl2ZSkge1xuICAgICAgY29uc3Qgc3kgPSBjeSAtIGNoYW1iZXJSICsgdGhpcy5zY2FuUHJvZ3Jlc3MgKiBjaGFtYmVyUiAqIDI7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzIyZDNlZSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oY3ggLSBjaGFtYmVyUiwgc3kpO1xuICAgICAgY3R4LmxpbmVUbyhjeCArIGNoYW1iZXJSLCBzeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQm90dG9tIHJlYWRvdXQgcGlsbFxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNSwgMjMsIDQyLCAwLjg0KSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjM1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjb25zdCBwaWxsVyA9IE1hdGgubWluKHdpZHRoIC0gMzYsIDM2MCk7XG4gICAgY29uc3QgcGlsbFggPSBjeCAtIHBpbGxXIC8gMjtcbiAgICBjb25zdCBwaWxsWSA9IGhlaWdodCAtIDQ4O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KHBpbGxYLCBwaWxsWSwgcGlsbFcsIDMyLCA4KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2UyZThmMCc7XG4gICAgY3R4LmZvbnQgPSAnNjAwIDEzcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dChcbiAgICAgIGAke3NjZW5hcmlvLmJvZHlTaXRlfSAgXHUyMDIyICBTYW1wbGU6ICR7bWF0LnNob3J0TmFtZX1gLFxuICAgICAgY3gsXG4gICAgICBwaWxsWSArIDIxXG4gICAgKTtcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaGlja25lc3NTY2VuZSh7IGN0eCwgd2lkdGgsIGhlaWdodCwgdGltZSB9OiBTaW1DYW52YXNDb250ZXh0KTogdm9pZCB7XG4gICAgY29uc3QgbSA9IHRoaXMuZ2V0VGhpY2tuZXNzTWV0cmljcygpO1xuICAgIHRoaXMuZHJhd0NhbnZhc0JhZGdlKGN0eCwgMTgsIDE4LCAnVElCSUEgSU1QTEFOVCBMT0FEIFNJTVVMQVRPUiBcdTIwMjIgQ1lDTElDIEdBSVQnKTtcblxuICAgIGNvbnN0IGN4ID0gd2lkdGggKiAwLjU7XG4gICAgY29uc3QgdG9wWSA9IGhlaWdodCAqIDAuMTY7XG4gICAgY29uc3QgYm90WSA9IGhlaWdodCAqIDAuODQ7XG4gICAgY29uc3QgYm9uZUggPSBib3RZIC0gdG9wWTtcbiAgICBjb25zdCBwdWxzZSA9IE1hdGguc2luKHRoaXMud2Fsa0N5Y2xlUGhhc2UpICogMC41ICsgMC41O1xuICAgIGNvbnN0IGxvYWRCb29zdCA9IHRoaXMud2Fsa1Rlc3RUaW1lciA+IDAgPyAxLjAgOiAwLjQ1O1xuXG4gICAgLy8gRHJhdyBhbmF0b21pY2FsIHNoaW4gYm9uZSAodGliaWEpIHNpbGhvdWV0dGVcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IGJvbmVBbHBoYSA9IG0uc3RhdHVzID09PSAnc2hpZWxkaW5nJyA/IDAuNDIgKyAwLjE1ICogTWF0aC5zaW4odGltZSAqIDUpIDogMC44ODtcbiAgICBjb25zdCBib25lU3Ryb2tlID1cbiAgICAgIG0uc3RhdHVzID09PSAnc2hpZWxkaW5nJyA/ICcjZmJiZjI0JyA6ICcjMzhiZGY4JztcblxuICAgIGN0eC5maWxsU3R5bGUgPVxuICAgICAgbS5zdGF0dXMgPT09ICdzaGllbGRpbmcnXG4gICAgICAgID8gYHJnYmEoMjUxLCAxOTEsIDM2LCAke2JvbmVBbHBoYSAqIDAuMjJ9KWBcbiAgICAgICAgOiBgcmdiYSg1NiwgMTg5LCAyNDgsICR7Ym9uZUFscGhhICogMC4yMn0pYDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBib25lU3Ryb2tlO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjeCAtIDU2LCB0b3BZICsgMTIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKGN4IC0gMzIsIHRvcFkgKyBib25lSCAqIDAuMjIsIGN4IC0gMjYsIHRvcFkgKyBib25lSCAqIDAuNSk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oY3ggLSAyOCwgdG9wWSArIGJvbmVIICogMC44MiwgY3ggLSA0NCwgYm90WSAtIDgpO1xuICAgIGN0eC5saW5lVG8oY3ggKyA0NCwgYm90WSAtIDgpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKGN4ICsgMjgsIHRvcFkgKyBib25lSCAqIDAuODIsIGN4ICsgMjYsIHRvcFkgKyBib25lSCAqIDAuNSk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oY3ggKyAzMiwgdG9wWSArIGJvbmVIICogMC4yMiwgY3ggKyA1NiwgdG9wWSArIDEyKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBGcmFjdHVyZSBsaW5lIGluIG1pZGRsZSBvZiB0aWJpYVxuICAgIGNvbnN0IG1pZFkgPSAodG9wWSArIGJvdFkpICogMC41O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0OCwgMjUwLCAyNTIsIDAuNTUpJztcbiAgICBjdHguc2V0TGluZURhc2goWzUsIDRdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjeCAtIDI1LCBtaWRZIC0gNik7XG4gICAgY3R4LmxpbmVUbyhjeCArIDI1LCBtaWRZICsgOCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBEcmF3IHRpdGFuaXVtIGZpeGF0aW9uIHBsYXRlIG1vdW50ZWQgb24gcmlnaHQgc2lkZSBvZiBib25lXG4gICAgY29uc3QgcGxhdGVQeCA9IDggKyB0aGlzLnBsYXRlVGhpY2tuZXNzTW0gKiA0LjI7XG4gICAgY29uc3QgcGxhdGVYID0gY3ggKyAyNDtcbiAgICBjb25zdCBwbGF0ZVRvcCA9IHRvcFkgKyBib25lSCAqIDAuMTc7XG4gICAgY29uc3QgcGxhdGVIID0gYm9uZUggKiAwLjY2O1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICBtLnN0YXR1cyA9PT0gJ2ZhdGlndWUnXG4gICAgICAgID8gJyNmYjcxODUnXG4gICAgICAgIDogbS5zdGF0dXMgPT09ICdzYWZlJ1xuICAgICAgICAgID8gJyMzNGQzOTknXG4gICAgICAgICAgOiAnI2ZiYmYyNCc7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gY3R4LmZpbGxTdHlsZTtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDEyICsgcHVsc2UgKiAxMCAqIGxvYWRCb29zdDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdChwbGF0ZVgsIHBsYXRlVG9wLCBwbGF0ZVB4LCBwbGF0ZUgsIDYpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuXG4gICAgLy8gRml4YXRpb24gc2NyZXdzIGNyb3NzaW5nIHBsYXRlIGludG8gYm9uZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZTJlOGYwJztcbiAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICBmb3IgKGNvbnN0IGZyYWMgb2YgWzAuMTYsIDAuMzQsIDAuNjYsIDAuODRdKSB7XG4gICAgICBjb25zdCBzeSA9IHBsYXRlVG9wICsgcGxhdGVIICogZnJhYztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocGxhdGVYICsgcGxhdGVQeCArIDMsIHN5KTtcbiAgICAgIGN0eC5saW5lVG8oY3ggLSAxOCwgc3kpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIElmIGZhdGlndWUgcmlzayBpcyBoaWdoLCBkcmF3IGZsYXNoaW5nIGNvcmFsIG1pY3JvLWNyYWNrcyBvbiBwbGF0ZVxuICAgIGlmIChtLnN0YXR1cyA9PT0gJ2ZhdGlndWUnKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZjFmMic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocGxhdGVYICsgcGxhdGVQeCwgbWlkWSk7XG4gICAgICBjdHgubGluZVRvKHBsYXRlWCArIHBsYXRlUHggKiAwLjM1LCBtaWRZIC0gNyk7XG4gICAgICBjdHgubGluZVRvKHBsYXRlWCArIHBsYXRlUHggKiAwLjcsIG1pZFkgKyA2KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBBbmltYXRlZCB3YWxraW5nIGxvYWQgYXJyb3dzIGF0IHRvcFxuICAgIGNvbnN0IGFycm93T2Zmc2V0ID0gcHVsc2UgKiAxMCAqIGxvYWRCb29zdDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzIyZDNlZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMjJkM2VlJztcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGZvciAoY29uc3QgYXggb2YgW2N4IC0gMTQsIGN4ICsgMTRdKSB7XG4gICAgICBjb25zdCBheTEgPSB0b3BZIC0gMjQgKyBhcnJvd09mZnNldDtcbiAgICAgIGNvbnN0IGF5MiA9IHRvcFkgLSA0ICsgYXJyb3dPZmZzZXQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGF4LCBheTEpO1xuICAgICAgY3R4LmxpbmVUbyhheCwgYXkyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oYXggLSA1LCBheTIgLSA2KTtcbiAgICAgIGN0eC5saW5lVG8oYXggKyA1LCBheTIgLSA2KTtcbiAgICAgIGN0eC5saW5lVG8oYXgsIGF5MiArIDIpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBMZWZ0ICYgUmlnaHQgbG9hZC1zaGFyZSB0ZWxlbWV0cnkgY2FsbG91dHNcbiAgICB0aGlzLmRyYXdDYWxsb3V0Qm94KFxuICAgICAgY3R4LFxuICAgICAgMTgsXG4gICAgICBoZWlnaHQgKiAwLjQyLFxuICAgICAgYEJPTkUgTE9BRGAsXG4gICAgICBgJHttLmJvbmVMb2FkUGN0fSVgLFxuICAgICAgbS5zdGF0dXMgPT09ICdzaGllbGRpbmcnID8gJyNmYmJmMjQnIDogJyMzNGQzOTknXG4gICAgKTtcbiAgICB0aGlzLmRyYXdDYWxsb3V0Qm94KFxuICAgICAgY3R4LFxuICAgICAgd2lkdGggLSAxMzQsXG4gICAgICBoZWlnaHQgKiAwLjQyLFxuICAgICAgYFBMQVRFICgke3RoaXMucGxhdGVUaGlja25lc3NNbS50b0ZpeGVkKDEpfSBtbSlgLFxuICAgICAgYCR7bS5wbGF0ZUxvYWRQY3R9JWAsXG4gICAgICBtLnN0YXR1cyA9PT0gJ2ZhdGlndWUnID8gJyNmYjcxODUnIDogbS5zdGF0dXMgPT09ICdzYWZlJyA/ICcjMzRkMzk5JyA6ICcjZmJiZjI0J1xuICAgICk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQXNzYXlTY2VuZSh7IGN0eCwgd2lkdGgsIGhlaWdodCwgdGltZSB9OiBTaW1DYW52YXNDb250ZXh0KTogdm9pZCB7XG4gICAgdGhpcy5kcmF3Q2FudmFzQmFkZ2UoXG4gICAgICBjdHgsXG4gICAgICAxOCxcbiAgICAgIDE0LFxuICAgICAgJ1BPUk9VUyBDT0FUSU5HIENFTEwgQURIRVNJT04gJiBTSE9DSyBDVVNISU9OIEFTU0FZJ1xuICAgICk7XG5cbiAgICAvLyBVcHBlciBDaGFtYmVyOiBDZWxsIEFkaGVzaW9uIFBvcmVzXG4gICAgY29uc3QgYm94WCA9IHdpZHRoICogMC4wODtcbiAgICBjb25zdCBib3hZID0gaGVpZ2h0ICogMC4xNDtcbiAgICBjb25zdCBib3hXID0gd2lkdGggKiAwLjg0O1xuICAgIGNvbnN0IGJveEggPSBoZWlnaHQgKiAwLjM2O1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE1LCAyMywgNDIsIDAuNzgpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgzNCwgMjExLCAyMzgsIDAuNCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QoYm94WCwgYm94WSwgYm94VywgYm94SCwgMTApO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhM2I4JztcbiAgICBjdHguZm9udCA9ICc2MDAgMTJweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHguZmlsbFRleHQoXG4gICAgICBgT1NTRU9JTlRFR1JBVElPTiBQT1JFUyAoVGFwIHBvcmVzIG9yIGNsaWNrIFNlZWQpICBcdTIwMjIgIEJpbmRpbmc6ICR7dGhpcy5iaW5kaW5nU3RyZW5ndGh9JWAsXG4gICAgICBib3hYICsgMTIsXG4gICAgICBib3hZICsgMThcbiAgICApO1xuXG4gICAgZm9yIChjb25zdCBwb3JlIG9mIHRoaXMucG9yZXMpIHtcbiAgICAgIGNvbnN0IHB4ID0gYm94WCArIHBvcmUubnggKiBib3hXO1xuICAgICAgY29uc3QgcHkgPSBib3hZICsgMTIgKyBwb3JlLm55ICogKGJveEggLSAxOCk7XG4gICAgICBjb25zdCByYWQgPSBNYXRoLm1heCgxMCwgcG9yZS5yICogYm94Vyk7XG5cbiAgICAgIC8vIFBvcmUgY2F2aXR5XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMwOTExMWQnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhweCwgcHksIHJhZCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gR2xvd2luZyBlbWVyYWxkIGJpbmRpbmcgcmluZ1xuICAgICAgY29uc3QgZ2xvdyA9IHBvcmUuYm91bmQ7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuODggKyAwLjEyICogTWF0aC5zaW4odGltZSAqIDQgKyBwb3JlLnB1bHNlUGhhc2UpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID1cbiAgICAgICAgZ2xvdyA+IDAuNzJcbiAgICAgICAgICA/IGByZ2JhKDUyLCAyMTEsIDE1MywgJHswLjk1ICogcHVsc2V9KWBcbiAgICAgICAgICA6IGdsb3cgPiAwLjRcbiAgICAgICAgICAgID8gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjc1KSdcbiAgICAgICAgICAgIDogJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC40NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIgKyBnbG93ICogMi41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhweCwgcHksIHJhZCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBpZiAoZ2xvdyA+IDAuMjUpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDUyLCAyMTEsIDE1MywgJHtnbG93ICogMC42NSAqIHB1bHNlfSlgO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocHgsIHB5LCByYWQgKiAoMC4zNSArIGdsb3cgKiAwLjQ4KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIExvd2VyIENoYW1iZXI6IFNob2NrIEFic29ycHRpb24gRHJvcCBUZXN0XG4gICAgY29uc3Qgc1kgPSBoZWlnaHQgKiAwLjU2O1xuICAgIGNvbnN0IHNIID0gaGVpZ2h0ICogMC4zNjtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTUsIDIzLCA0MiwgMC43OCknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC40KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdChib3hYLCBzWSwgYm94Vywgc0gsIDEwKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgY3R4LmZpbGxUZXh0KFxuICAgICAgYFNIT0NLIEFCU09SUFRJT04gVEVTVCAgXHUyMDIyICBMYXllcjogJHt0aGlzLmN1c2hpb25UeXBlLnRvVXBwZXJDYXNlKCl9ICBcdTIwMjIgIFBlYWsgQm9uZSBGb3JjZTogJHtcbiAgICAgICAgdGhpcy5sYXN0UGVha0ltcGFjdEcgPiAwID8gdGhpcy5sYXN0UGVha0ltcGFjdEcudG9GaXhlZCgxKSArICcgRycgOiAnLS0nXG4gICAgICB9YCxcbiAgICAgIGJveFggKyAxMixcbiAgICAgIHNZICsgMThcbiAgICApO1xuXG4gICAgY29uc3QgbGF5ZXJYID0gYm94WCArIDI0O1xuICAgIGNvbnN0IGxheWVyVyA9IGJveFcgLSA0ODtcbiAgICBjb25zdCBpbXBhY3RZID0gc1kgKyAzNDtcbiAgICBjb25zdCBjdXNoaW9uSCA9IHRoaXMuY3VzaGlvblR5cGUgPT09ICd0cmFiZWN1bGFyJyA/IDI4IDogdGhpcy5jdXNoaW9uVHlwZSA9PT0gJ3RoaW4nID8gMTQgOiA0O1xuICAgIGNvbnN0IGJvbmVZID0gaW1wYWN0WSArIDI2ICsgY3VzaGlvbkg7XG5cbiAgICAvLyBUb3Agc3RyaWtlciBiYXIgKGhlZWwgc3RyaWtlKVxuICAgIGNvbnN0IGRyb3BPZmZzZXQgPVxuICAgICAgdGhpcy5zaG9ja1dhdmVUaW1lciA+IDBcbiAgICAgICAgPyBNYXRoLnNpbihNYXRoLm1pbigxLCAoMS40IC0gdGhpcy5zaG9ja1dhdmVUaW1lcikgKiA0KSAqIE1hdGguUEkpICogMTRcbiAgICAgICAgOiAwO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2NiZDVlMSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QobGF5ZXJYICsgbGF5ZXJXICogMC4yLCBpbXBhY3RZICsgZHJvcE9mZnNldCwgbGF5ZXJXICogMC42LCAxNCwgNCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIEN1c2hpb24gbGF5ZXJcbiAgICBpZiAodGhpcy5jdXNoaW9uVHlwZSAhPT0gJ25vbmUnKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID1cbiAgICAgICAgdGhpcy5jdXNoaW9uVHlwZSA9PT0gJ3RyYWJlY3VsYXInXG4gICAgICAgICAgPyAncmdiYSg1MiwgMjExLCAxNTMsIDAuNTUpJ1xuICAgICAgICAgIDogJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjQpJztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHRoaXMuY3VzaGlvblR5cGUgPT09ICd0cmFiZWN1bGFyJyA/ICcjMzRkMzk5JyA6ICcjMjJkM2VlJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgucm91bmRSZWN0KGxheWVyWCwgaW1wYWN0WSArIDIyLCBsYXllclcsIGN1c2hpb25ILCA2KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gTGl2aW5nIGJvbmUgc3Vic3RyYXRlXG4gICAgY29uc3Qgc2hvY2tDb2xvciA9XG4gICAgICB0aGlzLnNob2NrV2F2ZVRpbWVyID4gMCAmJiB0aGlzLmN1c2hpb25UeXBlID09PSAnbm9uZSdcbiAgICAgICAgPyAnI2ZiNzE4NSdcbiAgICAgICAgOiB0aGlzLnNob2NrUGFzc2VkXG4gICAgICAgICAgPyAnIzM0ZDM5OSdcbiAgICAgICAgICA6ICcjMzhiZGY4JztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMzAsIDQxLCA1OSwgMC45KSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc2hvY2tDb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdChsYXllclgsIGJvbmVZLCBsYXllclcsIDI0LCA2KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2UyZThmMCc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dCgnTElWSU5HIFRJQklBIEJPTkUnLCBsYXllclggKyBsYXllclcgLyAyLCBib25lWSArIDE2KTtcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuXG4gICAgLy8gRXhwYW5kaW5nIHNob2NrIHJpbmcgZHVyaW5nIGltcGFjdFxuICAgIGlmICh0aGlzLnNob2NrV2F2ZVRpbWVyID4gMCkge1xuICAgICAgY29uc3QgcHJvZyA9IDEgLSB0aGlzLnNob2NrV2F2ZVRpbWVyIC8gMS40O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID1cbiAgICAgICAgdGhpcy5jdXNoaW9uVHlwZSA9PT0gJ3RyYWJlY3VsYXInXG4gICAgICAgICAgPyBgcmdiYSg1MiwgMjExLCAxNTMsICR7MSAtIHByb2d9KWBcbiAgICAgICAgICA6IGByZ2JhKDI1MSwgMTEzLCAxMzMsICR7MSAtIHByb2d9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5lbGxpcHNlKFxuICAgICAgICBsYXllclggKyBsYXllclcgLyAyLFxuICAgICAgICBpbXBhY3RZICsgMjgsXG4gICAgICAgIDI0ICsgcHJvZyAqIGxheWVyVyAqIDAuNDUsXG4gICAgICAgIDggKyBwcm9nICogMjQsXG4gICAgICAgIDAsXG4gICAgICAgIDAsXG4gICAgICAgIE1hdGguUEkgKiAyXG4gICAgICApO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NhbnZhc0JhZGdlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjb25zdCB3ID0gY3R4Lm1lYXN1cmVUZXh0KHRleHQpLndpZHRoICsgMjA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDExLCAxOSwgMzIsIDAuODQpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgzNCwgMjExLCAyMzgsIDAuNDUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdCh4LCB5LCB3LCAyNCwgNik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMjJkM2VlJztcbiAgICBjdHguZmlsbFRleHQodGV4dCwgeCArIDEwLCB5ICsgMTYpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDYWxsb3V0Qm94KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgbGFiZWw6IHN0cmluZyxcbiAgICB2YWw6IHN0cmluZyxcbiAgICBjb2xvcjogc3RyaW5nXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDExLCAxOSwgMzIsIDAuODgpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KHgsIHksIDExNiwgNTIsIDgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxUZXh0KGxhYmVsLCB4ICsgMTAsIHkgKyAxOCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5mb250ID0gJzcwMCAyMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsVGV4dCh2YWwsIHggKyAxMCwgeSArIDQyKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcmVuZGVyQ29udHJvbHMoY29udGFpbmVyOiBIVE1MRWxlbWVudCk6IHZvaWQge1xuICAgIGNvbnN0IHN1YlRhYnNIdG1sID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInN1YnRhYi1yb3dcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInN1YnRhYi1idG4gJHt0aGlzLnN1YlRhYiA9PT0gJ21hdGNoJyA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS1zdWJ0YWI9XCJtYXRjaFwiPlxuICAgICAgICAgIDFBLiBNYXRlcmlhbHMgJHt0aGlzLnNvbHZlZFNjZW5hcmlvcy5zaXplID09PSBTVFJFU1NfU0NFTkFSSU9TLmxlbmd0aCA/ICdcdTI3MTMnIDogYCgke3RoaXMuc29sdmVkU2NlbmFyaW9zLnNpemV9LzMpYH1cbiAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJzdWJ0YWItYnRuICR7dGhpcy5zdWJUYWIgPT09ICd0aGlja25lc3MnID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLXN1YnRhYj1cInRoaWNrbmVzc1wiPlxuICAgICAgICAgIDFCLiBQbGF0ZSBUZXN0ICR7dGhpcy50aGlja25lc3NDZXJ0aWZpZWQgPyAnXHUyNzEzJyA6ICcnfVxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInN1YnRhYi1idG4gJHt0aGlzLnN1YlRhYiA9PT0gJ2Fzc2F5JyA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS1zdWJ0YWI9XCJhc3NheVwiPlxuICAgICAgICAgIDFDLiBQb3JlcyAmIFNob2NrICR7dGhpcy5hZGhlc2lvblBhc3NlZCAmJiB0aGlzLnNob2NrUGFzc2VkID8gJ1x1MjcxMycgOiAnJ31cbiAgICAgICAgPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgbGV0IGJvZHlIdG1sID0gJyc7XG4gICAgaWYgKHRoaXMuc3ViVGFiID09PSAnbWF0Y2gnKSB7XG4gICAgICBjb25zdCBzY2VuYXJpbyA9IFNUUkVTU19TQ0VOQVJJT1NbdGhpcy5zY2VuYXJpb0lkeF07XG4gICAgICBib2R5SHRtbCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FzZS1uYXZcIj5cbiAgICAgICAgICAgICR7U1RSRVNTX1NDRU5BUklPUy5tYXAoXG4gICAgICAgICAgICAgIChzLCBpKSA9PiBgXG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwaWxsLWJ0biAke2kgPT09IHRoaXMuc2NlbmFyaW9JZHggPyAnYWN0aXZlJyA6ICcnfSAke1xuICAgICAgICAgICAgICAgIHRoaXMuc29sdmVkU2NlbmFyaW9zLmhhcyhzLmlkKSA/ICdkb25lJyA6ICcnXG4gICAgICAgICAgICAgIH1cIiBkYXRhLWNhc2U9XCIke2l9XCI+XG4gICAgICAgICAgICAgICAgQ2FzZSAke2kgKyAxfSR7dGhpcy5zb2x2ZWRTY2VuYXJpb3MuaGFzKHMuaWQpID8gJyBcdTI3MTMnIDogJyd9XG4gICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgYFxuICAgICAgICAgICAgKS5qb2luKCcnKX1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aDMgY2xhc3M9XCJjYXJkLXRpdGxlXCI+JHtzY2VuYXJpby50aXRsZX08L2gzPlxuICAgICAgICAgIDxwIGNsYXNzPVwiY2FyZC1kZXNjXCI+JHtzY2VuYXJpby5zdHJlc3NEZXNjcmlwdGlvbn08L3A+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtYXRlcmlhbC1ncmlkXCI+XG4gICAgICAgICAgJHtCSU9NQVRFUklBTFMubWFwKFxuICAgICAgICAgICAgKG0pID0+IGBcbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJtYXQtY2FyZCAke3RoaXMuc2VsZWN0ZWRNYXRlcmlhbElkID09PSBtLmlkID8gJ3NlbGVjdGVkJyA6ICcnfVwiIGRhdGEtbWF0PVwiJHttLmlkfVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWF0LWhlYWRcIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1hdC1kb3RcIiBzdHlsZT1cImJhY2tncm91bmQ6JHttLmNvbG9yfVwiPjwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3Ryb25nPiR7bS5zaG9ydE5hbWV9PC9zdHJvbmc+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWF0LXN1bW1hcnlcIj4ke20uc3VtbWFyeX08L2Rpdj5cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIGBcbiAgICAgICAgICApLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwicHJpbWFyeS1idG5cIiBpZD1cImJ0bi1ydW4tc2NhblwiICR7dGhpcy5zY2FuQWN0aXZlID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICAke3RoaXMuc2NhbkFjdGl2ZSA/ICdTY2FubmluZyBUaXNzdWUgUmVzcG9uc2UuLi4nIDogJ1J1biBUaXNzdWUgSW1tZXJzaW9uIFNjYW4nfVxuICAgICAgICA8L2J1dHRvbj5cblxuICAgICAgICAke1xuICAgICAgICAgIHRoaXMuc2NhblJlc3VsdFxuICAgICAgICAgICAgPyBgPGRpdiBjbGFzcz1cImZlZWRiYWNrLWJhbm5lciAke3RoaXMuc2NhblJlc3VsdC5vayA/ICdvaycgOiAnd2Fybid9XCI+JHt0aGlzLnNjYW5SZXN1bHQubWVzc2FnZX08L2Rpdj5gXG4gICAgICAgICAgICA6ICcnXG4gICAgICAgIH1cbiAgICAgIGA7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN1YlRhYiA9PT0gJ3RoaWNrbmVzcycpIHtcbiAgICAgIGNvbnN0IG0gPSB0aGlzLmdldFRoaWNrbmVzc01ldHJpY3MoKTtcbiAgICAgIGJvZHlIdG1sID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtY2FyZFwiPlxuICAgICAgICAgIDxoMyBjbGFzcz1cImNhcmQtdGl0bGVcIj5UaXRhbml1bSBTaGluIFBsYXRlIFRoaWNrbmVzczwvaDM+XG4gICAgICAgICAgPHAgY2xhc3M9XCJjYXJkLWRlc2NcIj5CYWxhbmNlIHN0cmVuZ3RoIGFnYWluc3QgY3ljbGljIHdhbGtpbmcgbG9hZHMgd2l0aG91dCBzdGVhbGluZyB0b28gbXVjaCB3ZWlnaHQgZnJvbSB0aGUgbGl2aW5nIHRpYmlhLjwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWJsb2NrXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWxhYmVsXCI+XG4gICAgICAgICAgICAgIDxzcGFuPlBsYXRlIFRoaWNrbmVzczwvc3Bhbj5cbiAgICAgICAgICAgICAgPHN0cm9uZyBjbGFzcz1cIm1vbm9cIj4ke3RoaXMucGxhdGVUaGlja25lc3NNbS50b0ZpeGVkKDEpfSBtbTwvc3Ryb25nPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8aW5wdXQgaWQ9XCJzbGlkZXItdGhpY2tuZXNzXCIgdHlwZT1cInJhbmdlXCIgbWluPVwiMS41XCIgbWF4PVwiOC4wXCIgc3RlcD1cIjAuMVwiIHZhbHVlPVwiJHt0aGlzLnBsYXRlVGhpY2tuZXNzTW0udG9GaXhlZCgxKX1cIiAvPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJhbmdlLWhpbnRzXCI+XG4gICAgICAgICAgICAgIDxzcGFuPjEuNSBtbSAoVGhpbik8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuPlN3ZWV0IFNwb3Q8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuPjguMCBtbSAoVGhpY2spPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItcm93XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWluaS1tZXRlclwiPlxuICAgICAgICAgICAgICA8c3Bhbj5GYXRpZ3VlIENyYWNrIFJpc2s8L3NwYW4+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItdHJhY2tcIj48ZGl2IGNsYXNzPVwiYmFyLWZpbGwgJHttLmZhdGlndWVSaXNrID4gNDUgPyAnY29yYWwnIDogJ2VtZXJhbGQnfVwiIHN0eWxlPVwid2lkdGg6JHttLmZhdGlndWVSaXNrfSVcIj48L2Rpdj48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1pbmktbWV0ZXJcIj5cbiAgICAgICAgICAgICAgPHNwYW4+U3RyZXNzIFNoaWVsZGluZyBSaXNrPC9zcGFuPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLXRyYWNrXCI+PGRpdiBjbGFzcz1cImJhci1maWxsICR7bS5zaGllbGRpbmdSaXNrID4gNDUgPyAnYW1iZXInIDogJ2VtZXJhbGQnfVwiIHN0eWxlPVwid2lkdGg6JHttLnNoaWVsZGluZ1Jpc2t9JVwiPjwvZGl2PjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJwcmltYXJ5LWJ0blwiIGlkPVwiYnRuLXdhbGstdGVzdFwiPlJ1biAxLU1pbGxpb24tU3RlcCBXYWxrIFRlc3Q8L2J1dHRvbj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLWJhbm5lciAke1xuICAgICAgICAgIHRoaXMudGhpY2tuZXNzQ2VydGlmaWVkICYmIG0uc3RhdHVzID09PSAnc2FmZSdcbiAgICAgICAgICAgID8gJ29rJ1xuICAgICAgICAgICAgOiBtLnN0YXR1cyA9PT0gJ3NhZmUnXG4gICAgICAgICAgICAgID8gJ2luZm8nXG4gICAgICAgICAgICAgIDogJ3dhcm4nXG4gICAgICAgIH1cIj4ke3RoaXMudGhpY2tuZXNzRmVlZGJhY2t9PC9kaXY+XG4gICAgICBgO1xuICAgIH0gZWxzZSB7XG4gICAgICBib2R5SHRtbCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWNhcmRcIj5cbiAgICAgICAgICA8aDMgY2xhc3M9XCJjYXJkLXRpdGxlXCI+MS4gQ2VsbCBBZGhlc2lvbiBTdXJmYWNlIENvYXRpbmcgJHt0aGlzLmFkaGVzaW9uUGFzc2VkID8gJ1x1MjcxMycgOiAnJ308L2gzPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2Utcm93XCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY2hvaWNlLWJ0biAke3RoaXMuY29hdGluZ1R5cGUgPT09ICdzbW9vdGgnID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLWNvYXQ9XCJzbW9vdGhcIj5TbW9vdGg8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjaG9pY2UtYnRuICR7dGhpcy5jb2F0aW5nVHlwZSA9PT0gJ3NhbmRibGFzdGVkJyA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS1jb2F0PVwic2FuZGJsYXN0ZWRcIj5TYW5kYmxhc3RlZDwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNob2ljZS1idG4gJHt0aGlzLmNvYXRpbmdUeXBlID09PSAncG9yb3VzJyA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS1jb2F0PVwicG9yb3VzXCI+TWljcm8tUG9yb3VzPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInNlY29uZGFyeS1idG5cIiBpZD1cImJ0bi1zZWVkLWNlbGxzXCI+U2VlZCBCb25lIENlbGxzIChCaW5kaW5nOiAke3RoaXMuYmluZGluZ1N0cmVuZ3RofSUpPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1jYXJkXCI+XG4gICAgICAgICAgPGgzIGNsYXNzPVwiY2FyZC10aXRsZVwiPjIuIFNob2NrIEFic29ycHRpb24gQ3VzaGlvbiAke3RoaXMuc2hvY2tQYXNzZWQgPyAnXHUyNzEzJyA6ICcnfTwvaDM+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNob2ljZS1yb3dcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjaG9pY2UtYnRuICR7dGhpcy5jdXNoaW9uVHlwZSA9PT0gJ25vbmUnID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLWN1c2g9XCJub25lXCI+Tm9uZTwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNob2ljZS1idG4gJHt0aGlzLmN1c2hpb25UeXBlID09PSAndGhpbicgPyAnYWN0aXZlJyA6ICcnfVwiIGRhdGEtY3VzaD1cInRoaW5cIj5UaGluIExheWVyPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY2hvaWNlLWJ0biAke3RoaXMuY3VzaGlvblR5cGUgPT09ICd0cmFiZWN1bGFyJyA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS1jdXNoPVwidHJhYmVjdWxhclwiPlBvcm91cyBDdXNoaW9uPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByaW1hcnktYnRuXCIgaWQ9XCJidG4tc2hvY2stdGVzdFwiPlJ1biBIZWVsLVN0cmlrZSBJbXBhY3QgVGVzdDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stYmFubmVyICR7XG4gICAgICAgICAgdGhpcy5hZGhlc2lvblBhc3NlZCAmJiB0aGlzLnNob2NrUGFzc2VkID8gJ29rJyA6ICdpbmZvJ1xuICAgICAgICB9XCI+JHt0aGlzLmFzc2F5RmVlZGJhY2t9PC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIGNvbnRhaW5lci5pbm5lckhUTUwgPSBzdWJUYWJzSHRtbCArIGJvZHlIdG1sO1xuXG4gICAgLy8gV2lyZSBldmVudHNcbiAgICBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXN1YnRhYl0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zZXRTdWJUYWIoYnRuLmRhdGFzZXQuc3VidGFiIGFzIEJpb21hdGVyaWFsc1N1YlRhYik7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtY2FzZV0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zY2VuYXJpb0lkeCA9IE51bWJlcihidG4uZGF0YXNldC5jYXNlKTtcbiAgICAgICAgdGhpcy5zY2FuUmVzdWx0ID0gbnVsbDtcbiAgICAgICAgbGFiQXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuY2Iub25Db250cm9sc0NoYW5nZWQoKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1tYXRdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRNYXRlcmlhbElkID0gYnRuLmRhdGFzZXQubWF0IGFzIEJpb21hdGVyaWFsT3B0aW9uWydpZCddO1xuICAgICAgICB0aGlzLnNjYW5SZXN1bHQgPSBudWxsO1xuICAgICAgICBsYWJBdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5jYi5vbkNvbnRyb2xzQ2hhbmdlZCgpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2J0bi1ydW4tc2NhbicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMucnVuVGlzc3VlU2NhbigpO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgc2xpZGVyID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3I8SFRNTElucHV0RWxlbWVudD4oJyNzbGlkZXItdGhpY2tuZXNzJyk7XG4gICAgc2xpZGVyPy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMucGxhdGVUaGlja25lc3NNbSA9IE51bWJlcihzbGlkZXIudmFsdWUpO1xuICAgICAgdGhpcy5jYi5vbkNvbnRyb2xzQ2hhbmdlZCgpO1xuICAgIH0pO1xuXG4gICAgY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNidG4td2Fsay10ZXN0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5ydW5XYWxrTG9hZFRlc3QoKTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtY29hdF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jb2F0aW5nVHlwZSA9IGJ0bi5kYXRhc2V0LmNvYXQgYXMgJ3Ntb290aCcgfCAnc2FuZGJsYXN0ZWQnIHwgJ3Bvcm91cyc7XG4gICAgICAgIGxhYkF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmNiLm9uQ29udHJvbHNDaGFuZ2VkKCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjYnRuLXNlZWQtY2VsbHMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnJ1bkNlbGxTZWVkaW5nKCk7XG4gICAgfSk7XG5cbiAgICBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLWN1c2hdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY3VzaGlvblR5cGUgPSBidG4uZGF0YXNldC5jdXNoIGFzICdub25lJyB8ICd0aGluJyB8ICd0cmFiZWN1bGFyJztcbiAgICAgICAgbGFiQXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuY2Iub25Db250cm9sc0NoYW5nZWQoKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tc2hvY2stdGVzdCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMucnVuU2hvY2tEcm9wVGVzdCgpO1xuICAgIH0pO1xuICB9XG5cbiAgZ2V0U3RhdHVzU3VtbWFyeSgpOiB7IGxhYmVsOiBzdHJpbmc7IHJlYWR5OiBib29sZWFuIH0ge1xuICAgIGNvbnN0IGRvbmUgPVxuICAgICAgKHRoaXMuc29sdmVkU2NlbmFyaW9zLnNpemUgPT09IFNUUkVTU19TQ0VOQVJJT1MubGVuZ3RoID8gMSA6IDApICtcbiAgICAgICh0aGlzLnRoaWNrbmVzc0NlcnRpZmllZCA/IDEgOiAwKSArXG4gICAgICAodGhpcy5hZGhlc2lvblBhc3NlZCAmJiB0aGlzLnNob2NrUGFzc2VkID8gMSA6IDApO1xuICAgIHJldHVybiB7XG4gICAgICBsYWJlbDogYFN0YXRpb24gMTogJHtkb25lfS8zIExhYiBUZXN0cyBDZXJ0aWZpZWRgLFxuICAgICAgcmVhZHk6IGRvbmUgPT09IDMsXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxhYkF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgU2ltQ2FudmFzQ29udGV4dCwgU3RhdGlvbkNvbnRyb2xsZXIgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgUHJvc3RoZXRpY0NhbGxiYWNrcyB7XG4gIG9uVW5sb2NrVGVybTogKHRlcm1JZDogc3RyaW5nKSA9PiB2b2lkO1xuICBvbkNvbXBsZXRlTWlsZXN0b25lOiAoa2V5OiAncHJvc3RoZXRpY0VnZ0dyaXAnLCBwb2ludHM6IG51bWJlcikgPT4gdm9pZDtcbiAgb25Db250cm9sc0NoYW5nZWQ6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBQcm9zdGhldGljU3RhdGlvbiBpbXBsZW1lbnRzIFN0YXRpb25Db250cm9sbGVyIHtcbiAgcmVhZG9ubHkgaWQgPSAncHJvc3RoZXRpYycgYXMgY29uc3Q7XG4gIHByaXZhdGUgY2I6IFByb3N0aGV0aWNDYWxsYmFja3M7XG5cbiAgLy8gVHVuYWJsZSBteW9lbGVjdHJpYyBwYXJhbWV0ZXJzXG4gIHNlbnNvckdhaW4gPSAyLjQ7IC8vIDAuNSAuLiAzLjAgKHN0YXJ0cyB0b28gaG90IHNvIHBsYXllciBzZWVzIGNyYWNrIHJpc2shKVxuICB0aHJlc2hvbGRQY3QgPSAyODsgLy8gMTAgLi4gNjAgKCUpXG4gIGRhbXBpbmdQY3QgPSAyNTsgLy8gMCAuLiAxMDAgKCUpXG5cbiAgLy8gTGl2ZSBzaW11bGF0aW9uIHN0YXRlXG4gIGVtZ0hpc3Rvcnk6IG51bWJlcltdID0gbmV3IEFycmF5KDExMCkuZmlsbCgwKTtcbiAgZmxleENvbW1hbmQgPSAwOyAvLyAwLi4xIHVzZXIgZmxleCBvciBhdXRvbWF0ZWQgdGVzdCBwdWxzZVxuICBhdXRvVGVzdFRpbWVyID0gMDtcbiAgbWFudWFsRmxleGluZyA9IGZhbHNlO1xuXG4gIGdyaXBGb3JjZU4gPSAwOyAvLyAwLi4xMiBOIChzYWZlIGVnZyB6b25lOiAzLjUgLi4gNi4yIE4pXG4gIGVnZ0xpZnRIZWlnaHQgPSAwOyAvLyAwLi4xXG4gIGhvbGRTYWZlU2Vjb25kcyA9IDA7XG4gIGVnZ1N0YXRlOiAncmVhZHknIHwgJ2xpZnRpbmcnIHwgJ2hlbGQnIHwgJ2NyYWNrZWQnIHwgJ3NsaXBwZWQnID0gJ3JlYWR5JztcbiAgY2VydGlmaWVkID0gZmFsc2U7XG4gIGZlZWRiYWNrID1cbiAgICAnVHVuZSBTZW5zb3IgR2FpbiwgVGhyZXNob2xkLCBhbmQgRm9yY2UgRmVlZGJhY2sgRGFtcGluZywgdGhlbiB0ZXN0IHRoZSBFZ2ctR3JpcCBDaGFsbGVuZ2UhJztcblxuICBjb25zdHJ1Y3RvcihjYjogUHJvc3RoZXRpY0NhbGxiYWNrcykge1xuICAgIHRoaXMuY2IgPSBjYjtcbiAgfVxuXG4gIGVudGVyKCk6IHZvaWQge1xuICAgIHRoaXMuY2Iub25VbmxvY2tUZXJtKCdteW9lbGVjdHJpYycpO1xuICAgIHRoaXMuY2Iub25VbmxvY2tUZXJtKCdmb3JjZV9mZWVkYmFjaycpO1xuICB9XG5cbiAgc3RhcnRFZ2dUZXN0KCk6IHZvaWQge1xuICAgIHRoaXMuZWdnU3RhdGUgPSAnbGlmdGluZyc7XG4gICAgdGhpcy5hdXRvVGVzdFRpbWVyID0gMy4xO1xuICAgIHRoaXMuaG9sZFNhZmVTZWNvbmRzID0gMDtcbiAgICB0aGlzLmVnZ0xpZnRIZWlnaHQgPSAwO1xuICAgIHRoaXMuZ3JpcEZvcmNlTiA9IDA7XG4gICAgbGFiQXVkaW8ucGxheUdyaXAoKTtcbiAgICB0aGlzLmZlZWRiYWNrID0gJ1JlYWRpbmcgZm9yZWFybSBFTUcgc2lnbmFsLi4uIGNsb3NpbmcgYmlvbmljIGZpbmdlcnMgb24gZWdnLi4uJztcbiAgICB0aGlzLmNiLm9uQ29udHJvbHNDaGFuZ2VkKCk7XG4gIH1cblxuICBzZXRNYW51YWxGbGV4KGFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmIChhY3RpdmUgJiYgdGhpcy5lZ2dTdGF0ZSAhPT0gJ2xpZnRpbmcnICYmIHRoaXMuZWdnU3RhdGUgIT09ICdoZWxkJykge1xuICAgICAgdGhpcy5lZ2dTdGF0ZSA9ICdsaWZ0aW5nJztcbiAgICAgIHRoaXMuaG9sZFNhZmVTZWNvbmRzID0gMDtcbiAgICAgIHRoaXMuZWdnTGlmdEhlaWdodCA9IDA7XG4gICAgICBsYWJBdWRpby5wbGF5R3JpcCgpO1xuICAgIH1cbiAgICB0aGlzLm1hbnVhbEZsZXhpbmcgPSBhY3RpdmU7XG4gIH1cblxuICByZXNldEVnZygpOiB2b2lkIHtcbiAgICB0aGlzLmVnZ1N0YXRlID0gJ3JlYWR5JztcbiAgICB0aGlzLmF1dG9UZXN0VGltZXIgPSAwO1xuICAgIHRoaXMubWFudWFsRmxleGluZyA9IGZhbHNlO1xuICAgIHRoaXMuaG9sZFNhZmVTZWNvbmRzID0gMDtcbiAgICB0aGlzLmVnZ0xpZnRIZWlnaHQgPSAwO1xuICAgIHRoaXMuZ3JpcEZvcmNlTiA9IDA7XG4gICAgbGFiQXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5jYi5vbkNvbnRyb2xzQ2hhbmdlZCgpO1xuICB9XG5cbiAgdXBkYXRlKGR0OiBudW1iZXIsIHRpbWU6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIDEuIENvbXB1dGUgbGl2ZSBmb3JlYXJtIG11c2NsZSBFTUcgc2lnbmFsICgwLi4xMDAlKVxuICAgIGNvbnN0IGJhc2VOb2lzZSA9XG4gICAgICAxMSArIE1hdGguc2luKHRpbWUgKiAyMykgKiA0LjUgKyBNYXRoLmNvcyh0aW1lICogMzcpICogMy41O1xuXG4gICAgaWYgKHRoaXMuYXV0b1Rlc3RUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuYXV0b1Rlc3RUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuYXV0b1Rlc3RUaW1lciAtIGR0KTtcbiAgICAgIC8vIFNtb290aCByYW1wIHVwIGFuZCBob2xkIGR1cmluZyBhdXRvIHRlc3RcbiAgICAgIHRoaXMuZmxleENvbW1hbmQgPSB0aGlzLmF1dG9UZXN0VGltZXIgPiAwLjI1ID8gMSA6IDA7XG4gICAgfSBlbHNlIGlmICh0aGlzLm1hbnVhbEZsZXhpbmcpIHtcbiAgICAgIHRoaXMuZmxleENvbW1hbmQgPSAxO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZsZXhDb21tYW5kID0gTWF0aC5tYXgoMCwgdGhpcy5mbGV4Q29tbWFuZCAtIGR0ICogNCk7XG4gICAgfVxuXG4gICAgY29uc3QgYWN0aXZlTXVzY2xlID1cbiAgICAgIHRoaXMuZmxleENvbW1hbmQgKiAoNDggKyBNYXRoLnNpbih0aW1lICogMTQpICogNS41ICsgTWF0aC5jb3ModGltZSAqIDI5KSAqIDMuMik7XG4gICAgY29uc3QgcmF3RW1nID0gTWF0aC5taW4oMTAwLCBNYXRoLm1heCgwLCBiYXNlTm9pc2UgKyBhY3RpdmVNdXNjbGUpKTtcblxuICAgIC8vIFNoaWZ0IG9zY2lsbG9zY29wZSBoaXN0b3J5XG4gICAgdGhpcy5lbWdIaXN0b3J5LnB1c2gocmF3RW1nKTtcbiAgICBpZiAodGhpcy5lbWdIaXN0b3J5Lmxlbmd0aCA+IDExMCkge1xuICAgICAgdGhpcy5lbWdIaXN0b3J5LnNoaWZ0KCk7XG4gICAgfVxuXG4gICAgLy8gMi4gQXBwbHkgdGhyZXNob2xkICsgZ2FpbiArIGZvcmNlLWZlZWRiYWNrIGRhbXBpbmdcbiAgICBjb25zdCBhYm92ZVRocmVzaG9sZCA9IE1hdGgubWF4KDAsIHJhd0VtZyAtIHRoaXMudGhyZXNob2xkUGN0KTtcbiAgICBjb25zdCBhbXBsaWZpZWQgPSAoYWJvdmVUaHJlc2hvbGQgLyA0NSkgKiB0aGlzLnNlbnNvckdhaW4gKiA0LjY7XG5cbiAgICAvLyBGb3JjZSBmZWVkYmFjayBsb29wIGdlbnRseSBjYXBzIG92ZXJzaG9vdCBuZWFyIDUuMCBOIHdoZW4gZGFtcGluZyBpcyBoaWdoXG4gICAgY29uc3QgZmVlZGJhY2tTdHJlbmd0aCA9IHRoaXMuZGFtcGluZ1BjdCAvIDEwMDtcbiAgICBsZXQgdGFyZ2V0Rm9yY2UgPSBhbXBsaWZpZWQ7XG4gICAgaWYgKHRhcmdldEZvcmNlID4gNC40ICYmIGZlZWRiYWNrU3RyZW5ndGggPiAwLjIpIHtcbiAgICAgIGNvbnN0IGV4Y2VzcyA9IHRhcmdldEZvcmNlIC0gNC40O1xuICAgICAgdGFyZ2V0Rm9yY2UgPSA0LjQgKyBleGNlc3MgKiAoMSAtIGZlZWRiYWNrU3RyZW5ndGggKiAwLjc4KTtcbiAgICB9XG4gICAgdGFyZ2V0Rm9yY2UgPSBNYXRoLm1pbigxMS41LCBNYXRoLm1heCgwLCB0YXJnZXRGb3JjZSkpO1xuXG4gICAgLy8gQ2xvc2luZyByYXRlIGRlcGVuZHMgb24gZGFtcGluZyAobG93IGRhbXBpbmcgPSBzbmFwcHkgb3ZlcnNob290ISlcbiAgICBjb25zdCByZXNwb25zZVJhdGUgPSAxMCAtIGZlZWRiYWNrU3RyZW5ndGggKiA2LjU7XG4gICAgdGhpcy5ncmlwRm9yY2VOICs9ICh0YXJnZXRGb3JjZSAtIHRoaXMuZ3JpcEZvcmNlTikgKiBNYXRoLm1pbigxLCBkdCAqIHJlc3BvbnNlUmF0ZSk7XG5cbiAgICAvLyAzLiBFdmFsdWF0ZSBlZ2cgcGh5c2ljcyBkdXJpbmcgYWN0aXZlIGdyaXAgdGVzdFxuICAgIGlmICh0aGlzLmVnZ1N0YXRlID09PSAnbGlmdGluZycpIHtcbiAgICAgIGlmICh0aGlzLmdyaXBGb3JjZU4gPiA2LjUpIHtcbiAgICAgICAgdGhpcy5lZ2dTdGF0ZSA9ICdjcmFja2VkJztcbiAgICAgICAgdGhpcy5hdXRvVGVzdFRpbWVyID0gMDtcbiAgICAgICAgdGhpcy5tYW51YWxGbGV4aW5nID0gZmFsc2U7XG4gICAgICAgIGxhYkF1ZGlvLnBsYXlDcmFjaygpO1xuICAgICAgICB0aGlzLmZlZWRiYWNrID1cbiAgICAgICAgICAnRWdnIENyYWNrZWQhIEZvcmNlIHNwaWtlZCB0byAnICtcbiAgICAgICAgICB0aGlzLmdyaXBGb3JjZU4udG9GaXhlZCgxKSArXG4gICAgICAgICAgJyBOICg+IDYuNSBOKS4gTG93ZXIgU2Vuc29yIEdhaW4gb3IgcmFpc2UgRm9yY2UgRmVlZGJhY2sgRGFtcGluZyEnO1xuICAgICAgICB0aGlzLmNiLm9uQ29udHJvbHNDaGFuZ2VkKCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuZ3JpcEZvcmNlTiA+PSAzLjUgJiYgdGhpcy5ncmlwRm9yY2VOIDw9IDYuMykge1xuICAgICAgICB0aGlzLmhvbGRTYWZlU2Vjb25kcyArPSBkdDtcbiAgICAgICAgdGhpcy5lZ2dMaWZ0SGVpZ2h0ID0gTWF0aC5taW4oMSwgdGhpcy5ob2xkU2FmZVNlY29uZHMgLyAxLjQpO1xuICAgICAgICBpZiAodGhpcy5ob2xkU2FmZVNlY29uZHMgPj0gMS44KSB7XG4gICAgICAgICAgdGhpcy5lZ2dTdGF0ZSA9ICdoZWxkJztcbiAgICAgICAgICB0aGlzLmNlcnRpZmllZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5hdXRvVGVzdFRpbWVyID0gMDtcbiAgICAgICAgICBsYWJBdWRpby5wbGF5U3VjY2VzcygpO1xuICAgICAgICAgIHRoaXMuZmVlZGJhY2sgPVxuICAgICAgICAgICAgJ0VnZyBMaWZ0ZWQgSW50YWN0ISBTbW9vdGggbXlvZWxlY3RyaWMgdHVuaW5nIGhlbGQgJyArXG4gICAgICAgICAgICB0aGlzLmdyaXBGb3JjZU4udG9GaXhlZCgxKSArXG4gICAgICAgICAgICAnIE4gaW5zaWRlIHRoZSBzYWZlIHpvbmUuJztcbiAgICAgICAgICB0aGlzLmNiLm9uQ29tcGxldGVNaWxlc3RvbmUoJ3Byb3N0aGV0aWNFZ2dHcmlwJywgMjAwKTtcbiAgICAgICAgICB0aGlzLmNiLm9uQ29udHJvbHNDaGFuZ2VkKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy5hdXRvVGVzdFRpbWVyID09PSAwICYmICF0aGlzLm1hbnVhbEZsZXhpbmcgJiYgdGhpcy5ob2xkU2FmZVNlY29uZHMgPCAxLjgpIHtcbiAgICAgICAgdGhpcy5lZ2dTdGF0ZSA9ICdzbGlwcGVkJztcbiAgICAgICAgbGFiQXVkaW8ucGxheVdhcm4oKTtcbiAgICAgICAgdGhpcy5mZWVkYmFjayA9XG4gICAgICAgICAgJ0VnZyBTbGlwcGVkISBHcmlwIGZvcmNlIHN0YXllZCBiZWxvdyAzLjUgTi4gVHJ5IHJhaXNpbmcgU2Vuc29yIEdhaW4gb3IgbG93ZXJpbmcgVGhyZXNob2xkLic7XG4gICAgICAgIHRoaXMuY2Iub25Db250cm9sc0NoYW5nZWQoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZW5kZXIoeyBjdHgsIHdpZHRoLCBoZWlnaHQsIHRpbWUgfTogU2ltQ2FudmFzQ29udGV4dCk6IHZvaWQge1xuICAgIC8vIDEuIFRvcCBPc2NpbGxvc2NvcGUgUGFuZWw6IExpdmUgRm9yZWFybSBFTUcgV2F2ZWZvcm1cbiAgICBjb25zdCBvc2NYID0gMTg7XG4gICAgY29uc3Qgb3NjWSA9IDE2O1xuICAgIGNvbnN0IG9zY1cgPSB3aWR0aCAtIDM2O1xuICAgIGNvbnN0IG9zY0ggPSBNYXRoLm1heCg3NiwgaGVpZ2h0ICogMC4yNCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTEsIDE5LCAzMiwgMC44NiknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC40NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3Qob3NjWCwgb3NjWSwgb3NjVywgb3NjSCwgMTApO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMjJkM2VlJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFRleHQoXG4gICAgICBgRk9SRUFSTSBFTUcgU0lHTkFMIChcdTAwQjVWKSAgXHUyMDIyICBUSFJFU0hPTEQ6ICR7dGhpcy50aHJlc2hvbGRQY3R9JWAsXG4gICAgICBvc2NYICsgMTIsXG4gICAgICBvc2NZICsgMThcbiAgICApO1xuXG4gICAgLy8gVGhyZXNob2xkIGhvcml6b250YWwgZGFzaGVkIGxpbmVcbiAgICBjb25zdCB0aHJlc2hZID0gb3NjWSArIG9zY0ggLSAxMiAtICh0aGlzLnRocmVzaG9sZFBjdCAvIDEwMCkgKiAob3NjSCAtIDM0KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTEsIDE5MSwgMzYsIDAuOCknO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNF0pO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ob3NjWCArIDEwLCB0aHJlc2hZKTtcbiAgICBjdHgubGluZVRvKG9zY1ggKyBvc2NXIC0gMTAsIHRocmVzaFkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gV2F2ZWZvcm0gdHJhY2VcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzIyZDNlZSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY29uc3QgbGVuID0gdGhpcy5lbWdIaXN0b3J5Lmxlbmd0aDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBjb25zdCBweCA9IG9zY1ggKyAxMCArIChpIC8gKGxlbiAtIDEpKSAqIChvc2NXIC0gMjApO1xuICAgICAgY29uc3QgcHkgPSBvc2NZICsgb3NjSCAtIDEyIC0gKHRoaXMuZW1nSGlzdG9yeVtpXSAvIDEwMCkgKiAob3NjSCAtIDM0KTtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gMi4gTWFpbiBJbnRlcmFjdGl2ZSBBcmVhOiBBcnRpY3VsYXRlZCBCaW9uaWMgSGFuZCArIEVnZ1xuICAgIGNvbnN0IHN0YWdlVG9wID0gb3NjWSArIG9zY0ggKyAxNDtcbiAgICBjb25zdCBzdGFnZUggPSBoZWlnaHQgLSBzdGFnZVRvcCAtIDE2O1xuICAgIGNvbnN0IGN4ID0gd2lkdGggKiAwLjQ0O1xuICAgIGNvbnN0IHRhYmxlWSA9IHN0YWdlVG9wICsgc3RhZ2VIICogMC44NDtcbiAgICBjb25zdCBsaWZ0UHggPSB0aGlzLmVnZ0xpZnRIZWlnaHQgKiBNYXRoLm1pbig2NCwgc3RhZ2VIICogMC4yNSk7XG5cbiAgICAvLyBMYWIgcGVkZXN0YWwgdGFibGVcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNDUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjeCAtIDExMCwgdGFibGVZKTtcbiAgICBjdHgubGluZVRvKGN4ICsgMTEwLCB0YWJsZVkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEVnZyBjb29yZGluYXRlc1xuICAgIGNvbnN0IGVnZ1kgPSB0YWJsZVkgLSAzNCAtIGxpZnRQeDtcbiAgICBjb25zdCBlZ2dSeCA9IDI2O1xuICAgIGNvbnN0IGVnZ1J5ID0gMzQ7XG5cbiAgICAvLyBQcm9zdGhldGljIGNsYXcvZmluZ2VycyBjbG9zaW5nIGJhc2VkIG9uIGdyaXBGb3JjZU5cbiAgICBjb25zdCBjbG9zZUZyYWMgPSBNYXRoLm1pbigxLCB0aGlzLmdyaXBGb3JjZU4gLyA2LjApO1xuICAgIGNvbnN0IHNwcmVhZCA9IDY2IC0gY2xvc2VGcmFjICogMzY7XG4gICAgY29uc3QgZmluZ2VyQ29sb3IgPVxuICAgICAgdGhpcy5lZ2dTdGF0ZSA9PT0gJ2NyYWNrZWQnXG4gICAgICAgID8gJyNmYjcxODUnXG4gICAgICAgIDogdGhpcy5ncmlwRm9yY2VOID49IDMuNSAmJiB0aGlzLmdyaXBGb3JjZU4gPD0gNi4zXG4gICAgICAgICAgPyAnIzM0ZDM5OSdcbiAgICAgICAgICA6ICcjMjJkM2VlJztcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gQmlvbmljIHdyaXN0IGJhc2VcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxZTI5M2InO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMzhiZGY4JztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdChjeCAtIDM0LCBlZ2dZIC0gMTAyLCA2OCwgMzQsIDgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gR2xvd2luZyBjeWFuIHNlbnNvciBzdHJpcCBvbiB3cmlzdFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzIyZDNlZSc7XG4gICAgY3R4LmZpbGxSZWN0KGN4IC0gMjQsIGVnZ1kgLSA4OCwgNDgsIDUpO1xuXG4gICAgLy8gTGVmdCAmIHJpZ2h0IGFydGljdWxhdGVkIGZpbmdlcnNcbiAgICBmb3IgKGNvbnN0IGRpciBvZiBbLTEsIDFdKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2NiZDVlMSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTA7XG4gICAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjeCArIGRpciAqIDI0LCBlZ2dZIC0gNzApO1xuICAgICAgY3R4LmxpbmVUbyhjeCArIGRpciAqIChzcHJlYWQgKyAxNCksIGVnZ1kgLSAzMCk7XG4gICAgICBjdHgubGluZVRvKGN4ICsgZGlyICogc3ByZWFkLCBlZ2dZICsgNCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIFRhY3RpbGUgZm9yY2Ugc2Vuc29yIHBhZCBvbiBmaW5nZXJ0aXBcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBmaW5nZXJDb2xvcjtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IGZpbmdlckNvbG9yO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY3ggKyBkaXIgKiAoc3ByZWFkIC0gMyksIGVnZ1kgKyAyLCA2LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgfVxuXG4gICAgLy8gRHJhdyB0aGUgRWdnXG4gICAgY3R4LmZpbGxTdHlsZSA9IHRoaXMuZWdnU3RhdGUgPT09ICdjcmFja2VkJyA/ICcjZmVjZGQzJyA6ICcjZjhmYWZjJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aGlzLmVnZ1N0YXRlID09PSAnY3JhY2tlZCcgPyAnI2ZiNzE4NScgOiAnI2NiZDVlMSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKGN4LCBlZ2dZLCBlZ2dSeCwgZWdnUnksIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFN1YnRsZSBzcGVjdWxhciBoaWdobGlnaHQgb24gZWdnXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwyNTUsMjU1LDAuNjUpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmVsbGlwc2UoY3ggLSA4LCBlZ2dZIC0gMTEsIDUsIDExLCAtMC4zLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIENyYWNrIGxpbmVzIGlmIGNyYWNrZWRcbiAgICBpZiAodGhpcy5lZ2dTdGF0ZSA9PT0gJ2NyYWNrZWQnKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2UxMWQ0OCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjeCAtIDE4LCBlZ2dZIC0gNik7XG4gICAgICBjdHgubGluZVRvKGN4IC0gNCwgZWdnWSArIDMpO1xuICAgICAgY3R4LmxpbmVUbyhjeCArIDYsIGVnZ1kgLSA4KTtcbiAgICAgIGN0eC5saW5lVG8oY3ggKyAxOSwgZWdnWSArIDUpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIEhvbGQgcHJvZ3Jlc3MgcmluZyB3aGVuIGxpZnRpbmcgc2FmZWx5XG4gICAgaWYgKHRoaXMuZWdnU3RhdGUgPT09ICdsaWZ0aW5nJyAmJiB0aGlzLmhvbGRTYWZlU2Vjb25kcyA+IDApIHtcbiAgICAgIGNvbnN0IHByb2cgPSBNYXRoLm1pbigxLCB0aGlzLmhvbGRTYWZlU2Vjb25kcyAvIDEuOCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzM0ZDM5OSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY3gsIGVnZ1ksIDQ0LCAtTWF0aC5QSSAvIDIsIC1NYXRoLlBJIC8gMiArIHByb2cgKiBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmVnZ1N0YXRlID09PSAnaGVsZCcpIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzM0ZDM5OSc7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTNweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC5maWxsVGV4dCgnXHUyNzEzIEVHRyBTQUZFICYgSU5UQUNUJywgY3gsIGVnZ1kgKyA1Mik7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gMy4gVmVydGljYWwgR3JpcC1Gb3JjZSBNZXRlciBvbiBSaWdodCBTaWRlIG9mIENhbnZhc1xuICAgIGNvbnN0IG1ldGVyVyA9IDM0O1xuICAgIGNvbnN0IG1ldGVySCA9IE1hdGgubWF4KDEyMCwgc3RhZ2VIICogMC43OCk7XG4gICAgY29uc3QgbWV0ZXJYID0gd2lkdGggLSA3ODtcbiAgICBjb25zdCBtZXRlclkgPSBzdGFnZVRvcCArIChzdGFnZUggLSBtZXRlckgpICogMC41O1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDExLCAxOSwgMzIsIDAuODgpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjQ1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdChtZXRlclgsIG1ldGVyWSwgbWV0ZXJXLCBtZXRlckgsIDgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU2FmZSBncmVlbiB6b25lIGJhbmQgKDMuNSBOIHRvIDYuMyBOIG91dCBvZiAxMCBOIHNjYWxlKVxuICAgIGNvbnN0IHNhZmVUb3BZID0gbWV0ZXJZICsgbWV0ZXJIICogKDEgLSA2LjMgLyAxMCk7XG4gICAgY29uc3Qgc2FmZUJvdFkgPSBtZXRlclkgKyBtZXRlckggKiAoMSAtIDMuNSAvIDEwKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjI4KSc7XG4gICAgY3R4LmZpbGxSZWN0KG1ldGVyWCArIDIsIHNhZmVUb3BZLCBtZXRlclcgLSA0LCBzYWZlQm90WSAtIHNhZmVUb3BZKTtcblxuICAgIC8vIENyYWNrIGRhbmdlciBiYW5kICg+IDYuNSBOKVxuICAgIGNvbnN0IGNyYWNrQm90WSA9IG1ldGVyWSArIG1ldGVySCAqICgxIC0gNi41IC8gMTApO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTEsIDExMywgMTMzLCAwLjI2KSc7XG4gICAgY3R4LmZpbGxSZWN0KG1ldGVyWCArIDIsIG1ldGVyWSArIDIsIG1ldGVyVyAtIDQsIGNyYWNrQm90WSAtIG1ldGVyWSAtIDIpO1xuXG4gICAgLy8gQ3VycmVudCBmb3JjZSBsZXZlbCBiYXJcbiAgICBjb25zdCBmaWxsRnJhYyA9IE1hdGgubWluKDEsIHRoaXMuZ3JpcEZvcmNlTiAvIDEwKTtcbiAgICBjb25zdCBmaWxsSCA9IGZpbGxGcmFjICogKG1ldGVySCAtIDQpO1xuICAgIGN0eC5maWxsU3R5bGUgPVxuICAgICAgdGhpcy5ncmlwRm9yY2VOID4gNi41XG4gICAgICAgID8gJyNmYjcxODUnXG4gICAgICAgIDogdGhpcy5ncmlwRm9yY2VOID49IDMuNVxuICAgICAgICAgID8gJyMzNGQzOTknXG4gICAgICAgICAgOiAnIzIyZDNlZSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QobWV0ZXJYICsgNSwgbWV0ZXJZICsgbWV0ZXJIIC0gMiAtIGZpbGxILCBtZXRlclcgLSAxMCwgZmlsbEgsIDQpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBNZXRlciBsYWJlbHNcbiAgICBjdHguZmlsbFN0eWxlID0gJyNlMmU4ZjAnO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoYCR7dGhpcy5ncmlwRm9yY2VOLnRvRml4ZWQoMSl9TmAsIG1ldGVyWCArIG1ldGVyVyAvIDIsIG1ldGVyWSAtIDgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzM0ZDM5OSc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxUZXh0KCdTQUZFJywgbWV0ZXJYIC0gMjIsIChzYWZlVG9wWSArIHNhZmVCb3RZKSAvIDIgKyA0KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmYjcxODUnO1xuICAgIGN0eC5maWxsVGV4dCgnQ1JBQ0snLCBtZXRlclggLSAyNCwgbWV0ZXJZICsgMTQpO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG5cbiAgICAvLyBTdWJ0bGUgaWRsZSBwdWxzZSBoaW50XG4gICAgaWYgKHRoaXMuZWdnU3RhdGUgPT09ICdyZWFkeScgJiYgTWF0aC5zaW4odGltZSAqIDMpID4gMCkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC44KSc7XG4gICAgICBjdHguZm9udCA9ICc2MDAgMTJweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC5maWxsVGV4dCgnVGFyZ2V0IEdyaXA6IDMuNSBcdTIwMTMgNi4yIE4nLCBjeCwgdGFibGVZICsgMjIpO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICB9XG4gIH1cblxuICByZW5kZXJDb250cm9scyhjb250YWluZXI6IEhUTUxFbGVtZW50KTogdm9pZCB7XG4gICAgY29udGFpbmVyLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1jYXJkXCI+XG4gICAgICAgIDxoMyBjbGFzcz1cImNhcmQtdGl0bGVcIj5NeW9lbGVjdHJpYyBGb3JlYXJtIFNlbnNvciBUdW5lcjwvaDM+XG4gICAgICAgIDxwIGNsYXNzPVwiY2FyZC1kZXNjXCI+QWRqdXN0IHNpZ25hbCBnYWluLCBub2lzZSBmaWx0ZXIsIGFuZCBmaW5nZXJ0aXAgZmVlZGJhY2sgc28gdGhlIGJpb25pYyBoYW5kIGxpZnRzIHRoZSBlZ2cgY2xlYW5seSAoMy41IFx1MjAxMyA2LjIgTikuPC9wPlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItYmxvY2tcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWxhYmVsXCI+XG4gICAgICAgICAgICA8c3Bhbj5TZW5zb3IgR2FpbiAoQW1wbGlmaWNhdGlvbik8L3NwYW4+XG4gICAgICAgICAgICA8c3Ryb25nIGNsYXNzPVwibW9ub1wiPiR7dGhpcy5zZW5zb3JHYWluLnRvRml4ZWQoMSl9XHUwMEQ3PC9zdHJvbmc+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGlucHV0IGlkPVwic2wtZ2FpblwiIHR5cGU9XCJyYW5nZVwiIG1pbj1cIjAuNVwiIG1heD1cIjMuMFwiIHN0ZXA9XCIwLjFcIiB2YWx1ZT1cIiR7dGhpcy5zZW5zb3JHYWluLnRvRml4ZWQoMSl9XCIgLz5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1ibG9ja1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItbGFiZWxcIj5cbiAgICAgICAgICAgIDxzcGFuPk5vaXNlIFRocmVzaG9sZDwvc3Bhbj5cbiAgICAgICAgICAgIDxzdHJvbmcgY2xhc3M9XCJtb25vXCI+JHt0aGlzLnRocmVzaG9sZFBjdH0lPC9zdHJvbmc+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGlucHV0IGlkPVwic2wtdGhyZXNoXCIgdHlwZT1cInJhbmdlXCIgbWluPVwiMTBcIiBtYXg9XCI2MFwiIHN0ZXA9XCIxXCIgdmFsdWU9XCIke3RoaXMudGhyZXNob2xkUGN0fVwiIC8+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItYmxvY2tcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWxhYmVsXCI+XG4gICAgICAgICAgICA8c3Bhbj5HcmlwLUZvcmNlIEZlZWRiYWNrIERhbXBpbmc8L3NwYW4+XG4gICAgICAgICAgICA8c3Ryb25nIGNsYXNzPVwibW9ub1wiPiR7dGhpcy5kYW1waW5nUGN0fSU8L3N0cm9uZz5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aW5wdXQgaWQ9XCJzbC1kYW1wXCIgdHlwZT1cInJhbmdlXCIgbWluPVwiMFwiIG1heD1cIjEwMFwiIHN0ZXA9XCI1XCIgdmFsdWU9XCIke3RoaXMuZGFtcGluZ1BjdH1cIiAvPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwiYnRuLXJvd1wiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwicHJpbWFyeS1idG5cIiBpZD1cImJ0bi1lZ2ctdGVzdFwiPlRlc3QgRWdnIEdyaXA8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInNlY29uZGFyeS1idG5cIiBpZD1cImJ0bi1lZ2ctZmxleFwiPkhvbGQgdG8gRmxleDwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgICAke1xuICAgICAgICB0aGlzLmVnZ1N0YXRlID09PSAnY3JhY2tlZCcgfHwgdGhpcy5lZ2dTdGF0ZSA9PT0gJ3NsaXBwZWQnXG4gICAgICAgICAgPyAnPGJ1dHRvbiBjbGFzcz1cImdob3N0LWJ0blwiIGlkPVwiYnRuLWVnZy1yZXNldFwiPkxvYWQgRnJlc2ggRWdnPC9idXR0b24+J1xuICAgICAgICAgIDogJydcbiAgICAgIH1cblxuICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLWJhbm5lciAke1xuICAgICAgICB0aGlzLmVnZ1N0YXRlID09PSAnaGVsZCdcbiAgICAgICAgICA/ICdvaydcbiAgICAgICAgICA6IHRoaXMuZWdnU3RhdGUgPT09ICdjcmFja2VkJyB8fCB0aGlzLmVnZ1N0YXRlID09PSAnc2xpcHBlZCdcbiAgICAgICAgICAgID8gJ3dhcm4nXG4gICAgICAgICAgICA6ICdpbmZvJ1xuICAgICAgfVwiPiR7dGhpcy5mZWVkYmFja308L2Rpdj5cbiAgICBgO1xuXG4gICAgY29uc3Qgc2xHYWluID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3I8SFRNTElucHV0RWxlbWVudD4oJyNzbC1nYWluJyk7XG4gICAgc2xHYWluPy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuc2Vuc29yR2FpbiA9IE51bWJlcihzbEdhaW4udmFsdWUpO1xuICAgICAgdGhpcy5jYi5vbkNvbnRyb2xzQ2hhbmdlZCgpO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgc2xUaHJlc2ggPSBjb250YWluZXIucXVlcnlTZWxlY3RvcjxIVE1MSW5wdXRFbGVtZW50PignI3NsLXRocmVzaCcpO1xuICAgIHNsVGhyZXNoPy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMudGhyZXNob2xkUGN0ID0gTnVtYmVyKHNsVGhyZXNoLnZhbHVlKTtcbiAgICAgIHRoaXMuY2Iub25Db250cm9sc0NoYW5nZWQoKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IHNsRGFtcCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yPEhUTUxJbnB1dEVsZW1lbnQ+KCcjc2wtZGFtcCcpO1xuICAgIHNsRGFtcD8uYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmRhbXBpbmdQY3QgPSBOdW1iZXIoc2xEYW1wLnZhbHVlKTtcbiAgICAgIHRoaXMuY2Iub25Db250cm9sc0NoYW5nZWQoKTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjYnRuLWVnZy10ZXN0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zdGFydEVnZ1Rlc3QoKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGZsZXhCdG4gPSBjb250YWluZXIucXVlcnlTZWxlY3RvcjxIVE1MQnV0dG9uRWxlbWVudD4oJyNidG4tZWdnLWZsZXgnKTtcbiAgICBpZiAoZmxleEJ0bikge1xuICAgICAgZmxleEJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsICgpID0+IHRoaXMuc2V0TWFudWFsRmxleCh0cnVlKSk7XG4gICAgICBmbGV4QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsICgpID0+IHRoaXMuc2V0TWFudWFsRmxleChmYWxzZSkpO1xuICAgICAgZmxleEJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCAoKSA9PiB0aGlzLnNldE1hbnVhbEZsZXgoZmFsc2UpKTtcbiAgICB9XG5cbiAgICBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2J0bi1lZ2ctcmVzZXQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnJlc2V0RWdnKCk7XG4gICAgfSk7XG4gIH1cblxuICBnZXRTdGF0dXNTdW1tYXJ5KCk6IHsgbGFiZWw6IHN0cmluZzsgcmVhZHk6IGJvb2xlYW4gfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIGxhYmVsOiB0aGlzLmNlcnRpZmllZFxuICAgICAgICA/ICdTdGF0aW9uIDI6IEVnZy1HcmlwIENlcnRpZmllZCBcdTI3MTMnXG4gICAgICAgIDogJ1N0YXRpb24gMjogVHVuZSBHcmlwIHRvIExpZnQgRWdnIFNhZmVseScsXG4gICAgICByZWFkeTogdGhpcy5jZXJ0aWZpZWQsXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxhYkF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgU2ltQ2FudmFzQ29udGV4dCwgU3RhdGlvbkNvbnRyb2xsZXIgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3RlbnRDYWxsYmFja3Mge1xuICBvblVubG9ja1Rlcm06ICh0ZXJtSWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25Db21wbGV0ZU1pbGVzdG9uZTogKGtleTogJ3Zhc2N1bGFyU3RlbnQnLCBwb2ludHM6IG51bWJlcikgPT4gdm9pZDtcbiAgb25Db250cm9sc0NoYW5nZWQ6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBCbG9vZENlbGwge1xuICB4OiBudW1iZXI7IC8vIDAuLjEgbm9ybWFsaXplZCBhbG9uZyBhcnRlcnlcbiAgbGFuZTogbnVtYmVyOyAvLyAtMS4uMSBub3JtYWxpemVkIGFjcm9zcyBsdW1lblxuICBzcGVlZDogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBTdGVudFN0YXRpb24gaW1wbGVtZW50cyBTdGF0aW9uQ29udHJvbGxlciB7XG4gIHJlYWRvbmx5IGlkID0gJ3N0ZW50JyBhcyBjb25zdDtcbiAgcHJpdmF0ZSBjYjogU3RlbnRDYWxsYmFja3M7XG5cbiAgLy8gQ2F0aGV0ZXIgJiBzdGVudCBzdGF0ZVxuICBjYXRoZXRlclBvcyA9IDAuMTY7IC8vIDAuMSAuLiAwLjg1ICh0YXJnZXQgcGxhcXVlIGNlbnRlciA9IDAuNTQpXG4gIHJlYWRvbmx5IHBsYXF1ZUNlbnRlciA9IDAuNTQ7XG4gIGJhbGxvb25QcmVzc3VyZUF0bSA9IDA7IC8vIDAgLi4gMTQgYXRtIChpZGVhbDogOC4wIC4uIDEwLjYgYXRtKVxuICBkZXBsb3llZCA9IGZhbHNlO1xuICB2ZXNzZWxEYW1hZ2VkID0gZmFsc2U7XG4gIGNlcnRpZmllZCA9IGZhbHNlO1xuICBmZWVkYmFjayA9XG4gICAgJ1N0ZXAgMTogR3VpZGUgdGhlIGNhdGhldGVyIGludG8gdGhlIG5hcnJvd2VkIGFtYmVyIHBsYXF1ZSB6b25lLiBTdGVwIDI6IEluZmxhdGUgdGhlIGJhbGxvb24gdG8gOC4wXHUyMDEzMTAuNSBhdG0gYW5kIGRlcGxveSEnO1xuXG4gIHByaXZhdGUgY2VsbHM6IEJsb29kQ2VsbFtdID0gW107XG4gIHByaXZhdGUgZHJhZ2dpbmdDYXRoZXRlciA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RXaG9vc2hBdG0gPSAwO1xuXG4gIGNvbnN0cnVjdG9yKGNiOiBTdGVudENhbGxiYWNrcykge1xuICAgIHRoaXMuY2IgPSBjYjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM0OyBpKyspIHtcbiAgICAgIHRoaXMuY2VsbHMucHVzaCh7XG4gICAgICAgIHg6IChpIC8gMzQpICsgKGkgJSAzKSAqIDAuMDEsXG4gICAgICAgIGxhbmU6ICgoaSAqIDM3KSAlIDEwMCkgLyA1MCAtIDEsXG4gICAgICAgIHNwZWVkOiAwLjE0ICsgKGkgJSA1KSAqIDAuMDE4LFxuICAgICAgICBzaXplOiA1ICsgKGkgJSAzKSAqIDEuNCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIGVudGVyKCk6IHZvaWQge1xuICAgIHRoaXMuY2Iub25VbmxvY2tUZXJtKCd2YXNjdWxhcl9zdGVudCcpO1xuICB9XG5cbiAgaXNBbGlnbmVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiBNYXRoLmFicyh0aGlzLmNhdGhldGVyUG9zIC0gdGhpcy5wbGFxdWVDZW50ZXIpIDw9IDAuMDY1O1xuICB9XG5cbiAgZ2V0Qmxvb2RGbG93UGN0KCk6IG51bWJlciB7XG4gICAgLy8gQXQgMCBhdG0sIHN0ZW5vc2lzIHJlc3RyaWN0cyBmbG93IHRvIH4zMiUuIEV4cGFuZHMgdXAgdG8gOTglIG5lYXIgOS41IGF0bSB3aGVuIGFsaWduZWQuXG4gICAgaWYgKCF0aGlzLmlzQWxpZ25lZCgpICYmICF0aGlzLmRlcGxveWVkKSB7XG4gICAgICByZXR1cm4gMzI7XG4gICAgfVxuICAgIGNvbnN0IGV4cCA9IE1hdGgubWluKDEsIHRoaXMuYmFsbG9vblByZXNzdXJlQXRtIC8gOS4yKTtcbiAgICByZXR1cm4gTWF0aC5yb3VuZCgzMiArIGV4cCAqIDY2KTtcbiAgfVxuXG4gIHNldFByZXNzdXJlKGF0bTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZGVwbG95ZWQpIHJldHVybjtcbiAgICBpZiAoIXRoaXMuaXNBbGlnbmVkKCkgJiYgYXRtID4gMSkge1xuICAgICAgdGhpcy5mZWVkYmFjayA9XG4gICAgICAgICdBbGlnbiB0aGUgY2F0aGV0ZXIgaW5zaWRlIHRoZSBwbGFxdWUgem9uZSBmaXJzdCBiZWZvcmUgaW5mbGF0aW5nIHRoZSBiYWxsb29uISc7XG4gICAgICBsYWJBdWRpby5wbGF5V2FybigpO1xuICAgICAgdGhpcy5jYi5vbkNvbnRyb2xzQ2hhbmdlZCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmJhbGxvb25QcmVzc3VyZUF0bSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDE0LCBhdG0pKTtcbiAgICBpZiAoTWF0aC5hYnModGhpcy5iYWxsb29uUHJlc3N1cmVBdG0gLSB0aGlzLmxhc3RXaG9vc2hBdG0pID49IDIuMikge1xuICAgICAgdGhpcy5sYXN0V2hvb3NoQXRtID0gdGhpcy5iYWxsb29uUHJlc3N1cmVBdG07XG4gICAgICBsYWJBdWRpby5wbGF5V2hvb3NoKCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmJhbGxvb25QcmVzc3VyZUF0bSA+IDExLjQpIHtcbiAgICAgIHRoaXMudmVzc2VsRGFtYWdlZCA9IHRydWU7XG4gICAgICBsYWJBdWRpby5wbGF5V2FybigpO1xuICAgICAgdGhpcy5mZWVkYmFjayA9XG4gICAgICAgICdPdmVyLUV4cGFuc2lvbiBXYXJuaW5nISBQcmVzc3VyZSBhYm92ZSAxMS40IGF0bSBzdHJldGNoZXMgdGhlIGFydGVyaWFsIHdhbGwgZGFuZ2Vyb3VzbHkuIEVhc2UgYmFjayB0byA4LjBcdTIwMTMxMC41IGF0bSEnO1xuICAgIH0gZWxzZSBpZiAodGhpcy5iYWxsb29uUHJlc3N1cmVBdG0gPj0gOC4wKSB7XG4gICAgICB0aGlzLnZlc3NlbERhbWFnZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuZmVlZGJhY2sgPVxuICAgICAgICAnSWRlYWwgRXhwYW5zaW9uIFpvbmUgKCcgK1xuICAgICAgICB0aGlzLmJhbGxvb25QcmVzc3VyZUF0bS50b0ZpeGVkKDEpICtcbiAgICAgICAgJyBhdG0pISBCbG9vZCBmbG93IHJlc3RvcmVkIHRvICcgK1xuICAgICAgICB0aGlzLmdldEJsb29kRmxvd1BjdCgpICtcbiAgICAgICAgJyUuIFByZXNzIFwiRGVwbG95ICYgTG9jayBTdGVudFwiISc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudmVzc2VsRGFtYWdlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5mZWVkYmFjayA9XG4gICAgICAgICdFeHBhbmRpbmcgc3RlbnQuLi4ga2VlcCBpbmZsYXRpbmcgZ2VudGx5IHVudGlsIGJsb29kIGZsb3cgcmVhY2hlcyA+ODUlICg4LjBcdTIwMTMxMC41IGF0bSkuJztcbiAgICB9XG4gICAgdGhpcy5jYi5vbkNvbnRyb2xzQ2hhbmdlZCgpO1xuICB9XG5cbiAgZGVwbG95U3RlbnQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmlzQWxpZ25lZCgpKSB7XG4gICAgICBsYWJBdWRpby5wbGF5V2FybigpO1xuICAgICAgdGhpcy5mZWVkYmFjayA9ICdDZW50ZXIgdGhlIHN0ZW50IG92ZXIgdGhlIHBsYXF1ZSB6b25lIGJlZm9yZSBkZXBsb3lpbmchJztcbiAgICAgIHRoaXMuY2Iub25Db250cm9sc0NoYW5nZWQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuYmFsbG9vblByZXNzdXJlQXRtIDwgOC4wKSB7XG4gICAgICBsYWJBdWRpby5wbGF5V2FybigpO1xuICAgICAgdGhpcy5mZWVkYmFjayA9XG4gICAgICAgICdTdGVudCBpcyB1bmRlci1leHBhbmRlZCEgSW5mbGF0ZSB0byBhdCBsZWFzdCA4LjAgYXRtIHRvIHJlc3RvcmUgaGVhbHRoeSBibG9vZCBmbG93Lic7XG4gICAgICB0aGlzLmNiLm9uQ29udHJvbHNDaGFuZ2VkKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLmJhbGxvb25QcmVzc3VyZUF0bSA+IDExLjQpIHtcbiAgICAgIGxhYkF1ZGlvLnBsYXlDcmFjaygpO1xuICAgICAgdGhpcy5mZWVkYmFjayA9XG4gICAgICAgICdUb28gbXVjaCBwcmVzc3VyZSEgRWFzZSBwcmVzc3VyZSBiZWxvdyAxMS4wIGF0bSBzbyB5b3UgZG8gbm90IGluanVyZSB0aGUgdmVzc2VsIHdhbGwuJztcbiAgICAgIHRoaXMuY2Iub25Db250cm9sc0NoYW5nZWQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmRlcGxveWVkID0gdHJ1ZTtcbiAgICB0aGlzLmNlcnRpZmllZCA9IHRydWU7XG4gICAgbGFiQXVkaW8ucGxheVN1Y2Nlc3MoKTtcbiAgICB0aGlzLmZlZWRiYWNrID1cbiAgICAgICdTdGVudCBEZXBsb3llZCBDbGVhbmx5ISBCYWxsb29uIGRlZmxhdGVkIGFuZCBjYXRoZXRlciB3aXRoZHJhd25cdTIwMTRoZWFsdGh5IGJsb29kIGZsb3cgaXMgcGVybWFuZW50bHkgcmVzdG9yZWQuJztcbiAgICB0aGlzLmNiLm9uQ29tcGxldGVNaWxlc3RvbmUoJ3Zhc2N1bGFyU3RlbnQnLCAyMDApO1xuICAgIHRoaXMuY2Iub25Db250cm9sc0NoYW5nZWQoKTtcbiAgfVxuXG4gIHJlc2V0UHJvY2VkdXJlKCk6IHZvaWQge1xuICAgIHRoaXMuZGVwbG95ZWQgPSBmYWxzZTtcbiAgICB0aGlzLnZlc3NlbERhbWFnZWQgPSBmYWxzZTtcbiAgICB0aGlzLmNhdGhldGVyUG9zID0gMC4xNjtcbiAgICB0aGlzLmJhbGxvb25QcmVzc3VyZUF0bSA9IDA7XG4gICAgdGhpcy5sYXN0V2hvb3NoQXRtID0gMDtcbiAgICBsYWJBdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLmZlZWRiYWNrID0gJ1JlYWR5IGZvciBhIGZyZXNoIGNhdGhldGVyIHJ1bi4gR3VpZGUgdG8gcGxhcXVlIGFuZCBpbmZsYXRlIHNhZmVseSEnO1xuICAgIHRoaXMuY2Iub25Db250cm9sc0NoYW5nZWQoKTtcbiAgfVxuXG4gIGhhbmRsZUNhbnZhc1BvaW50ZXJEb3duKHg6IG51bWJlciwgeTogbnVtYmVyLCB3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmRlcGxveWVkKSByZXR1cm47XG4gICAgaWYgKHkgPiBoZWlnaHQgKiAwLjI1ICYmIHkgPCBoZWlnaHQgKiAwLjc4KSB7XG4gICAgICB0aGlzLmRyYWdnaW5nQ2F0aGV0ZXIgPSB0cnVlO1xuICAgICAgdGhpcy51cGRhdGVDYXRoZXRlckZyb21YKHgsIHdpZHRoKTtcbiAgICB9XG4gIH1cblxuICBoYW5kbGVDYW52YXNQb2ludGVyTW92ZShcbiAgICB4OiBudW1iZXIsXG4gICAgX3k6IG51bWJlcixcbiAgICB3aWR0aDogbnVtYmVyLFxuICAgIF9oZWlnaHQ6IG51bWJlcixcbiAgICBpc0Rvd246IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZHJhZ2dpbmdDYXRoZXRlciAmJiBpc0Rvd24gJiYgIXRoaXMuZGVwbG95ZWQpIHtcbiAgICAgIHRoaXMudXBkYXRlQ2F0aGV0ZXJGcm9tWCh4LCB3aWR0aCk7XG4gICAgfVxuICB9XG5cbiAgaGFuZGxlQ2FudmFzUG9pbnRlclVwKCk6IHZvaWQge1xuICAgIHRoaXMuZHJhZ2dpbmdDYXRoZXRlciA9IGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDYXRoZXRlckZyb21YKHg6IG51bWJlciwgd2lkdGg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHBhZCA9IDI4O1xuICAgIGNvbnN0IG5vcm0gPSBNYXRoLm1heCgwLjEsIE1hdGgubWluKDAuODQsICh4IC0gcGFkKSAvICh3aWR0aCAtIHBhZCAqIDIpKSk7XG4gICAgdGhpcy5jYXRoZXRlclBvcyA9IG5vcm07XG4gICAgaWYgKHRoaXMuaXNBbGlnbmVkKCkpIHtcbiAgICAgIHRoaXMuZmVlZGJhY2sgPVxuICAgICAgICAnVGFyZ2V0IEFsaWduZWQhIE5vdyBpbmZsYXRlIHRoZSBiYWxsb29uIHRvIDguMFx1MjAxMzEwLjUgYXRtIHRvIGV4cGFuZCB0aGUgc3RlbnQuJztcbiAgICB9XG4gICAgdGhpcy5jYi5vbkNvbnRyb2xzQ2hhbmdlZCgpO1xuICB9XG5cbiAgdXBkYXRlKGR0OiBudW1iZXIsIF90aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBmbG93RmFjdG9yID0gdGhpcy5nZXRCbG9vZEZsb3dQY3QoKSAvIDEwMDtcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jZWxscykge1xuICAgICAgLy8gQ2VsbHMgc3F1ZWV6ZSBhbmQgc3BlZWQgdXAgc2xpZ2h0bHkgaW4gYm90dGxlbmVjayBvciBmbG93IGJyaXNrbHkgb25jZSBvcGVuZWRcbiAgICAgIGNvbnN0IG5lYXJQbGFxdWUgPSBNYXRoLmFicyhjLnggLSB0aGlzLnBsYXF1ZUNlbnRlcikgPCAwLjE1O1xuICAgICAgY29uc3Qgc3BkID0gYy5zcGVlZCAqICgwLjQ1ICsgZmxvd0ZhY3RvciAqIDEuMTUpICogKG5lYXJQbGFxdWUgPyAxLjI1IDogMS4wKTtcbiAgICAgIGMueCArPSBzcGQgKiBkdDtcbiAgICAgIGlmIChjLnggPiAxLjA0KSBjLnggPSAtMC4wNDtcbiAgICB9XG4gIH1cblxuICByZW5kZXIoeyBjdHgsIHdpZHRoLCBoZWlnaHQsIHRpbWUgfTogU2ltQ2FudmFzQ29udGV4dCk6IHZvaWQge1xuICAgIGNvbnN0IGN5ID0gaGVpZ2h0ICogMC41MjtcbiAgICBjb25zdCBiYXNlSGFsZkggPSBNYXRoLm1pbig4MiwgaGVpZ2h0ICogMC4yMyk7XG4gICAgY29uc3QgcHVsc2UgPSBNYXRoLnNpbih0aW1lICogNS4yKSAqIDIuNTtcbiAgICBjb25zdCBhbGlnbmVkID0gdGhpcy5pc0FsaWduZWQoKTtcbiAgICBjb25zdCBleHBhbnNpb24gPSBhbGlnbmVkIHx8IHRoaXMuZGVwbG95ZWQgPyBNYXRoLm1pbigxLjI4LCB0aGlzLmJhbGxvb25QcmVzc3VyZUF0bSAvIDkuNCkgOiAwO1xuICAgIGNvbnN0IG92ZXJFeHBhbmRlZCA9IHRoaXMuYmFsbG9vblByZXNzdXJlQXRtID4gMTEuNDtcblxuICAgIC8vIEhlYWRlciBiYWRnZVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgYmFkZ2UgPSBgQ09ST05BUlkgQVJURVJZIEZMVU9ST1NDT1BZICBcdTIwMjIgIEJMT09EIEZMT1c6ICR7dGhpcy5nZXRCbG9vZEZsb3dQY3QoKX0lYDtcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjb25zdCBidyA9IGN0eC5tZWFzdXJlVGV4dChiYWRnZSkud2lkdGggKyAyMDtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTEsIDE5LCAzMiwgMC44NiknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IG92ZXJFeHBhbmRlZCA/ICcjZmI3MTg1JyA6ICcjMjJkM2VlJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KDE4LCAxNiwgYncsIDI0LCA2KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gb3ZlckV4cGFuZGVkID8gJyNmYjcxODUnIDogJyMyMmQzZWUnO1xuICAgIGN0eC5maWxsVGV4dChiYWRnZSwgMjgsIDMyKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgY29uc3QgcGxhcXVlWCA9IHdpZHRoICogdGhpcy5wbGFxdWVDZW50ZXI7XG4gICAgY29uc3QgcGxhcXVlVyA9IHdpZHRoICogMC4yNDtcbiAgICAvLyBQbGFxdWUgYnVsZ2Ugc2hyaW5rcyBhcyBzdGVudCBjb21wcmVzc2VzIGl0XG4gICAgY29uc3QgcGxhcXVlQnVsZ2UgPSBNYXRoLm1heCg4LCBiYXNlSGFsZkggKiAwLjYyICogKDEgLSBNYXRoLm1pbigxLCBleHBhbnNpb24pICogMC44NCkpO1xuICAgIGNvbnN0IHdhbGxTdHJldGNoID0gb3ZlckV4cGFuZGVkID8gKHRoaXMuYmFsbG9vblByZXNzdXJlQXRtIC0gMTEuNCkgKiA1LjUgOiAwO1xuXG4gICAgLy8gSGVscGVyIGZvciB0b3AvYm90dG9tIGlubmVyIGx1bWVuIFkgYXQgbm9ybWFsaXplZCBYXG4gICAgY29uc3QgZ2V0SGFsZkx1bWVuID0gKG54OiBudW1iZXIpOiBudW1iZXIgPT4ge1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguYWJzKG54IC0gdGhpcy5wbGFxdWVDZW50ZXIpIC8gMC4xMztcbiAgICAgIGNvbnN0IGJ1bXAgPSBkaXN0IDwgMSA/IE1hdGguY29zKGRpc3QgKiBNYXRoLlBJICogMC41KSAqKiAyIDogMDtcbiAgICAgIHJldHVybiBiYXNlSGFsZkggKyBwdWxzZSArIGJ1bXAgKiB3YWxsU3RyZXRjaCAtIGJ1bXAgKiBwbGFxdWVCdWxnZTtcbiAgICB9O1xuXG4gICAgLy8gRHJhdyBvdXRlciBhcnRlcmlhbCB2ZXNzZWwgd2FsbHNcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTU5LCAxOCwgNTcsIDAuMjQpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCBjeSAtIGJhc2VIYWxmSCAtIDE0IC0gcHVsc2UpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IDQwOyBpKyspIHtcbiAgICAgIGNvbnN0IG54ID0gaSAvIDQwO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguYWJzKG54IC0gdGhpcy5wbGFxdWVDZW50ZXIpIC8gMC4xNDtcbiAgICAgIGNvbnN0IGJ1bXAgPSBkaXN0IDwgMSA/IE1hdGguY29zKGRpc3QgKiBNYXRoLlBJICogMC41KSAqKiAyIDogMDtcbiAgICAgIGN0eC5saW5lVG8obnggKiB3aWR0aCwgY3kgLSBiYXNlSGFsZkggLSAxNCAtIHB1bHNlIC0gYnVtcCAqIHdhbGxTdHJldGNoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IDQwOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgbnggPSBpIC8gNDA7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5hYnMobnggLSB0aGlzLnBsYXF1ZUNlbnRlcikgLyAwLjE0O1xuICAgICAgY29uc3QgYnVtcCA9IGRpc3QgPCAxID8gTWF0aC5jb3MoZGlzdCAqIE1hdGguUEkgKiAwLjUpICoqIDIgOiAwO1xuICAgICAgY3R4LmxpbmVUbyhueCAqIHdpZHRoLCBjeSArIGJhc2VIYWxmSCArIDE0ICsgcHVsc2UgKyBidW1wICogd2FsbFN0cmV0Y2gpO1xuICAgIH1cbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIEdsb3dpbmcgdmVzc2VsIHdhbGwgb3V0bGluZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9IG92ZXJFeHBhbmRlZCA/ICcjZmI3MTg1JyA6ICcjZjQzZjVlJztcbiAgICBjdHgubGluZVdpZHRoID0gb3ZlckV4cGFuZGVkID8gMy41IDogMi41O1xuICAgIGZvciAoY29uc3Qgc2lnbiBvZiBbLTEsIDFdKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSA0MDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IG54ID0gaSAvIDQwO1xuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5hYnMobnggLSB0aGlzLnBsYXF1ZUNlbnRlcikgLyAwLjE0O1xuICAgICAgICBjb25zdCBidW1wID0gZGlzdCA8IDEgPyBNYXRoLmNvcyhkaXN0ICogTWF0aC5QSSAqIDAuNSkgKiogMiA6IDA7XG4gICAgICAgIGNvbnN0IHd5ID0gY3kgKyBzaWduICogKGJhc2VIYWxmSCArIHB1bHNlICsgYnVtcCAqIHdhbGxTdHJldGNoKTtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8obnggKiB3aWR0aCwgd3kpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8obnggKiB3aWR0aCwgd3kpO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIEFtYmVyIGNob2xlc3Rlcm9sIHBsYXF1ZSBidWlsZHVwICh0b3AgJiBib3R0b20gb2Ygc3Rlbm9zaXMpXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC42NSknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmJiZjI0JztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGZvciAoY29uc3Qgc2lnbiBvZiBbLTEsIDFdKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjb25zdCBzdGFydFggPSBwbGFxdWVYIC0gcGxhcXVlVyAqIDAuNTU7XG4gICAgICBjb25zdCBlbmRYID0gcGxhcXVlWCArIHBsYXF1ZVcgKiAwLjU1O1xuICAgICAgY29uc3Qgb3V0ZXJZID0gY3kgKyBzaWduICogKGJhc2VIYWxmSCArIHB1bHNlKTtcbiAgICAgIGN0eC5tb3ZlVG8oc3RhcnRYLCBvdXRlclkpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8ocGxhcXVlWCwgb3V0ZXJZIC0gc2lnbiAqIHBsYXF1ZUJ1bGdlICogMS42NSwgZW5kWCwgb3V0ZXJZKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gRmxvd2luZyByZWQgYmxvb2QgY2VsbHNcbiAgICBmb3IgKGNvbnN0IGNlbGwgb2YgdGhpcy5jZWxscykge1xuICAgICAgY29uc3QgcHggPSBjZWxsLnggKiB3aWR0aDtcbiAgICAgIGNvbnN0IGhhbGZMID0gTWF0aC5tYXgoMTIsIGdldEhhbGZMdW1lbihjZWxsLngpIC0gOCk7XG4gICAgICBjb25zdCBweSA9IGN5ICsgY2VsbC5sYW5lICogaGFsZkwgKiAwLjc4O1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0NCwgNjMsIDk0LCAwLjg1KSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZShweCwgcHksIGNlbGwuc2l6ZSAqIDEuMjUsIGNlbGwuc2l6ZSAqIDAuNzgsIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gVGFyZ2V0IGFsaWdubWVudCByZXRpY2xlIG92ZXIgc3Rlbm9zaXNcbiAgICBpZiAoIXRoaXMuZGVwbG95ZWQpIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGFsaWduZWQgPyAnIzM0ZDM5OScgOiAncmdiYSgzNCwgMjExLCAyMzgsIDAuNTUpJztcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgNF0pO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgIGN0eC5zdHJva2VSZWN0KHBsYXF1ZVggLSBwbGFxdWVXICogMC4zNiwgY3kgLSBiYXNlSGFsZkggLSAyMiwgcGxhcXVlVyAqIDAuNzIsIChiYXNlSGFsZkggKyAyMikgKiAyKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYWxpZ25lZCA/ICcjMzRkMzk5JyA6ICcjOTRhM2I4JztcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LmZpbGxUZXh0KGFsaWduZWQgPyAnVEFSR0VUIEFMSUdORUQgXHUyNzEzJyA6ICdTVEVOT1NJUyBUQVJHRVQgWk9ORScsIHBsYXF1ZVgsIGN5IC0gYmFzZUhhbGZIIC0gMjgpO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICB9XG5cbiAgICAvLyBDYXRoZXRlciBndWlkZXdpcmUgKHdpdGhkcmF3biBhZnRlciBkZXBsb3ltZW50KVxuICAgIGNvbnN0IHN0ZW50Q2VudGVyWCA9IHRoaXMuZGVwbG95ZWQgPyBwbGFxdWVYIDogdGhpcy5jYXRoZXRlclBvcyAqIHdpZHRoO1xuICAgIGNvbnN0IHN0ZW50SGFsZlcgPSBwbGFxdWVXICogMC4zNDtcbiAgICBjb25zdCBzdGVudEhhbGZIID0gMTEgKyBleHBhbnNpb24gKiAoYmFzZUhhbGZIIC0gMTgpO1xuXG4gICAgaWYgKCF0aGlzLmRlcGxveWVkKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgY3kpO1xuICAgICAgY3R4LmxpbmVUbyhzdGVudENlbnRlclggKyBzdGVudEhhbGZXICsgMjQsIGN5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gVHJhbnNsdWNlbnQgZXhwYW5kaW5nIGJhbGxvb24gaW5zaWRlIHN0ZW50XG4gICAgICBpZiAodGhpcy5iYWxsb29uUHJlc3N1cmVBdG0gPiAwLjIpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IG92ZXJFeHBhbmRlZFxuICAgICAgICAgID8gJ3JnYmEoMjUxLCAxMTMsIDEzMywgMC4zOCknXG4gICAgICAgICAgOiAncmdiYSgzNCwgMjExLCAyMzgsIDAuMzApJztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gb3ZlckV4cGFuZGVkID8gJyNmYjcxODUnIDogJyMyMmQzZWUnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5yb3VuZFJlY3QoXG4gICAgICAgICAgc3RlbnRDZW50ZXJYIC0gc3RlbnRIYWxmVyAtIDYsXG4gICAgICAgICAgY3kgLSBzdGVudEhhbGZIICsgMyxcbiAgICAgICAgICAoc3RlbnRIYWxmVyArIDYpICogMixcbiAgICAgICAgICAoc3RlbnRIYWxmSCAtIDMpICogMixcbiAgICAgICAgICAxMlxuICAgICAgICApO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRGlhbW9uZC1sYXR0aWNlIG1ldGFsbGljIHN0ZW50IG1lc2hcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHRoaXMuZGVwbG95ZWRcbiAgICAgID8gJyMzNGQzOTknXG4gICAgICA6IG92ZXJFeHBhbmRlZFxuICAgICAgICA/ICcjZmI3MTg1J1xuICAgICAgICA6ICcjZTJlOGYwJztcbiAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgIGNvbnN0IGNvbHMgPSA2O1xuICAgIGNvbnN0IHgwID0gc3RlbnRDZW50ZXJYIC0gc3RlbnRIYWxmVztcbiAgICBjb25zdCBzdGVwWCA9IChzdGVudEhhbGZXICogMikgLyBjb2xzO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvbHM7IGkrKykge1xuICAgICAgY29uc3QgbHggPSB4MCArIGkgKiBzdGVwWDtcbiAgICAgIGNvbnN0IHJ4ID0gbHggKyBzdGVwWDtcbiAgICAgIGN0eC5tb3ZlVG8obHgsIGN5IC0gc3RlbnRIYWxmSCk7XG4gICAgICBjdHgubGluZVRvKHJ4LCBjeSArIHN0ZW50SGFsZkgpO1xuICAgICAgY3R4Lm1vdmVUbyhseCwgY3kgKyBzdGVudEhhbGZIKTtcbiAgICAgIGN0eC5saW5lVG8ocngsIGN5IC0gc3RlbnRIYWxmSCk7XG4gICAgfVxuICAgIGN0eC5tb3ZlVG8oeDAsIGN5IC0gc3RlbnRIYWxmSCk7XG4gICAgY3R4LmxpbmVUbyh4MCArIHN0ZW50SGFsZlcgKiAyLCBjeSAtIHN0ZW50SGFsZkgpO1xuICAgIGN0eC5tb3ZlVG8oeDAsIGN5ICsgc3RlbnRIYWxmSCk7XG4gICAgY3R4LmxpbmVUbyh4MCArIHN0ZW50SGFsZlcgKiAyLCBjeSArIHN0ZW50SGFsZkgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQm90dG9tIGhpbnRcbiAgICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICAgIGN0eC5mb250ID0gJzYwMCAxMnB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoXG4gICAgICB0aGlzLmRlcGxveWVkXG4gICAgICAgID8gJ1x1MjcxMyBNaW5pbWFsbHkgSW52YXNpdmUgU3RlbnQgRGVwbG95ZWQgXHUyMDE0IEhlYWx0aHkgQXJ0ZXJpYWwgRmxvdyBSZXN0b3JlZCdcbiAgICAgICAgOiAnVGlwOiBEcmFnIGRpcmVjdGx5IG9uIHRoZSBhcnRlcnkgb3IgdXNlIHRoZSBDYXRoZXRlciBTbGlkZXIgdG8gcG9zaXRpb24gdGhlIHN0ZW50JyxcbiAgICAgIHdpZHRoICogMC41LFxuICAgICAgaGVpZ2h0IC0gMTZcbiAgICApO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gIH1cblxuICByZW5kZXJDb250cm9scyhjb250YWluZXI6IEhUTUxFbGVtZW50KTogdm9pZCB7XG4gICAgY29uc3QgYWxpZ25lZCA9IHRoaXMuaXNBbGlnbmVkKCk7XG4gICAgY29uc3QgZmxvdyA9IHRoaXMuZ2V0Qmxvb2RGbG93UGN0KCk7XG4gICAgY29udGFpbmVyLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1jYXJkXCI+XG4gICAgICAgIDxoMyBjbGFzcz1cImNhcmQtdGl0bGVcIj5NaW5pbWFsbHkgSW52YXNpdmUgU3RlbnQgRGVwbG95bWVudDwvaDM+XG4gICAgICAgIDxwIGNsYXNzPVwiY2FyZC1kZXNjXCI+VGhyZWFkIHRoZSBjYXRoZXRlciB0byB0aGUgcGxhcXVlIGJvdHRsZW5lY2ssIGluZmxhdGUgdGhlIGJhbGxvb24gc2FmZWx5ICg4LjBcdTIwMTMxMC41IGF0bSksIGFuZCBsb2NrIHRoZSBtZXNoIHN0ZW50IG9wZW4uPC9wPlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItYmxvY2tcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWxhYmVsXCI+XG4gICAgICAgICAgICA8c3Bhbj4xLiBDYXRoZXRlciBQb3NpdGlvbjwvc3Bhbj5cbiAgICAgICAgICAgIDxzdHJvbmcgY2xhc3M9XCJtb25vXCI+JHthbGlnbmVkID8gJ0FMSUdORUQgXHUyNzEzJyA6IE1hdGgucm91bmQodGhpcy5jYXRoZXRlclBvcyAqIDEwMCkgKyAnJSd9PC9zdHJvbmc+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGlucHV0IGlkPVwic2wtY2F0aFwiIHR5cGU9XCJyYW5nZVwiIG1pbj1cIjAuMTJcIiBtYXg9XCIwLjgyXCIgc3RlcD1cIjAuMDFcIiB2YWx1ZT1cIiR7dGhpcy5jYXRoZXRlclBvcy50b0ZpeGVkKDIpfVwiICR7XG4gICAgICAgICAgICB0aGlzLmRlcGxveWVkID8gJ2Rpc2FibGVkJyA6ICcnXG4gICAgICAgICAgfSAvPlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWJsb2NrXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1sYWJlbFwiPlxuICAgICAgICAgICAgPHNwYW4+Mi4gQmFsbG9vbiBQcmVzc3VyZTwvc3Bhbj5cbiAgICAgICAgICAgIDxzdHJvbmcgY2xhc3M9XCJtb25vXCI+JHt0aGlzLmJhbGxvb25QcmVzc3VyZUF0bS50b0ZpeGVkKDEpfSBhdG08L3N0cm9uZz5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aW5wdXQgaWQ9XCJzbC1hdG1cIiB0eXBlPVwicmFuZ2VcIiBtaW49XCIwXCIgbWF4PVwiMTRcIiBzdGVwPVwiMC4yXCIgdmFsdWU9XCIke3RoaXMuYmFsbG9vblByZXNzdXJlQXRtLnRvRml4ZWQoMSl9XCIgJHtcbiAgICAgICAgICAgIHRoaXMuZGVwbG95ZWQgPyAnZGlzYWJsZWQnIDogJydcbiAgICAgICAgICB9IC8+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJhbmdlLWhpbnRzXCI+XG4gICAgICAgICAgICA8c3Bhbj4wIGF0bTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuPlNhZmU6IDguMFx1MjAxMzEwLjU8L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj4xNCBhdG0gKFRlYXIhKTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLXJvd1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtaW5pLW1ldGVyXCI+XG4gICAgICAgICAgICA8c3Bhbj5CbG9vZCBGbG93IFJlc3RvcmVkICgke2Zsb3d9JSk8L3NwYW4+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLXRyYWNrXCI+PGRpdiBjbGFzcz1cImJhci1maWxsICR7ZmxvdyA+PSA4NSA/ICdlbWVyYWxkJyA6ICdjeWFuJ31cIiBzdHlsZT1cIndpZHRoOiR7Zmxvd30lXCI+PC9kaXY+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1pbmktbWV0ZXJcIj5cbiAgICAgICAgICAgIDxzcGFuPlZlc3NlbCBXYWxsIFN0cmVzczwvc3Bhbj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItdHJhY2tcIj48ZGl2IGNsYXNzPVwiYmFyLWZpbGwgJHt0aGlzLmJhbGxvb25QcmVzc3VyZUF0bSA+IDExLjQgPyAnY29yYWwnIDogJ2VtZXJhbGQnfVwiIHN0eWxlPVwid2lkdGg6JHtNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoKHRoaXMuYmFsbG9vblByZXNzdXJlQXRtIC8gMTMpICogMTAwKSl9JVwiPjwvZGl2PjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwiYnRuLXJvd1wiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwicHJpbWFyeS1idG5cIiBpZD1cImJ0bi1kZXBsb3ktc3RlbnRcIiAke3RoaXMuZGVwbG95ZWQgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICR7dGhpcy5kZXBsb3llZCA/ICdTdGVudCBEZXBsb3llZCBcdTI3MTMnIDogJ0RlcGxveSAmIExvY2sgU3RlbnQnfVxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgJHt0aGlzLmRlcGxveWVkID8gJzxidXR0b24gY2xhc3M9XCJzZWNvbmRhcnktYnRuXCIgaWQ9XCJidG4tcmVzZXQtc3RlbnRcIj5SdW4gQWdhaW48L2J1dHRvbj4nIDogJyd9XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLWJhbm5lciAke1xuICAgICAgICB0aGlzLmRlcGxveWVkID8gJ29rJyA6IHRoaXMudmVzc2VsRGFtYWdlZCA/ICd3YXJuJyA6ICdpbmZvJ1xuICAgICAgfVwiPiR7dGhpcy5mZWVkYmFja308L2Rpdj5cbiAgICBgO1xuXG4gICAgY29uc3Qgc2xDYXRoID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3I8SFRNTElucHV0RWxlbWVudD4oJyNzbC1jYXRoJyk7XG4gICAgc2xDYXRoPy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuY2F0aGV0ZXJQb3MgPSBOdW1iZXIoc2xDYXRoLnZhbHVlKTtcbiAgICAgIGlmICh0aGlzLmlzQWxpZ25lZCgpKSB7XG4gICAgICAgIHRoaXMuZmVlZGJhY2sgPVxuICAgICAgICAgICdUYXJnZXQgQWxpZ25lZCEgTm93IGluZmxhdGUgdGhlIGJhbGxvb24gdG8gOC4wXHUyMDEzMTAuNSBhdG0gdG8gZXhwYW5kIHRoZSBzdGVudC4nO1xuICAgICAgfVxuICAgICAgdGhpcy5jYi5vbkNvbnRyb2xzQ2hhbmdlZCgpO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgc2xBdG0gPSBjb250YWluZXIucXVlcnlTZWxlY3RvcjxIVE1MSW5wdXRFbGVtZW50PignI3NsLWF0bScpO1xuICAgIHNsQXRtPy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuc2V0UHJlc3N1cmUoTnVtYmVyKHNsQXRtLnZhbHVlKSk7XG4gICAgfSk7XG5cbiAgICBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2J0bi1kZXBsb3ktc3RlbnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmRlcGxveVN0ZW50KCk7XG4gICAgfSk7XG5cbiAgICBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2J0bi1yZXNldC1zdGVudCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMucmVzZXRQcm9jZWR1cmUoKTtcbiAgICB9KTtcbiAgfVxuXG4gIGdldFN0YXR1c1N1bW1hcnkoKTogeyBsYWJlbDogc3RyaW5nOyByZWFkeTogYm9vbGVhbiB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgbGFiZWw6IHRoaXMuY2VydGlmaWVkXG4gICAgICAgID8gJ1N0YXRpb24gMzogVmFzY3VsYXIgU3RlbnQgRGVwbG95ZWQgXHUyNzEzJ1xuICAgICAgICA6ICdTdGF0aW9uIDM6IERlcGxveSBTdGVudCBTYWZlbHknLFxuICAgICAgcmVhZHk6IHRoaXMuY2VydGlmaWVkLFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBkZWxldGVTdGF0ZSxcbiAgbG9hZFN0YXRlLFxuICByZWdpc3RlckF1dG9TYXZlLFxuICBzYXZlU3RhdGUsXG59IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgbGFiQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7XG4gIFJFQUxfV09STERfQ09OTkVDVElPTlMsXG4gIFRVVE9SSUFMX1NURVBTLFxuICBWT0NBQl9CWV9JRCxcbiAgVk9DQUJfVEVSTVMsXG59IGZyb20gJy4vY29udGVudCc7XG5pbXBvcnQgeyBCaW9tYXRlcmlhbHNTdGF0aW9uIH0gZnJvbSAnLi9zdGF0aW9ucy9iaW9tYXRlcmlhbHNTdGF0aW9uJztcbmltcG9ydCB7IFByb3N0aGV0aWNTdGF0aW9uIH0gZnJvbSAnLi9zdGF0aW9ucy9wcm9zdGhldGljU3RhdGlvbic7XG5pbXBvcnQgeyBTdGVudFN0YXRpb24gfSBmcm9tICcuL3N0YXRpb25zL3N0ZW50U3RhdGlvbic7XG5pbXBvcnQge1xuICBNZW50b3JEaWFsb2dEYXRhLFxuICBNaWxlc3RvbmVQcm9ncmVzcyxcbiAgU2F2ZURhdGEsXG4gIFNjcmVlbk1vZGUsXG4gIFN0YXRpb25Db250cm9sbGVyLFxuICBTdGF0aW9uSWQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdsaWZlbGluZV9kZXZpY2VfbGFiX3YxJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgdHV0b3JpYWxEb25lOiBmYWxzZSxcbiAgc2NvcmU6IDAsXG4gIG1pbGVzdG9uZXM6IHtcbiAgICBiaW9tYXRlcmlhbHNNYXRjaDogZmFsc2UsXG4gICAgdGliaWFUaGlja25lc3M6IGZhbHNlLFxuICAgIGNlbGxBZGhlc2lvbkFuZFNob2NrOiBmYWxzZSxcbiAgICBwcm9zdGhldGljRWdnR3JpcDogZmFsc2UsXG4gICAgdmFzY3VsYXJTdGVudDogZmFsc2UsXG4gIH0sXG4gIHVubG9ja2VkVGVybXM6IFtdLFxuICBhY3RpdmVTdGF0aW9uOiAnYmlvbWF0ZXJpYWxzJyxcbn07XG5cbmZ1bmN0aW9uIGh5ZHJhdGVTYXZlKHJhdzogdW5rbm93bik6IFNhdmVEYXRhIHtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIH1cbiAgY29uc3QgciA9IHJhdyBhcyBQYXJ0aWFsPFNhdmVEYXRhPjtcbiAgY29uc3QgbSA9IHIubWlsZXN0b25lcyAmJiB0eXBlb2Ygci5taWxlc3RvbmVzID09PSAnb2JqZWN0JyA/IHIubWlsZXN0b25lcyA6IHt9O1xuICBjb25zdCB2YWxpZFN0YXRpb25zOiBTdGF0aW9uSWRbXSA9IFsnYmlvbWF0ZXJpYWxzJywgJ3Byb3N0aGV0aWMnLCAnc3RlbnQnXTtcbiAgY29uc3QgYWN0aXZlU3RhdGlvbiA9IHZhbGlkU3RhdGlvbnMuaW5jbHVkZXMoci5hY3RpdmVTdGF0aW9uIGFzIFN0YXRpb25JZClcbiAgICA/IChyLmFjdGl2ZVN0YXRpb24gYXMgU3RhdGlvbklkKVxuICAgIDogJ2Jpb21hdGVyaWFscyc7XG5cbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIHR1dG9yaWFsRG9uZTogQm9vbGVhbihyLnR1dG9yaWFsRG9uZSksXG4gICAgc2NvcmU6IE51bWJlci5pc0Zpbml0ZShyLnNjb3JlKSA/IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMDAsIE51bWJlcihyLnNjb3JlKSkpIDogMCxcbiAgICBtaWxlc3RvbmVzOiB7XG4gICAgICBiaW9tYXRlcmlhbHNNYXRjaDogQm9vbGVhbigobSBhcyBQYXJ0aWFsPE1pbGVzdG9uZVByb2dyZXNzPikuYmlvbWF0ZXJpYWxzTWF0Y2gpLFxuICAgICAgdGliaWFUaGlja25lc3M6IEJvb2xlYW4oKG0gYXMgUGFydGlhbDxNaWxlc3RvbmVQcm9ncmVzcz4pLnRpYmlhVGhpY2tuZXNzKSxcbiAgICAgIGNlbGxBZGhlc2lvbkFuZFNob2NrOiBCb29sZWFuKChtIGFzIFBhcnRpYWw8TWlsZXN0b25lUHJvZ3Jlc3M+KS5jZWxsQWRoZXNpb25BbmRTaG9jayksXG4gICAgICBwcm9zdGhldGljRWdnR3JpcDogQm9vbGVhbigobSBhcyBQYXJ0aWFsPE1pbGVzdG9uZVByb2dyZXNzPikucHJvc3RoZXRpY0VnZ0dyaXApLFxuICAgICAgdmFzY3VsYXJTdGVudDogQm9vbGVhbigobSBhcyBQYXJ0aWFsPE1pbGVzdG9uZVByb2dyZXNzPikudmFzY3VsYXJTdGVudCksXG4gICAgfSxcbiAgICB1bmxvY2tlZFRlcm1zOiBBcnJheS5pc0FycmF5KHIudW5sb2NrZWRUZXJtcylcbiAgICAgID8gci51bmxvY2tlZFRlcm1zLmZpbHRlcigoaWQpOiBpZCBpcyBzdHJpbmcgPT4gdHlwZW9mIGlkID09PSAnc3RyaW5nJyAmJiBpZCBpbiBWT0NBQl9CWV9JRClcbiAgICAgIDogW10sXG4gICAgYWN0aXZlU3RhdGlvbixcbiAgfTtcbn1cblxuZnVuY3Rpb24gbG9hZEltYWdlKHNyYzogc3RyaW5nKTogUHJvbWlzZTxIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbD4ge1xuICByZXR1cm4gbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHtcbiAgICBjb25zdCBpbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICBpbWcub25sb2FkID0gKCkgPT4gcmVzb2x2ZShpbWcpO1xuICAgIGltZy5vbmVycm9yID0gKCkgPT4gcmVzb2x2ZShudWxsKTtcbiAgICBpbWcuc3JjID0gc3JjO1xuICB9KTtcbn1cblxuY2xhc3MgTGlmZWxpbmVEZXZpY2VMYWJBcHAge1xuICBwcml2YXRlIHNhdmU6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBsYXN0UmFmID0gMDtcblxuICBwcml2YXRlIGJnQ2FudmFzITogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgYmdDdHghOiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgc2ltQ2FudmFzITogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgc2ltQ3R4ITogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuXG4gIHByaXZhdGUgc3ByaXRlcyA9IHtcbiAgICBiZzogbnVsbCBhcyBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbCxcbiAgICB0aWJpYTogbnVsbCBhcyBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbCxcbiAgICBwcm9zdGhldGljOiBudWxsIGFzIEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsLFxuICAgIHN0ZW50OiBudWxsIGFzIEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsLFxuICB9O1xuXG4gIHByaXZhdGUgc3RhdGlvbnMhOiBSZWNvcmQ8U3RhdGlvbklkLCBTdGF0aW9uQ29udHJvbGxlcj47XG4gIHByaXZhdGUgYmlvbWF0ZXJpYWxzU3RhdGlvbiE6IEJpb21hdGVyaWFsc1N0YXRpb247XG4gIHByaXZhdGUgcHJvc3RoZXRpY1N0YXRpb24hOiBQcm9zdGhldGljU3RhdGlvbjtcbiAgcHJpdmF0ZSBzdGVudFN0YXRpb24hOiBTdGVudFN0YXRpb247XG5cbiAgcHJpdmF0ZSBkaWFsb2dRdWV1ZTogTWVudG9yRGlhbG9nRGF0YVtdID0gW107XG4gIHByaXZhdGUgYWN0aXZlRGlhbG9nOiBNZW50b3JEaWFsb2dEYXRhIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcG9pbnRlckRvd25PbkNhbnZhcyA9IGZhbHNlO1xuICBwcml2YXRlIGNvbnRyb2xzRGlydHkgPSB0cnVlO1xuXG4gIGFzeW5jIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5iZ0NhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiZy1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLmJnQ3R4ID0gdGhpcy5iZ0NhbnZhcy5nZXRDb250ZXh0KCcyZCcpITtcbiAgICB0aGlzLnNpbUNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW0tY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5zaW1DdHggPSB0aGlzLnNpbUNhbnZhcy5nZXRDb250ZXh0KCcyZCcpITtcblxuICAgIHRoaXMuY3JlYXRlU3RhdGlvbnMoKTtcbiAgICB0aGlzLmJpbmRHbG9iYWxVaSgpO1xuICAgIHRoaXMuYmluZENhbnZhc0lucHV0KCk7XG4gICAgdGhpcy5leHBvc2VXaW5kb3dIYW5kbGUoKTtcblxuICAgIC8vIExvYWQgc2F2ZWQgcHJvZ3Jlc3MgJiBhc3NldHMgaW4gcGFyYWxsZWwgd2l0aG91dCBibG9ja2luZyBpbml0aWFsIHJlbmRlclxuICAgIGNvbnN0IFtzYXZlZFJhdywgYmcsIHRpYmlhLCBwcm9zdGhldGljLCBzdGVudF0gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICBsb2FkU3RhdGU8U2F2ZURhdGEgfCBudWxsPihTQVZFX0tFWSwgbnVsbCkuY2F0Y2goKCkgPT4gbnVsbCksXG4gICAgICBsb2FkSW1hZ2UoJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9sYWJfc3R1ZGlvX2JnLnBuZycpLFxuICAgICAgbG9hZEltYWdlKCdhc3NldHMvc3ByaXRlcy9kZXZpY2VfdGliaWFfaW1wbGFudC5wbmcnKSxcbiAgICAgIGxvYWRJbWFnZSgnYXNzZXRzL3Nwcml0ZXMvZGV2aWNlX3Byb3N0aGV0aWNfaGFuZC5wbmcnKSxcbiAgICAgIGxvYWRJbWFnZSgnYXNzZXRzL3Nwcml0ZXMvZGV2aWNlX3Zhc2N1bGFyX3N0ZW50LnBuZycpLFxuICAgIF0pO1xuXG4gICAgdGhpcy5zcHJpdGVzID0geyBiZywgdGliaWEsIHByb3N0aGV0aWMsIHN0ZW50IH07XG4gICAgdGhpcy5zYXZlID0gaHlkcmF0ZVNhdmUoc2F2ZWRSYXcpO1xuICAgIHRoaXMuc3luY01pbGVzdG9uZXNJbnRvU3RhdGlvbnMoKTtcbiAgICB0aGlzLnVwZGF0ZVRpdGxlUmVzdW1lTGFiZWwoKTtcbiAgICB0aGlzLnVwZGF0ZVRvcEh1ZCgpO1xuXG4gICAgdm9pZCBsYWJBdWRpby5pbml0KCk7XG5cbiAgICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHRoaXMuc2F2ZSB9KSwge1xuICAgICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAgICBrZXk6IFNBVkVfS0VZLFxuICAgIH0pO1xuXG4gICAgdGhpcy5yZXNpemVDYW52YXNlcygpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLnJlc2l6ZUNhbnZhc2VzKCkpO1xuICAgIGlmICh0eXBlb2YgUmVzaXplT2JzZXJ2ZXIgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICBjb25zdCBybyA9IG5ldyBSZXNpemVPYnNlcnZlcigoKSA9PiB0aGlzLnJlc2l6ZUNhbnZhc2VzKCkpO1xuICAgICAgY29uc3Qgd3JhcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW0tc3RhZ2Utd3JhcCcpO1xuICAgICAgaWYgKHdyYXApIHJvLm9ic2VydmUod3JhcCk7XG4gICAgfVxuXG4gICAgdGhpcy5sYXN0UmFmID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVTdGF0aW9ucygpOiB2b2lkIHtcbiAgICB0aGlzLmJpb21hdGVyaWFsc1N0YXRpb24gPSBuZXcgQmlvbWF0ZXJpYWxzU3RhdGlvbih7XG4gICAgICBvblVubG9ja1Rlcm06ICh0ZXJtSWQpID0+IHRoaXMudW5sb2NrVGVybSh0ZXJtSWQpLFxuICAgICAgb25Db21wbGV0ZU1pbGVzdG9uZTogKGtleSwgcHRzKSA9PiB0aGlzLmNvbXBsZXRlTWlsZXN0b25lKGtleSwgcHRzKSxcbiAgICAgIG9uQ29udHJvbHNDaGFuZ2VkOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuY29udHJvbHNEaXJ0eSA9IHRydWU7XG4gICAgICB9LFxuICAgIH0pO1xuICAgIHRoaXMucHJvc3RoZXRpY1N0YXRpb24gPSBuZXcgUHJvc3RoZXRpY1N0YXRpb24oe1xuICAgICAgb25VbmxvY2tUZXJtOiAodGVybUlkKSA9PiB0aGlzLnVubG9ja1Rlcm0odGVybUlkKSxcbiAgICAgIG9uQ29tcGxldGVNaWxlc3RvbmU6IChrZXksIHB0cykgPT4gdGhpcy5jb21wbGV0ZU1pbGVzdG9uZShrZXksIHB0cyksXG4gICAgICBvbkNvbnRyb2xzQ2hhbmdlZDogKCkgPT4ge1xuICAgICAgICB0aGlzLmNvbnRyb2xzRGlydHkgPSB0cnVlO1xuICAgICAgfSxcbiAgICB9KTtcbiAgICB0aGlzLnN0ZW50U3RhdGlvbiA9IG5ldyBTdGVudFN0YXRpb24oe1xuICAgICAgb25VbmxvY2tUZXJtOiAodGVybUlkKSA9PiB0aGlzLnVubG9ja1Rlcm0odGVybUlkKSxcbiAgICAgIG9uQ29tcGxldGVNaWxlc3RvbmU6IChrZXksIHB0cykgPT4gdGhpcy5jb21wbGV0ZU1pbGVzdG9uZShrZXksIHB0cyksXG4gICAgICBvbkNvbnRyb2xzQ2hhbmdlZDogKCkgPT4ge1xuICAgICAgICB0aGlzLmNvbnRyb2xzRGlydHkgPSB0cnVlO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMuc3RhdGlvbnMgPSB7XG4gICAgICBiaW9tYXRlcmlhbHM6IHRoaXMuYmlvbWF0ZXJpYWxzU3RhdGlvbixcbiAgICAgIHByb3N0aGV0aWM6IHRoaXMucHJvc3RoZXRpY1N0YXRpb24sXG4gICAgICBzdGVudDogdGhpcy5zdGVudFN0YXRpb24sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY01pbGVzdG9uZXNJbnRvU3RhdGlvbnMoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2F2ZS5taWxlc3RvbmVzLnRpYmlhVGhpY2tuZXNzKSB7XG4gICAgICB0aGlzLmJpb21hdGVyaWFsc1N0YXRpb24udGhpY2tuZXNzQ2VydGlmaWVkID0gdHJ1ZTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2F2ZS5taWxlc3RvbmVzLmNlbGxBZGhlc2lvbkFuZFNob2NrKSB7XG4gICAgICB0aGlzLmJpb21hdGVyaWFsc1N0YXRpb24uYWRoZXNpb25QYXNzZWQgPSB0cnVlO1xuICAgICAgdGhpcy5iaW9tYXRlcmlhbHNTdGF0aW9uLnNob2NrUGFzc2VkID0gdHJ1ZTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2F2ZS5taWxlc3RvbmVzLnByb3N0aGV0aWNFZ2dHcmlwKSB7XG4gICAgICB0aGlzLnByb3N0aGV0aWNTdGF0aW9uLmNlcnRpZmllZCA9IHRydWU7XG4gICAgfVxuICAgIGlmICh0aGlzLnNhdmUubWlsZXN0b25lcy52YXNjdWxhclN0ZW50KSB7XG4gICAgICB0aGlzLnN0ZW50U3RhdGlvbi5jZXJ0aWZpZWQgPSB0cnVlO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVGl0bGVSZXN1bWVMYWJlbCgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtbGFiJyk7XG4gICAgaWYgKCFzdGFydEJ0bikgcmV0dXJuO1xuICAgIGNvbnN0IGNvdW50ID0gdGhpcy5nZXRDb21wbGV0ZWRNaWxlc3RvbmVDb3VudCgpO1xuICAgIHN0YXJ0QnRuLnRleHRDb250ZW50ID1cbiAgICAgIGNvdW50ID4gMCA/IGBDb250aW51ZSBMYWIgKCR7Y291bnR9LzUgQ2VydGlmaWVkKWAgOiAnU3RhcnQgTGFiIFNlc3Npb24nO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kR2xvYmFsVWkoKTogdm9pZCB7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1sYWInKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBsYWJBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgbGFiQXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnN0YXJ0TGFiKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtc3RhdGlvbi10YWJdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGxhYkF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGxhYkF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICBjb25zdCB0YXJnZXQgPSBidG4uZGF0YXNldC5zdGF0aW9uVGFiIGFzIFN0YXRpb25JZCB8ICdyZXBvcnQnO1xuICAgICAgICBpZiAodGFyZ2V0ID09PSAncmVwb3J0Jykge1xuICAgICAgICAgIHRoaXMub3BlblJlcG9ydCgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc2VsZWN0U3RhdGlvbih0YXJnZXQpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbm90ZWJvb2snKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBsYWJBdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3Blbk5vdGVib29rKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLW5vdGVib29rJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgbGFiQXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlTm90ZWJvb2soKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gbGFiQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKG11dGVkKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZW50b3ItY29uZmlybScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGxhYkF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgY29uc3QgY3VycmVudCA9IHRoaXMuYWN0aXZlRGlhbG9nO1xuICAgICAgdGhpcy5hY3RpdmVEaWFsb2cgPSBudWxsO1xuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci1tb2RhbCcpPy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3luY01vZGFsQm9keVN0YXRlKCk7XG4gICAgICBjdXJyZW50Py5vbkNvbmZpcm0/LigpO1xuICAgICAgdGhpcy5zaG93TmV4dERpYWxvZygpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci1za2lwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgbGFiQXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmRpYWxvZ1F1ZXVlID0gW107XG4gICAgICB0aGlzLmFjdGl2ZURpYWxvZyA9IG51bGw7XG4gICAgICB0aGlzLnNhdmUudHV0b3JpYWxEb25lID0gdHJ1ZTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnNhdmUpO1xuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci1tb2RhbCcpPy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3luY01vZGFsQm9keVN0YXRlKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0LXByb2dyZXNzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgbGFiQXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB2b2lkIHRoaXMucmVzZXRBbGxQcm9ncmVzcygpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1iYWNrLXRvLWxhYicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGxhYkF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zZWxlY3RTdGF0aW9uKHRoaXMuc2F2ZS5hY3RpdmVTdGF0aW9uKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBpZiAoZS5rZXkgPT09ICcxJykgdGhpcy5zZWxlY3RTdGF0aW9uKCdiaW9tYXRlcmlhbHMnKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHRoaXMuc2VsZWN0U3RhdGlvbigncHJvc3RoZXRpYycpO1xuICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICczJykgdGhpcy5zZWxlY3RTdGF0aW9uKCdzdGVudCcpO1xuICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICcgJyAmJiB0aGlzLnNhdmUuYWN0aXZlU3RhdGlvbiA9PT0gJ3Byb3N0aGV0aWMnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5wcm9zdGhldGljU3RhdGlvbi5zZXRNYW51YWxGbGV4KHRydWUpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy5jbG9zZU5vdGVib29rKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5dXAnLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnICcgJiYgdGhpcy5zYXZlLmFjdGl2ZVN0YXRpb24gPT09ICdwcm9zdGhldGljJykge1xuICAgICAgICB0aGlzLnByb3N0aGV0aWNTdGF0aW9uLnNldE1hbnVhbEZsZXgoZmFsc2UpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQ2FudmFzSW5wdXQoKTogdm9pZCB7XG4gICAgY29uc3QgZ2V0UG9zID0gKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuc2ltQ2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgeDogZS5jbGllbnRYIC0gcmVjdC5sZWZ0LFxuICAgICAgICB5OiBlLmNsaWVudFkgLSByZWN0LnRvcCxcbiAgICAgICAgdzogcmVjdC53aWR0aCxcbiAgICAgICAgaDogcmVjdC5oZWlnaHQsXG4gICAgICB9O1xuICAgIH07XG5cbiAgICB0aGlzLnNpbUNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBsYWJBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5wb2ludGVyRG93bk9uQ2FudmFzID0gdHJ1ZTtcbiAgICAgIGNvbnN0IHAgPSBnZXRQb3MoZSk7XG4gICAgICBjb25zdCBzdCA9IHRoaXMuc3RhdGlvbnNbdGhpcy5zYXZlLmFjdGl2ZVN0YXRpb25dO1xuICAgICAgc3QuaGFuZGxlQ2FudmFzUG9pbnRlckRvd24/LihwLngsIHAueSwgcC53LCBwLmgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zaW1DYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnBvaW50ZXJEb3duT25DYW52YXMpIHJldHVybjtcbiAgICAgIGNvbnN0IHAgPSBnZXRQb3MoZSk7XG4gICAgICBjb25zdCBzdCA9IHRoaXMuc3RhdGlvbnNbdGhpcy5zYXZlLmFjdGl2ZVN0YXRpb25dO1xuICAgICAgc3QuaGFuZGxlQ2FudmFzUG9pbnRlck1vdmU/LihwLngsIHAueSwgcC53LCBwLmgsIHRoaXMucG9pbnRlckRvd25PbkNhbnZhcyk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnBvaW50ZXJEb3duT25DYW52YXMpIHJldHVybjtcbiAgICAgIHRoaXMucG9pbnRlckRvd25PbkNhbnZhcyA9IGZhbHNlO1xuICAgICAgY29uc3Qgc3QgPSB0aGlzLnN0YXRpb25zW3RoaXMuc2F2ZS5hY3RpdmVTdGF0aW9uXTtcbiAgICAgIHN0LmhhbmRsZUNhbnZhc1BvaW50ZXJVcD8uKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TGFiKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5Jyk/LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcHAtc2hlbGwnKT8uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcG9ydC12aWV3Jyk/LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3b3Jrc3BhY2UtZ3JpZCcpPy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMucmVzaXplQ2FudmFzZXMoKTtcbiAgICB0aGlzLnNlbGVjdFN0YXRpb24odGhpcy5zYXZlLmFjdGl2ZVN0YXRpb24sIGZhbHNlKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24obGFiQXVkaW8uaXNNdXRlZCgpKTtcblxuICAgIGlmICghdGhpcy5zYXZlLnR1dG9yaWFsRG9uZSkge1xuICAgICAgdGhpcy5lbnF1ZXVlVHV0b3JpYWwoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVucXVldWVUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICBUVVRPUklBTF9TVEVQUy5mb3JFYWNoKChzdGVwLCBpZHgpID0+IHtcbiAgICAgIHRoaXMuZW5xdWV1ZURpYWxvZyh7XG4gICAgICAgIGJhZGdlOiBzdGVwLmJhZGdlLFxuICAgICAgICB0aXRsZTogc3RlcC50aXRsZSxcbiAgICAgICAgYm9keTogc3RlcC5ib2R5LFxuICAgICAgICBjYWxsb3V0VGl0bGU6IHN0ZXAuY2FsbG91dFRpdGxlLFxuICAgICAgICBjYWxsb3V0Qm9keTogc3RlcC5jYWxsb3V0Qm9keSxcbiAgICAgICAgYnV0dG9uTGFiZWw6IHN0ZXAuYnV0dG9uTGFiZWwsXG4gICAgICAgIHN0ZXBJbmRpY2F0b3I6IGBTdGVwICR7aWR4ICsgMX0gb2YgJHtUVVRPUklBTF9TVEVQUy5sZW5ndGh9YCxcbiAgICAgICAgb25Db25maXJtOlxuICAgICAgICAgIGlkeCA9PT0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMVxuICAgICAgICAgICAgPyAoKSA9PiB7XG4gICAgICAgICAgICAgICAgdGhpcy5zYXZlLnR1dG9yaWFsRG9uZSA9IHRydWU7XG4gICAgICAgICAgICAgICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZSk7XG4gICAgICAgICAgICAgICAgdGhpcy51bmxvY2tUZXJtKCdiaW9jb21wYXRpYmlsaXR5Jyk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIDogdW5kZWZpbmVkLFxuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBzZWxlY3RTdGF0aW9uKHN0YXRpb246IFN0YXRpb25JZCwgdHJpZ2dlckVudGVyID0gdHJ1ZSk6IHZvaWQge1xuICAgIHRoaXMuc2F2ZS5hY3RpdmVTdGF0aW9uID0gc3RhdGlvbjtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwb3J0LXZpZXcnKT8uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dvcmtzcGFjZS1ncmlkJyk/LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgaWYgKHRyaWdnZXJFbnRlciB8fCB0aGlzLnNhdmUudHV0b3JpYWxEb25lKSB7XG4gICAgICB0aGlzLnN0YXRpb25zW3N0YXRpb25dLmVudGVyKCk7XG4gICAgfVxuICAgIHRoaXMuY29udHJvbHNEaXJ0eSA9IHRydWU7XG4gICAgdGhpcy51cGRhdGVUb3BIdWQoKTtcbiAgICB0aGlzLnJlc2l6ZUNhbnZhc2VzKCk7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZSk7XG4gIH1cblxuICBvcGVuUmVwb3J0KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3JlcG9ydCc7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dvcmtzcGFjZS1ncmlkJyk/LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGNvbnN0IHJlcG9ydEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcG9ydC12aWV3Jyk7XG4gICAgaWYgKHJlcG9ydEVsKSB7XG4gICAgICByZXBvcnRFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMucmVuZGVyUmVwb3J0Q29udGVudCgpO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZVRvcEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJSZXBvcnRDb250ZW50KCk6IHZvaWQge1xuICAgIGNvbnN0IGRvbmUgPSB0aGlzLmdldENvbXBsZXRlZE1pbGVzdG9uZUNvdW50KCk7XG4gICAgY29uc3QgcmFuayA9XG4gICAgICBkb25lID09PSA1XG4gICAgICAgID8gJ0NoaWVmIEJpb21lZGljYWwgRGV2aWNlIEVuZ2luZWVyJ1xuICAgICAgICA6IGRvbmUgPj0gM1xuICAgICAgICAgID8gJ0NsaW5pY2FsIFN5c3RlbXMgRGVzaWduZXInXG4gICAgICAgICAgOiAnSnVuaW9yIEJpb21lZGljYWwgRW5naW5lZXInO1xuXG4gICAgY29uc3QgcmFua0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcG9ydC1yYW5rJyk7XG4gICAgY29uc3Qgc2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXBvcnQtc2NvcmUnKTtcbiAgICBjb25zdCBsaXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwb3J0LW1pbGVzdG9uZXMnKTtcbiAgICBjb25zdCByd0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcG9ydC1yZWFsd29ybGQnKTtcblxuICAgIGlmIChyYW5rRWwpIHJhbmtFbC50ZXh0Q29udGVudCA9IHJhbms7XG4gICAgaWYgKHNjb3JlRWwpIHNjb3JlRWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNhdmUuc2NvcmV9IC8gMTAwMCBQVFMgIFx1MjAyMiAgJHtkb25lfS81IENFUlRJRklFRGA7XG5cbiAgICBjb25zdCBpdGVtczogQXJyYXk8eyBrZXk6IGtleW9mIE1pbGVzdG9uZVByb2dyZXNzOyB0aXRsZTogc3RyaW5nOyBzdGF0aW9uOiBzdHJpbmcgfT4gPSBbXG4gICAgICB7IGtleTogJ2Jpb21hdGVyaWFsc01hdGNoJywgdGl0bGU6ICdCaW9tYXRlcmlhbHMgQ29tcGF0aWJpbGl0eSBNYXRjaCAoMyBCb2R5IFNpdGVzKScsIHN0YXRpb246ICdTdGF0aW9uIDFBJyB9LFxuICAgICAgeyBrZXk6ICd0aWJpYVRoaWNrbmVzcycsIHRpdGxlOiAnVGl0YW5pdW0gVGliaWEgUGxhdGUgTG9hZCAmIEZhdGlndWUgQmFsYW5jZScsIHN0YXRpb246ICdTdGF0aW9uIDFCJyB9LFxuICAgICAgeyBrZXk6ICdjZWxsQWRoZXNpb25BbmRTaG9jaycsIHRpdGxlOiAnUG9yb3VzIENlbGwgQWRoZXNpb24gJiBTaG9jayBDdXNoaW9uIEFzc2F5cycsIHN0YXRpb246ICdTdGF0aW9uIDFDJyB9LFxuICAgICAgeyBrZXk6ICdwcm9zdGhldGljRWdnR3JpcCcsIHRpdGxlOiAnTXlvZWxlY3RyaWMgUHJvc3RoZXRpYyBFZ2ctR3JpcCBDYWxpYnJhdGlvbicsIHN0YXRpb246ICdTdGF0aW9uIDInIH0sXG4gICAgICB7IGtleTogJ3Zhc2N1bGFyU3RlbnQnLCB0aXRsZTogJ01pbmltYWxseSBJbnZhc2l2ZSBWYXNjdWxhciBTdGVudCBEZXBsb3ltZW50Jywgc3RhdGlvbjogJ1N0YXRpb24gMycgfSxcbiAgICBdO1xuXG4gICAgaWYgKGxpc3RFbCkge1xuICAgICAgbGlzdEVsLmlubmVySFRNTCA9IGl0ZW1zXG4gICAgICAgIC5tYXAoKGl0KSA9PiB7XG4gICAgICAgICAgY29uc3Qgb2sgPSB0aGlzLnNhdmUubWlsZXN0b25lc1tpdC5rZXldO1xuICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVwb3J0LWl0ZW0gJHtvayA/ICdkb25lJyA6ICcnfVwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInJlcG9ydC1jaGVja1wiPiR7b2sgPyAnXHUyNzEzJyA6ICdcdTI1Q0InfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgICA8c3Ryb25nPiR7aXQudGl0bGV9PC9zdHJvbmc+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJlcG9ydC1zdWJcIj4ke2l0LnN0YXRpb259IFx1MjAyMiAke29rID8gJ0NlcnRpZmllZCBTYWZlJyA6ICdQZW5kaW5nIExhYiBUZXN0J308L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICBgO1xuICAgICAgICB9KVxuICAgICAgICAuam9pbignJyk7XG4gICAgfVxuXG4gICAgaWYgKHJ3RWwpIHtcbiAgICAgIHJ3RWwuaW5uZXJIVE1MID0gUkVBTF9XT1JMRF9DT05ORUNUSU9OUy5tYXAoXG4gICAgICAgIChjKSA9PiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJ3LWNhcmRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJydy10YWdcIj4ke2Muc3RhdGlvbn08L2Rpdj5cbiAgICAgICAgICAgIDxoND4ke2MudGl0bGV9PC9oND5cbiAgICAgICAgICAgIDxwPiR7Yy50ZXh0fTwvcD5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYFxuICAgICAgKS5qb2luKCcnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVubG9ja1Rlcm0odGVybUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB0ZXJtID0gVk9DQUJfQllfSURbdGVybUlkXTtcbiAgICBpZiAoIXRlcm0pIHJldHVybjtcbiAgICBpZiAodGhpcy5zYXZlLnVubG9ja2VkVGVybXMuaW5jbHVkZXModGVybUlkKSkgcmV0dXJuO1xuXG4gICAgdGhpcy5zYXZlLnVubG9ja2VkVGVybXMucHVzaCh0ZXJtSWQpO1xuICAgIHRoaXMudXBkYXRlVG9wSHVkKCk7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZSk7XG5cbiAgICAvLyBQb3AgdXAgcGxhaW4tRW5nbGlzaCBleHBsYW5hdGlvbiBkaWFsb2d1ZVxuICAgIHRoaXMuZW5xdWV1ZURpYWxvZyh7XG4gICAgICBiYWRnZTogYExhYiBOb3RlYm9vayBcdTIwMjIgTmV3IENvbmNlcHRgLFxuICAgICAgdGl0bGU6IGAke3Rlcm0udGVybX1gLFxuICAgICAgYm9keTogYCR7dGVybS5zaW1wbGVEZWZpbml0aW9ufWAsXG4gICAgICBjYWxsb3V0VGl0bGU6IGBQcm9ub3VuY2VkOiAke3Rlcm0ucHJvbnVuY2lhdGlvbn0gXHUyMDE0IFJlYWwtV29ybGQgQ29ubmVjdGlvbmAsXG4gICAgICBjYWxsb3V0Qm9keTogYCR7dGVybS5yZWFsV29ybGRFeGFtcGxlfSAoJHt0ZXJtLmtleVRha2Vhd2F5fSlgLFxuICAgICAgYnV0dG9uTGFiZWw6ICdTYXZlIHRvIExhYiBOb3RlYm9vaycsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlTWlsZXN0b25lKGtleToga2V5b2YgTWlsZXN0b25lUHJvZ3Jlc3MsIHBvaW50czogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2F2ZS5taWxlc3RvbmVzW2tleV0pIHJldHVybjtcbiAgICB0aGlzLnNhdmUubWlsZXN0b25lc1trZXldID0gdHJ1ZTtcbiAgICB0aGlzLnNhdmUuc2NvcmUgPSBNYXRoLm1pbigxMDAwLCB0aGlzLnNhdmUuc2NvcmUgKyBwb2ludHMpO1xuICAgIHRoaXMudXBkYXRlVG9wSHVkKCk7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZSk7XG5cbiAgICBjb25zdCBjb21wbGV0ZWQgPSB0aGlzLmdldENvbXBsZXRlZE1pbGVzdG9uZUNvdW50KCk7XG4gICAgaWYgKGNvbXBsZXRlZCA9PT0gNSkge1xuICAgICAgdGhpcy5lbnF1ZXVlRGlhbG9nKHtcbiAgICAgICAgYmFkZ2U6ICdMYWIgQ2VydGlmaWNhdGlvbiBDb21wbGV0ZSEnLFxuICAgICAgICB0aXRsZTogJ0FsbCA1IEJpb21lZGljYWwgQ2hhbGxlbmdlcyBDZXJ0aWZpZWQhJyxcbiAgICAgICAgYm9keTogJ091dHN0YW5kaW5nIGVuZ2luZWVyaW5nISBZb3UgYmFsYW5jZWQgYm9uZSBpbXBsYW50IGxvYWRzLCB0dW5lZCBhIGdlbnRsZSBteW9lbGVjdHJpYyBwcm9zdGhldGljIGhhbmQsIGFuZCByZXN0b3JlZCBibG9vZCBmbG93IHdpdGggYSB2YXNjdWxhciBzdGVudC4nLFxuICAgICAgICBjYWxsb3V0VGl0bGU6ICdGaW5hbCBTY29yZTogJyArIHRoaXMuc2F2ZS5zY29yZSArICcgLyAxMDAwJyxcbiAgICAgICAgY2FsbG91dEJvZHk6XG4gICAgICAgICAgJ09wZW4gdGhlIFN1bW1hcnkgUmVwb3J0IHRhYiB0byByZXZpZXcgeW91ciBjZXJ0aWZpY2F0aW9uIGFuZCByZWFsLXdvcmxkIGJpb21lZGljYWwgZW5naW5lZXJpbmcgY29ubmVjdGlvbnMuJyxcbiAgICAgICAgYnV0dG9uTGFiZWw6ICdWaWV3IFN1bW1hcnkgUmVwb3J0JyxcbiAgICAgICAgb25Db25maXJtOiAoKSA9PiB0aGlzLm9wZW5SZXBvcnQoKSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZW5xdWV1ZURpYWxvZyhkYXRhOiBNZW50b3JEaWFsb2dEYXRhKTogdm9pZCB7XG4gICAgdGhpcy5kaWFsb2dRdWV1ZS5wdXNoKGRhdGEpO1xuICAgIGlmICghdGhpcy5hY3RpdmVEaWFsb2cpIHtcbiAgICAgIHRoaXMuc2hvd05leHREaWFsb2coKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dOZXh0RGlhbG9nKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmFjdGl2ZURpYWxvZyB8fCB0aGlzLmRpYWxvZ1F1ZXVlLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLmRpYWxvZ1F1ZXVlLnNoaWZ0KCkhO1xuICAgIHRoaXMuYWN0aXZlRGlhbG9nID0gbmV4dDtcblxuICAgIGNvbnN0IG1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci1tb2RhbCcpO1xuICAgIGlmICghbW9kYWwpIHJldHVybjtcbiAgICBjb25zdCBzZXQgPSAoaWQ6IHN0cmluZywgdGV4dDogc3RyaW5nKSA9PiB7XG4gICAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICAgIGlmIChlbCkgZWwudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIH07XG4gICAgc2V0KCdtZW50b3ItYmFkZ2UnLCBuZXh0LmJhZGdlKTtcbiAgICBzZXQoJ21lbnRvci10aXRsZScsIG5leHQudGl0bGUpO1xuICAgIHNldCgnbWVudG9yLWJvZHknLCBuZXh0LmJvZHkpO1xuICAgIHNldCgnbWVudG9yLWNhbGxvdXQtdGl0bGUnLCBuZXh0LmNhbGxvdXRUaXRsZSB8fCAnJyk7XG4gICAgc2V0KCdtZW50b3ItY2FsbG91dC1ib2R5JywgbmV4dC5jYWxsb3V0Qm9keSB8fCAnJyk7XG4gICAgc2V0KCdtZW50b3ItY29uZmlybScsIG5leHQuYnV0dG9uTGFiZWwgfHwgJ0dvdCBJdCcpO1xuXG4gICAgY29uc3QgY2FsbG91dEJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZW50b3ItY2FsbG91dCcpO1xuICAgIGNhbGxvdXRCb3g/LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFuZXh0LmNhbGxvdXRCb2R5KTtcblxuICAgIGNvbnN0IHNraXBCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWVudG9yLXNraXAnKTtcbiAgICBza2lwQnRuPy5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhbmV4dC5zdGVwSW5kaWNhdG9yKTtcblxuICAgIG1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3luY01vZGFsQm9keVN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNNb2RhbEJvZHlTdGF0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBtZW50b3JPcGVuID0gIWRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZW50b3ItbW9kYWwnKT8uY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKTtcbiAgICBjb25zdCBuYk9wZW4gPSAhZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25vdGVib29rLW1vZGFsJyk/LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJyk7XG4gICAgZG9jdW1lbnQuYm9keS5jbGFzc0xpc3QudG9nZ2xlKCdtb2RhbC1vcGVuJywgbWVudG9yT3BlbiB8fCBuYk9wZW4pO1xuICAgIGlmICghbWVudG9yT3BlbiAmJiAhbmJPcGVuKSB7XG4gICAgICB0aGlzLnJlc2l6ZUNhbnZhc2VzKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvcGVuTm90ZWJvb2soKTogdm9pZCB7XG4gICAgY29uc3QgZHJhd2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25vdGVib29rLW1vZGFsJyk7XG4gICAgY29uc3QgbGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdub3RlYm9vay10ZXJtcycpO1xuICAgIGlmICghZHJhd2VyIHx8ICFsaXN0KSByZXR1cm47XG5cbiAgICBsaXN0LmlubmVySFRNTCA9IFZPQ0FCX1RFUk1TLm1hcCgodCkgPT4ge1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSB0aGlzLnNhdmUudW5sb2NrZWRUZXJtcy5pbmNsdWRlcyh0LmlkKTtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJ2b2NhYi1jYXJkICR7dW5sb2NrZWQgPyAndW5sb2NrZWQnIDogJ2xvY2tlZCd9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInZvY2FiLWhlYWRcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+JHt1bmxvY2tlZCA/IHQudGVybSA6ICdMb2NrZWQgQ29uY2VwdCd9PC9zdHJvbmc+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInZvY2FiLXRhZ1wiPiR7dW5sb2NrZWQgPyB0LnByb251bmNpYXRpb24gOiBgRXhwbG9yZSAke3Quc3RhdGlvbn1gfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgdW5sb2NrZWRcbiAgICAgICAgICAgICAgPyBgPHAgY2xhc3M9XCJ2b2NhYi1kZWZcIj4ke3Quc2ltcGxlRGVmaW5pdGlvbn08L3A+XG4gICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2b2NhYi1yd1wiPjxzdHJvbmc+UmVhbC1Xb3JsZDo8L3N0cm9uZz4gJHt0LnJlYWxXb3JsZEV4YW1wbGV9PC9kaXY+YFxuICAgICAgICAgICAgICA6IGA8cCBjbGFzcz1cInZvY2FiLWRlZiBtdXRlZFwiPlZpc2l0IHRoaXMgc3RhdGlvbiBhbmQgcnVuIGxhYiB0ZXN0cyB0byB1bmxvY2sgdGhpcyB0ZXJtIGluIHlvdXIgTGFiIE5vdGVib29rLjwvcD5gXG4gICAgICAgICAgfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfSkuam9pbignJyk7XG5cbiAgICBkcmF3ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zeW5jTW9kYWxCb2R5U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VOb3RlYm9vaygpOiB2b2lkIHtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbm90ZWJvb2stbW9kYWwnKT8uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zeW5jTW9kYWxCb2R5U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgcmVzZXRBbGxQcm9ncmVzcygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCBkZWxldGVTdGF0ZShTQVZFX0tFWSkuY2F0Y2goKCkgPT4ge30pO1xuICAgIHRoaXMuc2F2ZSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICAgIHRoaXMuc2F2ZS50dXRvcmlhbERvbmUgPSB0cnVlO1xuICAgIHRoaXMuY3JlYXRlU3RhdGlvbnMoKTtcbiAgICB0aGlzLnNlbGVjdFN0YXRpb24oJ2Jpb21hdGVyaWFscycpO1xuICAgIHRoaXMudXBkYXRlVG9wSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGdldENvbXBsZXRlZE1pbGVzdG9uZUNvdW50KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIE9iamVjdC52YWx1ZXModGhpcy5zYXZlLm1pbGVzdG9uZXMpLmZpbHRlcihCb29sZWFuKS5sZW5ndGg7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRvcEh1ZCgpOiB2b2lkIHtcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtc3RhdGlvbi10YWJdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBjb25zdCB0ID0gYnRuLmRhdGFzZXQuc3RhdGlvblRhYjtcbiAgICAgIGNvbnN0IGlzQWN0aXZlID1cbiAgICAgICAgKHRoaXMuc2NyZWVuID09PSAncmVwb3J0JyAmJiB0ID09PSAncmVwb3J0JykgfHxcbiAgICAgICAgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdCA9PT0gdGhpcy5zYXZlLmFjdGl2ZVN0YXRpb24pO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGlzQWN0aXZlKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IHNjb3JlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJyk7XG4gICAgaWYgKHNjb3JlRWwpIHNjb3JlRWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNhdmUuc2NvcmV9IFBUU2A7XG5cbiAgICBjb25zdCBuYkVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1ub3RlYm9vay1jb3VudCcpO1xuICAgIGlmIChuYkVsKSBuYkVsLnRleHRDb250ZW50ID0gYCR7dGhpcy5zYXZlLnVubG9ja2VkVGVybXMubGVuZ3RofS8ke1ZPQ0FCX1RFUk1TLmxlbmd0aH1gO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgYnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJyk7XG4gICAgaWYgKGJ0bikge1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnQXVkaW86IE9mZicgOiAnQXVkaW86IE9uJztcbiAgICAgIGJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhtdXRlZCkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVzaXplQ2FudmFzZXMoKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG5cbiAgICAvLyBGdWxsLXZpZXdwb3J0IHN0dWRpbyBiYWNrZ3JvdW5kIGNhbnZhc1xuICAgIGNvbnN0IGJ3ID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3QgYmggPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgaWYgKHRoaXMuYmdDYW52YXMud2lkdGggIT09IE1hdGgucm91bmQoYncgKiBkcHIpIHx8IHRoaXMuYmdDYW52YXMuaGVpZ2h0ICE9PSBNYXRoLnJvdW5kKGJoICogZHByKSkge1xuICAgICAgdGhpcy5iZ0NhbnZhcy53aWR0aCA9IE1hdGgucm91bmQoYncgKiBkcHIpO1xuICAgICAgdGhpcy5iZ0NhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKGJoICogZHByKTtcbiAgICAgIHRoaXMuYmdDdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgc3RhdGlvbiBzaW11bGF0aW9uIGNhbnZhc1xuICAgIGNvbnN0IHdyYXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltLXN0YWdlLXdyYXAnKTtcbiAgICBpZiAod3JhcCAmJiB3cmFwLmNsaWVudFdpZHRoID4gMCAmJiB3cmFwLmNsaWVudEhlaWdodCA+IDApIHtcbiAgICAgIGNvbnN0IHN3ID0gd3JhcC5jbGllbnRXaWR0aDtcbiAgICAgIGNvbnN0IHNoID0gd3JhcC5jbGllbnRIZWlnaHQ7XG4gICAgICBpZiAodGhpcy5zaW1DYW52YXMud2lkdGggIT09IE1hdGgucm91bmQoc3cgKiBkcHIpIHx8IHRoaXMuc2ltQ2FudmFzLmhlaWdodCAhPT0gTWF0aC5yb3VuZChzaCAqIGRwcikpIHtcbiAgICAgICAgdGhpcy5zaW1DYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHN3ICogZHByKTtcbiAgICAgICAgdGhpcy5zaW1DYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChzaCAqIGRwcik7XG4gICAgICAgIHRoaXMuc2ltQ3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zaW1UaW1lICs9IGR0O1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnN0YXRpb25zW3RoaXMuc2F2ZS5hY3RpdmVTdGF0aW9uXS51cGRhdGUoZHQsIHRoaXMuc2ltVGltZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCYWNrZ3JvdW5kKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYmdDdHg7XG4gICAgY29uc3QgdyA9IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIGNvbnN0IGggPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIGlmICh0aGlzLnNwcml0ZXMuYmcpIHtcbiAgICAgIC8vIENvdmVyLWZpdCBzdHVkaW8gYmx1ZXByaW50IGJhY2tncm91bmRcbiAgICAgIGNvbnN0IGltZyA9IHRoaXMuc3ByaXRlcy5iZztcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodyAvIGltZy53aWR0aCwgaCAvIGltZy5oZWlnaHQpO1xuICAgICAgY29uc3QgZHcgPSBpbWcud2lkdGggKiBzY2FsZTtcbiAgICAgIGNvbnN0IGRoID0gaW1nLmhlaWdodCAqIHNjYWxlO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC43MjtcbiAgICAgIGN0eC5kcmF3SW1hZ2UoaW1nLCAodyAtIGR3KSAvIDIsIChoIC0gZGgpIC8gMiwgZHcsIGRoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzBiMTMyMCc7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGFuaW1hdGVkIGxpdmUgYmlvbWVkaWNhbCB0ZWxlbWV0cnkgaGVhcnRiZWF0IHdhdmUgb24gdGl0bGUgc2NyZWVuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjI4KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGNvbnN0IGJhc2VZID0gaCAqIDAuNzg7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8PSB3OyB4ICs9IDYpIHtcbiAgICAgICAgY29uc3QgcGhhc2UgPSAoKHggKiAwLjAxNSAtIHRoaXMuc2ltVGltZSAqIDEuNCkgJSAoTWF0aC5QSSAqIDIpICsgTWF0aC5QSSAqIDIpICUgKE1hdGguUEkgKiAyKTtcbiAgICAgICAgbGV0IHNwaWtlID0gMDtcbiAgICAgICAgaWYgKHBoYXNlID4gMi42ICYmIHBoYXNlIDwgMy40KSB7XG4gICAgICAgICAgc3Bpa2UgPSBNYXRoLnNpbigocGhhc2UgLSAyLjYpICogNy44KSAqIDM0O1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHkgPSBiYXNlWSAtIHNwaWtlO1xuICAgICAgICBpZiAoeCA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckFjdGl2ZVN0YXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3Qgd3JhcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW0tc3RhZ2Utd3JhcCcpO1xuICAgIGlmICghd3JhcCB8fCB3cmFwLmNsaWVudFdpZHRoID09PSAwIHx8IHdyYXAuY2xpZW50SGVpZ2h0ID09PSAwKSByZXR1cm47XG5cbiAgICBjb25zdCB3ID0gd3JhcC5jbGllbnRXaWR0aDtcbiAgICBjb25zdCBoID0gd3JhcC5jbGllbnRIZWlnaHQ7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5zaW1DdHg7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBjbGluaWNhbCBncmlkIGluc2lkZSBzaW0gdmlld3BvcnRcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMDgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8IHc7IHggKz0gMzYpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICBjdHgubGluZVRvKHgsIGgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IGg7IHkgKz0gMzYpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSk7XG4gICAgICBjdHgubGluZVRvKHcsIHkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuc3RhdGlvbnNbdGhpcy5zYXZlLmFjdGl2ZVN0YXRpb25dO1xuICAgIGFjdGl2ZS5yZW5kZXIoe1xuICAgICAgY3R4LFxuICAgICAgd2lkdGg6IHcsXG4gICAgICBoZWlnaHQ6IGgsXG4gICAgICB0aW1lOiB0aGlzLnNpbVRpbWUsXG4gICAgICBkdCxcbiAgICAgIHNwcml0ZXM6IHRoaXMuc3ByaXRlcyxcbiAgICB9KTtcblxuICAgIGlmICh0aGlzLmNvbnRyb2xzRGlydHkpIHtcbiAgICAgIHRoaXMuY29udHJvbHNEaXJ0eSA9IGZhbHNlO1xuICAgICAgY29uc3QgZGVjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9sLWRlY2snKTtcbiAgICAgIGlmIChkZWNrKSB7XG4gICAgICAgIGFjdGl2ZS5yZW5kZXJDb250cm9scyhkZWNrKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvb3Aobm93OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAobm93IC0gdGhpcy5sYXN0UmFmKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RSYWYgPSBub3c7XG5cbiAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJCYWNrZ3JvdW5kKCk7XG4gICAgdGhpcy5yZW5kZXJBY3RpdmVTdGF0aW9uKGR0KTtcbiAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGVTdGF0ZSgpO1xuXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jV2luZG93SGFuZGxlU3RhdGUoKTogdm9pZCB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNjcmVlbiA9IHRoaXMuc2NyZWVuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnN0YXRpb24gPSB0aGlzLnNhdmUuYWN0aXZlU3RhdGlvbjtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zY29yZSA9IHRoaXMuc2F2ZS5zY29yZTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5taWxlc3RvbmVzQ29tcGxldGVkID0gdGhpcy5nZXRDb21wbGV0ZWRNaWxlc3RvbmVDb3VudCgpO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnR1dG9yaWFsRG9uZSA9IHRoaXMuc2F2ZS50dXRvcmlhbERvbmU7XG4gIH1cblxuICBwcml2YXRlIGV4cG9zZVdpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICAgIHN0YXRpb246IHRoaXMuc2F2ZS5hY3RpdmVTdGF0aW9uLFxuICAgICAgICBzY29yZTogdGhpcy5zYXZlLnNjb3JlLFxuICAgICAgICBsaXZlczogMyxcbiAgICAgICAgbWlsZXN0b25lc0NvbXBsZXRlZDogMCxcbiAgICAgICAgdG90YWxNaWxlc3RvbmVzOiA1LFxuICAgICAgICB0dXRvcmlhbERvbmU6IGZhbHNlLFxuICAgICAgICBwbGF5ZXI6IHsgeDogMCwgeTogMCB9LFxuICAgICAgfSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oMSAvIDYwKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlbmRlckJhY2tncm91bmQoKTtcbiAgICAgICAgdGhpcy5yZW5kZXJBY3RpdmVTdGF0aW9uKDEgLyA2MCk7XG4gICAgICAgIHRoaXMuc3luY1dpbmRvd0hhbmRsZVN0YXRlKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdFN0YXRpb246IChzdGF0aW9uOiBTdGF0aW9uSWQpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB0aGlzLnN0YXJ0TGFiKCk7XG4gICAgICAgIHRoaXMuc2VsZWN0U3RhdGlvbihzdGF0aW9uKTtcbiAgICAgIH0sXG4gICAgICBvcGVuUmVwb3J0OiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykgdGhpcy5zdGFydExhYigpO1xuICAgICAgICB0aGlzLm9wZW5SZXBvcnQoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG5kb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdET01Db250ZW50TG9hZGVkJywgKCkgPT4ge1xuICBjb25zdCBhcHAgPSBuZXcgTGlmZWxpbmVEZXZpY2VMYWJBcHAoKTtcbiAgdm9pZCBhcHAuYm9vdCgpO1xufSk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUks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TTtBQUNsQixhQUFPLEtBQUssTUFBTSxTQUFTLEtBQUs7QUFDaEMsYUFBTyxLQUFLLE1BQU0sVUFBVSxLQUFLLEtBQUs7QUFDdEMsYUFBTyxLQUFLLE1BQU0sUUFBUSxLQUFLLEtBQUs7QUFDcEMsYUFBTyxLQUFLLE1BQU0sc0JBQXNCLEtBQUssMkJBQTJCO0FBQ3hFLGFBQU8sS0FBSyxNQUFNLGVBQWUsS0FBSyxLQUFLO0FBQUEsSUFDN0M7QUFBQSxJQUVRLHFCQUEyQjtBQUNqQyxhQUFPLE9BQU87QUFBQSxRQUNaLE9BQU87QUFBQSxVQUNMLFFBQVEsS0FBSztBQUFBLFVBQ2IsU0FBUyxLQUFLLEtBQUs7QUFBQSxVQUNuQixPQUFPLEtBQUssS0FBSztBQUFBLFVBQ2pCLE9BQU87QUFBQSxVQUNQLHFCQUFxQjtBQUFBLFVBQ3JCLGlCQUFpQjtBQUFBLFVBQ2pCLGNBQWM7QUFBQSxVQUNkLFFBQVEsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsUUFDdkI7QUFBQSxRQUNBLEtBQUssQ0FBQyxZQUFvQjtBQUN4QixnQkFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxXQUFXLElBQUksR0FBRyxDQUFDO0FBQ3hELG1CQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixpQkFBSyxlQUFlLElBQUksRUFBRTtBQUFBLFVBQzVCO0FBQ0EsZUFBSyxpQkFBaUI7QUFDdEIsZUFBSyxvQkFBb0IsSUFBSSxFQUFFO0FBQy9CLGVBQUssc0JBQXNCO0FBQUEsUUFDN0I7QUFBQSxRQUNBLE9BQU8sTUFBTTtBQUNYLGVBQUssU0FBUztBQUFBLFFBQ2hCO0FBQUEsUUFDQSxRQUFRLE1BQU07QUFDWixlQUFLLFNBQVM7QUFBQSxRQUNoQjtBQUFBLFFBQ0EsZUFBZSxDQUFDLFlBQXVCO0FBQ3JDLGNBQUksS0FBSyxXQUFXLFFBQVMsTUFBSyxTQUFTO0FBQzNDLGVBQUssY0FBYyxPQUFPO0FBQUEsUUFDNUI7QUFBQSxRQUNBLFlBQVksTUFBTTtBQUNoQixjQUFJLEtBQUssV0FBVyxRQUFTLE1BQUssU0FBUztBQUMzQyxlQUFLLFdBQVc7QUFBQSxRQUNsQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLFdBQVMsaUJBQWlCLG9CQUFvQixNQUFNO0FBQ2xELFVBQU0sTUFBTSxJQUFJLHFCQUFxQjtBQUNyQyxTQUFLLElBQUksS0FBSztBQUFBLEVBQ2hCLENBQUM7IiwKICAibmFtZXMiOiBbXQp9Cg==
