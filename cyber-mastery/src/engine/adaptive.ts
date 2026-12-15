// Motor de aprendizaje adaptativo: dominio por habilidad, desbloqueo por prerrequisitos,
// detección de errores recurrentes y repetición espaciada (variante simplificada de SM-2).

import type { Progress, SkillState, ReviewCard, Lesson } from '../types';
import { SKILLS } from '../data/curriculum';

export const MASTERY_UNLOCK = 0.6; // dominio mínimo de un prerrequisito para abrir lo que depende de él
export const MASTERY_SOLID = 0.85;
const DAY = 86_400_000;

export function emptySkill(): SkillState {
  return { mastery: 0, attempts: 0, correct: 0, recent: [] };
}

/** Actualiza el dominio tras un intento. Las pistas reducen la ganancia: ayudan, pero no demuestran dominio. */
export function updateSkill(s: SkillState | undefined, correct: boolean, hintsUsed: number): SkillState {
  const st = s ? { ...s, recent: [...s.recent] } : emptySkill();
  st.attempts++;
  if (correct) {
    st.correct++;
    const gain = 0.35 * Math.max(0.25, 1 - 0.25 * hintsUsed);
    st.mastery = st.mastery + (1 - st.mastery) * gain;
  } else {
    st.mastery = st.mastery * 0.8;
  }
  st.recent.push(correct);
  if (st.recent.length > 10) st.recent.shift();
  st.mastery = Math.round(st.mastery * 1000) / 1000;
  return st;
}

/** Una habilidad necesita refuerzo si en los últimos intentos hay 3 o más errores y la tasa de error es ≥ 50 %. */
export function needsReinforcement(s: SkillState | undefined): boolean {
  if (!s || s.recent.length < 3) return false;
  const last = s.recent.slice(-6);
  const wrong = last.filter((x) => !x).length;
  return wrong >= 3 && wrong / last.length >= 0.5;
}

export function mastery(p: Progress, skill: string) {
  return p.skills[skill]?.mastery ?? 0;
}

export interface LockInfo {
  locked: boolean;
  missing: { skill: string; name: string; mastery: number; reinforcement: boolean }[];
}

/** Una lección está bloqueada si algún prerrequisito no alcanza el umbral o está marcado para refuerzo. */
export function lessonLock(p: Progress, lesson: Lesson): LockInfo {
  const missing = lesson.requires
    .map((id) => {
      const st = p.skills[id];
      const m = st?.mastery ?? 0;
      return { skill: id, name: SKILLS.find((s) => s.id === id)?.name ?? id, mastery: m, reinforcement: needsReinforcement(st) };
    })
    .filter((x) => x.mastery < MASTERY_UNLOCK || x.reinforcement);
  return { locked: missing.length > 0, missing };
}

export function skillUnlocked(p: Progress, skillId: string): boolean {
  const sk = SKILLS.find((s) => s.id === skillId);
  if (!sk) return false;
  return sk.prereqs.every((pr) => mastery(p, pr) >= MASTERY_UNLOCK && !needsReinforcement(p.skills[pr]));
}

// ---------- Repetición espaciada ----------

export function scheduleReview(card: ReviewCard | undefined, exerciseId: string, quality: 0 | 1 | 2 | 3, now = Date.now()): ReviewCard {
  // quality: 0 = falló, 1 = con muchas pistas, 2 = con alguna pista, 3 = perfecto
  const c: ReviewCard = card ? { ...card } : { exerciseId, due: now, interval: 0, ease: 2.5, reps: 0 };
  if (quality === 0) {
    c.reps = 0;
    c.interval = 0.5; // volver a verlo en ~12 horas
  } else {
    c.reps++;
    if (c.reps === 1) c.interval = 1;
    else if (c.reps === 2) c.interval = 3;
    else c.interval = Math.round(c.interval * c.ease * 10) / 10;
    c.ease = Math.max(1.3, c.ease + (quality === 3 ? 0.1 : quality === 2 ? 0 : -0.15));
  }
  c.due = now + c.interval * DAY;
  return c;
}

export function dueReviews(p: Progress, now = Date.now()): ReviewCard[] {
  return Object.values(p.reviews).filter((r) => r.due <= now).sort((a, b) => a.due - b.due);
}

// ---------- Recomendaciones ----------

export interface Recommendation {
  kind: 'diagnostic' | 'reinforce' | 'review' | 'lesson' | 'mission' | 'goal';
  title: string;
  detail: string;
  route: string;
}

export function recommendations(p: Progress, lessons: Lesson[], missions: { id: string; title: string; requires: string[] }[], now = Date.now()): Recommendation[] {
  const recs: Recommendation[] = [];
  if (!p.diagnosticDone) recs.push({ kind: 'diagnostic', title: 'Haz la evaluación diagnóstica', detail: 'Son 10 preguntas sin nota. Sirven para saber desde dónde partir; si no sabes una, elige «No lo sé».', route: '/evaluaciones' });
  for (const sk of SKILLS) {
    if (needsReinforcement(p.skills[sk.id])) recs.push({ kind: 'reinforce', title: `Refuerza: ${sk.name}`, detail: 'Has cometido varios errores seguidos en este concepto. Antes de avanzar a lo que depende de él, practica con ejercicios de refuerzo.', route: `/refuerzo/${sk.id}` });
  }
  const due = dueReviews(p, now);
  if (due.length) recs.push({ kind: 'review', title: `Repaso espaciado: ${due.length} ejercicio(s)`, detail: 'Repasar justo cuando empiezas a olvidar es la forma más eficiente de consolidar memoria a largo plazo.', route: '/repaso' });
  const next = lessons.find((l) => !p.lessonsDone[l.id] && !lessonLock(p, l).locked);
  if (next) recs.push({ kind: 'lesson', title: `Siguiente lección: ${next.title}`, detail: next.summary, route: `/leccion/${next.id}` });
  const mission = missions.find((m) => !p.missionsDone[m.id] && m.requires.every((r) => mastery(p, r) >= MASTERY_UNLOCK));
  if (mission) recs.push({ kind: 'mission', title: `Misión disponible: ${mission.title}`, detail: 'Aplica lo aprendido en un laboratorio con validación automática.', route: `/laboratorios/${mission.id}` });
  const week = weekMinutes(p, now);
  if (week < p.weeklyGoalMinutes) recs.push({ kind: 'goal', title: `Objetivo semanal: ${week}/${p.weeklyGoalMinutes} min`, detail: 'La constancia vence a la intensidad: 25 minutos diarios rinden más que 3 horas un solo día.', route: '/progreso' });
  return recs;
}

export function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function weekMinutes(p: Progress, now = Date.now()): number {
  let s = 0;
  for (let i = 0; i < 7; i++) s += p.studySeconds[dayKey(now - i * DAY)] ?? 0;
  return Math.round(s / 60);
}

/** Nivel global aproximado a partir del dominio promedio de todas las habilidades. */
export function overallLevel(p: Progress): { level: number; label: string; avg: number } {
  const avg = SKILLS.reduce((a, s) => a + mastery(p, s.id), 0) / SKILLS.length;
  const labels = ['Principiante absoluto', 'Explorador', 'Aprendiz', 'Practicante', 'Analista en formación', 'Analista', 'Avanzado'];
  const level = Math.min(labels.length - 1, Math.floor(avg * labels.length));
  return { level, label: labels[level], avg };
}
