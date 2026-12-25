/** Partidas de Carlsen: ideas sacadas de todas sus partidas, buscador, visor jugada a jugada y «Adivina la jugada». */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Check, Clock, Crown, Eye, Feather, Flag, Lightbulb, Play, Search, Shield, Target, TrendingUp, X } from 'lucide-react';
import { MODULE_LOOK } from '../components/Visual';
import Board, { type Arrow, type Badge, type Mark } from '../board/Board';
import MiniBoard from '../board/MiniBoard';
import MoveList from '../components/MoveList';
import EvalGraph, { type EvalMark } from '../components/EvalGraph';
import Playback from '../components/Playback';
import { sanToSpeech } from '../tutor/speech';
import { CoachBubble } from '../components/Coach';
import { Link, match, navigate, useRoute } from '../router';
import { useProgress } from '../progress/store';
import { judgeMove, isAcceptable } from '../engine';
import { openingOf } from '../chess/openingNames';
import { formatSan, START_FEN, type Color } from '../chess/util';
import { plural } from '../ui/text';
import { useMedia, PHONE } from '../ui/useMedia';
import { BADGE_OF, KINDS, kindOf } from '../tutor/kinds';
import {
  loadIndex, loadMoves, reviewGame, accuracy, filterGames, carlsenScore, surname, opponentOf, yearOf, RESULT_WORD, TC_NAME,
  type CGame, type CIndex, type CMoves, type CPly, type GameFilter, type Idea, type Tc,
} from '../carlsen/data';
import { explainPly } from '../carlsen/explain';

const ICONS: Record<string, typeof Flag> = { opening: BookOpen, flag: Flag, trend: TrendingUp, shield: Shield, clock: Clock, feather: Feather, crown: Crown, king: Crown, book: BookOpen };
/** 2851 → «2.851» (toLocaleString('es') no agrupa los números de cuatro cifras). */
const fmtN = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const kb = (n: number) => `${Math.round(n / 1024)} KB`;

function useIndex() {
  const [idx, setIdx] = useState<CIndex | null>(null);
  const [bytes, setBytes] = useState(0);
  const [err, setErr] = useState('');
  useEffect(() => {
    let live = true;
    loadIndex((b) => live && setBytes(b)).then((i) => live && setIdx(i), (e: Error) => live && setErr(e.message));
    return () => { live = false; };
  }, []);
  return { idx, bytes, err };
}

function Loading({ bytes, err, what }: { bytes: number; err: string; what: string }) {
  if (err) return <div className="card"><p>No pude cargar {what}: {err}</p><button className="btn" onClick={() => window.location.reload()}>Reintentar</button></div>;
  return <div className="card" role="status"><p>Cargando {what}… {bytes > 0 && <span className="faint">{kb(bytes)} recibidos</span>}</p><div className="bar"><div className="bar-indet" /></div></div>;
}

export default function CarlsenPage() {
  const path = useRoute();
  const { idx, bytes, err } = useIndex();
  if (!idx) return <div className="carlsen"><div className="page-head"><h1>Partidas de Carlsen</h1></div><Loading bytes={bytes} err={err} what="las partidas" /></div>;
  let p;
  if ((p = match('/carlsen/partida/:id/:ply', path) ?? match('/carlsen/partida/:id', path))) return <GamePage key={path} idx={idx} id={Number(p.id)} ply={Number(p.ply ?? 0)} guess={false} />;
  if ((p = match('/carlsen/adivina/:id/:ply', path))) return <GamePage key={path} idx={idx} id={Number(p.id)} ply={Number(p.ply)} guess />;
  if ((p = match('/carlsen/idea/:id', path))) { const idea = idx.ideas.find((i) => i.id === p!.id); if (idea) return <IdeaPage key={path} idx={idx} idea={idea} />; }
  return <Home idx={idx} />;
}

// ---------------------------------------------------------------------------
// Portada

function Home({ idx }: { idx: CIndex }) {
  const listRef = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState<GameFilter>({ q: '', tc: '', color: '', result: '' });
  const [col, setCol] = useState('');
  const [shown, setShown] = useState(30);
  const collection = idx.collections.find((c) => c.id === col);
  const list = useMemo(() => {
    const base = collection ? collection.ids.map((i) => idx.byId.get(i)!).filter(Boolean) : [...idx.games].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id));
    return filterGames(base, filter);
  }, [idx, filter, collection]);
  const fast = (idx.byTc.r ?? 0) + (idx.byTc.b ?? 0);
  const goList = () => listRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  const set = (k: keyof GameFilter, v: string) => { setFilter((f) => ({ ...f, [k]: v })); setShown(30); };
  return (
    <div className="carlsen">
      <section className="cz-hero">
        <div className="cz-hero-t">
          <p className="lh-kicker">Aprende de un campeón</p>
          <h1>Partidas de Carlsen</h1>
          <p className="cz-lead">{fmtN(idx.count)} partidas de {idx.from} a {idx.to}, analizadas jugada a jugada con Stockfish. Cada jugada trae su evaluación, la mejor jugada del motor y una explicación. Con todas juntas, la app saca {idx.ideas.length} ideas sobre su forma de jugar.</p>
          <ul className="cz-figs">
            <li><b>{fmtN(idx.count)}</b><span>partidas</span></li>
            <li><b>{fmtN(idx.positions)}</b><span>posiciones analizadas</span></li>
            <li><b>{fmtN(idx.byTc.c ?? 0)}</b><span>clásicas</span></li>
            <li><b>{fmtN(fast)}</b><span>rápidas y relámpago</span></li>
          </ul>
          <div className="row">
            <button className="btn primary" onClick={() => document.getElementById('cz-ideas')?.scrollIntoView?.({ behavior: 'smooth' })}>Ver sus ideas</button>
            <button className="btn" onClick={goList}><Search size={16} />Buscar una partida</button>
          </div>
        </div>
        <HeroPuzzle idx={idx} />
      </section>

      <section className="home-sec" id="cz-ideas">
        <div className="cz-sec-h">
          <div>
            <h2>Cómo juega Carlsen</h2>
            <p className="muted">{idx.ideas.length} ideas sacadas de sus {fmtN(idx.byTc.c ?? 0)} partidas clásicas, cada una con posiciones reales.</p>
          </div>
        </div>
        <ul className="cz-tiles">{orderedIdeas(idx).map((i) => <IdeaTile key={i.id} idea={i} idx={idx} />)}</ul>
      </section>

      <Years idx={idx} />

      <section className="home-sec">
        <h2>Colecciones</h2>
        <ul className="cz-cols">
          {idx.collections.filter((c) => c.ids.length).map((c) => (
            <li key={c.id} className={`cz-col ${col === c.id ? 'on' : ''}`}>
              <h3>{c.title}</h3>
              <p className="small muted">{c.text}</p>
              <ul className="cz-mini">
                {c.ids.slice(0, 3).map((i) => { const g = idx.byId.get(i); return g ? <li key={i}><Link to={`/carlsen/partida/${i}`}>{vsLine(g)}</Link></li> : null; })}
              </ul>
              <button className="btn sm" onClick={() => { setCol(col === c.id ? '' : c.id); setShown(30); goList(); }}>{col === c.id ? 'Ver todas las partidas' : `Ver las ${c.ids.length}`}</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="home-sec" ref={listRef} aria-labelledby="cz-all">
        <h2 id="cz-all">{collection ? collection.title : 'Todas las partidas'}</h2>
        <div className="cz-filters">
          <label className="cz-search"><Search size={16} aria-hidden /><input type="search" id="cz-q" value={filter.q} onChange={(e) => set('q', e.target.value)} placeholder="Rival, torneo, ciudad o año" aria-label="Buscar por rival, torneo, ciudad o año" /></label>
          <select id="cz-tc" value={filter.tc} onChange={(e) => set('tc', e.target.value)} aria-label="Ritmo">
            <option value="">Todos los ritmos</option>{(['c', 'r', 'b', 'o'] as Tc[]).map((t) => <option key={t} value={t}>{TC_NAME[t]}</option>)}
          </select>
          <select id="cz-color" value={filter.color} onChange={(e) => set('color', e.target.value)} aria-label="Color de Carlsen">
            <option value="">Blancas y negras</option><option value="w">Carlsen con blancas</option><option value="b">Carlsen con negras</option>
          </select>
          <select id="cz-res" value={filter.result} onChange={(e) => set('result', e.target.value)} aria-label="Resultado">
            <option value="">Cualquier resultado</option><option value="w">Ganó</option><option value="d">Tablas</option><option value="l">Perdió</option>
          </select>
          {collection && <button className="btn sm" onClick={() => setCol('')}><X size={14} />Quitar «{collection.title}»</button>}
        </div>
        <p className="faint small" aria-live="polite">{fmtN(list.length)} {list.length === 1 ? 'partida' : 'partidas'}</p>
        <ul className="cz-list">{list.slice(0, shown).map((g) => <GameRow key={g.id} g={g} />)}</ul>
        {list.length > shown && <button className="btn" onClick={() => setShown(shown + 30)}>Ver 30 más</button>}
      </section>

      <p className="faint small cz-source">Fuente: {idx.source}. Análisis: {idx.engine}. El ritmo de cada partida (clásica, rápida, relámpago) se deduce del nombre del torneo y puede fallar en algunos casos.</p>
    </div>
  );
}

const vsLine = (g: CGame) => `${surname(g.white)} – ${surname(g.black)}, ${yearOf(g)}`;
const resClass = (s: number | null) => (s === 1 ? 'w' : s === 0 ? 'l' : 'd');

function GameRow({ g }: { g: CGame }) {
  const s = carlsenScore(g);
  return (
    <li>
      <Link className="cz-row" to={`/carlsen/partida/${g.id}`}>
        <span className={`cz-res r-${resClass(s)}`} title={RESULT_WORD(s)}>{s === 1 ? 'G' : s === 0 ? 'P' : 'T'}</span>
        <span className="cz-who">
          <span><i className="cz-sq w" aria-label="blancas" />{g.carlsen === 'w' ? <b>{surname(g.white)}</b> : surname(g.white)} <span className="faint">–</span> <i className="cz-sq b" aria-label="negras" />{g.carlsen === 'b' ? <b>{surname(g.black)}</b> : surname(g.black)}</span>
          <span className="faint small">{[g.event, g.site, yearOf(g)].filter(Boolean).join(' · ')}</span>
        </span>
        <span className="chip">{TC_NAME[g.tc]}</span>
        <span className="cz-n small muted">{Math.ceil(g.plies / 2)} jug.</span>
        <span className="cz-acc small" title="Precisión de Carlsen">{g.acc !== null ? `${Math.round(g.acc)}%` : '—'}</span>
      </Link>
    </li>
  );
}

/** Etiqueta y color de cada idea (los mismos colores que los módulos de la academia). */
const IDEA_LOOK: Record<string, { tag: string; color: string }> = {
  apertura: { tag: 'Apertura', color: MODULE_LOOK.aperturas.color },
  aperturas: { tag: 'Repertorio', color: MODULE_LOOK.aperturas.color },
  tranquilas: { tag: 'Medio juego', color: MODULE_LOOK.estrategia.color },
  ventaja: { tag: 'Convertir', color: MODULE_LOOK.tacticas.color },
  paciencia: { tag: 'Paciencia', color: MODULE_LOOK.pensar.color },
  errores: { tag: 'Precisión', color: MODULE_LOOK.pensar.color },
  damas: { tag: 'Cambios', color: MODULE_LOOK.estrategia.color },
  finales: { tag: 'Finales', color: MODULE_LOOK.finales.color },
  rey: { tag: 'Finales', color: MODULE_LOOK.finales.color },
};
const lookOf = (id: string) => IDEA_LOOK[id] ?? { tag: 'Idea', color: '#3d4b63' };
/** De la apertura al final, como se juega una partida. */
const IDEA_ORDER = ['apertura', 'aperturas', 'tranquilas', 'ventaja', 'paciencia', 'errores', 'damas', 'finales', 'rey'];
const orderedIdeas = (idx: CIndex) => [...idx.ideas].sort((a, b) => (IDEA_ORDER.indexOf(a.id) + 99) % 99 - (IDEA_ORDER.indexOf(b.id) + 99) % 99);
/** «Contra Caruana (2018): igualada en la jugada 15» → «Igualada en la jugada 15». */
const exampleNote = (label: string) => { const t = label.includes(':') ? label.slice(label.indexOf(':') + 1).trim() : label; return t.charAt(0).toUpperCase() + t.slice(1); };
const exampleOf = (idea: Idea, idx: CIndex) => idea.examples.find((e) => e.fen && idx.byId.has(e.id));

/** Una idea como ficha de lección: posición real, cifra y título. */
function IdeaTile({ idea, idx, small }: { idea: Idea; idx: CIndex; small?: boolean }) {
  const ex = exampleOf(idea, idx);
  const look = lookOf(idea.id);
  const g = ex ? idx.byId.get(ex.id) : undefined;
  return (
    <li className={`cz-tile${small ? ' sm' : ''}`} style={{ ['--tc' as string]: look.color }}>
      <Link to={`/carlsen/idea/${idea.id}`} className="cz-tile-a">
        <span className="cz-tile-board">
          {ex?.fen && <MiniBoard fen={ex.fen} last={ex.last} orientation={g?.carlsen ?? 'w'} label={`Posición de la partida ${ex.label}`} />}
          <span className={`cz-tile-fig${idea.fig.length > 6 ? ' long' : ''}`}>{idea.fig}</span>
        </span>
        <span className="cz-tile-body">
          <span className="cz-tag">{look.tag}</span>
          <span className="cz-tile-t">{idea.title}</span>
          {!small && <span className="cz-tile-s">{idea.figLabel}</span>}
        </span>
      </Link>
    </li>
  );
}

/** Página de una idea: la posición de sus partidas en grande, la cifra, la pregunta y cómo usarla. */
function IdeaPage({ idx, idea }: { idx: CIndex; idea: Idea }) {
  const exs = idea.examples.filter((e) => e.fen && idx.byId.has(e.id));
  const [k, setK] = useState(0);
  const ex = exs[k];
  const g = ex ? idx.byId.get(ex.id)! : undefined;
  const look = lookOf(idea.id);
  const Ico = ICONS[idea.icon] ?? Lightbulb;
  const others = orderedIdeas(idx).filter((i) => i.id !== idea.id);
  useEffect(() => { window.scrollTo?.(0, 0); }, [idea.id]);
  const lastMove = ex?.last ? { from: ex.last.slice(0, 2) as Badge['square'], to: ex.last.slice(2, 4) as Badge['square'] } : null;
  return (
    <div className="carlsen cz-ideap" style={{ ['--tc' as string]: look.color }}>
      <Link to="/carlsen" className="btn ghost sm back"><ArrowLeft size={16} />Partidas de Carlsen</Link>
      <header className="cz-ideap-h">
        <span className="cz-ideap-ico" aria-hidden><Ico size={26} /></span>
        <div>
          <span className="cz-tag">{look.tag}</span>
          <h1>{idea.title}</h1>
        </div>
      </header>
      <div className="cz-ideap-grid">
        <div className="cz-ideap-board">
          {ex && g && (
            <>
              <Board fen={ex.fen!} orientation={g.carlsen} lastMove={lastMove} ariaLabel={`Posición: ${ex.label}`} />
              <div className="cz-ideap-ex">
                <p className="cz-ideap-cap"><b>{vsLine(g)}</b> · {exampleNote(ex.label)}</p>
                {exs.length > 1 && (
                  <div className="cz-exs" role="group" aria-label="Ejemplos de sus partidas">
                    <span className="faint small">Ejemplos:</span>
                    {exs.map((e, i) => { const gg = idx.byId.get(e.id)!; return <button key={`${e.id}-${e.ply}`} aria-pressed={i === k} className={`cz-exb${i === k ? ' on' : ''}`} onClick={() => setK(i)}>{surname(opponentOf(gg))} {yearOf(gg)}</button>; })}
                  </div>
                )}
                <div className="row">
                  <Link className="btn primary" to={`/carlsen/partida/${ex.id}/${ex.ply}`}><Play size={16} fill="currentColor" />Ver la partida</Link>
                  <Link className="btn" to={`/carlsen/adivina/${ex.id}/${ex.ply}`}><Target size={16} />Adivina sus jugadas</Link>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="cz-ideap-text">
          <p className="cz-ideap-fig"><b>{idea.fig}</b><span>{idea.figLabel}</span></p>
          <figure className="cz-quote">
            <figcaption>La pregunta para hacerte</figcaption>
            <blockquote>{idea.think}</blockquote>
          </figure>
          <h2>Cómo usarlo en tus partidas</h2>
          <p className="cz-ideap-tip">{idea.tip}</p>
          <details className="cz-data">
            <summary>De dónde sale la cifra</summary>
            <p>{idea.data}</p>
            <p className="faint small">Cuentas hechas con sus {fmtN(idx.byTc.c ?? 0)} partidas clásicas y Stockfish 16. La pregunta y el consejo son una interpretación de la app, no palabras de Carlsen.</p>
          </details>
        </div>
      </div>
      <section className="home-sec">
        <h2>Otras ideas</h2>
        <ul className="cz-tiles sm">{others.map((i) => <IdeaTile key={i.id} idea={i} idx={idx} small />)}</ul>
      </section>
    </div>
  );
}

function Years({ idx }: { idx: CIndex }) {
  const ys = idx.years.filter((y) => y.n >= 3);
  if (ys.length < 2) return null;
  const lo = Math.max(0, Math.floor(Math.min(...ys.map((y) => y.good)) / 10) * 10 - 10);
  const wch = new Set((idx.collections.find((c) => c.id === 'mundial')?.ids ?? []).map((id) => Number(yearOf(idx.byId.get(id)!))));
  return (
    <section className="home-sec">
      <h2>De niño a campeón del mundo</h2>
      <p className="muted cz-note">Porcentaje de sus jugadas excelentes o buenas (pierden 0,4 peones o menos) en las partidas clásicas de cada año, y cuántos errores cometió cada 100 jugadas, con su resultado (porcentaje de los puntos). La barra va de {lo}% a 100%. Solo años con 3 partidas clásicas o más.</p>
      <div className="cz-ywrap">
        <table className="cz-ytable">
          <thead>
            <tr><th scope="col">Año</th><th scope="col">Jugadas excelentes o buenas</th><th scope="col">Errores cada 100</th><th scope="col" className="cz-yn">Partidas</th><th scope="col">Puntos</th></tr>
          </thead>
          <tbody>
            {ys.map((y) => (
              <tr key={y.y}>
                <th scope="row">{y.y}{wch.has(y.y) && <span className="chip cz-wch" title="Ese año jugó un match por el título mundial">Mundial</span>}</th>
                <td><span className="cz-ybar"><span className="cz-bar"><span style={{ width: `${Math.max(2, ((y.good - lo) / (100 - lo)) * 100)}%` }} /></span><b>{y.good}%</b></span></td>
                <td className="num">{String(y.err).replace('.', ',')}</td>
                <td className="num cz-yn">{y.n}</td>
                <td className="num">{y.score}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Una posición de sus partidas para adivinar, distinta cada día. */
function HeroPuzzle({ idx }: { idx: CIndex }) {
  const pool = useMemo(() => idx.ideas.flatMap((i) => i.examples).filter((e) => e.ply > 0 && idx.byId.has(e.id)), [idx]);
  const day = Math.floor(Date.now() / 86400000);
  const ex = pool.length ? pool[day % pool.length] : undefined;
  const [fen, setFen] = useState<string | null>(null);
  useEffect(() => {
    if (!ex) return;
    let live = true;
    loadMoves(ex.id, idx.chunk).then((m) => {
      if (!m || !live) return;
      const ps = reviewGame(idx.byId.get(ex.id)!, m);
      setFen(ps[ex.ply]?.fenBefore ?? ps[ps.length - 1]?.fenAfter ?? START_FEN);
    }, () => undefined);
    return () => { live = false; };
  }, [ex, idx]);
  if (!ex) return null;
  const g = idx.byId.get(ex.id)!;
  const turn = (fen ?? START_FEN).split(' ')[1] as Color;
  const carlsenMoves = turn === g.carlsen;
  return (
    <div className="cz-hero-b">
      <div className="cz-hero-board">{fen ? <MiniBoard fen={fen} orientation={g.carlsen} label={`Posición de ${vsLine(g)}`} /> : <div className="cz-board-ph" />}</div>
      <div className="cz-hero-cap">
        <p><b>{carlsenMoves ? '¿Qué jugó Carlsen aquí?' : '¿Qué jugará su rival?'}</b> <span className="faint small">{vsLine(g)} · juegan las {turn === 'w' ? 'blancas' : 'negras'}</span></p>
        <Link className="btn primary sm" to={carlsenMoves ? `/carlsen/adivina/${g.id}/${ex.ply}` : `/carlsen/partida/${g.id}/${ex.ply}`}>{carlsenMoves ? 'Adivínalo' : 'Ver la partida'}</Link>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Una partida

function GamePage({ idx, id, ply, guess }: { idx: CIndex; id: number; ply: number; guess: boolean }) {
  const g = idx.byId.get(id);
  const [moves, setMoves] = useState<CMoves | null>(null);
  const [bytes, setBytes] = useState(0);
  const [err, setErr] = useState('');
  useEffect(() => {
    let live = true;
    loadMoves(id, idx.chunk, (b) => live && setBytes(b)).then((m) => { if (live) m ? setMoves(m) : setErr('la partida no está en los datos'); }, (e: Error) => live && setErr(e.message));
    return () => { live = false; };
  }, [id, idx]);
  if (!g) return <div className="carlsen"><BackLink /><p>No encuentro esa partida.</p></div>;
  const s = carlsenScore(g);
  const opening = moves ? openingOf(START_FEN, moves.sans)?.name : undefined;
  return (
    <div className="carlsen">
      <BackLink />
      <h1 className="cz-title">
        <span><i className="cz-sq w" aria-hidden />{surname(g.white)}{g.whiteElo && <small> {g.whiteElo}</small>}</span>
        <span className="faint">–</span>
        <span><i className="cz-sq b" aria-hidden />{surname(g.black)}{g.blackElo && <small> {g.blackElo}</small>}</span>
      </h1>
      <p className="muted cz-meta">{[g.event, g.site, /^\d{4}\.\d\d\.\d\d$/.test(g.date) ? g.date.split('.').reverse().join('/') : yearOf(g), g.round && g.round !== '?' ? `ronda ${g.round}` : ''].filter(Boolean).join(' · ')}</p>
      <div className="row cz-chips">
        <span className={`chip ${s === 1 ? 'good' : s === 0 ? 'bad' : ''}`}>{RESULT_WORD(s)} · {g.result.replace('1/2', '½').replace('1/2', '½')}</span>
        <span className="chip">{TC_NAME[g.tc]}</span>
        {opening && <span className="chip">{opening}</span>}
        {g.eco && <span className="chip">{g.eco}</span>}
      </div>
      <div className="toggle cz-mode" role="tablist" aria-label="Modo">
        <button role="tab" aria-selected={!guess} className={!guess ? 'on' : ''} onClick={() => navigate(`/carlsen/partida/${id}/${ply}`)}><Eye size={15} /> Ver la partida</button>
        <button role="tab" aria-selected={guess} className={guess ? 'on' : ''} onClick={() => navigate(`/carlsen/adivina/${id}/${ply}`)}><Target size={15} /> Adivina sus jugadas</button>
      </div>
      {!moves ? <Loading bytes={bytes} err={err} what="las jugadas" /> : guess ? <Guess g={g} m={moves} start={ply} /> : <Viewer g={g} m={moves} start={ply} />}
    </div>
  );
}

const BackLink = () => <Link to="/carlsen" className="btn ghost sm back"><ArrowLeft size={16} />Partidas de Carlsen</Link>;
const moveNo = (p: CPly) => `${Math.floor(p.ply / 2) + 1}${p.color === 'w' ? '.' : '…'}`;
const judged = (p: CPly) => ({ cls: p.cls, san: p.san, best: p.isBest ? p.san : p.best });

function bestArrow(p: CPly): Arrow[] {
  if (p.isBest || !p.bestUci || p.loss <= 15) return [];
  return [{ from: p.bestUci.slice(0, 2) as Arrow['from'], to: p.bestUci.slice(2, 4) as Arrow['to'], kind: 'good' }];
}

function Viewer({ g, m, start }: { g: CGame; m: CMoves; start: number }) {
  const n = useProgress().settings.notation;
  const phone = useMedia(PHONE);
  const plies = useMemo(() => reviewGame(g, m), [g, m]);
  const [view, setView] = useState(Math.min(start, plies.length));
  const cur = view > 0 ? plies[view - 1] : undefined;
  const names = { carlsen: 'Carlsen', opp: surname(opponentOf(g)) };
  const ex = cur ? explainPly(plies, view - 1, names, n) : undefined;
  const fen = view === 0 ? START_FEN : plies[view - 1].fenAfter;
  const evals = useMemo(() => [m.evals[0], ...plies.map((p) => p.evalAfter)].map((v, i) => (i === 0 ? Math.max(-1500, Math.min(1500, v)) : v)), [m, plies]);
  const marks: EvalMark[] = plies.filter((p) => p.loss > 80).map((p) => ({ ply: p.ply, tone: p.loss > 160 ? 'bad' : 'warn' }));
  const classes = plies.map((p) => (p.loss > 80 ? p.cls : undefined));
  const k = cur ? kindOf(judged(cur)) : undefined;
  const badges: Badge[] = cur && k ? [{ square: cur.to as Badge['square'], kind: BADGE_OF[k.id] }] : [];
  const keys = useMemo(() => new Map(keyPlies(plies).map((p) => [p.ply + 1, p])), [plies]);
  const whoOf = (p: CPly) => (p.carlsen ? 'Carlsen' : names.opp);
  const keyMoment = (i: number) => {
    const p = keys.get(i);
    return p ? `${moveNo(p)} ${formatSan(p.san, n)}: ${whoOf(p)} pierde ${pawns(p.loss)} peones; la mejor era ${formatSan(p.best ?? '', n)} (flecha verde)` : null;
  };
  const narration = (i: number, stopped: boolean) => {
    const p = plies[i - 1];
    let t = `${whoOf(p)}: ${sanToSpeech(p.san)}.`;
    if (stopped && keys.has(i)) t += ` Momento clave: pierde ${pawns(p.loss)} peones. El motor prefería ${sanToSpeech(p.best ?? '')}.`;
    if (stopped) { const th = explainPly(plies, i - 1, names, n).think; if (th) t += ` ${th.text}`; }
    return t;
  };
  return (
    <div className="play-area cz-play">
      <div>
        <Board fen={fen} orientation={g.carlsen} lastMove={cur ? { from: cur.from as Badge['square'], to: cur.to as Badge['square'] } : null} arrows={cur ? bestArrow(cur) : []} badges={badges} ariaLabel="Tablero de la partida" />
        <Playback view={view} max={plies.length} onGo={setView} sanAt={(i) => plies[i - 1].san} keyMoment={keyMoment} narration={narration} />
        {phone && <MoveList compact startFen={START_FEN} sans={m.sans} current={view} onSelect={setView} notation={n} classes={classes} />}
        <EvalGraph evals={evals} marks={marks} view={view} onGo={setView} pov={g.carlsen}
          sides={{ me: 'Carlsen', opp: names.opp, meAdv: 'Ventaja de Carlsen', oppAdv: `Ventaja de ${names.opp}` }}
          labelOf={(i) => (i === 0 ? 'Posición inicial' : `${Math.ceil(i / 2)}${i % 2 ? '.' : '…'} ${formatSan(plies[i - 1].san, n)}`)} />
        {!phone && <GameIdeas g={g} plies={plies} view={view} onGo={setView} />}
      </div>
      <div className="side-panel">
        {!phone && <div className="card"><MoveList startFen={START_FEN} sans={m.sans} current={view} onSelect={setView} notation={n} classes={classes} /></div>}
        {cur && ex && k ? (
          <div className={`rv-card ${k.tone} rv-in`} key={view}>
            <div className="rv-card-h">
              <span className={`rv-ico big ${k.tone}`} aria-hidden>{k.ico}</span>
              <div><b>{k.label}</b><span className="faint small"> · {moveNo(cur)} {formatSan(cur.san, n)} · {ex.who}</span></div>
              {cur.carlsen && <Link className="btn sm" to={`/carlsen/adivina/${g.id}/${cur.ply}`}>Adivínala</Link>}
            </div>
            <CoachBubble name="Profesor" msg={{ tone: isAcceptable(cur.cls) ? (cur.carlsen ? 'good' : 'info') : 'bad', text: [...ex.facts.map((f) => f + '.'), ex.engine].join(' ') }} />
            {ex.think && (
              <div className="cz-think">
                <Lightbulb size={18} aria-hidden />
                <div>
                  <b>Cómo pensarlo: {ex.think.title}</b>
                  <p>{ex.think.text}</p>
                  {ex.think.idea && <Link to={`/carlsen/idea/${ex.think.idea}`} className="small">Ver esta idea con los datos de sus partidas</Link>}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="card"><p>Avanza con las flechas o toca una jugada: cada una trae lo que hace, lo que opina el motor y una idea para pensarla.</p><button className="btn primary" onClick={() => setView(1)}>Empezar</button></div>
        )}
        {phone && <GameIdeas g={g} plies={plies} view={view} onGo={setView} />}
        <Summary g={g} plies={plies} onGo={setView} />
      </div>
    </div>
  );
}

/** Las ideas de «Cómo pensarlo» que aparecen en las jugadas de Carlsen de esta partida; cada una lleva a la siguiente vez que aparece. */
function GameIdeas({ g, plies, view, onGo }: { g: CGame; plies: CPly[]; view: number; onGo: (v: number) => void }) {
  const n = useProgress().settings.notation;
  const [themes, setThemes] = useState<{ id: string; title: string; at: number[] }[] | null>(null);
  useEffect(() => {
    // se calcula en tandas pequeñas después de pintar, para no congelar la página (unas decenas de análisis de jugada)
    let t = 0, i = 0;
    const m = new Map<string, { id: string; title: string; at: number[] }>();
    const names = { carlsen: 'Carlsen', opp: surname(opponentOf(g)) };
    const step = () => {
      const end = Math.min(plies.length, i + 6);
      for (; i < end; i++) {
        if (!plies[i].carlsen) continue;
        const th = explainPly(plies, i, names, n).think;
        if (!th) continue;
        const e = m.get(th.id) ?? { id: th.id, title: th.title, at: [] };
        e.at.push(i);
        m.set(th.id, e);
      }
      if (i < plies.length) t = window.setTimeout(step, 0);
      else setThemes([...m.values()].sort((a, b) => b.at.length - a.at.length));
    };
    t = window.setTimeout(step, 60);
    return () => clearTimeout(t);
  }, [g, plies, n]);
  if (!themes || !themes.length) return null;
  return (
    <div className="card cz-themes">
      <h3>Ideas de Carlsen en esta partida</h3>
      <p className="faint small">Toca una idea para ir a la siguiente jugada donde aparece.</p>
      <ul>
        {themes.map((t) => {
          const nextAt = t.at.find((i) => i + 1 > view) ?? t.at[0];
          return (
            <li key={t.id}>
              <button className="btn sm" onClick={() => onGo(nextAt + 1)}>
                <Lightbulb size={14} aria-hidden />{t.title}<span className="cz-count">{t.at.length}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Los momentos clave de una partida: los (hasta 6) errores de más de un peón, en orden. */
const keyPlies = (plies: CPly[]) => plies.filter((p) => p.loss >= 100).sort((a, b) => b.loss - a.loss).slice(0, 6).sort((a, b) => a.ply - b.ply);
const pawns = (cp: number) => (cp / 100).toFixed(1).replace('.', ',');

function Summary({ g, plies, onGo }: { g: CGame; plies: CPly[]; onGo: (v: number) => void }) {
  const n = useProgress().settings.notation;
  const mine = plies.filter((p) => p.carlsen), theirs = plies.filter((p) => !p.carlsen);
  const key = keyPlies(plies);
  const opp = surname(opponentOf(g));
  return (
    <div className="card cz-sum">
      <h3>Resumen de la partida</h3>
      <div className="cz-accs">
        <div><span className="stat-label">Precisión de Carlsen</span><b>{Math.round(accuracy(mine))}%</b></div>
        <div><span className="stat-label">Precisión de {opp}</span><b>{Math.round(accuracy(theirs))}%</b></div>
      </div>
      <table className="cz-kinds">
        <thead><tr><th scope="col">Jugadas</th><th scope="col">Carlsen</th><th scope="col">{opp}</th></tr></thead>
        <tbody>
          {KINDS.map((k) => (
            <tr key={k.id}>
              <th scope="row"><span className={`rv-ico ${k.tone}`} aria-hidden>{k.ico}</span>{k.label}</th>
              <td>{mine.filter((p) => k.test(judged(p))).length}</td>
              <td>{theirs.filter((p) => k.test(judged(p))).length}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Momentos clave</h3>
      {key.length === 0 ? <p className="faint small">Ningún error de más de un peón en toda la partida.</p> : (
        <ul className="cz-keys">
          {key.map((p) => (
            <li key={p.ply}>
              <button className="btn ghost sm" onClick={() => onGo(p.ply + 1)}>{moveNo(p)} {formatSan(p.san, n)}</button>
              <span className="small muted">{p.carlsen ? 'Carlsen' : opp} pierde {(p.loss / 100).toFixed(1).replace('.', ',')}; la mejor era {formatSan(p.best ?? '', n)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Adivina la jugada

interface Verdict { same: boolean; pts: number; uci: string; san: string; text: string; badge: Badge['kind'] }
const GUESS_KEY = 'cm-carlsen-guess';
function saveBest(id: number, pts: number, max: number) {
  try {
    const all = JSON.parse(localStorage.getItem(GUESS_KEY) ?? '{}') as Record<string, [number, number]>;
    const prev = all[id];
    if (!prev || pts / max > prev[0] / prev[1]) { all[id] = [pts, max]; localStorage.setItem(GUESS_KEY, JSON.stringify(all)); }
  } catch { /* sin almacenamiento */ }
}
export function bestGuess(id: number): [number, number] | undefined {
  try { return (JSON.parse(localStorage.getItem(GUESS_KEY) ?? '{}') as Record<string, [number, number]>)[id]; } catch { return undefined; }
}

function Guess({ g, m, start }: { g: CGame; m: CMoves; start: number }) {
  const n = useProgress().settings.notation;
  const plies = useMemo(() => reviewGame(g, m), [g, m]);
  const turns = useMemo(() => plies.filter((p) => p.carlsen).map((p) => p.ply), [plies]);
  const first = turns.find((t) => t >= start) ?? turns[0];
  const [k, setK] = useState<number | undefined>(first);
  const [v, setV] = useState<Verdict | null>(null);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState(false);
  const [score, setScore] = useState({ pts: 0, max: 0, same: 0, n: 0 });
  const done = k === undefined;
  useEffect(() => { if (done && score.n) saveBest(g.id, score.pts, score.max); }, [done, score, g.id]);
  const prev = useMemo(() => bestGuess(g.id), [g.id, done]);
  const p = k !== undefined ? plies[k] : undefined;
  const opp = surname(opponentOf(g));

  async function onMove(mv: { from: string; to: string; promotion?: string; san: string }) {
    if (!p || v || busy) return false;
    const uci = mv.from + mv.to + (mv.promotion ?? '');
    let verdict: Verdict;
    if (uci === p.uci) {
      verdict = { same: true, pts: hint ? 2 : 3, uci, san: mv.san, text: `¡La misma jugada que Carlsen! (${formatSan(p.san, n)})`, badge: 'ok' };
    } else {
      setBusy(true);
      let cls: string = '';
      try { cls = (await judgeMove(p.fenBefore, uci, 12)).cls; } catch { cls = ''; }
      setBusy(false);
      const pts = cls === 'excelente' || cls === 'buena' ? 2 : cls === 'razonable' ? 1 : 0;
      const word = cls === 'excelente' || cls === 'buena' ? 'Tu jugada también es buena' : cls === 'razonable' ? 'Tu jugada es razonable' : cls ? 'Tu jugada pierde ventaja' : 'No pude evaluar tu jugada';
      verdict = { same: false, pts, uci, san: mv.san, text: `${word} (${formatSan(mv.san, n)}). Carlsen jugó ${formatSan(p.san, n)}.`, badge: pts >= 2 ? 'good' : pts === 1 ? 'fine' : 'no' };
    }
    setV(verdict);
    setScore((s) => ({ pts: s.pts + verdict.pts, max: s.max + 3, same: s.same + (verdict.same ? 1 : 0), n: s.n + 1 }));
    return false;
  }
  function reveal() {
    if (!p || v) return;
    setV({ same: false, pts: 0, uci: '', san: '', text: `Carlsen jugó ${formatSan(p.san, n)}.`, badge: 'no' });
    setScore((s) => ({ ...s, max: s.max + 3, n: s.n + 1 }));
  }
  function next() {
    setV(null); setHint(false);
    setK(turns.find((t) => k !== undefined && t > k));
  }

  if (done || !p) {
    return (
      <div className="card cz-done">
        <h2>Fin de la partida</h2>
        {score.n > 0 ? <p>Coincidiste con Carlsen en <b>{score.same} de {score.n}</b> jugadas y sumaste <b>{score.pts} de {score.max}</b> puntos.</p> : <p>No quedan jugadas de Carlsen desde esa posición.</p>}
        {prev && <p className="faint small">Tu mejor resultado en esta partida: {prev[0]} de {prev[1]} puntos (guardado solo en este navegador).</p>}
        <div className="row"><Link className="btn primary" to={`/carlsen/partida/${g.id}/0`}>Ver la partida con explicaciones</Link><Link className="btn" to="/carlsen">Elegir otra</Link></div>
      </div>
    );
  }
  const shownFen = v ? p.fenAfter : p.fenBefore;
  const last = v ? { from: p.from, to: p.to } : k! > 0 ? { from: plies[k! - 1].from, to: plies[k! - 1].to } : null;
  const arrows: Arrow[] = v && !v.same && v.uci ? [{ from: v.uci.slice(0, 2) as Arrow['from'], to: v.uci.slice(2, 4) as Arrow['to'], kind: v.pts >= 2 ? 'good' : v.pts === 1 ? 'alt' : 'bad' }] : [];
  const badges: Badge[] = v ? [{ square: (v.same || !v.uci ? p.to : v.uci.slice(2, 4)) as Badge['square'], kind: v.badge }] : [];
  const marks: Mark[] = hint && !v ? [{ square: p.from as Mark['square'], kind: 'focus' as Mark['kind'] }] : [];
  const left = turns.filter((t) => t >= k!).length;
  const ex = v ? explainPly(plies, k!, { carlsen: 'Carlsen', opp }, n) : undefined;
  return (
    <div className="play-area cz-play">
      <div>
        <Board fen={shownFen} orientation={g.carlsen} movable={v || busy ? 'none' : g.carlsen} onMove={(mv) => { void onMove(mv); return false; }} lastMove={last as never} arrows={arrows} badges={badges} marks={marks} ariaLabel="Tablero: juega la jugada que crees que hizo Carlsen" />
      </div>
      <div className="side-panel">
        <div className="card cz-guess">
          <div className="row between"><b>Adivina sus jugadas</b><span className="chip accent">{score.pts} / {score.max} puntos</span></div>
          <p className="small muted">Jugada {Math.floor(p.ply / 2) + 1} · quedan {plural(left, 'jugada')} de Carlsen. Coincidir vale 3 puntos (2 con pista); otra jugada buena según el motor, 2; una razonable, 1.</p>
          {k! > 0 && !v && <p>{opp} acaba de jugar <b>{formatSan(plies[k! - 1].san, n)}</b>. Juegan las {p.color === 'w' ? 'blancas' : 'negras'}: ¿qué jugó Carlsen?</p>}
          {busy && <p className="faint" role="status">El motor revisa tu jugada…</p>}
          {v && (
            <div className={`outcome ${v.same ? 'ok' : v.pts >= 2 ? 'ok' : 'ko'}`} role="status">
              <span className="oc-ico" aria-hidden>{v.same || v.pts >= 2 ? <Check size={20} strokeWidth={3} /> : <X size={20} strokeWidth={3} />}</span>
              <span className="oc-t">{v.text}</span>
              <span className="oc-xp">+{v.pts}</span>
            </div>
          )}
          {ex?.think && v && <div className="cz-think"><Lightbulb size={18} aria-hidden /><div><b>Cómo pensarlo: {ex.think.title}</b><p>{ex.think.text}</p></div></div>}
          {ex && v && <p className="small muted">Sobre {formatSan(p.san, n)} de Carlsen: {ex.engine.charAt(0).toLowerCase() + ex.engine.slice(1)}</p>}
          <div className="row">
            {!v ? <>
              <button className="btn" disabled={hint || busy} onClick={() => setHint(true)}>Pista: qué pieza mueve</button>
              <button className="btn ghost" disabled={busy} onClick={reveal}>Ver la jugada</button>
            </> : <button className="btn primary" onClick={next}>{left > 1 ? 'Siguiente jugada' : 'Terminar'}</button>}
          </div>
        </div>
        <div className="card"><h3 className="small">Jugadas hasta aquí</h3><SoFar sans={m.sans.slice(0, v ? k! + 1 : k!)} /></div>
      </div>
    </div>
  );
}

/** Las jugadas ya hechas, en una línea que se desplaza hasta la última. */
function SoFar({ sans }: { sans: string[] }) {
  const n = useProgress().settings.notation;
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [sans.length]);
  if (!sans.length) return <p className="faint small">Aún no hay jugadas.</p>;
  return (
    <p className="cz-sofar" ref={ref}>
      {sans.map((s, i) => <span key={i}>{i % 2 === 0 ? `${i / 2 + 1}. ` : ''}{i === sans.length - 1 ? <b>{formatSan(s, n)}</b> : formatSan(s, n)} </span>)}
    </p>
  );
}
