import { plural } from '../ui/text';
import { useEffect, useMemo, useState } from 'react';
import Board, { type Arrow, type Mark } from '../board/Board';
import CoachChat from '../components/CoachChat';
import { CoachBubble } from '../components/Coach';
import { useProgress } from '../progress/store';
import { weakConcepts } from '../progress/learning';
import { conceptName } from '../curriculum';
import { aiAvailable } from '../tutor/llm';
import { suggestPlan, type CoachMsg } from '../tutor/coach';
import { START_FEN, fensAfter, isLegalFen, makeChess, formatLine, type Color } from '../chess/util';
import { Link } from '../router';

export default function TutorPage() {
  const p = useProgress();
  const n = p.settings.notation;
  const [startFen, setStartFen] = useState(START_FEN);
  const [moves, setMoves] = useState<string[]>([]);
  const [me, setMe] = useState<Color>('w');
  const [vis, setVis] = useState<{ marks?: Mark[]; arrows?: Arrow[] }>({});
  const [fenInput, setFenInput] = useState('');
  const [fenErr, setFenErr] = useState('');
  const [ai, setAi] = useState<boolean | null>(null);
  const [plan, setPlan] = useState<CoachMsg | null>(null);
  useEffect(() => { aiAvailable().then(setAi); }, []);

  const fens = useMemo(() => fensAfter(startFen, moves), [startFen, moves]);
  const fen = fens[fens.length - 1];
  const lastFen = moves.length ? fens[fens.length - 2] : null;
  const lastSan = moves.length ? moves[moves.length - 1] : null;
  const lastMove = useMemo(() => {
    if (!lastFen || !lastSan) return null;
    const m = makeChess(lastFen).move(lastSan);
    return { from: m.from, to: m.to };
  }, [lastFen, lastSan]);

  const weak = weakConcepts(p).slice(0, 5);
  const recentErrors = p.errors.filter((e) => !e.resolved).slice(-4).reverse();
  const recentGames = p.games.slice(-5).reverse();

  function load(f: string, sans: string[] = []) {
    setStartFen(f); setMoves(sans); setVis({}); setPlan(null);
    setMe(f.split(' ')[1] === 'b' && !sans.length ? 'b' : me);
  }
  function loadFen() {
    const f = fenInput.trim();
    if (!isLegalFen(f)) { setFenErr('Ese FEN no es una posición legal.'); return; }
    setFenErr(''); load(f);
  }

  return (
    <div>
      <div className="page-head">
        <h1>Profesor personal</h1>
        <p>Pon cualquier posición en el tablero, mueve las piezas de ambos bandos y pregunta lo que quieras: «¿qué amenaza mi rival?», «¿qué pasaría si juego Cf3?», «¿por qué esta jugada es mala?». Las jugadas, evaluaciones y variantes salen siempre del motor y del análisis de reglas; el profesor solo las explica.</p>
      </div>
      <div className="play-area">
        <div>
          <Board fen={fen} orientation={me} movable="both" lastMove={lastMove} marks={vis.marks} arrows={vis.arrows} drawable
            onMove={(m) => { setMoves((x) => [...x, m.san]); setVis({}); setPlan(null); }} />
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn sm" disabled={!moves.length} onClick={() => { setMoves((x) => x.slice(0, -1)); setVis({}); }}>↶ Deshacer</button>
            <button className="btn sm" onClick={() => setMe(me === 'w' ? 'b' : 'w')}>⇅ Girar (soy {me === 'w' ? 'blancas' : 'negras'})</button>
            <button className="btn sm" onClick={() => load(START_FEN)}>Posición inicial</button>
            <button className="btn sm" onClick={async () => { setPlan(await suggestPlan(fen, me, n)); }}>¿Cuál es mi plan?</button>
            <Link to={`/laboratorio/${encodeURIComponent(fen)}`} className="btn sm ghost">Abrir en laboratorio</Link>
          </div>
          {moves.length > 0 && <p className="faint small" style={{ marginTop: 8 }}>{formatLine(moves, startFen, n)}</p>}
          {plan && <div style={{ marginTop: 10 }}><CoachBubble msg={plan} /></div>}
        </div>
        <div className="side-panel">
          <div className="card">
            <div className="row between"><h3 style={{ margin: 0 }}>Conversación</h3>
              <span className={`chip ${ai ? 'good' : ''}`}>{ai === null ? 'comprobando…' : ai && p.settings.aiTutor ? 'IA + motor' : 'Modo offline (motor + reglas)'}</span>
            </div>
            {ai === false && <p className="faint small">El servidor del tutor con IA no está activo o no tiene credenciales. Todo funciona igualmente con explicaciones estructuradas generadas a partir del motor. Instrucciones para activarlo en <Link to="/configuracion">Configuración</Link>.</p>}
            <CoachChat key={startFen} fen={fen} me={me} history={moves} lastFen={lastFen} lastSan={lastSan} onShow={setVis}
              intro="Hola. Mueve piezas en el tablero o carga una posición, y pregúntame. Puedo explicarte amenazas, planes, qué pasaría con una jugada concreta y por qué una jugada falla." />
          </div>
          <div className="card">
            <h3>Cargar posición</h3>
            <div className="row">
              <input type="text" style={{ flex: 1, minWidth: 180 }} placeholder="Pega un FEN" value={fenInput} onChange={(e) => setFenInput(e.target.value)} />
              <button className="btn sm" onClick={loadFen}>Cargar</button>
            </div>
            {fenErr && <p className="small" style={{ color: 'var(--bad)' }}>{fenErr}</p>}
            {recentGames.length > 0 && <>
              <p className="faint small" style={{ marginTop: 10 }}>Tus partidas recientes (se carga la posición final; usa Deshacer para retroceder):</p>
              <div className="stack" style={{ gap: 4 }}>{recentGames.map((g) => (
                <button key={g.id} className="btn sm ghost" style={{ justifyContent: 'flex-start' }} onClick={() => { load(g.startFen, g.sans); setMe(g.playerColor); }}>
                  {new Date(g.date).toLocaleDateString('es')} · {g.result} · {plural(Math.ceil(g.sans.length / 2), 'jugada')}
                </button>))}</div>
            </>}
            {recentErrors.length > 0 && <>
              <p className="faint small" style={{ marginTop: 10 }}>Posiciones de tus errores pendientes:</p>
              <div className="stack" style={{ gap: 4 }}>{recentErrors.map((e) => (
                <button key={e.id} className="btn sm ghost" style={{ justifyContent: 'flex-start' }} onClick={() => { load(e.fen); setMe(e.fen.split(' ')[1] as Color); }}>
                  {conceptName(e.concept)}
                </button>))}</div>
            </>}
          </div>
          <div className="card">
            <h3>Lo que el profesor sabe de ti</h3>
            {weak.length === 0 ? <p className="faint small">Aún no hay suficientes datos. Haz lecciones y partidas para que el profesor conozca tus puntos débiles.</p>
              : <ul className="small">{weak.map((w) => <li key={w.id}>{conceptName(w.id)} — dominio {Math.round(w.mastery * 100)}%, {w.errors} errores</li>)}</ul>}
          </div>
        </div>
      </div>
    </div>
  );
}
