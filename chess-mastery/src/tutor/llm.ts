/** Cliente del profesor con IA (backend opcional). Si no está disponible, la app usa coach.ts. */
import { Chess } from 'chess.js';
import { analyze, evalWhite, describeEval } from '../engine';
import { formatSan, type Color, type Notation } from '../chess/util';
import { routineQ2, routineQ3, routineQ4, threatsAgainst } from './coach';

let health: Promise<boolean> | null = null;

export function aiAvailable(): Promise<boolean> {
  health ??= fetch('api/health', { signal: AbortSignal.timeout(4000) })
    .then((r) => (r.ok ? r.json() : { ai: false }))
    .then((j) => !!j.ai)
    .catch(() => false);
  return health;
}

export function resetAiCheck() { health = null; }

export interface ChatTurn { role: 'user' | 'coach'; text: string }

export interface AiContext {
  fen: string;
  me: Color;
  history: string[];
  lessonGoal?: string;
  weakConcepts?: string[];
  allowSolution?: boolean;
}

/** Construye los hechos verificados que se envían al modelo. */
export async function buildFacts(ctx: AiContext) {
  const c = new Chess(ctx.fen);
  const lines = c.isGameOver() ? [] : await analyze(ctx.fen, { depth: 12, multipv: 3 });
  const ev = await evalWhite(ctx.fen, 12);
  const t = threatsAgainst(ctx.fen, ctx.me);
  return {
    fen: ctx.fen,
    turn: c.turn(),
    me: ctx.me,
    legal: c.moves(),
    history: ctx.history,
    engineLines: lines.map((l) => ({ san: l.san.slice(0, 6), cp: l.scoreCp, mate: l.mate })),
    evalText: describeEval(ev.cp, ev.mate),
    facts: {
      rey: routineQ2(ctx.fen, ctx.me, 'en').a,
      piezas_atacadas: routineQ3(ctx.fen, ctx.me).a,
      forzantes: routineQ4(ctx.fen, 'en').a,
      amenazas_rival: { colgadas: t.hanging.map((h) => h.square), mates: t.mates },
    },
    lessonGoal: ctx.lessonGoal,
    weakConcepts: ctx.weakConcepts,
    allowSolution: ctx.allowSolution,
  };
}

export async function askAi(question: string, ctx: AiContext, chat: ChatTurn[]): Promise<{ text: string; removed: string[] }> {
  const context = await buildFacts(ctx);
  const r = await fetch('api/tutor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, context, chat }),
    signal: AbortSignal.timeout(60000),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || 'Error del tutor');
  return j;
}

/** Sustituye [[SAN]] por la notación elegida por el alumno. */
export function renderMoves(text: string, n: Notation): string {
  return text.replace(/\[\[([^\]]+)\]\]/g, (_, s) => formatSan(s, n));
}
