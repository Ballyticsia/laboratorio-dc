import { ArrowLeft } from 'lucide-react';
import { plural } from '../ui/text';
import { useMemo, useState } from 'react';
import { copyText, saveFile } from '../ui/files';
import { Chess } from 'chess.js';
import Board from '../board/Board';
import { useProgress, update, type GameRecord } from '../progress/store';
import { useRoute, match, navigate, Link } from '../router';
import { analyzeGame, type GameReport, type PlyReport } from '../tutor/gameReport';
import { addError, reviewError } from '../progress/learning';
import { conceptName, lessonForConcept } from '../curriculum';
import { formatSan, START_FEN, type Color } from '../chess/util';
import MoveList from '../components/MoveList';
import PositionTrainer from '../components/PositionTrainer';
import { CoachBubble } from '../components/Coach';
import { describeEval } from '../engine';

const reports = new Map<string, GameReport>();

export default function AnalysisPage() {
  const path = useRoute();
  const p = useProgress();
  const id = match('/analisis/:id', path)?.id;
  const game = p.games.find((g) => g.id === id);
  if (id && game) return <GameAnalysis key={id} game={game} />;
  return <GameList />;
}

function GameList() {
  const p = useProgress();
  const [pgn, setPgn] = useState('');
  const [color, setColor] = useState<Color>('w');
  const [err, setErr] = useState('');
  function importPgn() {
    try {
      const c = new Chess();
      c.loadPgn(pgn);
      const headers = c.getHeaders();
      const startFen = headers.FEN ?? START_FEN;
      const id = 'imp' + Date.now().toString(36);
      const res = headers.Result ?? '*';
      update((pp) => { pp.games.unshift({ id, date: new Date().toISOString(), pgn, startFen, sans: c.history(), playerColor: color, mode: 'importada', level: 0, result: res, reason: 'importada' }); });
      navigate(`/analisis/${id}`);
    } catch (e) { setErr('No pude leer ese PGN: ' + (e as Error).message); }
  }
  return (
    <div>
      <div className="page-head"><h1>Análisis de mis partidas</h1><p>Elige una partida para generar un informe: mejores jugadas, errores, piezas que dejaste desprotegidas, amenazas no detectadas, oportunidades tácticas, problemas de apertura, estrategia y final, y ejercicios recomendados.</p></div>
      {p.games.length === 0 ? <div className="card empty">Todavía no has terminado ninguna partida. <Link to="/jugar/independiente">Juega una</Link> o importa un PGN.</div> : (
        <div className="card stack">
          {p.games.map((g) => {
            const won = (g.result === '1-0' && g.playerColor === 'w') || (g.result === '0-1' && g.playerColor === 'b');
            return (
              <div key={g.id} className="row between" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 8 }}>
                <div>
                  <div>{new Date(g.date).toLocaleDateString('es')} · {g.mode} · {g.level ? `nivel ${g.level}` : 'importada'} · con {g.playerColor === 'w' ? 'blancas' : 'negras'}</div>
                  <div className="faint small">{plural(Math.ceil(g.sans.length / 2), 'jugada')} · {g.result} ({g.reason}) {g.accuracy !== undefined && `· precisión ${Math.round(g.accuracy)}%`}</div>
                </div>
                <div className="row"><span className={`chip ${won ? 'good' : g.result === '1/2-1/2' ? '' : 'bad'}`}>{won ? 'victoria' : g.result === '1/2-1/2' ? 'tablas' : g.result === '*' ? '—' : 'derrota'}</span><Link to={`/analisis/${g.id}`} className="btn sm primary">{g.analyzed ? 'Ver informe' : 'Analizar'}</Link></div>
              </div>
            );
          })}
        </div>
      )}
      <div className="card" style={{ marginTop: 14 }}>
        <h3>Importar una partida (PGN)</h3>
        <textarea rows={5} value={pgn} onChange={(e) => setPgn(e.target.value)} placeholder="1. e4 e5 2. Nf3 Nc6 ..." />
        <div className="row" style={{ marginTop: 8 }}>
          <span className="small muted">Yo jugaba con:</span>
          <div className="toggle"><button className={color === 'w' ? 'on' : ''} onClick={() => setColor('w')}>blancas</button><button className={color === 'b' ? 'on' : ''} onClick={() => setColor('b')}>negras</button></div>
          <button className="btn primary" disabled={!pgn.trim()} onClick={importPgn}>Importar y analizar</button>
        </div>
        {err && <p className="small" style={{ color: 'var(--bad)' }}>{err}</p>}
      </div>
    </div>
  );
}

function GameAnalysis({ game }: { game: GameRecord }) {
  const p = useProgress();
  const n = p.settings.notation;
  const [rep, setRep] = useState<GameReport | null>(reports.get(game.id) ?? null);
  const [prog, setProg] = useState<[number, number] | null>(null);
  const [view, setView] = useState(game.sans.length);
  const [practice, setPractice] = useState<PlyReport | null>(null);
  const [fileMsg, setFileMsg] = useState('');

  const fens = useMemo(() => { const c = new Chess(game.startFen); const out = [c.fen()]; for (const s of game.sans) { c.move(s); out.push(c.fen()); } return out; }, [game]);
  const classes = useMemo(() => { const arr: (string | undefined)[] = []; rep?.plies.forEach((pl) => { arr[pl.ply] = pl.cls; }); return arr; }, [rep]);

  async function run() {
    setProg([0, game.sans.length]);
    const r = await analyzeGame(game.startFen, game.sans, game.playerColor, n, (k, t) => setProg([k, t]));
    reports.set(game.id, r);
    setRep(r);
    setProg(null);
    update((pp) => { const g = pp.games.find((x) => x.id === game.id); if (g) { g.analyzed = true; g.accuracy = r.accuracy; } });
    // Los errores de la partida se convierten en problemas de entrenamiento
    for (const m of r.mistakes) addError({ fen: m.fenBefore, played: m.san, best: m.best, concept: m.concept || 'pensar-candidatas', note: m.notes.join('; '), source: 'partida', lossCp: m.lossCp });
  }

  const cur = rep?.plies.find((pl) => pl.ply === view - 1);
  const lastMove = view > 0 ? (() => { const c = new Chess(fens[view - 1]); const m = c.move(game.sans[view - 1]); return { from: m.from, to: m.to }; })() : null;
  const errorEntry = practice ? p.errors.find((e) => e.fen === practice.fenBefore && e.played === practice.san) : undefined;

  if (practice) return (
    <div>
      <button className="btn ghost sm back" onClick={() => setPractice(null)}><ArrowLeft size={16} />Volver al informe</button>
      <h2 style={{ marginTop: 10 }}>Repite la posición de la jugada {Math.floor(practice.ply / 2) + 1}</h2>
      <PositionTrainer fen={practice.fenBefore} played={practice.san} onSolved={(h, ok) => errorEntry && reviewError(errorEntry.id, ok, h)} />
    </div>
  );

  return (
    <div>
      <div className="row between"><Link to="/analisis" className="btn ghost sm back"><ArrowLeft size={16} />Mis partidas</Link><span className="faint small">{game.result} · {game.reason}</span></div>
      <h1 style={{ marginTop: 10 }}>Informe de la partida</h1>
      <div className="row" style={{ marginBottom: 10 }}>
        <button className="btn sm" onClick={async () => setFileMsg((await copyText(game.pgn)) ? 'PGN copiado.' : 'No se pudo copiar; selecciona el texto de abajo.')}>Copiar PGN</button>
        <button className="btn sm" onClick={async () => setFileMsg((await saveFile(`partida-${game.date.slice(0, 10)}-${game.id}.txt`, game.pgn)).msg)}>Descargar PGN</button>
        {fileMsg && <span className="faint small">{fileMsg}</span>}
      </div>
      {fileMsg.startsWith('No se pudo copiar') && <textarea readOnly rows={4} value={game.pgn} onFocus={(e) => e.target.select()} />}
      {!rep && !prog && <div className="card"><p>El motor revisará cada una de tus jugadas (tarda unos segundos por jugada).</p><button className="btn primary" onClick={run}>Generar informe</button></div>}
      {prog && <div className="card"><p>Analizando jugada {prog[0]} de {prog[1]}…</p><div className="bar"><div style={{ width: `${(prog[0] / Math.max(1, prog[1])) * 100}%` }} /></div></div>}
      <div className="play-area" style={{ marginTop: 14 }}>
        <div>
          <Board fen={fens[view]} orientation={game.playerColor} lastMove={lastMove} arrows={cur && cur.best && cur.best !== cur.san ? (() => { const c = new Chess(cur.fenBefore); const b = c.move(cur.best!); return [{ from: b.from, to: b.to, kind: 'good' as const }]; })() : []} />
          {rep && (
            <svg viewBox={`0 0 ${rep.evals.length} 100`} preserveAspectRatio="none" style={{ width: '100%', height: 60, marginTop: 8, background: 'var(--card)', borderRadius: 8 }} aria-label="Gráfica de evaluación">
              <polyline fill="none" stroke="var(--accent)" strokeWidth="0.8" vectorEffect="non-scaling-stroke" points={rep.evals.map((e, i) => `${i},${50 - Math.max(-48, Math.min(48, e / 20))}`).join(' ')} />
              <line x1="0" x2={rep.evals.length} y1="50" y2="50" stroke="var(--line)" vectorEffect="non-scaling-stroke" />
              <line x1={view} x2={view} y1="0" y2="100" stroke="var(--info)" vectorEffect="non-scaling-stroke" />
            </svg>
          )}
        </div>
        <div className="side-panel">
          <div className="card"><MoveList startFen={game.startFen} sans={game.sans} current={view} onSelect={setView} notation={n} classes={classes} /></div>
          {cur && (
            <CoachBubble msg={{ tone: cur.cls === 'excelente' || cur.cls === 'buena' ? 'good' : cur.cls === 'razonable' ? 'info' : 'bad', text: `${formatSan(cur.san, n)}: jugada ${cur.cls}. ${cur.notes.join('. ')}${cur.bestLine.length && cur.best !== cur.san ? `. Línea del motor: ${cur.bestLine.map((s) => formatSan(s, n)).join(' ')}` : ''}. ${describeEval(cur.evalAfter, null)}.` }} />
          )}
          {rep && <ReportSummary rep={rep} onGo={(pl) => setView(pl.ply + 1)} onPractice={setPractice} />}
        </div>
      </div>
    </div>
  );
}

function ReportSummary({ rep, onGo, onPractice }: { rep: GameReport; onGo: (p: PlyReport) => void; onPractice: (p: PlyReport) => void }) {
  const n = useProgress().settings.notation;
  const moveNo = (pl: PlyReport) => `${Math.floor(pl.ply / 2) + 1}${pl.color === 'w' ? '.' : '…'} ${formatSan(pl.san, n)}`;
  const Section = ({ title, items, empty }: { title: string; items: PlyReport[]; empty: string }) => (
    <div style={{ marginBottom: 12 }}>
      <h3>{title}</h3>
      {items.length === 0 ? <p className="faint small">{empty}</p> : items.map((pl) => (
        <div key={pl.ply} className="row between small" style={{ marginBottom: 6 }}>
          <button className="btn ghost sm" onClick={() => onGo(pl)}>{moveNo(pl)}</button>
          <span className="muted" style={{ flex: 1 }}>{pl.notes.join('; ')}</span>
          {pl.cls !== 'excelente' && pl.cls !== 'buena' && <button className="btn sm" onClick={() => onPractice(pl)}>Reintentar</button>}
        </div>
      ))}
    </div>
  );
  return (
    <div className="card">
      <div className="row between"><h3 style={{ margin: 0 }}>Resumen</h3><span className="chip accent">Precisión {Math.round(rep.accuracy)}%</span></div>
      <p className="faint small">Errores e imprecisiones: {rep.mistakes.length}. Una jugada «razonable» no cuenta como error aunque el motor prefiera otra.</p>
      <Section title="Tus mejores jugadas" items={rep.best} empty="No hubo jugadas tácticas destacadas esta vez." />
      <Section title="Errores e imprecisiones" items={rep.mistakes} empty="¡Ningún error significativo!" />
      <Section title="Piezas que dejaste desprotegidas" items={rep.hangingLeft} empty="No dejaste piezas colgando." />
      <Section title="Amenazas que no detectaste" items={rep.missedThreats} empty="Detectaste las amenazas del rival." />
      <Section title="Oportunidades tácticas desaprovechadas" items={rep.missedTactics} empty="No se te escaparon golpes tácticos claros." />
      <h3>Apertura</h3>
      {rep.opening.length ? <ul className="small">{rep.opening.map((o, i) => <li key={i}>{o}</li>)}</ul> : <p className="faint small">Seguiste los principios de apertura.</p>}
      <h3>Estrategia</h3>
      {rep.strategic.length ? <ul className="small">{rep.strategic.map((o, i) => <li key={i}>{o}</li>)}</ul> : <p className="faint small">Sin problemas estratégicos destacables.</p>}
      <Section title="Errores en el final" items={rep.endgame} empty="Sin errores en el final (o la partida no llegó a esa fase)." />
      <h3>Ejercicios recomendados</h3>
      {rep.recommendedConcepts.length === 0 ? <p className="faint small">Sigue con tu plan de estudios.</p> : rep.recommendedConcepts.map((r) => {
        const l = lessonForConcept(r.concept);
        return <div key={r.concept} className="row between small" style={{ marginBottom: 6 }}><span>{conceptName(r.concept)} ({r.count})</span>{l && <Link to={`/leccion/${l.id}`} className="btn sm">Ir a la lección</Link>}</div>;
      })}
      <p className="faint small">Tus errores se han guardado en el <Link to="/errores">historial de errores</Link> como problemas para repetir.</p>
    </div>
  );
}
