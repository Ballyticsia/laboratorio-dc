/** Categorías de una jugada en la revisión, de mejor a peor, con su icono (las usan tus partidas y las de Carlsen). */
import type { BadgeKind } from '../board/Board';
import type { MoveClass } from '../engine';

export interface Judged { cls: MoveClass; san: string; best?: string }
export interface Kind { id: string; label: string; ico: string; tone: string; test: (p: Judged) => boolean }

export const KINDS: Kind[] = [
  { id: 'mejor', label: 'La mejor', ico: '★', tone: 'k-best', test: (p) => p.cls === 'excelente' && (p.best === p.san || p.san.includes('#')) },
  { id: 'excelente', label: 'Excelente', ico: '!', tone: 'k-good', test: (p) => p.cls === 'excelente' && p.best !== p.san && !p.san.includes('#') },
  { id: 'buena', label: 'Buena', ico: '✓', tone: 'k-ok', test: (p) => p.cls === 'buena' },
  { id: 'razonable', label: 'Razonable', ico: '~', tone: 'k-info', test: (p) => p.cls === 'razonable' },
  { id: 'imprecision', label: 'Imprecisión', ico: '?!', tone: 'k-warn', test: (p) => p.cls === 'imprecisión' },
  { id: 'error', label: 'Error', ico: '?', tone: 'k-bad', test: (p) => p.cls === 'error' },
  { id: 'grave', label: 'Error grave', ico: '??', tone: 'k-worst', test: (p) => p.cls === 'error grave' },
];

export const BADGE_OF: Record<string, BadgeKind> = { mejor: 'best', excelente: 'great', buena: 'good', razonable: 'fine', imprecision: 'inacc', error: 'mistake', grave: 'blunder' };
export const kindOf = (p: Judged): Kind => KINDS.find((k) => k.test(p)) ?? KINDS[3];
