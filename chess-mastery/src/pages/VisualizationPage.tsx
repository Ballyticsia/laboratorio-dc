import { Check, Timer, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Move } from 'chess.js';
import Board, { type Mark } from '../board/Board';
import { recordAttempt } from '../progress/learning';
import { useProgress } from '../progress/store';
import { ALL_SQUARES, START_FEN, PIECE_NAME_ART, COLOR_ADJ, fileIndex, rankIndex, formatLine, type Color, type Square, type PieceSymbol } from '../chess/util';

type Drill = 'coordenadas' | 'caballo' | 'memoria' | 'calculo';
const DRILLS: { id: Drill; title: string; desc: string }[] = [
  { id: 'coordenadas', title: 'Coordenadas', desc: 'Encuentra casillas sin mirar las letras del borde. Base de toda la visualización.' },
  { id: 'caballo', title: 'Rutas del caballo', desc: 'Lleva el caballo de una casilla a otra con el menor número de saltos.' },
  { id: 'memoria', title: 'Memoria de posición', desc: 'Memoriza una posición, se ocultan las piezas y debes reconstruirla.' },
  { id: 'calculo', title: 'Seguir jugadas a ciegas', desc: 'Lee una secuencia de jugadas sin verlas en el tablero y di dónde termina una pieza.' },
];

const rand = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

export default function VisualizationPage() {
  const [drill, setDrill] = useState<Drill>('coordenadas');
  return (
    <div>
      <div className="page-head">
        <h1>Laboratorio de visualización</h1>
        <p>Ver la posición en la cabeza es lo que permite calcular. Estos ejercicios entrenan esa capacidad paso a paso: primero conocer el tablero, después mover piezas mentalmente y por último seguir variantes sin verlas.</p>
      </div>
      <div className="toggle" style={{ marginBottom: 16 }}>
        {DRILLS.map((d) => <button key={d.id} className={drill === d.id ? 'on' : ''} onClick={() => setDrill(d.id)}>{d.title}</button>)}
      </div>
      <p className="muted small" style={{ marginBottom: 12 }}>{DRILLS.find((d) => d.id === drill)!.desc}</p>
      {drill === 'coordenadas' && <Coordinates />}
      {drill === 'caballo' && <KnightRoute />}
      {drill === 'memoria' && <Memory />}
      {drill === 'calculo' && <BlindLine />}
    </div>
  );
}

// ---------------------------------------------------------------------------

function Coordinates() {
  const [orient, setOrient] = useState<Color>('w');
  const [running, setRunning] = useState(false);
  const [target, setTarget] = useState<Square>('e4');
  const [score, setScore] = useState({ ok: 0, bad: 0 });
  const [left, setLeft] = useState(30);
  const [flash, setFlash] = useState<Mark[]>([]);
  const p = useProgress();
  const best = p.concepts['vis-coordenadas']?.correct ?? 0;
  const timer = useRef<number>();

  useEffect(() => {
    if (!running) return;
    timer.current = window.setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(timer.current);
  }, [running]);
  useEffect(() => {
    if (running && left <= 0) {
      setRunning(false);
      const acc = score.ok / Math.max(1, score.ok + score.bad);
      recordAttempt({ concept: 'vis-coordenadas', correct: score.ok >= 10 && acc >= 0.85, hints: 0, xp: Math.min(20, score.ok) });
    }
  }, [left, running, score]);

  const start = () => { setScore({ ok: 0, bad: 0 }); setLeft(30); setTarget(rand(ALL_SQUARES)); setRunning(true); setFlash([]); };

  return (
    <div className="play-area">
      <Board fen="8/8/8/8/8/8/8/8 w - - 0 1" orientation={orient} hideCoords marks={flash}
        onSquareClick={(sq) => {
          if (!running) return;
          const ok = sq === target;
          setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), bad: s.bad + (ok ? 0 : 1) }));
          setFlash([{ square: sq, kind: ok ? 'good' : 'bad' }, ...(ok ? [] : [{ square: target, kind: 'hint' as const }])]);
          let nx = rand(ALL_SQUARES); while (nx === target) nx = rand(ALL_SQUARES);
          setTarget(nx);
        }} />
      <div className="side-panel">
        <div className="card">
          {running ? <>
            <div className="faint small">Haz clic en</div>
            <div style={{ fontSize: '3.4rem', fontWeight: 800, letterSpacing: '-.03em' }}>{target}</div>
            <div className="row between"><span className="chip"><Timer size={14} />{left} s</span><span className="small row" style={{ gap: 10 }}><span className="row" style={{ gap: 3 }}><Check size={15} className="ok" />{score.ok}</span><span className="row" style={{ gap: 3 }}><X size={15} className="ko" />{score.bad}</span></span></div>
          </> : <>
            <h3>30 segundos</h3>
            <p className="muted small">Aparece una casilla; haz clic en ella lo más rápido posible. Las coordenadas del borde están ocultas. Objetivo: 10 aciertos con un 85% de precisión.</p>
            {score.ok + score.bad > 0 && <p><strong>Resultado: {score.ok} aciertos, {score.bad} fallos.</strong> {score.ok >= 10 ? '¡Muy bien!' : 'Sigue practicando: piensa en columnas (a–h) y filas (1–8) por separado.'}</p>}
            <div className="row">
              <button className="btn primary" onClick={start}>Empezar</button>
              <div className="toggle"><button className={orient === 'w' ? 'on' : ''} onClick={() => setOrient('w')}>Lado blancas</button><button className={orient === 'b' ? 'on' : ''} onClick={() => setOrient('b')}>Lado negras</button></div>
            </div>
            <p className="faint small">Aciertos acumulados en este ejercicio: {best} sesiones superadas.</p>
          </>}
        </div>
        <div className="card small muted">
          <strong>Truco:</strong> las casillas de color oscuro son aquellas en las que la letra (a=1, b=2…) y el número suman par: a1, c3, e5… Así sabrás de qué color es una casilla sin verla.
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

const KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
function knightNeighbors(sq: Square): Square[] {
  const out: Square[] = [];
  for (const [df, dr] of KN) {
    const f = fileIndex(sq) + df, r = rankIndex(sq) + dr;
    if (f >= 0 && f < 8 && r >= 0 && r < 8) out.push(`${'abcdefgh'[f]}${r + 1}` as Square);
  }
  return out;
}
export function knightDistance(a: Square, b: Square, blocked: Set<Square> = new Set()): number {
  const dist = new Map<Square, number>([[a, 0]]);
  const q: Square[] = [a];
  while (q.length) {
    const s = q.shift()!;
    if (s === b) return dist.get(s)!;
    for (const nb of knightNeighbors(s)) if (!dist.has(nb) && !blocked.has(nb)) { dist.set(nb, dist.get(s)! + 1); q.push(nb); }
  }
  return -1;
}

function KnightRoute() {
  const gen = () => {
    for (;;) {
      const a = rand(ALL_SQUARES), b = rand(ALL_SQUARES);
      const d = knightDistance(a, b);
      if (d >= 2 && d <= 5) return { a, b, d };
    }
  };
  const [task, setTask] = useState(gen);
  const [path, setPath] = useState<Square[]>([task.a]);
  const [msg, setMsg] = useState('');
  const [hints, setHints] = useState(0);
  const pos = path[path.length - 1];
  const done = pos === task.b;
  const fen = useMemo(() => {
    const c = new Chess('8/8/8/8/8/8/8/8 w - - 0 1', { skipValidation: true });
    c.put({ type: 'n', color: 'w' }, pos);
    return c.fen();
  }, [pos]);
  const marks: Mark[] = [
    { square: task.b, kind: 'target' },
    ...path.slice(0, -1).map((s, i) => ({ square: s, kind: 'focus' as const, label: String(i) })),
    ...(hints > 0 && !done ? knightNeighbors(pos).filter((s) => knightDistance(s, task.b) === knightDistance(pos, task.b) - 1).map((s) => ({ square: s, kind: 'hint' as const })) : []),
  ];

  function click(sq: Square) {
    if (done) return;
    if (!knightNeighbors(pos).includes(sq)) { setMsg(`El caballo no puede saltar de ${pos} a ${sq}. Recuerda: dos casillas en una dirección y una en perpendicular (forma de L).`); return; }
    const np = [...path, sq];
    setPath(np); setMsg('');
    if (sq === task.b) {
      const used = np.length - 1;
      const optimal = used === task.d;
      setMsg(optimal ? `¡Perfecto! ${used} saltos, la ruta más corta posible.` : `Llegaste en ${used} saltos; la ruta más corta usa ${task.d}. Inténtalo de nuevo para encontrarla.`);
      recordAttempt({ concept: 'vis-caballo', correct: optimal, hints });
    }
  }
  const next = () => { const t = gen(); setTask(t); setPath([t.a]); setMsg(''); setHints(0); };

  return (
    <div className="play-area">
      <Board fen={fen} marks={marks} onSquareClick={click} />
      <div className="side-panel">
        <div className="card">
          <h3>De {task.a} a {task.b}</h3>
          <p className="muted small">Haz clic en las casillas donde salta el caballo. Meta marcada en el tablero. ¿Puedes hacerlo en {task.d} saltos?</p>
          <p className="small">Saltos: {path.length - 1}</p>
          {msg && <p className="small"><strong>{msg}</strong></p>}
          <div className="row">
            <button className="btn sm" disabled={path.length < 2 || done} onClick={() => setPath(path.slice(0, -1))}>↶ Deshacer salto</button>
            <button className="btn sm" onClick={() => { setPath([task.a]); setMsg(''); }}>Reiniciar</button>
            <button className="btn sm" disabled={done} onClick={() => setHints(1)}>Pista</button>
            <button className="btn sm primary" onClick={next}>Nueva ruta</button>
          </div>
        </div>
        <div className="card small muted">El caballo siempre cambia de color de casilla en cada salto. Si la meta es del mismo color que la salida, necesitarás un número par de saltos.</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

const MEM_POOL: PieceSymbol[] = ['q', 'r', 'r', 'b', 'b', 'n', 'n', 'p', 'p', 'p'];
function randomPosition(nPieces: number): Record<string, string> {
  const b: Record<string, string> = {};
  const free = () => { let s: Square; do s = rand(ALL_SQUARES); while (b[s]); return s; };
  b[free()] = 'wk'; b[free()] = 'bk';
  for (let i = 0; i < nPieces - 2; i++) {
    const t = rand(MEM_POOL);
    let s = free();
    while (t === 'p' && (s[1] === '1' || s[1] === '8')) s = free();
    b[s] = (Math.random() < 0.5 ? 'w' : 'b') + t;
  }
  return b;
}
function toFen(b: Record<string, string>) {
  const c = new Chess('8/8/8/8/8/8/8/8 w - - 0 1', { skipValidation: true });
  for (const [sq, v] of Object.entries(b)) c.put({ type: v[1] as PieceSymbol, color: v[0] as Color }, sq as Square);
  return c.fen();
}

function Memory() {
  const [size, setSize] = useState(4);
  const [secs, setSecs] = useState(8);
  const [target, setTarget] = useState<Record<string, string> | null>(null);
  const [phase, setPhase] = useState<'idle' | 'show' | 'rebuild' | 'result'>('idle');
  const [left, setLeft] = useState(0);
  const [mine, setMine] = useState<Record<string, string>>({});
  const [tool, setTool] = useState('wq');

  useEffect(() => {
    if (phase !== 'show') return;
    if (left <= 0) { setPhase('rebuild'); return; }
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, left]);

  const start = () => { setTarget(randomPosition(size)); setMine({}); setLeft(secs); setPhase('show'); };
  const check = () => {
    if (!target) return;
    const all = new Set([...Object.keys(target), ...Object.keys(mine)]);
    const errors = [...all].filter((s) => target[s] !== mine[s]).length;
    recordAttempt({ concept: 'vis-memoria', correct: errors === 0, hints: 0, xp: 8 + size });
    setPhase('result');
  };
  const marks: Mark[] = phase === 'result' && target
    ? [...new Set([...Object.keys(target), ...Object.keys(mine)])].map((s) => ({ square: s as Square, kind: target[s] === mine[s] ? 'good' as const : 'bad' as const }))
    : [];
  const shown = phase === 'show' || phase === 'result' ? target ?? {} : mine;
  const errors = phase === 'result' && target ? [...new Set([...Object.keys(target), ...Object.keys(mine)])].filter((s) => target[s] !== mine[s]) : [];

  return (
    <div className="play-area">
      <Board fen={toFen(shown)} marks={marks}
        onSquareClick={(sq) => { if (phase !== 'rebuild') return; setMine((m) => { const x = { ...m }; if (tool === 'x' || x[sq] === tool) delete x[sq]; else x[sq] = tool; return x; }); }} />
      <div className="side-panel">
        <div className="card">
          {phase === 'idle' && <>
            <h3>Memoriza y reconstruye</h3>
            <label className="small">Piezas: {size} <input type="range" min={3} max={8} value={size} onChange={(e) => setSize(+e.target.value)} /></label><br />
            <label className="small">Segundos para memorizar: {secs} <input type="range" min={3} max={15} value={secs} onChange={(e) => setSecs(+e.target.value)} /></label>
            <div><button className="btn primary" style={{ marginTop: 8 }} onClick={start}>Empezar</button></div>
          </>}
          {phase === 'show' && <><h3>Memoriza…</h3><div style={{ fontSize: '2.6rem', fontWeight: 800 }}>{left}</div><p className="faint small">Consejo: agrupa las piezas por zonas y relaciones ("la torre blanca está en la misma columna que el rey negro").</p></>}
          {phase === 'rebuild' && <>
            <h3>Reconstruye la posición</h3>
            <p className="faint small">Elige una pieza y haz clic en su casilla. Clic otra vez para quitarla.</p>
            <div className="row" style={{ gap: 4 }}>
              {['wk', 'wq', 'wr', 'wb', 'wn', 'wp', 'bk', 'bq', 'br', 'bb', 'bn', 'bp', 'x'].map((pc) => (
                <button key={pc} className={`btn sm ${tool === pc ? 'primary' : ''}`} style={{ padding: 4 }} onClick={() => setTool(pc)} title={pc === 'x' ? 'Borrar' : pc}>
                  {pc === 'x' ? '🗑' : <img src={`pieces/${pc[0]}${pc[1].toUpperCase()}.svg`} alt={pc} width={24} height={24} />}
                </button>))}
            </div>
            <button className="btn primary" style={{ marginTop: 10 }} onClick={check}>Comprobar</button>
          </>}
          {phase === 'result' && <>
            <h3>{errors.length === 0 ? '¡Exacto!' : `${errors.length} casilla${errors.length > 1 ? 's' : ''} con error`}</h3>
            {errors.length > 0 && <ul className="small">{errors.map((s) => <li key={s}>{s}: era {target?.[s] ? pieceName(target[s]) : 'vacía'}, pusiste {mine[s] ? pieceName(mine[s]) : 'nada'}</li>)}</ul>}
            <p className="faint small">El tablero muestra la posición original; en verde las casillas correctas y en rojo los errores.</p>
            <div className="row"><button className="btn primary" onClick={start}>Otra posición</button><button className="btn" onClick={() => setPhase('idle')}>Cambiar dificultad</button></div>
          </>}
        </div>
      </div>
    </div>
  );
}
const pieceName = (v: string) => `${PIECE_NAME_ART[v[1] as PieceSymbol]} ${COLOR_ADJ[v[0] as Color](v[1] as PieceSymbol)}`;

// ---------------------------------------------------------------------------

const BLIND_STARTS = [
  START_FEN,
  'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
  'rnbqkb1r/pp2pppp/3p1n2/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - 1 5',
  'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 1 5',
  'rnbqkb1r/ppp1pppp/5n2/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 1 3',
];

function makeBlindTask(len: number) {
  for (let tries = 0; tries < 50; tries++) {
    const fen = rand(BLIND_STARTS);
    const c = new Chess(fen);
    const sans: string[] = [];
    const moved = new Map<string, string>(); // casilla actual -> casilla original
    let tracked: { origin: Square; now: Square; type: PieceSymbol; color: Color } | null = null;
    for (let i = 0; i < len; i++) {
      const ms = (c.moves({ verbose: true }) as Move[]).filter((m) => !m.isCapture() && !m.isPromotion() && !m.isKingsideCastle() && !m.isQueensideCastle() && m.piece !== 'k');
      if (!ms.length) break;
      // Prefiere mover varias veces la misma pieza para que haya algo que seguir.
      const again: Move[] = tracked && c.turn() === tracked.color ? ms.filter((m) => m.from === tracked!.now) : [];
      const m: Move = again.length && Math.random() < 0.7 ? rand(again) : rand(ms);
      c.move(m.san);
      sans.push(m.san);
      const origin = moved.get(m.from) ?? m.from;
      moved.delete(m.from); moved.set(m.to, origin);
      if (tracked && tracked.now === m.from) tracked.now = m.to;
      if (!tracked && m.piece !== 'p') tracked = { origin: m.from, now: m.to, type: m.piece, color: m.color };
    }
    if (tracked && sans.length === len && tracked.now !== tracked.origin) return { fen, sans, tracked, final: c.fen() };
  }
  return null;
}

function BlindLine() {
  const p = useProgress();
  const [len, setLen] = useState(4);
  const [task, setTask] = useState(() => makeBlindTask(4));
  const [answer, setAnswer] = useState<Square | null>(null);
  const [reveal, setReveal] = useState(false);
  const newTask = (l = len) => { setTask(makeBlindTask(l)); setAnswer(null); setReveal(false); };
  if (!task) return <button className="btn" onClick={() => newTask()}>Generar ejercicio</button>;
  const ok = answer === task.tracked.now;
  const marks: Mark[] = answer ? [{ square: answer, kind: ok ? 'good' : 'bad' }, ...(ok ? [] : [{ square: task.tracked.now, kind: 'hint' as const }]), { square: task.tracked.origin, kind: 'focus' }] : [{ square: task.tracked.origin, kind: 'focus' }];
  return (
    <div className="play-area">
      <Board fen={reveal ? task.final : task.fen} marks={marks}
        onSquareClick={(sq) => {
          if (answer) return;
          setAnswer(sq);
          recordAttempt({ concept: 'vis-calculo', correct: sq === task.tracked.now, hints: 0, xp: 6 + len * 2 });
        }} />
      <div className="side-panel">
        <div className="card">
          <h3>Sigue las jugadas sin moverlas</h3>
          <p className="small">Desde la posición del tablero se juegan estas jugadas:</p>
          <p style={{ fontSize: '1.15rem', fontWeight: 600 }}>{formatLine(task.sans, task.fen, p.settings.notation)}</p>
          <p className="small">¿En qué casilla termina <strong>{PIECE_NAME_ART[task.tracked.type]} {COLOR_ADJ[task.tracked.color](task.tracked.type)}</strong> que ahora está en <strong>{task.tracked.origin}</strong> (marcado)? Haz clic en esa casilla.</p>
          {answer && <p className="small"><strong>{ok ? '¡Correcto!' : `No: termina en ${task.tracked.now}.`}</strong></p>}
          <div className="row">
            {answer && <button className="btn sm" onClick={() => setReveal(!reveal)}>{reveal ? 'Ver posición inicial' : 'Ver posición final'}</button>}
            <button className="btn sm primary" onClick={() => newTask()}>Siguiente</button>
          </div>
          <label className="small" style={{ display: 'block', marginTop: 10 }}>Longitud: {len} jugadas <input type="range" min={2} max={8} value={len} onChange={(e) => { setLen(+e.target.value); newTask(+e.target.value); }} /></label>
        </div>
      </div>
    </div>
  );
}
