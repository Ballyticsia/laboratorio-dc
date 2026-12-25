/** Partidas de Carlsen: los datos son legales y coherentes, las cifras de las ideas se pueden recalcular y la página funciona. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen, cleanup, waitFor, fireEvent } from '@testing-library/react';
import { Chess, type Square } from 'chess.js';
import App from '../src/App';
import { __setState, defaultProgress } from '../src/progress/store';
import {
  __setFetcher, loadIndex, loadMoves, reviewGame, surname, carlsenScore, filterGames, fmtEval, mateOf, type CGame, type CMoves, type CIndex, type CPly,
} from '../src/carlsen/data';
import { explainPly } from '../src/carlsen/explain';
import { advantageText } from '../src/components/EvalGraph';

const DIR = join(__dirname, '../public/carlsen');
const disk = async (url: string) => JSON.parse(readFileSync(join(DIR, url.replace(/^carlsen\//, '')), 'utf8'));
beforeEach(() => { __setFetcher(disk); __setState(defaultProgress()); window.location.hash = '#/'; });
afterEach(cleanup);

type Reviewed = { g: CGame; m: CMoves | undefined; ps: CPly[]; evals: number[] };
let reviewed: Promise<Reviewed[]> | null = null;
/** Reproduce todas las partidas una sola vez (lo usan dos pruebas); cede el hilo de vez en cuando para que el ejecutor de pruebas siga respondiendo. */
function allGames(idx: CIndex) {
  reviewed ??= (async () => {
    const out: Reviewed[] = [];
    for (const g of idx.games) {
      const m = await loadMoves(g.id, idx.chunk);
      out.push({ g, m, ps: m ? reviewGame(g, m) : [], evals: m?.evals ?? [] }); // reviewGame lanzaría con una jugada ilegal
      if (out.length % 40 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    return out;
  })();
  return reviewed;
}

test('cada partida del índice tiene sus jugadas, todas legales, con una evaluación por posición', async () => {
  const idx = await loadIndex();
  expect(idx.games.length).toBe(idx.count);
  let positions = 0;
  for (const { g, m, ps } of await allGames(idx)) {
    expect(m, `partida ${g.id}`).toBeTruthy();
    expect(m!.sans.length).toBe(g.plies);
    expect(m!.evals.length).toBe(g.plies + 1);
    expect(m!.bests.length).toBe(g.plies);
    for (const p of ps) if (!p.isBest) expect(p.best, `${g.id} jugada ${p.ply}: la mejor jugada guardada es legal`).toBeTruthy();
    positions += m!.evals.length;
    expect(g.white.startsWith('Carlsen,M') || g.black.startsWith('Carlsen,M')).toBe(true);
    expect(g.carlsen).toBe(g.white.startsWith('Carlsen,M') ? 'w' : 'b');
  }
  expect(positions).toBe(idx.positions);
}, 300000);

test('las cifras de las ideas salen de los datos: se recalculan igual en TypeScript', async () => {
  const idx = await loadIndex();
  const all = (await allGames(idx)).filter(({ g }) => g.tc === 'c' && carlsenScore(g) !== null);
  const idea = (id: string) => idx.ideas.find((i) => i.id === id)!.n as Record<string, number>;
  const ce = (g: CGame, v: number) => (g.carlsen === 'w' ? 1 : -1) * Math.max(-1500, Math.min(1500, mateOf(v) !== null ? Math.sign(v) * 1500 : v));

  // apertura: igualdad (±0,5) tras la jugada 15
  const s = all.filter(({ g }) => g.plies >= 40);
  const eq = s.filter(({ g, evals }) => Math.abs(ce(g, evals[30])) <= 50);
  expect(idea('apertura')).toMatchObject({ set: s.length, eq: eq.length, win: eq.filter(({ g }) => carlsenScore(g) === 1).length, loss: eq.filter(({ g }) => carlsenScore(g) === 0).length });

  // ventaja: llegar a +2 dos posiciones seguidas desde la jugada 10
  const reach = (g: CGame, evals: number[], t: (v: number) => boolean) => { for (let i = 20; i < evals.length - 1; i++) if (t(ce(g, evals[i])) && t(ce(g, evals[i + 1]))) return true; return false; };
  const adv = all.filter(({ g, evals }) => reach(g, evals, (v) => v >= 200));
  const dis = all.filter(({ g, evals }) => reach(g, evals, (v) => v <= -200));
  expect(idea('ventaja')).toMatchObject({ adv: adv.length, advWin: adv.filter(({ g }) => carlsenScore(g) === 1).length, dis: dis.length, saved: dis.filter(({ g }) => carlsenScore(g)! >= 0.5).length });

  // errores: la pérdida de cada jugada se calcula igual en la app y en el script
  const mine = all.flatMap(({ ps }) => ps.filter((p) => p.carlsen));
  const opp = all.flatMap(({ ps }) => ps.filter((p) => !p.carlsen));
  expect(idea('errores')).toMatchObject({ mine: mine.length, mineErr: mine.filter((p) => p.loss > 160).length, opp: opp.length, oppErr: opp.filter((p) => p.loss > 160).length });

  // la precisión de cada partida en el índice coincide con la que calcula la app
  for (const { g, ps } of all.slice(0, 200)) {
    const m = ps.filter((p) => p.carlsen);
    const acc = m.reduce((a, p) => a + 100 * Math.exp(-p.loss / 300), 0) / m.length;
    expect(Math.abs(acc - g.acc!), `precisión de ${g.id}`).toBeLessThan(0.06);
  }
}, 300000);

test('cada idea tiene cifra, consejo y ejemplos que existen', async () => {
  const idx = await loadIndex();
  expect(idx.ideas.length).toBeGreaterThanOrEqual(8);
  for (const i of idx.ideas) {
    expect(i.fig && i.figLabel && i.data && i.tip && i.think, i.id).toBeTruthy();
    for (const e of i.examples) {
      expect(idx.byId.has(e.id), `${i.id}: ejemplo ${e.id}`).toBe(true);
      expect(e.ply).toBeLessThanOrEqual(idx.byId.get(e.id)!.plies);
      // la posición que se dibuja en la ficha es legal y su última jugada está en el tablero
      expect(e.fen, `${i.id}: posición del ejemplo`).toBeTruthy();
      const b = new Chess(e.fen!);
      if (e.last) expect(b.get(e.last.slice(2, 4) as Square), `${i.id}: ${e.last}`).toBeTruthy();
    }
    expect(i.examples.length, i.id).toBeGreaterThan(0)
  }
  for (const c of idx.collections) for (const id of c.ids) expect(idx.byId.has(id), `${c.id}: ${id}`).toBe(true);
});

// partida inventada para probar las explicaciones: el mate del pastor, con evaluaciones a mano
const fake: CGame = { id: -1, white: 'Carlsen,M', black: 'Rival,X', result: '1-0', date: '2020.01.01', event: 'Prueba', site: '', round: '', eco: '', whiteElo: '', blackElo: '', plies: 7, carlsen: 'w', tc: 'c', acc: null };
const sans = ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'];
const moves = { id: -1, sans, evals: [30, 30, 30, 30, 30, 0, 29999, 30000], bests: [null, null, null, null, null, 'd8e7', null] };

test('las explicaciones salen de los hechos: error del rival, mate y la mejor jugada del motor', () => {
  const ps = reviewGame(fake, moves);
  expect(ps[5]).toMatchObject({ carlsen: false, isBest: false, best: 'Qe7' });
  expect(ps[5].loss).toBeGreaterThan(1000);
  expect(ps[5].cls).toBe('error grave');
  const e5 = explainPly(ps, 5, { carlsen: 'Carlsen', opp: 'Rival' }, 'en');
  expect(e5.who).toBe('Rival');
  expect(e5.engine).toContain('Qe7');
  expect(e5.think?.title).toBe('¿Cómo lo aprovecha Carlsen?');
  const e6 = explainPly(ps, 6, { carlsen: 'Carlsen', opp: 'Rival' }, 'en');
  expect(ps[6]).toMatchObject({ cls: 'excelente', isBest: true, loss: 0 });
  expect(e6.facts.join(' ')).toMatch(/jaque mate/i);
  expect(e6.think?.id).toBe('mate');
  expect(e6.engine).toContain('Jaque mate');
  // la jugada que no se aparta del motor no inventa una alternativa
  const e0 = explainPly(ps, 0, { carlsen: 'Carlsen', opp: 'Rival' }, 'en');
  expect(e0.engine).toMatch(/^Es la jugada que elige el motor/);
});

test('el enroque y el rey en el final reciben su idea', () => {
  const c = new Chess();
  const line = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'O-O'];
  for (const s of line) c.move(s);
  const g = { ...fake, plies: line.length };
  const ps = reviewGame(g, { id: -2, sans: line, evals: new Array(line.length + 1).fill(20), bests: new Array(line.length).fill(null) });
  expect(explainPly(ps, 6, { carlsen: 'Carlsen', opp: 'Rival' }, 'es').think?.id).toBe('enroque');
  // final de reyes y peones (sin damas): Carlsen mueve el rey
  const endFen = '8/5k2/8/3p4/3P4/8/5K2/8 w - - 0 50';
  const end = [{ ...ps[0], ply: 98, san: 'Ke3', uci: 'f2e3', color: 'w' as const, fenBefore: endFen, fenAfter: '', from: 'f2', to: 'e3', evalBefore: 0, evalAfter: 0, mateAfter: null, loss: 0, cls: 'excelente' as const, isBest: true, carlsen: true }];
  expect(explainPly(end, 0, { carlsen: 'Carlsen', opp: 'Rival' }, 'es').think?.id).toBe('rey');
});

test('textos de evaluación y búsqueda de partidas', async () => {
  expect(fmtEval(34)).toBe('+0,3');
  expect(fmtEval(-150)).toBe('−1,5');
  expect(fmtEval(29997)).toBe('+M3');
  expect(fmtEval(-30000)).toBe('mate');
  const idx = await loadIndex();
  const g = idx.games.find((x) => x.tc === 'c')!;
  const opp = (g.carlsen === 'w' ? g.black : g.white).split(',')[0];
  const found = filterGames(idx.games, { q: `${opp.toLowerCase()} ${g.date.slice(0, 4)}` });
  expect(found.some((x) => x.id === g.id)).toBe(true);
  expect(filterGames(idx.games, { tc: 'c', result: 'w' }).every((x) => x.tc === 'c' && carlsenScore(x) === 1)).toBe(true);
});

test('la página muestra las ideas y una partida con su explicación', async () => {
  window.location.hash = '#/carlsen';
  const { unmount } = render(<App />);
  await waitFor(() => expect(screen.getByText('Cómo juega Carlsen')).toBeTruthy());
  const idx = await loadIndex();
  for (const i of idx.ideas) expect(screen.getByText(i.title)).toBeTruthy();
  // cada idea es una ficha con una posición real que lleva a su página
  expect(document.querySelectorAll('.cz-tile .mini').length).toBe(idx.ideas.length);
  unmount();
  const idea = idx.ideas.find((i) => i.id === 'finales')!;
  window.location.hash = '#/carlsen/idea/finales';
  const v = render(<App />);
  await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: idea.title })).toBeTruthy());
  expect(screen.getByText(idea.think)).toBeTruthy();
  expect(screen.getByText(idea.fig)).toBeTruthy();
  const tabs = screen.getAllByRole('button', { pressed: false }).filter((b) => b.classList.contains('cz-exb'));
  expect(tabs.length).toBe(idea.examples.length - 1);
  const first = idea.examples[0];
  expect(screen.getByRole('link', { name: /Ver la partida/ }).getAttribute('href')).toBe(`#/carlsen/partida/${first.id}/${first.ply}`);
  fireEvent.click(tabs[0]);
  const second = idea.examples[1];
  expect(screen.getByRole('link', { name: /Ver la partida/ }).getAttribute('href')).toBe(`#/carlsen/partida/${second.id}/${second.ply}`);
  v.unmount();
  const g = idx.games.find((x) => x.plies > 30 && x.tc === 'c')!;
  window.location.hash = `#/carlsen/partida/${g.id}/21`;
  render(<App />);
  await waitFor(() => expect(document.querySelector('.rv-card')).not.toBeNull(), { timeout: 10000 });
  expect(document.querySelector('.rv-card .coach-bubble')?.textContent).toMatch(/motor/);
  expect(screen.getByText('Resumen de la partida')).toBeTruthy();
  // la gráfica se ve desde Carlsen: dice de quién es cada zona y quién va mejor en la jugada actual
  const opp = surname(g.carlsen === 'w' ? g.black : g.white);
  expect(screen.getByText('▲ Ventaja de Carlsen')).toBeTruthy();
  expect(screen.getByText(`▼ Ventaja de ${opp}`)).toBeTruthy();
  expect(document.querySelector('.eg-now')?.textContent).toMatch(/^11\. /);
});

test('el texto de la gráfica de ventaja dice quién va mejor y por cuánto', () => {
  const s = { me: 'Carlsen', opp: 'Anand', meAdv: '', oppAdv: '' };
  expect(advantageText(10, 'w', s)).toBe('Igualado');
  expect(advantageText(60, 'w', s)).toBe('Carlsen: ligera ventaja (+0,6)');
  expect(advantageText(60, 'b', s)).toBe('Anand: ligera ventaja (+0,6)');
  expect(advantageText(-180, 'b', s)).toBe('Carlsen: clara ventaja (+1,8)');
  expect(advantageText(400, 'w', s)).toBe('Carlsen: va ganando (+4,0)');
  expect(advantageText(29997, 'w', s)).toBe('Carlsen: mate en 3'); // datos de Carlsen
  expect(advantageText(-30000, 'w', s)).toBe('Anand: jaque mate');
  expect(advantageText(9980, 'b', s)).toBe('Anand: mate en 2'); // motor de la app
});
