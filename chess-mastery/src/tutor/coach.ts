/**
 * Profesor virtual "offline": convierte hechos verificados (chess.js + motor) en explicaciones.
 * No inventa jugadas: cada jugada mencionada procede de la lista de jugadas legales o del motor.
 */
import { Chess, type Move } from 'chess.js';
import {
  analyzeMove, hangingPieces, kingZone, forcingMoves, developmentReport, mateThreats, pawnStructure,
  mobility, openFiles, kingSquare, pieces, type MoveFacts,
} from '../chess/analysis';
import {
  type Color, type Square, type Notation, describePiece, formatSan, opposite, withTurn, PIECE_NAME, PIECE_VALUE,
  makeChess, material,
} from '../chess/util';
import type { Arrow, Mark } from '../board/Board';
import { analyze, describeEval, evalWhite, judgeMove, isAcceptable, type MoveClass, type EngineLine, lineScore } from '../engine';

export interface CoachMsg { text: string; marks?: Mark[]; arrows?: Arrow[]; tone?: 'info' | 'good' | 'warn' | 'bad' | 'question' }

const listJoin = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);

// ---------------------------------------------------------------------------
// Amenazas del rival: ¿qué haría si le tocara mover ahora?

export interface ThreatReport { hanging: ReturnType<typeof hangingPieces>; mates: string[]; checks: string[] }

export function threatsAgainst(fen: string, me: Color): ThreatReport {
  const opp = opposite(me);
  const hanging = hangingPieces(fen, me);
  const mates = mateThreats(fen, opp);
  let checks: string[] = [];
  try {
    const c = makeChess(withTurn(fen, opp));
    checks = (c.moves({ verbose: true }) as Move[]).filter((m) => m.san.includes('+')).map((m) => m.san);
  } catch { checks = []; }
  return { hanging, mates, checks };
}

// ---------------------------------------------------------------------------
// Objetivo estratégico de una jugada

export function moveObjective(fen: string, san: string): string[] {
  const f = analyzeMove(fen, san);
  if (!f) return [];
  const goals: string[] = [];
  const before = developmentReport(fen, f.color);
  const after = developmentReport(f.fenAfter, f.color);
  if (f.isMate) return ['da jaque mate'];
  if (f.castle) goals.push('pone el rey a salvo con el enroque y activa la torre');
  if (after.minorsDeveloped > before.minorsDeveloped) goals.push('desarrolla una pieza menor');
  if (after.centerControl > before.centerControl + 1 || after.centerPawns > before.centerPawns) goals.push('aumenta el control del centro');
  if (after.rooksConnected && !before.rooksConnected) goals.push('conecta las torres');
  if (f.captured) goals.push(`captura ${PIECE_NAME[f.captured] === 'peón' ? 'un peón' : 'un ' + PIECE_NAME[f.captured]}`);
  if (f.isCheck) goals.push('da jaque y obliga al rival a responder');
  if (f.promotion) goals.push('corona un peón');
  for (const t of f.tactics) goals.push(t.text);
  const mobBefore = mobility(fen, f.color).find((m) => m.square === f.from)?.moves ?? 0;
  const mobAfter = mobility(f.fenAfter, f.color).find((m) => m.square === f.to)?.moves ?? 0;
  if (f.piece !== 'p' && f.piece !== 'k' && mobAfter >= mobBefore + 3) goals.push(`activa ${PIECE_NAME[f.piece] === 'dama' || PIECE_NAME[f.piece] === 'torre' ? 'la' : 'el'} ${PIECE_NAME[f.piece]} (de ${mobBefore} a ${mobAfter} casillas disponibles)`);
  if (f.piece === 'r') {
    const of = openFiles(f.fenAfter, f.color);
    if (of.open.includes(f.to[0])) goals.push(`ocupa la columna abierta ${f.to[0]}`);
    else if (of.half.includes(f.to[0])) goals.push(`ocupa la columna semiabierta ${f.to[0]}`);
  }
  const ks = kingSquare(f.fenAfter, opposite(f.color));
  if (ks && f.newTargets.length === 0) {
    const zone = kingZone(f.fenAfter, opposite(f.color)).filter((z) => z.status === 'controlada').length;
    const zoneBefore = kingZone(fen, opposite(f.color)).filter((z) => z.status === 'controlada').length;
    if (zone > zoneBefore) goals.push('quita casillas al rey rival');
  }
  if (f.stillHanging.length === 0 && hangingPieces(fen, f.color).length > 0 && hangingPieces(f.fenAfter, f.color).length === 0) goals.push('pone a salvo una pieza que estaba atacada');
  if (f.piece === 'p') {
    const ps = pawnStructure(f.fenAfter, f.color);
    if (ps.passed.includes(f.to)) goals.push('avanza un peón pasado');
  }
  return goals;
}

// ---------------------------------------------------------------------------
// Rutina mental (las 8 preguntas)

export interface RoutineAnswer { q: string; a: string; marks?: Mark[]; arrows?: Arrow[] }

export const ROUTINE_QUESTIONS = [
  '¿Qué cambió con la última jugada del rival?',
  '¿Mi rey está amenazado?',
  '¿Qué piezas están atacadas?',
  '¿Tengo jaques, capturas o amenazas útiles?',
  '¿Qué movimientos candidatos tengo?',
  '¿Cuál podría ser la respuesta de mi adversario?',
  '¿Mi movimiento deja alguna pieza desprotegida?',
  '¿Qué objetivo estratégico cumple mi jugada?',
];

export function routineQ1(fenBefore: string | null, lastSan: string | null, n: Notation): RoutineAnswer {
  const q = ROUTINE_QUESTIONS[0];
  if (!fenBefore || !lastSan) return { q, a: 'Es la primera jugada: observa la posición completa, el centro y la seguridad de ambos reyes.' };
  const f = analyzeMove(fenBefore, lastSan);
  if (!f) return { q, a: 'No pude reconstruir la última jugada.' };
  const parts = [`El rival jugó ${formatSan(f.san, n)}: ${describePiece(f.piece, f.color)} fue de ${f.from} a ${f.to}.`];
  if (f.captured) parts.push(`Capturó ${PIECE_NAME[f.captured] === 'peón' ? 'un peón' : 'una pieza (' + PIECE_NAME[f.captured] + ')'}.`);
  const targets = f.newTargets.filter((t) => t.type !== 'p' || true);
  if (targets.length) parts.push(`Desde ${f.to} ahora ataca ${listJoin(targets.map((t) => `${PIECE_NAME[t.type]} en ${t.square}`))}.`);
  for (const t of f.tactics) parts.push(`Atención: ${t.text}.`);
  return {
    q, a: parts.join(' '),
    arrows: [{ from: f.from, to: f.to, kind: 'threat' }, ...targets.map((t) => ({ from: f.to, to: t.square, kind: 'threat' as const }))],
    marks: targets.map((t) => ({ square: t.square, kind: 'attack' as const })),
  };
}

export function routineQ2(fen: string, me: Color, n: Notation): RoutineAnswer {
  const q = ROUTINE_QUESTIONS[1];
  const c = new Chess(fen);
  const zone = kingZone(fen, me);
  const free = zone.filter((z) => z.status === 'libre' || z.status === 'captura');
  const t = threatsAgainst(fen, me);
  const marks: Mark[] = zone.map((z) => ({ square: z.square, kind: z.status === 'controlada' ? 'controlled' : z.status === 'propia' ? 'blocked' : 'escape' }));
  if (c.inCheck() && c.turn() === me) return { q, a: `Sí: estás en jaque. Debes responder (mover el rey, capturar la pieza que da jaque o interponer). Casillas libres para tu rey: ${free.length ? listJoin(free.map((z) => z.square)) : 'ninguna'}.`, marks };
  if (t.mates.length) return { q, a: `¡Peligro! Si no haces nada, el rival amenaza mate con ${formatSan(t.mates[0], n)}. Tu prioridad absoluta es defenderte.`, marks };
  if (free.length <= 1) return { q, a: `Ahora no hay jaque, pero tu rey tiene muy poco aire (${free.length} casilla${free.length === 1 ? '' : 's'} libre${free.length === 1 ? '' : 's'}). Vigila los jaques en la última fila.`, marks };
  return { q, a: `No hay amenazas directas contra tu rey. Tiene ${free.length} casillas libres a su alrededor.`, marks };
}

export function routineQ3(fen: string, me: Color): RoutineAnswer {
  const q = ROUTINE_QUESTIONS[2];
  const c = new Chess(fen);
  const attacked = pieces(fen, me).filter((p) => p.type !== 'k' && c.attackers(p.square, opposite(me)).length);
  const hanging = hangingPieces(fen, me);
  const mineHang = hangingPieces(fen, opposite(me));
  const marks: Mark[] = [
    ...attacked.map((p) => ({ square: p.square, kind: hanging.some((h) => h.square === p.square) ? 'hanging' as const : 'attack' as const })),
    ...mineHang.map((h) => ({ square: h.square, kind: 'target' as const })),
  ];
  const parts: string[] = [];
  if (!attacked.length) parts.push('Ninguna de tus piezas está atacada.');
  else {
    parts.push(`Piezas tuyas atacadas: ${listJoin(attacked.map((p) => `${PIECE_NAME[p.type]} en ${p.square}`))}.`);
    if (hanging.length) parts.push(`De ellas, se pueden perder: ${listJoin(hanging.map((h) => `${PIECE_NAME[h.type]} en ${h.square} (−${h.loss})`))}. ¡Atiéndelas!`);
    else parts.push('Todas están bien defendidas por ahora.');
  }
  if (mineHang.length) parts.push(`Y al revés: el rival tiene piezas que podrías ganar: ${listJoin(mineHang.map((h) => `${PIECE_NAME[h.type]} en ${h.square}`))}.`);
  return { q, a: parts.join(' '), marks };
}

export function routineQ4(fen: string, n: Notation): RoutineAnswer {
  const q = ROUTINE_QUESTIONS[3];
  const fm = forcingMoves(fen, 8);
  if (!fm.length) return { q, a: 'No tienes jaques, capturas ni amenazas directas. Es momento de mejorar tus piezas con un plan tranquilo.' };
  const good = fm.filter((m) => m.net >= 0);
  const bad = fm.filter((m) => m.net < 0);
  const parts: string[] = [];
  if (good.length) parts.push(`Jugadas forzantes que no pierden material: ${listJoin(good.slice(0, 5).map((m) => `${formatSan(m.san, n)} (${m.note})`))}.`);
  if (bad.length) parts.push(`Cuidado: ${listJoin(bad.slice(0, 3).map((m) => formatSan(m.san, n)))} parecen activas pero pierden material.`);
  return { q, a: parts.join(' '), arrows: good.slice(0, 4).map((m) => { const u = new Chess(fen).move(m.san); return { from: u.from, to: u.to, kind: 'alt' as const }; }) };
}

export async function routineQ5(fen: string, n: Notation): Promise<RoutineAnswer> {
  const q = ROUTINE_QUESTIONS[4];
  const lines = await analyze(fen, { depth: 12, multipv: 3 });
  if (!lines.length) return { q, a: 'No hay jugadas legales.' };
  const arrows: Arrow[] = lines.map((l, i) => { const u = l.uci[0]; return { from: u.slice(0, 2) as Square, to: u.slice(2, 4) as Square, kind: i === 0 ? 'main' : 'alt' }; });
  const desc = lines.map((l) => {
    const goals = moveObjective(fen, l.san[0]);
    return `${formatSan(l.san[0], n)}${goals.length ? ' — ' + goals.slice(0, 2).join('; ') : ''}`;
  });
  return { q, a: `Candidatos que vale la pena comparar: ${desc.join(' · ')}. Antes de elegir, imagina la respuesta del rival a cada uno.`, arrows };
}

export async function routineQ6(fen: string, san: string, n: Notation): Promise<RoutineAnswer> {
  const q = ROUTINE_QUESTIONS[5];
  const c = new Chess(fen);
  try { c.move(san); } catch { return { q, a: 'Esa jugada no es legal.' }; }
  if (c.isGameOver()) return { q, a: c.isCheckmate() ? 'Ninguna: es jaque mate.' : 'La partida termina (tablas).' };
  const [l] = await analyze(c.fen(), { depth: 12 });
  if (!l) return { q, a: '—' };
  const u = l.uci[0];
  const f = analyzeMove(c.fen(), l.san[0]);
  const why = f ? moveObjective(c.fen(), l.san[0]) : [];
  return {
    q, a: `Tras ${formatSan(san, n)}, la respuesta más fuerte del rival sería ${formatSan(l.san[0], n)}${why.length ? ': ' + why.slice(0, 2).join('; ') : ''}.`,
    arrows: [{ from: u.slice(0, 2) as Square, to: u.slice(2, 4) as Square, kind: 'threat' }],
  };
}

export function routineQ7(fen: string, san: string): RoutineAnswer {
  const q = ROUTINE_QUESTIONS[6];
  const f = analyzeMove(fen, san);
  if (!f) return { q, a: 'Jugada ilegal.' };
  const probs: string[] = [];
  if (f.lossOnSquare > 0) probs.push(`${describePiece(f.piece, f.color)} queda en ${f.to} donde el rival puede ganarla (−${f.lossOnSquare})`);
  for (const h of f.newlyHanging) probs.push(`${describePiece(h.type, h.color, h.square)} se queda sin protección suficiente`);
  for (const h of f.stillHanging) probs.push(`${describePiece(h.type, h.color, h.square)} seguía atacada y no la atendiste`);
  if (f.allowsMate.length) probs.push(`permite un mate inmediato (${f.allowsMate[0]})`);
  return {
    q, a: probs.length ? `Sí: ${probs.join('; ')}.` : 'No: tras esta jugada no dejas piezas colgando ni permites mate en una.',
    marks: [...(f.lossOnSquare ? [{ square: f.to, kind: 'hanging' as const }] : []), ...f.newlyHanging.map((h) => ({ square: h.square, kind: 'hanging' as const }))],
  };
}

export function routineQ8(fen: string, san: string): RoutineAnswer {
  const q = ROUTINE_QUESTIONS[7];
  const goals = moveObjective(fen, san);
  return { q, a: goals.length ? `Esta jugada ${listJoin(goals)}.` : 'No encuentro un objetivo claro: pregúntate qué pieza está peor colocada y cómo mejorarla.' };
}

// ---------------------------------------------------------------------------
// Juicio de una jugada del alumno

export interface MoveVerdict extends CoachMsg {
  cls: MoveClass;
  acceptable: boolean;
  best?: EngineLine;
  refutation?: string[];
  facts: MoveFacts | null;
  lossCp: number;
  conceptGuess: string;
}

const CLASS_TONE: Record<MoveClass, CoachMsg['tone']> = {
  excelente: 'good', buena: 'good', razonable: 'info', imprecisión: 'warn', error: 'bad', 'error grave': 'bad',
};

/** Concepto probable detrás de un error (para el historial y los ejercicios de refuerzo). */
export function guessConcept(f: MoveFacts | null, missedTactic?: string, phase?: 'apertura' | 'medio' | 'final'): string {
  if (!f) return 'pensar-amenazas';
  if (f.allowsMate.length) return 'pensar-intenciones';
  if (f.lossOnSquare > 0) return 'pensar-jugada-segura';
  if (f.newlyHanging.length) return 'pensar-desprotegidas';
  if (f.stillHanging.length) return 'pensar-amenazas';
  if (missedTactic === 'mate') return 'mate-patrones';
  if (missedTactic === 'horquilla') return 'tac-horquilla';
  if (missedTactic === 'clavada') return 'tac-clavada';
  if (missedTactic) return 'pensar-candidatas';
  if (phase === 'apertura') return 'ape-principios';
  if (phase === 'final') return 'fin-conversion';
  return 'est-plan';
}

export function gamePhase(fen: string, ply: number): 'apertura' | 'medio' | 'final' {
  const m = material(fen);
  if (m.w + m.b <= 26) return 'final';
  if (ply < 20) return 'apertura';
  return 'medio';
}

export async function judgeStudentMove(fen: string, uci: string, n: Notation, ply = 0): Promise<MoveVerdict> {
  const c = new Chess(fen);
  const mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  const san = mv.san;
  const facts = analyzeMove(fen, san);
  const j = await judgeMove(fen, uci, 12);
  const acceptable = isAcceptable(j.cls);
  const parts: string[] = [];
  const arrows: Arrow[] = [];
  const marks: Mark[] = [];
  const goals = moveObjective(fen, san);
  let refutation: string[] | undefined;
  let missed: string | undefined;

  if (facts?.isMate) return { text: `¡Jaque mate con ${formatSan(san, n)}! Las piezas coordinadas no dejan escapatoria al rey.`, tone: 'good', cls: 'excelente', acceptable: true, facts, lossCp: 0, conceptGuess: '' };

  if (acceptable) {
    parts.push(j.cls === 'excelente' ? `${formatSan(san, n)} es una jugada excelente.` : j.cls === 'buena' ? `${formatSan(san, n)} es una buena jugada.` : `${formatSan(san, n)} es una jugada razonable.`);
    if (goals.length) parts.push(`Cumple un objetivo: ${listJoin(goals.slice(0, 3))}.`);
    if (j.cls === 'razonable' && j.best?.san[0] && j.best.san[0] !== san) {
      const bg = moveObjective(fen, j.best.san[0]);
      parts.push(`Una idea algo más precisa era ${formatSan(j.best.san[0], n)}${bg.length ? ' (' + bg.slice(0, 2).join('; ') + ')' : ''}, pero tu jugada es correcta.`);
    }
  } else {
    parts.push(`${formatSan(san, n)} es ${j.cls === 'error grave' ? 'un error grave' : j.cls === 'error' ? 'un error' : 'una imprecisión'}.`);
    if (facts) {
      if (facts.allowsMate.length) parts.push(`Permite que el rival dé mate con ${formatSan(facts.allowsMate[0], n)}.`);
      else if (facts.lossOnSquare > 0) { parts.push(`${describePiece(facts.piece, facts.color)} queda en ${facts.to}, donde el rival la puede ganar.`); marks.push({ square: facts.to, kind: 'hanging' }); }
      else if (facts.newlyHanging.length) { const h = facts.newlyHanging[0]; parts.push(`Al moverla, ${describePiece(h.type, h.color, h.square)} queda desprotegida.`); marks.push({ square: h.square, kind: 'hanging' }); }
      else if (facts.stillHanging.length) { const h = facts.stillHanging[0]; parts.push(`${describePiece(h.type, h.color, h.square)} estaba atacada y sigue sin defensa.`); marks.push({ square: h.square, kind: 'hanging' }); }
    }
    // refutación del motor
    const after = new Chess(fen); after.move(san);
    const [rep] = after.isGameOver() ? [] : await analyze(after.fen(), { depth: 12 });
    if (rep?.san.length) {
      refutation = rep.san.slice(0, 4);
      const ru = rep.uci[0];
      arrows.push({ from: ru.slice(0, 2) as Square, to: ru.slice(2, 4) as Square, kind: 'threat' });
      const rg = moveObjective(after.fen(), rep.san[0]);
      parts.push(`Consecuencia: el rival responde ${formatSan(rep.san[0], n)}${rg.length ? ' y ' + rg.slice(0, 2).join('; ') : ''}.`);
    }
    if (j.best) {
      const bf = analyzeMove(fen, j.best.san[0]);
      if (bf?.isMate) missed = 'mate';
      else if (bf?.tactics.length) missed = bf.tactics[0].kind;
    }
    parts.push('Inténtalo de nuevo: ¿qué te falta revisar de la rutina?');
  }
  return {
    text: parts.join(' '), tone: CLASS_TONE[j.cls], cls: j.cls, acceptable, best: j.best, refutation, facts, lossCp: j.lossCp, arrows, marks,
    conceptGuess: acceptable ? '' : guessConcept(facts, missed, gamePhase(fen, ply)),
  };
}

// ---------------------------------------------------------------------------
// Preguntas libres al profesor (modo sin API)

export interface AskContext {
  fen: string;
  me: Color;
  lastFen?: string | null;
  lastSan?: string | null;
  notation: Notation;
  lessonGoal?: string;
  weakConcepts?: string[];
}

export const QUICK_QUESTIONS = [
  '¿Qué debería estar observando?',
  '¿Qué está intentando hacer mi rival?',
  '¿Cuál debería ser mi plan?',
  '¿Cómo puedo atacar al rey?',
  '¿Cómo sé cuándo intercambiar piezas?',
  '¿Qué pasaría si juego…?',
  '¿Por qué este movimiento es malo?',
];

function findSanInText(fen: string, text: string): string | null {
  const c = new Chess(fen);
  const legal = c.moves();
  const toEn: Record<string, string> = { R: 'K', D: 'Q', T: 'R', A: 'B', C: 'N' };
  const tokens = text.replace(/[¿?¡!,.;]/g, ' ').split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    const en = tok.replace(/^[RDTAC]/, (m) => toEn[m]).replace(/=([DTAC])/, (_, p) => '=' + toEn[p]);
    for (const cand of [tok, en]) {
      const found = legal.find((s) => s === cand || s.replace(/[+#]/g, '') === cand.replace(/[+#]/g, ''));
      if (found) return found;
    }
    // casilla sola: "e4" → si solo una pieza puede ir
    if (/^[a-h][1-8]$/.test(tok)) {
      const ms = legal.filter((s) => s.replace(/[+#]/g, '').endsWith(tok));
      if (ms.length === 1) return ms[0];
    }
  }
  return null;
}

export async function answerQuestion(question: string, ctx: AskContext): Promise<CoachMsg[]> {
  const q = question.toLowerCase();
  const { fen, me, notation: n } = ctx;
  const c = new Chess(fen);
  const out: CoachMsg[] = [];
  const san = findSanInText(fen, question);

  if (/qu[eé] pasar[ií]a|si juego|y si/.test(q) || (san && /jug|mov|pasa/.test(q))) {
    if (!san) return [{ text: 'Escribe la jugada que quieres probar (por ejemplo «¿Qué pasaría si juego Cf3?» o «e4»). Solo puedo analizar jugadas legales en esta posición.', tone: 'question' }];
    const r7 = routineQ7(fen, san);
    const r6 = await routineQ6(fen, san, n);
    const r8 = routineQ8(fen, san);
    out.push({ text: `${r8.a} ${r7.a}`, marks: r7.marks, tone: 'info' });
    out.push({ text: r6.a, arrows: r6.arrows, tone: 'info' });
    const j = await judgeMove(fen, new Chess(fen).move(san).lan.replace(/[-x]/g, ''), 12).catch(() => null);
    if (j) out.push({ text: isAcceptable(j.cls) ? `Mi valoración: es una jugada ${j.cls}.` : `Mi valoración: sería ${j.cls === 'error grave' ? 'un error grave' : j.cls === 'error' ? 'un error' : 'una imprecisión'} (pierde unos ${(j.lossCp / 100).toFixed(1)} peones de ventaja).`, tone: isAcceptable(j.cls) ? 'good' : 'warn' });
    return out;
  }
  if (/por qu[eé].*(malo|mala|error)|qu[eé] hice mal/.test(q)) {
    if (!ctx.lastFen || !ctx.lastSan) return [{ text: 'Aún no has hecho una jugada que pueda revisar.', tone: 'info' }];
    const uci = (() => { const m = new Chess(ctx.lastFen).move(ctx.lastSan); return m.from + m.to + (m.promotion ?? ''); })();
    const v = await judgeStudentMove(ctx.lastFen, uci, n);
    return [v];
  }
  if (/rival|adversario|oponente|intenta|amenaza/.test(q)) {
    const t = threatsAgainst(fen, me);
    const parts: string[] = [];
    if (t.mates.length) parts.push(`Amenaza mate con ${formatSan(t.mates[0], n)}.`);
    if (t.hanging.length) parts.push(`Puede ganar ${listJoin(t.hanging.map((h) => `${PIECE_NAME[h.type]} en ${h.square}`))}.`);
    if (ctx.lastFen && ctx.lastSan) parts.push(routineQ1(ctx.lastFen, ctx.lastSan, n).a);
    if (!parts.length) parts.push('No veo amenazas inmediatas del rival. Su próximo objetivo probable es mejorar sus piezas o atacar tus puntos débiles; mira qué piezas tuyas tienen solo un defensor.');
    return [{ text: parts.join(' '), marks: t.hanging.map((h) => ({ square: h.square, kind: 'hanging' as const })), tone: t.mates.length || t.hanging.length ? 'warn' : 'info' }];
  }
  if (/observ|mirar|fij/.test(q)) {
    const a = routineQ2(fen, me, n), b = routineQ3(fen, me), d = routineQ4(fen, n);
    return [
      { text: 'Sigue la rutina en orden: primero tu rey, luego tus piezas atacadas, después tus jugadas forzantes.', tone: 'info' },
      { text: a.a, marks: a.marks }, { text: b.a, marks: b.marks }, { text: d.a, arrows: d.arrows },
    ];
  }
  if (/interc|cambiar|cambio/.test(q)) {
    const m = material(fen);
    const diff = (me === 'w' ? m.w - m.b : m.b - m.w);
    const base = 'Reglas prácticas: (1) si tienes ventaja material, cambia piezas (no peones): el final será más fácil de ganar. (2) Si vas perdiendo, evita cambios y busca complicaciones. (3) Cambia las piezas activas del rival y conserva las tuyas activas. (4) Cambia el defensor de una casilla o pieza clave. (5) No cambies si eso desarrolla una pieza rival o te deja con una pieza mala.';
    const now = diff > 0 ? `Ahora tienes ${diff} punto${diff === 1 ? '' : 's'} de ventaja material: los cambios te favorecen.` : diff < 0 ? `Ahora tienes ${-diff} punto${diff === -1 ? '' : 's'} menos: intenta mantener piezas en el tablero.` : 'El material está igualado: cambia solo si mejora tu posición (por ejemplo, quitar una pieza rival muy activa).';
    return [{ text: base, tone: 'info' }, { text: now, tone: 'info' }];
  }
  if (/rey|atacar al rey|mate/.test(q)) {
    const opp = opposite(me);
    const zone = kingZone(fen, opp);
    const ks = kingSquare(fen, opp);
    const free = zone.filter((z) => z.status === 'libre' || z.status === 'captura');
    const dev = developmentReport(fen, opp);
    const parts = [`El rey rival está en ${ks}. Tiene ${free.length} casilla${free.length === 1 ? '' : 's'} de escape (${listJoin(free.map((z) => z.square)) || 'ninguna'}).`];
    if (!dev.castled) parts.push('Todavía no se ha enrocado: abrir el centro con peones puede exponerlo.');
    parts.push('Para atacarlo: (1) acerca más piezas que defensores tenga, (2) abre líneas hacia su enroque, (3) busca quitarle casillas antes de dar jaque. Un jaque sin plan solo empuja al rey a un lugar mejor.');
    const mates = mateInOneMoves(fen);
    if (c.turn() === me && mates.length) parts.push('Pista: ¡existe un mate inmediato en esta posición! Revisa todos tus jaques.');
    return [{ text: parts.join(' '), marks: zone.map((z) => ({ square: z.square, kind: z.status === 'controlada' ? 'controlled' as const : z.status === 'propia' ? 'blocked' as const : 'escape' as const })), tone: 'info' }];
  }
  if (/plan|estrateg|qu[eé] hago|objetivo/.test(q)) {
    return [await suggestPlan(fen, me, n)];
  }
  if (/por qu[eé]|deber[ií]a mover|esta pieza/.test(q) && san) {
    const goals = moveObjective(fen, san);
    return [{ text: goals.length ? `${formatSan(san, n)} ${listJoin(goals)}.` : `No veo un objetivo claro en ${formatSan(san, n)}.`, tone: 'info' }];
  }
  // respuesta general: evaluación y rutina
  const ev = await evalWhite(fen, 12);
  return [
    { text: `No entendí del todo la pregunta, pero esto es lo que veo: ${describeEval(ev.cp, ev.mate)}.`, tone: 'info' },
    { text: 'Puedes preguntarme: «¿Qué está intentando hacer mi rival?», «¿Qué pasaría si juego Cf3?», «¿Cuál debería ser mi plan?», «¿Cómo puedo atacar al rey?» o «¿Por qué mi jugada fue mala?».', tone: 'question' },
  ];
}

function mateInOneMoves(fen: string): string[] {
  const c = new Chess(fen);
  return (c.moves() as string[]).filter((s) => s.includes('#'));
}

export async function suggestPlan(fen: string, me: Color, _n?: Notation): Promise<CoachMsg> {
  const dev = developmentReport(fen, me);
  const ps = pawnStructure(fen, me);
  const opp = pawnStructure(fen, opposite(me));
  const of = openFiles(fen, me);
  const mob = mobility(fen, me).sort((a, b) => a.moves - b.moves);
  const m = material(fen);
  const diff = me === 'w' ? m.w - m.b : m.b - m.w;
  const items: string[] = [];
  const ply = new Chess(fen).moveNumber();
  if (ply <= 12 && dev.minorsDeveloped < dev.minorsTotal) items.push(`Termina el desarrollo: aún tienes piezas menores en casa (${listJoin(dev.undeveloped)}).`);
  if (!dev.castled && dev.canCastle) items.push('Enroca pronto para poner el rey a salvo y conectar las torres.');
  if (dev.castled && !dev.rooksConnected && ply <= 18) items.push('Conecta las torres sacando la dama de la primera fila.');
  if (of.open.length) items.push(`Hay columna${of.open.length > 1 ? 's' : ''} abierta${of.open.length > 1 ? 's' : ''} (${listJoin(of.open)}): coloca allí una torre.`);
  if (mob.length && mob[0].moves <= 2) items.push(`Tu ${PIECE_NAME[mob[0].type]} de ${mob[0].square} está pasivo (solo ${mob[0].moves} jugadas): busca mejorarlo.`);
  if (ps.passed.length) items.push(`Tienes peón pasado en ${listJoin(ps.passed)}: apóyalo y empújalo con piezas detrás.`);
  if (opp.isolated.length) items.push(`El rival tiene peón aislado en ${listJoin(opp.isolated)}: bloquéalo y atácalo.`);
  if (diff >= 3) items.push('Tienes ventaja material: simplifica cambiando piezas y evita riesgos.');
  if (diff <= -3) items.push('Vas con material de menos: busca actividad y complicaciones, evita cambios.');
  const [best] = await analyze(fen, { depth: 12 });
  const goals = best ? moveObjective(fen, best.san[0]) : [];
  return {
    text: (items.length ? 'Plan sugerido: ' + items.join(' ') : 'La posición es tranquila: identifica tu pieza peor colocada y mejórala.')
      + (best && new Chess(fen).turn() === me && goals.length ? ` Una jugada que encaja con eso persigue: ${goals.slice(0, 2).join('; ')}. ¿Puedes encontrarla?` : ''),
    tone: 'info',
  };
}

export { lineScore };
export const pieceValueText = (t: keyof typeof PIECE_VALUE) => `${PIECE_VALUE[t]}`;
