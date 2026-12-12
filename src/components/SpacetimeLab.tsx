import { useMemo, useState } from 'react';
import { Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import SpacetimeWell3D, { SpacetimeMode } from './SpacetimeWell3D';

type RelativityTool = 'curvature' | 'minkowski';

export default function SpacetimeLab({ isDark = true }: { isDark?: boolean }) {
  const [tool, setTool] = useState<RelativityTool>('curvature');

  // --- 1. 3D Spacetime Curvature & Geodesics ---
  const [mode, setMode] = useState<SpacetimeMode>('schwarzschild');
  const [massSolar, setMassSolar] = useState(4.5);
  const [impactParam, setImpactParam] = useState(3.6);
  const [initialVel, setInitialVel] = useState(0.54);
  const [isPlaying, setIsPlaying] = useState(true);
  const [launchSignal, setLaunchSignal] = useState(0);
  const [clearSignal, setClearSignal] = useState(0);
  const [resetCamSignal, setResetCamSignal] = useState(0);
  const [telemetry, setTelemetry] = useState({
    activeCount: 1,
    capturedCount: 0,
    minR: 3.6,
    timeDilation: 0.88,
  });

  const rsKm = massSolar * 2.95325;
  const deflectionArcsec = (1.75 * massSolar) / Math.max(0.5, impactParam * 0.25);

  // --- 2. Minkowski Spacetime Diagram ---
  const [beta, setBeta] = useState(0.55); // v / c
  const [eventX, setEventX] = useState(4.0);
  const [eventCt, setEventCt] = useState(5.0);

  const lorentz = useMemo(() => {
    const b = Math.max(-0.96, Math.min(0.96, beta));
    const gamma = 1 / Math.sqrt(1 - b * b);
    const xPrime = gamma * (eventX - b * eventCt);
    const ctPrime = gamma * (eventCt - b * eventX);
    const s2 = eventCt * eventCt - eventX * eventX;
    const intervalType =
      Math.abs(s2) < 0.05 ? 'Lightlike (Null)' : s2 > 0 ? 'Timelike (Causal)' : 'Spacelike (Acausal)';
    const doppler = Math.sqrt((1 - b) / (1 + b));
    return { b, gamma, xPrime, ctPrime, s2, intervalType, doppler };
  }, [beta, eventX, eventCt]);

  // SVG Minkowski coordinate helper (range -10..10 mapped to 400x400)
  const mapMink = (x: number, ct: number) => ({
    sx: 200 + x * 18,
    sy: 200 - ct * 18,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Spacetime &amp; Relativity Observatory
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Schwarzschild metric curvature · Gravitational waves &amp; lensing · Minkowski Lorentz frames
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'curvature', label: '3D Spacetime Curvature' },
            { id: 'minkowski', label: 'Minkowski Lorentz Lab' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as RelativityTool)}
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

      {tool === 'curvature' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-5 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Metric &amp; Curvature Mode
              </label>
              <div className="grid grid-cols-1 gap-1.5">
                {(
                  [
                    ['schwarzschild', 'Schwarzschild Well & Orbit Precession'],
                    ['lensing', 'Photon Sphere & Gravitational Lensing'],
                    ['binary', 'Binary Inspiral & Gravitational Waves'],
                  ] as [SpacetimeMode, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => setMode(id)}
                    className={`px-3 py-2 text-xs font-medium rounded border text-left transition-colors ${
                      mode === id
                        ? 'border-cyan-500 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-300">Central Mass (M)</span>
                  <span className="font-mono text-cyan-600 dark:text-cyan-400">{massSolar.toFixed(1)} M☉</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={10.0}
                  step={0.5}
                  value={massSolar}
                  onChange={(e) => setMassSolar(Number(e.target.value))}
                  className="w-full bg-slate-200 dark:bg-slate-800"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-300">Impact Parameter (b)</span>
                  <span className="font-mono text-amber-600 dark:text-amber-400">{impactParam.toFixed(2)} r₀</span>
                </div>
                <input
                  type="range"
                  min={1.2}
                  max={7.5}
                  step={0.1}
                  value={impactParam}
                  onChange={(e) => setImpactParam(Number(e.target.value))}
                  className="w-full bg-slate-200 dark:bg-slate-800"
                />
              </div>

              {mode !== 'lensing' && (
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-600 dark:text-slate-300">Launch Speed (v / c)</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">{initialVel.toFixed(2)} c</span>
                  </div>
                  <input
                    type="range"
                    min={0.22}
                    max={0.88}
                    step={0.02}
                    value={initialVel}
                    onChange={(e) => setInitialVel(Number(e.target.value))}
                    className="w-full bg-slate-200 dark:bg-slate-800"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setLaunchSignal((s) => s + 1)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-cyan-600 hover:bg-cyan-500 text-white transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Launch {mode === 'lensing' ? 'Photon' : 'Body'}
              </button>
              <button
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pause' : 'Run'}
              </button>
              <button
                onClick={() => setClearSignal((s) => s + 1)}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                title="Clear trajectories"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setResetCamSignal((s) => s + 1)}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                title="Reset camera"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-500 dark:text-slate-400">
              <div>Metric: ds² = −(1−rₛ/r)c²dt² + (1−rₛ/r)⁻¹dr² + r²dΩ²</div>
              <div>Flamm Embedding: z(r) = 2√(rₛ(r − rₛ))</div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="h-[460px]">
              <SpacetimeWell3D
                mode={mode}
                massSolar={massSolar}
                impactParam={impactParam}
                initialVelocity={initialVel}
                isPlaying={isPlaying}
                launchSignal={launchSignal}
                clearSignal={clearSignal}
                resetCamSignal={resetCamSignal}
                isDark={isDark}
                onTelemetry={setTelemetry}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Schwarzschild Radius (rₛ)</div>
                <div className="text-2xl font-mono font-semibold text-cyan-600 dark:text-cyan-400 mt-1">
                  {rsKm.toFixed(2)}
                  <span className="text-xs text-slate-400 ml-1">km</span>
                </div>
              </div>
              <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Time Dilation dτ/dt</div>
                <div className="text-2xl font-mono font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  {telemetry.timeDilation.toFixed(4)}
                  <span className="text-xs text-slate-400 ml-1">at r_min</span>
                </div>
              </div>
              <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Einstein Lensing Δφ</div>
                <div className="text-2xl font-mono font-semibold text-amber-600 dark:text-amber-400 mt-1">
                  {deflectionArcsec.toFixed(2)}
                  <span className="text-xs text-slate-400 ml-1">arcsec</span>
                </div>
              </div>
              <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Geodesics Active / Captured</div>
                <div className="text-2xl font-mono font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  {telemetry.activeCount} / {telemetry.capturedCount}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tool === 'minkowski' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-5 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-600 dark:text-slate-300">Relative Frame Velocity (β = v/c)</span>
                <span className="font-mono text-cyan-600 dark:text-cyan-400">{beta.toFixed(2)} c</span>
              </div>
              <input
                type="range"
                min={-0.95}
                max={0.95}
                step={0.01}
                value={beta}
                onChange={(e) => setBeta(Number(e.target.value))}
                className="w-full bg-slate-200 dark:bg-slate-800"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-600 dark:text-slate-300">Event Position (x)</span>
                <span className="font-mono text-amber-600 dark:text-amber-400">{eventX.toFixed(2)} ls</span>
              </div>
              <input
                type="range"
                min={-8}
                max={8}
                step={0.2}
                value={eventX}
                onChange={(e) => setEventX(Number(e.target.value))}
                className="w-full bg-slate-200 dark:bg-slate-800"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-600 dark:text-slate-300">Event Time (ct)</span>
                <span className="font-mono text-amber-600 dark:text-amber-400">{eventCt.toFixed(2)} ls</span>
              </div>
              <input
                type="range"
                min={-8}
                max={8}
                step={0.2}
                value={eventCt}
                onChange={(e) => setEventCt(Number(e.target.value))}
                className="w-full bg-slate-200 dark:bg-slate-800"
              />
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Lorentz Factor (γ)</span>
                <span className="text-cyan-600 dark:text-cyan-400 font-semibold">{lorentz.gamma.toFixed(4)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transformed (x′, ct′)</span>
                <span className="text-slate-900 dark:text-slate-100">
                  ({lorentz.xPrime.toFixed(3)}, {lorentz.ctPrime.toFixed(3)}) ls
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Spacetime Interval s² = c²t² − x²</span>
                <span className="text-amber-600 dark:text-amber-400">{lorentz.s2.toFixed(3)} ls²</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Causal Classification</span>
                <span className="text-emerald-600 dark:text-emerald-400">{lorentz.intervalType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Relativistic Doppler (f_obs / f_src)</span>
                <span className="text-slate-900 dark:text-slate-100">{lorentz.doppler.toFixed(4)}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="flex items-center justify-between text-xs mb-3">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                Minkowski (1+1)D Spacetime Diagram — Click canvas to place event
              </span>
              <span className="font-mono text-slate-400">Light Cone: x = ±ct</span>
            </div>
            <svg
              viewBox="0 0 400 400"
              className="w-full max-h-[460px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800 cursor-crosshair"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const sx = ((e.clientX - rect.left) / rect.width) * 400;
                const sy = ((e.clientY - rect.top) / rect.height) * 400;
                setEventX(Number(((sx - 200) / 18).toFixed(1)));
                setEventCt(Number(((200 - sy) / 18).toFixed(1)));
              }}
            >
              {/* Grid lines */}
              {Array.from({ length: 19 }, (_, i) => i - 9).map((k) => (
                <g key={k}>
                  <line
                    x1={200 + k * 18}
                    y1={10}
                    x2={200 + k * 18}
                    y2={390}
                    stroke="currentColor"
                    className="text-slate-300/30 dark:text-slate-700/30"
                    strokeWidth="0.6"
                  />
                  <line
                    x1={10}
                    y1={200 - k * 18}
                    x2={390}
                    y2={200 - k * 18}
                    stroke="currentColor"
                    className="text-slate-300/30 dark:text-slate-700/30"
                    strokeWidth="0.6"
                  />
                </g>
              ))}

              {/* Light Cone */}
              <polygon points="200,200 10,10 390,10" fill="rgba(245, 158, 11, 0.08)" />
              <polygon points="200,200 10,390 390,390" fill="rgba(245, 158, 11, 0.05)" />
              <line x1="10" y1="390" x2="390" y2="10" stroke="#F59E0B" strokeDasharray="4 4" strokeWidth="1.3" />
              <line x1="10" y1="10" x2="390" y2="390" stroke="#F59E0B" strokeDasharray="4 4" strokeWidth="1.3" />

              {/* Stationary Axes (x, ct) */}
              <line x1="10" y1="200" x2="390" y2="200" stroke="#64748B" strokeWidth="1.4" />
              <line x1="200" y1="10" x2="200" y2="390" stroke="#64748B" strokeWidth="1.4" />
              <text x="380" y="194" className="fill-slate-400 text-[11px] font-mono">x</text>
              <text x="206" y="22" className="fill-slate-400 text-[11px] font-mono">ct</text>

              {/* Moving Frame Axes (x', ct') */}
              {(() => {
                const ctTop = mapMink(lorentz.b * 10, 10);
                const ctBot = mapMink(-lorentz.b * 10, -10);
                const xRight = mapMink(10, lorentz.b * 10);
                const xLeft = mapMink(-10, -lorentz.b * 10);
                const ev = mapMink(eventX, eventCt);
                return (
                  <g>
                    <line x1={ctBot.sx} y1={ctBot.sy} x2={ctTop.sx} y2={ctTop.sy} stroke="#06B6D4" strokeWidth="2" />
                    <line x1={xLeft.sx} y1={xLeft.sy} x2={xRight.sx} y2={xRight.sy} stroke="#06B6D4" strokeWidth="2" />
                    <text x={ctTop.sx + 5} y={ctTop.sy + 14} className="fill-cyan-400 text-[11px] font-mono">ct′</text>
                    <text x={xRight.sx - 18} y={xRight.sy - 6} className="fill-cyan-400 text-[11px] font-mono">x′</text>
                    <circle cx={ev.sx} cy={ev.sy} r="5.5" fill="#F59E0B" stroke="#07090E" strokeWidth="1.5" />
                  </g>
                );
              })()}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
