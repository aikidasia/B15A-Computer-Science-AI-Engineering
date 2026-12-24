import type { ConceptEntry, ProductionLineConfig, RootCauseId, ShiftConfig, TutorialStep, AnomalyType } from './types';

export const LINE_CONFIGS: ProductionLineConfig[] = [
  {
    id: 0,
    code: 'LINE A',
    name: 'GEAR MILL',
    metricLabel: 'Diameter Tolerance · Target 50.00 mm',
    targetMm: 50.0,
    sigmaMm: 0.05,
    partShape: 'gear',
  },
  {
    id: 1,
    code: 'LINE B',
    name: 'SHAFT LATHE',
    metricLabel: 'Shaft Length · Target 120.00 mm',
    targetMm: 120.0,
    sigmaMm: 0.08,
    partShape: 'shaft',
  },
];

export const SHIFTS: ShiftConfig[] = [
  {
    index: 0,
    badge: 'SHIFT 1',
    name: 'Bearing Watch',
    durationSec: 60,
    sampleIntervalSec: 0.95,
    lineCount: 1,
    allowedAnomalies: ['drift_up', 'drift_down'],
    enableRootCause: false,
    valvesPerCalibration: 3,
    valveSpeedBase: 2.35,
    takeaway: 'Spotting a steady trend early lets engineers fix worn bearings before a single defective part is made.',
  },
  {
    index: 1,
    badge: 'SHIFT 2',
    name: 'Dual-Line & Variance',
    durationSec: 75,
    sampleIntervalSec: 0.92,
    lineCount: 2,
    allowedAnomalies: ['drift_up', 'drift_down', 'variance'],
    enableRootCause: false,
    valvesPerCalibration: 3,
    valveSpeedBase: 2.65,
    introConceptId: 'widening_variance',
    takeaway: 'Even when the average looks fine, widening variance means a loose fixture is pushing parts toward the limits!',
  },
  {
    index: 2,
    badge: 'SHIFT 3',
    name: 'Six-Sigma Master',
    durationSec: 90,
    sampleIntervalSec: 0.82,
    lineCount: 2,
    allowedAnomalies: ['drift_up', 'drift_down', 'variance', 'step_shift'],
    enableRootCause: true,
    valvesPerCalibration: 3,
    valveSpeedBase: 2.95,
    introConceptId: 'root_cause',
    takeaway: 'Matching chart patterns to real root causes—worn bearings, loose fixtures, or thermal shifts—is how Six-Sigma teams keep factories reliable.',
  },
];

export const CONCEPTS: Record<string, ConceptEntry> = {
  spc_basics: {
    id: 'spc_basics',
    badge: 'FIELD GUIDE · SPC BASICS',
    title: 'Control Limits & Random Noise',
    paragraphs: [
      'Every factory machine has tiny, harmless random noise—parts naturally wobble a little above and below the Target line.',
      'The red Upper Control Limit (UCL) and Lower Control Limit (LCL) mark the ±3σ safety boundary. As long as dots bounce randomly inside the green and amber zones, the machine is healthy.',
      'When dots climb steadily, drop steadily, or swing wildly wider, that is Special-Cause Drift. Calibrate early to save the batch!',
    ],
    tip: 'Rule of Thumb: Don\'t calibrate for one random bump—wait for a clear trend or widening swings, then act before it crosses the red line.',
  },
  false_alarm: {
    id: 'false_alarm',
    badge: 'CONCEPT · OVER-ADJUSTMENT',
    title: 'Random Noise vs. Real Drift',
    paragraphs: [
      'That line was actually healthy! Those small ups and downs were just normal random noise (called Common-Cause Variation).',
      'In real factories, stopping a healthy machine to adjust it is called "tampering"—it wastes production time and lowers Factory Efficiency.',
    ],
    tip: 'Wait until you see 3–4 points steadily climbing, dropping, or bouncing much wider than normal before pressing Calibrate.',
  },
  widening_variance: {
    id: 'widening_variance',
    badge: 'NEW CONCEPT · SHIFT 2',
    title: 'Dual Lines & Widening Variance',
    paragraphs: [
      'Welcome to Shift 2! You are now watching two production lines at once: Line A (Gear Mill) and Line B (Shaft Lathe).',
      'Watch out for a new problem called Widening Variance: the average stays near the Target line, but points start swinging wildly up and down into the amber zones—often caused by a loose clamp or vibrating sensor.',
    ],
    tip: 'Use keys 1 and 2 (or tap each line\'s Calibrate button) to service whichever line shows drift or wild swings first.',
  },
  root_cause: {
    id: 'root_cause',
    badge: 'NEW CONCEPT · SHIFT 3',
    title: 'Root-Cause Drift Diagnosis',
    paragraphs: [
      'Welcome to Shift 3! Real reliability engineers don\'t just reset a machine—they identify WHY it drifted so the right technician fixes it.',
      'Before locking the valves, pick the root cause matching the chart pattern: Steady Up/Down Drift = Worn Bearing, Wild Swings = Loose Fixture, Sudden Step Jump = Thermal Offset.',
    ],
    tip: 'Correctly diagnosing the root cause widens the green valve target zone, making calibration faster and easier!',
  },
};

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'intro_chart',
    pill: 'TUTORIAL 1 / 4',
    title: 'Welcome to Control Limit Watch!',
    body: 'This live Statistical Process Control (SPC) chart tracks gear sizes coming off Line A. The teal center line is the Target, and the red UCL / LCL lines are the strict safety limits.',
    actionHint: 'Click NEXT to observe normal noise',
    waitForAction: 'next',
  },
  {
    id: 'random_noise',
    pill: 'TUTORIAL 2 / 4',
    title: 'Normal Random Noise',
    body: 'See how the teal dots bounce gently up and down near the center? Every real machine has small random wobble. Leave healthy machines running—stopping them causes unnecessary downtime.',
    actionHint: 'Click NEXT to watch for machine drift',
    waitForAction: 'next',
  },
  {
    id: 'spot_drift',
    pill: 'TUTORIAL 3 / 4',
    title: 'Spot the Upward Drift!',
    body: 'Uh-oh! A worn bearing is pushing Line A steadily upward toward the red UCL line. Trigger preventive calibration NOW before a defective part is scrapped!',
    actionHint: 'Press CALIBRATE LINE A (or SPACE)',
    waitForAction: 'calibrate',
  },
  {
    id: 'ready',
    pill: 'TUTORIAL 4 / 4',
    title: 'Great Preventive Catch!',
    body: 'You recalibrated the sensor before any gear crossed the red limit! Keep Factory Efficiency above 60% until the shift timer finishes. Good luck, Engineer!',
    actionHint: 'Click START WATCH to begin Shift 1',
    waitForAction: 'next',
  },
];

export function anomalyToRootCause(anomaly: AnomalyType): RootCauseId {
  switch (anomaly) {
    case 'variance':
      return 'fixture';
    case 'step_shift':
      return 'thermal';
    case 'drift_up':
    case 'drift_down':
    default:
      return 'bearing';
  }
}

export function anomalyLabel(anomaly: AnomalyType): string {
  switch (anomaly) {
    case 'drift_up':
      return 'Upward Drift';
    case 'drift_down':
      return 'Downward Drift';
    case 'variance':
      return 'Widening Variance';
    case 'step_shift':
      return 'Step Shift';
    default:
      return 'Normal Noise';
  }
}
