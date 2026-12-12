import { useMemo, useState } from 'react';

type SigTool = 'dft' | 'shannon-hamming';

export default function SignalLab() {
  const [tool, setTool] = useState<SigTool>('dft');

  // --- 1. DFT & Nyquist Aliasing ---
  const [f1Hz, setF1Hz] = useState(5);
  const [f2Hz, setF2Hz] = useState(14);
  const [fsHz, setFsHz] = useState(32);

  const dft = useMemo(() => {
    const N = 64;
    const samples: Array<{ t: number; y: number }> = [];
    for (let n = 0; n < N; n++) {
      const t = n / fsHz;
      const y = Math.sin(2 * Math.PI * f1Hz * t) + 0.65 * Math.sin(2 * Math.PI * f2Hz * t);
      samples.push({ t, y });
    }
    const bins: Array<{ freq: number; mag: number }> = [];
    for (let k = 0; k <= N / 2; k++) {
      let re = 0, im = 0;
      for (let n = 0; n < N; n++) {
        const ang = (2 * Math.PI * k * n) / N;
        re += samples[n].y * Math.cos(ang);
        im -= samples[n].y * Math.sin(ang);
      }
      bins.push({ freq: (k * fsHz) / N, mag: (2 * Math.hypot(re, im)) / N });
    }
    const nyquist = fsHz / 2;
    const aliased = f1Hz > nyquist || f2Hz > nyquist;
    return { samples, bins, nyquist, aliased };
  }, [f1Hz, f2Hz, fsHz]);

  // --- 2. Shannon-Hartley & Hamming(7,4) ---
  const [bwMhz, setBwMhz] = useState(20);
  const [snrDb, setSnrDb] = useState(22);
  const snrLinear = Math.pow(10, snrDb / 10);
  const capacityMbps = bwMhz * Math.log2(1 + snrLinear);

  const [dataBits, setDataBits] = useState<[number, number, number, number]>([1, 0, 1, 1]);
  const [flipPos, setFlipPos] = useState<number>(0); // 0 = no error, 1..7 = bit position

  const hamming = useMemo(() => {
    const [d1, d2, d3, d4] = dataBits;
    const p1 = d1 ^ d2 ^ d4;
    const p2 = d1 ^ d3 ^ d4;
    const p4 = d2 ^ d3 ^ d4;
    const code = [p1, p2, d1, p4, d2, d3, d4];
    const rx = [...code];
    if (flipPos >= 1 && flipPos <= 7) rx[flipPos - 1] ^= 1;

    // Syndrome check (1-indexed)
    const s1 = rx[0] ^ rx[2] ^ rx[4] ^ rx[6];
    const s2 = rx[1] ^ rx[2] ^ rx[5] ^ rx[6];
    const s4 = rx[3] ^ rx[4] ^ rx[5] ^ rx[6];
    const syndrome = s1 + 2 * s2 + 4 * s4;
    const corrected = [...rx];
    if (syndrome >= 1 && syndrome <= 7) corrected[syndrome - 1] ^= 1;
    return { code, rx, syndrome, corrected };
  }, [dataBits, flipPos]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Signal Processing &amp; Information Theory Lab
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Discrete Fourier Transform &amp; Nyquist aliasing · Shannon-Hartley channel capacity · Hamming(7,4) ECC
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'dft', label: 'DFT Spectrum & Aliasing' },
            { id: 'shannon-hamming', label: 'Shannon & Hamming(7,4)' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as SigTool)}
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

      {tool === 'dft' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 text-xs">
            <div><div className="flex justify-between mb-1"><span>Tone f₁</span><span className="font-mono text-cyan-500">{f1Hz} Hz</span></div><input type="range" min={1} max={30} step={1} value={f1Hz} onChange={(e) => setF1Hz(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Tone f₂</span><span className="font-mono text-amber-500">{f2Hz} Hz</span></div><input type="range" min={1} max={30} step={1} value={f2Hz} onChange={(e) => setF2Hz(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            <div><div className="flex justify-between mb-1"><span>Sampling Rate fₛ</span><span className="font-mono text-emerald-500">{fsHz} Hz</span></div><input type="range" min={10} max={64} step={2} value={fsHz} onChange={(e) => setFsHz(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>

            <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono space-y-1">
              <div className="flex justify-between"><span className="text-slate-500">Nyquist Limit (fₛ/2)</span><span>{dft.nyquist.toFixed(1)} Hz</span></div>
              <div className={dft.aliased ? 'text-rose-500 font-semibold' : 'text-emerald-500 font-semibold'}>
                {dft.aliased ? '▲ ALIASING DETECTED (f > fₛ/2)' : '● NYQUIST SATISFIED'}
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-200">
              64-Point DFT Magnitude Spectrum |X[k]| (0 to Nyquist fₛ/2 = {dft.nyquist} Hz)
            </div>
            <svg viewBox="0 0 540 240" className="w-full h-[240px] bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
              <line x1="30" y1="210" x2="510" y2="210" stroke="currentColor" className="text-slate-400/30" />
              {dft.bins.map((b, idx) => {
                const x = 35 + (idx / (dft.bins.length - 1)) * 470;
                const h = Math.min(175, b.mag * 150);
                return (
                  <rect
                    key={idx}
                    x={x - 4}
                    y={210 - h}
                    width="8"
                    height={h}
                    fill={h > 35 ? '#06B6D4' : '#334155'}
                    rx="1"
                  />
                );
              })}
            </svg>
          </div>
        </div>
      )}

      {tool === 'shannon-hamming' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Shannon-Hartley Channel Capacity</h2>
            <div className="space-y-3 text-xs">
              <div><div className="flex justify-between mb-1"><span>Bandwidth B</span><span className="font-mono text-cyan-500">{bwMhz} MHz</span></div><input type="range" min={1} max={100} step={1} value={bwMhz} onChange={(e) => setBwMhz(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
              <div><div className="flex justify-between mb-1"><span>Signal-to-Noise Ratio (SNR)</span><span className="font-mono text-amber-500">{snrDb} dB ({snrLinear.toFixed(1)}×)</span></div><input type="range" min={0} max={45} step={1} value={snrDb} onChange={(e) => setSnrDb(Number(e.target.value))} className="w-full bg-slate-200 dark:bg-slate-800" /></div>
            </div>
            <div className="p-4 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono">
              <div className="text-[11px] text-slate-500">Theoretical Max Throughput C = B log₂(1 + SNR)</div>
              <div className="text-3xl font-semibold text-cyan-500 mt-1">{capacityMbps.toFixed(2)} <span className="text-xs text-slate-400">Mbps</span></div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Hamming(7,4) Single-Error Correcting Code</h2>
            <div>
              <div className="text-xs text-slate-500 mb-1.5">4-Bit Payload Data (click to toggle)</div>
              <div className="flex gap-2">
                {dataBits.map((b, i) => (
                  <button
                    key={i}
                    onClick={() => setDataBits((prev) => prev.map((v, idx) => (idx === i ? (v ^ 1) : v)) as [number, number, number, number])}
                    className="w-12 py-2 font-mono text-sm font-semibold rounded border border-cyan-500/40 bg-cyan-500/10 text-cyan-500"
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1.5">Inject 1-Bit Channel Noise (Bit 1–7, or 0 for clean)</div>
              <div className="flex flex-wrap gap-1.5">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((pos) => (
                  <button
                    key={pos}
                    onClick={() => setFlipPos(pos)}
                    className={`px-2.5 py-1 text-xs font-mono rounded border ${
                      flipPos === pos
                        ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    {pos === 0 ? 'None' : `Bit ${pos}`}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5 font-mono text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex justify-between"><span className="text-slate-500">Encoded 7-bit Frame</span><span className="text-cyan-500">{hamming.code.join(' ')}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Received Frame</span><span className="text-amber-500">{hamming.rx.join(' ')}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Detected Syndrome</span><span className="text-emerald-500">{hamming.syndrome === 0 ? '0 (No Error)' : `Bit ${hamming.syndrome} Flipped & Corrected`}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
