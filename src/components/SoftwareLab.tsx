import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw, Shuffle } from 'lucide-react';

type SWTool = 'pathfinding' | 'ieee754' | 'regex';
type PathAlgo = 'astar' | 'dijkstra' | 'bfs' | 'dfs';

const ROWS = 13;
const COLS = 22;

export default function SoftwareLab() {
  const [tool, setTool] = useState<SWTool>('pathfinding');

  // --- 1. Pathfinding Grid ---
  const [algo, setAlgo] = useState<PathAlgo>('astar');
  const [walls, setWalls] = useState<Set<string>>(() => {
    const s = new Set<string>();
    for (let r = 2; r < 10; r++) s.add(`${r},8`);
    for (let r = 3; r < 12; r++) s.add(`${r},14`);
    return s;
  });
  const startNode = '6,2';
  const goalNode = '6,19';
  const [visitedList, setVisitedList] = useState<string[]>([]);
  const [pathList, setPathList] = useState<string[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const animTimerRef = useRef<number>(0);

  const runPathfinder = () => {
    window.clearInterval(animTimerRef.current);
    setVisitedList([]);
    setPathList([]);

    const parse = (k: string) => k.split(',').map(Number) as [number, number];
    const [gr, gc] = parse(goalNode);
    const h = (k: string) => {
      const [r, c] = parse(k);
      return Math.abs(r - gr) + Math.abs(c - gc);
    };

    const frontier: Array<{ key: string; prio: number }> = [{ key: startNode, prio: 0 }];
    const cameFrom = new Map<string, string | null>([[startNode, null]]);
    const costSoFar = new Map<string, number>([[startNode, 0]]);
    const visitedOrder: string[] = [];
    const seen = new Set<string>();

    while (frontier.length > 0) {
      let currentKey: string;
      if (algo === 'dfs') {
        currentKey = frontier.pop()!.key;
      } else if (algo === 'bfs') {
        currentKey = frontier.shift()!.key;
      } else {
        frontier.sort((a, b) => a.prio - b.prio);
        currentKey = frontier.shift()!.key;
      }

      if (seen.has(currentKey)) continue;
      seen.add(currentKey);
      visitedOrder.push(currentKey);
      if (currentKey === goalNode) break;

      const [r, c] = parse(currentKey);
      const neighbors = [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ];
      for (const [nr, nc] of neighbors) {
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
        const nk = `${nr},${nc}`;
        if (walls.has(nk)) continue;
        const newCost = (costSoFar.get(currentKey) ?? 0) + 1;
        if (!costSoFar.has(nk) || newCost < costSoFar.get(nk)!) {
          costSoFar.set(nk, newCost);
          const prio = algo === 'astar' ? newCost + h(nk) : newCost;
          frontier.push({ key: nk, prio });
          cameFrom.set(nk, currentKey);
        }
      }
    }

    const finalPath: string[] = [];
    if (cameFrom.has(goalNode)) {
      let cur: string | null = goalNode;
      while (cur) {
        finalPath.unshift(cur);
        cur = cameFrom.get(cur) ?? null;
      }
    }

    setIsAnimating(true);
    let idx = 0;
    animTimerRef.current = window.setInterval(() => {
      idx += 3;
      if (idx >= visitedOrder.length) {
        setVisitedList(visitedOrder);
        setPathList(finalPath);
        setIsAnimating(false);
        window.clearInterval(animTimerRef.current);
      } else {
        setVisitedList(visitedOrder.slice(0, idx));
      }
    }, 18);
  };

  useEffect(() => () => window.clearInterval(animTimerRef.current), []);

  const toggleWall = (key: string) => {
    if (key === startNode || key === goalNode) return;
    setWalls((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const generateRandomMaze = () => {
    window.clearInterval(animTimerRef.current);
    setVisitedList([]);
    setPathList([]);
    const next = new Set<string>();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const k = `${r},${c}`;
        if (k !== startNode && k !== goalNode && Math.random() < 0.27) next.add(k);
      }
    }
    setWalls(next);
  };

  // --- 2. IEEE-754 Float32 Bit Inspector ---
  const [floatInput, setFloatInput] = useState('0.1');
  const [bits, setBits] = useState<number[]>(() => {
    const buf = new ArrayBuffer(4);
    new DataView(buf).setFloat32(0, 0.1, false);
    const u = new DataView(buf).getUint32(0, false);
    return Array.from({ length: 32 }, (_, i) => (u >>> (31 - i)) & 1);
  });

  const updateBitsFromFloat = (val: number) => {
    const buf = new ArrayBuffer(4);
    new DataView(buf).setFloat32(0, val, false);
    const u = new DataView(buf).getUint32(0, false);
    setBits(Array.from({ length: 32 }, (_, i) => (u >>> (31 - i)) & 1));
  };

  const ieeeInfo = useMemo(() => {
    let uint = 0;
    for (let i = 0; i < 32; i++) {
      uint = (uint << 1) | bits[i];
    }
    uint = uint >>> 0;
    const buf = new ArrayBuffer(4);
    const dv = new DataView(buf);
    dv.setUint32(0, uint, false);
    const f32 = dv.getFloat32(0, false);
    const i32 = dv.getInt32(0, false);

    const signBit = bits[0];
    const expBits = bits.slice(1, 9).join('');
    const fracBits = bits.slice(9).join('');
    const expRaw = parseInt(expBits, 2);
    const expUnbiased = expRaw === 0 ? -126 : expRaw - 127;
    const hex = '0x' + uint.toString(16).toUpperCase().padStart(8, '0');
    const classification =
      expRaw === 255
        ? parseInt(fracBits, 2) === 0
          ? signBit ? '−Infinity' : '+Infinity'
          : 'NaN'
        : expRaw === 0
          ? parseInt(fracBits, 2) === 0
            ? signBit ? '−0.0' : '+0.0'
            : 'Subnormal'
          : 'Normalized';

    return { signBit, expBits, fracBits, expRaw, expUnbiased, f32, i32, uint, hex, classification };
  }, [bits]);

  // --- 3. Live Regex Workbench ---
  const [regexPattern, setRegexPattern] = useState('(?<protocol>https?)://(?<host>[a-zA-Z0-9.-]+)(?<path>/[^\\s]*)?');
  const [regexFlags, setRegexFlags] = useState('g');
  const [regexText, setRegexText] = useState(
    'Endpoints:\nhttps://api.superstudy.edu/v2/quantum\nhttp://localhost:3000/lab/relativity\ninvalid-url.local',
  );

  const regexMatches = useMemo(() => {
    try {
      const re = new RegExp(regexPattern, regexFlags.includes('g') ? regexFlags : regexFlags + 'g');
      const matches: Array<{ full: string; index: number; groups: Record<string, string> | undefined; captures: string[] }> = [];
      let m: RegExpExecArray | null;
      let guard = 0;
      while ((m = re.exec(regexText)) !== null && guard++ < 100) {
        matches.push({
          full: m[0],
          index: m.index,
          groups: m.groups,
          captures: m.slice(1),
        });
        if (m[0] === '') re.lastIndex++;
      }
      return { error: null as string | null, matches };
    } catch (err) {
      return { error: (err as Error).message, matches: [] };
    }
  }, [regexPattern, regexFlags, regexText]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Software Engineering Workbench
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Graph pathfinding visualizer · IEEE-754 binary32 bit inspector · Live Regex capture engine
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'pathfinding', label: 'Graph Pathfinding' },
            { id: 'ieee754', label: 'IEEE-754 Bit Inspector' },
            { id: 'regex', label: 'Regex Workbench' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTool(tab.id as SWTool)}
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

      {/* TOOL 1: PATHFINDING */}
      {tool === 'pathfinding' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-4 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Search Algorithm
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['astar', 'A* Search (Optimal)'],
                    ['dijkstra', 'Dijkstra (Weighted)'],
                    ['bfs', 'Breadth-First (BFS)'],
                    ['dfs', 'Depth-First (DFS)'],
                  ] as [PathAlgo, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => setAlgo(id)}
                    className={`px-2.5 py-2 text-xs font-medium rounded border text-left transition-colors ${
                      algo === id
                        ? 'border-cyan-500 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={runPathfinder}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-cyan-600 hover:bg-cyan-500 text-white"
              >
                <Play className="w-3.5 h-3.5" />
                {isAnimating ? 'Restart' : 'Run Search'}
              </button>
              <button
                onClick={generateRandomMaze}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Random Obstacles
              </button>
              <button
                onClick={() => {
                  window.clearInterval(animTimerRef.current);
                  setWalls(new Set());
                  setVisitedList([]);
                  setPathList([]);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                title="Clear grid"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Nodes Explored</span>
                <span className="text-cyan-500 font-semibold">{visitedList.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Shortest Path Steps</span>
                <span className="text-amber-500 font-semibold">
                  {pathList.length > 0 ? pathList.length - 1 : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Time Complexity</span>
                <span className="text-slate-700 dark:text-slate-300">
                  {algo === 'astar' || algo === 'dijkstra' ? 'O((V + E) log V)' : 'O(V + E)'}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Click or drag on grid cells to toggle obstacle walls between Start (Emerald) and Goal (Amber).
            </p>
          </div>

          <div
            className="lg:col-span-8 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4 select-none"
            onMouseUp={() => setIsDrawing(false)}
            onMouseLeave={() => setIsDrawing(false)}
          >
            <div
              className="grid gap-[2px]"
              style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: ROWS * COLS }, (_, idx) => {
                const r = Math.floor(idx / COLS);
                const c = idx % COLS;
                const k = `${r},${c}`;
                const isStart = k === startNode;
                const isGoal = k === goalNode;
                const isWall = walls.has(k);
                const isPath = pathList.includes(k);
                const isVisited = visitedList.includes(k);

                let cls = 'bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800';
                if (isStart) cls = 'bg-emerald-500';
                else if (isGoal) cls = 'bg-amber-500';
                else if (isWall) cls = 'bg-slate-700 dark:bg-slate-500';
                else if (isPath) cls = 'bg-amber-400';
                else if (isVisited) cls = 'bg-cyan-500/45';

                return (
                  <button
                    key={k}
                    onMouseDown={() => {
                      setIsDrawing(true);
                      toggleWall(k);
                    }}
                    onMouseEnter={() => {
                      if (isDrawing) toggleWall(k);
                    }}
                    aria-label={`Grid cell ${r},${c}`}
                    className={`aspect-square rounded-[2px] transition-colors ${cls}`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TOOL 2: IEEE-754 BIT INSPECTOR */}
      {tool === 'ieee754' && (
        <div className="bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-5">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                Decimal Value (Float32)
              </label>
              <input
                type="text"
                value={floatInput}
                onChange={(e) => {
                  setFloatInput(e.target.value);
                  const n = Number(e.target.value);
                  if (e.target.value.trim() !== '' && !Number.isNaN(n)) {
                    updateBitsFromFloat(n);
                  } else if (e.target.value.trim().toLowerCase() === 'nan') {
                    updateBitsFromFloat(NaN);
                  } else if (e.target.value.trim().toLowerCase() === 'infinity') {
                    updateBitsFromFloat(Infinity);
                  }
                }}
                className="w-full px-3 py-2 text-sm font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['0.1', '0.15625', '-42.625', '3.1415927', 'Infinity', 'NaN'].map((preset) => (
                <button
                  key={preset}
                  onClick={() => {
                    setFloatInput(preset);
                    updateBitsFromFloat(Number(preset));
                  }}
                  className="px-2.5 py-2 text-xs font-mono rounded border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-cyan-500"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* 32 Bit Toggles */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-slate-500 dark:text-slate-400">
                Click any bit (31 → 0) to flip Sign, Exponent, or Mantissa
              </span>
              <div className="flex gap-4 font-mono text-[11px]">
                <span className="text-rose-400">Sign (1)</span>
                <span className="text-cyan-400">Exponent (8)</span>
                <span className="text-amber-400">Mantissa (23)</span>
              </div>
            </div>
            <div className="grid grid-cols-8 sm:grid-cols-16 lg:grid-cols-32 gap-1 font-mono">
              {bits.map((b, i) => {
                const roleColor =
                  i === 0
                    ? 'border-rose-500/60 text-rose-400 bg-rose-500/10'
                    : i <= 8
                      ? 'border-cyan-500/60 text-cyan-400 bg-cyan-500/10'
                      : 'border-amber-500/50 text-amber-400 bg-amber-500/10';
                return (
                  <button
                    key={i}
                    onClick={() =>
                      setBits((prev) => prev.map((v, idx) => (idx === i ? (v ^ 1) : v)))
                    }
                    className={`py-2 rounded border text-center transition-colors ${
                      b === 1 ? roleColor : 'border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50 dark:bg-slate-950'
                    }`}
                  >
                    <div className="text-xs font-semibold">{b}</div>
                    <div className="text-[9px] opacity-60">{31 - i}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
            <div className="p-3.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-[11px] text-slate-500">Exact Float32 Stored</div>
              <div className="text-base font-semibold text-cyan-500 mt-1 break-all">
                {Number.isNaN(ieeeInfo.f32) ? 'NaN' : String(ieeeInfo.f32)}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">{ieeeInfo.classification}</div>
            </div>
            <div className="p-3.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-[11px] text-slate-500">Exponent (Bias 127)</div>
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {ieeeInfo.expRaw} → 2^{ieeeInfo.expUnbiased}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Bits: {ieeeInfo.expBits}</div>
            </div>
            <div className="p-3.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-[11px] text-slate-500">Hexadecimal</div>
              <div className="text-base font-semibold text-amber-500 mt-1">{ieeeInfo.hex}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Big-Endian</div>
            </div>
            <div className="p-3.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-[11px] text-slate-500">Int32 / Uint32 View</div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {ieeeInfo.i32}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">U: {ieeeInfo.uint}</div>
            </div>
          </div>
        </div>
      )}

      {/* TOOL 3: REGEX WORKBENCH */}
      {tool === 'regex' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap gap-3">
              <div className="flex-1 min-w-[240px]">
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Regular Expression Pattern
                </label>
                <input
                  type="text"
                  value={regexPattern}
                  onChange={(e) => setRegexPattern(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-cyan-600 dark:text-cyan-400"
                />
              </div>
              <div className="w-24">
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Flags
                </label>
                <input
                  type="text"
                  value={regexFlags}
                  onChange={(e) => setRegexFlags(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-amber-500"
                />
              </div>
            </div>

            {regexMatches.error && (
              <div className="p-2.5 rounded border border-rose-500/40 bg-rose-500/10 text-xs font-mono text-rose-400">
                Syntax Error: {regexMatches.error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Test Corpus
              </label>
              <textarea
                rows={6}
                value={regexText}
                onChange={(e) => setRegexText(e.target.value)}
                className="w-full p-3 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'URL + Groups', pat: '(?<protocol>https?)://(?<host>[a-zA-Z0-9.-]+)(?<path>/[^\\s]*)?' },
                { label: 'SemVer', pat: '(?<major>\\d+)\\.(?<minor>\\d+)\\.(?<patch>\\d+)' },
                { label: 'IPv4', pat: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b' },
                { label: 'Hex Colors', pat: '#(?:[0-9a-fA-F]{3}){1,2}\\b' },
              ].map((p) => (
                <button
                  key={p.label}
                  onClick={() => setRegexPattern(p.pat)}
                  className="px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-cyan-500"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Extracted Matches ({regexMatches.matches.length})
              </span>
            </div>
            <div className="space-y-2 max-h-[340px] overflow-y-auto">
              {regexMatches.matches.length === 0 ? (
                <div className="text-xs text-slate-500 py-6 text-center">No matches found.</div>
              ) : (
                regexMatches.matches.map((m, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-xs space-y-1"
                  >
                    <div className="flex justify-between">
                      <span className="text-cyan-500 font-semibold">Match #{idx + 1}</span>
                      <span className="text-slate-400">index {m.index}</span>
                    </div>
                    <div className="text-slate-900 dark:text-slate-100 break-all">{m.full}</div>
                    {m.groups && (
                      <div className="pt-1 border-t border-slate-200 dark:border-slate-800 text-[11px] text-amber-500">
                        {Object.entries(m.groups).map(([k, v]) => (
                          <div key={k}>
                            {k}: {v ?? 'undefined'}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
