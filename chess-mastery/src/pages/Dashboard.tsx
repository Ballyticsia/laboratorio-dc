import { resumable } from '../chess/replay';
import { plural } from '../ui/text';
import { useProgress, today } from '../progress/store';
import { ACHIEVEMENTS, playerLevel } from '../progress/learning';
import { overallStats, recommendedLesson, lastDays, lessonForConcept } from '../progress/stats';
import { conceptName, LESSONS } from '../curriculum';
import { Link } from '../router';
import { useEffect, useState } from 'react';
import { engineLabel, engineKind, onEngineChange } from '../engine';

const pct = (x: number | null) => (x === null ? '—' : `${Math.round(x * 100)}%`);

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
  const name = p.settings.name ? `, ${p.settings.name}` : '';

  return (
    <div>
      <div className="page-head">
        <h1>Hola{name}. Sigamos entrenando.</h1>
        <p>El objetivo no es que la computadora juegue por ti, sino que aprendas a mirar el tablero, anticipar y decidir por tu cuenta.</p>
      </div>

      {!p.diagnostic && (
        <div className="card" style={{ marginBottom: 14, borderColor: 'var(--accent)' }}>
          <div className="row between">
            <div><h3>Empieza por el diagnóstico inicial</h3><p className="muted" style={{ margin: 0 }}>Unas 12 preguntas rápidas para saber qué fundamentos dominas y adaptar el plan de estudios.</p></div>
            <Link to="/diagnostico" className="btn primary">Hacer el diagnóstico</Link>
          </div>
        </div>
      )}

      {resumable(p.current) && (
        <div className="card resume-card">
          <div style={{ flex: 1 }}><strong>Tienes una partida a medias</strong><div className="faint small">{plural(Math.ceil(resumable(p.current)!.length / 2), 'jugada')} · rival nivel {p.current!.level}{p.current!.tc ? ` · reloj ${p.current!.tc}` : ''}</div></div>
          <Link to={`/jugar/${p.current!.mode}`} className="btn primary">Continuar partida</Link>
        </div>
      )}
      <div className="card quick-card" style={{ marginBottom: 14 }}>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: 0 }}>Práctica rápida</h3>
          <p className="muted small" style={{ margin: 0 }}>3, 5 o 10 minutos: tus errores pendientes, repasos y ejercicios de lo que estudias.</p>
        </div>
        <Link to="/practica" className="btn primary">Practicar 5 min</Link>
      </div>

      <div className="grid cols-4">
        <div className="card"><div className="stat-label">Nivel de jugador</div><div className="stat">{lvl.level}</div><div className="bar"><div style={{ width: `${(lvl.into / lvl.need) * 100}%` }} /></div><div className="faint small" style={{ marginTop: 4 }}>{lvl.into}/{lvl.need} XP</div></div>
        <div className="card"><div className="stat-label">Objetivo de hoy</div><div className="stat">{Math.min(doneToday, p.settings.dailyGoal)}/{p.settings.dailyGoal}</div><div className="bar good"><div style={{ width: `${Math.min(1, doneToday / p.settings.dailyGoal) * 100}%` }} /></div><div className="faint small" style={{ marginTop: 4 }}>ejercicios · racha {p.daily.streak} día{p.daily.streak === 1 ? '' : 's'}</div></div>
        <div className="card"><div className="stat-label">Precisión</div><div className="stat">{pct(s.attempts ? s.accuracy : null)}</div><div className="faint small">{s.correct} de {s.attempts} ejercicios a la primera</div></div>
        <div className="card"><div className="stat-label">Dependencia de pistas</div><div className="stat">{s.attempts ? s.hintRate.toFixed(1) : '—'}</div><div className="faint small">pistas por ejercicio (cuanto menos, mejor)</div></div>
      </div>

      <div className="grid cols-2" style={{ marginTop: 14 }}>
        <div className="card">
          <h3>Tu siguiente paso</h3>
          {rec ? (
            <>
              <p><strong>{rec.title}</strong><br /><span className="muted">{rec.summary}</span></p>
              <Link to={`/leccion/${rec.id}`} className="btn primary">{p.lessons[rec.id] ? 'Continuar lección' : 'Empezar lección'}</Link>
            </>
          ) : <p className="muted">Has completado todas las lecciones disponibles. ¡Juega partidas y analiza tus errores!</p>}
          <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '16px 0' }} />
          <div className="row between">
            <div><strong>Repaso del día</strong><div className="muted small">{s.due.length ? `${s.due.length} concepto${s.due.length === 1 ? '' : 's'} pendiente${s.due.length === 1 ? '' : 's'} de repaso` : 'Nada pendiente por ahora'}</div></div>
            <Link to="/desafios" className="btn" >{s.due.length ? 'Repasar ahora' : 'Ver desafíos'}</Link>
          </div>
        </div>

        <div className="card">
          <h3>Lo que más te cuesta</h3>
          {s.weak.length === 0 ? <p className="muted">Todavía no hay suficientes datos. Resuelve ejercicios y juega partidas: aquí aparecerán los conceptos que debes reforzar.</p> : (
            <div className="stack">
              {s.weak.slice(0, 5).map((w) => {
                const l = lessonForConcept(w.id);
                return (
                  <div key={w.id} className="row between">
                    <div><div>{conceptName(w.id)}</div><div className="faint small">dominio {pct(w.mastery)} · {w.errors} error{w.errors === 1 ? '' : 'es'} pendiente{w.errors === 1 ? '' : 's'}</div></div>
                    {l && <Link to={`/leccion/${l.id}`} className="btn sm">Reforzar</Link>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="grid cols-2" style={{ marginTop: 14 }}>
        <div className="card">
          <h3>Rendimiento por área</h3>
          {[['Pensar antes de mover', s.thinking], ['Táctica', s.tactical], ['Estrategia', s.strategic], ['Jaque mate', s.mates], ['Finales', s.endgames]].map(([label, v]) => (
            <div key={label as string} style={{ marginBottom: 10 }}>
              <div className="row between small"><span>{label}</span><span className="muted">{pct(v as number | null)}</span></div>
              <div className="bar"><div style={{ width: `${((v as number | null) ?? 0) * 100}%` }} /></div>
            </div>
          ))}
          <p className="faint small">Lecciones dominadas: {s.lessonsMastered} de {LESSONS.length} · conceptos dominados: {s.mastered.length}</p>
        </div>
        <div className="card">
          <h3>Evolución (14 días)</h3>
          <div className="spark" aria-label="Experiencia diaria">{days.map((d) => <div key={d.date} title={`${d.date}: ${d.xp} XP, ${d.solved} ejercicios`} style={{ height: `${(d.xp / maxXp) * 100}%` }} />)}</div>
          <div className="row between faint small"><span>{days[0].date.slice(5)}</span><span>hoy</span></div>
          <h3 style={{ marginTop: 16 }}>Logros</h3>
          <div className="row">
            {Object.entries(ACHIEVEMENTS).map(([id, a]) => (
              <span key={id} className={`chip ${p.achievements.includes(id) ? 'accent' : ''}`} title={a.desc} style={{ opacity: p.achievements.includes(id) ? 1 : 0.45 }}>{p.achievements.includes(id) ? '★' : '☆'} {a.title}</span>
            ))}
          </div>
        </div>
      </div>
      <p className="faint small" style={{ marginTop: 14 }}>Motor de análisis: {engineLabel(eng)}.</p>
    </div>
  );
}
