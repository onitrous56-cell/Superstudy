import { C, Complex } from './mathEngine';

export type CircuitTopology = 'series-rlc' | 'parallel-rlc' | 'rc-lowpass' | 'rc-highpass';

export interface CircuitMetrics {
  f0Hz: number;
  qFactor: number;
  bandwidthHz: number;
  zMag: number;
  zPhaseDeg: number;
  iRms: number;
  powerRealW: number;
  powerReactiveVar: number;
  powerApparentVA: number;
  powerFactor: number;
  hMagDb: number;
  hPhaseDeg: number;
  vR: number;
  vL: number;
  vC: number;
}

export function analyzeCircuit(
  topology: CircuitTopology,
  R: number, // Ohms
  L_mH: number, // milliHenries
  C_uF: number, // microFarads
  Vrms: number,
  freqHz: number,
): CircuitMetrics {
  const L = Math.max(1e-6, L_mH * 1e-3);
  const Cap = Math.max(1e-9, C_uF * 1e-6);
  const w = 2 * Math.PI * Math.max(1, freqHz);

  const XL = w * L;
  const XC = 1 / (w * Cap);

  const Z_R: Complex = { re: R, im: 0 };
  const Z_L: Complex = { re: 0, im: XL };
  const Z_C: Complex = { re: 0, im: -XC };

  let Z_total: Complex;
  let H: Complex;

  if (topology === 'series-rlc') {
    Z_total = C.add(Z_R, C.add(Z_L, Z_C));
    // Transfer function across R (bandpass output V_R / V_in)
    H = C.div(Z_R, Z_total);
  } else if (topology === 'parallel-rlc') {
    // Admittance Y = 1/R + 1/(jXL) + jwC
    const Y: Complex = {
      re: 1 / Math.max(0.01, R),
      im: w * Cap - 1 / Math.max(1e-9, XL),
    };
    Z_total = C.div({ re: 1, im: 0 }, Y);
    // Normalized tank impedance ratio Z / R
    H = C.div(Z_total, Z_R);
  } else if (topology === 'rc-lowpass') {
    Z_total = C.add(Z_R, Z_C);
    H = C.div(Z_C, Z_total);
  } else {
    // rc-highpass
    Z_total = C.add(Z_R, Z_C);
    H = C.div(Z_R, Z_total);
  }

  const zMag = C.abs(Z_total);
  const zPhaseRad = C.phase(Z_total);
  const zPhaseDeg = (zPhaseRad * 180) / Math.PI;
  const iRms = Vrms / Math.max(1e-6, zMag);

  const S = Vrms * iRms;
  const pf = Math.cos(zPhaseRad);
  const P = S * pf;
  const Qvar = S * Math.sin(zPhaseRad);

  const f0Hz =
    topology === 'rc-lowpass' || topology === 'rc-highpass'
      ? 1 / (2 * Math.PI * R * Cap)
      : 1 / (2 * Math.PI * Math.sqrt(L * Cap));

  const qFactor =
    topology === 'series-rlc'
      ? (1 / R) * Math.sqrt(L / Cap)
      : topology === 'parallel-rlc'
        ? R * Math.sqrt(Cap / L)
        : 0.707;

  const bandwidthHz = f0Hz / Math.max(0.05, qFactor);

  const hMag = Math.max(1e-8, C.abs(H));
  const hMagDb = 20 * Math.log10(hMag);
  const hPhaseDeg = (C.phase(H) * 180) / Math.PI;

  const vR = topology === 'parallel-rlc' ? Vrms : iRms * R;
  const vL = topology === 'parallel-rlc' ? Vrms : topology.startsWith('rc') ? 0 : iRms * XL;
  const vC = topology === 'parallel-rlc' ? Vrms : iRms * XC;

  return {
    f0Hz,
    qFactor,
    bandwidthHz,
    zMag,
    zPhaseDeg,
    iRms,
    powerRealW: P,
    powerReactiveVar: Qvar,
    powerApparentVA: S,
    powerFactor: pf,
    hMagDb,
    hPhaseDeg,
    vR,
    vL,
    vC,
  };
}

// ==========================================
// Quine-McCluskey Boolean / K-Map Minimizer
// ==========================================
export type KMapCell = 0 | 1 | 2; // 2 = Don't Care (X)

export interface ImplicantTerm {
  bits: string; // e.g. "10-1"
  expr: string;
  literals: string[];
}

const VAR_NAMES = ['A', 'B', 'C', 'D'];

function countOnes(s: string): number {
  let c = 0;
  for (const ch of s) if (ch === '1') c++;
  return c;
}

function diffByOneBit(a: string, b: string): string | null {
  let diffs = 0;
  let out = '';
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      if (a[i] === '-' || b[i] === '-') return null;
      diffs++;
      out += '-';
    } else {
      out += a[i];
    }
  }
  return diffs === 1 ? out : null;
}

function coversMinterm(pattern: string, mintermBin: string): boolean {
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] !== '-' && pattern[i] !== mintermBin[i]) return false;
  }
  return true;
}

function patternToLiterals(pattern: string): string[] {
  const lits: string[] = [];
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === '1') lits.push(VAR_NAMES[i]);
    else if (pattern[i] === '0') lits.push(`${VAR_NAMES[i]}'`);
  }
  return lits;
}

export function minimizeKMap(numVars: 2 | 3 | 4, table: KMapCell[]): {
  expression: string;
  terms: ImplicantTerm[];
  minterms: number[];
  dontCares: number[];
} {
  const minterms: number[] = [];
  const dontCares: number[] = [];
  for (let i = 0; i < 1 << numVars; i++) {
    if (table[i] === 1) minterms.push(i);
    else if (table[i] === 2) dontCares.push(i);
  }

  if (minterms.length === 0) {
    return { expression: '0', terms: [], minterms, dontCares };
  }
  if (minterms.length + dontCares.length === 1 << numVars) {
    return { expression: '1', terms: [{ bits: '-'.repeat(numVars), expr: '1', literals: [] }], minterms, dontCares };
  }

  const allOn = [...minterms, ...dontCares];
  let current = allOn.map((m) => m.toString(2).padStart(numVars, '0'));
  const primeSet = new Set<string>();

  while (current.length > 0) {
    const groups: Record<number, string[]> = {};
    for (const term of current) {
      const ones = countOnes(term);
      if (!groups[ones]) groups[ones] = [];
      groups[ones].push(term);
    }

    const used = new Set<string>();
    const nextSet = new Set<string>();
    const keys = Object.keys(groups)
      .map(Number)
      .sort((a, b) => a - b);

    for (let k = 0; k < keys.length - 1; k++) {
      if (keys[k + 1] !== keys[k] + 1) continue;
      for (const t1 of groups[keys[k]]) {
        for (const t2 of groups[keys[k + 1]]) {
          const combined = diffByOneBit(t1, t2);
          if (combined) {
            used.add(t1);
            used.add(t2);
            nextSet.add(combined);
          }
        }
      }
    }

    for (const t of current) {
      if (!used.has(t)) primeSet.add(t);
    }
    current = Array.from(nextSet);
  }

  const primes = Array.from(primeSet);
  const minBins = minterms.map((m) => m.toString(2).padStart(numVars, '0'));

  // Greedy + Essential Prime Implicant selection
  const uncovered = new Set(minBins);
  const selected: string[] = [];

  // 1. Essential prime implicants
  for (const mb of minBins) {
    const covering = primes.filter((p) => coversMinterm(p, mb));
    if (covering.length === 1 && !selected.includes(covering[0])) {
      selected.push(covering[0]);
      for (const m2 of minBins) {
        if (coversMinterm(covering[0], m2)) uncovered.delete(m2);
      }
    }
  }

  // 2. Greedy cover remaining minterms
  while (uncovered.size > 0) {
    let bestP = '';
    let bestCount = -1;
    let bestLiterals = 99;
    for (const p of primes) {
      if (selected.includes(p)) continue;
      let count = 0;
      for (const mb of uncovered) {
        if (coversMinterm(p, mb)) count++;
      }
      const lits = patternToLiterals(p).length;
      if (count > bestCount || (count === bestCount && lits < bestLiterals)) {
        bestCount = count;
        bestP = p;
        bestLiterals = lits;
      }
    }
    if (!bestP || bestCount <= 0) break;
    selected.push(bestP);
    for (const mb of Array.from(uncovered)) {
      if (coversMinterm(bestP, mb)) uncovered.delete(mb);
    }
  }

  const terms: ImplicantTerm[] = selected.map((bits) => {
    const literals = patternToLiterals(bits);
    return {
      bits,
      literals,
      expr: literals.length > 0 ? literals.join('') : '1',
    };
  });

  return {
    expression: terms.map((t) => t.expr).join(' + '),
    terms,
    minterms,
    dontCares,
  };
}

// E24 Standard Resistor Values (10 Ohm .. 1 MOhm)
const E24_BASE = [
  1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0,
  3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1,
];

export function findClosestE24Divider(vin: number, targetVout: number): Array<{
  r1: number;
  r2: number;
  vout: number;
  errorPct: number;
}> {
  const ratio = Math.max(0.001, Math.min(0.999, targetVout / Math.max(0.001, vin)));
  const values: number[] = [];
  for (const dec of [100, 1000, 10000, 100000]) {
    for (const b of E24_BASE) values.push(Math.round(b * dec));
  }
  const candidates: Array<{ r1: number; r2: number; vout: number; errorPct: number }> = [];
  for (const r1 of values) {
    for (const r2 of values) {
      const actualRatio = r2 / (r1 + r2);
      const err = Math.abs((actualRatio - ratio) / ratio) * 100;
      if (err < 2.5) {
        candidates.push({
          r1,
          r2,
          vout: vin * actualRatio,
          errorPct: err,
        });
      }
    }
  }
  candidates.sort((a, b) => a.errorPct - b.errorPct);
  return candidates.slice(0, 6);
}
