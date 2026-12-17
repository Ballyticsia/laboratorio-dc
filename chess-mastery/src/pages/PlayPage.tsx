import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import Board, { type Arrow, type Mark } from '../board/Board';
import { LEVELS, chooseMove, evalWhite } from '../engine';
import { judgeStudentMove, type MoveVerdict } from '../tutor/coach';
import { START_FEN, isLegalFen, type Color, type Square } from '../chess/util';
import { CoachBubble } from '../components/Coach';
import RoutinePanel from '../components/RoutinePanel';
import Companion, { type Judged } from '../components/Companion';
import { update, useSettings } from '../progress/store';
import { addError, addXp, refreshAchievements } from '../progress/learning';
import { navigate } from '../router';
import MoveList from '../components/MoveList';

type Mode = 'guiado' | 'semiguiado' | 'independiente';
const MODE_INFO: Record<Mode, { title: string; desc: string }> = {
  guiado: { title: 'Partida guiada', desc: 'El profesor te acompaña antes y después de cada jugada: rutina mental, valoración de tu jugada y posibilidad de repetirla.' },
  semiguiado: { title: 'Partida semiguiada', desc: 'El profesor solo interviene si cometes un error importante o si le pides ayuda.' },
  independiente: { title: 'Partida independiente', desc: 'Juegas sin ayuda. Al terminar recibes un análisis completo de la partida.' },
};

interface Game { id: string; startFen: string; sans: string[]; me: Color; level: number; mode: Mode; over: string | null; result: string }

function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

export default function PlayPage({ initialMode }: { initialMode: string }) {
  const [game, setGame] = useState<Game | null>(null);
  const mode0: Mode = (['guiado', 'semiguiado', 'independiente'].includes(initialMode) ? initialMode : 'semiguiado') as Mode;
  useEffect(() => { setGame(null); }, [initialMode]);
  if (!game) return <Setup mode0={mode0} onStart={setGame} />;
  return <GameView key={game.id} initial={game} onNew={() => setGame(null)} />;
}

function Setup({ mode0, onStart }: { mode0: Mode; onStart: (g: Game) => void }) {
  const [mode, setMode] = useState<Mode>(mode0);
  const [color, setColor] = useState<'w' | 'b' | 'r'>('w');
  const [level, setLevel] = useState(2);
  const [fen, setFen] = useState('');
  useEffect(() => setMode(mode0), [mode0]);
  const fenOk = !fen.trim() || isLegalFen(fen.trim());
  return (
    <div style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>{MODE_INFO[mode].title}</h1><p>{MODE_INFO[mode].desc}</p></div>
      <div className="card stack">
        <div><div className="faint small">Modalidad</div>
          <div className="toggle">{(Object.keys(MODE_INFO) as Mode[]).map((m) => <button key={m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{m}</button>)}</div>
        </div>
        <div><div className="faint small">Tu color</div>
          <div className="toggle">{([['w', 'Blancas'], ['b', 'Negras'], ['r', 'Al azar']] as const).map(([c, l]) => <button key={c} className={color === c ? 'on' : ''} onClick={() => setColor(c)}>{l}</button>)}</div>
        </div>
        <div>
          <div className="faint small">Fuerza del rival: nivel {level} · {LEVELS[level - 1].name} ({LEVELS[level - 1].elo})</div>
          <input type="range" min={1} max={10} value={level} onChange={(e) => setLevel(Number(e.target.value))} style={{ width: '100%' }} aria-label="Nivel del rival" />
          <div className="faint small">Los niveles bajos cometen errores humanos a propósito; el 10 es el motor a plena fuerza.</div>
        </div>
        <div>
          <div className="faint small">Posición inicial (opcional, en FEN)</div>
          <input type="text" value={fen} onChange={(e) => setFen(e.target.value)} placeholder="Vacío = posición inicial normal" style={{ width: '100%' }} />
          {!fenOk && <div className="small" style={{ color: 'var(--bad)' }}>FEN no válido.</div>}
        </div>
        <button className="btn primary" disabled={!fenOk} onClick={() => {
          const me: Color = color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
          onStart({ id: newId(), startFen: fen.trim() || START_FEN, sans: [], me, level, mode, over: null, result: '*' });
        }}>Empezar partida</button>
      </div>
      <p className="faint small" style={{ marginTop: 10 }}>Para probar posiciones, retroceder y comparar variantes usa el <a href="#/laboratorio">laboratorio</a>. Para objetivos concretos (desarrollar, ganar material, dar mate) ve a <a href="#/desafios">desafíos</a>.</p>
    </div>
  );
}

function GameView({ initial, onNew }: { initial: Game; onNew: () => void }) {
  const settings = useSettings();
  const n = settings.notation;
  const [g, setG] = useState(initial);
  const [thinking, setThinking] = useState(false);
  const [verdict, setVerdict] = useState<MoveVerdict | null>(null);
  const [pending, setPending] = useState<{ before: string[]; san: string } | null>(null);
  const [vis, setVis] = useState<{ marks?: Mark[]; arrows?: Arrow[] }>({});
  const [flip, setFlip] = useState(false);
  const [view, setView] = useState<number | null>(null); // jugada que se está revisando (null = actual)
  const [ev, setEv] = useState<number | null>(null);
  const [judged, setJudged] = useState<Judged | null>(null);
  const savedRef = useRef(false);

  const chess = useMemo(() => { const c = new Chess(g.startFen); for (const s of g.sans) c.move(s); return c; }, [g.startFen, g.sans]);
  const fen = chess.fen();
  const turn = chess.turn();
  const myTurn = turn === g.me && !g.over && !pending && !thinking;
  const viewFen = useMemo(() => { if (view === null) return fen; const c = new Chess(g.startFen); for (const s of g.sans.slice(0, view)) c.move(s); return c.fen(); }, [view, fen, g]);
  const hist = chess.history({ verbose: true });
  const last = hist.length ? hist[hist.length - 1] : null;
  const prevFen = last ? last.before : null;

  // Fin de partida
  useEffect(() => {
    if (g.over || !chess.isGameOver()) return;
    let result = '1/2-1/2', reason = 'tablas';
    if (chess.isCheckmate()) { result = chess.turn() === 'w' ? '0-1' : '1-0'; reason = 'jaque mate'; }
    else if (chess.isStalemate()) reason = 'rey ahogado';
    else if (chess.isThreefoldRepetition()) reason = 'triple repetición';
    else if (chess.isInsufficientMaterial()) reason = 'material insuficiente';
    else if (chess.isDrawByFiftyMoves()) reason = 'regla de las 50 jugadas';
    setG((x) => ({ ...x, over: reason, result }));
  }, [chess, g.over]);

  // Guardar partida terminada
  useEffect(() => {
    if (!g.over || savedRef.current) return;
    savedRef.current = true;
    const c = new Chess(g.startFen);
    if (g.startFen !== START_FEN) { c.setHeader('SetUp', '1'); c.setHeader('FEN', g.startFen); }
    for (const s of g.sans) c.move(s);
    c.setHeader('White', g.me === 'w' ? 'Alumno' : `Computadora nivel ${g.level}`);
    c.setHeader('Black', g.me === 'b' ? 'Alumno' : `Computadora nivel ${g.level}`);
    c.setHeader('Result', g.result);
    update((p) => {
      p.games.unshift({ id: g.id, date: new Date().toISOString(), pgn: c.pgn(), startFen: g.startFen, sans: g.sans, playerColor: g.me, mode: g.mode, level: g.level, result: g.result, reason: g.over! });
      if (p.games.length > 200) p.games = p.games.slice(0, 200);
    });
    const won = (g.result === '1-0' && g.me === 'w') || (g.result === '0-1' && g.me === 'b');
    addXp(won ? 40 : 20);
    refreshAchievements();
  }, [g]);

  // Turno de la computadora
  useEffect(() => {
    if (g.over || turn === g.me || pending) return;
    let alive = true;
    setThinking(true);
    const t0 = Date.now();
    chooseMove(fen, g.level).then((uci) => {
      const wait = Math.max(0, 450 - (Date.now() - t0));
      setTimeout(() => {
        if (!alive) return;
        const c = new Chess(fen);
        const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
        setG((x) => ({ ...x, sans: [...x.sans, m.san] }));
        setThinking(false);
        setVis({});
      }, wait);
    });
    return () => { alive = false; };
  }, [fen, turn, g.me, g.over, g.level, pending]);

  // Barra de evaluación (solo en modos con ayuda y si la asistencia visual lo permite)
  useEffect(() => {
    if (g.mode === 'independiente' && !g.over) { setEv(null); return; }
    if (settings.assist < 2 && !g.over) { setEv(null); return; }
    let alive = true;
    evalWhite(fen, 10).then((e) => alive && setEv(e.cp));
    return () => { alive = false; };
  }, [fen, g.mode, g.over, settings.assist]);

  async function onMove(m: { from: Square; to: Square; promotion?: string; san: string }) {
    if (!myTurn || view !== null) return false;
    const before = g.sans;
    const fenBefore = fen;
    setG((x) => ({ ...x, sans: [...x.sans, m.san] }));
    setVis({});
    if (g.mode === 'independiente') return;
    setPending({ before, san: m.san });
    const v = await judgeStudentMove(fenBefore, m.from + m.to + (m.promotion ?? ''), n, before.length);
    setJudged({ ply: before.length, san: m.san, fenBefore, verdict: v });
    const serious = v.cls === 'error' || v.cls === 'error grave';
    if (!v.acceptable) {
      addError({ fen: fenBefore, played: m.san, best: v.best?.san[0], concept: v.conceptGuess || 'pensar-candidatas', note: v.text, source: 'partida', lossCp: v.lossCp });
    }
    if (g.mode === 'guiado' || (g.mode === 'semiguiado' && serious)) {
      setVerdict(v);
      setVis({ marks: v.marks, arrows: v.arrows });
      if (v.acceptable) setPending(null);
    } else {
      setVerdict(null);
      setPending(null);
    }
  }

  function retry() {
    if (!pending) return;
    setG((x) => ({ ...x, sans: pending.before }));
    setPending(null);
    setVerdict({ ...verdict!, text: 'Jugada deshecha. Recorre la rutina y busca una alternativa mejor.', tone: 'question' });
    setVis({});
  }
  function keep() { setPending(null); setVerdict(null); setVis({}); }
  function takeback() {
    if (g.mode === 'independiente' || thinking) return;
    const k = turn === g.me ? 2 : 1;
    setG((x) => ({ ...x, sans: x.sans.slice(0, Math.max(0, x.sans.length - k)), over: null, result: '*' }));
    setVerdict(null); setPending(null); setVis({});
  }
  /** Jugada dictada a Vega: ya validada como única jugada legal. */
  function voiceMove(san: string): boolean {
    if (!myTurn || view !== null) return false;
    const mv = new Chess(fen).moves({ verbose: true }).find((x) => x.san === san);
    if (!mv) return false;
    onMove({ from: mv.from as Square, to: mv.to as Square, promotion: mv.promotion, san: mv.san });
    return true;
  }
  function resign() { setG((x) => ({ ...x, over: 'abandono', result: x.me === 'w' ? '0-1' : '1-0' })); }

  const orientation: Color = flip ? (g.me === 'w' ? 'b' : 'w') : g.me;
  const evalPct = ev === null ? 50 : 50 + 50 * (2 / (1 + Math.exp(-ev / 250)) - 1);
  const won = (g.result === '1-0' && g.me === 'w') || (g.result === '0-1' && g.me === 'b');

  return (
    <div>
      <div className="row between" style={{ marginBottom: 12 }}>
        <div><h2 style={{ margin: 0 }}>{MODE_INFO[g.mode].title}</h2><span className="faint small">Juegas con {g.me === 'w' ? 'blancas' : 'negras'} · rival nivel {g.level} ({LEVELS[g.level - 1].name})</span></div>
        <div className="row">
          <button className="btn sm" onClick={() => setFlip(!flip)}>Girar</button>
          {g.mode !== 'independiente' && <button className="btn sm" onClick={takeback} disabled={!g.sans.length || thinking}>Deshacer</button>}
          {!g.over && <button className="btn sm danger" onClick={resign}>Abandonar</button>}
          <button className="btn sm" onClick={onNew}>Nueva partida</button>
        </div>
      </div>
      <div className="play-area">
        <div className="row" style={{ alignItems: 'stretch', flexWrap: 'nowrap', gap: 8 }}>
          {ev !== null && <div className="eval-bar" title={`Evaluación: ${(ev / 100).toFixed(1)}`} style={{ transform: orientation === 'b' ? 'rotate(180deg)' : undefined }}><div style={{ height: `${evalPct}%` }} /></div>}
          <div style={{ flex: 1 }}>
            <Board fen={viewFen} orientation={orientation} movable={myTurn && view === null ? g.me : 'none'} onMove={(m) => { onMove(m); }}
              lastMove={view === null && last ? { from: last.from, to: last.to } : null} marks={vis.marks} arrows={vis.arrows} drawable />
          </div>
        </div>
        <div className="side-panel">
          {g.over && (
            <div className="card" style={{ borderColor: won ? 'var(--good)' : 'var(--line)' }}>
              <h3>{won ? '¡Has ganado!' : g.result === '1/2-1/2' ? 'Tablas' : 'Has perdido'} · {g.result}</h3>
              <p className="muted">Motivo: {g.over}. {won ? 'Ahora analiza la partida: incluso en las victorias hay lecciones.' : 'Lo importante es entender qué pasó. El análisis convierte tus errores en ejercicios.'}</p>
              <div className="row"><button className="btn primary" onClick={() => navigate(`/analisis/${g.id}`)}>Analizar la partida</button><button className="btn" onClick={onNew}>Otra partida</button></div>
            </div>
          )}
          {!g.over && (
            <div className="card flat row between small">
              <span>{thinking ? 'El rival está pensando…' : pending ? 'El profesor revisa tu jugada…' : myTurn ? 'Tu turno' : '—'}{chess.inCheck() && !g.over ? ' · ¡Jaque!' : ''}</span>
              {view !== null && <button className="btn sm" onClick={() => setView(null)}>Volver a la posición actual</button>}
            </div>
          )}
          <Companion startFen={g.startFen} sans={g.sans} me={g.me} mode={g.mode} canMove={myTurn && view === null} over={g.over} result={g.result} judged={judged} onVoiceMove={voiceMove} onShow={setVis} />
          {verdict && (
            <div className="stack">
              <CoachBubble msg={verdict} />
              {pending && !verdict.acceptable && (
                <div className="row"><button className="btn primary" onClick={retry}>Intentar otra jugada</button><button className="btn ghost" onClick={keep}>Mantener mi jugada</button></div>
              )}
            </div>
          )}
          {g.mode === 'guiado' && myTurn && <RoutinePanel fen={fen} me={g.me} prevFen={prevFen} lastSan={last?.san ?? null} onShow={setVis} />}
          <div className="card"><MoveList startFen={g.startFen} sans={g.sans} current={view ?? g.sans.length} onSelect={(i) => setView(i === g.sans.length ? null : i)} notation={n} /></div>
          {g.mode === 'independiente' && !g.over && <p className="faint small">Modo independiente: sin ayudas. Al terminar podrás analizar cada jugada. Puedes dibujar flechas con clic derecho para pensar.</p>}
        </div>
      </div>
    </div>
  );
}
