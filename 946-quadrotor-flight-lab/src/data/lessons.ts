import { LessonDef } from '../types';

export const LESSONS: Record<string, LessonDef> = {
  torque_basics: {
    id: 'torque_basics',
    kicker: 'FLIGHT ACADEMY // CONCEPT 01',
    title: 'Counter-Rotating Props & Torque',
    summary:
      'Every spinning propeller pushes air one way—and pushes the drone frame the opposite way! That twisting force is called torque. Right now, your quadcopter has 3 Clockwise (CW) motors and only 1 Counter-Clockwise (CCW) motor, so it will spin out of control!',
    whyItWorks:
      'Fix the wiring in the Motor Deck (bottom-left): tap motor M2 (or press key 2) to switch it to CCW. With 2 CW and 2 CCW motors on opposite corners, their twists cancel out to 0.0 N·m—giving you rock-steady hover!',
    realWorld:
      'Real-World Engineering: Helicopters need a tail rotor to fight main-rotor torque, but quadcopters cancel torque using two CW and two CCW propellers with zero extra moving parts.',
    ctaLabel: 'Open Flight Controls',
  },
  differential_thrust: {
    id: 'differential_thrust',
    kicker: 'FLIGHT ACADEMY // CONCEPT 02',
    title: 'Differential Thrust & Pitch Control',
    summary:
      'Quadcopters have no rudders or elevators like airplanes. Instead, the flight controller changes the speed of individual motors by tiny amounts—this is called differential thrust.',
    whyItWorks:
      'To fly forward (right), the rear motors spin slightly faster than the front motors, tilting the nose down so part of your lift pushes you forward. Hold W / ↑ for lift, A / D (or ← / →) to tilt, and Space to gently brake.',
    realWorld:
      'Real-World Engineering: Tiny 5%–15% motor RPM tweaks happen in milliseconds, letting search-and-rescue drones weave smoothly around obstacles.',
    ctaLabel: 'Start Delivery Run',
  },
  instant_rewind: {
    id: 'instant_rewind',
    kicker: 'FLIGHT LAB TOOL // SAFETY REWIND',
    title: 'Instant Time-Rewind Telemetry',
    summary:
      'Made a rough landing or bumped a girder? Hold or tap REWIND (key R or Backspace) to smoothly reverse the last few seconds of flight—restoring your position, speed, and battery!',
    whyItWorks:
      'Your flight logger records 30 telemetry snapshots every second. Rewinding lets you test daring approaches and fine-tune your throttle without starting the entire mission over.',
    realWorld:
      'Real-World Engineering: Drone engineers use flight-log replay and hardware-in-the-loop simulators to study crashes safely before flying expensive prototypes.',
    ctaLabel: 'Got It — Keep Flying',
  },
  crosswinds: {
    id: 'crosswinds',
    kicker: 'FLIGHT ACADEMY // CONCEPT 03',
    title: 'Crosswind Zones & Vector Balance',
    summary:
      'Glowing wind-stream tunnels push your drone sideways or vertically. Watch the WIND telemetry readout in the top bar and the animated air streams ahead.',
    whyItWorks:
      'To hover steadily in a headwind, tilt slightly INTO the wind so your horizontal thrust cancels the wind push. Increase collective throttle a bit too, because tilting shares some of your upward lift!',
    realWorld:
      'Real-World Engineering: Medical-delivery drones automatically calculate wind vectors so they can drop supplies accurately on rooftop pads even on breezy days.',
    ctaLabel: 'Enter Wind Tunnel',
  },
  battery_efficiency: {
    id: 'battery_efficiency',
    kicker: 'FLIGHT ACADEMY // CONCEPT 04',
    title: 'Battery Power Curve & Efficiency',
    summary:
      'Electrical power grows much faster than thrust! Slamming full throttle uses dramatically more battery than gliding smoothly at steady hover power.',
    whyItWorks:
      'Keep your motors balanced (2 CW + 2 CCW), avoid steep jerky climbs, and equip any Tuning Gear you unlocked with stars in the Flight Academy to finish with high battery reserves for a 3-Star rating!',
    realWorld:
      'Real-World Engineering: Because power scales roughly with thrust squared, battery-efficient flight paths can double a drone’s real-world delivery range.',
    ctaLabel: 'Begin Efficiency Run',
  },
};
