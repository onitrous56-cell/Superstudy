import { useMemo, useState } from 'react';

type ChemTool = 'titration' | 'crystal' | 'units';

const LATTICES = [
  { name: 'Simple Cubic (SC)', atomsPerCell: 1, apf: 0.5236, coord: 6 },
  { name: 'Body-Centered Cubic (BCC)', atomsPerCell: 2, apf: 0.6802, coord: 8 },
  { name: 'Face-Centered Cubic (FCC)', atomsPerCell: 4, apf: 0.7405, coord: 12 },
  { name: 'Diamond Cubic (Si / C)', atomsPerCell: 8, apf: 0.3401, coord: 4 },
];

export default function MaterialsChemLab() {
  const [tool, setTool] = useState<ChemTool>('titration');

  // --- 1. Weak Acid - Strong Base Titration Curve ---
  const [acidConcM, setAcidConcM] = useState(0.1);
  const [acidVolMl, setAcidVolMl] = useState(25);
  const [baseConcM, setBaseConcM] = useState(0.1);
  const [pKa, setPKa] = useState(4.76); // Acetic acid

  const titration = useMemo(() => {
    const Ka = Math.pow(10, -pKa);
    const Kw = 1e-14;
    const vEqMl = (acidConcM * acidVolMl) / Math.max(0.001, baseConcM);
    const pts: Array<{ vb: number; ph: number }> = [];
    const maxVb = Math.max(40, vEqMl * 1.8);

    for (let i = 0; i <= 100; i++) {
      const vb = (i / 100) * maxVb;
      const vTot = (acidVolMl + vb) * 1e-3;
      const na = acidConcM * acidVolMl * 1e-3;
      const nb = baseConcM * vb * 1e-3;

      let hPlus = 1e-7;
      if (vb === 0) {
        // Initial weak acid: [H+]^2 + Ka[H+] - Ka*Ca = 0
        const ca = na / vTot;
        hPlus = (-Ka + Math.sqrt(Ka * Ka + 4 * Ka * ca)) / 2;
      } else if (nb < na - 1e-9) {
        // Buffer / Henderson-Hasselbalch exact quadratic
        const caRem = (na - nb) / vTot;
        const cbForm = nb / vTot;
        // [H+] = Ka * caRem / cbForm (approx, safe away from endpoints)
        hPlus = (Ka * caRem) / Math.max(1e-8, cbForm);
      } else if (Math.abs(nb - na) <= 1e-7) {
        // Equivalence point: hydrolysis of conjugate base
        const cbEq = na / vTot;
        const Kb = Kw / Ka;
        const oh = Math.sqrt(Kb * cbEq);
        hPlus = Kw / Math.max(1e-12, oh);
      } else {
        // Excess strong base
        const oh = (nb - na) / vTot;
        hPlus = Kw / Math.max(1e-12, oh);
      }
      const ph = Math.max(0, Math.min(14, -Math.log10(Math.max(1e-14, hPlus))));
      pts.push({ vb, ph });
    }
    return { pts, vEqMl, maxVb };
  }, [acidConcM, acidVolMl, baseConcM, pKa]);

  // --- 2. Crystal Lattice & Bragg Diffraction ---
  const [latticeIdx, setLatticeIdx] = useState(2);
  const [dSpacingNm, setDSpacingNm] = useState(0.2338); // Cu (111)
  const [xrayLamNm, setXrayLamNm] = useState(0.15406); // Cu K-alpha
  const [diffOrder, setDiffOrder] = useState(1);

  const bragg = useMemo(() => {
    const sinTheta = (diffOrder * xrayLamNm) / (2 * Math.max(0.01, dSpacingNm));
    const valid = sinTheta <= 1 && sinTheta >= 0;
    const twoThetaDeg = valid ? (2 * Math.asin(sinTheta) * 180) / Math.PI : NaN;
    return { valid, twoThetaDeg };
  }, [dSpacingNm, xrayLamNm, diffOrder]);

  // --- 3. SI & Quantum Unit Converter ---
  const [unitCat, setUnitCat] = useState<'energy' | 'pressure' | 'freq'>('energy');
  const [unitVal, setUnitVal] = useState(1);

  const unitConversions = useMemo(() => {
    const v = Number.isFinite(unitVal) ? unitVal : 0;
    if (unitCat === 'energy') {
      return [
        { label: 'Joules (J)', val: v.toExponential(4) },
        { label: 'Electronvolts (eV)', val: (v / 1.602176634e-19).toExponential(4) },
        { label: 'Kilowatt-hours (kWh)', val: (v / 3.6e6).toExponential(4) },
        { label: 'Hartrees (Eₕ)', val: (v / 4.359744722e-18).toExponential(4) },
      ];
    }
    if (unitCat === 'pressure') {
      return [
        { label: 'Pascals (Pa)', val: v.toExponential(4) },
        { label: 'Atmospheres (atm)', val: (v / 101325).toExponential(4) },
        { label: 'Bar', val: (v / 1e5).toExponential(4) },
        { label: 'PSI (lbf/in²)', val: (v / 6894.757).toExponential(4) },
      ];
    }
    const hz = Math.max(1e-6, v) * 1e12;
    return [
      { label: 'Frequency (Hz)', val: hz.toExponential(4) },
      { label: 'Wavelength (nm)', val: ((2.99792458e8 / hz) * 1e9).toFixed(3) },
      { label: 'Photon Energy (eV)', val: ((6.62607015e-34 * hz) / 1.602176634e-19).toFixed(4) },
      { label: 'Wavenumber (cm⁻¹)', val: (hz / 2.99792458e10).toFixed(2) },
    ];
  }, [unitCat, unitVal]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Materials Science &amp; Chemistry Lab
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Acid-base pH titration curves · Crystal lattices &amp; Bragg X-ray diffraction · SI &amp; quantum unit converter
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'titration', label: 'pH Titration Curve' },
            { id: 'crystal', label: 'Crystal & Bragg XRD' },
            { id: 'units', label: 'SI & Quantum Units' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as ChemTool)}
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

      {tool === 'titration' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 text-xs">
            <div><div className="flex justify-between mb-1"><span>Weak Acid pKₐ</span><span className="font-mono text-cyan-500">{pKa.toFixed(2)}</span></div><input type="range" min={1.5} max={10.5} step={0.1} value={pKa} onChange={(e) => setPKa(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Acid Concentration</span><span className="font-mono">{acidConcM.toFixed(2)} M</span></div><input type="range" min={0.05} max={0.5} step={0.05} value={acidConcM} onChange={(e) => setAcidConcM(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Strong Base Titrant</span><span className="font-mono text-amber-500">{baseConcM.toFixed(2)} M</span></div><input type="range" min={0.05} max={0.5} step={0.05} value={baseConcM} onChange={(e) => setBaseConcM(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Initial Acid Volume</span><span className="font-mono">{acidVolMl} mL</span></div><input type="range" min={10} max={50} step={5} value={acidVolMl} onChange={(e) => setAcidVolMl(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>

            <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono space-y-1">
              <div className="flex justify-between"><span className="text-slate-500">Equivalence Volume V_eq</span><span className="text-cyan-500 font-semibold">{titration.vEqMl.toFixed(1)} mL</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Half-Equivalence (pH=pKₐ)</span><span className="text-amber-500">{(titration.vEqMl / 2).toFixed(1)} mL</span></div>
            </div>
          </div>

          <div className="lg:col-span-8 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-200 mb-3">Weak Acid – Strong Base Titration Curve (pH vs Volume Added)</div>
            <svg viewBox="0 0 500 260" className="w-full h-[260px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
              <line x1="40" y1="230" x2="475" y2="230" stroke="currentColor" className="text-slate-400/30" />
              <line x1="40" y1="130" x2="475" y2="130" stroke="#475569" strokeDasharray="3 3" />
              <text x="12" y="134" className="fill-slate-400 text-[9px] font-mono">pH 7</text>
              <line x1={40 + (titration.vEqMl / titration.maxVb) * 430} y1="20" x2={40 + (titration.vEqMl / titration.maxVb) * 430} y2="230" stroke="#F59E0B" strokeDasharray="4 4" />
              <path
                d={titration.pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${(40 + (p.vb / titration.maxVb) * 430).toFixed(1)} ${(230 - (p.ph / 14) * 200).toFixed(1)}`).join(' ')}
                fill="none" stroke="#06B6D4" strokeWidth="2.2"
              />
            </svg>
          </div>
        </div>
      )}

      {tool === 'crystal' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Cubic Crystal Structures</h2>
            <div className="grid grid-cols-2 gap-2">
              {LATTICES.map((lat, idx) => (
                <button key={lat.name} onClick={() => setLatticeIdx(idx)} className={`p-3 text-left rounded border text-xs ${latticeIdx === idx ? 'border-cyan-500 bg-cyan-500/10 text-cyan-500' : 'border-slate-200 dark:border-slate-800 text-slate-500'}`}>
                  {lat.name}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-3 font-mono text-xs pt-2">
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[10px] text-slate-500">Atoms / Cell</div><div className="text-lg font-semibold text-cyan-500">{LATTICES[latticeIdx].atomsPerCell}</div></div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[10px] text-slate-500">Packing Factor</div><div className="text-lg font-semibold text-amber-500">{(LATTICES[latticeIdx].apf * 100).toFixed(1)}%</div></div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"><div className="text-[10px] text-slate-500">Coordination #</div><div className="text-lg font-semibold">{LATTICES[latticeIdx].coord}</div></div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Bragg X-Ray Diffraction (nλ = 2d sinθ)</h2>
            <div className="grid grid-cols-3 gap-3">
              <div><label className="text-slate-500 block mb-1">d-spacing (nm)</label><input type="number" step="0.01" value={dSpacingNm} onChange={(e) => setDSpacingNm(Number(e.target.value))} className="w-full px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
              <div><label className="text-slate-500 block mb-1">X-ray λ (nm)</label><input type="number" step="0.01" value={xrayLamNm} onChange={(e) => setXrayLamNm(Number(e.target.value))} className="w-full px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
              <div><label className="text-slate-500 block mb-1">Order n</label><input type="number" min={1} max={5} value={diffOrder} onChange={(e) => setDiffOrder(Math.max(1, Number(e.target.value)))} className="w-full px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" /></div>
            </div>
            <div className="p-4 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono">
              <div className="text-[11px] text-slate-500">Diffraction Peak Angle 2θ</div>
              <div className="text-2xl font-semibold text-cyan-500 mt-1">{bragg.valid ? `${bragg.twoThetaDeg.toFixed(2)}°` : 'No Bragg Peak (nλ > 2d)'}</div>
            </div>
          </div>
        </div>
      )}

      {tool === 'units' && (
        <div className="max-w-xl bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex gap-1.5">
            {([['energy', 'Energy (J)'], ['pressure', 'Pressure (Pa)'], ['freq', 'Photon (THz)']] as const).map(([id, label]) => (
              <button key={id} onClick={() => setUnitCat(id)} className={`flex-1 py-2 text-xs font-medium rounded border ${unitCat === id ? 'border-cyan-500 bg-cyan-500/15 text-cyan-500' : 'border-slate-200 dark:border-slate-800 text-slate-500'}`}>
                {label}
              </button>
            ))}
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Input Value ({unitCat === 'energy' ? 'Joules' : unitCat === 'pressure' ? 'Pascals' : 'THz'})</label>
            <input type="number" value={unitVal} onChange={(e) => setUnitVal(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500" />
          </div>
          <div className="space-y-2 font-mono text-xs">
            {unitConversions.map((u) => (
              <div key={u.label} className="flex justify-between items-center p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <span className="text-slate-500">{u.label}</span>
                <span className="text-cyan-500 font-semibold">{u.val}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
