// Real physics numerical solvers:
// 1. 1D Time-Dependent Schrödinger Equation via Crank-Nicolson (Unitary & Norm-conserving)
// 2. Hydrogenic Atomic Wavefunctions (n=1..4)
// 3. Schwarzschild Metric Geodesics (RK4) & Flamm's Paraboloid Spacetime Embedding

export type PotentialType = 'single' | 'double' | 'well' | 'harmonic' | 'step';

export interface SchrodingerState {
  N: number;
  dx: number; // nm
  xMin: number;
  xMax: number;
  re: Float64Array;
  im: Float64Array;
  V: Float64Array; // eV
  t: number; // fs
}

const HBAR_EV_FS = 0.6582119569; // ħ in eV·fs
const HBAR2_OVER_2M = 0.03809982; // ħ² / (2 m_e) in eV·nm²

export function buildPotential(
  N: number,
  xMin: number,
  dx: number,
  type: PotentialType,
  V0: number,
  barrierWidthNm: number,
): Float64Array {
  const V = new Float64Array(N);
  const center = 0;
  for (let i = 0; i < N; i++) {
    const x = xMin + i * dx;
    if (type === 'single') {
      if (Math.abs(x - center) <= barrierWidthNm / 2) V[i] = V0;
    } else if (type === 'double') {
      const gap = Math.max(0.6, barrierWidthNm * 1.3);
      if (
        Math.abs(x - (center - gap / 2)) <= barrierWidthNm / 2 ||
        Math.abs(x - (center + gap / 2)) <= barrierWidthNm / 2
      ) {
        V[i] = V0;
      }
    } else if (type === 'step') {
      if (x >= center) V[i] = V0;
    } else if (type === 'well') {
      if (Math.abs(x - center) > barrierWidthNm * 1.4) V[i] = V0;
    } else if (type === 'harmonic') {
      const k = V0 / 8;
      V[i] = Math.min(V0 * 2.5, 0.5 * k * x * x);
    }
  }
  return V;
}

export function initWavepacket(
  N: number,
  xMin: number,
  xMax: number,
  energyEv: number,
  sigmaNm: number,
  type: PotentialType,
  V0: number,
  barrierWidthNm: number,
): SchrodingerState {
  const dx = (xMax - xMin) / (N - 1);
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  const V = buildPotential(N, xMin, dx, type, V0, barrierWidthNm);

  const k0 = Math.sqrt(Math.max(0.05, energyEv) / HBAR2_OVER_2M); // nm^-1
  const x0 = type === 'harmonic' || type === 'well' ? -0.6 : -3.4;

  let norm2 = 0;
  for (let i = 0; i < N; i++) {
    const x = xMin + i * dx;
    // Soft Dirichlet edge damping
    const env = Math.exp(-((x - x0) * (x - x0)) / (2 * sigmaNm * sigmaNm));
    const phase = k0 * (x - x0);
    re[i] = env * Math.cos(phase);
    im[i] = env * Math.sin(phase);
    // Zero boundary conditions
    if (i === 0 || i === N - 1) {
      re[i] = 0;
      im[i] = 0;
    }
    norm2 += (re[i] * re[i] + im[i] * im[i]) * dx;
  }
  const invNorm = 1 / Math.sqrt(norm2 || 1);
  for (let i = 0; i < N; i++) {
    re[i] *= invNorm;
    im[i] *= invNorm;
  }

  return { N, dx, xMin, xMax, re, im, V, t: 0 };
}

export function stepCrankNicolson(state: SchrodingerState, dtFs: number, substeps = 4): void {
  const { N, dx, re, im, V } = state;
  const dt = dtFs / substeps;
  const r = (HBAR2_OVER_2M * dt) / (2 * HBAR_EV_FS * dx * dx);
  const dtHalfHbar = dt / (2 * HBAR_EV_FS);

  // Off-diagonals of A are constant: a = c = -i * r => re=0, im=-r
  const offIm = -r;

  // Preallocate working arrays for Thomas algorithm (interior points 1..N-2)
  const M = N - 2;
  const cPrimeRe = new Float64Array(M);
  const cPrimeIm = new Float64Array(M);
  const dPrimeRe = new Float64Array(M);
  const dPrimeIm = new Float64Array(M);

  for (let s = 0; s < substeps; s++) {
    for (let k = 0; k < M; k++) {
      const i = k + 1;
      const vTerm = (2 * HBAR2_OVER_2M) / (dx * dx) + V[i];
      const alpha = dtHalfHbar * vTerm;

      // Diagonal of A: b = 1 + i * alpha
      const bRe = 1;
      const bIm = alpha;

      // RHS d = B * psi:
      // d_i = i*r*(psi_{i+1} + psi_{i-1}) + (1 - i*alpha)*psi_i
      const sumRe = re[i + 1] + re[i - 1];
      const sumIm = im[i + 1] + im[i - 1];
      const rhsRe = -r * sumIm + (re[i] + alpha * im[i]);
      const rhsIm = r * sumRe + (im[i] - alpha * re[i]);

      if (k === 0) {
        const denom = bRe * bRe + bIm * bIm;
        // c' = c / b, where c = (0, -r)
        cPrimeRe[0] = (0 * bRe + offIm * bIm) / denom;
        cPrimeIm[0] = (offIm * bRe - 0 * bIm) / denom;
        dPrimeRe[0] = (rhsRe * bRe + rhsIm * bIm) / denom;
        dPrimeIm[0] = (rhsIm * bRe - rhsRe * bIm) / denom;
      } else {
        // w = b - a * c'_{k-1}, where a = (0, -r)
        // a * c' = (0 + i*offIm)*(cRe + i*cIm) = -offIm*cIm + i*(offIm*cRe)
        const acRe = -offIm * cPrimeIm[k - 1];
        const acIm = offIm * cPrimeRe[k - 1];
        const wRe = bRe - acRe;
        const wIm = bIm - acIm;
        const denom = wRe * wRe + wIm * wIm;

        cPrimeRe[k] = (offIm * wIm) / denom;
        cPrimeIm[k] = (offIm * wRe) / denom;

        // rhs - a * d'_{k-1}
        const adRe = -offIm * dPrimeIm[k - 1];
        const adIm = offIm * dPrimeRe[k - 1];
        const numRe = rhsRe - adRe;
        const numIm = rhsIm - adIm;
        dPrimeRe[k] = (numRe * wRe + numIm * wIm) / denom;
        dPrimeIm[k] = (numIm * wRe - numRe * wIm) / denom;
      }
    }

    // Back substitution
    re[N - 2] = dPrimeRe[M - 1];
    im[N - 2] = dPrimeIm[M - 1];
    for (let k = M - 2; k >= 0; k--) {
      const i = k + 1;
      const mulRe = cPrimeRe[k] * re[i + 1] - cPrimeIm[k] * im[i + 1];
      const mulIm = cPrimeRe[k] * im[i + 1] + cPrimeIm[k] * re[i + 1];
      re[i] = dPrimeRe[k] - mulRe;
      im[i] = dPrimeIm[k] - mulIm;
    }
    state.t += dt;
  }
}

export function measureTransmission(state: SchrodingerState, barrierCenter = 0): {
  reflection: number;
  inside: number;
  transmission: number;
  totalNorm: number;
} {
  const { N, dx, xMin, re, im, V } = state;
  let ref = 0;
  let ins = 0;
  let trans = 0;
  for (let i = 0; i < N; i++) {
    const x = xMin + i * dx;
    const p = (re[i] * re[i] + im[i] * im[i]) * dx;
    if (V[i] > 0.05) {
      ins += p;
    } else if (x < barrierCenter) {
      ref += p;
    } else {
      trans += p;
    }
  }
  return {
    reflection: ref,
    inside: ins,
    transmission: trans,
    totalNorm: ref + ins + trans,
  };
}

// ==========================================
// 2. Hydrogenic Orbitals (n = 1..4)
// ==========================================
function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

// Generalized Laguerre Polynomial L_p^alpha(x)
function assocLaguerre(p: number, alpha: number, x: number): number {
  if (p === 0) return 1;
  if (p === 1) return 1 + alpha - x;
  let l0 = 1;
  let l1 = 1 + alpha - x;
  for (let k = 2; k <= p; k++) {
    const lk = ((2 * k - 1 + alpha - x) * l1 - (k - 1 + alpha) * l0) / k;
    l0 = l1;
    l1 = lk;
  }
  return l1;
}

// Associated Legendre Polynomial P_l^m(x) (m >= 0)
function assocLegendre(l: number, mAbs: number, x: number): number {
  let pmm = 1.0;
  if (mAbs > 0) {
    const somx2 = Math.sqrt(Math.max(0, 1 - x * x));
    let fact = 1.0;
    for (let i = 1; i <= mAbs; i++) {
      pmm *= -fact * somx2;
      fact += 2.0;
    }
  }
  if (l === mAbs) return pmm;
  let pmmp1 = x * (2 * mAbs + 1) * pmm;
  if (l === mAbs + 1) return pmmp1;
  let pll = 0;
  for (let ll = mAbs + 2; ll <= l; ll++) {
    pll = ((2 * ll - 1) * x * pmmp1 - (ll + mAbs - 1) * pmm) / (ll - mAbs);
    pmm = pmmp1;
    pmmp1 = pll;
  }
  return pll;
}

export function hydrogenRadial(n: number, l: number, rBohr: number): number {
  const rho = (2 * rBohr) / n;
  const pre = Math.sqrt(
    Math.pow(2 / n, 3) * (factorial(n - l - 1) / (2 * n * factorial(n + l))),
  );
  const lag = assocLaguerre(n - l - 1, 2 * l + 1, rho);
  return pre * Math.exp(-rho / 2) * Math.pow(rho, l) * lag;
}

export function hydrogenDensityXZ(n: number, l: number, m: number, xBohr: number, zBohr: number): number {
  const r = Math.hypot(xBohr, zBohr);
  if (r < 1e-6) {
    const R = hydrogenRadial(n, l, 0);
    const Y = l === 0 ? 1 / Math.sqrt(4 * Math.PI) : 0;
    return R * R * Y * Y;
  }
  const cosTheta = zBohr / r;
  const R = hydrogenRadial(n, l, r);
  const mAbs = Math.abs(m);
  const normY = Math.sqrt(
    ((2 * l + 1) / (4 * Math.PI)) * (factorial(l - mAbs) / factorial(l + mAbs)),
  );
  const P = assocLegendre(l, mAbs, cosTheta);
  const Y = normY * P;
  return R * R * Y * Y;
}

// ==========================================
// 3. Schwarzschild Geodesic Integrator & Embedding
// ==========================================
export interface GeodesicParticle {
  id: number;
  r: number;
  phi: number;
  vr: number;
  L: number; // Specific angular momentum
  isPhoton: boolean;
  captured: boolean;
  escaped: boolean;
  trail: Array<{ x: number; z: number }>;
}

// Integrate Schwarzschild effective potential:
// Massive: d²r/dτ² = -GM/r² + L²/r³ - 3GM*L²/(c² r⁴)  (using G=c=1, M = r_s/2)
// Photon:  d²u/dφ² + u = 3 M u²  (u = 1/r), or radial: d²r/dλ² = L²/r³ * (1 - 1.5 * r_s / r)
export function stepSchwarzschildParticle(
  p: GeodesicParticle,
  rs: number,
  dt: number,
): void {
  if (p.captured || p.escaped) return;
  const M = rs / 2;

  const accel = (r: number) => {
    const rSafe = Math.max(rs * 0.5, r);
    if (p.isPhoton) {
      // Effective potential for photon: V_eff = (L^2 / 2r^2)(1 - rs/r)
      // -dV_eff/dr = L^2/r^3 - 1.5 * rs * L^2 / r^4
      return (p.L * p.L) / (rSafe * rSafe * rSafe) - (1.5 * rs * p.L * p.L) / Math.pow(rSafe, 4);
    } else {
      // Massive particle in Schwarzschild metric (G=c=1)
      return (
        -M / (rSafe * rSafe) +
        (p.L * p.L) / (rSafe * rSafe * rSafe) -
        (3 * M * p.L * p.L) / Math.pow(rSafe, 4)
      );
    }
  };

  // RK4 step on (r, vr, phi)
  const k1r = p.vr;
  const k1v = accel(p.r);
  const k1p = p.L / (p.r * p.r);

  const r2 = p.r + 0.5 * dt * k1r;
  const k2r = p.vr + 0.5 * dt * k1v;
  const k2v = accel(r2);
  const k2p = p.L / (r2 * r2);

  const r3 = p.r + 0.5 * dt * k2r;
  const k3r = p.vr + 0.5 * dt * k2v;
  const k3v = accel(r3);
  const k3p = p.L / (r3 * r3);

  const r4 = p.r + dt * k3r;
  const k4r = p.vr + dt * k3v;
  const k4v = accel(r4);
  const k4p = p.L / (r4 * r4);

  p.r += (dt / 6) * (k1r + 2 * k2r + 2 * k3r + k4r);
  p.vr += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  p.phi += (dt / 6) * (k1p + 2 * k2p + 2 * k3p + k4p);

  if (p.r <= rs * 1.04) {
    p.r = rs * 1.04;
    p.captured = true;
  } else if (p.r > 26) {
    p.escaped = true;
  }

  p.trail.push({
    x: p.r * Math.cos(p.phi),
    z: p.r * Math.sin(p.phi),
  });
  if (p.trail.length > 260) {
    p.trail.shift();
  }
}

export function flammEmbeddingY(r: number, rs: number): number {
  // Smooth Flamm's paraboloid visualization well (negative downward depression)
  const rEff = Math.max(rs, r);
  const wellMax = 2 * Math.sqrt(rs * Math.max(0, 12 - rs));
  const y = 2 * Math.sqrt(rs * (rEff - rs)) - wellMax;
  return Math.max(-5.2, Math.min(0, y * 0.65));
}
