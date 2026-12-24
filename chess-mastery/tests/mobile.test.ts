/** Reloj, material, práctica rápida y personalidad de la asistente. */
import { formatClock, parseTc, material } from '../src/chess/clock';
import { buildPractice } from '../src/progress/practice';
import { defaultProgress, migrate, today } from '../src/progress/store';
import { greeting, reactToMyMove, gameOverLine, cleanName, STYLE_INFO, type Style } from '../src/tutor/companion';
import type { MoveVerdict } from '../src/tutor/coach';

describe('reloj', () => {
  test('lee los controles de tiempo', () => {
    expect(parseTc('5+3')).toEqual({ base: 300_000, inc: 3000 });
    expect(parseTc('')).toBeNull();
  });
  test('formatea el tiempo restante', () => {
    expect(formatClock(300_000)).toBe('5:00');
    expect(formatClock(61_500)).toBe('1:02');
    expect(formatClock(9_420)).toBe('9,4');
    expect(formatClock(-50)).toBe('0,0');
    expect(formatClock(3_600_000 + 61_000)).toBe('1:01:01');
  });
});

describe('material capturado', () => {
  test('cuenta las piezas que faltan y la ventaja', () => {
    // blancas sin el caballo de b1; negras sin dama ni un peón
    const m = material('rnb1kbnr/ppp1pppp/8/8/8/8/PPPPPPPP/R1BQKBNR w KQkq - 0 1');
    expect(m.byWhite).toEqual(['q', 'p']);
    expect(m.byBlack).toEqual(['n']);
    expect(m.diff).toBe(7);
  });
});

describe('práctica rápida', () => {
  test('sin historial propone fundamentos y nunca desafíos largos', () => {
    const items = buildPractice(defaultProgress(), 10, () => 0.3);
    expect(items.length).toBeGreaterThan(0);
    for (const it of items) if (it.kind === 'exercise') expect(it.ex.type).not.toBe('goal');
  });
  test('los errores de partida con repaso pendiente van primero', () => {
    const p = defaultProgress();
    p.errors = [{ id: 'e1', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', played: 'a3', concept: 'pensar-candidatas', note: '', source: 'partida', date: today(), resolved: false, srs: { reps: 0, interval: 0, ease: 2.5, due: today() } }];
    const items = buildPractice(p, 8, () => 0.3);
    expect(items[0].kind).toBe('error');
    const keys = items.map((i) => (i.kind === 'error' ? i.error.id : `${i.ex.prompt}|${'fen' in i.ex ? i.ex.fen : ''}`));
    expect(new Set(keys).size).toBe(keys.length); // sin repetidos
  });
});

describe('ajustes nuevos', () => {
  test('un progreso antiguo recibe los ajustes nuevos con valores por defecto', () => {
    const old = migrate({ version: 1, settings: { theme: 'light' } } as never);
    expect(old.settings.theme).toBe('light');
    expect(old.settings.vegaName).toBe('Vega');
    expect(old.settings.confirmMove).toBe('nunca');
    expect(old.settings.showLegal).toBe(true);
    expect(old.current).toBeNull();
  });
  test('el rediseño cambia una sola vez los valores por defecto antiguos y respeta lo elegido', () => {
    const viejo = migrate({ version: 1, settings: { theme: 'dark', accent: 'ambar', boardTheme: 'grafito' } } as never).settings;
    expect([viejo.theme, viejo.accent, viejo.boardTheme]).toEqual(['auto', 'rojo', 'madera']);
    const elegido = migrate({ version: 1, settings: { theme: 'dark', accent: 'ambar', boardTheme: 'grafito', designV: 2 } } as never).settings;
    expect([elegido.theme, elegido.accent, elegido.boardTheme]).toEqual(['dark', 'ambar', 'grafito']);
    // segundo rediseño: el cobalto por defecto pasa a rojo una vez; después se respeta
    expect(migrate({ version: 1, settings: { accent: 'azul', designV: 2 } } as never).settings.accent).toBe('rojo');
    expect(migrate({ version: 1, settings: { accent: 'azul', designV: 3 } } as never).settings.accent).toBe('azul');
  });
});

describe('personalidad de la asistente', () => {
  const rnd = () => 0;
  const verdict = { cls: 'excelente', acceptable: true, lossCp: 0, text: '', tone: 'good' } as unknown as MoveVerdict;
  test('se presenta con el nombre elegido', () => {
    expect(greeting('Ana', 'w', 'guiado', rnd, { name: 'Nova', style: 'cercana' })).toMatch(/Soy Nova\./);
  });
  test('cada personalidad habla distinto, siempre con la jugada verificada', () => {
    const lines = (Object.keys(STYLE_INFO) as Style[]).map((st) => reactToMyMove(verdict, 'Nf3', 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', 'mucho', 'guiado', rnd, { name: 'Vega', style: st })!);
    expect(new Set(lines).size).toBe(lines.length);
    for (const l of lines) expect(l).toContain('[[Nf3]]');
    expect(gameOverLine(true, false, 'jaque mate', { name: 'Vega', style: 'entusiasta' })).toMatch(/¡¡Ganaste/);
  });
  test('el nombre se limpia antes de usarlo', () => {
    expect(cleanName('  <b>Nova</b>{}  ')).toBe('bNovab');
    expect(cleanName('')).toBe('Vega');
    expect(cleanName('Una asistente con un nombre larguísimo').length).toBeLessThanOrEqual(20);
  });
});
