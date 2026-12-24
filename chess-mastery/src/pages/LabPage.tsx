import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { plural } from '../ui/text';
import { useEffect, useMemo, useState } from 'react';
import { copyText } from '../ui/files';
import { Chess, type Move } from 'chess.js';
import Board, { type Arrow, type Mark } from '../board/Board';
import { MarkLegend } from '../components/Coach';
import CoachChat from '../components/CoachChat';
import { useProgress, update } from '../progress/store';
import { useRoute } from '../router';
import {
  ALL_SQUARES, START_FEN, fensAfter, formatSan, formatLine, isLegalFen, makeChess, uciToMove, opposite,
  type Color, type PieceSymbol, type Square,
} from '../chess/util';
import { attackersOf, controlMap, hangingPieces, kingZone, mateThreats, analyzeMove, pieces } from '../chess/analysis';
import { analyze, evalWhite, describeEval, judgeMove, lineScore, type EngineLine, type MoveClass } from '../engine';

type Overlay = 'control' | 'defended' | 'hanging' | 'escape' | 'threats' | 'engine';
const OVERLAYS: { id: Overlay; label: string; min: number; help: string }[] = [
  { id: 'hanging', label: 'Piezas desprotegidas', min: 1, help: 'Piezas que el rival puede ganar (atacadas y mal defendidas).' },
  { id: 'escape', label: 'Escapes del rey', min: 1, help: 'Casillas alrededor de cada rey: libres, bloqueadas por piezas propias o controladas por el rival.' },
  { id: 'threats', label: 'Amenazas', min: 2, help: 'Flechas de capturas que ganan material y amenazas de mate en 1 de cada bando.' },
  { id: 'defended', label: 'Piezas defendidas', min: 2, help: 'Número de defensores de cada pieza.' },
  { id: 'control', label: 'Mapa de control', min: 3, help: 'Quién controla cada casilla (cifra = nº de atacantes de cada color).' },
  { id: 'engine', label: 'Motor (3 mejores)', min: 3, help: 'Las tres mejores jugadas según el motor, con su evaluación.' },
];
const ASSIST_TEXT = ['Sin ayudas: piensa tú y comprueba después', 'Mínima: solo piezas sueltas y rey', 'Media: amenazas y defensas', 'Máxima: todo, incluido el motor'];

const PALETTE: (`${Color}${PieceSymbol}` | 'x')[] = ['wk', 'wq', 'wr', 'wb', 'wn', 'wp', 'bk', 'bq', 'br', 'bb', 'bn', 'bp', 'x'];

interface Variant { id: number; prefix: string[]; tail: string[] }

export default function LabPage() {
  const route = useRoute();
  const p = useProgress();
  const n = p.settings.notation;
  const assist = p.settings.assist;
  const initial = useMemo(() => {
    const raw = decodeURIComponent(route.replace(/^\/laboratorio\/?/, ''));
    return raw && isLegalFen(raw) ? raw : START_FEN;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [startFen, setStartFen] = useState(initial);
  const [line, setLine] = useState<string[]>([]);
  const [cur, setCur] = useState(0);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [orientation, setOrientation] = useState<Color>((initial.split(' ')[1] as Color) ?? 'w');
  const [on, setOn] = useState<Set<Overlay>>(new Set(['hanging', 'escape']));
  const [drawMode, setDrawMode] = useState(false);
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<'ayudas' | 'comparar' | 'profesor'>('ayudas');
  const [chatVis, setChatVis] = useState<{ marks?: Mark[]; arrows?: Arrow[] }>({});
  const [fenInput, setFenInput] = useState('');
  const [msg, setMsg] = useState('');

  const fens = useMemo(() => fensAfter(startFen, line), [startFen, line]);
  const fen = fens[cur];
  const lastMove = useMemo(() => {
    if (cur === 0) return null;
    const m = makeChess(fens[cur - 1]).move(line[cur - 1]);
    return { from: m.from, to: m.to };
  }, [fens, cur, line]);

  // Teclado: ← → para navegar.
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') setCur((c) => Math.max(0, c - 1));
      if (e.key === 'ArrowRight') setCur((c) => Math.min(line.length, c + 1));
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [line.length]);

  function playMove(san: string) {
    if (cur < line.length && line[cur] === san) { setCur(cur + 1); return; }
    if (cur < line.length) {
      const prefix = line.slice(0, cur), tail = line.slice(cur);
      setVariants((v) => [...v.filter((x) => !(x.prefix.join() === prefix.join() && x.tail.join() === tail.join())), { id: Date.now(), prefix, tail }].slice(-12));
    }
    setLine([...line.slice(0, cur), san]);
    setCur(cur + 1);
    setChatVis({});
  }

  function loadFen(f: string) {
    setStartFen(f); setLine([]); setCur(0); setVariants([]); setChatVis({});
    setOrientation(f.split(' ')[1] as Color);
  }

  const allowed = (o: Overlay) => on.has(o) && (OVERLAYS.find((x) => x.id === o)!.min <= assist);
  const [engineLines, setEngineLines] = useState<EngineLine[]>([]);
  const [evalText, setEvalText] = useState('');
  const engineOn = allowed('engine');
  useEffect(() => {
    setEngineLines([]); setEvalText('');
    if (!engineOn || editing) return;
    let alive = true;
    const c = new Chess(fen);
    if (c.isGameOver()) { setEvalText(c.isCheckmate() ? 'Jaque mate' : 'Tablas'); return; }
    analyze(fen, { depth: 13, multipv: 3 }).then((ls) => {
      if (!alive) return;
      setEngineLines(ls);
      const s = fen.split(' ')[1] === 'w' ? 1 : -1;
      const l = ls[0];
      if (l) setEvalText(describeEval(s * lineScore(l), l.mate !== null ? s * l.mate : null));
    });
    return () => { alive = false; };
  }, [fen, engineOn, editing]);

  const overlay = useMemo(() => {
    const marks: Mark[] = [], arrows: Arrow[] = [];
    if (editing) return { marks, arrows };
    const valid = isLegalFen(fen);
    if (!valid) return { marks, arrows };
    if (allowed('control')) {
      const cm = controlMap(fen);
      for (const sq of ALL_SQUARES) {
        const c = cm[sq]; if (!c || (!c.w && !c.b)) continue;
        marks.push({ square: sq, kind: c.w && c.b ? 'ctrl-both' : c.w ? 'ctrl-w' : 'ctrl-b', label: c.w && c.b ? `${c.w}·${c.b}` : String(c.w || c.b) });
      }
    }
    if (allowed('defended')) {
      const ch = makeChess(fen);
      for (const pc of pieces(fen)) {
        if (pc.type === 'k') continue;
        const d = ch.attackers(pc.square, pc.color).length;
        if (d) marks.push({ square: pc.square, kind: 'defend', label: `${d}` });
      }
    }
    if (allowed('escape')) {
      for (const col of ['w', 'b'] as Color[]) for (const k of kingZone(fen, col)) {
        marks.push({ square: k.square, kind: k.status === 'propia' ? 'blocked' : k.status === 'controlada' ? 'controlled' : 'escape' });
      }
    }
    if (allowed('hanging')) {
      for (const col of ['w', 'b'] as Color[]) for (const h of hangingPieces(fen, col)) marks.push({ square: h.square, kind: 'hanging', label: `-${h.loss}` });
    }
    if (allowed('threats')) {
      for (const col of ['w', 'b'] as Color[]) {
        for (const h of hangingPieces(fen, col)) for (const a of attackersOf(fen, h.square, opposite(col)).slice(0, 2)) arrows.push({ from: a, to: h.square, kind: 'threat' });
        for (const san of mateThreats(fen, opposite(col)).slice(0, 2)) {
          const m = makeChess(fen.replace(/ [wb] /, ` ${opposite(col)} `)).move(san);
          if (m) arrows.push({ from: m.from, to: m.to, kind: 'bad' });
        }
      }
    }
    if (engineOn) engineLines.forEach((l, i) => { if (l.uci[0]) { const m = uciToMove(l.uci[0]); arrows.push({ from: m.from, to: m.to, kind: i === 0 ? 'main' : 'alt' }); } });
    return { marks, arrows };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, on, assist, engineLines, editing]);

  const marks = [...overlay.marks, ...(chatVis.marks ?? [])];
  const arrows = [...overlay.arrows, ...(chatVis.arrows ?? [])];

  return (
    <div>
      <div className="page-head">
        <h1>Laboratorio de posiciones</h1>
        <p>Monta cualquier posición, prueba jugadas de ambos bandos, retrocede y explora variantes. Activa las capas de ayuda para ver casillas atacadas, piezas sueltas, escapes del rey y amenazas; cuando te sientas seguro, baja el nivel de ayuda y comprueba si las ves tú solo.</p>
      </div>
      <div className="play-area">
        <div>
          {editing
            ? <Editor fen={fen} orientation={orientation} onDone={(f) => { loadFen(f); setEditing(false); }} onCancel={() => setEditing(false)} />
            : <>
              <Board fen={fen} orientation={orientation} movable="both" lastMove={lastMove} marks={marks} arrows={arrows} drawable drawMode={drawMode}
                onMove={(m) => { playMove(m.san); }} ariaLabel="Tablero del laboratorio" />
              <div className="row" style={{ marginTop: 10 }}>
                <button className="btn sm" onClick={() => setCur(0)} disabled={cur === 0} aria-label="Al inicio"><ChevronsLeft size={18} /></button>
                <button className="btn sm" onClick={() => setCur(Math.max(0, cur - 1))} disabled={cur === 0} aria-label="Atrás"><ChevronLeft size={18} /></button>
                <button className="btn sm" onClick={() => setCur(Math.min(line.length, cur + 1))} disabled={cur >= line.length} aria-label="Adelante"><ChevronRight size={18} /></button>
                <button className="btn sm" onClick={() => setCur(line.length)} disabled={cur >= line.length} aria-label="Al final"><ChevronsRight size={18} /></button>
                <button className="btn sm" onClick={() => setOrientation(opposite(orientation))}>⇅ Girar</button>
                <button className={`btn sm ${drawMode ? 'primary' : ''}`} onClick={() => setDrawMode(!drawMode)} title="Dibuja flechas arrastrando; clic en una casilla la marca. También con clic derecho.">✎ Dibujar</button>
                <button className="btn sm" onClick={() => setEditing(true)}>Editar posición</button>
              </div>
              <div className="card" style={{ marginTop: 12, padding: 12 }}>
                <div className="small" style={{ lineHeight: 1.9 }}>
                  {line.length === 0 ? <span className="faint">Mueve una pieza para empezar una variante.</span> : line.map((s, i) => {
                    const ply = i + (startFen.split(' ')[1] === 'b' ? 1 : 0);
                    const no = Math.floor(ply / 2) + Number(startFen.split(' ')[5] ?? 1);
                    return (
                      <span key={i}>
                        {ply % 2 === 0 ? <span className="faint">{no}. </span> : i === 0 ? <span className="faint">{no}… </span> : null}
                        <button className={`btn ghost sm ${cur === i + 1 ? 'primary' : ''}`} style={{ padding: '1px 6px' }} onClick={() => setCur(i + 1)}>{formatSan(s, n)}</button>{' '}
                      </span>
                    );
                  })}
                </div>
                {variants.length > 0 && <>
                  <div className="faint small" style={{ marginTop: 8 }}>Variantes guardadas (se guardan al probar otra jugada desde una posición anterior):</div>
                  <div className="stack" style={{ gap: 4, marginTop: 4 }}>
                    {variants.slice().reverse().map((v) => (
                      <button key={v.id} className="btn sm ghost" style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                        onClick={() => { const cut = line.slice(cur); setVariants((vs) => [...vs.filter((x) => x.id !== v.id), ...(cut.length && line.length > v.prefix.length ? [{ id: Date.now(), prefix: line.slice(0, v.prefix.length), tail: line.slice(v.prefix.length) }] : [])]); setLine([...v.prefix, ...v.tail]); setCur(v.prefix.length + 1); }}>
                        Tras {plural(v.prefix.length, 'jugada')}: {formatLine(v.tail.slice(0, 6), fensAfter(startFen, v.prefix).pop()!, n)}{v.tail.length > 6 ? ' …' : ''}
                      </button>
                    ))}
                  </div>
                </>}
              </div>
            </>}
        </div>
        <div className="side-panel">
          <div className="card">
            <div className="toggle">
              {(['ayudas', 'comparar', 'profesor'] as const).map((t) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t === 'ayudas' ? 'Capas de ayuda' : t === 'comparar' ? 'Comparar jugadas' : 'Preguntar'}</button>)}
            </div>
          </div>
          {tab === 'ayudas' && (
            <div className="card">
              <h3>Nivel de ayuda</h3>
              <input type="range" min={0} max={3} value={assist} onChange={(e) => update((d) => { d.settings.assist = Number(e.target.value); })} style={{ width: '100%' }} aria-label="Nivel de ayuda" />
              <p className="muted small">{ASSIST_TEXT[assist]}</p>
              <div className="stack" style={{ gap: 6, marginTop: 8 }}>
                {OVERLAYS.map((o) => {
                  const locked = o.min > assist;
                  return (
                    <label key={o.id} className="small" style={{ opacity: locked ? 0.45 : 1, display: 'flex', gap: 8, alignItems: 'flex-start' }} title={o.help}>
                      <input type="checkbox" disabled={locked} checked={on.has(o.id) && !locked} onChange={() => setOn((s) => { const x = new Set(s); if (x.has(o.id)) x.delete(o.id); else x.add(o.id); return x; })} />
                      <span><strong>{o.label}</strong>{locked && ' (sube el nivel de ayuda)'}<br /><span className="faint">{o.help}</span></span>
                    </label>
                  );
                })}
              </div>
              {engineOn && <p className="small" style={{ marginTop: 10 }}><strong>{evalText || 'Analizando…'}</strong>{engineLines.length > 0 && <span className="faint"> · {engineLines.map((l) => formatSan(l.san[0] ?? '', n)).join(', ')}</span>}</p>}
              <div style={{ marginTop: 10 }}><MarkLegend /></div>
            </div>
          )}
          {tab === 'comparar' && <Compare fen={fen} n={n} />}
          {tab === 'profesor' && (
            <div className="card">
              <CoachChat key={fens[0] + cur} fen={fen} me={fen.split(' ')[1] as Color} history={line.slice(0, cur)} lastFen={cur ? fens[cur - 1] : null} lastSan={cur ? line[cur - 1] : null} onShow={setChatVis}
                intro="Pregúntame sobre esta posición: amenazas, planes o qué pasaría con una jugada concreta." />
            </div>
          )}
          <div className="card">
            <h3>Posición</h3>
            <div className="row">
              <input type="text" style={{ flex: 1, minWidth: 160 }} placeholder="FEN" value={fenInput} onChange={(e) => setFenInput(e.target.value)} />
              <button className="btn sm" onClick={() => { const f = fenInput.trim(); if (isLegalFen(f)) { loadFen(f); setMsg(''); } else setMsg('FEN no válido.'); }}>Cargar</button>
            </div>
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn sm" onClick={() => loadFen(START_FEN)}>Posición inicial</button>
              <button className="btn sm" onClick={async () => setMsg((await copyText(fen)) ? 'FEN copiado.' : `Copia este FEN: ${fen}`)}>Copiar FEN</button>
            </div>
            {msg && <p className="faint small" style={{ wordBreak: 'break-all' }}>{msg}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

const CLS_TONE: Record<MoveClass, string> = { excelente: 'good', buena: 'good', razonable: 'good', 'imprecisión': 'warn', error: 'bad', 'error grave': 'bad' };

function Compare({ fen, n }: { fen: string; n: 'es' | 'en' | 'figurine' }) {
  const legal = useMemo(() => { try { return (new Chess(fen).moves({ verbose: true }) as Move[]); } catch { return []; } }, [fen]);
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [res, setRes] = useState<Record<string, { cls: MoveClass; after: number; facts: string[]; line: string } | 'loading'>>({});
  useEffect(() => { setA(''); setB(''); setRes({}); }, [fen]);

  async function run(san: string) {
    if (!san || res[san]) return;
    setRes((r) => ({ ...r, [san]: 'loading' }));
    const mv = legal.find((m) => m.san === san)!;
    const j = await judgeMove(fen, mv.from + mv.to + (mv.promotion ?? ''), 13);
    const f = analyzeMove(fen, san);
    const facts: string[] = [];
    if (f?.isMate) facts.push('Da jaque mate.');
    if (f?.captured) facts.push(`Captura ${f.capturedValue ? `material (${f.capturedValue})` : 'una pieza'}.`);
    if (f?.lossOnSquare) facts.push(`La pieza que mueve puede perderse (−${f.lossOnSquare}).`);
    if (f?.newlyHanging.length) facts.push(`Deja piezas sueltas en ${f.newlyHanging.map((h) => h.square).join(', ')}.`);
    if (f?.stillHanging.length) facts.push(`No resuelve piezas que ya estaban en peligro (${f.stillHanging.map((h) => h.square).join(', ')}).`);
    if (f?.allowsMate.length) facts.push(`Permite mate en 1: ${f.allowsMate.map((s) => formatSan(s, n)).join(', ')}.`);
    for (const t of f?.tactics ?? []) facts.push(t.text);
    const after = new Chess(fen); after.move(san);
    const reply = await analyze(after.fen(), { depth: 12 });
    const ln = reply[0] ? formatLine(reply[0].san.slice(0, 5), after.fen(), n) : '';
    const ev = await evalWhite(after.fen(), 12);
    setRes((r) => ({ ...r, [san]: { cls: j.cls, after: ev.cp, facts, line: ln } }));
  }

  return (
    <div className="card">
      <h3>Comparar dos jugadas</h3>
      <p className="faint small">Elige dos jugadas legales para el bando que mueve. Verás qué deja cada una, su valoración según el motor y la respuesta más fuerte del rival.</p>
      <div className="row">
        {[[a, setA], [b, setB]].map(([v, set], i) => (
          <select key={i} value={v as string} onChange={(e) => (set as (s: string) => void)(e.target.value)} aria-label={`Jugada ${i ? 'B' : 'A'}`}>
            <option value="">Jugada {i ? 'B' : 'A'}…</option>
            {legal.map((m) => <option key={m.san} value={m.san}>{formatSan(m.san, n)}</option>)}
          </select>
        ))}
        <button className="btn sm primary" disabled={!a || !b || a === b} onClick={() => { run(a); run(b); }}>Comparar</button>
      </div>
      <div className="grid cols-2" style={{ marginTop: 10 }}>
        {[a, b].filter((s) => s && res[s]).map((s) => {
          const r = res[s];
          return (
            <div key={s} className="card" style={{ padding: 12 }}>
              <strong>{formatSan(s, n)}</strong>
              {r === 'loading' ? <p className="faint small">Analizando…</p> : <>
                <div className="row" style={{ marginTop: 4 }}><span className={`chip ${CLS_TONE[r.cls]}`}>{r.cls}</span><span className="faint small">{describeEval(r.after, null)}</span></div>
                <ul className="small" style={{ marginTop: 6 }}>{r.facts.length ? r.facts.map((f, i) => <li key={i}>{f}</li>) : <li>Jugada tranquila: no gana ni pierde material inmediato.</li>}</ul>
                {r.line && <p className="faint small">Continuación probable: {r.line}</p>}
              </>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Editor de posiciones

function parseBoard(fen: string): Record<string, string> {
  const out: Record<string, string> = {};
  const rows = fen.split(' ')[0].split('/');
  rows.forEach((row, ri) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch);
      else { out[`${'abcdefgh'[f]}${8 - ri}`] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase(); f++; }
    }
  });
  return out;
}

export function boardToFen(b: Record<string, string>, turn: Color): string {
  let s = '';
  for (let r = 8; r >= 1; r--) {
    let empty = 0;
    for (const f of 'abcdefgh') {
      const p = b[`${f}${r}`];
      if (!p) { empty++; continue; }
      if (empty) { s += empty; empty = 0; }
      s += p[0] === 'w' ? p[1].toUpperCase() : p[1];
    }
    if (empty) s += empty;
    if (r > 1) s += '/';
  }
  let castle = '';
  if (b.e1 === 'wk' && b.h1 === 'wr') castle += 'K';
  if (b.e1 === 'wk' && b.a1 === 'wr') castle += 'Q';
  if (b.e8 === 'bk' && b.h8 === 'br') castle += 'k';
  if (b.e8 === 'bk' && b.a8 === 'br') castle += 'q';
  return `${s} ${turn} ${castle || '-'} - 0 1`;
}

function Editor({ fen, orientation, onDone, onCancel }: { fen: string; orientation: Color; onDone: (f: string) => void; onCancel: () => void }) {
  const [b, setB] = useState(() => parseBoard(fen));
  const [turn, setTurn] = useState<Color>(fen.split(' ')[1] as Color);
  const [tool, setTool] = useState<string | null>(null);
  const out = boardToFen(b, turn);
  const valid = isLegalFen(out);
  const problem = valid ? '' : diagnose(b, turn);

  return (
    <div>
      <Board fen={out} orientation={orientation} freeEdit={!tool}
        onFreeMove={(from: Square, to: Square) => setB((x) => { const y = { ...x }; if (y[from]) { y[to] = y[from]; delete y[from]; } return y; })}
        onSquareClick={(sq) => { if (!tool) return; setB((x) => { const y = { ...x }; if (tool === 'x') delete y[sq]; else y[sq] = tool; return y; }); }}
        ariaLabel="Editor de posición" />
      <div className="card" style={{ marginTop: 10, padding: 12 }}>
        <div className="row" style={{ gap: 4 }}>
          <button className={`btn sm ${tool === null ? 'primary' : ''}`} onClick={() => setTool(null)} title="Arrastra piezas para moverlas">✥ Mover</button>
          {PALETTE.map((pc) => (
            <button key={pc} className={`btn sm ${tool === pc ? 'primary' : ''}`} onClick={() => setTool(pc)} style={{ padding: 4 }} title={pc === 'x' ? 'Borrar' : pc}>
              {pc === 'x' ? '🗑' : <img src={`pieces/${pc[0]}${pc[1].toUpperCase()}.svg`} alt={pc} width={26} height={26} />}
            </button>
          ))}
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <div className="toggle"><button className={turn === 'w' ? 'on' : ''} onClick={() => setTurn('w')}>Mueven blancas</button><button className={turn === 'b' ? 'on' : ''} onClick={() => setTurn('b')}>Mueven negras</button></div>
          <button className="btn sm" onClick={() => setB({})}>Vaciar</button>
          <button className="btn sm" onClick={() => setB(parseBoard(START_FEN))}>Inicial</button>
        </div>
        {problem && <p className="small" style={{ color: 'var(--bad)', marginTop: 8 }}>{problem}</p>}
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn primary" disabled={!valid} onClick={() => onDone(out)}>Usar esta posición</button>
          <button className="btn ghost" onClick={onCancel}>Cancelar</button>
        </div>
      </div>
    </div>
  );
}

function diagnose(b: Record<string, string>, turn: Color): string {
  const vals = Object.entries(b);
  const count = (pc: string) => vals.filter(([, v]) => v === pc).length;
  if (count('wk') !== 1 || count('bk') !== 1) return 'Debe haber exactamente un rey de cada color.';
  if (vals.some(([sq, v]) => v[1] === 'p' && (sq[1] === '1' || sq[1] === '8'))) return 'No puede haber peones en la primera ni en la última fila.';
  const f = boardToFen(b, opposite(turn));
  try { const c = new Chess(f, { skipValidation: true }); if (c.inCheck()) return `El rey que no mueve está en jaque: con ese turno la posición es imposible.`; } catch { /* nada */ }
  return 'La posición no es legal.';
}
