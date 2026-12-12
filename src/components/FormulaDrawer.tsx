import { useEffect, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { DisciplineId, PHYSICAL_CONSTANTS } from '../types/study';

interface FormulaDrawerProps {
  open: boolean;
  onClose: () => void;
  visibleIds?: Set<DisciplineId>;
  showAllLabs?: boolean;
}

const EQUATION_GROUPS: Array<{
  title: string;
  requiresAny?: DisciplineId[];
  items: Array<{ name: string; eq: string }>;
}> = [
  {
    title: 'Grade 8–9 High School Foundations',
    requiresAny: ['algebra-89', 'geometry-89', 'motion-89', 'chem-89', 'bio-earth-89'],
    items: [
      { name: 'Slope & Line Equation', eq: 'm = (y₂ − y₁)/(x₂ − x₁)  ·  y = mx + b' },
      { name: 'Quadratic Formula', eq: 'x = (−b ± √(b² − 4ac)) / (2a)' },
      { name: 'Pythagorean & Distance', eq: 'a² + b² = c²  ·  d = √((x₂−x₁)² + (y₂−y₁)²)' },
      { name: 'Kinematics & Force', eq: 'F = ma  ·  PE = mgh  ·  KE = ½mv²  ·  D = m/V' },
    ],
  },
  {
    title: 'Quantum Mechanics',
    requiresAny: ['quantum'],
    items: [
      { name: 'Time-Dependent Schrödinger', eq: 'iħ ∂ψ/∂t = [−(ħ²/2m)∇² + V(r,t)]ψ' },
      { name: 'Heisenberg Uncertainty', eq: 'Δx · Δp ≥ ħ / 2' },
      { name: 'Hydrogen Energy Levels', eq: 'Eₙ = −13.6057 eV / n²' },
      { name: 'Bloch State Qubit', eq: '|ψ⟩ = cos(θ/2)|0⟩ + e^(iφ)sin(θ/2)|1⟩' },
    ],
  },
  {
    title: 'General & Special Relativity',
    requiresAny: ['relativity', 'physics'],
    items: [
      { name: 'Einstein Field Equations', eq: 'G_μν + Λg_μν = (8πG / c⁴) T_μν' },
      { name: 'Schwarzschild Radius', eq: 'rₛ = 2GM / c²' },
      { name: 'Gravitational Time Dilation', eq: 'dτ = dt √(1 − rₛ / r)' },
      { name: 'Lorentz Factor', eq: 'γ = 1 / √(1 − v²/c²)' },
    ],
  },
  {
    title: 'Electrical, Aero & Software Engineering',
    requiresAny: ['electrical', 'aerospace', 'mechanical', 'hardware', 'control', 'software', 'signal', 'applied-math'],
    items: [
      { name: 'RLC Resonance & Quality', eq: 'f₀ = 1/(2π√LC) · Q = (1/R)√(L/C)' },
      { name: 'Tsiolkovsky Rocket Equation', eq: 'Δv = I_sp · g₀ · ln(m₀ / m_f)' },
      { name: 'Shannon-Hartley Capacity', eq: 'C = B log₂(1 + S/N)' },
      { name: 'Master Theorem', eq: 'T(n) = aT(n/b) + f(n)' },
    ],
  },
];

export default function FormulaDrawer({
  open,
  onClose,
  visibleIds,
  showAllLabs = true,
}: FormulaDrawerProps) {
  const [copiedSymbol, setCopiedSymbol] = useState<string | null>(null);
  const [notes, setNotes] = useState<string>(() => {
    try {
      return localStorage.getItem('superstudy_notes_v1') || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('superstudy_notes_v1', notes);
    } catch {
      // ignore storage errors
    }
  }, [notes]);

  if (!open) return null;

  const filteredGroups = EQUATION_GROUPS.filter((grp) => {
    if (showAllLabs || !visibleIds || !grp.requiresAny) return true;
    return grp.requiresAny.some((id) => visibleIds.has(id));
  });
  const activeGroups = filteredGroups.length > 0 ? filteredGroups : EQUATION_GROUPS;

  const copyValue = (symbol: string, numeric: number) => {
    navigator.clipboard?.writeText(String(numeric));
    setCopiedSymbol(symbol);
    window.setTimeout(() => setCopiedSymbol(null), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60">
      <div className="w-full max-w-lg h-full bg-white dark:bg-[#0D121B] border-l border-slate-200 dark:border-slate-800 flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Formula Sheet &amp; Constants
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Grade 8–9 &amp; university formulas · CODATA constants · Local scratchpad
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close formula sheet"
            className="p-2 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Core Equations */}
          <div className="space-y-4">
            {activeGroups.map((grp) => (
              <div key={grp.title}>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  {grp.title}
                </h3>
                <div className="space-y-1.5">
                  {grp.items.map((item) => (
                    <div
                      key={item.name}
                      className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    >
                      <div className="text-[11px] text-slate-500">{item.name}</div>
                      <div className="text-xs font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                        {item.eq}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* CODATA Constants */}
          <div>
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
              Fundamental Physical Constants (Click to copy numeric value)
            </h3>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
              {PHYSICAL_CONSTANTS.map((c) => (
                <button
                  key={c.symbol}
                  onClick={() => copyValue(c.symbol, c.numeric)}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-900/70 transition-colors"
                >
                  <div>
                    <span className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400 mr-2">
                      {c.symbol}
                    </span>
                    <span className="text-xs text-slate-700 dark:text-slate-300">{c.name}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="text-slate-900 dark:text-slate-100">
                      {c.value} <span className="text-slate-400">{c.unit}</span>
                    </span>
                    {copiedSymbol === c.symbol ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Persistent Scratchpad */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Study Scratchpad (Auto-saved locally)
              </h3>
              {notes && (
                <button
                  onClick={() => setNotes('')}
                  className="text-[11px] text-rose-500 hover:underline"
                >
                  Clear Notes
                </button>
              )}
            </div>
            <textarea
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write intermediate calculations, homework derivations, or lab parameters..."
              className="w-full p-3 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
