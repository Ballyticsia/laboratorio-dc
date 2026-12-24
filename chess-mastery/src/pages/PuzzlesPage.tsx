import { ModuleIcon, modStyle } from '../components/Visual';
import { ArrowLeft, Check, ChevronRight, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import ExerciseRunner, { type ExerciseResult } from '../exercises/ExerciseRunner';
import RatingChart from '../components/RatingChart';
import { conceptName } from '../curriculum';
import { THEME_GROUPS, allPuzzles, applyPuzzle, inTheme, pickPuzzle, puzzleRating, themeStats } from '../progress/puzzles';
import type { RushItem } from '../progress/rush';
import { getProgress, update, useProgress } from '../progress/store';
import { refreshAchievements } from '../progress/learning';
import { Link } from '../router';

const themeName = (t: string) => (t === 'todos' ? 'Todos los temas' : t.startsWith('g:') ? THEME_GROUPS.find((g) => g.id === t.slice(2))?.name ?? t : conceptName(t));
const pct = (a: number, b: number) => `${Math.round((100 * a) / Math.max(1, b))}%`;

/** Problemas por tema, con puntuación de problemas. */
export default function PuzzlesPage() {
  const p = useProgress();
  const [theme, setTheme] = useState<string | null>(null);
  if (theme) return <Solve key={theme} theme={theme} onBack={() => setTheme(null)} />;

  const all = allPuzzles();
  const stats = themeStats(p);
  const byConcept = Object.fromEntries(stats.map((s) => [s.theme, s]));
  const log = p.puzzles.log;
  const okAll = log.filter((l) => l.ok).length;
  let streak = 0; for (const l of log) { if (!l.ok) break; streak++; }
  const series = [...log].reverse().map((l) => ({ rating: l.rating, date: l.date }));
  const last = log[0], prev = log[1];
  const delta = last ? last.rating - (prev?.rating ?? 800) : 0;
  const weak = stats.filter((s) => s.tried >= 2 && s.ok / s.tried < 0.7).slice(0, 3);

  return (
    <div className="puzzles">
      <div className="page-head">
        <h1>Problemas</h1>
        <p>Elige un tema y resuelve problemas a tu medida: cada uno se elige cerca de tu puntuación. Si lo resuelves a la primera y sin pistas, sube; si no, baja un poco. Las pistas siguen ahí para aprender.</p>
      </div>
      <section className="band rating-band" aria-labelledby="pz-r">
        <div className="rating-fig">
          <h2 id="pz-r" className="band-h">Puntuación de problemas</h2>
          <p className="big-fig"><span className="fig-n">{p.puzzles.rating}</span>{last && <span className={`rating-delta ${delta >= 0 ? 'up' : 'down'}`}>{delta >= 0 ? '+' : '−'}{Math.abs(delta)}</span>}</p>
          <p className="faint small">{p.puzzles.n === 0 ? 'Empiezas en 800. Es distinta de tu puntuación en partidas.' : p.puzzles.n < 20 ? `Provisional: cambia más rápido en tus primeros 20 problemas (llevas ${p.puzzles.n}).` : 'Cada problema mueve la puntuación según su dificultad y la tuya.'}</p>
          <button className="btn primary lg" style={{ marginTop: 10 }} onClick={() => setTheme('todos')}>Resolver problemas</button>
        </div>
        <div className="rating-graph">{series.length >= 2 ? <RatingChart points={series} /> : <p className="muted small" style={{ margin: 0 }}>Aquí verás cómo cambia tu puntuación problema a problema.</p>}</div>
        <dl className="figs">
          <div><dt>Problemas hechos</dt><dd>{p.puzzles.n}</dd></div>
          <div><dt>A la primera</dt><dd>{log.length ? pct(okAll, log.length) : '—'}</dd></div>
          <div><dt>Racha de aciertos</dt><dd>{streak}</dd></div>
        </dl>
      </section>

      {weak.length > 0 && (
        <section className="home-sec">
          <h2>Para reforzar</h2>
          <ul className="weak-themes">
            {weak.map((w) => (
              <li key={w.theme}>
                <button onClick={() => setTheme(w.theme)}>
                  <span className="wt-t">{conceptName(w.theme)}</span>
                  <span className="wt-bar"><span style={{ width: pct(w.ok, w.tried) }} /></span>
                  <span className="wt-n">{pct(w.ok, w.tried)} de {w.tried}</span>
                  <ChevronRight size={18} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="home-sec">
        <h2>Temas</h2>
        <div className="theme-groups">
          {THEME_GROUPS.map((g) => {
            const items = all.filter((it) => it.lesson.module === g.id);
            if (!items.length) return null;
            const concepts = [...new Set(items.map((it) => it.concept))];
            return (
              <div key={g.id} className="theme-group" style={modStyle(g.id)}>
                <button className="tg-head" onClick={() => setTheme(`g:${g.id}`)}><span className="tg-name"><ModuleIcon mod={g.id} size={30} />{g.name}</span><span className="faint small">{items.length} problemas · todos <ChevronRight size={14} aria-hidden /></span></button>
                <ul>
                  {concepts.map((c) => {
                    const st = byConcept[c];
                    const n = items.filter((it) => it.concept === c).length;
                    return (
                      <li key={c}>
                        <button className="theme-btn" onClick={() => setTheme(c)}>
                          <span className="tb-t">{conceptName(c)}</span>
                          <span className="tb-s">{n} problema{n === 1 ? '' : 's'}{st ? <> · <b className={st.ok / st.tried >= 0.7 ? 'good' : st.ok / st.tried >= 0.4 ? 'warn' : 'bad'}>{pct(st.ok, st.tried)}</b> a la primera</> : ''}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Solve({ theme, onBack }: { theme: string; onBack: () => void }) {
  const p = useProgress();
  const [cur, setCur] = useState<RushItem | null>(() => pickPuzzle(getProgress(), theme));
  const [n, setN] = useState(0);
  const [res, setRes] = useState<{ ok: boolean; delta: number } | null>(null);
  const count = useMemo(() => allPuzzles().filter((it) => inTheme(it, theme)).length, [theme]);
  const [session, setSession] = useState<{ ok: number; n: number }>({ ok: 0, n: 0 });

  function onDone(r: ExerciseResult) {
    if (!cur || res) return;
    const ok = r.correct && r.hints === 0 && !r.revealed;
    let delta = 0;
    update((pp) => { delta = applyPuzzle(pp, cur, ok); });
    refreshAchievements();
    setRes({ ok, delta });
    setSession((s) => ({ ok: s.ok + (ok ? 1 : 0), n: s.n + 1 }));
  }
  function next() {
    setRes(null);
    setCur(pickPuzzle(getProgress(), theme, Math.random, cur?.key));
    setN((x) => x + 1);
  }

  if (!cur) return <div><button className="btn ghost sm back" onClick={onBack}><ArrowLeft size={16} />Temas</button><p className="muted">No hay problemas de este tema todavía.</p></div>;

  const aside = (
    <div className="pz-aside">
      {res ? (
        <div className={`pz-res ${res.ok ? 'ok' : 'ko'}`}>
          <span className="pz-ico" aria-hidden>{res.ok ? <Check size={18} strokeWidth={3} /> : <X size={18} strokeWidth={3} />}</span>
          <div>
            <b>{res.ok ? 'Resuelto' : 'Fallado'}</b>
            <span>Puntuación {p.puzzles.rating} <em className={res.delta >= 0 ? 'up' : 'down'}>{res.delta >= 0 ? '+' : '−'}{Math.abs(res.delta)}</em></span>
          </div>
          <button className="btn primary lg" onClick={next} autoFocus>Siguiente<ChevronRight size={18} /></button>
        </div>
      ) : (
        <p className="faint small">Dificultad ≈ {puzzleRating(cur)} · tu puntuación {p.puzzles.rating}. Una pista o un segundo intento cuentan como fallado, pero puedes usarlos para aprender.</p>
      )}
      <p className="faint small">De la lección <Link to={`/leccion/${cur.lesson.id}`}>«{cur.lesson.title}»</Link> (nivel {cur.lesson.level}).</p>
    </div>
  );

  return (
    <div className="pz-solve">
      <div className="practice-bar">
        <button className="btn ghost sm back" onClick={onBack}><ArrowLeft size={16} />Temas</button>
        <span className="pz-theme">{themeName(theme)} <span className="faint small">· {count} problemas</span></span>
        {session.n > 0 && <span className="chip">{session.ok}/{session.n} hoy aquí</span>}
      </div>
      <ExerciseRunner key={cur.key + n} exercise={cur.ex} mode="practica" concept={cur.concept} onComplete={onDone} aside={aside} />
    </div>
  );
}
