import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  GraduationCap,
  Menu,
  ScanText,
  Settings,
  Shapes,
  X,
} from 'lucide-react';
import {
  AppSettings,
  CATEGORIES,
  DISCIPLINES,
  DisciplineCategory,
  DisciplineId,
  StudentProfile,
} from './types/study';
import {
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  TRACK_PRESETS,
  inferTrackFromProfile,
  resolveVisibleDisciplineIds,
} from './utils/personalization';
import AiAssistantLab from './components/AiAssistantLab';
import Algebra89Lab from './components/Algebra89Lab';
import Geometry89Lab from './components/Geometry89Lab';
import Motion89Lab from './components/Motion89Lab';
import Chem89Lab from './components/Chem89Lab';
import BioEarth89Lab from './components/BioEarth89Lab';
import QuantumLab from './components/QuantumLab';
import SpacetimeLab from './components/SpacetimeLab';
import PhysicsLab from './components/PhysicsLab';
import AerospaceLab from './components/AerospaceLab';
import MechanicalLab from './components/MechanicalLab';
import ElectricalLab from './components/ElectricalLab';
import HardwareLab from './components/HardwareLab';
import ControlLab from './components/ControlLab';
import SoftwareLab from './components/SoftwareLab';
import SignalLab from './components/SignalLab';
import AppliedMathLab from './components/AppliedMathLab';
import MaterialsChemLab from './components/MaterialsChemLab';
import SettingsLab from './components/SettingsLab';
import FormulaDrawer from './components/FormulaDrawer';

function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('superstudy_theme_v1');
      return saved === null ? true : saved === 'dark';
    } catch {
      return true;
    }
  });
  const [profile, setProfile] = useState<StudentProfile>(() =>
    loadStoredJson<StudentProfile>('superstudy_profile_v1', DEFAULT_PROFILE),
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadStoredJson<AppSettings>('superstudy_settings_v1', DEFAULT_SETTINGS),
  );

  const visibleIds = useMemo(
    () => resolveVisibleDisciplineIds(profile, settings),
    [profile, settings],
  );

  const defaultHomeLab = useMemo<DisciplineId>(() => {
    if (visibleIds.has('quantum')) return 'quantum';
    if (visibleIds.has('algebra-89')) return 'algebra-89';
    const firstLab = DISCIPLINES.find(
      (d) => visibleIds.has(d.id) && d.id !== 'settings' && d.id !== 'ai-assistant',
    );
    return firstLab ? firstLab.id : 'ai-assistant';
  }, [visibleIds]);

  const [activeDiscipline, setActiveDiscipline] = useState<DisciplineId>(defaultHomeLab);
  const [aiMode, setAiMode] = useState<'solve-image' | 'diagram' | 'teacher'>('solve-image');
  const [expandedCat, setExpandedCat] = useState<DisciplineCategory>(() => {
    const meta = DISCIPLINES.find((d) => d.id === defaultHomeLab);
    return meta ? meta.category : 'grade-8-9';
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('superstudy_theme_v1', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-3d', settings.reducedMotion3D);
    try {
      localStorage.setItem('superstudy_settings_v1', JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem('superstudy_profile_v1', JSON.stringify(profile));
    } catch {
      // ignore storage errors
    }
  }, [profile]);

  // If the student updates their profile and the current lab is now out-of-scope, jump to a relevant lab
  useEffect(() => {
    if (!visibleIds.has(activeDiscipline)) {
      setActiveDiscipline(defaultHomeLab);
      const meta = DISCIPLINES.find((d) => d.id === defaultHomeLab);
      if (meta) setExpandedCat(meta.category);
    }
  }, [visibleIds, activeDiscipline, defaultHomeLab]);

  const visibleCategories = useMemo(
    () =>
      CATEGORIES.filter((cat) => {
        if (cat.id === 'ai-studio' || cat.id === 'settings') return true;
        return DISCIPLINES.some((d) => d.category === cat.id && visibleIds.has(d.id));
      }),
    [visibleIds],
  );

  const activeMeta = DISCIPLINES.find((d) => d.id === activeDiscipline) ?? DISCIPLINES[0];
  const effectiveTrack = inferTrackFromProfile(profile);
  const trackMeta = TRACK_PRESETS.find((t) => t.id === effectiveTrack) ?? TRACK_PRESETS[0];

  const selectDiscipline = (id: DisciplineId) => {
    if (!visibleIds.has(id)) return;
    const meta = DISCIPLINES.find((d) => d.id === id);
    setActiveDiscipline(id);
    if (meta) setExpandedCat(meta.category);
    setMobileNavOpen(false);
  };

  const selectCategory = (catId: DisciplineCategory, defaultTab: DisciplineId) => {
    if (visibleIds.has(defaultTab)) {
      selectDiscipline(defaultTab);
      return;
    }
    const firstInCat = DISCIPLINES.find((d) => d.category === catId && visibleIds.has(d.id));
    if (firstInCat) selectDiscipline(firstInCat.id);
  };

  const openAiMode = (m: 'solve-image' | 'diagram' | 'teacher') => {
    setAiMode(m);
    setActiveDiscipline('ai-assistant');
    setExpandedCat('ai-studio');
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#07090E] dark:text-slate-100 transition-colors">
      {/* Strict 3-Zone Single-Row Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#07090E]/95 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              selectDiscipline(defaultHomeLab);
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            Super Study
          </a>

          {/* Zone 2: Filtered single-line category links (includes Settings) */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Study tracks">
            {visibleCategories.map((cat) => {
              const active = activeMeta.category === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => selectCategory(cat.id, cat.defaultTab)}
                  className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-cyan-500 ${
                    active
                      ? 'text-cyan-600 dark:text-cyan-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {cat.label}
                  {active && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-cyan-500" />}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="px-4 py-2 text-xs font-medium rounded-md bg-cyan-600 hover:bg-cyan-500 text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              Formula Sheet
            </button>
          </div>
        </div>
      </header>

      {/* Main 2-Column Decluttered Stage */}
      <main
        className={`flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 ${
          settings.compactDensity ? 'py-3' : 'py-5'
        }`}
      >
        {/* Mobile Controls Bar (Hidden on Desktop) */}
        <div className="flex lg:hidden items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setMobileNavOpen((o) => !o)}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D121B] text-slate-800 dark:text-slate-200"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span>{activeMeta.shortLabel}</span>
          </button>

          <button
            onClick={() => selectDiscipline('settings')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors ${
              activeDiscipline === 'settings'
                ? 'border-cyan-500 bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D121B] text-slate-700 dark:text-slate-200'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-6 items-start">
          {/* Left Column: AI Tools + Filtered Subject Navigator + Settings Tab */}
          <aside
            className={`${
              mobileNavOpen ? 'block' : 'hidden'
            } lg:block lg:sticky lg:top-20 space-y-4`}
          >
            {/* AI Tutor & Image Studio Quick Actions */}
            <div className="studio-card bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-3 space-y-1.5">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-1 pb-1">
                AI Learning Tools
              </div>
              <button
                onClick={() => openAiMode('teacher')}
                className={`w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-md text-left transition-colors ${
                  activeDiscipline === 'ai-assistant' && aiMode === 'teacher'
                    ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                <span className="truncate">Step-by-Step Teacher</span>
              </button>
              <button
                onClick={() => openAiMode('solve-image')}
                className={`w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-md text-left transition-colors ${
                  activeDiscipline === 'ai-assistant' && aiMode === 'solve-image'
                    ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                <ScanText className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">Question Image Solver</span>
              </button>
              <button
                onClick={() => openAiMode('diagram')}
                className={`w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-md text-left transition-colors ${
                  activeDiscipline === 'ai-assistant' && aiMode === 'diagram'
                    ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                <Shapes className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="truncate">Diagram Generator</span>
              </button>
            </div>

            {/* Organized Collapsible Simulation Tracks (Filtered by Student Profile) */}
            <div className="studio-card bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-2 space-y-1">
              {visibleCategories
                .filter((c) => c.id !== 'ai-studio' && c.id !== 'settings')
                .map((cat) => {
                  const labs = DISCIPLINES.filter(
                    (d) => d.category === cat.id && visibleIds.has(d.id),
                  );
                  const isOpen = expandedCat === cat.id;
                  const hasActive = labs.some((l) => l.id === activeDiscipline);
                  return (
                    <div
                      key={cat.id}
                      className="border-b last:border-b-0 border-slate-100 dark:border-slate-800/70 pb-1 last:pb-0"
                    >
                      <button
                        onClick={() => setExpandedCat(isOpen ? 'ai-studio' : cat.id)}
                        className={`w-full flex items-center justify-between px-2.5 py-2 text-xs font-semibold rounded-md transition-colors ${
                          hasActive
                            ? 'text-cyan-600 dark:text-cyan-400'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
                        }`}
                      >
                        <span>{cat.label}</span>
                        {isOpen ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="mt-0.5 space-y-0.5 pl-1">
                          {labs.map((lab) => {
                            const active = lab.id === activeDiscipline;
                            return (
                              <button
                                key={lab.id}
                                onClick={() => selectDiscipline(lab.id)}
                                className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md transition-colors truncate ${
                                  active
                                    ? 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-400 font-medium'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-slate-900/70'
                                }`}
                              >
                                {lab.shortLabel}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>

            {/* Settings & Personalization Tab Button */}
            <div className="studio-card bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-3 space-y-2">
              <button
                onClick={() => selectDiscipline('settings')}
                className={`w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-md text-left transition-colors ${
                  activeDiscipline === 'settings'
                    ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                <Settings className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                <span className="truncate">Settings &amp; Profile</span>
              </button>
              <div className="px-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                <div className="font-medium text-slate-700 dark:text-slate-300 truncate">
                  {profile.name.trim() || 'Default Student Profile'}
                </div>
                <div className="truncate">
                  {profile.gradeOrMajor.trim() || trackMeta.label}
                </div>
              </div>
            </div>
          </aside>

          {/* Right Column: Main Simulation, AI & Settings Stage */}
          <section className="min-w-0">
            {activeDiscipline === 'ai-assistant' && (
              <AiAssistantLab
                isDark={isDark}
                initialMode={aiMode}
                profile={profile}
                settings={settings}
                onOpenSettings={() => selectDiscipline('settings')}
              />
            )}
            {activeDiscipline === 'settings' && (
              <SettingsLab
                isDark={isDark}
                onSetIsDark={setIsDark}
                profile={profile}
                onChangeProfile={setProfile}
                settings={settings}
                onChangeSettings={setSettings}
                visibleIds={visibleIds}
                onJumpToLab={selectDiscipline}
              />
            )}
            {activeDiscipline === 'algebra-89' && visibleIds.has('algebra-89') && <Algebra89Lab />}
            {activeDiscipline === 'geometry-89' && visibleIds.has('geometry-89') && (
              <Geometry89Lab isDark={isDark} />
            )}
            {activeDiscipline === 'motion-89' && visibleIds.has('motion-89') && <Motion89Lab />}
            {activeDiscipline === 'chem-89' && visibleIds.has('chem-89') && <Chem89Lab />}
            {activeDiscipline === 'bio-earth-89' && visibleIds.has('bio-earth-89') && (
              <BioEarth89Lab />
            )}
            {activeDiscipline === 'quantum' && visibleIds.has('quantum') && (
              <QuantumLab isDark={isDark} />
            )}
            {activeDiscipline === 'relativity' && visibleIds.has('relativity') && (
              <SpacetimeLab isDark={isDark} />
            )}
            {activeDiscipline === 'physics' && visibleIds.has('physics') && <PhysicsLab />}
            {activeDiscipline === 'aerospace' && visibleIds.has('aerospace') && <AerospaceLab />}
            {activeDiscipline === 'mechanical' && visibleIds.has('mechanical') && <MechanicalLab />}
            {activeDiscipline === 'electrical' && visibleIds.has('electrical') && <ElectricalLab />}
            {activeDiscipline === 'hardware' && visibleIds.has('hardware') && <HardwareLab />}
            {activeDiscipline === 'control' && visibleIds.has('control') && <ControlLab />}
            {activeDiscipline === 'software' && visibleIds.has('software') && <SoftwareLab />}
            {activeDiscipline === 'signal' && visibleIds.has('signal') && <SignalLab />}
            {activeDiscipline === 'applied-math' && visibleIds.has('applied-math') && (
              <AppliedMathLab />
            )}
            {activeDiscipline === 'chem-materials' && visibleIds.has('chem-materials') && (
              <MaterialsChemLab />
            )}
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-4 px-4 sm:px-6 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>
            Super Study{profile.name.trim() ? ` · ${profile.name.trim()}` : ''} —{' '}
            {profile.gradeOrMajor.trim() || trackMeta.label}
          </span>
          <span>
            {activeMeta.level} · {activeMeta.label}
          </span>
        </div>
      </footer>

      <FormulaDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        visibleIds={visibleIds}
        showAllLabs={settings.showAllLabs}
      />
    </div>
  );
}
