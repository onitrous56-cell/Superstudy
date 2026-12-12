export type DisciplineCategory =
  | 'ai-studio'
  | 'grade-8-9'
  | 'physics'
  | 'engineering'
  | 'settings';

export type DisciplineId =
  // AI Assistant & Teacher
  | 'ai-assistant'
  // Grade 8-9 High School Foundations
  | 'algebra-89'
  | 'geometry-89'
  | 'motion-89'
  | 'chem-89'
  | 'bio-earth-89'
  // Sciences (Physics, Quantum, Relativity, Materials Chem)
  | 'quantum'
  | 'relativity'
  | 'physics'
  | 'chem-materials'
  // Engineering, CS & Applied Math
  | 'aerospace'
  | 'mechanical'
  | 'electrical'
  | 'hardware'
  | 'control'
  | 'software'
  | 'signal'
  | 'applied-math'
  // Settings & Personalization
  | 'settings';

export type ProfileTrackPreset =
  | 'all'
  | 'grade-8'
  | 'grade-9'
  | 'high-school'
  | 'physics-quantum'
  | 'aero-mech'
  | 'ee-hw'
  | 'sw-math'
  | 'chem-bio';

export interface StudentProfile {
  name: string;
  age: string;
  studying: string;
  institution: string;
  gradeOrMajor: string;
  trackPreset: ProfileTrackPreset;
}

export interface AppSettings {
  unitSystem: 'metric' | 'imperial';
  reducedMotion3D: boolean;
  hintStyle: 'socratic' | 'direct';
  compactDensity: boolean;
  showAllLabs: boolean;
}

export interface DisciplineMeta {
  id: DisciplineId;
  category: DisciplineCategory;
  level: 'AI Tutor' | 'Grade 8–9' | 'University / Engineering' | 'Preferences';
  label: string;
  shortLabel: string;
  description: string;
}

export const CATEGORIES: Array<{ id: DisciplineCategory; label: string; defaultTab: DisciplineId }> = [
  { id: 'ai-studio', label: 'AI Tutor', defaultTab: 'ai-assistant' },
  { id: 'grade-8-9', label: 'Grade 8–9', defaultTab: 'algebra-89' },
  { id: 'physics', label: 'Sciences', defaultTab: 'quantum' },
  { id: 'engineering', label: 'Engineering', defaultTab: 'aerospace' },
  { id: 'settings', label: 'Settings', defaultTab: 'settings' },
];

export const DISCIPLINES: DisciplineMeta[] = [
  {
    id: 'ai-assistant',
    category: 'ai-studio',
    level: 'AI Tutor',
    label: 'AI Vision Solver, Diagram Studio & Teacher',
    shortLabel: 'AI Studio & Teacher',
    description: 'Upload question images for solutions, generate study diagrams, or learn step-by-step with Teacher Mode',
  },
  // Grade 8-9 High School Foundations
  {
    id: 'algebra-89',
    category: 'grade-8-9',
    level: 'Grade 8–9',
    label: 'Algebra & Graphing Studio',
    shortLabel: 'Algebra & Graphs',
    description: 'Linear slope-intercept explorer, step-by-step quadratic solver, and 2×2 equation systems',
  },
  {
    id: 'geometry-89',
    category: 'grade-8-9',
    level: 'Grade 8–9',
    label: 'Geometry & 3D Trigonometry Lab',
    shortLabel: 'Geometry & 3D',
    description: 'Pythagorean & SOH-CAH-TOA right triangles, interactive 3D solids, and grid transformations',
  },
  {
    id: 'motion-89',
    category: 'grade-8-9',
    level: 'Grade 8–9',
    label: 'Motion, Forces & Energy Lab',
    shortLabel: 'Forces & Motion',
    description: 'Projectile motion cannon, Newton free-body ramp simulator, and roller-coaster energy conservation',
  },
  {
    id: 'chem-89',
    category: 'grade-8-9',
    level: 'Grade 8–9',
    label: 'Periodic Table & Intro Chemistry',
    shortLabel: 'Atoms & Chem',
    description: 'Interactive periodic table with Bohr shell models, chemical equation balancer, and density lab',
  },
  {
    id: 'bio-earth-89',
    category: 'grade-8-9',
    level: 'Grade 8–9',
    label: 'Biology, Genetics & Earth Science',
    shortLabel: 'Bio & Earth',
    description: 'Punnett squares, DNA-to-protein codon translator, lunar phases, and Earth axial-tilt seasons',
  },
  // Sciences
  {
    id: 'quantum',
    category: 'physics',
    level: 'University / Engineering',
    label: 'Quantum Mechanics',
    shortLabel: 'Quantum',
    description: 'Time-dependent Schrödinger solver, 3D Bloch sphere gates, and hydrogenic orbitals',
  },
  {
    id: 'relativity',
    category: 'physics',
    level: 'University / Engineering',
    label: 'Spacetime & Relativity',
    shortLabel: 'Relativity',
    description: '3D Schwarzschild curvature, geodesic trajectories, and Minkowski Lorentz frames',
  },
  {
    id: 'physics',
    category: 'physics',
    level: 'University / Engineering',
    label: 'Classical & Optical Physics',
    shortLabel: 'Optics & Thermo',
    description: 'Double-slit wave interference, damped driven oscillators, and thermodynamic PV cycles',
  },
  {
    id: 'chem-materials',
    category: 'physics',
    level: 'University / Engineering',
    label: 'Materials & Physical Chemistry',
    shortLabel: 'Chem & Materials',
    description: 'Acid-base pH titration curves, crystal lattice Bragg diffraction, and unit converter',
  },
  // Engineering, CS & Applied Math
  {
    id: 'aerospace',
    category: 'engineering',
    level: 'University / Engineering',
    label: 'Aerospace Engineering',
    shortLabel: 'Aerospace',
    description: 'Hohmann orbital transfers, Tsiolkovsky rocket staging, and supersonic shock relations',
  },
  {
    id: 'mechanical',
    category: 'engineering',
    level: 'University / Engineering',
    label: 'Mechanical Engineering',
    shortLabel: 'Mechanical',
    description: 'Beam shear & bending moment, Mohr circle stress state, gear trains, and pipe flow',
  },
  {
    id: 'electrical',
    category: 'engineering',
    level: 'University / Engineering',
    label: 'Electrical Engineering',
    shortLabel: 'Electrical',
    description: 'RLC phasor & Bode analyzer, Karnaugh map minimizer, and Op-Amp E24 synthesizer',
  },
  {
    id: 'hardware',
    category: 'engineering',
    level: 'University / Engineering',
    label: 'Hardware & Architecture',
    shortLabel: 'Hardware',
    description: '5-stage CPU pipeline hazard analyzer, PCB microstrip Z₀, and setup/hold timing slack',
  },
  {
    id: 'control',
    category: 'engineering',
    level: 'University / Engineering',
    label: 'Control Systems',
    shortLabel: 'Control Systems',
    description: 'Closed-loop PID step response simulator, transient metrics, and overshoot tuning',
  },
  {
    id: 'software',
    category: 'engineering',
    level: 'University / Engineering',
    label: 'Software Engineering',
    shortLabel: 'Software',
    description: 'Graph pathfinding visualizer, IEEE-754 bit inspector, and live regex workbench',
  },
  {
    id: 'signal',
    category: 'engineering',
    level: 'University / Engineering',
    label: 'Signal & Information Theory',
    shortLabel: 'Signal & Info',
    description: 'Real-time DFT spectrum & Nyquist aliasing lab, Shannon capacity, and Hamming(7,4) ECC',
  },
  {
    id: 'applied-math',
    category: 'engineering',
    level: 'University / Engineering',
    label: 'Applied Mathematics',
    shortLabel: 'Applied Math',
    description: 'Matrix & eigensolver, RK4 ODE slope fields, Fourier harmonic synthesis, and integrals',
  },
  {
    id: 'settings',
    category: 'settings',
    level: 'Preferences',
    label: 'Settings & Personalization',
    shortLabel: 'Settings',
    description: 'Theme mode, student profile personalization, curriculum filtering, and AI preferences',
  },
];

export interface PhysicalConstant {
  name: string;
  symbol: string;
  value: string;
  numeric: number;
  unit: string;
  category: 'Quantum' | 'Relativity' | 'Electromagnetism' | 'Thermodynamics';
}

export const PHYSICAL_CONSTANTS: PhysicalConstant[] = [
  { name: 'Speed of light in vacuum', symbol: 'c', value: '2.99792458 × 10⁸', numeric: 299792458, unit: 'm/s', category: 'Relativity' },
  { name: 'Planck constant', symbol: 'h', value: '6.62607015 × 10⁻³⁴', numeric: 6.62607015e-34, unit: 'J·s', category: 'Quantum' },
  { name: 'Reduced Planck constant', symbol: 'ħ', value: '1.054571817 × 10⁻³⁴', numeric: 1.054571817e-34, unit: 'J·s', category: 'Quantum' },
  { name: 'Newtonian gravitation', symbol: 'G', value: '6.67430 × 10⁻¹¹', numeric: 6.6743e-11, unit: 'm³/(kg·s²)', category: 'Relativity' },
  { name: 'Elementary charge', symbol: 'e', value: '1.602176634 × 10⁻¹⁹', numeric: 1.602176634e-19, unit: 'C', category: 'Electromagnetism' },
  { name: 'Electron mass', symbol: 'mₑ', value: '9.1093837015 × 10⁻³¹', numeric: 9.1093837015e-31, unit: 'kg', category: 'Quantum' },
  { name: 'Proton mass', symbol: 'mₚ', value: '1.6726219237 × 10⁻²⁷', numeric: 1.6726219237e-27, unit: 'kg', category: 'Quantum' },
  { name: 'Vacuum permittivity', symbol: 'ε₀', value: '8.8541878128 × 10⁻¹²', numeric: 8.8541878128e-12, unit: 'F/m', category: 'Electromagnetism' },
  { name: 'Vacuum permeability', symbol: 'μ₀', value: '1.2566370621 × 10⁻⁶', numeric: 1.25663706212e-6, unit: 'N/A²', category: 'Electromagnetism' },
  { name: 'Boltzmann constant', symbol: 'k_B', value: '1.380649 × 10⁻²³', numeric: 1.380649e-23, unit: 'J/K', category: 'Thermodynamics' },
  { name: 'Ideal gas constant', symbol: 'R', value: '8.314462618', numeric: 8.314462618, unit: 'J/(mol·K)', category: 'Thermodynamics' },
  { name: 'Bohr radius', symbol: 'a₀', value: '5.291772109 × 10⁻¹¹', numeric: 5.29177210903e-11, unit: 'm', category: 'Quantum' },
];
