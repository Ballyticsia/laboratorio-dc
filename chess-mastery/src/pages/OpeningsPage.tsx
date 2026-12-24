import { ArrowLeft, ChevronLeft, ChevronRight, ChevronsLeft } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import Board, { type Arrow } from '../board/Board';
import { CoachBubble } from '../components/Coach';
import { OPENINGS, OPENING_PRINCIPLES, type Opening } from '../curriculum/openings';
import { LESSONS } from '../curriculum';
import { fensAfter, formatSan, formatLine, sanToUci, uciToMove } from '../chess/util';
import { judgeStudentMove, type CoachMsg } from '../tutor/coach';
import { recordAttempt } from '../progress/learning';
import { useProgress } from '../progress/store';
import { Link } from '../router';

export default function OpeningsPage() {
  const p = useProgress();
  const [sel, setSel] = useState<Opening | null>(null);
  const lessons = LESSONS.filter((l) => l.module === 'aperturas');
  if (sel) return <OpeningView key={sel.id} op={sel} onBack={() => setSel(null)} />;
  return (
    <div>
      <div className="page-head">
        <h1>Aperturas</h1>
        <p>Aquí no se memorizan árboles de variantes: aprendes la <strong>idea</strong> de cada jugada. Si en una partida el rival se sale del libro, las ideas te dirán qué hacer.</p>
      </div>
      <div className="grid cols-2">
        <div className="card">
          <h3>Principios de apertura</h3>
          <ol className="small">{OPENING_PRINCIPLES.map((t) => <li key={t} style={{ marginBottom: 4 }}>{t}</li>)}</ol>
          {lessons.length > 0
            ? <div className="stack" style={{ gap: 2 }}>{lessons.map((l) => <Link key={l.id} to={`/leccion/${l.id}`} className="lesson-row"><span className={`lesson-dot ${p.lessons[l.id]?.status ?? ''}`} />{l.title}</Link>)}</div>
            : <p className="faint small">Las lecciones interactivas sobre principios de apertura forman parte del nivel 2 de la Academia.</p>}
        </div>
        <div className="card">
          <h3>Repertorio</h3>
          <p className="faint small">Con blancas: Italiana, Española, Escocesa, Londres y Gambito de Dama. Con negras: Siciliana, Francesa y Caro-Kann.</p>
          <div className="stack" style={{ gap: 4 }}>
            {OPENINGS.map((o) => {
              const c = p.concepts[`ape-${o.id}`];
              return (
                <button key={o.id} className="lesson-row" style={{ background: 'none', cursor: 'pointer', textAlign: 'left', width: '100%' }} onClick={() => setSel(o)}>
                  <img src={`pieces/${o.side}K.svg`} alt="" width={22} height={22} />
                  <span style={{ flex: 1 }}>{o.name}<span className="faint small" style={{ display: 'block' }}>{o.family} · {o.summary}</span></span>
                  {c && <span className={`chip ${c.mastery >= 0.8 ? 'good' : ''}`}>{Math.round(c.mastery * 100)}%</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function OpeningView({ op, onBack }: { op: Opening; onBack: () => void }) {
  const p = useProgress();
  const n = p.settings.notation;
  const [mode, setMode] = useState<'estudiar' | 'practicar'>('estudiar');
  const sans = op.moves.map((m) => m.san);
  const fens = useMemo(() => fensAfter(new Chess().fen(), sans), [op.id]);

  // --- estudio
  const [i, setI] = useState(0);
  // --- práctica
  const [ply, setPly] = useState(0);
  const [msg, setMsg] = useState<CoachMsg | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [busy, setBusy] = useState(false);
  const [showArrow, setShowArrow] = useState(false);
  const myTurn = (k: number) => (k % 2 === 0 ? 'w' : 'b') === op.side;

  // El rival juega automáticamente su jugada del libro.
  useEffect(() => {
    if (mode !== 'practicar' || ply >= sans.length || myTurn(ply)) return;
    const t = setTimeout(() => setPly((x) => x + 1), 450);
    return () => clearTimeout(t);
  }, [mode, ply]);
  useEffect(() => {
    if (mode === 'practicar' && ply >= sans.length) {
      recordAttempt({ concept: `ape-${op.id}`, correct: mistakes === 0, hints: 0, xp: 15 });
      setMsg({ text: mistakes === 0 ? `¡Línea completa sin errores! Recuerda el plan: ${op.pawnPlan}` : `Línea completa con ${mistakes} desvío(s). Repítela hasta que salga sin dudas. Plan: ${op.pawnPlan}`, tone: mistakes === 0 ? 'good' : 'info' });
    }
  }, [ply, mode]);

  function restart() { setPly(0); setMsg(null); setMistakes(0); setShowArrow(false); }

  async function onMove(san: string) {
    if (busy || ply >= sans.length || !myTurn(ply)) return false;
    const expected = sans[ply];
    if (san === expected) {
      setMsg({ text: `**${formatSan(san, n)}** — ${op.moves[ply].idea}`, tone: 'good' });
      setPly(ply + 1); setShowArrow(false);
      return true;
    }
    setBusy(true);
    const uci = sanToUci(fens[ply], san)!;
    const v = await judgeStudentMove(fens[ply], uci, n, ply);
    setBusy(false);
    setMistakes((m) => m + 1);
    if (v.acceptable) {
      setMsg({ text: `${formatSan(san, n)} es una jugada razonable (el motor no la castiga), pero en la ${op.name} lo característico es otra jugada. Piensa en la idea de la apertura: ${op.ideas[0]} Inténtalo otra vez.`, tone: 'info' });
    } else {
      setMsg({ text: `${v.text}\n\nVuelve a intentarlo pensando en la idea de la apertura.`, tone: 'warn' });
    }
    return false;
  }

  const studyFen = fens[i];
  const prevMove = (k: number) => (k > 0 ? (() => { const m = uciToMove(sanToUci(fens[k - 1], sans[k - 1])!); return { from: m.from, to: m.to }; })() : null);
  const hintArrow: Arrow[] = showArrow && ply < sans.length ? [(() => { const m = uciToMove(sanToUci(fens[ply], sans[ply])!); return { from: m.from, to: m.to, kind: 'main' as const }; })()] : [];

  return (
    <div>
      <button className="btn ghost sm back" onClick={onBack}><ArrowLeft size={16} />Aperturas</button>
      <div className="page-head" style={{ marginTop: 10 }}><h1>{op.name}</h1><p>{op.summary}</p></div>
      <div className="toggle" style={{ marginBottom: 14 }}>
        <button className={mode === 'estudiar' ? 'on' : ''} onClick={() => setMode('estudiar')}>Estudiar las ideas</button>
        <button className={mode === 'practicar' ? 'on' : ''} onClick={() => { setMode('practicar'); restart(); }}>Practicar la línea</button>
      </div>
      <div className="play-area">
        <div>
          {mode === 'estudiar'
            ? <Board fen={studyFen} orientation={op.side} lastMove={prevMove(i)} />
            : <Board fen={fens[Math.min(ply, sans.length)]} orientation={op.side} movable={ply < sans.length && myTurn(ply) && !busy ? op.side : 'none'} lastMove={prevMove(ply)} arrows={hintArrow}
              onMove={(m) => { void onMove(m.san); return false; }} />}
          {mode === 'estudiar' && (
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn sm" onClick={() => setI(0)} disabled={i === 0} aria-label="Al inicio"><ChevronsLeft size={18} /></button>
              <button className="btn sm" onClick={() => setI(i - 1)} disabled={i === 0} aria-label="Atrás"><ChevronLeft size={18} /></button>
              <button className="btn sm primary" onClick={() => setI(i + 1)} disabled={i >= sans.length}>Siguiente<ChevronRight size={16} /></button>
              <span className="faint small">{i}/{sans.length}</span>
            </div>
          )}
        </div>
        <div className="side-panel">
          {mode === 'estudiar' ? <>
            <div className="card">
              {i === 0 ? <CoachBubble msg={{ text: `Avanza jugada a jugada. Fíjate en el **porqué** de cada movimiento: es lo que te servirá cuando el rival se salga de la línea.`, tone: 'info' }} />
                : <CoachBubble msg={{ text: `**${Math.ceil(i / 2)}${i % 2 ? '.' : '…'} ${formatSan(sans[i - 1], n)}** — ${op.moves[i - 1].idea}`, tone: 'info' }} />}
              <p className="faint small" style={{ marginTop: 10 }}>{formatLine(sans.slice(0, i), fens[0], n)}</p>
            </div>
            <div className="card">
              <h3>Ideas clave</h3>
              <ul className="small">{op.ideas.map((t) => <li key={t}>{t}</li>)}</ul>
              <h3>Plan de peones</h3><p className="small">{op.pawnPlan}</p>
              {op.traps && <><h3>Atención</h3><p className="small">{op.traps}</p></>}
            </div>
          </> : (
            <div className="card">
              <p className="small">Juegas con <strong>{op.side === 'w' ? 'blancas' : 'negras'}</strong>. El rival responde con la línea principal; tú debes encontrar tus jugadas recordando su idea.</p>
              {msg && <CoachBubble msg={msg} />}
              <div className="row" style={{ marginTop: 10 }}>
                {ply < sans.length && myTurn(ply) && <button className="btn sm" onClick={() => { setShowArrow(true); setMistakes((m) => m + 1); setMsg({ text: `Idea: ${op.moves[ply].idea}`, tone: 'info' }); }}>Pista</button>}
                <button className="btn sm" onClick={restart}>Reiniciar</button>
                <Link to={`/laboratorio/${encodeURIComponent(fens[Math.min(ply, sans.length)])}`} className="btn sm ghost">Explorar en el laboratorio</Link>
              </div>
              <p className="faint small" style={{ marginTop: 8 }}>Jugada {Math.min(ply, sans.length)}/{sans.length} · desvíos: {mistakes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
