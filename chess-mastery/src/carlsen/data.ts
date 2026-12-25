/**
 * Partidas de Carlsen: datos generados por scripts/carlsen/build_data.py a partir de la colección
 * goatchess (licencia MIT) y del análisis de Stockfish de cada posición. Se cargan bajo demanda.
 */
import { Chess } from 'chess.js';
import { classifyLoss, type MoveClass } from '../engine';
import type { Color } from '../chess/util';

export type Tc = 'c' | 'r' | 'b' | 'o';
export const TC_NAME: Record<Tc, string> = { c: 'Clásica', r: 'Rápida', b: 'Relámpago', o: 'Exhibición' };

export interface CGame {
  id: number; white: string; black: string; result: string; date: string; event: string; site: string; round: string;
  eco: string; whiteElo: string; blackElo: string; plies: number; carlsen: Color; tc: Tc; acc: number | null;
}
/** Un ejemplo de una idea: se abre en `ply`; `fen` y `last` son la posición que se dibuja y su última jugada. */
export interface IdeaExample { id: number; ply: number; label: string; fen?: string; last?: string | null }
export interface Idea {
  id: string; icon: string; title: string; fig: string; figLabel: string; data: string; tip: string; think: string;
  examples: IdeaExample[]; n: Record<string, unknown>;
}
export interface Collection { id: string; title: string; text: string; ids: number[] }
/** Por año (partidas clásicas): % de jugadas excelentes o buenas, errores cada 100 jugadas y % de puntos. */
export interface YearStat { y: number; n: number; acc: number; good: number; err: number; score: number }
export interface CIndex {
  source: string; engine: string; chunk: number; count: number; positions: number; byTc: Record<Tc, number>;
  from: string; to: string; ideas: Idea[]; years: YearStat[]; collections: Collection[]; games: CGame[];
  byId: Map<number, CGame>;
}
/** Jugadas y análisis de una partida: evaluación (blancas, cp; |v| ≥ 20000 es mate) de cada posición y mejor jugada. */
export interface CMoves { id: number; sans: string[]; evals: number[]; bests: (string | null)[] }

type Fetcher = (url: string, onBytes?: (n: number) => void) => Promise<unknown>;

/** Descarga un JSON contando los bytes recibidos (los archivos no traen su tamaño). */
async function fetchJson(url: string, onBytes?: (n: number) => void): Promise<unknown> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`No se pudo cargar ${url} (${res.status})`);
  if (!res.body || !onBytes) return res.json();
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); got += value.length; onBytes(got);
  }
  const all = new Uint8Array(got);
  let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
  return JSON.parse(new TextDecoder().decode(all));
}

let fetcher: Fetcher = fetchJson;
let base = 'carlsen/';
/** Para las pruebas: lee los archivos de otra forma (por ejemplo, del disco). */
export function __setFetcher(f: Fetcher, b = 'carlsen/') { fetcher = f; base = b; indexP = null; chunks.clear(); }

let indexP: Promise<CIndex> | null = null;
const chunks = new Map<number, Promise<Map<number, CMoves>>>();

export function loadIndex(onBytes?: (n: number) => void): Promise<CIndex> {
  if (!indexP) {
    indexP = fetcher(base + 'index.json', onBytes).then((raw) => {
      const j = raw as Omit<CIndex, 'games' | 'byId'> & { fields: string[]; games: unknown[][] };
      const games = j.games.map((r) => Object.fromEntries(j.fields.map((f, i) => [f, r[i]])) as unknown as CGame);
      return { ...j, games, byId: new Map(games.map((g) => [g.id, g])) };
    });
    indexP.catch(() => { indexP = null; });
  }
  return indexP;
}

export function loadMoves(id: number, chunkSize = 100, onBytes?: (n: number) => void): Promise<CMoves | undefined> {
  const k = Math.floor(id / chunkSize);
  let p = chunks.get(k);
  if (!p) {
    p = fetcher(`${base}p${k}.json`, onBytes).then((raw) => new Map((raw as [number, string, number[], string][]).map(([gid, m, e, b]) => [gid, {
      id: gid, sans: m ? m.split(' ') : [], evals: e, bests: b ? b.split(' ').map((x) => (x === '-' ? null : x)) : [],
    }])));
    chunks.set(k, p);
    p.catch(() => chunks.delete(k));
  }
  return p.then((m) => m.get(id));
}

// ---------------------------------------------------------------------------
// Análisis de cada jugada a partir de los datos guardados (misma regla que la revisión de tus partidas)

const MATE = 20000;
export const clampCp = (v: number) => (Math.abs(v) >= MATE ? (v > 0 ? 1500 : -1500) : Math.max(-1500, Math.min(1500, v)));
/** Mate en N para las blancas (positivo) o las negras (negativo); null si no hay mate. 0: la posición ya es mate. */
export const mateOf = (v: number): number | null => (Math.abs(v) >= MATE ? Math.sign(v) * (30000 - Math.abs(v)) : null);

export interface CPly {
  ply: number; san: string; uci: string; color: Color; fenBefore: string; fenAfter: string;
  from: string; to: string;
  evalBefore: number; evalAfter: number; mateAfter: number | null;
  loss: number; cls: MoveClass; isBest: boolean; bestUci?: string; best?: string; carlsen: boolean;
}

/** Reproduce la partida y calcula la pérdida y la categoría de cada jugada. */
export function reviewGame(g: Pick<CGame, 'carlsen'>, m: CMoves): CPly[] {
  const c = new Chess();
  const out: CPly[] = [];
  for (let i = 0; i < m.sans.length; i++) {
    const fenBefore = c.fen();
    const color = c.turn();
    const mv = c.move(m.sans[i]);
    const uci = mv.from + mv.to + (mv.promotion ?? '');
    const bestUci = m.bests[i] ?? undefined;
    const isBest = !bestUci || bestUci === uci;
    const sign = color === 'w' ? 1 : -1;
    const mated = c.isCheckmate();
    const loss = isBest || mated ? 0 : Math.max(0, sign * clampCp(m.evals[i]) - sign * clampCp(m.evals[i + 1]));
    let best: string | undefined = mv.san;
    if (!isBest && bestUci) {
      try { best = new Chess(fenBefore).move({ from: bestUci.slice(0, 2), to: bestUci.slice(2, 4), promotion: bestUci[4] }).san; } catch { best = undefined; }
    }
    out.push({
      ply: i, san: mv.san, uci, color, fenBefore, fenAfter: c.fen(), from: mv.from, to: mv.to,
      evalBefore: clampCp(m.evals[i]), evalAfter: clampCp(m.evals[i + 1]), mateAfter: mateOf(m.evals[i + 1]),
      loss, cls: mated ? 'excelente' : classifyLoss(loss), isBest: isBest || mated, bestUci: isBest ? undefined : bestUci, best,
      carlsen: color === g.carlsen,
    });
  }
  return out;
}

export function accuracy(ps: CPly[]): number {
  return ps.length ? ps.reduce((a, p) => a + 100 * Math.exp(-p.loss / 300), 0) / ps.length : 0;
}

// ---------------------------------------------------------------------------
// Textos

/** «Carlsen,M» → «Carlsen»; «Anand,V» → «Anand». */
export const surname = (name: string) => name.split(',')[0].trim();
export const opponentOf = (g: CGame) => (g.carlsen === 'w' ? g.black : g.white);
export const oppEloOf = (g: CGame) => Number(g.carlsen === 'w' ? g.blackElo : g.whiteElo) || 0;
export const yearOf = (g: CGame) => g.date.slice(0, 4);
/** Resultado para Carlsen: 1, ½ o 0 (null si no terminó). */
export function carlsenScore(g: CGame): number | null {
  const s = ({ '1-0': 1, '0-1': 0, '1/2-1/2': 0.5 } as Record<string, number>)[g.result];
  if (s === undefined) return null;
  return g.carlsen === 'w' ? s : 1 - s;
}
export const RESULT_WORD = (s: number | null) => (s === 1 ? 'Ganó' : s === 0 ? 'Perdió' : s === 0.5 ? 'Tablas' : 'Sin terminar');
/** Evaluación en peones con coma: +0,4 / −1,2 / mate en 3. */
export function fmtEval(v: number): string {
  const mt = mateOf(v);
  if (mt !== null) return mt === 0 ? 'mate' : `${mt > 0 ? '+' : '−'}M${Math.abs(mt)}`;
  const p = Math.abs(v) / 100;
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${p.toFixed(1).replace('.', ',')}`;
}

/** Búsqueda de partidas por rival, torneo, lugar o año, con filtros. */
export interface GameFilter { q?: string; tc?: Tc | ''; color?: Color | ''; result?: 'w' | 'd' | 'l' | '' }
export function filterGames(games: CGame[], f: GameFilter): CGame[] {
  const words = (f.q ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/\s+/).filter(Boolean);
  return games.filter((g) => {
    if (f.tc && g.tc !== f.tc) return false;
    if (f.color && g.carlsen !== f.color) return false;
    if (f.result) {
      const s = carlsenScore(g);
      if (f.result === 'w' ? s !== 1 : f.result === 'l' ? s !== 0 : s !== 0.5) return false;
    }
    if (!words.length) return true;
    const hay = `${opponentOf(g)} ${g.event} ${g.site} ${g.date.slice(0, 4)} ${g.eco}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return words.every((w) => hay.includes(w));
  });
}
