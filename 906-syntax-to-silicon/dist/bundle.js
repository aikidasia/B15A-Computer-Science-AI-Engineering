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

  // src/data/glossary.ts
  var GLOSSARY = [
    {
      term: "Compiler",
      category: "Compiler",
      shortDef: "A translator program that converts clean, human-readable code (like if-statements and for-loops) into raw machine opcodes the CPU can execute directly.",
      analogy: "Like a master translator turning an English recipe into step-by-step robot arm commands."
    },
    {
      term: "Opcode",
      category: "Assembly",
      shortDef: 'Short for "Operation Code" \u2014 a tiny, single-step instruction the processor understands, such as LOAD_A, ADD, STORE, or JUMP_NEG.',
      analogy: "Each opcode is a single LEGO brick; complex programs are built by snapping many bricks together."
    },
    {
      term: "Register",
      category: "Hardware",
      shortDef: "An ultra-fast mini storage slot built right inside the CPU (like REG A and REG B) that holds numbers while math is happening.",
      analogy: "Like sticky notes right on your desk\u2014way faster to grab than walking to a filing cabinet!"
    },
    {
      term: "Memory Fetch",
      category: "Hardware",
      shortDef: "Reading a value from RAM (main memory) into a CPU register using LOAD_A or LOAD_B. Fetching from RAM takes extra CPU cycles.",
      analogy: "Walking across the room to open a filing cabinet drawer to look up a number."
    },
    {
      term: "Jump",
      category: "Assembly",
      shortDef: "An instruction (JUMP, JUMP_NEG, JUMP_ZERO) that changes the Program Counter so the CPU skips ahead (for if-statements) or loops backward (for loops).",
      analogy: 'Like a "Choose Your Own Adventure" book saying: "If your score is below 0, flip to page 6."'
    },
    {
      term: "Program Counter",
      category: "Hardware",
      shortDef: "A special CPU tracker (PC) that remembers which numbered assembly instruction line the processor is about to run next.",
      analogy: "Your finger pointing to the current line of a checklist so you never lose your place."
    },
    {
      term: "Uninitialized Bug",
      category: "Debugging",
      shortDef: "A classic programming bug where an instruction reads a register (like REG B) before any LOAD instruction put a real number into it.",
      analogy: "Trying to add the number written on a blank sticky note\u2014you might get leftover scribbles from yesterday!"
    },
    {
      term: "Infinite Loop",
      category: "Debugging",
      shortDef: "A loop whose jump-block keeps repeating forever because the exit condition is never reached. Safety watchdogs freeze execution before the system crashes.",
      analogy: 'A song stuck on repeat with the "Next Track" button unplugged.'
    },
    {
      term: "Optimization",
      category: "Compiler",
      shortDef: "When a smart compiler removes unnecessary or duplicate instructions (like re-loading a number that is already sitting in REG A) so the program runs faster.",
      analogy: "Not walking back to the filing cabinet when you already have the folder open on your desk!"
    }
  ];
  var OPCODE_DESCRIPTIONS = {
    LOAD_A: "Copies a number from Memory [var] or a constant #num into Register A.",
    LOAD_B: "Copies a number from Memory [var] or a constant #num into Register B.",
    ADD: "Adds Register A + Register B, stores result in Register A, and updates ZERO/NEG flags.",
    SUB: "Subtracts Register A - Register B, stores result in Register A, and updates ZERO/NEG flags.",
    STORE: "Saves the current value in Register A back into a Memory [var] slot.",
    JUMP: "Always jumps the Program Counter (PC) to the target line @num.",
    JUMP_NEG: "Jumps to @num only if the last math result was NEGATIVE (< 0).",
    JUMP_ZERO: "Jumps to @num only if the last math result was ZERO (== 0).",
    HALT: "Cleanly stops the CPU and finishes the program."
  };

  // src/data/levels.ts
  var LEVELS = [
    // =========================================================================
    // LEVEL 1: First Assignment & Register Load (Interactive Onboarding)
    // =========================================================================
    {
      id: 1,
      title: "First Bridge: Registers & Memory",
      subtitle: "Smart Classroom Scoreboard",
      realWorldContext: "A classroom quiz board adds 10 bonus points to a student\u2019s score. Translate the human-readable math into CPU opcodes.",
      objective: "Place LOAD_A [points] and STORE [score], then press Run.",
      hasOptimization: false,
      hasBugHunt: false,
      maxSteps: 24,
      hlCode: [
        {
          lineNum: 1,
          text: "// Classroom Quiz Bonus",
          indent: 0,
          kind: "comment",
          plainEnglish: "Notes for humans\u2014the CPU ignores comments."
        },
        {
          lineNum: 2,
          text: "let total = points + 10;",
          indent: 0,
          kind: "stmt",
          plainEnglish: "Load [points] into REG A, load #10 into REG B, and ADD them."
        },
        {
          lineNum: 3,
          text: "score = total;",
          indent: 0,
          kind: "stmt",
          plainEnglish: "Save the answer from REG A into the [score] memory slot."
        }
      ],
      instructions: [
        {
          id: "l1_0",
          op: "LOAD_A",
          arg: "[points]",
          hlLine: 1,
          isSlot: true,
          slotId: "slot_0",
          expectedOp: "LOAD_A",
          expectedArg: "[points]"
        },
        {
          id: "l1_1",
          op: "LOAD_B",
          arg: "#10",
          hlLine: 1,
          locked: true
        },
        {
          id: "l1_2",
          op: "ADD",
          hlLine: 1,
          locked: true
        },
        {
          id: "l1_3",
          op: "STORE",
          arg: "[score]",
          hlLine: 2,
          isSlot: true,
          slotId: "slot_1",
          expectedOp: "STORE",
          expectedArg: "[score]"
        },
        {
          id: "l1_4",
          op: "HALT",
          hlLine: 2,
          locked: true
        }
      ],
      tray: [
        {
          id: "t1_load_a",
          op: "LOAD_A",
          arg: "[points]",
          label: "LOAD_A [points]",
          hint: "Fetches [points] from RAM into Register A"
        },
        {
          id: "t1_store",
          op: "STORE",
          arg: "[score]",
          label: "STORE [score]",
          hint: "Writes Register A back into Memory [score]"
        },
        {
          id: "t1_sub",
          op: "SUB",
          label: "SUB",
          hint: "Subtracts REG B from REG A (not needed here)"
        }
      ],
      tests: [
        {
          name: "Quiz Bonus (25 + 10 = 35)",
          initialMemory: { points: 25, score: 0 },
          expectedMemory: { score: 35 }
        }
      ],
      wizard: [
        {
          badge: "CONCEPT 1/2",
          title: "Welcome to Syntax to Silicon!",
          body: "High-level code on the left is easy for humans to read, but computer chips only understand tiny opcodes on the right. Your job is to repair the visual compiler bridge between them!",
          analogy: "Think of a Compiler like a translator turning an English sentence into step-by-step robot instructions.",
          vocabTerm: "Compiler"
        },
        {
          badge: "CONCEPT 2/2",
          title: "Registers vs. Memory (RAM)",
          body: "Before the CPU can ADD two numbers, it must LOAD them from Memory into fast inside-chip slots called Registers (REG A and REG B). Afterward, STORE saves the answer back to Memory.",
          analogy: "Registers are sticky notes on your desk; Memory is the filing cabinet across the room.",
          vocabTerm: "Register"
        }
      ],
      tutorial: [
        {
          targetSelector: '[data-slot-id="slot_0"]',
          title: "Step 1: Load the Input",
          body: 'Drag or tap "LOAD_A [points]" from the Opcode Tray into Slot 00 so the CPU fetches [points] into REG A.',
          advanceOn: "place_slot_0"
        },
        {
          targetSelector: '[data-slot-id="slot_1"]',
          title: "Step 2: Store the Result",
          body: 'Now place "STORE [score]" into Slot 03 so the sum in REG A gets saved to Memory [score].',
          advanceOn: "place_slot_1"
        },
        {
          targetSelector: "#btn-run",
          title: "Step 3: Execute on Silicon!",
          body: 'Press "\u25B6 Run" (or "\u23ED Step") to watch the CPU fetch memory, run ADD, and update [score] to 35!',
          advanceOn: "run_success"
        }
      ]
    },
    // =========================================================================
    // LEVEL 2: Conditional `if` Branching with JUMP_NEG
    // =========================================================================
    {
      id: 2,
      title: "Conditional Branching: if Statements",
      subtitle: "Smart Thermostat Fan Controller",
      realWorldContext: "A smart thermostat only turns the cooling fan ON when room temperature reaches or exceeds the limit. Wire the SUB and JUMP_NEG blocks.",
      objective: "Complete the if-check with SUB and JUMP_NEG @06, then Run.",
      hasOptimization: false,
      hasBugHunt: false,
      maxSteps: 30,
      hlCode: [
        {
          lineNum: 1,
          text: "// Cool room if temp >= limit",
          indent: 0,
          kind: "comment",
          plainEnglish: "Only turn the fan on when temp is at least as high as limit."
        },
        {
          lineNum: 2,
          text: "if (temp >= limit) {",
          indent: 0,
          kind: "if",
          plainEnglish: "Compute temp - limit. If the result is NEGATIVE, skip past the fan line!"
        },
        {
          lineNum: 3,
          text: "fan = 1;",
          indent: 1,
          kind: "stmt",
          plainEnglish: "Set [fan] to 1 (ON). Skipped if temp < limit."
        },
        {
          lineNum: 4,
          text: "}",
          indent: 0,
          kind: "close",
          plainEnglish: "End of the if-block (line 06 HALT)."
        }
      ],
      instructions: [
        { id: "l2_0", op: "LOAD_A", arg: "[temp]", hlLine: 1, locked: true },
        { id: "l2_1", op: "LOAD_B", arg: "[limit]", hlLine: 1, locked: true },
        {
          id: "l2_2",
          op: "SUB",
          hlLine: 1,
          isSlot: true,
          slotId: "slot_0",
          expectedOp: "SUB"
        },
        {
          id: "l2_3",
          op: "JUMP_NEG",
          arg: "@06",
          hlLine: 1,
          isSlot: true,
          slotId: "slot_1",
          expectedOp: "JUMP_NEG",
          expectedArg: "@06"
        },
        { id: "l2_4", op: "LOAD_A", arg: "#1", hlLine: 2, locked: true },
        { id: "l2_5", op: "STORE", arg: "[fan]", hlLine: 2, locked: true },
        { id: "l2_6", op: "HALT", hlLine: 3, locked: true }
      ],
      tray: [
        {
          id: "t2_sub",
          op: "SUB",
          label: "SUB",
          hint: "Computes temp - limit and sets the NEG flag if negative"
        },
        {
          id: "t2_jneg",
          op: "JUMP_NEG",
          arg: "@06",
          label: "JUMP_NEG @06",
          hint: "If temp < limit (negative), skip lines 04\u201305 and jump to 06"
        },
        {
          id: "t2_jzero",
          op: "JUMP_ZERO",
          arg: "@06",
          label: "JUMP_ZERO @06",
          hint: "Skips only when temp == limit (wrong for >=)"
        },
        {
          id: "t2_add",
          op: "ADD",
          label: "ADD",
          hint: "Adds temp + limit instead of comparing them"
        }
      ],
      tests: [
        {
          name: "Cool Room (72 < 75 \u2192 fan stays 0)",
          initialMemory: { temp: 72, limit: 75, fan: 0 },
          expectedMemory: { fan: 0 }
        },
        {
          name: "Warm Room (80 >= 75 \u2192 fan turns 1)",
          initialMemory: { temp: 80, limit: 75, fan: 0 },
          expectedMemory: { fan: 1 }
        }
      ],
      wizard: [
        {
          badge: "NEW SYSTEM",
          title: 'How CPUs Handle "if" Statements',
          body: 'CPUs don\u2019t have an "if" button! Instead, the compiler subtracts two numbers (SUB) to check if the result is NEGATIVE, then uses JUMP_NEG to skip over lines when the condition is false.',
          analogy: 'Like a "Choose Your Own Adventure" book: "If temp minus limit is negative, skip ahead to Line 06!"',
          vocabTerm: "Jump"
        }
      ]
    },
    // =========================================================================
    // LEVEL 3: `for` Loop Counter & Infinite Loop Guard
    // =========================================================================
    {
      id: 3,
      title: "Loops & Infinite Loop Guard",
      subtitle: "Solar Battery Charger Loop",
      realWorldContext: "A solar controller delivers three +10% charge pulses to a rover battery. Wire the exit check and loop-back jump carefully\u2014bad jumps cause infinite loops!",
      objective: "Wire JUMP_ZERO @10 to exit when i == 0, and JUMP @00 to repeat.",
      hasOptimization: false,
      hasBugHunt: false,
      maxSteps: 42,
      hlCode: [
        {
          lineNum: 1,
          text: "// Deliver 3 charge pulses (+10)",
          indent: 0,
          kind: "comment",
          plainEnglish: "Repeat the charge addition 3 times until counter i hits 0."
        },
        {
          lineNum: 2,
          text: "for (let i = 3; i > 0; i--) {",
          indent: 0,
          kind: "for",
          plainEnglish: "Each pass decrements i by 1; when i reaches 0, exit the loop!"
        },
        {
          lineNum: 3,
          text: "charge = charge + 10;",
          indent: 1,
          kind: "stmt",
          plainEnglish: "Load [charge], add #10, and store it back."
        },
        {
          lineNum: 4,
          text: "}",
          indent: 0,
          kind: "close",
          plainEnglish: "Jump back to Line 00 to start the next loop pass."
        }
      ],
      instructions: [
        { id: "l3_0", op: "LOAD_A", arg: "[charge]", hlLine: 2, locked: true },
        { id: "l3_1", op: "LOAD_B", arg: "#10", hlLine: 2, locked: true },
        { id: "l3_2", op: "ADD", hlLine: 2, locked: true },
        { id: "l3_3", op: "STORE", arg: "[charge]", hlLine: 2, locked: true },
        { id: "l3_4", op: "LOAD_A", arg: "[i]", hlLine: 1, locked: true },
        { id: "l3_5", op: "LOAD_B", arg: "#1", hlLine: 1, locked: true },
        { id: "l3_6", op: "SUB", hlLine: 1, locked: true },
        { id: "l3_7", op: "STORE", arg: "[i]", hlLine: 1, locked: true },
        {
          id: "l3_8",
          op: "JUMP_ZERO",
          arg: "@10",
          hlLine: 1,
          isSlot: true,
          slotId: "slot_0",
          expectedOp: "JUMP_ZERO",
          expectedArg: "@10"
        },
        {
          id: "l3_9",
          op: "JUMP",
          arg: "@00",
          hlLine: 3,
          isSlot: true,
          slotId: "slot_1",
          expectedOp: "JUMP",
          expectedArg: "@00"
        },
        { id: "l3_10", op: "HALT", hlLine: 3, locked: true }
      ],
      tray: [
        {
          id: "t3_jzero",
          op: "JUMP_ZERO",
          arg: "@10",
          label: "JUMP_ZERO @10",
          hint: "Exits the loop cleanly once counter [i] reaches 0"
        },
        {
          id: "t3_jump0",
          op: "JUMP",
          arg: "@00",
          label: "JUMP @00",
          hint: "Loops back to Line 00 for the next charge pulse"
        },
        {
          id: "t3_jump4",
          op: "JUMP",
          arg: "@04",
          label: "JUMP @04",
          hint: "Watch out! Jumps into the middle of the loop (skips charging!)"
        },
        {
          id: "t3_jump0_trap",
          op: "JUMP",
          arg: "@08",
          label: "JUMP @08",
          hint: "Warning: Jumps onto itself \u2192 triggers Infinite Loop Timeout!"
        }
      ],
      tests: [
        {
          name: "3 Pulses (0 + 10\xD73 = 30)",
          initialMemory: { i: 3, charge: 0 },
          expectedMemory: { i: 0, charge: 30 }
        }
      ],
      wizard: [
        {
          badge: "NEW SYSTEM",
          title: "For-Loops & Infinite Loop Safety",
          body: 'A "for" loop is just an assembly jump that goes BACKWARD to repeat code! Always check the exit condition (JUMP_ZERO) BEFORE jumping back\u2014otherwise the CPU loops forever.',
          analogy: "Our hardware Watchdog freezes execution after 42 steps so an infinite loop can never crash your rover!",
          vocabTerm: "Infinite Loop"
        }
      ]
    },
    // =========================================================================
    // LEVEL 4: Uninitialized Register Bug Hunt + First Optimization
    // =========================================================================
    {
      id: 4,
      title: "Bug Hunt: Uninitialized Register",
      subtitle: "Drone Altitude Safety Check",
      realWorldContext: "A delivery drone adds a wind-gust offset to its altitude and triggers an alert if it hits the flight ceiling. Spot the uninitialized register bug before running!",
      objective: "Flag the uninitialized REG B bug on ADD, wire the missing blocks, Run, then Optimize!",
      hasOptimization: true,
      hasBugHunt: true,
      maxSteps: 36,
      hlCode: [
        {
          lineNum: 1,
          text: "// Drone Ceiling Sensor",
          indent: 0,
          kind: "comment",
          plainEnglish: "Add wind offset to altitude, then check against maxAlt."
        },
        {
          lineNum: 2,
          text: "let safeAlt = alt + offset;",
          indent: 0,
          kind: "stmt",
          plainEnglish: "Load both [alt] and [offset] before running ADD!"
        },
        {
          lineNum: 3,
          text: "if (safeAlt >= maxAlt) {",
          indent: 0,
          kind: "if",
          plainEnglish: "Compare safeAlt against maxAlt using SUB and JUMP_NEG."
        },
        {
          lineNum: 4,
          text: "alert = 1;",
          indent: 1,
          kind: "stmt",
          plainEnglish: "Sound the ceiling alert when safeAlt >= maxAlt."
        },
        {
          lineNum: 5,
          text: "}",
          indent: 0,
          kind: "close",
          plainEnglish: "End of safety check."
        }
      ],
      instructions: [
        { id: "l4_0", op: "LOAD_A", arg: "[alt]", hlLine: 1, locked: true },
        {
          id: "l4_1",
          op: "LOAD_B",
          arg: "[offset]",
          hlLine: 1,
          isSlot: true,
          slotId: "slot_0",
          expectedOp: "LOAD_B",
          expectedArg: "[offset]",
          hiddenUntilBugCaught: true,
          bugId: "bug_l4_regb"
        },
        {
          id: "l4_2",
          op: "ADD",
          hlLine: 1,
          locked: true,
          uninitBug: {
            id: "bug_l4_regb",
            register: "B",
            tooltipTitle: "Uninitialized REG B Caught!",
            tooltipBody: "ADD tried to read REG B before any LOAD_B instruction ran! Without fixing this, the drone would add random leftover garbage data.",
            memorySavedNote: "Unlocked a patch slot right above ADD so you can load [offset] safely!"
          }
        },
        { id: "l4_3", op: "STORE", arg: "[safeAlt]", hlLine: 1, locked: true },
        {
          id: "l4_4",
          op: "LOAD_A",
          arg: "[safeAlt]",
          hlLine: 2,
          locked: true,
          redundant: {
            reason: "REG A already holds [safeAlt] right after STORE [safeAlt]!",
            cyclesSavedPerExec: 2,
            fetchesSavedPerExec: 1
          }
        },
        { id: "l4_5", op: "LOAD_B", arg: "[maxAlt]", hlLine: 2, locked: true },
        { id: "l4_6", op: "SUB", hlLine: 2, locked: true },
        {
          id: "l4_7",
          op: "JUMP_NEG",
          arg: "@10",
          hlLine: 2,
          isSlot: true,
          slotId: "slot_1",
          expectedOp: "JUMP_NEG",
          expectedArg: "@10"
        },
        { id: "l4_8", op: "LOAD_A", arg: "#1", hlLine: 3, locked: true },
        { id: "l4_9", op: "STORE", arg: "[alert]", hlLine: 3, locked: true },
        { id: "l4_10", op: "HALT", hlLine: 4, locked: true }
      ],
      tray: [
        {
          id: "t4_loadb",
          op: "LOAD_B",
          arg: "[offset]",
          label: "LOAD_B [offset]",
          hint: "Initializes REG B with the wind [offset] from memory"
        },
        {
          id: "t4_jneg",
          op: "JUMP_NEG",
          arg: "@10",
          label: "JUMP_NEG @10",
          hint: "Skips the alert if safeAlt < maxAlt"
        },
        {
          id: "t4_jzero",
          op: "JUMP_ZERO",
          arg: "@10",
          label: "JUMP_ZERO @10",
          hint: "Only skips if safeAlt == maxAlt (wrong)"
        }
      ],
      tests: [
        {
          name: "High Gust (40 + 15 >= 50 \u2192 alert = 1)",
          initialMemory: { alt: 40, offset: 15, maxAlt: 50, safeAlt: 0, alert: 0 },
          expectedMemory: { safeAlt: 55, alert: 1 }
        },
        {
          name: "Safe Flight (20 + 10 < 50 \u2192 alert = 0)",
          initialMemory: { alt: 20, offset: 10, maxAlt: 50, safeAlt: 0, alert: 0 },
          expectedMemory: { safeAlt: 30, alert: 0 }
        }
      ],
      wizard: [
        {
          badge: "NEW SYSTEM: DEBUGGING",
          title: "Catch Uninitialized Register Bugs!",
          body: 'Watch closely: if an instruction like ADD uses REG A or REG B before any LOAD filled it, the register holds "??? UNINIT". Tap the "\u{1F41E} Flag Bug" button on that instruction to catch it!',
          analogy: "Catching uninitialized bugs early is like checking your backpack before leaving for school\u2014no nasty surprises!",
          vocabTerm: "Uninitialized Bug"
        },
        {
          badge: "BONUS PASS",
          title: "Preview: Compiler Optimization",
          body: 'After your program passes, look for the glowing "\u26A1 Optimize!" button. It will automatically erase a redundant LOAD_A memory fetch and drop your CPU cycle count!',
          analogy: "Why walk back to the filing cabinet for a number already sitting on your desk?",
          vocabTerm: "Optimization"
        }
      ]
    },
    // =========================================================================
    // LEVEL 5: Full Compiler Optimization Pass
    // =========================================================================
    {
      id: 5,
      title: "Master Compiler: Optimization Pass",
      subtitle: "Warehouse Conveyor Weight Counter",
      realWorldContext: "A logistics robot totals the weight of 2 crates on a conveyor belt. Catch the uninitialized bug, complete the loop, and run the full Compiler Optimization Pass to slash redundant memory fetches!",
      objective: "Catch the bug, wire LOAD_B & loop jumps, Run, then click \u26A1 Optimize!",
      hasOptimization: true,
      hasBugHunt: true,
      maxSteps: 48,
      hlCode: [
        {
          lineNum: 1,
          text: "// Sum 2 crates (+weight each)",
          indent: 0,
          kind: "comment",
          plainEnglish: "Add crate weight to total twice, counting down c from 2 to 0."
        },
        {
          lineNum: 2,
          text: "for (let c = 2; c > 0; c--) {",
          indent: 0,
          kind: "for",
          plainEnglish: "Decrement c each pass; exit when c reaches 0."
        },
        {
          lineNum: 3,
          text: "total = total + weight;",
          indent: 1,
          kind: "stmt",
          plainEnglish: "Load [total] and [weight], add them, and store [total]."
        },
        {
          lineNum: 4,
          text: "}",
          indent: 0,
          kind: "close",
          plainEnglish: "Jump back to Line 00 until all crates are counted."
        }
      ],
      instructions: [
        { id: "l5_0", op: "LOAD_A", arg: "[total]", hlLine: 2, locked: true },
        {
          id: "l5_1",
          op: "LOAD_B",
          arg: "[weight]",
          hlLine: 2,
          isSlot: true,
          slotId: "slot_0",
          expectedOp: "LOAD_B",
          expectedArg: "[weight]",
          hiddenUntilBugCaught: true,
          bugId: "bug_l5_regb"
        },
        {
          id: "l5_2",
          op: "ADD",
          hlLine: 2,
          locked: true,
          uninitBug: {
            id: "bug_l5_regb",
            register: "B",
            tooltipTitle: "Uninitialized REG B Caught!",
            tooltipBody: "ADD reads REG B before [weight] was loaded! Catching this prevents corrupted crate totals.",
            memorySavedNote: "Patch slot unlocked above ADD\u2014snap in LOAD_B [weight]!"
          }
        },
        { id: "l5_3", op: "STORE", arg: "[total]", hlLine: 2, locked: true },
        {
          id: "l5_4",
          op: "LOAD_A",
          arg: "[total]",
          hlLine: 2,
          locked: true,
          redundant: {
            reason: "Dead fetch! REG A already holds [total] and is overwritten on the very next line.",
            cyclesSavedPerExec: 2,
            fetchesSavedPerExec: 1
          }
        },
        { id: "l5_5", op: "LOAD_A", arg: "[c]", hlLine: 1, locked: true },
        { id: "l5_6", op: "LOAD_B", arg: "#1", hlLine: 1, locked: true },
        { id: "l5_7", op: "SUB", hlLine: 1, locked: true },
        { id: "l5_8", op: "STORE", arg: "[c]", hlLine: 1, locked: true },
        {
          id: "l5_9",
          op: "LOAD_A",
          arg: "[c]",
          hlLine: 1,
          locked: true,
          redundant: {
            reason: "Duplicate fetch! REG A already has [c] right after STORE [c].",
            cyclesSavedPerExec: 2,
            fetchesSavedPerExec: 1
          }
        },
        {
          id: "l5_10",
          op: "JUMP_ZERO",
          arg: "@12",
          hlLine: 1,
          isSlot: true,
          slotId: "slot_1",
          expectedOp: "JUMP_ZERO",
          expectedArg: "@12"
        },
        {
          id: "l5_11",
          op: "JUMP",
          arg: "@00",
          hlLine: 3,
          isSlot: true,
          slotId: "slot_2",
          expectedOp: "JUMP",
          expectedArg: "@00"
        },
        { id: "l5_12", op: "HALT", hlLine: 3, locked: true }
      ],
      tray: [
        {
          id: "t5_loadb",
          op: "LOAD_B",
          arg: "[weight]",
          label: "LOAD_B [weight]",
          hint: "Loads crate [weight] into REG B before ADD"
        },
        {
          id: "t5_jzero",
          op: "JUMP_ZERO",
          arg: "@12",
          label: "JUMP_ZERO @12",
          hint: "Exits loop to HALT when counter [c] hits 0"
        },
        {
          id: "t5_jump0",
          op: "JUMP",
          arg: "@00",
          label: "JUMP @00",
          hint: "Repeats loop from Line 00 for the next crate"
        },
        {
          id: "t5_jump_bad",
          op: "JUMP",
          arg: "@05",
          label: "JUMP @05",
          hint: "Skips adding weight\u2014wrong loop target!"
        }
      ],
      tests: [
        {
          name: "2 Crates (5kg \xD7 2 = 10kg)",
          initialMemory: { c: 2, total: 0, weight: 5 },
          expectedMemory: { c: 0, total: 10 }
        }
      ],
      wizard: [
        {
          badge: "FINAL CHALLENGE",
          title: "Compiler Optimization in Loops!",
          body: "Inside a loop, every redundant LOAD_A wastes memory fetches on EVERY SINGLE PASS! Catch the uninitialized bug, build the loop, then watch \u26A1 Optimize! eliminate 4 redundant memory fetches and slash your cycle count.",
          analogy: 'Real compilers like GCC, Clang, and V8 perform this exact "Redundant Load Elimination" pass millions of times a day!',
          vocabTerm: "Optimization"
        }
      ]
    }
  ];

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
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "syntax_to_silicon_mute",
        defaultSfxMinGapMs: 40
      });
    }
    async initAndUnlock() {
      this.audio.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.audio.load({
          bgm: "assets/audio/bgm_silicon.mp3",
          snap: "assets/audio/snap.wav",
          coin: "assets/audio/coin_chime.wav",
          optimize: "assets/audio/optimize_whoosh.wav",
          timeout: "assets/audio/timeout_buzz.wav",
          tick: "assets/audio/step_tick.wav",
          click: "assets/audio/click.wav",
          victory: "assets/audio/victory.wav"
        });
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.26, fadeMs: 600 });
      }
    }
    playSnap() {
      this.audio.playSfx("snap", { volume: 0.7, jitter: 0.05 });
    }
    playCoin() {
      this.audio.playSfx("coin", { volume: 0.8 });
    }
    playOptimize() {
      this.audio.playSfx("optimize", { volume: 0.85 });
    }
    playTimeout() {
      this.audio.playSfx("timeout", { volume: 0.75 });
    }
    playTick() {
      this.audio.playSfx("tick", { volume: 0.45, jitter: 0.04 });
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.45 });
    }
    playVictory() {
      this.audio.playSfx("victory", { volume: 0.8 });
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/render/circuitCanvas.ts
  var CircuitCanvas = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    sparks = [];
    bgPulses = [];
    wires = [];
    activeHlLine = null;
    activeAsmIndex = null;
    onResizeBound;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable");
      this.ctx = ctx;
      this.onResizeBound = () => this.resize();
      window.addEventListener("resize", this.onResizeBound);
      this.resize();
      this.initBgPulses();
    }
    initBgPulses() {
      this.bgPulses = [];
      const colors = ["#38bdf8", "#34d399", "#f59e0b", "#a78bfa"];
      for (let i = 0; i < 16; i++) {
        this.bgPulses.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          dir: i % 2 === 0 ? "h" : "v",
          speed: 35 + Math.random() * 55,
          len: 45 + Math.random() * 65,
          color: colors[i % colors.length]
        });
      }
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    setWires(wires, activeHlLine, activeAsmIndex) {
      this.wires = wires;
      this.activeHlLine = activeHlLine;
      this.activeAsmIndex = activeAsmIndex;
    }
    spawnBurst(x, y, color = "#34d399", count = 22) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.35;
        const speed = 70 + Math.random() * 180;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.4,
          color,
          size: 2.5 + Math.random() * 3
        });
      }
    }
    update(dt) {
      const clamped = Math.min(dt, 0.05);
      this.time += clamped;
      for (const p of this.bgPulses) {
        if (p.dir === "h") {
          p.x += p.speed * clamped;
          if (p.x > this.width + p.len) {
            p.x = -p.len;
            p.y = Math.floor(Math.random() * (this.height / 40)) * 40;
          }
        } else {
          p.y += p.speed * clamped;
          if (p.y > this.height + p.len) {
            p.y = -p.len;
            p.x = Math.floor(Math.random() * (this.width / 40)) * 40;
          }
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += clamped;
        s.x += s.vx * clamped;
        s.y += s.vy * clamped;
        s.vy += 260 * clamped;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
        }
      }
    }
    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      const grid = 40;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.055)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= this.width; x += grid) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, this.height);
      }
      for (let y = 0; y <= this.height; y += grid) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(this.width, y + 0.5);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(56, 189, 248, 0.11)";
      for (let x = grid; x < this.width; x += grid * 3) {
        for (let y = grid; y < this.height; y += grid * 3) {
          ctx.beginPath();
          ctx.arc(x, y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (const p of this.bgPulses) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        const grad = p.dir === "h" ? ctx.createLinearGradient(p.x - p.len, p.y, p.x, p.y) : ctx.createLinearGradient(p.x, p.y - p.len, p.x, p.y);
        grad.addColorStop(0, "rgba(56,189,248,0)");
        grad.addColorStop(1, p.color);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (p.dir === "h") {
          ctx.moveTo(p.x - p.len, p.y + 0.5);
          ctx.lineTo(p.x, p.y + 0.5);
        } else {
          ctx.moveTo(p.x + 0.5, p.y - p.len);
          ctx.lineTo(p.x + 0.5, p.y);
        }
        ctx.stroke();
        ctx.restore();
      }
      this.renderBridgeWires(ctx);
      for (const s of this.sparks) {
        const alpha = Math.max(0, 1 - s.life / s.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    renderBridgeWires(ctx) {
      if (this.wires.length === 0) return;
      const hlPane = document.getElementById("pane-hl");
      const asmPane = document.getElementById("pane-asm");
      if (!hlPane || !asmPane) return;
      const hlPaneRect = hlPane.getBoundingClientRect();
      const asmPaneRect = asmPane.getBoundingClientRect();
      if (asmPaneRect.left < hlPaneRect.right - 8) return;
      const familyColor = {
        mem: "#38bdf8",
        alu: "#f59e0b",
        branch: "#f472b6",
        ctrl: "#34d399",
        empty: "#64748b"
      };
      for (const w of this.wires) {
        const hlEl = document.querySelector(`.hl-line[data-hl="${w.hlLine}"]`);
        const asmEl = document.querySelector(`.asm-row[data-idx="${w.asmIndex}"]`);
        if (!hlEl || !asmEl) continue;
        const r1 = hlEl.getBoundingClientRect();
        const r2 = asmEl.getBoundingClientRect();
        if (r1.bottom < hlPaneRect.top || r1.top > hlPaneRect.bottom) continue;
        if (r2.bottom < asmPaneRect.top || r2.top > asmPaneRect.bottom) continue;
        const x1 = hlPaneRect.right - 2;
        const y1 = r1.top + r1.height * 0.5;
        const x2 = asmPaneRect.left + 2;
        const y2 = r2.top + r2.height * 0.5;
        const midX = (x1 + x2) * 0.5;
        const isHighlighted = w.active || this.activeHlLine !== null && w.hlLine === this.activeHlLine || this.activeAsmIndex !== null && w.asmIndex === this.activeAsmIndex;
        const stroke = w.isBug ? "#ef4444" : w.eliminated ? "rgba(52, 211, 153, 0.25)" : familyColor[w.family];
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.bezierCurveTo(midX, y1, midX, y2, x2, y2);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = isHighlighted ? 2.6 : 1.4;
        ctx.globalAlpha = w.eliminated ? 0.28 : isHighlighted ? 0.92 : 0.28;
        if (w.eliminated) {
          ctx.setLineDash([4, 5]);
        }
        ctx.stroke();
        if (isHighlighted && !w.eliminated) {
          const t = (this.time * 1.4 + w.asmIndex * 0.17) % 1;
          const u = 1 - t;
          const px = u * u * u * x1 + 3 * u * u * t * midX + 3 * u * t * t * midX + t * t * t * x2;
          const py = u * u * u * y1 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y2;
          ctx.globalAlpha = 1;
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = stroke;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(px, py, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    dispose() {
      window.removeEventListener("resize", this.onResizeBound);
    }
  };

  // src/vm/cpu.ts
  function getOpcodeFamily(op) {
    if (!op) return "empty";
    if (op === "LOAD_A" || op === "LOAD_B" || op === "STORE") return "mem";
    if (op === "ADD" || op === "SUB") return "alu";
    if (op === "JUMP" || op === "JUMP_NEG" || op === "JUMP_ZERO") return "branch";
    return "ctrl";
  }
  function resolveProgram(level, placedBlocks, caughtBugs, optimized) {
    return level.instructions.map((inst, index) => {
      const isHiddenSlot = Boolean(inst.hiddenUntilBugCaught && inst.bugId && !caughtBugs.has(inst.bugId));
      const isEliminated = Boolean(optimized && inst.redundant);
      if (isHiddenSlot) {
        return {
          index,
          def: inst,
          op: null,
          arg: void 0,
          isHiddenSlot: true,
          isEliminated: false,
          isEmptySlot: false
        };
      }
      if (inst.isSlot && inst.slotId) {
        const placed = placedBlocks[inst.slotId] ?? null;
        return {
          index,
          def: inst,
          op: placed ? placed.op : null,
          arg: placed ? placed.arg : void 0,
          isHiddenSlot: false,
          isEliminated,
          isEmptySlot: !placed
        };
      }
      return {
        index,
        def: inst,
        op: inst.op,
        arg: inst.arg,
        isHiddenSlot: false,
        isEliminated,
        isEmptySlot: false
      };
    });
  }
  function createInitialCpuState(initialMemory) {
    return {
      regA: null,
      regB: null,
      pc: 0,
      flagZero: false,
      flagNeg: false,
      memory: { ...initialMemory },
      cycles: 0,
      fetches: 0,
      steps: 0,
      status: "idle",
      lastTouchedReg: null,
      lastTouchedMem: null
    };
  }
  function parseValue(arg, memory) {
    if (!arg) return null;
    if (arg.startsWith("#")) {
      const n = Number(arg.slice(1));
      return Number.isFinite(n) ? { value: n, isMem: false } : null;
    }
    if (arg.startsWith("[") && arg.endsWith("]")) {
      const key = arg.slice(1, -1);
      const val = memory[key] ?? 0;
      return { value: val, isMem: true, memKey: key };
    }
    return null;
  }
  function parseTarget(arg) {
    if (!arg || !arg.startsWith("@")) return null;
    const n = Number(arg.slice(1));
    return Number.isInteger(n) ? n : null;
  }
  function stepCpu(state, program, maxSteps, visitedCounts) {
    if (state.status === "halted" || state.status === "error" || state.status === "timeout") {
      return state;
    }
    const next = {
      ...state,
      memory: { ...state.memory },
      status: "running",
      lastTouchedReg: null,
      lastTouchedMem: null
    };
    let guard = 0;
    while (next.pc >= 0 && next.pc < program.length && (program[next.pc].isHiddenSlot || program[next.pc].isEliminated) && guard < program.length + 2) {
      next.pc += 1;
      guard += 1;
    }
    if (next.pc < 0 || next.pc >= program.length) {
      next.status = "halted";
      return next;
    }
    if (next.steps >= maxSteps) {
      next.status = "timeout";
      const hotLines = [];
      if (visitedCounts) {
        visitedCounts.forEach((count, line) => {
          if (count >= 3) hotLines.push(line);
        });
      }
      next.loopLines = hotLines.length > 0 ? hotLines : [next.pc];
      next.errorLine = next.pc;
      next.errorMessage = "Infinite Loop Timeout! Execution froze safely after " + maxSteps + " steps because the jump-block kept repeating without reaching HALT.";
      return next;
    }
    const instr = program[next.pc];
    if (visitedCounts) {
      visitedCounts.set(next.pc, (visitedCounts.get(next.pc) ?? 0) + 1);
    }
    if (instr.isEmptySlot || !instr.op) {
      next.status = "error";
      next.errorLine = next.pc;
      next.errorMessage = `Line ${String(next.pc).padStart(2, "0")} is an empty bridge slot! Drag or tap an opcode block into it first.`;
      return next;
    }
    next.steps += 1;
    switch (instr.op) {
      case "LOAD_A": {
        const parsed = parseValue(instr.arg, next.memory);
        if (!parsed) {
          next.status = "error";
          next.errorLine = next.pc;
          next.errorMessage = `Invalid LOAD_A operand: ${instr.arg ?? "none"}`;
          return next;
        }
        next.regA = parsed.value;
        next.cycles += parsed.isMem ? 2 : 1;
        if (parsed.isMem) {
          next.fetches += 1;
          next.lastTouchedMem = parsed.memKey ?? null;
        }
        next.lastTouchedReg = "A";
        next.pc += 1;
        break;
      }
      case "LOAD_B": {
        const parsed = parseValue(instr.arg, next.memory);
        if (!parsed) {
          next.status = "error";
          next.errorLine = next.pc;
          next.errorMessage = `Invalid LOAD_B operand: ${instr.arg ?? "none"}`;
          return next;
        }
        next.regB = parsed.value;
        next.cycles += parsed.isMem ? 2 : 1;
        if (parsed.isMem) {
          next.fetches += 1;
          next.lastTouchedMem = parsed.memKey ?? null;
        }
        next.lastTouchedReg = "B";
        next.pc += 1;
        break;
      }
      case "ADD":
      case "SUB": {
        if (next.regA === null || next.regB === null) {
          const missing = next.regA === null ? "REG A" : "REG B";
          next.status = "error";
          next.errorLine = next.pc;
          next.errorMessage = `Uninitialized Register Bug! Line ${String(next.pc).padStart(2, "0")} (${instr.op}) tried to read ${missing} before it was loaded. Flag the bug with \u{1F41E}!`;
          return next;
        }
        const res = instr.op === "ADD" ? next.regA + next.regB : next.regA - next.regB;
        next.regA = res;
        next.flagZero = res === 0;
        next.flagNeg = res < 0;
        next.cycles += 1;
        next.lastTouchedReg = "A";
        next.pc += 1;
        break;
      }
      case "STORE": {
        if (next.regA === null) {
          next.status = "error";
          next.errorLine = next.pc;
          next.errorMessage = `Uninitialized Register Bug! STORE tried to save REG A before anything was loaded into REG A.`;
          return next;
        }
        if (!instr.arg || !instr.arg.startsWith("[") || !instr.arg.endsWith("]")) {
          next.status = "error";
          next.errorLine = next.pc;
          next.errorMessage = `Invalid STORE target: ${instr.arg ?? "none"}`;
          return next;
        }
        const key = instr.arg.slice(1, -1);
        next.memory[key] = next.regA;
        next.cycles += 2;
        next.fetches += 1;
        next.lastTouchedMem = key;
        next.pc += 1;
        break;
      }
      case "JUMP": {
        const target = parseTarget(instr.arg);
        if (target === null) {
          next.status = "error";
          next.errorLine = next.pc;
          next.errorMessage = `Invalid JUMP target: ${instr.arg ?? "none"}`;
          return next;
        }
        next.cycles += 1;
        next.pc = target;
        next.lastTouchedReg = "PC";
        break;
      }
      case "JUMP_NEG": {
        const target = parseTarget(instr.arg);
        if (target === null) {
          next.status = "error";
          next.errorLine = next.pc;
          next.errorMessage = `Invalid JUMP_NEG target: ${instr.arg ?? "none"}`;
          return next;
        }
        next.cycles += 1;
        next.pc = next.flagNeg ? target : next.pc + 1;
        next.lastTouchedReg = "PC";
        break;
      }
      case "JUMP_ZERO": {
        const target = parseTarget(instr.arg);
        if (target === null) {
          next.status = "error";
          next.errorLine = next.pc;
          next.errorMessage = `Invalid JUMP_ZERO target: ${instr.arg ?? "none"}`;
          return next;
        }
        next.cycles += 1;
        next.pc = next.flagZero ? target : next.pc + 1;
        next.lastTouchedReg = "PC";
        break;
      }
      case "HALT": {
        next.cycles += 1;
        next.status = "halted";
        break;
      }
    }
    return next;
  }
  function runAllTests(level, program) {
    let primaryFinal = createInitialCpuState(level.tests[0].initialMemory);
    for (let i = 0; i < level.tests.length; i++) {
      const tc = level.tests[i];
      let st = createInitialCpuState(tc.initialMemory);
      const visits = /* @__PURE__ */ new Map();
      while (st.status === "idle" || st.status === "running") {
        st = stepCpu(st, program, level.maxSteps, visits);
      }
      if (i === 0) primaryFinal = st;
      if (st.status !== "halted") {
        return {
          passed: false,
          finalState: st,
          failedTestName: tc.name,
          mismatchDetail: st.errorMessage
        };
      }
      for (const [k, expectedVal] of Object.entries(tc.expectedMemory)) {
        const actual = st.memory[k];
        if (actual !== expectedVal) {
          return {
            passed: false,
            finalState: st,
            failedTestName: tc.name,
            mismatchDetail: `Test "${tc.name}" expected [${k}] = ${expectedVal}, but got ${actual}.`
          };
        }
      }
    }
    return { passed: true, finalState: primaryFinal };
  }

  // src/game.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedLevel: 1,
    completedLevels: [],
    optimizedLevels: [],
    score: 0,
    bugsCaught: 0,
    fetchesSaved: 0,
    seenWizards: []
  };
  var SAVE_KEY = "syntax_to_silicon_save_v1";
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function highlightHlCode(text, kind) {
    const esc = escapeHtml(text);
    if (kind === "comment") {
      return `<span class="tok-comment">${esc}</span>`;
    }
    return esc.replace(/\b(let|if|for)\b/g, '<span class="tok-kw">$1</span>').replace(/\b(\d+)\b/g, '<span class="tok-num">$1</span>');
  }
  var SyntaxToSiliconGame = class {
    sound = new SoundController();
    canvasRenderer;
    save = { ...DEFAULT_SAVE };
    unsubscribeAutoSave = null;
    screen = "title";
    currentLevelIdx = 0;
    placedBlocks = {};
    selectedTrayBlockId = null;
    caughtBugs = /* @__PURE__ */ new Set();
    optimized = false;
    levelVerified = false;
    cpu = createInitialCpuState(LEVELS[0].tests[0].initialMemory);
    visitedCounts = /* @__PURE__ */ new Map();
    selectedHlLine = null;
    // Execution animation timer (driven by rAF / sim())
    isAutoStepping = false;
    stepAccum = 0;
    stepInterval = 0.28;
    paused = false;
    rafId = 0;
    lastTs = 0;
    // Cycle/fetch count-down animation after Optimize!
    optAnimActive = false;
    optAnimElapsed = 0;
    optAnimFromCycles = 0;
    optAnimToCycles = 0;
    optAnimFromFetches = 0;
    optAnimToFetches = 0;
    displayedCycles = 0;
    displayedFetches = 0;
    // UI overlays state
    wizardOpen = false;
    wizardSlideIdx = 0;
    glossaryOpen = false;
    glossaryHighlightTerm = null;
    timeoutModalOpen = false;
    victoryBanner = null;
    toastBanner = null;
    tutorialStepIdx = 0;
    tutorialDismissed = false;
    constructor(canvas) {
      this.canvasRenderer = new CircuitCanvas(canvas);
      this.registerWindowHandle();
    }
    async boot() {
      await this.loadSaveData();
      this.setupGlobalListeners();
      this.renderAll();
      this.lastTs = performance.now();
      const loop = (ts) => {
        const dt = Math.min((ts - this.lastTs) / 1e3, 0.05);
        this.lastTs = ts;
        if (!this.paused) {
          this.tick(dt);
        }
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }
    async loadSaveData() {
      try {
        const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          this.save = {
            ...DEFAULT_SAVE,
            ...raw,
            unlockedLevel: Number.isFinite(raw.unlockedLevel) ? Math.max(1, Math.min(LEVELS.length, raw.unlockedLevel)) : 1,
            score: Number.isFinite(raw.score) ? raw.score : 0,
            bugsCaught: Number.isFinite(raw.bugsCaught) ? raw.bugsCaught : 0,
            fetchesSaved: Number.isFinite(raw.fetchesSaved) ? raw.fetchesSaved : 0,
            completedLevels: Array.isArray(raw.completedLevels) ? raw.completedLevels : [],
            optimizedLevels: Array.isArray(raw.optimizedLevels) ? raw.optimizedLevels : [],
            seenWizards: Array.isArray(raw.seenWizards) ? raw.seenWizards : []
          };
        }
      } catch {
        this.save = { ...DEFAULT_SAVE };
      }
      this.unsubscribeAutoSave = registerAutoSave(() => ({ [SAVE_KEY]: this.save }), {
        intervalMs: 12e3
      });
    }
    persistSave() {
      saveState(SAVE_KEY, this.save).catch(() => {
      });
    }
    get level() {
      return LEVELS[this.currentLevelIdx];
    }
    getProgram() {
      return resolveProgram(this.level, this.placedBlocks, this.caughtBugs, this.optimized);
    }
    registerWindowHandle() {
      window.game = {
        state: {
          screen: this.screen,
          score: this.save.score,
          level: this.level.id,
          lives: 3,
          cycles: this.cpu.cycles,
          fetches: this.cpu.fetches,
          bugsCaught: this.save.bugsCaught,
          optimized: this.optimized,
          cpuStatus: this.cpu.status,
          player: {
            level: this.level.id,
            score: this.save.score,
            bugsCaught: this.save.bugsCaught
          }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.tick(dt);
          }
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startLevel: (levelId) => {
          const idx = LEVELS.findIndex((l) => l.id === levelId);
          if (idx >= 0) {
            this.screen = "playing";
            this.loadLevel(idx, false);
          }
        }
      };
    }
    syncWindowHandle() {
      if (!window.game) return;
      window.game.state.screen = this.screen;
      window.game.state.score = this.save.score;
      window.game.state.level = this.level.id;
      window.game.state.cycles = this.cpu.cycles;
      window.game.state.fetches = this.cpu.fetches;
      window.game.state.bugsCaught = this.save.bugsCaught;
      window.game.state.optimized = this.optimized;
      window.game.state.cpuStatus = this.cpu.status;
      window.game.state.player = {
        level: this.level.id,
        score: this.save.score,
        bugsCaught: this.save.bugsCaught
      };
    }
    tick(dt) {
      if (this.isAutoStepping && this.screen === "playing") {
        this.stepAccum += dt;
        if (this.stepAccum >= this.stepInterval) {
          this.stepAccum -= this.stepInterval;
          this.executeOneStep(true);
        }
      }
      if (this.optAnimActive) {
        this.optAnimElapsed += dt;
        const t = Math.min(1, this.optAnimElapsed / 0.75);
        const ease = 1 - Math.pow(1 - t, 3);
        this.displayedCycles = Math.round(
          this.optAnimFromCycles + (this.optAnimToCycles - this.optAnimFromCycles) * ease
        );
        this.displayedFetches = Math.round(
          this.optAnimFromFetches + (this.optAnimToFetches - this.optAnimFromFetches) * ease
        );
        this.updateHudCounters();
        if (t >= 1) {
          this.optAnimActive = false;
        }
      }
      this.updateCanvasWires();
      this.canvasRenderer.update(dt);
      this.canvasRenderer.render();
    }
    updateCanvasWires() {
      if (this.screen !== "playing") {
        this.canvasRenderer.setWires([], null, null);
        return;
      }
      const program = this.getProgram();
      const wires = [];
      const activePc = this.cpu.status === "running" || this.cpu.status === "idle" ? this.cpu.pc : null;
      for (const r of program) {
        if (r.isHiddenSlot || r.def.hlLine === void 0) continue;
        const isBug = Boolean(r.def.uninitBug && !this.caughtBugs.has(r.def.uninitBug.id));
        wires.push({
          hlLine: r.def.hlLine,
          asmIndex: r.index,
          active: activePc === r.index && this.cpu.status === "running",
          eliminated: r.isEliminated,
          isBug,
          family: getOpcodeFamily(r.op)
        });
      }
      this.canvasRenderer.setWires(wires, this.selectedHlLine, activePc);
    }
    setupGlobalListeners() {
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (this.glossaryOpen) {
            this.glossaryOpen = false;
            this.renderOverlays();
          } else if (this.wizardOpen) {
            this.closeWizard();
          } else if (this.timeoutModalOpen) {
            this.timeoutModalOpen = false;
            this.renderOverlays();
          }
          return;
        }
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startFromTitle(0);
          return;
        }
        if (this.screen === "playing" && !this.wizardOpen && !this.glossaryOpen && !this.timeoutModalOpen) {
          if (e.key === "ArrowDown" || e.key === "s" || e.key === "S" || e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
            const maxLine = this.level.hlCode.length - 1;
            this.selectedHlLine = this.selectedHlLine === null ? 1 : (this.selectedHlLine + 1) % (maxLine + 1);
            this.renderLeftPane();
            this.renderRightPane();
          } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
            const maxLine = this.level.hlCode.length - 1;
            this.selectedHlLine = this.selectedHlLine === null ? 1 : (this.selectedHlLine - 1 + (maxLine + 1)) % (maxLine + 1);
            this.renderLeftPane();
            this.renderRightPane();
          } else if (e.key === " ") {
            e.preventDefault();
            this.stepOnceManual();
          }
        }
      });
    }
    startFromTitle(levelIdx) {
      this.sound.initAndUnlock();
      this.sound.playClick();
      this.screen = "playing";
      this.loadLevel(levelIdx, levelIdx > 0);
    }
    loadLevel(idx, autoShowWizard = true) {
      this.currentLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
      this.placedBlocks = {};
      this.selectedTrayBlockId = null;
      this.caughtBugs.clear();
      this.optimized = false;
      this.levelVerified = false;
      this.isAutoStepping = false;
      this.stepAccum = 0;
      this.visitedCounts.clear();
      this.selectedHlLine = null;
      this.victoryBanner = null;
      this.toastBanner = null;
      this.timeoutModalOpen = false;
      this.tutorialStepIdx = 0;
      this.tutorialDismissed = false;
      this.optAnimActive = false;
      this.cpu = createInitialCpuState(this.level.tests[0].initialMemory);
      this.displayedCycles = 0;
      this.displayedFetches = 0;
      if (autoShowWizard && !this.save.seenWizards.includes(this.level.id)) {
        this.wizardOpen = true;
        this.wizardSlideIdx = 0;
      } else {
        this.wizardOpen = false;
      }
      this.syncWindowHandle();
      this.renderAll();
    }
    closeWizard() {
      this.sound.playClick();
      this.wizardOpen = false;
      if (!this.save.seenWizards.includes(this.level.id)) {
        this.save.seenWizards.push(this.level.id);
        this.persistSave();
      }
      this.renderOverlays();
      this.renderTutorial();
    }
    placeBlockInSlot(slotId, blockId) {
      const block = this.level.tray.find((b) => b.id === blockId);
      if (!block) return;
      this.sound.initAndUnlock();
      this.sound.playSnap();
      for (const key of Object.keys(this.placedBlocks)) {
        if (this.placedBlocks[key]?.id === block.id) {
          this.placedBlocks[key] = null;
        }
      }
      this.placedBlocks[slotId] = block;
      this.selectedTrayBlockId = null;
      this.resetExecutionOnly();
      const tut = this.level.tutorial?.[this.tutorialStepIdx];
      if (tut) {
        if (tut.advanceOn === "place_slot_0" && slotId === "slot_0" && block.op === "LOAD_A") {
          this.tutorialStepIdx = Math.min(this.level.tutorial.length - 1, this.tutorialStepIdx + 1);
        } else if (tut.advanceOn === "place_slot_1" && slotId === "slot_1" && block.op === "STORE") {
          this.tutorialStepIdx = Math.min(this.level.tutorial.length - 1, this.tutorialStepIdx + 1);
        }
      }
      const slotEl = document.querySelector(`[data-slot-id="${slotId}"]`);
      if (slotEl) {
        const r = slotEl.getBoundingClientRect();
        this.canvasRenderer.spawnBurst(r.left + r.width / 2, r.top + r.height / 2, "#38bdf8", 12);
      }
      this.renderWorkspace();
      this.renderTutorial();
    }
    clearSlot(slotId) {
      if (!this.placedBlocks[slotId]) return;
      this.sound.playClick();
      this.placedBlocks[slotId] = null;
      this.resetExecutionOnly();
      this.renderWorkspace();
    }
    flagUninitializedBug(bugId, anchorEl) {
      const inst = this.level.instructions.find((i) => i.uninitBug?.id === bugId);
      if (!inst || !inst.uninitBug) return;
      if (this.caughtBugs.has(bugId)) return;
      this.sound.initAndUnlock();
      this.sound.playCoin();
      this.caughtBugs.add(bugId);
      this.save.bugsCaught += 1;
      this.save.score += 150;
      this.persistSave();
      this.resetExecutionOnly();
      if (anchorEl) {
        const r = anchorEl.getBoundingClientRect();
        this.canvasRenderer.spawnBurst(r.left + r.width / 2, r.top + r.height / 2, "#34d399", 26);
      }
      this.toastBanner = {
        kind: "bug",
        badge: "\u2713 BUG CAUGHT \u2022 +150 PTS",
        title: inst.uninitBug.tooltipTitle,
        body: inst.uninitBug.tooltipBody,
        note: inst.uninitBug.memorySavedNote
      };
      this.syncWindowHandle();
      this.renderAll();
    }
    resetExecutionOnly() {
      this.isAutoStepping = false;
      this.stepAccum = 0;
      this.visitedCounts.clear();
      this.levelVerified = false;
      this.optimized = false;
      this.victoryBanner = null;
      this.timeoutModalOpen = false;
      this.optAnimActive = false;
      this.cpu = createInitialCpuState(this.level.tests[0].initialMemory);
      this.displayedCycles = 0;
      this.displayedFetches = 0;
      this.syncWindowHandle();
    }
    runProgram() {
      this.sound.initAndUnlock();
      if (this.isAutoStepping) return;
      if (this.cpu.status !== "idle") {
        this.cpu = createInitialCpuState(this.level.tests[0].initialMemory);
        this.visitedCounts.clear();
        this.displayedCycles = 0;
        this.displayedFetches = 0;
      }
      this.timeoutModalOpen = false;
      this.toastBanner = null;
      this.isAutoStepping = true;
      this.stepAccum = this.stepInterval;
      this.renderHardware();
    }
    stepOnceManual() {
      this.sound.initAndUnlock();
      this.isAutoStepping = false;
      if (this.cpu.status === "halted" || this.cpu.status === "error" || this.cpu.status === "timeout") {
        this.cpu = createInitialCpuState(this.level.tests[0].initialMemory);
        this.visitedCounts.clear();
      }
      this.executeOneStep(false);
    }
    executeOneStep(fromAuto) {
      const program = this.getProgram();
      this.cpu = stepCpu(this.cpu, program, this.level.maxSteps, this.visitedCounts);
      this.displayedCycles = this.cpu.cycles;
      this.displayedFetches = this.cpu.fetches;
      if (this.cpu.status === "running") {
        this.sound.playTick();
      } else if (this.cpu.status === "timeout") {
        this.isAutoStepping = false;
        this.sound.playTimeout();
        this.timeoutModalOpen = true;
      } else if (this.cpu.status === "error") {
        this.isAutoStepping = false;
        this.sound.playTimeout();
        this.toastBanner = {
          kind: "err",
          badge: "CPU HALTED \u2022 ERROR",
          title: "Execution Stopped",
          body: this.cpu.errorMessage ?? "Check your assembly pipeline."
        };
      } else if (this.cpu.status === "halted") {
        this.isAutoStepping = false;
        this.verifyAfterHalt();
      }
      this.syncWindowHandle();
      this.renderWorkspace();
      this.renderOverlays();
      if (!fromAuto) {
        this.renderTutorial();
      }
    }
    verifyAfterHalt() {
      const program = this.getProgram();
      const res = runAllTests(this.level, program);
      if (!res.passed) {
        this.sound.playTimeout();
        this.toastBanner = {
          kind: "err",
          badge: "TEST MISMATCH",
          title: res.failedTestName ?? "Output Did Not Match",
          body: res.mismatchDetail ?? "Check your jump targets or opcodes and try again!"
        };
        return;
      }
      this.levelVerified = true;
      const isFirstClear = !this.save.completedLevels.includes(this.level.id);
      if (isFirstClear) {
        this.save.completedLevels.push(this.level.id);
        this.save.score += 200;
      }
      if (this.level.id + 1 > this.save.unlockedLevel && this.level.id < LEVELS.length) {
        this.save.unlockedLevel = this.level.id + 1;
      }
      this.persistSave();
      const hasPendingOpt = this.level.hasOptimization && !this.optimized;
      this.sound.playVictory();
      this.canvasRenderer.spawnBurst(window.innerWidth * 0.62, window.innerHeight * 0.42, "#34d399", 34);
      if (this.level.tutorial) {
        this.tutorialDismissed = true;
      }
      const testSummary = this.level.tests.length > 1 ? `All ${this.level.tests.length} hardware test cases passed!` : `${this.level.tests[0].name} verified in ${this.cpu.cycles} cycles (${this.cpu.fetches} memory fetches).`;
      this.victoryBanner = {
        title: hasPendingOpt ? "Bridge Valid! Ready to Optimize!" : `Level ${this.level.id} Complete!`,
        detail: hasPendingOpt ? `${testSummary} Now click "\u26A1 Optimize!" to eliminate redundant memory fetches!` : testSummary,
        canOptimize: hasPendingOpt,
        isFinalLevel: this.level.id === LEVELS.length
      };
      this.renderTopHud();
      this.renderTutorial();
    }
    triggerOptimizationPass() {
      if (!this.level.hasOptimization || this.optimized || !this.levelVerified) return;
      this.sound.initAndUnlock();
      this.sound.playOptimize();
      setTimeout(() => this.sound.playCoin(), 240);
      const beforeCycles = this.cpu.cycles;
      const beforeFetches = this.cpu.fetches;
      this.optimized = true;
      const optProgram = this.getProgram();
      const res = runAllTests(this.level, optProgram);
      this.cpu = res.finalState;
      const afterCycles = this.cpu.cycles;
      const afterFetches = this.cpu.fetches;
      const cyclesSaved = Math.max(0, beforeCycles - afterCycles);
      const fetchesSaved = Math.max(0, beforeFetches - afterFetches);
      const pct = beforeCycles > 0 ? Math.round(cyclesSaved / beforeCycles * 100) : 0;
      this.optAnimActive = true;
      this.optAnimElapsed = 0;
      this.optAnimFromCycles = beforeCycles;
      this.optAnimToCycles = afterCycles;
      this.optAnimFromFetches = beforeFetches;
      this.optAnimToFetches = afterFetches;
      if (!this.save.optimizedLevels.includes(this.level.id)) {
        this.save.optimizedLevels.push(this.level.id);
        this.save.score += 250;
        this.save.fetchesSaved += fetchesSaved;
        this.persistSave();
      }
      const optLines = this.level.instructions.filter((i) => i.redundant);
      const reasons = optLines.map((i) => `\u2022 ${i.op} ${i.arg ?? ""}: ${i.redundant.reason}`).join(" ");
      this.toastBanner = {
        kind: "opt",
        badge: `\u26A1 OPTIMIZED \u2022 -${cyclesSaved} CYCLES (${pct}% FASTER)`,
        title: `Eliminated ${fetchesSaved} Redundant Memory Fetch${fetchesSaved === 1 ? "" : "es"}!`,
        body: reasons,
        note: `CPU Cycles dropped ${beforeCycles} \u2192 ${afterCycles} and RAM Fetches dropped ${beforeFetches} \u2192 ${afterFetches}. +250 Bonus Points!`
      };
      this.victoryBanner = {
        title: this.level.id === LEVELS.length ? "All 5 Compiler Bridges Mastered!" : `Level ${this.level.id} Optimized & Complete!`,
        detail: `Final performance: ${afterCycles} cycles, ${afterFetches} RAM fetches (${pct}% faster!).`,
        canOptimize: false,
        isFinalLevel: this.level.id === LEVELS.length
      };
      this.canvasRenderer.spawnBurst(window.innerWidth * 0.65, window.innerHeight * 0.35, "#f59e0b", 36);
      this.syncWindowHandle();
      this.renderAll();
    }
    // =========================================================================
    // DOM RENDERING
    // =========================================================================
    renderAll() {
      const titleEl = document.getElementById("title-overlay");
      const appEl = document.getElementById("game-app");
      if (this.screen === "title") {
        titleEl.classList.remove("hidden");
        appEl.classList.add("hidden");
        this.renderTitleScreen();
      } else {
        titleEl.classList.add("hidden");
        appEl.classList.remove("hidden");
        this.renderTopHud();
        this.renderWorkspace();
        this.renderTutorial();
      }
      this.renderOverlays();
    }
    renderTitleScreen() {
      const continueBtn = document.getElementById("btn-continue");
      if (continueBtn) {
        if (this.save.unlockedLevel > 1) {
          continueBtn.classList.remove("hidden");
          continueBtn.textContent = `Continue Level ${this.save.unlockedLevel}`;
        } else {
          continueBtn.classList.add("hidden");
        }
      }
      const startBtn = document.getElementById("btn-start");
      if (startBtn && !startBtn.dataset.bound) {
        startBtn.dataset.bound = "1";
        startBtn.addEventListener("click", () => this.startFromTitle(0));
      }
      if (continueBtn && !continueBtn.dataset.bound) {
        continueBtn.dataset.bound = "1";
        continueBtn.addEventListener("click", () => this.startFromTitle(this.save.unlockedLevel - 1));
      }
    }
    renderTopHud() {
      const pillsEl = document.getElementById("hud-levels");
      if (pillsEl) {
        pillsEl.innerHTML = LEVELS.map((lvl, idx) => {
          const active = idx === this.currentLevelIdx;
          const done = this.save.completedLevels.includes(lvl.id);
          const opt = this.save.optimizedLevels.includes(lvl.id);
          const unlocked = lvl.id <= this.save.unlockedLevel || done;
          const badge = opt ? "\u26A1" : done ? "\u2713" : unlocked ? "" : "\u{1F512}";
          return `<button class="lvl-pill ${active ? "active" : ""} ${done ? "done" : ""} ${!unlocked ? "locked" : ""}" data-lvl-idx="${idx}" ${!unlocked ? "disabled" : ""} title="${escapeHtml(lvl.title)}">L${lvl.id}${badge ? ` <span>${badge}</span>` : ""}</button>`;
        }).join("");
        pillsEl.querySelectorAll(".lvl-pill:not(:disabled)").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.sound.playClick();
            this.loadLevel(Number(btn.dataset.lvlIdx), true);
          });
        });
      }
      const titleEl = document.getElementById("hud-level-title");
      if (titleEl) {
        titleEl.textContent = `L${this.level.id}: ${this.level.subtitle}`;
      }
      this.updateHudCounters();
      const btnGloss = document.getElementById("btn-glossary");
      if (btnGloss && !btnGloss.dataset.bound) {
        btnGloss.dataset.bound = "1";
        btnGloss.addEventListener("click", () => {
          this.sound.initAndUnlock();
          this.sound.playClick();
          this.glossaryHighlightTerm = null;
          this.glossaryOpen = true;
          this.renderOverlays();
        });
      }
      const btnGuide = document.getElementById("btn-guide");
      if (btnGuide && !btnGuide.dataset.bound) {
        btnGuide.dataset.bound = "1";
        btnGuide.addEventListener("click", () => {
          this.sound.initAndUnlock();
          this.sound.playClick();
          this.wizardSlideIdx = 0;
          this.wizardOpen = true;
          this.renderOverlays();
        });
      }
      const btnMute = document.getElementById("btn-mute");
      if (btnMute) {
        btnMute.textContent = this.sound.isMuted() ? "\u{1F507}" : "\u{1F50A}";
        if (!btnMute.dataset.bound) {
          btnMute.dataset.bound = "1";
          btnMute.addEventListener("click", () => {
            this.sound.initAndUnlock();
            const muted = this.sound.toggleMute();
            btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
          });
        }
      }
    }
    updateHudCounters() {
      const scoreEl = document.getElementById("hud-score");
      if (scoreEl) scoreEl.textContent = String(this.save.score);
      const cycEl = document.getElementById("hud-cycles");
      if (cycEl) cycEl.textContent = String(this.displayedCycles);
      const fetchEl = document.getElementById("hud-fetches");
      if (fetchEl) fetchEl.textContent = String(this.displayedFetches);
    }
    renderWorkspace() {
      this.updateHudCounters();
      this.renderLeftPane();
      this.renderRightPane();
      this.renderHardware();
      this.renderBanners();
    }
    renderLeftPane() {
      const ctxEl = document.getElementById("hl-context");
      if (ctxEl) {
        ctxEl.innerHTML = `
        <div class="scenario-tag">REAL-WORLD SCENARIO</div>
        <div class="scenario-text">${escapeHtml(this.level.realWorldContext)}</div>
        <div class="objective-row"><strong>Goal:</strong> ${escapeHtml(this.level.objective)}</div>
      `;
      }
      const codeEl = document.getElementById("hl-code-list");
      if (codeEl) {
        const activeProg = this.getProgram();
        const runningLine = this.cpu.status === "running" && activeProg[this.cpu.pc] ? activeProg[this.cpu.pc].def.hlLine : null;
        codeEl.innerHTML = this.level.hlCode.map((line, i) => {
          const isSelected = this.selectedHlLine === i;
          const isRunning = runningLine === i;
          return `
            <button type="button" class="hl-line ${isSelected ? "selected" : ""} ${isRunning ? "executing" : ""}" data-hl="${i}">
              <span class="hl-num">${line.lineNum}</span>
              <span class="hl-src" style="padding-left:${line.indent * 16}px">${highlightHlCode(line.text, line.kind)}</span>
            </button>
          `;
        }).join("");
        codeEl.querySelectorAll(".hl-line").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.sound.playClick();
            const idx = Number(btn.dataset.hl);
            this.selectedHlLine = this.selectedHlLine === idx ? null : idx;
            this.renderLeftPane();
            this.renderRightPane();
          });
        });
      }
      const hintEl = document.getElementById("hl-plain-hint");
      if (hintEl) {
        const idx = this.selectedHlLine ?? 1;
        const line = this.level.hlCode[idx] ?? this.level.hlCode[0];
        hintEl.innerHTML = `<span class="hint-label">Plain English (Line ${line.lineNum}):</span> ${escapeHtml(line.plainEnglish)}`;
      }
      const trayEl = document.getElementById("opcode-tray");
      if (trayEl) {
        const placedIds = new Set(
          Object.values(this.placedBlocks).filter(Boolean).map((b) => b.id)
        );
        const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
        const trayNote = document.getElementById("tray-instruction");
        if (trayNote) {
          trayNote.textContent = isCoarse ? "Tap a block below, then tap an empty Assembly Slot" : "Drag or click a block, then click an Assembly Slot";
        }
        trayEl.innerHTML = this.level.tray.map((b) => {
          const used = placedIds.has(b.id);
          const selected = this.selectedTrayBlockId === b.id;
          const fam = getOpcodeFamily(b.op);
          return `
            <button type="button"
              class="tray-chip fam-${fam} ${used ? "used" : ""} ${selected ? "selected" : ""}"
              draggable="true"
              data-block-id="${b.id}"
              title="${escapeHtml(b.hint)}">
              <span class="chip-op">${escapeHtml(b.op)}</span>
              ${b.arg ? `<span class="chip-arg">${escapeHtml(b.arg)}</span>` : ""}
              <span class="chip-hint">${escapeHtml(b.hint)}</span>
            </button>
          `;
        }).join("");
        trayEl.querySelectorAll(".tray-chip").forEach((chip) => {
          const blockId = chip.dataset.blockId;
          chip.addEventListener("click", () => {
            this.sound.initAndUnlock();
            this.sound.playClick();
            this.selectedTrayBlockId = this.selectedTrayBlockId === blockId ? null : blockId;
            this.renderLeftPane();
            this.renderRightPane();
          });
          chip.addEventListener("dragstart", (e) => {
            this.selectedTrayBlockId = blockId;
            e.dataTransfer?.setData("text/plain", blockId);
          });
        });
      }
    }
    renderRightPane() {
      const listEl = document.getElementById("asm-list");
      if (!listEl) return;
      const program = this.getProgram();
      const isLoopError = this.cpu.status === "timeout";
      const loopSet = new Set(this.cpu.loopLines ?? []);
      listEl.innerHTML = program.map((r) => {
        if (r.isHiddenSlot) return "";
        const addr = String(r.index).padStart(2, "0");
        const fam = getOpcodeFamily(r.op);
        const isCurrentPc = (this.cpu.status === "running" || this.cpu.status === "idle") && this.cpu.pc === r.index;
        const isHlLinked = this.selectedHlLine !== null && r.def.hlLine === this.selectedHlLine;
        const isErrorLine = this.cpu.errorLine === r.index && this.cpu.status === "error";
        const isLoopLine = isLoopError && loopSet.has(r.index);
        const bugDef = r.def.uninitBug;
        const hasUncaughtBug = Boolean(bugDef && !this.caughtBugs.has(bugDef.id));
        const hasCaughtBug = Boolean(bugDef && this.caughtBugs.has(bugDef.id));
        const opDesc = r.op ? OPCODE_DESCRIPTIONS[r.op] ?? "" : "Empty compiler bridge slot";
        if (r.def.isSlot && r.def.slotId) {
          const slotId = r.def.slotId;
          const canDropHere = Boolean(this.selectedTrayBlockId);
          return `
            <div class="asm-row asm-slot ${r.isEmptySlot ? "empty" : `filled fam-${fam}`} ${canDropHere ? "drop-ready" : ""} ${isCurrentPc ? "pc-active" : ""} ${isHlLinked ? "hl-linked" : ""} ${isErrorLine ? "row-err" : ""} ${isLoopLine ? "row-loop" : ""}"
                 data-idx="${r.index}" data-slot-id="${slotId}" title="${escapeHtml(opDesc)}">
              <span class="asm-addr">${addr}</span>
              <span class="asm-pc-arrow">${isCurrentPc ? "\u25B6" : ""}</span>
              <div class="asm-body">
                ${r.isEmptySlot ? `<span class="slot-placeholder">${canDropHere ? "\u2B07 Tap to snap block here" : "[ Empty Bridge Slot ]"}</span>` : `<span class="asm-op">${escapeHtml(r.op)}</span>${r.arg ? `<span class="asm-arg">${escapeHtml(r.arg)}</span>` : ""}`}
              </div>
              ${!r.isEmptySlot ? `<button type="button" class="slot-clear" data-clear-slot="${slotId}" title="Remove block">\u2715</button>` : `<span class="slot-badge">SLOT</span>`}
            </div>
          `;
        }
        return `
          <div class="asm-row fam-${fam} ${isCurrentPc ? "pc-active" : ""} ${isHlLinked ? "hl-linked" : ""} ${r.isEliminated ? "eliminated" : ""} ${hasUncaughtBug ? "has-bug" : ""} ${isErrorLine ? "row-err" : ""} ${isLoopLine ? "row-loop" : ""}"
               data-idx="${r.index}" title="${escapeHtml(opDesc)}">
            <span class="asm-addr">${addr}</span>
            <span class="asm-pc-arrow">${isCurrentPc ? "\u25B6" : ""}</span>
            <div class="asm-body">
              <span class="asm-op">${escapeHtml(r.op ?? "")}</span>
              ${r.arg ? `<span class="asm-arg">${escapeHtml(r.arg)}</span>` : ""}
            </div>
            <div class="asm-tags">
              ${hasUncaughtBug ? `<button type="button" class="bug-flag-btn" data-bug-id="${bugDef.id}">\u{1F41E} Flag Bug</button>` : ""}
              ${hasCaughtBug ? `<span class="badge-caught">\u2713 BUG FIXED</span>` : ""}
              ${r.isEliminated && r.def.redundant ? `<span class="badge-opt">\u26A1 SAVED -${r.def.redundant.cyclesSavedPerExec} CYC</span>` : r.def.redundant && this.levelVerified && !this.optimized ? `<span class="badge-redundant">REDUNDANT FETCH</span>` : ""}
            </div>
          </div>
        `;
      }).join("");
      listEl.querySelectorAll(".asm-slot").forEach((slotEl) => {
        const slotId = slotEl.dataset.slotId;
        slotEl.addEventListener("click", (e) => {
          if (e.target.closest(".slot-clear")) return;
          if (this.selectedTrayBlockId) {
            this.placeBlockInSlot(slotId, this.selectedTrayBlockId);
          } else if (this.placedBlocks[slotId]) {
            this.clearSlot(slotId);
          }
        });
        slotEl.addEventListener("dragover", (e) => {
          e.preventDefault();
          slotEl.classList.add("drag-over");
        });
        slotEl.addEventListener("dragleave", () => {
          slotEl.classList.remove("drag-over");
        });
        slotEl.addEventListener("drop", (e) => {
          e.preventDefault();
          slotEl.classList.remove("drag-over");
          const blockId = e.dataTransfer?.getData("text/plain") || this.selectedTrayBlockId;
          if (blockId) this.placeBlockInSlot(slotId, blockId);
        });
      });
      listEl.querySelectorAll(".slot-clear").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.clearSlot(btn.dataset.clearSlot);
        });
      });
      listEl.querySelectorAll(".bug-flag-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.flagUninitializedBug(btn.dataset.bugId, btn);
        });
      });
    }
    renderHardware() {
      const regEl = document.getElementById("hw-registers");
      if (regEl) {
        const fmtReg = (v) => v === null ? `<span class="uninit-val">??? UNINIT</span>` : `<span class="reg-num">${v}</span>`;
        regEl.innerHTML = `
        <div class="reg-card ${this.cpu.lastTouchedReg === "A" ? "flash" : ""} ${this.cpu.regA === null ? "is-uninit" : ""}">
          <span class="reg-label">REG A</span>
          ${fmtReg(this.cpu.regA)}
        </div>
        <div class="reg-card ${this.cpu.lastTouchedReg === "B" ? "flash" : ""} ${this.cpu.regB === null ? "is-uninit" : ""}">
          <span class="reg-label">REG B</span>
          ${fmtReg(this.cpu.regB)}
        </div>
        <div class="reg-card ${this.cpu.lastTouchedReg === "PC" ? "flash" : ""}">
          <span class="reg-label">PC</span>
          <span class="reg-num">${String(this.cpu.pc).padStart(2, "0")}</span>
        </div>
        <div class="reg-card flags-card">
          <span class="reg-label">FLAGS</span>
          <div class="flag-pills">
            <span class="flag-pill ${this.cpu.flagZero ? "on" : ""}">Z:${this.cpu.flagZero ? "1" : "0"}</span>
            <span class="flag-pill ${this.cpu.flagNeg ? "on" : ""}">N:${this.cpu.flagNeg ? "1" : "0"}</span>
          </div>
        </div>
      `;
      }
      const memEl = document.getElementById("hw-memory");
      if (memEl) {
        const entries = Object.entries(this.cpu.memory);
        const expected = this.level.tests[0].expectedMemory;
        memEl.innerHTML = entries.map(([k, v]) => {
          const isTarget = Object.prototype.hasOwnProperty.call(expected, k);
          const matched = isTarget && this.cpu.status === "halted" && v === expected[k];
          const touched = this.cpu.lastTouchedMem === k;
          return `
            <div class="mem-cell ${touched ? "flash" : ""} ${matched ? "matched" : ""}">
              <span class="mem-key">[${escapeHtml(k)}]</span>
              <span class="mem-val">${v}</span>
              ${isTarget ? `<span class="mem-exp">goal: ${expected[k]}</span>` : ""}
            </div>
          `;
        }).join("");
      }
      const btnRun = document.getElementById("btn-run");
      const btnStep = document.getElementById("btn-step");
      const btnReset = document.getElementById("btn-reset");
      const btnOpt = document.getElementById("btn-optimize");
      if (btnRun) {
        btnRun.disabled = this.isAutoStepping;
        btnRun.textContent = this.isAutoStepping ? "\u23F3 Running..." : "\u25B6 Run";
        if (!btnRun.dataset.bound) {
          btnRun.dataset.bound = "1";
          btnRun.addEventListener("click", () => this.runProgram());
        }
      }
      if (btnStep) {
        btnStep.disabled = this.isAutoStepping;
        if (!btnStep.dataset.bound) {
          btnStep.dataset.bound = "1";
          btnStep.addEventListener("click", () => this.stepOnceManual());
        }
      }
      if (btnReset) {
        if (!btnReset.dataset.bound) {
          btnReset.dataset.bound = "1";
          btnReset.addEventListener("click", () => {
            this.sound.playClick();
            this.resetExecutionOnly();
            this.toastBanner = null;
            this.renderWorkspace();
          });
        }
      }
      if (btnOpt) {
        const showOpt = this.level.hasOptimization && this.levelVerified && !this.optimized;
        btnOpt.classList.toggle("hidden", !showOpt);
        if (!btnOpt.dataset.bound) {
          btnOpt.dataset.bound = "1";
          btnOpt.addEventListener("click", () => this.triggerOptimizationPass());
        }
      }
    }
    renderBanners() {
      const slot = document.getElementById("feedback-slot");
      if (!slot) return;
      const parts = [];
      if (this.toastBanner) {
        parts.push(`
        <div class="toast-card toast-${this.toastBanner.kind}">
          <div class="toast-head">
            <span class="toast-badge">${escapeHtml(this.toastBanner.badge)}</span>
            <button type="button" class="toast-close" id="btn-close-toast">\u2715</button>
          </div>
          <div class="toast-title">${escapeHtml(this.toastBanner.title)}</div>
          <div class="toast-body">${escapeHtml(this.toastBanner.body)}</div>
          ${this.toastBanner.note ? `<div class="toast-note">${escapeHtml(this.toastBanner.note)}</div>` : ""}
        </div>
      `);
      }
      if (this.victoryBanner) {
        parts.push(`
        <div class="victory-bar">
          <div class="victory-text">
            <div class="victory-title">\u2713 ${escapeHtml(this.victoryBanner.title)}</div>
            <div class="victory-detail">${escapeHtml(this.victoryBanner.detail)}</div>
          </div>
          <div class="victory-actions">
            ${this.victoryBanner.canOptimize ? `<button type="button" class="btn-opt-cta" id="btn-vic-opt">\u26A1 Optimize!</button>` : ""}
            ${!this.victoryBanner.isFinalLevel ? `<button type="button" class="btn-next-lvl" id="btn-next-level">Next Level \u2192</button>` : `<button type="button" class="btn-next-lvl" id="btn-replay-all">Play Again \u21BA</button>`}
          </div>
        </div>
      `);
      }
      slot.innerHTML = parts.join("");
      document.getElementById("btn-close-toast")?.addEventListener("click", () => {
        this.toastBanner = null;
        this.renderBanners();
      });
      document.getElementById("btn-vic-opt")?.addEventListener("click", () => {
        this.triggerOptimizationPass();
      });
      document.getElementById("btn-next-level")?.addEventListener("click", () => {
        this.sound.playClick();
        this.loadLevel(this.currentLevelIdx + 1, true);
      });
      document.getElementById("btn-replay-all")?.addEventListener("click", () => {
        this.sound.playClick();
        this.loadLevel(0, false);
      });
    }
    renderTutorial() {
      const bar = document.getElementById("tutorial-bar");
      if (!bar) return;
      document.querySelectorAll(".tut-pulse").forEach((el) => el.classList.remove("tut-pulse"));
      const steps = this.level.tutorial;
      if (this.screen !== "playing" || !steps || this.tutorialDismissed || this.wizardOpen || this.levelVerified) {
        bar.classList.add("hidden");
        return;
      }
      const step = steps[this.tutorialStepIdx];
      if (!step) {
        bar.classList.add("hidden");
        return;
      }
      bar.classList.remove("hidden");
      bar.innerHTML = `
      <span class="tut-badge">TUTORIAL ${this.tutorialStepIdx + 1}/${steps.length}</span>
      <div class="tut-copy">
        <strong>${escapeHtml(step.title)}:</strong> ${escapeHtml(step.body)}
      </div>
      <button type="button" class="tut-skip" id="btn-skip-tut">Hide</button>
    `;
      document.getElementById("btn-skip-tut")?.addEventListener("click", () => {
        this.tutorialDismissed = true;
        this.renderTutorial();
      });
      const target = document.querySelector(step.targetSelector);
      if (target) {
        target.classList.add("tut-pulse");
      }
    }
    renderOverlays() {
      const wizEl = document.getElementById("wizard-modal");
      if (wizEl) {
        if (this.wizardOpen && this.screen === "playing") {
          const slides = this.level.wizard;
          const slide = slides[this.wizardSlideIdx] ?? slides[0];
          const isLast = this.wizardSlideIdx >= slides.length - 1;
          wizEl.classList.remove("hidden");
          wizEl.innerHTML = `
          <div class="modal-card wizard-card">
            <div class="modal-badge">${escapeHtml(slide.badge)}</div>
            <h2 class="modal-title">${escapeHtml(slide.title)}</h2>
            <p class="modal-body">${escapeHtml(slide.body)}</p>
            <div class="analogy-box">
              <span class="analogy-label">Everyday Analogy:</span>
              ${escapeHtml(slide.analogy)}
            </div>
            <div class="modal-footer">
              ${slide.vocabTerm ? `<button type="button" class="btn-vocab-link" id="btn-wiz-vocab">\u{1F4D6} Define "${escapeHtml(slide.vocabTerm)}"</button>` : "<span></span>"}
              <button type="button" class="btn-primary" id="btn-wiz-next">${isLast ? "Got It! Let\u2019s Build" : "Next \u2192"}</button>
            </div>
          </div>
        `;
          document.getElementById("btn-wiz-next")?.addEventListener("click", () => {
            if (isLast) {
              this.closeWizard();
            } else {
              this.sound.playClick();
              this.wizardSlideIdx += 1;
              this.renderOverlays();
            }
          });
          document.getElementById("btn-wiz-vocab")?.addEventListener("click", () => {
            this.sound.playClick();
            this.glossaryHighlightTerm = slide.vocabTerm ?? null;
            this.glossaryOpen = true;
            this.renderOverlays();
          });
        } else {
          wizEl.classList.add("hidden");
        }
      }
      const toEl = document.getElementById("timeout-modal");
      if (toEl) {
        if (this.timeoutModalOpen) {
          toEl.classList.remove("hidden");
          toEl.innerHTML = `
          <div class="modal-card timeout-card">
            <div class="modal-badge danger">\u23F1 WATCHDOG TIMEOUT WARNING</div>
            <h2 class="modal-title">Infinite Loop Detected \u2014 Execution Frozen!</h2>
            <p class="modal-body">
              Your program ran for <strong>${this.level.maxSteps} steps</strong> without reaching <code>HALT</code>.
              Our hardware watchdog froze the CPU safely before it could hang or crash!
            </p>
            <div class="analogy-box danger-box">
              <span class="analogy-label">Why did this happen?</span>
              A <code>JUMP</code> instruction kept sending the Program Counter backward before the exit condition (<code>JUMP_ZERO</code>) could break out of the loop. Check the red highlighted lines and swap your jump target!
            </div>
            <div class="modal-footer">
              <button type="button" class="btn-vocab-link" id="btn-to-vocab">\u{1F4D6} What is an Infinite Loop?</button>
              <button type="button" class="btn-primary" id="btn-to-fix">\u21BA Reset & Fix Jump</button>
            </div>
          </div>
        `;
          document.getElementById("btn-to-fix")?.addEventListener("click", () => {
            this.sound.playClick();
            this.timeoutModalOpen = false;
            this.resetExecutionOnly();
            this.renderWorkspace();
            this.renderOverlays();
          });
          document.getElementById("btn-to-vocab")?.addEventListener("click", () => {
            this.sound.playClick();
            this.glossaryHighlightTerm = "Infinite Loop";
            this.glossaryOpen = true;
            this.renderOverlays();
          });
        } else {
          toEl.classList.add("hidden");
        }
      }
      const glEl = document.getElementById("glossary-modal");
      if (glEl) {
        if (this.glossaryOpen) {
          glEl.classList.remove("hidden");
          glEl.innerHTML = `
          <div class="modal-card glossary-card">
            <div class="glossary-head">
              <div>
                <div class="modal-badge">K\u201312 QUICK REFERENCE</div>
                <h2 class="modal-title">Silicon & Compiler Glossary</h2>
              </div>
              <button type="button" class="btn-close-modal" id="btn-close-glossary">\u2715</button>
            </div>
            <div class="glossary-list">
              ${GLOSSARY.map((g) => {
            const hi = this.glossaryHighlightTerm && g.term.toLowerCase() === this.glossaryHighlightTerm.toLowerCase();
            return `
                  <div class="glossary-item ${hi ? "highlighted" : ""}">
                    <div class="gl-item-top">
                      <strong class="gl-term">${escapeHtml(g.term)}</strong>
                      <span class="gl-cat">${escapeHtml(g.category)}</span>
                    </div>
                    <p class="gl-def">${escapeHtml(g.shortDef)}</p>
                    <p class="gl-analogy">\u{1F4A1} ${escapeHtml(g.analogy)}</p>
                  </div>
                `;
          }).join("")}
            </div>
          </div>
        `;
          document.getElementById("btn-close-glossary")?.addEventListener("click", () => {
            this.sound.playClick();
            this.glossaryOpen = false;
            this.renderOverlays();
          });
        } else {
          glEl.classList.add("hidden");
        }
      }
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
      this.unsubscribeAutoSave?.();
      this.canvasRenderer.dispose();
      this.sound.dispose();
    }
  };

  // src/main.ts
  async function bootstrap() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const canvas = document.getElementById("circuit-canvas");
    if (!canvas) {
      throw new Error("Missing #circuit-canvas element");
    }
    const game = new SyntaxToSiliconGame(canvas);
    await game.boot();
  }
  bootstrap().catch((err) => {
    console.error("Failed to boot Syntax to Silicon:", err);
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvZGF0YS9nbG9zc2FyeS50cyIsICIuLi9zcmMvZGF0YS9sZXZlbHMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vc291bmQudHMiLCAiLi4vc3JjL3JlbmRlci9jaXJjdWl0Q2FudmFzLnRzIiwgIi4uL3NyYy92bS9jcHUudHMiLCAiLi4vc3JjL2dhbWUudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgR2xvc3NhcnlFbnRyeSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZOiBHbG9zc2FyeUVudHJ5W10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnQ29tcGlsZXInLFxuICAgIGNhdGVnb3J5OiAnQ29tcGlsZXInLFxuICAgIHNob3J0RGVmOlxuICAgICAgJ0EgdHJhbnNsYXRvciBwcm9ncmFtIHRoYXQgY29udmVydHMgY2xlYW4sIGh1bWFuLXJlYWRhYmxlIGNvZGUgKGxpa2UgaWYtc3RhdGVtZW50cyBhbmQgZm9yLWxvb3BzKSBpbnRvIHJhdyBtYWNoaW5lIG9wY29kZXMgdGhlIENQVSBjYW4gZXhlY3V0ZSBkaXJlY3RseS4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnTGlrZSBhIG1hc3RlciB0cmFuc2xhdG9yIHR1cm5pbmcgYW4gRW5nbGlzaCByZWNpcGUgaW50byBzdGVwLWJ5LXN0ZXAgcm9ib3QgYXJtIGNvbW1hbmRzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnT3Bjb2RlJyxcbiAgICBjYXRlZ29yeTogJ0Fzc2VtYmx5JyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdTaG9ydCBmb3IgXCJPcGVyYXRpb24gQ29kZVwiIFx1MjAxNCBhIHRpbnksIHNpbmdsZS1zdGVwIGluc3RydWN0aW9uIHRoZSBwcm9jZXNzb3IgdW5kZXJzdGFuZHMsIHN1Y2ggYXMgTE9BRF9BLCBBREQsIFNUT1JFLCBvciBKVU1QX05FRy4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnRWFjaCBvcGNvZGUgaXMgYSBzaW5nbGUgTEVHTyBicmljazsgY29tcGxleCBwcm9ncmFtcyBhcmUgYnVpbHQgYnkgc25hcHBpbmcgbWFueSBicmlja3MgdG9nZXRoZXIuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdSZWdpc3RlcicsXG4gICAgY2F0ZWdvcnk6ICdIYXJkd2FyZScsXG4gICAgc2hvcnREZWY6XG4gICAgICAnQW4gdWx0cmEtZmFzdCBtaW5pIHN0b3JhZ2Ugc2xvdCBidWlsdCByaWdodCBpbnNpZGUgdGhlIENQVSAobGlrZSBSRUcgQSBhbmQgUkVHIEIpIHRoYXQgaG9sZHMgbnVtYmVycyB3aGlsZSBtYXRoIGlzIGhhcHBlbmluZy4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnTGlrZSBzdGlja3kgbm90ZXMgcmlnaHQgb24geW91ciBkZXNrXHUyMDE0d2F5IGZhc3RlciB0byBncmFiIHRoYW4gd2Fsa2luZyB0byBhIGZpbGluZyBjYWJpbmV0IScsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnTWVtb3J5IEZldGNoJyxcbiAgICBjYXRlZ29yeTogJ0hhcmR3YXJlJyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdSZWFkaW5nIGEgdmFsdWUgZnJvbSBSQU0gKG1haW4gbWVtb3J5KSBpbnRvIGEgQ1BVIHJlZ2lzdGVyIHVzaW5nIExPQURfQSBvciBMT0FEX0IuIEZldGNoaW5nIGZyb20gUkFNIHRha2VzIGV4dHJhIENQVSBjeWNsZXMuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ1dhbGtpbmcgYWNyb3NzIHRoZSByb29tIHRvIG9wZW4gYSBmaWxpbmcgY2FiaW5ldCBkcmF3ZXIgdG8gbG9vayB1cCBhIG51bWJlci4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0p1bXAnLFxuICAgIGNhdGVnb3J5OiAnQXNzZW1ibHknLFxuICAgIHNob3J0RGVmOlxuICAgICAgJ0FuIGluc3RydWN0aW9uIChKVU1QLCBKVU1QX05FRywgSlVNUF9aRVJPKSB0aGF0IGNoYW5nZXMgdGhlIFByb2dyYW0gQ291bnRlciBzbyB0aGUgQ1BVIHNraXBzIGFoZWFkIChmb3IgaWYtc3RhdGVtZW50cykgb3IgbG9vcHMgYmFja3dhcmQgKGZvciBsb29wcykuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0xpa2UgYSBcIkNob29zZSBZb3VyIE93biBBZHZlbnR1cmVcIiBib29rIHNheWluZzogXCJJZiB5b3VyIHNjb3JlIGlzIGJlbG93IDAsIGZsaXAgdG8gcGFnZSA2LlwiJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdQcm9ncmFtIENvdW50ZXInLFxuICAgIGNhdGVnb3J5OiAnSGFyZHdhcmUnLFxuICAgIHNob3J0RGVmOlxuICAgICAgJ0Egc3BlY2lhbCBDUFUgdHJhY2tlciAoUEMpIHRoYXQgcmVtZW1iZXJzIHdoaWNoIG51bWJlcmVkIGFzc2VtYmx5IGluc3RydWN0aW9uIGxpbmUgdGhlIHByb2Nlc3NvciBpcyBhYm91dCB0byBydW4gbmV4dC4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnWW91ciBmaW5nZXIgcG9pbnRpbmcgdG8gdGhlIGN1cnJlbnQgbGluZSBvZiBhIGNoZWNrbGlzdCBzbyB5b3UgbmV2ZXIgbG9zZSB5b3VyIHBsYWNlLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnVW5pbml0aWFsaXplZCBCdWcnLFxuICAgIGNhdGVnb3J5OiAnRGVidWdnaW5nJyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdBIGNsYXNzaWMgcHJvZ3JhbW1pbmcgYnVnIHdoZXJlIGFuIGluc3RydWN0aW9uIHJlYWRzIGEgcmVnaXN0ZXIgKGxpa2UgUkVHIEIpIGJlZm9yZSBhbnkgTE9BRCBpbnN0cnVjdGlvbiBwdXQgYSByZWFsIG51bWJlciBpbnRvIGl0LicsXG4gICAgYW5hbG9neTpcbiAgICAgICdUcnlpbmcgdG8gYWRkIHRoZSBudW1iZXIgd3JpdHRlbiBvbiBhIGJsYW5rIHN0aWNreSBub3RlXHUyMDE0eW91IG1pZ2h0IGdldCBsZWZ0b3ZlciBzY3JpYmJsZXMgZnJvbSB5ZXN0ZXJkYXkhJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdJbmZpbml0ZSBMb29wJyxcbiAgICBjYXRlZ29yeTogJ0RlYnVnZ2luZycsXG4gICAgc2hvcnREZWY6XG4gICAgICAnQSBsb29wIHdob3NlIGp1bXAtYmxvY2sga2VlcHMgcmVwZWF0aW5nIGZvcmV2ZXIgYmVjYXVzZSB0aGUgZXhpdCBjb25kaXRpb24gaXMgbmV2ZXIgcmVhY2hlZC4gU2FmZXR5IHdhdGNoZG9ncyBmcmVlemUgZXhlY3V0aW9uIGJlZm9yZSB0aGUgc3lzdGVtIGNyYXNoZXMuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0Egc29uZyBzdHVjayBvbiByZXBlYXQgd2l0aCB0aGUgXCJOZXh0IFRyYWNrXCIgYnV0dG9uIHVucGx1Z2dlZC4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ09wdGltaXphdGlvbicsXG4gICAgY2F0ZWdvcnk6ICdDb21waWxlcicsXG4gICAgc2hvcnREZWY6XG4gICAgICAnV2hlbiBhIHNtYXJ0IGNvbXBpbGVyIHJlbW92ZXMgdW5uZWNlc3Nhcnkgb3IgZHVwbGljYXRlIGluc3RydWN0aW9ucyAobGlrZSByZS1sb2FkaW5nIGEgbnVtYmVyIHRoYXQgaXMgYWxyZWFkeSBzaXR0aW5nIGluIFJFRyBBKSBzbyB0aGUgcHJvZ3JhbSBydW5zIGZhc3Rlci4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnTm90IHdhbGtpbmcgYmFjayB0byB0aGUgZmlsaW5nIGNhYmluZXQgd2hlbiB5b3UgYWxyZWFkeSBoYXZlIHRoZSBmb2xkZXIgb3BlbiBvbiB5b3VyIGRlc2shJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBPUENPREVfREVTQ1JJUFRJT05TOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBMT0FEX0E6ICdDb3BpZXMgYSBudW1iZXIgZnJvbSBNZW1vcnkgW3Zhcl0gb3IgYSBjb25zdGFudCAjbnVtIGludG8gUmVnaXN0ZXIgQS4nLFxuICBMT0FEX0I6ICdDb3BpZXMgYSBudW1iZXIgZnJvbSBNZW1vcnkgW3Zhcl0gb3IgYSBjb25zdGFudCAjbnVtIGludG8gUmVnaXN0ZXIgQi4nLFxuICBBREQ6ICdBZGRzIFJlZ2lzdGVyIEEgKyBSZWdpc3RlciBCLCBzdG9yZXMgcmVzdWx0IGluIFJlZ2lzdGVyIEEsIGFuZCB1cGRhdGVzIFpFUk8vTkVHIGZsYWdzLicsXG4gIFNVQjogJ1N1YnRyYWN0cyBSZWdpc3RlciBBIC0gUmVnaXN0ZXIgQiwgc3RvcmVzIHJlc3VsdCBpbiBSZWdpc3RlciBBLCBhbmQgdXBkYXRlcyBaRVJPL05FRyBmbGFncy4nLFxuICBTVE9SRTogJ1NhdmVzIHRoZSBjdXJyZW50IHZhbHVlIGluIFJlZ2lzdGVyIEEgYmFjayBpbnRvIGEgTWVtb3J5IFt2YXJdIHNsb3QuJyxcbiAgSlVNUDogJ0Fsd2F5cyBqdW1wcyB0aGUgUHJvZ3JhbSBDb3VudGVyIChQQykgdG8gdGhlIHRhcmdldCBsaW5lIEBudW0uJyxcbiAgSlVNUF9ORUc6ICdKdW1wcyB0byBAbnVtIG9ubHkgaWYgdGhlIGxhc3QgbWF0aCByZXN1bHQgd2FzIE5FR0FUSVZFICg8IDApLicsXG4gIEpVTVBfWkVSTzogJ0p1bXBzIHRvIEBudW0gb25seSBpZiB0aGUgbGFzdCBtYXRoIHJlc3VsdCB3YXMgWkVSTyAoPT0gMCkuJyxcbiAgSEFMVDogJ0NsZWFubHkgc3RvcHMgdGhlIENQVSBhbmQgZmluaXNoZXMgdGhlIHByb2dyYW0uJyxcbn07XG4iLCAiaW1wb3J0IHR5cGUgeyBMZXZlbERlZiB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IExFVkVMUzogTGV2ZWxEZWZbXSA9IFtcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBMRVZFTCAxOiBGaXJzdCBBc3NpZ25tZW50ICYgUmVnaXN0ZXIgTG9hZCAoSW50ZXJhY3RpdmUgT25ib2FyZGluZylcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6IDEsXG4gICAgdGl0bGU6ICdGaXJzdCBCcmlkZ2U6IFJlZ2lzdGVycyAmIE1lbW9yeScsXG4gICAgc3VidGl0bGU6ICdTbWFydCBDbGFzc3Jvb20gU2NvcmVib2FyZCcsXG4gICAgcmVhbFdvcmxkQ29udGV4dDpcbiAgICAgICdBIGNsYXNzcm9vbSBxdWl6IGJvYXJkIGFkZHMgMTAgYm9udXMgcG9pbnRzIHRvIGEgc3R1ZGVudFx1MjAxOXMgc2NvcmUuIFRyYW5zbGF0ZSB0aGUgaHVtYW4tcmVhZGFibGUgbWF0aCBpbnRvIENQVSBvcGNvZGVzLicsXG4gICAgb2JqZWN0aXZlOiAnUGxhY2UgTE9BRF9BIFtwb2ludHNdIGFuZCBTVE9SRSBbc2NvcmVdLCB0aGVuIHByZXNzIFJ1bi4nLFxuICAgIGhhc09wdGltaXphdGlvbjogZmFsc2UsXG4gICAgaGFzQnVnSHVudDogZmFsc2UsXG4gICAgbWF4U3RlcHM6IDI0LFxuICAgIGhsQ29kZTogW1xuICAgICAge1xuICAgICAgICBsaW5lTnVtOiAxLFxuICAgICAgICB0ZXh0OiAnLy8gQ2xhc3Nyb29tIFF1aXogQm9udXMnLFxuICAgICAgICBpbmRlbnQ6IDAsXG4gICAgICAgIGtpbmQ6ICdjb21tZW50JyxcbiAgICAgICAgcGxhaW5FbmdsaXNoOiAnTm90ZXMgZm9yIGh1bWFuc1x1MjAxNHRoZSBDUFUgaWdub3JlcyBjb21tZW50cy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGluZU51bTogMixcbiAgICAgICAgdGV4dDogJ2xldCB0b3RhbCA9IHBvaW50cyArIDEwOycsXG4gICAgICAgIGluZGVudDogMCxcbiAgICAgICAga2luZDogJ3N0bXQnLFxuICAgICAgICBwbGFpbkVuZ2xpc2g6ICdMb2FkIFtwb2ludHNdIGludG8gUkVHIEEsIGxvYWQgIzEwIGludG8gUkVHIEIsIGFuZCBBREQgdGhlbS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGluZU51bTogMyxcbiAgICAgICAgdGV4dDogJ3Njb3JlID0gdG90YWw7JyxcbiAgICAgICAgaW5kZW50OiAwLFxuICAgICAgICBraW5kOiAnc3RtdCcsXG4gICAgICAgIHBsYWluRW5nbGlzaDogJ1NhdmUgdGhlIGFuc3dlciBmcm9tIFJFRyBBIGludG8gdGhlIFtzY29yZV0gbWVtb3J5IHNsb3QuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBpbnN0cnVjdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsMV8wJyxcbiAgICAgICAgb3A6ICdMT0FEX0EnLFxuICAgICAgICBhcmc6ICdbcG9pbnRzXScsXG4gICAgICAgIGhsTGluZTogMSxcbiAgICAgICAgaXNTbG90OiB0cnVlLFxuICAgICAgICBzbG90SWQ6ICdzbG90XzAnLFxuICAgICAgICBleHBlY3RlZE9wOiAnTE9BRF9BJyxcbiAgICAgICAgZXhwZWN0ZWRBcmc6ICdbcG9pbnRzXScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2wxXzEnLFxuICAgICAgICBvcDogJ0xPQURfQicsXG4gICAgICAgIGFyZzogJyMxMCcsXG4gICAgICAgIGhsTGluZTogMSxcbiAgICAgICAgbG9ja2VkOiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsMV8yJyxcbiAgICAgICAgb3A6ICdBREQnLFxuICAgICAgICBobExpbmU6IDEsXG4gICAgICAgIGxvY2tlZDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbDFfMycsXG4gICAgICAgIG9wOiAnU1RPUkUnLFxuICAgICAgICBhcmc6ICdbc2NvcmVdJyxcbiAgICAgICAgaGxMaW5lOiAyLFxuICAgICAgICBpc1Nsb3Q6IHRydWUsXG4gICAgICAgIHNsb3RJZDogJ3Nsb3RfMScsXG4gICAgICAgIGV4cGVjdGVkT3A6ICdTVE9SRScsXG4gICAgICAgIGV4cGVjdGVkQXJnOiAnW3Njb3JlXScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2wxXzQnLFxuICAgICAgICBvcDogJ0hBTFQnLFxuICAgICAgICBobExpbmU6IDIsXG4gICAgICAgIGxvY2tlZDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB0cmF5OiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAndDFfbG9hZF9hJyxcbiAgICAgICAgb3A6ICdMT0FEX0EnLFxuICAgICAgICBhcmc6ICdbcG9pbnRzXScsXG4gICAgICAgIGxhYmVsOiAnTE9BRF9BIFtwb2ludHNdJyxcbiAgICAgICAgaGludDogJ0ZldGNoZXMgW3BvaW50c10gZnJvbSBSQU0gaW50byBSZWdpc3RlciBBJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDFfc3RvcmUnLFxuICAgICAgICBvcDogJ1NUT1JFJyxcbiAgICAgICAgYXJnOiAnW3Njb3JlXScsXG4gICAgICAgIGxhYmVsOiAnU1RPUkUgW3Njb3JlXScsXG4gICAgICAgIGhpbnQ6ICdXcml0ZXMgUmVnaXN0ZXIgQSBiYWNrIGludG8gTWVtb3J5IFtzY29yZV0nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0MV9zdWInLFxuICAgICAgICBvcDogJ1NVQicsXG4gICAgICAgIGxhYmVsOiAnU1VCJyxcbiAgICAgICAgaGludDogJ1N1YnRyYWN0cyBSRUcgQiBmcm9tIFJFRyBBIChub3QgbmVlZGVkIGhlcmUpJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB0ZXN0czogW1xuICAgICAge1xuICAgICAgICBuYW1lOiAnUXVpeiBCb251cyAoMjUgKyAxMCA9IDM1KScsXG4gICAgICAgIGluaXRpYWxNZW1vcnk6IHsgcG9pbnRzOiAyNSwgc2NvcmU6IDAgfSxcbiAgICAgICAgZXhwZWN0ZWRNZW1vcnk6IHsgc2NvcmU6IDM1IH0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgd2l6YXJkOiBbXG4gICAgICB7XG4gICAgICAgIGJhZGdlOiAnQ09OQ0VQVCAxLzInLFxuICAgICAgICB0aXRsZTogJ1dlbGNvbWUgdG8gU3ludGF4IHRvIFNpbGljb24hJyxcbiAgICAgICAgYm9keTogJ0hpZ2gtbGV2ZWwgY29kZSBvbiB0aGUgbGVmdCBpcyBlYXN5IGZvciBodW1hbnMgdG8gcmVhZCwgYnV0IGNvbXB1dGVyIGNoaXBzIG9ubHkgdW5kZXJzdGFuZCB0aW55IG9wY29kZXMgb24gdGhlIHJpZ2h0LiBZb3VyIGpvYiBpcyB0byByZXBhaXIgdGhlIHZpc3VhbCBjb21waWxlciBicmlkZ2UgYmV0d2VlbiB0aGVtIScsXG4gICAgICAgIGFuYWxvZ3k6XG4gICAgICAgICAgJ1RoaW5rIG9mIGEgQ29tcGlsZXIgbGlrZSBhIHRyYW5zbGF0b3IgdHVybmluZyBhbiBFbmdsaXNoIHNlbnRlbmNlIGludG8gc3RlcC1ieS1zdGVwIHJvYm90IGluc3RydWN0aW9ucy4nLFxuICAgICAgICB2b2NhYlRlcm06ICdDb21waWxlcicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBiYWRnZTogJ0NPTkNFUFQgMi8yJyxcbiAgICAgICAgdGl0bGU6ICdSZWdpc3RlcnMgdnMuIE1lbW9yeSAoUkFNKScsXG4gICAgICAgIGJvZHk6ICdCZWZvcmUgdGhlIENQVSBjYW4gQUREIHR3byBudW1iZXJzLCBpdCBtdXN0IExPQUQgdGhlbSBmcm9tIE1lbW9yeSBpbnRvIGZhc3QgaW5zaWRlLWNoaXAgc2xvdHMgY2FsbGVkIFJlZ2lzdGVycyAoUkVHIEEgYW5kIFJFRyBCKS4gQWZ0ZXJ3YXJkLCBTVE9SRSBzYXZlcyB0aGUgYW5zd2VyIGJhY2sgdG8gTWVtb3J5LicsXG4gICAgICAgIGFuYWxvZ3k6XG4gICAgICAgICAgJ1JlZ2lzdGVycyBhcmUgc3RpY2t5IG5vdGVzIG9uIHlvdXIgZGVzazsgTWVtb3J5IGlzIHRoZSBmaWxpbmcgY2FiaW5ldCBhY3Jvc3MgdGhlIHJvb20uJyxcbiAgICAgICAgdm9jYWJUZXJtOiAnUmVnaXN0ZXInLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHR1dG9yaWFsOiBbXG4gICAgICB7XG4gICAgICAgIHRhcmdldFNlbGVjdG9yOiAnW2RhdGEtc2xvdC1pZD1cInNsb3RfMFwiXScsXG4gICAgICAgIHRpdGxlOiAnU3RlcCAxOiBMb2FkIHRoZSBJbnB1dCcsXG4gICAgICAgIGJvZHk6ICdEcmFnIG9yIHRhcCBcIkxPQURfQSBbcG9pbnRzXVwiIGZyb20gdGhlIE9wY29kZSBUcmF5IGludG8gU2xvdCAwMCBzbyB0aGUgQ1BVIGZldGNoZXMgW3BvaW50c10gaW50byBSRUcgQS4nLFxuICAgICAgICBhZHZhbmNlT246ICdwbGFjZV9zbG90XzAnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGFyZ2V0U2VsZWN0b3I6ICdbZGF0YS1zbG90LWlkPVwic2xvdF8xXCJdJyxcbiAgICAgICAgdGl0bGU6ICdTdGVwIDI6IFN0b3JlIHRoZSBSZXN1bHQnLFxuICAgICAgICBib2R5OiAnTm93IHBsYWNlIFwiU1RPUkUgW3Njb3JlXVwiIGludG8gU2xvdCAwMyBzbyB0aGUgc3VtIGluIFJFRyBBIGdldHMgc2F2ZWQgdG8gTWVtb3J5IFtzY29yZV0uJyxcbiAgICAgICAgYWR2YW5jZU9uOiAncGxhY2Vfc2xvdF8xJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRhcmdldFNlbGVjdG9yOiAnI2J0bi1ydW4nLFxuICAgICAgICB0aXRsZTogJ1N0ZXAgMzogRXhlY3V0ZSBvbiBTaWxpY29uIScsXG4gICAgICAgIGJvZHk6ICdQcmVzcyBcIlx1MjVCNiBSdW5cIiAob3IgXCJcdTIzRUQgU3RlcFwiKSB0byB3YXRjaCB0aGUgQ1BVIGZldGNoIG1lbW9yeSwgcnVuIEFERCwgYW5kIHVwZGF0ZSBbc2NvcmVdIHRvIDM1IScsXG4gICAgICAgIGFkdmFuY2VPbjogJ3J1bl9zdWNjZXNzJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIExFVkVMIDI6IENvbmRpdGlvbmFsIGBpZmAgQnJhbmNoaW5nIHdpdGggSlVNUF9ORUdcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6IDIsXG4gICAgdGl0bGU6ICdDb25kaXRpb25hbCBCcmFuY2hpbmc6IGlmIFN0YXRlbWVudHMnLFxuICAgIHN1YnRpdGxlOiAnU21hcnQgVGhlcm1vc3RhdCBGYW4gQ29udHJvbGxlcicsXG4gICAgcmVhbFdvcmxkQ29udGV4dDpcbiAgICAgICdBIHNtYXJ0IHRoZXJtb3N0YXQgb25seSB0dXJucyB0aGUgY29vbGluZyBmYW4gT04gd2hlbiByb29tIHRlbXBlcmF0dXJlIHJlYWNoZXMgb3IgZXhjZWVkcyB0aGUgbGltaXQuIFdpcmUgdGhlIFNVQiBhbmQgSlVNUF9ORUcgYmxvY2tzLicsXG4gICAgb2JqZWN0aXZlOiAnQ29tcGxldGUgdGhlIGlmLWNoZWNrIHdpdGggU1VCIGFuZCBKVU1QX05FRyBAMDYsIHRoZW4gUnVuLicsXG4gICAgaGFzT3B0aW1pemF0aW9uOiBmYWxzZSxcbiAgICBoYXNCdWdIdW50OiBmYWxzZSxcbiAgICBtYXhTdGVwczogMzAsXG4gICAgaGxDb2RlOiBbXG4gICAgICB7XG4gICAgICAgIGxpbmVOdW06IDEsXG4gICAgICAgIHRleHQ6ICcvLyBDb29sIHJvb20gaWYgdGVtcCA+PSBsaW1pdCcsXG4gICAgICAgIGluZGVudDogMCxcbiAgICAgICAga2luZDogJ2NvbW1lbnQnLFxuICAgICAgICBwbGFpbkVuZ2xpc2g6ICdPbmx5IHR1cm4gdGhlIGZhbiBvbiB3aGVuIHRlbXAgaXMgYXQgbGVhc3QgYXMgaGlnaCBhcyBsaW1pdC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGluZU51bTogMixcbiAgICAgICAgdGV4dDogJ2lmICh0ZW1wID49IGxpbWl0KSB7JyxcbiAgICAgICAgaW5kZW50OiAwLFxuICAgICAgICBraW5kOiAnaWYnLFxuICAgICAgICBwbGFpbkVuZ2xpc2g6ICdDb21wdXRlIHRlbXAgLSBsaW1pdC4gSWYgdGhlIHJlc3VsdCBpcyBORUdBVElWRSwgc2tpcCBwYXN0IHRoZSBmYW4gbGluZSEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGluZU51bTogMyxcbiAgICAgICAgdGV4dDogJ2ZhbiA9IDE7JyxcbiAgICAgICAgaW5kZW50OiAxLFxuICAgICAgICBraW5kOiAnc3RtdCcsXG4gICAgICAgIHBsYWluRW5nbGlzaDogJ1NldCBbZmFuXSB0byAxIChPTikuIFNraXBwZWQgaWYgdGVtcCA8IGxpbWl0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsaW5lTnVtOiA0LFxuICAgICAgICB0ZXh0OiAnfScsXG4gICAgICAgIGluZGVudDogMCxcbiAgICAgICAga2luZDogJ2Nsb3NlJyxcbiAgICAgICAgcGxhaW5FbmdsaXNoOiAnRW5kIG9mIHRoZSBpZi1ibG9jayAobGluZSAwNiBIQUxUKS4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGluc3RydWN0aW9uczogW1xuICAgICAgeyBpZDogJ2wyXzAnLCBvcDogJ0xPQURfQScsIGFyZzogJ1t0ZW1wXScsIGhsTGluZTogMSwgbG9ja2VkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnbDJfMScsIG9wOiAnTE9BRF9CJywgYXJnOiAnW2xpbWl0XScsIGhsTGluZTogMSwgbG9ja2VkOiB0cnVlIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbDJfMicsXG4gICAgICAgIG9wOiAnU1VCJyxcbiAgICAgICAgaGxMaW5lOiAxLFxuICAgICAgICBpc1Nsb3Q6IHRydWUsXG4gICAgICAgIHNsb3RJZDogJ3Nsb3RfMCcsXG4gICAgICAgIGV4cGVjdGVkT3A6ICdTVUInLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsMl8zJyxcbiAgICAgICAgb3A6ICdKVU1QX05FRycsXG4gICAgICAgIGFyZzogJ0AwNicsXG4gICAgICAgIGhsTGluZTogMSxcbiAgICAgICAgaXNTbG90OiB0cnVlLFxuICAgICAgICBzbG90SWQ6ICdzbG90XzEnLFxuICAgICAgICBleHBlY3RlZE9wOiAnSlVNUF9ORUcnLFxuICAgICAgICBleHBlY3RlZEFyZzogJ0AwNicsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ2wyXzQnLCBvcDogJ0xPQURfQScsIGFyZzogJyMxJywgaGxMaW5lOiAyLCBsb2NrZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdsMl81Jywgb3A6ICdTVE9SRScsIGFyZzogJ1tmYW5dJywgaGxMaW5lOiAyLCBsb2NrZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdsMl82Jywgb3A6ICdIQUxUJywgaGxMaW5lOiAzLCBsb2NrZWQ6IHRydWUgfSxcbiAgICBdLFxuICAgIHRyYXk6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0Ml9zdWInLFxuICAgICAgICBvcDogJ1NVQicsXG4gICAgICAgIGxhYmVsOiAnU1VCJyxcbiAgICAgICAgaGludDogJ0NvbXB1dGVzIHRlbXAgLSBsaW1pdCBhbmQgc2V0cyB0aGUgTkVHIGZsYWcgaWYgbmVnYXRpdmUnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0Ml9qbmVnJyxcbiAgICAgICAgb3A6ICdKVU1QX05FRycsXG4gICAgICAgIGFyZzogJ0AwNicsXG4gICAgICAgIGxhYmVsOiAnSlVNUF9ORUcgQDA2JyxcbiAgICAgICAgaGludDogJ0lmIHRlbXAgPCBsaW1pdCAobmVnYXRpdmUpLCBza2lwIGxpbmVzIDA0XHUyMDEzMDUgYW5kIGp1bXAgdG8gMDYnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0Ml9qemVybycsXG4gICAgICAgIG9wOiAnSlVNUF9aRVJPJyxcbiAgICAgICAgYXJnOiAnQDA2JyxcbiAgICAgICAgbGFiZWw6ICdKVU1QX1pFUk8gQDA2JyxcbiAgICAgICAgaGludDogJ1NraXBzIG9ubHkgd2hlbiB0ZW1wID09IGxpbWl0ICh3cm9uZyBmb3IgPj0pJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDJfYWRkJyxcbiAgICAgICAgb3A6ICdBREQnLFxuICAgICAgICBsYWJlbDogJ0FERCcsXG4gICAgICAgIGhpbnQ6ICdBZGRzIHRlbXAgKyBsaW1pdCBpbnN0ZWFkIG9mIGNvbXBhcmluZyB0aGVtJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB0ZXN0czogW1xuICAgICAge1xuICAgICAgICBuYW1lOiAnQ29vbCBSb29tICg3MiA8IDc1IFx1MjE5MiBmYW4gc3RheXMgMCknLFxuICAgICAgICBpbml0aWFsTWVtb3J5OiB7IHRlbXA6IDcyLCBsaW1pdDogNzUsIGZhbjogMCB9LFxuICAgICAgICBleHBlY3RlZE1lbW9yeTogeyBmYW46IDAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIG5hbWU6ICdXYXJtIFJvb20gKDgwID49IDc1IFx1MjE5MiBmYW4gdHVybnMgMSknLFxuICAgICAgICBpbml0aWFsTWVtb3J5OiB7IHRlbXA6IDgwLCBsaW1pdDogNzUsIGZhbjogMCB9LFxuICAgICAgICBleHBlY3RlZE1lbW9yeTogeyBmYW46IDEgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB3aXphcmQ6IFtcbiAgICAgIHtcbiAgICAgICAgYmFkZ2U6ICdORVcgU1lTVEVNJyxcbiAgICAgICAgdGl0bGU6ICdIb3cgQ1BVcyBIYW5kbGUgXCJpZlwiIFN0YXRlbWVudHMnLFxuICAgICAgICBib2R5OiAnQ1BVcyBkb25cdTIwMTl0IGhhdmUgYW4gXCJpZlwiIGJ1dHRvbiEgSW5zdGVhZCwgdGhlIGNvbXBpbGVyIHN1YnRyYWN0cyB0d28gbnVtYmVycyAoU1VCKSB0byBjaGVjayBpZiB0aGUgcmVzdWx0IGlzIE5FR0FUSVZFLCB0aGVuIHVzZXMgSlVNUF9ORUcgdG8gc2tpcCBvdmVyIGxpbmVzIHdoZW4gdGhlIGNvbmRpdGlvbiBpcyBmYWxzZS4nLFxuICAgICAgICBhbmFsb2d5OlxuICAgICAgICAgICdMaWtlIGEgXCJDaG9vc2UgWW91ciBPd24gQWR2ZW50dXJlXCIgYm9vazogXCJJZiB0ZW1wIG1pbnVzIGxpbWl0IGlzIG5lZ2F0aXZlLCBza2lwIGFoZWFkIHRvIExpbmUgMDYhXCInLFxuICAgICAgICB2b2NhYlRlcm06ICdKdW1wJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIExFVkVMIDM6IGBmb3JgIExvb3AgQ291bnRlciAmIEluZmluaXRlIExvb3AgR3VhcmRcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6IDMsXG4gICAgdGl0bGU6ICdMb29wcyAmIEluZmluaXRlIExvb3AgR3VhcmQnLFxuICAgIHN1YnRpdGxlOiAnU29sYXIgQmF0dGVyeSBDaGFyZ2VyIExvb3AnLFxuICAgIHJlYWxXb3JsZENvbnRleHQ6XG4gICAgICAnQSBzb2xhciBjb250cm9sbGVyIGRlbGl2ZXJzIHRocmVlICsxMCUgY2hhcmdlIHB1bHNlcyB0byBhIHJvdmVyIGJhdHRlcnkuIFdpcmUgdGhlIGV4aXQgY2hlY2sgYW5kIGxvb3AtYmFjayBqdW1wIGNhcmVmdWxseVx1MjAxNGJhZCBqdW1wcyBjYXVzZSBpbmZpbml0ZSBsb29wcyEnLFxuICAgIG9iamVjdGl2ZTogJ1dpcmUgSlVNUF9aRVJPIEAxMCB0byBleGl0IHdoZW4gaSA9PSAwLCBhbmQgSlVNUCBAMDAgdG8gcmVwZWF0LicsXG4gICAgaGFzT3B0aW1pemF0aW9uOiBmYWxzZSxcbiAgICBoYXNCdWdIdW50OiBmYWxzZSxcbiAgICBtYXhTdGVwczogNDIsXG4gICAgaGxDb2RlOiBbXG4gICAgICB7XG4gICAgICAgIGxpbmVOdW06IDEsXG4gICAgICAgIHRleHQ6ICcvLyBEZWxpdmVyIDMgY2hhcmdlIHB1bHNlcyAoKzEwKScsXG4gICAgICAgIGluZGVudDogMCxcbiAgICAgICAga2luZDogJ2NvbW1lbnQnLFxuICAgICAgICBwbGFpbkVuZ2xpc2g6ICdSZXBlYXQgdGhlIGNoYXJnZSBhZGRpdGlvbiAzIHRpbWVzIHVudGlsIGNvdW50ZXIgaSBoaXRzIDAuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxpbmVOdW06IDIsXG4gICAgICAgIHRleHQ6ICdmb3IgKGxldCBpID0gMzsgaSA+IDA7IGktLSkgeycsXG4gICAgICAgIGluZGVudDogMCxcbiAgICAgICAga2luZDogJ2ZvcicsXG4gICAgICAgIHBsYWluRW5nbGlzaDogJ0VhY2ggcGFzcyBkZWNyZW1lbnRzIGkgYnkgMTsgd2hlbiBpIHJlYWNoZXMgMCwgZXhpdCB0aGUgbG9vcCEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGluZU51bTogMyxcbiAgICAgICAgdGV4dDogJ2NoYXJnZSA9IGNoYXJnZSArIDEwOycsXG4gICAgICAgIGluZGVudDogMSxcbiAgICAgICAga2luZDogJ3N0bXQnLFxuICAgICAgICBwbGFpbkVuZ2xpc2g6ICdMb2FkIFtjaGFyZ2VdLCBhZGQgIzEwLCBhbmQgc3RvcmUgaXQgYmFjay4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGluZU51bTogNCxcbiAgICAgICAgdGV4dDogJ30nLFxuICAgICAgICBpbmRlbnQ6IDAsXG4gICAgICAgIGtpbmQ6ICdjbG9zZScsXG4gICAgICAgIHBsYWluRW5nbGlzaDogJ0p1bXAgYmFjayB0byBMaW5lIDAwIHRvIHN0YXJ0IHRoZSBuZXh0IGxvb3AgcGFzcy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGluc3RydWN0aW9uczogW1xuICAgICAgeyBpZDogJ2wzXzAnLCBvcDogJ0xPQURfQScsIGFyZzogJ1tjaGFyZ2VdJywgaGxMaW5lOiAyLCBsb2NrZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdsM18xJywgb3A6ICdMT0FEX0InLCBhcmc6ICcjMTAnLCBobExpbmU6IDIsIGxvY2tlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2wzXzInLCBvcDogJ0FERCcsIGhsTGluZTogMiwgbG9ja2VkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnbDNfMycsIG9wOiAnU1RPUkUnLCBhcmc6ICdbY2hhcmdlXScsIGhsTGluZTogMiwgbG9ja2VkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnbDNfNCcsIG9wOiAnTE9BRF9BJywgYXJnOiAnW2ldJywgaGxMaW5lOiAxLCBsb2NrZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdsM181Jywgb3A6ICdMT0FEX0InLCBhcmc6ICcjMScsIGhsTGluZTogMSwgbG9ja2VkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnbDNfNicsIG9wOiAnU1VCJywgaGxMaW5lOiAxLCBsb2NrZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdsM183Jywgb3A6ICdTVE9SRScsIGFyZzogJ1tpXScsIGhsTGluZTogMSwgbG9ja2VkOiB0cnVlIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbDNfOCcsXG4gICAgICAgIG9wOiAnSlVNUF9aRVJPJyxcbiAgICAgICAgYXJnOiAnQDEwJyxcbiAgICAgICAgaGxMaW5lOiAxLFxuICAgICAgICBpc1Nsb3Q6IHRydWUsXG4gICAgICAgIHNsb3RJZDogJ3Nsb3RfMCcsXG4gICAgICAgIGV4cGVjdGVkT3A6ICdKVU1QX1pFUk8nLFxuICAgICAgICBleHBlY3RlZEFyZzogJ0AxMCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2wzXzknLFxuICAgICAgICBvcDogJ0pVTVAnLFxuICAgICAgICBhcmc6ICdAMDAnLFxuICAgICAgICBobExpbmU6IDMsXG4gICAgICAgIGlzU2xvdDogdHJ1ZSxcbiAgICAgICAgc2xvdElkOiAnc2xvdF8xJyxcbiAgICAgICAgZXhwZWN0ZWRPcDogJ0pVTVAnLFxuICAgICAgICBleHBlY3RlZEFyZzogJ0AwMCcsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ2wzXzEwJywgb3A6ICdIQUxUJywgaGxMaW5lOiAzLCBsb2NrZWQ6IHRydWUgfSxcbiAgICBdLFxuICAgIHRyYXk6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0M19qemVybycsXG4gICAgICAgIG9wOiAnSlVNUF9aRVJPJyxcbiAgICAgICAgYXJnOiAnQDEwJyxcbiAgICAgICAgbGFiZWw6ICdKVU1QX1pFUk8gQDEwJyxcbiAgICAgICAgaGludDogJ0V4aXRzIHRoZSBsb29wIGNsZWFubHkgb25jZSBjb3VudGVyIFtpXSByZWFjaGVzIDAnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0M19qdW1wMCcsXG4gICAgICAgIG9wOiAnSlVNUCcsXG4gICAgICAgIGFyZzogJ0AwMCcsXG4gICAgICAgIGxhYmVsOiAnSlVNUCBAMDAnLFxuICAgICAgICBoaW50OiAnTG9vcHMgYmFjayB0byBMaW5lIDAwIGZvciB0aGUgbmV4dCBjaGFyZ2UgcHVsc2UnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0M19qdW1wNCcsXG4gICAgICAgIG9wOiAnSlVNUCcsXG4gICAgICAgIGFyZzogJ0AwNCcsXG4gICAgICAgIGxhYmVsOiAnSlVNUCBAMDQnLFxuICAgICAgICBoaW50OiAnV2F0Y2ggb3V0ISBKdW1wcyBpbnRvIHRoZSBtaWRkbGUgb2YgdGhlIGxvb3AgKHNraXBzIGNoYXJnaW5nISknLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0M19qdW1wMF90cmFwJyxcbiAgICAgICAgb3A6ICdKVU1QJyxcbiAgICAgICAgYXJnOiAnQDA4JyxcbiAgICAgICAgbGFiZWw6ICdKVU1QIEAwOCcsXG4gICAgICAgIGhpbnQ6ICdXYXJuaW5nOiBKdW1wcyBvbnRvIGl0c2VsZiBcdTIxOTIgdHJpZ2dlcnMgSW5maW5pdGUgTG9vcCBUaW1lb3V0IScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgdGVzdHM6IFtcbiAgICAgIHtcbiAgICAgICAgbmFtZTogJzMgUHVsc2VzICgwICsgMTBcdTAwRDczID0gMzApJyxcbiAgICAgICAgaW5pdGlhbE1lbW9yeTogeyBpOiAzLCBjaGFyZ2U6IDAgfSxcbiAgICAgICAgZXhwZWN0ZWRNZW1vcnk6IHsgaTogMCwgY2hhcmdlOiAzMCB9LFxuICAgICAgfSxcbiAgICBdLFxuICAgIHdpemFyZDogW1xuICAgICAge1xuICAgICAgICBiYWRnZTogJ05FVyBTWVNURU0nLFxuICAgICAgICB0aXRsZTogJ0Zvci1Mb29wcyAmIEluZmluaXRlIExvb3AgU2FmZXR5JyxcbiAgICAgICAgYm9keTogJ0EgXCJmb3JcIiBsb29wIGlzIGp1c3QgYW4gYXNzZW1ibHkganVtcCB0aGF0IGdvZXMgQkFDS1dBUkQgdG8gcmVwZWF0IGNvZGUhIEFsd2F5cyBjaGVjayB0aGUgZXhpdCBjb25kaXRpb24gKEpVTVBfWkVSTykgQkVGT1JFIGp1bXBpbmcgYmFja1x1MjAxNG90aGVyd2lzZSB0aGUgQ1BVIGxvb3BzIGZvcmV2ZXIuJyxcbiAgICAgICAgYW5hbG9neTpcbiAgICAgICAgICAnT3VyIGhhcmR3YXJlIFdhdGNoZG9nIGZyZWV6ZXMgZXhlY3V0aW9uIGFmdGVyIDQyIHN0ZXBzIHNvIGFuIGluZmluaXRlIGxvb3AgY2FuIG5ldmVyIGNyYXNoIHlvdXIgcm92ZXIhJyxcbiAgICAgICAgdm9jYWJUZXJtOiAnSW5maW5pdGUgTG9vcCcsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBMRVZFTCA0OiBVbmluaXRpYWxpemVkIFJlZ2lzdGVyIEJ1ZyBIdW50ICsgRmlyc3QgT3B0aW1pemF0aW9uXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiA0LFxuICAgIHRpdGxlOiAnQnVnIEh1bnQ6IFVuaW5pdGlhbGl6ZWQgUmVnaXN0ZXInLFxuICAgIHN1YnRpdGxlOiAnRHJvbmUgQWx0aXR1ZGUgU2FmZXR5IENoZWNrJyxcbiAgICByZWFsV29ybGRDb250ZXh0OlxuICAgICAgJ0EgZGVsaXZlcnkgZHJvbmUgYWRkcyBhIHdpbmQtZ3VzdCBvZmZzZXQgdG8gaXRzIGFsdGl0dWRlIGFuZCB0cmlnZ2VycyBhbiBhbGVydCBpZiBpdCBoaXRzIHRoZSBmbGlnaHQgY2VpbGluZy4gU3BvdCB0aGUgdW5pbml0aWFsaXplZCByZWdpc3RlciBidWcgYmVmb3JlIHJ1bm5pbmchJyxcbiAgICBvYmplY3RpdmU6ICdGbGFnIHRoZSB1bmluaXRpYWxpemVkIFJFRyBCIGJ1ZyBvbiBBREQsIHdpcmUgdGhlIG1pc3NpbmcgYmxvY2tzLCBSdW4sIHRoZW4gT3B0aW1pemUhJyxcbiAgICBoYXNPcHRpbWl6YXRpb246IHRydWUsXG4gICAgaGFzQnVnSHVudDogdHJ1ZSxcbiAgICBtYXhTdGVwczogMzYsXG4gICAgaGxDb2RlOiBbXG4gICAgICB7XG4gICAgICAgIGxpbmVOdW06IDEsXG4gICAgICAgIHRleHQ6ICcvLyBEcm9uZSBDZWlsaW5nIFNlbnNvcicsXG4gICAgICAgIGluZGVudDogMCxcbiAgICAgICAga2luZDogJ2NvbW1lbnQnLFxuICAgICAgICBwbGFpbkVuZ2xpc2g6ICdBZGQgd2luZCBvZmZzZXQgdG8gYWx0aXR1ZGUsIHRoZW4gY2hlY2sgYWdhaW5zdCBtYXhBbHQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxpbmVOdW06IDIsXG4gICAgICAgIHRleHQ6ICdsZXQgc2FmZUFsdCA9IGFsdCArIG9mZnNldDsnLFxuICAgICAgICBpbmRlbnQ6IDAsXG4gICAgICAgIGtpbmQ6ICdzdG10JyxcbiAgICAgICAgcGxhaW5FbmdsaXNoOiAnTG9hZCBib3RoIFthbHRdIGFuZCBbb2Zmc2V0XSBiZWZvcmUgcnVubmluZyBBREQhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxpbmVOdW06IDMsXG4gICAgICAgIHRleHQ6ICdpZiAoc2FmZUFsdCA+PSBtYXhBbHQpIHsnLFxuICAgICAgICBpbmRlbnQ6IDAsXG4gICAgICAgIGtpbmQ6ICdpZicsXG4gICAgICAgIHBsYWluRW5nbGlzaDogJ0NvbXBhcmUgc2FmZUFsdCBhZ2FpbnN0IG1heEFsdCB1c2luZyBTVUIgYW5kIEpVTVBfTkVHLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsaW5lTnVtOiA0LFxuICAgICAgICB0ZXh0OiAnYWxlcnQgPSAxOycsXG4gICAgICAgIGluZGVudDogMSxcbiAgICAgICAga2luZDogJ3N0bXQnLFxuICAgICAgICBwbGFpbkVuZ2xpc2g6ICdTb3VuZCB0aGUgY2VpbGluZyBhbGVydCB3aGVuIHNhZmVBbHQgPj0gbWF4QWx0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsaW5lTnVtOiA1LFxuICAgICAgICB0ZXh0OiAnfScsXG4gICAgICAgIGluZGVudDogMCxcbiAgICAgICAga2luZDogJ2Nsb3NlJyxcbiAgICAgICAgcGxhaW5FbmdsaXNoOiAnRW5kIG9mIHNhZmV0eSBjaGVjay4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGluc3RydWN0aW9uczogW1xuICAgICAgeyBpZDogJ2w0XzAnLCBvcDogJ0xPQURfQScsIGFyZzogJ1thbHRdJywgaGxMaW5lOiAxLCBsb2NrZWQ6IHRydWUgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsNF8xJyxcbiAgICAgICAgb3A6ICdMT0FEX0InLFxuICAgICAgICBhcmc6ICdbb2Zmc2V0XScsXG4gICAgICAgIGhsTGluZTogMSxcbiAgICAgICAgaXNTbG90OiB0cnVlLFxuICAgICAgICBzbG90SWQ6ICdzbG90XzAnLFxuICAgICAgICBleHBlY3RlZE9wOiAnTE9BRF9CJyxcbiAgICAgICAgZXhwZWN0ZWRBcmc6ICdbb2Zmc2V0XScsXG4gICAgICAgIGhpZGRlblVudGlsQnVnQ2F1Z2h0OiB0cnVlLFxuICAgICAgICBidWdJZDogJ2J1Z19sNF9yZWdiJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbDRfMicsXG4gICAgICAgIG9wOiAnQUREJyxcbiAgICAgICAgaGxMaW5lOiAxLFxuICAgICAgICBsb2NrZWQ6IHRydWUsXG4gICAgICAgIHVuaW5pdEJ1Zzoge1xuICAgICAgICAgIGlkOiAnYnVnX2w0X3JlZ2InLFxuICAgICAgICAgIHJlZ2lzdGVyOiAnQicsXG4gICAgICAgICAgdG9vbHRpcFRpdGxlOiAnVW5pbml0aWFsaXplZCBSRUcgQiBDYXVnaHQhJyxcbiAgICAgICAgICB0b29sdGlwQm9keTpcbiAgICAgICAgICAgICdBREQgdHJpZWQgdG8gcmVhZCBSRUcgQiBiZWZvcmUgYW55IExPQURfQiBpbnN0cnVjdGlvbiByYW4hIFdpdGhvdXQgZml4aW5nIHRoaXMsIHRoZSBkcm9uZSB3b3VsZCBhZGQgcmFuZG9tIGxlZnRvdmVyIGdhcmJhZ2UgZGF0YS4nLFxuICAgICAgICAgIG1lbW9yeVNhdmVkTm90ZTogJ1VubG9ja2VkIGEgcGF0Y2ggc2xvdCByaWdodCBhYm92ZSBBREQgc28geW91IGNhbiBsb2FkIFtvZmZzZXRdIHNhZmVseSEnLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdsNF8zJywgb3A6ICdTVE9SRScsIGFyZzogJ1tzYWZlQWx0XScsIGhsTGluZTogMSwgbG9ja2VkOiB0cnVlIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbDRfNCcsXG4gICAgICAgIG9wOiAnTE9BRF9BJyxcbiAgICAgICAgYXJnOiAnW3NhZmVBbHRdJyxcbiAgICAgICAgaGxMaW5lOiAyLFxuICAgICAgICBsb2NrZWQ6IHRydWUsXG4gICAgICAgIHJlZHVuZGFudDoge1xuICAgICAgICAgIHJlYXNvbjogJ1JFRyBBIGFscmVhZHkgaG9sZHMgW3NhZmVBbHRdIHJpZ2h0IGFmdGVyIFNUT1JFIFtzYWZlQWx0XSEnLFxuICAgICAgICAgIGN5Y2xlc1NhdmVkUGVyRXhlYzogMixcbiAgICAgICAgICBmZXRjaGVzU2F2ZWRQZXJFeGVjOiAxLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHsgaWQ6ICdsNF81Jywgb3A6ICdMT0FEX0InLCBhcmc6ICdbbWF4QWx0XScsIGhsTGluZTogMiwgbG9ja2VkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnbDRfNicsIG9wOiAnU1VCJywgaGxMaW5lOiAyLCBsb2NrZWQ6IHRydWUgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsNF83JyxcbiAgICAgICAgb3A6ICdKVU1QX05FRycsXG4gICAgICAgIGFyZzogJ0AxMCcsXG4gICAgICAgIGhsTGluZTogMixcbiAgICAgICAgaXNTbG90OiB0cnVlLFxuICAgICAgICBzbG90SWQ6ICdzbG90XzEnLFxuICAgICAgICBleHBlY3RlZE9wOiAnSlVNUF9ORUcnLFxuICAgICAgICBleHBlY3RlZEFyZzogJ0AxMCcsXG4gICAgICB9LFxuICAgICAgeyBpZDogJ2w0XzgnLCBvcDogJ0xPQURfQScsIGFyZzogJyMxJywgaGxMaW5lOiAzLCBsb2NrZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdsNF85Jywgb3A6ICdTVE9SRScsIGFyZzogJ1thbGVydF0nLCBobExpbmU6IDMsIGxvY2tlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2w0XzEwJywgb3A6ICdIQUxUJywgaGxMaW5lOiA0LCBsb2NrZWQ6IHRydWUgfSxcbiAgICBdLFxuICAgIHRyYXk6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0NF9sb2FkYicsXG4gICAgICAgIG9wOiAnTE9BRF9CJyxcbiAgICAgICAgYXJnOiAnW29mZnNldF0nLFxuICAgICAgICBsYWJlbDogJ0xPQURfQiBbb2Zmc2V0XScsXG4gICAgICAgIGhpbnQ6ICdJbml0aWFsaXplcyBSRUcgQiB3aXRoIHRoZSB3aW5kIFtvZmZzZXRdIGZyb20gbWVtb3J5JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDRfam5lZycsXG4gICAgICAgIG9wOiAnSlVNUF9ORUcnLFxuICAgICAgICBhcmc6ICdAMTAnLFxuICAgICAgICBsYWJlbDogJ0pVTVBfTkVHIEAxMCcsXG4gICAgICAgIGhpbnQ6ICdTa2lwcyB0aGUgYWxlcnQgaWYgc2FmZUFsdCA8IG1heEFsdCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Q0X2p6ZXJvJyxcbiAgICAgICAgb3A6ICdKVU1QX1pFUk8nLFxuICAgICAgICBhcmc6ICdAMTAnLFxuICAgICAgICBsYWJlbDogJ0pVTVBfWkVSTyBAMTAnLFxuICAgICAgICBoaW50OiAnT25seSBza2lwcyBpZiBzYWZlQWx0ID09IG1heEFsdCAod3JvbmcpJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB0ZXN0czogW1xuICAgICAge1xuICAgICAgICBuYW1lOiAnSGlnaCBHdXN0ICg0MCArIDE1ID49IDUwIFx1MjE5MiBhbGVydCA9IDEpJyxcbiAgICAgICAgaW5pdGlhbE1lbW9yeTogeyBhbHQ6IDQwLCBvZmZzZXQ6IDE1LCBtYXhBbHQ6IDUwLCBzYWZlQWx0OiAwLCBhbGVydDogMCB9LFxuICAgICAgICBleHBlY3RlZE1lbW9yeTogeyBzYWZlQWx0OiA1NSwgYWxlcnQ6IDEgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIG5hbWU6ICdTYWZlIEZsaWdodCAoMjAgKyAxMCA8IDUwIFx1MjE5MiBhbGVydCA9IDApJyxcbiAgICAgICAgaW5pdGlhbE1lbW9yeTogeyBhbHQ6IDIwLCBvZmZzZXQ6IDEwLCBtYXhBbHQ6IDUwLCBzYWZlQWx0OiAwLCBhbGVydDogMCB9LFxuICAgICAgICBleHBlY3RlZE1lbW9yeTogeyBzYWZlQWx0OiAzMCwgYWxlcnQ6IDAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB3aXphcmQ6IFtcbiAgICAgIHtcbiAgICAgICAgYmFkZ2U6ICdORVcgU1lTVEVNOiBERUJVR0dJTkcnLFxuICAgICAgICB0aXRsZTogJ0NhdGNoIFVuaW5pdGlhbGl6ZWQgUmVnaXN0ZXIgQnVncyEnLFxuICAgICAgICBib2R5OiAnV2F0Y2ggY2xvc2VseTogaWYgYW4gaW5zdHJ1Y3Rpb24gbGlrZSBBREQgdXNlcyBSRUcgQSBvciBSRUcgQiBiZWZvcmUgYW55IExPQUQgZmlsbGVkIGl0LCB0aGUgcmVnaXN0ZXIgaG9sZHMgXCI/Pz8gVU5JTklUXCIuIFRhcCB0aGUgXCJcdUQ4M0RcdURDMUUgRmxhZyBCdWdcIiBidXR0b24gb24gdGhhdCBpbnN0cnVjdGlvbiB0byBjYXRjaCBpdCEnLFxuICAgICAgICBhbmFsb2d5OlxuICAgICAgICAgICdDYXRjaGluZyB1bmluaXRpYWxpemVkIGJ1Z3MgZWFybHkgaXMgbGlrZSBjaGVja2luZyB5b3VyIGJhY2twYWNrIGJlZm9yZSBsZWF2aW5nIGZvciBzY2hvb2xcdTIwMTRubyBuYXN0eSBzdXJwcmlzZXMhJyxcbiAgICAgICAgdm9jYWJUZXJtOiAnVW5pbml0aWFsaXplZCBCdWcnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgYmFkZ2U6ICdCT05VUyBQQVNTJyxcbiAgICAgICAgdGl0bGU6ICdQcmV2aWV3OiBDb21waWxlciBPcHRpbWl6YXRpb24nLFxuICAgICAgICBib2R5OiAnQWZ0ZXIgeW91ciBwcm9ncmFtIHBhc3NlcywgbG9vayBmb3IgdGhlIGdsb3dpbmcgXCJcdTI2QTEgT3B0aW1pemUhXCIgYnV0dG9uLiBJdCB3aWxsIGF1dG9tYXRpY2FsbHkgZXJhc2UgYSByZWR1bmRhbnQgTE9BRF9BIG1lbW9yeSBmZXRjaCBhbmQgZHJvcCB5b3VyIENQVSBjeWNsZSBjb3VudCEnLFxuICAgICAgICBhbmFsb2d5OlxuICAgICAgICAgICdXaHkgd2FsayBiYWNrIHRvIHRoZSBmaWxpbmcgY2FiaW5ldCBmb3IgYSBudW1iZXIgYWxyZWFkeSBzaXR0aW5nIG9uIHlvdXIgZGVzaz8nLFxuICAgICAgICB2b2NhYlRlcm06ICdPcHRpbWl6YXRpb24nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gTEVWRUwgNTogRnVsbCBDb21waWxlciBPcHRpbWl6YXRpb24gUGFzc1xuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogNSxcbiAgICB0aXRsZTogJ01hc3RlciBDb21waWxlcjogT3B0aW1pemF0aW9uIFBhc3MnLFxuICAgIHN1YnRpdGxlOiAnV2FyZWhvdXNlIENvbnZleW9yIFdlaWdodCBDb3VudGVyJyxcbiAgICByZWFsV29ybGRDb250ZXh0OlxuICAgICAgJ0EgbG9naXN0aWNzIHJvYm90IHRvdGFscyB0aGUgd2VpZ2h0IG9mIDIgY3JhdGVzIG9uIGEgY29udmV5b3IgYmVsdC4gQ2F0Y2ggdGhlIHVuaW5pdGlhbGl6ZWQgYnVnLCBjb21wbGV0ZSB0aGUgbG9vcCwgYW5kIHJ1biB0aGUgZnVsbCBDb21waWxlciBPcHRpbWl6YXRpb24gUGFzcyB0byBzbGFzaCByZWR1bmRhbnQgbWVtb3J5IGZldGNoZXMhJyxcbiAgICBvYmplY3RpdmU6ICdDYXRjaCB0aGUgYnVnLCB3aXJlIExPQURfQiAmIGxvb3AganVtcHMsIFJ1biwgdGhlbiBjbGljayBcdTI2QTEgT3B0aW1pemUhJyxcbiAgICBoYXNPcHRpbWl6YXRpb246IHRydWUsXG4gICAgaGFzQnVnSHVudDogdHJ1ZSxcbiAgICBtYXhTdGVwczogNDgsXG4gICAgaGxDb2RlOiBbXG4gICAgICB7XG4gICAgICAgIGxpbmVOdW06IDEsXG4gICAgICAgIHRleHQ6ICcvLyBTdW0gMiBjcmF0ZXMgKCt3ZWlnaHQgZWFjaCknLFxuICAgICAgICBpbmRlbnQ6IDAsXG4gICAgICAgIGtpbmQ6ICdjb21tZW50JyxcbiAgICAgICAgcGxhaW5FbmdsaXNoOiAnQWRkIGNyYXRlIHdlaWdodCB0byB0b3RhbCB0d2ljZSwgY291bnRpbmcgZG93biBjIGZyb20gMiB0byAwLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsaW5lTnVtOiAyLFxuICAgICAgICB0ZXh0OiAnZm9yIChsZXQgYyA9IDI7IGMgPiAwOyBjLS0pIHsnLFxuICAgICAgICBpbmRlbnQ6IDAsXG4gICAgICAgIGtpbmQ6ICdmb3InLFxuICAgICAgICBwbGFpbkVuZ2xpc2g6ICdEZWNyZW1lbnQgYyBlYWNoIHBhc3M7IGV4aXQgd2hlbiBjIHJlYWNoZXMgMC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGluZU51bTogMyxcbiAgICAgICAgdGV4dDogJ3RvdGFsID0gdG90YWwgKyB3ZWlnaHQ7JyxcbiAgICAgICAgaW5kZW50OiAxLFxuICAgICAgICBraW5kOiAnc3RtdCcsXG4gICAgICAgIHBsYWluRW5nbGlzaDogJ0xvYWQgW3RvdGFsXSBhbmQgW3dlaWdodF0sIGFkZCB0aGVtLCBhbmQgc3RvcmUgW3RvdGFsXS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGluZU51bTogNCxcbiAgICAgICAgdGV4dDogJ30nLFxuICAgICAgICBpbmRlbnQ6IDAsXG4gICAgICAgIGtpbmQ6ICdjbG9zZScsXG4gICAgICAgIHBsYWluRW5nbGlzaDogJ0p1bXAgYmFjayB0byBMaW5lIDAwIHVudGlsIGFsbCBjcmF0ZXMgYXJlIGNvdW50ZWQuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBpbnN0cnVjdGlvbnM6IFtcbiAgICAgIHsgaWQ6ICdsNV8wJywgb3A6ICdMT0FEX0EnLCBhcmc6ICdbdG90YWxdJywgaGxMaW5lOiAyLCBsb2NrZWQ6IHRydWUgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsNV8xJyxcbiAgICAgICAgb3A6ICdMT0FEX0InLFxuICAgICAgICBhcmc6ICdbd2VpZ2h0XScsXG4gICAgICAgIGhsTGluZTogMixcbiAgICAgICAgaXNTbG90OiB0cnVlLFxuICAgICAgICBzbG90SWQ6ICdzbG90XzAnLFxuICAgICAgICBleHBlY3RlZE9wOiAnTE9BRF9CJyxcbiAgICAgICAgZXhwZWN0ZWRBcmc6ICdbd2VpZ2h0XScsXG4gICAgICAgIGhpZGRlblVudGlsQnVnQ2F1Z2h0OiB0cnVlLFxuICAgICAgICBidWdJZDogJ2J1Z19sNV9yZWdiJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbDVfMicsXG4gICAgICAgIG9wOiAnQUREJyxcbiAgICAgICAgaGxMaW5lOiAyLFxuICAgICAgICBsb2NrZWQ6IHRydWUsXG4gICAgICAgIHVuaW5pdEJ1Zzoge1xuICAgICAgICAgIGlkOiAnYnVnX2w1X3JlZ2InLFxuICAgICAgICAgIHJlZ2lzdGVyOiAnQicsXG4gICAgICAgICAgdG9vbHRpcFRpdGxlOiAnVW5pbml0aWFsaXplZCBSRUcgQiBDYXVnaHQhJyxcbiAgICAgICAgICB0b29sdGlwQm9keTpcbiAgICAgICAgICAgICdBREQgcmVhZHMgUkVHIEIgYmVmb3JlIFt3ZWlnaHRdIHdhcyBsb2FkZWQhIENhdGNoaW5nIHRoaXMgcHJldmVudHMgY29ycnVwdGVkIGNyYXRlIHRvdGFscy4nLFxuICAgICAgICAgIG1lbW9yeVNhdmVkTm90ZTogJ1BhdGNoIHNsb3QgdW5sb2NrZWQgYWJvdmUgQUREXHUyMDE0c25hcCBpbiBMT0FEX0IgW3dlaWdodF0hJyxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbDVfMycsIG9wOiAnU1RPUkUnLCBhcmc6ICdbdG90YWxdJywgaGxMaW5lOiAyLCBsb2NrZWQ6IHRydWUgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsNV80JyxcbiAgICAgICAgb3A6ICdMT0FEX0EnLFxuICAgICAgICBhcmc6ICdbdG90YWxdJyxcbiAgICAgICAgaGxMaW5lOiAyLFxuICAgICAgICBsb2NrZWQ6IHRydWUsXG4gICAgICAgIHJlZHVuZGFudDoge1xuICAgICAgICAgIHJlYXNvbjogJ0RlYWQgZmV0Y2ghIFJFRyBBIGFscmVhZHkgaG9sZHMgW3RvdGFsXSBhbmQgaXMgb3ZlcndyaXR0ZW4gb24gdGhlIHZlcnkgbmV4dCBsaW5lLicsXG4gICAgICAgICAgY3ljbGVzU2F2ZWRQZXJFeGVjOiAyLFxuICAgICAgICAgIGZldGNoZXNTYXZlZFBlckV4ZWM6IDEsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAgeyBpZDogJ2w1XzUnLCBvcDogJ0xPQURfQScsIGFyZzogJ1tjXScsIGhsTGluZTogMSwgbG9ja2VkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnbDVfNicsIG9wOiAnTE9BRF9CJywgYXJnOiAnIzEnLCBobExpbmU6IDEsIGxvY2tlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2w1XzcnLCBvcDogJ1NVQicsIGhsTGluZTogMSwgbG9ja2VkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnbDVfOCcsIG9wOiAnU1RPUkUnLCBhcmc6ICdbY10nLCBobExpbmU6IDEsIGxvY2tlZDogdHJ1ZSB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2w1XzknLFxuICAgICAgICBvcDogJ0xPQURfQScsXG4gICAgICAgIGFyZzogJ1tjXScsXG4gICAgICAgIGhsTGluZTogMSxcbiAgICAgICAgbG9ja2VkOiB0cnVlLFxuICAgICAgICByZWR1bmRhbnQ6IHtcbiAgICAgICAgICByZWFzb246ICdEdXBsaWNhdGUgZmV0Y2ghIFJFRyBBIGFscmVhZHkgaGFzIFtjXSByaWdodCBhZnRlciBTVE9SRSBbY10uJyxcbiAgICAgICAgICBjeWNsZXNTYXZlZFBlckV4ZWM6IDIsXG4gICAgICAgICAgZmV0Y2hlc1NhdmVkUGVyRXhlYzogMSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbDVfMTAnLFxuICAgICAgICBvcDogJ0pVTVBfWkVSTycsXG4gICAgICAgIGFyZzogJ0AxMicsXG4gICAgICAgIGhsTGluZTogMSxcbiAgICAgICAgaXNTbG90OiB0cnVlLFxuICAgICAgICBzbG90SWQ6ICdzbG90XzEnLFxuICAgICAgICBleHBlY3RlZE9wOiAnSlVNUF9aRVJPJyxcbiAgICAgICAgZXhwZWN0ZWRBcmc6ICdAMTInLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsNV8xMScsXG4gICAgICAgIG9wOiAnSlVNUCcsXG4gICAgICAgIGFyZzogJ0AwMCcsXG4gICAgICAgIGhsTGluZTogMyxcbiAgICAgICAgaXNTbG90OiB0cnVlLFxuICAgICAgICBzbG90SWQ6ICdzbG90XzInLFxuICAgICAgICBleHBlY3RlZE9wOiAnSlVNUCcsXG4gICAgICAgIGV4cGVjdGVkQXJnOiAnQDAwJyxcbiAgICAgIH0sXG4gICAgICB7IGlkOiAnbDVfMTInLCBvcDogJ0hBTFQnLCBobExpbmU6IDMsIGxvY2tlZDogdHJ1ZSB9LFxuICAgIF0sXG4gICAgdHJheTogW1xuICAgICAge1xuICAgICAgICBpZDogJ3Q1X2xvYWRiJyxcbiAgICAgICAgb3A6ICdMT0FEX0InLFxuICAgICAgICBhcmc6ICdbd2VpZ2h0XScsXG4gICAgICAgIGxhYmVsOiAnTE9BRF9CIFt3ZWlnaHRdJyxcbiAgICAgICAgaGludDogJ0xvYWRzIGNyYXRlIFt3ZWlnaHRdIGludG8gUkVHIEIgYmVmb3JlIEFERCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Q1X2p6ZXJvJyxcbiAgICAgICAgb3A6ICdKVU1QX1pFUk8nLFxuICAgICAgICBhcmc6ICdAMTInLFxuICAgICAgICBsYWJlbDogJ0pVTVBfWkVSTyBAMTInLFxuICAgICAgICBoaW50OiAnRXhpdHMgbG9vcCB0byBIQUxUIHdoZW4gY291bnRlciBbY10gaGl0cyAwJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDVfanVtcDAnLFxuICAgICAgICBvcDogJ0pVTVAnLFxuICAgICAgICBhcmc6ICdAMDAnLFxuICAgICAgICBsYWJlbDogJ0pVTVAgQDAwJyxcbiAgICAgICAgaGludDogJ1JlcGVhdHMgbG9vcCBmcm9tIExpbmUgMDAgZm9yIHRoZSBuZXh0IGNyYXRlJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDVfanVtcF9iYWQnLFxuICAgICAgICBvcDogJ0pVTVAnLFxuICAgICAgICBhcmc6ICdAMDUnLFxuICAgICAgICBsYWJlbDogJ0pVTVAgQDA1JyxcbiAgICAgICAgaGludDogJ1NraXBzIGFkZGluZyB3ZWlnaHRcdTIwMTR3cm9uZyBsb29wIHRhcmdldCEnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHRlc3RzOiBbXG4gICAgICB7XG4gICAgICAgIG5hbWU6ICcyIENyYXRlcyAoNWtnIFx1MDBENyAyID0gMTBrZyknLFxuICAgICAgICBpbml0aWFsTWVtb3J5OiB7IGM6IDIsIHRvdGFsOiAwLCB3ZWlnaHQ6IDUgfSxcbiAgICAgICAgZXhwZWN0ZWRNZW1vcnk6IHsgYzogMCwgdG90YWw6IDEwIH0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgd2l6YXJkOiBbXG4gICAgICB7XG4gICAgICAgIGJhZGdlOiAnRklOQUwgQ0hBTExFTkdFJyxcbiAgICAgICAgdGl0bGU6ICdDb21waWxlciBPcHRpbWl6YXRpb24gaW4gTG9vcHMhJyxcbiAgICAgICAgYm9keTogJ0luc2lkZSBhIGxvb3AsIGV2ZXJ5IHJlZHVuZGFudCBMT0FEX0Egd2FzdGVzIG1lbW9yeSBmZXRjaGVzIG9uIEVWRVJZIFNJTkdMRSBQQVNTISBDYXRjaCB0aGUgdW5pbml0aWFsaXplZCBidWcsIGJ1aWxkIHRoZSBsb29wLCB0aGVuIHdhdGNoIFx1MjZBMSBPcHRpbWl6ZSEgZWxpbWluYXRlIDQgcmVkdW5kYW50IG1lbW9yeSBmZXRjaGVzIGFuZCBzbGFzaCB5b3VyIGN5Y2xlIGNvdW50LicsXG4gICAgICAgIGFuYWxvZ3k6XG4gICAgICAgICAgJ1JlYWwgY29tcGlsZXJzIGxpa2UgR0NDLCBDbGFuZywgYW5kIFY4IHBlcmZvcm0gdGhpcyBleGFjdCBcIlJlZHVuZGFudCBMb2FkIEVsaW1pbmF0aW9uXCIgcGFzcyBtaWxsaW9ucyBvZiB0aW1lcyBhIGRheSEnLFxuICAgICAgICB2b2NhYlRlcm06ICdPcHRpbWl6YXRpb24nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3N5bnRheF90b19zaWxpY29uX211dGUnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBpbml0QW5kVW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9zaWxpY29uLm1wMycsXG4gICAgICAgIHNuYXA6ICdhc3NldHMvYXVkaW8vc25hcC53YXYnLFxuICAgICAgICBjb2luOiAnYXNzZXRzL2F1ZGlvL2NvaW5fY2hpbWUud2F2JyxcbiAgICAgICAgb3B0aW1pemU6ICdhc3NldHMvYXVkaW8vb3B0aW1pemVfd2hvb3NoLndhdicsXG4gICAgICAgIHRpbWVvdXQ6ICdhc3NldHMvYXVkaW8vdGltZW91dF9idXp6LndhdicsXG4gICAgICAgIHRpY2s6ICdhc3NldHMvYXVkaW8vc3RlcF90aWNrLndhdicsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL2NsaWNrLndhdicsXG4gICAgICAgIHZpY3Rvcnk6ICdhc3NldHMvYXVkaW8vdmljdG9yeS53YXYnLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yNiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlTbmFwKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc25hcCcsIHsgdm9sdW1lOiAwLjcsIGppdHRlcjogMC4wNSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q29pbigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NvaW4nLCB7IHZvbHVtZTogMC44IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlPcHRpbWl6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ29wdGltaXplJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVRpbWVvdXQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0aW1lb3V0JywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVRpY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0aWNrJywgeyB2b2x1bWU6IDAuNDUsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlWaWN0b3J5KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndmljdG9yeScsIHsgdm9sdW1lOiAwLjggfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgIi8qKlxuICogTGl2ZSAyRCBDYW52YXMgYmFja2Ryb3AgKyBkeW5hbWljIFNwbGl0LVBhbmUgVmlzdWFsIEZsb3cgV2lyZSByZW5kZXJlci5cbiAqIERyYXdzIHRoZSBibHVlcHJpbnQgUENCIGdyaWQsIGFtYmllbnQgc2lnbmFsIHB1bHNlcywgZ2xvd2luZyBiZXppZXIgYXJyb3dzXG4gKiBjb25uZWN0aW5nIEhpZ2gtTGV2ZWwgY29kZSBsaW5lcyB0byBBc3NlbWJseSBqdW1wLWJsb2NrcywgYW5kIGNlbGVicmF0aW9uIHNwYXJrcy5cbiAqL1xuXG5pbnRlcmZhY2UgU3Bhcmsge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEJnUHVsc2Uge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgZGlyOiAnaCcgfCAndic7XG4gIHNwZWVkOiBudW1iZXI7XG4gIGxlbjogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEJyaWRnZVdpcmUge1xuICBobExpbmU6IG51bWJlcjtcbiAgYXNtSW5kZXg6IG51bWJlcjtcbiAgYWN0aXZlOiBib29sZWFuO1xuICBlbGltaW5hdGVkOiBib29sZWFuO1xuICBpc0J1ZzogYm9vbGVhbjtcbiAgZmFtaWx5OiAnbWVtJyB8ICdhbHUnIHwgJ2JyYW5jaCcgfCAnY3RybCcgfCAnZW1wdHknO1xufVxuXG5leHBvcnQgY2xhc3MgQ2lyY3VpdENhbnZhcyB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1tdID0gW107XG4gIHByaXZhdGUgYmdQdWxzZXM6IEJnUHVsc2VbXSA9IFtdO1xuICBwcml2YXRlIHdpcmVzOiBCcmlkZ2VXaXJlW10gPSBbXTtcbiAgcHJpdmF0ZSBhY3RpdmVIbExpbmU6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGFjdGl2ZUFzbUluZGV4OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBvblJlc2l6ZUJvdW5kOiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCcyRCBjb250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICB0aGlzLm9uUmVzaXplQm91bmQgPSAoKSA9PiB0aGlzLnJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gICAgdGhpcy5pbml0QmdQdWxzZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdEJnUHVsc2VzKCk6IHZvaWQge1xuICAgIHRoaXMuYmdQdWxzZXMgPSBbXTtcbiAgICBjb25zdCBjb2xvcnMgPSBbJyMzOGJkZjgnLCAnIzM0ZDM5OScsICcjZjU5ZTBiJywgJyNhNzhiZmEnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE2OyBpKyspIHtcbiAgICAgIHRoaXMuYmdQdWxzZXMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCkgKiB0aGlzLndpZHRoLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpICogdGhpcy5oZWlnaHQsXG4gICAgICAgIGRpcjogaSAlIDIgPT09IDAgPyAnaCcgOiAndicsXG4gICAgICAgIHNwZWVkOiAzNSArIE1hdGgucmFuZG9tKCkgKiA1NSxcbiAgICAgICAgbGVuOiA0NSArIE1hdGgucmFuZG9tKCkgKiA2NSxcbiAgICAgICAgY29sb3I6IGNvbG9yc1tpICUgY29sb3JzLmxlbmd0aF0sXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIHRoaXMuaGVpZ2h0ID0gd2luZG93LmlubmVySGVpZ2h0O1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5mbG9vcih0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt0aGlzLndpZHRofXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKHRoaXMuZHByLCAwLCAwLCB0aGlzLmRwciwgMCwgMCk7XG4gIH1cblxuICBwdWJsaWMgc2V0V2lyZXMoXG4gICAgd2lyZXM6IEJyaWRnZVdpcmVbXSxcbiAgICBhY3RpdmVIbExpbmU6IG51bWJlciB8IG51bGwsXG4gICAgYWN0aXZlQXNtSW5kZXg6IG51bWJlciB8IG51bGwsXG4gICk6IHZvaWQge1xuICAgIHRoaXMud2lyZXMgPSB3aXJlcztcbiAgICB0aGlzLmFjdGl2ZUhsTGluZSA9IGFjdGl2ZUhsTGluZTtcbiAgICB0aGlzLmFjdGl2ZUFzbUluZGV4ID0gYWN0aXZlQXNtSW5kZXg7XG4gIH1cblxuICBwdWJsaWMgc3Bhd25CdXJzdCh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3IgPSAnIzM0ZDM5OScsIGNvdW50ID0gMjIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMzU7XG4gICAgICBjb25zdCBzcGVlZCA9IDcwICsgTWF0aC5yYW5kb20oKSAqIDE4MDtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDMwLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuNCxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAzLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWluKGR0LCAwLjA1KTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZDtcblxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLmJnUHVsc2VzKSB7XG4gICAgICBpZiAocC5kaXIgPT09ICdoJykge1xuICAgICAgICBwLnggKz0gcC5zcGVlZCAqIGNsYW1wZWQ7XG4gICAgICAgIGlmIChwLnggPiB0aGlzLndpZHRoICsgcC5sZW4pIHtcbiAgICAgICAgICBwLnggPSAtcC5sZW47XG4gICAgICAgICAgcC55ID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogKHRoaXMuaGVpZ2h0IC8gNDApKSAqIDQwO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBwLnkgKz0gcC5zcGVlZCAqIGNsYW1wZWQ7XG4gICAgICAgIGlmIChwLnkgPiB0aGlzLmhlaWdodCArIHAubGVuKSB7XG4gICAgICAgICAgcC55ID0gLXAubGVuO1xuICAgICAgICAgIHAueCA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqICh0aGlzLndpZHRoIC8gNDApKSAqIDQwO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBzLmxpZmUgKz0gY2xhbXBlZDtcbiAgICAgIHMueCArPSBzLnZ4ICogY2xhbXBlZDtcbiAgICAgIHMueSArPSBzLnZ5ICogY2xhbXBlZDtcbiAgICAgIHMudnkgKz0gMjYwICogY2xhbXBlZDtcbiAgICAgIGlmIChzLmxpZmUgPj0gcy5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gMS4gQmx1ZXByaW50IC8gU2lsaWNvbiBQQ0IgZ3JpZCBiYWNrZ3JvdW5kXG4gICAgY29uc3QgZ3JpZCA9IDQwO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4wNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPD0gdGhpcy53aWR0aDsgeCArPSBncmlkKSB7XG4gICAgICBjdHgubW92ZVRvKHggKyAwLjUsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgMC41LCB0aGlzLmhlaWdodCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSAwOyB5IDw9IHRoaXMuaGVpZ2h0OyB5ICs9IGdyaWQpIHtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSArIDAuNSk7XG4gICAgICBjdHgubGluZVRvKHRoaXMud2lkdGgsIHkgKyAwLjUpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBTdWJ0bGUgUENCIHZpYSBkb3RzIGF0IGludGVyc2VjdGlvbnNcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjExKSc7XG4gICAgZm9yIChsZXQgeCA9IGdyaWQ7IHggPCB0aGlzLndpZHRoOyB4ICs9IGdyaWQgKiAzKSB7XG4gICAgICBmb3IgKGxldCB5ID0gZ3JpZDsgeSA8IHRoaXMuaGVpZ2h0OyB5ICs9IGdyaWQgKiAzKSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyh4LCB5LCAxLjgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBBbWJpZW50IGNpcmN1aXQgc2lnbmFsIHB1bHNlcyBhbG9uZyBncmlkIGxpbmVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuYmdQdWxzZXMpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjIyO1xuICAgICAgY29uc3QgZ3JhZCA9XG4gICAgICAgIHAuZGlyID09PSAnaCdcbiAgICAgICAgICA/IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChwLnggLSBwLmxlbiwgcC55LCBwLngsIHAueSlcbiAgICAgICAgICA6IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChwLngsIHAueSAtIHAubGVuLCBwLngsIHAueSk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg1NiwxODksMjQ4LDApJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCBwLmNvbG9yKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGdyYWQ7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGlmIChwLmRpciA9PT0gJ2gnKSB7XG4gICAgICAgIGN0eC5tb3ZlVG8ocC54IC0gcC5sZW4sIHAueSArIDAuNSk7XG4gICAgICAgIGN0eC5saW5lVG8ocC54LCBwLnkgKyAwLjUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4Lm1vdmVUbyhwLnggKyAwLjUsIHAueSAtIHAubGVuKTtcbiAgICAgICAgY3R4LmxpbmVUbyhwLnggKyAwLjUsIHAueSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDMuIFNwbGl0LXBhbmUgYnJpZGdlIHZpc3VhbCBmbG93IGFycm93cyAob25seSB3aGVuIHBhbmVzIGFyZSBzaWRlLWJ5LXNpZGUpXG4gICAgdGhpcy5yZW5kZXJCcmlkZ2VXaXJlcyhjdHgpO1xuXG4gICAgLy8gNC4gQ2VsZWJyYXRpb24gc3BhcmtzXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3BhcmtzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBzLmxpZmUgLyBzLm1heExpZmUpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHMuY29sb3I7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHMueCwgcy55LCBzLnNpemUgKiBhbHBoYSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCcmlkZ2VXaXJlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGlmICh0aGlzLndpcmVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IGhsUGFuZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYW5lLWhsJyk7XG4gICAgY29uc3QgYXNtUGFuZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYW5lLWFzbScpO1xuICAgIGlmICghaGxQYW5lIHx8ICFhc21QYW5lKSByZXR1cm47XG5cbiAgICBjb25zdCBobFBhbmVSZWN0ID0gaGxQYW5lLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IGFzbVBhbmVSZWN0ID0gYXNtUGFuZS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAvLyBPbmx5IGRyYXcgaG9yaXpvbnRhbCBjcm9zcy1wYW5lIHdpcmVzIHdoZW4gcGFuZXMgYXJlIHNpZGUgYnkgc2lkZVxuICAgIGlmIChhc21QYW5lUmVjdC5sZWZ0IDwgaGxQYW5lUmVjdC5yaWdodCAtIDgpIHJldHVybjtcblxuICAgIGNvbnN0IGZhbWlseUNvbG9yOiBSZWNvcmQ8QnJpZGdlV2lyZVsnZmFtaWx5J10sIHN0cmluZz4gPSB7XG4gICAgICBtZW06ICcjMzhiZGY4JyxcbiAgICAgIGFsdTogJyNmNTllMGInLFxuICAgICAgYnJhbmNoOiAnI2Y0NzJiNicsXG4gICAgICBjdHJsOiAnIzM0ZDM5OScsXG4gICAgICBlbXB0eTogJyM2NDc0OGInLFxuICAgIH07XG5cbiAgICBmb3IgKGNvbnN0IHcgb2YgdGhpcy53aXJlcykge1xuICAgICAgY29uc3QgaGxFbCA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGAuaGwtbGluZVtkYXRhLWhsPVwiJHt3LmhsTGluZX1cIl1gKTtcbiAgICAgIGNvbnN0IGFzbUVsID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oYC5hc20tcm93W2RhdGEtaWR4PVwiJHt3LmFzbUluZGV4fVwiXWApO1xuICAgICAgaWYgKCFobEVsIHx8ICFhc21FbCkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IHIxID0gaGxFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IHIyID0gYXNtRWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG5cbiAgICAgIC8vIENsaXAgd2lyZXMgd2hvc2UgZW5kcG9pbnRzIHNjcm9sbGVkIG91dHNpZGUgdGhlaXIgcGFuZSBjb250YWluZXJzXG4gICAgICBpZiAocjEuYm90dG9tIDwgaGxQYW5lUmVjdC50b3AgfHwgcjEudG9wID4gaGxQYW5lUmVjdC5ib3R0b20pIGNvbnRpbnVlO1xuICAgICAgaWYgKHIyLmJvdHRvbSA8IGFzbVBhbmVSZWN0LnRvcCB8fCByMi50b3AgPiBhc21QYW5lUmVjdC5ib3R0b20pIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCB4MSA9IGhsUGFuZVJlY3QucmlnaHQgLSAyO1xuICAgICAgY29uc3QgeTEgPSByMS50b3AgKyByMS5oZWlnaHQgKiAwLjU7XG4gICAgICBjb25zdCB4MiA9IGFzbVBhbmVSZWN0LmxlZnQgKyAyO1xuICAgICAgY29uc3QgeTIgPSByMi50b3AgKyByMi5oZWlnaHQgKiAwLjU7XG4gICAgICBjb25zdCBtaWRYID0gKHgxICsgeDIpICogMC41O1xuXG4gICAgICBjb25zdCBpc0hpZ2hsaWdodGVkID1cbiAgICAgICAgdy5hY3RpdmUgfHxcbiAgICAgICAgKHRoaXMuYWN0aXZlSGxMaW5lICE9PSBudWxsICYmIHcuaGxMaW5lID09PSB0aGlzLmFjdGl2ZUhsTGluZSkgfHxcbiAgICAgICAgKHRoaXMuYWN0aXZlQXNtSW5kZXggIT09IG51bGwgJiYgdy5hc21JbmRleCA9PT0gdGhpcy5hY3RpdmVBc21JbmRleCk7XG5cbiAgICAgIGNvbnN0IHN0cm9rZSA9IHcuaXNCdWdcbiAgICAgICAgPyAnI2VmNDQ0NCdcbiAgICAgICAgOiB3LmVsaW1pbmF0ZWRcbiAgICAgICAgICA/ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC4yNSknXG4gICAgICAgICAgOiBmYW1pbHlDb2xvclt3LmZhbWlseV07XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgxLCB5MSk7XG4gICAgICBjdHguYmV6aWVyQ3VydmVUbyhtaWRYLCB5MSwgbWlkWCwgeTIsIHgyLCB5Mik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdHJva2U7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNIaWdobGlnaHRlZCA/IDIuNiA6IDEuNDtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHcuZWxpbWluYXRlZCA/IDAuMjggOiBpc0hpZ2hsaWdodGVkID8gMC45MiA6IDAuMjg7XG4gICAgICBpZiAody5lbGltaW5hdGVkKSB7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNV0pO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBBbmltYXRlZCBkYXRhIHB1bHNlIGRvdCBhbG9uZyBoaWdobGlnaHRlZC9hY3RpdmUgd2lyZXNcbiAgICAgIGlmIChpc0hpZ2hsaWdodGVkICYmICF3LmVsaW1pbmF0ZWQpIHtcbiAgICAgICAgY29uc3QgdCA9ICh0aGlzLnRpbWUgKiAxLjQgKyB3LmFzbUluZGV4ICogMC4xNykgJSAxO1xuICAgICAgICBjb25zdCB1ID0gMSAtIHQ7XG4gICAgICAgIGNvbnN0IHB4ID1cbiAgICAgICAgICB1ICogdSAqIHUgKiB4MSArXG4gICAgICAgICAgMyAqIHUgKiB1ICogdCAqIG1pZFggK1xuICAgICAgICAgIDMgKiB1ICogdCAqIHQgKiBtaWRYICtcbiAgICAgICAgICB0ICogdCAqIHQgKiB4MjtcbiAgICAgICAgY29uc3QgcHkgPVxuICAgICAgICAgIHUgKiB1ICogdSAqIHkxICtcbiAgICAgICAgICAzICogdSAqIHUgKiB0ICogeTEgK1xuICAgICAgICAgIDMgKiB1ICogdCAqIHQgKiB5MiArXG4gICAgICAgICAgdCAqIHQgKiB0ICogeTI7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9IHN0cm9rZTtcbiAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHB4LCBweSwgMy42LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDcHVTdGF0ZSwgSW5zdHJ1Y3Rpb24sIExldmVsRGVmLCBPcGNvZGUsIFRyYXlCbG9jayB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBSZXNvbHZlZEluc3RydWN0aW9uIHtcbiAgaW5kZXg6IG51bWJlcjtcbiAgZGVmOiBJbnN0cnVjdGlvbjtcbiAgb3A6IE9wY29kZSB8IG51bGw7XG4gIGFyZz86IHN0cmluZztcbiAgaXNIaWRkZW5TbG90OiBib29sZWFuO1xuICBpc0VsaW1pbmF0ZWQ6IGJvb2xlYW47XG4gIGlzRW1wdHlTbG90OiBib29sZWFuO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0T3Bjb2RlRmFtaWx5KG9wOiBPcGNvZGUgfCBudWxsKTogJ21lbScgfCAnYWx1JyB8ICdicmFuY2gnIHwgJ2N0cmwnIHwgJ2VtcHR5JyB7XG4gIGlmICghb3ApIHJldHVybiAnZW1wdHknO1xuICBpZiAob3AgPT09ICdMT0FEX0EnIHx8IG9wID09PSAnTE9BRF9CJyB8fCBvcCA9PT0gJ1NUT1JFJykgcmV0dXJuICdtZW0nO1xuICBpZiAob3AgPT09ICdBREQnIHx8IG9wID09PSAnU1VCJykgcmV0dXJuICdhbHUnO1xuICBpZiAob3AgPT09ICdKVU1QJyB8fCBvcCA9PT0gJ0pVTVBfTkVHJyB8fCBvcCA9PT0gJ0pVTVBfWkVSTycpIHJldHVybiAnYnJhbmNoJztcbiAgcmV0dXJuICdjdHJsJztcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJlc29sdmVQcm9ncmFtKFxuICBsZXZlbDogTGV2ZWxEZWYsXG4gIHBsYWNlZEJsb2NrczogUmVjb3JkPHN0cmluZywgVHJheUJsb2NrIHwgbnVsbD4sXG4gIGNhdWdodEJ1Z3M6IFNldDxzdHJpbmc+LFxuICBvcHRpbWl6ZWQ6IGJvb2xlYW4sXG4pOiBSZXNvbHZlZEluc3RydWN0aW9uW10ge1xuICByZXR1cm4gbGV2ZWwuaW5zdHJ1Y3Rpb25zLm1hcCgoaW5zdCwgaW5kZXgpID0+IHtcbiAgICBjb25zdCBpc0hpZGRlblNsb3QgPSBCb29sZWFuKGluc3QuaGlkZGVuVW50aWxCdWdDYXVnaHQgJiYgaW5zdC5idWdJZCAmJiAhY2F1Z2h0QnVncy5oYXMoaW5zdC5idWdJZCkpO1xuICAgIGNvbnN0IGlzRWxpbWluYXRlZCA9IEJvb2xlYW4ob3B0aW1pemVkICYmIGluc3QucmVkdW5kYW50KTtcblxuICAgIGlmIChpc0hpZGRlblNsb3QpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIGluZGV4LFxuICAgICAgICBkZWY6IGluc3QsXG4gICAgICAgIG9wOiBudWxsLFxuICAgICAgICBhcmc6IHVuZGVmaW5lZCxcbiAgICAgICAgaXNIaWRkZW5TbG90OiB0cnVlLFxuICAgICAgICBpc0VsaW1pbmF0ZWQ6IGZhbHNlLFxuICAgICAgICBpc0VtcHR5U2xvdDogZmFsc2UsXG4gICAgICB9O1xuICAgIH1cblxuICAgIGlmIChpbnN0LmlzU2xvdCAmJiBpbnN0LnNsb3RJZCkge1xuICAgICAgY29uc3QgcGxhY2VkID0gcGxhY2VkQmxvY2tzW2luc3Quc2xvdElkXSA/PyBudWxsO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgaW5kZXgsXG4gICAgICAgIGRlZjogaW5zdCxcbiAgICAgICAgb3A6IHBsYWNlZCA/IHBsYWNlZC5vcCA6IG51bGwsXG4gICAgICAgIGFyZzogcGxhY2VkID8gcGxhY2VkLmFyZyA6IHVuZGVmaW5lZCxcbiAgICAgICAgaXNIaWRkZW5TbG90OiBmYWxzZSxcbiAgICAgICAgaXNFbGltaW5hdGVkLFxuICAgICAgICBpc0VtcHR5U2xvdDogIXBsYWNlZCxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIGluZGV4LFxuICAgICAgZGVmOiBpbnN0LFxuICAgICAgb3A6IGluc3Qub3AsXG4gICAgICBhcmc6IGluc3QuYXJnLFxuICAgICAgaXNIaWRkZW5TbG90OiBmYWxzZSxcbiAgICAgIGlzRWxpbWluYXRlZCxcbiAgICAgIGlzRW1wdHlTbG90OiBmYWxzZSxcbiAgICB9O1xuICB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUluaXRpYWxDcHVTdGF0ZShpbml0aWFsTWVtb3J5OiBSZWNvcmQ8c3RyaW5nLCBudW1iZXI+KTogQ3B1U3RhdGUge1xuICByZXR1cm4ge1xuICAgIHJlZ0E6IG51bGwsXG4gICAgcmVnQjogbnVsbCxcbiAgICBwYzogMCxcbiAgICBmbGFnWmVybzogZmFsc2UsXG4gICAgZmxhZ05lZzogZmFsc2UsXG4gICAgbWVtb3J5OiB7IC4uLmluaXRpYWxNZW1vcnkgfSxcbiAgICBjeWNsZXM6IDAsXG4gICAgZmV0Y2hlczogMCxcbiAgICBzdGVwczogMCxcbiAgICBzdGF0dXM6ICdpZGxlJyxcbiAgICBsYXN0VG91Y2hlZFJlZzogbnVsbCxcbiAgICBsYXN0VG91Y2hlZE1lbTogbnVsbCxcbiAgfTtcbn1cblxuZnVuY3Rpb24gcGFyc2VWYWx1ZShcbiAgYXJnOiBzdHJpbmcgfCB1bmRlZmluZWQsXG4gIG1lbW9yeTogUmVjb3JkPHN0cmluZywgbnVtYmVyPixcbik6IHsgdmFsdWU6IG51bWJlcjsgaXNNZW06IGJvb2xlYW47IG1lbUtleT86IHN0cmluZyB9IHwgbnVsbCB7XG4gIGlmICghYXJnKSByZXR1cm4gbnVsbDtcbiAgaWYgKGFyZy5zdGFydHNXaXRoKCcjJykpIHtcbiAgICBjb25zdCBuID0gTnVtYmVyKGFyZy5zbGljZSgxKSk7XG4gICAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZShuKSA/IHsgdmFsdWU6IG4sIGlzTWVtOiBmYWxzZSB9IDogbnVsbDtcbiAgfVxuICBpZiAoYXJnLnN0YXJ0c1dpdGgoJ1snKSAmJiBhcmcuZW5kc1dpdGgoJ10nKSkge1xuICAgIGNvbnN0IGtleSA9IGFyZy5zbGljZSgxLCAtMSk7XG4gICAgY29uc3QgdmFsID0gbWVtb3J5W2tleV0gPz8gMDtcbiAgICByZXR1cm4geyB2YWx1ZTogdmFsLCBpc01lbTogdHJ1ZSwgbWVtS2V5OiBrZXkgfTtcbiAgfVxuICByZXR1cm4gbnVsbDtcbn1cblxuZnVuY3Rpb24gcGFyc2VUYXJnZXQoYXJnOiBzdHJpbmcgfCB1bmRlZmluZWQpOiBudW1iZXIgfCBudWxsIHtcbiAgaWYgKCFhcmcgfHwgIWFyZy5zdGFydHNXaXRoKCdAJykpIHJldHVybiBudWxsO1xuICBjb25zdCBuID0gTnVtYmVyKGFyZy5zbGljZSgxKSk7XG4gIHJldHVybiBOdW1iZXIuaXNJbnRlZ2VyKG4pID8gbiA6IG51bGw7XG59XG5cbi8qKlxuICogQWR2YW5jZXMgdGhlIENQVSBieSBvbmUgdmlzaWJsZSBpbnN0cnVjdGlvbiBzdGVwIChza2lwcGluZyBoaWRkZW4vZWxpbWluYXRlZCBsaW5lcykuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzdGVwQ3B1KFxuICBzdGF0ZTogQ3B1U3RhdGUsXG4gIHByb2dyYW06IFJlc29sdmVkSW5zdHJ1Y3Rpb25bXSxcbiAgbWF4U3RlcHM6IG51bWJlcixcbiAgdmlzaXRlZENvdW50cz86IE1hcDxudW1iZXIsIG51bWJlcj4sXG4pOiBDcHVTdGF0ZSB7XG4gIGlmIChzdGF0ZS5zdGF0dXMgPT09ICdoYWx0ZWQnIHx8IHN0YXRlLnN0YXR1cyA9PT0gJ2Vycm9yJyB8fCBzdGF0ZS5zdGF0dXMgPT09ICd0aW1lb3V0Jykge1xuICAgIHJldHVybiBzdGF0ZTtcbiAgfVxuXG4gIGNvbnN0IG5leHQ6IENwdVN0YXRlID0ge1xuICAgIC4uLnN0YXRlLFxuICAgIG1lbW9yeTogeyAuLi5zdGF0ZS5tZW1vcnkgfSxcbiAgICBzdGF0dXM6ICdydW5uaW5nJyxcbiAgICBsYXN0VG91Y2hlZFJlZzogbnVsbCxcbiAgICBsYXN0VG91Y2hlZE1lbTogbnVsbCxcbiAgfTtcblxuICAvLyBTa2lwIGhpZGRlbiBvciBjb21waWxlci1lbGltaW5hdGVkIGxpbmVzIGF0IDAgY3ljbGUgY29zdFxuICBsZXQgZ3VhcmQgPSAwO1xuICB3aGlsZSAoXG4gICAgbmV4dC5wYyA+PSAwICYmXG4gICAgbmV4dC5wYyA8IHByb2dyYW0ubGVuZ3RoICYmXG4gICAgKHByb2dyYW1bbmV4dC5wY10uaXNIaWRkZW5TbG90IHx8IHByb2dyYW1bbmV4dC5wY10uaXNFbGltaW5hdGVkKSAmJlxuICAgIGd1YXJkIDwgcHJvZ3JhbS5sZW5ndGggKyAyXG4gICkge1xuICAgIG5leHQucGMgKz0gMTtcbiAgICBndWFyZCArPSAxO1xuICB9XG5cbiAgaWYgKG5leHQucGMgPCAwIHx8IG5leHQucGMgPj0gcHJvZ3JhbS5sZW5ndGgpIHtcbiAgICBuZXh0LnN0YXR1cyA9ICdoYWx0ZWQnO1xuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgaWYgKG5leHQuc3RlcHMgPj0gbWF4U3RlcHMpIHtcbiAgICBuZXh0LnN0YXR1cyA9ICd0aW1lb3V0JztcbiAgICBjb25zdCBob3RMaW5lczogbnVtYmVyW10gPSBbXTtcbiAgICBpZiAodmlzaXRlZENvdW50cykge1xuICAgICAgdmlzaXRlZENvdW50cy5mb3JFYWNoKChjb3VudCwgbGluZSkgPT4ge1xuICAgICAgICBpZiAoY291bnQgPj0gMykgaG90TGluZXMucHVzaChsaW5lKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgICBuZXh0Lmxvb3BMaW5lcyA9IGhvdExpbmVzLmxlbmd0aCA+IDAgPyBob3RMaW5lcyA6IFtuZXh0LnBjXTtcbiAgICBuZXh0LmVycm9yTGluZSA9IG5leHQucGM7XG4gICAgbmV4dC5lcnJvck1lc3NhZ2UgPVxuICAgICAgJ0luZmluaXRlIExvb3AgVGltZW91dCEgRXhlY3V0aW9uIGZyb3plIHNhZmVseSBhZnRlciAnICtcbiAgICAgIG1heFN0ZXBzICtcbiAgICAgICcgc3RlcHMgYmVjYXVzZSB0aGUganVtcC1ibG9jayBrZXB0IHJlcGVhdGluZyB3aXRob3V0IHJlYWNoaW5nIEhBTFQuJztcbiAgICByZXR1cm4gbmV4dDtcbiAgfVxuXG4gIGNvbnN0IGluc3RyID0gcHJvZ3JhbVtuZXh0LnBjXTtcbiAgaWYgKHZpc2l0ZWRDb3VudHMpIHtcbiAgICB2aXNpdGVkQ291bnRzLnNldChuZXh0LnBjLCAodmlzaXRlZENvdW50cy5nZXQobmV4dC5wYykgPz8gMCkgKyAxKTtcbiAgfVxuXG4gIGlmIChpbnN0ci5pc0VtcHR5U2xvdCB8fCAhaW5zdHIub3ApIHtcbiAgICBuZXh0LnN0YXR1cyA9ICdlcnJvcic7XG4gICAgbmV4dC5lcnJvckxpbmUgPSBuZXh0LnBjO1xuICAgIG5leHQuZXJyb3JNZXNzYWdlID0gYExpbmUgJHtTdHJpbmcobmV4dC5wYykucGFkU3RhcnQoMiwgJzAnKX0gaXMgYW4gZW1wdHkgYnJpZGdlIHNsb3QhIERyYWcgb3IgdGFwIGFuIG9wY29kZSBibG9jayBpbnRvIGl0IGZpcnN0LmA7XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBuZXh0LnN0ZXBzICs9IDE7XG5cbiAgc3dpdGNoIChpbnN0ci5vcCkge1xuICAgIGNhc2UgJ0xPQURfQSc6IHtcbiAgICAgIGNvbnN0IHBhcnNlZCA9IHBhcnNlVmFsdWUoaW5zdHIuYXJnLCBuZXh0Lm1lbW9yeSk7XG4gICAgICBpZiAoIXBhcnNlZCkge1xuICAgICAgICBuZXh0LnN0YXR1cyA9ICdlcnJvcic7XG4gICAgICAgIG5leHQuZXJyb3JMaW5lID0gbmV4dC5wYztcbiAgICAgICAgbmV4dC5lcnJvck1lc3NhZ2UgPSBgSW52YWxpZCBMT0FEX0Egb3BlcmFuZDogJHtpbnN0ci5hcmcgPz8gJ25vbmUnfWA7XG4gICAgICAgIHJldHVybiBuZXh0O1xuICAgICAgfVxuICAgICAgbmV4dC5yZWdBID0gcGFyc2VkLnZhbHVlO1xuICAgICAgbmV4dC5jeWNsZXMgKz0gcGFyc2VkLmlzTWVtID8gMiA6IDE7XG4gICAgICBpZiAocGFyc2VkLmlzTWVtKSB7XG4gICAgICAgIG5leHQuZmV0Y2hlcyArPSAxO1xuICAgICAgICBuZXh0Lmxhc3RUb3VjaGVkTWVtID0gcGFyc2VkLm1lbUtleSA/PyBudWxsO1xuICAgICAgfVxuICAgICAgbmV4dC5sYXN0VG91Y2hlZFJlZyA9ICdBJztcbiAgICAgIG5leHQucGMgKz0gMTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ0xPQURfQic6IHtcbiAgICAgIGNvbnN0IHBhcnNlZCA9IHBhcnNlVmFsdWUoaW5zdHIuYXJnLCBuZXh0Lm1lbW9yeSk7XG4gICAgICBpZiAoIXBhcnNlZCkge1xuICAgICAgICBuZXh0LnN0YXR1cyA9ICdlcnJvcic7XG4gICAgICAgIG5leHQuZXJyb3JMaW5lID0gbmV4dC5wYztcbiAgICAgICAgbmV4dC5lcnJvck1lc3NhZ2UgPSBgSW52YWxpZCBMT0FEX0Igb3BlcmFuZDogJHtpbnN0ci5hcmcgPz8gJ25vbmUnfWA7XG4gICAgICAgIHJldHVybiBuZXh0O1xuICAgICAgfVxuICAgICAgbmV4dC5yZWdCID0gcGFyc2VkLnZhbHVlO1xuICAgICAgbmV4dC5jeWNsZXMgKz0gcGFyc2VkLmlzTWVtID8gMiA6IDE7XG4gICAgICBpZiAocGFyc2VkLmlzTWVtKSB7XG4gICAgICAgIG5leHQuZmV0Y2hlcyArPSAxO1xuICAgICAgICBuZXh0Lmxhc3RUb3VjaGVkTWVtID0gcGFyc2VkLm1lbUtleSA/PyBudWxsO1xuICAgICAgfVxuICAgICAgbmV4dC5sYXN0VG91Y2hlZFJlZyA9ICdCJztcbiAgICAgIG5leHQucGMgKz0gMTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ0FERCc6XG4gICAgY2FzZSAnU1VCJzoge1xuICAgICAgaWYgKG5leHQucmVnQSA9PT0gbnVsbCB8fCBuZXh0LnJlZ0IgPT09IG51bGwpIHtcbiAgICAgICAgY29uc3QgbWlzc2luZyA9IG5leHQucmVnQSA9PT0gbnVsbCA/ICdSRUcgQScgOiAnUkVHIEInO1xuICAgICAgICBuZXh0LnN0YXR1cyA9ICdlcnJvcic7XG4gICAgICAgIG5leHQuZXJyb3JMaW5lID0gbmV4dC5wYztcbiAgICAgICAgbmV4dC5lcnJvck1lc3NhZ2UgPSBgVW5pbml0aWFsaXplZCBSZWdpc3RlciBCdWchIExpbmUgJHtTdHJpbmcobmV4dC5wYykucGFkU3RhcnQoMiwgJzAnKX0gKCR7aW5zdHIub3B9KSB0cmllZCB0byByZWFkICR7bWlzc2luZ30gYmVmb3JlIGl0IHdhcyBsb2FkZWQuIEZsYWcgdGhlIGJ1ZyB3aXRoIFx1RDgzRFx1REMxRSFgO1xuICAgICAgICByZXR1cm4gbmV4dDtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHJlcyA9IGluc3RyLm9wID09PSAnQUREJyA/IG5leHQucmVnQSArIG5leHQucmVnQiA6IG5leHQucmVnQSAtIG5leHQucmVnQjtcbiAgICAgIG5leHQucmVnQSA9IHJlcztcbiAgICAgIG5leHQuZmxhZ1plcm8gPSByZXMgPT09IDA7XG4gICAgICBuZXh0LmZsYWdOZWcgPSByZXMgPCAwO1xuICAgICAgbmV4dC5jeWNsZXMgKz0gMTtcbiAgICAgIG5leHQubGFzdFRvdWNoZWRSZWcgPSAnQSc7XG4gICAgICBuZXh0LnBjICs9IDE7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdTVE9SRSc6IHtcbiAgICAgIGlmIChuZXh0LnJlZ0EgPT09IG51bGwpIHtcbiAgICAgICAgbmV4dC5zdGF0dXMgPSAnZXJyb3InO1xuICAgICAgICBuZXh0LmVycm9yTGluZSA9IG5leHQucGM7XG4gICAgICAgIG5leHQuZXJyb3JNZXNzYWdlID0gYFVuaW5pdGlhbGl6ZWQgUmVnaXN0ZXIgQnVnISBTVE9SRSB0cmllZCB0byBzYXZlIFJFRyBBIGJlZm9yZSBhbnl0aGluZyB3YXMgbG9hZGVkIGludG8gUkVHIEEuYDtcbiAgICAgICAgcmV0dXJuIG5leHQ7XG4gICAgICB9XG4gICAgICBpZiAoIWluc3RyLmFyZyB8fCAhaW5zdHIuYXJnLnN0YXJ0c1dpdGgoJ1snKSB8fCAhaW5zdHIuYXJnLmVuZHNXaXRoKCddJykpIHtcbiAgICAgICAgbmV4dC5zdGF0dXMgPSAnZXJyb3InO1xuICAgICAgICBuZXh0LmVycm9yTGluZSA9IG5leHQucGM7XG4gICAgICAgIG5leHQuZXJyb3JNZXNzYWdlID0gYEludmFsaWQgU1RPUkUgdGFyZ2V0OiAke2luc3RyLmFyZyA/PyAnbm9uZSd9YDtcbiAgICAgICAgcmV0dXJuIG5leHQ7XG4gICAgICB9XG4gICAgICBjb25zdCBrZXkgPSBpbnN0ci5hcmcuc2xpY2UoMSwgLTEpO1xuICAgICAgbmV4dC5tZW1vcnlba2V5XSA9IG5leHQucmVnQTtcbiAgICAgIG5leHQuY3ljbGVzICs9IDI7XG4gICAgICBuZXh0LmZldGNoZXMgKz0gMTtcbiAgICAgIG5leHQubGFzdFRvdWNoZWRNZW0gPSBrZXk7XG4gICAgICBuZXh0LnBjICs9IDE7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdKVU1QJzoge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gcGFyc2VUYXJnZXQoaW5zdHIuYXJnKTtcbiAgICAgIGlmICh0YXJnZXQgPT09IG51bGwpIHtcbiAgICAgICAgbmV4dC5zdGF0dXMgPSAnZXJyb3InO1xuICAgICAgICBuZXh0LmVycm9yTGluZSA9IG5leHQucGM7XG4gICAgICAgIG5leHQuZXJyb3JNZXNzYWdlID0gYEludmFsaWQgSlVNUCB0YXJnZXQ6ICR7aW5zdHIuYXJnID8/ICdub25lJ31gO1xuICAgICAgICByZXR1cm4gbmV4dDtcbiAgICAgIH1cbiAgICAgIG5leHQuY3ljbGVzICs9IDE7XG4gICAgICBuZXh0LnBjID0gdGFyZ2V0O1xuICAgICAgbmV4dC5sYXN0VG91Y2hlZFJlZyA9ICdQQyc7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdKVU1QX05FRyc6IHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHBhcnNlVGFyZ2V0KGluc3RyLmFyZyk7XG4gICAgICBpZiAodGFyZ2V0ID09PSBudWxsKSB7XG4gICAgICAgIG5leHQuc3RhdHVzID0gJ2Vycm9yJztcbiAgICAgICAgbmV4dC5lcnJvckxpbmUgPSBuZXh0LnBjO1xuICAgICAgICBuZXh0LmVycm9yTWVzc2FnZSA9IGBJbnZhbGlkIEpVTVBfTkVHIHRhcmdldDogJHtpbnN0ci5hcmcgPz8gJ25vbmUnfWA7XG4gICAgICAgIHJldHVybiBuZXh0O1xuICAgICAgfVxuICAgICAgbmV4dC5jeWNsZXMgKz0gMTtcbiAgICAgIG5leHQucGMgPSBuZXh0LmZsYWdOZWcgPyB0YXJnZXQgOiBuZXh0LnBjICsgMTtcbiAgICAgIG5leHQubGFzdFRvdWNoZWRSZWcgPSAnUEMnO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnSlVNUF9aRVJPJzoge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gcGFyc2VUYXJnZXQoaW5zdHIuYXJnKTtcbiAgICAgIGlmICh0YXJnZXQgPT09IG51bGwpIHtcbiAgICAgICAgbmV4dC5zdGF0dXMgPSAnZXJyb3InO1xuICAgICAgICBuZXh0LmVycm9yTGluZSA9IG5leHQucGM7XG4gICAgICAgIG5leHQuZXJyb3JNZXNzYWdlID0gYEludmFsaWQgSlVNUF9aRVJPIHRhcmdldDogJHtpbnN0ci5hcmcgPz8gJ25vbmUnfWA7XG4gICAgICAgIHJldHVybiBuZXh0O1xuICAgICAgfVxuICAgICAgbmV4dC5jeWNsZXMgKz0gMTtcbiAgICAgIG5leHQucGMgPSBuZXh0LmZsYWdaZXJvID8gdGFyZ2V0IDogbmV4dC5wYyArIDE7XG4gICAgICBuZXh0Lmxhc3RUb3VjaGVkUmVnID0gJ1BDJztcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ0hBTFQnOiB7XG4gICAgICBuZXh0LmN5Y2xlcyArPSAxO1xuICAgICAgbmV4dC5zdGF0dXMgPSAnaGFsdGVkJztcbiAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxuXG4gIHJldHVybiBuZXh0O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFRlc3RSdW5SZXN1bHQge1xuICBwYXNzZWQ6IGJvb2xlYW47XG4gIGZpbmFsU3RhdGU6IENwdVN0YXRlO1xuICBmYWlsZWRUZXN0TmFtZT86IHN0cmluZztcbiAgbWlzbWF0Y2hEZXRhaWw/OiBzdHJpbmc7XG59XG5cbi8qKlxuICogUnVucyBhbGwgdmVyaWZpY2F0aW9uIHRlc3QgY2FzZXMgZm9yIGEgbGV2ZWwgaW5zdGFudGFuZW91c2x5IHRvIHZlcmlmeSBjb3JyZWN0bmVzcy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJ1bkFsbFRlc3RzKFxuICBsZXZlbDogTGV2ZWxEZWYsXG4gIHByb2dyYW06IFJlc29sdmVkSW5zdHJ1Y3Rpb25bXSxcbik6IFRlc3RSdW5SZXN1bHQge1xuICBsZXQgcHJpbWFyeUZpbmFsOiBDcHVTdGF0ZSA9IGNyZWF0ZUluaXRpYWxDcHVTdGF0ZShsZXZlbC50ZXN0c1swXS5pbml0aWFsTWVtb3J5KTtcblxuICBmb3IgKGxldCBpID0gMDsgaSA8IGxldmVsLnRlc3RzLmxlbmd0aDsgaSsrKSB7XG4gICAgY29uc3QgdGMgPSBsZXZlbC50ZXN0c1tpXTtcbiAgICBsZXQgc3QgPSBjcmVhdGVJbml0aWFsQ3B1U3RhdGUodGMuaW5pdGlhbE1lbW9yeSk7XG4gICAgY29uc3QgdmlzaXRzID0gbmV3IE1hcDxudW1iZXIsIG51bWJlcj4oKTtcblxuICAgIHdoaWxlIChzdC5zdGF0dXMgPT09ICdpZGxlJyB8fCBzdC5zdGF0dXMgPT09ICdydW5uaW5nJykge1xuICAgICAgc3QgPSBzdGVwQ3B1KHN0LCBwcm9ncmFtLCBsZXZlbC5tYXhTdGVwcywgdmlzaXRzKTtcbiAgICB9XG5cbiAgICBpZiAoaSA9PT0gMCkgcHJpbWFyeUZpbmFsID0gc3Q7XG5cbiAgICBpZiAoc3Quc3RhdHVzICE9PSAnaGFsdGVkJykge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgcGFzc2VkOiBmYWxzZSxcbiAgICAgICAgZmluYWxTdGF0ZTogc3QsXG4gICAgICAgIGZhaWxlZFRlc3ROYW1lOiB0Yy5uYW1lLFxuICAgICAgICBtaXNtYXRjaERldGFpbDogc3QuZXJyb3JNZXNzYWdlLFxuICAgICAgfTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IFtrLCBleHBlY3RlZFZhbF0gb2YgT2JqZWN0LmVudHJpZXModGMuZXhwZWN0ZWRNZW1vcnkpKSB7XG4gICAgICBjb25zdCBhY3R1YWwgPSBzdC5tZW1vcnlba107XG4gICAgICBpZiAoYWN0dWFsICE9PSBleHBlY3RlZFZhbCkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHBhc3NlZDogZmFsc2UsXG4gICAgICAgICAgZmluYWxTdGF0ZTogc3QsXG4gICAgICAgICAgZmFpbGVkVGVzdE5hbWU6IHRjLm5hbWUsXG4gICAgICAgICAgbWlzbWF0Y2hEZXRhaWw6IGBUZXN0IFwiJHt0Yy5uYW1lfVwiIGV4cGVjdGVkIFske2t9XSA9ICR7ZXhwZWN0ZWRWYWx9LCBidXQgZ290ICR7YWN0dWFsfS5gLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB7IHBhc3NlZDogdHJ1ZSwgZmluYWxTdGF0ZTogcHJpbWFyeUZpbmFsIH07XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEdMT1NTQVJZLCBPUENPREVfREVTQ1JJUFRJT05TIH0gZnJvbSAnLi9kYXRhL2dsb3NzYXJ5JztcbmltcG9ydCB7IExFVkVMUyB9IGZyb20gJy4vZGF0YS9sZXZlbHMnO1xuaW1wb3J0IHsgU291bmRDb250cm9sbGVyIH0gZnJvbSAnLi9hdWRpby9zb3VuZCc7XG5pbXBvcnQgeyBDaXJjdWl0Q2FudmFzLCB0eXBlIEJyaWRnZVdpcmUgfSBmcm9tICcuL3JlbmRlci9jaXJjdWl0Q2FudmFzJztcbmltcG9ydCB7XG4gIGNyZWF0ZUluaXRpYWxDcHVTdGF0ZSxcbiAgZ2V0T3Bjb2RlRmFtaWx5LFxuICByZXNvbHZlUHJvZ3JhbSxcbiAgcnVuQWxsVGVzdHMsXG4gIHN0ZXBDcHUsXG4gIHR5cGUgUmVzb2x2ZWRJbnN0cnVjdGlvbixcbn0gZnJvbSAnLi92bS9jcHUnO1xuaW1wb3J0IHR5cGUgeyBDcHVTdGF0ZSwgTGV2ZWxEZWYsIFNhdmVEYXRhLCBTY3JlZW5TdGF0ZSwgVHJheUJsb2NrIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHVubG9ja2VkTGV2ZWw6IDEsXG4gIGNvbXBsZXRlZExldmVsczogW10sXG4gIG9wdGltaXplZExldmVsczogW10sXG4gIHNjb3JlOiAwLFxuICBidWdzQ2F1Z2h0OiAwLFxuICBmZXRjaGVzU2F2ZWQ6IDAsXG4gIHNlZW5XaXphcmRzOiBbXSxcbn07XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3N5bnRheF90b19zaWxpY29uX3NhdmVfdjEnO1xuXG5mdW5jdGlvbiBlc2NhcGVIdG1sKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHN0clxuICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgIC5yZXBsYWNlKC8+L2csICcmZ3Q7JylcbiAgICAucmVwbGFjZSgvXCIvZywgJyZxdW90OycpO1xufVxuXG5mdW5jdGlvbiBoaWdobGlnaHRIbENvZGUodGV4dDogc3RyaW5nLCBraW5kOiBzdHJpbmcpOiBzdHJpbmcge1xuICBjb25zdCBlc2MgPSBlc2NhcGVIdG1sKHRleHQpO1xuICBpZiAoa2luZCA9PT0gJ2NvbW1lbnQnKSB7XG4gICAgcmV0dXJuIGA8c3BhbiBjbGFzcz1cInRvay1jb21tZW50XCI+JHtlc2N9PC9zcGFuPmA7XG4gIH1cbiAgcmV0dXJuIGVzY1xuICAgIC5yZXBsYWNlKC9cXGIobGV0fGlmfGZvcilcXGIvZywgJzxzcGFuIGNsYXNzPVwidG9rLWt3XCI+JDE8L3NwYW4+JylcbiAgICAucmVwbGFjZSgvXFxiKFxcZCspXFxiL2csICc8c3BhbiBjbGFzcz1cInRvay1udW1cIj4kMTwvc3Bhbj4nKTtcbn1cblxuZXhwb3J0IGNsYXNzIFN5bnRheFRvU2lsaWNvbkdhbWUge1xuICBwcml2YXRlIHNvdW5kID0gbmV3IFNvdW5kQ29udHJvbGxlcigpO1xuICBwcml2YXRlIGNhbnZhc1JlbmRlcmVyOiBDaXJjdWl0Q2FudmFzO1xuICBwcml2YXRlIHNhdmU6IFNhdmVEYXRhID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcbiAgcHJpdmF0ZSB1bnN1YnNjcmliZUF1dG9TYXZlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIGN1cnJlbnRMZXZlbElkeCA9IDA7XG4gIHByaXZhdGUgcGxhY2VkQmxvY2tzOiBSZWNvcmQ8c3RyaW5nLCBUcmF5QmxvY2sgfCBudWxsPiA9IHt9O1xuICBwcml2YXRlIHNlbGVjdGVkVHJheUJsb2NrSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNhdWdodEJ1Z3MgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBvcHRpbWl6ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsZXZlbFZlcmlmaWVkID0gZmFsc2U7XG4gIHByaXZhdGUgY3B1OiBDcHVTdGF0ZSA9IGNyZWF0ZUluaXRpYWxDcHVTdGF0ZShMRVZFTFNbMF0udGVzdHNbMF0uaW5pdGlhbE1lbW9yeSk7XG4gIHByaXZhdGUgdmlzaXRlZENvdW50cyA9IG5ldyBNYXA8bnVtYmVyLCBudW1iZXI+KCk7XG4gIHByaXZhdGUgc2VsZWN0ZWRIbExpbmU6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIC8vIEV4ZWN1dGlvbiBhbmltYXRpb24gdGltZXIgKGRyaXZlbiBieSByQUYgLyBzaW0oKSlcbiAgcHJpdmF0ZSBpc0F1dG9TdGVwcGluZyA9IGZhbHNlO1xuICBwcml2YXRlIHN0ZXBBY2N1bSA9IDA7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3RlcEludGVydmFsID0gMC4yODtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdFRzID0gMDtcblxuICAvLyBDeWNsZS9mZXRjaCBjb3VudC1kb3duIGFuaW1hdGlvbiBhZnRlciBPcHRpbWl6ZSFcbiAgcHJpdmF0ZSBvcHRBbmltQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgb3B0QW5pbUVsYXBzZWQgPSAwO1xuICBwcml2YXRlIG9wdEFuaW1Gcm9tQ3ljbGVzID0gMDtcbiAgcHJpdmF0ZSBvcHRBbmltVG9DeWNsZXMgPSAwO1xuICBwcml2YXRlIG9wdEFuaW1Gcm9tRmV0Y2hlcyA9IDA7XG4gIHByaXZhdGUgb3B0QW5pbVRvRmV0Y2hlcyA9IDA7XG4gIHByaXZhdGUgZGlzcGxheWVkQ3ljbGVzID0gMDtcbiAgcHJpdmF0ZSBkaXNwbGF5ZWRGZXRjaGVzID0gMDtcblxuICAvLyBVSSBvdmVybGF5cyBzdGF0ZVxuICBwcml2YXRlIHdpemFyZE9wZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSB3aXphcmRTbGlkZUlkeCA9IDA7XG4gIHByaXZhdGUgZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgZ2xvc3NhcnlIaWdobGlnaHRUZXJtOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0aW1lb3V0TW9kYWxPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgdmljdG9yeUJhbm5lcjoge1xuICAgIHRpdGxlOiBzdHJpbmc7XG4gICAgZGV0YWlsOiBzdHJpbmc7XG4gICAgY2FuT3B0aW1pemU6IGJvb2xlYW47XG4gICAgaXNGaW5hbExldmVsOiBib29sZWFuO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdG9hc3RCYW5uZXI6IHtcbiAgICBraW5kOiAnYnVnJyB8ICdvcHQnIHwgJ2luZm8nIHwgJ2Vycic7XG4gICAgYmFkZ2U6IHN0cmluZztcbiAgICB0aXRsZTogc3RyaW5nO1xuICAgIGJvZHk6IHN0cmluZztcbiAgICBub3RlPzogc3RyaW5nO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwSWR4ID0gMDtcbiAgcHJpdmF0ZSB0dXRvcmlhbERpc21pc3NlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhc1JlbmRlcmVyID0gbmV3IENpcmN1aXRDYW52YXMoY2FudmFzKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCB0aGlzLmxvYWRTYXZlRGF0YSgpO1xuICAgIHRoaXMuc2V0dXBHbG9iYWxMaXN0ZW5lcnMoKTtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuXG4gICAgdGhpcy5sYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBjb25zdCBsb29wID0gKHRzOiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oKHRzIC0gdGhpcy5sYXN0VHMpIC8gMTAwMCwgMC4wNSk7XG4gICAgICB0aGlzLmxhc3RUcyA9IHRzO1xuICAgICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnRpY2soZHQpO1xuICAgICAgfVxuICAgICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbiAgICB9O1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUobG9vcCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGxvYWRTYXZlRGF0YSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5zYXZlID0ge1xuICAgICAgICAgIC4uLkRFRkFVTFRfU0FWRSxcbiAgICAgICAgICAuLi5yYXcsXG4gICAgICAgICAgdW5sb2NrZWRMZXZlbDogTnVtYmVyLmlzRmluaXRlKHJhdy51bmxvY2tlZExldmVsKVxuICAgICAgICAgICAgPyBNYXRoLm1heCgxLCBNYXRoLm1pbihMRVZFTFMubGVuZ3RoLCByYXcudW5sb2NrZWRMZXZlbCEpKVxuICAgICAgICAgICAgOiAxLFxuICAgICAgICAgIHNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3LnNjb3JlKSA/IHJhdy5zY29yZSEgOiAwLFxuICAgICAgICAgIGJ1Z3NDYXVnaHQ6IE51bWJlci5pc0Zpbml0ZShyYXcuYnVnc0NhdWdodCkgPyByYXcuYnVnc0NhdWdodCEgOiAwLFxuICAgICAgICAgIGZldGNoZXNTYXZlZDogTnVtYmVyLmlzRmluaXRlKHJhdy5mZXRjaGVzU2F2ZWQpID8gcmF3LmZldGNoZXNTYXZlZCEgOiAwLFxuICAgICAgICAgIGNvbXBsZXRlZExldmVsczogQXJyYXkuaXNBcnJheShyYXcuY29tcGxldGVkTGV2ZWxzKSA/IHJhdy5jb21wbGV0ZWRMZXZlbHMgOiBbXSxcbiAgICAgICAgICBvcHRpbWl6ZWRMZXZlbHM6IEFycmF5LmlzQXJyYXkocmF3Lm9wdGltaXplZExldmVscykgPyByYXcub3B0aW1pemVkTGV2ZWxzIDogW10sXG4gICAgICAgICAgc2VlbldpemFyZHM6IEFycmF5LmlzQXJyYXkocmF3LnNlZW5XaXphcmRzKSA/IHJhdy5zZWVuV2l6YXJkcyA6IFtdLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5zYXZlID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcbiAgICB9XG5cbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHRoaXMuc2F2ZSB9KSwge1xuICAgICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RTYXZlKCk6IHZvaWQge1xuICAgIHNhdmVTdGF0ZShTQVZFX0tFWSwgdGhpcy5zYXZlKS5jYXRjaCgoKSA9PiB7fSk7XG4gIH1cblxuICBwcml2YXRlIGdldCBsZXZlbCgpOiBMZXZlbERlZiB7XG4gICAgcmV0dXJuIExFVkVMU1t0aGlzLmN1cnJlbnRMZXZlbElkeF07XG4gIH1cblxuICBwcml2YXRlIGdldFByb2dyYW0oKTogUmVzb2x2ZWRJbnN0cnVjdGlvbltdIHtcbiAgICByZXR1cm4gcmVzb2x2ZVByb2dyYW0odGhpcy5sZXZlbCwgdGhpcy5wbGFjZWRCbG9ja3MsIHRoaXMuY2F1Z2h0QnVncywgdGhpcy5vcHRpbWl6ZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiB0aGlzLnNhdmUuc2NvcmUsXG4gICAgICAgIGxldmVsOiB0aGlzLmxldmVsLmlkLFxuICAgICAgICBsaXZlczogMyxcbiAgICAgICAgY3ljbGVzOiB0aGlzLmNwdS5jeWNsZXMsXG4gICAgICAgIGZldGNoZXM6IHRoaXMuY3B1LmZldGNoZXMsXG4gICAgICAgIGJ1Z3NDYXVnaHQ6IHRoaXMuc2F2ZS5idWdzQ2F1Z2h0LFxuICAgICAgICBvcHRpbWl6ZWQ6IHRoaXMub3B0aW1pemVkLFxuICAgICAgICBjcHVTdGF0dXM6IHRoaXMuY3B1LnN0YXR1cyxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgbGV2ZWw6IHRoaXMubGV2ZWwuaWQsXG4gICAgICAgICAgc2NvcmU6IHRoaXMuc2F2ZS5zY29yZSxcbiAgICAgICAgICBidWdzQ2F1Z2h0OiB0aGlzLnNhdmUuYnVnc0NhdWdodCxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnRpY2soZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0TGV2ZWw6IChsZXZlbElkOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3QgaWR4ID0gTEVWRUxTLmZpbmRJbmRleCgobCkgPT4gbC5pZCA9PT0gbGV2ZWxJZCk7XG4gICAgICAgIGlmIChpZHggPj0gMCkge1xuICAgICAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgICAgIHRoaXMubG9hZExldmVsKGlkeCwgZmFsc2UpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHN5bmNXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNjcmVlbiA9IHRoaXMuc2NyZWVuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNjb3JlID0gdGhpcy5zYXZlLnNjb3JlO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmxldmVsID0gdGhpcy5sZXZlbC5pZDtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5jeWNsZXMgPSB0aGlzLmNwdS5jeWNsZXM7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuZmV0Y2hlcyA9IHRoaXMuY3B1LmZldGNoZXM7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuYnVnc0NhdWdodCA9IHRoaXMuc2F2ZS5idWdzQ2F1Z2h0O1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLm9wdGltaXplZCA9IHRoaXMub3B0aW1pemVkO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmNwdVN0YXR1cyA9IHRoaXMuY3B1LnN0YXR1cztcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5wbGF5ZXIgPSB7XG4gICAgICBsZXZlbDogdGhpcy5sZXZlbC5pZCxcbiAgICAgIHNjb3JlOiB0aGlzLnNhdmUuc2NvcmUsXG4gICAgICBidWdzQ2F1Z2h0OiB0aGlzLnNhdmUuYnVnc0NhdWdodCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSB0aWNrKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyAxLiBDUFUgYXV0by1zdGVwcGluZ1xuICAgIGlmICh0aGlzLmlzQXV0b1N0ZXBwaW5nICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuc3RlcEFjY3VtICs9IGR0O1xuICAgICAgaWYgKHRoaXMuc3RlcEFjY3VtID49IHRoaXMuc3RlcEludGVydmFsKSB7XG4gICAgICAgIHRoaXMuc3RlcEFjY3VtIC09IHRoaXMuc3RlcEludGVydmFsO1xuICAgICAgICB0aGlzLmV4ZWN1dGVPbmVTdGVwKHRydWUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIE9wdGltaXplIGN5Y2xlL2ZldGNoIGRyb3AgYW5pbWF0aW9uXG4gICAgaWYgKHRoaXMub3B0QW5pbUFjdGl2ZSkge1xuICAgICAgdGhpcy5vcHRBbmltRWxhcHNlZCArPSBkdDtcbiAgICAgIGNvbnN0IHQgPSBNYXRoLm1pbigxLCB0aGlzLm9wdEFuaW1FbGFwc2VkIC8gMC43NSk7XG4gICAgICBjb25zdCBlYXNlID0gMSAtIE1hdGgucG93KDEgLSB0LCAzKTtcbiAgICAgIHRoaXMuZGlzcGxheWVkQ3ljbGVzID0gTWF0aC5yb3VuZChcbiAgICAgICAgdGhpcy5vcHRBbmltRnJvbUN5Y2xlcyArICh0aGlzLm9wdEFuaW1Ub0N5Y2xlcyAtIHRoaXMub3B0QW5pbUZyb21DeWNsZXMpICogZWFzZSxcbiAgICAgICk7XG4gICAgICB0aGlzLmRpc3BsYXllZEZldGNoZXMgPSBNYXRoLnJvdW5kKFxuICAgICAgICB0aGlzLm9wdEFuaW1Gcm9tRmV0Y2hlcyArICh0aGlzLm9wdEFuaW1Ub0ZldGNoZXMgLSB0aGlzLm9wdEFuaW1Gcm9tRmV0Y2hlcykgKiBlYXNlLFxuICAgICAgKTtcbiAgICAgIHRoaXMudXBkYXRlSHVkQ291bnRlcnMoKTtcbiAgICAgIGlmICh0ID49IDEpIHtcbiAgICAgICAgdGhpcy5vcHRBbmltQWN0aXZlID0gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gQ2FudmFzIGJhY2tncm91bmQgJiBicmlkZ2Ugd2lyZXNcbiAgICB0aGlzLnVwZGF0ZUNhbnZhc1dpcmVzKCk7XG4gICAgdGhpcy5jYW52YXNSZW5kZXJlci51cGRhdGUoZHQpO1xuICAgIHRoaXMuY2FudmFzUmVuZGVyZXIucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNhbnZhc1dpcmVzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmNhbnZhc1JlbmRlcmVyLnNldFdpcmVzKFtdLCBudWxsLCBudWxsKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgcHJvZ3JhbSA9IHRoaXMuZ2V0UHJvZ3JhbSgpO1xuICAgIGNvbnN0IHdpcmVzOiBCcmlkZ2VXaXJlW10gPSBbXTtcbiAgICBjb25zdCBhY3RpdmVQYyA9IHRoaXMuY3B1LnN0YXR1cyA9PT0gJ3J1bm5pbmcnIHx8IHRoaXMuY3B1LnN0YXR1cyA9PT0gJ2lkbGUnID8gdGhpcy5jcHUucGMgOiBudWxsO1xuICAgIGZvciAoY29uc3QgciBvZiBwcm9ncmFtKSB7XG4gICAgICBpZiAoci5pc0hpZGRlblNsb3QgfHwgci5kZWYuaGxMaW5lID09PSB1bmRlZmluZWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgaXNCdWcgPSBCb29sZWFuKHIuZGVmLnVuaW5pdEJ1ZyAmJiAhdGhpcy5jYXVnaHRCdWdzLmhhcyhyLmRlZi51bmluaXRCdWcuaWQpKTtcbiAgICAgIHdpcmVzLnB1c2goe1xuICAgICAgICBobExpbmU6IHIuZGVmLmhsTGluZSxcbiAgICAgICAgYXNtSW5kZXg6IHIuaW5kZXgsXG4gICAgICAgIGFjdGl2ZTogYWN0aXZlUGMgPT09IHIuaW5kZXggJiYgdGhpcy5jcHUuc3RhdHVzID09PSAncnVubmluZycsXG4gICAgICAgIGVsaW1pbmF0ZWQ6IHIuaXNFbGltaW5hdGVkLFxuICAgICAgICBpc0J1ZyxcbiAgICAgICAgZmFtaWx5OiBnZXRPcGNvZGVGYW1pbHkoci5vcCksXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5jYW52YXNSZW5kZXJlci5zZXRXaXJlcyh3aXJlcywgdGhpcy5zZWxlY3RlZEhsTGluZSwgYWN0aXZlUGMpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cEdsb2JhbExpc3RlbmVycygpOiB2b2lkIHtcbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgKEVzY2FwZSBjbG9zZXMgbW9kYWxzOyBTcGFjZS9FbnRlciBzdGFydHMgZnJvbSB0aXRsZSBvciBzdGVwcy9ydW5zOyBBcnJvd3MgbmF2aWdhdGUpXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICBpZiAodGhpcy5nbG9zc2FyeU9wZW4pIHtcbiAgICAgICAgICB0aGlzLmdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMucmVuZGVyT3ZlcmxheXMoKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLndpemFyZE9wZW4pIHtcbiAgICAgICAgICB0aGlzLmNsb3NlV2l6YXJkKCk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy50aW1lb3V0TW9kYWxPcGVuKSB7XG4gICAgICAgICAgdGhpcy50aW1lb3V0TW9kYWxPcGVuID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5yZW5kZXJPdmVybGF5cygpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRGcm9tVGl0bGUoMCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMud2l6YXJkT3BlbiAmJiAhdGhpcy5nbG9zc2FyeU9wZW4gJiYgIXRoaXMudGltZW91dE1vZGFsT3Blbikge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdBcnJvd0Rvd24nIHx8IGUua2V5ID09PSAncycgfHwgZS5rZXkgPT09ICdTJyB8fCBlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgICAgIGNvbnN0IG1heExpbmUgPSB0aGlzLmxldmVsLmhsQ29kZS5sZW5ndGggLSAxO1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRIbExpbmUgPSB0aGlzLnNlbGVjdGVkSGxMaW5lID09PSBudWxsID8gMSA6ICh0aGlzLnNlbGVjdGVkSGxMaW5lICsgMSkgJSAobWF4TGluZSArIDEpO1xuICAgICAgICAgIHRoaXMucmVuZGVyTGVmdFBhbmUoKTtcbiAgICAgICAgICB0aGlzLnJlbmRlclJpZ2h0UGFuZSgpO1xuICAgICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dVcCcgfHwgZS5rZXkgPT09ICd3JyB8fCBlLmtleSA9PT0gJ1cnIHx8IGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgICBjb25zdCBtYXhMaW5lID0gdGhpcy5sZXZlbC5obENvZGUubGVuZ3RoIC0gMTtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkSGxMaW5lID0gdGhpcy5zZWxlY3RlZEhsTGluZSA9PT0gbnVsbCA/IDEgOiAodGhpcy5zZWxlY3RlZEhsTGluZSAtIDEgKyAobWF4TGluZSArIDEpKSAlIChtYXhMaW5lICsgMSk7XG4gICAgICAgICAgdGhpcy5yZW5kZXJMZWZ0UGFuZSgpO1xuICAgICAgICAgIHRoaXMucmVuZGVyUmlnaHRQYW5lKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnN0ZXBPbmNlTWFudWFsKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEZyb21UaXRsZShsZXZlbElkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAvLyBMZXZlbCAxIHVzZXMgdGhlIG5vbi1ibG9ja2luZyBpbnRlcmFjdGl2ZSB0dXRvcmlhbCBiYXIgaW1tZWRpYXRlbHkgb24gc3RhcnQ7XG4gICAgLy8gTGV2ZWxzIDItNSBhdXRvbWF0aWNhbGx5IHBvcCB0aGVpciBuZXctY29uY2VwdCBleHBsYW5hdGlvbiB3aXphcmQuXG4gICAgdGhpcy5sb2FkTGV2ZWwobGV2ZWxJZHgsIGxldmVsSWR4ID4gMCk7XG4gIH1cblxuICBwdWJsaWMgbG9hZExldmVsKGlkeDogbnVtYmVyLCBhdXRvU2hvd1dpemFyZCA9IHRydWUpOiB2b2lkIHtcbiAgICB0aGlzLmN1cnJlbnRMZXZlbElkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBpZHgpKTtcbiAgICB0aGlzLnBsYWNlZEJsb2NrcyA9IHt9O1xuICAgIHRoaXMuc2VsZWN0ZWRUcmF5QmxvY2tJZCA9IG51bGw7XG4gICAgdGhpcy5jYXVnaHRCdWdzLmNsZWFyKCk7XG4gICAgdGhpcy5vcHRpbWl6ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmxldmVsVmVyaWZpZWQgPSBmYWxzZTtcbiAgICB0aGlzLmlzQXV0b1N0ZXBwaW5nID0gZmFsc2U7XG4gICAgdGhpcy5zdGVwQWNjdW0gPSAwO1xuICAgIHRoaXMudmlzaXRlZENvdW50cy5jbGVhcigpO1xuICAgIHRoaXMuc2VsZWN0ZWRIbExpbmUgPSBudWxsO1xuICAgIHRoaXMudmljdG9yeUJhbm5lciA9IG51bGw7XG4gICAgdGhpcy50b2FzdEJhbm5lciA9IG51bGw7XG4gICAgdGhpcy50aW1lb3V0TW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXBJZHggPSAwO1xuICAgIHRoaXMudHV0b3JpYWxEaXNtaXNzZWQgPSBmYWxzZTtcbiAgICB0aGlzLm9wdEFuaW1BY3RpdmUgPSBmYWxzZTtcblxuICAgIHRoaXMuY3B1ID0gY3JlYXRlSW5pdGlhbENwdVN0YXRlKHRoaXMubGV2ZWwudGVzdHNbMF0uaW5pdGlhbE1lbW9yeSk7XG4gICAgdGhpcy5kaXNwbGF5ZWRDeWNsZXMgPSAwO1xuICAgIHRoaXMuZGlzcGxheWVkRmV0Y2hlcyA9IDA7XG5cbiAgICBpZiAoYXV0b1Nob3dXaXphcmQgJiYgIXRoaXMuc2F2ZS5zZWVuV2l6YXJkcy5pbmNsdWRlcyh0aGlzLmxldmVsLmlkKSkge1xuICAgICAgdGhpcy53aXphcmRPcGVuID0gdHJ1ZTtcbiAgICAgIHRoaXMud2l6YXJkU2xpZGVJZHggPSAwO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLndpemFyZE9wZW4gPSBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbG9zZVdpemFyZCgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgIHRoaXMud2l6YXJkT3BlbiA9IGZhbHNlO1xuICAgIGlmICghdGhpcy5zYXZlLnNlZW5XaXphcmRzLmluY2x1ZGVzKHRoaXMubGV2ZWwuaWQpKSB7XG4gICAgICB0aGlzLnNhdmUuc2VlbldpemFyZHMucHVzaCh0aGlzLmxldmVsLmlkKTtcbiAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJPdmVybGF5cygpO1xuICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgfVxuXG4gIHByaXZhdGUgcGxhY2VCbG9ja0luU2xvdChzbG90SWQ6IHN0cmluZywgYmxvY2tJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgYmxvY2sgPSB0aGlzLmxldmVsLnRyYXkuZmluZCgoYikgPT4gYi5pZCA9PT0gYmxvY2tJZCk7XG4gICAgaWYgKCFibG9jaykgcmV0dXJuO1xuXG4gICAgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5U25hcCgpO1xuXG4gICAgLy8gUmVtb3ZlIHRoaXMgYmxvY2sgZnJvbSBhbnkgb3RoZXIgc2xvdCBmaXJzdFxuICAgIGZvciAoY29uc3Qga2V5IG9mIE9iamVjdC5rZXlzKHRoaXMucGxhY2VkQmxvY2tzKSkge1xuICAgICAgaWYgKHRoaXMucGxhY2VkQmxvY2tzW2tleV0/LmlkID09PSBibG9jay5pZCkge1xuICAgICAgICB0aGlzLnBsYWNlZEJsb2Nrc1trZXldID0gbnVsbDtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5wbGFjZWRCbG9ja3Nbc2xvdElkXSA9IGJsb2NrO1xuICAgIHRoaXMuc2VsZWN0ZWRUcmF5QmxvY2tJZCA9IG51bGw7XG4gICAgdGhpcy5yZXNldEV4ZWN1dGlvbk9ubHkoKTtcblxuICAgIC8vIENoZWNrIHR1dG9yaWFsIGF1dG8tYWR2YW5jZVxuICAgIGNvbnN0IHR1dCA9IHRoaXMubGV2ZWwudHV0b3JpYWw/Llt0aGlzLnR1dG9yaWFsU3RlcElkeF07XG4gICAgaWYgKHR1dCkge1xuICAgICAgaWYgKHR1dC5hZHZhbmNlT24gPT09ICdwbGFjZV9zbG90XzAnICYmIHNsb3RJZCA9PT0gJ3Nsb3RfMCcgJiYgYmxvY2sub3AgPT09ICdMT0FEX0EnKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwSWR4ID0gTWF0aC5taW4odGhpcy5sZXZlbC50dXRvcmlhbCEubGVuZ3RoIC0gMSwgdGhpcy50dXRvcmlhbFN0ZXBJZHggKyAxKTtcbiAgICAgIH0gZWxzZSBpZiAodHV0LmFkdmFuY2VPbiA9PT0gJ3BsYWNlX3Nsb3RfMScgJiYgc2xvdElkID09PSAnc2xvdF8xJyAmJiBibG9jay5vcCA9PT0gJ1NUT1JFJykge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcElkeCA9IE1hdGgubWluKHRoaXMubGV2ZWwudHV0b3JpYWwhLmxlbmd0aCAtIDEsIHRoaXMudHV0b3JpYWxTdGVwSWR4ICsgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVmlzdWFsIHNwYXJrIGF0IHNsb3RcbiAgICBjb25zdCBzbG90RWwgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PihgW2RhdGEtc2xvdC1pZD1cIiR7c2xvdElkfVwiXWApO1xuICAgIGlmIChzbG90RWwpIHtcbiAgICAgIGNvbnN0IHIgPSBzbG90RWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICB0aGlzLmNhbnZhc1JlbmRlcmVyLnNwYXduQnVyc3Qoci5sZWZ0ICsgci53aWR0aCAvIDIsIHIudG9wICsgci5oZWlnaHQgLyAyLCAnIzM4YmRmOCcsIDEyKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlcldvcmtzcGFjZSgpO1xuICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJTbG90KHNsb3RJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnBsYWNlZEJsb2Nrc1tzbG90SWRdKSByZXR1cm47XG4gICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnBsYWNlZEJsb2Nrc1tzbG90SWRdID0gbnVsbDtcbiAgICB0aGlzLnJlc2V0RXhlY3V0aW9uT25seSgpO1xuICAgIHRoaXMucmVuZGVyV29ya3NwYWNlKCk7XG4gIH1cblxuICBwcml2YXRlIGZsYWdVbmluaXRpYWxpemVkQnVnKGJ1Z0lkOiBzdHJpbmcsIGFuY2hvckVsOiBIVE1MRWxlbWVudCB8IG51bGwpOiB2b2lkIHtcbiAgICBjb25zdCBpbnN0ID0gdGhpcy5sZXZlbC5pbnN0cnVjdGlvbnMuZmluZCgoaSkgPT4gaS51bmluaXRCdWc/LmlkID09PSBidWdJZCk7XG4gICAgaWYgKCFpbnN0IHx8ICFpbnN0LnVuaW5pdEJ1ZykgcmV0dXJuO1xuICAgIGlmICh0aGlzLmNhdWdodEJ1Z3MuaGFzKGJ1Z0lkKSkgcmV0dXJuO1xuXG4gICAgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5Q29pbigpO1xuICAgIHRoaXMuY2F1Z2h0QnVncy5hZGQoYnVnSWQpO1xuICAgIHRoaXMuc2F2ZS5idWdzQ2F1Z2h0ICs9IDE7XG4gICAgdGhpcy5zYXZlLnNjb3JlICs9IDE1MDtcbiAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgdGhpcy5yZXNldEV4ZWN1dGlvbk9ubHkoKTtcblxuICAgIGlmIChhbmNob3JFbCkge1xuICAgICAgY29uc3QgciA9IGFuY2hvckVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgdGhpcy5jYW52YXNSZW5kZXJlci5zcGF3bkJ1cnN0KHIubGVmdCArIHIud2lkdGggLyAyLCByLnRvcCArIHIuaGVpZ2h0IC8gMiwgJyMzNGQzOTknLCAyNik7XG4gICAgfVxuXG4gICAgdGhpcy50b2FzdEJhbm5lciA9IHtcbiAgICAgIGtpbmQ6ICdidWcnLFxuICAgICAgYmFkZ2U6ICdcdTI3MTMgQlVHIENBVUdIVCBcdTIwMjIgKzE1MCBQVFMnLFxuICAgICAgdGl0bGU6IGluc3QudW5pbml0QnVnLnRvb2x0aXBUaXRsZSxcbiAgICAgIGJvZHk6IGluc3QudW5pbml0QnVnLnRvb2x0aXBCb2R5LFxuICAgICAgbm90ZTogaW5zdC51bmluaXRCdWcubWVtb3J5U2F2ZWROb3RlLFxuICAgIH07XG5cbiAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldEV4ZWN1dGlvbk9ubHkoKTogdm9pZCB7XG4gICAgdGhpcy5pc0F1dG9TdGVwcGluZyA9IGZhbHNlO1xuICAgIHRoaXMuc3RlcEFjY3VtID0gMDtcbiAgICB0aGlzLnZpc2l0ZWRDb3VudHMuY2xlYXIoKTtcbiAgICB0aGlzLmxldmVsVmVyaWZpZWQgPSBmYWxzZTtcbiAgICB0aGlzLm9wdGltaXplZCA9IGZhbHNlO1xuICAgIHRoaXMudmljdG9yeUJhbm5lciA9IG51bGw7XG4gICAgdGhpcy50aW1lb3V0TW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5vcHRBbmltQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5jcHUgPSBjcmVhdGVJbml0aWFsQ3B1U3RhdGUodGhpcy5sZXZlbC50ZXN0c1swXS5pbml0aWFsTWVtb3J5KTtcbiAgICB0aGlzLmRpc3BsYXllZEN5Y2xlcyA9IDA7XG4gICAgdGhpcy5kaXNwbGF5ZWRGZXRjaGVzID0gMDtcbiAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcnVuUHJvZ3JhbSgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLmluaXRBbmRVbmxvY2soKTtcbiAgICBpZiAodGhpcy5pc0F1dG9TdGVwcGluZykgcmV0dXJuO1xuXG4gICAgLy8gUmVzZXQgaWYgYWxyZWFkeSBmaW5pc2hlZC9lcnJvcmVkXG4gICAgaWYgKHRoaXMuY3B1LnN0YXR1cyAhPT0gJ2lkbGUnKSB7XG4gICAgICB0aGlzLmNwdSA9IGNyZWF0ZUluaXRpYWxDcHVTdGF0ZSh0aGlzLmxldmVsLnRlc3RzWzBdLmluaXRpYWxNZW1vcnkpO1xuICAgICAgdGhpcy52aXNpdGVkQ291bnRzLmNsZWFyKCk7XG4gICAgICB0aGlzLmRpc3BsYXllZEN5Y2xlcyA9IDA7XG4gICAgICB0aGlzLmRpc3BsYXllZEZldGNoZXMgPSAwO1xuICAgIH1cblxuICAgIHRoaXMudGltZW91dE1vZGFsT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMudG9hc3RCYW5uZXIgPSBudWxsO1xuICAgIHRoaXMuaXNBdXRvU3RlcHBpbmcgPSB0cnVlO1xuICAgIHRoaXMuc3RlcEFjY3VtID0gdGhpcy5zdGVwSW50ZXJ2YWw7IC8vIGltbWVkaWF0ZSBmaXJzdCBzdGVwXG4gICAgdGhpcy5yZW5kZXJIYXJkd2FyZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwT25jZU1hbnVhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLmluaXRBbmRVbmxvY2soKTtcbiAgICB0aGlzLmlzQXV0b1N0ZXBwaW5nID0gZmFsc2U7XG4gICAgaWYgKHRoaXMuY3B1LnN0YXR1cyA9PT0gJ2hhbHRlZCcgfHwgdGhpcy5jcHUuc3RhdHVzID09PSAnZXJyb3InIHx8IHRoaXMuY3B1LnN0YXR1cyA9PT0gJ3RpbWVvdXQnKSB7XG4gICAgICB0aGlzLmNwdSA9IGNyZWF0ZUluaXRpYWxDcHVTdGF0ZSh0aGlzLmxldmVsLnRlc3RzWzBdLmluaXRpYWxNZW1vcnkpO1xuICAgICAgdGhpcy52aXNpdGVkQ291bnRzLmNsZWFyKCk7XG4gICAgfVxuICAgIHRoaXMuZXhlY3V0ZU9uZVN0ZXAoZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSBleGVjdXRlT25lU3RlcChmcm9tQXV0bzogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHByb2dyYW0gPSB0aGlzLmdldFByb2dyYW0oKTtcbiAgICB0aGlzLmNwdSA9IHN0ZXBDcHUodGhpcy5jcHUsIHByb2dyYW0sIHRoaXMubGV2ZWwubWF4U3RlcHMsIHRoaXMudmlzaXRlZENvdW50cyk7XG4gICAgdGhpcy5kaXNwbGF5ZWRDeWNsZXMgPSB0aGlzLmNwdS5jeWNsZXM7XG4gICAgdGhpcy5kaXNwbGF5ZWRGZXRjaGVzID0gdGhpcy5jcHUuZmV0Y2hlcztcblxuICAgIGlmICh0aGlzLmNwdS5zdGF0dXMgPT09ICdydW5uaW5nJykge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5VGljaygpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5jcHUuc3RhdHVzID09PSAndGltZW91dCcpIHtcbiAgICAgIHRoaXMuaXNBdXRvU3RlcHBpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuc291bmQucGxheVRpbWVvdXQoKTtcbiAgICAgIHRoaXMudGltZW91dE1vZGFsT3BlbiA9IHRydWU7XG4gICAgfSBlbHNlIGlmICh0aGlzLmNwdS5zdGF0dXMgPT09ICdlcnJvcicpIHtcbiAgICAgIHRoaXMuaXNBdXRvU3RlcHBpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuc291bmQucGxheVRpbWVvdXQoKTtcbiAgICAgIHRoaXMudG9hc3RCYW5uZXIgPSB7XG4gICAgICAgIGtpbmQ6ICdlcnInLFxuICAgICAgICBiYWRnZTogJ0NQVSBIQUxURUQgXHUyMDIyIEVSUk9SJyxcbiAgICAgICAgdGl0bGU6ICdFeGVjdXRpb24gU3RvcHBlZCcsXG4gICAgICAgIGJvZHk6IHRoaXMuY3B1LmVycm9yTWVzc2FnZSA/PyAnQ2hlY2sgeW91ciBhc3NlbWJseSBwaXBlbGluZS4nLFxuICAgICAgfTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuY3B1LnN0YXR1cyA9PT0gJ2hhbHRlZCcpIHtcbiAgICAgIHRoaXMuaXNBdXRvU3RlcHBpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMudmVyaWZ5QWZ0ZXJIYWx0KCk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy5yZW5kZXJXb3Jrc3BhY2UoKTtcbiAgICB0aGlzLnJlbmRlck92ZXJsYXlzKCk7XG4gICAgaWYgKCFmcm9tQXV0bykge1xuICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdmVyaWZ5QWZ0ZXJIYWx0KCk6IHZvaWQge1xuICAgIGNvbnN0IHByb2dyYW0gPSB0aGlzLmdldFByb2dyYW0oKTtcbiAgICBjb25zdCByZXMgPSBydW5BbGxUZXN0cyh0aGlzLmxldmVsLCBwcm9ncmFtKTtcblxuICAgIGlmICghcmVzLnBhc3NlZCkge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5VGltZW91dCgpO1xuICAgICAgdGhpcy50b2FzdEJhbm5lciA9IHtcbiAgICAgICAga2luZDogJ2VycicsXG4gICAgICAgIGJhZGdlOiAnVEVTVCBNSVNNQVRDSCcsXG4gICAgICAgIHRpdGxlOiByZXMuZmFpbGVkVGVzdE5hbWUgPz8gJ091dHB1dCBEaWQgTm90IE1hdGNoJyxcbiAgICAgICAgYm9keTogcmVzLm1pc21hdGNoRGV0YWlsID8/ICdDaGVjayB5b3VyIGp1bXAgdGFyZ2V0cyBvciBvcGNvZGVzIGFuZCB0cnkgYWdhaW4hJyxcbiAgICAgIH07XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gUGFzc2VkIGFsbCB0ZXN0cyFcbiAgICB0aGlzLmxldmVsVmVyaWZpZWQgPSB0cnVlO1xuICAgIGNvbnN0IGlzRmlyc3RDbGVhciA9ICF0aGlzLnNhdmUuY29tcGxldGVkTGV2ZWxzLmluY2x1ZGVzKHRoaXMubGV2ZWwuaWQpO1xuICAgIGlmIChpc0ZpcnN0Q2xlYXIpIHtcbiAgICAgIHRoaXMuc2F2ZS5jb21wbGV0ZWRMZXZlbHMucHVzaCh0aGlzLmxldmVsLmlkKTtcbiAgICAgIHRoaXMuc2F2ZS5zY29yZSArPSAyMDA7XG4gICAgfVxuICAgIGlmICh0aGlzLmxldmVsLmlkICsgMSA+IHRoaXMuc2F2ZS51bmxvY2tlZExldmVsICYmIHRoaXMubGV2ZWwuaWQgPCBMRVZFTFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLnNhdmUudW5sb2NrZWRMZXZlbCA9IHRoaXMubGV2ZWwuaWQgKyAxO1xuICAgIH1cbiAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG5cbiAgICBjb25zdCBoYXNQZW5kaW5nT3B0ID0gdGhpcy5sZXZlbC5oYXNPcHRpbWl6YXRpb24gJiYgIXRoaXMub3B0aW1pemVkO1xuICAgIHRoaXMuc291bmQucGxheVZpY3RvcnkoKTtcbiAgICB0aGlzLmNhbnZhc1JlbmRlcmVyLnNwYXduQnVyc3Qod2luZG93LmlubmVyV2lkdGggKiAwLjYyLCB3aW5kb3cuaW5uZXJIZWlnaHQgKiAwLjQyLCAnIzM0ZDM5OScsIDM0KTtcblxuICAgIC8vIENvbXBsZXRlIExldmVsIDEgdHV0b3JpYWxcbiAgICBpZiAodGhpcy5sZXZlbC50dXRvcmlhbCkge1xuICAgICAgdGhpcy50dXRvcmlhbERpc21pc3NlZCA9IHRydWU7XG4gICAgfVxuXG4gICAgY29uc3QgdGVzdFN1bW1hcnkgPVxuICAgICAgdGhpcy5sZXZlbC50ZXN0cy5sZW5ndGggPiAxXG4gICAgICAgID8gYEFsbCAke3RoaXMubGV2ZWwudGVzdHMubGVuZ3RofSBoYXJkd2FyZSB0ZXN0IGNhc2VzIHBhc3NlZCFgXG4gICAgICAgIDogYCR7dGhpcy5sZXZlbC50ZXN0c1swXS5uYW1lfSB2ZXJpZmllZCBpbiAke3RoaXMuY3B1LmN5Y2xlc30gY3ljbGVzICgke3RoaXMuY3B1LmZldGNoZXN9IG1lbW9yeSBmZXRjaGVzKS5gO1xuXG4gICAgdGhpcy52aWN0b3J5QmFubmVyID0ge1xuICAgICAgdGl0bGU6IGhhc1BlbmRpbmdPcHQgPyAnQnJpZGdlIFZhbGlkISBSZWFkeSB0byBPcHRpbWl6ZSEnIDogYExldmVsICR7dGhpcy5sZXZlbC5pZH0gQ29tcGxldGUhYCxcbiAgICAgIGRldGFpbDogaGFzUGVuZGluZ09wdFxuICAgICAgICA/IGAke3Rlc3RTdW1tYXJ5fSBOb3cgY2xpY2sgXCJcdTI2QTEgT3B0aW1pemUhXCIgdG8gZWxpbWluYXRlIHJlZHVuZGFudCBtZW1vcnkgZmV0Y2hlcyFgXG4gICAgICAgIDogdGVzdFN1bW1hcnksXG4gICAgICBjYW5PcHRpbWl6ZTogaGFzUGVuZGluZ09wdCxcbiAgICAgIGlzRmluYWxMZXZlbDogdGhpcy5sZXZlbC5pZCA9PT0gTEVWRUxTLmxlbmd0aCxcbiAgICB9O1xuXG4gICAgdGhpcy5yZW5kZXJUb3BIdWQoKTtcbiAgICB0aGlzLnJlbmRlclR1dG9yaWFsKCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJPcHRpbWl6YXRpb25QYXNzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sZXZlbC5oYXNPcHRpbWl6YXRpb24gfHwgdGhpcy5vcHRpbWl6ZWQgfHwgIXRoaXMubGV2ZWxWZXJpZmllZCkgcmV0dXJuO1xuXG4gICAgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5T3B0aW1pemUoKTtcbiAgICBzZXRUaW1lb3V0KCgpID0+IHRoaXMuc291bmQucGxheUNvaW4oKSwgMjQwKTtcblxuICAgIGNvbnN0IGJlZm9yZUN5Y2xlcyA9IHRoaXMuY3B1LmN5Y2xlcztcbiAgICBjb25zdCBiZWZvcmVGZXRjaGVzID0gdGhpcy5jcHUuZmV0Y2hlcztcblxuICAgIHRoaXMub3B0aW1pemVkID0gdHJ1ZTtcbiAgICBjb25zdCBvcHRQcm9ncmFtID0gdGhpcy5nZXRQcm9ncmFtKCk7XG4gICAgY29uc3QgcmVzID0gcnVuQWxsVGVzdHModGhpcy5sZXZlbCwgb3B0UHJvZ3JhbSk7XG4gICAgdGhpcy5jcHUgPSByZXMuZmluYWxTdGF0ZTtcblxuICAgIGNvbnN0IGFmdGVyQ3ljbGVzID0gdGhpcy5jcHUuY3ljbGVzO1xuICAgIGNvbnN0IGFmdGVyRmV0Y2hlcyA9IHRoaXMuY3B1LmZldGNoZXM7XG4gICAgY29uc3QgY3ljbGVzU2F2ZWQgPSBNYXRoLm1heCgwLCBiZWZvcmVDeWNsZXMgLSBhZnRlckN5Y2xlcyk7XG4gICAgY29uc3QgZmV0Y2hlc1NhdmVkID0gTWF0aC5tYXgoMCwgYmVmb3JlRmV0Y2hlcyAtIGFmdGVyRmV0Y2hlcyk7XG4gICAgY29uc3QgcGN0ID0gYmVmb3JlQ3ljbGVzID4gMCA/IE1hdGgucm91bmQoKGN5Y2xlc1NhdmVkIC8gYmVmb3JlQ3ljbGVzKSAqIDEwMCkgOiAwO1xuXG4gICAgLy8gQW5pbWF0ZSBjb3VudGVycyBkcm9wcGluZyBzbW9vdGhseVxuICAgIHRoaXMub3B0QW5pbUFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5vcHRBbmltRWxhcHNlZCA9IDA7XG4gICAgdGhpcy5vcHRBbmltRnJvbUN5Y2xlcyA9IGJlZm9yZUN5Y2xlcztcbiAgICB0aGlzLm9wdEFuaW1Ub0N5Y2xlcyA9IGFmdGVyQ3ljbGVzO1xuICAgIHRoaXMub3B0QW5pbUZyb21GZXRjaGVzID0gYmVmb3JlRmV0Y2hlcztcbiAgICB0aGlzLm9wdEFuaW1Ub0ZldGNoZXMgPSBhZnRlckZldGNoZXM7XG5cbiAgICBpZiAoIXRoaXMuc2F2ZS5vcHRpbWl6ZWRMZXZlbHMuaW5jbHVkZXModGhpcy5sZXZlbC5pZCkpIHtcbiAgICAgIHRoaXMuc2F2ZS5vcHRpbWl6ZWRMZXZlbHMucHVzaCh0aGlzLmxldmVsLmlkKTtcbiAgICAgIHRoaXMuc2F2ZS5zY29yZSArPSAyNTA7XG4gICAgICB0aGlzLnNhdmUuZmV0Y2hlc1NhdmVkICs9IGZldGNoZXNTYXZlZDtcbiAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICB9XG5cbiAgICBjb25zdCBvcHRMaW5lcyA9IHRoaXMubGV2ZWwuaW5zdHJ1Y3Rpb25zLmZpbHRlcigoaSkgPT4gaS5yZWR1bmRhbnQpO1xuICAgIGNvbnN0IHJlYXNvbnMgPSBvcHRMaW5lcy5tYXAoKGkpID0+IGBcdTIwMjIgJHtpLm9wfSAke2kuYXJnID8/ICcnfTogJHtpLnJlZHVuZGFudCEucmVhc29ufWApLmpvaW4oJyAnKTtcblxuICAgIHRoaXMudG9hc3RCYW5uZXIgPSB7XG4gICAgICBraW5kOiAnb3B0JyxcbiAgICAgIGJhZGdlOiBgXHUyNkExIE9QVElNSVpFRCBcdTIwMjIgLSR7Y3ljbGVzU2F2ZWR9IENZQ0xFUyAoJHtwY3R9JSBGQVNURVIpYCxcbiAgICAgIHRpdGxlOiBgRWxpbWluYXRlZCAke2ZldGNoZXNTYXZlZH0gUmVkdW5kYW50IE1lbW9yeSBGZXRjaCR7ZmV0Y2hlc1NhdmVkID09PSAxID8gJycgOiAnZXMnfSFgLFxuICAgICAgYm9keTogcmVhc29ucyxcbiAgICAgIG5vdGU6IGBDUFUgQ3ljbGVzIGRyb3BwZWQgJHtiZWZvcmVDeWNsZXN9IFx1MjE5MiAke2FmdGVyQ3ljbGVzfSBhbmQgUkFNIEZldGNoZXMgZHJvcHBlZCAke2JlZm9yZUZldGNoZXN9IFx1MjE5MiAke2FmdGVyRmV0Y2hlc30uICsyNTAgQm9udXMgUG9pbnRzIWAsXG4gICAgfTtcblxuICAgIHRoaXMudmljdG9yeUJhbm5lciA9IHtcbiAgICAgIHRpdGxlOlxuICAgICAgICB0aGlzLmxldmVsLmlkID09PSBMRVZFTFMubGVuZ3RoXG4gICAgICAgICAgPyAnQWxsIDUgQ29tcGlsZXIgQnJpZGdlcyBNYXN0ZXJlZCEnXG4gICAgICAgICAgOiBgTGV2ZWwgJHt0aGlzLmxldmVsLmlkfSBPcHRpbWl6ZWQgJiBDb21wbGV0ZSFgLFxuICAgICAgZGV0YWlsOiBgRmluYWwgcGVyZm9ybWFuY2U6ICR7YWZ0ZXJDeWNsZXN9IGN5Y2xlcywgJHthZnRlckZldGNoZXN9IFJBTSBmZXRjaGVzICgke3BjdH0lIGZhc3RlciEpLmAsXG4gICAgICBjYW5PcHRpbWl6ZTogZmFsc2UsXG4gICAgICBpc0ZpbmFsTGV2ZWw6IHRoaXMubGV2ZWwuaWQgPT09IExFVkVMUy5sZW5ndGgsXG4gICAgfTtcblxuICAgIHRoaXMuY2FudmFzUmVuZGVyZXIuc3Bhd25CdXJzdCh3aW5kb3cuaW5uZXJXaWR0aCAqIDAuNjUsIHdpbmRvdy5pbm5lckhlaWdodCAqIDAuMzUsICcjZjU5ZTBiJywgMzYpO1xuICAgIHRoaXMuc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIERPTSBSRU5ERVJJTkdcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuXG4gIHByaXZhdGUgcmVuZGVyQWxsKCk6IHZvaWQge1xuICAgIGNvbnN0IHRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgICBjb25zdCBhcHBFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWFwcCcpITtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGl0bGVFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIGFwcEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5yZW5kZXJUaXRsZVNjcmVlbigpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aXRsZUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgYXBwRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnJlbmRlclRvcEh1ZCgpO1xuICAgICAgdGhpcy5yZW5kZXJXb3Jrc3BhY2UoKTtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJPdmVybGF5cygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaXRsZVNjcmVlbigpOiB2b2lkIHtcbiAgICBjb25zdCBjb250aW51ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29udGludWUnKTtcbiAgICBpZiAoY29udGludWVCdG4pIHtcbiAgICAgIGlmICh0aGlzLnNhdmUudW5sb2NrZWRMZXZlbCA+IDEpIHtcbiAgICAgICAgY29udGludWVCdG4uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIGNvbnRpbnVlQnRuLnRleHRDb250ZW50ID0gYENvbnRpbnVlIExldmVsICR7dGhpcy5zYXZlLnVubG9ja2VkTGV2ZWx9YDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnRpbnVlQnRuLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpO1xuICAgIGlmIChzdGFydEJ0biAmJiAhc3RhcnRCdG4uZGF0YXNldC5ib3VuZCkge1xuICAgICAgc3RhcnRCdG4uZGF0YXNldC5ib3VuZCA9ICcxJztcbiAgICAgIHN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zdGFydEZyb21UaXRsZSgwKSk7XG4gICAgfVxuICAgIGlmIChjb250aW51ZUJ0biAmJiAhY29udGludWVCdG4uZGF0YXNldC5ib3VuZCkge1xuICAgICAgY29udGludWVCdG4uZGF0YXNldC5ib3VuZCA9ICcxJztcbiAgICAgIGNvbnRpbnVlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zdGFydEZyb21UaXRsZSh0aGlzLnNhdmUudW5sb2NrZWRMZXZlbCAtIDEpKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRvcEh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBwaWxsc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sZXZlbHMnKTtcbiAgICBpZiAocGlsbHNFbCkge1xuICAgICAgcGlsbHNFbC5pbm5lckhUTUwgPSBMRVZFTFMubWFwKChsdmwsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBhY3RpdmUgPSBpZHggPT09IHRoaXMuY3VycmVudExldmVsSWR4O1xuICAgICAgICBjb25zdCBkb25lID0gdGhpcy5zYXZlLmNvbXBsZXRlZExldmVscy5pbmNsdWRlcyhsdmwuaWQpO1xuICAgICAgICBjb25zdCBvcHQgPSB0aGlzLnNhdmUub3B0aW1pemVkTGV2ZWxzLmluY2x1ZGVzKGx2bC5pZCk7XG4gICAgICAgIGNvbnN0IHVubG9ja2VkID0gbHZsLmlkIDw9IHRoaXMuc2F2ZS51bmxvY2tlZExldmVsIHx8IGRvbmU7XG4gICAgICAgIGNvbnN0IGJhZGdlID0gb3B0ID8gJ1x1MjZBMScgOiBkb25lID8gJ1x1MjcxMycgOiB1bmxvY2tlZCA/ICcnIDogJ1x1RDgzRFx1REQxMic7XG4gICAgICAgIHJldHVybiBgPGJ1dHRvbiBjbGFzcz1cImx2bC1waWxsICR7YWN0aXZlID8gJ2FjdGl2ZScgOiAnJ30gJHtkb25lID8gJ2RvbmUnIDogJyd9ICR7IXVubG9ja2VkID8gJ2xvY2tlZCcgOiAnJ31cIiBkYXRhLWx2bC1pZHg9XCIke2lkeH1cIiAkeyF1bmxvY2tlZCA/ICdkaXNhYmxlZCcgOiAnJ30gdGl0bGU9XCIke2VzY2FwZUh0bWwobHZsLnRpdGxlKX1cIj5MJHtsdmwuaWR9JHtiYWRnZSA/IGAgPHNwYW4+JHtiYWRnZX08L3NwYW4+YCA6ICcnfTwvYnV0dG9uPmA7XG4gICAgICB9KS5qb2luKCcnKTtcblxuICAgICAgcGlsbHNFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmx2bC1waWxsOm5vdCg6ZGlzYWJsZWQpJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICAgIHRoaXMubG9hZExldmVsKE51bWJlcihidG4uZGF0YXNldC5sdmxJZHgpLCB0cnVlKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBjb25zdCB0aXRsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sZXZlbC10aXRsZScpO1xuICAgIGlmICh0aXRsZUVsKSB7XG4gICAgICB0aXRsZUVsLnRleHRDb250ZW50ID0gYEwke3RoaXMubGV2ZWwuaWR9OiAke3RoaXMubGV2ZWwuc3VidGl0bGV9YDtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZUh1ZENvdW50ZXJzKCk7XG5cbiAgICBjb25zdCBidG5HbG9zcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKTtcbiAgICBpZiAoYnRuR2xvc3MgJiYgIWJ0bkdsb3NzLmRhdGFzZXQuYm91bmQpIHtcbiAgICAgIGJ0bkdsb3NzLmRhdGFzZXQuYm91bmQgPSAnMSc7XG4gICAgICBidG5HbG9zcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuZ2xvc3NhcnlIaWdobGlnaHRUZXJtID0gbnVsbDtcbiAgICAgICAgdGhpcy5nbG9zc2FyeU9wZW4gPSB0cnVlO1xuICAgICAgICB0aGlzLnJlbmRlck92ZXJsYXlzKCk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBidG5HdWlkZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ3VpZGUnKTtcbiAgICBpZiAoYnRuR3VpZGUgJiYgIWJ0bkd1aWRlLmRhdGFzZXQuYm91bmQpIHtcbiAgICAgIGJ0bkd1aWRlLmRhdGFzZXQuYm91bmQgPSAnMSc7XG4gICAgICBidG5HdWlkZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMud2l6YXJkU2xpZGVJZHggPSAwO1xuICAgICAgICB0aGlzLndpemFyZE9wZW4gPSB0cnVlO1xuICAgICAgICB0aGlzLnJlbmRlck92ZXJsYXlzKCk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJyk7XG4gICAgaWYgKGJ0bk11dGUpIHtcbiAgICAgIGJ0bk11dGUudGV4dENvbnRlbnQgPSB0aGlzLnNvdW5kLmlzTXV0ZWQoKSA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gICAgICBpZiAoIWJ0bk11dGUuZGF0YXNldC5ib3VuZCkge1xuICAgICAgICBidG5NdXRlLmRhdGFzZXQuYm91bmQgPSAnMSc7XG4gICAgICAgIGJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgICBidG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZENvdW50ZXJzKCk6IHZvaWQge1xuICAgIGNvbnN0IHNjb3JlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJyk7XG4gICAgaWYgKHNjb3JlRWwpIHNjb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zYXZlLnNjb3JlKTtcbiAgICBjb25zdCBjeWNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY3ljbGVzJyk7XG4gICAgaWYgKGN5Y0VsKSBjeWNFbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLmRpc3BsYXllZEN5Y2xlcyk7XG4gICAgY29uc3QgZmV0Y2hFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZmV0Y2hlcycpO1xuICAgIGlmIChmZXRjaEVsKSBmZXRjaEVsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuZGlzcGxheWVkRmV0Y2hlcyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcldvcmtzcGFjZSgpOiB2b2lkIHtcbiAgICB0aGlzLnVwZGF0ZUh1ZENvdW50ZXJzKCk7XG4gICAgdGhpcy5yZW5kZXJMZWZ0UGFuZSgpO1xuICAgIHRoaXMucmVuZGVyUmlnaHRQYW5lKCk7XG4gICAgdGhpcy5yZW5kZXJIYXJkd2FyZSgpO1xuICAgIHRoaXMucmVuZGVyQmFubmVycygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJMZWZ0UGFuZSgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHhFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdobC1jb250ZXh0Jyk7XG4gICAgaWYgKGN0eEVsKSB7XG4gICAgICBjdHhFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJzY2VuYXJpby10YWdcIj5SRUFMLVdPUkxEIFNDRU5BUklPPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzY2VuYXJpby10ZXh0XCI+JHtlc2NhcGVIdG1sKHRoaXMubGV2ZWwucmVhbFdvcmxkQ29udGV4dCl9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJvYmplY3RpdmUtcm93XCI+PHN0cm9uZz5Hb2FsOjwvc3Ryb25nPiAke2VzY2FwZUh0bWwodGhpcy5sZXZlbC5vYmplY3RpdmUpfTwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICBjb25zdCBjb2RlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGwtY29kZS1saXN0Jyk7XG4gICAgaWYgKGNvZGVFbCkge1xuICAgICAgY29uc3QgYWN0aXZlUHJvZyA9IHRoaXMuZ2V0UHJvZ3JhbSgpO1xuICAgICAgY29uc3QgcnVubmluZ0xpbmUgPVxuICAgICAgICB0aGlzLmNwdS5zdGF0dXMgPT09ICdydW5uaW5nJyAmJiBhY3RpdmVQcm9nW3RoaXMuY3B1LnBjXVxuICAgICAgICAgID8gYWN0aXZlUHJvZ1t0aGlzLmNwdS5wY10uZGVmLmhsTGluZVxuICAgICAgICAgIDogbnVsbDtcblxuICAgICAgY29kZUVsLmlubmVySFRNTCA9IHRoaXMubGV2ZWwuaGxDb2RlXG4gICAgICAgIC5tYXAoKGxpbmUsIGkpID0+IHtcbiAgICAgICAgICBjb25zdCBpc1NlbGVjdGVkID0gdGhpcy5zZWxlY3RlZEhsTGluZSA9PT0gaTtcbiAgICAgICAgICBjb25zdCBpc1J1bm5pbmcgPSBydW5uaW5nTGluZSA9PT0gaTtcbiAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJobC1saW5lICR7aXNTZWxlY3RlZCA/ICdzZWxlY3RlZCcgOiAnJ30gJHtpc1J1bm5pbmcgPyAnZXhlY3V0aW5nJyA6ICcnfVwiIGRhdGEtaGw9XCIke2l9XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaGwtbnVtXCI+JHtsaW5lLmxpbmVOdW19PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImhsLXNyY1wiIHN0eWxlPVwicGFkZGluZy1sZWZ0OiR7bGluZS5pbmRlbnQgKiAxNn1weFwiPiR7aGlnaGxpZ2h0SGxDb2RlKGxpbmUudGV4dCwgbGluZS5raW5kKX08L3NwYW4+XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICBgO1xuICAgICAgICB9KVxuICAgICAgICAuam9pbignJyk7XG5cbiAgICAgIGNvZGVFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmhsLWxpbmUnKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKGJ0bi5kYXRhc2V0LmhsKTtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkSGxMaW5lID0gdGhpcy5zZWxlY3RlZEhsTGluZSA9PT0gaWR4ID8gbnVsbCA6IGlkeDtcbiAgICAgICAgICB0aGlzLnJlbmRlckxlZnRQYW5lKCk7XG4gICAgICAgICAgdGhpcy5yZW5kZXJSaWdodFBhbmUoKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBoaW50RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGwtcGxhaW4taGludCcpO1xuICAgIGlmIChoaW50RWwpIHtcbiAgICAgIGNvbnN0IGlkeCA9IHRoaXMuc2VsZWN0ZWRIbExpbmUgPz8gMTtcbiAgICAgIGNvbnN0IGxpbmUgPSB0aGlzLmxldmVsLmhsQ29kZVtpZHhdID8/IHRoaXMubGV2ZWwuaGxDb2RlWzBdO1xuICAgICAgaGludEVsLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImhpbnQtbGFiZWxcIj5QbGFpbiBFbmdsaXNoIChMaW5lICR7bGluZS5saW5lTnVtfSk6PC9zcGFuPiAke2VzY2FwZUh0bWwobGluZS5wbGFpbkVuZ2xpc2gpfWA7XG4gICAgfVxuXG4gICAgLy8gT3Bjb2RlIFRyYXlcbiAgICBjb25zdCB0cmF5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3Bjb2RlLXRyYXknKTtcbiAgICBpZiAodHJheUVsKSB7XG4gICAgICBjb25zdCBwbGFjZWRJZHMgPSBuZXcgU2V0KFxuICAgICAgICBPYmplY3QudmFsdWVzKHRoaXMucGxhY2VkQmxvY2tzKVxuICAgICAgICAgIC5maWx0ZXIoQm9vbGVhbilcbiAgICAgICAgICAubWFwKChiKSA9PiBiIS5pZCksXG4gICAgICApO1xuICAgICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgICBjb25zdCB0cmF5Tm90ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0cmF5LWluc3RydWN0aW9uJyk7XG4gICAgICBpZiAodHJheU5vdGUpIHtcbiAgICAgICAgdHJheU5vdGUudGV4dENvbnRlbnQgPSBpc0NvYXJzZVxuICAgICAgICAgID8gJ1RhcCBhIGJsb2NrIGJlbG93LCB0aGVuIHRhcCBhbiBlbXB0eSBBc3NlbWJseSBTbG90J1xuICAgICAgICAgIDogJ0RyYWcgb3IgY2xpY2sgYSBibG9jaywgdGhlbiBjbGljayBhbiBBc3NlbWJseSBTbG90JztcbiAgICAgIH1cblxuICAgICAgdHJheUVsLmlubmVySFRNTCA9IHRoaXMubGV2ZWwudHJheVxuICAgICAgICAubWFwKChiKSA9PiB7XG4gICAgICAgICAgY29uc3QgdXNlZCA9IHBsYWNlZElkcy5oYXMoYi5pZCk7XG4gICAgICAgICAgY29uc3Qgc2VsZWN0ZWQgPSB0aGlzLnNlbGVjdGVkVHJheUJsb2NrSWQgPT09IGIuaWQ7XG4gICAgICAgICAgY29uc3QgZmFtID0gZ2V0T3Bjb2RlRmFtaWx5KGIub3ApO1xuICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIlxuICAgICAgICAgICAgICBjbGFzcz1cInRyYXktY2hpcCBmYW0tJHtmYW19ICR7dXNlZCA/ICd1c2VkJyA6ICcnfSAke3NlbGVjdGVkID8gJ3NlbGVjdGVkJyA6ICcnfVwiXG4gICAgICAgICAgICAgIGRyYWdnYWJsZT1cInRydWVcIlxuICAgICAgICAgICAgICBkYXRhLWJsb2NrLWlkPVwiJHtiLmlkfVwiXG4gICAgICAgICAgICAgIHRpdGxlPVwiJHtlc2NhcGVIdG1sKGIuaGludCl9XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hpcC1vcFwiPiR7ZXNjYXBlSHRtbChiLm9wKX08L3NwYW4+XG4gICAgICAgICAgICAgICR7Yi5hcmcgPyBgPHNwYW4gY2xhc3M9XCJjaGlwLWFyZ1wiPiR7ZXNjYXBlSHRtbChiLmFyZyl9PC9zcGFuPmAgOiAnJ31cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaGlwLWhpbnRcIj4ke2VzY2FwZUh0bWwoYi5oaW50KX08L3NwYW4+XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICBgO1xuICAgICAgICB9KVxuICAgICAgICAuam9pbignJyk7XG5cbiAgICAgIHRyYXlFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnRyYXktY2hpcCcpLmZvckVhY2goKGNoaXApID0+IHtcbiAgICAgICAgY29uc3QgYmxvY2tJZCA9IGNoaXAuZGF0YXNldC5ibG9ja0lkITtcbiAgICAgICAgY2hpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLnNvdW5kLmluaXRBbmRVbmxvY2soKTtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRUcmF5QmxvY2tJZCA9IHRoaXMuc2VsZWN0ZWRUcmF5QmxvY2tJZCA9PT0gYmxvY2tJZCA/IG51bGwgOiBibG9ja0lkO1xuICAgICAgICAgIHRoaXMucmVuZGVyTGVmdFBhbmUoKTtcbiAgICAgICAgICB0aGlzLnJlbmRlclJpZ2h0UGFuZSgpO1xuICAgICAgICB9KTtcbiAgICAgICAgY2hpcC5hZGRFdmVudExpc3RlbmVyKCdkcmFnc3RhcnQnLCAoZSkgPT4ge1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRUcmF5QmxvY2tJZCA9IGJsb2NrSWQ7XG4gICAgICAgICAgZS5kYXRhVHJhbnNmZXI/LnNldERhdGEoJ3RleHQvcGxhaW4nLCBibG9ja0lkKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclJpZ2h0UGFuZSgpOiB2b2lkIHtcbiAgICBjb25zdCBsaXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXNtLWxpc3QnKTtcbiAgICBpZiAoIWxpc3RFbCkgcmV0dXJuO1xuXG4gICAgY29uc3QgcHJvZ3JhbSA9IHRoaXMuZ2V0UHJvZ3JhbSgpO1xuICAgIGNvbnN0IGlzTG9vcEVycm9yID0gdGhpcy5jcHUuc3RhdHVzID09PSAndGltZW91dCc7XG4gICAgY29uc3QgbG9vcFNldCA9IG5ldyBTZXQodGhpcy5jcHUubG9vcExpbmVzID8/IFtdKTtcblxuICAgIGxpc3RFbC5pbm5lckhUTUwgPSBwcm9ncmFtXG4gICAgICAubWFwKChyKSA9PiB7XG4gICAgICAgIGlmIChyLmlzSGlkZGVuU2xvdCkgcmV0dXJuICcnO1xuXG4gICAgICAgIGNvbnN0IGFkZHIgPSBTdHJpbmcoci5pbmRleCkucGFkU3RhcnQoMiwgJzAnKTtcbiAgICAgICAgY29uc3QgZmFtID0gZ2V0T3Bjb2RlRmFtaWx5KHIub3ApO1xuICAgICAgICBjb25zdCBpc0N1cnJlbnRQYyA9XG4gICAgICAgICAgKHRoaXMuY3B1LnN0YXR1cyA9PT0gJ3J1bm5pbmcnIHx8IHRoaXMuY3B1LnN0YXR1cyA9PT0gJ2lkbGUnKSAmJiB0aGlzLmNwdS5wYyA9PT0gci5pbmRleDtcbiAgICAgICAgY29uc3QgaXNIbExpbmtlZCA9XG4gICAgICAgICAgdGhpcy5zZWxlY3RlZEhsTGluZSAhPT0gbnVsbCAmJiByLmRlZi5obExpbmUgPT09IHRoaXMuc2VsZWN0ZWRIbExpbmU7XG4gICAgICAgIGNvbnN0IGlzRXJyb3JMaW5lID0gdGhpcy5jcHUuZXJyb3JMaW5lID09PSByLmluZGV4ICYmIHRoaXMuY3B1LnN0YXR1cyA9PT0gJ2Vycm9yJztcbiAgICAgICAgY29uc3QgaXNMb29wTGluZSA9IGlzTG9vcEVycm9yICYmIGxvb3BTZXQuaGFzKHIuaW5kZXgpO1xuXG4gICAgICAgIGNvbnN0IGJ1Z0RlZiA9IHIuZGVmLnVuaW5pdEJ1ZztcbiAgICAgICAgY29uc3QgaGFzVW5jYXVnaHRCdWcgPSBCb29sZWFuKGJ1Z0RlZiAmJiAhdGhpcy5jYXVnaHRCdWdzLmhhcyhidWdEZWYuaWQpKTtcbiAgICAgICAgY29uc3QgaGFzQ2F1Z2h0QnVnID0gQm9vbGVhbihidWdEZWYgJiYgdGhpcy5jYXVnaHRCdWdzLmhhcyhidWdEZWYuaWQpKTtcblxuICAgICAgICBjb25zdCBvcERlc2MgPSByLm9wID8gT1BDT0RFX0RFU0NSSVBUSU9OU1tyLm9wXSA/PyAnJyA6ICdFbXB0eSBjb21waWxlciBicmlkZ2Ugc2xvdCc7XG5cbiAgICAgICAgaWYgKHIuZGVmLmlzU2xvdCAmJiByLmRlZi5zbG90SWQpIHtcbiAgICAgICAgICBjb25zdCBzbG90SWQgPSByLmRlZi5zbG90SWQ7XG4gICAgICAgICAgY29uc3QgY2FuRHJvcEhlcmUgPSBCb29sZWFuKHRoaXMuc2VsZWN0ZWRUcmF5QmxvY2tJZCk7XG4gICAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhc20tcm93IGFzbS1zbG90ICR7ci5pc0VtcHR5U2xvdCA/ICdlbXB0eScgOiBgZmlsbGVkIGZhbS0ke2ZhbX1gfSAke2NhbkRyb3BIZXJlID8gJ2Ryb3AtcmVhZHknIDogJyd9ICR7aXNDdXJyZW50UGMgPyAncGMtYWN0aXZlJyA6ICcnfSAke2lzSGxMaW5rZWQgPyAnaGwtbGlua2VkJyA6ICcnfSAke2lzRXJyb3JMaW5lID8gJ3Jvdy1lcnInIDogJyd9ICR7aXNMb29wTGluZSA/ICdyb3ctbG9vcCcgOiAnJ31cIlxuICAgICAgICAgICAgICAgICBkYXRhLWlkeD1cIiR7ci5pbmRleH1cIiBkYXRhLXNsb3QtaWQ9XCIke3Nsb3RJZH1cIiB0aXRsZT1cIiR7ZXNjYXBlSHRtbChvcERlc2MpfVwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImFzbS1hZGRyXCI+JHthZGRyfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJhc20tcGMtYXJyb3dcIj4ke2lzQ3VycmVudFBjID8gJ1x1MjVCNicgOiAnJ308L3NwYW4+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhc20tYm9keVwiPlxuICAgICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgICByLmlzRW1wdHlTbG90XG4gICAgICAgICAgICAgICAgICAgID8gYDxzcGFuIGNsYXNzPVwic2xvdC1wbGFjZWhvbGRlclwiPiR7Y2FuRHJvcEhlcmUgPyAnXHUyQjA3IFRhcCB0byBzbmFwIGJsb2NrIGhlcmUnIDogJ1sgRW1wdHkgQnJpZGdlIFNsb3QgXSd9PC9zcGFuPmBcbiAgICAgICAgICAgICAgICAgICAgOiBgPHNwYW4gY2xhc3M9XCJhc20tb3BcIj4ke2VzY2FwZUh0bWwoci5vcCEpfTwvc3Bhbj4ke3IuYXJnID8gYDxzcGFuIGNsYXNzPVwiYXNtLWFyZ1wiPiR7ZXNjYXBlSHRtbChyLmFyZyl9PC9zcGFuPmAgOiAnJ31gXG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgJHshci5pc0VtcHR5U2xvdCA/IGA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInNsb3QtY2xlYXJcIiBkYXRhLWNsZWFyLXNsb3Q9XCIke3Nsb3RJZH1cIiB0aXRsZT1cIlJlbW92ZSBibG9ja1wiPlx1MjcxNTwvYnV0dG9uPmAgOiBgPHNwYW4gY2xhc3M9XCJzbG90LWJhZGdlXCI+U0xPVDwvc3Bhbj5gfVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgYDtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImFzbS1yb3cgZmFtLSR7ZmFtfSAke2lzQ3VycmVudFBjID8gJ3BjLWFjdGl2ZScgOiAnJ30gJHtpc0hsTGlua2VkID8gJ2hsLWxpbmtlZCcgOiAnJ30gJHtyLmlzRWxpbWluYXRlZCA/ICdlbGltaW5hdGVkJyA6ICcnfSAke2hhc1VuY2F1Z2h0QnVnID8gJ2hhcy1idWcnIDogJyd9ICR7aXNFcnJvckxpbmUgPyAncm93LWVycicgOiAnJ30gJHtpc0xvb3BMaW5lID8gJ3Jvdy1sb29wJyA6ICcnfVwiXG4gICAgICAgICAgICAgICBkYXRhLWlkeD1cIiR7ci5pbmRleH1cIiB0aXRsZT1cIiR7ZXNjYXBlSHRtbChvcERlc2MpfVwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJhc20tYWRkclwiPiR7YWRkcn08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImFzbS1wYy1hcnJvd1wiPiR7aXNDdXJyZW50UGMgPyAnXHUyNUI2JyA6ICcnfTwvc3Bhbj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhc20tYm9keVwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImFzbS1vcFwiPiR7ZXNjYXBlSHRtbChyLm9wID8/ICcnKX08L3NwYW4+XG4gICAgICAgICAgICAgICR7ci5hcmcgPyBgPHNwYW4gY2xhc3M9XCJhc20tYXJnXCI+JHtlc2NhcGVIdG1sKHIuYXJnKX08L3NwYW4+YCA6ICcnfVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYXNtLXRhZ3NcIj5cbiAgICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgICBoYXNVbmNhdWdodEJ1Z1xuICAgICAgICAgICAgICAgICAgPyBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidWctZmxhZy1idG5cIiBkYXRhLWJ1Zy1pZD1cIiR7YnVnRGVmIS5pZH1cIj5cdUQ4M0RcdURDMUUgRmxhZyBCdWc8L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgICBoYXNDYXVnaHRCdWdcbiAgICAgICAgICAgICAgICAgID8gYDxzcGFuIGNsYXNzPVwiYmFkZ2UtY2F1Z2h0XCI+XHUyNzEzIEJVRyBGSVhFRDwvc3Bhbj5gXG4gICAgICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgICByLmlzRWxpbWluYXRlZCAmJiByLmRlZi5yZWR1bmRhbnRcbiAgICAgICAgICAgICAgICAgID8gYDxzcGFuIGNsYXNzPVwiYmFkZ2Utb3B0XCI+XHUyNkExIFNBVkVEIC0ke3IuZGVmLnJlZHVuZGFudC5jeWNsZXNTYXZlZFBlckV4ZWN9IENZQzwvc3Bhbj5gXG4gICAgICAgICAgICAgICAgICA6IHIuZGVmLnJlZHVuZGFudCAmJiB0aGlzLmxldmVsVmVyaWZpZWQgJiYgIXRoaXMub3B0aW1pemVkXG4gICAgICAgICAgICAgICAgICAgID8gYDxzcGFuIGNsYXNzPVwiYmFkZ2UtcmVkdW5kYW50XCI+UkVEVU5EQU5UIEZFVENIPC9zcGFuPmBcbiAgICAgICAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICAvLyBXaXJlIHVwIHNsb3QgY2xpY2sgKyBkcmFnLWFuZC1kcm9wXG4gICAgbGlzdEVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcuYXNtLXNsb3QnKS5mb3JFYWNoKChzbG90RWwpID0+IHtcbiAgICAgIGNvbnN0IHNsb3RJZCA9IHNsb3RFbC5kYXRhc2V0LnNsb3RJZCE7XG4gICAgICBzbG90RWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICBpZiAoKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50KS5jbG9zZXN0KCcuc2xvdC1jbGVhcicpKSByZXR1cm47XG4gICAgICAgIGlmICh0aGlzLnNlbGVjdGVkVHJheUJsb2NrSWQpIHtcbiAgICAgICAgICB0aGlzLnBsYWNlQmxvY2tJblNsb3Qoc2xvdElkLCB0aGlzLnNlbGVjdGVkVHJheUJsb2NrSWQpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMucGxhY2VkQmxvY2tzW3Nsb3RJZF0pIHtcbiAgICAgICAgICB0aGlzLmNsZWFyU2xvdChzbG90SWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHNsb3RFbC5hZGRFdmVudExpc3RlbmVyKCdkcmFnb3ZlcicsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc2xvdEVsLmNsYXNzTGlzdC5hZGQoJ2RyYWctb3ZlcicpO1xuICAgICAgfSk7XG4gICAgICBzbG90RWwuYWRkRXZlbnRMaXN0ZW5lcignZHJhZ2xlYXZlJywgKCkgPT4ge1xuICAgICAgICBzbG90RWwuY2xhc3NMaXN0LnJlbW92ZSgnZHJhZy1vdmVyJyk7XG4gICAgICB9KTtcbiAgICAgIHNsb3RFbC5hZGRFdmVudExpc3RlbmVyKCdkcm9wJywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzbG90RWwuY2xhc3NMaXN0LnJlbW92ZSgnZHJhZy1vdmVyJyk7XG4gICAgICAgIGNvbnN0IGJsb2NrSWQgPSBlLmRhdGFUcmFuc2Zlcj8uZ2V0RGF0YSgndGV4dC9wbGFpbicpIHx8IHRoaXMuc2VsZWN0ZWRUcmF5QmxvY2tJZDtcbiAgICAgICAgaWYgKGJsb2NrSWQpIHRoaXMucGxhY2VCbG9ja0luU2xvdChzbG90SWQsIGJsb2NrSWQpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBsaXN0RWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5zbG90LWNsZWFyJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICB0aGlzLmNsZWFyU2xvdChidG4uZGF0YXNldC5jbGVhclNsb3QhKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgbGlzdEVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuYnVnLWZsYWctYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICB0aGlzLmZsYWdVbmluaXRpYWxpemVkQnVnKGJ0bi5kYXRhc2V0LmJ1Z0lkISwgYnRuKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJIYXJkd2FyZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWdFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdody1yZWdpc3RlcnMnKTtcbiAgICBpZiAocmVnRWwpIHtcbiAgICAgIGNvbnN0IGZtdFJlZyA9ICh2OiBudW1iZXIgfCBudWxsKSA9PlxuICAgICAgICB2ID09PSBudWxsID8gYDxzcGFuIGNsYXNzPVwidW5pbml0LXZhbFwiPj8/PyBVTklOSVQ8L3NwYW4+YCA6IGA8c3BhbiBjbGFzcz1cInJlZy1udW1cIj4ke3Z9PC9zcGFuPmA7XG5cbiAgICAgIHJlZ0VsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInJlZy1jYXJkICR7dGhpcy5jcHUubGFzdFRvdWNoZWRSZWcgPT09ICdBJyA/ICdmbGFzaCcgOiAnJ30gJHt0aGlzLmNwdS5yZWdBID09PSBudWxsID8gJ2lzLXVuaW5pdCcgOiAnJ31cIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInJlZy1sYWJlbFwiPlJFRyBBPC9zcGFuPlxuICAgICAgICAgICR7Zm10UmVnKHRoaXMuY3B1LnJlZ0EpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJlZy1jYXJkICR7dGhpcy5jcHUubGFzdFRvdWNoZWRSZWcgPT09ICdCJyA/ICdmbGFzaCcgOiAnJ30gJHt0aGlzLmNwdS5yZWdCID09PSBudWxsID8gJ2lzLXVuaW5pdCcgOiAnJ31cIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInJlZy1sYWJlbFwiPlJFRyBCPC9zcGFuPlxuICAgICAgICAgICR7Zm10UmVnKHRoaXMuY3B1LnJlZ0IpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJlZy1jYXJkICR7dGhpcy5jcHUubGFzdFRvdWNoZWRSZWcgPT09ICdQQycgPyAnZmxhc2gnIDogJyd9XCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJyZWctbGFiZWxcIj5QQzwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInJlZy1udW1cIj4ke1N0cmluZyh0aGlzLmNwdS5wYykucGFkU3RhcnQoMiwgJzAnKX08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicmVnLWNhcmQgZmxhZ3MtY2FyZFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmVnLWxhYmVsXCI+RkxBR1M8L3NwYW4+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImZsYWctcGlsbHNcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZmxhZy1waWxsICR7dGhpcy5jcHUuZmxhZ1plcm8gPyAnb24nIDogJyd9XCI+Wjoke3RoaXMuY3B1LmZsYWdaZXJvID8gJzEnIDogJzAnfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZmxhZy1waWxsICR7dGhpcy5jcHUuZmxhZ05lZyA/ICdvbicgOiAnJ31cIj5OOiR7dGhpcy5jcHUuZmxhZ05lZyA/ICcxJyA6ICcwJ308L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICBjb25zdCBtZW1FbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdody1tZW1vcnknKTtcbiAgICBpZiAobWVtRWwpIHtcbiAgICAgIGNvbnN0IGVudHJpZXMgPSBPYmplY3QuZW50cmllcyh0aGlzLmNwdS5tZW1vcnkpO1xuICAgICAgY29uc3QgZXhwZWN0ZWQgPSB0aGlzLmxldmVsLnRlc3RzWzBdLmV4cGVjdGVkTWVtb3J5O1xuICAgICAgbWVtRWwuaW5uZXJIVE1MID0gZW50cmllc1xuICAgICAgICAubWFwKChbaywgdl0pID0+IHtcbiAgICAgICAgICBjb25zdCBpc1RhcmdldCA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHkuY2FsbChleHBlY3RlZCwgayk7XG4gICAgICAgICAgY29uc3QgbWF0Y2hlZCA9IGlzVGFyZ2V0ICYmIHRoaXMuY3B1LnN0YXR1cyA9PT0gJ2hhbHRlZCcgJiYgdiA9PT0gZXhwZWN0ZWRba107XG4gICAgICAgICAgY29uc3QgdG91Y2hlZCA9IHRoaXMuY3B1Lmxhc3RUb3VjaGVkTWVtID09PSBrO1xuICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWVtLWNlbGwgJHt0b3VjaGVkID8gJ2ZsYXNoJyA6ICcnfSAke21hdGNoZWQgPyAnbWF0Y2hlZCcgOiAnJ31cIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZW0ta2V5XCI+WyR7ZXNjYXBlSHRtbChrKX1dPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1lbS12YWxcIj4ke3Z9PC9zcGFuPlxuICAgICAgICAgICAgICAke2lzVGFyZ2V0ID8gYDxzcGFuIGNsYXNzPVwibWVtLWV4cFwiPmdvYWw6ICR7ZXhwZWN0ZWRba119PC9zcGFuPmAgOiAnJ31cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIGA7XG4gICAgICAgIH0pXG4gICAgICAgIC5qb2luKCcnKTtcbiAgICB9XG5cbiAgICAvLyBCaW5kIGV4ZWN1dGlvbiBidXR0b25zXG4gICAgY29uc3QgYnRuUnVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ydW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudCB8IG51bGw7XG4gICAgY29uc3QgYnRuU3RlcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RlcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50IHwgbnVsbDtcbiAgICBjb25zdCBidG5SZXNldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCB8IG51bGw7XG4gICAgY29uc3QgYnRuT3B0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1vcHRpbWl6ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50IHwgbnVsbDtcblxuICAgIGlmIChidG5SdW4pIHtcbiAgICAgIGJ0blJ1bi5kaXNhYmxlZCA9IHRoaXMuaXNBdXRvU3RlcHBpbmc7XG4gICAgICBidG5SdW4udGV4dENvbnRlbnQgPSB0aGlzLmlzQXV0b1N0ZXBwaW5nID8gJ1x1MjNGMyBSdW5uaW5nLi4uJyA6ICdcdTI1QjYgUnVuJztcbiAgICAgIGlmICghYnRuUnVuLmRhdGFzZXQuYm91bmQpIHtcbiAgICAgICAgYnRuUnVuLmRhdGFzZXQuYm91bmQgPSAnMSc7XG4gICAgICAgIGJ0blJ1bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMucnVuUHJvZ3JhbSgpKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoYnRuU3RlcCkge1xuICAgICAgYnRuU3RlcC5kaXNhYmxlZCA9IHRoaXMuaXNBdXRvU3RlcHBpbmc7XG4gICAgICBpZiAoIWJ0blN0ZXAuZGF0YXNldC5ib3VuZCkge1xuICAgICAgICBidG5TdGVwLmRhdGFzZXQuYm91bmQgPSAnMSc7XG4gICAgICAgIGJ0blN0ZXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnN0ZXBPbmNlTWFudWFsKCkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChidG5SZXNldCkge1xuICAgICAgaWYgKCFidG5SZXNldC5kYXRhc2V0LmJvdW5kKSB7XG4gICAgICAgIGJ0blJlc2V0LmRhdGFzZXQuYm91bmQgPSAnMSc7XG4gICAgICAgIGJ0blJlc2V0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5yZXNldEV4ZWN1dGlvbk9ubHkoKTtcbiAgICAgICAgICB0aGlzLnRvYXN0QmFubmVyID0gbnVsbDtcbiAgICAgICAgICB0aGlzLnJlbmRlcldvcmtzcGFjZSgpO1xuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoYnRuT3B0KSB7XG4gICAgICBjb25zdCBzaG93T3B0ID0gdGhpcy5sZXZlbC5oYXNPcHRpbWl6YXRpb24gJiYgdGhpcy5sZXZlbFZlcmlmaWVkICYmICF0aGlzLm9wdGltaXplZDtcbiAgICAgIGJ0bk9wdC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2hvd09wdCk7XG4gICAgICBpZiAoIWJ0bk9wdC5kYXRhc2V0LmJvdW5kKSB7XG4gICAgICAgIGJ0bk9wdC5kYXRhc2V0LmJvdW5kID0gJzEnO1xuICAgICAgICBidG5PcHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnRyaWdnZXJPcHRpbWl6YXRpb25QYXNzKCkpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQmFubmVycygpOiB2b2lkIHtcbiAgICBjb25zdCBzbG90ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLXNsb3QnKTtcbiAgICBpZiAoIXNsb3QpIHJldHVybjtcblxuICAgIGNvbnN0IHBhcnRzOiBzdHJpbmdbXSA9IFtdO1xuXG4gICAgaWYgKHRoaXMudG9hc3RCYW5uZXIpIHtcbiAgICAgIHBhcnRzLnB1c2goYFxuICAgICAgICA8ZGl2IGNsYXNzPVwidG9hc3QtY2FyZCB0b2FzdC0ke3RoaXMudG9hc3RCYW5uZXIua2luZH1cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidG9hc3QtaGVhZFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0b2FzdC1iYWRnZVwiPiR7ZXNjYXBlSHRtbCh0aGlzLnRvYXN0QmFubmVyLmJhZGdlKX08L3NwYW4+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInRvYXN0LWNsb3NlXCIgaWQ9XCJidG4tY2xvc2UtdG9hc3RcIj5cdTI3MTU8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidG9hc3QtdGl0bGVcIj4ke2VzY2FwZUh0bWwodGhpcy50b2FzdEJhbm5lci50aXRsZSl9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRvYXN0LWJvZHlcIj4ke2VzY2FwZUh0bWwodGhpcy50b2FzdEJhbm5lci5ib2R5KX08L2Rpdj5cbiAgICAgICAgICAke3RoaXMudG9hc3RCYW5uZXIubm90ZSA/IGA8ZGl2IGNsYXNzPVwidG9hc3Qtbm90ZVwiPiR7ZXNjYXBlSHRtbCh0aGlzLnRvYXN0QmFubmVyLm5vdGUpfTwvZGl2PmAgOiAnJ31cbiAgICAgICAgPC9kaXY+XG4gICAgICBgKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy52aWN0b3J5QmFubmVyKSB7XG4gICAgICBwYXJ0cy5wdXNoKGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInZpY3RvcnktYmFyXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInZpY3RvcnktdGV4dFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInZpY3RvcnktdGl0bGVcIj5cdTI3MTMgJHtlc2NhcGVIdG1sKHRoaXMudmljdG9yeUJhbm5lci50aXRsZSl9PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidmljdG9yeS1kZXRhaWxcIj4ke2VzY2FwZUh0bWwodGhpcy52aWN0b3J5QmFubmVyLmRldGFpbCl9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInZpY3RvcnktYWN0aW9uc1wiPlxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgdGhpcy52aWN0b3J5QmFubmVyLmNhbk9wdGltaXplXG4gICAgICAgICAgICAgICAgPyBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tb3B0LWN0YVwiIGlkPVwiYnRuLXZpYy1vcHRcIj5cdTI2QTEgT3B0aW1pemUhPC9idXR0b24+YFxuICAgICAgICAgICAgICAgIDogJydcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICF0aGlzLnZpY3RvcnlCYW5uZXIuaXNGaW5hbExldmVsXG4gICAgICAgICAgICAgICAgPyBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tbmV4dC1sdmxcIiBpZD1cImJ0bi1uZXh0LWxldmVsXCI+TmV4dCBMZXZlbCBcdTIxOTI8L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgOiBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tbmV4dC1sdmxcIiBpZD1cImJ0bi1yZXBsYXktYWxsXCI+UGxheSBBZ2FpbiBcdTIxQkE8L2J1dHRvbj5gXG4gICAgICAgICAgICB9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYCk7XG4gICAgfVxuXG4gICAgc2xvdC5pbm5lckhUTUwgPSBwYXJ0cy5qb2luKCcnKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtdG9hc3QnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnRvYXN0QmFubmVyID0gbnVsbDtcbiAgICAgIHRoaXMucmVuZGVyQmFubmVycygpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdmljLW9wdCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMudHJpZ2dlck9wdGltaXphdGlvblBhc3MoKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtbGV2ZWwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5sb2FkTGV2ZWwodGhpcy5jdXJyZW50TGV2ZWxJZHggKyAxLCB0cnVlKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcGxheS1hbGwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5sb2FkTGV2ZWwoMCwgZmFsc2UpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICBjb25zdCBiYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFyJyk7XG4gICAgaWYgKCFiYXIpIHJldHVybjtcblxuICAgIC8vIENsZWFyIHByZXZpb3VzIHB1bHNlIGhpZ2hsaWdodFxuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJy50dXQtcHVsc2UnKS5mb3JFYWNoKChlbCkgPT4gZWwuY2xhc3NMaXN0LnJlbW92ZSgndHV0LXB1bHNlJykpO1xuXG4gICAgY29uc3Qgc3RlcHMgPSB0aGlzLmxldmVsLnR1dG9yaWFsO1xuICAgIGlmIChcbiAgICAgIHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHxcbiAgICAgICFzdGVwcyB8fFxuICAgICAgdGhpcy50dXRvcmlhbERpc21pc3NlZCB8fFxuICAgICAgdGhpcy53aXphcmRPcGVuIHx8XG4gICAgICB0aGlzLmxldmVsVmVyaWZpZWRcbiAgICApIHtcbiAgICAgIGJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBzdGVwID0gc3RlcHNbdGhpcy50dXRvcmlhbFN0ZXBJZHhdO1xuICAgIGlmICghc3RlcCkge1xuICAgICAgYmFyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBiYXIuaW5uZXJIVE1MID0gYFxuICAgICAgPHNwYW4gY2xhc3M9XCJ0dXQtYmFkZ2VcIj5UVVRPUklBTCAke3RoaXMudHV0b3JpYWxTdGVwSWR4ICsgMX0vJHtzdGVwcy5sZW5ndGh9PC9zcGFuPlxuICAgICAgPGRpdiBjbGFzcz1cInR1dC1jb3B5XCI+XG4gICAgICAgIDxzdHJvbmc+JHtlc2NhcGVIdG1sKHN0ZXAudGl0bGUpfTo8L3N0cm9uZz4gJHtlc2NhcGVIdG1sKHN0ZXAuYm9keSl9XG4gICAgICA8L2Rpdj5cbiAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwidHV0LXNraXBcIiBpZD1cImJ0bi1za2lwLXR1dFwiPkhpZGU8L2J1dHRvbj5cbiAgICBgO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1za2lwLXR1dCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMudHV0b3JpYWxEaXNtaXNzZWQgPSB0cnVlO1xuICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgdGFyZ2V0ID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oc3RlcC50YXJnZXRTZWxlY3Rvcik7XG4gICAgaWYgKHRhcmdldCkge1xuICAgICAgdGFyZ2V0LmNsYXNzTGlzdC5hZGQoJ3R1dC1wdWxzZScpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyT3ZlcmxheXMoKTogdm9pZCB7XG4gICAgLy8gMS4gQ29uY2VwdCBXaXphcmQgTW9kYWxcbiAgICBjb25zdCB3aXpFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aXphcmQtbW9kYWwnKTtcbiAgICBpZiAod2l6RWwpIHtcbiAgICAgIGlmICh0aGlzLndpemFyZE9wZW4gJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICBjb25zdCBzbGlkZXMgPSB0aGlzLmxldmVsLndpemFyZDtcbiAgICAgICAgY29uc3Qgc2xpZGUgPSBzbGlkZXNbdGhpcy53aXphcmRTbGlkZUlkeF0gPz8gc2xpZGVzWzBdO1xuICAgICAgICBjb25zdCBpc0xhc3QgPSB0aGlzLndpemFyZFNsaWRlSWR4ID49IHNsaWRlcy5sZW5ndGggLSAxO1xuICAgICAgICB3aXpFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgd2l6RWwuaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIHdpemFyZC1jYXJkXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFkZ2VcIj4ke2VzY2FwZUh0bWwoc2xpZGUuYmFkZ2UpfTwvZGl2PlxuICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2VzY2FwZUh0bWwoc2xpZGUudGl0bGUpfTwvaDI+XG4gICAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke2VzY2FwZUh0bWwoc2xpZGUuYm9keSl9PC9wPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImFuYWxvZ3ktYm94XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYW5hbG9neS1sYWJlbFwiPkV2ZXJ5ZGF5IEFuYWxvZ3k6PC9zcGFuPlxuICAgICAgICAgICAgICAke2VzY2FwZUh0bWwoc2xpZGUuYW5hbG9neSl9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgICBzbGlkZS52b2NhYlRlcm1cbiAgICAgICAgICAgICAgICAgID8gYDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXZvY2FiLWxpbmtcIiBpZD1cImJ0bi13aXotdm9jYWJcIj5cdUQ4M0RcdURDRDYgRGVmaW5lIFwiJHtlc2NhcGVIdG1sKHNsaWRlLnZvY2FiVGVybSl9XCI8L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgICA6ICc8c3Bhbj48L3NwYW4+J1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBpZD1cImJ0bi13aXotbmV4dFwiPiR7aXNMYXN0ID8gJ0dvdCBJdCEgTGV0XHUyMDE5cyBCdWlsZCcgOiAnTmV4dCBcdTIxOTInfTwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4td2l6LW5leHQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgaWYgKGlzTGFzdCkge1xuICAgICAgICAgICAgdGhpcy5jbG9zZVdpemFyZCgpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICAgICAgdGhpcy53aXphcmRTbGlkZUlkeCArPSAxO1xuICAgICAgICAgICAgdGhpcy5yZW5kZXJPdmVybGF5cygpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4td2l6LXZvY2FiJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5nbG9zc2FyeUhpZ2hsaWdodFRlcm0gPSBzbGlkZS52b2NhYlRlcm0gPz8gbnVsbDtcbiAgICAgICAgICB0aGlzLmdsb3NzYXJ5T3BlbiA9IHRydWU7XG4gICAgICAgICAgdGhpcy5yZW5kZXJPdmVybGF5cygpO1xuICAgICAgICB9KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHdpekVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIEluZmluaXRlIExvb3AgVGltZW91dCBXYXJuaW5nIE1vZGFsXG4gICAgY29uc3QgdG9FbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aW1lb3V0LW1vZGFsJyk7XG4gICAgaWYgKHRvRWwpIHtcbiAgICAgIGlmICh0aGlzLnRpbWVvdXRNb2RhbE9wZW4pIHtcbiAgICAgICAgdG9FbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgdG9FbC5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgdGltZW91dC1jYXJkXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFkZ2UgZGFuZ2VyXCI+XHUyM0YxIFdBVENIRE9HIFRJTUVPVVQgV0FSTklORzwvZGl2PlxuICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5JbmZpbml0ZSBMb29wIERldGVjdGVkIFx1MjAxNCBFeGVjdXRpb24gRnJvemVuITwvaDI+XG4gICAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgICAgICAgWW91ciBwcm9ncmFtIHJhbiBmb3IgPHN0cm9uZz4ke3RoaXMubGV2ZWwubWF4U3RlcHN9IHN0ZXBzPC9zdHJvbmc+IHdpdGhvdXQgcmVhY2hpbmcgPGNvZGU+SEFMVDwvY29kZT4uXG4gICAgICAgICAgICAgIE91ciBoYXJkd2FyZSB3YXRjaGRvZyBmcm96ZSB0aGUgQ1BVIHNhZmVseSBiZWZvcmUgaXQgY291bGQgaGFuZyBvciBjcmFzaCFcbiAgICAgICAgICAgIDwvcD5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhbmFsb2d5LWJveCBkYW5nZXItYm94XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYW5hbG9neS1sYWJlbFwiPldoeSBkaWQgdGhpcyBoYXBwZW4/PC9zcGFuPlxuICAgICAgICAgICAgICBBIDxjb2RlPkpVTVA8L2NvZGU+IGluc3RydWN0aW9uIGtlcHQgc2VuZGluZyB0aGUgUHJvZ3JhbSBDb3VudGVyIGJhY2t3YXJkIGJlZm9yZSB0aGUgZXhpdCBjb25kaXRpb24gKDxjb2RlPkpVTVBfWkVSTzwvY29kZT4pIGNvdWxkIGJyZWFrIG91dCBvZiB0aGUgbG9vcC4gQ2hlY2sgdGhlIHJlZCBoaWdobGlnaHRlZCBsaW5lcyBhbmQgc3dhcCB5b3VyIGp1bXAgdGFyZ2V0IVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXZvY2FiLWxpbmtcIiBpZD1cImJ0bi10by12b2NhYlwiPlx1RDgzRFx1RENENiBXaGF0IGlzIGFuIEluZmluaXRlIExvb3A/PC9idXR0b24+XG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBpZD1cImJ0bi10by1maXhcIj5cdTIxQkEgUmVzZXQgJiBGaXggSnVtcDwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdG8tZml4Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy50aW1lb3V0TW9kYWxPcGVuID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5yZXNldEV4ZWN1dGlvbk9ubHkoKTtcbiAgICAgICAgICB0aGlzLnJlbmRlcldvcmtzcGFjZSgpO1xuICAgICAgICAgIHRoaXMucmVuZGVyT3ZlcmxheXMoKTtcbiAgICAgICAgfSk7XG4gICAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdG8tdm9jYWInKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgICAgICB0aGlzLmdsb3NzYXJ5SGlnaGxpZ2h0VGVybSA9ICdJbmZpbml0ZSBMb29wJztcbiAgICAgICAgICB0aGlzLmdsb3NzYXJ5T3BlbiA9IHRydWU7XG4gICAgICAgICAgdGhpcy5yZW5kZXJPdmVybGF5cygpO1xuICAgICAgICB9KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRvRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gQWNjZXNzaWJsZSBLLTEyIEdsb3NzYXJ5IE1vZGFsXG4gICAgY29uc3QgZ2xFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1tb2RhbCcpO1xuICAgIGlmIChnbEVsKSB7XG4gICAgICBpZiAodGhpcy5nbG9zc2FyeU9wZW4pIHtcbiAgICAgICAgZ2xFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgZ2xFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgZ2xvc3NhcnktY2FyZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWhlYWRcIj5cbiAgICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFkZ2VcIj5LXHUyMDEzMTIgUVVJQ0sgUkVGRVJFTkNFPC9kaXY+XG4gICAgICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5TaWxpY29uICYgQ29tcGlsZXIgR2xvc3Nhcnk8L2gyPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tY2xvc2UtbW9kYWxcIiBpZD1cImJ0bi1jbG9zZS1nbG9zc2FyeVwiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktbGlzdFwiPlxuICAgICAgICAgICAgICAke0dMT1NTQVJZLm1hcCgoZykgPT4ge1xuICAgICAgICAgICAgICAgIGNvbnN0IGhpID1cbiAgICAgICAgICAgICAgICAgIHRoaXMuZ2xvc3NhcnlIaWdobGlnaHRUZXJtICYmXG4gICAgICAgICAgICAgICAgICBnLnRlcm0udG9Mb3dlckNhc2UoKSA9PT0gdGhpcy5nbG9zc2FyeUhpZ2hsaWdodFRlcm0udG9Mb3dlckNhc2UoKTtcbiAgICAgICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW0gJHtoaSA/ICdoaWdobGlnaHRlZCcgOiAnJ31cIj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsLWl0ZW0tdG9wXCI+XG4gICAgICAgICAgICAgICAgICAgICAgPHN0cm9uZyBjbGFzcz1cImdsLXRlcm1cIj4ke2VzY2FwZUh0bWwoZy50ZXJtKX08L3N0cm9uZz5cbiAgICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImdsLWNhdFwiPiR7ZXNjYXBlSHRtbChnLmNhdGVnb3J5KX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgICA8cCBjbGFzcz1cImdsLWRlZlwiPiR7ZXNjYXBlSHRtbChnLnNob3J0RGVmKX08L3A+XG4gICAgICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwiZ2wtYW5hbG9neVwiPlx1RDgzRFx1RENBMSAke2VzY2FwZUh0bWwoZy5hbmFsb2d5KX08L3A+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICBgO1xuICAgICAgICAgICAgICB9KS5qb2luKCcnKX1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWdsb3NzYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5nbG9zc2FyeU9wZW4gPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLnJlbmRlck92ZXJsYXlzKCk7XG4gICAgICAgIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2xFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLnJhZklkKTtcbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmU/LigpO1xuICAgIHRoaXMuY2FudmFzUmVuZGVyZXIuZGlzcG9zZSgpO1xuICAgIHRoaXMuc291bmQuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgU3ludGF4VG9TaWxpY29uR2FtZSB9IGZyb20gJy4vZ2FtZSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gRmFsbGJhY2sgaWYgZm9udHMgQVBJIHVuYXZhaWxhYmxlXG4gIH1cblxuICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2lyY3VpdC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGw7XG4gIGlmICghY2FudmFzKSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICNjaXJjdWl0LWNhbnZhcyBlbGVtZW50Jyk7XG4gIH1cblxuICBjb25zdCBnYW1lID0gbmV3IFN5bnRheFRvU2lsaWNvbkdhbWUoY2FudmFzKTtcbiAgYXdhaXQgZ2FtZS5ib290KCk7XG59XG5cbmJvb3RzdHJhcCgpLmNhdGNoKChlcnIpID0+IHtcbiAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGJvb3QgU3ludGF4IHRvIFNpbGljb246JywgZXJyKTtcbn0pO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFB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QkFBZ0I7QUFDckQsVUFBSSxNQUFNO0FBQ1IsWUFBSSxLQUFLLGNBQWM7QUFDckIsZUFBSyxVQUFVLE9BQU8sUUFBUTtBQUM5QixlQUFLLFlBQVk7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxnQkFVVCxTQUFTLElBQUksQ0FBQyxNQUFNO0FBQ3BCLGtCQUFNLEtBQ0osS0FBSyx5QkFDTCxFQUFFLEtBQUssWUFBWSxNQUFNLEtBQUssc0JBQXNCLFlBQVk7QUFDbEUsbUJBQU87QUFBQSw4Q0FDdUIsS0FBSyxnQkFBZ0IsRUFBRTtBQUFBO0FBQUEsZ0RBRXJCLFdBQVcsRUFBRSxJQUFJLENBQUM7QUFBQSw2Q0FDckIsV0FBVyxFQUFFLFFBQVEsQ0FBQztBQUFBO0FBQUEsd0NBRTNCLFdBQVcsRUFBRSxRQUFRLENBQUM7QUFBQSxzREFDZixXQUFXLEVBQUUsT0FBTyxDQUFDO0FBQUE7QUFBQTtBQUFBLFVBR3RELENBQUMsRUFBRSxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUlqQixtQkFBUyxlQUFlLG9CQUFvQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDN0UsaUJBQUssTUFBTSxVQUFVO0FBQ3JCLGlCQUFLLGVBQWU7QUFDcEIsaUJBQUssZUFBZTtBQUFBLFVBQ3RCLENBQUM7QUFBQSxRQUNILE9BQU87QUFDTCxlQUFLLFVBQVUsSUFBSSxRQUFRO0FBQUEsUUFDN0I7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRU8sVUFBZ0I7QUFDckIsMkJBQXFCLEtBQUssS0FBSztBQUMvQixXQUFLLHNCQUFzQjtBQUMzQixXQUFLLGVBQWUsUUFBUTtBQUM1QixXQUFLLE1BQU0sUUFBUTtBQUFBLElBQ3JCO0FBQUEsRUFDRjs7O0FDaHpDQSxpQkFBZSxZQUEyQjtBQUN4QyxRQUFJO0FBQ0YsWUFBTSxTQUFTLE1BQU07QUFBQSxJQUN2QixRQUFRO0FBQUEsSUFFUjtBQUVBLFVBQU0sU0FBUyxTQUFTLGVBQWUsZ0JBQWdCO0FBQ3ZELFFBQUksQ0FBQyxRQUFRO0FBQ1gsWUFBTSxJQUFJLE1BQU0saUNBQWlDO0FBQUEsSUFDbkQ7QUFFQSxVQUFNLE9BQU8sSUFBSSxvQkFBb0IsTUFBTTtBQUMzQyxVQUFNLEtBQUssS0FBSztBQUFBLEVBQ2xCO0FBRUEsWUFBVSxFQUFFLE1BQU0sQ0FBQyxRQUFRO0FBQ3pCLFlBQVEsTUFBTSxxQ0FBcUMsR0FBRztBQUFBLEVBQ3hELENBQUM7IiwKICAibmFtZXMiOiBbXQp9Cg==
