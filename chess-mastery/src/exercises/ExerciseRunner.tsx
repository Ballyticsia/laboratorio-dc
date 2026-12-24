import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Chess } from 'chess.js';
import Board, { type Arrow, type Badge, type Mark } from '../board/Board';
import { Check, Eye, X } from 'lucide-react';
import type { ChoiceExercise, Exercise, GoalExercise, MoveExercise, SquaresExercise } from '../curriculum/types';
import { resolveSquares, checkMoveAgainstSolutions } from './resolve';
import { analyzeMove, forcingMoves } from '../chess/analysis';
import { formatSan, material, type Color, type Square, describePiece, PIECE_NAME } from '../chess/util';
import { chooseMove, judgeMove, isAcceptable } from '../engine';
import { CoachBubble, HintMeter, Rich } from '../components/Coach';
import type { CoachMsg } from '../tutor/coach';
import { useSettings } from '../progress/store';
import { recordAttempt, addError, attemptXp } from '../progress/learning';

export type RunMode = 'guiado' | 'independiente' | 'transferencia' | 'evaluacion' | 'practica' | 'contrarreloj';

export interface ExerciseResult { correct: boolean; hints: number; firstTry: boolean; revealed: boolean }

interface Props {
  exercise: Exercise;
  mode: RunMode;
  concept: string;
  onComplete?: (r: ExerciseResult) => void;
  /** No registra el intento (p. ej. diagnóstico gestionado aparte). */
  silent?: boolean;
  /** Contenido extra al final del panel lateral (p. ej. en el inicio). */
  aside?: ReactNode;
}

export default function ExerciseRunner(props: Props) {
  const key = JSON.stringify(props.exercise).length + props.exercise.prompt;
  switch (props.exercise.type) {
    case 'move': return <MoveRunner key={key} {...props} ex={props.exercise} />;
    case 'squares': return <SquaresRunner key={key} {...props} ex={props.exercise} />;
    case 'choice': return <ChoiceRunner key={key} {...props} ex={props.exercise} />;
    case 'goal': return <GoalRunner key={key} {...props} ex={props.exercise} />;
  }
}

function finish(props: Props, r: ExerciseResult, xp = 10) {
  if (!props.silent) {
    recordAttempt({
      concept: props.exercise.concept ?? props.concept, correct: r.correct, hints: r.hints, firstTry: r.firstTry,
      transfer: props.mode === 'transferencia' || props.mode === 'evaluacion', xp,
    });
  }
  props.onComplete?.(r);
}

/** Resultado grande y claro encima del enunciado. */
function Outcome({ kind, r, xp, silent, text }: { kind: 'ok' | 'ko' | 'reveal'; r?: ExerciseResult; xp?: number; silent?: boolean; text?: string }) {
  const Ico = kind === 'ok' ? Check : kind === 'ko' ? X : Eye;
  const title = text ?? (kind === 'ok' ? (r && !r.firstTry ? '¡Resuelto!' : '¡Correcto!') : kind === 'ko' ? 'No era esa' : 'Solución a la vista');
  return (
    <div className={`outcome ${kind}`} role="status">
      <span className="oc-ico" aria-hidden><Ico size={20} strokeWidth={3} /></span>
      <span className="oc-t">{title}</span>
      {r && !silent && xp !== undefined && <span className="oc-xp">+{attemptXp(r.correct, r.hints, xp)} XP</span>}
    </div>
  );
}

const hintsAllowed = (m: RunMode) => m !== 'evaluacion' && m !== 'contrarreloj';
/** En la contrarreloj el primer fallo cuenta como error y se pasa al siguiente. */
const oneShot = (m: RunMode) => m === 'contrarreloj';
const turnOf = (fen: string) => fen.split(' ')[1] as Color;

// ---------------------------------------------------------------------------

function MoveRunner(props: Props & { ex: MoveExercise }) {
  const { ex, mode } = props;
  const n = useSettings().notation;
  const me = turnOf(ex.fen);
  const [fen, setFen] = useState(ex.fen);
  const [ply, setPly] = useState(0);
  const [hints, setHints] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [status, setStatus] = useState<'playing' | 'thinking' | 'solved' | 'revealed'>('playing');
  const [msgs, setMsgs] = useState<CoachMsg[]>(() => mode === 'guiado'
    ? [{ text: 'Antes de mover, sigue la rutina: ¿está tu rey seguro? ¿Qué piezas están atacadas? ¿Qué jaques, capturas y amenazas tienes?', tone: 'question' }]
    : []);
  const [last, setLast] = useState<{ from: Square; to: Square } | null>(null);
  const [fb, setFb] = useState<{ marks: Mark[]; arrows: Arrow[] }>({ marks: ex.marks ?? [], arrows: ex.arrows ?? [] });
  const [badges, setBadges] = useState<Badge[]>([]);
  const [result, setResult] = useState<ExerciseResult | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const solFirst = useMemo(() => new Chess(ex.fen).move(ex.solutions[0]), [ex]);

  function push(m: CoachMsg) { setMsgs((xs) => [...xs, m]); }

  function hintMarks(level: number): { marks: Mark[]; arrows: Arrow[] } {
    const marks: Mark[] = [...(ex.marks ?? [])];
    const arrows: Arrow[] = [...(ex.arrows ?? [])];
    if (level >= 2) for (const s of ex.zone ?? [solFirst.to]) marks.push({ square: s, kind: 'hint' });
    if (level >= 3) for (const s of ex.keyPieces ?? [solFirst.from]) marks.push({ square: s, kind: 'focus' });
    if (level >= 4) {
      const alts = forcingMoves(ex.fen, 6).map((c) => new Chess(ex.fen).move(c.san)).filter((m) => m.san !== solFirst.san).slice(0, 2);
      const cands = [solFirst, ...alts].sort(() => Math.random() - 0.5);
      for (const m of cands) arrows.push({ from: m.from, to: m.to, kind: 'alt' });
    }
    return { marks, arrows };
  }

  function nextHint() {
    if (status !== 'playing' || !hintsAllowed(mode)) return;
    const lvl = hints + 1;
    setHints(lvl);
    if (lvl >= 5) return reveal();
    const texts = [
      ex.hints[0] ?? 'Observa con calma: ¿qué piezas del rival están mal defendidas?',
      ex.hints[1] ?? 'Mira la zona resaltada del tablero.',
      ex.hints[2] ?? `La pieza clave está resaltada: ${describePiece(solFirst.piece, solFirst.color, solFirst.from)}.`,
      ex.hints[3] ?? 'Te muestro algunos movimientos candidatos. Compáralos: ¿cuál consigue el objetivo sin perder material?',
    ];
    push({ text: `Pista ${lvl}: ${texts[lvl - 1]}`, tone: 'question' });
    setFb(hintMarks(lvl));
  }

  function reveal() {
    setStatus('revealed');
    const c = new Chess(ex.fen);
    const line = [ex.solutions[0], ...(ex.line ?? [])];
    const arrows: Arrow[] = [];
    for (const s of line.slice(0, 3)) { const m = c.move(s); arrows.push({ from: m.from, to: m.to, kind: arrows.length % 2 ? 'threat' : 'good' }); }
    setFen(new Chess(ex.fen).fen());
    setFb({ marks: [], arrows });
    setBadges([]);
    push({ text: `Solución: ${line.map((s) => formatSan(s, n)).join(' ')}. ${ex.explanation}`, tone: 'info' });
    const r = { correct: false, hints: 5, firstTry: false, revealed: true };
    setResult(r);
    finish(props, r);
    if (!props.silent) addError({ fen: ex.fen, played: '(pista 5)', best: ex.solutions[0], concept: ex.concept ?? props.concept, note: 'Necesitaste ver la solución.', source: 'ejercicio' });
  }

  async function onMove(m: { from: Square; to: Square; san: string }) {
    if (status !== 'playing') return false;
    const before = fen;
    const c = new Chess(before);
    const played = c.move(m.san);
    const after = c.fen();
    let chk = checkMoveAgainstSolutions(ex, before, played.san, ply);
    setFen(after);
    setLast({ from: played.from, to: played.to });
    if (!chk.ok && ply === 0 && ex.acceptWithinCp) {
      setStatus('thinking');
      const j = await judgeMove(before, played.from + played.to + (played.promotion ?? ''), 12);
      setStatus('playing');
      if (j.lossCp <= ex.acceptWithinCp && isAcceptable(j.cls)) chk = { ok: true, expected: false, san: played.san };
    }
    if (!chk.ok && oneShot(mode)) {
      setStatus('revealed');
      const sol = new Chess(before).move(ex.solutions[0]);
      setFb({ marks: [{ square: played.to, kind: 'bad' }], arrows: [{ from: played.from, to: played.to, kind: 'bad' }, { from: sol.from, to: sol.to, kind: 'good' }] });
      setBadges([{ square: played.to, kind: 'no' }]);
      push({ text: `${formatSan(played.san, n)} no era. La solución: ${formatSan(ex.solutions[0], n)}.`, tone: 'bad' });
      const r = { correct: false, hints: 0, firstTry: false, revealed: false };
      setResult(r);
      finish(props, r);
      if (!props.silent) addError({ fen: ex.fen, played: played.san, best: ex.solutions[0], concept: ex.concept ?? props.concept, note: 'Fallado en la contrarreloj.', source: 'ejercicio' });
      return;
    }
    if (!chk.ok) {
      const facts = analyzeMove(before, played.san);
      const why: string[] = [];
      if (ex.wrong?.[played.san]) why.push(ex.wrong[played.san]);
      else if (facts) {
        if (facts.allowsMate.length) why.push(`permite al rival dar mate con ${formatSan(facts.allowsMate[0], n)}`);
        else if (facts.lossOnSquare > 0) why.push(`${describePiece(facts.piece, facts.color)} queda en ${facts.to}, donde se puede perder`);
        else if (facts.newlyHanging.length) why.push(`deja ${describePiece(facts.newlyHanging[0].type, facts.newlyHanging[0].color, facts.newlyHanging[0].square)} sin protección`);
        else if (facts.stillHanging.length) why.push(`no resuelve el problema: ${PIECE_NAME[facts.stillHanging[0].type]} en ${facts.stillHanging[0].square} sigue atacado`);
        else why.push('es legal, pero no consigue el objetivo del ejercicio');
      }
      const marks: Mark[] = [{ square: played.to, kind: 'bad' }, ...(facts?.newlyHanging ?? []).map((h) => ({ square: h.square, kind: 'hanging' as const }))];
      setFb({ marks, arrows: [{ from: played.from, to: played.to, kind: 'bad' }] });
      setBadges([{ square: played.to, kind: 'no' }]);
      push({ text: `${formatSan(played.san, n)}: ${why.join('. ')}. Vuelve a intentarlo.`, tone: 'bad' });
      setWrong((w) => w + 1);
      const t = window.setTimeout(() => {
        setFen(before);
        setLast(null);
        setBadges([]);
        // En modo guiado, tras un error el profesor ofrece automáticamente la siguiente pista.
        if (mode === 'guiado' && hints < 4) { setHints((h) => h + 1); setFb(hintMarks(hints + 1)); push({ text: `Pista ${hints + 1}: ${ex.hints[hints] ?? 'Fíjate en la zona resaltada.'}`, tone: 'question' }); }
      }, 1100);
      timers.current.push(t);
      return;
    }
    const nextPly = ply + 1;
    const reply = ex.line?.[nextPly - 1];
    if (reply && !c.isGameOver()) {
      setPly(nextPly + 1);
      push({ text: ply === 0 ? `¡Bien! ${formatSan(played.san, n)}. Ahora el rival responde…` : `Correcto: ${formatSan(played.san, n)}.`, tone: 'good' });
      setBadges([{ square: played.to, kind: 'ok' }]);
      const t = window.setTimeout(() => {
        const r = c.move(reply);
        setFen(c.fen());
        setLast({ from: r.from, to: r.to });
        setFb({ marks: [], arrows: [] });
        setBadges([]);
        push({ text: `El rival juega ${formatSan(r.san, n)}. ¿Cómo sigues?`, tone: 'question' });
      }, 650);
      timers.current.push(t);
      return;
    }
    setStatus('solved');
    setFb({ marks: [], arrows: [] });
    setBadges([{ square: played.to, kind: 'ok' }]);
    const extra = chk.expected ? '' : ' (no era la jugada prevista, pero el motor confirma que también es correcta)';
    push({ text: `¡Correcto!${extra} ${ex.explanation}`, tone: 'good' });
    const r = { correct: wrong === 0, hints, firstTry: wrong === 0, revealed: false };
    setResult(r);
    finish(props, r, 12);
    if (wrong > 0 && !props.silent) addError({ fen: ex.fen, played: '(varios intentos)', best: ex.solutions[0], concept: ex.concept ?? props.concept, note: `Lo resolviste tras ${wrong} intento(s) fallido(s).`, source: 'ejercicio' });
  }

  return (
    <div className="play-area">
      <Board fen={fen} orientation={me} movable={status === 'playing' ? me : 'none'} onMove={(m) => { onMove(m); }} marks={fb.marks} arrows={fb.arrows} badges={badges} lastMove={last} />
      <div className="side-panel">
        <div className="card">
          {result && <Outcome kind={status === 'solved' ? 'ok' : result.revealed ? 'reveal' : 'ko'} r={result} xp={12} silent={props.silent} text={status === 'solved' ? undefined : result.revealed ? undefined : 'Esta vez no'} />}
          <div className="row between"><span className={`turn-chip ${me}`}><i aria-hidden />Juegan las {me === 'w' ? 'blancas' : 'negras'}</span>{hintsAllowed(mode) && <HintMeter used={hints} />}</div>
          <h3 style={{ marginTop: 12 }}>{ex.prompt}</h3>
          {status === 'thinking' && <p className="muted small">El motor está verificando tu jugada…</p>}
          <div className="row" style={{ marginTop: 10 }}>
            {status === 'playing' && hintsAllowed(mode) && <button className="btn" onClick={nextHint}>{hints >= 4 ? 'Ver solución' : `Pista ${hints + 1}`}</button>}
            {status === 'playing' && !hintsAllowed(mode) && <span className="muted small">{oneShot(mode) ? 'Sin pistas: tienes un solo intento.' : 'Evaluación: sin pistas.'}</span>}
            {status === 'playing' && !hintsAllowed(mode) && <button className="btn ghost sm" onClick={reveal}>{oneShot(mode) ? 'Pasar' : 'Rendirse'}</button>}
          </div>
        </div>
        <div className="chat-log">{msgs.map((m, i) => <CoachBubble key={i} msg={m} />)}</div>
        {props.aside}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function SquaresRunner(props: Props & { ex: SquaresExercise }) {
  const { ex, mode } = props;
  const answer = useMemo(() => resolveSquares(ex), [ex]);
  const [sel, setSel] = useState<Square[]>([]);
  const [hints, setHints] = useState(0);
  const [tries, setTries] = useState(0);
  const [done, setDone] = useState(false);
  const [msgs, setMsgs] = useState<CoachMsg[]>([]);
  const [fbMarks, setFbMarks] = useState<Mark[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [result, setResult] = useState<ExerciseResult | null>(null);

  function toggle(sq: Square) {
    if (done) return;
    setFbMarks([]);
    setBadges([]);
    setSel((s) => (s.includes(sq) ? s.filter((x) => x !== sq) : [...s, sq]));
  }
  function check() {
    const missing = answer.filter((a) => !sel.includes(a));
    const extra = sel.filter((s) => !answer.includes(s));
    if (!missing.length && !extra.length) {
      setDone(true);
      setFbMarks(answer.map((a) => ({ square: a, kind: 'good' })));
      setMsgs((m) => [...m, { text: `¡Exacto! ${ex.explanation}`, tone: 'good' }]);
      const r = { correct: tries === 0, hints, firstTry: tries === 0, revealed: false };
      setResult(r);
      finish(props, r);
      return;
    }
    if (oneShot(mode)) {
      setDone(true);
      setFbMarks([...answer.map((a) => ({ square: a, kind: 'good' as const })), ...extra.map((e) => ({ square: e, kind: 'bad' as const }))]);
      setMsgs((m) => [...m, { text: `No era exacto. Las casillas correctas están en verde: ${answer.join(', ') || 'ninguna'}.`, tone: 'bad' }]);
      setBadges(extra.map((e) => ({ square: e, kind: 'no' as const })));
      const r = { correct: false, hints: 0, firstTry: false, revealed: false };
      setResult(r);
      finish(props, r);
      return;
    }
    setTries((t) => t + 1);
    const parts: string[] = [];
    if (extra.length) parts.push(`${extra.length === 1 ? 'Una casilla marcada no corresponde' : `${extra.length} casillas marcadas no corresponden`} (en rojo)`);
    if (missing.length) parts.push(`te ${missing.length === 1 ? 'falta 1 casilla' : `faltan ${missing.length} casillas`}`);
    setFbMarks(extra.map((e) => ({ square: e, kind: 'bad' })));
    setBadges(extra.map((e) => ({ square: e, kind: 'no' as const })));
    setMsgs((m) => [...m, { text: parts.join(' y ') + '. Revisa y vuelve a comprobar.', tone: 'bad' }]);
  }
  function hint() {
    if (!hintsAllowed(mode) || done) return;
    const lvl = hints + 1;
    setHints(lvl);
    if (lvl >= 5 || (lvl >= 3 && !ex.hints[lvl - 1])) {
      setDone(true);
      setSel(answer);
      setFbMarks(answer.map((a) => ({ square: a, kind: 'good' })));
      setMsgs((m) => [...m, { text: `Solución: ${answer.join(', ') || 'ninguna casilla'}. ${ex.explanation}`, tone: 'info' }]);
      const r = { correct: false, hints: 5, firstTry: false, revealed: true };
      setResult(r);
      finish(props, r);
      return;
    }
    const remaining = answer.filter((a) => !sel.includes(a));
    if (lvl === 2 && remaining.length) setFbMarks([{ square: remaining[0], kind: 'hint' }]);
    setMsgs((m) => [...m, { text: `Pista ${lvl}: ${ex.hints[lvl - 1] ?? (remaining.length ? `Una de las casillas que buscas está resaltada.` : 'Ya marcaste todas: quita las que sobran.')}`, tone: 'question' }]);
  }
  const marks: Mark[] = [...(ex.marks ?? []), ...sel.map((s) => ({ square: s, kind: 'select' as const })), ...fbMarks];
  return (
    <div className="play-area">
      <Board fen={ex.fen} orientation={ex.orientation ?? 'w'} movable="none" onSquareClick={toggle} marks={marks} arrows={ex.arrows} badges={badges} />
      <div className="side-panel">
        <div className="card">
          {result && <Outcome kind={result.revealed ? 'reveal' : answer.length === sel.length && answer.every((a) => sel.includes(a)) ? 'ok' : 'ko'} r={result} xp={10} silent={props.silent} />}
          <div className="row between"><span className="chip">Toca las casillas</span>{hintsAllowed(mode) && <HintMeter used={hints} />}</div>
          <h3 style={{ marginTop: 12 }}>{ex.prompt}</h3>
          <p className="muted small">Marcadas: {sel.length ? [...sel].sort().join(', ') : '—'}</p>
          {!done && (
            <div className="row">
              <button className="btn primary" onClick={check}>Comprobar</button>
              <button className="btn ghost" onClick={() => { setSel([]); setFbMarks([]); }}>Limpiar</button>
              {hintsAllowed(mode) && <button className="btn" onClick={hint}>{hints >= 4 ? 'Ver solución' : `Pista ${hints + 1}`}</button>}
            </div>
          )}
        </div>
        <div className="chat-log">{msgs.map((m, i) => <CoachBubble key={i} msg={m} />)}</div>
        {props.aside}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function ChoiceRunner(props: Props & { ex: ChoiceExercise }) {
  const { ex, mode } = props;
  const [picked, setPicked] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [hint, setHint] = useState(0);
  const [result, setResult] = useState<ExerciseResult | null>(null);
  const order = useMemo(() => ex.options.map((_, i) => i).sort(() => Math.random() - 0.5), [ex]);
  function pick(i: number) {
    if (done || picked.includes(i)) return;
    const next = [...picked, i];
    setPicked(next);
    if (ex.options[i].correct) {
      setDone(true);
      const r = { correct: next.length === 1, hints: hint, firstTry: next.length === 1, revealed: false };
      setResult(r);
      finish(props, r, 8);
    } else if (mode === 'evaluacion' || oneShot(mode)) {
      setDone(true);
      const r = { correct: false, hints: 0, firstTry: false, revealed: false };
      setResult(r);
      finish(props, r, 8);
    }
  }
  const body = (
    <div className="card">
      {result && <Outcome kind={ex.options[picked[picked.length - 1]]?.correct ? 'ok' : 'ko'} r={result} xp={8} silent={props.silent} />}
      <div className="row between"><span className="chip">Elige una respuesta</span>{ex.hints?.length && hintsAllowed(mode) ? <HintMeter used={hint} max={ex.hints.length} /> : null}</div>
      <h3 style={{ marginTop: 12 }}><Rich text={ex.prompt} /></h3>
      <div className="choice-list">
        {order.map((i) => {
          const o = ex.options[i];
          const cls = picked.includes(i) ? (o.correct ? 'right' : 'wrong') : done && o.correct ? 'right' : '';
          return (
            <button key={i} className={cls} onClick={() => pick(i)} disabled={done}>
              {o.text}
              {picked.includes(i) && <div className="small" style={{ marginTop: 6, color: o.correct ? 'var(--good)' : 'var(--bad)' }}>{o.why}</div>}
              {!picked.includes(i) && done && o.correct && <div className="small" style={{ marginTop: 6, color: 'var(--good)' }}>{o.why}</div>}
            </button>
          );
        })}
      </div>
      {!done && ex.hints && hint < ex.hints.length && hintsAllowed(mode) && <button className="btn sm" style={{ marginTop: 10 }} onClick={() => setHint(hint + 1)}>Pista</button>}
      {ex.hints?.slice(0, hint).map((h, i) => <CoachBubble key={i} msg={{ text: h, tone: 'question' }} />)}
      {!done && picked.length > 0 && <p className="muted small" style={{ marginTop: 8 }}>Lee por qué no era esa y prueba otra opción.</p>}
    </div>
  );
  if (!ex.fen) return <div style={{ maxWidth: 680 }}>{body}</div>;
  return (
    <div className="play-area">
      <Board fen={ex.fen} orientation={ex.orientation ?? turnOf(ex.fen)} movable="none" marks={ex.marks} arrows={ex.arrows} />
      <div className="side-panel">{body}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function GoalRunner(props: Props & { ex: GoalExercise }) {
  const { ex, mode } = props;
  const n = useSettings().notation;
  const me = turnOf(ex.fen);
  const [game, setGame] = useState(() => new Chess(ex.fen));
  const [fen, setFen] = useState(ex.fen);
  const [moves, setMoves] = useState(0);
  const [status, setStatus] = useState<'playing' | 'thinking' | 'won' | 'lost'>('playing');
  const [msgs, setMsgs] = useState<CoachMsg[]>([{ text: `Objetivo: ${ex.prompt} Tienes ${ex.maxMoves} jugadas.`, tone: 'info' }]);
  const [hints, setHints] = useState(0);
  const [last, setLast] = useState<{ from: Square; to: Square } | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [result, setResult] = useState<ExerciseResult | null>(null);
  const startMat = useMemo(() => { const m = material(ex.fen); return me === 'w' ? m.w - m.b : m.b - m.w; }, [ex, me]);
  const push = (m: CoachMsg) => setMsgs((x) => [...x, m]);

  function evaluate(c: Chess, movesDone: number): 'won' | 'lost' | null {
    const mat = material(c.fen());
    const diff = me === 'w' ? mat.w - mat.b : mat.b - mat.w;
    if (ex.goal === 'mate' && c.isCheckmate() && c.turn() !== me) return 'won';
    if (c.isCheckmate() && c.turn() === me) return 'lost';
    if (ex.goal === 'promote' && c.history({ verbose: true }).some((h) => h.color === me && h.promotion)) return 'won';
    if (ex.goal === 'win-material' && diff - startMat >= (ex.materialGain ?? 2)) return 'won';
    if (c.isDraw() || c.isStalemate()) return ex.goal === 'hold-draw' ? 'won' : 'lost';
    if (movesDone >= ex.maxMoves) return ex.goal === 'hold-draw' || ex.goal === 'survive' ? 'won' : 'lost';
    return null;
  }
  function end(r: 'won' | 'lost', c: Chess) {
    setStatus(r);
    if (r === 'won') {
      push({ text: `¡Objetivo cumplido en ${Math.ceil(c.history().length / 2)} jugadas! ${ex.explanation}`, tone: 'good' });
      const res = { correct: attempts === 0, hints, firstTry: attempts === 0, revealed: false };
      setResult(res);
      finish(props, res, 15);
    } else {
      const why = c.isStalemate() ? '¡Rey ahogado! El rival no tenía jugadas legales y no estaba en jaque: son tablas. Deja siempre una casilla libre al rey hasta el golpe final.'
        : c.isCheckmate() ? 'Has recibido jaque mate.' : 'Se acabaron las jugadas disponibles.';
      push({ text: `${why} Puedes reintentarlo.`, tone: 'bad' });
    }
  }
  async function onMove(m: { from: Square; to: Square; promotion?: string; san: string }) {
    if (status !== 'playing') return false;
    const c = new Chess(game.fen());
    const played = c.move(m.san);
    const done = moves + 1;
    setMoves(done);
    setFen(c.fen());
    setGame(c);
    setLast({ from: played.from, to: played.to });
    const facts = analyzeMove(fen, played.san);
    if (mode === 'guiado' && facts && facts.lossOnSquare > 0) push({ text: `Cuidado: ${describePiece(facts.piece, facts.color)} puede ser capturada en ${facts.to}.`, tone: 'warn' });
    let r = evaluate(c, done);
    if (r) return end(r, c);
    setStatus('thinking');
    const uci = await chooseMove(c.fen(), ex.level);
    const reply = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    setFen(c.fen());
    setGame(new Chess(c.fen()));
    setLast({ from: reply.from, to: reply.to });
    setStatus('playing');
    r = evaluate(c, done);
    if (r) return end(r, c);
    if (mode === 'guiado' && done % 3 === 0) push({ text: `Llevas ${done} de ${ex.maxMoves} jugadas. El rival jugó ${formatSan(reply.san, n)}.`, tone: 'info' });
  }
  function reset() {
    setAttempts((a) => a + 1);
    setGame(new Chess(ex.fen)); setFen(ex.fen); setMoves(0); setStatus('playing'); setLast(null);
    setMsgs([{ text: 'Nuevo intento. Piensa el plan antes de mover.', tone: 'info' }]);
  }
  function hint() {
    if (!hintsAllowed(mode)) return;
    const h = ex.hints[hints];
    if (!h) return;
    setHints(hints + 1);
    push({ text: `Pista ${hints + 1}: ${h}`, tone: 'question' });
  }
  return (
    <div className="play-area">
      <Board fen={fen} orientation={me} movable={status === 'playing' ? me : 'none'} onMove={(m) => { onMove(m); }} lastMove={last} />
      <div className="side-panel">
        <div className="card">
          {status === 'won' && result && <Outcome kind="ok" r={result} xp={15} silent={props.silent} text="¡Objetivo cumplido!" />}
          {status === 'lost' && <Outcome kind="ko" text="Objetivo no cumplido: reinténtalo" />}
          <div className="row between"><span className="chip accent">Desafío · {moves}/{ex.maxMoves} jugadas</span>{hintsAllowed(mode) && <HintMeter used={hints} max={ex.hints.length} />}</div>
          <h3 style={{ marginTop: 12 }}>{ex.prompt}</h3>
          {status === 'thinking' && <p className="muted small">El rival está pensando…</p>}
          <div className="row">
            {(status === 'lost' || status === 'playing') && <button className="btn" onClick={reset}>Reiniciar</button>}
            {status === 'playing' && hintsAllowed(mode) && hints < ex.hints.length && <button className="btn" onClick={hint}>Pista {hints + 1}</button>}
          </div>
        </div>
        <div className="chat-log">{msgs.map((m, i) => <CoachBubble key={i} msg={m} />)}</div>
        {props.aside}
      </div>
    </div>
  );
}
