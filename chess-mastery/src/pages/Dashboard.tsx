import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { computeRating, START_RATING } from '../progress/rating';
import { ArrowRight, Check, ChevronRight, Circle, Crown, Dumbbell, GraduationCap, Puzzle, RotateCcw, Swords, Timer } from 'lucide-react';
import { useProgress, today, update } from '../progress/store';
import { ACHIEVEMENTS, currentStreak, playerLevel } from '../progress/learning';
import { overallStats, recommendedLesson, lessonForConcept } from '../progress/stats';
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
import MiniBoard from '../board/MiniBoard';
import { lessonDiagram } from '../curriculum/diagram';
import { MODULE_LOOK, modStyle } from '../components/Visual';
import { ActivityCalendar, Badges, LastGame, Sparkline, StreakWeek } from '../components/HomeWidgets';

const pct = (x: number | null) => (x === null ? '—' : `${Math.round(x * 100)}%`);

function greeting() {
  const h = new Date().getHours();
  return h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
}

function longDate() {
  const s = new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function Dashboard() {
  const p = useProgress();
  const s = overallStats(p);
  const lvl = playerLevel(p.xp);
  const rec = recommendedLesson(p);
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

  const gotN = p.achievements.filter((id) => id in ACHIEVEMENTS).length;
  const todoDone = todo.filter((t) => t.done).length;
  const streak = currentStreak(p);
  const diag = rec ? lessonDiagram(rec) : null;
  const puzzleSeries = p.puzzles.log.slice(0, 30).map((l) => l.rating).reverse();
  const lastGame = p.games.find((g) => g.result !== '*');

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
                <div className="hm-next" style={modStyle(rec.module)}>
                  {diag && <Link to={`/leccion/${rec.id}`} className="hm-next-board" tabIndex={-1} aria-hidden><MiniBoard fen={diag.fen} marks={diag.marks} arrows={diag.arrows} orientation={diag.orientation} /></Link>}
                  <div>
                    <p className="hm-next-tag">{MODULE_LOOK[rec.module].name} · nivel {rec.level}</p>
                    <h3 className="lesson-title"><Link to={`/leccion/${rec.id}`}>{rec.title}</Link></h3>
                    <p className="faint small">{level ? level.title : ''}{level ? ' · ' : ''}{plural(rec.steps.length, 'paso')}</p>
                  </div>
                </div>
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
            <div className="row between hm-today-h"><h2 className="band-h">Hoy</h2><span className="faint small">{todoDone} de {todo.length} hechas</span></div>
            <div className="bar hm-today-bar" aria-hidden><div style={{ width: `${(todoDone / Math.max(1, todo.length)) * 100}%` }} /></div>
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
      <section className="hm-top" aria-label="Resumen de hoy">
        <div className="hm-hello">
          <h1>{greeting()}{p.settings.name ? `, ${p.settings.name}` : ''}</h1>
          <p className="muted">{longDate()} · {todo.length - todoDone ? `te ${todo.length - todoDone === 1 ? 'queda 1 tarea' : `quedan ${todo.length - todoDone} tareas`} para hoy` : 'hiciste todo lo de hoy'}</p>
          <a href="#progreso" className="hm-lvl" onClick={(e) => { e.preventDefault(); document.getElementById('progreso')?.scrollIntoView?.({ behavior: 'smooth' }); }}>
            <span className="hm-ring" style={{ ['--v' as string]: `${(lvl.into / lvl.need) * 100}%` }}><b>{lvl.level}</b></span>
            <span><strong>Nivel {lvl.level}</strong><span className="faint small">{lvl.into} de {lvl.need} XP para el {lvl.level + 1}</span></span>
          </a>
        </div>
        <StreakWeek p={p} />
      </section>

      <section aria-labelledby="ex-title">
        <div className="home-head">
          <h2 id="ex-title" className="home-h">Ejercicio del día</h2>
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

      <section className="home-sec" id="progreso" aria-labelledby="pr-h">
        <h2 id="pr-h">Tu progreso</h2>
        <ul className="hm-stats">
          <li className="hm-stat" style={{ ['--tc' as string]: '#c8102e' }}>
            <span className="hm-stat-l"><Swords size={16} aria-hidden />Puntuación en partidas</span>
            {rating.games ? (
              <>
                <span className="hm-stat-n">{rating.rating}{rating.provisional && <small> provisional</small>}</span>
                <Sparkline values={[...(rating.series.length <= 20 ? [START_RATING] : []), ...rating.series.slice(-20).map((x) => x.rating)]} label={`Tu puntuación en las últimas ${Math.min(20, rating.series.length)} partidas`} />
                <span className="hm-stat-s">{rating.w} ganadas · {rating.d} tablas · {rating.l} perdidas · <Link to="/analisis">ver partidas</Link></span>
              </>
            ) : (
              <>
                <span className="hm-stat-n muted-n">—</span>
                <span className="hm-stat-s">Juega sin ayuda contra la computadora para tenerla. <Link to="/jugar/independiente">Jugar</Link></span>
              </>
            )}
          </li>
          <li className="hm-stat" style={{ ['--tc' as string]: '#6a4fb0' }}>
            <span className="hm-stat-l"><Puzzle size={16} aria-hidden />Puntuación en problemas</span>
            <span className="hm-stat-n">{p.puzzles.rating}{!p.puzzles.n && <small> de inicio</small>}</span>
            <Sparkline values={puzzleSeries} label={`Tu puntuación en los últimos ${puzzleSeries.length} problemas`} />
            <span className="hm-stat-s">{p.puzzles.n ? `${plural(p.puzzles.n, 'problema')} resueltos · ` : 'Resuelve problemas para que suba. '}<Link to="/problemas">{p.puzzles.n ? 'seguir' : 'empezar'}</Link></span>
          </li>
          <li className="hm-stat" style={{ ['--tc' as string]: '#2b6cb0' }}>
            <span className="hm-stat-l"><GraduationCap size={16} aria-hidden />Lecciones dominadas</span>
            <span className="hm-stat-n">{s.lessonsMastered}<small> de {LESSONS.length}</small></span>
            <span className="bar hm-stat-bar"><span style={{ width: `${(s.lessonsMastered / LESSONS.length) * 100}%` }} /></span>
            <span className="hm-stat-s">{plural(s.mastered.length, 'concepto dominado', 'conceptos dominados')} · <Link to="/academia">academia</Link></span>
          </li>
          <li className="hm-stat" style={{ ['--tc' as string]: '#2f7d4f' }}>
            <span className="hm-stat-l"><Check size={16} aria-hidden />Aciertos a la primera</span>
            <span className="hm-stat-n">{s.attempts ? pct(s.accuracy) : '—'}</span>
            {s.attempts ? <span className="bar hm-stat-bar"><span style={{ width: pct(s.accuracy) }} /></span> : null}
            <span className="hm-stat-s">{s.attempts ? `${s.hintRate.toFixed(1).replace('.', ',')} pistas por ejercicio · récord en contrarreloj: ${Math.max(0, ...Object.values(p.rush.best)) || '—'}` : 'Aparece al resolver tus primeros ejercicios.'}</span>
          </li>
        </ul>
      </section>

      <section className="home-sec hm-3" aria-label="Actividad">
        <div className="hm-card">
          <h2>Tu última partida</h2>
          <LastGame g={lastGame} />
        </div>
        <div className="hm-card">
          <h2>Días que entrenaste</h2>
          <ActivityCalendar p={p} />
        </div>
        <div className="hm-card">
          <h2>Para reforzar</h2>
          {weak.length === 0 ? <p className="muted small">Cuando resuelvas ejercicios y juegues, aquí aparecerán los conceptos que más te cuestan, con un enlace a su lección.</p> : (
            <ul className="todo">
              {weak.map((w) => {
                const l = lessonForConcept(w.id);
                return (
                  <li key={w.id}><Link to={l ? `/leccion/${l.id}` : '/errores'}>
                    <span className="todo-txt"><strong>{conceptName(w.id)}</strong><span className="hm-mastery"><span className="bar"><span style={{ width: pct(w.mastery) }} /></span><span className="muted small">{pct(w.mastery)} · {plural(w.errors, 'error pendiente', 'errores pendientes')}</span></span></span>
                    <ChevronRight size={16} className="faint" aria-hidden />
                  </Link></li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <section className="home-sec" aria-labelledby="lv-title">
        <div className="row between" style={{ marginBottom: 14 }}>
          <h2 id="lv-title" style={{ margin: 0 }}>El camino, nivel por nivel</h2>
          <Link to="/academia" className="btn ghost sm">Ver la academia<ChevronRight size={16} /></Link>
        </div>
        <LevelPath current={curLevel} label="El camino de la academia" />
      </section>

      <section className="home-sec" aria-labelledby="md-h">
        <div className="row between" style={{ marginBottom: 14 }}>
          <h2 id="md-h" style={{ margin: 0 }}>Medallas</h2>
          <span className="faint">{gotN} de {Object.keys(ACHIEVEMENTS).length} conseguidas{streak >= 1 && streak < 7 ? ` · te faltan ${plural(streak >= 3 ? 7 - streak : 3 - streak, 'día')} de racha para la siguiente` : ''}</span>
        </div>
        <Badges p={p} />
      </section>
      <p className="faint small" style={{ marginTop: 24 }}>Motor de análisis: {engineLabel(eng)}.</p>
    </div>
  );
}
