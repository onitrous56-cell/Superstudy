import { useMemo, useState } from 'react';

type MotionTool = 'projectile' | 'newton' | 'energy';

export default function Motion89Lab() {
  const [tool, setTool] = useState<MotionTool>('projectile');

  // --- 1. Projectile Motion ---
  const [v0, setV0] = useState(28);
  const [angleDeg, setAngleDeg] = useState(45);
  const [h0, setH0] = useState(0);
  const [gravity, setGravity] = useState(9.81);

  const proj = useMemo(() => {
    const rad = (angleDeg * Math.PI) / 180;
    const vx = v0 * Math.cos(rad);
    const vy = v0 * Math.sin(rad);
    const tFlight = (vy + Math.sqrt(vy * vy + 2 * gravity * h0)) / gravity;
    const rangeM = vx * tFlight;
    const tPeak = vy / gravity;
    const maxHeightM = h0 + (vy * vy) / (2 * gravity);

    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 80; i++) {
      const t = (i / 80) * tFlight;
      pts.push({
        x: vx * t,
        y: Math.max(0, h0 + vy * t - 0.5 * gravity * t * t),
      });
    }
    return { vx, vy, tFlight, rangeM, tPeak, maxHeightM, pts };
  }, [v0, angleDeg, h0, gravity]);

  // --- 2. Newton's 2nd Law & Friction ---
  const [massKg, setMassKg] = useState(12);
  const [appliedN, setAppliedN] = useState(85);
  const [muK, setMuK] = useState(0.25);

  const newton = useMemo(() => {
    const normalN = massKg * 9.81;
    const frictionN = Math.min(appliedN, muK * normalN);
    const netForceN = Math.max(0, appliedN - muK * normalN);
    const accelMs2 = netForceN / massKg;
    return { normalN, frictionN, netForceN, accelMs2 };
  }, [massKg, appliedN, muK]);

  // --- 3. Roller-Coaster Energy Conservation ---
  const [coasterMass, setCoasterMass] = useState(500);
  const [startHeightM, setStartHeightM] = useState(40);
  const [trackPosPct, setTrackPosPct] = useState(55);

  const coaster = useMemo(() => {
    // Track profile height h(s) from 40m down to 0m valley and up a 24m second hill
    const s = trackPosPct / 100;
    const currentH =
      s < 0.5
        ? startHeightM * Math.pow(Math.cos(s * Math.PI), 2)
        : startHeightM * 0.6 * Math.pow(Math.sin((s - 0.5) * Math.PI), 2);
    const totalE = coasterMass * 9.81 * startHeightM;
    const pe = coasterMass * 9.81 * currentH;
    const ke = Math.max(0, totalE - pe);
    const speedMs = Math.sqrt((2 * ke) / coasterMass);
    return { currentH, totalE, pe, ke, speedMs };
  }, [coasterMass, startHeightM, trackPosPct]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Motion, Forces &amp; Energy Lab (Grade 8–9)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Projectile launch trajectories · Newton F=ma &amp; friction free-body diagrams · PE/KE conservation
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'projectile', label: 'Projectile Cannon' },
            { id: 'newton', label: "Newton's 2nd Law" },
            { id: 'energy', label: 'Energy Conservation' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as MotionTool)}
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

      {tool === 'projectile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 text-xs">
            <div><div className="flex justify-between mb-1"><span>Launch Speed (v₀)</span><span className="font-mono text-cyan-500">{v0} m/s</span></div><input type="range" min={5} max={60} step={1} value={v0} onChange={(e) => setV0(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Launch Angle (θ)</span><span className="font-mono text-amber-500">{angleDeg}°</span></div><input type="range" min={5} max={85} step={1} value={angleDeg} onChange={(e) => setAngleDeg(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Launch Height (h₀)</span><span className="font-mono">{h0} m</span></div><input type="range" min={0} max={40} step={2} value={h0} onChange={(e) => setH0(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div>
              <span className="text-slate-500 block mb-1.5">Gravity Environment (g)</span>
              <div className="grid grid-cols-3 gap-1.5">
                {[['Earth', 9.81], ['Moon', 1.62], ['Mars', 3.72]].map(([name, g]) => (
                  <button key={String(name)} onClick={() => setGravity(Number(g))} className={`py-1.5 rounded border ${gravity === g ? 'border-cyan-500 bg-cyan-500/15 text-cyan-500' : 'border-slate-200 dark:border-slate-800 text-slate-500'}`}>
                    {name}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-2 font-mono">
              <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[10px] text-slate-500">Range (Distance)</div><div className="text-base font-semibold text-cyan-500">{proj.rangeM.toFixed(1)} m</div></div>
              <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[10px] text-slate-500">Max Height</div><div className="text-base font-semibold text-amber-500">{proj.maxHeightM.toFixed(1)} m</div></div>
              <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 col-span-2"><div className="text-[10px] text-slate-500">Total Flight Time</div><div className="text-base font-semibold text-emerald-500">{proj.tFlight.toFixed(2)} s (vₓ={proj.vx.toFixed(1)} m/s)</div></div>
            </div>
          </div>

          <div className="lg:col-span-8 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <svg viewBox="0 0 540 270" className="w-full h-[280px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
              <line x1="30" y1="240" x2="510" y2="240" stroke="#64748B" strokeWidth="1.5" />
              {(() => {
                const maxX = Math.max(40, proj.rangeM * 1.1);
                const maxY = Math.max(20, proj.maxHeightM * 1.25);
                return (
                  <path
                    d={proj.pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${(30 + (p.x / maxX) * 465).toFixed(1)} ${(240 - (p.y / maxY) * 205).toFixed(1)}`).join(' ')}
                    fill="none" stroke="#06B6D4" strokeWidth="2.4"
                  />
                );
              })()}
            </svg>
          </div>
        </div>
      )}

      {tool === 'newton' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 text-xs">
            <div><div className="flex justify-between mb-1"><span>Block Mass (m)</span><span className="font-mono text-cyan-500">{massKg} kg</span></div><input type="range" min={1} max={50} step={1} value={massKg} onChange={(e) => setMassKg(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Applied Push Force (F_app)</span><span className="font-mono text-amber-500">{appliedN} N</span></div><input type="range" min={0} max={250} step={5} value={appliedN} onChange={(e) => setAppliedN(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Friction Coefficient (μ)</span><span className="font-mono">{muK.toFixed(2)}</span></div><input type="range" min={0} max={0.8} step={0.05} value={muK} onChange={(e) => setMuK(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>

            <div className="grid grid-cols-2 gap-3 font-mono pt-2">
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[10px] text-slate-500">Net Force (F_net)</div><div className="text-lg font-semibold text-cyan-500">{newton.netForceN.toFixed(1)} N</div></div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[10px] text-slate-500">Acceleration (a = F/m)</div><div className="text-lg font-semibold text-emerald-500">{newton.accelMs2.toFixed(2)} m/s²</div></div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-200 mb-3">Free-Body Force Diagram</div>
            <svg viewBox="0 0 380 220" className="w-full h-[220px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
              <line x1="20" y1="140" x2="360" y2="140" stroke="#64748B" strokeWidth="2" />
              <rect x="160" y="90" width="60" height="50" fill="#1E293B" stroke="#06B6D4" strokeWidth="2" rx="3" />
              <text x="190" y="119" textAnchor="middle" className="fill-slate-100 text-xs font-mono">{massKg}kg</text>
              {/* F_app right */}
              <line x1="220" y1="115" x2={220 + Math.min(120, appliedN * 0.55)} y2="115" stroke="#F59E0B" strokeWidth="3" />
              <text x={225 + Math.min(120, appliedN * 0.55)} y="119" className="fill-amber-400 text-[10px] font-mono">F_app={appliedN}N</text>
              {/* F_friction left */}
              <line x1="160" y1="115" x2={160 - Math.min(110, newton.frictionN * 0.55)} y2="115" stroke="#F43F5E" strokeWidth="3" />
              <text x={155 - Math.min(110, newton.frictionN * 0.55)} y="119" textAnchor="end" className="fill-rose-400 text-[10px] font-mono">F_f={newton.frictionN.toFixed(0)}N</text>
            </svg>
          </div>
        </div>
      )}

      {tool === 'energy' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 text-xs">
            <div><div className="flex justify-between mb-1"><span>Track Progress</span><span className="font-mono text-cyan-500">{trackPosPct}%</span></div><input type="range" min={0} max={100} step={1} value={trackPosPct} onChange={(e) => setTrackPosPct(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Start Drop Height (h₀)</span><span className="font-mono">{startHeightM} m</span></div><input type="range" min={10} max={80} step={2} value={startHeightM} onChange={(e) => setStartHeightM(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Cart Mass (m)</span><span className="font-mono">{coasterMass} kg</span></div><input type="range" min={100} max={1200} step={50} value={coasterMass} onChange={(e) => setCoasterMass(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>

            <div className="space-y-2.5 pt-2 font-mono">
              <div>
                <div className="flex justify-between text-[11px] mb-1"><span>Potential Energy (mgh)</span><span className="text-amber-500">{(coaster.pe / 1000).toFixed(1)} kJ</span></div>
                <div className="h-2.5 rounded bg-slate-200 dark:bg-slate-800 overflow-hidden"><div className="h-full bg-amber-500" style={{ width: `${(coaster.pe / coaster.totalE) * 100}%` }} /></div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1"><span>Kinetic Energy (½mv²)</span><span className="text-cyan-500">{(coaster.ke / 1000).toFixed(1)} kJ</span></div>
                <div className="h-2.5 rounded bg-slate-200 dark:bg-slate-800 overflow-hidden"><div className="h-full bg-cyan-500" style={{ width: `${(coaster.ke / coaster.totalE) * 100}%` }} /></div>
              </div>
              <div className="text-emerald-500 font-semibold pt-1">
                Speed v = {coaster.speedMs.toFixed(2)} m/s ({(coaster.speedMs * 3.6).toFixed(1)} km/h)
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <svg viewBox="0 0 460 220" className="w-full h-[220px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
              <path
                d={Array.from({ length: 51 }, (_, i) => {
                  const s = i / 50;
                  const h = s < 0.5 ? startHeightM * Math.pow(Math.cos(s * Math.PI), 2) : startHeightM * 0.6 * Math.pow(Math.sin((s - 0.5) * Math.PI), 2);
                  return `${i === 0 ? 'M' : 'L'} ${(25 + s * 410).toFixed(1)} ${(195 - (h / startHeightM) * 160).toFixed(1)}`;
                }).join(' ')}
                fill="none" stroke="#64748B" strokeWidth="3"
              />
              <circle cx={25 + (trackPosPct / 100) * 410} cy={195 - (coaster.currentH / startHeightM) * 160} r="8" fill="#06B6D4" />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
