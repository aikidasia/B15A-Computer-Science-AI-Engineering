import { ConceptDef, TutorialStepDef, UpgradeDef, WeatherWaveDef } from '../types';

export const WEATHER_WAVES: WeatherWaveDef[] = [
  {
    id: 1,
    name: 'Mild Morning',
    kind: 'mild',
    outdoorTempC: 26,
    outdoorSwingC: 1,
    targetIndoorC: 21,
    durationSec: 45,
    hint: 'Gentle outdoor warmth. Keep Compressor & Valve balanced for 3.5+ COP!',
  },
  {
    id: 2,
    name: 'Sunny Afternoon',
    kind: 'sunny',
    outdoorTempC: 33,
    outdoorSwingC: 2,
    targetIndoorC: 21,
    durationSec: 50,
    hint: 'Outdoor heat is rising! Boost Outdoor Condenser Fan to dump heat outside.',
  },
  {
    id: 3,
    name: 'Heat Wave Peak',
    kind: 'heatwave',
    outdoorTempC: 40,
    outdoorSwingC: 2.5,
    targetIndoorC: 22,
    durationSec: 55,
    hint: 'Scorching outside! Watch Compressor overheat—high outdoor airflow is vital.',
  },
  {
    id: 4,
    name: 'Chilly Evening',
    kind: 'chilly',
    outdoorTempC: 12,
    outdoorSwingC: 2,
    targetIndoorC: 21,
    durationSec: 50,
    hint: 'Cool evening air! Ease off Compressor Pressure so the blue coil does not freeze.',
  },
  {
    id: 5,
    name: 'Frost Snap',
    kind: 'frost',
    outdoorTempC: 4,
    outdoorSwingC: 2,
    targetIndoorC: 21,
    durationSec: 55,
    hint: 'Freezing weather! Keep Indoor Fan up and sweep the Defrost Heater over any ice.',
  },
  {
    id: 6,
    name: 'Storm Front',
    kind: 'storm',
    outdoorTempC: 28,
    outdoorSwingC: 11,
    targetIndoorC: 21,
    durationSec: 60,
    hint: 'Wild temperature swings! Rebalance pressure, valve, and fans as the front passes.',
  },
];

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    id: 0,
    title: 'Step 1 of 5 • Meet the Closed Loop',
    text: 'Refrigerant flows in a circle: Cold Evaporator (left) soaks up room heat, Compressor (top) squeezes it hot, Condenser (right) dumps heat outside, and Expansion Valve (bottom) drops the pressure back to icy mist!',
    highlight: 'all',
  },
  {
    id: 1,
    title: 'Step 2 of 5 • Compressor & Condenser',
    text: 'Try nudging Compressor Pressure (bottom-left slider). Higher pressure pushes hot red vapor to the Condenser. Keep Outdoor Cond Fan spinning so it releases heat without overheating!',
    highlight: 'compressor',
  },
  {
    id: 2,
    title: 'Step 3 of 5 • Expansion Valve Throttling',
    text: 'The brass Expansion Valve squeezes liquid into low-pressure mist so it boils cold in the Evaporator. Too closed (<35%) freezes the coil; too open (>80%) loses cooling power!',
    highlight: 'valve',
  },
  {
    id: 3,
    title: 'Step 4 of 5 • Aim for 300–400% Efficiency (COP 3.0+)',
    text: 'Watch the top-left COP readout! Because boiling refrigerant moves heat instead of making it, a balanced loop hits COP 3.0 to 4.0+ (300–400% efficiency) and earns Green Energy Points (GP)!',
    highlight: 'evaporator',
  },
  {
    id: 4,
    title: 'Step 5 of 5 • Defrost Heater & Upgrades',
    text: 'If frost builds on the blue Evaporator pipes, grab the yellow Defrost Heater (or tap the orange Defrost button) and sweep it across the ice! Spend GP in Upgrades to improve your lab.',
    highlight: 'defrost',
  },
];

export const CONCEPTS: Record<string, ConceptDef> = {
  latent_heat: {
    id: 'latent_heat',
    title: 'Latent Heat & Phase Change',
    body: 'When cold liquid refrigerant boils into gas inside the Evaporator, it absorbs a HUGE amount of hidden "latent" heat from indoor air—just like sweat evaporating cools your skin! Then in the Condenser, turning gas back into liquid releases all that heat outdoors.',
    realWorld: 'Real-World HVAC: Every refrigerator, home air conditioner, and heat pump uses this exact phase-change trick to pump heat uphill from cool rooms to hot outdoors.',
  },
  cop: {
    id: 'cop',
    title: 'Coefficient of Performance (COP)',
    body: 'COP compares how much heat you move to how much electricity you spend. A COP of 3.5 means 350% efficiency: for every 1 unit of electricity powering the compressor and fans, your loop moves 3.5 units of heat!',
    realWorld: 'Real-World HVAC: Modern heat pumps achieve COP 3.0–4.5, making them 3 to 4 times more efficient than electric space heaters (which max out at COP 1.0).',
  },
  coil_frost: {
    id: 'coil_frost',
    title: 'Why Evaporator Coils Freeze',
    body: 'If the Expansion Valve is pinched too tight or Indoor Fan airflow is too low, the Evaporator drops below 0°C (32°F). Moisture from the air freezes right onto the copper pipes! Ice acts like a blanket, blocking heat transfer.',
    realWorld: 'Real-World HVAC: Dirty air filters or low airflow cause home AC coils to ice over. Drag the Portable Defrost Heater across the frozen blue pipe sections to melt the ice!',
  },
  overheat: {
    id: 'overheat',
    title: 'Compressor & Condenser Overheat',
    body: 'Squeezing vapor to very high pressure creates intense heat. If the Outdoor Condenser Fan is too slow—especially during a Heat Wave—heat gets trapped in the red pipes and stresses the Compressor motor!',
    realWorld: 'Real-World HVAC: Outdoor AC units need clear airflow and clean fins so the condenser fan can reject heat safely on 100°F summer days.',
  },
  weather_wave: {
    id: 'weather_wave',
    title: 'Adapting to Shifting Weather',
    body: 'Outdoor temperature directly affects how hard your heat pump must work. Hotter outside air means the Condenser needs more airflow and pressure; chilly weather means lower pressure and careful frost prevention.',
    realWorld: 'Real-World HVAC: Smart thermostats and variable-speed heat pumps continuously adjust compressor speed and valve opening as outdoor weather changes.',
  },
  upgrades: {
    id: 'upgrades',
    title: 'Green Energy HVAC Upgrades',
    body: 'Running at high COP (3.0+) earns Green Energy Points (GP). Spend GP in the Upgrades menu to install real engineering hardware like Inverter Compressors, Finned Copper Coils, and Smart Expansion Valves!',
    realWorld: 'Real-World HVAC: Upgrading older single-speed HVAC units to inverter-driven coils cuts building energy use by 30–50%.',
  },
};

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'var_fans',
    name: 'Variable-Speed EC Fans',
    cost: 25,
    shortEffect: '+25% coil airflow effectiveness & lower fan power draw.',
    realWorldNote: 'Electronically commutated (EC) motors adjust fan RPM smoothly to save watts.',
  },
  {
    id: 'turbo_defrost',
    name: 'Ceramic Turbo Defroster',
    cost: 30,
    shortEffect: 'Portable Defrost Heater melts coil ice 2x faster with a wider sweep.',
    realWorldNote: 'Quick defrost cycles restore heat-exchanger airflow with minimal downtime.',
  },
  {
    id: 'finned_coils',
    name: 'Micro-Finned Copper Coils',
    cost: 35,
    shortEffect: '+22% heat transfer on both coils for higher COP.',
    realWorldNote: 'Extra surface area lets refrigerant boil and condense at gentler temperatures.',
  },
  {
    id: 'smart_eev',
    name: 'Smart Expansion Valve (EEV)',
    cost: 45,
    shortEffect: 'Wider sweet spot for throttling & +20% frost safety margin.',
    realWorldNote: 'Electronic Expansion Valves use sensors to meter exact superheat automatically.',
  },
  {
    id: 'anti_frost',
    name: 'Hydrophilic Coil Coating',
    cost: 50,
    shortEffect: 'Slows ice buildup by 40% during cold weather waves.',
    realWorldNote: 'Special coatings shed water droplets before they can freeze into thick frost.',
  },
  {
    id: 'inverter_comp',
    name: 'Inverter Scroll Compressor',
    cost: 55,
    shortEffect: '-22% compressor electricity & +25% overheat protection.',
    realWorldNote: 'Variable-frequency scroll compressors run smoothly at peak efficiency.',
  },
];
