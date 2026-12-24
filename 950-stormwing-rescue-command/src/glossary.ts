export interface GlossaryEntry {
  id: string;
  term: string;
  station: string;
  shortDef: string;
  realWorld: string;
}

export const GLOSSARY: Record<string, GlossaryEntry> = {
  pcb: {
    id: 'pcb',
    term: 'PCB (Printed Circuit Board)',
    station: 'Station 1 · Hardware',
    shortDef:
      'The flat fiberglass board inside a drone that connects its brain (microcontroller), sensors, and power lines with copper pathways.',
    realWorld:
      'Engineers choose how much power (Watts) the PCB uses so the AI computer runs smoothly without draining the battery too fast.',
  },
  lipo: {
    id: 'lipo',
    term: 'LiPo Battery (mAh & Wh)',
    station: 'Station 1 · Hardware',
    shortDef:
      'A lightweight rechargeable Lithium-Polymer battery. mAh measures charge size, while Watt-hours (Wh) measure total energy available.',
    realWorld:
      'Bigger batteries store more energy, but they also add weight—so every gram must be balanced against the medical cargo.',
  },
  payload: {
    id: 'payload',
    term: 'Payload & Takeoff Weight',
    station: 'Station 1 · Hardware',
    shortDef:
      'Payload is the useful cargo a drone carries (like emergency medicine). Total takeoff weight is the drone frame + battery + payload.',
    realWorld:
      'If total weight exceeds the motors’ safe lift limit, the drone cannot take off reliably in a storm.',
  },
  liftToDrag: {
    id: 'liftToDrag',
    term: 'Lift-to-Drag Ratio (L/D)',
    station: 'Station 2 · Aerodynamics',
    shortDef:
      'How much upward lift a wing creates compared to the air resistance (drag) slowing it down. Higher L/D means farther flight per charge.',
    realWorld:
      'Gliders and long-range rescue drones use sleek, efficient wings to travel miles over ocean waves without wasting battery.',
  },
  airfoil: {
    id: 'airfoil',
    term: 'Airfoil Angle (Angle of Attack)',
    station: 'Station 2 · Aerodynamics',
    shortDef:
      'The tilt of the wing into the oncoming wind. A gentle tilt creates strong lift; tilting too steep causes air to break away (a stall!).',
    realWorld:
      'Pilots and autopilot computers carefully limit wing tilt during typhoon gusts to stay stable and avoid stalling.',
  },
  cnn: {
    id: 'cnn',
    term: 'CNN (Convolutional Neural Network)',
    station: 'Station 3 · AI Vision',
    shortDef:
      'A type of AI designed to recognize patterns in images—like spotting people waving on rooftops or rescue flares from high above.',
    realWorld:
      'CNNs slide tiny pattern filters across camera photos to calculate a confidence score (0% to 100%) for every detection.',
  },
  lowLightBias: {
    id: 'lowLightBias',
    term: 'Low-Light AI Bias',
    station: 'Station 3 · AI Vision',
    shortDef:
      'When an AI is trained mostly on sunny daytime photos, it becomes blind or inaccurate in dark storm clouds—unfairly missing people in dim areas.',
    realWorld:
      'Auditing training data and balancing low-light + thermal examples ensures life-saving AI works equally well for every community.',
  },
  meshRouting: {
    id: 'meshRouting',
    term: 'Resilient Mesh Network',
    station: 'Station 4 · Mesh Network',
    shortDef:
      'A web of radios where every buoy, drone, and base station can pass data packets for its neighbors—no single tower holds everything together.',
    realWorld:
      'If a typhoon wave knocks out one relay buoy, mesh routing automatically sends coordinates around the break via a backup path.',
  },
  redundancy: {
    id: 'redundancy',
    term: 'Redundant Paths (Fault Tolerance)',
    station: 'Station 4 · Mesh Network',
    shortDef:
      'Having at least two independent routes between communities and headquarters so a single failure never cuts off communication.',
    realWorld:
      'Emergency responders, spacecraft, and the internet itself rely on redundant paths to stay online during disasters.',
  },
};

export const GLOSSARY_LIST: GlossaryEntry[] = Object.values(GLOSSARY);
