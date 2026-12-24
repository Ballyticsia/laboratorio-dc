import { Check, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import ExerciseRunner, { type ExerciseResult } from '../exercises/ExerciseRunner';
import PositionTrainer from '../components/PositionTrainer';
import { buildPractice, type PracticeItem } from '../progress/practice';
import { getProgress, useProgress, today } from '../progress/store';
import { reviewError, addXp, refreshAchievements } from '../progress/learning';
import { conceptName } from '../curriculum';
import { formatClock } from '../chess/clock';
import { sfx } from '../ui/feedback';
import { Link } from '../router';

const DURATIONS = [3, 5, 10];

/** Práctica rápida: sesiones cortas para entrenar desde el celular. */
export default function PracticePage() {
  const p = useProgress();
  const [run, setRun] = useState<{ items: PracticeItem[]; minutes: number; key: number } | null>(null);
  const preview = useMemo(() => buildPractice(p, 12), [run === null]); // eslint-disable-line react-hooks/exhaustive-deps
  const errors = preview.filter((i) => i.kind === 'error').length;
  const doneToday = p.daily.date === today() ? p.daily.done : 0;

  if (run) return <Run key={run.key} items={run.items} minutes={run.minutes} onExit={() => setRun(null)} onAgain={() => setRun({ items: buildPractice(getProgress(), 12), minutes: run.minutes, key: Date.now() })} />;

  return (
    <div style={{ maxWidth: 640 }}>
      <div className="page-head">
        <h1>Práctica rápida</h1>
        <p>Unos minutos al día valen más que una sesión larga a la semana. Ideal para el celular: el tablero ocupa la pantalla y cada ejercicio dura poco.</p>
      </div>
      <div className="card stack">
        <div className="row between">
          <div><div className="stat-label">Hoy</div><div className="stat">{Math.min(doneToday, p.settings.dailyGoal)}/{p.settings.dailyGoal}</div></div>
          <div style={{ textAlign: 'right' }}><div className="stat-label">Racha</div><div className="stat">{p.daily.streak} día{p.daily.streak === 1 ? '' : 's'}</div></div>
        </div>
        <div className="bar good"><div style={{ width: `${Math.min(1, doneToday / p.settings.dailyGoal) * 100}%` }} /></div>
        <p className="small muted" style={{ margin: 0 }}>
          Tu sesión: {errors ? `${errors} error${errors === 1 ? '' : 'es'} de tus partidas para corregir, ` : ''}
          {preview.length - errors} ejercicio{preview.length - errors === 1 ? '' : 's'} de repaso y de lo que estás estudiando.
        </p>
        <div className="practice-start">
          {DURATIONS.map((m) => (
            <button key={m} className={`btn ${m === 5 ? 'primary' : ''} lg`} disabled={!preview.length} onClick={() => setRun({ items: buildPractice(getProgress(), 12), minutes: m, key: Date.now() })}>
              {m} min
            </button>
          ))}
        </div>
        {!preview.length && <p className="faint small">Aún no hay ejercicios disponibles. Empieza una lección en la <Link to="/academia">academia</Link>.</p>}
      </div>
    </div>
  );
}

function Run({ items, minutes, onExit, onAgain }: { items: PracticeItem[]; minutes: number; onExit: () => void; onAgain: () => void }) {
  const [i, setI] = useState(0);
  const [results, setResults] = useState<(ExerciseResult | null)[]>([]);
  const [done, setDone] = useState(false);
  const [end] = useState(() => Date.now() + minutes * 60_000);
  const [now, setNow] = useState(Date.now());
  const [finished, setFinished] = useState(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  const left = end - now;
  const timeUp = left <= 0;
  const cur = items[i];

  function record(r: ExerciseResult) {
    setResults((x) => { const y = [...x]; y[i] = r; return y; });
    setDone(true);
    sfx(r.correct && !r.revealed ? 'good' : 'bad');
  }
  function next() {
    if (!results[i]) setResults((x) => { const y = [...x]; y[i] = { correct: false, hints: 0, firstTry: false, revealed: true }; return y; });
    setDone(false);
    if (timeUp || i + 1 >= items.length) { setFinished(true); return; }
    setI(i + 1);
  }

  useEffect(() => {
    if (!finished) return;
    const ok = results.filter((r) => r?.correct && !r.revealed).length;
    if (ok) addXp(5 * ok);
    refreshAchievements();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  if (finished || !cur) {
    const played = results.filter(Boolean).length;
    const ok = results.filter((r) => r?.correct && !r.revealed).length;
    return (
      <div className="card" style={{ maxWidth: 560 }}>
        <h2>¡Sesión terminada!</h2>
        <p className="stat">{ok}/{played}</p>
        <p className="muted">{ok === played && played > 0 ? 'Perfecta. Tu cerebro está aprendiendo a ver los patrones.' : ok >= played / 2 ? 'Buen trabajo. Lo que fallaste volverá a aparecer en el momento justo para repasarlo.' : 'Hoy costó, y es normal: los ejercicios fallados se repetirán hasta que salgan solos.'}</p>
        <ul className="small">
          {items.slice(0, played).map((it, k) => (
            <li key={k} className="result-row">{results[k]?.correct && !results[k]?.revealed ? <Check size={16} className="ok" aria-label="Bien" /> : <X size={16} className="ko" aria-label="Fallado" />}{it.kind === 'error' ? 'Corregir un error de partida' : conceptName(it.concept)}</li>
          ))}
        </ul>
        <div className="row">
          <button className="btn primary" onClick={onAgain}>Otra sesión</button>
          <button className="btn" onClick={onExit}>Terminar</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="practice-bar">
        <button className="btn ghost sm" onClick={() => setFinished(true)}>Terminar</button>
        <span className="chip">{i + 1}/{items.length}</span>
        <span className={`pb-clock ${timeUp ? 'low on' : 'on'}`} role="timer" aria-label="Tiempo restante">{timeUp ? 'Tiempo' : formatClock(left)}</span>
      </div>
      {timeUp && !done && <p className="notice small">Se acabó el tiempo: termina este ejercicio y verás tu resultado.</p>}
      <p className="faint small" style={{ margin: '0 0 8px' }}>{cur.why}{cur.kind === 'exercise' ? ` · ${conceptName(cur.concept)}` : ''}</p>
      {cur.kind === 'error'
        ? <PositionTrainer key={i} fen={cur.error.fen} played={cur.error.played} onSolved={(h, ok) => { reviewError(cur.error.id, ok, h); record({ correct: ok, hints: h, firstTry: ok, revealed: h >= 5 }); }} />
        : <ExerciseRunner key={i} exercise={cur.ex} mode="practica" concept={cur.concept} onComplete={record} />}
      <div className="practice-next">
        <button className={`btn lg ${done ? 'primary' : ''}`} onClick={next}>
          {done ? (timeUp || i + 1 >= items.length ? 'Ver resultado' : 'Siguiente') : 'Saltar'}
        </button>
      </div>
    </div>
  );
}
