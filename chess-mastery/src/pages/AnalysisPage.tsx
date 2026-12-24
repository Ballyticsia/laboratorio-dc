import { ArrowLeft, ChevronRight } from 'lucide-react';
import RatingChart from '../components/RatingChart';
import { computeRating, myScore, PROVISIONAL } from '../progress/rating';
import { openingFamily, openingOf } from '../chess/openingNames';
import { plural } from '../ui/text';
import { useMemo, useState } from 'react';
import { copyText, saveFile } from '../ui/files';
import { Chess } from 'chess.js';
import Board, { type BadgeKind } from '../board/Board';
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
import { personaOf } from '../engine/personas';

const reports = new Map<string, GameReport>();

export default function AnalysisPage() {
  const path = useRoute();
  const p = useProgress();
  const id = match('/analisis/:id', path)?.id;
  const game = p.games.find((g) => g.id === id);
  if (id && game) return <GameAnalysis key={id} game={game} />;
  return <GameList />;
}

const MODE_NAME: Record<string, string> = { guiado: 'Partida guiada', semiguiado: 'Semiguiada', independiente: 'Contra la computadora', importada: 'Importada' };

function GameList() {
  const p = useProgress();
  const [pgn, setPgn] = useState('');
  const [color, setColor] = useState<Color>('w');
  const [err, setErr] = useState('');
  const rating = useMemo(() => computeRating(p.games), [p.games]);
  const done = p.games.filter((g) => myScore(g) !== null);
  const wins = done.filter((g) => myScore(g) === 1).length, draws = done.filter((g) => myScore(g) === 0.5).length;
  const accs = p.games.filter((g) => g.accuracy !== undefined).map((g) => g.accuracy!);
  const last = rating.series[rating.series.length - 1];
  // aperturas de cada partida y resultados por familia de apertura
  const openings = useMemo(() => new Map(p.games.map((g) => [g.id, openingOf(g.startFen, g.sans)?.name ?? ''])), [p.games]);
  const byOpening = useMemo(() => {
    const m = new Map<string, { name: string; n: number; pts: number; w: number; b: number }>();
    for (const g of p.games) {
      const sc = myScore(g); const name = openings.get(g.id);
      if (sc === null || !name) continue;
      const fam = openingFamily(name);
      const e = m.get(fam) ?? { name: fam, n: 0, pts: 0, w: 0, b: 0 };
      e.n++; e.pts += sc; if (g.playerColor === 'w') e.w++; else e.b++;
      m.set(fam, e);
    }
    return [...m.values()].sort((a, b) => b.n - a.n || b.pts / b.n - a.pts / a.n).slice(0, 8);
  }, [p.games, openings]);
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
    <div className="games">
      <div className="page-head"><h1>Mis partidas</h1><p>Tu puntuación, tus resultados y el informe de cada partida: mejores jugadas, errores, amenazas que no viste y ejercicios para corregirlos.</p></div>

      <section className="band rating-band" aria-labelledby="punt">
        <div className="rating-fig">
          <h2 id="punt" className="band-h">Puntuación estimada</h2>
          <p className="big-fig"><span className="fig-n">{rating.games ? rating.rating : '—'}</span>{last && <span className={`rating-delta ${last.delta >= 0 ? 'up' : 'down'}`}>{last.delta >= 0 ? '+' : '−'}{Math.abs(last.delta)}</span>}</p>
          <p className="faint small">{rating.games === 0
            ? 'Juega contra la computadora, sin ayuda, para medirla. Empiezas en 800.'
            : rating.provisional ? `Provisional: con ${plural(PROVISIONAL - rating.games, 'partida')} más será más fiable.` : `Máxima: ${rating.peak}. Se calcula con tus partidas sin ayuda frente a la fuerza aproximada de cada nivel; no es tu Elo FIDE.`}</p>
          {rating.games === 0 && <Link to="/jugar/independiente" className="btn primary" style={{ marginTop: 6 }}>Jugar contra la computadora</Link>}
        </div>
        <div className="rating-graph">
          {rating.series.length >= 2 ? <RatingChart points={rating.series} /> : <p className="muted small" style={{ margin: 0 }}>Aquí verás cómo cambia tu puntuación partida a partida.</p>}
        </div>
        <dl className="figs">
          <div><dt>Partidas terminadas</dt><dd>{done.length}</dd></div>
          <div><dt>Ganadas · tablas · perdidas</dt><dd>{wins} · {draws} · {done.length - wins - draws}</dd></div>
          <div><dt>Precisión media</dt><dd>{accs.length ? `${Math.round(accs.reduce((a, b) => a + b, 0) / accs.length)}%` : 'Analiza una partida'}</dd></div>
        </dl>
      </section>

      <section className="home-sec">
        <div className="row between" style={{ marginBottom: 6 }}><h2 style={{ margin: 0 }}>Historial</h2><Link to="/jugar/independiente" className="btn ghost sm">Nueva partida<ChevronRight size={16} /></Link></div>
        {p.games.length === 0 ? <p className="muted">Todavía no has terminado ninguna partida. <Link to="/jugar/guiado">Juega una partida guiada</Link> o importa un PGN.</p> : (
          <ul className="game-rows">
            {p.games.map((g) => {
              const sc = myScore(g);
              const res = sc === 1 ? ['G', 'Victoria', 'good'] : sc === 0.5 ? ['T', 'Tablas', 'draw'] : sc === 0 ? ['P', 'Derrota', 'bad'] : ['·', 'Sin terminar', 'draw'];
              const rated = rating.series.find((x) => x.gameId === g.id);
              return (
                <li key={g.id}>
                  <Link to={`/analisis/${g.id}`} className="game-row">
                    <span className={`gr-res ${res[2]}`} aria-label={res[1]}>{res[0]}</span>
                    <span className="gr-main">
                      <span className="gr-t">{MODE_NAME[g.mode] ?? g.mode}{g.level ? ` · ${personaOf(g.level).name} (nivel ${g.level})` : ''}</span>
                      <span className="gr-s">{new Date(g.date).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })} · con {g.playerColor === 'w' ? 'blancas' : 'negras'}{openings.get(g.id) ? ` · ${openings.get(g.id)}` : ''} · {plural(Math.ceil(g.sans.length / 2), 'jugada')} · {g.reason}</span>
                    </span>
                    <span className="gr-acc">{g.accuracy !== undefined ? <><b>{Math.round(g.accuracy)}%</b><span>precisión</span></> : <span>Sin analizar</span>}</span>
                    {rated ? <span className={`gr-delta ${rated.delta >= 0 ? 'up' : 'down'}`}>{rated.delta >= 0 ? '+' : '−'}{Math.abs(rated.delta)}</span> : <span className="gr-delta" />}
                    <ChevronRight size={18} className="gr-go" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {byOpening.length > 0 && (
        <section className="home-sec">
          <h2>Tus aperturas</h2>
          <p className="muted small">Puntos por apertura en tus partidas terminadas (victoria 1, tablas ½). Si una te cuesta, repásala en <Link to="/aperturas">Aperturas</Link>.</p>
          <table className="op-table">
            <thead><tr><th scope="col">Apertura</th><th scope="col">Partidas</th><th scope="col">Con blancas · negras</th><th scope="col">Puntos</th></tr></thead>
            <tbody>
              {byOpening.map((o) => (
                <tr key={o.name}>
                  <th scope="row">{o.name}</th>
                  <td>{o.n}</td>
                  <td>{o.w} · {o.b}</td>
                  <td><span className="op-score"><span className="op-bar"><span style={{ width: `${(100 * o.pts) / o.n}%` }} /></span>{Math.round((100 * o.pts) / o.n)}%</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="home-sec">
        <h2>Importar una partida (PGN)</h2>
        <p className="muted small">Pega una partida jugada en otro sitio o en un torneo y el motor la revisará igual que las tuyas.</p>
        <textarea rows={5} value={pgn} onChange={(e) => setPgn(e.target.value)} placeholder="1. e4 e5 2. Nf3 Nc6 ..." aria-label="Partida en PGN" />
        <div className="row" style={{ marginTop: 8 }}>
          <span className="small muted">Yo jugaba con:</span>
          <div className="toggle"><button className={color === 'w' ? 'on' : ''} onClick={() => setColor('w')}>blancas</button><button className={color === 'b' ? 'on' : ''} onClick={() => setColor('b')}>negras</button></div>
          <button className="btn primary" disabled={!pgn.trim()} onClick={importPgn}>Importar y analizar</button>
        </div>
        {err && <p className="small" style={{ color: 'var(--bad)' }}>{err}</p>}
      </section>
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
      {(() => { const o = openingOf(game.startFen, game.sans); return o ? <p className="muted" style={{ marginTop: -4 }}>Apertura: <b>{o.name}</b>{o.repId && <> · <Link to="/aperturas">estúdiala en Aperturas</Link></>}</p> : null; })()}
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
          <Board fen={fens[view]} orientation={game.playerColor} lastMove={lastMove} arrows={cur && cur.best && cur.best !== cur.san ? (() => { const c = new Chess(cur.fenBefore); const b = c.move(cur.best!); return [{ from: b.from, to: b.to, kind: 'good' as const }]; })() : []} badges={cur && lastMove ? [{ square: lastMove.to, kind: BADGE_OF[kindOf(cur).id] }] : []} />
          {rep && <EvalGraph rep={rep} view={view} onGo={setView} />}
        </div>
        <div className="side-panel">
          <div className="card"><MoveList startFen={game.startFen} sans={game.sans} current={view} onSelect={setView} notation={n} classes={classes} /></div>
          {cur && (() => {
            const k = kindOf(cur);
            const bad = cur.cls !== 'excelente' && cur.cls !== 'buena';
            const said = cur.notes.some((t) => /mejor era/i.test(t));
            const text = [...cur.notes, said ? 'La flecha verde marca esa jugada' : '', cur.best && cur.best !== cur.san && !said ? `La mejor era ${formatSan(cur.best, n)} (flecha verde)${cur.bestLine.length > 1 ? `; el motor sigue con ${cur.bestLine.slice(1, 4).map((s) => formatSan(s, n)).join(' ')}` : ''}` : '', describeEval(cur.evalAfter, null)]
              .filter(Boolean).map((t) => t.charAt(0).toUpperCase() + t.slice(1)).join('. ') + '.';
            return (
              <div className={`rv-card ${k.tone}`}>
                <div className="rv-card-h">
                  <span className={`rv-ico big ${k.tone}`} aria-hidden>{k.ico}</span>
                  <div><b>{k.label}</b><span className="faint small"> · {Math.floor(cur.ply / 2) + 1}{cur.color === 'w' ? '.' : '…'} {formatSan(cur.san, n)}</span></div>
                  {bad && <button className="btn sm" onClick={() => setPractice(cur)}>Reintentar</button>}
                </div>
                <CoachBubble msg={{ tone: bad ? (cur.cls === 'razonable' ? 'info' : 'bad') : 'good', text }} />
                {cur.missedTactic && <p className="rv-miss small"><span className="rv-ico k-miss" aria-hidden>×</span>{cur.missedTactic}</p>}
              </div>
            );
          })()}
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
      <ClassSummary rep={rep} onGo={onGo} />
      <p className="faint small">Una jugada «razonable» no cuenta como error aunque el motor prefiera otra.</p>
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

/** Categorías de la revisión, de mejor a peor, con su icono. */
const KINDS: { id: string; label: string; ico: string; tone: string; test: (p: PlyReport) => boolean }[] = [
  { id: 'mejor', label: 'La mejor', ico: '★', tone: 'k-best', test: (p) => p.cls === 'excelente' && (p.best === p.san || p.san.includes('#')) },
  { id: 'excelente', label: 'Excelente', ico: '!', tone: 'k-good', test: (p) => p.cls === 'excelente' && p.best !== p.san && !p.san.includes('#') },
  { id: 'buena', label: 'Buena', ico: '✓', tone: 'k-ok', test: (p) => p.cls === 'buena' },
  { id: 'razonable', label: 'Razonable', ico: '~', tone: 'k-info', test: (p) => p.cls === 'razonable' },
  { id: 'imprecision', label: 'Imprecisión', ico: '?!', tone: 'k-warn', test: (p) => p.cls === 'imprecisión' },
  { id: 'error', label: 'Error', ico: '?', tone: 'k-bad', test: (p) => p.cls === 'error' },
  { id: 'grave', label: 'Error grave', ico: '??', tone: 'k-worst', test: (p) => p.cls === 'error grave' },
];

const BADGE_OF: Record<string, BadgeKind> = { mejor: 'best', excelente: 'great', buena: 'good', razonable: 'fine', imprecision: 'inacc', error: 'mistake', grave: 'blunder' };
const kindOf = (pl: PlyReport) => KINDS.find((k) => k.test(pl)) ?? KINDS[3];

function ClassSummary({ rep, onGo }: { rep: GameReport; onGo: (p: PlyReport) => void }) {
  const missed = rep.plies.filter((p) => p.missedTactic);
  return (
    <div className="review-sum">
      <div className="rv-acc"><span className="stat-label">Precisión</span><b>{Math.round(rep.accuracy)}%</b><span className="faint small">en {plural(rep.plies.length, 'jugada')} tuyas</span></div>
      <ul className="rv-kinds">
        {KINDS.map((k) => {
          const items = rep.plies.filter(k.test);
          return (
            <li key={k.id} className={items.length ? '' : 'zero'}>
              <span className={`rv-ico ${k.tone}`} aria-hidden>{k.ico}</span>
              <span className="rv-l">{k.label}</span>
              {items.length ? <button className="rv-n" onClick={() => onGo(items[0])} title="Ir a la primera">{items.length}</button> : <span className="rv-n">0</span>}
            </li>
          );
        })}
        <li className={missed.length ? '' : 'zero'}>
          <span className="rv-ico k-miss" aria-hidden>×</span>
          <span className="rv-l">Golpe que se escapó</span>
          {missed.length ? <button className="rv-n" onClick={() => onGo(missed[0])} title="Ir a la primera">{missed.length}</button> : <span className="rv-n">0</span>}
        </li>
      </ul>
    </div>
  );
}

/** Gráfica de la ventaja: blanco arriba cuando ganan las blancas, negro abajo cuando ganan las negras. */
function EvalGraph({ rep, view, onGo }: { rep: GameReport; view: number; onGo: (ply: number) => void }) {
  const n = rep.evals.length;
  if (n < 2) return null;
  const W = 600, H = 110;
  const x = (i: number) => (i / (n - 1)) * W;
  const y = (cp: number) => H / 2 - (Math.max(-1000, Math.min(1000, cp)) / 1000) * (H / 2 - 4);
  const pts = rep.evals.map((e, i) => `${x(i).toFixed(1)},${y(e).toFixed(1)}`).join(' ');
  const bad = rep.plies.filter((p) => p.cls === 'error' || p.cls === 'error grave' || p.cls === 'imprecisión');
  function pick(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    onGo(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1)))));
  }
  return (
    <div className="eval-graph" onClick={pick} role="slider" aria-label="Gráfica de la ventaja; toca para ir a esa jugada" aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={view} tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') onGo(Math.max(0, view - 1)); if (e.key === 'ArrowRight') onGo(Math.min(n - 1, view + 1)); }}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
        <polygon points={`0,${H} ${pts} ${W},${H}`} className="eg-white" />
        <line x1={0} x2={W} y1={H / 2} y2={H / 2} className="eg-mid" vectorEffect="non-scaling-stroke" />
        <line x1={x(view)} x2={x(view)} y1={0} y2={H} className="eg-cur" vectorEffect="non-scaling-stroke" />
      </svg>
      {bad.map((p) => <span key={p.ply} className={`eg-dot ${p.cls === 'imprecisión' ? 'warn' : 'bad'}`} style={{ left: `${(x(p.ply + 1) / W) * 100}%`, top: `${(y(rep.evals[p.ply + 1]) / H) * 100}%` }} />)}
    </div>
  );
}
