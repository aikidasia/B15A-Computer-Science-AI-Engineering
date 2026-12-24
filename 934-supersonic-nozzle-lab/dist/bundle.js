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

  // ../tmp/pf-build-phaser-shim-aEquuk/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-aEquuk/phaser-global-shim.cjs"(exports, module) {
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

  // src/data/propulsionData.ts
  var CORE_SPECS = {
    turbofan: {
      id: "turbofan",
      name: "High-Bypass Turbofan",
      shortName: "Turbofan",
      categoryLabel: "Air-Breathing \u2022 High Efficiency",
      bypassRatio: "10 : 1",
      needsAir: true,
      chamberPressureAtm: 32,
      baseIsp: 3200,
      baseThrustKn: 145,
      massTons: 3.6,
      plumeColor: 3729663,
      coreColor: 16765565,
      spriteKey: "core_turbofan",
      spriteUrl: "assets/sprites/core_turbofan.png",
      flipX: true,
      centerYNorm: 0.535,
      attachRightNorm: 0.91,
      summary: "A giant front fan pushes huge amounts of cool air around the hot core. Sips fuel like a champion in thick sea-level air, but needs oxygen!"
    },
    afterburner: {
      id: "afterburner",
      name: "Low-Bypass Afterburner",
      shortName: "Afterburner",
      categoryLabel: "Supersonic Jet \u2022 High Altitude",
      bypassRatio: "0.6 : 1",
      needsAir: true,
      chamberPressureAtm: 44,
      baseIsp: 1750,
      baseThrustKn: 175,
      massTons: 2.3,
      plumeColor: 16751416,
      coreColor: 16773304,
      spriteKey: "core_afterburner",
      spriteUrl: "assets/sprites/core_afterburner.png",
      flipX: true,
      centerYNorm: 0.5,
      attachRightNorm: 0.91,
      summary: "Injects extra fuel into the hot exhaust for blazing supersonic thrust in thin high-altitude air. Still needs outside air to breathe!"
    },
    rocket: {
      id: "rocket",
      name: "Liquid Rocket Core",
      shortName: "Liquid Rocket",
      categoryLabel: "Self-Contained \u2022 Space Ready",
      bypassRatio: "0 : 1 (LOX)",
      needsAir: false,
      chamberPressureAtm: 110,
      baseIsp: 455,
      baseThrustKn: 340,
      massTons: 1.8,
      plumeColor: 12090623,
      coreColor: 16774358,
      spriteKey: "core_rocket",
      spriteUrl: "assets/sprites/core_rocket.png",
      flipX: false,
      centerYNorm: 0.547,
      attachRightNorm: 0.93,
      summary: "Carries its own liquid oxygen and fuel! Fires at full power even in the total vacuum of outer space with huge thrust-to-weight."
    }
  };
  var CORE_ORDER = ["turbofan", "afterburner", "rocket"];
  var NOZZLE_SPECS = {
    narrow: {
      id: "narrow",
      name: "Narrow Sea-Level Nozzle",
      shortName: "Narrow (Sea)",
      defaultRatio: 4,
      minRatio: 2,
      maxRatio: 14,
      massTons: 0.4,
      spriteKey: "nozzle_narrow",
      spriteUrl: "assets/sprites/nozzle_narrow.png",
      centerYNorm: 0.574,
      attachLeftNorm: 0.04,
      exitRightNorm: 0.97,
      summary: "Compact throat-to-exit flare keeps exhaust pressure high so thick sea-level air cannot crush the plume."
    },
    medium: {
      id: "medium",
      name: "Medium Altitude Bell",
      shortName: "Medium Bell",
      defaultRatio: 14,
      minRatio: 6,
      maxRatio: 28,
      massTons: 0.65,
      spriteKey: "nozzle_medium",
      spriteUrl: "assets/sprites/nozzle_medium.png",
      centerYNorm: 0.605,
      attachLeftNorm: 0.04,
      exitRightNorm: 0.97,
      summary: "Balanced parabolic bell lets supersonic gas expand smoothly in thin stratospheric air."
    },
    vacuum: {
      id: "vacuum",
      name: "Wide Vacuum Bell",
      shortName: "Vacuum Bell",
      defaultRatio: 38,
      minRatio: 20,
      maxRatio: 50,
      massTons: 1.05,
      spriteKey: "nozzle_vacuum",
      spriteUrl: "assets/sprites/nozzle_vacuum.png",
      centerYNorm: 0.74,
      attachLeftNorm: 0.16,
      exitRightNorm: 0.85,
      summary: "Massive wide skirt captures every last bit of expanding supersonic gas in zero-pressure space\u2014but suffers violent shock backpressure at sea level!"
    }
  };
  var NOZZLE_ORDER = ["narrow", "medium", "vacuum"];
  var REGIME_SPECS = {
    sea_level: {
      id: "sea_level",
      name: "Sea Level Test Stand",
      shortName: "Sea Level",
      altitudeLabel: "0 km \u2022 1.0 atm",
      ambientPressureAtm: 1,
      idealRatioMin: 2.5,
      idealRatioMax: 6.5,
      idealRatioCenter: 4.5,
      recommendedCore: "turbofan",
      recommendedNozzle: "narrow",
      skyTint: 727598,
      description: "Thick, oxygen-rich air pushes hard against your exhaust plume. High-bypass turbofans sip fuel efficiently here!",
      plainTip: "Use a High-Bypass Turbofan with a Narrow Nozzle (ratio ~4:1) to match 1.0 atm air."
    },
    high_altitude: {
      id: "high_altitude",
      name: "Stratosphere Chamber",
      shortName: "High Alt",
      altitudeLabel: "15 km \u2022 0.2 atm",
      ambientPressureAtm: 0.2,
      idealRatioMin: 10,
      idealRatioMax: 20,
      idealRatioCenter: 14.5,
      recommendedCore: "afterburner",
      recommendedNozzle: "medium",
      skyTint: 1053744,
      description: "Thin high-altitude air exerts only 20% of sea-level pressure. Exhaust wants to expand wider!",
      plainTip: "Pair an Afterburner (or Rocket) with a Medium Bell (ratio ~14:1) to match 0.2 atm."
    },
    vacuum: {
      id: "vacuum",
      name: "Near-Vacuum Space Bay",
      shortName: "Vacuum",
      altitudeLabel: "120 km \u2022 0.0 atm",
      ambientPressureAtm: 0,
      idealRatioMin: 30,
      idealRatioMax: 50,
      idealRatioCenter: 40,
      recommendedCore: "rocket",
      recommendedNozzle: "vacuum",
      skyTint: 329748,
      description: "Zero outside air! Jet engines flame out without oxygen\u2014only a Liquid Rocket with a giant Vacuum Bell thrives here.",
      plainTip: "Mount the Liquid Rocket Core + Wide Vacuum Bell (ratio 35\u201348:1) for peak Space Isp!"
    }
  };
  var REGIME_ORDER = ["sea_level", "high_altitude", "vacuum"];
  var TUTORIAL_STEPS = [
    {
      id: "mount_core",
      stepNumber: 1,
      title: "Step 1: Mount an Engine Core",
      body: "Drag the High-Bypass Turbofan onto the glowing test rig\u2014or simply tap its card below. At Sea Level (1.0 atm), thick air feeds the giant front fan!",
      highlightTarget: "core"
    },
    {
      id: "mount_nozzle",
      stepNumber: 2,
      title: "Step 2: Attach an Exhaust Nozzle",
      body: "Now drag or tap the Narrow Sea-Level Nozzle. A nozzle shapes how fast and wide the hot exhaust gas expands.",
      highlightTarget: "nozzle"
    },
    {
      id: "tune_ratio",
      stepNumber: 3,
      title: "Step 3: Match the Expansion Ratio",
      body: "Slide the Expansion Ratio (\u03B5) near 4.5:1 so exhaust pressure matches the 1.0 atm outside air. Try sliding it higher later to see Mach shock diamonds!",
      highlightTarget: "slider"
    },
    {
      id: "ignite",
      stepNumber: 4,
      title: "Step 4: Ignite Your First Test Firing!",
      body: "Press IGNITE TEST to fire the engine! Watch the exhaust plume and telemetry gauges, then certify this altitude to unlock the Stratosphere.",
      highlightTarget: "ignite"
    }
  ];
  var CONCEPT_CARDS = {
    de_laval: {
      id: "de_laval",
      kicker: "NEW CONCEPT \u2022 NOZZLE PHYSICS",
      title: "Converging-Diverging (De Laval) Nozzle",
      body: 'Why do rocket nozzles pinch narrow in the middle and then flare wide? Squeezing hot gas through the narrow "throat" pushes it to the speed of sound (Mach 1). Once supersonic, widening the bell actually makes the gas speed up even faster!',
      plainExample: "Think of a garden hose: pinching it speeds up slow water, but once gas breaks the sound barrier, giving it room to expand rockets it to Mach 3+!"
    },
    over_expanded: {
      id: "over_expanded",
      kicker: "PHENOMENON DETECTED \u2022 OVER-EXPANSION",
      title: "Mach Shock Diamonds & Backpressure!",
      body: "Your nozzle is too wide for the thick outside air! The exhaust expands until its pressure drops BELOW the outside air pressure, so the atmosphere squeezes the plume inward like a vise\u2014creating glowing Mach shock diamonds.",
      plainExample: "If over-expansion gets extreme, outside air actually pushes back inside the bell, causing violent engine stutters and thrust loss!"
    },
    under_expanded: {
      id: "under_expanded",
      kicker: "PHENOMENON DETECTED \u2022 UNDER-EXPANSION",
      title: "Wasted Energy: Under-Expanded Plume",
      body: "Your nozzle is too narrow for the thin outside air! Exhaust leaves the nozzle still at high pressure and balloons outward sideways instead of pushing straight back.",
      plainExample: "Only gas pushed straight backward gives you forward thrust\u2014sideways flaring wastes precious fuel efficiency (Isp)!"
    },
    flameout: {
      id: "flameout",
      kicker: "SPACE FLIGHT RULE \u2022 NO OXYGEN",
      title: "Air-Breathing Flameout in Vacuum!",
      body: "Jet turbofans and afterburners scoop oxygen from the atmosphere to burn fuel. At 120 km in near-vacuum, there is no air to breathe\u2014so the engine cannot ignite!",
      plainExample: "Switch to the Liquid Rocket Core: rockets carry their own tanks of liquid oxygen (LOX) so they can roar in the emptiness of space."
    },
    high_altitude_intro: {
      id: "high_altitude_intro",
      kicker: "REGIME UNLOCKED \u2022 15 KM STRATOSPHERE",
      title: "Thin Air Changes Everything (0.2 atm)",
      body: "Up at 15 km, air pressure is only 1/5th of sea level. A narrow sea-level nozzle will now under-expand, and a slow high-bypass fan has less air to grab. Try a Medium Bell and faster supersonic core!",
      plainExample: "Real fighter jets and rockets transition to wider nozzle shapes as they climb into thinner sky."
    },
    vacuum_intro: {
      id: "vacuum_intro",
      kicker: "REGIME UNLOCKED \u2022 120 KM SPACE VACUUM",
      title: "Welcome to Zero Ambient Pressure (0.0 atm)",
      body: "With zero outside air pushing inward, your exhaust can expand through a massive Vacuum Bell Nozzle to squeeze out maximum Specific Impulse (Isp) without fear of backpressure!",
      plainExample: "That is why upper-stage space rockets have huge, glowing bell nozzles compared to first-stage launch engines."
    }
  };
  var GLOSSARY_ITEMS = [
    {
      term: "Bypass Ratio (Turbofans)",
      def: "How much cool air flows around the hot jet core compared to through it. A high bypass ratio (10:1) moves lots of air gently, saving huge amounts of fuel for airliners."
    },
    {
      term: "Specific Impulse (Isp)",
      def: "Fuel efficiency for jets and rockets, measured in seconds! Higher Isp means you get more push from every kilogram of propellant."
    },
    {
      term: "Thrust-to-Weight Ratio (TWR)",
      def: "Engine pushing force divided by its own weight. Rockets have huge TWR so they can blast straight up off a launchpad."
    },
    {
      term: "Expansion Ratio (\u03B5)",
      def: "The area of the nozzle exit divided by the area of its narrowest throat. Higher ratio = wider bell for thinner air or space."
    },
    {
      term: "Over-Expanded & Shock Diamonds",
      def: "When a nozzle is too wide for thick air, outside air pinches the plume inward, forming bright repeating X-shaped shockwaves called Mach shock diamonds."
    },
    {
      term: "Under-Expanded Plume",
      def: "When a nozzle is too narrow for thin air or space, high-pressure exhaust flares out sideways after leaving the nozzle, wasting forward thrust."
    }
  ];
  var TRIVIA_QUESTIONS = [
    {
      id: "q_bypass",
      topic: "High-Bypass Turbofans",
      question: "Why do commercial airliners use wide High-Bypass Turbofans at lower altitudes?",
      options: [
        "Moving a large mass of cool air gently gives much better fuel efficiency (Isp)",
        "They do not need oxygen from the atmosphere",
        "Wide fans create more Mach shock diamonds"
      ],
      correctIndex: 0,
      explanation: "Correct! Pushing a huge volume of air slightly faster uses far less fuel than blasting a tiny jet of gas at extreme speed."
    },
    {
      id: "q_vacuum_bell",
      topic: "Vacuum Rocket Nozzles",
      question: "Why do upper-stage space rockets have much wider bell nozzles than sea-level rockets?",
      options: [
        "To hold extra fuel inside the nozzle bell",
        "Because space has zero air pressure, allowing full expansion for peak Isp",
        "To scoop up space air into the engine"
      ],
      correctIndex: 1,
      explanation: "Spot on! In vacuum (0 atm), no outside air can crush the plume, so a huge flared bell accelerates exhaust straight backward for maximum efficiency."
    },
    {
      id: "q_shock_diamonds",
      topic: "Mach Shock Diamonds",
      question: "What causes bright Mach shock diamonds and engine stutter when firing a wide vacuum nozzle at sea level?",
      options: [
        "The fuel freezes in thick air",
        "Thick sea-level air squeezes the low-pressure exhaust inward (over-expansion)",
        "The nozzle throat melts immediately"
      ],
      correctIndex: 1,
      explanation: "Exactly right! Over-expansion happens when exit pressure drops below ambient air pressure, pinching the plume into shockwaves and causing backpressure stutter."
    },
    {
      id: "q_isp",
      topic: "Specific Impulse (Isp)",
      question: "In plain language, what does a higher Specific Impulse (Isp) tell an aerospace engineer?",
      options: [
        "The engine gets more thrust out of every drop of fuel (better mileage)",
        "The engine is heavier and louder",
        "The engine can only run at sea level"
      ],
      correctIndex: 0,
      explanation: "You got it! Isp is like miles-per-gallon for propulsion\u2014higher Isp means your vehicle goes farther on the same fuel tank."
    },
    {
      id: "q_rocket_space",
      topic: "Jet vs. Rocket",
      question: "Why can a Liquid Rocket fire in outer space while a Turbofan jet flames out?",
      options: [
        "Rockets spin their front fans faster",
        "Rockets carry their own oxidizer (like liquid oxygen) onboard",
        "Space actually has plenty of hidden air for rockets"
      ],
      correctIndex: 1,
      explanation: "Right! Jets breathe atmospheric oxygen, whereas rockets pack both fuel and oxidizer inside their tanks."
    },
    {
      id: "q_under_expanded",
      topic: "Under-Expanded Plumes",
      question: "What happens if you fire a narrow sea-level nozzle in outer space?",
      options: [
        "The exhaust flares out sideways (under-expanded), wasting energy",
        "Outside air crushes the plume inward",
        "The engine produces infinite Specific Impulse"
      ],
      correctIndex: 0,
      explanation: "Correct! Without a wider bell to guide the expanding gas straight backward, the high-pressure plume balloons sideways and loses efficiency."
    }
  ];

  // src/simulation/propulsionPhysics.ts
  function computeTelemetry(regimeId, coreId, nozzleId, expansionRatio, ispBoostActive) {
    const regime = REGIME_SPECS[regimeId];
    const pa = regime.ambientPressureAtm;
    if (!coreId || !nozzleId) {
      return {
        regime: regimeId,
        coreId,
        nozzleId,
        expansionRatio,
        ambientPressureAtm: pa,
        exitPressureAtm: 0,
        pressureRatio: 1,
        plumeMode: "idle",
        isp: 0,
        thrustKn: 0,
        twr: 0,
        efficiencyPct: 0,
        stutterIntensity: 0,
        diamondCount: 0,
        flareFactor: 1,
        scoreEstimate: 0,
        statusHeadline: !coreId ? "Mount an Engine Core on the Test Rig" : "Attach an Exhaust Nozzle to Complete Assembly",
        statusExplanation: regime.plainTip
      };
    }
    const core = CORE_SPECS[coreId];
    const nozzle = NOZZLE_SPECS[nozzleId];
    if (core.needsAir && pa <= 1e-3) {
      return {
        regime: regimeId,
        coreId,
        nozzleId,
        expansionRatio,
        ambientPressureAtm: pa,
        exitPressureAtm: 0,
        pressureRatio: 0,
        plumeMode: "flameout",
        isp: 0,
        thrustKn: 0,
        twr: 0,
        efficiencyPct: 0,
        stutterIntensity: 0.45,
        diamondCount: 0,
        flareFactor: 0.6,
        scoreEstimate: 10,
        statusHeadline: "FLAMEOUT \u2014 NO OXYGEN IN VACUUM!",
        statusExplanation: "Air-breathing jets need outside oxygen. Switch to the Liquid Rocket Core to fire in space!"
      };
    }
    const clampedRatio = Math.max(2, Math.min(50, expansionRatio));
    const corePressureScale = coreId === "rocket" ? 1.08 : coreId === "afterburner" ? 1 : 0.94;
    const pe = Math.max(0.02, 7.6 * corePressureScale * Math.pow(clampedRatio, -1.35));
    let plumeMode = "matched";
    let pressureMatchScore = 1;
    let stutterIntensity = 0;
    let diamondCount = 0;
    let flareFactor = 1;
    let pressureRatio = pa > 1e-3 ? pe / pa : pe / 0.04;
    if (pa <= 1e-3) {
      if (clampedRatio >= 30) {
        plumeMode = "matched";
        pressureMatchScore = 0.88 + 0.12 * Math.min(1, (clampedRatio - 30) / 16);
        flareFactor = 1.06 + (50 - clampedRatio) * 6e-3;
        diamondCount = 1;
      } else {
        plumeMode = "under_expanded";
        const deficit = (30 - clampedRatio) / 28;
        pressureMatchScore = Math.max(0.45, 0.86 - deficit * 0.42);
        flareFactor = 1.25 + deficit * 0.85;
        diamondCount = 2;
      }
    } else {
      pressureRatio = pe / pa;
      if (pressureRatio >= 0.78 && pressureRatio <= 1.28) {
        plumeMode = "matched";
        const dist = Math.abs(Math.log(pressureRatio)) / 0.25;
        pressureMatchScore = Math.max(0.86, 1 - dist * 0.14);
        flareFactor = 0.96 + (pressureRatio - 1) * 0.22;
        diamondCount = Math.abs(pressureRatio - 1) > 0.1 ? 3 : 2;
      } else if (pressureRatio < 0.78) {
        const severity = Math.min(1, (0.78 - pressureRatio) / 0.56);
        if (pressureRatio < 0.45) {
          plumeMode = "severe_over_expanded";
          stutterIntensity = Math.min(1, 0.45 + severity * 0.55);
          pressureMatchScore = Math.max(0.22, 0.56 - severity * 0.36);
          diamondCount = 7;
          flareFactor = 0.52;
        } else {
          plumeMode = "over_expanded";
          stutterIntensity = severity * 0.32;
          pressureMatchScore = Math.max(0.54, 0.85 - severity * 0.3);
          diamondCount = 5;
          flareFactor = 0.72;
        }
      } else {
        plumeMode = "under_expanded";
        const excess = Math.min(1, (pressureRatio - 1.28) / 2.2);
        pressureMatchScore = Math.max(0.48, 0.86 - excess * 0.38);
        flareFactor = 1.25 + excess * 0.85;
        diamondCount = 3;
      }
    }
    let coreFit = 1;
    let coreNote = "";
    if (regimeId === "sea_level") {
      if (coreId === "turbofan") {
        coreFit = 1;
      } else if (coreId === "afterburner") {
        coreFit = 0.84;
        coreNote = "Turbofans sip way less fuel at Sea Level!";
      } else {
        coreFit = 0.76;
        coreNote = "Rockets burn propellant fast at Sea Level\u2014try a Turbofan!";
      }
    } else if (regimeId === "high_altitude") {
      if (coreId === "afterburner") {
        coreFit = 1;
      } else if (coreId === "rocket") {
        coreFit = 0.94;
      } else {
        coreFit = 0.74;
        coreNote = "Thin air starves the wide Turbofan\u2014try Afterburner or Rocket!";
      }
    } else {
      coreFit = 1;
    }
    const nozzleInRange = clampedRatio >= nozzle.minRatio && clampedRatio <= nozzle.maxRatio ? 1 : 0.92;
    const boostMult = ispBoostActive ? 1.15 : 1;
    const airDensityThrustMult = core.needsAir && regimeId === "high_altitude" ? coreId === "turbofan" ? 0.52 : 0.86 : 1;
    const effRatio = Math.min(
      1.15,
      pressureMatchScore * (0.65 + 0.35 * coreFit) * nozzleInRange * boostMult
    );
    const isp = Math.round(core.baseIsp * effRatio);
    const thrustKn = Math.round(
      core.baseThrustKn * airDensityThrustMult * (0.55 + 0.45 * pressureMatchScore) * (1 - stutterIntensity * 0.38) * (ispBoostActive ? 1.08 : 1)
    );
    const totalMassTons = core.massTons + nozzle.massTons;
    const twr = Number((thrustKn / (totalMassTons * 9.81)).toFixed(1));
    const efficiencyPct = Math.min(100, Math.round(pressureMatchScore * coreFit * nozzleInRange * 100 * (ispBoostActive ? 1.08 : 1)));
    const scoreEstimate = Math.min(
      100,
      Math.round(
        pressureMatchScore * 64 + coreFit * 28 + nozzleInRange * 8 + (ispBoostActive ? 6 : 0) - stutterIntensity * 18
      )
    );
    let statusHeadline = "";
    let statusExplanation = "";
    if (plumeMode === "matched") {
      statusHeadline = "PRESSURE MATCHED \u2014 OPTIMAL SUPERSONIC PLUME";
      statusExplanation = coreNote || `Exit pressure (${pe.toFixed(2)} atm) matches ambient air (${pa.toFixed(2)} atm) for peak Isp!`;
    } else if (plumeMode === "severe_over_expanded") {
      statusHeadline = "SEVERE OVER-EXPANSION \u2014 BACKPRESSURE STUTTER!";
      statusExplanation = `Nozzle is way too wide for ${pa.toFixed(1)} atm air! Shockwaves slam back into the bell, cutting thrust.`;
    } else if (plumeMode === "over_expanded") {
      statusHeadline = "OVER-EXPANDED \u2014 MACH SHOCK DIAMONDS";
      statusExplanation = `Outside air (${pa.toFixed(1)} atm) pinches the plume inward. Lower the expansion ratio (\u03B5) to smooth it out!`;
    } else {
      statusHeadline = "UNDER-EXPANDED \u2014 PLUME FLARING WIDE";
      statusExplanation = `Exhaust pressure (${pe.toFixed(2)} atm) exceeds thin air (${pa.toFixed(1)} atm). Widen the nozzle (higher \u03B5) to capture lost thrust!`;
    }
    return {
      regime: regimeId,
      coreId,
      nozzleId,
      expansionRatio: clampedRatio,
      ambientPressureAtm: pa,
      exitPressureAtm: pe,
      pressureRatio,
      plumeMode,
      isp,
      thrustKn,
      twr,
      efficiencyPct,
      stutterIntensity,
      diamondCount,
      flareFactor,
      scoreEstimate: Math.max(0, scoreEstimate),
      statusHeadline,
      statusExplanation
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

  // src/audio/labAudio.ts
  var LabAudio = class {
    audio;
    bgmStarted = false;
    noiseBuffer = null;
    // Continuous engine burn synth nodes
    burnActive = false;
    noiseSource = null;
    noiseFilter = null;
    noiseGain = null;
    subOsc = null;
    subGain = null;
    stutterTimer = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.72,
        muteStorageKey: "supersonic_nozzle_lab_mute"
      });
    }
    async unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        try {
          await this.audio.load({ bgm: "assets/audio/bgm_lab.mp3" });
          this.audio.playBgm("bgm", { loop: true, volume: 0.26, fadeMs: 600 });
        } catch {
        }
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      return next;
    }
    getCtx() {
      this.audio.unlock();
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out) return null;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {
        });
      }
      return { ctx, out };
    }
    ensureNoiseBuffer(ctx) {
      if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
        return this.noiseBuffer;
      }
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.08 * white) / 1.08;
        data[i] = Math.max(-1, Math.min(1, last * 3.2 + white * 0.25));
      }
      this.noiseBuffer = buf;
      return buf;
    }
    playClick() {
      const a = this.getCtx();
      if (!a) return;
      const { ctx, out } = a;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.045);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(1e-3, now + 0.055);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.06);
    }
    playSnap() {
      const a = this.getCtx();
      if (!a) return;
      const { ctx, out } = a;
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const g1 = ctx.createGain();
      osc1.type = "sawtooth";
      osc1.frequency.setValueAtTime(220, now);
      osc1.frequency.exponentialRampToValueAtTime(92, now + 0.11);
      g1.gain.setValueAtTime(0.22, now);
      g1.gain.exponentialRampToValueAtTime(1e-3, now + 0.12);
      osc1.connect(g1).connect(out);
      osc1.start(now);
      osc1.stop(now + 0.13);
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(980, now + 0.03);
      osc2.frequency.exponentialRampToValueAtTime(1420, now + 0.09);
      g2.gain.setValueAtTime(0.12, now + 0.03);
      g2.gain.exponentialRampToValueAtTime(1e-3, now + 0.1);
      osc2.connect(g2).connect(out);
      osc2.start(now + 0.03);
      osc2.stop(now + 0.11);
    }
    playIgnite() {
      const a = this.getCtx();
      if (!a) return;
      const { ctx, out } = a;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(240, now);
      filter.frequency.exponentialRampToValueAtTime(1200, now + 0.35);
      filter.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.01, now);
      g.gain.linearRampToValueAtTime(0.42, now + 0.08);
      g.gain.exponentialRampToValueAtTime(1e-3, now + 0.45);
      src.connect(filter).connect(g).connect(out);
      src.start(now);
      src.stop(now + 0.48);
    }
    playBackpressurePop(intensity = 0.8) {
      const a = this.getCtx();
      if (!a) return;
      const { ctx, out } = a;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(140 + Math.random() * 60, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.14);
      g.gain.setValueAtTime(0.32 * intensity, now);
      g.gain.exponentialRampToValueAtTime(1e-3, now + 0.15);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.16);
    }
    playTriviaSuccess() {
      const a = this.getCtx();
      if (!a) return;
      const { ctx, out } = a;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.075);
        g.gain.setValueAtTime(0.18, now + i * 0.075);
        g.gain.exponentialRampToValueAtTime(1e-3, now + i * 0.075 + 0.24);
        osc.connect(g).connect(out);
        osc.start(now + i * 0.075);
        osc.stop(now + i * 0.075 + 0.25);
      });
    }
    playTriviaWrong() {
      const a = this.getCtx();
      if (!a) return;
      const { ctx, out } = a;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.linearRampToValueAtTime(175, now + 0.22);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(1e-3, now + 0.24);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.25);
    }
    playCertify(isGood) {
      if (isGood) {
        this.playTriviaSuccess();
      } else {
        this.playTriviaWrong();
      }
    }
    startBurn(telemetry) {
      this.stopBurn();
      if (telemetry.plumeMode === "flameout") {
        this.playBackpressurePop(0.7);
        return;
      }
      const a = this.getCtx();
      if (!a) return;
      const { ctx, out } = a;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoiseBuffer(ctx);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(420, now);
      filter.Q.value = 0.85;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.01, now);
      nGain.gain.linearRampToValueAtTime(0.32, now + 0.25);
      const sub = ctx.createOscillator();
      sub.type = "sawtooth";
      sub.frequency.setValueAtTime(telemetry.coreId === "rocket" ? 68 : 95, now);
      const subFilter = ctx.createBiquadFilter();
      subFilter.type = "lowpass";
      subFilter.frequency.setValueAtTime(180, now);
      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(0.01, now);
      sGain.gain.linearRampToValueAtTime(0.16, now + 0.25);
      src.connect(filter).connect(nGain).connect(out);
      sub.connect(subFilter).connect(sGain).connect(out);
      src.start(now);
      sub.start(now);
      this.noiseSource = src;
      this.noiseFilter = filter;
      this.noiseGain = nGain;
      this.subOsc = sub;
      this.subGain = sGain;
      this.burnActive = true;
      this.stutterTimer = 0.15;
      this.playIgnite();
    }
    updateBurn(dt, telemetry) {
      if (!this.burnActive || !this.audio.context) return;
      const now = this.audio.context.currentTime;
      if (telemetry.plumeMode === "flameout") {
        this.stopBurn();
        return;
      }
      const targetFreq = telemetry.plumeMode === "matched" ? telemetry.coreId === "rocket" ? 760 : 540 : telemetry.plumeMode === "under_expanded" ? 980 : 320;
      if (this.noiseFilter) {
        this.noiseFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);
      }
      if (this.subOsc) {
        const pitch = telemetry.coreId === "rocket" ? 62 : telemetry.coreId === "afterburner" ? 88 : 112;
        this.subOsc.frequency.setTargetAtTime(pitch, now, 0.08);
      }
      if (telemetry.stutterIntensity > 0.25) {
        this.stutterTimer -= dt;
        if (this.stutterTimer <= 0) {
          this.stutterTimer = 0.14 + Math.random() * 0.22 * (1.2 - telemetry.stutterIntensity);
          this.playBackpressurePop(telemetry.stutterIntensity);
          if (this.noiseGain) {
            this.noiseGain.gain.setValueAtTime(0.09, now);
            this.noiseGain.gain.linearRampToValueAtTime(0.32, now + 0.08);
          }
        }
      }
    }
    stopBurn() {
      this.burnActive = false;
      try {
        this.noiseSource?.stop();
        this.subOsc?.stop();
      } catch {
      }
      this.noiseSource?.disconnect();
      this.noiseFilter?.disconnect();
      this.noiseGain?.disconnect();
      this.subOsc?.disconnect();
      this.subGain?.disconnect();
      this.noiseSource = null;
      this.noiseFilter = null;
      this.noiseGain = null;
      this.subOsc = null;
      this.subGain = null;
    }
  };

  // src/scenes/TestBayScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var TestBayScene = class extends import_phaser.default.Scene {
    bgImage;
    atmosphereOverlay;
    gridGraphics;
    starGraphics;
    rigGraphics;
    airflowGraphics;
    plumeGraphics;
    dropZoneGraphics;
    rigLabelText;
    coreSprite = null;
    nozzleSprite = null;
    simTime = 0;
    currentRegime = "sea_level";
    currentCoreId = "turbofan";
    currentNozzleId = "narrow";
    currentRatio = 4.5;
    isTitlePreview = true;
    isFiring = false;
    burnProgress = 0;
    telemetry = null;
    dragHighlight = null;
    sparks = [];
    streamlines = [];
    stars = [];
    // Layout anchors (computed in layoutScene)
    rigAxisY = 360;
    coreAttachX = 280;
    nozzleAttachX = 430;
    nozzleExitX = 540;
    nozzleExitHalfH = 38;
    rigScale = 1;
    resizeHandler;
    constructor() {
      super({ key: "TestBayScene" });
    }
    preload() {
      this.load.image("test_bay", "assets/backgrounds/test_bay.png");
      for (const spec of Object.values(CORE_SPECS)) {
        this.load.image(spec.spriteKey, spec.spriteUrl);
      }
      for (const spec of Object.values(NOZZLE_SPECS)) {
        this.load.image(spec.spriteKey, spec.spriteUrl);
      }
    }
    create() {
      this.simTime = 0;
      this.sparks = [];
      this.stars = [];
      for (let i = 0; i < 95; i++) {
        this.stars.push({
          xNorm: (i * 73 + 19) % 100 / 100,
          yNorm: (i * 41 + 11) % 100 / 100,
          r: i % 5 === 0 ? 2 : 1.1,
          a: 0.35 + i % 7 * 0.09
        });
      }
      this.streamlines = [];
      for (let i = 0; i < 16; i++) {
        this.streamlines.push({
          x: i / 16 * 260,
          yOffset: (i % 7 - 3) * 22,
          speed: 190 + i % 4 * 55,
          length: 34 + i % 3 * 18
        });
      }
      this.bgImage = this.add.image(0, 0, "test_bay").setOrigin(0.5, 0.5).setDepth(0);
      this.atmosphereOverlay = this.add.rectangle(0, 0, 1280, 720, 727598, 0.32).setOrigin(0, 0).setDepth(1);
      this.starGraphics = this.add.graphics().setDepth(2);
      this.gridGraphics = this.add.graphics().setDepth(3);
      this.rigGraphics = this.add.graphics().setDepth(4);
      this.airflowGraphics = this.add.graphics().setDepth(5);
      this.plumeGraphics = this.add.graphics().setDepth(7).setBlendMode(import_phaser.default.BlendModes.ADD);
      this.dropZoneGraphics = this.add.graphics().setDepth(12);
      this.rigLabelText = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#38E8FF"
      }).setOrigin(0.5, 0.5).setDepth(13).setAlpha(0.85);
      this.layoutScene();
      this.rebuildEngineSprites();
      this.resizeHandler = () => {
        this.layoutScene();
        this.rebuildEngineSprites();
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
    }
    setTitlePreview(active) {
      this.isTitlePreview = active;
    }
    syncSimulationState(params) {
      const partsChanged = this.currentCoreId !== params.coreId || this.currentNozzleId !== params.nozzleId;
      this.currentRegime = params.regime;
      this.currentCoreId = params.coreId;
      this.currentNozzleId = params.nozzleId;
      this.currentRatio = params.expansionRatio;
      this.isFiring = params.isFiring;
      this.burnProgress = params.burnProgress;
      this.telemetry = params.telemetry;
      if (partsChanged && this.scene.isActive()) {
        this.rebuildEngineSprites();
      } else if (this.scene.isActive()) {
        this.updateNozzleFlareScale();
      }
    }
    setDragHighlight(kind) {
      this.dragHighlight = kind;
    }
    getRigDropBounds() {
      const w = this.scale.width;
      const h = this.scale.height;
      return {
        x: w * 0.06,
        y: h * 0.14,
        w: w * 0.88,
        h: h * 0.62
      };
    }
    stepSimulation(dt) {
      this.simTime += dt;
      this.updateEffects(dt);
      this.drawDynamicLayers();
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
    }
    layoutScene() {
      const w = this.scale.width;
      const h = this.scale.height;
      const isPortrait = h > w * 1.1;
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      this.atmosphereOverlay.setSize(w, h);
      this.rigAxisY = isPortrait ? h * 0.41 : h * 0.46;
      this.rigScale = import_phaser.default.Math.Clamp(Math.min(w / 1180, h / 680), 0.44, 1.15);
      this.coreAttachX = isPortrait ? w * 0.24 : w * 0.24;
      this.nozzleAttachX = this.coreAttachX + 205 * this.rigScale;
    }
    rebuildEngineSprites() {
      if (this.coreSprite) {
        this.coreSprite.destroy();
        this.coreSprite = null;
      }
      if (this.nozzleSprite) {
        this.nozzleSprite.destroy();
        this.nozzleSprite = null;
      }
      const coreDisplayW = 240 * this.rigScale;
      if (this.currentCoreId) {
        const spec = CORE_SPECS[this.currentCoreId];
        const tex = this.textures.get(spec.spriteKey).getSourceImage();
        const scale = coreDisplayW / (tex.width || 512);
        const originX = spec.attachRightNorm;
        this.coreSprite = this.add.image(this.nozzleAttachX, this.rigAxisY, spec.spriteKey).setFlipX(spec.flipX).setOrigin(originX, spec.centerYNorm).setScale(scale).setDepth(8);
      }
      if (this.currentNozzleId) {
        const nSpec = NOZZLE_SPECS[this.currentNozzleId];
        this.nozzleSprite = this.add.image(this.nozzleAttachX - 4 * this.rigScale, this.rigAxisY, nSpec.spriteKey).setOrigin(nSpec.attachLeftNorm, nSpec.centerYNorm).setDepth(9);
        this.updateNozzleFlareScale();
      } else {
        this.nozzleExitX = this.nozzleAttachX + 20 * this.rigScale;
        this.nozzleExitHalfH = 24 * this.rigScale;
      }
    }
    updateNozzleFlareScale() {
      if (!this.nozzleSprite || !this.currentNozzleId) return;
      const nSpec = NOZZLE_SPECS[this.currentNozzleId];
      const tex = this.textures.get(nSpec.spriteKey).getSourceImage();
      const texW = tex.width || 256;
      const targetNozzleW = this.currentNozzleId === "vacuum" ? 235 * this.rigScale : this.currentNozzleId === "medium" ? 148 * this.rigScale : 122 * this.rigScale;
      const baseScale = targetNozzleW / texW;
      const ratioNorm = import_phaser.default.Math.Clamp((this.currentRatio - nSpec.defaultRatio) / 36, -0.32, 0.42);
      const scaleX = baseScale * (1 + ratioNorm * 0.25);
      const scaleY = baseScale * (1 + ratioNorm * 0.55);
      this.nozzleSprite.setScale(scaleX, scaleY);
      this.nozzleSprite.setPosition(this.nozzleAttachX - 4 * this.rigScale, this.rigAxisY);
      const spanNorm = nSpec.exitRightNorm - nSpec.attachLeftNorm;
      this.nozzleExitX = this.nozzleSprite.x + texW * spanNorm * scaleX;
      this.nozzleExitHalfH = (this.currentNozzleId === "vacuum" ? 58 : this.currentNozzleId === "medium" ? 38 : 26) * this.rigScale * (1 + ratioNorm * 0.48);
    }
    updateEffects(dt) {
      const activePlume = this.isTitlePreview || this.isFiring;
      const mode = this.isTitlePreview ? "over_expanded" : this.telemetry?.plumeMode ?? "idle";
      const stutter = this.isTitlePreview ? 0 : this.telemetry?.stutterIntensity ?? 0;
      const needsAir = this.currentCoreId ? CORE_SPECS[this.currentCoreId].needsAir : true;
      const pa = REGIME_SPECS[this.currentRegime].ambientPressureAtm;
      const airSpeedMult = activePlume ? 2.4 : 0.75;
      if (needsAir && pa > 0.01) {
        for (const s of this.streamlines) {
          s.x += s.speed * airSpeedMult * dt;
          if (s.x > 260) {
            s.x -= 260;
          }
        }
      }
      if (activePlume && mode !== "flameout" && this.currentCoreId && this.currentNozzleId) {
        const spawnCount = stutter > 0.3 ? 5 : 2;
        const coreSpec = CORE_SPECS[this.currentCoreId];
        for (let i = 0; i < spawnCount; i++) {
          if (this.sparks.length < 90) {
            const speed = (480 + Math.random() * 440) * this.rigScale;
            const spread = mode === "under_expanded" ? 130 : mode === "severe_over_expanded" ? 160 : 40;
            this.sparks.push({
              x: this.nozzleExitX + Math.random() * 14,
              y: this.rigAxisY + (Math.random() - 0.5) * this.nozzleExitHalfH * 1.1,
              vx: speed,
              vy: (Math.random() - 0.5) * spread * this.rigScale,
              life: 0,
              maxLife: 0.25 + Math.random() * 0.32,
              size: 1.8 + Math.random() * 2.4,
              color: stutter > 0.4 && i % 2 === 0 ? 16734830 : coreSpec.coreColor
            });
          }
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const p = this.sparks[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life >= p.maxLife) {
          this.sparks.splice(i, 1);
        }
      }
      if (this.isFiring && stutter > 0.25) {
        const shakeAmt = stutter * 7 * this.rigScale;
        const jx = (Math.random() - 0.5) * shakeAmt;
        const jy = (Math.random() - 0.5) * shakeAmt;
        if (this.coreSprite) {
          this.coreSprite.setPosition(this.nozzleAttachX + jx, this.rigAxisY + jy);
        }
        if (this.nozzleSprite) {
          this.nozzleSprite.setPosition(
            this.nozzleAttachX - 4 * this.rigScale + jx * 1.3,
            this.rigAxisY + jy * 1.3
          );
        }
        this.cameras.main.setScroll(jx * 0.7, jy * 0.7);
      } else if (this.isFiring && mode !== "flameout") {
        const hum = Math.sin(this.simTime * 55) * 1.2 * this.rigScale;
        if (this.coreSprite) {
          this.coreSprite.setPosition(this.nozzleAttachX, this.rigAxisY + hum * 0.5);
        }
        if (this.nozzleSprite) {
          this.nozzleSprite.setPosition(this.nozzleAttachX - 4 * this.rigScale, this.rigAxisY + hum * 0.5);
        }
        this.cameras.main.setScroll(0, 0);
      } else {
        if (this.coreSprite) {
          this.coreSprite.setPosition(this.nozzleAttachX, this.rigAxisY);
        }
        if (this.nozzleSprite) {
          this.nozzleSprite.setPosition(this.nozzleAttachX - 4 * this.rigScale, this.rigAxisY);
        }
        this.cameras.main.setScroll(0, 0);
      }
    }
    drawDynamicLayers() {
      const w = this.scale.width;
      const h = this.scale.height;
      const regime = REGIME_SPECS[this.currentRegime];
      const overlayAlpha = this.currentRegime === "vacuum" ? 0.68 : this.currentRegime === "high_altitude" ? 0.45 : 0.25;
      this.atmosphereOverlay.setFillStyle(regime.skyTint, overlayAlpha);
      this.starGraphics.clear();
      if (this.currentRegime === "vacuum" || this.currentRegime === "high_altitude") {
        const starMult = this.currentRegime === "vacuum" ? 1 : 0.42;
        for (const st of this.stars) {
          const twinkle = 0.75 + 0.25 * Math.sin(this.simTime * 2.2 + st.xNorm * 20);
          this.starGraphics.fillStyle(14087423, st.a * starMult * twinkle);
          this.starGraphics.fillCircle(st.xNorm * w, st.yNorm * h * 0.78, st.r);
        }
      }
      this.gridGraphics.clear();
      const gridStep = Math.round(48 * Math.max(0.75, this.rigScale));
      this.gridGraphics.lineStyle(1, 3729663, 0.075);
      for (let x = 0; x < w; x += gridStep) {
        this.gridGraphics.lineBetween(x, 0, x, h);
      }
      for (let y = 0; y < h; y += gridStep) {
        this.gridGraphics.lineBetween(0, y, w, y);
      }
      this.gridGraphics.lineStyle(1.2, 3729663, 0.26);
      for (let x = 20; x < w - 20; x += 26) {
        this.gridGraphics.lineBetween(x, this.rigAxisY, x + 14, this.rigAxisY);
      }
      this.rigGraphics.clear();
      const mountTopY = this.rigAxisY - 120 * this.rigScale;
      const clampX = this.nozzleAttachX - 115 * this.rigScale;
      this.rigGraphics.fillStyle(1253944, 0.95);
      this.rigGraphics.lineStyle(1.5, 3729663, 0.55);
      this.rigGraphics.fillRect(clampX - 18 * this.rigScale, mountTopY, 36 * this.rigScale, 95 * this.rigScale);
      this.rigGraphics.strokeRect(clampX - 18 * this.rigScale, mountTopY, 36 * this.rigScale, 95 * this.rigScale);
      this.rigGraphics.fillRect(0, mountTopY - 16 * this.rigScale, clampX + 85 * this.rigScale, 16 * this.rigScale);
      this.rigGraphics.strokeRect(0, mountTopY - 16 * this.rigScale, clampX + 85 * this.rigScale, 16 * this.rigScale);
      this.airflowGraphics.clear();
      const needsAir = this.currentCoreId ? CORE_SPECS[this.currentCoreId].needsAir : false;
      if (needsAir && regime.ambientPressureAtm > 0.01 && this.currentCoreId) {
        const intakeX = this.nozzleAttachX - 220 * this.rigScale;
        const alpha = (this.isFiring ? 0.52 : 0.22) * Math.min(1, regime.ambientPressureAtm + 0.3);
        this.airflowGraphics.lineStyle(1.6, 3729663, alpha);
        for (const s of this.streamlines) {
          const sx = intakeX - (260 - s.x) * this.rigScale;
          const progress = s.x / 260;
          const sy = this.rigAxisY + s.yOffset * this.rigScale * (1 - progress * 0.45);
          this.airflowGraphics.lineBetween(sx, sy, sx + s.length * this.rigScale, sy);
        }
      }
      this.dropZoneGraphics.clear();
      if (this.dragHighlight) {
        const pulse = 0.55 + 0.35 * Math.sin(this.simTime * 7);
        const isCore = this.dragHighlight === "core";
        const zx = isCore ? this.nozzleAttachX - 230 * this.rigScale : this.nozzleAttachX - 10 * this.rigScale;
        const zw = isCore ? 230 * this.rigScale : 190 * this.rigScale;
        const zh = 150 * this.rigScale;
        this.dropZoneGraphics.fillStyle(3729663, 0.14 * pulse);
        this.dropZoneGraphics.lineStyle(2.5, 3729663, pulse);
        this.dropZoneGraphics.fillRoundedRect(zx, this.rigAxisY - zh / 2, zw, zh, 12);
        this.dropZoneGraphics.strokeRoundedRect(zx, this.rigAxisY - zh / 2, zw, zh, 12);
        this.rigLabelText.setText(isCore ? "DROP ENGINE CORE HERE" : "DROP NOZZLE HERE").setPosition(zx + zw / 2, this.rigAxisY - zh / 2 - 16).setVisible(true);
      } else if (!this.currentCoreId || !this.currentNozzleId) {
        const zx = !this.currentCoreId ? this.nozzleAttachX - 220 * this.rigScale : this.nozzleAttachX;
        const zw = !this.currentCoreId ? 210 * this.rigScale : 165 * this.rigScale;
        const zh = 120 * this.rigScale;
        this.dropZoneGraphics.lineStyle(1.8, 3729663, 0.4);
        this.dropZoneGraphics.strokeRoundedRect(zx, this.rigAxisY - zh / 2, zw, zh, 10);
        this.rigLabelText.setText(!this.currentCoreId ? "ENGINE CORE BAY" : "NOZZLE FLANGE").setPosition(zx + zw / 2, this.rigAxisY).setVisible(true);
      } else {
        this.rigLabelText.setVisible(false);
      }
      this.plumeGraphics.clear();
      if ((this.isTitlePreview || this.isFiring) && this.currentCoreId && this.currentNozzleId) {
        this.drawSupersonicPlume();
      }
    }
    drawSupersonicPlume() {
      const core = CORE_SPECS[this.currentCoreId];
      const mode = this.isTitlePreview ? "over_expanded" : this.telemetry?.plumeMode ?? "matched";
      const flare = this.isTitlePreview ? 0.78 : this.telemetry?.flareFactor ?? 1;
      const stutter = this.isTitlePreview ? 0 : this.telemetry?.stutterIntensity ?? 0;
      const diamondCount = this.isTitlePreview ? 5 : this.telemetry?.diamondCount ?? 3;
      const startX = this.nozzleExitX - 4 * this.rigScale;
      const y0 = this.rigAxisY;
      const baseHalfH = Math.max(16 * this.rigScale, this.nozzleExitHalfH * 0.88);
      const availableW = Math.max(180, this.scale.width - startX - 18);
      if (mode === "flameout") {
        const puffR = (28 + Math.sin(this.simTime * 14) * 8) * this.rigScale;
        this.plumeGraphics.fillStyle(5601177, 0.35);
        this.plumeGraphics.fillCircle(startX + 26 * this.rigScale, y0, puffR);
        this.plumeGraphics.fillStyle(16734830, 0.28 + 0.15 * Math.sin(this.simTime * 22));
        this.plumeGraphics.fillCircle(startX + 8 * this.rigScale, y0, puffR * 0.55);
        return;
      }
      const sputterWave = stutter > 0.25 ? 0.62 + 0.38 * Math.sin(this.simTime * 42) * Math.cos(this.simTime * 19) : 1;
      const rampIn = this.isTitlePreview ? 1 : Math.min(1, this.burnProgress * 5.5 + 0.2);
      const plumeLen = availableW * (mode === "matched" ? 0.92 : mode === "under_expanded" ? 0.78 : 0.74) * rampIn * (0.92 + 0.08 * sputterWave);
      const segments = 28;
      const upperOuter = [];
      const lowerOuter = [];
      const upperInner = [];
      const lowerInner = [];
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const x = startX + t * plumeLen;
        let halfH = baseHalfH;
        const tailTaper = Math.pow(Math.max(0, 1 - Math.max(0, (t - 0.72) / 0.28)), 0.7);
        if (mode === "matched") {
          halfH = baseHalfH * (1 - t * 0.26 + 0.04 * Math.sin(t * 14 - this.simTime * 26)) * tailTaper;
        } else if (mode === "under_expanded") {
          const balloon = 1 + (flare - 1) * Math.sin(Math.min(1, t * 2.1) * Math.PI * 0.55);
          halfH = baseHalfH * balloon * (1 - t * 0.16) * tailTaper;
        } else {
          const pinch = Math.abs(Math.cos(t * Math.PI * diamondCount));
          const envelope = 0.54 + 0.46 * pinch;
          halfH = baseHalfH * flare * envelope * (1 - t * 0.2) * tailTaper;
        }
        const jitter = stutter > 0.25 ? Math.sin(this.simTime * 55 + i * 1.4) * stutter * 10 * this.rigScale : 0;
        upperOuter.push({ x, y: y0 - halfH + jitter });
        lowerOuter.push({ x, y: y0 + halfH + jitter });
        upperInner.push({ x, y: y0 - halfH * 0.52 + jitter * 0.6 });
        lowerInner.push({ x, y: y0 + halfH * 0.52 + jitter * 0.6 });
      }
      const outerColor = mode === "severe_over_expanded" ? 16734789 : this.currentRegime === "vacuum" ? 11037695 : core.plumeColor;
      this.fillPlumePolygon(upperOuter, lowerOuter, outerColor, 0.28 * sputterWave);
      this.fillPlumePolygon(upperOuter, lowerOuter, 16751931, 0.22 * sputterWave);
      this.fillPlumePolygon(upperInner, lowerInner, core.coreColor, 0.62 * sputterWave);
      if (diamondCount > 0) {
        const cellLen = plumeLen / (diamondCount + 0.6);
        const isStrongDiamonds = mode === "over_expanded" || mode === "severe_over_expanded";
        const diamondAlpha = isStrongDiamonds ? 0.92 : 0.42;
        for (let d = 0; d < diamondCount; d++) {
          const cx = startX + (d + 0.55) * cellLen;
          const fade = Math.max(0.2, 1 - d / (diamondCount + 0.8));
          const pulse = 0.9 + 0.1 * Math.sin(this.simTime * 34 - d * 1.3);
          const rx = cellLen * (isStrongDiamonds ? 0.38 : 0.28) * pulse;
          const ry = baseHalfH * (isStrongDiamonds ? 0.44 : 0.24) * fade * pulse;
          this.plumeGraphics.fillStyle(
            this.currentCoreId === "rocket" ? 13802495 : 16757575,
            diamondAlpha * 0.55 * fade * sputterWave
          );
          this.drawDiamond(cx, y0, rx * 1.25, ry * 1.25);
          this.plumeGraphics.fillStyle(16777215, diamondAlpha * fade * sputterWave);
          this.drawDiamond(cx, y0, rx * 0.72, ry * 0.58);
        }
      }
      if (stutter > 0.3) {
        const ringPhase = this.simTime * 4.5 % 1;
        const rx = startX + (1 - ringPhase) * 95 * this.rigScale;
        this.plumeGraphics.lineStyle(3, 16734830, (1 - ringPhase) * 0.85);
        this.plumeGraphics.strokeEllipse(
          rx,
          y0,
          18 * this.rigScale,
          baseHalfH * (1.25 + ringPhase * 0.6)
        );
      }
      for (const p of this.sparks) {
        const a = 1 - p.life / p.maxLife;
        this.plumeGraphics.fillStyle(p.color, a * 0.85);
        this.plumeGraphics.fillCircle(p.x, p.y, p.size);
      }
    }
    fillPlumePolygon(upper, lower, color, alpha) {
      this.plumeGraphics.fillStyle(color, alpha);
      this.plumeGraphics.beginPath();
      this.plumeGraphics.moveTo(upper[0].x, upper[0].y);
      for (let i = 1; i < upper.length; i++) {
        this.plumeGraphics.lineTo(upper[i].x, upper[i].y);
      }
      for (let i = lower.length - 1; i >= 0; i--) {
        this.plumeGraphics.lineTo(lower[i].x, lower[i].y);
      }
      this.plumeGraphics.closePath();
      this.plumeGraphics.fillPath();
    }
    drawDiamond(cx, cy, rx, ry) {
      this.plumeGraphics.beginPath();
      this.plumeGraphics.moveTo(cx - rx, cy);
      this.plumeGraphics.lineTo(cx, cy - ry);
      this.plumeGraphics.lineTo(cx + rx, cy);
      this.plumeGraphics.lineTo(cx, cy + ry);
      this.plumeGraphics.closePath();
      this.plumeGraphics.fillPath();
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    cb;
    titleOverlay = document.getElementById("title-overlay");
    btnStartLab = document.getElementById("btn-start-lab");
    uiRoot = document.getElementById("ui-root");
    regimeTabsEl = document.getElementById("regime-tabs");
    coreCardsEl = document.getElementById("core-cards");
    nozzleCardsEl = document.getElementById("nozzle-cards");
    valPressure = document.getElementById("val-pressure");
    valIsp = document.getElementById("val-isp");
    valTwr = document.getElementById("val-twr");
    valEff = document.getElementById("val-eff");
    valScore = document.getElementById("val-score");
    boostBadge = document.getElementById("boost-badge");
    plumeStatusPill = document.getElementById("plume-status-pill");
    tutorialBanner = document.getElementById("tutorial-banner");
    tutStepTag = document.getElementById("tut-step-tag");
    tutTitle = document.getElementById("tut-title");
    tutBody = document.getElementById("tut-body");
    btnSkipTutorial = document.getElementById("btn-skip-tutorial");
    expansionSlider = document.getElementById("expansion-slider");
    valRatio = document.getElementById("val-ratio");
    sliderTargetHint = document.getElementById("slider-target-hint");
    btnIgnite = document.getElementById("btn-ignite");
    btnTrivia = document.getElementById("btn-trivia");
    btnGlossary = document.getElementById("btn-glossary");
    btnMute = document.getElementById("btn-mute");
    dragGhost = document.getElementById("drag-ghost");
    dragGhostImg = document.getElementById("drag-ghost-img");
    dragGhostLabel = document.getElementById("drag-ghost-label");
    modalBackdrop = document.getElementById("modal-backdrop");
    modalContent = document.getElementById("modal-content");
    activeDrag = null;
    modalOpen = false;
    isTouch = false;
    constructor(callbacks) {
      this.cb = callbacks;
      this.isTouch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.buildStaticCards();
      this.bindEvents();
    }
    isModalOpen() {
      return this.modalOpen;
    }
    buildStaticCards() {
      const hintText = this.isTouch ? "Tap or drag" : "Drag or click";
      const coreHint = document.getElementById("wb-core-hint");
      const nozzleHint = document.getElementById("wb-nozzle-hint");
      if (coreHint) coreHint.textContent = hintText;
      if (nozzleHint) nozzleHint.textContent = hintText;
      this.coreCardsEl.innerHTML = "";
      for (const id of CORE_ORDER) {
        const spec = CORE_SPECS[id];
        const card = document.createElement("div");
        card.className = "part-card";
        card.dataset.partKind = "core";
        card.dataset.partId = id;
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        card.innerHTML = `
        <img class="part-thumb ${spec.flipX ? "flip-x" : ""}" src="${spec.spriteUrl}" alt="${spec.shortName}" />
        <div class="part-name">${spec.shortName}</div>
        <div class="part-meta">${spec.needsAir ? `Bypass ${spec.bypassRatio}` : "Space \u2022 LOX"}</div>
      `;
        this.attachPartDragAndClick(card, "core", id, spec.spriteUrl, spec.shortName, spec.flipX);
        this.coreCardsEl.appendChild(card);
      }
      this.nozzleCardsEl.innerHTML = "";
      for (const id of NOZZLE_ORDER) {
        const spec = NOZZLE_SPECS[id];
        const card = document.createElement("div");
        card.className = "part-card";
        card.dataset.partKind = "nozzle";
        card.dataset.partId = id;
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        card.innerHTML = `
        <img class="part-thumb" src="${spec.spriteUrl}" alt="${spec.shortName}" />
        <div class="part-name">${spec.shortName}</div>
        <div class="part-meta">&epsilon; ${spec.defaultRatio}:1</div>
      `;
        this.attachPartDragAndClick(card, "nozzle", id, spec.spriteUrl, spec.shortName, false);
        this.nozzleCardsEl.appendChild(card);
      }
    }
    attachPartDragAndClick(el, kind, id, imgUrl, label, flipX) {
      el.addEventListener("pointerdown", (ev) => {
        if (ev.button !== 0 && ev.pointerType === "mouse") return;
        ev.preventDefault();
        this.activeDrag = {
          kind,
          id,
          startX: ev.clientX,
          startY: ev.clientY,
          moved: false
        };
        this.dragGhostImg.src = imgUrl;
        this.dragGhostImg.style.transform = flipX ? "scaleX(-1)" : "none";
        this.dragGhostLabel.textContent = label;
      });
      el.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          if (kind === "core") this.cb.onMountCore(id);
          else this.cb.onMountNozzle(id);
        }
      });
    }
    bindEvents() {
      this.btnStartLab.addEventListener("click", () => {
        this.cb.onStartLab();
      });
      this.expansionSlider.addEventListener("input", () => {
        const val = parseFloat(this.expansionSlider.value);
        this.cb.onSetRatio(val);
      });
      this.btnIgnite.addEventListener("click", () => {
        this.cb.onIgniteToggle();
      });
      this.btnSkipTutorial.addEventListener("click", () => {
        this.cb.playClick();
        this.cb.onSkipTutorial();
      });
      this.btnTrivia.addEventListener("click", () => {
        this.cb.playClick();
        this.cb.onOpenTrivia();
      });
      this.btnGlossary.addEventListener("click", () => {
        this.cb.playClick();
        this.showGlossaryModal();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.btnMute.textContent = muted ? "Muted" : "SFX On";
      });
      window.addEventListener("pointermove", (ev) => {
        if (!this.activeDrag) return;
        const dx = ev.clientX - this.activeDrag.startX;
        const dy = ev.clientY - this.activeDrag.startY;
        if (!this.activeDrag.moved && Math.hypot(dx, dy) > 10) {
          this.activeDrag.moved = true;
          this.dragGhost.classList.remove("hidden");
          this.cb.onDragState(this.activeDrag.kind);
        }
        if (this.activeDrag.moved) {
          this.dragGhost.style.left = `${ev.clientX}px`;
          this.dragGhost.style.top = `${ev.clientY}px`;
        }
      });
      window.addEventListener("pointerup", (ev) => {
        if (!this.activeDrag) return;
        const drag = this.activeDrag;
        this.activeDrag = null;
        this.dragGhost.classList.add("hidden");
        this.cb.onDragState(null);
        let shouldMount = !drag.moved;
        if (drag.moved) {
          const bounds = this.cb.getRigDropBounds();
          if (!bounds || ev.clientX >= bounds.x && ev.clientX <= bounds.x + bounds.w && ev.clientY >= bounds.y && ev.clientY <= bounds.y + bounds.h) {
            shouldMount = true;
          }
        }
        if (shouldMount) {
          if (drag.kind === "core") this.cb.onMountCore(drag.id);
          else this.cb.onMountNozzle(drag.id);
        }
      });
      window.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape" && this.modalOpen) {
          this.closeModal();
        }
      });
    }
    syncMuteLabel(muted) {
      this.btnMute.textContent = muted ? "Muted" : "SFX On";
    }
    render(state) {
      if (state.screen === "title") {
        this.titleOverlay.classList.remove("hidden");
        this.uiRoot.classList.add("hidden");
        return;
      }
      this.titleOverlay.classList.add("hidden");
      this.uiRoot.classList.remove("hidden");
      this.regimeTabsEl.innerHTML = "";
      for (const rid of REGIME_ORDER) {
        const spec = REGIME_SPECS[rid];
        const unlocked = state.unlockedRegimes.includes(rid);
        const best = state.bestScores[rid] || 0;
        const btn = document.createElement("button");
        btn.className = `regime-tab ${state.regime === rid ? "active" : ""} ${unlocked ? "" : "locked"}`;
        const badge = best >= 85 ? "\u2605" : best >= 65 ? "\u25C6" : unlocked ? "" : "\u{1F512}";
        btn.innerHTML = `<span>${spec.shortName}</span>${badge ? `<span class="regime-star">${badge}</span>` : ""}`;
        btn.title = unlocked ? `${spec.name} (${spec.altitudeLabel})` : "Certify previous altitude to unlock";
        btn.addEventListener("click", () => {
          if (!unlocked) return;
          this.cb.playClick();
          this.cb.onSelectRegime(rid);
        });
        this.regimeTabsEl.appendChild(btn);
      }
      const t = state.telemetry;
      this.valPressure.textContent = `${t.ambientPressureAtm.toFixed(2)} atm`;
      this.valIsp.textContent = t.isp > 0 ? `${t.isp} s` : "\u2014";
      this.valTwr.textContent = t.twr > 0 ? `${t.twr.toFixed(1)}` : "\u2014";
      this.valEff.textContent = t.efficiencyPct > 0 ? `${t.efficiencyPct}%` : "\u2014";
      this.valScore.textContent = `${state.score}`;
      this.valEff.className = `gauge-value ${t.efficiencyPct >= 82 ? "good" : t.efficiencyPct >= 55 ? "warn" : t.efficiencyPct > 0 ? "bad" : ""}`;
      this.valIsp.className = `gauge-value ${state.ispBoostActive ? "good" : ""}`;
      if (state.ispBoostActive) {
        this.boostBadge.classList.remove("hidden");
      } else {
        this.boostBadge.classList.add("hidden");
      }
      if (state.isFiring) {
        const pct = Math.round(state.burnProgress * 100);
        this.plumeStatusPill.textContent = `${t.statusHeadline} \u2022 ${pct}%`;
      } else {
        this.plumeStatusPill.textContent = t.statusHeadline;
      }
      this.plumeStatusPill.className = t.plumeMode === "matched" ? "matched" : t.plumeMode === "severe_over_expanded" || t.plumeMode === "flameout" ? "danger" : t.plumeMode === "over_expanded" || t.plumeMode === "under_expanded" ? "warn" : "";
      const activeTut = state.tutorialStep >= 0 && state.tutorialStep < TUTORIAL_STEPS.length ? TUTORIAL_STEPS[state.tutorialStep] : null;
      if (activeTut) {
        this.tutorialBanner.classList.remove("hidden");
        this.tutStepTag.textContent = `TUTORIAL STEP ${activeTut.stepNumber} OF ${TUTORIAL_STEPS.length}`;
        this.tutTitle.textContent = activeTut.title;
        this.tutBody.textContent = activeTut.body;
      } else {
        this.tutorialBanner.classList.add("hidden");
      }
      this.coreCardsEl.querySelectorAll(".part-card").forEach((el) => {
        const id = el.dataset.partId;
        el.classList.toggle("selected", state.coreId === id);
        el.classList.toggle("tutorial-pulse", activeTut?.highlightTarget === "core" && id === "turbofan");
      });
      this.nozzleCardsEl.querySelectorAll(".part-card").forEach((el) => {
        const id = el.dataset.partId;
        el.classList.toggle("selected", state.nozzleId === id);
        el.classList.toggle("tutorial-pulse", activeTut?.highlightTarget === "nozzle" && id === "narrow");
      });
      if (document.activeElement !== this.expansionSlider) {
        this.expansionSlider.value = String(state.expansionRatio);
      }
      this.valRatio.textContent = `${state.expansionRatio.toFixed(1)} : 1`;
      const regSpec = REGIME_SPECS[state.regime];
      this.sliderTargetHint.textContent = `Target: ~${regSpec.idealRatioCenter}:1`;
      const readyToFire = Boolean(state.coreId && state.nozzleId);
      this.btnIgnite.disabled = !readyToFire;
      this.btnIgnite.classList.toggle("firing", state.isFiring);
      this.btnIgnite.classList.toggle(
        "tutorial-pulse",
        activeTut?.highlightTarget === "ignite" && readyToFire && !state.isFiring
      );
      this.btnIgnite.textContent = state.isFiring ? "Abort Burn" : "Ignite Test";
    }
    showConceptModal(card, onClose) {
      this.modalOpen = true;
      this.modalBackdrop.classList.remove("hidden");
      this.modalContent.innerHTML = `
      <div class="modal-kicker">${card.kicker}</div>
      <h2 class="modal-title">${card.title}</h2>
      <p class="modal-body">${card.body}</p>
      <div class="modal-callout"><strong>In Plain English:</strong> ${card.plainExample}</div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="btn-primary">Got It!</button>
      </div>
    `;
      document.getElementById("modal-ok-btn")?.addEventListener("click", () => {
        this.cb.playClick();
        this.closeModal();
        onClose?.();
      });
    }
    showTriviaModal(q) {
      this.modalOpen = true;
      this.modalBackdrop.classList.remove("hidden");
      const optionsHtml = q.options.map(
        (opt, idx) => `<button class="trivia-opt" data-idx="${idx}">${String.fromCharCode(65 + idx)}. ${opt}</button>`
      ).join("");
      this.modalContent.innerHTML = `
      <div class="modal-kicker">ENGINEERING TRIVIA \u2022 +15% ISP BOOST</div>
      <h2 class="modal-title">${q.topic}</h2>
      <p class="modal-body">${q.question}</p>
      <div class="trivia-options" id="trivia-opts">${optionsHtml}</div>
      <div id="trivia-feedback" class="modal-callout hidden"></div>
      <div class="modal-actions">
        <button id="trivia-close-btn" class="btn-secondary">Close</button>
      </div>
    `;
      const opts = this.modalContent.querySelectorAll(".trivia-opt");
      const fb = document.getElementById("trivia-feedback");
      const closeBtn = document.getElementById("trivia-close-btn");
      opts.forEach((btn) => {
        btn.addEventListener("click", () => {
          const chosen = Number(btn.dataset.idx);
          const correct = chosen === q.correctIndex;
          opts.forEach((b, i) => {
            b.disabled = true;
            if (i === q.correctIndex) b.classList.add("correct");
            else if (i === chosen && !correct) b.classList.add("wrong");
          });
          fb.classList.remove("hidden");
          fb.innerHTML = correct ? `<strong>+15% Isp Boost Activated!</strong> ${q.explanation}` : `<strong>Good try!</strong> ${q.explanation}`;
          closeBtn.textContent = "Continue to Lab";
          closeBtn.className = "btn-primary";
          this.cb.onTriviaAnswered(correct);
        });
      });
      closeBtn.addEventListener("click", () => {
        this.cb.playClick();
        this.closeModal();
      });
    }
    showResultsModal(result, onNextRegime) {
      this.modalOpen = true;
      this.modalBackdrop.classList.remove("hidden");
      const regName = REGIME_SPECS[result.regimeId].name;
      const gradeColor = result.grade === "GOLD" ? "#34F5A4" : result.grade === "SILVER" ? "#38E8FF" : result.grade === "BRONZE" ? "#FFB347" : "#FF5A6E";
      const nextBtnHtml = result.unlockedNextRegime ? `<button id="res-next-btn" class="btn-primary">Advance to ${REGIME_SPECS[result.unlockedNextRegime].shortName}</button>` : "";
      this.modalContent.innerHTML = `
      <div class="modal-kicker">STATIC TEST FIRING COMPLETE \u2022 ${regName}</div>
      <h2 class="modal-title" style="color:${gradeColor}">${result.grade} CERTIFICATION \u2014 ${result.score}/100</h2>
      <p class="modal-body">${result.feedback}</p>
      <div class="results-grid">
        <div class="result-stat">
          <div class="gauge-label">Specific Impulse</div>
          <div class="gauge-value">${result.isp} s</div>
        </div>
        <div class="result-stat">
          <div class="gauge-label">Thrust-to-Weight</div>
          <div class="gauge-value">${result.twr.toFixed(1)}</div>
        </div>
        <div class="result-stat">
          <div class="gauge-label">Nozzle Efficiency</div>
          <div class="gauge-value">${result.efficiencyPct}%</div>
        </div>
        <div class="result-stat">
          <div class="gauge-label">Plume Status</div>
          <div class="gauge-value" style="font-size:12px">${result.plumeMode.replace(/_/g, " ").toUpperCase()}</div>
        </div>
      </div>
      <div class="modal-actions">
        <button id="res-trivia-btn" class="btn-secondary">Trivia Boost (+15% Isp)</button>
        <button id="res-retry-btn" class="btn-secondary">Tune &amp; Retest</button>
        ${nextBtnHtml}
      </div>
    `;
      document.getElementById("res-retry-btn")?.addEventListener("click", () => {
        this.cb.playClick();
        this.closeModal();
      });
      document.getElementById("res-trivia-btn")?.addEventListener("click", () => {
        this.cb.playClick();
        this.closeModal();
        this.cb.onOpenTrivia();
      });
      document.getElementById("res-next-btn")?.addEventListener("click", () => {
        this.cb.playClick();
        this.closeModal();
        if (result.unlockedNextRegime) {
          onNextRegime?.(result.unlockedNextRegime);
        }
      });
    }
    showGlossaryModal() {
      this.modalOpen = true;
      this.modalBackdrop.classList.remove("hidden");
      const listHtml = GLOSSARY_ITEMS.map(
        (item) => `
      <div class="glossary-item">
        <div class="glossary-term">${item.term}</div>
        <div class="glossary-def">${item.def}</div>
      </div>
    `
      ).join("");
      this.modalContent.innerHTML = `
      <div class="modal-kicker">K\u201312 PROPULSION FIELD GUIDE</div>
      <h2 class="modal-title">Aerospace Terms in Plain English</h2>
      <div>${listHtml}</div>
      <div class="modal-actions">
        <button id="glossary-close-btn" class="btn-primary">Back to Lab</button>
      </div>
    `;
      document.getElementById("glossary-close-btn")?.addEventListener("click", () => {
        this.cb.playClick();
        this.closeModal();
      });
    }
    closeModal() {
      this.modalOpen = false;
      this.modalBackdrop.classList.add("hidden");
    }
  };

  // src/main.ts
  var SAVE_KEY = "supersonic_nozzle_lab_v1";
  var BURN_DURATION_SEC = 4.2;
  var SupersonicNozzleLabApp = class {
    game;
    scene;
    audio;
    hud;
    screen = "title";
    regime = "sea_level";
    coreId = null;
    nozzleId = null;
    expansionRatio = 4.5;
    isFiring = false;
    burnElapsed = 0;
    ispBoostActive = false;
    tutorialStep = 0;
    paused = false;
    unlockedRegimes = ["sea_level"];
    bestScores = {
      sea_level: 0,
      high_altitude: 0,
      vacuum: 0
    };
    seenConcepts = /* @__PURE__ */ new Set();
    triviaIndex = 0;
    lastFrameTs = 0;
    rafId = 0;
    constructor() {
      this.audio = new LabAudio();
      this.hud = new HudController({
        onStartLab: () => this.startLab(),
        onSelectRegime: (id) => this.selectRegime(id),
        onMountCore: (id) => this.mountCore(id),
        onMountNozzle: (id) => this.mountNozzle(id),
        onSetRatio: (ratio) => this.setExpansionRatio(ratio),
        onIgniteToggle: () => {
          if (this.isFiring) this.abortTestFire();
          else this.startTestFire();
        },
        onSkipTutorial: () => this.skipTutorial(),
        onToggleMute: () => this.audio.toggleMute(),
        onOpenTrivia: () => this.openTrivia(),
        onTriviaAnswered: (correct) => this.handleTriviaAnswered(correct),
        onDragState: (kind) => this.scene?.setDragHighlight(kind),
        getRigDropBounds: () => this.scene?.getRigDropBounds() ?? null,
        playClick: () => this.audio.playClick()
      });
    }
    async init() {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      const saved = await loadState(SAVE_KEY, {
        unlockedRegimes: ["sea_level"],
        bestScores: { sea_level: 0, high_altitude: 0, vacuum: 0 },
        seenConcepts: [],
        tutorialDone: false
      });
      if (Array.isArray(saved.unlockedRegimes) && saved.unlockedRegimes.length > 0) {
        this.unlockedRegimes = saved.unlockedRegimes;
      }
      if (saved.bestScores) {
        this.bestScores = { ...this.bestScores, ...saved.bestScores };
      }
      if (Array.isArray(saved.seenConcepts)) {
        saved.seenConcepts.forEach((c) => this.seenConcepts.add(c));
      }
      this.scene = new TestBayScene();
      this.game = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#0A111F",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.scene]
      });
      this.hud.syncMuteLabel(this.audio.isMuted());
      this.registerWindowHandle();
      this.syncAll();
      this.lastFrameTs = performance.now();
      const loop = (ts) => {
        const dt = Math.min(0.05, Math.max(0, (ts - this.lastFrameTs) / 1e3));
        this.lastFrameTs = ts;
        if (!this.paused) {
          this.tick(dt);
        }
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }
    getSnapshot() {
      const telemetry = computeTelemetry(
        this.regime,
        this.coreId,
        this.nozzleId,
        this.expansionRatio,
        this.ispBoostActive
      );
      const totalScore = this.bestScores.sea_level + this.bestScores.high_altitude + this.bestScores.vacuum;
      return {
        screen: this.screen,
        score: totalScore,
        lives: 3,
        regime: this.regime,
        coreId: this.coreId,
        nozzleId: this.nozzleId,
        expansionRatio: this.expansionRatio,
        isFiring: this.isFiring,
        burnProgress: this.isFiring ? Math.min(1, this.burnElapsed / BURN_DURATION_SEC) : 0,
        ispBoostActive: this.ispBoostActive,
        tutorialStep: this.tutorialStep,
        unlockedRegimes: [...this.unlockedRegimes],
        bestScores: { ...this.bestScores },
        telemetry,
        player: {
          core: this.coreId,
          nozzle: this.nozzleId,
          ratio: this.expansionRatio,
          regime: this.regime
        }
      };
    }
    syncAll() {
      const snap = this.getSnapshot();
      if (window.game) {
        window.game.state = snap;
      }
      this.hud.render(snap);
      if (this.scene && this.scene.scene?.isActive()) {
        this.scene.setTitlePreview(this.screen === "title");
        if (this.screen === "title") {
          this.scene.syncSimulationState({
            regime: "sea_level",
            coreId: "turbofan",
            nozzleId: "medium",
            expansionRatio: 16,
            isFiring: false,
            burnProgress: 1,
            telemetry: computeTelemetry("sea_level", "turbofan", "medium", 16, false)
          });
        } else {
          this.scene.syncSimulationState({
            regime: snap.regime,
            coreId: snap.coreId,
            nozzleId: snap.nozzleId,
            expansionRatio: snap.expansionRatio,
            isFiring: snap.isFiring,
            burnProgress: snap.burnProgress,
            telemetry: snap.telemetry
          });
        }
      }
    }
    tick(dt) {
      if (!this.isFiring || this.hud.isModalOpen()) return;
      this.burnElapsed += dt;
      const snap = this.getSnapshot();
      this.audio.updateBurn(dt, snap.telemetry);
      if (this.burnElapsed >= BURN_DURATION_SEC) {
        this.finishTestFire();
      } else {
        this.syncAll();
      }
    }
    startLab() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.screen = "playing";
      if (this.tutorialStep === 0 && !this.coreId && !this.nozzleId) {
        this.coreId = null;
        this.nozzleId = null;
      }
      this.syncAll();
    }
    selectRegime(id) {
      if (!this.unlockedRegimes.includes(id)) return;
      if (this.isFiring) this.abortTestFire();
      this.regime = id;
      this.syncAll();
      if (id === "high_altitude") {
        this.triggerConceptOnce("high_altitude_intro");
      } else if (id === "vacuum") {
        this.triggerConceptOnce("vacuum_intro");
      }
    }
    mountCore(id) {
      this.audio.unlockAndStartBgm();
      this.audio.playSnap();
      this.coreId = id;
      if (this.tutorialStep === 0) {
        this.tutorialStep = 1;
      }
      this.syncAll();
    }
    mountNozzle(id) {
      this.audio.unlockAndStartBgm();
      this.audio.playSnap();
      this.nozzleId = id;
      this.expansionRatio = NOZZLE_SPECS[id].defaultRatio;
      if (this.tutorialStep === 1) {
        this.tutorialStep = 2;
        this.triggerConceptOnce("de_laval");
      }
      this.syncAll();
    }
    setExpansionRatio(ratio) {
      this.expansionRatio = Math.max(2, Math.min(50, Math.round(ratio * 2) / 2));
      if (this.tutorialStep === 2 && Math.abs(this.expansionRatio - 4.5) <= 2.5) {
        this.tutorialStep = 3;
      }
      this.syncAll();
    }
    startTestFire() {
      if (!this.coreId || !this.nozzleId) return;
      this.audio.unlockAndStartBgm();
      this.isFiring = true;
      this.burnElapsed = 0;
      if (this.tutorialStep === 3) {
        this.tutorialStep = -1;
      }
      const snap = this.getSnapshot();
      this.audio.startBurn(snap.telemetry);
      this.syncAll();
      const mode = snap.telemetry.plumeMode;
      if (mode === "flameout") {
        this.triggerConceptOnce("flameout");
      } else if (mode === "over_expanded" || mode === "severe_over_expanded") {
        this.triggerConceptOnce("over_expanded");
      } else if (mode === "under_expanded") {
        this.triggerConceptOnce("under_expanded");
      }
    }
    abortTestFire() {
      this.isFiring = false;
      this.burnElapsed = 0;
      this.audio.stopBurn();
      this.syncAll();
    }
    finishTestFire() {
      this.isFiring = false;
      this.burnElapsed = 0;
      this.audio.stopBurn();
      const snap = this.getSnapshot();
      const t = snap.telemetry;
      const score = t.scoreEstimate;
      if (score > (this.bestScores[this.regime] || 0)) {
        this.bestScores[this.regime] = score;
      }
      let unlockedNext = null;
      const currIdx = REGIME_ORDER.indexOf(this.regime);
      if (score >= 65 && currIdx >= 0 && currIdx < REGIME_ORDER.length - 1) {
        const nextId = REGIME_ORDER[currIdx + 1];
        if (!this.unlockedRegimes.includes(nextId)) {
          this.unlockedRegimes.push(nextId);
          unlockedNext = nextId;
        } else {
          unlockedNext = nextId;
        }
      }
      this.ispBoostActive = false;
      this.persistProgress();
      this.syncAll();
      const grade = score >= 88 ? "GOLD" : score >= 74 ? "SILVER" : score >= 65 ? "BRONZE" : "RETRY";
      this.audio.playCertify(grade !== "RETRY");
      const result = {
        regimeId: this.regime,
        score,
        grade,
        isp: t.isp,
        twr: t.twr,
        efficiencyPct: t.efficiencyPct,
        plumeMode: t.plumeMode,
        unlockedNextRegime: unlockedNext,
        feedback: grade === "GOLD" ? `Outstanding propulsion tuning! ${t.statusExplanation}` : grade === "RETRY" ? `${t.statusExplanation} Tip: ${REGIME_SPECS[this.regime].plainTip}` : `Solid firing! ${t.statusExplanation}`
      };
      if (!this.hud.isModalOpen()) {
        this.hud.showResultsModal(result, (nextId) => this.selectRegime(nextId));
      }
    }
    skipTutorial() {
      this.tutorialStep = -1;
      if (!this.coreId) this.coreId = "turbofan";
      if (!this.nozzleId) this.nozzleId = "narrow";
      this.expansionRatio = 4.5;
      this.persistProgress();
      this.syncAll();
    }
    openTrivia() {
      const q = TRIVIA_QUESTIONS[this.triviaIndex % TRIVIA_QUESTIONS.length];
      this.triviaIndex += 1;
      this.hud.showTriviaModal(q);
    }
    handleTriviaAnswered(correct) {
      if (correct) {
        this.ispBoostActive = true;
        this.audio.playTriviaSuccess();
      } else {
        this.audio.playTriviaWrong();
      }
      this.syncAll();
    }
    triggerConceptOnce(conceptId) {
      if (this.seenConcepts.has(conceptId)) return;
      const card = CONCEPT_CARDS[conceptId];
      if (!card) return;
      this.seenConcepts.add(conceptId);
      this.persistProgress();
      if (!this.hud.isModalOpen()) {
        this.hud.showConceptModal(card);
      }
    }
    persistProgress() {
      saveState(SAVE_KEY, {
        unlockedRegimes: this.unlockedRegimes,
        bestScores: this.bestScores,
        seenConcepts: Array.from(this.seenConcepts),
        tutorialDone: this.tutorialStep < 0
      }).catch(() => {
      });
    }
    registerWindowHandle() {
      const handle = {
        state: this.getSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.tick(dt);
            if (this.scene && this.scene.scene?.isActive()) {
              this.scene.stepSimulation(dt);
            }
          }
          this.syncAll();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startLab: () => this.startLab(),
        selectRegime: (id) => this.selectRegime(id),
        mountCore: (id) => this.mountCore(id),
        mountNozzle: (id) => this.mountNozzle(id),
        setExpansionRatio: (ratio) => this.setExpansionRatio(ratio),
        startTestFire: () => this.startTestFire(),
        abortTestFire: () => this.abortTestFire(),
        openTrivia: () => this.openTrivia(),
        skipTutorial: () => this.skipTutorial()
      };
      window.game = handle;
    }
  };
  var app = new SupersonicNozzleLabApp();
  app.init().catch((err) => {
    console.error("Failed to initialize Supersonic Nozzle Lab:", err);
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWFFcXV1ay9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2RhdGEvcHJvcHVsc2lvbkRhdGEudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24vcHJvcHVsc2lvblBoeXNpY3MudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vbGFiQXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9UZXN0QmF5U2NlbmUudHMiLCAiLi4vc3JjL3VpL0h1ZENvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7XG4gIENPTkNFUFRfQ0FSRFMsXG4gIE5PWlpMRV9TUEVDUyxcbiAgUkVHSU1FX09SREVSLFxuICBSRUdJTUVfU1BFQ1MsXG4gIFRSSVZJQV9RVUVTVElPTlMsXG59IGZyb20gJy4vZGF0YS9wcm9wdWxzaW9uRGF0YSc7XG5pbXBvcnQgeyBjb21wdXRlVGVsZW1ldHJ5IH0gZnJvbSAnLi9zaW11bGF0aW9uL3Byb3B1bHNpb25QaHlzaWNzJztcbmltcG9ydCB7IExhYkF1ZGlvIH0gZnJvbSAnLi9hdWRpby9sYWJBdWRpbyc7XG5pbXBvcnQgeyBUZXN0QmF5U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9UZXN0QmF5U2NlbmUnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvSHVkQ29udHJvbGxlcic7XG5pbXBvcnQge1xuICBDb3JlSWQsXG4gIEdhbWVIYW5kbGUsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBOb3p6bGVJZCxcbiAgUmVnaW1lSWQsXG4gIFRlc3RSZXN1bHQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU2F2ZWRQcm9ncmVzcyB7XG4gIHVubG9ja2VkUmVnaW1lczogUmVnaW1lSWRbXTtcbiAgYmVzdFNjb3JlczogUmVjb3JkPFJlZ2ltZUlkLCBudW1iZXI+O1xuICBzZWVuQ29uY2VwdHM6IHN0cmluZ1tdO1xuICB0dXRvcmlhbERvbmU6IGJvb2xlYW47XG59XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3N1cGVyc29uaWNfbm96emxlX2xhYl92MSc7XG5jb25zdCBCVVJOX0RVUkFUSU9OX1NFQyA9IDQuMjtcblxuY2xhc3MgU3VwZXJzb25pY05venpsZUxhYkFwcCB7XG4gIHByaXZhdGUgZ2FtZSE6IFBoYXNlci5HYW1lO1xuICBwcml2YXRlIHNjZW5lITogVGVzdEJheVNjZW5lO1xuICBwcml2YXRlIGF1ZGlvOiBMYWJBdWRpbztcbiAgcHJpdmF0ZSBodWQ6IEh1ZENvbnRyb2xsZXI7XG5cbiAgcHJpdmF0ZSBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSByZWdpbWU6IFJlZ2ltZUlkID0gJ3NlYV9sZXZlbCc7XG4gIHByaXZhdGUgY29yZUlkOiBDb3JlSWQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBub3p6bGVJZDogTm96emxlSWQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBleHBhbnNpb25SYXRpbyA9IDQuNTtcbiAgcHJpdmF0ZSBpc0ZpcmluZyA9IGZhbHNlO1xuICBwcml2YXRlIGJ1cm5FbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBpc3BCb29zdEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSB1bmxvY2tlZFJlZ2ltZXM6IFJlZ2ltZUlkW10gPSBbJ3NlYV9sZXZlbCddO1xuICBwcml2YXRlIGJlc3RTY29yZXM6IFJlY29yZDxSZWdpbWVJZCwgbnVtYmVyPiA9IHtcbiAgICBzZWFfbGV2ZWw6IDAsXG4gICAgaGlnaF9hbHRpdHVkZTogMCxcbiAgICB2YWN1dW06IDAsXG4gIH07XG4gIHByaXZhdGUgc2VlbkNvbmNlcHRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgdHJpdmlhSW5kZXggPSAwO1xuXG4gIHByaXZhdGUgbGFzdEZyYW1lVHMgPSAwO1xuICBwcml2YXRlIHJhZklkID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG4gICAgdGhpcy5odWQgPSBuZXcgSHVkQ29udHJvbGxlcih7XG4gICAgICBvblN0YXJ0TGFiOiAoKSA9PiB0aGlzLnN0YXJ0TGFiKCksXG4gICAgICBvblNlbGVjdFJlZ2ltZTogKGlkKSA9PiB0aGlzLnNlbGVjdFJlZ2ltZShpZCksXG4gICAgICBvbk1vdW50Q29yZTogKGlkKSA9PiB0aGlzLm1vdW50Q29yZShpZCksXG4gICAgICBvbk1vdW50Tm96emxlOiAoaWQpID0+IHRoaXMubW91bnROb3p6bGUoaWQpLFxuICAgICAgb25TZXRSYXRpbzogKHJhdGlvKSA9PiB0aGlzLnNldEV4cGFuc2lvblJhdGlvKHJhdGlvKSxcbiAgICAgIG9uSWduaXRlVG9nZ2xlOiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLmlzRmlyaW5nKSB0aGlzLmFib3J0VGVzdEZpcmUoKTtcbiAgICAgICAgZWxzZSB0aGlzLnN0YXJ0VGVzdEZpcmUoKTtcbiAgICAgIH0sXG4gICAgICBvblNraXBUdXRvcmlhbDogKCkgPT4gdGhpcy5za2lwVHV0b3JpYWwoKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCksXG4gICAgICBvbk9wZW5Ucml2aWE6ICgpID0+IHRoaXMub3BlblRyaXZpYSgpLFxuICAgICAgb25Ucml2aWFBbnN3ZXJlZDogKGNvcnJlY3QpID0+IHRoaXMuaGFuZGxlVHJpdmlhQW5zd2VyZWQoY29ycmVjdCksXG4gICAgICBvbkRyYWdTdGF0ZTogKGtpbmQpID0+IHRoaXMuc2NlbmU/LnNldERyYWdIaWdobGlnaHQoa2luZCksXG4gICAgICBnZXRSaWdEcm9wQm91bmRzOiAoKSA9PiB0aGlzLnNjZW5lPy5nZXRSaWdEcm9wQm91bmRzKCkgPz8gbnVsbCxcbiAgICAgIHBsYXlDbGljazogKCkgPT4gdGhpcy5hdWRpby5wbGF5Q2xpY2soKSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH1cblxuICAgIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVkUHJvZ3Jlc3M+KFNBVkVfS0VZLCB7XG4gICAgICB1bmxvY2tlZFJlZ2ltZXM6IFsnc2VhX2xldmVsJ10sXG4gICAgICBiZXN0U2NvcmVzOiB7IHNlYV9sZXZlbDogMCwgaGlnaF9hbHRpdHVkZTogMCwgdmFjdXVtOiAwIH0sXG4gICAgICBzZWVuQ29uY2VwdHM6IFtdLFxuICAgICAgdHV0b3JpYWxEb25lOiBmYWxzZSxcbiAgICB9KTtcbiAgICBpZiAoQXJyYXkuaXNBcnJheShzYXZlZC51bmxvY2tlZFJlZ2ltZXMpICYmIHNhdmVkLnVubG9ja2VkUmVnaW1lcy5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLnVubG9ja2VkUmVnaW1lcyA9IHNhdmVkLnVubG9ja2VkUmVnaW1lcztcbiAgICB9XG4gICAgaWYgKHNhdmVkLmJlc3RTY29yZXMpIHtcbiAgICAgIHRoaXMuYmVzdFNjb3JlcyA9IHsgLi4udGhpcy5iZXN0U2NvcmVzLCAuLi5zYXZlZC5iZXN0U2NvcmVzIH07XG4gICAgfVxuICAgIGlmIChBcnJheS5pc0FycmF5KHNhdmVkLnNlZW5Db25jZXB0cykpIHtcbiAgICAgIHNhdmVkLnNlZW5Db25jZXB0cy5mb3JFYWNoKChjKSA9PiB0aGlzLnNlZW5Db25jZXB0cy5hZGQoYykpO1xuICAgIH1cblxuICAgIHRoaXMuc2NlbmUgPSBuZXcgVGVzdEJheVNjZW5lKCk7XG4gICAgdGhpcy5nYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMEExMTFGJyxcbiAgICAgIHNjYWxlOiB7XG4gICAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgICB9LFxuICAgICAgcmVuZGVyOiB7XG4gICAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbdGhpcy5zY2VuZV0sXG4gICAgfSk7XG5cbiAgICB0aGlzLmh1ZC5zeW5jTXV0ZUxhYmVsKHRoaXMuYXVkaW8uaXNNdXRlZCgpKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG5cbiAgICAvLyBTdGFydCBhcHAgdGljayBsb29wIGZvciBidXJuIHRpbWVyICYgYXVkaW8gbW9kdWxhdGlvblxuICAgIHRoaXMubGFzdEZyYW1lVHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBjb25zdCBsb29wID0gKHRzOiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgKHRzIC0gdGhpcy5sYXN0RnJhbWVUcykgLyAxMDAwKSk7XG4gICAgICB0aGlzLmxhc3RGcmFtZVRzID0gdHM7XG4gICAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICAgIHRoaXMudGljayhkdCk7XG4gICAgICB9XG4gICAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IHRlbGVtZXRyeSA9IGNvbXB1dGVUZWxlbWV0cnkoXG4gICAgICB0aGlzLnJlZ2ltZSxcbiAgICAgIHRoaXMuY29yZUlkLFxuICAgICAgdGhpcy5ub3p6bGVJZCxcbiAgICAgIHRoaXMuZXhwYW5zaW9uUmF0aW8sXG4gICAgICB0aGlzLmlzcEJvb3N0QWN0aXZlXG4gICAgKTtcbiAgICBjb25zdCB0b3RhbFNjb3JlID1cbiAgICAgIHRoaXMuYmVzdFNjb3Jlcy5zZWFfbGV2ZWwgKyB0aGlzLmJlc3RTY29yZXMuaGlnaF9hbHRpdHVkZSArIHRoaXMuYmVzdFNjb3Jlcy52YWN1dW07XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0b3RhbFNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICByZWdpbWU6IHRoaXMucmVnaW1lLFxuICAgICAgY29yZUlkOiB0aGlzLmNvcmVJZCxcbiAgICAgIG5venpsZUlkOiB0aGlzLm5venpsZUlkLFxuICAgICAgZXhwYW5zaW9uUmF0aW86IHRoaXMuZXhwYW5zaW9uUmF0aW8sXG4gICAgICBpc0ZpcmluZzogdGhpcy5pc0ZpcmluZyxcbiAgICAgIGJ1cm5Qcm9ncmVzczogdGhpcy5pc0ZpcmluZyA/IE1hdGgubWluKDEsIHRoaXMuYnVybkVsYXBzZWQgLyBCVVJOX0RVUkFUSU9OX1NFQykgOiAwLFxuICAgICAgaXNwQm9vc3RBY3RpdmU6IHRoaXMuaXNwQm9vc3RBY3RpdmUsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgdW5sb2NrZWRSZWdpbWVzOiBbLi4udGhpcy51bmxvY2tlZFJlZ2ltZXNdLFxuICAgICAgYmVzdFNjb3JlczogeyAuLi50aGlzLmJlc3RTY29yZXMgfSxcbiAgICAgIHRlbGVtZXRyeSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBjb3JlOiB0aGlzLmNvcmVJZCxcbiAgICAgICAgbm96emxlOiB0aGlzLm5venpsZUlkLFxuICAgICAgICByYXRpbzogdGhpcy5leHBhbnNpb25SYXRpbyxcbiAgICAgICAgcmVnaW1lOiB0aGlzLnJlZ2ltZSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0FsbCgpOiB2b2lkIHtcbiAgICBjb25zdCBzbmFwID0gdGhpcy5nZXRTbmFwc2hvdCgpO1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSBzbmFwO1xuICAgIH1cbiAgICB0aGlzLmh1ZC5yZW5kZXIoc25hcCk7XG4gICAgaWYgKHRoaXMuc2NlbmUgJiYgdGhpcy5zY2VuZS5zY2VuZT8uaXNBY3RpdmUoKSkge1xuICAgICAgdGhpcy5zY2VuZS5zZXRUaXRsZVByZXZpZXcodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIHRoaXMuc2NlbmUuc3luY1NpbXVsYXRpb25TdGF0ZSh7XG4gICAgICAgICAgcmVnaW1lOiAnc2VhX2xldmVsJyxcbiAgICAgICAgICBjb3JlSWQ6ICd0dXJib2ZhbicsXG4gICAgICAgICAgbm96emxlSWQ6ICdtZWRpdW0nLFxuICAgICAgICAgIGV4cGFuc2lvblJhdGlvOiAxNixcbiAgICAgICAgICBpc0ZpcmluZzogZmFsc2UsXG4gICAgICAgICAgYnVyblByb2dyZXNzOiAxLFxuICAgICAgICAgIHRlbGVtZXRyeTogY29tcHV0ZVRlbGVtZXRyeSgnc2VhX2xldmVsJywgJ3R1cmJvZmFuJywgJ21lZGl1bScsIDE2LCBmYWxzZSksXG4gICAgICAgIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zY2VuZS5zeW5jU2ltdWxhdGlvblN0YXRlKHtcbiAgICAgICAgICByZWdpbWU6IHNuYXAucmVnaW1lLFxuICAgICAgICAgIGNvcmVJZDogc25hcC5jb3JlSWQsXG4gICAgICAgICAgbm96emxlSWQ6IHNuYXAubm96emxlSWQsXG4gICAgICAgICAgZXhwYW5zaW9uUmF0aW86IHNuYXAuZXhwYW5zaW9uUmF0aW8sXG4gICAgICAgICAgaXNGaXJpbmc6IHNuYXAuaXNGaXJpbmcsXG4gICAgICAgICAgYnVyblByb2dyZXNzOiBzbmFwLmJ1cm5Qcm9ncmVzcyxcbiAgICAgICAgICB0ZWxlbWV0cnk6IHNuYXAudGVsZW1ldHJ5LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRpY2soZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5pc0ZpcmluZyB8fCB0aGlzLmh1ZC5pc01vZGFsT3BlbigpKSByZXR1cm47XG4gICAgdGhpcy5idXJuRWxhcHNlZCArPSBkdDtcbiAgICBjb25zdCBzbmFwID0gdGhpcy5nZXRTbmFwc2hvdCgpO1xuICAgIHRoaXMuYXVkaW8udXBkYXRlQnVybihkdCwgc25hcC50ZWxlbWV0cnkpO1xuXG4gICAgaWYgKHRoaXMuYnVybkVsYXBzZWQgPj0gQlVSTl9EVVJBVElPTl9TRUMpIHtcbiAgICAgIHRoaXMuZmluaXNoVGVzdEZpcmUoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0TGFiKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIC8vIFN0YXJ0IHdpdGggZW1wdHkgcmlnIGR1cmluZyB0dXRvcmlhbCBzbyBwbGF5ZXIgZXhwZXJpZW5jZXMgYXNzZW1ibGluZyB0aGVpciBmaXJzdCBlbmdpbmUhXG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwICYmICF0aGlzLmNvcmVJZCAmJiAhdGhpcy5ub3p6bGVJZCkge1xuICAgICAgdGhpcy5jb3JlSWQgPSBudWxsO1xuICAgICAgdGhpcy5ub3p6bGVJZCA9IG51bGw7XG4gICAgfVxuICAgIHRoaXMuc3luY0FsbCgpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdFJlZ2ltZShpZDogUmVnaW1lSWQpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWRSZWdpbWVzLmluY2x1ZGVzKGlkKSkgcmV0dXJuO1xuICAgIGlmICh0aGlzLmlzRmlyaW5nKSB0aGlzLmFib3J0VGVzdEZpcmUoKTtcbiAgICB0aGlzLnJlZ2ltZSA9IGlkO1xuICAgIHRoaXMuc3luY0FsbCgpO1xuXG4gICAgaWYgKGlkID09PSAnaGlnaF9hbHRpdHVkZScpIHtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRPbmNlKCdoaWdoX2FsdGl0dWRlX2ludHJvJyk7XG4gICAgfSBlbHNlIGlmIChpZCA9PT0gJ3ZhY3V1bScpIHtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRPbmNlKCd2YWN1dW1faW50cm8nKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgbW91bnRDb3JlKGlkOiBDb3JlSWQpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U25hcCgpO1xuICAgIHRoaXMuY29yZUlkID0gaWQ7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDE7XG4gICAgfVxuICAgIHRoaXMuc3luY0FsbCgpO1xuICB9XG5cbiAgcHVibGljIG1vdW50Tm96emxlKGlkOiBOb3p6bGVJZCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTbmFwKCk7XG4gICAgdGhpcy5ub3p6bGVJZCA9IGlkO1xuICAgIC8vIFNldCBleHBhbnNpb24gcmF0aW8gdG8gdGhlIG5venpsZSdzIGRlZmF1bHQgZm9yIGludHVpdGl2ZSBmZWVkYmFja1xuICAgIHRoaXMuZXhwYW5zaW9uUmF0aW8gPSBOT1paTEVfU1BFQ1NbaWRdLmRlZmF1bHRSYXRpbztcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDEpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMjtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRPbmNlKCdkZV9sYXZhbCcpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRFeHBhbnNpb25SYXRpbyhyYXRpbzogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5leHBhbnNpb25SYXRpbyA9IE1hdGgubWF4KDIsIE1hdGgubWluKDUwLCBNYXRoLnJvdW5kKHJhdGlvICogMikgLyAyKSk7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAyICYmIE1hdGguYWJzKHRoaXMuZXhwYW5zaW9uUmF0aW8gLSA0LjUpIDw9IDIuNSkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAzO1xuICAgIH1cbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFRlc3RGaXJlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5jb3JlSWQgfHwgIXRoaXMubm96emxlSWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5pc0ZpcmluZyA9IHRydWU7XG4gICAgdGhpcy5idXJuRWxhcHNlZCA9IDA7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAzKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IC0xO1xuICAgIH1cbiAgICBjb25zdCBzbmFwID0gdGhpcy5nZXRTbmFwc2hvdCgpO1xuICAgIHRoaXMuYXVkaW8uc3RhcnRCdXJuKHNuYXAudGVsZW1ldHJ5KTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcblxuICAgIC8vIEF1dG8tZXhwbGFpbiBub3RhYmxlIHBoeXNpY2FsIHBoZW5vbWVuYSB0aGUgZmlyc3QgdGltZSBwbGF5ZXIgY3JlYXRlcyB0aGVtXG4gICAgY29uc3QgbW9kZSA9IHNuYXAudGVsZW1ldHJ5LnBsdW1lTW9kZTtcbiAgICBpZiAobW9kZSA9PT0gJ2ZsYW1lb3V0Jykge1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdE9uY2UoJ2ZsYW1lb3V0Jyk7XG4gICAgfSBlbHNlIGlmIChtb2RlID09PSAnb3Zlcl9leHBhbmRlZCcgfHwgbW9kZSA9PT0gJ3NldmVyZV9vdmVyX2V4cGFuZGVkJykge1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdE9uY2UoJ292ZXJfZXhwYW5kZWQnKTtcbiAgICB9IGVsc2UgaWYgKG1vZGUgPT09ICd1bmRlcl9leHBhbmRlZCcpIHtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRPbmNlKCd1bmRlcl9leHBhbmRlZCcpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBhYm9ydFRlc3RGaXJlKCk6IHZvaWQge1xuICAgIHRoaXMuaXNGaXJpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmJ1cm5FbGFwc2VkID0gMDtcbiAgICB0aGlzLmF1ZGlvLnN0b3BCdXJuKCk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFRlc3RGaXJlKCk6IHZvaWQge1xuICAgIHRoaXMuaXNGaXJpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmJ1cm5FbGFwc2VkID0gMDtcbiAgICB0aGlzLmF1ZGlvLnN0b3BCdXJuKCk7XG5cbiAgICBjb25zdCBzbmFwID0gdGhpcy5nZXRTbmFwc2hvdCgpO1xuICAgIGNvbnN0IHQgPSBzbmFwLnRlbGVtZXRyeTtcbiAgICBjb25zdCBzY29yZSA9IHQuc2NvcmVFc3RpbWF0ZTtcblxuICAgIC8vIFVwZGF0ZSBiZXN0IHNjb3JlXG4gICAgaWYgKHNjb3JlID4gKHRoaXMuYmVzdFNjb3Jlc1t0aGlzLnJlZ2ltZV0gfHwgMCkpIHtcbiAgICAgIHRoaXMuYmVzdFNjb3Jlc1t0aGlzLnJlZ2ltZV0gPSBzY29yZTtcbiAgICB9XG5cbiAgICAvLyBVbmxvY2sgbmV4dCBhbHRpdHVkZSByZWdpbWUgb24gPj0gNjUgc2NvcmVcbiAgICBsZXQgdW5sb2NrZWROZXh0OiBSZWdpbWVJZCB8IG51bGwgPSBudWxsO1xuICAgIGNvbnN0IGN1cnJJZHggPSBSRUdJTUVfT1JERVIuaW5kZXhPZih0aGlzLnJlZ2ltZSk7XG4gICAgaWYgKHNjb3JlID49IDY1ICYmIGN1cnJJZHggPj0gMCAmJiBjdXJySWR4IDwgUkVHSU1FX09SREVSLmxlbmd0aCAtIDEpIHtcbiAgICAgIGNvbnN0IG5leHRJZCA9IFJFR0lNRV9PUkRFUltjdXJySWR4ICsgMV07XG4gICAgICBpZiAoIXRoaXMudW5sb2NrZWRSZWdpbWVzLmluY2x1ZGVzKG5leHRJZCkpIHtcbiAgICAgICAgdGhpcy51bmxvY2tlZFJlZ2ltZXMucHVzaChuZXh0SWQpO1xuICAgICAgICB1bmxvY2tlZE5leHQgPSBuZXh0SWQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB1bmxvY2tlZE5leHQgPSBuZXh0SWQ7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ29uc3VtZSBvbmUtc2hvdCBJc3AgdHJpdmlhIGJvb3N0IGFmdGVyIGEgY29tcGxldGVkIHRlc3QgZmlyaW5nXG4gICAgdGhpcy5pc3BCb29zdEFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG5cbiAgICBjb25zdCBncmFkZTogVGVzdFJlc3VsdFsnZ3JhZGUnXSA9XG4gICAgICBzY29yZSA+PSA4OCA/ICdHT0xEJyA6IHNjb3JlID49IDc0ID8gJ1NJTFZFUicgOiBzY29yZSA+PSA2NSA/ICdCUk9OWkUnIDogJ1JFVFJZJztcbiAgICB0aGlzLmF1ZGlvLnBsYXlDZXJ0aWZ5KGdyYWRlICE9PSAnUkVUUlknKTtcblxuICAgIGNvbnN0IHJlc3VsdDogVGVzdFJlc3VsdCA9IHtcbiAgICAgIHJlZ2ltZUlkOiB0aGlzLnJlZ2ltZSxcbiAgICAgIHNjb3JlLFxuICAgICAgZ3JhZGUsXG4gICAgICBpc3A6IHQuaXNwLFxuICAgICAgdHdyOiB0LnR3cixcbiAgICAgIGVmZmljaWVuY3lQY3Q6IHQuZWZmaWNpZW5jeVBjdCxcbiAgICAgIHBsdW1lTW9kZTogdC5wbHVtZU1vZGUsXG4gICAgICB1bmxvY2tlZE5leHRSZWdpbWU6IHVubG9ja2VkTmV4dCxcbiAgICAgIGZlZWRiYWNrOlxuICAgICAgICBncmFkZSA9PT0gJ0dPTEQnXG4gICAgICAgICAgPyBgT3V0c3RhbmRpbmcgcHJvcHVsc2lvbiB0dW5pbmchICR7dC5zdGF0dXNFeHBsYW5hdGlvbn1gXG4gICAgICAgICAgOiBncmFkZSA9PT0gJ1JFVFJZJ1xuICAgICAgICAgID8gYCR7dC5zdGF0dXNFeHBsYW5hdGlvbn0gVGlwOiAke1JFR0lNRV9TUEVDU1t0aGlzLnJlZ2ltZV0ucGxhaW5UaXB9YFxuICAgICAgICAgIDogYFNvbGlkIGZpcmluZyEgJHt0LnN0YXR1c0V4cGxhbmF0aW9ufWAsXG4gICAgfTtcblxuICAgIGlmICghdGhpcy5odWQuaXNNb2RhbE9wZW4oKSkge1xuICAgICAgdGhpcy5odWQuc2hvd1Jlc3VsdHNNb2RhbChyZXN1bHQsIChuZXh0SWQpID0+IHRoaXMuc2VsZWN0UmVnaW1lKG5leHRJZCkpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBza2lwVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAtMTtcbiAgICAvLyBNb3VudCBhIHN0YXJ0ZXIgU2VhLUxldmVsIHNldHVwIGlmIHJpZyBpcyBlbXB0eVxuICAgIGlmICghdGhpcy5jb3JlSWQpIHRoaXMuY29yZUlkID0gJ3R1cmJvZmFuJztcbiAgICBpZiAoIXRoaXMubm96emxlSWQpIHRoaXMubm96emxlSWQgPSAnbmFycm93JztcbiAgICB0aGlzLmV4cGFuc2lvblJhdGlvID0gNC41O1xuICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gIH1cblxuICBwdWJsaWMgb3BlblRyaXZpYSgpOiB2b2lkIHtcbiAgICBjb25zdCBxID0gVFJJVklBX1FVRVNUSU9OU1t0aGlzLnRyaXZpYUluZGV4ICUgVFJJVklBX1FVRVNUSU9OUy5sZW5ndGhdO1xuICAgIHRoaXMudHJpdmlhSW5kZXggKz0gMTtcbiAgICB0aGlzLmh1ZC5zaG93VHJpdmlhTW9kYWwocSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVRyaXZpYUFuc3dlcmVkKGNvcnJlY3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoY29ycmVjdCkge1xuICAgICAgdGhpcy5pc3BCb29zdEFjdGl2ZSA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUcml2aWFTdWNjZXNzKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVRyaXZpYVdyb25nKCk7XG4gICAgfVxuICAgIHRoaXMuc3luY0FsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyQ29uY2VwdE9uY2UoY29uY2VwdElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zZWVuQ29uY2VwdHMuaGFzKGNvbmNlcHRJZCkpIHJldHVybjtcbiAgICBjb25zdCBjYXJkID0gQ09OQ0VQVF9DQVJEU1tjb25jZXB0SWRdO1xuICAgIGlmICghY2FyZCkgcmV0dXJuO1xuICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZChjb25jZXB0SWQpO1xuICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gICAgaWYgKCF0aGlzLmh1ZC5pc01vZGFsT3BlbigpKSB7XG4gICAgICB0aGlzLmh1ZC5zaG93Q29uY2VwdE1vZGFsKGNhcmQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFByb2dyZXNzKCk6IHZvaWQge1xuICAgIHNhdmVTdGF0ZTxTYXZlZFByb2dyZXNzPihTQVZFX0tFWSwge1xuICAgICAgdW5sb2NrZWRSZWdpbWVzOiB0aGlzLnVubG9ja2VkUmVnaW1lcyxcbiAgICAgIGJlc3RTY29yZXM6IHRoaXMuYmVzdFNjb3JlcyxcbiAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuZnJvbSh0aGlzLnNlZW5Db25jZXB0cyksXG4gICAgICB0dXRvcmlhbERvbmU6IHRoaXMudHV0b3JpYWxTdGVwIDwgMCxcbiAgICB9KS5jYXRjaCgoKSA9PiB7fSk7XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICAgIHN0YXRlOiB0aGlzLmdldFNuYXBzaG90KCksXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy50aWNrKGR0KTtcbiAgICAgICAgICBpZiAodGhpcy5zY2VuZSAmJiB0aGlzLnNjZW5lLnNjZW5lPy5pc0FjdGl2ZSgpKSB7XG4gICAgICAgICAgICB0aGlzLnNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0TGFiOiAoKSA9PiB0aGlzLnN0YXJ0TGFiKCksXG4gICAgICBzZWxlY3RSZWdpbWU6IChpZCkgPT4gdGhpcy5zZWxlY3RSZWdpbWUoaWQpLFxuICAgICAgbW91bnRDb3JlOiAoaWQpID0+IHRoaXMubW91bnRDb3JlKGlkKSxcbiAgICAgIG1vdW50Tm96emxlOiAoaWQpID0+IHRoaXMubW91bnROb3p6bGUoaWQpLFxuICAgICAgc2V0RXhwYW5zaW9uUmF0aW86IChyYXRpbykgPT4gdGhpcy5zZXRFeHBhbnNpb25SYXRpbyhyYXRpbyksXG4gICAgICBzdGFydFRlc3RGaXJlOiAoKSA9PiB0aGlzLnN0YXJ0VGVzdEZpcmUoKSxcbiAgICAgIGFib3J0VGVzdEZpcmU6ICgpID0+IHRoaXMuYWJvcnRUZXN0RmlyZSgpLFxuICAgICAgb3BlblRyaXZpYTogKCkgPT4gdGhpcy5vcGVuVHJpdmlhKCksXG4gICAgICBza2lwVHV0b3JpYWw6ICgpID0+IHRoaXMuc2tpcFR1dG9yaWFsKCksXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxufVxuXG5jb25zdCBhcHAgPSBuZXcgU3VwZXJzb25pY05venpsZUxhYkFwcCgpO1xuYXBwLmluaXQoKS5jYXRjaCgoZXJyKSA9PiB7XG4gIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBpbml0aWFsaXplIFN1cGVyc29uaWMgTm96emxlIExhYjonLCBlcnIpO1xufSk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgQ29uY2VwdENhcmQsXG4gIENvcmVJZCxcbiAgQ29yZVNwZWMsXG4gIE5venpsZUlkLFxuICBOb3p6bGVTcGVjLFxuICBSZWdpbWVJZCxcbiAgUmVnaW1lU3BlYyxcbiAgVHJpdmlhUXVlc3Rpb24sXG4gIFR1dG9yaWFsU3RlcCxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09SRV9TUEVDUzogUmVjb3JkPENvcmVJZCwgQ29yZVNwZWM+ID0ge1xuICB0dXJib2Zhbjoge1xuICAgIGlkOiAndHVyYm9mYW4nLFxuICAgIG5hbWU6ICdIaWdoLUJ5cGFzcyBUdXJib2ZhbicsXG4gICAgc2hvcnROYW1lOiAnVHVyYm9mYW4nLFxuICAgIGNhdGVnb3J5TGFiZWw6ICdBaXItQnJlYXRoaW5nIFx1MjAyMiBIaWdoIEVmZmljaWVuY3knLFxuICAgIGJ5cGFzc1JhdGlvOiAnMTAgOiAxJyxcbiAgICBuZWVkc0FpcjogdHJ1ZSxcbiAgICBjaGFtYmVyUHJlc3N1cmVBdG06IDMyLFxuICAgIGJhc2VJc3A6IDMyMDAsXG4gICAgYmFzZVRocnVzdEtuOiAxNDUsXG4gICAgbWFzc1RvbnM6IDMuNixcbiAgICBwbHVtZUNvbG9yOiAweDM4ZThmZixcbiAgICBjb3JlQ29sb3I6IDB4ZmZkMjdkLFxuICAgIHNwcml0ZUtleTogJ2NvcmVfdHVyYm9mYW4nLFxuICAgIHNwcml0ZVVybDogJ2Fzc2V0cy9zcHJpdGVzL2NvcmVfdHVyYm9mYW4ucG5nJyxcbiAgICBmbGlwWDogdHJ1ZSxcbiAgICBjZW50ZXJZTm9ybTogMC41MzUsXG4gICAgYXR0YWNoUmlnaHROb3JtOiAwLjkxLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQSBnaWFudCBmcm9udCBmYW4gcHVzaGVzIGh1Z2UgYW1vdW50cyBvZiBjb29sIGFpciBhcm91bmQgdGhlIGhvdCBjb3JlLiBTaXBzIGZ1ZWwgbGlrZSBhIGNoYW1waW9uIGluIHRoaWNrIHNlYS1sZXZlbCBhaXIsIGJ1dCBuZWVkcyBveHlnZW4hJyxcbiAgfSxcbiAgYWZ0ZXJidXJuZXI6IHtcbiAgICBpZDogJ2FmdGVyYnVybmVyJyxcbiAgICBuYW1lOiAnTG93LUJ5cGFzcyBBZnRlcmJ1cm5lcicsXG4gICAgc2hvcnROYW1lOiAnQWZ0ZXJidXJuZXInLFxuICAgIGNhdGVnb3J5TGFiZWw6ICdTdXBlcnNvbmljIEpldCBcdTIwMjIgSGlnaCBBbHRpdHVkZScsXG4gICAgYnlwYXNzUmF0aW86ICcwLjYgOiAxJyxcbiAgICBuZWVkc0FpcjogdHJ1ZSxcbiAgICBjaGFtYmVyUHJlc3N1cmVBdG06IDQ0LFxuICAgIGJhc2VJc3A6IDE3NTAsXG4gICAgYmFzZVRocnVzdEtuOiAxNzUsXG4gICAgbWFzc1RvbnM6IDIuMyxcbiAgICBwbHVtZUNvbG9yOiAweGZmOWIzOCxcbiAgICBjb3JlQ29sb3I6IDB4ZmZmMGI4LFxuICAgIHNwcml0ZUtleTogJ2NvcmVfYWZ0ZXJidXJuZXInLFxuICAgIHNwcml0ZVVybDogJ2Fzc2V0cy9zcHJpdGVzL2NvcmVfYWZ0ZXJidXJuZXIucG5nJyxcbiAgICBmbGlwWDogdHJ1ZSxcbiAgICBjZW50ZXJZTm9ybTogMC41LFxuICAgIGF0dGFjaFJpZ2h0Tm9ybTogMC45MSxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0luamVjdHMgZXh0cmEgZnVlbCBpbnRvIHRoZSBob3QgZXhoYXVzdCBmb3IgYmxhemluZyBzdXBlcnNvbmljIHRocnVzdCBpbiB0aGluIGhpZ2gtYWx0aXR1ZGUgYWlyLiBTdGlsbCBuZWVkcyBvdXRzaWRlIGFpciB0byBicmVhdGhlIScsXG4gIH0sXG4gIHJvY2tldDoge1xuICAgIGlkOiAncm9ja2V0JyxcbiAgICBuYW1lOiAnTGlxdWlkIFJvY2tldCBDb3JlJyxcbiAgICBzaG9ydE5hbWU6ICdMaXF1aWQgUm9ja2V0JyxcbiAgICBjYXRlZ29yeUxhYmVsOiAnU2VsZi1Db250YWluZWQgXHUyMDIyIFNwYWNlIFJlYWR5JyxcbiAgICBieXBhc3NSYXRpbzogJzAgOiAxIChMT1gpJyxcbiAgICBuZWVkc0FpcjogZmFsc2UsXG4gICAgY2hhbWJlclByZXNzdXJlQXRtOiAxMTAsXG4gICAgYmFzZUlzcDogNDU1LFxuICAgIGJhc2VUaHJ1c3RLbjogMzQwLFxuICAgIG1hc3NUb25zOiAxLjgsXG4gICAgcGx1bWVDb2xvcjogMHhiODdjZmYsXG4gICAgY29yZUNvbG9yOiAweGZmZjRkNixcbiAgICBzcHJpdGVLZXk6ICdjb3JlX3JvY2tldCcsXG4gICAgc3ByaXRlVXJsOiAnYXNzZXRzL3Nwcml0ZXMvY29yZV9yb2NrZXQucG5nJyxcbiAgICBmbGlwWDogZmFsc2UsXG4gICAgY2VudGVyWU5vcm06IDAuNTQ3LFxuICAgIGF0dGFjaFJpZ2h0Tm9ybTogMC45MyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0NhcnJpZXMgaXRzIG93biBsaXF1aWQgb3h5Z2VuIGFuZCBmdWVsISBGaXJlcyBhdCBmdWxsIHBvd2VyIGV2ZW4gaW4gdGhlIHRvdGFsIHZhY3V1bSBvZiBvdXRlciBzcGFjZSB3aXRoIGh1Z2UgdGhydXN0LXRvLXdlaWdodC4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IENPUkVfT1JERVI6IENvcmVJZFtdID0gWyd0dXJib2ZhbicsICdhZnRlcmJ1cm5lcicsICdyb2NrZXQnXTtcblxuZXhwb3J0IGNvbnN0IE5PWlpMRV9TUEVDUzogUmVjb3JkPE5venpsZUlkLCBOb3p6bGVTcGVjPiA9IHtcbiAgbmFycm93OiB7XG4gICAgaWQ6ICduYXJyb3cnLFxuICAgIG5hbWU6ICdOYXJyb3cgU2VhLUxldmVsIE5venpsZScsXG4gICAgc2hvcnROYW1lOiAnTmFycm93IChTZWEpJyxcbiAgICBkZWZhdWx0UmF0aW86IDQuMCxcbiAgICBtaW5SYXRpbzogMi4wLFxuICAgIG1heFJhdGlvOiAxNC4wLFxuICAgIG1hc3NUb25zOiAwLjQsXG4gICAgc3ByaXRlS2V5OiAnbm96emxlX25hcnJvdycsXG4gICAgc3ByaXRlVXJsOiAnYXNzZXRzL3Nwcml0ZXMvbm96emxlX25hcnJvdy5wbmcnLFxuICAgIGNlbnRlcllOb3JtOiAwLjU3NCxcbiAgICBhdHRhY2hMZWZ0Tm9ybTogMC4wNCxcbiAgICBleGl0UmlnaHROb3JtOiAwLjk3LFxuICAgIHN1bW1hcnk6XG4gICAgICAnQ29tcGFjdCB0aHJvYXQtdG8tZXhpdCBmbGFyZSBrZWVwcyBleGhhdXN0IHByZXNzdXJlIGhpZ2ggc28gdGhpY2sgc2VhLWxldmVsIGFpciBjYW5ub3QgY3J1c2ggdGhlIHBsdW1lLicsXG4gIH0sXG4gIG1lZGl1bToge1xuICAgIGlkOiAnbWVkaXVtJyxcbiAgICBuYW1lOiAnTWVkaXVtIEFsdGl0dWRlIEJlbGwnLFxuICAgIHNob3J0TmFtZTogJ01lZGl1bSBCZWxsJyxcbiAgICBkZWZhdWx0UmF0aW86IDE0LjAsXG4gICAgbWluUmF0aW86IDYuMCxcbiAgICBtYXhSYXRpbzogMjguMCxcbiAgICBtYXNzVG9uczogMC42NSxcbiAgICBzcHJpdGVLZXk6ICdub3p6bGVfbWVkaXVtJyxcbiAgICBzcHJpdGVVcmw6ICdhc3NldHMvc3ByaXRlcy9ub3p6bGVfbWVkaXVtLnBuZycsXG4gICAgY2VudGVyWU5vcm06IDAuNjA1LFxuICAgIGF0dGFjaExlZnROb3JtOiAwLjA0LFxuICAgIGV4aXRSaWdodE5vcm06IDAuOTcsXG4gICAgc3VtbWFyeTpcbiAgICAgICdCYWxhbmNlZCBwYXJhYm9saWMgYmVsbCBsZXRzIHN1cGVyc29uaWMgZ2FzIGV4cGFuZCBzbW9vdGhseSBpbiB0aGluIHN0cmF0b3NwaGVyaWMgYWlyLicsXG4gIH0sXG4gIHZhY3V1bToge1xuICAgIGlkOiAndmFjdXVtJyxcbiAgICBuYW1lOiAnV2lkZSBWYWN1dW0gQmVsbCcsXG4gICAgc2hvcnROYW1lOiAnVmFjdXVtIEJlbGwnLFxuICAgIGRlZmF1bHRSYXRpbzogMzguMCxcbiAgICBtaW5SYXRpbzogMjAuMCxcbiAgICBtYXhSYXRpbzogNTAuMCxcbiAgICBtYXNzVG9uczogMS4wNSxcbiAgICBzcHJpdGVLZXk6ICdub3p6bGVfdmFjdXVtJyxcbiAgICBzcHJpdGVVcmw6ICdhc3NldHMvc3ByaXRlcy9ub3p6bGVfdmFjdXVtLnBuZycsXG4gICAgY2VudGVyWU5vcm06IDAuNzQsXG4gICAgYXR0YWNoTGVmdE5vcm06IDAuMTYsXG4gICAgZXhpdFJpZ2h0Tm9ybTogMC44NSxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ01hc3NpdmUgd2lkZSBza2lydCBjYXB0dXJlcyBldmVyeSBsYXN0IGJpdCBvZiBleHBhbmRpbmcgc3VwZXJzb25pYyBnYXMgaW4gemVyby1wcmVzc3VyZSBzcGFjZVx1MjAxNGJ1dCBzdWZmZXJzIHZpb2xlbnQgc2hvY2sgYmFja3ByZXNzdXJlIGF0IHNlYSBsZXZlbCEnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IE5PWlpMRV9PUkRFUjogTm96emxlSWRbXSA9IFsnbmFycm93JywgJ21lZGl1bScsICd2YWN1dW0nXTtcblxuZXhwb3J0IGNvbnN0IFJFR0lNRV9TUEVDUzogUmVjb3JkPFJlZ2ltZUlkLCBSZWdpbWVTcGVjPiA9IHtcbiAgc2VhX2xldmVsOiB7XG4gICAgaWQ6ICdzZWFfbGV2ZWwnLFxuICAgIG5hbWU6ICdTZWEgTGV2ZWwgVGVzdCBTdGFuZCcsXG4gICAgc2hvcnROYW1lOiAnU2VhIExldmVsJyxcbiAgICBhbHRpdHVkZUxhYmVsOiAnMCBrbSBcdTIwMjIgMS4wIGF0bScsXG4gICAgYW1iaWVudFByZXNzdXJlQXRtOiAxLjAsXG4gICAgaWRlYWxSYXRpb01pbjogMi41LFxuICAgIGlkZWFsUmF0aW9NYXg6IDYuNSxcbiAgICBpZGVhbFJhdGlvQ2VudGVyOiA0LjUsXG4gICAgcmVjb21tZW5kZWRDb3JlOiAndHVyYm9mYW4nLFxuICAgIHJlY29tbWVuZGVkTm96emxlOiAnbmFycm93JyxcbiAgICBza3lUaW50OiAweDBiMWEyZSxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdUaGljaywgb3h5Z2VuLXJpY2ggYWlyIHB1c2hlcyBoYXJkIGFnYWluc3QgeW91ciBleGhhdXN0IHBsdW1lLiBIaWdoLWJ5cGFzcyB0dXJib2ZhbnMgc2lwIGZ1ZWwgZWZmaWNpZW50bHkgaGVyZSEnLFxuICAgIHBsYWluVGlwOiAnVXNlIGEgSGlnaC1CeXBhc3MgVHVyYm9mYW4gd2l0aCBhIE5hcnJvdyBOb3p6bGUgKHJhdGlvIH40OjEpIHRvIG1hdGNoIDEuMCBhdG0gYWlyLicsXG4gIH0sXG4gIGhpZ2hfYWx0aXR1ZGU6IHtcbiAgICBpZDogJ2hpZ2hfYWx0aXR1ZGUnLFxuICAgIG5hbWU6ICdTdHJhdG9zcGhlcmUgQ2hhbWJlcicsXG4gICAgc2hvcnROYW1lOiAnSGlnaCBBbHQnLFxuICAgIGFsdGl0dWRlTGFiZWw6ICcxNSBrbSBcdTIwMjIgMC4yIGF0bScsXG4gICAgYW1iaWVudFByZXNzdXJlQXRtOiAwLjIsXG4gICAgaWRlYWxSYXRpb01pbjogMTAuMCxcbiAgICBpZGVhbFJhdGlvTWF4OiAyMC4wLFxuICAgIGlkZWFsUmF0aW9DZW50ZXI6IDE0LjUsXG4gICAgcmVjb21tZW5kZWRDb3JlOiAnYWZ0ZXJidXJuZXInLFxuICAgIHJlY29tbWVuZGVkTm96emxlOiAnbWVkaXVtJyxcbiAgICBza3lUaW50OiAweDEwMTQzMCxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdUaGluIGhpZ2gtYWx0aXR1ZGUgYWlyIGV4ZXJ0cyBvbmx5IDIwJSBvZiBzZWEtbGV2ZWwgcHJlc3N1cmUuIEV4aGF1c3Qgd2FudHMgdG8gZXhwYW5kIHdpZGVyIScsXG4gICAgcGxhaW5UaXA6ICdQYWlyIGFuIEFmdGVyYnVybmVyIChvciBSb2NrZXQpIHdpdGggYSBNZWRpdW0gQmVsbCAocmF0aW8gfjE0OjEpIHRvIG1hdGNoIDAuMiBhdG0uJyxcbiAgfSxcbiAgdmFjdXVtOiB7XG4gICAgaWQ6ICd2YWN1dW0nLFxuICAgIG5hbWU6ICdOZWFyLVZhY3V1bSBTcGFjZSBCYXknLFxuICAgIHNob3J0TmFtZTogJ1ZhY3V1bScsXG4gICAgYWx0aXR1ZGVMYWJlbDogJzEyMCBrbSBcdTIwMjIgMC4wIGF0bScsXG4gICAgYW1iaWVudFByZXNzdXJlQXRtOiAwLjAsXG4gICAgaWRlYWxSYXRpb01pbjogMzAuMCxcbiAgICBpZGVhbFJhdGlvTWF4OiA1MC4wLFxuICAgIGlkZWFsUmF0aW9DZW50ZXI6IDQwLjAsXG4gICAgcmVjb21tZW5kZWRDb3JlOiAncm9ja2V0JyxcbiAgICByZWNvbW1lbmRlZE5venpsZTogJ3ZhY3V1bScsXG4gICAgc2t5VGludDogMHgwNTA4MTQsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnWmVybyBvdXRzaWRlIGFpciEgSmV0IGVuZ2luZXMgZmxhbWUgb3V0IHdpdGhvdXQgb3h5Z2VuXHUyMDE0b25seSBhIExpcXVpZCBSb2NrZXQgd2l0aCBhIGdpYW50IFZhY3V1bSBCZWxsIHRocml2ZXMgaGVyZS4nLFxuICAgIHBsYWluVGlwOiAnTW91bnQgdGhlIExpcXVpZCBSb2NrZXQgQ29yZSArIFdpZGUgVmFjdXVtIEJlbGwgKHJhdGlvIDM1XHUyMDEzNDg6MSkgZm9yIHBlYWsgU3BhY2UgSXNwIScsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgUkVHSU1FX09SREVSOiBSZWdpbWVJZFtdID0gWydzZWFfbGV2ZWwnLCAnaGlnaF9hbHRpdHVkZScsICd2YWN1dW0nXTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIGlkOiAnbW91bnRfY29yZScsXG4gICAgc3RlcE51bWJlcjogMSxcbiAgICB0aXRsZTogJ1N0ZXAgMTogTW91bnQgYW4gRW5naW5lIENvcmUnLFxuICAgIGJvZHk6ICdEcmFnIHRoZSBIaWdoLUJ5cGFzcyBUdXJib2ZhbiBvbnRvIHRoZSBnbG93aW5nIHRlc3QgcmlnXHUyMDE0b3Igc2ltcGx5IHRhcCBpdHMgY2FyZCBiZWxvdy4gQXQgU2VhIExldmVsICgxLjAgYXRtKSwgdGhpY2sgYWlyIGZlZWRzIHRoZSBnaWFudCBmcm9udCBmYW4hJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICdjb3JlJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbW91bnRfbm96emxlJyxcbiAgICBzdGVwTnVtYmVyOiAyLFxuICAgIHRpdGxlOiAnU3RlcCAyOiBBdHRhY2ggYW4gRXhoYXVzdCBOb3p6bGUnLFxuICAgIGJvZHk6ICdOb3cgZHJhZyBvciB0YXAgdGhlIE5hcnJvdyBTZWEtTGV2ZWwgTm96emxlLiBBIG5venpsZSBzaGFwZXMgaG93IGZhc3QgYW5kIHdpZGUgdGhlIGhvdCBleGhhdXN0IGdhcyBleHBhbmRzLicsXG4gICAgaGlnaGxpZ2h0VGFyZ2V0OiAnbm96emxlJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndHVuZV9yYXRpbycsXG4gICAgc3RlcE51bWJlcjogMyxcbiAgICB0aXRsZTogJ1N0ZXAgMzogTWF0Y2ggdGhlIEV4cGFuc2lvbiBSYXRpbycsXG4gICAgYm9keTogJ1NsaWRlIHRoZSBFeHBhbnNpb24gUmF0aW8gKFx1MDNCNSkgbmVhciA0LjU6MSBzbyBleGhhdXN0IHByZXNzdXJlIG1hdGNoZXMgdGhlIDEuMCBhdG0gb3V0c2lkZSBhaXIuIFRyeSBzbGlkaW5nIGl0IGhpZ2hlciBsYXRlciB0byBzZWUgTWFjaCBzaG9jayBkaWFtb25kcyEnLFxuICAgIGhpZ2hsaWdodFRhcmdldDogJ3NsaWRlcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2lnbml0ZScsXG4gICAgc3RlcE51bWJlcjogNCxcbiAgICB0aXRsZTogJ1N0ZXAgNDogSWduaXRlIFlvdXIgRmlyc3QgVGVzdCBGaXJpbmchJyxcbiAgICBib2R5OiAnUHJlc3MgSUdOSVRFIFRFU1QgdG8gZmlyZSB0aGUgZW5naW5lISBXYXRjaCB0aGUgZXhoYXVzdCBwbHVtZSBhbmQgdGVsZW1ldHJ5IGdhdWdlcywgdGhlbiBjZXJ0aWZ5IHRoaXMgYWx0aXR1ZGUgdG8gdW5sb2NrIHRoZSBTdHJhdG9zcGhlcmUuJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICdpZ25pdGUnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfQ0FSRFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRDYXJkPiA9IHtcbiAgZGVfbGF2YWw6IHtcbiAgICBpZDogJ2RlX2xhdmFsJyxcbiAgICBraWNrZXI6ICdORVcgQ09OQ0VQVCBcdTIwMjIgTk9aWkxFIFBIWVNJQ1MnLFxuICAgIHRpdGxlOiAnQ29udmVyZ2luZy1EaXZlcmdpbmcgKERlIExhdmFsKSBOb3p6bGUnLFxuICAgIGJvZHk6ICdXaHkgZG8gcm9ja2V0IG5venpsZXMgcGluY2ggbmFycm93IGluIHRoZSBtaWRkbGUgYW5kIHRoZW4gZmxhcmUgd2lkZT8gU3F1ZWV6aW5nIGhvdCBnYXMgdGhyb3VnaCB0aGUgbmFycm93IFwidGhyb2F0XCIgcHVzaGVzIGl0IHRvIHRoZSBzcGVlZCBvZiBzb3VuZCAoTWFjaCAxKS4gT25jZSBzdXBlcnNvbmljLCB3aWRlbmluZyB0aGUgYmVsbCBhY3R1YWxseSBtYWtlcyB0aGUgZ2FzIHNwZWVkIHVwIGV2ZW4gZmFzdGVyIScsXG4gICAgcGxhaW5FeGFtcGxlOlxuICAgICAgJ1RoaW5rIG9mIGEgZ2FyZGVuIGhvc2U6IHBpbmNoaW5nIGl0IHNwZWVkcyB1cCBzbG93IHdhdGVyLCBidXQgb25jZSBnYXMgYnJlYWtzIHRoZSBzb3VuZCBiYXJyaWVyLCBnaXZpbmcgaXQgcm9vbSB0byBleHBhbmQgcm9ja2V0cyBpdCB0byBNYWNoIDMrIScsXG4gIH0sXG4gIG92ZXJfZXhwYW5kZWQ6IHtcbiAgICBpZDogJ292ZXJfZXhwYW5kZWQnLFxuICAgIGtpY2tlcjogJ1BIRU5PTUVOT04gREVURUNURUQgXHUyMDIyIE9WRVItRVhQQU5TSU9OJyxcbiAgICB0aXRsZTogJ01hY2ggU2hvY2sgRGlhbW9uZHMgJiBCYWNrcHJlc3N1cmUhJyxcbiAgICBib2R5OiAnWW91ciBub3p6bGUgaXMgdG9vIHdpZGUgZm9yIHRoZSB0aGljayBvdXRzaWRlIGFpciEgVGhlIGV4aGF1c3QgZXhwYW5kcyB1bnRpbCBpdHMgcHJlc3N1cmUgZHJvcHMgQkVMT1cgdGhlIG91dHNpZGUgYWlyIHByZXNzdXJlLCBzbyB0aGUgYXRtb3NwaGVyZSBzcXVlZXplcyB0aGUgcGx1bWUgaW53YXJkIGxpa2UgYSB2aXNlXHUyMDE0Y3JlYXRpbmcgZ2xvd2luZyBNYWNoIHNob2NrIGRpYW1vbmRzLicsXG4gICAgcGxhaW5FeGFtcGxlOlxuICAgICAgJ0lmIG92ZXItZXhwYW5zaW9uIGdldHMgZXh0cmVtZSwgb3V0c2lkZSBhaXIgYWN0dWFsbHkgcHVzaGVzIGJhY2sgaW5zaWRlIHRoZSBiZWxsLCBjYXVzaW5nIHZpb2xlbnQgZW5naW5lIHN0dXR0ZXJzIGFuZCB0aHJ1c3QgbG9zcyEnLFxuICB9LFxuICB1bmRlcl9leHBhbmRlZDoge1xuICAgIGlkOiAndW5kZXJfZXhwYW5kZWQnLFxuICAgIGtpY2tlcjogJ1BIRU5PTUVOT04gREVURUNURUQgXHUyMDIyIFVOREVSLUVYUEFOU0lPTicsXG4gICAgdGl0bGU6ICdXYXN0ZWQgRW5lcmd5OiBVbmRlci1FeHBhbmRlZCBQbHVtZScsXG4gICAgYm9keTogJ1lvdXIgbm96emxlIGlzIHRvbyBuYXJyb3cgZm9yIHRoZSB0aGluIG91dHNpZGUgYWlyISBFeGhhdXN0IGxlYXZlcyB0aGUgbm96emxlIHN0aWxsIGF0IGhpZ2ggcHJlc3N1cmUgYW5kIGJhbGxvb25zIG91dHdhcmQgc2lkZXdheXMgaW5zdGVhZCBvZiBwdXNoaW5nIHN0cmFpZ2h0IGJhY2suJyxcbiAgICBwbGFpbkV4YW1wbGU6XG4gICAgICAnT25seSBnYXMgcHVzaGVkIHN0cmFpZ2h0IGJhY2t3YXJkIGdpdmVzIHlvdSBmb3J3YXJkIHRocnVzdFx1MjAxNHNpZGV3YXlzIGZsYXJpbmcgd2FzdGVzIHByZWNpb3VzIGZ1ZWwgZWZmaWNpZW5jeSAoSXNwKSEnLFxuICB9LFxuICBmbGFtZW91dDoge1xuICAgIGlkOiAnZmxhbWVvdXQnLFxuICAgIGtpY2tlcjogJ1NQQUNFIEZMSUdIVCBSVUxFIFx1MjAyMiBOTyBPWFlHRU4nLFxuICAgIHRpdGxlOiAnQWlyLUJyZWF0aGluZyBGbGFtZW91dCBpbiBWYWN1dW0hJyxcbiAgICBib2R5OiAnSmV0IHR1cmJvZmFucyBhbmQgYWZ0ZXJidXJuZXJzIHNjb29wIG94eWdlbiBmcm9tIHRoZSBhdG1vc3BoZXJlIHRvIGJ1cm4gZnVlbC4gQXQgMTIwIGttIGluIG5lYXItdmFjdXVtLCB0aGVyZSBpcyBubyBhaXIgdG8gYnJlYXRoZVx1MjAxNHNvIHRoZSBlbmdpbmUgY2Fubm90IGlnbml0ZSEnLFxuICAgIHBsYWluRXhhbXBsZTpcbiAgICAgICdTd2l0Y2ggdG8gdGhlIExpcXVpZCBSb2NrZXQgQ29yZTogcm9ja2V0cyBjYXJyeSB0aGVpciBvd24gdGFua3Mgb2YgbGlxdWlkIG94eWdlbiAoTE9YKSBzbyB0aGV5IGNhbiByb2FyIGluIHRoZSBlbXB0aW5lc3Mgb2Ygc3BhY2UuJyxcbiAgfSxcbiAgaGlnaF9hbHRpdHVkZV9pbnRybzoge1xuICAgIGlkOiAnaGlnaF9hbHRpdHVkZV9pbnRybycsXG4gICAga2lja2VyOiAnUkVHSU1FIFVOTE9DS0VEIFx1MjAyMiAxNSBLTSBTVFJBVE9TUEhFUkUnLFxuICAgIHRpdGxlOiAnVGhpbiBBaXIgQ2hhbmdlcyBFdmVyeXRoaW5nICgwLjIgYXRtKScsXG4gICAgYm9keTogJ1VwIGF0IDE1IGttLCBhaXIgcHJlc3N1cmUgaXMgb25seSAxLzV0aCBvZiBzZWEgbGV2ZWwuIEEgbmFycm93IHNlYS1sZXZlbCBub3p6bGUgd2lsbCBub3cgdW5kZXItZXhwYW5kLCBhbmQgYSBzbG93IGhpZ2gtYnlwYXNzIGZhbiBoYXMgbGVzcyBhaXIgdG8gZ3JhYi4gVHJ5IGEgTWVkaXVtIEJlbGwgYW5kIGZhc3RlciBzdXBlcnNvbmljIGNvcmUhJyxcbiAgICBwbGFpbkV4YW1wbGU6XG4gICAgICAnUmVhbCBmaWdodGVyIGpldHMgYW5kIHJvY2tldHMgdHJhbnNpdGlvbiB0byB3aWRlciBub3p6bGUgc2hhcGVzIGFzIHRoZXkgY2xpbWIgaW50byB0aGlubmVyIHNreS4nLFxuICB9LFxuICB2YWN1dW1faW50cm86IHtcbiAgICBpZDogJ3ZhY3V1bV9pbnRybycsXG4gICAga2lja2VyOiAnUkVHSU1FIFVOTE9DS0VEIFx1MjAyMiAxMjAgS00gU1BBQ0UgVkFDVVVNJyxcbiAgICB0aXRsZTogJ1dlbGNvbWUgdG8gWmVybyBBbWJpZW50IFByZXNzdXJlICgwLjAgYXRtKScsXG4gICAgYm9keTogJ1dpdGggemVybyBvdXRzaWRlIGFpciBwdXNoaW5nIGlud2FyZCwgeW91ciBleGhhdXN0IGNhbiBleHBhbmQgdGhyb3VnaCBhIG1hc3NpdmUgVmFjdXVtIEJlbGwgTm96emxlIHRvIHNxdWVlemUgb3V0IG1heGltdW0gU3BlY2lmaWMgSW1wdWxzZSAoSXNwKSB3aXRob3V0IGZlYXIgb2YgYmFja3ByZXNzdXJlIScsXG4gICAgcGxhaW5FeGFtcGxlOlxuICAgICAgJ1RoYXQgaXMgd2h5IHVwcGVyLXN0YWdlIHNwYWNlIHJvY2tldHMgaGF2ZSBodWdlLCBnbG93aW5nIGJlbGwgbm96emxlcyBjb21wYXJlZCB0byBmaXJzdC1zdGFnZSBsYXVuY2ggZW5naW5lcy4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX0lURU1TOiBBcnJheTx7IHRlcm06IHN0cmluZzsgZGVmOiBzdHJpbmcgfT4gPSBbXG4gIHtcbiAgICB0ZXJtOiAnQnlwYXNzIFJhdGlvIChUdXJib2ZhbnMpJyxcbiAgICBkZWY6ICdIb3cgbXVjaCBjb29sIGFpciBmbG93cyBhcm91bmQgdGhlIGhvdCBqZXQgY29yZSBjb21wYXJlZCB0byB0aHJvdWdoIGl0LiBBIGhpZ2ggYnlwYXNzIHJhdGlvICgxMDoxKSBtb3ZlcyBsb3RzIG9mIGFpciBnZW50bHksIHNhdmluZyBodWdlIGFtb3VudHMgb2YgZnVlbCBmb3IgYWlybGluZXJzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnU3BlY2lmaWMgSW1wdWxzZSAoSXNwKScsXG4gICAgZGVmOiAnRnVlbCBlZmZpY2llbmN5IGZvciBqZXRzIGFuZCByb2NrZXRzLCBtZWFzdXJlZCBpbiBzZWNvbmRzISBIaWdoZXIgSXNwIG1lYW5zIHlvdSBnZXQgbW9yZSBwdXNoIGZyb20gZXZlcnkga2lsb2dyYW0gb2YgcHJvcGVsbGFudC4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1RocnVzdC10by1XZWlnaHQgUmF0aW8gKFRXUiknLFxuICAgIGRlZjogJ0VuZ2luZSBwdXNoaW5nIGZvcmNlIGRpdmlkZWQgYnkgaXRzIG93biB3ZWlnaHQuIFJvY2tldHMgaGF2ZSBodWdlIFRXUiBzbyB0aGV5IGNhbiBibGFzdCBzdHJhaWdodCB1cCBvZmYgYSBsYXVuY2hwYWQuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdFeHBhbnNpb24gUmF0aW8gKFx1MDNCNSknLFxuICAgIGRlZjogJ1RoZSBhcmVhIG9mIHRoZSBub3p6bGUgZXhpdCBkaXZpZGVkIGJ5IHRoZSBhcmVhIG9mIGl0cyBuYXJyb3dlc3QgdGhyb2F0LiBIaWdoZXIgcmF0aW8gPSB3aWRlciBiZWxsIGZvciB0aGlubmVyIGFpciBvciBzcGFjZS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ092ZXItRXhwYW5kZWQgJiBTaG9jayBEaWFtb25kcycsXG4gICAgZGVmOiAnV2hlbiBhIG5venpsZSBpcyB0b28gd2lkZSBmb3IgdGhpY2sgYWlyLCBvdXRzaWRlIGFpciBwaW5jaGVzIHRoZSBwbHVtZSBpbndhcmQsIGZvcm1pbmcgYnJpZ2h0IHJlcGVhdGluZyBYLXNoYXBlZCBzaG9ja3dhdmVzIGNhbGxlZCBNYWNoIHNob2NrIGRpYW1vbmRzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnVW5kZXItRXhwYW5kZWQgUGx1bWUnLFxuICAgIGRlZjogJ1doZW4gYSBub3p6bGUgaXMgdG9vIG5hcnJvdyBmb3IgdGhpbiBhaXIgb3Igc3BhY2UsIGhpZ2gtcHJlc3N1cmUgZXhoYXVzdCBmbGFyZXMgb3V0IHNpZGV3YXlzIGFmdGVyIGxlYXZpbmcgdGhlIG5venpsZSwgd2FzdGluZyBmb3J3YXJkIHRocnVzdC4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRSSVZJQV9RVUVTVElPTlM6IFRyaXZpYVF1ZXN0aW9uW10gPSBbXG4gIHtcbiAgICBpZDogJ3FfYnlwYXNzJyxcbiAgICB0b3BpYzogJ0hpZ2gtQnlwYXNzIFR1cmJvZmFucycsXG4gICAgcXVlc3Rpb246ICdXaHkgZG8gY29tbWVyY2lhbCBhaXJsaW5lcnMgdXNlIHdpZGUgSGlnaC1CeXBhc3MgVHVyYm9mYW5zIGF0IGxvd2VyIGFsdGl0dWRlcz8nLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgICdNb3ZpbmcgYSBsYXJnZSBtYXNzIG9mIGNvb2wgYWlyIGdlbnRseSBnaXZlcyBtdWNoIGJldHRlciBmdWVsIGVmZmljaWVuY3kgKElzcCknLFxuICAgICAgJ1RoZXkgZG8gbm90IG5lZWQgb3h5Z2VuIGZyb20gdGhlIGF0bW9zcGhlcmUnLFxuICAgICAgJ1dpZGUgZmFucyBjcmVhdGUgbW9yZSBNYWNoIHNob2NrIGRpYW1vbmRzJyxcbiAgICBdLFxuICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdDb3JyZWN0ISBQdXNoaW5nIGEgaHVnZSB2b2x1bWUgb2YgYWlyIHNsaWdodGx5IGZhc3RlciB1c2VzIGZhciBsZXNzIGZ1ZWwgdGhhbiBibGFzdGluZyBhIHRpbnkgamV0IG9mIGdhcyBhdCBleHRyZW1lIHNwZWVkLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3FfdmFjdXVtX2JlbGwnLFxuICAgIHRvcGljOiAnVmFjdXVtIFJvY2tldCBOb3p6bGVzJyxcbiAgICBxdWVzdGlvbjogJ1doeSBkbyB1cHBlci1zdGFnZSBzcGFjZSByb2NrZXRzIGhhdmUgbXVjaCB3aWRlciBiZWxsIG5venpsZXMgdGhhbiBzZWEtbGV2ZWwgcm9ja2V0cz8nLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgICdUbyBob2xkIGV4dHJhIGZ1ZWwgaW5zaWRlIHRoZSBub3p6bGUgYmVsbCcsXG4gICAgICAnQmVjYXVzZSBzcGFjZSBoYXMgemVybyBhaXIgcHJlc3N1cmUsIGFsbG93aW5nIGZ1bGwgZXhwYW5zaW9uIGZvciBwZWFrIElzcCcsXG4gICAgICAnVG8gc2Nvb3AgdXAgc3BhY2UgYWlyIGludG8gdGhlIGVuZ2luZScsXG4gICAgXSxcbiAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgZXhwbGFuYXRpb246XG4gICAgICAnU3BvdCBvbiEgSW4gdmFjdXVtICgwIGF0bSksIG5vIG91dHNpZGUgYWlyIGNhbiBjcnVzaCB0aGUgcGx1bWUsIHNvIGEgaHVnZSBmbGFyZWQgYmVsbCBhY2NlbGVyYXRlcyBleGhhdXN0IHN0cmFpZ2h0IGJhY2t3YXJkIGZvciBtYXhpbXVtIGVmZmljaWVuY3kuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncV9zaG9ja19kaWFtb25kcycsXG4gICAgdG9waWM6ICdNYWNoIFNob2NrIERpYW1vbmRzJyxcbiAgICBxdWVzdGlvbjogJ1doYXQgY2F1c2VzIGJyaWdodCBNYWNoIHNob2NrIGRpYW1vbmRzIGFuZCBlbmdpbmUgc3R1dHRlciB3aGVuIGZpcmluZyBhIHdpZGUgdmFjdXVtIG5venpsZSBhdCBzZWEgbGV2ZWw/JyxcbiAgICBvcHRpb25zOiBbXG4gICAgICAnVGhlIGZ1ZWwgZnJlZXplcyBpbiB0aGljayBhaXInLFxuICAgICAgJ1RoaWNrIHNlYS1sZXZlbCBhaXIgc3F1ZWV6ZXMgdGhlIGxvdy1wcmVzc3VyZSBleGhhdXN0IGlud2FyZCAob3Zlci1leHBhbnNpb24pJyxcbiAgICAgICdUaGUgbm96emxlIHRocm9hdCBtZWx0cyBpbW1lZGlhdGVseScsXG4gICAgXSxcbiAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgZXhwbGFuYXRpb246XG4gICAgICAnRXhhY3RseSByaWdodCEgT3Zlci1leHBhbnNpb24gaGFwcGVucyB3aGVuIGV4aXQgcHJlc3N1cmUgZHJvcHMgYmVsb3cgYW1iaWVudCBhaXIgcHJlc3N1cmUsIHBpbmNoaW5nIHRoZSBwbHVtZSBpbnRvIHNob2Nrd2F2ZXMgYW5kIGNhdXNpbmcgYmFja3ByZXNzdXJlIHN0dXR0ZXIuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncV9pc3AnLFxuICAgIHRvcGljOiAnU3BlY2lmaWMgSW1wdWxzZSAoSXNwKScsXG4gICAgcXVlc3Rpb246ICdJbiBwbGFpbiBsYW5ndWFnZSwgd2hhdCBkb2VzIGEgaGlnaGVyIFNwZWNpZmljIEltcHVsc2UgKElzcCkgdGVsbCBhbiBhZXJvc3BhY2UgZW5naW5lZXI/JyxcbiAgICBvcHRpb25zOiBbXG4gICAgICAnVGhlIGVuZ2luZSBnZXRzIG1vcmUgdGhydXN0IG91dCBvZiBldmVyeSBkcm9wIG9mIGZ1ZWwgKGJldHRlciBtaWxlYWdlKScsXG4gICAgICAnVGhlIGVuZ2luZSBpcyBoZWF2aWVyIGFuZCBsb3VkZXInLFxuICAgICAgJ1RoZSBlbmdpbmUgY2FuIG9ubHkgcnVuIGF0IHNlYSBsZXZlbCcsXG4gICAgXSxcbiAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgZXhwbGFuYXRpb246XG4gICAgICAnWW91IGdvdCBpdCEgSXNwIGlzIGxpa2UgbWlsZXMtcGVyLWdhbGxvbiBmb3IgcHJvcHVsc2lvblx1MjAxNGhpZ2hlciBJc3AgbWVhbnMgeW91ciB2ZWhpY2xlIGdvZXMgZmFydGhlciBvbiB0aGUgc2FtZSBmdWVsIHRhbmsuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncV9yb2NrZXRfc3BhY2UnLFxuICAgIHRvcGljOiAnSmV0IHZzLiBSb2NrZXQnLFxuICAgIHF1ZXN0aW9uOiAnV2h5IGNhbiBhIExpcXVpZCBSb2NrZXQgZmlyZSBpbiBvdXRlciBzcGFjZSB3aGlsZSBhIFR1cmJvZmFuIGpldCBmbGFtZXMgb3V0PycsXG4gICAgb3B0aW9uczogW1xuICAgICAgJ1JvY2tldHMgc3BpbiB0aGVpciBmcm9udCBmYW5zIGZhc3RlcicsXG4gICAgICAnUm9ja2V0cyBjYXJyeSB0aGVpciBvd24gb3hpZGl6ZXIgKGxpa2UgbGlxdWlkIG94eWdlbikgb25ib2FyZCcsXG4gICAgICAnU3BhY2UgYWN0dWFsbHkgaGFzIHBsZW50eSBvZiBoaWRkZW4gYWlyIGZvciByb2NrZXRzJyxcbiAgICBdLFxuICAgIGNvcnJlY3RJbmRleDogMSxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdSaWdodCEgSmV0cyBicmVhdGhlIGF0bW9zcGhlcmljIG94eWdlbiwgd2hlcmVhcyByb2NrZXRzIHBhY2sgYm90aCBmdWVsIGFuZCBveGlkaXplciBpbnNpZGUgdGhlaXIgdGFua3MuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncV91bmRlcl9leHBhbmRlZCcsXG4gICAgdG9waWM6ICdVbmRlci1FeHBhbmRlZCBQbHVtZXMnLFxuICAgIHF1ZXN0aW9uOiAnV2hhdCBoYXBwZW5zIGlmIHlvdSBmaXJlIGEgbmFycm93IHNlYS1sZXZlbCBub3p6bGUgaW4gb3V0ZXIgc3BhY2U/JyxcbiAgICBvcHRpb25zOiBbXG4gICAgICAnVGhlIGV4aGF1c3QgZmxhcmVzIG91dCBzaWRld2F5cyAodW5kZXItZXhwYW5kZWQpLCB3YXN0aW5nIGVuZXJneScsXG4gICAgICAnT3V0c2lkZSBhaXIgY3J1c2hlcyB0aGUgcGx1bWUgaW53YXJkJyxcbiAgICAgICdUaGUgZW5naW5lIHByb2R1Y2VzIGluZmluaXRlIFNwZWNpZmljIEltcHVsc2UnLFxuICAgIF0sXG4gICAgY29ycmVjdEluZGV4OiAwLFxuICAgIGV4cGxhbmF0aW9uOlxuICAgICAgJ0NvcnJlY3QhIFdpdGhvdXQgYSB3aWRlciBiZWxsIHRvIGd1aWRlIHRoZSBleHBhbmRpbmcgZ2FzIHN0cmFpZ2h0IGJhY2t3YXJkLCB0aGUgaGlnaC1wcmVzc3VyZSBwbHVtZSBiYWxsb29ucyBzaWRld2F5cyBhbmQgbG9zZXMgZWZmaWNpZW5jeS4nLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBDT1JFX1NQRUNTLCBOT1paTEVfU1BFQ1MsIFJFR0lNRV9TUEVDUyB9IGZyb20gJy4uL2RhdGEvcHJvcHVsc2lvbkRhdGEnO1xuaW1wb3J0IHsgQ29yZUlkLCBOb3p6bGVJZCwgUGx1bWVNb2RlLCBSZWdpbWVJZCwgVGVsZW1ldHJ5U25hcHNob3QgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlVGVsZW1ldHJ5KFxuICByZWdpbWVJZDogUmVnaW1lSWQsXG4gIGNvcmVJZDogQ29yZUlkIHwgbnVsbCxcbiAgbm96emxlSWQ6IE5venpsZUlkIHwgbnVsbCxcbiAgZXhwYW5zaW9uUmF0aW86IG51bWJlcixcbiAgaXNwQm9vc3RBY3RpdmU6IGJvb2xlYW5cbik6IFRlbGVtZXRyeVNuYXBzaG90IHtcbiAgY29uc3QgcmVnaW1lID0gUkVHSU1FX1NQRUNTW3JlZ2ltZUlkXTtcbiAgY29uc3QgcGEgPSByZWdpbWUuYW1iaWVudFByZXNzdXJlQXRtO1xuXG4gIGlmICghY29yZUlkIHx8ICFub3p6bGVJZCkge1xuICAgIHJldHVybiB7XG4gICAgICByZWdpbWU6IHJlZ2ltZUlkLFxuICAgICAgY29yZUlkLFxuICAgICAgbm96emxlSWQsXG4gICAgICBleHBhbnNpb25SYXRpbyxcbiAgICAgIGFtYmllbnRQcmVzc3VyZUF0bTogcGEsXG4gICAgICBleGl0UHJlc3N1cmVBdG06IDAsXG4gICAgICBwcmVzc3VyZVJhdGlvOiAxLFxuICAgICAgcGx1bWVNb2RlOiAnaWRsZScsXG4gICAgICBpc3A6IDAsXG4gICAgICB0aHJ1c3RLbjogMCxcbiAgICAgIHR3cjogMCxcbiAgICAgIGVmZmljaWVuY3lQY3Q6IDAsXG4gICAgICBzdHV0dGVySW50ZW5zaXR5OiAwLFxuICAgICAgZGlhbW9uZENvdW50OiAwLFxuICAgICAgZmxhcmVGYWN0b3I6IDEsXG4gICAgICBzY29yZUVzdGltYXRlOiAwLFxuICAgICAgc3RhdHVzSGVhZGxpbmU6ICFjb3JlSWRcbiAgICAgICAgPyAnTW91bnQgYW4gRW5naW5lIENvcmUgb24gdGhlIFRlc3QgUmlnJ1xuICAgICAgICA6ICdBdHRhY2ggYW4gRXhoYXVzdCBOb3p6bGUgdG8gQ29tcGxldGUgQXNzZW1ibHknLFxuICAgICAgc3RhdHVzRXhwbGFuYXRpb246IHJlZ2ltZS5wbGFpblRpcCxcbiAgICB9O1xuICB9XG5cbiAgY29uc3QgY29yZSA9IENPUkVfU1BFQ1NbY29yZUlkXTtcbiAgY29uc3Qgbm96emxlID0gTk9aWkxFX1NQRUNTW25venpsZUlkXTtcblxuICAvLyBWYWN1dW0gZmxhbWVvdXQgZm9yIGFpci1icmVhdGhpbmcgamV0IGVuZ2luZXNcbiAgaWYgKGNvcmUubmVlZHNBaXIgJiYgcGEgPD0gMC4wMDEpIHtcbiAgICByZXR1cm4ge1xuICAgICAgcmVnaW1lOiByZWdpbWVJZCxcbiAgICAgIGNvcmVJZCxcbiAgICAgIG5venpsZUlkLFxuICAgICAgZXhwYW5zaW9uUmF0aW8sXG4gICAgICBhbWJpZW50UHJlc3N1cmVBdG06IHBhLFxuICAgICAgZXhpdFByZXNzdXJlQXRtOiAwLFxuICAgICAgcHJlc3N1cmVSYXRpbzogMCxcbiAgICAgIHBsdW1lTW9kZTogJ2ZsYW1lb3V0JyxcbiAgICAgIGlzcDogMCxcbiAgICAgIHRocnVzdEtuOiAwLFxuICAgICAgdHdyOiAwLFxuICAgICAgZWZmaWNpZW5jeVBjdDogMCxcbiAgICAgIHN0dXR0ZXJJbnRlbnNpdHk6IDAuNDUsXG4gICAgICBkaWFtb25kQ291bnQ6IDAsXG4gICAgICBmbGFyZUZhY3RvcjogMC42LFxuICAgICAgc2NvcmVFc3RpbWF0ZTogMTAsXG4gICAgICBzdGF0dXNIZWFkbGluZTogJ0ZMQU1FT1VUIFx1MjAxNCBOTyBPWFlHRU4gSU4gVkFDVVVNIScsXG4gICAgICBzdGF0dXNFeHBsYW5hdGlvbjpcbiAgICAgICAgJ0Fpci1icmVhdGhpbmcgamV0cyBuZWVkIG91dHNpZGUgb3h5Z2VuLiBTd2l0Y2ggdG8gdGhlIExpcXVpZCBSb2NrZXQgQ29yZSB0byBmaXJlIGluIHNwYWNlIScsXG4gICAgfTtcbiAgfVxuXG4gIC8vIENvbXB1dGUgbm96emxlIGV4aXQgcHJlc3N1cmUgUGUgKGF0bSkgdXNpbmcgYSBzbW9vdGggaXNlbnRyb3BpYy1pbnNwaXJlZCBjdXJ2ZVxuICAvLyBDYWxpYnJhdGVkIHNvOlxuICAvLyAgIHJhdGlvIH40LjUgLT4gUGUgfjEuMCBhdG0gKG1hdGNoZXMgc2VhIGxldmVsKVxuICAvLyAgIHJhdGlvIH4xNC41IC0+IFBlIH4wLjIwIGF0bSAobWF0Y2hlcyBzdHJhdG9zcGhlcmUpXG4gIC8vICAgcmF0aW8gfjQwIC0+IFBlIH4wLjA1IGF0bSAob3B0aW1hbCB2YWN1dW0gZXhwYW5zaW9uKVxuICBjb25zdCBjbGFtcGVkUmF0aW8gPSBNYXRoLm1heCgyLCBNYXRoLm1pbig1MCwgZXhwYW5zaW9uUmF0aW8pKTtcbiAgY29uc3QgY29yZVByZXNzdXJlU2NhbGUgPSBjb3JlSWQgPT09ICdyb2NrZXQnID8gMS4wOCA6IGNvcmVJZCA9PT0gJ2FmdGVyYnVybmVyJyA/IDEuMCA6IDAuOTQ7XG4gIGNvbnN0IHBlID0gTWF0aC5tYXgoMC4wMiwgNy42ICogY29yZVByZXNzdXJlU2NhbGUgKiBNYXRoLnBvdyhjbGFtcGVkUmF0aW8sIC0xLjM1KSk7XG5cbiAgLy8gQ2xhc3NpZnkgcGx1bWUgbWF0Y2ggJiBleHBhbnNpb24gc3RhdGVcbiAgbGV0IHBsdW1lTW9kZTogUGx1bWVNb2RlID0gJ21hdGNoZWQnO1xuICBsZXQgcHJlc3N1cmVNYXRjaFNjb3JlID0gMS4wOyAvLyAwLi4xXG4gIGxldCBzdHV0dGVySW50ZW5zaXR5ID0gMDtcbiAgbGV0IGRpYW1vbmRDb3VudCA9IDA7XG4gIGxldCBmbGFyZUZhY3RvciA9IDEuMDtcbiAgbGV0IHByZXNzdXJlUmF0aW8gPSBwYSA+IDAuMDAxID8gcGUgLyBwYSA6IHBlIC8gMC4wNDtcblxuICBpZiAocGEgPD0gMC4wMDEpIHtcbiAgICAvLyBOZWFyLXZhY3V1bTogaGlnaGVyIGV4cGFuc2lvbiByYXRpbyBhcHByb2FjaGVzIGlkZWFsIGV4cGFuc2lvblxuICAgIGlmIChjbGFtcGVkUmF0aW8gPj0gMzApIHtcbiAgICAgIHBsdW1lTW9kZSA9ICdtYXRjaGVkJztcbiAgICAgIHByZXNzdXJlTWF0Y2hTY29yZSA9IDAuODggKyAwLjEyICogTWF0aC5taW4oMSwgKGNsYW1wZWRSYXRpbyAtIDMwKSAvIDE2KTtcbiAgICAgIGZsYXJlRmFjdG9yID0gMS4wNiArICg1MCAtIGNsYW1wZWRSYXRpbykgKiAwLjAwNjtcbiAgICAgIGRpYW1vbmRDb3VudCA9IDE7XG4gICAgfSBlbHNlIHtcbiAgICAgIHBsdW1lTW9kZSA9ICd1bmRlcl9leHBhbmRlZCc7XG4gICAgICBjb25zdCBkZWZpY2l0ID0gKDMwIC0gY2xhbXBlZFJhdGlvKSAvIDI4OyAvLyAwLi4xXG4gICAgICBwcmVzc3VyZU1hdGNoU2NvcmUgPSBNYXRoLm1heCgwLjQ1LCAwLjg2IC0gZGVmaWNpdCAqIDAuNDIpO1xuICAgICAgZmxhcmVGYWN0b3IgPSAxLjI1ICsgZGVmaWNpdCAqIDAuODU7XG4gICAgICBkaWFtb25kQ291bnQgPSAyO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBwcmVzc3VyZVJhdGlvID0gcGUgLyBwYTtcbiAgICBpZiAocHJlc3N1cmVSYXRpbyA+PSAwLjc4ICYmIHByZXNzdXJlUmF0aW8gPD0gMS4yOCkge1xuICAgICAgcGx1bWVNb2RlID0gJ21hdGNoZWQnO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguYWJzKE1hdGgubG9nKHByZXNzdXJlUmF0aW8pKSAvIDAuMjU7XG4gICAgICBwcmVzc3VyZU1hdGNoU2NvcmUgPSBNYXRoLm1heCgwLjg2LCAxLjAgLSBkaXN0ICogMC4xNCk7XG4gICAgICBmbGFyZUZhY3RvciA9IDAuOTYgKyAocHJlc3N1cmVSYXRpbyAtIDEpICogMC4yMjtcbiAgICAgIGRpYW1vbmRDb3VudCA9IE1hdGguYWJzKHByZXNzdXJlUmF0aW8gLSAxKSA+IDAuMSA/IDMgOiAyO1xuICAgIH0gZWxzZSBpZiAocHJlc3N1cmVSYXRpbyA8IDAuNzgpIHtcbiAgICAgIGNvbnN0IHNldmVyaXR5ID0gTWF0aC5taW4oMSwgKDAuNzggLSBwcmVzc3VyZVJhdGlvKSAvIDAuNTYpO1xuICAgICAgaWYgKHByZXNzdXJlUmF0aW8gPCAwLjQ1KSB7XG4gICAgICAgIHBsdW1lTW9kZSA9ICdzZXZlcmVfb3Zlcl9leHBhbmRlZCc7XG4gICAgICAgIHN0dXR0ZXJJbnRlbnNpdHkgPSBNYXRoLm1pbigxLCAwLjQ1ICsgc2V2ZXJpdHkgKiAwLjU1KTtcbiAgICAgICAgcHJlc3N1cmVNYXRjaFNjb3JlID0gTWF0aC5tYXgoMC4yMiwgMC41NiAtIHNldmVyaXR5ICogMC4zNik7XG4gICAgICAgIGRpYW1vbmRDb3VudCA9IDc7XG4gICAgICAgIGZsYXJlRmFjdG9yID0gMC41MjtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHBsdW1lTW9kZSA9ICdvdmVyX2V4cGFuZGVkJztcbiAgICAgICAgc3R1dHRlckludGVuc2l0eSA9IHNldmVyaXR5ICogMC4zMjtcbiAgICAgICAgcHJlc3N1cmVNYXRjaFNjb3JlID0gTWF0aC5tYXgoMC41NCwgMC44NSAtIHNldmVyaXR5ICogMC4zKTtcbiAgICAgICAgZGlhbW9uZENvdW50ID0gNTtcbiAgICAgICAgZmxhcmVGYWN0b3IgPSAwLjcyO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBwbHVtZU1vZGUgPSAndW5kZXJfZXhwYW5kZWQnO1xuICAgICAgY29uc3QgZXhjZXNzID0gTWF0aC5taW4oMSwgKHByZXNzdXJlUmF0aW8gLSAxLjI4KSAvIDIuMik7XG4gICAgICBwcmVzc3VyZU1hdGNoU2NvcmUgPSBNYXRoLm1heCgwLjQ4LCAwLjg2IC0gZXhjZXNzICogMC4zOCk7XG4gICAgICBmbGFyZUZhY3RvciA9IDEuMjUgKyBleGNlc3MgKiAwLjg1O1xuICAgICAgZGlhbW9uZENvdW50ID0gMztcbiAgICB9XG4gIH1cblxuICAvLyBDb3JlIHN1aXRhYmlsaXR5IGZvciB0aGUgZmxpZ2h0IHJlZ2ltZVxuICBsZXQgY29yZUZpdCA9IDEuMDtcbiAgbGV0IGNvcmVOb3RlID0gJyc7XG4gIGlmIChyZWdpbWVJZCA9PT0gJ3NlYV9sZXZlbCcpIHtcbiAgICBpZiAoY29yZUlkID09PSAndHVyYm9mYW4nKSB7XG4gICAgICBjb3JlRml0ID0gMS4wO1xuICAgIH0gZWxzZSBpZiAoY29yZUlkID09PSAnYWZ0ZXJidXJuZXInKSB7XG4gICAgICBjb3JlRml0ID0gMC44NDtcbiAgICAgIGNvcmVOb3RlID0gJ1R1cmJvZmFucyBzaXAgd2F5IGxlc3MgZnVlbCBhdCBTZWEgTGV2ZWwhJztcbiAgICB9IGVsc2Uge1xuICAgICAgY29yZUZpdCA9IDAuNzY7XG4gICAgICBjb3JlTm90ZSA9ICdSb2NrZXRzIGJ1cm4gcHJvcGVsbGFudCBmYXN0IGF0IFNlYSBMZXZlbFx1MjAxNHRyeSBhIFR1cmJvZmFuISc7XG4gICAgfVxuICB9IGVsc2UgaWYgKHJlZ2ltZUlkID09PSAnaGlnaF9hbHRpdHVkZScpIHtcbiAgICBpZiAoY29yZUlkID09PSAnYWZ0ZXJidXJuZXInKSB7XG4gICAgICBjb3JlRml0ID0gMS4wO1xuICAgIH0gZWxzZSBpZiAoY29yZUlkID09PSAncm9ja2V0Jykge1xuICAgICAgY29yZUZpdCA9IDAuOTQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvcmVGaXQgPSAwLjc0O1xuICAgICAgY29yZU5vdGUgPSAnVGhpbiBhaXIgc3RhcnZlcyB0aGUgd2lkZSBUdXJib2Zhblx1MjAxNHRyeSBBZnRlcmJ1cm5lciBvciBSb2NrZXQhJztcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgLy8gVmFjdXVtIChyb2NrZXQgb25seSByZWFjaGVzIGhlcmUpXG4gICAgY29yZUZpdCA9IDEuMDtcbiAgfVxuXG4gIC8vIE5venpsZSBoYXJkd2FyZSBtYXRjaCBib251cyAoZW5jb3VyYWdlcyBzbmFwcGluZyB0aGUgcmlnaHQgYmVsbCBmYW1pbHkgdG9vKVxuICBjb25zdCBub3p6bGVJblJhbmdlID1cbiAgICBjbGFtcGVkUmF0aW8gPj0gbm96emxlLm1pblJhdGlvICYmIGNsYW1wZWRSYXRpbyA8PSBub3p6bGUubWF4UmF0aW8gPyAxLjAgOiAwLjkyO1xuXG4gIGNvbnN0IGJvb3N0TXVsdCA9IGlzcEJvb3N0QWN0aXZlID8gMS4xNSA6IDEuMDtcblxuICAvLyBBbHRpdHVkZSBhaXIgZGVuc2l0eSBwZW5hbHR5IGZvciBhaXItYnJlYXRoZXJzIGF0IGhpZ2ggYWx0aXR1ZGVcbiAgY29uc3QgYWlyRGVuc2l0eVRocnVzdE11bHQgPVxuICAgIGNvcmUubmVlZHNBaXIgJiYgcmVnaW1lSWQgPT09ICdoaWdoX2FsdGl0dWRlJ1xuICAgICAgPyBjb3JlSWQgPT09ICd0dXJib2ZhbidcbiAgICAgICAgPyAwLjUyXG4gICAgICAgIDogMC44NlxuICAgICAgOiAxLjA7XG5cbiAgY29uc3QgZWZmUmF0aW8gPSBNYXRoLm1pbihcbiAgICAxLjE1LFxuICAgIHByZXNzdXJlTWF0Y2hTY29yZSAqICgwLjY1ICsgMC4zNSAqIGNvcmVGaXQpICogbm96emxlSW5SYW5nZSAqIGJvb3N0TXVsdFxuICApO1xuICBjb25zdCBpc3AgPSBNYXRoLnJvdW5kKGNvcmUuYmFzZUlzcCAqIGVmZlJhdGlvKTtcbiAgY29uc3QgdGhydXN0S24gPSBNYXRoLnJvdW5kKFxuICAgIGNvcmUuYmFzZVRocnVzdEtuICpcbiAgICAgIGFpckRlbnNpdHlUaHJ1c3RNdWx0ICpcbiAgICAgICgwLjU1ICsgMC40NSAqIHByZXNzdXJlTWF0Y2hTY29yZSkgKlxuICAgICAgKDEgLSBzdHV0dGVySW50ZW5zaXR5ICogMC4zOCkgKlxuICAgICAgKGlzcEJvb3N0QWN0aXZlID8gMS4wOCA6IDEuMClcbiAgKTtcbiAgY29uc3QgdG90YWxNYXNzVG9ucyA9IGNvcmUubWFzc1RvbnMgKyBub3p6bGUubWFzc1RvbnM7XG4gIGNvbnN0IHR3ciA9IE51bWJlcigodGhydXN0S24gLyAodG90YWxNYXNzVG9ucyAqIDkuODEpKS50b0ZpeGVkKDEpKTtcbiAgY29uc3QgZWZmaWNpZW5jeVBjdCA9IE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZChwcmVzc3VyZU1hdGNoU2NvcmUgKiBjb3JlRml0ICogbm96emxlSW5SYW5nZSAqIDEwMCAqIChpc3BCb29zdEFjdGl2ZSA/IDEuMDggOiAxLjApKSk7XG5cbiAgY29uc3Qgc2NvcmVFc3RpbWF0ZSA9IE1hdGgubWluKFxuICAgIDEwMCxcbiAgICBNYXRoLnJvdW5kKFxuICAgICAgcHJlc3N1cmVNYXRjaFNjb3JlICogNjQgK1xuICAgICAgICBjb3JlRml0ICogMjggK1xuICAgICAgICBub3p6bGVJblJhbmdlICogOCArXG4gICAgICAgIChpc3BCb29zdEFjdGl2ZSA/IDYgOiAwKSAtXG4gICAgICAgIHN0dXR0ZXJJbnRlbnNpdHkgKiAxOFxuICAgIClcbiAgKTtcblxuICBsZXQgc3RhdHVzSGVhZGxpbmUgPSAnJztcbiAgbGV0IHN0YXR1c0V4cGxhbmF0aW9uID0gJyc7XG5cbiAgaWYgKHBsdW1lTW9kZSA9PT0gJ21hdGNoZWQnKSB7XG4gICAgc3RhdHVzSGVhZGxpbmUgPSAnUFJFU1NVUkUgTUFUQ0hFRCBcdTIwMTQgT1BUSU1BTCBTVVBFUlNPTklDIFBMVU1FJztcbiAgICBzdGF0dXNFeHBsYW5hdGlvbiA9XG4gICAgICBjb3JlTm90ZSB8fFxuICAgICAgYEV4aXQgcHJlc3N1cmUgKCR7cGUudG9GaXhlZCgyKX0gYXRtKSBtYXRjaGVzIGFtYmllbnQgYWlyICgke3BhLnRvRml4ZWQoMil9IGF0bSkgZm9yIHBlYWsgSXNwIWA7XG4gIH0gZWxzZSBpZiAocGx1bWVNb2RlID09PSAnc2V2ZXJlX292ZXJfZXhwYW5kZWQnKSB7XG4gICAgc3RhdHVzSGVhZGxpbmUgPSAnU0VWRVJFIE9WRVItRVhQQU5TSU9OIFx1MjAxNCBCQUNLUFJFU1NVUkUgU1RVVFRFUiEnO1xuICAgIHN0YXR1c0V4cGxhbmF0aW9uID0gYE5venpsZSBpcyB3YXkgdG9vIHdpZGUgZm9yICR7cGEudG9GaXhlZCgxKX0gYXRtIGFpciEgU2hvY2t3YXZlcyBzbGFtIGJhY2sgaW50byB0aGUgYmVsbCwgY3V0dGluZyB0aHJ1c3QuYDtcbiAgfSBlbHNlIGlmIChwbHVtZU1vZGUgPT09ICdvdmVyX2V4cGFuZGVkJykge1xuICAgIHN0YXR1c0hlYWRsaW5lID0gJ09WRVItRVhQQU5ERUQgXHUyMDE0IE1BQ0ggU0hPQ0sgRElBTU9ORFMnO1xuICAgIHN0YXR1c0V4cGxhbmF0aW9uID0gYE91dHNpZGUgYWlyICgke3BhLnRvRml4ZWQoMSl9IGF0bSkgcGluY2hlcyB0aGUgcGx1bWUgaW53YXJkLiBMb3dlciB0aGUgZXhwYW5zaW9uIHJhdGlvIChcdTAzQjUpIHRvIHNtb290aCBpdCBvdXQhYDtcbiAgfSBlbHNlIHtcbiAgICBzdGF0dXNIZWFkbGluZSA9ICdVTkRFUi1FWFBBTkRFRCBcdTIwMTQgUExVTUUgRkxBUklORyBXSURFJztcbiAgICBzdGF0dXNFeHBsYW5hdGlvbiA9IGBFeGhhdXN0IHByZXNzdXJlICgke3BlLnRvRml4ZWQoMil9IGF0bSkgZXhjZWVkcyB0aGluIGFpciAoJHtwYS50b0ZpeGVkKDEpfSBhdG0pLiBXaWRlbiB0aGUgbm96emxlIChoaWdoZXIgXHUwM0I1KSB0byBjYXB0dXJlIGxvc3QgdGhydXN0IWA7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHJlZ2ltZTogcmVnaW1lSWQsXG4gICAgY29yZUlkLFxuICAgIG5venpsZUlkLFxuICAgIGV4cGFuc2lvblJhdGlvOiBjbGFtcGVkUmF0aW8sXG4gICAgYW1iaWVudFByZXNzdXJlQXRtOiBwYSxcbiAgICBleGl0UHJlc3N1cmVBdG06IHBlLFxuICAgIHByZXNzdXJlUmF0aW8sXG4gICAgcGx1bWVNb2RlLFxuICAgIGlzcCxcbiAgICB0aHJ1c3RLbixcbiAgICB0d3IsXG4gICAgZWZmaWNpZW5jeVBjdCxcbiAgICBzdHV0dGVySW50ZW5zaXR5LFxuICAgIGRpYW1vbmRDb3VudCxcbiAgICBmbGFyZUZhY3RvcixcbiAgICBzY29yZUVzdGltYXRlOiBNYXRoLm1heCgwLCBzY29yZUVzdGltYXRlKSxcbiAgICBzdGF0dXNIZWFkbGluZSxcbiAgICBzdGF0dXNFeHBsYW5hdGlvbixcbiAgfTtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgeyBUZWxlbWV0cnlTbmFwc2hvdCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBub2lzZUJ1ZmZlcjogQXVkaW9CdWZmZXIgfCBudWxsID0gbnVsbDtcblxuICAvLyBDb250aW51b3VzIGVuZ2luZSBidXJuIHN5bnRoIG5vZGVzXG4gIHByaXZhdGUgYnVybkFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIG5vaXNlU291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBub2lzZUZpbHRlcjogQmlxdWFkRmlsdGVyTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIG5vaXNlR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzdWJPc2M6IE9zY2lsbGF0b3JOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3ViR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzdHV0dGVyVGltZXIgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3N1cGVyc29uaWNfbm96emxlX2xhYl9tdXRlJyxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHVubG9ja0FuZFN0YXJ0QmdtKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoeyBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2xhYi5tcDMnIH0pO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI2LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBJZ25vcmUgaWYgQkdNIGZhaWxzIHRvIGRlY29kZSBpbiBoZWFkbGVzcyBlbnZcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbmV4dCA9ICF0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmF1ZGlvLnNldE11dGVkKG5leHQpO1xuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdHgoKTogeyBjdHg6IEF1ZGlvQ29udGV4dDsgb3V0OiBHYWluTm9kZSB9IHwgbnVsbCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBjdHgucmVzdW1lKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH1cbiAgICByZXR1cm4geyBjdHgsIG91dCB9O1xuICB9XG5cbiAgcHJpdmF0ZSBlbnN1cmVOb2lzZUJ1ZmZlcihjdHg6IEF1ZGlvQ29udGV4dCk6IEF1ZGlvQnVmZmVyIHtcbiAgICBpZiAodGhpcy5ub2lzZUJ1ZmZlciAmJiB0aGlzLm5vaXNlQnVmZmVyLnNhbXBsZVJhdGUgPT09IGN0eC5zYW1wbGVSYXRlKSB7XG4gICAgICByZXR1cm4gdGhpcy5ub2lzZUJ1ZmZlcjtcbiAgICB9XG4gICAgY29uc3QgbGVuID0gY3R4LnNhbXBsZVJhdGUgKiAyO1xuICAgIGNvbnN0IGJ1ZiA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgbGVuLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgZGF0YSA9IGJ1Zi5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICBsZXQgbGFzdCA9IDA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBsZW47IGkrKykge1xuICAgICAgY29uc3Qgd2hpdGUgPSBNYXRoLnJhbmRvbSgpICogMiAtIDE7XG4gICAgICBsYXN0ID0gKGxhc3QgKyAwLjA4ICogd2hpdGUpIC8gMS4wODtcbiAgICAgIGRhdGFbaV0gPSBNYXRoLm1heCgtMSwgTWF0aC5taW4oMSwgbGFzdCAqIDMuMiArIHdoaXRlICogMC4yNSkpO1xuICAgIH1cbiAgICB0aGlzLm5vaXNlQnVmZmVyID0gYnVmO1xuICAgIHJldHVybiBidWY7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgY29uc3QgYSA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFhKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYTtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg3NjAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDExODAsIG5vdyArIDAuMDQ1KTtcbiAgICBnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNCwgbm93KTtcbiAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNTUpO1xuICAgIG9zYy5jb25uZWN0KGcpLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA2KTtcbiAgfVxuXG4gIHBsYXlTbmFwKCk6IHZvaWQge1xuICAgIGNvbnN0IGEgPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghYSkgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGE7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIC8vIE1ldGFsbGljIHBuZXVtYXRpYyBsb2NrIHNvdW5kXG4gICAgY29uc3Qgb3NjMSA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZzEgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYzEudHlwZSA9ICdzYXd0b290aCc7XG4gICAgb3NjMS5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjIwLCBub3cpO1xuICAgIG9zYzEuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoOTIsIG5vdyArIDAuMTEpO1xuICAgIGcxLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yMiwgbm93KTtcbiAgICBnMS5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMTIpO1xuICAgIG9zYzEuY29ubmVjdChnMSkuY29ubmVjdChvdXQpO1xuICAgIG9zYzEuc3RhcnQobm93KTtcbiAgICBvc2MxLnN0b3Aobm93ICsgMC4xMyk7XG5cbiAgICBjb25zdCBvc2MyID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnMiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjMi50eXBlID0gJ3NpbmUnO1xuICAgIG9zYzIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDk4MCwgbm93ICsgMC4wMyk7XG4gICAgb3NjMi5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgxNDIwLCBub3cgKyAwLjA5KTtcbiAgICBnMi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTIsIG5vdyArIDAuMDMpO1xuICAgIGcyLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xKTtcbiAgICBvc2MyLmNvbm5lY3QoZzIpLmNvbm5lY3Qob3V0KTtcbiAgICBvc2MyLnN0YXJ0KG5vdyArIDAuMDMpO1xuICAgIG9zYzIuc3RvcChub3cgKyAwLjExKTtcbiAgfVxuXG4gIHBsYXlJZ25pdGUoKTogdm9pZCB7XG4gICAgY29uc3QgYSA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFhKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYTtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgc3JjID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIHNyYy5idWZmZXIgPSB0aGlzLmVuc3VyZU5vaXNlQnVmZmVyKGN0eCk7XG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGZpbHRlci50eXBlID0gJ2JhbmRwYXNzJztcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDI0MCwgbm93KTtcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTIwMCwgbm93ICsgMC4zNSk7XG4gICAgZmlsdGVyLlEudmFsdWUgPSAxLjI7XG4gICAgY29uc3QgZyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDEsIG5vdyk7XG4gICAgZy5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuNDIsIG5vdyArIDAuMDgpO1xuICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjQ1KTtcbiAgICBzcmMuY29ubmVjdChmaWx0ZXIpLmNvbm5lY3QoZykuY29ubmVjdChvdXQpO1xuICAgIHNyYy5zdGFydChub3cpO1xuICAgIHNyYy5zdG9wKG5vdyArIDAuNDgpO1xuICB9XG5cbiAgcGxheUJhY2twcmVzc3VyZVBvcChpbnRlbnNpdHkgPSAwLjgpOiB2b2lkIHtcbiAgICBjb25zdCBhID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWEpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBhO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE0MCArIE1hdGgucmFuZG9tKCkgKiA2MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMzQsIG5vdyArIDAuMTQpO1xuICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjMyICogaW50ZW5zaXR5LCBub3cpO1xuICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjE1KTtcbiAgICBvc2MuY29ubmVjdChnKS5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4xNik7XG4gIH1cblxuICBwbGF5VHJpdmlhU3VjY2VzcygpOiB2b2lkIHtcbiAgICBjb25zdCBhID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWEpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBhO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBub3RlcyA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjVdO1xuICAgIG5vdGVzLmZvckVhY2goKGZyZXEsIGkpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cgKyBpICogMC4wNzUpO1xuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTgsIG5vdyArIGkgKiAwLjA3NSk7XG4gICAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgaSAqIDAuMDc1ICsgMC4yNCk7XG4gICAgICBvc2MuY29ubmVjdChnKS5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQobm93ICsgaSAqIDAuMDc1KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIGkgKiAwLjA3NSArIDAuMjUpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheVRyaXZpYVdyb25nKCk6IHZvaWQge1xuICAgIGNvbnN0IGEgPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghYSkgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGE7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjgwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMTc1LCBub3cgKyAwLjIyKTtcbiAgICBnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xOCwgbm93KTtcbiAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4yNCk7XG4gICAgb3NjLmNvbm5lY3QoZykuY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMjUpO1xuICB9XG5cbiAgcGxheUNlcnRpZnkoaXNHb29kOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKGlzR29vZCkge1xuICAgICAgdGhpcy5wbGF5VHJpdmlhU3VjY2VzcygpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBsYXlUcml2aWFXcm9uZygpO1xuICAgIH1cbiAgfVxuXG4gIHN0YXJ0QnVybih0ZWxlbWV0cnk6IFRlbGVtZXRyeVNuYXBzaG90KTogdm9pZCB7XG4gICAgdGhpcy5zdG9wQnVybigpO1xuICAgIGlmICh0ZWxlbWV0cnkucGx1bWVNb2RlID09PSAnZmxhbWVvdXQnKSB7XG4gICAgICB0aGlzLnBsYXlCYWNrcHJlc3N1cmVQb3AoMC43KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgYSA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFhKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYTtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBzcmMgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgc3JjLmJ1ZmZlciA9IHRoaXMuZW5zdXJlTm9pc2VCdWZmZXIoY3R4KTtcbiAgICBzcmMubG9vcCA9IHRydWU7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNDIwLCBub3cpO1xuICAgIGZpbHRlci5RLnZhbHVlID0gMC44NTtcblxuICAgIGNvbnN0IG5HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBuR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDEsIG5vdyk7XG4gICAgbkdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjMyLCBub3cgKyAwLjI1KTtcblxuICAgIGNvbnN0IHN1YiA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgc3ViLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgIHN1Yi5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUodGVsZW1ldHJ5LmNvcmVJZCA9PT0gJ3JvY2tldCcgPyA2OCA6IDk1LCBub3cpO1xuXG4gICAgY29uc3Qgc3ViRmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIHN1YkZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgIHN1YkZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTgwLCBub3cpO1xuXG4gICAgY29uc3Qgc0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIHNHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMSwgbm93KTtcbiAgICBzR2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTYsIG5vdyArIDAuMjUpO1xuXG4gICAgc3JjLmNvbm5lY3QoZmlsdGVyKS5jb25uZWN0KG5HYWluKS5jb25uZWN0KG91dCk7XG4gICAgc3ViLmNvbm5lY3Qoc3ViRmlsdGVyKS5jb25uZWN0KHNHYWluKS5jb25uZWN0KG91dCk7XG4gICAgc3JjLnN0YXJ0KG5vdyk7XG4gICAgc3ViLnN0YXJ0KG5vdyk7XG5cbiAgICB0aGlzLm5vaXNlU291cmNlID0gc3JjO1xuICAgIHRoaXMubm9pc2VGaWx0ZXIgPSBmaWx0ZXI7XG4gICAgdGhpcy5ub2lzZUdhaW4gPSBuR2FpbjtcbiAgICB0aGlzLnN1Yk9zYyA9IHN1YjtcbiAgICB0aGlzLnN1YkdhaW4gPSBzR2FpbjtcbiAgICB0aGlzLmJ1cm5BY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuc3R1dHRlclRpbWVyID0gMC4xNTtcbiAgICB0aGlzLnBsYXlJZ25pdGUoKTtcbiAgfVxuXG4gIHVwZGF0ZUJ1cm4oZHQ6IG51bWJlciwgdGVsZW1ldHJ5OiBUZWxlbWV0cnlTbmFwc2hvdCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5idXJuQWN0aXZlIHx8ICF0aGlzLmF1ZGlvLmNvbnRleHQpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSB0aGlzLmF1ZGlvLmNvbnRleHQuY3VycmVudFRpbWU7XG5cbiAgICBpZiAodGVsZW1ldHJ5LnBsdW1lTW9kZSA9PT0gJ2ZsYW1lb3V0Jykge1xuICAgICAgdGhpcy5zdG9wQnVybigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHRhcmdldEZyZXEgPVxuICAgICAgdGVsZW1ldHJ5LnBsdW1lTW9kZSA9PT0gJ21hdGNoZWQnXG4gICAgICAgID8gdGVsZW1ldHJ5LmNvcmVJZCA9PT0gJ3JvY2tldCdcbiAgICAgICAgICA/IDc2MFxuICAgICAgICAgIDogNTQwXG4gICAgICAgIDogdGVsZW1ldHJ5LnBsdW1lTW9kZSA9PT0gJ3VuZGVyX2V4cGFuZGVkJ1xuICAgICAgICA/IDk4MFxuICAgICAgICA6IDMyMDtcblxuICAgIGlmICh0aGlzLm5vaXNlRmlsdGVyKSB7XG4gICAgICB0aGlzLm5vaXNlRmlsdGVyLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUodGFyZ2V0RnJlcSwgbm93LCAwLjA4KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdWJPc2MpIHtcbiAgICAgIGNvbnN0IHBpdGNoID0gdGVsZW1ldHJ5LmNvcmVJZCA9PT0gJ3JvY2tldCcgPyA2MiA6IHRlbGVtZXRyeS5jb3JlSWQgPT09ICdhZnRlcmJ1cm5lcicgPyA4OCA6IDExMjtcbiAgICAgIHRoaXMuc3ViT3NjLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUocGl0Y2gsIG5vdywgMC4wOCk7XG4gICAgfVxuXG4gICAgLy8gQmFja3ByZXNzdXJlIHN0dXR0ZXIgY2hvcCAmIGRyYW1hdGljIHBvcHNcbiAgICBpZiAodGVsZW1ldHJ5LnN0dXR0ZXJJbnRlbnNpdHkgPiAwLjI1KSB7XG4gICAgICB0aGlzLnN0dXR0ZXJUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnN0dXR0ZXJUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3R1dHRlclRpbWVyID0gMC4xNCArIE1hdGgucmFuZG9tKCkgKiAwLjIyICogKDEuMiAtIHRlbGVtZXRyeS5zdHV0dGVySW50ZW5zaXR5KTtcbiAgICAgICAgdGhpcy5wbGF5QmFja3ByZXNzdXJlUG9wKHRlbGVtZXRyeS5zdHV0dGVySW50ZW5zaXR5KTtcbiAgICAgICAgaWYgKHRoaXMubm9pc2VHYWluKSB7XG4gICAgICAgICAgdGhpcy5ub2lzZUdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjA5LCBub3cpO1xuICAgICAgICAgIHRoaXMubm9pc2VHYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4zMiwgbm93ICsgMC4wOCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBzdG9wQnVybigpOiB2b2lkIHtcbiAgICB0aGlzLmJ1cm5BY3RpdmUgPSBmYWxzZTtcbiAgICB0cnkge1xuICAgICAgdGhpcy5ub2lzZVNvdXJjZT8uc3RvcCgpO1xuICAgICAgdGhpcy5zdWJPc2M/LnN0b3AoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIGFscmVhZHkgc3RvcHBlZFxuICAgIH1cbiAgICB0aGlzLm5vaXNlU291cmNlPy5kaXNjb25uZWN0KCk7XG4gICAgdGhpcy5ub2lzZUZpbHRlcj8uZGlzY29ubmVjdCgpO1xuICAgIHRoaXMubm9pc2VHYWluPy5kaXNjb25uZWN0KCk7XG4gICAgdGhpcy5zdWJPc2M/LmRpc2Nvbm5lY3QoKTtcbiAgICB0aGlzLnN1YkdhaW4/LmRpc2Nvbm5lY3QoKTtcbiAgICB0aGlzLm5vaXNlU291cmNlID0gbnVsbDtcbiAgICB0aGlzLm5vaXNlRmlsdGVyID0gbnVsbDtcbiAgICB0aGlzLm5vaXNlR2FpbiA9IG51bGw7XG4gICAgdGhpcy5zdWJPc2MgPSBudWxsO1xuICAgIHRoaXMuc3ViR2FpbiA9IG51bGw7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBDT1JFX1NQRUNTLCBOT1paTEVfU1BFQ1MsIFJFR0lNRV9TUEVDUyB9IGZyb20gJy4uL2RhdGEvcHJvcHVsc2lvbkRhdGEnO1xuaW1wb3J0IHsgQ29yZUlkLCBOb3p6bGVJZCwgUmVnaW1lSWQsIFRlbGVtZXRyeVNuYXBzaG90IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU3BhcmtQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQWlyU3RyZWFtbGluZSB7XG4gIHg6IG51bWJlcjtcbiAgeU9mZnNldDogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBsZW5ndGg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFRlc3RCYXlTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBhdG1vc3BoZXJlT3ZlcmxheSE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgZ3JpZEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHN0YXJHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSByaWdHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBhaXJmbG93R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcGx1bWVHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkcm9wWm9uZUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHJpZ0xhYmVsVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgY29yZVNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbm96emxlU3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIHNpbVRpbWUgPSAwO1xuICBwcml2YXRlIGN1cnJlbnRSZWdpbWU6IFJlZ2ltZUlkID0gJ3NlYV9sZXZlbCc7XG4gIHByaXZhdGUgY3VycmVudENvcmVJZDogQ29yZUlkIHwgbnVsbCA9ICd0dXJib2Zhbic7XG4gIHByaXZhdGUgY3VycmVudE5venpsZUlkOiBOb3p6bGVJZCB8IG51bGwgPSAnbmFycm93JztcbiAgcHJpdmF0ZSBjdXJyZW50UmF0aW8gPSA0LjU7XG4gIHByaXZhdGUgaXNUaXRsZVByZXZpZXcgPSB0cnVlO1xuICBwcml2YXRlIGlzRmlyaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgYnVyblByb2dyZXNzID0gMDtcbiAgcHJpdmF0ZSB0ZWxlbWV0cnk6IFRlbGVtZXRyeVNuYXBzaG90IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ0hpZ2hsaWdodDogJ2NvcmUnIHwgJ25venpsZScgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIHNwYXJrczogU3BhcmtQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgc3RyZWFtbGluZXM6IEFpclN0cmVhbWxpbmVbXSA9IFtdO1xuICBwcml2YXRlIHN0YXJzOiBBcnJheTx7IHhOb3JtOiBudW1iZXI7IHlOb3JtOiBudW1iZXI7IHI6IG51bWJlcjsgYTogbnVtYmVyIH0+ID0gW107XG5cbiAgLy8gTGF5b3V0IGFuY2hvcnMgKGNvbXB1dGVkIGluIGxheW91dFNjZW5lKVxuICBwcml2YXRlIHJpZ0F4aXNZID0gMzYwO1xuICBwcml2YXRlIGNvcmVBdHRhY2hYID0gMjgwO1xuICBwcml2YXRlIG5venpsZUF0dGFjaFggPSA0MzA7XG4gIHByaXZhdGUgbm96emxlRXhpdFggPSA1NDA7XG4gIHByaXZhdGUgbm96emxlRXhpdEhhbGZIID0gMzg7XG4gIHByaXZhdGUgcmlnU2NhbGUgPSAxO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdUZXN0QmF5U2NlbmUnIH0pO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Rlc3RfYmF5JywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy90ZXN0X2JheS5wbmcnKTtcbiAgICBmb3IgKGNvbnN0IHNwZWMgb2YgT2JqZWN0LnZhbHVlcyhDT1JFX1NQRUNTKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKHNwZWMuc3ByaXRlS2V5LCBzcGVjLnNwcml0ZVVybCk7XG4gICAgfVxuICAgIGZvciAoY29uc3Qgc3BlYyBvZiBPYmplY3QudmFsdWVzKE5PWlpMRV9TUEVDUykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZShzcGVjLnNwcml0ZUtleSwgc3BlYy5zcHJpdGVVcmwpO1xuICAgIH1cbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVRpbWUgPSAwO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG5cbiAgICAvLyBHZW5lcmF0ZSBkZXRlcm1pbmlzdGljIHN0YXJmaWVsZCBmb3IgVmFjdXVtIC8gSGlnaC1BbHQgcmVnaW1lc1xuICAgIHRoaXMuc3RhcnMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDk1OyBpKyspIHtcbiAgICAgIHRoaXMuc3RhcnMucHVzaCh7XG4gICAgICAgIHhOb3JtOiAoKGkgKiA3MyArIDE5KSAlIDEwMCkgLyAxMDAsXG4gICAgICAgIHlOb3JtOiAoKGkgKiA0MSArIDExKSAlIDEwMCkgLyAxMDAsXG4gICAgICAgIHI6IGkgJSA1ID09PSAwID8gMiA6IDEuMSxcbiAgICAgICAgYTogMC4zNSArIChpICUgNykgKiAwLjA5LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gR2VuZXJhdGUgaW50YWtlIHN0cmVhbWxpbmVzXG4gICAgdGhpcy5zdHJlYW1saW5lcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTY7IGkrKykge1xuICAgICAgdGhpcy5zdHJlYW1saW5lcy5wdXNoKHtcbiAgICAgICAgeDogKGkgLyAxNikgKiAyNjAsXG4gICAgICAgIHlPZmZzZXQ6ICgoaSAlIDcpIC0gMykgKiAyMixcbiAgICAgICAgc3BlZWQ6IDE5MCArIChpICUgNCkgKiA1NSxcbiAgICAgICAgbGVuZ3RoOiAzNCArIChpICUgMykgKiAxOCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICd0ZXN0X2JheScpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5hdG1vc3BoZXJlT3ZlcmxheSA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKDAsIDAsIDEyODAsIDcyMCwgMHgwYjFhMmUsIDAuMzIpXG4gICAgICAuc2V0T3JpZ2luKDAsIDApXG4gICAgICAuc2V0RGVwdGgoMSk7XG5cbiAgICB0aGlzLnN0YXJHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5ncmlkR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDMpO1xuICAgIHRoaXMucmlnR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMuYWlyZmxvd0dyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLnBsdW1lR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDcpLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpO1xuICAgIHRoaXMuZHJvcFpvbmVHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTIpO1xuXG4gICAgdGhpcy5yaWdMYWJlbFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjMzhFOEZGJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDEzKVxuICAgICAgLnNldEFscGhhKDAuODUpO1xuXG4gICAgdGhpcy5sYXlvdXRTY2VuZSgpO1xuICAgIHRoaXMucmVidWlsZEVuZ2luZVNwcml0ZXMoKTtcblxuICAgIHRoaXMucmVzaXplSGFuZGxlciA9ICgpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0U2NlbmUoKTtcbiAgICAgIHRoaXMucmVidWlsZEVuZ2luZVNwcml0ZXMoKTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNldFRpdGxlUHJldmlldyhhY3RpdmU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzVGl0bGVQcmV2aWV3ID0gYWN0aXZlO1xuICB9XG5cbiAgcHVibGljIHN5bmNTaW11bGF0aW9uU3RhdGUocGFyYW1zOiB7XG4gICAgcmVnaW1lOiBSZWdpbWVJZDtcbiAgICBjb3JlSWQ6IENvcmVJZCB8IG51bGw7XG4gICAgbm96emxlSWQ6IE5venpsZUlkIHwgbnVsbDtcbiAgICBleHBhbnNpb25SYXRpbzogbnVtYmVyO1xuICAgIGlzRmlyaW5nOiBib29sZWFuO1xuICAgIGJ1cm5Qcm9ncmVzczogbnVtYmVyO1xuICAgIHRlbGVtZXRyeTogVGVsZW1ldHJ5U25hcHNob3Q7XG4gIH0pOiB2b2lkIHtcbiAgICBjb25zdCBwYXJ0c0NoYW5nZWQgPVxuICAgICAgdGhpcy5jdXJyZW50Q29yZUlkICE9PSBwYXJhbXMuY29yZUlkIHx8IHRoaXMuY3VycmVudE5venpsZUlkICE9PSBwYXJhbXMubm96emxlSWQ7XG4gICAgdGhpcy5jdXJyZW50UmVnaW1lID0gcGFyYW1zLnJlZ2ltZTtcbiAgICB0aGlzLmN1cnJlbnRDb3JlSWQgPSBwYXJhbXMuY29yZUlkO1xuICAgIHRoaXMuY3VycmVudE5venpsZUlkID0gcGFyYW1zLm5venpsZUlkO1xuICAgIHRoaXMuY3VycmVudFJhdGlvID0gcGFyYW1zLmV4cGFuc2lvblJhdGlvO1xuICAgIHRoaXMuaXNGaXJpbmcgPSBwYXJhbXMuaXNGaXJpbmc7XG4gICAgdGhpcy5idXJuUHJvZ3Jlc3MgPSBwYXJhbXMuYnVyblByb2dyZXNzO1xuICAgIHRoaXMudGVsZW1ldHJ5ID0gcGFyYW1zLnRlbGVtZXRyeTtcblxuICAgIGlmIChwYXJ0c0NoYW5nZWQgJiYgdGhpcy5zY2VuZS5pc0FjdGl2ZSgpKSB7XG4gICAgICB0aGlzLnJlYnVpbGRFbmdpbmVTcHJpdGVzKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjZW5lLmlzQWN0aXZlKCkpIHtcbiAgICAgIHRoaXMudXBkYXRlTm96emxlRmxhcmVTY2FsZSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXREcmFnSGlnaGxpZ2h0KGtpbmQ6ICdjb3JlJyB8ICdub3p6bGUnIHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMuZHJhZ0hpZ2hsaWdodCA9IGtpbmQ7XG4gIH1cblxuICBwdWJsaWMgZ2V0UmlnRHJvcEJvdW5kcygpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9IHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHcgKiAwLjA2LFxuICAgICAgeTogaCAqIDAuMTQsXG4gICAgICB3OiB3ICogMC44OCxcbiAgICAgIGg6IGggKiAwLjYyLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcbiAgICB0aGlzLnVwZGF0ZUVmZmVjdHMoZHQpO1xuICAgIHRoaXMuZHJhd0R5bmFtaWNMYXllcnMoKTtcbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YSAvIDEwMDApO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IGggPiB3ICogMS4xO1xuXG4gICAgLy8gQ292ZXIgYmFja2dyb3VuZCBjbGVhbmx5XG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHcgLyAyMDQ4LCBoIC8gMTAyNCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNjYWxlKGJnU2NhbGUpO1xuICAgIHRoaXMuYXRtb3NwaGVyZU92ZXJsYXkuc2V0U2l6ZSh3LCBoKTtcblxuICAgIC8vIENvbXB1dGUgZW5naW5lIHRlc3QgcmlnIGNlbnRlcmxpbmUgJiByZXNwb25zaXZlIHNjYWxlXG4gICAgdGhpcy5yaWdBeGlzWSA9IGlzUG9ydHJhaXQgPyBoICogMC40MSA6IGggKiAwLjQ2O1xuICAgIHRoaXMucmlnU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbih3IC8gMTE4MCwgaCAvIDY4MCksIDAuNDQsIDEuMTUpO1xuICAgIHRoaXMuY29yZUF0dGFjaFggPSBpc1BvcnRyYWl0ID8gdyAqIDAuMjQgOiB3ICogMC4yNDtcbiAgICB0aGlzLm5venpsZUF0dGFjaFggPSB0aGlzLmNvcmVBdHRhY2hYICsgMjA1ICogdGhpcy5yaWdTY2FsZTtcbiAgfVxuXG4gIHByaXZhdGUgcmVidWlsZEVuZ2luZVNwcml0ZXMoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuY29yZVNwcml0ZSkge1xuICAgICAgdGhpcy5jb3JlU3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgIHRoaXMuY29yZVNwcml0ZSA9IG51bGw7XG4gICAgfVxuICAgIGlmICh0aGlzLm5venpsZVNwcml0ZSkge1xuICAgICAgdGhpcy5ub3p6bGVTcHJpdGUuZGVzdHJveSgpO1xuICAgICAgdGhpcy5ub3p6bGVTcHJpdGUgPSBudWxsO1xuICAgIH1cblxuICAgIGNvbnN0IGNvcmVEaXNwbGF5VyA9IDI0MCAqIHRoaXMucmlnU2NhbGU7XG5cbiAgICBpZiAodGhpcy5jdXJyZW50Q29yZUlkKSB7XG4gICAgICBjb25zdCBzcGVjID0gQ09SRV9TUEVDU1t0aGlzLmN1cnJlbnRDb3JlSWRdO1xuICAgICAgY29uc3QgdGV4ID0gdGhpcy50ZXh0dXJlcy5nZXQoc3BlYy5zcHJpdGVLZXkpLmdldFNvdXJjZUltYWdlKCkgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgICAgIGNvbnN0IHNjYWxlID0gY29yZURpc3BsYXlXIC8gKHRleC53aWR0aCB8fCA1MTIpO1xuICAgICAgY29uc3Qgb3JpZ2luWCA9IHNwZWMuYXR0YWNoUmlnaHROb3JtO1xuXG4gICAgICB0aGlzLmNvcmVTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UodGhpcy5ub3p6bGVBdHRhY2hYLCB0aGlzLnJpZ0F4aXNZLCBzcGVjLnNwcml0ZUtleSlcbiAgICAgICAgLnNldEZsaXBYKHNwZWMuZmxpcFgpXG4gICAgICAgIC5zZXRPcmlnaW4ob3JpZ2luWCwgc3BlYy5jZW50ZXJZTm9ybSlcbiAgICAgICAgLnNldFNjYWxlKHNjYWxlKVxuICAgICAgICAuc2V0RGVwdGgoOCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuY3VycmVudE5venpsZUlkKSB7XG4gICAgICBjb25zdCBuU3BlYyA9IE5PWlpMRV9TUEVDU1t0aGlzLmN1cnJlbnROb3p6bGVJZF07XG4gICAgICB0aGlzLm5venpsZVNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZSh0aGlzLm5venpsZUF0dGFjaFggLSA0ICogdGhpcy5yaWdTY2FsZSwgdGhpcy5yaWdBeGlzWSwgblNwZWMuc3ByaXRlS2V5KVxuICAgICAgICAuc2V0T3JpZ2luKG5TcGVjLmF0dGFjaExlZnROb3JtLCBuU3BlYy5jZW50ZXJZTm9ybSlcbiAgICAgICAgLnNldERlcHRoKDkpO1xuICAgICAgdGhpcy51cGRhdGVOb3p6bGVGbGFyZVNjYWxlKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubm96emxlRXhpdFggPSB0aGlzLm5venpsZUF0dGFjaFggKyAyMCAqIHRoaXMucmlnU2NhbGU7XG4gICAgICB0aGlzLm5venpsZUV4aXRIYWxmSCA9IDI0ICogdGhpcy5yaWdTY2FsZTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU5venpsZUZsYXJlU2NhbGUoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLm5venpsZVNwcml0ZSB8fCAhdGhpcy5jdXJyZW50Tm96emxlSWQpIHJldHVybjtcbiAgICBjb25zdCBuU3BlYyA9IE5PWlpMRV9TUEVDU1t0aGlzLmN1cnJlbnROb3p6bGVJZF07XG4gICAgY29uc3QgdGV4ID0gdGhpcy50ZXh0dXJlcy5nZXQoblNwZWMuc3ByaXRlS2V5KS5nZXRTb3VyY2VJbWFnZSgpIGFzIEhUTUxJbWFnZUVsZW1lbnQ7XG4gICAgY29uc3QgdGV4VyA9IHRleC53aWR0aCB8fCAyNTY7XG5cbiAgICAvLyBCYXNlIHVuaWZvcm0gc2NhbGUgYnkgbm96emxlIGZhbWlseVxuICAgIGNvbnN0IHRhcmdldE5venpsZVcgPVxuICAgICAgdGhpcy5jdXJyZW50Tm96emxlSWQgPT09ICd2YWN1dW0nXG4gICAgICAgID8gMjM1ICogdGhpcy5yaWdTY2FsZVxuICAgICAgICA6IHRoaXMuY3VycmVudE5venpsZUlkID09PSAnbWVkaXVtJ1xuICAgICAgICA/IDE0OCAqIHRoaXMucmlnU2NhbGVcbiAgICAgICAgOiAxMjIgKiB0aGlzLnJpZ1NjYWxlO1xuICAgIGNvbnN0IGJhc2VTY2FsZSA9IHRhcmdldE5venpsZVcgLyB0ZXhXO1xuXG4gICAgLy8gU21vb3RobHkgbW9ycGggdmVydGljYWwgZmxhcmUgd2l0aCBleHBhbnNpb24gcmF0aW8gc2xpZGVyXG4gICAgY29uc3QgcmF0aW9Ob3JtID0gUGhhc2VyLk1hdGguQ2xhbXAoKHRoaXMuY3VycmVudFJhdGlvIC0gblNwZWMuZGVmYXVsdFJhdGlvKSAvIDM2LCAtMC4zMiwgMC40Mik7XG4gICAgY29uc3Qgc2NhbGVYID0gYmFzZVNjYWxlICogKDEgKyByYXRpb05vcm0gKiAwLjI1KTtcbiAgICBjb25zdCBzY2FsZVkgPSBiYXNlU2NhbGUgKiAoMSArIHJhdGlvTm9ybSAqIDAuNTUpO1xuXG4gICAgdGhpcy5ub3p6bGVTcHJpdGUuc2V0U2NhbGUoc2NhbGVYLCBzY2FsZVkpO1xuICAgIHRoaXMubm96emxlU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMubm96emxlQXR0YWNoWCAtIDQgKiB0aGlzLnJpZ1NjYWxlLCB0aGlzLnJpZ0F4aXNZKTtcblxuICAgIGNvbnN0IHNwYW5Ob3JtID0gblNwZWMuZXhpdFJpZ2h0Tm9ybSAtIG5TcGVjLmF0dGFjaExlZnROb3JtO1xuICAgIHRoaXMubm96emxlRXhpdFggPSB0aGlzLm5venpsZVNwcml0ZS54ICsgdGV4VyAqIHNwYW5Ob3JtICogc2NhbGVYO1xuICAgIHRoaXMubm96emxlRXhpdEhhbGZIID1cbiAgICAgICh0aGlzLmN1cnJlbnROb3p6bGVJZCA9PT0gJ3ZhY3V1bSdcbiAgICAgICAgPyA1OFxuICAgICAgICA6IHRoaXMuY3VycmVudE5venpsZUlkID09PSAnbWVkaXVtJ1xuICAgICAgICA/IDM4XG4gICAgICAgIDogMjYpICpcbiAgICAgIHRoaXMucmlnU2NhbGUgKlxuICAgICAgKDEgKyByYXRpb05vcm0gKiAwLjQ4KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRWZmZWN0cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlUGx1bWUgPSB0aGlzLmlzVGl0bGVQcmV2aWV3IHx8IHRoaXMuaXNGaXJpbmc7XG4gICAgY29uc3QgbW9kZSA9IHRoaXMuaXNUaXRsZVByZXZpZXcgPyAnb3Zlcl9leHBhbmRlZCcgOiB0aGlzLnRlbGVtZXRyeT8ucGx1bWVNb2RlID8/ICdpZGxlJztcbiAgICBjb25zdCBzdHV0dGVyID0gdGhpcy5pc1RpdGxlUHJldmlldyA/IDAgOiB0aGlzLnRlbGVtZXRyeT8uc3R1dHRlckludGVuc2l0eSA/PyAwO1xuXG4gICAgLy8gVXBkYXRlIGludGFrZSBhaXJmbG93IHN0cmVhbWxpbmVzXG4gICAgY29uc3QgbmVlZHNBaXIgPSB0aGlzLmN1cnJlbnRDb3JlSWQgPyBDT1JFX1NQRUNTW3RoaXMuY3VycmVudENvcmVJZF0ubmVlZHNBaXIgOiB0cnVlO1xuICAgIGNvbnN0IHBhID0gUkVHSU1FX1NQRUNTW3RoaXMuY3VycmVudFJlZ2ltZV0uYW1iaWVudFByZXNzdXJlQXRtO1xuICAgIGNvbnN0IGFpclNwZWVkTXVsdCA9IGFjdGl2ZVBsdW1lID8gMi40IDogMC43NTtcbiAgICBpZiAobmVlZHNBaXIgJiYgcGEgPiAwLjAxKSB7XG4gICAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zdHJlYW1saW5lcykge1xuICAgICAgICBzLnggKz0gcy5zcGVlZCAqIGFpclNwZWVkTXVsdCAqIGR0O1xuICAgICAgICBpZiAocy54ID4gMjYwKSB7XG4gICAgICAgICAgcy54IC09IDI2MDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNwYXduIHNwYXJrcyBkdXJpbmcgZmlyaW5nXG4gICAgaWYgKGFjdGl2ZVBsdW1lICYmIG1vZGUgIT09ICdmbGFtZW91dCcgJiYgdGhpcy5jdXJyZW50Q29yZUlkICYmIHRoaXMuY3VycmVudE5venpsZUlkKSB7XG4gICAgICBjb25zdCBzcGF3bkNvdW50ID0gc3R1dHRlciA+IDAuMyA/IDUgOiAyO1xuICAgICAgY29uc3QgY29yZVNwZWMgPSBDT1JFX1NQRUNTW3RoaXMuY3VycmVudENvcmVJZF07XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNwYXduQ291bnQ7IGkrKykge1xuICAgICAgICBpZiAodGhpcy5zcGFya3MubGVuZ3RoIDwgOTApIHtcbiAgICAgICAgICBjb25zdCBzcGVlZCA9ICg0ODAgKyBNYXRoLnJhbmRvbSgpICogNDQwKSAqIHRoaXMucmlnU2NhbGU7XG4gICAgICAgICAgY29uc3Qgc3ByZWFkID1cbiAgICAgICAgICAgIG1vZGUgPT09ICd1bmRlcl9leHBhbmRlZCdcbiAgICAgICAgICAgICAgPyAxMzBcbiAgICAgICAgICAgICAgOiBtb2RlID09PSAnc2V2ZXJlX292ZXJfZXhwYW5kZWQnXG4gICAgICAgICAgICAgID8gMTYwXG4gICAgICAgICAgICAgIDogNDA7XG4gICAgICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgICAgICB4OiB0aGlzLm5venpsZUV4aXRYICsgTWF0aC5yYW5kb20oKSAqIDE0LFxuICAgICAgICAgICAgeTogdGhpcy5yaWdBeGlzWSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIHRoaXMubm96emxlRXhpdEhhbGZIICogMS4xLFxuICAgICAgICAgICAgdng6IHNwZWVkLFxuICAgICAgICAgICAgdnk6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIHNwcmVhZCAqIHRoaXMucmlnU2NhbGUsXG4gICAgICAgICAgICBsaWZlOiAwLFxuICAgICAgICAgICAgbWF4TGlmZTogMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjMyLFxuICAgICAgICAgICAgc2l6ZTogMS44ICsgTWF0aC5yYW5kb20oKSAqIDIuNCxcbiAgICAgICAgICAgIGNvbG9yOiBzdHV0dGVyID4gMC40ICYmIGkgJSAyID09PSAwID8gMHhmZjVhNmUgOiBjb3JlU3BlYy5jb3JlQ29sb3IsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBZHZhbmNlIHNwYXJrc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuc3BhcmtzW2ldO1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQXBwbHkgZHJhbWF0aWMgZW5naW5lIHN0dXR0ZXIgdmlicmF0aW9uICYgY2FtZXJhIHNoYWtlIG9uIHNldmVyZSBvdmVyLWV4cGFuc2lvblxuICAgIGlmICh0aGlzLmlzRmlyaW5nICYmIHN0dXR0ZXIgPiAwLjI1KSB7XG4gICAgICBjb25zdCBzaGFrZUFtdCA9IHN0dXR0ZXIgKiA3ICogdGhpcy5yaWdTY2FsZTtcbiAgICAgIGNvbnN0IGp4ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogc2hha2VBbXQ7XG4gICAgICBjb25zdCBqeSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIHNoYWtlQW10O1xuICAgICAgaWYgKHRoaXMuY29yZVNwcml0ZSkge1xuICAgICAgICB0aGlzLmNvcmVTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5ub3p6bGVBdHRhY2hYICsgangsIHRoaXMucmlnQXhpc1kgKyBqeSk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5ub3p6bGVTcHJpdGUpIHtcbiAgICAgICAgdGhpcy5ub3p6bGVTcHJpdGUuc2V0UG9zaXRpb24oXG4gICAgICAgICAgdGhpcy5ub3p6bGVBdHRhY2hYIC0gNCAqIHRoaXMucmlnU2NhbGUgKyBqeCAqIDEuMyxcbiAgICAgICAgICB0aGlzLnJpZ0F4aXNZICsgankgKiAxLjNcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNldFNjcm9sbChqeCAqIDAuNywgankgKiAwLjcpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5pc0ZpcmluZyAmJiBtb2RlICE9PSAnZmxhbWVvdXQnKSB7XG4gICAgICAvLyBTdWJ0bGUgaGlnaC1mcmVxdWVuY3kgc3VwZXJzb25pYyBodW0gdHJlbW9yXG4gICAgICBjb25zdCBodW0gPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA1NSkgKiAxLjIgKiB0aGlzLnJpZ1NjYWxlO1xuICAgICAgaWYgKHRoaXMuY29yZVNwcml0ZSkge1xuICAgICAgICB0aGlzLmNvcmVTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5ub3p6bGVBdHRhY2hYLCB0aGlzLnJpZ0F4aXNZICsgaHVtICogMC41KTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLm5venpsZVNwcml0ZSkge1xuICAgICAgICB0aGlzLm5venpsZVNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLm5venpsZUF0dGFjaFggLSA0ICogdGhpcy5yaWdTY2FsZSwgdGhpcy5yaWdBeGlzWSArIGh1bSAqIDAuNSk7XG4gICAgICB9XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRTY3JvbGwoMCwgMCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGlmICh0aGlzLmNvcmVTcHJpdGUpIHtcbiAgICAgICAgdGhpcy5jb3JlU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMubm96emxlQXR0YWNoWCwgdGhpcy5yaWdBeGlzWSk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5ub3p6bGVTcHJpdGUpIHtcbiAgICAgICAgdGhpcy5ub3p6bGVTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5ub3p6bGVBdHRhY2hYIC0gNCAqIHRoaXMucmlnU2NhbGUsIHRoaXMucmlnQXhpc1kpO1xuICAgICAgfVxuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2V0U2Nyb2xsKDAsIDApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0R5bmFtaWNMYXllcnMoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGNvbnN0IHJlZ2ltZSA9IFJFR0lNRV9TUEVDU1t0aGlzLmN1cnJlbnRSZWdpbWVdO1xuXG4gICAgLy8gMS4gQXRtb3NwaGVyZSB0aW50ICYgc3RhcmZpZWxkXG4gICAgY29uc3Qgb3ZlcmxheUFscGhhID1cbiAgICAgIHRoaXMuY3VycmVudFJlZ2ltZSA9PT0gJ3ZhY3V1bScgPyAwLjY4IDogdGhpcy5jdXJyZW50UmVnaW1lID09PSAnaGlnaF9hbHRpdHVkZScgPyAwLjQ1IDogMC4yNTtcbiAgICB0aGlzLmF0bW9zcGhlcmVPdmVybGF5LnNldEZpbGxTdHlsZShyZWdpbWUuc2t5VGludCwgb3ZlcmxheUFscGhhKTtcblxuICAgIHRoaXMuc3RhckdyYXBoaWNzLmNsZWFyKCk7XG4gICAgaWYgKHRoaXMuY3VycmVudFJlZ2ltZSA9PT0gJ3ZhY3V1bScgfHwgdGhpcy5jdXJyZW50UmVnaW1lID09PSAnaGlnaF9hbHRpdHVkZScpIHtcbiAgICAgIGNvbnN0IHN0YXJNdWx0ID0gdGhpcy5jdXJyZW50UmVnaW1lID09PSAndmFjdXVtJyA/IDEuMCA6IDAuNDI7XG4gICAgICBmb3IgKGNvbnN0IHN0IG9mIHRoaXMuc3RhcnMpIHtcbiAgICAgICAgY29uc3QgdHdpbmtsZSA9IDAuNzUgKyAwLjI1ICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMi4yICsgc3QueE5vcm0gKiAyMCk7XG4gICAgICAgIHRoaXMuc3RhckdyYXBoaWNzLmZpbGxTdHlsZSgweGQ2ZjRmZiwgc3QuYSAqIHN0YXJNdWx0ICogdHdpbmtsZSk7XG4gICAgICAgIHRoaXMuc3RhckdyYXBoaWNzLmZpbGxDaXJjbGUoc3QueE5vcm0gKiB3LCBzdC55Tm9ybSAqIGggKiAwLjc4LCBzdC5yKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBDcmlzcCBkYXJrLWJsdWVwcmludCBtZWFzdXJlbWVudCBncmlkICYgdGhydXN0IGNlbnRlcmxpbmVcbiAgICB0aGlzLmdyaWRHcmFwaGljcy5jbGVhcigpO1xuICAgIGNvbnN0IGdyaWRTdGVwID0gTWF0aC5yb3VuZCg0OCAqIE1hdGgubWF4KDAuNzUsIHRoaXMucmlnU2NhbGUpKTtcbiAgICB0aGlzLmdyaWRHcmFwaGljcy5saW5lU3R5bGUoMSwgMHgzOGU4ZmYsIDAuMDc1KTtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8IHc7IHggKz0gZ3JpZFN0ZXApIHtcbiAgICAgIHRoaXMuZ3JpZEdyYXBoaWNzLmxpbmVCZXR3ZWVuKHgsIDAsIHgsIGgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IGg7IHkgKz0gZ3JpZFN0ZXApIHtcbiAgICAgIHRoaXMuZ3JpZEdyYXBoaWNzLmxpbmVCZXR3ZWVuKDAsIHksIHcsIHkpO1xuICAgIH1cbiAgICAvLyBUaHJ1c3QgYXhpcyBkYXNoZWQgYmx1ZXByaW50IGxpbmVcbiAgICB0aGlzLmdyaWRHcmFwaGljcy5saW5lU3R5bGUoMS4yLCAweDM4ZThmZiwgMC4yNik7XG4gICAgZm9yIChsZXQgeCA9IDIwOyB4IDwgdyAtIDIwOyB4ICs9IDI2KSB7XG4gICAgICB0aGlzLmdyaWRHcmFwaGljcy5saW5lQmV0d2Vlbih4LCB0aGlzLnJpZ0F4aXNZLCB4ICsgMTQsIHRoaXMucmlnQXhpc1kpO1xuICAgIH1cblxuICAgIC8vIDMuIFRlc3QgUmlnIFN0YW5jaGlvbiAmIE1vdW50aW5nIENsYW1wXG4gICAgdGhpcy5yaWdHcmFwaGljcy5jbGVhcigpO1xuICAgIGNvbnN0IG1vdW50VG9wWSA9IHRoaXMucmlnQXhpc1kgLSAxMjAgKiB0aGlzLnJpZ1NjYWxlO1xuICAgIGNvbnN0IGNsYW1wWCA9IHRoaXMubm96emxlQXR0YWNoWCAtIDExNSAqIHRoaXMucmlnU2NhbGU7XG4gICAgLy8gVmVydGljYWwgbG9hZC1jZWxsIHN0cnV0XG4gICAgdGhpcy5yaWdHcmFwaGljcy5maWxsU3R5bGUoMHgxMzIyMzgsIDAuOTUpO1xuICAgIHRoaXMucmlnR3JhcGhpY3MubGluZVN0eWxlKDEuNSwgMHgzOGU4ZmYsIDAuNTUpO1xuICAgIHRoaXMucmlnR3JhcGhpY3MuZmlsbFJlY3QoY2xhbXBYIC0gMTggKiB0aGlzLnJpZ1NjYWxlLCBtb3VudFRvcFksIDM2ICogdGhpcy5yaWdTY2FsZSwgOTUgKiB0aGlzLnJpZ1NjYWxlKTtcbiAgICB0aGlzLnJpZ0dyYXBoaWNzLnN0cm9rZVJlY3QoY2xhbXBYIC0gMTggKiB0aGlzLnJpZ1NjYWxlLCBtb3VudFRvcFksIDM2ICogdGhpcy5yaWdTY2FsZSwgOTUgKiB0aGlzLnJpZ1NjYWxlKTtcbiAgICAvLyBIb3Jpem9udGFsIHRocnVzdC1zdGFuZCByYWlsXG4gICAgdGhpcy5yaWdHcmFwaGljcy5maWxsUmVjdCgwLCBtb3VudFRvcFkgLSAxNiAqIHRoaXMucmlnU2NhbGUsIGNsYW1wWCArIDg1ICogdGhpcy5yaWdTY2FsZSwgMTYgKiB0aGlzLnJpZ1NjYWxlKTtcbiAgICB0aGlzLnJpZ0dyYXBoaWNzLnN0cm9rZVJlY3QoMCwgbW91bnRUb3BZIC0gMTYgKiB0aGlzLnJpZ1NjYWxlLCBjbGFtcFggKyA4NSAqIHRoaXMucmlnU2NhbGUsIDE2ICogdGhpcy5yaWdTY2FsZSk7XG5cbiAgICAvLyA0LiBJbnRha2UgYWlyZmxvdyBzdHJlYW1saW5lcyAoZm9yIGFpci1icmVhdGhpbmcgZW5naW5lcyBpbiBhdG1vc3BoZXJlKVxuICAgIHRoaXMuYWlyZmxvd0dyYXBoaWNzLmNsZWFyKCk7XG4gICAgY29uc3QgbmVlZHNBaXIgPSB0aGlzLmN1cnJlbnRDb3JlSWQgPyBDT1JFX1NQRUNTW3RoaXMuY3VycmVudENvcmVJZF0ubmVlZHNBaXIgOiBmYWxzZTtcbiAgICBpZiAobmVlZHNBaXIgJiYgcmVnaW1lLmFtYmllbnRQcmVzc3VyZUF0bSA+IDAuMDEgJiYgdGhpcy5jdXJyZW50Q29yZUlkKSB7XG4gICAgICBjb25zdCBpbnRha2VYID0gdGhpcy5ub3p6bGVBdHRhY2hYIC0gMjIwICogdGhpcy5yaWdTY2FsZTtcbiAgICAgIGNvbnN0IGFscGhhID0gKHRoaXMuaXNGaXJpbmcgPyAwLjUyIDogMC4yMikgKiBNYXRoLm1pbigxLCByZWdpbWUuYW1iaWVudFByZXNzdXJlQXRtICsgMC4zKTtcbiAgICAgIHRoaXMuYWlyZmxvd0dyYXBoaWNzLmxpbmVTdHlsZSgxLjYsIDB4MzhlOGZmLCBhbHBoYSk7XG4gICAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zdHJlYW1saW5lcykge1xuICAgICAgICBjb25zdCBzeCA9IGludGFrZVggLSAoMjYwIC0gcy54KSAqIHRoaXMucmlnU2NhbGU7XG4gICAgICAgIGNvbnN0IHByb2dyZXNzID0gcy54IC8gMjYwO1xuICAgICAgICBjb25zdCBzeSA9IHRoaXMucmlnQXhpc1kgKyBzLnlPZmZzZXQgKiB0aGlzLnJpZ1NjYWxlICogKDEgLSBwcm9ncmVzcyAqIDAuNDUpO1xuICAgICAgICB0aGlzLmFpcmZsb3dHcmFwaGljcy5saW5lQmV0d2VlbihzeCwgc3ksIHN4ICsgcy5sZW5ndGggKiB0aGlzLnJpZ1NjYWxlLCBzeSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNS4gRHJhZy1hbmQtZHJvcCBoaWdobGlnaHQgdGFyZ2V0IHpvbmVzXG4gICAgdGhpcy5kcm9wWm9uZUdyYXBoaWNzLmNsZWFyKCk7XG4gICAgaWYgKHRoaXMuZHJhZ0hpZ2hsaWdodCkge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjU1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDcpO1xuICAgICAgY29uc3QgaXNDb3JlID0gdGhpcy5kcmFnSGlnaGxpZ2h0ID09PSAnY29yZSc7XG4gICAgICBjb25zdCB6eCA9IGlzQ29yZVxuICAgICAgICA/IHRoaXMubm96emxlQXR0YWNoWCAtIDIzMCAqIHRoaXMucmlnU2NhbGVcbiAgICAgICAgOiB0aGlzLm5venpsZUF0dGFjaFggLSAxMCAqIHRoaXMucmlnU2NhbGU7XG4gICAgICBjb25zdCB6dyA9IGlzQ29yZSA/IDIzMCAqIHRoaXMucmlnU2NhbGUgOiAxOTAgKiB0aGlzLnJpZ1NjYWxlO1xuICAgICAgY29uc3QgemggPSAxNTAgKiB0aGlzLnJpZ1NjYWxlO1xuICAgICAgdGhpcy5kcm9wWm9uZUdyYXBoaWNzLmZpbGxTdHlsZSgweDM4ZThmZiwgMC4xNCAqIHB1bHNlKTtcbiAgICAgIHRoaXMuZHJvcFpvbmVHcmFwaGljcy5saW5lU3R5bGUoMi41LCAweDM4ZThmZiwgcHVsc2UpO1xuICAgICAgdGhpcy5kcm9wWm9uZUdyYXBoaWNzLmZpbGxSb3VuZGVkUmVjdCh6eCwgdGhpcy5yaWdBeGlzWSAtIHpoIC8gMiwgencsIHpoLCAxMik7XG4gICAgICB0aGlzLmRyb3Bab25lR3JhcGhpY3Muc3Ryb2tlUm91bmRlZFJlY3QoengsIHRoaXMucmlnQXhpc1kgLSB6aCAvIDIsIHp3LCB6aCwgMTIpO1xuICAgICAgdGhpcy5yaWdMYWJlbFRleHRcbiAgICAgICAgLnNldFRleHQoaXNDb3JlID8gJ0RST1AgRU5HSU5FIENPUkUgSEVSRScgOiAnRFJPUCBOT1paTEUgSEVSRScpXG4gICAgICAgIC5zZXRQb3NpdGlvbih6eCArIHp3IC8gMiwgdGhpcy5yaWdBeGlzWSAtIHpoIC8gMiAtIDE2KVxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB9IGVsc2UgaWYgKCF0aGlzLmN1cnJlbnRDb3JlSWQgfHwgIXRoaXMuY3VycmVudE5venpsZUlkKSB7XG4gICAgICBjb25zdCB6eCA9ICF0aGlzLmN1cnJlbnRDb3JlSWRcbiAgICAgICAgPyB0aGlzLm5venpsZUF0dGFjaFggLSAyMjAgKiB0aGlzLnJpZ1NjYWxlXG4gICAgICAgIDogdGhpcy5ub3p6bGVBdHRhY2hYO1xuICAgICAgY29uc3QgencgPSAhdGhpcy5jdXJyZW50Q29yZUlkID8gMjEwICogdGhpcy5yaWdTY2FsZSA6IDE2NSAqIHRoaXMucmlnU2NhbGU7XG4gICAgICBjb25zdCB6aCA9IDEyMCAqIHRoaXMucmlnU2NhbGU7XG4gICAgICB0aGlzLmRyb3Bab25lR3JhcGhpY3MubGluZVN0eWxlKDEuOCwgMHgzOGU4ZmYsIDAuNCk7XG4gICAgICB0aGlzLmRyb3Bab25lR3JhcGhpY3Muc3Ryb2tlUm91bmRlZFJlY3QoengsIHRoaXMucmlnQXhpc1kgLSB6aCAvIDIsIHp3LCB6aCwgMTApO1xuICAgICAgdGhpcy5yaWdMYWJlbFRleHRcbiAgICAgICAgLnNldFRleHQoIXRoaXMuY3VycmVudENvcmVJZCA/ICdFTkdJTkUgQ09SRSBCQVknIDogJ05PWlpMRSBGTEFOR0UnKVxuICAgICAgICAuc2V0UG9zaXRpb24oenggKyB6dyAvIDIsIHRoaXMucmlnQXhpc1kpXG4gICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJpZ0xhYmVsVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG5cbiAgICAvLyA2LiBMdW1pbm91cyBTdXBlcnNvbmljIEV4aGF1c3QgUGx1bWUgJiBNYWNoIFNob2NrIERpYW1vbmRzXG4gICAgdGhpcy5wbHVtZUdyYXBoaWNzLmNsZWFyKCk7XG4gICAgaWYgKCh0aGlzLmlzVGl0bGVQcmV2aWV3IHx8IHRoaXMuaXNGaXJpbmcpICYmIHRoaXMuY3VycmVudENvcmVJZCAmJiB0aGlzLmN1cnJlbnROb3p6bGVJZCkge1xuICAgICAgdGhpcy5kcmF3U3VwZXJzb25pY1BsdW1lKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3VwZXJzb25pY1BsdW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvcmUgPSBDT1JFX1NQRUNTW3RoaXMuY3VycmVudENvcmVJZCFdO1xuICAgIGNvbnN0IG1vZGUgPSB0aGlzLmlzVGl0bGVQcmV2aWV3ID8gJ292ZXJfZXhwYW5kZWQnIDogdGhpcy50ZWxlbWV0cnk/LnBsdW1lTW9kZSA/PyAnbWF0Y2hlZCc7XG4gICAgY29uc3QgZmxhcmUgPSB0aGlzLmlzVGl0bGVQcmV2aWV3ID8gMC43OCA6IHRoaXMudGVsZW1ldHJ5Py5mbGFyZUZhY3RvciA/PyAxLjA7XG4gICAgY29uc3Qgc3R1dHRlciA9IHRoaXMuaXNUaXRsZVByZXZpZXcgPyAwIDogdGhpcy50ZWxlbWV0cnk/LnN0dXR0ZXJJbnRlbnNpdHkgPz8gMDtcbiAgICBjb25zdCBkaWFtb25kQ291bnQgPSB0aGlzLmlzVGl0bGVQcmV2aWV3ID8gNSA6IHRoaXMudGVsZW1ldHJ5Py5kaWFtb25kQ291bnQgPz8gMztcblxuICAgIGNvbnN0IHN0YXJ0WCA9IHRoaXMubm96emxlRXhpdFggLSA0ICogdGhpcy5yaWdTY2FsZTtcbiAgICBjb25zdCB5MCA9IHRoaXMucmlnQXhpc1k7XG4gICAgY29uc3QgYmFzZUhhbGZIID0gTWF0aC5tYXgoMTYgKiB0aGlzLnJpZ1NjYWxlLCB0aGlzLm5venpsZUV4aXRIYWxmSCAqIDAuODgpO1xuICAgIGNvbnN0IGF2YWlsYWJsZVcgPSBNYXRoLm1heCgxODAsIHRoaXMuc2NhbGUud2lkdGggLSBzdGFydFggLSAxOCk7XG5cbiAgICAvLyBGbGFtZW91dCBpbiB2YWN1dW06IGNvbGQgc3B1dHRlcmluZyBzbW9rZSBwdWZmLCBubyB0aHJ1c3QgcGx1bWVcbiAgICBpZiAobW9kZSA9PT0gJ2ZsYW1lb3V0Jykge1xuICAgICAgY29uc3QgcHVmZlIgPSAoMjggKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAxNCkgKiA4KSAqIHRoaXMucmlnU2NhbGU7XG4gICAgICB0aGlzLnBsdW1lR3JhcGhpY3MuZmlsbFN0eWxlKDB4NTU3Nzk5LCAwLjM1KTtcbiAgICAgIHRoaXMucGx1bWVHcmFwaGljcy5maWxsQ2lyY2xlKHN0YXJ0WCArIDI2ICogdGhpcy5yaWdTY2FsZSwgeTAsIHB1ZmZSKTtcbiAgICAgIHRoaXMucGx1bWVHcmFwaGljcy5maWxsU3R5bGUoMHhmZjVhNmUsIDAuMjggKyAwLjE1ICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMjIpKTtcbiAgICAgIHRoaXMucGx1bWVHcmFwaGljcy5maWxsQ2lyY2xlKHN0YXJ0WCArIDggKiB0aGlzLnJpZ1NjYWxlLCB5MCwgcHVmZlIgKiAwLjU1KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTdHV0dGVyIGZsaWNrZXIgZHJvcCBvbiBzZXZlcmUgb3Zlci1leHBhbnNpb25cbiAgICBjb25zdCBzcHV0dGVyV2F2ZSA9XG4gICAgICBzdHV0dGVyID4gMC4yNSA/IDAuNjIgKyAwLjM4ICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogNDIpICogTWF0aC5jb3ModGhpcy5zaW1UaW1lICogMTkpIDogMS4wO1xuICAgIGNvbnN0IHJhbXBJbiA9IHRoaXMuaXNUaXRsZVByZXZpZXcgPyAxLjAgOiBNYXRoLm1pbigxLCB0aGlzLmJ1cm5Qcm9ncmVzcyAqIDUuNSArIDAuMik7XG4gICAgY29uc3QgcGx1bWVMZW4gPVxuICAgICAgYXZhaWxhYmxlVyAqXG4gICAgICAobW9kZSA9PT0gJ21hdGNoZWQnID8gMC45MiA6IG1vZGUgPT09ICd1bmRlcl9leHBhbmRlZCcgPyAwLjc4IDogMC43NCkgKlxuICAgICAgcmFtcEluICpcbiAgICAgICgwLjkyICsgMC4wOCAqIHNwdXR0ZXJXYXZlKTtcblxuICAgIGNvbnN0IHNlZ21lbnRzID0gMjg7XG4gICAgY29uc3QgdXBwZXJPdXRlcjogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlciB9PiA9IFtdO1xuICAgIGNvbnN0IGxvd2VyT3V0ZXI6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4gPSBbXTtcbiAgICBjb25zdCB1cHBlcklubmVyOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+ID0gW107XG4gICAgY29uc3QgbG93ZXJJbm5lcjogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlciB9PiA9IFtdO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc2VnbWVudHM7IGkrKykge1xuICAgICAgY29uc3QgdCA9IGkgLyBzZWdtZW50cztcbiAgICAgIGNvbnN0IHggPSBzdGFydFggKyB0ICogcGx1bWVMZW47XG4gICAgICBsZXQgaGFsZkggPSBiYXNlSGFsZkg7XG5cbiAgICAgIGNvbnN0IHRhaWxUYXBlciA9IE1hdGgucG93KE1hdGgubWF4KDAsIDEgLSBNYXRoLm1heCgwLCAodCAtIDAuNzIpIC8gMC4yOCkpLCAwLjcpO1xuXG4gICAgICBpZiAobW9kZSA9PT0gJ21hdGNoZWQnKSB7XG4gICAgICAgIC8vIFNsZWVrIGNvbGxpbWF0ZWQgamV0IHRhcGVyaW5nIHNtb290aGx5IGF0IHRhaWxcbiAgICAgICAgaGFsZkggPSBiYXNlSGFsZkggKiAoMS4wIC0gdCAqIDAuMjYgKyAwLjA0ICogTWF0aC5zaW4odCAqIDE0IC0gdGhpcy5zaW1UaW1lICogMjYpKSAqIHRhaWxUYXBlcjtcbiAgICAgIH0gZWxzZSBpZiAobW9kZSA9PT0gJ3VuZGVyX2V4cGFuZGVkJykge1xuICAgICAgICAvLyBCYWxsb29ucyBvdXQgZHJhbWF0aWNhbGx5IHJpZ2h0IGFmdGVyIG5venpsZSBleGl0LCBmZWF0aGVycyBhdCB0YWlsXG4gICAgICAgIGNvbnN0IGJhbGxvb24gPSAxICsgKGZsYXJlIC0gMSkgKiBNYXRoLnNpbihNYXRoLm1pbigxLCB0ICogMi4xKSAqIE1hdGguUEkgKiAwLjU1KTtcbiAgICAgICAgaGFsZkggPSBiYXNlSGFsZkggKiBiYWxsb29uICogKDEgLSB0ICogMC4xNikgKiB0YWlsVGFwZXI7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBPdmVyLWV4cGFuZGVkOiBwaW5jaGVkIHNpbnVzb2lkYWwgc2hvY2sgY2VsbHMgdGFwZXJpbmcgY2xlYW5seSFcbiAgICAgICAgY29uc3QgcGluY2ggPSBNYXRoLmFicyhNYXRoLmNvcyh0ICogTWF0aC5QSSAqIGRpYW1vbmRDb3VudCkpO1xuICAgICAgICBjb25zdCBlbnZlbG9wZSA9IDAuNTQgKyAwLjQ2ICogcGluY2g7XG4gICAgICAgIGhhbGZIID0gYmFzZUhhbGZIICogZmxhcmUgKiBlbnZlbG9wZSAqICgxIC0gdCAqIDAuMikgKiB0YWlsVGFwZXI7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGppdHRlciA9XG4gICAgICAgIHN0dXR0ZXIgPiAwLjI1ID8gTWF0aC5zaW4odGhpcy5zaW1UaW1lICogNTUgKyBpICogMS40KSAqIHN0dXR0ZXIgKiAxMCAqIHRoaXMucmlnU2NhbGUgOiAwO1xuXG4gICAgICB1cHBlck91dGVyLnB1c2goeyB4LCB5OiB5MCAtIGhhbGZIICsgaml0dGVyIH0pO1xuICAgICAgbG93ZXJPdXRlci5wdXNoKHsgeCwgeTogeTAgKyBoYWxmSCArIGppdHRlciB9KTtcbiAgICAgIHVwcGVySW5uZXIucHVzaCh7IHgsIHk6IHkwIC0gaGFsZkggKiAwLjUyICsgaml0dGVyICogMC42IH0pO1xuICAgICAgbG93ZXJJbm5lci5wdXNoKHsgeCwgeTogeTAgKyBoYWxmSCAqIDAuNTIgKyBqaXR0ZXIgKiAwLjYgfSk7XG4gICAgfVxuXG4gICAgLy8gT3V0ZXIgbHVtaW5vdXMgZ2xvdyBwbHVtZVxuICAgIGNvbnN0IG91dGVyQ29sb3IgPVxuICAgICAgbW9kZSA9PT0gJ3NldmVyZV9vdmVyX2V4cGFuZGVkJ1xuICAgICAgICA/IDB4ZmY1YTQ1XG4gICAgICAgIDogdGhpcy5jdXJyZW50UmVnaW1lID09PSAndmFjdXVtJ1xuICAgICAgICA/IDB4YTg2YmZmXG4gICAgICAgIDogY29yZS5wbHVtZUNvbG9yO1xuXG4gICAgdGhpcy5maWxsUGx1bWVQb2x5Z29uKHVwcGVyT3V0ZXIsIGxvd2VyT3V0ZXIsIG91dGVyQ29sb3IsIDAuMjggKiBzcHV0dGVyV2F2ZSk7XG4gICAgdGhpcy5maWxsUGx1bWVQb2x5Z29uKHVwcGVyT3V0ZXIsIGxvd2VyT3V0ZXIsIDB4ZmY5ZDNiLCAwLjIyICogc3B1dHRlcldhdmUpO1xuICAgIHRoaXMuZmlsbFBsdW1lUG9seWdvbih1cHBlcklubmVyLCBsb3dlcklubmVyLCBjb3JlLmNvcmVDb2xvciwgMC42MiAqIHNwdXR0ZXJXYXZlKTtcblxuICAgIC8vIERyYXcgbHVtaW5vdXMgTWFjaCBzaG9jayBkaWFtb25kcyFcbiAgICBpZiAoZGlhbW9uZENvdW50ID4gMCkge1xuICAgICAgY29uc3QgY2VsbExlbiA9IHBsdW1lTGVuIC8gKGRpYW1vbmRDb3VudCArIDAuNik7XG4gICAgICBjb25zdCBpc1N0cm9uZ0RpYW1vbmRzID0gbW9kZSA9PT0gJ292ZXJfZXhwYW5kZWQnIHx8IG1vZGUgPT09ICdzZXZlcmVfb3Zlcl9leHBhbmRlZCc7XG4gICAgICBjb25zdCBkaWFtb25kQWxwaGEgPSBpc1N0cm9uZ0RpYW1vbmRzID8gMC45MiA6IDAuNDI7XG5cbiAgICAgIGZvciAobGV0IGQgPSAwOyBkIDwgZGlhbW9uZENvdW50OyBkKyspIHtcbiAgICAgICAgY29uc3QgY3ggPSBzdGFydFggKyAoZCArIDAuNTUpICogY2VsbExlbjtcbiAgICAgICAgY29uc3QgZmFkZSA9IE1hdGgubWF4KDAuMiwgMSAtIGQgLyAoZGlhbW9uZENvdW50ICsgMC44KSk7XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMC45ICsgMC4xICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMzQgLSBkICogMS4zKTtcbiAgICAgICAgY29uc3QgcnggPSBjZWxsTGVuICogKGlzU3Ryb25nRGlhbW9uZHMgPyAwLjM4IDogMC4yOCkgKiBwdWxzZTtcbiAgICAgICAgY29uc3QgcnkgPSBiYXNlSGFsZkggKiAoaXNTdHJvbmdEaWFtb25kcyA/IDAuNDQgOiAwLjI0KSAqIGZhZGUgKiBwdWxzZTtcblxuICAgICAgICAvLyBPdXRlciBhbWJlci92aW9sZXQgZGlhbW9uZCBoYWxvXG4gICAgICAgIHRoaXMucGx1bWVHcmFwaGljcy5maWxsU3R5bGUoXG4gICAgICAgICAgdGhpcy5jdXJyZW50Q29yZUlkID09PSAncm9ja2V0JyA/IDB4ZDI5YmZmIDogMHhmZmIzNDcsXG4gICAgICAgICAgZGlhbW9uZEFscGhhICogMC41NSAqIGZhZGUgKiBzcHV0dGVyV2F2ZVxuICAgICAgICApO1xuICAgICAgICB0aGlzLmRyYXdEaWFtb25kKGN4LCB5MCwgcnggKiAxLjI1LCByeSAqIDEuMjUpO1xuXG4gICAgICAgIC8vIFdoaXRlLWhvdCBNYWNoIHNob2NrIGNvcmVcbiAgICAgICAgdGhpcy5wbHVtZUdyYXBoaWNzLmZpbGxTdHlsZSgweGZmZmZmZiwgZGlhbW9uZEFscGhhICogZmFkZSAqIHNwdXR0ZXJXYXZlKTtcbiAgICAgICAgdGhpcy5kcmF3RGlhbW9uZChjeCwgeTAsIHJ4ICogMC43MiwgcnkgKiAwLjU4KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBCYWNrcHJlc3N1cmUgc2hvY2t3YXZlIHJpbmdzIHNsYW1taW5nIGJhY2t3YXJkIG9uIHNldmVyZSBvdmVyLWV4cGFuc2lvblxuICAgIGlmIChzdHV0dGVyID4gMC4zKSB7XG4gICAgICBjb25zdCByaW5nUGhhc2UgPSAodGhpcy5zaW1UaW1lICogNC41KSAlIDE7XG4gICAgICBjb25zdCByeCA9IHN0YXJ0WCArICgxIC0gcmluZ1BoYXNlKSAqIDk1ICogdGhpcy5yaWdTY2FsZTtcbiAgICAgIHRoaXMucGx1bWVHcmFwaGljcy5saW5lU3R5bGUoMywgMHhmZjVhNmUsICgxIC0gcmluZ1BoYXNlKSAqIDAuODUpO1xuICAgICAgdGhpcy5wbHVtZUdyYXBoaWNzLnN0cm9rZUVsbGlwc2UoXG4gICAgICAgIHJ4LFxuICAgICAgICB5MCxcbiAgICAgICAgMTggKiB0aGlzLnJpZ1NjYWxlLFxuICAgICAgICBiYXNlSGFsZkggKiAoMS4yNSArIHJpbmdQaGFzZSAqIDAuNilcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gRXhoYXVzdCBzcGFya3NcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5zcGFya3MpIHtcbiAgICAgIGNvbnN0IGEgPSAxIC0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgICAgdGhpcy5wbHVtZUdyYXBoaWNzLmZpbGxTdHlsZShwLmNvbG9yLCBhICogMC44NSk7XG4gICAgICB0aGlzLnBsdW1lR3JhcGhpY3MuZmlsbENpcmNsZShwLngsIHAueSwgcC5zaXplKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbGxQbHVtZVBvbHlnb24oXG4gICAgdXBwZXI6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4sXG4gICAgbG93ZXI6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4sXG4gICAgY29sb3I6IG51bWJlcixcbiAgICBhbHBoYTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIHRoaXMucGx1bWVHcmFwaGljcy5maWxsU3R5bGUoY29sb3IsIGFscGhhKTtcbiAgICB0aGlzLnBsdW1lR3JhcGhpY3MuYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5wbHVtZUdyYXBoaWNzLm1vdmVUbyh1cHBlclswXS54LCB1cHBlclswXS55KTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHVwcGVyLmxlbmd0aDsgaSsrKSB7XG4gICAgICB0aGlzLnBsdW1lR3JhcGhpY3MubGluZVRvKHVwcGVyW2ldLngsIHVwcGVyW2ldLnkpO1xuICAgIH1cbiAgICBmb3IgKGxldCBpID0gbG93ZXIubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHRoaXMucGx1bWVHcmFwaGljcy5saW5lVG8obG93ZXJbaV0ueCwgbG93ZXJbaV0ueSk7XG4gICAgfVxuICAgIHRoaXMucGx1bWVHcmFwaGljcy5jbG9zZVBhdGgoKTtcbiAgICB0aGlzLnBsdW1lR3JhcGhpY3MuZmlsbFBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RpYW1vbmQoY3g6IG51bWJlciwgY3k6IG51bWJlciwgcng6IG51bWJlciwgcnk6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucGx1bWVHcmFwaGljcy5iZWdpblBhdGgoKTtcbiAgICB0aGlzLnBsdW1lR3JhcGhpY3MubW92ZVRvKGN4IC0gcngsIGN5KTtcbiAgICB0aGlzLnBsdW1lR3JhcGhpY3MubGluZVRvKGN4LCBjeSAtIHJ5KTtcbiAgICB0aGlzLnBsdW1lR3JhcGhpY3MubGluZVRvKGN4ICsgcngsIGN5KTtcbiAgICB0aGlzLnBsdW1lR3JhcGhpY3MubGluZVRvKGN4LCBjeSArIHJ5KTtcbiAgICB0aGlzLnBsdW1lR3JhcGhpY3MuY2xvc2VQYXRoKCk7XG4gICAgdGhpcy5wbHVtZUdyYXBoaWNzLmZpbGxQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBDT1JFX09SREVSLFxuICBDT1JFX1NQRUNTLFxuICBHTE9TU0FSWV9JVEVNUyxcbiAgTk9aWkxFX09SREVSLFxuICBOT1paTEVfU1BFQ1MsXG4gIFJFR0lNRV9PUkRFUixcbiAgUkVHSU1FX1NQRUNTLFxuICBUVVRPUklBTF9TVEVQUyxcbn0gZnJvbSAnLi4vZGF0YS9wcm9wdWxzaW9uRGF0YSc7XG5pbXBvcnQge1xuICBDb25jZXB0Q2FyZCxcbiAgQ29yZUlkLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgTm96emxlSWQsXG4gIFJlZ2ltZUlkLFxuICBUZXN0UmVzdWx0LFxuICBUcml2aWFRdWVzdGlvbixcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZENhbGxiYWNrcyB7XG4gIG9uU3RhcnRMYWIoKTogdm9pZDtcbiAgb25TZWxlY3RSZWdpbWUoaWQ6IFJlZ2ltZUlkKTogdm9pZDtcbiAgb25Nb3VudENvcmUoaWQ6IENvcmVJZCk6IHZvaWQ7XG4gIG9uTW91bnROb3p6bGUoaWQ6IE5venpsZUlkKTogdm9pZDtcbiAgb25TZXRSYXRpbyhyYXRpbzogbnVtYmVyKTogdm9pZDtcbiAgb25JZ25pdGVUb2dnbGUoKTogdm9pZDtcbiAgb25Ta2lwVHV0b3JpYWwoKTogdm9pZDtcbiAgb25Ub2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIG9uT3BlblRyaXZpYSgpOiB2b2lkO1xuICBvblRyaXZpYUFuc3dlcmVkKGNvcnJlY3Q6IGJvb2xlYW4pOiB2b2lkO1xuICBvbkRyYWdTdGF0ZShraW5kOiAnY29yZScgfCAnbm96emxlJyB8IG51bGwpOiB2b2lkO1xuICBnZXRSaWdEcm9wQm91bmRzKCk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHc6IG51bWJlcjsgaDogbnVtYmVyIH0gfCBudWxsO1xuICBwbGF5Q2xpY2soKTogdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGNiOiBIdWRDYWxsYmFja3M7XG5cbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBidG5TdGFydExhYiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtbGFiJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKSE7XG4gIHByaXZhdGUgcmVnaW1lVGFic0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlZ2ltZS10YWJzJykhO1xuICBwcml2YXRlIGNvcmVDYXJkc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvcmUtY2FyZHMnKSE7XG4gIHByaXZhdGUgbm96emxlQ2FyZHNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdub3p6bGUtY2FyZHMnKSE7XG5cbiAgcHJpdmF0ZSB2YWxQcmVzc3VyZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtcHJlc3N1cmUnKSE7XG4gIHByaXZhdGUgdmFsSXNwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1pc3AnKSE7XG4gIHByaXZhdGUgdmFsVHdyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC10d3InKSE7XG4gIHByaXZhdGUgdmFsRWZmID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1lZmYnKSE7XG4gIHByaXZhdGUgdmFsU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXNjb3JlJykhO1xuICBwcml2YXRlIGJvb3N0QmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm9vc3QtYmFkZ2UnKSE7XG5cbiAgcHJpdmF0ZSBwbHVtZVN0YXR1c1BpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGx1bWUtc3RhdHVzLXBpbGwnKSE7XG4gIHByaXZhdGUgdHV0b3JpYWxCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFubmVyJykhO1xuICBwcml2YXRlIHR1dFN0ZXBUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtdGFnJykhO1xuICBwcml2YXRlIHR1dFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC10aXRsZScpITtcbiAgcHJpdmF0ZSB0dXRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1ib2R5JykhO1xuICBwcml2YXRlIGJ0blNraXBUdXRvcmlhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2tpcC10dXRvcmlhbCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZXhwYW5zaW9uU2xpZGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V4cGFuc2lvbi1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHZhbFJhdGlvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1yYXRpbycpITtcbiAgcHJpdmF0ZSBzbGlkZXJUYXJnZXRIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci10YXJnZXQtaGludCcpITtcbiAgcHJpdmF0ZSBidG5JZ25pdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWlnbml0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blRyaXZpYSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHJpdmlhJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR2xvc3NhcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZHJhZ0dob3N0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RyYWctZ2hvc3QnKSE7XG4gIHByaXZhdGUgZHJhZ0dob3N0SW1nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RyYWctZ2hvc3QtaW1nJykgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBkcmFnR2hvc3RMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkcmFnLWdob3N0LWxhYmVsJykhO1xuXG4gIHByaXZhdGUgbW9kYWxCYWNrZHJvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1iYWNrZHJvcCcpITtcbiAgcHJpdmF0ZSBtb2RhbENvbnRlbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtY29udGVudCcpITtcblxuICBwcml2YXRlIGFjdGl2ZURyYWc6IHtcbiAgICBraW5kOiAnY29yZScgfCAnbm96emxlJztcbiAgICBpZDogQ29yZUlkIHwgTm96emxlSWQ7XG4gICAgc3RhcnRYOiBudW1iZXI7XG4gICAgc3RhcnRZOiBudW1iZXI7XG4gICAgbW92ZWQ6IGJvb2xlYW47XG4gIH0gfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIG1vZGFsT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIGlzVG91Y2ggPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IEh1ZENhbGxiYWNrcykge1xuICAgIHRoaXMuY2IgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5pc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuICAgIHRoaXMuYnVpbGRTdGF0aWNDYXJkcygpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHVibGljIGlzTW9kYWxPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1vZGFsT3BlbjtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTdGF0aWNDYXJkcygpOiB2b2lkIHtcbiAgICAvLyBVcGRhdGUgdG91Y2gvZGVza3RvcCBoaW50c1xuICAgIGNvbnN0IGhpbnRUZXh0ID0gdGhpcy5pc1RvdWNoID8gJ1RhcCBvciBkcmFnJyA6ICdEcmFnIG9yIGNsaWNrJztcbiAgICBjb25zdCBjb3JlSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3Yi1jb3JlLWhpbnQnKTtcbiAgICBjb25zdCBub3p6bGVIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3diLW5venpsZS1oaW50Jyk7XG4gICAgaWYgKGNvcmVIaW50KSBjb3JlSGludC50ZXh0Q29udGVudCA9IGhpbnRUZXh0O1xuICAgIGlmIChub3p6bGVIaW50KSBub3p6bGVIaW50LnRleHRDb250ZW50ID0gaGludFRleHQ7XG5cbiAgICAvLyBCdWlsZCBDb3JlIENhcmRzXG4gICAgdGhpcy5jb3JlQ2FyZHNFbC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGlkIG9mIENPUkVfT1JERVIpIHtcbiAgICAgIGNvbnN0IHNwZWMgPSBDT1JFX1NQRUNTW2lkXTtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ3BhcnQtY2FyZCc7XG4gICAgICBjYXJkLmRhdGFzZXQucGFydEtpbmQgPSAnY29yZSc7XG4gICAgICBjYXJkLmRhdGFzZXQucGFydElkID0gaWQ7XG4gICAgICBjYXJkLnNldEF0dHJpYnV0ZSgncm9sZScsICdidXR0b24nKTtcbiAgICAgIGNhcmQuc2V0QXR0cmlidXRlKCd0YWJpbmRleCcsICcwJyk7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGltZyBjbGFzcz1cInBhcnQtdGh1bWIgJHtzcGVjLmZsaXBYID8gJ2ZsaXAteCcgOiAnJ31cIiBzcmM9XCIke3NwZWMuc3ByaXRlVXJsfVwiIGFsdD1cIiR7c3BlYy5zaG9ydE5hbWV9XCIgLz5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBhcnQtbmFtZVwiPiR7c3BlYy5zaG9ydE5hbWV9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwYXJ0LW1ldGFcIj4ke3NwZWMubmVlZHNBaXIgPyBgQnlwYXNzICR7c3BlYy5ieXBhc3NSYXRpb31gIDogJ1NwYWNlIFx1MjAyMiBMT1gnfTwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMuYXR0YWNoUGFydERyYWdBbmRDbGljayhjYXJkLCAnY29yZScsIGlkLCBzcGVjLnNwcml0ZVVybCwgc3BlYy5zaG9ydE5hbWUsIHNwZWMuZmxpcFgpO1xuICAgICAgdGhpcy5jb3JlQ2FyZHNFbC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG5cbiAgICAvLyBCdWlsZCBOb3p6bGUgQ2FyZHNcbiAgICB0aGlzLm5venpsZUNhcmRzRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBpZCBvZiBOT1paTEVfT1JERVIpIHtcbiAgICAgIGNvbnN0IHNwZWMgPSBOT1paTEVfU1BFQ1NbaWRdO1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAncGFydC1jYXJkJztcbiAgICAgIGNhcmQuZGF0YXNldC5wYXJ0S2luZCA9ICdub3p6bGUnO1xuICAgICAgY2FyZC5kYXRhc2V0LnBhcnRJZCA9IGlkO1xuICAgICAgY2FyZC5zZXRBdHRyaWJ1dGUoJ3JvbGUnLCAnYnV0dG9uJyk7XG4gICAgICBjYXJkLnNldEF0dHJpYnV0ZSgndGFiaW5kZXgnLCAnMCcpO1xuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxpbWcgY2xhc3M9XCJwYXJ0LXRodW1iXCIgc3JjPVwiJHtzcGVjLnNwcml0ZVVybH1cIiBhbHQ9XCIke3NwZWMuc2hvcnROYW1lfVwiIC8+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwYXJ0LW5hbWVcIj4ke3NwZWMuc2hvcnROYW1lfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFydC1tZXRhXCI+JmVwc2lsb247ICR7c3BlYy5kZWZhdWx0UmF0aW99OjE8L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLmF0dGFjaFBhcnREcmFnQW5kQ2xpY2soY2FyZCwgJ25venpsZScsIGlkLCBzcGVjLnNwcml0ZVVybCwgc3BlYy5zaG9ydE5hbWUsIGZhbHNlKTtcbiAgICAgIHRoaXMubm96emxlQ2FyZHNFbC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGF0dGFjaFBhcnREcmFnQW5kQ2xpY2soXG4gICAgZWw6IEhUTUxFbGVtZW50LFxuICAgIGtpbmQ6ICdjb3JlJyB8ICdub3p6bGUnLFxuICAgIGlkOiBDb3JlSWQgfCBOb3p6bGVJZCxcbiAgICBpbWdVcmw6IHN0cmluZyxcbiAgICBsYWJlbDogc3RyaW5nLFxuICAgIGZsaXBYOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGV2KSA9PiB7XG4gICAgICBpZiAoZXYuYnV0dG9uICE9PSAwICYmIGV2LnBvaW50ZXJUeXBlID09PSAnbW91c2UnKSByZXR1cm47XG4gICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5hY3RpdmVEcmFnID0ge1xuICAgICAgICBraW5kLFxuICAgICAgICBpZCxcbiAgICAgICAgc3RhcnRYOiBldi5jbGllbnRYLFxuICAgICAgICBzdGFydFk6IGV2LmNsaWVudFksXG4gICAgICAgIG1vdmVkOiBmYWxzZSxcbiAgICAgIH07XG4gICAgICB0aGlzLmRyYWdHaG9zdEltZy5zcmMgPSBpbWdVcmw7XG4gICAgICB0aGlzLmRyYWdHaG9zdEltZy5zdHlsZS50cmFuc2Zvcm0gPSBmbGlwWCA/ICdzY2FsZVgoLTEpJyA6ICdub25lJztcbiAgICAgIHRoaXMuZHJhZ0dob3N0TGFiZWwudGV4dENvbnRlbnQgPSBsYWJlbDtcbiAgICB9KTtcblxuICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZXYpID0+IHtcbiAgICAgIGlmIChldi5rZXkgPT09ICdFbnRlcicgfHwgZXYua2V5ID09PSAnICcpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaWYgKGtpbmQgPT09ICdjb3JlJykgdGhpcy5jYi5vbk1vdW50Q29yZShpZCBhcyBDb3JlSWQpO1xuICAgICAgICBlbHNlIHRoaXMuY2Iub25Nb3VudE5venpsZShpZCBhcyBOb3p6bGVJZCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydExhYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25TdGFydExhYigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5leHBhbnNpb25TbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBjb25zdCB2YWwgPSBwYXJzZUZsb2F0KHRoaXMuZXhwYW5zaW9uU2xpZGVyLnZhbHVlKTtcbiAgICAgIHRoaXMuY2Iub25TZXRSYXRpbyh2YWwpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5JZ25pdGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uSWduaXRlVG9nZ2xlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blNraXBUdXRvcmlhbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2IucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNiLm9uU2tpcFR1dG9yaWFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blRyaXZpYS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2IucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNiLm9uT3BlblRyaXZpYSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5HbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2IucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNob3dHbG9zc2FyeU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNdXRlZCcgOiAnU0ZYIE9uJztcbiAgICB9KTtcblxuICAgIC8vIEdsb2JhbCBwb2ludGVyIG1vdmUvdXAgZm9yIHNtb290aCBkcmFnLWFuZC1kcm9wIG9udG8gdGVzdCByaWdcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZXYpID0+IHtcbiAgICAgIGlmICghdGhpcy5hY3RpdmVEcmFnKSByZXR1cm47XG4gICAgICBjb25zdCBkeCA9IGV2LmNsaWVudFggLSB0aGlzLmFjdGl2ZURyYWcuc3RhcnRYO1xuICAgICAgY29uc3QgZHkgPSBldi5jbGllbnRZIC0gdGhpcy5hY3RpdmVEcmFnLnN0YXJ0WTtcbiAgICAgIGlmICghdGhpcy5hY3RpdmVEcmFnLm1vdmVkICYmIE1hdGguaHlwb3QoZHgsIGR5KSA+IDEwKSB7XG4gICAgICAgIHRoaXMuYWN0aXZlRHJhZy5tb3ZlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuZHJhZ0dob3N0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLmNiLm9uRHJhZ1N0YXRlKHRoaXMuYWN0aXZlRHJhZy5raW5kKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmFjdGl2ZURyYWcubW92ZWQpIHtcbiAgICAgICAgdGhpcy5kcmFnR2hvc3Quc3R5bGUubGVmdCA9IGAke2V2LmNsaWVudFh9cHhgO1xuICAgICAgICB0aGlzLmRyYWdHaG9zdC5zdHlsZS50b3AgPSBgJHtldi5jbGllbnRZfXB4YDtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoZXYpID0+IHtcbiAgICAgIGlmICghdGhpcy5hY3RpdmVEcmFnKSByZXR1cm47XG4gICAgICBjb25zdCBkcmFnID0gdGhpcy5hY3RpdmVEcmFnO1xuICAgICAgdGhpcy5hY3RpdmVEcmFnID0gbnVsbDtcbiAgICAgIHRoaXMuZHJhZ0dob3N0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYi5vbkRyYWdTdGF0ZShudWxsKTtcblxuICAgICAgLy8gRWl0aGVyIGEgY2xlYW4gdGFwL2NsaWNrIE9SIGRyb3BwZWQgb3ZlciB0aGUgdGVzdCByaWcgYXJlYSBtb3VudHMgdGhlIHBhcnQhXG4gICAgICBsZXQgc2hvdWxkTW91bnQgPSAhZHJhZy5tb3ZlZDtcbiAgICAgIGlmIChkcmFnLm1vdmVkKSB7XG4gICAgICAgIGNvbnN0IGJvdW5kcyA9IHRoaXMuY2IuZ2V0UmlnRHJvcEJvdW5kcygpO1xuICAgICAgICBpZiAoXG4gICAgICAgICAgIWJvdW5kcyB8fFxuICAgICAgICAgIChldi5jbGllbnRYID49IGJvdW5kcy54ICYmXG4gICAgICAgICAgICBldi5jbGllbnRYIDw9IGJvdW5kcy54ICsgYm91bmRzLncgJiZcbiAgICAgICAgICAgIGV2LmNsaWVudFkgPj0gYm91bmRzLnkgJiZcbiAgICAgICAgICAgIGV2LmNsaWVudFkgPD0gYm91bmRzLnkgKyBib3VuZHMuaClcbiAgICAgICAgKSB7XG4gICAgICAgICAgc2hvdWxkTW91bnQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChzaG91bGRNb3VudCkge1xuICAgICAgICBpZiAoZHJhZy5raW5kID09PSAnY29yZScpIHRoaXMuY2Iub25Nb3VudENvcmUoZHJhZy5pZCBhcyBDb3JlSWQpO1xuICAgICAgICBlbHNlIHRoaXMuY2Iub25Nb3VudE5venpsZShkcmFnLmlkIGFzIE5venpsZUlkKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGV2KSA9PiB7XG4gICAgICBpZiAoZXYua2V5ID09PSAnRXNjYXBlJyAmJiB0aGlzLm1vZGFsT3Blbikge1xuICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzeW5jTXV0ZUxhYmVsKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ1NGWCBPbic7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIC8vIFRpdGxlIHZzIFBsYXlpbmcgdmlzaWJpbGl0eVxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICAvLyBSZWdpbWUgVGFic1xuICAgIHRoaXMucmVnaW1lVGFic0VsLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgcmlkIG9mIFJFR0lNRV9PUkRFUikge1xuICAgICAgY29uc3Qgc3BlYyA9IFJFR0lNRV9TUEVDU1tyaWRdO1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSBzdGF0ZS51bmxvY2tlZFJlZ2ltZXMuaW5jbHVkZXMocmlkKTtcbiAgICAgIGNvbnN0IGJlc3QgPSBzdGF0ZS5iZXN0U2NvcmVzW3JpZF0gfHwgMDtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGByZWdpbWUtdGFiICR7c3RhdGUucmVnaW1lID09PSByaWQgPyAnYWN0aXZlJyA6ICcnfSAke3VubG9ja2VkID8gJycgOiAnbG9ja2VkJ31gO1xuICAgICAgY29uc3QgYmFkZ2UgPSBiZXN0ID49IDg1ID8gJ1x1MjYwNScgOiBiZXN0ID49IDY1ID8gJ1x1MjVDNicgOiB1bmxvY2tlZCA/ICcnIDogJ1x1RDgzRFx1REQxMic7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuPiR7c3BlYy5zaG9ydE5hbWV9PC9zcGFuPiR7YmFkZ2UgPyBgPHNwYW4gY2xhc3M9XCJyZWdpbWUtc3RhclwiPiR7YmFkZ2V9PC9zcGFuPmAgOiAnJ31gO1xuICAgICAgYnRuLnRpdGxlID0gdW5sb2NrZWQgPyBgJHtzcGVjLm5hbWV9ICgke3NwZWMuYWx0aXR1ZGVMYWJlbH0pYCA6ICdDZXJ0aWZ5IHByZXZpb3VzIGFsdGl0dWRlIHRvIHVubG9jayc7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmICghdW5sb2NrZWQpIHJldHVybjtcbiAgICAgICAgdGhpcy5jYi5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5jYi5vblNlbGVjdFJlZ2ltZShyaWQpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnJlZ2ltZVRhYnNFbC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cblxuICAgIC8vIFRlbGVtZXRyeSBSZWFkb3V0c1xuICAgIGNvbnN0IHQgPSBzdGF0ZS50ZWxlbWV0cnk7XG4gICAgdGhpcy52YWxQcmVzc3VyZS50ZXh0Q29udGVudCA9IGAke3QuYW1iaWVudFByZXNzdXJlQXRtLnRvRml4ZWQoMil9IGF0bWA7XG4gICAgdGhpcy52YWxJc3AudGV4dENvbnRlbnQgPSB0LmlzcCA+IDAgPyBgJHt0LmlzcH0gc2AgOiAnXHUyMDE0JztcbiAgICB0aGlzLnZhbFR3ci50ZXh0Q29udGVudCA9IHQudHdyID4gMCA/IGAke3QudHdyLnRvRml4ZWQoMSl9YCA6ICdcdTIwMTQnO1xuICAgIHRoaXMudmFsRWZmLnRleHRDb250ZW50ID0gdC5lZmZpY2llbmN5UGN0ID4gMCA/IGAke3QuZWZmaWNpZW5jeVBjdH0lYCA6ICdcdTIwMTQnO1xuICAgIHRoaXMudmFsU2NvcmUudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5zY29yZX1gO1xuXG4gICAgdGhpcy52YWxFZmYuY2xhc3NOYW1lID0gYGdhdWdlLXZhbHVlICR7XG4gICAgICB0LmVmZmljaWVuY3lQY3QgPj0gODIgPyAnZ29vZCcgOiB0LmVmZmljaWVuY3lQY3QgPj0gNTUgPyAnd2FybicgOiB0LmVmZmljaWVuY3lQY3QgPiAwID8gJ2JhZCcgOiAnJ1xuICAgIH1gO1xuICAgIHRoaXMudmFsSXNwLmNsYXNzTmFtZSA9IGBnYXVnZS12YWx1ZSAke3N0YXRlLmlzcEJvb3N0QWN0aXZlID8gJ2dvb2QnIDogJyd9YDtcblxuICAgIGlmIChzdGF0ZS5pc3BCb29zdEFjdGl2ZSkge1xuICAgICAgdGhpcy5ib29zdEJhZGdlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJvb3N0QmFkZ2UuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gU3RhdHVzIEJhbm5lclxuICAgIGlmIChzdGF0ZS5pc0ZpcmluZykge1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZChzdGF0ZS5idXJuUHJvZ3Jlc3MgKiAxMDApO1xuICAgICAgdGhpcy5wbHVtZVN0YXR1c1BpbGwudGV4dENvbnRlbnQgPSBgJHt0LnN0YXR1c0hlYWRsaW5lfSBcdTIwMjIgJHtwY3R9JWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGx1bWVTdGF0dXNQaWxsLnRleHRDb250ZW50ID0gdC5zdGF0dXNIZWFkbGluZTtcbiAgICB9XG5cbiAgICB0aGlzLnBsdW1lU3RhdHVzUGlsbC5jbGFzc05hbWUgPVxuICAgICAgdC5wbHVtZU1vZGUgPT09ICdtYXRjaGVkJ1xuICAgICAgICA/ICdtYXRjaGVkJ1xuICAgICAgICA6IHQucGx1bWVNb2RlID09PSAnc2V2ZXJlX292ZXJfZXhwYW5kZWQnIHx8IHQucGx1bWVNb2RlID09PSAnZmxhbWVvdXQnXG4gICAgICAgID8gJ2RhbmdlcidcbiAgICAgICAgOiB0LnBsdW1lTW9kZSA9PT0gJ292ZXJfZXhwYW5kZWQnIHx8IHQucGx1bWVNb2RlID09PSAndW5kZXJfZXhwYW5kZWQnXG4gICAgICAgID8gJ3dhcm4nXG4gICAgICAgIDogJyc7XG5cbiAgICAvLyBUdXRvcmlhbCBCYW5uZXIgJiBIaWdobGlnaHRzXG4gICAgY29uc3QgYWN0aXZlVHV0ID0gc3RhdGUudHV0b3JpYWxTdGVwID49IDAgJiYgc3RhdGUudHV0b3JpYWxTdGVwIDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoXG4gICAgICA/IFRVVE9SSUFMX1NURVBTW3N0YXRlLnR1dG9yaWFsU3RlcF1cbiAgICAgIDogbnVsbDtcblxuICAgIGlmIChhY3RpdmVUdXQpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnR1dFN0ZXBUYWcudGV4dENvbnRlbnQgPSBgVFVUT1JJQUwgU1RFUCAke2FjdGl2ZVR1dC5zdGVwTnVtYmVyfSBPRiAke1RVVE9SSUFMX1NURVBTLmxlbmd0aH1gO1xuICAgICAgdGhpcy50dXRUaXRsZS50ZXh0Q29udGVudCA9IGFjdGl2ZVR1dC50aXRsZTtcbiAgICAgIHRoaXMudHV0Qm9keS50ZXh0Q29udGVudCA9IGFjdGl2ZVR1dC5ib2R5O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBDYXJkIFNlbGVjdGlvbiAmIFR1dG9yaWFsIFB1bHNlXG4gICAgdGhpcy5jb3JlQ2FyZHNFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLnBhcnQtY2FyZCcpLmZvckVhY2goKGVsKSA9PiB7XG4gICAgICBjb25zdCBpZCA9IGVsLmRhdGFzZXQucGFydElkIGFzIENvcmVJZDtcbiAgICAgIGVsLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgc3RhdGUuY29yZUlkID09PSBpZCk7XG4gICAgICBlbC5jbGFzc0xpc3QudG9nZ2xlKCd0dXRvcmlhbC1wdWxzZScsIGFjdGl2ZVR1dD8uaGlnaGxpZ2h0VGFyZ2V0ID09PSAnY29yZScgJiYgaWQgPT09ICd0dXJib2ZhbicpO1xuICAgIH0pO1xuICAgIHRoaXMubm96emxlQ2FyZHNFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLnBhcnQtY2FyZCcpLmZvckVhY2goKGVsKSA9PiB7XG4gICAgICBjb25zdCBpZCA9IGVsLmRhdGFzZXQucGFydElkIGFzIE5venpsZUlkO1xuICAgICAgZWwuY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBzdGF0ZS5ub3p6bGVJZCA9PT0gaWQpO1xuICAgICAgZWwuY2xhc3NMaXN0LnRvZ2dsZSgndHV0b3JpYWwtcHVsc2UnLCBhY3RpdmVUdXQ/LmhpZ2hsaWdodFRhcmdldCA9PT0gJ25venpsZScgJiYgaWQgPT09ICduYXJyb3cnKTtcbiAgICB9KTtcblxuICAgIC8vIFNsaWRlciAmIElnbml0ZSBidXR0b25cbiAgICBpZiAoZG9jdW1lbnQuYWN0aXZlRWxlbWVudCAhPT0gdGhpcy5leHBhbnNpb25TbGlkZXIpIHtcbiAgICAgIHRoaXMuZXhwYW5zaW9uU2xpZGVyLnZhbHVlID0gU3RyaW5nKHN0YXRlLmV4cGFuc2lvblJhdGlvKTtcbiAgICB9XG4gICAgdGhpcy52YWxSYXRpby50ZXh0Q29udGVudCA9IGAke3N0YXRlLmV4cGFuc2lvblJhdGlvLnRvRml4ZWQoMSl9IDogMWA7XG4gICAgY29uc3QgcmVnU3BlYyA9IFJFR0lNRV9TUEVDU1tzdGF0ZS5yZWdpbWVdO1xuICAgIHRoaXMuc2xpZGVyVGFyZ2V0SGludC50ZXh0Q29udGVudCA9IGBUYXJnZXQ6IH4ke3JlZ1NwZWMuaWRlYWxSYXRpb0NlbnRlcn06MWA7XG5cbiAgICBjb25zdCByZWFkeVRvRmlyZSA9IEJvb2xlYW4oc3RhdGUuY29yZUlkICYmIHN0YXRlLm5venpsZUlkKTtcbiAgICB0aGlzLmJ0bklnbml0ZS5kaXNhYmxlZCA9ICFyZWFkeVRvRmlyZTtcbiAgICB0aGlzLmJ0bklnbml0ZS5jbGFzc0xpc3QudG9nZ2xlKCdmaXJpbmcnLCBzdGF0ZS5pc0ZpcmluZyk7XG4gICAgdGhpcy5idG5JZ25pdGUuY2xhc3NMaXN0LnRvZ2dsZShcbiAgICAgICd0dXRvcmlhbC1wdWxzZScsXG4gICAgICBhY3RpdmVUdXQ/LmhpZ2hsaWdodFRhcmdldCA9PT0gJ2lnbml0ZScgJiYgcmVhZHlUb0ZpcmUgJiYgIXN0YXRlLmlzRmlyaW5nXG4gICAgKTtcbiAgICB0aGlzLmJ0bklnbml0ZS50ZXh0Q29udGVudCA9IHN0YXRlLmlzRmlyaW5nID8gJ0Fib3J0IEJ1cm4nIDogJ0lnbml0ZSBUZXN0JztcbiAgfVxuXG4gIHB1YmxpYyBzaG93Q29uY2VwdE1vZGFsKGNhcmQ6IENvbmNlcHRDYXJkLCBvbkNsb3NlPzogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbENvbnRlbnQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPiR7Y2FyZC5raWNrZXJ9PC9kaXY+XG4gICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7Y2FyZC50aXRsZX08L2gyPlxuICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtjYXJkLmJvZHl9PC9wPlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhbGxvdXRcIj48c3Ryb25nPkluIFBsYWluIEVuZ2xpc2g6PC9zdHJvbmc+ICR7Y2FyZC5wbGFpbkV4YW1wbGV9PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIGlkPVwibW9kYWwtb2stYnRuXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiPkdvdCBJdCE8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLW9rLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2IucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIG9uQ2xvc2U/LigpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dUcml2aWFNb2RhbChxOiBUcml2aWFRdWVzdGlvbik6IHZvaWQge1xuICAgIHRoaXMubW9kYWxPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgY29uc3Qgb3B0aW9uc0h0bWwgPSBxLm9wdGlvbnNcbiAgICAgIC5tYXAoXG4gICAgICAgIChvcHQsIGlkeCkgPT5cbiAgICAgICAgICBgPGJ1dHRvbiBjbGFzcz1cInRyaXZpYS1vcHRcIiBkYXRhLWlkeD1cIiR7aWR4fVwiPiR7U3RyaW5nLmZyb21DaGFyQ29kZSg2NSArIGlkeCl9LiAke29wdH08L2J1dHRvbj5gXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG5cbiAgICB0aGlzLm1vZGFsQ29udGVudC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+RU5HSU5FRVJJTkcgVFJJVklBIFx1MjAyMiArMTUlIElTUCBCT09TVDwvZGl2PlxuICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke3EudG9waWN9PC9oMj5cbiAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPiR7cS5xdWVzdGlvbn08L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwidHJpdmlhLW9wdGlvbnNcIiBpZD1cInRyaXZpYS1vcHRzXCI+JHtvcHRpb25zSHRtbH08L2Rpdj5cbiAgICAgIDxkaXYgaWQ9XCJ0cml2aWEtZmVlZGJhY2tcIiBjbGFzcz1cIm1vZGFsLWNhbGxvdXQgaGlkZGVuXCI+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIGlkPVwidHJpdmlhLWNsb3NlLWJ0blwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiPkNsb3NlPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgY29uc3Qgb3B0cyA9IHRoaXMubW9kYWxDb250ZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudHJpdmlhLW9wdCcpO1xuICAgIGNvbnN0IGZiID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyaXZpYS1mZWVkYmFjaycpITtcbiAgICBjb25zdCBjbG9zZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0cml2aWEtY2xvc2UtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICBvcHRzLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBjaG9zZW4gPSBOdW1iZXIoYnRuLmRhdGFzZXQuaWR4KTtcbiAgICAgICAgY29uc3QgY29ycmVjdCA9IGNob3NlbiA9PT0gcS5jb3JyZWN0SW5kZXg7XG4gICAgICAgIG9wdHMuZm9yRWFjaCgoYiwgaSkgPT4ge1xuICAgICAgICAgIGIuZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICAgIGlmIChpID09PSBxLmNvcnJlY3RJbmRleCkgYi5jbGFzc0xpc3QuYWRkKCdjb3JyZWN0Jyk7XG4gICAgICAgICAgZWxzZSBpZiAoaSA9PT0gY2hvc2VuICYmICFjb3JyZWN0KSBiLmNsYXNzTGlzdC5hZGQoJ3dyb25nJyk7XG4gICAgICAgIH0pO1xuICAgICAgICBmYi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgZmIuaW5uZXJIVE1MID0gY29ycmVjdFxuICAgICAgICAgID8gYDxzdHJvbmc+KzE1JSBJc3AgQm9vc3QgQWN0aXZhdGVkITwvc3Ryb25nPiAke3EuZXhwbGFuYXRpb259YFxuICAgICAgICAgIDogYDxzdHJvbmc+R29vZCB0cnkhPC9zdHJvbmc+ICR7cS5leHBsYW5hdGlvbn1gO1xuICAgICAgICBjbG9zZUJ0bi50ZXh0Q29udGVudCA9ICdDb250aW51ZSB0byBMYWInO1xuICAgICAgICBjbG9zZUJ0bi5jbGFzc05hbWUgPSAnYnRuLXByaW1hcnknO1xuICAgICAgICB0aGlzLmNiLm9uVHJpdmlhQW5zd2VyZWQoY29ycmVjdCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGNsb3NlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dSZXN1bHRzTW9kYWwocmVzdWx0OiBUZXN0UmVzdWx0LCBvbk5leHRSZWdpbWU/OiAoaWQ6IFJlZ2ltZUlkKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbE9wZW4gPSB0cnVlO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBjb25zdCByZWdOYW1lID0gUkVHSU1FX1NQRUNTW3Jlc3VsdC5yZWdpbWVJZF0ubmFtZTtcbiAgICBjb25zdCBncmFkZUNvbG9yID1cbiAgICAgIHJlc3VsdC5ncmFkZSA9PT0gJ0dPTEQnXG4gICAgICAgID8gJyMzNEY1QTQnXG4gICAgICAgIDogcmVzdWx0LmdyYWRlID09PSAnU0lMVkVSJ1xuICAgICAgICA/ICcjMzhFOEZGJ1xuICAgICAgICA6IHJlc3VsdC5ncmFkZSA9PT0gJ0JST05aRSdcbiAgICAgICAgPyAnI0ZGQjM0NydcbiAgICAgICAgOiAnI0ZGNUE2RSc7XG5cbiAgICBjb25zdCBuZXh0QnRuSHRtbCA9IHJlc3VsdC51bmxvY2tlZE5leHRSZWdpbWVcbiAgICAgID8gYDxidXR0b24gaWQ9XCJyZXMtbmV4dC1idG5cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCI+QWR2YW5jZSB0byAke1JFR0lNRV9TUEVDU1tyZXN1bHQudW5sb2NrZWROZXh0UmVnaW1lXS5zaG9ydE5hbWV9PC9idXR0b24+YFxuICAgICAgOiAnJztcblxuICAgIHRoaXMubW9kYWxDb250ZW50LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5TVEFUSUMgVEVTVCBGSVJJTkcgQ09NUExFVEUgXHUyMDIyICR7cmVnTmFtZX08L2Rpdj5cbiAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCIgc3R5bGU9XCJjb2xvcjoke2dyYWRlQ29sb3J9XCI+JHtyZXN1bHQuZ3JhZGV9IENFUlRJRklDQVRJT04gXHUyMDE0ICR7cmVzdWx0LnNjb3JlfS8xMDA8L2gyPlxuICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtyZXN1bHQuZmVlZGJhY2t9PC9wPlxuICAgICAgPGRpdiBjbGFzcz1cInJlc3VsdHMtZ3JpZFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicmVzdWx0LXN0YXRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2F1Z2UtbGFiZWxcIj5TcGVjaWZpYyBJbXB1bHNlPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdhdWdlLXZhbHVlXCI+JHtyZXN1bHQuaXNwfSBzPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicmVzdWx0LXN0YXRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2F1Z2UtbGFiZWxcIj5UaHJ1c3QtdG8tV2VpZ2h0PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdhdWdlLXZhbHVlXCI+JHtyZXN1bHQudHdyLnRvRml4ZWQoMSl9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicmVzdWx0LXN0YXRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2F1Z2UtbGFiZWxcIj5Ob3p6bGUgRWZmaWNpZW5jeTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnYXVnZS12YWx1ZVwiPiR7cmVzdWx0LmVmZmljaWVuY3lQY3R9JTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJlc3VsdC1zdGF0XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdhdWdlLWxhYmVsXCI+UGx1bWUgU3RhdHVzPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdhdWdlLXZhbHVlXCIgc3R5bGU9XCJmb250LXNpemU6MTJweFwiPiR7cmVzdWx0LnBsdW1lTW9kZS5yZXBsYWNlKC9fL2csICcgJykudG9VcHBlckNhc2UoKX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJyZXMtdHJpdmlhLWJ0blwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiPlRyaXZpYSBCb29zdCAoKzE1JSBJc3ApPC9idXR0b24+XG4gICAgICAgIDxidXR0b24gaWQ9XCJyZXMtcmV0cnktYnRuXCIgY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCI+VHVuZSAmYW1wOyBSZXRlc3Q8L2J1dHRvbj5cbiAgICAgICAgJHtuZXh0QnRuSHRtbH1cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLXJldHJ5LWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2IucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtdHJpdmlhLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2IucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuY2Iub25PcGVuVHJpdmlhKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLW5leHQtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgaWYgKHJlc3VsdC51bmxvY2tlZE5leHRSZWdpbWUpIHtcbiAgICAgICAgb25OZXh0UmVnaW1lPy4ocmVzdWx0LnVubG9ja2VkTmV4dFJlZ2ltZSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0dsb3NzYXJ5TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbE9wZW4gPSB0cnVlO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBjb25zdCBsaXN0SHRtbCA9IEdMT1NTQVJZX0lURU1TLm1hcChcbiAgICAgIChpdGVtKSA9PiBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktdGVybVwiPiR7aXRlbS50ZXJtfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktZGVmXCI+JHtpdGVtLmRlZn08L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGBcbiAgICApLmpvaW4oJycpO1xuXG4gICAgdGhpcy5tb2RhbENvbnRlbnQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPktcdTIwMTMxMiBQUk9QVUxTSU9OIEZJRUxEIEdVSURFPC9kaXY+XG4gICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPkFlcm9zcGFjZSBUZXJtcyBpbiBQbGFpbiBFbmdsaXNoPC9oMj5cbiAgICAgIDxkaXY+JHtsaXN0SHRtbH08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJnbG9zc2FyeS1jbG9zZS1idG5cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCI+QmFjayB0byBMYWI8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LWNsb3NlLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2IucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FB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QUFNLE9BQU8sY0FBYyxTQUFTO0FBQ3BDLFVBQUksQ0FBQyxLQUFNO0FBQ1gsV0FBSyxhQUFhLElBQUksU0FBUztBQUMvQixXQUFLLGdCQUFnQjtBQUNyQixVQUFJLENBQUMsS0FBSyxJQUFJLFlBQVksR0FBRztBQUMzQixhQUFLLElBQUksaUJBQWlCLElBQUk7QUFBQSxNQUNoQztBQUFBLElBQ0Y7QUFBQSxJQUVRLGtCQUF3QjtBQUM5QixnQkFBeUIsVUFBVTtBQUFBLFFBQ2pDLGlCQUFpQixLQUFLO0FBQUEsUUFDdEIsWUFBWSxLQUFLO0FBQUEsUUFDakIsY0FBYyxNQUFNLEtBQUssS0FBSyxZQUFZO0FBQUEsUUFDMUMsY0FBYyxLQUFLLGVBQWU7QUFBQSxNQUNwQyxDQUFDLEVBQUUsTUFBTSxNQUFNO0FBQUEsTUFBQyxDQUFDO0FBQUEsSUFDbkI7QUFBQSxJQUVRLHVCQUE2QjtBQUNuQyxZQUFNLFNBQXFCO0FBQUEsUUFDekIsT0FBTyxLQUFLLFlBQVk7QUFBQSxRQUN4QixLQUFLLENBQUMsWUFBb0I7QUFDeEIsZ0JBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsZ0JBQU0sS0FBSyxVQUFVO0FBQ3JCLG1CQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixpQkFBSyxLQUFLLEVBQUU7QUFDWixnQkFBSSxLQUFLLFNBQVMsS0FBSyxNQUFNLE9BQU8sU0FBUyxHQUFHO0FBQzlDLG1CQUFLLE1BQU0sZUFBZSxFQUFFO0FBQUEsWUFDOUI7QUFBQSxVQUNGO0FBQ0EsZUFBSyxRQUFRO0FBQUEsUUFDZjtBQUFBLFFBQ0EsT0FBTyxNQUFNO0FBQ1gsZUFBSyxTQUFTO0FBQUEsUUFDaEI7QUFBQSxRQUNBLFFBQVEsTUFBTTtBQUNaLGVBQUssU0FBUztBQUFBLFFBQ2hCO0FBQUEsUUFDQSxVQUFVLE1BQU0sS0FBSyxTQUFTO0FBQUEsUUFDOUIsY0FBYyxDQUFDLE9BQU8sS0FBSyxhQUFhLEVBQUU7QUFBQSxRQUMxQyxXQUFXLENBQUMsT0FBTyxLQUFLLFVBQVUsRUFBRTtBQUFBLFFBQ3BDLGFBQWEsQ0FBQyxPQUFPLEtBQUssWUFBWSxFQUFFO0FBQUEsUUFDeEMsbUJBQW1CLENBQUMsVUFBVSxLQUFLLGtCQUFrQixLQUFLO0FBQUEsUUFDMUQsZUFBZSxNQUFNLEtBQUssY0FBYztBQUFBLFFBQ3hDLGVBQWUsTUFBTSxLQUFLLGNBQWM7QUFBQSxRQUN4QyxZQUFZLE1BQU0sS0FBSyxXQUFXO0FBQUEsUUFDbEMsY0FBYyxNQUFNLEtBQUssYUFBYTtBQUFBLE1BQ3hDO0FBQ0EsYUFBTyxPQUFPO0FBQUEsSUFDaEI7QUFBQSxFQUNGO0FBRUEsTUFBTSxNQUFNLElBQUksdUJBQXVCO0FBQ3ZDLE1BQUksS0FBSyxFQUFFLE1BQU0sQ0FBQyxRQUFRO0FBQ3hCLFlBQVEsTUFBTSwrQ0FBK0MsR0FBRztBQUFBLEVBQ2xFLENBQUM7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
