/** Progreso, repetición espaciada, dominio, errores y exportación/importación. */
import { defaultProgress, __setState, getProgress, exportProgress, importProgress, migrate, today } from '../src/progress/store';
import { recordAttempt, reviewSrs, newSrs, isMastered, addError, reviewError, playerLevel, weakConcepts, dueConcepts, setLesson } from '../src/progress/learning';
import { overallStats, reviewQueue, recommendedLesson } from '../src/progress/stats';

beforeEach(() => { __setState(defaultProgress()); });

describe('repetición espaciada (SM-2)', () => {
  test('los intervalos crecen con respuestas correctas y se reinician con fallos', () => {
    let s = newSrs();
    s = reviewSrs(s, 5, '2026-01-01'); expect(s.interval).toBe(1);
    s = reviewSrs(s, 5, '2026-01-02'); expect(s.interval).toBe(3);
    s = reviewSrs(s, 5, '2026-01-08'); expect(s.interval).toBeGreaterThan(3);
    const failed = reviewSrs(s, 1, '2026-01-30');
    expect(failed.interval).toBe(1);
    expect(failed.reps).toBe(0);
    expect(failed.ease).toBeLessThan(s.ease);
  });
});

describe('registro de intentos y dominio', () => {
  test('dominar requiere varios aciertos y una transferencia', () => {
    for (let i = 0; i < 4; i++) recordAttempt({ concept: 'tac-horquilla', correct: true, hints: 0 });
    expect(isMastered(getProgress().concepts['tac-horquilla'])).toBe(false); // falta transferencia
    recordAttempt({ concept: 'tac-horquilla', correct: true, hints: 0, transfer: true });
    expect(isMastered(getProgress().concepts['tac-horquilla'])).toBe(true);
  });
  test('las pistas reducen el dominio y la XP', () => {
    recordAttempt({ concept: 'a', correct: true, hints: 0 });
    recordAttempt({ concept: 'b', correct: true, hints: 4 });
    const p = getProgress();
    expect(p.concepts.a.mastery).toBeGreaterThan(p.concepts.b.mastery);
    expect(p.daily.done).toBe(2);
    expect(p.history.find((h) => h.date === today())!.solved).toBe(2);
  });
  test('conceptos débiles y repasos pendientes', () => {
    for (let i = 0; i < 3; i++) recordAttempt({ concept: 'tac-clavada', correct: false, hints: 0 });
    recordAttempt({ concept: 'tac-horquilla', correct: true, hints: 0 });
    expect(weakConcepts(getProgress()).map((w) => w.id)).toContain('tac-clavada');
    // un fallo programa el repaso para mañana; un día después está pendiente
    const tomorrow = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    expect(dueConcepts(getProgress(), tomorrow)).toContain('tac-clavada');
    const q = reviewQueue(getProgress(), 4);
    expect(q.length).toBeGreaterThan(0);
    expect(q.some((x) => x.concept === 'tac-clavada')).toBe(true);
  });
  test('niveles del jugador', () => {
    expect(playerLevel(0).level).toBe(1);
    expect(playerLevel(5000).level).toBeGreaterThan(playerLevel(500).level);
  });
});

describe('historial de errores', () => {
  test('sin duplicados y se resuelven tras repasos correctos', () => {
    const e = { fen: '4k3/8/8/8/8/8/8/4K3 w - - 0 1', played: 'Kd2', concept: 'pensar-jugada-segura', note: 'x', source: 'partida' as const };
    addError(e); addError(e);
    expect(getProgress().errors).toHaveLength(1);
    const id = getProgress().errors[0].id;
    reviewError(id, true, 0);
    expect(getProgress().errors[0].resolved).toBe(false);
    reviewError(id, true, 0);
    expect(getProgress().errors[0].resolved).toBe(true);
  });
});

describe('exportar, importar y migrar', () => {
  test('ida y vuelta conserva el progreso', () => {
    recordAttempt({ concept: 'tac-horquilla', correct: true, hints: 1 });
    setLesson('n3-horquilla', { status: 'dominada' });
    const json = exportProgress();
    __setState(defaultProgress());
    importProgress(json);
    expect(getProgress().lessons['n3-horquilla'].status).toBe('dominada');
    expect(getProgress().concepts['tac-horquilla'].attempts).toBe(1);
  });
  test('importar basura falla sin romper el estado', () => {
    expect(() => importProgress('no es json')).toThrow();
    expect(() => migrate(null as never)).toThrow();
    expect(getProgress().version).toBe(1);
  });
  test('migración completa campos que faltan', () => {
    const p = migrate({ xp: 50 } as never);
    expect(p.xp).toBe(50);
    expect(p.settings.notation).toBe('es');
    expect(p.errors).toEqual([]);
  });
  test('estadísticas generales y recomendación', () => {
    expect(overallStats(getProgress()).attempts).toBe(0);
    expect(recommendedLesson(getProgress())).toBeDefined();
  });
});
