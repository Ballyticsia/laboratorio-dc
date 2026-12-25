/** Lógica de aprendizaje: dominio por concepto, repetición espaciada, XP, logros y objetivos diarios. */
import { update, today, type ConceptStat, type ErrorEntry, type Progress, type Srs } from './store';

export function newSrs(): Srs { return { reps: 0, interval: 0, ease: 2.5, due: today() }; }

export function addDays(d: string, n: number): string {
  const x = new Date(d + 'T12:00:00Z');
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}

/** SM-2 simplificado. quality: 0 (fallo) .. 5 (perfecto, sin pistas). */
export function reviewSrs(s: Srs, quality: number, on = today()): Srs {
  let { reps, interval, ease } = s;
  if (quality < 3) { reps = 0; interval = 1; }
  else {
    reps += 1;
    interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(interval * ease);
  }
  ease = Math.max(1.3, ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  return { reps, interval, ease, due: addDays(on, interval) };
}

/** Calidad de una respuesta según acierto y pistas usadas. */
export function quality(correct: boolean, hints: number, firstTry = true): number {
  if (!correct) return 1;
  if (hints === 0 && firstTry) return 5;
  if (hints <= 1) return 4;
  if (hints <= 3) return 3;
  return 2;
}

export const MASTERY_THRESHOLD = 0.8;

export function isMastered(c?: ConceptStat): boolean {
  return !!c && c.mastery >= MASTERY_THRESHOLD && c.attempts >= 3 && c.transferOk;
}

export interface AttemptInput {
  concept: string;
  correct: boolean;
  hints: number;
  firstTry?: boolean;
  transfer?: boolean;
  xp?: number;
}

/** Registra un intento de ejercicio y actualiza dominio, SRS, XP, historial y objetivo diario. */
/** Experiencia que da un intento: menos con cada pista; 2 si no se resolvió a la primera. */
export const attemptXp = (correct: boolean, hints: number, xp = 10) => Math.max(1, correct ? xp - Math.min(6, hints * 2) : 2);

export function recordAttempt(a: AttemptInput) {
  update((p) => {
    const now = new Date().toISOString();
    const c: ConceptStat = p.concepts[a.concept] ?? {
      attempts: 0, correct: 0, hints: 0, mastery: 0, lastSeen: now, transferOk: false, srs: newSrs(),
    };
    c.attempts += 1;
    if (a.correct) c.correct += 1;
    c.hints += a.hints;
    const score = a.correct ? Math.max(0.3, 1 - 0.15 * a.hints - (a.firstTry === false ? 0.2 : 0)) : 0;
    c.mastery = c.attempts === 1 ? score * 0.7 : c.mastery * 0.65 + score * 0.35;
    if (a.transfer && a.correct && a.hints <= 1) c.transferOk = true;
    c.lastSeen = now;
    c.srs = reviewSrs(c.srs, quality(a.correct, a.hints, a.firstTry ?? true));
    p.concepts[a.concept] = c;
    const gained = attemptXp(a.correct, a.hints, a.xp);
    p.xp += gained;
    touchDaily(p, a.correct, gained);
    checkAchievements(p);
  });
}

/**
 * Marca el día de hoy como día de entrenamiento: sube la racha (si ayer también entrenaste) y suma la
 * experiencia al historial. Cuenta cualquier actividad: ejercicios, lecciones, problemas, contrarreloj y partidas.
 */
export function markActive(p: Progress, xp = 0) {
  const t = today();
  if (p.daily.date !== t) p.daily = { ...p.daily, date: t, done: 0, puzzle: undefined };
  if (p.daily.lastActive !== t) {
    const yest = addDays(t, -1);
    p.daily.streak = p.daily.lastActive === yest ? p.daily.streak + 1 : 1;
    p.daily.lastActive = t;
  }
  let h = p.history.find((x) => x.date === t);
  if (!h) { h = { date: t, xp: 0, solved: 0, correct: 0 }; p.history.push(h); }
  h.xp += xp;
  if (p.history.length > 400) p.history = p.history.slice(-400);
  return h;
}

/** La racha que vale hoy: si no entrenaste ni hoy ni ayer, ya se cortó (aunque el número guardado sea otro). */
export function currentStreak(p: Progress, on = today()): number {
  return p.daily.lastActive === on || p.daily.lastActive === addDays(on, -1) ? p.daily.streak : 0;
}

function touchDaily(p: Progress, correct: boolean, xp: number) {
  const h = markActive(p, xp);
  p.daily.done += 1;
  h.solved += 1; if (correct) h.correct += 1;
}

export function addXp(n: number) {
  update((p) => { p.xp += n; markActive(p, n); checkAchievements(p); });
}

/** Nivel del jugador a partir de la experiencia: cada nivel cuesta un poco más. */
export function playerLevel(xp: number): { level: number; into: number; need: number } {
  let level = 1, need = 100, rest = xp;
  while (rest >= need) { rest -= need; level++; need = Math.round(need * 1.15); }
  return { level, into: rest, need };
}

export const ACHIEVEMENTS: Record<string, { title: string; desc: string; test: (p: Progress) => boolean }> = {
  primer_paso: { title: 'Primer paso', desc: 'Resuelve tu primer ejercicio.', test: (p) => p.history.some((h) => h.solved > 0) },
  diagnostico: { title: 'Punto de partida', desc: 'Completa el diagnóstico inicial.', test: (p) => !!p.diagnostic },
  racha3: { title: 'Constancia', desc: 'Entrena 3 días seguidos.', test: (p) => p.daily.streak >= 3 },
  racha7: { title: 'Hábito', desc: 'Entrena 7 días seguidos.', test: (p) => p.daily.streak >= 7 },
  leccion1: { title: 'Alumno aplicado', desc: 'Completa una lección.', test: (p) => Object.values(p.lessons).some((l) => l.status !== 'en-curso') },
  dominio5: { title: 'Cimientos', desc: 'Domina 5 conceptos.', test: (p) => Object.values(p.concepts).filter(isMastered).length >= 5 },
  dominio20: { title: 'Arquitecto', desc: 'Domina 20 conceptos.', test: (p) => Object.values(p.concepts).filter(isMastered).length >= 20 },
  partida1: { title: 'A jugar', desc: 'Termina una partida completa.', test: (p) => p.games.some((g) => g.result !== '*') },
  victoria: { title: 'Primera victoria', desc: 'Gana una partida a la computadora.', test: (p) => p.games.some((g) => (g.result === '1-0' && g.playerColor === 'w') || (g.result === '0-1' && g.playerColor === 'b')) },
  errores5: { title: 'Aprender del error', desc: 'Corrige 5 errores de tu historial.', test: (p) => p.errors.filter((e) => e.resolved).length >= 5 },
  rush10: { title: 'Contra el reloj', desc: 'Resuelve 10 problemas en una contrarreloj.', test: (p) => Object.values(p.rush.best).some((n) => n >= 10) },
  rush25: { title: 'Vista de lince', desc: 'Resuelve 25 problemas en una contrarreloj.', test: (p) => Object.values(p.rush.best).some((n) => n >= 25) },
  problemas50: { title: 'Solucionador', desc: 'Resuelve 50 problemas por tema.', test: (p) => p.puzzles.log.filter((l) => l.ok).length >= 50 },
  problemas1200: { title: 'Ojo táctico', desc: 'Llega a 1200 de puntuación de problemas.', test: (p) => p.puzzles.rating >= 1200 },
  xp1000: { title: 'Mil horas de vuelo', desc: 'Acumula 1000 puntos de experiencia.', test: (p) => p.xp >= 1000 },
};

function checkAchievements(p: Progress) {
  for (const [id, a] of Object.entries(ACHIEVEMENTS)) if (!p.achievements.includes(id) && a.test(p)) p.achievements.push(id);
}

export function refreshAchievements() { update(checkAchievements); }

/** Conceptos con revisión pendiente hoy (repetición espaciada), del más atrasado al menos. */
export function dueConcepts(p: Progress, on = today()): string[] {
  return Object.entries(p.concepts)
    .filter(([, c]) => c.srs.due <= on)
    .sort((a, b) => a[1].srs.due.localeCompare(b[1].srs.due) || a[1].mastery - b[1].mastery)
    .map(([id]) => id);
}

/** Conceptos débiles: varios intentos y dominio bajo, o muchos errores registrados. */
export function weakConcepts(p: Progress): { id: string; mastery: number; errors: number }[] {
  const errCount: Record<string, number> = {};
  for (const e of p.errors) if (!e.resolved) errCount[e.concept] = (errCount[e.concept] ?? 0) + 1;
  const ids = new Set([...Object.keys(p.concepts), ...Object.keys(errCount)]);
  return [...ids]
    .map((id) => ({ id, mastery: p.concepts[id]?.mastery ?? 0, errors: errCount[id] ?? 0, attempts: p.concepts[id]?.attempts ?? 0 }))
    .filter((x) => x.errors >= 2 || (x.attempts >= 2 && x.mastery < 0.6))
    .sort((a, b) => b.errors - a.errors || a.mastery - b.mastery)
    .map(({ id, mastery, errors }) => ({ id, mastery, errors }));
}

export function addError(e: Omit<ErrorEntry, 'id' | 'date' | 'resolved' | 'srs'>) {
  update((p) => {
    // evita duplicados de la misma posición y jugada
    if (p.errors.some((x) => x.fen === e.fen && x.played === e.played)) return;
    p.errors.unshift({ ...e, id: Math.random().toString(36).slice(2, 10), date: new Date().toISOString(), resolved: false, srs: newSrs() });
    if (p.errors.length > 500) p.errors = p.errors.slice(0, 500);
  });
}

export function reviewError(id: string, correct: boolean, hints: number) {
  update((p) => {
    const e = p.errors.find((x) => x.id === id);
    if (!e) return;
    e.srs = reviewSrs(e.srs, quality(correct, hints));
    if (correct && hints <= 1 && e.srs.reps >= 2) e.resolved = true;
    p.xp += correct ? 12 : 2;
    checkAchievements(p);
  });
}

export function setLesson(id: string, patch: Partial<Progress['lessons'][string]>) {
  update((p) => {
    const cur = p.lessons[id] ?? { status: 'en-curso', step: 0, bestScore: 0, attempts: 0, updatedAt: '' };
    p.lessons[id] = { ...cur, ...patch, updatedAt: new Date().toISOString() };
    checkAchievements(p);
  });
}
