import { GlossaryTerm, ScenarioConfig, TutorialStep, WeatherType } from './types';

export const SCENARIOS: ScenarioConfig[] = [
  {
    id: 'sunny',
    index: 0,
    title: '1. Sunny Intersection',
    shortTitle: 'Sunny (Tutorial)',
    weatherLabel: 'CLEAR SUN',
    durationSec: 42,
    isTutorial: true,
    briefingHeadline: 'Welcome to the Sensor Fusion Cockpit!',
    briefingBody:
      'Self-driving cars combine three different sensors—Camera, Radar, and LiDAR—using a smart math helper called a Kalman Filter. In clear sunshine, all three sensors work great! Follow the 4 quick steps to learn what each sensor sees.',
    realWorldNote:
      'Real autonomous test vehicles blend dozens of sensor readings every second so no single glitch can fool the car.',
    recommendedHint: 'Follow the tutorial steps, then balance all three sensors (~65–85%) with steady Kalman smoothing (~55%).',
    initialWeights: { camera: 15, radar: 10, lidar: 10, kalman: 25 },
    sensors: {
      camera: { clarity: 0.98, ghostNoise: 0.02, statusLabel: 'CRISP RGB', health: 'good' },
      radar: { clarity: 0.90, ghostNoise: 0.05, statusLabel: 'CLEAR DOPPLER', health: 'good' },
      lidar: { clarity: 0.98, ghostNoise: 0.02, statusLabel: 'HIGH-RES 3D', health: 'good' },
    },
    idealKalman: 55,
    spawnIntervalSec: 3.8,
    maxActors: 4,
    takeaway:
      'You fused Camera color boxes, Radar speed arrows, and LiDAR point clouds into one steady Kalman track!',
  },
  {
    id: 'rain',
    index: 1,
    title: '2. Rainy Rush Hour',
    shortTitle: 'Rainy Rush',
    weatherLabel: 'HEAVY RAIN',
    durationSec: 40,
    isTutorial: false,
    briefingHeadline: 'Wet Asphalt Glare & Raindrops!',
    briefingBody:
      'Heavy rain creates shiny reflections on the road and droplets on the camera lens. If you trust the Camera too much right now, shiny puddles can trick the car into Phantom Braking! Turn Camera down and lean on Radar + LiDAR.',
    realWorldNote:
      'Automotive millimeter-wave Radar passes straight through raindrops and detects moving cyclists and cars reliably.',
    recommendedHint: 'Lower Camera (~20–35%), boost Radar (~85–95%) and LiDAR (~70–85%), Kalman ~60%.',
    initialWeights: { camera: 85, radar: 40, lidar: 55, kalman: 45 },
    sensors: {
      camera: { clarity: 0.45, ghostNoise: 0.68, statusLabel: 'GLARE / STREAKS', health: 'warn' },
      radar: { clarity: 0.96, ghostNoise: 0.04, statusLabel: 'RAIN-PIERCING', health: 'good' },
      lidar: { clarity: 0.80, ghostNoise: 0.14, statusLabel: 'MINOR SPRAY', health: 'good' },
    },
    idealKalman: 60,
    spawnIntervalSec: 3.1,
    maxActors: 5,
    takeaway:
      'Turning down the glare-prone Camera and trusting Radar kept the car cruising smoothly without phantom stops.',
  },
  {
    id: 'fog',
    index: 2,
    title: '3. Dense Fog Crossing',
    shortTitle: 'Dense Fog',
    weatherLabel: 'DENSE FOG',
    durationSec: 42,
    isTutorial: false,
    briefingHeadline: 'Zero Visibility for Cameras!',
    briefingBody:
      'Thick fog blinds regular optical cameras—just like when you try to look through a steamy bathroom mirror. Trusting a blinded Camera causes ghost detections and missed pedestrians! Rely on Radar and LiDAR instead.',
    realWorldNote:
      'Because fog scatters visible light much more than long-wavelength radio waves, Radar remains the backbone of foggy highway driving.',
    recommendedHint: 'Drop Camera low (~0–15%), maximize Radar (~90%) & LiDAR (~80%), Kalman ~62%.',
    initialWeights: { camera: 80, radar: 35, lidar: 40, kalman: 40 },
    sensors: {
      camera: { clarity: 0.14, ghostNoise: 0.86, statusLabel: 'BLINDED BY FOG', health: 'bad' },
      radar: { clarity: 0.95, ghostNoise: 0.05, statusLabel: 'FOG-PIERCING', health: 'good' },
      lidar: { clarity: 0.76, ghostNoise: 0.15, statusLabel: 'MID-RANGE OK', health: 'good' },
    },
    idealKalman: 62,
    spawnIntervalSec: 3.0,
    maxActors: 5,
    takeaway:
      'Even in thick fog where cameras fail, fusing Radar velocity with LiDAR geometry tracked every pedestrian safely.',
  },
  {
    id: 'blizzard',
    index: 3,
    title: '4. Blizzard / Heavy Snow',
    shortTitle: 'Blizzard',
    weatherLabel: 'BLIZZARD',
    durationSec: 45,
    isTutorial: false,
    briefingHeadline: 'LiDAR Point-Cloud Scatter!',
    briefingBody:
      'Heavy falling snowflakes bounce LiDAR laser pulses right back to the roof dome, filling the screen with false snow-cloud echoes! If LiDAR stays high, the car will slam the brakes for snowflakes. Dial LiDAR way down and fuse Radar + Camera!',
    realWorldNote:
      'Engineers use weather-adaptive sensor fusion and Kalman filtering to ignore snowflake reflections while keeping fast cyclists tracked.',
    recommendedHint: 'Drop LiDAR low (~5–20%), boost Radar (~95%) + moderate Camera (~55–70%), Kalman ~68%.',
    initialWeights: { camera: 40, radar: 45, lidar: 92, kalman: 35 },
    sensors: {
      camera: { clarity: 0.68, ghostNoise: 0.22, statusLabel: 'CLOSE RANGE OK', health: 'warn' },
      radar: { clarity: 0.95, ghostNoise: 0.06, statusLabel: 'SNOW-PIERCING', health: 'good' },
      lidar: { clarity: 0.22, ghostNoise: 0.92, statusLabel: 'SNOW SCATTER!', health: 'bad' },
    },
    idealKalman: 68,
    spawnIntervalSec: 2.8,
    maxActors: 6,
    takeaway:
      'Master engineer! You cut noisy LiDAR snow-scatter and balanced Radar, Camera, and Kalman smoothing through a blizzard.',
  },
];

export const SCENARIO_BY_ID: Record<WeatherType, ScenarioConfig> = {
  sunny: SCENARIOS[0],
  rain: SCENARIOS[1],
  fog: SCENARIOS[2],
  blizzard: SCENARIOS[3],
};

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'camera',
    stepNumber: 1,
    title: 'Step 1 of 4: Camera Bounding Boxes',
    instruction:
      'Drag the CAMERA slider above 65% to lock color bounding boxes onto pedestrians, cyclists, and traffic lights.',
    conceptTermId: 'bounding_box',
    highlightSlider: 'camera',
    checkComplete: (w) => w.camera >= 65,
    successText: 'Nice! Cyan bounding boxes now classify every walker, cyclist, and signal.',
  },
  {
    id: 'radar',
    stepNumber: 2,
    title: 'Step 2 of 4: Radar Velocity Vectors',
    instruction:
      'Now raise the RADAR slider above 65% to measure exact speed and direction arrows—even through bad weather.',
    conceptTermId: 'doppler_radar',
    highlightSlider: 'radar',
    checkComplete: (w) => w.radar >= 65,
    successText: 'Locked in! Glowing amber velocity arrows show where each target is heading.',
  },
  {
    id: 'lidar',
    stepNumber: 3,
    title: 'Step 3 of 4: LiDAR 3D Point Clouds',
    instruction:
      'Slide LIDAR above 65% to paint exact emerald laser point-clouds around every object and curb.',
    conceptTermId: 'point_cloud',
    highlightSlider: 'lidar',
    checkComplete: (w) => w.lidar >= 65,
    successText: 'Awesome! Crisp laser dots map exact distances to the centimeter.',
  },
  {
    id: 'kalman',
    stepNumber: 4,
    title: 'Step 4 of 4: Kalman Filter Fusion',
    instruction:
      'Set KALMAN SMOOTHING between 45% and 75% to merge all three sensors into one tight, steady predicted track!',
    conceptTermId: 'kalman_filter',
    highlightSlider: 'kalman',
    checkComplete: (w) => w.kalman >= 45 && w.kalman <= 75,
    successText: 'Calibration complete! Watch the violet uncertainty ellipse shrink as sensors agree.',
  },
];

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'sensor_fusion',
    term: 'Sensor Fusion',
    badgeColor: '#c084fc',
    plainDefinition:
      'Combining information from multiple sensors (like Camera, Radar, and LiDAR) to create one picture that is smarter and safer than any single sensor alone.',
    analogy:
      'Like crossing a street using both your eyes (to see cars) and your ears (to hear an engine around a corner).',
    inGameTip:
      'Give higher weight to sensors that are clear in the current weather, and turn down noisy sensors.',
  },
  {
    id: 'kalman_filter',
    term: 'Kalman Filter',
    badgeColor: '#a855f7',
    plainDefinition:
      'A clever math recipe that predicts where a moving object will be next, then gently corrects that guess using new noisy sensor readings.',
    analogy:
      'Like catching a frisbee in the wind—your brain predicts its path instead of jerking your hand at every tiny wobble.',
    inGameTip:
      'Keep Kalman Smoothing around 50–70%: too low gets jumpy (phantom brakes); too high lags behind fast cyclists!',
  },
  {
    id: 'phantom_braking',
    term: 'Phantom Braking',
    badgeColor: '#f87171',
    plainDefinition:
      'When a self-driving car slams on the brakes for a "ghost" obstacle that is not actually there—usually caused by glare, fog, or snowflake sensor noise.',
    analogy:
      'Like flinching at a shadow on a wall thinking it was a bug.',
    inGameTip:
      'Lower any sensor showing a yellow/red noise warning so false ghost echoes do not trigger emergency stops.',
  },
  {
    id: 'bounding_box',
    term: 'Bounding Box (Camera)',
    badgeColor: '#38bdf8',
    plainDefinition:
      'A colored rectangle an AI camera draws around objects it recognizes, along with a label like "Pedestrian" or "Traffic Light: Green".',
    analogy:
      'Like drawing a highlighter frame around every person in a class photo so you can count them.',
    inGameTip:
      'Cameras read colors and shapes best in sunny weather, but struggle with rain glare and dense fog.',
  },
  {
    id: 'doppler_radar',
    term: 'Doppler Radar',
    badgeColor: '#fbbf24',
    plainDefinition:
      'A radio-wave sensor that bounces invisible pulses off objects to measure their exact speed and direction, even through rain, fog, and snow.',
    analogy:
      'Like hearing an ambulance siren change pitch as it zooms past—radar uses that same Doppler shift with radio waves.',
    inGameTip:
      'Radar is your most reliable all-weather partner, though its shape outline is fuzzier than LiDAR.',
  },
  {
    id: 'point_cloud',
    term: 'Point Cloud (LiDAR)',
    badgeColor: '#34d399',
    plainDefinition:
      'Thousands of tiny laser-measured 3D dots that trace the exact shape and distance of cars, cyclists, and curbs.',
    analogy:
      'Like tracing an invisible statue by tapping it with thousands of glowing pins to reveal its exact shape.',
    inGameTip:
      'LiDAR is razor-sharp in sun and fog, but heavy snowflakes reflect the laser beams and create scatter noise.',
  },
  {
    id: 'uncertainty_ellipse',
    term: 'Uncertainty Ellipse',
    badgeColor: '#e879f9',
    plainDefinition:
      'The glowing oval around a tracked target showing how sure the computer is about its exact position. Small oval = high confidence; big oval = noisy guess.',
    analogy:
      'Like a weather forecast cone—when data is clear, the cone is narrow; when noisy, it spreads wide.',
    inGameTip:
      'Watch the violet oval around pedestrians: tune your sliders until it shrinks tightly around them!',
  },
];
