import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, StepForward } from 'lucide-react';
import BlochSphere3D from './BlochSphere3D';
import {
  PotentialType,
  SchrodingerState,
  hydrogenDensityXZ,
  hydrogenRadial,
  initWavepacket,
  measureTransmission,
  stepCrankNicolson,
} from '../utils/physicsEngines';

type QuantumTool = 'schrodinger' | 'bloch' | 'hydrogen';

// Complex 2x2 gate matrices for Bloch sphere
interface ComplexNum {
  re: number;
  im: number;
}
type QubitState = [ComplexNum, ComplexNum];

const cMul = (a: ComplexNum, b: ComplexNum): ComplexNum => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
const cAdd = (a: ComplexNum, b: ComplexNum): ComplexNum => ({
  re: a.re + b.re,
  im: a.im + b.im,
});

const SQRT1_2 = Math.SQRT1_2;
const GATES: Record<string, { label: string; desc: string; m: [[ComplexNum, ComplexNum], [ComplexNum, ComplexNum]] }> = {
  H: {
    label: 'H',
    desc: 'Hadamard',
    m: [
      [{ re: SQRT1_2, im: 0 }, { re: SQRT1_2, im: 0 }],
      [{ re: SQRT1_2, im: 0 }, { re: -SQRT1_2, im: 0 }],
    ],
  },
  X: {
    label: 'X',
    desc: 'Pauli-X (NOT)',
    m: [
      [{ re: 0, im: 0 }, { re: 1, im: 0 }],
      [{ re: 1, im: 0 }, { re: 0, im: 0 }],
    ],
  },
  Y: {
    label: 'Y',
    desc: 'Pauli-Y',
    m: [
      [{ re: 0, im: 0 }, { re: 0, im: -1 }],
      [{ re: 0, im: 1 }, { re: 0, im: 0 }],
    ],
  },
  Z: {
    label: 'Z',
    desc: 'Pauli-Z',
    m: [
      [{ re: 1, im: 0 }, { re: 0, im: 0 }],
      [{ re: 0, im: 0 }, { re: -1, im: 0 }],
    ],
  },
  S: {
    label: 'S',
    desc: 'Phase (π/2)',
    m: [
      [{ re: 1, im: 0 }, { re: 0, im: 0 }],
      [{ re: 0, im: 0 }, { re: 0, im: 1 }],
    ],
  },
  T: {
    label: 'T',
    desc: 'π/8 Gate',
    m: [
      [{ re: 1, im: 0 }, { re: 0, im: 0 }],
      [{ re: 0, im: 0 }, { re: SQRT1_2, im: SQRT1_2 }],
    ],
  },
  Rx: {
    label: 'Rx(π/4)',
    desc: 'X-Rotation π/4',
    m: [
      [{ re: Math.cos(Math.PI / 8), im: 0 }, { re: 0, im: -Math.sin(Math.PI / 8) }],
      [{ re: 0, im: -Math.sin(Math.PI / 8) }, { re: Math.cos(Math.PI / 8), im: 0 }],
    ],
  },
  Ry: {
    label: 'Ry(π/4)',
    desc: 'Y-Rotation π/4',
    m: [
      [{ re: Math.cos(Math.PI / 8), im: 0 }, { re: -Math.sin(Math.PI / 8), im: 0 }],
      [{ re: Math.sin(Math.PI / 8), im: 0 }, { re: Math.cos(Math.PI / 8), im: 0 }],
    ],
  },
};

function applyGate(state: QubitState, gateKey: string): QubitState {
  const m = GATES[gateKey].m;
  return [
    cAdd(cMul(m[0][0], state[0]), cMul(m[0][1], state[1])),
    cAdd(cMul(m[1][0], state[0]), cMul(m[1][1], state[1])),
  ];
}

export default function QuantumLab({ isDark = true }: { isDark?: boolean }) {
  const [tool, setTool] = useState<QuantumTool>('schrodinger');

  // --- 1. Schrödinger 1D State ---
  const [potentialType, setPotentialType] = useState<PotentialType>('single');
  const [energyEv, setEnergyEv] = useState(2.8);
  const [barrierEv, setBarrierEv] = useState(3.2);
  const [barrierWidthNm, setBarrierWidthNm] = useState(0.5);
  const [sigmaNm, setSigmaNm] = useState(0.75);
  const [isPlaying, setIsPlaying] = useState(true);
  const [showComponents, setShowComponents] = useState(true);
  const [qmStats, setQmStats] = useState({ R: 0, T: 0, inside: 0, tFs: 0, norm: 1 });

  const simRef = useRef<SchrodingerState>(
    initWavepacket(260, -8, 8, 2.8, 0.75, 'single', 3.2, 0.5),
  );
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const resetWave = (
    pType = potentialType,
    e = energyEv,
    v0 = barrierEv,
    bw = barrierWidthNm,
    sig = sigmaNm,
  ) => {
    simRef.current = initWavepacket(260, -8, 8, e, sig, pType, v0, bw);
    const m = measureTransmission(simRef.current);
    setQmStats({ R: m.reflection, T: m.transmission, inside: m.inside, tFs: 0, norm: m.totalNorm });
    drawSchrodinger();
  };

  const drawSchrodinger = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const state = simRef.current;
    const w = canvas.width;
    const h = canvas.height;
    const isDark = document.documentElement.classList.contains('dark');

    ctx.fillStyle = isDark ? '#07090E' : '#F8FAFC';
    ctx.fillRect(0, 0, w, h);

    // Coordinate grid
    ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(15, 23, 42, 0.08)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= 16; gx += 2) {
      const px = (gx / 16) * w;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
    }
    const baseY = h * 0.76;
    ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(15, 23, 42, 0.2)';
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.lineTo(w, baseY);
    ctx.stroke();

    // Potential Barrier V(x)
    const maxVPlot = Math.max(6, barrierEv * 1.4, energyEv * 1.4);
    const vScale = (h * 0.6) / maxVPlot;
    ctx.fillStyle = isDark ? 'rgba(245, 158, 11, 0.18)' : 'rgba(217, 119, 6, 0.16)';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (let i = 0; i < state.N; i++) {
      const px = (i / (state.N - 1)) * w;
      const py = baseY - state.V[i] * vScale;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(w, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Incident Energy E reference line
    const eY = baseY - energyEv * vScale;
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = isDark ? 'rgba(34, 211, 238, 0.45)' : 'rgba(2, 132, 199, 0.5)';
    ctx.beginPath();
    ctx.moveTo(0, eY);
    ctx.lineTo(w, eY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Real & Imaginary Wavefunction components
    const ampScale = h * 0.22;
    if (showComponents) {
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let i = 0; i < state.N; i++) {
        const px = (i / (state.N - 1)) * w;
        const py = baseY - state.re[i] * ampScale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
      ctx.beginPath();
      for (let i = 0; i < state.N; i++) {
        const px = (i / (state.N - 1)) * w;
        const py = baseY - state.im[i] * ampScale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Probability Density |ψ(x,t)|²
    const probScale = h * 0.52;
    ctx.fillStyle = isDark ? 'rgba(6, 182, 212, 0.24)' : 'rgba(2, 132, 199, 0.2)';
    ctx.strokeStyle = '#06B6D4';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (let i = 0; i < state.N; i++) {
      const p = state.re[i] * state.re[i] + state.im[i] * state.im[i];
      const px = (i / (state.N - 1)) * w;
      const py = baseY - p * probScale;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(w, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  useEffect(() => {
    if (tool !== 'schrodinger') return;
    let animId = 0;
    let tickCount = 0;
    const loop = () => {
      if (isPlaying) {
        stepCrankNicolson(simRef.current, 0.08, 3);
        if (tickCount % 6 === 0) {
          const m = measureTransmission(simRef.current);
          setQmStats({
            R: m.reflection,
            T: m.transmission,
            inside: m.inside,
            tFs: simRef.current.t,
            norm: m.totalNorm,
          });
        }
        tickCount++;
      }
      drawSchrodinger();
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [tool, isPlaying, barrierEv, energyEv, showComponents]);

  // --- 2. Bloch Sphere Gate Composer ---
  const [gateSeq, setGateSeq] = useState<string[]>(['H', 'T']);
  const [resetCamSignal, setResetCamSignal] = useState(0);

  const qubitEval = useMemo(() => {
    let s: QubitState = [
      { re: 1, im: 0 },
      { re: 0, im: 0 },
    ];
    for (const g of gateSeq) {
      if (GATES[g]) s = applyGate(s, g);
    }
    const a = s[0], b = s[1];
    const p0 = a.re * a.re + a.im * a.im;
    const p1 = b.re * b.re + b.im * b.im;
    // Bloch coordinates: <X> = 2 Re(a* b), <Y> = 2 Im(a* b), <Z> = |a|^2 - |b|^2
    const x = 2 * (a.re * b.re + a.im * b.im);
    const y = 2 * (a.re * b.im - a.im * b.re);
    const z = p0 - p1;
    return { a, b, p0, p1, x, y, z };
  }, [gateSeq]);

  // --- 3. Hydrogen Atomic Orbitals ---
  const [qN, setQN] = useState(3);
  const [qL, setQL] = useState(2);
  const [qM, setQM] = useState(0);
  const orbitalCanvasRef = useRef<HTMLCanvasElement>(null);

  const radialCurve = useMemo(() => {
    const rMax = qN * qN * 2.8 + 4;
    const pts: Array<{ r: number; p: number }> = [];
    let maxP = 1e-6;
    for (let i = 0; i <= 120; i++) {
      const r = (i / 120) * rMax;
      const R = hydrogenRadial(qN, qL, r);
      const p = r * r * R * R;
      if (p > maxP) maxP = p;
      pts.push({ r, p });
    }
    return { pts, maxP, rMax };
  }, [qN, qL]);

  useEffect(() => {
    if (tool !== 'hydrogen') return;
    const canvas = orbitalCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const img = ctx.createImageData(size, size);
    const extent = qN * qN * 2.6 + 3.5;

    const raw = new Float32Array(size * size);
    let maxVal = 1e-12;
    for (let py = 0; py < size; py++) {
      const z = ((size / 2 - py) / (size / 2)) * extent;
      for (let px = 0; px < size; px++) {
        const x = ((px - size / 2) / (size / 2)) * extent;
        const d = hydrogenDensityXZ(qN, qL, qM, x, z);
        raw[py * size + px] = d;
        if (d > maxVal) maxVal = d;
      }
    }

    // Power-compressed scientific cyan-amber density ramp
    for (let idx = 0; idx < size * size; idx++) {
      const v = Math.pow(raw[idx] / maxVal, 0.34);
      let r = 7, g = 9, b = 14;
      if (v < 0.5) {
        const t = v / 0.5;
        r = Math.round(7 + t * 8);
        g = Math.round(9 + t * 145);
        b = Math.round(14 + t * 195);
      } else {
        const t = (v - 0.5) / 0.5;
        r = Math.round(15 + t * 240);
        g = Math.round(154 + t * 86);
        b = Math.round(209 - t * 140);
      }
      const o = idx * 4;
      img.data[o] = r;
      img.data[o + 1] = g;
      img.data[o + 2] = b;
      img.data[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [tool, qN, qL, qM]);

  const deBroglieNm = (1.23984 / Math.sqrt(Math.max(0.01, energyEv * 2 * 511000))) * 1000;
  const orbitalSubshells = ['s', 'p', 'd', 'f'];

  return (
    <div className="space-y-6">
      {/* Sub-tool Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Quantum Mechanics Laboratory
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Unitary Crank-Nicolson wavefunctions · 3D Bloch sphere gates · Hydrogenic eigenstates
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'schrodinger', label: '1D Wavepacket & Tunneling' },
            { id: 'bloch', label: '3D Bloch Sphere' },
            { id: 'hydrogen', label: 'Hydrogen Orbitals' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as QuantumTool)}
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

      {/* TOOL 1: 1D SCHRÖDINGER */}
      {tool === 'schrodinger' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Control Column */}
          <div className="lg:col-span-4 space-y-5 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Potential Profile V(x)
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['single', 'Single Barrier'],
                    ['double', 'Double Barrier'],
                    ['step', 'Potential Step'],
                    ['well', 'Square Well'],
                    ['harmonic', 'Harmonic Trap'],
                  ] as [PotentialType, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => {
                      setPotentialType(id);
                      resetWave(id);
                    }}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded border text-left transition-colors ${
                      potentialType === id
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
                  <span className="text-slate-600 dark:text-slate-300">Electron Energy (E)</span>
                  <span className="font-mono text-cyan-600 dark:text-cyan-400">{energyEv.toFixed(2)} eV</span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={6.5}
                  step={0.1}
                  value={energyEv}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setEnergyEv(val);
                    resetWave(potentialType, val, barrierEv, barrierWidthNm, sigmaNm);
                  }}
                  className="w-full bg-slate-200 dark:bg-slate-800"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-300">Barrier Potential (V₀)</span>
                  <span className="font-mono text-amber-600 dark:text-amber-400">{barrierEv.toFixed(2)} eV</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={7.5}
                  step={0.1}
                  value={barrierEv}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setBarrierEv(val);
                    resetWave(potentialType, energyEv, val, barrierWidthNm, sigmaNm);
                  }}
                  className="w-full bg-slate-200 dark:bg-slate-800"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-300">Barrier Width (a)</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">{barrierWidthNm.toFixed(2)} nm</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1.6}
                  step={0.05}
                  value={barrierWidthNm}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setBarrierWidthNm(val);
                    resetWave(potentialType, energyEv, barrierEv, val, sigmaNm);
                  }}
                  className="w-full bg-slate-200 dark:bg-slate-800"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-300">Wavepacket Spread (σₓ)</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">{sigmaNm.toFixed(2)} nm</span>
                </div>
                <input
                  type="range"
                  min={0.35}
                  max={1.4}
                  step={0.05}
                  value={sigmaNm}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setSigmaNm(val);
                    resetWave(potentialType, energyEv, barrierEv, barrierWidthNm, val);
                  }}
                  className="w-full bg-slate-200 dark:bg-slate-800"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showComponents}
                onChange={(e) => setShowComponents(e.target.checked)}
                className="accent-cyan-500 rounded"
              />
              Overlay Re(ψ) &amp; Im(ψ) phase oscillations
            </label>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setIsPlaying((p) => !p)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-cyan-600 hover:bg-cyan-500 text-white transition-colors"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pause' : 'Simulate'}
              </button>
              <button
                onClick={() => {
                  setIsPlaying(false);
                  stepCrankNicolson(simRef.current, 0.16, 4);
                  const m = measureTransmission(simRef.current);
                  setQmStats({ R: m.reflection, T: m.transmission, inside: m.inside, tFs: simRef.current.t, norm: m.totalNorm });
                  drawSchrodinger();
                }}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                title="Step forward"
              >
                <StepForward className="w-3.5 h-3.5" />
                Step
              </button>
              <button
                onClick={() => resetWave()}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                title="Reset wavepacket"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>

          {/* Viewport + Telemetry */}
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Time-Dependent Schrödinger Equation: iħ ∂ψ/∂t = [−(ħ²/2mₑ) ∂²/∂x² + V(x)] ψ
                </span>
                <div className="flex items-center gap-4 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="text-cyan-500">― |ψ(x,t)|²</span>
                  <span className="text-amber-500">― V(x)</span>
                  {showComponents && <span className="text-emerald-500">― Re(ψ)</span>}
                </div>
              </div>
              <canvas
                ref={canvasRef}
                width={840}
                height={380}
                className="w-full h-[360px] rounded border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Transmission (T)</div>
                <div className="text-2xl font-mono font-semibold text-cyan-600 dark:text-cyan-400 mt-1">
                  {(qmStats.T * 100).toFixed(2)}
                  <span className="text-xs text-slate-400 ml-1">%</span>
                </div>
              </div>
              <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Reflection (R)</div>
                <div className="text-2xl font-mono font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  {(qmStats.R * 100).toFixed(2)}
                  <span className="text-xs text-slate-400 ml-1">%</span>
                </div>
              </div>
              <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">de Broglie λ</div>
                <div className="text-2xl font-mono font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  {deBroglieNm.toFixed(3)}
                  <span className="text-xs text-slate-400 ml-1">nm</span>
                </div>
              </div>
              <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Unitary Norm ∫|ψ|²dx</div>
                <div className="text-2xl font-mono font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                  {qmStats.norm.toFixed(4)}
                  <span className="text-xs text-slate-400 ml-1">t={qmStats.tFs.toFixed(1)}fs</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOOL 2: 3D BLOCH SPHERE */}
      {tool === 'bloch' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-5 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Apply Unitary Quantum Gates (starting from |0⟩)
                </span>
                <button
                  onClick={() => setResetCamSignal((c) => c + 1)}
                  className="text-xs text-cyan-600 dark:text-cyan-400 hover:underline"
                >
                  Reset View
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {Object.entries(GATES).map(([key, g]) => (
                  <button
                    key={key}
                    onClick={() => setGateSeq((seq) => [...seq, key])}
                    className="px-2.5 py-2 text-xs font-mono font-medium rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-cyan-500 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
                    title={g.desc}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Circuit Sequence ({gateSeq.length} gates)
                </span>
                <div className="flex items-center gap-3 text-xs">
                  <button
                    onClick={() => setGateSeq((s) => s.slice(0, -1))}
                    disabled={gateSeq.length === 0}
                    className="text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 disabled:opacity-40"
                  >
                    Undo
                  </button>
                  <button
                    onClick={() => setGateSeq([])}
                    className="text-rose-500 hover:text-rose-400"
                  >
                    Clear |0⟩
                  </button>
                </div>
              </div>
              <div className="min-h-[48px] flex flex-wrap items-center gap-1.5 p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-xs">
                <span className="text-slate-400">|0⟩ →</span>
                {gateSeq.length === 0 ? (
                  <span className="text-slate-500">Identity (ground state)</span>
                ) : (
                  gateSeq.map((g, idx) => (
                    <button
                      key={`${g}-${idx}`}
                      onClick={() => setGateSeq((seq) => seq.filter((_, i) => i !== idx))}
                      title="Click to remove gate"
                      className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30 hover:bg-rose-500/20 hover:text-rose-400 transition-colors"
                    >
                      {g}
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Amplitude α (|0⟩)</span>
                <span className="text-slate-900 dark:text-slate-100">
                  {qubitEval.a.re.toFixed(3)} {qubitEval.a.im >= 0 ? '+' : '−'} {Math.abs(qubitEval.a.im).toFixed(3)}i
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Amplitude β (|1⟩)</span>
                <span className="text-slate-900 dark:text-slate-100">
                  {qubitEval.b.re.toFixed(3)} {qubitEval.b.im >= 0 ? '+' : '−'} {Math.abs(qubitEval.b.im).toFixed(3)}i
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Bloch Vector (⟨X⟩, ⟨Y⟩, ⟨Z⟩)</span>
                <span className="text-cyan-600 dark:text-cyan-400">
                  ({qubitEval.x.toFixed(2)}, {qubitEval.y.toFixed(2)}, {qubitEval.z.toFixed(2)})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">P(|0⟩) Measurement</div>
                <div className="text-xl font-mono font-semibold text-cyan-600 dark:text-cyan-400 mt-0.5">
                  {(qubitEval.p0 * 100).toFixed(1)}%
                </div>
              </div>
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-[11px] text-slate-500">P(|1⟩) Measurement</div>
                <div className="text-xl font-mono font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
                  {(qubitEval.p1 * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 h-[460px]">
            <BlochSphere3D
              blochX={qubitEval.x}
              blochY={qubitEval.y}
              blochZ={qubitEval.z}
              resetSignal={resetCamSignal}
              isDark={isDark}
            />
          </div>
        </div>
      )}

      {/* TOOL 3: HYDROGEN ATOMIC ORBITALS */}
      {tool === 'hydrogen' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-5 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Principal Quantum Number (n)
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    onClick={() => {
                      setQN(n);
                      if (qL >= n) setQL(n - 1);
                      if (Math.abs(qM) > Math.min(qL, n - 1)) setQM(0);
                    }}
                    className={`py-2 text-xs font-mono font-semibold rounded border transition-colors ${
                      qN === n
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    n={n}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Azimuthal Quantum Number (l)
              </label>
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: qN }, (_, l) => (
                  <button
                    key={l}
                    onClick={() => {
                      setQL(l);
                      if (Math.abs(qM) > l) setQM(0);
                    }}
                    className={`py-2 text-xs font-mono font-semibold rounded border transition-colors ${
                      qL === l
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    l={l} ({orbitalSubshells[l]})
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Magnetic Quantum Number (mₗ)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: 2 * qL + 1 }, (_, i) => i - qL).map((m) => (
                  <button
                    key={m}
                    onClick={() => setQM(m)}
                    className={`px-3 py-1.5 text-xs font-mono font-semibold rounded border transition-colors ${
                      qM === m
                        ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {m > 0 ? `+${m}` : m}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Orbital Designation</span>
                <span className="text-cyan-500 font-semibold">{qN}{orbitalSubshells[qL]} (m={qM})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Energy Eigenvalue Eₙ</span>
                <span className="text-slate-900 dark:text-slate-100">{(-13.6057 / (qN * qN)).toFixed(4)} eV</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Radial Nodes (n−l−1)</span>
                <span className="text-slate-900 dark:text-slate-100">{qN - qL - 1}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Angular Nodes (l)</span>
                <span className="text-slate-900 dark:text-slate-100">{qL}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-3">
                Meridional Slice |ψₙₗₘ(r,θ)|² (x–z plane)
              </div>
              <canvas
                ref={orbitalCanvasRef}
                width={320}
                height={320}
                className="w-full aspect-square rounded border border-slate-200 dark:border-slate-800 bg-[#07090E]"
              />
            </div>

            <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-3">
                Radial Probability Distribution P(r) = r² |Rₙₗ(r)|²
              </div>
              <svg viewBox="0 0 360 260" className="w-full flex-1 bg-slate-50 dark:bg-[#07090E] rounded border border-slate-200 dark:border-slate-800">
                <line x1="36" y1="224" x2="342" y2="224" stroke="currentColor" className="text-slate-400/40" />
                <line x1="36" y1="20" x2="36" y2="224" stroke="currentColor" className="text-slate-400/40" />
                <path
                  d={radialCurve.pts
                    .map((pt, i) => {
                      const x = 36 + (pt.r / radialCurve.rMax) * 300;
                      const y = 224 - (pt.p / radialCurve.maxP) * 190;
                      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke="#06B6D4"
                  strokeWidth="2.2"
                />
                <text x="180" y="248" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
                  Radius r (Bohr radii a₀, max {radialCurve.rMax.toFixed(0)} a₀)
                </text>
              </svg>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
