import { GearDef } from '../types';

export const GEAR_LIST: GearDef[] = [
  {
    id: 'pid_stabilizer',
    name: 'PID Auto-Stabilizer',
    starsRequired: 2,
    tagline: 'Auto-levels tilt & damps wobble',
    description:
      'A smart feedback loop that automatically levels the drone when you release pitch controls and reduces bouncy overshoot.',
    realWorldNote:
      'Real flight controllers run a PID (Proportional-Integral-Derivative) loop hundreds of times per second using a gyroscope chip.',
  },
  {
    id: 'eco_props',
    name: 'High-Efficiency Carbon Props',
    starsRequired: 4,
    tagline: '25% lower battery draw',
    description:
      'Stiff, lightweight carbon-fiber blades slice the air with less drag, stretching your battery further on long deliveries.',
    realWorldNote:
      'Aerospace engineers shape propellers like miniature airplane wings to maximize lift per watt of electrical power.',
  },
  {
    id: 'wind_comp',
    name: 'Precision Wind-Compensator',
    starsRequired: 6,
    tagline: 'Counters 55% of crosswind push',
    description:
      'Uses onboard airspeed and acceleration sensors to automatically lean into crosswind gusts before the drone drifts off course.',
    realWorldNote:
      'Commercial delivery drones combine GPS and IMU sensors to hold a steady hover even in gusty city canyons.',
  },
];
