/**
 * Puntuación estimada (al estilo Elo) a partir de tus partidas contra la
 * computadora sin ayuda (modo «contra la computadora», desde la posición inicial).
 * Cada nivel del rival tiene una fuerza aproximada; la puntuación sube si ganas
 * o empatas contra rivales más fuertes y baja si pierdes contra más débiles.
 * Es una estimación propia de esta app: no es tu Elo FIDE ni el de otras webs.
 */
import { LEVELS } from '../engine';
import { START_FEN } from '../chess/util';
import type { GameRecord } from './store';

export const START_RATING = 800;
/** Con menos partidas que esto la puntuación es provisional. */
export const PROVISIONAL = 5;

export const levelElo = (level: number) => Number((LEVELS[level - 1]?.elo ?? '').replace(/\D/g, '')) || START_RATING;

/** Resultado desde tu punto de vista: 1 ganas, ½ tablas, 0 pierdes; null si no terminó. */
export function myScore(g: GameRecord): number | null {
  if (g.result === '1/2-1/2') return 0.5;
  if (g.result === '1-0') return g.playerColor === 'w' ? 1 : 0;
  if (g.result === '0-1') return g.playerColor === 'b' ? 1 : 0;
  return null;
}

const sameStart = (fen: string) => fen.split(' ').slice(0, 4).join(' ') === START_FEN.split(' ').slice(0, 4).join(' ');
export const countsForRating = (g: GameRecord) => g.mode === 'independiente' && g.level > 0 && sameStart(g.startFen) && myScore(g) !== null;

export interface RatingInfo { rating: number; games: number; provisional: boolean; series: { date: string; rating: number; delta: number; gameId: string }[]; w: number; d: number; l: number; peak: number }

export function computeRating(games: GameRecord[]): RatingInfo {
  const list = games.filter(countsForRating).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1));
  let r = START_RATING, w = 0, d = 0, l = 0, peak = START_RATING;
  const series: RatingInfo['series'] = [];
  list.forEach((g, i) => {
    const s = myScore(g)!;
    const opp = levelElo(g.level);
    const expected = 1 / (1 + 10 ** ((opp - r) / 400));
    const k = i < 10 ? 40 : 24;
    const delta = Math.round(k * (s - expected));
    r = Math.max(100, r + delta);
    peak = Math.max(peak, r);
    if (s === 1) w++; else if (s === 0.5) d++; else l++;
    series.push({ date: g.date, rating: r, delta, gameId: g.id });
  });
  return { rating: r, games: list.length, provisional: list.length < PROVISIONAL, series, w, d, l, peak };
}
