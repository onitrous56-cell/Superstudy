import { useMemo, useState } from 'react';
import {
  computeEigen2x2,
  evaluateMathExpr,
  jacobiEigenSymmetric,
  matrixDeterminant,
  matrixInverse,
  solveLinearSystem,
} from '../utils/mathEngine';

type MathTool = 'matrix' | 'ode' | 'fourier';

export default function AppliedMathLab() {
  const [tool, setTool] = useState<MathTool>('matrix');

  // --- 1. Matrix & Eigenvalues ---
  const [dim, setDim] = useState<2 | 3>(2);
  const [mat, setMat] = useState<number[][]>([
    [3, 1, 0],
    [1, 2, 0],
    [0, 0, 4],
  ]);
  const [vecB, setVecB] = useState<number[]>([5, 5, 8]);

  const activeMat = useMemo(() => mat.slice(0, dim).map((r) => r.slice(0, dim)), [mat, dim]);
  const activeB = useMemo(() => vecB.slice(0, dim), [vecB, dim]);

  const matResults = useMemo(() => {
    const det = matrixDeterminant(activeMat);
    const trace = activeMat.reduce((s, row, i) => s + row[i], 0);
    const inv = matrixInverse(activeMat);
    const sol = solveLinearSystem(activeMat, activeB);
    const eigen2 = dim === 2 ? computeEigen2x2(activeMat) : null;
    const isSym = activeMat.every((r, i) => r.every((v, j) => Math.abs(v - activeMat[j][i]) < 1e-8));
    const eigen3 = dim === 3 && isSym ? jacobiEigenSymmetric(activeMat) : null;
    return { det, trace, inv, sol, eigen2, eigen3 };
  }, [activeMat, activeB, dim]);

  // --- 2. ODE Slope Field ---
  const [odeExpr, setOdeExpr] = useState('x - y');
  const [initX, setInitX] = useState(-2.0);
  const [initY, setInitY] = useState(1.0);

  const odeField = useMemo(() => {
    const arrows: Array<{ x: number; y: number; dx: number; dy: number }> = [];
    let error: string | null = null;
    try {
      evaluateMathExpr(odeExpr, { x: 0, y: 0 });
    } catch (e) {
      error = (e as Error).message;
    }

    if (!error) {
      for (let gx = -4; gx <= 4; gx += 0.8) {
        for (let gy = -4; gy <= 4; gy += 0.8) {
          const slope = evaluateMathExpr(odeExpr, { x: gx, y: gy });
          if (!Number.isFinite(slope)) continue;
          const len = Math.hypot(1, slope);
          arrows.push({ x: gx, y: gy, dx: 0.25 / len, dy: (0.25 * slope) / len });
        }
      }
    }

    const integrate = (dir: number) => {
      const pts: Array<{ x: number; y: number }> = [{ x: initX, y: initY }];
      if (error) return pts;
      let x = initX, y = initY;
      const h = 0.08 * dir;
      for (let step = 0; step < 80; step++) {
        const k1 = evaluateMathExpr(odeExpr, { x, y });
        const k2 = evaluateMathExpr(odeExpr, { x: x + 0.5 * h, y: y + 0.5 * h * k1 });
        const k3 = evaluateMathExpr(odeExpr, { x: x + 0.5 * h, y: y + 0.5 * h * k2 });
        const k4 = evaluateMathExpr(odeExpr, { x: x + h, y: y + h * k3 });
        const ny = y + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
        const nx = x + h;
        if (!Number.isFinite(ny) || Math.abs(ny) > 5.5 || Math.abs(nx) > 5.2) break;
        x = nx;
        y = ny;
        pts.push({ x, y });
      }
      return pts;
    };

    const fwd = integrate(1);
    const bwd = integrate(-1).reverse();
    return { arrows, curve: [...bwd, ...fwd.slice(1)], error };
  }, [odeExpr, initX, initY]);

  // --- 3. Fourier Series & Numerical Integrator ---
  const [waveType, setWaveType] = useState<'square' | 'sawtooth' | 'triangle'>('square');
  const [harmonics, setHarmonics] = useState(7);
  const [intExpr, setIntExpr] = useState('sin(x)^2 * exp(-0.2*x)');
  const [intA, setIntA] = useState(0);
  const [intB, setIntB] = useState(6.283);

  const fourierPts = useMemo(() => {
    const pts: Array<{ x: number; y: number; ideal: number }> = [];
    for (let i = 0; i <= 180; i++) {
      const x = -Math.PI + (i / 180) * (2 * Math.PI);
      let y = 0;
      let ideal = 0;
      if (waveType === 'square') {
        ideal = x >= 0 ? 1 : -1;
        for (let k = 1; k <= harmonics; k++) {
          const n = 2 * k - 1;
          y += (4 / (Math.PI * n)) * Math.sin(n * x);
        }
      } else if (waveType === 'sawtooth') {
        ideal = x / Math.PI;
        for (let n = 1; n <= harmonics; n++) {
          y += (2 / (Math.PI * n)) * Math.pow(-1, n + 1) * Math.sin(n * x);
        }
      } else {
        ideal = 1 - (2 * Math.abs(x)) / Math.PI;
        for (let k = 0; k < harmonics; k++) {
          const n = 2 * k + 1;
          y += (8 / (Math.PI * Math.PI * n * n)) * Math.cos(n * x);
        }
      }
      pts.push({ x, y, ideal });
    }
    return pts;
  }, [waveType, harmonics]);

  const integralResult = useMemo(() => {
    try {
      const n = 200; // Simpson's rule even intervals
      const h = (intB - intA) / n;
      let sum = evaluateMathExpr(intExpr, { x: intA }) + evaluateMathExpr(intExpr, { x: intB });
      for (let i = 1; i < n; i++) {
        const x = intA + i * h;
        sum += (i % 2 === 0 ? 2 : 4) * evaluateMathExpr(intExpr, { x });
      }
      const val = (sum * h) / 3;
      return { val: Number.isFinite(val) ? val.toFixed(6) : 'Divergent', err: null };
    } catch (e) {
      return { val: '—', err: (e as Error).message };
    }
  }, [intExpr, intA, intB]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Applied Mathematics &amp; Numerical Methods
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Linear algebra &amp; eigensolver · RK4 ODE slope fields · Fourier series &amp; Simpson integration
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'matrix', label: 'Matrix & Eigenvalues' },
            { id: 'ode', label: 'ODE Slope Field' },
            { id: 'fourier', label: 'Fourier & Integral Lab' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as MathTool)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tool === tab.id
                  ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {tool === 'matrix' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Matrix A &amp; Vector b (Ax = b)</span>
              <div className="flex gap-1">
                {([2, 3] as const).map((d) => (
                  <button key={d} onClick={() => setDim(d)} className={`px-2.5 py-1 text-xs font-mono rounded border ${dim === d ? 'border-cyan-500 bg-cyan-500/15 text-cyan-500' : 'border-slate-200 dark:border-slate-800 text-slate-500'}`}>
                    {d}×{d}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="grid gap-1.5 flex-1" style={{ gridTemplateColumns: `repeat(${dim}, minmax(0, 1fr))` }}>
                {activeMat.map((row, r) =>
                  row.map((val, c) => (
                    <input
                      key={`${r}-${c}`}
                      type="number"
                      step="0.5"
                      value={val}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setMat((prev) => prev.map((pr, ri) => (ri === r ? pr.map((pv, ci) => (ci === c ? v : pv)) : pr)));
                      }}
                      className="w-full px-2 py-2 text-center text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                    />
                  )),
                )}
              </div>
              <span className="font-mono text-slate-400">=</span>
              <div className="grid gap-1.5 w-16">
                {activeB.map((val, r) => (
                  <input key={r} type="number" step="0.5" value={val} onChange={(e) => setVecB((p) => p.map((pv, ri) => (ri === r ? Number(e.target.value) : pv)))} className="w-full px-2 py-2 text-center text-xs font-mono rounded border border-amber-500/40 bg-slate-50 dark:bg-slate-950 text-amber-600 dark:text-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 font-mono text-xs">
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[11px] text-slate-500">det(A)</div><div className="text-lg font-semibold text-cyan-500">{matResults.det.toFixed(4)}</div></div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[11px] text-slate-500">tr(A)</div><div className="text-lg font-semibold">{matResults.trace.toFixed(4)}</div></div>
            </div>
            <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-xs">
              <div className="text-slate-500">Solution x = A⁻¹b</div>
              <div className="text-emerald-500 font-semibold mt-1">{matResults.sol ? `[ ${matResults.sol.map((v) => v.toFixed(4)).join(', ')} ]ᵀ` : 'Singular matrix'}</div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
              <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2">
                <div className="text-slate-500">Eigenvalues &amp; Eigenvectors</div>
                {matResults.eigen2?.realValues.map((v, i) => (
                  <div key={i} className="p-2 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-cyan-500 font-semibold">λ{i + 1} = {v}</div>
                    <div className="text-slate-400">v{i + 1} = {matResults.eigen2!.vectors[i]}</div>
                  </div>
                ))}
                {dim === 3 && (matResults.eigen3 ? matResults.eigen3.values.map((v, i) => (
                  <div key={i} className="p-2 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-cyan-500 font-semibold">λ{i + 1} = {v.toFixed(4)}</div>
                    <div className="text-slate-400">v{i + 1} = [{matResults.eigen3!.vectors[i].map((c) => c.toFixed(3)).join(', ')}]ᵀ</div>
                  </div>
                )) : <div className="text-slate-500">Make A symmetric (A = Aᵀ) for 3×3 Jacobi eigendecomposition.</div>)}
              </div>

              <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <div className="text-slate-500 mb-2">Inverse A⁻¹</div>
                {matResults.inv ? (
                  <div className="space-y-1">
                    {matResults.inv.map((r, i) => (
                      <div key={i} className="grid gap-1" style={{ gridTemplateColumns: `repeat(${dim}, 1fr)` }}>
                        {r.map((val, j) => <div key={j} className="p-2 text-center rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">{val.toFixed(3)}</div>)}
                      </div>
                    ))}
                  </div>
                ) : <div className="text-rose-400">Non-invertible</div>}
              </div>
            </div>
          </div>
        </div>
      )}

      {tool === 'ode' && (
        <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-medium text-slate-500 mb-1">ODE dy/dx = f(x, y)</label>
              <input type="text" value={odeExpr} onChange={(e) => setOdeExpr(e.target.value)} className="w-full px-3 py-2 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-cyan-600 dark:text-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" />
            </div>
            <div className="flex gap-1.5">
              {['x - y', '-x / y', 'sin(x) * y', '0.5 * y * (1 - y/3)'].map((ex) => (
                <button key={ex} onClick={() => setOdeExpr(ex)} className="px-2.5 py-2 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-800 text-slate-500 hover:border-cyan-500">
                  {ex}
                </button>
              ))}
            </div>
          </div>
          {odeField.error && <div className="text-xs font-mono text-rose-400">Error: {odeField.error}</div>}
          <svg
            viewBox="0 0 400 300"
            className="w-full h-[310px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800 cursor-crosshair"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setInitX(Number((((((e.clientX - rect.left) / rect.width) * 400) - 200) / 180 * 4.5).toFixed(2)));
              setInitY(Number((((150 - (((e.clientY - rect.top) / rect.height) * 300)) / 130) * 4.5).toFixed(2)));
            }}
          >
            <line x1="20" y1="150" x2="380" y2="150" stroke="currentColor" className="text-slate-400/30" />
            <line x1="200" y1="15" x2="200" y2="285" stroke="currentColor" className="text-slate-400/30" />
            {odeField.arrows.map((a, idx) => {
              const sx = 200 + (a.x / 4.5) * 180;
              const sy = 150 - (a.y / 4.5) * 130;
              const dx = (a.dx / 4.5) * 180;
              const dy = -(a.dy / 4.5) * 130;
              return <line key={idx} x1={sx - dx} y1={sy - dy} x2={sx + dx} y2={sy + dy} stroke="#475569" strokeWidth="1.2" />;
            })}
            {odeField.curve.length > 1 && (
              <path d={odeField.curve.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(200 + (pt.x / 4.5) * 180).toFixed(1)} ${(150 - (pt.y / 4.5) * 130).toFixed(1)}`).join(' ')} fill="none" stroke="#06B6D4" strokeWidth="2.4" />
            )}
            <circle cx={200 + (initX / 4.5) * 180} cy={150 - (initY / 4.5) * 130} r="5" fill="#F59E0B" />
          </svg>
        </div>
      )}

      {tool === 'fourier' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {(['square', 'sawtooth', 'triangle'] as const).map((w) => (
                  <button key={w} onClick={() => setWaveType(w)} className={`px-3 py-1.5 text-xs rounded border capitalize ${waveType === w ? 'border-cyan-500 bg-cyan-500/15 text-cyan-500' : 'border-slate-200 dark:border-slate-800 text-slate-500'}`}>
                    {w}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="text-slate-500">Harmonics N = <strong className="font-mono text-cyan-500">{harmonics}</strong></span>
                <input type="range" min={1} max={35} step={1} value={harmonics} onChange={(e) => setHarmonics(Number(e.target.value))} className="w-28 bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
            <svg viewBox="0 0 460 220" className="w-full h-[220px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
              <line x1="20" y1="110" x2="440" y2="110" stroke="currentColor" className="text-slate-400/30" />
              <path d={fourierPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${(20 + (i / (fourierPts.length - 1)) * 420).toFixed(1)} ${(110 - p.ideal * 75).toFixed(1)}`).join(' ')} fill="none" stroke="#F59E0B" strokeDasharray="4 4" strokeWidth="1.2" />
              <path d={fourierPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${(20 + (i / (fourierPts.length - 1)) * 420).toFixed(1)} ${(110 - p.y * 75).toFixed(1)}`).join(' ')} fill="none" stroke="#06B6D4" strokeWidth="2.2" />
            </svg>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Simpson's Rule Definite Integral ∫ₐᵇ f(x) dx</h2>
            <div>
              <label className="text-slate-500 block mb-1">Integrand f(x)</label>
              <input type="text" value={intExpr} onChange={(e) => setIntExpr(e.target.value)} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-cyan-600 dark:text-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-slate-500 block mb-1">Lower Bound a</label><input type="number" step="0.1" value={intA} onChange={(e) => setIntA(Number(e.target.value))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
              <div><label className="text-slate-500 block mb-1">Upper Bound b</label><input type="number" step="0.1" value={intB} onChange={(e) => setIntB(Number(e.target.value))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
            </div>
            {integralResult.err && <div className="text-rose-400 font-mono">{integralResult.err}</div>}
            <div className="p-4 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono">
              <div className="text-[11px] text-slate-500">Numerical Integral Value (n=200)</div>
              <div className="text-2xl font-semibold text-cyan-500 mt-1">{integralResult.val}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
