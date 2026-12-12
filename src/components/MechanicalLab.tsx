import { useMemo, useState } from 'react';

type MechTool = 'beam-mohr' | 'gears' | 'fluids';

export default function MechanicalLab() {
  const [tool, setTool] = useState<MechTool>('beam-mohr');

  // --- 1. Beam & Mohr's Circle ---
  const [beamType, setBeamType] = useState<'simply' | 'cantilever'>('simply');
  const [beamLen, setBeamLen] = useState(6);
  const [loadKn, setLoadKn] = useState(24);
  const [loadPos, setLoadPos] = useState(2.4);

  const beamData = useMemo(() => {
    const L = beamLen;
    const P = loadKn;
    const a = Math.min(L - 0.1, Math.max(0.1, loadPos));
    const b = L - a;
    const pts: Array<{ x: number; V: number; M: number }> = [];
    let maxM = 0, maxV = 0;
    for (let i = 0; i <= 60; i++) {
      const x = (i / 60) * L;
      let V = 0, M = 0;
      if (beamType === 'simply') {
        const R1 = (P * b) / L;
        const R2 = (P * a) / L;
        if (x < a) { V = R1; M = R1 * x; }
        else { V = -R2; M = R1 * x - P * (x - a); }
      } else {
        if (x < a) { V = P; M = -P * (a - x); }
      }
      if (Math.abs(M) > maxM) maxM = Math.abs(M);
      if (Math.abs(V) > maxV) maxV = Math.abs(V);
      pts.push({ x, V, M });
    }
    return { pts, maxM: maxM || 1, maxV: maxV || 1, a };
  }, [beamType, beamLen, loadKn, loadPos]);

  const [sigX, setSigX] = useState(80);
  const [sigY, setSigY] = useState(-20);
  const [tauXY, setTauXY] = useState(35);

  const mohr = useMemo(() => {
    const avg = (sigX + sigY) / 2;
    const R = Math.hypot((sigX - sigY) / 2, tauXY);
    const sig1 = avg + R;
    const sig2 = avg - R;
    const thetaP = (0.5 * Math.atan2(2 * tauXY, sigX - sigY) * 180) / Math.PI;
    const vonMises = Math.sqrt(sig1 * sig1 - sig1 * sig2 + sig2 * sig2);
    return { avg, R, sig1, sig2, thetaP, vonMises };
  }, [sigX, sigY, tauXY]);

  // --- 2. Compound Gear Train ---
  const [n1, setN1] = useState(18);
  const [n2, setN2] = useState(54);
  const [n3, setN3] = useState(16);
  const [n4, setN4] = useState(48);
  const [rpmIn, setRpmIn] = useState(1500);
  const [torqueInNm, setTorqueInNm] = useState(12);
  const [efficiency, setEfficiency] = useState(94);

  const gear = useMemo(() => {
    const ratio = (n2 / Math.max(4, n1)) * (n4 / Math.max(4, n3));
    const rpmOut = rpmIn / ratio;
    const torqueOut = torqueInNm * ratio * (efficiency / 100);
    const powerKw = (torqueInNm * ((rpmIn * 2 * Math.PI) / 60)) / 1000;
    return { ratio, rpmOut, torqueOut, powerKw };
  }, [n1, n2, n3, n4, rpmIn, torqueInNm, efficiency]);

  // --- 3. Fluid Mechanics (Reynolds & Darcy-Weisbach) ---
  const [pipeDiaMm, setPipeDiaMm] = useState(50);
  const [flowVelMs, setFlowVelMs] = useState(2.4);
  const [pipeLenM, setPipeLenM] = useState(30);
  const [densityKgM3, setDensityKgM3] = useState(998);
  const [viscosityMPaS, setViscosityMPaS] = useState(1.0);

  const fluid = useMemo(() => {
    const D = pipeDiaMm / 1000;
    const mu = viscosityMPaS * 1e-3;
    const re = (densityKgM3 * flowVelMs * D) / Math.max(1e-6, mu);
    const regime = re < 2300 ? 'Laminar' : re < 4000 ? 'Transitional' : 'Turbulent';
    // Haaland / Blasius friction factor estimate
    const f =
      re < 2300
        ? 64 / Math.max(1, re)
        : 0.3164 / Math.pow(re, 0.25);
    const dP_kPa = (f * (pipeLenM / D) * 0.5 * densityKgM3 * flowVelMs * flowVelMs) / 1000;
    const qLps = Math.PI * (D / 2) * (D / 2) * flowVelMs * 1000;
    return { re, regime, f, dP_kPa, qLps };
  }, [pipeDiaMm, flowVelMs, pipeLenM, densityKgM3, viscosityMPaS]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Mechanical &amp; Structural Engineering Workbench
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Beam shear &amp; bending moment · Mohr's circle &amp; von Mises stress · Gear trains &amp; pipe fluid dynamics
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'beam-mohr', label: "Beam & Mohr's Circle" },
            { id: 'gears', label: 'Gear Train & Power' },
            { id: 'fluids', label: 'Pipe Flow & Reynolds' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as MechTool)}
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

      {tool === 'beam-mohr' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Beam Shear V(x) &amp; Bending Moment M(x)
              </h2>
              <div className="flex gap-1">
                {(['simply', 'cantilever'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setBeamType(t)}
                    className={`px-2.5 py-1 text-xs rounded border ${
                      beamType === t
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-500'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    {t === 'simply' ? 'Simply Supported' : 'Cantilever'}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div>
                <div className="flex justify-between mb-1"><span className="text-slate-500">L</span><span className="font-mono">{beamLen}m</span></div>
                <input type="range" min={2} max={12} step={0.5} value={beamLen} onChange={(e) => setBeamLen(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" />
              </div>
              <div>
                <div className="flex justify-between mb-1"><span className="text-slate-500">P</span><span className="font-mono text-amber-500">{loadKn}kN</span></div>
                <input type="range" min={5} max={80} step={1} value={loadKn} onChange={(e) => setLoadKn(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" />
              </div>
              <div>
                <div className="flex justify-between mb-1"><span className="text-slate-500">a</span><span className="font-mono text-cyan-500">{beamData.a.toFixed(1)}m</span></div>
                <input type="range" min={0.2} max={beamLen - 0.2} step={0.2} value={loadPos} onChange={(e) => setLoadPos(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
            <svg viewBox="0 0 380 220" className="w-full h-[220px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
              <line x1="25" y1="62" x2="355" y2="62" stroke="currentColor" className="text-slate-400/40" />
              <path
                d={beamData.pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(25 + (pt.x / beamLen) * 330).toFixed(1)} ${(62 - (pt.V / beamData.maxV) * 40).toFixed(1)}`).join(' ')}
                fill="none" stroke="#06B6D4" strokeWidth="2"
              />
              <text x="28" y="20" className="fill-cyan-500 text-[10px] font-mono">Shear V(x) — max {beamData.maxV.toFixed(1)} kN</text>
              <line x1="25" y1="160" x2="355" y2="160" stroke="currentColor" className="text-slate-400/40" />
              <path
                d={beamData.pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(25 + (pt.x / beamLen) * 330).toFixed(1)} ${(160 - (pt.M / beamData.maxM) * 42).toFixed(1)}`).join(' ')}
                fill="none" stroke="#F59E0B" strokeWidth="2"
              />
              <text x="28" y="118" className="fill-amber-500 text-[10px] font-mono">Moment M(x) — max {beamData.maxM.toFixed(1)} kN·m</text>
            </svg>
          </div>

          <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              2D Stress State — Mohr's Circle &amp; von Mises
            </h2>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">σₓ (MPa)</label>
                <input type="number" value={sigX} onChange={(e) => setSigX(Number(e.target.value))} className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">σ_y (MPa)</label>
                <input type="number" value={sigY} onChange={(e) => setSigY(Number(e.target.value))} className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">τ_xy (MPa)</label>
                <input type="number" value={tauXY} onChange={(e) => setTauXY(Number(e.target.value))} className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 items-center">
              <svg viewBox="0 0 220 220" className="w-full aspect-square bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
                {(() => {
                  const maxExtent = Math.max(20, Math.abs(mohr.avg) + mohr.R) * 1.25;
                  const mapX = (s: number) => 110 + (s / maxExtent) * 85;
                  const mapY = (t: number) => 110 - (t / maxExtent) * 85;
                  const rPx = (mohr.R / maxExtent) * 85;
                  return (
                    <g>
                      <line x1="10" y1="110" x2="210" y2="110" stroke="currentColor" className="text-slate-400/40" />
                      <line x1={mapX(0)} y1="10" x2={mapX(0)} y2="210" stroke="currentColor" className="text-slate-400/40" />
                      <circle cx={mapX(mohr.avg)} cy="110" r={rPx} fill="rgba(6, 182, 212, 0.12)" stroke="#06B6D4" strokeWidth="2" />
                      <line x1={mapX(sigX)} y1={mapY(tauXY)} x2={mapX(sigY)} y2={mapY(-tauXY)} stroke="#F59E0B" strokeWidth="1.5" />
                      <circle cx={mapX(sigX)} cy={mapY(tauXY)} r="3.5" fill="#F59E0B" />
                      <circle cx={mapX(sigY)} cy={mapY(-tauXY)} r="3.5" fill="#F59E0B" />
                    </g>
                  );
                })()}
              </svg>
              <div className="space-y-2 font-mono text-xs">
                <div><span className="text-slate-500 block text-[11px]">Principal σ₁ / σ₂</span><span className="text-cyan-500 font-semibold">{mohr.sig1.toFixed(1)} / {mohr.sig2.toFixed(1)} MPa</span></div>
                <div><span className="text-slate-500 block text-[11px]">Max Shear τ_max</span><span className="text-amber-500 font-semibold">{mohr.R.toFixed(2)} MPa</span></div>
                <div><span className="text-slate-500 block text-[11px]">von Mises σ_vm</span><span className="text-emerald-500 font-semibold">{mohr.vonMises.toFixed(2)} MPa</span></div>
                <div><span className="text-slate-500 block text-[11px]">Principal Angle θₚ</span><span>{mohr.thetaP.toFixed(2)}°</span></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tool === 'gears' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 grid grid-cols-2 gap-4 text-xs">
            <div><label className="text-slate-500 block mb-1">Stage 1 Driver N₁ (teeth)</label><input type="number" value={n1} onChange={(e) => setN1(Math.max(6, Number(e.target.value)))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
            <div><label className="text-slate-500 block mb-1">Stage 1 Driven N₂ (teeth)</label><input type="number" value={n2} onChange={(e) => setN2(Math.max(6, Number(e.target.value)))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
            <div><label className="text-slate-500 block mb-1">Stage 2 Driver N₃ (teeth)</label><input type="number" value={n3} onChange={(e) => setN3(Math.max(6, Number(e.target.value)))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
            <div><label className="text-slate-500 block mb-1">Stage 2 Driven N₄ (teeth)</label><input type="number" value={n4} onChange={(e) => setN4(Math.max(6, Number(e.target.value)))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
            <div><label className="text-slate-500 block mb-1">Input Speed (RPM)</label><input type="number" value={rpmIn} onChange={(e) => setRpmIn(Math.max(1, Number(e.target.value)))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
            <div><label className="text-slate-500 block mb-1">Input Torque (N·m) / η (%)</label><div className="flex gap-2"><input type="number" value={torqueInNm} onChange={(e) => setTorqueInNm(Number(e.target.value))} className="w-1/2 px-2 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /><input type="number" value={efficiency} onChange={(e) => setEfficiency(Math.min(100, Math.max(10, Number(e.target.value))))} className="w-1/2 px-2 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div></div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4 font-mono">
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Compound Gear Ratio</div>
              <div className="text-3xl font-semibold text-cyan-500 mt-1">{gear.ratio.toFixed(2)} : 1</div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Output Speed</div>
              <div className="text-3xl font-semibold text-slate-900 dark:text-slate-100 mt-1">{gear.rpmOut.toFixed(1)} <span className="text-xs text-slate-400">RPM</span></div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Output Torque</div>
              <div className="text-3xl font-semibold text-amber-500 mt-1">{gear.torqueOut.toFixed(1)} <span className="text-xs text-slate-400">N·m</span></div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Shaft Power (P = τω)</div>
              <div className="text-3xl font-semibold text-emerald-500 mt-1">{gear.powerKw.toFixed(2)} <span className="text-xs text-slate-400">kW</span></div>
            </div>
          </div>
        </div>
      )}

      {tool === 'fluids' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4 text-xs">
            <div><div className="flex justify-between mb-1"><span>Pipe Diameter D</span><span className="font-mono text-cyan-500">{pipeDiaMm} mm</span></div><input type="range" min={10} max={300} step={5} value={pipeDiaMm} onChange={(e) => setPipeDiaMm(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Mean Velocity v</span><span className="font-mono text-amber-500">{flowVelMs.toFixed(1)} m/s</span></div><input type="range" min={0.1} max={12} step={0.1} value={flowVelMs} onChange={(e) => setFlowVelMs(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Pipe Length L</span><span className="font-mono">{pipeLenM} m</span></div><input type="range" min={1} max={200} step={1} value={pipeLenM} onChange={(e) => setPipeLenM(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-slate-500 block mb-1">Density ρ (kg/m³)</label><input type="number" value={densityKgM3} onChange={(e) => setDensityKgM3(Number(e.target.value))} className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
              <div><label className="text-slate-500 block mb-1">Viscosity μ (mPa·s)</label><input type="number" step="0.1" value={viscosityMPaS} onChange={(e) => setViscosityMPaS(Number(e.target.value))} className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
            </div>
          </div>
          <div className="lg:col-span-7 grid grid-cols-2 gap-4 font-mono">
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Reynolds Number (Re = ρvD/μ)</div>
              <div className="text-2xl font-semibold text-cyan-500 mt-1">{fluid.re.toFixed(0)}</div>
              <div className="text-xs text-emerald-500 mt-0.5">{fluid.regime} Flow</div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Darcy Pressure Drop ΔP</div>
              <div className="text-2xl font-semibold text-amber-500 mt-1">{fluid.dP_kPa.toFixed(2)} <span className="text-xs text-slate-400">kPa</span></div>
              <div className="text-xs text-slate-400 mt-0.5">Friction f = {fluid.f.toFixed(4)}</div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 col-span-2">
              <div className="text-[11px] text-slate-500">Volumetric Flow Rate Q</div>
              <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">{fluid.qLps.toFixed(2)} <span className="text-xs text-slate-400">L/s ({(fluid.qLps * 60).toFixed(1)} L/min)</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
