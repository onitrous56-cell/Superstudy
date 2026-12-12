import { useMemo, useState } from 'react';

type AeroTool = 'hohmann' | 'rocket' | 'supersonic';

const BODIES = {
  earth: { name: 'Earth', mu: 398600.44, radiusKm: 6371 },
  moon: { name: 'Moon', mu: 4902.8, radiusKm: 1737.4 },
  mars: { name: 'Mars', mu: 42828.37, radiusKm: 3389.5 },
};

export default function AerospaceLab() {
  const [tool, setTool] = useState<AeroTool>('hohmann');

  // --- 1. Hohmann Transfer ---
  const [bodyKey, setBodyKey] = useState<keyof typeof BODIES>('earth');
  const [alt1Km, setAlt1Km] = useState(400);
  const [alt2Km, setAlt2Km] = useState(35786); // GEO default

  const orbit = useMemo(() => {
    const body = BODIES[bodyKey];
    const r1 = body.radiusKm + alt1Km;
    const r2 = body.radiusKm + alt2Km;
    const aTrans = (r1 + r2) / 2;
    const v1Circ = Math.sqrt(body.mu / r1);
    const v2Circ = Math.sqrt(body.mu / r2);
    const vTransPeri = Math.sqrt(body.mu * (2 / r1 - 1 / aTrans));
    const vTransApo = Math.sqrt(body.mu * (2 / r2 - 1 / aTrans));
    const dv1 = Math.abs(vTransPeri - v1Circ);
    const dv2 = Math.abs(v2Circ - vTransApo);
    const totalDv = dv1 + dv2;
    const tTransMin = (Math.PI * Math.sqrt(Math.pow(aTrans, 3) / body.mu)) / 60;
    const period1Min = (2 * Math.PI * Math.sqrt(Math.pow(r1, 3) / body.mu)) / 60;
    const period2Min = (2 * Math.PI * Math.sqrt(Math.pow(r2, 3) / body.mu)) / 60;
    return { body, r1, r2, aTrans, v1Circ, v2Circ, dv1, dv2, totalDv, tTransMin, period1Min, period2Min };
  }, [bodyKey, alt1Km, alt2Km]);

  // --- 2. Tsiolkovsky Rocket Equation ---
  const [ispSec, setIspSec] = useState(348);
  const [dryMassKg, setDryMassKg] = useState(22000);
  const [propMassKg, setPropMassKg] = useState(395000);
  const [payloadKg, setPayloadKg] = useState(12000);
  const [thrustKn, setThrustKn] = useState(7600);

  const rocket = useMemo(() => {
    const g0 = 9.80665;
    const ve = ispSec * g0;
    const m0 = dryMassKg + propMassKg + payloadKg;
    const mf = dryMassKg + payloadKg;
    const massRatio = m0 / Math.max(1, mf);
    const deltaV = ve * Math.log(massRatio);
    const twr = (thrustKn * 1000) / (m0 * g0);
    const mdot = (thrustKn * 1000) / Math.max(1, ve);
    const burnTimeSec = propMassKg / Math.max(0.01, mdot);
    return { ve, m0, mf, massRatio, deltaV, twr, burnTimeSec };
  }, [ispSec, dryMassKg, propMassKg, payloadKg, thrustKn]);

  // --- 3. Compressible Aero & Normal Shock ---
  const [mach, setMach] = useState(2.2);
  const [gamma, setGamma] = useState(1.4);
  const [aoaDeg, setAoaDeg] = useState(6.0);

  const aero = useMemo(() => {
    const M = mach;
    const g = gamma;
    const isentropicT = 1 / (1 + ((g - 1) / 2) * M * M);
    const isentropicP = Math.pow(isentropicT, g / (g - 1));
    const isentropicRho = Math.pow(isentropicT, 1 / (g - 1));

    // Normal shock valid for M >= 1
    const m2Sq =
      M >= 1
        ? ((g - 1) * M * M + 2) / (2 * g * M * M - (g - 1))
        : M * M;
    const m2 = Math.sqrt(Math.max(0.01, m2Sq));
    const p2p1 = M >= 1 ? 1 + ((2 * g) / (g + 1)) * (M * M - 1) : 1;
    const t2t1 =
      M >= 1
        ? (p2p1 * ((g - 1) * M * M + 2)) / ((g + 1) * M * M)
        : 1;

    // Thin airfoil lift + Prandtl-Glauert / Ackeret supersonic estimate
    const alphaRad = (aoaDeg * Math.PI) / 180;
    const cl =
      M < 0.85
        ? (2 * Math.PI * alphaRad) / Math.sqrt(1 - M * M)
        : M > 1.15
          ? (4 * alphaRad) / Math.sqrt(M * M - 1)
          : 2 * Math.PI * alphaRad * 1.4;
    const cd = 0.018 + 0.055 * cl * cl + (M > 1 ? 0.04 * (M - 1) : 0);

    return { isentropicT, isentropicP, isentropicRho, m2, p2p1, t2t1, cl, cd };
  }, [mach, gamma, aoaDeg]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Aerospace &amp; Astrodynamics Workbench
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Hohmann orbital transfers · Tsiolkovsky staging &amp; TWR · Isentropic &amp; supersonic shock aerodynamics
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'hohmann', label: 'Hohmann Orbit Transfer' },
            { id: 'rocket', label: 'Rocket Δv & Staging' },
            { id: 'supersonic', label: 'Supersonic & Shock Lab' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as AeroTool)}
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

      {tool === 'hohmann' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="grid grid-cols-3 gap-1.5">
              {(Object.keys(BODIES) as Array<keyof typeof BODIES>).map((k) => (
                <button
                  key={k}
                  onClick={() => setBodyKey(k)}
                  className={`py-2 text-xs font-medium rounded border ${
                    bodyKey === k
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-500'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500'
                  }`}
                >
                  {BODIES[k].name}
                </button>
              ))}
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-300">Parking Orbit Altitude (h₁)</span>
                <span className="font-mono text-cyan-500">{alt1Km} km</span>
              </div>
              <input type="range" min={150} max={10000} step={50} value={alt1Km} onChange={(e) => setAlt1Km(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-300">Target Orbit Altitude (h₂)</span>
                <span className="font-mono text-amber-500">{alt2Km} km</span>
              </div>
              <input type="range" min={200} max={42000} step={100} value={alt2Km} onChange={(e) => setAlt2Km(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 font-mono text-xs">
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">Injection Burn Δv₁</div>
                <div className="text-lg font-semibold text-cyan-500 mt-0.5">{orbit.dv1.toFixed(3)} km/s</div>
              </div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">Circularize Burn Δv₂</div>
                <div className="text-lg font-semibold text-amber-500 mt-0.5">{orbit.dv2.toFixed(3)} km/s</div>
              </div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">Total Transfer Δv</div>
                <div className="text-lg font-semibold text-emerald-500 mt-0.5">{orbit.totalDv.toFixed(3)} km/s</div>
              </div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">Transfer Time (TOF)</div>
                <div className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{(orbit.tTransMin / 60).toFixed(2)} hr</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="flex justify-between text-xs mb-3">
              <span className="font-medium text-slate-700 dark:text-slate-200">Hohmann Transfer Ellipse Geometry</span>
              <span className="font-mono text-slate-400">v₁ = {orbit.v1Circ.toFixed(2)} km/s → v₂ = {orbit.v2Circ.toFixed(2)} km/s</span>
            </div>
            <svg viewBox="0 0 400 320" className="w-full h-[320px] bg-[#07090E] rounded border border-slate-800">
              {(() => {
                const maxR = Math.max(orbit.r1, orbit.r2);
                const scale = 135 / maxR;
                const cx = 200, cy = 160;
                const rPlanet = Math.max(6, orbit.body.radiusKm * scale);
                const r1Px = orbit.r1 * scale;
                const r2Px = orbit.r2 * scale;
                const aPx = (r1Px + r2Px) / 2;
                const cPx = Math.abs(r2Px - r1Px) / 2;
                const bPx = Math.sqrt(Math.max(1, aPx * aPx - cPx * cPx));
                const ellCenterX = orbit.r2 >= orbit.r1 ? cx - cPx : cx + cPx;
                return (
                  <g>
                    <circle cx={cx} cy={cy} r={r2Px} fill="none" stroke="#F59E0B" strokeDasharray="4 4" strokeWidth="1.4" />
                    <circle cx={cx} cy={cy} r={r1Px} fill="none" stroke="#06B6D4" strokeWidth="1.5" />
                    <ellipse cx={ellCenterX} cy={cy} rx={aPx} ry={bPx} fill="none" stroke="#10B981" strokeWidth="2" />
                    <circle cx={cx} cy={cy} r={rPlanet} fill="#0EA5E9" opacity="0.85" />
                    <circle cx={cx + r1Px} cy={cy} r="4" fill="#06B6D4" />
                    <circle cx={cx - r2Px} cy={cy} r="4" fill="#F59E0B" />
                    <text x={cx + r1Px + 6} y={cy - 6} className="fill-cyan-400 text-[10px] font-mono">Burn 1</text>
                    <text x={cx - r2Px - 42} y={cy - 6} className="fill-amber-400 text-[10px] font-mono">Burn 2</text>
                  </g>
                );
              })()}
            </svg>
          </div>
        </div>
      )}

      {tool === 'rocket' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Tsiolkovsky Ideal Rocket Equation Parameters
            </h2>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Specific Impulse I_sp (s)</label>
                <input type="number" value={ispSec} onChange={(e) => setIspSec(Math.max(10, Number(e.target.value)))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100" />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Engine Thrust (kN)</label>
                <input type="number" value={thrustKn} onChange={(e) => setThrustKn(Math.max(1, Number(e.target.value)))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100" />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Structural Dry Mass (kg)</label>
                <input type="number" value={dryMassKg} onChange={(e) => setDryMassKg(Math.max(100, Number(e.target.value)))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100" />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Propellant Mass (kg)</label>
                <input type="number" value={propMassKg} onChange={(e) => setPropMassKg(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100" />
              </div>
              <div className="col-span-2">
                <label className="block text-slate-500 mb-1">Payload Mass (kg)</label>
                <input type="number" value={payloadKg} onChange={(e) => setPayloadKg(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100" />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4 font-mono">
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Stage Δv = I_sp · g₀ · ln(m₀/m_f)</div>
              <div className="text-3xl font-semibold text-cyan-500 mt-1">{rocket.deltaV.toFixed(0)} <span className="text-xs text-slate-400">m/s</span></div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Liftoff Thrust-to-Weight (TWR)</div>
              <div className={`text-3xl font-semibold mt-1 ${rocket.twr >= 1 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {rocket.twr.toFixed(2)}
              </div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Effective Exhaust Velocity vₑ</div>
              <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">{rocket.ve.toFixed(0)} <span className="text-xs text-slate-400">m/s</span></div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Mass Ratio &amp; Burn Duration</div>
              <div className="text-2xl font-semibold text-amber-500 mt-1">{rocket.massRatio.toFixed(2)}× <span className="text-xs text-slate-400">· {rocket.burnTimeSec.toFixed(1)}s</span></div>
            </div>
          </div>
        </div>
      )}

      {tool === 'supersonic' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-300">Freestream Mach Number (M₁)</span>
                <span className="font-mono text-cyan-500">M = {mach.toFixed(2)}</span>
              </div>
              <input type="range" min={0.1} max={6.0} step={0.05} value={mach} onChange={(e) => setMach(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-300">Angle of Attack (α)</span>
                <span className="font-mono text-amber-500">{aoaDeg.toFixed(1)}°</span>
              </div>
              <input type="range" min={-12} max={15} step={0.5} value={aoaDeg} onChange={(e) => setAoaDeg(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-300">Specific Heat Ratio (γ)</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">{gamma.toFixed(2)}</span>
              </div>
              <input type="range" min={1.2} max={1.67} step={0.01} value={gamma} onChange={(e) => setGamma(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4 font-mono">
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-[11px] text-slate-500">Isentropic P/P₀</div>
              <div className="text-xl font-semibold text-cyan-500 mt-1">{aero.isentropicP.toFixed(4)}</div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-[11px] text-slate-500">Isentropic T/T₀</div>
              <div className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">{aero.isentropicT.toFixed(4)}</div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-[11px] text-slate-500">Post-Shock Mach M₂</div>
              <div className="text-xl font-semibold text-amber-500 mt-1">{mach >= 1 ? aero.m2.toFixed(4) : 'Subsonic'}</div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-[11px] text-slate-500">Shock Pressure P₂/P₁</div>
              <div className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">{aero.p2p1.toFixed(3)}×</div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-[11px] text-slate-500">Airfoil Lift C_L</div>
              <div className="text-xl font-semibold text-emerald-500 mt-1">{aero.cl.toFixed(3)}</div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-[11px] text-slate-500">L/D Efficiency Ratio</div>
              <div className="text-xl font-semibold text-cyan-500 mt-1">{(aero.cl / Math.max(0.001, aero.cd)).toFixed(2)}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
