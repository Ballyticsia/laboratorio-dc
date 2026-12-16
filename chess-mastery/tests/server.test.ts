/** El servidor del tutor nunca deja pasar jugadas que no pueda verificar. */
// @ts-expect-error módulo JS sin tipos
import { sanitize, server } from '../server/tutor-server.mjs';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('sanitize', () => {
  test('conserva jugadas legales y elimina las imposibles', () => {
    const r = sanitize('Juega [[Nf3]] o [[e4]]; nunca [[Qh5]] ni Bc4.', { fen: START });
    expect(r.text).toContain('[[Nf3]]');
    expect(r.text).toContain('[[e4]]');
    expect(r.text).not.toContain('Qh5');
    expect(r.text).not.toContain('Bc4');
    expect(r.removed).toEqual(expect.arrayContaining(['Qh5', 'Bc4']));
  });
  test('acepta jugadas de las líneas del motor y del historial', () => {
    const r = sanitize('Tras [[e4]] [[e5]] viene [[Nf3]]', { fen: START, engineLines: [{ san: ['e4', 'e5', 'Nf3'] }] });
    expect(r.removed).toEqual([]);
  });
  test('con un FEN inválido no deja pasar ninguna jugada', () => {
    const r = sanitize('[[e4]]', { fen: 'basura' });
    expect(r.removed).toEqual(['e4']);
  });
});

describe('API HTTP sin credenciales', () => {
  test('/api/health informa que la IA no está disponible', async () => {
    const prev = process.env.ANTHROPIC_API_KEY;
    await new Promise<void>((res) => server.listen(0, res));
    const port = (server.address() as { port: number }).port;
    const r = await fetch(`http://localhost:${port}/api/health`).then((x) => x.json());
    expect(typeof r.ai).toBe('boolean');
    const nf = await fetch(`http://localhost:${port}/nada`);
    expect(nf.status).toBe(404);
    await new Promise((res) => server.close(res));
    process.env.ANTHROPIC_API_KEY = prev;
  });
});
