import { useMemo, useState } from 'react';
import SolidViewer3D from './SolidViewer3D';

type GeoTool = 'pythagoras' | 'shapes3d' | 'transforms';

export default function Geometry89Lab({ isDark = true }: { isDark?: boolean }) {
  const [tool, setTool] = useState<GeoTool>('pythagoras');

  // --- 1. Pythagorean & SOH-CAH-TOA ---
  const [legA, setLegA] = useState(3);
  const [legB, setLegB] = useState(4);

  const tri = useMemo(() => {
    const c = Math.hypot(legA, legB);
    const area = 0.5 * legA * legB;
    const perimeter = legA + legB + c;
    const thetaDeg = (Math.atan2(legA, legB) * 180) / Math.PI;
    const sinT = legA / c;
    const cosT = legB / c;
    const tanT = legA / legB;
    return { c, area, perimeter, thetaDeg, sinT, cosT, tanT };
  }, [legA, legB]);

  // --- 2. 2D / 3D Surface Area & Volume ---
  const [shape, setShape] = useState<'cylinder' | 'cone' | 'sphere' | 'prism'>('cylinder');
  const [dimR, setDimR] = useState(5);
  const [dimH, setDimH] = useState(10);
  const [dimW, setDimW] = useState(4);

  const solid = useMemo(() => {
    if (shape === 'cylinder') {
      const vol = Math.PI * dimR * dimR * dimH;
      const sa = 2 * Math.PI * dimR * (dimR + dimH);
      return { vol, sa, vFormula: 'π r² h', saFormula: '2πr(r + h)' };
    }
    if (shape === 'cone') {
      const slant = Math.hypot(dimR, dimH);
      const vol = (1 / 3) * Math.PI * dimR * dimR * dimH;
      const sa = Math.PI * dimR * (dimR + slant);
      return { vol, sa, vFormula: '⅓ π r² h', saFormula: 'πr(r + √(r²+h²))' };
    }
    if (shape === 'sphere') {
      const vol = (4 / 3) * Math.PI * Math.pow(dimR, 3);
      const sa = 4 * Math.PI * dimR * dimR;
      return { vol, sa, vFormula: '⁴⁄₃ π r³', saFormula: '4πr²' };
    }
    const vol = dimR * dimW * dimH;
    const sa = 2 * (dimR * dimW + dimR * dimH + dimW * dimH);
    return { vol, sa, vFormula: 'l · w · h', saFormula: '2(lw + lh + wh)' };
  }, [shape, dimR, dimH, dimW]);

  // --- 3. Coordinate Transformations ---
  const baseTri = [
    { x: 1, y: 1 },
    { x: 4, y: 1 },
    { x: 2, y: 4 },
  ];
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const [rotDeg, setRotDeg] = useState<0 | 90 | 180 | 270>(90);
  const [reflectX, setReflectX] = useState(false);
  const [scaleK, setScaleK] = useState(1);

  const transformedTri = useMemo(() => {
    const rad = (rotDeg * Math.PI) / 180;
    const c = Math.round(Math.cos(rad));
    const s = Math.round(Math.sin(rad));
    return baseTri.map((p) => {
      let x = p.x * scaleK;
      let y = p.y * scaleK;
      if (reflectX) y = -y;
      const rx = x * c - y * s + tx;
      const ry = x * s + y * c + ty;
      return { x: rx, y: ry };
    });
  }, [tx, ty, rotDeg, reflectX, scaleK]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Geometry &amp; Trigonometry Lab (Grade 8–9)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Pythagorean theorem &amp; SOH-CAH-TOA · 3D surface area &amp; volume · Coordinate plane transformations
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'pythagoras', label: 'Pythagoras & Trig' },
            { id: 'shapes3d', label: '3D Volume & Area' },
            { id: 'transforms', label: 'Grid Transformations' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as GeoTool)}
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

      {tool === 'pythagoras' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 text-xs">
            <div><div className="flex justify-between mb-1"><span>Opposite Leg (a)</span><span className="font-mono text-cyan-500">{legA.toFixed(1)}</span></div><input type="range" min={1} max={12} step={0.5} value={legA} onChange={(e) => setLegA(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Adjacent Leg (b)</span><span className="font-mono text-amber-500">{legB.toFixed(1)}</span></div><input type="range" min={1} max={12} step={0.5} value={legB} onChange={(e) => setLegB(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>

            <div className="p-3.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono space-y-1.5">
              <div className="text-slate-500 text-[11px]">Pythagorean Theorem: a² + b² = c²</div>
              <div>{legA}² + {legB}² = {(legA * legA + legB * legB).toFixed(2)}</div>
              <div className="text-emerald-500 font-semibold">Hypotenuse c = √{(legA * legA + legB * legB).toFixed(2)} = {tri.c.toFixed(4)}</div>
            </div>

            <div className="grid grid-cols-3 gap-2 font-mono">
              <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[10px] text-slate-500">sin(θ) = O/H</div><div className="text-sm font-semibold text-cyan-500">{tri.sinT.toFixed(3)}</div></div>
              <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[10px] text-slate-500">cos(θ) = A/H</div><div className="text-sm font-semibold text-amber-500">{tri.cosT.toFixed(3)}</div></div>
              <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[10px] text-slate-500">tan(θ) = O/A</div><div className="text-sm font-semibold text-emerald-500">{tri.tanT.toFixed(3)}</div></div>
            </div>
            <div className="font-mono text-slate-400">Angle θ = {tri.thetaDeg.toFixed(1)}° · Area = {tri.area.toFixed(2)} · Perimeter = {tri.perimeter.toFixed(2)}</div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <svg viewBox="0 0 380 280" className="w-full h-[290px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
              {(() => {
                const sc = Math.min(200 / Math.max(1, legB), 160 / Math.max(1, legA));
                const x0 = 90, y0 = 220;
                const xR = x0 + legB * sc;
                const yT = y0 - legA * sc;
                return (
                  <g>
                    <polygon points={`${x0},${y0} ${xR},${y0} ${xR},${yT}`} fill="rgba(6, 182, 212, 0.14)" stroke="#06B6D4" strokeWidth="2.2" />
                    <rect x={xR - 12} y={y0 - 12} width="12" height="12" fill="none" stroke="#64748B" />
                    <text x={(x0 + xR) / 2} y={y0 + 18} textAnchor="middle" className="fill-amber-400 text-xs font-mono">b = {legB}</text>
                    <text x={xR + 12} y={(y0 + yT) / 2} className="fill-cyan-400 text-xs font-mono">a = {legA}</text>
                    <text x={(x0 + xR) / 2 - 18} y={(y0 + yT) / 2 - 10} className="fill-emerald-400 text-xs font-mono">c = {tri.c.toFixed(2)}</text>
                    <text x={x0 + 24} y={y0 - 8} className="fill-slate-300 text-[10px] font-mono">θ={tri.thetaDeg.toFixed(0)}°</text>
                  </g>
                );
              })()}
            </svg>
          </div>
        </div>
      )}

      {tool === 'shapes3d' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 text-xs">
            <div className="grid grid-cols-2 gap-1.5">
              {([['cylinder', 'Cylinder'], ['cone', 'Cone'], ['sphere', 'Sphere'], ['prism', 'Rectangular Prism']] as const).map(([id, label]) => (
                <button key={id} onClick={() => setShape(id)} className={`py-2 px-3 rounded border text-left ${shape === id ? 'border-cyan-500 bg-cyan-500/15 text-cyan-500' : 'border-slate-200 dark:border-slate-800 text-slate-500'}`}>
                  {label}
                </button>
              ))}
            </div>
            <div><div className="flex justify-between mb-1"><span>{shape === 'prism' ? 'Length (l)' : 'Radius (r)'}</span><span className="font-mono text-cyan-500">{dimR}</span></div><input type="range" min={1} max={15} step={0.5} value={dimR} onChange={(e) => setDimR(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            {shape !== 'sphere' && (
              <div><div className="flex justify-between mb-1"><span>Height (h)</span><span className="font-mono text-amber-500">{dimH}</span></div><input type="range" min={1} max={20} step={0.5} value={dimH} onChange={(e) => setDimH(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            )}
            {shape === 'prism' && (
              <div><div className="flex justify-between mb-1"><span>Width (w)</span><span className="font-mono text-emerald-500">{dimW}</span></div><input type="range" min={1} max={15} step={0.5} value={dimW} onChange={(e) => setDimW(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-4">
            <SolidViewer3D shape={shape} dimR={dimR} dimH={dimH} dimW={dimW} isDark={isDark} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono">
              <div className="studio-card bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
                <div className="text-[11px] text-slate-500">Volume ({solid.vFormula})</div>
                <div className="text-3xl font-semibold text-cyan-500 mt-1">{solid.vol.toFixed(2)} <span className="text-xs text-slate-400">units³</span></div>
              </div>
              <div className="studio-card bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
                <div className="text-[11px] text-slate-500">Surface Area ({solid.saFormula})</div>
                <div className="text-3xl font-semibold text-amber-500 mt-1">{solid.sa.toFixed(2)} <span className="text-xs text-slate-400">units²</span></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tool === 'transforms' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 text-xs">
            <div>
              <span className="text-slate-500 block mb-1.5">Rotation (Counter-Clockwise about Origin)</span>
              <div className="grid grid-cols-4 gap-1.5">
                {([0, 90, 180, 270] as const).map((deg) => (
                  <button key={deg} onClick={() => setRotDeg(deg)} className={`py-1.5 font-mono rounded border ${rotDeg === deg ? 'border-cyan-500 bg-cyan-500/15 text-cyan-500' : 'border-slate-200 dark:border-slate-800 text-slate-500'}`}>
                    {deg}°
                  </button>
                ))}
              </div>
            </div>
            <div><div className="flex justify-between mb-1"><span>Translate X</span><span className="font-mono">{tx}</span></div><input type="range" min={-5} max={5} step={1} value={tx} onChange={(e) => setTx(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Translate Y</span><span className="font-mono">{ty}</span></div><input type="range" min={-5} max={5} step={1} value={ty} onChange={(e) => setTy(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Dilation Scale Factor (k)</span><span className="font-mono text-amber-500">{scaleK}×</span></div><input type="range" min={0.5} max={2} step={0.5} value={scaleK} onChange={(e) => setScaleK(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={reflectX} onChange={(e) => setReflectX(e.target.checked)} className="accent-cyan-500" />
              Reflect across X-axis (x, −y)
            </label>
            <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-[11px]">
              Image Vertices: {transformedTri.map((p, i) => `P'${i + 1}(${p.x},${p.y})`).join(' · ')}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <svg viewBox="0 0 360 360" className="w-full max-h-[380px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
              <line x1="10" y1="180" x2="350" y2="180" stroke="#64748B" strokeWidth="1.2" />
              <line x1="180" y1="10" x2="180" y2="350" stroke="#64748B" strokeWidth="1.2" />
              <polygon points={baseTri.map((p) => `${180 + p.x * 16},${180 - p.y * 16}`).join(' ')} fill="rgba(100, 116, 139, 0.25)" stroke="#64748B" strokeDasharray="4 3" strokeWidth="1.5" />
              <polygon points={transformedTri.map((p) => `${180 + p.x * 16},${180 - p.y * 16}`).join(' ')} fill="rgba(6, 182, 212, 0.24)" stroke="#06B6D4" strokeWidth="2.2" />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
