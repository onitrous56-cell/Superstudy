import {
  AppSettings,
  DISCIPLINES,
  DisciplineId,
  ProfileTrackPreset,
  StudentProfile,
} from '../types/study';

export const DEFAULT_PROFILE: StudentProfile = {
  name: '',
  age: '',
  studying: '',
  institution: '',
  gradeOrMajor: '',
  trackPreset: 'all',
};

export const DEFAULT_SETTINGS: AppSettings = {
  unitSystem: 'metric',
  reducedMotion3D: false,
  hintStyle: 'socratic',
  compactDensity: false,
  showAllLabs: false,
};

export const TRACK_PRESETS: Array<{
  id: ProfileTrackPreset;
  label: string;
  gradeLabel: string;
  sampleStudying: string;
  summary: string;
}> = [
  {
    id: 'all',
    label: 'All STEM (Full)',
    gradeLabel: 'All Levels & Engineering',
    sampleStudying: 'Quantum physics, engineering & high school foundations',
    summary: 'Shows all 18 simulation labs across Grade 8–9, Sciences, and Engineering.',
  },
  {
    id: 'grade-8',
    label: '8th Grade',
    gradeLabel: '8th Grade',
    sampleStudying: 'Linear equations, Pythagorean theorem, forces & energy, atoms, genetics',
    summary: 'Tailored strictly for 8th grade math & science—hides university quantum/engineering.',
  },
  {
    id: 'grade-9',
    label: '9th Grade',
    gradeLabel: '9th Grade',
    sampleStudying: 'Quadratics, right triangle trig, Newton laws, periodic table, DNA & Earth science',
    summary: 'Focused on 9th grade algebra, geometry, physical science, and biology.',
  },
  {
    id: 'high-school',
    label: 'High School 10–12',
    gradeLabel: '10th–12th Grade (AP / IB)',
    sampleStudying: 'Pre-calculus, AP Physics, AP Chemistry, introductory programming',
    summary: 'High school foundations plus Classical Physics, Applied Math, Materials Chem, and Software.',
  },
  {
    id: 'physics-quantum',
    label: 'Physics & Quantum',
    gradeLabel: 'B.S. Physics / Quantum',
    sampleStudying: 'Quantum wavefunctions, general relativity, optics, thermodynamics',
    summary: 'Quantum, Relativity, Classical Physics, Applied Math, Signal Theory, and Chem/Materials.',
  },
  {
    id: 'aero-mech',
    label: 'Aero & Mechanical',
    gradeLabel: 'Aerospace / Mechanical Eng',
    sampleStudying: 'Orbital mechanics, propulsion, beam stress, fluid dynamics, control systems',
    summary: 'Aerospace, Mechanical, Control Systems, Classical Physics, Applied Math, and Materials.',
  },
  {
    id: 'ee-hw',
    label: 'EE & Hardware',
    gradeLabel: 'Electrical / Computer Eng',
    sampleStudying: 'RLC circuits, digital logic, CPU pipelines, PCB impedance, PID control',
    summary: 'Electrical, Hardware, Control Systems, Signal Theory, Software, Applied Math, and Physics.',
  },
  {
    id: 'sw-math',
    label: 'Software & Math',
    gradeLabel: 'Computer Science / Applied Math',
    sampleStudying: 'Algorithms, IEEE-754, regex, ODEs, linear algebra, Fourier analysis',
    summary: 'Software, Signal & Info Theory, Applied Math, Hardware, and Control Systems.',
  },
  {
    id: 'chem-bio',
    label: 'Chemistry & Bio',
    gradeLabel: 'Chemistry / Materials / Pre-Med',
    sampleStudying: 'Acid-base titration, crystal lattices, stoichiometry, genetics, codons',
    summary: 'Materials & Physical Chem, Atoms & Periodic Table, Bio & Genetics, Physics, and Math.',
  },
];

const TRACK_LABS: Record<ProfileTrackPreset, DisciplineId[]> = {
  all: DISCIPLINES.map((d) => d.id),
  'grade-8': ['ai-assistant', 'algebra-89', 'geometry-89', 'motion-89', 'chem-89', 'bio-earth-89', 'settings'],
  'grade-9': ['ai-assistant', 'algebra-89', 'geometry-89', 'motion-89', 'chem-89', 'bio-earth-89', 'settings'],
  'high-school': [
    'ai-assistant',
    'algebra-89',
    'geometry-89',
    'motion-89',
    'chem-89',
    'bio-earth-89',
    'physics',
    'applied-math',
    'chem-materials',
    'software',
    'settings',
  ],
  'physics-quantum': [
    'ai-assistant',
    'quantum',
    'relativity',
    'physics',
    'applied-math',
    'signal',
    'chem-materials',
    'settings',
  ],
  'aero-mech': [
    'ai-assistant',
    'aerospace',
    'mechanical',
    'control',
    'physics',
    'applied-math',
    'chem-materials',
    'settings',
  ],
  'ee-hw': [
    'ai-assistant',
    'electrical',
    'hardware',
    'control',
    'signal',
    'software',
    'applied-math',
    'physics',
    'settings',
  ],
  'sw-math': [
    'ai-assistant',
    'software',
    'signal',
    'applied-math',
    'hardware',
    'control',
    'settings',
  ],
  'chem-bio': [
    'ai-assistant',
    'chem-materials',
    'chem-89',
    'bio-earth-89',
    'physics',
    'applied-math',
    'settings',
  ],
};

export function inferTrackFromProfile(profile: StudentProfile): ProfileTrackPreset {
  if (profile.trackPreset && profile.trackPreset !== 'all') {
    return profile.trackPreset;
  }
  const combined = `${profile.gradeOrMajor} ${profile.studying}`.toLowerCase();
  const ageNum = Number(profile.age);

  if (/\b(8th|eighth|grade\s*8|year\s*8)\b/.test(combined) || (Number.isFinite(ageNum) && ageNum > 0 && ageNum <= 13)) {
    return 'grade-8';
  }
  if (/\b(9th|ninth|grade\s*9|year\s*9)\b/.test(combined) || ageNum === 14) {
    return 'grade-9';
  }
  if (/\b(10th|11th|12th|high\s*school|ap\s|ib\s)\b/.test(combined) || (ageNum >= 15 && ageNum <= 17)) {
    return 'high-school';
  }
  if (/\b(quantum|relativity|astrophysics|physics)\b/.test(combined)) {
    return 'physics-quantum';
  }
  if (/\b(aerospace|rocket|orbital|mechanical|fluid|mechatronic)\b/.test(combined)) {
    return 'aero-mech';
  }
  if (/\b(electrical|circuit|electronics|hardware|vlsi|fpga|embedded)\b/.test(combined)) {
    return 'ee-hw';
  }
  if (/\b(software|computer\s*science|cs|coding|programming|math|applied\s*math)\b/.test(combined)) {
    return 'sw-math';
  }
  if (/\b(chem|materials|bio|genetics|medicine|pre-?med)\b/.test(combined)) {
    return 'chem-bio';
  }
  return 'all';
}

export function resolveVisibleDisciplineIds(
  profile: StudentProfile,
  settings: AppSettings,
): Set<DisciplineId> {
  if (settings.showAllLabs) {
    return new Set(DISCIPLINES.map((d) => d.id));
  }
  const track = inferTrackFromProfile(profile);
  const base = new Set<DisciplineId>(TRACK_LABS[track] ?? TRACK_LABS.all);

  // Add targeted labs if student explicitly mentions extra subjects they are studying
  const study = profile.studying.toLowerCase();
  if (/\b(coding|python|javascript|software|regex|algorithm)\b/.test(study)) {
    base.add('software');
  }
  if (/\b(calculus|matrix|matrices|eigen|differential equation|fourier)\b/.test(study)) {
    base.add('applied-math');
  }
  if (/\b(circuit|ohms|capacitor|inductor|logic gate)\b/.test(study) && track !== 'grade-8') {
    base.add('electrical');
  }
  if (/\b(quantum|qubit)\b/.test(study) && track !== 'grade-8' && track !== 'grade-9') {
    base.add('quantum');
  }
  return base;
}

export function isHighSchoolProfile(profile: StudentProfile): boolean {
  const track = inferTrackFromProfile(profile);
  return track === 'grade-8' || track === 'grade-9' || track === 'high-school';
}

export function getAiStudyLevel(profile: StudentProfile): 'Grade 8–9' | 'University / Engineering' {
  const track = inferTrackFromProfile(profile);
  return track === 'grade-8' || track === 'grade-9' ? 'Grade 8–9' : 'University / Engineering';
}
