/** Sincronización entre dispositivos: combinación de progreso y guardado en la base de datos. */
import { defaultProgress, __setState, getProgress, update, resetProgress, type Progress } from '../src/progress/store';
import { mergeProgress, sameProgress, stable } from '../src/progress/merge';
import { startSync, stop, toDocs, fromDocs, getSyncState, __resetSync } from '../src/progress/sync';
import { __resetVoice } from '../src/tutor/voice';

function sample(tag: string, at: string): Progress {
  const p = defaultProgress();
  p.createdAt = at;
  p.xp = tag === 'pc' ? 300 : 120;
  p.lessons = tag === 'pc'
    ? { a: { status: 'completada', step: 9, bestScore: 0.9, attempts: 2, updatedAt: '2026-12-01' } }
    : { a: { status: 'en-curso', step: 3, bestScore: 0.5, attempts: 3, updatedAt: '2026-12-05' }, b: { status: 'en-curso', step: 1, bestScore: 0, attempts: 1, updatedAt: '2026-12-05' } };
  p.games = [{ id: `g${tag}`, date: tag === 'pc' ? '2026-12-02' : '2026-12-04', pgn: '', startFen: '', sans: ['e4'], playerColor: 'w', mode: 'guiado', level: 2, result: '1-0', reason: 'jaque mate' }];
  p.achievements = tag === 'pc' ? ['primera'] : ['racha3'];
  p.history = [{ date: '2026-12-05', xp: tag === 'pc' ? 10 : 30, solved: 2, correct: 1 }];
  p.settings = { ...p.settings, boardTheme: tag === 'pc' ? 'bosque' : 'nogal' };
  p.settingsAt = tag === 'pc' ? '2026-12-01T10:00:00Z' : '2026-12-03T10:00:00Z';
  return p;
}

describe('combinar el progreso de dos dispositivos', () => {
  const pc = sample('pc', '2026-11-01T00:00:00Z');
  const phone = sample('phone', '2026-12-03T00:00:00Z');

  test('no se pierde nada de ninguno de los dos', () => {
    const m = mergeProgress(pc, phone);
    expect(m.xp).toBe(300);
    expect(m.lessons.a.status).toBe('completada');
    expect(m.lessons.a.attempts).toBe(3);
    expect(m.lessons.b).toBeDefined();
    expect(m.games.map((g) => g.id)).toEqual(['gphone', 'gpc']); // más reciente primero
    expect(m.achievements).toEqual(['primera', 'racha3']);
    expect(m.history[0].xp).toBe(30);
    expect(m.createdAt).toBe('2026-11-01T00:00:00Z');
  });
  test('los ajustes más recientes ganan', () => {
    expect(mergeProgress(pc, phone).settings.boardTheme).toBe('nogal');
  });
  test('da lo mismo en los dos dispositivos y no cambia al repetirla', () => {
    const ab = mergeProgress(pc, phone), ba = mergeProgress(phone, pc);
    expect(stable(ab)).toBe(stable(ba));
    expect(sameProgress(mergeProgress(ab, ab), ab)).toBe(true);
    expect(sameProgress(mergeProgress(ab, pc), ab)).toBe(true);
  });
  test('un reinicio más reciente descarta los datos anteriores', () => {
    const reset = defaultProgress();
    reset.resetAt = '2026-12-10T00:00:00Z';
    const m = mergeProgress(pc, reset);
    expect(m.xp).toBe(0);
    expect(m.games).toHaveLength(0);
    expect(m.settings.boardTheme).toBe('bosque'); // los ajustes se conservan
  });
  test('una partida en curso ya terminada en el otro dispositivo deja de ofrecerse', () => {
    const a = sample('pc', '2026-11-01T00:00:00Z');
    a.current = { id: 'gphone', startFen: 'x', sans: ['e4'], me: 'w', level: 2, mode: 'guiado', tc: '', clock: null, savedAt: '2026-12-04' };
    a.currentAt = '2026-12-04T00:00:00Z';
    expect(mergeProgress(a, phone).current).toBeNull();
  });
});

describe('documentos guardados', () => {
  test('se separan en núcleo, errores y una partida por documento, y se reconstruyen igual', () => {
    const p = sample('pc', '2026-11-01T00:00:00Z');
    const docs = toDocs(p);
    expect(Object.keys(docs).sort()).toEqual(['core', 'errors', 'g-gpc']);
    expect('games' in docs.core).toBe(false);
    const back = fromDocs(JSON.parse(JSON.stringify(docs)))!;
    expect(sameProgress(back, p)).toBe(true);
  });
  test('el historial de errores se recorta para no superar el límite de tamaño', () => {
    const p = defaultProgress();
    p.errors = Array.from({ length: 900 }, (_, i) => ({ id: `e${i}`, fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', played: 'a3', concept: 'x', note: 'n'.repeat(300), source: 'partida' as const, date: '2026-12-01', resolved: false, srs: { reps: 0, interval: 0, ease: 2.5, due: '2026-12-01' } }));
    const items = (toDocs(p).errors as { items: unknown[] }).items;
    expect(items.length).toBeLessThan(900);
    expect(JSON.stringify({ items }).length).toBeLessThan(240_000);
  });
});

/** Base de datos falsa con la forma de la capacidad `db`. */
function fakeDb(initial: Record<string, Record<string, unknown>> = {}) {
  const docs = new Map(Object.entries(initial).map(([k, v]) => [k, JSON.parse(JSON.stringify(v))]));
  const writes: string[] = [];
  let listener: ((snap: unknown) => void) | null = null;
  const snap = (fromCache: boolean) => ({
    docs: [...docs.entries()].map(([id, v]) => ({ id, exists: true, data: () => v })),
    metadata: { fromCache, hasPendingWrites: false },
  });
  const db = {
    collection: (path: string) => ({
      path,
      onSnapshot: (next: (s: unknown) => void) => { listener = next; return () => { listener = null; }; },
      doc: (id: string) => ({
        set: async (v: Record<string, unknown>) => { writes.push(`set ${id}`); docs.set(id, JSON.parse(JSON.stringify(v))); listener?.(snap(false)); },
        delete: async () => { writes.push(`delete ${id}`); docs.delete(id); listener?.(snap(false)); },
      }),
    }),
  };
  return { db, docs, writes, emit: (fromCache = false) => listener?.(snap(fromCache)) };
}

describe('sincronización con la base de datos', () => {
  afterEach(() => { stop(false); __resetSync(); __resetVoice(); delete (window as { claude?: unknown }).claude; vi.useRealTimers(); });

  async function boot(remote: Record<string, Record<string, unknown>> = {}) {
    const f = fakeDb(remote);
    (window as unknown as { claude: unknown }).claude = { use: async (n: string) => (n === 'db' ? f.db : n === 'user' ? { id: async () => 'u1' } : null) };
    await startSync();
    return f;
  }
  const flush = () => new Promise((r) => setTimeout(r, 0));

  test('nunca escribe antes de leer lo guardado; después combina y guarda', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    __setState(sample('phone', '2026-12-03T00:00:00Z'));
    const remote = toDocs(sample('pc', '2026-11-01T00:00:00Z'));
    const f = await boot(remote);
    update((d) => { d.xp += 1; }); // cambio local antes de que llegue la lectura
    await vi.advanceTimersByTimeAsync(3000);
    expect(f.writes).toHaveLength(0);
    f.emit(true); // una copia en caché tampoco autoriza a escribir
    await vi.advanceTimersByTimeAsync(3000);
    expect(f.writes).toHaveLength(0);
    f.emit(false);
    expect(getProgress().lessons.a.status).toBe('completada'); // llegó lo del computador
    await vi.advanceTimersByTimeAsync(3000);
    expect(f.writes).toContain('set core');
    expect(f.writes).toContain('set g-gphone');
    expect(f.writes).not.toContain('set g-gpc'); // ya estaba guardada
    expect(getSyncState().status).toBe('ok');
    const n = f.writes.length;
    await vi.advanceTimersByTimeAsync(5000);
    expect(f.writes.length).toBe(n); // sin escrituras repetidas
  });

  test('sin la capacidad db (fuera de claude.ai) todo queda en el dispositivo', async () => {
    (window as unknown as { claude: unknown }).claude = { use: async () => null };
    await startSync();
    expect(getSyncState().status).toBe('local');
    await flush();
  });

  test('reiniciar el progreso se propaga y borra las partidas guardadas', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    __setState(sample('pc', '2026-11-01T00:00:00Z'));
    const f = await boot(toDocs(sample('pc', '2026-11-01T00:00:00Z')));
    f.emit(false);
    await vi.advanceTimersByTimeAsync(2000);
    resetProgress();
    await vi.advanceTimersByTimeAsync(3000);
    expect(f.docs.has('g-gpc')).toBe(false);
    expect((f.docs.get('core') as { xp: number }).xp).toBe(0);
    expect(getProgress().settings.boardTheme).toBe('bosque');
  });
});
