import { plural } from '../ui/text';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import Board, { type Arrow, type Mark } from '../board/Board';
import { LEVELS, chooseMove, evalWhite } from '../engine';
import { PERSONAS, STYLE_INFO, personaOf, pieceValue, rivalLine, type Persona, type RivalEvent } from '../engine/personas';
import { MeAvatar, RivalAvatar } from '../components/RivalAvatar';
import { judgeStudentMove, type MoveVerdict } from '../tutor/coach';
import { START_FEN, isLegalFen, formatSan, type Color, type Square } from '../chess/util';
import { CoachBubble } from '../components/Coach';
import RoutinePanel from '../components/RoutinePanel';
import Companion, { type Judged } from '../components/Companion';
import { update, useProgress, useSettings, type SavedGame, type TimeControl } from '../progress/store';
import { addError, addXp, refreshAchievements } from '../progress/learning';
import { navigate } from '../router';
import { computeRating, countsForRating } from '../progress/rating';
import MoveList from '../components/MoveList';
import { TIME_CONTROLS, formatClock, material, parseTc } from '../chess/clock';
import { replay, resumable } from '../chess/replay';
import { moveFeedback, sfx, buzz } from '../ui/feedback';
import { useMedia, PHONE, TOUCH } from '../ui/useMedia';

type Mode = 'guiado' | 'semiguiado' | 'independiente';
const MODE_INFO: Record<Mode, { title: string; short: string; desc: string }> = {
  guiado: { title: 'Partida guiada', short: 'Guiada', desc: 'El profesor te acompaña antes y después de cada jugada: rutina mental, valoración de tu jugada y posibilidad de repetirla.' },
  semiguiado: { title: 'Partida semiguiada', short: 'Semiguiada', desc: 'El profesor solo interviene si cometes un error importante o si le pides ayuda.' },
  independiente: { title: 'Partida independiente', short: 'Independiente', desc: 'Juegas sin ayuda. Al terminar recibes un análisis completo de la partida.' },
};
const isMode = (m: string): m is Mode => m in MODE_INFO;

interface Game { id: string; startFen: string; sans: string[]; me: Color; level: number; mode: Mode; tc: string; over: string | null; result: string }
interface ClockState { w: number; b: number; running: Color | null; since: number | null; ply: number }

function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

export default function PlayPage({ initialMode }: { initialMode: string }) {
  const [game, setGame] = useState<{ g: Game; clock: { w: number; b: number } | null } | null>(null);
  const mode0: Mode = isMode(initialMode) ? initialMode : 'semiguiado';
  useEffect(() => { setGame(null); }, [initialMode]);
  if (!game) return <Setup mode0={mode0} onStart={(g, clock = null) => setGame({ g, clock })} />;
  return <GameView key={game.g.id} initial={game.g} initialClock={game.clock} onNew={() => setGame(null)} />;
}

function Setup({ mode0, onStart }: { mode0: Mode; onStart: (g: Game, clock?: { w: number; b: number } | null) => void }) {
  const p = useProgress();
  const s = p.settings;
  const [mode, setMode] = useState<Mode>(mode0);
  const [color, setColor] = useState<'w' | 'b' | 'r'>(s.defaultColor);
  const [level, setLevel] = useState(s.defaultLevel);
  const [tc, setTc] = useState<TimeControl>(s.clock);
  const [fen, setFen] = useState('');
  const [more, setMore] = useState(false);
  useEffect(() => setMode(mode0), [mode0]);
  const fenOk = !fen.trim() || isLegalFen(fen.trim());
  const cur = p.current;
  const curSans = cur && isMode(cur.mode) ? resumable(cur) : null;
  const curOk = !!curSans;

  function start() {
    const me: Color = color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
    // lo elegido queda como valor por defecto de la próxima partida
    update((d) => { d.settings.defaultColor = color; d.settings.defaultLevel = level; d.settings.clock = tc; });
    onStart({ id: newId(), startFen: fen.trim() || START_FEN, sans: [], me, level, mode, tc, over: null, result: '*' });
  }

  return (
    <div className="setup">
      <div className="page-head"><h1>{MODE_INFO[mode].title}</h1><p>{MODE_INFO[mode].desc}</p></div>
      {cur && curOk && (
        <div className="card resume-card">
          <div style={{ flex: 1 }}>
            <strong>Tienes una partida a medias</strong>
            <div className="faint small">{MODE_INFO[cur.mode as Mode].short} · con {cur.me === 'w' ? 'blancas' : 'negras'} · contra {personaOf(cur.level).name} (nivel {cur.level}) · {plural(Math.ceil(curSans!.length / 2), 'jugada')}{cur.tc ? ` · reloj ${cur.tc}` : ''}</div>
          </div>
          <div className="row">
            <button className="btn primary" onClick={() => onStart({ id: cur.id, startFen: cur.startFen, sans: curSans!, me: cur.me, level: cur.level, mode: cur.mode as Mode, tc: cur.tc, over: null, result: '*' }, cur.clock)}>Continuar</button>
            <button className="btn ghost" onClick={() => update((d) => { d.current = null; })}>Descartar</button>
          </div>
        </div>
      )}
      <div className="setup-grid">
      <div className="card stack setup-form">
        <div><div className="field-label">Modalidad</div>
          <div className="toggle">{(Object.keys(MODE_INFO) as Mode[]).map((m) => <button key={m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{MODE_INFO[m].short}</button>)}</div>
        </div>
        <div><div className="field-label">Tu color</div>
          <div className="toggle">{([['w', 'Blancas'], ['b', 'Negras'], ['r', 'Al azar']] as const).map(([c, l]) => <button key={c} className={color === c ? 'on' : ''} onClick={() => setColor(c)}>{l}</button>)}</div>
        </div>
        <div>
          <div className="field-label">Rival</div>
          <div className="rivals" role="radiogroup" aria-label="Elige tu rival">
            {PERSONAS.map((pp) => (
              <button key={pp.level} role="radio" aria-checked={level === pp.level} className={`rival ${level === pp.level ? 'on' : ''}`} onClick={() => setLevel(pp.level)} title={`${pp.name} · nivel ${pp.level}`} aria-label={`${pp.name}, nivel ${pp.level}, ${STYLE_INFO[pp.style].label.toLowerCase()}`}>
                <RivalAvatar persona={pp} size={42} />
                <span className="rv-lv">{pp.level}</span>
              </button>
            ))}
          </div>
          <RivalCard persona={personaOf(level)} />
        </div>
        <div>
          <div className="field-label">Reloj</div>
          <div className="toggle">{TIME_CONTROLS.map((t) => <button key={t.id} className={tc === t.id ? 'on' : ''} onClick={() => setTc(t.id)} title={t.desc}>{t.label}</button>)}</div>
          <div className="faint small" style={{ marginTop: 4 }}>{TIME_CONTROLS.find((t) => t.id === tc)?.desc}{tc && ' El reloj se detiene mientras el profesor revisa tu jugada y si sales de la app.'}</div>
        </div>
        {more ? (
          <div>
            <div className="field-label">Posición inicial (opcional, en FEN)</div>
            <input type="text" value={fen} onChange={(e) => setFen(e.target.value)} placeholder="Vacío = posición inicial normal" style={{ width: '100%' }} />
            {!fenOk && <div className="small" style={{ color: 'var(--bad)' }}>FEN no válido.</div>}
          </div>
        ) : <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => setMore(true)}>Empezar desde otra posición…</button>}
        <button className="btn primary lg" disabled={!fenOk} onClick={start}>{cur && curOk ? 'Empezar una partida nueva' : 'Empezar partida'}</button>
      </div>
      <div className="setup-board" aria-hidden>
        <Board fen={fenOk && fen.trim() ? fen.trim() : START_FEN} orientation={color === 'b' ? 'b' : 'w'} movable="none" />
        <p className="faint small">{color === 'r' ? 'El color se sortea al empezar.' : `Juegas con ${color === 'w' ? 'blancas: empiezas tú' : 'negras: empieza el rival'}.`}</p>
      </div>
      </div>
      <p className="faint small" style={{ marginTop: 10 }}>Para probar posiciones, retroceder y comparar variantes usa el <a href="#/laboratorio">laboratorio</a>. Para objetivos concretos (desarrollar, ganar material, dar mate) ve a <a href="#/desafios">desafíos</a>.</p>
    </div>
  );
}

function GameView({ initial, initialClock, onNew }: { initial: Game; initialClock: { w: number; b: number } | null; onNew: () => void }) {
  const settings = useSettings();
  const n = settings.notation;
  const phone = useMedia(PHONE);
  const touch = useMedia(TOUCH);
  const [g, setG] = useState(initial);
  const [thinking, setThinking] = useState(false);
  const [verdict, setVerdict] = useState<MoveVerdict | null>(null);
  const [pending, setPending] = useState<{ before: string[]; san: string } | null>(null);
  const [preview, setPreview] = useState<{ from: Square; to: Square; promotion?: string; san: string } | null>(null);
  const [vis, setVis] = useState<{ marks?: Mark[]; arrows?: Arrow[] }>({});
  const [flip, setFlip] = useState(false);
  const [view, setView] = useState<number | null>(null); // jugada que se está revisando (null = actual)
  const [ev, setEv] = useState<number | null>(null);
  const [judged, setJudged] = useState<Judged | null>(null);
  const [sureResign, setSureResign] = useState(false);
  const [hidden, setHidden] = useState(typeof document !== 'undefined' && document.visibilityState === 'hidden');
  const savedRef = useRef(false);
  const moveLock = useRef<string | null>(null);

  const tc = useMemo(() => parseTc(g.tc), [g.tc]);
  const allGames = useProgress().games;
  const rating = useMemo(() => computeRating(allGames), [allGames]);
  const ratedHere = rating.series.find((x) => x.gameId === g.id);
  const persona = personaOf(g.level);
  const [rivalSay, setRivalSay] = useState<string | null>(null);
  const sayTimer = useRef<number>();
  const prevLen = useRef(initial.sans.length);
  function say(ev: RivalEvent, chance = 1) {
    if (Math.random() > chance) return;
    const line = rivalLine(persona, ev);
    if (!line) return;
    setRivalSay(line);
    clearTimeout(sayTimer.current);
    sayTimer.current = window.setTimeout(() => setRivalSay(null), 4500);
  }
  useEffect(() => { if (initial.sans.length === 0) say('hello'); return () => clearTimeout(sayTimer.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const n = g.sans.length;
    const grew = n > prevLen.current;
    prevLen.current = n;
    if (!grew || g.over) return;
    try {
      const c = new Chess(g.startFen);
      for (const s of g.sans.slice(0, -1)) c.move(s);
      const m = c.move(g.sans[n - 1]);
      const big = m.captured ? pieceValue(m.captured) >= 3 : false;
      if (m.color !== g.me) { if (big) say('capture', 0.8); else if (c.inCheck()) say('check', 0.5); }
      else if (big) say('lostPiece', 0.6);
    } catch { /* partida dañada: sin comentario */ }
  }, [g.sans.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!g.over) return;
    const myWin = (g.result === '1-0' && g.me === 'w') || (g.result === '0-1' && g.me === 'b');
    say(g.result === '1/2-1/2' ? 'draw' : myWin ? 'lose' : 'win');
  }, [g.over]); // eslint-disable-line react-hooks/exhaustive-deps
  const [clock, setClock] = useState<ClockState | null>(() => {
    if (!tc) return null;
    const c = initialClock ?? { w: tc.base, b: tc.base };
    return { ...c, running: null, since: null, ply: initial.sans.length };
  });

  const chess = useMemo(() => replay(g.startFen, g.sans).chess, [g.startFen, g.sans]);
  const fen = chess.fen();
  const turn = chess.turn();
  const myTurn = turn === g.me && !g.over && !pending && !thinking;
  const viewFen = useMemo(() => (view === null ? fen : replay(g.startFen, g.sans.slice(0, view)).chess.fen()), [view, fen, g]);
  const hist = chess.history({ verbose: true });
  const last = hist.length ? hist[hist.length - 1] : null;
  const prevFen = last ? last.before : null;
  const previewFen = useMemo(() => { if (!preview) return null; const c = new Chess(fen); c.move({ from: preview.from, to: preview.to, promotion: preview.promotion }); return c.fen(); }, [preview, fen]);

  useEffect(() => {
    const fn = () => setHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', fn);
    return () => document.removeEventListener('visibilitychange', fn);
  }, []);

  // ---- Reloj: se carga el tiempo al bando que movía, se suma el incremento y arranca el otro
  const paused = !!g.over || !!pending || hidden;
  useEffect(() => {
    if (!tc) return;
    setClock((prev) => {
      if (!prev) return prev;
      const now = Date.now();
      const c = { ...prev };
      if (c.running && c.since !== null) c[c.running] -= now - c.since;
      if (c.running && c.running !== turn && g.sans.length > c.ply) c[c.running] += tc.inc;
      c.ply = g.sans.length;
      c.running = paused ? null : turn;
      c.since = paused ? null : now;
      return c;
    });
  }, [turn, paused, g.sans.length, tc]);

  useEffect(() => {
    if (!clock?.running || clock.since === null || g.over) return;
    const side = clock.running;
    const left = clock[side] - (Date.now() - clock.since);
    const t = setTimeout(() => {
      setG((x) => (x.over ? x : { ...x, over: 'tiempo', result: side === 'w' ? '0-1' : '1-0' }));
    }, Math.max(0, left));
    return () => clearTimeout(t);
  }, [clock, g.over]);

  const committed = (c: ClockState | null) => c && ({
    w: Math.round(c.running === 'w' && c.since ? c.w - (Date.now() - c.since) : c.w),
    b: Math.round(c.running === 'b' && c.since ? c.b - (Date.now() - c.since) : c.b),
  });

  // ---- Partida en curso: se guarda para continuarla tras recargar o en otro dispositivo
  const clockRef = useRef(clock);
  clockRef.current = clock;
  useEffect(() => {
    if (g.over) { update((d) => { if (d.current?.id === g.id) d.current = null; }); return; }
    if (!g.sans.length) return;
    const saved: SavedGame = { id: g.id, startFen: g.startFen, sans: g.sans, me: g.me, level: g.level, mode: g.mode, tc: g.tc, clock: committed(clock), savedAt: new Date().toISOString() };
    update((d) => { d.current = saved; });
    // el reloj cambia de estado solo al cambiar de turno o al pausarse: se guarda con él
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.sans, g.over, clock]);
  const overRef = useRef(g.over);
  overRef.current = g.over;
  useEffect(() => {
    // al cerrar, recargar o cambiar de app se guarda el tiempo que lleva pensando el bando que mueve
    const fn = () => {
      if (overRef.current || !clockRef.current) return;
      update((d) => { if (d.current?.id === g.id) d.current.clock = committed(clockRef.current); });
    };
    window.addEventListener('pagehide', fn);
    if (hidden) fn();
    return () => window.removeEventListener('pagehide', fn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.id, hidden]);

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
    setPreview(null);
    const c = new Chess(g.startFen);
    if (g.startFen !== START_FEN) { c.setHeader('SetUp', '1'); c.setHeader('FEN', g.startFen); }
    for (const s of g.sans) c.move(s);
    const rivalName = `${personaOf(g.level).name} (computadora, nivel ${g.level})`;
    c.setHeader('White', g.me === 'w' ? (settings.name || 'Alumno') : rivalName);
    c.setHeader('Black', g.me === 'b' ? (settings.name || 'Alumno') : rivalName);
    c.setHeader('Result', g.result);
    if (tc) c.setHeader('TimeControl', `${tc.base / 1000}+${tc.inc / 1000}`);
    update((p) => {
      p.games.unshift({ id: g.id, date: new Date().toISOString(), pgn: c.pgn(), startFen: g.startFen, sans: g.sans, playerColor: g.me, mode: g.mode, level: g.level, result: g.result, reason: g.over! });
      if (p.games.length > 200) p.games = p.games.slice(0, 200);
    });
    const won = (g.result === '1-0' && g.me === 'w') || (g.result === '0-1' && g.me === 'b');
    if (won) sfx('end'); else if (g.over === 'tiempo' || g.over === 'abandono') sfx('bad');
    addXp(won ? 40 : 20);
    refreshAchievements();
  }, [g]);

  // Turno de la computadora
  useEffect(() => {
    if (g.over || turn === g.me || pending) return;
    let alive = true;
    setThinking(true);
    const t0 = Date.now();
    chooseMove(fen, g.level, Math.random, personaOf(g.level).style).then((uci) => {
      const wait = Math.max(0, 450 - (Date.now() - t0));
      setTimeout(() => {
        if (!alive) return;
        const c = new Chess(fen);
        const plyNow = g.sans.length;
        const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
        setG((x) => (x.over || x.sans.length !== plyNow ? x : { ...x, sans: [...x.sans, m.san] }));
        moveFeedback(m.san, false);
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

  const needConfirm = settings.confirmMove === 'siempre' || (settings.confirmMove === 'celular' && touch);
  function onBoardMove(m: { from: Square; to: Square; promotion?: string; san: string }) {
    if (needConfirm) { setPreview(m); return; }
    onMove(m);
  }

  async function onMove(m: { from: Square; to: Square; promotion?: string; san: string }) {
    if (!myTurn || view !== null) return false;
    // un doble toque no debe jugar dos veces la misma jugada
    if (moveLock.current === `${fen}|${g.sans.length}`) return false;
    moveLock.current = `${fen}|${g.sans.length}`;
    setPreview(null);
    const before = g.sans;
    const fenBefore = fen;
    setG((x) => (x.over || x.sans.length !== before.length ? x : { ...x, sans: [...x.sans, m.san] }));
    setVis({});
    if (g.mode === 'independiente') return;
    setPending({ before, san: m.san });
    const v = await judgeStudentMove(fenBefore, m.from + m.to + (m.promotion ?? ''), n, before.length);
    setJudged({ ply: before.length, san: m.san, fenBefore, verdict: v });
    const serious = v.cls === 'error' || v.cls === 'error grave';
    if (!v.acceptable) {
      addError({ fen: fenBefore, played: m.san, best: v.best?.san[0], concept: v.conceptGuess || 'pensar-candidatas', note: v.text, source: 'partida', lossCp: v.lossCp });
      if (serious) buzz([40, 60, 40]);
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
    moveLock.current = null;
    setG((x) => ({ ...x, sans: pending.before }));
    setPending(null);
    setVerdict({ ...verdict!, text: 'Jugada deshecha. Recorre la rutina y busca una alternativa mejor.', tone: 'question' });
    setVis({});
  }
  function keep() { setPending(null); setVerdict(null); setVis({}); }
  function takeback() {
    if (g.mode === 'independiente' || thinking) return;
    const k = turn === g.me ? 2 : 1;
    moveLock.current = null;
    setPreview(null);
    setG((x) => ({ ...x, sans: x.sans.slice(0, Math.max(0, x.sans.length - k)), over: null, result: '*' }));
    setVerdict(null); setPending(null); setVis({});
  }
  /** Jugada dictada a la asistente: ya validada como única jugada legal. */
  function voiceMove(san: string): boolean {
    if (!myTurn || view !== null) return false;
    const mv = new Chess(fen).moves({ verbose: true }).find((x) => x.san === san);
    if (!mv) return false;
    moveFeedback(mv.san, true);
    onMove({ from: mv.from as Square, to: mv.to as Square, promotion: mv.promotion, san: mv.san });
    return true;
  }
  function resign() {
    if (!sureResign) { setSureResign(true); setTimeout(() => setSureResign(false), 3500); return; }
    setG((x) => ({ ...x, over: 'abandono', result: x.me === 'w' ? '0-1' : '1-0' }));
  }

  const orientation: Color = flip ? (g.me === 'w' ? 'b' : 'w') : g.me;
  const evalPct = ev === null ? 50 : 50 + 50 * (2 / (1 + Math.exp(-ev / 250)) - 1);
  const won = (g.result === '1-0' && g.me === 'w') || (g.result === '0-1' && g.me === 'b');
  const mat = material(viewFen);
  const opp: Color = g.me === 'w' ? 'b' : 'w';
  const top: Color = orientation === 'w' ? 'b' : 'w';
  const bottom: Color = orientation;
  const bar = (c: Color) => (
    <PlayerBar
      color={c}
      label={c === g.me ? (settings.name || 'Tú') : persona.name}
      sub={c === g.me ? (g.mode === 'independiente' ? `Puntuación ${rating.rating}${rating.provisional ? ' (provisional)' : ''}` : undefined) : `${LEVELS[g.level - 1].elo} · ${STYLE_INFO[persona.style].label.toLowerCase()}`}
      avatar={c === g.me ? <MeAvatar name={settings.name} size={34} /> : <RivalAvatar persona={persona} size={34} />}
      say={c === g.me ? null : rivalSay}
      captured={c === 'w' ? mat.byWhite : mat.byBlack}
      adv={c === 'w' ? mat.diff : -mat.diff}
      clock={clock}
      thinking={c === opp && thinking}
      warn={c === g.me}
    />
  );
  const showBubble = verdict && (!phone || !verdict.acceptable || settings.talk === 'poco');
  const boardFen = previewFen ?? viewFen;
  const status = g.over ? null : preview ? null
    : thinking ? 'El rival está pensando…' : pending ? 'El profesor revisa tu jugada…' : myTurn ? (chess.inCheck() ? '¡Jaque! Atiende a tu rey.' : 'Tu turno') : '';

  return (
    <div className="play-page">
      <div className="play-head">
        <h2>{MODE_INFO[g.mode].title}</h2>
        <span className="faint small">{g.me === 'w' ? 'Blancas' : 'Negras'} · contra {persona.name} (nivel {g.level}){g.tc ? ` · ${g.tc}` : ''}</span>
      </div>
      <div className="play-area">
        <div className="play-board">
          {ev !== null && phone && <div className="eval-bar h" title={`Evaluación: ${(ev / 100).toFixed(1)}`}><div style={{ width: `${orientation === 'w' ? evalPct : 100 - evalPct}%` }} /></div>}
          {bar(top)}
          <div className="row" style={{ alignItems: 'stretch', flexWrap: 'nowrap', gap: 8 }}>
            {ev !== null && !phone && <div className="eval-bar" title={`Evaluación: ${(ev / 100).toFixed(1)}`} style={{ transform: orientation === 'b' ? 'rotate(180deg)' : undefined }}><div style={{ height: `${evalPct}%` }} /></div>}
            <div style={{ flex: 1, minWidth: 0 }}>
              <Board fen={boardFen} orientation={orientation} movable={myTurn && view === null && !preview ? g.me : 'none'} onMove={(m) => { onBoardMove(m); }}
                lastMove={preview ? { from: preview.from, to: preview.to } : view === null && last ? { from: last.from, to: last.to } : null} marks={preview ? [] : vis.marks} arrows={preview ? [] : vis.arrows} drawable />
            </div>
          </div>
          {bar(bottom)}
          {preview && (
            <div className="confirm-bar" role="group" aria-label="Confirmar jugada">
              <span>¿Jugar <strong>{formatSan(preview.san, n)}</strong>?</span>
              <button className="btn primary" onClick={() => onMove(preview)}>Confirmar</button>
              <button className="btn" onClick={() => setPreview(null)}>Cancelar</button>
            </div>
          )}
          <div className="play-tools">
            <button className="btn sm" onClick={() => setFlip(!flip)} title="Girar el tablero"><Ico d="M7 4v13M7 17l-3-3M7 17l3-3M17 20V7M17 7l-3 3M17 7l3 3" />Girar</button>
            {g.mode !== 'independiente' && <button className="btn sm" onClick={takeback} disabled={!g.sans.length || thinking || !!g.over}><Ico d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />Deshacer</button>}
            {!g.over && <button className={`btn sm ${sureResign ? 'danger-solid' : 'danger'}`} onClick={resign}><Ico d="M5 21V4M5 4h11l-2 4 2 4H5" />{sureResign ? '¿Seguro?' : 'Abandonar'}</button>}
            <button className="btn sm" onClick={onNew}><Ico d="M12 5v14M5 12h14" />Nueva</button>
          </div>
          {phone && g.sans.length > 0 && <MoveList compact startFen={g.startFen} sans={g.sans} current={view ?? g.sans.length} onSelect={(i) => setView(i === g.sans.length ? null : i)} notation={n} />}
        </div>
        <div className="side-panel">
          {g.over && (
            <div className="card" style={{ borderColor: won ? 'var(--good)' : 'var(--line)' }}>
              <h3>{won ? '¡Has ganado!' : g.result === '1/2-1/2' ? 'Tablas' : 'Has perdido'} · {g.result}</h3>
              <p className="muted">Motivo: {g.over}. {won ? 'Ahora analiza la partida: incluso en las victorias hay lecciones.' : 'Lo importante es entender qué pasó. El análisis convierte tus errores en ejercicios.'}</p>
              {ratedHere && <p className="rating-change">Puntuación estimada: <b>{ratedHere.rating}</b> <span className={ratedHere.delta >= 0 ? 'up' : 'down'}>{ratedHere.delta >= 0 ? '+' : '−'}{Math.abs(ratedHere.delta)}</span></p>}
              {!ratedHere && g.mode !== 'independiente' && countsForRating({ ...g, mode: 'independiente', startFen: g.startFen, sans: g.sans, playerColor: g.me, date: '', pgn: '', reason: '' }) && <p className="faint small">Las partidas con ayuda no cambian tu puntuación estimada; juega «Contra la computadora» para medirla.</p>}
              <div className="row"><button className="btn primary" onClick={() => navigate(`/analisis/${g.id}`)}>Analizar la partida</button><button className="btn" onClick={onNew}>Otra partida</button></div>
            </div>
          )}
          {(status || view !== null) && (
            <div className="card flat row between small play-status">
              <span>{status}</span>
              {view !== null && <button className="btn sm" onClick={() => setView(null)}>Volver a la posición actual</button>}
            </div>
          )}
          <Companion compact={phone} startFen={g.startFen} sans={g.sans} me={g.me} mode={g.mode} canMove={myTurn && view === null} over={g.over} result={g.result} judged={judged} onVoiceMove={voiceMove} onShow={setVis} />
          {showBubble && verdict && (
            <div className="stack">
              <CoachBubble msg={verdict} />
              {pending && !verdict.acceptable && (
                <div className="row"><button className="btn primary" onClick={retry}>Intentar otra jugada</button><button className="btn ghost" onClick={keep}>Mantener mi jugada</button></div>
              )}
            </div>
          )}
          {!showBubble && pending && verdict && !verdict.acceptable && (
            <div className="row"><button className="btn primary" onClick={retry}>Intentar otra jugada</button><button className="btn ghost" onClick={keep}>Mantener mi jugada</button></div>
          )}
          {g.mode === 'guiado' && myTurn && (phone
            ? <details className="card fold"><summary>Rutina para pensar tu jugada</summary><RoutinePanel fen={fen} me={g.me} prevFen={prevFen} lastSan={last?.san ?? null} onShow={setVis} /></details>
            : <RoutinePanel fen={fen} me={g.me} prevFen={prevFen} lastSan={last?.san ?? null} onShow={setVis} />)}
          {!phone && <div className="card"><MoveList startFen={g.startFen} sans={g.sans} current={view ?? g.sans.length} onSelect={(i) => setView(i === g.sans.length ? null : i)} notation={n} /></div>}
          {g.mode === 'independiente' && !g.over && <p className="faint small">Modo independiente: sin ayudas. Al terminar podrás analizar cada jugada. {touch ? '' : 'Puedes dibujar flechas con clic derecho para pensar.'}</p>}
        </div>
      </div>
    </div>
  );
}

function RivalCard({ persona }: { persona: Persona }) {
  const lv = LEVELS[persona.level - 1];
  return (
    <div className="rival-card">
      <RivalAvatar persona={persona} size={56} />
      <div>
        <div><strong>{persona.name}</strong> <span className="faint">· nivel {persona.level} · {lv.elo}</span></div>
        <span className="chip">{STYLE_INFO[persona.style].label}</span>
        <p className="muted small">{persona.bio} {STYLE_INFO[persona.style].desc}</p>
      </div>
    </div>
  );
}

function Ico({ d }: { d: string }) {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
}

function PlayerBar({ color, label, sub, captured, adv, clock, thinking, warn, avatar, say }: {
  color: Color; label: string; sub?: string; captured: string[]; adv: number; clock: ClockState | null; thinking: boolean; warn: boolean; avatar?: React.ReactNode; say?: string | null;
}) {
  const other = color === 'w' ? 'b' : 'w';
  return (
    <div className={`player-bar ${clock?.running === color ? 'active' : ''}`}>
      <span className="pb-av">{avatar}<span className={`pb-dot ${color}`} aria-hidden /></span>
      {say && <span className="pb-say" role="status">{say}</span>}
      <div className="pb-name">
        <strong>{label}</strong>{sub && <span className="faint"> · {sub}</span>}{thinking && <span className="faint"> · pensando…</span>}
        <div className="pb-caps" aria-label={`Piezas capturadas: ${captured.length}`}>
          {captured.map((t, i) => <img key={i} src={`pieces/${other}${t.toUpperCase()}.svg`} alt="" />)}
          {adv > 0 && <span className="faint small">+{adv}</span>}
        </div>
      </div>
      {clock && <ClockFace clock={clock} side={color} warn={warn} />}
    </div>
  );
}

/** Esfera del reloj: solo este componente se repinta con cada décima. */
function ClockFace({ clock, side, warn }: { clock: ClockState; side: Color; warn: boolean }) {
  const [, tick] = useState(0);
  const beeped = useRef(false);
  const running = clock.running === side && clock.since !== null;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => tick((x) => x + 1), 100);
    return () => clearInterval(id);
  }, [running]);
  const left = running ? clock[side] - (Date.now() - clock.since!) : clock[side];
  const low = left < 20_000;
  useEffect(() => {
    if (warn && running && left < 10_000 && left > 0 && !beeped.current) { beeped.current = true; sfx('low-time'); }
    if (left > 12_000) beeped.current = false;
  });
  return <span className={`pb-clock ${running ? 'on' : ''} ${low ? 'low' : ''}`} role="timer" aria-label={`Tiempo de ${side === 'w' ? 'blancas' : 'negras'}`}>{formatClock(left)}</span>;
}
