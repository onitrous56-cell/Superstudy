import { useMemo, useState } from 'react';

type BioTool = 'punnett' | 'dna' | 'earth';

const CODON_TABLE: Record<string, string> = {
  AUG: 'Met (Start)', UUU: 'Phe', UUC: 'Phe', UUA: 'Leu', UUG: 'Leu',
  CUU: 'Leu', CUC: 'Leu', CUA: 'Leu', CUG: 'Leu', AUU: 'Ile', AUC: 'Ile', AUA: 'Ile',
  GUU: 'Val', GUC: 'Val', GUA: 'Val', GUG: 'Val', UCU: 'Ser', UCC: 'Ser', UCA: 'Ser', UCG: 'Ser',
  CCU: 'Pro', CCC: 'Pro', CCA: 'Pro', CCG: 'Pro', ACU: 'Thr', ACC: 'Thr', ACA: 'Thr', ACG: 'Thr',
  GCU: 'Ala', GCC: 'Ala', GCA: 'Ala', GCG: 'Ala', UAU: 'Tyr', UAC: 'Tyr',
  UAA: 'STOP', UAG: 'STOP', CAU: 'His', CAC: 'His', CAA: 'Gln', CAG: 'Gln',
  AAU: 'Asn', AAC: 'Asn', AAA: 'Lys', AAG: 'Lys', GAU: 'Asp', GAC: 'Asp', GAA: 'Glu', GAG: 'Glu',
  UGU: 'Cys', UGC: 'Cys', UGA: 'STOP', UGG: 'Trp', CGU: 'Arg', CGC: 'Arg', CGA: 'Arg', CGG: 'Arg',
  AGU: 'Ser', AGC: 'Ser', AGA: 'Arg', AGG: 'Arg', GGU: 'Gly', GGC: 'Gly', GGA: 'Gly', GGG: 'Gly',
};

function normPair(a: string, b: string) {
  return a === a.toUpperCase() && b === b.toLowerCase()
    ? a + b
    : b === b.toUpperCase() && a === a.toLowerCase()
      ? b + a
      : a + b;
}

export default function BioEarth89Lab() {
  const [tool, setTool] = useState<BioTool>('punnett');

  // --- 1. Punnett Square ---
  const [p1, setP1] = useState('Bb');
  const [p2, setP2] = useState('Bb');

  const punnett = useMemo(() => {
    const a1 = p1[0] || 'B';
    const a2 = p1[1] || 'b';
    const b1 = p2[0] || 'B';
    const b2 = p2[1] || 'b';
    const cells = [
      [normPair(a1, b1), normPair(a2, b1)],
      [normPair(a1, b2), normPair(a2, b2)],
    ];
    const counts: Record<string, number> = {};
    let dom = 0, rec = 0;
    cells.flat().forEach((g) => {
      counts[g] = (counts[g] || 0) + 1;
      if (g[0] === g[0].toUpperCase() || g[1] === g[1].toUpperCase()) dom++;
      else rec++;
    });
    return { a1, a2, b1, b2, cells, counts, dom, rec };
  }, [p1, p2]);

  // --- 2. DNA Transcription & Translation ---
  const [dnaInput, setDnaInput] = useState('TACGGACTTTGCATT');

  const bioSeq = useMemo(() => {
    const clean = dnaInput.toUpperCase().replace(/[^ATCG]/g, '');
    const mrnaMap: Record<string, string> = { A: 'U', T: 'A', C: 'G', G: 'C' };
    const mrna = clean.split('').map((b) => mrnaMap[b] || '?').join('');
    const codons: Array<{ codon: string; aa: string }> = [];
    for (let i = 0; i + 2 < mrna.length; i += 3) {
      const c = mrna.slice(i, i + 3);
      codons.push({ codon: c, aa: CODON_TABLE[c] || '—' });
    }
    return { clean, mrna, codons };
  }, [dnaInput]);

  // --- 3. Moon Phases & Earth Seasons ---
  const [moonDay, setMoonDay] = useState(7); // 0..29.5
  const [orbitDay, setOrbitDay] = useState(172); // 0..365 (172 = June Solstice)

  const moonName =
    moonDay < 2 || moonDay > 27.5
      ? 'New Moon'
      : moonDay < 6.5
        ? 'Waxing Crescent'
        : moonDay < 8.5
          ? 'First Quarter'
          : moonDay < 13.5
            ? 'Waxing Gibbous'
            : moonDay < 16
              ? 'Full Moon'
              : moonDay < 21
                ? 'Waning Gibbous'
                : moonDay < 23.5
                  ? 'Third Quarter'
                  : 'Waning Crescent';

  const seasonNorth =
    orbitDay < 80 || orbitDay >= 355
      ? 'Winter (Northern Hemisphere)'
      : orbitDay < 172
        ? 'Spring (Northern Hemisphere)'
        : orbitDay < 265
          ? 'Summer (Northern Hemisphere)'
          : 'Autumn (Northern Hemisphere)';

  const illumPct = ((1 - Math.cos((moonDay / 29.53) * 2 * Math.PI)) / 2) * 100;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Biology, Genetics &amp; Earth Science (Grade 8–9)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Punnett square Mendelian inheritance · DNA-to-protein codon translator · Moon phases &amp; axial-tilt seasons
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'punnett', label: 'Punnett Squares' },
            { id: 'dna', label: 'DNA & Codons' },
            { id: 'earth', label: 'Moon & Seasons' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as BioTool)}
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

      {tool === 'punnett' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-500 block mb-1">Parent 1 Genotype</label>
                <select value={p1} onChange={(e) => setP1(e.target.value)} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
                  <option value="BB">BB (Homozygous Dominant)</option>
                  <option value="Bb">Bb (Heterozygous)</option>
                  <option value="bb">bb (Homozygous Recessive)</option>
                </select>
              </div>
              <div>
                <label className="text-slate-500 block mb-1">Parent 2 Genotype</label>
                <select value={p2} onChange={(e) => setP2(e.target.value)} className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
                  <option value="BB">BB (Homozygous Dominant)</option>
                  <option value="Bb">Bb (Heterozygous)</option>
                  <option value="bb">bb (Homozygous Recessive)</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-2 font-mono">
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">Genotype Probabilities</div>
                <div className="text-cyan-500 font-semibold mt-1">
                  {Object.entries(punnett.counts).map(([g, c]) => `${g}: ${(c / 4) * 100}%`).join(' · ')}
                </div>
              </div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">Phenotype Ratio</div>
                <div className="text-amber-500 font-semibold mt-1">
                  Dominant: {(punnett.dom / 4) * 100}% · Recessive: {(punnett.rec / 4) * 100}%
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-6">
            <div className="grid grid-cols-3 gap-2 max-w-sm mx-auto font-mono text-center">
              <div className="p-3 text-xs text-slate-400">P1 \ P2</div>
              <div className="p-3 rounded bg-slate-100 dark:bg-slate-900 text-cyan-500 font-bold">{punnett.a1}</div>
              <div className="p-3 rounded bg-slate-100 dark:bg-slate-900 text-cyan-500 font-bold">{punnett.a2}</div>

              <div className="p-3 rounded bg-slate-100 dark:bg-slate-900 text-amber-500 font-bold">{punnett.b1}</div>
              {punnett.cells[0].map((g, i) => (
                <div key={i} className="p-5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-lg font-bold text-slate-900 dark:text-slate-100">
                  {g}
                </div>
              ))}

              <div className="p-3 rounded bg-slate-100 dark:bg-slate-900 text-amber-500 font-bold">{punnett.b2}</div>
              {punnett.cells[1].map((g, i) => (
                <div key={i} className="p-5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-lg font-bold text-slate-900 dark:text-slate-100">
                  {g}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tool === 'dna' && (
        <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[240px]">
              <label className="block text-xs font-medium text-slate-500 mb-1">DNA Template Strand (3′ → 5′, A/T/C/G)</label>
              <input
                type="text"
                value={dnaInput}
                onChange={(e) => setDnaInput(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono uppercase rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-cyan-500"
              />
            </div>
            <button onClick={() => setDnaInput('TACGGACTTTGCATT')} className="px-3 py-2 text-xs rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-cyan-500">
              Reset Example
            </button>
          </div>

          <div className="p-4 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-xs space-y-2">
            <div><span className="text-slate-500 mr-2">3′ DNA:</span><span className="text-slate-900 dark:text-slate-100 tracking-widest">{bioSeq.clean}</span></div>
            <div><span className="text-slate-500 mr-2">5′ mRNA:</span><span className="text-amber-500 tracking-widest">{bioSeq.mrna}</span></div>
          </div>

          <div className="flex flex-wrap gap-2 font-mono text-xs">
            {bioSeq.codons.map((c, idx) => (
              <div key={idx} className="px-3 py-2 rounded border border-cyan-500/30 bg-cyan-500/10 text-center">
                <div className="text-[10px] text-slate-400">{c.codon}</div>
                <div className="text-cyan-500 font-semibold">{c.aa}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tool === 'earth' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Lunar Cycle &amp; Moon Phases</h2>
            <div><div className="flex justify-between mb-1"><span>Lunar Age (Day {moonDay.toFixed(1)} / 29.5)</span><span className="font-mono text-cyan-500">{moonName}</span></div><input type="range" min={0} max={29.5} step={0.5} value={moonDay} onChange={(e) => setMoonDay(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div className="flex items-center gap-5 p-4 rounded border border-slate-200 dark:border-slate-800 bg-[#07090E]">
              <svg viewBox="0 0 100 100" className="w-24 h-24 shrink-0">
                {(() => {
                  const phase = (moonDay % 29.53) / 29.53;
                  const rx = Math.abs(Math.cos(phase * 2 * Math.PI)) * 38;
                  const waxing = phase <= 0.5;
                  const litSweepRight = waxing ? 1 : 0;
                  const termSweep = phase < 0.25 ? 0 : phase < 0.5 ? 1 : phase < 0.75 ? 0 : 1;
                  const pathD = `M 50 12 A 38 38 0 0 ${litSweepRight} 50 88 A ${rx.toFixed(2)} 38 0 0 ${termSweep} 50 12 Z`;
                  return (
                    <>
                      <circle cx="50" cy="50" r="38" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
                      {phase > 0.01 && phase < 0.99 && <path d={pathD} fill="#E2E8F0" />}
                    </>
                  );
                })()}
              </svg>
              <div className="font-mono space-y-1">
                <div className="text-sm font-semibold text-cyan-400">{moonName}</div>
                <div className="text-slate-400">Illumination: {illumPct.toFixed(0)}%</div>
                <div className="text-[11px] text-slate-500">{moonDay <= 14.76 ? 'Waxing (right side lit)' : 'Waning (left side lit)'}</div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Earth Axial Tilt (23.5°) &amp; Seasons</h2>
            <div><div className="flex justify-between mb-1"><span>Day of Year ({orbitDay})</span><span className="font-mono text-amber-500">{seasonNorth}</span></div><input type="range" min={1} max={365} step={1} value={orbitDay} onChange={(e) => setOrbitDay(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div className="flex items-center gap-4 p-4 rounded border border-slate-200 dark:border-slate-800 bg-[#07090E]">
              <svg viewBox="0 0 140 100" className="w-32 h-24 shrink-0">
                <circle cx="22" cy="50" r="14" fill="#F59E0B" />
                <line x1="40" y1="32" x2="72" y2="32" stroke="#F59E0B" strokeDasharray="3 3" strokeWidth="1" />
                <line x1="40" y1="50" x2="72" y2="50" stroke="#F59E0B" strokeDasharray="3 3" strokeWidth="1" />
                <line x1="40" y1="68" x2="72" y2="68" stroke="#F59E0B" strokeDasharray="3 3" strokeWidth="1" />
                <g transform={`translate(98, 50) rotate(${(-23.5 * Math.sin(((orbitDay - 80) / 365) * 2 * Math.PI)).toFixed(1)})`}>
                  <circle cx="0" cy="0" r="22" fill="#0EA5E9" fillOpacity="0.28" stroke="#06B6D4" strokeWidth="1.5" />
                  <line x1="-22" y1="0" x2="22" y2="0" stroke="#94A3B8" strokeDasharray="2 2" strokeWidth="1" />
                  <line x1="0" y1="-30" x2="0" y2="30" stroke="#F59E0B" strokeWidth="1.5" />
                </g>
              </svg>
              <div className="font-mono space-y-1.5">
                <div className="text-cyan-400 font-semibold">{seasonNorth}</div>
                <div className="text-slate-400">Solar Declination: {(23.5 * Math.sin(((orbitDay - 80) / 365) * 2 * Math.PI)).toFixed(1)}°</div>
                <div className="text-slate-500 text-[11px]">Earth's 23.5° axial tilt shifts direct sunlight between hemispheres.</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
