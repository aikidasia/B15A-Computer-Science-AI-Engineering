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

  // src/glossary.ts
  var GLOSSARY = {
    pcb: {
      id: "pcb",
      term: "PCB (Printed Circuit Board)",
      station: "Station 1 \xB7 Hardware",
      shortDef: "The flat fiberglass board inside a drone that connects its brain (microcontroller), sensors, and power lines with copper pathways.",
      realWorld: "Engineers choose how much power (Watts) the PCB uses so the AI computer runs smoothly without draining the battery too fast."
    },
    lipo: {
      id: "lipo",
      term: "LiPo Battery (mAh & Wh)",
      station: "Station 1 \xB7 Hardware",
      shortDef: "A lightweight rechargeable Lithium-Polymer battery. mAh measures charge size, while Watt-hours (Wh) measure total energy available.",
      realWorld: "Bigger batteries store more energy, but they also add weight\u2014so every gram must be balanced against the medical cargo."
    },
    payload: {
      id: "payload",
      term: "Payload & Takeoff Weight",
      station: "Station 1 \xB7 Hardware",
      shortDef: "Payload is the useful cargo a drone carries (like emergency medicine). Total takeoff weight is the drone frame + battery + payload.",
      realWorld: "If total weight exceeds the motors\u2019 safe lift limit, the drone cannot take off reliably in a storm."
    },
    liftToDrag: {
      id: "liftToDrag",
      term: "Lift-to-Drag Ratio (L/D)",
      station: "Station 2 \xB7 Aerodynamics",
      shortDef: "How much upward lift a wing creates compared to the air resistance (drag) slowing it down. Higher L/D means farther flight per charge.",
      realWorld: "Gliders and long-range rescue drones use sleek, efficient wings to travel miles over ocean waves without wasting battery."
    },
    airfoil: {
      id: "airfoil",
      term: "Airfoil Angle (Angle of Attack)",
      station: "Station 2 \xB7 Aerodynamics",
      shortDef: "The tilt of the wing into the oncoming wind. A gentle tilt creates strong lift; tilting too steep causes air to break away (a stall!).",
      realWorld: "Pilots and autopilot computers carefully limit wing tilt during typhoon gusts to stay stable and avoid stalling."
    },
    cnn: {
      id: "cnn",
      term: "CNN (Convolutional Neural Network)",
      station: "Station 3 \xB7 AI Vision",
      shortDef: "A type of AI designed to recognize patterns in images\u2014like spotting people waving on rooftops or rescue flares from high above.",
      realWorld: "CNNs slide tiny pattern filters across camera photos to calculate a confidence score (0% to 100%) for every detection."
    },
    lowLightBias: {
      id: "lowLightBias",
      term: "Low-Light AI Bias",
      station: "Station 3 \xB7 AI Vision",
      shortDef: "When an AI is trained mostly on sunny daytime photos, it becomes blind or inaccurate in dark storm clouds\u2014unfairly missing people in dim areas.",
      realWorld: "Auditing training data and balancing low-light + thermal examples ensures life-saving AI works equally well for every community."
    },
    meshRouting: {
      id: "meshRouting",
      term: "Resilient Mesh Network",
      station: "Station 4 \xB7 Mesh Network",
      shortDef: "A web of radios where every buoy, drone, and base station can pass data packets for its neighbors\u2014no single tower holds everything together.",
      realWorld: "If a typhoon wave knocks out one relay buoy, mesh routing automatically sends coordinates around the break via a backup path."
    },
    redundancy: {
      id: "redundancy",
      term: "Redundant Paths (Fault Tolerance)",
      station: "Station 4 \xB7 Mesh Network",
      shortDef: "Having at least two independent routes between communities and headquarters so a single failure never cuts off communication.",
      realWorld: "Emergency responders, spacecraft, and the internet itself rely on redundant paths to stay online during disasters."
    }
  };
  var GLOSSARY_LIST = Object.values(GLOSSARY);

  // src/simulation.ts
  var MESH_NODES = [
    { id: "base", label: "Base Command", kind: "base", x: 0.21, y: 0.44 },
    { id: "relay_n", label: "North Buoy", kind: "relay", x: 0.5, y: 0.24 },
    { id: "relay_s", label: "South Buoy", kind: "relay", x: 0.52, y: 0.65 },
    { id: "c_harbor", label: "Harbor Clinic", kind: "community", x: 0.83, y: 0.26, lowLight: false, population: 140 },
    { id: "c_ridge", label: "Beacon Ridge", kind: "community", x: 0.66, y: 0.54, lowLight: true, population: 215 },
    { id: "c_cove", label: "Coral Cove", kind: "community", x: 0.84, y: 0.77, lowLight: true, population: 165 }
  ];
  var INITIAL_MESH_LINKS = [
    { a: "base", b: "relay_n" },
    { a: "relay_n", b: "c_harbor" },
    { a: "c_harbor", b: "c_ridge" },
    { a: "c_ridge", b: "c_cove" }
  ];
  var DEFAULT_HARDWARE = {
    batteryMah: 5500,
    pcbPowerMode: "eco",
    payloadKg: 1
  };
  var DEFAULT_AERO = {
    wingspanM: 1.4,
    airfoilAngleDeg: 12,
    cruiseSpeedKts: 26
  };
  var DEFAULT_AI = {
    confidenceThreshold: 0.85,
    lowLightSamplePct: 15,
    thermalFusion: false
  };
  function linkKey(a, b) {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  }
  function hasLink(links, a, b) {
    const k = linkKey(a, b);
    return links.some((l) => linkKey(l.a, l.b) === k);
  }
  function evaluateHardware(params) {
    const batteryWh = Math.round(params.batteryMah * 22.2 / 1e3);
    const batteryWeightKg = Number((params.batteryMah / 5e3 * 0.92).toFixed(2));
    const frameAndPcbKg = 1.42;
    const totalWeightKg = Number((frameAndPcbKg + batteryWeightKg + params.payloadKg).toFixed(2));
    const maxTakeoffKg = 4.4;
    const pcbWatts = params.pcbPowerMode === "eco" ? 38 : params.pcbPowerMode === "balanced" ? 56 : 82;
    const aiComputeReady = params.pcbPowerMode !== "eco";
    const powerBudgetWh = Math.max(0, Math.round(batteryWh - pcbWatts * 0.65));
    let bottleneck = null;
    let hint = null;
    if (params.payloadKg < 1.2) {
      bottleneck = "payload";
      hint = "Medical payload is too small! Increase Payload to at least 1.2 kg so the fleet carries enough aid kits for all three communities.";
    } else if (totalWeightKg > maxTakeoffKg) {
      bottleneck = "weight";
      hint = `Total takeoff weight (${totalWeightKg.toFixed(2)} kg) exceeds the ${maxTakeoffKg.toFixed(1)} kg rotor lift limit! Try reducing battery size slightly or trimming extra payload.`;
    } else if (!aiComputeReady) {
      bottleneck = "pcb";
      hint = "Eco PCB mode does not supply enough power for the Station 3 AI Vision processor. Switch the PCB power profile to Balanced (56 W).";
    } else if (powerBudgetWh < 140) {
      bottleneck = "battery";
      hint = "Usable Power Budget is under 140 Wh\u2014not enough for a coastal round trip! Increase LiPo battery capacity (around 8,000\u20139,500 mAh) or switch PCB off Overclock.";
    }
    return {
      batteryWh,
      batteryWeightKg,
      totalWeightKg,
      maxTakeoffKg,
      pcbWatts,
      aiComputeReady,
      powerBudgetWh,
      maxWeightKg: totalWeightKg,
      bottleneck,
      hint,
      passed: bottleneck === null
    };
  }
  function evaluateAero(params, hw) {
    const weightPenalty = Math.max(0, (hw.totalWeightKg - 3.6) * 6.5);
    const stallRisk = params.airfoilAngleDeg > 10;
    const spanFactor = 1 - Math.abs(params.wingspanM - 2.1) * 0.24;
    const angleFactor = stallRisk ? 0.55 - (params.airfoilAngleDeg - 10) * 0.08 : 1 - Math.abs(params.airfoilAngleDeg - 6.5) * 0.075;
    const speedDragPenalty = Math.pow(Math.max(0, params.cruiseSpeedKts - 36) / 22, 2) * 0.25;
    const liftToDrag = Number(
      Math.max(3.5, 14.8 * spanFactor * angleFactor * (1 - speedDragPenalty)).toFixed(1)
    );
    const speedStab = Math.min(100, 42 + (params.cruiseSpeedKts - 22) * 2.4);
    const gustSpanPenalty = Math.max(0, (params.wingspanM - 2.25) * 34);
    const stallPenalty = stallRisk ? (params.airfoilAngleDeg - 10) * 14 + 18 : 0;
    const lowLiftPenalty = params.airfoilAngleDeg < 4 ? (4 - params.airfoilAngleDeg) * 12 : 0;
    const flightStability = Math.round(
      Math.max(15, Math.min(99, speedStab - gustSpanPenalty - stallPenalty - lowLiftPenalty))
    );
    const rawRange = liftToDrag / 14.5 * 78 + Math.min(18, (hw.powerBudgetWh - 120) * 0.25) - weightPenalty - Math.max(0, (params.cruiseSpeedKts - 44) * 2.1);
    const rangeEfficiency = Math.round(Math.max(20, Math.min(99, rawRange)));
    const estimatedRangeKm = Number((rangeEfficiency / 100 * 46).toFixed(1));
    let bottleneck = null;
    let hint = null;
    if (stallRisk) {
      bottleneck = "airfoil";
      hint = "Stall Alert! Tilting the airfoil above 10\xB0 causes storm air to separate from the wing. Lower Airfoil Angle into the sweet spot (5\xB0\u20138\xB0).";
    } else if (params.airfoilAngleDeg < 4) {
      bottleneck = "airfoil";
      hint = "Airfoil Angle is too flat to lift your drone weight smoothly. Raise it to around 5\xB0\u20138\xB0 for strong, steady lift.";
    } else if (flightStability < 78) {
      bottleneck = "stability";
      hint = params.wingspanM > 2.25 ? "Extra-wide wings catch heavy typhoon crosswinds! Trim Wingspan to 1.8\u20132.2 m and keep Cruise Speed near 36\u201342 kts." : "Cruise Speed is too slow to punch through 35-knot typhoon gusts! Increase Cruise Speed to 36\u201342 kts for steady flight.";
    } else if (rangeEfficiency < 75) {
      bottleneck = "range";
      hint = params.cruiseSpeedKts > 44 ? "Flying too fast creates heavy air drag that drains the battery! Ease Cruise Speed back to 36\u201342 kts and widen Wingspan to ~2.0 m." : "Wing Lift-to-Drag is too low for a single-charge round trip. Try a Wingspan around 1.9\u20132.2 m and Airfoil Angle near 6\xB0\u20137\xB0.";
    }
    return {
      liftToDrag,
      flightStability,
      rangeEfficiency,
      stallRisk,
      estimatedRangeKm,
      bottleneck,
      hint,
      passed: bottleneck === null
    };
  }
  function evaluateAiVision(params) {
    const conf = params.confidenceThreshold;
    const lowPct = params.lowLightSamplePct;
    const dayDataQuality = lowPct > 60 ? 96 - (lowPct - 60) * 1.4 : 96;
    const confRecallPenalty = conf > 0.78 ? (conf - 0.78) * 95 : 0;
    const daylightAccuracy = Math.round(
      Math.max(40, Math.min(99, dayDataQuality - confRecallPenalty + (params.thermalFusion ? 2 : 0)))
    );
    const lowDataQuality = lowPct < 45 ? 48 + lowPct / 45 * 40 : 88 + Math.min(6, (lowPct - 45) * 0.35);
    const thermalBonus = params.thermalFusion ? 11 : 0;
    const lowLightAccuracy = Math.round(
      Math.max(32, Math.min(99, lowDataQuality + thermalBonus - confRecallPenalty * 1.15))
    );
    const rawFalseAlarm = conf < 0.62 ? 8 + (0.62 - conf) * 95 : Math.max(2, 8 - (conf - 0.62) * 20);
    const falseAlarmRate = Math.round(
      Math.max(1, Math.min(65, rawFalseAlarm - (params.thermalFusion ? 3 : 0)))
    );
    const biasGap = Math.max(0, daylightAccuracy - lowLightAccuracy);
    const detectionAccuracy = Math.round(
      Math.max(20, Math.min(99, daylightAccuracy * 0.4 + lowLightAccuracy * 0.6 - falseAlarmRate * 0.35))
    );
    let bottleneck = null;
    let hint = null;
    if (lowLightAccuracy < 85) {
      bottleneck = "bias";
      hint = !params.thermalFusion && lowPct >= 42 ? "Training balance is much better, but dark storm clouds still hide survivors! Enable Thermal + Visual Fusion so the CNN spots warm heat signatures." : `Low-Light Bias detected! Your CNN only hits ${lowLightAccuracy}% in dark storm zones. Rebalance the training dataset to 45%\u201355% Low-Light samples and enable Thermal Fusion.`;
    } else if (daylightAccuracy < 85) {
      bottleneck = "daylight";
      hint = conf > 0.78 ? "Confidence Threshold is too strict\u2014the AI is ignoring real survivors! Lower Confidence Threshold into the 0.60\u20130.75 range." : "Too few daylight samples left in the dataset! Keep Low-Light Training Share around 45%\u201355% so both day and storm zones stay accurate.";
    } else if (falseAlarmRate > 12) {
      bottleneck = "falseAlarm";
      hint = `False alarms (${falseAlarmRate}%) are too high\u2014the drones will waste battery inspecting whitecap waves! Raise Confidence Threshold to 0.62\u20130.75.`;
    }
    return {
      daylightAccuracy,
      lowLightAccuracy,
      falseAlarmRate,
      detectionAccuracy,
      biasGap,
      bottleneck,
      hint,
      passed: bottleneck === null
    };
  }
  function reachableCommunities(links, disabledNodeId) {
    const adj = /* @__PURE__ */ new Map();
    for (const node of MESH_NODES) {
      if (node.id !== disabledNodeId) {
        adj.set(node.id, []);
      }
    }
    for (const link of links) {
      if (link.a === disabledNodeId || link.b === disabledNodeId) continue;
      adj.get(link.a)?.push(link.b);
      adj.get(link.b)?.push(link.a);
    }
    const visited = /* @__PURE__ */ new Set();
    const queue = [];
    if (disabledNodeId !== "base") {
      visited.add("base");
      queue.push("base");
    }
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const next of adj.get(cur) || []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    const reached = /* @__PURE__ */ new Set();
    for (const node of MESH_NODES) {
      if (node.kind === "community" && visited.has(node.id)) {
        reached.add(node.id);
      }
    }
    return reached;
  }
  function evaluateMesh(links) {
    const communities = MESH_NODES.filter((n) => n.kind === "community");
    const totalCommunities = communities.length;
    const maxLinks = 10;
    const baseReached = reachableCommunities(links, null);
    const withoutNorth = reachableCommunities(links, "relay_n");
    const withoutSouth = reachableCommunities(links, "relay_s");
    const connectedCommunities = baseReached.size;
    const survivesNorthDropout = withoutNorth.size === totalCommunities;
    const survivesSouthDropout = withoutSouth.size === totalCommunities;
    const redundantPaths = survivesNorthDropout && survivesSouthDropout;
    let resilience = connectedCommunities / totalCommunities * 45;
    if (survivesNorthDropout) resilience += 24;
    if (survivesSouthDropout) resilience += 24;
    if (links.length <= maxLinks && redundantPaths) {
      resilience += Math.max(0, 7 - Math.max(0, links.length - 6));
    }
    const networkResilience = Math.round(Math.max(0, Math.min(99, resilience)));
    let bottleneck = null;
    let hint = null;
    if (connectedCommunities < totalCommunities) {
      bottleneck = "disconnected";
      hint = "Not all stranded communities are linked to Base Command! Tap pairs of nodes on the map (or use the Quick Links below) to connect all 3 communities.";
    } else if (links.length > maxLinks) {
      bottleneck = "tooManyLinks";
      hint = `Too many radio links (${links.length}/${maxLinks}) cause interference! Remove an extra link by tapping its two nodes again.`;
    } else if (!survivesNorthDropout) {
      bottleneck = "northDropout";
      hint = "Single-point failure! If North Buoy fails in the typhoon, communities lose signal. Add a backup route through South Buoy (Base \u2194 South Buoy \u2194 Coral Cove).";
    } else if (!survivesSouthDropout) {
      bottleneck = "southDropout";
      hint = "Single-point failure! If South Buoy drops out, signal breaks. Ensure a second route exists through North Buoy (Base \u2194 North Buoy \u2194 Harbor Clinic).";
    }
    return {
      connectedCommunities,
      totalCommunities,
      survivesNorthDropout,
      survivesSouthDropout,
      redundantPaths,
      linkCount: links.length,
      maxLinks,
      networkResilience,
      bottleneck,
      hint,
      passed: bottleneck === null
    };
  }
  function getReachableNodeIds(links, disabledNodeId) {
    const adj = /* @__PURE__ */ new Map();
    for (const node of MESH_NODES) {
      if (node.id !== disabledNodeId) adj.set(node.id, []);
    }
    for (const link of links) {
      if (link.a === disabledNodeId || link.b === disabledNodeId) continue;
      adj.get(link.a)?.push(link.b);
      adj.get(link.b)?.push(link.a);
    }
    const visited = /* @__PURE__ */ new Set();
    const queue = [];
    if (disabledNodeId !== "base") {
      visited.add("base");
      queue.push("base");
    }
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const next of adj.get(cur) || []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    return visited;
  }

  // src/stationUI.ts
  function term(id, label) {
    return `<button type="button" class="term-link" data-term="${id}">${label}</button>`;
  }
  var QUICK_MESH_LINKS = [
    { a: "base", b: "relay_n", label: "Base \u2194 North Buoy" },
    { a: "base", b: "relay_s", label: "Base \u2194 South Buoy" },
    { a: "relay_n", b: "c_harbor", label: "North \u2194 Harbor" },
    { a: "relay_s", b: "c_cove", label: "South \u2194 Coral Cove" },
    { a: "relay_s", b: "c_ridge", label: "South \u2194 Beacon Ridge" },
    { a: "c_harbor", b: "c_ridge", label: "Harbor \u2194 Beacon" },
    { a: "c_ridge", b: "c_cove", label: "Beacon \u2194 Coral Cove" },
    { a: "relay_n", b: "c_ridge", label: "North \u2194 Beacon" }
  ];
  var StationUI = class {
    container;
    cb;
    constructor(container, cb) {
      this.container = container;
      this.cb = cb;
      this.container.addEventListener("input", this.handleInput);
      this.container.addEventListener("click", this.handleClick);
      this.container.addEventListener("pointerover", this.handlePointerOver);
      this.container.addEventListener("pointerout", this.handlePointerOut);
    }
    handleInput = (ev) => {
      const el = ev.target;
      if (!el || el.tagName !== "INPUT") return;
      const val = Number(el.value);
      switch (el.id) {
        case "ctrl-battery":
          this.cb.onHardwareChange({ batteryMah: val });
          break;
        case "ctrl-payload":
          this.cb.onHardwareChange({ payloadKg: val });
          break;
        case "ctrl-wingspan":
          this.cb.onAeroChange({ wingspanM: val });
          break;
        case "ctrl-airfoil":
          this.cb.onAeroChange({ airfoilAngleDeg: val });
          break;
        case "ctrl-speed":
          this.cb.onAeroChange({ cruiseSpeedKts: val });
          break;
        case "ctrl-conf":
          this.cb.onAiChange({ confidenceThreshold: val });
          break;
        case "ctrl-lowlight":
          this.cb.onAiChange({ lowLightSamplePct: val });
          break;
      }
    };
    handleClick = (ev) => {
      const target = ev.target?.closest("button");
      if (!target) return;
      if (target.dataset.term) {
        this.cb.onShowTerm(target.dataset.term, target);
        return;
      }
      if (target.dataset.pcb) {
        this.cb.onHardwareChange({ pcbPowerMode: target.dataset.pcb });
        return;
      }
      if (target.id === "btn-toggle-thermal") {
        this.cb.onAiChange({ thermalFusion: target.dataset.on !== "true" });
        return;
      }
      if (target.dataset.linkA && target.dataset.linkB) {
        this.cb.onToggleLink(target.dataset.linkA, target.dataset.linkB);
        return;
      }
      if (target.dataset.dropout) {
        this.cb.onToggleDropout(target.dataset.dropout);
        return;
      }
      if (target.dataset.verify) {
        this.cb.onVerifyStation(Number(target.dataset.verify));
        return;
      }
      if (target.id === "btn-panel-launch") {
        this.cb.onLaunchFleet();
        return;
      }
      if (target.id === "btn-station-help") {
        this.cb.onAskMentor();
      }
    };
    handlePointerOver = (ev) => {
      if (ev.pointerType === "touch") return;
      const t = ev.target?.closest("[data-term]");
      if (t?.dataset.term) {
        this.cb.onShowTerm(t.dataset.term, t);
      }
    };
    handlePointerOut = (ev) => {
      if (ev.pointerType === "touch") return;
      const t = ev.target?.closest("[data-term]");
      if (t) {
        this.cb.onHideTerm();
      }
    };
    render(state) {
      const s = state.activeStation;
      const isVerified = state.verified[s];
      let bodyHtml = "";
      if (s === 1) bodyHtml = this.renderHardware(state);
      else if (s === 2) bodyHtml = this.renderAero(state);
      else if (s === 3) bodyHtml = this.renderAi(state);
      else bodyHtml = this.renderMesh(state);
      const launchBtn = state.allVerified ? `<button id="btn-panel-launch" class="btn-primary btn-emerald" type="button" ${state.isFlying ? "disabled" : ""}>${state.isFlying ? "FLEET IN FLIGHT..." : "\u25B6 LAUNCH AUTONOMOUS FLEET"}</button>` : "";
      const verifyLabel = isVerified ? `\u2713 STATION 0${s} VERIFIED (RE-CHECK)` : `VERIFY & LOCK STATION 0${s}`;
      this.container.innerHTML = `
      ${bodyHtml}
      <div class="station-footer">
        <button class="btn-primary" data-verify="${s}" type="button" ${state.isFlying ? "disabled" : ""}>${verifyLabel}</button>
        ${launchBtn}
      </div>
    `;
    }
    renderHardware(st) {
      const { hw, hwMetrics: m } = st;
      const weightStatus = m.totalWeightKg > m.maxTakeoffKg ? "bad" : "ok";
      const powerStatus = m.powerBudgetWh < 140 ? "warn" : "ok";
      const payloadStatus = hw.payloadKg < 1.2 ? "warn" : "ok";
      const pcbStatus = m.aiComputeReady ? "ok" : "warn";
      return `
      <div class="station-head">
        <div>
          <div class="station-kicker">STATION 01 \xB7 HARDWARE</div>
          <h2 class="station-title">PCB &amp; Battery Sizing</h2>
        </div>
        <button id="btn-station-help" class="icon-btn" type="button" title="Station Guide">i</button>
      </div>
      <p class="station-goal">
        Balance ${term("lipo", "LiPo battery")} energy, ${term("pcb", "PCB")} power draw, and medical ${term("payload", "payload")} without exceeding takeoff weight.
      </p>

      <div class="ctrl-group">
        <div class="ctrl-card ${m.bottleneck === "battery" || m.bottleneck === "weight" ? "is-bottleneck" : ""}">
          <div class="ctrl-row">
            <label class="ctrl-label" for="ctrl-battery">LiPo Battery Capacity</label>
            <span class="ctrl-val">${hw.batteryMah.toLocaleString()} mAh (${m.batteryWh} Wh)</span>
          </div>
          <input id="ctrl-battery" type="range" min="4000" max="12000" step="250" value="${hw.batteryMah}" />
        </div>

        <div class="ctrl-card ${m.bottleneck === "pcb" ? "is-bottleneck" : ""}">
          <div class="ctrl-row">
            <span class="ctrl-label">${term("pcb", "PCB")} Avionics Power Profile</span>
            <span class="ctrl-val">${m.pcbWatts} W</span>
          </div>
          <div class="seg-group">
            <button type="button" class="seg-btn ${hw.pcbPowerMode === "eco" ? "is-selected" : ""}" data-pcb="eco">
              Eco<small>38W \xB7 No AI</small>
            </button>
            <button type="button" class="seg-btn ${hw.pcbPowerMode === "balanced" ? "is-selected" : ""}" data-pcb="balanced">
              Balanced<small>56W \xB7 AI Ready</small>
            </button>
            <button type="button" class="seg-btn ${hw.pcbPowerMode === "overclock" ? "is-selected" : ""}" data-pcb="overclock">
              Overclock<small>82W \xB7 Max</small>
            </button>
          </div>
        </div>

        <div class="ctrl-card ${m.bottleneck === "payload" || m.bottleneck === "weight" ? "is-bottleneck" : ""}">
          <div class="ctrl-row">
            <label class="ctrl-label" for="ctrl-payload">Medical Aid Payload</label>
            <span class="ctrl-val">${hw.payloadKg.toFixed(1)} kg</span>
          </div>
          <input id="ctrl-payload" type="range" min="0.8" max="2.2" step="0.1" value="${hw.payloadKg}" />
        </div>
      </div>

      <div class="metrics-grid">
        <div class="metric-box ${weightStatus}">
          <div class="metric-name"><span>Takeoff Weight</span><span>Max ${m.maxTakeoffKg.toFixed(1)} kg</span></div>
          <div class="metric-val">${m.totalWeightKg.toFixed(2)} kg</div>
          <div class="metric-bar"><div class="metric-bar-fill" style="width:${Math.min(100, m.totalWeightKg / 5 * 100)}%"></div></div>
        </div>
        <div class="metric-box ${powerStatus}">
          <div class="metric-name"><span>Power Budget</span><span>Min 140 Wh</span></div>
          <div class="metric-val">${m.powerBudgetWh} Wh</div>
          <div class="metric-bar"><div class="metric-bar-fill" style="width:${Math.min(100, m.powerBudgetWh / 220 * 100)}%"></div></div>
        </div>
        <div class="metric-box ${payloadStatus}">
          <div class="metric-name"><span>Aid Kit Capacity</span><span>Min 1.2 kg</span></div>
          <div class="metric-val">${hw.payloadKg >= 1.2 ? "3 / 3 Kits" : "Understocked"}</div>
        </div>
        <div class="metric-box ${pcbStatus}">
          <div class="metric-name"><span>AI Compute Bus</span><span>Station 03</span></div>
          <div class="metric-val">${m.aiComputeReady ? "ONLINE" : "LOW PWR"}</div>
        </div>
      </div>
    `;
    }
    renderAero(st) {
      const { aero, aeroMetrics: m, hwMetrics } = st;
      const stabStatus = m.flightStability >= 78 ? "ok" : "warn";
      const rangeStatus = m.rangeEfficiency >= 75 ? "ok" : "warn";
      const ldStatus = m.stallRisk ? "bad" : m.liftToDrag >= 11 ? "ok" : "warn";
      const angleRad = -aero.airfoilAngleDeg * Math.PI / 180;
      const cx = 115;
      const cy = 32;
      const x1 = cx - Math.cos(angleRad) * 42;
      const y1 = cy - Math.sin(angleRad) * 42;
      const x2 = cx + Math.cos(angleRad) * 42;
      const y2 = cy + Math.sin(angleRad) * 42;
      return `
      <div class="station-head">
        <div>
          <div class="station-kicker">STATION 02 \xB7 AERODYNAMICS</div>
          <h2 class="station-title">Wing Efficiency</h2>
        </div>
        <button id="btn-station-help" class="icon-btn" type="button" title="Station Guide">i</button>
      </div>
      <div class="flow-in-bar">
        <span class="flow-chip">FROM 01 \u279C ${hwMetrics.powerBudgetWh} Wh</span>
        <span class="flow-chip">WEIGHT ${hwMetrics.totalWeightKg.toFixed(2)} kg</span>
      </div>
      <p class="station-goal">
        Tune ${term("airfoil", "airfoil angle")} and wingspan for high ${term("liftToDrag", "Lift-to-Drag")} without stalling in 35-knot typhoon gusts.
      </p>

      <div class="diagram-box">
        <svg viewBox="0 0 230 62" width="100%" height="56" aria-label="Airfoil angle preview">
          <line x1="12" y1="32" x2="218" y2="32" stroke="rgba(148,163,184,0.25)" stroke-dasharray="4 4" />
          <line x1="18" y1="18" x2="54" y2="18" stroke="#38bdf8" stroke-width="1.5" />
          <line x1="18" y1="44" x2="54" y2="44" stroke="#38bdf8" stroke-width="1.5" />
          <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
                stroke="${m.stallRisk ? "#fb7185" : "#34d399"}" stroke-width="7" stroke-linecap="round" />
          <text x="172" y="20" fill="${m.stallRisk ? "#fb7185" : "#7dd3fc"}" font-size="10" font-family="Space Mono, monospace">
            ${m.stallRisk ? "STALL!" : `AoA ${aero.airfoilAngleDeg}\xB0`}
          </text>
          <text x="172" y="48" fill="#94a3b8" font-size="10" font-family="Space Mono, monospace">L/D ${m.liftToDrag}</text>
        </svg>
        <div class="diagram-caption">
          <span>Wind Tunnel Preview (35 kt Gusts)</span>
          <span>Est. Range: ${m.estimatedRangeKm} km</span>
        </div>
      </div>

      <div class="ctrl-group">
        <div class="ctrl-card ${m.bottleneck === "stability" || m.bottleneck === "range" ? "is-bottleneck" : ""}">
          <div class="ctrl-row">
            <label class="ctrl-label" for="ctrl-wingspan">Wingspan</label>
            <span class="ctrl-val">${aero.wingspanM.toFixed(1)} m</span>
          </div>
          <input id="ctrl-wingspan" type="range" min="1.2" max="2.6" step="0.1" value="${aero.wingspanM}" />
        </div>

        <div class="ctrl-card ${m.bottleneck === "airfoil" ? "is-bottleneck" : ""}">
          <div class="ctrl-row">
            <label class="ctrl-label" for="ctrl-airfoil">${term("airfoil", "Airfoil Angle")}</label>
            <span class="ctrl-val">${aero.airfoilAngleDeg}\xB0</span>
          </div>
          <input id="ctrl-airfoil" type="range" min="2" max="14" step="1" value="${aero.airfoilAngleDeg}" />
        </div>

        <div class="ctrl-card ${m.bottleneck === "stability" || m.bottleneck === "range" ? "is-bottleneck" : ""}">
          <div class="ctrl-row">
            <label class="ctrl-label" for="ctrl-speed">Cruise Airspeed</label>
            <span class="ctrl-val">${aero.cruiseSpeedKts} kts</span>
          </div>
          <input id="ctrl-speed" type="range" min="24" max="52" step="2" value="${aero.cruiseSpeedKts}" />
        </div>
      </div>

      <div class="metrics-grid">
        <div class="metric-box ${stabStatus}">
          <div class="metric-name"><span>Gust Stability</span><span>Min 78%</span></div>
          <div class="metric-val">${m.flightStability}%</div>
          <div class="metric-bar"><div class="metric-bar-fill" style="width:${m.flightStability}%"></div></div>
        </div>
        <div class="metric-box ${rangeStatus}">
          <div class="metric-name"><span>Range Efficiency</span><span>Min 75%</span></div>
          <div class="metric-val">${m.rangeEfficiency}%</div>
          <div class="metric-bar"><div class="metric-bar-fill" style="width:${m.rangeEfficiency}%"></div></div>
        </div>
        <div class="metric-box ${ldStatus}" style="grid-column: span 2;">
          <div class="metric-name"><span>${term("liftToDrag", "Lift-to-Drag Ratio")}</span><span>${m.stallRisk ? "STALL WARNING" : "LAMINAR FLOW"}</span></div>
          <div class="metric-val">${m.liftToDrag} : 1</div>
        </div>
      </div>
    `;
    }
    renderAi(st) {
      const { ai, aiMetrics: m, aeroMetrics } = st;
      const lowStatus = m.lowLightAccuracy >= 85 ? "ok" : "bad";
      const dayStatus = m.daylightAccuracy >= 85 ? "ok" : "warn";
      const faStatus = m.falseAlarmRate <= 12 ? "ok" : "warn";
      const dayPct = 100 - ai.lowLightSamplePct;
      return `
      <div class="station-head">
        <div>
          <div class="station-kicker">STATION 03 \xB7 AI VISION</div>
          <h2 class="station-title">CNN Survivor Audit</h2>
        </div>
        <button id="btn-station-help" class="icon-btn" type="button" title="Station Guide">i</button>
      </div>
      <div class="flow-in-bar">
        <span class="flow-chip">FROM 02 \u279C STAB ${aeroMetrics.flightStability}%</span>
        <span class="flow-chip">EFF ${aeroMetrics.rangeEfficiency}%</span>
      </div>
      <p class="station-goal">
        Audit the ${term("cnn", "CNN")} training dataset to eliminate ${term("lowLightBias", "low-light bias")} so survivors under dark storm clouds are detected accurately.
      </p>

      <div class="ctrl-group">
        <div class="ctrl-card ${m.bottleneck === "bias" || m.bottleneck === "daylight" ? "is-bottleneck" : ""}">
          <div class="ctrl-row">
            <label class="ctrl-label" for="ctrl-lowlight">Training Data: Low-Light Share</label>
            <span class="ctrl-val">${ai.lowLightSamplePct}% Storm / ${dayPct}% Day</span>
          </div>
          <input id="ctrl-lowlight" type="range" min="10" max="70" step="5" value="${ai.lowLightSamplePct}" />
        </div>

        <div class="ctrl-card ${m.bottleneck === "falseAlarm" || m.bottleneck === "daylight" ? "is-bottleneck" : ""}">
          <div class="ctrl-row">
            <label class="ctrl-label" for="ctrl-conf">CNN Confidence Threshold</label>
            <span class="ctrl-val">${ai.confidenceThreshold.toFixed(2)}</span>
          </div>
          <input id="ctrl-conf" type="range" min="0.35" max="0.95" step="0.05" value="${ai.confidenceThreshold}" />
        </div>

        <div class="ctrl-card ${m.bottleneck === "bias" && !ai.thermalFusion ? "is-bottleneck" : ""}">
          <button id="btn-toggle-thermal" class="toggle-btn ${ai.thermalFusion ? "is-on" : ""}" data-on="${ai.thermalFusion}" type="button">
            <span>IR Thermal + Visual Fusion</span>
            <span class="mono">${ai.thermalFusion ? "ENABLED \u2713" : "OFF"}</span>
          </button>
        </div>
      </div>

      <div class="metrics-grid">
        <div class="metric-box ${lowStatus}">
          <div class="metric-name"><span>Low-Light Acc.</span><span>Min 85%</span></div>
          <div class="metric-val">${m.lowLightAccuracy}%</div>
          <div class="metric-bar"><div class="metric-bar-fill" style="width:${m.lowLightAccuracy}%"></div></div>
        </div>
        <div class="metric-box ${dayStatus}">
          <div class="metric-name"><span>Daylight Acc.</span><span>Min 85%</span></div>
          <div class="metric-val">${m.daylightAccuracy}%</div>
          <div class="metric-bar"><div class="metric-bar-fill" style="width:${m.daylightAccuracy}%"></div></div>
        </div>
        <div class="metric-box ${faStatus}">
          <div class="metric-name"><span>False Alarms</span><span>Max 12%</span></div>
          <div class="metric-val">${m.falseAlarmRate}%</div>
        </div>
        <div class="metric-box ${m.passed ? "ok" : "warn"}">
          <div class="metric-name"><span>Bias Gap</span><span>Target \u226410%</span></div>
          <div class="metric-val">${m.biasGap}%</div>
        </div>
      </div>
    `;
    }
    renderMesh(st) {
      const { meshLinks, meshMetrics: m, aiMetrics, dropoutNodeId } = st;
      const connStatus = m.connectedCommunities === m.totalCommunities ? "ok" : "bad";
      const redStatus = m.redundantPaths ? "ok" : "warn";
      const quickBtns = QUICK_MESH_LINKS.map((item) => {
        const linked = hasLink(meshLinks, item.a, item.b);
        return `<button type="button" class="mesh-btn ${linked ? "is-linked" : ""}" data-link-a="${item.a}" data-link-b="${item.b}">
        <span>${item.label}</span>
        <span>${linked ? "ON" : "+"}</span>
      </button>`;
      }).join("");
      return `
      <div class="station-head">
        <div>
          <div class="station-kicker">STATION 04 \xB7 MESH NETWORK</div>
          <h2 class="station-title">Resilient Packet Routing</h2>
        </div>
        <button id="btn-station-help" class="icon-btn" type="button" title="Station Guide">i</button>
      </div>
      <div class="flow-in-bar">
        <span class="flow-chip">FROM 03 \u279C AI ACC ${aiMetrics.detectionAccuracy}%</span>
        <span class="flow-chip">LINKS ${m.linkCount}/${m.maxLinks}</span>
      </div>
      <p class="station-goal">
        Tap two nodes on the map (or buttons below) to build a ${term("meshRouting", "mesh network")} with ${term("redundancy", "redundant paths")} that survives any buoy dropout.
      </p>

      <div class="ctrl-card ${!m.redundantPaths ? "is-bottleneck" : ""}">
        <div class="ctrl-row">
          <span class="ctrl-label">Radio Links (Tap to Toggle)</span>
          <span class="ctrl-val">${m.linkCount} / ${m.maxLinks}</span>
        </div>
        <div class="quick-links">${quickBtns}</div>
      </div>

      <div class="ctrl-card">
        <div class="ctrl-row">
          <span class="ctrl-label">Storm Fault Test (Simulate Dropout)</span>
          <span class="ctrl-val">${dropoutNodeId ? "TESTING" : "NORMAL"}</span>
        </div>
        <div class="quick-links">
          <button type="button" class="btn-amber btn-sm ${dropoutNodeId === "relay_n" ? "is-active" : ""}" data-dropout="relay_n">
            ${dropoutNodeId === "relay_n" ? "Restore North Buoy" : "Drop North Buoy"}
          </button>
          <button type="button" class="btn-amber btn-sm ${dropoutNodeId === "relay_s" ? "is-active" : ""}" data-dropout="relay_s">
            ${dropoutNodeId === "relay_s" ? "Restore South Buoy" : "Drop South Buoy"}
          </button>
        </div>
      </div>

      <div class="metrics-grid">
        <div class="metric-box ${connStatus}">
          <div class="metric-name"><span>Communities</span><span>Target 3/3</span></div>
          <div class="metric-val">${m.connectedCommunities} / ${m.totalCommunities}</div>
        </div>
        <div class="metric-box ${redStatus}">
          <div class="metric-name"><span>Backup Paths</span><span>Fault Tolerant</span></div>
          <div class="metric-val">${m.redundantPaths ? "RESILIENT \u2713" : "FRAGILE"}</div>
        </div>
      </div>
    `;
    }
  };

  // src/tacticalMap.ts
  var TacticalMapView = class {
    canvas;
    ctx;
    mapImg = new Image();
    droneImg = new Image();
    mapLoaded = false;
    droneLoaded = false;
    width = 640;
    height = 480;
    dpr = 1;
    streaks = [];
    onNodeClick;
    // Image draw rect for accurate normalized coordinate mapping
    drawX = 0;
    drawY = 0;
    drawW = 640;
    drawH = 480;
    constructor(canvas, onNodeClick) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D canvas context unavailable");
      this.ctx = ctx;
      this.onNodeClick = onNodeClick;
      this.mapImg.onload = () => {
        this.mapLoaded = true;
      };
      this.mapImg.src = "assets/backgrounds/coastal_map.png";
      this.droneImg.onload = () => {
        this.droneLoaded = true;
      };
      this.droneImg.src = "assets/sprites/rescue_drone.png";
      for (let i = 0; i < 34; i++) {
        this.streaks.push({
          x: Math.random(),
          y: Math.random(),
          len: 0.045 + Math.random() * 0.06,
          speed: 0.14 + Math.random() * 0.12,
          alpha: 0.14 + Math.random() * 0.22
        });
      }
      this.canvas.addEventListener("pointerdown", this.handlePointerDown);
      this.resize();
    }
    resize() {
      const rect = this.canvas.parentElement?.getBoundingClientRect();
      if (!rect || rect.width < 10 || rect.height < 10) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.round(rect.width);
      this.height = Math.round(rect.height);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.computeMapRect();
    }
    computeMapRect() {
      const imgAspect = 2;
      const viewAspect = this.width / Math.max(1, this.height);
      if (viewAspect > imgAspect) {
        this.drawW = this.width;
        this.drawH = this.width / imgAspect;
        this.drawX = 0;
        this.drawY = (this.height - this.drawH) * 0.5;
      } else {
        this.drawH = this.height;
        this.drawW = this.height * imgAspect;
        this.drawX = (this.width - this.drawW) * 0.5;
        this.drawY = 0;
      }
    }
    normToScreen(nx, ny) {
      const padX = Math.max(28, this.width * 0.06);
      const padY = Math.max(58, this.height * 0.11);
      const usableW = Math.max(120, this.width - padX * 2);
      const usableH = Math.max(120, this.height - padY * 1.75);
      const mapX = this.drawX + nx * this.drawW;
      const mapY = this.drawY + ny * this.drawH;
      const safeX = Math.max(padX, Math.min(this.width - padX, mapX));
      const safeY = Math.max(padY, Math.min(this.height - padY * 0.75, mapY));
      return {
        x: this.width < 520 ? padX + nx * usableW : safeX,
        y: this.width < 520 ? padY + ny * usableH : safeY
      };
    }
    handlePointerDown = (ev) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      let closest = null;
      let bestDist = 34;
      for (const node of MESH_NODES) {
        const pos = this.normToScreen(node.x, node.y);
        const d = Math.hypot(px - pos.x, py - pos.y);
        if (d < bestDist) {
          bestDist = d;
          closest = node;
        }
      }
      if (closest) {
        this.onNodeClick(closest.id);
      }
    };
    updateWind(dt) {
      for (const s of this.streaks) {
        s.x -= s.speed * dt;
        s.y += s.speed * 0.42 * dt;
        if (s.x < -0.1) {
          s.x = 1.1;
          s.y = Math.random();
        }
        if (s.y > 1.1) {
          s.y = -0.1;
          s.x = Math.random();
        }
      }
    }
    render(state) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.fillStyle = "#06101f";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.mapLoaded) {
        ctx.drawImage(this.mapImg, this.drawX, this.drawY, this.drawW, this.drawH);
        const grad = ctx.createRadialGradient(
          this.width * 0.5,
          this.height * 0.5,
          this.width * 0.2,
          this.width * 0.5,
          this.height * 0.5,
          this.width * 0.78
        );
        grad.addColorStop(0, "rgba(6, 16, 31, 0.08)");
        grad.addColorStop(1, "rgba(4, 10, 20, 0.55)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      ctx.strokeStyle = "rgba(56, 189, 248, 0.07)";
      ctx.lineWidth = 1;
      const gridStep = 48;
      for (let x = gridStep; x < this.width; x += gridStep) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
        ctx.stroke();
      }
      for (let y = gridStep; y < this.height; y += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
        ctx.stroke();
      }
      this.drawLowLightZones(ctx, state);
      this.drawRadarAndWind(ctx, state);
      if (state.screen === "playing") {
        if (state.activeStation === 1) {
          this.drawHardwareRangeOverlay(ctx, state);
        } else if (state.activeStation === 2) {
          this.drawAeroCorridorOverlay(ctx, state);
        } else if (state.activeStation === 3) {
          this.drawAiVisionOverlay(ctx, state);
        }
      }
      this.drawMeshLinks(ctx, state);
      this.drawNodes(ctx, state);
      if (state.screen === "flying" || state.screen === "gameover") {
        this.drawDrones(ctx, state);
      }
      ctx.restore();
    }
    drawLowLightZones(ctx, state) {
      const emphasize = state.activeStation === 3 && state.screen === "playing";
      for (const node of MESH_NODES) {
        if (!node.lowLight) continue;
        const p = this.normToScreen(node.x, node.y);
        const r = Math.min(this.width, this.height) * (emphasize ? 0.17 : 0.13);
        const g = ctx.createRadialGradient(p.x, p.y, r * 0.15, p.x, p.y, r);
        g.addColorStop(0, emphasize ? "rgba(2, 6, 20, 0.72)" : "rgba(2, 6, 20, 0.45)");
        g.addColorStop(1, "rgba(2, 6, 20, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        if (emphasize) {
          ctx.save();
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 0.78, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    drawRadarAndWind(ctx, state) {
      const base = MESH_NODES[0];
      const bp = this.normToScreen(base.x, base.y);
      const sweepAngle = state.time * 0.65 % (Math.PI * 2);
      const maxR = Math.max(this.width, this.height) * 0.85;
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.rotate(sweepAngle);
      const sweepGrad = ctx.createLinearGradient(0, 0, maxR * 0.45, 0);
      sweepGrad.addColorStop(0, "rgba(56, 189, 248, 0.12)");
      sweepGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = sweepGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR * 0.45, -0.22, 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      const aeroHighlight = state.activeStation === 2 && state.screen === "playing";
      ctx.save();
      ctx.lineCap = "round";
      for (const s of this.streaks) {
        const x1 = s.x * this.width;
        const y1 = s.y * this.height;
        const dx = -s.len * this.width;
        const dy = s.len * 0.42 * this.width;
        ctx.strokeStyle = aeroHighlight ? `rgba(125, 211, 252, ${Math.min(0.65, s.alpha * 1.9)})` : `rgba(148, 163, 184, ${s.alpha})`;
        ctx.lineWidth = aeroHighlight ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 + dx, y1 + dy);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawHardwareRangeOverlay(ctx, state) {
      const base = this.normToScreen(MESH_NODES[0].x, MESH_NODES[0].y);
      const ratio = Math.max(0.28, Math.min(1.15, state.hwMetrics.powerBudgetWh / 160));
      const maxDist = Math.hypot(this.width * 0.72, this.height * 0.38);
      const r = maxDist * ratio;
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = state.hwMetrics.passed ? "rgba(52, 211, 153, 0.75)" : "rgba(251, 191, 36, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(base.x, base.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = state.hwMetrics.passed ? "rgba(52, 211, 153, 0.05)" : "rgba(251, 191, 36, 0.05)";
      ctx.fill();
      ctx.restore();
    }
    drawAeroCorridorOverlay(ctx, state) {
      const base = this.normToScreen(MESH_NODES[0].x, MESH_NODES[0].y);
      const wobble = (100 - state.aeroMetrics.flightStability) * 0.25;
      ctx.save();
      ctx.strokeStyle = state.aeroMetrics.passed ? "rgba(52, 211, 153, 0.65)" : "rgba(251, 191, 36, 0.7)";
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 6]);
      for (const node of MESH_NODES) {
        if (node.kind !== "community") continue;
        const target = this.normToScreen(node.x, node.y);
        const midX = (base.x + target.x) * 0.5;
        const midY = (base.y + target.y) * 0.5 + Math.sin(state.time * 4.5 + node.x * 8) * wobble;
        ctx.beginPath();
        ctx.moveTo(base.x, base.y);
        ctx.quadraticCurveTo(midX, midY, target.x, target.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawAiVisionOverlay(ctx, state) {
      ctx.save();
      for (const node of MESH_NODES) {
        if (node.kind !== "community") continue;
        const p = this.normToScreen(node.x, node.y);
        const acc = node.lowLight ? state.aiMetrics.lowLightAccuracy : state.aiMetrics.daylightAccuracy;
        const ok = acc >= 85;
        const box = 24;
        ctx.strokeStyle = ok ? "#34d399" : "#fbbf24";
        ctx.lineWidth = 2;
        const c = 8;
        ctx.beginPath();
        ctx.moveTo(p.x - box, p.y - box + c);
        ctx.lineTo(p.x - box, p.y - box);
        ctx.lineTo(p.x - box + c, p.y - box);
        ctx.moveTo(p.x + box - c, p.y - box);
        ctx.lineTo(p.x + box, p.y - box);
        ctx.lineTo(p.x + box, p.y - box + c);
        ctx.moveTo(p.x - box, p.y + box - c);
        ctx.lineTo(p.x - box, p.y + box);
        ctx.lineTo(p.x - box + c, p.y + box);
        ctx.moveTo(p.x + box - c, p.y + box);
        ctx.lineTo(p.x + box, p.y + box);
        ctx.lineTo(p.x + box, p.y + box - c);
        ctx.stroke();
        ctx.font = '700 11px "Space Mono", monospace';
        const tag = `${node.lowLight ? "LOW-LIGHT" : "DAY"} ${acc}%`;
        const tw = ctx.measureText(tag).width + 10;
        ctx.fillStyle = "rgba(7, 16, 29, 0.9)";
        ctx.fillRect(p.x - tw * 0.5, p.y - box - 20, tw, 16);
        ctx.fillStyle = ok ? "#34d399" : "#fbbf24";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(tag, p.x, p.y - box - 12);
      }
      ctx.restore();
    }
    drawMeshLinks(ctx, state) {
      const prominent = state.screen === "playing" && state.activeStation === 4 || state.screen === "flying" || state.screen === "gameover";
      const reachable = getReachableNodeIds(state.meshLinks, state.dropoutNodeId);
      const nodeMap = new Map(MESH_NODES.map((n) => [n.id, n]));
      ctx.save();
      for (const link of state.meshLinks) {
        const a = nodeMap.get(link.a);
        const b = nodeMap.get(link.b);
        if (!a || !b) continue;
        const pa = this.normToScreen(a.x, a.y);
        const pb = this.normToScreen(b.x, b.y);
        const broken = link.a === state.dropoutNodeId || link.b === state.dropoutNodeId;
        const active = !broken && reachable.has(link.a) && reachable.has(link.b);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        if (broken) {
          ctx.setLineDash([4, 6]);
          ctx.strokeStyle = "rgba(251, 113, 133, 0.55)";
          ctx.lineWidth = 2;
        } else if (active) {
          ctx.setLineDash([]);
          ctx.strokeStyle = prominent ? "rgba(52, 211, 153, 0.75)" : "rgba(56, 189, 248, 0.25)";
          ctx.lineWidth = prominent ? 2.6 : 1.4;
        } else {
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = "rgba(251, 191, 36, 0.5)";
          ctx.lineWidth = 2;
        }
        ctx.stroke();
        if (prominent && active && state.screen === "playing") {
          const t = (state.time * 0.45 + (a.x + b.y)) % 1;
          const px = pa.x + (pb.x - pa.x) * t;
          const py = pa.y + (pb.y - pa.y) * t;
          ctx.fillStyle = "#6ee7b7";
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (const pkt of state.packets) {
        const a = nodeMap.get(pkt.fromId);
        const b = nodeMap.get(pkt.toId);
        if (!a || !b) continue;
        const pa = this.normToScreen(a.x, a.y);
        const pb = this.normToScreen(b.x, b.y);
        const px = pa.x + (pb.x - pa.x) * pkt.t;
        const py = pa.y + (pb.y - pa.y) * pkt.t;
        ctx.fillStyle = pkt.color;
        ctx.shadowColor = pkt.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    }
    drawNodes(ctx, state) {
      const reachable = getReachableNodeIds(state.meshLinks, state.dropoutNodeId);
      const inMeshStation = state.screen === "playing" && state.activeStation === 4;
      ctx.save();
      for (const node of MESH_NODES) {
        const p = this.normToScreen(node.x, node.y);
        const isDropout = node.id === state.dropoutNodeId;
        const isSelected = node.id === state.selectedNodeId;
        const isDelivered = state.deliveredIds.has(node.id);
        const isConnected = reachable.has(node.id);
        let color = "#38bdf8";
        let radius = 10;
        if (node.kind === "base") {
          color = "#38bdf8";
          radius = 12;
        } else if (node.kind === "relay") {
          color = isDropout ? "#fb7185" : isConnected ? "#34d399" : "#94a3b8";
          radius = 9;
        } else {
          color = isDelivered ? "#34d399" : isConnected || !inMeshStation ? "#fbbf24" : "#fb7185";
          radius = 11;
        }
        const pulse = 1 + Math.sin(state.time * 3.5 + node.x * 10) * 0.22;
        ctx.strokeStyle = isSelected ? "#ffffff" : color;
        ctx.globalAlpha = isSelected ? 0.95 : 0.45;
        ctx.lineWidth = isSelected ? 3 : 1.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, (radius + 6) * (isSelected ? 1.15 : pulse), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#07101d";
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = color;
        if (node.kind === "base") {
          ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
        } else if (node.kind === "community") {
          ctx.fillRect(p.x - 5, p.y - 1.5, 10, 3);
          ctx.fillRect(p.x - 1.5, p.y - 5, 3, 10);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.font = '700 11px "Chakra Petch", sans-serif';
        const label = isDropout ? `${node.label} (OFFLINE)` : isDelivered ? `${node.label} \u2713` : node.label;
        const tw = ctx.measureText(label).width + 12;
        const ly = p.y + radius + 14;
        ctx.fillStyle = "rgba(6, 14, 26, 0.88)";
        ctx.beginPath();
        ctx.roundRect(p.x - tw * 0.5, ly - 9, tw, 18, 4);
        ctx.fill();
        ctx.strokeStyle = isDropout ? "rgba(251, 113, 133, 0.6)" : "rgba(56, 189, 248, 0.25)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = isDropout ? "#fda4af" : isDelivered ? "#6ee7b7" : "#f1f5f9";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, p.x, ly);
      }
      ctx.restore();
    }
    drawDrones(ctx, state) {
      ctx.save();
      for (const d of state.drones) {
        const p = this.normToScreen(d.x, d.y);
        if (d.phase === "scanning") {
          ctx.save();
          ctx.translate(p.x, p.y);
          const sweep = Math.sin(state.time * 9) * 0.35;
          ctx.rotate(d.angle + sweep);
          const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
          grad.addColorStop(0, "rgba(56, 189, 248, 0.55)");
          grad.addColorStop(1, "rgba(56, 189, 248, 0.02)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, 52, -0.5, 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        if (d.phase === "delivering") {
          const ringR = 14 + state.time * 40 % 28;
          ctx.strokeStyle = "rgba(52, 211, 153, 0.85)";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(d.angle + Math.PI / 2);
        const size = this.width < 520 ? 34 : 42;
        if (this.droneLoaded) {
          ctx.shadowColor = "rgba(56, 189, 248, 0.6)";
          ctx.shadowBlur = 10;
          ctx.drawImage(this.droneImg, -size * 0.5, -size * 0.5, size, size);
        } else {
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.lineTo(12, 10);
          ctx.lineTo(0, 5);
          ctx.lineTo(-12, 10);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }
  };

  // src/main.ts
  var DEFAULT_RECORD = {
    schemaVersion: 1,
    bestScore: 0,
    bestBatteryRemaining: 0,
    missionsCompleted: 0
  };
  var TUTORIAL_STEPS = [
    {
      tag: "STEP 1 OF 3 \xB7 WELCOME",
      text: "Welcome, Chief Systems Engineer! Typhoon Kestrel cut off Harbor Clinic, Beacon Ridge, and Coral Cove. Our goal: calibrate all 4 linked stations so our drone fleet delivers medical aid on a single charge.",
      cta: "Next: 4 Stations \u279C"
    },
    {
      tag: "STEP 2 OF 3 \xB7 LINKED PIPELINE",
      text: "Watch the top bar: verified outputs flow left to right\u2014Hardware power feeds Aerodynamics, which supports AI Vision and the Mesh Network. Passing each station check earns a +5% Battery Boost!",
      cta: "Next: Plain-Language Help \u279C"
    },
    {
      tag: "STEP 3 OF 3 \xB7 TOOLTIPS & CHECKS",
      text: "Tap any underlined blue term (like PCB, Lift-to-Drag, or Low-Light Bias) for a plain-language explanation. If a check fails, I\u2019ll highlight the exact bottleneck so you can tune and retry immediately.",
      cta: "Start Station 01 \u2713"
    }
  ];
  var STATION_BRIEFINGS = {
    1: {
      tag: "STATION 01 \xB7 HARDWARE",
      text: "Start with Hardware! Size the LiPo battery and PCB power mode so we carry at least 1.2 kg of medicine, keep total takeoff weight under 4.4 kg, and have \u2265140 Wh of usable energy for the coastal loop."
    },
    2: {
      tag: "STATION 02 \xB7 AERODYNAMICS",
      text: "Great power budget! Now shape the wings for 35-knot typhoon gusts. Keep Airfoil Angle below 10\xB0 to avoid stalling, and balance Wingspan + Cruise Speed for both Gust Stability (\u226578%) and Range Efficiency (\u226575%)."
    },
    3: {
      tag: "STATION 03 \xB7 AI VISION AUDIT",
      text: "Notice the dark storm clouds over Beacon Ridge and Coral Cove! Right now our CNN was trained on only 15% low-light photos\u2014causing Low-Light Bias. Rebalance the training data, enable Thermal Fusion, and tune the confidence threshold."
    },
    4: {
      tag: "STATION 04 \xB7 MESH NETWORK",
      text: 'Final step! Tap two nodes on the map (or use Quick Links) so all 3 communities have redundant paths to Base Command. Try "Drop North Buoy" to verify your mesh survives a storm outage without losing signal!'
    }
  };
  var StormWingApp = class {
    screen = "title";
    activeStation = 1;
    verified = { 1: false, 2: false, 3: false, 4: false };
    stationIntroduced = { 1: false, 2: false, 3: false, 4: false };
    batteryBoostCount = 0;
    hw = { ...DEFAULT_HARDWARE };
    aero = { ...DEFAULT_AERO };
    ai = { ...DEFAULT_AI };
    meshLinks = INITIAL_MESH_LINKS.map((l) => ({ ...l }));
    selectedNodeId = null;
    dropoutNodeId = null;
    tutorialStep = 0;
    // 0 = inactive, 1..3 = active onboarding
    mentorMinimized = false;
    mentorTone = "info";
    // Flight simulation state
    drones = [];
    packets = [];
    deliveredIds = /* @__PURE__ */ new Set();
    flightSpeed = 1;
    batteryRemainingPct = 100;
    score = 0;
    paused = false;
    simTime = 0;
    packetSpawnAccum = 0;
    lastRafMs = 0;
    record = { ...DEFAULT_RECORD };
    // Subsystems
    audio = createAudio({ bgmVolume: 0.32, sfxVolume: 0.65, defaultSfxMinGapMs: 35 });
    audioReady = false;
    mapView;
    stationUI;
    // DOM refs
    titleOverlay = document.getElementById("title-overlay");
    debriefOverlay = document.getElementById("debrief-overlay");
    glossaryModal = document.getElementById("glossary-modal");
    mentorDock = document.getElementById("mentor-dock");
    mentorTag = document.getElementById("mentor-tag");
    mentorText = document.getElementById("mentor-text");
    mentorActions = document.getElementById("mentor-actions");
    mentorReopen = document.getElementById("btn-mentor-reopen");
    mapBanner = document.getElementById("map-banner");
    batteryFill = document.getElementById("battery-fill");
    batteryPct = document.getElementById("battery-pct");
    hudAided = document.getElementById("hud-aided");
    btnFlightSpeed = document.getElementById("btn-flight-speed");
    btnTopLaunch = document.getElementById("btn-top-launch");
    btnMute = document.getElementById("btn-mute");
    tooltipEl = document.getElementById("tooltip-popover");
    tooltipTitle = document.getElementById("tooltip-title");
    tooltipBody = document.getElementById("tooltip-body");
    constructor() {
      const canvas = document.getElementById("tactical-canvas");
      this.mapView = new TacticalMapView(canvas, (nodeId) => this.handleMapNodeClick(nodeId));
      const stationPanel = document.getElementById("station-panel");
      this.stationUI = new StationUI(stationPanel, {
        onHardwareChange: (patch) => {
          this.unlockAudio();
          this.audio.playSfx("tick", { volume: 0.35 });
          this.hw = { ...this.hw, ...patch };
          this.invalidateFrom(1);
          this.refreshUI();
        },
        onAeroChange: (patch) => {
          this.unlockAudio();
          this.audio.playSfx("tick", { volume: 0.35 });
          this.aero = { ...this.aero, ...patch };
          this.invalidateFrom(2);
          this.refreshUI();
        },
        onAiChange: (patch) => {
          this.unlockAudio();
          this.audio.playSfx("click", { volume: 0.5 });
          this.ai = { ...this.ai, ...patch };
          this.invalidateFrom(3);
          this.refreshUI();
        },
        onToggleLink: (a, b) => {
          this.unlockAudio();
          this.toggleMeshLink(a, b);
        },
        onToggleDropout: (nodeId) => {
          this.unlockAudio();
          this.audio.playSfx("click", { volume: 0.55 });
          this.dropoutNodeId = this.dropoutNodeId === nodeId ? null : nodeId;
          this.refreshUI();
        },
        onVerifyStation: (station) => {
          this.unlockAudio();
          this.verifyStation(station);
        },
        onLaunchFleet: () => {
          this.unlockAudio();
          this.launchFleet();
        },
        onShowTerm: (termId, anchor) => this.showTooltip(termId, anchor),
        onHideTerm: () => this.hideTooltip(),
        onAskMentor: () => {
          this.unlockAudio();
          this.audio.playSfx("click");
          const brief = STATION_BRIEFINGS[this.activeStation];
          this.showMentor(brief.tag, brief.text, "info");
        }
      });
      this.bindChromeEvents();
      this.populateGlossary();
      this.loadAudioAssets();
      this.hydrateRecord();
      this.registerWindowHandle();
      window.addEventListener("resize", () => this.mapView.resize());
      this.refreshUI();
      document.fonts?.ready.then(() => {
        this.mapView.resize();
      });
      this.lastRafMs = performance.now();
      requestAnimationFrame(this.loop);
    }
    async loadAudioAssets() {
      await this.audio.load({
        bgm: "assets/audio/bgm_command.mp3",
        click: "assets/audio/sfx_click.wav",
        tick: "assets/audio/sfx_tick.wav",
        lockIn: "assets/audio/sfx_lock_in.wav",
        warn: "assets/audio/sfx_warn.wav",
        launch: "assets/audio/sfx_launch.wav",
        scan: "assets/audio/sfx_scan.wav",
        deliver: "assets/audio/sfx_deliver.wav",
        victory: "assets/audio/sfx_victory.wav"
      });
      this.audioReady = true;
      this.updateMuteIcon();
    }
    unlockAudio() {
      this.audio.unlock();
      if (this.audioReady && !this.audio.isMuted()) {
        this.audio.playBgm("bgm", { loop: true, volume: 0.3, fadeMs: 600 });
      }
    }
    updateMuteIcon() {
      this.btnMute.innerHTML = this.audio.isMuted() ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>` : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>`;
    }
    async hydrateRecord() {
      const saved = await loadState("stormwing_record_v1", DEFAULT_RECORD);
      if (saved && typeof saved === "object") {
        this.record = {
          schemaVersion: 1,
          bestScore: Number.isFinite(saved.bestScore) ? saved.bestScore : 0,
          bestBatteryRemaining: Number.isFinite(saved.bestBatteryRemaining) ? saved.bestBatteryRemaining : 0,
          missionsCompleted: Number.isFinite(saved.missionsCompleted) ? saved.missionsCompleted : 0
        };
      }
      const recEl = document.getElementById("title-best-record");
      if (this.record.missionsCompleted > 0) {
        recEl.textContent = `MISSIONS COMPLETED: ${this.record.missionsCompleted}  \xB7  BEST SCORE: ${this.record.bestScore}  \xB7  MAX RESERVE: ${this.record.bestBatteryRemaining}%`;
        recEl.classList.remove("hidden");
      }
    }
    bindChromeEvents() {
      document.getElementById("btn-start-mission").addEventListener("click", () => {
        this.unlockAudio();
        this.audio.playSfx("click");
        this.startMission(true);
      });
      document.getElementById("btn-start-quick").addEventListener("click", () => {
        this.unlockAudio();
        this.audio.playSfx("click");
        this.startMission(false);
      });
      document.querySelectorAll("#pipeline-nav .pipe-node").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.unlockAudio();
          const st = btn.dataset.station;
          if (st === "launch") {
            this.launchFleet();
            return;
          }
          const id = Number(st);
          if (this.canAccessStation(id)) {
            this.audio.playSfx("click");
            this.selectStation(id);
          } else {
            this.audio.playSfx("warn");
            this.showMentor(
              "STATION LOCKED",
              `Verify Station 0${id - 1} first so its engineering parameters flow cleanly into Station 0${id}!`,
              "warn"
            );
          }
        });
      });
      document.getElementById("btn-mentor-close").addEventListener("click", () => {
        this.audio.playSfx("click");
        this.mentorMinimized = true;
        this.tutorialStep = 0;
        this.updateMentorVisibility();
      });
      this.mentorReopen.addEventListener("click", () => {
        this.unlockAudio();
        this.audio.playSfx("click");
        this.mentorMinimized = false;
        const brief = STATION_BRIEFINGS[this.activeStation];
        this.showMentor(brief.tag, brief.text, "info");
      });
      document.getElementById("btn-glossary").addEventListener("click", () => {
        this.unlockAudio();
        this.audio.playSfx("click");
        this.glossaryModal.classList.remove("hidden");
      });
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.audio.playSfx("click");
        this.glossaryModal.classList.add("hidden");
      });
      this.glossaryModal.addEventListener("click", (ev) => {
        if (ev.target === this.glossaryModal) {
          this.glossaryModal.classList.add("hidden");
        }
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.unlock();
        const muted = this.audio.toggleMute();
        if (!muted && this.audioReady) {
          this.audio.playBgm("bgm", { loop: true, volume: 0.3, fadeMs: 300 });
        }
        this.updateMuteIcon();
      });
      this.btnFlightSpeed.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.flightSpeed = this.flightSpeed === 1 ? 2 : 1;
        this.btnFlightSpeed.textContent = `SPEED ${this.flightSpeed}\xD7`;
      });
      document.getElementById("btn-debrief-tune").addEventListener("click", () => {
        this.audio.playSfx("click");
        this.debriefOverlay.classList.add("hidden");
        this.screen = "playing";
        this.drones = [];
        this.packets = [];
        this.deliveredIds.clear();
        this.batteryRemainingPct = this.getBatteryReservePct();
        this.btnFlightSpeed.classList.add("hidden");
        this.selectStation(1);
        this.showMentor(
          "OPTIMIZATION MODE",
          "Adjust any station to squeeze even more battery efficiency or accuracy, then re-verify and launch again!",
          "info"
        );
        this.refreshUI();
      });
      document.getElementById("btn-debrief-replay").addEventListener("click", () => {
        this.audio.playSfx("click");
        this.resetMission(false);
      });
      document.addEventListener("pointerdown", (ev) => {
        const t = ev.target?.closest("[data-term]");
        if (!t) this.hideTooltip();
      });
    }
    populateGlossary() {
      const list = document.getElementById("glossary-list");
      list.innerHTML = GLOSSARY_LIST.map(
        (g) => `
      <div class="glossary-item">
        <div class="glossary-item-head">
          <span class="glossary-term">${g.term}</span>
          <span class="glossary-station">${g.station}</span>
        </div>
        <div class="glossary-def">${g.shortDef}</div>
        <div class="glossary-rw"><strong>Real-World Connection:</strong> ${g.realWorld}</div>
      </div>
    `
      ).join("");
    }
    showTooltip(termId, anchor) {
      const entry = GLOSSARY[termId];
      if (!entry) return;
      this.tooltipTitle.textContent = entry.term;
      this.tooltipBody.textContent = `${entry.shortDef} ${entry.realWorld}`;
      this.tooltipEl.classList.remove("hidden");
      const rect = anchor.getBoundingClientRect();
      const tipRect = this.tooltipEl.getBoundingClientRect();
      let left = rect.left + rect.width * 0.5 - tipRect.width * 0.5;
      left = Math.max(10, Math.min(window.innerWidth - tipRect.width - 10, left));
      let top = rect.top - tipRect.height - 10;
      if (top < 10) top = rect.bottom + 10;
      this.tooltipEl.style.left = `${Math.round(left)}px`;
      this.tooltipEl.style.top = `${Math.round(top)}px`;
    }
    hideTooltip() {
      this.tooltipEl.classList.add("hidden");
    }
    startMission(withTutorial) {
      document.getElementById("app").classList.remove("is-title-screen");
      this.titleOverlay.classList.add("hidden");
      this.debriefOverlay.classList.add("hidden");
      this.screen = "playing";
      this.activeStation = 1;
      this.mapView.resize();
      if (withTutorial) {
        this.tutorialStep = 1;
        this.renderTutorialStep();
      } else {
        this.tutorialStep = 0;
        this.stationIntroduced[1] = true;
        const b = STATION_BRIEFINGS[1];
        this.showMentor(b.tag, b.text, "info");
      }
      this.refreshUI();
    }
    resetMission(withTutorial) {
      this.hw = { ...DEFAULT_HARDWARE };
      this.aero = { ...DEFAULT_AERO };
      this.ai = { ...DEFAULT_AI };
      this.meshLinks = INITIAL_MESH_LINKS.map((l) => ({ ...l }));
      this.verified = { 1: false, 2: false, 3: false, 4: false };
      this.stationIntroduced = { 1: false, 2: false, 3: false, 4: false };
      this.batteryBoostCount = 0;
      this.selectedNodeId = null;
      this.dropoutNodeId = null;
      this.drones = [];
      this.packets = [];
      this.deliveredIds.clear();
      this.batteryRemainingPct = 100;
      this.score = 0;
      this.btnFlightSpeed.classList.add("hidden");
      this.startMission(withTutorial);
    }
    renderTutorialStep() {
      const step = TUTORIAL_STEPS[this.tutorialStep - 1];
      if (!step) return;
      this.mentorMinimized = false;
      this.mentorTone = "info";
      this.mentorTag.textContent = step.tag;
      this.mentorText.textContent = step.text;
      this.mentorActions.innerHTML = `
      <button id="btn-tut-next" class="btn-primary btn-sm" type="button">${step.cta}</button>
      <button id="btn-tut-skip" class="btn-secondary btn-sm" type="button">Skip Guide</button>
    `;
      document.getElementById("btn-tut-next").addEventListener("click", () => {
        this.audio.playSfx("click");
        if (this.tutorialStep < TUTORIAL_STEPS.length) {
          this.tutorialStep++;
          this.renderTutorialStep();
        } else {
          this.tutorialStep = 0;
          this.stationIntroduced[1] = true;
          const b = STATION_BRIEFINGS[1];
          this.showMentor(b.tag, b.text, "info");
        }
      });
      document.getElementById("btn-tut-skip").addEventListener("click", () => {
        this.audio.playSfx("click");
        this.tutorialStep = 0;
        this.stationIntroduced[1] = true;
        const b = STATION_BRIEFINGS[1];
        this.showMentor(b.tag, b.text, "info");
      });
      this.updateMentorVisibility();
    }
    showMentor(tag, text, tone) {
      this.tutorialStep = 0;
      this.mentorMinimized = false;
      this.mentorTone = tone;
      this.mentorTag.textContent = tag;
      this.mentorText.textContent = text;
      this.mentorActions.innerHTML = "";
      this.updateMentorVisibility();
    }
    updateMentorVisibility() {
      if (this.screen === "title") {
        this.mentorDock.classList.add("hidden");
        this.mentorReopen.classList.add("hidden");
        return;
      }
      this.mentorDock.classList.toggle("is-warning", this.mentorTone === "warn");
      this.mentorDock.classList.toggle("is-success", this.mentorTone === "success");
      if (this.mentorMinimized) {
        this.mentorDock.classList.add("hidden");
        this.mentorReopen.classList.remove("hidden");
      } else {
        this.mentorDock.classList.remove("hidden");
        this.mentorReopen.classList.add("hidden");
      }
    }
    canAccessStation(id) {
      if (id === 1) return true;
      return this.verified[id - 1];
    }
    selectStation(id) {
      this.activeStation = id;
      this.selectedNodeId = null;
      if (id !== 4) {
        this.dropoutNodeId = null;
      }
      if (!this.stationIntroduced[id] && this.tutorialStep === 0) {
        this.stationIntroduced[id] = true;
        const b = STATION_BRIEFINGS[id];
        this.showMentor(b.tag, b.text, "info");
      }
      this.refreshUI();
    }
    invalidateFrom(station) {
      for (let s = station; s <= 4; s++) {
        this.verified[s] = false;
      }
    }
    getBatteryReservePct() {
      return 100 + this.batteryBoostCount * 5;
    }
    handleMapNodeClick(nodeId) {
      if (this.screen !== "playing" || this.activeStation !== 4) return;
      this.unlockAudio();
      this.audio.playSfx("click", { volume: 0.55 });
      if (!this.selectedNodeId) {
        this.selectedNodeId = nodeId;
        this.refreshUI();
        return;
      }
      if (this.selectedNodeId === nodeId) {
        this.selectedNodeId = null;
        this.refreshUI();
        return;
      }
      const a = this.selectedNodeId;
      this.selectedNodeId = null;
      this.toggleMeshLink(a, nodeId);
    }
    toggleMeshLink(a, b) {
      if (a === b) return;
      const key = linkKey(a, b);
      if (hasLink(this.meshLinks, a, b)) {
        this.meshLinks = this.meshLinks.filter((l) => linkKey(l.a, l.b) !== key);
      } else {
        this.meshLinks = [...this.meshLinks, { a, b }];
      }
      this.audio.playSfx("click", { volume: 0.55 });
      this.verified[4] = false;
      this.refreshUI();
    }
    verifyStation(station) {
      const hwMetrics = evaluateHardware(this.hw);
      const aeroMetrics = evaluateAero(this.aero, hwMetrics);
      const aiMetrics = evaluateAiVision(this.ai);
      const meshMetrics = evaluateMesh(this.meshLinks);
      let passed = false;
      let hint = null;
      if (station === 1) {
        passed = hwMetrics.passed;
        hint = hwMetrics.hint;
      } else if (station === 2) {
        passed = aeroMetrics.passed;
        hint = aeroMetrics.hint;
      } else if (station === 3) {
        passed = aiMetrics.passed;
        hint = aiMetrics.hint;
      } else {
        passed = meshMetrics.passed;
        hint = meshMetrics.hint;
      }
      if (!passed) {
        this.audio.playSfx("warn");
        this.showMentor(
          `CHECK FAILED \xB7 STATION 0${station}`,
          hint || "Adjust the highlighted control and try verifying again.",
          "warn"
        );
        this.refreshUI();
        return false;
      }
      const wasNew = !this.verified[station];
      this.verified[station] = true;
      if (wasNew && this.batteryBoostCount < 4) {
        this.batteryBoostCount++;
      }
      this.batteryRemainingPct = this.getBatteryReservePct();
      this.audio.playSfx("lockIn");
      if (station < 4) {
        const next = station + 1;
        this.activeStation = next;
        this.stationIntroduced[next] = true;
        const b = STATION_BRIEFINGS[next];
        this.showMentor(
          `STATION 0${station} LOCKED \xB7 +5% BATTERY BOOST!`,
          `Verified parameters passed forward! ${b.text}`,
          "success"
        );
      } else {
        this.dropoutNodeId = null;
        this.showMentor(
          "ALL 4 STATIONS VERIFIED \xB7 READY FOR LAUNCH!",
          'Hardware, Aerodynamics, AI Vision, and Mesh Routing are all green! Hit "LAUNCH AUTONOMOUS FLEET" to dispatch our rescue drones.',
          "success"
        );
      }
      this.refreshUI();
      return true;
    }
    launchFleet() {
      if (!(this.verified[1] && this.verified[2] && this.verified[3] && this.verified[4])) {
        this.audio.playSfx("warn");
        return false;
      }
      if (this.screen === "flying") return false;
      this.screen = "flying";
      this.dropoutNodeId = null;
      this.selectedNodeId = null;
      this.deliveredIds.clear();
      this.packets = [];
      this.batteryRemainingPct = this.getBatteryReservePct();
      this.btnFlightSpeed.classList.remove("hidden");
      this.audio.playSfx("launch");
      const base = MESH_NODES[0];
      const communities = MESH_NODES.filter((n) => n.kind === "community");
      this.drones = communities.map((c, idx) => ({
        id: `drone_${idx + 1}`,
        name: `StormWing-${idx + 1}`,
        targetCommunityId: c.id,
        x: base.x,
        y: base.y,
        angle: Math.atan2(c.y - base.y, c.x - base.x),
        phase: "outbound",
        progress: 0,
        scanTimer: 0,
        detected: false,
        delivered: false,
        gustOffset: idx * 2.1
      }));
      this.showMentor(
        "AUTONOMOUS FLIGHT ACTIVE",
        "Fleet airborne! Watch the drones slice through 35-knot gusts, scan storm zones with your audited CNN, relay mesh packets, and drop medical aid.",
        "info"
      );
      this.refreshUI();
      return true;
    }
    stepFlight(dt) {
      const scaledDt = dt * this.flightSpeed;
      const hwMetrics = evaluateHardware(this.hw);
      const aeroMetrics = evaluateAero(this.aero, hwMetrics);
      const aiMetrics = evaluateAiVision(this.ai);
      const meshMetrics = evaluateMesh(this.meshLinks);
      const base = MESH_NODES[0];
      const nodeMap = new Map(MESH_NODES.map((n) => [n.id, n]));
      const drainPerSec = Math.max(2.6, 5.4 - (aeroMetrics.rangeEfficiency - 70) * 0.055 - (hwMetrics.powerBudgetWh - 140) * 0.015);
      this.batteryRemainingPct = Math.max(8, this.batteryRemainingPct - drainPerSec * scaledDt);
      this.packetSpawnAccum += scaledDt;
      if (this.packetSpawnAccum >= 0.35 && this.meshLinks.length > 0) {
        this.packetSpawnAccum = 0;
        const link = this.meshLinks[Math.floor(Math.random() * this.meshLinks.length)];
        const rev = Math.random() > 0.5;
        this.packets.push({
          fromId: rev ? link.b : link.a,
          toId: rev ? link.a : link.b,
          t: 0,
          color: "#34d399"
        });
      }
      for (let i = this.packets.length - 1; i >= 0; i--) {
        this.packets[i].t += scaledDt * 1.45;
        if (this.packets[i].t >= 1) {
          this.packets.splice(i, 1);
        }
      }
      let allComplete = true;
      const travelSpeed = 0.24 + (this.aero.cruiseSpeedKts - 24) * 4e-3;
      const gustAmp = Math.max(3e-3, (100 - aeroMetrics.flightStability) * 45e-5);
      for (const d of this.drones) {
        const target = nodeMap.get(d.targetCommunityId);
        if (d.phase === "outbound") {
          allComplete = false;
          d.progress = Math.min(1, d.progress + travelSpeed * scaledDt);
          const sway = Math.sin(this.simTime * 5 + d.gustOffset) * gustAmp;
          d.x = base.x + (target.x - base.x) * d.progress + sway;
          d.y = base.y + (target.y - base.y) * d.progress - sway * 0.6;
          d.angle = Math.atan2(target.y - base.y, target.x - base.x);
          if (d.progress >= 1) {
            d.phase = "scanning";
            d.scanTimer = 0;
            this.audio.playSfx("scan", { volume: 0.45 });
          }
        } else if (d.phase === "scanning") {
          allComplete = false;
          d.scanTimer += scaledDt;
          d.x = target.x + Math.cos(this.simTime * 3 + d.gustOffset) * 0.012;
          d.y = target.y + Math.sin(this.simTime * 3 + d.gustOffset) * 0.012;
          if (d.scanTimer >= 1.4) {
            d.detected = true;
            d.phase = "delivering";
            d.scanTimer = 0;
            this.deliveredIds.add(target.id);
            this.audio.playSfx("deliver", { volume: 0.65 });
            for (const l of this.meshLinks.slice(0, 4)) {
              this.packets.push({ fromId: l.b, toId: l.a, t: 0, color: "#38bdf8" });
            }
            this.refreshHeaderAndHud();
          }
        } else if (d.phase === "delivering") {
          allComplete = false;
          d.scanTimer += scaledDt;
          if (d.scanTimer >= 0.9) {
            d.delivered = true;
            d.phase = "returning";
            d.progress = 0;
          }
        } else if (d.phase === "returning") {
          allComplete = false;
          d.progress = Math.min(1, d.progress + travelSpeed * 1.15 * scaledDt);
          d.x = target.x + (base.x - target.x) * d.progress;
          d.y = target.y + (base.y - target.y) * d.progress;
          d.angle = Math.atan2(base.y - target.y, base.x - target.x);
          if (d.progress >= 1) {
            d.phase = "complete";
            d.x = base.x;
            d.y = base.y;
          }
        }
      }
      this.refreshHeaderAndHud();
      if (allComplete) {
        this.finishMission(hwMetrics.powerBudgetWh, aeroMetrics.rangeEfficiency, aiMetrics.detectionAccuracy, meshMetrics.networkResilience);
      }
    }
    async finishMission(powerBudgetWh, rangeEff, aiAcc, meshRes) {
      this.screen = "gameover";
      this.btnFlightSpeed.classList.add("hidden");
      const remBat = Math.round(this.batteryRemainingPct);
      this.score = Math.round(remBat * 12 + rangeEff * 8 + aiAcc * 9 + meshRes * 8 + powerBudgetWh * 2);
      this.audio.playSfx("victory");
      this.record = {
        schemaVersion: 1,
        bestScore: Math.max(this.record.bestScore, this.score),
        bestBatteryRemaining: Math.max(this.record.bestBatteryRemaining, remBat),
        missionsCompleted: this.record.missionsCompleted + 1
      };
      saveState("stormwing_record_v1", this.record);
      const summaryEl = document.getElementById("debrief-summary");
      summaryEl.textContent = `All 3 coastal communities (520 residents across Harbor Clinic, Beacon Ridge, and Coral Cove) received emergency medical supplies on a single charge with ${remBat}% battery remaining!`;
      const statsEl = document.getElementById("debrief-stats");
      statsEl.innerHTML = `
      <div class="metric-box ok">
        <div class="metric-name"><span>Efficiency Score</span><span>Mission Rating</span></div>
        <div class="metric-val">${this.score.toLocaleString()}</div>
      </div>
      <div class="metric-box ok">
        <div class="metric-name"><span>Battery Left</span><span>Single Charge</span></div>
        <div class="metric-val">${remBat}%</div>
      </div>
      <div class="metric-box ok">
        <div class="metric-name"><span>AI Storm Detection</span><span>Bias Audited</span></div>
        <div class="metric-val">${aiAcc}%</div>
      </div>
      <div class="metric-box ok">
        <div class="metric-name"><span>Mesh Resilience</span><span>Fault Tolerant</span></div>
        <div class="metric-val">${meshRes}%</div>
      </div>
    `;
      const takeawayEl = document.getElementById("debrief-takeaway");
      takeawayEl.innerHTML = `<strong>Real-World Systems Engineering Takeaway:</strong> Great engineering connects every layer\u2014sized hardware power enabled stable wings, fair low-light AI found survivors in dark storm zones, and redundant mesh routing kept life-saving data flowing.`;
      this.debriefOverlay.classList.remove("hidden");
      this.refreshUI();
    }
    refreshHeaderAndHud() {
      const pct = Math.round(this.screen === "flying" || this.screen === "gameover" ? this.batteryRemainingPct : this.getBatteryReservePct());
      this.batteryPct.textContent = `${pct}%`;
      this.batteryFill.style.width = `${Math.min(100, pct)}%`;
      this.hudAided.textContent = `${this.deliveredIds.size} / 3`;
      for (let s = 1; s <= 4; s = s + 1) {
        const btn = document.querySelector(`#pipeline-nav .pipe-node[data-station="${s}"]`);
        const statusEl = document.getElementById(`status-${s}`);
        const isV = this.verified[s];
        const isA = this.activeStation === s && this.screen === "playing";
        const unlocked = this.canAccessStation(s);
        btn.classList.toggle("is-active", isA);
        btn.classList.toggle("is-verified", isV);
        btn.disabled = !unlocked || this.screen === "flying";
        statusEl.textContent = isV ? "VERIFIED \u2713" : unlocked ? isA ? "ACTIVE" : "READY" : "LOCKED";
        const arrow = document.getElementById(`arrow-${s}-${s + 1}`);
        if (arrow) {
          arrow.classList.toggle("is-flowing", isV);
        }
      }
      const allV = this.verified[1] && this.verified[2] && this.verified[3] && this.verified[4];
      this.btnTopLaunch.disabled = !allV || this.screen === "flying";
      if (this.screen === "playing" && this.activeStation === 4) {
        this.mapBanner.classList.remove("hidden");
        this.mapBanner.textContent = this.selectedNodeId ? "Tap a second node to toggle a radio link" : "Tap any two nodes on the map to link/unlink your resilient mesh";
      } else if (this.screen === "flying") {
        this.mapBanner.classList.remove("hidden");
        this.mapBanner.textContent = `AUTONOMOUS RESCUE IN PROGRESS \xB7 ${this.deliveredIds.size}/3 COMMUNITIES AIDED`;
      } else {
        this.mapBanner.classList.add("hidden");
      }
    }
    refreshUI() {
      const hwMetrics = evaluateHardware(this.hw);
      const aeroMetrics = evaluateAero(this.aero, hwMetrics);
      const aiMetrics = evaluateAiVision(this.ai);
      const meshMetrics = evaluateMesh(this.meshLinks);
      const allVerified = this.verified[1] && this.verified[2] && this.verified[3] && this.verified[4];
      this.stationUI.render({
        activeStation: this.activeStation,
        verified: this.verified,
        hw: this.hw,
        hwMetrics,
        aero: this.aero,
        aeroMetrics,
        ai: this.ai,
        aiMetrics,
        meshLinks: this.meshLinks,
        meshMetrics,
        dropoutNodeId: this.dropoutNodeId,
        allVerified,
        isFlying: this.screen === "flying"
      });
      this.refreshHeaderAndHud();
      this.updateMentorVisibility();
    }
    step(dt) {
      if (this.paused) return;
      this.simTime += dt;
      this.mapView.updateWind(dt);
      if (this.screen === "flying") {
        this.stepFlight(dt);
      }
      const hwMetrics = evaluateHardware(this.hw);
      const aeroMetrics = evaluateAero(this.aero, hwMetrics);
      const aiMetrics = evaluateAiVision(this.ai);
      const meshMetrics = evaluateMesh(this.meshLinks);
      this.mapView.render({
        screen: this.screen,
        activeStation: this.activeStation,
        hwMetrics,
        aeroMetrics,
        aiMetrics,
        meshMetrics,
        meshLinks: this.meshLinks,
        selectedNodeId: this.selectedNodeId,
        dropoutNodeId: this.dropoutNodeId,
        drones: this.drones,
        packets: this.packets,
        deliveredIds: this.deliveredIds,
        time: this.simTime
      });
    }
    loop = (nowMs) => {
      const dt = Math.min(0.05, Math.max(1e-3, (nowMs - this.lastRafMs) / 1e3));
      this.lastRafMs = nowMs;
      this.step(dt);
      requestAnimationFrame(this.loop);
    };
    getSnapshot() {
      const verifiedCount = [1, 2, 3, 4].filter((s) => this.verified[s]).length;
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        activeStation: this.activeStation,
        verifiedStations: { ...this.verified },
        batteryReservePct: this.getBatteryReservePct(),
        batteryRemainingPct: Math.round(this.batteryRemainingPct),
        communitiesAided: this.deliveredIds.size,
        tutorialStep: this.tutorialStep,
        player: {
          role: "Chief Systems Engineer",
          station: this.activeStation,
          verifiedCount
        }
      };
    }
    registerWindowHandle() {
      window.game = {
        get state() {
          return app.getSnapshot();
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.step(dt);
          }
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        verifyCurrentStation: () => this.verifyStation(this.activeStation),
        launchFleet: () => this.launchFleet()
      };
      const app = this;
    }
  };
  new StormWingApp();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9nbG9zc2FyeS50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvc3RhdGlvblVJLnRzIiwgIi4uL3NyYy90YWN0aWNhbE1hcC50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImV4cG9ydCBpbnRlcmZhY2UgR2xvc3NhcnlFbnRyeSB7XG4gIGlkOiBzdHJpbmc7XG4gIHRlcm06IHN0cmluZztcbiAgc3RhdGlvbjogc3RyaW5nO1xuICBzaG9ydERlZjogc3RyaW5nO1xuICByZWFsV29ybGQ6IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZOiBSZWNvcmQ8c3RyaW5nLCBHbG9zc2FyeUVudHJ5PiA9IHtcbiAgcGNiOiB7XG4gICAgaWQ6ICdwY2InLFxuICAgIHRlcm06ICdQQ0IgKFByaW50ZWQgQ2lyY3VpdCBCb2FyZCknLFxuICAgIHN0YXRpb246ICdTdGF0aW9uIDEgXHUwMEI3IEhhcmR3YXJlJyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdUaGUgZmxhdCBmaWJlcmdsYXNzIGJvYXJkIGluc2lkZSBhIGRyb25lIHRoYXQgY29ubmVjdHMgaXRzIGJyYWluIChtaWNyb2NvbnRyb2xsZXIpLCBzZW5zb3JzLCBhbmQgcG93ZXIgbGluZXMgd2l0aCBjb3BwZXIgcGF0aHdheXMuJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnRW5naW5lZXJzIGNob29zZSBob3cgbXVjaCBwb3dlciAoV2F0dHMpIHRoZSBQQ0IgdXNlcyBzbyB0aGUgQUkgY29tcHV0ZXIgcnVucyBzbW9vdGhseSB3aXRob3V0IGRyYWluaW5nIHRoZSBiYXR0ZXJ5IHRvbyBmYXN0LicsXG4gIH0sXG4gIGxpcG86IHtcbiAgICBpZDogJ2xpcG8nLFxuICAgIHRlcm06ICdMaVBvIEJhdHRlcnkgKG1BaCAmIFdoKScsXG4gICAgc3RhdGlvbjogJ1N0YXRpb24gMSBcdTAwQjcgSGFyZHdhcmUnLFxuICAgIHNob3J0RGVmOlxuICAgICAgJ0EgbGlnaHR3ZWlnaHQgcmVjaGFyZ2VhYmxlIExpdGhpdW0tUG9seW1lciBiYXR0ZXJ5LiBtQWggbWVhc3VyZXMgY2hhcmdlIHNpemUsIHdoaWxlIFdhdHQtaG91cnMgKFdoKSBtZWFzdXJlIHRvdGFsIGVuZXJneSBhdmFpbGFibGUuJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnQmlnZ2VyIGJhdHRlcmllcyBzdG9yZSBtb3JlIGVuZXJneSwgYnV0IHRoZXkgYWxzbyBhZGQgd2VpZ2h0XHUyMDE0c28gZXZlcnkgZ3JhbSBtdXN0IGJlIGJhbGFuY2VkIGFnYWluc3QgdGhlIG1lZGljYWwgY2FyZ28uJyxcbiAgfSxcbiAgcGF5bG9hZDoge1xuICAgIGlkOiAncGF5bG9hZCcsXG4gICAgdGVybTogJ1BheWxvYWQgJiBUYWtlb2ZmIFdlaWdodCcsXG4gICAgc3RhdGlvbjogJ1N0YXRpb24gMSBcdTAwQjcgSGFyZHdhcmUnLFxuICAgIHNob3J0RGVmOlxuICAgICAgJ1BheWxvYWQgaXMgdGhlIHVzZWZ1bCBjYXJnbyBhIGRyb25lIGNhcnJpZXMgKGxpa2UgZW1lcmdlbmN5IG1lZGljaW5lKS4gVG90YWwgdGFrZW9mZiB3ZWlnaHQgaXMgdGhlIGRyb25lIGZyYW1lICsgYmF0dGVyeSArIHBheWxvYWQuJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnSWYgdG90YWwgd2VpZ2h0IGV4Y2VlZHMgdGhlIG1vdG9yc1x1MjAxOSBzYWZlIGxpZnQgbGltaXQsIHRoZSBkcm9uZSBjYW5ub3QgdGFrZSBvZmYgcmVsaWFibHkgaW4gYSBzdG9ybS4nLFxuICB9LFxuICBsaWZ0VG9EcmFnOiB7XG4gICAgaWQ6ICdsaWZ0VG9EcmFnJyxcbiAgICB0ZXJtOiAnTGlmdC10by1EcmFnIFJhdGlvIChML0QpJyxcbiAgICBzdGF0aW9uOiAnU3RhdGlvbiAyIFx1MDBCNyBBZXJvZHluYW1pY3MnLFxuICAgIHNob3J0RGVmOlxuICAgICAgJ0hvdyBtdWNoIHVwd2FyZCBsaWZ0IGEgd2luZyBjcmVhdGVzIGNvbXBhcmVkIHRvIHRoZSBhaXIgcmVzaXN0YW5jZSAoZHJhZykgc2xvd2luZyBpdCBkb3duLiBIaWdoZXIgTC9EIG1lYW5zIGZhcnRoZXIgZmxpZ2h0IHBlciBjaGFyZ2UuJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnR2xpZGVycyBhbmQgbG9uZy1yYW5nZSByZXNjdWUgZHJvbmVzIHVzZSBzbGVlaywgZWZmaWNpZW50IHdpbmdzIHRvIHRyYXZlbCBtaWxlcyBvdmVyIG9jZWFuIHdhdmVzIHdpdGhvdXQgd2FzdGluZyBiYXR0ZXJ5LicsXG4gIH0sXG4gIGFpcmZvaWw6IHtcbiAgICBpZDogJ2FpcmZvaWwnLFxuICAgIHRlcm06ICdBaXJmb2lsIEFuZ2xlIChBbmdsZSBvZiBBdHRhY2spJyxcbiAgICBzdGF0aW9uOiAnU3RhdGlvbiAyIFx1MDBCNyBBZXJvZHluYW1pY3MnLFxuICAgIHNob3J0RGVmOlxuICAgICAgJ1RoZSB0aWx0IG9mIHRoZSB3aW5nIGludG8gdGhlIG9uY29taW5nIHdpbmQuIEEgZ2VudGxlIHRpbHQgY3JlYXRlcyBzdHJvbmcgbGlmdDsgdGlsdGluZyB0b28gc3RlZXAgY2F1c2VzIGFpciB0byBicmVhayBhd2F5IChhIHN0YWxsISkuJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUGlsb3RzIGFuZCBhdXRvcGlsb3QgY29tcHV0ZXJzIGNhcmVmdWxseSBsaW1pdCB3aW5nIHRpbHQgZHVyaW5nIHR5cGhvb24gZ3VzdHMgdG8gc3RheSBzdGFibGUgYW5kIGF2b2lkIHN0YWxsaW5nLicsXG4gIH0sXG4gIGNubjoge1xuICAgIGlkOiAnY25uJyxcbiAgICB0ZXJtOiAnQ05OIChDb252b2x1dGlvbmFsIE5ldXJhbCBOZXR3b3JrKScsXG4gICAgc3RhdGlvbjogJ1N0YXRpb24gMyBcdTAwQjcgQUkgVmlzaW9uJyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdBIHR5cGUgb2YgQUkgZGVzaWduZWQgdG8gcmVjb2duaXplIHBhdHRlcm5zIGluIGltYWdlc1x1MjAxNGxpa2Ugc3BvdHRpbmcgcGVvcGxlIHdhdmluZyBvbiByb29mdG9wcyBvciByZXNjdWUgZmxhcmVzIGZyb20gaGlnaCBhYm92ZS4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdDTk5zIHNsaWRlIHRpbnkgcGF0dGVybiBmaWx0ZXJzIGFjcm9zcyBjYW1lcmEgcGhvdG9zIHRvIGNhbGN1bGF0ZSBhIGNvbmZpZGVuY2Ugc2NvcmUgKDAlIHRvIDEwMCUpIGZvciBldmVyeSBkZXRlY3Rpb24uJyxcbiAgfSxcbiAgbG93TGlnaHRCaWFzOiB7XG4gICAgaWQ6ICdsb3dMaWdodEJpYXMnLFxuICAgIHRlcm06ICdMb3ctTGlnaHQgQUkgQmlhcycsXG4gICAgc3RhdGlvbjogJ1N0YXRpb24gMyBcdTAwQjcgQUkgVmlzaW9uJyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdXaGVuIGFuIEFJIGlzIHRyYWluZWQgbW9zdGx5IG9uIHN1bm55IGRheXRpbWUgcGhvdG9zLCBpdCBiZWNvbWVzIGJsaW5kIG9yIGluYWNjdXJhdGUgaW4gZGFyayBzdG9ybSBjbG91ZHNcdTIwMTR1bmZhaXJseSBtaXNzaW5nIHBlb3BsZSBpbiBkaW0gYXJlYXMuJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnQXVkaXRpbmcgdHJhaW5pbmcgZGF0YSBhbmQgYmFsYW5jaW5nIGxvdy1saWdodCArIHRoZXJtYWwgZXhhbXBsZXMgZW5zdXJlcyBsaWZlLXNhdmluZyBBSSB3b3JrcyBlcXVhbGx5IHdlbGwgZm9yIGV2ZXJ5IGNvbW11bml0eS4nLFxuICB9LFxuICBtZXNoUm91dGluZzoge1xuICAgIGlkOiAnbWVzaFJvdXRpbmcnLFxuICAgIHRlcm06ICdSZXNpbGllbnQgTWVzaCBOZXR3b3JrJyxcbiAgICBzdGF0aW9uOiAnU3RhdGlvbiA0IFx1MDBCNyBNZXNoIE5ldHdvcmsnLFxuICAgIHNob3J0RGVmOlxuICAgICAgJ0Egd2ViIG9mIHJhZGlvcyB3aGVyZSBldmVyeSBidW95LCBkcm9uZSwgYW5kIGJhc2Ugc3RhdGlvbiBjYW4gcGFzcyBkYXRhIHBhY2tldHMgZm9yIGl0cyBuZWlnaGJvcnNcdTIwMTRubyBzaW5nbGUgdG93ZXIgaG9sZHMgZXZlcnl0aGluZyB0b2dldGhlci4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdJZiBhIHR5cGhvb24gd2F2ZSBrbm9ja3Mgb3V0IG9uZSByZWxheSBidW95LCBtZXNoIHJvdXRpbmcgYXV0b21hdGljYWxseSBzZW5kcyBjb29yZGluYXRlcyBhcm91bmQgdGhlIGJyZWFrIHZpYSBhIGJhY2t1cCBwYXRoLicsXG4gIH0sXG4gIHJlZHVuZGFuY3k6IHtcbiAgICBpZDogJ3JlZHVuZGFuY3knLFxuICAgIHRlcm06ICdSZWR1bmRhbnQgUGF0aHMgKEZhdWx0IFRvbGVyYW5jZSknLFxuICAgIHN0YXRpb246ICdTdGF0aW9uIDQgXHUwMEI3IE1lc2ggTmV0d29yaycsXG4gICAgc2hvcnREZWY6XG4gICAgICAnSGF2aW5nIGF0IGxlYXN0IHR3byBpbmRlcGVuZGVudCByb3V0ZXMgYmV0d2VlbiBjb21tdW5pdGllcyBhbmQgaGVhZHF1YXJ0ZXJzIHNvIGEgc2luZ2xlIGZhaWx1cmUgbmV2ZXIgY3V0cyBvZmYgY29tbXVuaWNhdGlvbi4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdFbWVyZ2VuY3kgcmVzcG9uZGVycywgc3BhY2VjcmFmdCwgYW5kIHRoZSBpbnRlcm5ldCBpdHNlbGYgcmVseSBvbiByZWR1bmRhbnQgcGF0aHMgdG8gc3RheSBvbmxpbmUgZHVyaW5nIGRpc2FzdGVycy4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX0xJU1Q6IEdsb3NzYXJ5RW50cnlbXSA9IE9iamVjdC52YWx1ZXMoR0xPU1NBUlkpO1xuIiwgImltcG9ydCB7XG4gIEFlcm9NZXRyaWNzLFxuICBBZXJvUGFyYW1zLFxuICBBaVZpc2lvbk1ldHJpY3MsXG4gIEFpVmlzaW9uUGFyYW1zLFxuICBIYXJkd2FyZU1ldHJpY3MsXG4gIEhhcmR3YXJlUGFyYW1zLFxuICBNZXNoTGluayxcbiAgTWVzaE1ldHJpY3MsXG4gIE1lc2hOb2RlLFxufSBmcm9tICcuL3R5cGVzJztcblxuLy8gTm9ybWFsaXplZCBbMC4uMV0gY29vcmRpbmF0ZXMgYWxpZ25lZCBwcmVjaXNlbHkgd2l0aCBjb2FzdGFsX21hcC5wbmcgbWFpbmxhbmQgJiAzIGlzbGFuZHNcbmV4cG9ydCBjb25zdCBNRVNIX05PREVTOiBNZXNoTm9kZVtdID0gW1xuICB7IGlkOiAnYmFzZScsIGxhYmVsOiAnQmFzZSBDb21tYW5kJywga2luZDogJ2Jhc2UnLCB4OiAwLjIxLCB5OiAwLjQ0IH0sXG4gIHsgaWQ6ICdyZWxheV9uJywgbGFiZWw6ICdOb3J0aCBCdW95Jywga2luZDogJ3JlbGF5JywgeDogMC41MCwgeTogMC4yNCB9LFxuICB7IGlkOiAncmVsYXlfcycsIGxhYmVsOiAnU291dGggQnVveScsIGtpbmQ6ICdyZWxheScsIHg6IDAuNTIsIHk6IDAuNjUgfSxcbiAgeyBpZDogJ2NfaGFyYm9yJywgbGFiZWw6ICdIYXJib3IgQ2xpbmljJywga2luZDogJ2NvbW11bml0eScsIHg6IDAuODMsIHk6IDAuMjYsIGxvd0xpZ2h0OiBmYWxzZSwgcG9wdWxhdGlvbjogMTQwIH0sXG4gIHsgaWQ6ICdjX3JpZGdlJywgbGFiZWw6ICdCZWFjb24gUmlkZ2UnLCBraW5kOiAnY29tbXVuaXR5JywgeDogMC42NiwgeTogMC41NCwgbG93TGlnaHQ6IHRydWUsIHBvcHVsYXRpb246IDIxNSB9LFxuICB7IGlkOiAnY19jb3ZlJywgbGFiZWw6ICdDb3JhbCBDb3ZlJywga2luZDogJ2NvbW11bml0eScsIHg6IDAuODQsIHk6IDAuNzcsIGxvd0xpZ2h0OiB0cnVlLCBwb3B1bGF0aW9uOiAxNjUgfSxcbl07XG5cbi8vIEZyYWdpbGUgaW5pdGlhbCBzaW5nbGUtcGF0aCBjaGFpbiAoZmFpbHMgcmVsYXkgZHJvcG91dCB0ZXN0ISlcbmV4cG9ydCBjb25zdCBJTklUSUFMX01FU0hfTElOS1M6IE1lc2hMaW5rW10gPSBbXG4gIHsgYTogJ2Jhc2UnLCBiOiAncmVsYXlfbicgfSxcbiAgeyBhOiAncmVsYXlfbicsIGI6ICdjX2hhcmJvcicgfSxcbiAgeyBhOiAnY19oYXJib3InLCBiOiAnY19yaWRnZScgfSxcbiAgeyBhOiAnY19yaWRnZScsIGI6ICdjX2NvdmUnIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9IQVJEV0FSRTogSGFyZHdhcmVQYXJhbXMgPSB7XG4gIGJhdHRlcnlNYWg6IDU1MDAsXG4gIHBjYlBvd2VyTW9kZTogJ2VjbycsXG4gIHBheWxvYWRLZzogMS4wLFxufTtcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfQUVSTzogQWVyb1BhcmFtcyA9IHtcbiAgd2luZ3NwYW5NOiAxLjQsXG4gIGFpcmZvaWxBbmdsZURlZzogMTIsXG4gIGNydWlzZVNwZWVkS3RzOiAyNixcbn07XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX0FJOiBBaVZpc2lvblBhcmFtcyA9IHtcbiAgY29uZmlkZW5jZVRocmVzaG9sZDogMC44NSxcbiAgbG93TGlnaHRTYW1wbGVQY3Q6IDE1LFxuICB0aGVybWFsRnVzaW9uOiBmYWxzZSxcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBsaW5rS2V5KGE6IHN0cmluZywgYjogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIGEgPCBiID8gYCR7YX18JHtifWAgOiBgJHtifXwke2F9YDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGhhc0xpbmsobGlua3M6IE1lc2hMaW5rW10sIGE6IHN0cmluZywgYjogc3RyaW5nKTogYm9vbGVhbiB7XG4gIGNvbnN0IGsgPSBsaW5rS2V5KGEsIGIpO1xuICByZXR1cm4gbGlua3Muc29tZSgobCkgPT4gbGlua0tleShsLmEsIGwuYikgPT09IGspO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVIYXJkd2FyZShwYXJhbXM6IEhhcmR3YXJlUGFyYW1zKTogSGFyZHdhcmVNZXRyaWNzIHtcbiAgY29uc3QgYmF0dGVyeVdoID0gTWF0aC5yb3VuZCgocGFyYW1zLmJhdHRlcnlNYWggKiAyMi4yKSAvIDEwMDApO1xuICBjb25zdCBiYXR0ZXJ5V2VpZ2h0S2cgPSBOdW1iZXIoKChwYXJhbXMuYmF0dGVyeU1haCAvIDUwMDApICogMC45MikudG9GaXhlZCgyKSk7XG4gIGNvbnN0IGZyYW1lQW5kUGNiS2cgPSAxLjQyO1xuICBjb25zdCB0b3RhbFdlaWdodEtnID0gTnVtYmVyKChmcmFtZUFuZFBjYktnICsgYmF0dGVyeVdlaWdodEtnICsgcGFyYW1zLnBheWxvYWRLZykudG9GaXhlZCgyKSk7XG4gIGNvbnN0IG1heFRha2VvZmZLZyA9IDQuNDtcblxuICBjb25zdCBwY2JXYXR0cyA9XG4gICAgcGFyYW1zLnBjYlBvd2VyTW9kZSA9PT0gJ2VjbycgPyAzOCA6IHBhcmFtcy5wY2JQb3dlck1vZGUgPT09ICdiYWxhbmNlZCcgPyA1NiA6IDgyO1xuICBjb25zdCBhaUNvbXB1dGVSZWFkeSA9IHBhcmFtcy5wY2JQb3dlck1vZGUgIT09ICdlY28nO1xuXG4gIC8vIE5ldCB1c2FibGUgcG93ZXIgYnVkZ2V0IGFmdGVyIFBDQiBhdmlvbmljcyBvdmVyaGVhZCBvdmVyIGEgMS4xNWggbWlzc2lvblxuICBjb25zdCBwb3dlckJ1ZGdldFdoID0gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZChiYXR0ZXJ5V2ggLSBwY2JXYXR0cyAqIDAuNjUpKTtcblxuICBsZXQgYm90dGxlbmVjazogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBoaW50OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcblxuICBpZiAocGFyYW1zLnBheWxvYWRLZyA8IDEuMikge1xuICAgIGJvdHRsZW5lY2sgPSAncGF5bG9hZCc7XG4gICAgaGludCA9XG4gICAgICAnTWVkaWNhbCBwYXlsb2FkIGlzIHRvbyBzbWFsbCEgSW5jcmVhc2UgUGF5bG9hZCB0byBhdCBsZWFzdCAxLjIga2cgc28gdGhlIGZsZWV0IGNhcnJpZXMgZW5vdWdoIGFpZCBraXRzIGZvciBhbGwgdGhyZWUgY29tbXVuaXRpZXMuJztcbiAgfSBlbHNlIGlmICh0b3RhbFdlaWdodEtnID4gbWF4VGFrZW9mZktnKSB7XG4gICAgYm90dGxlbmVjayA9ICd3ZWlnaHQnO1xuICAgIGhpbnQgPSBgVG90YWwgdGFrZW9mZiB3ZWlnaHQgKCR7dG90YWxXZWlnaHRLZy50b0ZpeGVkKDIpfSBrZykgZXhjZWVkcyB0aGUgJHttYXhUYWtlb2ZmS2cudG9GaXhlZCgxKX0ga2cgcm90b3IgbGlmdCBsaW1pdCEgVHJ5IHJlZHVjaW5nIGJhdHRlcnkgc2l6ZSBzbGlnaHRseSBvciB0cmltbWluZyBleHRyYSBwYXlsb2FkLmA7XG4gIH0gZWxzZSBpZiAoIWFpQ29tcHV0ZVJlYWR5KSB7XG4gICAgYm90dGxlbmVjayA9ICdwY2InO1xuICAgIGhpbnQgPVxuICAgICAgJ0VjbyBQQ0IgbW9kZSBkb2VzIG5vdCBzdXBwbHkgZW5vdWdoIHBvd2VyIGZvciB0aGUgU3RhdGlvbiAzIEFJIFZpc2lvbiBwcm9jZXNzb3IuIFN3aXRjaCB0aGUgUENCIHBvd2VyIHByb2ZpbGUgdG8gQmFsYW5jZWQgKDU2IFcpLic7XG4gIH0gZWxzZSBpZiAocG93ZXJCdWRnZXRXaCA8IDE0MCkge1xuICAgIGJvdHRsZW5lY2sgPSAnYmF0dGVyeSc7XG4gICAgaGludCA9XG4gICAgICAnVXNhYmxlIFBvd2VyIEJ1ZGdldCBpcyB1bmRlciAxNDAgV2hcdTIwMTRub3QgZW5vdWdoIGZvciBhIGNvYXN0YWwgcm91bmQgdHJpcCEgSW5jcmVhc2UgTGlQbyBiYXR0ZXJ5IGNhcGFjaXR5IChhcm91bmQgOCwwMDBcdTIwMTM5LDUwMCBtQWgpIG9yIHN3aXRjaCBQQ0Igb2ZmIE92ZXJjbG9jay4nO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBiYXR0ZXJ5V2gsXG4gICAgYmF0dGVyeVdlaWdodEtnLFxuICAgIHRvdGFsV2VpZ2h0S2csXG4gICAgbWF4VGFrZW9mZktnLFxuICAgIHBjYldhdHRzLFxuICAgIGFpQ29tcHV0ZVJlYWR5LFxuICAgIHBvd2VyQnVkZ2V0V2gsXG4gICAgbWF4V2VpZ2h0S2c6IHRvdGFsV2VpZ2h0S2csXG4gICAgYm90dGxlbmVjayxcbiAgICBoaW50LFxuICAgIHBhc3NlZDogYm90dGxlbmVjayA9PT0gbnVsbCxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlQWVybyhwYXJhbXM6IEFlcm9QYXJhbXMsIGh3OiBIYXJkd2FyZU1ldHJpY3MpOiBBZXJvTWV0cmljcyB7XG4gIGNvbnN0IHdlaWdodFBlbmFsdHkgPSBNYXRoLm1heCgwLCAoaHcudG90YWxXZWlnaHRLZyAtIDMuNikgKiA2LjUpO1xuICBjb25zdCBzdGFsbFJpc2sgPSBwYXJhbXMuYWlyZm9pbEFuZ2xlRGVnID4gMTA7XG5cbiAgLy8gTGlmdC10by1kcmFnIHBlYWtzIGFyb3VuZCB3aW5nc3BhbiAyLjAtMi4zbSBhbmQgYWlyZm9pbCA1LTggZGVnXG4gIGNvbnN0IHNwYW5GYWN0b3IgPSAxLjAgLSBNYXRoLmFicyhwYXJhbXMud2luZ3NwYW5NIC0gMi4xKSAqIDAuMjQ7XG4gIGNvbnN0IGFuZ2xlRmFjdG9yID0gc3RhbGxSaXNrXG4gICAgPyAwLjU1IC0gKHBhcmFtcy5haXJmb2lsQW5nbGVEZWcgLSAxMCkgKiAwLjA4XG4gICAgOiAxLjAgLSBNYXRoLmFicyhwYXJhbXMuYWlyZm9pbEFuZ2xlRGVnIC0gNi41KSAqIDAuMDc1O1xuICBjb25zdCBzcGVlZERyYWdQZW5hbHR5ID0gTWF0aC5wb3coTWF0aC5tYXgoMCwgcGFyYW1zLmNydWlzZVNwZWVkS3RzIC0gMzYpIC8gMjIsIDIpICogMC4yNTtcblxuICBjb25zdCBsaWZ0VG9EcmFnID0gTnVtYmVyKFxuICAgIE1hdGgubWF4KDMuNSwgMTQuOCAqIHNwYW5GYWN0b3IgKiBhbmdsZUZhY3RvciAqICgxIC0gc3BlZWREcmFnUGVuYWx0eSkpLnRvRml4ZWQoMSlcbiAgKTtcblxuICAvLyBGbGlnaHQgc3RhYmlsaXR5IGluIDM1LWtub3QgdHlwaG9vbiBndXN0czpcbiAgLy8gTmVlZHMgYWRlcXVhdGUgY3J1aXNlIHNwZWVkICg+PSAzNCBrdHMpLCBtb2RlcmF0ZSB3aW5nc3BhbiAobm90IHRvbyBodWdlKSwgYW5kIG5vIHN0YWxsIVxuICBjb25zdCBzcGVlZFN0YWIgPSBNYXRoLm1pbigxMDAsIDQyICsgKHBhcmFtcy5jcnVpc2VTcGVlZEt0cyAtIDIyKSAqIDIuNCk7XG4gIGNvbnN0IGd1c3RTcGFuUGVuYWx0eSA9IE1hdGgubWF4KDAsIChwYXJhbXMud2luZ3NwYW5NIC0gMi4yNSkgKiAzNCk7XG4gIGNvbnN0IHN0YWxsUGVuYWx0eSA9IHN0YWxsUmlzayA/IChwYXJhbXMuYWlyZm9pbEFuZ2xlRGVnIC0gMTApICogMTQgKyAxOCA6IDA7XG4gIGNvbnN0IGxvd0xpZnRQZW5hbHR5ID0gcGFyYW1zLmFpcmZvaWxBbmdsZURlZyA8IDQgPyAoNCAtIHBhcmFtcy5haXJmb2lsQW5nbGVEZWcpICogMTIgOiAwO1xuXG4gIGNvbnN0IGZsaWdodFN0YWJpbGl0eSA9IE1hdGgucm91bmQoXG4gICAgTWF0aC5tYXgoMTUsIE1hdGgubWluKDk5LCBzcGVlZFN0YWIgLSBndXN0U3BhblBlbmFsdHkgLSBzdGFsbFBlbmFsdHkgLSBsb3dMaWZ0UGVuYWx0eSkpXG4gICk7XG5cbiAgLy8gUmFuZ2UgZWZmaWNpZW5jeSBjb21iaW5lcyBML0QsIEhhcmR3YXJlIHBvd2VyIGJ1ZGdldCwgd2VpZ2h0LCBhbmQgY3J1aXNlIGRyYWdcbiAgY29uc3QgcmF3UmFuZ2UgPVxuICAgIChsaWZ0VG9EcmFnIC8gMTQuNSkgKiA3OCArXG4gICAgTWF0aC5taW4oMTgsIChody5wb3dlckJ1ZGdldFdoIC0gMTIwKSAqIDAuMjUpIC1cbiAgICB3ZWlnaHRQZW5hbHR5IC1cbiAgICBNYXRoLm1heCgwLCAocGFyYW1zLmNydWlzZVNwZWVkS3RzIC0gNDQpICogMi4xKTtcblxuICBjb25zdCByYW5nZUVmZmljaWVuY3kgPSBNYXRoLnJvdW5kKE1hdGgubWF4KDIwLCBNYXRoLm1pbig5OSwgcmF3UmFuZ2UpKSk7XG4gIGNvbnN0IGVzdGltYXRlZFJhbmdlS20gPSBOdW1iZXIoKChyYW5nZUVmZmljaWVuY3kgLyAxMDApICogNDYpLnRvRml4ZWQoMSkpO1xuXG4gIGxldCBib3R0bGVuZWNrOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGhpbnQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIGlmIChzdGFsbFJpc2spIHtcbiAgICBib3R0bGVuZWNrID0gJ2FpcmZvaWwnO1xuICAgIGhpbnQgPVxuICAgICAgJ1N0YWxsIEFsZXJ0ISBUaWx0aW5nIHRoZSBhaXJmb2lsIGFib3ZlIDEwXHUwMEIwIGNhdXNlcyBzdG9ybSBhaXIgdG8gc2VwYXJhdGUgZnJvbSB0aGUgd2luZy4gTG93ZXIgQWlyZm9pbCBBbmdsZSBpbnRvIHRoZSBzd2VldCBzcG90ICg1XHUwMEIwXHUyMDEzOFx1MDBCMCkuJztcbiAgfSBlbHNlIGlmIChwYXJhbXMuYWlyZm9pbEFuZ2xlRGVnIDwgNCkge1xuICAgIGJvdHRsZW5lY2sgPSAnYWlyZm9pbCc7XG4gICAgaGludCA9XG4gICAgICAnQWlyZm9pbCBBbmdsZSBpcyB0b28gZmxhdCB0byBsaWZ0IHlvdXIgZHJvbmUgd2VpZ2h0IHNtb290aGx5LiBSYWlzZSBpdCB0byBhcm91bmQgNVx1MDBCMFx1MjAxMzhcdTAwQjAgZm9yIHN0cm9uZywgc3RlYWR5IGxpZnQuJztcbiAgfSBlbHNlIGlmIChmbGlnaHRTdGFiaWxpdHkgPCA3OCkge1xuICAgIGJvdHRsZW5lY2sgPSAnc3RhYmlsaXR5JztcbiAgICBoaW50ID1cbiAgICAgIHBhcmFtcy53aW5nc3Bhbk0gPiAyLjI1XG4gICAgICAgID8gJ0V4dHJhLXdpZGUgd2luZ3MgY2F0Y2ggaGVhdnkgdHlwaG9vbiBjcm9zc3dpbmRzISBUcmltIFdpbmdzcGFuIHRvIDEuOFx1MjAxMzIuMiBtIGFuZCBrZWVwIENydWlzZSBTcGVlZCBuZWFyIDM2XHUyMDEzNDIga3RzLidcbiAgICAgICAgOiAnQ3J1aXNlIFNwZWVkIGlzIHRvbyBzbG93IHRvIHB1bmNoIHRocm91Z2ggMzUta25vdCB0eXBob29uIGd1c3RzISBJbmNyZWFzZSBDcnVpc2UgU3BlZWQgdG8gMzZcdTIwMTM0MiBrdHMgZm9yIHN0ZWFkeSBmbGlnaHQuJztcbiAgfSBlbHNlIGlmIChyYW5nZUVmZmljaWVuY3kgPCA3NSkge1xuICAgIGJvdHRsZW5lY2sgPSAncmFuZ2UnO1xuICAgIGhpbnQgPVxuICAgICAgcGFyYW1zLmNydWlzZVNwZWVkS3RzID4gNDRcbiAgICAgICAgPyAnRmx5aW5nIHRvbyBmYXN0IGNyZWF0ZXMgaGVhdnkgYWlyIGRyYWcgdGhhdCBkcmFpbnMgdGhlIGJhdHRlcnkhIEVhc2UgQ3J1aXNlIFNwZWVkIGJhY2sgdG8gMzZcdTIwMTM0MiBrdHMgYW5kIHdpZGVuIFdpbmdzcGFuIHRvIH4yLjAgbS4nXG4gICAgICAgIDogJ1dpbmcgTGlmdC10by1EcmFnIGlzIHRvbyBsb3cgZm9yIGEgc2luZ2xlLWNoYXJnZSByb3VuZCB0cmlwLiBUcnkgYSBXaW5nc3BhbiBhcm91bmQgMS45XHUyMDEzMi4yIG0gYW5kIEFpcmZvaWwgQW5nbGUgbmVhciA2XHUwMEIwXHUyMDEzN1x1MDBCMC4nO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBsaWZ0VG9EcmFnLFxuICAgIGZsaWdodFN0YWJpbGl0eSxcbiAgICByYW5nZUVmZmljaWVuY3ksXG4gICAgc3RhbGxSaXNrLFxuICAgIGVzdGltYXRlZFJhbmdlS20sXG4gICAgYm90dGxlbmVjayxcbiAgICBoaW50LFxuICAgIHBhc3NlZDogYm90dGxlbmVjayA9PT0gbnVsbCxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlQWlWaXNpb24ocGFyYW1zOiBBaVZpc2lvblBhcmFtcyk6IEFpVmlzaW9uTWV0cmljcyB7XG4gIGNvbnN0IGNvbmYgPSBwYXJhbXMuY29uZmlkZW5jZVRocmVzaG9sZDtcbiAgY29uc3QgbG93UGN0ID0gcGFyYW1zLmxvd0xpZ2h0U2FtcGxlUGN0O1xuXG4gIC8vIERheWxpZ2h0IGFjY3VyYWN5IGRyb3BzIGlmIGxvd0xpZ2h0U2FtcGxlUGN0IGNyb3dkcyBvdXQgZGF5bGlnaHQgdG9vIG11Y2ggKD42MiUpIG9yIGNvbmZpZGVuY2UgaXMgZXh0cmVtZVxuICBjb25zdCBkYXlEYXRhUXVhbGl0eSA9IGxvd1BjdCA+IDYwID8gOTYgLSAobG93UGN0IC0gNjApICogMS40IDogOTY7XG4gIGNvbnN0IGNvbmZSZWNhbGxQZW5hbHR5ID0gY29uZiA+IDAuNzggPyAoY29uZiAtIDAuNzgpICogOTUgOiAwO1xuICBjb25zdCBkYXlsaWdodEFjY3VyYWN5ID0gTWF0aC5yb3VuZChcbiAgICBNYXRoLm1heCg0MCwgTWF0aC5taW4oOTksIGRheURhdGFRdWFsaXR5IC0gY29uZlJlY2FsbFBlbmFsdHkgKyAocGFyYW1zLnRoZXJtYWxGdXNpb24gPyAyIDogMCkpKVxuICApO1xuXG4gIC8vIExvdy1saWdodCBhY2N1cmFjeSBzdWZmZXJzIHNldmVyZSBBSSBiaWFzIHdoZW4gbG93TGlnaHRTYW1wbGVQY3QgPCA0MCUhXG4gIGNvbnN0IGxvd0RhdGFRdWFsaXR5ID1cbiAgICBsb3dQY3QgPCA0NVxuICAgICAgPyA0OCArIChsb3dQY3QgLyA0NSkgKiA0MFxuICAgICAgOiA4OCArIE1hdGgubWluKDYsIChsb3dQY3QgLSA0NSkgKiAwLjM1KTtcbiAgY29uc3QgdGhlcm1hbEJvbnVzID0gcGFyYW1zLnRoZXJtYWxGdXNpb24gPyAxMSA6IDA7XG4gIGNvbnN0IGxvd0xpZ2h0QWNjdXJhY3kgPSBNYXRoLnJvdW5kKFxuICAgIE1hdGgubWF4KDMyLCBNYXRoLm1pbig5OSwgbG93RGF0YVF1YWxpdHkgKyB0aGVybWFsQm9udXMgLSBjb25mUmVjYWxsUGVuYWx0eSAqIDEuMTUpKVxuICApO1xuXG4gIC8vIEZhbHNlIGFsYXJtIHJhdGUgcmlzZXMgd2hlbiBjb25maWRlbmNlIHRocmVzaG9sZCBpcyB0b28gbG93ICg8IDAuNTgpXG4gIGNvbnN0IHJhd0ZhbHNlQWxhcm0gPVxuICAgIGNvbmYgPCAwLjYyID8gOCArICgwLjYyIC0gY29uZikgKiA5NSA6IE1hdGgubWF4KDIsIDggLSAoY29uZiAtIDAuNjIpICogMjApO1xuICBjb25zdCBmYWxzZUFsYXJtUmF0ZSA9IE1hdGgucm91bmQoXG4gICAgTWF0aC5tYXgoMSwgTWF0aC5taW4oNjUsIHJhd0ZhbHNlQWxhcm0gLSAocGFyYW1zLnRoZXJtYWxGdXNpb24gPyAzIDogMCkpKVxuICApO1xuXG4gIGNvbnN0IGJpYXNHYXAgPSBNYXRoLm1heCgwLCBkYXlsaWdodEFjY3VyYWN5IC0gbG93TGlnaHRBY2N1cmFjeSk7XG4gIGNvbnN0IGRldGVjdGlvbkFjY3VyYWN5ID0gTWF0aC5yb3VuZChcbiAgICBNYXRoLm1heCgyMCwgTWF0aC5taW4oOTksIGRheWxpZ2h0QWNjdXJhY3kgKiAwLjQgKyBsb3dMaWdodEFjY3VyYWN5ICogMC42IC0gZmFsc2VBbGFybVJhdGUgKiAwLjM1KSlcbiAgKTtcblxuICBsZXQgYm90dGxlbmVjazogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBoaW50OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcblxuICBpZiAobG93TGlnaHRBY2N1cmFjeSA8IDg1KSB7XG4gICAgYm90dGxlbmVjayA9ICdiaWFzJztcbiAgICBoaW50ID0gIXBhcmFtcy50aGVybWFsRnVzaW9uICYmIGxvd1BjdCA+PSA0MlxuICAgICAgPyAnVHJhaW5pbmcgYmFsYW5jZSBpcyBtdWNoIGJldHRlciwgYnV0IGRhcmsgc3Rvcm0gY2xvdWRzIHN0aWxsIGhpZGUgc3Vydml2b3JzISBFbmFibGUgVGhlcm1hbCArIFZpc3VhbCBGdXNpb24gc28gdGhlIENOTiBzcG90cyB3YXJtIGhlYXQgc2lnbmF0dXJlcy4nXG4gICAgICA6IGBMb3ctTGlnaHQgQmlhcyBkZXRlY3RlZCEgWW91ciBDTk4gb25seSBoaXRzICR7bG93TGlnaHRBY2N1cmFjeX0lIGluIGRhcmsgc3Rvcm0gem9uZXMuIFJlYmFsYW5jZSB0aGUgdHJhaW5pbmcgZGF0YXNldCB0byA0NSVcdTIwMTM1NSUgTG93LUxpZ2h0IHNhbXBsZXMgYW5kIGVuYWJsZSBUaGVybWFsIEZ1c2lvbi5gO1xuICB9IGVsc2UgaWYgKGRheWxpZ2h0QWNjdXJhY3kgPCA4NSkge1xuICAgIGJvdHRsZW5lY2sgPSAnZGF5bGlnaHQnO1xuICAgIGhpbnQgPVxuICAgICAgY29uZiA+IDAuNzhcbiAgICAgICAgPyAnQ29uZmlkZW5jZSBUaHJlc2hvbGQgaXMgdG9vIHN0cmljdFx1MjAxNHRoZSBBSSBpcyBpZ25vcmluZyByZWFsIHN1cnZpdm9ycyEgTG93ZXIgQ29uZmlkZW5jZSBUaHJlc2hvbGQgaW50byB0aGUgMC42MFx1MjAxMzAuNzUgcmFuZ2UuJ1xuICAgICAgICA6ICdUb28gZmV3IGRheWxpZ2h0IHNhbXBsZXMgbGVmdCBpbiB0aGUgZGF0YXNldCEgS2VlcCBMb3ctTGlnaHQgVHJhaW5pbmcgU2hhcmUgYXJvdW5kIDQ1JVx1MjAxMzU1JSBzbyBib3RoIGRheSBhbmQgc3Rvcm0gem9uZXMgc3RheSBhY2N1cmF0ZS4nO1xuICB9IGVsc2UgaWYgKGZhbHNlQWxhcm1SYXRlID4gMTIpIHtcbiAgICBib3R0bGVuZWNrID0gJ2ZhbHNlQWxhcm0nO1xuICAgIGhpbnQgPSBgRmFsc2UgYWxhcm1zICgke2ZhbHNlQWxhcm1SYXRlfSUpIGFyZSB0b28gaGlnaFx1MjAxNHRoZSBkcm9uZXMgd2lsbCB3YXN0ZSBiYXR0ZXJ5IGluc3BlY3Rpbmcgd2hpdGVjYXAgd2F2ZXMhIFJhaXNlIENvbmZpZGVuY2UgVGhyZXNob2xkIHRvIDAuNjJcdTIwMTMwLjc1LmA7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGRheWxpZ2h0QWNjdXJhY3ksXG4gICAgbG93TGlnaHRBY2N1cmFjeSxcbiAgICBmYWxzZUFsYXJtUmF0ZSxcbiAgICBkZXRlY3Rpb25BY2N1cmFjeSxcbiAgICBiaWFzR2FwLFxuICAgIGJvdHRsZW5lY2ssXG4gICAgaGludCxcbiAgICBwYXNzZWQ6IGJvdHRsZW5lY2sgPT09IG51bGwsXG4gIH07XG59XG5cbmZ1bmN0aW9uIHJlYWNoYWJsZUNvbW11bml0aWVzKGxpbmtzOiBNZXNoTGlua1tdLCBkaXNhYmxlZE5vZGVJZDogc3RyaW5nIHwgbnVsbCk6IFNldDxzdHJpbmc+IHtcbiAgY29uc3QgYWRqID0gbmV3IE1hcDxzdHJpbmcsIHN0cmluZ1tdPigpO1xuICBmb3IgKGNvbnN0IG5vZGUgb2YgTUVTSF9OT0RFUykge1xuICAgIGlmIChub2RlLmlkICE9PSBkaXNhYmxlZE5vZGVJZCkge1xuICAgICAgYWRqLnNldChub2RlLmlkLCBbXSk7XG4gICAgfVxuICB9XG4gIGZvciAoY29uc3QgbGluayBvZiBsaW5rcykge1xuICAgIGlmIChsaW5rLmEgPT09IGRpc2FibGVkTm9kZUlkIHx8IGxpbmsuYiA9PT0gZGlzYWJsZWROb2RlSWQpIGNvbnRpbnVlO1xuICAgIGFkai5nZXQobGluay5hKT8ucHVzaChsaW5rLmIpO1xuICAgIGFkai5nZXQobGluay5iKT8ucHVzaChsaW5rLmEpO1xuICB9XG5cbiAgY29uc3QgdmlzaXRlZCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBxdWV1ZTogc3RyaW5nW10gPSBbXTtcbiAgaWYgKGRpc2FibGVkTm9kZUlkICE9PSAnYmFzZScpIHtcbiAgICB2aXNpdGVkLmFkZCgnYmFzZScpO1xuICAgIHF1ZXVlLnB1c2goJ2Jhc2UnKTtcbiAgfVxuICB3aGlsZSAocXVldWUubGVuZ3RoID4gMCkge1xuICAgIGNvbnN0IGN1ciA9IHF1ZXVlLnNoaWZ0KCkhO1xuICAgIGZvciAoY29uc3QgbmV4dCBvZiBhZGouZ2V0KGN1cikgfHwgW10pIHtcbiAgICAgIGlmICghdmlzaXRlZC5oYXMobmV4dCkpIHtcbiAgICAgICAgdmlzaXRlZC5hZGQobmV4dCk7XG4gICAgICAgIHF1ZXVlLnB1c2gobmV4dCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgcmVhY2hlZCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBmb3IgKGNvbnN0IG5vZGUgb2YgTUVTSF9OT0RFUykge1xuICAgIGlmIChub2RlLmtpbmQgPT09ICdjb21tdW5pdHknICYmIHZpc2l0ZWQuaGFzKG5vZGUuaWQpKSB7XG4gICAgICByZWFjaGVkLmFkZChub2RlLmlkKTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWNoZWQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZU1lc2gobGlua3M6IE1lc2hMaW5rW10pOiBNZXNoTWV0cmljcyB7XG4gIGNvbnN0IGNvbW11bml0aWVzID0gTUVTSF9OT0RFUy5maWx0ZXIoKG4pID0+IG4ua2luZCA9PT0gJ2NvbW11bml0eScpO1xuICBjb25zdCB0b3RhbENvbW11bml0aWVzID0gY29tbXVuaXRpZXMubGVuZ3RoO1xuICBjb25zdCBtYXhMaW5rcyA9IDEwO1xuXG4gIGNvbnN0IGJhc2VSZWFjaGVkID0gcmVhY2hhYmxlQ29tbXVuaXRpZXMobGlua3MsIG51bGwpO1xuICBjb25zdCB3aXRob3V0Tm9ydGggPSByZWFjaGFibGVDb21tdW5pdGllcyhsaW5rcywgJ3JlbGF5X24nKTtcbiAgY29uc3Qgd2l0aG91dFNvdXRoID0gcmVhY2hhYmxlQ29tbXVuaXRpZXMobGlua3MsICdyZWxheV9zJyk7XG5cbiAgY29uc3QgY29ubmVjdGVkQ29tbXVuaXRpZXMgPSBiYXNlUmVhY2hlZC5zaXplO1xuICBjb25zdCBzdXJ2aXZlc05vcnRoRHJvcG91dCA9IHdpdGhvdXROb3J0aC5zaXplID09PSB0b3RhbENvbW11bml0aWVzO1xuICBjb25zdCBzdXJ2aXZlc1NvdXRoRHJvcG91dCA9IHdpdGhvdXRTb3V0aC5zaXplID09PSB0b3RhbENvbW11bml0aWVzO1xuICBjb25zdCByZWR1bmRhbnRQYXRocyA9IHN1cnZpdmVzTm9ydGhEcm9wb3V0ICYmIHN1cnZpdmVzU291dGhEcm9wb3V0O1xuXG4gIC8vIFNjb3JlIHJlc2lsaWVuY2VcbiAgbGV0IHJlc2lsaWVuY2UgPSAoY29ubmVjdGVkQ29tbXVuaXRpZXMgLyB0b3RhbENvbW11bml0aWVzKSAqIDQ1O1xuICBpZiAoc3Vydml2ZXNOb3J0aERyb3BvdXQpIHJlc2lsaWVuY2UgKz0gMjQ7XG4gIGlmIChzdXJ2aXZlc1NvdXRoRHJvcG91dCkgcmVzaWxpZW5jZSArPSAyNDtcbiAgaWYgKGxpbmtzLmxlbmd0aCA8PSBtYXhMaW5rcyAmJiByZWR1bmRhbnRQYXRocykge1xuICAgIHJlc2lsaWVuY2UgKz0gTWF0aC5tYXgoMCwgNyAtIE1hdGgubWF4KDAsIGxpbmtzLmxlbmd0aCAtIDYpKTtcbiAgfVxuICBjb25zdCBuZXR3b3JrUmVzaWxpZW5jZSA9IE1hdGgucm91bmQoTWF0aC5tYXgoMCwgTWF0aC5taW4oOTksIHJlc2lsaWVuY2UpKSk7XG5cbiAgbGV0IGJvdHRsZW5lY2s6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgaGludDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG5cbiAgaWYgKGNvbm5lY3RlZENvbW11bml0aWVzIDwgdG90YWxDb21tdW5pdGllcykge1xuICAgIGJvdHRsZW5lY2sgPSAnZGlzY29ubmVjdGVkJztcbiAgICBoaW50ID1cbiAgICAgICdOb3QgYWxsIHN0cmFuZGVkIGNvbW11bml0aWVzIGFyZSBsaW5rZWQgdG8gQmFzZSBDb21tYW5kISBUYXAgcGFpcnMgb2Ygbm9kZXMgb24gdGhlIG1hcCAob3IgdXNlIHRoZSBRdWljayBMaW5rcyBiZWxvdykgdG8gY29ubmVjdCBhbGwgMyBjb21tdW5pdGllcy4nO1xuICB9IGVsc2UgaWYgKGxpbmtzLmxlbmd0aCA+IG1heExpbmtzKSB7XG4gICAgYm90dGxlbmVjayA9ICd0b29NYW55TGlua3MnO1xuICAgIGhpbnQgPSBgVG9vIG1hbnkgcmFkaW8gbGlua3MgKCR7bGlua3MubGVuZ3RofS8ke21heExpbmtzfSkgY2F1c2UgaW50ZXJmZXJlbmNlISBSZW1vdmUgYW4gZXh0cmEgbGluayBieSB0YXBwaW5nIGl0cyB0d28gbm9kZXMgYWdhaW4uYDtcbiAgfSBlbHNlIGlmICghc3Vydml2ZXNOb3J0aERyb3BvdXQpIHtcbiAgICBib3R0bGVuZWNrID0gJ25vcnRoRHJvcG91dCc7XG4gICAgaGludCA9XG4gICAgICAnU2luZ2xlLXBvaW50IGZhaWx1cmUhIElmIE5vcnRoIEJ1b3kgZmFpbHMgaW4gdGhlIHR5cGhvb24sIGNvbW11bml0aWVzIGxvc2Ugc2lnbmFsLiBBZGQgYSBiYWNrdXAgcm91dGUgdGhyb3VnaCBTb3V0aCBCdW95IChCYXNlIFx1MjE5NCBTb3V0aCBCdW95IFx1MjE5NCBDb3JhbCBDb3ZlKS4nO1xuICB9IGVsc2UgaWYgKCFzdXJ2aXZlc1NvdXRoRHJvcG91dCkge1xuICAgIGJvdHRsZW5lY2sgPSAnc291dGhEcm9wb3V0JztcbiAgICBoaW50ID1cbiAgICAgICdTaW5nbGUtcG9pbnQgZmFpbHVyZSEgSWYgU291dGggQnVveSBkcm9wcyBvdXQsIHNpZ25hbCBicmVha3MuIEVuc3VyZSBhIHNlY29uZCByb3V0ZSBleGlzdHMgdGhyb3VnaCBOb3J0aCBCdW95IChCYXNlIFx1MjE5NCBOb3J0aCBCdW95IFx1MjE5NCBIYXJib3IgQ2xpbmljKS4nO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBjb25uZWN0ZWRDb21tdW5pdGllcyxcbiAgICB0b3RhbENvbW11bml0aWVzLFxuICAgIHN1cnZpdmVzTm9ydGhEcm9wb3V0LFxuICAgIHN1cnZpdmVzU291dGhEcm9wb3V0LFxuICAgIHJlZHVuZGFudFBhdGhzLFxuICAgIGxpbmtDb3VudDogbGlua3MubGVuZ3RoLFxuICAgIG1heExpbmtzLFxuICAgIG5ldHdvcmtSZXNpbGllbmNlLFxuICAgIGJvdHRsZW5lY2ssXG4gICAgaGludCxcbiAgICBwYXNzZWQ6IGJvdHRsZW5lY2sgPT09IG51bGwsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRSZWFjaGFibGVOb2RlSWRzKGxpbmtzOiBNZXNoTGlua1tdLCBkaXNhYmxlZE5vZGVJZDogc3RyaW5nIHwgbnVsbCk6IFNldDxzdHJpbmc+IHtcbiAgY29uc3QgYWRqID0gbmV3IE1hcDxzdHJpbmcsIHN0cmluZ1tdPigpO1xuICBmb3IgKGNvbnN0IG5vZGUgb2YgTUVTSF9OT0RFUykge1xuICAgIGlmIChub2RlLmlkICE9PSBkaXNhYmxlZE5vZGVJZCkgYWRqLnNldChub2RlLmlkLCBbXSk7XG4gIH1cbiAgZm9yIChjb25zdCBsaW5rIG9mIGxpbmtzKSB7XG4gICAgaWYgKGxpbmsuYSA9PT0gZGlzYWJsZWROb2RlSWQgfHwgbGluay5iID09PSBkaXNhYmxlZE5vZGVJZCkgY29udGludWU7XG4gICAgYWRqLmdldChsaW5rLmEpPy5wdXNoKGxpbmsuYik7XG4gICAgYWRqLmdldChsaW5rLmIpPy5wdXNoKGxpbmsuYSk7XG4gIH1cbiAgY29uc3QgdmlzaXRlZCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBxdWV1ZTogc3RyaW5nW10gPSBbXTtcbiAgaWYgKGRpc2FibGVkTm9kZUlkICE9PSAnYmFzZScpIHtcbiAgICB2aXNpdGVkLmFkZCgnYmFzZScpO1xuICAgIHF1ZXVlLnB1c2goJ2Jhc2UnKTtcbiAgfVxuICB3aGlsZSAocXVldWUubGVuZ3RoID4gMCkge1xuICAgIGNvbnN0IGN1ciA9IHF1ZXVlLnNoaWZ0KCkhO1xuICAgIGZvciAoY29uc3QgbmV4dCBvZiBhZGouZ2V0KGN1cikgfHwgW10pIHtcbiAgICAgIGlmICghdmlzaXRlZC5oYXMobmV4dCkpIHtcbiAgICAgICAgdmlzaXRlZC5hZGQobmV4dCk7XG4gICAgICAgIHF1ZXVlLnB1c2gobmV4dCk7XG4gICAgICB9XG4gICAgfVxuICB9XG4gIHJldHVybiB2aXNpdGVkO1xufVxuIiwgImltcG9ydCB7IGhhc0xpbmsgfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHtcbiAgQWVyb01ldHJpY3MsXG4gIEFlcm9QYXJhbXMsXG4gIEFpVmlzaW9uTWV0cmljcyxcbiAgQWlWaXNpb25QYXJhbXMsXG4gIEhhcmR3YXJlTWV0cmljcyxcbiAgSGFyZHdhcmVQYXJhbXMsXG4gIE1lc2hMaW5rLFxuICBNZXNoTWV0cmljcyxcbiAgUGNiUG93ZXJNb2RlLFxuICBTdGF0aW9uSWQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFN0YXRpb25VSVN0YXRlIHtcbiAgYWN0aXZlU3RhdGlvbjogU3RhdGlvbklkO1xuICB2ZXJpZmllZDogUmVjb3JkPFN0YXRpb25JZCwgYm9vbGVhbj47XG4gIGh3OiBIYXJkd2FyZVBhcmFtcztcbiAgaHdNZXRyaWNzOiBIYXJkd2FyZU1ldHJpY3M7XG4gIGFlcm86IEFlcm9QYXJhbXM7XG4gIGFlcm9NZXRyaWNzOiBBZXJvTWV0cmljcztcbiAgYWk6IEFpVmlzaW9uUGFyYW1zO1xuICBhaU1ldHJpY3M6IEFpVmlzaW9uTWV0cmljcztcbiAgbWVzaExpbmtzOiBNZXNoTGlua1tdO1xuICBtZXNoTWV0cmljczogTWVzaE1ldHJpY3M7XG4gIGRyb3BvdXROb2RlSWQ6IHN0cmluZyB8IG51bGw7XG4gIGFsbFZlcmlmaWVkOiBib29sZWFuO1xuICBpc0ZseWluZzogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTdGF0aW9uVUlDYWxsYmFja3Mge1xuICBvbkhhcmR3YXJlQ2hhbmdlOiAocGF0Y2g6IFBhcnRpYWw8SGFyZHdhcmVQYXJhbXM+KSA9PiB2b2lkO1xuICBvbkFlcm9DaGFuZ2U6IChwYXRjaDogUGFydGlhbDxBZXJvUGFyYW1zPikgPT4gdm9pZDtcbiAgb25BaUNoYW5nZTogKHBhdGNoOiBQYXJ0aWFsPEFpVmlzaW9uUGFyYW1zPikgPT4gdm9pZDtcbiAgb25Ub2dnbGVMaW5rOiAoYTogc3RyaW5nLCBiOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlRHJvcG91dDogKG5vZGVJZDogc3RyaW5nKSA9PiB2b2lkO1xuICBvblZlcmlmeVN0YXRpb246IChzdGF0aW9uOiBTdGF0aW9uSWQpID0+IHZvaWQ7XG4gIG9uTGF1bmNoRmxlZXQ6ICgpID0+IHZvaWQ7XG4gIG9uU2hvd1Rlcm06ICh0ZXJtSWQ6IHN0cmluZywgYW5jaG9yOiBIVE1MRWxlbWVudCkgPT4gdm9pZDtcbiAgb25IaWRlVGVybTogKCkgPT4gdm9pZDtcbiAgb25Bc2tNZW50b3I6ICgpID0+IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIHRlcm0oaWQ6IHN0cmluZywgbGFiZWw6IHN0cmluZyk6IHN0cmluZyB7XG4gIHJldHVybiBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJ0ZXJtLWxpbmtcIiBkYXRhLXRlcm09XCIke2lkfVwiPiR7bGFiZWx9PC9idXR0b24+YDtcbn1cblxuY29uc3QgUVVJQ0tfTUVTSF9MSU5LUzogQXJyYXk8eyBhOiBzdHJpbmc7IGI6IHN0cmluZzsgbGFiZWw6IHN0cmluZyB9PiA9IFtcbiAgeyBhOiAnYmFzZScsIGI6ICdyZWxheV9uJywgbGFiZWw6ICdCYXNlIFx1MjE5NCBOb3J0aCBCdW95JyB9LFxuICB7IGE6ICdiYXNlJywgYjogJ3JlbGF5X3MnLCBsYWJlbDogJ0Jhc2UgXHUyMTk0IFNvdXRoIEJ1b3knIH0sXG4gIHsgYTogJ3JlbGF5X24nLCBiOiAnY19oYXJib3InLCBsYWJlbDogJ05vcnRoIFx1MjE5NCBIYXJib3InIH0sXG4gIHsgYTogJ3JlbGF5X3MnLCBiOiAnY19jb3ZlJywgbGFiZWw6ICdTb3V0aCBcdTIxOTQgQ29yYWwgQ292ZScgfSxcbiAgeyBhOiAncmVsYXlfcycsIGI6ICdjX3JpZGdlJywgbGFiZWw6ICdTb3V0aCBcdTIxOTQgQmVhY29uIFJpZGdlJyB9LFxuICB7IGE6ICdjX2hhcmJvcicsIGI6ICdjX3JpZGdlJywgbGFiZWw6ICdIYXJib3IgXHUyMTk0IEJlYWNvbicgfSxcbiAgeyBhOiAnY19yaWRnZScsIGI6ICdjX2NvdmUnLCBsYWJlbDogJ0JlYWNvbiBcdTIxOTQgQ29yYWwgQ292ZScgfSxcbiAgeyBhOiAncmVsYXlfbicsIGI6ICdjX3JpZGdlJywgbGFiZWw6ICdOb3J0aCBcdTIxOTQgQmVhY29uJyB9LFxuXTtcblxuZXhwb3J0IGNsYXNzIFN0YXRpb25VSSB7XG4gIHByaXZhdGUgY29udGFpbmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjYjogU3RhdGlvblVJQ2FsbGJhY2tzO1xuXG4gIGNvbnN0cnVjdG9yKGNvbnRhaW5lcjogSFRNTEVsZW1lbnQsIGNiOiBTdGF0aW9uVUlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNvbnRhaW5lciA9IGNvbnRhaW5lcjtcbiAgICB0aGlzLmNiID0gY2I7XG5cbiAgICB0aGlzLmNvbnRhaW5lci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsIHRoaXMuaGFuZGxlSW5wdXQpO1xuICAgIHRoaXMuY29udGFpbmVyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5oYW5kbGVDbGljayk7XG4gICAgdGhpcy5jb250YWluZXIuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm92ZXInLCB0aGlzLmhhbmRsZVBvaW50ZXJPdmVyKTtcbiAgICB0aGlzLmNvbnRhaW5lci5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyb3V0JywgdGhpcy5oYW5kbGVQb2ludGVyT3V0KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlSW5wdXQgPSAoZXY6IEV2ZW50KTogdm9pZCA9PiB7XG4gICAgY29uc3QgZWwgPSBldi50YXJnZXQgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICBpZiAoIWVsIHx8IGVsLnRhZ05hbWUgIT09ICdJTlBVVCcpIHJldHVybjtcbiAgICBjb25zdCB2YWwgPSBOdW1iZXIoZWwudmFsdWUpO1xuICAgIHN3aXRjaCAoZWwuaWQpIHtcbiAgICAgIGNhc2UgJ2N0cmwtYmF0dGVyeSc6XG4gICAgICAgIHRoaXMuY2Iub25IYXJkd2FyZUNoYW5nZSh7IGJhdHRlcnlNYWg6IHZhbCB9KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdjdHJsLXBheWxvYWQnOlxuICAgICAgICB0aGlzLmNiLm9uSGFyZHdhcmVDaGFuZ2UoeyBwYXlsb2FkS2c6IHZhbCB9KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdjdHJsLXdpbmdzcGFuJzpcbiAgICAgICAgdGhpcy5jYi5vbkFlcm9DaGFuZ2UoeyB3aW5nc3Bhbk06IHZhbCB9KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdjdHJsLWFpcmZvaWwnOlxuICAgICAgICB0aGlzLmNiLm9uQWVyb0NoYW5nZSh7IGFpcmZvaWxBbmdsZURlZzogdmFsIH0pO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2N0cmwtc3BlZWQnOlxuICAgICAgICB0aGlzLmNiLm9uQWVyb0NoYW5nZSh7IGNydWlzZVNwZWVkS3RzOiB2YWwgfSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnY3RybC1jb25mJzpcbiAgICAgICAgdGhpcy5jYi5vbkFpQ2hhbmdlKHsgY29uZmlkZW5jZVRocmVzaG9sZDogdmFsIH0pO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2N0cmwtbG93bGlnaHQnOlxuICAgICAgICB0aGlzLmNiLm9uQWlDaGFuZ2UoeyBsb3dMaWdodFNhbXBsZVBjdDogdmFsIH0pO1xuICAgICAgICBicmVhaztcbiAgICB9XG4gIH07XG5cbiAgcHJpdmF0ZSBoYW5kbGVDbGljayA9IChldjogTW91c2VFdmVudCk6IHZvaWQgPT4ge1xuICAgIGNvbnN0IHRhcmdldCA9IChldi50YXJnZXQgYXMgSFRNTEVsZW1lbnQpPy5jbG9zZXN0KCdidXR0b24nKSBhcyBIVE1MRWxlbWVudCB8IG51bGw7XG4gICAgaWYgKCF0YXJnZXQpIHJldHVybjtcblxuICAgIGlmICh0YXJnZXQuZGF0YXNldC50ZXJtKSB7XG4gICAgICB0aGlzLmNiLm9uU2hvd1Rlcm0odGFyZ2V0LmRhdGFzZXQudGVybSwgdGFyZ2V0KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRhcmdldC5kYXRhc2V0LnBjYikge1xuICAgICAgdGhpcy5jYi5vbkhhcmR3YXJlQ2hhbmdlKHsgcGNiUG93ZXJNb2RlOiB0YXJnZXQuZGF0YXNldC5wY2IgYXMgUGNiUG93ZXJNb2RlIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGFyZ2V0LmlkID09PSAnYnRuLXRvZ2dsZS10aGVybWFsJykge1xuICAgICAgdGhpcy5jYi5vbkFpQ2hhbmdlKHsgdGhlcm1hbEZ1c2lvbjogdGFyZ2V0LmRhdGFzZXQub24gIT09ICd0cnVlJyB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRhcmdldC5kYXRhc2V0LmxpbmtBICYmIHRhcmdldC5kYXRhc2V0LmxpbmtCKSB7XG4gICAgICB0aGlzLmNiLm9uVG9nZ2xlTGluayh0YXJnZXQuZGF0YXNldC5saW5rQSwgdGFyZ2V0LmRhdGFzZXQubGlua0IpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGFyZ2V0LmRhdGFzZXQuZHJvcG91dCkge1xuICAgICAgdGhpcy5jYi5vblRvZ2dsZURyb3BvdXQodGFyZ2V0LmRhdGFzZXQuZHJvcG91dCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0YXJnZXQuZGF0YXNldC52ZXJpZnkpIHtcbiAgICAgIHRoaXMuY2Iub25WZXJpZnlTdGF0aW9uKE51bWJlcih0YXJnZXQuZGF0YXNldC52ZXJpZnkpIGFzIFN0YXRpb25JZCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0YXJnZXQuaWQgPT09ICdidG4tcGFuZWwtbGF1bmNoJykge1xuICAgICAgdGhpcy5jYi5vbkxhdW5jaEZsZWV0KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0YXJnZXQuaWQgPT09ICdidG4tc3RhdGlvbi1oZWxwJykge1xuICAgICAgdGhpcy5jYi5vbkFza01lbnRvcigpO1xuICAgIH1cbiAgfTtcblxuICBwcml2YXRlIGhhbmRsZVBvaW50ZXJPdmVyID0gKGV2OiBQb2ludGVyRXZlbnQpOiB2b2lkID0+IHtcbiAgICBpZiAoZXYucG9pbnRlclR5cGUgPT09ICd0b3VjaCcpIHJldHVybjtcbiAgICBjb25zdCB0ID0gKGV2LnRhcmdldCBhcyBIVE1MRWxlbWVudCk/LmNsb3Nlc3QoJ1tkYXRhLXRlcm1dJykgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgIGlmICh0Py5kYXRhc2V0LnRlcm0pIHtcbiAgICAgIHRoaXMuY2Iub25TaG93VGVybSh0LmRhdGFzZXQudGVybSwgdCk7XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlck91dCA9IChldjogUG9pbnRlckV2ZW50KTogdm9pZCA9PiB7XG4gICAgaWYgKGV2LnBvaW50ZXJUeXBlID09PSAndG91Y2gnKSByZXR1cm47XG4gICAgY29uc3QgdCA9IChldi50YXJnZXQgYXMgSFRNTEVsZW1lbnQpPy5jbG9zZXN0KCdbZGF0YS10ZXJtXScpIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICBpZiAodCkge1xuICAgICAgdGhpcy5jYi5vbkhpZGVUZXJtKCk7XG4gICAgfVxuICB9O1xuXG4gIHB1YmxpYyByZW5kZXIoc3RhdGU6IFN0YXRpb25VSVN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHN0YXRlLmFjdGl2ZVN0YXRpb247XG4gICAgY29uc3QgaXNWZXJpZmllZCA9IHN0YXRlLnZlcmlmaWVkW3NdO1xuXG4gICAgbGV0IGJvZHlIdG1sID0gJyc7XG4gICAgaWYgKHMgPT09IDEpIGJvZHlIdG1sID0gdGhpcy5yZW5kZXJIYXJkd2FyZShzdGF0ZSk7XG4gICAgZWxzZSBpZiAocyA9PT0gMikgYm9keUh0bWwgPSB0aGlzLnJlbmRlckFlcm8oc3RhdGUpO1xuICAgIGVsc2UgaWYgKHMgPT09IDMpIGJvZHlIdG1sID0gdGhpcy5yZW5kZXJBaShzdGF0ZSk7XG4gICAgZWxzZSBib2R5SHRtbCA9IHRoaXMucmVuZGVyTWVzaChzdGF0ZSk7XG5cbiAgICBjb25zdCBsYXVuY2hCdG4gPSBzdGF0ZS5hbGxWZXJpZmllZFxuICAgICAgPyBgPGJ1dHRvbiBpZD1cImJ0bi1wYW5lbC1sYXVuY2hcIiBjbGFzcz1cImJ0bi1wcmltYXJ5IGJ0bi1lbWVyYWxkXCIgdHlwZT1cImJ1dHRvblwiICR7XG4gICAgICAgICAgc3RhdGUuaXNGbHlpbmcgPyAnZGlzYWJsZWQnIDogJydcbiAgICAgICAgfT4ke3N0YXRlLmlzRmx5aW5nID8gJ0ZMRUVUIElOIEZMSUdIVC4uLicgOiAnXHUyNUI2IExBVU5DSCBBVVRPTk9NT1VTIEZMRUVUJ308L2J1dHRvbj5gXG4gICAgICA6ICcnO1xuXG4gICAgY29uc3QgdmVyaWZ5TGFiZWwgPSBpc1ZlcmlmaWVkXG4gICAgICA/IGBcdTI3MTMgU1RBVElPTiAwJHtzfSBWRVJJRklFRCAoUkUtQ0hFQ0spYFxuICAgICAgOiBgVkVSSUZZICYgTE9DSyBTVEFUSU9OIDAke3N9YDtcblxuICAgIHRoaXMuY29udGFpbmVyLmlubmVySFRNTCA9IGBcbiAgICAgICR7Ym9keUh0bWx9XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdGlvbi1mb290ZXJcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgZGF0YS12ZXJpZnk9XCIke3N9XCIgdHlwZT1cImJ1dHRvblwiICR7XG4gICAgICAgICAgc3RhdGUuaXNGbHlpbmcgPyAnZGlzYWJsZWQnIDogJydcbiAgICAgICAgfT4ke3ZlcmlmeUxhYmVsfTwvYnV0dG9uPlxuICAgICAgICAke2xhdW5jaEJ0bn1cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckhhcmR3YXJlKHN0OiBTdGF0aW9uVUlTdGF0ZSk6IHN0cmluZyB7XG4gICAgY29uc3QgeyBodywgaHdNZXRyaWNzOiBtIH0gPSBzdDtcbiAgICBjb25zdCB3ZWlnaHRTdGF0dXMgPSBtLnRvdGFsV2VpZ2h0S2cgPiBtLm1heFRha2VvZmZLZyA/ICdiYWQnIDogJ29rJztcbiAgICBjb25zdCBwb3dlclN0YXR1cyA9IG0ucG93ZXJCdWRnZXRXaCA8IDE0MCA/ICd3YXJuJyA6ICdvayc7XG4gICAgY29uc3QgcGF5bG9hZFN0YXR1cyA9IGh3LnBheWxvYWRLZyA8IDEuMiA/ICd3YXJuJyA6ICdvayc7XG4gICAgY29uc3QgcGNiU3RhdHVzID0gbS5haUNvbXB1dGVSZWFkeSA/ICdvaycgOiAnd2Fybic7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cInN0YXRpb24taGVhZFwiPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0aW9uLWtpY2tlclwiPlNUQVRJT04gMDEgXHUwMEI3IEhBUkRXQVJFPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwic3RhdGlvbi10aXRsZVwiPlBDQiAmYW1wOyBCYXR0ZXJ5IFNpemluZzwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXN0YXRpb24taGVscFwiIGNsYXNzPVwiaWNvbi1idG5cIiB0eXBlPVwiYnV0dG9uXCIgdGl0bGU9XCJTdGF0aW9uIEd1aWRlXCI+aTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgICA8cCBjbGFzcz1cInN0YXRpb24tZ29hbFwiPlxuICAgICAgICBCYWxhbmNlICR7dGVybSgnbGlwbycsICdMaVBvIGJhdHRlcnknKX0gZW5lcmd5LCAke3Rlcm0oJ3BjYicsICdQQ0InKX0gcG93ZXIgZHJhdywgYW5kIG1lZGljYWwgJHt0ZXJtKCdwYXlsb2FkJywgJ3BheWxvYWQnKX0gd2l0aG91dCBleGNlZWRpbmcgdGFrZW9mZiB3ZWlnaHQuXG4gICAgICA8L3A+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJjdHJsLWdyb3VwXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjdHJsLWNhcmQgJHttLmJvdHRsZW5lY2sgPT09ICdiYXR0ZXJ5JyB8fCBtLmJvdHRsZW5lY2sgPT09ICd3ZWlnaHQnID8gJ2lzLWJvdHRsZW5lY2snIDogJyd9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImN0cmwtcm93XCI+XG4gICAgICAgICAgICA8bGFiZWwgY2xhc3M9XCJjdHJsLWxhYmVsXCIgZm9yPVwiY3RybC1iYXR0ZXJ5XCI+TGlQbyBCYXR0ZXJ5IENhcGFjaXR5PC9sYWJlbD5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY3RybC12YWxcIj4ke2h3LmJhdHRlcnlNYWgudG9Mb2NhbGVTdHJpbmcoKX0gbUFoICgke20uYmF0dGVyeVdofSBXaCk8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGlucHV0IGlkPVwiY3RybC1iYXR0ZXJ5XCIgdHlwZT1cInJhbmdlXCIgbWluPVwiNDAwMFwiIG1heD1cIjEyMDAwXCIgc3RlcD1cIjI1MFwiIHZhbHVlPVwiJHtody5iYXR0ZXJ5TWFofVwiIC8+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjdHJsLWNhcmQgJHttLmJvdHRsZW5lY2sgPT09ICdwY2InID8gJ2lzLWJvdHRsZW5lY2snIDogJyd9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImN0cmwtcm93XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImN0cmwtbGFiZWxcIj4ke3Rlcm0oJ3BjYicsICdQQ0InKX0gQXZpb25pY3MgUG93ZXIgUHJvZmlsZTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY3RybC12YWxcIj4ke20ucGNiV2F0dHN9IFc8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNlZy1ncm91cFwiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJzZWctYnRuICR7aHcucGNiUG93ZXJNb2RlID09PSAnZWNvJyA/ICdpcy1zZWxlY3RlZCcgOiAnJ31cIiBkYXRhLXBjYj1cImVjb1wiPlxuICAgICAgICAgICAgICBFY288c21hbGw+MzhXIFx1MDBCNyBObyBBSTwvc21hbGw+XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwic2VnLWJ0biAke2h3LnBjYlBvd2VyTW9kZSA9PT0gJ2JhbGFuY2VkJyA/ICdpcy1zZWxlY3RlZCcgOiAnJ31cIiBkYXRhLXBjYj1cImJhbGFuY2VkXCI+XG4gICAgICAgICAgICAgIEJhbGFuY2VkPHNtYWxsPjU2VyBcdTAwQjcgQUkgUmVhZHk8L3NtYWxsPlxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInNlZy1idG4gJHtody5wY2JQb3dlck1vZGUgPT09ICdvdmVyY2xvY2snID8gJ2lzLXNlbGVjdGVkJyA6ICcnfVwiIGRhdGEtcGNiPVwib3ZlcmNsb2NrXCI+XG4gICAgICAgICAgICAgIE92ZXJjbG9jazxzbWFsbD44MlcgXHUwMEI3IE1heDwvc21hbGw+XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImN0cmwtY2FyZCAke20uYm90dGxlbmVjayA9PT0gJ3BheWxvYWQnIHx8IG0uYm90dGxlbmVjayA9PT0gJ3dlaWdodCcgPyAnaXMtYm90dGxlbmVjaycgOiAnJ31cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY3RybC1yb3dcIj5cbiAgICAgICAgICAgIDxsYWJlbCBjbGFzcz1cImN0cmwtbGFiZWxcIiBmb3I9XCJjdHJsLXBheWxvYWRcIj5NZWRpY2FsIEFpZCBQYXlsb2FkPC9sYWJlbD5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY3RybC12YWxcIj4ke2h3LnBheWxvYWRLZy50b0ZpeGVkKDEpfSBrZzwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aW5wdXQgaWQ9XCJjdHJsLXBheWxvYWRcIiB0eXBlPVwicmFuZ2VcIiBtaW49XCIwLjhcIiBtYXg9XCIyLjJcIiBzdGVwPVwiMC4xXCIgdmFsdWU9XCIke2h3LnBheWxvYWRLZ31cIiAvPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwibWV0cmljcy1ncmlkXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtYm94ICR7d2VpZ2h0U3RhdHVzfVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtbmFtZVwiPjxzcGFuPlRha2VvZmYgV2VpZ2h0PC9zcGFuPjxzcGFuPk1heCAke20ubWF4VGFrZW9mZktnLnRvRml4ZWQoMSl9IGtnPC9zcGFuPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtdmFsXCI+JHttLnRvdGFsV2VpZ2h0S2cudG9GaXhlZCgyKX0ga2c8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWJhclwiPjxkaXYgY2xhc3M9XCJtZXRyaWMtYmFyLWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7TWF0aC5taW4oMTAwLCAobS50b3RhbFdlaWdodEtnIC8gNSkgKiAxMDApfSVcIj48L2Rpdj48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtYm94ICR7cG93ZXJTdGF0dXN9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1uYW1lXCI+PHNwYW4+UG93ZXIgQnVkZ2V0PC9zcGFuPjxzcGFuPk1pbiAxNDAgV2g8L3NwYW4+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy12YWxcIj4ke20ucG93ZXJCdWRnZXRXaH0gV2g8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWJhclwiPjxkaXYgY2xhc3M9XCJtZXRyaWMtYmFyLWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7TWF0aC5taW4oMTAwLCAobS5wb3dlckJ1ZGdldFdoIC8gMjIwKSAqIDEwMCl9JVwiPjwvZGl2PjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1ib3ggJHtwYXlsb2FkU3RhdHVzfVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtbmFtZVwiPjxzcGFuPkFpZCBLaXQgQ2FwYWNpdHk8L3NwYW4+PHNwYW4+TWluIDEuMiBrZzwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLXZhbFwiPiR7aHcucGF5bG9hZEtnID49IDEuMiA/ICczIC8gMyBLaXRzJyA6ICdVbmRlcnN0b2NrZWQnfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1ib3ggJHtwY2JTdGF0dXN9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1uYW1lXCI+PHNwYW4+QUkgQ29tcHV0ZSBCdXM8L3NwYW4+PHNwYW4+U3RhdGlvbiAwMzwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLXZhbFwiPiR7bS5haUNvbXB1dGVSZWFkeSA/ICdPTkxJTkUnIDogJ0xPVyBQV1InfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckFlcm8oc3Q6IFN0YXRpb25VSVN0YXRlKTogc3RyaW5nIHtcbiAgICBjb25zdCB7IGFlcm8sIGFlcm9NZXRyaWNzOiBtLCBod01ldHJpY3MgfSA9IHN0O1xuICAgIGNvbnN0IHN0YWJTdGF0dXMgPSBtLmZsaWdodFN0YWJpbGl0eSA+PSA3OCA/ICdvaycgOiAnd2Fybic7XG4gICAgY29uc3QgcmFuZ2VTdGF0dXMgPSBtLnJhbmdlRWZmaWNpZW5jeSA+PSA3NSA/ICdvaycgOiAnd2Fybic7XG4gICAgY29uc3QgbGRTdGF0dXMgPSBtLnN0YWxsUmlzayA/ICdiYWQnIDogbS5saWZ0VG9EcmFnID49IDExID8gJ29rJyA6ICd3YXJuJztcblxuICAgIC8vIE1pbmkgU1ZHIGFpcmZvaWwgYW5nbGUgZGlhZ3JhbVxuICAgIGNvbnN0IGFuZ2xlUmFkID0gKC1hZXJvLmFpcmZvaWxBbmdsZURlZyAqIE1hdGguUEkpIC8gMTgwO1xuICAgIGNvbnN0IGN4ID0gMTE1O1xuICAgIGNvbnN0IGN5ID0gMzI7XG4gICAgY29uc3QgeDEgPSBjeCAtIE1hdGguY29zKGFuZ2xlUmFkKSAqIDQyO1xuICAgIGNvbnN0IHkxID0gY3kgLSBNYXRoLnNpbihhbmdsZVJhZCkgKiA0MjtcbiAgICBjb25zdCB4MiA9IGN4ICsgTWF0aC5jb3MoYW5nbGVSYWQpICogNDI7XG4gICAgY29uc3QgeTIgPSBjeSArIE1hdGguc2luKGFuZ2xlUmFkKSAqIDQyO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0aW9uLWhlYWRcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdGlvbi1raWNrZXJcIj5TVEFUSU9OIDAyIFx1MDBCNyBBRVJPRFlOQU1JQ1M8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJzdGF0aW9uLXRpdGxlXCI+V2luZyBFZmZpY2llbmN5PC9oMj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gaWQ9XCJidG4tc3RhdGlvbi1oZWxwXCIgY2xhc3M9XCJpY29uLWJ0blwiIHR5cGU9XCJidXR0b25cIiB0aXRsZT1cIlN0YXRpb24gR3VpZGVcIj5pPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJmbG93LWluLWJhclwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImZsb3ctY2hpcFwiPkZST00gMDEgXHUyNzlDICR7aHdNZXRyaWNzLnBvd2VyQnVkZ2V0V2h9IFdoPC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImZsb3ctY2hpcFwiPldFSUdIVCAke2h3TWV0cmljcy50b3RhbFdlaWdodEtnLnRvRml4ZWQoMil9IGtnPC9zcGFuPlxuICAgICAgPC9kaXY+XG4gICAgICA8cCBjbGFzcz1cInN0YXRpb24tZ29hbFwiPlxuICAgICAgICBUdW5lICR7dGVybSgnYWlyZm9pbCcsICdhaXJmb2lsIGFuZ2xlJyl9IGFuZCB3aW5nc3BhbiBmb3IgaGlnaCAke3Rlcm0oJ2xpZnRUb0RyYWcnLCAnTGlmdC10by1EcmFnJyl9IHdpdGhvdXQgc3RhbGxpbmcgaW4gMzUta25vdCB0eXBob29uIGd1c3RzLlxuICAgICAgPC9wPlxuXG4gICAgICA8ZGl2IGNsYXNzPVwiZGlhZ3JhbS1ib3hcIj5cbiAgICAgICAgPHN2ZyB2aWV3Qm94PVwiMCAwIDIzMCA2MlwiIHdpZHRoPVwiMTAwJVwiIGhlaWdodD1cIjU2XCIgYXJpYS1sYWJlbD1cIkFpcmZvaWwgYW5nbGUgcHJldmlld1wiPlxuICAgICAgICAgIDxsaW5lIHgxPVwiMTJcIiB5MT1cIjMyXCIgeDI9XCIyMThcIiB5Mj1cIjMyXCIgc3Ryb2tlPVwicmdiYSgxNDgsMTYzLDE4NCwwLjI1KVwiIHN0cm9rZS1kYXNoYXJyYXk9XCI0IDRcIiAvPlxuICAgICAgICAgIDxsaW5lIHgxPVwiMThcIiB5MT1cIjE4XCIgeDI9XCI1NFwiIHkyPVwiMThcIiBzdHJva2U9XCIjMzhiZGY4XCIgc3Ryb2tlLXdpZHRoPVwiMS41XCIgLz5cbiAgICAgICAgICA8bGluZSB4MT1cIjE4XCIgeTE9XCI0NFwiIHgyPVwiNTRcIiB5Mj1cIjQ0XCIgc3Ryb2tlPVwiIzM4YmRmOFwiIHN0cm9rZS13aWR0aD1cIjEuNVwiIC8+XG4gICAgICAgICAgPGxpbmUgeDE9XCIke3gxLnRvRml4ZWQoMSl9XCIgeTE9XCIke3kxLnRvRml4ZWQoMSl9XCIgeDI9XCIke3gyLnRvRml4ZWQoMSl9XCIgeTI9XCIke3kyLnRvRml4ZWQoMSl9XCJcbiAgICAgICAgICAgICAgICBzdHJva2U9XCIke20uc3RhbGxSaXNrID8gJyNmYjcxODUnIDogJyMzNGQzOTknfVwiIHN0cm9rZS13aWR0aD1cIjdcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIgLz5cbiAgICAgICAgICA8dGV4dCB4PVwiMTcyXCIgeT1cIjIwXCIgZmlsbD1cIiR7bS5zdGFsbFJpc2sgPyAnI2ZiNzE4NScgOiAnIzdkZDNmYyd9XCIgZm9udC1zaXplPVwiMTBcIiBmb250LWZhbWlseT1cIlNwYWNlIE1vbm8sIG1vbm9zcGFjZVwiPlxuICAgICAgICAgICAgJHttLnN0YWxsUmlzayA/ICdTVEFMTCEnIDogYEFvQSAke2Flcm8uYWlyZm9pbEFuZ2xlRGVnfVx1MDBCMGB9XG4gICAgICAgICAgPC90ZXh0PlxuICAgICAgICAgIDx0ZXh0IHg9XCIxNzJcIiB5PVwiNDhcIiBmaWxsPVwiIzk0YTNiOFwiIGZvbnQtc2l6ZT1cIjEwXCIgZm9udC1mYW1pbHk9XCJTcGFjZSBNb25vLCBtb25vc3BhY2VcIj5ML0QgJHttLmxpZnRUb0RyYWd9PC90ZXh0PlxuICAgICAgICA8L3N2Zz5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRpYWdyYW0tY2FwdGlvblwiPlxuICAgICAgICAgIDxzcGFuPldpbmQgVHVubmVsIFByZXZpZXcgKDM1IGt0IEd1c3RzKTwvc3Bhbj5cbiAgICAgICAgICA8c3Bhbj5Fc3QuIFJhbmdlOiAke20uZXN0aW1hdGVkUmFuZ2VLbX0ga208L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJjdHJsLWdyb3VwXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjdHJsLWNhcmQgJHttLmJvdHRsZW5lY2sgPT09ICdzdGFiaWxpdHknIHx8IG0uYm90dGxlbmVjayA9PT0gJ3JhbmdlJyA/ICdpcy1ib3R0bGVuZWNrJyA6ICcnfVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjdHJsLXJvd1wiPlxuICAgICAgICAgICAgPGxhYmVsIGNsYXNzPVwiY3RybC1sYWJlbFwiIGZvcj1cImN0cmwtd2luZ3NwYW5cIj5XaW5nc3BhbjwvbGFiZWw+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImN0cmwtdmFsXCI+JHthZXJvLndpbmdzcGFuTS50b0ZpeGVkKDEpfSBtPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxpbnB1dCBpZD1cImN0cmwtd2luZ3NwYW5cIiB0eXBlPVwicmFuZ2VcIiBtaW49XCIxLjJcIiBtYXg9XCIyLjZcIiBzdGVwPVwiMC4xXCIgdmFsdWU9XCIke2Flcm8ud2luZ3NwYW5NfVwiIC8+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjdHJsLWNhcmQgJHttLmJvdHRsZW5lY2sgPT09ICdhaXJmb2lsJyA/ICdpcy1ib3R0bGVuZWNrJyA6ICcnfVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjdHJsLXJvd1wiPlxuICAgICAgICAgICAgPGxhYmVsIGNsYXNzPVwiY3RybC1sYWJlbFwiIGZvcj1cImN0cmwtYWlyZm9pbFwiPiR7dGVybSgnYWlyZm9pbCcsICdBaXJmb2lsIEFuZ2xlJyl9PC9sYWJlbD5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY3RybC12YWxcIj4ke2Flcm8uYWlyZm9pbEFuZ2xlRGVnfVx1MDBCMDwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aW5wdXQgaWQ9XCJjdHJsLWFpcmZvaWxcIiB0eXBlPVwicmFuZ2VcIiBtaW49XCIyXCIgbWF4PVwiMTRcIiBzdGVwPVwiMVwiIHZhbHVlPVwiJHthZXJvLmFpcmZvaWxBbmdsZURlZ31cIiAvPlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiY3RybC1jYXJkICR7bS5ib3R0bGVuZWNrID09PSAnc3RhYmlsaXR5JyB8fCBtLmJvdHRsZW5lY2sgPT09ICdyYW5nZScgPyAnaXMtYm90dGxlbmVjaycgOiAnJ31cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY3RybC1yb3dcIj5cbiAgICAgICAgICAgIDxsYWJlbCBjbGFzcz1cImN0cmwtbGFiZWxcIiBmb3I9XCJjdHJsLXNwZWVkXCI+Q3J1aXNlIEFpcnNwZWVkPC9sYWJlbD5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY3RybC12YWxcIj4ke2Flcm8uY3J1aXNlU3BlZWRLdHN9IGt0czwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aW5wdXQgaWQ9XCJjdHJsLXNwZWVkXCIgdHlwZT1cInJhbmdlXCIgbWluPVwiMjRcIiBtYXg9XCI1MlwiIHN0ZXA9XCIyXCIgdmFsdWU9XCIke2Flcm8uY3J1aXNlU3BlZWRLdHN9XCIgLz5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpY3MtZ3JpZFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWJveCAke3N0YWJTdGF0dXN9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1uYW1lXCI+PHNwYW4+R3VzdCBTdGFiaWxpdHk8L3NwYW4+PHNwYW4+TWluIDc4JTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLXZhbFwiPiR7bS5mbGlnaHRTdGFiaWxpdHl9JTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtYmFyXCI+PGRpdiBjbGFzcz1cIm1ldHJpYy1iYXItZmlsbFwiIHN0eWxlPVwid2lkdGg6JHttLmZsaWdodFN0YWJpbGl0eX0lXCI+PC9kaXY+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWJveCAke3JhbmdlU3RhdHVzfVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtbmFtZVwiPjxzcGFuPlJhbmdlIEVmZmljaWVuY3k8L3NwYW4+PHNwYW4+TWluIDc1JTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLXZhbFwiPiR7bS5yYW5nZUVmZmljaWVuY3l9JTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtYmFyXCI+PGRpdiBjbGFzcz1cIm1ldHJpYy1iYXItZmlsbFwiIHN0eWxlPVwid2lkdGg6JHttLnJhbmdlRWZmaWNpZW5jeX0lXCI+PC9kaXY+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWJveCAke2xkU3RhdHVzfVwiIHN0eWxlPVwiZ3JpZC1jb2x1bW46IHNwYW4gMjtcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLW5hbWVcIj48c3Bhbj4ke3Rlcm0oJ2xpZnRUb0RyYWcnLCAnTGlmdC10by1EcmFnIFJhdGlvJyl9PC9zcGFuPjxzcGFuPiR7bS5zdGFsbFJpc2sgPyAnU1RBTEwgV0FSTklORycgOiAnTEFNSU5BUiBGTE9XJ308L3NwYW4+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy12YWxcIj4ke20ubGlmdFRvRHJhZ30gOiAxPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQWkoc3Q6IFN0YXRpb25VSVN0YXRlKTogc3RyaW5nIHtcbiAgICBjb25zdCB7IGFpLCBhaU1ldHJpY3M6IG0sIGFlcm9NZXRyaWNzIH0gPSBzdDtcbiAgICBjb25zdCBsb3dTdGF0dXMgPSBtLmxvd0xpZ2h0QWNjdXJhY3kgPj0gODUgPyAnb2snIDogJ2JhZCc7XG4gICAgY29uc3QgZGF5U3RhdHVzID0gbS5kYXlsaWdodEFjY3VyYWN5ID49IDg1ID8gJ29rJyA6ICd3YXJuJztcbiAgICBjb25zdCBmYVN0YXR1cyA9IG0uZmFsc2VBbGFybVJhdGUgPD0gMTIgPyAnb2snIDogJ3dhcm4nO1xuICAgIGNvbnN0IGRheVBjdCA9IDEwMCAtIGFpLmxvd0xpZ2h0U2FtcGxlUGN0O1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0aW9uLWhlYWRcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdGlvbi1raWNrZXJcIj5TVEFUSU9OIDAzIFx1MDBCNyBBSSBWSVNJT048L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJzdGF0aW9uLXRpdGxlXCI+Q05OIFN1cnZpdm9yIEF1ZGl0PC9oMj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gaWQ9XCJidG4tc3RhdGlvbi1oZWxwXCIgY2xhc3M9XCJpY29uLWJ0blwiIHR5cGU9XCJidXR0b25cIiB0aXRsZT1cIlN0YXRpb24gR3VpZGVcIj5pPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJmbG93LWluLWJhclwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImZsb3ctY2hpcFwiPkZST00gMDIgXHUyNzlDIFNUQUIgJHthZXJvTWV0cmljcy5mbGlnaHRTdGFiaWxpdHl9JTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJmbG93LWNoaXBcIj5FRkYgJHthZXJvTWV0cmljcy5yYW5nZUVmZmljaWVuY3l9JTwvc3Bhbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPHAgY2xhc3M9XCJzdGF0aW9uLWdvYWxcIj5cbiAgICAgICAgQXVkaXQgdGhlICR7dGVybSgnY25uJywgJ0NOTicpfSB0cmFpbmluZyBkYXRhc2V0IHRvIGVsaW1pbmF0ZSAke3Rlcm0oJ2xvd0xpZ2h0QmlhcycsICdsb3ctbGlnaHQgYmlhcycpfSBzbyBzdXJ2aXZvcnMgdW5kZXIgZGFyayBzdG9ybSBjbG91ZHMgYXJlIGRldGVjdGVkIGFjY3VyYXRlbHkuXG4gICAgICA8L3A+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJjdHJsLWdyb3VwXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjdHJsLWNhcmQgJHttLmJvdHRsZW5lY2sgPT09ICdiaWFzJyB8fCBtLmJvdHRsZW5lY2sgPT09ICdkYXlsaWdodCcgPyAnaXMtYm90dGxlbmVjaycgOiAnJ31cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY3RybC1yb3dcIj5cbiAgICAgICAgICAgIDxsYWJlbCBjbGFzcz1cImN0cmwtbGFiZWxcIiBmb3I9XCJjdHJsLWxvd2xpZ2h0XCI+VHJhaW5pbmcgRGF0YTogTG93LUxpZ2h0IFNoYXJlPC9sYWJlbD5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY3RybC12YWxcIj4ke2FpLmxvd0xpZ2h0U2FtcGxlUGN0fSUgU3Rvcm0gLyAke2RheVBjdH0lIERheTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aW5wdXQgaWQ9XCJjdHJsLWxvd2xpZ2h0XCIgdHlwZT1cInJhbmdlXCIgbWluPVwiMTBcIiBtYXg9XCI3MFwiIHN0ZXA9XCI1XCIgdmFsdWU9XCIke2FpLmxvd0xpZ2h0U2FtcGxlUGN0fVwiIC8+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjdHJsLWNhcmQgJHttLmJvdHRsZW5lY2sgPT09ICdmYWxzZUFsYXJtJyB8fCBtLmJvdHRsZW5lY2sgPT09ICdkYXlsaWdodCcgPyAnaXMtYm90dGxlbmVjaycgOiAnJ31cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY3RybC1yb3dcIj5cbiAgICAgICAgICAgIDxsYWJlbCBjbGFzcz1cImN0cmwtbGFiZWxcIiBmb3I9XCJjdHJsLWNvbmZcIj5DTk4gQ29uZmlkZW5jZSBUaHJlc2hvbGQ8L2xhYmVsPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjdHJsLXZhbFwiPiR7YWkuY29uZmlkZW5jZVRocmVzaG9sZC50b0ZpeGVkKDIpfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aW5wdXQgaWQ9XCJjdHJsLWNvbmZcIiB0eXBlPVwicmFuZ2VcIiBtaW49XCIwLjM1XCIgbWF4PVwiMC45NVwiIHN0ZXA9XCIwLjA1XCIgdmFsdWU9XCIke2FpLmNvbmZpZGVuY2VUaHJlc2hvbGR9XCIgLz5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImN0cmwtY2FyZCAke20uYm90dGxlbmVjayA9PT0gJ2JpYXMnICYmICFhaS50aGVybWFsRnVzaW9uID8gJ2lzLWJvdHRsZW5lY2snIDogJyd9XCI+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi10b2dnbGUtdGhlcm1hbFwiIGNsYXNzPVwidG9nZ2xlLWJ0biAke2FpLnRoZXJtYWxGdXNpb24gPyAnaXMtb24nIDogJyd9XCIgZGF0YS1vbj1cIiR7YWkudGhlcm1hbEZ1c2lvbn1cIiB0eXBlPVwiYnV0dG9uXCI+XG4gICAgICAgICAgICA8c3Bhbj5JUiBUaGVybWFsICsgVmlzdWFsIEZ1c2lvbjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibW9ub1wiPiR7YWkudGhlcm1hbEZ1c2lvbiA/ICdFTkFCTEVEIFx1MjcxMycgOiAnT0ZGJ308L3NwYW4+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWNzLWdyaWRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1ib3ggJHtsb3dTdGF0dXN9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1uYW1lXCI+PHNwYW4+TG93LUxpZ2h0IEFjYy48L3NwYW4+PHNwYW4+TWluIDg1JTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLXZhbFwiPiR7bS5sb3dMaWdodEFjY3VyYWN5fSU8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWJhclwiPjxkaXYgY2xhc3M9XCJtZXRyaWMtYmFyLWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7bS5sb3dMaWdodEFjY3VyYWN5fSVcIj48L2Rpdj48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtYm94ICR7ZGF5U3RhdHVzfVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtbmFtZVwiPjxzcGFuPkRheWxpZ2h0IEFjYy48L3NwYW4+PHNwYW4+TWluIDg1JTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLXZhbFwiPiR7bS5kYXlsaWdodEFjY3VyYWN5fSU8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWJhclwiPjxkaXYgY2xhc3M9XCJtZXRyaWMtYmFyLWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7bS5kYXlsaWdodEFjY3VyYWN5fSVcIj48L2Rpdj48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtYm94ICR7ZmFTdGF0dXN9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1uYW1lXCI+PHNwYW4+RmFsc2UgQWxhcm1zPC9zcGFuPjxzcGFuPk1heCAxMiU8L3NwYW4+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy12YWxcIj4ke20uZmFsc2VBbGFybVJhdGV9JTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1ib3ggJHttLnBhc3NlZCA/ICdvaycgOiAnd2Fybid9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1uYW1lXCI+PHNwYW4+QmlhcyBHYXA8L3NwYW4+PHNwYW4+VGFyZ2V0IFx1MjI2NDEwJTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLXZhbFwiPiR7bS5iaWFzR2FwfSU8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJNZXNoKHN0OiBTdGF0aW9uVUlTdGF0ZSk6IHN0cmluZyB7XG4gICAgY29uc3QgeyBtZXNoTGlua3MsIG1lc2hNZXRyaWNzOiBtLCBhaU1ldHJpY3MsIGRyb3BvdXROb2RlSWQgfSA9IHN0O1xuICAgIGNvbnN0IGNvbm5TdGF0dXMgPSBtLmNvbm5lY3RlZENvbW11bml0aWVzID09PSBtLnRvdGFsQ29tbXVuaXRpZXMgPyAnb2snIDogJ2JhZCc7XG4gICAgY29uc3QgcmVkU3RhdHVzID0gbS5yZWR1bmRhbnRQYXRocyA/ICdvaycgOiAnd2Fybic7XG5cbiAgICBjb25zdCBxdWlja0J0bnMgPSBRVUlDS19NRVNIX0xJTktTLm1hcCgoaXRlbSkgPT4ge1xuICAgICAgY29uc3QgbGlua2VkID0gaGFzTGluayhtZXNoTGlua3MsIGl0ZW0uYSwgaXRlbS5iKTtcbiAgICAgIHJldHVybiBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJtZXNoLWJ0biAke2xpbmtlZCA/ICdpcy1saW5rZWQnIDogJyd9XCIgZGF0YS1saW5rLWE9XCIke2l0ZW0uYX1cIiBkYXRhLWxpbmstYj1cIiR7aXRlbS5ifVwiPlxuICAgICAgICA8c3Bhbj4ke2l0ZW0ubGFiZWx9PC9zcGFuPlxuICAgICAgICA8c3Bhbj4ke2xpbmtlZCA/ICdPTicgOiAnKyd9PC9zcGFuPlxuICAgICAgPC9idXR0b24+YDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdGlvbi1oZWFkXCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXRpb24ta2lja2VyXCI+U1RBVElPTiAwNCBcdTAwQjcgTUVTSCBORVRXT1JLPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwic3RhdGlvbi10aXRsZVwiPlJlc2lsaWVudCBQYWNrZXQgUm91dGluZzwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXN0YXRpb24taGVscFwiIGNsYXNzPVwiaWNvbi1idG5cIiB0eXBlPVwiYnV0dG9uXCIgdGl0bGU9XCJTdGF0aW9uIEd1aWRlXCI+aTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZmxvdy1pbi1iYXJcIj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJmbG93LWNoaXBcIj5GUk9NIDAzIFx1Mjc5QyBBSSBBQ0MgJHthaU1ldHJpY3MuZGV0ZWN0aW9uQWNjdXJhY3l9JTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJmbG93LWNoaXBcIj5MSU5LUyAke20ubGlua0NvdW50fS8ke20ubWF4TGlua3N9PC9zcGFuPlxuICAgICAgPC9kaXY+XG4gICAgICA8cCBjbGFzcz1cInN0YXRpb24tZ29hbFwiPlxuICAgICAgICBUYXAgdHdvIG5vZGVzIG9uIHRoZSBtYXAgKG9yIGJ1dHRvbnMgYmVsb3cpIHRvIGJ1aWxkIGEgJHt0ZXJtKCdtZXNoUm91dGluZycsICdtZXNoIG5ldHdvcmsnKX0gd2l0aCAke3Rlcm0oJ3JlZHVuZGFuY3knLCAncmVkdW5kYW50IHBhdGhzJyl9IHRoYXQgc3Vydml2ZXMgYW55IGJ1b3kgZHJvcG91dC5cbiAgICAgIDwvcD5cblxuICAgICAgPGRpdiBjbGFzcz1cImN0cmwtY2FyZCAkeyFtLnJlZHVuZGFudFBhdGhzID8gJ2lzLWJvdHRsZW5lY2snIDogJyd9XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjdHJsLXJvd1wiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY3RybC1sYWJlbFwiPlJhZGlvIExpbmtzIChUYXAgdG8gVG9nZ2xlKTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImN0cmwtdmFsXCI+JHttLmxpbmtDb3VudH0gLyAke20ubWF4TGlua3N9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInF1aWNrLWxpbmtzXCI+JHtxdWlja0J0bnN9PC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cImN0cmwtY2FyZFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY3RybC1yb3dcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImN0cmwtbGFiZWxcIj5TdG9ybSBGYXVsdCBUZXN0IChTaW11bGF0ZSBEcm9wb3V0KTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImN0cmwtdmFsXCI+JHtkcm9wb3V0Tm9kZUlkID8gJ1RFU1RJTkcnIDogJ05PUk1BTCd9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInF1aWNrLWxpbmtzXCI+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tYW1iZXIgYnRuLXNtICR7ZHJvcG91dE5vZGVJZCA9PT0gJ3JlbGF5X24nID8gJ2lzLWFjdGl2ZScgOiAnJ31cIiBkYXRhLWRyb3BvdXQ9XCJyZWxheV9uXCI+XG4gICAgICAgICAgICAke2Ryb3BvdXROb2RlSWQgPT09ICdyZWxheV9uJyA/ICdSZXN0b3JlIE5vcnRoIEJ1b3knIDogJ0Ryb3AgTm9ydGggQnVveSd9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tYW1iZXIgYnRuLXNtICR7ZHJvcG91dE5vZGVJZCA9PT0gJ3JlbGF5X3MnID8gJ2lzLWFjdGl2ZScgOiAnJ31cIiBkYXRhLWRyb3BvdXQ9XCJyZWxheV9zXCI+XG4gICAgICAgICAgICAke2Ryb3BvdXROb2RlSWQgPT09ICdyZWxheV9zJyA/ICdSZXN0b3JlIFNvdXRoIEJ1b3knIDogJ0Ryb3AgU291dGggQnVveSd9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWNzLWdyaWRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1ib3ggJHtjb25uU3RhdHVzfVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtbmFtZVwiPjxzcGFuPkNvbW11bml0aWVzPC9zcGFuPjxzcGFuPlRhcmdldCAzLzM8L3NwYW4+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy12YWxcIj4ke20uY29ubmVjdGVkQ29tbXVuaXRpZXN9IC8gJHttLnRvdGFsQ29tbXVuaXRpZXN9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWJveCAke3JlZFN0YXR1c31cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLW5hbWVcIj48c3Bhbj5CYWNrdXAgUGF0aHM8L3NwYW4+PHNwYW4+RmF1bHQgVG9sZXJhbnQ8L3NwYW4+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy12YWxcIj4ke20ucmVkdW5kYW50UGF0aHMgPyAnUkVTSUxJRU5UIFx1MjcxMycgOiAnRlJBR0lMRSd9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxufVxuIiwgImltcG9ydCB7IGdldFJlYWNoYWJsZU5vZGVJZHMsIE1FU0hfTk9ERVMgfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHtcbiAgQWVyb01ldHJpY3MsXG4gIEFpVmlzaW9uTWV0cmljcyxcbiAgRHJvbmVFbnRpdHksXG4gIEdhbWVTY3JlZW4sXG4gIEhhcmR3YXJlTWV0cmljcyxcbiAgTWVzaExpbmssXG4gIE1lc2hNZXRyaWNzLFxuICBNZXNoTm9kZSxcbiAgUGFja2V0UHVsc2UsXG4gIFN0YXRpb25JZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVGFjdGljYWxSZW5kZXJTdGF0ZSB7XG4gIHNjcmVlbjogR2FtZVNjcmVlbjtcbiAgYWN0aXZlU3RhdGlvbjogU3RhdGlvbklkO1xuICBod01ldHJpY3M6IEhhcmR3YXJlTWV0cmljcztcbiAgYWVyb01ldHJpY3M6IEFlcm9NZXRyaWNzO1xuICBhaU1ldHJpY3M6IEFpVmlzaW9uTWV0cmljcztcbiAgbWVzaE1ldHJpY3M6IE1lc2hNZXRyaWNzO1xuICBtZXNoTGlua3M6IE1lc2hMaW5rW107XG4gIHNlbGVjdGVkTm9kZUlkOiBzdHJpbmcgfCBudWxsO1xuICBkcm9wb3V0Tm9kZUlkOiBzdHJpbmcgfCBudWxsO1xuICBkcm9uZXM6IERyb25lRW50aXR5W107XG4gIHBhY2tldHM6IFBhY2tldFB1bHNlW107XG4gIGRlbGl2ZXJlZElkczogU2V0PHN0cmluZz47XG4gIHRpbWU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFdpbmRTdHJlYWsge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgbGVuOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBUYWN0aWNhbE1hcFZpZXcge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgbWFwSW1nID0gbmV3IEltYWdlKCk7XG4gIHByaXZhdGUgZHJvbmVJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgcHJpdmF0ZSBtYXBMb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcm9uZUxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHdpZHRoID0gNjQwO1xuICBwcml2YXRlIGhlaWdodCA9IDQ4MDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIHN0cmVha3M6IFdpbmRTdHJlYWtbXSA9IFtdO1xuICBwcml2YXRlIG9uTm9kZUNsaWNrOiAobm9kZUlkOiBzdHJpbmcpID0+IHZvaWQ7XG5cbiAgLy8gSW1hZ2UgZHJhdyByZWN0IGZvciBhY2N1cmF0ZSBub3JtYWxpemVkIGNvb3JkaW5hdGUgbWFwcGluZ1xuICBwcml2YXRlIGRyYXdYID0gMDtcbiAgcHJpdmF0ZSBkcmF3WSA9IDA7XG4gIHByaXZhdGUgZHJhd1cgPSA2NDA7XG4gIHByaXZhdGUgZHJhd0ggPSA0ODA7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgb25Ob2RlQ2xpY2s6IChub2RlSWQ6IHN0cmluZykgPT4gdm9pZCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJzJEIGNhbnZhcyBjb250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5vbk5vZGVDbGljayA9IG9uTm9kZUNsaWNrO1xuXG4gICAgdGhpcy5tYXBJbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5tYXBMb2FkZWQgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5tYXBJbWcuc3JjID0gJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jb2FzdGFsX21hcC5wbmcnO1xuXG4gICAgdGhpcy5kcm9uZUltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmRyb25lTG9hZGVkID0gdHJ1ZTtcbiAgICB9O1xuICAgIHRoaXMuZHJvbmVJbWcuc3JjID0gJ2Fzc2V0cy9zcHJpdGVzL3Jlc2N1ZV9kcm9uZS5wbmcnO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzNDsgaSsrKSB7XG4gICAgICB0aGlzLnN0cmVha3MucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIGxlbjogMC4wNDUgKyBNYXRoLnJhbmRvbSgpICogMC4wNixcbiAgICAgICAgc3BlZWQ6IDAuMTQgKyBNYXRoLnJhbmRvbSgpICogMC4xMixcbiAgICAgICAgYWxwaGE6IDAuMTQgKyBNYXRoLnJhbmRvbSgpICogMC4yMixcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdGhpcy5oYW5kbGVQb2ludGVyRG93bik7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLnBhcmVudEVsZW1lbnQ/LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGlmICghcmVjdCB8fCByZWN0LndpZHRoIDwgMTAgfHwgcmVjdC5oZWlnaHQgPCAxMCkgcmV0dXJuO1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgucm91bmQocmVjdC53aWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHJlY3QuaGVpZ2h0KTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY29tcHV0ZU1hcFJlY3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZU1hcFJlY3QoKTogdm9pZCB7XG4gICAgY29uc3QgaW1nQXNwZWN0ID0gMjsgLy8gMjA0OHgxMDI0IGNvYXN0YWxfbWFwLnBuZ1xuICAgIGNvbnN0IHZpZXdBc3BlY3QgPSB0aGlzLndpZHRoIC8gTWF0aC5tYXgoMSwgdGhpcy5oZWlnaHQpO1xuICAgIGlmICh2aWV3QXNwZWN0ID4gaW1nQXNwZWN0KSB7XG4gICAgICAvLyBDYW52YXMgd2lkZXIgdGhhbiBpbWFnZTogY292ZXIgd2lkdGhcbiAgICAgIHRoaXMuZHJhd1cgPSB0aGlzLndpZHRoO1xuICAgICAgdGhpcy5kcmF3SCA9IHRoaXMud2lkdGggLyBpbWdBc3BlY3Q7XG4gICAgICB0aGlzLmRyYXdYID0gMDtcbiAgICAgIHRoaXMuZHJhd1kgPSAodGhpcy5oZWlnaHQgLSB0aGlzLmRyYXdIKSAqIDAuNTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gQ2FudmFzIHRhbGxlciB0aGFuIGltYWdlOiBmaXQgY2xlYW5seSB3aXRoIHNsaWdodCBjb3ZlclxuICAgICAgdGhpcy5kcmF3SCA9IHRoaXMuaGVpZ2h0O1xuICAgICAgdGhpcy5kcmF3VyA9IHRoaXMuaGVpZ2h0ICogaW1nQXNwZWN0O1xuICAgICAgdGhpcy5kcmF3WCA9ICh0aGlzLndpZHRoIC0gdGhpcy5kcmF3VykgKiAwLjU7XG4gICAgICB0aGlzLmRyYXdZID0gMDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgbm9ybVRvU2NyZWVuKG54OiBudW1iZXIsIG55OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIC8vIEtlZXAgbm9kZXMgY2xlYW5seSB3aXRoaW4gdmlzaWJsZSB2aWV3cG9ydCBwYWRkaW5nIHdoaWxlIG1hdGNoaW5nIGNvYXN0YWxfbWFwIGlzbGFuZHNcbiAgICBjb25zdCBwYWRYID0gTWF0aC5tYXgoMjgsIHRoaXMud2lkdGggKiAwLjA2KTtcbiAgICBjb25zdCBwYWRZID0gTWF0aC5tYXgoNTgsIHRoaXMuaGVpZ2h0ICogMC4xMSk7XG4gICAgY29uc3QgdXNhYmxlVyA9IE1hdGgubWF4KDEyMCwgdGhpcy53aWR0aCAtIHBhZFggKiAyKTtcbiAgICBjb25zdCB1c2FibGVIID0gTWF0aC5tYXgoMTIwLCB0aGlzLmhlaWdodCAtIHBhZFkgKiAxLjc1KTtcblxuICAgIGNvbnN0IG1hcFggPSB0aGlzLmRyYXdYICsgbnggKiB0aGlzLmRyYXdXO1xuICAgIGNvbnN0IG1hcFkgPSB0aGlzLmRyYXdZICsgbnkgKiB0aGlzLmRyYXdIO1xuXG4gICAgLy8gQmxlbmQgZ2VudGx5IGludG8gc2FmZSB2aWV3cG9ydCBib3VuZHMgb24gbmFycm93IHBvcnRyYWl0IHBob25lc1xuICAgIGNvbnN0IHNhZmVYID0gTWF0aC5tYXgocGFkWCwgTWF0aC5taW4odGhpcy53aWR0aCAtIHBhZFgsIG1hcFgpKTtcbiAgICBjb25zdCBzYWZlWSA9IE1hdGgubWF4KHBhZFksIE1hdGgubWluKHRoaXMuaGVpZ2h0IC0gcGFkWSAqIDAuNzUsIG1hcFkpKTtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy53aWR0aCA8IDUyMCA/IHBhZFggKyBueCAqIHVzYWJsZVcgOiBzYWZlWCxcbiAgICAgIHk6IHRoaXMud2lkdGggPCA1MjAgPyBwYWRZICsgbnkgKiB1c2FibGVIIDogc2FmZVksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlckRvd24gPSAoZXY6IFBvaW50ZXJFdmVudCk6IHZvaWQgPT4ge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBweCA9IGV2LmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3QgcHkgPSBldi5jbGllbnRZIC0gcmVjdC50b3A7XG5cbiAgICBsZXQgY2xvc2VzdDogTWVzaE5vZGUgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdERpc3QgPSAzNDsgLy8gR2VuZXJvdXMgNjhweCB0b3VjaCBoaXQgZGlhbWV0ZXJcbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgTUVTSF9OT0RFUykge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ub3JtVG9TY3JlZW4obm9kZS54LCBub2RlLnkpO1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QocHggLSBwb3MueCwgcHkgLSBwb3MueSk7XG4gICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgIGJlc3REaXN0ID0gZDtcbiAgICAgICAgY2xvc2VzdCA9IG5vZGU7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChjbG9zZXN0KSB7XG4gICAgICB0aGlzLm9uTm9kZUNsaWNrKGNsb3Nlc3QuaWQpO1xuICAgIH1cbiAgfTtcblxuICBwdWJsaWMgdXBkYXRlV2luZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RyZWFrcykge1xuICAgICAgcy54IC09IHMuc3BlZWQgKiBkdDtcbiAgICAgIHMueSArPSBzLnNwZWVkICogMC40MiAqIGR0O1xuICAgICAgaWYgKHMueCA8IC0wLjEpIHtcbiAgICAgICAgcy54ID0gMS4xO1xuICAgICAgICBzLnkgPSBNYXRoLnJhbmRvbSgpO1xuICAgICAgfVxuICAgICAgaWYgKHMueSA+IDEuMSkge1xuICAgICAgICBzLnkgPSAtMC4xO1xuICAgICAgICBzLnggPSBNYXRoLnJhbmRvbSgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc3RhdGU6IFRhY3RpY2FsUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBjb2FzdGFsIHRhY3RpY2FsIG1hcFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA2MTAxZic7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIGlmICh0aGlzLm1hcExvYWRlZCkge1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLm1hcEltZywgdGhpcy5kcmF3WCwgdGhpcy5kcmF3WSwgdGhpcy5kcmF3VywgdGhpcy5kcmF3SCk7XG4gICAgICAvLyBTdWJ0bGUgdmlnbmV0dGUgZm9yIEhVRCBjb250cmFzdFxuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgICAgdGhpcy5oZWlnaHQgKiAwLjUsXG4gICAgICAgIHRoaXMud2lkdGggKiAwLjIsXG4gICAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICAgIHRoaXMuaGVpZ2h0ICogMC41LFxuICAgICAgICB0aGlzLndpZHRoICogMC43OFxuICAgICAgKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDYsIDE2LCAzMSwgMC4wOCknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDQsIDEwLCAyMCwgMC41NSknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcbiAgICB9XG5cbiAgICAvLyAyLiBTdWJ0bGUgdGFjdGljYWwgcmFkYXIgZ3JpZFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4wNyknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IGdyaWRTdGVwID0gNDg7XG4gICAgZm9yIChsZXQgeCA9IGdyaWRTdGVwOyB4IDwgdGhpcy53aWR0aDsgeCArPSBncmlkU3RlcCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4LCAwKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgdGhpcy5oZWlnaHQpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gZ3JpZFN0ZXA7IHkgPCB0aGlzLmhlaWdodDsgeSArPSBncmlkU3RlcCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCB5KTtcbiAgICAgIGN0eC5saW5lVG8odGhpcy53aWR0aCwgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gMy4gVHlwaG9vbiBzdG9ybSBsb3ctbGlnaHQgY2xvdWQgem9uZXMgb3ZlciBCZWFjb24gUmlkZ2UgJiBDb3JhbCBDb3ZlXG4gICAgdGhpcy5kcmF3TG93TGlnaHRab25lcyhjdHgsIHN0YXRlKTtcblxuICAgIC8vIDQuIFN3ZWVwaW5nIHJhZGFyIGFyYyAmIHdpbmQgc3RyZWFtbGluZXNcbiAgICB0aGlzLmRyYXdSYWRhckFuZFdpbmQoY3R4LCBzdGF0ZSk7XG5cbiAgICAvLyA1LiBTdGF0aW9uLXNwZWNpZmljIGxpdmUgdmlzdWFsIG92ZXJsYXlzXG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAoc3RhdGUuYWN0aXZlU3RhdGlvbiA9PT0gMSkge1xuICAgICAgICB0aGlzLmRyYXdIYXJkd2FyZVJhbmdlT3ZlcmxheShjdHgsIHN0YXRlKTtcbiAgICAgIH0gZWxzZSBpZiAoc3RhdGUuYWN0aXZlU3RhdGlvbiA9PT0gMikge1xuICAgICAgICB0aGlzLmRyYXdBZXJvQ29ycmlkb3JPdmVybGF5KGN0eCwgc3RhdGUpO1xuICAgICAgfSBlbHNlIGlmIChzdGF0ZS5hY3RpdmVTdGF0aW9uID09PSAzKSB7XG4gICAgICAgIHRoaXMuZHJhd0FpVmlzaW9uT3ZlcmxheShjdHgsIHN0YXRlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA2LiBNZXNoIGxpbmtzICYgZGF0YSBwYWNrZXRzIChhbHdheXMgdmlzaWJsZSBzb2Z0bHksIHByb21pbmVudCBpbiBTdGF0aW9uIDQgJiBGbGlnaHQpXG4gICAgdGhpcy5kcmF3TWVzaExpbmtzKGN0eCwgc3RhdGUpO1xuXG4gICAgLy8gNy4gTm9kZXMgKEJhc2UgQ29tbWFuZCwgUmVsYXlzLCBDb21tdW5pdGllcylcbiAgICB0aGlzLmRyYXdOb2RlcyhjdHgsIHN0YXRlKTtcblxuICAgIC8vIDguIEF1dG9ub21vdXMgUmVzY3VlIERyb25lcyBkdXJpbmcgZmxpZ2h0XG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ2ZseWluZycgfHwgc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLmRyYXdEcm9uZXMoY3R4LCBzdGF0ZSk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xvd0xpZ2h0Wm9uZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBUYWN0aWNhbFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgZW1waGFzaXplID0gc3RhdGUuYWN0aXZlU3RhdGlvbiA9PT0gMyAmJiBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgTUVTSF9OT0RFUykge1xuICAgICAgaWYgKCFub2RlLmxvd0xpZ2h0KSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLm5vcm1Ub1NjcmVlbihub2RlLngsIG5vZGUueSk7XG4gICAgICBjb25zdCByID0gTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogKGVtcGhhc2l6ZSA/IDAuMTcgOiAwLjEzKTtcbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQocC54LCBwLnksIHIgKiAwLjE1LCBwLngsIHAueSwgcik7XG4gICAgICBnLmFkZENvbG9yU3RvcCgwLCBlbXBoYXNpemUgPyAncmdiYSgyLCA2LCAyMCwgMC43MiknIDogJ3JnYmEoMiwgNiwgMjAsIDAuNDUpJyk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyLCA2LCAyMCwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgaWYgKGVtcGhhc2l6ZSkge1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzUsIDVdKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjQ1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwLngsIHAueSwgciAqIDAuNzgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1JhZGFyQW5kV2luZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFRhY3RpY2FsUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBiYXNlID0gTUVTSF9OT0RFU1swXTtcbiAgICBjb25zdCBicCA9IHRoaXMubm9ybVRvU2NyZWVuKGJhc2UueCwgYmFzZS55KTtcbiAgICBjb25zdCBzd2VlcEFuZ2xlID0gKHN0YXRlLnRpbWUgKiAwLjY1KSAlIChNYXRoLlBJICogMik7XG4gICAgY29uc3QgbWF4UiA9IE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuODU7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoYnAueCwgYnAueSk7XG4gICAgY3R4LnJvdGF0ZShzd2VlcEFuZ2xlKTtcbiAgICBjb25zdCBzd2VlcEdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgMCwgbWF4UiAqIDAuNDUsIDApO1xuICAgIHN3ZWVwR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjEyKScpO1xuICAgIHN3ZWVwR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBzd2VlcEdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgY3R4LmFyYygwLCAwLCBtYXhSICogMC40NSwgLTAuMjIsIDAuMDIpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBXaW5kIGd1c3Qgc3RyZWFtbGluZXMgKE5FIC0+IFNXKVxuICAgIGNvbnN0IGFlcm9IaWdobGlnaHQgPSBzdGF0ZS5hY3RpdmVTdGF0aW9uID09PSAyICYmIHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0cmVha3MpIHtcbiAgICAgIGNvbnN0IHgxID0gcy54ICogdGhpcy53aWR0aDtcbiAgICAgIGNvbnN0IHkxID0gcy55ICogdGhpcy5oZWlnaHQ7XG4gICAgICBjb25zdCBkeCA9IC1zLmxlbiAqIHRoaXMud2lkdGg7XG4gICAgICBjb25zdCBkeSA9IHMubGVuICogMC40MiAqIHRoaXMud2lkdGg7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBhZXJvSGlnaGxpZ2h0XG4gICAgICAgID8gYHJnYmEoMTI1LCAyMTEsIDI1MiwgJHtNYXRoLm1pbigwLjY1LCBzLmFscGhhICogMS45KX0pYFxuICAgICAgICA6IGByZ2JhKDE0OCwgMTYzLCAxODQsICR7cy5hbHBoYX0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBhZXJvSGlnaGxpZ2h0ID8gMS44IDogMS4xO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4MSwgeTEpO1xuICAgICAgY3R4LmxpbmVUbyh4MSArIGR4LCB5MSArIGR5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0hhcmR3YXJlUmFuZ2VPdmVybGF5KGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogVGFjdGljYWxSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGJhc2UgPSB0aGlzLm5vcm1Ub1NjcmVlbihNRVNIX05PREVTWzBdLngsIE1FU0hfTk9ERVNbMF0ueSk7XG4gICAgY29uc3QgcmF0aW8gPSBNYXRoLm1heCgwLjI4LCBNYXRoLm1pbigxLjE1LCBzdGF0ZS5od01ldHJpY3MucG93ZXJCdWRnZXRXaCAvIDE2MCkpO1xuICAgIGNvbnN0IG1heERpc3QgPSBNYXRoLmh5cG90KHRoaXMud2lkdGggKiAwLjcyLCB0aGlzLmhlaWdodCAqIDAuMzgpO1xuICAgIGNvbnN0IHIgPSBtYXhEaXN0ICogcmF0aW87XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbOCwgNl0pO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmh3TWV0cmljcy5wYXNzZWRcbiAgICAgID8gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjc1KSdcbiAgICAgIDogJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjcyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoYmFzZS54LCBiYXNlLnksIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHN0YXRlLmh3TWV0cmljcy5wYXNzZWRcbiAgICAgID8gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjA1KSdcbiAgICAgIDogJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjA1KSc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QWVyb0NvcnJpZG9yT3ZlcmxheShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFRhY3RpY2FsUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBiYXNlID0gdGhpcy5ub3JtVG9TY3JlZW4oTUVTSF9OT0RFU1swXS54LCBNRVNIX05PREVTWzBdLnkpO1xuICAgIGNvbnN0IHdvYmJsZSA9ICgxMDAgLSBzdGF0ZS5hZXJvTWV0cmljcy5mbGlnaHRTdGFiaWxpdHkpICogMC4yNTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUuYWVyb01ldHJpY3MucGFzc2VkXG4gICAgICA/ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC42NSknXG4gICAgICA6ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC43KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICBjdHguc2V0TGluZURhc2goWzYsIDZdKTtcblxuICAgIGZvciAoY29uc3Qgbm9kZSBvZiBNRVNIX05PREVTKSB7XG4gICAgICBpZiAobm9kZS5raW5kICE9PSAnY29tbXVuaXR5JykgY29udGludWU7XG4gICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLm5vcm1Ub1NjcmVlbihub2RlLngsIG5vZGUueSk7XG4gICAgICBjb25zdCBtaWRYID0gKGJhc2UueCArIHRhcmdldC54KSAqIDAuNTtcbiAgICAgIGNvbnN0IG1pZFkgPVxuICAgICAgICAoYmFzZS55ICsgdGFyZ2V0LnkpICogMC41ICsgTWF0aC5zaW4oc3RhdGUudGltZSAqIDQuNSArIG5vZGUueCAqIDgpICogd29iYmxlO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhiYXNlLngsIGJhc2UueSk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbyhtaWRYLCBtaWRZLCB0YXJnZXQueCwgdGFyZ2V0LnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QWlWaXNpb25PdmVybGF5KGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogVGFjdGljYWxSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChjb25zdCBub2RlIG9mIE1FU0hfTk9ERVMpIHtcbiAgICAgIGlmIChub2RlLmtpbmQgIT09ICdjb21tdW5pdHknKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLm5vcm1Ub1NjcmVlbihub2RlLngsIG5vZGUueSk7XG4gICAgICBjb25zdCBhY2MgPSBub2RlLmxvd0xpZ2h0XG4gICAgICAgID8gc3RhdGUuYWlNZXRyaWNzLmxvd0xpZ2h0QWNjdXJhY3lcbiAgICAgICAgOiBzdGF0ZS5haU1ldHJpY3MuZGF5bGlnaHRBY2N1cmFjeTtcbiAgICAgIGNvbnN0IG9rID0gYWNjID49IDg1O1xuICAgICAgY29uc3QgYm94ID0gMjQ7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IG9rID8gJyMzNGQzOTknIDogJyNmYmJmMjQnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAvLyBDb3JuZXIgYnJhY2tldHNcbiAgICAgIGNvbnN0IGMgPSA4O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwLnggLSBib3gsIHAueSAtIGJveCArIGMpO1xuICAgICAgY3R4LmxpbmVUbyhwLnggLSBib3gsIHAueSAtIGJveCk7XG4gICAgICBjdHgubGluZVRvKHAueCAtIGJveCArIGMsIHAueSAtIGJveCk7XG4gICAgICBjdHgubW92ZVRvKHAueCArIGJveCAtIGMsIHAueSAtIGJveCk7XG4gICAgICBjdHgubGluZVRvKHAueCArIGJveCwgcC55IC0gYm94KTtcbiAgICAgIGN0eC5saW5lVG8ocC54ICsgYm94LCBwLnkgLSBib3ggKyBjKTtcbiAgICAgIGN0eC5tb3ZlVG8ocC54IC0gYm94LCBwLnkgKyBib3ggLSBjKTtcbiAgICAgIGN0eC5saW5lVG8ocC54IC0gYm94LCBwLnkgKyBib3gpO1xuICAgICAgY3R4LmxpbmVUbyhwLnggLSBib3ggKyBjLCBwLnkgKyBib3gpO1xuICAgICAgY3R4Lm1vdmVUbyhwLnggKyBib3ggLSBjLCBwLnkgKyBib3gpO1xuICAgICAgY3R4LmxpbmVUbyhwLnggKyBib3gsIHAueSArIGJveCk7XG4gICAgICBjdHgubGluZVRvKHAueCArIGJveCwgcC55ICsgYm94IC0gYyk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIENvbmZpZGVuY2UgYmFkZ2UgYWJvdmUgYm94XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGNvbnN0IHRhZyA9IGAke25vZGUubG93TGlnaHQgPyAnTE9XLUxJR0hUJyA6ICdEQVknfSAke2FjY30lYDtcbiAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KHRhZykud2lkdGggKyAxMDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg3LCAxNiwgMjksIDAuOSknO1xuICAgICAgY3R4LmZpbGxSZWN0KHAueCAtIHR3ICogMC41LCBwLnkgLSBib3ggLSAyMCwgdHcsIDE2KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBvayA/ICcjMzRkMzk5JyA6ICcjZmJiZjI0JztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dCh0YWcsIHAueCwgcC55IC0gYm94IC0gMTIpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TWVzaExpbmtzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogVGFjdGljYWxSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHByb21pbmVudCA9XG4gICAgICAoc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgc3RhdGUuYWN0aXZlU3RhdGlvbiA9PT0gNCkgfHxcbiAgICAgIHN0YXRlLnNjcmVlbiA9PT0gJ2ZseWluZycgfHxcbiAgICAgIHN0YXRlLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJztcbiAgICBjb25zdCByZWFjaGFibGUgPSBnZXRSZWFjaGFibGVOb2RlSWRzKHN0YXRlLm1lc2hMaW5rcywgc3RhdGUuZHJvcG91dE5vZGVJZCk7XG4gICAgY29uc3Qgbm9kZU1hcCA9IG5ldyBNYXAoTUVTSF9OT0RFUy5tYXAoKG4pID0+IFtuLmlkLCBuXSkpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBmb3IgKGNvbnN0IGxpbmsgb2Ygc3RhdGUubWVzaExpbmtzKSB7XG4gICAgICBjb25zdCBhID0gbm9kZU1hcC5nZXQobGluay5hKTtcbiAgICAgIGNvbnN0IGIgPSBub2RlTWFwLmdldChsaW5rLmIpO1xuICAgICAgaWYgKCFhIHx8ICFiKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHBhID0gdGhpcy5ub3JtVG9TY3JlZW4oYS54LCBhLnkpO1xuICAgICAgY29uc3QgcGIgPSB0aGlzLm5vcm1Ub1NjcmVlbihiLngsIGIueSk7XG5cbiAgICAgIGNvbnN0IGJyb2tlbiA9IGxpbmsuYSA9PT0gc3RhdGUuZHJvcG91dE5vZGVJZCB8fCBsaW5rLmIgPT09IHN0YXRlLmRyb3BvdXROb2RlSWQ7XG4gICAgICBjb25zdCBhY3RpdmUgPSAhYnJva2VuICYmIHJlYWNoYWJsZS5oYXMobGluay5hKSAmJiByZWFjaGFibGUuaGFzKGxpbmsuYik7XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocGEueCwgcGEueSk7XG4gICAgICBjdHgubGluZVRvKHBiLngsIHBiLnkpO1xuICAgICAgaWYgKGJyb2tlbikge1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzQsIDZdKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjUxLCAxMTMsIDEzMywgMC41NSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIH0gZWxzZSBpZiAoYWN0aXZlKSB7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHByb21pbmVudFxuICAgICAgICAgID8gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjc1KSdcbiAgICAgICAgICA6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4yNSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gcHJvbWluZW50ID8gMi42IDogMS40O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFs2LCA0XSk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC41KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBTdWJ0bGUgYW5pbWF0ZWQgcGFja2V0IGRvdCBhbG9uZyBhY3RpdmUgbGlua3MgZHVyaW5nIFN0YXRpb24gNFxuICAgICAgaWYgKHByb21pbmVudCAmJiBhY3RpdmUgJiYgc3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgY29uc3QgdCA9IChzdGF0ZS50aW1lICogMC40NSArIChhLnggKyBiLnkpKSAlIDE7XG4gICAgICAgIGNvbnN0IHB4ID0gcGEueCArIChwYi54IC0gcGEueCkgKiB0O1xuICAgICAgICBjb25zdCBweSA9IHBhLnkgKyAocGIueSAtIHBhLnkpICogdDtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjNmVlN2I3JztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHB4LCBweSwgMy4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQWN0aXZlIGZsaWdodCB0ZWxlbWV0cnkgcGFja2V0c1xuICAgIGZvciAoY29uc3QgcGt0IG9mIHN0YXRlLnBhY2tldHMpIHtcbiAgICAgIGNvbnN0IGEgPSBub2RlTWFwLmdldChwa3QuZnJvbUlkKTtcbiAgICAgIGNvbnN0IGIgPSBub2RlTWFwLmdldChwa3QudG9JZCk7XG4gICAgICBpZiAoIWEgfHwgIWIpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcGEgPSB0aGlzLm5vcm1Ub1NjcmVlbihhLngsIGEueSk7XG4gICAgICBjb25zdCBwYiA9IHRoaXMubm9ybVRvU2NyZWVuKGIueCwgYi55KTtcbiAgICAgIGNvbnN0IHB4ID0gcGEueCArIChwYi54IC0gcGEueCkgKiBwa3QudDtcbiAgICAgIGNvbnN0IHB5ID0gcGEueSArIChwYi55IC0gcGEueSkgKiBwa3QudDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwa3QuY29sb3I7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBwa3QuY29sb3I7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhweCwgcHksIDQuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd05vZGVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogVGFjdGljYWxSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHJlYWNoYWJsZSA9IGdldFJlYWNoYWJsZU5vZGVJZHMoc3RhdGUubWVzaExpbmtzLCBzdGF0ZS5kcm9wb3V0Tm9kZUlkKTtcbiAgICBjb25zdCBpbk1lc2hTdGF0aW9uID0gc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgc3RhdGUuYWN0aXZlU3RhdGlvbiA9PT0gNDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChjb25zdCBub2RlIG9mIE1FU0hfTk9ERVMpIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLm5vcm1Ub1NjcmVlbihub2RlLngsIG5vZGUueSk7XG4gICAgICBjb25zdCBpc0Ryb3BvdXQgPSBub2RlLmlkID09PSBzdGF0ZS5kcm9wb3V0Tm9kZUlkO1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IG5vZGUuaWQgPT09IHN0YXRlLnNlbGVjdGVkTm9kZUlkO1xuICAgICAgY29uc3QgaXNEZWxpdmVyZWQgPSBzdGF0ZS5kZWxpdmVyZWRJZHMuaGFzKG5vZGUuaWQpO1xuICAgICAgY29uc3QgaXNDb25uZWN0ZWQgPSByZWFjaGFibGUuaGFzKG5vZGUuaWQpO1xuXG4gICAgICBsZXQgY29sb3IgPSAnIzM4YmRmOCc7XG4gICAgICBsZXQgcmFkaXVzID0gMTA7XG4gICAgICBpZiAobm9kZS5raW5kID09PSAnYmFzZScpIHtcbiAgICAgICAgY29sb3IgPSAnIzM4YmRmOCc7XG4gICAgICAgIHJhZGl1cyA9IDEyO1xuICAgICAgfSBlbHNlIGlmIChub2RlLmtpbmQgPT09ICdyZWxheScpIHtcbiAgICAgICAgY29sb3IgPSBpc0Ryb3BvdXQgPyAnI2ZiNzE4NScgOiBpc0Nvbm5lY3RlZCA/ICcjMzRkMzk5JyA6ICcjOTRhM2I4JztcbiAgICAgICAgcmFkaXVzID0gOTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbG9yID0gaXNEZWxpdmVyZWQgPyAnIzM0ZDM5OScgOiBpc0Nvbm5lY3RlZCB8fCAhaW5NZXNoU3RhdGlvbiA/ICcjZmJiZjI0JyA6ICcjZmI3MTg1JztcbiAgICAgICAgcmFkaXVzID0gMTE7XG4gICAgICB9XG5cbiAgICAgIC8vIFB1bHNpbmcgb3V0ZXIgcmluZ1xuICAgICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4oc3RhdGUudGltZSAqIDMuNSArIG5vZGUueCAqIDEwKSAqIDAuMjI7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc1NlbGVjdGVkID8gJyNmZmZmZmYnIDogY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBpc1NlbGVjdGVkID8gMC45NSA6IDAuNDU7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNTZWxlY3RlZCA/IDMgOiAxLjY7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCAocmFkaXVzICsgNikgKiAoaXNTZWxlY3RlZCA/IDEuMTUgOiBwdWxzZSksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG5cbiAgICAgIC8vIENvcmUgbm9kZSBkaXNjXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMwNzEwMWQnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgcmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gY29sb3I7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBJbm5lciBnbHlwaFxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgICAgaWYgKG5vZGUua2luZCA9PT0gJ2Jhc2UnKSB7XG4gICAgICAgIGN0eC5maWxsUmVjdChwLnggLSA0LCBwLnkgLSA0LCA4LCA4KTtcbiAgICAgIH0gZWxzZSBpZiAobm9kZS5raW5kID09PSAnY29tbXVuaXR5Jykge1xuICAgICAgICAvLyBNZWRpY2FsIGNyb3NzIG9yIGJlYWNvbiBkb3RcbiAgICAgICAgY3R4LmZpbGxSZWN0KHAueCAtIDUsIHAueSAtIDEuNSwgMTAsIDMpO1xuICAgICAgICBjdHguZmlsbFJlY3QocC54IC0gMS41LCBwLnkgLSA1LCAzLCAxMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocC54LCBwLnksIDMuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBIaWdoLWNvbnRyYXN0IGxhYmVsIHBsYXRlIGJlbG93IG5vZGVcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY29uc3QgbGFiZWwgPSBpc0Ryb3BvdXRcbiAgICAgICAgPyBgJHtub2RlLmxhYmVsfSAoT0ZGTElORSlgXG4gICAgICAgIDogaXNEZWxpdmVyZWRcbiAgICAgICAgPyBgJHtub2RlLmxhYmVsfSBcdTI3MTNgXG4gICAgICAgIDogbm9kZS5sYWJlbDtcbiAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KGxhYmVsKS53aWR0aCArIDEyO1xuICAgICAgY29uc3QgbHkgPSBwLnkgKyByYWRpdXMgKyAxNDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg2LCAxNCwgMjYsIDAuODgpJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5yb3VuZFJlY3QocC54IC0gdHcgKiAwLjUsIGx5IC0gOSwgdHcsIDE4LCA0KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0Ryb3BvdXQgPyAncmdiYSgyNTEsIDExMywgMTMzLCAwLjYpJyA6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4yNSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0Ryb3BvdXQgPyAnI2ZkYTRhZicgOiBpc0RlbGl2ZXJlZCA/ICcjNmVlN2I3JyA6ICcjZjFmNWY5JztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChsYWJlbCwgcC54LCBseSk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEcm9uZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBUYWN0aWNhbFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBmb3IgKGNvbnN0IGQgb2Ygc3RhdGUuZHJvbmVzKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5ub3JtVG9TY3JlZW4oZC54LCBkLnkpO1xuXG4gICAgICAvLyBDTk4gU2NhbiBDb25lIGR1cmluZyBzY2FubmluZyBwaGFzZVxuICAgICAgaWYgKGQucGhhc2UgPT09ICdzY2FubmluZycpIHtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnRyYW5zbGF0ZShwLngsIHAueSk7XG4gICAgICAgIGNvbnN0IHN3ZWVwID0gTWF0aC5zaW4oc3RhdGUudGltZSAqIDkpICogMC4zNTtcbiAgICAgICAgY3R4LnJvdGF0ZShkLmFuZ2xlICsgc3dlZXApO1xuICAgICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDAsIDAsIDQsIDAsIDAsIDUyKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjU1KScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMDIpJyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgICAgIGN0eC5hcmMoMCwgMCwgNTIsIC0wLjUsIDAuNSk7XG4gICAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cblxuICAgICAgLy8gRGVsaXZlcnkgcmluZyBwdWxzZVxuICAgICAgaWYgKGQucGhhc2UgPT09ICdkZWxpdmVyaW5nJykge1xuICAgICAgICBjb25zdCByaW5nUiA9IDE0ICsgKChzdGF0ZS50aW1lICogNDApICUgMjgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1MiwgMjExLCAxNTMsIDAuODUpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHAueCwgcC55LCByaW5nUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIERyYXcgcmVzY3VlIGRyb25lIHNwcml0ZSAoZmFjZXMgdXB3YXJkIGF0IGFuZ2xlIDAsIHNvIHJvdGF0ZSBieSBhbmdsZSArIFBJLzIpXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnRyYW5zbGF0ZShwLngsIHAueSk7XG4gICAgICBjdHgucm90YXRlKGQuYW5nbGUgKyBNYXRoLlBJIC8gMik7XG4gICAgICBjb25zdCBzaXplID0gdGhpcy53aWR0aCA8IDUyMCA/IDM0IDogNDI7XG4gICAgICBpZiAodGhpcy5kcm9uZUxvYWRlZCkge1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNiknO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgICBjdHguZHJhd0ltYWdlKHRoaXMuZHJvbmVJbWcsIC1zaXplICogMC41LCAtc2l6ZSAqIDAuNSwgc2l6ZSwgc2l6ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyMzOGJkZjgnO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oMCwgLTE0KTtcbiAgICAgICAgY3R4LmxpbmVUbygxMiwgMTApO1xuICAgICAgICBjdHgubGluZVRvKDAsIDUpO1xuICAgICAgICBjdHgubGluZVRvKC0xMiwgMTApO1xuICAgICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBHTE9TU0FSWSwgR0xPU1NBUllfTElTVCB9IGZyb20gJy4vZ2xvc3NhcnknO1xuaW1wb3J0IHtcbiAgREVGQVVMVF9BRVJPLFxuICBERUZBVUxUX0FJLFxuICBERUZBVUxUX0hBUkRXQVJFLFxuICBldmFsdWF0ZUFlcm8sXG4gIGV2YWx1YXRlQWlWaXNpb24sXG4gIGV2YWx1YXRlSGFyZHdhcmUsXG4gIGV2YWx1YXRlTWVzaCxcbiAgaGFzTGluayxcbiAgSU5JVElBTF9NRVNIX0xJTktTLFxuICBsaW5rS2V5LFxuICBNRVNIX05PREVTLFxufSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgU3RhdGlvblVJIH0gZnJvbSAnLi9zdGF0aW9uVUknO1xuaW1wb3J0IHsgVGFjdGljYWxNYXBWaWV3IH0gZnJvbSAnLi90YWN0aWNhbE1hcCc7XG5pbXBvcnQge1xuICBBZXJvUGFyYW1zLFxuICBBaVZpc2lvblBhcmFtcyxcbiAgRHJvbmVFbnRpdHksXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBIYXJkd2FyZVBhcmFtcyxcbiAgTWVzaExpbmssXG4gIE1pc3Npb25TYXZlUmVjb3JkLFxuICBQYWNrZXRQdWxzZSxcbiAgU3RhdGlvbklkLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgREVGQVVMVF9SRUNPUkQ6IE1pc3Npb25TYXZlUmVjb3JkID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBiZXN0U2NvcmU6IDAsXG4gIGJlc3RCYXR0ZXJ5UmVtYWluaW5nOiAwLFxuICBtaXNzaW9uc0NvbXBsZXRlZDogMCxcbn07XG5cbmNvbnN0IFRVVE9SSUFMX1NURVBTID0gW1xuICB7XG4gICAgdGFnOiAnU1RFUCAxIE9GIDMgXHUwMEI3IFdFTENPTUUnLFxuICAgIHRleHQ6ICdXZWxjb21lLCBDaGllZiBTeXN0ZW1zIEVuZ2luZWVyISBUeXBob29uIEtlc3RyZWwgY3V0IG9mZiBIYXJib3IgQ2xpbmljLCBCZWFjb24gUmlkZ2UsIGFuZCBDb3JhbCBDb3ZlLiBPdXIgZ29hbDogY2FsaWJyYXRlIGFsbCA0IGxpbmtlZCBzdGF0aW9ucyBzbyBvdXIgZHJvbmUgZmxlZXQgZGVsaXZlcnMgbWVkaWNhbCBhaWQgb24gYSBzaW5nbGUgY2hhcmdlLicsXG4gICAgY3RhOiAnTmV4dDogNCBTdGF0aW9ucyBcdTI3OUMnLFxuICB9LFxuICB7XG4gICAgdGFnOiAnU1RFUCAyIE9GIDMgXHUwMEI3IExJTktFRCBQSVBFTElORScsXG4gICAgdGV4dDogJ1dhdGNoIHRoZSB0b3AgYmFyOiB2ZXJpZmllZCBvdXRwdXRzIGZsb3cgbGVmdCB0byByaWdodFx1MjAxNEhhcmR3YXJlIHBvd2VyIGZlZWRzIEFlcm9keW5hbWljcywgd2hpY2ggc3VwcG9ydHMgQUkgVmlzaW9uIGFuZCB0aGUgTWVzaCBOZXR3b3JrLiBQYXNzaW5nIGVhY2ggc3RhdGlvbiBjaGVjayBlYXJucyBhICs1JSBCYXR0ZXJ5IEJvb3N0IScsXG4gICAgY3RhOiAnTmV4dDogUGxhaW4tTGFuZ3VhZ2UgSGVscCBcdTI3OUMnLFxuICB9LFxuICB7XG4gICAgdGFnOiAnU1RFUCAzIE9GIDMgXHUwMEI3IFRPT0xUSVBTICYgQ0hFQ0tTJyxcbiAgICB0ZXh0OiAnVGFwIGFueSB1bmRlcmxpbmVkIGJsdWUgdGVybSAobGlrZSBQQ0IsIExpZnQtdG8tRHJhZywgb3IgTG93LUxpZ2h0IEJpYXMpIGZvciBhIHBsYWluLWxhbmd1YWdlIGV4cGxhbmF0aW9uLiBJZiBhIGNoZWNrIGZhaWxzLCBJXHUyMDE5bGwgaGlnaGxpZ2h0IHRoZSBleGFjdCBib3R0bGVuZWNrIHNvIHlvdSBjYW4gdHVuZSBhbmQgcmV0cnkgaW1tZWRpYXRlbHkuJyxcbiAgICBjdGE6ICdTdGFydCBTdGF0aW9uIDAxIFx1MjcxMycsXG4gIH0sXG5dO1xuXG5jb25zdCBTVEFUSU9OX0JSSUVGSU5HUzogUmVjb3JkPFN0YXRpb25JZCwgeyB0YWc6IHN0cmluZzsgdGV4dDogc3RyaW5nIH0+ID0ge1xuICAxOiB7XG4gICAgdGFnOiAnU1RBVElPTiAwMSBcdTAwQjcgSEFSRFdBUkUnLFxuICAgIHRleHQ6ICdTdGFydCB3aXRoIEhhcmR3YXJlISBTaXplIHRoZSBMaVBvIGJhdHRlcnkgYW5kIFBDQiBwb3dlciBtb2RlIHNvIHdlIGNhcnJ5IGF0IGxlYXN0IDEuMiBrZyBvZiBtZWRpY2luZSwga2VlcCB0b3RhbCB0YWtlb2ZmIHdlaWdodCB1bmRlciA0LjQga2csIGFuZCBoYXZlIFx1MjI2NTE0MCBXaCBvZiB1c2FibGUgZW5lcmd5IGZvciB0aGUgY29hc3RhbCBsb29wLicsXG4gIH0sXG4gIDI6IHtcbiAgICB0YWc6ICdTVEFUSU9OIDAyIFx1MDBCNyBBRVJPRFlOQU1JQ1MnLFxuICAgIHRleHQ6ICdHcmVhdCBwb3dlciBidWRnZXQhIE5vdyBzaGFwZSB0aGUgd2luZ3MgZm9yIDM1LWtub3QgdHlwaG9vbiBndXN0cy4gS2VlcCBBaXJmb2lsIEFuZ2xlIGJlbG93IDEwXHUwMEIwIHRvIGF2b2lkIHN0YWxsaW5nLCBhbmQgYmFsYW5jZSBXaW5nc3BhbiArIENydWlzZSBTcGVlZCBmb3IgYm90aCBHdXN0IFN0YWJpbGl0eSAoXHUyMjY1NzglKSBhbmQgUmFuZ2UgRWZmaWNpZW5jeSAoXHUyMjY1NzUlKS4nLFxuICB9LFxuICAzOiB7XG4gICAgdGFnOiAnU1RBVElPTiAwMyBcdTAwQjcgQUkgVklTSU9OIEFVRElUJyxcbiAgICB0ZXh0OiAnTm90aWNlIHRoZSBkYXJrIHN0b3JtIGNsb3VkcyBvdmVyIEJlYWNvbiBSaWRnZSBhbmQgQ29yYWwgQ292ZSEgUmlnaHQgbm93IG91ciBDTk4gd2FzIHRyYWluZWQgb24gb25seSAxNSUgbG93LWxpZ2h0IHBob3Rvc1x1MjAxNGNhdXNpbmcgTG93LUxpZ2h0IEJpYXMuIFJlYmFsYW5jZSB0aGUgdHJhaW5pbmcgZGF0YSwgZW5hYmxlIFRoZXJtYWwgRnVzaW9uLCBhbmQgdHVuZSB0aGUgY29uZmlkZW5jZSB0aHJlc2hvbGQuJyxcbiAgfSxcbiAgNDoge1xuICAgIHRhZzogJ1NUQVRJT04gMDQgXHUwMEI3IE1FU0ggTkVUV09SSycsXG4gICAgdGV4dDogJ0ZpbmFsIHN0ZXAhIFRhcCB0d28gbm9kZXMgb24gdGhlIG1hcCAob3IgdXNlIFF1aWNrIExpbmtzKSBzbyBhbGwgMyBjb21tdW5pdGllcyBoYXZlIHJlZHVuZGFudCBwYXRocyB0byBCYXNlIENvbW1hbmQuIFRyeSBcIkRyb3AgTm9ydGggQnVveVwiIHRvIHZlcmlmeSB5b3VyIG1lc2ggc3Vydml2ZXMgYSBzdG9ybSBvdXRhZ2Ugd2l0aG91dCBsb3Npbmcgc2lnbmFsIScsXG4gIH0sXG59O1xuXG5jbGFzcyBTdG9ybVdpbmdBcHAge1xuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgYWN0aXZlU3RhdGlvbjogU3RhdGlvbklkID0gMTtcbiAgcHJpdmF0ZSB2ZXJpZmllZDogUmVjb3JkPFN0YXRpb25JZCwgYm9vbGVhbj4gPSB7IDE6IGZhbHNlLCAyOiBmYWxzZSwgMzogZmFsc2UsIDQ6IGZhbHNlIH07XG4gIHByaXZhdGUgc3RhdGlvbkludHJvZHVjZWQ6IFJlY29yZDxTdGF0aW9uSWQsIGJvb2xlYW4+ID0geyAxOiBmYWxzZSwgMjogZmFsc2UsIDM6IGZhbHNlLCA0OiBmYWxzZSB9O1xuICBwcml2YXRlIGJhdHRlcnlCb29zdENvdW50ID0gMDtcblxuICBwcml2YXRlIGh3OiBIYXJkd2FyZVBhcmFtcyA9IHsgLi4uREVGQVVMVF9IQVJEV0FSRSB9O1xuICBwcml2YXRlIGFlcm86IEFlcm9QYXJhbXMgPSB7IC4uLkRFRkFVTFRfQUVSTyB9O1xuICBwcml2YXRlIGFpOiBBaVZpc2lvblBhcmFtcyA9IHsgLi4uREVGQVVMVF9BSSB9O1xuICBwcml2YXRlIG1lc2hMaW5rczogTWVzaExpbmtbXSA9IElOSVRJQUxfTUVTSF9MSU5LUy5tYXAoKGwpID0+ICh7IC4uLmwgfSkpO1xuXG4gIHByaXZhdGUgc2VsZWN0ZWROb2RlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyb3BvdXROb2RlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMDsgLy8gMCA9IGluYWN0aXZlLCAxLi4zID0gYWN0aXZlIG9uYm9hcmRpbmdcbiAgcHJpdmF0ZSBtZW50b3JNaW5pbWl6ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBtZW50b3JUb25lOiAnaW5mbycgfCAnd2FybicgfCAnc3VjY2VzcycgPSAnaW5mbyc7XG5cbiAgLy8gRmxpZ2h0IHNpbXVsYXRpb24gc3RhdGVcbiAgcHJpdmF0ZSBkcm9uZXM6IERyb25lRW50aXR5W10gPSBbXTtcbiAgcHJpdmF0ZSBwYWNrZXRzOiBQYWNrZXRQdWxzZVtdID0gW107XG4gIHByaXZhdGUgZGVsaXZlcmVkSWRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgZmxpZ2h0U3BlZWQgPSAxO1xuICBwcml2YXRlIGJhdHRlcnlSZW1haW5pbmdQY3QgPSAxMDA7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNpbVRpbWUgPSAwO1xuICBwcml2YXRlIHBhY2tldFNwYXduQWNjdW0gPSAwO1xuICBwcml2YXRlIGxhc3RSYWZNcyA9IDA7XG4gIHByaXZhdGUgcmVjb3JkOiBNaXNzaW9uU2F2ZVJlY29yZCA9IHsgLi4uREVGQVVMVF9SRUNPUkQgfTtcblxuICAvLyBTdWJzeXN0ZW1zXG4gIHByaXZhdGUgYXVkaW8gPSBjcmVhdGVBdWRpbyh7IGJnbVZvbHVtZTogMC4zMiwgc2Z4Vm9sdW1lOiAwLjY1LCBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1IH0pO1xuICBwcml2YXRlIGF1ZGlvUmVhZHkgPSBmYWxzZTtcbiAgcHJpdmF0ZSBtYXBWaWV3OiBUYWN0aWNhbE1hcFZpZXc7XG4gIHByaXZhdGUgc3RhdGlvblVJOiBTdGF0aW9uVUk7XG5cbiAgLy8gRE9NIHJlZnNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBkZWJyaWVmT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZWJyaWVmLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZ2xvc3NhcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1tb2RhbCcpITtcbiAgcHJpdmF0ZSBtZW50b3JEb2NrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci1kb2NrJykhO1xuICBwcml2YXRlIG1lbnRvclRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZW50b3ItdGFnJykhO1xuICBwcml2YXRlIG1lbnRvclRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWVudG9yLXRleHQnKSE7XG4gIHByaXZhdGUgbWVudG9yQWN0aW9ucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZW50b3ItYWN0aW9ucycpITtcbiAgcHJpdmF0ZSBtZW50b3JSZW9wZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1lbnRvci1yZW9wZW4nKSE7XG4gIHByaXZhdGUgbWFwQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hcC1iYW5uZXInKSE7XG4gIHByaXZhdGUgYmF0dGVyeUZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmF0dGVyeS1maWxsJykhO1xuICBwcml2YXRlIGJhdHRlcnlQY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmF0dGVyeS1wY3QnKSE7XG4gIHByaXZhdGUgaHVkQWlkZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWFpZGVkJykhO1xuICBwcml2YXRlIGJ0bkZsaWdodFNwZWVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1mbGlnaHQtc3BlZWQnKSE7XG4gIHByaXZhdGUgYnRuVG9wTGF1bmNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10b3AtbGF1bmNoJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpITtcbiAgcHJpdmF0ZSB0b29sdGlwRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbHRpcC1wb3BvdmVyJykhO1xuICBwcml2YXRlIHRvb2x0aXBUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29sdGlwLXRpdGxlJykhO1xuICBwcml2YXRlIHRvb2x0aXBCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2x0aXAtYm9keScpITtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGFjdGljYWwtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5tYXBWaWV3ID0gbmV3IFRhY3RpY2FsTWFwVmlldyhjYW52YXMsIChub2RlSWQpID0+IHRoaXMuaGFuZGxlTWFwTm9kZUNsaWNrKG5vZGVJZCkpO1xuXG4gICAgY29uc3Qgc3RhdGlvblBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXRpb24tcGFuZWwnKSE7XG4gICAgdGhpcy5zdGF0aW9uVUkgPSBuZXcgU3RhdGlvblVJKHN0YXRpb25QYW5lbCwge1xuICAgICAgb25IYXJkd2FyZUNoYW5nZTogKHBhdGNoKSA9PiB7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW8oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0aWNrJywgeyB2b2x1bWU6IDAuMzUgfSk7XG4gICAgICAgIHRoaXMuaHcgPSB7IC4uLnRoaXMuaHcsIC4uLnBhdGNoIH07XG4gICAgICAgIHRoaXMuaW52YWxpZGF0ZUZyb20oMSk7XG4gICAgICAgIHRoaXMucmVmcmVzaFVJKCk7XG4gICAgICB9LFxuICAgICAgb25BZXJvQ2hhbmdlOiAocGF0Y2gpID0+IHtcbiAgICAgICAgdGhpcy51bmxvY2tBdWRpbygpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RpY2snLCB7IHZvbHVtZTogMC4zNSB9KTtcbiAgICAgICAgdGhpcy5hZXJvID0geyAuLi50aGlzLmFlcm8sIC4uLnBhdGNoIH07XG4gICAgICAgIHRoaXMuaW52YWxpZGF0ZUZyb20oMik7XG4gICAgICAgIHRoaXMucmVmcmVzaFVJKCk7XG4gICAgICB9LFxuICAgICAgb25BaUNoYW5nZTogKHBhdGNoKSA9PiB7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW8oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjUgfSk7XG4gICAgICAgIHRoaXMuYWkgPSB7IC4uLnRoaXMuYWksIC4uLnBhdGNoIH07XG4gICAgICAgIHRoaXMuaW52YWxpZGF0ZUZyb20oMyk7XG4gICAgICAgIHRoaXMucmVmcmVzaFVJKCk7XG4gICAgICB9LFxuICAgICAgb25Ub2dnbGVMaW5rOiAoYSwgYikgPT4ge1xuICAgICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICAgIHRoaXMudG9nZ2xlTWVzaExpbmsoYSwgYik7XG4gICAgICB9LFxuICAgICAgb25Ub2dnbGVEcm9wb3V0OiAobm9kZUlkKSA9PiB7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW8oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgICAgICB0aGlzLmRyb3BvdXROb2RlSWQgPSB0aGlzLmRyb3BvdXROb2RlSWQgPT09IG5vZGVJZCA/IG51bGwgOiBub2RlSWQ7XG4gICAgICAgIHRoaXMucmVmcmVzaFVJKCk7XG4gICAgICB9LFxuICAgICAgb25WZXJpZnlTdGF0aW9uOiAoc3RhdGlvbikgPT4ge1xuICAgICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICAgIHRoaXMudmVyaWZ5U3RhdGlvbihzdGF0aW9uKTtcbiAgICAgIH0sXG4gICAgICBvbkxhdW5jaEZsZWV0OiAoKSA9PiB7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW8oKTtcbiAgICAgICAgdGhpcy5sYXVuY2hGbGVldCgpO1xuICAgICAgfSxcbiAgICAgIG9uU2hvd1Rlcm06ICh0ZXJtSWQsIGFuY2hvcikgPT4gdGhpcy5zaG93VG9vbHRpcCh0ZXJtSWQsIGFuY2hvciksXG4gICAgICBvbkhpZGVUZXJtOiAoKSA9PiB0aGlzLmhpZGVUb29sdGlwKCksXG4gICAgICBvbkFza01lbnRvcjogKCkgPT4ge1xuICAgICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgY29uc3QgYnJpZWYgPSBTVEFUSU9OX0JSSUVGSU5HU1t0aGlzLmFjdGl2ZVN0YXRpb25dO1xuICAgICAgICB0aGlzLnNob3dNZW50b3IoYnJpZWYudGFnLCBicmllZi50ZXh0LCAnaW5mbycpO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMuYmluZENocm9tZUV2ZW50cygpO1xuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMubG9hZEF1ZGlvQXNzZXRzKCk7XG4gICAgdGhpcy5oeWRyYXRlUmVjb3JkKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMubWFwVmlldy5yZXNpemUoKSk7XG4gICAgdGhpcy5yZWZyZXNoVUkoKTtcblxuICAgIGRvY3VtZW50LmZvbnRzPy5yZWFkeS50aGVuKCgpID0+IHtcbiAgICAgIHRoaXMubWFwVmlldy5yZXNpemUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMubGFzdFJhZk1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGxvYWRBdWRpb0Fzc2V0cygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9jb21tYW5kLm1wMycsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2sud2F2JyxcbiAgICAgIGxvY2tJbjogJ2Fzc2V0cy9hdWRpby9zZnhfbG9ja19pbi53YXYnLFxuICAgICAgd2FybjogJ2Fzc2V0cy9hdWRpby9zZnhfd2Fybi53YXYnLFxuICAgICAgbGF1bmNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9sYXVuY2gud2F2JyxcbiAgICAgIHNjYW46ICdhc3NldHMvYXVkaW8vc2Z4X3NjYW4ud2F2JyxcbiAgICAgIGRlbGl2ZXI6ICdhc3NldHMvYXVkaW8vc2Z4X2RlbGl2ZXIud2F2JyxcbiAgICAgIHZpY3Rvcnk6ICdhc3NldHMvYXVkaW8vc2Z4X3ZpY3Rvcnkud2F2JyxcbiAgICB9KTtcbiAgICB0aGlzLmF1ZGlvUmVhZHkgPSB0cnVlO1xuICAgIHRoaXMudXBkYXRlTXV0ZUljb24oKTtcbiAgfVxuXG4gIHByaXZhdGUgdW5sb2NrQXVkaW8oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAodGhpcy5hdWRpb1JlYWR5ICYmICF0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zLCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVJY29uKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS5pbm5lckhUTUwgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKVxuICAgICAgPyBgPHN2ZyB2aWV3Qm94PVwiMCAwIDI0IDI0XCIgd2lkdGg9XCIxOFwiIGhlaWdodD1cIjE4XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCJjdXJyZW50Q29sb3JcIiBzdHJva2Utd2lkdGg9XCIyXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIHN0cm9rZS1saW5lam9pbj1cInJvdW5kXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+PHBvbHlnb24gcG9pbnRzPVwiMTEgNSA2IDkgMiA5IDIgMTUgNiAxNSAxMSAxOSAxMSA1XCI+PC9wb2x5Z29uPjxsaW5lIHgxPVwiMjNcIiB5MT1cIjlcIiB4Mj1cIjE3XCIgeTI9XCIxNVwiPjwvbGluZT48bGluZSB4MT1cIjE3XCIgeTE9XCI5XCIgeDI9XCIyM1wiIHkyPVwiMTVcIj48L2xpbmU+PC9zdmc+YFxuICAgICAgOiBgPHN2ZyB2aWV3Qm94PVwiMCAwIDI0IDI0XCIgd2lkdGg9XCIxOFwiIGhlaWdodD1cIjE4XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCJjdXJyZW50Q29sb3JcIiBzdHJva2Utd2lkdGg9XCIyXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIHN0cm9rZS1saW5lam9pbj1cInJvdW5kXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+PHBvbHlnb24gcG9pbnRzPVwiMTEgNSA2IDkgMiA5IDIgMTUgNiAxNSAxMSAxOSAxMSA1XCI+PC9wb2x5Z29uPjxwYXRoIGQ9XCJNMTUuNTQgOC40NmE1IDUgMCAwIDEgMCA3LjA3XCI+PC9wYXRoPjxwYXRoIGQ9XCJNMTkuMDcgNC45M2ExMCAxMCAwIDAgMSAwIDE0LjE0XCI+PC9wYXRoPjwvc3ZnPmA7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVSZWNvcmQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8TWlzc2lvblNhdmVSZWNvcmQ+KCdzdG9ybXdpbmdfcmVjb3JkX3YxJywgREVGQVVMVF9SRUNPUkQpO1xuICAgIGlmIChzYXZlZCAmJiB0eXBlb2Ygc2F2ZWQgPT09ICdvYmplY3QnKSB7XG4gICAgICB0aGlzLnJlY29yZCA9IHtcbiAgICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgICAgYmVzdFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQuYmVzdFNjb3JlKSA/IHNhdmVkLmJlc3RTY29yZSA6IDAsXG4gICAgICAgIGJlc3RCYXR0ZXJ5UmVtYWluaW5nOiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQuYmVzdEJhdHRlcnlSZW1haW5pbmcpXG4gICAgICAgICAgPyBzYXZlZC5iZXN0QmF0dGVyeVJlbWFpbmluZ1xuICAgICAgICAgIDogMCxcbiAgICAgICAgbWlzc2lvbnNDb21wbGV0ZWQ6IE51bWJlci5pc0Zpbml0ZShzYXZlZC5taXNzaW9uc0NvbXBsZXRlZCkgPyBzYXZlZC5taXNzaW9uc0NvbXBsZXRlZCA6IDAsXG4gICAgICB9O1xuICAgIH1cbiAgICBjb25zdCByZWNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0LXJlY29yZCcpITtcbiAgICBpZiAodGhpcy5yZWNvcmQubWlzc2lvbnNDb21wbGV0ZWQgPiAwKSB7XG4gICAgICByZWNFbC50ZXh0Q29udGVudCA9IGBNSVNTSU9OUyBDT01QTEVURUQ6ICR7dGhpcy5yZWNvcmQubWlzc2lvbnNDb21wbGV0ZWR9ICBcdTAwQjcgIEJFU1QgU0NPUkU6ICR7dGhpcy5yZWNvcmQuYmVzdFNjb3JlfSAgXHUwMEI3ICBNQVggUkVTRVJWRTogJHt0aGlzLnJlY29yZC5iZXN0QmF0dGVyeVJlbWFpbmluZ30lYDtcbiAgICAgIHJlY0VsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZENocm9tZUV2ZW50cygpOiB2b2lkIHtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LW1pc3Npb24nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0TWlzc2lvbih0cnVlKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtcXVpY2snKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0TWlzc2lvbihmYWxzZSk7XG4gICAgfSk7XG5cbiAgICAvLyBQaXBlbGluZSBuYXZpZ2F0aW9uIGJ1dHRvbnNcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignI3BpcGVsaW5lLW5hdiAucGlwZS1ub2RlJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW8oKTtcbiAgICAgICAgY29uc3Qgc3QgPSBidG4uZGF0YXNldC5zdGF0aW9uO1xuICAgICAgICBpZiAoc3QgPT09ICdsYXVuY2gnKSB7XG4gICAgICAgICAgdGhpcy5sYXVuY2hGbGVldCgpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBpZCA9IE51bWJlcihzdCkgYXMgU3RhdGlvbklkO1xuICAgICAgICBpZiAodGhpcy5jYW5BY2Nlc3NTdGF0aW9uKGlkKSkge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgICB0aGlzLnNlbGVjdFN0YXRpb24oaWQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnd2FybicpO1xuICAgICAgICAgIHRoaXMuc2hvd01lbnRvcihcbiAgICAgICAgICAgICdTVEFUSU9OIExPQ0tFRCcsXG4gICAgICAgICAgICBgVmVyaWZ5IFN0YXRpb24gMCR7aWQgLSAxfSBmaXJzdCBzbyBpdHMgZW5naW5lZXJpbmcgcGFyYW1ldGVycyBmbG93IGNsZWFubHkgaW50byBTdGF0aW9uIDAke2lkfSFgLFxuICAgICAgICAgICAgJ3dhcm4nXG4gICAgICAgICAgKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1lbnRvci1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMubWVudG9yTWluaW1pemVkID0gdHJ1ZTtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHRoaXMudXBkYXRlTWVudG9yVmlzaWJpbGl0eSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tZW50b3JSZW9wZW4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm1lbnRvck1pbmltaXplZCA9IGZhbHNlO1xuICAgICAgY29uc3QgYnJpZWYgPSBTVEFUSU9OX0JSSUVGSU5HU1t0aGlzLmFjdGl2ZVN0YXRpb25dO1xuICAgICAgdGhpcy5zaG93TWVudG9yKGJyaWVmLnRhZywgYnJpZWYudGV4dCwgJ2luZm8nKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5LWNsb3NlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGV2KSA9PiB7XG4gICAgICBpZiAoZXYudGFyZ2V0ID09PSB0aGlzLmdsb3NzYXJ5TW9kYWwpIHtcbiAgICAgICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICBpZiAoIW11dGVkICYmIHRoaXMuYXVkaW9SZWFkeSkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjMsIGZhZGVNczogMzAwIH0pO1xuICAgICAgfVxuICAgICAgdGhpcy51cGRhdGVNdXRlSWNvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5GbGlnaHRTcGVlZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuZmxpZ2h0U3BlZWQgPSB0aGlzLmZsaWdodFNwZWVkID09PSAxID8gMiA6IDE7XG4gICAgICB0aGlzLmJ0bkZsaWdodFNwZWVkLnRleHRDb250ZW50ID0gYFNQRUVEICR7dGhpcy5mbGlnaHRTcGVlZH1cdTAwRDdgO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1kZWJyaWVmLXR1bmUnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmRlYnJpZWZPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLmRyb25lcyA9IFtdO1xuICAgICAgdGhpcy5wYWNrZXRzID0gW107XG4gICAgICB0aGlzLmRlbGl2ZXJlZElkcy5jbGVhcigpO1xuICAgICAgdGhpcy5iYXR0ZXJ5UmVtYWluaW5nUGN0ID0gdGhpcy5nZXRCYXR0ZXJ5UmVzZXJ2ZVBjdCgpO1xuICAgICAgdGhpcy5idG5GbGlnaHRTcGVlZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2VsZWN0U3RhdGlvbigxKTtcbiAgICAgIHRoaXMuc2hvd01lbnRvcihcbiAgICAgICAgJ09QVElNSVpBVElPTiBNT0RFJyxcbiAgICAgICAgJ0FkanVzdCBhbnkgc3RhdGlvbiB0byBzcXVlZXplIGV2ZW4gbW9yZSBiYXR0ZXJ5IGVmZmljaWVuY3kgb3IgYWNjdXJhY3ksIHRoZW4gcmUtdmVyaWZ5IGFuZCBsYXVuY2ggYWdhaW4hJyxcbiAgICAgICAgJ2luZm8nXG4gICAgICApO1xuICAgICAgdGhpcy5yZWZyZXNoVUkoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZGVicmllZi1yZXBsYXknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnJlc2V0TWlzc2lvbihmYWxzZSk7XG4gICAgfSk7XG5cbiAgICAvLyBEaXNtaXNzIHRvb2x0aXAgd2hlbiB0YXBwaW5nIG91dHNpZGVcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChldikgPT4ge1xuICAgICAgY29uc3QgdCA9IChldi50YXJnZXQgYXMgSFRNTEVsZW1lbnQpPy5jbG9zZXN0KCdbZGF0YS10ZXJtXScpO1xuICAgICAgaWYgKCF0KSB0aGlzLmhpZGVUb29sdGlwKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgY29uc3QgbGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1saXN0JykhO1xuICAgIGxpc3QuaW5uZXJIVE1MID0gR0xPU1NBUllfTElTVC5tYXAoXG4gICAgICAoZykgPT4gYFxuICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW1cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW0taGVhZFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ2xvc3NhcnktdGVybVwiPiR7Zy50ZXJtfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImdsb3NzYXJ5LXN0YXRpb25cIj4ke2cuc3RhdGlvbn08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktZGVmXCI+JHtnLnNob3J0RGVmfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktcndcIj48c3Ryb25nPlJlYWwtV29ybGQgQ29ubmVjdGlvbjo8L3N0cm9uZz4gJHtnLnJlYWxXb3JsZH08L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGBcbiAgICApLmpvaW4oJycpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9vbHRpcCh0ZXJtSWQ6IHN0cmluZywgYW5jaG9yOiBIVE1MRWxlbWVudCk6IHZvaWQge1xuICAgIGNvbnN0IGVudHJ5ID0gR0xPU1NBUllbdGVybUlkXTtcbiAgICBpZiAoIWVudHJ5KSByZXR1cm47XG4gICAgdGhpcy50b29sdGlwVGl0bGUudGV4dENvbnRlbnQgPSBlbnRyeS50ZXJtO1xuICAgIHRoaXMudG9vbHRpcEJvZHkudGV4dENvbnRlbnQgPSBgJHtlbnRyeS5zaG9ydERlZn0gJHtlbnRyeS5yZWFsV29ybGR9YDtcbiAgICB0aGlzLnRvb2x0aXBFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGNvbnN0IHJlY3QgPSBhbmNob3IuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgdGlwUmVjdCA9IHRoaXMudG9vbHRpcEVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGxldCBsZWZ0ID0gcmVjdC5sZWZ0ICsgcmVjdC53aWR0aCAqIDAuNSAtIHRpcFJlY3Qud2lkdGggKiAwLjU7XG4gICAgbGVmdCA9IE1hdGgubWF4KDEwLCBNYXRoLm1pbih3aW5kb3cuaW5uZXJXaWR0aCAtIHRpcFJlY3Qud2lkdGggLSAxMCwgbGVmdCkpO1xuICAgIGxldCB0b3AgPSByZWN0LnRvcCAtIHRpcFJlY3QuaGVpZ2h0IC0gMTA7XG4gICAgaWYgKHRvcCA8IDEwKSB0b3AgPSByZWN0LmJvdHRvbSArIDEwO1xuICAgIHRoaXMudG9vbHRpcEVsLnN0eWxlLmxlZnQgPSBgJHtNYXRoLnJvdW5kKGxlZnQpfXB4YDtcbiAgICB0aGlzLnRvb2x0aXBFbC5zdHlsZS50b3AgPSBgJHtNYXRoLnJvdW5kKHRvcCl9cHhgO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWRlVG9vbHRpcCgpOiB2b2lkIHtcbiAgICB0aGlzLnRvb2x0aXBFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRNaXNzaW9uKHdpdGhUdXRvcmlhbDogYm9vbGVhbik6IHZvaWQge1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcHAnKSEuY2xhc3NMaXN0LnJlbW92ZSgnaXMtdGl0bGUtc2NyZWVuJyk7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5kZWJyaWVmT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmFjdGl2ZVN0YXRpb24gPSAxO1xuICAgIHRoaXMubWFwVmlldy5yZXNpemUoKTtcblxuICAgIGlmICh3aXRoVHV0b3JpYWwpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMTtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWxTdGVwKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHRoaXMuc3RhdGlvbkludHJvZHVjZWRbMV0gPSB0cnVlO1xuICAgICAgY29uc3QgYiA9IFNUQVRJT05fQlJJRUZJTkdTWzFdO1xuICAgICAgdGhpcy5zaG93TWVudG9yKGIudGFnLCBiLnRleHQsICdpbmZvJyk7XG4gICAgfVxuICAgIHRoaXMucmVmcmVzaFVJKCk7XG4gIH1cblxuICBwcml2YXRlIHJlc2V0TWlzc2lvbih3aXRoVHV0b3JpYWw6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmh3ID0geyAuLi5ERUZBVUxUX0hBUkRXQVJFIH07XG4gICAgdGhpcy5hZXJvID0geyAuLi5ERUZBVUxUX0FFUk8gfTtcbiAgICB0aGlzLmFpID0geyAuLi5ERUZBVUxUX0FJIH07XG4gICAgdGhpcy5tZXNoTGlua3MgPSBJTklUSUFMX01FU0hfTElOS1MubWFwKChsKSA9PiAoeyAuLi5sIH0pKTtcbiAgICB0aGlzLnZlcmlmaWVkID0geyAxOiBmYWxzZSwgMjogZmFsc2UsIDM6IGZhbHNlLCA0OiBmYWxzZSB9O1xuICAgIHRoaXMuc3RhdGlvbkludHJvZHVjZWQgPSB7IDE6IGZhbHNlLCAyOiBmYWxzZSwgMzogZmFsc2UsIDQ6IGZhbHNlIH07XG4gICAgdGhpcy5iYXR0ZXJ5Qm9vc3RDb3VudCA9IDA7XG4gICAgdGhpcy5zZWxlY3RlZE5vZGVJZCA9IG51bGw7XG4gICAgdGhpcy5kcm9wb3V0Tm9kZUlkID0gbnVsbDtcbiAgICB0aGlzLmRyb25lcyA9IFtdO1xuICAgIHRoaXMucGFja2V0cyA9IFtdO1xuICAgIHRoaXMuZGVsaXZlcmVkSWRzLmNsZWFyKCk7XG4gICAgdGhpcy5iYXR0ZXJ5UmVtYWluaW5nUGN0ID0gMTAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuYnRuRmxpZ2h0U3BlZWQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdGFydE1pc3Npb24od2l0aFR1dG9yaWFsKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHV0b3JpYWxTdGVwKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1t0aGlzLnR1dG9yaWFsU3RlcCAtIDFdO1xuICAgIGlmICghc3RlcCkgcmV0dXJuO1xuICAgIHRoaXMubWVudG9yTWluaW1pemVkID0gZmFsc2U7XG4gICAgdGhpcy5tZW50b3JUb25lID0gJ2luZm8nO1xuICAgIHRoaXMubWVudG9yVGFnLnRleHRDb250ZW50ID0gc3RlcC50YWc7XG4gICAgdGhpcy5tZW50b3JUZXh0LnRleHRDb250ZW50ID0gc3RlcC50ZXh0O1xuICAgIHRoaXMubWVudG9yQWN0aW9ucy5pbm5lckhUTUwgPSBgXG4gICAgICA8YnV0dG9uIGlkPVwiYnRuLXR1dC1uZXh0XCIgY2xhc3M9XCJidG4tcHJpbWFyeSBidG4tc21cIiB0eXBlPVwiYnV0dG9uXCI+JHtzdGVwLmN0YX08L2J1dHRvbj5cbiAgICAgIDxidXR0b24gaWQ9XCJidG4tdHV0LXNraXBcIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnkgYnRuLXNtXCIgdHlwZT1cImJ1dHRvblwiPlNraXAgR3VpZGU8L2J1dHRvbj5cbiAgICBgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LW5leHQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPCBUVVRPUklBTF9TVEVQUy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXArKztcbiAgICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbFN0ZXAoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgICAgdGhpcy5zdGF0aW9uSW50cm9kdWNlZFsxXSA9IHRydWU7XG4gICAgICAgIGNvbnN0IGIgPSBTVEFUSU9OX0JSSUVGSU5HU1sxXTtcbiAgICAgICAgdGhpcy5zaG93TWVudG9yKGIudGFnLCBiLnRleHQsICdpbmZvJyk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtc2tpcCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHRoaXMuc3RhdGlvbkludHJvZHVjZWRbMV0gPSB0cnVlO1xuICAgICAgY29uc3QgYiA9IFNUQVRJT05fQlJJRUZJTkdTWzFdO1xuICAgICAgdGhpcy5zaG93TWVudG9yKGIudGFnLCBiLnRleHQsICdpbmZvJyk7XG4gICAgfSk7XG4gICAgdGhpcy51cGRhdGVNZW50b3JWaXNpYmlsaXR5KCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dNZW50b3IodGFnOiBzdHJpbmcsIHRleHQ6IHN0cmluZywgdG9uZTogJ2luZm8nIHwgJ3dhcm4nIHwgJ3N1Y2Nlc3MnKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgIHRoaXMubWVudG9yTWluaW1pemVkID0gZmFsc2U7XG4gICAgdGhpcy5tZW50b3JUb25lID0gdG9uZTtcbiAgICB0aGlzLm1lbnRvclRhZy50ZXh0Q29udGVudCA9IHRhZztcbiAgICB0aGlzLm1lbnRvclRleHQudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIHRoaXMubWVudG9yQWN0aW9ucy5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLnVwZGF0ZU1lbnRvclZpc2liaWxpdHkoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTWVudG9yVmlzaWJpbGl0eSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMubWVudG9yRG9jay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubWVudG9yUmVvcGVuLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLm1lbnRvckRvY2suY2xhc3NMaXN0LnRvZ2dsZSgnaXMtd2FybmluZycsIHRoaXMubWVudG9yVG9uZSA9PT0gJ3dhcm4nKTtcbiAgICB0aGlzLm1lbnRvckRvY2suY2xhc3NMaXN0LnRvZ2dsZSgnaXMtc3VjY2VzcycsIHRoaXMubWVudG9yVG9uZSA9PT0gJ3N1Y2Nlc3MnKTtcbiAgICBpZiAodGhpcy5tZW50b3JNaW5pbWl6ZWQpIHtcbiAgICAgIHRoaXMubWVudG9yRG9jay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubWVudG9yUmVvcGVuLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1lbnRvckRvY2suY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLm1lbnRvclJlb3Blbi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNhbkFjY2Vzc1N0YXRpb24oaWQ6IFN0YXRpb25JZCk6IGJvb2xlYW4ge1xuICAgIGlmIChpZCA9PT0gMSkgcmV0dXJuIHRydWU7XG4gICAgcmV0dXJuIHRoaXMudmVyaWZpZWRbKGlkIC0gMSkgYXMgU3RhdGlvbklkXTtcbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0U3RhdGlvbihpZDogU3RhdGlvbklkKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVTdGF0aW9uID0gaWQ7XG4gICAgdGhpcy5zZWxlY3RlZE5vZGVJZCA9IG51bGw7XG4gICAgaWYgKGlkICE9PSA0KSB7XG4gICAgICB0aGlzLmRyb3BvdXROb2RlSWQgPSBudWxsO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuc3RhdGlvbkludHJvZHVjZWRbaWRdICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAwKSB7XG4gICAgICB0aGlzLnN0YXRpb25JbnRyb2R1Y2VkW2lkXSA9IHRydWU7XG4gICAgICBjb25zdCBiID0gU1RBVElPTl9CUklFRklOR1NbaWRdO1xuICAgICAgdGhpcy5zaG93TWVudG9yKGIudGFnLCBiLnRleHQsICdpbmZvJyk7XG4gICAgfVxuICAgIHRoaXMucmVmcmVzaFVJKCk7XG4gIH1cblxuICBwcml2YXRlIGludmFsaWRhdGVGcm9tKHN0YXRpb246IFN0YXRpb25JZCk6IHZvaWQge1xuICAgIGZvciAobGV0IHMgPSBzdGF0aW9uOyBzIDw9IDQ7IHMrKykge1xuICAgICAgdGhpcy52ZXJpZmllZFtzIGFzIFN0YXRpb25JZF0gPSBmYWxzZTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldEJhdHRlcnlSZXNlcnZlUGN0KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIDEwMCArIHRoaXMuYmF0dGVyeUJvb3N0Q291bnQgKiA1O1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVNYXBOb2RlQ2xpY2sobm9kZUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZVN0YXRpb24gIT09IDQpIHJldHVybjtcbiAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjU1IH0pO1xuXG4gICAgaWYgKCF0aGlzLnNlbGVjdGVkTm9kZUlkKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gbm9kZUlkO1xuICAgICAgdGhpcy5yZWZyZXNoVUkoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2VsZWN0ZWROb2RlSWQgPT09IG5vZGVJZCkge1xuICAgICAgdGhpcy5zZWxlY3RlZE5vZGVJZCA9IG51bGw7XG4gICAgICB0aGlzLnJlZnJlc2hVSSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBhID0gdGhpcy5zZWxlY3RlZE5vZGVJZDtcbiAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gbnVsbDtcbiAgICB0aGlzLnRvZ2dsZU1lc2hMaW5rKGEsIG5vZGVJZCk7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZU1lc2hMaW5rKGE6IHN0cmluZywgYjogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKGEgPT09IGIpIHJldHVybjtcbiAgICBjb25zdCBrZXkgPSBsaW5rS2V5KGEsIGIpO1xuICAgIGlmIChoYXNMaW5rKHRoaXMubWVzaExpbmtzLCBhLCBiKSkge1xuICAgICAgdGhpcy5tZXNoTGlua3MgPSB0aGlzLm1lc2hMaW5rcy5maWx0ZXIoKGwpID0+IGxpbmtLZXkobC5hLCBsLmIpICE9PSBrZXkpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1lc2hMaW5rcyA9IFsuLi50aGlzLm1lc2hMaW5rcywgeyBhLCBiIH1dO1xuICAgIH1cbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gICAgdGhpcy52ZXJpZmllZFs0XSA9IGZhbHNlO1xuICAgIHRoaXMucmVmcmVzaFVJKCk7XG4gIH1cblxuICBwdWJsaWMgdmVyaWZ5U3RhdGlvbihzdGF0aW9uOiBTdGF0aW9uSWQpOiBib29sZWFuIHtcbiAgICBjb25zdCBod01ldHJpY3MgPSBldmFsdWF0ZUhhcmR3YXJlKHRoaXMuaHcpO1xuICAgIGNvbnN0IGFlcm9NZXRyaWNzID0gZXZhbHVhdGVBZXJvKHRoaXMuYWVybywgaHdNZXRyaWNzKTtcbiAgICBjb25zdCBhaU1ldHJpY3MgPSBldmFsdWF0ZUFpVmlzaW9uKHRoaXMuYWkpO1xuICAgIGNvbnN0IG1lc2hNZXRyaWNzID0gZXZhbHVhdGVNZXNoKHRoaXMubWVzaExpbmtzKTtcblxuICAgIGxldCBwYXNzZWQgPSBmYWxzZTtcbiAgICBsZXQgaGludDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gICAgaWYgKHN0YXRpb24gPT09IDEpIHtcbiAgICAgIHBhc3NlZCA9IGh3TWV0cmljcy5wYXNzZWQ7XG4gICAgICBoaW50ID0gaHdNZXRyaWNzLmhpbnQ7XG4gICAgfSBlbHNlIGlmIChzdGF0aW9uID09PSAyKSB7XG4gICAgICBwYXNzZWQgPSBhZXJvTWV0cmljcy5wYXNzZWQ7XG4gICAgICBoaW50ID0gYWVyb01ldHJpY3MuaGludDtcbiAgICB9IGVsc2UgaWYgKHN0YXRpb24gPT09IDMpIHtcbiAgICAgIHBhc3NlZCA9IGFpTWV0cmljcy5wYXNzZWQ7XG4gICAgICBoaW50ID0gYWlNZXRyaWNzLmhpbnQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIHBhc3NlZCA9IG1lc2hNZXRyaWNzLnBhc3NlZDtcbiAgICAgIGhpbnQgPSBtZXNoTWV0cmljcy5oaW50O1xuICAgIH1cblxuICAgIGlmICghcGFzc2VkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3dhcm4nKTtcbiAgICAgIHRoaXMuc2hvd01lbnRvcihcbiAgICAgICAgYENIRUNLIEZBSUxFRCBcdTAwQjcgU1RBVElPTiAwJHtzdGF0aW9ufWAsXG4gICAgICAgIGhpbnQgfHwgJ0FkanVzdCB0aGUgaGlnaGxpZ2h0ZWQgY29udHJvbCBhbmQgdHJ5IHZlcmlmeWluZyBhZ2Fpbi4nLFxuICAgICAgICAnd2FybidcbiAgICAgICk7XG4gICAgICB0aGlzLnJlZnJlc2hVSSgpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IHdhc05ldyA9ICF0aGlzLnZlcmlmaWVkW3N0YXRpb25dO1xuICAgIHRoaXMudmVyaWZpZWRbc3RhdGlvbl0gPSB0cnVlO1xuICAgIGlmICh3YXNOZXcgJiYgdGhpcy5iYXR0ZXJ5Qm9vc3RDb3VudCA8IDQpIHtcbiAgICAgIHRoaXMuYmF0dGVyeUJvb3N0Q291bnQrKztcbiAgICB9XG4gICAgdGhpcy5iYXR0ZXJ5UmVtYWluaW5nUGN0ID0gdGhpcy5nZXRCYXR0ZXJ5UmVzZXJ2ZVBjdCgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbG9ja0luJyk7XG5cbiAgICBpZiAoc3RhdGlvbiA8IDQpIHtcbiAgICAgIGNvbnN0IG5leHQgPSAoc3RhdGlvbiArIDEpIGFzIFN0YXRpb25JZDtcbiAgICAgIHRoaXMuYWN0aXZlU3RhdGlvbiA9IG5leHQ7XG4gICAgICB0aGlzLnN0YXRpb25JbnRyb2R1Y2VkW25leHRdID0gdHJ1ZTtcbiAgICAgIGNvbnN0IGIgPSBTVEFUSU9OX0JSSUVGSU5HU1tuZXh0XTtcbiAgICAgIHRoaXMuc2hvd01lbnRvcihcbiAgICAgICAgYFNUQVRJT04gMCR7c3RhdGlvbn0gTE9DS0VEIFx1MDBCNyArNSUgQkFUVEVSWSBCT09TVCFgLFxuICAgICAgICBgVmVyaWZpZWQgcGFyYW1ldGVycyBwYXNzZWQgZm9yd2FyZCEgJHtiLnRleHR9YCxcbiAgICAgICAgJ3N1Y2Nlc3MnXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmRyb3BvdXROb2RlSWQgPSBudWxsO1xuICAgICAgdGhpcy5zaG93TWVudG9yKFxuICAgICAgICAnQUxMIDQgU1RBVElPTlMgVkVSSUZJRUQgXHUwMEI3IFJFQURZIEZPUiBMQVVOQ0ghJyxcbiAgICAgICAgJ0hhcmR3YXJlLCBBZXJvZHluYW1pY3MsIEFJIFZpc2lvbiwgYW5kIE1lc2ggUm91dGluZyBhcmUgYWxsIGdyZWVuISBIaXQgXCJMQVVOQ0ggQVVUT05PTU9VUyBGTEVFVFwiIHRvIGRpc3BhdGNoIG91ciByZXNjdWUgZHJvbmVzLicsXG4gICAgICAgICdzdWNjZXNzJ1xuICAgICAgKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlZnJlc2hVSSgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGxhdW5jaEZsZWV0KCk6IGJvb2xlYW4ge1xuICAgIGlmICghKHRoaXMudmVyaWZpZWRbMV0gJiYgdGhpcy52ZXJpZmllZFsyXSAmJiB0aGlzLnZlcmlmaWVkWzNdICYmIHRoaXMudmVyaWZpZWRbNF0pKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3dhcm4nKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZmx5aW5nJykgcmV0dXJuIGZhbHNlO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAnZmx5aW5nJztcbiAgICB0aGlzLmRyb3BvdXROb2RlSWQgPSBudWxsO1xuICAgIHRoaXMuc2VsZWN0ZWROb2RlSWQgPSBudWxsO1xuICAgIHRoaXMuZGVsaXZlcmVkSWRzLmNsZWFyKCk7XG4gICAgdGhpcy5wYWNrZXRzID0gW107XG4gICAgdGhpcy5iYXR0ZXJ5UmVtYWluaW5nUGN0ID0gdGhpcy5nZXRCYXR0ZXJ5UmVzZXJ2ZVBjdCgpO1xuICAgIHRoaXMuYnRuRmxpZ2h0U3BlZWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdsYXVuY2gnKTtcblxuICAgIGNvbnN0IGJhc2UgPSBNRVNIX05PREVTWzBdO1xuICAgIGNvbnN0IGNvbW11bml0aWVzID0gTUVTSF9OT0RFUy5maWx0ZXIoKG4pID0+IG4ua2luZCA9PT0gJ2NvbW11bml0eScpO1xuICAgIHRoaXMuZHJvbmVzID0gY29tbXVuaXRpZXMubWFwKChjLCBpZHgpID0+ICh7XG4gICAgICBpZDogYGRyb25lXyR7aWR4ICsgMX1gLFxuICAgICAgbmFtZTogYFN0b3JtV2luZy0ke2lkeCArIDF9YCxcbiAgICAgIHRhcmdldENvbW11bml0eUlkOiBjLmlkLFxuICAgICAgeDogYmFzZS54LFxuICAgICAgeTogYmFzZS55LFxuICAgICAgYW5nbGU6IE1hdGguYXRhbjIoYy55IC0gYmFzZS55LCBjLnggLSBiYXNlLngpLFxuICAgICAgcGhhc2U6ICdvdXRib3VuZCcsXG4gICAgICBwcm9ncmVzczogMCxcbiAgICAgIHNjYW5UaW1lcjogMCxcbiAgICAgIGRldGVjdGVkOiBmYWxzZSxcbiAgICAgIGRlbGl2ZXJlZDogZmFsc2UsXG4gICAgICBndXN0T2Zmc2V0OiBpZHggKiAyLjEsXG4gICAgfSkpO1xuXG4gICAgdGhpcy5zaG93TWVudG9yKFxuICAgICAgJ0FVVE9OT01PVVMgRkxJR0hUIEFDVElWRScsXG4gICAgICAnRmxlZXQgYWlyYm9ybmUhIFdhdGNoIHRoZSBkcm9uZXMgc2xpY2UgdGhyb3VnaCAzNS1rbm90IGd1c3RzLCBzY2FuIHN0b3JtIHpvbmVzIHdpdGggeW91ciBhdWRpdGVkIENOTiwgcmVsYXkgbWVzaCBwYWNrZXRzLCBhbmQgZHJvcCBtZWRpY2FsIGFpZC4nLFxuICAgICAgJ2luZm8nXG4gICAgKTtcbiAgICB0aGlzLnJlZnJlc2hVSSgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwRmxpZ2h0KGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzY2FsZWREdCA9IGR0ICogdGhpcy5mbGlnaHRTcGVlZDtcbiAgICBjb25zdCBod01ldHJpY3MgPSBldmFsdWF0ZUhhcmR3YXJlKHRoaXMuaHcpO1xuICAgIGNvbnN0IGFlcm9NZXRyaWNzID0gZXZhbHVhdGVBZXJvKHRoaXMuYWVybywgaHdNZXRyaWNzKTtcbiAgICBjb25zdCBhaU1ldHJpY3MgPSBldmFsdWF0ZUFpVmlzaW9uKHRoaXMuYWkpO1xuICAgIGNvbnN0IG1lc2hNZXRyaWNzID0gZXZhbHVhdGVNZXNoKHRoaXMubWVzaExpbmtzKTtcblxuICAgIGNvbnN0IGJhc2UgPSBNRVNIX05PREVTWzBdO1xuICAgIGNvbnN0IG5vZGVNYXAgPSBuZXcgTWFwKE1FU0hfTk9ERVMubWFwKChuKSA9PiBbbi5pZCwgbl0pKTtcblxuICAgIC8vIERyYWluIGJhdHRlcnkgcHJvcG9ydGlvbmFsbHkgdG8gZWZmaWNpZW5jeSAmIGhhcmR3YXJlIGJ1ZGdldFxuICAgIGNvbnN0IGRyYWluUGVyU2VjID0gTWF0aC5tYXgoMi42LCA1LjQgLSAoYWVyb01ldHJpY3MucmFuZ2VFZmZpY2llbmN5IC0gNzApICogMC4wNTUgLSAoaHdNZXRyaWNzLnBvd2VyQnVkZ2V0V2ggLSAxNDApICogMC4wMTUpO1xuICAgIHRoaXMuYmF0dGVyeVJlbWFpbmluZ1BjdCA9IE1hdGgubWF4KDgsIHRoaXMuYmF0dGVyeVJlbWFpbmluZ1BjdCAtIGRyYWluUGVyU2VjICogc2NhbGVkRHQpO1xuXG4gICAgLy8gU3Bhd24gcGVyaW9kaWMgdGVsZW1ldHJ5IHBhY2tldHMgYWxvbmcgYWN0aXZlIG1lc2ggbGlua3NcbiAgICB0aGlzLnBhY2tldFNwYXduQWNjdW0gKz0gc2NhbGVkRHQ7XG4gICAgaWYgKHRoaXMucGFja2V0U3Bhd25BY2N1bSA+PSAwLjM1ICYmIHRoaXMubWVzaExpbmtzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMucGFja2V0U3Bhd25BY2N1bSA9IDA7XG4gICAgICBjb25zdCBsaW5rID0gdGhpcy5tZXNoTGlua3NbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogdGhpcy5tZXNoTGlua3MubGVuZ3RoKV07XG4gICAgICBjb25zdCByZXYgPSBNYXRoLnJhbmRvbSgpID4gMC41O1xuICAgICAgdGhpcy5wYWNrZXRzLnB1c2goe1xuICAgICAgICBmcm9tSWQ6IHJldiA/IGxpbmsuYiA6IGxpbmsuYSxcbiAgICAgICAgdG9JZDogcmV2ID8gbGluay5hIDogbGluay5iLFxuICAgICAgICB0OiAwLFxuICAgICAgICBjb2xvcjogJyMzNGQzOTknLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFja2V0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgdGhpcy5wYWNrZXRzW2ldLnQgKz0gc2NhbGVkRHQgKiAxLjQ1O1xuICAgICAgaWYgKHRoaXMucGFja2V0c1tpXS50ID49IDEpIHtcbiAgICAgICAgdGhpcy5wYWNrZXRzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBsZXQgYWxsQ29tcGxldGUgPSB0cnVlO1xuICAgIGNvbnN0IHRyYXZlbFNwZWVkID0gMC4yNCArICh0aGlzLmFlcm8uY3J1aXNlU3BlZWRLdHMgLSAyNCkgKiAwLjAwNDtcbiAgICBjb25zdCBndXN0QW1wID0gTWF0aC5tYXgoMC4wMDMsICgxMDAgLSBhZXJvTWV0cmljcy5mbGlnaHRTdGFiaWxpdHkpICogMC4wMDA0NSk7XG5cbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5kcm9uZXMpIHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IG5vZGVNYXAuZ2V0KGQudGFyZ2V0Q29tbXVuaXR5SWQpITtcbiAgICAgIGlmIChkLnBoYXNlID09PSAnb3V0Ym91bmQnKSB7XG4gICAgICAgIGFsbENvbXBsZXRlID0gZmFsc2U7XG4gICAgICAgIGQucHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCBkLnByb2dyZXNzICsgdHJhdmVsU3BlZWQgKiBzY2FsZWREdCk7XG4gICAgICAgIGNvbnN0IHN3YXkgPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA1ICsgZC5ndXN0T2Zmc2V0KSAqIGd1c3RBbXA7XG4gICAgICAgIGQueCA9IGJhc2UueCArICh0YXJnZXQueCAtIGJhc2UueCkgKiBkLnByb2dyZXNzICsgc3dheTtcbiAgICAgICAgZC55ID0gYmFzZS55ICsgKHRhcmdldC55IC0gYmFzZS55KSAqIGQucHJvZ3Jlc3MgLSBzd2F5ICogMC42O1xuICAgICAgICBkLmFuZ2xlID0gTWF0aC5hdGFuMih0YXJnZXQueSAtIGJhc2UueSwgdGFyZ2V0LnggLSBiYXNlLngpO1xuICAgICAgICBpZiAoZC5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgICAgZC5waGFzZSA9ICdzY2FubmluZyc7XG4gICAgICAgICAgZC5zY2FuVGltZXIgPSAwO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2NhbicsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGQucGhhc2UgPT09ICdzY2FubmluZycpIHtcbiAgICAgICAgYWxsQ29tcGxldGUgPSBmYWxzZTtcbiAgICAgICAgZC5zY2FuVGltZXIgKz0gc2NhbGVkRHQ7XG4gICAgICAgIGQueCA9IHRhcmdldC54ICsgTWF0aC5jb3ModGhpcy5zaW1UaW1lICogMyArIGQuZ3VzdE9mZnNldCkgKiAwLjAxMjtcbiAgICAgICAgZC55ID0gdGFyZ2V0LnkgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAzICsgZC5ndXN0T2Zmc2V0KSAqIDAuMDEyO1xuICAgICAgICBpZiAoZC5zY2FuVGltZXIgPj0gMS40KSB7XG4gICAgICAgICAgZC5kZXRlY3RlZCA9IHRydWU7XG4gICAgICAgICAgZC5waGFzZSA9ICdkZWxpdmVyaW5nJztcbiAgICAgICAgICBkLnNjYW5UaW1lciA9IDA7XG4gICAgICAgICAgdGhpcy5kZWxpdmVyZWRJZHMuYWRkKHRhcmdldC5pZCk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkZWxpdmVyJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgICAgICAgLy8gQnVyc3QgZW1lcmFsZCBwYWNrZXRzIGFsb25nIG1lc2hcbiAgICAgICAgICBmb3IgKGNvbnN0IGwgb2YgdGhpcy5tZXNoTGlua3Muc2xpY2UoMCwgNCkpIHtcbiAgICAgICAgICAgIHRoaXMucGFja2V0cy5wdXNoKHsgZnJvbUlkOiBsLmIsIHRvSWQ6IGwuYSwgdDogMCwgY29sb3I6ICcjMzhiZGY4JyB9KTtcbiAgICAgICAgICB9XG4gICAgICAgICAgdGhpcy5yZWZyZXNoSGVhZGVyQW5kSHVkKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZC5waGFzZSA9PT0gJ2RlbGl2ZXJpbmcnKSB7XG4gICAgICAgIGFsbENvbXBsZXRlID0gZmFsc2U7XG4gICAgICAgIGQuc2NhblRpbWVyICs9IHNjYWxlZER0O1xuICAgICAgICBpZiAoZC5zY2FuVGltZXIgPj0gMC45KSB7XG4gICAgICAgICAgZC5kZWxpdmVyZWQgPSB0cnVlO1xuICAgICAgICAgIGQucGhhc2UgPSAncmV0dXJuaW5nJztcbiAgICAgICAgICBkLnByb2dyZXNzID0gMDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChkLnBoYXNlID09PSAncmV0dXJuaW5nJykge1xuICAgICAgICBhbGxDb21wbGV0ZSA9IGZhbHNlO1xuICAgICAgICBkLnByb2dyZXNzID0gTWF0aC5taW4oMSwgZC5wcm9ncmVzcyArIHRyYXZlbFNwZWVkICogMS4xNSAqIHNjYWxlZER0KTtcbiAgICAgICAgZC54ID0gdGFyZ2V0LnggKyAoYmFzZS54IC0gdGFyZ2V0LngpICogZC5wcm9ncmVzcztcbiAgICAgICAgZC55ID0gdGFyZ2V0LnkgKyAoYmFzZS55IC0gdGFyZ2V0LnkpICogZC5wcm9ncmVzcztcbiAgICAgICAgZC5hbmdsZSA9IE1hdGguYXRhbjIoYmFzZS55IC0gdGFyZ2V0LnksIGJhc2UueCAtIHRhcmdldC54KTtcbiAgICAgICAgaWYgKGQucHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICAgIGQucGhhc2UgPSAnY29tcGxldGUnO1xuICAgICAgICAgIGQueCA9IGJhc2UueDtcbiAgICAgICAgICBkLnkgPSBiYXNlLnk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlZnJlc2hIZWFkZXJBbmRIdWQoKTtcblxuICAgIGlmIChhbGxDb21wbGV0ZSkge1xuICAgICAgdGhpcy5maW5pc2hNaXNzaW9uKGh3TWV0cmljcy5wb3dlckJ1ZGdldFdoLCBhZXJvTWV0cmljcy5yYW5nZUVmZmljaWVuY3ksIGFpTWV0cmljcy5kZXRlY3Rpb25BY2N1cmFjeSwgbWVzaE1ldHJpY3MubmV0d29ya1Jlc2lsaWVuY2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgZmluaXNoTWlzc2lvbihcbiAgICBwb3dlckJ1ZGdldFdoOiBudW1iZXIsXG4gICAgcmFuZ2VFZmY6IG51bWJlcixcbiAgICBhaUFjYzogbnVtYmVyLFxuICAgIG1lc2hSZXM6IG51bWJlclxuICApOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5idG5GbGlnaHRTcGVlZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBjb25zdCByZW1CYXQgPSBNYXRoLnJvdW5kKHRoaXMuYmF0dGVyeVJlbWFpbmluZ1BjdCk7XG4gICAgdGhpcy5zY29yZSA9IE1hdGgucm91bmQocmVtQmF0ICogMTIgKyByYW5nZUVmZiAqIDggKyBhaUFjYyAqIDkgKyBtZXNoUmVzICogOCArIHBvd2VyQnVkZ2V0V2ggKiAyKTtcblxuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndmljdG9yeScpO1xuXG4gICAgLy8gUGVyc2lzdCBsaWZldGltZSByZWNvcmRcbiAgICB0aGlzLnJlY29yZCA9IHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBiZXN0U2NvcmU6IE1hdGgubWF4KHRoaXMucmVjb3JkLmJlc3RTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICBiZXN0QmF0dGVyeVJlbWFpbmluZzogTWF0aC5tYXgodGhpcy5yZWNvcmQuYmVzdEJhdHRlcnlSZW1haW5pbmcsIHJlbUJhdCksXG4gICAgICBtaXNzaW9uc0NvbXBsZXRlZDogdGhpcy5yZWNvcmQubWlzc2lvbnNDb21wbGV0ZWQgKyAxLFxuICAgIH07XG4gICAgc2F2ZVN0YXRlKCdzdG9ybXdpbmdfcmVjb3JkX3YxJywgdGhpcy5yZWNvcmQpO1xuXG4gICAgY29uc3Qgc3VtbWFyeUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlYnJpZWYtc3VtbWFyeScpITtcbiAgICBzdW1tYXJ5RWwudGV4dENvbnRlbnQgPSBgQWxsIDMgY29hc3RhbCBjb21tdW5pdGllcyAoNTIwIHJlc2lkZW50cyBhY3Jvc3MgSGFyYm9yIENsaW5pYywgQmVhY29uIFJpZGdlLCBhbmQgQ29yYWwgQ292ZSkgcmVjZWl2ZWQgZW1lcmdlbmN5IG1lZGljYWwgc3VwcGxpZXMgb24gYSBzaW5nbGUgY2hhcmdlIHdpdGggJHtyZW1CYXR9JSBiYXR0ZXJ5IHJlbWFpbmluZyFgO1xuXG4gICAgY29uc3Qgc3RhdHNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZWJyaWVmLXN0YXRzJykhO1xuICAgIHN0YXRzRWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1ib3ggb2tcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1uYW1lXCI+PHNwYW4+RWZmaWNpZW5jeSBTY29yZTwvc3Bhbj48c3Bhbj5NaXNzaW9uIFJhdGluZzwvc3Bhbj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy12YWxcIj4ke3RoaXMuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKX08L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1ib3ggb2tcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1uYW1lXCI+PHNwYW4+QmF0dGVyeSBMZWZ0PC9zcGFuPjxzcGFuPlNpbmdsZSBDaGFyZ2U8L3NwYW4+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtdmFsXCI+JHtyZW1CYXR9JTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWJveCBva1wiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLW5hbWVcIj48c3Bhbj5BSSBTdG9ybSBEZXRlY3Rpb248L3NwYW4+PHNwYW4+QmlhcyBBdWRpdGVkPC9zcGFuPjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLXZhbFwiPiR7YWlBY2N9JTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWJveCBva1wiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLW5hbWVcIj48c3Bhbj5NZXNoIFJlc2lsaWVuY2U8L3NwYW4+PHNwYW4+RmF1bHQgVG9sZXJhbnQ8L3NwYW4+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtdmFsXCI+JHttZXNoUmVzfSU8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBjb25zdCB0YWtlYXdheUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlYnJpZWYtdGFrZWF3YXknKSE7XG4gICAgdGFrZWF3YXlFbC5pbm5lckhUTUwgPSBgPHN0cm9uZz5SZWFsLVdvcmxkIFN5c3RlbXMgRW5naW5lZXJpbmcgVGFrZWF3YXk6PC9zdHJvbmc+IEdyZWF0IGVuZ2luZWVyaW5nIGNvbm5lY3RzIGV2ZXJ5IGxheWVyXHUyMDE0c2l6ZWQgaGFyZHdhcmUgcG93ZXIgZW5hYmxlZCBzdGFibGUgd2luZ3MsIGZhaXIgbG93LWxpZ2h0IEFJIGZvdW5kIHN1cnZpdm9ycyBpbiBkYXJrIHN0b3JtIHpvbmVzLCBhbmQgcmVkdW5kYW50IG1lc2ggcm91dGluZyBrZXB0IGxpZmUtc2F2aW5nIGRhdGEgZmxvd2luZy5gO1xuXG4gICAgdGhpcy5kZWJyaWVmT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlZnJlc2hVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoSGVhZGVyQW5kSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IHBjdCA9IE1hdGgucm91bmQodGhpcy5zY3JlZW4gPT09ICdmbHlpbmcnIHx8IHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInID8gdGhpcy5iYXR0ZXJ5UmVtYWluaW5nUGN0IDogdGhpcy5nZXRCYXR0ZXJ5UmVzZXJ2ZVBjdCgpKTtcbiAgICB0aGlzLmJhdHRlcnlQY3QudGV4dENvbnRlbnQgPSBgJHtwY3R9JWA7XG4gICAgdGhpcy5iYXR0ZXJ5RmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgubWluKDEwMCwgcGN0KX0lYDtcbiAgICB0aGlzLmh1ZEFpZGVkLnRleHRDb250ZW50ID0gYCR7dGhpcy5kZWxpdmVyZWRJZHMuc2l6ZX0gLyAzYDtcblxuICAgIC8vIFVwZGF0ZSBwaXBlbGluZSBzdGF0dXMgYmFkZ2VzICYgZmxvdyBhcnJvd3NcbiAgICBmb3IgKGxldCBzID0gMSBhcyBTdGF0aW9uSWQ7IHMgPD0gNDsgcyA9IChzICsgMSkgYXMgU3RhdGlvbklkKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yPEhUTUxCdXR0b25FbGVtZW50PihgI3BpcGVsaW5lLW5hdiAucGlwZS1ub2RlW2RhdGEtc3RhdGlvbj1cIiR7c31cIl1gKSE7XG4gICAgICBjb25zdCBzdGF0dXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGBzdGF0dXMtJHtzfWApITtcbiAgICAgIGNvbnN0IGlzViA9IHRoaXMudmVyaWZpZWRbc107XG4gICAgICBjb25zdCBpc0EgPSB0aGlzLmFjdGl2ZVN0YXRpb24gPT09IHMgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gdGhpcy5jYW5BY2Nlc3NTdGF0aW9uKHMpO1xuXG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnaXMtYWN0aXZlJywgaXNBKTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdpcy12ZXJpZmllZCcsIGlzVik7XG4gICAgICBidG4uZGlzYWJsZWQgPSAhdW5sb2NrZWQgfHwgdGhpcy5zY3JlZW4gPT09ICdmbHlpbmcnO1xuICAgICAgc3RhdHVzRWwudGV4dENvbnRlbnQgPSBpc1YgPyAnVkVSSUZJRUQgXHUyNzEzJyA6IHVubG9ja2VkID8gKGlzQSA/ICdBQ1RJVkUnIDogJ1JFQURZJykgOiAnTE9DS0VEJztcblxuICAgICAgY29uc3QgYXJyb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgYXJyb3ctJHtzfS0ke3MgKyAxfWApO1xuICAgICAgaWYgKGFycm93KSB7XG4gICAgICAgIGFycm93LmNsYXNzTGlzdC50b2dnbGUoJ2lzLWZsb3dpbmcnLCBpc1YpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGFsbFYgPSB0aGlzLnZlcmlmaWVkWzFdICYmIHRoaXMudmVyaWZpZWRbMl0gJiYgdGhpcy52ZXJpZmllZFszXSAmJiB0aGlzLnZlcmlmaWVkWzRdO1xuICAgIHRoaXMuYnRuVG9wTGF1bmNoLmRpc2FibGVkID0gIWFsbFYgfHwgdGhpcy5zY3JlZW4gPT09ICdmbHlpbmcnO1xuXG4gICAgLy8gQ29udGV4dHVhbCBtYXAgYmFubmVyXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5hY3RpdmVTdGF0aW9uID09PSA0KSB7XG4gICAgICB0aGlzLm1hcEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubWFwQmFubmVyLnRleHRDb250ZW50ID0gdGhpcy5zZWxlY3RlZE5vZGVJZFxuICAgICAgICA/ICdUYXAgYSBzZWNvbmQgbm9kZSB0byB0b2dnbGUgYSByYWRpbyBsaW5rJ1xuICAgICAgICA6ICdUYXAgYW55IHR3byBub2RlcyBvbiB0aGUgbWFwIHRvIGxpbmsvdW5saW5rIHlvdXIgcmVzaWxpZW50IG1lc2gnO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdmbHlpbmcnKSB7XG4gICAgICB0aGlzLm1hcEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubWFwQmFubmVyLnRleHRDb250ZW50ID0gYEFVVE9OT01PVVMgUkVTQ1VFIElOIFBST0dSRVNTIFx1MDBCNyAke3RoaXMuZGVsaXZlcmVkSWRzLnNpemV9LzMgQ09NTVVOSVRJRVMgQUlERURgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1hcEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hVSSgpOiB2b2lkIHtcbiAgICBjb25zdCBod01ldHJpY3MgPSBldmFsdWF0ZUhhcmR3YXJlKHRoaXMuaHcpO1xuICAgIGNvbnN0IGFlcm9NZXRyaWNzID0gZXZhbHVhdGVBZXJvKHRoaXMuYWVybywgaHdNZXRyaWNzKTtcbiAgICBjb25zdCBhaU1ldHJpY3MgPSBldmFsdWF0ZUFpVmlzaW9uKHRoaXMuYWkpO1xuICAgIGNvbnN0IG1lc2hNZXRyaWNzID0gZXZhbHVhdGVNZXNoKHRoaXMubWVzaExpbmtzKTtcbiAgICBjb25zdCBhbGxWZXJpZmllZCA9IHRoaXMudmVyaWZpZWRbMV0gJiYgdGhpcy52ZXJpZmllZFsyXSAmJiB0aGlzLnZlcmlmaWVkWzNdICYmIHRoaXMudmVyaWZpZWRbNF07XG5cbiAgICB0aGlzLnN0YXRpb25VSS5yZW5kZXIoe1xuICAgICAgYWN0aXZlU3RhdGlvbjogdGhpcy5hY3RpdmVTdGF0aW9uLFxuICAgICAgdmVyaWZpZWQ6IHRoaXMudmVyaWZpZWQsXG4gICAgICBodzogdGhpcy5odyxcbiAgICAgIGh3TWV0cmljcyxcbiAgICAgIGFlcm86IHRoaXMuYWVybyxcbiAgICAgIGFlcm9NZXRyaWNzLFxuICAgICAgYWk6IHRoaXMuYWksXG4gICAgICBhaU1ldHJpY3MsXG4gICAgICBtZXNoTGlua3M6IHRoaXMubWVzaExpbmtzLFxuICAgICAgbWVzaE1ldHJpY3MsXG4gICAgICBkcm9wb3V0Tm9kZUlkOiB0aGlzLmRyb3BvdXROb2RlSWQsXG4gICAgICBhbGxWZXJpZmllZCxcbiAgICAgIGlzRmx5aW5nOiB0aGlzLnNjcmVlbiA9PT0gJ2ZseWluZycsXG4gICAgfSk7XG5cbiAgICB0aGlzLnJlZnJlc2hIZWFkZXJBbmRIdWQoKTtcbiAgICB0aGlzLnVwZGF0ZU1lbnRvclZpc2liaWxpdHkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICB0aGlzLnNpbVRpbWUgKz0gZHQ7XG4gICAgdGhpcy5tYXBWaWV3LnVwZGF0ZVdpbmQoZHQpO1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2ZseWluZycpIHtcbiAgICAgIHRoaXMuc3RlcEZsaWdodChkdCk7XG4gICAgfVxuXG4gICAgY29uc3QgaHdNZXRyaWNzID0gZXZhbHVhdGVIYXJkd2FyZSh0aGlzLmh3KTtcbiAgICBjb25zdCBhZXJvTWV0cmljcyA9IGV2YWx1YXRlQWVybyh0aGlzLmFlcm8sIGh3TWV0cmljcyk7XG4gICAgY29uc3QgYWlNZXRyaWNzID0gZXZhbHVhdGVBaVZpc2lvbih0aGlzLmFpKTtcbiAgICBjb25zdCBtZXNoTWV0cmljcyA9IGV2YWx1YXRlTWVzaCh0aGlzLm1lc2hMaW5rcyk7XG5cbiAgICB0aGlzLm1hcFZpZXcucmVuZGVyKHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBhY3RpdmVTdGF0aW9uOiB0aGlzLmFjdGl2ZVN0YXRpb24sXG4gICAgICBod01ldHJpY3MsXG4gICAgICBhZXJvTWV0cmljcyxcbiAgICAgIGFpTWV0cmljcyxcbiAgICAgIG1lc2hNZXRyaWNzLFxuICAgICAgbWVzaExpbmtzOiB0aGlzLm1lc2hMaW5rcyxcbiAgICAgIHNlbGVjdGVkTm9kZUlkOiB0aGlzLnNlbGVjdGVkTm9kZUlkLFxuICAgICAgZHJvcG91dE5vZGVJZDogdGhpcy5kcm9wb3V0Tm9kZUlkLFxuICAgICAgZHJvbmVzOiB0aGlzLmRyb25lcyxcbiAgICAgIHBhY2tldHM6IHRoaXMucGFja2V0cyxcbiAgICAgIGRlbGl2ZXJlZElkczogdGhpcy5kZWxpdmVyZWRJZHMsXG4gICAgICB0aW1lOiB0aGlzLnNpbVRpbWUsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGxvb3AgPSAobm93TXM6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIChub3dNcyAtIHRoaXMubGFzdFJhZk1zKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RSYWZNcyA9IG5vd01zO1xuICAgIHRoaXMuc3RlcChkdCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH07XG5cbiAgcHJpdmF0ZSBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgdmVyaWZpZWRDb3VudCA9IChcbiAgICAgIFsxLCAyLCAzLCA0XS5maWx0ZXIoKHMpID0+IHRoaXMudmVyaWZpZWRbcyBhcyBTdGF0aW9uSWRdKS5sZW5ndGhcbiAgICApO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIGFjdGl2ZVN0YXRpb246IHRoaXMuYWN0aXZlU3RhdGlvbixcbiAgICAgIHZlcmlmaWVkU3RhdGlvbnM6IHsgLi4udGhpcy52ZXJpZmllZCB9LFxuICAgICAgYmF0dGVyeVJlc2VydmVQY3Q6IHRoaXMuZ2V0QmF0dGVyeVJlc2VydmVQY3QoKSxcbiAgICAgIGJhdHRlcnlSZW1haW5pbmdQY3Q6IE1hdGgucm91bmQodGhpcy5iYXR0ZXJ5UmVtYWluaW5nUGN0KSxcbiAgICAgIGNvbW11bml0aWVzQWlkZWQ6IHRoaXMuZGVsaXZlcmVkSWRzLnNpemUsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHJvbGU6ICdDaGllZiBTeXN0ZW1zIEVuZ2luZWVyJyxcbiAgICAgICAgc3RhdGlvbjogdGhpcy5hY3RpdmVTdGF0aW9uLFxuICAgICAgICB2ZXJpZmllZENvdW50LFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIGFwcC5nZXRTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXAoZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHZlcmlmeUN1cnJlbnRTdGF0aW9uOiAoKSA9PiB0aGlzLnZlcmlmeVN0YXRpb24odGhpcy5hY3RpdmVTdGF0aW9uKSxcbiAgICAgIGxhdW5jaEZsZWV0OiAoKSA9PiB0aGlzLmxhdW5jaEZsZWV0KCksXG4gICAgfTtcbiAgICBjb25zdCBhcHAgPSB0aGlzO1xuICB9XG59XG5cbm5ldyBTdG9ybVdpbmdBcHAoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztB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
