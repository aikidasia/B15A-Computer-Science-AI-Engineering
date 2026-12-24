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
  var TRACKS = {
    bgm: "assets/audio/workshop_bgm.mp3",
    servo_tick: "assets/audio/servo_tick.wav",
    ui_click: "assets/audio/ui_click.wav",
    target_lock: "assets/audio/target_lock.wav",
    waypoint_clear: "assets/audio/waypoint_clear.wav",
    warning_buzz: "assets/audio/warning_buzz.wav",
    collision_hit: "assets/audio/collision_hit.wav",
    ik_snap: "assets/audio/ik_snap.wav",
    medal_fanfare: "assets/audio/medal_fanfare.wav"
  };
  var StudioAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    loadingPromise = null;
    constructor(initialMuted = false) {
      this.mgr = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muted: initialMuted,
        muteStorageKey: "servo_reach_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async unlockAndStart() {
      this.mgr.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.mgr.load(TRACKS).then(() => {
          this.loaded = true;
        }).catch(() => {
          this.loaded = true;
        });
      }
      await this.loadingPromise;
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    play(key, opts) {
      if (!this.loaded) return;
      this.mgr.playSfx(key, opts);
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    setMuted(muted) {
      this.mgr.setMuted(muted);
    }
    toggleMute() {
      const next = !this.mgr.isMuted();
      this.mgr.setMuted(next);
      return next;
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/concepts.ts
  var CONCEPTS = {
    dof: {
      id: "dof",
      title: "Degrees of Freedom (DOF) & Coordinates",
      badge: "FUNDAMENTALS",
      summary: "Each servo motor adds one independent way the robotic arm can bend.",
      plainLanguage: "Think of your own arm: your shoulder, elbow, and wrist each bend separately. This robot has 3 rotary joints (\u03B81, \u03B82, \u03B83), giving it 3 Degrees of Freedom on the flat (x, y) workshop grid.",
      formulaHint: "Base anchored at (0, 0)  \u2022  3 Servos = 3 DOF",
      realWorld: "Factory welding arms and surgical robots count their Degrees of Freedom to make sure they can reach around tools without bumping into patients or parts.",
      tryTip: "Adjust \u03B81, \u03B82, and \u03B83 \u2014 or drag any glowing joint right on the grid \u2014 to watch how each motor swings the tip."
    },
    fk: {
      id: "fk",
      title: "Forward Kinematics (FK)",
      badge: "CORE SKILL",
      summary: "You pick the joint angles, and geometry tells you where the gripper lands.",
      plainLanguage: "In Forward Kinematics, you control each servo angle directly (like steering a crane one hinge at a time). Adding up the x and y reach of Links L1, L2, and L3 gives the exact tip coordinates.",
      formulaHint: "x = L1\xB7cos(\u03B81) + L2\xB7cos(\u03B81+\u03B82) + L3\xB7cos(\u03B81+\u03B82+\u03B83)",
      realWorld: "Engineers use Forward Kinematics every millisecond to verify where a robot hand actually is using angle sensors inside each motor.",
      tryTip: "Aim the base (\u03B81) roughly toward the target first, then bend the elbow (\u03B82) and wrist (\u03B83) to fine-tune onto the glowing reticle."
    },
    workspace: {
      id: "workspace",
      title: "Workspace Envelope",
      badge: "GEOMETRY",
      summary: "The glowing rings show every point the robot arm can physically reach.",
      plainLanguage: "A robot cannot stretch past the sum of its link lengths (Outer Ring, R_max). And if the first link is longer than the other two combined, there is also an Inner Dead Zone (R_min) right around the base that the tip cannot touch!",
      formulaHint: "R_max = L1 + L2 + L3   |   R_min = max(0, L1 \u2212 L2 \u2212 L3)",
      realWorld: "Before bolting a robot to a factory floor, engineers plot its Workspace Envelope in CAD so every assembly station sits safely inside its reach.",
      tryTip: "Toggle the Envelope button anytime to check whether a waypoint is comfortably inside the arm\u2019s reach."
    },
    singularity: {
      id: "singularity",
      title: "Singularities & Dead Zones",
      badge: "SAFETY",
      summary: "When links line up straight, the arm loses smooth control in one direction.",
      plainLanguage: "Try pushing something with your arm locked completely straight \u2014 it feels stiff and awkward! In robotics, a Singularity happens when joints align straight or press against the workspace edge. Motors have to spin wildly just to move sideways.",
      formulaHint: "Watch for pulsing Amber/Red rings when \u03B82 \u2248 0\xB0 or r \u2248 R_max",
      realWorld: 'Spacecraft robot arms and surgical robots program "singularity avoidance" so motors never overheat or jerk unexpectedly near full stretch.',
      tryTip: "Keep a slight bend in your elbow joint (\u03B82) as you swing past obstacles to stay smooth and conserve battery."
    },
    ik: {
      id: "ik",
      title: "Inverse Kinematics (IK) & Elbow Posture",
      badge: "AUTOMATION",
      summary: "You pick the target (x, y) \u2014 and the robot solves its own joint angles!",
      plainLanguage: "Instead of tuning three sliders by hand, Inverse Kinematics works backward: click or drag where you want the probe to go, and trigonometry calculates \u03B81, \u03B82, and \u03B83 automatically. Often two bends reach the same spot: Elbow-Up or Elbow-Down.",
      formulaHint: "Target (x, y)  \u2192  IK Solver  \u2192  (\u03B81, \u03B82, \u03B83)",
      realWorld: "Modern surgical consoles and 3D-printing arms run Inverse Kinematics hundreds of times per second so operators only guide the tool tip.",
      tryTip: "Click or drag anywhere on the grid in IK Mode, and tap Elbow-Up / Elbow-Down to flip the arm around fixtures!"
    },
    efficiency: {
      id: "efficiency",
      title: "Energy Efficiency & Motion Planning",
      badge: "OPTIMIZATION",
      summary: "Smooth, short servo paths save battery and earn 3-Star Precision Medals.",
      plainLanguage: "Every time a motor reverses suddenly or whips across a big angle, it burns extra electrical power. Planning a calm, direct route \u2014 and timing sweeps past moving lasers \u2014 keeps your battery high.",
      formulaHint: "Battery Drain \u221D Servo Travel + Jerk + Singularity Penalty",
      realWorld: "Warehouse robots and Mars rover arms optimize minimum-energy trajectories to extend battery life and reduce mechanical wear.",
      tryTip: "Pause briefly to read each sweeping laser\u2019s rhythm, then glide smoothly through the safe window in one clean motion."
    }
  };
  var CONCEPT_ORDER = [
    "dof",
    "fk",
    "workspace",
    "singularity",
    "ik",
    "efficiency"
  ];

  // src/kinematics.ts
  var DEG2RAD = Math.PI / 180;
  var RAD2DEG = 180 / Math.PI;
  function wrapAngle(rad) {
    let a = (rad + Math.PI) % (2 * Math.PI);
    if (a < 0) a += 2 * Math.PI;
    return a - Math.PI;
  }
  function angleDiff(target, current) {
    return wrapAngle(target - current);
  }
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }
  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function computeFK(arm, angles) {
    const a1 = angles.t1;
    const a2 = a1 + angles.t2;
    const a3 = a2 + angles.t3;
    const p0 = { x: 0, y: 0 };
    const p1 = {
      x: arm.l1 * Math.cos(a1),
      y: arm.l1 * Math.sin(a1)
    };
    const p2 = {
      x: p1.x + arm.l2 * Math.cos(a2),
      y: p1.y + arm.l2 * Math.sin(a2)
    };
    const p3 = {
      x: p2.x + arm.l3 * Math.cos(a3),
      y: p2.y + arm.l3 * Math.sin(a3)
    };
    return {
      joints: [p0, p1, p2, p3],
      worldAngles: [a1, a2, a3],
      endEffector: p3
    };
  }
  function computeWorkspace(arm) {
    const rMax = arm.l1 + arm.l2 + arm.l3;
    const rMin = Math.max(
      0,
      arm.l1 - arm.l2 - arm.l3,
      arm.l2 - arm.l1 - arm.l3,
      arm.l3 - arm.l1 - arm.l2
    );
    return { rMax, rMin };
  }
  function computeSingularity(arm, angles, pose) {
    const p = pose ?? computeFK(arm, angles);
    const env = computeWorkspace(arm);
    const r = Math.hypot(p.endEffector.x, p.endEffector.y);
    const sin2 = Math.abs(Math.sin(angles.t2));
    const sin3 = Math.abs(Math.sin(angles.t3));
    const elbowStraight = clamp(1 - sin2 / 0.24, 0, 1);
    const wristStraight = clamp(1 - sin3 / 0.24, 0, 1);
    const fullAlign = elbowStraight * (0.55 + 0.45 * wristStraight);
    const outerMargin = env.rMax - r;
    const outerSev = clamp(1 - outerMargin / 0.55, 0, 1);
    let innerSev = 0;
    if (env.rMin > 0.2) {
      const innerMargin = r - env.rMin;
      innerSev = clamp(1 - innerMargin / 0.55, 0, 1);
    }
    const severity = clamp(Math.max(fullAlign, outerSev, innerSev), 0, 1);
    const hotJoints = [];
    let reason = null;
    if (outerSev >= 0.45) {
      reason = "Outer Workspace Limit \u2014 Arm Nearly Fully Extended";
      hotJoints.push(1, 2, 3);
    } else if (innerSev >= 0.45) {
      reason = "Inner Dead-Zone Limit \u2014 Arm Folded Against Core";
      hotJoints.push(1, 2, 3);
    } else if (fullAlign >= 0.45) {
      reason = "Joint Alignment Singularity \u2014 Elbow & Wrist Collinear";
      if (elbowStraight >= 0.45) hotJoints.push(1);
      if (wristStraight >= 0.45) hotJoints.push(2);
    }
    return {
      severity,
      isWarning: severity >= 0.48,
      isCritical: severity >= 0.78,
      reason,
      hotJoints
    };
  }
  function solveIK3Link(arm, target, elbowUp, wristAngleOverride) {
    const env = computeWorkspace(arm);
    const targetR = Math.hypot(target.x, target.y);
    const targetDir = targetR > 1e-5 ? Math.atan2(target.y, target.x) : 0;
    const safeMax = env.rMax - 0.04;
    const safeMin = env.rMin > 0 ? env.rMin + 0.04 : 0.05;
    let reachable = true;
    let tx = target.x;
    let ty = target.y;
    if (targetR > safeMax) {
      reachable = false;
      tx = Math.cos(targetDir) * safeMax;
      ty = Math.sin(targetDir) * safeMax;
    } else if (targetR < safeMin) {
      reachable = false;
      tx = Math.cos(targetDir) * safeMin;
      ty = Math.sin(targetDir) * safeMin;
    }
    const basePhi = wristAngleOverride !== void 0 && wristAngleOverride !== null ? wristAngleOverride : targetDir;
    const r2Max = arm.l1 + arm.l2 - 0.02;
    const r2Min = Math.abs(arm.l1 - arm.l2) + 0.02;
    let phi = basePhi;
    let wx = tx - arm.l3 * Math.cos(phi);
    let wy = ty - arm.l3 * Math.sin(phi);
    let wr = Math.hypot(wx, wy);
    if (wr > r2Max || wr < r2Min) {
      phi = targetDir;
      wx = tx - arm.l3 * Math.cos(phi);
      wy = ty - arm.l3 * Math.sin(phi);
      wr = Math.hypot(wx, wy);
      if (wr < r2Min) {
        phi = wrapAngle(targetDir + Math.PI);
        wx = tx - arm.l3 * Math.cos(phi);
        wy = ty - arm.l3 * Math.sin(phi);
        wr = Math.hypot(wx, wy);
      }
    }
    const clampedWr = clamp(wr, r2Min, r2Max);
    const cosT2 = clamp(
      (clampedWr * clampedWr - arm.l1 * arm.l1 - arm.l2 * arm.l2) / (2 * arm.l1 * arm.l2),
      -1,
      1
    );
    const bendSign = elbowUp ? -1 : 1;
    const t2 = bendSign * Math.acos(cosT2);
    const wristAngle = Math.atan2(wy, wx);
    const k1 = arm.l1 + arm.l2 * Math.cos(t2);
    const k2 = arm.l2 * Math.sin(t2);
    const t1 = wrapAngle(wristAngle - Math.atan2(k2, k1));
    const t3 = wrapAngle(phi - (t1 + t2));
    return {
      angles: { t1, t2, t3 },
      reachable,
      clampedTarget: { x: tx, y: ty }
    };
  }
  function pointToSegmentDist(p, a, b) {
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const lenSq = vx * vx + vy * vy;
    if (lenSq < 1e-8) return Math.hypot(p.x - a.x, p.y - a.y);
    const t = clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq, 0, 1);
    const cx = a.x + t * vx;
    const cy = a.y + t * vy;
    return Math.hypot(p.x - cx, p.y - cy);
  }
  function segmentsIntersect(a, b, c, d) {
    const ccw = (p1, p2, p3) => (p3.y - p1.y) * (p2.x - p1.x) - (p2.y - p1.y) * (p3.x - p1.x);
    const d1 = ccw(a, b, c);
    const d2 = ccw(a, b, d);
    const d3 = ccw(c, d, a);
    const d4 = ccw(c, d, b);
    if ((d1 > 0 && d2 < 0 || d1 < 0 && d2 > 0) && (d3 > 0 && d4 < 0 || d3 < 0 && d4 > 0)) {
      return true;
    }
    const eps = 1e-4;
    return pointToSegmentDist(c, a, b) < eps || pointToSegmentDist(d, a, b) < eps || pointToSegmentDist(a, c, d) < eps || pointToSegmentDist(b, c, d) < eps;
  }
  function segmentIntersectsRect(a, b, rx, ry, rw, rh, margin) {
    const minX = rx - rw / 2 - margin;
    const maxX = rx + rw / 2 + margin;
    const minY = ry - rh / 2 - margin;
    const maxY = ry + rh / 2 + margin;
    if (a.x >= minX && a.x <= maxX && a.y >= minY && a.y <= maxY || b.x >= minX && b.x <= maxX && b.y >= minY && b.y <= maxY) {
      return true;
    }
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    let t0 = 0;
    let t1 = 1;
    const checks = [
      [-dx, a.x - minX],
      [dx, maxX - a.x],
      [-dy, a.y - minY],
      [dy, maxY - a.y]
    ];
    for (const [p, q] of checks) {
      if (Math.abs(p) < 1e-8) {
        if (q < 0) return false;
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) return false;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return false;
          if (r < t1) t1 = r;
        }
      }
    }
    return t0 <= t1;
  }
  function evaluateLaser(laser, timeSec) {
    const angle = laser.baseAngle + Math.sin(timeSec * laser.speed + laser.phase) * laser.sweepAmp;
    const end = {
      x: laser.origin.x + Math.cos(angle) * laser.length,
      y: laser.origin.y + Math.sin(angle) * laser.length
    };
    let active = true;
    let charging = 0;
    if (laser.dutyPeriod && laser.dutyPeriod > 0) {
      const onRatio = laser.dutyOnRatio ?? 0.6;
      const cycle = ((timeSec + laser.phase) % laser.dutyPeriod + laser.dutyPeriod) % laser.dutyPeriod;
      const frac = cycle / laser.dutyPeriod;
      active = frac < onRatio;
      if (!active && frac > 0.85) {
        charging = (frac - 0.85) / 0.15;
      }
    }
    return { origin: laser.origin, end, angle, active, charging };
  }
  function checkArmCollisions(pose, obstacles, lasers, timeSec, linkRadius = 0.18) {
    const segs = [
      [pose.joints[0], pose.joints[1]],
      [pose.joints[1], pose.joints[2]],
      [pose.joints[2], pose.joints[3]]
    ];
    for (let i = 0; i < segs.length; i++) {
      const [a, b] = segs[i];
      for (const obs of obstacles) {
        if (obs.kind === "circle") {
          if (pointToSegmentDist({ x: obs.x, y: obs.y }, a, b) < obs.r + linkRadius) {
            return {
              hit: true,
              sourceId: obs.id,
              sourceKind: "obstacle",
              linkIndex: i,
              point: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
            };
          }
        } else {
          if (segmentIntersectsRect(a, b, obs.x, obs.y, obs.w, obs.h, linkRadius)) {
            return {
              hit: true,
              sourceId: obs.id,
              sourceKind: "obstacle",
              linkIndex: i,
              point: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
            };
          }
        }
      }
      for (const laser of lasers) {
        const ls = evaluateLaser(laser, timeSec);
        if (!ls.active) continue;
        if (segmentsIntersect(a, b, ls.origin, ls.end) || pointToSegmentDist(b, ls.origin, ls.end) < linkRadius + 0.08) {
          return {
            hit: true,
            sourceId: laser.id,
            sourceKind: "laser",
            linkIndex: i,
            point: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
          };
        }
      }
    }
    return { hit: false, sourceId: null, sourceKind: null, linkIndex: -1, point: null };
  }

  // src/levels.ts
  var LEVELS = [
    {
      id: 1,
      title: "First Reach",
      subtitle: "Forward Kinematics & Coordinate Grid",
      realWorldContext: "Calibration Bench \xB7 Basic 3-Axis Probe Alignment",
      arm: { l1: 4.2, l2: 3.4, l3: 2 },
      initialAnglesDeg: [15, 62, -32],
      allowIK: false,
      defaultMode: "fk",
      defaultShowEnvelope: false,
      waypoints: [
        { id: "w1", x: 5.5, y: 4.5, radius: 0.55, label: "PT-A" },
        { id: "w2", x: -3.5, y: 5.5, radius: 0.55, label: "PT-B" }
      ],
      obstacles: [],
      lasers: [],
      introConcepts: ["dof", "fk"],
      parTimeSec: 40,
      minBatteryForStar: 72,
      maxCollisionsForStar: 0,
      hasTutorial: true
    },
    {
      id: 2,
      title: "Workspace Envelope",
      subtitle: "Outer Reach, Inner Dead Zone & Fixtures",
      realWorldContext: "CNC Assembly Cell \xB7 Navigating Clamping Fixtures",
      arm: { l1: 5, l2: 2.2, l3: 1.4 },
      // rMax = 8.6, rMin = 1.4 (clear inner ring!)
      initialAnglesDeg: [135, -35, -20],
      allowIK: false,
      defaultMode: "fk",
      defaultShowEnvelope: true,
      waypoints: [
        { id: "w1", x: -5.5, y: 3.5, radius: 0.52, label: "CAL-1" },
        { id: "w2", x: 2.2, y: 5.8, radius: 0.52, label: "CAL-2" },
        { id: "w3", x: 6, y: -2, radius: 0.52, label: "CAL-3" }
      ],
      obstacles: [
        { kind: "rect", id: "fix1", x: -1.6, y: 4.2, w: 1.4, h: 1.2, label: "CLAMP" },
        { kind: "circle", id: "fix2", x: 4.4, y: 1.8, r: 0.95, label: "POST" }
      ],
      lasers: [],
      introConcepts: ["workspace"],
      parTimeSec: 55,
      minBatteryForStar: 68,
      maxCollisionsForStar: 0
    },
    {
      id: 3,
      title: "Singularity Watch",
      subtitle: "Keeping Elbows Bent Near Reach Limits",
      realWorldContext: "Satellite Servicing \xB7 Avoiding Joint Lock",
      arm: { l1: 4.2, l2: 3.4, l3: 2 },
      initialAnglesDeg: [-35, 65, -25],
      allowIK: false,
      defaultMode: "fk",
      defaultShowEnvelope: true,
      waypoints: [
        { id: "w1", x: 7.4, y: 2.2, radius: 0.5, label: "NODE-1" },
        { id: "w2", x: 1.5, y: 7.2, radius: 0.5, label: "NODE-2" },
        { id: "w3", x: -6.8, y: 3.6, radius: 0.5, label: "NODE-3" }
      ],
      obstacles: [
        { kind: "circle", id: "obs1", x: 3.6, y: 4.2, r: 1.05, label: "GYRO" },
        { kind: "rect", id: "obs2", x: -3.2, y: 4.8, w: 1.3, h: 1.5, label: "BUS" }
      ],
      lasers: [],
      introConcepts: ["singularity"],
      parTimeSec: 60,
      minBatteryForStar: 65,
      maxCollisionsForStar: 0
    },
    {
      id: 4,
      title: "Inverse Kinematics Lab",
      subtitle: "Direct (x, y) Targeting & Elbow-Up/Down",
      realWorldContext: "Micro-Electronics Lab \xB7 Automated Pick-and-Place",
      arm: { l1: 4.2, l2: 3.4, l3: 2 },
      initialAnglesDeg: [145, -55, -25],
      allowIK: true,
      defaultMode: "ik",
      defaultShowEnvelope: true,
      waypoints: [
        { id: "w1", x: -5.8, y: 4.2, radius: 0.48, label: "PAD-1" },
        { id: "w2", x: 5.2, y: 4.8, radius: 0.48, label: "PAD-2" },
        { id: "w3", x: 5.5, y: -4.2, radius: 0.48, label: "PAD-3" }
      ],
      obstacles: [
        { kind: "rect", id: "pill1", x: 0, y: 4.2, w: 1.4, h: 2.2, label: "OPTICS" },
        { kind: "circle", id: "pill2", x: 3.6, y: 0.2, r: 1, label: "CORE" }
      ],
      lasers: [],
      introConcepts: ["ik"],
      parTimeSec: 45,
      minBatteryForStar: 70,
      maxCollisionsForStar: 0
    },
    {
      id: 5,
      title: "Laser Safety Curtain",
      subtitle: "Timed Sweeping Grids & Energy Conservation",
      realWorldContext: "Automated Cleanroom \xB7 Optical Interlock Timing",
      arm: { l1: 4.2, l2: 3.4, l3: 2 },
      initialAnglesDeg: [-135, 50, 20],
      allowIK: true,
      defaultMode: "ik",
      defaultShowEnvelope: true,
      waypoints: [
        { id: "w1", x: -5.4, y: -4.4, radius: 0.48, label: "TEST-1" },
        { id: "w2", x: 4.8, y: -4.6, radius: 0.48, label: "TEST-2" },
        { id: "w3", x: 5.2, y: 4.6, radius: 0.48, label: "TEST-3" }
      ],
      obstacles: [
        { kind: "circle", id: "c1", x: -0.2, y: -4.2, r: 0.9, label: "MOUNT" },
        { kind: "rect", id: "r1", x: 2.8, y: 1.6, w: 1.3, h: 1.2, label: "STAGE" }
      ],
      lasers: [
        {
          id: "las1",
          origin: { x: 8.8, y: -1.4 },
          length: 7.4,
          baseAngle: Math.PI,
          sweepAmp: 0.34,
          speed: 1.15,
          phase: 0,
          dutyPeriod: 5.5,
          dutyOnRatio: 0.58
        }
      ],
      introConcepts: ["efficiency"],
      parTimeSec: 50,
      minBatteryForStar: 65,
      maxCollisionsForStar: 0
    },
    {
      id: 6,
      title: "Surgical Micro-Assembly",
      subtitle: "Full Kinematics Mastery Challenge",
      realWorldContext: "Precision Surgical Suite \xB7 Multi-Target Micro-Suture",
      arm: { l1: 4.4, l2: 3.2, l3: 1.8 },
      initialAnglesDeg: [160, -55, -25],
      allowIK: true,
      defaultMode: "ik",
      defaultShowEnvelope: true,
      waypoints: [
        { id: "w1", x: -6.2, y: 3.8, radius: 0.45, label: "SITE-1" },
        { id: "w2", x: 2.2, y: 6.4, radius: 0.45, label: "SITE-2" },
        { id: "w3", x: 6.2, y: -2.2, radius: 0.45, label: "SITE-3" },
        { id: "w4", x: -4.5, y: -5.4, radius: 0.45, label: "SITE-4" }
      ],
      obstacles: [
        { kind: "circle", id: "s1", x: -2.6, y: 3.6, r: 0.9, label: "RETRACT" },
        { kind: "rect", id: "s2", x: 3.6, y: 2.6, w: 1.3, h: 1.3, label: "SENSOR" },
        { kind: "circle", id: "s3", x: 0.6, y: -3.6, r: 0.95, label: "CLAMP" }
      ],
      lasers: [
        {
          id: "lasA",
          origin: { x: 8.6, y: 5.8 },
          length: 7.2,
          baseAngle: Math.PI * 0.85,
          sweepAmp: 0.28,
          speed: 1.1,
          phase: 0.4,
          dutyPeriod: 5,
          dutyOnRatio: 0.55
        },
        {
          id: "lasB",
          origin: { x: -8.6, y: -2.2 },
          length: 7,
          baseAngle: -0.15,
          sweepAmp: 0.3,
          speed: 1.25,
          phase: 2.6,
          dutyPeriod: 5.2,
          dutyOnRatio: 0.52
        }
      ],
      introConcepts: [],
      parTimeSec: 65,
      minBatteryForStar: 60,
      maxCollisionsForStar: 0
    }
  ];

  // src/renderer.ts
  var CadRenderer = class {
    canvas;
    ctx;
    vt = {
      cx: 400,
      cy: 300,
      scale: 28,
      width: 800,
      height: 600,
      safeLeft: 0,
      safeTop: 0,
      safeRight: 0,
      safeBottom: 0
    };
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable");
      this.ctx = ctx;
    }
    resize(width, height, insets) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.floor(width * dpr));
      this.canvas.height = Math.max(1, Math.floor(height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const usableW = Math.max(220, width - insets.left - insets.right);
      const usableH = Math.max(220, height - insets.top - insets.bottom);
      const worldSpan = 21.4;
      const scale = Math.min(usableW, usableH) / worldSpan;
      this.vt = {
        cx: insets.left + usableW / 2,
        cy: insets.top + usableH / 2,
        scale,
        width,
        height,
        safeLeft: insets.left,
        safeTop: insets.top,
        safeRight: insets.right,
        safeBottom: insets.bottom
      };
    }
    worldToScreen(p) {
      return {
        x: this.vt.cx + p.x * this.vt.scale,
        y: this.vt.cy - p.y * this.vt.scale
      };
    }
    screenToWorld(sx, sy) {
      return {
        x: (sx - this.vt.cx) / this.vt.scale,
        y: -(sy - this.vt.cy) / this.vt.scale
      };
    }
    render(data) {
      const { ctx, vt } = this;
      const { width, height } = vt;
      const bgGrad = ctx.createRadialGradient(
        vt.cx,
        vt.cy,
        vt.scale * 1.2,
        vt.cx,
        vt.cy,
        Math.max(width, height) * 0.78
      );
      bgGrad.addColorStop(0, "#101824");
      bgGrad.addColorStop(0.55, "#0b1018");
      bgGrad.addColorStop(1, "#070a0f");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);
      if (data.collisionFlash > 0.01) {
        ctx.fillStyle = `rgba(244, 63, 94, ${data.collisionFlash * 0.16})`;
        ctx.fillRect(0, 0, width, height);
      }
      this.drawGrid(data.timeSec);
      if (data.showEnvelope) {
        this.drawWorkspaceEnvelope(data.arm, data.singularity);
      }
      this.drawObstacles(data.obstacles, data.collisionSourceId, data.collisionFlash);
      this.drawLasers(data.lasers, data.timeSec);
      this.drawTrail(data.trail);
      this.drawWaypoints(
        data.waypoints,
        data.clearedIds,
        data.activeWaypointIndex,
        data.lockProgress,
        data.timeSec
      );
      if (data.mode === "ik" && data.ikTarget && !data.isTitleDemo) {
        this.drawIKTarget(data.ikTarget, data.pose.endEffector, data.ikReachable, data.timeSec);
      }
      this.drawLinkageArcs(data.pose, data.angles);
      this.drawRoboticArm(data);
      if (data.singularity.isWarning && !data.isTitleDemo) {
        this.drawSingularityWarning(data.pose, data.singularity, data.timeSec);
      }
      this.drawParticles(data.particles);
    }
    drawGrid(timeSec) {
      const { ctx, vt } = this;
      const minWX = Math.floor(-vt.cx / vt.scale) - 1;
      const maxWX = Math.ceil((vt.width - vt.cx) / vt.scale) + 1;
      const minWY = Math.floor(-(vt.height - vt.cy) / vt.scale) - 1;
      const maxWY = Math.ceil(vt.cy / vt.scale) + 1;
      if (vt.scale >= 22) {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.045)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = minWX; x <= maxWX; x += 0.5) {
          if (Math.abs(x % 1) < 0.01) continue;
          const sx = vt.cx + x * vt.scale;
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx, vt.height);
        }
        for (let y = minWY; y <= maxWY; y += 0.5) {
          if (Math.abs(y % 1) < 0.01) continue;
          const sy = vt.cy - y * vt.scale;
          ctx.moveTo(0, sy);
          ctx.lineTo(vt.width, sy);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(56, 189, 248, 0.095)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = minWX; x <= maxWX; x += 1) {
        if (x === 0) continue;
        const sx = vt.cx + x * vt.scale;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, vt.height);
      }
      for (let y = minWY; y <= maxWY; y += 1) {
        if (y === 0) continue;
        const sy = vt.cy - y * vt.scale;
        ctx.moveTo(0, sy);
        ctx.lineTo(vt.width, sy);
      }
      ctx.stroke();
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
      ctx.setLineDash([4, 6]);
      for (const r of [3, 6, 9]) {
        ctx.beginPath();
        ctx.arc(vt.cx, vt.cy, r * vt.scale, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      const sweepAngle = timeSec * 0.25 % (Math.PI * 2);
      const sweepR = 10.2 * vt.scale;
      const sweepGrad = ctx.createLinearGradient(
        vt.cx,
        vt.cy,
        vt.cx + Math.cos(sweepAngle) * sweepR,
        vt.cy - Math.sin(sweepAngle) * sweepR
      );
      sweepGrad.addColorStop(0, "rgba(34, 211, 238, 0.09)");
      sweepGrad.addColorStop(1, "rgba(34, 211, 238, 0.0)");
      ctx.strokeStyle = sweepGrad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(vt.cx, vt.cy);
      ctx.lineTo(
        vt.cx + Math.cos(sweepAngle) * sweepR,
        vt.cy - Math.sin(sweepAngle) * sweepR
      );
      ctx.stroke();
      ctx.strokeStyle = "rgba(34, 211, 238, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, vt.cy);
      ctx.lineTo(vt.width, vt.cy);
      ctx.moveTo(vt.cx, 0);
      ctx.lineTo(vt.cx, vt.height);
      ctx.stroke();
      ctx.fillStyle = "rgba(148, 163, 184, 0.65)";
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let x = -10; x <= 10; x += 2) {
        if (x === 0) continue;
        const sx = vt.cx + x * vt.scale;
        if (sx < vt.safeLeft + 16 || sx > vt.width - vt.safeRight - 16) continue;
        ctx.beginPath();
        ctx.strokeStyle = "rgba(34, 211, 238, 0.45)";
        ctx.moveTo(sx, vt.cy - 4);
        ctx.lineTo(sx, vt.cy + 4);
        ctx.stroke();
        ctx.fillText(`${x}`, sx, vt.cy + 6);
      }
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let y = -10; y <= 10; y += 2) {
        if (y === 0) continue;
        const sy = vt.cy - y * vt.scale;
        if (sy < vt.safeTop + 14 || sy > vt.height - vt.safeBottom - 14) continue;
        ctx.beginPath();
        ctx.strokeStyle = "rgba(34, 211, 238, 0.45)";
        ctx.moveTo(vt.cx - 4, sy);
        ctx.lineTo(vt.cx + 4, sy);
        ctx.stroke();
        ctx.fillText(`${y}`, vt.cx - 7, sy);
      }
      ctx.fillStyle = "rgba(34, 211, 238, 0.72)";
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText("+X", Math.min(vt.width - vt.safeRight - 12, vt.cx + 10.3 * vt.scale), vt.cy - 6);
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("+Y", vt.cx + 8, Math.max(vt.safeTop + 10, vt.cy - 10.3 * vt.scale));
    }
    drawWorkspaceEnvelope(arm, sing) {
      const { ctx, vt } = this;
      const env = computeWorkspace(arm);
      const rMaxPx = env.rMax * vt.scale;
      const rMinPx = env.rMin * vt.scale;
      ctx.save();
      ctx.beginPath();
      ctx.arc(vt.cx, vt.cy, rMaxPx, 0, Math.PI * 2, false);
      if (rMinPx > 2) {
        ctx.arc(vt.cx, vt.cy, rMinPx, 0, Math.PI * 2, true);
      }
      ctx.fillStyle = "rgba(34, 211, 238, 0.055)";
      ctx.fill();
      ctx.strokeStyle = sing.isWarning ? "rgba(245, 158, 11, 0.65)" : "rgba(34, 211, 238, 0.52)";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(vt.cx, vt.cy, rMaxPx, 0, Math.PI * 2);
      ctx.stroke();
      const lblAngle = -Math.PI * 0.25;
      const lx = vt.cx + Math.cos(lblAngle) * rMaxPx;
      const ly = vt.cy - Math.sin(lblAngle) * rMaxPx;
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(10, 16, 24, 0.85)";
      ctx.fillRect(lx - 42, ly - 10, 84, 18);
      ctx.strokeStyle = "rgba(34, 211, 238, 0.45)";
      ctx.lineWidth = 1;
      ctx.strokeRect(lx - 42, ly - 10, 84, 18);
      ctx.fillStyle = "#67e8f9";
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`Rmax ${env.rMax.toFixed(1)}`, lx, ly - 1);
      if (rMinPx > 4) {
        ctx.beginPath();
        ctx.arc(vt.cx, vt.cy, rMinPx, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(244, 63, 94, 0.10)";
        ctx.fill();
        ctx.strokeStyle = "rgba(251, 146, 60, 0.72)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#fdba74";
        ctx.font = '700 10px "Space Mono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(`Rmin ${env.rMin.toFixed(1)}`, vt.cx, vt.cy + rMinPx + 5);
      }
      ctx.restore();
    }
    drawObstacles(obstacles, hitId, flash) {
      const { ctx, vt } = this;
      for (const obs of obstacles) {
        const isHit = hitId === obs.id && flash > 0.05;
        ctx.save();
        if (obs.kind === "circle") {
          const sc = this.worldToScreen({ x: obs.x, y: obs.y });
          const rPx = obs.r * vt.scale;
          ctx.beginPath();
          ctx.arc(sc.x, sc.y, rPx, 0, Math.PI * 2);
          ctx.fillStyle = isHit ? "rgba(244, 63, 94, 0.35)" : "rgba(30, 41, 59, 0.92)";
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = isHit ? "#fb7185" : "#64748b";
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(sc.x, sc.y, Math.max(4, rPx - 5), 0, Math.PI * 2);
          ctx.strokeStyle = isHit ? "#fda4af" : "rgba(245, 158, 11, 0.55)";
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.setLineDash([]);
          if (obs.label) {
            ctx.fillStyle = "#cbd5e1";
            ctx.font = '700 10px "Chakra Petch", sans-serif';
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(obs.label, sc.x, sc.y);
          }
        } else {
          const sc = this.worldToScreen({ x: obs.x, y: obs.y });
          const wPx = obs.w * vt.scale;
          const hPx = obs.h * vt.scale;
          const x0 = sc.x - wPx / 2;
          const y0 = sc.y - hPx / 2;
          ctx.fillStyle = isHit ? "rgba(244, 63, 94, 0.35)" : "rgba(30, 41, 59, 0.92)";
          ctx.strokeStyle = isHit ? "#fb7185" : "#64748b";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(x0, y0, wPx, hPx, 5);
          ctx.fill();
          ctx.stroke();
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(x0 + 2, y0 + 2, wPx - 4, hPx - 4, 3);
          ctx.clip();
          ctx.strokeStyle = isHit ? "rgba(251, 113, 133, 0.35)" : "rgba(245, 158, 11, 0.18)";
          ctx.lineWidth = 1.2;
          for (let d = -hPx; d < wPx + hPx; d += 10) {
            ctx.beginPath();
            ctx.moveTo(x0 + d, y0);
            ctx.lineTo(x0 + d - hPx, y0 + hPx);
            ctx.stroke();
          }
          ctx.restore();
          ctx.fillStyle = "#94a3b8";
          for (const [bx, by] of [
            [x0 + 6, y0 + 6],
            [x0 + wPx - 6, y0 + 6],
            [x0 + 6, y0 + hPx - 6],
            [x0 + wPx - 6, y0 + hPx - 6]
          ]) {
            ctx.beginPath();
            ctx.arc(bx, by, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
          if (obs.label) {
            ctx.fillStyle = "#e2e8f0";
            ctx.font = '700 10px "Chakra Petch", sans-serif';
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(obs.label, sc.x, sc.y);
          }
        }
        ctx.restore();
      }
    }
    drawLasers(lasers, timeSec) {
      const { ctx, vt } = this;
      for (const laser of lasers) {
        const ls = evaluateLaser(laser, timeSec);
        const s0 = this.worldToScreen(ls.origin);
        const s1 = this.worldToScreen(ls.end);
        ctx.save();
        const sweepR = Math.min(laser.length * vt.scale, 1.8 * vt.scale);
        ctx.strokeStyle = "rgba(244, 63, 94, 0.18)";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.arc(
          s0.x,
          s0.y,
          sweepR,
          -(laser.baseAngle + laser.sweepAmp),
          -(laser.baseAngle - laser.sweepAmp)
        );
        ctx.stroke();
        ctx.setLineDash([]);
        if (ls.active) {
          ctx.strokeStyle = "rgba(244, 63, 94, 0.28)";
          ctx.lineWidth = 11;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(s0.x, s0.y);
          ctx.lineTo(s1.x, s1.y);
          ctx.stroke();
          ctx.strokeStyle = "rgba(251, 113, 133, 0.85)";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(s0.x, s0.y);
          ctx.lineTo(s1.x, s1.y);
          ctx.stroke();
          ctx.strokeStyle = "#fff1f2";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(s0.x, s0.y);
          ctx.lineTo(s1.x, s1.y);
          ctx.stroke();
        } else {
          ctx.strokeStyle = ls.charging > 0 ? `rgba(251, 113, 133, ${0.25 + ls.charging * 0.55})` : "rgba(148, 163, 184, 0.18)";
          ctx.lineWidth = ls.charging > 0 ? 2 : 1;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(s0.x, s0.y);
          ctx.lineTo(s1.x, s1.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = ls.active ? "#f43f5e" : "#64748b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s0.x, s0.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = ls.active ? "#fb7185" : ls.charging > 0 ? "#fbbf24" : "#475569";
        ctx.beginPath();
        ctx.arc(s0.x, s0.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    drawTrail(trail) {
      if (trail.length < 2) return;
      const { ctx } = this;
      ctx.save();
      ctx.lineCap = "round";
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1];
        const b = trail[i];
        const alpha = Math.max(0, 1 - b.age / 2.2) * 0.55;
        if (alpha <= 0.01) continue;
        const sa = this.worldToScreen(a);
        const sb = this.worldToScreen(b);
        ctx.strokeStyle = b.stress > 0.55 ? `rgba(245, 158, 11, ${alpha})` : `rgba(34, 211, 238, ${alpha})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(sa.x, sa.y);
        ctx.lineTo(sb.x, sb.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawWaypoints(waypoints, clearedIds, activeIdx, lockProgress, timeSec) {
      const { ctx, vt } = this;
      waypoints.forEach((wp, idx) => {
        const sc = this.worldToScreen({ x: wp.x, y: wp.y });
        const rPx = Math.max(12, wp.radius * vt.scale);
        const isCleared = clearedIds.has(wp.id);
        const isActive = idx === activeIdx && !isCleared;
        ctx.save();
        if (isCleared) {
          ctx.beginPath();
          ctx.arc(sc.x, sc.y, rPx * 0.72, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(52, 211, 153, 0.16)";
          ctx.fill();
          ctx.strokeStyle = "rgba(52, 211, 153, 0.75)";
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.strokeStyle = "#34d399";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(sc.x - 5, sc.y);
          ctx.lineTo(sc.x - 1, sc.y + 4);
          ctx.lineTo(sc.x + 6, sc.y - 4);
          ctx.stroke();
        } else {
          const pulse = 1 + Math.sin(timeSec * 4.2 + idx) * 0.08;
          const ringColor = isActive ? "#22d3ee" : "rgba(148, 163, 184, 0.45)";
          if (isActive) {
            ctx.beginPath();
            ctx.arc(sc.x, sc.y, rPx * 1.35 * pulse, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(34, 211, 238, 0.25)";
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(sc.x, sc.y, rPx, 0, Math.PI * 2);
          ctx.fillStyle = isActive ? "rgba(34, 211, 238, 0.12)" : "rgba(148, 163, 184, 0.06)";
          ctx.fill();
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = isActive ? 2 : 1.3;
          ctx.setLineDash(isActive ? [] : [4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sc.x - rPx - 5, sc.y);
          ctx.lineTo(sc.x - rPx + 4, sc.y);
          ctx.moveTo(sc.x + rPx - 4, sc.y);
          ctx.lineTo(sc.x + rPx + 5, sc.y);
          ctx.moveTo(sc.x, sc.y - rPx - 5);
          ctx.lineTo(sc.x, sc.y - rPx + 4);
          ctx.moveTo(sc.x, sc.y + rPx - 4);
          ctx.lineTo(sc.x, sc.y + rPx + 5);
          ctx.stroke();
          ctx.fillStyle = isActive ? "#67e8f9" : "#94a3b8";
          ctx.beginPath();
          ctx.arc(sc.x, sc.y, 3, 0, Math.PI * 2);
          ctx.fill();
          if (isActive && lockProgress > 0.01) {
            ctx.strokeStyle = "#34d399";
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(
              sc.x,
              sc.y,
              rPx + 4,
              -Math.PI / 2,
              -Math.PI / 2 + Math.PI * 2 * lockProgress
            );
            ctx.stroke();
          }
          const coordText = `${wp.label} (${wp.x.toFixed(1)}, ${wp.y.toFixed(1)})`;
          ctx.font = '700 10px "Space Mono", monospace';
          const tw = ctx.measureText(coordText).width + 10;
          const tx = sc.x - tw / 2;
          const ty = sc.y - rPx - 24;
          ctx.fillStyle = isActive ? "rgba(8, 22, 34, 0.88)" : "rgba(15, 23, 42, 0.72)";
          ctx.strokeStyle = isActive ? "rgba(34, 211, 238, 0.65)" : "rgba(100, 116, 139, 0.45)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(tx, ty, tw, 17, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isActive ? "#e0f2fe" : "#94a3b8";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(coordText, sc.x, ty + 8.5);
        }
        ctx.restore();
      });
    }
    drawIKTarget(target, tip, reachable, timeSec) {
      const { ctx } = this;
      const st = this.worldToScreen(target);
      const se = this.worldToScreen(tip);
      ctx.save();
      ctx.strokeStyle = reachable ? "rgba(45, 212, 191, 0.45)" : "rgba(244, 63, 94, 0.5)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(se.x, se.y);
      ctx.lineTo(st.x, st.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.translate(st.x, st.y);
      ctx.rotate(timeSec * 1.4);
      ctx.strokeStyle = reachable ? "#2dd4bf" : "#fb7185";
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-7, -7, 14, 14);
      ctx.restore();
    }
    drawLinkageArcs(pose, angles) {
      const { ctx, vt } = this;
      const arcSpecs = [
        {
          joint: pose.joints[0],
          start: 0,
          delta: angles.t1,
          radius: 1.05 * vt.scale,
          color: "rgba(34, 211, 238, 0.5)",
          label: `${Math.round(angles.t1 * RAD2DEG)}\xB0`
        },
        {
          joint: pose.joints[1],
          start: pose.worldAngles[0],
          delta: angles.t2,
          radius: 0.88 * vt.scale,
          color: "rgba(45, 212, 191, 0.5)",
          label: `${Math.round(angles.t2 * RAD2DEG)}\xB0`
        },
        {
          joint: pose.joints[2],
          start: pose.worldAngles[1],
          delta: angles.t3,
          radius: 0.72 * vt.scale,
          color: "rgba(245, 158, 11, 0.55)",
          label: `${Math.round(angles.t3 * RAD2DEG)}\xB0`
        }
      ];
      ctx.save();
      for (const spec of arcSpecs) {
        if (Math.abs(spec.delta) < 0.04) continue;
        const sc = this.worldToScreen(spec.joint);
        const a0 = -spec.start;
        const a1 = -(spec.start + spec.delta);
        const anticlockwise = spec.delta > 0;
        ctx.strokeStyle = spec.color.replace("0.5", "0.22").replace("0.55", "0.22");
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(sc.x, sc.y);
        ctx.lineTo(
          sc.x + Math.cos(a0) * (spec.radius + 6),
          sc.y + Math.sin(a0) * (spec.radius + 6)
        );
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = spec.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, spec.radius, a0, a1, anticlockwise);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawRoboticArm(data) {
      const { ctx } = this;
      const { pose, hoveredJoint, draggingJoint, lockProgress, singularity } = data;
      const pts = pose.joints.map((p) => this.worldToScreen(p));
      const linkColors = [
        { glow: "#22d3ee", core: "#cffafe", width: 12 },
        // L1 Cyan
        { glow: "#2dd4bf", core: "#ccfbf1", width: 10 },
        // L2 Teal
        { glow: "#f59e0b", core: "#fef3c7", width: 8 }
        // L3 Amber
      ];
      for (let i = 0; i < 3; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const style = linkColors[i];
        ctx.save();
        ctx.strokeStyle = style.glow;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = style.width + 8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = style.width + 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.strokeStyle = style.glow;
        ctx.lineWidth = style.width - 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = Math.max(2, style.width - 5);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.strokeStyle = style.core;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }
      const base = pts[0];
      ctx.save();
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(base.x, base.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(34, 211, 238, 0.4)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(base.x, base.y, 21, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#22d3ee";
      ctx.beginPath();
      ctx.arc(base.x, base.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      const hubColors = ["#22d3ee", "#2dd4bf", "#f59e0b"];
      for (let j = 1; j <= 2; j++) {
        const p = pts[j];
        const isHot = singularity.isWarning && singularity.hotJoints.includes(j);
        const isActive = hoveredJoint === j || draggingJoint === j;
        const col = isHot ? "#f43f5e" : hubColors[j];
        ctx.save();
        if (isActive) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(34, 211, 238, 0.16)";
          ctx.fill();
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        ctx.fillStyle = "#0f172a";
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, j === 1 ? 11 : 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const tip = pts[3];
      const tipAngle = -pose.worldAngles[2];
      const jawOpen = 0.34 - lockProgress * 0.22;
      const isTipActive = hoveredJoint === 3 || draggingJoint === 3;
      ctx.save();
      ctx.translate(tip.x, tip.y);
      ctx.rotate(tipAngle);
      if (isTipActive) {
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(245, 158, 11, 0.18)";
        ctx.fill();
      }
      ctx.strokeStyle = lockProgress > 0.05 ? "#34d399" : "#fbbf24";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(10, -4 - jawOpen * 16);
      ctx.lineTo(16, -2 - jawOpen * 8);
      ctx.moveTo(0, 4);
      ctx.lineTo(10, 4 + jawOpen * 16);
      ctx.lineTo(16, 2 + jawOpen * 8);
      ctx.stroke();
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = lockProgress > 0.05 ? "#34d399" : "#f59e0b";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = lockProgress > 0.05 ? "#34d399" : "#fef3c7";
      ctx.beginPath();
      ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawSingularityWarning(pose, sing, timeSec) {
      const { ctx } = this;
      const pulse = 0.55 + 0.45 * Math.sin(timeSec * 10);
      const color = sing.isCritical ? `rgba(244, 63, 94, ${0.45 + 0.4 * pulse})` : `rgba(245, 158, 11, ${0.4 + 0.35 * pulse})`;
      ctx.save();
      for (const jIdx of sing.hotJoints) {
        const p = this.worldToScreen(pose.joints[jIdx]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 16 + pulse * 10, 0, Math.PI * 2);
        ctx.stroke();
      }
      const tip = this.worldToScreen(pose.endEffector);
      const label = sing.isCritical ? "SINGULARITY LOCK" : "SINGULARITY ZONE";
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      const tw = ctx.measureText(label).width + 14;
      const bx = Math.max(12, Math.min(this.vt.width - tw - 12, tip.x - tw / 2));
      const by = Math.max(60, tip.y + 20);
      ctx.fillStyle = sing.isCritical ? "rgba(136, 19, 55, 0.92)" : "rgba(120, 53, 15, 0.92)";
      ctx.strokeStyle = sing.isCritical ? "#fb7185" : "#fbbf24";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fffbeb";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, bx + tw / 2, by + 9);
      ctx.restore();
    }
    drawParticles(particles) {
      const { ctx } = this;
      ctx.save();
      for (const p of particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        const sp = this.worldToScreen({ x: p.x, y: p.y });
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  };

  // src/storage.ts
  var SAVE_KEY = "servo_reach_studio_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedLevel: 1,
    starsByLevel: {},
    bestScoreByLevel: {},
    seenConcepts: [],
    showEnvelope: false,
    muted: false
  };
  async function loadStudioSave() {
    const raw = await loadState(SAVE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_SAVE);
    }
    const starsByLevel = {};
    if (raw.starsByLevel && typeof raw.starsByLevel === "object") {
      for (const [k, v] of Object.entries(raw.starsByLevel)) {
        const id = Number(k);
        if (Number.isFinite(id) && Number.isFinite(v)) {
          starsByLevel[id] = Math.max(0, Math.min(3, Math.round(Number(v))));
        }
      }
    }
    const bestScoreByLevel = {};
    if (raw.bestScoreByLevel && typeof raw.bestScoreByLevel === "object") {
      for (const [k, v] of Object.entries(raw.bestScoreByLevel)) {
        const id = Number(k);
        if (Number.isFinite(id) && Number.isFinite(v)) {
          bestScoreByLevel[id] = Math.max(0, Math.round(Number(v)));
        }
      }
    }
    return {
      schemaVersion: 1,
      unlockedLevel: Number.isFinite(raw.unlockedLevel) && raw.unlockedLevel >= 1 ? Math.min(6, Math.round(raw.unlockedLevel)) : 1,
      starsByLevel,
      bestScoreByLevel,
      seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts.filter((s) => typeof s === "string") : [],
      showEnvelope: typeof raw.showEnvelope === "boolean" ? raw.showEnvelope : false,
      muted: typeof raw.muted === "boolean" ? raw.muted : false
    };
  }
  async function persistStudioSave(data) {
    await saveState(SAVE_KEY, data);
  }
  function bindStudioAutoSave(getSnapshot) {
    return registerAutoSave(() => getSnapshot(), {
      intervalMs: 12e3,
      key: SAVE_KEY
    });
  }

  // src/main.ts
  var ServoReachStudio = class {
    canvas;
    renderer;
    audio;
    save = structuredClone(DEFAULT_SAVE);
    screen = "title";
    paused = false;
    levelIndex = 0;
    level = LEVELS[0];
    // Kinematics state
    angles = { t1: 0.3, t2: 0.5, t3: -0.25 };
    targetAngles = { t1: 0.3, t2: 0.5, t3: -0.25 };
    lastSafeAngles = { t1: 0.3, t2: 0.5, t3: -0.25 };
    prevVel = { t1: 0, t2: 0, t3: 0 };
    mode = "fk";
    elbowUp = true;
    ikTarget = null;
    ikReachable = true;
    showEnvelope = false;
    // Progression & gameplay metrics
    clearedIds = /* @__PURE__ */ new Set();
    lockProgress = 0;
    battery = 100;
    timeSec = 0;
    collisions = 0;
    singularitySec = 0;
    score = 0;
    collisionFlash = 0;
    collisionSourceId = null;
    collisionCooldown = 0;
    warningSoundCooldown = 0;
    // Visual effects
    trail = [];
    particles = [];
    animTime = 0;
    lastFrameMs = 0;
    rafId = 0;
    // Pointer interaction
    draggingJoint = -1;
    // 1=elbow, 2=wrist, 3=tip, 10=ikTarget
    hoveredJoint = -1;
    // Tutorial & Concept pop-ups
    tutorialStep = 0;
    tutorialMovedJoint = false;
    activeConceptId = null;
    conceptQueue = [];
    isGlossaryMode = false;
    // DOM references
    elHud = document.getElementById("hud-layer");
    elTitle = document.getElementById("title-overlay");
    elTitleLevels = document.getElementById("title-level-strip");
    elHudLevel = document.getElementById("hud-level");
    elHudSub = document.getElementById("hud-sub");
    elHudTargets = document.getElementById("hud-targets");
    elHudBatFill = document.getElementById("hud-bat-fill");
    elHudBatPct = document.getElementById("hud-bat-pct");
    elHudTime = document.getElementById("hud-time");
    elBtnEnvelope = document.getElementById("btn-envelope");
    elBtnConcepts = document.getElementById("btn-concepts");
    elBtnReset = document.getElementById("btn-reset");
    elBtnMute = document.getElementById("btn-mute");
    elBtnStart = document.getElementById("btn-start");
    elBtnModeFK = document.getElementById("btn-mode-fk");
    elBtnModeIK = document.getElementById("btn-mode-ik");
    elIKLockNote = document.getElementById("ik-lock-note");
    elFKPanel = document.getElementById("fk-panel");
    elIKPanel = document.getElementById("ik-panel");
    elBtnElbow = document.getElementById("btn-elbow-toggle");
    elIKHint = document.getElementById("ik-hint-copy");
    elIKSolvedAngles = document.getElementById("ik-solved-angles");
    elSliderT1 = document.getElementById("slider-t1");
    elSliderT2 = document.getElementById("slider-t2");
    elSliderT3 = document.getElementById("slider-t3");
    elValT1 = document.getElementById("val-t1");
    elValT2 = document.getElementById("val-t2");
    elValT3 = document.getElementById("val-t3");
    elTeleTip = document.getElementById("tele-tip");
    elTeleTarget = document.getElementById("tele-target");
    elStatusStrip = document.getElementById("status-strip");
    elTutBanner = document.getElementById("tutorial-banner");
    elTutTag = document.getElementById("tut-step-tag");
    elTutText = document.getElementById("tut-step-text");
    elConceptModal = document.getElementById("concept-modal");
    elConceptTabs = document.getElementById("concept-tabs");
    elConceptBadge = document.getElementById("concept-badge");
    elConceptTitle = document.getElementById("concept-title");
    elConceptSummary = document.getElementById("concept-summary");
    elConceptPlain = document.getElementById("concept-plain");
    elConceptFormula = document.getElementById("concept-formula");
    elConceptReal = document.getElementById("concept-realworld");
    elConceptTip = document.getElementById("concept-tip");
    elBtnConceptClose = document.getElementById("btn-concept-close");
    elResultModal = document.getElementById("result-modal");
    elResBadge = document.getElementById("res-badge");
    elResTitle = document.getElementById("res-title");
    elResStars = document.getElementById("res-stars");
    elResContext = document.getElementById("res-context");
    elResBat = document.getElementById("res-bat");
    elResTime = document.getElementById("res-time");
    elResScore = document.getElementById("res-score");
    elResTip = document.getElementById("res-tip");
    elBtnResReplay = document.getElementById("btn-res-replay");
    elBtnResNext = document.getElementById("btn-res-next");
    elDock = document.getElementById("control-dock");
    constructor() {
      this.canvas = document.getElementById("cad-canvas");
      this.renderer = new CadRenderer(this.canvas);
      this.audio = new StudioAudio(false);
      this.bindUI();
      this.bindCanvasPointer();
      this.bindKeyboard();
      this.handleResize();
      window.addEventListener("resize", () => this.handleResize());
      this.registerWindowHandle();
      this.bootstrap();
    }
    async bootstrap() {
      if (document.fonts?.ready) {
        await document.fonts.ready.catch(() => {
        });
      }
      this.save = await loadStudioSave();
      this.audio.setMuted(this.save.muted);
      this.updateMuteButton();
      this.renderTitleLevelStrip();
      bindStudioAutoSave(() => ({ ...this.save }));
      if (window.matchMedia?.("(pointer: coarse)").matches) {
        this.elIKHint.textContent = "Tap or drag anywhere on the grid to guide the probe to exact (x, y) coordinates.";
      }
      this.lastFrameMs = performance.now();
      this.loop(this.lastFrameMs);
    }
    handleResize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isPortraitPhone = w <= 680 && h > w;
      const isShortLandscape = h <= 450 && w > h;
      let insets = { left: 16, top: 64, right: 16, bottom: 16 };
      if (this.screen !== "title") {
        if (isPortraitPhone) {
          insets = { left: 10, top: 116, right: 10, bottom: Math.round(h * 0.36) };
        } else if (isShortLandscape) {
          insets = { left: 12, top: 46, right: 244, bottom: 10 };
        } else {
          const dockW = this.elDock.offsetWidth || (w <= 920 ? 234 : 268);
          insets = { left: 18, top: 68, right: dockW + 24, bottom: 18 };
        }
      }
      this.renderer.resize(w, h, insets);
    }
    bindUI() {
      const unlock = () => {
        void this.audio.unlockAndStart();
      };
      this.elBtnStart.addEventListener("click", () => {
        unlock();
        this.audio.play("ui_click");
        this.startLevel(Math.min(this.save.unlockedLevel, LEVELS.length));
      });
      this.elBtnEnvelope.addEventListener("click", () => {
        unlock();
        this.audio.play("ui_click");
        this.showEnvelope = !this.showEnvelope;
        this.save.showEnvelope = this.showEnvelope;
        this.elBtnEnvelope.classList.toggle("active", this.showEnvelope);
      });
      this.elBtnConcepts.addEventListener("click", () => {
        unlock();
        this.audio.play("ui_click");
        this.openGlossary();
      });
      this.elBtnReset.addEventListener("click", () => {
        unlock();
        this.audio.play("ui_click");
        this.startLevel(this.level.id, true);
      });
      this.elBtnMute.addEventListener("click", () => {
        unlock();
        const muted = this.audio.toggleMute();
        this.save.muted = muted;
        this.updateMuteButton();
        void persistStudioSave(this.save);
      });
      this.elBtnModeFK.addEventListener("click", () => {
        unlock();
        this.audio.play("ui_click");
        this.setMode("fk");
      });
      this.elBtnModeIK.addEventListener("click", () => {
        unlock();
        if (!this.level.allowIK) return;
        this.audio.play("ik_snap");
        this.setMode("ik");
      });
      this.elBtnElbow.addEventListener("click", () => {
        unlock();
        this.toggleElbow();
      });
      const onSlider = (joint, input) => {
        unlock();
        if (this.mode !== "fk") this.setMode("fk");
        const deg = Number(input.value);
        this.targetAngles[joint] = deg * DEG2RAD;
        this.onManualJointInput();
        this.audio.play("servo_tick", { volume: 0.25, jitter: 0.08, minGapMs: 75 });
      };
      this.elSliderT1.addEventListener("input", () => onSlider("t1", this.elSliderT1));
      this.elSliderT2.addEventListener("input", () => onSlider("t2", this.elSliderT2));
      this.elSliderT3.addEventListener("input", () => onSlider("t3", this.elSliderT3));
      document.querySelectorAll(".nudge-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          unlock();
          if (this.mode !== "fk") this.setMode("fk");
          const joint = btn.dataset.joint;
          const delta = Number(btn.dataset.delta || 0);
          const curDeg = Math.round(this.targetAngles[joint] * RAD2DEG);
          const limit = joint === "t1" ? 180 : 165;
          const nextDeg = clamp(curDeg + delta, -limit, limit);
          this.targetAngles[joint] = nextDeg * DEG2RAD;
          this.syncSlidersFromTargets();
          this.onManualJointInput();
          this.audio.play("servo_tick", { volume: 0.32 });
        });
      });
      this.elBtnConceptClose.addEventListener("click", () => {
        unlock();
        this.audio.play("ui_click");
        this.dismissConcept();
      });
      this.elBtnResReplay.addEventListener("click", () => {
        unlock();
        this.audio.play("ui_click");
        this.elResultModal.classList.add("hidden");
        this.startLevel(this.level.id, true);
      });
      this.elBtnResNext.addEventListener("click", () => {
        unlock();
        this.audio.play("ui_click");
        this.elResultModal.classList.add("hidden");
        if (this.screen === "gameover") {
          this.startLevel(this.level.id, true);
        } else {
          const nextId = this.level.id < LEVELS.length ? this.level.id + 1 : 1;
          this.startLevel(nextId);
        }
      });
    }
    bindCanvasPointer() {
      const getLocalPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
      };
      const hitTestJoint = (sp) => {
        const pose = computeFK(this.level.arm, this.angles);
        const hitRadius = 26;
        for (let j = 3; j >= 1; j--) {
          const jp = this.renderer.worldToScreen(pose.joints[j]);
          if (Math.hypot(sp.x - jp.x, sp.y - jp.y) <= hitRadius) {
            return j;
          }
        }
        return -1;
      };
      this.canvas.addEventListener("pointerdown", (e) => {
        void this.audio.unlockAndStart();
        if (this.screen !== "playing" || this.activeConceptId) return;
        const sp = getLocalPos(e);
        const wp = this.renderer.screenToWorld(sp.x, sp.y);
        if (this.mode === "ik") {
          this.draggingJoint = 10;
          this.canvas.setPointerCapture(e.pointerId);
          this.setIKTarget(wp.x, wp.y);
          this.audio.play("ik_snap", { volume: 0.35, minGapMs: 120 });
        } else {
          const j = hitTestJoint(sp);
          if (j >= 1) {
            this.draggingJoint = j;
            this.canvas.setPointerCapture(e.pointerId);
            this.audio.play("servo_tick", { volume: 0.3 });
          }
        }
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (this.screen !== "playing" || this.activeConceptId) return;
        const sp = getLocalPos(e);
        const wp = this.renderer.screenToWorld(sp.x, sp.y);
        if (this.draggingJoint === -1) {
          this.hoveredJoint = this.mode === "fk" ? hitTestJoint(sp) : -1;
          this.canvas.style.cursor = this.mode === "ik" ? "crosshair" : this.hoveredJoint >= 1 ? "grab" : "default";
          return;
        }
        if (this.draggingJoint === 10 && this.mode === "ik") {
          this.setIKTarget(wp.x, wp.y);
        } else if (this.draggingJoint >= 1 && this.draggingJoint <= 3) {
          this.canvas.style.cursor = "grabbing";
          const pose = computeFK(this.level.arm, this.targetAngles);
          const parentIdx = this.draggingJoint - 1;
          const parent = pose.joints[parentIdx];
          const desiredWorldAngle = Math.atan2(wp.y - parent.y, wp.x - parent.x);
          if (this.draggingJoint === 1) {
            this.targetAngles.t1 = wrapAngle(desiredWorldAngle);
          } else if (this.draggingJoint === 2) {
            const rel = wrapAngle(desiredWorldAngle - this.targetAngles.t1);
            this.targetAngles.t2 = clamp(rel, -165 * DEG2RAD, 165 * DEG2RAD);
          } else if (this.draggingJoint === 3) {
            const rel = wrapAngle(
              desiredWorldAngle - (this.targetAngles.t1 + this.targetAngles.t2)
            );
            this.targetAngles.t3 = clamp(rel, -165 * DEG2RAD, 165 * DEG2RAD);
          }
          this.syncSlidersFromTargets();
          this.onManualJointInput();
          this.audio.play("servo_tick", { volume: 0.2, jitter: 0.08, minGapMs: 80 });
        }
      });
      const endDrag = () => {
        this.draggingJoint = -1;
        this.canvas.style.cursor = this.mode === "ik" ? "crosshair" : "default";
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          void this.audio.unlockAndStart();
          this.startLevel(Math.min(this.save.unlockedLevel, LEVELS.length));
          return;
        }
        if (this.activeConceptId && (e.key === "Enter" || e.key === "Escape" || e.key === " ")) {
          e.preventDefault();
          this.dismissConcept();
          return;
        }
        if (this.screen !== "playing") return;
        const stepRad = 4 * DEG2RAD;
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          if (this.mode === "fk") {
            this.targetAngles.t1 = wrapAngle(this.targetAngles.t1 + stepRad);
            this.syncSlidersFromTargets();
            this.onManualJointInput();
          } else if (this.ikTarget) {
            this.setIKTarget(this.ikTarget.x - 0.35, this.ikTarget.y);
          }
        } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          if (this.mode === "fk") {
            this.targetAngles.t1 = wrapAngle(this.targetAngles.t1 - stepRad);
            this.syncSlidersFromTargets();
            this.onManualJointInput();
          } else if (this.ikTarget) {
            this.setIKTarget(this.ikTarget.x + 0.35, this.ikTarget.y);
          }
        } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
          if (this.mode === "fk") {
            this.targetAngles.t2 = clamp(this.targetAngles.t2 + stepRad, -165 * DEG2RAD, 165 * DEG2RAD);
            this.syncSlidersFromTargets();
            this.onManualJointInput();
          } else if (this.ikTarget) {
            this.setIKTarget(this.ikTarget.x, this.ikTarget.y + 0.35);
          }
        } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
          if (this.mode === "fk") {
            this.targetAngles.t2 = clamp(this.targetAngles.t2 - stepRad, -165 * DEG2RAD, 165 * DEG2RAD);
            this.syncSlidersFromTargets();
            this.onManualJointInput();
          } else if (this.ikTarget) {
            this.setIKTarget(this.ikTarget.x, this.ikTarget.y - 0.35);
          }
        } else if (e.key === "q" || e.key === "Q") {
          if (this.mode === "fk") {
            this.targetAngles.t3 = clamp(this.targetAngles.t3 + stepRad, -165 * DEG2RAD, 165 * DEG2RAD);
            this.syncSlidersFromTargets();
            this.onManualJointInput();
          }
        } else if (e.key === "e" || e.key === "E") {
          if (this.mode === "ik") {
            this.toggleElbow();
          } else {
            this.targetAngles.t3 = clamp(this.targetAngles.t3 - stepRad, -165 * DEG2RAD, 165 * DEG2RAD);
            this.syncSlidersFromTargets();
            this.onManualJointInput();
          }
        } else if (e.key === " ") {
          e.preventDefault();
          this.showEnvelope = !this.showEnvelope;
          this.elBtnEnvelope.classList.toggle("active", this.showEnvelope);
        } else if (e.key === "r" || e.key === "R") {
          this.startLevel(this.level.id, true);
        } else if (e.key === "m" || e.key === "M") {
          this.save.muted = this.audio.toggleMute();
          this.updateMuteButton();
        }
      });
    }
    pollGamepad(dt) {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad || this.screen !== "playing" || this.activeConceptId) return;
      const dead = 0.2;
      const lx = Math.abs(pad.axes[0] || 0) > dead ? pad.axes[0] : 0;
      const ly = Math.abs(pad.axes[1] || 0) > dead ? pad.axes[1] : 0;
      const rx = Math.abs(pad.axes[2] || 0) > dead ? pad.axes[2] : 0;
      if (this.mode === "fk") {
        if (lx || ly || rx) {
          this.targetAngles.t1 = wrapAngle(this.targetAngles.t1 - lx * 1.4 * dt);
          this.targetAngles.t2 = clamp(
            this.targetAngles.t2 - ly * 1.6 * dt,
            -165 * DEG2RAD,
            165 * DEG2RAD
          );
          this.targetAngles.t3 = clamp(
            this.targetAngles.t3 - rx * 1.8 * dt,
            -165 * DEG2RAD,
            165 * DEG2RAD
          );
          this.syncSlidersFromTargets();
          this.onManualJointInput();
        }
      } else if (this.ikTarget && (lx || ly)) {
        this.setIKTarget(this.ikTarget.x + lx * 4.5 * dt, this.ikTarget.y - ly * 4.5 * dt);
      }
    }
    renderTitleLevelStrip() {
      this.elTitleLevels.innerHTML = "";
      for (const lvl of LEVELS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lvl-chip";
        const unlocked = lvl.id <= this.save.unlockedLevel;
        btn.disabled = !unlocked;
        const stars = this.save.starsByLevel[lvl.id] || 0;
        const starStr = unlocked ? "\u2605".repeat(stars) + "\u2606".repeat(3 - stars) : "\u{1F512}";
        btn.innerHTML = `<span>L${lvl.id}</span><span class="lvl-stars">${starStr}</span>`;
        btn.title = `${lvl.title}: ${lvl.subtitle}`;
        btn.addEventListener("click", () => {
          void this.audio.unlockAndStart();
          this.audio.play("ui_click");
          this.startLevel(lvl.id);
        });
        this.elTitleLevels.appendChild(btn);
      }
    }
    startLevel(levelId, skipConceptPopups = false) {
      const idx = clamp(levelId - 1, 0, LEVELS.length - 1);
      this.levelIndex = idx;
      this.level = LEVELS[idx];
      this.screen = "playing";
      this.paused = false;
      const [d1, d2, d3] = this.level.initialAnglesDeg;
      this.angles = { t1: d1 * DEG2RAD, t2: d2 * DEG2RAD, t3: d3 * DEG2RAD };
      this.targetAngles = { ...this.angles };
      this.lastSafeAngles = { ...this.angles };
      this.prevVel = { t1: 0, t2: 0, t3: 0 };
      this.clearedIds.clear();
      this.lockProgress = 0;
      this.battery = 100;
      this.timeSec = 0;
      this.collisions = 0;
      this.singularitySec = 0;
      this.collisionFlash = 0;
      this.collisionSourceId = null;
      this.collisionCooldown = 0;
      this.trail = [];
      this.particles = [];
      this.elbowUp = true;
      this.showEnvelope = this.level.defaultShowEnvelope || this.save.showEnvelope;
      this.elBtnEnvelope.classList.toggle("active", this.showEnvelope);
      this.elBtnModeIK.disabled = !this.level.allowIK;
      this.elIKLockNote.textContent = this.level.allowIK ? "Unlocked" : "IK Lv.4+";
      this.elIKLockNote.style.color = this.level.allowIK ? "#2dd4bf" : "#64748b";
      this.setMode(this.level.defaultMode);
      this.syncSlidersFromTargets();
      this.elTitle.classList.add("hidden");
      this.elResultModal.classList.add("hidden");
      this.elHud.classList.remove("hidden");
      this.tutorialStep = 0;
      this.tutorialMovedJoint = false;
      this.updateTutorialBanner();
      this.conceptQueue = [];
      if (!skipConceptPopups && !this.level.hasTutorial) {
        for (const cid of this.level.introConcepts) {
          if (!this.save.seenConcepts.includes(cid)) {
            this.conceptQueue.push(cid);
          }
        }
        if (this.conceptQueue.length > 0) {
          this.showNextQueuedConcept();
        }
      }
      this.handleResize();
      this.updateHUD();
    }
    setMode(mode) {
      if (mode === "ik" && !this.level.allowIK) return;
      this.mode = mode;
      this.elBtnModeFK.classList.toggle("active", mode === "fk");
      this.elBtnModeIK.classList.toggle("active", mode === "ik");
      this.elFKPanel.classList.toggle("hidden", mode === "ik");
      this.elIKPanel.classList.toggle("hidden", mode !== "ik");
      if (mode === "ik") {
        const pose = computeFK(this.level.arm, this.angles);
        this.ikTarget = { ...pose.endEffector };
        this.ikReachable = true;
        this.elBtnElbow.textContent = this.elbowUp ? "Posture: Elbow-Up (E)" : "Posture: Elbow-Down (E)";
      }
    }
    toggleElbow() {
      this.elbowUp = !this.elbowUp;
      this.audio.play("ik_snap", { volume: 0.45 });
      this.elBtnElbow.textContent = this.elbowUp ? "Posture: Elbow-Up (E)" : "Posture: Elbow-Down (E)";
      if (this.mode === "ik" && this.ikTarget) {
        this.setIKTarget(this.ikTarget.x, this.ikTarget.y);
      }
    }
    setIKTarget(x, y) {
      this.ikTarget = { x, y };
      const sol = solveIK3Link(this.level.arm, this.ikTarget, this.elbowUp);
      this.ikReachable = sol.reachable;
      this.targetAngles = { ...sol.angles };
      this.syncSlidersFromTargets();
    }
    onManualJointInput() {
      if (this.level.hasTutorial && this.tutorialStep === 0 && !this.tutorialMovedJoint) {
        const [d1, d2, d3] = this.level.initialAnglesDeg;
        const moved = Math.abs(this.targetAngles.t1 * RAD2DEG - d1) >= 6 || Math.abs(this.targetAngles.t2 * RAD2DEG - d2) >= 6 || Math.abs(this.targetAngles.t3 * RAD2DEG - d3) >= 6;
        if (moved) {
          this.tutorialMovedJoint = true;
          this.tutorialStep = 1;
          this.updateTutorialBanner();
        }
      }
    }
    updateTutorialBanner() {
      if (!this.level.hasTutorial || this.screen !== "playing") {
        this.elTutBanner.classList.add("hidden");
        return;
      }
      this.elTutBanner.classList.remove("hidden");
      if (this.tutorialStep === 0) {
        this.elTutTag.textContent = "GUIDED TUTORIAL \xB7 STEP 1 OF 3";
        this.elTutText.textContent = "Move \u03B81, \u03B82, or \u03B83 sliders \u2014 or drag any glowing joint hub on the grid \u2014 to steer your 3-DOF robotic arm.";
      } else if (this.tutorialStep === 1) {
        this.elTutTag.textContent = "GUIDED TUTORIAL \xB7 STEP 2 OF 3";
        this.elTutText.textContent = "Guide the gripper tip onto glowing target PT-A (5.5, 4.5) and hold steady to lock on!";
      } else {
        this.elTutTag.textContent = "GUIDED TUTORIAL \xB7 STEP 3 OF 3";
        this.elTutText.textContent = "Target PT-A locked! Now smoothly reach PT-B (-3.5, 5.5) while keeping your battery meter green.";
      }
    }
    showNextQueuedConcept() {
      const next = this.conceptQueue.shift();
      if (!next) {
        this.activeConceptId = null;
        this.elConceptModal.classList.add("hidden");
        return;
      }
      this.isGlossaryMode = false;
      this.showConcept(next, false);
    }
    openGlossary() {
      this.isGlossaryMode = true;
      const defaultId = this.level.introConcepts[0] || "dof";
      this.showConcept(defaultId, true);
    }
    showConcept(id, showTabs) {
      const card = CONCEPTS[id];
      if (!card) return;
      this.activeConceptId = id;
      if (!this.save.seenConcepts.includes(id)) {
        this.save.seenConcepts.push(id);
        void persistStudioSave(this.save);
      }
      this.elConceptTabs.classList.toggle("hidden", !showTabs);
      if (showTabs) {
        this.elConceptTabs.innerHTML = "";
        for (const cid of CONCEPT_ORDER) {
          const c = CONCEPTS[cid];
          const tab = document.createElement("button");
          tab.type = "button";
          tab.className = `concept-tab${cid === id ? " active" : ""}`;
          tab.textContent = c.badge;
          tab.addEventListener("click", () => {
            this.audio.play("ui_click");
            this.showConcept(cid, true);
          });
          this.elConceptTabs.appendChild(tab);
        }
      }
      this.elConceptBadge.textContent = card.badge;
      this.elConceptTitle.textContent = card.title;
      this.elConceptSummary.textContent = card.summary;
      this.elConceptPlain.textContent = card.plainLanguage;
      this.elConceptFormula.textContent = card.formulaHint;
      this.elConceptReal.innerHTML = `<strong>Real-World Engineering:</strong> ${card.realWorld}`;
      this.elConceptTip.innerHTML = `<strong>Try This:</strong> ${card.tryTip}`;
      this.elBtnConceptClose.textContent = showTabs ? "BACK TO STUDIO" : this.conceptQueue.length > 0 ? "NEXT CONCEPT" : "GOT IT";
      this.elConceptModal.classList.remove("hidden");
    }
    dismissConcept() {
      if (!this.activeConceptId) return;
      if (this.isGlossaryMode) {
        this.activeConceptId = null;
        this.elConceptModal.classList.add("hidden");
        return;
      }
      this.showNextQueuedConcept();
    }
    syncSlidersFromTargets() {
      const d1 = Math.round(this.targetAngles.t1 * RAD2DEG);
      const d2 = Math.round(this.targetAngles.t2 * RAD2DEG);
      const d3 = Math.round(this.targetAngles.t3 * RAD2DEG);
      this.elSliderT1.value = String(d1);
      this.elSliderT2.value = String(d2);
      this.elSliderT3.value = String(d3);
      this.elValT1.textContent = `${d1}\xB0`;
      this.elValT2.textContent = `${d2}\xB0`;
      this.elValT3.textContent = `${d3}\xB0`;
      this.elIKSolvedAngles.textContent = `\u03B81 ${d1}\xB0 \xB7 \u03B82 ${d2}\xB0 \xB7 \u03B83 ${d3}\xB0`;
    }
    updateMuteButton() {
      const m = this.audio.isMuted();
      this.elBtnMute.textContent = m ? "Audio: OFF" : "Audio: ON";
      this.elBtnMute.classList.toggle("active", !m);
    }
    spawnParticles(worldPos, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const spd = 1.2 + Math.random() * 2.6;
        this.particles.push({
          x: worldPos.x,
          y: worldPos.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0.55 + Math.random() * 0.35,
          maxLife: 0.9,
          color,
          size: 2.2 + Math.random() * 2.2
        });
      }
    }
    getActiveWaypointIndex() {
      for (let i = 0; i < this.level.waypoints.length; i++) {
        if (!this.clearedIds.has(this.level.waypoints[i].id)) return i;
      }
      return -1;
    }
    step(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(0.05, Math.max(1e-3, dt));
      this.animTime += clampedDt;
      if (this.screen === "title") {
        const t = this.animTime;
        const target = {
          x: Math.cos(t * 0.55) * 5.6 + Math.sin(t * 1.1) * 1.4,
          y: Math.sin(t * 0.72) * 5.2
        };
        const sol = solveIK3Link(LEVELS[0].arm, target, true);
        this.angles.t1 = wrapAngle(this.angles.t1 + angleDiff(sol.angles.t1, this.angles.t1) * clampedDt * 3.5);
        this.angles.t2 = wrapAngle(this.angles.t2 + angleDiff(sol.angles.t2, this.angles.t2) * clampedDt * 3.5);
        this.angles.t3 = wrapAngle(this.angles.t3 + angleDiff(sol.angles.t3, this.angles.t3) * clampedDt * 3.5);
        const pose2 = computeFK(LEVELS[0].arm, this.angles);
        this.trail.push({ x: pose2.endEffector.x, y: pose2.endEffector.y, age: 0, stress: 0 });
        this.updateEffects(clampedDt);
        return;
      }
      if (this.screen !== "playing" || this.activeConceptId) {
        this.updateEffects(clampedDt);
        return;
      }
      this.pollGamepad(clampedDt);
      this.timeSec += clampedDt;
      if (this.collisionCooldown > 0) this.collisionCooldown -= clampedDt;
      if (this.warningSoundCooldown > 0) this.warningSoundCooldown -= clampedDt;
      const maxSpeed = this.mode === "ik" ? 3.2 : 4.2;
      const d1 = angleDiff(this.targetAngles.t1, this.angles.t1);
      const d2 = angleDiff(this.targetAngles.t2, this.angles.t2);
      const d3 = angleDiff(this.targetAngles.t3, this.angles.t3);
      const k = 10.5;
      const v1 = clamp(d1 * k, -maxSpeed, maxSpeed);
      const v2 = clamp(d2 * k, -maxSpeed, maxSpeed);
      const v3 = clamp(d3 * k, -maxSpeed, maxSpeed);
      const nextAngles = {
        t1: wrapAngle(this.angles.t1 + v1 * clampedDt),
        t2: clamp(this.angles.t2 + v2 * clampedDt, -165 * DEG2RAD, 165 * DEG2RAD),
        t3: clamp(this.angles.t3 + v3 * clampedDt, -165 * DEG2RAD, 165 * DEG2RAD)
      };
      const totalSpeed = Math.abs(v1) + Math.abs(v2) + Math.abs(v3);
      const jerk = Math.abs(v1 - this.prevVel.t1) + Math.abs(v2 - this.prevVel.t2) + Math.abs(v3 - this.prevVel.t3);
      this.prevVel = { t1: v1, t2: v2, t3: v3 };
      const travelDrain = totalSpeed * clampedDt * 0.42;
      const jerkDrain = Math.max(0, jerk - 0.35) * 0.28;
      const motionStress = clamp(jerk / 3.2, 0, 1);
      const nextPose = computeFK(this.level.arm, nextAngles);
      const hit = checkArmCollisions(
        nextPose,
        this.level.obstacles,
        this.level.lasers,
        this.timeSec
      );
      if (hit.hit) {
        this.collisionFlash = 1;
        this.collisionSourceId = hit.sourceId;
        if (this.collisionCooldown <= 0) {
          this.collisions += 1;
          this.battery = Math.max(0, this.battery - 12);
          this.collisionCooldown = 0.85;
          this.audio.play("collision_hit", { volume: 0.7 });
          navigator.vibrate?.(30);
          if (hit.point) {
            this.spawnParticles(hit.point, "#fb7185", 14);
          }
          this.angles = { ...this.lastSafeAngles };
          this.targetAngles = { ...this.lastSafeAngles };
          if (this.mode === "ik") {
            const safePose = computeFK(this.level.arm, this.lastSafeAngles);
            this.ikTarget = { ...safePose.endEffector };
          }
          this.syncSlidersFromTargets();
        }
      } else {
        this.angles = nextAngles;
        this.lastSafeAngles = { ...nextAngles };
        this.battery = Math.max(0, this.battery - travelDrain - jerkDrain);
      }
      const pose = computeFK(this.level.arm, this.angles);
      const sing = computeSingularity(this.level.arm, this.angles, pose);
      if (sing.isWarning) {
        this.singularitySec += clampedDt;
        const singDrain = (sing.isCritical ? 3.8 : 1.6) * clampedDt;
        this.battery = Math.max(0, this.battery - singDrain);
        if (this.warningSoundCooldown <= 0) {
          this.audio.play("warning_buzz", { volume: 0.4 });
          this.warningSoundCooldown = 1.6;
        }
      }
      const lastTrail = this.trail[this.trail.length - 1];
      if (!lastTrail || Math.hypot(pose.endEffector.x - lastTrail.x, pose.endEffector.y - lastTrail.y) > 0.08) {
        this.trail.push({
          x: pose.endEffector.x,
          y: pose.endEffector.y,
          age: 0,
          stress: Math.max(motionStress, sing.isWarning ? 0.8 : 0)
        });
        if (this.trail.length > 90) this.trail.shift();
      }
      const activeIdx = this.getActiveWaypointIndex();
      if (activeIdx >= 0) {
        const wp = this.level.waypoints[activeIdx];
        const d = dist(pose.endEffector, wp);
        if (d <= wp.radius) {
          if (this.lockProgress === 0) {
            this.audio.play("target_lock", { volume: 0.45 });
          }
          this.lockProgress = Math.min(1, this.lockProgress + clampedDt / 0.42);
          if (this.lockProgress >= 1) {
            this.clearedIds.add(wp.id);
            this.lockProgress = 0;
            this.score += 250;
            this.audio.play("waypoint_clear", { volume: 0.72 });
            navigator.vibrate?.(18);
            this.spawnParticles({ x: wp.x, y: wp.y }, "#34d399", 18);
            if (this.level.hasTutorial && this.clearedIds.size === 1) {
              this.tutorialStep = 2;
              this.updateTutorialBanner();
              if (!this.save.seenConcepts.includes("fk")) {
                this.conceptQueue.push("dof", "fk");
                this.showNextQueuedConcept();
              }
            }
            if (this.clearedIds.size >= this.level.waypoints.length) {
              this.finishLevel();
            }
          }
        } else {
          this.lockProgress = Math.max(0, this.lockProgress - clampedDt * 2.4);
        }
      }
      if (this.battery <= 0 && this.screen === "playing") {
        this.triggerGameOver();
      }
      this.updateEffects(clampedDt);
      this.updateHUD(pose, sing);
    }
    updateEffects(dt) {
      if (this.collisionFlash > 0) {
        this.collisionFlash = Math.max(0, this.collisionFlash - dt * 2.8);
      }
      for (let i = this.trail.length - 1; i >= 0; i--) {
        this.trail[i].age += dt;
        if (this.trail[i].age > 2.2) this.trail.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
    }
    finishLevel() {
      this.screen = "level_complete";
      this.audio.play("medal_fanfare", { volume: 0.8 });
      let stars = 1;
      if (this.battery >= this.level.minBatteryForStar && this.collisions <= this.level.maxCollisionsForStar) {
        stars = 2;
        if (this.timeSec <= this.level.parTimeSec) {
          stars = 3;
        }
      }
      const levelScore = Math.round(
        this.clearedIds.size * 250 + this.battery * 8 + Math.max(0, this.level.parTimeSec - this.timeSec) * 12 - this.collisions * 120
      );
      this.score = Math.max(100, levelScore);
      const prevStars = this.save.starsByLevel[this.level.id] || 0;
      this.save.starsByLevel[this.level.id] = Math.max(prevStars, stars);
      const prevBest = this.save.bestScoreByLevel[this.level.id] || 0;
      this.save.bestScoreByLevel[this.level.id] = Math.max(prevBest, this.score);
      if (this.level.id >= this.save.unlockedLevel && this.level.id < LEVELS.length) {
        this.save.unlockedLevel = this.level.id + 1;
      }
      void persistStudioSave(this.save);
      this.renderTitleLevelStrip();
      this.elResBadge.textContent = this.level.id === LEVELS.length ? "STUDIO MASTERED" : `MISSION ${this.level.id} COMPLETE`;
      this.elResTitle.textContent = this.level.title;
      this.elResStars.textContent = "\u2605".repeat(stars) + "\u2606".repeat(3 - stars);
      this.elResContext.textContent = this.level.realWorldContext;
      this.elResBat.textContent = `${Math.round(this.battery)}%`;
      this.elResTime.textContent = `${this.timeSec.toFixed(1)}s`;
      this.elResScore.textContent = String(this.score);
      const tip = stars === 3 ? "Outstanding precision! Smooth, collision-free motion kept servo power consumption minimal." : this.collisions > 0 ? "Tip for 3 Stars: Avoid fixtures and active laser sweeps to prevent collision battery penalties." : this.battery < this.level.minBatteryForStar ? "Tip for 3 Stars: Glide in calm, direct arcs and keep a slight bend in \u03B82 to avoid singularity drain." : `Tip for 3 Stars: Finish under ${this.level.parTimeSec}s while keeping battery above ${this.level.minBatteryForStar}%.`;
      this.elResTip.textContent = tip;
      this.elBtnResNext.textContent = this.level.id < LEVELS.length ? "NEXT MISSION" : "REPLAY FROM LVL 1";
      this.elTutBanner.classList.add("hidden");
      this.elResultModal.classList.remove("hidden");
    }
    triggerGameOver() {
      this.screen = "gameover";
      this.audio.play("warning_buzz", { volume: 0.7 });
      this.elResBadge.textContent = "BATTERY DEPLETED";
      this.elResTitle.textContent = `${this.level.title} \u2014 Power Exhausted`;
      this.elResStars.textContent = "\u2606\u2606\u2606";
      this.elResContext.textContent = "Jerky reversals, collisions, and holding inside singularity zones drain servo batteries quickly.";
      this.elResBat.textContent = "0%";
      this.elResTime.textContent = `${this.timeSec.toFixed(1)}s`;
      this.elResScore.textContent = String(this.score);
      this.elResTip.textContent = "Engineering Tip: Plan a smooth route around obstacles and keep the elbow slightly bent to conserve power.";
      this.elBtnResNext.textContent = "RETRY MISSION";
      this.elTutBanner.classList.add("hidden");
      this.elResultModal.classList.remove("hidden");
    }
    updateHUD(pose = computeFK(this.level.arm, this.angles), sing = computeSingularity(this.level.arm, this.angles, pose)) {
      this.elHudLevel.textContent = `LVL ${this.level.id}/${LEVELS.length} \xB7 ${this.level.title}`;
      this.elHudSub.textContent = this.level.subtitle;
      this.elHudTargets.textContent = `${this.clearedIds.size}/${this.level.waypoints.length}`;
      const bat = Math.round(this.battery);
      this.elHudBatPct.textContent = `${bat}%`;
      this.elHudBatFill.style.width = `${bat}%`;
      this.elHudBatFill.classList.toggle("warn", bat < 55 && bat >= 25);
      this.elHudBatFill.classList.toggle("crit", bat < 25);
      this.elHudTime.textContent = `${this.timeSec.toFixed(1)}s`;
      this.elTeleTip.textContent = `(${pose.endEffector.x.toFixed(1)}, ${pose.endEffector.y.toFixed(1)})`;
      const activeIdx = this.getActiveWaypointIndex();
      if (activeIdx >= 0) {
        const wp = this.level.waypoints[activeIdx];
        this.elTeleTarget.textContent = `(${wp.x.toFixed(1)}, ${wp.y.toFixed(1)})`;
      } else {
        this.elTeleTarget.textContent = "ALL LOCKED";
      }
      if (this.collisionFlash > 0.15) {
        this.elStatusStrip.textContent = "COLLISION DETECTED \xB7 -12% BAT";
        this.elStatusStrip.className = "status-strip danger";
      } else if (sing.isCritical) {
        this.elStatusStrip.textContent = "SINGULARITY LOCK \xB7 Bend Elbow";
        this.elStatusStrip.className = "status-strip danger";
      } else if (sing.isWarning) {
        this.elStatusStrip.textContent = "Singularity Warning \xB7 Extra Drain";
        this.elStatusStrip.className = "status-strip warn";
      } else if (this.lockProgress > 0.05) {
        this.elStatusStrip.textContent = `Locking Target\u2026 ${Math.round(this.lockProgress * 100)}%`;
        this.elStatusStrip.className = "status-strip";
      } else {
        this.elStatusStrip.textContent = "Nominal \xB7 Smooth Control";
        this.elStatusStrip.className = "status-strip";
      }
    }
    draw() {
      const activeLevel = this.screen === "title" ? LEVELS[0] : this.level;
      const pose = computeFK(activeLevel.arm, this.angles);
      const sing = computeSingularity(activeLevel.arm, this.angles, pose);
      this.renderer.render({
        arm: activeLevel.arm,
        angles: this.angles,
        pose,
        singularity: sing,
        mode: this.mode,
        elbowUp: this.elbowUp,
        showEnvelope: this.screen === "title" ? true : this.showEnvelope,
        waypoints: this.screen === "title" ? [] : activeLevel.waypoints,
        clearedIds: this.clearedIds,
        activeWaypointIndex: this.screen === "title" ? -1 : this.getActiveWaypointIndex(),
        lockProgress: this.lockProgress,
        obstacles: this.screen === "title" ? [] : activeLevel.obstacles,
        lasers: this.screen === "title" ? [] : activeLevel.lasers,
        ikTarget: this.ikTarget,
        ikReachable: this.ikReachable,
        trail: this.trail,
        particles: this.particles,
        hoveredJoint: this.hoveredJoint,
        draggingJoint: this.draggingJoint,
        collisionFlash: this.collisionFlash,
        collisionSourceId: this.collisionSourceId,
        timeSec: this.screen === "title" ? this.animTime : this.timeSec,
        isTitleDemo: this.screen === "title"
      });
    }
    loop = (nowMs) => {
      const dt = Math.min(0.05, Math.max(1e-3, (nowMs - this.lastFrameMs) / 1e3));
      this.lastFrameMs = nowMs;
      this.step(dt);
      this.draw();
      this.rafId = requestAnimationFrame(this.loop);
    };
    getSnapshot() {
      const pose = computeFK(this.level.arm, this.angles);
      const sing = computeSingularity(this.level.arm, this.angles, pose);
      return {
        screen: this.screen,
        levelId: this.level.id,
        levelTitle: this.level.title,
        mode: this.mode,
        elbowUp: this.elbowUp,
        score: this.score,
        lives: Math.max(0, Math.ceil(this.battery / 20)),
        battery: Math.round(this.battery * 10) / 10,
        timeSec: Math.round(this.timeSec * 100) / 100,
        waypointsCleared: this.clearedIds.size,
        waypointsTotal: this.level.waypoints.length,
        collisions: this.collisions,
        singularitySeverity: Math.round(sing.severity * 100) / 100,
        showEnvelope: this.showEnvelope,
        tutorialStep: this.tutorialStep,
        activeConceptId: this.activeConceptId,
        player: {
          x: Math.round(pose.endEffector.x * 100) / 100,
          y: Math.round(pose.endEffector.y * 100) / 100,
          t1Deg: Math.round(this.angles.t1 * RAD2DEG),
          t2Deg: Math.round(this.angles.t2 * RAD2DEG),
          t3Deg: Math.round(this.angles.t3 * RAD2DEG)
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
          self.draw();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startLevel(levelId) {
          self.startLevel(levelId);
          self.draw();
        },
        setAnglesDeg(t1, t2, t3) {
          self.targetAngles = {
            t1: t1 * DEG2RAD,
            t2: t2 * DEG2RAD,
            t3: t3 * DEG2RAD
          };
          self.syncSlidersFromTargets();
          self.onManualJointInput();
        },
        setMode(mode) {
          self.setMode(mode);
        },
        setIKTarget(x, y) {
          self.setIKTarget(x, y);
        },
        dismissConcept() {
          self.dismissConcept();
        }
      };
      window.game = handle;
    }
  };
  new ServoReachStudio();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY29uY2VwdHMudHMiLCAiLi4vc3JjL2tpbmVtYXRpY3MudHMiLCAiLi4vc3JjL2xldmVscy50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3N0b3JhZ2UudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vd29ya3Nob3BfYmdtLm1wMycsXG4gIHNlcnZvX3RpY2s6ICdhc3NldHMvYXVkaW8vc2Vydm9fdGljay53YXYnLFxuICB1aV9jbGljazogJ2Fzc2V0cy9hdWRpby91aV9jbGljay53YXYnLFxuICB0YXJnZXRfbG9jazogJ2Fzc2V0cy9hdWRpby90YXJnZXRfbG9jay53YXYnLFxuICB3YXlwb2ludF9jbGVhcjogJ2Fzc2V0cy9hdWRpby93YXlwb2ludF9jbGVhci53YXYnLFxuICB3YXJuaW5nX2J1eno6ICdhc3NldHMvYXVkaW8vd2FybmluZ19idXp6LndhdicsXG4gIGNvbGxpc2lvbl9oaXQ6ICdhc3NldHMvYXVkaW8vY29sbGlzaW9uX2hpdC53YXYnLFxuICBpa19zbmFwOiAnYXNzZXRzL2F1ZGlvL2lrX3NuYXAud2F2JyxcbiAgbWVkYWxfZmFuZmFyZTogJ2Fzc2V0cy9hdWRpby9tZWRhbF9mYW5mYXJlLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgU3R1ZGlvQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsb2FkaW5nUHJvbWlzZTogUHJvbWlzZTx2b2lkPiB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKGluaXRpYWxNdXRlZCA9IGZhbHNlKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlZDogaW5pdGlhbE11dGVkLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdzZXJ2b19yZWFjaF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDU1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHVubG9ja0FuZFN0YXJ0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkaW5nUHJvbWlzZSkge1xuICAgICAgdGhpcy5sb2FkaW5nUHJvbWlzZSA9IHRoaXMubWdyLmxvYWQoVFJBQ0tTKS50aGVuKCgpID0+IHtcbiAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgfSkuY2F0Y2goKCkgPT4ge1xuICAgICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICB9KTtcbiAgICB9XG4gICAgYXdhaXQgdGhpcy5sb2FkaW5nUHJvbWlzZTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheShcbiAgICBrZXk6XG4gICAgICB8ICdzZXJ2b190aWNrJ1xuICAgICAgfCAndWlfY2xpY2snXG4gICAgICB8ICd0YXJnZXRfbG9jaydcbiAgICAgIHwgJ3dheXBvaW50X2NsZWFyJ1xuICAgICAgfCAnd2FybmluZ19idXp6J1xuICAgICAgfCAnY29sbGlzaW9uX2hpdCdcbiAgICAgIHwgJ2lrX3NuYXAnXG4gICAgICB8ICdtZWRhbF9mYW5mYXJlJyxcbiAgICBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlcjsgbWluR2FwTXM/OiBudW1iZXIgfSxcbiAgKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm1nci5zZXRNdXRlZChtdXRlZCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBuZXh0ID0gIXRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgICB0aGlzLm1nci5zZXRNdXRlZChuZXh0KTtcbiAgICByZXR1cm4gbmV4dDtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ29uY2VwdENhcmQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8c3RyaW5nLCBDb25jZXB0Q2FyZD4gPSB7XG4gIGRvZjoge1xuICAgIGlkOiAnZG9mJyxcbiAgICB0aXRsZTogJ0RlZ3JlZXMgb2YgRnJlZWRvbSAoRE9GKSAmIENvb3JkaW5hdGVzJyxcbiAgICBiYWRnZTogJ0ZVTkRBTUVOVEFMUycsXG4gICAgc3VtbWFyeTogJ0VhY2ggc2Vydm8gbW90b3IgYWRkcyBvbmUgaW5kZXBlbmRlbnQgd2F5IHRoZSByb2JvdGljIGFybSBjYW4gYmVuZC4nLFxuICAgIHBsYWluTGFuZ3VhZ2U6XG4gICAgICAnVGhpbmsgb2YgeW91ciBvd24gYXJtOiB5b3VyIHNob3VsZGVyLCBlbGJvdywgYW5kIHdyaXN0IGVhY2ggYmVuZCBzZXBhcmF0ZWx5LiBUaGlzIHJvYm90IGhhcyAzIHJvdGFyeSBqb2ludHMgKFx1MDNCODEsIFx1MDNCODIsIFx1MDNCODMpLCBnaXZpbmcgaXQgMyBEZWdyZWVzIG9mIEZyZWVkb20gb24gdGhlIGZsYXQgKHgsIHkpIHdvcmtzaG9wIGdyaWQuJyxcbiAgICBmb3JtdWxhSGludDogJ0Jhc2UgYW5jaG9yZWQgYXQgKDAsIDApICBcdTIwMjIgIDMgU2Vydm9zID0gMyBET0YnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdGYWN0b3J5IHdlbGRpbmcgYXJtcyBhbmQgc3VyZ2ljYWwgcm9ib3RzIGNvdW50IHRoZWlyIERlZ3JlZXMgb2YgRnJlZWRvbSB0byBtYWtlIHN1cmUgdGhleSBjYW4gcmVhY2ggYXJvdW5kIHRvb2xzIHdpdGhvdXQgYnVtcGluZyBpbnRvIHBhdGllbnRzIG9yIHBhcnRzLicsXG4gICAgdHJ5VGlwOlxuICAgICAgJ0FkanVzdCBcdTAzQjgxLCBcdTAzQjgyLCBhbmQgXHUwM0I4MyBcdTIwMTQgb3IgZHJhZyBhbnkgZ2xvd2luZyBqb2ludCByaWdodCBvbiB0aGUgZ3JpZCBcdTIwMTQgdG8gd2F0Y2ggaG93IGVhY2ggbW90b3Igc3dpbmdzIHRoZSB0aXAuJyxcbiAgfSxcbiAgZms6IHtcbiAgICBpZDogJ2ZrJyxcbiAgICB0aXRsZTogJ0ZvcndhcmQgS2luZW1hdGljcyAoRkspJyxcbiAgICBiYWRnZTogJ0NPUkUgU0tJTEwnLFxuICAgIHN1bW1hcnk6ICdZb3UgcGljayB0aGUgam9pbnQgYW5nbGVzLCBhbmQgZ2VvbWV0cnkgdGVsbHMgeW91IHdoZXJlIHRoZSBncmlwcGVyIGxhbmRzLicsXG4gICAgcGxhaW5MYW5ndWFnZTpcbiAgICAgICdJbiBGb3J3YXJkIEtpbmVtYXRpY3MsIHlvdSBjb250cm9sIGVhY2ggc2Vydm8gYW5nbGUgZGlyZWN0bHkgKGxpa2Ugc3RlZXJpbmcgYSBjcmFuZSBvbmUgaGluZ2UgYXQgYSB0aW1lKS4gQWRkaW5nIHVwIHRoZSB4IGFuZCB5IHJlYWNoIG9mIExpbmtzIEwxLCBMMiwgYW5kIEwzIGdpdmVzIHRoZSBleGFjdCB0aXAgY29vcmRpbmF0ZXMuJyxcbiAgICBmb3JtdWxhSGludDogJ3ggPSBMMVx1MDBCN2NvcyhcdTAzQjgxKSArIEwyXHUwMEI3Y29zKFx1MDNCODErXHUwM0I4MikgKyBMM1x1MDBCN2NvcyhcdTAzQjgxK1x1MDNCODIrXHUwM0I4MyknLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdFbmdpbmVlcnMgdXNlIEZvcndhcmQgS2luZW1hdGljcyBldmVyeSBtaWxsaXNlY29uZCB0byB2ZXJpZnkgd2hlcmUgYSByb2JvdCBoYW5kIGFjdHVhbGx5IGlzIHVzaW5nIGFuZ2xlIHNlbnNvcnMgaW5zaWRlIGVhY2ggbW90b3IuJyxcbiAgICB0cnlUaXA6XG4gICAgICAnQWltIHRoZSBiYXNlIChcdTAzQjgxKSByb3VnaGx5IHRvd2FyZCB0aGUgdGFyZ2V0IGZpcnN0LCB0aGVuIGJlbmQgdGhlIGVsYm93IChcdTAzQjgyKSBhbmQgd3Jpc3QgKFx1MDNCODMpIHRvIGZpbmUtdHVuZSBvbnRvIHRoZSBnbG93aW5nIHJldGljbGUuJyxcbiAgfSxcbiAgd29ya3NwYWNlOiB7XG4gICAgaWQ6ICd3b3Jrc3BhY2UnLFxuICAgIHRpdGxlOiAnV29ya3NwYWNlIEVudmVsb3BlJyxcbiAgICBiYWRnZTogJ0dFT01FVFJZJyxcbiAgICBzdW1tYXJ5OiAnVGhlIGdsb3dpbmcgcmluZ3Mgc2hvdyBldmVyeSBwb2ludCB0aGUgcm9ib3QgYXJtIGNhbiBwaHlzaWNhbGx5IHJlYWNoLicsXG4gICAgcGxhaW5MYW5ndWFnZTpcbiAgICAgICdBIHJvYm90IGNhbm5vdCBzdHJldGNoIHBhc3QgdGhlIHN1bSBvZiBpdHMgbGluayBsZW5ndGhzIChPdXRlciBSaW5nLCBSX21heCkuIEFuZCBpZiB0aGUgZmlyc3QgbGluayBpcyBsb25nZXIgdGhhbiB0aGUgb3RoZXIgdHdvIGNvbWJpbmVkLCB0aGVyZSBpcyBhbHNvIGFuIElubmVyIERlYWQgWm9uZSAoUl9taW4pIHJpZ2h0IGFyb3VuZCB0aGUgYmFzZSB0aGF0IHRoZSB0aXAgY2Fubm90IHRvdWNoIScsXG4gICAgZm9ybXVsYUhpbnQ6ICdSX21heCA9IEwxICsgTDIgKyBMMyAgIHwgICBSX21pbiA9IG1heCgwLCBMMSBcdTIyMTIgTDIgXHUyMjEyIEwzKScsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ0JlZm9yZSBib2x0aW5nIGEgcm9ib3QgdG8gYSBmYWN0b3J5IGZsb29yLCBlbmdpbmVlcnMgcGxvdCBpdHMgV29ya3NwYWNlIEVudmVsb3BlIGluIENBRCBzbyBldmVyeSBhc3NlbWJseSBzdGF0aW9uIHNpdHMgc2FmZWx5IGluc2lkZSBpdHMgcmVhY2guJyxcbiAgICB0cnlUaXA6XG4gICAgICAnVG9nZ2xlIHRoZSBFbnZlbG9wZSBidXR0b24gYW55dGltZSB0byBjaGVjayB3aGV0aGVyIGEgd2F5cG9pbnQgaXMgY29tZm9ydGFibHkgaW5zaWRlIHRoZSBhcm1cdTIwMTlzIHJlYWNoLicsXG4gIH0sXG4gIHNpbmd1bGFyaXR5OiB7XG4gICAgaWQ6ICdzaW5ndWxhcml0eScsXG4gICAgdGl0bGU6ICdTaW5ndWxhcml0aWVzICYgRGVhZCBab25lcycsXG4gICAgYmFkZ2U6ICdTQUZFVFknLFxuICAgIHN1bW1hcnk6ICdXaGVuIGxpbmtzIGxpbmUgdXAgc3RyYWlnaHQsIHRoZSBhcm0gbG9zZXMgc21vb3RoIGNvbnRyb2wgaW4gb25lIGRpcmVjdGlvbi4nLFxuICAgIHBsYWluTGFuZ3VhZ2U6XG4gICAgICAnVHJ5IHB1c2hpbmcgc29tZXRoaW5nIHdpdGggeW91ciBhcm0gbG9ja2VkIGNvbXBsZXRlbHkgc3RyYWlnaHQgXHUyMDE0IGl0IGZlZWxzIHN0aWZmIGFuZCBhd2t3YXJkISBJbiByb2JvdGljcywgYSBTaW5ndWxhcml0eSBoYXBwZW5zIHdoZW4gam9pbnRzIGFsaWduIHN0cmFpZ2h0IG9yIHByZXNzIGFnYWluc3QgdGhlIHdvcmtzcGFjZSBlZGdlLiBNb3RvcnMgaGF2ZSB0byBzcGluIHdpbGRseSBqdXN0IHRvIG1vdmUgc2lkZXdheXMuJyxcbiAgICBmb3JtdWxhSGludDogJ1dhdGNoIGZvciBwdWxzaW5nIEFtYmVyL1JlZCByaW5ncyB3aGVuIFx1MDNCODIgXHUyMjQ4IDBcdTAwQjAgb3IgciBcdTIyNDggUl9tYXgnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdTcGFjZWNyYWZ0IHJvYm90IGFybXMgYW5kIHN1cmdpY2FsIHJvYm90cyBwcm9ncmFtIFwic2luZ3VsYXJpdHkgYXZvaWRhbmNlXCIgc28gbW90b3JzIG5ldmVyIG92ZXJoZWF0IG9yIGplcmsgdW5leHBlY3RlZGx5IG5lYXIgZnVsbCBzdHJldGNoLicsXG4gICAgdHJ5VGlwOlxuICAgICAgJ0tlZXAgYSBzbGlnaHQgYmVuZCBpbiB5b3VyIGVsYm93IGpvaW50IChcdTAzQjgyKSBhcyB5b3Ugc3dpbmcgcGFzdCBvYnN0YWNsZXMgdG8gc3RheSBzbW9vdGggYW5kIGNvbnNlcnZlIGJhdHRlcnkuJyxcbiAgfSxcbiAgaWs6IHtcbiAgICBpZDogJ2lrJyxcbiAgICB0aXRsZTogJ0ludmVyc2UgS2luZW1hdGljcyAoSUspICYgRWxib3cgUG9zdHVyZScsXG4gICAgYmFkZ2U6ICdBVVRPTUFUSU9OJyxcbiAgICBzdW1tYXJ5OiAnWW91IHBpY2sgdGhlIHRhcmdldCAoeCwgeSkgXHUyMDE0IGFuZCB0aGUgcm9ib3Qgc29sdmVzIGl0cyBvd24gam9pbnQgYW5nbGVzIScsXG4gICAgcGxhaW5MYW5ndWFnZTpcbiAgICAgICdJbnN0ZWFkIG9mIHR1bmluZyB0aHJlZSBzbGlkZXJzIGJ5IGhhbmQsIEludmVyc2UgS2luZW1hdGljcyB3b3JrcyBiYWNrd2FyZDogY2xpY2sgb3IgZHJhZyB3aGVyZSB5b3Ugd2FudCB0aGUgcHJvYmUgdG8gZ28sIGFuZCB0cmlnb25vbWV0cnkgY2FsY3VsYXRlcyBcdTAzQjgxLCBcdTAzQjgyLCBhbmQgXHUwM0I4MyBhdXRvbWF0aWNhbGx5LiBPZnRlbiB0d28gYmVuZHMgcmVhY2ggdGhlIHNhbWUgc3BvdDogRWxib3ctVXAgb3IgRWxib3ctRG93bi4nLFxuICAgIGZvcm11bGFIaW50OiAnVGFyZ2V0ICh4LCB5KSAgXHUyMTkyICBJSyBTb2x2ZXIgIFx1MjE5MiAgKFx1MDNCODEsIFx1MDNCODIsIFx1MDNCODMpJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnTW9kZXJuIHN1cmdpY2FsIGNvbnNvbGVzIGFuZCAzRC1wcmludGluZyBhcm1zIHJ1biBJbnZlcnNlIEtpbmVtYXRpY3MgaHVuZHJlZHMgb2YgdGltZXMgcGVyIHNlY29uZCBzbyBvcGVyYXRvcnMgb25seSBndWlkZSB0aGUgdG9vbCB0aXAuJyxcbiAgICB0cnlUaXA6XG4gICAgICAnQ2xpY2sgb3IgZHJhZyBhbnl3aGVyZSBvbiB0aGUgZ3JpZCBpbiBJSyBNb2RlLCBhbmQgdGFwIEVsYm93LVVwIC8gRWxib3ctRG93biB0byBmbGlwIHRoZSBhcm0gYXJvdW5kIGZpeHR1cmVzIScsXG4gIH0sXG4gIGVmZmljaWVuY3k6IHtcbiAgICBpZDogJ2VmZmljaWVuY3knLFxuICAgIHRpdGxlOiAnRW5lcmd5IEVmZmljaWVuY3kgJiBNb3Rpb24gUGxhbm5pbmcnLFxuICAgIGJhZGdlOiAnT1BUSU1JWkFUSU9OJyxcbiAgICBzdW1tYXJ5OiAnU21vb3RoLCBzaG9ydCBzZXJ2byBwYXRocyBzYXZlIGJhdHRlcnkgYW5kIGVhcm4gMy1TdGFyIFByZWNpc2lvbiBNZWRhbHMuJyxcbiAgICBwbGFpbkxhbmd1YWdlOlxuICAgICAgJ0V2ZXJ5IHRpbWUgYSBtb3RvciByZXZlcnNlcyBzdWRkZW5seSBvciB3aGlwcyBhY3Jvc3MgYSBiaWcgYW5nbGUsIGl0IGJ1cm5zIGV4dHJhIGVsZWN0cmljYWwgcG93ZXIuIFBsYW5uaW5nIGEgY2FsbSwgZGlyZWN0IHJvdXRlIFx1MjAxNCBhbmQgdGltaW5nIHN3ZWVwcyBwYXN0IG1vdmluZyBsYXNlcnMgXHUyMDE0IGtlZXBzIHlvdXIgYmF0dGVyeSBoaWdoLicsXG4gICAgZm9ybXVsYUhpbnQ6ICdCYXR0ZXJ5IERyYWluIFx1MjIxRCBTZXJ2byBUcmF2ZWwgKyBKZXJrICsgU2luZ3VsYXJpdHkgUGVuYWx0eScsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1dhcmVob3VzZSByb2JvdHMgYW5kIE1hcnMgcm92ZXIgYXJtcyBvcHRpbWl6ZSBtaW5pbXVtLWVuZXJneSB0cmFqZWN0b3JpZXMgdG8gZXh0ZW5kIGJhdHRlcnkgbGlmZSBhbmQgcmVkdWNlIG1lY2hhbmljYWwgd2Vhci4nLFxuICAgIHRyeVRpcDpcbiAgICAgICdQYXVzZSBicmllZmx5IHRvIHJlYWQgZWFjaCBzd2VlcGluZyBsYXNlclx1MjAxOXMgcmh5dGhtLCB0aGVuIGdsaWRlIHNtb290aGx5IHRocm91Z2ggdGhlIHNhZmUgd2luZG93IGluIG9uZSBjbGVhbiBtb3Rpb24uJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX09SREVSOiBzdHJpbmdbXSA9IFtcbiAgJ2RvZicsXG4gICdmaycsXG4gICd3b3Jrc3BhY2UnLFxuICAnc2luZ3VsYXJpdHknLFxuICAnaWsnLFxuICAnZWZmaWNpZW5jeScsXG5dO1xuIiwgImltcG9ydCB0eXBlIHtcbiAgQXJtQ29uZmlnLFxuICBBcm1Qb3NlLFxuICBKb2ludEFuZ2xlcyxcbiAgTGFzZXJCYXJyaWVyLFxuICBPYnN0YWNsZSxcbiAgU2luZ3VsYXJpdHlJbmZvLFxuICBWZWMyLFxuICBXb3Jrc3BhY2VFbnZlbG9wZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBERUcyUkFEID0gTWF0aC5QSSAvIDE4MDtcbmV4cG9ydCBjb25zdCBSQUQyREVHID0gMTgwIC8gTWF0aC5QSTtcblxuZXhwb3J0IGZ1bmN0aW9uIHdyYXBBbmdsZShyYWQ6IG51bWJlcik6IG51bWJlciB7XG4gIGxldCBhID0gKHJhZCArIE1hdGguUEkpICUgKDIgKiBNYXRoLlBJKTtcbiAgaWYgKGEgPCAwKSBhICs9IDIgKiBNYXRoLlBJO1xuICByZXR1cm4gYSAtIE1hdGguUEk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhbmdsZURpZmYodGFyZ2V0OiBudW1iZXIsIGN1cnJlbnQ6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiB3cmFwQW5nbGUodGFyZ2V0IC0gY3VycmVudCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjbGFtcCh2OiBudW1iZXIsIGxvOiBudW1iZXIsIGhpOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5tYXgobG8sIE1hdGgubWluKGhpLCB2KSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBkaXN0KGE6IFZlYzIsIGI6IFZlYzIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5oeXBvdChhLnggLSBiLngsIGEueSAtIGIueSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlRksoYXJtOiBBcm1Db25maWcsIGFuZ2xlczogSm9pbnRBbmdsZXMpOiBBcm1Qb3NlIHtcbiAgY29uc3QgYTEgPSBhbmdsZXMudDE7XG4gIGNvbnN0IGEyID0gYTEgKyBhbmdsZXMudDI7XG4gIGNvbnN0IGEzID0gYTIgKyBhbmdsZXMudDM7XG5cbiAgY29uc3QgcDA6IFZlYzIgPSB7IHg6IDAsIHk6IDAgfTtcbiAgY29uc3QgcDE6IFZlYzIgPSB7XG4gICAgeDogYXJtLmwxICogTWF0aC5jb3MoYTEpLFxuICAgIHk6IGFybS5sMSAqIE1hdGguc2luKGExKSxcbiAgfTtcbiAgY29uc3QgcDI6IFZlYzIgPSB7XG4gICAgeDogcDEueCArIGFybS5sMiAqIE1hdGguY29zKGEyKSxcbiAgICB5OiBwMS55ICsgYXJtLmwyICogTWF0aC5zaW4oYTIpLFxuICB9O1xuICBjb25zdCBwMzogVmVjMiA9IHtcbiAgICB4OiBwMi54ICsgYXJtLmwzICogTWF0aC5jb3MoYTMpLFxuICAgIHk6IHAyLnkgKyBhcm0ubDMgKiBNYXRoLnNpbihhMyksXG4gIH07XG5cbiAgcmV0dXJuIHtcbiAgICBqb2ludHM6IFtwMCwgcDEsIHAyLCBwM10sXG4gICAgd29ybGRBbmdsZXM6IFthMSwgYTIsIGEzXSxcbiAgICBlbmRFZmZlY3RvcjogcDMsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlV29ya3NwYWNlKGFybTogQXJtQ29uZmlnKTogV29ya3NwYWNlRW52ZWxvcGUge1xuICBjb25zdCByTWF4ID0gYXJtLmwxICsgYXJtLmwyICsgYXJtLmwzO1xuICBjb25zdCByTWluID0gTWF0aC5tYXgoXG4gICAgMCxcbiAgICBhcm0ubDEgLSBhcm0ubDIgLSBhcm0ubDMsXG4gICAgYXJtLmwyIC0gYXJtLmwxIC0gYXJtLmwzLFxuICAgIGFybS5sMyAtIGFybS5sMSAtIGFybS5sMixcbiAgKTtcbiAgcmV0dXJuIHsgck1heCwgck1pbiB9O1xufVxuXG4vKipcbiAqIEV2YWx1YXRlcyBraW5lbWF0aWMgc2luZ3VsYXJpdHkgcHJveGltaXR5IGZvciBhIDMtbGluayBwbGFuYXIgYXJtLlxuICogQSBwbGFuYXIgMy1saW5rIGFybSBoaXRzIGEga2luZW1hdGljIHNpbmd1bGFyaXR5IHdoZW4gYWxsIHRocmVlIGxpbmtzIGFsaWduXG4gKiAoc2luKHQyKSB+IDAgYW5kIHNpbih0MykgfiAwKSBvciB3aGVuIHRoZSBlbmQtZWZmZWN0b3IgcHJlc3NlcyBhZ2FpbnN0IHRoZVxuICogb3V0ZXIvaW5uZXIgd29ya3NwYWNlIGVudmVsb3BlIGJvdW5kYXJ5LlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZVNpbmd1bGFyaXR5KFxuICBhcm06IEFybUNvbmZpZyxcbiAgYW5nbGVzOiBKb2ludEFuZ2xlcyxcbiAgcG9zZT86IEFybVBvc2UsXG4pOiBTaW5ndWxhcml0eUluZm8ge1xuICBjb25zdCBwID0gcG9zZSA/PyBjb21wdXRlRksoYXJtLCBhbmdsZXMpO1xuICBjb25zdCBlbnYgPSBjb21wdXRlV29ya3NwYWNlKGFybSk7XG4gIGNvbnN0IHIgPSBNYXRoLmh5cG90KHAuZW5kRWZmZWN0b3IueCwgcC5lbmRFZmZlY3Rvci55KTtcblxuICBjb25zdCBzaW4yID0gTWF0aC5hYnMoTWF0aC5zaW4oYW5nbGVzLnQyKSk7XG4gIGNvbnN0IHNpbjMgPSBNYXRoLmFicyhNYXRoLnNpbihhbmdsZXMudDMpKTtcblxuICAvLyBBbGlnbm1lbnQgc2V2ZXJpdHk6IGhpZ2ggd2hlbiBlbGJvdyAmIHdyaXN0IGFyZSBib3RoIG5lYXJseSBzdHJhaWdodC9mb2xkZWRcbiAgY29uc3QgZWxib3dTdHJhaWdodCA9IGNsYW1wKDEgLSBzaW4yIC8gMC4yNCwgMCwgMSk7XG4gIGNvbnN0IHdyaXN0U3RyYWlnaHQgPSBjbGFtcCgxIC0gc2luMyAvIDAuMjQsIDAsIDEpO1xuICBjb25zdCBmdWxsQWxpZ24gPSBlbGJvd1N0cmFpZ2h0ICogKDAuNTUgKyAwLjQ1ICogd3Jpc3RTdHJhaWdodCk7XG5cbiAgLy8gT3V0ZXIgd29ya3NwYWNlIGJvdW5kYXJ5IHByb3hpbWl0eVxuICBjb25zdCBvdXRlck1hcmdpbiA9IGVudi5yTWF4IC0gcjtcbiAgY29uc3Qgb3V0ZXJTZXYgPSBjbGFtcCgxIC0gb3V0ZXJNYXJnaW4gLyAwLjU1LCAwLCAxKTtcblxuICAvLyBJbm5lciB3b3Jrc3BhY2UgYm91bmRhcnkgcHJveGltaXR5ICh3aGVuIHJNaW4gPiAwKVxuICBsZXQgaW5uZXJTZXYgPSAwO1xuICBpZiAoZW52LnJNaW4gPiAwLjIpIHtcbiAgICBjb25zdCBpbm5lck1hcmdpbiA9IHIgLSBlbnYuck1pbjtcbiAgICBpbm5lclNldiA9IGNsYW1wKDEgLSBpbm5lck1hcmdpbiAvIDAuNTUsIDAsIDEpO1xuICB9XG5cbiAgY29uc3Qgc2V2ZXJpdHkgPSBjbGFtcChNYXRoLm1heChmdWxsQWxpZ24sIG91dGVyU2V2LCBpbm5lclNldiksIDAsIDEpO1xuICBjb25zdCBob3RKb2ludHM6IG51bWJlcltdID0gW107XG4gIGxldCByZWFzb246IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIGlmIChvdXRlclNldiA+PSAwLjQ1KSB7XG4gICAgcmVhc29uID0gJ091dGVyIFdvcmtzcGFjZSBMaW1pdCBcdTIwMTQgQXJtIE5lYXJseSBGdWxseSBFeHRlbmRlZCc7XG4gICAgaG90Sm9pbnRzLnB1c2goMSwgMiwgMyk7XG4gIH0gZWxzZSBpZiAoaW5uZXJTZXYgPj0gMC40NSkge1xuICAgIHJlYXNvbiA9ICdJbm5lciBEZWFkLVpvbmUgTGltaXQgXHUyMDE0IEFybSBGb2xkZWQgQWdhaW5zdCBDb3JlJztcbiAgICBob3RKb2ludHMucHVzaCgxLCAyLCAzKTtcbiAgfSBlbHNlIGlmIChmdWxsQWxpZ24gPj0gMC40NSkge1xuICAgIHJlYXNvbiA9ICdKb2ludCBBbGlnbm1lbnQgU2luZ3VsYXJpdHkgXHUyMDE0IEVsYm93ICYgV3Jpc3QgQ29sbGluZWFyJztcbiAgICBpZiAoZWxib3dTdHJhaWdodCA+PSAwLjQ1KSBob3RKb2ludHMucHVzaCgxKTtcbiAgICBpZiAod3Jpc3RTdHJhaWdodCA+PSAwLjQ1KSBob3RKb2ludHMucHVzaCgyKTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgc2V2ZXJpdHksXG4gICAgaXNXYXJuaW5nOiBzZXZlcml0eSA+PSAwLjQ4LFxuICAgIGlzQ3JpdGljYWw6IHNldmVyaXR5ID49IDAuNzgsXG4gICAgcmVhc29uLFxuICAgIGhvdEpvaW50cyxcbiAgfTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBJS1NvbHV0aW9uIHtcbiAgYW5nbGVzOiBKb2ludEFuZ2xlcztcbiAgcmVhY2hhYmxlOiBib29sZWFuO1xuICBjbGFtcGVkVGFyZ2V0OiBWZWMyO1xufVxuXG4vKipcbiAqIEFuYWx5dGljYWwgMy1saW5rIHBsYW5hciBJSyBzb2x2ZXIuXG4gKiBQbGFjZXMgdGhlIHdyaXN0IGNlbnRlciB1c2luZyBhbiBhcHByb2FjaCBhbmdsZSBgcGhpYCAoZGVmYXVsdHMgdG8gcmFkaWFsIGFuZ2xlXG4gKiBzbGlnaHRseSBiaWFzZWQgdG8gYXZvaWQgZWxib3cgbG9jayksIHRoZW4gc29sdmVzIHRoZSAyLWxpbmsgc2hvdWxkZXItZWxib3cgdHJpYW5nbGVcbiAqIGZvciBlaXRoZXIgZWxib3dVcCAoKzEpIG9yIGVsYm93RG93biAoLTEpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc29sdmVJSzNMaW5rKFxuICBhcm06IEFybUNvbmZpZyxcbiAgdGFyZ2V0OiBWZWMyLFxuICBlbGJvd1VwOiBib29sZWFuLFxuICB3cmlzdEFuZ2xlT3ZlcnJpZGU/OiBudW1iZXIgfCBudWxsLFxuKTogSUtTb2x1dGlvbiB7XG4gIGNvbnN0IGVudiA9IGNvbXB1dGVXb3Jrc3BhY2UoYXJtKTtcbiAgY29uc3QgdGFyZ2V0UiA9IE1hdGguaHlwb3QodGFyZ2V0LngsIHRhcmdldC55KTtcbiAgY29uc3QgdGFyZ2V0RGlyID0gdGFyZ2V0UiA+IDFlLTUgPyBNYXRoLmF0YW4yKHRhcmdldC55LCB0YXJnZXQueCkgOiAwO1xuXG4gIC8vIENsYW1wIHRhcmdldCB3aXRoaW4gc2FmZSByZWFjaGFibGUgd29ya3NwYWNlXG4gIGNvbnN0IHNhZmVNYXggPSBlbnYuck1heCAtIDAuMDQ7XG4gIGNvbnN0IHNhZmVNaW4gPSBlbnYuck1pbiA+IDAgPyBlbnYuck1pbiArIDAuMDQgOiAwLjA1O1xuICBsZXQgcmVhY2hhYmxlID0gdHJ1ZTtcbiAgbGV0IHR4ID0gdGFyZ2V0Lng7XG4gIGxldCB0eSA9IHRhcmdldC55O1xuXG4gIGlmICh0YXJnZXRSID4gc2FmZU1heCkge1xuICAgIHJlYWNoYWJsZSA9IGZhbHNlO1xuICAgIHR4ID0gTWF0aC5jb3ModGFyZ2V0RGlyKSAqIHNhZmVNYXg7XG4gICAgdHkgPSBNYXRoLnNpbih0YXJnZXREaXIpICogc2FmZU1heDtcbiAgfSBlbHNlIGlmICh0YXJnZXRSIDwgc2FmZU1pbikge1xuICAgIHJlYWNoYWJsZSA9IGZhbHNlO1xuICAgIHR4ID0gTWF0aC5jb3ModGFyZ2V0RGlyKSAqIHNhZmVNaW47XG4gICAgdHkgPSBNYXRoLnNpbih0YXJnZXREaXIpICogc2FmZU1pbjtcbiAgfVxuXG4gIC8vIENob29zZSB3cmlzdCBvcmllbnRhdGlvbiBwaGk6IGVpdGhlciB1c2VyLXByb3ZpZGVkIG9yIHJhZGlhbCB3aXRoIGdlbnRsZSBjb21mb3J0IG9mZnNldFxuICBjb25zdCBiYXNlUGhpID1cbiAgICB3cmlzdEFuZ2xlT3ZlcnJpZGUgIT09IHVuZGVmaW5lZCAmJiB3cmlzdEFuZ2xlT3ZlcnJpZGUgIT09IG51bGxcbiAgICAgID8gd3Jpc3RBbmdsZU92ZXJyaWRlXG4gICAgICA6IHRhcmdldERpcjtcblxuICAvLyBUcnkgcHJlZmVycmVkIHBoaSwgYW5kIGlmIHdyaXN0IGNlbnRlciBmYWxscyBvdXRzaWRlIDItbGluayByZWFjaCwgYmxlbmQgdG93YXJkIHJhZGlhbFxuICBjb25zdCByMk1heCA9IGFybS5sMSArIGFybS5sMiAtIDAuMDI7XG4gIGNvbnN0IHIyTWluID0gTWF0aC5hYnMoYXJtLmwxIC0gYXJtLmwyKSArIDAuMDI7XG5cbiAgbGV0IHBoaSA9IGJhc2VQaGk7XG4gIGxldCB3eCA9IHR4IC0gYXJtLmwzICogTWF0aC5jb3MocGhpKTtcbiAgbGV0IHd5ID0gdHkgLSBhcm0ubDMgKiBNYXRoLnNpbihwaGkpO1xuICBsZXQgd3IgPSBNYXRoLmh5cG90KHd4LCB3eSk7XG5cbiAgaWYgKHdyID4gcjJNYXggfHwgd3IgPCByMk1pbikge1xuICAgIC8vIEZhbGxiYWNrIHRvIHJhZGlhbCBhbGlnbm1lbnQgdG93YXJkIHRhcmdldFxuICAgIHBoaSA9IHRhcmdldERpcjtcbiAgICB3eCA9IHR4IC0gYXJtLmwzICogTWF0aC5jb3MocGhpKTtcbiAgICB3eSA9IHR5IC0gYXJtLmwzICogTWF0aC5zaW4ocGhpKTtcbiAgICB3ciA9IE1hdGguaHlwb3Qod3gsIHd5KTtcblxuICAgIC8vIElmIHN0aWxsIHRvbyBjbG9zZSAoZS5nLiB0YXJnZXQgdmVyeSBuZWFyIG9yaWdpbiksIGZsaXAgd3Jpc3Qgb3JpZW50YXRpb25cbiAgICBpZiAod3IgPCByMk1pbikge1xuICAgICAgcGhpID0gd3JhcEFuZ2xlKHRhcmdldERpciArIE1hdGguUEkpO1xuICAgICAgd3ggPSB0eCAtIGFybS5sMyAqIE1hdGguY29zKHBoaSk7XG4gICAgICB3eSA9IHR5IC0gYXJtLmwzICogTWF0aC5zaW4ocGhpKTtcbiAgICAgIHdyID0gTWF0aC5oeXBvdCh3eCwgd3kpO1xuICAgIH1cbiAgfVxuXG4gIC8vIENsYW1wIHdyaXN0IGNlbnRlciBkaXN0YW5jZSB0byAyLWxpbmsgdHJpYW5nbGUgYm91bmRzXG4gIGNvbnN0IGNsYW1wZWRXciA9IGNsYW1wKHdyLCByMk1pbiwgcjJNYXgpO1xuICBjb25zdCBjb3NUMiA9IGNsYW1wKFxuICAgIChjbGFtcGVkV3IgKiBjbGFtcGVkV3IgLSBhcm0ubDEgKiBhcm0ubDEgLSBhcm0ubDIgKiBhcm0ubDIpIC9cbiAgICAgICgyICogYXJtLmwxICogYXJtLmwyKSxcbiAgICAtMSxcbiAgICAxLFxuICApO1xuXG4gIC8vIEluIHN0YW5kYXJkICtZLXVwIENBRCBjb29yZGluYXRlcywgZWxib3dVcCB1c2VzIG5lZ2F0aXZlIHQyIChlbGJvdyBhcmNoZXMgdXB3YXJkL0NDVylcbiAgLy8gYW5kIGVsYm93RG93biB1c2VzIHBvc2l0aXZlIHQyIChlbGJvdyBiZW5kcyB0aGUgb3Bwb3NpdGUgd2F5KVxuICBjb25zdCBiZW5kU2lnbiA9IGVsYm93VXAgPyAtMSA6IDE7XG4gIGNvbnN0IHQyID0gYmVuZFNpZ24gKiBNYXRoLmFjb3MoY29zVDIpO1xuXG4gIGNvbnN0IHdyaXN0QW5nbGUgPSBNYXRoLmF0YW4yKHd5LCB3eCk7XG4gIGNvbnN0IGsxID0gYXJtLmwxICsgYXJtLmwyICogTWF0aC5jb3ModDIpO1xuICBjb25zdCBrMiA9IGFybS5sMiAqIE1hdGguc2luKHQyKTtcbiAgY29uc3QgdDEgPSB3cmFwQW5nbGUod3Jpc3RBbmdsZSAtIE1hdGguYXRhbjIoazIsIGsxKSk7XG4gIGNvbnN0IHQzID0gd3JhcEFuZ2xlKHBoaSAtICh0MSArIHQyKSk7XG5cbiAgcmV0dXJuIHtcbiAgICBhbmdsZXM6IHsgdDEsIHQyLCB0MyB9LFxuICAgIHJlYWNoYWJsZSxcbiAgICBjbGFtcGVkVGFyZ2V0OiB7IHg6IHR4LCB5OiB0eSB9LFxuICB9O1xufVxuXG4vKiogRGlzdGFuY2UgZnJvbSBwb2ludCBQIHRvIGxpbmUgc2VnbWVudCBBQiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBvaW50VG9TZWdtZW50RGlzdChwOiBWZWMyLCBhOiBWZWMyLCBiOiBWZWMyKTogbnVtYmVyIHtcbiAgY29uc3QgdnggPSBiLnggLSBhLng7XG4gIGNvbnN0IHZ5ID0gYi55IC0gYS55O1xuICBjb25zdCBsZW5TcSA9IHZ4ICogdnggKyB2eSAqIHZ5O1xuICBpZiAobGVuU3EgPCAxZS04KSByZXR1cm4gTWF0aC5oeXBvdChwLnggLSBhLngsIHAueSAtIGEueSk7XG4gIGNvbnN0IHQgPSBjbGFtcCgoKHAueCAtIGEueCkgKiB2eCArIChwLnkgLSBhLnkpICogdnkpIC8gbGVuU3EsIDAsIDEpO1xuICBjb25zdCBjeCA9IGEueCArIHQgKiB2eDtcbiAgY29uc3QgY3kgPSBhLnkgKyB0ICogdnk7XG4gIHJldHVybiBNYXRoLmh5cG90KHAueCAtIGN4LCBwLnkgLSBjeSk7XG59XG5cbi8qKiBTZWdtZW50LXNlZ21lbnQgaW50ZXJzZWN0aW9uIHRlc3QgKi9cbmV4cG9ydCBmdW5jdGlvbiBzZWdtZW50c0ludGVyc2VjdChhOiBWZWMyLCBiOiBWZWMyLCBjOiBWZWMyLCBkOiBWZWMyKTogYm9vbGVhbiB7XG4gIGNvbnN0IGNjdyA9IChwMTogVmVjMiwgcDI6IFZlYzIsIHAzOiBWZWMyKSA9PlxuICAgIChwMy55IC0gcDEueSkgKiAocDIueCAtIHAxLngpIC0gKHAyLnkgLSBwMS55KSAqIChwMy54IC0gcDEueCk7XG4gIGNvbnN0IGQxID0gY2N3KGEsIGIsIGMpO1xuICBjb25zdCBkMiA9IGNjdyhhLCBiLCBkKTtcbiAgY29uc3QgZDMgPSBjY3coYywgZCwgYSk7XG4gIGNvbnN0IGQ0ID0gY2N3KGMsIGQsIGIpO1xuICBpZiAoKChkMSA+IDAgJiYgZDIgPCAwKSB8fCAoZDEgPCAwICYmIGQyID4gMCkpICYmICgoZDMgPiAwICYmIGQ0IDwgMCkgfHwgKGQzIDwgMCAmJiBkNCA+IDApKSkge1xuICAgIHJldHVybiB0cnVlO1xuICB9XG4gIGNvbnN0IGVwcyA9IDFlLTQ7XG4gIHJldHVybiAoXG4gICAgcG9pbnRUb1NlZ21lbnREaXN0KGMsIGEsIGIpIDwgZXBzIHx8XG4gICAgcG9pbnRUb1NlZ21lbnREaXN0KGQsIGEsIGIpIDwgZXBzIHx8XG4gICAgcG9pbnRUb1NlZ21lbnREaXN0KGEsIGMsIGQpIDwgZXBzIHx8XG4gICAgcG9pbnRUb1NlZ21lbnREaXN0KGIsIGMsIGQpIDwgZXBzXG4gICk7XG59XG5cbi8qKiBTZWdtZW50IHZzIGF4aXMtYWxpZ25lZCByZWN0YW5nbGUgKGV4cGFuZGVkIGJ5IG1hcmdpbikgKi9cbmZ1bmN0aW9uIHNlZ21lbnRJbnRlcnNlY3RzUmVjdChcbiAgYTogVmVjMixcbiAgYjogVmVjMixcbiAgcng6IG51bWJlcixcbiAgcnk6IG51bWJlcixcbiAgcnc6IG51bWJlcixcbiAgcmg6IG51bWJlcixcbiAgbWFyZ2luOiBudW1iZXIsXG4pOiBib29sZWFuIHtcbiAgY29uc3QgbWluWCA9IHJ4IC0gcncgLyAyIC0gbWFyZ2luO1xuICBjb25zdCBtYXhYID0gcnggKyBydyAvIDIgKyBtYXJnaW47XG4gIGNvbnN0IG1pblkgPSByeSAtIHJoIC8gMiAtIG1hcmdpbjtcbiAgY29uc3QgbWF4WSA9IHJ5ICsgcmggLyAyICsgbWFyZ2luO1xuXG4gIC8vIFF1aWNrIGVuZHBvaW50IGluc2lkZSBjaGVja1xuICBpZiAoXG4gICAgKGEueCA+PSBtaW5YICYmIGEueCA8PSBtYXhYICYmIGEueSA+PSBtaW5ZICYmIGEueSA8PSBtYXhZKSB8fFxuICAgIChiLnggPj0gbWluWCAmJiBiLnggPD0gbWF4WCAmJiBiLnkgPj0gbWluWSAmJiBiLnkgPD0gbWF4WSlcbiAgKSB7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICAvLyBMaWFuZy1CYXJza3kgc2xhYiBpbnRlcnNlY3Rpb25cbiAgY29uc3QgZHggPSBiLnggLSBhLng7XG4gIGNvbnN0IGR5ID0gYi55IC0gYS55O1xuICBsZXQgdDAgPSAwO1xuICBsZXQgdDEgPSAxO1xuICBjb25zdCBjaGVja3M6IFtudW1iZXIsIG51bWJlcl1bXSA9IFtcbiAgICBbLWR4LCBhLnggLSBtaW5YXSxcbiAgICBbZHgsIG1heFggLSBhLnhdLFxuICAgIFstZHksIGEueSAtIG1pblldLFxuICAgIFtkeSwgbWF4WSAtIGEueV0sXG4gIF07XG4gIGZvciAoY29uc3QgW3AsIHFdIG9mIGNoZWNrcykge1xuICAgIGlmIChNYXRoLmFicyhwKSA8IDFlLTgpIHtcbiAgICAgIGlmIChxIDwgMCkgcmV0dXJuIGZhbHNlO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCByID0gcSAvIHA7XG4gICAgICBpZiAocCA8IDApIHtcbiAgICAgICAgaWYgKHIgPiB0MSkgcmV0dXJuIGZhbHNlO1xuICAgICAgICBpZiAociA+IHQwKSB0MCA9IHI7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBpZiAociA8IHQwKSByZXR1cm4gZmFsc2U7XG4gICAgICAgIGlmIChyIDwgdDEpIHQxID0gcjtcbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHQwIDw9IHQxO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIExhc2VyU3RhdGUge1xuICBvcmlnaW46IFZlYzI7XG4gIGVuZDogVmVjMjtcbiAgYW5nbGU6IG51bWJlcjtcbiAgYWN0aXZlOiBib29sZWFuO1xuICAvKiogMC4uMSB3YXJuaW5nIGNoYXJnZSByaWdodCBiZWZvcmUgdHVybmluZyBvbiAqL1xuICBjaGFyZ2luZzogbnVtYmVyO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVMYXNlcihsYXNlcjogTGFzZXJCYXJyaWVyLCB0aW1lU2VjOiBudW1iZXIpOiBMYXNlclN0YXRlIHtcbiAgY29uc3QgYW5nbGUgPSBsYXNlci5iYXNlQW5nbGUgKyBNYXRoLnNpbih0aW1lU2VjICogbGFzZXIuc3BlZWQgKyBsYXNlci5waGFzZSkgKiBsYXNlci5zd2VlcEFtcDtcbiAgY29uc3QgZW5kOiBWZWMyID0ge1xuICAgIHg6IGxhc2VyLm9yaWdpbi54ICsgTWF0aC5jb3MoYW5nbGUpICogbGFzZXIubGVuZ3RoLFxuICAgIHk6IGxhc2VyLm9yaWdpbi55ICsgTWF0aC5zaW4oYW5nbGUpICogbGFzZXIubGVuZ3RoLFxuICB9O1xuXG4gIGxldCBhY3RpdmUgPSB0cnVlO1xuICBsZXQgY2hhcmdpbmcgPSAwO1xuICBpZiAobGFzZXIuZHV0eVBlcmlvZCAmJiBsYXNlci5kdXR5UGVyaW9kID4gMCkge1xuICAgIGNvbnN0IG9uUmF0aW8gPSBsYXNlci5kdXR5T25SYXRpbyA/PyAwLjY7XG4gICAgY29uc3QgY3ljbGUgPSAoKHRpbWVTZWMgKyBsYXNlci5waGFzZSkgJSBsYXNlci5kdXR5UGVyaW9kICsgbGFzZXIuZHV0eVBlcmlvZCkgJSBsYXNlci5kdXR5UGVyaW9kO1xuICAgIGNvbnN0IGZyYWMgPSBjeWNsZSAvIGxhc2VyLmR1dHlQZXJpb2Q7XG4gICAgYWN0aXZlID0gZnJhYyA8IG9uUmF0aW87XG4gICAgaWYgKCFhY3RpdmUgJiYgZnJhYyA+IDAuODUpIHtcbiAgICAgIGNoYXJnaW5nID0gKGZyYWMgLSAwLjg1KSAvIDAuMTU7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHsgb3JpZ2luOiBsYXNlci5vcmlnaW4sIGVuZCwgYW5nbGUsIGFjdGl2ZSwgY2hhcmdpbmcgfTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBDb2xsaXNpb25IaXQge1xuICBoaXQ6IGJvb2xlYW47XG4gIHNvdXJjZUlkOiBzdHJpbmcgfCBudWxsO1xuICBzb3VyY2VLaW5kOiAnb2JzdGFjbGUnIHwgJ2xhc2VyJyB8IG51bGw7XG4gIGxpbmtJbmRleDogbnVtYmVyO1xuICBwb2ludDogVmVjMiB8IG51bGw7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjaGVja0FybUNvbGxpc2lvbnMoXG4gIHBvc2U6IEFybVBvc2UsXG4gIG9ic3RhY2xlczogT2JzdGFjbGVbXSxcbiAgbGFzZXJzOiBMYXNlckJhcnJpZXJbXSxcbiAgdGltZVNlYzogbnVtYmVyLFxuICBsaW5rUmFkaXVzID0gMC4xOCxcbik6IENvbGxpc2lvbkhpdCB7XG4gIGNvbnN0IHNlZ3M6IFtWZWMyLCBWZWMyXVtdID0gW1xuICAgIFtwb3NlLmpvaW50c1swXSwgcG9zZS5qb2ludHNbMV1dLFxuICAgIFtwb3NlLmpvaW50c1sxXSwgcG9zZS5qb2ludHNbMl1dLFxuICAgIFtwb3NlLmpvaW50c1syXSwgcG9zZS5qb2ludHNbM11dLFxuICBdO1xuXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgc2Vncy5sZW5ndGg7IGkrKykge1xuICAgIGNvbnN0IFthLCBiXSA9IHNlZ3NbaV07XG5cbiAgICBmb3IgKGNvbnN0IG9icyBvZiBvYnN0YWNsZXMpIHtcbiAgICAgIGlmIChvYnMua2luZCA9PT0gJ2NpcmNsZScpIHtcbiAgICAgICAgaWYgKHBvaW50VG9TZWdtZW50RGlzdCh7IHg6IG9icy54LCB5OiBvYnMueSB9LCBhLCBiKSA8IG9icy5yICsgbGlua1JhZGl1cykge1xuICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBoaXQ6IHRydWUsXG4gICAgICAgICAgICBzb3VyY2VJZDogb2JzLmlkLFxuICAgICAgICAgICAgc291cmNlS2luZDogJ29ic3RhY2xlJyxcbiAgICAgICAgICAgIGxpbmtJbmRleDogaSxcbiAgICAgICAgICAgIHBvaW50OiB7IHg6IChhLnggKyBiLngpIC8gMiwgeTogKGEueSArIGIueSkgLyAyIH0sXG4gICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaWYgKHNlZ21lbnRJbnRlcnNlY3RzUmVjdChhLCBiLCBvYnMueCwgb2JzLnksIG9icy53LCBvYnMuaCwgbGlua1JhZGl1cykpIHtcbiAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgaGl0OiB0cnVlLFxuICAgICAgICAgICAgc291cmNlSWQ6IG9icy5pZCxcbiAgICAgICAgICAgIHNvdXJjZUtpbmQ6ICdvYnN0YWNsZScsXG4gICAgICAgICAgICBsaW5rSW5kZXg6IGksXG4gICAgICAgICAgICBwb2ludDogeyB4OiAoYS54ICsgYi54KSAvIDIsIHk6IChhLnkgKyBiLnkpIC8gMiB9LFxuICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGxhc2VyIG9mIGxhc2Vycykge1xuICAgICAgY29uc3QgbHMgPSBldmFsdWF0ZUxhc2VyKGxhc2VyLCB0aW1lU2VjKTtcbiAgICAgIGlmICghbHMuYWN0aXZlKSBjb250aW51ZTtcbiAgICAgIGlmIChcbiAgICAgICAgc2VnbWVudHNJbnRlcnNlY3QoYSwgYiwgbHMub3JpZ2luLCBscy5lbmQpIHx8XG4gICAgICAgIHBvaW50VG9TZWdtZW50RGlzdChiLCBscy5vcmlnaW4sIGxzLmVuZCkgPCBsaW5rUmFkaXVzICsgMC4wOFxuICAgICAgKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgaGl0OiB0cnVlLFxuICAgICAgICAgIHNvdXJjZUlkOiBsYXNlci5pZCxcbiAgICAgICAgICBzb3VyY2VLaW5kOiAnbGFzZXInLFxuICAgICAgICAgIGxpbmtJbmRleDogaSxcbiAgICAgICAgICBwb2ludDogeyB4OiAoYS54ICsgYi54KSAvIDIsIHk6IChhLnkgKyBiLnkpIC8gMiB9LFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB7IGhpdDogZmFsc2UsIHNvdXJjZUlkOiBudWxsLCBzb3VyY2VLaW5kOiBudWxsLCBsaW5rSW5kZXg6IC0xLCBwb2ludDogbnVsbCB9O1xufVxuIiwgImltcG9ydCB0eXBlIHsgTGV2ZWxEZWYgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IExFVkVMUzogTGV2ZWxEZWZbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIHRpdGxlOiAnRmlyc3QgUmVhY2gnLFxuICAgIHN1YnRpdGxlOiAnRm9yd2FyZCBLaW5lbWF0aWNzICYgQ29vcmRpbmF0ZSBHcmlkJyxcbiAgICByZWFsV29ybGRDb250ZXh0OiAnQ2FsaWJyYXRpb24gQmVuY2ggXHUwMEI3IEJhc2ljIDMtQXhpcyBQcm9iZSBBbGlnbm1lbnQnLFxuICAgIGFybTogeyBsMTogNC4yLCBsMjogMy40LCBsMzogMi4wIH0sXG4gICAgaW5pdGlhbEFuZ2xlc0RlZzogWzE1LCA2MiwgLTMyXSxcbiAgICBhbGxvd0lLOiBmYWxzZSxcbiAgICBkZWZhdWx0TW9kZTogJ2ZrJyxcbiAgICBkZWZhdWx0U2hvd0VudmVsb3BlOiBmYWxzZSxcbiAgICB3YXlwb2ludHM6IFtcbiAgICAgIHsgaWQ6ICd3MScsIHg6IDUuNSwgeTogNC41LCByYWRpdXM6IDAuNTUsIGxhYmVsOiAnUFQtQScgfSxcbiAgICAgIHsgaWQ6ICd3MicsIHg6IC0zLjUsIHk6IDUuNSwgcmFkaXVzOiAwLjU1LCBsYWJlbDogJ1BULUInIH0sXG4gICAgXSxcbiAgICBvYnN0YWNsZXM6IFtdLFxuICAgIGxhc2VyczogW10sXG4gICAgaW50cm9Db25jZXB0czogWydkb2YnLCAnZmsnXSxcbiAgICBwYXJUaW1lU2VjOiA0MCxcbiAgICBtaW5CYXR0ZXJ5Rm9yU3RhcjogNzIsXG4gICAgbWF4Q29sbGlzaW9uc0ZvclN0YXI6IDAsXG4gICAgaGFzVHV0b3JpYWw6IHRydWUsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICB0aXRsZTogJ1dvcmtzcGFjZSBFbnZlbG9wZScsXG4gICAgc3VidGl0bGU6ICdPdXRlciBSZWFjaCwgSW5uZXIgRGVhZCBab25lICYgRml4dHVyZXMnLFxuICAgIHJlYWxXb3JsZENvbnRleHQ6ICdDTkMgQXNzZW1ibHkgQ2VsbCBcdTAwQjcgTmF2aWdhdGluZyBDbGFtcGluZyBGaXh0dXJlcycsXG4gICAgYXJtOiB7IGwxOiA1LjAsIGwyOiAyLjIsIGwzOiAxLjQgfSwgLy8gck1heCA9IDguNiwgck1pbiA9IDEuNCAoY2xlYXIgaW5uZXIgcmluZyEpXG4gICAgaW5pdGlhbEFuZ2xlc0RlZzogWzEzNSwgLTM1LCAtMjBdLFxuICAgIGFsbG93SUs6IGZhbHNlLFxuICAgIGRlZmF1bHRNb2RlOiAnZmsnLFxuICAgIGRlZmF1bHRTaG93RW52ZWxvcGU6IHRydWUsXG4gICAgd2F5cG9pbnRzOiBbXG4gICAgICB7IGlkOiAndzEnLCB4OiAtNS41LCB5OiAzLjUsIHJhZGl1czogMC41MiwgbGFiZWw6ICdDQUwtMScgfSxcbiAgICAgIHsgaWQ6ICd3MicsIHg6IDIuMiwgeTogNS44LCByYWRpdXM6IDAuNTIsIGxhYmVsOiAnQ0FMLTInIH0sXG4gICAgICB7IGlkOiAndzMnLCB4OiA2LjAsIHk6IC0yLjAsIHJhZGl1czogMC41MiwgbGFiZWw6ICdDQUwtMycgfSxcbiAgICBdLFxuICAgIG9ic3RhY2xlczogW1xuICAgICAgeyBraW5kOiAncmVjdCcsIGlkOiAnZml4MScsIHg6IC0xLjYsIHk6IDQuMiwgdzogMS40LCBoOiAxLjIsIGxhYmVsOiAnQ0xBTVAnIH0sXG4gICAgICB7IGtpbmQ6ICdjaXJjbGUnLCBpZDogJ2ZpeDInLCB4OiA0LjQsIHk6IDEuOCwgcjogMC45NSwgbGFiZWw6ICdQT1NUJyB9LFxuICAgIF0sXG4gICAgbGFzZXJzOiBbXSxcbiAgICBpbnRyb0NvbmNlcHRzOiBbJ3dvcmtzcGFjZSddLFxuICAgIHBhclRpbWVTZWM6IDU1LFxuICAgIG1pbkJhdHRlcnlGb3JTdGFyOiA2OCxcbiAgICBtYXhDb2xsaXNpb25zRm9yU3RhcjogMCxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIHRpdGxlOiAnU2luZ3VsYXJpdHkgV2F0Y2gnLFxuICAgIHN1YnRpdGxlOiAnS2VlcGluZyBFbGJvd3MgQmVudCBOZWFyIFJlYWNoIExpbWl0cycsXG4gICAgcmVhbFdvcmxkQ29udGV4dDogJ1NhdGVsbGl0ZSBTZXJ2aWNpbmcgXHUwMEI3IEF2b2lkaW5nIEpvaW50IExvY2snLFxuICAgIGFybTogeyBsMTogNC4yLCBsMjogMy40LCBsMzogMi4wIH0sXG4gICAgaW5pdGlhbEFuZ2xlc0RlZzogWy0zNSwgNjUsIC0yNV0sXG4gICAgYWxsb3dJSzogZmFsc2UsXG4gICAgZGVmYXVsdE1vZGU6ICdmaycsXG4gICAgZGVmYXVsdFNob3dFbnZlbG9wZTogdHJ1ZSxcbiAgICB3YXlwb2ludHM6IFtcbiAgICAgIHsgaWQ6ICd3MScsIHg6IDcuNCwgeTogMi4yLCByYWRpdXM6IDAuNSwgbGFiZWw6ICdOT0RFLTEnIH0sXG4gICAgICB7IGlkOiAndzInLCB4OiAxLjUsIHk6IDcuMiwgcmFkaXVzOiAwLjUsIGxhYmVsOiAnTk9ERS0yJyB9LFxuICAgICAgeyBpZDogJ3czJywgeDogLTYuOCwgeTogMy42LCByYWRpdXM6IDAuNSwgbGFiZWw6ICdOT0RFLTMnIH0sXG4gICAgXSxcbiAgICBvYnN0YWNsZXM6IFtcbiAgICAgIHsga2luZDogJ2NpcmNsZScsIGlkOiAnb2JzMScsIHg6IDMuNiwgeTogNC4yLCByOiAxLjA1LCBsYWJlbDogJ0dZUk8nIH0sXG4gICAgICB7IGtpbmQ6ICdyZWN0JywgaWQ6ICdvYnMyJywgeDogLTMuMiwgeTogNC44LCB3OiAxLjMsIGg6IDEuNSwgbGFiZWw6ICdCVVMnIH0sXG4gICAgXSxcbiAgICBsYXNlcnM6IFtdLFxuICAgIGludHJvQ29uY2VwdHM6IFsnc2luZ3VsYXJpdHknXSxcbiAgICBwYXJUaW1lU2VjOiA2MCxcbiAgICBtaW5CYXR0ZXJ5Rm9yU3RhcjogNjUsXG4gICAgbWF4Q29sbGlzaW9uc0ZvclN0YXI6IDAsXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICB0aXRsZTogJ0ludmVyc2UgS2luZW1hdGljcyBMYWInLFxuICAgIHN1YnRpdGxlOiAnRGlyZWN0ICh4LCB5KSBUYXJnZXRpbmcgJiBFbGJvdy1VcC9Eb3duJyxcbiAgICByZWFsV29ybGRDb250ZXh0OiAnTWljcm8tRWxlY3Ryb25pY3MgTGFiIFx1MDBCNyBBdXRvbWF0ZWQgUGljay1hbmQtUGxhY2UnLFxuICAgIGFybTogeyBsMTogNC4yLCBsMjogMy40LCBsMzogMi4wIH0sXG4gICAgaW5pdGlhbEFuZ2xlc0RlZzogWzE0NSwgLTU1LCAtMjVdLFxuICAgIGFsbG93SUs6IHRydWUsXG4gICAgZGVmYXVsdE1vZGU6ICdpaycsXG4gICAgZGVmYXVsdFNob3dFbnZlbG9wZTogdHJ1ZSxcbiAgICB3YXlwb2ludHM6IFtcbiAgICAgIHsgaWQ6ICd3MScsIHg6IC01LjgsIHk6IDQuMiwgcmFkaXVzOiAwLjQ4LCBsYWJlbDogJ1BBRC0xJyB9LFxuICAgICAgeyBpZDogJ3cyJywgeDogNS4yLCB5OiA0LjgsIHJhZGl1czogMC40OCwgbGFiZWw6ICdQQUQtMicgfSxcbiAgICAgIHsgaWQ6ICd3MycsIHg6IDUuNSwgeTogLTQuMiwgcmFkaXVzOiAwLjQ4LCBsYWJlbDogJ1BBRC0zJyB9LFxuICAgIF0sXG4gICAgb2JzdGFjbGVzOiBbXG4gICAgICB7IGtpbmQ6ICdyZWN0JywgaWQ6ICdwaWxsMScsIHg6IDAuMCwgeTogNC4yLCB3OiAxLjQsIGg6IDIuMiwgbGFiZWw6ICdPUFRJQ1MnIH0sXG4gICAgICB7IGtpbmQ6ICdjaXJjbGUnLCBpZDogJ3BpbGwyJywgeDogMy42LCB5OiAwLjIsIHI6IDEuMCwgbGFiZWw6ICdDT1JFJyB9LFxuICAgIF0sXG4gICAgbGFzZXJzOiBbXSxcbiAgICBpbnRyb0NvbmNlcHRzOiBbJ2lrJ10sXG4gICAgcGFyVGltZVNlYzogNDUsXG4gICAgbWluQmF0dGVyeUZvclN0YXI6IDcwLFxuICAgIG1heENvbGxpc2lvbnNGb3JTdGFyOiAwLFxuICB9LFxuICB7XG4gICAgaWQ6IDUsXG4gICAgdGl0bGU6ICdMYXNlciBTYWZldHkgQ3VydGFpbicsXG4gICAgc3VidGl0bGU6ICdUaW1lZCBTd2VlcGluZyBHcmlkcyAmIEVuZXJneSBDb25zZXJ2YXRpb24nLFxuICAgIHJlYWxXb3JsZENvbnRleHQ6ICdBdXRvbWF0ZWQgQ2xlYW5yb29tIFx1MDBCNyBPcHRpY2FsIEludGVybG9jayBUaW1pbmcnLFxuICAgIGFybTogeyBsMTogNC4yLCBsMjogMy40LCBsMzogMi4wIH0sXG4gICAgaW5pdGlhbEFuZ2xlc0RlZzogWy0xMzUsIDUwLCAyMF0sXG4gICAgYWxsb3dJSzogdHJ1ZSxcbiAgICBkZWZhdWx0TW9kZTogJ2lrJyxcbiAgICBkZWZhdWx0U2hvd0VudmVsb3BlOiB0cnVlLFxuICAgIHdheXBvaW50czogW1xuICAgICAgeyBpZDogJ3cxJywgeDogLTUuNCwgeTogLTQuNCwgcmFkaXVzOiAwLjQ4LCBsYWJlbDogJ1RFU1QtMScgfSxcbiAgICAgIHsgaWQ6ICd3MicsIHg6IDQuOCwgeTogLTQuNiwgcmFkaXVzOiAwLjQ4LCBsYWJlbDogJ1RFU1QtMicgfSxcbiAgICAgIHsgaWQ6ICd3MycsIHg6IDUuMiwgeTogNC42LCByYWRpdXM6IDAuNDgsIGxhYmVsOiAnVEVTVC0zJyB9LFxuICAgIF0sXG4gICAgb2JzdGFjbGVzOiBbXG4gICAgICB7IGtpbmQ6ICdjaXJjbGUnLCBpZDogJ2MxJywgeDogLTAuMiwgeTogLTQuMiwgcjogMC45LCBsYWJlbDogJ01PVU5UJyB9LFxuICAgICAgeyBraW5kOiAncmVjdCcsIGlkOiAncjEnLCB4OiAyLjgsIHk6IDEuNiwgdzogMS4zLCBoOiAxLjIsIGxhYmVsOiAnU1RBR0UnIH0sXG4gICAgXSxcbiAgICBsYXNlcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsYXMxJyxcbiAgICAgICAgb3JpZ2luOiB7IHg6IDguOCwgeTogLTEuNCB9LFxuICAgICAgICBsZW5ndGg6IDcuNCxcbiAgICAgICAgYmFzZUFuZ2xlOiBNYXRoLlBJLFxuICAgICAgICBzd2VlcEFtcDogMC4zNCxcbiAgICAgICAgc3BlZWQ6IDEuMTUsXG4gICAgICAgIHBoYXNlOiAwLFxuICAgICAgICBkdXR5UGVyaW9kOiA1LjUsXG4gICAgICAgIGR1dHlPblJhdGlvOiAwLjU4LFxuICAgICAgfSxcbiAgICBdLFxuICAgIGludHJvQ29uY2VwdHM6IFsnZWZmaWNpZW5jeSddLFxuICAgIHBhclRpbWVTZWM6IDUwLFxuICAgIG1pbkJhdHRlcnlGb3JTdGFyOiA2NSxcbiAgICBtYXhDb2xsaXNpb25zRm9yU3RhcjogMCxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIHRpdGxlOiAnU3VyZ2ljYWwgTWljcm8tQXNzZW1ibHknLFxuICAgIHN1YnRpdGxlOiAnRnVsbCBLaW5lbWF0aWNzIE1hc3RlcnkgQ2hhbGxlbmdlJyxcbiAgICByZWFsV29ybGRDb250ZXh0OiAnUHJlY2lzaW9uIFN1cmdpY2FsIFN1aXRlIFx1MDBCNyBNdWx0aS1UYXJnZXQgTWljcm8tU3V0dXJlJyxcbiAgICBhcm06IHsgbDE6IDQuNCwgbDI6IDMuMiwgbDM6IDEuOCB9LFxuICAgIGluaXRpYWxBbmdsZXNEZWc6IFsxNjAsIC01NSwgLTI1XSxcbiAgICBhbGxvd0lLOiB0cnVlLFxuICAgIGRlZmF1bHRNb2RlOiAnaWsnLFxuICAgIGRlZmF1bHRTaG93RW52ZWxvcGU6IHRydWUsXG4gICAgd2F5cG9pbnRzOiBbXG4gICAgICB7IGlkOiAndzEnLCB4OiAtNi4yLCB5OiAzLjgsIHJhZGl1czogMC40NSwgbGFiZWw6ICdTSVRFLTEnIH0sXG4gICAgICB7IGlkOiAndzInLCB4OiAyLjIsIHk6IDYuNCwgcmFkaXVzOiAwLjQ1LCBsYWJlbDogJ1NJVEUtMicgfSxcbiAgICAgIHsgaWQ6ICd3MycsIHg6IDYuMiwgeTogLTIuMiwgcmFkaXVzOiAwLjQ1LCBsYWJlbDogJ1NJVEUtMycgfSxcbiAgICAgIHsgaWQ6ICd3NCcsIHg6IC00LjUsIHk6IC01LjQsIHJhZGl1czogMC40NSwgbGFiZWw6ICdTSVRFLTQnIH0sXG4gICAgXSxcbiAgICBvYnN0YWNsZXM6IFtcbiAgICAgIHsga2luZDogJ2NpcmNsZScsIGlkOiAnczEnLCB4OiAtMi42LCB5OiAzLjYsIHI6IDAuOSwgbGFiZWw6ICdSRVRSQUNUJyB9LFxuICAgICAgeyBraW5kOiAncmVjdCcsIGlkOiAnczInLCB4OiAzLjYsIHk6IDIuNiwgdzogMS4zLCBoOiAxLjMsIGxhYmVsOiAnU0VOU09SJyB9LFxuICAgICAgeyBraW5kOiAnY2lyY2xlJywgaWQ6ICdzMycsIHg6IDAuNiwgeTogLTMuNiwgcjogMC45NSwgbGFiZWw6ICdDTEFNUCcgfSxcbiAgICBdLFxuICAgIGxhc2VyczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2xhc0EnLFxuICAgICAgICBvcmlnaW46IHsgeDogOC42LCB5OiA1LjggfSxcbiAgICAgICAgbGVuZ3RoOiA3LjIsXG4gICAgICAgIGJhc2VBbmdsZTogTWF0aC5QSSAqIDAuODUsXG4gICAgICAgIHN3ZWVwQW1wOiAwLjI4LFxuICAgICAgICBzcGVlZDogMS4xLFxuICAgICAgICBwaGFzZTogMC40LFxuICAgICAgICBkdXR5UGVyaW9kOiA1LjAsXG4gICAgICAgIGR1dHlPblJhdGlvOiAwLjU1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsYXNCJyxcbiAgICAgICAgb3JpZ2luOiB7IHg6IC04LjYsIHk6IC0yLjIgfSxcbiAgICAgICAgbGVuZ3RoOiA3LjAsXG4gICAgICAgIGJhc2VBbmdsZTogLTAuMTUsXG4gICAgICAgIHN3ZWVwQW1wOiAwLjMsXG4gICAgICAgIHNwZWVkOiAxLjI1LFxuICAgICAgICBwaGFzZTogMi42LFxuICAgICAgICBkdXR5UGVyaW9kOiA1LjIsXG4gICAgICAgIGR1dHlPblJhdGlvOiAwLjUyLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGludHJvQ29uY2VwdHM6IFtdLFxuICAgIHBhclRpbWVTZWM6IDY1LFxuICAgIG1pbkJhdHRlcnlGb3JTdGFyOiA2MCxcbiAgICBtYXhDb2xsaXNpb25zRm9yU3RhcjogMCxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgY29tcHV0ZVdvcmtzcGFjZSwgZXZhbHVhdGVMYXNlciwgUkFEMkRFRyB9IGZyb20gJy4va2luZW1hdGljcyc7XG5pbXBvcnQgdHlwZSB7XG4gIEFybUNvbmZpZyxcbiAgQXJtUG9zZSxcbiAgQ29udHJvbE1vZGUsXG4gIEpvaW50QW5nbGVzLFxuICBMYXNlckJhcnJpZXIsXG4gIE9ic3RhY2xlLFxuICBTaW5ndWxhcml0eUluZm8sXG4gIFZlYzIsXG4gIFdheXBvaW50LFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBUcmFpbFBvaW50IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIGFnZTogbnVtYmVyO1xuICBzdHJlc3M6IG51bWJlcjsgLy8gMCA9IHNtb290aCBjeWFuLCAxID0gamVya3kgYW1iZXIvcmVkXG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3BhcmtQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbiAgc2l6ZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFZpZXdwb3J0VHJhbnNmb3JtIHtcbiAgY3g6IG51bWJlcjtcbiAgY3k6IG51bWJlcjtcbiAgc2NhbGU6IG51bWJlcjsgLy8gcGl4ZWxzIHBlciB3b3JsZCB1bml0XG4gIHdpZHRoOiBudW1iZXI7XG4gIGhlaWdodDogbnVtYmVyO1xuICBzYWZlTGVmdDogbnVtYmVyO1xuICBzYWZlVG9wOiBudW1iZXI7XG4gIHNhZmVSaWdodDogbnVtYmVyO1xuICBzYWZlQm90dG9tOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUmVuZGVyRnJhbWVEYXRhIHtcbiAgYXJtOiBBcm1Db25maWc7XG4gIGFuZ2xlczogSm9pbnRBbmdsZXM7XG4gIHBvc2U6IEFybVBvc2U7XG4gIHNpbmd1bGFyaXR5OiBTaW5ndWxhcml0eUluZm87XG4gIG1vZGU6IENvbnRyb2xNb2RlO1xuICBlbGJvd1VwOiBib29sZWFuO1xuICBzaG93RW52ZWxvcGU6IGJvb2xlYW47XG4gIHdheXBvaW50czogV2F5cG9pbnRbXTtcbiAgY2xlYXJlZElkczogU2V0PHN0cmluZz47XG4gIGFjdGl2ZVdheXBvaW50SW5kZXg6IG51bWJlcjtcbiAgbG9ja1Byb2dyZXNzOiBudW1iZXI7IC8vIDAuLjFcbiAgb2JzdGFjbGVzOiBPYnN0YWNsZVtdO1xuICBsYXNlcnM6IExhc2VyQmFycmllcltdO1xuICBpa1RhcmdldDogVmVjMiB8IG51bGw7XG4gIGlrUmVhY2hhYmxlOiBib29sZWFuO1xuICB0cmFpbDogVHJhaWxQb2ludFtdO1xuICBwYXJ0aWNsZXM6IFNwYXJrUGFydGljbGVbXTtcbiAgaG92ZXJlZEpvaW50OiBudW1iZXI7IC8vIC0xIG5vbmUsIDEsIDIsIDNcbiAgZHJhZ2dpbmdKb2ludDogbnVtYmVyO1xuICBjb2xsaXNpb25GbGFzaDogbnVtYmVyOyAvLyAwLi4xXG4gIGNvbGxpc2lvblNvdXJjZUlkOiBzdHJpbmcgfCBudWxsO1xuICB0aW1lU2VjOiBudW1iZXI7XG4gIGlzVGl0bGVEZW1vOiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgQ2FkUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHB1YmxpYyB2dDogVmlld3BvcnRUcmFuc2Zvcm0gPSB7XG4gICAgY3g6IDQwMCxcbiAgICBjeTogMzAwLFxuICAgIHNjYWxlOiAyOCxcbiAgICB3aWR0aDogODAwLFxuICAgIGhlaWdodDogNjAwLFxuICAgIHNhZmVMZWZ0OiAwLFxuICAgIHNhZmVUb3A6IDAsXG4gICAgc2FmZVJpZ2h0OiAwLFxuICAgIHNhZmVCb3R0b206IDAsXG4gIH07XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJzJEIGNvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoXG4gICAgd2lkdGg6IG51bWJlcixcbiAgICBoZWlnaHQ6IG51bWJlcixcbiAgICBpbnNldHM6IHsgbGVmdDogbnVtYmVyOyB0b3A6IG51bWJlcjsgcmlnaHQ6IG51bWJlcjsgYm90dG9tOiBudW1iZXIgfSxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHdpZHRoICogZHByKSk7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcihoZWlnaHQgKiBkcHIpKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuXG4gICAgY29uc3QgdXNhYmxlVyA9IE1hdGgubWF4KDIyMCwgd2lkdGggLSBpbnNldHMubGVmdCAtIGluc2V0cy5yaWdodCk7XG4gICAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDIyMCwgaGVpZ2h0IC0gaW5zZXRzLnRvcCAtIGluc2V0cy5ib3R0b20pO1xuXG4gICAgLy8gRml0IFstMTAuNSwgMTAuNV0gd29ybGQgdW5pdHMgY29tZm9ydGFibHkgaW5zaWRlIHVzYWJsZSBhcmVhXG4gICAgY29uc3Qgd29ybGRTcGFuID0gMjEuNDtcbiAgICBjb25zdCBzY2FsZSA9IE1hdGgubWluKHVzYWJsZVcsIHVzYWJsZUgpIC8gd29ybGRTcGFuO1xuXG4gICAgdGhpcy52dCA9IHtcbiAgICAgIGN4OiBpbnNldHMubGVmdCArIHVzYWJsZVcgLyAyLFxuICAgICAgY3k6IGluc2V0cy50b3AgKyB1c2FibGVIIC8gMixcbiAgICAgIHNjYWxlLFxuICAgICAgd2lkdGgsXG4gICAgICBoZWlnaHQsXG4gICAgICBzYWZlTGVmdDogaW5zZXRzLmxlZnQsXG4gICAgICBzYWZlVG9wOiBpbnNldHMudG9wLFxuICAgICAgc2FmZVJpZ2h0OiBpbnNldHMucmlnaHQsXG4gICAgICBzYWZlQm90dG9tOiBpbnNldHMuYm90dG9tLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgd29ybGRUb1NjcmVlbihwOiBWZWMyKTogVmVjMiB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMudnQuY3ggKyBwLnggKiB0aGlzLnZ0LnNjYWxlLFxuICAgICAgeTogdGhpcy52dC5jeSAtIHAueSAqIHRoaXMudnQuc2NhbGUsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzY3JlZW5Ub1dvcmxkKHN4OiBudW1iZXIsIHN5OiBudW1iZXIpOiBWZWMyIHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogKHN4IC0gdGhpcy52dC5jeCkgLyB0aGlzLnZ0LnNjYWxlLFxuICAgICAgeTogLShzeSAtIHRoaXMudnQuY3kpIC8gdGhpcy52dC5zY2FsZSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihkYXRhOiBSZW5kZXJGcmFtZURhdGEpOiB2b2lkIHtcbiAgICBjb25zdCB7IGN0eCwgdnQgfSA9IHRoaXM7XG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0IH0gPSB2dDtcblxuICAgIC8vIDEuIERlZXAgY2hhcmNvYWwtc2xhdGUgd29ya3Nob3AgQ0FEIGJhY2tkcm9wXG4gICAgY29uc3QgYmdHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdnQuY3gsXG4gICAgICB2dC5jeSxcbiAgICAgIHZ0LnNjYWxlICogMS4yLFxuICAgICAgdnQuY3gsXG4gICAgICB2dC5jeSxcbiAgICAgIE1hdGgubWF4KHdpZHRoLCBoZWlnaHQpICogMC43OCxcbiAgICApO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMxMDE4MjQnKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAuNTUsICcjMGIxMDE4Jyk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzA3MGEwZicpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiZ0dyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuXG4gICAgLy8gU3VidGxlIGNvbGxpc2lvbiByZWQgdGludCBmbGFzaFxuICAgIGlmIChkYXRhLmNvbGxpc2lvbkZsYXNoID4gMC4wMSkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI0NCwgNjMsIDk0LCAke2RhdGEuY29sbGlzaW9uRmxhc2ggKiAwLjE2fSlgO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuICAgIH1cblxuICAgIC8vIDIuIENvb3JkaW5hdGUgR3JpZCAmIEF4ZXNcbiAgICB0aGlzLmRyYXdHcmlkKGRhdGEudGltZVNlYyk7XG5cbiAgICAvLyAzLiBXb3Jrc3BhY2UgRW52ZWxvcGUgKHRvZ2dsZWFibGUpXG4gICAgaWYgKGRhdGEuc2hvd0VudmVsb3BlKSB7XG4gICAgICB0aGlzLmRyYXdXb3Jrc3BhY2VFbnZlbG9wZShkYXRhLmFybSwgZGF0YS5zaW5ndWxhcml0eSk7XG4gICAgfVxuXG4gICAgLy8gNC4gU3RhdGljIE9ic3RhY2xlcyAvIFdvcmtzaG9wIEZpeHR1cmVzXG4gICAgdGhpcy5kcmF3T2JzdGFjbGVzKGRhdGEub2JzdGFjbGVzLCBkYXRhLmNvbGxpc2lvblNvdXJjZUlkLCBkYXRhLmNvbGxpc2lvbkZsYXNoKTtcblxuICAgIC8vIDUuIFN3ZWVwaW5nIExhc2VyIEJhcnJpZXJzXG4gICAgdGhpcy5kcmF3TGFzZXJzKGRhdGEubGFzZXJzLCBkYXRhLnRpbWVTZWMpO1xuXG4gICAgLy8gNi4gTW90aW9uIFRyYWlsXG4gICAgdGhpcy5kcmF3VHJhaWwoZGF0YS50cmFpbCk7XG5cbiAgICAvLyA3LiBXYXlwb2ludHMgJiBUYXJnZXQgUmV0aWNsZXNcbiAgICB0aGlzLmRyYXdXYXlwb2ludHMoXG4gICAgICBkYXRhLndheXBvaW50cyxcbiAgICAgIGRhdGEuY2xlYXJlZElkcyxcbiAgICAgIGRhdGEuYWN0aXZlV2F5cG9pbnRJbmRleCxcbiAgICAgIGRhdGEubG9ja1Byb2dyZXNzLFxuICAgICAgZGF0YS50aW1lU2VjLFxuICAgICk7XG5cbiAgICAvLyA4LiBJSyBUYXJnZXQgUmV0aWNsZSAod2hlbiBpbiBJSyBtb2RlKVxuICAgIGlmIChkYXRhLm1vZGUgPT09ICdpaycgJiYgZGF0YS5pa1RhcmdldCAmJiAhZGF0YS5pc1RpdGxlRGVtbykge1xuICAgICAgdGhpcy5kcmF3SUtUYXJnZXQoZGF0YS5pa1RhcmdldCwgZGF0YS5wb3NlLmVuZEVmZmVjdG9yLCBkYXRhLmlrUmVhY2hhYmxlLCBkYXRhLnRpbWVTZWMpO1xuICAgIH1cblxuICAgIC8vIDkuIEFydGljdWxhdGVkIExpbmthZ2UgUHJvdHJhY3RvciBBcmNzXG4gICAgdGhpcy5kcmF3TGlua2FnZUFyY3MoZGF0YS5wb3NlLCBkYXRhLmFuZ2xlcyk7XG5cbiAgICAvLyAxMC4gMy1Kb2ludCBSb2JvdGljIEFybVxuICAgIHRoaXMuZHJhd1JvYm90aWNBcm0oZGF0YSk7XG5cbiAgICAvLyAxMS4gU2luZ3VsYXJpdHkgV2FybmluZyBJbmRpY2F0b3JcbiAgICBpZiAoZGF0YS5zaW5ndWxhcml0eS5pc1dhcm5pbmcgJiYgIWRhdGEuaXNUaXRsZURlbW8pIHtcbiAgICAgIHRoaXMuZHJhd1Npbmd1bGFyaXR5V2FybmluZyhkYXRhLnBvc2UsIGRhdGEuc2luZ3VsYXJpdHksIGRhdGEudGltZVNlYyk7XG4gICAgfVxuXG4gICAgLy8gMTIuIFBhcnRpY2xlc1xuICAgIHRoaXMuZHJhd1BhcnRpY2xlcyhkYXRhLnBhcnRpY2xlcyk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdHcmlkKHRpbWVTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHsgY3R4LCB2dCB9ID0gdGhpcztcbiAgICBjb25zdCBtaW5XWCA9IE1hdGguZmxvb3IoLXZ0LmN4IC8gdnQuc2NhbGUpIC0gMTtcbiAgICBjb25zdCBtYXhXWCA9IE1hdGguY2VpbCgodnQud2lkdGggLSB2dC5jeCkgLyB2dC5zY2FsZSkgKyAxO1xuICAgIGNvbnN0IG1pbldZID0gTWF0aC5mbG9vcigtKHZ0LmhlaWdodCAtIHZ0LmN5KSAvIHZ0LnNjYWxlKSAtIDE7XG4gICAgY29uc3QgbWF4V1kgPSBNYXRoLmNlaWwodnQuY3kgLyB2dC5zY2FsZSkgKyAxO1xuXG4gICAgLy8gTWlub3IgMC41LXVuaXQgZ3JpZCAod2hlbiBzY2FsZSBpcyBsYXJnZSBlbm91Z2gpXG4gICAgaWYgKHZ0LnNjYWxlID49IDIyKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMDQ1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IHggPSBtaW5XWDsgeCA8PSBtYXhXWDsgeCArPSAwLjUpIHtcbiAgICAgICAgaWYgKE1hdGguYWJzKHggJSAxKSA8IDAuMDEpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBzeCA9IHZ0LmN4ICsgeCAqIHZ0LnNjYWxlO1xuICAgICAgICBjdHgubW92ZVRvKHN4LCAwKTtcbiAgICAgICAgY3R4LmxpbmVUbyhzeCwgdnQuaGVpZ2h0KTtcbiAgICAgIH1cbiAgICAgIGZvciAobGV0IHkgPSBtaW5XWTsgeSA8PSBtYXhXWTsgeSArPSAwLjUpIHtcbiAgICAgICAgaWYgKE1hdGguYWJzKHkgJSAxKSA8IDAuMDEpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBzeSA9IHZ0LmN5IC0geSAqIHZ0LnNjYWxlO1xuICAgICAgICBjdHgubW92ZVRvKDAsIHN5KTtcbiAgICAgICAgY3R4LmxpbmVUbyh2dC53aWR0aCwgc3kpO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIE1ham9yIDEtdW5pdCBncmlkXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjA5NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCB4ID0gbWluV1g7IHggPD0gbWF4V1g7IHggKz0gMSkge1xuICAgICAgaWYgKHggPT09IDApIGNvbnRpbnVlO1xuICAgICAgY29uc3Qgc3ggPSB2dC5jeCArIHggKiB2dC5zY2FsZTtcbiAgICAgIGN0eC5tb3ZlVG8oc3gsIDApO1xuICAgICAgY3R4LmxpbmVUbyhzeCwgdnQuaGVpZ2h0KTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IG1pbldZOyB5IDw9IG1heFdZOyB5ICs9IDEpIHtcbiAgICAgIGlmICh5ID09PSAwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHN5ID0gdnQuY3kgLSB5ICogdnQuc2NhbGU7XG4gICAgICBjdHgubW92ZVRvKDAsIHN5KTtcbiAgICAgIGN0eC5saW5lVG8odnQud2lkdGgsIHN5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3VidGxlIHJhZGFyIHJhbmdlIGNpcmNsZXMgYXQgMywgNiwgOSB1bml0c1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4wOCknO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNl0pO1xuICAgIGZvciAoY29uc3QgciBvZiBbMywgNiwgOV0pIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmModnQuY3gsIHZ0LmN5LCByICogdnQuc2NhbGUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFN1YnRsZSByb3RhdGluZyByYWRhciBzd2VlcCBsaW5lXG4gICAgY29uc3Qgc3dlZXBBbmdsZSA9ICh0aW1lU2VjICogMC4yNSkgJSAoTWF0aC5QSSAqIDIpO1xuICAgIGNvbnN0IHN3ZWVwUiA9IDEwLjIgKiB2dC5zY2FsZTtcbiAgICBjb25zdCBzd2VlcEdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoXG4gICAgICB2dC5jeCxcbiAgICAgIHZ0LmN5LFxuICAgICAgdnQuY3ggKyBNYXRoLmNvcyhzd2VlcEFuZ2xlKSAqIHN3ZWVwUixcbiAgICAgIHZ0LmN5IC0gTWF0aC5zaW4oc3dlZXBBbmdsZSkgKiBzd2VlcFIsXG4gICAgKTtcbiAgICBzd2VlcEdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC4wOSknKTtcbiAgICBzd2VlcEdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC4wKScpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN3ZWVwR3JhZDtcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHZ0LmN4LCB2dC5jeSk7XG4gICAgY3R4LmxpbmVUbyhcbiAgICAgIHZ0LmN4ICsgTWF0aC5jb3Moc3dlZXBBbmdsZSkgKiBzd2VlcFIsXG4gICAgICB2dC5jeSAtIE1hdGguc2luKHN3ZWVwQW5nbGUpICogc3dlZXBSLFxuICAgICk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTWFpbiBYIGFuZCBZIGF4ZXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgzNCwgMjExLCAyMzgsIDAuMjgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIHZ0LmN5KTtcbiAgICBjdHgubGluZVRvKHZ0LndpZHRoLCB2dC5jeSk7XG4gICAgY3R4Lm1vdmVUbyh2dC5jeCwgMCk7XG4gICAgY3R4LmxpbmVUbyh2dC5jeCwgdnQuaGVpZ2h0KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBBeGlzIHRpY2tzIGFuZCBjb29yZGluYXRlIGxhYmVscyAoZXZlcnkgMiB1bml0cylcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC42NSknO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgZm9yIChsZXQgeCA9IC0xMDsgeCA8PSAxMDsgeCArPSAyKSB7XG4gICAgICBpZiAoeCA9PT0gMCkgY29udGludWU7XG4gICAgICBjb25zdCBzeCA9IHZ0LmN4ICsgeCAqIHZ0LnNjYWxlO1xuICAgICAgaWYgKHN4IDwgdnQuc2FmZUxlZnQgKyAxNiB8fCBzeCA+IHZ0LndpZHRoIC0gdnQuc2FmZVJpZ2h0IC0gMTYpIGNvbnRpbnVlO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjQ1KSc7XG4gICAgICBjdHgubW92ZVRvKHN4LCB2dC5jeSAtIDQpO1xuICAgICAgY3R4LmxpbmVUbyhzeCwgdnQuY3kgKyA0KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5maWxsVGV4dChgJHt4fWAsIHN4LCB2dC5jeSArIDYpO1xuICAgIH1cblxuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBmb3IgKGxldCB5ID0gLTEwOyB5IDw9IDEwOyB5ICs9IDIpIHtcbiAgICAgIGlmICh5ID09PSAwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHN5ID0gdnQuY3kgLSB5ICogdnQuc2NhbGU7XG4gICAgICBpZiAoc3kgPCB2dC5zYWZlVG9wICsgMTQgfHwgc3kgPiB2dC5oZWlnaHQgLSB2dC5zYWZlQm90dG9tIC0gMTQpIGNvbnRpbnVlO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjQ1KSc7XG4gICAgICBjdHgubW92ZVRvKHZ0LmN4IC0gNCwgc3kpO1xuICAgICAgY3R4LmxpbmVUbyh2dC5jeCArIDQsIHN5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5maWxsVGV4dChgJHt5fWAsIHZ0LmN4IC0gNywgc3kpO1xuICAgIH1cblxuICAgIC8vICtYIC8gK1kgQ0FEIGF4aXMgbWFya2Vyc1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgzNCwgMjExLCAyMzgsIDAuNzIpJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgY3R4LmZpbGxUZXh0KCcrWCcsIE1hdGgubWluKHZ0LndpZHRoIC0gdnQuc2FmZVJpZ2h0IC0gMTIsIHZ0LmN4ICsgMTAuMyAqIHZ0LnNjYWxlKSwgdnQuY3kgLSA2KTtcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjdHguZmlsbFRleHQoJytZJywgdnQuY3ggKyA4LCBNYXRoLm1heCh2dC5zYWZlVG9wICsgMTAsIHZ0LmN5IC0gMTAuMyAqIHZ0LnNjYWxlKSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdXb3Jrc3BhY2VFbnZlbG9wZShhcm06IEFybUNvbmZpZywgc2luZzogU2luZ3VsYXJpdHlJbmZvKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHgsIHZ0IH0gPSB0aGlzO1xuICAgIGNvbnN0IGVudiA9IGNvbXB1dGVXb3Jrc3BhY2UoYXJtKTtcbiAgICBjb25zdCByTWF4UHggPSBlbnYuck1heCAqIHZ0LnNjYWxlO1xuICAgIGNvbnN0IHJNaW5QeCA9IGVudi5yTWluICogdnQuc2NhbGU7XG5cbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gVHJhbnNsdWNlbnQgcmVhY2hhYmxlIGFubnVsdXMgZmlsbFxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHZ0LmN4LCB2dC5jeSwgck1heFB4LCAwLCBNYXRoLlBJICogMiwgZmFsc2UpO1xuICAgIGlmIChyTWluUHggPiAyKSB7XG4gICAgICBjdHguYXJjKHZ0LmN4LCB2dC5jeSwgck1pblB4LCAwLCBNYXRoLlBJICogMiwgdHJ1ZSk7XG4gICAgfVxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgzNCwgMjExLCAyMzgsIDAuMDU1KSc7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIE91dGVyIHJlYWNoIHJpbmdcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzaW5nLmlzV2FybmluZ1xuICAgICAgPyAncmdiYSgyNDUsIDE1OCwgMTEsIDAuNjUpJ1xuICAgICAgOiAncmdiYSgzNCwgMjExLCAyMzgsIDAuNTIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS44O1xuICAgIGN0eC5zZXRMaW5lRGFzaChbOCwgNl0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHZ0LmN4LCB2dC5jeSwgck1heFB4LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gT3V0ZXIgQ0FEIHJhZGl1cyBsYWJlbFxuICAgIGNvbnN0IGxibEFuZ2xlID0gLU1hdGguUEkgKiAwLjI1O1xuICAgIGNvbnN0IGx4ID0gdnQuY3ggKyBNYXRoLmNvcyhsYmxBbmdsZSkgKiByTWF4UHg7XG4gICAgY29uc3QgbHkgPSB2dC5jeSAtIE1hdGguc2luKGxibEFuZ2xlKSAqIHJNYXhQeDtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMCwgMTYsIDI0LCAwLjg1KSc7XG4gICAgY3R4LmZpbGxSZWN0KGx4IC0gNDIsIGx5IC0gMTAsIDg0LCAxOCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjQ1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LnN0cm9rZVJlY3QobHggLSA0MiwgbHkgLSAxMCwgODQsIDE4KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM2N2U4ZjknO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGBSbWF4ICR7ZW52LnJNYXgudG9GaXhlZCgxKX1gLCBseCwgbHkgLSAxKTtcblxuICAgIC8vIElubmVyIGRlYWQtem9uZSByaW5nICh3aGVuIHJNaW4gPiAwKVxuICAgIGlmIChyTWluUHggPiA0KSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHZ0LmN4LCB2dC5jeSwgck1pblB4LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjQ0LCA2MywgOTQsIDAuMTApJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTEsIDE0NiwgNjAsIDAuNzIpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgICBjdHguc2V0TGluZURhc2goWzUsIDVdKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZkYmE3NCc7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICAgIGN0eC5maWxsVGV4dChgUm1pbiAke2Vudi5yTWluLnRvRml4ZWQoMSl9YCwgdnQuY3gsIHZ0LmN5ICsgck1pblB4ICsgNSk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd09ic3RhY2xlcyhcbiAgICBvYnN0YWNsZXM6IE9ic3RhY2xlW10sXG4gICAgaGl0SWQ6IHN0cmluZyB8IG51bGwsXG4gICAgZmxhc2g6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHgsIHZ0IH0gPSB0aGlzO1xuICAgIGZvciAoY29uc3Qgb2JzIG9mIG9ic3RhY2xlcykge1xuICAgICAgY29uc3QgaXNIaXQgPSBoaXRJZCA9PT0gb2JzLmlkICYmIGZsYXNoID4gMC4wNTtcbiAgICAgIGN0eC5zYXZlKCk7XG5cbiAgICAgIGlmIChvYnMua2luZCA9PT0gJ2NpcmNsZScpIHtcbiAgICAgICAgY29uc3Qgc2MgPSB0aGlzLndvcmxkVG9TY3JlZW4oeyB4OiBvYnMueCwgeTogb2JzLnkgfSk7XG4gICAgICAgIGNvbnN0IHJQeCA9IG9icy5yICogdnQuc2NhbGU7XG5cbiAgICAgICAgLy8gT3V0ZXIgaGF6YXJkIHJpbmdcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHNjLngsIHNjLnksIHJQeCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gaXNIaXQgPyAncmdiYSgyNDQsIDYzLCA5NCwgMC4zNSknIDogJ3JnYmEoMzAsIDQxLCA1OSwgMC45MiknO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNIaXQgPyAnI2ZiNzE4NScgOiAnIzY0NzQ4Yic7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBJbm5lciBtYWNoaW5lZCBiZXZlbCByaW5nXG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhzYy54LCBzYy55LCBNYXRoLm1heCg0LCByUHggLSA1KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0hpdCA/ICcjZmRhNGFmJyA6ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC41NSknO1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgICAgIGlmIChvYnMubGFiZWwpIHtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNjYmQ1ZTEnO1xuICAgICAgICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgICAgY3R4LmZpbGxUZXh0KG9icy5sYWJlbCwgc2MueCwgc2MueSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHNjID0gdGhpcy53b3JsZFRvU2NyZWVuKHsgeDogb2JzLngsIHk6IG9icy55IH0pO1xuICAgICAgICBjb25zdCB3UHggPSBvYnMudyAqIHZ0LnNjYWxlO1xuICAgICAgICBjb25zdCBoUHggPSBvYnMuaCAqIHZ0LnNjYWxlO1xuICAgICAgICBjb25zdCB4MCA9IHNjLnggLSB3UHggLyAyO1xuICAgICAgICBjb25zdCB5MCA9IHNjLnkgLSBoUHggLyAyO1xuXG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0hpdCA/ICdyZ2JhKDI0NCwgNjMsIDk0LCAwLjM1KScgOiAncmdiYSgzMCwgNDEsIDU5LCAwLjkyKSc7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzSGl0ID8gJyNmYjcxODUnIDogJyM2NDc0OGInO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgucm91bmRSZWN0KHgwLCB5MCwgd1B4LCBoUHgsIDUpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgLy8gU3VidGxlIENBRCBkaWFnb25hbCBoYXRjaFxuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5yb3VuZFJlY3QoeDAgKyAyLCB5MCArIDIsIHdQeCAtIDQsIGhQeCAtIDQsIDMpO1xuICAgICAgICBjdHguY2xpcCgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0hpdFxuICAgICAgICAgID8gJ3JnYmEoMjUxLCAxMTMsIDEzMywgMC4zNSknXG4gICAgICAgICAgOiAncmdiYSgyNDUsIDE1OCwgMTEsIDAuMTgpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgICAgZm9yIChsZXQgZCA9IC1oUHg7IGQgPCB3UHggKyBoUHg7IGQgKz0gMTApIHtcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgY3R4Lm1vdmVUbyh4MCArIGQsIHkwKTtcbiAgICAgICAgICBjdHgubGluZVRvKHgwICsgZCAtIGhQeCwgeTAgKyBoUHgpO1xuICAgICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgfVxuICAgICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICAgIC8vIENvcm5lciBib2x0c1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICAgICAgICBmb3IgKGNvbnN0IFtieCwgYnldIG9mIFtcbiAgICAgICAgICBbeDAgKyA2LCB5MCArIDZdLFxuICAgICAgICAgIFt4MCArIHdQeCAtIDYsIHkwICsgNl0sXG4gICAgICAgICAgW3gwICsgNiwgeTAgKyBoUHggLSA2XSxcbiAgICAgICAgICBbeDAgKyB3UHggLSA2LCB5MCArIGhQeCAtIDZdLFxuICAgICAgICBdKSB7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5hcmMoYngsIGJ5LCAxLjgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKG9icy5sYWJlbCkge1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2UyZThmMCc7XG4gICAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgICBjdHguZmlsbFRleHQob2JzLmxhYmVsLCBzYy54LCBzYy55KTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xhc2VycyhsYXNlcnM6IExhc2VyQmFycmllcltdLCB0aW1lU2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB7IGN0eCwgdnQgfSA9IHRoaXM7XG4gICAgZm9yIChjb25zdCBsYXNlciBvZiBsYXNlcnMpIHtcbiAgICAgIGNvbnN0IGxzID0gZXZhbHVhdGVMYXNlcihsYXNlciwgdGltZVNlYyk7XG4gICAgICBjb25zdCBzMCA9IHRoaXMud29ybGRUb1NjcmVlbihscy5vcmlnaW4pO1xuICAgICAgY29uc3QgczEgPSB0aGlzLndvcmxkVG9TY3JlZW4obHMuZW5kKTtcblxuICAgICAgY3R4LnNhdmUoKTtcblxuICAgICAgLy8gU3dlZXAgYXJjIHByZXZpZXdcbiAgICAgIGNvbnN0IHN3ZWVwUiA9IE1hdGgubWluKGxhc2VyLmxlbmd0aCAqIHZ0LnNjYWxlLCAxLjggKiB2dC5zY2FsZSk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDQsIDYzLCA5NCwgMC4xOCknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguc2V0TGluZURhc2goWzMsIDRdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoXG4gICAgICAgIHMwLngsXG4gICAgICAgIHMwLnksXG4gICAgICAgIHN3ZWVwUixcbiAgICAgICAgLShsYXNlci5iYXNlQW5nbGUgKyBsYXNlci5zd2VlcEFtcCksXG4gICAgICAgIC0obGFzZXIuYmFzZUFuZ2xlIC0gbGFzZXIuc3dlZXBBbXApLFxuICAgICAgKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAgIGlmIChscy5hY3RpdmUpIHtcbiAgICAgICAgLy8gT3V0ZXIgZ2xvdyBiZWFtXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NCwgNjMsIDk0LCAwLjI4KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxMTtcbiAgICAgICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oczAueCwgczAueSk7XG4gICAgICAgIGN0eC5saW5lVG8oczEueCwgczEueSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBNaWQgbGFzZXIgYmVhbVxuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTEsIDExMywgMTMzLCAwLjg1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSA0O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oczAueCwgczAueSk7XG4gICAgICAgIGN0eC5saW5lVG8oczEueCwgczEueSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBIb3Qgd2hpdGUgY29yZVxuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZjFmMic7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhzMC54LCBzMC55KTtcbiAgICAgICAgY3R4LmxpbmVUbyhzMS54LCBzMS55KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gSW5hY3RpdmUgLyBjaGFyZ2luZyB0ZWxlZ3JhcGggZGFzaGVkIGd1aWRlXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9XG4gICAgICAgICAgbHMuY2hhcmdpbmcgPiAwXG4gICAgICAgICAgICA/IGByZ2JhKDI1MSwgMTEzLCAxMzMsICR7MC4yNSArIGxzLmNoYXJnaW5nICogMC41NX0pYFxuICAgICAgICAgICAgOiAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjE4KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSBscy5jaGFyZ2luZyA+IDAgPyAyIDogMTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFs2LCA2XSk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhzMC54LCBzMC55KTtcbiAgICAgICAgY3R4LmxpbmVUbyhzMS54LCBzMS55KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgfVxuXG4gICAgICAvLyBFbWl0dGVyIGhvdXNpbmdcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzFlMjkzYic7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBscy5hY3RpdmUgPyAnI2Y0M2Y1ZScgOiAnIzY0NzQ4Yic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoczAueCwgczAueSwgOSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGxzLmFjdGl2ZSA/ICcjZmI3MTg1JyA6IGxzLmNoYXJnaW5nID4gMCA/ICcjZmJiZjI0JyA6ICcjNDc1NTY5JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoczAueCwgczAueSwgNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdUcmFpbCh0cmFpbDogVHJhaWxQb2ludFtdKTogdm9pZCB7XG4gICAgaWYgKHRyYWlsLmxlbmd0aCA8IDIpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCB9ID0gdGhpcztcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHRyYWlsLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gdHJhaWxbaSAtIDFdO1xuICAgICAgY29uc3QgYiA9IHRyYWlsW2ldO1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gYi5hZ2UgLyAyLjIpICogMC41NTtcbiAgICAgIGlmIChhbHBoYSA8PSAwLjAxKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHNhID0gdGhpcy53b3JsZFRvU2NyZWVuKGEpO1xuICAgICAgY29uc3Qgc2IgPSB0aGlzLndvcmxkVG9TY3JlZW4oYik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPVxuICAgICAgICBiLnN0cmVzcyA+IDAuNTVcbiAgICAgICAgICA/IGByZ2JhKDI0NSwgMTU4LCAxMSwgJHthbHBoYX0pYFxuICAgICAgICAgIDogYHJnYmEoMzQsIDIxMSwgMjM4LCAke2FscGhhfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oc2EueCwgc2EueSk7XG4gICAgICBjdHgubGluZVRvKHNiLngsIHNiLnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3V2F5cG9pbnRzKFxuICAgIHdheXBvaW50czogV2F5cG9pbnRbXSxcbiAgICBjbGVhcmVkSWRzOiBTZXQ8c3RyaW5nPixcbiAgICBhY3RpdmVJZHg6IG51bWJlcixcbiAgICBsb2NrUHJvZ3Jlc3M6IG51bWJlcixcbiAgICB0aW1lU2VjOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHsgY3R4LCB2dCB9ID0gdGhpcztcblxuICAgIHdheXBvaW50cy5mb3JFYWNoKCh3cCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBzYyA9IHRoaXMud29ybGRUb1NjcmVlbih7IHg6IHdwLngsIHk6IHdwLnkgfSk7XG4gICAgICBjb25zdCByUHggPSBNYXRoLm1heCgxMiwgd3AucmFkaXVzICogdnQuc2NhbGUpO1xuICAgICAgY29uc3QgaXNDbGVhcmVkID0gY2xlYXJlZElkcy5oYXMod3AuaWQpO1xuICAgICAgY29uc3QgaXNBY3RpdmUgPSBpZHggPT09IGFjdGl2ZUlkeCAmJiAhaXNDbGVhcmVkO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuXG4gICAgICBpZiAoaXNDbGVhcmVkKSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhzYy54LCBzYy55LCByUHggKiAwLjcyLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg1MiwgMjExLCAxNTMsIDAuMTYpJztcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjc1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBDaGVja21hcmtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzNGQzOTknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oc2MueCAtIDUsIHNjLnkpO1xuICAgICAgICBjdHgubGluZVRvKHNjLnggLSAxLCBzYy55ICsgNCk7XG4gICAgICAgIGN0eC5saW5lVG8oc2MueCArIDYsIHNjLnkgLSA0KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4odGltZVNlYyAqIDQuMiArIGlkeCkgKiAwLjA4O1xuICAgICAgICBjb25zdCByaW5nQ29sb3IgPSBpc0FjdGl2ZSA/ICcjMjJkM2VlJyA6ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuNDUpJztcblxuICAgICAgICAvLyBBY3RpdmUgb3V0ZXIgaGFsb1xuICAgICAgICBpZiAoaXNBY3RpdmUpIHtcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgY3R4LmFyYyhzYy54LCBzYy55LCByUHggKiAxLjM1ICogcHVsc2UsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgzNCwgMjExLCAyMzgsIDAuMjUpJztcbiAgICAgICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFRvbGVyYW5jZSBjaXJjbGVcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHNjLngsIHNjLnksIHJQeCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gaXNBY3RpdmVcbiAgICAgICAgICA/ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC4xMiknXG4gICAgICAgICAgOiAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjA2KSc7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHJpbmdDb2xvcjtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzQWN0aXZlID8gMiA6IDEuMztcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKGlzQWN0aXZlID8gW10gOiBbNCwgNF0pO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAgICAgLy8gQ3Jvc3NoYWlyIHRpY2tzXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHJpbmdDb2xvcjtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHNjLnggLSByUHggLSA1LCBzYy55KTtcbiAgICAgICAgY3R4LmxpbmVUbyhzYy54IC0gclB4ICsgNCwgc2MueSk7XG4gICAgICAgIGN0eC5tb3ZlVG8oc2MueCArIHJQeCAtIDQsIHNjLnkpO1xuICAgICAgICBjdHgubGluZVRvKHNjLnggKyByUHggKyA1LCBzYy55KTtcbiAgICAgICAgY3R4Lm1vdmVUbyhzYy54LCBzYy55IC0gclB4IC0gNSk7XG4gICAgICAgIGN0eC5saW5lVG8oc2MueCwgc2MueSAtIHJQeCArIDQpO1xuICAgICAgICBjdHgubW92ZVRvKHNjLngsIHNjLnkgKyByUHggLSA0KTtcbiAgICAgICAgY3R4LmxpbmVUbyhzYy54LCBzYy55ICsgclB4ICsgNSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBDZW50ZXIgdGFyZ2V0IGRvdFxuICAgICAgICBjdHguZmlsbFN0eWxlID0gaXNBY3RpdmUgPyAnIzY3ZThmOScgOiAnIzk0YTNiOCc7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhzYy54LCBzYy55LCAzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgICAgLy8gTG9jay1vbiByYWRpYWwgcHJvZ3Jlc3MgYXJjXG4gICAgICAgIGlmIChpc0FjdGl2ZSAmJiBsb2NrUHJvZ3Jlc3MgPiAwLjAxKSB7XG4gICAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzNGQzOTknO1xuICAgICAgICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5hcmMoXG4gICAgICAgICAgICBzYy54LFxuICAgICAgICAgICAgc2MueSxcbiAgICAgICAgICAgIHJQeCArIDQsXG4gICAgICAgICAgICAtTWF0aC5QSSAvIDIsXG4gICAgICAgICAgICAtTWF0aC5QSSAvIDIgKyBNYXRoLlBJICogMiAqIGxvY2tQcm9ncmVzcyxcbiAgICAgICAgICApO1xuICAgICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIENvb3JkaW5hdGUgY2FsbG91dCB0YWdcbiAgICAgICAgY29uc3QgY29vcmRUZXh0ID0gYCR7d3AubGFiZWx9ICgke3dwLngudG9GaXhlZCgxKX0sICR7d3AueS50b0ZpeGVkKDEpfSlgO1xuICAgICAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQoY29vcmRUZXh0KS53aWR0aCArIDEwO1xuICAgICAgICBjb25zdCB0eCA9IHNjLnggLSB0dyAvIDI7XG4gICAgICAgIGNvbnN0IHR5ID0gc2MueSAtIHJQeCAtIDI0O1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gaXNBY3RpdmVcbiAgICAgICAgICA/ICdyZ2JhKDgsIDIyLCAzNCwgMC44OCknXG4gICAgICAgICAgOiAncmdiYSgxNSwgMjMsIDQyLCAwLjcyKSc7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzQWN0aXZlXG4gICAgICAgICAgPyAncmdiYSgzNCwgMjExLCAyMzgsIDAuNjUpJ1xuICAgICAgICAgIDogJ3JnYmEoMTAwLCAxMTYsIDEzOSwgMC40NSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgucm91bmRSZWN0KHR4LCB0eSwgdHcsIDE3LCA0KTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0FjdGl2ZSA/ICcjZTBmMmZlJyA6ICcjOTRhM2I4JztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChjb29yZFRleHQsIHNjLngsIHR5ICsgOC41KTtcbiAgICAgIH1cblxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0lLVGFyZ2V0KFxuICAgIHRhcmdldDogVmVjMixcbiAgICB0aXA6IFZlYzIsXG4gICAgcmVhY2hhYmxlOiBib29sZWFuLFxuICAgIHRpbWVTZWM6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHggfSA9IHRoaXM7XG4gICAgY29uc3Qgc3QgPSB0aGlzLndvcmxkVG9TY3JlZW4odGFyZ2V0KTtcbiAgICBjb25zdCBzZSA9IHRoaXMud29ybGRUb1NjcmVlbih0aXApO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBEYXNoZWQgZ3VpZGFuY2UgbGluZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9IHJlYWNoYWJsZVxuICAgICAgPyAncmdiYSg0NSwgMjEyLCAxOTEsIDAuNDUpJ1xuICAgICAgOiAncmdiYSgyNDQsIDYzLCA5NCwgMC41KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhzZS54LCBzZS55KTtcbiAgICBjdHgubGluZVRvKHN0LngsIHN0LnkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gUm90YXRpbmcgZGlhbW9uZCByZXRpY2xlXG4gICAgY3R4LnRyYW5zbGF0ZShzdC54LCBzdC55KTtcbiAgICBjdHgucm90YXRlKHRpbWVTZWMgKiAxLjQpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHJlYWNoYWJsZSA/ICcjMmRkNGJmJyA6ICcjZmI3MTg1JztcbiAgICBjdHgubGluZVdpZHRoID0gMS44O1xuICAgIGN0eC5zdHJva2VSZWN0KC03LCAtNywgMTQsIDE0KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TGlua2FnZUFyY3MocG9zZTogQXJtUG9zZSwgYW5nbGVzOiBKb2ludEFuZ2xlcyk6IHZvaWQge1xuICAgIGNvbnN0IHsgY3R4LCB2dCB9ID0gdGhpcztcbiAgICBjb25zdCBhcmNTcGVjcyA9IFtcbiAgICAgIHtcbiAgICAgICAgam9pbnQ6IHBvc2Uuam9pbnRzWzBdLFxuICAgICAgICBzdGFydDogMCxcbiAgICAgICAgZGVsdGE6IGFuZ2xlcy50MSxcbiAgICAgICAgcmFkaXVzOiAxLjA1ICogdnQuc2NhbGUsXG4gICAgICAgIGNvbG9yOiAncmdiYSgzNCwgMjExLCAyMzgsIDAuNSknLFxuICAgICAgICBsYWJlbDogYCR7TWF0aC5yb3VuZChhbmdsZXMudDEgKiBSQUQyREVHKX1cdTAwQjBgLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgam9pbnQ6IHBvc2Uuam9pbnRzWzFdLFxuICAgICAgICBzdGFydDogcG9zZS53b3JsZEFuZ2xlc1swXSxcbiAgICAgICAgZGVsdGE6IGFuZ2xlcy50MixcbiAgICAgICAgcmFkaXVzOiAwLjg4ICogdnQuc2NhbGUsXG4gICAgICAgIGNvbG9yOiAncmdiYSg0NSwgMjEyLCAxOTEsIDAuNSknLFxuICAgICAgICBsYWJlbDogYCR7TWF0aC5yb3VuZChhbmdsZXMudDIgKiBSQUQyREVHKX1cdTAwQjBgLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgam9pbnQ6IHBvc2Uuam9pbnRzWzJdLFxuICAgICAgICBzdGFydDogcG9zZS53b3JsZEFuZ2xlc1sxXSxcbiAgICAgICAgZGVsdGE6IGFuZ2xlcy50MyxcbiAgICAgICAgcmFkaXVzOiAwLjcyICogdnQuc2NhbGUsXG4gICAgICAgIGNvbG9yOiAncmdiYSgyNDUsIDE1OCwgMTEsIDAuNTUpJyxcbiAgICAgICAgbGFiZWw6IGAke01hdGgucm91bmQoYW5nbGVzLnQzICogUkFEMkRFRyl9XHUwMEIwYCxcbiAgICAgIH0sXG4gICAgXTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChjb25zdCBzcGVjIG9mIGFyY1NwZWNzKSB7XG4gICAgICBpZiAoTWF0aC5hYnMoc3BlYy5kZWx0YSkgPCAwLjA0KSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHNjID0gdGhpcy53b3JsZFRvU2NyZWVuKHNwZWMuam9pbnQpO1xuICAgICAgY29uc3QgYTAgPSAtc3BlYy5zdGFydDtcbiAgICAgIGNvbnN0IGExID0gLShzcGVjLnN0YXJ0ICsgc3BlYy5kZWx0YSk7XG4gICAgICBjb25zdCBhbnRpY2xvY2t3aXNlID0gc3BlYy5kZWx0YSA+IDA7XG5cbiAgICAgIC8vIFJlZmVyZW5jZSBkYXNoZWQgcmF5XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzcGVjLmNvbG9yLnJlcGxhY2UoJzAuNScsICcwLjIyJykucmVwbGFjZSgnMC41NScsICcwLjIyJyk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbMywgM10pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhzYy54LCBzYy55KTtcbiAgICAgIGN0eC5saW5lVG8oXG4gICAgICAgIHNjLnggKyBNYXRoLmNvcyhhMCkgKiAoc3BlYy5yYWRpdXMgKyA2KSxcbiAgICAgICAgc2MueSArIE1hdGguc2luKGEwKSAqIChzcGVjLnJhZGl1cyArIDYpLFxuICAgICAgKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAgIC8vIEFuZ2xlIGFyY1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gc3BlYy5jb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzYy54LCBzYy55LCBzcGVjLnJhZGl1cywgYTAsIGExLCBhbnRpY2xvY2t3aXNlKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1JvYm90aWNBcm0oZGF0YTogUmVuZGVyRnJhbWVEYXRhKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHggfSA9IHRoaXM7XG4gICAgY29uc3QgeyBwb3NlLCBob3ZlcmVkSm9pbnQsIGRyYWdnaW5nSm9pbnQsIGxvY2tQcm9ncmVzcywgc2luZ3VsYXJpdHkgfSA9IGRhdGE7XG4gICAgY29uc3QgcHRzID0gcG9zZS5qb2ludHMubWFwKChwKSA9PiB0aGlzLndvcmxkVG9TY3JlZW4ocCkpO1xuXG4gICAgY29uc3QgbGlua0NvbG9ycyA9IFtcbiAgICAgIHsgZ2xvdzogJyMyMmQzZWUnLCBjb3JlOiAnI2NmZmFmZScsIHdpZHRoOiAxMiB9LCAvLyBMMSBDeWFuXG4gICAgICB7IGdsb3c6ICcjMmRkNGJmJywgY29yZTogJyNjY2ZiZjEnLCB3aWR0aDogMTAgfSwgLy8gTDIgVGVhbFxuICAgICAgeyBnbG93OiAnI2Y1OWUwYicsIGNvcmU6ICcjZmVmM2M3Jywgd2lkdGg6IDggfSwgIC8vIEwzIEFtYmVyXG4gICAgXTtcblxuICAgIC8vIERyYXcgZWFjaCBtZWNoYW5pY2FsIGxpbmtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3QgYSA9IHB0c1tpXTtcbiAgICAgIGNvbnN0IGIgPSBwdHNbaSArIDFdO1xuICAgICAgY29uc3Qgc3R5bGUgPSBsaW5rQ29sb3JzW2ldO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgLy8gU29mdCBvdXRlciBnbG93XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdHlsZS5nbG93O1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC4yMjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBzdHlsZS53aWR0aCArIDg7XG4gICAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGEueCwgYS55KTtcbiAgICAgIGN0eC5saW5lVG8oYi54LCBiLnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgICAgLy8gRGFyayBtZXRhbGxpYyBhcm0gY2hhc3Npc1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxZTI5M2InO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHN0eWxlLndpZHRoICsgMjtcbiAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgY3R4LmxpbmVUbyhiLngsIGIueSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIEdsb3dpbmcgc3RydWN0dXJhbCBlZGdlXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdHlsZS5nbG93O1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHN0eWxlLndpZHRoIC0gMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgY3R4LmxpbmVUbyhiLngsIGIueSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIElubmVyIGRhcmsgY2hhbm5lbFxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMwZjE3MmEnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDIsIHN0eWxlLndpZHRoIC0gNSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGEueCwgYS55KTtcbiAgICAgIGN0eC5saW5lVG8oYi54LCBiLnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBCcmlnaHQgb3B0aWNhbCBjb25kdWl0IGNlbnRlcmxpbmVcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0eWxlLmNvcmU7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhhLngsIGEueSk7XG4gICAgICBjdHgubGluZVRvKGIueCwgYi55KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IEJhc2UgUGVkZXN0YWwgYXQgKDAsMClcbiAgICBjb25zdCBiYXNlID0gcHRzWzBdO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzIyZDNlZSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhiYXNlLngsIGJhc2UueSwgMTYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC40KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhiYXNlLngsIGJhc2UueSwgMjEsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyMyMmQzZWUnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGJhc2UueCwgYmFzZS55LCA1LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gRHJhdyBKb2ludCBIdWJzIChKb2ludCAxID0gZWxib3csIEpvaW50IDIgPSB3cmlzdClcbiAgICBjb25zdCBodWJDb2xvcnMgPSBbJyMyMmQzZWUnLCAnIzJkZDRiZicsICcjZjU5ZTBiJ107XG4gICAgZm9yIChsZXQgaiA9IDE7IGogPD0gMjsgaisrKSB7XG4gICAgICBjb25zdCBwID0gcHRzW2pdO1xuICAgICAgY29uc3QgaXNIb3QgPSBzaW5ndWxhcml0eS5pc1dhcm5pbmcgJiYgc2luZ3VsYXJpdHkuaG90Sm9pbnRzLmluY2x1ZGVzKGopO1xuICAgICAgY29uc3QgaXNBY3RpdmUgPSBob3ZlcmVkSm9pbnQgPT09IGogfHwgZHJhZ2dpbmdKb2ludCA9PT0gajtcbiAgICAgIGNvbnN0IGNvbCA9IGlzSG90ID8gJyNmNDNmNWUnIDogaHViQ29sb3JzW2pdO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgaWYgKGlzQWN0aXZlKSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwLngsIHAueSwgMTgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC4xNiknO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2w7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCBqID09PSAxID8gMTEgOiA5LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBjb2w7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCAzLjYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIERyYXcgRW5kLUVmZmVjdG9yIFByZWNpc2lvbiBHcmlwcGVyIC8gUHJvYmUgYXQgcHRzWzNdXG4gICAgY29uc3QgdGlwID0gcHRzWzNdO1xuICAgIGNvbnN0IHRpcEFuZ2xlID0gLXBvc2Uud29ybGRBbmdsZXNbMl07XG4gICAgY29uc3QgamF3T3BlbiA9IDAuMzQgLSBsb2NrUHJvZ3Jlc3MgKiAwLjIyO1xuICAgIGNvbnN0IGlzVGlwQWN0aXZlID0gaG92ZXJlZEpvaW50ID09PSAzIHx8IGRyYWdnaW5nSm9pbnQgPT09IDM7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUodGlwLngsIHRpcC55KTtcbiAgICBjdHgucm90YXRlKHRpcEFuZ2xlKTtcblxuICAgIGlmIChpc1RpcEFjdGl2ZSkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCAxOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC4xOCknO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBHcmlwcGVyIGphd3NcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBsb2NrUHJvZ3Jlc3MgPiAwLjA1ID8gJyMzNGQzOTknIDogJyNmYmJmMjQnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjY7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIC00KTtcbiAgICBjdHgubGluZVRvKDEwLCAtNCAtIGphd09wZW4gKiAxNik7XG4gICAgY3R4LmxpbmVUbygxNiwgLTIgLSBqYXdPcGVuICogOCk7XG4gICAgY3R4Lm1vdmVUbygwLCA0KTtcbiAgICBjdHgubGluZVRvKDEwLCA0ICsgamF3T3BlbiAqIDE2KTtcbiAgICBjdHgubGluZVRvKDE2LCAyICsgamF3T3BlbiAqIDgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFByb2JlIGh1YlxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBmMTcyYSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gbG9ja1Byb2dyZXNzID4gMC4wNSA/ICcjMzRkMzk5JyA6ICcjZjU5ZTBiJztcbiAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIDcuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGxvY2tQcm9ncmVzcyA+IDAuMDUgPyAnIzM0ZDM5OScgOiAnI2ZlZjNjNyc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgMi44LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2luZ3VsYXJpdHlXYXJuaW5nKFxuICAgIHBvc2U6IEFybVBvc2UsXG4gICAgc2luZzogU2luZ3VsYXJpdHlJbmZvLFxuICAgIHRpbWVTZWM6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHggfSA9IHRoaXM7XG4gICAgY29uc3QgcHVsc2UgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRpbWVTZWMgKiAxMCk7XG4gICAgY29uc3QgY29sb3IgPSBzaW5nLmlzQ3JpdGljYWxcbiAgICAgID8gYHJnYmEoMjQ0LCA2MywgOTQsICR7MC40NSArIDAuNCAqIHB1bHNlfSlgXG4gICAgICA6IGByZ2JhKDI0NSwgMTU4LCAxMSwgJHswLjQgKyAwLjM1ICogcHVsc2V9KWA7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgaklkeCBvZiBzaW5nLmhvdEpvaW50cykge1xuICAgICAgY29uc3QgcCA9IHRoaXMud29ybGRUb1NjcmVlbihwb3NlLmpvaW50c1tqSWR4XSk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCAxNiArIHB1bHNlICogMTAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBTbWFsbCBmbG9hdGluZyB3YXJuaW5nIHRhZyBuZWFyIHRpcFxuICAgIGNvbnN0IHRpcCA9IHRoaXMud29ybGRUb1NjcmVlbihwb3NlLmVuZEVmZmVjdG9yKTtcbiAgICBjb25zdCBsYWJlbCA9IHNpbmcuaXNDcml0aWNhbCA/ICdTSU5HVUxBUklUWSBMT0NLJyA6ICdTSU5HVUxBUklUWSBaT05FJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dChsYWJlbCkud2lkdGggKyAxNDtcbiAgICBjb25zdCBieCA9IE1hdGgubWF4KDEyLCBNYXRoLm1pbih0aGlzLnZ0LndpZHRoIC0gdHcgLSAxMiwgdGlwLnggLSB0dyAvIDIpKTtcbiAgICBjb25zdCBieSA9IE1hdGgubWF4KDYwLCB0aXAueSArIDIwKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBzaW5nLmlzQ3JpdGljYWxcbiAgICAgID8gJ3JnYmEoMTM2LCAxOSwgNTUsIDAuOTIpJ1xuICAgICAgOiAncmdiYSgxMjAsIDUzLCAxNSwgMC45MiknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHNpbmcuaXNDcml0aWNhbCA/ICcjZmI3MTg1JyA6ICcjZmJiZjI0JztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KGJ4LCBieSwgdHcsIDE4LCA0KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmJlYic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQobGFiZWwsIGJ4ICsgdHcgLyAyLCBieSArIDkpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYXJ0aWNsZXMocGFydGljbGVzOiBTcGFya1BhcnRpY2xlW10pOiB2b2lkIHtcbiAgICBjb25zdCB7IGN0eCB9ID0gdGhpcztcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgcCBvZiBwYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy53b3JsZFRvU2NyZWVuKHsgeDogcC54LCB5OiBwLnkgfSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzcC54LCBzcC55LCBwLnNpemUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHR5cGUgeyBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdzZXJ2b19yZWFjaF9zdHVkaW9fc2F2ZV92MSc7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICB1bmxvY2tlZExldmVsOiAxLFxuICBzdGFyc0J5TGV2ZWw6IHt9LFxuICBiZXN0U2NvcmVCeUxldmVsOiB7fSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgc2hvd0VudmVsb3BlOiBmYWxzZSxcbiAgbXV0ZWQ6IGZhbHNlLFxufTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdHVkaW9TYXZlKCk6IFByb21pc2U8U2F2ZURhdGE+IHtcbiAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+IHwgbnVsbD4oU0FWRV9LRVksIG51bGwpO1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgIHJldHVybiBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgfVxuXG4gIGNvbnN0IHN0YXJzQnlMZXZlbDogUmVjb3JkPG51bWJlciwgbnVtYmVyPiA9IHt9O1xuICBpZiAocmF3LnN0YXJzQnlMZXZlbCAmJiB0eXBlb2YgcmF3LnN0YXJzQnlMZXZlbCA9PT0gJ29iamVjdCcpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhyYXcuc3RhcnNCeUxldmVsKSkge1xuICAgICAgY29uc3QgaWQgPSBOdW1iZXIoayk7XG4gICAgICBpZiAoTnVtYmVyLmlzRmluaXRlKGlkKSAmJiBOdW1iZXIuaXNGaW5pdGUodikpIHtcbiAgICAgICAgc3RhcnNCeUxldmVsW2lkXSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDMsIE1hdGgucm91bmQoTnVtYmVyKHYpKSkpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGJlc3RTY29yZUJ5TGV2ZWw6IFJlY29yZDxudW1iZXIsIG51bWJlcj4gPSB7fTtcbiAgaWYgKHJhdy5iZXN0U2NvcmVCeUxldmVsICYmIHR5cGVvZiByYXcuYmVzdFNjb3JlQnlMZXZlbCA9PT0gJ29iamVjdCcpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhyYXcuYmVzdFNjb3JlQnlMZXZlbCkpIHtcbiAgICAgIGNvbnN0IGlkID0gTnVtYmVyKGspO1xuICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZShpZCkgJiYgTnVtYmVyLmlzRmluaXRlKHYpKSB7XG4gICAgICAgIGJlc3RTY29yZUJ5TGV2ZWxbaWRdID0gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZChOdW1iZXIodikpKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgdW5sb2NrZWRMZXZlbDpcbiAgICAgIE51bWJlci5pc0Zpbml0ZShyYXcudW5sb2NrZWRMZXZlbCkgJiYgKHJhdy51bmxvY2tlZExldmVsIGFzIG51bWJlcikgPj0gMVxuICAgICAgICA/IE1hdGgubWluKDYsIE1hdGgucm91bmQocmF3LnVubG9ja2VkTGV2ZWwgYXMgbnVtYmVyKSlcbiAgICAgICAgOiAxLFxuICAgIHN0YXJzQnlMZXZlbCxcbiAgICBiZXN0U2NvcmVCeUxldmVsLFxuICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShyYXcuc2VlbkNvbmNlcHRzKVxuICAgICAgPyByYXcuc2VlbkNvbmNlcHRzLmZpbHRlcigocyk6IHMgaXMgc3RyaW5nID0+IHR5cGVvZiBzID09PSAnc3RyaW5nJylcbiAgICAgIDogW10sXG4gICAgc2hvd0VudmVsb3BlOiB0eXBlb2YgcmF3LnNob3dFbnZlbG9wZSA9PT0gJ2Jvb2xlYW4nID8gcmF3LnNob3dFbnZlbG9wZSA6IGZhbHNlLFxuICAgIG11dGVkOiB0eXBlb2YgcmF3Lm11dGVkID09PSAnYm9vbGVhbicgPyByYXcubXV0ZWQgOiBmYWxzZSxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RTdHVkaW9TYXZlKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgZGF0YSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBiaW5kU3R1ZGlvQXV0b1NhdmUoZ2V0U25hcHNob3Q6ICgpID0+IFNhdmVEYXRhKTogKCkgPT4gdm9pZCB7XG4gIHJldHVybiByZWdpc3RlckF1dG9TYXZlKCgpID0+IGdldFNuYXBzaG90KCksIHtcbiAgICBpbnRlcnZhbE1zOiAxMjAwMCxcbiAgICBrZXk6IFNBVkVfS0VZLFxuICB9KTtcbn1cbiIsICJpbXBvcnQgeyBTdHVkaW9BdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ09OQ0VQVF9PUkRFUiwgQ09OQ0VQVFMgfSBmcm9tICcuL2NvbmNlcHRzJztcbmltcG9ydCB7XG4gIGFuZ2xlRGlmZixcbiAgY2hlY2tBcm1Db2xsaXNpb25zLFxuICBjbGFtcCxcbiAgY29tcHV0ZUZLLFxuICBjb21wdXRlU2luZ3VsYXJpdHksXG4gIERFRzJSQUQsXG4gIGRpc3QsXG4gIFJBRDJERUcsXG4gIHNvbHZlSUszTGluayxcbiAgd3JhcEFuZ2xlLFxufSBmcm9tICcuL2tpbmVtYXRpY3MnO1xuaW1wb3J0IHsgTEVWRUxTIH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHsgQ2FkUmVuZGVyZXIsIHR5cGUgU3BhcmtQYXJ0aWNsZSwgdHlwZSBUcmFpbFBvaW50IH0gZnJvbSAnLi9yZW5kZXJlcic7XG5pbXBvcnQgeyBiaW5kU3R1ZGlvQXV0b1NhdmUsIERFRkFVTFRfU0FWRSwgbG9hZFN0dWRpb1NhdmUsIHBlcnNpc3RTdHVkaW9TYXZlIH0gZnJvbSAnLi9zdG9yYWdlJztcbmltcG9ydCB0eXBlIHtcbiAgQ29udHJvbE1vZGUsXG4gIEdhbWVIYW5kbGUsXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBKb2ludEFuZ2xlcyxcbiAgTGV2ZWxEZWYsXG4gIFNhdmVEYXRhLFxuICBWZWMyLFxufSBmcm9tICcuL3R5cGVzJztcblxuY2xhc3MgU2Vydm9SZWFjaFN0dWRpbyB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSByZW5kZXJlcjogQ2FkUmVuZGVyZXI7XG4gIHByaXZhdGUgYXVkaW86IFN0dWRpb0F1ZGlvO1xuICBwcml2YXRlIHNhdmU6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG5cbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxldmVsSW5kZXggPSAwO1xuICBwcml2YXRlIGxldmVsOiBMZXZlbERlZiA9IExFVkVMU1swXTtcblxuICAvLyBLaW5lbWF0aWNzIHN0YXRlXG4gIHByaXZhdGUgYW5nbGVzOiBKb2ludEFuZ2xlcyA9IHsgdDE6IDAuMywgdDI6IDAuNSwgdDM6IC0wLjI1IH07XG4gIHByaXZhdGUgdGFyZ2V0QW5nbGVzOiBKb2ludEFuZ2xlcyA9IHsgdDE6IDAuMywgdDI6IDAuNSwgdDM6IC0wLjI1IH07XG4gIHByaXZhdGUgbGFzdFNhZmVBbmdsZXM6IEpvaW50QW5nbGVzID0geyB0MTogMC4zLCB0MjogMC41LCB0MzogLTAuMjUgfTtcbiAgcHJpdmF0ZSBwcmV2VmVsOiBKb2ludEFuZ2xlcyA9IHsgdDE6IDAsIHQyOiAwLCB0MzogMCB9O1xuXG4gIHByaXZhdGUgbW9kZTogQ29udHJvbE1vZGUgPSAnZmsnO1xuICBwcml2YXRlIGVsYm93VXAgPSB0cnVlO1xuICBwcml2YXRlIGlrVGFyZ2V0OiBWZWMyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaWtSZWFjaGFibGUgPSB0cnVlO1xuICBwcml2YXRlIHNob3dFbnZlbG9wZSA9IGZhbHNlO1xuXG4gIC8vIFByb2dyZXNzaW9uICYgZ2FtZXBsYXkgbWV0cmljc1xuICBwcml2YXRlIGNsZWFyZWRJZHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBsb2NrUHJvZ3Jlc3MgPSAwO1xuICBwcml2YXRlIGJhdHRlcnkgPSAxMDA7XG4gIHByaXZhdGUgdGltZVNlYyA9IDA7XG4gIHByaXZhdGUgY29sbGlzaW9ucyA9IDA7XG4gIHByaXZhdGUgc2luZ3VsYXJpdHlTZWMgPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBjb2xsaXNpb25GbGFzaCA9IDA7XG4gIHByaXZhdGUgY29sbGlzaW9uU291cmNlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNvbGxpc2lvbkNvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSB3YXJuaW5nU291bmRDb29sZG93biA9IDA7XG5cbiAgLy8gVmlzdWFsIGVmZmVjdHNcbiAgcHJpdmF0ZSB0cmFpbDogVHJhaWxQb2ludFtdID0gW107XG4gIHByaXZhdGUgcGFydGljbGVzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBhbmltVGltZSA9IDA7XG4gIHByaXZhdGUgbGFzdEZyYW1lTXMgPSAwO1xuICBwcml2YXRlIHJhZklkID0gMDtcblxuICAvLyBQb2ludGVyIGludGVyYWN0aW9uXG4gIHByaXZhdGUgZHJhZ2dpbmdKb2ludCA9IC0xOyAvLyAxPWVsYm93LCAyPXdyaXN0LCAzPXRpcCwgMTA9aWtUYXJnZXRcbiAgcHJpdmF0ZSBob3ZlcmVkSm9pbnQgPSAtMTtcblxuICAvLyBUdXRvcmlhbCAmIENvbmNlcHQgcG9wLXVwc1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDA7XG4gIHByaXZhdGUgdHV0b3JpYWxNb3ZlZEpvaW50ID0gZmFsc2U7XG4gIHByaXZhdGUgYWN0aXZlQ29uY2VwdElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjb25jZXB0UXVldWU6IHN0cmluZ1tdID0gW107XG4gIHByaXZhdGUgaXNHbG9zc2FyeU1vZGUgPSBmYWxzZTtcblxuICAvLyBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIGVsSHVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sYXllcicpITtcbiAgcHJpdmF0ZSBlbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZWxUaXRsZUxldmVscyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1sZXZlbC1zdHJpcCcpITtcbiAgcHJpdmF0ZSBlbEh1ZExldmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sZXZlbCcpITtcbiAgcHJpdmF0ZSBlbEh1ZFN1YiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3ViJykhO1xuICBwcml2YXRlIGVsSHVkVGFyZ2V0cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGFyZ2V0cycpITtcbiAgcHJpdmF0ZSBlbEh1ZEJhdEZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhdC1maWxsJykhO1xuICBwcml2YXRlIGVsSHVkQmF0UGN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iYXQtcGN0JykhO1xuICBwcml2YXRlIGVsSHVkVGltZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGltZScpITtcbiAgcHJpdmF0ZSBlbEJ0bkVudmVsb3BlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1lbnZlbG9wZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQnRuQ29uY2VwdHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHRzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5SZXNldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZWxCdG5Nb2RlRksgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1vZGUtZmsnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bk1vZGVJSyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbW9kZS1paycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsSUtMb2NrTm90ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpay1sb2NrLW5vdGUnKSE7XG4gIHByaXZhdGUgZWxGS1BhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZrLXBhbmVsJykhO1xuICBwcml2YXRlIGVsSUtQYW5lbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpay1wYW5lbCcpITtcbiAgcHJpdmF0ZSBlbEJ0bkVsYm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1lbGJvdy10b2dnbGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbElLSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpay1oaW50LWNvcHknKSE7XG4gIHByaXZhdGUgZWxJS1NvbHZlZEFuZ2xlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpay1zb2x2ZWQtYW5nbGVzJykhO1xuXG4gIHByaXZhdGUgZWxTbGlkZXJUMSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItdDEnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGVsU2xpZGVyVDIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLXQyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBlbFNsaWRlclQzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci10MycpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxWYWxUMSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtdDEnKSE7XG4gIHByaXZhdGUgZWxWYWxUMiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtdDInKSE7XG4gIHByaXZhdGUgZWxWYWxUMyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtdDMnKSE7XG5cbiAgcHJpdmF0ZSBlbFRlbGVUaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGVsZS10aXAnKSE7XG4gIHByaXZhdGUgZWxUZWxlVGFyZ2V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RlbGUtdGFyZ2V0JykhO1xuICBwcml2YXRlIGVsU3RhdHVzU3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdHVzLXN0cmlwJykhO1xuXG4gIHByaXZhdGUgZWxUdXRCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFubmVyJykhO1xuICBwcml2YXRlIGVsVHV0VGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1zdGVwLXRhZycpITtcbiAgcHJpdmF0ZSBlbFR1dFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtdGV4dCcpITtcblxuICBwcml2YXRlIGVsQ29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSE7XG4gIHByaXZhdGUgZWxDb25jZXB0VGFicyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRhYnMnKSE7XG4gIHByaXZhdGUgZWxDb25jZXB0QmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1iYWRnZScpITtcbiAgcHJpdmF0ZSBlbENvbmNlcHRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRpdGxlJykhO1xuICBwcml2YXRlIGVsQ29uY2VwdFN1bW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1zdW1tYXJ5JykhO1xuICBwcml2YXRlIGVsQ29uY2VwdFBsYWluID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtcGxhaW4nKSE7XG4gIHByaXZhdGUgZWxDb25jZXB0Rm9ybXVsYSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWZvcm11bGEnKSE7XG4gIHByaXZhdGUgZWxDb25jZXB0UmVhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXJlYWx3b3JsZCcpITtcbiAgcHJpdmF0ZSBlbENvbmNlcHRUaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXAnKSE7XG4gIHByaXZhdGUgZWxCdG5Db25jZXB0Q2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVsUmVzdWx0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LW1vZGFsJykhO1xuICBwcml2YXRlIGVsUmVzQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLWJhZGdlJykhO1xuICBwcml2YXRlIGVsUmVzVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLXRpdGxlJykhO1xuICBwcml2YXRlIGVsUmVzU3RhcnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLXN0YXJzJykhO1xuICBwcml2YXRlIGVsUmVzQ29udGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtY29udGV4dCcpITtcbiAgcHJpdmF0ZSBlbFJlc0JhdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtYmF0JykhO1xuICBwcml2YXRlIGVsUmVzVGltZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtdGltZScpITtcbiAgcHJpdmF0ZSBlbFJlc1Njb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1zY29yZScpITtcbiAgcHJpdmF0ZSBlbFJlc1RpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtdGlwJykhO1xuICBwcml2YXRlIGVsQnRuUmVzUmVwbGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXMtcmVwbGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5SZXNOZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXMtbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZWxEb2NrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnRyb2wtZG9jaycpITtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYWQtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBDYWRSZW5kZXJlcih0aGlzLmNhbnZhcyk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBTdHVkaW9BdWRpbyhmYWxzZSk7XG5cbiAgICB0aGlzLmJpbmRVSSgpO1xuICAgIHRoaXMuYmluZENhbnZhc1BvaW50ZXIoKTtcbiAgICB0aGlzLmJpbmRLZXlib2FyZCgpO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuXG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuYm9vdHN0cmFwKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfVxuICAgIHRoaXMuc2F2ZSA9IGF3YWl0IGxvYWRTdHVkaW9TYXZlKCk7XG4gICAgdGhpcy5hdWRpby5zZXRNdXRlZCh0aGlzLnNhdmUubXV0ZWQpO1xuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIHRoaXMucmVuZGVyVGl0bGVMZXZlbFN0cmlwKCk7XG5cbiAgICBiaW5kU3R1ZGlvQXV0b1NhdmUoKCkgPT4gKHsgLi4udGhpcy5zYXZlIH0pKTtcblxuICAgIC8vIEFkanVzdCB0b3VjaC1mcmllbmRseSBjb3B5IG9uIGNvYXJzZSBwb2ludGVyc1xuICAgIGlmICh3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMpIHtcbiAgICAgIHRoaXMuZWxJS0hpbnQudGV4dENvbnRlbnQgPVxuICAgICAgICAnVGFwIG9yIGRyYWcgYW55d2hlcmUgb24gdGhlIGdyaWQgdG8gZ3VpZGUgdGhlIHByb2JlIHRvIGV4YWN0ICh4LCB5KSBjb29yZGluYXRlcy4nO1xuICAgIH1cblxuICAgIHRoaXMubGFzdEZyYW1lTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICB0aGlzLmxvb3AodGhpcy5sYXN0RnJhbWVNcyk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3QgaCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICBjb25zdCBpc1BvcnRyYWl0UGhvbmUgPSB3IDw9IDY4MCAmJiBoID4gdztcbiAgICBjb25zdCBpc1Nob3J0TGFuZHNjYXBlID0gaCA8PSA0NTAgJiYgdyA+IGg7XG5cbiAgICBsZXQgaW5zZXRzID0geyBsZWZ0OiAxNiwgdG9wOiA2NCwgcmlnaHQ6IDE2LCBib3R0b206IDE2IH07XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAndGl0bGUnKSB7XG4gICAgICBpZiAoaXNQb3J0cmFpdFBob25lKSB7XG4gICAgICAgIGluc2V0cyA9IHsgbGVmdDogMTAsIHRvcDogMTE2LCByaWdodDogMTAsIGJvdHRvbTogTWF0aC5yb3VuZChoICogMC4zNikgfTtcbiAgICAgIH0gZWxzZSBpZiAoaXNTaG9ydExhbmRzY2FwZSkge1xuICAgICAgICBpbnNldHMgPSB7IGxlZnQ6IDEyLCB0b3A6IDQ2LCByaWdodDogMjQ0LCBib3R0b206IDEwIH07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBkb2NrVyA9IHRoaXMuZWxEb2NrLm9mZnNldFdpZHRoIHx8ICh3IDw9IDkyMCA/IDIzNCA6IDI2OCk7XG4gICAgICAgIGluc2V0cyA9IHsgbGVmdDogMTgsIHRvcDogNjgsIHJpZ2h0OiBkb2NrVyArIDI0LCBib3R0b206IDE4IH07XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJlci5yZXNpemUodywgaCwgaW5zZXRzKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFVJKCk6IHZvaWQge1xuICAgIGNvbnN0IHVubG9jayA9ICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIH07XG5cbiAgICB0aGlzLmVsQnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuc3RhcnRMZXZlbChNYXRoLm1pbih0aGlzLnNhdmUudW5sb2NrZWRMZXZlbCwgTEVWRUxTLmxlbmd0aCkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0bkVudmVsb3BlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnNob3dFbnZlbG9wZSA9ICF0aGlzLnNob3dFbnZlbG9wZTtcbiAgICAgIHRoaXMuc2F2ZS5zaG93RW52ZWxvcGUgPSB0aGlzLnNob3dFbnZlbG9wZTtcbiAgICAgIHRoaXMuZWxCdG5FbnZlbG9wZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aGlzLnNob3dFbnZlbG9wZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuQ29uY2VwdHMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuUmVzZXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuc3RhcnRMZXZlbCh0aGlzLmxldmVsLmlkLCB0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zYXZlLm11dGVkID0gbXV0ZWQ7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICAgIHZvaWQgcGVyc2lzdFN0dWRpb1NhdmUodGhpcy5zYXZlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5Nb2RlRksuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuc2V0TW9kZSgnZmsnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5Nb2RlSUsuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIGlmICghdGhpcy5sZXZlbC5hbGxvd0lLKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2lrX3NuYXAnKTtcbiAgICAgIHRoaXMuc2V0TW9kZSgnaWsnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5FbGJvdy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy50b2dnbGVFbGJvdygpO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgb25TbGlkZXIgPSAoam9pbnQ6ICd0MScgfCAndDInIHwgJ3QzJywgaW5wdXQ6IEhUTUxJbnB1dEVsZW1lbnQpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgaWYgKHRoaXMubW9kZSAhPT0gJ2ZrJykgdGhpcy5zZXRNb2RlKCdmaycpO1xuICAgICAgY29uc3QgZGVnID0gTnVtYmVyKGlucHV0LnZhbHVlKTtcbiAgICAgIHRoaXMudGFyZ2V0QW5nbGVzW2pvaW50XSA9IGRlZyAqIERFRzJSQUQ7XG4gICAgICB0aGlzLm9uTWFudWFsSm9pbnRJbnB1dCgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdzZXJ2b190aWNrJywgeyB2b2x1bWU6IDAuMjUsIGppdHRlcjogMC4wOCwgbWluR2FwTXM6IDc1IH0pO1xuICAgIH07XG5cbiAgICB0aGlzLmVsU2xpZGVyVDEuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiBvblNsaWRlcigndDEnLCB0aGlzLmVsU2xpZGVyVDEpKTtcbiAgICB0aGlzLmVsU2xpZGVyVDIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiBvblNsaWRlcigndDInLCB0aGlzLmVsU2xpZGVyVDIpKTtcbiAgICB0aGlzLmVsU2xpZGVyVDMuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiBvblNsaWRlcigndDMnLCB0aGlzLmVsU2xpZGVyVDMpKTtcblxuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcubnVkZ2UtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHVubG9jaygpO1xuICAgICAgICBpZiAodGhpcy5tb2RlICE9PSAnZmsnKSB0aGlzLnNldE1vZGUoJ2ZrJyk7XG4gICAgICAgIGNvbnN0IGpvaW50ID0gYnRuLmRhdGFzZXQuam9pbnQgYXMgJ3QxJyB8ICd0MicgfCAndDMnO1xuICAgICAgICBjb25zdCBkZWx0YSA9IE51bWJlcihidG4uZGF0YXNldC5kZWx0YSB8fCAwKTtcbiAgICAgICAgY29uc3QgY3VyRGVnID0gTWF0aC5yb3VuZCh0aGlzLnRhcmdldEFuZ2xlc1tqb2ludF0gKiBSQUQyREVHKTtcbiAgICAgICAgY29uc3QgbGltaXQgPSBqb2ludCA9PT0gJ3QxJyA/IDE4MCA6IDE2NTtcbiAgICAgICAgY29uc3QgbmV4dERlZyA9IGNsYW1wKGN1ckRlZyArIGRlbHRhLCAtbGltaXQsIGxpbWl0KTtcbiAgICAgICAgdGhpcy50YXJnZXRBbmdsZXNbam9pbnRdID0gbmV4dERlZyAqIERFRzJSQUQ7XG4gICAgICAgIHRoaXMuc3luY1NsaWRlcnNGcm9tVGFyZ2V0cygpO1xuICAgICAgICB0aGlzLm9uTWFudWFsSm9pbnRJbnB1dCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NlcnZvX3RpY2snLCB7IHZvbHVtZTogMC4zMiB9KTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0bkNvbmNlcHRDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5kaXNtaXNzQ29uY2VwdCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0blJlc1JlcGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5lbFJlc3VsdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zdGFydExldmVsKHRoaXMubGV2ZWwuaWQsIHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0blJlc05leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuZWxSZXN1bHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICB0aGlzLnN0YXJ0TGV2ZWwodGhpcy5sZXZlbC5pZCwgdHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBuZXh0SWQgPSB0aGlzLmxldmVsLmlkIDwgTEVWRUxTLmxlbmd0aCA/IHRoaXMubGV2ZWwuaWQgKyAxIDogMTtcbiAgICAgICAgdGhpcy5zdGFydExldmVsKG5leHRJZCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRDYW52YXNQb2ludGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGdldExvY2FsUG9zID0gKGU6IFBvaW50ZXJFdmVudCk6IFZlYzIgPT4ge1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgcmV0dXJuIHsgeDogZS5jbGllbnRYIC0gcmVjdC5sZWZ0LCB5OiBlLmNsaWVudFkgLSByZWN0LnRvcCB9O1xuICAgIH07XG5cbiAgICBjb25zdCBoaXRUZXN0Sm9pbnQgPSAoc3A6IFZlYzIpOiBudW1iZXIgPT4ge1xuICAgICAgY29uc3QgcG9zZSA9IGNvbXB1dGVGSyh0aGlzLmxldmVsLmFybSwgdGhpcy5hbmdsZXMpO1xuICAgICAgY29uc3QgaGl0UmFkaXVzID0gMjY7XG4gICAgICAvLyBDaGVjayB0aXAsIHdyaXN0LCBlbGJvdyBpbiByZXZlcnNlIG9yZGVyIChvdXRlcm1vc3QgZmlyc3QpXG4gICAgICBmb3IgKGxldCBqID0gMzsgaiA+PSAxOyBqLS0pIHtcbiAgICAgICAgY29uc3QganAgPSB0aGlzLnJlbmRlcmVyLndvcmxkVG9TY3JlZW4ocG9zZS5qb2ludHNbal0pO1xuICAgICAgICBpZiAoTWF0aC5oeXBvdChzcC54IC0ganAueCwgc3AueSAtIGpwLnkpIDw9IGhpdFJhZGl1cykge1xuICAgICAgICAgIHJldHVybiBqO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICByZXR1cm4gLTE7XG4gICAgfTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hY3RpdmVDb25jZXB0SWQpIHJldHVybjtcblxuICAgICAgY29uc3Qgc3AgPSBnZXRMb2NhbFBvcyhlKTtcbiAgICAgIGNvbnN0IHdwID0gdGhpcy5yZW5kZXJlci5zY3JlZW5Ub1dvcmxkKHNwLngsIHNwLnkpO1xuXG4gICAgICBpZiAodGhpcy5tb2RlID09PSAnaWsnKSB7XG4gICAgICAgIHRoaXMuZHJhZ2dpbmdKb2ludCA9IDEwO1xuICAgICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICAgIHRoaXMuc2V0SUtUYXJnZXQod3AueCwgd3AueSk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnaWtfc25hcCcsIHsgdm9sdW1lOiAwLjM1LCBtaW5HYXBNczogMTIwIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgaiA9IGhpdFRlc3RKb2ludChzcCk7XG4gICAgICAgIGlmIChqID49IDEpIHtcbiAgICAgICAgICB0aGlzLmRyYWdnaW5nSm9pbnQgPSBqO1xuICAgICAgICAgIHRoaXMuY2FudmFzLnNldFBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NlcnZvX3RpY2snLCB7IHZvbHVtZTogMC4zIH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZUNvbmNlcHRJZCkgcmV0dXJuO1xuICAgICAgY29uc3Qgc3AgPSBnZXRMb2NhbFBvcyhlKTtcbiAgICAgIGNvbnN0IHdwID0gdGhpcy5yZW5kZXJlci5zY3JlZW5Ub1dvcmxkKHNwLngsIHNwLnkpO1xuXG4gICAgICBpZiAodGhpcy5kcmFnZ2luZ0pvaW50ID09PSAtMSkge1xuICAgICAgICB0aGlzLmhvdmVyZWRKb2ludCA9IHRoaXMubW9kZSA9PT0gJ2ZrJyA/IGhpdFRlc3RKb2ludChzcCkgOiAtMTtcbiAgICAgICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID1cbiAgICAgICAgICB0aGlzLm1vZGUgPT09ICdpaydcbiAgICAgICAgICAgID8gJ2Nyb3NzaGFpcidcbiAgICAgICAgICAgIDogdGhpcy5ob3ZlcmVkSm9pbnQgPj0gMVxuICAgICAgICAgICAgICA/ICdncmFiJ1xuICAgICAgICAgICAgICA6ICdkZWZhdWx0JztcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5kcmFnZ2luZ0pvaW50ID09PSAxMCAmJiB0aGlzLm1vZGUgPT09ICdpaycpIHtcbiAgICAgICAgdGhpcy5zZXRJS1RhcmdldCh3cC54LCB3cC55KTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5kcmFnZ2luZ0pvaW50ID49IDEgJiYgdGhpcy5kcmFnZ2luZ0pvaW50IDw9IDMpIHtcbiAgICAgICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID0gJ2dyYWJiaW5nJztcbiAgICAgICAgY29uc3QgcG9zZSA9IGNvbXB1dGVGSyh0aGlzLmxldmVsLmFybSwgdGhpcy50YXJnZXRBbmdsZXMpO1xuICAgICAgICBjb25zdCBwYXJlbnRJZHggPSB0aGlzLmRyYWdnaW5nSm9pbnQgLSAxO1xuICAgICAgICBjb25zdCBwYXJlbnQgPSBwb3NlLmpvaW50c1twYXJlbnRJZHhdO1xuICAgICAgICBjb25zdCBkZXNpcmVkV29ybGRBbmdsZSA9IE1hdGguYXRhbjIod3AueSAtIHBhcmVudC55LCB3cC54IC0gcGFyZW50LngpO1xuXG4gICAgICAgIGlmICh0aGlzLmRyYWdnaW5nSm9pbnQgPT09IDEpIHtcbiAgICAgICAgICB0aGlzLnRhcmdldEFuZ2xlcy50MSA9IHdyYXBBbmdsZShkZXNpcmVkV29ybGRBbmdsZSk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5kcmFnZ2luZ0pvaW50ID09PSAyKSB7XG4gICAgICAgICAgY29uc3QgcmVsID0gd3JhcEFuZ2xlKGRlc2lyZWRXb3JsZEFuZ2xlIC0gdGhpcy50YXJnZXRBbmdsZXMudDEpO1xuICAgICAgICAgIHRoaXMudGFyZ2V0QW5nbGVzLnQyID0gY2xhbXAocmVsLCAtMTY1ICogREVHMlJBRCwgMTY1ICogREVHMlJBRCk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5kcmFnZ2luZ0pvaW50ID09PSAzKSB7XG4gICAgICAgICAgY29uc3QgcmVsID0gd3JhcEFuZ2xlKFxuICAgICAgICAgICAgZGVzaXJlZFdvcmxkQW5nbGUgLSAodGhpcy50YXJnZXRBbmdsZXMudDEgKyB0aGlzLnRhcmdldEFuZ2xlcy50MiksXG4gICAgICAgICAgKTtcbiAgICAgICAgICB0aGlzLnRhcmdldEFuZ2xlcy50MyA9IGNsYW1wKHJlbCwgLTE2NSAqIERFRzJSQUQsIDE2NSAqIERFRzJSQUQpO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5zeW5jU2xpZGVyc0Zyb21UYXJnZXRzKCk7XG4gICAgICAgIHRoaXMub25NYW51YWxKb2ludElucHV0KCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnc2Vydm9fdGljaycsIHsgdm9sdW1lOiAwLjIsIGppdHRlcjogMC4wOCwgbWluR2FwTXM6IDgwIH0pO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgY29uc3QgZW5kRHJhZyA9ICgpID0+IHtcbiAgICAgIHRoaXMuZHJhZ2dpbmdKb2ludCA9IC0xO1xuICAgICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID0gdGhpcy5tb2RlID09PSAnaWsnID8gJ2Nyb3NzaGFpcicgOiAnZGVmYXVsdCc7XG4gICAgfTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGVuZERyYWcpO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBlbmREcmFnKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEtleWJvYXJkKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgdGhpcy5zdGFydExldmVsKE1hdGgubWluKHRoaXMuc2F2ZS51bmxvY2tlZExldmVsLCBMRVZFTFMubGVuZ3RoKSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuYWN0aXZlQ29uY2VwdElkICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJ0VzY2FwZScgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmRpc21pc3NDb25jZXB0KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgY29uc3Qgc3RlcFJhZCA9IDQgKiBERUcyUkFEO1xuICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ2ZrJykge1xuICAgICAgICAgIHRoaXMudGFyZ2V0QW5nbGVzLnQxID0gd3JhcEFuZ2xlKHRoaXMudGFyZ2V0QW5nbGVzLnQxICsgc3RlcFJhZCk7XG4gICAgICAgICAgdGhpcy5zeW5jU2xpZGVyc0Zyb21UYXJnZXRzKCk7XG4gICAgICAgICAgdGhpcy5vbk1hbnVhbEpvaW50SW5wdXQoKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmlrVGFyZ2V0KSB7XG4gICAgICAgICAgdGhpcy5zZXRJS1RhcmdldCh0aGlzLmlrVGFyZ2V0LnggLSAwLjM1LCB0aGlzLmlrVGFyZ2V0LnkpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZS5rZXkgPT09ICdkJyB8fCBlLmtleSA9PT0gJ0QnKSB7XG4gICAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdmaycpIHtcbiAgICAgICAgICB0aGlzLnRhcmdldEFuZ2xlcy50MSA9IHdyYXBBbmdsZSh0aGlzLnRhcmdldEFuZ2xlcy50MSAtIHN0ZXBSYWQpO1xuICAgICAgICAgIHRoaXMuc3luY1NsaWRlcnNGcm9tVGFyZ2V0cygpO1xuICAgICAgICAgIHRoaXMub25NYW51YWxKb2ludElucHV0KCk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5pa1RhcmdldCkge1xuICAgICAgICAgIHRoaXMuc2V0SUtUYXJnZXQodGhpcy5pa1RhcmdldC54ICsgMC4zNSwgdGhpcy5pa1RhcmdldC55KTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAndycgfHwgZS5rZXkgPT09ICdXJykge1xuICAgICAgICBpZiAodGhpcy5tb2RlID09PSAnZmsnKSB7XG4gICAgICAgICAgdGhpcy50YXJnZXRBbmdsZXMudDIgPSBjbGFtcCh0aGlzLnRhcmdldEFuZ2xlcy50MiArIHN0ZXBSYWQsIC0xNjUgKiBERUcyUkFELCAxNjUgKiBERUcyUkFEKTtcbiAgICAgICAgICB0aGlzLnN5bmNTbGlkZXJzRnJvbVRhcmdldHMoKTtcbiAgICAgICAgICB0aGlzLm9uTWFudWFsSm9pbnRJbnB1dCgpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuaWtUYXJnZXQpIHtcbiAgICAgICAgICB0aGlzLnNldElLVGFyZ2V0KHRoaXMuaWtUYXJnZXQueCwgdGhpcy5pa1RhcmdldC55ICsgMC4zNSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd0Rvd24nIHx8IGUua2V5ID09PSAncycgfHwgZS5rZXkgPT09ICdTJykge1xuICAgICAgICBpZiAodGhpcy5tb2RlID09PSAnZmsnKSB7XG4gICAgICAgICAgdGhpcy50YXJnZXRBbmdsZXMudDIgPSBjbGFtcCh0aGlzLnRhcmdldEFuZ2xlcy50MiAtIHN0ZXBSYWQsIC0xNjUgKiBERUcyUkFELCAxNjUgKiBERUcyUkFEKTtcbiAgICAgICAgICB0aGlzLnN5bmNTbGlkZXJzRnJvbVRhcmdldHMoKTtcbiAgICAgICAgICB0aGlzLm9uTWFudWFsSm9pbnRJbnB1dCgpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuaWtUYXJnZXQpIHtcbiAgICAgICAgICB0aGlzLnNldElLVGFyZ2V0KHRoaXMuaWtUYXJnZXQueCwgdGhpcy5pa1RhcmdldC55IC0gMC4zNSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdxJyB8fCBlLmtleSA9PT0gJ1EnKSB7XG4gICAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdmaycpIHtcbiAgICAgICAgICB0aGlzLnRhcmdldEFuZ2xlcy50MyA9IGNsYW1wKHRoaXMudGFyZ2V0QW5nbGVzLnQzICsgc3RlcFJhZCwgLTE2NSAqIERFRzJSQUQsIDE2NSAqIERFRzJSQUQpO1xuICAgICAgICAgIHRoaXMuc3luY1NsaWRlcnNGcm9tVGFyZ2V0cygpO1xuICAgICAgICAgIHRoaXMub25NYW51YWxKb2ludElucHV0KCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdlJyB8fCBlLmtleSA9PT0gJ0UnKSB7XG4gICAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdpaycpIHtcbiAgICAgICAgICB0aGlzLnRvZ2dsZUVsYm93KCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy50YXJnZXRBbmdsZXMudDMgPSBjbGFtcCh0aGlzLnRhcmdldEFuZ2xlcy50MyAtIHN0ZXBSYWQsIC0xNjUgKiBERUcyUkFELCAxNjUgKiBERUcyUkFEKTtcbiAgICAgICAgICB0aGlzLnN5bmNTbGlkZXJzRnJvbVRhcmdldHMoKTtcbiAgICAgICAgICB0aGlzLm9uTWFudWFsSm9pbnRJbnB1dCgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNob3dFbnZlbG9wZSA9ICF0aGlzLnNob3dFbnZlbG9wZTtcbiAgICAgICAgdGhpcy5lbEJ0bkVudmVsb3BlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMuc2hvd0VudmVsb3BlKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdyJyB8fCBlLmtleSA9PT0gJ1InKSB7XG4gICAgICAgIHRoaXMuc3RhcnRMZXZlbCh0aGlzLmxldmVsLmlkLCB0cnVlKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIHRoaXMuc2F2ZS5tdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZCA9IHBhZHNbMF07XG4gICAgaWYgKCFwYWQgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZUNvbmNlcHRJZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgZGVhZCA9IDAuMjtcbiAgICBjb25zdCBseCA9IE1hdGguYWJzKHBhZC5heGVzWzBdIHx8IDApID4gZGVhZCA/IHBhZC5heGVzWzBdIDogMDtcbiAgICBjb25zdCBseSA9IE1hdGguYWJzKHBhZC5heGVzWzFdIHx8IDApID4gZGVhZCA/IHBhZC5heGVzWzFdIDogMDtcbiAgICBjb25zdCByeCA9IE1hdGguYWJzKHBhZC5heGVzWzJdIHx8IDApID4gZGVhZCA/IHBhZC5heGVzWzJdIDogMDtcblxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdmaycpIHtcbiAgICAgIGlmIChseCB8fCBseSB8fCByeCkge1xuICAgICAgICB0aGlzLnRhcmdldEFuZ2xlcy50MSA9IHdyYXBBbmdsZSh0aGlzLnRhcmdldEFuZ2xlcy50MSAtIGx4ICogMS40ICogZHQpO1xuICAgICAgICB0aGlzLnRhcmdldEFuZ2xlcy50MiA9IGNsYW1wKFxuICAgICAgICAgIHRoaXMudGFyZ2V0QW5nbGVzLnQyIC0gbHkgKiAxLjYgKiBkdCxcbiAgICAgICAgICAtMTY1ICogREVHMlJBRCxcbiAgICAgICAgICAxNjUgKiBERUcyUkFELFxuICAgICAgICApO1xuICAgICAgICB0aGlzLnRhcmdldEFuZ2xlcy50MyA9IGNsYW1wKFxuICAgICAgICAgIHRoaXMudGFyZ2V0QW5nbGVzLnQzIC0gcnggKiAxLjggKiBkdCxcbiAgICAgICAgICAtMTY1ICogREVHMlJBRCxcbiAgICAgICAgICAxNjUgKiBERUcyUkFELFxuICAgICAgICApO1xuICAgICAgICB0aGlzLnN5bmNTbGlkZXJzRnJvbVRhcmdldHMoKTtcbiAgICAgICAgdGhpcy5vbk1hbnVhbEpvaW50SW5wdXQoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuaWtUYXJnZXQgJiYgKGx4IHx8IGx5KSkge1xuICAgICAgdGhpcy5zZXRJS1RhcmdldCh0aGlzLmlrVGFyZ2V0LnggKyBseCAqIDQuNSAqIGR0LCB0aGlzLmlrVGFyZ2V0LnkgLSBseSAqIDQuNSAqIGR0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlTGV2ZWxTdHJpcCgpOiB2b2lkIHtcbiAgICB0aGlzLmVsVGl0bGVMZXZlbHMuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBsdmwgb2YgTEVWRUxTKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2x2bC1jaGlwJztcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gbHZsLmlkIDw9IHRoaXMuc2F2ZS51bmxvY2tlZExldmVsO1xuICAgICAgYnRuLmRpc2FibGVkID0gIXVubG9ja2VkO1xuICAgICAgY29uc3Qgc3RhcnMgPSB0aGlzLnNhdmUuc3RhcnNCeUxldmVsW2x2bC5pZF0gfHwgMDtcbiAgICAgIGNvbnN0IHN0YXJTdHIgPSB1bmxvY2tlZCA/ICdcdTI2MDUnLnJlcGVhdChzdGFycykgKyAnXHUyNjA2Jy5yZXBlYXQoMyAtIHN0YXJzKSA6ICdcdUQ4M0RcdUREMTInO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3Bhbj5MJHtsdmwuaWR9PC9zcGFuPjxzcGFuIGNsYXNzPVwibHZsLXN0YXJzXCI+JHtzdGFyU3RyfTwvc3Bhbj5gO1xuICAgICAgYnRuLnRpdGxlID0gYCR7bHZsLnRpdGxlfTogJHtsdmwuc3VidGl0bGV9YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgICAgdGhpcy5zdGFydExldmVsKGx2bC5pZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZWxUaXRsZUxldmVscy5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGFydExldmVsKGxldmVsSWQ6IG51bWJlciwgc2tpcENvbmNlcHRQb3B1cHMgPSBmYWxzZSk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IGNsYW1wKGxldmVsSWQgLSAxLCAwLCBMRVZFTFMubGVuZ3RoIC0gMSk7XG4gICAgdGhpcy5sZXZlbEluZGV4ID0gaWR4O1xuICAgIHRoaXMubGV2ZWwgPSBMRVZFTFNbaWR4XTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuXG4gICAgY29uc3QgW2QxLCBkMiwgZDNdID0gdGhpcy5sZXZlbC5pbml0aWFsQW5nbGVzRGVnO1xuICAgIHRoaXMuYW5nbGVzID0geyB0MTogZDEgKiBERUcyUkFELCB0MjogZDIgKiBERUcyUkFELCB0MzogZDMgKiBERUcyUkFEIH07XG4gICAgdGhpcy50YXJnZXRBbmdsZXMgPSB7IC4uLnRoaXMuYW5nbGVzIH07XG4gICAgdGhpcy5sYXN0U2FmZUFuZ2xlcyA9IHsgLi4udGhpcy5hbmdsZXMgfTtcbiAgICB0aGlzLnByZXZWZWwgPSB7IHQxOiAwLCB0MjogMCwgdDM6IDAgfTtcblxuICAgIHRoaXMuY2xlYXJlZElkcy5jbGVhcigpO1xuICAgIHRoaXMubG9ja1Byb2dyZXNzID0gMDtcbiAgICB0aGlzLmJhdHRlcnkgPSAxMDA7XG4gICAgdGhpcy50aW1lU2VjID0gMDtcbiAgICB0aGlzLmNvbGxpc2lvbnMgPSAwO1xuICAgIHRoaXMuc2luZ3VsYXJpdHlTZWMgPSAwO1xuICAgIHRoaXMuY29sbGlzaW9uRmxhc2ggPSAwO1xuICAgIHRoaXMuY29sbGlzaW9uU291cmNlSWQgPSBudWxsO1xuICAgIHRoaXMuY29sbGlzaW9uQ29vbGRvd24gPSAwO1xuICAgIHRoaXMudHJhaWwgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuZWxib3dVcCA9IHRydWU7XG5cbiAgICB0aGlzLnNob3dFbnZlbG9wZSA9IHRoaXMubGV2ZWwuZGVmYXVsdFNob3dFbnZlbG9wZSB8fCB0aGlzLnNhdmUuc2hvd0VudmVsb3BlO1xuICAgIHRoaXMuZWxCdG5FbnZlbG9wZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aGlzLnNob3dFbnZlbG9wZSk7XG5cbiAgICB0aGlzLmVsQnRuTW9kZUlLLmRpc2FibGVkID0gIXRoaXMubGV2ZWwuYWxsb3dJSztcbiAgICB0aGlzLmVsSUtMb2NrTm90ZS50ZXh0Q29udGVudCA9IHRoaXMubGV2ZWwuYWxsb3dJSyA/ICdVbmxvY2tlZCcgOiAnSUsgTHYuNCsnO1xuICAgIHRoaXMuZWxJS0xvY2tOb3RlLnN0eWxlLmNvbG9yID0gdGhpcy5sZXZlbC5hbGxvd0lLID8gJyMyZGQ0YmYnIDogJyM2NDc0OGInO1xuXG4gICAgdGhpcy5zZXRNb2RlKHRoaXMubGV2ZWwuZGVmYXVsdE1vZGUpO1xuICAgIHRoaXMuc3luY1NsaWRlcnNGcm9tVGFyZ2V0cygpO1xuXG4gICAgLy8gVUkgdmlzaWJpbGl0eVxuICAgIHRoaXMuZWxUaXRsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsUmVzdWx0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbEh1ZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIC8vIFR1dG9yaWFsIHNldHVwIGZvciBMZXZlbCAxXG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgIHRoaXMudHV0b3JpYWxNb3ZlZEpvaW50ID0gZmFsc2U7XG4gICAgdGhpcy51cGRhdGVUdXRvcmlhbEJhbm5lcigpO1xuXG4gICAgLy8gQXV0by10cmlnZ2VyIHVuc2VlbiBjb25jZXB0cyBvbiBMZXZlbHMgMisgKExldmVsIDEgbGV0cyB0aGUgaW50ZXJhY3RpdmUgdHV0b3JpYWwgbGVhZCBmaXJzdClcbiAgICB0aGlzLmNvbmNlcHRRdWV1ZSA9IFtdO1xuICAgIGlmICghc2tpcENvbmNlcHRQb3B1cHMgJiYgIXRoaXMubGV2ZWwuaGFzVHV0b3JpYWwpIHtcbiAgICAgIGZvciAoY29uc3QgY2lkIG9mIHRoaXMubGV2ZWwuaW50cm9Db25jZXB0cykge1xuICAgICAgICBpZiAoIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoY2lkKSkge1xuICAgICAgICAgIHRoaXMuY29uY2VwdFF1ZXVlLnB1c2goY2lkKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKHRoaXMuY29uY2VwdFF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdGhpcy5zaG93TmV4dFF1ZXVlZENvbmNlcHQoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgIHRoaXMudXBkYXRlSFVEKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0TW9kZShtb2RlOiBDb250cm9sTW9kZSk6IHZvaWQge1xuICAgIGlmIChtb2RlID09PSAnaWsnICYmICF0aGlzLmxldmVsLmFsbG93SUspIHJldHVybjtcbiAgICB0aGlzLm1vZGUgPSBtb2RlO1xuICAgIHRoaXMuZWxCdG5Nb2RlRksuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgbW9kZSA9PT0gJ2ZrJyk7XG4gICAgdGhpcy5lbEJ0bk1vZGVJSy5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBtb2RlID09PSAnaWsnKTtcbiAgICB0aGlzLmVsRktQYW5lbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBtb2RlID09PSAnaWsnKTtcbiAgICB0aGlzLmVsSUtQYW5lbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBtb2RlICE9PSAnaWsnKTtcblxuICAgIGlmIChtb2RlID09PSAnaWsnKSB7XG4gICAgICBjb25zdCBwb3NlID0gY29tcHV0ZUZLKHRoaXMubGV2ZWwuYXJtLCB0aGlzLmFuZ2xlcyk7XG4gICAgICB0aGlzLmlrVGFyZ2V0ID0geyAuLi5wb3NlLmVuZEVmZmVjdG9yIH07XG4gICAgICB0aGlzLmlrUmVhY2hhYmxlID0gdHJ1ZTtcbiAgICAgIHRoaXMuZWxCdG5FbGJvdy50ZXh0Q29udGVudCA9IHRoaXMuZWxib3dVcFxuICAgICAgICA/ICdQb3N0dXJlOiBFbGJvdy1VcCAoRSknXG4gICAgICAgIDogJ1Bvc3R1cmU6IEVsYm93LURvd24gKEUpJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZUVsYm93KCk6IHZvaWQge1xuICAgIHRoaXMuZWxib3dVcCA9ICF0aGlzLmVsYm93VXA7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdpa19zbmFwJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgdGhpcy5lbEJ0bkVsYm93LnRleHRDb250ZW50ID0gdGhpcy5lbGJvd1VwXG4gICAgICA/ICdQb3N0dXJlOiBFbGJvdy1VcCAoRSknXG4gICAgICA6ICdQb3N0dXJlOiBFbGJvdy1Eb3duIChFKSc7XG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ2lrJyAmJiB0aGlzLmlrVGFyZ2V0KSB7XG4gICAgICB0aGlzLnNldElLVGFyZ2V0KHRoaXMuaWtUYXJnZXQueCwgdGhpcy5pa1RhcmdldC55KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0SUtUYXJnZXQoeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmlrVGFyZ2V0ID0geyB4LCB5IH07XG4gICAgY29uc3Qgc29sID0gc29sdmVJSzNMaW5rKHRoaXMubGV2ZWwuYXJtLCB0aGlzLmlrVGFyZ2V0LCB0aGlzLmVsYm93VXApO1xuICAgIHRoaXMuaWtSZWFjaGFibGUgPSBzb2wucmVhY2hhYmxlO1xuICAgIHRoaXMudGFyZ2V0QW5nbGVzID0geyAuLi5zb2wuYW5nbGVzIH07XG4gICAgdGhpcy5zeW5jU2xpZGVyc0Zyb21UYXJnZXRzKCk7XG4gIH1cblxuICBwcml2YXRlIG9uTWFudWFsSm9pbnRJbnB1dCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5sZXZlbC5oYXNUdXRvcmlhbCAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCAmJiAhdGhpcy50dXRvcmlhbE1vdmVkSm9pbnQpIHtcbiAgICAgIGNvbnN0IFtkMSwgZDIsIGQzXSA9IHRoaXMubGV2ZWwuaW5pdGlhbEFuZ2xlc0RlZztcbiAgICAgIGNvbnN0IG1vdmVkID1cbiAgICAgICAgTWF0aC5hYnModGhpcy50YXJnZXRBbmdsZXMudDEgKiBSQUQyREVHIC0gZDEpID49IDYgfHxcbiAgICAgICAgTWF0aC5hYnModGhpcy50YXJnZXRBbmdsZXMudDIgKiBSQUQyREVHIC0gZDIpID49IDYgfHxcbiAgICAgICAgTWF0aC5hYnModGhpcy50YXJnZXRBbmdsZXMudDMgKiBSQUQyREVHIC0gZDMpID49IDY7XG4gICAgICBpZiAobW92ZWQpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbE1vdmVkSm9pbnQgPSB0cnVlO1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDE7XG4gICAgICAgIHRoaXMudXBkYXRlVHV0b3JpYWxCYW5uZXIoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVR1dG9yaWFsQmFubmVyKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sZXZlbC5oYXNUdXRvcmlhbCB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmVsVHV0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuZWxUdXRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwKSB7XG4gICAgICB0aGlzLmVsVHV0VGFnLnRleHRDb250ZW50ID0gJ0dVSURFRCBUVVRPUklBTCBcdTAwQjcgU1RFUCAxIE9GIDMnO1xuICAgICAgdGhpcy5lbFR1dFRleHQudGV4dENvbnRlbnQgPVxuICAgICAgICAnTW92ZSBcdTAzQjgxLCBcdTAzQjgyLCBvciBcdTAzQjgzIHNsaWRlcnMgXHUyMDE0IG9yIGRyYWcgYW55IGdsb3dpbmcgam9pbnQgaHViIG9uIHRoZSBncmlkIFx1MjAxNCB0byBzdGVlciB5b3VyIDMtRE9GIHJvYm90aWMgYXJtLic7XG4gICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgdGhpcy5lbFR1dFRhZy50ZXh0Q29udGVudCA9ICdHVUlERUQgVFVUT1JJQUwgXHUwMEI3IFNURVAgMiBPRiAzJztcbiAgICAgIHRoaXMuZWxUdXRUZXh0LnRleHRDb250ZW50ID1cbiAgICAgICAgJ0d1aWRlIHRoZSBncmlwcGVyIHRpcCBvbnRvIGdsb3dpbmcgdGFyZ2V0IFBULUEgKDUuNSwgNC41KSBhbmQgaG9sZCBzdGVhZHkgdG8gbG9jayBvbiEnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsVHV0VGFnLnRleHRDb250ZW50ID0gJ0dVSURFRCBUVVRPUklBTCBcdTAwQjcgU1RFUCAzIE9GIDMnO1xuICAgICAgdGhpcy5lbFR1dFRleHQudGV4dENvbnRlbnQgPVxuICAgICAgICAnVGFyZ2V0IFBULUEgbG9ja2VkISBOb3cgc21vb3RobHkgcmVhY2ggUFQtQiAoLTMuNSwgNS41KSB3aGlsZSBrZWVwaW5nIHlvdXIgYmF0dGVyeSBtZXRlciBncmVlbi4nO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd05leHRRdWV1ZWRDb25jZXB0KCk6IHZvaWQge1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLmNvbmNlcHRRdWV1ZS5zaGlmdCgpO1xuICAgIGlmICghbmV4dCkge1xuICAgICAgdGhpcy5hY3RpdmVDb25jZXB0SWQgPSBudWxsO1xuICAgICAgdGhpcy5lbENvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5pc0dsb3NzYXJ5TW9kZSA9IGZhbHNlO1xuICAgIHRoaXMuc2hvd0NvbmNlcHQobmV4dCwgZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5pc0dsb3NzYXJ5TW9kZSA9IHRydWU7XG4gICAgY29uc3QgZGVmYXVsdElkID0gdGhpcy5sZXZlbC5pbnRyb0NvbmNlcHRzWzBdIHx8ICdkb2YnO1xuICAgIHRoaXMuc2hvd0NvbmNlcHQoZGVmYXVsdElkLCB0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0NvbmNlcHQoaWQ6IHN0cmluZywgc2hvd1RhYnM6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBjYXJkID0gQ09OQ0VQVFNbaWRdO1xuICAgIGlmICghY2FyZCkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdElkID0gaWQ7XG4gICAgaWYgKCF0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGlkKSkge1xuICAgICAgdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5wdXNoKGlkKTtcbiAgICAgIHZvaWQgcGVyc2lzdFN0dWRpb1NhdmUodGhpcy5zYXZlKTtcbiAgICB9XG5cbiAgICB0aGlzLmVsQ29uY2VwdFRhYnMuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNob3dUYWJzKTtcbiAgICBpZiAoc2hvd1RhYnMpIHtcbiAgICAgIHRoaXMuZWxDb25jZXB0VGFicy5pbm5lckhUTUwgPSAnJztcbiAgICAgIGZvciAoY29uc3QgY2lkIG9mIENPTkNFUFRfT1JERVIpIHtcbiAgICAgICAgY29uc3QgYyA9IENPTkNFUFRTW2NpZF07XG4gICAgICAgIGNvbnN0IHRhYiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICB0YWIudHlwZSA9ICdidXR0b24nO1xuICAgICAgICB0YWIuY2xhc3NOYW1lID0gYGNvbmNlcHQtdGFiJHtjaWQgPT09IGlkID8gJyBhY3RpdmUnIDogJyd9YDtcbiAgICAgICAgdGFiLnRleHRDb250ZW50ID0gYy5iYWRnZTtcbiAgICAgICAgdGFiLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgICAgICB0aGlzLnNob3dDb25jZXB0KGNpZCwgdHJ1ZSk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmVsQ29uY2VwdFRhYnMuYXBwZW5kQ2hpbGQodGFiKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmVsQ29uY2VwdEJhZGdlLnRleHRDb250ZW50ID0gY2FyZC5iYWRnZTtcbiAgICB0aGlzLmVsQ29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gY2FyZC50aXRsZTtcbiAgICB0aGlzLmVsQ29uY2VwdFN1bW1hcnkudGV4dENvbnRlbnQgPSBjYXJkLnN1bW1hcnk7XG4gICAgdGhpcy5lbENvbmNlcHRQbGFpbi50ZXh0Q29udGVudCA9IGNhcmQucGxhaW5MYW5ndWFnZTtcbiAgICB0aGlzLmVsQ29uY2VwdEZvcm11bGEudGV4dENvbnRlbnQgPSBjYXJkLmZvcm11bGFIaW50O1xuICAgIHRoaXMuZWxDb25jZXB0UmVhbC5pbm5lckhUTUwgPSBgPHN0cm9uZz5SZWFsLVdvcmxkIEVuZ2luZWVyaW5nOjwvc3Ryb25nPiAke2NhcmQucmVhbFdvcmxkfWA7XG4gICAgdGhpcy5lbENvbmNlcHRUaXAuaW5uZXJIVE1MID0gYDxzdHJvbmc+VHJ5IFRoaXM6PC9zdHJvbmc+ICR7Y2FyZC50cnlUaXB9YDtcbiAgICB0aGlzLmVsQnRuQ29uY2VwdENsb3NlLnRleHRDb250ZW50ID0gc2hvd1RhYnNcbiAgICAgID8gJ0JBQ0sgVE8gU1RVRElPJ1xuICAgICAgOiB0aGlzLmNvbmNlcHRRdWV1ZS5sZW5ndGggPiAwXG4gICAgICAgID8gJ05FWFQgQ09OQ0VQVCdcbiAgICAgICAgOiAnR09UIElUJztcblxuICAgIHRoaXMuZWxDb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgZGlzbWlzc0NvbmNlcHQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZUNvbmNlcHRJZCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLmlzR2xvc3NhcnlNb2RlKSB7XG4gICAgICB0aGlzLmFjdGl2ZUNvbmNlcHRJZCA9IG51bGw7XG4gICAgICB0aGlzLmVsQ29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnNob3dOZXh0UXVldWVkQ29uY2VwdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jU2xpZGVyc0Zyb21UYXJnZXRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGQxID0gTWF0aC5yb3VuZCh0aGlzLnRhcmdldEFuZ2xlcy50MSAqIFJBRDJERUcpO1xuICAgIGNvbnN0IGQyID0gTWF0aC5yb3VuZCh0aGlzLnRhcmdldEFuZ2xlcy50MiAqIFJBRDJERUcpO1xuICAgIGNvbnN0IGQzID0gTWF0aC5yb3VuZCh0aGlzLnRhcmdldEFuZ2xlcy50MyAqIFJBRDJERUcpO1xuICAgIHRoaXMuZWxTbGlkZXJUMS52YWx1ZSA9IFN0cmluZyhkMSk7XG4gICAgdGhpcy5lbFNsaWRlclQyLnZhbHVlID0gU3RyaW5nKGQyKTtcbiAgICB0aGlzLmVsU2xpZGVyVDMudmFsdWUgPSBTdHJpbmcoZDMpO1xuICAgIHRoaXMuZWxWYWxUMS50ZXh0Q29udGVudCA9IGAke2QxfVx1MDBCMGA7XG4gICAgdGhpcy5lbFZhbFQyLnRleHRDb250ZW50ID0gYCR7ZDJ9XHUwMEIwYDtcbiAgICB0aGlzLmVsVmFsVDMudGV4dENvbnRlbnQgPSBgJHtkM31cdTAwQjBgO1xuICAgIHRoaXMuZWxJS1NvbHZlZEFuZ2xlcy50ZXh0Q29udGVudCA9IGBcdTAzQjgxICR7ZDF9XHUwMEIwIFx1MDBCNyBcdTAzQjgyICR7ZDJ9XHUwMEIwIFx1MDBCNyBcdTAzQjgzICR7ZDN9XHUwMEIwYDtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICBjb25zdCBtID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5lbEJ0bk11dGUudGV4dENvbnRlbnQgPSBtID8gJ0F1ZGlvOiBPRkYnIDogJ0F1ZGlvOiBPTic7XG4gICAgdGhpcy5lbEJ0bk11dGUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgIW0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBhcnRpY2xlcyh3b3JsZFBvczogVmVjMiwgY29sb3I6IHN0cmluZywgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjQ7XG4gICAgICBjb25zdCBzcGQgPSAxLjIgKyBNYXRoLnJhbmRvbSgpICogMi42O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IHdvcmxkUG9zLngsXG4gICAgICAgIHk6IHdvcmxkUG9zLnksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGEpICogc3BkLFxuICAgICAgICBsaWZlOiAwLjU1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIG1heExpZmU6IDAuOSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNpemU6IDIuMiArIE1hdGgucmFuZG9tKCkgKiAyLjIsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldEFjdGl2ZVdheXBvaW50SW5kZXgoKTogbnVtYmVyIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMubGV2ZWwud2F5cG9pbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoIXRoaXMuY2xlYXJlZElkcy5oYXModGhpcy5sZXZlbC53YXlwb2ludHNbaV0uaWQpKSByZXR1cm4gaTtcbiAgICB9XG4gICAgcmV0dXJuIC0xO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCBkdCkpO1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gY2xhbXBlZER0O1xuXG4gICAgLy8gVGl0bGUgc2NyZWVuIGxpdmUgQ0FEIGFuaW1hdGlvblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgY29uc3QgdCA9IHRoaXMuYW5pbVRpbWU7XG4gICAgICBjb25zdCB0YXJnZXQ6IFZlYzIgPSB7XG4gICAgICAgIHg6IE1hdGguY29zKHQgKiAwLjU1KSAqIDUuNiArIE1hdGguc2luKHQgKiAxLjEpICogMS40LFxuICAgICAgICB5OiBNYXRoLnNpbih0ICogMC43MikgKiA1LjIsXG4gICAgICB9O1xuICAgICAgY29uc3Qgc29sID0gc29sdmVJSzNMaW5rKExFVkVMU1swXS5hcm0sIHRhcmdldCwgdHJ1ZSk7XG4gICAgICB0aGlzLmFuZ2xlcy50MSA9IHdyYXBBbmdsZSh0aGlzLmFuZ2xlcy50MSArIGFuZ2xlRGlmZihzb2wuYW5nbGVzLnQxLCB0aGlzLmFuZ2xlcy50MSkgKiBjbGFtcGVkRHQgKiAzLjUpO1xuICAgICAgdGhpcy5hbmdsZXMudDIgPSB3cmFwQW5nbGUodGhpcy5hbmdsZXMudDIgKyBhbmdsZURpZmYoc29sLmFuZ2xlcy50MiwgdGhpcy5hbmdsZXMudDIpICogY2xhbXBlZER0ICogMy41KTtcbiAgICAgIHRoaXMuYW5nbGVzLnQzID0gd3JhcEFuZ2xlKHRoaXMuYW5nbGVzLnQzICsgYW5nbGVEaWZmKHNvbC5hbmdsZXMudDMsIHRoaXMuYW5nbGVzLnQzKSAqIGNsYW1wZWREdCAqIDMuNSk7XG4gICAgICBjb25zdCBwb3NlID0gY29tcHV0ZUZLKExFVkVMU1swXS5hcm0sIHRoaXMuYW5nbGVzKTtcbiAgICAgIHRoaXMudHJhaWwucHVzaCh7IHg6IHBvc2UuZW5kRWZmZWN0b3IueCwgeTogcG9zZS5lbmRFZmZlY3Rvci55LCBhZ2U6IDAsIHN0cmVzczogMCB9KTtcbiAgICAgIHRoaXMudXBkYXRlRWZmZWN0cyhjbGFtcGVkRHQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuYWN0aXZlQ29uY2VwdElkKSB7XG4gICAgICB0aGlzLnVwZGF0ZUVmZmVjdHMoY2xhbXBlZER0KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnBvbGxHYW1lcGFkKGNsYW1wZWREdCk7XG4gICAgdGhpcy50aW1lU2VjICs9IGNsYW1wZWREdDtcbiAgICBpZiAodGhpcy5jb2xsaXNpb25Db29sZG93biA+IDApIHRoaXMuY29sbGlzaW9uQ29vbGRvd24gLT0gY2xhbXBlZER0O1xuICAgIGlmICh0aGlzLndhcm5pbmdTb3VuZENvb2xkb3duID4gMCkgdGhpcy53YXJuaW5nU291bmRDb29sZG93biAtPSBjbGFtcGVkRHQ7XG5cbiAgICAvLyBTbW9vdGggc2Vydm8gdHJhY2tpbmcgdG93YXJkIHRhcmdldEFuZ2xlc1xuICAgIGNvbnN0IG1heFNwZWVkID0gdGhpcy5tb2RlID09PSAnaWsnID8gMy4yIDogNC4yOyAvLyByYWQvc1xuICAgIGNvbnN0IGQxID0gYW5nbGVEaWZmKHRoaXMudGFyZ2V0QW5nbGVzLnQxLCB0aGlzLmFuZ2xlcy50MSk7XG4gICAgY29uc3QgZDIgPSBhbmdsZURpZmYodGhpcy50YXJnZXRBbmdsZXMudDIsIHRoaXMuYW5nbGVzLnQyKTtcbiAgICBjb25zdCBkMyA9IGFuZ2xlRGlmZih0aGlzLnRhcmdldEFuZ2xlcy50MywgdGhpcy5hbmdsZXMudDMpO1xuXG4gICAgY29uc3QgayA9IDEwLjU7XG4gICAgY29uc3QgdjEgPSBjbGFtcChkMSAqIGssIC1tYXhTcGVlZCwgbWF4U3BlZWQpO1xuICAgIGNvbnN0IHYyID0gY2xhbXAoZDIgKiBrLCAtbWF4U3BlZWQsIG1heFNwZWVkKTtcbiAgICBjb25zdCB2MyA9IGNsYW1wKGQzICogaywgLW1heFNwZWVkLCBtYXhTcGVlZCk7XG5cbiAgICBjb25zdCBuZXh0QW5nbGVzOiBKb2ludEFuZ2xlcyA9IHtcbiAgICAgIHQxOiB3cmFwQW5nbGUodGhpcy5hbmdsZXMudDEgKyB2MSAqIGNsYW1wZWREdCksXG4gICAgICB0MjogY2xhbXAodGhpcy5hbmdsZXMudDIgKyB2MiAqIGNsYW1wZWREdCwgLTE2NSAqIERFRzJSQUQsIDE2NSAqIERFRzJSQUQpLFxuICAgICAgdDM6IGNsYW1wKHRoaXMuYW5nbGVzLnQzICsgdjMgKiBjbGFtcGVkRHQsIC0xNjUgKiBERUcyUkFELCAxNjUgKiBERUcyUkFEKSxcbiAgICB9O1xuXG4gICAgLy8gQ29tcHV0ZSBlbmVyZ3kgZHJhaW46IHNtb290aCB0cmF2ZWwgaXMgY2hlYXA7IGplcmt5IGFjY2VsZXJhdGlvbiBjb3N0cyBtb3JlXG4gICAgY29uc3QgdG90YWxTcGVlZCA9IE1hdGguYWJzKHYxKSArIE1hdGguYWJzKHYyKSArIE1hdGguYWJzKHYzKTtcbiAgICBjb25zdCBqZXJrID1cbiAgICAgIE1hdGguYWJzKHYxIC0gdGhpcy5wcmV2VmVsLnQxKSArXG4gICAgICBNYXRoLmFicyh2MiAtIHRoaXMucHJldlZlbC50MikgK1xuICAgICAgTWF0aC5hYnModjMgLSB0aGlzLnByZXZWZWwudDMpO1xuICAgIHRoaXMucHJldlZlbCA9IHsgdDE6IHYxLCB0MjogdjIsIHQzOiB2MyB9O1xuXG4gICAgY29uc3QgdHJhdmVsRHJhaW4gPSB0b3RhbFNwZWVkICogY2xhbXBlZER0ICogMC40MjtcbiAgICBjb25zdCBqZXJrRHJhaW4gPSBNYXRoLm1heCgwLCBqZXJrIC0gMC4zNSkgKiAwLjI4O1xuICAgIGNvbnN0IG1vdGlvblN0cmVzcyA9IGNsYW1wKGplcmsgLyAzLjIsIDAsIDEpO1xuXG4gICAgLy8gQ2hlY2sgY29sbGlzaW9ucyBiZWZvcmUgY29tbWl0dGluZyBhbmdsZXNcbiAgICBjb25zdCBuZXh0UG9zZSA9IGNvbXB1dGVGSyh0aGlzLmxldmVsLmFybSwgbmV4dEFuZ2xlcyk7XG4gICAgY29uc3QgaGl0ID0gY2hlY2tBcm1Db2xsaXNpb25zKFxuICAgICAgbmV4dFBvc2UsXG4gICAgICB0aGlzLmxldmVsLm9ic3RhY2xlcyxcbiAgICAgIHRoaXMubGV2ZWwubGFzZXJzLFxuICAgICAgdGhpcy50aW1lU2VjLFxuICAgICk7XG5cbiAgICBpZiAoaGl0LmhpdCkge1xuICAgICAgLy8gQm91bmNlL2hvbGQgYXQgc2FmZSBwb3NlICYgYXBwbHkgcGVuYWx0eSB3aXRoIGNvb2xkb3duXG4gICAgICB0aGlzLmNvbGxpc2lvbkZsYXNoID0gMS4wO1xuICAgICAgdGhpcy5jb2xsaXNpb25Tb3VyY2VJZCA9IGhpdC5zb3VyY2VJZDtcbiAgICAgIGlmICh0aGlzLmNvbGxpc2lvbkNvb2xkb3duIDw9IDApIHtcbiAgICAgICAgdGhpcy5jb2xsaXNpb25zICs9IDE7XG4gICAgICAgIHRoaXMuYmF0dGVyeSA9IE1hdGgubWF4KDAsIHRoaXMuYmF0dGVyeSAtIDEyKTtcbiAgICAgICAgdGhpcy5jb2xsaXNpb25Db29sZG93biA9IDAuODU7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY29sbGlzaW9uX2hpdCcsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMzApO1xuICAgICAgICBpZiAoaGl0LnBvaW50KSB7XG4gICAgICAgICAgdGhpcy5zcGF3blBhcnRpY2xlcyhoaXQucG9pbnQsICcjZmI3MTg1JywgMTQpO1xuICAgICAgICB9XG4gICAgICAgIC8vIFJldmVydCB0YXJnZXQgc2xpZ2h0bHkgYmFjayB0byBzYWZlIHBvc2Ugc28gYXJtIGRvZXNuJ3Qga2VlcCBncmluZGluZ1xuICAgICAgICB0aGlzLmFuZ2xlcyA9IHsgLi4udGhpcy5sYXN0U2FmZUFuZ2xlcyB9O1xuICAgICAgICB0aGlzLnRhcmdldEFuZ2xlcyA9IHsgLi4udGhpcy5sYXN0U2FmZUFuZ2xlcyB9O1xuICAgICAgICBpZiAodGhpcy5tb2RlID09PSAnaWsnKSB7XG4gICAgICAgICAgY29uc3Qgc2FmZVBvc2UgPSBjb21wdXRlRksodGhpcy5sZXZlbC5hcm0sIHRoaXMubGFzdFNhZmVBbmdsZXMpO1xuICAgICAgICAgIHRoaXMuaWtUYXJnZXQgPSB7IC4uLnNhZmVQb3NlLmVuZEVmZmVjdG9yIH07XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zeW5jU2xpZGVyc0Zyb21UYXJnZXRzKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYW5nbGVzID0gbmV4dEFuZ2xlcztcbiAgICAgIHRoaXMubGFzdFNhZmVBbmdsZXMgPSB7IC4uLm5leHRBbmdsZXMgfTtcbiAgICAgIHRoaXMuYmF0dGVyeSA9IE1hdGgubWF4KDAsIHRoaXMuYmF0dGVyeSAtIHRyYXZlbERyYWluIC0gamVya0RyYWluKTtcbiAgICB9XG5cbiAgICBjb25zdCBwb3NlID0gY29tcHV0ZUZLKHRoaXMubGV2ZWwuYXJtLCB0aGlzLmFuZ2xlcyk7XG4gICAgY29uc3Qgc2luZyA9IGNvbXB1dGVTaW5ndWxhcml0eSh0aGlzLmxldmVsLmFybSwgdGhpcy5hbmdsZXMsIHBvc2UpO1xuXG4gICAgLy8gU2luZ3VsYXJpdHkgcGVuYWx0eSAmIGF1ZGlvIGN1ZVxuICAgIGlmIChzaW5nLmlzV2FybmluZykge1xuICAgICAgdGhpcy5zaW5ndWxhcml0eVNlYyArPSBjbGFtcGVkRHQ7XG4gICAgICBjb25zdCBzaW5nRHJhaW4gPSAoc2luZy5pc0NyaXRpY2FsID8gMy44IDogMS42KSAqIGNsYW1wZWREdDtcbiAgICAgIHRoaXMuYmF0dGVyeSA9IE1hdGgubWF4KDAsIHRoaXMuYmF0dGVyeSAtIHNpbmdEcmFpbik7XG4gICAgICBpZiAodGhpcy53YXJuaW5nU291bmRDb29sZG93biA8PSAwKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnd2FybmluZ19idXp6JywgeyB2b2x1bWU6IDAuNCB9KTtcbiAgICAgICAgdGhpcy53YXJuaW5nU291bmRDb29sZG93biA9IDEuNjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBZGQgbW90aW9uIHRyYWlsIHNhbXBsZSB3aGVuIHRpcCBtb3Zlc1xuICAgIGNvbnN0IGxhc3RUcmFpbCA9IHRoaXMudHJhaWxbdGhpcy50cmFpbC5sZW5ndGggLSAxXTtcbiAgICBpZiAoXG4gICAgICAhbGFzdFRyYWlsIHx8XG4gICAgICBNYXRoLmh5cG90KHBvc2UuZW5kRWZmZWN0b3IueCAtIGxhc3RUcmFpbC54LCBwb3NlLmVuZEVmZmVjdG9yLnkgLSBsYXN0VHJhaWwueSkgPiAwLjA4XG4gICAgKSB7XG4gICAgICB0aGlzLnRyYWlsLnB1c2goe1xuICAgICAgICB4OiBwb3NlLmVuZEVmZmVjdG9yLngsXG4gICAgICAgIHk6IHBvc2UuZW5kRWZmZWN0b3IueSxcbiAgICAgICAgYWdlOiAwLFxuICAgICAgICBzdHJlc3M6IE1hdGgubWF4KG1vdGlvblN0cmVzcywgc2luZy5pc1dhcm5pbmcgPyAwLjggOiAwKSxcbiAgICAgIH0pO1xuICAgICAgaWYgKHRoaXMudHJhaWwubGVuZ3RoID4gOTApIHRoaXMudHJhaWwuc2hpZnQoKTtcbiAgICB9XG5cbiAgICAvLyBXYXlwb2ludCBsb2NrLW9uIGNoZWNrXG4gICAgY29uc3QgYWN0aXZlSWR4ID0gdGhpcy5nZXRBY3RpdmVXYXlwb2ludEluZGV4KCk7XG4gICAgaWYgKGFjdGl2ZUlkeCA+PSAwKSB7XG4gICAgICBjb25zdCB3cCA9IHRoaXMubGV2ZWwud2F5cG9pbnRzW2FjdGl2ZUlkeF07XG4gICAgICBjb25zdCBkID0gZGlzdChwb3NlLmVuZEVmZmVjdG9yLCB3cCk7XG4gICAgICBpZiAoZCA8PSB3cC5yYWRpdXMpIHtcbiAgICAgICAgaWYgKHRoaXMubG9ja1Byb2dyZXNzID09PSAwKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd0YXJnZXRfbG9jaycsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMubG9ja1Byb2dyZXNzID0gTWF0aC5taW4oMSwgdGhpcy5sb2NrUHJvZ3Jlc3MgKyBjbGFtcGVkRHQgLyAwLjQyKTtcbiAgICAgICAgaWYgKHRoaXMubG9ja1Byb2dyZXNzID49IDEpIHtcbiAgICAgICAgICB0aGlzLmNsZWFyZWRJZHMuYWRkKHdwLmlkKTtcbiAgICAgICAgICB0aGlzLmxvY2tQcm9ncmVzcyA9IDA7XG4gICAgICAgICAgdGhpcy5zY29yZSArPSAyNTA7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd3YXlwb2ludF9jbGVhcicsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgICAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTgpO1xuICAgICAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZXMoeyB4OiB3cC54LCB5OiB3cC55IH0sICcjMzRkMzk5JywgMTgpO1xuXG4gICAgICAgICAgLy8gQWR2YW5jZSBMZXZlbCAxIHR1dG9yaWFsICYgc2hvdyBGb3J3YXJkIEtpbmVtYXRpY3MgY29uY2VwdCBhZnRlciBQVC1BIVxuICAgICAgICAgIGlmICh0aGlzLmxldmVsLmhhc1R1dG9yaWFsICYmIHRoaXMuY2xlYXJlZElkcy5zaXplID09PSAxKSB7XG4gICAgICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICAgICAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsQmFubmVyKCk7XG4gICAgICAgICAgICBpZiAoIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoJ2ZrJykpIHtcbiAgICAgICAgICAgICAgdGhpcy5jb25jZXB0UXVldWUucHVzaCgnZG9mJywgJ2ZrJyk7XG4gICAgICAgICAgICAgIHRoaXMuc2hvd05leHRRdWV1ZWRDb25jZXB0KCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKHRoaXMuY2xlYXJlZElkcy5zaXplID49IHRoaXMubGV2ZWwud2F5cG9pbnRzLmxlbmd0aCkge1xuICAgICAgICAgICAgdGhpcy5maW5pc2hMZXZlbCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5sb2NrUHJvZ3Jlc3MgPSBNYXRoLm1heCgwLCB0aGlzLmxvY2tQcm9ncmVzcyAtIGNsYW1wZWREdCAqIDIuNCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQmF0dGVyeSBkZXBsZXRpb24gLT4gR2FtZSBPdmVyXG4gICAgaWYgKHRoaXMuYmF0dGVyeSA8PSAwICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVFZmZlY3RzKGNsYW1wZWREdCk7XG4gICAgdGhpcy51cGRhdGVIVUQocG9zZSwgc2luZyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUVmZmVjdHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmNvbGxpc2lvbkZsYXNoID4gMCkge1xuICAgICAgdGhpcy5jb2xsaXNpb25GbGFzaCA9IE1hdGgubWF4KDAsIHRoaXMuY29sbGlzaW9uRmxhc2ggLSBkdCAqIDIuOCk7XG4gICAgfVxuICAgIGZvciAobGV0IGkgPSB0aGlzLnRyYWlsLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICB0aGlzLnRyYWlsW2ldLmFnZSArPSBkdDtcbiAgICAgIGlmICh0aGlzLnRyYWlsW2ldLmFnZSA+IDIuMikgdGhpcy50cmFpbC5zcGxpY2UoaSwgMSk7XG4gICAgfVxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ4ICo9IDAuOTQ7XG4gICAgICBwLnZ5ICo9IDAuOTQ7XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaExldmVsKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2xldmVsX2NvbXBsZXRlJztcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ21lZGFsX2ZhbmZhcmUnLCB7IHZvbHVtZTogMC44IH0pO1xuXG4gICAgLy8gQ2FsY3VsYXRlIDEtMyBwcmVjaXNpb24gc3RhcnM6XG4gICAgLy8gU3RhciAxOiBNaXNzaW9uIGNvbXBsZXRlZFxuICAgIC8vIFN0YXIgMjogRW5lcmd5IGVmZmljaWVuY3kgJiBjbGVhbiBwYXRoIChiYXR0ZXJ5ID49IHRocmVzaG9sZCAmIGNvbGxpc2lvbnMgPD0gbWF4KVxuICAgIC8vIFN0YXIgMzogRmFzdCAmIHNtb290aCAodGltZSA8PSBwYXJUaW1lICYgemVybyBjb2xsaXNpb25zICYgYmF0dGVyeSA+PSB0aHJlc2hvbGQpXG4gICAgbGV0IHN0YXJzID0gMTtcbiAgICBpZiAoXG4gICAgICB0aGlzLmJhdHRlcnkgPj0gdGhpcy5sZXZlbC5taW5CYXR0ZXJ5Rm9yU3RhciAmJlxuICAgICAgdGhpcy5jb2xsaXNpb25zIDw9IHRoaXMubGV2ZWwubWF4Q29sbGlzaW9uc0ZvclN0YXJcbiAgICApIHtcbiAgICAgIHN0YXJzID0gMjtcbiAgICAgIGlmICh0aGlzLnRpbWVTZWMgPD0gdGhpcy5sZXZlbC5wYXJUaW1lU2VjKSB7XG4gICAgICAgIHN0YXJzID0gMztcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBsZXZlbFNjb3JlID0gTWF0aC5yb3VuZChcbiAgICAgIHRoaXMuY2xlYXJlZElkcy5zaXplICogMjUwICtcbiAgICAgICAgdGhpcy5iYXR0ZXJ5ICogOCArXG4gICAgICAgIE1hdGgubWF4KDAsIHRoaXMubGV2ZWwucGFyVGltZVNlYyAtIHRoaXMudGltZVNlYykgKiAxMiAtXG4gICAgICAgIHRoaXMuY29sbGlzaW9ucyAqIDEyMCxcbiAgICApO1xuICAgIHRoaXMuc2NvcmUgPSBNYXRoLm1heCgxMDAsIGxldmVsU2NvcmUpO1xuXG4gICAgLy8gUGVyc2lzdCBwcm9ncmVzc1xuICAgIGNvbnN0IHByZXZTdGFycyA9IHRoaXMuc2F2ZS5zdGFyc0J5TGV2ZWxbdGhpcy5sZXZlbC5pZF0gfHwgMDtcbiAgICB0aGlzLnNhdmUuc3RhcnNCeUxldmVsW3RoaXMubGV2ZWwuaWRdID0gTWF0aC5tYXgocHJldlN0YXJzLCBzdGFycyk7XG4gICAgY29uc3QgcHJldkJlc3QgPSB0aGlzLnNhdmUuYmVzdFNjb3JlQnlMZXZlbFt0aGlzLmxldmVsLmlkXSB8fCAwO1xuICAgIHRoaXMuc2F2ZS5iZXN0U2NvcmVCeUxldmVsW3RoaXMubGV2ZWwuaWRdID0gTWF0aC5tYXgocHJldkJlc3QsIHRoaXMuc2NvcmUpO1xuICAgIGlmICh0aGlzLmxldmVsLmlkID49IHRoaXMuc2F2ZS51bmxvY2tlZExldmVsICYmIHRoaXMubGV2ZWwuaWQgPCBMRVZFTFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLnNhdmUudW5sb2NrZWRMZXZlbCA9IHRoaXMubGV2ZWwuaWQgKyAxO1xuICAgIH1cbiAgICB2b2lkIHBlcnNpc3RTdHVkaW9TYXZlKHRoaXMuc2F2ZSk7XG4gICAgdGhpcy5yZW5kZXJUaXRsZUxldmVsU3RyaXAoKTtcblxuICAgIC8vIFBvcHVsYXRlIHJlc3VsdCBtb2RhbFxuICAgIHRoaXMuZWxSZXNCYWRnZS50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLmxldmVsLmlkID09PSBMRVZFTFMubGVuZ3RoID8gJ1NUVURJTyBNQVNURVJFRCcgOiBgTUlTU0lPTiAke3RoaXMubGV2ZWwuaWR9IENPTVBMRVRFYDtcbiAgICB0aGlzLmVsUmVzVGl0bGUudGV4dENvbnRlbnQgPSB0aGlzLmxldmVsLnRpdGxlO1xuICAgIHRoaXMuZWxSZXNTdGFycy50ZXh0Q29udGVudCA9ICdcdTI2MDUnLnJlcGVhdChzdGFycykgKyAnXHUyNjA2Jy5yZXBlYXQoMyAtIHN0YXJzKTtcbiAgICB0aGlzLmVsUmVzQ29udGV4dC50ZXh0Q29udGVudCA9IHRoaXMubGV2ZWwucmVhbFdvcmxkQ29udGV4dDtcbiAgICB0aGlzLmVsUmVzQmF0LnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZCh0aGlzLmJhdHRlcnkpfSVgO1xuICAgIHRoaXMuZWxSZXNUaW1lLnRleHRDb250ZW50ID0gYCR7dGhpcy50aW1lU2VjLnRvRml4ZWQoMSl9c2A7XG4gICAgdGhpcy5lbFJlc1Njb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuXG4gICAgY29uc3QgdGlwID1cbiAgICAgIHN0YXJzID09PSAzXG4gICAgICAgID8gJ091dHN0YW5kaW5nIHByZWNpc2lvbiEgU21vb3RoLCBjb2xsaXNpb24tZnJlZSBtb3Rpb24ga2VwdCBzZXJ2byBwb3dlciBjb25zdW1wdGlvbiBtaW5pbWFsLidcbiAgICAgICAgOiB0aGlzLmNvbGxpc2lvbnMgPiAwXG4gICAgICAgICAgPyAnVGlwIGZvciAzIFN0YXJzOiBBdm9pZCBmaXh0dXJlcyBhbmQgYWN0aXZlIGxhc2VyIHN3ZWVwcyB0byBwcmV2ZW50IGNvbGxpc2lvbiBiYXR0ZXJ5IHBlbmFsdGllcy4nXG4gICAgICAgICAgOiB0aGlzLmJhdHRlcnkgPCB0aGlzLmxldmVsLm1pbkJhdHRlcnlGb3JTdGFyXG4gICAgICAgICAgICA/ICdUaXAgZm9yIDMgU3RhcnM6IEdsaWRlIGluIGNhbG0sIGRpcmVjdCBhcmNzIGFuZCBrZWVwIGEgc2xpZ2h0IGJlbmQgaW4gXHUwM0I4MiB0byBhdm9pZCBzaW5ndWxhcml0eSBkcmFpbi4nXG4gICAgICAgICAgICA6IGBUaXAgZm9yIDMgU3RhcnM6IEZpbmlzaCB1bmRlciAke3RoaXMubGV2ZWwucGFyVGltZVNlY31zIHdoaWxlIGtlZXBpbmcgYmF0dGVyeSBhYm92ZSAke3RoaXMubGV2ZWwubWluQmF0dGVyeUZvclN0YXJ9JS5gO1xuICAgIHRoaXMuZWxSZXNUaXAudGV4dENvbnRlbnQgPSB0aXA7XG5cbiAgICB0aGlzLmVsQnRuUmVzTmV4dC50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLmxldmVsLmlkIDwgTEVWRUxTLmxlbmd0aCA/ICdORVhUIE1JU1NJT04nIDogJ1JFUExBWSBGUk9NIExWTCAxJztcbiAgICB0aGlzLmVsVHV0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxSZXN1bHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckdhbWVPdmVyKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3dhcm5pbmdfYnV6eicsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgdGhpcy5lbFJlc0JhZGdlLnRleHRDb250ZW50ID0gJ0JBVFRFUlkgREVQTEVURUQnO1xuICAgIHRoaXMuZWxSZXNUaXRsZS50ZXh0Q29udGVudCA9IGAke3RoaXMubGV2ZWwudGl0bGV9IFx1MjAxNCBQb3dlciBFeGhhdXN0ZWRgO1xuICAgIHRoaXMuZWxSZXNTdGFycy50ZXh0Q29udGVudCA9ICdcdTI2MDZcdTI2MDZcdTI2MDYnO1xuICAgIHRoaXMuZWxSZXNDb250ZXh0LnRleHRDb250ZW50ID1cbiAgICAgICdKZXJreSByZXZlcnNhbHMsIGNvbGxpc2lvbnMsIGFuZCBob2xkaW5nIGluc2lkZSBzaW5ndWxhcml0eSB6b25lcyBkcmFpbiBzZXJ2byBiYXR0ZXJpZXMgcXVpY2tseS4nO1xuICAgIHRoaXMuZWxSZXNCYXQudGV4dENvbnRlbnQgPSAnMCUnO1xuICAgIHRoaXMuZWxSZXNUaW1lLnRleHRDb250ZW50ID0gYCR7dGhpcy50aW1lU2VjLnRvRml4ZWQoMSl9c2A7XG4gICAgdGhpcy5lbFJlc1Njb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuZWxSZXNUaXAudGV4dENvbnRlbnQgPVxuICAgICAgJ0VuZ2luZWVyaW5nIFRpcDogUGxhbiBhIHNtb290aCByb3V0ZSBhcm91bmQgb2JzdGFjbGVzIGFuZCBrZWVwIHRoZSBlbGJvdyBzbGlnaHRseSBiZW50IHRvIGNvbnNlcnZlIHBvd2VyLic7XG4gICAgdGhpcy5lbEJ0blJlc05leHQudGV4dENvbnRlbnQgPSAnUkVUUlkgTUlTU0lPTic7XG4gICAgdGhpcy5lbFR1dEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsUmVzdWx0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUhVRChcbiAgICBwb3NlID0gY29tcHV0ZUZLKHRoaXMubGV2ZWwuYXJtLCB0aGlzLmFuZ2xlcyksXG4gICAgc2luZyA9IGNvbXB1dGVTaW5ndWxhcml0eSh0aGlzLmxldmVsLmFybSwgdGhpcy5hbmdsZXMsIHBvc2UpLFxuICApOiB2b2lkIHtcbiAgICB0aGlzLmVsSHVkTGV2ZWwudGV4dENvbnRlbnQgPSBgTFZMICR7dGhpcy5sZXZlbC5pZH0vJHtMRVZFTFMubGVuZ3RofSBcdTAwQjcgJHt0aGlzLmxldmVsLnRpdGxlfWA7XG4gICAgdGhpcy5lbEh1ZFN1Yi50ZXh0Q29udGVudCA9IHRoaXMubGV2ZWwuc3VidGl0bGU7XG4gICAgdGhpcy5lbEh1ZFRhcmdldHMudGV4dENvbnRlbnQgPSBgJHt0aGlzLmNsZWFyZWRJZHMuc2l6ZX0vJHt0aGlzLmxldmVsLndheXBvaW50cy5sZW5ndGh9YDtcblxuICAgIGNvbnN0IGJhdCA9IE1hdGgucm91bmQodGhpcy5iYXR0ZXJ5KTtcbiAgICB0aGlzLmVsSHVkQmF0UGN0LnRleHRDb250ZW50ID0gYCR7YmF0fSVgO1xuICAgIHRoaXMuZWxIdWRCYXRGaWxsLnN0eWxlLndpZHRoID0gYCR7YmF0fSVgO1xuICAgIHRoaXMuZWxIdWRCYXRGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ3dhcm4nLCBiYXQgPCA1NSAmJiBiYXQgPj0gMjUpO1xuICAgIHRoaXMuZWxIdWRCYXRGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2NyaXQnLCBiYXQgPCAyNSk7XG5cbiAgICB0aGlzLmVsSHVkVGltZS50ZXh0Q29udGVudCA9IGAke3RoaXMudGltZVNlYy50b0ZpeGVkKDEpfXNgO1xuICAgIHRoaXMuZWxUZWxlVGlwLnRleHRDb250ZW50ID0gYCgke3Bvc2UuZW5kRWZmZWN0b3IueC50b0ZpeGVkKDEpfSwgJHtwb3NlLmVuZEVmZmVjdG9yLnkudG9GaXhlZCgxKX0pYDtcblxuICAgIGNvbnN0IGFjdGl2ZUlkeCA9IHRoaXMuZ2V0QWN0aXZlV2F5cG9pbnRJbmRleCgpO1xuICAgIGlmIChhY3RpdmVJZHggPj0gMCkge1xuICAgICAgY29uc3Qgd3AgPSB0aGlzLmxldmVsLndheXBvaW50c1thY3RpdmVJZHhdO1xuICAgICAgdGhpcy5lbFRlbGVUYXJnZXQudGV4dENvbnRlbnQgPSBgKCR7d3AueC50b0ZpeGVkKDEpfSwgJHt3cC55LnRvRml4ZWQoMSl9KWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxUZWxlVGFyZ2V0LnRleHRDb250ZW50ID0gJ0FMTCBMT0NLRUQnO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmNvbGxpc2lvbkZsYXNoID4gMC4xNSkge1xuICAgICAgdGhpcy5lbFN0YXR1c1N0cmlwLnRleHRDb250ZW50ID0gJ0NPTExJU0lPTiBERVRFQ1RFRCBcdTAwQjcgLTEyJSBCQVQnO1xuICAgICAgdGhpcy5lbFN0YXR1c1N0cmlwLmNsYXNzTmFtZSA9ICdzdGF0dXMtc3RyaXAgZGFuZ2VyJztcbiAgICB9IGVsc2UgaWYgKHNpbmcuaXNDcml0aWNhbCkge1xuICAgICAgdGhpcy5lbFN0YXR1c1N0cmlwLnRleHRDb250ZW50ID0gJ1NJTkdVTEFSSVRZIExPQ0sgXHUwMEI3IEJlbmQgRWxib3cnO1xuICAgICAgdGhpcy5lbFN0YXR1c1N0cmlwLmNsYXNzTmFtZSA9ICdzdGF0dXMtc3RyaXAgZGFuZ2VyJztcbiAgICB9IGVsc2UgaWYgKHNpbmcuaXNXYXJuaW5nKSB7XG4gICAgICB0aGlzLmVsU3RhdHVzU3RyaXAudGV4dENvbnRlbnQgPSAnU2luZ3VsYXJpdHkgV2FybmluZyBcdTAwQjcgRXh0cmEgRHJhaW4nO1xuICAgICAgdGhpcy5lbFN0YXR1c1N0cmlwLmNsYXNzTmFtZSA9ICdzdGF0dXMtc3RyaXAgd2Fybic7XG4gICAgfSBlbHNlIGlmICh0aGlzLmxvY2tQcm9ncmVzcyA+IDAuMDUpIHtcbiAgICAgIHRoaXMuZWxTdGF0dXNTdHJpcC50ZXh0Q29udGVudCA9IGBMb2NraW5nIFRhcmdldFx1MjAyNiAke01hdGgucm91bmQodGhpcy5sb2NrUHJvZ3Jlc3MgKiAxMDApfSVgO1xuICAgICAgdGhpcy5lbFN0YXR1c1N0cmlwLmNsYXNzTmFtZSA9ICdzdGF0dXMtc3RyaXAnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsU3RhdHVzU3RyaXAudGV4dENvbnRlbnQgPSAnTm9taW5hbCBcdTAwQjcgU21vb3RoIENvbnRyb2wnO1xuICAgICAgdGhpcy5lbFN0YXR1c1N0cmlwLmNsYXNzTmFtZSA9ICdzdGF0dXMtc3RyaXAnO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhdygpOiB2b2lkIHtcbiAgICBjb25zdCBhY3RpdmVMZXZlbCA9IHRoaXMuc2NyZWVuID09PSAndGl0bGUnID8gTEVWRUxTWzBdIDogdGhpcy5sZXZlbDtcbiAgICBjb25zdCBwb3NlID0gY29tcHV0ZUZLKGFjdGl2ZUxldmVsLmFybSwgdGhpcy5hbmdsZXMpO1xuICAgIGNvbnN0IHNpbmcgPSBjb21wdXRlU2luZ3VsYXJpdHkoYWN0aXZlTGV2ZWwuYXJtLCB0aGlzLmFuZ2xlcywgcG9zZSk7XG5cbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih7XG4gICAgICBhcm06IGFjdGl2ZUxldmVsLmFybSxcbiAgICAgIGFuZ2xlczogdGhpcy5hbmdsZXMsXG4gICAgICBwb3NlLFxuICAgICAgc2luZ3VsYXJpdHk6IHNpbmcsXG4gICAgICBtb2RlOiB0aGlzLm1vZGUsXG4gICAgICBlbGJvd1VwOiB0aGlzLmVsYm93VXAsXG4gICAgICBzaG93RW52ZWxvcGU6IHRoaXMuc2NyZWVuID09PSAndGl0bGUnID8gdHJ1ZSA6IHRoaXMuc2hvd0VudmVsb3BlLFxuICAgICAgd2F5cG9pbnRzOiB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyA/IFtdIDogYWN0aXZlTGV2ZWwud2F5cG9pbnRzLFxuICAgICAgY2xlYXJlZElkczogdGhpcy5jbGVhcmVkSWRzLFxuICAgICAgYWN0aXZlV2F5cG9pbnRJbmRleDogdGhpcy5zY3JlZW4gPT09ICd0aXRsZScgPyAtMSA6IHRoaXMuZ2V0QWN0aXZlV2F5cG9pbnRJbmRleCgpLFxuICAgICAgbG9ja1Byb2dyZXNzOiB0aGlzLmxvY2tQcm9ncmVzcyxcbiAgICAgIG9ic3RhY2xlczogdGhpcy5zY3JlZW4gPT09ICd0aXRsZScgPyBbXSA6IGFjdGl2ZUxldmVsLm9ic3RhY2xlcyxcbiAgICAgIGxhc2VyczogdGhpcy5zY3JlZW4gPT09ICd0aXRsZScgPyBbXSA6IGFjdGl2ZUxldmVsLmxhc2VycyxcbiAgICAgIGlrVGFyZ2V0OiB0aGlzLmlrVGFyZ2V0LFxuICAgICAgaWtSZWFjaGFibGU6IHRoaXMuaWtSZWFjaGFibGUsXG4gICAgICB0cmFpbDogdGhpcy50cmFpbCxcbiAgICAgIHBhcnRpY2xlczogdGhpcy5wYXJ0aWNsZXMsXG4gICAgICBob3ZlcmVkSm9pbnQ6IHRoaXMuaG92ZXJlZEpvaW50LFxuICAgICAgZHJhZ2dpbmdKb2ludDogdGhpcy5kcmFnZ2luZ0pvaW50LFxuICAgICAgY29sbGlzaW9uRmxhc2g6IHRoaXMuY29sbGlzaW9uRmxhc2gsXG4gICAgICBjb2xsaXNpb25Tb3VyY2VJZDogdGhpcy5jb2xsaXNpb25Tb3VyY2VJZCxcbiAgICAgIHRpbWVTZWM6IHRoaXMuc2NyZWVuID09PSAndGl0bGUnID8gdGhpcy5hbmltVGltZSA6IHRoaXMudGltZVNlYyxcbiAgICAgIGlzVGl0bGVEZW1vOiB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcCA9IChub3dNczogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLjAwMSwgKG5vd01zIC0gdGhpcy5sYXN0RnJhbWVNcykgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0RnJhbWVNcyA9IG5vd01zO1xuICAgIHRoaXMuc3RlcChkdCk7XG4gICAgdGhpcy5kcmF3KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9O1xuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IHBvc2UgPSBjb21wdXRlRksodGhpcy5sZXZlbC5hcm0sIHRoaXMuYW5nbGVzKTtcbiAgICBjb25zdCBzaW5nID0gY29tcHV0ZVNpbmd1bGFyaXR5KHRoaXMubGV2ZWwuYXJtLCB0aGlzLmFuZ2xlcywgcG9zZSk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBsZXZlbElkOiB0aGlzLmxldmVsLmlkLFxuICAgICAgbGV2ZWxUaXRsZTogdGhpcy5sZXZlbC50aXRsZSxcbiAgICAgIG1vZGU6IHRoaXMubW9kZSxcbiAgICAgIGVsYm93VXA6IHRoaXMuZWxib3dVcCxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1hdGguY2VpbCh0aGlzLmJhdHRlcnkgLyAyMCkpLFxuICAgICAgYmF0dGVyeTogTWF0aC5yb3VuZCh0aGlzLmJhdHRlcnkgKiAxMCkgLyAxMCxcbiAgICAgIHRpbWVTZWM6IE1hdGgucm91bmQodGhpcy50aW1lU2VjICogMTAwKSAvIDEwMCxcbiAgICAgIHdheXBvaW50c0NsZWFyZWQ6IHRoaXMuY2xlYXJlZElkcy5zaXplLFxuICAgICAgd2F5cG9pbnRzVG90YWw6IHRoaXMubGV2ZWwud2F5cG9pbnRzLmxlbmd0aCxcbiAgICAgIGNvbGxpc2lvbnM6IHRoaXMuY29sbGlzaW9ucyxcbiAgICAgIHNpbmd1bGFyaXR5U2V2ZXJpdHk6IE1hdGgucm91bmQoc2luZy5zZXZlcml0eSAqIDEwMCkgLyAxMDAsXG4gICAgICBzaG93RW52ZWxvcGU6IHRoaXMuc2hvd0VudmVsb3BlLFxuICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICAgIGFjdGl2ZUNvbmNlcHRJZDogdGhpcy5hY3RpdmVDb25jZXB0SWQsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZChwb3NlLmVuZEVmZmVjdG9yLnggKiAxMDApIC8gMTAwLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHBvc2UuZW5kRWZmZWN0b3IueSAqIDEwMCkgLyAxMDAsXG4gICAgICAgIHQxRGVnOiBNYXRoLnJvdW5kKHRoaXMuYW5nbGVzLnQxICogUkFEMkRFRyksXG4gICAgICAgIHQyRGVnOiBNYXRoLnJvdW5kKHRoaXMuYW5nbGVzLnQyICogUkFEMkRFRyksXG4gICAgICAgIHQzRGVnOiBNYXRoLnJvdW5kKHRoaXMuYW5nbGVzLnQzICogUkFEMkRFRyksXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuZ2V0U25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zdGVwKGR0KTtcbiAgICAgICAgfVxuICAgICAgICBzZWxmLmRyYXcoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydExldmVsKGxldmVsSWQ6IG51bWJlcikge1xuICAgICAgICBzZWxmLnN0YXJ0TGV2ZWwobGV2ZWxJZCk7XG4gICAgICAgIHNlbGYuZHJhdygpO1xuICAgICAgfSxcbiAgICAgIHNldEFuZ2xlc0RlZyh0MTogbnVtYmVyLCB0MjogbnVtYmVyLCB0MzogbnVtYmVyKSB7XG4gICAgICAgIHNlbGYudGFyZ2V0QW5nbGVzID0ge1xuICAgICAgICAgIHQxOiB0MSAqIERFRzJSQUQsXG4gICAgICAgICAgdDI6IHQyICogREVHMlJBRCxcbiAgICAgICAgICB0MzogdDMgKiBERUcyUkFELFxuICAgICAgICB9O1xuICAgICAgICBzZWxmLnN5bmNTbGlkZXJzRnJvbVRhcmdldHMoKTtcbiAgICAgICAgc2VsZi5vbk1hbnVhbEpvaW50SW5wdXQoKTtcbiAgICAgIH0sXG4gICAgICBzZXRNb2RlKG1vZGU6IENvbnRyb2xNb2RlKSB7XG4gICAgICAgIHNlbGYuc2V0TW9kZShtb2RlKTtcbiAgICAgIH0sXG4gICAgICBzZXRJS1RhcmdldCh4OiBudW1iZXIsIHk6IG51bWJlcikge1xuICAgICAgICBzZWxmLnNldElLVGFyZ2V0KHgsIHkpO1xuICAgICAgfSxcbiAgICAgIGRpc21pc3NDb25jZXB0KCkge1xuICAgICAgICBzZWxmLmRpc21pc3NDb25jZXB0KCk7XG4gICAgICB9LFxuICAgIH07XG4gICAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIH1cbn1cblxubmV3IFNlcnZvUmVhY2hTdHVkaW8oKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVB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
