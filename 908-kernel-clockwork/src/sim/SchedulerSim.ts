import {
  CONCEPT_TIPS,
  PROCESS_TEMPLATES,
  RESOURCE_PAIRS,
  SHIFTS,
} from '../config/shifts';
import {
  ConceptId,
  ConceptTooltip,
  DeadlockState,
  MemoryPage,
  PriorityLevel,
  ProcessLaneState,
  ShiftConfig,
  SimEvent,
} from '../types';

const TIMELINE_SLOTS = 28;
const SLICE_SAMPLE_INTERVAL = 0.14; // seconds per timeline block

export class SchedulerSim {
  public shift: ShiftConfig = SHIFTS[0];
  public lanes: ProcessLaneState[] = [];
  public activeLane = 0;
  public stability = 100;
  public score = 0;
  public elapsed = 0;
  public timeRemaining = 55;
  public totalSwitches = 0;
  public totalSwaps = 0;
  public deadlocksBroken = 0;
  public totalTasksCompleted = 0;
  public msClock = 0;
  public cpuUtilization = 100;
  public contextSwitchFlash = 0;

  public ramSlots: Array<MemoryPage | null> = [];
  public diskSwappedCount = 0;
  public ramOverflowFlash = 0;

  public deadlock: DeadlockState | null = null;
  public activeTooltip: ConceptTooltip | null = null;

  public isFinished = false;
  public outcome: 'none' | 'victory' | 'panic' = 'none';
  public panicReason = '';

  // Internal timers
  private sliceSampleAcc = 0;
  private nextPageId = 1;
  private ramAllocAcc = 0;
  private deadlockAcc = 0;
  private starveSoundAcc = 0;
  private seenConcepts = new Set<ConceptId>();
  private tourStage = 0; // 0 = off, 1..3 = Shift 1 guided tour steps
  private attractSwitchAcc = 0;
  private attractSwapAcc = 0;

  constructor() {
    this.startShift(1, false);
  }

  public startShift(shiftId: number, resetConcepts = false): SimEvent[] {
    const found = SHIFTS.find((s) => s.id === shiftId) ?? SHIFTS[0];
    this.shift = found;
    if (resetConcepts) {
      this.seenConcepts.clear();
    }

    this.lanes = found.lanes.map((kind, idx) => {
      const tpl = PROCESS_TEMPLATES[kind];
      const priority: PriorityLevel = idx === 0 ? 'HIGH' : idx === 1 ? 'MED' : 'LOW';
      return {
        id: idx,
        kind,
        name: tpl.name,
        shortName: tpl.shortName,
        iconFrame: tpl.iconFrame,
        color: tpl.color,
        hex: tpl.hex,
        buffer: 84 - idx * 6,
        progress: 12 + idx * 8,
        priority,
        tasksCompleted: 0,
        isStarved: false,
        isDeadlocked: false,
        heldResource: null,
        wantedResource: null,
        timeline: new Array(TIMELINE_SLOTS).fill(0),
        ramAllocTimer: 0,
        lastActiveAge: 0,
      };
    });

    this.activeLane = 0;
    this.stability = 100;
    this.score = 0;
    this.elapsed = 0;
    this.timeRemaining = found.durationSec;
    this.totalSwitches = 0;
    this.totalSwaps = 0;
    this.deadlocksBroken = 0;
    this.totalTasksCompleted = 0;
    this.msClock = 0;
    this.cpuUtilization = 96;
    this.contextSwitchFlash = 0;

    this.ramSlots = new Array(found.ramSlotCount).fill(null);
    this.diskSwappedCount = 0;
    this.ramOverflowFlash = 0;
    this.deadlock = null;
    this.activeTooltip = null;
    this.isFinished = false;
    this.outcome = 'none';
    this.panicReason = '';

    this.sliceSampleAcc = 0;
    this.ramAllocAcc = 0;
    this.deadlockAcc = found.enableDeadlocks ? found.deadlockInterval * 0.45 : 0;
    this.starveSoundAcc = 0;

    const events: SimEvent[] = [];

    // Pre-populate a few RAM blocks if RAM is enabled
    if (found.enableRam) {
      this.allocateRamPage(0, 'active');
      this.allocateRamPage(1, 'idle');
      this.allocateRamPage(2, 'active');
      if (this.lanes.length > 3) {
        this.allocateRamPage(3, 'idle');
      }
    }

    // Start guided tour on Shift 1, or show new-concept tip for Shift 2/3
    if (found.hasGuidedTour) {
      this.tourStage = 1;
      this.activeTooltip = {
        id: 'tour',
        title: 'Welcome to Kernel Clockwork!',
        body: 'You are the OS Kernel! Your single CPU Core must share milliseconds across Music, Video Call, and File Download so none of them freeze.',
        target: 'cpu',
        actionHint: 'Tap "Next" to try your first Context Switch.',
        stepIndex: 1,
        totalSteps: 3,
      };
      events.push({ type: 'tooltip', tooltip: this.activeTooltip });
    } else {
      this.tourStage = 0;
      if (found.enableRam && !found.enableDeadlocks && !this.seenConcepts.has('virtual_memory')) {
        this.seenConcepts.add('virtual_memory');
        const tip = CONCEPT_TIPS.virtual_memory;
        this.activeTooltip = { id: 'virtual_memory', ...tip };
        events.push({ type: 'tooltip', tooltip: this.activeTooltip });
      }
    }

    return events;
  }

  public getRamUsed(): number {
    let count = 0;
    for (const s of this.ramSlots) {
      if (s !== null) count++;
    }
    return count;
  }

  public getIdleRamSlots(): MemoryPage[] {
    const out: MemoryPage[] = [];
    for (const s of this.ramSlots) {
      if (s && s.state === 'idle') out.push(s);
    }
    return out;
  }

  public selectLane(laneId: number): SimEvent[] {
    if (this.isFinished) return [];
    if (laneId < 0 || laneId >= this.lanes.length) return [];
    const events: SimEvent[] = [];

    if (this.activeLane !== laneId) {
      this.activeLane = laneId;
      this.totalSwitches++;
      this.contextSwitchFlash = 1;
      this.score += 5;
      events.push({ type: 'context_switch', laneId });

      // Advance guided tour step 2 if waiting for a switch to lane 1
      if (this.tourStage === 2) {
        this.tourStage = 3;
        this.activeTooltip = {
          id: 'tour',
          title: 'Awesome Context Switch!',
          body: 'See how the glowing timeline tracks each app’s millisecond turns? Keep every patience bar out of the red—tap ▲ on a lane to boost its priority!',
          target: 'lane0',
          actionHint: 'Tap "Got it!" to run the desk!',
          stepIndex: 3,
          totalSteps: 3,
        };
        events.push({ type: 'tooltip', tooltip: this.activeTooltip });
      }
    }
    return events;
  }

  public cycleLane(delta: number): SimEvent[] {
    if (this.lanes.length === 0) return [];
    const next = (this.activeLane + delta + this.lanes.length) % this.lanes.length;
    return this.selectLane(next);
  }

  public boostPriority(laneId: number): SimEvent[] {
    if (this.isFinished || laneId < 0 || laneId >= this.lanes.length) return [];
    // Set target lane to HIGH, demote any previous HIGH to MED
    for (const lane of this.lanes) {
      if (lane.id === laneId) {
        lane.priority = 'HIGH';
      } else if (lane.priority === 'HIGH') {
        lane.priority = 'MED';
      }
    }
    const events = this.selectLane(laneId);
    if (!this.seenConcepts.has('priority') && this.tourStage === 0 && !this.activeTooltip) {
      this.seenConcepts.add('priority');
      this.activeTooltip = { id: 'priority', ...CONCEPT_TIPS.priority };
      events.push({ type: 'tooltip', tooltip: this.activeTooltip });
    }
    return events;
  }

  public dismissTooltip(): SimEvent[] {
    if (!this.activeTooltip) return [];
    const events: SimEvent[] = [];
    if (this.tourStage === 1) {
      this.tourStage = 2;
      this.activeTooltip = {
        id: 'tour',
        title: 'Try a Context Switch!',
        body: 'Tap the Video Call lane (or press key 2) to move the CPU Core beam. Watch its patience meter refill and its timeline light up!',
        target: 'lane1',
        actionHint: 'Tap Lane 2 (Video Call) or press 2',
        stepIndex: 2,
        totalSteps: 3,
      };
      events.push({ type: 'tooltip', tooltip: this.activeTooltip });
      return events;
    }
    if (this.tourStage === 2) {
      // Allow skipping directly to step 3 if user clicks Next
      this.tourStage = 3;
      this.activeTooltip = {
        id: 'tour',
        title: 'Watch the Patience Bars!',
        body: 'Music skips fastest when ignored, while Downloads are patient. Keep every bar green until the shift timer finishes!',
        target: 'lane0',
        actionHint: 'Tap "Got it!" to start!',
        stepIndex: 3,
        totalSteps: 3,
      };
      events.push({ type: 'tooltip', tooltip: this.activeTooltip });
      return events;
    }
    this.tourStage = 0;
    this.activeTooltip = null;
    return events;
  }

  public swapRamSlot(slotIndex: number): SimEvent[] {
    if (this.isFinished || !this.shift.enableRam) return [];
    if (slotIndex < 0 || slotIndex >= this.ramSlots.length) return [];
    const page = this.ramSlots[slotIndex];
    if (!page || page.state !== 'idle') return [];

    this.ramSlots[slotIndex] = null;
    this.diskSwappedCount++;
    this.totalSwaps++;
    this.score += 35;
    this.stability = Math.min(100, this.stability + 2.5);

    // Dismiss virtual memory tip once the player performs their first swap
    if (this.activeTooltip?.id === 'virtual_memory') {
      this.activeTooltip = null;
    }

    return [
      {
        type: 'page_swapped',
        slotIndex,
        laneId: page.ownerLaneId,
        color: page.ownerColor,
        label: page.ownerLabel,
      },
    ];
  }

  public swapAnyIdlePage(): SimEvent[] {
    const idle = this.getIdleRamSlots();
    if (idle.length === 0) return [];
    // Pick oldest idle page
    idle.sort((a, b) => b.idleAge - a.idleAge);
    return this.swapRamSlot(idle[0].slotIndex);
  }

  public breakDeadlock(): SimEvent[] {
    if (this.isFinished || !this.deadlock) return [];
    const dl = this.deadlock;
    const laneA = this.lanes[dl.laneA];
    const laneB = this.lanes[dl.laneB];
    if (laneA) {
      laneA.isDeadlocked = false;
      laneA.heldResource = null;
      laneA.wantedResource = null;
      laneA.buffer = Math.min(100, laneA.buffer + 12);
    }
    if (laneB) {
      laneB.isDeadlocked = false;
      laneB.heldResource = null;
      laneB.wantedResource = null;
      laneB.buffer = Math.min(100, laneB.buffer + 12);
    }
    this.deadlock = null;
    this.deadlocksBroken++;
    this.score += 85;
    this.stability = Math.min(100, this.stability + 6);

    if (this.activeTooltip?.id === 'deadlock') {
      this.activeTooltip = null;
    }

    return [{ type: 'deadlock_broken', laneId: dl.laneA }];
  }

  private allocateRamPage(laneId: number, initialState: 'active' | 'idle' = 'active'): boolean {
    const freeIdx = this.ramSlots.findIndex((s) => s === null);
    if (freeIdx === -1) return false;
    const lane = this.lanes[laneId];
    if (!lane) return false;
    this.ramSlots[freeIdx] = {
      id: this.nextPageId++,
      slotIndex: freeIdx,
      ownerLaneId: laneId,
      ownerColor: lane.color,
      ownerLabel: lane.shortName.slice(0, 3).toUpperCase(),
      state: initialState,
      idleAge: initialState === 'idle' ? 3 : 0,
    };
    return true;
  }

  private triggerDeadlock(): SimEvent[] {
    if (this.deadlock || this.lanes.length < 2) return [];
    const events: SimEvent[] = [];
    // Pick two distinct lanes (prefer non-active + active or two adjacent)
    const idxA = Math.floor(Math.random() * this.lanes.length);
    const idxB = (idxA + 1 + Math.floor(Math.random() * (this.lanes.length - 1))) % this.lanes.length;
    const pair = RESOURCE_PAIRS[Math.floor(Math.random() * RESOURCE_PAIRS.length)];
    const dur = Math.max(7.2, this.shift.deadlockDuration - (this.shift.durationSec === 0 ? Math.min(2.5, this.elapsed * 0.015) : 0));

    this.deadlock = {
      laneA: idxA,
      laneB: idxB,
      resourceA: pair[0],
      resourceB: pair[1],
      timer: dur,
      maxTimer: dur,
    };

    const la = this.lanes[idxA];
    const lb = this.lanes[idxB];
    la.isDeadlocked = true;
    la.heldResource = pair[0];
    la.wantedResource = pair[1];
    lb.isDeadlocked = true;
    lb.heldResource = pair[1];
    lb.wantedResource = pair[0];

    events.push({ type: 'deadlock_start', laneId: idxA });

    if (!this.seenConcepts.has('deadlock')) {
      this.seenConcepts.add('deadlock');
      this.activeTooltip = { id: 'deadlock', ...CONCEPT_TIPS.deadlock };
      events.push({ type: 'tooltip', tooltip: this.activeTooltip });
    }
    return events;
  }

  /** Gentle live background demo while on the title screen */
  public stepAttract(dt: number): SimEvent[] {
    const events: SimEvent[] = [];
    this.msClock += dt * 1000;
    this.contextSwitchFlash = Math.max(0, this.contextSwitchFlash - dt * 3.5);
    this.attractSwitchAcc += dt;
    if (this.attractSwitchAcc >= 1.35) {
      this.attractSwitchAcc = 0;
      this.activeLane = (this.activeLane + 1) % this.lanes.length;
      this.contextSwitchFlash = 1;
    }

    this.sliceSampleAcc += dt;
    if (this.sliceSampleAcc >= SLICE_SAMPLE_INTERVAL) {
      this.sliceSampleAcc -= SLICE_SAMPLE_INTERVAL;
      for (const lane of this.lanes) {
        lane.timeline.shift();
        lane.timeline.push(lane.id === this.activeLane ? 1 : 0);
      }
    }

    for (const lane of this.lanes) {
      if (lane.id === this.activeLane) {
        lane.buffer = Math.min(96, lane.buffer + 16 * dt);
        lane.progress = (lane.progress + 14 * dt) % 100;
      } else {
        lane.buffer = Math.max(42, lane.buffer - 5 * dt);
      }
    }

    if (this.shift.enableRam) {
      this.attractSwapAcc += dt;
      if (this.attractSwapAcc >= 3.2) {
        this.attractSwapAcc = 0;
        const idle = this.getIdleRamSlots();
        if (idle.length > 0) {
          const slot = idle[0];
          this.ramSlots[slot.slotIndex] = null;
          events.push({
            type: 'page_swapped',
            slotIndex: slot.slotIndex,
            laneId: slot.ownerLaneId,
            color: slot.ownerColor,
            label: slot.ownerLabel,
          });
        } else {
          this.allocateRamPage(this.activeLane, 'idle');
        }
      }
    }
    return events;
  }

  public step(dt: number): SimEvent[] {
    if (this.isFinished) return [];
    const clampedDt = Math.min(dt, 0.1);
    const events: SimEvent[] = [];

    const readingSlowdown = this.activeTooltip ? 0.2 : 1.0;
    const simDt = clampedDt * readingSlowdown;

    this.elapsed += simDt;
    this.msClock += simDt * 1000;
    this.contextSwitchFlash = Math.max(0, this.contextSwitchFlash - clampedDt * 4.2);
    this.ramOverflowFlash = Math.max(0, this.ramOverflowFlash - clampedDt * 2.5);

    if (this.shift.durationSec > 0) {
      this.timeRemaining = Math.max(0, this.shift.durationSec - this.elapsed);
      if (this.timeRemaining <= 0) {
        this.isFinished = true;
        this.outcome = 'victory';
        this.score += Math.round(this.stability * 5);
        events.push({ type: 'victory' });
        return events;
      }
    }

    // Endless difficulty ramp
    const endlessRamp =
      this.shift.durationSec === 0 ? 1 + Math.min(0.42, this.elapsed * 0.0045) : 1.0;
    const ramUsed = this.getRamUsed();
    const ramFull = this.shift.enableRam && ramUsed >= this.ramSlots.length;
    const ramSpeedFactor = ramFull ? 0.55 : 1.0;

    // Sample scrolling timeline strips
    this.sliceSampleAcc += clampedDt;
    if (this.sliceSampleAcc >= SLICE_SAMPLE_INTERVAL) {
      this.sliceSampleAcc -= SLICE_SAMPLE_INTERVAL;
      for (const lane of this.lanes) {
        lane.timeline.shift();
        if (lane.isDeadlocked) {
          lane.timeline.push(2);
        } else if (lane.id === this.activeLane) {
          lane.timeline.push(1);
        } else {
          lane.timeline.push(0);
        }
      }
    }

    let starvedCount = 0;

    for (const lane of this.lanes) {
      const tpl = PROCESS_TEMPLATES[lane.kind];
      const priorityBonus = lane.priority === 'HIGH' ? 1.2 : lane.priority === 'MED' ? 1.0 : 0.9;

      if (lane.isDeadlocked) {
        // Deadlocked lanes cannot receive CPU work
        lane.buffer = Math.max(0, lane.buffer - tpl.drainRate * 0.45 * simDt);
        lane.isStarved = lane.buffer <= 0.1;
        if (lane.isStarved) starvedCount++;
        continue;
      }

      if (lane.id === this.activeLane) {
        lane.lastActiveAge = 0;
        lane.buffer = Math.min(100, lane.buffer + tpl.fillRate * priorityBonus * ramSpeedFactor * simDt);
        lane.progress += tpl.progressRate * priorityBonus * ramSpeedFactor * simDt;
        this.score += 4 * simDt;

        if (lane.progress >= 100) {
          lane.progress -= 100;
          lane.tasksCompleted++;
          this.totalTasksCompleted++;
          this.score += 50;
          this.stability = Math.min(100, this.stability + 3);
          events.push({ type: 'task_complete', laneId: lane.id });

          // Mark one of this lane's active RAM pages as idle when a job finishes
          if (this.shift.enableRam) {
            const ownActive = this.ramSlots.find(
              (p) => p && p.ownerLaneId === lane.id && p.state === 'active'
            );
            if (ownActive) ownActive.state = 'idle';
          }
        }
      } else {
        lane.lastActiveAge += simDt;
        const drain = tpl.drainRate * this.shift.drainMultiplier * endlessRamp * simDt;
        lane.buffer = Math.max(0, lane.buffer - drain);
      }

      lane.isStarved = lane.buffer <= 0.1;
      if (lane.isStarved) starvedCount++;
    }

    // Update CPU utilization telemetry
    const activeObj = this.lanes[this.activeLane];
    const targetUtil = activeObj && activeObj.isDeadlocked ? 18 : ramFull ? 64 : 94 + Math.sin(this.elapsed * 3) * 4;
    this.cpuUtilization += (targetUtil - this.cpuUtilization) * Math.min(1, clampedDt * 6);

    // Virtual Memory RAM allocation & idling
    if (this.shift.enableRam) {
      for (const page of this.ramSlots) {
        if (!page) continue;
        const owner = this.lanes[page.ownerLaneId];
        if (owner && owner.id !== this.activeLane && owner.lastActiveAge > 2.2) {
          page.idleAge += simDt;
          if (page.state === 'active' && page.idleAge > 2.4) {
            page.state = 'idle';
          }
        } else if (owner && owner.id === this.activeLane) {
          page.idleAge = Math.max(0, page.idleAge - simDt * 1.5);
        }
      }

      this.ramAllocAcc += simDt;
      const allocInterval = Math.max(2.6, this.shift.ramAllocInterval / endlessRamp);
      if (this.ramAllocAcc >= allocInterval) {
        this.ramAllocAcc = 0;
        const ok = this.allocateRamPage(this.activeLane, 'active');
        if (ok) {
          events.push({ type: 'page_allocated', laneId: this.activeLane });
          // Ensure at least one page becomes idle if RAM gets nearly full so player always has a valid swap
          if (this.getRamUsed() >= this.ramSlots.length - 1 && this.getIdleRamSlots().length === 0) {
            const candidate =
              this.ramSlots.find((p) => p && p.ownerLaneId !== this.activeLane) ??
              this.ramSlots.find((p) => p !== null);
            if (candidate) candidate.state = 'idle';
          }
        } else {
          // RAM overflow!
          this.ramOverflowFlash = 1;
          this.stability = Math.max(0, this.stability - 6.5);
          // Make sure at least 2 slots are idle so player can immediately recover
          let idled = this.getIdleRamSlots().length;
          for (const p of this.ramSlots) {
            if (p && p.state === 'active' && idled < 2) {
              p.state = 'idle';
              idled++;
            }
          }
          events.push({ type: 'ram_overflow' });
        }
      }

      // Gentle ongoing stability drain if RAM stays completely full
      if (ramFull) {
        this.stability = Math.max(0, this.stability - 2.6 * simDt);
      }
    }

    // Deadlock timer & spawning
    if (this.shift.enableDeadlocks) {
      if (this.deadlock) {
        // Pause deadlock countdown while the player is reading the first Deadlock explanation popup
        if (this.activeTooltip?.id !== 'deadlock') {
          this.deadlock.timer = Math.max(0, this.deadlock.timer - clampedDt);
          if (this.deadlock.timer <= 0) {
            this.stability = 0;
            this.isFinished = true;
            this.outcome = 'panic';
            this.panicReason = 'Circular Deadlock froze the system! Two processes waited on each other forever.';
            events.push({ type: 'panic', reason: this.panicReason });
            return events;
          }
        }
      } else {
        this.deadlockAcc += simDt;
        const dlInterval = Math.max(10.5, this.shift.deadlockInterval / endlessRamp);
        if (this.deadlockAcc >= dlInterval) {
          this.deadlockAcc = 0;
          events.push(...this.triggerDeadlock());
        }
      }
    }

    // Starvation stability drain
    if (starvedCount > 0) {
      this.stability = Math.max(0, this.stability - starvedCount * 5.8 * simDt);
      this.starveSoundAcc += clampedDt;
      if (this.starveSoundAcc >= 1.15) {
        this.starveSoundAcc = 0;
        events.push({ type: 'starve_tick' });
      }
    } else if (!ramFull && !this.deadlock) {
      // Gentle stability recovery when desk is running cleanly
      this.stability = Math.min(100, this.stability + 1.4 * simDt);
    }

    if (this.stability <= 0) {
      this.stability = 0;
      this.isFinished = true;
      this.outcome = 'panic';
      this.panicReason = ramFull
        ? 'RAM overflowed with unswapped memory pages, causing a Kernel Panic!'
        : 'Processes were starved of CPU time-slices for too long, freezing the desktop!';
      events.push({ type: 'panic', reason: this.panicReason });
    }

    return events;
  }
}
