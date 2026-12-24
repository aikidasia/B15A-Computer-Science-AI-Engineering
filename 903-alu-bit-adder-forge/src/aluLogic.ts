import type { TelemetryFlags } from './types';

export interface BitLaneResult {
  bit: number;
  a: number;
  b: number;
  bEff: number;
  cin: number;
  sum: number;
  cout: number;
}

export interface Alu8Result {
  lanes: BitLaneResult[];
  unsignedSum: number;
  signedSum: number;
  signedA: number;
  signedB: number;
  flags: TelemetryFlags;
  binaryStr: string;
}

export function toSigned8(val: number): number {
  const v = val & 0xff;
  return v >= 128 ? v - 256 : v;
}

export function toBinary8(val: number): string {
  return (val & 0xff).toString(2).padStart(8, '0');
}

/**
 * Simulates an 8-bit Ripple-Carry Adder/Subtractor.
 * When subMode is true, computes A + (~B) + 1 (Two's-Complement subtraction).
 * `carryLinked[i]` indicates whether Cout of bit i is wired into Cin of bit i+1 (for i=0..6).
 * `poweredMask[i]` indicates whether lane i has stable power (unpowered lanes output 0).
 */
export function computeAlu8(
  aByte: number,
  bByte: number,
  subMode: boolean,
  carryLinked: boolean[],
  poweredMask: boolean[]
): Alu8Result {
  const lanes: BitLaneResult[] = [];
  let sumByte = 0;
  let cin = subMode ? 1 : 0;

  for (let i = 0; i < 8; i++) {
    const a = (aByte >> i) & 1;
    const b = (bByte >> i) & 1;
    const bEff = subMode ? b ^ 1 : b;
    const laneCin = i === 0 ? cin : (carryLinked[i - 1] ? lanes[i - 1].cout : 0);
    const powered = poweredMask[i] !== false;

    const rawSum = a ^ bEff ^ laneCin;
    const rawCout = (a & bEff) | (laneCin & (a ^ bEff));

    const sum = powered ? rawSum : 0;
    const cout = powered ? rawCout : 0;

    if (sum) sumByte |= 1 << i;
    lanes.push({ bit: i, a, b, bEff, cin: laneCin, sum, cout });
  }

  const cIn7 = lanes[7].cin;
  const cOut7 = lanes[7].cout;

  const flags: TelemetryFlags = {
    zero: sumByte === 0,
    negative: ((sumByte >> 7) & 1) === 1,
    carry: cOut7 === 1,
    overflow: (cIn7 ^ cOut7) === 1
  };

  return {
    lanes,
    unsignedSum: sumByte,
    signedSum: toSigned8(sumByte),
    signedA: toSigned8(aByte),
    signedB: toSigned8(bByte),
    flags,
    binaryStr: toBinary8(sumByte)
  };
}
