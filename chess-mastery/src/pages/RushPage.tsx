import { Check, Timer, Trophy, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ExerciseRunner, { type ExerciseResult } from '../exercises/ExerciseRunner';
import { MAX_STRIKES, RUSH_MODES, rushPool, rushQueue, saveRush, type RushItem, type RushMode } from '../progress/rush';
import { update, useProgress } from '../progress/store';
import { refreshAchievements } from '../progress/learning';
import { formatClock } from '../chess/clock';
import { sfx } from '../ui/feedback';
import { Link } from '../router';

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short' });

/** Contrarreloj: resolver el máximo de problemas, de menos a más difíciles. */
export default function RushPage() {
  const p = useProgress();
  const [run, setRun] = useState<{ mode: RushMode; key: number } | null>(null);
  const total = rushPool().reduce((n, l) => n + l.length, 0);
  if (run) return <Run key={run.key} mode={run.mode} onExit={() => setRun(null)} onAgain={() => setRun({ mode: run.mode, key: Date.now() })} />;
  const runs = p.rush.runs.slice(0, 8);
  return (
    <div className="rush">
      <div className="page-head">
        <h1>Contrarreloj</h1>
        <p>Resuelve todos los problemas que puedas. Empiezan fáciles y cada tres suben de nivel; con tres errores se termina. Sin pistas: un solo intento por problema.</p>
      </div>
      <ol className="rush-modes">
        {RUSH_MODES.map((m) => (
          <li key={m.id}>
            <button onClick={() => setRun({ mode: m.id, key: Date.now() })}>
              <span className="rm-ico" aria-hidden>{m.minutes ? <Timer size={22} strokeWidth={1.9} /> : <X size={22} strokeWidth={2} />}</span>
              <span className="rm-name">{m.name}</span>
              <span className="rm-desc">{m.desc}</span>
              <span className="rm-best">{p.rush.best[m.id] ? <><Trophy size={15} aria-hidden /> Récord: {p.rush.best[m.id]}</> : 'Sin récord todavía'}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="home-3" style={{ marginTop: 34 }}>
        <div>
          <h2>Tus últimas sesiones</h2>
          {runs.length === 0 ? <p className="muted">Aquí verás tus resultados. Tu récord se guarda y se sincroniza entre tus dispositivos.</p> : (
            <ul className="rush-runs">
              {runs.map((r) => <li key={r.date + r.mode}><span>{fmtDate(r.date)} · {RUSH_MODES.find((m) => m.id === r.mode)?.name ?? r.mode}</span><b>{r.score}</b></li>)}
            </ul>
          )}
        </div>
        <div>
          <h2>De dónde salen</h2>
          <p className="muted">Son los {total} problemas de tablero de las lecciones, de los ocho niveles. Los que falles pasan a tu historial de errores y vuelven en la práctica rápida.</p>
        </div>
        <div>
          <h2>Consejo</h2>
          <p className="muted">Antes de mover, mira jaques, capturas y amenazas. Ir rápido sirve solo si no regalas errores: cada fallo te acerca al final.</p>
        </div>
      </div>
    </div>
  );
}

function Run({ mode, onExit, onAgain }: { mode: RushMode; onExit: () => void; onAgain: () => void }) {
  const cfg = RUSH_MODES.find((m) => m.id === mode)!;
  const [queue] = useState(() => rushQueue());
  const [i, setI] = useState(0);
  const [log, setLog] = useState<{ item: RushItem; ok: boolean }[]>([]);
  const [end] = useState(() => (cfg.minutes ? Date.now() + cfg.minutes * 60_000 : 0));
  const [now, setNow] = useState(Date.now());
  const [over, setOver] = useState<null | { record: boolean }>(null);
  const [lock, setLock] = useState(false);
  const timer = useRef<number>();
  const ended = useRef(false);
  const best = useProgress().rush.best[mode] ?? 0;
  useEffect(() => { if (!cfg.minutes) return; const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, [cfg.minutes]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const score = log.filter((l) => l.ok).length;
  const strikes = log.length - score;
  const left = cfg.minutes ? Math.max(0, end - now) : Infinity;

  function finishRun(finalLog = log) {
    if (ended.current) return;
    ended.current = true;
    clearTimeout(timer.current);
    const s = finalLog.filter((l) => l.ok).length;
    let record = false;
    update((pp) => { record = saveRush(pp, mode, s, finalLog.length); });
    refreshAchievements();
    if (record) sfx('good');
    setOver({ record });
  }
  useEffect(() => { if (cfg.minutes && left <= 0 && !over) finishRun(); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  function onDone(r: ExerciseResult) {
    const ok = r.correct && !r.revealed;
    const next = [...log, { item: queue[i], ok }];
    setLog(next);
    sfx(ok ? 'good' : 'bad');
    setLock(true);
    const misses = next.filter((l) => !l.ok).length;
    timer.current = window.setTimeout(() => {
      setLock(false);
      if (misses >= MAX_STRIKES || i + 1 >= queue.length) finishRun(next);
      else setI(i + 1);
    }, ok ? 700 : 1800);
  }

  if (over) {
    const misses = log.filter((l) => !l.ok);
    return (
      <div className="rush-over">
        <p className="stat-label">{cfg.name}</p>
        <p className="rush-score">{score}</p>
        <p className="lead">{over.record ? '¡Nuevo récord personal!' : score === 0 ? 'Esta vez no salió ninguno. Prueba «Sin reloj» para ir con calma.' : `problema${score === 1 ? '' : 's'} resuelto${score === 1 ? '' : 's'}. Tu récord: ${best}.`}</p>
        <p className="muted">{strikes >= MAX_STRIKES ? 'Terminó por tres errores.' : cfg.minutes ? 'Se acabó el tiempo.' : 'Terminaste la sesión.'} Llegaste al nivel {queue[Math.min(i, queue.length - 1)].lesson.level}.</p>
        {misses.length > 0 && (
          <>
            <h2>Para repasar</h2>
            <ul className="rush-miss">
              {misses.map((m) => <li key={m.item.key}><X size={16} className="ko" aria-hidden /><span>{m.item.ex.prompt}</span><Link to={`/leccion/${m.item.lesson.id}`}>Nivel {m.item.lesson.level} · {m.item.lesson.title}</Link></li>)}
            </ul>
          </>
        )}
        <div className="row" style={{ marginTop: 18 }}>
          <button className="btn primary lg" onClick={onAgain}>Otra vez</button>
          <button className="btn lg" onClick={onExit}>Volver</button>
        </div>
      </div>
    );
  }

  const cur = queue[i];
  return (
    <div className="rush-run">
      <div className="practice-bar rush-bar">
        <button className="btn ghost sm" onClick={() => finishRun()}>Terminar</button>
        <span className="rush-now"><b>{score}</b> resuelto{score === 1 ? '' : 's'}<span className="rn-lv"> · nivel {cur.lesson.level}</span></span>
        <span className="strikes" aria-label={`${strikes} de ${MAX_STRIKES} errores`}>
          {Array.from({ length: MAX_STRIKES }, (_, k) => <span key={k} className={k < strikes ? 'on' : ''}><X size={14} strokeWidth={3} /></span>)}
        </span>
        {cfg.minutes > 0 && <span className={`pb-clock on ${left < 20_000 ? 'low' : ''}`} role="timer" aria-label="Tiempo restante">{formatClock(left)}</span>}
      </div>
      <div className="rush-trail" aria-hidden>{log.map((l, k) => <span key={k} className={l.ok ? 'ok' : 'ko'}>{l.ok ? <Check size={12} strokeWidth={3} /> : <X size={12} strokeWidth={3} />}</span>)}</div>
      <div style={{ pointerEvents: lock ? 'none' : undefined }}>
        <ExerciseRunner key={cur.key + i} exercise={cur.ex} mode="contrarreloj" concept={cur.concept} onComplete={onDone} />
      </div>
    </div>
  );
}
