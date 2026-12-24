import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { computeRating } from '../progress/rating';
import { ArrowRight, Award, Check, ChevronRight, Circle, Crown, Dumbbell, Lock, Puzzle, RotateCcw, Timer } from 'lucide-react';
import { useProgress, today, update } from '../progress/store';
import { ACHIEVEMENTS, playerLevel } from '../progress/learning';
import { overallStats, recommendedLesson, lastDays, lessonForConcept } from '../progress/stats';
import { dailyExercise } from '../progress/daily';
import { conceptName, LEVELS, LESSONS } from '../curriculum';
import { Link } from '../router';
import LevelPath from '../components/LevelPath';
import { RivalAvatar } from '../components/RivalAvatar';
import { personaOf, STYLE_INFO } from '../engine/personas';
import { levelElo } from '../progress/rating';
import { engineLabel, engineKind, onEngineChange } from '../engine';
import { resumable } from '../chess/replay';
import { plural } from '../ui/text';
import Board from '../board/Board';
import ExerciseRunner from '../exercises/ExerciseRunner';

const pct = (x: number | null) => (x === null ? '—' : `${Math.round(x * 100)}%`);

function longDate() {
  const s = new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function Dashboard() {
  const p = useProgress();
  const s = overallStats(p);
  const lvl = playerLevel(p.xp);
  const rec = recommendedLesson(p);
  const days = lastDays(p);
  const maxXp = Math.max(10, ...days.map((d) => d.xp));
  const isToday = p.daily.date === today();
  const doneToday = isToday ? p.daily.done : 0;
  const [eng, setEng] = useState(engineKind());
  useEffect(() => { const off = onEngineChange(setEng); return () => { off(); }; }, []);

  const pick = dailyExercise(p);
  const puzzle = isToday ? p.daily.puzzle : undefined;
  const [live, setLive] = useState(false); // el ejercicio se está resolviendo en esta visita
  const showRunner = !!pick && (!puzzle || live);
  const pickFen = (pick && 'fen' in pick.ex && pick.ex.fen) || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  // ya resuelto: se muestra la posición tras la solución, con la jugada marcada
  const solved = (() => {
    if (!pick || pick.ex.type !== 'move') return null;
    try { const c = new Chess(pickFen); const m = c.move(pick.ex.solutions[0]); return { fen: c.fen(), last: { from: m.from, to: m.to } }; } catch { return null; }
  })();

  const level = rec ? LEVELS.find((l) => l.level === rec.level) : undefined;
  const saved = rec ? p.lessons[rec.id] : undefined;
  const cur = resumable(p.current);
  const pendingErrors = p.errors.filter((e) => !e.resolved && e.srs.due <= today()).length;
  const weak = s.weak.slice(0, 4);
  const curLevel = rec?.level ?? LEVELS[LEVELS.length - 1].level;

  const todo: { to: string; title: string; sub: string; done?: boolean }[] = [];
  if (cur && p.current) todo.push({ to: `/jugar/${p.current.mode}`, title: 'Terminar la partida a medias', sub: `${plural(Math.ceil(cur.length / 2), 'jugada')} · rival nivel ${p.current.level}${p.current.tc ? ` · reloj ${p.current.tc}` : ''}` });
  todo.push({ to: '/practica', title: `Objetivo: ${p.settings.dailyGoal} ejercicios`, sub: `Llevas ${Math.min(doneToday, p.settings.dailyGoal)}. La práctica rápida es la forma más corta de llegar.`, done: doneToday >= p.settings.dailyGoal });
  if (s.due.length) todo.push({ to: '/desafios', title: 'Repaso espaciado', sub: `${plural(s.due.length, 'concepto')} toca${s.due.length === 1 ? '' : 'n'} hoy.` });
  if (pendingErrors) todo.push({ to: '/errores', title: 'Corregir tus errores', sub: `${plural(pendingErrors, 'posición', 'posiciones')} de tus partidas esperan una jugada mejor.` });
  if (!p.diagnostic) todo.push({ to: '/diagnostico', title: 'Diagnóstico inicial', sub: 'Unas 12 preguntas para saltarte lo que ya dominas.' });

  // logros: primero los conseguidos, luego los siguientes por conseguir (cinco en total)
  const allMedals = Object.entries(ACHIEVEMENTS);
  const gotN = allMedals.filter(([id]) => p.achievements.includes(id)).length;
  const medals = [...allMedals.filter(([id]) => p.achievements.includes(id)), ...allMedals.filter(([id]) => !p.achievements.includes(id))].slice(0, Math.max(5, Math.min(gotN + 2, allMedals.length)));
  const anyXp = days.some((d) => d.xp > 0);

  const rating = useMemo(() => computeRating(p.games), [p.games]);
  // rival sugerido: el nivel cuya fuerza se parece más a tu puntuación (sin el motor completo)
  const rival = useMemo(() => {
    let best = 1;
    for (let lv = 1; lv <= 9; lv++) if (Math.abs(levelElo(lv) - rating.rating) < Math.abs(levelElo(best) - rating.rating)) best = lv;
    return personaOf(best);
  }, [rating.rating]);

  const aside = (
    <div className="home-aside">
          <div className="aside-block">
            <h2 className="band-h">{saved ? 'Continúa tu lección' : 'Tu siguiente lección'}</h2>
            {rec ? (
              <>
                <p className="faint small" style={{ marginBottom: 4 }}>Nivel {rec.level}{level ? ` · ${level.title}` : ''}</p>
                <h3 className="lesson-title"><Link to={`/leccion/${rec.id}`}>{rec.title}</Link></h3>
                <p className="muted">{rec.summary}</p>
                {saved && saved.status === 'en-curso' && (
                  <div className="lesson-progress">
                    <div className="bar ink"><div style={{ width: `${((saved.step + 1) / rec.steps.length) * 100}%` }} /></div>
                    <span className="faint small">Paso {saved.step + 1} de {rec.steps.length}</span>
                  </div>
                )}
                <Link to={`/leccion/${rec.id}`} className="btn primary lg">{saved ? 'Continuar' : 'Empezar'}<ArrowRight size={18} /></Link>
              </>
            ) : <p className="muted">Completaste todas las lecciones. Ahora toca jugar: cada partida analizada alimenta tus repasos. <Link to="/jugar/semiguiado">Jugar una partida</Link></p>}
          </div>

          <div className="aside-block">
            <h2 className="band-h">Hoy</h2>
            <ul className="todo">
              {todo.map((t) => (
                <li key={t.title}>
                  <Link to={t.to} className={t.done ? 'done' : ''}>
                    <span className="todo-ico" aria-hidden>{t.done ? <Check size={14} strokeWidth={3} /> : <Circle size={14} strokeWidth={2} />}</span>
                    <span className="todo-txt"><strong>{t.title}</strong><span className="muted small">{t.sub}</span></span>
                    <ChevronRight size={16} className="faint" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

    </div>
  );

  return (
    <div className="home">
      <section aria-labelledby="ex-title">
        <div className="home-head">
          <h1 id="ex-title">Ejercicio del día</h1>
          <p>{pick ? <>{conceptName(pick.concept) === pick.lesson.title ? `De la lección «${pick.lesson.title}»` : `${conceptName(pick.concept)} · de la lección «${pick.lesson.title}»`} · </> : null}{longDate()}</p>
        </div>
        {pick && showRunner && (
          <ExerciseRunner key={pick.key} exercise={pick.ex} mode="practica" concept={pick.concept} aside={aside}
            onComplete={(r) => { setLive(true); update((d) => { d.daily.puzzle = { key: pick.key, ok: r.correct && !r.revealed }; }); }} />
        )}
        {pick && !showRunner && puzzle && (
          <div className="play-area">
            <Board fen={solved?.fen ?? pickFen} lastMove={solved?.last ?? null} orientation={pickFen.split(' ')[1] === 'b' ? 'b' : 'w'} movable="none" />
            <div className="side-panel">
              <div className="card">
                <p className="done-mark"><Check size={18} strokeWidth={2.4} />{puzzle.ok ? 'Resuelto' : 'Hecho, con ayuda'}</p>
                <h3>{pick.ex.prompt}</h3>
                <p className="muted">Mañana tendrás otro, sacado de tus lecciones. Mientras tanto, la práctica rápida mezcla tus errores, repasos y ejercicios nuevos.</p>
                <div className="row">
                  <Link to="/practica" className="btn primary">Práctica rápida<ArrowRight size={16} /></Link>
                  <button className="btn" onClick={() => setLive(true)}><RotateCcw size={16} />Repetir</button>
                </div>
              </div>
              {aside}
            </div>
          </div>
        )}
        {!pick && aside}
      </section>

      <section className="home-sec" aria-labelledby="train-h">
        <h2 id="train-h">Entrena hoy</h2>
        <ul className="tiles">
          <li><Link to="/practica" className="tile" style={{ ['--tc' as string]: '#2f7d4f' }}>
            <span className="tile-ico" aria-hidden><Dumbbell size={24} strokeWidth={2.2} /></span>
            <span className="tile-t">Práctica rápida</span>
            <span className="tile-n">{Math.min(doneToday, p.settings.dailyGoal)}<small>/{p.settings.dailyGoal}</small></span>
            <span className="tile-s">ejercicios hoy · 3, 5 o 10 minutos</span>
          </Link></li>
          <li><Link to="/problemas" className="tile" style={{ ['--tc' as string]: '#6a4fb0' }}>
            <span className="tile-ico" aria-hidden><Puzzle size={24} strokeWidth={2.2} /></span>
            <span className="tile-t">Problemas por tema</span>
            <span className="tile-n">{p.puzzles.rating}</span>
            <span className="tile-s">{p.puzzles.n ? `tu puntuación · ${plural(p.puzzles.n, 'problema')}` : 'puntuación inicial · elige un tema'}</span>
          </Link></li>
          <li><Link to="/contrarreloj" className="tile" style={{ ['--tc' as string]: '#d4560f' }}>
            <span className="tile-ico" aria-hidden><Timer size={24} strokeWidth={2.2} /></span>
            <span className="tile-t">Contrarreloj</span>
            <span className="tile-n">{Math.max(0, ...Object.values(p.rush.best)) || '—'}</span>
            <span className="tile-s">{Math.max(0, ...Object.values(p.rush.best)) ? 'tu récord · ¿lo superas?' : 'sin récord todavía'}</span>
          </Link></li>
          <li><Link to="/jugar/independiente" className="tile" style={{ ['--tc' as string]: rival.color }}>
            <RivalAvatar persona={rival} size={46} />
            <span className="tile-t">Juega contra {rival.name}</span>
            <span className="tile-n sm">nivel {rival.level}</span>
            <span className="tile-s">{STYLE_INFO[rival.style].label.toLowerCase()} · {rating.games ? 'a tu altura' : 'para empezar'}</span>
          </Link></li>
          <li><Link to="/carlsen" className="tile" style={{ ['--tc' as string]: '#1d4f91' }}>
            <span className="tile-ico" aria-hidden><Crown size={24} strokeWidth={2.2} /></span>
            <span className="tile-t">Partidas de Carlsen</span>
            <span className="tile-n sm">adivina sus jugadas</span>
            <span className="tile-s">analizadas jugada a jugada, con sus ideas</span>
          </Link></li>
        </ul>
      </section>

      <section className="band" aria-label="Tu progreso">
        <div className="band-cols">
          <div>
            <h2 className="band-h">Tu progreso</h2>
            <div className="big-fig"><span className="fig-n">{lvl.level}</span><span className="fig-l">nivel de jugador</span></div>
            <div className="bar" style={{ margin: '12px 0 6px', maxWidth: 320 }}><div style={{ width: `${(lvl.into / lvl.need) * 100}%` }} /></div>
            <p className="faint small">{lvl.into} de {lvl.need} XP para el nivel {lvl.level + 1}</p>
          </div>
          <dl className="figs">
            <div><dt>Racha</dt><dd>{plural(p.daily.streak, 'día')}</dd></div>
            <div><dt>Objetivo de hoy</dt><dd>{Math.min(doneToday, p.settings.dailyGoal)} de {p.settings.dailyGoal} ejercicios</dd></div>
            <div><dt>Aciertos a la primera</dt><dd>{s.attempts ? pct(s.accuracy) : 'Sin datos aún'}</dd></div>
            <div><dt>Puntuación estimada</dt><dd>{rating.games ? <Link to="/analisis">{rating.rating}{rating.provisional ? ' (provisional)' : ''}</Link> : <Link to="/jugar/independiente">Juega sin ayuda</Link>}</dd></div>
          </dl>
          <dl className="figs">
            <div><dt>Lecciones dominadas</dt><dd>{s.lessonsMastered} de {LESSONS.length}</dd></div>
            <div><dt>Conceptos dominados</dt><dd>{s.mastered.length}</dd></div>
            <div><dt>Pistas por ejercicio</dt><dd>{s.attempts ? s.hintRate.toFixed(1) : 'Sin datos aún'}</dd></div>
            <div><dt>Récord en contrarreloj</dt><dd>{Math.max(0, ...Object.values(p.rush.best)) || <Link to="/contrarreloj">Pruébala</Link>}</dd></div>
          </dl>
        </div>
      </section>

      <section className="home-sec" aria-labelledby="lv-title">
        <div className="row between" style={{ marginBottom: 14 }}>
          <h2 id="lv-title" style={{ margin: 0 }}>El camino, nivel por nivel</h2>
          <Link to="/academia" className="btn ghost sm">Ver la academia<ChevronRight size={16} /></Link>
        </div>
        <LevelPath current={curLevel} label="El camino de la academia" />
      </section>

      <section className="home-sec home-3" aria-label="Actividad">
        <div>
          <h2>Últimos 14 días</h2>
          <div className="spark" role="img" aria-label="Experiencia ganada cada día de los últimos 14 días">
            {days.map((d) => <div key={d.date} className={d.xp ? '' : 'zero'} title={`${d.date}: ${d.xp} XP, ${d.solved} ejercicios`} style={{ height: `${Math.max(4, (d.xp / maxXp) * 100)}%` }} />)}
          </div>
          <div className="row between faint small" style={{ marginTop: 6 }}><span>hace 2 semanas</span><span>hoy</span></div>
          {!anyXp && <p className="muted small" style={{ marginTop: 10 }}>Aún sin actividad. Cada ejercicio resuelto suma experiencia en el día en que lo hiciste.</p>}
        </div>
        <div>
          <h2>Para reforzar</h2>
          {weak.length === 0 ? <p className="muted">Cuando resuelvas ejercicios y juegues, aquí aparecerán los conceptos que más te cuestan, con un enlace a su lección.</p> : (
            <ul className="todo">
              {weak.map((w) => {
                const l = lessonForConcept(w.id);
                return (
                  <li key={w.id}><Link to={l ? `/leccion/${l.id}` : '/errores'}>
                    <span className="todo-txt"><strong>{conceptName(w.id)}</strong><span className="muted small">dominio {pct(w.mastery)} · {plural(w.errors, 'error pendiente', 'errores pendientes')}</span></span>
                    <ChevronRight size={16} className="faint" aria-hidden />
                  </Link></li>
                );
              })}
            </ul>
          )}
        </div>
        <div>
          <h2>Logros</h2>
          <ul className="medals">
            {medals.map(([id, a]) => {
              const got = p.achievements.includes(id);
              return (
                <li key={id} className={got ? 'got' : ''} title={a.desc}>
                  {got ? <Award size={17} strokeWidth={1.9} aria-label="Conseguido" /> : <Lock size={15} strokeWidth={1.9} aria-label="Pendiente" />}
                  <span><strong>{a.title}</strong> <span className="faint">{a.desc}</span></span>
                </li>
              );
            })}
          </ul>
          <p className="faint small" style={{ marginTop: 8 }}>{gotN} de {Object.keys(ACHIEVEMENTS).length} conseguidos</p>
        </div>
      </section>
      <p className="faint small" style={{ marginTop: 24 }}>Motor de análisis: {engineLabel(eng)}.</p>
    </div>
  );
}
