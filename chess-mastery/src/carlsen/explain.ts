/**
 * Explicación de cada jugada de una partida de Carlsen.
 * «Qué hace» y «qué dice el motor» son hechos (chess.js y el análisis guardado). «Cómo pensarlo» es una
 * interpretación de la app: un principio de juego que encaja con lo que la jugada hace, no lo que Carlsen dijo.
 */
import { analyzeMove } from '../chess/analysis';
import { gamePhase, moveObjective } from '../tutor/coach';
import { describeEval } from '../engine';
import { formatSan, PIECE_NAME_ART, PIECE_VALUE, type Notation } from '../chess/util';
import { fmtEval, type CPly } from './data';

export interface Think { id: string; title: string; text: string; idea?: string }
export interface PlyExplain { who: string; facts: string[]; engine: string; think?: Think }

const peones = (cp: number) => { const p = (cp / 100).toFixed(1).replace('.', ','); return `${p} ${p === '1,0' ? 'peón' : 'peones'}`; };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function explainPly(ps: CPly[], i: number, names: { carlsen: string; opp: string }, n: Notation): PlyExplain {
  const r = ps[i];
  const prev = i > 0 ? ps[i - 1] : undefined;
  const who = r.carlsen ? names.carlsen : names.opp;
  const sign = r.color === 'w' ? 1 : -1;
  const before = sign * r.evalBefore, after = sign * r.evalAfter; // vistas por quien mueve
  const f = analyzeMove(r.fenBefore, r.san);
  const goals = moveObjective(r.fenBefore, r.san);
  const phase = gamePhase(r.fenBefore, r.ply);
  const facts = goals.slice(0, 3).map(cap);
  const quiet = !!f && !f.captured && !f.isCheck && !f.promotion;
  const sacrifice = !!f && !f.isMate && f.lossOnSquare > 0 && r.loss <= 40;
  if (sacrifice && f) facts.push(`${cap(PIECE_NAME_ART[f.piece])} queda en ${f.to}, donde el rival puede capturar${f.piece === 'r' || f.piece === 'q' ? 'la' : 'lo'}`);

  // lo que dice el motor
  let engine: string;
  const evalTxt = r.mateAfter === 0 ? 'Jaque mate.' : `Evaluación: ${fmtEval(r.evalAfter)}${r.mateAfter !== null ? '' : ` (${describeEval(r.evalAfter, null).toLowerCase()})`}.`;
  if (r.isBest) engine = `Es la jugada que elige el motor. ${evalTxt}`;
  else if (r.loss <= 40) engine = `El motor prefería ${formatSan(r.best ?? '', n)}, pero la diferencia es pequeña (${peones(r.loss)}). ${evalTxt}`;
  else {
    const bg = r.best ? moveObjective(r.fenBefore, r.best).slice(0, 2) : [];
    engine = `El motor prefería ${formatSan(r.best ?? '', n)} (flecha verde)${bg.length ? ': ' + bg.join('; ') : ''}. Esta jugada pierde ${peones(r.loss)}. ${evalTxt}`;
  }

  let think: Think | undefined;
  if (!r.carlsen) {
    if (r.loss >= 150) think = { id: 'castigo', title: '¿Cómo lo aprovecha Carlsen?', text: `Su rival acaba de cometer un error. Antes de avanzar, busca tú la respuesta: jaques, capturas y amenazas primero.` };
  } else if (f?.isMate) {
    think = { id: 'mate', title: 'Jaques, capturas y amenazas', text: 'Cuando el rey rival tiene pocas casillas, revisa primero todos los jaques: así aparecen los mates.' };
  } else if (r.loss > 160) {
    think = { id: 'humano', title: 'Hasta un campeón se equivoca', text: `Aquí pierde ${peones(r.loss)}. Mira la jugada del motor y pregúntate qué amenaza había que ver. Revisar las respuestas del rival antes de mover evita errores así.`, idea: 'errores' };
  } else if (sacrifice) {
    think = { id: 'sacrificio', title: 'Entregar material a propósito', text: 'Un sacrificio vale cuando lo que consigues (ataque, tiempo, casillas para tus piezas) pesa más que lo que entregas. Antes de entregar, calcula las respuestas forzadas del rival.' };
  } else if (prev && !prev.carlsen && prev.loss >= 150 && r.loss <= 40 && after >= 150) {
    think = { id: 'castigo', title: 'Castiga el error del rival', text: `La jugada anterior de su rival perdió ${peones(prev.loss)} y Carlsen lo aprovecha. Cuando el rival se equivoca, para y busca jaques, capturas y amenazas antes de seguir con tu plan.` };
  } else if (f && f.tactics.some((t) => t.kind !== 'captura-gratis') && r.loss <= 40) {
    const t = f.tactics.find((x) => x.kind !== 'captura-gratis')!;
    think = { id: 'tactica', title: 'Un golpe táctico', text: `${cap(t.text)}. Busca siempre piezas rivales sin defensa o alineadas con su rey o su dama.` };
  } else if (before <= -150 && r.loss <= 40) {
    think = { id: 'defensa', title: 'Defenderse sin rendirse', text: `Está peor (${fmtEval(r.evalBefore)}), pero encuentra una de las mejores defensas. En una posición mala, busca la jugada que más le cueste al rival y no regales nada.`, idea: 'ventaja' };
  } else if (f?.captured === 'q' && f.piece === 'q') {
    think = { id: 'damas', title: 'Cambiar damas sin miedo', text: 'Si el final que queda te conviene (mejores peones, rey más activo), cambiar damas te acerca a ganarlo.', idea: 'damas' };
  } else if (f && before >= 150 && f.captured && PIECE_VALUE[f.captured] >= 3 && PIECE_VALUE[f.captured] === PIECE_VALUE[f.piece]) {
    think = { id: 'cambios', title: 'Con ventaja, cambia piezas', text: 'Con ventaja, cada cambio reduce el contrajuego del rival y acerca un final ganado.', idea: 'ventaja' };
  } else if (f?.piece === 'k' && !f.castle && phase === 'final' && !/q/i.test(r.fenBefore.split(' ')[0])) {
    think = { id: 'rey', title: 'Rey activo en el final', text: 'Sin damas en el tablero, el rey ya no corre peligro: es una pieza más para atacar peones y ayudar a los suyos.', idea: 'rey' };
  } else if (goals.includes('avanza un peón pasado')) {
    think = { id: 'pasado', title: 'Los peones pasados deben avanzar', text: 'Un peón pasado que avanza obliga al rival a vigilarlo con sus piezas, que dejan de hacer otras cosas.', idea: 'finales' };
  } else if (goals.some((g) => g.startsWith('ocupa la columna'))) {
    think = { id: 'columna', title: 'Torres en columnas abiertas', text: 'Desde una columna abierta, la torre puede entrar en las filas del rival y atacar sus peones.', idea: 'tranquilas' };
  } else if (f?.castle) {
    think = { id: 'enroque', title: 'Primero, el rey a salvo', text: 'Con el rey enrocado puedes abrir el juego sin miedo a un ataque rápido.', idea: 'apertura' };
  } else if (r.ply < 20 && goals.includes('desarrolla una pieza menor')) {
    think = { id: 'desarrollo', title: 'Sacar las piezas', text: 'En la apertura, cada jugada saca una pieza nueva o pelea por el centro. No hace falta ganar nada todavía.', idea: 'apertura' };
  } else if (quiet && phase !== 'apertura' && r.loss <= 15) {
    think = { id: 'tranquila', title: 'Una jugada tranquila', text: `No captura ni da jaque, pero ${goals[0] ?? 'mejora su posición sin forzar nada'}. Cuando no hay golpes tácticos, pregúntate cuál es tu peor pieza y dónde estaría mejor.`, idea: 'tranquilas' };
  }
  return { who, facts, engine, think };
}
