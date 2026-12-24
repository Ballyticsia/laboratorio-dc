import { useEffect, useState } from 'react';
import { ArrowRight, Award, ChevronRight, ClipboardCheck, History, Lock, RotateCcw, Swords, Timer } from 'lucide-react';
import { useProgress, today } from '../progress/store';
import { ACHIEVEMENTS, playerLevel } from '../progress/learning';
import { overallStats, recommendedLesson, lastDays, lessonForConcept } from '../progress/stats';
import { conceptName, LEVELS, LESSONS } from '../curriculum';
import type { Lesson } from '../curriculum/types';
import type { Arrow, Mark } from '../board/Board';
import { Link } from '../router';
import { engineLabel, engineKind, onEngineChange } from '../engine';
import { resumable } from '../chess/replay';
import { plural } from '../ui/text';
import Board from '../board/Board';

const pct = (x: number | null) => (x === null ? '—' : `${Math.round(x * 100)}%`);
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** La posición con la que empieza una lección: es la imagen del inicio. */
function heroPosition(l?: Lesson): { fen: string; marks?: Mark[]; arrows?: Arrow[]; orientation: 'w' | 'b' } {
  for (const s of l?.steps ?? []) {
    if (s.kind === 'explain' && s.fen) return { fen: s.fen, marks: s.marks, arrows: s.arrows, orientation: s.orientation ?? 'w' };
    if (s.kind === 'demo') return { fen: s.fen, marks: s.marks, arrows: s.arrows, orientation: s.fen.split(' ')[1] as 'w' | 'b' };
  }
  return { fen: START, orientation: 'w' };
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
  const days = lastDays(p);
  const maxXp = Math.max(10, ...days.map((d) => d.xp));
  const doneToday = p.daily.date === today() ? p.daily.done : 0;
  const [eng, setEng] = useState(engineKind());
  useEffect(() => { const off = onEngineChange(setEng); return () => { off(); }; }, []);
  const hero = heroPosition(rec);
  const level = rec ? LEVELS.find((l) => l.level === rec.level) : undefined;
  const started = rec ? !!p.lessons[rec.id] : false;
  const cur = resumable(p.current);
  const pendingErrors = p.errors.filter((e) => !e.resolved && e.srs.due <= today()).length;
  const greet = p.settings.name ? `Hola, ${p.settings.name}` : 'Hola';
  const streak = p.daily.streak ? ` · racha de ${plural(p.daily.streak, 'día')}` : '';

  const plan: { to: string; icon: typeof Timer; title: string; sub: string; cta: string }[] = [];
  if (cur && p.current) plan.push({ to: `/jugar/${p.current.mode}`, icon: Swords, title: 'Partida a medias', sub: `${plural(Math.ceil(cur.length / 2), 'jugada')} · rival nivel ${p.current.level}${p.current.tc ? ` · reloj ${p.current.tc}` : ''}`, cta: 'Continuar' });
  if (!p.diagnostic) plan.push({ to: '/diagnostico', icon: ClipboardCheck, title: 'Diagnóstico inicial', sub: 'Unas 12 preguntas para saltarte lo que ya dominas.', cta: 'Empezar' });
  plan.push({ to: '/practica', icon: Timer, title: 'Práctica rápida', sub: '3, 5 o 10 minutos con tus errores, repasos y lecciones.', cta: 'Practicar' });
  plan.push({ to: '/desafios', icon: RotateCcw, title: 'Repaso del día', sub: s.due.length ? `${plural(s.due.length, 'concepto')} toca${s.due.length === 1 ? '' : 'n'} repasar hoy.` : 'Nada pendiente por ahora.', cta: s.due.length ? 'Repasar' : 'Ver' });
  if (pendingErrors) plan.push({ to: '/errores', icon: History, title: 'Errores para corregir', sub: `${plural(pendingErrors, 'posición', 'posiciones')} de tus partidas esperan una jugada mejor.`, cta: 'Corregir' });

  return (
    <div className="dash">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-text">
          <p className="hero-kicker">{greet} · {longDate()}{streak}</p>
          {rec ? (
            <>
              <p className="hero-eyebrow">{started ? 'Continúa tu lección' : 'Tu siguiente lección'}{level ? ` · Nivel ${level.level}, ${level.title.toLowerCase()}` : ''}</p>
              <h1 id="hero-title">{rec.title}</h1>
              <p className="hero-lead">{rec.summary}</p>
            </>
          ) : (
            <>
              <h1 id="hero-title">Has completado todas las lecciones</h1>
              <p className="hero-lead">Ahora toca jugar: cada partida analizada alimenta tu historial de errores y tus repasos.</p>
            </>
          )}
        </div>
        <div className="hero-board">
          <Board fen={hero.fen} orientation={hero.orientation} marks={hero.marks} arrows={hero.arrows} movable="none" />
        </div>
        <div className="hero-cta">
          {rec
            ? <Link to={`/leccion/${rec.id}`} className="btn primary lg">{started ? 'Continuar la lección' : 'Empezar la lección'}<ArrowRight size={18} /></Link>
            : <Link to="/jugar/semiguiado" className="btn primary lg">Jugar una partida<ArrowRight size={18} /></Link>}
          {rec && <span className="faint small">{plural(rec.steps.length, 'paso')} · idea, demostración, ejercicios y evaluación</span>}
        </div>
      </section>

      <section className="figures" aria-label="Tu progreso">
        <div className="figure">
          <span className="stat-label">Nivel de jugador</span>
          <span className="figure-n">{lvl.level}</span>
          <div className="bar"><div style={{ width: `${(lvl.into / lvl.need) * 100}%` }} /></div>
          <span className="faint small">{lvl.into} de {lvl.need} XP para el siguiente</span>
        </div>
        <div className="figure">
          <span className="stat-label">Objetivo de hoy</span>
          <span className="figure-n">{Math.min(doneToday, p.settings.dailyGoal)}<small>/{p.settings.dailyGoal}</small></span>
          <div className="bar good"><div style={{ width: `${Math.min(1, doneToday / p.settings.dailyGoal) * 100}%` }} /></div>
          <span className="faint small">ejercicios resueltos</span>
        </div>
        <div className="figure">
          <span className="stat-label">Aciertos a la primera</span>
          <span className="figure-n">{pct(s.attempts ? s.accuracy : null)}</span>
          <span className="faint small">{s.attempts ? `${s.correct} de ${s.attempts} ejercicios` : 'Aún sin ejercicios'}</span>
        </div>
        <div className="figure">
          <span className="stat-label">Pistas por ejercicio</span>
          <span className="figure-n">{s.attempts ? s.hintRate.toFixed(1) : '—'}</span>
          <span className="faint small">cuantas menos, más autonomía</span>
        </div>
      </section>

      <div className="dash-grid">
        <section className="card">
          <h2>Tu plan de hoy</h2>
          <div className="plan">
            {plan.map((it) => (
              <Link key={it.title} to={it.to} className="plan-row">
                <span className="plan-ico"><it.icon size={18} strokeWidth={1.8} /></span>
                <span className="plan-txt"><strong>{it.title}</strong><span className="muted small">{it.sub}</span></span>
                <span className="plan-cta">{it.cta}<ChevronRight size={16} /></span>
              </Link>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Últimos 14 días</h2>
          <div className="spark" role="img" aria-label="Experiencia ganada cada día de los últimos 14 días">
            {days.map((d) => <div key={d.date} className={d.xp ? '' : 'zero'} title={`${d.date}: ${d.xp} XP, ${d.solved} ejercicios`} style={{ height: `${Math.max(4, (d.xp / maxXp) * 100)}%` }} />)}
          </div>
          <div className="row between faint small" style={{ marginTop: 6 }}><span>hace 2 semanas</span><span>hoy</span></div>
          <h3 style={{ marginTop: 22 }}>Dominio por área</h3>
          <div className="areas">
            {([['Pensar antes de mover', s.thinking], ['Táctica', s.tactical], ['Estrategia', s.strategic], ['Jaque mate', s.mates], ['Finales', s.endgames]] as [string, number | null][]).map(([label, v]) => (
              <div key={label} className="area">
                <span>{label}</span>
                <div className="bar"><div style={{ width: `${(v ?? 0) * 100}%` }} /></div>
                <span className="muted small">{pct(v)}</span>
              </div>
            ))}
          </div>
          <p className="faint small" style={{ marginTop: 10, marginBottom: 0 }}>{s.lessonsMastered} de {LESSONS.length} lecciones dominadas · {plural(s.mastered.length, 'concepto dominado', 'conceptos dominados')}</p>
        </section>

        <section className="card">
          <h2>Lo que más te cuesta</h2>
          {s.weak.length === 0 ? <p className="muted" style={{ marginBottom: 0 }}>Aún no hay datos suficientes. Cuando resuelvas ejercicios y juegues partidas, aquí verás los conceptos que conviene reforzar.</p> : (
            <div className="plan">
              {s.weak.slice(0, 5).map((w) => {
                const l = lessonForConcept(w.id);
                return (
                  <Link key={w.id} to={l ? `/leccion/${l.id}` : '/errores'} className="plan-row">
                    <span className="plan-txt"><strong>{conceptName(w.id)}</strong><span className="muted small">dominio {pct(w.mastery)} · {plural(w.errors, 'error pendiente', 'errores pendientes')}</span></span>
                    <span className="plan-cta">Reforzar<ChevronRight size={16} /></span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="card">
          <h2>Logros</h2>
          <div className="medals">
            {Object.entries(ACHIEVEMENTS).map(([id, a]) => {
              const got = p.achievements.includes(id);
              return (
                <div key={id} className={`medal ${got ? 'got' : ''}`} title={a.desc}>
                  <span className="medal-ico">{got ? <Award size={18} strokeWidth={1.8} /> : <Lock size={15} strokeWidth={1.8} />}</span>
                  <span><strong>{a.title}</strong><span className="faint small">{a.desc}</span></span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
      <p className="faint small" style={{ marginTop: 18 }}>Motor de análisis: {engineLabel(eng)}.</p>
    </div>
  );
}
