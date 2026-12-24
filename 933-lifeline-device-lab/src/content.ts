import { BiomaterialOption, StressScenario, VocabTerm } from './types';

export const VOCAB_TERMS: VocabTerm[] = [
  {
    id: 'biocompatibility',
    term: 'Biocompatibility',
    pronunciation: 'BY-oh-kum-PAT-ih-BIL-ih-tee',
    station: 'biomaterials',
    simpleDefinition:
      'How well a material gets along with living human tissue without causing swelling, rust, or an immune system attack.',
    realWorldExample:
      'Medical-grade titanium naturally grows a microscopic protective shield on its surface, so warm, salty body fluids cannot corrode it.',
    keyTakeaway:
      'Safe implants work in harmony with the body instead of triggering rejection.',
  },
  {
    id: 'fatigue_cracking',
    term: 'Fatigue Cracking',
    pronunciation: 'fuh-TEEG KRAK-ing',
    station: 'biomaterials',
    simpleDefinition:
      'Tiny cracks that slowly grow in metal when it bends back and forth thousands or millions of times—like bending a paperclip until it snaps.',
    realWorldExample:
      'A person takes over 1 million steps per year! A shin bone plate that is too thin will crack under repeated walking loads.',
    keyTakeaway:
      'Implants must be thick enough to handle millions of everyday movement cycles.',
  },
  {
    id: 'stress_shielding',
    term: 'Stress Shielding',
    pronunciation: 'stres SHEEL-ding',
    station: 'biomaterials',
    simpleDefinition:
      'When a metal bone plate is too thick and stiff, it carries almost all the body weight—causing the real bone underneath to get lazy and grow weaker.',
    realWorldExample:
      'Living bone stays strong only when it feels healthy everyday force. Engineers balance plate thickness so both bone and metal share the load.',
    keyTakeaway:
      'Too thick is just as risky as too thin—strong bones still need exercise!',
  },
  {
    id: 'osseointegration',
    term: 'Osseointegration (Cell Adhesion)',
    pronunciation: 'AH-see-oh-in-tuh-GRAY-shun',
    station: 'biomaterials',
    simpleDefinition:
      'The process where living bone cells crawl into microscopic pores on an implant and lock onto it like tree roots gripping soil.',
    realWorldExample:
      'Adding a porous hydroxyapatite coating lets the shin bone fuse tightly with a titanium implant so it never wobbles loose.',
    keyTakeaway:
      'Microscopic pores give bone cells cozy anchors to bind tightly.',
  },
  {
    id: 'shock_absorption',
    term: 'Shock Absorption',
    pronunciation: 'shok ab-ZORP-shun',
    station: 'biomaterials',
    simpleDefinition:
      'Spreading out a sudden impact force over time and space so the surrounding bone and tissue are cushioned instead of jarred.',
    realWorldExample:
      'Porous spongy-bone-like layers under an implant act like running-shoe foam every time your heel hits the ground.',
    keyTakeaway:
      'Cushioning layers protect fragile bone edges from sudden jolts.',
  },
  {
    id: 'myoelectric',
    term: 'Myoelectric Sensors',
    pronunciation: 'MY-oh-ee-LEK-trik SEN-surz',
    station: 'prosthetic',
    simpleDefinition:
      'Tiny skin sensors that listen to the faint electrical signals your forearm muscles make whenever you think about closing or opening your hand.',
    realWorldExample:
      'Modern bionic hands read these tiny voltage pulses and translate them into smooth finger motions in milliseconds.',
    keyTakeaway:
      'Your muscles speak in electricity—myoelectric sensors translate that language for robotics.',
  },
  {
    id: 'force_feedback',
    term: 'Grip-Force Feedback',
    pronunciation: 'grip fors FEED-bak',
    station: 'prosthetic',
    simpleDefinition:
      'A smart safety loop where fingertip pressure sensors tell the prosthetic motor to slow down and hold steady before crushing a delicate object.',
    realWorldExample:
      'Without force feedback, a bionic hand could easily crush a paper cup or crack an egg. Feedback makes the grip gentle and reliable.',
    keyTakeaway:
      'Sensing touch force turns raw motor power into delicate human-like control.',
  },
  {
    id: 'vascular_stent',
    term: 'Balloon-Expandable Stent',
    pronunciation: 'buh-LOON ek-SPAN-duh-bul stent',
    station: 'stent',
    simpleDefinition:
      'A tiny metal mesh tube threaded through a blood vessel on a deflated balloon, then gently inflated to prop open a narrowed artery.',
    realWorldExample:
      'Doctors can repair a blocked heart artery through a pinhole in the wrist instead of open-heart surgery—a minimally invasive procedure!',
    keyTakeaway:
      'Inflate just enough to restore healthy blood flow without stretching the vessel wall too far.',
  },
];

export const VOCAB_BY_ID: Record<string, VocabTerm> = Object.fromEntries(
  VOCAB_TERMS.map((t) => [t.id, t])
);

export const TUTORIAL_STEPS = [
  {
    badge: 'Lab Orientation • 1 of 3',
    title: 'Welcome to Lifeline Device Lab!',
    body: 'Hi! I am Dr. Sam Chen, Lead Biomedical Engineer. Your mission is to design life-saving medical devices that work safely inside the human body.',
    calloutTitle: 'Why is the human body a tough workspace?',
    calloutBody:
      'Inside us, it is warm (37 °C), salty, wet, and constantly moving. Ordinary metals can rust, and ordinary plastics can trigger an immune attack!',
    buttonLabel: 'Next: Your 3 Stations',
  },
  {
    badge: 'Lab Orientation • 2 of 3',
    title: 'Three Real-World Engineering Stations',
    body: 'You will test biocompatible shin-bone implants (Station 1), tune a myoelectric bionic hand to lift a fragile egg (Station 2), and deploy a minimally invasive vascular stent (Station 3).',
    calloutTitle: 'Your Lab Notebook',
    calloutBody:
      'Every time a new engineering term appears, a plain-English card pops up and saves automatically into your Lab Notebook so you can review it anytime.',
    buttonLabel: 'Next: Ready to Test',
  },
  {
    badge: 'Lab Orientation • 3 of 3',
    title: 'Start at Station 1: Biomaterials Lab',
    body: 'First up: match safe biomaterials to three different stresses inside the body. Pick a material on the right and press "Run Tissue Scan" to see how living cells react!',
    calloutTitle: 'Pro Tip',
    calloutBody:
      'Don’t worry about mistakes—real biomedical engineers learn by testing, reading sensor data, and refining their designs!',
    buttonLabel: 'Begin Lab Work',
  },
];

export const BIOMATERIALS: BiomaterialOption[] = [
  {
    id: 'titanium',
    name: 'Medical-Grade Titanium',
    shortName: 'Titanium (Ti-6Al-4V)',
    corrosionResistance: 98,
    flexibility: 45,
    strength: 95,
    biocompatible: true,
    summary: 'Ultra-strong, lightweight, and resists salty body fluids with zero rejection.',
    color: '#22d3ee',
  },
  {
    id: 'silicone',
    name: 'Medical Silicone Elastomer',
    shortName: 'Silicone Elastomer',
    corrosionResistance: 95,
    flexibility: 98,
    strength: 30,
    biocompatible: true,
    summary: 'Soft, bendable polymer that cushions moving tissue and insulates pacemaker wires.',
    color: '#34d399',
  },
  {
    id: 'stainless',
    name: '316L Surgical Stainless Steel',
    shortName: '316L Stainless Steel',
    corrosionResistance: 76,
    flexibility: 35,
    strength: 86,
    biocompatible: true,
    summary: 'Strong, cost-effective alloy best suited for short-term surgical fixation screws.',
    color: '#94a3b8',
  },
  {
    id: 'plastic',
    name: 'Untreated Industrial Plastic',
    shortName: 'Untreated Plastic',
    corrosionResistance: 40,
    flexibility: 55,
    strength: 25,
    biocompatible: false,
    summary: 'Leaches harsh chemicals in warm salty fluid and triggers immune inflammation.',
    color: '#fb7185',
  },
];

export const STRESS_SCENARIOS: StressScenario[] = [
  {
    id: 'tibia_plate',
    title: 'Case 1: Permanent Shin Bone Plate',
    bodySite: 'Lower Leg (Tibia)',
    stressDescription:
      'Must survive warm, salty fluid for decades while supporting heavy cyclic walking loads without corroding.',
    idealMaterialId: 'titanium',
    successNote:
      'Excellent match! Titanium forms a self-healing oxide skin, shrugs off salty body fluid, and carries heavy walking loads safely.',
    failureHints: {
      titanium: '',
      silicone:
        'Silicone is biocompatible, but it is far too soft and flexible to hold a fractured shin bone steady!',
      stainless:
        'Surgical stainless steel works for short-term hardware, but over decades in salty fluid titanium resists corrosion and fatigue much better.',
      plastic:
        'Immune Alert! Untreated plastic irritates surrounding tissue and snaps under walking weight.',
    },
  },
  {
    id: 'pacemaker_lead',
    title: 'Case 2: Pacemaker Wire Jacket',
    bodySite: 'Chest & Beating Heart',
    stressDescription:
      'Wraps delicate electrical pacemaker wires that flex 100,000 times a day against soft, moving heart tissue.',
    idealMaterialId: 'silicone',
    successNote:
      'Spot on! Medical silicone elastomer bends smoothly with every heartbeat and keeps soft tissue calm and healthy.',
    failureHints: {
      titanium:
        'Titanium is biocompatible, but a rigid metal jacket cannot flex with a beating heart!',
      silicone: '',
      stainless:
        'Stainless steel is stiff and conducts electricity—it would short-circuit and chafe soft heart tissue.',
      plastic:
        'Immune Alert! Untreated plastic stiffens, cracks, and causes inflammation near the heart.',
    },
  },
  {
    id: 'temp_screw',
    title: 'Case 3: Temporary Healing Pin',
    bodySite: 'Wrist Fracture (Removed in 8 Weeks)',
    stressDescription:
      'Needs high stiffness and easy surgical shaping for a short 8-week recovery before doctors remove it.',
    idealMaterialId: 'stainless',
    successNote:
      'Great engineering judgment! 316L surgical stainless steel gives reliable short-term strength and is easy to remove cleanly after healing.',
    failureHints: {
      titanium:
        'Titanium is great for permanent implants, because bone bonds tightly to it—which actually makes temporary 8-week removal harder!',
      silicone:
        'Silicone is too rubbery to keep broken wrist bones locked in alignment.',
      stainless: '',
      plastic:
        'Immune Alert! Untreated plastic triggers swelling and cannot hold bone alignment.',
    },
  },
];

export const REAL_WORLD_CONNECTIONS = [
  {
    station: 'Orthopedic Implants',
    title: 'Helping Bones Heal Stronger',
    text: 'Biomedical engineers use 3D-printed porous titanium plates and hip stems so living bone cells grow right into the metal, preventing loosening over decades of walking and running.',
  },
  {
    station: 'Myoelectric Prosthetics',
    title: 'Turning Muscle Signals Into Gentle Grip',
    text: 'Modern bionic arms read tiny microvolt signals from forearm muscles and use fingertip pressure sensors so people can tie shoelaces, hold eggs, and play instruments.',
  },
  {
    station: 'Minimally Invasive Stents',
    title: 'Opening Blocked Arteries Through a Pinhole',
    text: 'Balloon-expandable stents let cardiologists restore blood flow through a tiny catheter in the wrist, helping patients recover in days instead of months.',
  },
];
