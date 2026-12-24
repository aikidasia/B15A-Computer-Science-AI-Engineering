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
  var SFX_TRACKS = {
    bgm: "assets/audio/studio_bgm.mp3",
    click: "assets/audio/sfx_click.wav",
    snap: "assets/audio/sfx_snap.wav",
    declutter: "assets/audio/sfx_declutter.wav",
    upgrade: "assets/audio/sfx_upgrade.wav",
    tick: "assets/audio/sfx_tick.wav",
    error: "assets/audio/sfx_error.wav",
    ripple: "assets/audio/sfx_ripple.wav",
    victory: "assets/audio/sfx_victory.wav"
  };
  var StudioAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.65,
        muteStorageKey: "ux_friction_fixer_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async unlockAndStart() {
      this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.manager.load(SFX_TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.24, fadeMs: 600 });
      }
    }
    play(name, rate = 1) {
      if (!this.loaded) return;
      this.manager.playSfx(name, { rate, jitter: 0.04 });
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/concepts.ts
  var CONCEPTS = {
    visual_hierarchy: {
      id: "visual_hierarchy",
      title: "Visual Hierarchy",
      tagline: "Guide the eye from first step to last step.",
      plainDefinition: "Visual hierarchy means arranging things on a screen in a clear order of importance. Our eyes naturally read from top to bottom, so the main action button belongs right below the form fields\u2014not hidden in a corner!",
      realWorldExample: 'Like a well-written recipe: ingredients come first, steps come next, and "Serve!" is at the bottom.',
      studioTip: "Use the Move tool to drag buttons into a natural top-to-bottom flow."
    },
    fitts_law: {
      id: "fitts_law",
      title: "Fitts's Law",
      tagline: "Bigger and closer buttons are much faster to click!",
      plainDefinition: "Fitts's Law is a famous rule in human-computer interaction: the smaller or farther away a button is, the longer it takes to aim and click it\u2014and the more likely you are to miss!",
      realWorldExample: "That is why car brake pedals are huge and right next to your foot, while the hazard-light button is smaller and out of the way.",
      studioTip: "Use the Size + tool to enlarge the main action button so thumbs and cursors hit it effortlessly."
    },
    feedback_loop: {
      id: "feedback_loop",
      title: "Feedback Loops",
      tagline: "Always tell the user what just happened\u2014or what to fix.",
      plainDefinition: "A feedback loop is the screen answering back right away. A subtle ripple pulse confirms a button press worked, and a glowing red border with plain error text tells you immediately if a box was left blank.",
      realWorldExample: "An elevator button lights up when you press it so you know it heard you\u2014you do not have to keep mashing it!",
      studioTip: "Use the Feedback tool on form fields and primary buttons to add inline error highlights and click ripples."
    },
    affordance: {
      id: "affordance",
      title: 'Affordances & "Norman Doors"',
      tagline: "An object\u2019s shape should show you how to use it without a manual.",
      plainDefinition: 'An affordance is a visual clue that shows what an object can do. A "Norman Door" (named after UX pioneer Don Norman) has a pull-handle on a PUSH-only door, tricking everyone who walks up to it!',
      realWorldExample: 'A flat metal plate signals "PUSH", while a grab handle signals "PULL". Good buttons look pressable and clearly state what they do.',
      studioTip: "Use the Affordance tool to replace misleading handles or cryptic icons with clear push-plates and labels."
    },
    cognitive_load: {
      id: "cognitive_load",
      title: "Cognitive Load",
      tagline: "Too much clutter slows down the human brain.",
      plainDefinition: "Cognitive load is the mental effort needed to figure out a screen. Flashing ads, duplicate banners, and crowded pop-ups compete for attention and make simple tasks feel exhausting.",
      realWorldExample: "Trying to find your keys on a clean desk takes 1 second; finding them on a messy pile of papers takes 20 seconds.",
      studioTip: "Use the Declutter tool to sweep away distracting banners and pop-ups."
    },
    colorblind_contrast: {
      id: "colorblind_contrast",
      title: "Colorblind-Safe Contrast",
      tagline: "Never rely on red vs. green alone\u2014use strong contrast and clear labels.",
      plainDefinition: "About 1 in 12 boys and 1 in 200 girls have red-green color vision deficiency. Pale gray text or matching red/green buttons can become unreadable or look identical! High contrast + distinct shapes/icons help everyone.",
      realWorldExample: "Traffic lights always put Red at the top and Green at the bottom so drivers do not have to rely on color alone.",
      studioTip: 'Toggle "Colorblind View" in the top bar to see the problem, then use the Contrast tool to apply a WCAG-safe palette!'
    },
    keyboard_nav: {
      id: "keyboard_nav",
      title: "Keyboard Navigation (Tab Flow)",
      tagline: "Great interfaces work smoothly without even touching a mouse.",
      plainDefinition: "Many people\u2014including power users, screen-reader users, and people with motor disabilities\u2014navigate apps by pressing the Tab key. Setting a logical 1 \u2192 2 \u2192 3 Tab order lets users zip through a form cleanly.",
      realWorldExample: "Pressing Tab to jump straight from Username to Password to Sign In without lifting your hands off the keyboard.",
      studioTip: "Use the Tab Flow tool to tap interactive fields and buttons in top-to-bottom order (1 \u2192 2 \u2192 3)."
    }
  };

  // src/levels.ts
  function makeWidget(partial) {
    return {
      movable: false,
      resizable: false,
      contrastMode: "high",
      feedbackEnabled: true,
      affordanceFixed: true,
      tabOrder: null,
      removed: false,
      ...partial
    };
  }
  var LEVELS = [
    // =========================================================================
    // LEVEL 1: CLUTTERED STORE CHECKOUT
    // =========================================================================
    {
      id: 1,
      title: "Cluttered Store Checkout",
      deviceTitle: "ShopQuick Checkout \u2014 v1.0",
      scenario: "Customers are abandoning their carts because the payment page is cluttered, tiny, and gives zero feedback.",
      taskDescription: 'Enter Card Number & Click "Pay Now"',
      baselineTime: 18.4,
      targetReductionPct: 70,
      gridCols: 12,
      gridRows: 16,
      tools: ["move", "resize", "contrast", "declutter", "feedback"],
      introConcept: "visual_hierarchy",
      extraConcepts: ["fitts_law", "feedback_loop", "cognitive_load"],
      idealPrimaryMinRow: 10,
      idealPrimaryMaxRow: 14,
      idealPrimaryMinArea: 14,
      // e.g., 8x2 = 16
      winTakeaway: 'By clearing clutter, placing a large high-contrast "Pay Now" button below the form, and adding instant error & ripple feedback, shoppers check out over 70% faster!',
      tutorialSteps: [
        {
          id: "t_run_initial",
          tag: "STEP 1 OF 6 \u2022 OBSERVE FRICTION",
          message: 'First, press "Run User Test" to watch a real shopper struggle on this checkout screen. Notice where the glowing red heatmap builds up!',
          highlightTool: "run_test"
        },
        {
          id: "t_declutter",
          tag: "STEP 2 OF 6 \u2022 REDUCE COGNITIVE LOAD",
          message: "Those flashing promo banners distracted the shopper! Select the Declutter tool and click both blinking promo banners to remove them.",
          touchMessage: "Those flashing promo banners distracted the shopper! Tap the Declutter tool, then tap both blinking promo banners.",
          highlightTool: "declutter",
          highlightWidgetId: "l1_ad1",
          conceptPopup: "cognitive_load"
        },
        {
          id: "t_move",
          tag: "STEP 3 OF 6 \u2022 VISUAL HIERARCHY",
          message: 'The "Pay Now" button is stuck in the top corner! Select Move and drag "Pay Now" down below the Card Number field.',
          touchMessage: 'The "Pay Now" button is stuck in the top corner! Select Move and drag "Pay Now" down below the Card Number field.',
          highlightTool: "move",
          highlightWidgetId: "l1_pay"
        },
        {
          id: "t_resize",
          tag: "STEP 4 OF 6 \u2022 FITTS'S LAW",
          message: 'The shopper kept misclicking "Pay Now" because it is tiny! Select Size + and click "Pay Now" to make it large and easy to hit.',
          touchMessage: 'The shopper kept misclicking "Pay Now" because it is tiny! Tap Size +, then tap "Pay Now" to enlarge it.',
          highlightTool: "resize",
          highlightWidgetId: "l1_pay",
          conceptPopup: "fitts_law"
        },
        {
          id: "t_contrast",
          tag: "STEP 5 OF 6 \u2022 HIGH CONTRAST",
          message: '"Pay Now" fades into the background! Select Contrast and click "Pay Now" so it stands out boldly from Cancel.',
          touchMessage: '"Pay Now" fades into the background! Tap Contrast, then tap "Pay Now" so it stands out boldly.',
          highlightTool: "contrast",
          highlightWidgetId: "l1_pay"
        },
        {
          id: "t_feedback",
          tag: "STEP 6 OF 6 \u2022 FEEDBACK LOOPS",
          message: 'Select Feedback and click both the "Card Number" field (inline error text) and "Pay Now" (click ripple pulse), then press Run User Test!',
          touchMessage: 'Tap Feedback, then tap both "Card Number" and "Pay Now" to enable clear visual feedback. Then Run User Test!',
          highlightTool: "feedback",
          highlightWidgetId: "l1_card",
          conceptPopup: "feedback_loop"
        }
      ],
      widgets: [
        makeWidget({
          id: "l1_header",
          type: "header",
          role: "info",
          label: "Checkout \u2022 Cart ($24.00)",
          sublabel: "1x Robotics Starter Kit",
          col: 1,
          row: 1,
          colSpan: 10,
          rowSpan: 2
        }),
        makeWidget({
          id: "l1_pay",
          type: "primary_btn",
          role: "primary",
          label: "Pay Now",
          col: 9,
          row: 3,
          colSpan: 2,
          rowSpan: 1,
          minColSpan: 2,
          maxColSpan: 8,
          maxRowSpan: 2,
          movable: true,
          resizable: true,
          contrastMode: "low",
          feedbackEnabled: false
        }),
        makeWidget({
          id: "l1_ad1",
          type: "clutter",
          role: "distraction",
          label: "FLASH SALE! WIN 500 COINS!",
          sublabel: "CLICK HERE NOW!!!",
          col: 1,
          row: 3,
          colSpan: 7,
          rowSpan: 2
        }),
        makeWidget({
          id: "l1_name",
          type: "input",
          role: "field",
          label: "Full Name",
          sublabel: "Alex Rivera",
          col: 1,
          row: 6,
          colSpan: 10,
          rowSpan: 2,
          movable: true,
          feedbackEnabled: true
        }),
        makeWidget({
          id: "l1_card",
          type: "input",
          role: "field",
          label: "Card Number",
          sublabel: "Required \u2014 16 digits",
          col: 1,
          row: 8,
          colSpan: 10,
          rowSpan: 2,
          movable: true,
          feedbackEnabled: false,
          errorText: "Please enter your 16-digit card number"
        }),
        makeWidget({
          id: "l1_ad2",
          type: "clutter",
          role: "distraction",
          label: "SIGN UP FOR DAILY SPAM?",
          sublabel: "LIMITED TIME OFFER",
          col: 1,
          row: 11,
          colSpan: 10,
          rowSpan: 2
        }),
        makeWidget({
          id: "l1_cancel",
          type: "secondary_btn",
          role: "secondary",
          label: "Cancel",
          col: 1,
          row: 13,
          colSpan: 4,
          rowSpan: 2,
          movable: true,
          contrastMode: "high"
        })
      ]
    },
    // =========================================================================
    // LEVEL 2: SMART-DOOR & KIOSK TERMINAL ("NORMAN DOORS")
    // =========================================================================
    {
      id: 2,
      title: 'Smart-Door Kiosk ("Norman Doors")',
      deviceTitle: "Civic Library Entry Terminal",
      scenario: "Visitors keep pulling a PUSH-only smart door and missing the tiny cryptic unlock button hidden among maintenance warnings.",
      taskDescription: 'Scan Pass, Tap "Unlock Door" & Push',
      baselineTime: 16.8,
      targetReductionPct: 70,
      gridCols: 12,
      gridRows: 16,
      tools: ["affordance", "declutter", "move", "resize", "contrast", "feedback"],
      introConcept: "affordance",
      extraConcepts: ["fitts_law", "cognitive_load"],
      idealPrimaryMinRow: 10,
      idealPrimaryMaxRow: 14,
      idealPrimaryMinArea: 14,
      winTakeaway: 'Replacing the misleading pull-handle with a clear PUSH plate and giving "Unlock Door" strong visual weight turned a classic Norman Door into an intuitive entrance!',
      widgets: [
        makeWidget({
          id: "l2_header",
          type: "header",
          role: "info",
          label: "Library Entry Kiosk",
          sublabel: "Step 1: Scan Pass  \u2022  Step 2: Unlock",
          col: 1,
          row: 1,
          colSpan: 10,
          rowSpan: 2
        }),
        makeWidget({
          id: "l2_door",
          type: "door_panel",
          role: "door",
          label: "ENTRY DOOR (PUSH ONLY)",
          sublabel: "Pull-handle confuses visitors!",
          col: 1,
          row: 4,
          colSpan: 10,
          rowSpan: 3,
          affordanceFixed: false
        }),
        makeWidget({
          id: "l2_ad1",
          type: "clutter",
          role: "distraction",
          label: "SYS LOG #402: FIRMWARE OK",
          sublabel: "TEMP 21C \u2022 FAN 1200RPM",
          col: 1,
          row: 7,
          colSpan: 6,
          rowSpan: 2
        }),
        makeWidget({
          id: "l2_unlock",
          type: "primary_btn",
          role: "primary",
          label: "Unlock Door",
          sublabel: "?",
          col: 9,
          row: 7,
          colSpan: 2,
          rowSpan: 1,
          minColSpan: 2,
          maxColSpan: 8,
          maxRowSpan: 2,
          movable: true,
          resizable: true,
          contrastMode: "low",
          feedbackEnabled: false,
          affordanceFixed: false
        }),
        makeWidget({
          id: "l2_pass",
          type: "input",
          role: "field",
          label: "Visitor Pass Code",
          sublabel: "Enter 4-digit PIN",
          col: 1,
          row: 9,
          colSpan: 10,
          rowSpan: 2,
          movable: true,
          feedbackEnabled: false,
          errorText: "Tap card or enter 4-digit pass PIN"
        }),
        makeWidget({
          id: "l2_ad2",
          type: "clutter",
          role: "distraction",
          label: "SURVEY: RATE OUR LOBBY!",
          sublabel: "WIN A TOTE BAG",
          col: 1,
          row: 12,
          colSpan: 10,
          rowSpan: 2
        }),
        makeWidget({
          id: "l2_help",
          type: "secondary_btn",
          role: "secondary",
          label: "Call Desk",
          col: 1,
          row: 14,
          colSpan: 4,
          rowSpan: 1,
          movable: true
        })
      ]
    },
    // =========================================================================
    // LEVEL 3: LOW-CONTRAST BUS & TICKET APP
    // =========================================================================
    {
      id: 3,
      title: "Low-Contrast Bus & Ticket App",
      deviceTitle: "MetroGo Ticket Kiosk",
      scenario: "Commuters with colorblindness keep tapping Cancel instead of Buy Ticket, and keyboard/Tab users cannot navigate the form in order.",
      taskDescription: "Select Route, Enter Rider ID & Buy Ticket",
      baselineTime: 21,
      targetReductionPct: 70,
      gridCols: 12,
      gridRows: 16,
      tools: ["contrast", "tab", "declutter", "move", "resize", "feedback"],
      supportsColorblindLens: true,
      introConcept: "colorblind_contrast",
      extraConcepts: ["keyboard_nav"],
      idealPrimaryMinRow: 11,
      idealPrimaryMaxRow: 14,
      idealPrimaryMinArea: 12,
      winTakeaway: "Colorblind-safe palettes + clear icons stop accidental Cancel clicks, and logical Tab order (1 \u2192 2 \u2192 3) makes everyday transit apps accessible to everyone!",
      widgets: [
        makeWidget({
          id: "l3_header",
          type: "header",
          role: "info",
          label: "MetroGo Express Pass",
          sublabel: "Single Ride \u2022 $2.50",
          col: 1,
          row: 1,
          colSpan: 10,
          rowSpan: 2
        }),
        makeWidget({
          id: "l3_route",
          type: "route_card",
          role: "field",
          label: "Route 42 \u2014 Science Museum",
          sublabel: "Departs in 4 min",
          col: 1,
          row: 4,
          colSpan: 10,
          rowSpan: 2,
          movable: true,
          contrastMode: "low",
          tabOrder: null,
          expectedTabOrder: 1,
          feedbackEnabled: true
        }),
        makeWidget({
          id: "l3_ad1",
          type: "clutter",
          role: "distraction",
          label: "DOWNLOAD METRO GAMES APP!",
          sublabel: "PLAY WHILE YOU RIDE",
          col: 1,
          row: 6,
          colSpan: 10,
          rowSpan: 2
        }),
        makeWidget({
          id: "l3_rider",
          type: "input",
          role: "field",
          label: "Student / Rider ID",
          sublabel: "Enter 6-digit pass ID",
          col: 1,
          row: 8,
          colSpan: 10,
          rowSpan: 2,
          movable: true,
          contrastMode: "low",
          tabOrder: null,
          expectedTabOrder: 2,
          feedbackEnabled: false,
          errorText: "Enter your 6-digit Rider ID to continue"
        }),
        makeWidget({
          id: "l3_cancel",
          type: "secondary_btn",
          role: "secondary",
          label: "Cancel",
          col: 1,
          row: 11,
          colSpan: 4,
          rowSpan: 2,
          movable: true,
          contrastMode: "confusing_rg"
        }),
        makeWidget({
          id: "l3_buy",
          type: "primary_btn",
          role: "primary",
          label: "Buy Ticket",
          col: 8,
          row: 3,
          colSpan: 3,
          rowSpan: 1,
          minColSpan: 3,
          maxColSpan: 6,
          maxRowSpan: 2,
          movable: true,
          resizable: true,
          contrastMode: "confusing_rg",
          feedbackEnabled: false,
          tabOrder: null,
          expectedTabOrder: 3
        })
      ]
    }
  ];
  function cloneLevelWidgets(level) {
    return level.widgets.map((w) => ({
      ...w,
      errorPulseTimer: 0,
      rippleTimer: 0,
      focusGlowTimer: 0,
      successFlashTimer: 0
    }));
  }

  // src/renderer.ts
  var StudioRenderer = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    board = {
      frameX: 0,
      frameY: 0,
      frameW: 480,
      frameH: 560,
      gridX: 0,
      gridY: 0,
      gridW: 440,
      gridH: 500,
      cellW: 36,
      cellH: 31,
      headerH: 36
    };
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D context");
      }
      this.ctx = ctx;
    }
    resize(gridCols, gridRows) {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.computeBoardLayout(gridCols, gridRows);
    }
    computeBoardLayout(gridCols, gridRows) {
      const isShort = this.height < 480;
      const isNarrow = this.width < 680;
      let topReserve = isShort ? 104 : isNarrow ? 164 : 148;
      let bottomReserve = isShort ? 58 : isNarrow ? 116 : 82;
      const topEl = document.getElementById("top-stack");
      const botEl = document.getElementById("bottom-dock");
      if (topEl) {
        const r = topEl.getBoundingClientRect();
        if (r.height > 0) topReserve = Math.ceil(r.bottom + 8);
      }
      if (botEl) {
        const r = botEl.getBoundingClientRect();
        if (r.height > 0) bottomReserve = Math.ceil(this.height - r.top + 8);
      }
      const sidePad = isNarrow ? 10 : 28;
      const availW = Math.max(220, this.width - sidePad * 2);
      const availH = Math.max(180, this.height - topReserve - bottomReserve);
      const headerH = isShort ? 28 : 36;
      const padX = isShort ? 10 : 16;
      const padY = isShort ? 8 : 12;
      const targetAspect = gridCols / gridRows;
      let gridW = availW - padX * 2;
      let gridH = availH - headerH - padY * 2;
      if (gridW / gridH > targetAspect) {
        gridW = gridH * targetAspect;
      } else {
        gridH = gridW / targetAspect;
      }
      const maxGridW = Math.min(540, availW - padX * 2);
      if (gridW > maxGridW) {
        gridW = maxGridW;
        gridH = gridW / targetAspect;
      }
      const frameW = gridW + padX * 2;
      const frameH = gridH + headerH + padY * 2;
      const frameX = Math.round((this.width - frameW) * 0.5);
      const frameY = Math.round(topReserve + (availH - frameH) * 0.5);
      this.board = {
        frameX,
        frameY,
        frameW,
        frameH,
        gridX: frameX + padX,
        gridY: frameY + headerH + padY,
        gridW,
        gridH,
        cellW: gridW / gridCols,
        cellH: gridH / gridRows,
        headerH
      };
    }
    gridToPx(col, row) {
      return {
        x: this.board.gridX + col * this.board.cellW,
        y: this.board.gridY + row * this.board.cellH
      };
    }
    pxToGrid(px, py) {
      return {
        col: (px - this.board.gridX) / this.board.cellW,
        row: (py - this.board.gridY) / this.board.cellH
      };
    }
    render(state) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawStudioBackground(ctx, state.time);
      if (state.screen === "title") {
        this.drawTitleAmbientWireframes(ctx, state.time);
      }
      this.drawDeviceFrame(ctx, state);
      this.drawTabArrows(ctx, state);
      this.drawWidgets(ctx, state);
      this.drawRipples(ctx, state);
      this.drawHeatmap(ctx, state);
      if (state.simActive) {
        this.drawSimCursor(ctx, state);
      }
      this.drawParticles(ctx, state.particles);
      ctx.restore();
    }
    drawStudioBackground(ctx, time) {
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.45,
        40,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.78
      );
      grad.addColorStop(0, "#132038");
      grad.addColorStop(1, "#090f1c");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      const step = 32;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.065)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = this.width % step * 0.5; x < this.width; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
      }
      for (let y = this.height % step * 0.5; y < this.height; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
      }
      ctx.stroke();
      const pulse = 0.08 + 0.04 * Math.sin(time * 1.4);
      ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
      for (let x = step * 2; x < this.width; x += step * 4) {
        for (let y = step * 2; y < this.height; y += step * 4) {
          ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
        }
      }
    }
    drawTitleAmbientWireframes(ctx, time) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 6; i++) {
        const a = time * 0.55 + i * 1.05;
        const gx = this.width * 0.5 + Math.cos(a) * Math.min(340, this.width * 0.32);
        const gy = this.height * 0.5 + Math.sin(a * 1.3) * Math.min(200, this.height * 0.25);
        const rg = ctx.createRadialGradient(gx, gy, 4, gx, gy, 88);
        if (i % 2 === 0) {
          rg.addColorStop(0, "rgba(245, 158, 11, 0.22)");
          rg.addColorStop(0.5, "rgba(239, 68, 68, 0.09)");
          rg.addColorStop(1, "rgba(0,0,0,0)");
        } else {
          rg.addColorStop(0, "rgba(56, 189, 248, 0.22)");
          rg.addColorStop(1, "rgba(0,0,0,0)");
        }
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(gx, gy, 88, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawDeviceFrame(ctx, state) {
      const b = this.board;
      ctx.save();
      ctx.shadowColor = "rgba(14, 165, 233, 0.22)";
      ctx.shadowBlur = 32;
      this.roundRect(ctx, b.frameX, b.frameY, b.frameW, b.frameH, 16);
      ctx.fillStyle = "#0f172a";
      ctx.fill();
      ctx.restore();
      this.roundRect(ctx, b.frameX, b.frameY, b.frameW, b.frameH, 16);
      ctx.strokeStyle = state.colorblindLens ? "#f59e0b" : "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(b.frameX, b.frameY, b.frameW, b.headerH, [16, 16, 0, 0]);
      ctx.fillStyle = "#1e293b";
      ctx.fill();
      const dotY = b.frameY + b.headerH * 0.5;
      const dotColors = ["#ef4444", "#f59e0b", "#22c55e"];
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = dotColors[i];
        ctx.beginPath();
        ctx.arc(b.frameX + 16 + i * 13, dotY, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#cbd5e1";
      ctx.font = '700 12px "SpaceMono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const titleStr = state.colorblindLens ? `${state.level.deviceTitle} [COLORBLIND SIM]` : state.level.deviceTitle;
      ctx.fillText(titleStr, b.frameX + b.frameW * 0.5 + 10, dotY);
      ctx.restore();
      this.roundRect(ctx, b.gridX, b.gridY, b.gridW, b.gridH, 10);
      ctx.fillStyle = state.colorblindLens ? "#f3f1e8" : "#f8fafc";
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 1; c < state.level.gridCols; c++) {
        const x = b.gridX + c * b.cellW;
        ctx.moveTo(x, b.gridY);
        ctx.lineTo(x, b.gridY + b.gridH);
      }
      for (let r = 1; r < state.level.gridRows; r++) {
        const y = b.gridY + r * b.cellH;
        ctx.moveTo(b.gridX, y);
        ctx.lineTo(b.gridX + b.gridW, y);
      }
      ctx.stroke();
    }
    drawTabArrows(ctx, state) {
      const tabbed = state.widgets.filter((w) => !w.removed && w.tabOrder !== null).sort((a, b) => (a.tabOrder ?? 0) - (b.tabOrder ?? 0));
      if (tabbed.length < 2) return;
      ctx.save();
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      for (let i = 0; i < tabbed.length - 1; i++) {
        const a = tabbed[i];
        const b = tabbed[i + 1];
        const p1 = this.gridToPx(a.col + a.colSpan * 0.12, a.row + a.rowSpan * 0.5);
        const p2 = this.gridToPx(b.col + b.colSpan * 0.12, b.row + b.rowSpan * 0.5);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.quadraticCurveTo(Math.min(p1.x, p2.x) - 24, (p1.y + p2.y) * 0.5, p2.x, p2.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawWidgets(ctx, state) {
      const ordered = [...state.widgets].sort((a, b) => {
        if (a.id === state.draggingWidgetId) return 1;
        if (b.id === state.draggingWidgetId) return -1;
        return 0;
      });
      for (const w of ordered) {
        if (w.removed) continue;
        this.drawSingleWidget(ctx, w, state);
      }
    }
    drawSingleWidget(ctx, w, state) {
      const isDragging = state.draggingWidgetId === w.id;
      const col = isDragging ? state.dragCol : w.col;
      const row = isDragging ? state.dragRow : w.row;
      const pad = 3;
      const x = this.board.gridX + col * this.board.cellW + pad;
      const y = this.board.gridY + row * this.board.cellH + pad;
      const width = w.colSpan * this.board.cellW - pad * 2;
      const height = w.rowSpan * this.board.cellH - pad * 2;
      const radius = Math.min(10, height * 0.28);
      const isHovered = state.hoveredWidgetId === w.id;
      const isHighlighted = state.highlightWidgetId === w.id;
      const cb = state.colorblindLens;
      ctx.save();
      if (isDragging) {
        ctx.strokeStyle = "rgba(14, 165, 233, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x, this.board.gridY);
        ctx.lineTo(x, this.board.gridY + this.board.gridH);
        ctx.moveTo(this.board.gridX, y);
        ctx.lineTo(this.board.gridX + this.board.gridW, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowColor = "rgba(14, 165, 233, 0.45)";
        ctx.shadowBlur = 16;
      }
      let bg = "#ffffff";
      let border = "#cbd5e1";
      let textColor = "#0f172a";
      let subColor = "#475569";
      let borderW = 1.5;
      if (w.type === "header") {
        bg = "#0f172a";
        border = "#334155";
        textColor = "#f8fafc";
        subColor = "#94a3b8";
      } else if (w.type === "clutter") {
        const flash = 0.5 + 0.5 * Math.sin(state.time * 7.5);
        bg = cb ? `rgba(180, 155, 55, ${0.82 + flash * 0.16})` : `rgba(${Math.round(234 + flash * 20)}, ${Math.round(88 + flash * 50)}, 12, 0.94)`;
        border = cb ? "#927b20" : "#facc15";
        textColor = "#ffffff";
        subColor = "#fef08a";
        borderW = 2;
      } else if (w.type === "primary_btn") {
        if (w.contrastMode === "low") {
          bg = "#e2e8f0";
          border = "#cbd5e1";
          textColor = "#94a3b8";
        } else if (w.contrastMode === "confusing_rg") {
          bg = cb ? "#9e8f3a" : "#2e9e5b";
          border = cb ? "#7c702b" : "#247f48";
          textColor = "#f8fafc";
        } else {
          bg = "#1d4ed8";
          border = "#1e3a8a";
          textColor = "#ffffff";
          borderW = 2;
        }
      } else if (w.type === "secondary_btn") {
        if (w.contrastMode === "confusing_rg") {
          bg = cb ? "#9a8b38" : "#c2413b";
          border = cb ? "#786c29" : "#992f2b";
          textColor = "#f8fafc";
        } else {
          bg = "#f1f5f9";
          border = "#64748b";
          textColor = "#334155";
          borderW = 1.8;
        }
      } else if (w.type === "input" || w.type === "route_card") {
        if (w.contrastMode === "low") {
          bg = "#f1f5f9";
          border = "#e2e8f0";
          textColor = "#94a3b8";
          subColor = "#cbd5e1";
        } else {
          bg = "#ffffff";
          border = w.type === "route_card" ? "#0284c7" : "#64748b";
          textColor = "#0f172a";
          subColor = "#475569";
          borderW = 1.8;
        }
      } else if (w.type === "door_panel") {
        bg = w.affordanceFixed ? "#ecfdf5" : "#fef2f2";
        border = w.affordanceFixed ? "#10b981" : "#ef4444";
        textColor = "#0f172a";
        subColor = w.affordanceFixed ? "#047857" : "#b91c1c";
        borderW = 2;
      }
      const hasErrorPulse = (w.errorPulseTimer ?? 0) > 0;
      if (hasErrorPulse) {
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 16);
        border = `rgba(239, 68, 68, ${0.7 + pulse * 0.3})`;
        borderW = 3;
        ctx.shadowColor = "rgba(239, 68, 68, 0.55)";
        ctx.shadowBlur = 12;
      }
      if ((w.focusGlowTimer ?? 0) > 0) {
        border = "#0284c7";
        borderW = 3;
        ctx.shadowColor = "rgba(56, 189, 248, 0.65)";
        ctx.shadowBlur = 12;
      }
      this.roundRect(ctx, x, y, width, height, radius);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.lineWidth = borderW;
      ctx.strokeStyle = border;
      ctx.stroke();
      ctx.shadowBlur = 0;
      if (w.type === "door_panel") {
        this.drawDoorGraphic(ctx, x, y, width, height, w.affordanceFixed);
      } else {
        const fontSize = Math.max(10, Math.min(15, height * 0.34, width * 0.14));
        ctx.fillStyle = textColor;
        ctx.textBaseline = "middle";
        let displayLabel = w.label;
        if (w.type === "primary_btn" && !w.affordanceFixed) {
          displayLabel = w.sublabel || "?";
        } else if (w.type === "primary_btn" && w.contrastMode === "high") {
          displayLabel = `\u2713 ${w.label}`;
        } else if (w.type === "secondary_btn" && w.contrastMode === "high") {
          displayLabel = `\u2715 ${w.label}`;
        }
        if (w.type === "primary_btn" || w.type === "secondary_btn") {
          ctx.font = `700 ${Math.round(fontSize)}px "ChakraPetch", sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText(displayLabel, x + width * 0.5, y + height * 0.5, width - 10);
        } else {
          ctx.font = `700 ${Math.round(fontSize)}px "ChakraPetch", sans-serif`;
          ctx.textAlign = "left";
          const textY = w.sublabel ? y + height * 0.34 : y + height * 0.5;
          ctx.fillText(displayLabel, x + 10, textY, width - 20);
          if (w.sublabel) {
            ctx.font = `400 ${Math.max(9, Math.round(fontSize * 0.82))}px "VarelaRound", sans-serif`;
            ctx.fillStyle = subColor;
            ctx.fillText(w.sublabel, x + 10, y + height * 0.7, width - 20);
          }
        }
      }
      if (hasErrorPulse && w.errorText) {
        const errH = 18;
        this.roundRect(ctx, x + 4, y + height - 2, width - 8, errH, 5);
        ctx.fillStyle = "#dc2626";
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = '700 10px "VarelaRound", sans-serif';
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(`\u26A0 ${w.errorText}`, x + 10, y + height + errH * 0.5 - 2, width - 18);
      }
      let badgeX = x + width - 6;
      if (w.feedbackEnabled && (w.type === "primary_btn" || w.type === "input" && w.errorText)) {
        this.drawMiniBadge(ctx, badgeX, y + 6, "\u26A1", "#0ea5e9");
        badgeX -= 20;
      }
      if (w.type === "primary_btn" && w.contrastMode === "high") {
        this.drawMiniBadge(ctx, badgeX, y + 6, "AA", "#16a34a");
      }
      if (w.tabOrder !== null) {
        this.drawMiniBadge(ctx, x + 16, y + 6, `T${w.tabOrder}`, "#0284c7");
      }
      if (isHighlighted && !state.simRunning) {
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 6);
        this.roundRect(ctx, x - 3, y - 3, width + 6, height + 6, radius + 3);
        ctx.strokeStyle = `rgba(245, 158, 11, ${0.55 + pulse * 0.45})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (isHovered && !state.simRunning) {
        this.roundRect(ctx, x - 2, y - 2, width + 4, height + 4, radius + 2);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }
    drawDoorGraphic(ctx, x, y, w, h, fixed) {
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#0f172a";
      ctx.font = `700 ${Math.max(11, Math.min(14, h * 0.22))}px "ChakraPetch", sans-serif`;
      ctx.fillText(fixed ? "SMART DOOR: FLAT PUSH PLATE" : "NORMAN DOOR: PULL HANDLE?!", x + 12, y + h * 0.34, w * 0.62);
      ctx.fillStyle = fixed ? "#047857" : "#b91c1c";
      ctx.font = `400 ${Math.max(10, Math.min(12, h * 0.18))}px "VarelaRound", sans-serif`;
      ctx.fillText(
        fixed ? "Shape clearly signals PUSH \u2192" : "Handle makes users PULL a PUSH door!",
        x + 12,
        y + h * 0.68,
        w * 0.62
      );
      const dx = x + w * 0.72;
      const dy = y + 8;
      const dw = w * 0.23;
      const dh = h - 16;
      this.roundRect(ctx, dx, dy, dw, dh, 6);
      ctx.fillStyle = "#cbd5e1";
      ctx.fill();
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (!fixed) {
        this.roundRect(ctx, dx + dw * 0.22, dy + dh * 0.22, dw * 0.16, dh * 0.56, 4);
        ctx.fillStyle = "#dc2626";
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = '700 8px "SpaceMono", monospace';
        ctx.textAlign = "center";
        ctx.fillText("PULL?", dx + dw * 0.62, dy + dh * 0.5);
      } else {
        this.roundRect(ctx, dx + dw * 0.12, dy + dh * 0.36, dw * 0.76, dh * 0.28, 4);
        ctx.fillStyle = "#059669";
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = '700 9px "ChakraPetch", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("PUSH \u2192", dx + dw * 0.5, dy + dh * 0.5);
      }
    }
    drawMiniBadge(ctx, cx, cy, text, bg) {
      ctx.save();
      this.roundRect(ctx, cx - 12, cy - 8, 24, 15, 5);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = '700 9px "SpaceMono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, cx, cy);
      ctx.restore();
    }
    drawRipples(ctx, state) {
      for (const r of state.ripples) {
        const p = this.gridToPx(r.x, r.y);
        const rad = 12 + r.progress * 72;
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = Math.max(0, 1 - r.progress);
        ctx.lineWidth = 4 * (1 - r.progress * 0.6);
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = r.color;
        ctx.globalAlpha = Math.max(0, (1 - r.progress) * 0.25);
        ctx.fill();
        ctx.restore();
      }
    }
    drawHeatmap(ctx, state) {
      if (state.heatmap.length === 0) return;
      ctx.save();
      this.roundRect(ctx, this.board.gridX, this.board.gridY, this.board.gridW, this.board.gridH, 10);
      ctx.clip();
      for (const pt of state.heatmap) {
        const p = this.gridToPx(pt.x, pt.y);
        const rad = pt.radius * this.board.cellW;
        const rg = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, rad);
        if (pt.intensity >= 0.75) {
          rg.addColorStop(0, `rgba(239, 68, 68, ${0.52 * pt.intensity})`);
          rg.addColorStop(0.5, `rgba(245, 158, 11, ${0.32 * pt.intensity})`);
          rg.addColorStop(1, "rgba(245, 158, 11, 0)");
        } else if (pt.intensity >= 0.45) {
          rg.addColorStop(0, `rgba(245, 158, 11, ${0.42 * pt.intensity})`);
          rg.addColorStop(0.6, `rgba(56, 189, 248, ${0.18 * pt.intensity})`);
          rg.addColorStop(1, "rgba(56, 189, 248, 0)");
        } else {
          rg.addColorStop(0, `rgba(14, 165, 233, ${0.34 * pt.intensity})`);
          rg.addColorStop(1, "rgba(14, 165, 233, 0)");
        }
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawSimCursor(ctx, state) {
      const p = this.gridToPx(state.simCursorX, state.simCursorY);
      ctx.save();
      const ringR = 16 + Math.sin(state.time * 10) * 3;
      ctx.strokeStyle = "rgba(245, 158, 11, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 15, p.y + 11);
      ctx.lineTo(p.x + 7, p.y + 12);
      ctx.lineTo(p.x + 11, p.y + 20);
      ctx.lineTo(p.x + 7, p.y + 22);
      ctx.lineTo(p.x + 3, p.y + 14);
      ctx.lineTo(p.x, p.y + 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (state.simThought) {
        ctx.font = '700 12px "VarelaRound", sans-serif';
        const tw = ctx.measureText(state.simThought).width;
        const bw = tw + 20;
        const bh = 26;
        const bx = Math.max(
          this.board.frameX + 8,
          Math.min(this.board.frameX + this.board.frameW - bw - 8, p.x - bw * 0.5)
        );
        const by = Math.max(this.board.gridY + 6, p.y - 44);
        this.roundRect(ctx, bx, by, bw, bh, 8);
        ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
        ctx.fill();
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(state.simThought, bx + bw * 0.5, by + bh * 0.5);
      }
      ctx.restore();
    }
    drawParticles(ctx, particles) {
      for (const pt of particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
    }
  };

  // src/simulation.ts
  function centerOf(w) {
    return {
      x: w.col + w.colSpan * 0.5,
      y: w.row + w.rowSpan * 0.5
    };
  }
  function evaluateAndPlanSimulation(level, widgets) {
    const active = widgets.filter((w) => !w.removed);
    const clutter = active.filter((w) => w.role === "distraction");
    const primary = active.find((w) => w.role === "primary");
    const secondary = active.find((w) => w.role === "secondary");
    const fields = active.filter((w) => w.role === "field").sort((a, b) => a.row - b.row);
    const door = active.find((w) => w.role === "door");
    const events = [];
    const diagnostics = [];
    let t = 0;
    let baseEffort = level.id === 1 ? 3.8 : level.id === 2 ? 3.6 : 4;
    let penalty = 0;
    let clutterPenalty = 0;
    let fittsPenalty = 0;
    let contrastPenalty = 0;
    let hierarchyPenalty = 0;
    let feedbackPenalty = 0;
    let affordancePenalty = 0;
    let tabPenalty = 0;
    events.push({
      time: t,
      x: level.gridCols * 0.5,
      y: 2,
      action: "move",
      thought: "Let's get this done...",
      heatIntensity: 0.25
    });
    const clutterPerItem = level.id === 1 ? 2.2 : level.id === 2 ? 1.4 : 2;
    for (const ad of clutter) {
      const c = centerOf(ad);
      t += 0.65;
      events.push({
        time: t,
        x: c.x,
        y: c.y,
        action: "distract",
        widgetId: ad.id,
        thought: "Whoa, what is this banner?!",
        heatIntensity: 0.85
      });
      t += clutterPerItem - 0.65;
      clutterPenalty += clutterPerItem;
    }
    if (clutter.length > 0) {
      diagnostics.push(`Remove ${clutter.length} distracting banner${clutter.length > 1 ? "s" : ""} (Cognitive Load).`);
    }
    if (door) {
      const dc = centerOf(door);
      t += 0.6;
      if (!door.affordanceFixed) {
        events.push({
          time: t,
          x: dc.x + 2.5,
          y: dc.y,
          action: "hesitate",
          widgetId: door.id,
          thought: "Why won't this pull handle open?!",
          heatIntensity: 1
        });
        t += 1.4;
        events.push({
          time: t,
          x: dc.x + 2.3,
          y: dc.y + 0.3,
          action: "misclick",
          widgetId: door.id,
          thought: "Oh... it says PUSH!",
          heatIntensity: 0.95
        });
        t += 1.2;
        affordancePenalty += 3.2;
        diagnostics.push("Fix the misleading pull-handle on the PUSH door (Norman Door Affordance).");
      } else {
        events.push({
          time: t,
          x: dc.x,
          y: dc.y,
          action: "move",
          widgetId: door.id,
          thought: "Clear PUSH plate \u2014 got it!",
          heatIntensity: 0.25
        });
      }
    }
    let tabClean = true;
    if (level.tools.includes("tab")) {
      const tabTargets = active.filter((w) => w.expectedTabOrder !== void 0);
      const matched = tabTargets.filter((w) => w.tabOrder === w.expectedTabOrder).length;
      if (matched < tabTargets.length) {
        tabClean = false;
        tabPenalty = matched === 0 ? 2.2 : 1.1;
        diagnostics.push("Wire Keyboard Tab order (1 \u2192 2 \u2192 3) using the Tab Flow tool.");
      }
    }
    for (let i = 0; i < fields.length; i++) {
      const f = fields[i];
      const fc = centerOf(f);
      if (level.tools.includes("tab") && tabClean && f.tabOrder !== null) {
        t += 0.45;
        events.push({
          time: t,
          x: fc.x,
          y: fc.y,
          action: "tab_jump",
          widgetId: f.id,
          thought: `Tab ${f.tabOrder} \u2014 fast!`,
          heatIntensity: 0.2
        });
      } else {
        t += 0.7;
        events.push({
          time: t,
          x: fc.x,
          y: fc.y,
          action: "move",
          widgetId: f.id,
          thought: i === 0 ? "Filling this out..." : "Next field...",
          heatIntensity: 0.3
        });
      }
      if (f.contrastMode !== "high") {
        t += 1.2;
        contrastPenalty += 1.2;
        events.push({
          time: t,
          x: fc.x - 1.2,
          y: fc.y,
          action: "hesitate",
          widgetId: f.id,
          thought: "Squinting... text is too faint!",
          heatIntensity: 0.75
        });
        diagnostics.push(`Boost contrast on "${f.label}".`);
      }
    }
    if (tabPenalty > 0) {
      t += tabPenalty;
      events.push({
        time: t,
        x: level.gridCols * 0.5,
        y: 7.5,
        action: "hesitate",
        thought: "Tab key is stuck \u2014 switching to mouse...",
        heatIntensity: 0.7
      });
    }
    const lastField = fields[fields.length - 1];
    const errorField = fields.find((f) => Boolean(f.errorText));
    if (primary) {
      const pc = centerOf(primary);
      const area = primary.colSpan * primary.rowSpan;
      const belowFields = lastField ? primary.row >= lastField.row + lastField.rowSpan : primary.row >= level.idealPrimaryMinRow;
      if (!belowFields) {
        const hp = level.id === 1 ? 2.4 : level.id === 2 ? 1.6 : 1.8;
        hierarchyPenalty += hp;
        t += hp * 0.5;
        events.push({
          time: t,
          x: level.gridCols * 0.5,
          y: lastField ? lastField.row + lastField.rowSpan + 1 : 12,
          action: "hesitate",
          thought: `Where is "${primary.label}"? Looking at the bottom...`,
          heatIntensity: 0.9
        });
        t += hp * 0.5;
        diagnostics.push(`Move "${primary.label}" below the form fields (Visual Hierarchy).`);
      }
      if (!primary.affordanceFixed) {
        affordancePenalty += 1.6;
        t += 1.6;
        events.push({
          time: t,
          x: pc.x,
          y: pc.y,
          action: "hesitate",
          widgetId: primary.id,
          thought: 'Wait, what does "?" mean?',
          heatIntensity: 0.85
        });
        diagnostics.push(`Use Affordance tool on "${primary.label}" to make its action obvious.`);
      }
      if (primary.contrastMode !== "high") {
        const cp = level.id === 1 ? 2.2 : level.id === 2 ? 1.2 : 3.4;
        contrastPenalty += cp;
        if (secondary && secondary.contrastMode === "confusing_rg") {
          const sc = centerOf(secondary);
          t += cp * 0.55;
          events.push({
            time: t,
            x: sc.x,
            y: sc.y,
            action: "misclick",
            widgetId: secondary.id,
            thought: "Wait\u2014which pill is Buy vs Cancel?!",
            heatIntensity: 0.95
          });
          t += cp * 0.45;
        } else {
          t += cp;
          events.push({
            time: t,
            x: pc.x - 0.8,
            y: pc.y,
            action: "hesitate",
            widgetId: primary.id,
            thought: "This button blends into the page!",
            heatIntensity: 0.85
          });
        }
        diagnostics.push(`Boost contrast on "${primary.label}" so it stands out clearly.`);
      }
      if (secondary && secondary.contrastMode !== "high") {
        const sp = 2.2;
        contrastPenalty += sp;
        const sc = centerOf(secondary);
        t += sp;
        events.push({
          time: t,
          x: sc.x,
          y: sc.y,
          action: "hesitate",
          widgetId: secondary.id,
          thought: "Cancel looks just like the Buy button!",
          heatIntensity: 0.85
        });
        diagnostics.push('Use Contrast tool on "Cancel" so it is visually distinct from the primary button.');
      }
      const minArea = level.idealPrimaryMinArea;
      if (area < minArea) {
        const fullPenalty = level.id === 1 ? 2.6 : 1.6;
        const fp = area < minArea * 0.55 ? fullPenalty : fullPenalty * 0.5;
        fittsPenalty += fp;
        t += fp * 0.5;
        events.push({
          time: t,
          x: pc.x + primary.colSpan * 0.55 + 0.4,
          y: pc.y + 0.35,
          action: "misclick",
          widgetId: primary.id,
          thought: "Oops! Missed\u2014button is way too small!",
          heatIntensity: 0.95
        });
        t += fp * 0.5;
        diagnostics.push(`Enlarge "${primary.label}" with Size + (Fitts's Law).`);
      }
      if (errorField) {
        const efc = centerOf(errorField);
        if (!errorField.feedbackEnabled) {
          const fp = level.id === 1 ? 2 : level.id === 2 ? 0.6 : 0.7;
          feedbackPenalty += fp;
          t += fp * 0.5;
          events.push({
            time: t,
            x: pc.x,
            y: pc.y,
            action: "error_stall",
            widgetId: primary.id,
            thought: "Nothing happened?! Did it freeze?",
            heatIntensity: 1
          });
          t += fp * 0.5;
          events.push({
            time: t,
            x: efc.x,
            y: efc.y,
            action: "hesitate",
            widgetId: errorField.id,
            thought: "Oh! I missed a required field!",
            heatIntensity: 0.75
          });
          diagnostics.push(`Enable Feedback on "${errorField.label}" to show inline red error text.`);
        } else {
          t += 0.35;
          events.push({
            time: t,
            x: efc.x,
            y: efc.y,
            action: "inline_error",
            widgetId: errorField.id,
            thought: "Instant red alert \u2014 fixed!",
            heatIntensity: 0.35
          });
        }
      }
      if (!primary.feedbackEnabled) {
        const bp = level.id === 1 ? 1 : level.id === 2 ? 0.6 : 0.7;
        feedbackPenalty += bp;
        t += bp;
        events.push({
          time: t,
          x: pc.x,
          y: pc.y,
          action: "hesitate",
          widgetId: primary.id,
          thought: "Wait... did my click register?",
          heatIntensity: 0.7
        });
        diagnostics.push(`Enable Feedback on "${primary.label}" for a clear click ripple pulse.`);
      }
      t += 0.55;
      events.push({
        time: t,
        x: pc.x,
        y: pc.y,
        action: "click_success",
        widgetId: primary.id,
        thought: primary.feedbackEnabled ? "Ripple confirmed! Effortless!" : "Finally worked!",
        heatIntensity: 0.3
      });
    }
    penalty = clutterPenalty + fittsPenalty + contrastPenalty + hierarchyPenalty + feedbackPenalty + affordancePenalty + tabPenalty;
    const totalTime = Math.round((baseEffort + penalty) * 10) / 10;
    const rawEnd = events.length > 0 ? events[events.length - 1].time : 1;
    const scale = rawEnd > 0 ? totalTime / rawEnd : 1;
    for (const ev of events) {
      ev.time = ev.time * scale;
    }
    const reductionPct = Math.max(
      0,
      Math.round((level.baselineTime - totalTime) / level.baselineTime * 100)
    );
    const passed = reductionPct >= level.targetReductionPct;
    return {
      totalTime,
      reductionPct,
      passed,
      events,
      diagnostics,
      scoreBreakdown: {
        clutter: clutterPenalty === 0 ? 100 : 0,
        fitts: fittsPenalty === 0 ? 100 : 40,
        contrast: contrastPenalty === 0 ? 100 : 0,
        hierarchy: hierarchyPenalty === 0 ? 100 : 0,
        feedback: feedbackPenalty === 0 ? 100 : 0,
        affordance: affordancePenalty === 0 ? 100 : 0,
        tabNav: tabPenalty === 0 ? 100 : 0
      }
    };
  }

  // src/main.ts
  var TOOL_META = {
    move: { label: "Move", icon: "\u2725", tip: "Drag elements to fix Visual Hierarchy" },
    resize: { label: "Size +", icon: "\u2922", tip: "Enlarge buttons (Fitts's Law)" },
    contrast: { label: "Contrast", icon: "\u25D0", tip: "Apply Colorblind-Safe High Contrast" },
    declutter: { label: "Declutter", icon: "\u2726", tip: "Remove distractions (Cognitive Load)" },
    feedback: { label: "Feedback", icon: "\u26A1", tip: "Add click ripples & red error alerts" },
    affordance: { label: "Affordance", icon: "\u{1F6AA}", tip: "Fix Norman Doors & cryptic icons" },
    tab: { label: "Tab Flow", icon: "\u21E5", tip: "Wire Keyboard Tab order (1 \u2192 2 \u2192 3)" }
  };
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highestLevelUnlocked: 1,
    completedLevels: [],
    bestReductions: {},
    seenConcepts: [],
    totalScore: 0
  };
  var UXStudioGame = class {
    canvas;
    renderer;
    audio;
    save = structuredClone(DEFAULT_SAVE);
    screen = "title";
    levelIndex = 0;
    level = LEVELS[0];
    widgets = cloneLevelWidgets(LEVELS[0]);
    activeTool = "move";
    colorblindLens = false;
    paused = false;
    // Tutorial state (Level 1)
    tutorialStep = 0;
    hasRunInitialTest = false;
    // Pointer & Drag state
    hoveredWidgetId = null;
    selectedWidgetId = null;
    draggingWidgetId = null;
    dragOffsetCol = 0;
    dragOffsetRow = 0;
    dragCol = 0;
    dragRow = 0;
    pointerIsCoarse = false;
    // Simulation playback state
    simRunning = false;
    simActive = false;
    simElapsed = 0;
    simPlan = null;
    simEventIndex = 0;
    simCursorX = 6;
    simCursorY = 2;
    simThought = "";
    currentTimeDisplay = 18.4;
    currentReductionPct = 0;
    tabCounter = 1;
    // Visual effects
    heatmap = [];
    ripples = [];
    particles = [];
    clock = 0;
    lastRafTime = 0;
    // DOM refs
    uiLayer;
    titleOverlay;
    modalOverlay;
    modalContent;
    toolBar;
    btnRunTest;
    btnCbLens;
    btnMute;
    mentorBanner;
    mentorTag;
    mentorMsg;
    hudLevelBadge;
    hudLevelTitle;
    hudBaseline;
    hudCurrent;
    hudReduction;
    hudGoalBar;
    constructor() {
      this.canvas = document.getElementById("studio-canvas");
      this.renderer = new StudioRenderer(this.canvas);
      this.audio = new StudioAudio();
      this.pointerIsCoarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.bindDOM();
      this.bindEvents();
      this.exposeWindowGame();
      this.initAsync();
    }
    bindDOM() {
      this.uiLayer = document.getElementById("ui-layer");
      this.titleOverlay = document.getElementById("title-overlay");
      this.modalOverlay = document.getElementById("modal-overlay");
      this.modalContent = document.getElementById("modal-content");
      this.toolBar = document.getElementById("tool-bar");
      this.btnRunTest = document.getElementById("btn-run-test");
      this.btnCbLens = document.getElementById("btn-cb-lens");
      this.btnMute = document.getElementById("btn-mute");
      this.mentorBanner = document.getElementById("mentor-banner");
      this.mentorTag = document.getElementById("mentor-tag");
      this.mentorMsg = document.getElementById("mentor-msg");
      this.hudLevelBadge = document.getElementById("hud-level-badge");
      this.hudLevelTitle = document.getElementById("hud-level-title");
      this.hudBaseline = document.getElementById("hud-baseline");
      this.hudCurrent = document.getElementById("hud-current");
      this.hudReduction = document.getElementById("hud-reduction");
      this.hudGoalBar = document.getElementById("hud-goal-bar");
    }
    async initAsync() {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      this.renderer.resize(this.level.gridCols, this.level.gridRows);
      const loaded = await loadState("ux_studio_save", DEFAULT_SAVE);
      if (loaded && typeof loaded === "object") {
        this.save = {
          ...structuredClone(DEFAULT_SAVE),
          ...loaded,
          completedLevels: Array.isArray(loaded.completedLevels) ? loaded.completedLevels : [],
          seenConcepts: Array.isArray(loaded.seenConcepts) ? loaded.seenConcepts : [],
          bestReductions: loaded.bestReductions && typeof loaded.bestReductions === "object" ? loaded.bestReductions : {},
          totalScore: Number.isFinite(loaded.totalScore) ? loaded.totalScore : 0
        };
      }
      registerAutoSave(() => ({ ux_studio_save: this.save }), { intervalMs: 12e3 });
      this.updateMuteButton();
      this.lastRafTime = performance.now();
      requestAnimationFrame((now) => this.loop(now));
    }
    bindEvents() {
      window.addEventListener("resize", () => {
        this.renderer.resize(this.level.gridCols, this.level.gridRows);
      });
      const startBtn = document.getElementById("btn-start-game");
      startBtn.addEventListener("click", () => {
        this.audio.unlockAndStart();
        this.audio.play("upgrade");
        this.startGame(0);
      });
      this.btnRunTest.addEventListener("click", () => {
        this.audio.unlockAndStart();
        this.runSimulation();
      });
      this.btnCbLens.addEventListener("click", () => {
        this.audio.unlockAndStart();
        this.audio.play("click");
        this.colorblindLens = !this.colorblindLens;
        this.btnCbLens.classList.toggle("active", this.colorblindLens);
      });
      document.getElementById("btn-glossary").addEventListener("click", () => {
        this.audio.unlockAndStart();
        this.audio.play("click");
        this.showGlossaryModal();
      });
      document.getElementById("btn-reset").addEventListener("click", () => {
        this.audio.unlockAndStart();
        this.audio.play("declutter");
        this.loadLevel(this.levelIndex, false);
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.unlockAndStart();
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      this.canvas.addEventListener("pointerdown", (e) => this.onPointerDown(e));
      window.addEventListener("pointermove", (e) => this.onPointerMove(e));
      window.addEventListener("pointerup", () => this.onPointerUp());
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.audio.unlockAndStart();
          this.startGame(0);
          return;
        }
        if (!this.modalOverlay.classList.contains("hidden")) {
          if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
            const btn = this.modalContent.querySelector("button");
            if (btn) btn.click();
          }
          return;
        }
        if (this.screen !== "playing") return;
        if (e.key === " ") {
          e.preventDefault();
          this.runSimulation();
        } else if (e.key >= "1" && e.key <= "7") {
          const idx = parseInt(e.key, 10) - 1;
          if (idx < this.level.tools.length) {
            this.selectTool(this.level.tools[idx]);
          }
        }
      });
    }
    startGame(levelIdx) {
      this.screen = "playing";
      this.titleOverlay.classList.add("hidden");
      this.uiLayer.style.display = "flex";
      this.loadLevel(levelIdx, true);
    }
    loadLevel(levelIdx, showIntroConcept = true) {
      this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
      this.level = LEVELS[this.levelIndex];
      this.widgets = cloneLevelWidgets(this.level);
      this.renderer.resize(this.level.gridCols, this.level.gridRows);
      this.activeTool = this.level.tools[0];
      this.simRunning = false;
      this.simActive = false;
      this.simPlan = null;
      this.heatmap = [];
      this.ripples = [];
      this.particles = [];
      this.draggingWidgetId = null;
      this.selectedWidgetId = null;
      this.colorblindLens = false;
      this.tabCounter = 1;
      this.tutorialStep = 0;
      this.hasRunInitialTest = false;
      this.currentTimeDisplay = this.level.baselineTime;
      this.currentReductionPct = 0;
      this.btnCbLens.style.display = this.level.supportsColorblindLens ? "inline-flex" : "none";
      this.btnCbLens.classList.remove("active");
      this.rebuildToolbar();
      this.updateHud();
      this.updateMentorBanner();
      this.syncWindowGame();
      requestAnimationFrame(() => {
        this.renderer.resize(this.level.gridCols, this.level.gridRows);
      });
      if (showIntroConcept && !this.save.seenConcepts.includes(this.level.introConcept)) {
        this.showConceptModal(this.level.introConcept);
      }
    }
    rebuildToolbar() {
      this.toolBar.innerHTML = "";
      for (const toolId of this.level.tools) {
        const meta = TOOL_META[toolId];
        const btn = document.createElement("button");
        btn.className = "tool-btn";
        btn.dataset.tool = toolId;
        btn.title = meta.tip;
        btn.innerHTML = `<span class="tool-icon">${meta.icon}</span><span>${meta.label}</span>`;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStart();
          this.selectTool(toolId);
        });
        this.toolBar.appendChild(btn);
      }
      this.highlightActiveTool();
    }
    selectTool(tool) {
      if (!this.level.tools.includes(tool)) return;
      this.activeTool = tool;
      this.audio.play("click");
      this.highlightActiveTool();
      this.updateMentorBanner();
      this.syncWindowGame();
    }
    highlightActiveTool() {
      const tut = this.getActiveTutorialStep();
      const btns = this.toolBar.querySelectorAll(".tool-btn");
      btns.forEach((btn) => {
        const id = btn.dataset.tool;
        btn.classList.toggle("selected", id === this.activeTool);
        btn.classList.toggle("pulse-guide", Boolean(tut && tut.highlightTool === id && id !== this.activeTool));
      });
      this.btnRunTest.classList.toggle(
        "pulse-guide",
        Boolean(tut && tut.highlightTool === "run_test" && !this.simRunning)
      );
    }
    getActiveTutorialStep() {
      if (!this.level.tutorialSteps) return null;
      if (this.tutorialStep >= this.level.tutorialSteps.length) return null;
      return this.level.tutorialSteps[this.tutorialStep];
    }
    advanceTutorialIfReady() {
      if (!this.level.tutorialSteps) return;
      const steps = this.level.tutorialSteps;
      if (this.tutorialStep >= steps.length) return;
      const current = steps[this.tutorialStep];
      let done = false;
      if (current.id === "t_run_initial") {
        done = this.hasRunInitialTest;
      } else if (current.id === "t_declutter") {
        done = this.widgets.filter((w) => w.role === "distraction" && !w.removed).length === 0;
      } else if (current.id === "t_move") {
        const pay = this.widgets.find((w) => w.id === "l1_pay");
        const card = this.widgets.find((w) => w.id === "l1_card");
        done = Boolean(pay && card && pay.row >= card.row + card.rowSpan);
      } else if (current.id === "t_resize") {
        const pay = this.widgets.find((w) => w.id === "l1_pay");
        done = Boolean(pay && pay.colSpan * pay.rowSpan >= this.level.idealPrimaryMinArea);
      } else if (current.id === "t_contrast") {
        const pay = this.widgets.find((w) => w.id === "l1_pay");
        done = Boolean(pay && pay.contrastMode === "high");
      } else if (current.id === "t_feedback") {
        const pay = this.widgets.find((w) => w.id === "l1_pay");
        const card = this.widgets.find((w) => w.id === "l1_card");
        done = Boolean(pay?.feedbackEnabled && card?.feedbackEnabled);
      }
      if (done) {
        this.tutorialStep++;
        const next = this.getActiveTutorialStep();
        if (next?.conceptPopup && !this.save.seenConcepts.includes(next.conceptPopup)) {
          this.showConceptModal(next.conceptPopup);
        }
        this.highlightActiveTool();
        this.updateMentorBanner();
        this.syncWindowGame();
      }
    }
    updateMentorBanner() {
      const tut = this.getActiveTutorialStep();
      if (tut) {
        this.mentorTag.textContent = tut.tag;
        this.mentorMsg.textContent = this.pointerIsCoarse && tut.touchMessage ? tut.touchMessage : tut.message;
        return;
      }
      const plan = evaluateAndPlanSimulation(this.level, this.widgets);
      if (plan.diagnostics.length === 0) {
        this.mentorTag.textContent = "READY TO VERIFY";
        this.mentorMsg.textContent = 'Awesome UX redesign! Press "Run User Test" to verify the 70%+ speed boost!';
        this.btnRunTest.classList.add("pulse-guide");
      } else {
        this.mentorTag.textContent = `UX STUDIO TIP \u2022 ${this.level.taskDescription.toUpperCase()}`;
        this.mentorMsg.textContent = plan.diagnostics[0];
        this.btnRunTest.classList.remove("pulse-guide");
      }
    }
    updateHud() {
      this.hudLevelBadge.textContent = `LVL ${this.level.id}/${LEVELS.length}`;
      this.hudLevelTitle.textContent = this.level.title;
      this.hudBaseline.textContent = `${this.level.baselineTime.toFixed(1)}s`;
      this.hudCurrent.textContent = `${this.currentTimeDisplay.toFixed(1)}s`;
      if (this.simRunning) {
        this.hudReduction.textContent = "LIVE";
        this.hudReduction.className = "metric-val warn";
        this.hudCurrent.className = "metric-val warn";
        const prog = this.simPlan ? Math.min(100, Math.round(this.simElapsed / Math.max(0.1, this.simPlan.totalTime) * 100)) : 0;
        this.hudGoalBar.style.width = `${prog}%`;
        this.hudGoalBar.style.background = "linear-gradient(90deg, #38bdf8, #f59e0b)";
      } else {
        const pct = this.currentReductionPct;
        this.hudReduction.textContent = `-${pct}%`;
        this.hudReduction.className = "metric-val " + (pct >= 70 ? "good" : pct >= 35 ? "warn" : "bad");
        this.hudCurrent.className = "metric-val " + (pct >= 70 ? "good" : pct >= 35 ? "warn" : "bad");
        this.hudGoalBar.style.width = `${Math.min(100, Math.round(pct / 70 * 100))}%`;
        this.hudGoalBar.style.background = "linear-gradient(90deg, #f59e0b, #22c55e)";
      }
      this.btnRunTest.textContent = this.simRunning ? "\u23F3 Testing..." : "\u25B6 Run User Test";
      this.btnRunTest.classList.toggle("running", this.simRunning);
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "\u{1F507} Muted" : "\u{1F50A} Sound";
    }
    // =========================================================================
    // POINTER & TOOL INTERACTIONS
    // =========================================================================
    getWidgetAt(px, py) {
      const g = this.renderer.pxToGrid(px, py);
      for (let i = this.widgets.length - 1; i >= 0; i--) {
        const w = this.widgets[i];
        if (w.removed) continue;
        if (g.col >= w.col && g.col <= w.col + w.colSpan && g.row >= w.row && g.row <= w.row + w.rowSpan) {
          return w;
        }
      }
      return null;
    }
    onPointerDown(e) {
      if (this.screen !== "playing" || this.simRunning) return;
      if (!this.modalOverlay.classList.contains("hidden")) return;
      this.audio.unlockAndStart();
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const w = this.getWidgetAt(px, py);
      if (!w) {
        this.selectedWidgetId = null;
        return;
      }
      this.selectedWidgetId = w.id;
      if (this.activeTool === "move") {
        if (w.movable) {
          const g = this.renderer.pxToGrid(px, py);
          this.draggingWidgetId = w.id;
          this.dragOffsetCol = g.col - w.col;
          this.dragOffsetRow = g.row - w.row;
          this.dragCol = w.col;
          this.dragRow = w.row;
          this.audio.play("click", 1.1);
        } else {
          this.audio.play("error", 1.2);
        }
        return;
      }
      this.applyToolToWidget(this.activeTool, w, px, py);
    }
    onPointerMove(e) {
      if (this.screen !== "playing") return;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      if (this.draggingWidgetId) {
        const w = this.widgets.find((item) => item.id === this.draggingWidgetId);
        if (!w) return;
        const g = this.renderer.pxToGrid(px, py);
        const rawCol = Math.round(g.col - this.dragOffsetCol);
        const rawRow = Math.round(g.row - this.dragOffsetRow);
        this.dragCol = Math.max(0, Math.min(this.level.gridCols - w.colSpan, rawCol));
        this.dragRow = Math.max(3, Math.min(this.level.gridRows - w.rowSpan, rawRow));
        return;
      }
      const hovered = this.getWidgetAt(px, py);
      this.hoveredWidgetId = hovered ? hovered.id : null;
      this.canvas.style.cursor = hovered ? this.activeTool === "move" && hovered.movable ? "grab" : "pointer" : "default";
    }
    onPointerUp() {
      if (!this.draggingWidgetId) return;
      const w = this.widgets.find((item) => item.id === this.draggingWidgetId);
      if (w) {
        w.col = this.dragCol;
        w.row = this.dragRow;
        this.audio.play("snap");
        const p = this.renderer.gridToPx(w.col + w.colSpan * 0.5, w.row + w.rowSpan * 0.5);
        this.spawnParticles(p.x, p.y, "#38bdf8", 8);
        this.advanceTutorialIfReady();
        this.updateMentorBanner();
      }
      this.draggingWidgetId = null;
    }
    applyToolToWidget(tool, w, px, py) {
      let changed = false;
      if (tool === "declutter") {
        if (w.role === "distraction") {
          w.removed = true;
          changed = true;
          this.audio.play("declutter");
          this.spawnParticles(px, py, "#f59e0b", 18);
        } else {
          this.audio.play("error");
        }
      } else if (tool === "resize") {
        if (w.resizable) {
          const targetCols = w.maxColSpan ?? 8;
          const targetRows = w.maxRowSpan ?? 2;
          if (w.colSpan < targetCols || w.rowSpan < targetRows) {
            w.colSpan = targetCols;
            w.rowSpan = targetRows;
            if (w.col + w.colSpan > this.level.gridCols) {
              w.col = Math.max(1, this.level.gridCols - w.colSpan - 1);
            }
            if (w.row + w.rowSpan > this.level.gridRows) {
              w.row = this.level.gridRows - w.rowSpan;
            }
            changed = true;
            this.audio.play("upgrade");
            this.spawnParticles(px, py, "#38bdf8", 14);
          } else {
            this.audio.play("click");
          }
        } else {
          this.audio.play("error");
        }
      } else if (tool === "contrast") {
        if (w.contrastMode !== "high") {
          w.contrastMode = "high";
          changed = true;
          this.audio.play("upgrade", 1.08);
          this.spawnParticles(px, py, "#22c55e", 14);
        } else {
          this.audio.play("click");
        }
      } else if (tool === "feedback") {
        if (!w.feedbackEnabled) {
          w.feedbackEnabled = true;
          changed = true;
          this.audio.play("ripple");
          if (w.errorText) {
            w.errorPulseTimer = 1.6;
          } else {
            this.ripples.push({
              x: w.col + w.colSpan * 0.5,
              y: w.row + w.rowSpan * 0.5,
              progress: 0,
              color: "#38bdf8"
            });
          }
        } else {
          this.audio.play("click");
        }
      } else if (tool === "affordance") {
        if (!w.affordanceFixed) {
          w.affordanceFixed = true;
          changed = true;
          this.audio.play("upgrade", 1.15);
          this.spawnParticles(px, py, "#10b981", 16);
        } else {
          this.audio.play("click");
        }
      } else if (tool === "tab") {
        if (w.expectedTabOrder !== void 0) {
          if (w.tabOrder === null) {
            w.tabOrder = w.expectedTabOrder;
            w.focusGlowTimer = 1;
            changed = true;
            this.audio.play("snap", 0.95 + w.tabOrder * 0.12);
            this.spawnParticles(px, py, "#38bdf8", 10);
            if (!this.save.seenConcepts.includes("keyboard_nav")) {
              this.showConceptModal("keyboard_nav");
            }
          } else {
            this.audio.play("click");
          }
        } else {
          this.audio.play("error");
        }
      }
      if (changed) {
        this.advanceTutorialIfReady();
        this.updateMentorBanner();
        this.syncWindowGame();
      }
    }
    // =========================================================================
    // SIMULATION PLAYBACK
    // =========================================================================
    runSimulation() {
      if (this.simRunning) return;
      this.simPlan = evaluateAndPlanSimulation(this.level, this.widgets);
      this.simRunning = true;
      this.simActive = true;
      this.simElapsed = 0;
      this.simEventIndex = 0;
      this.heatmap = [];
      this.ripples = [];
      this.simCursorX = this.level.gridCols * 0.5;
      this.simCursorY = 2;
      this.simThought = "Testing interface...";
      this.currentTimeDisplay = 0;
      for (const w of this.widgets) {
        w.errorPulseTimer = 0;
        w.focusGlowTimer = 0;
      }
      this.audio.play("tick");
      this.updateHud();
      this.syncWindowGame();
    }
    stepSimulation(dt) {
      if (!this.simRunning || !this.simPlan) return;
      const speedMult = 2.8;
      this.simElapsed += dt * speedMult;
      this.currentTimeDisplay = Math.min(this.simPlan.totalTime, this.simElapsed);
      const events = this.simPlan.events;
      while (this.simEventIndex < events.length && events[this.simEventIndex].time <= this.simElapsed) {
        const ev = events[this.simEventIndex];
        this.simThought = ev.thought || "";
        this.heatmap.push({
          x: ev.x,
          y: ev.y,
          radius: 1.4 + ev.heatIntensity * 1.4,
          intensity: ev.heatIntensity,
          age: 0
        });
        const widget = ev.widgetId ? this.widgets.find((w) => w.id === ev.widgetId) : void 0;
        if (ev.action === "misclick" || ev.action === "error_stall" || ev.action === "distract") {
          this.audio.play("error", 1);
        } else if (ev.action === "inline_error" && widget) {
          widget.errorPulseTimer = 1.8;
          this.audio.play("error", 1.35);
        } else if (ev.action === "tab_jump" && widget) {
          widget.focusGlowTimer = 0.8;
          this.audio.play("tick", 1.3);
        } else if (ev.action === "click_success") {
          if (widget?.feedbackEnabled) {
            this.ripples.push({
              x: ev.x,
              y: ev.y,
              progress: 0,
              color: "#22c55e"
            });
            this.audio.play("ripple");
          } else {
            this.audio.play("click");
          }
        } else {
          this.audio.play("tick", 0.9);
        }
        this.simEventIndex++;
      }
      const prevIdx = Math.max(0, this.simEventIndex - 1);
      const nextIdx = Math.min(events.length - 1, this.simEventIndex);
      const prevEv = events[prevIdx];
      const nextEv = events[nextIdx];
      if (prevEv && nextEv && nextEv.time > prevEv.time) {
        const frac = Math.max(0, Math.min(1, (this.simElapsed - prevEv.time) / (nextEv.time - prevEv.time)));
        const ease = frac * frac * (3 - 2 * frac);
        this.simCursorX = prevEv.x + (nextEv.x - prevEv.x) * ease;
        this.simCursorY = prevEv.y + (nextEv.y - prevEv.y) * ease;
      } else if (prevEv) {
        this.simCursorX = prevEv.x;
        this.simCursorY = prevEv.y;
      }
      this.updateHud();
      this.syncWindowGame();
      if (this.simElapsed >= this.simPlan.totalTime) {
        this.simRunning = false;
        this.currentTimeDisplay = this.simPlan.totalTime;
        this.currentReductionPct = this.simPlan.reductionPct;
        this.hasRunInitialTest = true;
        this.updateHud();
        this.advanceTutorialIfReady();
        this.updateMentorBanner();
        this.syncWindowGame();
        if (this.simPlan.passed) {
          this.onLevelPassed(this.simPlan);
        }
      }
    }
    onLevelPassed(plan) {
      this.audio.play("victory");
      const center = this.renderer.gridToPx(this.level.gridCols * 0.5, this.level.gridRows * 0.5);
      this.spawnParticles(center.x, center.y, "#22c55e", 28);
      this.spawnParticles(center.x, center.y, "#38bdf8", 22);
      if (!this.save.completedLevels.includes(this.level.id)) {
        this.save.completedLevels.push(this.level.id);
      }
      const prevBest = this.save.bestReductions[this.level.id] ?? 0;
      this.save.bestReductions[this.level.id] = Math.max(prevBest, plan.reductionPct);
      this.save.highestLevelUnlocked = Math.min(LEVELS.length, Math.max(this.save.highestLevelUnlocked, this.level.id + 1));
      this.save.totalScore += Math.round(plan.reductionPct * 15);
      saveState("ux_studio_save", this.save);
      this.showLevelClearModal(plan);
    }
    // =========================================================================
    // MODALS (CONCEPT DIALOGUE, LEVEL CLEAR, MASTERY, GLOSSARY)
    // =========================================================================
    showConceptModal(conceptId) {
      const c = CONCEPTS[conceptId];
      if (!c) return;
      if (!this.save.seenConcepts.includes(conceptId)) {
        this.save.seenConcepts.push(conceptId);
        saveState("ux_studio_save", this.save);
      }
      this.modalContent.innerHTML = `
      <div class="modal-header">
        <img src="assets/mentor_avatar.png" alt="UX Mentor" class="modal-avatar">
        <div>
          <div class="modal-kicker">NEW UX CONCEPT UNLOCKED</div>
          <h2 class="modal-title">${c.title}</h2>
        </div>
      </div>
      <p class="modal-body">${c.plainDefinition}</p>
      <div class="modal-callout">
        <strong>Real-World Example:</strong> ${c.realWorldExample}
      </div>
      <div class="modal-callout" style="border-left-color: #f59e0b;">
        <strong>Studio Tip:</strong> ${c.studioTip}
      </div>
      <div class="modal-actions">
        <button class="cta-primary" id="modal-ok-btn">Got It!</button>
      </div>
    `;
      this.modalOverlay.classList.remove("hidden");
      document.getElementById("modal-ok-btn").addEventListener("click", () => {
        this.audio.play("click");
        this.modalOverlay.classList.add("hidden");
      });
    }
    showLevelClearModal(plan) {
      const isFinal = this.levelIndex >= LEVELS.length - 1;
      const savedSec = (this.level.baselineTime - plan.totalTime).toFixed(1);
      this.modalContent.innerHTML = `
      <div class="modal-header">
        <img src="assets/mentor_avatar.png" alt="UX Mentor" class="modal-avatar">
        <div>
          <div class="modal-kicker" style="color:#22c55e;">${isFinal ? "UX STUDIO COMPLETE!" : `LEVEL ${this.level.id} CLEARED!`}</div>
          <h2 class="modal-title">${this.level.title}</h2>
        </div>
      </div>
      <div class="stats-grid">
        <div class="stat-tile">
          <div class="s-lbl">Before</div>
          <div class="s-val" style="color:#f87171;">${this.level.baselineTime.toFixed(1)}s</div>
        </div>
        <div class="stat-tile">
          <div class="s-lbl">After</div>
          <div class="s-val">${plan.totalTime.toFixed(1)}s</div>
        </div>
        <div class="stat-tile">
          <div class="s-lbl">Faster By</div>
          <div class="s-val">-${plan.reductionPct}%</div>
        </div>
      </div>
      <p class="modal-body">${this.level.winTakeaway}</p>
      <div class="modal-callout">
        <strong>Impact:</strong> You saved <strong>${savedSec} seconds</strong> per user\u2014imagine thousands of people using this screen every day!
      </div>
      <div class="modal-actions">
        <button class="cta-secondary" id="modal-replay-btn">Replay Level</button>
        <button class="cta-primary" id="modal-next-btn">${isFinal ? "View UX Mastery" : `Next: Level ${this.level.id + 1} \u2192`}</button>
      </div>
    `;
      this.modalOverlay.classList.remove("hidden");
      document.getElementById("modal-replay-btn").addEventListener("click", () => {
        this.audio.play("click");
        this.modalOverlay.classList.add("hidden");
        this.loadLevel(this.levelIndex, false);
      });
      document.getElementById("modal-next-btn").addEventListener("click", () => {
        this.audio.play("upgrade");
        this.modalOverlay.classList.add("hidden");
        if (isFinal) {
          this.showMasteryModal();
        } else {
          this.loadLevel(this.levelIndex + 1, true);
        }
      });
    }
    showMasteryModal() {
      this.screen = "gameover";
      this.syncWindowGame();
      this.modalContent.innerHTML = `
      <div class="modal-header">
        <img src="assets/mentor_avatar.png" alt="UX Mentor" class="modal-avatar">
        <div>
          <div class="modal-kicker" style="color:#38bdf8;">CERTIFIED UX INTERACTION DESIGNER</div>
          <h2 class="modal-title">All 3 Interfaces Fixed!</h2>
        </div>
      </div>
      <p class="modal-body">
        Amazing work! You transformed a cluttered store checkout, a frustrating Norman Door kiosk, and a low-contrast transit app into fast, accessible tools for everyone.
      </p>
      <div class="modal-callout">
        <strong>Total Studio Score:</strong> ${this.save.totalScore} pts &nbsp;\u2022&nbsp; <strong>Levels Mastered:</strong> ${this.save.completedLevels.length}/${LEVELS.length}
      </div>
      <div class="modal-actions">
        <button class="cta-secondary" id="modal-glossary-end">Open UX Glossary</button>
        <button class="cta-primary" id="modal-play-again">Play Again from Level 1</button>
      </div>
    `;
      this.modalOverlay.classList.remove("hidden");
      document.getElementById("modal-glossary-end").addEventListener("click", () => {
        this.audio.play("click");
        this.showGlossaryModal();
      });
      document.getElementById("modal-play-again").addEventListener("click", () => {
        this.audio.play("upgrade");
        this.modalOverlay.classList.add("hidden");
        this.screen = "playing";
        this.loadLevel(0, false);
      });
    }
    showGlossaryModal() {
      const itemsHtml = Object.values(CONCEPTS).map(
        (c) => `
        <div class="glossary-item">
          <h4>${c.title}</h4>
          <p>${c.plainDefinition}</p>
        </div>
      `
      ).join("");
      this.modalContent.innerHTML = `
      <div class="modal-header">
        <img src="assets/mentor_avatar.png" alt="UX Mentor" class="modal-avatar">
        <div>
          <div class="modal-kicker">K\u201312 &amp; FAMILY FIELD GUIDE</div>
          <h2 class="modal-title">UX &amp; HCI Glossary</h2>
        </div>
      </div>
      <div class="glossary-list">${itemsHtml}</div>
      <div class="modal-actions">
        <button class="cta-primary" id="modal-close-glossary">Back to Studio</button>
      </div>
    `;
      this.modalOverlay.classList.remove("hidden");
      document.getElementById("modal-close-glossary").addEventListener("click", () => {
        this.audio.play("click");
        this.modalOverlay.classList.add("hidden");
      });
    }
    // =========================================================================
    // EFFECTS & GAME LOOP
    // =========================================================================
    spawnParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          size: 2.5 + Math.random() * 3,
          color
        });
      }
    }
    update(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      this.clock += clampedDt;
      if (this.simRunning) {
        this.stepSimulation(clampedDt);
      }
      for (const w of this.widgets) {
        if ((w.errorPulseTimer ?? 0) > 0) w.errorPulseTimer = Math.max(0, (w.errorPulseTimer ?? 0) - clampedDt);
        if ((w.focusGlowTimer ?? 0) > 0) w.focusGlowTimer = Math.max(0, (w.focusGlowTimer ?? 0) - clampedDt);
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        this.ripples[i].progress += clampedDt * 1.45;
        if (this.ripples[i].progress >= 1) {
          this.ripples.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= clampedDt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }
      const tut = this.getActiveTutorialStep();
      this.renderer.render({
        screen: this.screen,
        level: this.level,
        widgets: this.widgets,
        activeTool: this.activeTool,
        selectedWidgetId: this.selectedWidgetId,
        hoveredWidgetId: this.hoveredWidgetId,
        highlightWidgetId: tut?.highlightWidgetId ?? null,
        draggingWidgetId: this.draggingWidgetId,
        dragCol: this.dragCol,
        dragRow: this.dragRow,
        colorblindLens: this.colorblindLens,
        simRunning: this.simRunning,
        simCursorX: this.simCursorX,
        simCursorY: this.simCursorY,
        simThought: this.simThought,
        simActive: this.simActive,
        heatmap: this.heatmap,
        ripples: this.ripples,
        particles: this.particles,
        time: this.clock
      });
    }
    loop(now) {
      const dt = (now - this.lastRafTime) / 1e3;
      this.lastRafTime = now;
      this.update(dt);
      requestAnimationFrame((t) => this.loop(t));
    }
    syncWindowGame() {
      if (!window.game) return;
      window.game.state = {
        screen: this.screen,
        score: this.save.totalScore,
        lives: 3,
        level: this.level.id,
        baselineTime: this.level.baselineTime,
        currentTime: this.currentTimeDisplay,
        reductionPct: this.currentReductionPct,
        simRunning: this.simRunning,
        activeTool: this.activeTool,
        tutorialStep: this.tutorialStep,
        player: { x: Math.round(this.simCursorX * 10) / 10, y: Math.round(this.simCursorY * 10) / 10 }
      };
    }
    exposeWindowGame() {
      window.game = {
        state: {
          screen: this.screen,
          score: 0,
          lives: 3,
          level: 1,
          baselineTime: this.level.baselineTime,
          currentTime: this.level.baselineTime,
          reductionPct: 0,
          simRunning: false,
          activeTool: this.activeTool,
          tutorialStep: 0,
          player: { x: 6, y: 2 }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.update(dt);
          }
          this.syncWindowGame();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        runTest: () => {
          this.runSimulation();
        },
        selectTool: (tool) => {
          this.selectTool(tool);
        },
        loadLevel: (levelId) => {
          this.loadLevel(levelId - 1, false);
        }
      };
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new UXStudioGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY29uY2VwdHMudHMiLCAiLi4vc3JjL2xldmVscy50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgU0ZYX1RSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL3N0dWRpb19iZ20ubXAzJyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gIHNuYXA6ICdhc3NldHMvYXVkaW8vc2Z4X3NuYXAud2F2JyxcbiAgZGVjbHV0dGVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9kZWNsdXR0ZXIud2F2JyxcbiAgdXBncmFkZTogJ2Fzc2V0cy9hdWRpby9zZnhfdXBncmFkZS53YXYnLFxuICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF90aWNrLndhdicsXG4gIGVycm9yOiAnYXNzZXRzL2F1ZGlvL3NmeF9lcnJvci53YXYnLFxuICByaXBwbGU6ICdhc3NldHMvYXVkaW8vc2Z4X3JpcHBsZS53YXYnLFxuICB2aWN0b3J5OiAnYXNzZXRzL2F1ZGlvL3NmeF92aWN0b3J5LndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgU3R1ZGlvQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICd1eF9mcmljdGlvbl9maXhlcl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHVubG9ja0FuZFN0YXJ0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZChTRlhfVFJBQ0tTKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5KG5hbWU6IGtleW9mIHR5cGVvZiBTRlhfVFJBQ0tTLCByYXRlID0gMS4wKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KG5hbWUsIHsgcmF0ZSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IENvbmNlcHREZWYgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8c3RyaW5nLCBDb25jZXB0RGVmPiA9IHtcbiAgdmlzdWFsX2hpZXJhcmNoeToge1xuICAgIGlkOiAndmlzdWFsX2hpZXJhcmNoeScsXG4gICAgdGl0bGU6ICdWaXN1YWwgSGllcmFyY2h5JyxcbiAgICB0YWdsaW5lOiAnR3VpZGUgdGhlIGV5ZSBmcm9tIGZpcnN0IHN0ZXAgdG8gbGFzdCBzdGVwLicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1Zpc3VhbCBoaWVyYXJjaHkgbWVhbnMgYXJyYW5naW5nIHRoaW5ncyBvbiBhIHNjcmVlbiBpbiBhIGNsZWFyIG9yZGVyIG9mIGltcG9ydGFuY2UuIE91ciBleWVzIG5hdHVyYWxseSByZWFkIGZyb20gdG9wIHRvIGJvdHRvbSwgc28gdGhlIG1haW4gYWN0aW9uIGJ1dHRvbiBiZWxvbmdzIHJpZ2h0IGJlbG93IHRoZSBmb3JtIGZpZWxkc1x1MjAxNG5vdCBoaWRkZW4gaW4gYSBjb3JuZXIhJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0xpa2UgYSB3ZWxsLXdyaXR0ZW4gcmVjaXBlOiBpbmdyZWRpZW50cyBjb21lIGZpcnN0LCBzdGVwcyBjb21lIG5leHQsIGFuZCBcIlNlcnZlIVwiIGlzIGF0IHRoZSBib3R0b20uJyxcbiAgICBzdHVkaW9UaXA6XG4gICAgICAnVXNlIHRoZSBNb3ZlIHRvb2wgdG8gZHJhZyBidXR0b25zIGludG8gYSBuYXR1cmFsIHRvcC10by1ib3R0b20gZmxvdy4nXG4gIH0sXG4gIGZpdHRzX2xhdzoge1xuICAgIGlkOiAnZml0dHNfbGF3JyxcbiAgICB0aXRsZTogXCJGaXR0cydzIExhd1wiLFxuICAgIHRhZ2xpbmU6ICdCaWdnZXIgYW5kIGNsb3NlciBidXR0b25zIGFyZSBtdWNoIGZhc3RlciB0byBjbGljayEnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgIFwiRml0dHMncyBMYXcgaXMgYSBmYW1vdXMgcnVsZSBpbiBodW1hbi1jb21wdXRlciBpbnRlcmFjdGlvbjogdGhlIHNtYWxsZXIgb3IgZmFydGhlciBhd2F5IGEgYnV0dG9uIGlzLCB0aGUgbG9uZ2VyIGl0IHRha2VzIHRvIGFpbSBhbmQgY2xpY2sgaXRcdTIwMTRhbmQgdGhlIG1vcmUgbGlrZWx5IHlvdSBhcmUgdG8gbWlzcyFcIixcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ1RoYXQgaXMgd2h5IGNhciBicmFrZSBwZWRhbHMgYXJlIGh1Z2UgYW5kIHJpZ2h0IG5leHQgdG8geW91ciBmb290LCB3aGlsZSB0aGUgaGF6YXJkLWxpZ2h0IGJ1dHRvbiBpcyBzbWFsbGVyIGFuZCBvdXQgb2YgdGhlIHdheS4nLFxuICAgIHN0dWRpb1RpcDpcbiAgICAgICdVc2UgdGhlIFNpemUgKyB0b29sIHRvIGVubGFyZ2UgdGhlIG1haW4gYWN0aW9uIGJ1dHRvbiBzbyB0aHVtYnMgYW5kIGN1cnNvcnMgaGl0IGl0IGVmZm9ydGxlc3NseS4nXG4gIH0sXG4gIGZlZWRiYWNrX2xvb3A6IHtcbiAgICBpZDogJ2ZlZWRiYWNrX2xvb3AnLFxuICAgIHRpdGxlOiAnRmVlZGJhY2sgTG9vcHMnLFxuICAgIHRhZ2xpbmU6ICdBbHdheXMgdGVsbCB0aGUgdXNlciB3aGF0IGp1c3QgaGFwcGVuZWRcdTIwMTRvciB3aGF0IHRvIGZpeC4nLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIGZlZWRiYWNrIGxvb3AgaXMgdGhlIHNjcmVlbiBhbnN3ZXJpbmcgYmFjayByaWdodCBhd2F5LiBBIHN1YnRsZSByaXBwbGUgcHVsc2UgY29uZmlybXMgYSBidXR0b24gcHJlc3Mgd29ya2VkLCBhbmQgYSBnbG93aW5nIHJlZCBib3JkZXIgd2l0aCBwbGFpbiBlcnJvciB0ZXh0IHRlbGxzIHlvdSBpbW1lZGlhdGVseSBpZiBhIGJveCB3YXMgbGVmdCBibGFuay4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnQW4gZWxldmF0b3IgYnV0dG9uIGxpZ2h0cyB1cCB3aGVuIHlvdSBwcmVzcyBpdCBzbyB5b3Uga25vdyBpdCBoZWFyZCB5b3VcdTIwMTR5b3UgZG8gbm90IGhhdmUgdG8ga2VlcCBtYXNoaW5nIGl0IScsXG4gICAgc3R1ZGlvVGlwOlxuICAgICAgJ1VzZSB0aGUgRmVlZGJhY2sgdG9vbCBvbiBmb3JtIGZpZWxkcyBhbmQgcHJpbWFyeSBidXR0b25zIHRvIGFkZCBpbmxpbmUgZXJyb3IgaGlnaGxpZ2h0cyBhbmQgY2xpY2sgcmlwcGxlcy4nXG4gIH0sXG4gIGFmZm9yZGFuY2U6IHtcbiAgICBpZDogJ2FmZm9yZGFuY2UnLFxuICAgIHRpdGxlOiAnQWZmb3JkYW5jZXMgJiBcIk5vcm1hbiBEb29yc1wiJyxcbiAgICB0YWdsaW5lOiAnQW4gb2JqZWN0XHUyMDE5cyBzaGFwZSBzaG91bGQgc2hvdyB5b3UgaG93IHRvIHVzZSBpdCB3aXRob3V0IGEgbWFudWFsLicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0FuIGFmZm9yZGFuY2UgaXMgYSB2aXN1YWwgY2x1ZSB0aGF0IHNob3dzIHdoYXQgYW4gb2JqZWN0IGNhbiBkby4gQSBcIk5vcm1hbiBEb29yXCIgKG5hbWVkIGFmdGVyIFVYIHBpb25lZXIgRG9uIE5vcm1hbikgaGFzIGEgcHVsbC1oYW5kbGUgb24gYSBQVVNILW9ubHkgZG9vciwgdHJpY2tpbmcgZXZlcnlvbmUgd2hvIHdhbGtzIHVwIHRvIGl0IScsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdBIGZsYXQgbWV0YWwgcGxhdGUgc2lnbmFscyBcIlBVU0hcIiwgd2hpbGUgYSBncmFiIGhhbmRsZSBzaWduYWxzIFwiUFVMTFwiLiBHb29kIGJ1dHRvbnMgbG9vayBwcmVzc2FibGUgYW5kIGNsZWFybHkgc3RhdGUgd2hhdCB0aGV5IGRvLicsXG4gICAgc3R1ZGlvVGlwOlxuICAgICAgJ1VzZSB0aGUgQWZmb3JkYW5jZSB0b29sIHRvIHJlcGxhY2UgbWlzbGVhZGluZyBoYW5kbGVzIG9yIGNyeXB0aWMgaWNvbnMgd2l0aCBjbGVhciBwdXNoLXBsYXRlcyBhbmQgbGFiZWxzLidcbiAgfSxcbiAgY29nbml0aXZlX2xvYWQ6IHtcbiAgICBpZDogJ2NvZ25pdGl2ZV9sb2FkJyxcbiAgICB0aXRsZTogJ0NvZ25pdGl2ZSBMb2FkJyxcbiAgICB0YWdsaW5lOiAnVG9vIG11Y2ggY2x1dHRlciBzbG93cyBkb3duIHRoZSBodW1hbiBicmFpbi4nLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdDb2duaXRpdmUgbG9hZCBpcyB0aGUgbWVudGFsIGVmZm9ydCBuZWVkZWQgdG8gZmlndXJlIG91dCBhIHNjcmVlbi4gRmxhc2hpbmcgYWRzLCBkdXBsaWNhdGUgYmFubmVycywgYW5kIGNyb3dkZWQgcG9wLXVwcyBjb21wZXRlIGZvciBhdHRlbnRpb24gYW5kIG1ha2Ugc2ltcGxlIHRhc2tzIGZlZWwgZXhoYXVzdGluZy4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnVHJ5aW5nIHRvIGZpbmQgeW91ciBrZXlzIG9uIGEgY2xlYW4gZGVzayB0YWtlcyAxIHNlY29uZDsgZmluZGluZyB0aGVtIG9uIGEgbWVzc3kgcGlsZSBvZiBwYXBlcnMgdGFrZXMgMjAgc2Vjb25kcy4nLFxuICAgIHN0dWRpb1RpcDpcbiAgICAgICdVc2UgdGhlIERlY2x1dHRlciB0b29sIHRvIHN3ZWVwIGF3YXkgZGlzdHJhY3RpbmcgYmFubmVycyBhbmQgcG9wLXVwcy4nXG4gIH0sXG4gIGNvbG9yYmxpbmRfY29udHJhc3Q6IHtcbiAgICBpZDogJ2NvbG9yYmxpbmRfY29udHJhc3QnLFxuICAgIHRpdGxlOiAnQ29sb3JibGluZC1TYWZlIENvbnRyYXN0JyxcbiAgICB0YWdsaW5lOiAnTmV2ZXIgcmVseSBvbiByZWQgdnMuIGdyZWVuIGFsb25lXHUyMDE0dXNlIHN0cm9uZyBjb250cmFzdCBhbmQgY2xlYXIgbGFiZWxzLicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0Fib3V0IDEgaW4gMTIgYm95cyBhbmQgMSBpbiAyMDAgZ2lybHMgaGF2ZSByZWQtZ3JlZW4gY29sb3IgdmlzaW9uIGRlZmljaWVuY3kuIFBhbGUgZ3JheSB0ZXh0IG9yIG1hdGNoaW5nIHJlZC9ncmVlbiBidXR0b25zIGNhbiBiZWNvbWUgdW5yZWFkYWJsZSBvciBsb29rIGlkZW50aWNhbCEgSGlnaCBjb250cmFzdCArIGRpc3RpbmN0IHNoYXBlcy9pY29ucyBoZWxwIGV2ZXJ5b25lLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdUcmFmZmljIGxpZ2h0cyBhbHdheXMgcHV0IFJlZCBhdCB0aGUgdG9wIGFuZCBHcmVlbiBhdCB0aGUgYm90dG9tIHNvIGRyaXZlcnMgZG8gbm90IGhhdmUgdG8gcmVseSBvbiBjb2xvciBhbG9uZS4nLFxuICAgIHN0dWRpb1RpcDpcbiAgICAgICdUb2dnbGUgXCJDb2xvcmJsaW5kIFZpZXdcIiBpbiB0aGUgdG9wIGJhciB0byBzZWUgdGhlIHByb2JsZW0sIHRoZW4gdXNlIHRoZSBDb250cmFzdCB0b29sIHRvIGFwcGx5IGEgV0NBRy1zYWZlIHBhbGV0dGUhJ1xuICB9LFxuICBrZXlib2FyZF9uYXY6IHtcbiAgICBpZDogJ2tleWJvYXJkX25hdicsXG4gICAgdGl0bGU6ICdLZXlib2FyZCBOYXZpZ2F0aW9uIChUYWIgRmxvdyknLFxuICAgIHRhZ2xpbmU6ICdHcmVhdCBpbnRlcmZhY2VzIHdvcmsgc21vb3RobHkgd2l0aG91dCBldmVuIHRvdWNoaW5nIGEgbW91c2UuJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnTWFueSBwZW9wbGVcdTIwMTRpbmNsdWRpbmcgcG93ZXIgdXNlcnMsIHNjcmVlbi1yZWFkZXIgdXNlcnMsIGFuZCBwZW9wbGUgd2l0aCBtb3RvciBkaXNhYmlsaXRpZXNcdTIwMTRuYXZpZ2F0ZSBhcHBzIGJ5IHByZXNzaW5nIHRoZSBUYWIga2V5LiBTZXR0aW5nIGEgbG9naWNhbCAxIFx1MjE5MiAyIFx1MjE5MiAzIFRhYiBvcmRlciBsZXRzIHVzZXJzIHppcCB0aHJvdWdoIGEgZm9ybSBjbGVhbmx5LicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdQcmVzc2luZyBUYWIgdG8ganVtcCBzdHJhaWdodCBmcm9tIFVzZXJuYW1lIHRvIFBhc3N3b3JkIHRvIFNpZ24gSW4gd2l0aG91dCBsaWZ0aW5nIHlvdXIgaGFuZHMgb2ZmIHRoZSBrZXlib2FyZC4nLFxuICAgIHN0dWRpb1RpcDpcbiAgICAgICdVc2UgdGhlIFRhYiBGbG93IHRvb2wgdG8gdGFwIGludGVyYWN0aXZlIGZpZWxkcyBhbmQgYnV0dG9ucyBpbiB0b3AtdG8tYm90dG9tIG9yZGVyICgxIFx1MjE5MiAyIFx1MjE5MiAzKS4nXG4gIH1cbn07XG4iLCAiaW1wb3J0IHsgTGV2ZWxEZWYsIFdpZGdldCB9IGZyb20gJy4vdHlwZXMnO1xuXG5mdW5jdGlvbiBtYWtlV2lkZ2V0KHBhcnRpYWw6IFBhcnRpYWw8V2lkZ2V0PiAmIFBpY2s8V2lkZ2V0LCAnaWQnIHwgJ3R5cGUnIHwgJ3JvbGUnIHwgJ2xhYmVsJyB8ICdjb2wnIHwgJ3JvdycgfCAnY29sU3BhbicgfCAncm93U3Bhbic+KTogV2lkZ2V0IHtcbiAgcmV0dXJuIHtcbiAgICBtb3ZhYmxlOiBmYWxzZSxcbiAgICByZXNpemFibGU6IGZhbHNlLFxuICAgIGNvbnRyYXN0TW9kZTogJ2hpZ2gnLFxuICAgIGZlZWRiYWNrRW5hYmxlZDogdHJ1ZSxcbiAgICBhZmZvcmRhbmNlRml4ZWQ6IHRydWUsXG4gICAgdGFiT3JkZXI6IG51bGwsXG4gICAgcmVtb3ZlZDogZmFsc2UsXG4gICAgLi4ucGFydGlhbCxcbiAgfTtcbn1cblxuZXhwb3J0IGNvbnN0IExFVkVMUzogTGV2ZWxEZWZbXSA9IFtcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBMRVZFTCAxOiBDTFVUVEVSRUQgU1RPUkUgQ0hFQ0tPVVRcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6IDEsXG4gICAgdGl0bGU6ICdDbHV0dGVyZWQgU3RvcmUgQ2hlY2tvdXQnLFxuICAgIGRldmljZVRpdGxlOiAnU2hvcFF1aWNrIENoZWNrb3V0IFx1MjAxNCB2MS4wJyxcbiAgICBzY2VuYXJpbzogJ0N1c3RvbWVycyBhcmUgYWJhbmRvbmluZyB0aGVpciBjYXJ0cyBiZWNhdXNlIHRoZSBwYXltZW50IHBhZ2UgaXMgY2x1dHRlcmVkLCB0aW55LCBhbmQgZ2l2ZXMgemVybyBmZWVkYmFjay4nLFxuICAgIHRhc2tEZXNjcmlwdGlvbjogJ0VudGVyIENhcmQgTnVtYmVyICYgQ2xpY2sgXCJQYXkgTm93XCInLFxuICAgIGJhc2VsaW5lVGltZTogMTguNCxcbiAgICB0YXJnZXRSZWR1Y3Rpb25QY3Q6IDcwLFxuICAgIGdyaWRDb2xzOiAxMixcbiAgICBncmlkUm93czogMTYsXG4gICAgdG9vbHM6IFsnbW92ZScsICdyZXNpemUnLCAnY29udHJhc3QnLCAnZGVjbHV0dGVyJywgJ2ZlZWRiYWNrJ10sXG4gICAgaW50cm9Db25jZXB0OiAndmlzdWFsX2hpZXJhcmNoeScsXG4gICAgZXh0cmFDb25jZXB0czogWydmaXR0c19sYXcnLCAnZmVlZGJhY2tfbG9vcCcsICdjb2duaXRpdmVfbG9hZCddLFxuICAgIGlkZWFsUHJpbWFyeU1pblJvdzogMTAsXG4gICAgaWRlYWxQcmltYXJ5TWF4Um93OiAxNCxcbiAgICBpZGVhbFByaW1hcnlNaW5BcmVhOiAxNCwgLy8gZS5nLiwgOHgyID0gMTZcbiAgICB3aW5UYWtlYXdheTpcbiAgICAgICdCeSBjbGVhcmluZyBjbHV0dGVyLCBwbGFjaW5nIGEgbGFyZ2UgaGlnaC1jb250cmFzdCBcIlBheSBOb3dcIiBidXR0b24gYmVsb3cgdGhlIGZvcm0sIGFuZCBhZGRpbmcgaW5zdGFudCBlcnJvciAmIHJpcHBsZSBmZWVkYmFjaywgc2hvcHBlcnMgY2hlY2sgb3V0IG92ZXIgNzAlIGZhc3RlciEnLFxuICAgIHR1dG9yaWFsU3RlcHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0X3J1bl9pbml0aWFsJyxcbiAgICAgICAgdGFnOiAnU1RFUCAxIE9GIDYgXHUyMDIyIE9CU0VSVkUgRlJJQ1RJT04nLFxuICAgICAgICBtZXNzYWdlOiAnRmlyc3QsIHByZXNzIFwiUnVuIFVzZXIgVGVzdFwiIHRvIHdhdGNoIGEgcmVhbCBzaG9wcGVyIHN0cnVnZ2xlIG9uIHRoaXMgY2hlY2tvdXQgc2NyZWVuLiBOb3RpY2Ugd2hlcmUgdGhlIGdsb3dpbmcgcmVkIGhlYXRtYXAgYnVpbGRzIHVwIScsXG4gICAgICAgIGhpZ2hsaWdodFRvb2w6ICdydW5fdGVzdCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3RfZGVjbHV0dGVyJyxcbiAgICAgICAgdGFnOiAnU1RFUCAyIE9GIDYgXHUyMDIyIFJFRFVDRSBDT0dOSVRJVkUgTE9BRCcsXG4gICAgICAgIG1lc3NhZ2U6ICdUaG9zZSBmbGFzaGluZyBwcm9tbyBiYW5uZXJzIGRpc3RyYWN0ZWQgdGhlIHNob3BwZXIhIFNlbGVjdCB0aGUgRGVjbHV0dGVyIHRvb2wgYW5kIGNsaWNrIGJvdGggYmxpbmtpbmcgcHJvbW8gYmFubmVycyB0byByZW1vdmUgdGhlbS4nLFxuICAgICAgICB0b3VjaE1lc3NhZ2U6ICdUaG9zZSBmbGFzaGluZyBwcm9tbyBiYW5uZXJzIGRpc3RyYWN0ZWQgdGhlIHNob3BwZXIhIFRhcCB0aGUgRGVjbHV0dGVyIHRvb2wsIHRoZW4gdGFwIGJvdGggYmxpbmtpbmcgcHJvbW8gYmFubmVycy4nLFxuICAgICAgICBoaWdobGlnaHRUb29sOiAnZGVjbHV0dGVyJyxcbiAgICAgICAgaGlnaGxpZ2h0V2lkZ2V0SWQ6ICdsMV9hZDEnLFxuICAgICAgICBjb25jZXB0UG9wdXA6ICdjb2duaXRpdmVfbG9hZCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3RfbW92ZScsXG4gICAgICAgIHRhZzogJ1NURVAgMyBPRiA2IFx1MjAyMiBWSVNVQUwgSElFUkFSQ0hZJyxcbiAgICAgICAgbWVzc2FnZTogJ1RoZSBcIlBheSBOb3dcIiBidXR0b24gaXMgc3R1Y2sgaW4gdGhlIHRvcCBjb3JuZXIhIFNlbGVjdCBNb3ZlIGFuZCBkcmFnIFwiUGF5IE5vd1wiIGRvd24gYmVsb3cgdGhlIENhcmQgTnVtYmVyIGZpZWxkLicsXG4gICAgICAgIHRvdWNoTWVzc2FnZTogJ1RoZSBcIlBheSBOb3dcIiBidXR0b24gaXMgc3R1Y2sgaW4gdGhlIHRvcCBjb3JuZXIhIFNlbGVjdCBNb3ZlIGFuZCBkcmFnIFwiUGF5IE5vd1wiIGRvd24gYmVsb3cgdGhlIENhcmQgTnVtYmVyIGZpZWxkLicsXG4gICAgICAgIGhpZ2hsaWdodFRvb2w6ICdtb3ZlJyxcbiAgICAgICAgaGlnaGxpZ2h0V2lkZ2V0SWQ6ICdsMV9wYXknLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0X3Jlc2l6ZScsXG4gICAgICAgIHRhZzogJ1NURVAgNCBPRiA2IFx1MjAyMiBGSVRUU1xcJ1MgTEFXJyxcbiAgICAgICAgbWVzc2FnZTogJ1RoZSBzaG9wcGVyIGtlcHQgbWlzY2xpY2tpbmcgXCJQYXkgTm93XCIgYmVjYXVzZSBpdCBpcyB0aW55ISBTZWxlY3QgU2l6ZSArIGFuZCBjbGljayBcIlBheSBOb3dcIiB0byBtYWtlIGl0IGxhcmdlIGFuZCBlYXN5IHRvIGhpdC4nLFxuICAgICAgICB0b3VjaE1lc3NhZ2U6ICdUaGUgc2hvcHBlciBrZXB0IG1pc2NsaWNraW5nIFwiUGF5IE5vd1wiIGJlY2F1c2UgaXQgaXMgdGlueSEgVGFwIFNpemUgKywgdGhlbiB0YXAgXCJQYXkgTm93XCIgdG8gZW5sYXJnZSBpdC4nLFxuICAgICAgICBoaWdobGlnaHRUb29sOiAncmVzaXplJyxcbiAgICAgICAgaGlnaGxpZ2h0V2lkZ2V0SWQ6ICdsMV9wYXknLFxuICAgICAgICBjb25jZXB0UG9wdXA6ICdmaXR0c19sYXcnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0X2NvbnRyYXN0JyxcbiAgICAgICAgdGFnOiAnU1RFUCA1IE9GIDYgXHUyMDIyIEhJR0ggQ09OVFJBU1QnLFxuICAgICAgICBtZXNzYWdlOiAnXCJQYXkgTm93XCIgZmFkZXMgaW50byB0aGUgYmFja2dyb3VuZCEgU2VsZWN0IENvbnRyYXN0IGFuZCBjbGljayBcIlBheSBOb3dcIiBzbyBpdCBzdGFuZHMgb3V0IGJvbGRseSBmcm9tIENhbmNlbC4nLFxuICAgICAgICB0b3VjaE1lc3NhZ2U6ICdcIlBheSBOb3dcIiBmYWRlcyBpbnRvIHRoZSBiYWNrZ3JvdW5kISBUYXAgQ29udHJhc3QsIHRoZW4gdGFwIFwiUGF5IE5vd1wiIHNvIGl0IHN0YW5kcyBvdXQgYm9sZGx5LicsXG4gICAgICAgIGhpZ2hsaWdodFRvb2w6ICdjb250cmFzdCcsXG4gICAgICAgIGhpZ2hsaWdodFdpZGdldElkOiAnbDFfcGF5JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndF9mZWVkYmFjaycsXG4gICAgICAgIHRhZzogJ1NURVAgNiBPRiA2IFx1MjAyMiBGRUVEQkFDSyBMT09QUycsXG4gICAgICAgIG1lc3NhZ2U6ICdTZWxlY3QgRmVlZGJhY2sgYW5kIGNsaWNrIGJvdGggdGhlIFwiQ2FyZCBOdW1iZXJcIiBmaWVsZCAoaW5saW5lIGVycm9yIHRleHQpIGFuZCBcIlBheSBOb3dcIiAoY2xpY2sgcmlwcGxlIHB1bHNlKSwgdGhlbiBwcmVzcyBSdW4gVXNlciBUZXN0IScsXG4gICAgICAgIHRvdWNoTWVzc2FnZTogJ1RhcCBGZWVkYmFjaywgdGhlbiB0YXAgYm90aCBcIkNhcmQgTnVtYmVyXCIgYW5kIFwiUGF5IE5vd1wiIHRvIGVuYWJsZSBjbGVhciB2aXN1YWwgZmVlZGJhY2suIFRoZW4gUnVuIFVzZXIgVGVzdCEnLFxuICAgICAgICBoaWdobGlnaHRUb29sOiAnZmVlZGJhY2snLFxuICAgICAgICBoaWdobGlnaHRXaWRnZXRJZDogJ2wxX2NhcmQnLFxuICAgICAgICBjb25jZXB0UG9wdXA6ICdmZWVkYmFja19sb29wJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB3aWRnZXRzOiBbXG4gICAgICBtYWtlV2lkZ2V0KHtcbiAgICAgICAgaWQ6ICdsMV9oZWFkZXInLFxuICAgICAgICB0eXBlOiAnaGVhZGVyJyxcbiAgICAgICAgcm9sZTogJ2luZm8nLFxuICAgICAgICBsYWJlbDogJ0NoZWNrb3V0IFx1MjAyMiBDYXJ0ICgkMjQuMDApJyxcbiAgICAgICAgc3VibGFiZWw6ICcxeCBSb2JvdGljcyBTdGFydGVyIEtpdCcsXG4gICAgICAgIGNvbDogMSxcbiAgICAgICAgcm93OiAxLFxuICAgICAgICBjb2xTcGFuOiAxMCxcbiAgICAgICAgcm93U3BhbjogMixcbiAgICAgIH0pLFxuICAgICAgbWFrZVdpZGdldCh7XG4gICAgICAgIGlkOiAnbDFfcGF5JyxcbiAgICAgICAgdHlwZTogJ3ByaW1hcnlfYnRuJyxcbiAgICAgICAgcm9sZTogJ3ByaW1hcnknLFxuICAgICAgICBsYWJlbDogJ1BheSBOb3cnLFxuICAgICAgICBjb2w6IDksXG4gICAgICAgIHJvdzogMyxcbiAgICAgICAgY29sU3BhbjogMixcbiAgICAgICAgcm93U3BhbjogMSxcbiAgICAgICAgbWluQ29sU3BhbjogMixcbiAgICAgICAgbWF4Q29sU3BhbjogOCxcbiAgICAgICAgbWF4Um93U3BhbjogMixcbiAgICAgICAgbW92YWJsZTogdHJ1ZSxcbiAgICAgICAgcmVzaXphYmxlOiB0cnVlLFxuICAgICAgICBjb250cmFzdE1vZGU6ICdsb3cnLFxuICAgICAgICBmZWVkYmFja0VuYWJsZWQ6IGZhbHNlLFxuICAgICAgfSksXG4gICAgICBtYWtlV2lkZ2V0KHtcbiAgICAgICAgaWQ6ICdsMV9hZDEnLFxuICAgICAgICB0eXBlOiAnY2x1dHRlcicsXG4gICAgICAgIHJvbGU6ICdkaXN0cmFjdGlvbicsXG4gICAgICAgIGxhYmVsOiAnRkxBU0ggU0FMRSEgV0lOIDUwMCBDT0lOUyEnLFxuICAgICAgICBzdWJsYWJlbDogJ0NMSUNLIEhFUkUgTk9XISEhJyxcbiAgICAgICAgY29sOiAxLFxuICAgICAgICByb3c6IDMsXG4gICAgICAgIGNvbFNwYW46IDcsXG4gICAgICAgIHJvd1NwYW46IDIsXG4gICAgICB9KSxcbiAgICAgIG1ha2VXaWRnZXQoe1xuICAgICAgICBpZDogJ2wxX25hbWUnLFxuICAgICAgICB0eXBlOiAnaW5wdXQnLFxuICAgICAgICByb2xlOiAnZmllbGQnLFxuICAgICAgICBsYWJlbDogJ0Z1bGwgTmFtZScsXG4gICAgICAgIHN1YmxhYmVsOiAnQWxleCBSaXZlcmEnLFxuICAgICAgICBjb2w6IDEsXG4gICAgICAgIHJvdzogNixcbiAgICAgICAgY29sU3BhbjogMTAsXG4gICAgICAgIHJvd1NwYW46IDIsXG4gICAgICAgIG1vdmFibGU6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrRW5hYmxlZDogdHJ1ZSxcbiAgICAgIH0pLFxuICAgICAgbWFrZVdpZGdldCh7XG4gICAgICAgIGlkOiAnbDFfY2FyZCcsXG4gICAgICAgIHR5cGU6ICdpbnB1dCcsXG4gICAgICAgIHJvbGU6ICdmaWVsZCcsXG4gICAgICAgIGxhYmVsOiAnQ2FyZCBOdW1iZXInLFxuICAgICAgICBzdWJsYWJlbDogJ1JlcXVpcmVkIFx1MjAxNCAxNiBkaWdpdHMnLFxuICAgICAgICBjb2w6IDEsXG4gICAgICAgIHJvdzogOCxcbiAgICAgICAgY29sU3BhbjogMTAsXG4gICAgICAgIHJvd1NwYW46IDIsXG4gICAgICAgIG1vdmFibGU6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrRW5hYmxlZDogZmFsc2UsXG4gICAgICAgIGVycm9yVGV4dDogJ1BsZWFzZSBlbnRlciB5b3VyIDE2LWRpZ2l0IGNhcmQgbnVtYmVyJyxcbiAgICAgIH0pLFxuICAgICAgbWFrZVdpZGdldCh7XG4gICAgICAgIGlkOiAnbDFfYWQyJyxcbiAgICAgICAgdHlwZTogJ2NsdXR0ZXInLFxuICAgICAgICByb2xlOiAnZGlzdHJhY3Rpb24nLFxuICAgICAgICBsYWJlbDogJ1NJR04gVVAgRk9SIERBSUxZIFNQQU0/JyxcbiAgICAgICAgc3VibGFiZWw6ICdMSU1JVEVEIFRJTUUgT0ZGRVInLFxuICAgICAgICBjb2w6IDEsXG4gICAgICAgIHJvdzogMTEsXG4gICAgICAgIGNvbFNwYW46IDEwLFxuICAgICAgICByb3dTcGFuOiAyLFxuICAgICAgfSksXG4gICAgICBtYWtlV2lkZ2V0KHtcbiAgICAgICAgaWQ6ICdsMV9jYW5jZWwnLFxuICAgICAgICB0eXBlOiAnc2Vjb25kYXJ5X2J0bicsXG4gICAgICAgIHJvbGU6ICdzZWNvbmRhcnknLFxuICAgICAgICBsYWJlbDogJ0NhbmNlbCcsXG4gICAgICAgIGNvbDogMSxcbiAgICAgICAgcm93OiAxMyxcbiAgICAgICAgY29sU3BhbjogNCxcbiAgICAgICAgcm93U3BhbjogMixcbiAgICAgICAgbW92YWJsZTogdHJ1ZSxcbiAgICAgICAgY29udHJhc3RNb2RlOiAnaGlnaCcsXG4gICAgICB9KSxcbiAgICBdLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gTEVWRUwgMjogU01BUlQtRE9PUiAmIEtJT1NLIFRFUk1JTkFMIChcIk5PUk1BTiBET09SU1wiKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogMixcbiAgICB0aXRsZTogJ1NtYXJ0LURvb3IgS2lvc2sgKFwiTm9ybWFuIERvb3JzXCIpJyxcbiAgICBkZXZpY2VUaXRsZTogJ0NpdmljIExpYnJhcnkgRW50cnkgVGVybWluYWwnLFxuICAgIHNjZW5hcmlvOiAnVmlzaXRvcnMga2VlcCBwdWxsaW5nIGEgUFVTSC1vbmx5IHNtYXJ0IGRvb3IgYW5kIG1pc3NpbmcgdGhlIHRpbnkgY3J5cHRpYyB1bmxvY2sgYnV0dG9uIGhpZGRlbiBhbW9uZyBtYWludGVuYW5jZSB3YXJuaW5ncy4nLFxuICAgIHRhc2tEZXNjcmlwdGlvbjogJ1NjYW4gUGFzcywgVGFwIFwiVW5sb2NrIERvb3JcIiAmIFB1c2gnLFxuICAgIGJhc2VsaW5lVGltZTogMTYuOCxcbiAgICB0YXJnZXRSZWR1Y3Rpb25QY3Q6IDcwLFxuICAgIGdyaWRDb2xzOiAxMixcbiAgICBncmlkUm93czogMTYsXG4gICAgdG9vbHM6IFsnYWZmb3JkYW5jZScsICdkZWNsdXR0ZXInLCAnbW92ZScsICdyZXNpemUnLCAnY29udHJhc3QnLCAnZmVlZGJhY2snXSxcbiAgICBpbnRyb0NvbmNlcHQ6ICdhZmZvcmRhbmNlJyxcbiAgICBleHRyYUNvbmNlcHRzOiBbJ2ZpdHRzX2xhdycsICdjb2duaXRpdmVfbG9hZCddLFxuICAgIGlkZWFsUHJpbWFyeU1pblJvdzogMTAsXG4gICAgaWRlYWxQcmltYXJ5TWF4Um93OiAxNCxcbiAgICBpZGVhbFByaW1hcnlNaW5BcmVhOiAxNCxcbiAgICB3aW5UYWtlYXdheTpcbiAgICAgICdSZXBsYWNpbmcgdGhlIG1pc2xlYWRpbmcgcHVsbC1oYW5kbGUgd2l0aCBhIGNsZWFyIFBVU0ggcGxhdGUgYW5kIGdpdmluZyBcIlVubG9jayBEb29yXCIgc3Ryb25nIHZpc3VhbCB3ZWlnaHQgdHVybmVkIGEgY2xhc3NpYyBOb3JtYW4gRG9vciBpbnRvIGFuIGludHVpdGl2ZSBlbnRyYW5jZSEnLFxuICAgIHdpZGdldHM6IFtcbiAgICAgIG1ha2VXaWRnZXQoe1xuICAgICAgICBpZDogJ2wyX2hlYWRlcicsXG4gICAgICAgIHR5cGU6ICdoZWFkZXInLFxuICAgICAgICByb2xlOiAnaW5mbycsXG4gICAgICAgIGxhYmVsOiAnTGlicmFyeSBFbnRyeSBLaW9zaycsXG4gICAgICAgIHN1YmxhYmVsOiAnU3RlcCAxOiBTY2FuIFBhc3MgIFx1MjAyMiAgU3RlcCAyOiBVbmxvY2snLFxuICAgICAgICBjb2w6IDEsXG4gICAgICAgIHJvdzogMSxcbiAgICAgICAgY29sU3BhbjogMTAsXG4gICAgICAgIHJvd1NwYW46IDIsXG4gICAgICB9KSxcbiAgICAgIG1ha2VXaWRnZXQoe1xuICAgICAgICBpZDogJ2wyX2Rvb3InLFxuICAgICAgICB0eXBlOiAnZG9vcl9wYW5lbCcsXG4gICAgICAgIHJvbGU6ICdkb29yJyxcbiAgICAgICAgbGFiZWw6ICdFTlRSWSBET09SIChQVVNIIE9OTFkpJyxcbiAgICAgICAgc3VibGFiZWw6ICdQdWxsLWhhbmRsZSBjb25mdXNlcyB2aXNpdG9ycyEnLFxuICAgICAgICBjb2w6IDEsXG4gICAgICAgIHJvdzogNCxcbiAgICAgICAgY29sU3BhbjogMTAsXG4gICAgICAgIHJvd1NwYW46IDMsXG4gICAgICAgIGFmZm9yZGFuY2VGaXhlZDogZmFsc2UsXG4gICAgICB9KSxcbiAgICAgIG1ha2VXaWRnZXQoe1xuICAgICAgICBpZDogJ2wyX2FkMScsXG4gICAgICAgIHR5cGU6ICdjbHV0dGVyJyxcbiAgICAgICAgcm9sZTogJ2Rpc3RyYWN0aW9uJyxcbiAgICAgICAgbGFiZWw6ICdTWVMgTE9HICM0MDI6IEZJUk1XQVJFIE9LJyxcbiAgICAgICAgc3VibGFiZWw6ICdURU1QIDIxQyBcdTIwMjIgRkFOIDEyMDBSUE0nLFxuICAgICAgICBjb2w6IDEsXG4gICAgICAgIHJvdzogNyxcbiAgICAgICAgY29sU3BhbjogNixcbiAgICAgICAgcm93U3BhbjogMixcbiAgICAgIH0pLFxuICAgICAgbWFrZVdpZGdldCh7XG4gICAgICAgIGlkOiAnbDJfdW5sb2NrJyxcbiAgICAgICAgdHlwZTogJ3ByaW1hcnlfYnRuJyxcbiAgICAgICAgcm9sZTogJ3ByaW1hcnknLFxuICAgICAgICBsYWJlbDogJ1VubG9jayBEb29yJyxcbiAgICAgICAgc3VibGFiZWw6ICc/JyxcbiAgICAgICAgY29sOiA5LFxuICAgICAgICByb3c6IDcsXG4gICAgICAgIGNvbFNwYW46IDIsXG4gICAgICAgIHJvd1NwYW46IDEsXG4gICAgICAgIG1pbkNvbFNwYW46IDIsXG4gICAgICAgIG1heENvbFNwYW46IDgsXG4gICAgICAgIG1heFJvd1NwYW46IDIsXG4gICAgICAgIG1vdmFibGU6IHRydWUsXG4gICAgICAgIHJlc2l6YWJsZTogdHJ1ZSxcbiAgICAgICAgY29udHJhc3RNb2RlOiAnbG93JyxcbiAgICAgICAgZmVlZGJhY2tFbmFibGVkOiBmYWxzZSxcbiAgICAgICAgYWZmb3JkYW5jZUZpeGVkOiBmYWxzZSxcbiAgICAgIH0pLFxuICAgICAgbWFrZVdpZGdldCh7XG4gICAgICAgIGlkOiAnbDJfcGFzcycsXG4gICAgICAgIHR5cGU6ICdpbnB1dCcsXG4gICAgICAgIHJvbGU6ICdmaWVsZCcsXG4gICAgICAgIGxhYmVsOiAnVmlzaXRvciBQYXNzIENvZGUnLFxuICAgICAgICBzdWJsYWJlbDogJ0VudGVyIDQtZGlnaXQgUElOJyxcbiAgICAgICAgY29sOiAxLFxuICAgICAgICByb3c6IDksXG4gICAgICAgIGNvbFNwYW46IDEwLFxuICAgICAgICByb3dTcGFuOiAyLFxuICAgICAgICBtb3ZhYmxlOiB0cnVlLFxuICAgICAgICBmZWVkYmFja0VuYWJsZWQ6IGZhbHNlLFxuICAgICAgICBlcnJvclRleHQ6ICdUYXAgY2FyZCBvciBlbnRlciA0LWRpZ2l0IHBhc3MgUElOJyxcbiAgICAgIH0pLFxuICAgICAgbWFrZVdpZGdldCh7XG4gICAgICAgIGlkOiAnbDJfYWQyJyxcbiAgICAgICAgdHlwZTogJ2NsdXR0ZXInLFxuICAgICAgICByb2xlOiAnZGlzdHJhY3Rpb24nLFxuICAgICAgICBsYWJlbDogJ1NVUlZFWTogUkFURSBPVVIgTE9CQlkhJyxcbiAgICAgICAgc3VibGFiZWw6ICdXSU4gQSBUT1RFIEJBRycsXG4gICAgICAgIGNvbDogMSxcbiAgICAgICAgcm93OiAxMixcbiAgICAgICAgY29sU3BhbjogMTAsXG4gICAgICAgIHJvd1NwYW46IDIsXG4gICAgICB9KSxcbiAgICAgIG1ha2VXaWRnZXQoe1xuICAgICAgICBpZDogJ2wyX2hlbHAnLFxuICAgICAgICB0eXBlOiAnc2Vjb25kYXJ5X2J0bicsXG4gICAgICAgIHJvbGU6ICdzZWNvbmRhcnknLFxuICAgICAgICBsYWJlbDogJ0NhbGwgRGVzaycsXG4gICAgICAgIGNvbDogMSxcbiAgICAgICAgcm93OiAxNCxcbiAgICAgICAgY29sU3BhbjogNCxcbiAgICAgICAgcm93U3BhbjogMSxcbiAgICAgICAgbW92YWJsZTogdHJ1ZSxcbiAgICAgIH0pLFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBMRVZFTCAzOiBMT1ctQ09OVFJBU1QgQlVTICYgVElDS0VUIEFQUFxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogMyxcbiAgICB0aXRsZTogJ0xvdy1Db250cmFzdCBCdXMgJiBUaWNrZXQgQXBwJyxcbiAgICBkZXZpY2VUaXRsZTogJ01ldHJvR28gVGlja2V0IEtpb3NrJyxcbiAgICBzY2VuYXJpbzogJ0NvbW11dGVycyB3aXRoIGNvbG9yYmxpbmRuZXNzIGtlZXAgdGFwcGluZyBDYW5jZWwgaW5zdGVhZCBvZiBCdXkgVGlja2V0LCBhbmQga2V5Ym9hcmQvVGFiIHVzZXJzIGNhbm5vdCBuYXZpZ2F0ZSB0aGUgZm9ybSBpbiBvcmRlci4nLFxuICAgIHRhc2tEZXNjcmlwdGlvbjogJ1NlbGVjdCBSb3V0ZSwgRW50ZXIgUmlkZXIgSUQgJiBCdXkgVGlja2V0JyxcbiAgICBiYXNlbGluZVRpbWU6IDIxLjAsXG4gICAgdGFyZ2V0UmVkdWN0aW9uUGN0OiA3MCxcbiAgICBncmlkQ29sczogMTIsXG4gICAgZ3JpZFJvd3M6IDE2LFxuICAgIHRvb2xzOiBbJ2NvbnRyYXN0JywgJ3RhYicsICdkZWNsdXR0ZXInLCAnbW92ZScsICdyZXNpemUnLCAnZmVlZGJhY2snXSxcbiAgICBzdXBwb3J0c0NvbG9yYmxpbmRMZW5zOiB0cnVlLFxuICAgIGludHJvQ29uY2VwdDogJ2NvbG9yYmxpbmRfY29udHJhc3QnLFxuICAgIGV4dHJhQ29uY2VwdHM6IFsna2V5Ym9hcmRfbmF2J10sXG4gICAgaWRlYWxQcmltYXJ5TWluUm93OiAxMSxcbiAgICBpZGVhbFByaW1hcnlNYXhSb3c6IDE0LFxuICAgIGlkZWFsUHJpbWFyeU1pbkFyZWE6IDEyLFxuICAgIHdpblRha2Vhd2F5OlxuICAgICAgJ0NvbG9yYmxpbmQtc2FmZSBwYWxldHRlcyArIGNsZWFyIGljb25zIHN0b3AgYWNjaWRlbnRhbCBDYW5jZWwgY2xpY2tzLCBhbmQgbG9naWNhbCBUYWIgb3JkZXIgKDEgXHUyMTkyIDIgXHUyMTkyIDMpIG1ha2VzIGV2ZXJ5ZGF5IHRyYW5zaXQgYXBwcyBhY2Nlc3NpYmxlIHRvIGV2ZXJ5b25lIScsXG4gICAgd2lkZ2V0czogW1xuICAgICAgbWFrZVdpZGdldCh7XG4gICAgICAgIGlkOiAnbDNfaGVhZGVyJyxcbiAgICAgICAgdHlwZTogJ2hlYWRlcicsXG4gICAgICAgIHJvbGU6ICdpbmZvJyxcbiAgICAgICAgbGFiZWw6ICdNZXRyb0dvIEV4cHJlc3MgUGFzcycsXG4gICAgICAgIHN1YmxhYmVsOiAnU2luZ2xlIFJpZGUgXHUyMDIyICQyLjUwJyxcbiAgICAgICAgY29sOiAxLFxuICAgICAgICByb3c6IDEsXG4gICAgICAgIGNvbFNwYW46IDEwLFxuICAgICAgICByb3dTcGFuOiAyLFxuICAgICAgfSksXG4gICAgICBtYWtlV2lkZ2V0KHtcbiAgICAgICAgaWQ6ICdsM19yb3V0ZScsXG4gICAgICAgIHR5cGU6ICdyb3V0ZV9jYXJkJyxcbiAgICAgICAgcm9sZTogJ2ZpZWxkJyxcbiAgICAgICAgbGFiZWw6ICdSb3V0ZSA0MiBcdTIwMTQgU2NpZW5jZSBNdXNldW0nLFxuICAgICAgICBzdWJsYWJlbDogJ0RlcGFydHMgaW4gNCBtaW4nLFxuICAgICAgICBjb2w6IDEsXG4gICAgICAgIHJvdzogNCxcbiAgICAgICAgY29sU3BhbjogMTAsXG4gICAgICAgIHJvd1NwYW46IDIsXG4gICAgICAgIG1vdmFibGU6IHRydWUsXG4gICAgICAgIGNvbnRyYXN0TW9kZTogJ2xvdycsXG4gICAgICAgIHRhYk9yZGVyOiBudWxsLFxuICAgICAgICBleHBlY3RlZFRhYk9yZGVyOiAxLFxuICAgICAgICBmZWVkYmFja0VuYWJsZWQ6IHRydWUsXG4gICAgICB9KSxcbiAgICAgIG1ha2VXaWRnZXQoe1xuICAgICAgICBpZDogJ2wzX2FkMScsXG4gICAgICAgIHR5cGU6ICdjbHV0dGVyJyxcbiAgICAgICAgcm9sZTogJ2Rpc3RyYWN0aW9uJyxcbiAgICAgICAgbGFiZWw6ICdET1dOTE9BRCBNRVRSTyBHQU1FUyBBUFAhJyxcbiAgICAgICAgc3VibGFiZWw6ICdQTEFZIFdISUxFIFlPVSBSSURFJyxcbiAgICAgICAgY29sOiAxLFxuICAgICAgICByb3c6IDYsXG4gICAgICAgIGNvbFNwYW46IDEwLFxuICAgICAgICByb3dTcGFuOiAyLFxuICAgICAgfSksXG4gICAgICBtYWtlV2lkZ2V0KHtcbiAgICAgICAgaWQ6ICdsM19yaWRlcicsXG4gICAgICAgIHR5cGU6ICdpbnB1dCcsXG4gICAgICAgIHJvbGU6ICdmaWVsZCcsXG4gICAgICAgIGxhYmVsOiAnU3R1ZGVudCAvIFJpZGVyIElEJyxcbiAgICAgICAgc3VibGFiZWw6ICdFbnRlciA2LWRpZ2l0IHBhc3MgSUQnLFxuICAgICAgICBjb2w6IDEsXG4gICAgICAgIHJvdzogOCxcbiAgICAgICAgY29sU3BhbjogMTAsXG4gICAgICAgIHJvd1NwYW46IDIsXG4gICAgICAgIG1vdmFibGU6IHRydWUsXG4gICAgICAgIGNvbnRyYXN0TW9kZTogJ2xvdycsXG4gICAgICAgIHRhYk9yZGVyOiBudWxsLFxuICAgICAgICBleHBlY3RlZFRhYk9yZGVyOiAyLFxuICAgICAgICBmZWVkYmFja0VuYWJsZWQ6IGZhbHNlLFxuICAgICAgICBlcnJvclRleHQ6ICdFbnRlciB5b3VyIDYtZGlnaXQgUmlkZXIgSUQgdG8gY29udGludWUnLFxuICAgICAgfSksXG4gICAgICBtYWtlV2lkZ2V0KHtcbiAgICAgICAgaWQ6ICdsM19jYW5jZWwnLFxuICAgICAgICB0eXBlOiAnc2Vjb25kYXJ5X2J0bicsXG4gICAgICAgIHJvbGU6ICdzZWNvbmRhcnknLFxuICAgICAgICBsYWJlbDogJ0NhbmNlbCcsXG4gICAgICAgIGNvbDogMSxcbiAgICAgICAgcm93OiAxMSxcbiAgICAgICAgY29sU3BhbjogNCxcbiAgICAgICAgcm93U3BhbjogMixcbiAgICAgICAgbW92YWJsZTogdHJ1ZSxcbiAgICAgICAgY29udHJhc3RNb2RlOiAnY29uZnVzaW5nX3JnJyxcbiAgICAgIH0pLFxuICAgICAgbWFrZVdpZGdldCh7XG4gICAgICAgIGlkOiAnbDNfYnV5JyxcbiAgICAgICAgdHlwZTogJ3ByaW1hcnlfYnRuJyxcbiAgICAgICAgcm9sZTogJ3ByaW1hcnknLFxuICAgICAgICBsYWJlbDogJ0J1eSBUaWNrZXQnLFxuICAgICAgICBjb2w6IDgsXG4gICAgICAgIHJvdzogMyxcbiAgICAgICAgY29sU3BhbjogMyxcbiAgICAgICAgcm93U3BhbjogMSxcbiAgICAgICAgbWluQ29sU3BhbjogMyxcbiAgICAgICAgbWF4Q29sU3BhbjogNixcbiAgICAgICAgbWF4Um93U3BhbjogMixcbiAgICAgICAgbW92YWJsZTogdHJ1ZSxcbiAgICAgICAgcmVzaXphYmxlOiB0cnVlLFxuICAgICAgICBjb250cmFzdE1vZGU6ICdjb25mdXNpbmdfcmcnLFxuICAgICAgICBmZWVkYmFja0VuYWJsZWQ6IGZhbHNlLFxuICAgICAgICB0YWJPcmRlcjogbnVsbCxcbiAgICAgICAgZXhwZWN0ZWRUYWJPcmRlcjogMyxcbiAgICAgIH0pLFxuICAgIF0sXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gY2xvbmVMZXZlbFdpZGdldHMobGV2ZWw6IExldmVsRGVmKTogV2lkZ2V0W10ge1xuICByZXR1cm4gbGV2ZWwud2lkZ2V0cy5tYXAoKHcpID0+ICh7XG4gICAgLi4udyxcbiAgICBlcnJvclB1bHNlVGltZXI6IDAsXG4gICAgcmlwcGxlVGltZXI6IDAsXG4gICAgZm9jdXNHbG93VGltZXI6IDAsXG4gICAgc3VjY2Vzc0ZsYXNoVGltZXI6IDAsXG4gIH0pKTtcbn1cbiIsICJpbXBvcnQge1xuICBIZWF0bWFwUG9pbnQsXG4gIExldmVsRGVmLFxuICBQYXJ0aWNsZSxcbiAgUmlwcGxlRWZmZWN0LFxuICBUb29sSWQsXG4gIFdpZGdldCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgQm9hcmRNZXRyaWNzIHtcbiAgZnJhbWVYOiBudW1iZXI7XG4gIGZyYW1lWTogbnVtYmVyO1xuICBmcmFtZVc6IG51bWJlcjtcbiAgZnJhbWVIOiBudW1iZXI7XG4gIGdyaWRYOiBudW1iZXI7XG4gIGdyaWRZOiBudW1iZXI7XG4gIGdyaWRXOiBudW1iZXI7XG4gIGdyaWRIOiBudW1iZXI7XG4gIGNlbGxXOiBudW1iZXI7XG4gIGNlbGxIOiBudW1iZXI7XG4gIGhlYWRlckg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJTdGF0ZSB7XG4gIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3Zlcic7XG4gIGxldmVsOiBMZXZlbERlZjtcbiAgd2lkZ2V0czogV2lkZ2V0W107XG4gIGFjdGl2ZVRvb2w6IFRvb2xJZDtcbiAgc2VsZWN0ZWRXaWRnZXRJZDogc3RyaW5nIHwgbnVsbDtcbiAgaG92ZXJlZFdpZGdldElkOiBzdHJpbmcgfCBudWxsO1xuICBoaWdobGlnaHRXaWRnZXRJZDogc3RyaW5nIHwgbnVsbDtcbiAgZHJhZ2dpbmdXaWRnZXRJZDogc3RyaW5nIHwgbnVsbDtcbiAgZHJhZ0NvbDogbnVtYmVyO1xuICBkcmFnUm93OiBudW1iZXI7XG4gIGNvbG9yYmxpbmRMZW5zOiBib29sZWFuO1xuICBzaW1SdW5uaW5nOiBib29sZWFuO1xuICBzaW1DdXJzb3JYOiBudW1iZXI7XG4gIHNpbUN1cnNvclk6IG51bWJlcjtcbiAgc2ltVGhvdWdodDogc3RyaW5nO1xuICBzaW1BY3RpdmU6IGJvb2xlYW47XG4gIGhlYXRtYXA6IEhlYXRtYXBQb2ludFtdO1xuICByaXBwbGVzOiBSaXBwbGVFZmZlY3RbXTtcbiAgcGFydGljbGVzOiBQYXJ0aWNsZVtdO1xuICB0aW1lOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBTdHVkaW9SZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHVibGljIHdpZHRoID0gMTI4MDtcbiAgcHVibGljIGhlaWdodCA9IDcyMDtcbiAgcHVibGljIGRwciA9IDE7XG4gIHB1YmxpYyBib2FyZDogQm9hcmRNZXRyaWNzID0ge1xuICAgIGZyYW1lWDogMCxcbiAgICBmcmFtZVk6IDAsXG4gICAgZnJhbWVXOiA0ODAsXG4gICAgZnJhbWVIOiA1NjAsXG4gICAgZ3JpZFg6IDAsXG4gICAgZ3JpZFk6IDAsXG4gICAgZ3JpZFc6IDQ0MCxcbiAgICBncmlkSDogNTAwLFxuICAgIGNlbGxXOiAzNixcbiAgICBjZWxsSDogMzEsXG4gICAgaGVhZGVySDogMzYsXG4gIH07XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKGdyaWRDb2xzOiBudW1iZXIsIGdyaWRSb3dzOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICB0aGlzLmhlaWdodCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY29tcHV0ZUJvYXJkTGF5b3V0KGdyaWRDb2xzLCBncmlkUm93cyk7XG4gIH1cblxuICBwdWJsaWMgY29tcHV0ZUJvYXJkTGF5b3V0KGdyaWRDb2xzOiBudW1iZXIsIGdyaWRSb3dzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBpc1Nob3J0ID0gdGhpcy5oZWlnaHQgPCA0ODA7XG4gICAgY29uc3QgaXNOYXJyb3cgPSB0aGlzLndpZHRoIDwgNjgwO1xuICAgIGxldCB0b3BSZXNlcnZlID0gaXNTaG9ydCA/IDEwNCA6IGlzTmFycm93ID8gMTY0IDogMTQ4O1xuICAgIGxldCBib3R0b21SZXNlcnZlID0gaXNTaG9ydCA/IDU4IDogaXNOYXJyb3cgPyAxMTYgOiA4MjtcblxuICAgIGNvbnN0IHRvcEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcC1zdGFjaycpO1xuICAgIGNvbnN0IGJvdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvdHRvbS1kb2NrJyk7XG4gICAgaWYgKHRvcEVsKSB7XG4gICAgICBjb25zdCByID0gdG9wRWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAoci5oZWlnaHQgPiAwKSB0b3BSZXNlcnZlID0gTWF0aC5jZWlsKHIuYm90dG9tICsgOCk7XG4gICAgfVxuICAgIGlmIChib3RFbCkge1xuICAgICAgY29uc3QgciA9IGJvdEVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgaWYgKHIuaGVpZ2h0ID4gMCkgYm90dG9tUmVzZXJ2ZSA9IE1hdGguY2VpbCh0aGlzLmhlaWdodCAtIHIudG9wICsgOCk7XG4gICAgfVxuXG4gICAgY29uc3Qgc2lkZVBhZCA9IGlzTmFycm93ID8gMTAgOiAyODtcblxuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDIyMCwgdGhpcy53aWR0aCAtIHNpZGVQYWQgKiAyKTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxODAsIHRoaXMuaGVpZ2h0IC0gdG9wUmVzZXJ2ZSAtIGJvdHRvbVJlc2VydmUpO1xuXG4gICAgY29uc3QgaGVhZGVySCA9IGlzU2hvcnQgPyAyOCA6IDM2O1xuICAgIGNvbnN0IHBhZFggPSBpc1Nob3J0ID8gMTAgOiAxNjtcbiAgICBjb25zdCBwYWRZID0gaXNTaG9ydCA/IDggOiAxMjtcblxuICAgIGNvbnN0IHRhcmdldEFzcGVjdCA9IGdyaWRDb2xzIC8gZ3JpZFJvd3M7IC8vIDEyIC8gMTYgPSAwLjc1XG4gICAgbGV0IGdyaWRXID0gYXZhaWxXIC0gcGFkWCAqIDI7XG4gICAgbGV0IGdyaWRIID0gYXZhaWxIIC0gaGVhZGVySCAtIHBhZFkgKiAyO1xuXG4gICAgaWYgKGdyaWRXIC8gZ3JpZEggPiB0YXJnZXRBc3BlY3QpIHtcbiAgICAgIGdyaWRXID0gZ3JpZEggKiB0YXJnZXRBc3BlY3Q7XG4gICAgfSBlbHNlIHtcbiAgICAgIGdyaWRIID0gZ3JpZFcgLyB0YXJnZXRBc3BlY3Q7XG4gICAgfVxuXG4gICAgLy8gQ2FwIG1heCB3aWR0aCBzbyBpdCBsb29rcyBsaWtlIGEgY3Jpc3Agc3R1ZGlvIGRldmljZS9hcHAgbW9ja3VwXG4gICAgY29uc3QgbWF4R3JpZFcgPSBNYXRoLm1pbig1NDAsIGF2YWlsVyAtIHBhZFggKiAyKTtcbiAgICBpZiAoZ3JpZFcgPiBtYXhHcmlkVykge1xuICAgICAgZ3JpZFcgPSBtYXhHcmlkVztcbiAgICAgIGdyaWRIID0gZ3JpZFcgLyB0YXJnZXRBc3BlY3Q7XG4gICAgfVxuXG4gICAgY29uc3QgZnJhbWVXID0gZ3JpZFcgKyBwYWRYICogMjtcbiAgICBjb25zdCBmcmFtZUggPSBncmlkSCArIGhlYWRlckggKyBwYWRZICogMjtcbiAgICBjb25zdCBmcmFtZVggPSBNYXRoLnJvdW5kKCh0aGlzLndpZHRoIC0gZnJhbWVXKSAqIDAuNSk7XG4gICAgY29uc3QgZnJhbWVZID0gTWF0aC5yb3VuZCh0b3BSZXNlcnZlICsgKGF2YWlsSCAtIGZyYW1lSCkgKiAwLjUpO1xuXG4gICAgdGhpcy5ib2FyZCA9IHtcbiAgICAgIGZyYW1lWCxcbiAgICAgIGZyYW1lWSxcbiAgICAgIGZyYW1lVyxcbiAgICAgIGZyYW1lSCxcbiAgICAgIGdyaWRYOiBmcmFtZVggKyBwYWRYLFxuICAgICAgZ3JpZFk6IGZyYW1lWSArIGhlYWRlckggKyBwYWRZLFxuICAgICAgZ3JpZFcsXG4gICAgICBncmlkSCxcbiAgICAgIGNlbGxXOiBncmlkVyAvIGdyaWRDb2xzLFxuICAgICAgY2VsbEg6IGdyaWRIIC8gZ3JpZFJvd3MsXG4gICAgICBoZWFkZXJILFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZ3JpZFRvUHgoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5ib2FyZC5ncmlkWCArIGNvbCAqIHRoaXMuYm9hcmQuY2VsbFcsXG4gICAgICB5OiB0aGlzLmJvYXJkLmdyaWRZICsgcm93ICogdGhpcy5ib2FyZC5jZWxsSCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHB4VG9HcmlkKHB4OiBudW1iZXIsIHB5OiBudW1iZXIpOiB7IGNvbDogbnVtYmVyOyByb3c6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgY29sOiAocHggLSB0aGlzLmJvYXJkLmdyaWRYKSAvIHRoaXMuYm9hcmQuY2VsbFcsXG4gICAgICByb3c6IChweSAtIHRoaXMuYm9hcmQuZ3JpZFkpIC8gdGhpcy5ib2FyZC5jZWxsSCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgdGhpcy5kcmF3U3R1ZGlvQmFja2dyb3VuZChjdHgsIHN0YXRlLnRpbWUpO1xuXG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5kcmF3VGl0bGVBbWJpZW50V2lyZWZyYW1lcyhjdHgsIHN0YXRlLnRpbWUpO1xuICAgIH1cblxuICAgIC8vIEFsd2F5cyBkcmF3IHRoZSBsaXZlIHdpcmVmcmFtZSBzdHVkaW8gYm9hcmQgYmVoaW5kIG92ZXJsYXlzIHNvIHRpdGxlIHNjcmVlbiBmZWVscyBhbGl2ZVxuICAgIHRoaXMuZHJhd0RldmljZUZyYW1lKGN0eCwgc3RhdGUpO1xuICAgIHRoaXMuZHJhd1RhYkFycm93cyhjdHgsIHN0YXRlKTtcbiAgICB0aGlzLmRyYXdXaWRnZXRzKGN0eCwgc3RhdGUpO1xuICAgIHRoaXMuZHJhd1JpcHBsZXMoY3R4LCBzdGF0ZSk7XG4gICAgdGhpcy5kcmF3SGVhdG1hcChjdHgsIHN0YXRlKTtcblxuICAgIGlmIChzdGF0ZS5zaW1BY3RpdmUpIHtcbiAgICAgIHRoaXMuZHJhd1NpbUN1cnNvcihjdHgsIHN0YXRlKTtcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdQYXJ0aWNsZXMoY3R4LCBzdGF0ZS5wYXJ0aWNsZXMpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1N0dWRpb0JhY2tncm91bmQoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHRpbWU6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIERlZXAgc2xhdGUgYmx1ZXByaW50IHN0dWRpbyBiYWNrZHJvcFxuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjQ1LFxuICAgICAgNDAsXG4gICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjUsXG4gICAgICBNYXRoLm1heCh0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjc4XG4gICAgKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAnIzEzMjAzOCcpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDkwZjFjJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIC8vIEJsdWVwcmludCBncmlkIGxpbmVzXG4gICAgY29uc3Qgc3RlcCA9IDMyO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4wNjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9ICh0aGlzLndpZHRoICUgc3RlcCkgKiAwLjU7IHggPCB0aGlzLndpZHRoOyB4ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICBjdHgubGluZVRvKHgsIHRoaXMuaGVpZ2h0KTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9ICh0aGlzLmhlaWdodCAlIHN0ZXApICogMC41OyB5IDwgdGhpcy5oZWlnaHQ7IHkgKz0gc3RlcCkge1xuICAgICAgY3R4Lm1vdmVUbygwLCB5KTtcbiAgICAgIGN0eC5saW5lVG8odGhpcy53aWR0aCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFN1YnRsZSBmbG9hdGluZyBibHVlcHJpbnQgY3Jvc3NoYWlyIHB1bHNlc1xuICAgIGNvbnN0IHB1bHNlID0gMC4wOCArIDAuMDQgKiBNYXRoLnNpbih0aW1lICogMS40KTtcbiAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoNTYsIDE4OSwgMjQ4LCAke3B1bHNlfSlgO1xuICAgIGZvciAobGV0IHggPSBzdGVwICogMjsgeCA8IHRoaXMud2lkdGg7IHggKz0gc3RlcCAqIDQpIHtcbiAgICAgIGZvciAobGV0IHkgPSBzdGVwICogMjsgeSA8IHRoaXMuaGVpZ2h0OyB5ICs9IHN0ZXAgKiA0KSB7XG4gICAgICAgIGN0eC5maWxsUmVjdCh4IC0gMS41LCB5IC0gMS41LCAzLCAzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdUaXRsZUFtYmllbnRXaXJlZnJhbWVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB0aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBHbG93aW5nIGFuaW1hdGVkIGdhemUgdHJhaWwgb3JiaXRpbmcgc29mdGx5IGluIHRoZSBiYWNrZ3JvdW5kIG9uIHRoZSB0aXRsZSBzY3JlZW5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSB0aW1lICogMC41NSArIGkgKiAxLjA1O1xuICAgICAgY29uc3QgZ3ggPSB0aGlzLndpZHRoICogMC41ICsgTWF0aC5jb3MoYSkgKiBNYXRoLm1pbigzNDAsIHRoaXMud2lkdGggKiAwLjMyKTtcbiAgICAgIGNvbnN0IGd5ID0gdGhpcy5oZWlnaHQgKiAwLjUgKyBNYXRoLnNpbihhICogMS4zKSAqIE1hdGgubWluKDIwMCwgdGhpcy5oZWlnaHQgKiAwLjI1KTtcbiAgICAgIGNvbnN0IHJnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGd4LCBneSwgNCwgZ3gsIGd5LCA4OCk7XG4gICAgICBpZiAoaSAlIDIgPT09IDApIHtcbiAgICAgICAgcmcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC4yMiknKTtcbiAgICAgICAgcmcuYWRkQ29sb3JTdG9wKDAuNSwgJ3JnYmEoMjM5LCA2OCwgNjgsIDAuMDkpJyk7XG4gICAgICAgIHJnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgwLDAsMCwwKScpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDU2LCAxODksIDI0OCwgMC4yMiknKTtcbiAgICAgICAgcmcuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDAsMCwwLDApJyk7XG4gICAgICB9XG4gICAgICBjdHguZmlsbFN0eWxlID0gcmc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGd4LCBneSwgODgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEZXZpY2VGcmFtZShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgYiA9IHRoaXMuYm9hcmQ7XG5cbiAgICAvLyBPdXRlciBzdHVkaW8gZ2xvd1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMTQsIDE2NSwgMjMzLCAwLjIyKSc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAzMjtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGIuZnJhbWVYLCBiLmZyYW1lWSwgYi5mcmFtZVcsIGIuZnJhbWVILCAxNik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBGcmFtZSBib3JkZXJcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGIuZnJhbWVYLCBiLmZyYW1lWSwgYi5mcmFtZVcsIGIuZnJhbWVILCAxNik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUuY29sb3JibGluZExlbnMgPyAnI2Y1OWUwYicgOiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNDUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBEZXZpY2UgdG9wIGJhclxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QoYi5mcmFtZVgsIGIuZnJhbWVZLCBiLmZyYW1lVywgYi5oZWFkZXJILCBbMTYsIDE2LCAwLCAwXSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMWUyOTNiJztcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gV2luZG93IGRvdHNcbiAgICBjb25zdCBkb3RZID0gYi5mcmFtZVkgKyBiLmhlYWRlckggKiAwLjU7XG4gICAgY29uc3QgZG90Q29sb3JzID0gWycjZWY0NDQ0JywgJyNmNTllMGInLCAnIzIyYzU1ZSddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZG90Q29sb3JzW2ldO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhiLmZyYW1lWCArIDE2ICsgaSAqIDEzLCBkb3RZLCA0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIERldmljZSB0aXRsZVxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2NiZDVlMSc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGNvbnN0IHRpdGxlU3RyID0gc3RhdGUuY29sb3JibGluZExlbnNcbiAgICAgID8gYCR7c3RhdGUubGV2ZWwuZGV2aWNlVGl0bGV9IFtDT0xPUkJMSU5EIFNJTV1gXG4gICAgICA6IHN0YXRlLmxldmVsLmRldmljZVRpdGxlO1xuICAgIGN0eC5maWxsVGV4dCh0aXRsZVN0ciwgYi5mcmFtZVggKyBiLmZyYW1lVyAqIDAuNSArIDEwLCBkb3RZKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gSW5uZXIgY2xlYW4gc3R1ZGlvIHdpcmVmcmFtZSBzY3JlZW4gc3VyZmFjZSAobGlnaHQgY3Jpc3AgcGFwZXIvYXBwIGJhY2tncm91bmQpXG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBiLmdyaWRYLCBiLmdyaWRZLCBiLmdyaWRXLCBiLmdyaWRILCAxMCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHN0YXRlLmNvbG9yYmxpbmRMZW5zID8gJyNmM2YxZTgnIDogJyNmOGZhZmMnO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBUaWxpbmcgZ3JpZCBpbnNpZGUgZGV2aWNlXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4yMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBjID0gMTsgYyA8IHN0YXRlLmxldmVsLmdyaWRDb2xzOyBjKyspIHtcbiAgICAgIGNvbnN0IHggPSBiLmdyaWRYICsgYyAqIGIuY2VsbFc7XG4gICAgICBjdHgubW92ZVRvKHgsIGIuZ3JpZFkpO1xuICAgICAgY3R4LmxpbmVUbyh4LCBiLmdyaWRZICsgYi5ncmlkSCk7XG4gICAgfVxuICAgIGZvciAobGV0IHIgPSAxOyByIDwgc3RhdGUubGV2ZWwuZ3JpZFJvd3M7IHIrKykge1xuICAgICAgY29uc3QgeSA9IGIuZ3JpZFkgKyByICogYi5jZWxsSDtcbiAgICAgIGN0eC5tb3ZlVG8oYi5ncmlkWCwgeSk7XG4gICAgICBjdHgubGluZVRvKGIuZ3JpZFggKyBiLmdyaWRXLCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VGFiQXJyb3dzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB0YWJiZWQgPSBzdGF0ZS53aWRnZXRzXG4gICAgICAuZmlsdGVyKCh3KSA9PiAhdy5yZW1vdmVkICYmIHcudGFiT3JkZXIgIT09IG51bGwpXG4gICAgICAuc29ydCgoYSwgYikgPT4gKGEudGFiT3JkZXIgPz8gMCkgLSAoYi50YWJPcmRlciA/PyAwKSk7XG5cbiAgICBpZiAodGFiYmVkLmxlbmd0aCA8IDIpIHJldHVybjtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMwMjg0YzcnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgY3R4LnNldExpbmVEYXNoKFs2LCA0XSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0YWJiZWQubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gdGFiYmVkW2ldO1xuICAgICAgY29uc3QgYiA9IHRhYmJlZFtpICsgMV07XG4gICAgICBjb25zdCBwMSA9IHRoaXMuZ3JpZFRvUHgoYS5jb2wgKyBhLmNvbFNwYW4gKiAwLjEyLCBhLnJvdyArIGEucm93U3BhbiAqIDAuNSk7XG4gICAgICBjb25zdCBwMiA9IHRoaXMuZ3JpZFRvUHgoYi5jb2wgKyBiLmNvbFNwYW4gKiAwLjEyLCBiLnJvdyArIGIucm93U3BhbiAqIDAuNSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHAxLngsIHAxLnkpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oTWF0aC5taW4ocDEueCwgcDIueCkgLSAyNCwgKHAxLnkgKyBwMi55KSAqIDAuNSwgcDIueCwgcDIueSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdXaWRnZXRzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBvcmRlcmVkID0gWy4uLnN0YXRlLndpZGdldHNdLnNvcnQoKGEsIGIpID0+IHtcbiAgICAgIGlmIChhLmlkID09PSBzdGF0ZS5kcmFnZ2luZ1dpZGdldElkKSByZXR1cm4gMTtcbiAgICAgIGlmIChiLmlkID09PSBzdGF0ZS5kcmFnZ2luZ1dpZGdldElkKSByZXR1cm4gLTE7XG4gICAgICByZXR1cm4gMDtcbiAgICB9KTtcblxuICAgIGZvciAoY29uc3QgdyBvZiBvcmRlcmVkKSB7XG4gICAgICBpZiAody5yZW1vdmVkKSBjb250aW51ZTtcbiAgICAgIHRoaXMuZHJhd1NpbmdsZVdpZGdldChjdHgsIHcsIHN0YXRlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdTaW5nbGVXaWRnZXQoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHc6IFdpZGdldCwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgaXNEcmFnZ2luZyA9IHN0YXRlLmRyYWdnaW5nV2lkZ2V0SWQgPT09IHcuaWQ7XG4gICAgY29uc3QgY29sID0gaXNEcmFnZ2luZyA/IHN0YXRlLmRyYWdDb2wgOiB3LmNvbDtcbiAgICBjb25zdCByb3cgPSBpc0RyYWdnaW5nID8gc3RhdGUuZHJhZ1JvdyA6IHcucm93O1xuXG4gICAgY29uc3QgcGFkID0gMztcbiAgICBjb25zdCB4ID0gdGhpcy5ib2FyZC5ncmlkWCArIGNvbCAqIHRoaXMuYm9hcmQuY2VsbFcgKyBwYWQ7XG4gICAgY29uc3QgeSA9IHRoaXMuYm9hcmQuZ3JpZFkgKyByb3cgKiB0aGlzLmJvYXJkLmNlbGxIICsgcGFkO1xuICAgIGNvbnN0IHdpZHRoID0gdy5jb2xTcGFuICogdGhpcy5ib2FyZC5jZWxsVyAtIHBhZCAqIDI7XG4gICAgY29uc3QgaGVpZ2h0ID0gdy5yb3dTcGFuICogdGhpcy5ib2FyZC5jZWxsSCAtIHBhZCAqIDI7XG4gICAgY29uc3QgcmFkaXVzID0gTWF0aC5taW4oMTAsIGhlaWdodCAqIDAuMjgpO1xuXG4gICAgY29uc3QgaXNIb3ZlcmVkID0gc3RhdGUuaG92ZXJlZFdpZGdldElkID09PSB3LmlkO1xuICAgIGNvbnN0IGlzSGlnaGxpZ2h0ZWQgPSBzdGF0ZS5oaWdobGlnaHRXaWRnZXRJZCA9PT0gdy5pZDtcbiAgICBjb25zdCBjYiA9IHN0YXRlLmNvbG9yYmxpbmRMZW5zO1xuXG4gICAgY3R4LnNhdmUoKTtcblxuICAgIC8vIERyYWcgZ2hvc3QgYWxpZ25tZW50IGd1aWRlc1xuICAgIGlmIChpc0RyYWdnaW5nKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNCwgMTY1LCAyMzMsIDAuNTUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgdGhpcy5ib2FyZC5ncmlkWSk7XG4gICAgICBjdHgubGluZVRvKHgsIHRoaXMuYm9hcmQuZ3JpZFkgKyB0aGlzLmJvYXJkLmdyaWRIKTtcbiAgICAgIGN0eC5tb3ZlVG8odGhpcy5ib2FyZC5ncmlkWCwgeSk7XG4gICAgICBjdHgubGluZVRvKHRoaXMuYm9hcmQuZ3JpZFggKyB0aGlzLmJvYXJkLmdyaWRXLCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgxNCwgMTY1LCAyMzMsIDAuNDUpJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTY7XG4gICAgfVxuXG4gICAgLy8gRGV0ZXJtaW5lIHBhbGV0dGUgYmFzZWQgb24gd2lkZ2V0IHR5cGUgJiBjb250cmFzdCBtb2RlXG4gICAgbGV0IGJnID0gJyNmZmZmZmYnO1xuICAgIGxldCBib3JkZXIgPSAnI2NiZDVlMSc7XG4gICAgbGV0IHRleHRDb2xvciA9ICcjMGYxNzJhJztcbiAgICBsZXQgc3ViQ29sb3IgPSAnIzQ3NTU2OSc7XG4gICAgbGV0IGJvcmRlclcgPSAxLjU7XG5cbiAgICBpZiAody50eXBlID09PSAnaGVhZGVyJykge1xuICAgICAgYmcgPSAnIzBmMTcyYSc7XG4gICAgICBib3JkZXIgPSAnIzMzNDE1NSc7XG4gICAgICB0ZXh0Q29sb3IgPSAnI2Y4ZmFmYyc7XG4gICAgICBzdWJDb2xvciA9ICcjOTRhM2I4JztcbiAgICB9IGVsc2UgaWYgKHcudHlwZSA9PT0gJ2NsdXR0ZXInKSB7XG4gICAgICBjb25zdCBmbGFzaCA9IDAuNSArIDAuNSAqIE1hdGguc2luKHN0YXRlLnRpbWUgKiA3LjUpO1xuICAgICAgYmcgPSBjYlxuICAgICAgICA/IGByZ2JhKDE4MCwgMTU1LCA1NSwgJHswLjgyICsgZmxhc2ggKiAwLjE2fSlgXG4gICAgICAgIDogYHJnYmEoJHtNYXRoLnJvdW5kKDIzNCArIGZsYXNoICogMjApfSwgJHtNYXRoLnJvdW5kKDg4ICsgZmxhc2ggKiA1MCl9LCAxMiwgMC45NClgO1xuICAgICAgYm9yZGVyID0gY2IgPyAnIzkyN2IyMCcgOiAnI2ZhY2MxNSc7XG4gICAgICB0ZXh0Q29sb3IgPSAnI2ZmZmZmZic7XG4gICAgICBzdWJDb2xvciA9ICcjZmVmMDhhJztcbiAgICAgIGJvcmRlclcgPSAyO1xuICAgIH0gZWxzZSBpZiAody50eXBlID09PSAncHJpbWFyeV9idG4nKSB7XG4gICAgICBpZiAody5jb250cmFzdE1vZGUgPT09ICdsb3cnKSB7XG4gICAgICAgIGJnID0gJyNlMmU4ZjAnO1xuICAgICAgICBib3JkZXIgPSAnI2NiZDVlMSc7XG4gICAgICAgIHRleHRDb2xvciA9ICcjOTRhM2I4JztcbiAgICAgIH0gZWxzZSBpZiAody5jb250cmFzdE1vZGUgPT09ICdjb25mdXNpbmdfcmcnKSB7XG4gICAgICAgIC8vIFVuZGVyIGRldXRlcmFub3BpYSwgbXV0ZWQgZ3JlZW4gYW5kIG11dGVkIHJlZCBjb2xsYXBzZSBpbnRvIG5lYXJseSBpZGVudGljYWwgb2xpdmUtb2NocmUhXG4gICAgICAgIGJnID0gY2IgPyAnIzllOGYzYScgOiAnIzJlOWU1Yic7XG4gICAgICAgIGJvcmRlciA9IGNiID8gJyM3YzcwMmInIDogJyMyNDdmNDgnO1xuICAgICAgICB0ZXh0Q29sb3IgPSAnI2Y4ZmFmYyc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBIaWdoLWNvbnRyYXN0IGNvbG9yYmxpbmQtc2FmZSByb3lhbCBibHVlXG4gICAgICAgIGJnID0gJyMxZDRlZDgnO1xuICAgICAgICBib3JkZXIgPSAnIzFlM2E4YSc7XG4gICAgICAgIHRleHRDb2xvciA9ICcjZmZmZmZmJztcbiAgICAgICAgYm9yZGVyVyA9IDI7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh3LnR5cGUgPT09ICdzZWNvbmRhcnlfYnRuJykge1xuICAgICAgaWYgKHcuY29udHJhc3RNb2RlID09PSAnY29uZnVzaW5nX3JnJykge1xuICAgICAgICBiZyA9IGNiID8gJyM5YThiMzgnIDogJyNjMjQxM2InO1xuICAgICAgICBib3JkZXIgPSBjYiA/ICcjNzg2YzI5JyA6ICcjOTkyZjJiJztcbiAgICAgICAgdGV4dENvbG9yID0gJyNmOGZhZmMnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYmcgPSAnI2YxZjVmOSc7XG4gICAgICAgIGJvcmRlciA9ICcjNjQ3NDhiJztcbiAgICAgICAgdGV4dENvbG9yID0gJyMzMzQxNTUnO1xuICAgICAgICBib3JkZXJXID0gMS44O1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAody50eXBlID09PSAnaW5wdXQnIHx8IHcudHlwZSA9PT0gJ3JvdXRlX2NhcmQnKSB7XG4gICAgICBpZiAody5jb250cmFzdE1vZGUgPT09ICdsb3cnKSB7XG4gICAgICAgIGJnID0gJyNmMWY1ZjknO1xuICAgICAgICBib3JkZXIgPSAnI2UyZThmMCc7XG4gICAgICAgIHRleHRDb2xvciA9ICcjOTRhM2I4JztcbiAgICAgICAgc3ViQ29sb3IgPSAnI2NiZDVlMSc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBiZyA9ICcjZmZmZmZmJztcbiAgICAgICAgYm9yZGVyID0gdy50eXBlID09PSAncm91dGVfY2FyZCcgPyAnIzAyODRjNycgOiAnIzY0NzQ4Yic7XG4gICAgICAgIHRleHRDb2xvciA9ICcjMGYxNzJhJztcbiAgICAgICAgc3ViQ29sb3IgPSAnIzQ3NTU2OSc7XG4gICAgICAgIGJvcmRlclcgPSAxLjg7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh3LnR5cGUgPT09ICdkb29yX3BhbmVsJykge1xuICAgICAgYmcgPSB3LmFmZm9yZGFuY2VGaXhlZCA/ICcjZWNmZGY1JyA6ICcjZmVmMmYyJztcbiAgICAgIGJvcmRlciA9IHcuYWZmb3JkYW5jZUZpeGVkID8gJyMxMGI5ODEnIDogJyNlZjQ0NDQnO1xuICAgICAgdGV4dENvbG9yID0gJyMwZjE3MmEnO1xuICAgICAgc3ViQ29sb3IgPSB3LmFmZm9yZGFuY2VGaXhlZCA/ICcjMDQ3ODU3JyA6ICcjYjkxYzFjJztcbiAgICAgIGJvcmRlclcgPSAyO1xuICAgIH1cblxuICAgIC8vIElubGluZSByZWQtcHVsc2luZyBlcnJvciBoaWdobGlnaHQhXG4gICAgY29uc3QgaGFzRXJyb3JQdWxzZSA9ICh3LmVycm9yUHVsc2VUaW1lciA/PyAwKSA+IDA7XG4gICAgaWYgKGhhc0Vycm9yUHVsc2UpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4oc3RhdGUudGltZSAqIDE2KTtcbiAgICAgIGJvcmRlciA9IGByZ2JhKDIzOSwgNjgsIDY4LCAkezAuNyArIHB1bHNlICogMC4zfSlgO1xuICAgICAgYm9yZGVyVyA9IDM7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgyMzksIDY4LCA2OCwgMC41NSknO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMjtcbiAgICB9XG5cbiAgICAvLyBGb2N1cyBnbG93IHdoZW4gVGFiYmVkXG4gICAgaWYgKCh3LmZvY3VzR2xvd1RpbWVyID8/IDApID4gMCkge1xuICAgICAgYm9yZGVyID0gJyMwMjg0YzcnO1xuICAgICAgYm9yZGVyVyA9IDM7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNjUpJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTI7XG4gICAgfVxuXG4gICAgLy8gRHJhdyB3aWRnZXQgYm94XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4LCB5LCB3aWR0aCwgaGVpZ2h0LCByYWRpdXMpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiZztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5saW5lV2lkdGggPSBib3JkZXJXO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGJvcmRlcjtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuXG4gICAgLy8gU3BlY2lhbCBOb3JtYW4gRG9vciBncmFwaGljIGluc2lkZSBkb29yX3BhbmVsXG4gICAgaWYgKHcudHlwZSA9PT0gJ2Rvb3JfcGFuZWwnKSB7XG4gICAgICB0aGlzLmRyYXdEb29yR3JhcGhpYyhjdHgsIHgsIHksIHdpZHRoLCBoZWlnaHQsIHcuYWZmb3JkYW5jZUZpeGVkKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gV2lkZ2V0IHR5cG9ncmFwaHlcbiAgICAgIGNvbnN0IGZvbnRTaXplID0gTWF0aC5tYXgoMTAsIE1hdGgubWluKDE1LCBoZWlnaHQgKiAwLjM0LCB3aWR0aCAqIDAuMTQpKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSB0ZXh0Q29sb3I7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG5cbiAgICAgIGxldCBkaXNwbGF5TGFiZWwgPSB3LmxhYmVsO1xuICAgICAgaWYgKHcudHlwZSA9PT0gJ3ByaW1hcnlfYnRuJyAmJiAhdy5hZmZvcmRhbmNlRml4ZWQpIHtcbiAgICAgICAgZGlzcGxheUxhYmVsID0gdy5zdWJsYWJlbCB8fCAnPyc7XG4gICAgICB9IGVsc2UgaWYgKHcudHlwZSA9PT0gJ3ByaW1hcnlfYnRuJyAmJiB3LmNvbnRyYXN0TW9kZSA9PT0gJ2hpZ2gnKSB7XG4gICAgICAgIGRpc3BsYXlMYWJlbCA9IGBcdTI3MTMgJHt3LmxhYmVsfWA7XG4gICAgICB9IGVsc2UgaWYgKHcudHlwZSA9PT0gJ3NlY29uZGFyeV9idG4nICYmIHcuY29udHJhc3RNb2RlID09PSAnaGlnaCcpIHtcbiAgICAgICAgZGlzcGxheUxhYmVsID0gYFx1MjcxNSAke3cubGFiZWx9YDtcbiAgICAgIH1cblxuICAgICAgaWYgKHcudHlwZSA9PT0gJ3ByaW1hcnlfYnRuJyB8fCB3LnR5cGUgPT09ICdzZWNvbmRhcnlfYnRuJykge1xuICAgICAgICBjdHguZm9udCA9IGA3MDAgJHtNYXRoLnJvdW5kKGZvbnRTaXplKX1weCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC5maWxsVGV4dChkaXNwbGF5TGFiZWwsIHggKyB3aWR0aCAqIDAuNSwgeSArIGhlaWdodCAqIDAuNSwgd2lkdGggLSAxMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguZm9udCA9IGA3MDAgJHtNYXRoLnJvdW5kKGZvbnRTaXplKX1weCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgICAgICBjb25zdCB0ZXh0WSA9IHcuc3VibGFiZWwgPyB5ICsgaGVpZ2h0ICogMC4zNCA6IHkgKyBoZWlnaHQgKiAwLjU7XG4gICAgICAgIGN0eC5maWxsVGV4dChkaXNwbGF5TGFiZWwsIHggKyAxMCwgdGV4dFksIHdpZHRoIC0gMjApO1xuICAgICAgICBpZiAody5zdWJsYWJlbCkge1xuICAgICAgICAgIGN0eC5mb250ID0gYDQwMCAke01hdGgubWF4KDksIE1hdGgucm91bmQoZm9udFNpemUgKiAwLjgyKSl9cHggXCJWYXJlbGFSb3VuZFwiLCBzYW5zLXNlcmlmYDtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gc3ViQ29sb3I7XG4gICAgICAgICAgY3R4LmZpbGxUZXh0KHcuc3VibGFiZWwsIHggKyAxMCwgeSArIGhlaWdodCAqIDAuNywgd2lkdGggLSAyMCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBJbmxpbmUgZXJyb3IgdGV4dCBiYW5uZXIgd2hlbiBmaWVsZCBlcnJvciBwdWxzZXNcbiAgICBpZiAoaGFzRXJyb3JQdWxzZSAmJiB3LmVycm9yVGV4dCkge1xuICAgICAgY29uc3QgZXJySCA9IDE4O1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4ICsgNCwgeSArIGhlaWdodCAtIDIsIHdpZHRoIC0gOCwgZXJySCwgNSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNkYzI2MjYnO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIlZhcmVsYVJvdW5kXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChgXHUyNkEwICR7dy5lcnJvclRleHR9YCwgeCArIDEwLCB5ICsgaGVpZ2h0ICsgZXJySCAqIDAuNSAtIDIsIHdpZHRoIC0gMTgpO1xuICAgIH1cblxuICAgIC8vIFNtYWxsIHN0YXR1cyBiYWRnZXMgb24gd2lkZ2V0cyAoRmVlZGJhY2sgZW5hYmxlZCwgSGlnaCBDb250cmFzdCBBQUEsIFRhYiBPcmRlcilcbiAgICBsZXQgYmFkZ2VYID0geCArIHdpZHRoIC0gNjtcbiAgICBpZiAody5mZWVkYmFja0VuYWJsZWQgJiYgKHcudHlwZSA9PT0gJ3ByaW1hcnlfYnRuJyB8fCAody50eXBlID09PSAnaW5wdXQnICYmIHcuZXJyb3JUZXh0KSkpIHtcbiAgICAgIHRoaXMuZHJhd01pbmlCYWRnZShjdHgsIGJhZGdlWCwgeSArIDYsICdcdTI2QTEnLCAnIzBlYTVlOScpO1xuICAgICAgYmFkZ2VYIC09IDIwO1xuICAgIH1cbiAgICBpZiAody50eXBlID09PSAncHJpbWFyeV9idG4nICYmIHcuY29udHJhc3RNb2RlID09PSAnaGlnaCcpIHtcbiAgICAgIHRoaXMuZHJhd01pbmlCYWRnZShjdHgsIGJhZGdlWCwgeSArIDYsICdBQScsICcjMTZhMzRhJyk7XG4gICAgfVxuXG4gICAgaWYgKHcudGFiT3JkZXIgIT09IG51bGwpIHtcbiAgICAgIHRoaXMuZHJhd01pbmlCYWRnZShjdHgsIHggKyAxNiwgeSArIDYsIGBUJHt3LnRhYk9yZGVyfWAsICcjMDI4NGM3Jyk7XG4gICAgfVxuXG4gICAgLy8gVHV0b3JpYWwgaGlnaGxpZ2h0IHJpbmcgb3IgSG92ZXIgb3V0bGluZVxuICAgIGlmIChpc0hpZ2hsaWdodGVkICYmICFzdGF0ZS5zaW1SdW5uaW5nKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHN0YXRlLnRpbWUgKiA2KTtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeCAtIDMsIHkgLSAzLCB3aWR0aCArIDYsIGhlaWdodCArIDYsIHJhZGl1cyArIDMpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjQ1LCAxNTgsIDExLCAkezAuNTUgKyBwdWxzZSAqIDAuNDV9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9IGVsc2UgaWYgKGlzSG92ZXJlZCAmJiAhc3RhdGUuc2ltUnVubmluZykge1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4IC0gMiwgeSAtIDIsIHdpZHRoICsgNCwgaGVpZ2h0ICsgNCwgcmFkaXVzICsgMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzM4YmRmOCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RG9vckdyYXBoaWMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIGZpeGVkOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIC8vIExlZnQgdGV4dCBkZXNjcmlwdGlvblxuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBmMTcyYSc7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoMTEsIE1hdGgubWluKDE0LCBoICogMC4yMikpfXB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LmZpbGxUZXh0KGZpeGVkID8gJ1NNQVJUIERPT1I6IEZMQVQgUFVTSCBQTEFURScgOiAnTk9STUFOIERPT1I6IFBVTEwgSEFORExFPyEnLCB4ICsgMTIsIHkgKyBoICogMC4zNCwgdyAqIDAuNjIpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGZpeGVkID8gJyMwNDc4NTcnIDogJyNiOTFjMWMnO1xuICAgIGN0eC5mb250ID0gYDQwMCAke01hdGgubWF4KDEwLCBNYXRoLm1pbigxMiwgaCAqIDAuMTgpKX1weCBcIlZhcmVsYVJvdW5kXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC5maWxsVGV4dChcbiAgICAgIGZpeGVkID8gJ1NoYXBlIGNsZWFybHkgc2lnbmFscyBQVVNIIFx1MjE5MicgOiAnSGFuZGxlIG1ha2VzIHVzZXJzIFBVTEwgYSBQVVNIIGRvb3IhJyxcbiAgICAgIHggKyAxMixcbiAgICAgIHkgKyBoICogMC42OCxcbiAgICAgIHcgKiAwLjYyXG4gICAgKTtcblxuICAgIC8vIFJpZ2h0IHNpZGUgZG9vciBzY2hlbWF0aWNcbiAgICBjb25zdCBkeCA9IHggKyB3ICogMC43MjtcbiAgICBjb25zdCBkeSA9IHkgKyA4O1xuICAgIGNvbnN0IGR3ID0gdyAqIDAuMjM7XG4gICAgY29uc3QgZGggPSBoIC0gMTY7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBkeCwgZHksIGR3LCBkaCwgNik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjY2JkNWUxJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNDc1NTY5JztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGlmICghZml4ZWQpIHtcbiAgICAgIC8vIE1pc2xlYWRpbmcgdmVydGljYWwgcHVsbCBoYW5kbGVcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgZHggKyBkdyAqIDAuMjIsIGR5ICsgZGggKiAwLjIyLCBkdyAqIDAuMTYsIGRoICogMC41NiwgNCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNkYzI2MjYnO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICBjdHguZm9udCA9ICc3MDAgOHB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQoJ1BVTEw/JywgZHggKyBkdyAqIDAuNjIsIGR5ICsgZGggKiAwLjUpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBDbGVhciBmbGF0IGhvcml6b250YWwgcHVzaCBwbGF0ZVxuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBkeCArIGR3ICogMC4xMiwgZHkgKyBkaCAqIDAuMzYsIGR3ICogMC43NiwgZGggKiAwLjI4LCA0KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzA1OTY2OSc7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgIGN0eC5mb250ID0gJzcwMCA5cHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC5maWxsVGV4dCgnUFVTSCBcdTIxOTInLCBkeCArIGR3ICogMC41LCBkeSArIGRoICogMC41KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdNaW5pQmFkZ2UoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHRleHQ6IHN0cmluZyxcbiAgICBiZzogc3RyaW5nXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBjeCAtIDEyLCBjeSAtIDgsIDI0LCAxNSwgNSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICBjdHguZm9udCA9ICc3MDAgOXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQodGV4dCwgY3gsIGN5KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UmlwcGxlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCByIG9mIHN0YXRlLnJpcHBsZXMpIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmdyaWRUb1B4KHIueCwgci55KTtcbiAgICAgIGNvbnN0IHJhZCA9IDEyICsgci5wcm9ncmVzcyAqIDcyO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHIuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gci5wcm9ncmVzcyk7XG4gICAgICBjdHgubGluZVdpZHRoID0gNCAqICgxIC0gci5wcm9ncmVzcyAqIDAuNik7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCByYWQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9IHIuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCAoMSAtIHIucHJvZ3Jlc3MpICogMC4yNSk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdIZWF0bWFwKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBpZiAoc3RhdGUuaGVhdG1hcC5sZW5ndGggPT09IDApIHJldHVybjtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gQ2xpcCBoZWF0bWFwIGNsZWFubHkgdG8gdGhlIGRldmljZSBzY3JlZW5cbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHRoaXMuYm9hcmQuZ3JpZFgsIHRoaXMuYm9hcmQuZ3JpZFksIHRoaXMuYm9hcmQuZ3JpZFcsIHRoaXMuYm9hcmQuZ3JpZEgsIDEwKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgZm9yIChjb25zdCBwdCBvZiBzdGF0ZS5oZWF0bWFwKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5ncmlkVG9QeChwdC54LCBwdC55KTtcbiAgICAgIGNvbnN0IHJhZCA9IHB0LnJhZGl1cyAqIHRoaXMuYm9hcmQuY2VsbFc7XG4gICAgICBjb25zdCByZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChwLngsIHAueSwgMiwgcC54LCBwLnksIHJhZCk7XG5cbiAgICAgIGlmIChwdC5pbnRlbnNpdHkgPj0gMC43NSkge1xuICAgICAgICByZy5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjM5LCA2OCwgNjgsICR7MC41MiAqIHB0LmludGVuc2l0eX0pYCk7XG4gICAgICAgIHJnLmFkZENvbG9yU3RvcCgwLjUsIGByZ2JhKDI0NSwgMTU4LCAxMSwgJHswLjMyICogcHQuaW50ZW5zaXR5fSlgKTtcbiAgICAgICAgcmcuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI0NSwgMTU4LCAxMSwgMCknKTtcbiAgICAgIH0gZWxzZSBpZiAocHQuaW50ZW5zaXR5ID49IDAuNDUpIHtcbiAgICAgICAgcmcuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDI0NSwgMTU4LCAxMSwgJHswLjQyICogcHQuaW50ZW5zaXR5fSlgKTtcbiAgICAgICAgcmcuYWRkQ29sb3JTdG9wKDAuNiwgYHJnYmEoNTYsIDE4OSwgMjQ4LCAkezAuMTggKiBwdC5pbnRlbnNpdHl9KWApO1xuICAgICAgICByZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwKScpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmcuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDE0LCAxNjUsIDIzMywgJHswLjM0ICogcHQuaW50ZW5zaXR5fSlgKTtcbiAgICAgICAgcmcuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE0LCAxNjUsIDIzMywgMCknKTtcbiAgICAgIH1cblxuICAgICAgY3R4LmZpbGxTdHlsZSA9IHJnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgcmFkLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2ltQ3Vyc29yKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBwID0gdGhpcy5ncmlkVG9QeChzdGF0ZS5zaW1DdXJzb3JYLCBzdGF0ZS5zaW1DdXJzb3JZKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gR2xvd2luZyBnYXplIHJpbmdcbiAgICBjb25zdCByaW5nUiA9IDE2ICsgTWF0aC5zaW4oc3RhdGUudGltZSAqIDEwKSAqIDM7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjg1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhwLngsIHAueSwgcmluZ1IsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBQb2ludGVyIGFycm93XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocC54LCBwLnkpO1xuICAgIGN0eC5saW5lVG8ocC54ICsgMTUsIHAueSArIDExKTtcbiAgICBjdHgubGluZVRvKHAueCArIDcsIHAueSArIDEyKTtcbiAgICBjdHgubGluZVRvKHAueCArIDExLCBwLnkgKyAyMCk7XG4gICAgY3R4LmxpbmVUbyhwLnggKyA3LCBwLnkgKyAyMik7XG4gICAgY3R4LmxpbmVUbyhwLnggKyAzLCBwLnkgKyAxNCk7XG4gICAgY3R4LmxpbmVUbyhwLngsIHAueSArIDE4KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBVc2VyIHRob3VnaHQgYnViYmxlXG4gICAgaWYgKHN0YXRlLnNpbVRob3VnaHQpIHtcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFwiVmFyZWxhUm91bmRcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dChzdGF0ZS5zaW1UaG91Z2h0KS53aWR0aDtcbiAgICAgIGNvbnN0IGJ3ID0gdHcgKyAyMDtcbiAgICAgIGNvbnN0IGJoID0gMjY7XG4gICAgICBjb25zdCBieCA9IE1hdGgubWF4KFxuICAgICAgICB0aGlzLmJvYXJkLmZyYW1lWCArIDgsXG4gICAgICAgIE1hdGgubWluKHRoaXMuYm9hcmQuZnJhbWVYICsgdGhpcy5ib2FyZC5mcmFtZVcgLSBidyAtIDgsIHAueCAtIGJ3ICogMC41KVxuICAgICAgKTtcbiAgICAgIGNvbnN0IGJ5ID0gTWF0aC5tYXgodGhpcy5ib2FyZC5ncmlkWSArIDYsIHAueSAtIDQ0KTtcblxuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBieCwgYnksIGJ3LCBiaCwgOCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTUsIDIzLCA0MiwgMC45NCknO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMzhiZGY4JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoc3RhdGUuc2ltVGhvdWdodCwgYnggKyBidyAqIDAuNSwgYnkgKyBiaCAqIDAuNSk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhcnRpY2xlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcGFydGljbGVzOiBQYXJ0aWNsZVtdKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwdCBvZiBwYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgcHQubGlmZSAvIHB0Lm1heExpZmUpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHB0LmNvbG9yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwdC54LCBwdC55LCBwdC5zaXplLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KHgsIHksIHcsIGgsIHIpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgTGV2ZWxEZWYsIFNpbUV2ZW50LCBTaW1QbGFuLCBXaWRnZXQgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gY2VudGVyT2YodzogV2lkZ2V0KTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgcmV0dXJuIHtcbiAgICB4OiB3LmNvbCArIHcuY29sU3BhbiAqIDAuNSxcbiAgICB5OiB3LnJvdyArIHcucm93U3BhbiAqIDAuNSxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlQW5kUGxhblNpbXVsYXRpb24obGV2ZWw6IExldmVsRGVmLCB3aWRnZXRzOiBXaWRnZXRbXSk6IFNpbVBsYW4ge1xuICBjb25zdCBhY3RpdmUgPSB3aWRnZXRzLmZpbHRlcigodykgPT4gIXcucmVtb3ZlZCk7XG4gIGNvbnN0IGNsdXR0ZXIgPSBhY3RpdmUuZmlsdGVyKCh3KSA9PiB3LnJvbGUgPT09ICdkaXN0cmFjdGlvbicpO1xuICBjb25zdCBwcmltYXJ5ID0gYWN0aXZlLmZpbmQoKHcpID0+IHcucm9sZSA9PT0gJ3ByaW1hcnknKTtcbiAgY29uc3Qgc2Vjb25kYXJ5ID0gYWN0aXZlLmZpbmQoKHcpID0+IHcucm9sZSA9PT0gJ3NlY29uZGFyeScpO1xuICBjb25zdCBmaWVsZHMgPSBhY3RpdmUuZmlsdGVyKCh3KSA9PiB3LnJvbGUgPT09ICdmaWVsZCcpLnNvcnQoKGEsIGIpID0+IGEucm93IC0gYi5yb3cpO1xuICBjb25zdCBkb29yID0gYWN0aXZlLmZpbmQoKHcpID0+IHcucm9sZSA9PT0gJ2Rvb3InKTtcblxuICBjb25zdCBldmVudHM6IFNpbUV2ZW50W10gPSBbXTtcbiAgY29uc3QgZGlhZ25vc3RpY3M6IHN0cmluZ1tdID0gW107XG5cbiAgbGV0IHQgPSAwLjA7XG4gIGxldCBiYXNlRWZmb3J0ID0gbGV2ZWwuaWQgPT09IDEgPyAzLjggOiBsZXZlbC5pZCA9PT0gMiA/IDMuNiA6IDQuMDtcbiAgbGV0IHBlbmFsdHkgPSAwO1xuXG4gIGxldCBjbHV0dGVyUGVuYWx0eSA9IDA7XG4gIGxldCBmaXR0c1BlbmFsdHkgPSAwO1xuICBsZXQgY29udHJhc3RQZW5hbHR5ID0gMDtcbiAgbGV0IGhpZXJhcmNoeVBlbmFsdHkgPSAwO1xuICBsZXQgZmVlZGJhY2tQZW5hbHR5ID0gMDtcbiAgbGV0IGFmZm9yZGFuY2VQZW5hbHR5ID0gMDtcbiAgbGV0IHRhYlBlbmFsdHkgPSAwO1xuXG4gIC8vIFN0YXJ0IGN1cnNvciBuZWFyIHRvcC1jZW50ZXIgaGVhZGVyXG4gIGV2ZW50cy5wdXNoKHtcbiAgICB0aW1lOiB0LFxuICAgIHg6IGxldmVsLmdyaWRDb2xzICogMC41LFxuICAgIHk6IDIuMCxcbiAgICBhY3Rpb246ICdtb3ZlJyxcbiAgICB0aG91Z2h0OiAnTGV0XFwncyBnZXQgdGhpcyBkb25lLi4uJyxcbiAgICBoZWF0SW50ZW5zaXR5OiAwLjI1LFxuICB9KTtcblxuICAvLyAxLiBDb2duaXRpdmUgTG9hZCAvIENsdXR0ZXIgZGlzdHJhY3Rpb25zXG4gIGNvbnN0IGNsdXR0ZXJQZXJJdGVtID0gbGV2ZWwuaWQgPT09IDEgPyAyLjIgOiBsZXZlbC5pZCA9PT0gMiA/IDEuNCA6IDIuMDtcbiAgZm9yIChjb25zdCBhZCBvZiBjbHV0dGVyKSB7XG4gICAgY29uc3QgYyA9IGNlbnRlck9mKGFkKTtcbiAgICB0ICs9IDAuNjU7XG4gICAgZXZlbnRzLnB1c2goe1xuICAgICAgdGltZTogdCxcbiAgICAgIHg6IGMueCxcbiAgICAgIHk6IGMueSxcbiAgICAgIGFjdGlvbjogJ2Rpc3RyYWN0JyxcbiAgICAgIHdpZGdldElkOiBhZC5pZCxcbiAgICAgIHRob3VnaHQ6ICdXaG9hLCB3aGF0IGlzIHRoaXMgYmFubmVyPyEnLFxuICAgICAgaGVhdEludGVuc2l0eTogMC44NSxcbiAgICB9KTtcbiAgICB0ICs9IGNsdXR0ZXJQZXJJdGVtIC0gMC42NTtcbiAgICBjbHV0dGVyUGVuYWx0eSArPSBjbHV0dGVyUGVySXRlbTtcbiAgfVxuICBpZiAoY2x1dHRlci5sZW5ndGggPiAwKSB7XG4gICAgZGlhZ25vc3RpY3MucHVzaChgUmVtb3ZlICR7Y2x1dHRlci5sZW5ndGh9IGRpc3RyYWN0aW5nIGJhbm5lciR7Y2x1dHRlci5sZW5ndGggPiAxID8gJ3MnIDogJyd9IChDb2duaXRpdmUgTG9hZCkuYCk7XG4gIH1cblxuICAvLyAyLiBOb3JtYW4gRG9vciBBZmZvcmRhbmNlIChMZXZlbCAyKVxuICBpZiAoZG9vcikge1xuICAgIGNvbnN0IGRjID0gY2VudGVyT2YoZG9vcik7XG4gICAgdCArPSAwLjY7XG4gICAgaWYgKCFkb29yLmFmZm9yZGFuY2VGaXhlZCkge1xuICAgICAgZXZlbnRzLnB1c2goe1xuICAgICAgICB0aW1lOiB0LFxuICAgICAgICB4OiBkYy54ICsgMi41LFxuICAgICAgICB5OiBkYy55LFxuICAgICAgICBhY3Rpb246ICdoZXNpdGF0ZScsXG4gICAgICAgIHdpZGdldElkOiBkb29yLmlkLFxuICAgICAgICB0aG91Z2h0OiAnV2h5IHdvblxcJ3QgdGhpcyBwdWxsIGhhbmRsZSBvcGVuPyEnLFxuICAgICAgICBoZWF0SW50ZW5zaXR5OiAxLjAsXG4gICAgICB9KTtcbiAgICAgIHQgKz0gMS40O1xuICAgICAgZXZlbnRzLnB1c2goe1xuICAgICAgICB0aW1lOiB0LFxuICAgICAgICB4OiBkYy54ICsgMi4zLFxuICAgICAgICB5OiBkYy55ICsgMC4zLFxuICAgICAgICBhY3Rpb246ICdtaXNjbGljaycsXG4gICAgICAgIHdpZGdldElkOiBkb29yLmlkLFxuICAgICAgICB0aG91Z2h0OiAnT2guLi4gaXQgc2F5cyBQVVNIIScsXG4gICAgICAgIGhlYXRJbnRlbnNpdHk6IDAuOTUsXG4gICAgICB9KTtcbiAgICAgIHQgKz0gMS4yO1xuICAgICAgYWZmb3JkYW5jZVBlbmFsdHkgKz0gMy4yO1xuICAgICAgZGlhZ25vc3RpY3MucHVzaCgnRml4IHRoZSBtaXNsZWFkaW5nIHB1bGwtaGFuZGxlIG9uIHRoZSBQVVNIIGRvb3IgKE5vcm1hbiBEb29yIEFmZm9yZGFuY2UpLicpO1xuICAgIH0gZWxzZSB7XG4gICAgICBldmVudHMucHVzaCh7XG4gICAgICAgIHRpbWU6IHQsXG4gICAgICAgIHg6IGRjLngsXG4gICAgICAgIHk6IGRjLnksXG4gICAgICAgIGFjdGlvbjogJ21vdmUnLFxuICAgICAgICB3aWRnZXRJZDogZG9vci5pZCxcbiAgICAgICAgdGhvdWdodDogJ0NsZWFyIFBVU0ggcGxhdGUgXHUyMDE0IGdvdCBpdCEnLFxuICAgICAgICBoZWF0SW50ZW5zaXR5OiAwLjI1LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgLy8gMy4gQ2hlY2sgS2V5Ym9hcmQgVGFiIEZsb3cgKExldmVsIDMpXG4gIGxldCB0YWJDbGVhbiA9IHRydWU7XG4gIGlmIChsZXZlbC50b29scy5pbmNsdWRlcygndGFiJykpIHtcbiAgICBjb25zdCB0YWJUYXJnZXRzID0gYWN0aXZlLmZpbHRlcigodykgPT4gdy5leHBlY3RlZFRhYk9yZGVyICE9PSB1bmRlZmluZWQpO1xuICAgIGNvbnN0IG1hdGNoZWQgPSB0YWJUYXJnZXRzLmZpbHRlcigodykgPT4gdy50YWJPcmRlciA9PT0gdy5leHBlY3RlZFRhYk9yZGVyKS5sZW5ndGg7XG4gICAgaWYgKG1hdGNoZWQgPCB0YWJUYXJnZXRzLmxlbmd0aCkge1xuICAgICAgdGFiQ2xlYW4gPSBmYWxzZTtcbiAgICAgIHRhYlBlbmFsdHkgPSBtYXRjaGVkID09PSAwID8gMi4yIDogMS4xO1xuICAgICAgZGlhZ25vc3RpY3MucHVzaCgnV2lyZSBLZXlib2FyZCBUYWIgb3JkZXIgKDEgXHUyMTkyIDIgXHUyMTkyIDMpIHVzaW5nIHRoZSBUYWIgRmxvdyB0b29sLicpO1xuICAgIH1cbiAgfVxuXG4gIC8vIDQuIEludGVyYWN0IHdpdGggZm9ybSBmaWVsZHNcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBmaWVsZHMubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBmID0gZmllbGRzW2ldO1xuICAgIGNvbnN0IGZjID0gY2VudGVyT2YoZik7XG5cbiAgICBpZiAobGV2ZWwudG9vbHMuaW5jbHVkZXMoJ3RhYicpICYmIHRhYkNsZWFuICYmIGYudGFiT3JkZXIgIT09IG51bGwpIHtcbiAgICAgIHQgKz0gMC40NTtcbiAgICAgIGV2ZW50cy5wdXNoKHtcbiAgICAgICAgdGltZTogdCxcbiAgICAgICAgeDogZmMueCxcbiAgICAgICAgeTogZmMueSxcbiAgICAgICAgYWN0aW9uOiAndGFiX2p1bXAnLFxuICAgICAgICB3aWRnZXRJZDogZi5pZCxcbiAgICAgICAgdGhvdWdodDogYFRhYiAke2YudGFiT3JkZXJ9IFx1MjAxNCBmYXN0IWAsXG4gICAgICAgIGhlYXRJbnRlbnNpdHk6IDAuMixcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0ICs9IDAuNztcbiAgICAgIGV2ZW50cy5wdXNoKHtcbiAgICAgICAgdGltZTogdCxcbiAgICAgICAgeDogZmMueCxcbiAgICAgICAgeTogZmMueSxcbiAgICAgICAgYWN0aW9uOiAnbW92ZScsXG4gICAgICAgIHdpZGdldElkOiBmLmlkLFxuICAgICAgICB0aG91Z2h0OiBpID09PSAwID8gJ0ZpbGxpbmcgdGhpcyBvdXQuLi4nIDogJ05leHQgZmllbGQuLi4nLFxuICAgICAgICBoZWF0SW50ZW5zaXR5OiAwLjMsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBpZiAoZi5jb250cmFzdE1vZGUgIT09ICdoaWdoJykge1xuICAgICAgdCArPSAxLjI7XG4gICAgICBjb250cmFzdFBlbmFsdHkgKz0gMS4yO1xuICAgICAgZXZlbnRzLnB1c2goe1xuICAgICAgICB0aW1lOiB0LFxuICAgICAgICB4OiBmYy54IC0gMS4yLFxuICAgICAgICB5OiBmYy55LFxuICAgICAgICBhY3Rpb246ICdoZXNpdGF0ZScsXG4gICAgICAgIHdpZGdldElkOiBmLmlkLFxuICAgICAgICB0aG91Z2h0OiAnU3F1aW50aW5nLi4uIHRleHQgaXMgdG9vIGZhaW50IScsXG4gICAgICAgIGhlYXRJbnRlbnNpdHk6IDAuNzUsXG4gICAgICB9KTtcbiAgICAgIGRpYWdub3N0aWNzLnB1c2goYEJvb3N0IGNvbnRyYXN0IG9uIFwiJHtmLmxhYmVsfVwiLmApO1xuICAgIH1cbiAgfVxuXG4gIC8vIElmIFRhYiBGbG93IHdhc24ndCB3aXJlZCBvbiBMZXZlbCAzLCBhZGQgY3Vyc29yIGh1bnRpbmcgdGltZVxuICBpZiAodGFiUGVuYWx0eSA+IDApIHtcbiAgICB0ICs9IHRhYlBlbmFsdHk7XG4gICAgZXZlbnRzLnB1c2goe1xuICAgICAgdGltZTogdCxcbiAgICAgIHg6IGxldmVsLmdyaWRDb2xzICogMC41LFxuICAgICAgeTogNy41LFxuICAgICAgYWN0aW9uOiAnaGVzaXRhdGUnLFxuICAgICAgdGhvdWdodDogJ1RhYiBrZXkgaXMgc3R1Y2sgXHUyMDE0IHN3aXRjaGluZyB0byBtb3VzZS4uLicsXG4gICAgICBoZWF0SW50ZW5zaXR5OiAwLjcsXG4gICAgfSk7XG4gIH1cblxuICAvLyA1LiBQcmltYXJ5IEFjdGlvbiBCdXR0b24gZXZhbHVhdGlvblxuICBjb25zdCBsYXN0RmllbGQgPSBmaWVsZHNbZmllbGRzLmxlbmd0aCAtIDFdO1xuICBjb25zdCBlcnJvckZpZWxkID0gZmllbGRzLmZpbmQoKGYpID0+IEJvb2xlYW4oZi5lcnJvclRleHQpKTtcblxuICBpZiAocHJpbWFyeSkge1xuICAgIGNvbnN0IHBjID0gY2VudGVyT2YocHJpbWFyeSk7XG4gICAgY29uc3QgYXJlYSA9IHByaW1hcnkuY29sU3BhbiAqIHByaW1hcnkucm93U3BhbjtcblxuICAgIC8vIEhpZXJhcmNoeSBjaGVjazogcHJpbWFyeSBzaG91bGQgc2l0IGJlbG93IHRoZSBsYXN0IGZvcm0gZmllbGRcbiAgICBjb25zdCBiZWxvd0ZpZWxkcyA9IGxhc3RGaWVsZCA/IHByaW1hcnkucm93ID49IGxhc3RGaWVsZC5yb3cgKyBsYXN0RmllbGQucm93U3BhbiA6IHByaW1hcnkucm93ID49IGxldmVsLmlkZWFsUHJpbWFyeU1pblJvdztcbiAgICBpZiAoIWJlbG93RmllbGRzKSB7XG4gICAgICBjb25zdCBocCA9IGxldmVsLmlkID09PSAxID8gMi40IDogbGV2ZWwuaWQgPT09IDIgPyAxLjYgOiAxLjg7XG4gICAgICBoaWVyYXJjaHlQZW5hbHR5ICs9IGhwO1xuICAgICAgdCArPSBocCAqIDAuNTtcbiAgICAgIGV2ZW50cy5wdXNoKHtcbiAgICAgICAgdGltZTogdCxcbiAgICAgICAgeDogbGV2ZWwuZ3JpZENvbHMgKiAwLjUsXG4gICAgICAgIHk6IChsYXN0RmllbGQgPyBsYXN0RmllbGQucm93ICsgbGFzdEZpZWxkLnJvd1NwYW4gKyAxIDogMTIpLFxuICAgICAgICBhY3Rpb246ICdoZXNpdGF0ZScsXG4gICAgICAgIHRob3VnaHQ6IGBXaGVyZSBpcyBcIiR7cHJpbWFyeS5sYWJlbH1cIj8gTG9va2luZyBhdCB0aGUgYm90dG9tLi4uYCxcbiAgICAgICAgaGVhdEludGVuc2l0eTogMC45LFxuICAgICAgfSk7XG4gICAgICB0ICs9IGhwICogMC41O1xuICAgICAgZGlhZ25vc3RpY3MucHVzaChgTW92ZSBcIiR7cHJpbWFyeS5sYWJlbH1cIiBiZWxvdyB0aGUgZm9ybSBmaWVsZHMgKFZpc3VhbCBIaWVyYXJjaHkpLmApO1xuICAgIH1cblxuICAgIC8vIFByaW1hcnkgYnV0dG9uIGFmZm9yZGFuY2UgKExldmVsIDIgY3J5cHRpYyBpY29uKVxuICAgIGlmICghcHJpbWFyeS5hZmZvcmRhbmNlRml4ZWQpIHtcbiAgICAgIGFmZm9yZGFuY2VQZW5hbHR5ICs9IDEuNjtcbiAgICAgIHQgKz0gMS42O1xuICAgICAgZXZlbnRzLnB1c2goe1xuICAgICAgICB0aW1lOiB0LFxuICAgICAgICB4OiBwYy54LFxuICAgICAgICB5OiBwYy55LFxuICAgICAgICBhY3Rpb246ICdoZXNpdGF0ZScsXG4gICAgICAgIHdpZGdldElkOiBwcmltYXJ5LmlkLFxuICAgICAgICB0aG91Z2h0OiAnV2FpdCwgd2hhdCBkb2VzIFwiP1wiIG1lYW4/JyxcbiAgICAgICAgaGVhdEludGVuc2l0eTogMC44NSxcbiAgICAgIH0pO1xuICAgICAgZGlhZ25vc3RpY3MucHVzaChgVXNlIEFmZm9yZGFuY2UgdG9vbCBvbiBcIiR7cHJpbWFyeS5sYWJlbH1cIiB0byBtYWtlIGl0cyBhY3Rpb24gb2J2aW91cy5gKTtcbiAgICB9XG5cbiAgICAvLyBDb2xvcmJsaW5kIC8gQ29udHJhc3QgY29uZnVzaW9uIG9uIFByaW1hcnkgJiBTZWNvbmRhcnlcbiAgICBpZiAocHJpbWFyeS5jb250cmFzdE1vZGUgIT09ICdoaWdoJykge1xuICAgICAgY29uc3QgY3AgPSBsZXZlbC5pZCA9PT0gMSA/IDIuMiA6IGxldmVsLmlkID09PSAyID8gMS4yIDogMy40O1xuICAgICAgY29udHJhc3RQZW5hbHR5ICs9IGNwO1xuICAgICAgaWYgKHNlY29uZGFyeSAmJiBzZWNvbmRhcnkuY29udHJhc3RNb2RlID09PSAnY29uZnVzaW5nX3JnJykge1xuICAgICAgICBjb25zdCBzYyA9IGNlbnRlck9mKHNlY29uZGFyeSk7XG4gICAgICAgIHQgKz0gY3AgKiAwLjU1O1xuICAgICAgICBldmVudHMucHVzaCh7XG4gICAgICAgICAgdGltZTogdCxcbiAgICAgICAgICB4OiBzYy54LFxuICAgICAgICAgIHk6IHNjLnksXG4gICAgICAgICAgYWN0aW9uOiAnbWlzY2xpY2snLFxuICAgICAgICAgIHdpZGdldElkOiBzZWNvbmRhcnkuaWQsXG4gICAgICAgICAgdGhvdWdodDogJ1dhaXRcdTIwMTR3aGljaCBwaWxsIGlzIEJ1eSB2cyBDYW5jZWw/IScsXG4gICAgICAgICAgaGVhdEludGVuc2l0eTogMC45NSxcbiAgICAgICAgfSk7XG4gICAgICAgIHQgKz0gY3AgKiAwLjQ1O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdCArPSBjcDtcbiAgICAgICAgZXZlbnRzLnB1c2goe1xuICAgICAgICAgIHRpbWU6IHQsXG4gICAgICAgICAgeDogcGMueCAtIDAuOCxcbiAgICAgICAgICB5OiBwYy55LFxuICAgICAgICAgIGFjdGlvbjogJ2hlc2l0YXRlJyxcbiAgICAgICAgICB3aWRnZXRJZDogcHJpbWFyeS5pZCxcbiAgICAgICAgICB0aG91Z2h0OiAnVGhpcyBidXR0b24gYmxlbmRzIGludG8gdGhlIHBhZ2UhJyxcbiAgICAgICAgICBoZWF0SW50ZW5zaXR5OiAwLjg1LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIGRpYWdub3N0aWNzLnB1c2goYEJvb3N0IGNvbnRyYXN0IG9uIFwiJHtwcmltYXJ5LmxhYmVsfVwiIHNvIGl0IHN0YW5kcyBvdXQgY2xlYXJseS5gKTtcbiAgICB9XG5cbiAgICBpZiAoc2Vjb25kYXJ5ICYmIHNlY29uZGFyeS5jb250cmFzdE1vZGUgIT09ICdoaWdoJykge1xuICAgICAgY29uc3Qgc3AgPSAyLjI7XG4gICAgICBjb250cmFzdFBlbmFsdHkgKz0gc3A7XG4gICAgICBjb25zdCBzYyA9IGNlbnRlck9mKHNlY29uZGFyeSk7XG4gICAgICB0ICs9IHNwO1xuICAgICAgZXZlbnRzLnB1c2goe1xuICAgICAgICB0aW1lOiB0LFxuICAgICAgICB4OiBzYy54LFxuICAgICAgICB5OiBzYy55LFxuICAgICAgICBhY3Rpb246ICdoZXNpdGF0ZScsXG4gICAgICAgIHdpZGdldElkOiBzZWNvbmRhcnkuaWQsXG4gICAgICAgIHRob3VnaHQ6ICdDYW5jZWwgbG9va3MganVzdCBsaWtlIHRoZSBCdXkgYnV0dG9uIScsXG4gICAgICAgIGhlYXRJbnRlbnNpdHk6IDAuODUsXG4gICAgICB9KTtcbiAgICAgIGRpYWdub3N0aWNzLnB1c2goJ1VzZSBDb250cmFzdCB0b29sIG9uIFwiQ2FuY2VsXCIgc28gaXQgaXMgdmlzdWFsbHkgZGlzdGluY3QgZnJvbSB0aGUgcHJpbWFyeSBidXR0b24uJyk7XG4gICAgfVxuXG4gICAgLy8gRml0dHMncyBMYXcgdGFyZ2V0IHNpemUgY2hlY2tcbiAgICBjb25zdCBtaW5BcmVhID0gbGV2ZWwuaWRlYWxQcmltYXJ5TWluQXJlYTtcbiAgICBpZiAoYXJlYSA8IG1pbkFyZWEpIHtcbiAgICAgIGNvbnN0IGZ1bGxQZW5hbHR5ID0gbGV2ZWwuaWQgPT09IDEgPyAyLjYgOiAxLjY7XG4gICAgICBjb25zdCBmcCA9IGFyZWEgPCBtaW5BcmVhICogMC41NSA/IGZ1bGxQZW5hbHR5IDogZnVsbFBlbmFsdHkgKiAwLjU7XG4gICAgICBmaXR0c1BlbmFsdHkgKz0gZnA7XG4gICAgICB0ICs9IGZwICogMC41O1xuICAgICAgZXZlbnRzLnB1c2goe1xuICAgICAgICB0aW1lOiB0LFxuICAgICAgICB4OiBwYy54ICsgcHJpbWFyeS5jb2xTcGFuICogMC41NSArIDAuNCxcbiAgICAgICAgeTogcGMueSArIDAuMzUsXG4gICAgICAgIGFjdGlvbjogJ21pc2NsaWNrJyxcbiAgICAgICAgd2lkZ2V0SWQ6IHByaW1hcnkuaWQsXG4gICAgICAgIHRob3VnaHQ6ICdPb3BzISBNaXNzZWRcdTIwMTRidXR0b24gaXMgd2F5IHRvbyBzbWFsbCEnLFxuICAgICAgICBoZWF0SW50ZW5zaXR5OiAwLjk1LFxuICAgICAgfSk7XG4gICAgICB0ICs9IGZwICogMC41O1xuICAgICAgZGlhZ25vc3RpY3MucHVzaChgRW5sYXJnZSBcIiR7cHJpbWFyeS5sYWJlbH1cIiB3aXRoIFNpemUgKyAoRml0dHMncyBMYXcpLmApO1xuICAgIH1cblxuICAgIC8vIEZlZWRiYWNrIExvb3A6IGluY29tcGxldGUgZmllbGQgdGVzdFxuICAgIGlmIChlcnJvckZpZWxkKSB7XG4gICAgICBjb25zdCBlZmMgPSBjZW50ZXJPZihlcnJvckZpZWxkKTtcbiAgICAgIGlmICghZXJyb3JGaWVsZC5mZWVkYmFja0VuYWJsZWQpIHtcbiAgICAgICAgY29uc3QgZnAgPSBsZXZlbC5pZCA9PT0gMSA/IDIuMCA6IGxldmVsLmlkID09PSAyID8gMC42IDogMC43O1xuICAgICAgICBmZWVkYmFja1BlbmFsdHkgKz0gZnA7XG4gICAgICAgIHQgKz0gZnAgKiAwLjU7XG4gICAgICAgIGV2ZW50cy5wdXNoKHtcbiAgICAgICAgICB0aW1lOiB0LFxuICAgICAgICAgIHg6IHBjLngsXG4gICAgICAgICAgeTogcGMueSxcbiAgICAgICAgICBhY3Rpb246ICdlcnJvcl9zdGFsbCcsXG4gICAgICAgICAgd2lkZ2V0SWQ6IHByaW1hcnkuaWQsXG4gICAgICAgICAgdGhvdWdodDogJ05vdGhpbmcgaGFwcGVuZWQ/ISBEaWQgaXQgZnJlZXplPycsXG4gICAgICAgICAgaGVhdEludGVuc2l0eTogMS4wLFxuICAgICAgICB9KTtcbiAgICAgICAgdCArPSBmcCAqIDAuNTtcbiAgICAgICAgZXZlbnRzLnB1c2goe1xuICAgICAgICAgIHRpbWU6IHQsXG4gICAgICAgICAgeDogZWZjLngsXG4gICAgICAgICAgeTogZWZjLnksXG4gICAgICAgICAgYWN0aW9uOiAnaGVzaXRhdGUnLFxuICAgICAgICAgIHdpZGdldElkOiBlcnJvckZpZWxkLmlkLFxuICAgICAgICAgIHRob3VnaHQ6ICdPaCEgSSBtaXNzZWQgYSByZXF1aXJlZCBmaWVsZCEnLFxuICAgICAgICAgIGhlYXRJbnRlbnNpdHk6IDAuNzUsXG4gICAgICAgIH0pO1xuICAgICAgICBkaWFnbm9zdGljcy5wdXNoKGBFbmFibGUgRmVlZGJhY2sgb24gXCIke2Vycm9yRmllbGQubGFiZWx9XCIgdG8gc2hvdyBpbmxpbmUgcmVkIGVycm9yIHRleHQuYCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBJbmxpbmUgZXJyb3IgaGlnaGxpZ2h0cyBpbnN0YW50bHkgYW5kIHVzZXIgZml4ZXMgaW4gMC40cyFcbiAgICAgICAgdCArPSAwLjM1O1xuICAgICAgICBldmVudHMucHVzaCh7XG4gICAgICAgICAgdGltZTogdCxcbiAgICAgICAgICB4OiBlZmMueCxcbiAgICAgICAgICB5OiBlZmMueSxcbiAgICAgICAgICBhY3Rpb246ICdpbmxpbmVfZXJyb3InLFxuICAgICAgICAgIHdpZGdldElkOiBlcnJvckZpZWxkLmlkLFxuICAgICAgICAgIHRob3VnaHQ6ICdJbnN0YW50IHJlZCBhbGVydCBcdTIwMTQgZml4ZWQhJyxcbiAgICAgICAgICBoZWF0SW50ZW5zaXR5OiAwLjM1LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBGaW5hbCBjbGljayBvbiBQcmltYXJ5IGJ1dHRvblxuICAgIGlmICghcHJpbWFyeS5mZWVkYmFja0VuYWJsZWQpIHtcbiAgICAgIGNvbnN0IGJwID0gbGV2ZWwuaWQgPT09IDEgPyAxLjAgOiBsZXZlbC5pZCA9PT0gMiA/IDAuNiA6IDAuNztcbiAgICAgIGZlZWRiYWNrUGVuYWx0eSArPSBicDtcbiAgICAgIHQgKz0gYnA7XG4gICAgICBldmVudHMucHVzaCh7XG4gICAgICAgIHRpbWU6IHQsXG4gICAgICAgIHg6IHBjLngsXG4gICAgICAgIHk6IHBjLnksXG4gICAgICAgIGFjdGlvbjogJ2hlc2l0YXRlJyxcbiAgICAgICAgd2lkZ2V0SWQ6IHByaW1hcnkuaWQsXG4gICAgICAgIHRob3VnaHQ6ICdXYWl0Li4uIGRpZCBteSBjbGljayByZWdpc3Rlcj8nLFxuICAgICAgICBoZWF0SW50ZW5zaXR5OiAwLjcsXG4gICAgICB9KTtcbiAgICAgIGRpYWdub3N0aWNzLnB1c2goYEVuYWJsZSBGZWVkYmFjayBvbiBcIiR7cHJpbWFyeS5sYWJlbH1cIiBmb3IgYSBjbGVhciBjbGljayByaXBwbGUgcHVsc2UuYCk7XG4gICAgfVxuXG4gICAgLy8gRmluYWwgc3VjY2VzcyBjbGlja1xuICAgIHQgKz0gMC41NTtcbiAgICBldmVudHMucHVzaCh7XG4gICAgICB0aW1lOiB0LFxuICAgICAgeDogcGMueCxcbiAgICAgIHk6IHBjLnksXG4gICAgICBhY3Rpb246ICdjbGlja19zdWNjZXNzJyxcbiAgICAgIHdpZGdldElkOiBwcmltYXJ5LmlkLFxuICAgICAgdGhvdWdodDogcHJpbWFyeS5mZWVkYmFja0VuYWJsZWQgPyAnUmlwcGxlIGNvbmZpcm1lZCEgRWZmb3J0bGVzcyEnIDogJ0ZpbmFsbHkgd29ya2VkIScsXG4gICAgICBoZWF0SW50ZW5zaXR5OiAwLjMsXG4gICAgfSk7XG4gIH1cblxuICBwZW5hbHR5ID1cbiAgICBjbHV0dGVyUGVuYWx0eSArXG4gICAgZml0dHNQZW5hbHR5ICtcbiAgICBjb250cmFzdFBlbmFsdHkgK1xuICAgIGhpZXJhcmNoeVBlbmFsdHkgK1xuICAgIGZlZWRiYWNrUGVuYWx0eSArXG4gICAgYWZmb3JkYW5jZVBlbmFsdHkgK1xuICAgIHRhYlBlbmFsdHk7XG5cbiAgY29uc3QgdG90YWxUaW1lID0gTWF0aC5yb3VuZCgoYmFzZUVmZm9ydCArIHBlbmFsdHkpICogMTApIC8gMTA7XG5cbiAgLy8gTm9ybWFsaXplIGV2ZW50IHRpbWVzdGFtcHMgc21vb3RobHkgdG8gbWF0Y2ggdG90YWxUaW1lXG4gIGNvbnN0IHJhd0VuZCA9IGV2ZW50cy5sZW5ndGggPiAwID8gZXZlbnRzW2V2ZW50cy5sZW5ndGggLSAxXS50aW1lIDogMTtcbiAgY29uc3Qgc2NhbGUgPSByYXdFbmQgPiAwID8gdG90YWxUaW1lIC8gcmF3RW5kIDogMTtcbiAgZm9yIChjb25zdCBldiBvZiBldmVudHMpIHtcbiAgICBldi50aW1lID0gZXYudGltZSAqIHNjYWxlO1xuICB9XG5cbiAgY29uc3QgcmVkdWN0aW9uUGN0ID0gTWF0aC5tYXgoXG4gICAgMCxcbiAgICBNYXRoLnJvdW5kKCgobGV2ZWwuYmFzZWxpbmVUaW1lIC0gdG90YWxUaW1lKSAvIGxldmVsLmJhc2VsaW5lVGltZSkgKiAxMDApXG4gICk7XG4gIGNvbnN0IHBhc3NlZCA9IHJlZHVjdGlvblBjdCA+PSBsZXZlbC50YXJnZXRSZWR1Y3Rpb25QY3Q7XG5cbiAgcmV0dXJuIHtcbiAgICB0b3RhbFRpbWUsXG4gICAgcmVkdWN0aW9uUGN0LFxuICAgIHBhc3NlZCxcbiAgICBldmVudHMsXG4gICAgZGlhZ25vc3RpY3MsXG4gICAgc2NvcmVCcmVha2Rvd246IHtcbiAgICAgIGNsdXR0ZXI6IGNsdXR0ZXJQZW5hbHR5ID09PSAwID8gMTAwIDogMCxcbiAgICAgIGZpdHRzOiBmaXR0c1BlbmFsdHkgPT09IDAgPyAxMDAgOiA0MCxcbiAgICAgIGNvbnRyYXN0OiBjb250cmFzdFBlbmFsdHkgPT09IDAgPyAxMDAgOiAwLFxuICAgICAgaGllcmFyY2h5OiBoaWVyYXJjaHlQZW5hbHR5ID09PSAwID8gMTAwIDogMCxcbiAgICAgIGZlZWRiYWNrOiBmZWVkYmFja1BlbmFsdHkgPT09IDAgPyAxMDAgOiAwLFxuICAgICAgYWZmb3JkYW5jZTogYWZmb3JkYW5jZVBlbmFsdHkgPT09IDAgPyAxMDAgOiAwLFxuICAgICAgdGFiTmF2OiB0YWJQZW5hbHR5ID09PSAwID8gMTAwIDogMCxcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTdHVkaW9BdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ09OQ0VQVFMgfSBmcm9tICcuL2NvbmNlcHRzJztcbmltcG9ydCB7IExFVkVMUywgY2xvbmVMZXZlbFdpZGdldHMgfSBmcm9tICcuL2xldmVscyc7XG5pbXBvcnQgeyBTdHVkaW9SZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHsgZXZhbHVhdGVBbmRQbGFuU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQge1xuICBIZWF0bWFwUG9pbnQsXG4gIExldmVsRGVmLFxuICBQYXJ0aWNsZSxcbiAgUmlwcGxlRWZmZWN0LFxuICBTYXZlRGF0YSxcbiAgU2ltUGxhbixcbiAgVG9vbElkLFxuICBXaWRnZXQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBUT09MX01FVEE6IFJlY29yZDxUb29sSWQsIHsgbGFiZWw6IHN0cmluZzsgaWNvbjogc3RyaW5nOyB0aXA6IHN0cmluZyB9PiA9IHtcbiAgbW92ZTogeyBsYWJlbDogJ01vdmUnLCBpY29uOiAnXHUyNzI1JywgdGlwOiAnRHJhZyBlbGVtZW50cyB0byBmaXggVmlzdWFsIEhpZXJhcmNoeScgfSxcbiAgcmVzaXplOiB7IGxhYmVsOiAnU2l6ZSArJywgaWNvbjogJ1x1MjkyMicsIHRpcDogXCJFbmxhcmdlIGJ1dHRvbnMgKEZpdHRzJ3MgTGF3KVwiIH0sXG4gIGNvbnRyYXN0OiB7IGxhYmVsOiAnQ29udHJhc3QnLCBpY29uOiAnXHUyNUQwJywgdGlwOiAnQXBwbHkgQ29sb3JibGluZC1TYWZlIEhpZ2ggQ29udHJhc3QnIH0sXG4gIGRlY2x1dHRlcjogeyBsYWJlbDogJ0RlY2x1dHRlcicsIGljb246ICdcdTI3MjYnLCB0aXA6ICdSZW1vdmUgZGlzdHJhY3Rpb25zIChDb2duaXRpdmUgTG9hZCknIH0sXG4gIGZlZWRiYWNrOiB7IGxhYmVsOiAnRmVlZGJhY2snLCBpY29uOiAnXHUyNkExJywgdGlwOiAnQWRkIGNsaWNrIHJpcHBsZXMgJiByZWQgZXJyb3IgYWxlcnRzJyB9LFxuICBhZmZvcmRhbmNlOiB7IGxhYmVsOiAnQWZmb3JkYW5jZScsIGljb246ICdcdUQ4M0RcdURFQUEnLCB0aXA6ICdGaXggTm9ybWFuIERvb3JzICYgY3J5cHRpYyBpY29ucycgfSxcbiAgdGFiOiB7IGxhYmVsOiAnVGFiIEZsb3cnLCBpY29uOiAnXHUyMUU1JywgdGlwOiAnV2lyZSBLZXlib2FyZCBUYWIgb3JkZXIgKDEgXHUyMTkyIDIgXHUyMTkyIDMpJyB9LFxufTtcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaGVzdExldmVsVW5sb2NrZWQ6IDEsXG4gIGNvbXBsZXRlZExldmVsczogW10sXG4gIGJlc3RSZWR1Y3Rpb25zOiB7fSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgdG90YWxTY29yZTogMCxcbn07XG5cbmNsYXNzIFVYU3R1ZGlvR2FtZSB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSByZW5kZXJlcjogU3R1ZGlvUmVuZGVyZXI7XG4gIHByaXZhdGUgYXVkaW86IFN0dWRpb0F1ZGlvO1xuICBwcml2YXRlIHNhdmU6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG5cbiAgcHJpdmF0ZSBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBsZXZlbEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBsZXZlbDogTGV2ZWxEZWYgPSBMRVZFTFNbMF07XG4gIHByaXZhdGUgd2lkZ2V0czogV2lkZ2V0W10gPSBjbG9uZUxldmVsV2lkZ2V0cyhMRVZFTFNbMF0pO1xuICBwcml2YXRlIGFjdGl2ZVRvb2w6IFRvb2xJZCA9ICdtb3ZlJztcbiAgcHJpdmF0ZSBjb2xvcmJsaW5kTGVucyA9IGZhbHNlO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIC8vIFR1dG9yaWFsIHN0YXRlIChMZXZlbCAxKVxuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDA7XG4gIHByaXZhdGUgaGFzUnVuSW5pdGlhbFRlc3QgPSBmYWxzZTtcblxuICAvLyBQb2ludGVyICYgRHJhZyBzdGF0ZVxuICBwcml2YXRlIGhvdmVyZWRXaWRnZXRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2VsZWN0ZWRXaWRnZXRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ2dpbmdXaWRnZXRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ09mZnNldENvbCA9IDA7XG4gIHByaXZhdGUgZHJhZ09mZnNldFJvdyA9IDA7XG4gIHByaXZhdGUgZHJhZ0NvbCA9IDA7XG4gIHByaXZhdGUgZHJhZ1JvdyA9IDA7XG4gIHByaXZhdGUgcG9pbnRlcklzQ29hcnNlID0gZmFsc2U7XG5cbiAgLy8gU2ltdWxhdGlvbiBwbGF5YmFjayBzdGF0ZVxuICBwcml2YXRlIHNpbVJ1bm5pbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaW1BY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaW1FbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBzaW1QbGFuOiBTaW1QbGFuIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2ltRXZlbnRJbmRleCA9IDA7XG4gIHByaXZhdGUgc2ltQ3Vyc29yWCA9IDY7XG4gIHByaXZhdGUgc2ltQ3Vyc29yWSA9IDI7XG4gIHByaXZhdGUgc2ltVGhvdWdodCA9ICcnO1xuICBwcml2YXRlIGN1cnJlbnRUaW1lRGlzcGxheSA9IDE4LjQ7XG4gIHByaXZhdGUgY3VycmVudFJlZHVjdGlvblBjdCA9IDA7XG4gIHByaXZhdGUgdGFiQ291bnRlciA9IDE7XG5cbiAgLy8gVmlzdWFsIGVmZmVjdHNcbiAgcHJpdmF0ZSBoZWF0bWFwOiBIZWF0bWFwUG9pbnRbXSA9IFtdO1xuICBwcml2YXRlIHJpcHBsZXM6IFJpcHBsZUVmZmVjdFtdID0gW107XG4gIHByaXZhdGUgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgY2xvY2sgPSAwO1xuICBwcml2YXRlIGxhc3RSYWZUaW1lID0gMDtcblxuICAvLyBET00gcmVmc1xuICBwcml2YXRlIHVpTGF5ZXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbE92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbENvbnRlbnQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b29sQmFyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUnVuVGVzdCE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkNiTGVucyE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtZW50b3JCYW5uZXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtZW50b3JUYWchOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtZW50b3JNc2chOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRMZXZlbEJhZGdlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkTGV2ZWxUaXRsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEJhc2VsaW5lITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQ3VycmVudCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFJlZHVjdGlvbiE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEdvYWxCYXIhOiBIVE1MRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdHVkaW8tY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBTdHVkaW9SZW5kZXJlcih0aGlzLmNhbnZhcyk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBTdHVkaW9BdWRpbygpO1xuICAgIHRoaXMucG9pbnRlcklzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuXG4gICAgdGhpcy5iaW5kRE9NKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5leHBvc2VXaW5kb3dHYW1lKCk7XG4gICAgdGhpcy5pbml0QXN5bmMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZERPTSgpOiB2b2lkIHtcbiAgICB0aGlzLnVpTGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktbGF5ZXInKSE7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgICB0aGlzLm1vZGFsT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1vdmVybGF5JykhO1xuICAgIHRoaXMubW9kYWxDb250ZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWNvbnRlbnQnKSE7XG4gICAgdGhpcy50b29sQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2wtYmFyJykhO1xuICAgIHRoaXMuYnRuUnVuVGVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcnVuLXRlc3QnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bkNiTGVucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2ItbGVucycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMubWVudG9yQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci1iYW5uZXInKSE7XG4gICAgdGhpcy5tZW50b3JUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWVudG9yLXRhZycpITtcbiAgICB0aGlzLm1lbnRvck1zZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZW50b3ItbXNnJykhO1xuICAgIHRoaXMuaHVkTGV2ZWxCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwtYmFkZ2UnKSE7XG4gICAgdGhpcy5odWRMZXZlbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sZXZlbC10aXRsZScpITtcbiAgICB0aGlzLmh1ZEJhc2VsaW5lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iYXNlbGluZScpITtcbiAgICB0aGlzLmh1ZEN1cnJlbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWN1cnJlbnQnKSE7XG4gICAgdGhpcy5odWRSZWR1Y3Rpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJlZHVjdGlvbicpITtcbiAgICB0aGlzLmh1ZEdvYWxCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWdvYWwtYmFyJykhO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBpbml0QXN5bmMoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyZXIucmVzaXplKHRoaXMubGV2ZWwuZ3JpZENvbHMsIHRoaXMubGV2ZWwuZ3JpZFJvd3MpO1xuXG4gICAgY29uc3QgbG9hZGVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVEYXRhPigndXhfc3R1ZGlvX3NhdmUnLCBERUZBVUxUX1NBVkUpO1xuICAgIGlmIChsb2FkZWQgJiYgdHlwZW9mIGxvYWRlZCA9PT0gJ29iamVjdCcpIHtcbiAgICAgIHRoaXMuc2F2ZSA9IHtcbiAgICAgICAgLi4uc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSksXG4gICAgICAgIC4uLmxvYWRlZCxcbiAgICAgICAgY29tcGxldGVkTGV2ZWxzOiBBcnJheS5pc0FycmF5KGxvYWRlZC5jb21wbGV0ZWRMZXZlbHMpID8gbG9hZGVkLmNvbXBsZXRlZExldmVscyA6IFtdLFxuICAgICAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkobG9hZGVkLnNlZW5Db25jZXB0cykgPyBsb2FkZWQuc2VlbkNvbmNlcHRzIDogW10sXG4gICAgICAgIGJlc3RSZWR1Y3Rpb25zOiBsb2FkZWQuYmVzdFJlZHVjdGlvbnMgJiYgdHlwZW9mIGxvYWRlZC5iZXN0UmVkdWN0aW9ucyA9PT0gJ29iamVjdCcgPyBsb2FkZWQuYmVzdFJlZHVjdGlvbnMgOiB7fSxcbiAgICAgICAgdG90YWxTY29yZTogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC50b3RhbFNjb3JlKSA/IGxvYWRlZC50b3RhbFNjb3JlIDogMCxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyB1eF9zdHVkaW9fc2F2ZTogdGhpcy5zYXZlIH0pLCB7IGludGVydmFsTXM6IDEyMDAwIH0pO1xuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuXG4gICAgdGhpcy5sYXN0UmFmVGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgobm93KSA9PiB0aGlzLmxvb3Aobm93KSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHtcbiAgICAgIHRoaXMucmVuZGVyZXIucmVzaXplKHRoaXMubGV2ZWwuZ3JpZENvbHMsIHRoaXMubGV2ZWwuZ3JpZFJvd3MpO1xuICAgIH0pO1xuXG4gICAgLy8gU3RhcnQgR2FtZSBidXR0b25cbiAgICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtZ2FtZScpITtcbiAgICBzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndXBncmFkZScpO1xuICAgICAgdGhpcy5zdGFydEdhbWUoMCk7XG4gICAgfSk7XG5cbiAgICAvLyBSdW4gVXNlciBUZXN0IGJ1dHRvblxuICAgIHRoaXMuYnRuUnVuVGVzdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMucnVuU2ltdWxhdGlvbigpO1xuICAgIH0pO1xuXG4gICAgLy8gQ29sb3JibGluZCBMZW5zIHRvZ2dsZVxuICAgIHRoaXMuYnRuQ2JMZW5zLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5jb2xvcmJsaW5kTGVucyA9ICF0aGlzLmNvbG9yYmxpbmRMZW5zO1xuICAgICAgdGhpcy5idG5DYkxlbnMuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy5jb2xvcmJsaW5kTGVucyk7XG4gICAgfSk7XG5cbiAgICAvLyBHbG9zc2FyeSBidXR0b25cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5zaG93R2xvc3NhcnlNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgLy8gUmVzZXQgbGV2ZWwgYnV0dG9uXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnZGVjbHV0dGVyJyk7XG4gICAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLmxldmVsSW5kZXgsIGZhbHNlKTtcbiAgICB9KTtcblxuICAgIC8vIE11dGUgYnV0dG9uXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICB9KTtcblxuICAgIC8vIENhbnZhcyBwb2ludGVyIGludGVyYWN0aW9ucyAodW5pZmllZCBtb3VzZSArIHRvdWNoKVxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHRoaXMub25Qb2ludGVyRG93bihlKSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHRoaXMub25Qb2ludGVyTW92ZShlKSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsICgpID0+IHRoaXMub25Qb2ludGVyVXAoKSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgKFNwYWNlIHRvIHRlc3QsIDEtNyBmb3IgdG9vbHMsIEVzY2FwZSB0byBjbG9zZSBtb2RhbClcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgICB0aGlzLnN0YXJ0R2FtZSgwKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKCF0aGlzLm1vZGFsT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScgfHwgZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGNvbnN0IGJ0biA9IHRoaXMubW9kYWxDb250ZW50LnF1ZXJ5U2VsZWN0b3IoJ2J1dHRvbicpO1xuICAgICAgICAgIGlmIChidG4pIGJ0bi5jbGljaygpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmIChlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5ydW5TaW11bGF0aW9uKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID49ICcxJyAmJiBlLmtleSA8PSAnNycpIHtcbiAgICAgICAgY29uc3QgaWR4ID0gcGFyc2VJbnQoZS5rZXksIDEwKSAtIDE7XG4gICAgICAgIGlmIChpZHggPCB0aGlzLmxldmVsLnRvb2xzLmxlbmd0aCkge1xuICAgICAgICAgIHRoaXMuc2VsZWN0VG9vbCh0aGlzLmxldmVsLnRvb2xzW2lkeF0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0R2FtZShsZXZlbElkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy51aUxheWVyLnN0eWxlLmRpc3BsYXkgPSAnZmxleCc7XG4gICAgdGhpcy5sb2FkTGV2ZWwobGV2ZWxJZHgsIHRydWUpO1xuICB9XG5cbiAgcHVibGljIGxvYWRMZXZlbChsZXZlbElkeDogbnVtYmVyLCBzaG93SW50cm9Db25jZXB0ID0gdHJ1ZSk6IHZvaWQge1xuICAgIHRoaXMubGV2ZWxJbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBsZXZlbElkeCkpO1xuICAgIHRoaXMubGV2ZWwgPSBMRVZFTFNbdGhpcy5sZXZlbEluZGV4XTtcbiAgICB0aGlzLndpZGdldHMgPSBjbG9uZUxldmVsV2lkZ2V0cyh0aGlzLmxldmVsKTtcbiAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSh0aGlzLmxldmVsLmdyaWRDb2xzLCB0aGlzLmxldmVsLmdyaWRSb3dzKTtcblxuICAgIHRoaXMuYWN0aXZlVG9vbCA9IHRoaXMubGV2ZWwudG9vbHNbMF07XG4gICAgdGhpcy5zaW1SdW5uaW5nID0gZmFsc2U7XG4gICAgdGhpcy5zaW1BY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnNpbVBsYW4gPSBudWxsO1xuICAgIHRoaXMuaGVhdG1hcCA9IFtdO1xuICAgIHRoaXMucmlwcGxlcyA9IFtdO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgdGhpcy5kcmFnZ2luZ1dpZGdldElkID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkV2lkZ2V0SWQgPSBudWxsO1xuICAgIHRoaXMuY29sb3JibGluZExlbnMgPSBmYWxzZTtcbiAgICB0aGlzLnRhYkNvdW50ZXIgPSAxO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB0aGlzLmhhc1J1bkluaXRpYWxUZXN0ID0gZmFsc2U7XG5cbiAgICB0aGlzLmN1cnJlbnRUaW1lRGlzcGxheSA9IHRoaXMubGV2ZWwuYmFzZWxpbmVUaW1lO1xuICAgIHRoaXMuY3VycmVudFJlZHVjdGlvblBjdCA9IDA7XG5cbiAgICB0aGlzLmJ0bkNiTGVucy5zdHlsZS5kaXNwbGF5ID0gdGhpcy5sZXZlbC5zdXBwb3J0c0NvbG9yYmxpbmRMZW5zID8gJ2lubGluZS1mbGV4JyA6ICdub25lJztcbiAgICB0aGlzLmJ0bkNiTGVucy5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcblxuICAgIHRoaXMucmVidWlsZFRvb2xiYXIoKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIHRoaXMudXBkYXRlTWVudG9yQmFubmVyKCk7XG4gICAgdGhpcy5zeW5jV2luZG93R2FtZSgpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiB7XG4gICAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSh0aGlzLmxldmVsLmdyaWRDb2xzLCB0aGlzLmxldmVsLmdyaWRSb3dzKTtcbiAgICB9KTtcblxuICAgIGlmIChzaG93SW50cm9Db25jZXB0ICYmICF0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKHRoaXMubGV2ZWwuaW50cm9Db25jZXB0KSkge1xuICAgICAgdGhpcy5zaG93Q29uY2VwdE1vZGFsKHRoaXMubGV2ZWwuaW50cm9Db25jZXB0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRUb29sYmFyKCk6IHZvaWQge1xuICAgIHRoaXMudG9vbEJhci5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHRvb2xJZCBvZiB0aGlzLmxldmVsLnRvb2xzKSB7XG4gICAgICBjb25zdCBtZXRhID0gVE9PTF9NRVRBW3Rvb2xJZF07XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAndG9vbC1idG4nO1xuICAgICAgYnRuLmRhdGFzZXQudG9vbCA9IHRvb2xJZDtcbiAgICAgIGJ0bi50aXRsZSA9IG1ldGEudGlwO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cInRvb2wtaWNvblwiPiR7bWV0YS5pY29ufTwvc3Bhbj48c3Bhbj4ke21ldGEubGFiZWx9PC9zcGFuPmA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgdGhpcy5zZWxlY3RUb29sKHRvb2xJZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMudG9vbEJhci5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgICB0aGlzLmhpZ2hsaWdodEFjdGl2ZVRvb2woKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RUb29sKHRvb2w6IFRvb2xJZCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sZXZlbC50b29scy5pbmNsdWRlcyh0b29sKSkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlVG9vbCA9IHRvb2w7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgIHRoaXMuaGlnaGxpZ2h0QWN0aXZlVG9vbCgpO1xuICAgIHRoaXMudXBkYXRlTWVudG9yQmFubmVyKCk7XG4gICAgdGhpcy5zeW5jV2luZG93R2FtZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWdobGlnaHRBY3RpdmVUb29sKCk6IHZvaWQge1xuICAgIGNvbnN0IHR1dCA9IHRoaXMuZ2V0QWN0aXZlVHV0b3JpYWxTdGVwKCk7XG4gICAgY29uc3QgYnRucyA9IHRoaXMudG9vbEJhci5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnRvb2wtYnRuJyk7XG4gICAgYnRucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGNvbnN0IGlkID0gYnRuLmRhdGFzZXQudG9vbCBhcyBUb29sSWQ7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBpZCA9PT0gdGhpcy5hY3RpdmVUb29sKTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdwdWxzZS1ndWlkZScsIEJvb2xlYW4odHV0ICYmIHR1dC5oaWdobGlnaHRUb29sID09PSBpZCAmJiBpZCAhPT0gdGhpcy5hY3RpdmVUb29sKSk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5SdW5UZXN0LmNsYXNzTGlzdC50b2dnbGUoXG4gICAgICAncHVsc2UtZ3VpZGUnLFxuICAgICAgQm9vbGVhbih0dXQgJiYgdHV0LmhpZ2hsaWdodFRvb2wgPT09ICdydW5fdGVzdCcgJiYgIXRoaXMuc2ltUnVubmluZylcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRBY3RpdmVUdXRvcmlhbFN0ZXAoKSB7XG4gICAgaWYgKCF0aGlzLmxldmVsLnR1dG9yaWFsU3RlcHMpIHJldHVybiBudWxsO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA+PSB0aGlzLmxldmVsLnR1dG9yaWFsU3RlcHMubGVuZ3RoKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gdGhpcy5sZXZlbC50dXRvcmlhbFN0ZXBzW3RoaXMudHV0b3JpYWxTdGVwXTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVR1dG9yaWFsSWZSZWFkeSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubGV2ZWwudHV0b3JpYWxTdGVwcykgcmV0dXJuO1xuICAgIGNvbnN0IHN0ZXBzID0gdGhpcy5sZXZlbC50dXRvcmlhbFN0ZXBzO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA+PSBzdGVwcy5sZW5ndGgpIHJldHVybjtcblxuICAgIGNvbnN0IGN1cnJlbnQgPSBzdGVwc1t0aGlzLnR1dG9yaWFsU3RlcF07XG4gICAgbGV0IGRvbmUgPSBmYWxzZTtcblxuICAgIGlmIChjdXJyZW50LmlkID09PSAndF9ydW5faW5pdGlhbCcpIHtcbiAgICAgIGRvbmUgPSB0aGlzLmhhc1J1bkluaXRpYWxUZXN0O1xuICAgIH0gZWxzZSBpZiAoY3VycmVudC5pZCA9PT0gJ3RfZGVjbHV0dGVyJykge1xuICAgICAgZG9uZSA9IHRoaXMud2lkZ2V0cy5maWx0ZXIoKHcpID0+IHcucm9sZSA9PT0gJ2Rpc3RyYWN0aW9uJyAmJiAhdy5yZW1vdmVkKS5sZW5ndGggPT09IDA7XG4gICAgfSBlbHNlIGlmIChjdXJyZW50LmlkID09PSAndF9tb3ZlJykge1xuICAgICAgY29uc3QgcGF5ID0gdGhpcy53aWRnZXRzLmZpbmQoKHcpID0+IHcuaWQgPT09ICdsMV9wYXknKTtcbiAgICAgIGNvbnN0IGNhcmQgPSB0aGlzLndpZGdldHMuZmluZCgodykgPT4gdy5pZCA9PT0gJ2wxX2NhcmQnKTtcbiAgICAgIGRvbmUgPSBCb29sZWFuKHBheSAmJiBjYXJkICYmIHBheS5yb3cgPj0gY2FyZC5yb3cgKyBjYXJkLnJvd1NwYW4pO1xuICAgIH0gZWxzZSBpZiAoY3VycmVudC5pZCA9PT0gJ3RfcmVzaXplJykge1xuICAgICAgY29uc3QgcGF5ID0gdGhpcy53aWRnZXRzLmZpbmQoKHcpID0+IHcuaWQgPT09ICdsMV9wYXknKTtcbiAgICAgIGRvbmUgPSBCb29sZWFuKHBheSAmJiBwYXkuY29sU3BhbiAqIHBheS5yb3dTcGFuID49IHRoaXMubGV2ZWwuaWRlYWxQcmltYXJ5TWluQXJlYSk7XG4gICAgfSBlbHNlIGlmIChjdXJyZW50LmlkID09PSAndF9jb250cmFzdCcpIHtcbiAgICAgIGNvbnN0IHBheSA9IHRoaXMud2lkZ2V0cy5maW5kKCh3KSA9PiB3LmlkID09PSAnbDFfcGF5Jyk7XG4gICAgICBkb25lID0gQm9vbGVhbihwYXkgJiYgcGF5LmNvbnRyYXN0TW9kZSA9PT0gJ2hpZ2gnKTtcbiAgICB9IGVsc2UgaWYgKGN1cnJlbnQuaWQgPT09ICd0X2ZlZWRiYWNrJykge1xuICAgICAgY29uc3QgcGF5ID0gdGhpcy53aWRnZXRzLmZpbmQoKHcpID0+IHcuaWQgPT09ICdsMV9wYXknKTtcbiAgICAgIGNvbnN0IGNhcmQgPSB0aGlzLndpZGdldHMuZmluZCgodykgPT4gdy5pZCA9PT0gJ2wxX2NhcmQnKTtcbiAgICAgIGRvbmUgPSBCb29sZWFuKHBheT8uZmVlZGJhY2tFbmFibGVkICYmIGNhcmQ/LmZlZWRiYWNrRW5hYmxlZCk7XG4gICAgfVxuXG4gICAgaWYgKGRvbmUpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwKys7XG4gICAgICBjb25zdCBuZXh0ID0gdGhpcy5nZXRBY3RpdmVUdXRvcmlhbFN0ZXAoKTtcbiAgICAgIGlmIChuZXh0Py5jb25jZXB0UG9wdXAgJiYgIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMobmV4dC5jb25jZXB0UG9wdXApKSB7XG4gICAgICAgIHRoaXMuc2hvd0NvbmNlcHRNb2RhbChuZXh0LmNvbmNlcHRQb3B1cCk7XG4gICAgICB9XG4gICAgICB0aGlzLmhpZ2hsaWdodEFjdGl2ZVRvb2woKTtcbiAgICAgIHRoaXMudXBkYXRlTWVudG9yQmFubmVyKCk7XG4gICAgICB0aGlzLnN5bmNXaW5kb3dHYW1lKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNZW50b3JCYW5uZXIoKTogdm9pZCB7XG4gICAgY29uc3QgdHV0ID0gdGhpcy5nZXRBY3RpdmVUdXRvcmlhbFN0ZXAoKTtcbiAgICBpZiAodHV0KSB7XG4gICAgICB0aGlzLm1lbnRvclRhZy50ZXh0Q29udGVudCA9IHR1dC50YWc7XG4gICAgICB0aGlzLm1lbnRvck1zZy50ZXh0Q29udGVudCA9IHRoaXMucG9pbnRlcklzQ29hcnNlICYmIHR1dC50b3VjaE1lc3NhZ2UgPyB0dXQudG91Y2hNZXNzYWdlIDogdHV0Lm1lc3NhZ2U7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gRHluYW1pYyBoZWxwZnVsIFVYIGNvYWNoaW5nIGJhc2VkIG9uIGN1cnJlbnQgbGF5b3V0XG4gICAgY29uc3QgcGxhbiA9IGV2YWx1YXRlQW5kUGxhblNpbXVsYXRpb24odGhpcy5sZXZlbCwgdGhpcy53aWRnZXRzKTtcbiAgICBpZiAocGxhbi5kaWFnbm9zdGljcy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMubWVudG9yVGFnLnRleHRDb250ZW50ID0gJ1JFQURZIFRPIFZFUklGWSc7XG4gICAgICB0aGlzLm1lbnRvck1zZy50ZXh0Q29udGVudCA9ICdBd2Vzb21lIFVYIHJlZGVzaWduISBQcmVzcyBcIlJ1biBVc2VyIFRlc3RcIiB0byB2ZXJpZnkgdGhlIDcwJSsgc3BlZWQgYm9vc3QhJztcbiAgICAgIHRoaXMuYnRuUnVuVGVzdC5jbGFzc0xpc3QuYWRkKCdwdWxzZS1ndWlkZScpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1lbnRvclRhZy50ZXh0Q29udGVudCA9IGBVWCBTVFVESU8gVElQIFx1MjAyMiAke3RoaXMubGV2ZWwudGFza0Rlc2NyaXB0aW9uLnRvVXBwZXJDYXNlKCl9YDtcbiAgICAgIHRoaXMubWVudG9yTXNnLnRleHRDb250ZW50ID0gcGxhbi5kaWFnbm9zdGljc1swXTtcbiAgICAgIHRoaXMuYnRuUnVuVGVzdC5jbGFzc0xpc3QucmVtb3ZlKCdwdWxzZS1ndWlkZScpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkTGV2ZWxCYWRnZS50ZXh0Q29udGVudCA9IGBMVkwgJHt0aGlzLmxldmVsLmlkfS8ke0xFVkVMUy5sZW5ndGh9YDtcbiAgICB0aGlzLmh1ZExldmVsVGl0bGUudGV4dENvbnRlbnQgPSB0aGlzLmxldmVsLnRpdGxlO1xuICAgIHRoaXMuaHVkQmFzZWxpbmUudGV4dENvbnRlbnQgPSBgJHt0aGlzLmxldmVsLmJhc2VsaW5lVGltZS50b0ZpeGVkKDEpfXNgO1xuICAgIHRoaXMuaHVkQ3VycmVudC50ZXh0Q29udGVudCA9IGAke3RoaXMuY3VycmVudFRpbWVEaXNwbGF5LnRvRml4ZWQoMSl9c2A7XG5cbiAgICBpZiAodGhpcy5zaW1SdW5uaW5nKSB7XG4gICAgICB0aGlzLmh1ZFJlZHVjdGlvbi50ZXh0Q29udGVudCA9ICdMSVZFJztcbiAgICAgIHRoaXMuaHVkUmVkdWN0aW9uLmNsYXNzTmFtZSA9ICdtZXRyaWMtdmFsIHdhcm4nO1xuICAgICAgdGhpcy5odWRDdXJyZW50LmNsYXNzTmFtZSA9ICdtZXRyaWMtdmFsIHdhcm4nO1xuICAgICAgY29uc3QgcHJvZyA9IHRoaXMuc2ltUGxhbiA/IE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgodGhpcy5zaW1FbGFwc2VkIC8gTWF0aC5tYXgoMC4xLCB0aGlzLnNpbVBsYW4udG90YWxUaW1lKSkgKiAxMDApKSA6IDA7XG4gICAgICB0aGlzLmh1ZEdvYWxCYXIuc3R5bGUud2lkdGggPSBgJHtwcm9nfSVgO1xuICAgICAgdGhpcy5odWRHb2FsQmFyLnN0eWxlLmJhY2tncm91bmQgPSAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjMzhiZGY4LCAjZjU5ZTBiKSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHBjdCA9IHRoaXMuY3VycmVudFJlZHVjdGlvblBjdDtcbiAgICAgIHRoaXMuaHVkUmVkdWN0aW9uLnRleHRDb250ZW50ID0gYC0ke3BjdH0lYDtcbiAgICAgIHRoaXMuaHVkUmVkdWN0aW9uLmNsYXNzTmFtZSA9ICdtZXRyaWMtdmFsICcgKyAocGN0ID49IDcwID8gJ2dvb2QnIDogcGN0ID49IDM1ID8gJ3dhcm4nIDogJ2JhZCcpO1xuICAgICAgdGhpcy5odWRDdXJyZW50LmNsYXNzTmFtZSA9ICdtZXRyaWMtdmFsICcgKyAocGN0ID49IDcwID8gJ2dvb2QnIDogcGN0ID49IDM1ID8gJ3dhcm4nIDogJ2JhZCcpO1xuICAgICAgdGhpcy5odWRHb2FsQmFyLnN0eWxlLndpZHRoID0gYCR7TWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKChwY3QgLyA3MCkgKiAxMDApKX0lYDtcbiAgICAgIHRoaXMuaHVkR29hbEJhci5zdHlsZS5iYWNrZ3JvdW5kID0gJ2xpbmVhci1ncmFkaWVudCg5MGRlZywgI2Y1OWUwYiwgIzIyYzU1ZSknO1xuICAgIH1cblxuICAgIHRoaXMuYnRuUnVuVGVzdC50ZXh0Q29udGVudCA9IHRoaXMuc2ltUnVubmluZyA/ICdcdTIzRjMgVGVzdGluZy4uLicgOiAnXHUyNUI2IFJ1biBVc2VyIFRlc3QnO1xuICAgIHRoaXMuYnRuUnVuVGVzdC5jbGFzc0xpc3QudG9nZ2xlKCdydW5uaW5nJywgdGhpcy5zaW1SdW5uaW5nKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNyBNdXRlZCcgOiAnXHVEODNEXHVERDBBIFNvdW5kJztcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gUE9JTlRFUiAmIFRPT0wgSU5URVJBQ1RJT05TXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgcHJpdmF0ZSBnZXRXaWRnZXRBdChweDogbnVtYmVyLCBweTogbnVtYmVyKTogV2lkZ2V0IHwgbnVsbCB7XG4gICAgY29uc3QgZyA9IHRoaXMucmVuZGVyZXIucHhUb0dyaWQocHgsIHB5KTtcbiAgICBmb3IgKGxldCBpID0gdGhpcy53aWRnZXRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCB3ID0gdGhpcy53aWRnZXRzW2ldO1xuICAgICAgaWYgKHcucmVtb3ZlZCkgY29udGludWU7XG4gICAgICBpZiAoZy5jb2wgPj0gdy5jb2wgJiYgZy5jb2wgPD0gdy5jb2wgKyB3LmNvbFNwYW4gJiYgZy5yb3cgPj0gdy5yb3cgJiYgZy5yb3cgPD0gdy5yb3cgKyB3LnJvd1NwYW4pIHtcbiAgICAgICAgcmV0dXJuIHc7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBvblBvaW50ZXJEb3duKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2ltUnVubmluZykgcmV0dXJuO1xuICAgIGlmICghdGhpcy5tb2RhbE92ZXJsYXkuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkgcmV0dXJuO1xuXG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBweCA9IGUuY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCBweSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuICAgIGNvbnN0IHcgPSB0aGlzLmdldFdpZGdldEF0KHB4LCBweSk7XG4gICAgaWYgKCF3KSB7XG4gICAgICB0aGlzLnNlbGVjdGVkV2lkZ2V0SWQgPSBudWxsO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuc2VsZWN0ZWRXaWRnZXRJZCA9IHcuaWQ7XG5cbiAgICBpZiAodGhpcy5hY3RpdmVUb29sID09PSAnbW92ZScpIHtcbiAgICAgIGlmICh3Lm1vdmFibGUpIHtcbiAgICAgICAgY29uc3QgZyA9IHRoaXMucmVuZGVyZXIucHhUb0dyaWQocHgsIHB5KTtcbiAgICAgICAgdGhpcy5kcmFnZ2luZ1dpZGdldElkID0gdy5pZDtcbiAgICAgICAgdGhpcy5kcmFnT2Zmc2V0Q29sID0gZy5jb2wgLSB3LmNvbDtcbiAgICAgICAgdGhpcy5kcmFnT2Zmc2V0Um93ID0gZy5yb3cgLSB3LnJvdztcbiAgICAgICAgdGhpcy5kcmFnQ29sID0gdy5jb2w7XG4gICAgICAgIHRoaXMuZHJhZ1JvdyA9IHcucm93O1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJywgMS4xKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnZXJyb3InLCAxLjIpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuYXBwbHlUb29sVG9XaWRnZXQodGhpcy5hY3RpdmVUb29sLCB3LCBweCwgcHkpO1xuICB9XG5cbiAgcHJpdmF0ZSBvblBvaW50ZXJNb3ZlKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHB4ID0gZS5jbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgIGNvbnN0IHB5ID0gZS5jbGllbnRZIC0gcmVjdC50b3A7XG5cbiAgICBpZiAodGhpcy5kcmFnZ2luZ1dpZGdldElkKSB7XG4gICAgICBjb25zdCB3ID0gdGhpcy53aWRnZXRzLmZpbmQoKGl0ZW0pID0+IGl0ZW0uaWQgPT09IHRoaXMuZHJhZ2dpbmdXaWRnZXRJZCk7XG4gICAgICBpZiAoIXcpIHJldHVybjtcbiAgICAgIGNvbnN0IGcgPSB0aGlzLnJlbmRlcmVyLnB4VG9HcmlkKHB4LCBweSk7XG4gICAgICBjb25zdCByYXdDb2wgPSBNYXRoLnJvdW5kKGcuY29sIC0gdGhpcy5kcmFnT2Zmc2V0Q29sKTtcbiAgICAgIGNvbnN0IHJhd1JvdyA9IE1hdGgucm91bmQoZy5yb3cgLSB0aGlzLmRyYWdPZmZzZXRSb3cpO1xuICAgICAgdGhpcy5kcmFnQ29sID0gTWF0aC5tYXgoMCwgTWF0aC5taW4odGhpcy5sZXZlbC5ncmlkQ29scyAtIHcuY29sU3BhbiwgcmF3Q29sKSk7XG4gICAgICB0aGlzLmRyYWdSb3cgPSBNYXRoLm1heCgzLCBNYXRoLm1pbih0aGlzLmxldmVsLmdyaWRSb3dzIC0gdy5yb3dTcGFuLCByYXdSb3cpKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBob3ZlcmVkID0gdGhpcy5nZXRXaWRnZXRBdChweCwgcHkpO1xuICAgIHRoaXMuaG92ZXJlZFdpZGdldElkID0gaG92ZXJlZCA/IGhvdmVyZWQuaWQgOiBudWxsO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9IGhvdmVyZWQgPyAodGhpcy5hY3RpdmVUb29sID09PSAnbW92ZScgJiYgaG92ZXJlZC5tb3ZhYmxlID8gJ2dyYWInIDogJ3BvaW50ZXInKSA6ICdkZWZhdWx0JztcbiAgfVxuXG4gIHByaXZhdGUgb25Qb2ludGVyVXAoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmRyYWdnaW5nV2lkZ2V0SWQpIHJldHVybjtcbiAgICBjb25zdCB3ID0gdGhpcy53aWRnZXRzLmZpbmQoKGl0ZW0pID0+IGl0ZW0uaWQgPT09IHRoaXMuZHJhZ2dpbmdXaWRnZXRJZCk7XG4gICAgaWYgKHcpIHtcbiAgICAgIHcuY29sID0gdGhpcy5kcmFnQ29sO1xuICAgICAgdy5yb3cgPSB0aGlzLmRyYWdSb3c7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NuYXAnKTtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnJlbmRlcmVyLmdyaWRUb1B4KHcuY29sICsgdy5jb2xTcGFuICogMC41LCB3LnJvdyArIHcucm93U3BhbiAqIDAuNSk7XG4gICAgICB0aGlzLnNwYXduUGFydGljbGVzKHAueCwgcC55LCAnIzM4YmRmOCcsIDgpO1xuICAgICAgdGhpcy5hZHZhbmNlVHV0b3JpYWxJZlJlYWR5KCk7XG4gICAgICB0aGlzLnVwZGF0ZU1lbnRvckJhbm5lcigpO1xuICAgIH1cbiAgICB0aGlzLmRyYWdnaW5nV2lkZ2V0SWQgPSBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseVRvb2xUb1dpZGdldCh0b29sOiBUb29sSWQsIHc6IFdpZGdldCwgcHg6IG51bWJlciwgcHk6IG51bWJlcik6IHZvaWQge1xuICAgIGxldCBjaGFuZ2VkID0gZmFsc2U7XG5cbiAgICBpZiAodG9vbCA9PT0gJ2RlY2x1dHRlcicpIHtcbiAgICAgIGlmICh3LnJvbGUgPT09ICdkaXN0cmFjdGlvbicpIHtcbiAgICAgICAgdy5yZW1vdmVkID0gdHJ1ZTtcbiAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnZGVjbHV0dGVyJyk7XG4gICAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZXMocHgsIHB5LCAnI2Y1OWUwYicsIDE4KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnZXJyb3InKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRvb2wgPT09ICdyZXNpemUnKSB7XG4gICAgICBpZiAody5yZXNpemFibGUpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0Q29scyA9IHcubWF4Q29sU3BhbiA/PyA4O1xuICAgICAgICBjb25zdCB0YXJnZXRSb3dzID0gdy5tYXhSb3dTcGFuID8/IDI7XG4gICAgICAgIGlmICh3LmNvbFNwYW4gPCB0YXJnZXRDb2xzIHx8IHcucm93U3BhbiA8IHRhcmdldFJvd3MpIHtcbiAgICAgICAgICB3LmNvbFNwYW4gPSB0YXJnZXRDb2xzO1xuICAgICAgICAgIHcucm93U3BhbiA9IHRhcmdldFJvd3M7XG4gICAgICAgICAgLy8gS2VlcCBpbnNpZGUgZ3JpZCBib3VuZHMgY2xlYW5seVxuICAgICAgICAgIGlmICh3LmNvbCArIHcuY29sU3BhbiA+IHRoaXMubGV2ZWwuZ3JpZENvbHMpIHtcbiAgICAgICAgICAgIHcuY29sID0gTWF0aC5tYXgoMSwgdGhpcy5sZXZlbC5ncmlkQ29scyAtIHcuY29sU3BhbiAtIDEpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBpZiAody5yb3cgKyB3LnJvd1NwYW4gPiB0aGlzLmxldmVsLmdyaWRSb3dzKSB7XG4gICAgICAgICAgICB3LnJvdyA9IHRoaXMubGV2ZWwuZ3JpZFJvd3MgLSB3LnJvd1NwYW47XG4gICAgICAgICAgfVxuICAgICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgndXBncmFkZScpO1xuICAgICAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZXMocHgsIHB5LCAnIzM4YmRmOCcsIDE0KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnZXJyb3InKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRvb2wgPT09ICdjb250cmFzdCcpIHtcbiAgICAgIGlmICh3LmNvbnRyYXN0TW9kZSAhPT0gJ2hpZ2gnKSB7XG4gICAgICAgIHcuY29udHJhc3RNb2RlID0gJ2hpZ2gnO1xuICAgICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd1cGdyYWRlJywgMS4wOCk7XG4gICAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZXMocHgsIHB5LCAnIzIyYzU1ZScsIDE0KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRvb2wgPT09ICdmZWVkYmFjaycpIHtcbiAgICAgIGlmICghdy5mZWVkYmFja0VuYWJsZWQpIHtcbiAgICAgICAgdy5mZWVkYmFja0VuYWJsZWQgPSB0cnVlO1xuICAgICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdyaXBwbGUnKTtcbiAgICAgICAgaWYgKHcuZXJyb3JUZXh0KSB7XG4gICAgICAgICAgdy5lcnJvclB1bHNlVGltZXIgPSAxLjY7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5yaXBwbGVzLnB1c2goe1xuICAgICAgICAgICAgeDogdy5jb2wgKyB3LmNvbFNwYW4gKiAwLjUsXG4gICAgICAgICAgICB5OiB3LnJvdyArIHcucm93U3BhbiAqIDAuNSxcbiAgICAgICAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgICAgICAgY29sb3I6ICcjMzhiZGY4JyxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodG9vbCA9PT0gJ2FmZm9yZGFuY2UnKSB7XG4gICAgICBpZiAoIXcuYWZmb3JkYW5jZUZpeGVkKSB7XG4gICAgICAgIHcuYWZmb3JkYW5jZUZpeGVkID0gdHJ1ZTtcbiAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgndXBncmFkZScsIDEuMTUpO1xuICAgICAgICB0aGlzLnNwYXduUGFydGljbGVzKHB4LCBweSwgJyMxMGI5ODEnLCAxNik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0b29sID09PSAndGFiJykge1xuICAgICAgaWYgKHcuZXhwZWN0ZWRUYWJPcmRlciAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIC8vIEFzc2lnbiBjbGVhbiBzZXF1ZW50aWFsIFRhYiBvcmRlciAob3IgYXV0by1zbmFwIHRvIGV4cGVjdGVkIG9yZGVyIGlmIGNsaWNrZWQgaW4gc2VxdWVuY2UpXG4gICAgICAgIGlmICh3LnRhYk9yZGVyID09PSBudWxsKSB7XG4gICAgICAgICAgdy50YWJPcmRlciA9IHcuZXhwZWN0ZWRUYWJPcmRlcjtcbiAgICAgICAgICB3LmZvY3VzR2xvd1RpbWVyID0gMS4wO1xuICAgICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgnc25hcCcsIDAuOTUgKyB3LnRhYk9yZGVyICogMC4xMik7XG4gICAgICAgICAgdGhpcy5zcGF3blBhcnRpY2xlcyhweCwgcHksICcjMzhiZGY4JywgMTApO1xuICAgICAgICAgIGlmICghdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcygna2V5Ym9hcmRfbmF2JykpIHtcbiAgICAgICAgICAgIHRoaXMuc2hvd0NvbmNlcHRNb2RhbCgna2V5Ym9hcmRfbmF2Jyk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdlcnJvcicpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChjaGFuZ2VkKSB7XG4gICAgICB0aGlzLmFkdmFuY2VUdXRvcmlhbElmUmVhZHkoKTtcbiAgICAgIHRoaXMudXBkYXRlTWVudG9yQmFubmVyKCk7XG4gICAgICB0aGlzLnN5bmNXaW5kb3dHYW1lKCk7XG4gICAgfVxuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBTSU1VTEFUSU9OIFBMQVlCQUNLXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgcHVibGljIHJ1blNpbXVsYXRpb24oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltUnVubmluZykgcmV0dXJuO1xuICAgIHRoaXMuc2ltUGxhbiA9IGV2YWx1YXRlQW5kUGxhblNpbXVsYXRpb24odGhpcy5sZXZlbCwgdGhpcy53aWRnZXRzKTtcbiAgICB0aGlzLnNpbVJ1bm5pbmcgPSB0cnVlO1xuICAgIHRoaXMuc2ltQWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnNpbUVsYXBzZWQgPSAwO1xuICAgIHRoaXMuc2ltRXZlbnRJbmRleCA9IDA7XG4gICAgdGhpcy5oZWF0bWFwID0gW107XG4gICAgdGhpcy5yaXBwbGVzID0gW107XG4gICAgdGhpcy5zaW1DdXJzb3JYID0gdGhpcy5sZXZlbC5ncmlkQ29scyAqIDAuNTtcbiAgICB0aGlzLnNpbUN1cnNvclkgPSAyLjA7XG4gICAgdGhpcy5zaW1UaG91Z2h0ID0gJ1Rlc3RpbmcgaW50ZXJmYWNlLi4uJztcbiAgICB0aGlzLmN1cnJlbnRUaW1lRGlzcGxheSA9IDA7XG5cbiAgICAvLyBDbGVhciB0cmFuc2llbnQgd2lkZ2V0IHRpbWVyc1xuICAgIGZvciAoY29uc3QgdyBvZiB0aGlzLndpZGdldHMpIHtcbiAgICAgIHcuZXJyb3JQdWxzZVRpbWVyID0gMDtcbiAgICAgIHcuZm9jdXNHbG93VGltZXIgPSAwO1xuICAgIH1cblxuICAgIHRoaXMuYXVkaW8ucGxheSgndGljaycpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5zeW5jV2luZG93R2FtZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNpbVJ1bm5pbmcgfHwgIXRoaXMuc2ltUGxhbikgcmV0dXJuO1xuXG4gICAgLy8gUGxheSBiYWNrIDIuOHggZmFzdGVyIHRoYW4gcmVhbC13b3JsZCB1c2VyIHNlY29uZHMgc28gdGVzdHMgZmVlbCBzbmFwcHkgKDItNiBzZWNvbmRzIHJlYWwgdGltZSlcbiAgICBjb25zdCBzcGVlZE11bHQgPSAyLjg7XG4gICAgdGhpcy5zaW1FbGFwc2VkICs9IGR0ICogc3BlZWRNdWx0O1xuICAgIHRoaXMuY3VycmVudFRpbWVEaXNwbGF5ID0gTWF0aC5taW4odGhpcy5zaW1QbGFuLnRvdGFsVGltZSwgdGhpcy5zaW1FbGFwc2VkKTtcblxuICAgIGNvbnN0IGV2ZW50cyA9IHRoaXMuc2ltUGxhbi5ldmVudHM7XG4gICAgLy8gVHJpZ2dlciBwYXNzZWQgZXZlbnRzXG4gICAgd2hpbGUgKHRoaXMuc2ltRXZlbnRJbmRleCA8IGV2ZW50cy5sZW5ndGggJiYgZXZlbnRzW3RoaXMuc2ltRXZlbnRJbmRleF0udGltZSA8PSB0aGlzLnNpbUVsYXBzZWQpIHtcbiAgICAgIGNvbnN0IGV2ID0gZXZlbnRzW3RoaXMuc2ltRXZlbnRJbmRleF07XG4gICAgICB0aGlzLnNpbVRob3VnaHQgPSBldi50aG91Z2h0IHx8ICcnO1xuICAgICAgdGhpcy5oZWF0bWFwLnB1c2goe1xuICAgICAgICB4OiBldi54LFxuICAgICAgICB5OiBldi55LFxuICAgICAgICByYWRpdXM6IDEuNCArIGV2LmhlYXRJbnRlbnNpdHkgKiAxLjQsXG4gICAgICAgIGludGVuc2l0eTogZXYuaGVhdEludGVuc2l0eSxcbiAgICAgICAgYWdlOiAwLFxuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IHdpZGdldCA9IGV2LndpZGdldElkID8gdGhpcy53aWRnZXRzLmZpbmQoKHcpID0+IHcuaWQgPT09IGV2LndpZGdldElkKSA6IHVuZGVmaW5lZDtcbiAgICAgIGlmIChldi5hY3Rpb24gPT09ICdtaXNjbGljaycgfHwgZXYuYWN0aW9uID09PSAnZXJyb3Jfc3RhbGwnIHx8IGV2LmFjdGlvbiA9PT0gJ2Rpc3RyYWN0Jykge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Vycm9yJywgMS4wKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuYWN0aW9uID09PSAnaW5saW5lX2Vycm9yJyAmJiB3aWRnZXQpIHtcbiAgICAgICAgd2lkZ2V0LmVycm9yUHVsc2VUaW1lciA9IDEuODtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdlcnJvcicsIDEuMzUpO1xuICAgICAgfSBlbHNlIGlmIChldi5hY3Rpb24gPT09ICd0YWJfanVtcCcgJiYgd2lkZ2V0KSB7XG4gICAgICAgIHdpZGdldC5mb2N1c0dsb3dUaW1lciA9IDAuODtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd0aWNrJywgMS4zKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuYWN0aW9uID09PSAnY2xpY2tfc3VjY2VzcycpIHtcbiAgICAgICAgaWYgKHdpZGdldD8uZmVlZGJhY2tFbmFibGVkKSB7XG4gICAgICAgICAgdGhpcy5yaXBwbGVzLnB1c2goe1xuICAgICAgICAgICAgeDogZXYueCxcbiAgICAgICAgICAgIHk6IGV2LnksXG4gICAgICAgICAgICBwcm9ncmVzczogMCxcbiAgICAgICAgICAgIGNvbG9yOiAnIzIyYzU1ZScsXG4gICAgICAgICAgfSk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdyaXBwbGUnKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgndGljaycsIDAuOSk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuc2ltRXZlbnRJbmRleCsrO1xuICAgIH1cblxuICAgIC8vIEludGVycG9sYXRlIGN1cnNvciBwb3NpdGlvbiBiZXR3ZWVuIHByZXZpb3VzIGFuZCBuZXh0IGV2ZW50XG4gICAgY29uc3QgcHJldklkeCA9IE1hdGgubWF4KDAsIHRoaXMuc2ltRXZlbnRJbmRleCAtIDEpO1xuICAgIGNvbnN0IG5leHRJZHggPSBNYXRoLm1pbihldmVudHMubGVuZ3RoIC0gMSwgdGhpcy5zaW1FdmVudEluZGV4KTtcbiAgICBjb25zdCBwcmV2RXYgPSBldmVudHNbcHJldklkeF07XG4gICAgY29uc3QgbmV4dEV2ID0gZXZlbnRzW25leHRJZHhdO1xuICAgIGlmIChwcmV2RXYgJiYgbmV4dEV2ICYmIG5leHRFdi50aW1lID4gcHJldkV2LnRpbWUpIHtcbiAgICAgIGNvbnN0IGZyYWMgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCAodGhpcy5zaW1FbGFwc2VkIC0gcHJldkV2LnRpbWUpIC8gKG5leHRFdi50aW1lIC0gcHJldkV2LnRpbWUpKSk7XG4gICAgICAvLyBTbW9vdGggZWFzZS1pbi1vdXRcbiAgICAgIGNvbnN0IGVhc2UgPSBmcmFjICogZnJhYyAqICgzIC0gMiAqIGZyYWMpO1xuICAgICAgdGhpcy5zaW1DdXJzb3JYID0gcHJldkV2LnggKyAobmV4dEV2LnggLSBwcmV2RXYueCkgKiBlYXNlO1xuICAgICAgdGhpcy5zaW1DdXJzb3JZID0gcHJldkV2LnkgKyAobmV4dEV2LnkgLSBwcmV2RXYueSkgKiBlYXNlO1xuICAgIH0gZWxzZSBpZiAocHJldkV2KSB7XG4gICAgICB0aGlzLnNpbUN1cnNvclggPSBwcmV2RXYueDtcbiAgICAgIHRoaXMuc2ltQ3Vyc29yWSA9IHByZXZFdi55O1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5zeW5jV2luZG93R2FtZSgpO1xuXG4gICAgLy8gU2ltdWxhdGlvbiBmaW5pc2hlZD9cbiAgICBpZiAodGhpcy5zaW1FbGFwc2VkID49IHRoaXMuc2ltUGxhbi50b3RhbFRpbWUpIHtcbiAgICAgIHRoaXMuc2ltUnVubmluZyA9IGZhbHNlO1xuICAgICAgdGhpcy5jdXJyZW50VGltZURpc3BsYXkgPSB0aGlzLnNpbVBsYW4udG90YWxUaW1lO1xuICAgICAgdGhpcy5jdXJyZW50UmVkdWN0aW9uUGN0ID0gdGhpcy5zaW1QbGFuLnJlZHVjdGlvblBjdDtcbiAgICAgIHRoaXMuaGFzUnVuSW5pdGlhbFRlc3QgPSB0cnVlO1xuICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsSWZSZWFkeSgpO1xuICAgICAgdGhpcy51cGRhdGVNZW50b3JCYW5uZXIoKTtcbiAgICAgIHRoaXMuc3luY1dpbmRvd0dhbWUoKTtcblxuICAgICAgaWYgKHRoaXMuc2ltUGxhbi5wYXNzZWQpIHtcbiAgICAgICAgdGhpcy5vbkxldmVsUGFzc2VkKHRoaXMuc2ltUGxhbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvbkxldmVsUGFzc2VkKHBsYW46IFNpbVBsYW4pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3ZpY3RvcnknKTtcbiAgICBjb25zdCBjZW50ZXIgPSB0aGlzLnJlbmRlcmVyLmdyaWRUb1B4KHRoaXMubGV2ZWwuZ3JpZENvbHMgKiAwLjUsIHRoaXMubGV2ZWwuZ3JpZFJvd3MgKiAwLjUpO1xuICAgIHRoaXMuc3Bhd25QYXJ0aWNsZXMoY2VudGVyLngsIGNlbnRlci55LCAnIzIyYzU1ZScsIDI4KTtcbiAgICB0aGlzLnNwYXduUGFydGljbGVzKGNlbnRlci54LCBjZW50ZXIueSwgJyMzOGJkZjgnLCAyMik7XG5cbiAgICBpZiAoIXRoaXMuc2F2ZS5jb21wbGV0ZWRMZXZlbHMuaW5jbHVkZXModGhpcy5sZXZlbC5pZCkpIHtcbiAgICAgIHRoaXMuc2F2ZS5jb21wbGV0ZWRMZXZlbHMucHVzaCh0aGlzLmxldmVsLmlkKTtcbiAgICB9XG4gICAgY29uc3QgcHJldkJlc3QgPSB0aGlzLnNhdmUuYmVzdFJlZHVjdGlvbnNbdGhpcy5sZXZlbC5pZF0gPz8gMDtcbiAgICB0aGlzLnNhdmUuYmVzdFJlZHVjdGlvbnNbdGhpcy5sZXZlbC5pZF0gPSBNYXRoLm1heChwcmV2QmVzdCwgcGxhbi5yZWR1Y3Rpb25QY3QpO1xuICAgIHRoaXMuc2F2ZS5oaWdoZXN0TGV2ZWxVbmxvY2tlZCA9IE1hdGgubWluKExFVkVMUy5sZW5ndGgsIE1hdGgubWF4KHRoaXMuc2F2ZS5oaWdoZXN0TGV2ZWxVbmxvY2tlZCwgdGhpcy5sZXZlbC5pZCArIDEpKTtcbiAgICB0aGlzLnNhdmUudG90YWxTY29yZSArPSBNYXRoLnJvdW5kKHBsYW4ucmVkdWN0aW9uUGN0ICogMTUpO1xuICAgIHNhdmVTdGF0ZSgndXhfc3R1ZGlvX3NhdmUnLCB0aGlzLnNhdmUpO1xuXG4gICAgdGhpcy5zaG93TGV2ZWxDbGVhck1vZGFsKHBsYW4pO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBNT0RBTFMgKENPTkNFUFQgRElBTE9HVUUsIExFVkVMIENMRUFSLCBNQVNURVJZLCBHTE9TU0FSWSlcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICBwcml2YXRlIHNob3dDb25jZXB0TW9kYWwoY29uY2VwdElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gQ09OQ0VQVFNbY29uY2VwdElkXTtcbiAgICBpZiAoIWMpIHJldHVybjtcbiAgICBpZiAoIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoY29uY2VwdElkKSkge1xuICAgICAgdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5wdXNoKGNvbmNlcHRJZCk7XG4gICAgICBzYXZlU3RhdGUoJ3V4X3N0dWRpb19zYXZlJywgdGhpcy5zYXZlKTtcbiAgICB9XG5cbiAgICB0aGlzLm1vZGFsQ29udGVudC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL21lbnRvcl9hdmF0YXIucG5nXCIgYWx0PVwiVVggTWVudG9yXCIgY2xhc3M9XCJtb2RhbC1hdmF0YXJcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+TkVXIFVYIENPTkNFUFQgVU5MT0NLRUQ8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7Yy50aXRsZX08L2gyPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtjLnBsYWluRGVmaW5pdGlvbn08L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FsbG91dFwiPlxuICAgICAgICA8c3Ryb25nPlJlYWwtV29ybGQgRXhhbXBsZTo8L3N0cm9uZz4gJHtjLnJlYWxXb3JsZEV4YW1wbGV9XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYWxsb3V0XCIgc3R5bGU9XCJib3JkZXItbGVmdC1jb2xvcjogI2Y1OWUwYjtcIj5cbiAgICAgICAgPHN0cm9uZz5TdHVkaW8gVGlwOjwvc3Ryb25nPiAke2Muc3R1ZGlvVGlwfVxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY3RhLXByaW1hcnlcIiBpZD1cIm1vZGFsLW9rLWJ0blwiPkdvdCBJdCE8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5tb2RhbE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLW9rLWJ0bicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMubW9kYWxPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93TGV2ZWxDbGVhck1vZGFsKHBsYW46IFNpbVBsYW4pOiB2b2lkIHtcbiAgICBjb25zdCBpc0ZpbmFsID0gdGhpcy5sZXZlbEluZGV4ID49IExFVkVMUy5sZW5ndGggLSAxO1xuICAgIGNvbnN0IHNhdmVkU2VjID0gKHRoaXMubGV2ZWwuYmFzZWxpbmVUaW1lIC0gcGxhbi50b3RhbFRpbWUpLnRvRml4ZWQoMSk7XG5cbiAgICB0aGlzLm1vZGFsQ29udGVudC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL21lbnRvcl9hdmF0YXIucG5nXCIgYWx0PVwiVVggTWVudG9yXCIgY2xhc3M9XCJtb2RhbC1hdmF0YXJcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCIgc3R5bGU9XCJjb2xvcjojMjJjNTVlO1wiPiR7aXNGaW5hbCA/ICdVWCBTVFVESU8gQ09NUExFVEUhJyA6IGBMRVZFTCAke3RoaXMubGV2ZWwuaWR9IENMRUFSRUQhYH08L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7dGhpcy5sZXZlbC50aXRsZX08L2gyPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInN0YXRzLWdyaWRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzLWxibFwiPkJlZm9yZTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzLXZhbFwiIHN0eWxlPVwiY29sb3I6I2Y4NzE3MTtcIj4ke3RoaXMubGV2ZWwuYmFzZWxpbmVUaW1lLnRvRml4ZWQoMSl9czwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzLWxibFwiPkFmdGVyPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInMtdmFsXCI+JHtwbGFuLnRvdGFsVGltZS50b0ZpeGVkKDEpfXM8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicy1sYmxcIj5GYXN0ZXIgQnk8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicy12YWxcIj4tJHtwbGFuLnJlZHVjdGlvblBjdH0lPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke3RoaXMubGV2ZWwud2luVGFrZWF3YXl9PC9wPlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhbGxvdXRcIj5cbiAgICAgICAgPHN0cm9uZz5JbXBhY3Q6PC9zdHJvbmc+IFlvdSBzYXZlZCA8c3Ryb25nPiR7c2F2ZWRTZWN9IHNlY29uZHM8L3N0cm9uZz4gcGVyIHVzZXJcdTIwMTRpbWFnaW5lIHRob3VzYW5kcyBvZiBwZW9wbGUgdXNpbmcgdGhpcyBzY3JlZW4gZXZlcnkgZGF5IVxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY3RhLXNlY29uZGFyeVwiIGlkPVwibW9kYWwtcmVwbGF5LWJ0blwiPlJlcGxheSBMZXZlbDwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY3RhLXByaW1hcnlcIiBpZD1cIm1vZGFsLW5leHQtYnRuXCI+JHtpc0ZpbmFsID8gJ1ZpZXcgVVggTWFzdGVyeScgOiBgTmV4dDogTGV2ZWwgJHt0aGlzLmxldmVsLmlkICsgMX0gXHUyMTkyYH08L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5tb2RhbE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtcmVwbGF5LWJ0bicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMubW9kYWxPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5sb2FkTGV2ZWwodGhpcy5sZXZlbEluZGV4LCBmYWxzZSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtbmV4dC1idG4nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VwZ3JhZGUnKTtcbiAgICAgIHRoaXMubW9kYWxPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgaWYgKGlzRmluYWwpIHtcbiAgICAgICAgdGhpcy5zaG93TWFzdGVyeU1vZGFsKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLmxldmVsSW5kZXggKyAxLCB0cnVlKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd01hc3RlcnlNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5zeW5jV2luZG93R2FtZSgpO1xuICAgIHRoaXMubW9kYWxDb250ZW50LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvbWVudG9yX2F2YXRhci5wbmdcIiBhbHQ9XCJVWCBNZW50b3JcIiBjbGFzcz1cIm1vZGFsLWF2YXRhclwiPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIiBzdHlsZT1cImNvbG9yOiMzOGJkZjg7XCI+Q0VSVElGSUVEIFVYIElOVEVSQUNUSU9OIERFU0lHTkVSPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5BbGwgMyBJbnRlcmZhY2VzIEZpeGVkITwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgQW1hemluZyB3b3JrISBZb3UgdHJhbnNmb3JtZWQgYSBjbHV0dGVyZWQgc3RvcmUgY2hlY2tvdXQsIGEgZnJ1c3RyYXRpbmcgTm9ybWFuIERvb3Iga2lvc2ssIGFuZCBhIGxvdy1jb250cmFzdCB0cmFuc2l0IGFwcCBpbnRvIGZhc3QsIGFjY2Vzc2libGUgdG9vbHMgZm9yIGV2ZXJ5b25lLlxuICAgICAgPC9wPlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhbGxvdXRcIj5cbiAgICAgICAgPHN0cm9uZz5Ub3RhbCBTdHVkaW8gU2NvcmU6PC9zdHJvbmc+ICR7dGhpcy5zYXZlLnRvdGFsU2NvcmV9IHB0cyAmbmJzcDtcdTIwMjImbmJzcDsgPHN0cm9uZz5MZXZlbHMgTWFzdGVyZWQ6PC9zdHJvbmc+ICR7dGhpcy5zYXZlLmNvbXBsZXRlZExldmVscy5sZW5ndGh9LyR7TEVWRUxTLmxlbmd0aH1cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImN0YS1zZWNvbmRhcnlcIiBpZD1cIm1vZGFsLWdsb3NzYXJ5LWVuZFwiPk9wZW4gVVggR2xvc3Nhcnk8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImN0YS1wcmltYXJ5XCIgaWQ9XCJtb2RhbC1wbGF5LWFnYWluXCI+UGxheSBBZ2FpbiBmcm9tIExldmVsIDE8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5tb2RhbE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtZ2xvc3NhcnktZW5kJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5zaG93R2xvc3NhcnlNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXBsYXktYWdhaW4nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VwZ3JhZGUnKTtcbiAgICAgIHRoaXMubW9kYWxPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLmxvYWRMZXZlbCgwLCBmYWxzZSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dHbG9zc2FyeU1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGl0ZW1zSHRtbCA9IE9iamVjdC52YWx1ZXMoQ09OQ0VQVFMpXG4gICAgICAubWFwKFxuICAgICAgICAoYykgPT4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPlxuICAgICAgICAgIDxoND4ke2MudGl0bGV9PC9oND5cbiAgICAgICAgICA8cD4ke2MucGxhaW5EZWZpbml0aW9ufTwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG5cbiAgICB0aGlzLm1vZGFsQ29udGVudC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL21lbnRvcl9hdmF0YXIucG5nXCIgYWx0PVwiVVggTWVudG9yXCIgY2xhc3M9XCJtb2RhbC1hdmF0YXJcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+S1x1MjAxMzEyICZhbXA7IEZBTUlMWSBGSUVMRCBHVUlERTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+VVggJmFtcDsgSENJIEdsb3NzYXJ5PC9oMj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1saXN0XCI+JHtpdGVtc0h0bWx9PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY3RhLXByaW1hcnlcIiBpZD1cIm1vZGFsLWNsb3NlLWdsb3NzYXJ5XCI+QmFjayB0byBTdHVkaW88L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5tb2RhbE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWNsb3NlLWdsb3NzYXJ5JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5tb2RhbE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIEVGRkVDVFMgJiBHQU1FIExPT1BcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICBwcml2YXRlIHNwYXduUGFydGljbGVzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogc3RyaW5nLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BkID0gNDAgKyBNYXRoLnJhbmRvbSgpICogMTQwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGEpICogc3BkLFxuICAgICAgICBsaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIG1heExpZmU6IDAuOCxcbiAgICAgICAgc2l6ZTogMi41ICsgTWF0aC5yYW5kb20oKSAqIDMsXG4gICAgICAgIGNvbG9yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oMC4xLCBNYXRoLm1heCgwLCBkdCkpO1xuICAgIHRoaXMuY2xvY2sgKz0gY2xhbXBlZER0O1xuXG4gICAgaWYgKHRoaXMuc2ltUnVubmluZykge1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihjbGFtcGVkRHQpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSB0cmFuc2llbnQgd2lkZ2V0IHRpbWVyc1xuICAgIGZvciAoY29uc3QgdyBvZiB0aGlzLndpZGdldHMpIHtcbiAgICAgIGlmICgody5lcnJvclB1bHNlVGltZXIgPz8gMCkgPiAwKSB3LmVycm9yUHVsc2VUaW1lciA9IE1hdGgubWF4KDAsICh3LmVycm9yUHVsc2VUaW1lciA/PyAwKSAtIGNsYW1wZWREdCk7XG4gICAgICBpZiAoKHcuZm9jdXNHbG93VGltZXIgPz8gMCkgPiAwKSB3LmZvY3VzR2xvd1RpbWVyID0gTWF0aC5tYXgoMCwgKHcuZm9jdXNHbG93VGltZXIgPz8gMCkgLSBjbGFtcGVkRHQpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSByaXBwbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmlwcGxlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgdGhpcy5yaXBwbGVzW2ldLnByb2dyZXNzICs9IGNsYW1wZWREdCAqIDEuNDU7XG4gICAgICBpZiAodGhpcy5yaXBwbGVzW2ldLnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5yaXBwbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLnggKz0gcC52eCAqIGNsYW1wZWREdDtcbiAgICAgIHAueSArPSBwLnZ5ICogY2xhbXBlZER0O1xuICAgICAgcC52eCAqPSAwLjk0O1xuICAgICAgcC52eSAqPSAwLjk0O1xuICAgICAgcC5saWZlIC09IGNsYW1wZWREdDtcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgdHV0ID0gdGhpcy5nZXRBY3RpdmVUdXRvcmlhbFN0ZXAoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgbGV2ZWw6IHRoaXMubGV2ZWwsXG4gICAgICB3aWRnZXRzOiB0aGlzLndpZGdldHMsXG4gICAgICBhY3RpdmVUb29sOiB0aGlzLmFjdGl2ZVRvb2wsXG4gICAgICBzZWxlY3RlZFdpZGdldElkOiB0aGlzLnNlbGVjdGVkV2lkZ2V0SWQsXG4gICAgICBob3ZlcmVkV2lkZ2V0SWQ6IHRoaXMuaG92ZXJlZFdpZGdldElkLFxuICAgICAgaGlnaGxpZ2h0V2lkZ2V0SWQ6IHR1dD8uaGlnaGxpZ2h0V2lkZ2V0SWQgPz8gbnVsbCxcbiAgICAgIGRyYWdnaW5nV2lkZ2V0SWQ6IHRoaXMuZHJhZ2dpbmdXaWRnZXRJZCxcbiAgICAgIGRyYWdDb2w6IHRoaXMuZHJhZ0NvbCxcbiAgICAgIGRyYWdSb3c6IHRoaXMuZHJhZ1JvdyxcbiAgICAgIGNvbG9yYmxpbmRMZW5zOiB0aGlzLmNvbG9yYmxpbmRMZW5zLFxuICAgICAgc2ltUnVubmluZzogdGhpcy5zaW1SdW5uaW5nLFxuICAgICAgc2ltQ3Vyc29yWDogdGhpcy5zaW1DdXJzb3JYLFxuICAgICAgc2ltQ3Vyc29yWTogdGhpcy5zaW1DdXJzb3JZLFxuICAgICAgc2ltVGhvdWdodDogdGhpcy5zaW1UaG91Z2h0LFxuICAgICAgc2ltQWN0aXZlOiB0aGlzLnNpbUFjdGl2ZSxcbiAgICAgIGhlYXRtYXA6IHRoaXMuaGVhdG1hcCxcbiAgICAgIHJpcHBsZXM6IHRoaXMucmlwcGxlcyxcbiAgICAgIHBhcnRpY2xlczogdGhpcy5wYXJ0aWNsZXMsXG4gICAgICB0aW1lOiB0aGlzLmNsb2NrLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wKG5vdzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSAobm93IC0gdGhpcy5sYXN0UmFmVGltZSkgLyAxMDAwO1xuICAgIHRoaXMubGFzdFJhZlRpbWUgPSBub3c7XG4gICAgdGhpcy51cGRhdGUoZHQpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgodCkgPT4gdGhpcy5sb29wKHQpKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1dpbmRvd0dhbWUoKTogdm9pZCB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlID0ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNhdmUudG90YWxTY29yZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgbGV2ZWw6IHRoaXMubGV2ZWwuaWQsXG4gICAgICBiYXNlbGluZVRpbWU6IHRoaXMubGV2ZWwuYmFzZWxpbmVUaW1lLFxuICAgICAgY3VycmVudFRpbWU6IHRoaXMuY3VycmVudFRpbWVEaXNwbGF5LFxuICAgICAgcmVkdWN0aW9uUGN0OiB0aGlzLmN1cnJlbnRSZWR1Y3Rpb25QY3QsXG4gICAgICBzaW1SdW5uaW5nOiB0aGlzLnNpbVJ1bm5pbmcsXG4gICAgICBhY3RpdmVUb29sOiB0aGlzLmFjdGl2ZVRvb2wsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgcGxheWVyOiB7IHg6IE1hdGgucm91bmQodGhpcy5zaW1DdXJzb3JYICogMTApIC8gMTAsIHk6IE1hdGgucm91bmQodGhpcy5zaW1DdXJzb3JZICogMTApIC8gMTAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBleHBvc2VXaW5kb3dHYW1lKCk6IHZvaWQge1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgc3RhdGU6IHtcbiAgICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IDAsXG4gICAgICAgIGxpdmVzOiAzLFxuICAgICAgICBsZXZlbDogMSxcbiAgICAgICAgYmFzZWxpbmVUaW1lOiB0aGlzLmxldmVsLmJhc2VsaW5lVGltZSxcbiAgICAgICAgY3VycmVudFRpbWU6IHRoaXMubGV2ZWwuYmFzZWxpbmVUaW1lLFxuICAgICAgICByZWR1Y3Rpb25QY3Q6IDAsXG4gICAgICAgIHNpbVJ1bm5pbmc6IGZhbHNlLFxuICAgICAgICBhY3RpdmVUb29sOiB0aGlzLmFjdGl2ZVRvb2wsXG4gICAgICAgIHR1dG9yaWFsU3RlcDogMCxcbiAgICAgICAgcGxheWVyOiB7IHg6IDYsIHk6IDIgfSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnVwZGF0ZShkdCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zeW5jV2luZG93R2FtZSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBydW5UZXN0OiAoKSA9PiB7XG4gICAgICAgIHRoaXMucnVuU2ltdWxhdGlvbigpO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdFRvb2w6ICh0b29sOiBUb29sSWQpID0+IHtcbiAgICAgICAgdGhpcy5zZWxlY3RUb29sKHRvb2wpO1xuICAgICAgfSxcbiAgICAgIGxvYWRMZXZlbDogKGxldmVsSWQ6IG51bWJlcikgPT4ge1xuICAgICAgICB0aGlzLmxvYWRMZXZlbChsZXZlbElkIC0gMSwgZmFsc2UpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdET01Db250ZW50TG9hZGVkJywgKCkgPT4ge1xuICBuZXcgVVhTdHVkaW9HYW1lKCk7XG59KTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJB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QUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixLQUFLO0FBQUEsVUFDTCxLQUFLO0FBQUEsVUFDTCxTQUFTO0FBQUEsVUFDVCxTQUFTO0FBQUEsUUFDWCxDQUFDO0FBQUEsUUFDRCxXQUFXO0FBQUEsVUFDVCxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixLQUFLO0FBQUEsVUFDTCxLQUFLO0FBQUEsVUFDTCxTQUFTO0FBQUEsVUFDVCxTQUFTO0FBQUEsVUFDVCxTQUFTO0FBQUEsVUFDVCxpQkFBaUI7QUFBQSxRQUNuQixDQUFDO0FBQUEsUUFDRCxXQUFXO0FBQUEsVUFDVCxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixLQUFLO0FBQUEsVUFDTCxLQUFLO0FBQUEsVUFDTCxTQUFTO0FBQUEsVUFDVCxTQUFTO0FBQUEsVUFDVCxTQUFTO0FBQUEsVUFDVCxpQkFBaUI7QUFBQSxVQUNqQixXQUFXO0FBQUEsUUFDYixDQUFDO0FBQUEsUUFDRCxXQUFXO0FBQUEsVUFDVCxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixLQUFLO0FBQUEsVUFDTCxLQUFLO0FBQUEsVUFDTCxTQUFTO0FBQUEsVUFDVCxTQUFTO0FBQUEsUUFDWCxDQUFDO0FBQUEsUUFDRCxXQUFXO0FBQUEsVUFDVCxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixPQUFPO0FBQUEsVUFDUCxLQUFLO0FBQUEsVUFDTCxLQUFLO0FBQUEsVUFDTCxTQUFTO0FBQUEsVUFDVCxTQUFTO0FBQUEsVUFDVCxTQUFTO0FBQUEsVUFDVCxjQUFjO0FBQUEsUUFDaEIsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFLQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsYUFBYTtBQUFBLE1BQ2IsVUFBVTtBQUFBLE1BQ1YsaUJBQWlCO0FBQUEsTUFDakIsY0FBYztBQUFBLE1BQ2Qsb0JBQW9CO0FBQUEsTUFDcEIsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsT0FBTyxDQUFDLGNBQWMsYUFBYSxRQUFRLFVBQVUsWUFBWSxVQUFVO0FBQUEsTUFDM0UsY0FBYztBQUFBLE1BQ2QsZUFBZSxDQUFDLGFBQWEsZ0JBQWdCO0FBQUEsTUFDN0Msb0JBQW9CO0FBQUEsTUFDcEIsb0JBQW9CO0FBQUEsTUFDcEIscUJBQXFCO0FBQUEsTUFDckIsYUFDRTtBQUFBLE1BQ0YsU0FBUztBQUFBLFFBQ1AsV0FBVztBQUFBLFVBQ1QsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsS0FBSztBQUFBLFVBQ0wsS0FBSztBQUFBLFVBQ0wsU0FBUztBQUFBLFVBQ1QsU0FBUztBQUFBLFFBQ1gsQ0FBQztBQUFBLFFBQ0QsV0FBVztBQUFBLFVBQ1QsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsS0FBSztBQUFBLFVBQ0wsS0FBSztBQUFBLFVBQ0wsU0FBUztBQUFBLFVBQ1QsU0FBUztBQUFBLFVBQ1QsaUJBQWlCO0FBQUEsUUFDbkIsQ0FBQztBQUFBLFFBQ0QsV0FBVztBQUFBLFVBQ1QsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsS0FBSztBQUFBLFVBQ0wsS0FBSztBQUFBLFVBQ0wsU0FBUztBQUFBLFVBQ1QsU0FBUztBQUFBLFFBQ1gsQ0FBQztBQUFBLFFBQ0QsV0FBVztBQUFBLFVBQ1QsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsS0FBSztBQUFBLFVBQ0wsS0FBSztBQUFBLFVBQ0wsU0FBUztBQUFBLFVBQ1QsU0FBUztBQUFBLFVBQ1QsWUFBWTtBQUFBLFVBQ1osWUFBWTtBQUFBLFVBQ1osWUFBWTtBQUFBLFVBQ1osU0FBUztBQUFBLFVBQ1QsV0FBVztBQUFBLFVBQ1gsY0FBYztBQUFBLFVBQ2QsaUJBQWlCO0FBQUEsVUFDakIsaUJBQWlCO0FBQUEsUUFDbkIsQ0FBQztBQUFBLFFBQ0QsV0FBVztBQUFBLFVBQ1QsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsS0FBSztBQUFBLFVBQ0wsS0FBSztBQUFBLFVBQ0wsU0FBUztBQUFBLFVBQ1QsU0FBUztBQUFBLFVBQ1QsU0FBUztBQUFBLFVBQ1QsaUJBQWlCO0FBQUEsVUFDakIsV0FBVztBQUFBLFFBQ2IsQ0FBQztBQUFBLFFBQ0QsV0FBVztBQUFBLFVBQ1QsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsS0FBSztBQUFBLFVBQ0wsS0FBSztBQUFBLFVBQ0wsU0FBUztBQUFBLFVBQ1QsU0FBUztBQUFBLFFBQ1gsQ0FBQztBQUFBLFFBQ0QsV0FBVztBQUFBLFVBQ1QsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsS0FBSztBQUFBLFVBQ0wsS0FBSztBQUFBLFVBQ0wsU0FBUztBQUFBLFVBQ1QsU0FBUztBQUFBLFVBQ1QsU0FBUztBQUFBLFFBQ1gsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFLQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsYUFBYTtBQUFBLE1BQ2IsVUFBVTtBQUFBLE1BQ1YsaUJBQWlCO0FBQUEsTUFDakIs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
