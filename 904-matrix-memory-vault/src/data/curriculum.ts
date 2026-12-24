import type { ConceptDef, MissionDef, TutorialStepDef } from '../types';

export const CONCEPTS: Record<string, ConceptDef> = {
  latch: {
    id: 'latch',
    kicker: 'CONCEPT · FEEDBACK-LOOP LATCH',
    title: 'How Electricity Remembers a 1 or 0',
    body: 'Inside every memory cell is a tiny circuit called a feedback-loop latch. It feeds its own electrical output right back into its input—like a switch that holds itself ON or OFF—so it keeps remembering a 1 or 0 for as long as the chip has power.',
    realWorld: 'Real-World Link: Static RAM (SRAM) inside modern CPUs uses feedback-loop latches to store data in just a few nanoseconds!'
  },
  decoder: {
    id: 'decoder',
    kicker: 'CONCEPT · ROW & COLUMN DECODER',
    title: 'Pinpointing One Cell in a 2D Matrix',
    body: 'Wiring 64 cells individually would take too many wires. Instead, a 2D RAM grid uses 8 Row wires and 8 Column wires. Only the single cell where the glowing Row beam and Column beam cross wakes up—leaving every neighbor untouched.',
    realWorld: 'Real-World Link: A single 16 GB RAM stick uses gigantic 2D matrices with thousands of rows and columns to find any byte instantly.'
  },
  writeEnable: {
    id: 'writeEnable',
    kicker: 'CONCEPT · WRITE-ENABLE GATE',
    title: 'Safe Reads vs. Clean Overwrites',
    body: 'The Write-Enable wire acts like a security gate. When Write-Enable is ON, pulsing sends new electricity into the latch and cleanly overwrites the old bit. When Write-Enable is OFF, the gate stays locked so you can safely read the cell without changing it.',
    realWorld: 'Real-World Link: Without a Write-Enable signal, simply checking your score or opening a file could accidentally erase it!'
  },
  dataBus: {
    id: 'dataBus',
    kicker: 'CONCEPT · DATA BUS',
    title: 'The Shared Highway for Bits',
    body: 'All memory cells share a common highway called the Data Bus. When you read a cell, its latch pushes its stored 1 or 0 out onto the Data Bus so the processor can use it.',
    realWorld: 'Real-World Link: Modern computers use 64-bit Data Buses that carry 64 glowing bits side by side in a single clock tick.'
  },
  byteEncoding: {
    id: 'byteEncoding',
    kicker: 'CONCEPT · 8-BIT BYTES',
    title: 'Turning 8 Latches into Letters & Colors',
    body: 'One latch holds a single bit (0 or 1). Eight latches lined up in a row form 1 Byte (256 possible patterns). Computers use bytes to encode letters (ASCII), pixel colors (RGB), and game coordinates.',
    realWorld: 'Real-World Link: Every letter you type in a text message is stored in your phone’s RAM as an 8-bit byte!'
  }
};

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    id: 'select_cell',
    title: '1. Aim the Row & Column Decoders',
    body: 'Select cell R2, C3 to cross the glowing Row 2 and Column 3 decoder beams right on top of that latch.',
    tip: 'Tap cell R2, C3 directly on the neon grid (or use the Row/Col +/− buttons).',
    highlightTarget: 'grid',
    targetCell: { row: 2, col: 3 }
  },
  {
    id: 'set_data_in',
    title: '2. Load a "1" onto Data Input',
    body: 'Before writing to memory, set the Data Input wire to 1 so high voltage is ready at the latch gate.',
    tip: 'Press the "1" button under DATA IN (or press key 1).',
    highlightTarget: 'dataIn',
    targetCell: { row: 2, col: 3 }
  },
  {
    id: 'enable_write',
    title: '3. Flip Write-Enable ON',
    body: 'Right now the memory vault is in safe READ mode. Turn WRITE-ENABLE ON to unlock the target cell for writing.',
    tip: 'Click WRITE-ENABLE so it switches to ON · WRITE (or press W).',
    highlightTarget: 'writeEnable',
    targetCell: { row: 2, col: 3 }
  },
  {
    id: 'pulse_write',
    title: '4. Pulse the Wire to Store the Bit',
    body: 'Send an electrical pulse down the Row & Column wires. Watch the latch loop at R2, C3 lock in the 1 and flash cyan!',
    tip: 'Press PULSE WIRE (or Space / Enter).',
    highlightTarget: 'pulse',
    targetCell: { row: 2, col: 3 }
  },
  {
    id: 'safe_read',
    title: '5. Turn Write-Enable OFF & Safe-Read',
    body: 'Now flip WRITE-ENABLE back OFF and press PULSE WIRE again. The latch outputs its stored 1 to the Data Bus without changing!',
    tip: 'Switch WRITE-ENABLE OFF, then press PULSE WIRE.',
    highlightTarget: 'writeEnable',
    targetCell: { row: 2, col: 3 }
  }
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'm1_overwrite',
    index: 0,
    title: 'Clean Overwrite & Safe Read',
    shortDesc: 'Practice updating a live memory cell without disturbing its neighbors.',
    conceptId: 'writeEnable',
    sequence: [
      {
        op: 'write',
        row: 1,
        col: 4,
        bit: 1,
        hint: 'Write 1 into cell R1, C4 (Write-Enable ON, Data In = 1, then Pulse).'
      },
      {
        op: 'overwrite',
        row: 1,
        col: 4,
        bit: 0,
        hint: 'Clean Overwrite: Keep Write-Enable ON, set Data In = 0, and Pulse R1, C4 to replace the 1 with 0.'
      },
      {
        op: 'read',
        row: 1,
        col: 4,
        bit: 0,
        hint: 'Safe Retrieval: Turn Write-Enable OFF and Pulse R1, C4 to read 0 onto the Data Bus.'
      }
    ],
    completionTitle: 'Clean Overwrite Mastered!',
    completionBody: 'You replaced a stored 1 with a 0 inside the exact same feedback-loop latch, then read it safely onto the Data Bus—all in a few dozen nanoseconds.',
    completionRealWorld: 'Every time your score changes in a video game, RAM performs a clean overwrite just like that!'
  },
  {
    id: 'm2_ascii_a',
    index: 1,
    title: "Store ASCII Letter 'A'",
    shortDesc: "Program Row R0 with the 8-bit ASCII byte 01000001 (65 = 'A'), then safely read R0, C7.",
    conceptId: 'byteEncoding',
    targetRow: 0,
    targetBits: [0, 1, 0, 0, 0, 0, 0, 1],
    targetLabel: "ASCII 'A' (65)",
    verifyRead: { row: 0, col: 7, expectedBit: 1 },
    completionTitle: "Byte Stored: Letter 'A'!",
    completionBody: "Row R0 now holds 01000001—the universal ASCII code for uppercase 'A'. Only two latches needed to be flipped to 1!",
    completionRealWorld: 'When you type a document or chat message, each character sits in RAM as an 8-bit row of latches.'
  },
  {
    id: 'm3_ascii_hi',
    index: 2,
    title: "Store ASCII Letter 'H'",
    shortDesc: "Write 01001000 (72 = 'H') into Row R2 without altering Row R0, then safely read R2, C4.",
    conceptId: 'decoder',
    targetRow: 2,
    targetBits: [0, 1, 0, 0, 1, 0, 0, 0],
    targetLabel: "ASCII 'H' (72)",
    verifyRead: { row: 2, col: 4, expectedBit: 1 },
    completionTitle: 'Neighboring Rows Protected!',
    completionBody: "Because the Row & Column decoders only energize one intersection at a time, Row R0 kept 'A' safely intact while you stored 'H' in Row R2.",
    completionRealWorld: 'Address isolation is why opening a new browser tab never scrambles the data in your other tabs.'
  },
  {
    id: 'm4_pixel_cyan',
    index: 3,
    title: 'Program a Neon Pixel Byte',
    shortDesc: 'Store brightness value 214 (11010110) in Row R4 to power a cyan screen pixel, then read R4, C0.',
    conceptId: 'dataBus',
    targetRow: 4,
    targetBits: [1, 1, 0, 1, 0, 1, 1, 0],
    targetLabel: 'CYAN PIXEL (214)',
    swatchColor: '#1ad6eb',
    verifyRead: { row: 4, col: 0, expectedBit: 1 },
    completionTitle: 'Video RAM Pixel Lit!',
    completionBody: 'You encoded brightness 214 (128+64+16+4+2) across 8 latches in Row R4 and sent a verification bit out on the Data Bus.',
    completionRealWorld: 'Graphics cards use Video RAM (VRAM) matrices storing millions of RGB pixel bytes refreshed 60+ times every second.'
  },
  {
    id: 'm5_patch_sensor',
    index: 4,
    title: 'Patch Corrupted Sensor Byte',
    shortDesc: 'Row R6 holds 10110011. Cleanly overwrite just 2 bits to repair it to 10010111 (151), then read R6, C5.',
    seedCells: [
      { row: 6, col: 0, bit: 1 },
      { row: 6, col: 1, bit: 0 },
      { row: 6, col: 2, bit: 1 },
      { row: 6, col: 3, bit: 1 },
      { row: 6, col: 4, bit: 0 },
      { row: 6, col: 5, bit: 0 },
      { row: 6, col: 6, bit: 1 },
      { row: 6, col: 7, bit: 1 }
    ],
    targetRow: 6,
    targetBits: [1, 0, 0, 1, 0, 1, 1, 1],
    targetLabel: 'SENSOR OK (151)',
    verifyRead: { row: 6, col: 5, expectedBit: 1 },
    completionTitle: 'Memory Vault Architect Certified!',
    completionBody: 'You repaired the sensor byte by overwriting only R6, C2 (1→0) and R6, C5 (0→1) while keeping all 6 healthy bits untouched. Free Lab Mode is now unlocked!',
    completionRealWorld: 'Spacecraft and servers use Error-Correcting Code (ECC) RAM to detect and overwrite single flipped bits in nanoseconds.'
  }
];
