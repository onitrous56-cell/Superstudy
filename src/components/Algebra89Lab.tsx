import { useMemo, useState } from 'react';

type AlgTool = 'linear' | 'quadratic' | 'systems';

export default function Algebra89Lab() {
  const [tool, setTool] = useState<AlgTool>('linear');

  // --- 1. Linear y = mx + b & Two-Point Slope ---
  const [x1, setX1] = useState(-2);
  const [y1, setY1] = useState(-1);
  const [x2, setX2] = useState(4);
  const [y2, setY2] = useState(3);

  const linear = useMemo(() => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const isVert = Math.abs(dx) < 1e-9;
    const m = isVert ? Infinity : dy / dx;
    const b = isVert ? NaN : y1 - m * x1;
    const xInt = !isVert && Math.abs(m) > 1e-9 ? -b / m : NaN;
    const perpSlope = !isVert && Math.abs(m) > 1e-9 ? -1 / m : isVert ? 0 : Infinity;
    const dist = Math.hypot(dx, dy);
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    return { dx, dy, isVert, m, b, xInt, perpSlope, dist, midX, midY };
  }, [x1, y1, x2, y2]);

  // --- 2. Quadratic ax^2 + bx + c = 0 ---
  const [qa, setQa] = useState(1);
  const [qb, setQb] = useState(-2);
  const [qc, setQc] = useState(-3);

  const quad = useMemo(() => {
    const a = Math.abs(qa) < 1e-6 ? 0.001 : qa;
    const disc = qb * qb - 4 * a * qc;
    const h = -qb / (2 * a);
    const k = a * h * h + qb * h + qc;
    let rootsText = 'No Real Roots (Complex)';
    const realRoots: number[] = [];
    if (disc > 1e-9) {
      const r1 = (-qb - Math.sqrt(disc)) / (2 * a);
      const r2 = (-qb + Math.sqrt(disc)) / (2 * a);
      realRoots.push(r1, r2);
      rootsText = `x₁ = ${r1.toFixed(3)},  x₂ = ${r2.toFixed(3)}`;
    } else if (Math.abs(disc) <= 1e-9) {
      realRoots.push(h);
      rootsText = `Double Root x = ${h.toFixed(3)}`;
    }
    return { a, disc, h, k, realRoots, rootsText };
  }, [qa, qb, qc]);

  // --- 3. 2x2 Linear System ---
  const [a1, setA1] = useState(2);
  const [b1, setB1] = useState(-1);
  const [c1, setC1] = useState(1);
  const [a2, setA2] = useState(1);
  const [b2, setB2] = useState(1);
  const [c2, setC2] = useState(5);

  const system = useMemo(() => {
    const det = a1 * b2 - a2 * b1;
    if (Math.abs(det) > 1e-9) {
      const x = (c1 * b2 - c2 * b1) / det;
      const y = (a1 * c2 - a2 * c1) / det;
      return { status: 'Unique Intersection', x, y };
    }
    const sameLine = Math.abs(a1 * c2 - a2 * c1) < 1e-9 && Math.abs(b1 * c2 - b2 * c1) < 1e-9;
    return {
      status: sameLine ? 'Coincident Lines (Infinite Solutions)' : 'Parallel Lines (No Solution)',
      x: NaN,
      y: NaN,
    };
  }, [a1, b1, c1, a2, b2, c2]);

  const mapCoord = (v: number) => 180 + v * 16;
  const mapCoordY = (v: number) => 180 - v * 16;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Algebra &amp; Graphing Studio (Grade 8–9)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Slope-intercept &amp; rise-over-run explorer · Step-by-step quadratic formula · Linear systems grapher
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'linear', label: 'Slope & Lines (y=mx+b)' },
            { id: 'quadratic', label: 'Quadratic Solver' },
            { id: 'systems', label: '2×2 Linear Systems' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as AlgTool)}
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

      {/* TOOL 1: LINEAR & SLOPE */}
      {tool === 'linear' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 text-xs">
            <div className="font-semibold text-slate-800 dark:text-slate-200">Adjust Two Points on the Coordinate Plane</div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-slate-500 block mb-1">Point 1: x₁ ({x1})</label><input type="range" min={-8} max={8} step={1} value={x1} onChange={(e) => setX1(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
              <div><label className="text-slate-500 block mb-1">Point 1: y₁ ({y1})</label><input type="range" min={-8} max={8} step={1} value={y1} onChange={(e) => setY1(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
              <div><label className="text-slate-500 block mb-1">Point 2: x₂ ({x2})</label><input type="range" min={-8} max={8} step={1} value={x2} onChange={(e) => setX2(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
              <div><label className="text-slate-500 block mb-1">Point 2: y₂ ({y2})</label><input type="range" min={-8} max={8} step={1} value={y2} onChange={(e) => setY2(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            </div>

            <div className="p-3.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono space-y-2">
              <div className="text-[11px] text-slate-500">Step-by-Step Slope Formula</div>
              <div className="text-slate-800 dark:text-slate-200">
                m = (y₂ − y₁) / (x₂ − x₁) = ({y2} − ({y1})) / ({x2} − ({x1})) = <span className="text-cyan-500 font-semibold">{linear.isVert ? 'Undefined' : linear.m.toFixed(3)}</span>
              </div>
              <div className="text-slate-800 dark:text-slate-200">
                Equation: <span className="text-amber-500 font-semibold">{linear.isVert ? `x = ${x1}` : `y = ${linear.m.toFixed(2)}x ${linear.b >= 0 ? '+' : '−'} ${Math.abs(linear.b).toFixed(2)}`}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 font-mono">
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">Segment Distance</div>
                <div className="text-lg font-semibold text-cyan-500">{linear.dist.toFixed(3)}</div>
              </div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">Midpoint (x, y)</div>
                <div className="text-lg font-semibold text-slate-900 dark:text-slate-100">({linear.midX}, {linear.midY})</div>
              </div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">x-Intercept</div>
                <div className="text-base font-semibold">{Number.isNaN(linear.xInt) ? 'None' : linear.xInt.toFixed(2)}</div>
              </div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">Perpendicular Slope</div>
                <div className="text-base font-semibold text-emerald-500">{Number.isFinite(linear.perpSlope) ? linear.perpSlope.toFixed(2) : 'Undefined'}</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="flex justify-between text-xs mb-3">
              <span className="font-medium text-slate-700 dark:text-slate-200">Coordinate Plane &amp; Rise-Over-Run Triangle</span>
              <span className="font-mono text-slate-400">Rise = {linear.dy} · Run = {linear.dx}</span>
            </div>
            <svg viewBox="0 0 360 360" className="w-full max-h-[390px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
              {Array.from({ length: 19 }, (_, i) => i - 9).map((k) => (
                <g key={k}>
                  <line x1={mapCoord(k)} y1="10" x2={mapCoord(k)} y2="350" stroke="currentColor" className="text-slate-300/30 dark:text-slate-700/35" strokeWidth="0.6" />
                  <line x1="10" y1={mapCoordY(k)} x2="350" y2={mapCoordY(k)} stroke="currentColor" className="text-slate-300/30 dark:text-slate-700/35" strokeWidth="0.6" />
                </g>
              ))}
              <line x1="10" y1="180" x2="350" y2="180" stroke="#64748B" strokeWidth="1.3" />
              <line x1="180" y1="10" x2="180" y2="350" stroke="#64748B" strokeWidth="1.3" />

              {/* Extended line */}
              {!linear.isVert ? (
                <line
                  x1={mapCoord(-10)}
                  y1={mapCoordY(linear.m * -10 + linear.b)}
                  x2={mapCoord(10)}
                  y2={mapCoordY(linear.m * 10 + linear.b)}
                  stroke="#06B6D4"
                  strokeWidth="2.2"
                />
              ) : (
                <line x1={mapCoord(x1)} y1="10" x2={mapCoord(x1)} y2="350" stroke="#06B6D4" strokeWidth="2.2" />
              )}

              {/* Rise / Run dashed triangle */}
              <line x1={mapCoord(x1)} y1={mapCoordY(y1)} x2={mapCoord(x2)} y2={mapCoordY(y1)} stroke="#F59E0B" strokeDasharray="4 3" strokeWidth="1.6" />
              <line x1={mapCoord(x2)} y1={mapCoordY(y1)} x2={mapCoord(x2)} y2={mapCoordY(y2)} stroke="#10B981" strokeDasharray="4 3" strokeWidth="1.6" />

              <circle cx={mapCoord(x1)} cy={mapCoordY(y1)} r="5" fill="#F59E0B" />
              <circle cx={mapCoord(x2)} cy={mapCoordY(y2)} r="5" fill="#10B981" />
              <text x={mapCoord(x1) + 7} y={mapCoordY(y1) - 7} className="fill-amber-400 text-[10px] font-mono">({x1},{y1})</text>
              <text x={mapCoord(x2) + 7} y={mapCoordY(y2) - 7} className="fill-emerald-400 text-[10px] font-mono">({x2},{y2})</text>
            </svg>
          </div>
        </div>
      )}

      {/* TOOL 2: QUADRATIC SOLVER */}
      {tool === 'quadratic' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div><label className="text-slate-500 block mb-1">a ({qa})</label><input type="range" min={-3} max={3} step={0.5} value={qa} onChange={(e) => setQa(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
              <div><label className="text-slate-500 block mb-1">b ({qb})</label><input type="range" min={-8} max={8} step={1} value={qb} onChange={(e) => setQb(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
              <div><label className="text-slate-500 block mb-1">c ({qc})</label><input type="range" min={-8} max={8} step={1} value={qc} onChange={(e) => setQc(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            </div>

            <div className="p-3.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono space-y-1.5">
              <div className="text-slate-500 text-[11px]">Step-by-Step Quadratic Formula</div>
              <div>y = {quad.a}x² {qb >= 0 ? '+' : '−'} {Math.abs(qb)}x {qc >= 0 ? '+' : '−'} {Math.abs(qc)}</div>
              <div>Discriminant Δ = b² − 4ac = <span className="text-amber-500 font-semibold">{quad.disc.toFixed(2)}</span></div>
              <div>x = (−({qb}) ± √{quad.disc.toFixed(1)}) / (2 · {quad.a})</div>
              <div className="text-cyan-500 font-semibold pt-1">{quad.rootsText}</div>
            </div>

            <div className="grid grid-cols-2 gap-3 font-mono">
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">Vertex (h, k)</div>
                <div className="text-base font-semibold text-emerald-500">({quad.h.toFixed(2)}, {quad.k.toFixed(2)})</div>
              </div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">Axis of Symmetry</div>
                <div className="text-base font-semibold">x = {quad.h.toFixed(2)}</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-200 mb-3">Parabola Graph, Vertex &amp; Real Roots</div>
            <svg viewBox="0 0 360 360" className="w-full max-h-[390px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
              <line x1="10" y1="180" x2="350" y2="180" stroke="#64748B" strokeWidth="1.2" />
              <line x1="180" y1="10" x2="180" y2="350" stroke="#64748B" strokeWidth="1.2" />
              {/* Axis of symmetry */}
              <line x1={mapCoord(quad.h)} y1="10" x2={mapCoord(quad.h)} y2="350" stroke="#10B981" strokeDasharray="4 4" strokeWidth="1.2" />
              <path
                d={Array.from({ length: 121 }, (_, i) => {
                  const x = -10 + (i / 120) * 20;
                  const y = quad.a * x * x + qb * x + qc;
                  return `${i === 0 ? 'M' : 'L'} ${mapCoord(x).toFixed(1)} ${mapCoordY(y).toFixed(1)}`;
                }).join(' ')}
                fill="none"
                stroke="#06B6D4"
                strokeWidth="2.2"
              />
              <circle cx={mapCoord(quad.h)} cy={mapCoordY(quad.k)} r="5" fill="#10B981" />
              {quad.realRoots.map((r, idx) => (
                <circle key={idx} cx={mapCoord(r)} cy="180" r="5" fill="#F59E0B" />
              ))}
            </svg>
          </div>
        </div>
      )}

      {/* TOOL 3: 2x2 LINEAR SYSTEMS */}
      {tool === 'systems' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 text-xs">
            <div className="font-semibold text-slate-800 dark:text-slate-200">Equation 1: a₁x + b₁y = c₁</div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" value={a1} onChange={(e) => setA1(Number(e.target.value))} className="px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100" />
              <input type="number" value={b1} onChange={(e) => setB1(Number(e.target.value))} className="px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100" />
              <input type="number" value={c1} onChange={(e) => setC1(Number(e.target.value))} className="px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100" />
            </div>
            <div className="font-semibold text-slate-800 dark:text-slate-200">Equation 2: a₂x + b₂y = c₂</div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" value={a2} onChange={(e) => setA2(Number(e.target.value))} className="px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100" />
              <input type="number" value={b2} onChange={(e) => setB2(Number(e.target.value))} className="px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100" />
              <input type="number" value={c2} onChange={(e) => setC2(Number(e.target.value))} className="px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100" />
            </div>

            <div className="p-4 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono space-y-1">
              <div className="text-[11px] text-slate-500">{system.status}</div>
              <div className="text-xl font-semibold text-cyan-500">
                {!Number.isNaN(system.x) ? `(x, y) = (${system.x.toFixed(3)}, ${system.y.toFixed(3)})` : '—'}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <svg viewBox="0 0 360 360" className="w-full max-h-[390px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
              <line x1="10" y1="180" x2="350" y2="180" stroke="#64748B" strokeWidth="1.2" />
              <line x1="180" y1="10" x2="180" y2="350" stroke="#64748B" strokeWidth="1.2" />
              {Math.abs(b1) > 1e-6 && (
                <line x1={mapCoord(-10)} y1={mapCoordY((c1 - a1 * -10) / b1)} x2={mapCoord(10)} y2={mapCoordY((c1 - a1 * 10) / b1)} stroke="#06B6D4" strokeWidth="2.2" />
              )}
              {Math.abs(b2) > 1e-6 && (
                <line x1={mapCoord(-10)} y1={mapCoordY((c2 - a2 * -10) / b2)} x2={mapCoord(10)} y2={mapCoordY((c2 - a2 * 10) / b2)} stroke="#F59E0B" strokeWidth="2.2" />
              )}
              {!Number.isNaN(system.x) && (
                <circle cx={mapCoord(system.x)} cy={mapCoordY(system.y)} r="5.5" fill="#10B981" />
              )}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
