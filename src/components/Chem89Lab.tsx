import { useMemo, useState } from 'react';

type Chem89Tool = 'atoms' | 'balancer' | 'density';

interface ElementInfo {
  z: number;
  sym: string;
  name: string;
  mass: number;
  shells: number[];
  family: string;
  col: number;
  row: number;
}

const ELEMENTS: ElementInfo[] = [
  { z: 1, sym: 'H', name: 'Hydrogen', mass: 1.008, shells: [1], family: 'Nonmetal', col: 1, row: 1 },
  { z: 2, sym: 'He', name: 'Helium', mass: 4.0026, shells: [2], family: 'Noble Gas', col: 18, row: 1 },
  { z: 3, sym: 'Li', name: 'Lithium', mass: 6.94, shells: [2, 1], family: 'Alkali Metal', col: 1, row: 2 },
  { z: 4, sym: 'Be', name: 'Beryllium', mass: 9.0122, shells: [2, 2], family: 'Alkaline Earth', col: 2, row: 2 },
  { z: 5, sym: 'B', name: 'Boron', mass: 10.81, shells: [2, 3], family: 'Metalloid', col: 13, row: 2 },
  { z: 6, sym: 'C', name: 'Carbon', mass: 12.011, shells: [2, 4], family: 'Nonmetal', col: 14, row: 2 },
  { z: 7, sym: 'N', name: 'Nitrogen', mass: 14.007, shells: [2, 5], family: 'Nonmetal', col: 15, row: 2 },
  { z: 8, sym: 'O', name: 'Oxygen', mass: 15.999, shells: [2, 6], family: 'Nonmetal', col: 16, row: 2 },
  { z: 9, sym: 'F', name: 'Fluorine', mass: 18.998, shells: [2, 7], family: 'Halogen', col: 17, row: 2 },
  { z: 10, sym: 'Ne', name: 'Neon', mass: 20.18, shells: [2, 8], family: 'Noble Gas', col: 18, row: 2 },
  { z: 11, sym: 'Na', name: 'Sodium', mass: 22.99, shells: [2, 8, 1], family: 'Alkali Metal', col: 1, row: 3 },
  { z: 12, sym: 'Mg', name: 'Magnesium', mass: 24.305, shells: [2, 8, 2], family: 'Alkaline Earth', col: 2, row: 3 },
  { z: 13, sym: 'Al', name: 'Aluminum', mass: 26.982, shells: [2, 8, 3], family: 'Post-Transition', col: 13, row: 3 },
  { z: 14, sym: 'Si', name: 'Silicon', mass: 28.085, shells: [2, 8, 4], family: 'Metalloid', col: 14, row: 3 },
  { z: 15, sym: 'P', name: 'Phosphorus', mass: 30.974, shells: [2, 8, 5], family: 'Nonmetal', col: 15, row: 3 },
  { z: 16, sym: 'S', name: 'Sulfur', mass: 32.06, shells: [2, 8, 6], family: 'Nonmetal', col: 16, row: 3 },
  { z: 17, sym: 'Cl', name: 'Chlorine', mass: 35.45, shells: [2, 8, 7], family: 'Halogen', col: 17, row: 3 },
  { z: 18, sym: 'Ar', name: 'Argon', mass: 39.948, shells: [2, 8, 8], family: 'Noble Gas', col: 18, row: 3 },
  { z: 19, sym: 'K', name: 'Potassium', mass: 39.098, shells: [2, 8, 8, 1], family: 'Alkali Metal', col: 1, row: 4 },
  { z: 20, sym: 'Ca', name: 'Calcium', mass: 40.078, shells: [2, 8, 8, 2], family: 'Alkaline Earth', col: 2, row: 4 },
  { z: 26, sym: 'Fe', name: 'Iron', mass: 55.845, shells: [2, 8, 14, 2], family: 'Transition Metal', col: 8, row: 4 },
  { z: 29, sym: 'Cu', name: 'Copper', mass: 63.546, shells: [2, 8, 18, 1], family: 'Transition Metal', col: 11, row: 4 },
  { z: 30, sym: 'Zn', name: 'Zinc', mass: 65.38, shells: [2, 8, 18, 2], family: 'Transition Metal', col: 12, row: 4 },
  { z: 35, sym: 'Br', name: 'Bromine', mass: 79.904, shells: [2, 8, 18, 7], family: 'Halogen', col: 17, row: 4 },
  { z: 36, sym: 'Kr', name: 'Krypton', mass: 83.798, shells: [2, 8, 18, 8], family: 'Noble Gas', col: 18, row: 4 },
];

interface ReactionPreset {
  name: string;
  reactants: Array<{ formula: string; atoms: Record<string, number> }>;
  products: Array<{ formula: string; atoms: Record<string, number> }>;
  solution: number[];
}

const REACTIONS: ReactionPreset[] = [
  {
    name: 'Water Synthesis',
    reactants: [{ formula: 'H₂', atoms: { H: 2 } }, { formula: 'O₂', atoms: { O: 2 } }],
    products: [{ formula: 'H₂O', atoms: { H: 2, O: 1 } }],
    solution: [2, 1, 2],
  },
  {
    name: 'Methane Combustion',
    reactants: [{ formula: 'CH₄', atoms: { C: 1, H: 4 } }, { formula: 'O₂', atoms: { O: 2 } }],
    products: [{ formula: 'CO₂', atoms: { C: 1, O: 2 } }, { formula: 'H₂O', atoms: { H: 2, O: 1 } }],
    solution: [1, 2, 1, 2],
  },
  {
    name: 'Photosynthesis',
    reactants: [{ formula: 'CO₂', atoms: { C: 1, O: 2 } }, { formula: 'H₂O', atoms: { H: 2, O: 1 } }],
    products: [{ formula: 'C₆H₁₂O₆', atoms: { C: 6, H: 12, O: 6 } }, { formula: 'O₂', atoms: { O: 2 } }],
    solution: [6, 6, 1, 6],
  },
  {
    name: 'Iron Rusting',
    reactants: [{ formula: 'Fe', atoms: { Fe: 1 } }, { formula: 'O₂', atoms: { O: 2 } }],
    products: [{ formula: 'Fe₂O₃', atoms: { Fe: 2, O: 3 } }],
    solution: [4, 3, 2],
  },
];

export default function Chem89Lab() {
  const [tool, setTool] = useState<Chem89Tool>('atoms');

  // --- 1. Periodic Table & Bohr Atom ---
  const [selectedZ, setSelectedZ] = useState(6); // Carbon
  const activeEl = useMemo(() => ELEMENTS.find((e) => e.z === selectedZ) ?? ELEMENTS[5], [selectedZ]);
  const neutrons = Math.round(activeEl.mass) - activeEl.z;
  const valence = activeEl.shells[activeEl.shells.length - 1];

  // --- 2. Equation Balancer ---
  const [rxIdx, setRxIdx] = useState(1);
  const rx = REACTIONS[rxIdx];
  const [coeffs, setCoeffs] = useState<number[]>([1, 1, 1, 1]);

  const atomCounts = useMemo(() => {
    const left: Record<string, number> = {};
    const right: Record<string, number> = {};
    rx.reactants.forEach((r, idx) => {
      const c = coeffs[idx] || 1;
      Object.entries(r.atoms).forEach(([el, n]) => (left[el] = (left[el] || 0) + n * c));
    });
    rx.products.forEach((p, idx) => {
      const c = coeffs[rx.reactants.length + idx] || 1;
      Object.entries(p.atoms).forEach(([el, n]) => (right[el] = (right[el] || 0) + n * c));
    });
    const keys = Array.from(new Set([...Object.keys(left), ...Object.keys(right)]));
    const balanced = keys.every((k) => (left[k] || 0) === (right[k] || 0));
    return { left, right, keys, balanced };
  }, [rx, coeffs]);

  // --- 3. Density & Temperature ---
  const [massG, setMassG] = useState(140);
  const [volCm3, setVolCm3] = useState(100);
  const [tempC, setTempC] = useState(25);
  const density = massG / Math.max(1, volCm3);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Periodic Table &amp; Intro Chemistry (Grade 8–9)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Interactive Bohr electron shell models · Chemical equation balancer · Density &amp; temperature lab
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'atoms', label: 'Periodic Table & Bohr' },
            { id: 'balancer', label: 'Equation Balancer' },
            { id: 'density', label: 'Density & Temperature' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as Chem89Tool)}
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

      {tool === 'atoms' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
            <div className="text-xs font-medium text-slate-500 mb-3">Select an Element to Inspect its Atomic Structure</div>
            <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5 font-mono">
              {ELEMENTS.map((el) => (
                <button
                  key={el.z}
                  onClick={() => setSelectedZ(el.z)}
                  className={`p-2 rounded border text-left transition-colors ${
                    el.z === selectedZ
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-500'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-slate-400 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="text-[10px] text-slate-400">{el.z}</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{el.sym}</div>
                  <div className="text-[10px] truncate text-slate-500">{el.name}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {activeEl.name} ({activeEl.sym})
                </div>
                <div className="text-xs text-slate-500">{activeEl.family} · Mass {activeEl.mass} u</div>
              </div>
              <div className="text-right font-mono text-xs">
                <div className="text-cyan-500 font-semibold">{activeEl.z} p⁺ · {neutrons} n⁰</div>
                <div className="text-amber-500">{valence} valence e⁻</div>
              </div>
            </div>

            <svg viewBox="0 0 240 240" className="w-full max-h-[240px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
              <circle cx="120" cy="120" r="14" fill="#F59E0B" />
              <text x="120" y="124" textAnchor="middle" className="fill-slate-950 text-[10px] font-mono font-bold">{activeEl.sym}</text>
              {activeEl.shells.map((eCount, sIdx) => {
                const rad = 32 + sIdx * 23;
                return (
                  <g key={sIdx}>
                    <circle cx="120" cy="120" r={rad} fill="none" stroke="#334155" strokeWidth="1.2" />
                    {Array.from({ length: eCount }, (_, ei) => {
                      const ang = (ei / eCount) * 2 * Math.PI - Math.PI / 2;
                      return (
                        <circle
                          key={ei}
                          cx={120 + rad * Math.cos(ang)}
                          cy={120 + rad * Math.sin(ang)}
                          r="3.5"
                          fill="#06B6D4"
                        />
                      );
                    })}
                  </g>
                );
              })}
            </svg>
            <div className="text-xs font-mono text-slate-400">
              Electron Shell Configuration: {activeEl.shells.join(' – ')}
            </div>
          </div>
        </div>
      )}

      {tool === 'balancer' && (
        <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {REACTIONS.map((r, idx) => (
                <button
                  key={r.name}
                  onClick={() => {
                    setRxIdx(idx);
                    setCoeffs(new Array(r.reactants.length + r.products.length).fill(1));
                  }}
                  className={`px-3 py-1.5 text-xs rounded border ${rxIdx === idx ? 'border-cyan-500 bg-cyan-500/15 text-cyan-500' : 'border-slate-200 dark:border-slate-800 text-slate-500'}`}
                >
                  {r.name}
                </button>
              ))}
            </div>
            <button onClick={() => setCoeffs([...rx.solution])} className="px-3 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 text-amber-500 hover:bg-amber-500/10">
              Auto-Balance
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 p-5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#07090E] font-mono text-lg">
            {rx.reactants.map((r, idx) => (
              <div key={r.formula} className="flex items-center gap-2">
                {idx > 0 && <span className="text-slate-400">+</span>}
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={coeffs[idx] ?? 1}
                  onChange={(e) => {
                    const v = Math.max(1, Number(e.target.value));
                    setCoeffs((p) => p.map((c, i) => (i === idx ? v : c)));
                  }}
                  className="w-12 py-1 text-center rounded border border-cyan-500/40 bg-white dark:bg-slate-900 text-cyan-600 dark:text-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                />
                <span className="text-slate-900 dark:text-slate-100">{r.formula}</span>
              </div>
            ))}
            <span className="text-amber-500 px-2">→</span>
            {rx.products.map((p, idx) => {
              const ci = rx.reactants.length + idx;
              return (
                <div key={p.formula} className="flex items-center gap-2">
                  {idx > 0 && <span className="text-slate-400">+</span>}
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={coeffs[ci] ?? 1}
                    onChange={(e) => {
                      const v = Math.max(1, Number(e.target.value));
                      setCoeffs((prev) => prev.map((c, i) => (i === ci ? v : c)));
                    }}
                    className="w-12 py-1 text-center rounded border border-cyan-500/40 bg-white dark:bg-slate-900 text-cyan-600 dark:text-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                  />
                  <span className="text-slate-900 dark:text-slate-100">{p.formula}</span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-3 font-mono text-xs">
              {atomCounts.keys.map((el) => {
                const l = atomCounts.left[el] || 0;
                const r = atomCounts.right[el] || 0;
                return (
                  <div key={el} className={`px-3 py-2 rounded border ${l === r ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500' : 'border-rose-500/40 bg-rose-500/10 text-rose-400'}`}>
                    {el}: {l} = {r}
                  </div>
                );
              })}
            </div>
            <div className={`font-mono text-xs font-semibold ${atomCounts.balanced ? 'text-emerald-500' : 'text-amber-500'}`}>
              {atomCounts.balanced ? '● Equation Balanced (Law of Conservation of Mass)' : '▲ Adjust coefficients to balance atoms'}
            </div>
          </div>
        </div>
      )}

      {tool === 'density' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Density &amp; Buoyancy Simulator (D = m / V)</h2>
            <div><div className="flex justify-between mb-1"><span>Mass (m)</span><span className="font-mono text-cyan-500">{massG} g</span></div><input type="range" min={10} max={500} step={5} value={massG} onChange={(e) => setMassG(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Volume (V)</span><span className="font-mono text-amber-500">{volCm3} cm³</span></div><input type="range" min={20} max={400} step={5} value={volCm3} onChange={(e) => setVolCm3(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div className="p-4 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-2xl font-semibold text-cyan-500">{density.toFixed(3)} g/cm³</div>
                  <div className={`text-xs mt-1 ${density <= 1 ? 'text-emerald-500' : 'text-amber-500'}`}>
                    {density < 1 ? '● Floats in pure water (ρ < 1.00 g/cm³)' : density === 1 ? '● Neutrally buoyant in water' : '▲ Sinks in pure water (ρ > 1.00 g/cm³)'}
                  </div>
                </div>
                <svg viewBox="0 0 80 64" className="w-20 h-16 shrink-0 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#07090E]">
                  <rect x="0" y="22" width="80" height="42" fill="rgba(6, 182, 212, 0.16)" />
                  <line x1="0" y1="22" x2="80" y2="22" stroke="#06B6D4" strokeWidth="1.2" />
                  <rect
                    x="28"
                    y={density < 1 ? Math.max(8, 22 - (1 - density) * 18) : density === 1 ? 22 : Math.min(44, 24 + (density - 1) * 14)}
                    width="24"
                    height="16"
                    rx="2"
                    fill="#F59E0B"
                  />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Temperature Scales (°C / °F / K)</h2>
            <div><div className="flex justify-between mb-1"><span>Celsius (°C)</span><span className="font-mono text-cyan-500">{tempC} °C</span></div><input type="range" min={-273} max={500} step={1} value={tempC} onChange={(e) => setTempC(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div className="grid grid-cols-3 gap-3 font-mono">
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[10px] text-slate-500">Celsius</div><div className="text-lg font-semibold">{tempC} °C</div></div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[10px] text-slate-500">Fahrenheit</div><div className="text-lg font-semibold text-amber-500">{(tempC * 1.8 + 32).toFixed(1)} °F</div></div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[10px] text-slate-500">Kelvin</div><div className="text-lg font-semibold text-cyan-500">{(tempC + 273.15).toFixed(2)} K</div></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
