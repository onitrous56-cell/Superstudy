import { ClipboardEvent, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  GraduationCap,
  HelpCircle,
  ImagePlus,
  Loader2,
  RotateCcw,
  ScanText,
  Send,
  Shapes,
  Trash2,
} from 'lucide-react';
import { AppSettings, StudentProfile } from '../types/study';
import {
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  getAiStudyLevel,
  inferTrackFromProfile,
} from '../utils/personalization';

type AiMode = 'solve-image' | 'diagram' | 'teacher';
type StudyLevel = 'Grade 8–9' | 'University / Engineering';

interface DiagramResult {
  title: string;
  caption: string;
  keyFormulas: string[];
  svgCode: string;
}

interface TutorStep {
  stepNumber: number;
  totalSteps: number;
  stepTitle: string;
  teacherFeedback: string;
  lessonExplanation: string;
  checkpointQuestion: string;
  hint: string;
  isComplete: boolean;
}

interface AiAssistantLabProps {
  isDark?: boolean;
  initialMode?: AiMode;
  profile?: StudentProfile;
  settings?: AppSettings;
  onOpenSettings?: () => void;
}

const HS_TEACHER_PRESETS: Array<{ label: string; topic: string; level: StudyLevel }> = [
  { label: 'Linear Equations (y = mx + b)', topic: 'Solving 3x - 7 = 2x + 5 and graphing slope-intercept form y = mx + b', level: 'Grade 8–9' },
  { label: 'Pythagorean Theorem', topic: 'Finding missing right triangle sides using a² + b² = c²', level: 'Grade 8–9' },
  { label: 'Newton’s 2nd Law (F = ma)', topic: 'Calculating acceleration and net force on an object with friction', level: 'Grade 8–9' },
  { label: 'Balancing Chemical Equations', topic: 'Balancing reactions like CH₄ + O₂ → CO₂ + H₂O step by step', level: 'Grade 8–9' },
  { label: 'Punnett Squares & Genetics', topic: 'Predicting dominant and recessive offspring ratios from Bb × Bb', level: 'Grade 8–9' },
];

const UNI_TEACHER_PRESETS: Array<{ label: string; topic: string; level: StudyLevel }> = [
  { label: 'Quantum Tunneling Barrier', topic: 'How a wavepacket tunnels through a finite potential barrier', level: 'University / Engineering' },
  { label: 'RLC Resonance & Quality Factor', topic: 'Series RLC resonant frequency, impedance phasors, and bandwidth', level: 'University / Engineering' },
  { label: 'Schwarzschild Spacetime Curvature', topic: 'Gravitational time dilation and photon sphere around a black hole', level: 'University / Engineering' },
  { label: 'Beam Bending Moment & Stress', topic: 'Drawing shear/moment diagrams and Mohr circle principal stresses', level: 'University / Engineering' },
  { label: 'Hohmann Orbital Transfer', topic: 'Calculating delta-v burns to transfer between two circular orbits', level: 'University / Engineering' },
];

const HS_DIAGRAM_PRESETS = [
  'Right triangle 3-4-5 labeled with opposite, adjacent, hypotenuse, and theta angle',
  'Bohr atomic diagram of Carbon-12 with 6 protons, 6 neutrons, and 2+4 electron shells',
  'Free body diagram of a box sliding down a 30° ramp showing gravity, normal force, and friction',
  'Linear graph of y = 2x + 1 showing y-intercept (0, 1) and rise-over-run slope triangle',
];

const UNI_DIAGRAM_PRESETS = [
  'Series RLC circuit with AC source, resistor R, inductor L, and capacitor C with phasor triangle',
  'Hohmann orbital transfer ellipse connecting inner circular orbit r1 to outer orbit r2',
  '1D quantum particle tunneling wavepacket passing through a finite rectangular potential barrier V0',
  'Simply supported beam of length L with point load P showing reaction forces R1 and R2',
];

export default function AiAssistantLab({
  isDark = true,
  initialMode = 'solve-image',
  profile = DEFAULT_PROFILE,
  settings = DEFAULT_SETTINGS,
  onOpenSettings,
}: AiAssistantLabProps) {
  const effectiveTrack = inferTrackFromProfile(profile);
  const derivedLevel = getAiStudyLevel(profile);
  const isGrade89 = effectiveTrack === 'grade-8' || effectiveTrack === 'grade-9';

  const [mode, setMode] = useState<AiMode>(initialMode);
  const [level, setLevel] = useState<StudyLevel>(derivedLevel);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    setLevel(derivedLevel);
  }, [derivedLevel]);

  const teacherPresets = useMemo(
    () => (isGrade89 ? HS_TEACHER_PRESETS : effectiveTrack === 'all' || effectiveTrack === 'high-school' ? [...HS_TEACHER_PRESETS.slice(0, 3), ...UNI_TEACHER_PRESETS.slice(0, 3)] : UNI_TEACHER_PRESETS),
    [isGrade89, effectiveTrack],
  );

  const diagramPresets = useMemo(
    () => (isGrade89 ? HS_DIAGRAM_PRESETS : UNI_DIAGRAM_PRESETS),
    [isGrade89],
  );

  // --- Mode 1: Question Image Analyzer & Solver ---
  const [questionText, setQuestionText] = useState('');
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedMime, setUploadedMime] = useState<string>('image/png');
  const [solveLoading, setSolveLoading] = useState(false);
  const [solveAnswer, setSolveAnswer] = useState<string | null>(null);
  const [solveError, setSolveError] = useState<string | null>(null);

  // --- Mode 2: Diagram / Visual Generator ---
  const [diagramPrompt, setDiagramPrompt] = useState(
    isGrade89
      ? HS_DIAGRAM_PRESETS[0]
      : 'Free body diagram of a 5 kg block sliding down a 30° frictionless inclined plane showing gravity, normal force, and weight components',
  );
  const [diagramLoading, setDiagramLoading] = useState(false);
  const [diagramResult, setDiagramResult] = useState<DiagramResult | null>(null);
  const [diagramBlobUrl, setDiagramBlobUrl] = useState<string | null>(null);
  const [diagramError, setDiagramError] = useState<string | null>(null);

  // --- Mode 3: Step-by-Step Teacher Mode ---
  const [teacherTopic, setTeacherTopic] = useState(
    profile.studying.trim()
      ? profile.studying
      : isGrade89
        ? 'Solving 2-step linear equations and slope-intercept graphs'
        : 'Solving quadratic equations using the quadratic formula',
  );
  const [teacherImg, setTeacherImg] = useState<string | null>(null);
  const [teacherMime, setTeacherMime] = useState<string>('image/png');
  const [currentStep, setCurrentStep] = useState<TutorStep | null>(null);
  const [teacherHistory, setTeacherHistory] = useState<Array<{ role: 'teacher' | 'student'; text: string }>>([]);
  const [studentReply, setStudentReply] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [teacherLoading, setTeacherLoading] = useState(false);
  const [teacherError, setTeacherError] = useState<string | null>(null);

  useEffect(() => {
    if (profile.studying.trim()) {
      setTeacherTopic(profile.studying);
    }
  }, [profile.studying]);

  useEffect(() => {
    if (!diagramResult?.svgCode) {
      setDiagramBlobUrl(null);
      return;
    }
    const blob = new Blob([diagramResult.svgCode], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    setDiagramBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [diagramResult]);

  const handleImageFile = (file: File, target: 'solver' | 'teacher') => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      if (target === 'solver') {
        setUploadedPreview(result);
        setUploadedMime(file.type || 'image/png');
        setSolveError(null);
      } else {
        setTeacherImg(result);
        setTeacherMime(file.type || 'image/png');
        setTeacherError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePaste = (e: ClipboardEvent<HTMLDivElement>, target: 'solver' | 'teacher') => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          handleImageFile(file, target);
          break;
        }
      }
    }
  };

  const runQuestionAnalysis = async () => {
    setSolveLoading(true);
    setSolveError(null);
    try {
      const res = await fetch('/api/ai/analyze-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: questionText,
          imageBase64: uploadedPreview || undefined,
          mimeType: uploadedMime,
          level,
          profile,
          settings,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not analyze question');
      setSolveAnswer(data.answer);
    } catch (err) {
      setSolveError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setSolveLoading(false);
    }
  };

  const runDiagramGeneration = async () => {
    setDiagramLoading(true);
    setDiagramError(null);
    try {
      const res = await fetch('/api/ai/generate-diagram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: diagramPrompt,
          style: isDark ? 'dark' : 'light',
          level,
          profile,
          settings,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate diagram');
      setDiagramResult(data);
    } catch (err) {
      setDiagramError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setDiagramLoading(false);
    }
  };

  const downloadSvg = () => {
    if (!diagramBlobUrl) return;
    const a = document.createElement('a');
    a.href = diagramBlobUrl;
    a.download = `${(diagramResult?.title || 'super-study-diagram').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
    a.click();
  };

  const downloadPng = () => {
    if (!diagramBlobUrl) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 800;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 1280, 800);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `${(diagramResult?.title || 'super-study-diagram').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      a.click();
    };
    img.src = diagramBlobUrl;
  };

  const callTutor = async (
    action: 'start' | 'check' | 'hint' | 'next' | 'reveal',
    overrideTopic?: string,
    overrideLevel?: StudyLevel,
  ) => {
    setTeacherLoading(true);
    setTeacherError(null);
    const activeTopic = overrideTopic ?? teacherTopic;
    const activeLevel = overrideLevel ?? level;
    const nextHistory =
      action === 'start'
        ? []
        : studentReply.trim() && action === 'check'
          ? [...teacherHistory, { role: 'student' as const, text: studentReply.trim() }]
          : [...teacherHistory];

    try {
      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: activeTopic,
          level: activeLevel,
          history: nextHistory,
          studentInput: action === 'check' ? studentReply.trim() : '',
          action,
          imageBase64: action === 'start' ? teacherImg || undefined : undefined,
          mimeType: teacherMime,
          profile,
          settings,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Teacher session failed');

      setCurrentStep(data);
      setShowHint(action === 'hint');
      if (action === 'check') setStudentReply('');

      const teacherSummary = `Step ${data.stepNumber}: ${data.stepTitle}. ${data.lessonExplanation} Question: ${data.checkpointQuestion}`;
      setTeacherHistory([...nextHistory, { role: 'teacher', text: teacherSummary }]);
    } catch (err) {
      setTeacherError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setTeacherLoading(false);
    }
  };

  const hasProfile = Boolean(profile.name || profile.gradeOrMajor || profile.institution || profile.studying);

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {profile.name ? `${profile.name}’s AI Study Studio` : 'AI Study Studio & Step-by-Step Teacher'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {hasProfile ? (
              <>
                Tailored for{' '}
                <span className="text-cyan-600 dark:text-cyan-400 font-medium">
                  {profile.gradeOrMajor || level}
                </span>
                {profile.institution ? ` · ${profile.institution}` : ''}
                {profile.studying ? ` · Studying ${profile.studying}` : ''}
                {onOpenSettings && (
                  <>
                    {' · '}
                    <button onClick={onOpenSettings} className="underline hover:text-cyan-500">
                      Edit profile
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                Upload question photos for text &amp; math analysis · Generate STEM diagrams · Learn step-by-step with Teacher Mode
                {onOpenSettings && (
                  <>
                    {' · '}
                    <button onClick={onOpenSettings} className="text-cyan-600 dark:text-cyan-400 underline">
                      Personalize in Settings
                    </button>
                  </>
                )}
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Difficulty / Level Selector */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            {(['Grade 8–9', 'University / Engineering'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setLevel(lvl)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  level === lvl
                    ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          {/* Tool Mode Switcher */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            {[
              { id: 'solve-image', label: 'Question Image Solver', icon: ScanText },
              { id: 'diagram', label: 'Diagram Generator', icon: Shapes },
              { id: 'teacher', label: 'Teacher Mode', icon: GraduationCap },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setMode(tab.id as AiMode)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mode === tab.id
                      ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* MODE 1: QUESTION IMAGE ANALYZER & TEXT SOLVER */}
      {mode === 'solve-image' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Image Upload + Prompt */}
          <div
            onPaste={(e) => handlePaste(e, 'solver')}
            className="lg:col-span-5 studio-card bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                Upload or Paste a Question Image (PNG, JPEG, WEBP)
              </label>
              {uploadedPreview ? (
                <div className="relative rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-[#07090E]">
                  <img
                    src={uploadedPreview}
                    alt="Uploaded study question"
                    className="w-full max-h-[260px] object-contain mx-auto"
                  />
                  <button
                    onClick={() => setUploadedPreview(null)}
                    className="absolute top-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-cyan-500 cursor-pointer transition-colors text-center">
                  <ImagePlus className="w-6 h-6 text-cyan-500" />
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    Click to upload photo or screenshot of a problem
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Or press Ctrl+V / Cmd+V anywhere in this card to paste
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageFile(f, 'solver');
                    }}
                  />
                </label>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Question Text or Instructions (Optional when image attached)
              </label>
              <textarea
                rows={4}
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder={
                  isGrade89
                    ? 'Example: Solve 3x + 5 = 20, or upload a photo of your math/science worksheet...'
                    : 'Example: Read this circuit problem and find the current through R2, or type a physics/math question directly...'
                }
                className="w-full p-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              />
            </div>

            <button
              onClick={runQuestionAnalysis}
              disabled={solveLoading || (!uploadedPreview && !questionText.trim())}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-md bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white transition-colors"
            >
              {solveLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanText className="w-4 h-4" />}
              {solveLoading ? 'Reading & Solving Question...' : 'Analyze Image & Solve'}
            </button>
          </div>

          {/* Right Column: Extracted Problem & Worked Solution */}
          <div className="lg:col-span-7 studio-card bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 min-h-[400px] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Analyzed Problem &amp; Worked Solution
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                {profile.gradeOrMajor || level}
              </span>
            </div>

            {solveError && (
              <div className="p-3.5 rounded border border-rose-500/40 bg-rose-500/10 text-xs text-rose-500 dark:text-rose-400 mb-3">
                {solveError}
              </div>
            )}

            {solveAnswer ? (
              <div className="flex-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200 font-sans">
                {solveAnswer}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-12 text-xs text-slate-500 dark:text-slate-400 space-y-2">
                <ScanText className="w-8 h-8 text-slate-400" />
                <p className="max-w-md">
                  Upload a photo of homework, textbook equations, graphs, or handwritten notes. The AI will read the text and solve it clearly at your{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {profile.gradeOrMajor || level}
                  </strong>{' '}
                  level.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 2: EDUCATIONAL VISUAL & DIAGRAM GENERATOR */}
      {mode === 'diagram' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Prompt + Quick Diagram Ideas */}
          <div className="lg:col-span-4 studio-card bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Describe the STEM Diagram to Generate
              </label>
              <textarea
                rows={4}
                value={diagramPrompt}
                onChange={(e) => setDiagramPrompt(e.target.value)}
                placeholder="Describe forces, geometry shapes, circuits, waves, molecules, or planetary orbits..."
                className="w-full p-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-slate-500">
                Quick Diagram Presets ({isGrade89 ? 'Grade 8–9' : 'STEM'})
              </div>
              {diagramPresets.map((preset) => (
                <button
                  key={preset}
                  onClick={() => setDiagramPrompt(preset)}
                  className="w-full text-left px-2.5 py-2 text-[11px] rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:border-cyan-500 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>

            <button
              onClick={runDiagramGeneration}
              disabled={diagramLoading || !diagramPrompt.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-md bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white transition-colors"
            >
              {diagramLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shapes className="w-4 h-4" />}
              {diagramLoading ? 'Generating Diagram...' : 'Generate Visual Diagram'}
            </button>
          </div>

          {/* Right Column: Generated Graphic Viewport & Formulas */}
          <div className="lg:col-span-8 studio-card bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            {diagramError && (
              <div className="p-3.5 rounded border border-rose-500/40 bg-rose-500/10 text-xs text-rose-500 dark:text-rose-400">
                {diagramError}
              </div>
            )}

            {diagramResult && diagramBlobUrl ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {diagramResult.title}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {diagramResult.caption}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={downloadSvg}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500"
                    >
                      <Download className="w-3.5 h-3.5" />
                      SVG
                    </button>
                    <button
                      onClick={downloadPng}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500"
                    >
                      <Download className="w-3.5 h-3.5" />
                      PNG
                    </button>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-[#07090E]">
                  <img
                    src={diagramBlobUrl}
                    alt={diagramResult.title}
                    className="w-full max-h-[420px] object-contain mx-auto"
                  />
                </div>

                {diagramResult.keyFormulas.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
                    {diagramResult.keyFormulas.map((f, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-cyan-600 dark:text-cyan-400"
                      >
                        {f}
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="min-h-[380px] flex flex-col items-center justify-center text-center px-6 py-12 text-xs text-slate-500 dark:text-slate-400 space-y-2">
                <Shapes className="w-8 h-8 text-slate-400" />
                <p className="max-w-md">
                  Describe any scientific figure, geometric layout, circuit schematic, or physics force diagram on the left to generate a crisp, labeled visual diagram.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 3: SPECIAL STEP-BY-STEP TEACHER MODE */}
      {mode === 'teacher' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Lesson Setup & Presets */}
          <div
            onPaste={(e) => handlePaste(e, 'teacher')}
            className="lg:col-span-4 studio-card bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4"
          >
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Start a Guided 1-on-1 Lesson
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                An interactive teacher walks you through one step at a time, checks your work, and gives hints tailored to {profile.gradeOrMajor || level}.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Topic or Specific Problem
              </label>
              <textarea
                rows={3}
                value={teacherTopic}
                onChange={(e) => setTeacherTopic(e.target.value)}
                placeholder="What should we learn together step by step?"
                className="w-full p-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
                Optional Problem Photo
              </label>
              {teacherImg ? (
                <div className="flex items-center justify-between gap-2 p-2 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs">
                  <span className="truncate text-cyan-600 dark:text-cyan-400">Image attached for lesson</span>
                  <button onClick={() => setTeacherImg(null)} className="text-rose-500 hover:underline shrink-0">
                    Clear
                  </button>
                </div>
              ) : (
                <label className="flex items-center justify-center gap-2 py-2 px-3 rounded border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 hover:border-cyan-500 cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-cyan-500" />
                  Attach question image (or paste)
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageFile(f, 'teacher');
                    }}
                  />
                </label>
              )}
            </div>

            <button
              onClick={() => callTutor('start')}
              disabled={teacherLoading || (!teacherTopic.trim() && !teacherImg)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-md bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white transition-colors"
            >
              {teacherLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <GraduationCap className="w-4 h-4" />}
              {currentStep ? 'Restart Lesson from Step 1' : 'Start Step-by-Step Lesson'}
            </button>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="text-[11px] font-medium text-slate-500">
                Recommended Lesson Topics
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {teacherPresets.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => {
                      setTeacherTopic(p.topic);
                      setLevel(p.level);
                      callTutor('start', p.topic, p.level);
                    }}
                    className="text-left px-2.5 py-2 text-[11px] rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-cyan-500 transition-colors"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Teacher Chalkboard & Student Practice */}
          <div className="lg:col-span-8 studio-card bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-5 min-h-[460px] flex flex-col">
            {teacherError && (
              <div className="p-3.5 rounded border border-rose-500/40 bg-rose-500/10 text-xs text-rose-500 dark:text-rose-400">
                {teacherError}
              </div>
            )}

            {currentStep ? (
              <>
                {/* Step Progress Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <div className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400">
                      Step {currentStep.stepNumber} of {currentStep.totalSteps} · {profile.gradeOrMajor || level}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {currentStep.stepTitle}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: Math.max(1, currentStep.totalSteps) }, (_, i) => (
                      <div
                        key={i}
                        className={`h-1.5 w-7 rounded-full transition-colors ${
                          i + 1 <= currentStep.stepNumber
                            ? 'bg-cyan-500'
                            : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Teacher Feedback */}
                {currentStep.teacherFeedback && (
                  <div className="p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs text-slate-800 dark:text-slate-200">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 mr-1.5">Teacher:</span>
                    {currentStep.teacherFeedback}
                  </div>
                )}

                {/* Core Step Lesson Explanation */}
                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#07090E] space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <BookOpen className="w-4 h-4 text-cyan-500" />
                    Step Concept
                  </div>
                  <div className="text-sm leading-relaxed whitespace-pre-wrap text-slate-800 dark:text-slate-200">
                    {currentStep.lessonExplanation}
                  </div>
                </div>

                {/* Checkpoint Question */}
                <div className="p-4 rounded-lg border border-amber-500/30 bg-amber-500/10 space-y-2">
                  <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                    {currentStep.isComplete ? 'Lesson Mastered!' : 'Your Turn — Checkpoint Question'}
                  </div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {currentStep.checkpointQuestion}
                  </div>
                  {showHint && currentStep.hint && (
                    <div className="pt-2 border-t border-amber-500/20 text-xs text-slate-700 dark:text-slate-300">
                      <strong className="text-amber-600 dark:text-amber-400">Hint:</strong> {currentStep.hint}
                    </div>
                  )}
                </div>

                {/* Student Attempt Input & Action Controls */}
                <div className="mt-auto space-y-3 pt-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={studentReply}
                      onChange={(e) => setStudentReply(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && studentReply.trim() && !teacherLoading) {
                          callTutor('check');
                        }
                      }}
                      placeholder="Type your answer, calculation, or question for the teacher..."
                      className="flex-1 px-3 py-2.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                    />
                    <button
                      onClick={() => callTutor('check')}
                      disabled={teacherLoading || !studentReply.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-md bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white whitespace-nowrap shrink-0"
                    >
                      {teacherLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      Check Answer
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setShowHint((h) => !h)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        {showHint ? 'Hide Hint' : 'Show Hint'}
                      </button>
                      <button
                        onClick={() => callTutor('reveal')}
                        disabled={teacherLoading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500"
                      >
                        Show Worked Step
                      </button>
                      <button
                        onClick={() => callTutor('next')}
                        disabled={teacherLoading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-cyan-500/40 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/20"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Next Step
                      </button>
                    </div>
                    <button
                      onClick={() => {
                        setCurrentStep(null);
                        setTeacherHistory([]);
                        setStudentReply('');
                      }}
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Clear Session
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-14 space-y-3">
                <GraduationCap className="w-10 h-10 text-cyan-500" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Interactive Step-by-Step Teacher Mode
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
                  Pick a recommended topic on the left or enter any problem (with or without an image). Your teacher guides you one step at a time and checks your reasoning along the way.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
