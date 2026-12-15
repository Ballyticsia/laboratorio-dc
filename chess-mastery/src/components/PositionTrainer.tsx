import { useState } from 'react';
import { Chess } from 'chess.js';
import Board, { type Arrow, type Mark } from '../board/Board';
import { analyze, judgeMove, isAcceptable } from '../engine';
import { moveObjective, routineQ3, routineQ2 } from '../tutor/coach';
import { CoachBubble, HintMeter } from './Coach';
import { formatSan, type Color, type Square, describePiece } from '../chess/util';
import { useSettings } from '../progress/store';
import type { CoachMsg } from '../tutor/coach';

/**
 * Vuelve a jugar una posición en la que te equivocaste hasta encontrar una jugada buena.
 * Se acepta cualquier jugada que el motor considere buena o razonable (no solo la «mejor»).
 */
export default function PositionTrainer({ fen, played, onSolved }: { fen: string; played?: string; onSolved?: (hints: number, correct: boolean) => void }) {
  const n = useSettings().notation;
  const me = fen.split(' ')[1] as Color;
  const [cur, setCur] = useState(fen);
  const [hints, setHints] = useState(0);
  const [tries, setTries] = useState(0);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<CoachMsg[]>([{ text: `En esta posición jugaste ${played ? formatSan(played, n) : 'una jugada que no era buena'}. Busca algo mejor: recorre la rutina antes de mover.`, tone: 'question' }]);
  const [vis, setVis] = useState<{ marks?: Mark[]; arrows?: Arrow[] }>({});
  const push = (m: CoachMsg) => setMsgs((x) => [...x, m]);

  async function onMove(m: { from: Square; to: Square; promotion?: string; san: string }) {
    if (done || busy) return false;
    setBusy(true);
    const c = new Chess(fen); c.move(m.san); setCur(c.fen());
    const j = await judgeMove(fen, m.from + m.to + (m.promotion ?? ''), 13);
    setBusy(false);
    if (isAcceptable(j.cls) && m.san !== played) {
      setDone(true);
      const g = moveObjective(fen, m.san);
      push({ text: `¡Bien! ${formatSan(m.san, n)} es una jugada ${j.cls}${g.length ? ': ' + g.slice(0, 2).join('; ') : ''}.${j.best && j.best.san[0] !== m.san ? ` El motor también sugería ${formatSan(j.best.san[0], n)}.` : ''}`, tone: 'good' });
      setVis({ marks: [{ square: m.to, kind: 'good' }] });
      onSolved?.(hints, tries === 0);
    } else {
      setTries((t) => t + 1);
      push({ text: m.san === played ? 'Esa es la jugada que hiciste en la partida. Busca otra.' : `${formatSan(m.san, n)} tampoco es buena (${j.cls}). Inténtalo otra vez.`, tone: 'bad' });
      setTimeout(() => setCur(fen), 900);
    }
  }

  async function hint() {
    if (done) return;
    const lvl = hints + 1;
    setHints(lvl);
    const [best, ...alts] = await analyze(fen, { depth: 13, multipv: 3 });
    if (!best) return;
    const u = best.uci[0];
    const from = u.slice(0, 2) as Square, to = u.slice(2, 4) as Square;
    if (lvl === 1) { const a = routineQ2(fen, me, n), b = routineQ3(fen, me); push({ text: `Pista 1: ${a.a} ${b.a}`, tone: 'question' }); setVis({ marks: [...(a.marks ?? []), ...(b.marks ?? [])] }); }
    if (lvl === 2) { push({ text: 'Pista 2: la zona clave está resaltada.', tone: 'question' }); setVis({ marks: [{ square: to, kind: 'hint' }] }); }
    if (lvl === 3) { const p = new Chess(fen).get(from)!; push({ text: `Pista 3: la pieza importante es ${describePiece(p.type, p.color, from)}.`, tone: 'question' }); setVis({ marks: [{ square: from, kind: 'focus' }, { square: to, kind: 'hint' }] }); }
    if (lvl === 4) { push({ text: 'Pista 4: compara estas candidatas.', tone: 'question' }); setVis({ arrows: [best, ...alts].map((l) => ({ from: l.uci[0].slice(0, 2) as Square, to: l.uci[0].slice(2, 4) as Square, kind: 'alt' as const })) }); }
    if (lvl >= 5) {
      setDone(true);
      const g = moveObjective(fen, best.san[0]);
      push({ text: `Solución: ${best.san.slice(0, 4).map((s) => formatSan(s, n)).join(' ')}. ${g.length ? 'La idea: ' + g.join('; ') + '.' : ''}`, tone: 'info' });
      setVis({ arrows: [{ from, to, kind: 'good' }] });
      onSolved?.(5, false);
    }
  }

  return (
    <div className="play-area">
      <Board fen={cur} orientation={me} movable={done || busy ? 'none' : me} onMove={(m) => { onMove(m); }} marks={vis.marks} arrows={vis.arrows} />
      <div className="side-panel">
        <div className="card row between">
          <span className="chip accent">Juegan las {me === 'w' ? 'blancas' : 'negras'}</span>
          <HintMeter used={hints} />
          {!done && <button className="btn sm" onClick={hint}>{hints >= 4 ? 'Ver solución' : `Pista ${hints + 1}`}</button>}
        </div>
        {busy && <p className="faint small">El motor revisa tu jugada…</p>}
        <div className="chat-log">{msgs.map((m, i) => <CoachBubble key={i} msg={m} />)}</div>
      </div>
    </div>
  );
}
