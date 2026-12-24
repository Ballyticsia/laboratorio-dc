/**
 * Combina el progreso de dos dispositivos sin perder nada.
 *
 * Reglas (iguales en todos los dispositivos, para que todos lleguen al mismo resultado):
 *  - Lo que solo crece se une o se queda con el máximo: XP, lecciones, logros, partidas, errores, historial.
 *  - Lo que se reemplaza (ajustes, partida en curso) gana la versión más reciente.
 *  - Si un dispositivo reinició el progreso, los datos anteriores a ese reinicio se descartan.
 * La función es determinista: merge(a, b) y merge(b, a) dan lo mismo.
 */
import { migrate, type ConceptStat, type ErrorEntry, type GameRecord, type LessonStat, type Progress } from './store';

/** JSON con las claves ordenadas: sirve para comparar documentos llegados de fuera. */
export function stable(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  if (Array.isArray(v)) return `[${v.map((x) => (x === undefined ? 'null' : stable(x))).join(',')}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${stable(o[k])}`).join(',')}}`;
}

/** Elige entre dos valores por una puntuación; en empate decide el texto, para ser determinista. */
function pick<T>(a: T, b: T, score: (x: T) => (number | string)[]): T {
  const sa = score(a), sb = score(b);
  for (let i = 0; i < sa.length; i++) {
    if (sa[i] > sb[i]) return a;
    if (sa[i] < sb[i]) return b;
  }
  return stable(a) >= stable(b) ? a : b;
}

function mergeMap<T>(a: Record<string, T>, b: Record<string, T>, f: (x: T, y: T) => T): Record<string, T> {
  const out: Record<string, T> = {};
  for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
    out[k] = a[k] === undefined ? b[k] : b[k] === undefined ? a[k] : f(a[k], b[k]);
  }
  return out;
}

const RANK: Record<string, number> = { 'en-curso': 0, completada: 1, dominada: 2 };

function mergeLesson(x: LessonStat, y: LessonStat): LessonStat {
  return {
    status: RANK[x.status] >= RANK[y.status] ? x.status : y.status,
    step: Math.max(x.step, y.step),
    bestScore: Math.max(x.bestScore, y.bestScore),
    attempts: Math.max(x.attempts, y.attempts),
    updatedAt: x.updatedAt > y.updatedAt ? x.updatedAt : y.updatedAt,
  };
}

const mergeConcept = (x: ConceptStat, y: ConceptStat) => pick(x, y, (c) => [c.lastSeen, c.attempts]);
const mergeError = (x: ErrorEntry, y: ErrorEntry) => pick(x, y, (e) => [e.resolved ? 1 : 0, e.srs.reps, e.srs.due]);
const mergeGame = (x: GameRecord, y: GameRecord) => pick(x, y, (g) => [g.analyzed ? 1 : 0, g.accuracy ?? -1]);

function unionBy<T>(a: T[], b: T[], key: (x: T) => string, f: (x: T, y: T) => T): T[] {
  const m = new Map<string, T>();
  for (const x of [...a, ...b]) { const k = key(x); const prev = m.get(k); m.set(k, prev === undefined ? x : f(prev, x)); }
  return [...m.values()];
}

/** Quita lo registrado antes del último reinicio (puede llegar de documentos aún sin actualizar). */
export function pruneBeforeReset(p: Progress): Progress {
  if (!p.resetAt) return p;
  const r = p.resetAt;
  return {
    ...p,
    games: p.games.filter((g) => g.date >= r),
    rush: { best: p.rush.best, runs: p.rush.runs.filter((x) => x.date >= r) },
    puzzles: { ...p.puzzles, log: p.puzzles.log.filter((x) => x.date >= r) },
    errors: p.errors.filter((e) => e.date >= r),
    lessons: Object.fromEntries(Object.entries(p.lessons).filter(([, l]) => l.updatedAt >= r)),
  };
}

export function mergeProgress(a0: Progress, b0: Progress): Progress {
  const a = pruneBeforeReset(migrate(a0)), b = pruneBeforeReset(migrate(b0));
  // Un reinicio más reciente invalida lo que el otro dispositivo tenía antes de él
  if (a.resetAt !== b.resetAt) {
    const [newer, older] = a.resetAt > b.resetAt ? [a, b] : [b, a];
    const kept = migrate(structuredClone(newer));
    if (older.settingsAt > kept.settingsAt) { kept.settings = older.settings; kept.settingsAt = older.settingsAt; }
    return kept;
  }
  const errors = unionBy(a.errors, b.errors, (e) => e.id, mergeError).sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : x.id < y.id ? 1 : -1)).slice(0, 500);
  const games = unionBy(a.games, b.games, (g) => g.id, mergeGame).sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : x.id < y.id ? 1 : -1)).slice(0, 200);
  const history = unionBy(a.history, b.history, (h) => h.date, (x, y) => ({ date: x.date, xp: Math.max(x.xp, y.xp), solved: Math.max(x.solved, y.solved), correct: Math.max(x.correct, y.correct) }))
    .sort((x, y) => (x.date < y.date ? -1 : 1)).slice(-400);
  const daily = a.daily.date === b.daily.date
    ? { date: a.daily.date, done: Math.max(a.daily.done, b.daily.done), streak: Math.max(a.daily.streak, b.daily.streak), lastActive: a.daily.lastActive > b.daily.lastActive ? a.daily.lastActive : b.daily.lastActive, ...(a.daily.puzzle || b.daily.puzzle ? { puzzle: a.daily.puzzle ?? b.daily.puzzle } : {}) }
    : (a.daily.date > b.daily.date ? a.daily : b.daily);
  const rush = {
    best: mergeMap(a.rush.best, b.rush.best, (x, y) => Math.max(x, y)),
    runs: unionBy(a.rush.runs, b.rush.runs, (r) => `${r.date}|${r.mode}|${r.score}|${r.tried}`, (x) => x)
      .sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : x.mode < y.mode ? 1 : -1)).slice(0, 50),
  };
  // la puntuación de problemas no se puede sumar: gana el dispositivo con más problemas hechos (y luego el más reciente)
  const pz = pick(a.puzzles, b.puzzles, (x) => [x.n, x.log[0]?.date ?? '']);
  const puzzles = { rating: pz.rating, n: pz.n, log: unionBy(a.puzzles.log, b.puzzles.log, (l) => `${l.date}|${l.key}`, (x) => x).sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : x.key < y.key ? 1 : -1)).slice(0, 300) };
  const diagnostic = !a.diagnostic ? b.diagnostic : !b.diagnostic ? a.diagnostic : pick(a.diagnostic, b.diagnostic, (d) => [d.date]);
  const settingsSide = pick({ settings: a.settings, settingsAt: a.settingsAt }, { settings: b.settings, settingsAt: b.settingsAt }, (p) => [p.settingsAt]);
  const currentSide = pick({ current: a.current, currentAt: a.currentAt }, { current: b.current, currentAt: b.currentAt }, (p) => [p.currentAt]);
  const out: Progress = {
    version: 1,
    createdAt: a.createdAt < b.createdAt ? a.createdAt : b.createdAt,
    xp: Math.max(a.xp, b.xp),
    lessons: mergeMap(a.lessons, b.lessons, mergeLesson),
    concepts: mergeMap(a.concepts, b.concepts, mergeConcept),
    errors,
    games,
    daily,
    history,
    rush,
    puzzles,
    achievements: [...new Set([...a.achievements, ...b.achievements])].sort(),
    settings: settingsSide.settings,
    settingsAt: settingsSide.settingsAt,
    current: currentSide.current,
    currentAt: currentSide.currentAt,
    resetAt: a.resetAt,
    updatedAt: a.updatedAt > b.updatedAt ? a.updatedAt : b.updatedAt,
  };
  if (diagnostic) out.diagnostic = diagnostic;
  // una partida en curso que ya figura como terminada no se ofrece para continuar
  if (out.current && out.games.some((g) => g.id === out.current!.id)) out.current = null;
  return out;
}

/** true si los dos progresos guardan lo mismo (ignorando la hora del último cambio). */
export function sameProgress(a: Progress, b: Progress): boolean {
  return stable({ ...a, updatedAt: '' }) === stable({ ...b, updatedAt: '' });
}
