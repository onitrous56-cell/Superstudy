import { CheckCircle2, Eye, EyeOff, Moon, RotateCcw, Sliders, Sun, User } from 'lucide-react';
import {
  AppSettings,
  DISCIPLINES,
  DisciplineId,
  ProfileTrackPreset,
  StudentProfile,
} from '../types/study';
import {
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  TRACK_PRESETS,
  inferTrackFromProfile,
} from '../utils/personalization';

interface SettingsLabProps {
  isDark: boolean;
  onSetIsDark: (dark: boolean) => void;
  profile: StudentProfile;
  onChangeProfile: (next: StudentProfile) => void;
  settings: AppSettings;
  onChangeSettings: (next: AppSettings) => void;
  visibleIds: Set<DisciplineId>;
  onJumpToLab: (id: DisciplineId) => void;
}

export default function SettingsLab({
  isDark,
  onSetIsDark,
  profile,
  onChangeProfile,
  settings,
  onChangeSettings,
  visibleIds,
  onJumpToLab,
}: SettingsLabProps) {
  const effectiveTrack = inferTrackFromProfile(profile);
  const trackMeta = TRACK_PRESETS.find((t) => t.id === effectiveTrack) ?? TRACK_PRESETS[0];

  const activeWorkbenches = DISCIPLINES.filter(
    (d) => visibleIds.has(d.id) && d.id !== 'settings',
  );
  const hiddenWorkbenches = DISCIPLINES.filter(
    (d) => !visibleIds.has(d.id) && d.id !== 'settings',
  );

  const selectPreset = (presetId: ProfileTrackPreset) => {
    const found = TRACK_PRESETS.find((t) => t.id === presetId)!;
    onChangeProfile({
      ...profile,
      trackPreset: presetId,
      gradeOrMajor: presetId === 'all' ? '' : found.gradeLabel,
      studying: profile.studying.trim() ? profile.studying : found.sampleStudying,
    });
  };

  const resetAll = () => {
    onChangeProfile(DEFAULT_PROFILE);
    onChangeSettings(DEFAULT_SETTINGS);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Settings &amp; Student Personalization
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Customize appearance theme, study preferences, and your academic profile so Super Study and its AI adapt to you
          </p>
        </div>
        <button
          onClick={resetAll}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset All Defaults
        </button>
      </div>

      {/* Dedicated Top Settings Bar (Theme Light/Dark + Units + 3D Motion + AI Teaching Style) */}
      <div className="studio-card bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Light & Dark Theme Switcher inside the Settings Bar */}
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Appearance Theme
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <button
                onClick={() => onSetIsDark(false)}
                className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded transition-colors ${
                  !isDark
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                Light Mode
              </button>
              <button
                onClick={() => onSetIsDark(true)}
                className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded transition-colors ${
                  isDark
                    ? 'bg-slate-800 text-cyan-400 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-cyan-400" />
                Dark Mode
              </button>
            </div>
          </div>

          {/* Measurement Units */}
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Preferred Units (AI &amp; Guides)
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              {(
                [
                  ['metric', 'SI Metric'],
                  ['imperial', 'US / Imperial'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => onChangeSettings({ ...settings, unitSystem: id })}
                  className={`py-2 text-xs font-medium rounded transition-colors ${
                    settings.unitSystem === id
                      ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* 3D Motion Effects */}
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              3D Visual Effects
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <button
                onClick={() => onChangeSettings({ ...settings, reducedMotion3D: false })}
                className={`py-2 text-xs font-medium rounded transition-colors ${
                  !settings.reducedMotion3D
                    ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Full 3D Depth
              </button>
              <button
                onClick={() => onChangeSettings({ ...settings, reducedMotion3D: true })}
                className={`py-2 text-xs font-medium rounded transition-colors ${
                  settings.reducedMotion3D
                    ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Minimal Tilt
              </button>
            </div>
          </div>

          {/* AI Teaching Style */}
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              AI Teacher Guidance Style
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <button
                onClick={() => onChangeSettings({ ...settings, hintStyle: 'socratic' })}
                className={`py-2 text-xs font-medium rounded transition-colors ${
                  settings.hintStyle === 'socratic'
                    ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Socratic Hints
              </button>
              <button
                onClick={() => onChangeSettings({ ...settings, hintStyle: 'direct' })}
                className={`py-2 text-xs font-medium rounded transition-colors ${
                  settings.hintStyle === 'direct'
                    ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Direct Steps
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Column Personalization & Live Workspace Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Student Personalization Form */}
        <div className="lg:col-span-7 studio-card bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-cyan-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Student Profile &amp; Study Track
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Auto-saved locally
            </span>
          </div>

          {/* Quick Grade / Major Track Buttons */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Select Your Current Level or Major (Filters irrelevant labs automatically)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {TRACK_PRESETS.map((preset) => {
                const selected = effectiveTrack === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => selectPreset(preset.id)}
                    className={`px-3 py-2 text-xs font-medium rounded-md border text-left transition-colors ${
                      selected
                        ? 'border-cyan-500 bg-cyan-500/12 text-cyan-600 dark:text-cyan-400'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5 Requested Personalization Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">
                Your Name
              </label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => onChangeProfile({ ...profile, name: e.target.value })}
                placeholder="e.g. Jordan Kim"
                className="w-full px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">
                Age
              </label>
              <input
                type="number"
                min={8}
                max={99}
                value={profile.age}
                onChange={(e) => onChangeProfile({ ...profile, age: e.target.value })}
                placeholder="e.g. 14"
                className="w-full px-3 py-2 font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">
                Grade, College Year, or Major
              </label>
              <input
                type="text"
                value={profile.gradeOrMajor}
                onChange={(e) =>
                  onChangeProfile({
                    ...profile,
                    gradeOrMajor: e.target.value,
                    trackPreset: 'all',
                  })
                }
                placeholder="e.g. 8th Grade or B.S. Electrical Engineering"
                className="w-full px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">
                Where You Are Studying (School / College)
              </label>
              <input
                type="text"
                value={profile.institution}
                onChange={(e) => onChangeProfile({ ...profile, institution: e.target.value })}
                placeholder="e.g. Lincoln Middle School or MIT"
                className="w-full px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">
              What Are You Studying Right Now?
            </label>
            <textarea
              rows={2}
              value={profile.studying}
              onChange={(e) => onChangeProfile({ ...profile, studying: e.target.value })}
              placeholder="e.g. Slope-intercept equations, Pythagorean theorem, balancing chemical equations (or Quantum tunneling, Bode plots)"
              className="w-full p-3 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
            />
          </div>

          {/* Curriculum Filtering Control */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={!settings.showAllLabs}
                onChange={(e) =>
                  onChangeSettings({ ...settings, showAllLabs: !e.target.checked })
                }
                className="accent-cyan-500 w-4 h-4 rounded"
              />
              <span>
                Only show tabs &amp; formulas needed for my grade / major (hide unrelated subjects)
              </span>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.compactDensity}
                onChange={(e) =>
                  onChangeSettings({ ...settings, compactDensity: e.target.checked })
                }
                className="accent-cyan-500 w-4 h-4 rounded"
              />
              <span>Compact spacing</span>
            </label>
          </div>
        </div>

        {/* Right Column: Live Adaptation Summary */}
        <div className="lg:col-span-5 studio-card bg-white dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Sliders className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              How Your Workspace &amp; AI Adapt
            </h2>
          </div>

          <div className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1 text-xs">
            <div className="font-semibold text-cyan-600 dark:text-cyan-400">
              {profile.name ? `Personalized for ${profile.name}` : 'Active Study Track'}{' '}
              {profile.gradeOrMajor ? `· ${profile.gradeOrMajor}` : `· ${trackMeta.label}`}
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              {trackMeta.summary}
            </p>
            {(profile.institution || profile.age) && (
              <div className="text-[11px] font-mono text-slate-500 pt-1">
                {profile.age ? `Age ${profile.age}` : ''}
                {profile.age && profile.institution ? ' · ' : ''}
                {profile.institution}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 mb-2">
              <Eye className="w-3.5 h-3.5" />
              <span>Visible Workbenches ({activeWorkbenches.length})</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {activeWorkbenches.map((d) => (
                <button
                  key={d.id}
                  onClick={() => onJumpToLab(d.id)}
                  className="text-left px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors truncate"
                >
                  {d.shortLabel}
                </button>
              ))}
            </div>
          </div>

          {hiddenWorkbenches.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1.5">
                <EyeOff className="w-3.5 h-3.5" />
                <span>Hidden as Out-of-Scope ({hiddenWorkbenches.length})</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {hiddenWorkbenches.map((d) => d.shortLabel).join(', ')}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
