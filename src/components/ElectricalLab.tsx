import { useMemo, useState } from 'react';
import {
  CircuitTopology,
  KMapCell,
  analyzeCircuit,
  findClosestE24Divider,
  minimizeKMap,
} from '../utils/eeEngines';

type EETool = 'rlc' | 'kmap' | 'opamp';

// Gray code ordering for K-maps
const GRAY2 = ['00', '01', '11', '10'];
const GRAY1 = ['0', '1'];

export default function ElectricalLab() {
  const [tool, setTool] = useState<EETool>('rlc');

  // --- 1. RLC & Bode Analyzer ---
  const [topology, setTopology] = useState<CircuitTopology>('series-rlc');
  const [resOhm, setResOhm] = useState(47);
  const [indMh, setIndMh] = useState(22);
  const [capUf, setCapUf] = useState(4.7);
  const [vRms, setVRms] = useState(12);
  const [freqHz, setFreqHz] = useState(500);

  const metrics = useMemo(
    () => analyzeCircuit(topology, resOhm, indMh, capUf, vRms, freqHz),
    [topology, resOhm, indMh, capUf, vRms, freqHz],
  );

  // Bode sweep 10 Hz .. 20 kHz (log scale)
  const bodeData = useMemo(() => {
    const fMin = 10;
    const fMax = 20000;
    const pts: Array<{ f: number; magDb: number; phaseDeg: number }> = [];
    for (let i = 0; i <= 100; i++) {
      const f = fMin * Math.pow(fMax / fMin, i / 100);
      const m = analyzeCircuit(topology, resOhm, indMh, capUf, vRms, f);
      pts.push({ f, magDb: Math.max(-45, Math.min(20, m.hMagDb)), phaseDeg: m.hPhaseDeg });
    }
    return { fMin, fMax, pts };
  }, [topology, resOhm, indMh, capUf, vRms]);

  const mapLogF = (f: number) => {
    const t = Math.log10(Math.max(10, Math.min(20000, f)) / 10) / Math.log10(2000);
    return 44 + t * 440;
  };

  // --- 2. Karnaugh Map & Logic Minimizer ---
  const [numVars, setNumVars] = useState<2 | 3 | 4>(4);
  const [kTable, setKTable] = useState<KMapCell[]>(() => {
    // Default: Full Adder Carry-out / interesting 4-var pattern
    const arr: KMapCell[] = new Array(16).fill(0);
    [3, 5, 6, 7, 11, 13, 14, 15].forEach((i) => (arr[i] = 1));
    return arr;
  });

  const kResult = useMemo(() => minimizeKMap(numVars, kTable), [numVars, kTable]);

  const toggleKCell = (idx: number) => {
    setKTable((prev) => {
      const next = [...prev];
      next[idx] = ((next[idx] + 1) % 3) as KMapCell;
      return next;
    });
  };

  const rowBits = numVars === 2 ? GRAY1 : numVars === 3 ? GRAY1 : GRAY2;
  const colBits = numVars === 2 ? GRAY1 : GRAY2;
  const rowLabel = numVars === 2 ? 'A' : numVars === 3 ? 'A' : 'AB';
  const colLabel = numVars === 2 ? 'B' : numVars === 3 ? 'BC' : 'CD';

  // --- 3. Op-Amp & E24 Divider ---
  const [opMode, setOpMode] = useState<'inverting' | 'noninverting'>('noninverting');
  const [rfOhm, setRfOhm] = useState(47000);
  const [rInOhm, setRInOhm] = useState(10000);
  const [gbwMhz, setGbwMhz] = useState(10);
  const [vinDiv, setVinDiv] = useState(5.0);
  const [voutTarget, setVoutTarget] = useState(3.3);

  const opGain = opMode === 'inverting' ? -rfOhm / rInOhm : 1 + rfOhm / rInOhm;
  const opBwKhz = (gbwMhz * 1000) / Math.max(1, Math.abs(opGain));
  const e24Matches = useMemo(() => findClosestE24Divider(vinDiv, voutTarget), [vinDiv, voutTarget]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Electrical Engineering Workbench
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            AC Phasor &amp; Bode frequency analyzer · Quine-McCluskey K-Map synthesizer · Op-Amp &amp; E24 resistor solver
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'rlc', label: 'RLC & Bode Analyzer' },
            { id: 'kmap', label: 'K-Map & Logic Gates' },
            { id: 'opamp', label: 'Op-Amp & E24 Divider' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as EETool)}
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

      {/* TOOL 1: RLC & BODE */}
      {tool === 'rlc' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Circuit Topology
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['series-rlc', 'Series RLC'],
                    ['parallel-rlc', 'Parallel RLC'],
                    ['rc-lowpass', 'RC Low-Pass'],
                    ['rc-highpass', 'RC High-Pass'],
                  ] as [CircuitTopology, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => setTopology(id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded border text-left transition-colors ${
                      topology === id
                        ? 'border-cyan-500 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3.5">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-300">Resistance (R)</span>
                  <span className="font-mono text-cyan-600 dark:text-cyan-400">{resOhm} Ω</span>
                </div>
                <input type="range" min={5} max={500} step={1} value={resOhm} onChange={(e) => setResOhm(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" />
              </div>

              {!topology.startsWith('rc') && (
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Inductance (L)</span>
                    <span className="font-mono text-amber-600 dark:text-amber-400">{indMh} mH</span>
                  </div>
                  <input type="range" min={1} max={150} step={1} value={indMh} onChange={(e) => setIndMh(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" />
                </div>
              )}

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-300">Capacitance (C)</span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400">{capUf.toFixed(1)} µF</span>
                </div>
                <input type="range" min={0.2} max={50} step={0.2} value={capUf} onChange={(e) => setCapUf(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-300">Driving Frequency (f)</span>
                  <span className="font-mono text-slate-900 dark:text-slate-100">{freqHz} Hz</span>
                </div>
                <input type="range" min={10} max={5000} step={10} value={freqHz} onChange={(e) => setFreqHz(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-300">Source Amplitude (V_rms)</span>
                  <span className="font-mono text-slate-900 dark:text-slate-100">{vRms} V</span>
                </div>
                <input type="range" min={1} max={120} step={1} value={vRms} onChange={(e) => setVRms(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Resonant / Cutoff f₀</span>
                <span className="text-cyan-500 font-semibold">{metrics.f0Hz.toFixed(1)} Hz</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Quality Factor (Q) / BW</span>
                <span className="text-slate-900 dark:text-slate-100">{metrics.qFactor.toFixed(2)} · {metrics.bandwidthHz.toFixed(1)} Hz</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Impedance |Z| ∠ φ</span>
                <span className="text-amber-500">{metrics.zMag.toFixed(2)} Ω ∠ {metrics.zPhaseDeg.toFixed(1)}°</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Power (P / Q / PF)</span>
                <span className="text-slate-900 dark:text-slate-100">
                  {metrics.powerRealW.toFixed(2)}W · PF {metrics.powerFactor.toFixed(3)}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            {/* Bode Plot */}
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Bode Frequency Response (10 Hz – 20 kHz)
                </span>
                <div className="flex gap-4 font-mono text-[11px]">
                  <span className="text-cyan-500">― Magnitude (dB)</span>
                  <span className="text-amber-500">┄ Phase (deg)</span>
                </div>
              </div>
              <svg viewBox="0 0 510 230" className="w-full h-[220px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
                {[0, -15, -30, -45].map((db) => {
                  const y = 25 + ((10 - db) / 55) * 175;
                  return (
                    <g key={db}>
                      <line x1="44" y1={y} x2="484" y2={y} stroke="currentColor" className="text-slate-300/30 dark:text-slate-700/40" />
                      <text x="38" y={y + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">{db}dB</text>
                    </g>
                  );
                })}
                {[10, 100, 1000, 10000].map((f) => {
                  const x = mapLogF(f);
                  return (
                    <g key={f}>
                      <line x1={x} y1="20" x2={x} y2="200" stroke="currentColor" className="text-slate-300/30 dark:text-slate-700/40" />
                      <text x={x} y="216" textAnchor="middle" className="fill-slate-400 text-[9px] font-mono">
                        {f >= 1000 ? `${f / 1000}k` : f}Hz
                      </text>
                    </g>
                  );
                })}

                {/* Active f marker */}
                <line x1={mapLogF(freqHz)} y1="20" x2={mapLogF(freqHz)} y2="200" stroke="#10B981" strokeDasharray="3 3" strokeWidth="1.3" />

                {/* Phase curve */}
                <path
                  d={bodeData.pts
                    .map((p, i) => {
                      const x = mapLogF(p.f);
                      const y = 110 - (p.phaseDeg / 90) * 75;
                      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke="#F59E0B"
                  strokeDasharray="4 3"
                  strokeWidth="1.5"
                />

                {/* Magnitude curve */}
                <path
                  d={bodeData.pts
                    .map((p, i) => {
                      const x = mapLogF(p.f);
                      const y = 25 + ((10 - p.magDb) / 55) * 175;
                      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke="#06B6D4"
                  strokeWidth="2.2"
                />
              </svg>
            </div>

            {/* Oscilloscope + Phasor */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-medium text-slate-700 dark:text-slate-200">Time-Domain Scope (2 Cycles)</span>
                  <span className="font-mono text-[11px] text-slate-400">Cyan: vₛ(t) · Amber: i(t)</span>
                </div>
                <svg viewBox="0 0 320 160" className="w-full h-[150px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
                  <line x1="10" y1="80" x2="310" y2="80" stroke="currentColor" className="text-slate-400/30" />
                  <path
                    d={Array.from({ length: 81 }, (_, i) => {
                      const th = (i / 80) * 4 * Math.PI;
                      const x = 10 + (i / 80) * 300;
                      const y = 80 - Math.sin(th) * 58;
                      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                    }).join(' ')}
                    fill="none"
                    stroke="#06B6D4"
                    strokeWidth="2"
                  />
                  <path
                    d={Array.from({ length: 81 }, (_, i) => {
                      const th = (i / 80) * 4 * Math.PI - (metrics.zPhaseDeg * Math.PI) / 180;
                      const x = 10 + (i / 80) * 300;
                      const y = 80 - Math.sin(th) * 46;
                      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                    }).join(' ')}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2"
                  />
                </svg>
              </div>

              <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-medium text-slate-700 dark:text-slate-200">Phasor &amp; Node Voltages</span>
                  <span className="font-mono text-[11px] text-cyan-500">I_rms = {(metrics.iRms * 1000).toFixed(1)} mA</span>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-4 font-mono text-xs">
                  <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <div className="text-[10px] text-slate-500">V_R</div>
                    <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{metrics.vR.toFixed(2)} V</div>
                  </div>
                  <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <div className="text-[10px] text-slate-500">V_L</div>
                    <div className="text-base font-semibold text-amber-500 mt-0.5">{metrics.vL.toFixed(2)} V</div>
                  </div>
                  <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <div className="text-[10px] text-slate-500">V_C</div>
                    <div className="text-base font-semibold text-cyan-500 mt-0.5">{metrics.vC.toFixed(2)} V</div>
                  </div>
                </div>
                <div className="mt-3 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  H(jω) Gain: {metrics.hMagDb.toFixed(2)} dB · Phase: {metrics.hPhaseDeg.toFixed(1)}°
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOOL 2: K-MAP & LOGIC MINIMIZER */}
      {tool === 'kmap' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {([2, 3, 4] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setNumVars(v)}
                    className={`px-3 py-1.5 text-xs font-mono font-medium rounded border transition-colors ${
                      numVars === v
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {v} Vars
                  </button>
                ))}
              </div>
              <div className="flex gap-2 text-xs">
                <button
                  onClick={() => setKTable(new Array(16).fill(0))}
                  className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  All 0
                </button>
                <button
                  onClick={() => {
                    const a: KMapCell[] = new Array(16).fill(0);
                    [1, 2, 4, 7, 8, 11, 13, 14].forEach((i) => (a[i] = 1));
                    setNumVars(4);
                    setKTable(a);
                  }}
                  className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  XOR Preset
                </button>
              </div>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400">
              Click any cell in the Gray-coded Karnaugh Map to cycle <span className="font-mono text-slate-300">0 → 1 → X (don't care)</span>.
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse font-mono text-xs">
                <thead>
                  <tr>
                    <th className="p-2 text-left text-slate-400 border border-slate-200 dark:border-slate-800">
                      {rowLabel} \ {colLabel}
                    </th>
                    {colBits.map((cb) => (
                      <th key={cb} className="p-2 text-center text-cyan-500 border border-slate-200 dark:border-slate-800">
                        {cb}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rowBits.map((rb) => (
                    <tr key={rb}>
                      <th className="p-2 text-left text-amber-500 border border-slate-200 dark:border-slate-800">
                        {rb}
                      </th>
                      {colBits.map((cb) => {
                        const idx = parseInt(rb + cb, 2);
                        const val = kTable[idx];
                        return (
                          <td key={cb} className="p-1 border border-slate-200 dark:border-slate-800">
                            <button
                              onClick={() => toggleKCell(idx)}
                              className={`w-full py-3 rounded font-semibold transition-colors ${
                                val === 1
                                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                                  : val === 2
                                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                                    : 'bg-slate-100 dark:bg-slate-900 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800'
                              }`}
                            >
                              {val === 2 ? 'X' : val}
                              <span className="block text-[9px] text-slate-400 font-normal">m{idx}</span>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Quine-McCluskey Minimized Sum-of-Products (SOP)
              </div>
              <div className="mt-2 p-3.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#07090E] font-mono text-base font-semibold text-cyan-600 dark:text-cyan-400 break-all">
                F = {kResult.expression}
              </div>
              <div className="mt-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                Σm({kResult.minterms.join(', ') || '∅'})
                {kResult.dontCares.length > 0 ? ` + d(${kResult.dontCares.join(', ')})` : ''}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Two-Level Gate Realization ({kResult.terms.length} Product Terms)
              </div>
              <svg
                viewBox={`0 0 420 ${Math.max(180, kResult.terms.length * 46 + 40)}`}
                className="w-full bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800"
              >
                {kResult.terms.length === 0 || kResult.expression === '1' ? (
                  <text x="210" y="95" textAnchor="middle" className="fill-slate-400 text-xs font-mono">
                    Constant Output: {kResult.expression}
                  </text>
                ) : (
                  <g>
                    {kResult.terms.slice(0, 8).map((term, idx) => {
                      const y = 32 + idx * 42;
                      const outY = (Math.min(kResult.terms.length, 8) * 42) / 2 + 12;
                      return (
                        <g key={term.bits}>
                          <text x="14" y={y + 4} className="fill-amber-400 text-[10px] font-mono">
                            {term.expr}
                          </text>
                          <line x1="78" y1={y} x2="140" y2={y} stroke="#64748B" strokeWidth="1.4" />
                          {/* AND gate */}
                          <path
                            d={`M 140 ${y - 12} L 164 ${y - 12} A 12 12 0 0 1 164 ${y + 12} L 140 ${y + 12} Z`}
                            fill="#0F172A"
                            stroke="#06B6D4"
                            strokeWidth="1.6"
                          />
                          <line x1="176" y1={y} x2="290" y2={outY} stroke="#06B6D4" strokeWidth="1.3" />
                        </g>
                      );
                    })}
                    {/* Final OR Gate */}
                    {(() => {
                      const cy = (Math.min(kResult.terms.length, 8) * 42) / 2 + 12;
                      return (
                        <g>
                          <path
                            d={`M 285 ${cy - 22} Q 302 ${cy} 285 ${cy + 22} Q 320 ${cy + 22} 336 ${cy} Q 320 ${cy - 22} 285 ${cy - 22} Z`}
                            fill="#0F172A"
                            stroke="#F59E0B"
                            strokeWidth="1.8"
                          />
                          <line x1="336" y1={cy} x2="380" y2={cy} stroke="#F59E0B" strokeWidth="1.8" />
                          <text x="386" y={cy + 4} className="fill-cyan-400 text-xs font-mono font-semibold">F</text>
                        </g>
                      );
                    })()}
                  </g>
                )}
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* TOOL 3: OP-AMP & E24 RESISTOR DIVIDER */}
      {tool === 'opamp' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Op-Amp Gain &amp; Bandwidth Analyzer
              </h2>
              <div className="flex gap-1">
                {(['noninverting', 'inverting'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setOpMode(m)}
                    className={`px-2.5 py-1 text-xs rounded border ${
                      opMode === m
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    {m === 'noninverting' ? 'Non-Inverting' : 'Inverting'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">R_f (Ω)</label>
                <input
                  type="number"
                  value={rfOhm}
                  onChange={(e) => setRfOhm(Math.max(1, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">R_in (Ω)</label>
                <input
                  type="number"
                  value={rInOhm}
                  onChange={(e) => setRInOhm(Math.max(1, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">GBW f_T (MHz)</label>
                <input
                  type="number"
                  value={gbwMhz}
                  onChange={(e) => setGbwMhz(Math.max(0.1, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">Closed-Loop Gain (A_v)</div>
                <div className="text-xl font-mono font-semibold text-cyan-600 dark:text-cyan-400 mt-1">
                  {opGain.toFixed(2)} V/V
                </div>
                <div className="text-[11px] font-mono text-slate-400">
                  {(20 * Math.log10(Math.abs(opGain))).toFixed(2)} dB
                </div>
              </div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">−3dB Bandwidth (f_c)</div>
                <div className="text-xl font-mono font-semibold text-amber-600 dark:text-amber-400 mt-1">
                  {opBwKhz >= 1000 ? `${(opBwKhz / 1000).toFixed(2)} MHz` : `${opBwKhz.toFixed(1)} kHz`}
                </div>
                <div className="text-[11px] font-mono text-slate-400">f_c = GBW / |A_v|</div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              E24 Standard Resistor Voltage Divider Finder
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Input V_in (V)</label>
                <input
                  type="number"
                  step="0.1"
                  value={vinDiv}
                  onChange={(e) => setVinDiv(Math.max(0.1, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Target V_out (V)</label>
                <input
                  type="number"
                  step="0.1"
                  value={voutTarget}
                  onChange={(e) => setVoutTarget(Math.max(0.05, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-1.5 text-left">R1 (Top)</th>
                    <th className="py-1.5 text-left">R2 (GND)</th>
                    <th className="py-1.5 text-right">Actual V_out</th>
                    <th className="py-1.5 text-right">Error</th>
                  </tr>
                </thead>
                <tbody>
                  {e24Matches.map((m, idx) => (
                    <tr key={idx} className="border-b border-slate-100 dark:border-slate-800/60">
                      <td className="py-2 text-slate-900 dark:text-slate-100">{m.r1 >= 1000 ? `${m.r1 / 1000} kΩ` : `${m.r1} Ω`}</td>
                      <td className="py-2 text-slate-900 dark:text-slate-100">{m.r2 >= 1000 ? `${m.r2 / 1000} kΩ` : `${m.r2} Ω`}</td>
                      <td className="py-2 text-right text-cyan-500">{m.vout.toFixed(4)} V</td>
                      <td className="py-2 text-right text-emerald-500">{m.errorPct.toFixed(3)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
