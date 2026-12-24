import {
  DroneState,
  FlightInput,
  GearId,
  HistoryFrame,
  MissionDef,
  MotorDir,
} from '../types';

export interface SimEvents {
  onCargoPickup?: () => void;
  onCollision?: (hard: boolean, impactSpeed: number) => void;
  onTorqueBalanced?: () => void;
  onEnterWind?: () => void;
  onMissionComplete?: () => void;
}

const GRAVITY = 305;          // px/s^2
const MAX_TOTAL_THRUST = 630; // px/s^2 at collective 1.0 (hover ~ 0.485)
const DRONE_HALF_W = 46;
const DRONE_HALF_H = 22;
const FLOOR_MARGIN = 54;
const CEILING_MARGIN = 44;
const HISTORY_HZ = 30;
const MAX_HISTORY_FRAMES = HISTORY_HZ * 5; // 5 seconds of rewind

export class QuadcopterSim {
  public mission: MissionDef;
  public state: DroneState;
  public history: HistoryFrame[] = [];
  private equippedGear: Set<GearId>;
  private events: SimEvents;
  private historyAccum = 0;
  private rewindAccum = 0;
  private wasInWind = false;

  constructor(mission: MissionDef, equippedGear: GearId[], events: SimEvents = {}) {
    this.mission = mission;
    this.equippedGear = new Set(equippedGear);
    this.events = events;
    this.state = this.createInitialState(mission);
  }

  public setEquippedGear(gear: GearId[]): void {
    this.equippedGear = new Set(gear);
  }

  private createInitialState(m: MissionDef): DroneState {
    const dirs: [MotorDir, MotorDir, MotorDir, MotorDir] = [...m.initialMotorDirs];
    const balanced = dirs[0] + dirs[1] + dirs[2] + dirs[3] === 0;
    return {
      x: m.startX,
      y: m.startY,
      vx: 0,
      vy: 0,
      pitch: 0,
      pitchRate: 0,
      yawAngle: 0,
      yawRate: 0,
      netTorque: 0,
      torqueBalanced: balanced,
      motorDirs: dirs,
      motorThrottles: [0.12, 0.12, 0.12, 0.12],
      collective: 0.12,
      battery: 100,
      powerDrawKw: 0.2,
      windX: 0,
      windY: 0,
      hasCargo: !m.cargo,
      cargoDelivered: false,
      cargoX: m.cargo ? m.cargo.x : m.startX,
      cargoY: m.cargo ? m.cargo.y : m.startY,
      landedTimer: 0,
      crashed: false,
      crashReason: '',
      crashCount: 0,
      elapsedSec: 0,
      altitudeM: 0,
      speedMs: 0,
      rewinding: false,
      rewindAvailableSec: 0,
    };
  }

  public reset(mission?: MissionDef): void {
    if (mission) this.mission = mission;
    this.state = this.createInitialState(this.mission);
    this.history = [];
    this.historyAccum = 0;
    this.rewindAccum = 0;
    this.wasInWind = false;
  }

  public toggleMotorDir(index: number): boolean {
    if (index < 0 || index > 3) return false;
    const wasBalanced = this.state.torqueBalanced;
    this.state.motorDirs[index] = this.state.motorDirs[index] === 1 ? -1 : 1;
    const sum =
      this.state.motorDirs[0] +
      this.state.motorDirs[1] +
      this.state.motorDirs[2] +
      this.state.motorDirs[3];
    this.state.torqueBalanced = sum === 0;
    if (!wasBalanced && this.state.torqueBalanced) {
      this.events.onTorqueBalanced?.();
    }
    return this.state.torqueBalanced;
  }

  public step(dt: number, input: FlightInput): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.05);
    if (clampedDt <= 0) return;

    // Handle Instant Rewind
    if (input.rewind && this.history.length > 0) {
      this.state.rewinding = true;
      this.rewindAccum += clampedDt * 2.2; // Rewind at 2.2x speed
      const frameStep = 1 / HISTORY_HZ;
      while (this.rewindAccum >= frameStep && this.history.length > 0) {
        this.rewindAccum -= frameStep;
        const snap = this.history.pop()!;
        this.applySnapshot(snap);
      }
      this.state.crashed = false;
      this.state.crashReason = '';
      this.state.landedTimer = 0;
      this.state.rewindAvailableSec = this.history.length / HISTORY_HZ;
      return;
    }

    this.state.rewinding = false;
    this.rewindAccum = 0;

    if (this.state.crashed || this.state.cargoDelivered) {
      // Gently decay motor RPM when crashed or completed
      for (let i = 0; i < 4; i++) {
        this.state.motorThrottles[i] = Math.max(0, this.state.motorThrottles[i] - clampedDt * 1.8);
      }
      return;
    }

    this.state.elapsedSec += clampedDt;
    const s = this.state;
    const m = this.mission;
    const hasPid = this.equippedGear.has('pid_stabilizer');
    const hasEco = this.equippedGear.has('eco_props');
    const hasWindComp = this.equippedGear.has('wind_comp');

    // 1. Sample Crosswind Zone at drone position
    let wx = 0;
    let wy = 0;
    for (const wz of m.windZones) {
      if (s.x >= wz.x && s.x <= wz.x + wz.w && s.y >= wz.y && s.y <= wz.y + wz.h) {
        wx += wz.forceX;
        wy += wz.forceY;
      }
    }
    s.windX = wx;
    s.windY = wy;
    if ((Math.abs(wx) > 5 || Math.abs(wy) > 5) && !this.wasInWind) {
      this.wasInWind = true;
      this.events.onEnterWind?.();
    }

    // 2. Collective Throttle Mixing
    const hoverTarget = s.hasCargo && m.cargo ? 0.53 : 0.485;
    let throttleCmd = 0;
    if (input.throttleUp) throttleCmd += 1;
    if (input.throttleDown) throttleCmd -= 1;
    if (input.analogThrottle && Math.abs(input.analogThrottle) > 0.08) {
      throttleCmd = input.analogThrottle;
    }

    if (s.battery <= 0.01) {
      s.collective = Math.max(0, s.collective - clampedDt * 1.4);
    } else if (throttleCmd > 0.05) {
      s.collective = Math.min(1.0, s.collective + clampedDt * 1.35 * throttleCmd);
    } else if (throttleCmd < -0.05) {
      s.collective = Math.max(0.05, s.collective + clampedDt * 1.25 * throttleCmd);
    } else {
      // Gentle return toward near-hover when on/near flight
      const airborne = s.y < m.startPad.y - DRONE_HALF_H - 12;
      const idleTarget = airborne ? (hasPid ? hoverTarget : hoverTarget - 0.03) : 0.14;
      s.collective += (idleTarget - s.collective) * Math.min(1, clampedDt * (hasPid ? 4.5 : 2.2));
    }

    // Hover Assist / Quick Brake (Space)
    if (input.hoverAssist && s.battery > 0.01) {
      s.collective += (hoverTarget - s.collective) * Math.min(1, clampedDt * 8);
      s.vx *= Math.pow(0.18, clampedDt);
      s.vy *= Math.pow(0.25, clampedDt);
    }

    // 3. Pitch Differential Command (Rear motors faster -> nose pitches right/forward)
    let pitchCmd = 0;
    if (input.pitchRight) pitchCmd += 1;
    if (input.pitchLeft) pitchCmd -= 1;
    if (input.analogPitch && Math.abs(input.analogPitch) > 0.08) {
      pitchCmd = input.analogPitch;
    }

    // Compute 4 individual motor throttles (M1 Front-Left, M2 Front-Right, M3 Rear-Left, M4 Rear-Right)
    // In side-view: M1 & M2 are on the RIGHT (front/nose), M3 & M4 are on the LEFT (rear/tail).
    const diff = pitchCmd * 0.16;
    const clampT = (v: number) => Math.max(0, Math.min(1, v));
    const frontT = clampT(s.collective - diff);
    const rearT = clampT(s.collective + diff);
    s.motorThrottles = [frontT, frontT, rearT, rearT];

    // 4. Net Rotational Yaw Torque from Motor Spin Directions (CW = +1, CCW = -1)
    let torqueSum = 0;
    for (let i = 0; i < 4; i++) {
      torqueSum += s.motorDirs[i] * Math.pow(s.motorThrottles[i], 1.4);
    }
    // Normalize torque to roughly -2.5 .. +2.5 N*m
    s.netTorque = torqueSum * 1.1;
    const dirSum = s.motorDirs[0] + s.motorDirs[1] + s.motorDirs[2] + s.motorDirs[3];
    s.torqueBalanced = dirSum === 0;

    // Yaw spin buildup when unbalanced
    if (!s.torqueBalanced && s.collective > 0.18) {
      s.yawRate += s.netTorque * 4.8 * clampedDt;
      s.yawRate = Math.max(-7.5, Math.min(7.5, s.yawRate));
    } else {
      s.yawRate *= Math.pow(0.08, clampedDt);
    }
    s.yawAngle = (s.yawAngle + s.yawRate * clampedDt) % (Math.PI * 2);

    // 5. Pitch Dynamics (Differential Thrust Torque + Auto-Leveling + Unbalanced Wobble)
    const pitchTorque = ((s.motorThrottles[2] + s.motorThrottles[3]) - (s.motorThrottles[0] + s.motorThrottles[1])) * 7.8;
    const wobble = !s.torqueBalanced && s.collective > 0.2
      ? Math.sin(s.elapsedSec * 9.5) * Math.abs(s.netTorque) * 1.6
      : 0;
    const autoLevelK = hasPid ? 7.2 : 2.8;
    const dampingK = hasPid ? 6.4 : 3.2;

    if (Math.abs(pitchCmd) > 0.05) {
      s.pitchRate += (pitchTorque + wobble - s.pitchRate * dampingK) * clampedDt;
    } else {
      s.pitchRate += (-s.pitch * autoLevelK + wobble - s.pitchRate * dampingK) * clampedDt;
    }

    s.pitch += s.pitchRate * clampedDt;
    s.pitch = Math.max(-0.62, Math.min(0.62, s.pitch));

    // 6. Linear Forces & Integration
    const avgThrottle = (s.motorThrottles[0] + s.motorThrottles[1] + s.motorThrottles[2] + s.motorThrottles[3]) * 0.25;
    // Unbalanced yaw spin wastes ~14% vertical lift and induces erratic lateral drift
    const liftEfficiency = s.torqueBalanced ? 1.0 : 0.86;
    const cargoMassFactor = s.hasCargo && m.cargo ? 1.09 : 1.0;
    const thrustAccel = (avgThrottle * MAX_TOTAL_THRUST * liftEfficiency) / cargoMassFactor;

    const axThrust = Math.sin(s.pitch) * thrustAccel;
    const ayThrust = -Math.cos(s.pitch) * thrustAccel;

    const windScale = hasWindComp ? 0.45 : 1.0;
    const torqueDrift = !s.torqueBalanced && s.collective > 0.22
      ? Math.cos(s.yawAngle) * Math.abs(s.netTorque) * 55
      : 0;

    const ax = axThrust + wx * windScale + torqueDrift - s.vx * 0.95;
    const ay = ayThrust + GRAVITY + wy * windScale - s.vy * 0.85;

    s.vx += ax * clampedDt;
    s.vy += ay * clampedDt;
    s.x += s.vx * clampedDt;
    s.y += s.vy * clampedDt;

    // 7. Battery Power Draw (quadratic with throttle, penalized if torque unbalanced)
    let powerSq = 0;
    for (let i = 0; i < 4; i++) {
      powerSq += s.motorThrottles[i] * s.motorThrottles[i];
    }
    const torquePenalty = s.torqueBalanced ? 1.0 : 1.45;
    const ecoFactor = hasEco ? 0.75 : 1.0;
    const drainRate = (0.35 + powerSq * 1.45) * m.batteryDrainScale * torquePenalty * ecoFactor;
    s.powerDrawKw = Number((0.15 + powerSq * 0.85 * torquePenalty * ecoFactor).toFixed(2));
    s.battery = Math.max(0, s.battery - drainRate * clampedDt);

    // 8. World Bounds & Obstacle Collisions
    this.resolveCollisions(clampedDt);

    // 9. Cargo Pickup & Carrying
    if (m.cargo && !s.hasCargo) {
      const dx = s.x - s.cargoX;
      const dy = s.y - s.cargoY;
      if (Math.hypot(dx, dy) < 64) {
        s.hasCargo = true;
        this.events.onCargoPickup?.();
      }
    }
    if (m.cargo && s.hasCargo) {
      s.cargoX = s.x - Math.sin(s.pitch) * 26;
      s.cargoY = s.y + Math.cos(s.pitch) * 28;
    }

    // 10. Delivery Pad Landing Check
    this.checkDeliveryLanding(clampedDt);

    // 11. Telemetry Derived Readouts
    const floorY = m.worldHeight - FLOOR_MARGIN;
    s.altitudeM = Math.max(0, Number(((floorY - (s.y + DRONE_HALF_H)) / 28).toFixed(1)));
    s.speedMs = Number((Math.hypot(s.vx, s.vy) / 28).toFixed(1));

    // 12. Record Rewind Snapshot at 30 Hz
    this.historyAccum += clampedDt;
    const stepInt = 1 / HISTORY_HZ;
    if (this.historyAccum >= stepInt) {
      this.historyAccum -= stepInt;
      this.history.push({
        x: s.x,
        y: s.y,
        vx: s.vx,
        vy: s.vy,
        pitch: s.pitch,
        pitchRate: s.pitchRate,
        yawAngle: s.yawAngle,
        yawRate: s.yawRate,
        collective: s.collective,
        battery: s.battery,
        hasCargo: s.hasCargo,
        cargoX: s.cargoX,
        cargoY: s.cargoY,
        elapsedSec: s.elapsedSec,
        motorThrottles: [...s.motorThrottles],
      });
      if (this.history.length > MAX_HISTORY_FRAMES) {
        this.history.shift();
      }
      s.rewindAvailableSec = this.history.length / HISTORY_HZ;
    }
  }

  private resolveCollisions(_dt: number): void {
    const s = this.state;
    const m = this.mission;
    const floorY = m.worldHeight - FLOOR_MARGIN;

    // Left / Right bounds
    if (s.x < DRONE_HALF_W + 16) {
      s.x = DRONE_HALF_W + 16;
      s.vx = Math.abs(s.vx) * 0.3;
    } else if (s.x > m.worldWidth - DRONE_HALF_W - 16) {
      s.x = m.worldWidth - DRONE_HALF_W - 16;
      s.vx = -Math.abs(s.vx) * 0.3;
    }

    // Ceiling
    if (s.y < CEILING_MARGIN + DRONE_HALF_H) {
      s.y = CEILING_MARGIN + DRONE_HALF_H;
      if (s.vy < -150) {
        this.handleImpact(Math.abs(s.vy), 'Ceiling strike!');
      }
      s.vy = Math.abs(s.vy) * 0.25;
    }

    // Start Pad & Delivery Pad deck collision
    const pads = [m.startPad, m.deliveryPad];
    for (const pad of pads) {
      const halfW = pad.width * 0.5;
      if (
        s.x + DRONE_HALF_W * 0.6 > pad.x - halfW &&
        s.x - DRONE_HALF_W * 0.6 < pad.x + halfW
      ) {
        const padTop = pad.y - 12;
        if (s.y + DRONE_HALF_H > padTop && s.y - DRONE_HALF_H < pad.y + 18 && s.vy >= 0) {
          const impact = Math.hypot(s.vx * 0.4, s.vy);
          if (impact > 215 || Math.abs(s.pitch) > 0.48) {
            this.handleImpact(impact, 'Hard touchdown on pad!');
          } else if (impact > 75) {
            this.events.onCollision?.(false, impact);
          }
          s.y = padTop - DRONE_HALF_H;
          s.vy = 0;
          s.vx *= 0.82;
          s.pitch *= 0.8;
        }
      }
    }

    // Floor collision
    if (s.y + DRONE_HALF_H > floorY) {
      const impact = Math.hypot(s.vx * 0.4, s.vy);
      if (impact > 215) {
        this.handleImpact(impact, 'Hard ground impact!');
      } else if (impact > 80) {
        this.events.onCollision?.(false, impact);
      }
      s.y = floorY - DRONE_HALF_H;
      s.vy = 0;
      s.vx *= 0.8;
      s.pitch *= 0.85;
    }

    // Obstacle Beams (AABB vs drone core box)
    for (const obs of m.obstacles) {
      const left = obs.x - obs.w * 0.5;
      const right = obs.x + obs.w * 0.5;
      const top = obs.y - obs.h * 0.5;
      const bottom = obs.y + obs.h * 0.5;

      const dLeft = s.x - DRONE_HALF_W * 0.82;
      const dRight = s.x + DRONE_HALF_W * 0.82;
      const dTop = s.y - DRONE_HALF_H * 0.85;
      const dBottom = s.y + DRONE_HALF_H * 0.85;

      if (dRight > left && dLeft < right && dBottom > top && dTop < bottom) {
        const overlapLeft = dRight - left;
        const overlapRight = right - dLeft;
        const overlapTop = dBottom - top;
        const overlapBottom = bottom - dTop;
        const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
        const impact = Math.hypot(s.vx, s.vy);

        if (minOverlap === overlapTop) {
          s.y -= overlapTop;
          if (impact > 185) this.handleImpact(impact, 'Struck steel girder!');
          else this.events.onCollision?.(false, impact);
          s.vy = -Math.abs(s.vy) * 0.25;
        } else if (minOverlap === overlapBottom) {
          s.y += overlapBottom;
          if (impact > 155) this.handleImpact(impact, 'Propellers clipped overhead beam!');
          else this.events.onCollision?.(false, impact);
          s.vy = Math.abs(s.vy) * 0.35;
        } else if (minOverlap === overlapLeft) {
          s.x -= overlapLeft;
          if (impact > 165) this.handleImpact(impact, 'Collided with girder!');
          else this.events.onCollision?.(false, impact);
          s.vx = -Math.abs(s.vx) * 0.35;
        } else {
          s.x += overlapRight;
          if (impact > 165) this.handleImpact(impact, 'Collided with girder!');
          else this.events.onCollision?.(false, impact);
          s.vx = Math.abs(s.vx) * 0.35;
        }
      }
    }

    // Battery depletion check when stalled on ground
    if (s.battery <= 0.01 && Math.abs(s.vy) < 5 && s.y + DRONE_HALF_H >= floorY - 4) {
      if (!s.crashed && !s.cargoDelivered) {
        s.crashed = true;
        s.crashReason = 'Battery depleted before reaching the Delivery Pad!';
        s.crashCount += 1;
      }
    }
  }

  private handleImpact(impactSpeed: number, reason: string): void {
    const s = this.state;
    if (s.crashed) return;
    s.crashed = true;
    s.crashReason = reason;
    s.crashCount += 1;
    this.events.onCollision?.(true, impactSpeed);
  }

  private checkDeliveryLanding(dt: number): void {
    const s = this.state;
    const pad = this.mission.deliveryPad;
    const halfW = pad.width * 0.48;
    const padTop = pad.y - 12;

    const overPad = Math.abs(s.x - pad.x) <= halfW;
    const touchingPad = Math.abs(s.y + DRONE_HALF_H - padTop) <= 10;
    const stable = Math.hypot(s.vx, s.vy) < 55 && Math.abs(s.pitch) < 0.28 && s.torqueBalanced;

    if (s.hasCargo && overPad && touchingPad && stable) {
      s.landedTimer += dt;
      if (s.landedTimer >= 0.4) {
        s.cargoDelivered = true;
        this.events.onMissionComplete?.();
      }
    } else {
      s.landedTimer = Math.max(0, s.landedTimer - dt * 2);
    }
  }

  private applySnapshot(snap: HistoryFrame): void {
    const s = this.state;
    s.x = snap.x;
    s.y = snap.y;
    s.vx = snap.vx;
    s.vy = snap.vy;
    s.pitch = snap.pitch;
    s.pitchRate = snap.pitchRate;
    s.yawAngle = snap.yawAngle;
    s.yawRate = snap.yawRate;
    s.collective = snap.collective;
    s.battery = snap.battery;
    s.hasCargo = snap.hasCargo;
    s.cargoX = snap.cargoX;
    s.cargoY = snap.cargoY;
    s.elapsedSec = snap.elapsedSec;
    s.motorThrottles = [...snap.motorThrottles];
  }
}
