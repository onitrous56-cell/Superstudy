import { useMemo, useState } from 'react';

export default function ControlLab() {
  const [kp, setKp] = useState(2.2);
  const [ki, setKi] = useState(1.1);
  const [kd, setKd] = useState(0.6);
  const [wn, setWn] = useState(2.5);
  const [zetaPlant, setZetaPlant] = useState(0.35);

  // Simulate closed-loop unit step response of 2nd-order plant:
  // Plant: y'' + 2*zeta*wn*y' + wn^2*y = wn^2 * u
  // PID: u = kp*e + ki*integral(e) + kd*de/dt (derivative on measurement -kd*y')
  const sim = useMemo(() => {
    const dt = 0.02;
    const tMax = 10;
    const steps = Math.round(tMax / dt);
    let y = 0, yd = 0, intE = 0;
    const pts: Array<{ t: number; y: number }> = [];
    let peak = 0;
    let riseStart = -1, riseEnd = -1;

    for (let i = 0; i <= steps; i++) {
      const t = i * dt;
      pts.push({ t, y });
      if (y > peak) peak = y;
      if (riseStart < 0 && y >= 0.1) riseStart = t;
      if (riseEnd < 0 && y >= 0.9) riseEnd = t;

      const e = 1.0 - y;
      intE += e * dt;
      const u = kp * e + ki * intE - kd * yd;
      const ydd = wn * wn * u - 2 * zetaPlant * wn * yd - wn * wn * y;

      // Semi-implicit Euler + clamping for numerical safety
      yd += ydd * dt;
      y += yd * dt;
      if (Math.abs(y) > 8) break;
    }

    const finalY = pts[pts.length - 1]?.y ?? 0;
    let settleTime = tMax;
    for (let i = pts.length - 1; i >= 0; i--) {
      if (Math.abs(pts[i].y - 1.0) > 0.02) {
        settleTime = pts[Math.min(pts.length - 1, i + 1)].t;
        break;
      }
    }

    const overshootPct = Math.max(0, (peak - 1.0) * 100);
    const riseTime = riseStart >= 0 && riseEnd >= 0 ? riseEnd - riseStart : NaN;
    const ssError = Math.abs(1.0 - finalY);
    return { pts, overshootPct, riseTime, settleTime, ssError };
  }, [kp, ki, kd, wn, zetaPlant]);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Control Systems &amp; PID Feedback Lab
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Closed-loop PID controller tuning · Second-order plant step response · Transient &amp; steady-state metrics
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 text-xs">
          <div><div className="flex justify-between mb-1"><span>Proportional Gain (Kₚ)</span><span className="font-mono text-cyan-500">{kp.toFixed(2)}</span></div><input type="range" min={0} max={8} step={0.1} value={kp} onChange={(e) => setKp(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
          <div><div className="flex justify-between mb-1"><span>Integral Gain (Kᵢ)</span><span className="font-mono text-amber-500">{ki.toFixed(2)}</span></div><input type="range" min={0} max={5} step={0.1} value={ki} onChange={(e) => setKi(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
          <div><div className="flex justify-between mb-1"><span>Derivative Gain (K_d)</span><span className="font-mono text-emerald-500">{kd.toFixed(2)}</span></div><input type="range" min={0} max={3} step={0.05} value={kd} onChange={(e) => setKd(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div><div className="flex justify-between mb-1"><span>Plant Natural Freq (ωₙ)</span><span className="font-mono">{wn.toFixed(1)} rad/s</span></div><input type="range" min={0.5} max={6} step={0.1} value={wn} onChange={(e) => setWn(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Plant Damping (ζ)</span><span className="font-mono">{zetaPlant.toFixed(2)}</span></div><input type="range" min={0.05} max={1.5} step={0.05} value={zetaPlant} onChange={(e) => setZetaPlant(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="flex justify-between text-xs mb-2">
              <span className="font-medium text-slate-700 dark:text-slate-200">Unit Step Response y(t) — Target Setpoint = 1.0</span>
              <span className="font-mono text-slate-400">0s – 10s horizon</span>
            </div>
            <svg viewBox="0 0 560 270" className="w-full h-[270px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
              <line x1="35" y1="230" x2="535" y2="230" stroke="currentColor" className="text-slate-400/30" />
              {/* Setpoint y = 1.0 */}
              <line x1="35" y1="115" x2="535" y2="115" stroke="#F59E0B" strokeDasharray="4 4" strokeWidth="1.3" />
              <text x="530" y="109" textAnchor="end" className="fill-amber-400 text-[10px] font-mono">Setpoint 1.0</text>
              <path
                d={sim.pts
                  .map((p, i) => {
                    const sx = 35 + (p.t / 10) * 500;
                    const sy = 230 - Math.max(-0.3, Math.min(1.85, p.y)) * 115;
                    return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
                  })
                  .join(' ')}
                fill="none"
                stroke="#06B6D4"
                strokeWidth="2.2"
              />
            </svg>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono">
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-[11px] text-slate-500">Overshoot</div>
              <div className="text-xl font-semibold text-amber-500 mt-1">{sim.overshootPct.toFixed(1)}%</div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-[11px] text-slate-500">Rise Time (10–90%)</div>
              <div className="text-xl font-semibold text-cyan-500 mt-1">{Number.isNaN(sim.riseTime) ? '—' : `${sim.riseTime.toFixed(2)} s`}</div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-[11px] text-slate-500">2% Settling Time</div>
              <div className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">{sim.settleTime.toFixed(2)} s</div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-[11px] text-slate-500">Steady-State Error</div>
              <div className="text-xl font-semibold text-emerald-500 mt-1">{sim.ssError.toFixed(4)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
