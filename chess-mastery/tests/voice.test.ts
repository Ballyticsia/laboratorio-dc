/** Vega: jugadas habladas, lectura en voz alta y control de las jugadas que escribe la IA. */
import { parseSpokenMove, sanToSpeech, speakableText, spokenSquares } from '../src/tutor/speech';
import { sanitizeMoves } from '../src/tutor/sanitize';
import { reactToMyMove, reactToOpponent, greeting, markSans } from '../src/tutor/companion';
import type { MoveVerdict } from '../src/tutor/coach';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const ITALIAN = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
const rnd = () => 0;

describe('jugadas dictadas', () => {
  it.each([
    ['juega e4', 'e4'], ['e4', 'e4'], ['peón a e cuatro', 'e4'], ['caballo a f3', 'Nf3'], ['mueve el caballo a c3', 'Nc3'],
    ['de e2 a e4', 'e4'], ['juego e2 e4', 'e4'],
  ])('«%s» → %s', (text, san) => {
    expect(parseSpokenMove(START, text)).toEqual({ kind: 'move', san });
  });

  it('entiende el enroque', () => {
    expect(parseSpokenMove(ITALIAN, 'enroque corto')).toEqual({ kind: 'move', san: 'O-O' });
    expect(parseSpokenMove(START, 'enroco').kind).toBe('illegal');
  });

  it('pregunta si hay varias jugadas posibles', () => {
    const r = parseSpokenMove('4k3/8/8/8/8/8/8/1N2KN2 w - - 0 1', 'caballo a d2');
    expect(r).toEqual({ kind: 'ambiguous', options: expect.arrayContaining(['Nbd2', 'Nfd2']) });
  });

  it('rechaza jugadas ilegales y deja pasar las preguntas', () => {
    expect(parseSpokenMove(START, 'juega e5').kind).toBe('illegal');
    expect(parseSpokenMove(START, '¿qué está intentando hacer mi rival en esta posición?').kind).toBe('none');
  });

  it('corona la dama por defecto y la pieza pedida si se nombra', () => {
    const fen = '8/4P3/8/8/8/8/8/k3K3 w - - 0 1';
    expect(parseSpokenMove(fen, 'e8')).toEqual({ kind: 'move', san: 'e8=Q' });
    expect(parseSpokenMove(fen, 'juega e8 corona caballo')).toEqual({ kind: 'move', san: 'e8=N' });
  });

  it('reconoce casillas dichas con palabras', () => {
    expect(spokenSquares('hache cinco y efe tres')).toEqual(['h5', 'f3']);
  });
});

describe('lectura en voz alta', () => {
  it.each([
    ['Nf3', 'caballo a f3'], ['Bxf7+', 'alfil toma f7, jaque'], ['O-O', 'enroque corto'], ['O-O-O', 'enroque largo'],
    ['exd5', 'peón de e toma d5'], ['e8=Q#', 'peón e8 y corona dama, jaque mate'], ['e4', 'peón e4'],
  ])('%s → %s', (san, spoken) => expect(sanToSpeech(san)).toBe(spoken));

  it('convierte las jugadas marcadas de un texto', () => {
    expect(speakableText('Juega [[Nf3]] y luego **enroca** con [[O-O]].')).toBe('Juega caballo a f3 y luego enroca con enroque corto.');
  });
});

describe('jugadas escritas por la IA', () => {
  it('conserva las legales y elimina las inventadas', () => {
    const r = sanitizeMoves('Puedes jugar [[Nf3]] o [[Qh5]], pero no Qxf7.', { fen: START });
    expect(r.text).toContain('[[Nf3]]');
    expect(r.removed).toEqual(['Qh5', 'Qxf7']);
  });
  it('acepta jugadas de una variante del motor', () => {
    const r = sanitizeMoves('Tras [[e4]] [[e5]] llega [[Nf3]].', { fen: START, engineLines: [{ san: ['e4', 'e5', 'Nf3'] }] });
    expect(r.removed).toEqual([]);
  });
  it('marca las jugadas de las respuestas sin conexión', () => {
    expect(markSans('Considera Nf3 y O-O.')).toBe('Considera [[Nf3]] y [[O-O]].');
  });
});

describe('comentarios de Vega', () => {
  const base = { text: '', facts: null, lossCp: 0, conceptGuess: '' } as unknown as MoveVerdict;
  it('saluda y explica qué puede hacer', () => {
    expect(greeting('Ana', 'w', 'guiado', rnd)).toMatch(/Hola, Ana\. Soy Vega\. Juegas con las blancas/);
    expect(greeting('', 'b', 'independiente', rnd)).toMatch(/no te daré pistas/);
  });
  it('felicita una jugada excelente y calla las razonables si habla poco', () => {
    expect(reactToMyMove({ ...base, cls: 'excelente', acceptable: true }, 'e4', START, 'normal', 'guiado', rnd)).toMatch(/\[\[e4\]\]/);
    expect(reactToMyMove({ ...base, cls: 'razonable', acceptable: true }, 'a3', START, 'poco', 'guiado', rnd)).toBeNull();
  });
  it('explica un error con la refutación verificada', () => {
    const t = reactToMyMove({ ...base, cls: 'error', acceptable: false, refutation: ['Qxf7#'] }, 'a3', START, 'normal', 'guiado', rnd)!;
    expect(t).toMatch(/error/);
    expect(t).toMatch(/\[\[Qxf7#\]\]/);
    expect(t).toMatch(/intentar otra/);
  });
  it('avisa de las amenazas del rival, pero no en modo independiente', () => {
    // 1.e4 e5 2.Bc4 Nc6 3.Qh5: las negras están amenazadas con mate en f7
    const before = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 2 3';
    const after = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3';
    expect(reactToOpponent(before, 'Qh5', after, 'b', 'poco', 'guiado', rnd)).toMatch(/mate/);
    expect(reactToOpponent(before, 'Qh5', after, 'b', 'normal', 'independiente', rnd)).toBeNull();
  });
});
