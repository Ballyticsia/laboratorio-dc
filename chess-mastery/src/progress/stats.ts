import type { Progress } from './store';
import { today } from './store';
import { LESSONS, lessonsById, lessonForConcept } from '../curriculum';
import type { Exercise, Lesson, ModuleId } from '../curriculum/types';
import { dueConcepts, isMastered, weakConcepts } from './learning';

export function overallStats(p: Progress) {
  const cs = Object.values(p.concepts);
  const attempts = cs.reduce((a, c) => a + c.attempts, 0);
  const correct = cs.reduce((a, c) => a + c.correct, 0);
  const hints = cs.reduce((a, c) => a + c.hints, 0);
  const mastered = Object.entries(p.concepts).filter(([, c]) => isMastered(c)).map(([id]) => id);
  const byModule = (mod: ModuleId) => {
    const ids = new Set(LESSONS.filter((l) => l.module === mod).flatMap((l) => conceptsOfLesson(l)));
    const xs = [...ids].map((id) => p.concepts[id]).filter(Boolean);
    return xs.length ? xs.reduce((a, c) => a + c.mastery, 0) / xs.length : null;
  };
  return {
    attempts, correct,
    accuracy: attempts ? correct / attempts : 0,
    hintRate: attempts ? hints / attempts : 0,
    mastered,
    lessonsDone: Object.values(p.lessons).filter((l) => l.status !== 'en-curso').length,
    lessonsMastered: Object.values(p.lessons).filter((l) => l.status === 'dominada').length,
    tactical: byModule('tacticas'),
    strategic: byModule('estrategia'),
    thinking: byModule('pensar'),
    mates: byModule('mate'),
    endgames: byModule('finales'),
    due: dueConcepts(p),
    weak: weakConcepts(p),
  };
}

export function conceptsOfLesson(l: Lesson): string[] {
  const out = new Set([l.concept]);
  for (const s of l.steps) {
    if (s.kind === 'exercise' && s.exercise.concept) out.add(s.exercise.concept);
    if (s.kind === 'assessment') for (const e of s.exercises) if (e.concept) out.add(e.concept);
  }
  return [...out];
}

/** Siguiente lección recomendada: la primera no dominada cuyos requisitos están completados. */
export function recommendedLesson(p: Progress): Lesson | undefined {
  const done = (id: string) => p.lessons[id] && p.lessons[id].status !== 'en-curso';
  const diag = p.diagnostic?.results ?? {};
  return LESSONS.find((l) => {
    const st = p.lessons[l.id]?.status;
    if (st === 'dominada') return false;
    if (l.level === 0 && diag[l.concept] && !st) return false; // el diagnóstico mostró que ya lo sabe
    return (l.requires ?? []).every((r) => done(r) || (lessonsById[r]?.level === 0 && diag[lessonsById[r].concept]));
  });
}

/** Todos los ejercicios de un concepto (para repasos y refuerzo de errores repetidos). */
export function exercisesForConcept(concept: string): { ex: Exercise; lesson: Lesson }[] {
  const out: { ex: Exercise; lesson: Lesson }[] = [];
  for (const l of LESSONS) for (const s of l.steps) {
    const exs = s.kind === 'exercise' ? [s.exercise] : s.kind === 'assessment' ? s.exercises : [];
    for (const ex of exs) if ((ex.concept ?? l.concept) === concept) out.push({ ex, lesson: l });
  }
  return out;
}

/** Sesión de repaso: conceptos con revisión pendiente y conceptos débiles, intercalados. */
export function reviewQueue(p: Progress, n = 8): { ex: Exercise; lesson: Lesson; concept: string; why: string }[] {
  const due = dueConcepts(p);
  const weak = weakConcepts(p).map((w) => w.id);
  const order = [...new Set([...weak.slice(0, 3), ...due])];
  const out: { ex: Exercise; lesson: Lesson; concept: string; why: string }[] = [];
  let round = 0;
  while (out.length < n && round < 4) {
    for (const c of order) {
      const pool = exercisesForConcept(c);
      if (!pool.length) continue;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      out.push({ ...pick, concept: c, why: weak.includes(c) ? 'Refuerzo: has fallado varias veces este concepto' : 'Repaso programado (repetición espaciada)' });
      if (out.length >= n) break;
    }
    round++;
  }
  return out;
}

export function lastDays(p: Progress, days = 14) {
  const out: { date: string; xp: number; solved: number; correct: number }[] = [];
  const t = new Date(today() + 'T12:00:00Z');
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(t); d.setUTCDate(d.getUTCDate() - i);
    const ds = d.toISOString().slice(0, 10);
    out.push(p.history.find((h) => h.date === ds) ?? { date: ds, xp: 0, solved: 0, correct: 0 });
  }
  return out;
}

export { lessonForConcept };
