// Tipos centrales del currículo, ejercicios y progreso.

export type PhaseId = 'f0' | 'f1' | 'f2' | 'f3' | 'f4' | 'f5' | 'f6' | 'f7' | 'f8';

export interface Phase {
  id: PhaseId;
  number: number;
  title: string;
  short: string;
  why: string;
  /** Temario completo planificado de la fase (lo implementado y lo pendiente). */
  syllabus: string[];
  route: string;
}

export interface Skill {
  id: string;
  name: string;
  phase: PhaseId;
  /** Habilidades que deben dominarse antes. */
  prereqs: string[];
  description: string;
}

/** Los 14 pasos pedagógicos que exige la metodología. */
export type SectionKind =
  | 'que'
  | 'paraque'
  | 'porque'
  | 'como'
  | 'analogia'
  | 'visual'
  | 'tecnica'
  | 'ejemplo'
  | 'demo'
  | 'guiado'
  | 'independiente'
  | 'correccion'
  | 'ciber'
  | 'evaluacion';

export const SECTION_LABELS: Record<SectionKind, string> = {
  que: '1. Qué es',
  paraque: '2. Para qué sirve',
  porque: '3. Por qué existe',
  como: '4. Cómo funciona',
  analogia: '5. Analogía cotidiana',
  visual: '6. Explicación visual',
  tecnica: '7. Explicación técnica',
  ejemplo: '8. Ejemplo práctico',
  demo: '9. Demostración interactiva',
  guiado: '10. Ejercicio guiado',
  independiente: '11. Ejercicio independiente',
  correccion: '12. Corrección detallada',
  ciber: '13. Aplicación en ciberseguridad',
  evaluacion: '14. Evaluación de comprensión',
};

export type WidgetId =
  | 'computer-sim'
  | 'bits'
  | 'path-explorer'
  | 'terminal-anatomy'
  | 'permissions'
  | 'python-variables'
  | 'loop-tracer'
  | 'function-machine'
  | 'packet-journey'
  | 'ip-analyzer'
  | 'cia-sorter'
  | 'sql-playground'
  | 'sqli-demo';

export interface LessonSection {
  kind: SectionKind;
  /** Texto en "markdown ligero": párrafos, **negrita**, `código`, listas "- ", bloques ```, y [[termino]] para el glosario. */
  body: string;
  widget?: WidgetId;
  exercises?: Exercise[];
}

export interface Lesson {
  id: string;
  phase: PhaseId;
  module: string;
  title: string;
  minutes: number;
  summary: string;
  /** Habilidades que esta lección enseña (la primera es la principal). */
  skills: string[];
  /** Habilidades que se deben dominar antes de abrirla. */
  requires: string[];
  sections: LessonSection[];
  /** Versión sencilla para «Explícamelo desde cero» (modo sin IA). */
  simple: string;
  /** Versión profunda para «Quiero entenderlo técnicamente» (modo sin IA). */
  deep: string;
}

// ---------- Ejercicios ----------

interface ExerciseBase {
  id: string;
  /** Habilidad que evalúa; los errores se clasifican por este concepto. */
  skill: string;
  prompt: string;
  /** Pistas progresivas: de la más general a la más concreta. */
  hints: string[];
  /** Corrección detallada que se muestra al resolver o al pedir la solución. */
  explanation: string;
}

export interface McqExercise extends ExerciseBase {
  type: 'mcq';
  options: string[];
  answer: number;
  /** Por qué cada opción incorrecta lo es (mismo índice que options). */
  why?: (string | null)[];
}

export interface TextExercise extends ExerciseBase {
  type: 'text';
  /** Respuestas aceptadas (se comparan normalizadas: minúsculas, espacios colapsados). */
  accept: string[];
  placeholder?: string;
  /** Diagnósticos de errores típicos: si la respuesta normalizada coincide, se explica ese error. */
  mistakes?: { match: string; diagnosis: string }[];
}

export interface OrderExercise extends ExerciseBase {
  type: 'order';
  /** Elementos en el orden correcto; se muestran desordenados. */
  items: string[];
}

export interface CodeExercise extends ExerciseBase {
  type: 'code';
  language: 'python';
  starter: string;
  /** Entradas simuladas para input(). */
  stdin?: string[];
  /** Código Python con asserts que se ejecuta tras el del estudiante. Cada línea `# test: nombre` abre una prueba. */
  tests: string;
  solution: string;
}

export interface TerminalExercise extends ExerciseBase {
  type: 'terminal';
  /** Identificador del validador en engine/terminal/checks.ts */
  check: string;
  setup?: string;
}

export type Exercise = McqExercise | TextExercise | OrderExercise | CodeExercise | TerminalExercise;

// ---------- Progreso ----------

export interface ErrorRecord {
  ts: number;
  exerciseId: string;
  skill: string;
  given: string;
  diagnosis: string;
}

export interface SkillState {
  mastery: number; // 0..1
  attempts: number;
  correct: number;
  /** Resultado de los últimos intentos (true = correcto), máximo 10. */
  recent: boolean[];
}

export interface ReviewCard {
  exerciseId: string;
  due: number; // timestamp
  interval: number; // días
  ease: number;
  reps: number;
}

export interface AssessmentRecord {
  id: string;
  title: string;
  ts: number;
  score: number;
  total: number;
}

export interface Progress {
  version: 1;
  createdAt: number;
  name: string;
  theme: 'dark' | 'light';
  skills: Record<string, SkillState>;
  solved: Record<string, { ts: number; hintsUsed: number; firstTry: boolean }>;
  lessonsDone: Record<string, number>;
  sectionsSeen: Record<string, number>;
  missionsDone: Record<string, number>;
  missionState: Record<string, Record<string, unknown>>;
  projectsDone: Record<string, number>;
  ctfSolved: Record<string, number>;
  errors: ErrorRecord[];
  reviews: Record<string, ReviewCard>;
  assessments: AssessmentRecord[];
  /** Segundos de estudio activo por día (YYYY-MM-DD). */
  studySeconds: Record<string, number>;
  weeklyGoalMinutes: number;
  diagnosticDone: boolean;
  code: Record<string, string>;
  achievements: Record<string, number>;
}
