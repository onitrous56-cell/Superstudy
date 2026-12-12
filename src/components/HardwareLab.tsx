import { useMemo, useState } from 'react';

type HWTool = 'pipeline' | 'microstrip' | 'timing';

const PRESET_PROGRAMS: Record<string, string[]> = {
  'Load-Use Hazard': [
    'LW x1, 0(x2)',
    'ADD x3, x1, x4',
    'SUB x5, x3, x6',
    'OR x7, x5, x8',
  ],
  'ALU Chain': [
    'ADD x1, x2, x3',
    'SUB x4, x1, x5',
    'AND x6, x4, x1',
    'XOR x7, x6, x2',
  ],
  'Independent': [
    'ADD x1, x2, x3',
    'SUB x4, x5, x6',
    'LW x7, 4(x8)',
    'OR x9, x10, x11',
  ],
};

function parseInst(inst: string) {
  const parts = inst.replace(/,/g, ' ').trim().split(/\s+/);
  const op = parts[0]?.toUpperCase() || '';
  const rd = parts[1] || '';
  let rs1 = parts[2] || '';
  const rs2 = parts[3] || '';
  const memMatch = rs1.match(/\(([^)]+)\)/);
  if (memMatch) rs1 = memMatch[1];
  return { raw: inst, op, rd, rs1, rs2 };
}

export default function HardwareLab() {
  const [tool, setTool] = useState<HWTool>('pipeline');

  // --- 1. 5-Stage CPU Pipeline ---
  const [progKey, setProgKey] = useState<string>('Load-Use Hazard');
  const [forwarding, setForwarding] = useState(true);

  const pipeline = useMemo(() => {
    const insts = PRESET_PROGRAMS[progKey].map(parseInst);
    const stages = ['IF', 'ID', 'EX', 'MEM', 'WB'];
    const rows: Array<{ inst: string; startCycle: number; stalls: number; hazardNote: string }> = [];
    let curStart = 0;

    for (let i = 0; i < insts.length; i++) {
      let stalls = 0;
      let hazardNote = 'Clear';
      if (i > 0) {
        const prev = insts[i - 1];
        const cur = insts[i];
        const dep = prev.rd && (prev.rd === cur.rs1 || prev.rd === cur.rs2);
        if (dep) {
          if (forwarding) {
            if (prev.op === 'LW') {
              stalls = 1;
              hazardNote = `Load-use RAW (${prev.rd}) → 1 bubble`;
            } else {
              hazardNote = `RAW (${prev.rd}) → EX-EX forwarded`;
            }
          } else {
            stalls = 2;
            hazardNote = `RAW (${prev.rd}) → 2 stall cycles`;
          }
        }
      }
      curStart += 1 + stalls;
      rows.push({
        inst: insts[i].raw,
        startCycle: i === 0 ? 0 : curStart - 1,
        stalls,
        hazardNote,
      });
      if (i === 0) curStart = 1;
    }

    const totalCycles = (rows[rows.length - 1]?.startCycle ?? 0) + 5;
    const cpi = totalCycles / insts.length;
    return { rows, stages, totalCycles, cpi };
  }, [progKey, forwarding]);

  // --- 2. PCB Microstrip Impedance (IPC-2141) ---
  const [traceWidthMil, setTraceWidthMil] = useState(10);
  const [dielectricHMil, setDielectricHMil] = useState(6);
  const [copperOz, setCopperOz] = useState(1.0);
  const [er, setEr] = useState(4.3); // FR-4

  const microstrip = useMemo(() => {
    const tMil = copperOz * 1.378;
    const wEff = traceWidthMil;
    // IPC-2141A microstrip characteristic impedance
    const ratio = (5.98 * dielectricHMil) / (0.8 * wEff + tMil);
    const z0 = (87 / Math.sqrt(er + 1.41)) * Math.log(Math.max(1.05, ratio));
    const erEff = (er + 1) / 2 + ((er - 1) / 2) * (1 / Math.sqrt(1 + 12 * (dielectricHMil / wEff)));
    const delayPsPerIn = 84.72 * Math.sqrt(erEff);
    return { z0, erEff, delayPsPerIn, tMil };
  }, [traceWidthMil, dielectricHMil, copperOz, er]);

  // --- 3. Setup/Hold Timing Slack ---
  const [tClkNs, setTClkNs] = useState(4.0);
  const [tCqNs, setTCqNs] = useState(0.45);
  const [tLogicNs, setTLogicNs] = useState(2.6);
  const [tSetupNs, setTSetupNs] = useState(0.35);
  const [tHoldNs, setTHoldNs] = useState(0.2);
  const [tSkewNs, setTSkewNs] = useState(0.15);

  const timing = useMemo(() => {
    const setupSlack = tClkNs + tSkewNs - (tCqNs + tLogicNs + tSetupNs);
    const holdSlack = tCqNs + tLogicNs * 0.4 - (tHoldNs + tSkewNs);
    const tMin = Math.max(0.2, tCqNs + tLogicNs + tSetupNs - tSkewNs);
    const fMaxMhz = 1000 / tMin;
    return { setupSlack, holdSlack, fMaxMhz };
  }, [tClkNs, tCqNs, tLogicNs, tSetupNs, tHoldNs, tSkewNs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Hardware &amp; Computer Architecture Lab
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            5-stage RISC-V pipeline hazard analyzer · PCB microstrip impedance Z₀ · Setup/hold timing slack
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'pipeline', label: 'CPU Pipeline & Hazards' },
            { id: 'microstrip', label: 'PCB Microstrip Z₀' },
            { id: 'timing', label: 'Setup / Hold Timing' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as HWTool)}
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

      {tool === 'pipeline' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
            <div className="flex flex-wrap gap-2">
              {Object.keys(PRESET_PROGRAMS).map((k) => (
                <button
                  key={k}
                  onClick={() => setProgKey(k)}
                  className={`px-3 py-1.5 text-xs font-medium rounded border ${
                    progKey === k
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-500'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={forwarding} onChange={(e) => setForwarding(e.target.checked)} className="accent-cyan-500" />
              Enable EX/MEM Data Forwarding
            </label>
          </div>

          <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 overflow-x-auto">
            <table className="w-full text-xs font-mono border-collapse">
              <thead>
                <tr className="text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2 pr-4 text-left">Instruction</th>
                  {Array.from({ length: pipeline.totalCycles }, (_, c) => (
                    <th key={c} className="p-2 text-center">C{c + 1}</th>
                  ))}
                  <th className="py-2 pl-4 text-left">Dependency Analysis</th>
                </tr>
              </thead>
              <tbody>
                {pipeline.rows.map((row, idx) => (
                  <tr key={idx} className="border-b border-slate-100 dark:border-slate-800/60">
                    <td className="py-2.5 pr-4 text-slate-900 dark:text-slate-100 whitespace-nowrap">{row.inst}</td>
                    {Array.from({ length: pipeline.totalCycles }, (_, c) => {
                      const stageIdx = c - row.startCycle;
                      const isStall = row.stalls > 0 && c >= row.startCycle - row.stalls && c < row.startCycle;
                      const stageName = stageIdx >= 0 && stageIdx < 5 ? pipeline.stages[stageIdx] : isStall ? 'STL' : '';
                      return (
                        <td key={c} className="p-1 text-center">
                          {stageName && (
                            <span
                              className={`inline-block w-9 py-1 rounded text-[11px] font-semibold ${
                                stageName === 'STL'
                                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                                  : 'bg-cyan-500/15 text-cyan-500 border border-cyan-500/30'
                              }`}
                            >
                              {stageName}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="py-2.5 pl-4 text-amber-500 whitespace-nowrap">{row.hazardNote}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 flex gap-6 text-xs font-mono text-slate-400">
              <span>Total Cycles: <strong className="text-cyan-500">{pipeline.totalCycles}</strong></span>
              <span>Effective CPI: <strong className="text-amber-500">{pipeline.cpi.toFixed(2)}</strong></span>
            </div>
          </div>
        </div>
      )}

      {tool === 'microstrip' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4 text-xs">
            <div><div className="flex justify-between mb-1"><span>Trace Width (W)</span><span className="font-mono text-cyan-500">{traceWidthMil} mil</span></div><input type="range" min={3} max={40} step={0.5} value={traceWidthMil} onChange={(e) => setTraceWidthMil(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Dielectric Height (H)</span><span className="font-mono text-amber-500">{dielectricHMil} mil</span></div><input type="range" min={2} max={30} step={0.5} value={dielectricHMil} onChange={(e) => setDielectricHMil(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Dielectric Constant (ε_r)</span><span className="font-mono">{er.toFixed(1)}</span></div><input type="range" min={2.2} max={10.0} step={0.1} value={er} onChange={(e) => setEr(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Copper Weight</span><span className="font-mono">{copperOz} oz ({microstrip.tMil.toFixed(2)} mil)</span></div><input type="range" min={0.5} max={3.0} step={0.5} value={copperOz} onChange={(e) => setCopperOz(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Characteristic Impedance Z₀</div>
              <div className="text-3xl font-semibold text-cyan-500 mt-1">{microstrip.z0.toFixed(2)} <span className="text-xs text-slate-400">Ω</span></div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Propagation Delay</div>
              <div className="text-3xl font-semibold text-amber-500 mt-1">{microstrip.delayPsPerIn.toFixed(1)} <span className="text-xs text-slate-400">ps/in</span></div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Effective ε_eff</div>
              <div className="text-3xl font-semibold text-slate-900 dark:text-slate-100 mt-1">{microstrip.erEff.toFixed(2)}</div>
            </div>
          </div>
        </div>
      )}

      {tool === 'timing' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 grid grid-cols-2 gap-4 text-xs">
            <div><label className="text-slate-500 block mb-1">Clock Period T_clk (ns)</label><input type="number" step="0.1" value={tClkNs} onChange={(e) => setTClkNs(Number(e.target.value))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
            <div><label className="text-slate-500 block mb-1">Clock-to-Q t_cq (ns)</label><input type="number" step="0.05" value={tCqNs} onChange={(e) => setTCqNs(Number(e.target.value))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
            <div><label className="text-slate-500 block mb-1">Combinational t_pd (ns)</label><input type="number" step="0.1" value={tLogicNs} onChange={(e) => setTLogicNs(Number(e.target.value))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
            <div><label className="text-slate-500 block mb-1">Flip-Flop Setup t_su (ns)</label><input type="number" step="0.05" value={tSetupNs} onChange={(e) => setTSetupNs(Number(e.target.value))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
            <div><label className="text-slate-500 block mb-1">Flip-Flop Hold t_h (ns)</label><input type="number" step="0.05" value={tHoldNs} onChange={(e) => setTHoldNs(Number(e.target.value))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
            <div><label className="text-slate-500 block mb-1">Clock Skew (ns)</label><input type="number" step="0.05" value={tSkewNs} onChange={(e) => setTSkewNs(Number(e.target.value))} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Setup Slack</div>
              <div className={`text-2xl font-semibold mt-1 ${timing.setupSlack >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {timing.setupSlack >= 0 ? '+' : ''}{timing.setupSlack.toFixed(2)} ns
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">{timing.setupSlack >= 0 ? '● MET' : '✖ VIOLATION'}</div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Hold Slack</div>
              <div className={`text-2xl font-semibold mt-1 ${timing.holdSlack >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {timing.holdSlack >= 0 ? '+' : ''}{timing.holdSlack.toFixed(2)} ns
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">{timing.holdSlack >= 0 ? '● MET' : '✖ VIOLATION'}</div>
            </div>
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-[11px] text-slate-500">Max Clock F_max</div>
              <div className="text-2xl font-semibold text-cyan-500 mt-1">{timing.fMaxMhz.toFixed(1)} MHz</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
