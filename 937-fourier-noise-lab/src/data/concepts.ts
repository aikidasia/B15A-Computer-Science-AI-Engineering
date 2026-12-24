import type { ConceptCard, TutorialStep } from '../types';

export const CONCEPTS: Record<string, ConceptCard> = {
  time_vs_freq: {
    id: 'time_vs_freq',
    title: 'Time Domain vs. Frequency Domain',
    subtitle: 'Seeing the Hidden Recipe Inside Any Sound',
    keyTerm: 'Fourier Transform (FFT)',
    plainDefinition:
      'Every messy sound is actually a recipe of pure musical waves (sine waves) stacked together. The Time view shows how loud the wave is moment-by-moment. The Frequency view runs a Fourier Transform to separate every pitch into glowing vertical spikes!',
    howItWorks:
      'Switch between TIME, FREQ, and DUAL views to compare them. In the Time view, background hum makes the smooth melody look wobbly. In the Frequency view, that exact hum stands out like a tall red tower at 60 Hz.',
    realWorldExample:
      'Audio engineers, song-recognition apps, medical ECG heart monitors, and voice assistants all use Fast Fourier Transforms (FFT) every millisecond to read hidden frequencies.',
    diagramType: 'time_vs_freq',
  },
  notch_60hz: {
    id: 'notch_60hz',
    title: 'Notch Filters & The 60 Hz Power Hum',
    subtitle: 'Surgical Frequency Removal',
    keyTerm: 'Notch Filter & Q-Factor',
    plainDefinition:
      'A Notch Filter acts like precision acoustic tweezers: it removes one very specific frequency while leaving all the nearby musical notes untouched.',
    howItWorks:
      'Turn the Notch Frequency knob to 60 Hz to aim directly at the red hum spike. Use the Q (Width) knob to make the cut narrow and surgical—if Q is too low (too wide), you will accidentally scoop out the warm melody too!',
    realWorldExample:
      'North American wall outlets alternate electricity at 60 cycles per second (60 Hz). Studio microphones and electric guitars pick up this hum through cables, so sound engineers use a 60 Hz notch filter to erase it cleanly.',
    diagramType: 'notch_60hz',
  },
  low_high_pass: {
    id: 'low_high_pass',
    title: 'Low-Pass & High-Pass Filters',
    subtitle: 'Keeping What Matters, Blocking the Edges',
    keyTerm: 'Cutoff Frequency',
    plainDefinition:
      'A Low-Pass Filter lets low pitches pass through while blocking high-pitched static hiss. A High-Pass Filter does the opposite: it lets high pitches pass while blocking deep rumble.',
    howItWorks:
      'Watch the glowing filter curve on the Frequency scope! Lower the Low-Pass cutoff knob until the red high-frequency static hiss drops away—but stop before you slice into the bright melody peaks, or the signal will crackle and sound muffled.',
    realWorldExample:
      'Weather sensors, Bluetooth calls, and baby monitors use low-pass and high-pass filters to block wind rumble and electronic radio hiss so voices and sensor chimes stay crystal clear.',
    diagramType: 'low_high_pass',
  },
  anc_phase: {
    id: 'anc_phase',
    title: 'Phase Inversion & Active Noise Cancellation',
    subtitle: 'Fighting Sound With Opposite Sound',
    keyTerm: 'Destructive Interference (180° Phase)',
    plainDefinition:
      'When two identical waves meet completely upside-down (180° out of phase), the peak of one wave fills the valley of the other—adding up to instant silence!',
    howItWorks:
      'Enable the ANC (Anti-Noise) switch and watch the cyan inverted wave appear on the Time scope. Dial the Phase knob to 180° and match the ANC Gain to 1.00 to cancel out the airplane cabin roar without touching the music!',
    realWorldExample:
      'Modern noise-canceling headphones have tiny outer microphones that listen to airplane engine roar and immediately play an upside-down anti-noise wave into your ears.',
    diagramType: 'anc_phase',
  },
  overcut: {
    id: 'overcut',
    title: 'Signal Integrity & Over-Filtering',
    subtitle: 'Why Surgical Precision Matters',
    keyTerm: 'Signal Integrity',
    plainDefinition:
      'Removing noise is only half the job—you also have to protect the real audio! If your filter cuts too deep into the music or sensor tones, the sound distorts and loses important information.',
    howItWorks:
      'Keep an eye on the Signal Integrity meter. If you hear crackling static fuzz and see the amber warning flash, widen your Low-Pass/High-Pass band or increase your Notch Q so the cut stays tight around the interference.',
    realWorldExample:
      'In radio astronomy and hospital monitors, over-filtering can accidentally erase a real discovery or a heartbeat signal, so engineers carefully balance noise removal against signal preservation.',
    diagramType: 'overcut',
  },
};

export const INTRO_TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'step_views',
    title: 'Step 1 of 4 — Explore Time & Frequency',
    instruction:
      'Look at the dual oscilloscopes! The top/left shows the live Time wave, and the rainbow spectrum shows Frequency (FFT). Tap the FREQ button to zoom in on the sharp red 60 Hz spike, or DUAL to see both.',
    targetSelector: '#view-mode-group',
    checkComplete: ({ viewMode }) => viewMode === 'freq' || viewMode === 'time',
  },
  {
    id: 'step_notch_on',
    title: 'Step 2 of 4 — Activate the Notch Filter',
    instruction:
      'That tall red tower at 60 Hz is electrical hum from studio power lines. Tap the NOTCH switch to turn on your surgical Notch Filter.',
    targetSelector: '#module-notch',
    checkComplete: ({ filters }) => filters.notchEnabled,
  },
  {
    id: 'step_notch_tune',
    title: 'Step 3 of 4 — Tune to 60 Hz',
    instruction:
      'Drag the NOTCH FREQ knob (or tap the − / + buttons) until it hits ~60 Hz. Watch the sharp red peak flatten into clean background noise!',
    targetSelector: '#knob-notch-freq',
    checkComplete: ({ filters }) =>
      filters.notchEnabled && Math.abs(filters.notchFreq - 60) <= 5,
  },
  {
    id: 'step_lock',
    title: 'Step 4 of 4 — Lock Clean Signal',
    instruction:
      'Keep Signal Integrity high (adjust Notch Q around 6–12 so you don’t over-cut the melody). Hold clarity above 85% to earn your first Digital Crest Certificate!',
    targetSelector: '#metrics-bar',
    checkComplete: ({ metrics }) => metrics.missionPassed,
  },
];
