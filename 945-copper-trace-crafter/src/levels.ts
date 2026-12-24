import type { LevelDef, BoardState, DrcResult } from './types';

export const LEVELS: LevelDef[] = [
  // LEVEL 1: Interactive Onboarding Tutorial — Pads, Traces & DRC
  {
    id: 1,
    title: 'First Blink',
    subtitle: 'Tutorial: Pads, Traces & DRC',
    briefing:
      'Connect the Microcontroller and Battery to the Status LED using Top-Red copper traces, then run DRC to fabricate!',
    cols: 10,
    rows: 7,
    unlockConcept: 'traces',
    allowLayers: false,
    allowPowerWidth: false,
    keepouts: [],
    components: [
      {
        id: 'mcu',
        label: 'MCU',
        sublabel: 'Brain Chip',
        type: 'mcu',
        x: 1,
        y: 1,
        w: 2,
        h: 3,
        pads: [
          { id: 'mcu_led', x: 2, y: 2, netId: 'LED_SIG', pinLabel: 'D1' },
        ],
      },
      {
        id: 'bat',
        label: '3V',
        sublabel: 'Battery',
        type: 'battery',
        x: 1,
        y: 5,
        w: 2,
        h: 1,
        pads: [
          { id: 'bat_vcc', x: 2, y: 5, netId: 'LED_VCC', pinLabel: '+' },
        ],
      },
      {
        id: 'led',
        label: 'LED',
        sublabel: 'Status Light',
        type: 'led',
        x: 7,
        y: 2,
        w: 2,
        h: 3,
        pads: [
          { id: 'led_sig', x: 7, y: 2, netId: 'LED_SIG', pinLabel: 'IN' },
          { id: 'led_vcc', x: 7, y: 4, netId: 'LED_VCC', pinLabel: 'V+' },
        ],
      },
    ],
    nets: [
      {
        id: 'LED_SIG',
        label: 'LED Signal',
        kind: 'signal',
        padIds: ['mcu_led', 'led_sig'],
        badgeColor: '#F472B6',
      },
      {
        id: 'LED_VCC',
        label: 'LED Supply',
        kind: 'signal',
        padIds: ['bat_vcc', 'led_vcc'],
        badgeColor: '#38BDF8',
      },
    ],
  },

  // LEVEL 2: Crossing Paths — Bottom-Blue Layer & Via Holes
  {
    id: 2,
    title: 'Crossing Paths',
    subtitle: '2-Layer Vias & Overpasses',
    briefing:
      'DATA_A and DATA_B must cross each other to reach the Display. Drill a Via (V) to hop to the Bottom-Blue layer!',
    cols: 10,
    rows: 7,
    unlockConcept: 'vias',
    allowLayers: true,
    allowPowerWidth: false,
    keepouts: [
      { x: 4, y: 0 },
      { x: 5, y: 0 },
      { x: 4, y: 6 },
      { x: 5, y: 6 },
    ],
    components: [
      {
        id: 'mcu',
        label: 'MCU',
        sublabel: 'Controller',
        type: 'mcu',
        x: 1,
        y: 1,
        w: 2,
        h: 5,
        pads: [
          { id: 'mcu_a', x: 2, y: 2, netId: 'DATA_A', pinLabel: 'TXA' },
          { id: 'mcu_b', x: 2, y: 4, netId: 'DATA_B', pinLabel: 'TXB' },
        ],
      },
      {
        id: 'disp',
        label: 'OLED',
        sublabel: 'Display',
        type: 'sensor',
        x: 7,
        y: 1,
        w: 2,
        h: 5,
        pads: [
          { id: 'disp_b', x: 7, y: 2, netId: 'DATA_B', pinLabel: 'RXB' },
          { id: 'disp_a', x: 7, y: 4, netId: 'DATA_A', pinLabel: 'RXA' },
        ],
      },
    ],
    nets: [
      {
        id: 'DATA_A',
        label: 'Data Line A',
        kind: 'signal',
        padIds: ['mcu_a', 'disp_a'],
        badgeColor: '#34D399',
      },
      {
        id: 'DATA_B',
        label: 'Data Line B',
        kind: 'signal',
        padIds: ['mcu_b', 'disp_b'],
        badgeColor: '#60A5FA',
      },
    ],
  },

  // LEVEL 3: Heavy Current — Wide Power Rails
  {
    id: 3,
    title: 'Heavy Current',
    subtitle: 'Wide Power Rails & Thermal Safety',
    briefing:
      'Power the MCU and DC Motor from the 5V Regulator using Wide (2x) Power Traces so they never overheat!',
    cols: 11,
    rows: 7,
    unlockConcept: 'power',
    allowLayers: true,
    allowPowerWidth: true,
    keepouts: [{ x: 5, y: 3 }],
    components: [
      {
        id: 'vreg',
        label: 'VREG',
        sublabel: '5V Regulator',
        type: 'vreg',
        x: 1,
        y: 1,
        w: 2,
        h: 2,
        pads: [
          { id: 'vreg_5v', x: 2, y: 2, netId: '5V_PWR', pinLabel: '5V' },
        ],
      },
      {
        id: 'mcu',
        label: 'MCU',
        sublabel: 'Driver Logic',
        type: 'mcu',
        x: 1,
        y: 4,
        w: 2,
        h: 2,
        pads: [
          { id: 'mcu_5v', x: 2, y: 4, netId: '5V_PWR', pinLabel: '5V' },
          { id: 'mcu_pwm', x: 2, y: 5, netId: 'MOTOR_PWM', pinLabel: 'PWM' },
        ],
      },
      {
        id: 'motor',
        label: 'MOTOR',
        sublabel: 'DC Actuator',
        type: 'motor',
        x: 8,
        y: 2,
        w: 2,
        h: 4,
        pads: [
          { id: 'mot_5v', x: 8, y: 2, netId: '5V_PWR', pinLabel: '5V' },
          { id: 'mot_pwm', x: 8, y: 5, netId: 'MOTOR_PWM', pinLabel: 'PWM' },
        ],
      },
    ],
    nets: [
      {
        id: '5V_PWR',
        label: '5V Power Rail',
        kind: 'power',
        padIds: ['vreg_5v', 'mcu_5v', 'mot_5v'],
        badgeColor: '#F59E0B',
      },
      {
        id: 'MOTOR_PWM',
        label: 'Motor Speed',
        kind: 'signal',
        padIds: ['mcu_pwm', 'mot_pwm'],
        badgeColor: '#38BDF8',
      },
    ],
  },

  // LEVEL 4: Quiet Signals — Clock vs Analog Crosstalk
  {
    id: 4,
    title: 'Quiet Signals',
    subtitle: 'Preventing Clock Crosstalk (EMI)',
    briefing:
      'Keep the fast Clock (CLK) trace at least 1 grid square away from the delicate Analog Temp Sensor (ANALOG_IN), and use Wide copper for 3V3_PWR!',
    cols: 11,
    rows: 7,
    unlockConcept: 'crosstalk',
    allowLayers: true,
    allowPowerWidth: true,
    keepouts: [{ x: 5, y: 1 }],
    components: [
      {
        id: 'mcu',
        label: 'MCU',
        sublabel: 'Signal Hub',
        type: 'mcu',
        x: 1,
        y: 1,
        w: 2,
        h: 5,
        pads: [
          { id: 'mcu_clk', x: 2, y: 1, netId: 'CLK', pinLabel: 'CLK' },
          { id: 'mcu_adc', x: 2, y: 3, netId: 'ANALOG_IN', pinLabel: 'ADC' },
          { id: 'mcu_3v3', x: 2, y: 5, netId: '3V3_PWR', pinLabel: '3V3' },
        ],
      },
      {
        id: 'osc',
        label: 'OSC',
        sublabel: '16MHz Clock',
        type: 'clock',
        x: 8,
        y: 1,
        w: 2,
        h: 2,
        pads: [
          { id: 'osc_clk', x: 8, y: 1, netId: 'CLK', pinLabel: 'CLK' },
        ],
      },
      {
        id: 'temp',
        label: 'TEMP',
        sublabel: 'Analog Sensor',
        type: 'sensor',
        x: 8,
        y: 3,
        w: 2,
        h: 3,
        pads: [
          { id: 'temp_out', x: 8, y: 3, netId: 'ANALOG_IN', pinLabel: 'OUT' },
          { id: 'temp_3v3', x: 8, y: 5, netId: '3V3_PWR', pinLabel: '3V3' },
        ],
      },
    ],
    nets: [
      {
        id: 'CLK',
        label: '16MHz Clock',
        kind: 'clock',
        padIds: ['mcu_clk', 'osc_clk'],
        badgeColor: '#C084FC',
      },
      {
        id: 'ANALOG_IN',
        label: 'Analog Temp',
        kind: 'analog',
        padIds: ['mcu_adc', 'temp_out'],
        badgeColor: '#2DD4BF',
      },
      {
        id: '3V3_PWR',
        label: '3.3V Power',
        kind: 'power',
        padIds: ['mcu_3v3', 'temp_3v3'],
        badgeColor: '#F59E0B',
      },
    ],
  },

  // LEVEL 5: Full Sensor Hub — Capstone Challenge
  {
    id: 5,
    title: 'Full Sensor Hub',
    subtitle: 'Capstone: Vias + Power + EMI',
    briefing:
      'Route a complete telemetry board! Combine Vias for crossing buses, Wide Power Rails for 5V_PWR, and clean spacing between CLK and ANALOG_IN.',
    cols: 12,
    rows: 8,
    allowLayers: true,
    allowPowerWidth: true,
    keepouts: [{ x: 5, y: 4 }],
    components: [
      {
        id: 'mcu',
        label: 'MCU',
        sublabel: 'Main Core',
        type: 'mcu',
        x: 1,
        y: 1,
        w: 2,
        h: 4,
        pads: [
          { id: 'mcu_clk', x: 2, y: 1, netId: 'CLK', pinLabel: 'CLK' },
          { id: 'mcu_spi', x: 2, y: 2, netId: 'SPI_DATA', pinLabel: 'SPI' },
          { id: 'mcu_adc', x: 2, y: 3, netId: 'ANALOG_IN', pinLabel: 'ADC' },
          { id: 'mcu_5v', x: 2, y: 4, netId: '5V_PWR', pinLabel: '5V' },
        ],
      },
      {
        id: 'vreg',
        label: 'VREG',
        sublabel: '5V Supply',
        type: 'vreg',
        x: 1,
        y: 6,
        w: 2,
        h: 1,
        pads: [
          { id: 'vreg_5v', x: 2, y: 6, netId: '5V_PWR', pinLabel: '5V' },
        ],
      },
      {
        id: 'mem',
        label: 'FLASH',
        sublabel: 'Memory',
        type: 'memory',
        x: 5,
        y: 1,
        w: 2,
        h: 2,
        pads: [
          { id: 'mem_clk', x: 5, y: 1, netId: 'CLK', pinLabel: 'CLK' },
          { id: 'mem_spi', x: 6, y: 2, netId: 'SPI_DATA', pinLabel: 'DAT' },
        ],
      },
      {
        id: 'radio',
        label: 'RADIO',
        sublabel: 'Telemetry',
        type: 'radio',
        x: 9,
        y: 1,
        w: 2,
        h: 2,
        pads: [
          { id: 'rad_clk', x: 9, y: 1, netId: 'CLK', pinLabel: 'CLK' },
          { id: 'rad_spi', x: 9, y: 2, netId: 'SPI_DATA', pinLabel: 'DAT' },
        ],
      },
      {
        id: 'sens',
        label: 'SENS',
        sublabel: 'Analog Hub',
        type: 'sensor',
        x: 9,
        y: 5,
        w: 2,
        h: 2,
        pads: [
          { id: 'sens_in', x: 9, y: 5, netId: 'ANALOG_IN', pinLabel: 'IN' },
          { id: 'sens_5v', x: 9, y: 6, netId: '5V_PWR', pinLabel: '5V' },
        ],
      },
    ],
    nets: [
      {
        id: 'CLK',
        label: 'System Clock',
        kind: 'clock',
        padIds: ['mcu_clk', 'mem_clk', 'rad_clk'],
        badgeColor: '#C084FC',
      },
      {
        id: 'SPI_DATA',
        label: 'SPI Data Bus',
        kind: 'signal',
        padIds: ['mcu_spi', 'mem_spi', 'rad_spi'],
        badgeColor: '#38BDF8',
      },
      {
        id: 'ANALOG_IN',
        label: 'Analog Sensor',
        kind: 'analog',
        padIds: ['mcu_adc', 'sens_in'],
        badgeColor: '#2DD4BF',
      },
      {
        id: '5V_PWR',
        label: '5V Power Rail',
        kind: 'power',
        padIds: ['vreg_5v', 'mcu_5v', 'sens_5v'],
        badgeColor: '#F59E0B',
      },
    ],
  },
];

export function getTutorialHint(
  level: LevelDef,
  board: BoardState,
  liveDrc: DrcResult,
  drcPassed: boolean,
  isTouch: boolean,
): string | null {
  if (drcPassed) {
    return 'Fabrication Passed! Your board is clean and ready for the next design.';
  }
  if (level.id === 1) {
    if (board.segments.length === 0) {
      return isTouch
        ? 'Step 1: Touch and drag from the gold LED_SIG pad (D1) on the MCU over to the matching IN pad on the LED.'
        : 'Step 1: Click and drag from the gold D1 pad on the MCU across the grid to the matching IN pad on the LED.';
    }
    if (liveDrc.connectedNets === 0) {
      return 'Keep dragging your red copper trace until it touches the matching gold pad on the LED!';
    }
    if (liveDrc.connectedNets === 1) {
      return 'Step 2: Awesome! Now connect the remaining net (Battery + to LED V+) without crossing your first trace.';
    }
    return 'Step 3: Both nets connected! Tap "Run DRC & Fabricate" to verify and build your first PCB!';
  }
  if (level.id === 2) {
    if (board.vias.length === 0 && liveDrc.connectedNets < liveDrc.totalNets) {
      return 'Tip: Route one signal on Top (Red). For the second, tap Via (V) to drill through to Bottom (Blue) and cross safely underneath!';
    }
  }
  if (level.id === 3) {
    if (liveDrc.overheatedSegments.length > 0) {
      return 'Warning: Glowing orange traces are too narrow for 5V_PWR! Switch to Wide Power (W) and trace over them to thicken them.';
    }
  }
  if (level.id === 4) {
    if (liveDrc.crosstalkPairs.length > 0) {
      return 'Warning: Purple waves show Clock-to-Analog Crosstalk! Reroute CLK or ANALOG_IN so there is at least 1 empty square between them.';
    }
  }
  return null;
}
