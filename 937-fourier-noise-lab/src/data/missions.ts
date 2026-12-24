import type { MissionConfig } from '../types';

export const MISSIONS: MissionConfig[] = [
  {
    id: 'studio_60hz_hum',
    number: 1,
    title: 'Studio 60 Hz Power Hum',
    shortTitle: 'M1: 60Hz Hum',
    realWorldContext: 'Recording Studio — Microphone Cable Interference',
    briefing:
      'A school band’s acoustic studio track has picked up a loud 60 Hz buzz from a nearby wall outlet. Spot the sharp red spike on the FFT spectrum and surgically notch it out!',
    objectiveSummary: 'Enable Notch Filter, tune near 60 Hz, and keep Q narrow (≥ 4) to protect the melody.',
    signalType: 'studio_melody',
    signalBandHz: [210, 1400],
    interference: {
      hum60Hz: 0.92,
      highFreqHiss: 0.0,
      cabinRoar: 0.0,
      humFreq: 60,
    },
    availableTools: {
      notch: true,
      lowPass: false,
      highPass: false,
      anc: false,
    },
    introConceptIds: ['time_vs_freq', 'notch_60hz'],
    passCriteria: {
      minClarity: 85,
      minIntegrity: 75,
      maxNoiseRemaining: 18,
    },
    crestTitle: 'Fourier Frequency Specialist',
    crestSkill: 'FFT Spectral Diagnosis & 60 Hz Notch Filtering',
    crestBadgeColor: '#38bdf8',
    hint: 'Turn ON the Notch switch, dial Notch Freq to 60 Hz, and set Q between 6 and 14 so the melody stays intact.',
  },
  {
    id: 'sensor_static_cleanup',
    number: 2,
    title: 'Weather Sensor Static Cleanup',
    shortTitle: 'M2: Static Hiss',
    realWorldContext: 'Rooftop Weather Station — High-Frequency Radio Hiss',
    briefing:
      'A rooftop weather station’s chime signal is buried under sharp high-frequency static hiss above 2,800 Hz. Engage the Low-Pass Filter to sweep away the hiss without muffling the chime!',
    objectiveSummary: 'Enable Low-Pass Filter and lower the cutoff to ~1,400–2,400 Hz to clear the hiss.',
    signalType: 'sensor_chime',
    signalBandHz: [320, 1150],
    interference: {
      hum60Hz: 0.0,
      highFreqHiss: 0.88,
      cabinRoar: 0.0,
    },
    availableTools: {
      notch: true,
      lowPass: true,
      highPass: true,
      anc: false,
    },
    introConceptIds: ['low_high_pass'],
    passCriteria: {
      minClarity: 84,
      minIntegrity: 75,
      maxNoiseRemaining: 20,
    },
    crestTitle: 'Bandpass Signal Architect',
    crestSkill: 'Low-Pass & High-Pass Frequency Sculpting',
    crestBadgeColor: '#a855f7',
    hint: 'Turn ON Low-Pass and roll the cutoff down to around 1,600–2,200 Hz. Don’t go below 1,000 Hz or you’ll over-cut the chime!',
  },
  {
    id: 'cabin_roar_anc',
    number: 3,
    title: 'Cabin Roar Active Noise Canceling',
    shortTitle: 'M3: Cabin ANC',
    realWorldContext: 'Passenger Airplane — Active Noise-Canceling Headphones',
    briefing:
      'Low-frequency engine roar is flooding a traveler’s headphones. Instead of cutting the bass out of the music, fire an upside-down Anti-Noise wave (180° phase) to cancel the roar into silence!',
    objectiveSummary: 'Enable ANC Phase-Inversion, align Phase to 180°, and match ANC Gain near 1.00.',
    signalType: 'acoustic_pad',
    signalBandHz: [180, 1800],
    interference: {
      hum60Hz: 0.0,
      highFreqHiss: 0.0,
      cabinRoar: 0.94,
    },
    availableTools: {
      notch: true,
      lowPass: true,
      highPass: true,
      anc: true,
    },
    introConceptIds: ['anc_phase'],
    passCriteria: {
      minClarity: 86,
      minIntegrity: 78,
      maxNoiseRemaining: 16,
    },
    crestTitle: 'Active Noise Cancellation Engineer',
    crestSkill: 'Phase Inversion & Destructive Wave Interference',
    crestBadgeColor: '#22d3ee',
    hint: 'Switch ON ANC Anti-Noise, dial Phase to 180°, and set ANC Gain to 1.00. Watch the cyan wave mirror the roar in Time view!',
  },
  {
    id: 'deep_space_telemetry',
    number: 4,
    title: 'Dual-Threat Telemetry Rescue',
    shortTitle: 'M4: Dual Filter',
    realWorldContext: 'Observatory Dish — Power Hum + Solar Radio Static',
    briefing:
      'A clean observatory beacon is hit by BOTH a 60 Hz generator hum AND high-frequency solar static hiss! Combine a surgical Notch Filter with a Low-Pass Filter while keeping Signal Integrity high.',
    objectiveSummary: 'Notch out 60 Hz hum AND roll off high-frequency hiss with Low-Pass without over-cutting.',
    signalType: 'space_beacon',
    signalBandHz: [280, 1200],
    interference: {
      hum60Hz: 0.85,
      highFreqHiss: 0.82,
      cabinRoar: 0.0,
      humFreq: 60,
    },
    availableTools: {
      notch: true,
      lowPass: true,
      highPass: true,
      anc: true,
    },
    introConceptIds: ['overcut'],
    passCriteria: {
      minClarity: 85,
      minIntegrity: 74,
      maxNoiseRemaining: 18,
    },
    crestTitle: 'Spectral Restoration Specialist',
    crestSkill: 'Multi-Stage Notch + Low-Pass Signal Cleanup',
    crestBadgeColor: '#f59e0b',
    hint: 'Enable Notch at 60 Hz (Q ~ 8) AND enable Low-Pass around 1,700–2,200 Hz.',
  },
  {
    id: 'master_acoustic_lab',
    number: 5,
    title: 'Master Acoustic Lab Challenge',
    shortTitle: 'M5: Master Lab',
    realWorldContext: 'Mobile Broadcast Van — Full-Spectrum Field Recording',
    briefing:
      'Final certification! A live broadcast feed from a mobile van has 60 Hz generator hum, high-frequency wireless static, AND engine cabin roar all at once. Deploy every tool in the lab!',
    objectiveSummary: 'Combine 60 Hz Notch + Low-Pass Hiss Cut + 180° ANC Phase Inversion cleanly.',
    signalType: 'master_studio',
    signalBandHz: [220, 1500],
    interference: {
      hum60Hz: 0.85,
      highFreqHiss: 0.78,
      cabinRoar: 0.88,
      humFreq: 60,
    },
    availableTools: {
      notch: true,
      lowPass: true,
      highPass: true,
      anc: true,
    },
    introConceptIds: [],
    passCriteria: {
      minClarity: 86,
      minIntegrity: 72,
      maxNoiseRemaining: 18,
    },
    crestTitle: 'Master Signal Processing Engineer',
    crestSkill: 'Full-Spectrum Fourier Filtering & Active Noise Cancellation',
    crestBadgeColor: '#ec4899',
    hint: 'Use all three: Notch at 60 Hz (Q ~ 8), Low-Pass around 1,900–2,400 Hz, and ANC at 180° / Gain 1.00!',
  },
];

export function createDefaultFilters(): {
  notchEnabled: boolean;
  notchFreq: number;
  notchQ: number;
  lowPassEnabled: boolean;
  lowPassFreq: number;
  highPassEnabled: boolean;
  highPassFreq: number;
  ancEnabled: boolean;
  ancPhaseDeg: number;
  ancGain: number;
  signalMonitorOn: boolean;
} {
  return {
    notchEnabled: false,
    notchFreq: 140,
    notchQ: 6.0,
    lowPassEnabled: false,
    lowPassFreq: 8500,
    highPassEnabled: false,
    highPassFreq: 25,
    ancEnabled: false,
    ancPhaseDeg: 40,
    ancGain: 0.65,
    signalMonitorOn: true,
  };
}
